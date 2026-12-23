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
import { openEnds, trunkTemplate, templateTriangles, type TrunkPlan } from '../../src/sarahlab/ownSkin/template';
import { insertOpening, insertPatches, type PatchAt, navelMove } from '../../src/sarahlab/ownSkin/patches';
import { insertBands, type BandSpec } from '../../src/sarahlab/ownSkin/bands';
import { ownWeights } from '../../src/sarahlab/ownSkin/weights';
import { evenHipWeights, fineWeights } from '../../src/sarahlab/ownSkin/bodyFine';
import { findToes, toeFrame } from '../../src/sarahlab/ownSkin/toes';
import { ownToeBones, toeJoints } from '../../src/sarahlab/ownSkin/toeBones';
import { linearSkin } from '../../src/sarahlab/ownSkin/strain';
import { FACE_JAW_HINGE, FACE_JAW_MAX } from '../../src/sarahlab/faceRig';

export const option = (name: string, fallback: string) => { const i = process.argv.indexOf(`--${name}`); return i > 0 ? process.argv[i + 1] : fallback; };
export const IN = option('in', '/home/claude/scratch/ret'), OUT = option('out', IN), SIZE = Number(option('size', '300'));
export const BUMPS = option('bump', '0,100,200').split(',').map(Number);
export type V = [number, number, number];

export const her = await loadPosable('female'), body = await loadBody({ picture: true });
export const saved = JSON.parse(readFileSync(`${IN}/own-trunk.json`, 'utf8')) as { plan: TrunkPlan; navel?: { normal: number[]; out: number[]; bowl: number[] }; patches?: PatchAt[]; chart?: (number | null)[]; gusset?: (number | null)[]; opening?: { rows: [number, number] }; lips?: { index: number[]; move: number[] }; bands?: BandSpec[]; band?: (number | null)[]; flat?: number[]; pos: number[]; quads: number[]; tri: number[]; bary: number[] };
/** the trunk's template, her navel and nipples set into it as `trunk.mts` laid them (`patches.ts`) */
const patched = insertBands(insertPatches(trunkTemplate(saved.plan), saved.patches ?? []), saved.bands ?? []);
const coarse = saved.opening ? insertOpening(patched, saved.opening.rows) : { ...patched, gusset: new Float32Array(patched.count * 2).fill(NaN) };
/** her body cut as fine as her own skin (`bodyFine.ts`), as the lay cut it: its fine points' labels and places in their quads
 *  read from the file (the lay cut its quads as laid, a part laid the other way turned over: cut here unturned, a part's fine
 *  points came out numbered another way) */
const savedFine = (saved as { fine?: { coarseCount: number; a: number[]; b: number[]; c: number[]; d: number[]; u: number[]; v: number[] } }).fine;
export const fine = savedFine ? { coarseCount: savedFine.coarseCount, a: Int32Array.from(savedFine.a), b: Int32Array.from(savedFine.b), c: Int32Array.from(savedFine.c), d: Int32Array.from(savedFine.d), u: Float32Array.from(savedFine.u), v: Float32Array.from(savedFine.v) } : null;
if (fine && fine.coarseCount !== coarse.count) throw new Error(`stage: the template rebuilt has ${coarse.count} points, the file's coarse ${fine.coarseCount}`);
const savedLabels = saved as unknown as { part: number[]; ring: number[]; col: number[] };
export const template = fine ? { ...coarse, count: saved.pos.length / 3, part: Uint8Array.from(savedLabels.part), ring: Int16Array.from(savedLabels.ring), col: Int16Array.from(savedLabels.col), quads: Uint32Array.from(saved.quads), quadPart: new Uint8Array(saved.quads.length / 4), chart: new Float32Array(saved.pos.length / 3 * 2).fill(NaN), gusset: new Float32Array(saved.pos.length / 3 * 2).fill(NaN) } as typeof coarse : coarse;
if (fine) (template as { fine?: unknown }).fine = fine;
// (her creases' islands: each point's place between its loop and its stub's first ring, `bands.ts`)
(template as { band?: Float32Array }).band = Float32Array.from(saved.band ?? [], (x) => x ?? NaN);
if (fine) { (coarse as { band?: Float32Array }).band = (template as { band?: Float32Array }).band!.slice(0, fine.coarseCount * 3); }
if (template.count !== saved.pos.length / 3) throw new Error(`stage: the template rebuilt has ${template.count} points, the file ${saved.pos.length / 3}`);
if (saved.chart) saved.chart.forEach((x, i) => { template.chart[i] = x ?? NaN; });
if (saved.gusset) saved.gusset.forEach((x, i) => { template.gusset[i] = x ?? NaN; });
if (fine) { coarse.chart.set(template.chart.subarray(0, coarse.chart.length)); coarse.gusset.set(template.gusset.subarray(0, coarse.gusset.length)); }
/** each point's shape under cloth at her 0%: a patch's point on her skin bridged, every other where it lies */
export const flat0 = Float32Array.from(saved.flat ?? saved.pos);
export const laid: Laid = { pos: Float64Array.from(saved.pos), quads: Uint32Array.from(saved.quads), tri: Int32Array.from(saved.tri ?? new Array(template.count).fill(-1)), bary: Float64Array.from(saved.bary ?? new Array(template.count * 3).fill(0)), off: new Float64Array(template.count) };
export const own = { ...template, quads: laid.quads };
export const tris = templateTriangles(own, laid.pos);
/** Her hands' bones by name (her rig: each digit's three joints and its end, her thumb's then her fingers' from her index
 *  finger; Bone_051.. her left thumb, Bone_031.. her right), as `weights.ts` takes them. */
