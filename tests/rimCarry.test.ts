import { describe, expect, it } from 'vitest';
import { AREA_SIDE, RIM_CARRY, VULVA_TRY } from '../src/sarahlab/vulvaMesh';

// Her rim's skin carried out with her rim as it is made round, wide open (vulvaMesh.ts `RIM_CARRY`), and the area drawn
// from its front alone (`AREA_SIDE`). What it draws is the room's to show (CLAUDE.md, "Her opening's skin round a wide-open
// rim"); here, that the numbers it is laid by are sane and on.
describe('her rim carries the skin behind it out with it', () => {
  it('carries all of the outward move, a few times as far along her skin as the rim goes out, evened round her rim', () => {
    expect(RIM_CARRY.share).toBeGreaterThan(0);
    expect(RIM_CARRY.share).toBeLessThanOrEqual(1);
    expect(RIM_CARRY.reach).toBeGreaterThanOrEqual(2);
    expect(RIM_CARRY.least).toBeGreaterThan(0);
    expect(RIM_CARRY.least).toBeLessThanOrEqual(0.01);
    expect(RIM_CARRY.even).toBeGreaterThanOrEqual(1);
  });
  it('is on unless a probe tries otherwise', () => {
    expect(VULVA_TRY.rimCarry).toBeUndefined();
    expect(AREA_SIDE.front).toBe(true);
  });
});
