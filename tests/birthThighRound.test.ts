import { describe, expect, it } from 'vitest';
import { BIRTH_BLEND } from '../src/sarahlab/birthNormals';
import { AREA_POSED_SKIN } from '../src/sarahlab/vulvaMesh';

/**
 * Her thigh rounded at her crotch in RECLINE (Joshua, 2026-12-22: "curve the thighs more rounded to reduce that line?"):
 * the blend's keep is smaller under her opening's middle, and what the posed-skin step folds in her opening's area is
 * ironed out. What these numbers must keep true; the room's pictures (before / after) are the measure of the look.
 */
describe('her thigh rounded at her crotch (BIRTH_BLEND.keepNearLow, AREA_POSED_SKIN.iron)', () => {
  it('keeps less of her skin round her opening under its middle than over it', () => {
    expect(BIRTH_BLEND.keepNearLow).toBeLessThan(BIRTH_BLEND.keepNear);
    expect(BIRTH_BLEND.keepFarLow).toBeLessThan(BIRTH_BLEND.keepFar);
    expect(BIRTH_BLEND.keepNearLow).toBeLessThan(BIRTH_BLEND.keepFarLow);
    // (the ridge it rounds begins about 2 cm from her opening's middle, MEASURED: it must not be kept there)
    expect(BIRTH_BLEND.keepNearLow).toBeLessThanOrEqual(0.02);
    // (and her opening's rim itself, a centimetre round her middle, is never smoothed)
    expect(BIRTH_BLEND.keepNearLow).toBeGreaterThanOrEqual(0.01);
  });

  it('irons the area a little at a time, and never its edge or its lips', () => {
    expect(AREA_POSED_SKIN.iron).toBeGreaterThan(0);
    expect(AREA_POSED_SKIN.ironLambda).toBeGreaterThan(0);
    expect(AREA_POSED_SKIN.ironLambda).toBeLessThanOrEqual(1);
    // a fold is two triangles facing well apart, not a gentle crease
    expect(AREA_POSED_SKIN.ironCos).toBeLessThan(0);
    // no point moved more than a couple of millimetres a round
    expect(AREA_POSED_SKIN.ironMost).toBeGreaterThan(0);
    expect(AREA_POSED_SKIN.ironMost).toBeLessThanOrEqual(0.002);
    // its last rings (its edge lies on her vertices) are left alone
    expect(AREA_POSED_SKIN.ironEdge).toBeGreaterThanOrEqual(1);
  });
});
