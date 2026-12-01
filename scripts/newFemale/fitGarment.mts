/**
 * HER CLOTHES ON OUR BODY (Joshua, 2026-12-01, of the new female model: "use the work they did, but maybe trying to apply
 * the clothing and some of the methods to our model"; of the plan put to him -- her tee, leggings and sneakers first, then
 * her coat set -- "Yes, it sounds like a plan… that way it's not a waste"). One of her outfits, refitted to our female
 * base model and skinned to OUR skeleton, as a garment file the room wears on her:
 *
 *   npx tsx scripts/newFemale/fitGarment.mts [--set tee|coat] [--out public/models/garments/new-female-<set>.glb] [--report <dir>]
 *
 * Her body is not ours (MEASURED 2026-12-01, both 1.70 m to the top of the head: her bust 10 cm smaller round, her waist
 * 7, her hips 12, her calves 8; her joints within 2 cm of ours), so her clothes are MOVED, not just re-rigged:
 *
 * 1. HER POSE TO OURS: her arms and legs turned, bone by bone, so each limb's segment points where ours does at rest
 *    (her rest is an A-pose: her upper arms 25 degrees out where ours are 14), her upper body leant to ours (the line
 *    through her trunk's middle at her waist and under her arms, against ours), her hips' middle on ours.
 * 2. HOW FAR OUR SKIN IS FROM HERS: each point of her skin to the nearest of ours (an arm to an arm, a leg to its own leg
 *    or to the trunk, never across), the moves evened over her skin.
 * 3. HER GARMENT MOVED BY IT: each of its points by the move of her skin under it, then out of our skin where it is in it
 *    (to as far off as it lay off hers, held between `CLEAR`'s numbers), the push evened over the garment.
 * 4. OURS FROM THERE: each point's bones and weights the skin of ours under it has (evened over the garment), and our
 *    body's own morph targets carried from that skin (not her navel's: her navel is a piece of the room's own), so it
 *    follows her belly, her bust and the rest as her skin does; her CPU shape fields (`shape:*`, and what the room lays
 *    on her) it is given in the room from the skin under it (`GarmentShapeTransfer`).
 *
 * WHERE IT LIES: fitted on her skin as the room draws her at 0% (`scripts/data/sarah-v2-shaped-0.bin`: the probe's
 * `bodyPoints('shaped')`, bare, navel 0, not pregnant, no smoothing under paint), and written at her file's REST (her 100%
 * belly) as `rest = her file's rest under it + its place off her skin at 0%`: in the room, her morphs and fields laid on
 * it as on her skin bring it to where it was fitted at 0%, and with her at every other size.
 * Split into its pieces by her texture's islands (their colour in her picture, and their height). Its pictures are hers.
 */
import { readFileSync, statSync, mkdirSync, existsSync } from 'node:fs';
import path from 'node:path';
import { Document, NodeIO, type Node as GNode, type Primitive } from '@gltf-transform/core';
import { ALL_EXTENSIONS, EXTTextureWebP } from '@gltf-transform/extensions';
import { MeshoptDecoder } from 'meshoptimizer';
import sharp from 'sharp';
import { measureHuman } from '../../src/actor/humanSkeleton';

const option = (name: string, fallback = '') => { const i = process.argv.indexOf(`--${name}`); return i > 0 ? process.argv[i + 1] : fallback; };
const SET = option('set', 'tee') as 'tee' | 'coat';
const OUT = option('out', `public/models/garments/new-female-${SET}.glb`), REPORT = option('report', '');
const OURS = 'public/models/sarah-v2-body-slim.glb', HERS = 'public/models/new-female.glb', SHAPED_0 = 'scripts/data/sarah-v2-shaped-0.bin';
/** The same with her navel's piece left off (the probe's `navelPiece(false)`): what her fields and morphs alone make of her, which is all a garment is given. */
const SHAPED_0_NO_NAVEL = 'scripts/data/sarah-v2-shaped-0-nonavel.bin';
/** GAME TUNING: more room off her skin where her navel's piece lays it (metres): it is laid afresh at every size, and a garment is not given it. */
const NAVEL_MORE = 0.005;
/** The material her set's part wears in her file. */
const SET_MATERIAL = { tee: 'Dress2', coat: 'Dress1' } as const;
/** GAME TUNING: how far off our skin a garment point is held (metres): as far as it lay off hers, between these. */
export const CLEAR = Object.freeze({ least: 0.0025, most: 0.005, keep: 0.8 });
/**
 * GAME TUNING: rounds the moves of our skin from hers are evened over her skin; rounds a push is evened over the garment.
 * Its WEIGHTS are not evened: each point's are our skin's under it, exactly. Evened over the garment (3 rounds), its points
 * stood under her skin more than with her skin's own weights under them, read in the room (2026-12-01, the tee set at 0%,
 * points of the tee under her skin by more than a millimetre): in her T-pose 78 against 65, squatting 181 against 105 (its
 * leggings 230 against 167), seated its leggings 58 against 43 -- and the same standing (79 and 84).
 */
export const EVEN = Object.freeze({ field: 20, push: 6, pushRounds: 4, weights: 0 });
/**
 * GAME TUNING: no point is pushed out of our skin further than this in all (metres), and NONE BACK THE WAY IT CAME. A
 * point caught where our arm hangs against our side was pushed out of the one into the other, round after round: pushed
 * on, it stood out of her sleeve's underside in a spike (MEASURED 2026-12-01: 65 to 92 mm in four rounds). Left, it lies
 * in her armpit's crease, where nothing sees it. (Held to 3 cm in all, the back of our calf -- fuller than hers -- tore
 * through her leggings: a push the same way round after round is not caught.)
 */
const PUSH_MOST = 0.06;
/** Our morph targets NOT carried onto a garment: her navel is laid by the room's own piece (`navelPiece.ts`). */
const NOT_CARRIED = new Set(['navelIn', 'navelOut', 'navelFlat']);

type V3 = [number, number, number];
type Q = [number, number, number, number];
type M4 = number[];
const mul4 = (a: M4, b: M4): M4 => { const o = new Array(16).fill(0); for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) for (let k = 0; k < 4; k++) o[c * 4 + r] += a[k * 4 + r] * b[c * 4 + k]; return o; };
function invert4(m: M4): M4 {
  const [a, b, c, , d, e, f, , g, h, i] = m, det = a * (e * i - f * h) - d * (b * i - c * h) + g * (b * f - c * e);
  const v = [(e * i - f * h) / det, (c * h - b * i) / det, (b * f - c * e) / det, (f * g - d * i) / det, (a * i - c * g) / det, (c * d - a * f) / det, (d * h - e * g) / det, (b * g - a * h) / det, (a * e - b * d) / det];
  const t = [m[12], m[13], m[14]];
  return [v[0], v[1], v[2], 0, v[3], v[4], v[5], 0, v[6], v[7], v[8], 0, -(v[0] * t[0] + v[3] * t[1] + v[6] * t[2]), -(v[1] * t[0] + v[4] * t[1] + v[7] * t[2]), -(v[2] * t[0] + v[5] * t[1] + v[8] * t[2]), 1];
}
const qMul = (a: Q, b: Q): Q => [a[3] * b[0] + a[0] * b[3] + a[1] * b[2] - a[2] * b[1], a[3] * b[1] - a[0] * b[2] + a[1] * b[3] + a[2] * b[0], a[3] * b[2] + a[0] * b[1] - a[1] * b[0] + a[2] * b[3], a[3] * b[3] - a[0] * b[0] - a[1] * b[1] - a[2] * b[2]];
function qRot(q: Q, v: V3): V3 {
  const [x, y, z, w] = q, ix = w * v[0] + y * v[2] - z * v[1], iy = w * v[1] + z * v[0] - x * v[2], iz = w * v[2] + x * v[1] - y * v[0], iw = -x * v[0] - y * v[1] - z * v[2];
  return [ix * w + iw * -x + iy * -z - iz * -y, iy * w + iw * -y + iz * -x - ix * -z, iz * w + iw * -z + ix * -y - iy * -x];
}
/** the shortest turn taking direction a to direction b */
function qBetween(a: V3, b: V3): Q {
  const la = Math.hypot(...a), lb = Math.hypot(...b), u: V3 = [a[0] / la, a[1] / la, a[2] / la], v: V3 = [b[0] / lb, b[1] / lb, b[2] / lb];
  const d = u[0] * v[0] + u[1] * v[1] + u[2] * v[2];
  const c: V3 = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
  const q: Q = [c[0], c[1], c[2], 1 + d]; const l = Math.hypot(...q) || 1; return [q[0] / l, q[1] / l, q[2] / l, q[3] / l];
}
const sub = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const deg = (q: Q) => (2 * Math.acos(Math.min(1, Math.abs(q[3]))) * 180) / Math.PI;

await MeshoptDecoder.ready;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.decoder': MeshoptDecoder });

