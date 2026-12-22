import { describe, expect, it } from 'vitest';
import { BIRTH_BULGE, BULGE_HILL, bulgeLean, hillShare, hillShares, underArea } from '../src/sarahlab/birthBulge';
import { BULGE_IN_AREA } from '../src/sarahlab/vulvaMesh';

/** a flat sheet facing +z, `step` metres a cell, from -`reach` to `reach` each way: her skin round her opening, flattened */
function sheet(step = 0.002, reach = 0.1) {
  const n = Math.round((2 * reach) / step) + 1, rest = new Float32Array(n * n * 3), index: number[] = [];
  for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) { const i = r * n + c; rest[i * 3] = -reach + c * step; rest[i * 3 + 1] = -reach + r * step; rest[i * 3 + 2] = 0; }
  // (its diagonals mirrored across its middle, so its left is its right turned over)
  for (let r = 0; r + 1 < n; r++) for (let c = 0; c + 1 < n; c++) { const a = r * n + c, b = a + 1, d = a + n, e = d + 1; if (2 * c + 1 < n - 1) index.push(a, b, e, a, e, d); else index.push(a, b, d, b, e, d); }
  const at = (x: number, y: number) => Math.round((y + reach) / step) * n + Math.round((x + reach) / step);
  return { rest, index: Uint32Array.from(index), at, n };
}
const FRAME = { centre: [0, 0, 0] as const, along: [0, 1, 0] as const, out: [0, 0, 1] as const, half: 0.02 };

describe('BIRTH BULGE, one hill of her skin and her opening\'s area', () => {
  it('is laid on her skin, and her opening\'s area carries it where it covers her', () => {
    expect(BULGE_IN_AREA).toBe(true);
    expect(BIRTH_BULGE.onSkin).toBe(true);
  });
  it('is all of it at her rim and none at the hill\'s edge, a smooth fall between', () => {
    expect(hillShare(0, 0.05)).toBe(1);
    expect(hillShare(0.05, 0)).toBe(0);
    expect(hillShare(0.03, 0.03)).toBeCloseTo(0.5, 6);
    // (its slope nothing at both ends: a millimetre from her rim, or from the edge, all but all and all but none)
    expect(hillShare(0.001, 0.06)).toBeGreaterThan(0.999);
    expect(hillShare(0.06, 0.001)).toBeLessThan(0.001);
    // (falling all the way, and the same however far the run is, by the share of it)
    let last = 1;
    for (let k = 1; k <= 20; k++) { const s = hillShare(k / 20 * 0.08, (1 - k / 20) * 0.08); expect(s).toBeLessThanOrEqual(last); last = s; }
    expect(hillShare(0.01, 0.03)).toBeCloseTo(hillShare(0.02, 0.06), 9);
  });
  it('is none where no edge is found, and all of it at her rim with no run at all', () => {
    expect(hillShare(0.02, Infinity)).toBe(0);
    expect(hillShare(0, 0)).toBe(1);
  });
  it('is 90% at her split\'s back end and all at its front (his 4.5 and 5 cm)', () => {
    expect(bulgeLean(-0.04, 0.04)).toBeCloseTo(0.9, 6);
    expect(bulgeLean(0.04, 0.04)).toBeCloseTo(1, 6);
  });
  it('is the same on both sides of her split, all of it along her split and none past its reach', () => {
    const s = sheet(), sh = hillShares(s.rest, s.index, FRAME, { even: 0 });
    for (const y of [-0.03, -0.01, 0, 0.01, 0.03]) for (const x of [0.004, 0.01, 0.02, 0.03, 0.04]) expect(sh[s.at(x, y)]).toBeCloseTo(sh[s.at(-x, y)], 9);
    expect(sh[s.at(0, 0)]).toBe(1);
    expect(sh[s.at(0, 0.018)]).toBe(1);
    // (to its side `side` past the skin along her split, in front `front` past its front end, behind `back` past its back end)
    expect(sh[s.at(BULGE_HILL.coreWide + BULGE_HILL.side + 0.004, 0)]).toBe(0);
    expect(sh[s.at(0, FRAME.half + BULGE_HILL.front + 0.004)]).toBe(0);
    expect(sh[s.at(0, -FRAME.half - BULGE_HILL.back - 0.004)]).toBe(0);
    // (reaching further toward her mound than toward her bottom)
    expect(sh[s.at(0, FRAME.half + 0.04)]).toBeGreaterThan(sh[s.at(0, -FRAME.half - 0.04)]);
  });
  it('is evened over her skin: no step from a point to the next bigger than unevened, and its middle still near all', () => {
    const s = sheet(), raw = hillShares(s.rest, s.index, FRAME, { even: 0 }), even = hillShares(s.rest, s.index, FRAME);
    const stepOf = (sh: Float64Array) => { let most = 0; for (let t = 0; t < s.index.length; t += 3) for (let e = 0; e < 3; e++) most = Math.max(most, Math.abs(sh[s.index[t + e]] - sh[s.index[t + (e + 1) % 3]])); return most; };
    expect(stepOf(even)).toBeLessThan(stepOf(raw));
    expect(even[s.at(0, 0)]).toBeGreaterThan(0.95);
  });
  it('finds her points wholly under her opening\'s area, and not those on its edge', () => {
    const s = sheet(0.01, 0.05);
    // (the area: her triangles within 2 cm of her middle)
    const area: number[] = [];
    for (let t = 0; t < s.index.length; t += 3) {
      let inside = true; for (let k = 0; k < 3; k++) { const i = s.index[t + k]; if (Math.abs(s.rest[i * 3]) > 0.02 + 1e-9 || Math.abs(s.rest[i * 3 + 1]) > 0.02 + 1e-9) inside = false; }
      if (inside) area.push(s.index[t], s.index[t + 1], s.index[t + 2]);
    }
    const under = underArea(s.rest, s.index, area);
    expect(under[s.at(0, 0)]).toBe(1);
    expect(under[s.at(0.01, -0.01)]).toBe(1);
    expect(under[s.at(0.02, 0)]).toBe(0);
    expect(under[s.at(0.04, 0)]).toBe(0);
  });
});
