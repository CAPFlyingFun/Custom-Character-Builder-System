/**
 * THE JOGGERS AS AN EXTRA SKIN IN THE ROOM (FIT 0; Joshua, 2026-12-18: "Can you not make the pants cloth and like an extra
 * skin, or maybe between skin and cloth?" -- "Sounds good. Go ahead"; its pure part `shellSpans.ts`). The same particles as
 * the cloth joggers, laid on her outline `SHELL.off` off her (`trousers.ts` `placeJoggers`'s `shell`) and bound there, and
 * NOTHING SIMULATED: each frame
 * 1. each particle near her skin where its spot of her carries it now (`ClothSkin.pinTargets`: her bones, her shapes, her
 *    pose's fields, her springs, as her skin is posed on the CPU);
 * 2. its waistband, where the cloth's is carried (`carried`): by her pelvis as she stands now, its share (`carryShare`) --
 *    at the small of her back by her skin, as the cloth's (roomTrousers.ts `JOGGERS_BACK`);
 * 3. its waist cord's move (`shift`, roomTrousers.ts `JOGGERS_CORD`, in her bind frame) on every particle by its share
 *    (`follow`: its waistband all of it, under it less, none 10 cm under: `SKIRT_CORD.follow`, as a skirt's places);
 * 4. its SPANS laid by the shell round them (`relaxSpans`: over the cleft of her seat, her groin's creases, under her crotch);
 * 5. all of it put out of her skin where it is now (`sheetOutOfSkin`, as a skirt's sheet at FIT 0), to `SHELL.floor`;
 * 6. drawn: its triangles' own facing.
 * three.js, the room's side.
 */
import * as THREE from 'three';
import { ClothSkin } from '../clothSkin';
import { createContacts, type SkinContacts } from '../clothTypes';
import { clothNormals } from '../briefCloth';
import { CUT_EDGE_ATTRIBUTE } from './cutEdge';
import type { GarmentBinding } from './bind';
import type { SewnGarment } from './types';
import { SHELL, neighboursAlong, relaxSpans, shellSpans, type ShellSpans } from './shellSpans';


export interface RoomShellOptions {
  readonly body: THREE.SkinnedMesh;
  readonly sewn: SewnGarment;
  /** Each particle's spot of her skin, where the shell was laid (`TailoredJoggers.shell.binding`). */
  readonly binding: GarmentBinding;
  /** The shell's particles at rest (her rest frame, metres). */
  readonly places: Float32Array;
  readonly scale: number;
  readonly offset: readonly [number, number, number];
  readonly unitsPerMetre: number;
  readonly material: THREE.Material;
  readonly armBones: readonly number[];
  readonly trunkOnly: Uint8Array;
  readonly skinTriangles?: ArrayLike<number> | null;
  /** The fabric's rest surface (as `GarmentCloth`'s). */
  readonly fabricRest?: Float32Array;
  /** The bone that carries its waistband and turns its spans (her pelvis). */
  readonly bone: number;
  /** Its waistband (1 a particle), carried by `bone` by its share (`carryShare`, 1 absent); null: all of it on her skin. */
  readonly carried?: Uint8Array | null;
  readonly carryShare?: Float32Array | null;
  /** Each particle's share of its own height in her pelvis (`bone`) kept, where her skin carries it (roomTrousers.ts `SHELL_WAIST_LEVEL`); null: none. */
  readonly level?: Float32Array | null;
  /** Each particle's share of its waist cord's move (`shift`); null: none. */
  readonly follow?: Float32Array | null;
  /** Each particle's extra stand-off off her (metres: over her opening's area, `TailoredJoggers.shell.extra`); null: none. */
  readonly extra?: Float32Array | null;
  /** Spans whatever their distance from her (round her crotch: `TailoredJoggers.shell.crotch`). */
  readonly spanAlso?: Uint8Array | null;
  /** Never spans (its waistband's edge: `TailoredJoggers.shell.waist`). */
  readonly anchored?: Uint8Array | null;
  /** Its spans' threshold, and how it lies and is kept out of her (`SHELL` absent). */
  readonly tune?: Partial<typeof SHELL>;
}

/**
 * GAME TUNING: its waistband's edge and `rings` rings under it evened along the shell each frame, `passes` of Taubin -- the
 * edge along itself alone (evened over the rings under it too, it drew in toward them).
 */
