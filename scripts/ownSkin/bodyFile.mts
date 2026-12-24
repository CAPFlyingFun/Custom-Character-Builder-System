/**
 * OUR OWN SKIN AS HER BODY FILE (Joshua, 2026-12-24: "we are almost done ✔️ and can replace the main skin with this, and
 * then we can do a lower detail game skin of the same HD skin with lower vertices like planned").
 *
 * The room loads her body from `sarah-v2-body-slim.glb`: her skeleton, her skin (115,710 points, her 43 shapes) and the
 * parts of her bikini top modelled in it. This writes THAT FILE WITH HER SKIN'S PRIMITIVE REPLACED BY OURS
 * (`public/models/game/sarah-own.glb`, as `scripts/gameSkin/make.mts --own` made it), and nothing else of it changed:
 *   - its points, triangles, picture layout, tangents and pictures (colour, normal, roughness) ours;
 *   - its rest her file's rest (her 100% belly), carried to our points by the link, as our game file has it;
 *   - her 43 shapes carried to our points by the link, in her file's order and names (our game file's other 24 --
 *     `shape:nipples`, `shape:nipplesFlat`, `face:*` -- are a game's: the room lays its own nipples and face);
 *   - its bones' weights her bones', carried by the link (our game file's), and her cover (`_CLOTH_COVER`), whole numbers;
 *   - her skeleton, its inverse bind matrices, and her bikini top's parts, her file's to the byte.
 * IN HER FILE'S OWN FRAME. A skinned mesh's quantisation is taken back by its skin's inverse bind matrices (glTF ignores
 * its node), so each file's points are in a frame of their own: ours IBM'(j) = IBM(j) · T(ours), hers IBM(j) · T(her). The
 * room's numbers for her (her rest places' 1.11142 units a metre, her regions, her landmarks) are in HERS: our points are
 * taken into it, IBM'her(j)^-1 · IBM'ours(j) · p (checked the same at every joint), and written as her file writes hers
 * (normalised 16-bit; her shapes' moves by the frame's scale).
 * ITS POINTS ARE IN OUR GAME FILE'S ORDER, so its link (`sarah-own-link.bin`) names them: the room carries her numbers kept
 * a point of hers (her 0% shapes, the space between her legs, her womb's and milk's shapes) to our points through it.
 *
 *   npx tsx scripts/ownSkin/bodyFile.mts [--her public/models/sarah-v2-body-slim.glb] [--ours public/models/game/sarah-own.glb]
 *                                        [--out public/models/sarah-own-body.glb]
 */
import { MeshoptEncoder } from 'meshoptimizer';
import { copyToDocument, dequantize } from '@gltf-transform/functions';
import type { Document, Texture } from '@gltf-transform/core';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { decodeLink } from '../../src/sarahlab/gameSkin/link';
import { evenWeights, placeGraph, weightJumps } from '../../src/sarahlab/gameSkin/evenWeights';
import * as THREE from 'three';
import { gltfIo } from '../preview/body.mjs';

const arg = (name: string, fallback: string) => { const i = process.argv.indexOf(`--${name}`); return i >= 0 ? process.argv[i + 1] : fallback; };
const HER = arg('her', 'public/models/sarah-v2-body-slim.glb');
const OURS = arg('ours', 'public/models/game/sarah-own.glb');
const OUT = arg('out', 'public/models/sarah-own-body.glb');
const LAY = arg('lay', '/home/claude/scratch/fine/full18');
const LINK = arg('link', 'public/models/game/sarah-own-link.bin');

await MeshoptEncoder.ready;
const io = (await gltfIo()).registerDependencies({ 'meshopt.encoder': MeshoptEncoder });
const her = await io.read(HER), ours = await io.read(OURS);
await ours.transform(dequantize());

const ibmOf = (d: Document, j: number) => { const e: number[] = []; d.getRoot().listSkins()[0].getInverseBindMatrices()!.getElement(j, e); return new THREE.Matrix4().fromArray(e); };
const toHer = ibmOf(her, 0).invert().multiply(ibmOf(ours, 0));
const joints = her.getRoot().listSkins()[0].listJoints().length;
if (ours.getRoot().listSkins()[0].listJoints().length !== joints) throw new Error('our file has another skeleton');
for (let j = 1; j < joints; j++) {
  const m = ibmOf(her, j).invert().multiply(ibmOf(ours, j));
  for (let k = 0; k < 16; k++) if (Math.abs(m.elements[k] - toHer.elements[k]) > 1e-4) throw new Error(`our frame to hers differs at joint ${j}`);
}
const linear = new THREE.Matrix3().setFromMatrix4(toHer), scale = Math.cbrt(linear.determinant());