// ---------------------------------------------------------------- ours
const oursDoc = await io.read(OURS), oursRoot = oursDoc.getRoot();
const ourNode = oursRoot.listNodes().find((n) => n.getMesh()?.listPrimitives().some((p) => p.getMaterial()?.getName() === 'Material_0'))!;
const ourPrim = ourNode.getMesh()!.listPrimitives().find((p) => p.getMaterial()?.getName() === 'Material_0')!;
const ourSkin = ourNode.getSkin()!, ourJoints = ourSkin.listJoints(), ourIbm = ourSkin.getInverseBindMatrices()!.getArray()!;
const T = mul4(ourJoints[0].getWorldMatrix() as M4, Array.from(ourIbm.slice(0, 16))), Ti = invert4(T);
const apply = (m: M4, v: ArrayLike<number>, o = 0, delta = false): V3 => [m[0] * v[o] + m[4] * v[o + 1] + m[8] * v[o + 2] + (delta ? 0 : m[12]), m[1] * v[o] + m[5] * v[o + 1] + m[9] * v[o + 2] + (delta ? 0 : m[13]), m[2] * v[o] + m[6] * v[o + 1] + m[10] * v[o + 2] + (delta ? 0 : m[14])];
const oN = ourPrim.getAttribute('POSITION')!.getCount();
const oIndex = Uint32Array.from(ourPrim.getIndices()!.getArray()!);
const oRestMesh = new Float32Array(oN * 3), e: number[] = [];
{ const a = ourPrim.getAttribute('POSITION')!; for (let i = 0; i < oN; i++) { a.getElement(i, e); oRestMesh.set(e.slice(0, 3), i * 3); } }
const s0b = readFileSync(SHAPED_0), oS0Mesh = new Float32Array(s0b.buffer, s0b.byteOffset, s0b.byteLength / 4);
if (oS0Mesh.length !== oN * 3) throw new Error('her 0% reading is not her body');
const oS0 = new Float32Array(oN * 3); for (let i = 0; i < oN; i++) oS0.set(apply(T, oS0Mesh, i * 3), i * 3);
// her skin without her navel's piece: what the room lays on a garment from her skin (her fields, her morphs) comes to this
let oS0nnMesh = oS0Mesh;
if (existsSync(SHAPED_0_NO_NAVEL)) { const b = readFileSync(SHAPED_0_NO_NAVEL); oS0nnMesh = new Float32Array(b.buffer, b.byteOffset, b.byteLength / 4); if (oS0nnMesh.length !== oN * 3) throw new Error('her 0% reading without her navel is not her body'); }
const navelLaid = new Float32Array(oN); for (let i = 0; i < oN; i++) navelLaid[i] = Math.hypot(oS0Mesh[i * 3] - oS0nnMesh[i * 3], oS0Mesh[i * 3 + 1] - oS0nnMesh[i * 3 + 1], oS0Mesh[i * 3 + 2] - oS0nnMesh[i * 3 + 2]) / 1.11142;
/**
 * HER NAVEL BRIDGED, AS CLOTH SPANS IT: what a garment is fitted to is her 0% skin with her navel's zone laid smooth across
 * it -- each of its points the mean of its neighbours, the skin round it held (`NAVEL_BRIDGE`) -- never her navel's hollow.
 * Fitted to her navel as it is, the tee followed it in: a dent the size of her navel in the tee, its shade dark (MEASURED in
 * the room 2026-12-01, pictured close at her 0%). (Through clothes her navel stays as it is: Joshua, 2026-11-06.)
 */
export const NAVEL_BRIDGE = Object.freeze({ zone: 0.0005, rings: 2, passes: 400, garmentRounds: 40, garmentRings: 3 });
/** each of our points in her navel's bridged zone */
const navelZone = new Uint8Array(oN);
{
  // her texture's seams split a point into copies: one place, one point
  const placeOf = new Int32Array(oN), places = new Map<string, number>();
  for (let i = 0; i < oN; i++) { const k = `${Math.round(oS0[i * 3] * 1e5)},${Math.round(oS0[i * 3 + 1] * 1e5)},${Math.round(oS0[i * 3 + 2] * 1e5)}`; let p = places.get(k); if (p === undefined) places.set(k, (p = places.size)); placeOf[i] = p; }
  const nP = places.size, next: Set<number>[] = Array.from({ length: nP }, () => new Set<number>());
  for (let t = 0; t < oIndex.length; t += 3) for (let k = 0; k < 3; k++) { const a = placeOf[oIndex[t + k]], b = placeOf[oIndex[t + ((k + 1) % 3)]]; if (a !== b) { next[a].add(b); next[b].add(a); } }
  const inZone = new Uint8Array(nP); for (let i = 0; i < oN; i++) if (navelLaid[i] > NAVEL_BRIDGE.zone) inZone[placeOf[i]] = 1;
  for (let r = 0; r < NAVEL_BRIDGE.rings; r++) { const add: number[] = []; for (let p = 0; p < nP; p++) if (inZone[p]) for (const q of next[p]) if (!inZone[q]) add.push(q); for (const q of add) inZone[q] = 1; }
  const at = new Float64Array(nP * 3); for (let i = 0; i < oN; i++) for (let c = 0; c < 3; c++) at[placeOf[i] * 3 + c] = oS0[i * 3 + c];
  const zone = [...inZone.keys()].filter((p) => inZone[p]);
  for (let pass = 0; pass < NAVEL_BRIDGE.passes; pass++) for (const p of zone) { let x = 0, y = 0, z = 0; for (const q of next[p]) { x += at[q * 3]; y += at[q * 3 + 1]; z += at[q * 3 + 2]; } const n = next[p].size || 1; at[p * 3] = x / n; at[p * 3 + 1] = y / n; at[p * 3 + 2] = z / n; }
  let most = 0; for (let i = 0; i < oN; i++) if (inZone[placeOf[i]]) { navelZone[i] = 1; most = Math.max(most, Math.hypot(at[placeOf[i] * 3] - oS0[i * 3], at[placeOf[i] * 3 + 1] - oS0[i * 3 + 1], at[placeOf[i] * 3 + 2] - oS0[i * 3 + 2])); for (let c = 0; c < 3; c++) oS0[i * 3 + c] = at[placeOf[i] * 3 + c]; }
  console.log(`her navel bridged: ${zone.length} places, moved ${(most * 1000).toFixed(1)} mm at the most`);
}
const oJ = new Uint16Array(oN * 4), oW = new Float32Array(oN * 4);
{ const J = ourPrim.getAttribute('JOINTS_0')!, W = ourPrim.getAttribute('WEIGHTS_0')!; for (let i = 0; i < oN; i++) { J.getElement(i, e); for (let k = 0; k < 4; k++) oJ[i * 4 + k] = e[k]; W.getElement(i, e); const s = e[0] + e[1] + e[2] + e[3] || 1; for (let k = 0; k < 4; k++) oW[i * 4 + k] = e[k] / s; } }
const ourNames: string[] = (ourNode.getMesh()!.getExtras() as { targetNames?: string[] }).targetNames ?? [];
const ourMorphs = ourPrim.listTargets().map((t, k) => { const a = t.getAttribute('POSITION')!, d = new Float32Array(oN * 3); for (let i = 0; i < oN; i++) { a.getElement(i, e); d[i * 3] = e[0]; d[i * 3 + 1] = e[1]; d[i * 3 + 2] = e[2]; } return { name: ourNames[k], d }; })
  .filter((m) => m.name && !m.name.startsWith('shape:') && !NOT_CARRIED.has(m.name));
const bindOf = (joints: GNode[]) => joints.map((j) => { const t = j.getWorldTranslation(), p = j.getParentNode(); return { name: j.getName(), x: t[0], y: t[1], z: t[2], parent: p ? joints.indexOf(p) : -1 }; });
const ourBind = bindOf(ourJoints), ourMeasure = measureHuman(ourBind);

