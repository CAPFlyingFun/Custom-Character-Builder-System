/**
 * OUR BASE MODELS FOR AN ARTIST (Joshua, 2026-12-01: the artist who made the new female model to make clothing and hair
 * for OUR models instead -- "basically everything else except for the body and skin" -- on our model itself, so that
 * nothing they make has to be refitted). One GLB a body, as the room opens it: its 0% belly, in its rest pose on its
 * own skeleton, in metres, facing +Z with Y up, with its skin's picture, and its belly at 100% and 200% as two shape keys
 * (`belly100`, `belly200`) to try maternity clothes on.
 *
 *   npx tsx scripts/exportForArtist.mts --body female|male --shaped <dir> --out <file.glb>
 *
 * `<dir>` holds what the room reads of the body before its bones move it (the probe's `bodyPoints('shaped')`, base64
 * Float32 in the mesh's own units) at 0, 100 and 200%: `her-shaped-0.b64` ... or `his-shaped-0.b64` .... Read out of the
 * room, not off the file: her file's rest is her 100% belly, and the room lays her 0% with shapes of its own.
 *
 * What a modelling program wants of a rig: every point in metres where it is drawn at rest, and each joint's inverse
 * bind its own rest place inverted (her file's carry her mesh's own units, 1.11142 a metre). The joints, their names,
 * their order and the weights are the file's: a garment skinned to this file is skinned to the room's skeleton.
 * Not in it: her eyes, brows and lips (the room draws them on her skin), her hair, her clothes.
 */
import { readFileSync, statSync } from 'node:fs';
import { Document, NodeIO, type Node as GNode } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { MeshoptDecoder } from 'meshoptimizer';
import sharp from 'sharp';

const option = (name: string, fallback = '') => { const i = process.argv.indexOf(`--${name}`); return i > 0 ? process.argv[i + 1] : fallback; };
const which = option('body', 'female') as 'female' | 'male';
const dir = option('shaped'), out = option('out');
if (!dir || !out) { console.error('usage: npx tsx scripts/exportForArtist.mts --body female|male --shaped <dir> --out <file.glb>'); process.exit(1); }
const FILES = { female: 'public/models/sarah-v2-body-slim.glb', male: 'public/models/male-base.glb' } as const;
const SKINS = { female: 'public/models/skins/sarah-v2-skin-even-2048.webp', male: 'public/models/skins/male-base-skin-even-2048.webp' } as const;
const READ = { female: 'her', male: 'his' } as const;

type M4 = number[];
/** column-major 4x4 product a * b */
const mul = (a: M4, b: M4): M4 => { const o = new Array(16).fill(0); for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) for (let k = 0; k < 4; k++) o[c * 4 + r] += a[k * 4 + r] * b[c * 4 + k]; return o; };
/** the inverse of an affine column-major 4x4 */
function invert(m: M4): M4 {
  const [a, b, c, , d, e, f, , g, h, i] = m, det = a * (e * i - f * h) - d * (b * i - c * h) + g * (b * f - c * e);
  const inv = [(e * i - f * h) / det, (c * h - b * i) / det, (b * f - c * e) / det, (f * g - d * i) / det, (a * i - c * g) / det, (c * d - a * f) / det, (d * h - e * g) / det, (b * g - a * h) / det, (a * e - b * d) / det];
  const t = [m[12], m[13], m[14]];
  return [inv[0], inv[1], inv[2], 0, inv[3], inv[4], inv[5], 0, inv[6], inv[7], inv[8], 0,
    -(inv[0] * t[0] + inv[3] * t[1] + inv[6] * t[2]), -(inv[1] * t[0] + inv[4] * t[1] + inv[7] * t[2]), -(inv[2] * t[0] + inv[5] * t[1] + inv[8] * t[2]), 1];
}
const readB64 = (file: string) => { const b = Buffer.from(readFileSync(file, 'utf8'), 'base64'); return new Float32Array(b.buffer, b.byteOffset, b.byteLength / 4); };

