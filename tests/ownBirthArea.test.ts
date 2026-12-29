import { readFileSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { BULGE_EDGE_FADE, BULGE_RIM_EASE } from '../src/sarahlab/vulvaMesh';

// THE ROOM'S AREA MADE ON OUR OWN SKIN AS HER BODY (Joshua, 2026-12-29, "Yeah, do A"; CLAUDE.md, "Our own skin as her
// body", A BIRTH ON OUR BODY). What it draws is the room's to show; here, that the numbers it is laid by are sane and that
// the room makes it on our body, laid round our own split, hidden under what she wears.
const scene = readFileSync(path.resolve(import.meta.dirname, '../src/sarahlab/SarahLabScene.ts'), 'utf8');

describe('the room\'s area on our own skin', () => {
  it('is made on our body, round the middle our own split gives', () => {
    expect(scene).not.toMatch(/if \(ourBody\) \{ vulva = null; applyOpening\(\); return; \}/);
    expect(scene).toMatch(/createVulvaPatch\([^;]*ourBody \? c \?\? undefined : undefined, ourBody \? OWN_AREA\.tubeSkin : 0\)/);
    expect(scene).toMatch(/const c = \(ourBody \? ourAreaCentre\(rest\) : null\) \?\? birthAreaCentre\(rest\)/);
  });
  it('lays our own lips only while it is not drawn, and is not drawn under what she wears', () => {
    expect(scene).toMatch(/out\[OWN_LIPS_FIELD\] = vulva\?\.shown \? 0 : ownLipsShown;/);
    expect(scene).toMatch(/if \(ourBody && vulva\) \{ const want = !vulvaDressed\(view\); if \(vulva\.shown !== want\) vulva\.show\(want\); \}/);
  });
  it('keeps its canal a centimetre under our skin', () => {
    const m = scene.match(/const OWN_AREA = \{ tubeSkin: ([0-9.]+) \};/);
    expect(m).not.toBeNull();
    const t = Number(m![1]);
    expect(t).toBeGreaterThanOrEqual(0.006);
    expect(t).toBeLessThanOrEqual(0.02);
  });
  it('eases BIRTH BULGE\'s make-up at her rim to none at its edge, which stays on her skin\'s points', () => {
    expect(BULGE_EDGE_FADE).toBeGreaterThan(0);
    expect(BULGE_EDGE_FADE).toBeLessThanOrEqual(0.5);
    expect(BULGE_RIM_EASE).toBeGreaterThan(0);
  });
});