// ---------------------------------------------------------------- hers
const herDoc = await io.read(HERS), herRoot = herDoc.getRoot();
const herSkinObj = herRoot.listSkins()[0], herJoints = herSkinObj.listJoints(), herBind = bindOf(herJoints), herMeasure = measureHuman(herBind);
const skinParts = ['Head', 'Body', 'Arm', 'Leg'];
const hP: number[] = [], hJ: number[] = [], hW: number[] = [], hI: number[] = [];
let gPrim: Primitive | null = null;
for (const node of herRoot.listNodes()) for (const p of node.getMesh()?.listPrimitives() ?? []) {
  const m = p.getMaterial()?.getName() ?? '';
  if (m === SET_MATERIAL[SET]) gPrim = p;
  if (!skinParts.includes(m)) continue;
  const P = p.getAttribute('POSITION')!, J = p.getAttribute('JOINTS_0')!, W = p.getAttribute('WEIGHTS_0')!, base = hP.length / 3;
  for (let i = 0; i < P.getCount(); i++) { P.getElement(i, e); hP.push(e[0], e[1], e[2]); J.getElement(i, e); hJ.push(e[0], e[1], e[2], e[3]); W.getElement(i, e); const s = e[0] + e[1] + e[2] + e[3] || 1; hW.push(e[0] / s, e[1] / s, e[2] / s, e[3] / s); }
  for (const v of p.getIndices()!.getArray()!) hI.push(base + v);
}
if (!gPrim) throw new Error(`no ${SET_MATERIAL[SET]} in her file`);
const hN = hP.length / 3, herIndex = Uint32Array.from(hI);
let gN = gPrim.getAttribute('POSITION')!.getCount(), gIndex = Uint32Array.from(gPrim.getIndices()!.getArray()!);
let gP = new Float32Array(gN * 3), gUV = new Float32Array(gN * 2), gJ = new Uint16Array(gN * 4), gW = new Float32Array(gN * 4);
{ const P = gPrim.getAttribute('POSITION')!, U = gPrim.getAttribute('TEXCOORD_0')!, J = gPrim.getAttribute('JOINTS_0')!, W = gPrim.getAttribute('WEIGHTS_0')!;
  for (let i = 0; i < gN; i++) { P.getElement(i, e); gP.set(e.slice(0, 3), i * 3); U.getElement(i, e); gUV[i * 2] = e[0]; gUV[i * 2 + 1] = e[1]; J.getElement(i, e); for (let k = 0; k < 4; k++) gJ[i * 4 + k] = e[k]; W.getElement(i, e); const s = e[0] + e[1] + e[2] + e[3] || 1; for (let k = 0; k < 4; k++) gW[i * 4 + k] = e[k] / s; } }

// ---------------------------------------------------------------- its pieces: her texture's islands, by their colour and height
const material = gPrim.getMaterial()!, baseTex = material.getBaseColorTexture()!;
const { data: px, info } = await sharp(Buffer.from(baseTex.getImage()!)).removeAlpha().raw().toBuffer({ resolveWithObject: true });
const colourAt = (u: number, v: number) => { const x = Math.min(info.width - 1, Math.max(0, Math.floor((u - Math.floor(u)) * info.width))), y = Math.min(info.height - 1, Math.max(0, Math.floor((v - Math.floor(v)) * info.height))), k = (y * info.width + x) * 3; return [px[k], px[k + 1], px[k + 2]]; };
const par = Int32Array.from({ length: gN }, (_, i) => i), find = (x: number): number => { while (par[x] !== x) { par[x] = par[par[x]]; x = par[x]; } return x; };
for (let t = 0; t < gIndex.length; t += 3) { const a = find(gIndex[t]); par[find(gIndex[t + 1])] = a; par[find(gIndex[t + 2])] = a; }
const islands = new Map<number, number[]>(); for (let i = 0; i < gN; i++) { const r = find(i); let l = islands.get(r); if (!l) islands.set(r, (l = [])); l.push(i); }
type Piece = 'tee' | 'leggings' | 'sneakers' | 'coat' | 'tank' | 'belt' | 'pants' | 'boots' | 'watch';
const pieceOf = new Map<number, Piece>(), islandRows: string[] = [];
for (const [root, pts] of islands) {
  let r = 0, g = 0, b = 0, ymin = Infinity, ymax = -Infinity, x = 0;
  for (const i of pts) { const c = colourAt(gUV[i * 2], gUV[i * 2 + 1]); r += c[0]; g += c[1]; b += c[2]; ymin = Math.min(ymin, gP[i * 3 + 1]); ymax = Math.max(ymax, gP[i * 3 + 1]); x = Math.max(x, Math.abs(gP[i * 3])); }
  r /= pts.length; g /= pts.length; b /= pts.length;
  let piece: Piece;
  if (SET === 'tee') piece = ymax < 0.22 ? 'sneakers' : r > g + b * 0.6 ? 'tee' : 'leggings';
  else piece = ymax < 0.25 ? 'boots' : x > 0.3 && ymax < 1.0 ? 'watch' : ymin > 0.55 && ymax > 1.3 ? 'coat' : ymin > 0.85 && ymax < 1.0 ? 'belt' : ymin > 0.85 ? 'tank' : 'pants';
  pieceOf.set(root, piece);
  islandRows.push(`${String(pts.length).padStart(5)} points  y ${ymin.toFixed(2)}..${ymax.toFixed(2)}  rgb ${r.toFixed(0)},${g.toFixed(0)},${b.toFixed(0)}  -> ${piece}`);
}

let gPiece: Piece[] = Array.from({ length: gN }, (_, i) => pieceOf.get(find(i))!);

// ---------------------------------------------------------------- its cloth made finer: each triangle of a piece that stretches cut in four
// (a garment of hers is coarse -- her tee a point every 3 to 4 cm -- and our skin is not: at her 200% belly its triangles are
// twice as long and dipped into her bump between their corners, along the troughs of its folds -- MEASURED in the room,
// 2026-12-01, none of its points in her and her skin through it in stripes). Linear: its shape and its picture as they were.
const FINER: ReadonlySet<Piece> = new Set<Piece>(['tee', 'leggings', 'coat', 'tank', 'pants']);
{
  const N0 = gN, mids = new Map<number, number>(), P: number[] = Array.from(gP), UV: number[] = Array.from(gUV), J: number[] = Array.from(gJ), W: number[] = Array.from(gW), piece = gPiece.slice(), idx: number[] = [];
  const mid = (a: number, b: number): number => {
    const key = a < b ? a * N0 + b : b * N0 + a; let m = mids.get(key); if (m !== undefined) return m;
    m = P.length / 3; mids.set(key, m);
    for (let c = 0; c < 3; c++) P.push((P[a * 3 + c] + P[b * 3 + c]) / 2);
    for (let c = 0; c < 2; c++) UV.push((UV[a * 2 + c] + UV[b * 2 + c]) / 2);
    const w = new Map<number, number>(); for (const v of [a, b]) for (let k = 0; k < 4; k++) w.set(J[v * 4 + k], (w.get(J[v * 4 + k]) ?? 0) + W[v * 4 + k] / 2);
    const top = [...w].sort((x, y) => y[1] - x[1]).slice(0, 4), s0 = top.reduce((x, y) => x + y[1], 0) || 1;
    for (let k = 0; k < 4; k++) { J.push(top[k]?.[0] ?? 0); W.push((top[k]?.[1] ?? 0) / s0); }
    piece.push(piece[a]);
    return m;
  };
  for (let t = 0; t < gIndex.length; t += 3) {
    const a = gIndex[t], b = gIndex[t + 1], c = gIndex[t + 2];
    if (!FINER.has(gPiece[a])) { idx.push(a, b, c); continue; }
    const ab = mid(a, b), bc = mid(b, c), ca = mid(c, a);
    idx.push(a, ab, ca, ab, b, bc, ca, bc, c, ab, bc, ca);
  }
  gN = P.length / 3; gIndex = Uint32Array.from(idx); gP = Float32Array.from(P); gUV = Float32Array.from(UV); gJ = Uint16Array.from(J); gW = Float32Array.from(W); gPiece = piece;
}

// ---------------------------------------------------------------- parts: an arm's skin, a leg's, the trunk
const PART = { trunk: 1, armL: 2, armR: 4, legL: 8, legR: 16 } as const;
function partsOf(bind: { parent: number }[], measure: { joints: Record<string, number> }, J: ArrayLike<number>, W: ArrayLike<number>, n: number): Uint8Array {
  const j = measure.joints;
  const of = bind.map((_, b) => { for (let x = b; x >= 0; x = bind[x].parent) { if (x === j.shoulderL) return PART.armL; if (x === j.shoulderR) return PART.armR; if (x === j.hipL) return PART.legL; if (x === j.hipR) return PART.legR; } return PART.trunk; });
  const out = new Uint8Array(n);
  for (let i = 0; i < n; i++) { const s = new Map<number, number>(); for (let k = 0; k < 4; k++) { const p = of[J[i * 4 + k]]; s.set(p, (s.get(p) ?? 0) + W[i * 4 + k]); } let best = PART.trunk as number, bw = -1; for (const [p, w] of s) if (w > bw) { bw = w; best = p; } out[i] = best; }
  return out;
}
/**
 * Where a point of a part may find its match: a limb its own limb or the trunk, never the other side's; the trunk anything
 * (the two rigs carry a shoulder's skin by different bones -- hers her collarbone's, ours partly the upper arm's -- and her
 * seat hangs from her thighs). What keeps an arm off the side of her trunk is the FACING (`FACING`), not the part.
 */
const ALLOWED: Record<number, number> = { [PART.trunk]: 31, [PART.armL]: PART.armL | PART.trunk, [PART.armR]: PART.armR | PART.trunk, [PART.legL]: PART.legL | PART.trunk, [PART.legR]: PART.legR | PART.trunk };
/** GAME TUNING: a match must face the same way as the point (cosine): the inside of an arm never matches the side of the trunk beside it. */
export const FACING = 0.2;
const oPart = partsOf(ourBind, ourMeasure as never, oJ, oW, oN), hPart = partsOf(herBind, herMeasure as never, hJ, hW, hN), gPart = partsOf(herBind, herMeasure as never, gJ, gW, gN);

