import { describe, expect, it } from 'vitest';
import { BIRTH_BLEND, fillValleys } from '../src/sarahlab/birthNormals';

/**
 * A HEIGHT FIELD 30 cm square, a point every centimetre, its triangles facing +y (out): `height(x, z)` metres. Its
 * points (3 a point) and triangles (3 points a triangle).
 */
function field(height: (x: number, z: number) => number): { kp: Float64Array; tri: number[]; N: number; at: (i: number, j: number) => number } {
  const N = 31, kp = new Float64Array(N * N * 3), tri: number[] = [];
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const x = (i - 15) * 0.01, z = (j - 15) * 0.01, k = (j * N + i) * 3; kp[k] = x; kp[k + 1] = height(x, z); kp[k + 2] = z; }
  // (wound so that each triangle faces +y)
  for (let j = 0; j < N - 1; j++) for (let i = 0; i < N - 1; i++) { const a = j * N + i, b = a + 1, c = a + N, d = c + 1; tri.push(a, c, b, b, c, d); }
  return { kp, tri, N, at: (i, j) => j * N + i };
}

describe('the crease in front of her opening, filled (birthNormals.ts BIRTH_BLEND.front)', () => {
  it('rounds a valley out and leaves a ridge where it was', () => {
    // a V-shaped valley down x = 0, a ridge beside it at x = 8 cm (as her mound's edge stands beside the crease)
    const h = (x: number) => 0.3 * Math.abs(x) - 0.6 * Math.max(0, Math.abs(x) - 0.08);
    const f = field((x) => h(x)), share = new Float32Array(f.N * f.N);
    // the share: all of it inside, none on the field's edge (its points have no full ring of neighbours)
    for (let j = 1; j < f.N - 1; j++) for (let i = 1; i < f.N - 1; i++) share[f.at(i, j)] = 1;
    const before = Float64Array.from(f.kp);
    fillValleys(f.kp, f.tri, share, BIRTH_BLEND.front, 1);
    const y = (i: number, j: number, a: Float64Array) => a[f.at(i, j) * 3 + 1];
    // the valley's floor came up (out of her)
    expect(y(15, 15, f.kp) - y(15, 15, before)).toBeGreaterThan(0.002);
    // and it is rounder: its bend over 1 cm either side is less than half of what it was
    const bend = (a: Float64Array) => y(14, 15, a) + y(16, 15, a) - 2 * y(15, 15, a);
    expect(bend(f.kp)).toBeLessThan(bend(before) * 0.5);
    // no point is moved INTO her (down) by more than 0.1 mm: a ridge's point only slides along its slope by its spread
    // (here 0.03 mm at the most; MEASURED on her mound in RECLINE, 0.05)
    for (let k = 0; k < f.N * f.N; k++) expect(f.kp[k * 3 + 1] - before[k * 3 + 1], `point ${k}`).toBeGreaterThan(-1e-4);
    // the ridge's top (x = 8 cm) stays within 0.5 mm
    expect(Math.abs(y(23, 15, f.kp) - y(23, 15, before))).toBeLessThan(0.0005);
  });

  it('moves nothing where it has no share, and a flat field not at all', () => {
    const f = field(() => 0.8), before = Float64Array.from(f.kp), share = new Float32Array(f.N * f.N);
    for (let j = 1; j < f.N - 1; j++) for (let i = 1; i < f.N - 1; i++) share[f.at(i, j)] = 1;
    fillValleys(f.kp, f.tri, share, BIRTH_BLEND.front, 1);
    for (let k = 0; k < f.kp.length; k++) expect(Math.abs(f.kp[k] - before[k])).toBeLessThan(1e-9);
    const g = field((x) => 0.3 * Math.abs(x)), gb = Float64Array.from(g.kp);
    fillValleys(g.kp, g.tri, new Float32Array(g.N * g.N), BIRTH_BLEND.front, 1);
    for (let k = 0; k < g.kp.length; k++) expect(g.kp[k]).toBe(gb[k]);
  });

  it('is off her middle and reaches forward of her opening, where the crease runs', () => {
    const F = BIRTH_BLEND.front;
    // in front of her opening's middle (behind < 0) to 13 cm; nothing at her middle (her mound), all of it by 1.6 cm out
    expect(F.behindFrom).toBeLessThanOrEqual(-0.12);
    expect(F.midFrom).toBeGreaterThan(0);
    expect(F.midFull).toBeLessThanOrEqual(0.02);
    expect(F.passes).toBeGreaterThan(0);
  });
});
