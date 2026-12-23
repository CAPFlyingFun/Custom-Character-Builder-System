/**
 * OUR OWN SKIN'S TRUNK, POSED BESIDE HER AS SHE IS (`scripts/ownSkin/trunk.mts` lays it; this poses it). Her body file
 * posed by her own weights, and our trunk -- carried to her belly's size by where it lies on her, skinned on her skeleton by
 * OUR weights (`ownSkin/weights.ts`) -- the same turns, set on the floor or the seat as she is. A sketch without a browser
 * (`scripts/preview/pose.mts`'s skinning: no shape fields of the room's, no soft body).
 *
 *   npx tsx scripts/ownSkin/posed.mts [--in <dir>] [--out <dir>] [--bump 0,100,200] [--size 300]
 */
import { beside, draw, savePng, stacked } from '../preview/raster.mjs';
import { shaped } from '../preview/pose.mjs';
import { vertexNormals } from '../../src/sarahlab/gameSkin/link';
import { SurfaceGrid } from '../../src/sarahlab/gameSkin/surfaceGrid';
import { OWN_PART, openEnds } from '../../src/sarahlab/ownSkin/template';
import { skinStrain } from '../../src/sarahlab/ownSkin/strain';
import type { PoseSpec } from '../../src/actor/poseLibrary';
import { BUMPS, OUT, SIZE, SPECS, covered, floor, her, herLessIndex, herMesh, oJ, oW, option, ownAtSize, posedBoth, stool, saved, template, tris, type V } from './stage.mjs';

const COLOUR: Record<number, [number, number, number]> = { [OWN_PART.trunk]: [0.62, 0.76, 0.92], [OWN_PART.armL]: [0.64, 0.86, 0.64], [OWN_PART.armR]: [0.64, 0.86, 0.64], [OWN_PART.legL]: [0.92, 0.78, 0.55], [OWN_PART.legR]: [0.92, 0.78, 0.55], [OWN_PART.crotch]: [0.88, 0.6, 0.78], [OWN_PART.footL]: [0.95, 0.7, 0.45], [OWN_PART.footR]: [0.95, 0.7, 0.45], [OWN_PART.toesL]: [0.95, 0.74, 0.5], [OWN_PART.toesR]: [0.95, 0.74, 0.5], [OWN_PART.handL]: [0.6, 0.8, 0.85], [OWN_PART.handR]: [0.6, 0.8, 0.85], [OWN_PART.neck]: [0.78, 0.72, 0.92], [OWN_PART.head]: [0.85, 0.8, 0.95], [OWN_PART.eyeL]: [0.95, 0.85, 0.6], [OWN_PART.eyeR]: [0.95, 0.85, 0.6], [OWN_PART.nose]: [0.95, 0.7, 0.62], [OWN_PART.lips]: [0.95, 0.62, 0.7], [OWN_PART.earL]: [0.92, 0.8, 0.62], [OWN_PART.earR]: [0.92, 0.8, 0.62], [OWN_PART.nostrilL]: [0.95, 0.7, 0.62], [OWN_PART.nostrilR]: [0.95, 0.7, 0.62], [OWN_PART.mouth]: [0.6, 0.2, 0.22], [OWN_PART.teethUpper]: [0.93, 0.91, 0.84], [OWN_PART.teethLower]: [0.93, 0.91, 0.84], [OWN_PART.tongue]: [0.78, 0.36, 0.38] };
const diag = new Int8Array(tris.length / 3);
for (let t = 0; t < tris.length / 3; t += 2) { const A = [tris[t * 3], tris[t * 3 + 1], tris[t * 3 + 2]], B = [tris[t * 3 + 3], tris[t * 3 + 4], tris[t * 3 + 5]]; diag[t] = A.findIndex((v) => !B.includes(v)); diag[t + 1] = B.findIndex((v) => !A.includes(v)); }
const ownMesh = (pts: Float32Array) => ({
  pos: pts, index: tris, nrm: vertexNormals(pts, tris),
  shade: (f: { tri: number; b0: number; b1: number; b2: number; light: number; i0: number; i1: number; i2: number }) => {
    // (WIRE=0: no quads' edges drawn)
    const b = [f.b0, f.b1, f.b2], d = diag[f.tri], line = process.env.WIRE !== '0' && b.some((x, k) => k !== d && x < 0.04);
    // (her lower lip's copies of her lips' seam, `HeadPlan.mouth`'s ring 0, are her lips')
    const v = [f.i0, f.i1, f.i2][b.indexOf(Math.max(...b))], part = template.part[v] === OWN_PART.mouth && template.ring[v] === 0 ? OWN_PART.lips : template.part[v];
    const c = COLOUR[part] ?? [0.8, 0.8, 0.8], s = line ? 0.55 : 1;
    return [c[0] * f.light * s, c[1] * f.light * s, c[2] * f.light * s];
  },
});

