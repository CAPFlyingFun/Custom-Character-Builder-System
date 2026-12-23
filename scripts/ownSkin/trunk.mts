/**
 * OUR OWN SKIN'S TRUNK, LAID ON HER (`src/sarahlab/ownSkin/`): the template made, anchored on her skin as the room draws
 * her at 0% (`scripts/data/sarah-v2-shaped-0.bin`), laid and relaxed on it, written to a file and pictured beside her.
 *
 *   npx tsx scripts/ownSkin/trunk.mts [--out <dir>] [--size 420]
 *
 * Writes `<out>/own-trunk.json` (its points on her at 0%, its quads, each point's part, ring, column and place on her)
 * and `<out>/own-trunk-rest.png` (her as she is, beside our trunk over her: front, side, back).
 */
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { loadBody, skinMesh } from '../preview/body.mjs';
import { beside, draw, savePng, stacked } from '../preview/raster.mjs';
import { vertexNormals } from '../../src/sarahlab/gameSkin/link';
import { FOOT_FINE, HAND_FINE, HAND_PLAN, HEAD_PLAN, TOE_PLAN, TRUNK_PLAN, trunkTemplate, templateTriangles, stubChains as stubOnly, underArmChains, OWN_PART } from '../../src/sarahlab/ownSkin/template';
import { OWN_PATCH, OWN_PATCH_NAMES, PATCHES, cleftRows, findMiddles, herCleft, insertOpening, insertPatches, layOpening, layPatch, blockGrid, outlineAnchors, underCloth, weldedEdges, OPENING, type PatchAt } from '../../src/sarahlab/ownSkin/patches';
import { OWN_RING1_SQUARE, trunkAnchors, type HerJoints } from '../../src/sarahlab/ownSkin/anchors';
import { bridgedNear, layOnHer } from '../../src/sarahlab/ownSkin/fit';
import { herDrawnHands } from './herHands.mjs';
import { herDrawnToes } from './herToes.mjs';
import { bandRuns, insertBands, layBand, loopShifts, naturalChart, squareRings, squareShare, stubRing } from '../../src/sarahlab/ownSkin/bands';
import { SurfaceGrid } from '../../src/sarahlab/gameSkin/surfaceGrid';
import { navelHeight } from '../../src/sarahlab/navelPiece';
import { parseZeroRefine, ZERO_REFINE_PATH } from '../../src/sarahlab/zeroRefine';
import { fillLipCrease, lipSeed, lipsByRule, lipsOn, readLips } from '../../src/sarahlab/ownSkin/lips';
import { BODY_FINE, evenOpeningStrip, fineMix, layBodyFine, refineBody, untangleStrip } from '../../src/sarahlab/ownSkin/bodyFine';

const option = (name: string, fallback: string) => { const i = process.argv.indexOf(`--${name}`); return i > 0 ? process.argv[i + 1] : fallback; };
const OUT = option('out', '/home/claude/scratch/ret'), SIZE = Number(option('size', '420'));
mkdirSync(OUT, { recursive: true });

const t0 = Date.now();
const body = await loadBody({ picture: true });
// her 0% as the room draws her, in her rest metres (`body.mjs`: rest = 0.89974678 position + (0, 0.8002533, -0.0340415))
const raw = readFileSync('scripts/data/sarah-v2-shaped-0.bin'), mesh0 = new Float32Array(raw.buffer, raw.byteOffset, raw.byteLength / 4);
const her0 = new Float32Array(mesh0.length);
for (let i = 0; i < mesh0.length; i += 3) { her0[i] = 0.89974678 * mesh0[i]; her0[i + 1] = 0.89974678 * mesh0[i + 1] + 0.8002533; her0[i + 2] = 0.89974678 * mesh0[i + 2] - 0.0340415; }
// her crotch's clefts bridged for our skin to lie over (fit.ts `bridgedNear`); she is pictured as she is
const herLaid = bridgedNear(her0, body.index, [0, 0.8, -0.06], 0.12);
const herN = vertexNormals(her0, body.index), laidN = vertexNormals(herLaid, body.index);
const J = Object.fromEntries((['hipL', 'hipR', 'kneeL', 'kneeR', 'ankleL', 'ankleR', 'shoulderL', 'shoulderR', 'elbowL', 'elbowR', 'wristL', 'wristR', 'toesL', 'toesR'] as const).map((k) => [k, body.joint(({ hipL: 'Bone_014', hipR: 'Bone_009', kneeL: 'Bone_013', kneeR: 'Bone_008', ankleL: 'Bone_012', ankleR: 'Bone_007', shoulderL: 'Bone_026', shoulderR: 'Bone_021', elbowL: 'Bone_025', elbowR: 'Bone_020', wristL: 'Bone_024', wristR: 'Bone_019', toesL: 'Bone_011', toesR: 'Bone_006' })[k])])) as unknown as HerJoints;

