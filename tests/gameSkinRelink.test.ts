import { describe, expect, it } from 'vitest';
import { nearestShares, relinkToDrawn, RELINK } from '../src/sarahlab/gameSkin/relink';

/** A sheet of points (n x n, `step` apart, at height z = f(x, y)), its full triangles, and a light list over every other point. */
function sheet(n: number, step: number, f: (x: number, y: number) => number = () => 0) {
  const rest = new Float32Array(n * n * 3);
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const v = (j * n + i) * 3, x = i * step, y = j * step; rest[v] = x; rest[v + 1] = y; rest[v + 2] = f(x, y); }
  const full: number[] = [], light: number[] = [];
  for (let j = 0; j < n - 1; j++) for (let i = 0; i < n - 1; i++) { const a = j * n + i, b = a + 1, c = a + n, d = c + 1; full.push(a, b, d, a, d, c); }
  for (let j = 0; j < n - 2; j += 2) for (let i = 0; i < n - 2; i += 2) { const a = j * n + i, b = a + 2, c = a + 2 * n, d = c + 2; light.push(a, b, d, a, d, c); }
  return { rest, full, light };
}

describe('relinking a game skin onto her drawn triangles (gameSkin/relink.ts)', () => {
  it('finds the nearest point of a triangle as its shares', () => {
    const a = [0, 0, 0, 1, 0, 0, 0, 1, 0], out = new Float64Array(3);
    expect(nearestShares(0.25, 0.25, 1, a, 0, 3, 6, out)).toBeCloseTo(1);
    expect([...out].map((x) => +x.toFixed(6))).toEqual([0.5, 0.25, 0.25]);
    expect(nearestShares(2, -1, 0, a, 0, 3, 6, out)).toBeCloseTo(2);
    expect([...out]).toEqual([0, 1, 0]);
  });
  it('lays every place leaning on an undrawn point on a drawn triangle, where it lay', () => {
    const units = 1, n = 21, step = 0.01, { rest, full, light } = sheet(n, step, (x, y) => 0.3 * x * x + 0.2 * y * y);
    // one place a full triangle, at its middle
    const m = full.length / 3, corners = Uint32Array.from(full), weights = new Float32Array(m * 3).fill(1 / 3), offsets = new Float32Array(m * 3);
    for (let p = 0; p < m; p++) offsets[p * 3 + 2] = 0.002 * (p % 3);
    const before = Array.from({ length: m }, (_, p) => [0, 1, 2].map((k) => (rest[corners[p * 3] * 3 + k] + rest[corners[p * 3 + 1] * 3 + k] + rest[corners[p * 3 + 2] * 3 + k]) / 3));
    const r = relinkToDrawn({ corners, weights, offsets }, rest, light, units);
    const reached = new Set(light);
    expect(r.leaning).toBeGreaterThan(0);
    expect(r.missed).toBe(0);
    expect(r.relinked).toBe(r.leaning);
    for (let p = 0; p < m; p++) {
      const pt = [0, 1, 2].map((k) => weights[p * 3] * rest[corners[p * 3] * 3 + k] + weights[p * 3 + 1] * rest[corners[p * 3 + 1] * 3 + k] + weights[p * 3 + 2] * rest[corners[p * 3 + 2] * 3 + k]);
      for (let k = 0; k < 3; k++) if (weights[p * 3 + k] > 1e-4) expect(reached.has(corners[p * 3 + k])).toBe(true);
      // where it lies on her moves no more than the light list stands off her full one (a gentle bowl: well under a millimetre)
      expect(Math.hypot(pt[0] - before[p][0], pt[1] - before[p][1], pt[2] - before[p][2])).toBeLessThan(0.0005);
      expect(Math.abs(weights[p * 3] + weights[p * 3 + 1] + weights[p * 3 + 2] - 1)).toBeLessThan(1e-5);
      // its carry kept
      expect(offsets[p * 3 + 2]).toBeCloseTo(0.002 * (p % 3), 6);
    }
    expect(r.movedM).toBeLessThan(RELINK.reachM);
  });
  it('leaves a place whose points are all drawn as it was, and never takes a triangle facing the other way', () => {
    const n = 11, step = 0.01, { rest, full } = sheet(n, step);
    // a second sheet 5 mm under the first, facing down, drawn; the first not drawn at all
    const under = new Float32Array(rest.length);
    for (let v = 0; v < rest.length / 3; v++) { under[v * 3] = rest[v * 3]; under[v * 3 + 1] = rest[v * 3 + 1]; under[v * 3 + 2] = -0.005; }
    const both = new Float32Array(rest.length * 2); both.set(rest); both.set(under, rest.length);
    const off = rest.length / 3, down = full.map((v, k) => (k % 3 === 1 ? full[k + 1] : k % 3 === 2 ? full[k - 1] : v) + off);
    const corners = Uint32Array.from(full.slice(0, 6)), weights = new Float32Array(6).fill(1 / 3), offsets = new Float32Array(6);
    const r = relinkToDrawn({ corners, weights, offsets }, both, down, 1);
    expect(r.leaning).toBe(2);
    expect(r.relinked).toBe(0);
    expect(r.missed).toBe(2);
    expect([...corners]).toEqual(full.slice(0, 6));
    // drawn: nothing to do
    const c2 = Uint32Array.from(full.slice(0, 6)), w2 = new Float32Array(6).fill(1 / 3);
    expect(relinkToDrawn({ corners: c2, weights: w2, offsets: new Float32Array(6) }, rest, full, 1)).toMatchObject({ leaning: 0, relinked: 0 });
  });
  it('lets a place\'s carry and turn go where asked', () => {
    const { rest, full } = sheet(5, 0.01);
    const corners = Uint32Array.from(full.slice(0, 6)), weights = new Float32Array(6).fill(1 / 3), offsets = Float32Array.from([0, 0, 0.02, 0, 0, 0.02]), turns = Float32Array.from([0.1, 0, 0, 0.1, 0, 0]);
    const r = relinkToDrawn({ corners, weights, offsets, turns }, rest, full, 1, (p) => p === 1);
    expect(r.carriesDropped).toBe(1);
    expect([...offsets]).toEqual([0, 0, Math.fround(0.02), 0, 0, 0]);
    expect([...turns]).toEqual([Math.fround(0.1), 0, 0, 0, 0, 0]);
  });
});

describe('the way a relinked place faces', () => {
  it('is her facing at its corners, whatever order its corners are in', () => {
    const n = 21, step = 0.01, { rest, full, light } = sheet(n, step);
    const normals = new Float32Array(rest.length); for (let v = 0; v < rest.length / 3; v++) normals[v * 3 + 2] = 1;
    // the light triangles face +z as listed (a, b, d); each place's corners given turned round, so their own triangle faces -z
    const turned = full.map((v, k) => (k % 3 === 1 ? full[k + 1] : k % 3 === 2 ? full[k - 1] : v));
    const m = full.length / 3, corners = Uint32Array.from(turned), weights = new Float32Array(m * 3).fill(1 / 3);
    const r = relinkToDrawn({ corners, weights, offsets: new Float32Array(m * 3) }, rest, light, 1, null, null, normals);
    // (by their own triangle's turn none would be found)
    const c2 = Uint32Array.from(turned), w2 = new Float32Array(m * 3).fill(1 / 3);
    expect(relinkToDrawn({ corners: c2, weights: w2, offsets: new Float32Array(m * 3) }, rest, light, 1).relinked).toBe(0);
    expect(r.missed).toBe(0);
    expect(r.relinked).toBe(r.leaning);
  });
});
