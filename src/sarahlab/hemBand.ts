/**
 * A PAINTED SHIRT'S HEM BAND, MADE OF HER OWN SKIN'S POINTS (Joshua, 2026-12-15: "I was talking about adding our bottom
 * shirt 👚 hems back… but make it follow the skins points as like time, was offset (off the body around the belly) when
 * looking at an angle, but straight on was good"; "let's add the painted hems back").
 *
 * Until 2026-11-24 a painted shirt's hem was its drape's band (`tunicDrape.ts`, `PAINTED_SHIRT_DRAPE` 'band'): a sheet laid
 * in level slices round an outline of her, which spanned her hollows -- and where her bump meets her flanks it spanned the
 * hollow between them, standing off her there, seen from an angle. Since then the hem is painted on her skin
 * (`FabricCut.skinHem`), its stitched band a shade darker inside it (`topCut.SHIRT_HEM_BAND`).
 *
 * THIS BAND IS HER OWN TRIANGLES under that painted band, carried a little out along her own facing: each of its points is
 * one of hers -- where her shapes and morphs put it, with her bones' weights, her springs' weights and her baby's push --
 * so it lies on her at every size of belly, in every pose, from every side. Its edges are the painted hem's own, drawn
 * for each pixel by the same numbers her skin reads (her rest height, her slip off her frame, her pulled slip:
 * `fabricMaterial.ts` `fabricCutAt`), so it stands exactly over the painted band; under it, her skin's paint is as it was.
 * Its bottom edge is lit as a hem's fold turns under (`HEM_BAND.roll`).
 *
 * It is laid again when her shape, her bones' weights or her slips change (`reshape`, and the versions of what it copies),
 * at most every `HEM_BAND.rebuildMs`. All its numbers are GAME TUNING but where said.
 */
import * as THREE from 'three';
import { jiggleOf, patchJiggle, JIGGLE_ATTRIBUTE, PUSH_ATTRIBUTE, type Jiggle } from './softBody';
import { AUX_ATTRIBUTE, LOW_SLIP_ATTRIBUTE, SKIN_HEM_ROUND, skinHemDistance } from './fabricMaterial';

/** GAME TUNING. */
export const HEM_BAND = {
  /** Laid again at most this often while what it copies is changing (ms). */
  rebuildMs: 200,
  /** How far past the painted band's top it is drawn (a share of the seam's half width, past the seam itself): the seam line is whole on it. */
  seamPast: 2,
  /** Her triangles kept round its edges (her mesh's units, about a metre's): the hem is drawn for each pixel, her points' numbers are a triangle's corners. */
  margin: 0.012,
  /** Its fold: over this much of its bottom (metres) it is lit as turning under, at most this far (radians). */
  roll: { m: 0.0025, rad: 0.6 },
};

/** What it is worn for: the painted shirt's hem as her skin's shader reads it. */
export interface HemBandSpec {
  /** The hem's height on her rest skin (her units): `FabricCut.limb[2]`. */
  readonly hemY: number;
  /** Its stitched band's depth (her units); 0, none (the ringer's): the band is still laid, `plain` deep, with no shade or seam. */
  readonly band: number;
  /** Laid this deep when it has no stitched band of its own (her units). */
  readonly plain: number;
  /** How much darker its band is, and its seam: how dark and its half width (her units). */
  readonly shade: number;
  readonly seam: readonly [number, number];
  /** How far out along her facing it stands (her units): a sweater's turned hem more than a flat one (`tunicDrape.HEM_LIFT_*`). */
  readonly lift: number;
  /** Her units a metre. */
  readonly unitsPerMetre: number;
}

/** Per vertex: rest height, slip off her frame (y), her pulled slip (y). */
const HEM_PLACE = 'hemPlace';

