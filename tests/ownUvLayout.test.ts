import { describe, expect, it } from 'vitest';
import { ownChartOf, ownLayout, overlapsOf, CHART, LIP_SEAM_ROW, OVERLAP, TRUNK_SIDE } from '../src/sarahlab/ownSkin/uvLayout';

/** A tube along y, `rings` x `segs`, closed at its top by a fan (a finger) or open (a sleeve); outward winding. */
function tube(radius: number, length: number, rings: number, segs: number, capped: boolean) {
  const pos: number[] = [], index: number[] = [];
  for (let i = 0; i <= rings; i++) for (let j = 0; j < segs; j++) { const a = (2 * Math.PI * j) / segs; pos.push(radius * Math.cos(a), (length * i) / rings, radius * Math.sin(a)); }
  const at = (i: number, j: number) => i * segs + (j % segs);
  for (let i = 0; i < rings; i++) for (let j = 0; j < segs; j++) index.push(at(i, j), at(i + 1, j), at(i, j + 1), at(i, j + 1), at(i + 1, j), at(i + 1, j + 1));
  if (capped) { const tip = pos.length / 3; pos.push(0, length + radius, 0); for (let j = 0; j < segs; j++) index.push(at(rings, j), tip, at(rings, j + 1)); }
  const normal = pos.slice(); for (let v = 0; v < normal.length / 3; v++) { const x = normal[v * 3], z = normal[v * 3 + 2], l = Math.hypot(x, z) || 1; normal[v * 3] = x / l; normal[v * 3 + 1] = 0; normal[v * 3 + 2] = z / l; }
  return { pos: Float64Array.from(pos), normal: Float64Array.from(normal), index: Uint32Array.from(index) };
}

const flipped = (L: ReturnType<typeof ownLayout>) => { let k = 0; for (let t = 0; t < L.index.length; t += 3) { const [a, b, c] = [L.index[t], L.index[t + 1], L.index[t + 2]]; if ((L.uv[b * 2] - L.uv[a * 2]) * (L.uv[c * 2 + 1] - L.uv[a * 2 + 1]) - (L.uv[c * 2] - L.uv[a * 2]) * (L.uv[b * 2 + 1] - L.uv[a * 2 + 1]) < 0) k++; } return k; };