// ---------------------------------------------------------------- 1. her pose to ours
const hj = herMeasure.joints as Record<string, number>, oj = ourMeasure.joints as Record<string, number>;
const at = (bind: { x: number; y: number; z: number }[], i: number): V3 => [bind[i].x, bind[i].y, bind[i].z];
const mid = (a: V3, b: V3): V3 => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2];
const hipMidO = mid(at(ourBind, oj.hipL), at(ourBind, oj.hipR)), hipMidH = mid(at(herBind, hj.hipL), at(herBind, hj.hipR));
// her upper body leant to ours: the line through each trunk's middle (its skin's mean at two heights, arms left out)
function trunkLine(P: ArrayLike<number>, part: Uint8Array, n: number, yLow: number, yHigh: number): V3 {
  const c = (y0: number) => { let x = 0, y = 0, z = 0, k = 0; for (let i = 0; i < n; i++) if (part[i] === PART.trunk && Math.abs(P[i * 3 + 1] - y0) < 0.01) { x += P[i * 3]; y += P[i * 3 + 1]; z += P[i * 3 + 2]; k++; } return [x / k, y / k, z / k] as V3; };
  return sub(c(yHigh), c(yLow));
}
const oShoulderY = at(ourBind, oj.shoulderL)[1], hShoulderY = at(herBind, hj.shoulderL)[1];
const lineO = trunkLine(oS0, oPart, oN, hipMidO[1] + 0.15, oShoulderY - 0.12), lineH = trunkLine(hP, hPart, hN, hipMidH[1] + 0.15, hShoulderY - 0.12);
// the bones whose segments are turned to ours: each its own bone, the joint at its end, ours
const segments: { bone: number; end: number; target: V3 }[] = [];
const seg = (from: string, to: string) => segments.push({ bone: hj[from], end: hj[to], target: sub(at(ourBind, oj[to]), at(ourBind, oj[from])) });
seg('shoulderL', 'elbowL'); seg('elbowL', 'wristL'); seg('shoulderR', 'elbowR'); seg('elbowR', 'wristR');
seg('hipL', 'kneeL'); seg('kneeL', 'ankleL'); seg('hipR', 'kneeR'); seg('kneeR', 'ankleR');
// the first bone of her spine over her pelvis: her upper body's lean (its pivot its own joint)
let upper = hj.chest; while (herBind[upper].parent >= 0 && herBind[herBind[upper].parent].parent >= 0 && herBind[upper].parent !== hj.pelvis) upper = herBind[upper].parent;
// (her lean is her shoulders' middle over her hips' middle against ours, joint to joint: the lines through the trunk's
// middle, `trunkLine`, put 7 degrees between them where their joints are 3 apart -- our seat is fuller, and moves the low
// end of ours back -- and her arms then stood 5 to 8 cm off ours)
const shoulderMid = (bind: { x: number; y: number; z: number }[], j: Record<string, number>) => mid(at(bind, j.shoulderL), at(bind, j.shoulderR));
const leanTurn = qBetween(sub(shoulderMid(herBind, hj), hipMidH), sub(shoulderMid(ourBind, oj), hipMidO));
void lineH; void lineO;
// world turns, parents first
const order = herBind.map((_, i) => i).sort((a, b) => { const d = (x: number) => { let k = 0; for (let p = herBind[x].parent; p >= 0; p = herBind[p].parent) k++; return k; }; return d(a) - d(b); });
const Qb: Q[] = herBind.map(() => [0, 0, 0, 1]), Pb: V3[] = herBind.map(() => [0, 0, 0]);
const turned: Record<string, number> = {};
for (const b of order) {
  const p = herBind[b].parent, J = at(herBind, b);
  if (p < 0) { Qb[b] = [0, 0, 0, 1]; Pb[b] = [J[0] + hipMidO[0] - hipMidH[0], J[1] + hipMidO[1] - hipMidH[1], J[2] + hipMidO[2] - hipMidH[2]]; continue; }
  const r = qRot(Qb[p], sub(J, at(herBind, p)));
  Pb[b] = [Pb[p][0] + r[0], Pb[p][1] + r[1], Pb[p][2] + r[2]];
  // her arms hung from our shoulders: each upper arm's joint where ours is (what hangs from it follows; her shoulder's skin,
  // shared with her collarbone, takes up the difference)
  if (b === hj.shoulderL || b === hj.shoulderR) { const o = at(ourBind, b === hj.shoulderL ? oj.shoulderL : oj.shoulderR); turned[`${herBind[b].name} moved (cm)`] = Math.hypot(...sub(o, Pb[b])) * 100; Pb[b] = o; }
  Qb[b] = Qb[p];
  if (b === upper) { Qb[b] = qMul(leanTurn, Qb[p]); turned.upperBody = deg(leanTurn); }
  const s = segments.find((x) => x.bone === b);
  if (s) { const now = qRot(Qb[b], sub(at(herBind, s.end), J)), t = qBetween(now, s.target); Qb[b] = qMul(t, Qb[b]); turned[herBind[b].name] = deg(t); }
}
const pose = (P: ArrayLike<number>, J: ArrayLike<number>, W: ArrayLike<number>, n: number): Float32Array => {
  const out = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) for (let k = 0; k < 4; k++) {
    const w = W[i * 4 + k]; if (!w) continue;
    const b = J[i * 4 + k], r = qRot(Qb[b], sub([P[i * 3], P[i * 3 + 1], P[i * 3 + 2]], at(herBind, b)));
    out[i * 3] += w * (Pb[b][0] + r[0]); out[i * 3 + 1] += w * (Pb[b][1] + r[1]); out[i * 3 + 2] += w * (Pb[b][2] + r[2]);
  }
  return out;
};
const hA = pose(hP, hJ, hW, hN), gA = pose(gP, gJ, gW, gN);

