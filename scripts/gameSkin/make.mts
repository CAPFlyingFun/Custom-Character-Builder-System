/**
 * THE GAME SKINS: her full skin laid over with a new, lighter one at each size asked for (Joshua, 2026-11-28: "add new
 * (procedural) skin over the existing skin... link it to the skeleton/old skin points"; of its sizes: "Yes to both" -- about
 * 8k points for crowds, about 20k for a main character).
 *   npx tsx scripts/gameSkin/make.mts [--points 8000,20000] [--rounds 12] [--out scripts/data/gameSkin]
 * Stage 1 (this file so far): her skin welded, her sizes worked out (`sizing.ts`), a start made by meshoptimizer and the
 * skin remeshed on her (`remesh.ts`), and how near it lies to her, read back: written as `<out>/skin-<n>.json`.
 */
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import sharp from 'sharp';
import { MeshoptEncoder, MeshoptSimplifier } from 'meshoptimizer';
import { cloneDocument, meshopt, prune, quantize } from '@gltf-transform/functions';
import { Api } from 'xatlasjs/dist/node/api.mjs';
import createXAtlasModule from 'xatlasjs/dist/node/xatlas.js';
import { BODY_FILE, gltfIo, JOINTS, loadBody } from '../preview/body.mjs';
import { SurfaceGrid } from '../../src/sarahlab/gameSkin/surfaceGrid';
import { remesh } from '../../src/sarahlab/gameSkin/remesh';
import { sizedFor } from '../../src/sarahlab/gameSkin/sizing';
import { findNipples, PART, regionShares, weld } from '../../src/sarahlab/gameSkin/weld';
import { encodeLink, gameLinkOf, linkValues, linkWeights, vertexNormals, type LinkPoint } from '../../src/sarahlab/gameSkin/link';
import { bake, tangents, type Picture } from '../../src/sarahlab/gameSkin/bake';

/** The game skin's picture, a side, by its points (GAME TUNING): a crowd's 1024, a main character's 2048. */
const PICTURE_SIDE = (points: number) => (points <= 10000 ? 1024 : 2048);
const SITE_OUT = arg2('site', 'public/models/game');
function arg2(name: string, fallback: string) { const i = process.argv.indexOf(`--${name}`); return i > 0 ? process.argv[i + 1] : fallback; }
const arg = (name: string, fallback: string) => { const i = process.argv.indexOf(`--${name}`); return i > 0 ? process.argv[i + 1] : fallback; };
const sizes = arg('points', '8000,20000').split(',').map(Number);
const rounds = Number(arg('rounds', '12'));
const out = arg('out', 'scripts/data/gameSkin');
mkdirSync(out, { recursive: true });

const t0 = Date.now();
const body = await loadBody({ picture: false });
const w = weld(body.rest, body.index, body.normal);
console.log(`her skin: ${body.rest.length / 3} points, ${w.pos.length / 3} places, ${w.index.length / 3} triangles`);

// her parts by the bone weighing most on a place: her head (her neck's bone and all under it), her hands (under her
// wrists), her feet (under her ankles)
const doc = await (await gltfIo()).read(BODY_FILE);
const joints = doc.getRoot().listSkins()[0].listJoints();
const under = (k: number, top: string) => { for (let x: any = joints[k]; x; x = x.getParentNode?.()) { if (x.getName() === top) return true; if (!joints.includes(x)) return false; } return false; };
const boneClass = joints.map((_, k) => (under(k, JOINTS.neck) ? PART.head : under(k, JOINTS.wristL) || under(k, JOINTS.wristR) ? PART.hand : under(k, JOINTS.ankleL) || under(k, JOINTS.ankleR) ? PART.foot : PART.body));
const part = new Uint8Array(w.pos.length / 3);
for (let p = 0; p < part.length; p++) {
  const v = w.pointAt[p], J = body.bones.joints, W = body.bones.weights;
  let best = 0; for (let k = 1; k < 4; k++) if (W[v * 4 + k] > W[v * 4 + best]) best = k;
  part[p] = boneClass[J[v * 4 + best]];
}
// her landmarks (rest metres, MEASURED off her file): her navel, the middle of what her navel's own shape moves; her nipples;
// her opening's middle (`birthAreaCentre`)
const mesh = doc.getRoot().listMeshes()[0], names: string[] = (mesh.getExtras() as { targetNames?: string[] })?.targetNames ?? [];
const flat = mesh.listPrimitives()[0].listTargets()[names.indexOf('navelFlat')]?.getAttribute('POSITION');
let navel: [number, number, number] | null = null;
if (flat) {
  const e: number[] = []; let x = 0, y = 0, z = 0, m = 0;
  for (let v = 0; v < flat.getCount(); v++) { flat.getElement(v, e); if (Math.hypot(e[0], e[1], e[2]) > 1e-6) { x += body.rest[v * 3]; y += body.rest[v * 3 + 1]; z += body.rest[v * 3 + 2]; m++; } }
  if (m) navel = [x / m, y / m, z / m];
}
// (her opening and the skin between her legs about it: her skin within 2 cm of her middle under her crotch's line and
// over her thighs' -- y 0.70 to 0.835, z -0.15 to -0.02: her lips hang to 0.76 m at her middle, MEASURED down her middle
// 2026-11-28 -- and its middle. `birthAreaCentre` reads the room's own frame, not this one)
let opening: [number, number, number] | null = null;
{ let x = 0, y = 0, z = 0, m = 0;
  for (let p = 0; p < w.pos.length / 3; p++) { const px = w.pos[p * 3], py = w.pos[p * 3 + 1], pz = w.pos[p * 3 + 2]; if (Math.abs(px - 0.0033) < 0.02 && py > 0.7 && py < 0.835 && pz > -0.15 && pz < -0.02) { x += px; y += py; z += pz; m++; } }
  if (m) opening = [x / m, y / m, z / m]; }