// her hands' joints (`anchors.ts` `HerHand`): her thumb's, then each finger's from her index finger to her little finger
const handOf = (names: string[][]) => ({ thumb: names[0].map((n) => body.joint(n)), fingers: names.slice(1).map((c) => c.map((n) => body.joint(n))) });
Object.assign(J, {
  handL: handOf([['Bone_051', 'Bone_050', 'Bone_049', 'Bone_048'], ['Bone_063', 'Bone_062', 'Bone_061', 'Bone_060'], ['Bone_067', 'Bone_066', 'Bone_065', 'Bone_064'], ['Bone_059', 'Bone_058', 'Bone_057', 'Bone_056'], ['Bone_055', 'Bone_054', 'Bone_053', 'Bone_052']]),
  handR: handOf([['Bone_031', 'Bone_030', 'Bone_029', 'Bone_028'], ['Bone_043', 'Bone_042', 'Bone_041', 'Bone_040'], ['Bone_047', 'Bone_046', 'Bone_045', 'Bone_044'], ['Bone_039', 'Bone_038', 'Bone_037', 'Bone_036'], ['Bone_035', 'Bone_034', 'Bone_033', 'Bone_032']]),
});
// her hands as the room draws them, her fingers cut apart and closed (`herHands.mts`), for our hands to be laid on
const handChain = (h: { thumb: V3l[]; fingers: V3l[][] }, wrist: V3l) => ({ wrist, thumb: h.thumb, fingers: h.fingers });
type V3l = [number, number, number];
const drawn = herDrawnHands(body.rest, body.index, body.limb, body.uv, [handChain(J.handL as never, body.joint('Bone_024')), handChain(J.handR as never, body.joint('Bone_019'))], body.normal);
console.log(`her hands as drawn: ${drawn.split.cut} triangles cut, ${drawn.split.filled} closing, ${drawn.split.holes} holes (${((Date.now() - t0) / 1000).toFixed(1)} s)`);
const handSkin = { pos: drawn.pos, index: drawn.index, normal: drawn.normal, limb: drawn.limb };
// (her hands, in progress, with OWN_HANDS=1: `template.ts` `HAND_PLAN`; her neck and head with OWN_HEAD=1: `HEAD_PLAN`)
// (a hand's finer grid, `HAND_FINE`, unless OWN_HAND_FINE=0; or its three numbers, palm,finger,along: OWN_HAND_FINE=2,6,7)
const fineEnv = process.env.OWN_HAND_FINE, handFine = fineEnv === '0' ? null : fineEnv ? (([palm, finger, along]) => ({ palm, finger, along }))(fineEnv.split(',').map(Number)) : HAND_FINE;
// (her feet cut finer, `FOOT_FINE`, with OWN_FOOT_FINE=1; her toes with OWN_TOES=1, `TOE_PLAN`, cut finer with her feet)
const footFine = process.env.OWN_FOOT_FINE === '1' ? FOOT_FINE : undefined, toePlan = footFine ? TOE_PLAN : { ...TOE_PLAN, fine: undefined };
const plainTrunk = () => trunkTemplate({ ...TRUNK_PLAN, ...(footFine ? { footFine } : {}), ...(process.env.OWN_HANDS === '1' ? { hand: handFine ? { ...HAND_PLAN, fine: handFine } : HAND_PLAN } : {}), ...(process.env.OWN_HEAD === '1' ? { head: HEAD_PLAN } : {}), ...(process.env.OWN_TOES === '1' ? { toes: toePlan } : {}) });
const plain = plainTrunk();
// her toes cut apart and closed round (`herToes.mts`), for our five toes to be laid on, with OWN_TOES=1 (on her body file's rest,
// as her hands are: her feet the same at her 0%, checked here)
const toesDrawn = process.env.OWN_TOES === '1' ? herDrawnToes(body.rest, body.index, body.limb, { toesL: J.toesL!, toesR: J.toesR!, ankleL: J.ankleL, ankleR: J.ankleR }, body.normal) : null;
if (toesDrawn) {
  let most = 0; for (let i = 0; i < body.rest.length / 3; i++) if (body.rest[i * 3 + 1] < 0.12) most = Math.max(most, Math.hypot(body.rest[i * 3] - herLaid[i * 3], body.rest[i * 3 + 1] - herLaid[i * 3 + 1], body.rest[i * 3 + 2] - herLaid[i * 3 + 2]));
  console.log(`her toes as drawn: ${toesDrawn.split.cut} triangles cut, ${toesDrawn.split.filled} closing, ${toesDrawn.split.holes} holes; webs ${toesDrawn.feet.map((f) => f.webs.map((w) => (w * 1000).toFixed(0)).join('/')).join(', ')} mm; her feet at her 0% off her file's rest ${(most * 1000).toFixed(2)} mm at the most`);
}
const toeSkin = toesDrawn ? { skin: { pos: toesDrawn.pos, index: toesDrawn.index, normal: toesDrawn.normal, limb: toesDrawn.limb }, feet: toesDrawn.feet, toe: toesDrawn.toe } : undefined;
// each stub's columns, and the trunk's under each arm hole (`template.ts` `underArmChains`)
const stubChains = (t: typeof plain) => (process.env.OWN_UNDERARM === '0' ? stubOnly(t) : [...stubOnly(t), ...underArmChains(t)]);
const skin = { pos: herLaid, index: body.index, normal: laidN, limb: body.limb };
// her leg loops and armscyes onto her creases, read on her skin as it is (`anchors.ts` `OWN_ON_CREASE`)
const creaseSkin = { pos: her0, index: body.index, normal: herN };
const first = trunkAnchors(plain, skin, J, creaseSkin, undefined, handSkin, toeSkin);
console.log(`template ${plain.count} points, ${plain.quads.length / 4} quads; anchors missed ${first.missed} (${((Date.now() - t0) / 1000).toFixed(1)} s)`);
// (OWN_ANCHORS_ONLY=1: the first anchors alone, as a lay's file, and stop -- a quick look at what the rays and the fine grids put)
if (process.env.OWN_ANCHORS_ONLY === '1') {
  writeFileSync(`${OUT}/own-trunk.json`, JSON.stringify({ plan: plain.plan, count: plain.count, pos: Array.from(first.anchors, (x) => (Number.isFinite(x) ? +x.toFixed(6) : 0)), quads: Array.from(plain.quads), part: Array.from(plain.part), ring: Array.from(plain.ring), col: Array.from(plain.col) }));
  process.exit(0);
}
// her limbs' creases in islands of rings (`bands.ts`): laid once without them, for where each stub's first ring lies; then
// each loop moved onto her trunk where it follows her crease and its first ring held there
const natural = layOnHer(plain, first.anchors, skin, {}, first.soft, stubChains(plain)).pos;
// each limb's first rings laid square across from its loop (`bands.ts` `squareRings`), on her skin
// (an arm's on her arm's own skin: under her arm the nearest of all of her is her side, and laid there its points stood
// 30 to 46 mm off the arm's skin they are drawn on -- MEASURED 2026-12-21)
{
  const g = new SurfaceGrid(herLaid, body.index), armTris: number[] = [];
  for (let t = 0; t < body.index.length; t += 3) if (Math.max(body.limb[body.index[t]], body.limb[body.index[t + 1]], body.limb[body.index[t + 2]]) >= 0.5) armTris.push(body.index[t], body.index[t + 1], body.index[t + 2]);
  const armIndex = Uint32Array.from(armTris), ga = new SurfaceGrid(herLaid, armIndex);
  for (const limb of OWN_RING1_SQUARE.limbs) {
    const arm = limb === 'armL' || limb === 'armR', on = arm ? ga : g;
    const rings = squareRings(plain, limb, natural, { pos: herLaid, index: arm ? armIndex : body.index, normal: laidN }, on, OWN_RING1_SQUARE.rings, squareShare(plain, limb));
    rings.forEach((sq, i) => stubRing(plain, limb, i + 1).forEach((v, k) => { const h = on.closest(sq[k * 3], sq[k * 3 + 1], sq[k * 3 + 2], 0.03); natural.set(h ? [h.x, h.y, h.z] : sq.subarray(k * 3, k * 3 + 3), v * 3); }));
  }
}
const { anchors, soft, creases: limbCreases = [] } = process.env.OWN_BANDS === '0' ? first : trunkAnchors(plain, skin, J, creaseSkin, { natural, square: OWN_RING1_SQUARE.limbs }, handSkin, toeSkin);
const laidPlain = layOnHer(plain, anchors, skin, {}, soft, stubChains(plain));

