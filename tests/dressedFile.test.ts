/**
 * THE DRESSED GAME SKIN FILE: the dress pictures laid over a file's own as the room's shader lays them
 * (composeDressed*), and a .glb written with its pictures replaced and every other byte kept (replaceGlbImages).
 */
import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import sharp from 'sharp';
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { MeshoptDecoder } from 'meshoptimizer';
import { addMorphTarget, bothSidesLit, composeDressedColour, composeDressedNormal, composeDressedRoughness, readGlbImage, recolourHair, replaceGlbImages, replaceIndices, setDefaultWeights, setJointTransforms } from '../src/sarahlab/gameSkin/dressedFile';
import { copperAt, hairColourAt, hairRamp, hairTone } from '../src/sarahlab/hairColours';

const lin = (b: number) => { const c = b / 255; return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; };
const srgb = (l: number) => Math.round((l <= 0.0031308 ? l * 12.92 : 1.055 * l ** (1 / 2.4) - 0.055) * 255);
const px = (n: number, f: (i: number) => number[]) => { const a = new Uint8Array(n * 4); for (let i = 0; i < n; i++) a.set(f(i), i * 4); return a; };

describe('composers', () => {
  const size = 2, n = 4;
  const base = px(n, (i) => [10 + i * 50, 200 - i * 40, 90, 255]);
  it('colour: alpha 0 keeps the base, 255 gives the dress, half is mixed in linear light', () => {
    const dress = px(n, (i) => [[0, 0, 0, 0], [250, 20, 30, 255], [255, 0, 0, 128], [0, 0, 255, 128]][i]);
    const out = composeDressedColour(base, dress, size);
    expect([...out.slice(0, 4)]).toEqual([...base.slice(0, 3), 255]);
    for (let c = 0; c < 3; c++) expect(Math.abs(out[4 + c] - dress[4 + c])).toBeLessThanOrEqual(1);
    const a = 128 / 255;
    for (let c = 0; c < 3; c++) expect(out[8 + c]).toBe(srgb(lin(base[8 + c]) * (1 - a) + lin([255, 0, 0][c]) * a));
    expect(out[11]).toBe(255);
  });
  it('roughness: w 0 keeps, w 1 gives cover.g, R and B kept', () => {
    const cover = px(n, (i) => [[0, 99, 0, 255], [255, 77, 0, 0], [255, 77, 0, 255], [128, 40, 0, 255]][i]);
    const out = composeDressedRoughness(base, cover, size);
    expect([...out.slice(0, 4)]).toEqual([...base.slice(0, 4)]);
    expect([...out.slice(4, 8)]).toEqual([...base.slice(4, 8)]);
    expect(out[9]).toBe(77); expect(out[8]).toBe(base[8]); expect(out[10]).toBe(base[10]);
    const w = (128 / 255);
    expect(out[13]).toBe(Math.round(base[13] * (1 - w) + 40 * w));
  });
  it('normal: w 0 keeps, w 1 is flat, half is mixed and normalised; a different size reads the cover by nearest', () => {
    const nb = px(n, () => [200, 100, 180, 255]);
    const cover = px(n, (i) => [[0, 0, 0, 255], [255, 0, 0, 255], [128, 0, 0, 255], [0, 0, 0, 0]][i]);
    const out = composeDressedNormal(nb, cover, size);
    expect([...out.slice(0, 4)]).toEqual([...nb.slice(0, 4)]);
    for (const [c, v] of [[0, 128], [1, 128], [2, 255]]) expect(Math.abs(out[4 + c] - v)).toBeLessThanOrEqual(1);
    const w = 128 / 255, v = [200 / 255 * 2 - 1, 100 / 255 * 2 - 1, 180 / 255 * 2 - 1];
    const m = [v[0] * (1 - w), v[1] * (1 - w), v[2] * (1 - w) + w], l = Math.hypot(...m);
    for (let c = 0; c < 3; c++) expect(out[8 + c]).toBe(Math.round((m[c] / l + 1) / 2 * 255));
    const big = composeDressedNormal(px(16, () => [200, 100, 180, 255]), cover, size, 4);
    expect(big[(0 * 4 + 2) * 4 + 2]).toBeGreaterThan(200); // pixel (2,0) reads cover pixel (1,0): w 1
    expect(big[2]).toBe(180);                             // pixel (0,0) reads cover pixel (0,0): w 0
  });
});