const marks = { navel, nipples: findNipples(w, part, 0.0033), opening };
console.log('landmarks', JSON.stringify(marks), 'parts', [0, 1, 2, 3].map((c) => part.filter((x) => x === c).length));
const region = { share: regionShares(w, part, marks) };

const surface = new SurfaceGrid(w.pos, w.index);
await MeshoptSimplifier.ready;
for (const points of sizes) {
  const t1 = Date.now();
  const sized = sizedFor({ pos: w.pos, index: w.index, normal: w.normal, region: region.share }, points);
  console.log(`\n== ${points} points: base edge ${(sized.length * 1000).toFixed(1)} mm, predicted ${Math.round(sized.predicted)}`);
  // (the sizes asked, times `scale`: an isotropic remesh lays its edges a little under the size asked, so it is run, its
  // points counted, the sizes scaled by the root of how far off it came, and run again from where it stands)
  let scale = 1;
  const sizeAt = (h: { tri: number; u: number; v: number; w: number }) => {
    const I = w.index, t = h.tri * 3;
    return scale * (h.u * sized.size[I[t]] + h.v * sized.size[I[t + 1]] + h.w * sized.size[I[t + 2]]);
  };
  // a start: her skin simplified to about the points wanted, its points hers
  const [startIndex] = MeshoptSimplifier.simplify(Uint32Array.from(w.index), Float32Array.from(w.pos), 3, Math.round(points * 2 * 3), 1, ['Prune'] as never);
  const used = new Int32Array(w.pos.length / 3).fill(-1), startPos: number[] = [];
  const reIndex = Array.from(startIndex, (v) => { if (used[v] < 0) { used[v] = startPos.length / 3; startPos.push(w.pos[v * 3], w.pos[v * 3 + 1], w.pos[v * 3 + 2]); } return used[v]; });
  console.log(`start: ${startPos.length / 3} points, ${reIndex.length / 3} triangles`);
  let skin = remesh(startPos, reIndex, { surface, sizeAt, rounds, progress: (r, p, t) => console.log(`  round ${r + 1}: ${p} points, ${t} triangles`) });
  for (let again = 0; again < 3; again++) {
    const got = skin.pos.length / 3;
    if (Math.abs(got / points - 1) < 0.04) break;
    scale *= Math.sqrt(got / points);
    console.log(`  ${got} points: sizes scaled by ${scale.toFixed(3)}`);
    skin = remesh(skin.pos, skin.index, { surface, sizeAt, rounds: Math.max(4, Math.round(rounds / 2)), progress: (r, p, t) => console.log(`  again ${r + 1}: ${p} points, ${t} triangles`) });
  }
  const report = quality(skin.pos, skin.index, sizeAt, skin.hits);
  // how near it lies to her: each of her points to the nearest of it
  const back = new SurfaceGrid(skin.pos, skin.index);
  const off: number[] = [], byPart: number[][] = [[], [], [], []];
  for (let v = 0; v < w.pos.length / 3; v += 1) { const h = back.closest(w.pos[v * 3], w.pos[v * 3 + 1], w.pos[v * 3 + 2], 0.05); const mm = h ? Math.sqrt(h.d2) * 1000 : 50; off.push(mm); byPart[part[v]].push(mm); }
  const pcts = (a: number[]) => { a.sort((x, y) => x - y); const q = (f: number) => a[Math.floor(f * (a.length - 1))].toFixed(2); return `p50 ${q(0.5)} p95 ${q(0.95)} p99 ${q(0.99)} most ${q(1)}`; };
  console.log(`  ${skin.pos.length / 3} points, ${skin.index.length / 3} triangles; her skin off it (mm): ${pcts(off)}`);
  ['body', 'head', 'hands', 'feet'].forEach((name, k) => console.log(`    ${name}: ${pcts(byPart[k])}`));
  // and how many of its points each part has
  const partOf = skin.hits.map((h) => part[w.index[h.tri * 3]]);
  console.log(`    its points by part: body ${partOf.filter((x) => x === 0).length}, head ${partOf.filter((x) => x === 1).length}, hands ${partOf.filter((x) => x === 2).length}, feet ${partOf.filter((x) => x === 3).length}`);
  console.log(`  quality: ${JSON.stringify(report)}`);
  console.log(`  ${((Date.now() - t1) / 1000).toFixed(1)} s`);
  writeFileSync(`${out}/skin-${points}.json`, JSON.stringify({ points, pos: Array.from(skin.pos, (x) => +x.toFixed(6)), index: Array.from(skin.index), link: skin.hits.map((h) => [h.tri, +h.u.toFixed(6), +h.v.toFixed(6), +h.w.toFixed(6)]) }));
  await stageTwo(points, skin.pos, skin.index, skin.hits);
}
console.log(`\ndone in ${((Date.now() - t0) / 1000).toFixed(1)} s`);