export function herHandBones(bind: readonly { name: string; x: number; y: number; z: number }[]) {
  const at = (name: string) => { const j = bind.findIndex((b) => b.name === name); if (j < 0) throw new Error(`herHandBones: no ${name}`); return j; };
  const digit = (names: string[]) => ({ bones: names.slice(0, 3).map(at) as [number, number, number], at: names.map((n) => { const b = bind[at(n)]; return [b.x, b.y, b.z]; }) });
  const hand = (thumb: string[], fingers: string[][]) => ({ thumb: digit(thumb), fingers: fingers.map(digit) });
  return {
    armL: hand(['Bone_051', 'Bone_050', 'Bone_049', 'Bone_048'], [['Bone_063', 'Bone_062', 'Bone_061', 'Bone_060'], ['Bone_067', 'Bone_066', 'Bone_065', 'Bone_064'], ['Bone_059', 'Bone_058', 'Bone_057', 'Bone_056'], ['Bone_055', 'Bone_054', 'Bone_053', 'Bone_052']]),
    armR: hand(['Bone_031', 'Bone_030', 'Bone_029', 'Bone_028'], [['Bone_043', 'Bone_042', 'Bone_041', 'Bone_040'], ['Bone_047', 'Bone_046', 'Bone_045', 'Bone_044'], ['Bone_039', 'Bone_038', 'Bone_037', 'Bone_036'], ['Bone_035', 'Bone_034', 'Bone_033', 'Bone_032']]),
  };
}
const J = her.measure.joints;
/**
 * OUR TOES' BONES (`toeBones.ts`), where the template has toes: her toes found on her body file's rest (`toes.ts`), each toe's
 * root and middle joint, after her rig's bones (`bind`: hers and ours; her skin is skinned by hers alone).
 */
const toeRig = (() => {
  if (!saved.plan.toes) return null;
  const boneOf = (name: string) => { const j = her.bind.findIndex((b) => b.name === name); if (j < 0) throw new Error(`stage: no ${name}`); return j; };
  const feet = ([['Bone_011', 'Bone_012', 1], ['Bone_006', 'Bone_007', -1]] as const).map(([toe, ankle, side]) => {
    const f = findToes(body.rest, body.index, toeFrame(body.joint(toe), body.joint(ankle), side)), F = f.frame;
    // her foot's length, her heel to her big toe's tip, along it
    const A = (i: number) => (body.rest[i * 3] - F.origin[0]) * F.way[0] + (body.rest[i * 3 + 2] - F.origin[2]) * F.way[2];
    let heel = Infinity; for (let i = 0; i < body.rest.length / 3; i++) if (body.rest[i * 3] * side > 0.04 && body.rest[i * 3 + 1] < 0.06) heel = Math.min(heel, A(i));
    const tip = (f.toes[0].tip[0] - F.origin[0]) * F.way[0] + (f.toes[0].tip[2] - F.origin[2]) * F.way[2];
    return toeJoints(f, tip - heel);
  });
  const made = ownToeBones(feet, [boneOf('Bone_011'), boneOf('Bone_006')], her.bind.length);
  return { feet, ...made };
})();
/** OUR JAW'S BONE (`weights.ts` `OwnBones.jaw`), where the template has a mouth: at her jaw's hinge (`faceRig.ts`
 *  FACE_JAW_HINGE), a child of her head's, turned about her left-right line (the room turns her jaw so: `faceJawMove`). */