const FILES = ['public/models/game/sarah-game-8k.glb', 'public/models/game/sarah-game-20k.glb', 'public/models/game/male-game-8k.glb', 'public/models/game/male-game-20k.glb'];

async function pictureSizes(file: string) {
  const glb = new Uint8Array(readFileSync(file));
  const sizes: Record<string, string> = {};
  for (const n of ['gameColour', 'gameNormal', 'gameRough']) {
    const im = readGlbImage(glb, n);
    const m = await sharp(Buffer.from(im.bytes)).metadata();
    sizes[n] = `${m.width}x${m.height} ${im.mimeType}`;
  }
  return sizes;
}

describe('the pictures of the four game skin files', () => {
  it('reports their sizes (and that the three are one size)', async () => {
    for (const f of FILES) {
      const s = await pictureSizes(f);
      console.log(f, JSON.stringify(s));
      const dims = Object.values(s).map((x) => x.split(' ')[0]);
      expect(dims.every((d) => d === dims[0])).toBe(true);
    }
  }, 60000);
});

async function readIt(bytes: Uint8Array) {
  await MeshoptDecoder.ready;
  const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.decoder': MeshoptDecoder });
  const doc = await io.readBinary(bytes);
  const prim = doc.getRoot().listMeshes()[0].listPrimitives()[0];
  const arr = (s: string) => Array.from(prim.getAttribute(s)!.getArray()!);
  return {
    attrs: ['POSITION', 'NORMAL', 'TEXCOORD_0', 'JOINTS_0', 'WEIGHTS_0'].map(arr),
    targets: prim.listTargets().map((t) => t.listAttributes().map((a) => a.getCount())),
    indices: Array.from(prim.getIndices()!.getArray()!),
  };
}
const jsonOf = (glb: Uint8Array) => {
  const dv = new DataView(glb.buffer, glb.byteOffset, glb.byteLength);
  return JSON.parse(new TextDecoder().decode(glb.subarray(20, 20 + dv.getUint32(12, true))));
};

