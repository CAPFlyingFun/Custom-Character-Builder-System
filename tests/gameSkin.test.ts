import { describe, expect, it } from 'vitest';
import { SurfaceGrid } from '../src/sarahlab/gameSkin/surfaceGrid';
import { remesh } from '../src/sarahlab/gameSkin/remesh';
import { weld } from '../src/sarahlab/gameSkin/weld';
import { decodeLink, encodeLink, GameFollow, gameLinkOf, linkValues, linkWeights, turnedFacing, vertexNormals, type LinkPoint } from '../src/sarahlab/gameSkin/link';
import { bake, sample, tangents } from '../src/sarahlab/gameSkin/bake';
import { sizedFor } from '../src/sarahlab/gameSkin/sizing';

/** A unit sphere of `rings` x `segs` (a closed surface, outward winding, its poles single points). */
function sphere(rings: number, segs: number, r = 1): { pos: number[]; index: number[] } {
  const pos: number[] = [0, r, 0], index: number[] = [];
  for (let i = 1; i < rings; i++) for (let j = 0; j < segs; j++) {
    const th = (Math.PI * i) / rings, ph = (2 * Math.PI * j) / segs;
    pos.push(r * Math.sin(th) * Math.cos(ph), r * Math.cos(th), r * Math.sin(th) * Math.sin(ph));
  }
  pos.push(0, -r, 0);
  const at = (i: number, j: number) => 1 + (i - 1) * segs + (j % segs), bottom = pos.length / 3 - 1;
  for (let j = 0; j < segs; j++) index.push(0, at(1, j + 1), at(1, j));
  for (let i = 1; i < rings - 1; i++) for (let j = 0; j < segs; j++) index.push(at(i, j), at(i, j + 1), at(i + 1, j), at(i, j + 1), at(i + 1, j + 1), at(i + 1, j));
  for (let j = 0; j < segs; j++) index.push(at(rings - 1, j), at(rings - 1, j + 1), bottom);
  return { pos, index };
}

