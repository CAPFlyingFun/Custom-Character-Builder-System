/**
 * OUR OWN SKIN, THE TRUNK (`src/sarahlab/ownSkin/`): the template's make, its laying on her at 0% (her body file and the
 * room's 0% shape, `scripts/data/sarah-v2-shaped-0.bin`), its weights from her skeleton by rule, and what her T-pose and
 * a seat do to it. `scripts/ownSkin/trunk.mts` and `posed.mts` picture the same.
 */
import { readFileSync } from 'node:fs';
import { beforeAll, describe, expect, it } from 'vitest';
import { loadBody } from '../scripts/preview/body.mjs';
import { loadPosable, shaped } from '../scripts/preview/pose.mjs';
import { poseChain } from '../src/actor/bodyAngles';
import { posePose, type PoseSpec } from '../src/actor/poseLibrary';
import { vertexNormals } from '../src/sarahlab/gameSkin/link';
import { fourier, trunkAnchors, type HerJoints } from '../src/sarahlab/ownSkin/anchors';
import { OWN_SQUARE, squareRings, squareShare, stubRing } from '../src/sarahlab/ownSkin/bands';
import { creaseAcross, type HerSurface } from '../src/sarahlab/ownSkin/creases';
import { SurfaceGrid } from '../src/sarahlab/gameSkin/surfaceGrid';
import { bridgedNear, carried, evenedAt, layOnHer, type Laid } from '../src/sarahlab/ownSkin/fit';
import { linearSkin, skinStrain } from '../src/sarahlab/ownSkin/strain';
import { OWN_PART, lineWiggle, openEnds, stubChains, templateLines, templateNeighbours, templateTriangles, trunkTemplate } from '../src/sarahlab/ownSkin/template';
import { OWN_WEIGHTS, distanceFrom, ownWeights } from '../src/sarahlab/ownSkin/weights';
import { OPENING } from '../src/sarahlab/ownSkin/patches';

const template = trunkTemplate();

describe('our own skin: the trunk\'s template', () => {
  it('is 7,263 points in 7,184 quads, each edge in two quads but at its five open ends', () => {
    // (the test piece's trunk and stubs 3,279 points in 3,200 quads; its arms on to her wrists 18 rings of 24 more each, its
    // legs on to above her ankles 34 rings of 30, its feet 18 rings of 30 to the root of her toes)
    expect(template.count).toBe(7263);
    expect(template.quads.length / 4).toBe(7184);
    const uses = new Map<string, number>();
    for (let q = 0; q < template.quads.length; q += 4) {
      const four = Array.from(template.quads.subarray(q, q + 4));
      expect(new Set(four).size).toBe(4);
      for (let k = 0; k < 4; k++) { const a = four[k], b = four[(k + 1) % 4], key = a < b ? `${a},${b}` : `${b},${a}`; uses.set(key, (uses.get(key) ?? 0) + 1); }
    }
    const open = new Set<number>();
    for (const [key, n] of uses) { expect(n).toBeLessThanOrEqual(2); if (n === 1) for (const v of key.split(',')) open.add(Number(v)); }
    const ends = new Set(openEnds(template).flatMap((l) => Array.from(l)));
    expect([...open].sort((a, b) => a - b)).toEqual([...ends].sort((a, b) => a - b));
  });

  it('runs each stub\'s columns from its loop to its end, a neighbour at each step', () => {
    const nb = templateNeighbours(template), chains = stubChains(template), L = template.loops;
    expect(chains.length).toBe(L.armL.length + L.armR.length + L.legL.length + L.legR.length);
    for (const chain of chains) {
      const part = template.part[chain[1]];
      expect(chain.length).toBe(1 + (part === OWN_PART.armL || part === OWN_PART.armR ? template.plan.armRings : template.plan.legRings));
      for (let i = 1; i < chain.length; i++) expect(Array.from(nb.list.subarray(nb.start[chain[i]], nb.start[chain[i] + 1]))).toContain(chain[i - 1]);
    }
  });

  it('tells how far along it a point is from a loop', () => {
    // laid flat: a point's place its column and its row, a centimetre apart
    const flat = new Float64Array(template.count * 3);
    for (let v = 0; v < template.count; v++) { flat[v * 3] = template.col[v] * 0.01; flat[v * 3 + 1] = template.ring[v] * 0.01 + template.part[v]; }
    const d = distanceFrom(template, flat, template.loops.neck);
    for (const v of template.loops.neck) expect(d[v]).toBe(0);
    const under = Array.from({ length: template.count }, (_, v) => v).filter((v) => template.part[v] === OWN_PART.trunk && template.ring[v] === template.plan.rows - 2 && template.col[v] === 0);
    expect(d[under[0]]).toBeCloseTo(0.01, 6);
  });
});

