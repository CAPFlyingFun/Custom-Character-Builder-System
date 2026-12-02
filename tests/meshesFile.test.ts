import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import sharp from 'sharp';
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { MeshoptDecoder } from 'meshoptimizer';
import { parseGlb } from '../src/sarahlab/gameSkin/dressedFile';
import { simplifiedPart, writeMeshesGlb, type PartMaterial, type SkinnedPart } from '../src/sarahlab/gameSkin/meshesFile';

const container = new Uint8Array(readFileSync('public/models/game/sarah-game-8k.glb'));
const joints = parseGlb(container).json.skins[0].joints.length as number;
const identity = () => { const m = new Float32Array(joints * 16); for (let j = 0; j < joints; j++) for (let c = 0; c < 4; c++) m[j * 16 + c * 5] = 1; return m; };

function box(name: string, dx: number, prims: { material: number; tris: number[] }[]): SkinnedPart {
  const position = new Float32Array(8 * 3), normal = new Float32Array(8 * 3), uv = new Float32Array(8 * 2), colour = new Float32Array(8 * 3), j = new Uint16Array(8 * 4), w = new Float32Array(8 * 4);
  for (let v = 0; v < 8; v++) {
    position.set([dx + (v & 1), (v >> 1) & 1, (v >> 2) & 1], v * 3); normal.set([0, 1, 0], v * 3); uv.set([v / 8, (v & 1) * 0.5], v * 2);
    colour.set([v / 8, 0.25, 0.5], v * 3); j.set([v % joints, 1, 2, 3], v * 4); w.set([0.5, 0.25, 0.125, 0.125], v * 4);
  }
  return { name, position, normal, uv, colour, joints: j, weights: w, primitives: prims.map((p) => ({ index: Uint32Array.from(p.tris), material: p.material })) };
}
const png = () => sharp({ create: { width: 4, height: 4, channels: 3, background: { r: 200, g: 30, b: 30 } } }).png().toBuffer();
const mats = async (mime: 'image/png' | 'image/webp' = 'image/png'): Promise<PartMaterial[]> => [
  { name: 'knit', colour: [1, 1, 1, 1], roughness: 0.8, picture: { bytes: new Uint8Array(await png()), mimeType: mime }, vertexColours: true },
  { name: 'sole', colour: [0.1, 0.2, 0.3, 1], roughness: 0.4, metalness: 0.1 },
  { name: 'lace', colour: [0.9, 0.9, 0.9, 1], roughness: 0.6, doubleSided: false },
];
const parts = () => [box('shoeL', 0, [{ material: 0, tris: [0, 1, 2, 1, 3, 2] }, { material: 1, tris: [4, 5, 6] }]), box('shoeR', 3, [{ material: 2, tris: [0, 2, 4] }])];
const read = async (glb: Uint8Array) => { await MeshoptDecoder.ready; return new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.decoder': MeshoptDecoder }).readBinary(glb); };

describe('writeMeshesGlb', () => {
  it('writes two meshes on two sibling nodes sharing the container skin, and round-trips', async () => {
    const out = writeMeshesGlb(container, parts(), await mats(), identity(), { name: 'shoes', extras: { a: 1 } });
    const doc = await read(out);
    const root = doc.getRoot();
    const drawing = root.listNodes().filter((n) => n.getMesh());
    expect(drawing.map((n) => n.getName())).toEqual(['shoeL', 'shoeR']);
    expect(drawing.every((n) => n.getSkin() === root.listSkins()[0])).toBe(true);
    expect(drawing[0].getParentNode()).toBe(drawing[1].getParentNode());
    const origJoints = parseGlb(container).json.skins[0].joints.length;
    expect(root.listSkins()[0].listJoints().length).toBe(origJoints);
    expect(root.getAsset().extras).toEqual({ a: 1 });
    expect(parseGlb(out).json.asset.generator).toBe('Custom Character Builder System (meshesFile.ts)');

    const [mL, mR] = drawing.map((n) => n.getMesh()!);
    expect(mL.listPrimitives().length).toBe(2); expect(mR.listPrimitives().length).toBe(1);
    const [pa, pb] = mL.listPrimitives();
    expect(pa.getMaterial()!.getName()).toBe('knit'); expect(pb.getMaterial()!.getName()).toBe('sole');
    expect(mR.listPrimitives()[0].getMaterial()!.getName()).toBe('lace');
    expect(pa.getAttribute('POSITION')).toBe(pb.getAttribute('POSITION'));
    const src = parts()[0];
    expect([...pa.getAttribute('POSITION')!.getArray()!]).toEqual([...src.position]);
    expect([...pa.getAttribute('COLOR_0')!.getArray()!]).toEqual([...src.colour!]);
    expect([...pa.getAttribute('JOINTS_0')!.getArray()!]).toEqual([...src.joints]);
    expect([...pa.getAttribute('WEIGHTS_0')!.getArray()!]).toEqual([...src.weights]);
    expect([...pa.getIndices()!.getArray()!]).toEqual([0, 1, 2, 1, 3, 2]);
    expect(pa.getAttribute('TEXCOORD_0')).toBeTruthy();
    // the per-point colour only where the material takes it
    expect(pb.getAttribute('COLOR_0')).toBeNull();
    expect(mR.listPrimitives()[0].getAttribute('COLOR_0')).toBeNull();

    const knit = pa.getMaterial()!;
    expect(knit.getRoughnessFactor()).toBeCloseTo(0.8); expect(knit.getBaseColorFactor()).toEqual([1, 1, 1, 1]);
    expect(knit.getBaseColorTexture()!.getImage()!.length).toBeGreaterThan(0);
    expect(Buffer.from(knit.getBaseColorTexture()!.getImage()!).equals(Buffer.from(await png()))).toBe(true);
    expect(root.listTextures().length).toBe(1);
    expect(pb.getMaterial()!.getBaseColorFactor().map((x) => +x.toFixed(3))).toEqual([0.1, 0.2, 0.3, 1]);
    expect(pb.getMaterial()!.getMetallicFactor()).toBeCloseTo(0.1);
    expect(mR.listPrimitives()[0].getMaterial()!.getDoubleSided()).toBe(false);
    expect(knit.getDoubleSided()).toBe(true);
    // every other node of the container draws nothing
    expect(root.listMeshes().length).toBe(2);
  });

  it('lists EXT_texture_webp only when a webp picture is used', async () => {
    const withWebp = parseGlb(writeMeshesGlb(container, parts(), await mats('image/webp'), identity(), { name: 's' })).json;
    expect(withWebp.extensionsUsed).toContain('EXT_texture_webp');
    const without = parseGlb(writeMeshesGlb(container, parts(), await mats(), identity(), { name: 's' })).json;
    expect(without.extensionsUsed ?? []).not.toContain('EXT_texture_webp');
  });

  it('refuses what does not fit', async () => {
    const m = await mats();
    expect(() => writeMeshesGlb(container, parts(), m, new Float32Array(16), { name: 's' })).toThrow(/inverse binds/);
    const p = parts();
    expect(() => writeMeshesGlb(container, [{ ...p[0], normal: new Float32Array(9) }], m, identity(), { name: 's' })).toThrow(/normal/);
    expect(() => writeMeshesGlb(container, [{ ...p[0], weights: new Float32Array(4) }], m, identity(), { name: 's' })).toThrow(/weights/);
    expect(() => writeMeshesGlb(container, [{ ...p[0], primitives: [{ index: Uint32Array.of(0, 1, 99), material: 0 }] }], m, identity(), { name: 's' })).toThrow(/index/);
    expect(() => writeMeshesGlb(container, [{ ...p[0], primitives: [{ index: Uint32Array.of(0, 1, 2), material: 7 }] }], m, identity(), { name: 's' })).toThrow(/material/);
    expect(() => writeMeshesGlb(container, [], m, identity(), { name: 's' })).toThrow(/no parts/);
  });
});

describe('simplifiedPart', () => {
  it('keeps fewer triangles, only the points still used, every attribute with them, and each primitive its own', async () => {
    const { MeshoptSimplifier } = await import('meshoptimizer');
    await MeshoptSimplifier.ready;
    // a 41 x 41 sheet, curved, in two primitives (its left and right halves)
    const N = 41, position = new Float32Array(N * N * 3), normal = new Float32Array(N * N * 3), uv = new Float32Array(N * N * 2), colour = new Float32Array(N * N * 3), j = new Uint16Array(N * N * 4), w = new Float32Array(N * N * 4);
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const v = y * N + x; position.set([x / 40, y / 40, 0.05 * Math.sin(x / 10)], v * 3); normal.set([0, 0, 1], v * 3); uv.set([x / 40, y / 40], v * 2); colour.set([x / 40, 0, 0], v * 3); j.set([v % 7, 0, 0, 0], v * 4); w.set([1, 0, 0, 0], v * 4); }
    const left: number[] = [], right: number[] = [];
    for (let y = 0; y < N - 1; y++) for (let x = 0; x < N - 1; x++) { const a = y * N + x, quad = [a, a + 1, a + N, a + 1, a + N + 1, a + N]; (x < 20 ? left : right).push(...quad); }
    const part: SkinnedPart = { name: 'sheet', position, normal, uv, colour, joints: j, weights: w, primitives: [{ index: Uint32Array.from(left), material: 0 }, { index: Uint32Array.from(right), material: 1 }] };
    const s = simplifiedPart(part, 0.25, 0.01, MeshoptSimplifier.simplify as never);
    const tris = (p: SkinnedPart) => p.primitives.reduce((t, q) => t + q.index.length / 3, 0);
    expect(tris(s)).toBeLessThan(tris(part) * 0.5);
    expect(s.primitives.map((q) => q.material)).toEqual([0, 1]);
    const m = s.position.length / 3;
    expect(m).toBeLessThan(N * N);
    for (const q of s.primitives) for (const v of q.index) expect(v).toBeLessThan(m);
    for (const [a, k] of [[s.normal, 3], [s.uv!, 2], [s.colour!, 3], [s.joints, 4], [s.weights, 4]] as const) expect(a.length).toBe(m * k);
    // every point kept is one of the sheet's, its attributes with it
    for (let v = 0; v < m; v++) { const x = Math.round(s.position[v * 3] * 40); expect(s.colour![v * 3]).toBeCloseTo(x / 40, 5); expect(s.uv![v * 2]).toBeCloseTo(s.position[v * 3], 5); }
    // the halves still meet: the points on x = 0.5 used by the left half are used by the right
    const onSeam = (q: { index: Uint32Array }) => new Set([...q.index].filter((v) => Math.abs(s.position[v * 3] - 0.5) < 1e-6));
    expect([...onSeam(s.primitives[0])].sort()).toEqual([...onSeam(s.primitives[1])].sort());
  });
});