describe.each(['public/models/game/sarah-game-8k.glb', 'public/models/game/male-game-20k.glb'])('replaceGlbImages on %s', (file) => {
  const glb = new Uint8Array(readFileSync(file));
  it('replaces pictures, keeps every other byte, and still reads', async () => {
    const png = new Uint8Array(await sharp({ create: { width: 64, height: 64, channels: 4, background: { r: 200, g: 30, b: 30, alpha: 1 } } }).png().toBuffer());
    const webp = new Uint8Array(await sharp({ create: { width: 32, height: 32, channels: 3, background: { r: 10, g: 200, b: 30 } } }).webp().toBuffer());
    const out = replaceGlbImages(glb, { gameColour: { bytes: png, mimeType: 'image/png' }, gameRough: { bytes: webp, mimeType: 'image/webp' } }, { dressed: true });
    console.log(file, 'before', glb.length, 'after', out.length);
    // (a)
    const c = readGlbImage(out, 'gameColour'), r = readGlbImage(out, 'gameRough'), nrm = readGlbImage(out, 'gameNormal');
    expect(Buffer.from(c.bytes).equals(Buffer.from(png))).toBe(true); expect(c.mimeType).toBe('image/png');
    expect(Buffer.from(r.bytes).equals(Buffer.from(webp))).toBe(true); expect(r.mimeType).toBe('image/webp');
    expect(Buffer.from(nrm.bytes).equals(Buffer.from(readGlbImage(glb, 'gameNormal').bytes))).toBe(true);
    // (b)
    const a = jsonOf(glb), b = jsonOf(out);
    const binOf = (g: Uint8Array) => { const dv = new DataView(g.buffer, g.byteOffset); const jl = dv.getUint32(12, true); return g.subarray(20 + jl + 8); };
    const ba = binOf(glb), bb = binOf(out);
    const imageViews = new Set(a.images.map((i: any) => i.bufferView));
    expect(b.bufferViews.length).toBe(a.bufferViews.length);
    a.bufferViews.forEach((va: any, i: number) => {
      if (imageViews.has(i)) return;
      const vb = b.bufferViews[i], ea = va.extensions?.EXT_meshopt_compression, eb = vb.extensions?.EXT_meshopt_compression;
      const [sa, la] = ea ? [ea.byteOffset, ea.byteLength] : [va.byteOffset ?? 0, va.byteLength];
      const [sb, lb] = eb ? [eb.byteOffset, eb.byteLength] : [vb.byteOffset ?? 0, vb.byteLength];
      expect(lb).toBe(la);
      expect(sb % 16).toBe(sa % 16);
      if (ea) expect({ ...eb, byteOffset: 0 }).toEqual({ ...ea, byteOffset: 0 });
      expect(Buffer.from(bb.subarray(sb, sb + lb)).equals(Buffer.from(ba.subarray(sa, sa + la)))).toBe(true);
    });
    expect(out.length % 4).toBe(0);
    expect(new DataView(out.buffer, out.byteOffset).getUint32(8, true)).toBe(out.length);
    // (c)
    const [x, y] = [await readIt(glb), await readIt(out)];
    expect(y.attrs).toEqual(x.attrs); expect(y.targets).toEqual(x.targets); expect(y.indices).toEqual(x.indices);
    // (d)
    const ti = b.images.findIndex((i: any) => i.name === 'gameColour');
    const tex = b.textures.find((t: any) => t.source === ti || t.extensions?.EXT_texture_webp?.source === ti);
    expect(tex.source).toBe(ti); expect(tex.extensions?.EXT_texture_webp).toBeUndefined();
    expect(b.extensionsUsed).toContain('EXT_texture_webp');
    const both = replaceGlbImages(glb, { gameColour: { bytes: png, mimeType: 'image/png' }, gameRough: { bytes: png, mimeType: 'image/png' } });
    const j = jsonOf(both);
    expect(j.extensionsUsed ?? []).not.toContain('EXT_texture_webp'); expect(j.extensionsRequired ?? []).not.toContain('EXT_texture_webp');
    expect(j.extensionsUsed).toContain('EXT_meshopt_compression');
    await readIt(both);
    // (e)
    expect(b.asset.extras).toEqual({ dressed: true });
    // (f)
    expect(() => replaceGlbImages(glb, { nope: { bytes: png, mimeType: 'image/png' } })).toThrow(/nope/);
    expect(() => replaceGlbImages(new Uint8Array(40), {})).toThrow(/GLB/);
  }, 120000);
});