// ---------------------------------------------------------------- nearest points on a mesh (a grid), by part
function surface(P: Float32Array, I: Uint32Array, partOfPoint: Uint8Array) {
  const C = 0.025, cells = new Map<number, number[]>(), nT = I.length / 3, tPart = new Uint8Array(nT), N = new Float32Array(nT * 3);
  const key = (x: number, y: number, z: number) => ((x + 512) * 1024 + (y + 512)) * 1024 + (z + 512);
  for (let t = 0; t < nT; t++) {
    const a = I[t * 3], b = I[t * 3 + 1], c = I[t * 3 + 2];
    tPart[t] = partOfPoint[a] | partOfPoint[b] | partOfPoint[c];
    const u = sub([P[b * 3], P[b * 3 + 1], P[b * 3 + 2]], [P[a * 3], P[a * 3 + 1], P[a * 3 + 2]]), v = sub([P[c * 3], P[c * 3 + 1], P[c * 3 + 2]], [P[a * 3], P[a * 3 + 1], P[a * 3 + 2]]);
    const n: V3 = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], l = Math.hypot(...n) || 1; N[t * 3] = n[0] / l; N[t * 3 + 1] = n[1] / l; N[t * 3 + 2] = n[2] / l;
    const lo = [0, 1, 2].map((k) => Math.floor(Math.min(P[a * 3 + k], P[b * 3 + k], P[c * 3 + k]) / C)), hi = [0, 1, 2].map((k) => Math.floor(Math.max(P[a * 3 + k], P[b * 3 + k], P[c * 3 + k]) / C));
    for (let x = lo[0]; x <= hi[0]; x++) for (let y = lo[1]; y <= hi[1]; y++) for (let z = lo[2]; z <= hi[2]; z++) { const k = key(x, y, z); let l2 = cells.get(k); if (!l2) cells.set(k, (l2 = [])); l2.push(t); }
  }
  // the nearest point of a triangle to q, and its share of each corner (Ericson)
  const closest = (q: V3, t: number): { p: V3; b: V3 } => {
    const A: V3 = [P[I[t * 3] * 3], P[I[t * 3] * 3 + 1], P[I[t * 3] * 3 + 2]], B: V3 = [P[I[t * 3 + 1] * 3], P[I[t * 3 + 1] * 3 + 1], P[I[t * 3 + 1] * 3 + 2]], Cc: V3 = [P[I[t * 3 + 2] * 3], P[I[t * 3 + 2] * 3 + 1], P[I[t * 3 + 2] * 3 + 2]];
    const dot = (u: V3, v: V3) => u[0] * v[0] + u[1] * v[1] + u[2] * v[2];
    const ab = sub(B, A), ac = sub(Cc, A), ap = sub(q, A), d1 = dot(ab, ap), d2 = dot(ac, ap);
    const at3 = (u: number, v: number, w: number): { p: V3; b: V3 } => ({ p: [A[0] * u + B[0] * v + Cc[0] * w, A[1] * u + B[1] * v + Cc[1] * w, A[2] * u + B[2] * v + Cc[2] * w], b: [u, v, w] });
    if (d1 <= 0 && d2 <= 0) return at3(1, 0, 0);
    const bp = sub(q, B), d3 = dot(ab, bp), d4 = dot(ac, bp); if (d3 >= 0 && d4 <= d3) return at3(0, 1, 0);
    const vc = d1 * d4 - d3 * d2; if (vc <= 0 && d1 >= 0 && d3 <= 0) { const v = d1 / (d1 - d3); return at3(1 - v, v, 0); }
    const cp = sub(q, Cc), d5 = dot(ab, cp), d6 = dot(ac, cp); if (d6 >= 0 && d5 <= d6) return at3(0, 0, 1);
    const vb = d5 * d2 - d1 * d6; if (vb <= 0 && d2 >= 0 && d6 <= 0) { const w = d2 / (d2 - d6); return at3(1 - w, 0, w); }
    const va = d3 * d6 - d5 * d4; if (va <= 0 && d4 - d3 >= 0 && d5 - d6 >= 0) { const w = (d4 - d3) / ((d4 - d3) + (d5 - d6)); return at3(0, 1 - w, w); }
    const den = 1 / (va + vb + vc), v = vb * den, w = vc * den; return at3(1 - v - w, v, w);
  };
  // facing outward: away from the upright line through the middle of the mesh at each triangle's height (most of them)
  { let cx = 0, cz = 0; for (let i = 0; i < P.length; i += 3) { cx += P[i]; cz += P[i + 2]; } cx /= P.length / 3; cz /= P.length / 3;
    let out = 0; for (let t = 0; t < nT; t++) { const a = I[t * 3]; if ((P[a * 3] - cx) * N[t * 3] + (P[a * 3 + 2] - cz) * N[t * 3 + 2] > 0) out++; }
    if (out < nT / 2) for (let k = 0; k < N.length; k++) N[k] = -N[k]; }
  return {
    N,
    /** the nearest point of the triangles a part may use (facing within FACING of `facing`, when given): its triangle, share of each corner, place, distance signed by the triangle's facing */
    nearest(q: V3, allowed: number, most = 0.25, facing?: V3): { t: number; b: V3; p: V3; d: number } | null {
      const c0 = q.map((v) => Math.floor(v / C));
      let best = Infinity, bt = -1, bb: V3 = [1, 0, 0], bp: V3 = [0, 0, 0];
      for (let r = 0; r <= Math.ceil(most / C); r++) {
        if (bt >= 0 && (r - 1) * C > best) break;
        for (let x = -r; x <= r; x++) for (let y = -r; y <= r; y++) for (let z = -r; z <= r; z++) {
          if (Math.max(Math.abs(x), Math.abs(y), Math.abs(z)) !== r) continue;
          const l = cells.get(key(c0[0] + x, c0[1] + y, c0[2] + z)); if (!l) continue;
          for (const t of l) { if (!(tPart[t] & allowed)) continue; if (facing && facing[0] * N[t * 3] + facing[1] * N[t * 3 + 1] + facing[2] * N[t * 3 + 2] < FACING) continue; const f = closest(q, t), d = Math.hypot(f.p[0] - q[0], f.p[1] - q[1], f.p[2] - q[2]); if (d < best) { best = d; bt = t; bb = f.b; bp = f.p; } }
        }
      }
      if (bt < 0) return null;
      const s = (q[0] - bp[0]) * N[bt * 3] + (q[1] - bp[1]) * N[bt * 3 + 1] + (q[2] - bp[2]) * N[bt * 3 + 2];
      return { t: bt, b: bb, p: bp, d: s >= 0 ? best : -best };
    },
  };
}
// a mesh's neighbours, its points at one place as one (her picture's seams)
function neighbours(P: ArrayLike<number>, I: Uint32Array, n: number): { weld: Int32Array; adj: number[][] } {
  const key = new Map<string, number>(), weld = new Int32Array(n);
  for (let i = 0; i < n; i++) { const k = `${Math.round(P[i * 3] * 1e4)},${Math.round(P[i * 3 + 1] * 1e4)},${Math.round(P[i * 3 + 2] * 1e4)}`; let w = key.get(k); if (w === undefined) key.set(k, (w = i)); weld[i] = w; }
  const sets: Set<number>[] = Array.from({ length: n }, () => new Set());
  for (let t = 0; t < I.length; t += 3) for (let a = 0; a < 3; a++) for (let b = 0; b < 3; b++) if (a !== b) sets[weld[I[t + a]]].add(weld[I[t + b]]);
  return { weld, adj: sets.map((s) => [...s]) };
}
function even(values: Float32Array, dim: number, g: { weld: Int32Array; adj: number[][] }, rounds: number, keepAt?: (i: number) => boolean, leftOut?: (i: number) => boolean) {
  const n = g.weld.length, tmp = new Float32Array(values.length);
  for (let r = 0; r < rounds; r++) {
    tmp.set(values);
    for (let i = 0; i < n; i++) {
      if (g.weld[i] !== i || (keepAt && keepAt(i)) || (leftOut && leftOut(i))) continue;
      const nb = leftOut ? g.adj[i].filter((j) => !leftOut(j)) : g.adj[i]; if (!nb.length) continue;
      for (let c = 0; c < dim; c++) { let s = 0; for (const j of nb) s += tmp[j * dim + c]; values[i * dim + c] = 0.5 * tmp[i * dim + c] + 0.5 * (s / nb.length); }
    }
    for (let i = 0; i < n; i++) if (g.weld[i] !== i) for (let c = 0; c < dim; c++) values[i * dim + c] = values[g.weld[i] * dim + c];
  }
}

/** each point's facing (area-weighted, a place's points as one), outward: away from the upright line through the mesh's middle, for most of it */
function facings(P: ArrayLike<number>, I: Uint32Array, g: { weld: Int32Array }): Float32Array {
  const n = g.weld.length, acc = new Float64Array(n * 3);
  for (let t = 0; t < I.length; t += 3) {
    const a = I[t], b = I[t + 1], c = I[t + 2];
    const u = sub([P[b * 3], P[b * 3 + 1], P[b * 3 + 2]], [P[a * 3], P[a * 3 + 1], P[a * 3 + 2]]), v = sub([P[c * 3], P[c * 3 + 1], P[c * 3 + 2]], [P[a * 3], P[a * 3 + 1], P[a * 3 + 2]]);
    const m = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
    for (const x of [a, b, c]) { const w = g.weld[x]; acc[w * 3] += m[0]; acc[w * 3 + 1] += m[1]; acc[w * 3 + 2] += m[2]; }
  }
  const N = new Float32Array(n * 3); let cx = 0, cz = 0; for (let i = 0; i < n; i++) { cx += P[i * 3]; cz += P[i * 3 + 2]; } cx /= n; cz /= n;
  let out = 0;
  for (let i = 0; i < n; i++) { const w = g.weld[i], l = Math.hypot(acc[w * 3], acc[w * 3 + 1], acc[w * 3 + 2]) || 1; N[i * 3] = acc[w * 3] / l; N[i * 3 + 1] = acc[w * 3 + 1] / l; N[i * 3 + 2] = acc[w * 3 + 2] / l; if ((P[i * 3] - cx) * N[i * 3] + (P[i * 3 + 2] - cz) * N[i * 3 + 2] > 0) out++; }
  if (out < n / 2) for (let k = 0; k < N.length; k++) N[k] = -N[k];
  return N;
}
const nAt = (N: Float32Array, i: number): V3 => [N[i * 3], N[i * 3 + 1], N[i * 3 + 2]];

// ---------------------------------------------------------------- 2. how far our skin is from hers
const ours = surface(oS0, oIndex, oPart), hersS = surface(hA, herIndex, hPart);
const hG = neighbours(hA, herIndex, hN), hNrm = facings(hA, herIndex, hG);
const D = new Float32Array(hN * 3);
for (let i = 0; i < hN; i++) {
  if (hG.weld[i] !== i) continue;
  const q: V3 = [hA[i * 3], hA[i * 3 + 1], hA[i * 3 + 2]], f = ours.nearest(q, ALLOWED[hPart[i]], 0.3, nAt(hNrm, i));
  if (f) { D[i * 3] = f.p[0] - q[0]; D[i * 3 + 1] = f.p[1] - q[1]; D[i * 3 + 2] = f.p[2] - q[2]; }
}
for (let i = 0; i < hN; i++) if (hG.weld[i] !== i) D.set(D.subarray(hG.weld[i] * 3, hG.weld[i] * 3 + 3), i * 3);
// (her head over her neck is left out of the evening: its moves are her head's against ours -- another face, another skull --
// and evened down her neck they moved a neckline with them)
const neckY = Pb[hj.neck][1] + 0.02, headish = (i: number) => hA[i * 3 + 1] > neckY && Math.abs(hA[i * 3]) < 0.13;
even(D, 3, hG, EVEN.field, undefined, headish);

