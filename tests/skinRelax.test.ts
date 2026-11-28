import { describe, expect, it } from 'vitest';
import { ironFolds, relaxAlongSkin, relaxMeshOf } from '../src/actor/skinRelax';

/** a flat sheet of N x N points 1 apart in x and y (z 0), two triangles a square; `copy` adds a seam's copy of each
 * point on the middle column (as her texture's seams have) */
function sheet(N: number, copy = false) {
  const pos: number[] = [], index: number[] = [], id = (x: number, y: number) => y * N + x;
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) pos.push(x, y, 0);
  const mid = Math.floor(N / 2), copies = new Map<number, number>();
  if (copy) for (let y = 0; y < N; y++) { copies.set(id(mid, y), pos.length / 3); pos.push(mid, y, 0); }
  // (the triangles right of the middle column use its copies)
  const at = (x: number, y: number) => (copy && x === mid ? copies.get(id(x, y))! : id(x, y));
  for (let y = 0; y + 1 < N; y++) for (let x = 0; x + 1 < N; x++) {
    const right = x >= mid, p = (xx: number, yy: number) => (right ? at(xx, yy) : id(xx, yy));
    index.push(p(x, y), p(x + 1, y), p(x + 1, y + 1), p(x, y), p(x + 1, y + 1), p(x, y + 1));
  }
  return { pos: Float32Array.from(pos), index, N };
}

describe('her skin relaxed along itself (skinRelax.ts)', () => {
  it('welds a seam\'s copies into one point', () => {
    const s = sheet(5, true), m = relaxMeshOf(s.pos, s.index, () => true);
    expect(m.keys).toBe(25);
    expect(m.keyOf[2]).toBe(m.keyOf[25]); // (the middle column's first point and its copy)
    // a point inside the sheet has six neighbours (two triangles a square, one diagonal)
    expect(m.nbStart[12 + 1] - m.nbStart[12]).toBe(6);
  });

  it('shares a stretched row out over the points round it, along the sheet, and the held points stay', () => {
    const N = 9, s = sheet(N), m = relaxMeshOf(s.pos, s.index, () => true);
    // posed: every row above the middle carried 4 further up (one row of edges 5 long)
    const posed = new Float64Array(m.keys * 3), shaped = new Float64Array(m.keys * 3), share = new Float32Array(m.keys);
    for (let i = 0; i < N * N; i++) {
      const k = m.keyOf[i], x = s.pos[i * 3], y = s.pos[i * 3 + 1];
      shaped.set([x, y, 0], k * 3); posed.set([x, y > 4 ? y + 4 : y, 0], k * 3);
      // (its top row and its bottom row held)
      share[k] = y === 0 || y === N - 1 ? 0 : 1;
    }
    const before = Float64Array.from(posed);
    const most = (P: Float64Array) => { let w = 0; for (let k = 0; k < m.keys; k++) for (let o = m.nbStart[k]; o < m.nbStart[k + 1]; o++) { const j = m.nb[o]; w = Math.max(w, Math.hypot(P[j * 3] - P[k * 3], P[j * 3 + 1] - P[k * 3 + 1]) / Math.hypot(shaped[j * 3] - shaped[k * 3], shaped[j * 3 + 1] - shaped[k * 3 + 1])); } return w; };
    relaxAlongSkin(m, posed, shaped, share, 400, 0.8);
    expect(most(before)).toBeCloseTo(5, 5);
    expect(most(posed)).toBeLessThan(2); // (12 tall where it was 8: shared out over its rows)
    for (let k = 0; k < m.keys; k++) {
      expect(posed[k * 3 + 2]).toBeCloseTo(0, 9); // (never out of the sheet)
      if (!share[k]) for (let c = 0; c < 3; c++) expect(posed[k * 3 + c]).toBe(before[k * 3 + c]);
    }
  });

  it('leaves an edge within its slack of its own length as it is', () => {
    const N = 7, s = sheet(N), m = relaxMeshOf(s.pos, s.index, () => true);
    const posed = new Float64Array(m.keys * 3), shaped = new Float64Array(m.keys * 3), share = new Float32Array(m.keys).fill(1);
    // stretched a fifth across the whole sheet: inside a slack of 1.3
    for (let i = 0; i < N * N; i++) { const k = m.keyOf[i]; shaped.set([s.pos[i * 3], s.pos[i * 3 + 1], 0], k * 3); posed.set([s.pos[i * 3] * 1.2, s.pos[i * 3 + 1], 0], k * 3); }
    const before = Float64Array.from(posed);
    expect(relaxAlongSkin(m, posed, shaped, share, 50, 0.8, { lo: 0.7, hi: 1.3 })).toBe(0);
    expect(Array.from(posed)).toEqual(Array.from(before));
  });

  it('irons a fold the pose made, and leaves a crease that is her own', () => {
    const N = 7, s = sheet(N), m = relaxMeshOf(s.pos, s.index, () => true);
    const flat = new Float64Array(m.keys * 3), share = new Float32Array(m.keys);
    for (let i = 0; i < N * N; i++) { const k = m.keyOf[i]; flat.set([s.pos[i * 3], s.pos[i * 3 + 1], 0], k * 3); share[k] = 1; }
    // a pleat: the middle column pushed back past its neighbours, so the triangles either side of it face away from the rest
    const pleat = Float64Array.from(flat);
    for (let k = 0; k < m.keys; k++) if (flat[k * 3] === 3 && flat[k * 3 + 1] > 0 && flat[k * 3 + 1] < N - 1) pleat[k * 3] = 1.5;
    const posed = Float64Array.from(pleat), got = ironFolds(m, posed, share, 30, 0.8, 0.3, flat);
    expect(got.first).toBeGreaterThan(0);
    expect(got.left).toBe(0);
    // her own: the same pleat in her shape is hers, not the pose's
    const own = Float64Array.from(pleat), kept = ironFolds(m, own, share, 30, 0.8, 0.3, pleat);
    expect(kept.first).toBe(0);
    expect(Array.from(own)).toEqual(Array.from(pleat));
  });
});