const jawBone = saved.plan.head?.mouth ? her.bind.length + (toeRig?.bones.length ?? 0) : -1;
/** her rig's bones and ours after them */
export const bind = [...her.bind, ...(toeRig?.bones ?? []), ...(jawBone >= 0 ? [{ name: 'own_jaw', x: FACE_JAW_HINGE[0], y: FACE_JAW_HINGE[1], z: FACE_JAW_HINGE[2], parent: J.head }] : [])] as typeof her.bind;
/** our jaw open (0 shut .. 1 the room's most, `FACE_JAW_MAX`), as a turn of our jaw's bone */
export function jawTurns(open?: number) {
  if (jawBone < 0 || !open) return [];
  return [{ joint: jawBone, ax: 1, ay: 0, az: 0, radians: open * FACE_JAW_MAX }];
}
/** a toe curl of ours (degrees: each toe's root and middle joint, the positive way under her foot), as turns of our toes' bones */
export function toeTurns(curl?: { root: number; middle: number }) {
  if (!toeRig || !curl) return [];
  return toeRig.feet.flatMap((toes, f) => toes.flatMap((j, k) => [
    { joint: toeRig.root[f][k], ax: j.axis[0], ay: j.axis[1], az: j.axis[2], radians: (curl.root * Math.PI) / 180 },
    { joint: toeRig.middle[f][k], ax: j.axis[0], ay: j.axis[1], az: j.axis[2], radians: (curl.middle * Math.PI) / 180 },
  ]));
}
const weighed = ownWeights(fine ? coarse : own, laid.pos, {
  pelvis: J.pelvis, spine: J.spine, chest: J.chest, neck: J.neck, shoulderL: J.shoulderL, shoulderR: J.shoulderR, hipL: J.hipL, hipR: J.hipR,
  spineY: her.bind[J.spine].y, chestY: her.bind[J.chest].y,
  bend: Object.fromEntries((['L', 'R'] as const).flatMap((s) => {
    const at = (j: number) => [her.bind[j].x, her.bind[j].y, her.bind[j].z];
    return [[`arm${s}`, { lower: J[`elbow${s}`], end: J[`wrist${s}`], at: [at(J[`shoulder${s}`]), at(J[`elbow${s}`]), at(J[`wrist${s}`])] }],
      [`leg${s}`, { lower: J[`knee${s}`], end: J[`ankle${s}`], at: [at(J[`hip${s}`]), at(J[`knee${s}`]), at(J[`ankle${s}`])] }]];
  })) as never,
  // her hands' fingers' and thumb's bones (`weights.ts` `OwnHandBones`), where the template has hands
  ...(saved.plan.hand ? { hand: herHandBones(her.bind) } : {}),
  // her head's bone (the one her poses turn her head by), where the template has a head
  ...(saved.plan.head ? { head: J.head } : {}),
  // our jaw's bone, where the template has a mouth
  ...(jawBone >= 0 ? { jaw: jawBone } : {}),
  // our toes' bones, where the template has toes
  ...(toeRig ? { toes: { legL: { bones: toeRig.root[0].map((r, k) => [r, toeRig.middle[0][k]] as [number, number]), joints: toeRig.feet[0]}, legR: { bones: toeRig.root[1].map((r, k) => [r, toeRig.middle[1][k]] as [number, number]), joints: toeRig.feet[1]} } } : {}),
}, JSON.parse(process.env.OWN_TUNE ?? '{}'));
/** each point's bones and weights: the coarse points' solved (`ownWeights`), each fine point's its corners' mixed where it lies
 *  (`bodyFine.ts` `fineWeights`), and her hips' evened over her skin as it lies (`evenHipWeights`) */
