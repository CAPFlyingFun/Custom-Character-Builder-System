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
import { trunkTemplate as plainTrunk, templateTriangles, stubChains, OWN_PART } from '../../src/sarahlab/ownSkin/template';
import { OWN_PATCH, OWN_PATCH_NAMES, PATCHES, cleftRows, findMiddles, herCleft, insertOpening, insertPatches, layOpening, layPatch, blockGrid, outlineAnchors, underCloth, weldedEdges, OPENING, type PatchAt } from '../../src/sarahlab/ownSkin/patches';
import { trunkAnchors, type HerJoints } from '../../src/sarahlab/ownSkin/anchors';
import { bridgedNear, layOnHer } from '../../src/sarahlab/ownSkin/fit';
import { navelHeight } from '../../src/sarahlab/navelPiece';
import { parseZeroRefine, ZERO_REFINE_PATH } from '../../src/sarahlab/zeroRefine';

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
const J = Object.fromEntries((['hipL', 'hipR', 'kneeL', 'kneeR', 'ankleL', 'ankleR', 'shoulderL', 'shoulderR', 'elbowL', 'elbowR', 'wristL', 'wristR'] as const).map((k) => [k, body.joint(({ hipL: 'Bone_014', hipR: 'Bone_009', kneeL: 'Bone_013', kneeR: 'Bone_008', ankleL: 'Bone_012', ankleR: 'Bone_007', shoulderL: 'Bone_026', shoulderR: 'Bone_021', elbowL: 'Bone_025', elbowR: 'Bone_020', wristL: 'Bone_024', wristR: 'Bone_019' })[k])])) as unknown as HerJoints;

const plain = plainTrunk();
const skin = { pos: herLaid, index: body.index, normal: laidN, limb: body.limb };
// her leg loops and armscyes onto her creases, read on her skin as it is (`anchors.ts` `OWN_ON_CREASE`)
const { anchors, soft, missed } = trunkAnchors(plain, skin, J, { pos: her0, index: body.index, normal: herN });
console.log(`template ${plain.count} points, ${plain.quads.length / 4} quads; anchors missed ${missed} (${((Date.now() - t0) / 1000).toFixed(1)} s)`);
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
const n0 = patched.count, pos0 = new Float64Array(n0 * 3), tri0 = new Int32Array(n0).fill(-1), bary0 = new Float64Array(n0 * 3), flat0 = new Float64Array(n0 * 3);
// her navel's in and out: the room's navel piece's two shapes read at each of the patch's points (`patches.ts` `navelMove`)
const navelData = parseZeroRefine(new Uint8Array(readFileSync(`public/${ZERO_REFINE_PATH}`)).buffer).navel, UNITS = 1.11142;
const navelOut0 = new Float64Array(n0), navelBowl0 = new Float64Array(n0), navelNormal: number[] = [0, 0, 1];
pos0.set(laid0.pos); tri0.set(laid0.tri); bary0.set(laid0.bary); flat0.set(laid0.pos);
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
  const ch = p.chart; patch.points.forEach((v, i) => { patched.chart[v * 2] = ch[i * 2]; patched.chart[v * 2 + 1] = ch[i * 2 + 1]; });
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
const W = plain.plan.bridgeWidth;
// the split's ends in the gusset's chart: where each lies along the gusset's middle column as the trunk laid it (its row)
const ends = cleftRows(plain, laid0.pos, cleft);
const template = insertOpening(patched);
const n = template.count, pos = new Float64Array(n * 3), tri = new Int32Array(n).fill(-1), bary = new Float64Array(n * 3), flat = new Float64Array(n * 3);
const navelOut = new Float64Array(n), navelBowl = new Float64Array(n);
for (let v = 0; v < n; v++) {
  const o = template.from[v]; if (o < 0) continue;
  navelOut[v] = navelOut0[o]; navelBowl[v] = navelBowl0[o];
  pos.set(pos0.subarray(o * 3, o * 3 + 3), v * 3); tri[v] = tri0[o]; bary.set(bary0.subarray(o * 3, o * 3 + 3), v * 3); flat.set(flat0.subarray(o * 3, o * 3 + 3), v * 3);
  template.chart[v * 2] = patched.chart[o * 2]; template.chart[v * 2 + 1] = patched.chart[o * 2 + 1];
}
{
  const op = template.opening, L = op.loop.length, lt = new Int32Array(L), lb = new Float64Array(L * 3);
  for (let j = 0; j < L; j++) { const v = op.loop[j]; lt[j] = tri[v]; lb.set(bary.subarray(v * 3, v * 3 + 3), j * 3); }
  const o = layOpening(op, { tri: lt, bary: lb }, skin, her0, cleft, ends, W, welded);
  op.points.forEach((v, i) => {
    pos.set(o.pos.subarray(i * 3, i * 3 + 3), v * 3); flat.set(o.flat.subarray(i * 3, i * 3 + 3), v * 3); tri[v] = o.tri[i]; bary.set(o.bary.subarray(i * 3, i * 3 + 3), v * 3);
    template.gusset[v * 2] = o.gusset[i * 2]; template.gusset[v * 2 + 1] = o.gusset[i * 2 + 1];
  });
  console.log(`opening: gusset rows ${OPENING.rows.join('..')}, her cleft from row ${ends[0].toFixed(2)} to ${ends[1].toFixed(2)}, ${cleft.length} samples; ${op.points.length} points (${((Date.now() - t0) / 1000).toFixed(1)} s)`);
}
const laid = { pos, tri, bary, quads: template.quads, off: new Float64Array(n) };
const tris = templateTriangles({ ...template, quads: laid.quads }, laid.pos);
let far = 0, most = 0; for (let v = 0; v < plain.count; v++) { most = Math.max(most, laid0.off[v]); if (laid0.off[v] > 0.002) { far++; if (process.env.OWN_DEBUG) console.log("  off", plain.part[v], plain.ring[v], plain.col[v], (laid0.off[v] * 1000).toFixed(1), [...laid0.pos.subarray(v * 3, v * 3 + 3)].map((x) => x.toFixed(3)).join(",")); } }
console.log(`laid: off her more than 2 mm ${far}, at most ${(most * 1000).toFixed(1)} mm (${((Date.now() - t0) / 1000).toFixed(1)} s)`);