// ---- her navel and nipples, patches of their own set into the trunk (`patches.ts`)
const middles = findMiddles(herLaid, laidN);
const nearest = (p: readonly number[]) => { let b = -1, d = Infinity; for (let v = 0; v < plain.count; v++) { if (plain.part[v] !== OWN_PART.trunk) continue; const e = (laidPlain.pos[v * 3] - p[0]) ** 2 + (laidPlain.pos[v * 3 + 1] - p[1]) ** 2 + (laidPlain.pos[v * 3 + 2] - p[2]) ** 2; if (e < d) { d = e; b = v; } } return { ring: plain.ring[b], col: plain.col[b] }; };
const patchAt: PatchAt[] = [
  { part: OWN_PATCH.navel, ...nearest(middles.navel) }, { part: OWN_PATCH.nippleL, ...nearest(middles.nippleL) }, { part: OWN_PATCH.nippleR, ...nearest(middles.nippleR) },
];
const patched = insertPatches({ ...plain, quads: laidPlain.quads }, patchAt);
const welded = weldedEdges(herLaid, body.index);
// each breast's loop held on her breast's own outline, and the trunk laid again about them (`patches.ts` `outlineAnchors`)
const laid0 = layOnHer(plain, outlineAnchors(patched, anchors, laidPlain, skin, middles, welded), skin, {}, soft, stubChains(plain));
console.log(`laid again about her breasts' outlines (${((Date.now() - t0) / 1000).toFixed(1)} s)`);
// ---- her legs' and arms' creases: islands of rings a millimetre apart (`bands.ts`)
const bandSpecs = limbCreases.flatMap((c) => bandRuns(c));
const banded = insertBands(patched, bandSpecs);
const n0 = banded.count, pos0 = new Float64Array(n0 * 3), tri0 = new Int32Array(n0).fill(-1), bary0 = new Float64Array(n0 * 3), flat0 = new Float64Array(n0 * 3);
const band0 = new Float32Array(n0 * 3).fill(NaN);
// her navel's in and out: the room's navel piece's two shapes read at each of the patch's points (`patches.ts` `navelMove`)
const navelData = parseZeroRefine(new Uint8Array(readFileSync(`public/${ZERO_REFINE_PATH}`)).buffer).navel, UNITS = 1.11142;
const navelOut0 = new Float64Array(n0), navelBowl0 = new Float64Array(n0), navelNormal: number[] = [0, 0, 1];
pos0.set(laid0.pos); tri0.set(laid0.tri); bary0.set(laid0.bary); flat0.set(laid0.pos);
{
  const laidSurface = { pos: herLaid, index: body.index, normal: laidN }, laidGrid = new SurfaceGrid(herLaid, body.index);
  for (const c of limbCreases) {
    // each loop point and its stub's first ring: where her crease is between them (`ac`, by length across)
    const shifts = loopShifts(c, bandSpecs, laidSurface, laidGrid), loop = plain.loops[c.limb], r1 = stubRing(plain, c.limb);
    for (let k = 0; k < loop.length; k++) {
      const ac = shifts[k] / (shifts[k] + c.reach[k]);
      band0.set([k, 0, ac], loop[k] * 3); band0.set([k, 1, ac], r1[k] * 3);
    }
  }
  for (const b of banded.bands) {
    const c = limbCreases.find((x) => x.limb === b.spec.limb)!, o = layBand(b, c, laidSurface, laidGrid, (v) => [laid0.pos[v * 3], laid0.pos[v * 3 + 1], laid0.pos[v * 3 + 2]], plain);
    b.points.forEach((v, i) => {
      pos0.set(o.pos.subarray(i * 3, i * 3 + 3), v * 3); flat0.set(o.pos.subarray(i * 3, i * 3 + 3), v * 3); tri0[v] = o.tri[i]; bary0.set(o.bary.subarray(i * 3, i * 3 + 3), v * 3);
      band0.set([o.u[i], o.a[i], o.ac[i]], v * 3);
    });
    console.log(`${b.spec.limb} island: loop edges ${b.spec.j0}..${b.spec.j0 + b.spec.n - 1} (${b.spec.n}), ${b.points.length} points (${((Date.now() - t0) / 1000).toFixed(1)} s)`);
  }
  // where her trunk's chart is as the trunk lay before the islands (`bands.ts` `naturalChart`), for a garment's edge set by
  // the trunk's rings to stay where it was on her: each island point on her trunk's side of her crease (and her crease's
  // line), each loop point moved, and her trunk's points about them (all of it within 3 cm of a moved loop point, none past 6)
  const NEAR = [0.03, 0.06], moved: number[] = [], ask: number[] = [], share: number[] = [];
  for (const c of limbCreases) for (const v of plain.loops[c.limb]) if (band0[v * 3 + 2] > 0) moved.push(v);
  if (moved.length) {
    for (let v = 0; v < n0; v++) {
      const a = band0[v * 3 + 1], ac = band0[v * 3 + 2];
      if (v >= plain.count) { if (a <= ac + 1e-4) { ask.push(v); share.push(1); } continue; }
      if (banded.part[v] !== OWN_PART.trunk) continue;
      if (ac > 0 && moved.includes(v)) { ask.push(v); share.push(1); continue; }
      let d = Infinity;
      for (const m of moved) d = Math.min(d, Math.hypot(pos0[v * 3] - pos0[m * 3], pos0[v * 3 + 1] - pos0[m * 3 + 1], pos0[v * 3 + 2] - pos0[m * 3 + 2]));
      if (d < NEAR[1]) { const x = Math.min(1, Math.max(0, (NEAR[1] - d) / (NEAR[1] - NEAR[0]))); ask.push(v); share.push(x * x * (3 - 2 * x)); }
    }
    const q = new Float64Array(ask.length * 3); ask.forEach((v, i) => q.set(pos0.subarray(v * 3, v * 3 + 3), i * 3));
    const nat = naturalChart(plain, natural, q), N = plain.plan.columns;
    ask.forEach((v, i) => {
      const w = share[i];
      if (w >= 1 || v >= plain.count) { banded.chart[v * 2] = nat[i * 2]; banded.chart[v * 2 + 1] = nat[i * 2 + 1]; return; }
      let c = nat[i * 2]; const c0 = banded.col[v]; while (c - c0 > N / 2) c -= N; while (c0 - c > N / 2) c += N;
      banded.chart[v * 2] = (((c0 + w * (c - c0)) % N) + N) % N; banded.chart[v * 2 + 1] = banded.ring[v] + w * (nat[i * 2 + 1] - banded.ring[v]);
    });
    console.log(`her trunk's chart as it lay before the islands: ${ask.length} points (${moved.length} loop points moved)`);
  }
}
const creases: Record<string, unknown> = {};
for (const patch of patched.patches) {
  const L = patch.loop.length, lp = new Float64Array(L * 3), lt = new Int32Array(L), lb = new Float64Array(L * 3);
  for (let j = 0; j < L; j++) { const v = patch.loop[j]; lp.set(laid0.pos.subarray(v * 3, v * 3 + 3), j * 3); lt[j] = laid0.tri[v]; lb.set(laid0.bary.subarray(v * 3, v * 3 + 3), j * 3); }
  const middle = middles[patch.kind === 'navel' ? 'navel' : patch.part === OWN_PATCH.nippleL ? 'nippleL' : 'nippleR'];
  const p = layPatch(patch, { pos: lp, tri: lt, bary: lb }, skin, middle as never, welded, blockGrid(plain, patch, laid0));
  // its shape under cloth: each point taken to the bowl her skin makes about it (`underCloth`)
  const under = underCloth(p.pos, middle as never, { pos: herLaid, normal: laidN }, PATCHES[patch.kind].bridge);
  patch.points.forEach((v, i) => {
    pos0.set(p.pos.subarray(i * 3, i * 3 + 3), v * 3); tri0[v] = p.tri[i]; bary0.set(p.bary.subarray(i * 3, i * 3 + 3), v * 3);
    flat0.set(under.subarray(i * 3, i * 3 + 3), v * 3);
  });
  // (into the islands' template, which took its copy of the chart before the patches' were read: the patches' points are the same there)
  const ch = p.chart; patch.points.forEach((v, i) => { banded.chart[v * 2] = ch[i * 2]; banded.chart[v * 2 + 1] = ch[i * 2 + 1]; });
  if (patch.kind === 'navel') {
    // (her body file's geometry units: her rest metres times 1.11142, as the piece's grid is)
    patch.points.forEach((v, i) => {
      const u = p.uv[i * 2] * UNITS, w = p.uv[i * 2 + 1] * UNITS;
      navelOut0[v] = navelHeight(navelData, 0, u, w) / UNITS; navelBowl0[v] = navelHeight(navelData, 1, u, w) / UNITS;
    });
    navelNormal.splice(0, 3, ...p.normal);
  }
  // her crease as found under a breast (`PatchCrease`): written for the pictures and the tests to read
  if (p.crease) {
    const cr = p.crease, on = cr.weight.reduce((a, w) => a + (w > 0.5 ? 1 : 0), 0);
    creases[OWN_PATCH_NAMES[patch.part]] = { ways: Array.from(cr.ways), at: Array.from(cr.at, (x) => +x.toFixed(5)), weight: Array.from(cr.weight, (x) => +x.toFixed(3)), bend: Array.from(cr.bend, (x) => +x.toFixed(1)) };
    console.log(`  her crease: followed (weight over a half) along ${on} of ${cr.ways.length} ways, ${(Math.min(...cr.at) * 1000).toFixed(0)} to ${(Math.max(...cr.at) * 1000).toFixed(0)} mm out`);
  }
  console.log(`${patch.kind} ${patch.part}: at ring ${patch.ring}, column ${patch.col}; ${patch.points.length} points (${((Date.now() - t0) / 1000).toFixed(1)} s)`);
}

