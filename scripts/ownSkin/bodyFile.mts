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
let ourSplitPairs: number[] = [], ourZonePoints: number[] = [];
/** how much of its normal map is laid flat over our lips, a share a point (`LIPS_FLAT`): null where it has none */
let ourLipsFlat: Float32Array | null = null;
/** where our lips lift our skin (rest metres) from none of its normal map laid flat to all of it (GAME TUNING) */
const LIPS_FLAT = Object.freeze({ from: 0.0005, full: 0.003 });
// OUR LIPS, A SHAPE OF THEIR OWN (`public/models/sarah-own-lips.bin`, ownBody.ts `readOwnLips`): our lips are laid in our
// points (lips.ts), and stand up to 15 mm out of her skin. Under her bottoms they are laid back as VULVA DETAIL says, and
// what is painted on her is looked up where her skin is at rest (`fabricRest`, the file's points): with our lips in the
// file's points her bikini bottom's field was looked up 15 mm off her, outside it, and from below her crotch showed through
// it in ragged patches (MEASURED in the room 2026-12-24, her skin's colour off: the holes her skin, not its picture). So the
// file's points are our skin WITHOUT them (their move taken out, its facing as without them), and the room lays them as a
// shape: all of them bare, VULVA DETAIL's share dressed. 'OLC1', the count, Uint32 points, Float32 moves (rest metres),
// Float32 turns of its facing (with them less without).
{ const LIPS_OUT = arg('lips-out', 'public/models/sarah-own-lips.bin');
  const L = JSON.parse(readFileSync(`${LAY}/own-trunk.json`, 'utf8')) as { part: number[]; pos: number[]; quads: number[]; lips?: { index: number[]; move: number[] } };
  const lb = readFileSync(LINK), link = decodeLink(lb.buffer.slice(lb.byteOffset, lb.byteOffset + lb.byteLength));
  const kept: number[] = []; L.part.forEach((p, v) => { if (!new Set([32, 33, 34]).has(p)) kept.push(v); });
  if (L.lips && link.placeOf.length === n && link.corners.length / 3 === kept.length) {
    // the lay's rest metres to our file's frame: fitted on our shins (our file is her file's rest, her 100% belly, carried
    // by the link, and her room's shapes -- her 0% smoothings, the space between her legs -- are not in it: only below her
    // knees is it the lay's shape in another frame; a move is carried by the frame's turn and scale alone)
    const near = (vv: number) => L.pos[vv * 3 + 1] > 0.12 && L.pos[vv * 3 + 1] < 0.4;
    const M = Array.from({ length: 4 }, () => new Float64Array(4)), B = Array.from({ length: 4 }, () => new Float64Array(3));
    for (let p = 0; p < n; p += 3) { const v = kept[link.placeOf[p]]; if (!near(v)) continue; const x = [L.pos[v * 3], L.pos[v * 3 + 1], L.pos[v * 3 + 2], 1]; for (let a = 0; a < 4; a++) { for (let b = 0; b < 4; b++) M[a][b] += x[a] * x[b]; for (let c = 0; c < 3; c++) B[a][c] += x[a] * P[p * 3 + c]; } }
    const A = new THREE.Matrix4().set(M[0][0], M[0][1], M[0][2], M[0][3], M[1][0], M[1][1], M[1][2], M[1][3], M[2][0], M[2][1], M[2][2], M[2][3], M[3][0], M[3][1], M[3][2], M[3][3]).invert();
    const Ae = A.elements, sol = (r: number, c: number) => { let t = 0; for (let k = 0; k < 4; k++) t += Ae[k * 4 + r] * B[k][c]; return t; };
    const lin = new THREE.Matrix3().set(sol(0, 0), sol(1, 0), sol(2, 0), sol(0, 1), sol(1, 1), sol(2, 1), sol(0, 2), sol(1, 2), sol(2, 2)), turn = lin.clone().multiplyScalar(1 / Math.cbrt(lin.determinant()));
    // (our file's navel is laid flat for its link, `make.mts` `ownSkinFile`: the fit is read at the middle of its errors)
    const errs: number[] = []; for (let p = 0; p < n; p += 3) { const vv = kept[link.placeOf[p]]; if (!near(vv)) continue; const q = new THREE.Vector3(L.pos[vv * 3], L.pos[vv * 3 + 1], L.pos[vv * 3 + 2]).applyMatrix3(lin).add(new THREE.Vector3(sol(3, 0), sol(3, 1), sol(3, 2))); errs.push(q.distanceTo(new THREE.Vector3(P[p * 3], P[p * 3 + 1], P[p * 3 + 2]))); }
    errs.sort((a, b) => a - b); const fitErr = errs[Math.floor(errs.length / 2)], sc = Math.cbrt(lin.determinant());
    console.log(`  the lay to our frame: scale ${sc.toFixed(5)}, off p50 ${(fitErr / sc * 1000).toFixed(3)} mm, p99 ${(errs[Math.floor(errs.length * 0.99)] / sc * 1000).toFixed(3)}, most ${(errs[errs.length - 1] / sc * 1000).toFixed(2)}`);
    if (fitErr > 5e-4 * sc) throw new Error(`our file is not the lay's points in another frame round her opening: ${fitErr}`);
    const lp = Float64Array.from(L.pos), flat = lp.slice(), byLay = new Map<number, number>();
    L.lips.index.forEach((vv, k) => { byLay.set(vv, k); for (let c = 0; c < 3; c++) flat[vv * 3 + c] -= L.lips!.move[k * 3 + c]; });
    // OUR SKIN WITHOUT OUR LIPS IS SMOOTH ACROSS OUR SPLIT (`SPLIT_SMOOTH`): taken off our lay, it stood along our split in a
    // ridge 2 to 3 mm proud of the skin either side (MEASURED on the lay 2026-12-24: our split 2.95 mm out of her past its
    // neighbours 2 to 5 mm across, at the middle), and under her bikini, which lays our lips back, the ridge drew a pink line
    // down her crotch from below. Within `free` of our split the skin without them is laid again as a membrane held round it
    // (each point the mean of its neighbours, our split's two sides one, `rounds` times), all of it to `full` and none by
    // `free`; our lips' move is what is left (our skin with them is as it was). GAME TUNING: held 8 mm out the membrane
    // flattened the arch of her crotch's floor as well, by up to 9 mm; a fairing to 8 mm left the ridge at our split's back
    // half (both MEASURED on the lay, offline). At 3.5 mm: our split 0.23 mm past its neighbours at the middle (2.95 before),
    // the arch as it was.
    const SPLIT_SMOOTH = Object.freeze({ full: 0.002, free: 0.0035, rounds: 400 });
    if (!process.argv.includes('--no-split-smooth')) {
      const idx = L.lips.index, at = new Map<string, number>(), pairOf = new Map<number, number>();
      for (const vv of idx) { const key = [0, 1, 2].map((c) => Math.round(L.pos[vv * 3 + c] * 1e6)).join(','); const o = at.get(key); if (o === undefined) at.set(key, vv); else { pairOf.set(vv, o); pairOf.set(o, vv); } }
      const split = [...pairOf.keys()], inLips = new Set(idx);
      const dist = (vv: number) => { let d = Infinity; for (const s of split) d = Math.min(d, Math.hypot(lp[vv * 3] - lp[s * 3], lp[vv * 3 + 1] - lp[s * 3 + 1], lp[vv * 3 + 2] - lp[s * 3 + 2])); return d; };
      const nb = new Map<number, Set<number>>(), q = L.quads;
      const link2 = (a: number, b: number) => { if (inLips.has(a) && inLips.has(b)) { (nb.get(a) ?? nb.set(a, new Set()).get(a)!).add(b); (nb.get(b) ?? nb.set(b, new Set()).get(b)!).add(a); } };
      for (let i = 0; i < q.length; i += 4) for (let e = 0; e < 4; e++) link2(q[i + e], q[i + (e + 1) % 4]);
      for (const [a, b] of pairOf) { const s = nb.get(a) ?? new Set<number>(); for (const x of nb.get(b) ?? []) s.add(x); nb.set(a, s); }
      const free = idx.filter((vv) => dist(vv) < SPLIT_SMOOTH.free), share = new Map(free.map((vv) => { const d = dist(vv), t = Math.min(1, Math.max(0, (SPLIT_SMOOTH.free - d) / (SPLIT_SMOOTH.free - SPLIT_SMOOTH.full))); return [vv, t * t * (3 - 2 * t)]; }));
      const solved = flat.slice();
      for (let r = 0; r < SPLIT_SMOOTH.rounds; r++) for (const vv of free) { const s = nb.get(vv); if (!s || !s.size) continue; for (let c = 0; c < 3; c++) { let a = 0; for (const x of s) a += solved[x * 3 + c]; solved[vv * 3 + c] = a / s.size; } const o = pairOf.get(vv); if (o !== undefined) for (let c = 0; c < 3; c++) solved[o * 3 + c] = solved[vv * 3 + c]; }
      let most = 0;
      L.lips.index.forEach((vv, k) => { const t = share.get(vv); if (!t) return; let m = 0; for (let c = 0; c < 3; c++) { const nv2 = flat[vv * 3 + c] + (solved[vv * 3 + c] - flat[vv * 3 + c]) * t; m += (nv2 - flat[vv * 3 + c]) ** 2; flat[vv * 3 + c] = nv2; L.lips!.move[k * 3 + c] = lp[vv * 3 + c] - nv2; } most = Math.max(most, Math.sqrt(m)); });
      console.log(`  our skin without our lips smooth across our split: ${free.length} points, ${split.length / 2} pairs, moved ${(most * 1000).toFixed(2)} mm at the most`);
    }
    const facing = (Q: Float64Array) => { const N = new Float64Array(Q.length), q = L.quads;
      const add = (a: number, b: number, c: number) => { const ux = Q[b * 3] - Q[a * 3], uy = Q[b * 3 + 1] - Q[a * 3 + 1], uz = Q[b * 3 + 2] - Q[a * 3 + 2], vx = Q[c * 3] - Q[a * 3], vy = Q[c * 3 + 1] - Q[a * 3 + 1], vz = Q[c * 3 + 2] - Q[a * 3 + 2], nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx; for (const x of [a, b, c]) { N[x * 3] += nx; N[x * 3 + 1] += ny; N[x * 3 + 2] += nz; } };
      for (let i = 0; i < q.length; i += 4) { add(q[i], q[i + 1], q[i + 2]); add(q[i], q[i + 2], q[i + 3]); }
      for (let i = 0; i < N.length; i += 3) { const l = Math.hypot(N[i], N[i + 1], N[i + 2]) || 1; N[i] /= l; N[i + 1] /= l; N[i + 2] /= l; }
      return N; };
    const N0 = facing(lp), N1 = facing(flat), NF = floats('NORMAL'), pts: number[] = [], mv: number[] = [], nv: number[] = [], m3 = new THREE.Vector3(), t3 = new THREE.Vector3();
    for (let p = 0; p < n; p++) {
      const vv = kept[link.placeOf[p]], k = byLay.get(vv); if (k === undefined) continue;
      pts.push(p);
      m3.set(L.lips.move[k * 3], L.lips.move[k * 3 + 1], L.lips.move[k * 3 + 2]); mv.push(m3.x, m3.y, m3.z);
      t3.set(N0[vv * 3] - N1[vv * 3], N0[vv * 3 + 1] - N1[vv * 3 + 1], N0[vv * 3 + 2] - N1[vv * 3 + 2]); nv.push(t3.x, t3.y, t3.z);
      m3.applyMatrix3(lin); for (let c = 0; c < 3; c++) P[p * 3 + c] -= m3.getComponent(c);
      t3.applyMatrix3(turn); const nn = new THREE.Vector3(NF[p * 3] - t3.x, NF[p * 3 + 1] - t3.y, NF[p * 3 + 2] - t3.z).normalize(); NF[p * 3] = nn.x; NF[p * 3 + 1] = nn.y; NF[p * 3 + 2] = nn.z;
    }
    // (the two sides of our split, at one place and two of our skin's places: the room keeps every number of theirs one)
    const firstOf = new Int32Array(link.corners.length / 3).fill(-1); for (let p = 0; p < n; p++) if (firstOf[link.placeOf[p]] < 0) firstOf[link.placeOf[p]] = p;
    const at = new Map<string, number>(), splitPairs: number[] = [];
    const placeOfLay = new Int32Array(L.part.length).fill(-1); kept.forEach((vv, q) => { placeOfLay[vv] = q; });
    for (const vv of L.lips.index) { const q = placeOfLay[vv]; if (q < 0) continue; const key = [0, 1, 2].map((c) => Math.round(L.pos[vv * 3 + c] * 1e6)).join(','); const o = at.get(key); if (o === undefined) at.set(key, q); else if (o !== q) splitPairs.push(firstOf[o], firstOf[q]); }
    ourSplitPairs = splitPairs;
    const out = Buffer.alloc(12 + pts.length * 28 + splitPairs.length * 4); out.write('OLC2', 0, 'latin1'); out.writeUInt32LE(pts.length, 4);
    Buffer.from(Uint32Array.from(pts).buffer).copy(out, 8); Buffer.from(Float32Array.from(mv).buffer).copy(out, 8 + pts.length * 4); Buffer.from(Float32Array.from(nv).buffer).copy(out, 8 + pts.length * 16);
    out.writeUInt32LE(splitPairs.length / 2, 8 + pts.length * 28); Buffer.from(Uint32Array.from(splitPairs).buffer).copy(out, 12 + pts.length * 28);
    ourZonePoints = pts;
    // ITS NORMAL MAP LAID FLAT OVER OUR LIPS (`LIPS_FLAT`): the bake read her own skin there, and her cleft's grooves and folds
    // were drawn over our lips as dark nicks and white streaks (pictured in the room 2026-12-24: gone with the normal map off,
    // there with its colour off). All of it where our lips lift our skin `LIPS_FLAT.full` and more, none under `LIPS_FLAT.from`
    { const lf = new Float32Array(n); for (let k = 0; k < pts.length; k++) { const m = Math.hypot(mv[k * 3], mv[k * 3 + 1], mv[k * 3 + 2]), t = Math.min(1, Math.max(0, (m - LIPS_FLAT.from) / (LIPS_FLAT.full - LIPS_FLAT.from))); lf[pts[k]] = t * t * (3 - 2 * t); } ourLipsFlat = lf; }
    writeFileSync(LIPS_OUT, out);
    console.log(`  the two sides of our split: ${splitPairs.length / 2} pairs`);
    console.log(`  our lips a shape of their own: ${pts.length} of its points laid without them (${LIPS_OUT}; the lay to our frame within ${fitErr.toExponential(1)})`);
    // OUR OPENING WHERE OUR SKIN LAID IT (`scripts/data/own-opening-fix.bin`): our file's points are her file's three points
    // carried and a carry worked out on her as the room shaped her when our skin was laid (`sarah-v2-shaped-0.bin`). Within
    // our opening's zone (our lips' points) her three points are those of her cleft's folds, which the room shapes with her
    // own opening's fields -- off on our body -- and our opening stood off where our skin laid it: MEASURED in the room
    // 2026-12-24, our body at the base model's 0% (bare, not pregnant, the space between her legs off), 6 mm at the middle,
    // 19 at the most; outside the zone 0.08 mm, ring after ring. So, within the zone, the room's miss is added to our
    // file's points (the lay less what the room drew, carried into our frame), and the room's carried numbers there are
    // filled in from round it (ownBody.ts `setOurZone`): at her 0% our opening is where our skin laid it. Measured on a
    // file made with `--no-fix` and written by `--fix-shaped <the room's bodyPoints('shaped'), base64>`. 'OOF1', the
    // count, Uint32 points, Float32 moves (rest metres).
    const FIX = arg('fix', 'scripts/data/own-opening-fix.bin'), fixFrom = arg('fix-shaped', '');
    if (fixFrom) {
      let t = readFileSync(fixFrom, 'utf8').trim(); if (t.startsWith('"')) t = JSON.parse(t) as string;
      const sb = Buffer.from(t, 'base64'), S = new Float32Array(sb.buffer, sb.byteOffset, sb.byteLength / 4);
      if (S.length !== n * 3) throw new Error(`${fixFrom}: ${S.length / 3} points for our ${n}`);
      const REST = { scale: 0.89974678, offset: [0, 0.8002533, -0.0340415] };
      const fx = Buffer.alloc(8 + pts.length * 16); fx.write('OOF1', 0, 'latin1'); fx.writeUInt32LE(pts.length, 4);
      let most = 0;
      pts.forEach((p, i) => { const vv = kept[link.placeOf[p]]; fx.writeUInt32LE(p, 8 + i * 4); for (let c = 0; c < 3; c++) { const d = L.pos[vv * 3 + c] - (S[p * 3 + c] * REST.scale + REST.offset[c]); fx.writeFloatLE(d, 8 + pts.length * 4 + (i * 3 + c) * 4); } most = Math.max(most, Math.hypot(fx.readFloatLE(8 + pts.length * 4 + i * 12), fx.readFloatLE(8 + pts.length * 4 + i * 12 + 4), fx.readFloatLE(8 + pts.length * 4 + i * 12 + 8))); });
      writeFileSync(FIX, fx);
      console.log(`  wrote ${FIX}: the room's miss at ${pts.length} points of our opening, ${(most * 1000).toFixed(1)} mm at the most`);
    }
    if (!process.argv.includes('--no-fix') && existsSync(FIX)) {
      const fb = readFileSync(FIX), k = fb.readUInt32LE(4);
      if (fb.toString('latin1', 0, 4) !== 'OOF1' || fb.length !== 8 + k * 16) throw new Error(`${FIX}: not our opening's fix`);
      const touched = new Set<number>();
      for (let i = 0; i < k; i++) { const p = fb.readUInt32LE(8 + i * 4); m3.set(fb.readFloatLE(8 + k * 4 + i * 12), fb.readFloatLE(8 + k * 4 + i * 12 + 4), fb.readFloatLE(8 + k * 4 + i * 12 + 8)).applyMatrix3(lin); for (let c = 0; c < 3; c++) P[p * 3 + c] += m3.getComponent(c); touched.add(p); }
      // OUR SPLIT'S TWO SIDES AT ONE PLACE IN THE FILE AS WELL, BEFORE ITS FACING IS WORKED OUT: the fix was measured on the
      // room's points, which keep each pair one (`tiePost`), so in the file each side stood where its own carry put it, up to
      // 6 mm from the other (MEASURED), and the facing worked out here on those points turned along our split -- under her
      // bikini a bright pink line down her crotch from below, its colour and normal map each off and on alike (pictured
      // 2026-12-24). Their mean is where the room puts them, so the room's shape is as it was.
      { const ofPlace = new Map<number, number[]>(); for (let p = 0; p < n; p++) { const q = link.placeOf[p]; const a = ofPlace.get(q); if (a) a.push(p); else ofPlace.set(q, [p]); }
        let gap = 0;
        for (let i = 0; i < splitPairs.length; i += 2) {
          const all = [...(ofPlace.get(link.placeOf[splitPairs[i]]) ?? []), ...(ofPlace.get(link.placeOf[splitPairs[i + 1]]) ?? [])];
          gap = Math.max(gap, Math.hypot(P[splitPairs[i] * 3] - P[splitPairs[i + 1] * 3], P[splitPairs[i] * 3 + 1] - P[splitPairs[i + 1] * 3 + 1], P[splitPairs[i] * 3 + 2] - P[splitPairs[i + 1] * 3 + 2]));
          for (let c = 0; c < 3; c++) { let s = 0; for (const p of all) s += P[p * 3 + c]; s /= all.length; for (const p of all) P[p * 3 + c] = s; }
          for (const p of all) touched.add(p);
        }
        console.log(`  our split's two sides at one place in the file: ${splitPairs.length / 2} pairs, ${(gap / lin.determinant() ** (1 / 3) * 1000).toFixed(1)} mm apart at the most before`); }
      // its facing worked out afresh there (our triangles, by their areas; its copies at its picture's seams as one)
      const index = ourPrim.getIndices()!.getArray() as ArrayLike<number>, placeN = new Float64Array(link.corners.length);
      for (let t = 0; t < index.length; t += 3) { const a = index[t], b = index[t + 1], c = index[t + 2]; if (!touched.has(a) && !touched.has(b) && !touched.has(c)) continue;
        const ux = P[b * 3] - P[a * 3], uy = P[b * 3 + 1] - P[a * 3 + 1], uz = P[b * 3 + 2] - P[a * 3 + 2], vx = P[c * 3] - P[a * 3], vy = P[c * 3 + 1] - P[a * 3 + 1], vz = P[c * 3 + 2] - P[a * 3 + 2];
        const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx; for (const x of [a, b, c]) { const q = link.placeOf[x] * 3; placeN[q] += nx; placeN[q + 1] += ny; placeN[q + 2] += nz; } }
      for (const p of touched) { const q = link.placeOf[p] * 3, l = Math.hypot(placeN[q], placeN[q + 1], placeN[q + 2]); if (l > 0) { NF[p * 3] = placeN[q] / l; NF[p * 3 + 1] = placeN[q + 1] / l; NF[p * 3 + 2] = placeN[q + 2] / l; } }
      console.log(`  our opening where our skin laid it: ${k} of its points moved by the room's miss (${FIX})`);
    }
  } }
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
  // OUR OPENING'S WEIGHTS FILLED IN FROM ROUND IT (as every number carried there, ownBody.ts `setOurZone`): within our
  // opening's zone (our lips' points) her three points are those of her cleft's folds, one of ours to a fold's one face and
  // the next to its other; each bone's share there is the smooth fill of its share round the zone (harmonic, over our
  // places), and our split's two sides one.
  if (ourZonePoints.length) {
    const inZ = new Uint8Array(m); for (const p of ourZonePoints) inZ[link.placeOf[p]] = 1;
    const tie = new Map<number, number>(); for (let i = 0; i < ourSplitPairs.length; i += 2) { const a = link.placeOf[ourSplitPairs[i]], b = link.placeOf[ourSplitPairs[i + 1]]; tie.set(a, b); tie.set(b, a); }
    const zl: number[] = []; for (let q = 0; q < m; q++) if (inZ[q]) zl.push(q);
    const nbz = new Map<number, Set<number>>();
    for (let t = 0; t < index.length; t += 3) for (let e = 0; e < 3; e++) { const a = link.placeOf[index[t + e]], b = link.placeOf[index[t + (e + 1) % 3]]; if (a === b) continue; if (inZ[a]) (nbz.get(a) ?? nbz.set(a, new Set()).get(a)!).add(b); if (inZ[b]) (nbz.get(b) ?? nbz.set(b, new Set()).get(b)!).add(a); }
    for (const [a, b] of tie) (nbz.get(a) ?? nbz.set(a, new Set()).get(a)!).add(b);
    const bones = new Set<number>(); for (const q of zl) for (const o of [q, ...(nbz.get(q) ?? [])]) for (let c = 0; c < 4; c++) if (PW[o * 4 + c] > 0) bones.add(PJ[o * 4 + c]);
    const B = [...bones], col = new Map(B.map((b, i) => [b, i])), D = new Float32Array(m * B.length), used = new Uint8Array(m);
    const dense = (q: number) => { if (used[q]) return; used[q] = 1; for (let c = 0; c < 4; c++) { const j = col.get(PJ[q * 4 + c]); if (j !== undefined) D[q * B.length + j] += PW[q * 4 + c]; } };
    for (const q of zl) { dense(q); for (const o of nbz.get(q) ?? []) dense(o); }
    for (let r = 0; r < 600; r++) for (const q of zl) { const ns = [...(nbz.get(q) ?? [])]; if (!ns.length) continue; for (let j = 0; j < B.length; j++) { let t = 0; for (const o of ns) t += D[o * B.length + j]; D[q * B.length + j] += 1.9 * (t / ns.length - D[q * B.length + j]); } }
    for (const [a, b] of tie) if (a < b) for (let j = 0; j < B.length; j++) { const v = (D[a * B.length + j] + D[b * B.length + j]) / 2; D[a * B.length + j] = v; D[b * B.length + j] = v; }
    for (const q of zl) { const top = B.map((b, j) => [b, Math.max(0, D[q * B.length + j])] as const).sort((x, y) => y[1] - x[1]).slice(0, 4), sum = top.reduce((t, x) => t + x[1], 0) || 1; for (let c = 0; c < 4; c++) { PJ[q * 4 + c] = top[c]?.[0] ?? 0; PW[q * 4 + c] = (top[c]?.[1] ?? 0) / sum; } }
    console.log(`  our opening's weights filled in from round it: ${zl.length} places, ${B.length} bones, ${tie.size / 2} pairs one`);
  }
  const g = placeGraph(index, link.placeOf, m), jumps = weightJumps(PJ, PW, g);
  const share = rule && !process.argv.includes('--even') ? new Float32Array(m) : Float32Array.from(jumps, (j) => { const t = Math.min(1, Math.max(0, (j - 0.4) / 0.6)); return t * t * (3 - 2 * t); });
  const count = (a: Float32Array, x: number) => a.reduce((c, v) => c + (v > x ? 1 : 0), 0);
  const was = [count(jumps, 0.5), count(jumps, 1)];
  console.log(`  its weights ${rule ? 'ours by rule' : 'hers, carried by the link'}`);
  const done = evenWeights(PJ, PW, g, share, 40, 0.5), after = weightJumps(PJ, PW, g);
  // (our split's two sides one again: evened apart, as a pair joined by no triangle, its two places took two ways --
  // MEASURED in the room, LEGS APART, our split's sides 0.3 mm apart at the middle, 2.9 at the most, a gap down its middle)
  for (let i = 0; i < ourSplitPairs.length; i += 2) {
    const a = link.placeOf[ourSplitPairs[i]], b = link.placeOf[ourSplitPairs[i + 1]], sum = new Map<number, number>();
    for (const q of [a, b]) for (let c = 0; c < 4; c++) if (PW[q * 4 + c] > 0) sum.set(PJ[q * 4 + c], (sum.get(PJ[q * 4 + c]) ?? 0) + PW[q * 4 + c] / 2);
    const top = [...sum].sort((x, y) => y[1] - x[1]).slice(0, 4), t = top.reduce((u, x) => u + x[1], 0) || 1;
    for (const q of [a, b]) for (let c = 0; c < 4; c++) { PJ[q * 4 + c] = top[c]?.[0] ?? 0; PW[q * 4 + c] = (top[c]?.[1] ?? 0) / t; }
  }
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
  }
}
if (coverF) herPrim.setAttribute('_CLOTH_COVER', acc(Uint8Array.from(coverF, (x) => Math.max(0, Math.min(255, Math.round(x)))), 'SCALAR', false));
herPrim.setIndices(acc(Uint32Array.from(ourPrim.getIndices()!.getArray() as ArrayLike<number>), 'SCALAR', false));

