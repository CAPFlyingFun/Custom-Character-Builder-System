/**
 * OUR OWN SKIN'S STAGE, SHARED BY THE OFFLINE SKETCHES (`posed.mts`, `garments.mts`): her body file and the room's 0% shape,
 * our trunk as `trunk.mts` laid it, its weights by rule, her skin where ours is not drawn, and her and ours posed and set
 * on the floor or the seat as she is. A sketch without a browser (`scripts/preview/pose.mts`'s skinning: no shape fields of
 * the room's, no soft body).
 */
import { readFileSync } from 'node:fs';
import { loadBody, skinMesh } from '../preview/body.mjs';
import { loadPosable, shaped } from '../preview/pose.mjs';
import { poseChain, qRotate } from '../../src/actor/bodyAngles';
import { posePose, type PoseSpec } from '../../src/actor/poseLibrary';
import { POSES } from '../../src/data/poses';
import { vertexNormals } from '../../src/sarahlab/gameSkin/link';
import { SurfaceGrid } from '../../src/sarahlab/gameSkin/surfaceGrid';
import { carried, evenedAt, type Laid } from '../../src/sarahlab/ownSkin/fit';
import { trunkTemplate, templateTriangles, type TrunkPlan } from '../../src/sarahlab/ownSkin/template';
import { ownWeights } from '../../src/sarahlab/ownSkin/weights';
import { linearSkin } from '../../src/sarahlab/ownSkin/strain';

export const option = (name: string, fallback: string) => { const i = process.argv.indexOf(`--${name}`); return i > 0 ? process.argv[i + 1] : fallback; };
export const IN = option('in', '/home/claude/scratch/ret'), OUT = option('out', IN), SIZE = Number(option('size', '300'));
export const BUMPS = option('bump', '0,100,200').split(',').map(Number);
export type V = [number, number, number];

export const her = await loadPosable('female'), body = await loadBody({ picture: true });
export const saved = JSON.parse(readFileSync(`${IN}/own-trunk.json`, 'utf8')) as { plan: TrunkPlan; pos: number[]; quads: number[]; tri: number[]; bary: number[] };
export const template = trunkTemplate(saved.plan);
export const laid: Laid = { pos: Float64Array.from(saved.pos), quads: Uint32Array.from(saved.quads), tri: Int32Array.from(saved.tri), bary: Float64Array.from(saved.bary), off: new Float64Array(template.count) };
export const own = { ...template, quads: laid.quads };
export const tris = templateTriangles(own, laid.pos);
const J = her.measure.joints;
export const { joints: oJ, weights: oW } = ownWeights(own, laid.pos, {
  pelvis: J.pelvis, spine: J.spine, chest: J.chest, neck: J.neck, shoulderL: J.shoulderL, shoulderR: J.shoulderR, hipL: J.hipL, hipR: J.hipR,
  spineY: her.bind[J.spine].y, chestY: her.bind[J.chest].y,
}, JSON.parse(process.env.OWN_TUNE ?? '{}'));

// her points our trunk covers at 0%, left out where ours is drawn: within 6 mm of it, or within 2 cm of it away from its
// open ends (her nipples stand up to 1.5 cm out of the surface ours is laid on, and showed through ours)
export const covered = new Uint8Array(her.n);
{
  const at0 = shaped(her, 0), g = new SurfaceGrid(carried(laid, at0, her.index), tris), L = template.loops;
  const atEnd = new Uint8Array(template.count);
  for (const loop of [L.neck, L.armEndL, L.armEndR, L.legEndL, L.legEndR]) for (const v of loop) atEnd[v] = 1;
  for (let v = 0; v < her.n; v++) {
    const h = g.closest(at0[v * 3], at0[v * 3 + 1], at0[v * 3 + 2], 0.02); if (!h) continue;
    const end = atEnd[tris[h.tri * 3]] || atEnd[tris[h.tri * 3 + 1]] || atEnd[tris[h.tri * 3 + 2]];
    if (h.d2 <= 0.006 ** 2 || !end) covered[v] = 1;
  }
}
const herLess: number[] = [];
for (let t = 0; t < her.index.length; t += 3) { const a = her.index[t], b = her.index[t + 1], c = her.index[t + 2]; if (covered[a] && covered[b] && covered[c]) continue; herLess.push(a, b, c); }
export const herLessIndex = Uint32Array.from(herLess);

/** Our trunk at a size of her belly: carried by where it lies on her, evened (`evenedAt`; `--carried` leaves it as carried). */
const atSize = new Map<number, Float32Array>(), rest0 = carried(laid, shaped(her, 0), her.index);
const L = template.loops, holdEnds = [...L.neck, ...L.armEndL, ...L.armEndR, ...L.legEndL, ...L.legEndR];
export function ownAtSize(bump: number): Float32Array {
  if (!atSize.has(bump)) {
    const herAt = shaped(her, bump), c = carried(laid, herAt, her.index);
    atSize.set(bump, process.argv.includes('--carried') || bump === 0 ? c : evenedAt(own, rest0, c, { pos: herAt, index: her.index }, holdEnds));
  }
  return atSize.get(bump)!;
}

