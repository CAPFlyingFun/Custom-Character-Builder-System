/**
 * OUR OWN SKIN'S TRUNK, POSED BESIDE HER AS SHE IS (`scripts/ownSkin/trunk.mts` lays it; this poses it). Her body file
 * posed by her own weights, and our trunk -- carried to her belly's size by where it lies on her, skinned on her skeleton by
 * OUR weights (`ownSkin/weights.ts`) -- the same turns, set on the floor or the seat as she is. A sketch without a browser
 * (`scripts/preview/pose.mts`'s skinning: no shape fields of the room's, no soft body).
 *
 *   npx tsx scripts/ownSkin/posed.mts [--in <dir>] [--out <dir>] [--bump 0,100,200] [--size 300]
 */
import { readFileSync } from 'node:fs';
import { loadBody, skinMesh } from '../preview/body.mjs';
import { beside, draw, savePng, stacked } from '../preview/raster.mjs';
import { loadPosable, shaped } from '../preview/pose.mjs';
import { poseChain, qRotate } from '../../src/actor/bodyAngles';
import { posePose, type PoseSpec } from '../../src/actor/poseLibrary';
import { POSES } from '../../src/data/poses';
import { vertexNormals } from '../../src/sarahlab/gameSkin/link';
import { SurfaceGrid } from '../../src/sarahlab/gameSkin/surfaceGrid';
import { carried, type Laid } from '../../src/sarahlab/ownSkin/fit';
import { trunkTemplate, templateTriangles, OWN_PART, type TrunkPlan } from '../../src/sarahlab/ownSkin/template';
import { ownWeights } from '../../src/sarahlab/ownSkin/weights';
import { linearSkin, skinStrain } from '../../src/sarahlab/ownSkin/strain';

const option = (name: string, fallback: string) => { const i = process.argv.indexOf(`--${name}`); return i > 0 ? process.argv[i + 1] : fallback; };
const IN = option('in', '/home/claude/scratch/ret'), OUT = option('out', IN), SIZE = Number(option('size', '300'));
const BUMPS = option('bump', '0,100,200').split(',').map(Number);
type V = [number, number, number];

const her = await loadPosable('female'), body = await loadBody({ picture: true });
const saved = JSON.parse(readFileSync(`${IN}/own-trunk.json`, 'utf8')) as { plan: TrunkPlan; pos: number[]; quads: number[]; tri: number[]; bary: number[] };
const template = trunkTemplate(saved.plan);
const laid: Laid = { pos: Float64Array.from(saved.pos), quads: Uint32Array.from(saved.quads), tri: Int32Array.from(saved.tri), bary: Float64Array.from(saved.bary), off: new Float64Array(template.count) };
const own = { ...template, quads: laid.quads };
const tris = templateTriangles(own, laid.pos);
const J = her.measure.joints;
const { joints: oJ, weights: oW } = ownWeights(own, laid.pos, {
  pelvis: J.pelvis, spine: J.spine, chest: J.chest, neck: J.neck, shoulderL: J.shoulderL, shoulderR: J.shoulderR, hipL: J.hipL, hipR: J.hipR,
  spineY: her.bind[J.spine].y, chestY: her.bind[J.chest].y,
}, JSON.parse(process.env.OWN_TUNE ?? '{}'));

// her points our trunk covers (within 1.2 cm of it at 0%), left out where ours is drawn
const covered = new Uint8Array(her.n);
{ const at0 = shaped(her, 0), g = new SurfaceGrid(carried(laid, at0, her.index), tris); for (let v = 0; v < her.n; v++) if (g.closest(at0[v * 3], at0[v * 3 + 1], at0[v * 3 + 2], 0.006)) covered[v] = 1; }
const herLess: number[] = [];
for (let t = 0; t < her.index.length; t += 3) { const a = her.index[t], b = her.index[t + 1], c = her.index[t + 2]; if (covered[a] && covered[b] && covered[c]) continue; herLess.push(a, b, c); }
const herLessIndex = Uint32Array.from(herLess);