export const { joints: oJ, weights: oW } = fine ? (() => { const f = fineWeights(fine, weighed.joints, weighed.weights, { pos: laid.pos, part: template.part }); return evenHipWeights(laid.quads, laid.pos, f.joints, f.weights, { pelvis: J.pelvis, spine: J.spine, hipL: J.hipL, hipR: J.hipR }, {}, template.part); })() : weighed;

/**
 * HER AT A SIZE OF HER BELLY, AS THE ROOM DRAWS HER: the room's 0% (`scripts/data/sarah-v2-shaped-0.bin`, the shape our trunk
 * is laid on: her 0% smoothings, zeroRefine.ts) and her body file's belly from its 0% to the size asked. Her body file's own
 * 0% (`shaped(her, 0)`) is not the room's -- the room's smoothings slide her skin a few millimetres along her -- and our trunk
 * carried onto it took that slide: its rows zigzagged by 3 mm (p95) and 11 at the most (MEASURED 2026-12-20).
 */
const room0 = (() => { const raw = readFileSync('scripts/data/sarah-v2-shaped-0.bin'), m = new Float32Array(raw.buffer, raw.byteOffset, raw.byteLength / 4), out = new Float32Array(m.length); for (let i = 0; i < m.length; i += 3) { out[i] = 0.89974678 * m[i]; out[i + 1] = 0.89974678 * m[i + 1] + 0.8002533; out[i + 2] = 0.89974678 * m[i + 2] - 0.0340415; } return out; })();
const file0 = shaped(her, 0), herSized = new Map<number, Float32Array>();
export function herAt(bump: number): Float32Array {
  if (!herSized.has(bump)) { const f = shaped(her, bump), out = Float32Array.from(room0); for (let i = 0; i < out.length; i++) out[i] += f[i] - file0[i]; herSized.set(bump, out); }
  return herSized.get(bump)!;
}

// her points our trunk covers at 0%, left out where ours is drawn: within 6 mm of it, or within 2 cm of it away from its
// open ends (her nipples stand up to 1.5 cm out of the surface ours is laid on, and showed through ours); at an open end
// (where ours meets her own skin: the neck ring, the stubs' ends), only what lies inside the end ring: what is nearest a
// point of ours inside it, not its open edge. Left out by distance alone, her triangles across the ring went with it
// and a gap a triangle wide showed the stage through it, round her neck and each stub (pictured 2026-12-20).
export const covered = new Uint8Array(her.n);
/** each of her points: how far outside our nearest end ring it lies (metres; 1 away from the ends): her triangles across a
 *  ring are drawn, cut along it pixel by pixel 1.5 mm inside it, under ours (`herMesh`'s `keep`; cut at it, hairlines of the
 *  stage showed between) */
export const herSide = new Float32Array(her.n).fill(1);
{
  const at0 = herAt(0), g = new SurfaceGrid(Float32Array.from(laid.pos), tris);
  const atEnd = new Uint8Array(template.count), endLoops = openEnds(template);
  for (const loop of endLoops) for (const v of loop) atEnd[v] = 1;
  const P = laid.pos;
  for (let v = 0; v < her.n; v++) {
    const x = at0[v * 3], y = at0[v * 3 + 1], z = at0[v * 3 + 2];
    const h = g.closest(x, y, z, 0.02); if (!h) continue;
    // how far from our open ends: to each end ring itself, a closed line through its points (to its points alone, a place
    // at the ring between two of them read a centimetre from it, and the cut stood off the ring: gaps again)
    let ring = Infinity;
    for (const loop of endLoops) for (let k = 0; k < loop.length; k++) {
      const a = loop[k] * 3, b = loop[(k + 1) % loop.length] * 3, ex = P[b] - P[a], ey = P[b + 1] - P[a + 1], ez = P[b + 2] - P[a + 2];
      const f = Math.max(0, Math.min(1, ((x - P[a]) * ex + (y - P[a + 1]) * ey + (z - P[a + 2]) * ez) / (ex * ex + ey * ey + ez * ez || 1)));
      ring = Math.min(ring, (P[a] + f * ex - x) ** 2 + (P[a + 1] + f * ey - y) ** 2 + (P[a + 2] + f * ez - z) ** 2);
    }
    ring = Math.sqrt(ring);
    if (ring > 0.03) { covered[v] = 1; herSide[v] = -1; continue; }
    // past the ring: her nearest of ours is on its open edge (the corner of ours not on the ring at nothing), or at a point
    // of the ring itself, or ours is further than 6 mm from her (her neck over the slope of her shoulder)
    const c3 = [tris[h.tri * 3], tris[h.tri * 3 + 1], tris[h.tri * 3 + 2]], w3 = [h.u, h.v, h.w];
    let past = h.d2 > 0.006 ** 2;
    for (let k = 0; k < 3; k++) if (!atEnd[c3[k]] && w3[k] < 1e-4 && atEnd[c3[(k + 1) % 3]] && atEnd[c3[(k + 2) % 3]]) past = true;
    for (let k = 0; k < 3; k++) if (atEnd[c3[k]] && w3[k] > 1 - 1e-4) past = true;
    herSide[v] = past ? Math.sqrt(h.d2) : -ring;
    if (herSide[v] < -0.0015) covered[v] = 1;
  }
}
const herLess: number[] = [];
for (let t = 0; t < her.index.length; t += 3) { const a = her.index[t], b = her.index[t + 1], c = her.index[t + 2]; if (covered[a] && covered[b] && covered[c]) continue; herLess.push(a, b, c); }
export const herLessIndex = Uint32Array.from(herLess);

