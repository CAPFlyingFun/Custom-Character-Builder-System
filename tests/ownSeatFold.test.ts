import { readFileSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { BIRTH_FINE } from '../src/sarahlab/birthNormals';

// THE KNOB ON HER SEAT BESIDE EACH THIGH IN RECLINE, ON OUR SKIN (Joshua, 2026-12-29: "what's the little pokey spot on the
// leg like a knob?"; CLAUDE.md, "Our own skin as her body", THE KNOB). What it draws is the room's to show; here, that the
// numbers it is mended by are sane, that they are laid on our body alone, and that the groin smoothing's slide is evened
// over all of our skin, the room's area's triangles among them.
const scene = readFileSync(path.resolve(import.meta.dirname, '../src/sarahlab/SarahLabScene.ts'), 'utf8');
const normals = readFileSync(path.resolve(import.meta.dirname, '../src/sarahlab/birthNormals.ts'), 'utf8');

describe('our skin\'s gluteal fold in a birth pose', () => {
  it('is smoothed further where it is cut fine, and its facing evened, by sane numbers', () => {
    expect(BIRTH_FINE.passes).toBeGreaterThanOrEqual(0);
    expect(BIRTH_FINE.passes).toBeLessThanOrEqual(2000);
    expect(BIRTH_FINE.lambda).toBeGreaterThan(0);
    expect(BIRTH_FINE.lambda).toBeLessThan(1);
    expect(BIRTH_FINE.edgeFull).toBeLessThan(BIRTH_FINE.edgeNone);
    expect(BIRTH_FINE.edgeNone).toBeLessThanOrEqual(0.005);
    expect(BIRTH_FINE.nearFrom).toBeLessThan(BIRTH_FINE.nearFull);
    expect(BIRTH_FINE.normals).toBeGreaterThan(4);
    expect(BIRTH_FINE.normals).toBeLessThanOrEqual(400);
  });
  it('is laid on our body alone (hers, Meshy\'s, as it always was)', () => {
    expect(scene).toMatch(/if \(ourBody\) birthNormals\?\.setFine\(BIRTH_FINE\);/);
    expect(normals).toMatch(/let fine: [^=]*\| null = null/);
    expect(normals).toMatch(/if \(!band && fine && fine\.passes > 0\)/);
    expect(normals).toMatch(/if \(fine && fine\.normals > 0 && !band\)/);
  });
  it('evens the groin smoothing\'s slide over all of our skin, the area\'s triangles among them', () => {
    expect(scene).toMatch(/const evenTris = ourBody && vulva \? vulva\.fullTris : g\.index\?\.array;/);
    expect(scene).toMatch(/evenAlongSkin\(f, sb\.fields\.basePos, sb\.fields\.baseNrm, evenTris, evenRounds\)/);
  });
});
