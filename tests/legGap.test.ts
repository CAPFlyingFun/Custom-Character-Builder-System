/**
 * The space between her legs (src/sarahlab/legGap.ts): HALFWAY, as the room lays it from `public/models/sarah-v2-leg-gap.bin`.
 */
import { readFileSync } from 'node:fs';
import { beforeAll, describe, expect, it } from 'vitest';
import { loadBody } from '../scripts/preview/body.mjs';
import { LEG_GAP, LEG_GAP_PATH, encodeLegGap, legGapField, legGapsAcross, parseLegGap } from '../src/sarahlab/legGap';

describe('the space between her legs', () => {
  let her0: Float32Array, index: Uint32Array, field: ReturnType<typeof legGapField>;
  beforeAll(async () => {
    const body = await loadBody({ picture: false });
    const raw = readFileSync('scripts/data/sarah-v2-shaped-0.bin'), m = new Float32Array(raw.buffer, raw.byteOffset, raw.byteLength / 4);
    her0 = new Float32Array(m.length);
    for (let i = 0; i < m.length; i += 3) { her0[i] = 0.89974678 * m[i]; her0[i + 1] = 0.89974678 * m[i + 1] + 0.8002533; her0[i + 2] = 0.89974678 * m[i + 2] - 0.0340415; }
    index = body.index; field = legGapField(her0, index);
  }, 120_000);

  it('is the file the room lays', () => {
    const file = readFileSync(`public/${LEG_GAP_PATH}`), made = encodeLegGap(field);
    expect(Buffer.compare(file, Buffer.from(made))).toBe(0);
    const back = parseLegGap(file.buffer.slice(file.byteOffset, file.byteOffset + file.byteLength));
    expect(back?.index.length).toBe(field.index.length);
  });

  it('opens her gap halfway to 6 cm, 3 cm under its top (MEASURED before: 4.5, 1.9, 1.5 cm)', () => {
    const after = Float32Array.from(her0);
    for (let k = 0; k < field.index.length; k++) after[field.index[k] * 3] += field.move[k * 3];
    const zs = [0, -0.03, -0.06], before = legGapsAcross(her0, index, zs, [-0.03]), now = legGapsAcross(after, index, zs, [-0.03]);
    expect(before.gap.map((r) => +(r[0] * 100).toFixed(1))).toEqual([4.5, 1.9, 1.5]);
    expect(now.gap.map((r) => +(r[0] * 100).toFixed(1))).toEqual([5.3, 4.0, 3.7]);
    // (the top of her gap, her crotch, where it was: her middle is held)
    now.roof.forEach((r, k) => expect(Math.abs(r - before.roof[k])).toBeLessThan(1e-4));
  });

  it('moves her straight out from her middle, never her middle, and only round her crotch', () => {
    let most = 0;
    for (let k = 0; k < field.index.length; k++) {
      const i = field.index[k], x = her0[i * 3], y = her0[i * 3 + 1], dx = field.move[k * 3];
      expect(field.move[k * 3 + 1]).toBe(0); expect(field.move[k * 3 + 2]).toBe(0);
      if (Math.abs(x) < LEG_GAP.middle) expect(dx).toBe(0);
      if (dx !== 0) { expect(Math.sign(dx)).toBe(Math.sign(x)); expect(Math.abs(x)).toBeLessThan(LEG_GAP.region.x); expect(y).toBeLessThan(0.95); expect(y).toBeGreaterThan(0.45); }
      most = Math.max(most, Math.abs(dx));
    }
    expect(most).toBeGreaterThan(0.010); expect(most).toBeLessThan(0.0135);
  });
});