/** Area-weighted normals, one a place (points at one place share theirs: her picture's seams draw no line). */
function normalsOf(P: Float32Array, I: Uint32Array): Float32Array {
  const n = P.length / 3, key = new Map<string, number>(), weld = new Int32Array(n);
  for (let i = 0; i < n; i++) { const k = `${Math.round(P[i * 3] * 1e5)},${Math.round(P[i * 3 + 1] * 1e5)},${Math.round(P[i * 3 + 2] * 1e5)}`; let w = key.get(k); if (w === undefined) key.set(k, (w = i)); weld[i] = w; }
  const acc = new Float64Array(n * 3);
  for (let t = 0; t < I.length; t += 3) {
    const a = I[t], b = I[t + 1], c = I[t + 2];
    const ux = P[b * 3] - P[a * 3], uy = P[b * 3 + 1] - P[a * 3 + 1], uz = P[b * 3 + 2] - P[a * 3 + 2], vx = P[c * 3] - P[a * 3], vy = P[c * 3 + 1] - P[a * 3 + 1], vz = P[c * 3 + 2] - P[a * 3 + 2];
    const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
    for (const v of [a, b, c]) { const w = weld[v]; acc[w * 3] += nx; acc[w * 3 + 1] += ny; acc[w * 3 + 2] += nz; }
  }
  const N = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { const w = weld[i], l = Math.hypot(acc[w * 3], acc[w * 3 + 1], acc[w * 3 + 2]) || 1; N[i * 3] = acc[w * 3] / l; N[i * 3 + 1] = acc[w * 3 + 1] / l; N[i * 3 + 2] = acc[w * 3 + 2] / l; }
  return N;
}

await MeshoptDecoder.ready;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.decoder': MeshoptDecoder });
const src = await io.read(FILES[which]), root = src.getRoot();
// the body: the skinned primitive with the most points
let body: { node: GNode; prim: ReturnType<ReturnType<GNode['getMesh']> & object['listPrimitives']>[number] } | null = null;
for (const node of root.listNodes()) {
  const mesh = node.getMesh(); if (!mesh || !node.getSkin()) continue;
  for (const prim of mesh.listPrimitives()) if (!body || prim.getAttribute('POSITION')!.getCount() > body.prim.getAttribute('POSITION')!.getCount()) body = { node, prim };
}
if (!body) throw new Error('no skinned body');
const skin = body.node.getSkin()!, joints = skin.listJoints(), ibm = skin.getInverseBindMatrices()!.getArray()!;
// the mesh's own units to metres where it is drawn at rest: joint 0's world times its inverse bind
const T = mul(joints[0].getWorldMatrix() as M4, Array.from(ibm.slice(0, 16)));
const n = body.prim.getAttribute('POSITION')!.getCount();
const toWorld = (p: Float32Array, delta = false) => {
  const o = new Float32Array(p.length);
  for (let i = 0; i < p.length; i += 3) for (let c = 0; c < 3; c++) o[i + c] = T[c] * p[i] + T[4 + c] * p[i + 1] + T[8 + c] * p[i + 2] + (delta ? 0 : T[12 + c]);
  return o;
};
const shaped = [0, 100, 200].map((pct) => readB64(`${dir}/${READ[which]}-shaped-${pct}.b64`));
for (const s of shaped) if (s.length !== n * 3) throw new Error(`a reading has ${s.length / 3} points, the body ${n}`);
const P0 = toWorld(shaped[0]);
const index = Uint32Array.from(body.prim.getIndices()!.getArray()!);
const N0 = normalsOf(P0, index);
const keys = [1, 2].map((k) => { const d = new Float32Array(n * 3), P = toWorld(shaped[k]); for (let i = 0; i < d.length; i++) d[i] = P[i] - P0[i]; const N = normalsOf(P, index), dn = new Float32Array(n * 3); for (let i = 0; i < dn.length; i++) dn[i] = N[i] - N0[i]; return { d, dn }; });