describe('her hair and her shapes, written into the files', () => {
  it('recolours a hair picture as the hair\'s program draws it, its cut-out kept', () => {
    const tones = [0, 0.3, 0.65, 1], rgba = px(4, (i) => [...copperAt(tones[i]).map((c) => Math.round(c * 255)), [0, 90, 200, 255][i]]);
    const out = recolourHair(rgba, '#1a1a1a'), ramp = hairRamp('#1a1a1a');
    for (let i = 0; i < 4; i++) {
      const want = hairColourAt(hairTone([rgba[i * 4] / 255, rgba[i * 4 + 1] / 255, rgba[i * 4 + 2] / 255]), ramp).map(srgb);
      for (let c = 0; c < 3; c++) expect(Math.abs(out[i * 4 + c] - want[c])).toBeLessThanOrEqual(1);
      expect(out[i * 4 + 3]).toBe(rgba[i * 4 + 3]);
    }
    // a black is darker than her copper at every tone
    for (let i = 0; i < 4; i++) expect(out[i * 4]).toBeLessThan(rgba[i * 4]);
  });

  it('sets a mesh\'s default morph weights by name, keeping the file\'s own for a name not given', () => {
    const json = { meshes: [{ weights: [0.5, 0, 0], extras: { targetNames: ['belly', 'breast0', 'shape:nipples'] } }] };
    const r = setDefaultWeights(json, { belly: 0.25, 'shape:nipples': 0.4, 'face:jaw': 1 });
    expect(json.meshes[0].weights).toEqual([0.25, 0, 0.4]);
    expect(r.set.sort()).toEqual(['belly', 'shape:nipples']);
    expect(r.missing).toEqual(['face:jaw']);
  });

  it('lays her build on a file\'s own joints by name: translation and size, rotation the file\'s, a matrix node left and named', () => {
    const json = { nodes: [
      { name: 'Bone_001', translation: [0, 1, 0], rotation: [0, 0, 0.1, 0.995] },
      { name: 'Bone_002', translation: [0, 0.5, 0], scale: [1, 1, 1] },
      { name: 'Bone_003', matrix: [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0.2, 0, 1] },
      { name: 'Bone_004', translation: [0, 0.3, 0] },
      { name: 'mesh' },
    ] };
    const r = setJointTransforms(json, {
      Bone_001: { translation: [0, 1.02, 0], scale: [1, 1, 1] },
      Bone_002: { translation: [0, 0.5, 0], scale: [1.1, 1.1, 1.1] },
      Bone_003: { translation: [0, 0.25, 0], scale: [1, 1, 1] },
      Bone_004: { translation: [0, 0.3 + 1e-9, 0], scale: [1, 1, 1] },
      Bone_099: { translation: [0, 0, 0], scale: [1, 1, 1] },
    });
    expect(r.moved).toEqual(['Bone_001', 'Bone_002']);
    expect(r.matrix).toEqual(['Bone_003']);
    expect(r.missing).toEqual(['Bone_099']);
    expect(json.nodes[0]).toEqual({ name: 'Bone_001', translation: [0, 1.02, 0], rotation: [0, 0, 0.1, 0.995] });
    expect(json.nodes[1]).toEqual({ name: 'Bone_002', translation: [0, 0.5, 0], scale: [1.1, 1.1, 1.1] });
    expect(json.nodes[3]).toEqual({ name: 'Bone_004', translation: [0, 0.3, 0] });
    // the base model's build moves nothing: the file as it was
    const same = { nodes: [{ name: 'Bone_001', translation: [0, 1, 0] }] };
    expect(setJointTransforms(same, { Bone_001: { translation: [0, 1, 0], scale: [1, 1, 1] } }).moved).toEqual([]);
    expect(same.nodes[0]).toEqual({ name: 'Bone_001', translation: [0, 1, 0] });
  });

  it('writes a file with its JSON edited as it is written (the weights land in the file)', () => {
    const glb = new Uint8Array(readFileSync('public/models/hair/ponytail.glb'));
    const out = replaceGlbImages(glb, {}, undefined, (json) => { setDefaultWeights(json, { shorter: 0.6 }); });
    const n = new DataView(out.buffer).getUint32(12, true), json = JSON.parse(new TextDecoder().decode(out.subarray(20, 20 + n)));
    expect(json.meshes[0].weights).toEqual([0.6]);
    expect(readGlbImage(out, 'sarah-hair').bytes).toEqual(readGlbImage(glb, 'sarah-hair').bytes);
  });
});