const herMesh = her.getRoot().listMeshes()[0], ourMesh = ours.getRoot().listMeshes()[0];
const herNames = ((herMesh.getExtras() ?? {}) as { targetNames?: string[] }).targetNames ?? [];
const ourNames = ((ourMesh.getExtras() ?? {}) as { targetNames?: string[] }).targetNames ?? [];
const herPrim = herMesh.listPrimitives().find((p) => p.getMaterial()?.getName() === 'Material_0')!;
const ourPrim = ourMesh.listPrimitives()[0];
if (herPrim.listTargets().length !== herNames.length) throw new Error('her skin\'s shapes and their names disagree');

const buffer = her.getRoot().listBuffers()[0];
const acc = (array: Int16Array | Uint16Array | Uint8Array | Uint32Array | Float32Array, type: 'SCALAR' | 'VEC2' | 'VEC3' | 'VEC4', normalized: boolean) => her.createAccessor().setArray(array).setType(type).setNormalized(normalized).setBuffer(buffer);
const floats = (sem: string) => ourPrim.getAttribute(sem)!.getArray() as Float32Array;
const i16 = (x: number) => Math.round(Math.max(-1, Math.min(1, x)) * 32767);
let clamped = 0;

// its points, in her frame
const P = floats('POSITION'), n = P.length / 3, pos = new Int16Array(n * 3), v = new THREE.Vector3();
for (let i = 0; i < n; i++) {
  v.set(P[i * 3], P[i * 3 + 1], P[i * 3 + 2]).applyMatrix4(toHer);
  if (Math.abs(v.x) > 1 || Math.abs(v.y) > 1 || Math.abs(v.z) > 1) clamped++;
  pos[i * 3] = i16(v.x); pos[i * 3 + 1] = i16(v.y); pos[i * 3 + 2] = i16(v.z);
}
const unit = (sem: string, size: number) => Int16Array.from(floats(sem), (x, k) => (k % size < 3 ? i16(x) : x < 0 ? -32767 : 32767));
const uvF = floats('TEXCOORD_0'), uv = Uint16Array.from(uvF, (x) => Math.round(Math.max(0, Math.min(1, x)) * 65535));
const W = floats('WEIGHTS_0'), weights = new Uint8Array(W.length);
for (let i = 0; i < n; i++) {
  const w = [0, 1, 2, 3].map((c) => Math.max(0, W[i * 4 + c])), sum = w[0] + w[1] + w[2] + w[3] || 1, b = w.map((x) => Math.round((x / sum) * 255));
  let top = 0; for (let c = 1; c < 4; c++) if (b[c] > b[top]) top = c;
  b[top] += 255 - (b[0] + b[1] + b[2] + b[3]);
  for (let c = 0; c < 4; c++) weights[i * 4 + c] = b[c];
}
const jointsArr = Uint8Array.from(ourPrim.getAttribute('JOINTS_0')!.getArray() as ArrayLike<number>);
// ITS WEIGHTS EVENED WHERE THEY JUMP (gameSkin/evenWeights.ts, as the room evens the game skins' at her armpits, v0.9.100):
// our skin spans hollows of hers -- her armpits, the creases of her groin -- and of two places of ours a centimetre apart one
// is carried by her arm's (or thigh's) skin and the next by her side's; raised, her arm drew the triangles between them out
// into fins. Wherever a place's bones jump against a neighbour's by 0.4 (none) to 1 (all of each pass: `weightDistance`),
// evened over our skin, 40 passes half way to the mean of its neighbours, its four heaviest kept.
{ const lb = readFileSync(LINK), link = decodeLink(lb.buffer.slice(lb.byteOffset, lb.byteOffset + lb.byteLength)), m = link.corners.length / 3;
  const index = ourPrim.getIndices()!.getArray() as ArrayLike<number>, first = new Int32Array(m).fill(-1);
  for (let p = 0; p < n; p++) if (first[link.placeOf[p]] < 0) first[link.placeOf[p]] = p;
  const PJ = new Uint16Array(m * 4), PW = new Float32Array(m * 4);
  for (let q = 0; q < m; q++) for (let c = 0; c < 4; c++) { PJ[q * 4 + c] = jointsArr[first[q] * 4 + c]; PW[q * 4 + c] = weights[first[q] * 4 + c] / 255; }
  // OUR OWN WEIGHTS BY RULE, ONLY WITH `--rule-weights` (`ruleWeights.mts`: `<lay>/own-weights.bin`). TRIED 2026-12-24 AND
  // NOT THE DEFAULT: in T-POSE its armpit streaked as hers evened does, and her bikini top -- her file's, on her weights --
  // parted from our skin under her arm, its string broken there (MEASURED in the room, pictured beside hers evened).
  const RULE = `${LAY}/own-weights.bin`, rule = process.argv.includes('--rule-weights') && existsSync(RULE);
  if (rule) {
    const rb = readFileSync(RULE), lay = JSON.parse(readFileSync(`${LAY}/own-trunk.json`, 'utf8')) as { part: number[] };
    if (rb.toString('latin1', 0, 4) !== 'OWW1') throw new Error(`${RULE}: not our weights`);
    const kept: number[] = []; lay.part.forEach((p, v) => { if (!new Set([32, 33, 34]).has(p)) kept.push(v); });
    if (rb.readUInt32LE(4) !== lay.part.length || kept.length !== m) throw new Error(`${RULE}: ${rb.readUInt32LE(4)} points for a lay of ${lay.part.length} (${kept.length} kept, the link ${m})`);
    for (let q = 0; q < m; q++) for (let c = 0; c < 4; c++) { PJ[q * 4 + c] = rb.readUInt16LE(8 + kept[q] * 24 + c * 2); PW[q * 4 + c] = rb.readFloatLE(8 + kept[q] * 24 + 8 + c * 4); }
  }
  const g = placeGraph(index, link.placeOf, m), jumps = weightJumps(PJ, PW, g);
  const share = rule && !process.argv.includes('--even') ? new Float32Array(m) : Float32Array.from(jumps, (j) => { const t = Math.min(1, Math.max(0, (j - 0.4) / 0.6)); return t * t * (3 - 2 * t); });
  const count = (a: Float32Array, x: number) => a.reduce((c, v) => c + (v > x ? 1 : 0), 0);
  const was = [count(jumps, 0.5), count(jumps, 1)];
  console.log(`  its weights ${rule ? 'ours by rule' : 'hers, carried by the link'}`);
  const done = evenWeights(PJ, PW, g, share, 40, 0.5), after = weightJumps(PJ, PW, g);
  for (let p = 0; p < n; p++) {
    const q = link.placeOf[p], b = [0, 1, 2, 3].map((c) => Math.round(PW[q * 4 + c] * 255));
    let top = 0; for (let c = 1; c < 4; c++) if (b[c] > b[top]) top = c;
    b[top] += 255 - (b[0] + b[1] + b[2] + b[3]);
    for (let c = 0; c < 4; c++) { jointsArr[p * 4 + c] = PJ[q * 4 + c]; weights[p * 4 + c] = b[c]; }
  }
  console.log(`  its weights evened where they jump: ${done.places} places (${done.bones} bones); jumps over 0.5 ${was[0]} -> ${count(after, 0.5)}, over 1 ${was[1]} -> ${count(after, 1)}`); }