// ---- the new file
const doc = new Document(), buffer = doc.createBuffer();
const copyNode = (from: GNode): GNode => {
  const to = doc.createNode(from.getName()).setTranslation(from.getTranslation()).setRotation(from.getRotation()).setScale(from.getScale());
  for (const c of from.listChildren()) if (!c.getMesh()) to.addChild(copyNode(c));
  return to;
};
// the skeleton's top: the first joint's topmost ancestor that is not the scene
let top = joints[0] as GNode; for (let p = top.getParentNode(); p; p = p.getParentNode()) top = p;
const armature = copyNode(top);
const byName = new Map<string, GNode>(); const walk = (x: GNode) => { byName.set(x.getName(), x); x.listChildren().forEach(walk); }; walk(armature);
const newJoints = joints.map((j) => { const x = byName.get(j.getName()); if (!x) throw new Error(`joint ${j.getName()} not copied`); return x; });
// each joint's inverse bind: its own rest place inverted (every point is in metres where it is drawn at rest)
const ibmOut = new Float32Array(newJoints.length * 16);
newJoints.forEach((j, k) => ibmOut.set(invert(j.getWorldMatrix() as M4), k * 16));
const newSkin = doc.createSkin('Skin').setInverseBindMatrices(doc.createAccessor().setType('MAT4').setArray(ibmOut).setBuffer(buffer));
newJoints.forEach((j) => newSkin.addJoint(j));
newSkin.setSkeleton(newJoints[0]);
// its points, picture places, bones and weights
const J = body.prim.getAttribute('JOINTS_0')!, W = body.prim.getAttribute('WEIGHTS_0')!, UV = body.prim.getAttribute('TEXCOORD_0')!;
const jt = new Uint16Array(n * 4), wt = new Float32Array(n * 4), uv = new Float32Array(n * 2), e: number[] = [];
for (let i = 0; i < n; i++) {
  J.getElement(i, e); for (let k = 0; k < 4; k++) jt[i * 4 + k] = e[k];
  W.getElement(i, e); const s = e[0] + e[1] + e[2] + e[3] || 1; for (let k = 0; k < 4; k++) wt[i * 4 + k] = e[k] / s;
  UV.getElement(i, e); uv[i * 2] = e[0]; uv[i * 2 + 1] = e[1];
}
const acc = (type: 'VEC2' | 'VEC3' | 'VEC4' | 'SCALAR', array: Float32Array | Uint16Array | Uint32Array) => doc.createAccessor().setType(type).setArray(array).setBuffer(buffer);
const skinPicture = await sharp(SKINS[which]).jpeg({ quality: 90 }).toBuffer();
const material = doc.createMaterial('Skin').setBaseColorTexture(doc.createTexture('skin').setImage(new Uint8Array(skinPicture)).setMimeType('image/jpeg')).setMetallicFactor(0).setRoughnessFactor(0.6);
const prim = doc.createPrimitive().setMaterial(material).setIndices(acc('SCALAR', index))
  .setAttribute('POSITION', acc('VEC3', P0)).setAttribute('NORMAL', acc('VEC3', N0)).setAttribute('TEXCOORD_0', acc('VEC2', uv))
  .setAttribute('JOINTS_0', acc('VEC4', jt)).setAttribute('WEIGHTS_0', acc('VEC4', wt));
// (each target named: the file's targetNames are written from its targets' own names -- `tests/gameSkinNames.test.ts`)
keys.forEach((k, j) => prim.addTarget(doc.createPrimitiveTarget(['belly100', 'belly200'][j]).setAttribute('POSITION', acc('VEC3', k.d)).setAttribute('NORMAL', acc('VEC3', k.dn))));
const mesh = doc.createMesh(which === 'female' ? 'FemaleBaseModel' : 'MaleBaseModel').addPrimitive(prim).setWeights([0, 0]).setExtras({ targetNames: ['belly100', 'belly200'] });
const bodyNode = doc.createNode(mesh.getName()).setMesh(mesh).setSkin(newSkin);
armature.addChild(bodyNode);
doc.createScene('Scene').addChild(armature);
doc.getRoot().getAsset().generator = 'CCBS scripts/exportForArtist.mts';
doc.getRoot().getAsset().extras = { ccbs: { body: which, units: 'metres', up: '+Y', front: '+Z', belly: 'as the room opens it (0%); belly100 and belly200 are its 100% and 200%', source: FILES[which] } };
await new NodeIO().write(out, doc);
// what it is
let lo = Infinity, hi = -Infinity; for (let i = 1; i < P0.length; i += 3) { lo = Math.min(lo, P0[i]); hi = Math.max(hi, P0[i]); }
let most = [0, 0]; keys.forEach((k, j) => { for (let i = 0; i < k.d.length; i += 3) most[j] = Math.max(most[j], Math.hypot(k.d[i], k.d[i + 1], k.d[i + 2])); });
console.log(`${which}: ${n} points, ${index.length / 3} triangles, ${joints.length} joints; ${(hi - lo).toFixed(3)} m tall (soles at ${lo.toFixed(3)}); belly100 moves her ${(most[0] * 100).toFixed(1)} cm at most, belly200 ${(most[1] * 100).toFixed(1)}; ${out}: ${(statSync(out).size / 1e6).toFixed(1)} MB`);
