/**
 * HIS DRAWN BOTTOMS IN HER BIRTH POSES (a fault found 2026-11-30): her groin's smoothing, laid on him with his legs apart,
 * reclining and seated, has its move along his skin evened (`fieldEven.ts`, the room's `MALE_NORMALS_EVEN`) and is ridden
 * by his garments all round (as v0.9.87's; hers is taken off behind her opening, which is hers); squatting it is not
 * evened, and its slide is taken off his garments over his hip joints (`MALE_NORMALS_RIDE`); and his briefs' leg openings
 * are cut where they lie on his skin in every pose but SQUAT (`LEG_ON_SKIN_NOT`).
 *
 * SarahLabScene.ts is the room itself and no test loads it: this reads its source, as the shader's tests read a program's
 * text. The room's own check: his briefs and boxer briefs pictured standing, walking, seated, with his legs apart,
 * squatting and reclining.
 */
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const source = readFileSync(new URL('../src/sarahlab/SarahLabScene.ts', import.meta.url), 'utf8');

describe('her groin\'s smoothing on him', () => {
  it('its move along his skin is evened, both where it is laid in a birth pose and where it is laid seated', () => {
    expect(source).toMatch(/const MALE_NORMALS_EVEN = (\d+);/);
    expect(Number(/const MALE_NORMALS_EVEN = (\d+);/.exec(source)![1])).toBeGreaterThan(0);
    expect(source).toContain('map.set(BIRTH_NORMALS_FIELD, evenHis(sitBellyUnderNormals ? offBump(smoothed) : smoothed));');
    expect(source).toMatch(/map\.set\(BIRTH_NORMALS_FIELD, evenHis\(offBump\(birthNormals\.compute\(/);
    // (on him alone)
    expect(source).toMatch(/const evenHis = [^\n]*isMaleModel\(SARAH_LAB_MODELS\[modelIndex\]\.id\) && maleNormalsEven > 0 && !MALE_NORMALS_NOT_EVEN\.has\(pose\)/);
    // (squatting not: its slide taken off over his hip joints instead)
    expect(source).toContain("const MALE_NORMALS_NOT_EVEN: ReadonlySet<string> = new Set(['squat']);");
    expect(source).toMatch(/poseRide: \(name\) => \(name !== BIRTH_NORMALS_FIELD \? null : !isMaleModel\(SARAH_LAB_MODELS\[modelIndex\]\.id\) \? groinRide\(\) : maleRide\(\)\),/);
  });
  it('his briefs\' leg openings are cut on his skin but squatting', () => {
    expect(source).toContain("const LEG_ON_SKIN_NOT: ReadonlySet<string> = new Set(['squat']);");
    expect(source).toContain('legOnSkin: () => legOnSkinSet ?? (LEG_ON_SKIN_NOT.has(pose) ? 0 : 1),');
  });
});