/** Her and our trunk in a pose at a belly, set as she is set. */
export function posedBoth(spec: PoseSpec, bump: number) {
  const p = posePose(her.measure, her.bind, spec, { bump: bump / 100, unitsPerMetre: 1 });
  const turns = her.limits.limit(p.turns, []);
  const { acc, pos } = poseChain(her.bind, turns);
  const herAt = shaped(her, bump), ownAt = ownAtSize(bump);
  const a = linearSkin(herAt, her.joints, her.weights, her.bind, acc, pos);
  const b = linearSkin(ownAt, oJ, oW, her.bind, acc, pos);
  const j = her.measure.joints, mid: V = [(pos[j.hipL][0] + pos[j.hipR][0]) / 2, (pos[j.hipL][1] + pos[j.hipR][1]) / 2, (pos[j.hipL][2] + pos[j.hipR][2]) / 2];
  const turn = (arr: Float32Array) => { for (let i = 0; i < arr.length; i += 3) { const r = qRotate(p.root as never, [arr[i] - mid[0], arr[i + 1] - mid[1], arr[i + 2] - mid[2]]); arr[i] = r[0] + mid[0]; arr[i + 1] = r[1] + mid[1]; arr[i + 2] = r[2] + mid[2]; } };
  turn(a); turn(b);
  // set on what holds her: her lowest point on the floor, or what her pelvis and thighs carry on the seat
  const seatBone = new Set([j.pelvis, j.hipL, j.hipR]);
  let low = Infinity, seatLow = Infinity;
  for (let i = 0; i < her.n; i++) {
    const y = a[i * 3 + 1]; if (y < low) low = y;
    if (p.support === 'seat') { let k0 = 0; for (let k = 1; k < 4; k++) if (her.weights[i * 4 + k] > her.weights[i * 4 + k0]) k0 = k; if (seatBone.has(her.joints[i * 4 + k0]) && y < seatLow) seatLow = y; }
  }
  const lift = p.support === 'seat' ? p.seat - seatLow : -low;
  const hipMid = (() => { const h = [j.hipL, j.hipR].map((b) => { const r = qRotate(p.root as never, [pos[b][0] - mid[0], pos[b][1] - mid[1], pos[b][2] - mid[2]]); return [r[0] + mid[0], r[1] + mid[1], r[2] + mid[2]]; }); return [(h[0][0] + h[1][0]) / 2, (h[0][2] + h[1][2]) / 2]; })();
  for (const arr of [a, b]) for (let i = 0; i < arr.length; i += 3) { arr[i] -= hipMid[0]; arr[i + 1] += lift; arr[i + 2] -= hipMid[1]; }
  return { her: a, own: b, support: p.support, seat: p.seat };
}

export const herMesh = (pts: Float32Array, index: Uint32Array) => skinMesh({ ...body, rest: pts, normal: vertexNormals(pts, her.index) }, { index });
export const floor = { pos: Float32Array.from([-1.2, 0, -1.2, 1.2, 0, -1.2, 1.2, 0, 1.2, -1.2, 0, 1.2]), index: Uint32Array.from([0, 2, 1, 0, 3, 2]), shade: () => [0.42, 0.42, 0.45] };
export const stool = (x: ReturnType<typeof posedBoth>) => {
  const s = 0.16, h = x.seat, cz = -0.03;
  return { pos: Float32Array.from([-s, h, cz - s, s, h, cz - s, s, h, cz + s, -s, h, cz + s, -s, 0, cz - s, s, 0, cz - s, s, 0, cz + s, -s, 0, cz + s]), index: Uint32Array.from([0, 2, 1, 0, 3, 2, 3, 6, 2, 3, 7, 6, 0, 4, 7, 0, 7, 3, 1, 2, 6, 1, 6, 5, 0, 1, 5, 0, 5, 4]), shade: () => [0.35, 0.27, 0.2] };
};

export const SPECS: { id: string; spec: PoseSpec; views: [number, number][] }[] = [
  { id: 'stand', spec: POSES.find((p) => p.id === 'core-01-neutral')!, views: [[0, 5], [90, 5], [180, 5]] },
  { id: 'tpose', spec: { id: 'own-tpose', name: 'T-pose', sheet: 'own', ref: '', tags: [], support: 'feet', angles: { armL: { raise: 90, toward: 0 }, armR: { raise: 90, toward: 0 } }, contacts: [] } as PoseSpec, views: [[0, 5], [35, 5], [180, 5]] },
  { id: 'seated', spec: { id: 'own-seated', name: 'Seated', sheet: 'own', ref: '', tags: [], support: 'seat', seat: 0.5, angles: { armL: { raise: 15, toward: -12, elbow: 20 }, armR: { raise: 15, toward: -12, elbow: 20 }, legL: { flex: 88, abduct: 6, knee: 88 }, legR: { flex: 88, abduct: 6, knee: 88 } }, contacts: [] } as PoseSpec, views: [[30, 10], [90, 5], [180, 15]] },
  { id: 'squat', spec: { id: 'own-squat', name: 'Squat', sheet: 'own', ref: '', tags: [], support: 'floor', angles: { back: { flex: 20 }, armL: { raise: 30, toward: 20, elbow: 40 }, armR: { raise: 30, toward: 20, elbow: 40 }, legL: { flex: 110, abduct: 28, twist: -15, knee: 125, ankle: 25 }, legR: { flex: 110, abduct: 28, twist: -15, knee: 125, ankle: 25 } }, contacts: [] } as PoseSpec, views: [[0, 15], [90, 5], [180, 15]] },
];