// ---------------------------------------------------------------- 3. her garment moved by it, and out of our skin
const gG = neighbours(gA, gIndex, gN), gNrm = facings(gA, gIndex, gG);
for (let i = 0; i < gN; i++) { const f = hersS.nearest([gA[i * 3], gA[i * 3 + 1], gA[i * 3 + 2]], ALLOWED[gPart[i]], 0.3); if (f && gNrm[i * 3] * hersS.N[f.t * 3] + gNrm[i * 3 + 1] * hersS.N[f.t * 3 + 1] + gNrm[i * 3 + 2] * hersS.N[f.t * 3 + 2] < 0) for (let k = 0; k < 3; k++) gNrm[i * 3 + k] *= -1; }
const g1 = new Float32Array(gN * 3), clear0 = new Float32Array(gN);
for (let i = 0; i < gN; i++) {
  const q: V3 = [gA[i * 3], gA[i * 3 + 1], gA[i * 3 + 2]], f = hersS.nearest(q, ALLOWED[gPart[i]], 0.3, nAt(gNrm, i));
  if (!f) { g1.set(q, i * 3); clear0[i] = CLEAR.most; continue; }
  clear0[i] = f.d;
  const [a, b, c] = [herIndex[f.t * 3], herIndex[f.t * 3 + 1], herIndex[f.t * 3 + 2]];
  for (let k = 0; k < 3; k++) g1[i * 3 + k] = q[k] + f.b[0] * D[a * 3 + k] + f.b[1] * D[b * 3 + k] + f.b[2] * D[c * 3 + k];
}
const want = (i: number) => Math.min(CLEAR.most, Math.max(CLEAR.least, clear0[i] * CLEAR.keep));
const gField = g1.slice(), pushedAll = new Float32Array(gN), pushedWay = new Float32Array(gN * 3);
const asOne = () => { for (let i = 0; i < gN; i++) if (gG.weld[i] !== i) for (let k = 0; k < 3; k++) g1[i * 3 + k] = g1[gG.weld[i] * 3 + k]; };
asOne();
// (and over her navel the garment is laid smooth itself, the garment round it held: its OWN dip there -- the hollow it
// made over her navel on her body -- came with it, and bridging ours alone left the dent: MEASURED in its picture)
{
  const over = new Uint8Array(gN);
  for (let i = 0; i < gN; i++) { const f = ours.nearest([g1[i * 3], g1[i * 3 + 1], g1[i * 3 + 2]], ALLOWED[gPart[i]], 0.06); if (f && (navelZone[oIndex[f.t * 3]] || navelZone[oIndex[f.t * 3 + 1]] || navelZone[oIndex[f.t * 3 + 2]])) over[gG.weld[i]] = 1; }
  for (let r = 0; r < NAVEL_BRIDGE.garmentRings; r++) { const add: number[] = []; for (let i = 0; i < gN; i++) if (over[i]) for (const j of gG.adj[gG.weld[i]]) if (!over[j]) add.push(j); for (const j of add) over[j] = 1; }
  // (never its own edge -- a hem, a waistband's top: laid smooth, an edge draws in)
  const edgeUse = new Map<string, number>(), ek = (a: number, b: number) => (a < b ? `${a}_${b}` : `${b}_${a}`);
  for (let t = 0; t < gIndex.length; t += 3) for (let k = 0; k < 3; k++) { const e = ek(gG.weld[gIndex[t + k]], gG.weld[gIndex[t + ((k + 1) % 3)]]); edgeUse.set(e, (edgeUse.get(e) ?? 0) + 1); }
  for (const [e, uses] of edgeUse) if (uses === 1) for (const v of e.split('_')) over[+v] = 0;
  for (let i = 0; i < gN; i++) if (over[gG.weld[i]]) over[i] = 1;
  let n = 0; for (let i = 0; i < gN; i++) if (over[i]) n++;
  even(g1, 3, gG, NAVEL_BRIDGE.garmentRounds, (i) => !over[i]);
  asOne();
  console.log(`over her navel: ${n} of its points laid smooth`);
}
const pushStats: number[] = [];
function pushOut(rounds: number): void {
for (let round = 0; round < rounds; round++) {
  const push = new Float32Array(gN * 3), need = new Float32Array(gN); let pushed = 0, most = 0;
  // (asked at each point and at each triangle's middle: a triangle of hers spans our skin's curve and dips into it between its corners)
  const ask = (q: V3, facing: V3, wanted: number, corners: number[]) => {
    const f = ours.nearest(q, ALLOWED[gPart[corners[0]]], 0.2, facing); if (!f) return;
    const navel = Math.max(navelLaid[oIndex[f.t * 3]], navelLaid[oIndex[f.t * 3 + 1]], navelLaid[oIndex[f.t * 3 + 2]]) > 0.0005 ? NAVEL_MORE : 0;
    const k0 = wanted + navel - f.d; if (k0 <= 0) return;
    const n0 = ours.N[f.t * 3], n1 = ours.N[f.t * 3 + 1], n2 = ours.N[f.t * 3 + 2];
    for (const c of corners) { if (n0 * pushedWay[c * 3] + n1 * pushedWay[c * 3 + 1] + n2 * pushedWay[c * 3 + 2] < 0) continue; const k = Math.min(k0, PUSH_MOST - pushedAll[c]); if (k > need[c]) { need[c] = k; push[c * 3] = ours.N[f.t * 3] * k; push[c * 3 + 1] = ours.N[f.t * 3 + 1] * k; push[c * 3 + 2] = ours.N[f.t * 3 + 2] * k; } }
  };
  for (let i = 0; i < gN; i++) ask([g1[i * 3], g1[i * 3 + 1], g1[i * 3 + 2]], nAt(gNrm, i), want(i), [i]);
  for (let t = 0; t < gIndex.length; t += 3) {
    const a = gIndex[t], b = gIndex[t + 1], c = gIndex[t + 2], m: V3 = [0, 0, 0], f: V3 = [0, 0, 0];
    for (const x of [a, b, c]) for (let k = 0; k < 3; k++) { m[k] += g1[x * 3 + k] / 3; f[k] += gNrm[x * 3 + k]; }
    const l = Math.hypot(...f) || 1; ask(m, [f[0] / l, f[1] / l, f[2] / l], (want(a) + want(b) + want(c)) / 3, [a, b, c]);
  }
  // (a place's copies take the most any of them was asked)
  for (let i = 0; i < gN; i++) { const w = gG.weld[i]; if (w !== i && need[i] > need[w]) { need[w] = need[i]; for (let k = 0; k < 3; k++) push[w * 3 + k] = push[i * 3 + k]; } }
  for (let i = 0; i < gN; i++) { const w = gG.weld[i]; if (w !== i) { need[i] = need[w]; for (let k = 0; k < 3; k++) push[i * 3 + k] = push[w * 3 + k]; } }
  for (let i = 0; i < gN; i++) if (need[i] > 0) { pushed++; most = Math.max(most, need[i]); }
  pushStats.push(pushed, +(most * 1000).toFixed(1));
  if (!pushed) break;
  // as asked where it was asked; evened onto the points round it, which were not (an evened push scaled up to the asked
  // length turned sideways where the pushes round a point disagree: flaps at her shoulders)
  const asked = push.slice(); even(push, 3, gG, EVEN.push);
  for (let i = 0; i < gN; i++) { const a = need[i] > 0; let l = 0; for (let k = 0; k < 3; k++) { const d = a ? asked[i * 3 + k] : push[i * 3 + k]; g1[i * 3 + k] += d; l += d * d; if (a) pushedWay[i * 3 + k] += d; } pushedAll[i] += Math.sqrt(l); }
  asOne();
}
}
pushOut(EVEN.pushRounds);

/**
 * NOTHING OF IT FOLDED OVER: its triangles turned more than 120 degrees from their neighbours' facing (the mean of theirs)
 * are laid smooth with the points round them (`UNFOLD`: their points and two rings more, evened, the rest held) and pushed
 * out of our skin again, until none is left. Moved by our skin's place and pushed out along our facing, a garment folded
 * where our skin turns sharply under it -- under her bust, over her navel, at her crotch, at its ankle cuffs (MEASURED
 * 2026-12-01: 112 of its triangles, none in it before the fit) -- and a folded triangle shows its back: drawn one side, a
 * hole in it, her skin through it in pale shapes (pictured at her navel). Cloth only (`FINER`): a shoe's tongue, laces and
 * collar are layers over one another, and laid smooth its tongue was pulled 4.5 cm into her ankle (MEASURED 2026-12-01).
 */