// ---- her opening, a part of its own in the gusset: rings closing on a split along her cleft (`patches.ts` `insertOpening`)
const cleft = herCleft(herLaid, body.index);
/** her opening's points, each with its place in the chart of her skin about her split (across it, along it from her front) */
const splitAlong = new Map<number, [number, number]>();
/** its loop's points (the gusset's), each with its place in that chart */
const loopAlong = new Map<number, [number, number]>();
const W = plain.plan.bridgeWidth;
// the split's ends in the gusset's chart: where each lies along the gusset's middle column as the trunk laid it (its row)
const ends = cleftRows(plain, laid0.pos, cleft);
let template = insertOpening(banded);
let n = template.count, pos = new Float64Array(n * 3), tri = new Int32Array(n).fill(-1), bary = new Float64Array(n * 3), flat = new Float64Array(n * 3);
let navelOut = new Float64Array(n), navelBowl = new Float64Array(n), bandArr = new Float32Array(n * 3).fill(NaN);
for (let v = 0; v < n; v++) {
  const o = template.from[v]; if (o < 0) continue;
  navelOut[v] = navelOut0[o] ?? 0; navelBowl[v] = navelBowl0[o] ?? 0;
  pos.set(pos0.subarray(o * 3, o * 3 + 3), v * 3); tri[v] = tri0[o]; bary.set(bary0.subarray(o * 3, o * 3 + 3), v * 3); flat.set(flat0.subarray(o * 3, o * 3 + 3), v * 3);
  template.chart[v * 2] = banded.chart[o * 2]; template.chart[v * 2 + 1] = banded.chart[o * 2 + 1];
  bandArr.set(band0.subarray(o * 3, o * 3 + 3), v * 3);
}
(template as { band?: Float32Array }).band = bandArr;
{
  const op = template.opening, L = op.loop.length, lt = new Int32Array(L), lb = new Float64Array(L * 3);
  for (let j = 0; j < L; j++) { const v = op.loop[j]; lt[j] = tri[v]; lb.set(bary.subarray(v * 3, v * 3 + 3), j * 3); }
  const o = layOpening(op, { tri: lt, bary: lb }, skin, her0, cleft, ends, W, welded);
  op.points.forEach((v, i) => splitAlong.set(v, [o.chart[i * 2], o.chart[i * 2 + 1]]));
  Array.from(op.loop).forEach((v, j) => loopAlong.set(v, [o.loopChart[j * 2], o.loopChart[j * 2 + 1]]));
  op.points.forEach((v, i) => {
    pos.set(o.pos.subarray(i * 3, i * 3 + 3), v * 3); flat.set(o.flat.subarray(i * 3, i * 3 + 3), v * 3); tri[v] = o.tri[i]; bary.set(o.bary.subarray(i * 3, i * 3 + 3), v * 3);
    template.gusset[v * 2] = o.gusset[i * 2]; template.gusset[v * 2 + 1] = o.gusset[i * 2 + 1];
  });
  console.log(`opening: gusset rows ${OPENING.rows.join('..')}, her cleft from row ${ends[0].toFixed(2)} to ${ends[1].toFixed(2)}, ${cleft.length} samples; ${op.points.length} points (${((Date.now() - t0) / 1000).toFixed(1)} s)`);
}
// ---- HER BODY CUT AS FINE AS HER OWN SKIN (`bodyFine.ts`, unless OWN_BODY_FINE=0): her trunk's, limbs', gusset's and neck's quads
// cut into grids, their fine points after every point laid so far and laid on her between them
let fineInfo: ReturnType<typeof refineBody> | null = null;
// (her opening's chart, its loop's too, carried to the points the body cut makes in its quads: its corners' mixed)
let openingChart = new Float64Array(n * 2).fill(NaN);
for (const [v, [x, y]] of [...splitAlong, ...loopAlong]) { openingChart[v * 2] = x; openingChart[v * 2 + 1] = y; }
if (process.env.OWN_BODY_FINE !== '0') {
  const r = refineBody(template, BODY_FINE), n0 = n, n1 = r.template.count;
  const laidF = layBodyFine(r, pos, { pos: herLaid, index: body.index, normal: laidN }, new SurfaceGrid(herLaid, body.index));
  const grow = <A extends Float32Array | Float64Array | Int32Array>(a: A, size: number, make: (k: number) => A): A => { const out = make(n1 * size); out.set(a); return out; };
  const pos1 = laidF.pos, tri1 = grow(tri, 1, (k) => new Int32Array(k).fill(-1)), bary1 = grow(bary, 3, (k) => new Float64Array(k)), flat1 = grow(flat, 3, (k) => new Float64Array(k));
  for (let v = n0; v < n1; v++) { tri1[v] = laidF.tri[v]; bary1.set(laidF.bary.subarray(v * 3, v * 3 + 3), v * 3); }
  // (its shape under cloth: where it lies, as far off it as its corners' are)
  const off = new Float64Array(n1 * 3); for (let i = 0; i < n0 * 3; i++) off[i] = flat[i] - pos[i];
  fineMix(r, off, 3); for (let i = n0 * 3; i < n1 * 3; i++) flat1[i] = pos1[i] + off[i];
  // (its charts, its island's place, its navel's numbers: its corners' mixed)
  const N = template.plan.columns, chart1 = grow(template.chart, 2, (k) => new Float32Array(k).fill(NaN)), gusset1 = grow(template.gusset, 2, (k) => new Float32Array(k).fill(NaN));
  fineMix(r, chart1, 2, (k) => (k === 0 ? N : 0)); fineMix(r, gusset1, 2);
  const band1 = grow(bandArr, 3, (k) => new Float32Array(k).fill(NaN)); fineMix(r, band1, 3);
  openingChart = grow(openingChart, 2, (k) => new Float64Array(k).fill(NaN)); fineMix(r, openingChart, 2);
  const nOut1 = grow(navelOut, 1, (k) => new Float64Array(k)), nBowl1 = grow(navelBowl, 1, (k) => new Float64Array(k)); fineMix(r, nOut1, 1); fineMix(r, nBowl1, 1);
  template = { ...r.template, chart: chart1, gusset: gusset1 } as typeof template;
  n = n1; pos = pos1; tri = tri1; bary = bary1; flat = flat1; bandArr = band1; navelOut = nOut1; navelBowl = nBowl1;
  (template as { band?: Float32Array }).band = bandArr;
  fineInfo = r;
  const by = new Map<number, number>(); for (let v = n0; v < n1; v++) by.set(template.part[v], (by.get(template.part[v]) ?? 0) + 1);
  let missed = 0; for (let v = n0; v < n1; v++) if (tri[v] < 0) missed++;
  console.log(`her body cut finer: ${n1 - n0} points (${[...by].map(([p, c]) => `part ${p} ${c}`).join(', ')}), ${r.leftUncut} quads left uncut, ${missed} not on her; ${n1} in all (${((Date.now() - t0) / 1000).toFixed(1)} s)`);
}
// ---- the strip from her opening's outer rings to her thighs evened (`bodyFine.ts` `evenOpeningStrip`), before her lips are laid on
// it: each point moved, its shape under cloth with it and the triangle of hers under it found again
{
  // (her split's back tip: the furthest of its own points along it)
  const back = [...splitAlong].filter(([, [x]]) => x === 0).reduce((a, b) => (b[1][1] > a[1][1] ? b : a))[0];
  const was = Float64Array.from(pos), e = evenOpeningStrip(template, pos, {}, [pos[back * 3], pos[back * 3 + 1], pos[back * 3 + 2]]), g = new SurfaceGrid(herLaid, body.index);
  for (const v of e.moved) {
    for (let k = 0; k < 3; k++) flat[v * 3 + k] += pos[v * 3 + k] - was[v * 3 + k];
    const h = g.closest(pos[v * 3], pos[v * 3 + 1], pos[v * 3 + 2], 0.02); if (h) { tri[v] = h.tri; bary[v * 3] = h.u; bary[v * 3 + 1] = h.v; bary[v * 3 + 2] = h.w; }
  }
  console.log(`the strip from her opening to her thighs evened: ${e.moved.length} points, ${(e.most * 1000).toFixed(1)} mm at the most`);
  // and its folds untangled (`bodyFine.ts` `untangleStrip`)
  const was2 = Float64Array.from(pos), u = untangleStrip(template, pos);
  for (const v of u.moved) {
    for (let k = 0; k < 3; k++) flat[v * 3 + k] += pos[v * 3 + k] - was2[v * 3 + k];
    const h = g.closest(pos[v * 3], pos[v * 3 + 1], pos[v * 3 + 2], 0.02); if (h) { tri[v] = h.tri; bary[v * 3] = h.u; bary[v * 3 + 1] = h.v; bary[v * 3 + 2] = h.w; }
  }
  console.log(`  its folds untangled: ${u.folds[0]} -> ${u.folds[1]} in ${u.rounds} rounds, ${u.moved.length} points, ${(u.most * 1000).toFixed(1)} mm at the most`);
}
const laid = { pos, tri, bary, quads: template.quads, off: new Float64Array(n) };
// her outer lips by the room's own rule (`lips.ts` `lipsByRule`), along her bridged skin's facing where each point lies on her, the
// two never passing through one another (her split given: `keepApart`); and
// how far they are from the room's area as it draws her bare (`lipsOn`, `scripts/probe-vulva-lips.mjs` measures it)
const lipsRule = (() => {
  // (her split's length: the furthest of its own points along it, which lie on it)
  const length = Math.max(...[...splitAlong.values()].filter(([x]) => x === 0).map(([, y]) => y));
  // (EVERY POINT OF HER OPENING A SEED, by its place in the chart: the points the body cut makes in its outer rings, its corners'
  // places mixed, and its loop's own. Left to take theirs over our quads from its coarse points, a point the body cut made took
  // the nearest coarse point's distance and the path to it: behind her split's back tip, where her opening's outer rings are
  // pressed into a few millimetres, her lips there stood in pleats a ring at a time -- the crumple there, MEASURED 2026-12-23:
  // gone with her lips left off. Its side: none on her middle line (a ring's point straight behind or ahead of a tip lies at a
  // hair's breadth either side of it, and its lip was kept apart one way or the other at random: a seam down the middle there))
  const seeds: { v: number; q: number; d: number; y: number; side: number }[] = [];
  for (let v = 0; v < n; v++) { const x = openingChart[v * 2], y = openingChart[v * 2 + 1]; if (!Number.isFinite(x) || !Number.isFinite(y)) continue; seeds.push({ v, ...lipSeed(x, y, length), y, side: Math.abs(x) < 1e-6 ? 0 : Math.sign(x) }); }
  // (her split itself, from its front tip back, a point for each place along it: its two sides lie at one place)
  const onSplit = [...splitAlong].filter(([, [x]]) => x === 0).sort((a, b) => a[1][1] - b[1][1]), split: [number, number][] = [];
  for (const [v, [, y]] of onSplit) if (!split.length || y - split[split.length - 1][1] > 1e-6) split.push([v, y]);
  const normal = new Float64Array(n * 3);
  for (let v = 0; v < n; v++) {
    const t = tri[v]; if (t < 0) continue;
    let x = 0, y = 0, z = 0; for (let k = 0; k < 3; k++) { const w = bary[v * 3 + k], c = body.index[t * 3 + k] * 3; x += w * laidN[c]; y += w * laidN[c + 1]; z += w * laidN[c + 2]; }
    const l = Math.hypot(x, y, z) || 1; normal[v * 3] = x / l; normal[v * 3 + 1] = y / l; normal[v * 3 + 2] = z / l;
  }
  return lipsByRule(laid.pos, template.quads, seeds, normal, { pos: split.flatMap(([v]) => [laid.pos[v * 3], laid.pos[v * 3 + 1], laid.pos[v * 3 + 2]]), y: split.map(([, y]) => y) });
})();
// the crease between her lips' outer sides and her thighs filled from its bottom (`lips.ts` `fillLipCrease`), added to her lips
const lipsAt = (() => {
  const lifted = Float64Array.from(laid.pos); lipsRule.index.forEach((v, i) => { for (let k = 0; k < 3; k++) lifted[v * 3 + k] += lipsRule.move[i * 3 + k]; });
  const onSplit = [...splitAlong].filter(([, [x]]) => x === 0);
  const front = onSplit.reduce((a, b) => (b[1][1] < a[1][1] ? b : a))[0], back = onSplit.reduce((a, b) => (b[1][1] > a[1][1] ? b : a))[0];
  const f = fillLipCrease(template, laid.pos, templateTriangles({ ...template, quads: laid.quads }, lifted), lipsRule, { front, back });
  console.log(`the crease between her lips and her thighs filled: ${f.filled} points, ${(f.most * 1000).toFixed(1)} mm at the most`);
  // and the strip's folds with her lips on untangled (`bodyFine.ts` `untangleStrip`), added to her lips
  const moves = new Map<number, [number, number, number]>(), shaped = Float64Array.from(laid.pos);
  f.index.forEach((v, i) => { moves.set(v, [f.move[i * 3], f.move[i * 3 + 1], f.move[i * 3 + 2]]); for (let k = 0; k < 3; k++) shaped[v * 3 + k] += f.move[i * 3 + k]; });
  const before = Float64Array.from(shaped), u = untangleStrip(template, shaped);
  for (const v of u.moved) { const m = moves.get(v) ?? [0, 0, 0]; moves.set(v, [m[0] + shaped[v * 3] - before[v * 3], m[1] + shaped[v * 3 + 1] - before[v * 3 + 1], m[2] + shaped[v * 3 + 2] - before[v * 3 + 2]]); }
  console.log(`  the strip's folds with her lips on untangled: ${u.folds[0]} -> ${u.folds[1]} in ${u.rounds} rounds, ${u.moved.length} points, ${(u.most * 1000).toFixed(1)} mm at the most`);
  const index = Uint32Array.from([...moves.keys()].sort((a, b) => a - b)), move = new Float32Array(index.length * 3);
  index.forEach((v, i) => { const m = moves.get(v)!; move[i * 3] = m[0]; move[i * 3 + 1] = m[1]; move[i * 3 + 2] = m[2]; });
  let most = 0; for (let i = 0; i < index.length; i++) most = Math.max(most, Math.hypot(move[i * 3], move[i * 3 + 1], move[i * 3 + 2]));
  return { index, move, most };
})();
{
  const by = new Map<number, [number, number]>();
  lipsAt.index.forEach((v, i) => { const p = template.part[v], m = Math.hypot(lipsAt.move[i * 3], lipsAt.move[i * 3 + 1], lipsAt.move[i * 3 + 2]), b = by.get(p) ?? [0, 0]; by.set(p, [b[0] + 1, Math.max(b[1], m)]); });
  console.log(`her lips: ${lipsAt.index.length} points, ${(lipsAt.most * 1000).toFixed(1)} mm at the most; ${[...by].map(([p, [c, m]]) => `part ${p} ${c} (${(m * 1000).toFixed(1)} mm)`).join(', ')}`);
  const lipsBin = readFileSync('scripts/data/sarah-v2-vulva-lips.bin'), room = lipsOn(readLips(new Uint8Array(lipsBin.buffer, lipsBin.byteOffset, lipsBin.byteLength)), laid.pos);
  const roomAt = new Map<number, number>(); room.index.forEach((v, i) => roomAt.set(v, Math.hypot(room.move[i * 3], room.move[i * 3 + 1], room.move[i * 3 + 2])));
  const off: number[] = []; lipsAt.index.forEach((v, i) => { if (roomAt.has(v)) off.push(Math.abs(Math.hypot(lipsAt.move[i * 3], lipsAt.move[i * 3 + 1], lipsAt.move[i * 3 + 2]) - roomAt.get(v)!)); });
  off.sort((a, b) => a - b);
  console.log(`  against the room's area as it draws her (its lips' height at ${off.length} of our points): p50 ${(off[Math.floor(off.length / 2)] * 1000).toFixed(1)} mm, p90 ${(off[Math.floor(off.length * 0.9)] * 1000).toFixed(1)}`);
}
const tris = templateTriangles({ ...template, quads: laid.quads }, laid.pos);
// (her mouth's pocket, `HeadPlan.mouth`, lies inside her, behind her lips: not counted)
let far = 0, most = 0; for (let v = 0; v < plain.count; v++) { if (plain.part[v] === OWN_PART.mouth || plain.part[v] === OWN_PART.teethUpper || plain.part[v] === OWN_PART.teethLower || plain.part[v] === OWN_PART.tongue) continue; most = Math.max(most, laid0.off[v]); if (laid0.off[v] > 0.002) { far++; if (process.env.OWN_DEBUG) console.log("  off", plain.part[v], plain.ring[v], plain.col[v], (laid0.off[v] * 1000).toFixed(1), [...laid0.pos.subarray(v * 3, v * 3 + 3)].map((x) => x.toFixed(3)).join(",")); } }
console.log(`laid: off her more than 2 mm ${far}, at most ${(most * 1000).toFixed(1)} mm (${((Date.now() - t0) / 1000).toFixed(1)} s)`);