export const SHELL_EDGE = Object.freeze({ rings: 4, passes: 3 });

/**
 * Each point put out of her skin (as `clothSkirt.ts` `sheetOutOfSkin`, each its own floor): against the nearest of her found
 * under it (`point`, `normal`, three a point; no normal: none found), squarely behind that skin and no deeper than `deep`
 * it is in her and is put straight out through it to its floor (`off`); before it or off an edge of it, and nearer than its
 * floor, out to it the way it lies. How many were moved, and the furthest.
 */
export function outOfSkin(x: Float32Array, point: ArrayLike<number>, normal: ArrayLike<number>, off: ArrayLike<number>, deep: number, behind = 0.5): { put: number; most: number } {
  let put = 0, most = 0;
  for (let p = 0, p3 = 0; p < off.length; p++, p3 += 3) {
    const nx = normal[p3], ny = normal[p3 + 1], nz = normal[p3 + 2];
    if (nx === 0 && ny === 0 && nz === 0) continue;
    const dx = x[p3] - point[p3], dy = x[p3 + 1] - point[p3 + 1], dz = x[p3 + 2] - point[p3 + 2], along = dx * nx + dy * ny + dz * nz, far = Math.sqrt(dx * dx + dy * dy + dz * dz), o = off[p];
    let moved = 0;
    if (along < -behind * far) {
      if (far > deep) continue;
      moved = o - along;
      x[p3] += nx * moved; x[p3 + 1] += ny * moved; x[p3 + 2] += nz * moved;
    } else {
      if (far >= o || far < 1e-9) continue;
      moved = o - far;
      const k = moved / far;
      x[p3] += dx * k; x[p3 + 1] += dy * k; x[p3 + 2] += dz * k;
    }
    put++; if (moved > most) most = moved;
  }
  return { put, most };
}

export class RoomShell {
  readonly mesh: THREE.Mesh;
  readonly spans: ShellSpans;
  /** Its waist cord's move now, each particle's, in her bind frame (roomTrousers.ts `stepCord`); null: none. */
  shift: Float32Array | null = null;
  private readonly options: RoomShellOptions;
  private readonly tune: typeof SHELL;
  private readonly skin: ClothSkin;
  private readonly contacts: SkinContacts;
  private readonly n: number;
  private readonly all: Uint32Array;
  private readonly x: Float32Array;
  private readonly target: Float32Array;
  private readonly deltaNow: Float32Array;
  private readonly bindRest: Float32Array;
  private readonly normals: Float32Array;
  /** Each particle's floor off her skin (world units): `SHELL.floor`, and its extra over her opening's area. */
  private readonly floorOf: Float32Array;
  private readonly position: THREE.BufferAttribute;
  private readonly normal: THREE.BufferAttribute;
  private primed = false;
  private readonly m = new THREE.Matrix4();
  private readonly to = new THREE.Matrix4();
  private readonly v = new THREE.Vector3();
  private shown = { ms: 0, put: 0, most: 0 };
  /** Its band under its waistband's edge evened each frame (`SHELL_EDGE`): its particles, by ring (0 the edge), and scratch. */
  private readonly edgeBand: Uint32Array;
  private readonly edgeNext: Float32Array;
  private readonly edgeRing: Int32Array;

