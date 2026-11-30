/**
 * HIS DRAWN BOTTOMS IN SQUAT AND WITH HIS LEGS APART (a fault found 2026-11-30 putting his true briefs on him): his groin's
 * smoothing in SQUAT (`shape:maleGroin`) and his belly's hold (`shape:maleHold`) were left off the fields a drawn garment
 * rides (`POSE_SHAPE_FIELDS`), and her birth poses' smoothing of the groin was taken off his garments behind a point found
 * on HER opening (`GROIN_RIDE`). Their slide was read as his shape's: his waistband's slip 149 mm squatting and 14.5 mm
 * with his legs apart, where standing it is 2.2 (MEASURED in the room) -- most of it round his crotch, under the cloth, so
 * nothing of it showed in the pictures (a bare back seen in SQUAT from behind, first taken for it, is his lower back).
 *
 * SarahLabScene.ts is the room itself and no test loads it: this reads its source, as the shader's tests read a program's
 * text. The room's own check: the slip (`paintLowState().slip.longest`) squatting and with his legs apart, as standing.
 */
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const source = readFileSync(new URL('../src/sarahlab/SarahLabScene.ts', import.meta.url), 'utf8');

describe('his groin\'s fields are his pose\'s, as a drawn garment reads them', () => {
  it('his groin\'s smoothing and his belly\'s hold are on the list of pose fields a garment rides', () => {
    const list = /const POSE_SHAPE_FIELDS: readonly string\[\] = Object\.freeze\(\[([^\]]*)\]\)/.exec(source);
    expect(list).toBeTruthy();
    const names = list![1].split(',').map((s) => s.trim());
    expect(names).toContain('MALE_GROIN_FIELD');
    expect(names).toContain('MALE_HOLD_FIELD');
    // (and hers as they were)
    for (const f of ['BIRTH_NORMALS_FIELD', 'HIP_TURN_FIELD', 'SIT_BELLY_FIELD', 'ARMPIT_RELAX_FIELD']) expect(names).toContain(f);
  });
  it('her groin\'s ride behind her opening is hers alone: on him that smoothing is ridden all round', () => {
    const ride = /poseRide: \(name\) => \(([^\n]*)\),/.exec(source);
    expect(ride).toBeTruthy();
    expect(ride![1]).toContain('!isMaleModel(');
    expect(ride![1]).toContain('groinRide()');
  });
});
