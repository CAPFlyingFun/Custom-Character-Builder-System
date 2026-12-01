/**
 * THE NEW FEMALE MODEL, MADE FOR THE ROOM FROM THE FILE AS DELIVERED (Joshua, 2026-12-01: the release "New Female Model",
 * `PragnentMom_Glb_Fbx.zip`'s `PregnantMom.glb`, made for him by someone else; "Add as a second version for now…" -- and to
 * scale her to adult height and re-save her pictures smaller: "Yes…", "Yes…").
 *
 *   node scripts/newFemale/make.mjs <PregnantMom.glb> [public/models/new-female.glb]
 *
 * The file as delivered (196 MB) is the release's, not the repo's: GitHub takes no file over 100 MB. This writes the room's
 * copy from it, and changes nothing of her but these two:
 *
 * - HER SIZE: she stands 1.163 m in the file (MEASURED: the top of her hair 1.163 m, of her head 1.149 m; her soles at the
 *   floor), ours 1.70 to the top of her head (`HEIGHT_M`: MEASURED, `sarah-v2-body-slim.glb` at rest). Her HEAD is set to
 *   it, her hair above (it was her hair, at 1.68, until 2026-12-01 -- our model's height mistaken: her head 4 cm under
 *   ours). Every place of her scaled by one number about
 *   her feet -- each joint's translation, every point of every mesh and of every shape (morph) of it, and the translation
 *   of every inverse bind matrix -- so her bones, her weights, her shapes and her rest pose are hers, larger. No node is
 *   given a scale: the room reads her in metres as it reads ours.
 * - HER PICTURES: 4096 px PNGs (her clothes': colour, relief and sheen, 196 MB of the 196) re-saved as WebP no larger than
 *   `PICTURE_PX` a side (2048: our skin's), at `QUALITY` (GAME TUNING).
 *
 * Her skeleton (a Blender "metarig", 63 bones), her meshes, materials, shapes (Belly, Brest, Hips, Thies), weights and
 * the order of every vertex are as delivered: `tests/newFemale.test.ts` holds the room's copy to that.
 */
import { createRequire } from 'node:module';
import path from 'node:path';
import { statSync } from 'node:fs';
const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '../..');
const req = createRequire(path.join(ROOT, 'package.json'));
const { NodeIO } = await import(req.resolve('@gltf-transform/core'));
const { ALL_EXTENSIONS } = await import(req.resolve('@gltf-transform/extensions'));
const { textureCompress } = await import(req.resolve('@gltf-transform/functions'));
const sharp = (await import(req.resolve('sharp'))).default;

/** The top of her head in the room, metres: our female base model's (MEASURED: `sarah-v2-body-slim.glb` at rest, 1.7000). */
export const HEIGHT_M = 1.70;
/** The part of her that is her head's skin (its top is her height; her hair stands above it). */
const HEAD_MATERIAL = 'Head';
/** Her pictures no larger than this a side (our skin's), and their WebP quality. GAME TUNING. */
export const PICTURE_PX = 2048, QUALITY = 88;

const [src, out = path.join(ROOT, 'public/models/new-female.glb')] = process.argv.slice(2);
if (!src) { console.error('usage: node scripts/newFemale/make.mjs <PregnantMom.glb> [out.glb]'); process.exit(1); }
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS);
const doc = await io.read(src);
const root = doc.getRoot();

// her height as delivered: the highest point of every mesh at rest (its node and the skeleton's root carry no transform:
// asserted, so the points are where she stands)
for (const n of root.listNodes()) {
  const s = n.getScale(), r = n.getRotation();
  if (n.getMesh() && (s.some((v) => v !== 1) || r[3] !== 1 || n.getTranslation().some((v) => v !== 0))) throw new Error(`mesh node ${n.getName()} carries a transform`);
}
let top = -Infinity, bottom = Infinity, hair = -Infinity;
for (const m of root.listMeshes()) for (const p of m.listPrimitives()) {
  const a = p.getAttribute('POSITION');
  if (p.getMaterial()?.getName() === HEAD_MATERIAL) top = Math.max(top, a.getMax([])[1]);
  hair = Math.max(hair, a.getMax([])[1]); bottom = Math.min(bottom, a.getMin([])[1]);
}
if (!Number.isFinite(top)) throw new Error(`no part with the material ${HEAD_MATERIAL}`);
const k = HEIGHT_M / top;
console.log(`delivered: her head ${top.toFixed(4)} m, her hair ${hair.toFixed(4)} m (soles at ${bottom.toFixed(4)}); scaled by ${k.toFixed(5)}`);

// every joint's translation (the skeleton's root's children down), every point and shape of every mesh
const scaled = new Set();
const scale = (accessor) => {
  if (!accessor || scaled.has(accessor)) return;
  scaled.add(accessor);
  const a = accessor.getArray();
  for (let i = 0; i < a.length; i++) a[i] *= k;
  accessor.setArray(a);
};
for (const n of root.listNodes()) if (!n.getMesh()) n.setTranslation(n.getTranslation().map((v) => v * k));
for (const m of root.listMeshes()) for (const p of m.listPrimitives()) {
  scale(p.getAttribute('POSITION'));
  for (const t of p.listTargets()) scale(t.getAttribute('POSITION'));
}
// each inverse bind matrix's translation (column-major: elements 12, 13, 14)
for (const s of root.listSkins()) {
  const ibm = s.getInverseBindMatrices();
  if (!ibm || scaled.has(ibm)) continue;
  scaled.add(ibm);
  const a = ibm.getArray();
  for (let j = 0; j < a.length; j += 16) { a[j + 12] *= k; a[j + 13] *= k; a[j + 14] *= k; }
  ibm.setArray(a);
}
// the bounds the file says of each position accessor follow from the scaled numbers (written afresh by the writer)

// her pictures re-saved smaller
const before = root.listTextures().reduce((s, t) => s + (t.getImage()?.byteLength ?? 0), 0);
await doc.transform(textureCompress({ encoder: sharp, targetFormat: 'webp', resize: [PICTURE_PX, PICTURE_PX], quality: QUALITY }));
const after = root.listTextures().reduce((s, t) => s + (t.getImage()?.byteLength ?? 0), 0);
console.log(`pictures: ${(before / 1e6).toFixed(1)} MB -> ${(after / 1e6).toFixed(1)} MB`);

root.getAsset().generator = 'CCBS scripts/newFemale/make.mjs (from the delivered PregnantMom.glb)';
await io.write(out, doc);
console.log(`wrote ${out}: ${(statSync(out).size / 1e6).toFixed(1)} MB`);