/** The skin's triangles' least angles and its points' edge counts, and its edges against the sizes asked. */
function quality(pos: Float64Array, index: Uint32Array, sizeAt: (h: never) => number, hits: unknown[]) {
  const angles: number[] = [], valence = new Map<number, number>(), ratio: number[] = [];
  const edges = new Set<number>();
  for (let t = 0; t < index.length; t += 3) {
    const p = [0, 1, 2].map((c) => [pos[index[t + c] * 3], pos[index[t + c] * 3 + 1], pos[index[t + c] * 3 + 2]]);
    let least = 180;
    for (let c = 0; c < 3; c++) {
      const a = p[c], b = p[(c + 1) % 3], d = p[(c + 2) % 3];
      const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = d[0] - a[0], vy = d[1] - a[1], vz = d[2] - a[2];
      const cos = (ux * vx + uy * vy + uz * vz) / (Math.hypot(ux, uy, uz) * Math.hypot(vx, vy, vz) || 1);
      least = Math.min(least, (Math.acos(Math.max(-1, Math.min(1, cos))) * 180) / Math.PI);
      const i = index[t + c], j = index[t + (c + 1) % 3], k = i < j ? i * 0x100000 + j : j * 0x100000 + i;
      if (!edges.has(k)) {
        edges.add(k); valence.set(i, (valence.get(i) ?? 0) + 1); valence.set(j, (valence.get(j) ?? 0) + 1);
        const want = 0.5 * ((sizeAt as (h: unknown) => number)(hits[i]) + (sizeAt as (h: unknown) => number)(hits[j]));
        ratio.push(Math.hypot(ux, uy, uz) / want);
      }
    }
    angles.push(least);
  }
  angles.sort((a, b) => a - b); ratio.sort((a, b) => a - b);
  const hist: Record<number, number> = {};
  for (const v of valence.values()) hist[v] = (hist[v] ?? 0) + 1;
  const q = (a: number[], f: number) => +a[Math.floor(f * (a.length - 1))].toFixed(2);
  return { leastAngle: { p1: q(angles, 0.01), p5: q(angles, 0.05), p50: q(angles, 0.5), least: q(angles, 0) }, edgeOverSize: { p5: q(ratio, 0.05), p50: q(ratio, 0.5), p95: q(ratio, 0.95) }, valence: hist };
}