// OUR OPENING'S SHAPES FILLED IN FROM ROUND IT (as its points' numbers, ownBody.ts `setOurZone`): her shapes carried to our
// opening's zone from her cleft's folds jumped from one of our points to the next, and moved our split's two sides apart --
// MEASURED in the room 2026-12-24, LEGS APART: our points tied, her morphs on them 2.4 mm apart at the middle, 7.3 at the
// most, her skin seen through the gap under her bikini bottom. Within the zone each shape's move is the smooth fill of its
// move round the zone, our split's two sides one.
const fillOurZone = (() => {
  if (!ourZonePoints.length) return (_: Float32Array) => {};
  const lb = readFileSync(LINK), link = decodeLink(lb.buffer.slice(lb.byteOffset, lb.byteOffset + lb.byteLength)), m = link.corners.length / 3;
  const index = ourPrim.getIndices()!.getArray() as ArrayLike<number>, inZ = new Uint8Array(m), first = new Int32Array(m).fill(-1);
  for (let p = 0; p < n; p++) if (first[link.placeOf[p]] < 0) first[link.placeOf[p]] = p;
  for (const p of ourZonePoints) inZ[link.placeOf[p]] = 1;
  const nbz = new Map<number, Set<number>>(), add = (a: number, b: number) => { if (inZ[a]) (nbz.get(a) ?? nbz.set(a, new Set()).get(a)!).add(b); };
  for (let t = 0; t < index.length; t += 3) for (let e = 0; e < 3; e++) { const a = link.placeOf[index[t + e]], b = link.placeOf[index[t + (e + 1) % 3]]; if (a !== b) { add(a, b); add(b, a); } }
  const ties: number[] = []; for (let i = 0; i < ourSplitPairs.length; i += 2) { const a = link.placeOf[ourSplitPairs[i]], b = link.placeOf[ourSplitPairs[i + 1]]; ties.push(a, b); add(a, b); add(b, a); }
  const zl = [...nbz.keys()], zn = zl.map((q) => Int32Array.from(nbz.get(q)!));
  return (A: Float32Array) => {
    const V = new Float32Array(m * 3);
    for (let q = 0; q < m; q++) { const p = first[q]; if (p >= 0) for (let c = 0; c < 3; c++) V[q * 3 + c] = A[p * 3 + c]; }
    for (let r = 0; r < 600; r++) zl.forEach((q, i) => { const ns = zn[i]; for (let c = 0; c < 3; c++) { let t = 0; for (const o of ns) t += V[o * 3 + c]; V[q * 3 + c] += 1.9 * (t / ns.length - V[q * 3 + c]); } });
    for (let i = 0; i < ties.length; i += 2) for (let c = 0; c < 3; c++) { const v2 = (V[ties[i] * 3 + c] + V[ties[i + 1] * 3 + c]) / 2; V[ties[i] * 3 + c] = v2; V[ties[i + 1] * 3 + c] = v2; }
    for (let p = 0; p < n; p++) { const q = link.placeOf[p]; if (inZ[q]) for (let c = 0; c < 3; c++) A[p * 3 + c] = V[q * 3 + c]; }
  };
})();