// edge lengths
const lens: number[] = [];
for (let q = 0; q < laid.quads.length; q += 4) for (let k = 0; k < 4; k++) { const a = laid.quads[q + k], b = laid.quads[q + ((k + 1) % 4)]; lens.push(Math.hypot(laid.pos[a * 3] - laid.pos[b * 3], laid.pos[a * 3 + 1] - laid.pos[b * 3 + 1], laid.pos[a * 3 + 2] - laid.pos[b * 3 + 2])); }
lens.sort((a, b) => a - b);
const q = (p: number) => (lens[Math.floor(p * (lens.length - 1))] * 100).toFixed(2);
console.log(`edges cm: p1 ${q(0.01)} p50 ${q(0.5)} p99 ${q(0.99)} max ${q(1)}`);

writeFileSync(`${OUT}/own-trunk.json`, JSON.stringify({
  plan: template.plan, patches: patchAt, opening: { rows: OPENING.rows }, creases,
  navel: { normal: navelNormal.map((x) => +x.toFixed(5)), out: Array.from(navelOut, (x) => +x.toFixed(5)), bowl: Array.from(navelBowl, (x) => +x.toFixed(5)) }, gusset: Array.from(template.gusset, (x) => (Number.isFinite(x) ? +x.toFixed(4) : null)), chart: Array.from(template.chart, (x) => (Number.isFinite(x) ? +x.toFixed(4) : null)), flat: Array.from(flat, (x) => +x.toFixed(5)), count: template.count, pos: Array.from(laid.pos, (x) => +x.toFixed(5)), quads: Array.from(laid.quads),
  part: Array.from(template.part), ring: Array.from(template.ring), col: Array.from(template.col), tri: Array.from(laid.tri), bary: Array.from(laid.bary, (x) => +x.toFixed(5)),
  loops: Object.fromEntries(Object.entries(template.loops).map(([k, v]) => [k, Array.from(v as Uint32Array)])),
}));

// ---- pictures: her beside our trunk over her
const ownPos = Float32Array.from(laid.pos), ownN = vertexNormals(ownPos, tris);
const COLOUR: Record<number, [number, number, number]> = { 10: [0.95, 0.5, 0.35], [OWN_PATCH.navel]: [0.95, 0.5, 0.35], [OWN_PATCH.nippleL]: [0.95, 0.5, 0.35], [OWN_PATCH.nippleR]: [0.95, 0.5, 0.35], [OWN_PART.trunk]: [0.55, 0.72, 0.9], [OWN_PART.armL]: [0.6, 0.85, 0.6], [OWN_PART.armR]: [0.6, 0.85, 0.6], [OWN_PART.legL]: [0.9, 0.75, 0.5], [OWN_PART.legR]: [0.9, 0.75, 0.5], [OWN_PART.crotch]: [0.85, 0.55, 0.75] };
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