export const UNFOLD = Object.freeze({ rounds: 12, rings: 2, even: 8, push: 2, turned: -0.5 });
function foldedOver(): number[] {
  const n = gIndex.length / 3, N = new Float32Array(n * 3), edge = new Map<string, number[]>(), ek = (a: number, b: number) => (a < b ? `${a}_${b}` : `${b}_${a}`);
  for (let t = 0; t < n; t++) {
    const a = gIndex[t * 3], b = gIndex[t * 3 + 1], c = gIndex[t * 3 + 2];
    const u: V3 = [g1[b * 3] - g1[a * 3], g1[b * 3 + 1] - g1[a * 3 + 1], g1[b * 3 + 2] - g1[a * 3 + 2]], v: V3 = [g1[c * 3] - g1[a * 3], g1[c * 3 + 1] - g1[a * 3 + 1], g1[c * 3 + 2] - g1[a * 3 + 2]];
    const m: V3 = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], l = Math.hypot(...m) || 1;
    N[t * 3] = m[0] / l; N[t * 3 + 1] = m[1] / l; N[t * 3 + 2] = m[2] / l;
    for (let k = 0; k < 3; k++) { const e = ek(gG.weld[gIndex[t * 3 + k]], gG.weld[gIndex[t * 3 + ((k + 1) % 3)]]); let list = edge.get(e); if (!list) edge.set(e, (list = [])); list.push(t); }
  }
  const mean = new Float32Array(n * 3);
  for (const list of edge.values()) for (const t of list) for (const u of list) if (u !== t) for (let k = 0; k < 3; k++) mean[t * 3 + k] += N[u * 3 + k];
  const out: number[] = [];
  for (let t = 0; t < n; t++) { if (!FINER.has(gPiece[gIndex[t * 3]])) continue; const l = Math.hypot(mean[t * 3], mean[t * 3 + 1], mean[t * 3 + 2]); if (l > 0 && (N[t * 3] * mean[t * 3] + N[t * 3 + 1] * mean[t * 3 + 1] + N[t * 3 + 2] * mean[t * 3 + 2]) / l < UNFOLD.turned) out.push(t); }
  return out;
}
const foldedFirst = foldedOver().length;
let unfoldRounds = 0;
for (; unfoldRounds < UNFOLD.rounds; unfoldRounds++) {
  const folded = foldedOver(); if (!folded.length) break;
  const mark = new Uint8Array(gN);
  for (const t of folded) for (let k = 0; k < 3; k++) mark[gG.weld[gIndex[t * 3 + k]]] = 1;
  for (let r = 0; r < UNFOLD.rings; r++) { const add: number[] = []; for (let i = 0; i < gN; i++) if (mark[i]) for (const j of gG.adj[i]) if (!mark[j]) add.push(j); for (const j of add) mark[j] = 1; }
  // (never deeper into our skin than it was: a point the smoothing took further in is slid back out along our facing to
  // the depth it had -- its move along our skin kept, which is what lays a fold flat; put back where it was instead, the
  // folds at the back of its armpits stayed, 59 of them)
  const before = new Map<number, number>();
  for (let i = 0; i < gN; i++) if (mark[i]) { const f = ours.nearest([g1[i * 3], g1[i * 3 + 1], g1[i * 3 + 2]], ALLOWED[gPart[i]], 0.1, nAt(gNrm, i)); before.set(i, f ? f.d : 0); }
  even(g1, 3, gG, UNFOLD.even, (i) => !mark[i]);
  for (const [i, d0] of before) {
    const f = ours.nearest([g1[i * 3], g1[i * 3 + 1], g1[i * 3 + 2]], ALLOWED[gPart[i]], 0.1, nAt(gNrm, i)), floor = Math.min(d0, 0);
    if (f && f.d < floor) for (let k = 0; k < 3; k++) g1[i * 3 + k] += ours.N[f.t * 3 + k] * (floor - f.d);
  }
  asOne();
  pushOut(UNFOLD.push);
}
console.log(`folded over: ${foldedFirst} after the push, ${foldedOver().length} left after ${unfoldRounds} rounds laid smooth`);

// ---------------------------------------------------------------- 4. ours: the skin under each point, its bones and weights, our morphs
const under = new Int32Array(gN * 3), share = new Float32Array(gN * 3), off: number[] = [];
for (let i = 0; i < gN; i++) {
  const f = ours.nearest([g1[i * 3], g1[i * 3 + 1], g1[i * 3 + 2]], ALLOWED[gPart[i]], 0.3, nAt(gNrm, i)) ?? ours.nearest([g1[i * 3], g1[i * 3 + 1], g1[i * 3 + 2]], ALLOWED[gPart[i]], 0.3)!;
  for (let k = 0; k < 3; k++) { under[i * 3 + k] = oIndex[f.t * 3 + k]; share[i * 3 + k] = f.b[k]; }
  off.push(f.d);
}
const nJ = ourJoints.length, wFull = new Float32Array(gN * nJ);
for (let i = 0; i < gN; i++) for (let k = 0; k < 3; k++) { const v = under[i * 3 + k], s = share[i * 3 + k]; for (let m = 0; m < 4; m++) wFull[i * nJ + oJ[v * 4 + m]] += s * oW[v * 4 + m]; }
even(wFull, nJ, gG, EVEN.weights);
const outJ = new Uint16Array(gN * 4), outW = new Float32Array(gN * 4);
for (let i = 0; i < gN; i++) {
  const top = Array.from({ length: nJ }, (_, b) => [b, wFull[i * nJ + b]] as const).sort((a, b) => b[1] - a[1]).slice(0, 4), s = top.reduce((x, y) => x + y[1], 0) || 1;
  top.forEach(([b, w], k) => { outJ[i * 4 + k] = b; outW[i * 4 + k] = w / s; });
}
// its rest: her file's rest under it, and its place off her 0% skin; our morphs carried from the skin under it (mesh units)
const restMesh = new Float32Array(gN * 3), g1Mesh = new Float32Array(gN * 3);
for (let i = 0; i < gN; i++) {
  const m = apply(Ti, g1, i * 3); g1Mesh.set(m, i * 3);
  for (let c = 0; c < 3; c++) { let s0 = 0, r = 0; for (let k = 0; k < 3; k++) { const v = under[i * 3 + k], s = share[i * 3 + k]; s0 += s * oS0nnMesh[v * 3 + c]; r += s * oRestMesh[v * 3 + c]; } restMesh[i * 3 + c] = r + (m[c] - s0); }
}
const morphs = ourMorphs.map((mo) => { const d = new Float32Array(gN * 3); let most = 0; for (let i = 0; i < gN; i++) { for (let c = 0; c < 3; c++) { let s = 0; for (let k = 0; k < 3; k++) s += share[i * 3 + k] * mo.d[under[i * 3 + k] * 3 + c]; d[i * 3 + c] = s; } most = Math.max(most, Math.hypot(d[i * 3], d[i * 3 + 1], d[i * 3 + 2])); } return { name: mo.name, d, most }; }).filter((m) => m.most > 1e-5);
function normalsOf(P: Float32Array): Float32Array {
  const acc = new Float64Array(gN * 3);
  for (let t = 0; t < gIndex.length; t += 3) {
    const a = gIndex[t], b = gIndex[t + 1], c = gIndex[t + 2];
    const u = sub([P[b * 3], P[b * 3 + 1], P[b * 3 + 2]], [P[a * 3], P[a * 3 + 1], P[a * 3 + 2]]), v = sub([P[c * 3], P[c * 3 + 1], P[c * 3 + 2]], [P[a * 3], P[a * 3 + 1], P[a * 3 + 2]]);
    const n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
    for (const x of [a, b, c]) { const w = gG.weld[x]; acc[w * 3] += n[0]; acc[w * 3 + 1] += n[1]; acc[w * 3 + 2] += n[2]; }
  }
  const N = new Float32Array(gN * 3);
  for (let i = 0; i < gN; i++) { const w = gG.weld[i], l = Math.hypot(acc[w * 3], acc[w * 3 + 1], acc[w * 3 + 2]) || 1; N[i * 3] = acc[w * 3] / l; N[i * 3 + 1] = acc[w * 3 + 1] / l; N[i * 3 + 2] = acc[w * 3 + 2] / l; }
  return N;
}
const restN = normalsOf(restMesh);
const morphN = morphs.map((m) => { const P = restMesh.slice(); for (let i = 0; i < P.length; i++) P[i] += m.d[i]; const N = normalsOf(P), d = new Float32Array(N.length); for (let i = 0; i < d.length; i++) d[i] = N[i] - restN[i]; return d; });