const coverF = ourPrim.getAttribute('_CLOTH_COVER')?.getArray() as Float32Array | undefined;

for (const sem of herPrim.listSemantics()) herPrim.setAttribute(sem, null);
herPrim.setAttribute('POSITION', acc(pos, 'VEC3', true));
herPrim.setAttribute('NORMAL', acc(unit('NORMAL', 3), 'VEC3', true));
herPrim.setAttribute('TANGENT', acc(unit('TANGENT', 4), 'VEC4', true));
herPrim.setAttribute('TEXCOORD_0', acc(uv, 'VEC2', true));
herPrim.setAttribute('JOINTS_0', acc(jointsArr, 'VEC4', false));
herPrim.setAttribute('WEIGHTS_0', acc(weights, 'VEC4', true));
// OUR NAVEL'S HEIGHTS (navelPiece.ts `NavelData.heights`): each point's height over her skin for her outie and for her bowl,
// as our lay read her navel's two shapes where it laid our navel (`own-trunk.json` `navel.out`, `.bowl`: metres), in her
// file's units (her rest metres are 1 / 0.89974678 of them: the room's GEOMETRY_PER_METRE). Its link names our lay's
// points: each of our file's points' place, the lay's points less her teeth and tongue, in order.
{ const lay = JSON.parse(readFileSync(`${LAY}/own-trunk.json`, 'utf8')) as { part: number[]; navel?: { out: number[]; bowl: number[] } };
  const lb = readFileSync(LINK), link = decodeLink(lb.buffer.slice(lb.byteOffset, lb.byteOffset + lb.byteLength));
  if (link.placeOf.length !== n) throw new Error(`the link names ${link.placeOf.length} points, our file has ${n}`);
  const OUT_PARTS = new Set([32, 33, 34]), kept: number[] = [];
  lay.part.forEach((p, v) => { if (!OUT_PARTS.has(p)) kept.push(v); });
  if (link.corners.length / 3 !== kept.length) throw new Error(`the link has ${link.corners.length / 3} places, the lay ${kept.length} kept points`);
  if (lay.navel) {
    const perM = 1 / 0.89974678, h = new Float32Array(n * 2);
    let moved = 0;
    for (let p = 0; p < n; p++) { const v = kept[link.placeOf[p]]; h[p * 2] = lay.navel.out[v] * perM; h[p * 2 + 1] = lay.navel.bowl[v] * perM; if (h[p * 2] || h[p * 2 + 1]) moved++; }
    herPrim.setAttribute('_NAVEL', acc(h, 'VEC2', false));
    console.log(`  our navel's heights on ${moved} of its points`);
  } }