// ================================================================ stage 2: its picture's layout, her numbers, her look, the file
async function stageTwo(points: number, restPos: Float64Array, restIndex: Uint32Array, hits: LinkPoint[]) {
  const t2 = Date.now(), side = PICTURE_SIDE(points);
  const prim = mesh.listPrimitives().find((p) => p.getMaterial()?.getName() === 'Material_0')!;
  const herIndex = body.index, link = hits;
  const floats = (a: { getCount(): number; getElement(i: number, e: number[]): number[] }, size: number) => { const o = new Float32Array(a.getCount() * size), e: number[] = []; for (let i = 0; i < a.getCount(); i++) { a.getElement(i, e); for (let c = 0; c < size; c++) o[i * size + c] = e[c]; } return o; };
  // her numbers on her file's own points: her place in her mesh's own units, her bones, her cover, her shapes
  const herLocal = floats(prim.getAttribute('POSITION')!, 3);
  const localPos = linkValues(link, herIndex, herLocal, 3);
  const restNormal = vertexNormals(restPos, restIndex), localNormal = vertexNormals(localPos, restIndex);
  const bones = linkWeights(link, herIndex, body.bones.joints, body.bones.weights, 255);
  const coverAt = prim.getAttribute('_CLOTH_COVER'), coverSize = coverAt ? coverAt.getElementSize() : 0;
  const cover = coverAt ? linkValues(link, herIndex, floats(coverAt, coverSize), coverSize) : null;
  const shapes = prim.listTargets().map((t) => ({
    pos: linkValues(link, herIndex, floats(t.getAttribute('POSITION')!, 3), 3),
    nrm: t.getAttribute('NORMAL') ? linkValues(link, herIndex, floats(t.getAttribute('NORMAL')!, 3), 3) : null,
  }));
  // its picture's layout (xatlas: the tool Godot lays its lightmaps by), larger pieces than its own default
  const XA = Api(createXAtlasModule);
  const wasm = createRequire(import.meta.url).resolve('xatlasjs/dist/node/xatlas.wasm');
  const xa: any = await new Promise((done) => { const a: any = new XA(() => done(a), (p: string, d: string) => (p === 'xatlas.wasm' ? wasm : d + p)); });
  xa.createAtlas();
  xa.addMesh(Uint16Array.from(restIndex), Float32Array.from(restPos), Float32Array.from(restNormal), null, undefined, true, false, 1);
  const atlas = xa.generateAtlas({ maxCost: 8, maxIterations: 4, normalSeamWeight: 4, roundnessWeight: 0.05 }, { resolution: side, padding: 4, bilinear: true, rotateCharts: true, bruteForce: false });
  const am = atlas.meshes[0], old: Uint16Array = am.oldIndexes, n = am.vertexCount, index = Uint32Array.from(am.index);
  const uv = Float32Array.from(am.vertex.coords1);
  xa.destroyAtlas();
  const pick = (src: ArrayLike<number>, size: number) => { const o = new Float32Array(n * size); for (let i = 0; i < n; i++) for (let c = 0; c < size; c++) o[i * size + c] = src[old[i] * size + c]; return o; };
  const R = { pos: pick(restPos, 3), normal: pick(restNormal, 3) };
  const tangent = tangents(R.pos, R.normal, uv, index);
  let charts = 0; { const parent = Int32Array.from({ length: n }, (_, i) => i); const find = (a: number): number => { while (parent[a] !== a) a = parent[a] = parent[parent[a]]; return a; }; for (let t = 0; t < index.length; t += 3) { parent[find(index[t + 1])] = find(index[t]); parent[find(index[t + 2])] = find(index[t]); } const roots = new Set<number>(); for (let i = 0; i < n; i++) roots.add(find(i)); charts = roots.size; }
  console.log(`  its picture: ${atlas.width} x ${atlas.height}, ${charts} pieces; ${n} points drawn (${points} places, its pieces' edges doubled)`);
  // her pictures, read
  const read = async (bytes: Buffer | Uint8Array): Promise<Picture> => { const { data, info } = await sharp(bytes).ensureAlpha().raw().toBuffer({ resolveWithObject: true }); return { width: info.width, height: info.height, data: new Uint8Array(data) }; };
  const normalMap = await read(prim.getMaterial()!.getNormalTexture()!.getImage()!);
  const pics = {
    colour: await read(readFileSync('public/models/skins/sarah-v2-skin-even-2048.webp')),
    rough: await read(readFileSync('public/models/skins/sarah-v2-skin-rough-2048.webp')),
    height: await read(readFileSync('public/models/skins/sarah-v2-skin-height-2048.png')),
    normalMap,
  };
  const baked = bake({ surface, index: herIndex, pos: body.rest, normal: body.normal, uv: body.uv }, { pos: R.pos, normal: R.normal, tangent, uv, index }, pics, side);
  console.log(`  baked at ${side}: her skin under each pixel p50 ${baked.offMm[0]} mm, p95 ${baked.offMm[1]}, most ${baked.offMm[2]}`);
  const png = (d: Uint8Array) => sharp(Buffer.from(d), { raw: { width: side, height: side, channels: 4 } }).removeAlpha().png({ compressionLevel: 9 }).toBuffer();
  const webp = (d: Uint8Array) => sharp(Buffer.from(d), { raw: { width: side, height: side, channels: 4 } }).removeAlpha().webp({ quality: 92 }).toBuffer();
  const [colourPng, normalPng, roughWebp, heightPng] = await Promise.all([webp(baked.colour), png(baked.normal), webp(baked.rough), png(baked.height)]);
  // the file: her file with her body's numbers put back as the game skin's, her worn parts left out, quantised and packed
  const game = cloneDocument(doc);
  const gRoot = game.getRoot(), gMesh = gRoot.listMeshes()[0];
  for (const p of gMesh.listPrimitives()) if (p.getMaterial()?.getName() !== 'Material_0') { gMesh.removePrimitive(p); p.dispose(); }
  const gPrim = gMesh.listPrimitives()[0], buffer = gRoot.listBuffers()[0];
  const acc = (array: Float32Array | Uint16Array | Uint8Array | Uint32Array, type: 'SCALAR' | 'VEC2' | 'VEC3' | 'VEC4', normalized = false) => game.createAccessor().setArray(array).setType(type).setNormalized(normalized).setBuffer(buffer);
  for (const sem of gPrim.listSemantics()) gPrim.setAttribute(sem, null);
  gPrim.setAttribute('POSITION', acc(pick(localPos, 3), 'VEC3'));
  gPrim.setAttribute('NORMAL', acc(pick(localNormal, 3), 'VEC3'));
  gPrim.setAttribute('TANGENT', acc(tangent, 'VEC4'));
  gPrim.setAttribute('TEXCOORD_0', acc(uv, 'VEC2'));
  { const j = new Uint16Array(n * 4), b = new Uint8Array(n * 4); for (let i = 0; i < n; i++) for (let c = 0; c < 4; c++) { j[i * 4 + c] = bones.joints[old[i] * 4 + c]; b[i * 4 + c] = bones.bytes[old[i] * 4 + c]; } gPrim.setAttribute('JOINTS_0', acc(j, 'VEC4')); gPrim.setAttribute('WEIGHTS_0', acc(b, 'VEC4', true)); }
  if (cover) gPrim.setAttribute('_CLOTH_COVER', acc(pick(cover, coverSize), (['SCALAR', 'VEC2', 'VEC3', 'VEC4'] as const)[coverSize - 1]));
  gPrim.setIndices(acc(index, 'SCALAR'));
  for (const t of gPrim.listTargets()) { gPrim.removeTarget(t); t.dispose(); }
  shapes.forEach((sh) => { const t = game.createPrimitiveTarget(); t.setAttribute('POSITION', acc(pick(sh.pos, 3), 'VEC3')); if (sh.nrm) t.setAttribute('NORMAL', acc(pick(sh.nrm, 3), 'VEC3')); gPrim.addTarget(t); });
  const mat = gPrim.getMaterial()!;
  const tex = (bytes: Buffer, mime: string, name: string) => game.createTexture(name).setImage(new Uint8Array(bytes)).setMimeType(mime);
  mat.setBaseColorTexture(tex(colourPng, 'image/webp', 'gameColour')).setNormalTexture(tex(normalPng, 'image/png', 'gameNormal')).setMetallicRoughnessTexture(tex(roughWebp, 'image/webp', 'gameRough'));
  await MeshoptEncoder.ready;
  await game.transform(prune(), quantize({ quantizePosition: 14, quantizeNormal: 10, quantizeTexcoord: 12, quantizeWeight: 8 }), meshopt({ encoder: MeshoptEncoder, level: 'medium' }));
  mkdirSync(SITE_OUT, { recursive: true });
  const name = `sarah-game-${Math.round(points / 1000)}k`;
  const bytes = await (await gltfIo()).registerDependencies({ 'meshopt.encoder': MeshoptEncoder }).writeBinary(game);
  writeFileSync(`${SITE_OUT}/${name}.glb`, bytes);
  writeFileSync(`${SITE_OUT}/${name}-height.png`, heightPng);
  // and its link to her, for the room (and a game) to carry her shape files and her shaped points over: each drawn point's
  // place, and each place's three points of her file and its weights on them (link.ts `encodeLink`)
  writeFileSync(`${SITE_OUT}/${name}-link.bin`, Buffer.from(encodeLink(gameLinkOf(link, herIndex, old))));
  console.log(`  wrote ${SITE_OUT}/${name}.glb: ${(bytes.length / 1048576).toFixed(2)} MB (${n} points, ${index.length / 3} triangles, ${shapes.length} shapes); ${((Date.now() - t2) / 1000).toFixed(1)} s`);
}
