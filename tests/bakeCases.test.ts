import { readFileSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { SKIRT_CASES, pointsOf, skirtThroughTee } from '../src/sarahlab/bakeCases';
import { OUTFITS, outfitNamed } from '../src/sarahlab/sarahLabTool';

/** A skirt of `cols` columns and `rows` rows, a tube of radius `r` from `top` down 2 cm a row; a tee a tube of radius `tr` from 1.3 m down to `hem`. */
function tube(cols: number, rows: number, r: number, top: number): Float32Array {
  const x = new Float32Array(cols * rows * 3);
  for (let row = 0; row < rows; row++) for (let c = 0; c < cols; c++) { const t = (c / cols) * Math.PI * 2, p = (row * cols + c) * 3; x[p] = r * Math.cos(t); x[p + 1] = top - row * 0.02; x[p + 2] = r * Math.sin(t); }
  return x;
}
function tee(r: number, hem: number): Float32Array {
  const out: number[] = [];
  for (let y = 1.3; y >= hem - 1e-9; y -= 0.01) for (let k = 0; k < 180; k++) { const t = (k / 180) * Math.PI * 2; out.push(r * Math.cos(t), y, r * Math.sin(t)); }
  return Float32Array.from(out);
}

describe('the bake room\'s cases (Joshua, 2026-12-03: "a script in your DEV room that will automatically run each one after the other")', () => {
  it('name outfits the room has, each case its own id, and every case takes a picture', () => {
    const ids = new Set<string>();
    for (const c of SKIRT_CASES) {
      expect(ids.has(c.id), c.id).toBe(false); ids.add(c.id);
      if (c.outfit) expect(outfitNamed(c.outfit), c.outfit).toBeGreaterThanOrEqual(0);
      expect(c.views.length, c.id).toBeGreaterThan(0);
      if (c.belly !== undefined) { expect(c.belly).toBeGreaterThanOrEqual(0); expect(c.belly).toBeLessThanOrEqual(200); }
    }
    // the pencil and the tee over it are on the menu; the three others are run all the same (to see whether they can come back)
    expect(OUTFITS[outfitNamed('cloth tee over pencil skirt (under belly)')].skirt?.fit).toBe(0);
  });

  it('call only hooks the room has', () => {
    const room = readFileSync(path.join(process.cwd(), 'src/sarahlab/SarahLabScene.ts'), 'utf8');
    const used = new Set(['wearOutfitNamed', 'garmentWorn', 'crease', 'skirt', 'skirtTop', 'skirtPoints', 'teePoints', 'teeOverSkirt', 'bump', 'hold', 'animate', 'aim', 'frames', 'picture', 'stageShare']);
    for (const c of SKIRT_CASES) for (const [name] of c.set ?? []) used.add(name);
    for (const name of used) expect(room.includes(`        ${name}: (`), name).toBe(true);
  });

  it('read the points the hooks hand back', () => {
    const x = Float32Array.from([0.5, -1, 2.25]), b = new Uint8Array(x.buffer);
    let s = ''; for (const v of b) s += String.fromCharCode(v);
    expect(Array.from(pointsOf(btoa(s)))).toEqual([0.5, -1, 2.25]);
  });

  it('tell a skirt inside the tee from one that stands through it', () => {
    // a skirt 16 cm round her axis from 1.0 m down, a tee 17.5 cm round to 0.9 m: none of it outside
    const inside = skirtThroughTee(tube(72, 20, 0.16, 1.0), 72, 20, tee(0.175, 0.9), 0.003);
    expect(inside.underTee).toBeGreaterThan(0);
    expect(inside.outside).toBe(0);
    expect(inside.teeHemCm).toBeCloseTo(90, 0);
    expect(inside.skirtTopCm).toEqual([100, 100]);
    // the same skirt 19 cm round: through the tee by 12 mm (17.5 + 0.3 for the tee drawn out of where it is simulated)
    const through = skirtThroughTee(tube(72, 20, 0.19, 1.0), 72, 20, tee(0.175, 0.9), 0.003);
    expect(through.outside).toBe(through.underTee);
    expect(through.outsideMostMm).toBeCloseTo(12, 0);
    // under the tee's hem nothing is set against it
    const below = skirtThroughTee(tube(72, 5, 0.19, 0.85), 72, 5, tee(0.175, 0.9), 0.003);
    expect(below.underTee).toBe(0);
  });
});