if (coverF) herPrim.setAttribute('_CLOTH_COVER', acc(Uint8Array.from(coverF, (x) => Math.max(0, Math.min(255, Math.round(x)))), 'SCALAR', false));
herPrim.setIndices(acc(Uint32Array.from(ourPrim.getIndices()!.getArray() as ArrayLike<number>), 'SCALAR', false));

// her 43 shapes, in her order and names, each ours found by its name
const oldTargets = herPrim.listTargets();
for (const t of oldTargets) herPrim.removeTarget(t);
const ourTargets = ourPrim.listTargets();
for (const name of herNames) {
  const k = ourNames.indexOf(name);
  if (k < 0) throw new Error(`our skin's file has no shape '${name}'`);
  const src = ourTargets[k], t = her.createPrimitiveTarget(name);
  const dp = src.getAttribute('POSITION')!.getArray() as Float32Array, mv = new Int16Array(dp.length);
  for (let i = 0; i < dp.length; i += 3) { v.set(dp[i], dp[i + 1], dp[i + 2]).applyMatrix3(linear); mv[i] = i16(v.x); mv[i + 1] = i16(v.y); mv[i + 2] = i16(v.z); }
  t.setAttribute('POSITION', acc(mv, 'VEC3', true));
  const dn = src.getAttribute('NORMAL')?.getArray() as Float32Array | undefined;
  if (dn) t.setAttribute('NORMAL', acc(Int16Array.from(dn, (x) => i16(x)), 'VEC3', true));
  herPrim.addTarget(t);
}
for (const t of oldTargets) { for (const s of t.listSemantics()) t.getAttribute(s)?.dispose(); t.dispose(); }

