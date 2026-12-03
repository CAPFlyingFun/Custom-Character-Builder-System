/**
 * A LATCHED SKIRT'S BACK HANGS FROM ITS RING (`clothSkirt.ts` `SKIRT_BACK`, `backShares`; Joshua, 2026-12-03, of the pencil
 * skirt seated: "just fix the back part and let it be loose so it can span the gap without distortion… I like the side,
 * front, and everything is good… just the back"): behind her, her places under the ring go with the ring, all of them
 * near it and none further down; her sides and her front, and the ring itself, as they were.
 */
import { describe, expect, it } from 'vitest';
import { SKIRT_BACK, backShares } from '../src/sarahlab/clothSkirt';

describe('its back hangs from its ring', () => {
  // eight columns round her (column 0 her front, 4 her back), five rows: the ring at 1 m, then 2, 7, 12 and 25 cm under it
  const cols = 8, drops = [0, 0.02, 0.07, 0.12, 0.25], rows = drops.length, count = cols * rows;
  const hug = new Float32Array(count * 3), ringY = new Float32Array(cols).fill(1);
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) hug[(r * cols + c) * 3 + 1] = 1 - drops[r];
  const s = backShares({ count, columns: cols, ringY, hug });
  const at = (r: number, c: number) => s[r * cols + c];

  it('the ring itself is never moved by it', () => { for (let c = 0; c < cols; c++) expect(at(0, c)).toBe(0); });
  it('her front and her sides are as they were', () => {
    for (let r = 0; r < rows; r++) for (const c of [0, 1, 2, 6, 7]) expect(at(r, c), `row ${r} col ${c}`).toBe(0);
  });
  it('behind her: all of it near the ring, less further down, none past its reach', () => {
    for (const c of [3, 4, 5]) {
      expect(at(1, c)).toBeGreaterThan(0.95);
      expect(at(2, c)).toBeGreaterThan(0); expect(at(2, c)).toBeLessThan(at(1, c));
      expect(at(3, c)).toBeLessThan(at(2, c));
      expect(at(4, c)).toBe(0);
    }
  });
  it('its numbers', () => { expect(SKIRT_BACK.full).toBeLessThan(SKIRT_BACK.none); expect(SKIRT_BACK.back[0]).toBeLessThan(SKIRT_BACK.back[1]); });
  it('no on-her cut (FIT 1): nothing', () => { expect(Array.from(backShares({ count, columns: cols, ringY, hug: null })).every((v) => v === 0)).toBe(true); });
});