// ---------------------------------------------------------------- the file: our skeleton, its pieces, her pictures
const doc = new Document(), buffer = doc.createBuffer();
doc.createExtension(EXTTextureWebP).setRequired(true);
const copyNode = (from: GNode): GNode => { const to = doc.createNode(from.getName()).setTranslation(from.getTranslation()).setRotation(from.getRotation()).setScale(from.getScale()); for (const c of from.listChildren()) if (!c.getMesh()) to.addChild(copyNode(c)); return to; };
let top = ourJoints[0] as GNode; for (let p = top.getParentNode(); p; p = p.getParentNode()) top = p;
const armature = copyNode(top), byName = new Map<string, GNode>(); const walk = (x: GNode) => { byName.set(x.getName(), x); x.listChildren().forEach(walk); }; walk(armature);
const skin = doc.createSkin('Skin').setInverseBindMatrices(doc.createAccessor().setType('MAT4').setArray(Float32Array.from(ourIbm)).setBuffer(buffer));
for (const j of ourJoints) skin.addJoint(byName.get(j.getName())!);
skin.setSkeleton(byName.get(ourJoints[0].getName())!);
const tex = (t: ReturnType<typeof material.getBaseColorTexture>) => (t ? doc.createTexture(t.getName()).setImage(t.getImage()!).setMimeType(t.getMimeType()) : null);
const acc = (type: 'VEC2' | 'VEC3' | 'VEC4' | 'SCALAR', array: Float32Array | Uint16Array | Uint32Array) => doc.createAccessor().setType(type).setArray(array).setBuffer(buffer);
const sharedTex = { base: tex(material.getBaseColorTexture()), normal: tex(material.getNormalTexture()), mr: tex(material.getMetallicRoughnessTexture()) };
const pieces = [...new Set(pieceOf.values())];
const MATERIAL_NAME: Record<Piece, string> = { tee: 'nfTee', leggings: 'nfLeggings', sneakers: 'nfSneakers', coat: 'nfCoat', tank: 'nfTank', belt: 'nfBelt', pants: 'nfCargoPants', boots: 'nfBoots', watch: 'nfWatch' };
const pieceRows: string[] = [];
for (const piece of pieces) {
  const keep = new Int32Array(gN).fill(-1), list: number[] = [];
  for (let i = 0; i < gN; i++) if (gPiece[i] === piece) { keep[i] = list.length; list.push(i); }
  const idx: number[] = []; for (let t = 0; t < gIndex.length; t += 3) if (keep[gIndex[t]] >= 0) idx.push(keep[gIndex[t]], keep[gIndex[t + 1]], keep[gIndex[t + 2]]);
  const pick = (src: ArrayLike<number>, dim: number, Ctor: Float32ArrayConstructor | Uint16ArrayConstructor) => { const o = new Ctor(list.length * dim); list.forEach((i, k) => { for (let c = 0; c < dim; c++) o[k * dim + c] = src[i * dim + c]; }); return o; };
  const m = doc.createMaterial(MATERIAL_NAME[piece]).setBaseColorFactor(material.getBaseColorFactor()).setMetallicFactor(material.getMetallicFactor()).setRoughnessFactor(material.getRoughnessFactor()).setDoubleSided(material.getDoubleSided());
  if (sharedTex.base) m.setBaseColorTexture(sharedTex.base); if (sharedTex.normal) m.setNormalTexture(sharedTex.normal); if (sharedTex.mr) m.setMetallicRoughnessTexture(sharedTex.mr);
  const prim = doc.createPrimitive().setMaterial(m).setIndices(acc('SCALAR', Uint32Array.from(idx)))
    .setAttribute('POSITION', acc('VEC3', pick(restMesh, 3, Float32Array) as Float32Array)).setAttribute('NORMAL', acc('VEC3', pick(restN, 3, Float32Array) as Float32Array))
    .setAttribute('TEXCOORD_0', acc('VEC2', pick(gUV, 2, Float32Array) as Float32Array)).setAttribute('JOINTS_0', acc('VEC4', pick(outJ, 4, Uint16Array) as Uint16Array)).setAttribute('WEIGHTS_0', acc('VEC4', pick(outW, 4, Float32Array) as Float32Array))
    // (the three points of her skin under each of its points and its share of each: the room gives it her weights from them as hers change)
    .setAttribute('_HERTRI', acc('VEC3', pick(Float32Array.from(under), 3, Float32Array) as Float32Array)).setAttribute('_HERBARY', acc('VEC3', pick(share, 3, Float32Array) as Float32Array));
  morphs.forEach((mo, k) => prim.addTarget(doc.createPrimitiveTarget(mo.name).setAttribute('POSITION', acc('VEC3', pick(mo.d, 3, Float32Array) as Float32Array)).setAttribute('NORMAL', acc('VEC3', pick(morphN[k], 3, Float32Array) as Float32Array))));
  const mesh = doc.createMesh(MATERIAL_NAME[piece]).addPrimitive(prim).setWeights(morphs.map(() => 0));
  armature.addChild(doc.createNode(MATERIAL_NAME[piece]).setMesh(mesh).setSkin(skin));
  pieceRows.push(`${MATERIAL_NAME[piece]}: ${list.length} points, ${idx.length / 3} triangles`);
}
doc.createScene('Scene').addChild(armature);
doc.getRoot().getAsset().generator = 'CCBS scripts/newFemale/fitGarment.mts';
doc.getRoot().getAsset().extras = { ccbs: { garment: `new-female-${SET}`, from: HERS, fittedOn: SHAPED_0, body: OURS } };
mkdirSync(path.dirname(OUT), { recursive: true });
await new NodeIO().registerExtensions(ALL_EXTENSIONS).write(OUT, doc);

// ---------------------------------------------------------------- what it did
const q = (a: number[], f: number) => { const s = a.slice().sort((x, y) => x - y); return s[Math.min(s.length - 1, Math.floor(f * (s.length - 1)))]; };
const dLen: number[] = []; for (let i = 0; i < hN; i++) if (hG.weld[i] === i) dLen.push(Math.hypot(D[i * 3], D[i * 3 + 1], D[i * 3 + 2]));
const gMove: number[] = []; for (let i = 0; i < gN; i++) gMove.push(Math.hypot(g1[i * 3] - gA[i * 3], g1[i * 3 + 1] - gA[i * 3 + 1], g1[i * 3 + 2] - gA[i * 3 + 2]));
const mm = (x: number) => (x * 1000).toFixed(1);
{ const by: Record<string, number[]> = {}; for (let i = 0; i < hN; i++) { if (hG.weld[i] !== i || headish(i)) continue; const k = Object.entries(PART).find(([, v]) => v === hPart[i])![0]; (by[k] ??= []).push(Math.hypot(D[i * 3], D[i * 3 + 1], D[i * 3 + 2])); }
  console.log(`our skin from hers by part (head left out): ${Object.entries(by).map(([k, a]) => `${k} p50 ${mm(q(a, 0.5))} p90 ${mm(q(a, 0.9))}`).join('; ')}`); }
console.log(`her pose to ours (degrees): ${Object.entries(turned).map(([k, v]) => `${k} ${v.toFixed(1)}`).join(', ')}`);
console.log(`our skin from hers: p50 ${mm(q(dLen, 0.5))} mm, p90 ${mm(q(dLen, 0.9))}, most ${mm(Math.max(...dLen))}`);
console.log(`her ${SET} set moved: p50 ${mm(q(gMove, 0.5))} mm, p90 ${mm(q(gMove, 0.9))}, most ${mm(Math.max(...gMove))}; pushed out of our skin (points, most mm) by round: ${pushStats.join(' ')}`);
{ const most: string[] = []; for (let i = 0; i < gN; i++) { const d = Math.hypot(g1[i * 3] - gField[i * 3], g1[i * 3 + 1] - gField[i * 3 + 1], g1[i * 3 + 2] - gField[i * 3 + 2]); if (d > 0.015) most.push(`${gPiece[i]}@(${g1[i * 3].toFixed(2)},${g1[i * 3 + 1].toFixed(2)},${g1[i * 3 + 2].toFixed(2)}) ${mm(d)}`); }
  console.log(`pushed more than 15 mm: ${most.length}${most.length ? ': ' + most.slice(0, 20).join(' ') : ''}`); }
console.log(`off our 0% skin now: least ${mm(Math.min(...off))} mm, p10 ${mm(q(off, 0.1))}, p50 ${mm(q(off, 0.5))}; under it by more than 0.5 mm: ${off.filter((d) => d < -0.0005).length}`);
{ const where: string[] = []; for (let i = 0; i < gN; i++) if (off[i] < -0.0005) where.push(`${gPiece[i]}@${g1[i * 3 + 1].toFixed(2)}(${mm(off[i])})`); if (where.length) console.log(`  under: ${where.slice(0, 30).join(' ')}`); }
console.log(`our morphs carried: ${morphs.map((m) => `${m.name} ${(m.most * 1000 / 1.11142).toFixed(0)}mm`).join(', ')}`);
console.log(`islands:\n  ${islandRows.join('\n  ')}`);
console.log(`pieces: ${pieceRows.join('; ')}\nwrote ${OUT}: ${(statSync(OUT).size / 1e6).toFixed(2)} MB`);
if (REPORT) {
  mkdirSync(REPORT, { recursive: true });
  const { writeFileSync } = await import('node:fs');
  writeFileSync(path.join(REPORT, 'fit.bin'), Buffer.from(g1.buffer));          // the garment as fitted, metres, at her 0%
  writeFileSync(path.join(REPORT, 'aligned.bin'), Buffer.from(gA.buffer));      // the garment on her, turned to our pose
  writeFileSync(path.join(REPORT, 'her.bin'), Buffer.from(hA.buffer));          // her skin, turned to our pose
  writeFileSync(path.join(REPORT, 'meta.json'), JSON.stringify({ gN, hN, gIndex: Array.from(gIndex), herIndex: Array.from(herIndex), pieces: Array.from({ length: gN }, (_, i) => gPiece[i]) }));
}