// our pictures on her skin's material
const ourMat = ourPrim.getMaterial()!, herMat = herPrim.getMaterial()!;
const pics = [ourMat.getBaseColorTexture(), ourMat.getNormalTexture(), ourMat.getMetallicRoughnessTexture()].filter((t): t is Texture => !!t);
const copied = copyToDocument(her, ours, pics);
const old = [herMat.getBaseColorTexture(), herMat.getNormalTexture(), herMat.getMetallicRoughnessTexture()];
herMat.setBaseColorTexture(copied.get(ourMat.getBaseColorTexture()!) as Texture);
herMat.setNormalTexture(copied.get(ourMat.getNormalTexture()!) as Texture).setNormalScale(ourMat.getNormalScale());
herMat.setMetallicRoughnessTexture(copied.get(ourMat.getMetallicRoughnessTexture()!) as Texture);
for (const t of old) if (t && !t.listParents().some((p) => p.propertyType === 'Material')) t.dispose();
// ITS NORMAL MAP LAID FLAT WHERE HER RAISED ARMS STRETCH IT (`armpitFlat.mts`: `<lay>/own-armpit-flat.bin`, a share a point):
// in T-POSE her armpit's hollow, baked in it, streaked over our stretched triangles. Each texel the share of the triangle it
// is drawn in, grown 4 texels past its pieces' edges; its normal that share of the way to flat.
{ const FLAT = `${LAY}/own-armpit-flat.bin`;
  if (existsSync(FLAT) && !process.argv.includes('--no-flat')) {
    const fb = readFileSync(FLAT); if (fb.toString('latin1', 0, 4) !== 'OAF1' || fb.readUInt32LE(4) !== n) throw new Error(`${FLAT}: not a share for our ${n} points`);
    const share = new Float32Array(fb.buffer.slice(fb.byteOffset + 8, fb.byteOffset + 8 + n * 4));
    const tex = herMat.getNormalTexture()!, img = Buffer.from(tex.getImage()!), sharp = (await import('sharp')).default;
    const { data, info } = await sharp(img).ensureAlpha().raw().toBuffer({ resolveWithObject: true }), Wd = info.width, Ht = info.height;
    const s8 = new Float32Array(Wd * Ht), index = ourPrim.getIndices()!.getArray() as ArrayLike<number>;
    for (let t = 0; t < index.length; t += 3) {
      const a = index[t], b = index[t + 1], c = index[t + 2]; if (!(share[a] > 0.01 || share[b] > 0.01 || share[c] > 0.01)) continue;
      const ax = uvF[a * 2] * Wd, ay = uvF[a * 2 + 1] * Ht, bx = uvF[b * 2] * Wd, by = uvF[b * 2 + 1] * Ht, cx = uvF[c * 2] * Wd, cy = uvF[c * 2 + 1] * Ht;
      const d = (bx - ax) * (cy - ay) - (cx - ax) * (by - ay); if (Math.abs(d) < 1e-9) continue;
      for (let y = Math.max(0, Math.floor(Math.min(ay, by, cy))); y <= Math.min(Ht - 1, Math.ceil(Math.max(ay, by, cy))); y++)
        for (let x = Math.max(0, Math.floor(Math.min(ax, bx, cx))); x <= Math.min(Wd - 1, Math.ceil(Math.max(ax, bx, cx))); x++) {
          const px = x + 0.5, py = y + 0.5, u = ((bx - px) * (cy - py) - (cx - px) * (by - py)) / d, v2 = ((cx - px) * (ay - py) - (ax - px) * (cy - py)) / d, w = 1 - u - v2;
          if (u < -0.02 || v2 < -0.02 || w < -0.02) continue;
          s8[y * Wd + x] = Math.max(s8[y * Wd + x], u * share[a] + v2 * share[b] + w * share[c]);
        }
    }
    let grown = s8; for (let r = 0; r < 4; r++) { const nx = grown.slice(); for (let y = 0; y < Ht; y++) for (let x = 0; x < Wd; x++) { const i = y * Wd + x; if (grown[i] > 0) continue; let m = 0; if (x > 0) m = Math.max(m, grown[i - 1]); if (x < Wd - 1) m = Math.max(m, grown[i + 1]); if (y > 0) m = Math.max(m, grown[i - Wd]); if (y < Ht - 1) m = Math.max(m, grown[i + Wd]); nx[i] = m; } grown = nx; }
    let laid = 0;
    for (let i = 0; i < Wd * Ht; i++) { const k = Math.min(1, grown[i]); if (!(k > 0)) continue; laid++; data[i * 4] = Math.round(data[i * 4] + (128 - data[i * 4]) * k); data[i * 4 + 1] = Math.round(data[i * 4 + 1] + (128 - data[i * 4 + 1]) * k); data[i * 4 + 2] = Math.round(data[i * 4 + 2] + (255 - data[i * 4 + 2]) * k); }
    tex.setImage(new Uint8Array(await sharp(data, { raw: { width: Wd, height: Ht, channels: 4 } }).removeAlpha().png().toBuffer())).setMimeType('image/png');
    console.log(`  its normal map laid flat where her raised arms stretch it: ${laid} of its ${Wd}x${Ht} texels`);
  } }
{ const buf = her.getRoot().listBuffers()[0]; for (const a of her.getRoot().listAccessors()) a.setBuffer(buf); for (const b of her.getRoot().listBuffers()) if (b !== buf) b.dispose(); }
for (const a of her.getRoot().listAccessors()) if (a.listParents().length <= 1) a.dispose();

const bytes = await io.writeBinary(her);
writeFileSync(OUT, bytes);

// read back: our skin's points in our order, in her frame, where they were put
const back = await io.read(OUT);
const bPrim = back.getRoot().listMeshes()[0].listPrimitives().find((p) => p.getMaterial()?.getName() === 'Material_0')!;
const bp = bPrim.getAttribute('POSITION')!.getArray() as Int16Array;
for (let i = 0; i < pos.length; i++) if (bp[i] !== pos[i]) throw new Error(`point ${Math.floor(i / 3)} read back otherwise`);
console.log(`wrote ${OUT}: ${(bytes.length / 1048576).toFixed(2)} MB -- our skin ${n} points, ${bPrim.getIndices()!.getCount() / 3} triangles, ${bPrim.listTargets().length} shapes (hers, her order), in her frame (our frame scaled by ${scale.toFixed(5)}; ${clamped} points held to its edge); ${back.getRoot().listMeshes()[0].listPrimitives().length - 1} parts of her bikini top, her file's`);
