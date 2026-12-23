/**
 * HER TRIANGLES ACROSS A SEAM OF THE GAME SKIN'S PICTURE (gameSkin/seams.ts): drawn once in each piece they touch, their
 * corners carried into that piece's layout; each point at one place a pass; a copy's pixels taken only where nothing is
 * drawn and the pixel is its own piece's or none's.
 */
import { describe, expect, it } from 'vitest';
import { coverageOf, fillByPiece, herPieces, layoutSlopes, mergePatch, mergeSeams, patchPasses, piecePixels, seamPasses, trianglesDrawn } from '../src/sarahlab/gameSkin/seams';
import type { HerUv } from '../src/sarahlab/gameSkin/dress';

/** Her skin as a flat sheet (x, y in metres, z 0), N x N points 1 cm apart; its left half laid out in piece 0, its right in piece 1, far apart in the picture. */
function sheet(N = 11) {
  const rest = new Float32Array(N * N * 3), uv = new Float32Array(N * N * 2), piece = new Uint16Array(N * N), index: number[] = [];
  const half = (N - 1) / 2;
  // each piece's layout: an affine map of the sheet (piece 1 turned a quarter and scaled, as an atlas may lay a piece)
  const layout = (p: number, x: number, y: number): [number, number] => (p === 0 ? [0.05 + x * 2, 0.1 + y * 2] : [0.9 - y * 3, 0.5 + (x - 0.05) * 3]);
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
    const v = j * N + i, x = i * 0.01, y = j * 0.01, p = i < half ? 0 : 1;
    rest.set([x, y, 0], v * 3); piece[v] = p; uv.set(layout(p, x, y), v * 2);
  }
  for (let j = 0; j + 1 < N; j++) for (let i = 0; i + 1 < N; i++) { const a = j * N + i; index.push(a, a + 1, a + N + 1, a, a + N + 1, a + N); }
  return { rest, h: { uv, piece } as HerUv, index: Uint32Array.from(index), layout, N };
}