describe('one more morph target on a game skin file (shape:asExported)', () => {
  it('a game skin\'s triangles replaced (her opening cut out of it) read back with gltf-transform, its points as they were', async () => {
    const glb = new Uint8Array(readFileSync('public/models/game/sarah-game-8k.glb'));
    await MeshoptDecoder.ready;
    const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.decoder': MeshoptDecoder });
    const before = (await io.readBinary(glb)).getRoot().listMeshes()[0].listPrimitives()[0];
    const all = before.getIndices()!.getArray()!, kept = Uint32Array.from(all.subarray(0, Math.floor(all.length / 6) * 3));
    const out = replaceIndices(glb, kept);
    const after = (await io.readBinary(out)).getRoot().listMeshes()[0].listPrimitives()[0];
    expect(Array.from(after.getIndices()!.getArray()!)).toEqual(Array.from(kept));
    expect(after.getAttribute('POSITION')!.getCount()).toBe(before.getAttribute('POSITION')!.getCount());
    expect(after.listTargets().length).toBe(before.listTargets().length);
    expect(readGlbImage(out, 'gameColour').bytes).toEqual(readGlbImage(glb, 'gameColour').bytes);
    expect(() => replaceIndices(glb, Uint32Array.of(0, 1, 1e7))).toThrow();
  });

  it('reads back with gltf-transform: the target, its name and weight, the rest of the file as it was', async () => {
    const glb = new Uint8Array(readFileSync('public/models/game/sarah-game-8k.glb'));
    const head = (g: Uint8Array) => { const n = new DataView(g.buffer, g.byteOffset).getUint32(12, true); return JSON.parse(new TextDecoder().decode(g.subarray(20, 20 + n))); };
    const was = head(glb), count = was.accessors[was.meshes[0].primitives[0].attributes.POSITION].count, targets = was.meshes[0].primitives[0].targets.length;
    const pos = new Float32Array(count * 3), nrm = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) { pos[i * 3 + 2] = i === 7 ? 0.25 : 0.001; nrm[i * 3] = 0.01; }
    const out = addMorphTarget(glb, { position: pos, normal: nrm }, 'shape:asExported', 1);
    const json = head(out), mesh = json.meshes[0];
    expect(mesh.primitives[0].targets.length).toBe(targets + 1);
    expect(mesh.extras.targetNames.at(-1)).toBe('shape:asExported');
    expect(mesh.extras.targetNames.length).toBe(targets + 1);
    expect(mesh.weights.length).toBe(targets + 1); expect(mesh.weights.at(-1)).toBe(1);
    expect(readGlbImage(out, 'gameColour').bytes).toEqual(readGlbImage(glb, 'gameColour').bytes);
    await MeshoptDecoder.ready;
    const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.decoder': MeshoptDecoder });
    const doc = await io.readBinary(out), prim = doc.getRoot().listMeshes()[0].listPrimitives()[0], t = prim.listTargets().at(-1)!;
    const e: number[] = [];
    t.getAttribute('POSITION')!.getElement(7, e); expect(e[2]).toBeCloseTo(0.25, 6);
    t.getAttribute('NORMAL')!.getElement(3, e); expect(e[0]).toBeCloseTo(0.01, 6);
    // and the file's own points read as they did
    const before = (await io.readBinary(glb)).getRoot().listMeshes()[0].listPrimitives()[0].getAttribute('POSITION')!;
    const a: number[] = [], b: number[] = []; before.getElement(100, a); prim.getAttribute('POSITION')!.getElement(100, b);
    expect(b).toEqual(a);
  }, 60000);
});

describe('a hairstyle drawn from both sides as the room lights it', () => {
  it('writes each triangle twice, the second turned round, and draws one side at a time; its points and picture as they were', async () => {
    const glb = new Uint8Array(readFileSync('public/models/hair/male/crew.glb'));
    await MeshoptDecoder.ready;
    const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.decoder': MeshoptDecoder });
    const doc0 = await io.readBinary(glb), before = doc0.getRoot().listMeshes()[0].listPrimitives()[0];
    expect(before.getMaterial()!.getDoubleSided()).toBe(true);
    const idx = Uint32Array.from(before.getIndices()!.getArray()!), n = idx.length;
    const out = bothSidesLit(glb, idx);
    const after = (await io.readBinary(out)).getRoot().listMeshes()[0].listPrimitives()[0];
    const got = after.getIndices()!.getArray()!;
    expect(got.length).toBe(2 * n);
    expect(Array.from(got.subarray(0, n))).toEqual(Array.from(idx));
    for (const t of [0, 3, n - 3]) expect([got[n + t], got[n + t + 1], got[n + t + 2]]).toEqual([idx[t], idx[t + 2], idx[t + 1]]);
    expect(after.getMaterial()!.getDoubleSided()).toBe(false);
    expect(after.getAttribute('POSITION')!.getCount()).toBe(before.getAttribute('POSITION')!.getCount());
    expect(after.listTargets().length).toBe(before.listTargets().length);
    expect(() => bothSidesLit(glb, Uint32Array.of(0, 1))).toThrow();
  });
});
