import { describe, expect, it } from 'vitest';
import { BIRTH_BULGE, bulgeLean, hillShare } from '../src/sarahlab/birthBulge';
import { BULGE_IN_AREA } from '../src/sarahlab/vulvaMesh';

describe('BIRTH BULGE, a hill of her opening\'s area', () => {
  it('is laid in the area, not on her body\'s skin', () => {
    expect(BULGE_IN_AREA).toBe(true);
    expect(BIRTH_BULGE.onSkin).toBe(false);
  });
  it('is all of it at her rim and none at the area\'s edge, a smooth fall between', () => {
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
});
