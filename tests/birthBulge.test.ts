/**
 * BIRTH BULGE on her skin (src/sarahlab/birthBulge.ts): her opening's area carried out whole, her skin round it a smooth hill.
 */
import { describe, expect, it } from 'vitest';
import { BIRTH_BULGE, birthBulgeField, bulgeLean, bulgeShare } from '../src/sarahlab/birthBulge';

/** a flat sheet of skin in the x-z plane facing +y, 2 mm a cell, 30 cm across; its middle 6 x 2 cm the "area" */
function sheet() {
  const N = 151, step = 0.002, pos: number[] = [], index: number[] = [], area: number[] = [];
  for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) pos.push((c - 75) * step, 0, (r - 75) * step);
  for (let r = 0; r < N - 1; r++) for (let c = 0; c < N - 1; c++) {
    const a = r * N + c, b = a + 1, d = a + N, e = d + 1, tris = [[a, d, b], [b, d, e]];
    for (const t of tris) { index.push(...t); const inside = t.every((i) => Math.abs(pos[i * 3]) <= 0.01 && Math.abs(pos[i * 3 + 2]) <= 0.03); if (inside) area.push(...t); }
  }
  return { pos: Float32Array.from(pos), index: Uint32Array.from(index), area: Uint32Array.from(area), N };
}

describe('BIRTH BULGE on her skin', () => {
  it('carries all of her opening\'s area and 2 mm round it out whole, and her skin falls away smoothly to nothing', () => {
    expect(bulgeShare(0)).toBe(1); expect(bulgeShare(BIRTH_BULGE.margin)).toBe(1);
    expect(bulgeShare(BIRTH_BULGE.margin + BIRTH_BULGE.reach)).toBe(0);
    let last = 1;
    for (let d = BIRTH_BULGE.margin; d <= BIRTH_BULGE.margin + BIRTH_BULGE.reach; d += 0.001) { const s = bulgeShare(d); expect(s).toBeLessThanOrEqual(last + 1e-12); last = s; }
    // (no corner where it starts or ends: its slope nothing at both)
    expect(1 - bulgeShare(BIRTH_BULGE.margin + 0.0005)).toBeLessThan(1e-4);
    expect(bulgeShare(BIRTH_BULGE.margin + BIRTH_BULGE.reach - 0.0005)).toBeLessThan(1e-4);
  });

  it('is his 5 cm at her opening\'s top and 4.5 at its bottom, eased between', () => {
    expect(bulgeLean(0.03, 0.03)).toBeCloseTo(1, 9); expect(bulgeLean(1, 0.03)).toBeCloseTo(1, 9);
    expect(bulgeLean(-0.03, 0.03)).toBeCloseTo(0.9, 9); expect(bulgeLean(-1, 0.03)).toBeCloseTo(0.9, 9);
    expect(bulgeLean(0, 0.03)).toBeCloseTo(0.95, 9);
    const { pos, index, area } = sheet();
    const f = birthBulgeField(pos, index, area, [0, 1, 0], 0.05, { split: { centre: [0, 0, 0], along: [0, 0, 1], half: 0.03 } });
    const moved = new Map<number, number>(); for (let k = 0; k < f.index.length; k++) moved.set(f.index[k], f.move[k * 3 + 1]);
    const at = (x: number, z: number) => { let best = 0, bd = Infinity; for (let i = 0; i < pos.length / 3; i++) { const d = Math.hypot(pos[i * 3] - x, pos[i * 3 + 2] - z); if (d < bd) { bd = d; best = i; } } return moved.get(best) ?? 0; };
    expect(at(0, 0.03)).toBeCloseTo(0.05, 4);
    expect(at(0, -0.03)).toBeCloseTo(0.045, 4);
    expect(at(0, 0)).toBeCloseTo(0.0475, 4);
    // only the way her opening faces, and nothing past its reach
    for (let k = 0; k < f.index.length; k++) { expect(f.move[k * 3]).toBe(0); expect(f.move[k * 3 + 2]).toBe(0); }
    expect(at(0.01 + BIRTH_BULGE.margin + BIRTH_BULGE.reach + 0.004, 0)).toBe(0);
    // (her normals turned on its flank, outward from the middle, and not on the plateau)
    const k = [...f.index].findIndex((i) => Math.abs(pos[i * 3] - 0.05) < 1e-6 && Math.abs(pos[i * 3 + 2]) < 1e-6);
    expect(f.normal[k * 3]).toBeGreaterThan(0.05);
  });
});