const strain = skinStrain;
const herCoveredTri = (t: number) => covered[her.index[t * 3]] === 1 && covered[her.index[t * 3 + 1]] === 1 && covered[her.index[t * 3 + 2]] === 1;
const table: string[] = [];
const fmt = (x: ReturnType<typeof strain>) => `p1 ${x.p1.toFixed(2)} p50 ${x.p50.toFixed(2)} p99 ${x.p99.toFixed(2)} max ${x.max.toFixed(2)} | >1.5x ${x.over15} <0.6x ${x.under6} | folds ${x.folds}`;
function measure(id: string, spec: PoseSpec, bump: number, curl?: { root: number; middle: number }, jaw?: number) {
  const x = posedBoth(spec, bump, undefined, undefined, curl, jaw), herAt = shaped(her, bump), ownAt = ownAtSize(bump);
  // her rest at this bump, placed as the pose places her: strain is a ratio, so the place does not matter
  // (`--skip 10`: leave out the triangles any of whose corners is of those parts -- her opening's, 10, is laid on her bridged)
  const skip = new Set(option('skip', '').split(',').filter(Boolean).map(Number));
  const ours = strain(ownAt, x.own, tris, (t) => ![0, 1, 2].some((k) => skip.has(template.part[tris[t * 3 + k]]))), hers = strain(herAt, x.her, her.index, herCoveredTri);
  // ours against her posed skin, and the ends where ours meets her (neck, the stubs' ends)
  const g = new SurfaceGrid(x.her, her.index), d: number[] = [];
  for (let v = 0; v < template.count; v++) { const h = g.closest(x.own[v * 3], x.own[v * 3 + 1], x.own[v * 3 + 2], 0.2); d.push(h ? Math.sqrt(h.d2) : 0.2); }
  const ends = openEnds(template).flatMap((l) => Array.from(l));
  const sorted = [...d].sort((a, b) => a - b), endMax = Math.max(...ends.map((v) => d[v]));
  if (process.argv.includes('--worst')) {
    const seen = new Set<string>(), worst: [number, string][] = [];
    for (let t = 0; t < tris.length; t += 3) for (let k = 0; k < 3; k++) {
      // (the triangles `--skip` leaves out of the measure left out here too)
      if ([0, 1, 2].some((j) => skip.has(template.part[tris[t + j]]))) continue;
      const a = tris[t + k], b = tris[t + (k + 1) % 3], key = a < b ? `${a},${b}` : `${b},${a}`; if (seen.has(key)) continue; seen.add(key);
      const L0 = Math.hypot(ownAt[a * 3] - ownAt[b * 3], ownAt[a * 3 + 1] - ownAt[b * 3 + 1], ownAt[a * 3 + 2] - ownAt[b * 3 + 2]), L = Math.hypot(x.own[a * 3] - x.own[b * 3], x.own[a * 3 + 1] - x.own[b * 3 + 1], x.own[a * 3 + 2] - x.own[b * 3 + 2]);
      const at = (v: number) => `${template.part[v]}/r${template.ring[v]}/c${template.col[v]} (${[0, 1, 2].map((c) => ownAt[v * 3 + c].toFixed(3)).join(',')}) w ${[0, 1, 2, 3].filter((j) => oW[v * 4 + j] > 0.01).map((j) => `${oJ[v * 4 + j]}:${oW[v * 4 + j].toFixed(2)}`).join(' ')}`;
      worst.push([L / Math.max(L0, 1e-9), `${(L / L0).toFixed(2)}x ${(L0 * 1000).toFixed(1)} -> ${(L * 1000).toFixed(1)} mm  ${at(a)}  |  ${at(b)}`]);
    }
    worst.sort((p, q) => q[0] - p[0]);
    console.log(`${id} ${bump}%`); for (const w of worst.slice(0, 12)) console.log('  ' + w[1]);
    console.log('  folds at: ' + ours.foldAt.map((v) => `${template.part[v]}/r${template.ring[v]}/c${template.col[v]} (${[0, 1, 2].map((c) => ownAt[v * 3 + c].toFixed(2)).join(',')})`).join('  '));
    if (ours.foldEdge) console.log('  fold edges: ' + ours.foldEdge.map(([a, b]) => `${template.part[a]}/r${template.ring[a]}/c${template.col[a]}-${template.part[b]}/r${template.ring[b]}/c${template.col[b]}`).join('  '));
  }
  table.push(`${id.padEnd(7)} ${String(bump).padStart(3)}%  OURS ${fmt(ours)}\n             HERS ${fmt(hers)}\n             ours off her skin p50 ${(sorted[sorted.length >> 1] * 1000).toFixed(1)} p95 ${(sorted[Math.floor(sorted.length * 0.95)] * 1000).toFixed(1)} max ${(sorted[sorted.length - 1] * 1000).toFixed(1)} mm; where ours meets her ${(endMax * 1000).toFixed(1)} mm at the most`);
}