  constructor(options: RoomShellOptions) {
    this.options = options;
    const tune = this.tune = { ...SHELL, ...(options.tune ?? {}) }, { sewn, body } = options, n = this.n = sewn.count, M = options.unitsPerMetre;
    // what is a span: further off her than `anchor` at rest, never its waistband
    const keep = options.anchored ?? options.carried ?? null;
    if (keep && options.carried && options.anchored) for (let p = 0; p < n; p++) if (options.carried[p]) keep[p] = 1;
    this.spans = shellSpans(options.places, options.binding.distance, sewn.edges, keep, tune.anchor, options.spanAlso ?? null);
    this.deltaNow = new Float32Array(this.spans.free.length * 3);
    // its waistband's edge and the rings under it (`SHELL_EDGE`)
    {
      const ring = new Int32Array(n).fill(-1), { start, list } = this.spans.graph, order: number[] = [];
      let front: number[] = [];
      if (options.anchored) for (let p = 0; p < n; p++) if (options.anchored[p]) { ring[p] = 0; front.push(p); order.push(p); }
      for (let r = 1; r <= SHELL_EDGE.rings && front.length; r++) {
        const next: number[] = [];
        for (const p of front) for (let k = start[p]; k < start[p + 1]; k++) { const q = list[k]; if (ring[q] < 0) { ring[q] = r; next.push(q); order.push(q); } }
        front = next;
      }
      this.edgeBand = Uint32Array.from(order); this.edgeNext = new Float32Array(order.length * 3); this.edgeRing = ring;
    }
    this.skin = new ClothSkin(body, options.binding, { thickness: tune.floor * M, armBones: options.armBones, trunkOnly: options.trunkOnly, rescueOver: 0.02 * M, neighbours: neighboursAlong(n, sewn.edges), neighbourSeed: true, ...(options.skinTriangles ? { triangles: options.skinTriangles } : {}) });
    this.contacts = createContacts(n);
    this.all = Uint32Array.from({ length: n }, (_, i) => i);
    this.x = new Float32Array(n * 3); this.target = new Float32Array(n * 3); this.normals = new Float32Array(n * 3);
    this.floorOf = new Float32Array(n);
    for (let p = 0; p < n; p++) this.floorOf[p] = (tune.floor + (options.extra?.[p] ?? 0)) * M;
    // its waistband's places in her bind frame (her bind matrix over her geometry: what her pelvis carries)
    this.bindRest = new Float32Array(n * 3);
    const v = this.v, P = options.places;
    for (let p = 0; p < n; p++) {
      v.set((P[p * 3] - options.offset[0]) / options.scale, (P[p * 3 + 1] - options.offset[1]) / options.scale, (P[p * 3 + 2] - options.offset[2]) / options.scale).applyMatrix4(body.bindMatrix);
      this.bindRest[p * 3] = v.x; this.bindRest[p * 3 + 1] = v.y; this.bindRest[p * 3 + 2] = v.z;
    }
    // drawing, as GarmentCloth draws
    const nv = sewn.vertexParticle.length, g = new THREE.BufferGeometry();
    this.position = new THREE.BufferAttribute(new Float32Array(nv * 3), 3).setUsage(THREE.DynamicDrawUsage);
    this.normal = new THREE.BufferAttribute(new Float32Array(nv * 3), 3).setUsage(THREE.DynamicDrawUsage);
    g.setAttribute('position', this.position);
    g.setAttribute('normal', this.normal);
    g.setAttribute('uv', new THREE.BufferAttribute(Float32Array.from(sewn.uv), 2));
    g.setAttribute(CUT_EDGE_ATTRIBUTE, new THREE.BufferAttribute(new Float32Array(nv).fill(1), 1));
    if (options.fabricRest) {
      const fr = new Float32Array(nv * 3);
      for (let k = 0; k < nv; k++) { const p = sewn.vertexParticle[k]; for (let c = 0; c < 3; c++) fr[k * 3 + c] = options.fabricRest[p * 3 + c]; }
      g.setAttribute('fabricRest', new THREE.BufferAttribute(fr, 3));
      const rg = new THREE.BufferGeometry(); rg.setAttribute('position', new THREE.BufferAttribute(fr, 3)); rg.setIndex(new THREE.BufferAttribute(sewn.renderTriangles, 1)); rg.computeVertexNormals();
      g.setAttribute('fabricRestNormal', rg.getAttribute('normal')); rg.dispose();
    }
    g.setIndex(new THREE.BufferAttribute(sewn.renderTriangles.slice(), 1));
    this.mesh = new THREE.Mesh(g, options.material);
    this.mesh.name = 'sarah-procedural-joggers-shell';
    this.mesh.frustumCulled = false;
    this.mesh.matrixAutoUpdate = false;
  }

  /** Laid afresh where its spots of her are (a pose switch): her skin's walk starts again from each one's bound place. */
  restart(): void { this.primed = false; }

  /** Her pelvis now: her bind frame into the world. */
  private carry(out: THREE.Matrix4): THREE.Matrix4 {
    const body = this.options.body, sk = body.skeleton, b = this.options.bone;
    return out.multiplyMatrices(sk.bones[b].matrixWorld, sk.boneInverses[b]).premultiply(this.to.multiplyMatrices(body.matrixWorld, body.bindMatrixInverse));
  }