// her 43 shapes, in her order and names, each ours found by its name
const oldTargets = herPrim.listTargets();
for (const t of oldTargets) herPrim.removeTarget(t);
const ourTargets = ourPrim.listTargets();
for (const name of herNames) {
  const k = ourNames.indexOf(name);
  if (k < 0) throw new Error(`our skin's file has no shape '${name}'`);
  const src = ourTargets[k], t = her.createPrimitiveTarget(name);
  const dp = Float32Array.from(src.getAttribute('POSITION')!.getArray() as Float32Array), mv = new Int16Array(dp.length);
  fillOurZone(dp);
  for (let i = 0; i < dp.length; i += 3) { v.set(dp[i], dp[i + 1], dp[i + 2]).applyMatrix3(linear); mv[i] = i16(v.x); mv[i + 1] = i16(v.y); mv[i + 2] = i16(v.z); }
  t.setAttribute('POSITION', acc(mv, 'VEC3', true));
  const dn0 = src.getAttribute('NORMAL')?.getArray() as Float32Array | undefined, dn = dn0 && Float32Array.from(dn0);
  if (dn) { fillOurZone(dn); t.setAttribute('NORMAL', acc(Int16Array.from(dn, (x) => i16(x)), 'VEC3', true)); }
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
// AND OVER OUR LIPS (`ourLipsFlat`, above): the larger of the two shares
// AND ALONG HER GROIN'S CREASES (`CREASE_FLAT`): where our skin spans her creases its facing is turned from hers, and the
// bake wrote her crease's walls into its normal map as a tilt of that turn: with her legs apart they drew glassy light
// streaks along the creases of her groin beside her bikini's edging (MEASURED in the room 2026-12-24: fainter with its normal
// map off). Over her trunk, legs and crotch between `y` (her rest metres, as the lay has them: under her navel, over the
// folds of her seat; our opening and the islands under her seat with them), all of it where the link's turn is `full` degrees and more, none under `from`, grown `grow` rings and
// evened `even` times. GAME TUNING.
const CREASE_FLAT = Object.freeze({ from: 6, full: 18, y: [0.62, 0.93] as const, parts: [1, 4, 5, 6, 10, 11, 12], grow: 2, even: 3 });
let ourCreaseFlat: Float32Array | null = null;
if (!process.argv.includes('--no-crease-flat')) {
  const L = JSON.parse(readFileSync(`${LAY}/own-trunk.json`, 'utf8')) as { part: number[]; pos: number[] };
  const lb = readFileSync(LINK), link = decodeLink(lb.buffer.slice(lb.byteOffset, lb.byteOffset + lb.byteLength));
  const kept: number[] = []; L.part.forEach((p, v) => { if (!new Set([32, 33, 34]).has(p)) kept.push(v); });
  const T = link.turns;
  if (T && link.placeOf.length === n && link.corners.length / 3 === kept.length) {
    const m = kept.length, parts = new Set(CREASE_FLAT.parts), s = new Float32Array(m);
    for (let q = 0; q < m; q++) {
      const v = kept[q], y = L.pos[v * 3 + 1]; if (!parts.has(L.part[v]) || y < CREASE_FLAT.y[0] || y > CREASE_FLAT.y[1]) continue;
      const deg = (2 * Math.asin(Math.min(1, Math.hypot(T[q * 3], T[q * 3 + 1], T[q * 3 + 2]) / 2)) * 180) / Math.PI;
      const t = Math.min(1, Math.max(0, (deg - CREASE_FLAT.from) / (CREASE_FLAT.full - CREASE_FLAT.from))); s[q] = t * t * (3 - 2 * t);
    }
    const index = ourPrim.getIndices()!.getArray() as ArrayLike<number>, nb: Set<number>[] = Array.from({ length: m }, () => new Set());
    for (let t = 0; t < index.length; t += 3) for (let e = 0; e < 3; e++) { const a = link.placeOf[index[t + e]], b = link.placeOf[index[t + (e + 1) % 3]]; if (a !== b) { nb[a].add(b); nb[b].add(a); } }
    let sh = s;
    for (let r = 0; r < CREASE_FLAT.grow; r++) { const nx = sh.slice(); for (let q = 0; q < m; q++) for (const j of nb[q]) nx[q] = Math.max(nx[q], sh[j]); sh = nx; }
    for (let r = 0; r < CREASE_FLAT.even; r++) { const nx = sh.slice(); for (let q = 0; q < m; q++) if (nb[q].size) { let a = 0; for (const j of nb[q]) a += sh[j]; nx[q] = 0.5 * sh[q] + (0.5 * a) / nb[q].size; } sh = nx; }
    ourCreaseFlat = new Float32Array(n); for (let p = 0; p < n; p++) ourCreaseFlat[p] = sh[link.placeOf[p]];
    console.log(`  its normal map laid flat along her groin's creases: over half at ${sh.reduce((c, x) => c + (x > 0.5 ? 1 : 0), 0)} of its places, any at ${sh.reduce((c, x) => c + (x > 0.01 ? 1 : 0), 0)}`);
  }
}
{ const FLAT = `${LAY}/own-armpit-flat.bin`;
  const armpits = existsSync(FLAT) && !process.argv.includes('--no-flat');
  if (armpits || ourLipsFlat || ourCreaseFlat) {
    const share = new Float32Array(n);
    if (armpits) { const fb = readFileSync(FLAT); if (fb.toString('latin1', 0, 4) !== 'OAF1' || fb.readUInt32LE(4) !== n) throw new Error(`${FLAT}: not a share for our ${n} points`);
      share.set(new Float32Array(fb.buffer.slice(fb.byteOffset + 8, fb.byteOffset + 8 + n * 4))); }
    if (ourLipsFlat) for (let p = 0; p < n; p++) share[p] = Math.max(share[p], ourLipsFlat[p]);
    if (ourCreaseFlat) for (let p = 0; p < n; p++) share[p] = Math.max(share[p], ourCreaseFlat[p]);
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
    console.log(`  its normal map laid flat where her raised arms stretch it${ourLipsFlat ? ', over our lips' : ''}${ourCreaseFlat ? ', along her groin' : ''}: ${laid} of its ${Wd}x${Ht} texels`);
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