describe('our own skin on her: the trunk laid at her 0%', () => {
  let laid: Laid, missed = 0, her: Awaited<ReturnType<typeof loadPosable>>, oJ: Uint16Array, oW: Float32Array, tris: Uint32Array, crease: HerSurface, arm: HerSurface;
  beforeAll(async () => {
    const body = await loadBody({ picture: false });
    const raw = readFileSync('scripts/data/sarah-v2-shaped-0.bin'), mesh0 = new Float32Array(raw.buffer, raw.byteOffset, raw.byteLength / 4);
    const her0 = new Float32Array(mesh0.length);
    for (let i = 0; i < mesh0.length; i += 3) { her0[i] = 0.89974678 * mesh0[i]; her0[i + 1] = 0.89974678 * mesh0[i + 1] + 0.8002533; her0[i + 2] = 0.89974678 * mesh0[i + 2] - 0.0340415; }
    const herLaid = bridgedNear(her0, body.index, [0, 0.8, -0.06], 0.12);
    const names = { hipL: 'Bone_014', hipR: 'Bone_009', kneeL: 'Bone_013', kneeR: 'Bone_008', ankleL: 'Bone_012', ankleR: 'Bone_007', shoulderL: 'Bone_026', shoulderR: 'Bone_021', elbowL: 'Bone_025', elbowR: 'Bone_020', wristL: 'Bone_024', wristR: 'Bone_019', toesL: 'Bone_011', toesR: 'Bone_006' } as const;
    const J = Object.fromEntries(Object.entries(names).map(([k, name]) => [k, body.joint(name)])) as unknown as HerJoints;
    const skin = { pos: herLaid, index: body.index, normal: vertexNormals(herLaid, body.index), limb: body.limb };
    crease = { pos: her0, index: body.index, normal: vertexNormals(her0, body.index) };
    { const at: number[] = []; for (let t = 0; t < body.index.length; t += 3) if (Math.max(body.limb[body.index[t]], body.limb[body.index[t + 1]], body.limb[body.index[t + 2]]) >= 0.5) at.push(body.index[t], body.index[t + 1], body.index[t + 2]); arm = { pos: herLaid, index: Uint32Array.from(at), normal: skin.normal }; }
    const a = trunkAnchors(template, skin, J, crease);
    missed = a.missed;
    laid = layOnHer(template, a.anchors, skin, {}, a.soft, stubChains(template));
    tris = templateTriangles({ ...template, quads: laid.quads }, laid.pos);
    her = await loadPosable('female');
    const j = her.measure.joints;
    ({ joints: oJ, weights: oW } = ownWeights({ ...template, quads: laid.quads }, laid.pos, {
      pelvis: j.pelvis, spine: j.spine, chest: j.chest, neck: j.neck, shoulderL: j.shoulderL, shoulderR: j.shoulderR, hipL: j.hipL, hipR: j.hipR,
      spineY: her.bind[j.spine].y, chestY: her.bind[j.chest].y,
      bend: Object.fromEntries((['L', 'R'] as const).flatMap((s) => {
        const at = (k: number) => [her.bind[k].x, her.bind[k].y, her.bind[k].z];
        return [[`arm${s}`, { lower: j[`elbow${s}`], end: j[`wrist${s}`], at: [at(j[`shoulder${s}`]), at(j[`elbow${s}`]), at(j[`wrist${s}`])] }],
          [`leg${s}`, { lower: j[`knee${s}`], end: j[`ankle${s}`], at: [at(j[`hip${s}`]), at(j[`knee${s}`]), at(j[`ankle${s}`])] }]];
      })) as never,
    }));
  }, 180_000);

  it('lays each limb on to her wrist and to above her ankle: its columns in order round it, even round its end', () => {
    // (MEASURED 2026-12-21, laid at her 0%: past the held ring a column's way round her thigh or shin moves no more than 30
    // degrees from ring to ring as it comes even; at her wrist the columns 6 to 7 mm apart, over her ankle 7)
    for (const [limb, part, rings] of [['armL', OWN_PART.armL, template.plan.armRings], ['armR', OWN_PART.armR, template.plan.armRings], ['legL', OWN_PART.legL, template.plan.legRings], ['legR', OWN_PART.legR, template.plan.legRings]] as const) {
      const K = template.loops[limb].length, ring = (r: number) => { const out = new Array<number>(K); for (let v = 0; v < template.count; v++) if (template.part[v] === part && template.ring[v] === r) out[template.col[v]] = v; return out; };
      const P = (v: number) => [laid.pos[v * 3], laid.pos[v * 3 + 1], laid.pos[v * 3 + 2]];
      const end = ring(rings), gaps = end.map((v, k) => Math.hypot(...P(v).map((x, i) => x - P(end[(k + 1) % K])[i])));
      expect(Math.min(...gaps) / Math.max(...gaps)).toBeGreaterThan(0.75);
      // each column's way round its ring's middle, from one ring to the next
      let prev: number[] | null = null;
      for (let r = 1; r <= rings; r++) {
        const now = ring(r), c = now.map(P).reduce((a, p) => a.map((x, i) => x + p[i] / K), [0, 0, 0]);
        const up = r > 1 ? ring(r - 1).map(P).reduce((a, p) => a.map((x, i) => x + p[i] / K), [0, 0, 0]) : c, ax = c.map((x, i) => x - up[i]);
        const a = Math.hypot(...ax) > 1e-6 ? ax.map((x) => x / Math.hypot(...ax)) : [0, -1, 0];
        let f = [0, 0, 1]; const d = f[0] * a[0] + f[1] * a[1] + f[2] * a[2]; f = f.map((x, i) => x - d * a[i]); const fl = Math.hypot(...f); f = f.map((x) => x / fl);
        const o = [a[1] * f[2] - a[2] * f[1], a[2] * f[0] - a[0] * f[2], a[0] * f[1] - a[1] * f[0]];
        const ang = now.map((v) => { const p = P(v).map((x, i) => x - c[i]); return Math.atan2(p[0] * o[0] + p[1] * o[1] + p[2] * o[2], p[0] * f[0] + p[1] * f[1] + p[2] * f[2]); });
        if (prev && r > (part === OWN_PART.armL || part === OWN_PART.armR ? template.plan.armHeld! : template.plan.legHeld!)) for (let k = 0; k < K; k++) {
          let dd = Math.abs(ang[k] - prev[k]); if (dd > Math.PI) dd = 2 * Math.PI - dd;
          expect(dd * 180 / Math.PI).toBeLessThan(30);
        }
        prev = ang;
      }
    }
  });

  it('lays each foot round her heel to the root of her toes: its heel as far out as hers, its columns even round it', () => {
    // MEASURED 2026-12-21, her left: her heel's furthest each way from straight back to straight down, ours 0.7 to 1.4 mm short
    // of hers (the root of her toes: 1.8); round each of its rings the columns 5 to 12 mm apart, no gap under half the widest
    const raw = readFileSync('scripts/data/sarah-v2-shaped-0.bin'), m0 = new Float32Array(raw.buffer, raw.byteOffset, raw.byteLength / 4);
    for (const deg of [0, 30, 45, 60]) {
      const a = (deg * Math.PI) / 180, d = [0, -Math.sin(a), -Math.cos(a)];
      let hers = -Infinity, ours = -Infinity;
      for (let i = 0; i < m0.length; i += 3) { const x = 0.89974678 * m0[i], y = 0.89974678 * m0[i + 1] + 0.8002533, z = 0.89974678 * m0[i + 2] - 0.0340415; if (x > 0.03 && y < 0.2) hers = Math.max(hers, y * d[1] + z * d[2]); }
      for (let v = 0; v < template.count; v++) if (template.part[v] === OWN_PART.footL) ours = Math.max(ours, laid.pos[v * 3 + 1] * d[1] + laid.pos[v * 3 + 2] * d[2]);
      expect(hers - ours).toBeLessThan(0.003);
    }
    for (const part of [OWN_PART.footL, OWN_PART.footR]) {
      const K = template.loops.legEndL.length;
      for (let r = 1; r <= template.plan.footRings!; r++) {
        const ring = new Array<number>(K); for (let v = 0; v < template.count; v++) if (template.part[v] === part && template.ring[v] === r) ring[template.col[v]] = v;
        const gaps = ring.map((v, k) => Math.hypot(laid.pos[v * 3] - laid.pos[ring[(k + 1) % K] * 3], laid.pos[v * 3 + 1] - laid.pos[ring[(k + 1) % K] * 3 + 1], laid.pos[v * 3 + 2] - laid.pos[ring[(k + 1) % K] * 3 + 2]));
        expect(Math.min(...gaps) / Math.max(...gaps)).toBeGreaterThan(0.4);
      }
    }
  });

  it('bends each limb\'s weights at its elbow or knee and its wrist: its held ring its upper bone\'s, its end at her wrist half her hand\'s', () => {
    const j = her.measure.joints, w = (v: number, bone: number) => { let s = 0; for (let k = 0; k < 4; k++) if (oJ[v * 4 + k] === bone) s += oW[v * 4 + k]; return s; };
    for (const [limb, part, upper, lower, end] of [['armL', OWN_PART.armL, j.shoulderL, j.elbowL, j.wristL], ['legR', OWN_PART.legR, j.hipR, j.kneeR, j.ankleR]] as const) {
      const arm = part === OWN_PART.armL, H = arm ? template.plan.armHeld! : template.plan.legHeld!, R = arm ? template.plan.armRings : template.plan.legRings;
      for (let v = 0; v < template.count; v++) {
        if (template.part[v] !== part) continue;
        if (template.ring[v] === H) expect(w(v, upper)).toBeGreaterThan(0.99);
        if (template.ring[v] === R) { if (arm) { expect(w(v, end)).toBeGreaterThan(0.3); expect(w(v, end)).toBeLessThan(0.7); } else expect(w(v, lower)).toBeGreaterThan(0.99); }
      }
      void limb;
    }
  });

  it('finds every anchor and lies on her skin', () => {
    expect(missed).toBe(0);
    const off = Array.from(laid.off).sort((a, b) => a - b);
    expect(off[Math.floor(off.length * 0.99)]).toBeLessThan(0.002);
    // (at the most 5.2 mm: an arm's stub is laid on her arm's own skin (`fit.ts`), and laid here as the trunk script first lays
    // it, before its first rings are laid square, a point of its second ring under her arm is 5.2 mm from it; laid square, 0.1)
    expect(off[off.length - 1]).toBeLessThan(0.006);
    for (const t of laid.tri) expect(t).toBeGreaterThanOrEqual(0);
  });

  it('walks an arm\'s first rings square across from its armscye under her arm (`squareRings`)', () => {
    // MEASURED 2026-12-21, her 0%, under each arm (the loop's points 1 to 5): laid, the first ring 1 to 7 mm across the loop and
    // up to 18 mm along it; walked, 9 to 14 mm across and at most 6 along
    const g = new SurfaceGrid(arm.pos, arm.index);
    for (const limb of ['armL', 'armR'] as const) {
      const loop = template.loops[limb], K = loop.length, P = (v: number) => [laid.pos[v * 3], laid.pos[v * 3 + 1], laid.pos[v * 3 + 2]];
      const rings = squareRings(template, limb, laid.pos, arm, g, OWN_SQUARE.rings, squareShare(template, limb));
      expect(rings.length).toBe(OWN_SQUARE.rings);
      const was = stubRing(template, limb);
      for (let k = 1; k <= 5; k++) {
        const L = P(loop[k]), a = P(loop[(k - 1 + K) % K]), b = P(loop[(k + 1) % K]), T = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], l = Math.hypot(T[0], T[1], T[2]);
        const split = (p: number[]) => { const d = [p[0] - L[0], p[1] - L[1], p[2] - L[2]], along = (d[0] * T[0] + d[1] * T[1] + d[2] * T[2]) / l; return { along: Math.abs(along), across: Math.sqrt(Math.max(0, d[0] ** 2 + d[1] ** 2 + d[2] ** 2 - along ** 2)) }; };
        const now = split([rings[0][k * 3], rings[0][k * 3 + 1], rings[0][k * 3 + 2]]), before = split(P(was[k]));
        expect(now.across).toBeGreaterThan(0.007);
        expect(now.along).toBeLessThan(0.008);
        expect(now.along / now.across).toBeLessThan(Math.max(0.6, before.along / before.across));
      }
    }
  });

  it('lays each leg\'s loop on her crease where she has one, a smooth line', () => {
    // (Joshua, 2026-12-20, of the crotch and under the arms: "Both".) MEASURED 2026-12-20 on her at 0%: before it, her groin's
    // crease and the fold under each cheek 12 mm off our loops at the middle (p50) where she has one, 28 at the most; on them
    // now, 0.2 mm (p90 1.0) along the 9 cm of them its arc round her hip follows (its run by her crotch held where it was
    // laid, and 2 cm at each corner: not counted)
    const P = laid.pos, at = (v: number): [number, number, number] => [P[v * 3], P[v * 3 + 1], P[v * 3 + 2]];
    const outer = template.plan.columns / 2 - template.plan.bridgeWidth;
    for (const [loop, end] of [[template.loops.legL, template.loops.legEndL], [template.loops.legR, template.loops.legEndR]] as const) {
      const c = [0, 1, 2].map((k) => Array.from(end).reduce((s, v) => s + P[v * 3 + k], 0) / end.length);
      const pts = Array.from(loop, at), f = creaseAcross(crease, pts, (p) => [c[0] - p[0], c[1] - p[1], c[2] - p[2]]);
      // its arc round her hip and under her seat (from her groin's corner to the corner under her seat), less 2 cm at each end
      const L = [0]; for (let i = 1; i <= pts.length; i++) L.push(L[i - 1] + Math.hypot(...[0, 1, 2].map((k) => pts[i % pts.length][k] - pts[i - 1][k])));
      const s1 = L[outer] / L[pts.length], e = 0.02 / L[pts.length];
      const offs: number[] = [];
      for (let k = 0; k < f.off.length; k++) if (f.weight[k] > 0.5 && f.share[k] > e && f.share[k] < s1 - e) offs.push(Math.abs(f.off[k]));
      offs.sort((a, b) => a - b);
      console.log(`leg loop: ${offs.length} steps on her crease; off it p50 ${(offs[offs.length >> 1] * 1000).toFixed(1)} mm, p90 ${(offs[Math.floor(offs.length * 0.9)] * 1000).toFixed(1)}`);
      expect(offs.length).toBeGreaterThan(40);
      expect(offs[offs.length >> 1]).toBeLessThan(0.002);
      // and it turns no corner but at its two (her groin's, and under her seat)
      for (let i = 0; i < pts.length; i++) {
        if (i === 0 || i === outer) continue;
        const a = pts[(i - 1 + pts.length) % pts.length], b = pts[i], d = pts[(i + 1) % pts.length];
        const u = [0, 1, 2].map((k) => b[k] - a[k]), w = [0, 1, 2].map((k) => d[k] - b[k]);
        const turn = (Math.acos(Math.min(1, (u[0] * w[0] + u[1] * w[1] + u[2] * w[2]) / (Math.hypot(...u) * Math.hypot(...w)))) * 180) / Math.PI;
        expect(turn).toBeLessThan(50);
      }
    }
  });

  it('lays each armscye\'s front and back on the fold where her arm meets her chest and her back', () => {
    // MEASURED 2026-12-20 on her at 0%: before it, that fold 15.0 and 11.1 mm off our armscyes' fronts (p50), 9.4 and 5.8
    // off their backs; now 2.4 and 1.6, 4.1 and 1.7 (eased off over 4 cm into the side held under her arm)
    const P = laid.pos, at = (v: number): [number, number, number] => [P[v * 3], P[v * 3 + 1], P[v * 3 + 2]];
    for (const [loop, end] of [[template.loops.armL, template.loops.armEndL], [template.loops.armR, template.loops.armEndR]] as const) {
      const c = [0, 1, 2].map((k) => Array.from(end).reduce((s, v) => s + P[v * 3 + k], 0) / end.length);
      const f = creaseAcross(crease, Array.from(loop, at), (p) => [c[0] - p[0], c[1] - p[1], c[2] - p[2]]);
      for (const [lo, hi] of [[0.25, 0.5], [0.75, 1]]) {
        const offs = [...f.off].filter((_, k) => f.weight[k] >= 0.5 && f.share[k] >= lo && f.share[k] < hi).map(Math.abs).sort((a, b) => a - b);
        console.log(`armscye ${lo < 0.5 ? 'back' : 'front'}: ${offs.length} steps on her crease; off it p50 ${(offs[offs.length >> 1] * 1000).toFixed(1)} mm`);
        expect(offs.length).toBeGreaterThan(20);
        expect(offs[offs.length >> 1]).toBeLessThan(0.005);
      }
    }
  });

  it('rings the base of her neck on one smooth curve, a level ray at each way round', () => {
    // MEASURED 2026-12-20: in the tilted plane it was 6.5 mm off a smooth curve at the notch between her collarbones, the notch
    // 1.2 cm higher than its sides (a crew neck along the next rings drawn wavy); now on the curve to the bit
    const samples = Array.from(template.loops.neck, (v) => [Math.atan2(laid.pos[v * 3], laid.pos[v * 3 + 2] + 0.115), laid.pos[v * 3 + 1]] as [number, number]);
    const fit = fourier(samples, 2);
    for (const [t, y] of samples) expect(Math.abs(y - fit(t))).toBeLessThan(0.0005);
  });

  it('lays its rings and columns as even curves (but at the arm holes\' and the gusset\'s corners)', () => {
    // MEASURED 2026-12-20: a point off where its line's four nearest put it, its rings p95 0.60 mm, its columns 0.46
    const own = { ...template, quads: laid.quads }, { lines, closed } = templateLines(own);
    const nrm = vertexNormals(Float32Array.from(laid.pos), tris), w = lineWiggle(lines, closed, laid.pos, nrm), all: number[] = [];
    lines.forEach((line, li) => line.forEach((v, i) => { if (template.part[v] === OWN_PART.trunk && template.ring[v] > 1 && template.ring[v] < template.plan.rows - 1 && (closed[li] || (i >= 2 && i <= line.length - 3))) all.push(w[li][i]); }));
    all.sort((a, b) => a - b);
    expect(all[Math.floor(all.length * 0.95)]).toBeLessThan(0.0012);
  });

  it('has even edges, a stub\'s columns most of all', () => {
    const s = skinStrain(laid.pos, laid.pos, tris);
    expect(s.edges).toBeGreaterThan(6000);
    let least = Infinity, most = 0;
    for (let t = 0; t < tris.length; t += 3) for (let k = 0; k < 3; k++) {
      const a = tris[t + k], b = tris[t + (k + 1) % 3], L = Math.hypot(laid.pos[a * 3] - laid.pos[b * 3], laid.pos[a * 3 + 1] - laid.pos[b * 3 + 1], laid.pos[a * 3 + 2] - laid.pos[b * 3 + 2]);
      least = Math.min(least, L); most = Math.max(most, L);
    }
    // the gusset is narrowest under her crotch, where her thighs meet: 1.7 cm across in six columns (MEASURED: 1.5 to 3.3 mm)
    expect(least).toBeGreaterThan(0.001);
    expect(most).toBeLessThan(0.06);
    for (const chain of stubChains(template)) {
      const gaps = chain.slice(1).map((v, i) => Math.hypot(laid.pos[v * 3] - laid.pos[chain[i] * 3], laid.pos[v * 3 + 1] - laid.pos[chain[i] * 3 + 1], laid.pos[v * 3 + 2] - laid.pos[chain[i] * 3 + 2]));
      const part = template.part[chain[1]], H = part === OWN_PART.armL || part === OWN_PART.armR ? template.plan.armHeld! : template.plan.legHeld!;
      const even = (g: number[]) => Math.min(...g) / Math.max(...g);
      // (MEASURED, evened by height down the stub: 0.75 and more but where a column under her arm crosses the fold of her
      // armpit, 0.66 at the least; 0.59 since its armscye's front lies on her crease -- her left arm's second column under it,
      // 19.4 mm from the loop to its first ring and 11.3 to 12.6 on down; 0.55 with her whole arm laid on from its held ring,
      // 20.5 and 11.4 -- that column's first ring is laid square across her armscye in the end, `squareRings`)
      expect(even(gaps.slice(0, H))).toBeGreaterThan(0.5);
      // (past the held ring, to her wrist or above her ankle: MEASURED 0.78 at the least, 14.8 to 18.9 mm, her knee's back)
      expect(even(gaps.slice(H))).toBeGreaterThan(0.7);
    }
  });

  it('weighs each point by four bones of hers at most, summing to one, a limb\'s share solved smooth to all of it from its sixth ring', () => {
    const j = her.measure.joints;
    for (let v = 0; v < template.count; v++) {
      let sum = 0; for (let k = 0; k < 4; k++) { expect(oW[v * 4 + k]).toBeGreaterThanOrEqual(0); sum += oW[v * 4 + k]; }
      expect(sum).toBeCloseTo(1, 5);
    }
    const share = (v: number, bone: number) => { let w = 0; for (let k = 0; k < 4; k++) if (oJ[v * 4 + k] === bone) w += oW[v * 4 + k]; return w; };
    const limbs: [number, number, number, number][] = [[OWN_PART.armL, j.shoulderL, j.elbowL, j.wristL], [OWN_PART.armR, j.shoulderR, j.elbowR, j.wristR], [OWN_PART.legL, j.hipL, j.kneeL, j.ankleL], [OWN_PART.legR, j.hipR, j.kneeR, j.ankleR]];
    for (const [part, bone, lower, end] of limbs) {
      const from = part === OWN_PART.armL || part === OWN_PART.armR ? OWN_WEIGHTS.solve.armFrom : OWN_WEIGHTS.solve.legFrom;
      // (all of it the limb's bones: its upper one's, and down it its lower one's and its end's)
      for (let v = 0; v < template.count; v++) if (template.part[v] === part && template.ring[v] >= from) expect(share(v, bone) + share(v, lower) + share(v, end)).toBeCloseTo(1, 5);
      // round its loop between a tenth and a half (MEASURED: her arms' 0.28 to 0.35, her legs' 0.16 to 0.26), and smooth along
      // it: no step of 0.06 from one point to the next (MEASURED 0.035 and 0.044)
      const loop = { [OWN_PART.armL]: template.loops.armL, [OWN_PART.armR]: template.loops.armR, [OWN_PART.legL]: template.loops.legL, [OWN_PART.legR]: template.loops.legR }[part]!;
      loop.forEach((v, i) => {
        expect(share(v, bone)).toBeGreaterThan(0.1); expect(share(v, bone)).toBeLessThan(0.5);
        expect(Math.abs(share(v, bone) - share(loop[(i + 1) % loop.length], bone))).toBeLessThan(0.06);
      });
    }
  });

  const posedOurs = (spec: PoseSpec) => {
    const p = posePose(her.measure, her.bind, spec, { bump: 0, unitsPerMetre: 1 });
    const { acc, pos } = poseChain(her.bind, her.limits.limit(p.turns, []));
    // her 0% as the room draws her is the shape ours was laid on (her body file's own 0% slides her skin a few millimetres)
    const rest = Float32Array.from(laid.pos);
    return skinStrain(rest, linearSkin(rest, oJ, oW, her.bind, acc, pos), tris);
  };
  const spec = (id: string, support: 'feet' | 'seat', angles: PoseSpec['angles']): PoseSpec => ({ id, name: id, sheet: 'own', ref: '', tags: [], support, seat: 0.5, angles, contacts: [] }) as unknown as PoseSpec;

  it('in her T-pose: her armpit drawn out no more than 8 times, and no more than two folds', () => {
    // MEASURED 2026-12-20: at most 3.62 times (the back of her armpit), no fold; her own skin there 14.9 times, 12 folds
    const s = posedOurs(spec('own-tpose', 'feet', { armL: { raise: 90, toward: 0 }, armR: { raise: 90, toward: 0 } }));
    expect(s.max).toBeLessThan(8);
    expect(s.folds).toBeLessThanOrEqual(2);
  });

  it('in her T-pose its arms\' rings are smooth curves: a sleeve\'s hem has no notch under her arm', () => {
    // MEASURED 2026-12-20, a ring's point off the curve its four neighbours make: its columns evened by length and its share by
    // distance from the loop, p95 5.5 mm, 23.6 at the most (a V under her arm); evened by height and solved, 1.1 and 1.6
    const p = posePose(her.measure, her.bind, spec('own-tpose', 'feet', { armL: { raise: 90, toward: 0 }, armR: { raise: 90, toward: 0 } }), { bump: 0, unitsPerMetre: 1 });
    const { acc, pos } = poseChain(her.bind, her.limits.limit(p.turns, []));
    const now = linearSkin(Float32Array.from(laid.pos), oJ, oW, her.bind, acc, pos);
    const { lines, closed } = templateLines(template), w = lineWiggle(lines, closed, now), arm: number[] = [];
    lines.forEach((line, li) => { const q = template.part[line[0]]; if (closed[li] && (q === OWN_PART.armL || q === OWN_PART.armR) && template.ring[line[0]] > 1) arm.push(...w[li]); });
    arm.sort((a, b) => a - b);
    expect(arm[Math.floor(0.95 * (arm.length - 1))]).toBeLessThan(0.0015);
    expect(arm[arm.length - 1]).toBeLessThan(0.01);
  });

  it('seated: no edge drawn out 6 times, and no more than six folds past the gusset her opening takes the place of', () => {
    // MEASURED 2026-12-20: at most 3.58 times, 4 folds past the gusset's (under her arm at its loop, her legs' first rings by
    // her crotch); her own skin 153
    const s = posedOurs(spec('own-seated', 'seat', { armL: { raise: 15, toward: -12, elbow: 20 }, armR: { raise: 15, toward: -12, elbow: 20 }, legL: { flex: 88, abduct: 6, knee: 88 }, legR: { flex: 88, abduct: 6, knee: 88 } }));
    expect(s.max).toBeLessThan(6);
    // not the gusset's rows her opening takes the place of (patches.ts): its outer columns fold against her thighs, six of them
    // (and not her limbs past their held rings: her knees, MEASURED 2026-12-21 four folds at the back of each knee's band, bent 88
    // degrees: plain bones' weights, none of the room's pose fields)
    const past = (v: number) => (template.part[v] === OWN_PART.armL || template.part[v] === OWN_PART.armR) ? template.ring[v] > template.plan.armHeld! : (template.part[v] === OWN_PART.legL || template.part[v] === OWN_PART.legR) && template.ring[v] > template.plan.legHeld!;
    const [r0, r1] = OPENING.rows, kept = s.foldAt.filter((v) => !(template.part[v] === OWN_PART.crotch && template.ring[v] >= r0 && template.ring[v] <= r1) && !past(v));
    expect(kept.length).toBeLessThanOrEqual(6);
    expect(s.foldAt.filter(past).length).toBeLessThanOrEqual(6);
  });

  it('at her 200% belly, its rows evened: no wave a centimetre high under her bust as carried', () => {
    // MEASURED 2026-12-20, rows 14 to 22, how far a point stands off the middle of its two neighbours round her: at her 0%
    // 23.6 mm at the most (her own roundness); at her 200% carried 54.3, evened 24.1
    const hold = openEnds(template).flatMap((l) => Array.from(l)), N = template.plan.columns;
    const at = new Map<string, number>(); for (let v = 0; v < template.count; v++) if (template.part[v] === OWN_PART.trunk) at.set(`${template.ring[v]},${template.col[v]}`, v);
    const most = (P: ArrayLike<number>) => { let m = 0; for (let r = 14; r <= 22; r++) for (let c = 0; c < N; c++) { const a = at.get(`${r},${(c + N - 1) % N}`), b = at.get(`${r},${c}`), e = at.get(`${r},${(c + 1) % N}`); if (a === undefined || b === undefined || e === undefined) continue; m = Math.max(m, Math.hypot(P[a * 3] - 2 * P[b * 3] + P[e * 3], P[a * 3 + 1] - 2 * P[b * 3 + 1] + P[e * 3 + 1], P[a * 3 + 2] - 2 * P[b * 3 + 2] + P[e * 3 + 2])); } return m; };
    const own = { ...template, quads: laid.quads }, rest = carried(laid, shaped(her, 0), her.index), h = shaped(her, 200), c = carried(laid, h, her.index);
    const e = evenedAt(own, rest, c, { pos: h, index: her.index }, hold);
    expect(most(e)).toBeLessThan(0.03);
    expect(most(e)).toBeLessThan(most(c) * 0.6);
    for (const v of hold) for (let k = 0; k < 3; k++) expect(e[v * 3 + k]).toBeCloseTo(c[v * 3 + k], 6);
  });
});