/** Her and our trunk in a pose at a belly, set as she is set. */
function posedBoth(spec: PoseSpec, bump: number) {
  const p = posePose(her.measure, her.bind, spec, { bump: bump / 100, unitsPerMetre: 1 });
  const turns = her.limits.limit(p.turns, []);
  const { acc, pos } = poseChain(her.bind, turns);
  const herAt = shaped(her, bump), ownAt = carried(laid, herAt, her.index);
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

const COLOUR: Record<number, [number, number, number]> = { [OWN_PART.trunk]: [0.62, 0.76, 0.92], [OWN_PART.armL]: [0.64, 0.86, 0.64], [OWN_PART.armR]: [0.64, 0.86, 0.64], [OWN_PART.legL]: [0.92, 0.78, 0.55], [OWN_PART.legR]: [0.92, 0.78, 0.55], [OWN_PART.crotch]: [0.88, 0.6, 0.78] };
const diag = new Int8Array(tris.length / 3);
for (let t = 0; t < tris.length / 3; t += 2) { const A = [tris[t * 3], tris[t * 3 + 1], tris[t * 3 + 2]], B = [tris[t * 3 + 3], tris[t * 3 + 4], tris[t * 3 + 5]]; diag[t] = A.findIndex((v) => !B.includes(v)); diag[t + 1] = B.findIndex((v) => !A.includes(v)); }
const ownMesh = (pts: Float32Array) => ({
  pos: pts, index: tris, nrm: vertexNormals(pts, tris),
  shade: (f: { tri: number; b0: number; b1: number; b2: number; light: number; i0: number; i1: number; i2: number }) => {
    const b = [f.b0, f.b1, f.b2], d = diag[f.tri], line = b.some((x, k) => k !== d && x < 0.04);
    const c = COLOUR[template.part[[f.i0, f.i1, f.i2][b.indexOf(Math.max(...b))]]] ?? [0.8, 0.8, 0.8], s = line ? 0.55 : 1;
    return [c[0] * f.light * s, c[1] * f.light * s, c[2] * f.light * s];
  },
});
const herMesh = (pts: Float32Array, index: Uint32Array) => skinMesh({ ...body, rest: pts, normal: vertexNormals(pts, her.index) }, { index });
const floor = { pos: Float32Array.from([-1.2, 0, -1.2, 1.2, 0, -1.2, 1.2, 0, 1.2, -1.2, 0, 1.2]), index: Uint32Array.from([0, 2, 1, 0, 3, 2]), shade: () => [0.42, 0.42, 0.45] };
const stool = (x: ReturnType<typeof posedBoth>) => {
  const s = 0.16, h = x.seat, cz = -0.03;
  return { pos: Float32Array.from([-s, h, cz - s, s, h, cz - s, s, h, cz + s, -s, h, cz + s, -s, 0, cz - s, s, 0, cz - s, s, 0, cz + s, -s, 0, cz + s]), index: Uint32Array.from([0, 2, 1, 0, 3, 2, 3, 6, 2, 3, 7, 6, 0, 4, 7, 0, 7, 3, 1, 2, 6, 1, 6, 5, 0, 1, 5, 0, 5, 4]), shade: () => [0.35, 0.27, 0.2] };
};

const SPECS: { id: string; spec: PoseSpec; views: [number, number][] }[] = [
  { id: 'stand', spec: POSES.find((p) => p.id === 'core-01-neutral')!, views: [[0, 5], [90, 5], [180, 5]] },
  { id: 'tpose', spec: { id: 'own-tpose', name: 'T-pose', sheet: 'own', ref: '', tags: [], support: 'feet', angles: { armL: { raise: 90, toward: 0 }, armR: { raise: 90, toward: 0 } }, contacts: [] } as PoseSpec, views: [[0, 5], [35, 5], [180, 5]] },
  { id: 'seated', spec: { id: 'own-seated', name: 'Seated', sheet: 'own', ref: '', tags: [], support: 'seat', seat: 0.5, angles: { armL: { raise: 15, toward: -12, elbow: 20 }, armR: { raise: 15, toward: -12, elbow: 20 }, legL: { flex: 88, abduct: 6, knee: 88 }, legR: { flex: 88, abduct: 6, knee: 88 } }, contacts: [] } as PoseSpec, views: [[30, 10], [90, 5], [180, 15]] },
  { id: 'squat', spec: { id: 'own-squat', name: 'Squat', sheet: 'own', ref: '', tags: [], support: 'floor', angles: { back: { flex: 20 }, armL: { raise: 30, toward: 20, elbow: 40 }, armR: { raise: 30, toward: 20, elbow: 40 }, legL: { flex: 110, abduct: 28, twist: -15, knee: 125, ankle: 25 }, legR: { flex: 110, abduct: 28, twist: -15, knee: 125, ankle: 25 } }, contacts: [] } as PoseSpec, views: [[0, 15], [90, 5], [180, 15]] },
];

const strain = skinStrain;
const herCoveredTri = (t: number) => covered[her.index[t * 3]] === 1 && covered[her.index[t * 3 + 1]] === 1 && covered[her.index[t * 3 + 2]] === 1;
const table: string[] = [];
const fmt = (x: ReturnType<typeof strain>) => `p1 ${x.p1.toFixed(2)} p50 ${x.p50.toFixed(2)} p99 ${x.p99.toFixed(2)} max ${x.max.toFixed(2)} | >1.5x ${x.over15} <0.6x ${x.under6} | folds ${x.folds}`;
function measure(id: string, spec: PoseSpec, bump: number) {
  const x = posedBoth(spec, bump), herAt = shaped(her, bump), ownAt = carried(laid, herAt, her.index);
  // her rest at this bump, placed as the pose places her: strain is a ratio, so the place does not matter
  const ours = strain(ownAt, x.own, tris, () => true), hers = strain(herAt, x.her, her.index, herCoveredTri);
  // ours against her posed skin, and the ends where ours meets her (neck, the stubs' ends)
  const g = new SurfaceGrid(x.her, her.index), d: number[] = [];
  for (let v = 0; v < template.count; v++) { const h = g.closest(x.own[v * 3], x.own[v * 3 + 1], x.own[v * 3 + 2], 0.2); d.push(h ? Math.sqrt(h.d2) : 0.2); }
  const ends = [template.loops.neck, template.loops.armEndL, template.loops.armEndR, template.loops.legEndL, template.loops.legEndR].flatMap((l) => Array.from(l));
  const sorted = [...d].sort((a, b) => a - b), endMax = Math.max(...ends.map((v) => d[v]));
  if (process.argv.includes('--worst')) {
    const seen = new Set<string>(), worst: [number, string][] = [];
    for (let t = 0; t < tris.length; t += 3) for (let k = 0; k < 3; k++) {
      const a = tris[t + k], b = tris[t + (k + 1) % 3], key = a < b ? `${a},${b}` : `${b},${a}`; if (seen.has(key)) continue; seen.add(key);
      const L0 = Math.hypot(ownAt[a * 3] - ownAt[b * 3], ownAt[a * 3 + 1] - ownAt[b * 3 + 1], ownAt[a * 3 + 2] - ownAt[b * 3 + 2]), L = Math.hypot(x.own[a * 3] - x.own[b * 3], x.own[a * 3 + 1] - x.own[b * 3 + 1], x.own[a * 3 + 2] - x.own[b * 3 + 2]);
      const at = (v: number) => `${template.part[v]}/r${template.ring[v]}/c${template.col[v]} (${[0, 1, 2].map((c) => ownAt[v * 3 + c].toFixed(3)).join(',')}) w ${[0, 1, 2, 3].filter((j) => oW[v * 4 + j] > 0.01).map((j) => `${oJ[v * 4 + j]}:${oW[v * 4 + j].toFixed(2)}`).join(' ')}`;
      worst.push([L / Math.max(L0, 1e-9), `${(L / L0).toFixed(2)}x ${(L0 * 1000).toFixed(1)} -> ${(L * 1000).toFixed(1)} mm  ${at(a)}  |  ${at(b)}`]);
    }
    worst.sort((p, q) => q[0] - p[0]);
    console.log(`${id} ${bump}%`); for (const w of worst.slice(0, 12)) console.log('  ' + w[1]);
    console.log('  folds at: ' + ours.foldAt.map((v) => `${template.part[v]}/r${template.ring[v]}/c${template.col[v]} (${[0, 1, 2].map((c) => ownAt[v * 3 + c].toFixed(2)).join(',')})`).join('  '));
  }
  table.push(`${id.padEnd(7)} ${String(bump).padStart(3)}%  OURS ${fmt(ours)}\n             HERS ${fmt(hers)}\n             ours off her skin p50 ${(sorted[sorted.length >> 1] * 1000).toFixed(1)} p95 ${(sorted[Math.floor(sorted.length * 0.95)] * 1000).toFixed(1)} max ${(sorted[sorted.length - 1] * 1000).toFixed(1)} mm; where ours meets her ${(endMax * 1000).toFixed(1)} mm at the most`);
}

const only = option('pose', '');
/** Close views: a place of ours (the mean of some of our points), a way to look and a span. */
const CLOSE: Record<string, { at: () => number[]; yaw: number; pitch: number; span: number }[]> = {
  tpose: [
    { at: () => Array.from(template.loops.armL), yaw: 35, pitch: -25, span: 0.32 },
    { at: () => Array.from(template.loops.armL), yaw: 145, pitch: -25, span: 0.32 },
    { at: () => Array.from(template.loops.armL), yaw: 90, pitch: -35, span: 0.32 },
  ],
  seated: [
    { at: () => [...template.loops.legL, ...template.loops.legR], yaw: 0, pitch: 30, span: 0.42 },
    { at: () => Array.from(template.loops.legL), yaw: 70, pitch: 10, span: 0.42 },
    { at: () => [...template.loops.legL, ...template.loops.legR], yaw: 180, pitch: 5, span: 0.5 },
  ],
  squat: [
    { at: () => [...template.loops.legL, ...template.loops.legR], yaw: 0, pitch: 15, span: 0.45 },
    { at: () => Array.from(template.loops.legL), yaw: 70, pitch: 10, span: 0.45 },
    { at: () => [...template.loops.legL, ...template.loops.legR], yaw: 180, pitch: 5, span: 0.5 },
  ],
  squatlow: [
    { at: () => Array.from({ length: template.count }, (_, v) => v).filter((v) => template.part[v] === OWN_PART.crotch), yaw: 0, pitch: -35, span: 0.25 },
    { at: () => Array.from({ length: template.count }, (_, v) => v).filter((v) => template.part[v] === OWN_PART.crotch), yaw: 180, pitch: -35, span: 0.25 },
  ],
  stand: [
    { at: () => [...template.loops.legL, ...template.loops.legR], yaw: 0, pitch: -20, span: 0.36 },
    { at: () => Array.from(template.loops.armL), yaw: 60, pitch: -20, span: 0.3 },
  ],
};
if (process.argv.includes('--close')) {
  for (const s of SPECS) {
    if (only && s.id !== only) continue;
    const rows = [];
    for (const bump of BUMPS) {
      const x = posedBoth(s.spec, bump), extra = x.support === 'seat' ? [stool(x)] : [], pics = [];
      for (const c of CLOSE[process.env.CLOSE ?? s.id] ?? []) {
        const pts = c.at(), centre: V = [0, 1, 2].map((k) => pts.reduce((a, v) => a + x.own[v * 3 + k], 0) / pts.length) as V;
        pics.push(draw({ width: SIZE, height: SIZE, yaw: c.yaw, pitch: c.pitch, centre, span: c.span, meshes: [herMesh(x.her, her.index), floor, ...extra] as never }));
        pics.push(draw({ width: SIZE, height: SIZE, yaw: c.yaw, pitch: c.pitch, centre, span: c.span, meshes: [herMesh(x.her, herLessIndex), ownMesh(x.own), floor, ...extra] as never }));
      }
      rows.push(beside(pics));
    }
    const file = `${OUT}/own-close-${s.id}.png`;
    await savePng(file, stacked(rows));
    console.log(`-> ${file}`);
  }
  process.exit(0);
}
if (process.argv.includes('--measure')) {
  for (const s of SPECS) for (const bump of BUMPS) if (!only || s.id === only) measure(s.id, s.spec, bump);
  console.log(table.join('\n'));
  process.exit(0);
}
for (const s of SPECS) {
  if (only && s.id !== only) continue;
  const rows = [];
  for (const bump of BUMPS) {
    const x = posedBoth(s.spec, bump);
    let top = 0; for (let i = 1; i < x.her.length; i += 3) top = Math.max(top, x.her[i]);
    const span = Math.max(1.0, top + 0.12), centre: V = [0, span / 2 - 0.04, 0];
    const extra = x.support === 'seat' ? [stool(x)] : [];
    const pics = [];
    for (const [yaw, pitch] of s.views) {
      pics.push(draw({ width: SIZE, height: SIZE, yaw, pitch, centre, span, meshes: [herMesh(x.her, her.index), floor, ...extra] as never }));
      pics.push(draw({ width: SIZE, height: SIZE, yaw, pitch, centre, span, meshes: [herMesh(x.her, herLessIndex), ownMesh(x.own), floor, ...extra] as never }));
    }
    rows.push(beside(pics));
  }
  const file = `${OUT}/own-pose-${s.id}.png`;
  await savePng(file, stacked(rows));
  console.log(`-> ${file}`);
}
