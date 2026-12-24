/**
 * A GAME SKIN'S FILE FOR THE ROOM: the same file without its shapes (Joshua, 2026-12-23, of our own skin on his phone:
 * "It's not downloading the new skin and keeps restarting"). The room never draws a game skin's own shapes -- her own are
 * laid on its places (SarahLabScene.ts `linkGameMorphs`) -- but the loader reads all of them first: our own skin's file
 * has 67 shapes over its 172,679 points, 139 MB as its file keeps them (16-bit) and 278 MB as numbers the room copied
 * them into, held as long as she wore it (WORKED OUT from the file; on the build machine there was memory for it). A
 * phone has not, and loads the page again.
 *
 * Its points, their order, their triangles and every other attribute and picture are the file's to the byte as they are
 * read: the link (`-link.bin`) names its points by their place in the file, so nothing here may reorder them -- the file
 * is written again with its own compression and no packing (`meshopt()` would reorder). Checked as it is written: every
 * attribute and the triangles read back the same as the file's.
 *
 *   npx tsx scripts/gameSkin/roomCopy.mts public/models/game/sarah-own.glb public/models/game/sarah-own-room.glb
 */
import { MeshoptEncoder } from 'meshoptimizer';
import { prune } from '@gltf-transform/functions';
import type { Document } from '@gltf-transform/core';
import { writeFileSync } from 'node:fs';
import { gltfIo } from '../preview/body.mjs';

/** The file without its shapes: each primitive's targets, each mesh's weights and its target names taken out. */
export async function withoutShapes(doc: Document): Promise<number> {
  let taken = 0;
  for (const mesh of doc.getRoot().listMeshes()) {
    for (const prim of mesh.listPrimitives()) for (const t of prim.listTargets()) { prim.removeTarget(t); t.dispose(); taken++; }
    mesh.setWeights([]);
    const extras = { ...((mesh.getExtras() ?? {}) as Record<string, unknown>) };
    delete extras.targetNames;
    mesh.setExtras(extras);
  }
  await doc.transform(prune({ keepAttributes: true, keepIndices: true, keepLeaves: true, keepSolidTextures: true }));
  return taken;
}

/** Every primitive's attributes and triangles as numbers, to compare two files by. */
function numbersOf(doc: Document): Map<string, ArrayLike<number>> {
  const out = new Map<string, ArrayLike<number>>();
  doc.getRoot().listMeshes().forEach((mesh, m) => mesh.listPrimitives().forEach((prim, p) => {
    for (const name of prim.listSemantics()) out.set(`${m}.${p}.${name}`, prim.getAttribute(name)!.getArray()!);
    const idx = prim.getIndices();
    if (idx) out.set(`${m}.${p}.indices`, idx.getArray()!);
  }));
  return out;
}

async function main(): Promise<void> {
  const [from, to] = process.argv.slice(2);
  if (!from || !to) throw new Error('usage: roomCopy.mts <game skin .glb> <room copy .glb>');
  await MeshoptEncoder.ready;
  const io = (await gltfIo()).registerDependencies({ 'meshopt.encoder': MeshoptEncoder });
  const doc = await io.read(from);
  const before = numbersOf(doc);
  const taken = await withoutShapes(doc);
  const bytes = await io.writeBinary(doc);
  writeFileSync(to, bytes);
  // read back: the same points in the same order, the same triangles
  const after = numbersOf(await io.read(to));
  if (after.size !== before.size) throw new Error(`the copy has ${after.size} attributes; the file ${before.size}`);
  for (const [key, a] of before) {
    const b = after.get(key);
    if (!b || b.length !== a.length) throw new Error(`${key}: ${b?.length ?? 'none'} numbers in the copy, ${a.length} in the file`);
    for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) throw new Error(`${key}[${i}]: ${b[i]} in the copy, ${a[i]} in the file`);
  }
  console.log(`wrote ${to}: ${(bytes.length / 1048576).toFixed(2)} MB (${taken} shapes taken out; ${before.size} attributes read back the same)`);
}

if (import.meta.url === `file://${process.argv[1]}`) await main();