/** Our trunk at a size of her belly: where it was laid (her 0%), carried by her belly's move where it lies on her, evened
 *  (`evenedAt`; `--carried` leaves it as carried). */
const atSize = new Map<number, Float32Array>(), rest0 = Float32Array.from(laid.pos), carried0 = carried(laid, room0, her.index);
const holdEnds = openEnds(template).flatMap((l) => Array.from(l));
export function ownAtSize(bump: number): Float32Array {
  if (!atSize.has(bump)) {
    if (bump === 0) atSize.set(0, rest0);
    else {
      const h = herAt(bump), c = carried(laid, h, her.index);
      for (let i = 0; i < c.length; i++) c[i] += rest0[i] - carried0[i];
      atSize.set(bump, process.argv.includes('--carried') ? c : evenedAt(own, rest0, c, { pos: h, index: her.index }, holdEnds));
    }
  }
  return atSize.get(bump)!;
}

/** HER NAVEL IN AND OUT (`patches.ts` `navelMove`): each point's move along the patch's facing for the room's in/out number
 *  `x` (0 her outie, 0.5 flat, 1 her navel as laid; `--navel`). */
export const NAVEL_X = Number(option('navel', '1'));
export function navelMoves(x: number): Float32Array {
  const out = new Float32Array(template.count * 3), N = saved.navel;
  if (!N || x === 1) return out;
  for (let v = 0; v < template.count; v++) {
    if (!N.out[v] && !N.bowl[v]) continue;
    const m = navelMove(N.out[v], N.bowl[v], x); for (let k = 0; k < 3; k++) out[v * 3 + k] = m * N.normal[k];
  }
  return out;
}

/** Her and our trunk in a pose at a belly, set as she is set. `flatShare`: each point's share of its shape under cloth
 *  (`flat0`: her navel and nipples bridged, 1 - its DETAIL where a garment covers it); `navelX` her navel in and out. */
/** HER OUTER LIPS (`lips.ts`, carried from the room): each point's move, bare (`--lips <x>`: that share of them; 1 as the room
 *  draws her bare). */
