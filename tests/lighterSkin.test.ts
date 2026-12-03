import { describe, expect, it } from 'vitest';
import { lighterTriangles, pointsOf } from '../src/sarahlab/lighterSkin';

/** A bumpy sheet, n x n quads, two triangles each. */
function sheet(n: number): { points: Float32Array; index: Uint32Array } {
  const points = new Float32Array((n + 1) * (n + 1) * 3), index: number[] = [];
  for (let y = 0; y <= n; y++) for (let x = 0; x <= n; x++) { const o = (y * (n + 1) + x) * 3; points[o] = x / n; points[o + 1] = y / n; points[o + 2] = 0.05 * Math.sin(x / 3) * Math.cos(y / 4); }
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const a = y * (n + 1) + x, b = a + 1, c = a + n + 1, d = c + 1; index.push(a, c, b, b, c, d); }
  return { points, index: Uint32Array.from(index) };
}

describe('her triangles, lighter (DETAIL over the same points)', () => {
  it('keeps about the share of triangles asked for, over the same points', async () => {
    const { points, index } = sheet(40);
    for (const pct of [50, 25]) {
      const lighter = await lighterTriangles(index, points, pct);
      const tris = lighter.length / 3, full = index.length / 3;
      expect(lighter.length % 3).toBe(0);
      expect(tris).toBeLessThanOrEqual(Math.ceil(full * pct / 100) + 2);
      expect(tris).toBeGreaterThan(full * pct / 100 * 0.6);
      expect(Math.max(...lighter)).toBeLessThan(points.length / 3);
    }
  });

  it('hands back her own list at 100%, and her points as plain numbers', async () => {
    const { points, index } = sheet(4);
    expect(Array.from(await lighterTriangles(index, points, 100))).toEqual(Array.from(index));
    const attr = { count: 2, getX: (i: number) => i, getY: (i: number) => i + 10, getZ: (i: number) => i + 20 };
    expect(Array.from(pointsOf(attr))).toEqual([0, 10, 20, 1, 11, 21]);
  });
});
