import { describe, expect, it } from 'vitest';
import { strFromU8, unzipSync } from 'fflate';
import {
  SPRITE_FORMAT, SPRITE_JSON_NAME, SPRITE_PNG_NAME, cameraYaw, cleanTakes, directionsOf, matte, packSprite, planSheet,
  sheetFile, spriteFileName, type SpriteOptions,
} from '../src/sarahlab/spriteExport';

const deg = (r: number) => Math.round((r * 180) / Math.PI);
const opts = (over: Partial<SpriteOptions> = {}): SpriteOptions => ({
  name: 'Mary', directions: 8, elevation: 30, frameSize: 128, fps: 10,
  takes: [{ name: 'still', kind: 'still', frames: 1 }, { name: 'walk', kind: 'walk', frames: 8 }], ...over,
});

describe('sprites for PocketForge', () => {
  it('stands the camera so direction 0 faces right and the directions go round counter-clockwise', () => {
    // she faces +z; the camera on her right side (-x) sees her face screen-right
    expect(deg(cameraYaw(0))).toBe(-90);
    expect(Math.abs(deg(cameraYaw(90)))).toBe(180); // behind her: facing away, up the screen
    expect(deg(cameraYaw(180))).toBe(90);
    expect(deg(cameraYaw(270))).toBe(0); // in front of her: facing the camera, down the screen
    expect(directionsOf(4)).toEqual([0, 90, 180, 270]);
    expect(directionsOf(1)).toEqual([0]);
  });

  it('lays out a row for each animation and direction, a column for each frame', () => {
    const plan = planSheet(opts());
    expect(plan.cols).toBe(8);
    expect(plan.rows).toBe(16);
    expect(plan.anims).toEqual([{ name: 'still', frames: 1, row: 0 }, { name: 'walk', frames: 8, row: 8 }]);
    expect(plan.width).toBe(1024);
    expect(plan.height).toBe(2048);
    expect(plan.tooBig).toBeNull();
  });

  it('refuses a sheet too big for a phone, and an empty one', () => {
    expect(planSheet(opts({ frameSize: 256, takes: Array.from({ length: 3 }, (_, i) => ({ name: `w${i}`, kind: 'walk' as const, frames: 16 })) })).tooBig).toMatch(/too big/);
    expect(planSheet(opts({ takes: [] })).tooBig).toMatch(/at least one/);
  });

  it('gives animations names fit for code, unique, and one frame to a still or a pose', () => {
    const t = cleanTakes([{ name: 'Hands on hips!', kind: 'pose', frames: 9 }, { name: 'Hands on hips', kind: 'pose', frames: 1 }, { name: '', kind: 'walk', frames: 99 }]);
    expect(t.map((x) => x.name)).toEqual(['Hands_on_hips', 'Hands_on_hips2', 'anim3']);
    expect(t.map((x) => x.frames)).toEqual([1, 1, 32]);
  });

  it('works out a see-through edge from a shot over black and one over white', () => {
    // pixel 0: background (black / white), pixel 1: her, solid red, pixel 2: half her red over each background
    const black = new Uint8ClampedArray([0, 0, 0, 255, 200, 0, 0, 255, 100, 0, 0, 255]);
    const white = new Uint8ClampedArray([255, 255, 255, 255, 200, 0, 0, 255, 228, 128, 128, 255]);
    const m = matte(black, white);
    expect([...m.slice(0, 4)]).toEqual([0, 0, 0, 0]);
    expect([...m.slice(4, 8)]).toEqual([200, 0, 0, 255]);
    expect(m[11]).toBeGreaterThan(125); expect(m[11]).toBeLessThan(130);
    expect(m[8]).toBeGreaterThan(195); expect(m[8]).toBeLessThan(205);
  });

  it('packs sprite.json and sheet.png as PocketForge reads them', () => {
    const o = opts(), plan = planSheet(o);
    const bytes = packSprite(sheetFile(o, plan, 'v2-body', '2026-11-28T00:00:00Z'), new Uint8Array([1, 2, 3]));
    const files = unzipSync(bytes);
    const json = JSON.parse(strFromU8(files[SPRITE_JSON_NAME]));
    expect(json.format).toBe(SPRITE_FORMAT);
    expect(json).toMatchObject({ name: 'Mary', frameW: 128, frameH: 128, cols: 8, rows: 16, directions: 8, fps: 10 });
    expect(json.source).toEqual({ app: 'CCBS', model: 'v2-body', elevation: 30, made: '2026-11-28T00:00:00Z' });
    expect([...files[SPRITE_PNG_NAME]]).toEqual([1, 2, 3]);
    expect(spriteFileName('Mary Fisher')).toBe('Mary-Fisher-sprites.pfsprite.zip');
  });
});