const only = option('pose', '');
/** Close views: a place of ours (the mean of some of our points), a way to look and a span. */
const nearSpec = process.env.OPENING_NEAR?.split(',').map(Number);
const openingNear = (v: number) => !nearSpec || Math.hypot(saved.pos[v * 3] - nearSpec[0], saved.pos[v * 3 + 1] - nearSpec[1], saved.pos[v * 3 + 2] - nearSpec[2]) < nearSpec[3];
const CLOSE: Record<string, { at: () => number[]; yaw: number; pitch: number; span: number }[]> = {
  // her neck and head turned (the head's own template), from her front, her left and behind
  look: [
    { at: () => Array.from(template.loops.jaw ?? template.loops.neck), yaw: 0, pitch: 5, span: 0.32 },
    { at: () => Array.from(template.loops.jaw ?? template.loops.neck), yaw: 70, pitch: 5, span: 0.32 },
    { at: () => Array.from(template.loops.jaw ?? template.loops.neck), yaw: 200, pitch: 10, span: 0.32 },
  ],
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
  // (CLOSE=armpits: both armpits from in front and below, for her arms' first rings)
  armpits: [
    { at: () => Array.from(template.loops.armR), yaw: -40, pitch: -35, span: 0.22 },
    { at: () => Array.from(template.loops.armL), yaw: 40, pitch: -35, span: 0.22 },
  ],
  // (CLOSE=armcorner: the front corner of each armpit, where the armscye turns from down her front to under her arm)
  armcorner: [
    { at: () => [template.loops.armR[0]], yaw: -60, pitch: -45, span: 0.16 },
    { at: () => [template.loops.armL[0]], yaw: 60, pitch: -45, span: 0.16 },
  ],
  // (CLOSE=seathem: the fold under each cheek of her seat, where a leg's loop is in islands, from behind)
  seathem: [
    { at: () => Array.from(template.loops.legL).slice(15, 23), yaw: 180, pitch: -15, span: 0.12 },
    { at: () => Array.from(template.loops.legR).slice(15, 23), yaw: 180, pitch: -15, span: 0.12 },
  ],
  // (CLOSE=feet: her left foot from her front and above, its outer side, behind, below and its inner side)
  feet: [[0, 30], [90, 5], [180, 10], [20, -70], [-90, 5]].map(([yaw, pitch]) => ({ at: () => Array.from({ length: template.count }, (_, v) => v).filter((v) => template.part[v] === OWN_PART.footL), yaw, pitch, span: 0.26 })),
  // (CLOSE=hands: her left hand from its back, its thumb's side, its palm, its little finger's side and below)
  hands: ((process.env.HAND_VIEWS ? JSON.parse(process.env.HAND_VIEWS) : [[90, 0], [0, 0], [-90, 0], [180, 0], [60, -60]]) as number[][]).map(([yaw, pitch]) => ({ at: () => Array.from({ length: template.count }, (_, v) => v).filter((v) => template.part[v] === OWN_PART.handL), yaw, pitch, span: Number(process.env.HAND_SPAN ?? 0.2) })),
  // (CLOSE=heel: her left heel from behind, below and her outer side, close)
  heel: [[180, 10], [180, -60], [120, -20]].map(([yaw, pitch]) => ({ at: () => Array.from({ length: template.count }, (_, v) => v).filter((v) => template.part[v] === OWN_PART.footL && template.ring[v] <= 9), yaw, pitch, span: 0.14 })),
  // (CLOSE=limbs: her left knee from behind and from her front, her left elbow from behind)
  limbs: [
    { at: () => Array.from({ length: template.count }, (_, v) => v).filter((v) => template.part[v] === OWN_PART.legL && template.ring[v] === 24), yaw: 180, pitch: 0, span: 0.3 },
    { at: () => Array.from({ length: template.count }, (_, v) => v).filter((v) => template.part[v] === OWN_PART.legL && template.ring[v] === 24), yaw: 20, pitch: 0, span: 0.3 },
    { at: () => Array.from({ length: template.count }, (_, v) => v).filter((v) => template.part[v] === OWN_PART.legL && template.ring[v] === 24), yaw: 90, pitch: 0, span: 0.3 },
    { at: () => Array.from({ length: template.count }, (_, v) => v).filter((v) => template.part[v] === OWN_PART.armL && template.ring[v] === 14), yaw: 160, pitch: 0, span: 0.25 },
  ],
  // (CLOSE=toes, and the toe poses: her left foot's toes from her front, its outer side, its inner side, below and behind-above)
  toes: [[0, 20], [90, 5], [-90, 5], [10, -60], [150, 35]].map(([yaw, pitch]) => ({ at: () => Array.from({ length: template.count }, (_, v) => v).filter((v) => template.part[v] === OWN_PART.toesL), yaw, pitch, span: 0.13 })),
  // (CLOSE=opening: her opening from in front and low, from below, and from her three-quarter below; OPENING_VIEWS others;
  // OPENING_NEAR='x,y,z,r': only its points within r metres of there at rest, to frame a part of it)
  opening: (JSON.parse(process.env.OPENING_VIEWS ?? '[[0, -40], [0, -85], [40, -60]]') as [number, number][]).map(([yaw, pitch]) => ({ at: () => Array.from({ length: template.count }, (_, v) => v).filter((v) => template.part[v] === 10 && openingNear(v)), yaw, pitch, span: Number(process.env.OPENING_SPAN ?? 0.16) })),
  // (CLOSE=mouth, and the jaw poses: her mouth from her front, her three-quarter, her side and below; MOUTH_VIEWS others, [yaw, pitch])
  mouth: (JSON.parse(process.env.MOUTH_VIEWS ?? '[[0, 0], [35, 0], [90, 0], [0, -35]]') as [number, number][]).map(([yaw, pitch]) => ({ at: () => Array.from({ length: template.count }, (_, v) => v).filter((v) => template.part[v] === OWN_PART.lips), yaw, pitch, span: Number(process.env.MOUTH_SPAN ?? 0.09) })),
  // (CLOSE=head: her head from her front, her three-quarter, her side and behind; HEAD_VIEWS others, [yaw, pitch])
  head: (JSON.parse(process.env.HEAD_VIEWS ?? '[[0, 0], [35, 0], [90, 0], [180, 0]]') as [number, number][]).map(([yaw, pitch]) => ({ at: () => Array.from({ length: template.count }, (_, v) => v).filter((v) => template.part[v] === OWN_PART.head || template.part[v] === OWN_PART.eyeL || template.part[v] === OWN_PART.eyeR), yaw, pitch, span: Number(process.env.HEAD_SPAN ?? 0.26) })),
  // (CLOSE=ear: her left ear from her side, behind and in front; her nose from below and her three-quarter)
  ear: [[90, 0], [140, 0], [40, 0]].map(([yaw, pitch]) => ({ at: () => Array.from({ length: template.count }, (_, v) => v).filter((v) => template.part[v] === OWN_PART.earL), yaw, pitch, span: 0.09 })),
  nose: [[0, -40], [35, 0]].map(([yaw, pitch]) => ({ at: () => Array.from({ length: template.count }, (_, v) => v).filter((v) => template.part[v] === OWN_PART.nose), yaw, pitch, span: 0.07 })),
  navel: [[0, 0], [30, -20]].map(([yaw, pitch]) => ({ at: () => Array.from({ length: template.count }, (_, v) => v).filter((v) => template.part[v] === 7), yaw, pitch, span: 0.1 })),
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
      const x = posedBoth(s.spec, bump, undefined, undefined, s.curl, s.jaw), extra = x.support === 'seat' ? [stool(x)] : [], pics = [];
      for (const c of CLOSE[process.env.CLOSE ?? (s.curl ? 'toes' : s.jaw !== undefined ? 'mouth' : s.id)] ?? []) {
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
  for (const s of SPECS) for (const bump of BUMPS) if (!only || s.id === only) measure(s.id, s.spec, bump, s.curl, s.jaw);
  console.log(table.join('\n'));
  process.exit(0);
}
for (const s of SPECS) {
  if (only && s.id !== only) continue;
  const rows = [];
  for (const bump of BUMPS) {
    const x = posedBoth(s.spec, bump, undefined, undefined, s.curl, s.jaw);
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