export class HemBand {
  readonly mesh: THREE.SkinnedMesh;
  private spec: HemBandSpec | null = null;
  private covered: ((v: number) => number) | null = null;
  private dirty = true;
  private lastBuild = -Infinity;
  /** Her vertex for each of its points, and how many it has now. */
  private source = new Int32Array(0);
  private count = 0;
  private triangles = 0;
  /** What it was laid from: her morphs' weights, and her attributes' versions. */
  private builtWeights: number[] = [];
  private builtVersions = '';
  /** Her drawn triangles round each of her points (built once for an index). */
  private adjIndex: ArrayLike<number> | null = null;
  private adjStart = new Int32Array(0);
  private adjTri = new Int32Array(0);
  /** Each of her points' first copy at its rest place (the copies along her texture's seams: one point). */
  private weld: Int32Array | null = null;
  /** A probe's: how far it stands (multiplies the spec's lift), and its fold on or off. */
  tune = { lift: 1, roll: 1 };
  private readonly uniforms = {
    hemBandAt: { value: new THREE.Vector4(0, 0, 0, 0) },
    hemBandShade: { value: new THREE.Vector4(0, 0, 0, 0) },
    hemBandRoll: { value: new THREE.Vector2(0, 0) },
    // (how much of the hem is the line on her skin: `fabricMaterial.SKIN_HEM_BELLY`)
    hemBandSkin: { value: 1 },
  };