describe('her triangles across a seam of the game skin\'s picture', () => {
  it('works out each piece\'s layout slope from her own triangles in it', () => {
    const s = sheet(), J = layoutSlopes(s.index, s.h, s.rest);
    const v0 = 2 * s.N + 1, v1 = 2 * s.N + 8;
    expect([...J.slice(v0 * 6, v0 * 6 + 6)].map((x) => +x.toFixed(4))).toEqual([2, 0, 0, 0, 2, 0]);
    expect([...J.slice(v1 * 6, v1 * 6 + 6)].map((x) => +x.toFixed(4))).toEqual([0, -3, 0, 3, 0, 0]);
  });

  it('draws each triangle across the seam in both pieces, its corners carried exactly by an even layout', () => {
    const s = sheet(), passes = seamPasses(s.index, s.h, s.rest);
    const across = (s.N - 1) * 2; // one column of quads straddles the seam
    // each straddling triangle drawn in both pieces; and each triangle beside the seam (a corner's neighbour across it) in the
    // piece across it as well
    const spans = (p: (typeof passes)[number], k: number) => new Set([0, 1, 2].map((c) => s.h.piece[p.triangles[k * 3 + c]])).size > 1;
    expect(passes.reduce((a, p) => a + [...p.piece].filter((_, k) => spans(p, k)).length, 0)).toBe(across * 2);
    expect(passes.reduce((a, p) => a + [...p.piece].filter((_, k) => !spans(p, k)).length, 0)).toBeGreaterThan(0);
    expect(passes.length).toBeGreaterThanOrEqual(2);
    for (const p of passes) for (let k = 0; k < p.piece.length; k++) for (let c = 0; c < 3; c++) {
      const v = p.triangles[k * 3 + c], want = s.layout(p.piece[k], s.rest[v * 3], s.rest[v * 3 + 1]);
      expect(p.uv[v * 2]).toBeCloseTo(want[0], 5);
      expect(p.uv[v * 2 + 1]).toBeCloseTo(want[1], 5);
    }
  });

  it('never asks a point for two places in one pass', () => {
    const s = sheet(15), passes = seamPasses(s.index, s.h, s.rest);
    for (const p of passes) {
      const at = new Map<number, number>();
      for (let k = 0; k < p.piece.length; k++) for (let c = 0; c < 3; c++) {
        const v = p.triangles[k * 3 + c];
        if (at.has(v)) expect(at.get(v)).toBe(p.piece[k]); else at.set(v, p.piece[k]);
      }
    }
  });

  it('tells the pieces of the picture apart, and her pieces as its', () => {
    // the game skin: two squares far apart in the picture, with no point shared
    const uv = Float32Array.from([0.1, 0.1, 0.4, 0.1, 0.4, 0.4, 0.1, 0.4, 0.6, 0.6, 0.9, 0.6, 0.9, 0.9, 0.6, 0.9]);
    const index = Uint32Array.from([0, 1, 2, 0, 2, 3, 4, 5, 6, 4, 6, 7]);
    const { pixels, pieces } = piecePixels(uv, index, 32);
    expect(pieces).toBe(2);
    expect(pixels[8 * 32 + 8]).toBe(0);
    expect(pixels[24 * 32 + 24]).toBe(1);
    expect(pixels[16 * 32 + 16]).toBe(-1);
    const h = { uv: Float32Array.from([0.2, 0.2, 0.3, 0.3, 0.7, 0.7]), piece: Uint16Array.from([7, 7, 3]) } as HerUv;
    expect([...herPieces(h, pixels, 32)]).toEqual([[7, 0], [3, 1]]);
  });

  it('takes a copy\'s pixel only where nothing is drawn and the pixel is its piece\'s or none\'s', () => {
    const size = 8, pixels = new Int16Array(size * size).fill(-1);
    for (let x = 0; x < 4; x++) for (let y = 0; y < size; y++) pixels[y * size + x] = 0; // left half: piece 0
    const into = new Uint8Array(size * size * 4), pass = new Uint8Array(size * size * 4).fill(200);
    into[(1 * size + 1) * 4 + 3] = 255; // one pixel of piece 0 drawn already
    // a copy in her piece 5 (the picture's piece 0) covering the whole picture
    const p = { triangles: Uint32Array.from([0, 1, 2, 0, 2, 3]), uv: Float32Array.from([0, 0, 1, 0, 1, 1, 0, 1]), piece: Uint16Array.from([5, 5]) };
    const taken = mergeSeams(into, pass, p, pixels, new Map([[5, 0]]), size);
    expect(into[(1 * size + 1) * 4]).toBe(0); // drawn already: kept
    expect(into[(2 * size + 2) * 4]).toBe(200); // its own piece: taken
    expect(into[(2 * size + 6) * 4]).toBe(200); // no piece: taken
    expect(taken).toBe(size * size - 1);
    // the same copy as piece 1's: none of piece 0's pixels
    const into2 = new Uint8Array(size * size * 4);
    mergeSeams(into2, pass, p, pixels, new Map([[5, 1]]), size);
    expect(into2[(2 * size + 2) * 4]).toBe(0);
    expect(into2[(2 * size + 6) * 4]).toBe(200);
  });

  it('grows what is drawn over its own piece\'s holes and the margin, never into a neighbour\'s', () => {
    // two pieces side by side with no margin: piece 0 drawn in red but for a hole by its edge, piece 1 drawn in blue but for its left column
    const size = 8, pixels = new Int16Array(size * size).fill(-1), rgba = new Uint8Array(size * size * 4), cover = new Uint8Array(size * size * 4);
    for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
      const q = y * size + x;
      if (y === 7) continue; // the bottom row: margin
      pixels[q] = x < 4 ? 0 : 1;
      const hole = (x === 3 && y >= 2 && y <= 4) || x === 4;
      if (hole) continue;
      rgba.set(x < 4 ? [255, 0, 0, 255] : [0, 0, 255, 255], q * 4); cover.set([x < 4 ? 10 : 20, 0, 0, 255], q * 4);
    }
    const filled = fillByPiece(rgba, pixels, size, 2, cover);
    expect(filled).toBeGreaterThan(0);
    for (const y of [2, 3, 4]) expect([...rgba.slice((y * size + 3) * 4, (y * size + 3) * 4 + 4)]).toEqual([255, 0, 0, 255]); // its own red, not the blue beside it
    for (let y = 0; y < 7; y++) expect([...rgba.slice((y * size + 4) * 4, (y * size + 4) * 4 + 4)]).toEqual([0, 0, 255, 255]); // piece 1's column from piece 1
    expect(cover[(3 * size + 3) * 4]).toBe(10);
    expect(rgba[(7 * size + 0) * 4 + 3]).toBe(255); // the margin filled from what is next to it
  });

  it('patches a triangle of the game skin nothing was drawn in with her triangles over it, laid out by its own layout', () => {
    const s = sheet(11);
    // the game skin: one triangle over the middle of the sheet (rest units), laid out in a corner of the picture nothing of hers reaches
    const g = { rest: Float32Array.from([0.02, 0.02, 0, 0.08, 0.02, 0, 0.02, 0.08, 0]), uv: Float32Array.from([0.6, 0.05, 0.9, 0.05, 0.6, 0.35]), index: Uint32Array.from([0, 1, 2]) };
    const size = 64, cov = coverageOf(s.index, s.h, seamPasses(s.index, s.h, s.rest), size), drawn = trianglesDrawn(g, cov, size);
    expect(drawn[0]).toBe(0);
    const passes = patchPasses(s.index, s.rest, g, drawn);
    expect(passes.length).toBe(1);
    const p = passes[0];
    expect(p.piece.length).toBeGreaterThan(10);
    // a corner's place: the game triangle's layout (u = 0.6 + 5 (x - 0.02), v = 0.05 + 5 (y - 0.02))
    for (const v of p.triangles) { expect(p.uv[v * 2]).toBeCloseTo(0.6 + 5 * (s.rest[v * 3] - 0.02), 5); expect(p.uv[v * 2 + 1]).toBeCloseTo(0.05 + 5 * (s.rest[v * 3 + 1] - 0.02), 5); }
    // laid in only inside its own pixels
    const into = new Uint8Array(size * size * 4), pass = new Uint8Array(size * size * 4).fill(90);
    const taken = mergePatch(into, pass, p, g, size);
    let inside = 0; for (let q = 0; q < size * size; q++) if (into[q * 4 + 3]) inside++;
    expect(taken).toBe(inside);
    expect(into[(4 * size + 4) * 4 + 3]).toBe(0);
    expect(into[(Math.floor(0.1 * size) * size + Math.floor(0.65 * size)) * 4 + 3]).toBe(90);
  });
});