export const LIPS_X = Number(option('lips', '1'));
export function lipsMoves(x: number): Float32Array {
  const out = new Float32Array(template.count * 3), L = saved.lips;
  if (!L || !x) return out;
  L.index.forEach((v, i) => { for (let k = 0; k < 3; k++) out[v * 3 + k] = x * L.move[i * 3 + k]; });
  return out;
}
/** the points her lips move, for a garment's detail (`garment.ts` `detailShares`) */
export const lipsPoints = Uint32Array.from(saved.lips?.index ?? []);
export function posedBoth(spec: PoseSpec, bump: number, flatShare?: ArrayLike<number>, navelX = NAVEL_X, curl?: { root: number; middle: number }, jaw?: number) {
  const p = posePose(her.measure, her.bind, spec, { bump: bump / 100, unitsPerMetre: 1 });
  const turns = her.limits.limit(p.turns, []);
  const { acc, pos } = poseChain(bind, [...turns, ...toeTurns(curl), ...jawTurns(jaw)]);
  let ownAt = ownAtSize(bump);
  if (navelX !== 1) { const m = navelMoves(navelX); ownAt = Float32Array.from(ownAt, (x, i) => x + m[i]); }
  // (her lips, bare; under cloth less what of them does not show through, with the rest of its shape)
  const lp = lipsMoves(LIPS_X); if (saved.lips && LIPS_X) ownAt = Float32Array.from(ownAt, (x, i) => x + lp[i]);
  // (under cloth, from where it is to where it would be bridged: its navel's move undone with the rest)
  if (flatShare) { const m = navelMoves(navelX); ownAt = Float32Array.from(ownAt); for (let v = 0; v < template.count; v++) { const f = flatShare[v]; if (f) for (let k = 0; k < 3; k++) ownAt[v * 3 + k] += f * (flat0[v * 3 + k] - laid.pos[v * 3 + k] - m[v * 3 + k] - lp[v * 3 + k]); } }
  const a = linearSkin(herAt(bump), her.joints, her.weights, her.bind, acc, pos);
  const b = linearSkin(ownAt, oJ, oW, bind, acc, pos);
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

/**
 * HER PICTURE ON OURS, A PIXEL AT A TIME, AS A BAKE READS IT: the nearest of her skin at her 0% to the pixel's own place on ours
 * as laid (its triangle facing its way), her picture there. Each of our points' colour spread over its triangles drew her
 * areola a polygon with streaks out from her nipple along the patch's rays, and her picture read at our points' own places in
 * her layout drew wedges where a triangle of ours spans two pieces of it (her layout is cut in hundreds: pictured 2026-12-20).
 * `f` the raster's pixel (its triangle of `tris` and its weights).
 */
const herGrid0 = new SurfaceGrid(room0, her.index);
export function herColourAt(f: { tri: number; b0: number; b1: number; b2: number }): [number, number, number] {
  const P = laid.pos, a = tris[f.tri * 3], b = tris[f.tri * 3 + 1], c = tris[f.tri * 3 + 2];
  const p = [0, 1, 2].map((k) => f.b0 * P[a * 3 + k] + f.b1 * P[b * 3 + k] + f.b2 * P[c * 3 + k]);
  const ux = P[b * 3] - P[a * 3], uy = P[b * 3 + 1] - P[a * 3 + 1], uz = P[b * 3 + 2] - P[a * 3 + 2], vx = P[c * 3] - P[a * 3], vy = P[c * 3 + 1] - P[a * 3 + 1], vz = P[c * 3 + 2] - P[a * 3 + 2];
  const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx, nl = Math.hypot(nx, ny, nz) || 1;
  const hit = herGrid0.closest(p[0], p[1], p[2], 0.03, [nx / nl, ny / nl, nz / nl], 0.2) ?? herGrid0.closest(p[0], p[1], p[2], 0.03);
  if (!hit) return [0.86, 0.68, 0.6];
  const I = her.index, t = hit.tri, uv = body.uv;
  const u = hit.u * uv[I[t * 3] * 2] + hit.v * uv[I[t * 3 + 1] * 2] + hit.w * uv[I[t * 3 + 2] * 2];
  const v = hit.u * uv[I[t * 3] * 2 + 1] + hit.v * uv[I[t * 3 + 1] * 2 + 1] + hit.w * uv[I[t * 3 + 2] * 2 + 1];
  const tx = body.skin!.texel(u, v); return [tx[0], tx[1], tx[2]];
}

export const herMesh = (pts: Float32Array, index: Uint32Array) => ({ ...skinMesh({ ...body, rest: pts, normal: vertexNormals(pts, her.index) }, { index }), keep: (f: { at: (a: ArrayLike<number>, n: number) => number }) => f.at(herSide, 1) > -0.0015 });
export const floor = { pos: Float32Array.from([-1.2, 0, -1.2, 1.2, 0, -1.2, 1.2, 0, 1.2, -1.2, 0, 1.2]), index: Uint32Array.from([0, 2, 1, 0, 3, 2]), shade: () => [0.42, 0.42, 0.45] };
export const stool = (x: ReturnType<typeof posedBoth>) => {
  const s = 0.16, h = x.seat, cz = -0.03;
  return { pos: Float32Array.from([-s, h, cz - s, s, h, cz - s, s, h, cz + s, -s, h, cz + s, -s, 0, cz - s, s, 0, cz - s, s, 0, cz + s, -s, 0, cz + s]), index: Uint32Array.from([0, 2, 1, 0, 3, 2, 3, 6, 2, 3, 7, 6, 0, 4, 7, 0, 7, 3, 1, 2, 6, 1, 6, 5, 0, 1, 5, 0, 5, 4]), shade: () => [0.35, 0.27, 0.2] };
};

export const SPECS: { id: string; spec: PoseSpec; views: [number, number][]; curl?: { root: number; middle: number }; jaw?: number }[] = [
  { id: 'stand', spec: POSES.find((p) => p.id === 'core-01-neutral')!, views: [[0, 5], [90, 5], [180, 5]] },
  { id: 'tpose', spec: { id: 'own-tpose', name: 'T-pose', sheet: 'own', ref: '', tags: [], support: 'feet', angles: { armL: { raise: 90, toward: 0 }, armR: { raise: 90, toward: 0 } }, contacts: [] } as PoseSpec, views: [[0, 5], [35, 5], [180, 5]] },
  { id: 'seated', spec: { id: 'own-seated', name: 'Seated', sheet: 'own', ref: '', tags: [], support: 'seat', seat: 0.5, angles: { armL: { raise: 15, toward: -12, elbow: 20 }, armR: { raise: 15, toward: -12, elbow: 20 }, legL: { flex: 88, abduct: 6, knee: 88 }, legR: { flex: 88, abduct: 6, knee: 88 } }, contacts: [] } as PoseSpec, views: [[30, 10], [90, 5], [180, 15]] },
  // (her hands closed to a loose fist, her arms a little out: for her fingers' and thumb's bones, `weights.ts` `hand`)
  { id: 'fist', spec: { id: 'own-fist', name: 'Fist', sheet: 'own', ref: '', tags: [], support: 'feet', angles: { armL: { raise: 12, toward: 0, fingers: 1 }, armR: { raise: 12, toward: 0, fingers: 1 } }, contacts: [] } as PoseSpec, views: [[0, 5], [90, 5], [180, 5]] },
  // (her head turned to her left, tipped down and to her side: for her neck's and head's bones)
  { id: 'look', spec: { id: 'own-look', name: 'Look', sheet: 'own', ref: '', tags: [], support: 'feet', angles: { neck: { flex: 25, side: 15, twist: 40 } }, contacts: [] } as PoseSpec, views: [[0, 5], [90, 5], [180, 5]] },
  // (her standing, our toes curled under and turned up: for our toes' bones, `toeBones.ts`)
  { id: 'toecurl', spec: POSES.find((p) => p.id === 'core-01-neutral')!, views: [[0, 5], [90, 5], [180, 5]], curl: { root: 30, middle: 45 } },
  // (her standing, our jaw open half way and all the way: for our mouth, `HeadPlan.mouth`)
  { id: 'jawhalf', spec: POSES.find((p) => p.id === 'core-01-neutral')!, views: [[0, 5], [35, 5], [90, 5]], jaw: 0.5 },
  { id: 'jaw', spec: POSES.find((p) => p.id === 'core-01-neutral')!, views: [[0, 5], [35, 5], [90, 5]], jaw: 1 },
  { id: 'toeup', spec: POSES.find((p) => p.id === 'core-01-neutral')!, views: [[0, 5], [90, 5], [180, 5]], curl: { root: -35, middle: -10 } },
  { id: 'apart', spec: { id: 'own-apart', name: 'Legs apart', sheet: 'own', ref: '', tags: [], support: 'feet', angles: { legL: { abduct: 18 }, legR: { abduct: 18 } }, contacts: [] } as PoseSpec, views: [[0, 5], [90, 5], [180, 5]] },
  { id: 'squat', spec: { id: 'own-squat', name: 'Squat', sheet: 'own', ref: '', tags: [], support: 'floor', angles: { back: { flex: 20 }, armL: { raise: 30, toward: 20, elbow: 40 }, armR: { raise: 30, toward: 20, elbow: 40 }, legL: { flex: 110, abduct: 28, twist: -15, knee: 125, ankle: 25 }, legR: { flex: 110, abduct: 28, twist: -15, knee: 125, ankle: 25 } }, contacts: [] } as PoseSpec, views: [[0, 15], [90, 5], [180, 15]] },
];
