// What she wears drawn onto a game skin, with a phone's memory in mind (SarahLabScene `stepGameDress`, storyBake.ts
// `UvBaker`): a seam pass kept for the points it draws alone lays back exactly as its own attribute had it, and a pass
// merged in a reused array merges as in a fresh one.
import { describe, expect, it } from 'vitest';
import { compactPass, layPass, mergeSeams, type SeamPass } from '../src/sarahlab/gameSkin/seams';

describe('a seam pass kept compact', () => {
  it('lays back as its own attribute had it (NaN as 0)', () => {
    const n = 500, uv = new Float32Array(n * 2).fill(NaN);
    let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i < n; i++) if (rnd() < 0.3) { uv[i * 2] = rnd(); uv[i * 2 + 1] = rnd() < 0.05 ? NaN : rnd(); }
    const pass: SeamPass = { triangles: new Uint32Array([0, 1, 2]), uv, piece: new Uint16Array([0]) };
    const c = compactPass(pass);
    const before = Float32Array.from(uv, (x) => (Number.isFinite(x) ? x : 0));
    const into = new Float32Array(n * 2).fill(9);
    expect(Array.from(layPass(c, into))).toEqual(Array.from(before));
    expect(c.pass.uv.length).toBe(0);
    expect(c.pass.triangles).toBe(pass.triangles);
    expect(c.verts.length).toBeLessThan(n);
  });
});

describe('mergeSeams in a reused array', () => {
  it('merges as in a fresh one, pass after pass', () => {
    const size = 32, n = 4;
    const uv = new Float32Array([0.1, 0.1, 0.9, 0.1, 0.1, 0.9, 0.9, 0.9]);
    const pass: SeamPass = { triangles: new Uint32Array([0, 1, 2, 1, 3, 2]), uv, piece: new Uint16Array([0, 1]) };
    const pixels = new Int16Array(size * size).fill(-1);
    for (let q = 0; q < size * size; q++) if ((q % size) < size / 2) pixels[q] = 0; else if ((q * 7) % 5 === 0) pixels[q] = 1;
    const pieceOf = new Map([[0, 0], [1, 1]]);
    const drawn = () => { const a = new Uint8Array(size * size * 4); for (let i = 0; i < a.length; i += 4) { a[i] = (i * 13) & 255; a[i + 3] = (i / 4) % 3 ? 255 : 0; } return a; };
    const empty = () => { const a = new Uint8Array(size * size * 4); for (let i = 0; i < a.length; i += 4) a[i + 3] = (i / 4) % 7 === 0 ? 255 : 0; return a; };
    const scratch = new Int32Array(size * size).fill(123);
    for (let k = 0; k < 3; k++) {
      const a = empty(), b = empty(), ca = empty(), cb = empty();
      const ta = mergeSeams(a, drawn(), pass, pixels, pieceOf, size, ca, drawn());
      const tb = mergeSeams(b, drawn(), pass, pixels, pieceOf, size, cb, drawn(), scratch);
      expect(tb).toBe(ta);
      expect(Buffer.from(b).equals(Buffer.from(a))).toBe(true);
      expect(Buffer.from(cb).equals(Buffer.from(ca))).toBe(true);
    }
    expect(n).toBe(4);
  });
});