  constructor(private readonly body: THREE.SkinnedMesh) {
    const geometry = new THREE.BufferGeometry();
    const material = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.9, transparent: true });
    this.mesh = new THREE.SkinnedMesh(geometry, material);
    this.mesh.name = 'hemBand';
    this.mesh.frustumCulled = false;
    this.mesh.visible = false;
    body.add(this.mesh);
    this.mesh.bindMode = body.bindMode;
    this.mesh.bind(body.skeleton, body.bindMatrix);
    this.allocate(4096);
  }

  /** The shirt's hem, or null to take it off; and how much of the shirt's paint each of her vertices has. */
  wear(spec: HemBandSpec | null, covered: ((v: number) => number) | null = null): void {
    const was = this.spec;
    this.spec = spec;
    this.covered = covered;
    if (!spec) { this.mesh.visible = false; return; }
    if (!was || was.hemY !== spec.hemY || was.band !== spec.band || was.lift !== spec.lift || was.plain !== spec.plain) this.dirty = true;
    const deep = spec.band > 0 ? spec.band : spec.plain;
    this.uniforms.hemBandAt.value.set(spec.hemY, deep, deep + spec.seam[1] * (1 + HEM_BAND.seamPast), spec.band > 0 ? 1 : 0);
    this.uniforms.hemBandShade.value.set(spec.shade, spec.seam[0], spec.seam[1], SKIN_HEM_ROUND);
    this.uniforms.hemBandRoll.value.set(HEM_BAND.roll.m * spec.unitsPerMetre, HEM_BAND.roll.rad * this.tune.roll);
  }

  /** How much of the hem is the line on her skin (`fabricMaterial.skinHemShare` of her belly), as her skin's shader has it. */
  setShare(share: number): void {
    if (share === this.uniforms.hemBandSkin.value) return;
    this.uniforms.hemBandSkin.value = share;
    this.dirty = true;
  }

  /** Her shape has changed: laid again at the next frame (at most every `HEM_BAND.rebuildMs`). */
  reshape(): void { this.dirty = true; }

  /**
   * Its material: the shirt's fabric (`fabricMaterial.setFabricLayer`, done by the panel) and, over it, its edges and its
   * fold. Call after anything that dresses the material.
   */
  dressed(): void {
    const m = this.mesh.material as THREE.MeshStandardMaterial & { __hemBand?: boolean };
    if (!m.transparent) { m.transparent = true; m.needsUpdate = true; }
    m.depthWrite = true;
    // drawn over her skin, which lies a hair under it at its top
    m.polygonOffset = true; m.polygonOffsetFactor = -1; m.polygonOffsetUnits = -4;
    if (m.__hemBand) return;
    m.__hemBand = true;
    const previous = m.onBeforeCompile, key = m.customProgramCacheKey, u = this.uniforms;
    m.onBeforeCompile = function (shader, renderer) {
      previous?.call(this, shader, renderer);
      Object.assign(shader.uniforms, u);
      shader.vertexShader = shader.vertexShader
        .replace('#include <common>', `#include <common>\nattribute vec3 ${HEM_PLACE};\nvarying vec3 vHemPlace;`)
        .replace('#include <begin_vertex>', `#include <begin_vertex>\nvHemPlace = ${HEM_PLACE};`);
      shader.fragmentShader = shader.fragmentShader
        .replace('#include <common>', '#include <common>\nvarying vec3 vHemPlace;\nuniform vec4 hemBandAt;\nuniform vec4 hemBandShade;\nuniform vec2 hemBandRoll;\nuniform float hemBandSkin;')
        // how far over the painted shirt's hem this pixel is, exactly as her skin reads it (fabricMaterial.ts fabricCutAt,
        // a painted shirt's: the higher of its two places, rounded where they cross); drawn from the hem to past its seam
        .replace('#include <clipping_planes_fragment>', `#include <clipping_planes_fragment>
  float hemK = max(hemBandShade.w - abs(vHemPlace.z - vHemPlace.y), 0.0) / hemBandShade.w;
  float hemD = vHemPlace.x + mix(vHemPlace.y, max(vHemPlace.y, vHemPlace.z) + hemK * hemK * hemBandShade.w * 0.25, hemBandSkin) - hemBandAt.x;
  float hemA = max(fwidth(hemD) * 0.75, 1e-7), hemDx = dFdx(hemD), hemDy = dFdy(hemD);
  float hemCover = smoothstep(-hemA, hemA, hemD) * (1.0 - smoothstep(hemBandAt.z - hemA, hemBandAt.z + hemA, hemD));
  if (hemCover <= 0.002) discard;`)
        // its stitched band a shade darker and its seam, as her skin's (fabricMaterial.ts band())
        .replace('#include <color_fragment>', `#include <color_fragment>
  if (hemBandAt.w > 0.5) {
    float hemIn = 1.0 - smoothstep(hemBandAt.y - hemA, hemBandAt.y + hemA, hemD);
    diffuseColor.rgb *= 1.0 - hemBandShade.x * hemIn;
    diffuseColor.rgb *= 1.0 - hemBandShade.y * (1.0 - smoothstep(hemBandShade.z, hemBandShade.z + hemA, abs(hemD - hemBandAt.y)));
  }
  diffuseColor.a *= hemCover;`)
        // its fold: over its bottom few millimetres it turns under, lit as facing down along her
        .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
  if (hemBandRoll.y > 0.0) {
    vec3 hemPx = dFdx(-vViewPosition), hemPy = dFdy(-vViewPosition), hemR1 = cross(hemPy, normal), hemR2 = cross(normal, hemPx);
    float hemDet = dot(hemPx, hemR1);
    vec3 hemUp = (hemDx * hemR1 + hemDy * hemR2) / (abs(hemDet) > 1e-20 ? hemDet : 1e-20);
    float hemUl = length(hemUp), hemT = clamp(1.0 - hemD / hemBandRoll.x, 0.0, 1.0), hemTurn = hemBandRoll.y * hemT * hemT;
    if (hemUl > 0.0 && hemTurn > 0.0) normal = normalize(normal * cos(hemTurn) - (hemUp / hemUl) * sin(hemTurn));
  }`);
    };
    m.customProgramCacheKey = function () { return `${key.call(this)}|hem-band-v1`; };
    m.needsUpdate = true;
  }

  /** Once a frame: laid again if what it copies has changed, and her baby's push carried over. */
  update(now = performance.now()): void {
    if (!this.spec) return;
    if (!this.dirty && this.changed()) this.dirty = true;
    if (this.dirty && now - this.lastBuild >= HEM_BAND.rebuildMs) { this.lastBuild = now; this.dirty = false; this.build(); }
    this.mesh.visible = this.triangles > 0;
    const from = jiggleOf(this.body), to = jiggleOf(this.mesh);
    if (from && to && this.count) {
      const S = this.source, P = to.push, F = from.push;
      for (let i = 0; i < this.count; i++) { const v = S[i] * 3; P[i * 3] = F[v]; P[i * 3 + 1] = F[v + 1]; P[i * 3 + 2] = F[v + 2]; }
      (this.mesh.geometry.getAttribute(PUSH_ATTRIBUTE) as THREE.BufferAttribute).needsUpdate = true;
    }
  }

  /** For a probe: what it is laid on now. */
  state(): { readonly worn: boolean; readonly points: number; readonly triangles: number; readonly hemY: number | null; readonly band: number | null; readonly lift: number | null } {
    return { worn: !!this.spec && this.mesh.visible, points: this.count, triangles: this.triangles, hemY: this.spec?.hemY ?? null, band: this.spec?.band ?? null, lift: this.spec ? this.spec.lift * this.tune.lift : null };
  }

  dispose(): void {
    this.mesh.removeFromParent();
    this.mesh.geometry.dispose();
    (this.mesh.material as THREE.Material).dispose();
  }

  // ---- inside ----------------------------------------------------------------------------------------------------

  /** Whether her morphs' weights or what it copies of her have moved since it was laid. */
  private changed(): boolean {
    const w = this.body.morphTargetInfluences ?? [];
    if (w.length !== this.builtWeights.length) return true;
    for (let k = 0; k < w.length; k++) if (Math.abs(w[k] - this.builtWeights[k]) > 1e-4) return true;
    return this.versions() !== this.builtVersions;
  }
  private versions(): string {
    const g = this.body.geometry, v = (name: string) => (g.getAttribute(name) as THREE.BufferAttribute | undefined)?.version ?? -1;
    return [v('position'), v('skinWeight'), v('skinIndex'), v('fabricRest'), v('fabricSlip'), v(LOW_SLIP_ATTRIBUTE), v(JIGGLE_ATTRIBUTE), g.index?.version ?? -1].join(',');
  }

  /** Room for so many points (a fresh geometry: its attributes are made once and refilled while they fit). */
  private allocate(n: number): void {
    const old = this.mesh.geometry, g = new THREE.BufferGeometry();
    const at = (k: number) => new THREE.BufferAttribute(new Float32Array(n * k), k);
    g.setAttribute('position', at(3));
    g.setAttribute('normal', at(3));
    g.setAttribute('fabricRest', at(3));
    g.setAttribute('fabricRestNormal', at(3));
    g.setAttribute(HEM_PLACE, at(3));
    g.setAttribute('skinIndex', new THREE.BufferAttribute(new Uint16Array(n * 4), 4));
    g.setAttribute('skinWeight', at(4));
    g.setIndex(new THREE.BufferAttribute(new Uint32Array(n * 3), 1));
    g.setDrawRange(0, 0);
    this.mesh.geometry = g;
    old.dispose();
    this.source = new Int32Array(n);
    (this.mesh.userData as { jiggle?: unknown }).jiggle = undefined;
    this.springs();
  }

  /** Her springs and breath (softBody.ts): their weights hers, point for point (`build`), her baby's push carried each frame (`update`). */
  private springs(): void {
    const from = jiggleOf(this.body), g = this.mesh.geometry;
    if (!from || jiggleOf(this.mesh)) return;
    const n = this.source.length;
    g.setAttribute(JIGGLE_ATTRIBUTE, new THREE.BufferAttribute(new Float32Array(n * 3), 3));
    g.setAttribute(PUSH_ATTRIBUTE, new THREE.BufferAttribute(new Float32Array(n * 3), 3));
    (this.mesh.userData as { jiggle?: Jiggle }).jiggle = { weights: (g.getAttribute(JIGGLE_ATTRIBUTE) as THREE.BufferAttribute).array as Float32Array, uniforms: from.uniforms, push: (g.getAttribute(PUSH_ATTRIBUTE) as THREE.BufferAttribute).array as Float32Array, legs: null };
    patchJiggle(this.mesh.material as THREE.Material, from.uniforms);
  }

  /** Her drawn triangles round each of her points, once for an index. */
  private adjacency(index: ArrayLike<number>, n: number): void {
    if (this.adjIndex === index && this.adjStart.length === n + 1) return;
    const start = new Int32Array(n + 1);
    for (let t = 0; t < index.length; t++) start[index[t] + 1]++;
    for (let v = 0; v < n; v++) start[v + 1] += start[v];
    const fill = start.slice(0, n), tri = new Int32Array(index.length);
    for (let t = 0; t < index.length; t++) tri[fill[index[t]]++] = (t / 3) | 0;
    this.adjIndex = index; this.adjStart = start; this.adjTri = tri;
  }

  private build(): void {
    const body = this.body, g = body.geometry, spec = this.spec!, n = g.getAttribute('position').count;
    const index = g.index?.array;
    const R = g.getAttribute('fabricRest') as THREE.BufferAttribute | undefined, FS = g.getAttribute('fabricSlip') as THREE.BufferAttribute | undefined;
    const PS = g.getAttribute(LOW_SLIP_ATTRIBUTE) as THREE.BufferAttribute | undefined, AUX = g.getAttribute(AUX_ATTRIBUTE) as THREE.BufferAttribute | undefined;
    this.springs();
    this.builtWeights = Array.from(body.morphTargetInfluences ?? []);
    this.builtVersions = this.versions();
    if (!index || !R) { this.triangles = 0; this.mesh.geometry.setDrawRange(0, 0); return; }
    // each of her points: how far over the hem it is, as her skin's shader reads it at a corner
    const hd = new Float32Array(n), share = this.uniforms.hemBandSkin.value;
    for (let v = 0; v < n; v++) hd[v] = skinHemDistance(R.getY(v), FS ? FS.getY(v) : 0, PS ? PS.getY(v) : 0, spec.hemY, share);
    const deep = (spec.band > 0 ? spec.band : spec.plain) + spec.seam[1] * (1 + HEM_BAND.seamPast), margin = HEM_BAND.margin;
    // her triangles round it (never her arm's: a shirt's hem is on her trunk and her hips), under the shirt's paint
    const keep: number[] = [];
    for (let t = 0; t + 2 < index.length; t += 3) {
      const a = index[t], b = index[t + 1], c = index[t + 2];
      const lo = Math.min(hd[a], hd[b], hd[c]), hi = Math.max(hd[a], hd[b], hd[c]);
      if (lo > deep + margin || hi < -margin) continue;
      if (AUX && (AUX.getZ(a) > 0.5 || AUX.getZ(b) > 0.5 || AUX.getZ(c) > 0.5)) continue;
      if (this.covered && Math.max(this.covered(a), this.covered(b), this.covered(c)) < 0.5) continue;
      keep.push(t);
    }
    // its points: hers, once each
    const local = new Map<number, number>();
    for (const t of keep) for (let q = 0; q < 3; q++) { const v = index[t + q]; if (!local.has(v)) local.set(v, local.size); }
    const count = local.size;
    if (count > this.source.length || keep.length * 3 > (this.mesh.geometry.index?.count ?? 0)) this.allocate(Math.ceil(Math.max(count, keep.length) * 1.5) + 64);
    const mg = this.mesh.geometry, S = this.source;
    for (const [v, i] of local) S[i] = v;
    this.count = count;
    // where her shapes and morphs put each of them, and each of hers round them (for her facing there)
    this.adjacency(index, n);
    if (!this.weld || this.weld.length !== n) this.weld = weldOf(R);
    const P = g.getAttribute('position') as THREE.BufferAttribute, morphs = g.morphAttributes.position ?? [], W = body.morphTargetInfluences ?? [], relative = g.morphTargetsRelative;
    const on: number[] = [];
    for (let k = 0; k < morphs.length; k++) if (W[k]) on.push(k);
    const shaped = new Map<number, [number, number, number]>();
    const shapedAt = (v: number): [number, number, number] => {
      let s = shaped.get(v);
      if (s) return s;
      let x = P.getX(v), y = P.getY(v), z = P.getZ(v);
      for (const k of on) {
        const M = morphs[k], w = W[k];
        if (relative) { x += w * M.getX(v); y += w * M.getY(v); z += w * M.getZ(v); }
        else { x += w * (M.getX(v) - P.getX(v)); y += w * (M.getY(v) - P.getY(v)); z += w * (M.getZ(v) - P.getZ(v)); }
      }
      s = [x, y, z]; shaped.set(v, s);
      return s;
    };
    // her facing at each, over all of her drawn triangles round it -- and round every copy of it at her texture's seams
    const facing = new Map<number, [number, number, number]>();
    const W0 = this.weld!, copies = new Map<number, number[]>();
    for (const v of local.keys()) { const r = W0[v]; let l = copies.get(r); if (!l) copies.set(r, (l = [])); l.push(v); }
    const faceSum = (v: number, out: [number, number, number]) => {
      for (let j = this.adjStart[v]; j < this.adjStart[v + 1]; j++) {
        const t = this.adjTri[j] * 3, A = shapedAt(index[t]), B = shapedAt(index[t + 1]), C = shapedAt(index[t + 2]);
        const ux = B[0] - A[0], uy = B[1] - A[1], uz = B[2] - A[2], wx = C[0] - A[0], wy = C[1] - A[1], wz = C[2] - A[2];
        out[0] += uy * wz - uz * wy; out[1] += uz * wx - ux * wz; out[2] += ux * wy - uy * wx;
      }
    };
    for (const [r, vs] of copies) {
      const sum: [number, number, number] = [0, 0, 0];
      // (every copy of the point in her mesh, not only the band's: its far side's triangles are round it too)
      for (const v of vs) faceSum(v, sum);
      void r;
      const l = Math.hypot(sum[0], sum[1], sum[2]) || 1;
      for (const v of vs) facing.set(v, [sum[0] / l, sum[1] / l, sum[2] / l]);
    }
    // laid: her point, out along her facing by its lift; her rest place and facing for its fabric; the hem's numbers; her bones and springs
    const lift = spec.lift * this.tune.lift;
    const mP = mg.getAttribute('position') as THREE.BufferAttribute, mN = mg.getAttribute('normal') as THREE.BufferAttribute;
    const mR = mg.getAttribute('fabricRest') as THREE.BufferAttribute, mRN = mg.getAttribute('fabricRestNormal') as THREE.BufferAttribute, mH = mg.getAttribute(HEM_PLACE) as THREE.BufferAttribute;
    const mSI = mg.getAttribute('skinIndex') as THREE.BufferAttribute, mSW = mg.getAttribute('skinWeight') as THREE.BufferAttribute;
    const RN = g.getAttribute('fabricRestNormal') as THREE.BufferAttribute | undefined, SI = g.getAttribute('skinIndex'), SW = g.getAttribute('skinWeight');
    const J = g.getAttribute(JIGGLE_ATTRIBUTE) as THREE.BufferAttribute | undefined, mJ = mg.getAttribute(JIGGLE_ATTRIBUTE) as THREE.BufferAttribute | undefined;
    for (let i = 0; i < count; i++) {
      const v = S[i], p = shapedAt(v), f = facing.get(v)!;
      mP.setXYZ(i, p[0] + f[0] * lift, p[1] + f[1] * lift, p[2] + f[2] * lift);
      mN.setXYZ(i, f[0], f[1], f[2]);
      mR.setXYZ(i, R.getX(v), R.getY(v), R.getZ(v));
      if (RN) mRN.setXYZ(i, RN.getX(v), RN.getY(v), RN.getZ(v)); else mRN.setXYZ(i, f[0], f[1], f[2]);
      mH.setXYZ(i, R.getY(v), FS ? FS.getY(v) : 0, PS ? PS.getY(v) : 0);
      for (let q = 0; q < 4; q++) { mSI.setComponent(i, q, SI.getComponent(v, q)); mSW.setComponent(i, q, SW.getComponent(v, q)); }
      if (J && mJ) mJ.setXYZ(i, J.getX(v), J.getY(v), J.getZ(v));
    }
    const I = mg.index!;
    let w = 0;
    for (const t of keep) for (let q = 0; q < 3; q++) I.setX(w++, local.get(index[t + q])!);
    this.triangles = keep.length;
    mg.setDrawRange(0, w);
    for (const a of [mP, mN, mR, mRN, mH, mSI, mSW, I, ...(mJ ? [mJ] : [])]) a.needsUpdate = true;
    mg.computeBoundingSphere();
  }
}

/** Each of her points' first copy at its rest place (her texture's seams cut her mesh into copies of one point). */
function weldOf(R: THREE.BufferAttribute): Int32Array {
  const n = R.count, out = new Int32Array(n), seen = new Map<string, number>(), q = 1e5;
  for (let v = 0; v < n; v++) {
    const k = `${Math.round(R.getX(v) * q)},${Math.round(R.getY(v) * q)},${Math.round(R.getZ(v) * q)}`;
    const at = seen.get(k);
    if (at === undefined) { seen.set(k, v); out[v] = v; } else out[v] = at;
  }
  return out;
}