describe('the game skin: its surface, its remesh, its link', () => {
  const S = sphere(24, 48);

  it('finds the closest point of her skin, and keeps to skin that faces its way', () => {
    const g = new SurfaceGrid(S.pos, S.index);
    // outward winding: every triangle faces away from the middle
    for (let t = 0; t < S.index.length / 3; t += 37) {
      const a = S.index[t * 3] * 3;
      expect(g.faceNormal[t * 3] * S.pos[a] + g.faceNormal[t * 3 + 1] * S.pos[a + 1] + g.faceNormal[t * 3 + 2] * S.pos[a + 2]).toBeGreaterThan(0);
    }
    const hit = g.closest(0, 0, 1.5)!;
    expect(Math.hypot(hit.x, hit.y, hit.z)).toBeGreaterThan(0.99);
    expect(hit.z).toBeGreaterThan(0.99);
    expect(hit.u + hit.v + hit.w).toBeCloseTo(1, 9);
    // from inside near its front, skin facing (within 18 degrees) toward -z is the far side's only: the nearest of it is
    // the rim of that cap, never the near side
    const back = g.closest(0, 0, 0.9, Infinity, [0, 0, -1], 0.95)!;
    expect(back.z).toBeLessThan(-0.9);
    expect(g.faceNormal[back.tri * 3 + 2]).toBeLessThan(-0.95);
    // nothing within a reach that holds none of it
    expect(g.closest(0, 0, 3, 0.5)).toBeNull();
  });

  it('remeshes a surface to about the size asked, every point on it', () => {
    const g = new SurfaceGrid(S.pos, S.index);
    const out = remesh(S.pos, S.index, { surface: g, sizeAt: () => 0.25, rounds: 6 });
    const n = out.pos.length / 3;
    // a sphere's area over an equilateral triangle's of side 0.25, two triangles a point: some 230 points
    expect(n).toBeGreaterThan(120);
    expect(n).toBeLessThan(400);
    for (let p = 0; p < n; p++) expect(Math.hypot(out.pos[p * 3], out.pos[p * 3 + 1], out.pos[p * 3 + 2])).toBeGreaterThan(0.985);
    // closed: every edge between two triangles
    const edges = new Map<string, number>();
    for (let t = 0; t < out.index.length; t += 3) for (let k = 0; k < 3; k++) {
      const a = out.index[t + k], b = out.index[t + ((k + 1) % 3)], key = a < b ? `${a},${b}` : `${b},${a}`;
      edges.set(key, (edges.get(key) ?? 0) + 1);
    }
    expect([...edges.values()].every((c) => c === 2)).toBe(true);
    expect(out.hits.length).toBe(n);
  });

  it('welds her copies into one place each, her triangles kept in order', () => {
    // a square of two triangles drawn with its diagonal's two points doubled
    const rest = [0, 0, 0, 1, 0, 0, 1, 1, 0, 0, 0, 0, 1, 1, 0, 0, 1, 0], index = [0, 1, 2, 3, 4, 5], normal = Array(18).fill(0).map((_, i) => (i % 3 === 2 ? 1 : 0));
    const w = weld(rest, index, normal);
    expect(w.pos.length / 3).toBe(4);
    expect(Array.from(w.index)).toEqual([0, 1, 2, 0, 2, 3]);
    expect(Array.from(w.placeOf)).toEqual([0, 1, 2, 0, 2, 3]);
  });

  it('carries her numbers and her bones to each place, its bytes summing to 255', () => {
    const index = [0, 1, 2];
    const link: LinkPoint[] = [{ tri: 0, u: 0.5, v: 0.25, w: 0.25 }, { tri: 0, u: 0, v: 0, w: 1 }];
    expect(Array.from(linkValues(link, index, [0, 0, 0, 4, 0, 0, 0, 8, 0], 3))).toEqual([1, 2, 0, 0, 8, 0]);
    const joints = [0, 1, 0, 0, 2, 3, 0, 0, 4, 5, 6, 7], weights = [0.5, 0.5, 0, 0, 0.9, 0.1, 0, 0, 0.4, 0.3, 0.2, 0.1];
    const b = linkWeights(link, index, joints, weights);
    for (let p = 0; p < 2; p++) expect(b.bytes[p * 4] + b.bytes[p * 4 + 1] + b.bytes[p * 4 + 2] + b.bytes[p * 4 + 3]).toBe(255);
    // the first place: bones 0 (0.25), 1 (0.25), 2 (0.225) and 4 (0.1) are its four heaviest, 0 and 1 first
    expect(Array.from(b.joints.slice(0, 4)).sort()).toEqual([0, 1, 2, 4]);
    expect(Array.from(b.joints.slice(4, 8))).toEqual([4, 5, 6, 7]);
  });

  it('writes its link as a file and reads it back; follows her points; keeps a doubled edge one facing', () => {
    // her: two triangles of a square in z = 0; the game skin: the same square, its diagonal's places drawn twice
    const her = [0, 0, 0, 1, 0, 0, 1, 1, 0, 0, 1, 0], herIndex = [0, 1, 2, 0, 2, 3];
    const hits: LinkPoint[] = [{ tri: 0, u: 1, v: 0, w: 0 }, { tri: 0, u: 0, v: 1, w: 0 }, { tri: 0, u: 0, v: 0, w: 1 }, { tri: 1, u: 0, v: 0, w: 1 }];
    const placeOf = [0, 1, 2, 0, 2, 3], drawnIndex = [0, 1, 2, 3, 4, 5];
    const link = gameLinkOf(hits, herIndex, placeOf);
    const back = decodeLink(encodeLink(link));
    expect(Array.from(back.placeOf)).toEqual(placeOf);
    expect(Array.from(back.corners)).toEqual(Array.from(link.corners));
    expect(Array.from(back.weights)).toEqual(Array.from(link.weights));
    expect(() => decodeLink(new ArrayBuffer(16))).toThrow();
    // (a link of the first kind, with no carries, reads as one whose carries are none)
    const first = new ArrayBuffer(16 + 6 * 4 + 4 * 24), fh = new Uint32Array(first, 0, 4); fh.set([0x314c5347, 6, 4, 0]);
    expect(Array.from(decodeLink(first).offsets)).toEqual(new Array(12).fill(0));
    const follow = new GameFollow(back, drawnIndex), pos = new Float32Array(18), nrm = new Float32Array(18);
    // her square bent along its diagonal: its corner 3 lifted
    const bent = her.slice(); bent[11] = 1;
    follow.follow(bent, pos, nrm);
    expect(Array.from(pos.slice(15, 18))).toEqual([0, 1, 1]);
    // the diagonal's two copies (drawn 0 and 3, 2 and 4) stand at one place with one facing
    for (const [a, b] of [[0, 3], [2, 4]]) for (let k = 0; k < 3; k++) { expect(pos[a * 3 + k]).toBe(pos[b * 3 + k]); expect(nrm[a * 3 + k]).toBeCloseTo(nrm[b * 3 + k], 6); }
    expect(Math.hypot(nrm[0], nrm[1], nrm[2])).toBeCloseTo(1, 6);
    // the nearest corner's own number, never a blend
    const out = new Float32Array(6);
    follow.nearest([10, 11, 12, 13], 1, out);
    expect(Array.from(out)).toEqual([10, 11, 12, 10, 12, 13]);
  });

  it('turns its facing as hers turns: its own where it was laid, hers turned by the same where she is shaped another way', () => {
    // her: the square in z = 0, facing +z; the game skin's own facing where it was laid, tipped 20 degrees toward +x
    const herIndex = [0, 1, 2, 0, 2, 3], herN = [0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1];
    const hits: LinkPoint[] = [{ tri: 0, u: 1, v: 0, w: 0 }, { tri: 0, u: 0, v: 1, w: 0 }, { tri: 0, u: 0, v: 0, w: 1 }, { tri: 1, u: 0, v: 0, w: 1 }];
    const a = (20 * Math.PI) / 180, own = [Math.sin(a), 0, Math.cos(a)];
    const turns = new Float32Array(12); for (let p = 0; p < 4; p++) for (let c = 0; c < 3; c++) turns[p * 3 + c] = own[c] - [0, 0, 1][c];
    const link = { ...gameLinkOf(hits, herIndex, [0, 1, 2, 3]), turns };
    const back = decodeLink(encodeLink(link));
    expect(Array.from(back.turns!)).toEqual(Array.from(turns));
    // (a link before its turns reads as one with none, and is followed over its own triangles)
    expect(decodeLink(encodeLink(gameLinkOf(hits, herIndex, [0, 1, 2, 3]))).turns).toBeNull();
    const out = new Float32Array(12);
    turnedFacing(back, herN, null, out);
    for (let p = 0; p < 4; p++) for (let c = 0; c < 3; c++) expect(out[p * 3 + c]).toBeCloseTo(own[c], 6);
    // her facing turned down 40 degrees (a crease her shape makes between its points): its facing turns with it
    const b = (-40 * Math.PI) / 180, down = [0, Math.sin(b), Math.cos(b)], herDown = [...down, ...down, ...down, ...down];
    turnedFacing(back, herDown, null, out);
    expect(out[1]).toBeLessThan(-0.55);
    // and through the follow: its own triangles say +z, its facing follows hers
    const her = [0, 0, 0, 1, 0, 0, 1, 1, 0, 0, 1, 0], pos = new Float32Array(12), nrm = new Float32Array(12);
    new GameFollow(back, [0, 1, 2, 0, 2, 3]).follow(her, pos, nrm, null, { normal: herDown });
    expect(nrm[1]).toBeCloseTo(out[1], 6);
    // and by a share of the way from its own: none, its own (+z); half, between
    new GameFollow(back, [0, 1, 2, 0, 2, 3]).follow(her, pos, nrm, null, { normal: herDown, share: 0 });
    expect(nrm[2]).toBeCloseTo(1, 6);
    new GameFollow(back, [0, 1, 2, 0, 2, 3]).follow(her, pos, nrm, null, { normal: herDown, share: [0.5, 0.5, 0.5, 0.5] });
    expect(nrm[1]).toBeLessThan(0); expect(nrm[1]).toBeGreaterThan(out[1]);
    new GameFollow(decodeLink(encodeLink(gameLinkOf(hits, herIndex, [0, 1, 2, 3]))), [0, 1, 2, 0, 2, 3]).follow(her, pos, nrm, null, { normal: herDown });
    expect(nrm[2]).toBeCloseTo(1, 6);
    // where its turn from her is great (a finger's closed side), its own facing is kept: here +z, its own triangles'
    const great = new Float32Array(12); for (let p = 0; p < 4; p++) great.set([1, 0, -1], p * 3);
    new GameFollow({ ...link, turns: great }, [0, 1, 2, 0, 2, 3]).follow(her, pos, nrm, null, { normal: herN });
    expect(nrm[2]).toBeCloseTo(1, 6);
  });

  it('carries a place off her own triangles by its carry', () => {
    const her = [0, 0, 0, 1, 0, 0, 0, 1, 0];
    const link = gameLinkOf([{ tri: 0, u: 1 / 3, v: 1 / 3, w: 1 / 3 }, { tri: 0, u: 1, v: 0, w: 0 }, { tri: 0, u: 0, v: 1, w: 0 }], [0, 1, 2], [0, 1, 2], [0, 0, 0.5, 0, 0, 0, 0, 0, 0]);
    const back = decodeLink(encodeLink(link));
    expect(Array.from(back.offsets)).toEqual(Array.from(link.offsets));
    const pos = new Float32Array(9), nrm = new Float32Array(9);
    new GameFollow(back, [0, 1, 2]).follow(her, pos, nrm);
    expect(pos[0]).toBeCloseTo(1 / 3, 6); expect(pos[2]).toBeCloseTo(0.5, 6);
  });

  it('sizes no finer than a floor where one is set, however tightly she curves', () => {
    const S2 = sphere(16, 32, 0.01), n = S2.pos.length / 3, normal = S2.pos.map((x) => x / 0.01);
    const free = sizedFor({ pos: S2.pos, index: S2.index, normal, region: new Float64Array(n).fill(1) }, 200);
    const held = sizedFor({ pos: S2.pos, index: S2.index, normal, region: new Float64Array(n).fill(1), floor: new Float64Array(n).fill(1) }, 200);
    // a 1 cm ball: its curvature makes its share 0.9; held to 1 its size per share is the length itself
    expect(held.size[0]).toBeCloseTo(held.length, 9);
    expect(free.size[0]).toBeCloseTo(0.9 * free.length, 3);
  });

  it('gives up her shape\'s detail where it is told to, keeping her normal map\'s', () => {
    // her: a square in z = 0 facing +z; the game skin: the same square tilted 30 degrees about x; her normal map flat
    const flat = { width: 1, height: 1, data: new Uint8Array([128, 128, 255, 255]) }, grey = { width: 1, height: 1, data: new Uint8Array([128, 128, 128, 255]) };
    const herPos = [0, 0, 0, 1, 0, 0, 1, 1, 0, 0, 1, 0], herIdx = [0, 1, 2, 0, 2, 3], herN = Array(12).fill(0).map((_, i) => (i % 3 === 2 ? 1 : 0));
    const full = (keep?: number[]) => ({ surface: new SurfaceGrid(herPos, herIdx), index: herIdx, pos: herPos, normal: herN, uv: [0, 0, 1, 0, 1, 1, 0, 1], keep });
    const c = Math.cos(Math.PI / 6), sn = Math.sin(Math.PI / 6);
    const gPos = [0, 0, 0, 1, 0, 0, 1, c, sn * 0.01, 0, c, sn * 0.01], gN = Array(4).fill([0, -sn, c]).flat(), gUv = [0, 0, 1, 0, 1, 1, 0, 1], gIdx = [0, 1, 2, 0, 2, 3];
    const game = { pos: gPos, normal: gN, uv: gUv, index: gIdx, tangent: tangents(gPos, gN, gUv, gIdx) };
    const pics = { colour: grey, normalMap: flat, rough: grey, height: grey };
    const all = bake(full(), game, pics, 8, 0), none = bake(full([0, 0, 0, 0]), game, pics, 8, 0);
    const mid = (4 * 8 + 4) * 4;
    // kept, her +z facing written in the tilted skin's frame (green off its middle); given up, straight out of it
    expect(Math.abs(all.normal[mid + 1] - 128)).toBeGreaterThan(40);
    expect(Math.abs(none.normal[mid + 1] - 128)).toBeLessThan(3);
    expect(none.normal[mid + 2]).toBeGreaterThan(250);
  });

  it('draws the closing round a finger\'s side in its own look where the game skin lies nearer it than her own skin', () => {
    const grey = { width: 1, height: 1, data: new Uint8Array([128, 128, 128, 255]) }, flatN = { width: 1, height: 1, data: new Uint8Array([128, 128, 255, 255]) };
    // her: a 4 cm square in z = 0; the closing: a strip over its middle a millimetre over her, red; the game skin 2 mm over her
    const herPos = [0, 0, 0, 0.04, 0, 0, 0.04, 0.04, 0, 0, 0.04, 0], herIdx = [0, 1, 2, 0, 2, 3], herN = Array(12).fill(0).map((_, i) => (i % 3 === 2 ? 1 : 0));
    const fillPos = [0.016, 0, 0.001, 0.024, 0, 0.001, 0.024, 0.04, 0.001, 0.016, 0.04, 0.001], fillIdx = [0, 1, 2, 0, 2, 3];
    const fill = { surface: new SurfaceGrid(fillPos, fillIdx), index: fillIdx, normal: herN, look: Array(4).fill([1, 0, 0, 0.5]).flat(), rough: 0.4 };
    const gPos = herPos.map((x, i) => (i % 3 === 2 ? 0.002 : x)), gIdx = [0, 1, 2, 0, 2, 3], gUv = [0, 0, 1, 0, 1, 1, 0, 1];
    const game = { pos: gPos, normal: herN, uv: gUv, index: gIdx, tangent: tangents(gPos, herN, gUv, gIdx) };
    const out = bake({ surface: new SurfaceGrid(herPos, herIdx), index: herIdx, pos: herPos, normal: herN, uv: [0, 0, 1, 0, 1, 1, 0, 1], fill }, game, { colour: grey, normalMap: flatN, rough: grey, height: grey }, 10, 0);
    const px = (x: number, y: number) => (y * 10 + x) * 4;
    expect(Array.from(out.colour.slice(px(5, 5), px(5, 5) + 3))).toEqual([255, 0, 0]);
    expect(out.rough[px(5, 5)]).toBe(Math.round(0.4 * 255));
    expect(out.height[px(5, 5)]).toBe(128);
    expect(Array.from(out.colour.slice(px(1, 5), px(1, 5) + 3))).toEqual([128, 128, 128]);
  });

  it('leaves her normal map off where a triangle of the game skin bridges a hollow of hers', () => {
    const grey = { width: 1, height: 1, data: new Uint8Array([128, 128, 128, 255]) }, tilted = { width: 1, height: 1, data: new Uint8Array([200, 128, 200, 255]) };
    // her: a 5 cm square folded down a centimetre along its middle (y = 2.5 cm); the game skin: the flat square over it
    const d = 0.05, herPos = [0, 0, 0, d, 0, 0, d, d / 2, -0.01, 0, d / 2, -0.01, d, d, 0, 0, d, 0], herIdx = [0, 1, 2, 0, 2, 3, 3, 2, 4, 3, 4, 5];
    const herN = vertexNormals(herPos, herIdx), uv = [0, 0, 1, 0, 1, 0.5, 0, 0.5, 1, 1, 0, 1];
    const full = (pos: number[]) => ({ surface: new SurfaceGrid(pos, herIdx), index: herIdx, pos, normal: vertexNormals(pos, herIdx), uv, span: Array(6).fill(1) });
    const gPos = [0, 0, 0.0005, d, 0, 0.0005, d, d, 0.0005, 0, d, 0.0005], gN = Array(4).fill([0, 0, 1]).flat(), gUv = [0, 0, 1, 0, 1, 1, 0, 1], gIdx = [0, 1, 2, 0, 2, 3];
    const game = { pos: gPos, normal: gN, uv: gUv, index: gIdx, tangent: tangents(gPos, gN, gUv, gIdx) };
    const pics = { colour: grey, normalMap: tilted, rough: grey, height: grey };
    const folded = bake(full(herPos), game, pics, 8, 0), lying = bake(full(herPos.map((x, i) => (i % 3 === 2 ? 0 : x))), game, pics, 8, 0);
    expect(herN.length).toBe(18);
    const mid = (4 * 8 + 4) * 4;
    // over the fold: straight out of the game skin; lying on her: her normal map's tilt
    expect(folded.folded).toBe(4);
    expect(Math.abs(folded.normal[mid] - 128)).toBeLessThan(3);
    expect(folded.normal[mid + 2]).toBeGreaterThan(250);
    expect(lying.folded).toBe(0);
    expect(Math.abs(lying.normal[mid] - 128)).toBeGreaterThan(30);
  });

  it('lays a picture and its tangents as glTF has them', () => {
    const pic = { width: 2, height: 1, data: new Uint8Array([0, 0, 0, 255, 255, 255, 255, 255]) }, s = new Float64Array(4);
    sample(pic, 0.5, 0.5, s);
    expect(s[0]).toBeGreaterThan(0.3); expect(s[0]).toBeLessThan(0.7);
    // a square in z = 0, u along x and v along y: its tangent +x, its bitangent (N x T) w along +v
    const t = tangents([0, 0, 0, 1, 0, 0, 1, 1, 0, 0, 1, 0], [0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1], [0, 0, 1, 0, 1, 1, 0, 1], [0, 1, 2, 0, 2, 3]);
    expect(t[0]).toBeCloseTo(1, 5); expect(t[3]).toBe(1);
    expect(Array.from(vertexNormals([0, 0, 0, 1, 0, 0, 0, 1, 0], [0, 1, 2]))).toEqual([0, 0, 1, 0, 0, 1, 0, 0, 1]);
  });
});