// edge lengths
const lens: number[] = [];
for (let q = 0; q < laid.quads.length; q += 4) for (let k = 0; k < 4; k++) { const a = laid.quads[q + k], b = laid.quads[q + ((k + 1) % 4)]; lens.push(Math.hypot(laid.pos[a * 3] - laid.pos[b * 3], laid.pos[a * 3 + 1] - laid.pos[b * 3 + 1], laid.pos[a * 3 + 2] - laid.pos[b * 3 + 2])); }
lens.sort((a, b) => a - b);
const q = (p: number) => (lens[Math.floor(p * (lens.length - 1))] * 100).toFixed(2);
console.log(`edges cm: p1 ${q(0.01)} p50 ${q(0.5)} p99 ${q(0.99)} max ${q(1)}`);

writeFileSync(`${OUT}/own-trunk.json`, JSON.stringify({
  plan: fineInfo ? { ...template.plan, bodyFine: BODY_FINE } : template.plan,
  // (her body cut finer: where each fine point lies in its coarse quad, as cut here -- the stage reads them, as its own cut of
  // the coarse quads unturned would number the fine points of a part laid the other way, turned over, another way)
  ...(fineInfo ? { fine: { coarseCount: fineInfo.coarseCount, a: Array.from(fineInfo.a), b: Array.from(fineInfo.b), c: Array.from(fineInfo.c), d: Array.from(fineInfo.d), u: Array.from(fineInfo.u, (x) => +x.toFixed(6)), v: Array.from(fineInfo.v, (x) => +x.toFixed(6)) } } : {}), patches: patchAt, bands: bandSpecs, band: Array.from(bandArr, (x) => (Number.isFinite(x) ? +x.toFixed(5) : null)), opening: { rows: OPENING.rows, chart: [...splitAlong].flatMap(([v, [x, y]]) => [v, +x.toFixed(6), +y.toFixed(6)]), loop: [...loopAlong].flatMap(([v, [x, y]]) => [v, +x.toFixed(6), +y.toFixed(6)]) }, creases, lips: { index: Array.from(lipsAt.index), move: Array.from(lipsAt.move, (x) => +x.toFixed(5)) },
  navel: { normal: navelNormal.map((x) => +x.toFixed(5)), out: Array.from(navelOut, (x) => +x.toFixed(5)), bowl: Array.from(navelBowl, (x) => +x.toFixed(5)) }, gusset: Array.from(template.gusset, (x) => (Number.isFinite(x) ? +x.toFixed(4) : null)), chart: Array.from(template.chart, (x) => (Number.isFinite(x) ? +x.toFixed(4) : null)), flat: Array.from(flat, (x) => +x.toFixed(5)), count: template.count, pos: Array.from(laid.pos, (x) => +x.toFixed(5)), quads: Array.from(laid.quads),
  part: Array.from(template.part), ring: Array.from(template.ring), col: Array.from(template.col), tri: Array.from(laid.tri), bary: Array.from(laid.bary, (x) => +x.toFixed(5)),
  loops: Object.fromEntries(Object.entries(template.loops).map(([k, v]) => [k, Array.from(v as Uint32Array)])),
}));

