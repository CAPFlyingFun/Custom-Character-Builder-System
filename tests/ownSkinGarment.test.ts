/**
 * A GARMENT ON OUR OWN SKIN BY ITS EDGES ON THE GRID (`src/sarahlab/ownSkin/garment.ts`): its curves, its cover of each part,
 * and each triangle's chart. Pure: the template alone.
 */
import { describe, expect, it } from 'vitest';
import { OWN_GARMENTS, edgeCurve, garmentCover, gridPlaces, periodicMonotone } from '../src/sarahlab/ownSkin/garment';
import { FOOT_LEG, OWN_PART, templateTriangles, trunkTemplate } from '../src/sarahlab/ownSkin/template';

const template = trunkTemplate();
const named = (name: string) => OWN_GARMENTS.find((g) => g.name === name)!;

describe('an edge round her', () => {
  it('goes through its handles, never past them, and closes round her', () => {
    const knots = [{ x: 0, y: 30, corner: false }, { x: 40, y: 37, corner: false }, { x: 120, y: 37, corner: false }, { x: 200, y: 25, corner: false }, { x: 300, y: 33, corner: false }];
    const f = periodicMonotone(knots);
    for (const k of knots) expect(f(k.x)).toBeCloseTo(k.y, 9);
    for (let i = 0; i < knots.length; i++) {
      const a = knots[i], b = knots[(i + 1) % knots.length], span = ((b.x - a.x + 360) % 360) || 360;
      for (let s = 1; s < 20; s++) {
        const y = f(a.x + (span * s) / 20);
        expect(y).toBeGreaterThanOrEqual(Math.min(a.y, b.y) - 1e-9);
        expect(y).toBeLessThanOrEqual(Math.max(a.y, b.y) + 1e-9);
      }
    }
    expect(f(359.999)).toBeCloseTo(f(0), 3);
    expect(f(-30)).toBeCloseTo(f(330), 9);
  });

  it('is sharp at a corner, a V', () => {
    const f = edgeCurve([{ deg: 0, ring: 28, corner: true }, { deg: 30, ring: 34 }, { deg: 180, ring: 34 }]);
    // straight down to its point from either side: its slope there is the run's, not none
    const slope = (f(1) - f(0)) / 1;
    expect(slope).toBeGreaterThan(0.1);
    expect(f(-1)).toBeCloseTo(f(1), 9);
  });

  it('is drawn on her left and mirrored onto her right', () => {
    const f = edgeCurve(named('tank top').top);
    for (const d of [10, 33, 90, 150]) expect(f(360 - d)).toBeCloseTo(f(d), 9);
  });
});

describe('what a garment covers', () => {
  it('a crop tee: her chest and short sleeves, not her belly, her crotch or her legs', () => {
    const c = garmentCover(named('crop tee'), template);
    expect(c({ part: OWN_PART.trunk, around: 0, along: 25 })).toBe(true);
    expect(c({ part: OWN_PART.trunk, around: 0, along: 10 })).toBe(false);
    expect(c({ part: OWN_PART.armL, around: 3, along: 2 })).toBe(true);
    expect(c({ part: OWN_PART.armR, around: 3, along: 4 })).toBe(false);
    expect(c({ part: OWN_PART.crotch, around: 3, along: 4 })).toBe(false);
    expect(c({ part: OWN_PART.legL, around: 3, along: 1 })).toBe(false);
  });

  it('a tank: its armholes open under her arms, her front covered at the same ring', () => {
    const c = garmentCover(named('tank top'), template);
    expect(c({ part: OWN_PART.trunk, around: 90, along: 23 })).toBe(false);
    expect(c({ part: OWN_PART.trunk, around: 270, along: 23 })).toBe(false);
    expect(c({ part: OWN_PART.trunk, around: 0, along: 23 })).toBe(true);
    expect(c({ part: OWN_PART.armL, around: 3, along: 0.5 })).toBe(false);
  });

  it('briefs cover her crotch to her legs\' line; bike shorts down her thighs', () => {
    const b = garmentCover(named('briefs'), template), s = garmentCover(named('bike shorts'), template);
    expect(b({ part: OWN_PART.crotch, around: 3, along: 4 })).toBe(true);
    expect(b({ part: OWN_PART.legL, around: 5, along: 0.5 })).toBe(false);
    expect(s({ part: OWN_PART.legR, around: 5, along: 5 })).toBe(true);
    expect(s({ part: OWN_PART.legR, around: 5, along: 10 })).toBe(false);
  });
});

describe('each triangle\'s chart', () => {
  const tris = templateTriangles(template);
  const places = gridPlaces(template, tris);

  it('is the part its corners share, a stub\'s and the gusset\'s before the trunk\'s', () => {
    for (let f = 0; f < tris.length / 3; f++) {
      // (a foot's points are read in its leg's chart: `garment.ts`)
      const parts = new Set([tris[f * 3], tris[f * 3 + 1], tris[f * 3 + 2]].map((v) => FOOT_LEG[template.part[v]] ?? template.part[v]));
      const p = places.part[f];
      if (parts.size === 1) expect(p).toBe([...parts][0]);
      else expect(parts.has(p)).toBe(true);
      const stub = [OWN_PART.armL, OWN_PART.armR, OWN_PART.legL, OWN_PART.legR].find((q) => parts.has(q));
      if (stub !== undefined) expect(p).toBe(stub);
      else if (parts.has(OWN_PART.crotch)) expect(p).toBe(OWN_PART.crotch);
    }
  });

  it('reads a triangle on one side of a seam: a trunk triangle spans no more than a few columns round her', () => {
    for (let f = 0; f < tris.length / 3; f++) {
      if (places.part[f] !== OWN_PART.trunk) continue;
      const a = [places.around[f * 3], places.around[f * 3 + 1], places.around[f * 3 + 2]];
      expect(Math.max(...a) - Math.min(...a)).toBeLessThan(15);
    }
  });
});
