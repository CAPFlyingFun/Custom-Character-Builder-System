/**
 * A CLOTH GARMENT'S GAME FILE (gameSkin/clothFile.ts): its pieces laid in one picture, its bones from her skin under it,
 * its places taken back to her bind pose, its cut as the picture's alpha, and the .glb on her skeleton.
 */
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { createHash } from 'node:crypto';
import { bellyStates, clothClear, clothShapes, cutMask, easeToTop, maskAlpha, evenTargets, gridLayout, packPieces, skinBehind, skinDistances, spotsMixed, unskin, weightsFromBinding, writeClothGlb } from '../src/sarahlab/gameSkin/clothFile';
import { parseGlb } from '../src/sarahlab/gameSkin/dressedFile';

const OLD_HASH = '63be8d0511c2f8e0937486cd38290e212dc3987f4cf81ae2115bd740aa968b99';

describe('a cloth garment\'s game file', () => {
  it('lays its pieces side by side at one scale, a margin round each, inside the picture', () => {
    // two pieces in their own planes, overlapping there: a 0.6 x 0.8 m body and a 0.3 x 0.2 m sleeve
    const uv = Float32Array.from([0, 0, 0.6, 0, 0.6, 0.8, 0, 0.8, 0.1, 0.1, 0.4, 0.1, 0.4, 0.3, 0.1, 0.3]);
    const piece = Uint16Array.from([0, 0, 0, 0, 1, 1, 1, 1]), index = Uint32Array.from([0, 1, 2, 0, 2, 3, 4, 5, 6, 4, 6, 7]);
    const size = 256, { uv: out, scale, pieces } = packPieces(uv, piece, index, size, 4);
    expect(pieces).toBe(2);
    const m = 4 / size, box = (a: number) => { const xs = [0, 1, 2, 3].map((k) => out[(a + k) * 2]), ys = [0, 1, 2, 3].map((k) => out[(a + k) * 2 + 1]); return [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)]; };
    const A = box(0), B = box(4);
    for (const b of [A, B]) { expect(b[0]).toBeGreaterThanOrEqual(m - 1e-6); expect(b[1]).toBeGreaterThanOrEqual(m - 1e-6); expect(b[2]).toBeLessThanOrEqual(1 - m + 1e-6); expect(b[3]).toBeLessThanOrEqual(1 - m + 1e-6); }
    // one scale: each piece's size in the picture is its size in metres times it
    expect(A[2] - A[0]).toBeCloseTo(0.6 * scale, 6); expect(B[3] - B[1]).toBeCloseTo(0.2 * scale, 6);
    // apart, by two margins at least
    const apart = Math.max(B[0] - A[2], A[0] - B[2], B[1] - A[3], A[1] - B[3]);
    expect(apart).toBeGreaterThanOrEqual(2 * m - 1e-6);
    // and as large as it may be: side by side, the two fill the picture's width, four margins with them
    expect(scale).toBeCloseTo((1 - 4 * m) / 0.9, 4);
  });

  it('weighs each point\'s bones by where on her triangle it is bound', () => {
    // her three points: one wholly bone 2, one bone 3, one half 2 and half 5
    const J = Uint16Array.from([2, 0, 0, 0, 3, 0, 0, 0, 2, 5, 0, 0]), W = Float32Array.from([1, 0, 0, 0, 1, 0, 0, 0, 0.5, 0.5, 0, 0]);
    const tri = Uint32Array.from([0, 1, 2, 0, 1, 2]), bary = Float32Array.from([1, 0, 0, 0.25, 0.25, 0.5]);
    const { joints, weights } = weightsFromBinding(tri, bary, Uint32Array.from([0, 1, 1]), J, W, 6);
    expect([...joints.slice(0, 4)]).toEqual([2, 0, 0, 0]); expect([...weights.slice(0, 4)]).toEqual([1, 0, 0, 0]);
    // particle 1: bone 2 0.25 + 0.25 = 0.5, bone 3 0.25, bone 5 0.25
    const w = new Map<number, number>(); for (let k = 0; k < 4; k++) if (weights[4 + k]) w.set(joints[4 + k], weights[4 + k]);
    expect(w.get(2)).toBeCloseTo(0.5); expect(w.get(3)).toBeCloseTo(0.25); expect(w.get(5)).toBeCloseTo(0.25);
    expect([...joints.slice(8)]).toEqual([...joints.slice(4, 8)]);
    // a bone past her skeleton's is left out
    const cut = weightsFromBinding(tri, bary, Uint32Array.from([1]), J, W, 5);
    let s = 0; for (let k = 0; k < 4; k++) { expect(cut.joints[k]).not.toBe(5); s += cut.weights[k]; } expect(s).toBeCloseTo(1);
  });

  it('takes a point back to her bind pose: skinned again, it is where it hung', () => {
    // two bones' matrices (column-major): a turn and a carry, and a scale with a carry
    const c = Math.cos(0.7), s = Math.sin(0.7);
    const M = Float32Array.from([c, s, 0, 0, -s, c, 0, 0, 0, 0, 1, 0, 0.1, 0.2, 0.3, 1, 1.2, 0, 0, 0, 0, 0.9, 0, 0, 0, 0, 1.1, 0, -0.4, 0, 0.05, 1]);
    const bind = [0.3, 1.1, -0.2], w = [0.7, 0.3];
    const S = new Float64Array(16); for (let e = 0; e < 16; e++) S[e] = w[0] * M[e] + w[1] * M[16 + e];
    const now = [S[0] * bind[0] + S[4] * bind[1] + S[8] * bind[2] + S[12], S[1] * bind[0] + S[5] * bind[1] + S[9] * bind[2] + S[13], S[2] * bind[0] + S[6] * bind[1] + S[10] * bind[2] + S[14]];
    const back = unskin(Float32Array.from(now), Float32Array.from([0, 0, 1]), Uint16Array.from([0, 1, 0, 0]), Float32Array.from([0.7, 0.3, 0, 0]), M);
    for (let k = 0; k < 3; k++) expect(back.position[k]).toBeCloseTo(bind[k], 5);
    expect(Math.hypot(back.normal[0], back.normal[1], back.normal[2])).toBeCloseTo(1, 6);
    // a facing taken back and skinned again (by S⁻ᵀ) is the facing it had
    const n = back.normal, inv = (() => { const a = [[S[0], S[4], S[8]], [S[1], S[5], S[9]], [S[2], S[6], S[10]]]; const d = a[0][0] * (a[1][1] * a[2][2] - a[1][2] * a[2][1]) - a[0][1] * (a[1][0] * a[2][2] - a[1][2] * a[2][0]) + a[0][2] * (a[1][0] * a[2][1] - a[1][1] * a[2][0]);
      return [[(a[1][1] * a[2][2] - a[1][2] * a[2][1]) / d, (a[0][2] * a[2][1] - a[0][1] * a[2][2]) / d, (a[0][1] * a[1][2] - a[0][2] * a[1][1]) / d], [(a[1][2] * a[2][0] - a[1][0] * a[2][2]) / d, (a[0][0] * a[2][2] - a[0][2] * a[2][0]) / d, (a[0][2] * a[1][0] - a[0][0] * a[1][2]) / d], [(a[1][0] * a[2][1] - a[1][1] * a[2][0]) / d, (a[0][1] * a[2][0] - a[0][0] * a[2][1]) / d, (a[0][0] * a[1][1] - a[0][1] * a[1][0]) / d]]; })();
    const f = [0, 1, 2].map((r) => inv[0][r] * n[0] + inv[1][r] * n[1] + inv[2][r] * n[2]), fl = Math.hypot(...f);
    expect(f[0] / fl).toBeCloseTo(0, 5); expect(f[1] / fl).toBeCloseTo(0, 5); expect(f[2] / fl).toBeCloseTo(1, 5);
  });

  it('marks the pixels its cut leaves out', () => {
    // one triangle over the lower-left half of the picture, cut away where x is past the middle
    const uv = Float32Array.from([0, 0, 1, 0, 0, 1]), index = Uint32Array.from([0, 1, 2]), cut = Float32Array.from([0.5, -0.5, 0.5]);
    const size = 16, m = cutMask(uv, index, cut, size);
    expect(m[2 * size + 2]).toBe(1); // x 0.16: kept
    expect(m[1 * size + 12]).toBe(2); // x 0.78: cut away
    expect(m[14 * size + 14]).toBe(0); // in no triangle
    const whole = cutMask(uv, index, null, size);
    expect(whole[1 * size + 12]).toBe(1);
  });

  it('grows its alpha past its triangles: a gap among see-through triangles is see-through, a kept edge opaque', () => {
    // a hem as the tee's is: the kept cloth (rows 11 to 15), the row of triangles its cut line crosses see-through over it
    // (rows 8 to 10), and two of them poking further, see-through, with a gap between them in no triangle
    const size = 16, mask = new Uint8Array(size * size);
    for (let y = 8; y < size; y++) for (let x = 0; x < size; x++) mask[y * size + x] = y >= 11 ? 1 : 2;
    for (let y = 2; y < 8; y++) for (let x = 0; x < size; x++) {
      const inA = Math.abs(x - 3.5) <= (y - 2) * 0.6, inB = Math.abs(x - 12.5) <= (y - 2) * 0.6;
      if (inA || inB) mask[y * size + x] = 2;
    }
    const alpha = maskAlpha(mask, size);
    expect(mask[6 * size + 8]).toBe(0); // the gap between the two see-through triangles: in no triangle...
    expect(alpha[6 * size + 8]).toBe(0); // ...and see-through, as the triangles round it
    expect(alpha[0]).toBe(0); // the picture's corner over a see-through triangle
    expect(alpha[3 * size + 3]).toBe(0); // a see-through triangle
    expect(alpha[12 * size + 5]).toBe(255); // the kept band
    // a picture with a kept triangle alone: its margin opaque, everywhere
    const kept = new Uint8Array(size * size); kept[5 * size + 5] = 1;
    expect(maskAlpha(kept, size).every((a) => a === 255)).toBe(true);
    expect(maskAlpha(new Uint8Array(size * size), size).every((a) => a === 255)).toBe(true);
  });

  it('writes a .glb on her skeleton that reads back whole', () => {
    const container = new Uint8Array(readFileSync('public/models/game/sarah-game-8k.glb'));
    const { json: her } = parseGlb(container), joints = her.skins[0].joints.length;
    const mesh = {
      position: Float32Array.from([0, 1, 0, 0.1, 1, 0, 0, 1.1, 0.02]), normal: Float32Array.from([0, 0, 1, 0, 0, 1, 0, 0, 1]),
      uv: Float32Array.from([0, 0, 1, 0, 0, 1]), joints: Uint16Array.from([3, 0, 0, 0, 3, 4, 0, 0, 4, 0, 0, 0]),
      weights: Float32Array.from([1, 0, 0, 0, 0.5, 0.5, 0, 0, 1, 0, 0, 0]), index: Uint32Array.from([0, 1, 2]),
    };
    const ibm = new Float32Array(joints * 16); for (let j = 0; j < joints; j++) ibm.set([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, j, 0, 0, 1], j * 16);
    const picture = { bytes: Uint8Array.from([1, 2, 3, 4, 5]), mimeType: 'image/webp' as const };
    const glb = writeClothGlb(container, mesh, ibm, picture, { name: 'clothTee', roughness: 0.8, extras: { ccbs: { garment: 'tee' } } });
    expect(glb.length % 4).toBe(0);
    const { json, bin } = parseGlb(glb);
    expect(json.asset.version).toBe('2.0');
    expect(json.asset.extras.ccbs.garment).toBe('tee');
    expect(json.nodes.length).toBe(her.nodes.length);
    expect(json.nodes.filter((n: any) => n.mesh !== undefined).length).toBe(1);
    expect(json.skins[0].joints).toEqual(her.skins[0].joints);
    const read = (a: number, Ctor: any) => { const acc = json.accessors[a], v = json.bufferViews[acc.bufferView], size = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4, MAT4: 16 }[acc.type as string]!; return new Ctor(bin.slice(v.byteOffset, v.byteOffset + v.byteLength).buffer, 0, acc.count * size); };
    const prim = json.meshes[0].primitives[0];
    expect([...read(prim.attributes.POSITION, Float32Array)]).toEqual([...mesh.position]);
    expect([...read(prim.attributes.JOINTS_0, Uint16Array)]).toEqual([...mesh.joints]);
    expect([...read(prim.indices, Uint32Array)]).toEqual([0, 1, 2]);
    expect(json.accessors[prim.attributes.POSITION].min).toEqual([0, 1, 0]);
    expect(json.accessors[prim.attributes.POSITION].max[1]).toBeCloseTo(1.1);
    const binds = read(json.skins[0].inverseBindMatrices, Float32Array);
    expect(binds.length).toBe(joints * 16); expect(binds[5 * 16 + 12]).toBe(5);
    const im = json.bufferViews[json.images[0].bufferView];
    expect([...bin.slice(im.byteOffset, im.byteOffset + im.byteLength)]).toEqual([1, 2, 3, 4, 5]);
    expect(json.textures[0].extensions.EXT_texture_webp.source).toBe(0);
    expect(json.extensionsRequired).toEqual(['EXT_texture_webp']);
    expect(json.materials[0].alphaMode).toBe('MASK');
    for (const v of json.bufferViews) expect(v.byteOffset % 4).toBe(0);
    // none of the container's compression is claimed
    expect(JSON.stringify(json)).not.toContain('meshopt');
  });

  it('lays a skirt round her in one piece, its join at her back, no triangle across the picture', () => {
    const rows = 4, cols = 8, tris: number[] = [];
    for (let r = 0; r < rows - 1; r++) for (let c = 0; c < cols; c++) { const d = (c + 1) % cols, a = r * cols + c, b = r * cols + d; tris.push(a, a + cols, b, b, a + cols, b + cols); }
    const { uv, index, source } = gridLayout(rows, cols, tris, 0.01);
    expect(source.length).toBe(rows * cols + rows); // one column copied
    for (let t = 0; t < index.length; t += 3) { const us = [0, 1, 2].map((j) => uv[index[t + j] * 2]); expect(Math.max(...us) - Math.min(...us)).toBeLessThan(0.2); }
    // its front (column 0) is the middle of the picture; its back (column 4) at the edges
    expect(uv[0]).toBeCloseTo(0.01 + 0.5 * 0.98, 6);
    expect(uv[4 * 2]).toBeCloseTo(0.01, 6);
    // ring at v 0, hem at v 1
    expect(uv[1]).toBeCloseTo(0.01, 6); expect(uv[(3 * cols) * 2 + 1]).toBeCloseTo(0.99, 6);
    // each copy is the sheet's point it stands for
    for (let p = rows * cols; p < source.length; p++) expect(source[p] % cols).toBe(4);
  });

  it('eases a skirt\'s bones toward its top\'s down its length', () => {
    // two rows of one column: its top all bone 1 (her hips), its hem all bone 7 (her thigh)
    const J = Uint16Array.from([1, 0, 0, 0, 7, 0, 0, 0]), W = Float32Array.from([1, 0, 0, 0, 1, 0, 0, 0]);
    const e = easeToTop(J, W, 2, 1, 0.6);
    expect([...e.joints.slice(0, 4)]).toEqual([1, 0, 0, 0]); expect(e.weights[0]).toBeCloseTo(1);
    const w = new Map<number, number>(); for (let k = 0; k < 4; k++) if (e.weights[4 + k]) w.set(e.joints[4 + k], e.weights[4 + k]);
    expect(w.get(1)).toBeCloseTo(0.6); expect(w.get(7)).toBeCloseTo(0.4);
  });

  // a tiny skin of four points and a garment of three drawn points, each bound through a particle
  const tri = Uint32Array.from([0, 1, 2, 1, 2, 3]), bary = Float32Array.from([0.5, 0.5, 0, 0.2, 0.3, 0.5]), particleOf = Uint32Array.from([0, 1, 1]);
  const gp = Float32Array.from([0, 1, 0, 0.1, 1, 0, 0, 1.1, 0.02]), gn = Float32Array.from([0, 0, 1, 0, 0, 1, 0, 0, 1]);
  const belly = { name: 'belly', position: Float32Array.from([0, 0, 1, 0, 0, 2, 0, 0, 3, 0, 0, 4]), normal: Float32Array.from([0, 0.1, 0, 0, 0.1, 0, 0, 0.1, 0, 0, 0.1, 0]) };
  const tiny = { name: 'tiny', position: Float32Array.from([1e-7, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0]) };

  it('carries her shapes through the spot of her skin each point is bound to', () => {
    const { targets, base } = clothShapes(tri, bary, particleOf, gp, gn, [belly, tiny], { belly: 0.5 });
    expect(targets.map((t) => t.name)).toEqual(['belly']); // the shape that moves nothing is left out
    // particle 0: 0.5 x 1 + 0.5 x 2 = 1.5; particle 1: 0.2 x 2 + 0.3 x 3 + 0.5 x 4 = 3.3
    expect([...targets[0].position].filter((_, i) => i % 3 === 2).map((x) => +x.toFixed(5))).toEqual([1.5, 3.3, 3.3]);
    expect(targets[0].normal![1]).toBeCloseTo(0.1 * 1, 6);
    // the file with its weights at `at` is the garment as drawn
    for (let i = 0; i < gp.length; i++) expect(base[i] + 0.5 * targets[0].position[i]).toBeCloseTo(gp[i], 6);
  });

  it('keeps a shape only where it moves a point further than the least', () => {
    const big = { name: 'big', position: Float32Array.from([0, 0, 0.0002, 0, 0, 0.0002, 0, 0, 0, 0, 0, 0]) };
    expect(clothShapes(tri, bary, particleOf, gp, gn, [big], {}).targets.length).toBe(1);
    expect(clothShapes(tri, bary, particleOf, gp, gn, [big], {}, 0.001).targets.length).toBe(0);
    // no shape at a weight: the base is the garment, and its facing is not given
    const r = clothShapes(tri, bary, particleOf, gp, gn, [belly], {});
    expect([...r.base]).toEqual([...gp]); expect(r.baseNormal).toBeNull();
  });

  const container = () => new Uint8Array(readFileSync('public/models/game/sarah-game-8k.glb'));
  const small = () => {
    const joints = parseGlb(container()).json.skins[0].joints.length, ibm = new Float32Array(joints * 16); for (let j = 0; j < joints; j++) ibm.set([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, j, 0, 0, 1], j * 16);
    const mesh = { position: gp, normal: gn, uv: Float32Array.from([0, 0, 1, 0, 0, 1]), joints: Uint16Array.from([3, 0, 0, 0, 3, 4, 0, 0, 4, 0, 0, 0]), weights: Float32Array.from([1, 0, 0, 0, 0.5, 0.5, 0, 0, 1, 0, 0, 0]), index: Uint32Array.from([0, 1, 2]) };
    return { mesh, ibm, picture: { bytes: Uint8Array.from([1, 2, 3, 4, 5]), mimeType: 'image/webp' as const } };
  };

  it('writes no morph targets, and the same bytes as before, without any', () => {
    const { mesh, ibm, picture } = small(), o = { name: 'clothTee', roughness: 0.8 };
    const a = writeClothGlb(container(), mesh, ibm, picture, o), b = writeClothGlb(container(), mesh, ibm, picture, { ...o, targets: [], weights: [] });
    expect(Buffer.from(b).equals(Buffer.from(a))).toBe(true);
    // (the hash is of what the function wrote before targets existed, on these inputs)
    expect(createHash('sha256').update(a).digest('hex')).toBe(OLD_HASH);
  });

  it('writes her shapes as named morph targets with their weights, and reads back', () => {
    const { mesh, ibm, picture } = small(), r = clothShapes(tri, bary, particleOf, gp, gn, [belly], { belly: 0.5 });
    const glb = writeClothGlb(container(), { ...mesh, position: r.base, normal: r.baseNormal! }, ibm, picture, { name: 'clothTee', roughness: 0.8, targets: r.targets, weights: [0.5] });
    expect(glb.length % 4).toBe(0);
    const { json, bin } = parseGlb(glb), m = json.meshes[0], prim = m.primitives[0];
    expect(m.extras.targetNames).toEqual(['belly']); expect(m.weights).toEqual([0.5]);
    expect(prim.targets.length).toBe(1);
    const acc = json.accessors[prim.targets[0].POSITION], view = json.bufferViews[acc.bufferView];
    expect(acc.count).toBe(3); expect(acc.type).toBe('VEC3'); expect(acc.componentType).toBe(5126);
    expect(view.byteOffset % 4).toBe(0); expect(view.byteLength).toBe(36);
    const d = new Float32Array(bin.slice(view.byteOffset, view.byteOffset + view.byteLength).buffer);
    expect([...d]).toEqual([...r.targets[0].position]);
    expect(acc.min[2]).toBeCloseTo(1.5); expect(acc.max[2]).toBeCloseTo(3.3);
    expect(json.accessors[prim.targets[0].NORMAL].count).toBe(3);
    // the base position's own min and max are the base's
    expect(json.accessors[prim.attributes.POSITION].count).toBe(3);
  });

  // A loose garment under her shapes (a fault found 2026-12-01: the 20K's dressed tee, her belly set to 100% after EXPORT at
  // her 0%, had her bump through its middle -- a point hanging from her bust is bound to her breast's underside)
  describe('the skin behind a point that hangs off her', () => {
    // her skin a flat sheet in z = 0 facing +z (two triangles, counter-clockwise seen from +z), 1 by 1 about the middle
    const skinPos = Float32Array.from([-0.5, -0.5, 0, 0.5, -0.5, 0, 0.5, 0.5, 0, -0.5, 0.5, 0]);
    const skinTri = Uint32Array.from([0, 1, 2, 0, 2, 3]);
    it('finds where a line straight in from it meets her, and how far', () => {
      const r = skinBehind(Float32Array.from([0.1, 0.2, 0.05]), Float32Array.from([0, 0, 1]), skinPos, skinTri, 0.15);
      expect(r.dist[0]).toBeCloseTo(0.05, 6);
      const at = [0, 1, 2].map((k) => [0, 1, 2].reduce((s, c) => s + r.bary[c] * skinPos[r.tri[c] * 3 + k], 0));
      expect(at[0]).toBeCloseTo(0.1, 6); expect(at[1]).toBeCloseTo(0.2, 6); expect(at[2]).toBeCloseTo(0, 6);
    });
    it('finds none past its reach, behind her, or from inside her', () => {
      const far = skinBehind(Float32Array.from([0, 0, 0.3]), Float32Array.from([0, 0, 1]), skinPos, skinTri, 0.15);
      const outward = skinBehind(Float32Array.from([0, 0, 0.05]), Float32Array.from([0, 0, -1]), skinPos, skinTri, 0.15);
      const inside = skinBehind(Float32Array.from([0, 0, -0.05]), Float32Array.from([0, 0, -1]), skinPos, skinTri, 0.15);
      for (const r of [far, outward, inside]) { expect(r.dist[0]).toBe(Infinity); expect(r.bary[0] + r.bary[1] + r.bary[2]).toBe(0); }
    });
    it('takes the nearest of two layers of her (her bump before her back)', () => {
      const two = Float32Array.from([...skinPos, ...[-0.5, -0.5, -0.2, 0.5, -0.5, -0.2, 0.5, 0.5, -0.2, -0.5, 0.5, -0.2]]);
      const r = skinBehind(Float32Array.from([0, 0, 0.05]), Float32Array.from([0, 0, 1]), two, Uint32Array.from([4, 5, 6, 4, 6, 7, 0, 1, 2, 0, 2, 3]), 0.5);
      expect(r.dist[0]).toBeCloseTo(0.05, 6);
      expect(Math.max(...r.tri)).toBeLessThan(4);
    });
    it('mixes the spot it is bound to with the skin behind it, and keeps the first where there is none behind', () => {
      const m = spotsMixed(Uint32Array.from([0, 1, 2, 0, 1, 2]), Float32Array.from([1, 0, 0, 1, 0, 0]), Uint32Array.from([3, 4, 5, 0, 0, 0]), Float32Array.from([0, 1, 0, 0, 0, 0]), Float32Array.from([0.25, 1]));
      expect(Array.from(m.tri.subarray(0, 6))).toEqual([0, 1, 2, 3, 4, 5]);
      expect(Array.from(m.bary.subarray(0, 6))).toEqual([0.75, 0, 0, 0, 0.25, 0]);
      expect(Array.from(m.bary.subarray(6, 12))).toEqual([1, 0, 0, 0, 0, 0]);
    });
    it('carries her bump to a point hanging in front of it through the skin behind it, six of her points a point', () => {
      // her points 0..3 her bust's underside (a shape moves none of them), 4..6 her belly in front (the shape moves 4 cm out)
      const shape = { name: 'belly', position: Float32Array.from([0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0.04, 0, 0, 0.04, 0, 0, 0.04]) };
      const bound = clothShapes(Uint32Array.from([0, 1, 2]), Float32Array.from([1, 0, 0]), Uint32Array.from([0]), Float32Array.from([0, 0, 0.1]), Float32Array.from([0, 0, 1]), [shape], { belly: 0 });
      const behind = clothShapes(Uint32Array.from([0, 1, 2, 4, 5, 6]), Float32Array.from([0, 0, 0, 0.2, 0.3, 0.5]), Uint32Array.from([0]), Float32Array.from([0, 0, 0.1]), Float32Array.from([0, 0, 1]), [shape], { belly: 0 }, undefined, 6);
      expect(bound.targets.length).toBe(0);
      expect(behind.targets[0].position[2]).toBeCloseTo(0.04, 6);
    });
    it('evens a target over the garment\'s triangles, a step between two columns made a slope', () => {
      // a strip of 6 points, two rows of 3: the left column moved 1, the rest 0
      const t = { position: Float32Array.from([1, 0, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 0]), normal: null };
      evenTargets([t], Uint32Array.from([0, 1, 4, 0, 4, 3, 1, 2, 5, 1, 5, 4]), 6, 3, 0.5);
      expect(t.position[0]).toBeLessThan(1); expect(t.position[3]).toBeGreaterThan(0); expect(t.position[6]).toBeGreaterThan(0);
      expect(t.position[0]).toBeGreaterThan(t.position[3]); expect(t.position[3]).toBeGreaterThan(t.position[6]);
      expect(evenTargets([], [], 0, 3, 0.5)).toBeUndefined();
    });
    it('evens a seam\'s two copies as one point: no split along the seam', () => {
      // two pieces of two triangles each, sewn along points 1/4 and 2/5 (copies); the first piece moved 1, the second 0
      const t = { position: Float32Array.from([1, 0, 0, 1, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0]), normal: null };
      const index = Uint32Array.from([0, 1, 2, 3, 4, 5, 6, 4, 5]), weld = Uint32Array.from([0, 1, 2, 3, 1, 2, 4]);
      // (the copies come in differing: 1 and 0; welded they are evened from their mean and handed back the same)
      evenTargets([t], index, 7, 4, 0.5, weld);
      expect(t.position[3]).toBeCloseTo(t.position[12], 6); expect(t.position[6]).toBeCloseTo(t.position[15], 6);
      const loose = { position: Float32Array.from([1, 0, 0, 1, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0]), normal: null };
      evenTargets([loose], index, 7, 4, 0.5);
      expect(Math.abs(loose.position[3] - loose.position[12])).toBeGreaterThan(0.1);
    });
  });

  describe('kept out of her at her other sizes', () => {
    // her skin: a grid in the plane z = 0, 1 m square, 21 x 21 points, facing +z; a shape 'grow' lifts a bump 6 cm high in
    // its middle (a bell 15 cm wide), as her belly's shapes do
    const N = 21, skin = new Float32Array(N * N * 3), grow = new Float32Array(N * N * 3), skinIndex: number[] = [];
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      const i = y * N + x, px = x / (N - 1) - 0.5, py = y / (N - 1) - 0.5;
      skin[i * 3] = px; skin[i * 3 + 1] = py; grow[i * 3 + 2] = 0.06 * Math.exp(-(px * px + py * py) / (2 * 0.075 ** 2));
      if (x < N - 1 && y < N - 1) skinIndex.push(i, i + 1, i + N + 1, i, i + N + 1, i + N);
    }
    const skinWeld = Uint32Array.from({ length: N * N }, (_, i) => i);
    // the garment: a sheet 2 cm over her, 11 x 11 points over the middle 40 cm, no shape of its own yet
    const G = 11, sheet = new Float32Array(G * G * 3), sheetIndex: number[] = [];
    for (let y = 0; y < G; y++) for (let x = 0; x < G; x++) {
      const i = y * G + x; sheet[i * 3] = (x / (G - 1) - 0.5) * 0.4; sheet[i * 3 + 1] = (y / (G - 1) - 0.5) * 0.4; sheet[i * 3 + 2] = 0.02;
      if (x < G - 1 && y < G - 1) sheetIndex.push(i, i + 1, i + G + 1, i, i + G + 1, i + G);
    }
    const weld = Uint32Array.from({ length: G * G }, (_, i) => i);
    it('tells how far a point stands out of her skin, and behind it', () => {
      const r = skinDistances(Float32Array.from([0.1, 0.1, 0.03, 0.1, 0.1, -0.01, 3, 3, 3]), skin, skinIndex, skinWeld, 0.05);
      expect(r.d[0]).toBeCloseTo(0.03, 5); expect(r.facing[2]).toBeCloseTo(1, 5);
      expect(r.d[1]).toBeCloseTo(-0.01, 5);
      expect(r.d[2]).toBe(Infinity);
    });
    it('names her belly\'s sizes from her keys and their weights now', () => {
      const s = bellyStates(['belly200', 'belly150', 'belly'], { belly: 1 });
      expect(s.map((x) => x.label)).toEqual(['100%', 'belly200', 'belly150']);
      expect(s[0]).toEqual({ label: '100%', change: { belly: -1 }, into: ['belly'] });
      expect(s[1]).toEqual({ label: 'belly200', change: { belly: -1, belly200: 1 }, into: ['belly200'] });
      expect(bellyStates(['belly200', 'belly'], {}).map((x) => x.label)).toEqual(['belly200', 'belly']);
    });
    it('moves its shape so her bump does not come through it, and leaves it as it is where she is now', () => {
      const t = { name: 'grow', position: new Float32Array(G * G * 3) };
      const r = clothClear({ position: sheet, targets: [t], at: {}, index: sheetIndex, weld, skin, skinIndex, skinWeld, skinShapes: { grow }, states: bellyStates(['grow'], {}), unitsPerMetre: 1 });
      // now: as it was (its base its place, nothing on)
      expect(Array.from(r.base)).toEqual(Array.from(sheet));
      // her bump on: before, its middle 4 cm behind her skin; after, every point at least the gap (3 mm) off her, less the slack
      const skinOn = Float32Array.from(skin, (v, i) => v + grow[i]);
      expect(skinDistances(sheet, skinOn, skinIndex, skinWeld, 0.2).d[60]).toBeLessThan(-0.03);
      const after = Float32Array.from(sheet, (v, i) => v + t.position[i]);
      const d = skinDistances(after, skinOn, skinIndex, skinWeld, 0.2).d;
      expect(Math.min(...d)).toBeGreaterThan(0.003 - 0.0006);
      expect(r.states[0]).toMatchObject({ label: 'grow', left: 0 });
      expect(r.states[0].inside).toBeGreaterThan(0); expect(r.states[0].mostMm).toBeGreaterThan(40);
      // its corners, far from her bump, moved a little by the spreading, under a tenth of its middle
      expect(Math.hypot(t.position[0], t.position[1], t.position[2])).toBeLessThan(0.1 * r.states[0].mostMm / 1000);
    });
    it('gives the move at her 100% to the key on now, taken off as the key is', () => {
      // drawn with her bump on (grow 1 now: the sheet 2 cm over it everywhere), her 100% takes it off: her skin goes down
      // under the sheet, nothing comes through, nothing is moved
      const over = Float32Array.from(sheet), on = Float32Array.from(skin, (v, i) => v + grow[i]);
      for (let i = 0; i < G * G; i++) over[i * 3 + 2] = 0.02 + 0.06 * Math.exp(-(sheet[i * 3] ** 2 + sheet[i * 3 + 1] ** 2) / (2 * 0.075 ** 2));
      const t = { name: 'grow', position: new Float32Array(G * G * 3) };
      const r = clothClear({ position: over, targets: [t], at: { grow: 1 }, index: sheetIndex, weld, skin: on, skinIndex, skinWeld, skinShapes: { grow }, states: bellyStates(['grow'], { grow: 1 }), unitsPerMetre: 1 });
      expect(r.states.map((s) => s.label)).toEqual(['100%']);
      expect(r.states[0]).toMatchObject({ inside: 0, moved: 0, left: 0 });
      // her bump grown under the sheet at her 100% instead (drawn flat over her skin as it is, her key on now): it is given
      // to the key, taken off as the key is -- at 1 the sheet is where it was drawn, at 0 it is over the bump
      const flat = Float32Array.from(sheet), down = Float32Array.from(grow, (v) => -v);
      const t2 = { name: 'flat', position: new Float32Array(G * G * 3) };
      const r2 = clothClear({ position: flat, targets: [t2], at: { flat: 1 }, index: sheetIndex, weld, skin, skinIndex, skinWeld, skinShapes: { flat: down }, states: bellyStates(['flat'], { flat: 1 }), unitsPerMetre: 1 });
      expect(r2.states[0].left).toBe(0);
      const at100 = Float32Array.from(r2.base), skin100 = Float32Array.from(skin, (v, i) => v - down[i]);
      expect(Math.min(...skinDistances(at100, skin100, skinIndex, skinWeld, 0.2).d)).toBeGreaterThan(0.003 - 0.0006);
      for (let i = 0; i < flat.length; i++) expect(r2.base[i] + t2.position[i]).toBeCloseTo(flat[i], 6);
    });
  });
});