  /** One frame (her world matrices current). */
  frame(): void {
    const t0 = performance.now(), o = this.options, n = this.n, x = this.x, T = this.target, tune = this.tune, M = o.unitsPerMetre;
    // 1. where her skin carries each (this refreshes her pose for the walk below)
    if (!this.primed) this.skin.initial(T);
    this.skin.pinTargets(this.all, this.options.binding.offset, T);
    const C = this.carry(this.m), e = C.elements, v = this.v;
    // 2. its waistband by her pelvis, by its share
    const carried = o.carried, share = o.carryShare;
    if (carried) for (let p = 0; p < n; p++) {
      if (!carried[p]) continue;
      const k = share ? share[p] : 1;
      if (!(k > 0)) continue;
      v.set(this.bindRest[p * 3], this.bindRest[p * 3 + 1], this.bindRest[p * 3 + 2]).applyMatrix4(C);
      const p3 = p * 3;
      T[p3] += (v.x - T[p3]) * k; T[p3 + 1] += (v.y - T[p3 + 1]) * k; T[p3 + 2] += (v.z - T[p3 + 2]) * k;
    }
    // 2b. its waistband level in her pelvis: where her skin carries it, moved along her pelvis's up to its own height there
    const level = o.level;
    if (level) {
      let ux = e[4], uy = e[5], uz = e[6];
      const ul = Math.hypot(ux, uy, uz) || 1; ux /= ul; uy /= ul; uz /= ul;
      for (let p = 0; p < n; p++) {
        const k = level[p];
        if (!(k > 0)) continue;
        v.set(this.bindRest[p * 3], this.bindRest[p * 3 + 1], this.bindRest[p * 3 + 2]).applyMatrix4(C);
        const p3 = p * 3, d = ((T[p3] - v.x) * ux + (T[p3 + 1] - v.y) * uy + (T[p3 + 2] - v.z) * uz) * k;
        T[p3] -= ux * d; T[p3 + 1] -= uy * d; T[p3 + 2] -= uz * d;
      }
    }
    // 3. its waist cord's move, by each one's share, as her pelvis carries it
    const shift = this.shift, follow = o.follow;
    if (shift && follow) for (let p = 0; p < n; p++) {
      const f = follow[p];
      if (!(f > 0)) continue;
      const sx = shift[p * 3], sy = shift[p * 3 + 1], sz = shift[p * 3 + 2], p3 = p * 3;
      T[p3] += (e[0] * sx + e[4] * sy + e[8] * sz) * f; T[p3 + 1] += (e[1] * sx + e[5] * sy + e[9] * sz) * f; T[p3 + 2] += (e[2] * sx + e[6] * sy + e[10] * sz) * f;
    }
    // 4. its spans: from where they were (laid afresh, where their spots put them), by the shell round them
    const S = this.spans, free = S.isFree;
    if (!this.primed) x.set(T);
    else for (let p = 0; p < n; p++) if (!free[p]) { const p3 = p * 3; x[p3] = T[p3]; x[p3 + 1] = T[p3 + 1]; x[p3 + 2] = T[p3 + 2]; }
    if (S.free.length) {
      // (each span's rest offset turned and sized as her pelvis carries her geometry: her bind matrix, then the carry)
      const b = o.body.bindMatrix.elements, D = S.delta, Dn = this.deltaNow, k = 1 / o.scale;
      for (let i = 0; i < S.free.length; i++) {
        const gx = D[i * 3] * k, gy = D[i * 3 + 1] * k, gz = D[i * 3 + 2] * k;
        const bx = b[0] * gx + b[4] * gy + b[8] * gz, by = b[1] * gx + b[5] * gy + b[9] * gz, bz = b[2] * gx + b[6] * gy + b[10] * gz;
        Dn[i * 3] = e[0] * bx + e[4] * by + e[8] * bz; Dn[i * 3 + 1] = e[1] * bx + e[5] * by + e[9] * bz; Dn[i * 3 + 2] = e[2] * bx + e[6] * by + e[10] * bz;
      }
      relaxSpans(x, S, Dn, this.primed ? tune.rounds : tune.rounds * 4);
    }
    // 4b. its waistband's edge and the band under it evened along the shell (`SHELL_EDGE`): carried by her skin a spot at a
    // time, seated at her 100 and 200% its edge stood 6 to 14 mm off the small of her back in waves (MEASURED, pictured)
    this.evenEdge(x);
    // 5. out of her skin where it is now
    this.skin.update(x, this.contacts, true);
    const put = outOfSkin(x, this.contacts.point, this.contacts.normal, this.floorOf, tune.deep * M);
    this.primed = true;
    // 6. drawn
    clothNormals(x, o.sewn.triangles, n, this.normals);
    const P = this.position.array as Float32Array, N = this.normal.array as Float32Array, vp = o.sewn.vertexParticle, Nn = this.normals;
    for (let k = 0; k < vp.length; k++) { const q = vp[k] * 3, j = k * 3; P[j] = x[q]; P[j + 1] = x[q + 1]; P[j + 2] = x[q + 2]; N[j] = Nn[q]; N[j + 1] = Nn[q + 1]; N[j + 2] = Nn[q + 2]; }
    this.position.needsUpdate = true; this.normal.needsUpdate = true;
    const s = this.shown, ms = performance.now() - t0;
    s.ms += (ms - s.ms) * 0.1; s.put = put.put; s.most = put.most / M;
  }