describe('our own skin\'s picture, a piece a part', () => {
  it('names a piece for each part, a finger and a toe each their own', () => {
    expect(ownChartOf(1, 0)).toBe(CHART.trunk); expect(ownChartOf(8, 0)).toBe(CHART.trunk);
    expect(ownChartOf(17, 5)).toBe(CHART.palmL); expect(ownChartOf(17, 24)).toBe(CHART.fingersL); expect(ownChartOf(17, 47)).toBe(CHART.fingersL + 3); expect(ownChartOf(17, 50)).toBe(CHART.fingersL + 4); expect(ownChartOf(17, 62)).toBe(CHART.fingersL + 2);
    expect(ownChartOf(29, 10)).toBe(CHART.legL); expect(ownChartOf(29, 31)).toBe(CHART.toesL); expect(ownChartOf(29, 101)).toBe(CHART.toesL); expect(ownChartOf(29, 50)).toBe(CHART.toesL + 2);
    expect(ownChartOf(15, 0)).toBe(CHART.legL); expect(ownChartOf(11, 0)).toBe(CHART.legL); expect(ownChartOf(12, 0)).toBe(CHART.legR);
  });

  it('parts her trunk front from back at her sides, her lips at their seam, her opening either side of her split', () => {
    expect(ownChartOf(1, TRUNK_SIDE[0] - 1)).toBe(CHART.trunk); expect(ownChartOf(1, TRUNK_SIDE[0])).toBe(CHART.back);
    expect(ownChartOf(1, 28)).toBe(CHART.back); expect(ownChartOf(1, TRUNK_SIDE[1])).toBe(CHART.trunk); expect(ownChartOf(1, 55)).toBe(CHART.trunk);
    expect(ownChartOf(24, 3, LIP_SEAM_ROW)).toBe(CHART.lipUpper); expect(ownChartOf(24, 3, LIP_SEAM_ROW - 1)).toBe(CHART.lipLower); expect(ownChartOf(24, 3, -1)).toBe(CHART.head);
    expect(ownChartOf(10, 5, 3, 1)).toBe(CHART.openingL); expect(ownChartOf(10, 5, 3, -1)).toBe(CHART.openingR);
  });

  it('tells where a layout lies over itself', () => {
    // two triangles side by side, and a third over the first
    const U = Float64Array.from([0, 0, 1, 0, 0, 1, 1, 1, 0.1, 0.1, 0.6, 0.1, 0.1, 0.6]);
    expect(overlapsOf([0, 1, 2, 1, 3, 2], U).cells).toBe(0);
    const o = overlapsOf([0, 1, 2, 1, 3, 2, 4, 5, 6], U);
    expect(o.cells).toBe(1); expect(o.tris.sort()).toEqual([0, 2]);
    // one turned over onto its neighbour across their edge
    expect(overlapsOf([0, 1, 2, 1, 2, 4], U).cells).toBe(1);
  });

  it('peels off what of a piece lies over itself: a ruffle laid flat, nothing over anything', () => {
    // a lettuce leaf: a disk whose edge is far longer than its radius gives room for, so laid flat it overlaps
    const R = 16, S = 96, pos: number[] = [0, 0, 0], index: number[] = [];
    for (let i = 1; i <= R; i++) for (let j = 0; j < S; j++) { const r = (0.06 * i) / R, a = (2 * Math.PI * j) / S; pos.push(r * Math.cos(a), 0.6 * r * r * 20 * Math.sin(6 * a), r * Math.sin(a)); }
    const at = (i: number, j: number) => (i === 0 ? 0 : 1 + (i - 1) * S + (j % S));
    for (let j = 0; j < S; j++) index.push(0, at(1, j + 1), at(1, j));
    for (let i = 1; i < R; i++) for (let j = 0; j < S; j++) index.push(at(i, j), at(i, j + 1), at(i + 1, j), at(i, j + 1), at(i + 1, j + 1), at(i + 1, j));
    const normal = new Float64Array(pos.length); for (let v = 0; v < pos.length / 3; v++) normal[v * 3 + 1] = 1;
    const L = ownLayout({ pos: Float64Array.from(pos), normal, index: Uint32Array.from(index), chartOfPlace: new Int32Array(pos.length / 3).fill(CHART.trunk), side: 1024, padding: 2 });
    // (in the picture's units: a crossing under `OVERLAP.tol` metres is not counted)
    expect(overlapsOf(L.index, L.uv, (OVERLAP.tol * L.ppm) / 1024).cells).toBe(0);
    expect(L.pieces).toBeGreaterThan(1);
  });

  it('cuts a sleeve along its length and lays it flat in one piece, nothing turned over, its area its own', () => {
    const T = tube(0.04, 0.3, 30, 32, false);
    const L = ownLayout({ ...T, chartOfPlace: new Int32Array(T.pos.length / 3).fill(CHART.armL), side: 512, padding: 2 });
    expect(L.pieces).toBe(1); expect(flipped(L)).toBe(0);
    // cut once along its length: its 31 rings' points doubled along the seam
    expect(L.old.length).toBe(T.pos.length / 3 + 31);
    // its flat area, in metres, the tube's own (2 pi r l) within 2%
    let a = 0; for (let t = 0; t < L.index.length; t += 3) { const [p, q, r] = [L.index[t], L.index[t + 1], L.index[t + 2]]; a += ((L.uv[q * 2] - L.uv[p * 2]) * (L.uv[r * 2 + 1] - L.uv[p * 2 + 1]) - (L.uv[r * 2] - L.uv[p * 2]) * (L.uv[q * 2 + 1] - L.uv[p * 2 + 1])) / 2; }
    expect(a * (512 / L.ppm) ** 2).toBeCloseTo(2 * Math.PI * 0.04 * 0.3, 2);
  });

  it('cuts a finger from its root to its tip', () => {
    const T = tube(0.008, 0.08, 20, 16, true);
    const L = ownLayout({ ...T, chartOfPlace: new Int32Array(T.pos.length / 3).fill(CHART.fingersL), side: 256, padding: 2 });
    expect(L.pieces).toBe(1); expect(flipped(L)).toBe(0);
    expect(L.report[0].low).toBeGreaterThan(0.12);
  });

  it('packs every piece inside its picture, none over another', () => {
    const A = tube(0.04, 0.3, 20, 24, false), B = tube(0.008, 0.08, 12, 12, true), n = A.pos.length / 3;
    const pos = Float64Array.from([...A.pos, ...B.pos.map((x, i) => (i % 3 === 0 ? x + 0.3 : x))]), normal = Float64Array.from([...A.normal, ...B.normal]);
    const index = Uint32Array.from([...A.index, ...Array.from(B.index, (v) => v + n)]);
    const chart = new Int32Array(pos.length / 3).fill(CHART.armL); chart.fill(CHART.fingersL, n);
    const L = ownLayout({ pos, normal, index, chartOfPlace: chart, side: 256, padding: 2 });
    expect(L.pieces).toBe(2);
    for (const x of L.uv) { expect(x).toBeGreaterThanOrEqual(0); expect(x).toBeLessThanOrEqual(1); }
    // the two pieces' boxes apart
    const box = (from: number, to: number) => { let x0 = 1, x1 = 0, y0 = 1, y1 = 0; for (let k = 0; k < L.old.length; k++) if (L.old[k] >= from && L.old[k] < to) { x0 = Math.min(x0, L.uv[k * 2]); x1 = Math.max(x1, L.uv[k * 2]); y0 = Math.min(y0, L.uv[k * 2 + 1]); y1 = Math.max(y1, L.uv[k * 2 + 1]); } return [x0, x1, y0, y1]; };
    const a = box(0, n), b = box(n, pos.length / 3);
    expect(a[1] < b[0] || b[1] < a[0] || a[3] < b[2] || b[3] < a[2]).toBe(true);
  });
});