// ---- pictures: her beside our trunk over her
const ownPos = Float32Array.from(laid.pos), ownN = vertexNormals(ownPos, tris);
const COLOUR: Record<number, [number, number, number]> = { 11: [0.95, 0.85, 0.3], 12: [0.95, 0.85, 0.3], 13: [0.75, 0.95, 0.4], 14: [0.75, 0.95, 0.4], 10: [0.95, 0.5, 0.35], [OWN_PATCH.navel]: [0.95, 0.5, 0.35], [OWN_PATCH.nippleL]: [0.95, 0.5, 0.35], [OWN_PATCH.nippleR]: [0.95, 0.5, 0.35], [OWN_PART.trunk]: [0.55, 0.72, 0.9], [OWN_PART.armL]: [0.6, 0.85, 0.6], [OWN_PART.armR]: [0.6, 0.85, 0.6], [OWN_PART.legL]: [0.9, 0.75, 0.5], [OWN_PART.legR]: [0.9, 0.75, 0.5], [OWN_PART.crotch]: [0.85, 0.55, 0.75], [OWN_PART.neck]: [0.75, 0.68, 0.9], [OWN_PART.head]: [0.82, 0.76, 0.94], [OWN_PART.eyeL]: [0.95, 0.85, 0.6], [OWN_PART.eyeR]: [0.95, 0.85, 0.6], [OWN_PART.nose]: [0.95, 0.7, 0.62], [OWN_PART.lips]: [0.95, 0.62, 0.7], [OWN_PART.earL]: [0.92, 0.8, 0.62], [OWN_PART.earR]: [0.92, 0.8, 0.62], [OWN_PART.nostrilL]: [0.95, 0.7, 0.62], [OWN_PART.nostrilR]: [0.95, 0.7, 0.62] };
// each triangle: which of its edges is a quad's diagonal (the edge opposite this corner)
const diag = new Int8Array(tris.length / 3);
for (let t = 0; t < tris.length / 3; t += 2) {
  // the two triangles of a quad share its diagonal: the corner of each not on the other is opposite it
  const A = [tris[t * 3], tris[t * 3 + 1], tris[t * 3 + 2]], B = [tris[t * 3 + 3], tris[t * 3 + 4], tris[t * 3 + 5]];
  diag[t] = A.findIndex((v) => !B.includes(v)); diag[t + 1] = B.findIndex((v) => !A.includes(v));
}
const ownMesh = {
  pos: ownPos, index: tris, nrm: ownN,
  shade: (f: { tri: number; b0: number; b1: number; b2: number; light: number; i0: number; i1: number; i2: number }) => {
    const b = [f.b0, f.b1, f.b2], d = diag[f.tri];
    const line = b.some((x, k) => k !== d && x < 0.045);
    const p = template.part[[f.i0, f.i1, f.i2][b.indexOf(Math.max(...b))]], c = COLOUR[p] ?? [0.8, 0.8, 0.8];
    const s = line ? 0.45 : 1;
    return [c[0] * f.light * s, c[1] * f.light * s, c[2] * f.light * s];
  },
};
// her, less what our trunk covers: her points within 1 cm of our skin are left out
const herMesh = skinMesh({ ...body, rest: her0, normal: herN });
const covered = new Uint8Array(body.rest.length / 3);
{
  const { SurfaceGrid } = await import('../../src/sarahlab/gameSkin/surfaceGrid');
  const g = new SurfaceGrid(ownPos, tris);
  for (let v = 0; v < covered.length; v++) { const h = g.closest(her0[v * 3], her0[v * 3 + 1], her0[v * 3 + 2], 0.012); if (h) covered[v] = 1; }
}
const herLess: number[] = [];
for (let t = 0; t < body.index.length; t += 3) { const a = body.index[t], b = body.index[t + 1], c = body.index[t + 2]; if (covered[a] && covered[b] && covered[c]) continue; herLess.push(a, b, c); }
const herRest = { ...herMesh, index: Uint32Array.from(herLess) };
const view = (yaw: number, meshes: object[]) => draw({ width: SIZE, height: Math.round(SIZE * 1.25), yaw, pitch: 5, centre: [0, 1.08, 0], span: 0.78, meshes: meshes as never });
const rows = [[0, 90, 180].map((y) => view(y, [herMesh])), [0, 90, 180].map((y) => view(y, [herRest, ownMesh]))].map((r) => beside(r));
await savePng(`${OUT}/own-trunk-rest.png`, stacked(rows));
const close = (yaw: number, pitch: number, centre: [number, number, number], span: number) => draw({ width: SIZE, height: SIZE, yaw, pitch, centre, span, meshes: [herRest, ownMesh] as never });
await savePng(`${OUT}/own-trunk-close.png`, stacked([
  beside([close(0, 5, [0, 0.86, 0], 0.4), close(0, -70, [0, 0.8, -0.04], 0.32), close(180, 0, [0, 0.92, -0.1], 0.42)]),
  beside([close(40, 5, [0.13, 1.3, -0.06], 0.3), close(90, 5, [0.15, 1.3, -0.08], 0.3), close(150, 5, [0.13, 1.3, -0.08], 0.3)]),
  beside([close(15, 20, [0, 1.4, -0.08], 0.3), close(90, 0, [0.12, 0.85, -0.05], 0.4), close(0, 30, [0, 1.25, 0], 0.4)]),
]));
console.log(`-> ${OUT}/own-trunk-rest.png, own-trunk-close.png (${((Date.now() - t0) / 1000).toFixed(1)} s)`);