  /** `SHELL_EDGE`'s rounds of Taubin over its waistband's band, the shell round it held. */
  private evenEdge(x: Float32Array): void {
    const band = this.edgeBand, next = this.edgeNext, ring = this.edgeRing, { start, list } = this.spans.graph;
    for (let pass = 0; pass < SHELL_EDGE.passes * 2; pass++) {
      const k = pass % 2 === 0 ? 0.5 : -0.53;
      for (let i = 0; i < band.length; i++) {
        const p = band[i], a = start[p], b = start[p + 1], p3 = p * 3, edge = ring[p] === 0;
        let sx = 0, sy = 0, sz = 0, m = 0;
        for (let j = a; j < b; j++) { const q = list[j]; if (edge && ring[q] !== 0) continue; sx += x[q * 3]; sy += x[q * 3 + 1]; sz += x[q * 3 + 2]; m++; }
        if (!m) { next[i * 3] = x[p3]; next[i * 3 + 1] = x[p3 + 1]; next[i * 3 + 2] = x[p3 + 2]; continue; }
        next[i * 3] = x[p3] + k * (sx / m - x[p3]); next[i * 3 + 1] = x[p3 + 1] + k * (sy / m - x[p3 + 1]); next[i * 3 + 2] = x[p3 + 2] + k * (sz / m - x[p3 + 2]);
      }
      for (let i = 0; i < band.length; i++) { const p3 = band[i] * 3; x[p3] = next[i * 3]; x[p3 + 1] = next[i * 3 + 1]; x[p3 + 2] = next[i * 3 + 2]; }
    }
  }

  /** Its particles now (world, 3 each). */
  get positions(): Float32Array { return this.x; }
  /** Her skin under each particle as last found (world): point, facing, stand-off. */
  contactsNow(): { point: Float32Array; normal: Float32Array; standOff: Float32Array } { return { point: this.contacts.point, normal: this.contacts.normal, standOff: this.contacts.standOff }; }
  /** Her skin under particle `p` as last found, into `point` and `normal` at `o`; false: none found. */
  skinUnder(p: number, point: Float32Array, normal: Float32Array, o: number): boolean {
    const P = this.contacts.point, N = this.contacts.normal, i = p * 3;
    if (!this.primed || (N[i] === 0 && N[i + 1] === 0 && N[i + 2] === 0)) return false;
    for (let k = 0; k < 3; k++) { point[o + k] = P[i + k]; normal[o + k] = N[i + k]; }
    return true;
  }
  /** Milliseconds a frame (smoothed); how many particles were put out of her last frame, and the furthest (metres); its spans. */
  stats(): { ms: number; put: number; most: number; spans: number; depth: number; particles: number } {
    return { ms: this.shown.ms, put: this.shown.put, most: this.shown.most, spans: this.spans.free.length, depth: this.spans.depth, particles: this.n };
  }

  dispose(): void { this.mesh.removeFromParent(); this.mesh.geometry.dispose(); }
}
