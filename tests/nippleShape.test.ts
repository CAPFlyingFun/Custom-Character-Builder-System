import { describe, expect, it } from 'vitest';
import { nippleField, NIPPLES, NIPPLES_FIELD } from '../src/sarahlab/nippleShape';
import { bodyShapeFieldWeights } from '../src/sarahlab/sarahLabTool';
import { BODY_CONTROLS, defaultBodyShape, setControl } from '../src/actor/bodyShape';

/** A ball of radius `r` about `c` (a breast's front for the test), outward winding. */
function ball(c: readonly number[], r: number, rings = 48, segs = 96) {
  const pos: number[] = [], index: number[] = [], normal: number[] = [];
  for (let i = 0; i <= rings; i++) for (let j = 0; j < segs; j++) {
    const th = (Math.PI * i) / rings, ph = (2 * Math.PI * j) / segs, n = [Math.sin(th) * Math.cos(ph), Math.sin(th) * Math.sin(ph), Math.cos(th)];
    pos.push(c[0] + r * n[0], c[1] + r * n[1], c[2] + r * n[2]); normal.push(...n);
  }
  const at = (i: number, j: number) => i * segs + (j % segs);
  for (let i = 0; i < rings; i++) for (let j = 0; j < segs; j++) index.push(at(i, j), at(i + 1, j), at(i, j + 1), at(i, j + 1), at(i + 1, j), at(i + 1, j + 1));
  return { pos, index, normal };
}

describe('her nipples, flat to out', () => {
  it('is a control from 0 to 200, 100 as she is, its field weighed only over 100', () => {
    const spec = BODY_CONTROLS.find((c) => c.key === 'nipples')!;
    expect([spec.min, spec.max, spec.fallback, spec.group]).toEqual([0, 200, 100, 'breasts']);
    const at = (v: number) => bodyShapeFieldWeights(setControl(defaultBodyShape(), 'nipples', v), 100)[NIPPLES_FIELD];
    expect(at(100)).toBe(0); expect(at(0)).toBe(0); expect(at(150)).toBeCloseTo(0.5); expect(at(200)).toBe(1);
  });

  it('stands a nipple and its areola out along her skin, and nothing past the areola', () => {
    // a ball whose front passes through the areola's middle, facing +z there
    const c = NIPPLES.at[0], r = 0.08, B = ball([c[0], c[1], c[2] - r], r);
    const f = nippleField(B.pos, B.index, B.normal, { ...NIPPLES, at: [c] });
    expect(f.most).toBeGreaterThan(0.9 * (NIPPLES.nipple.h + NIPPLES.areola.h));
    expect(f.most).toBeLessThanOrEqual(NIPPLES.nipple.h + NIPPLES.areola.h + 1e-9);
    for (let k = 0; k < f.index.length; k++) {
      const v = f.index[k], d = Math.hypot(B.pos[v * 3] - c[0], B.pos[v * 3 + 1] - c[1], B.pos[v * 3 + 2] - c[2]), m = Math.hypot(f.move[k * 3], f.move[k * 3 + 1], f.move[k * 3 + 2]);
      if (d > NIPPLES.areola.r * 1.05) expect(m).toBe(0);
      // outward, along her skin's facing there
      if (m > 0) expect(f.move[k * 3 + 2]).toBeGreaterThan(0);
    }
    // her facing turns on the nipple's slope
    expect(f.normal.some((x) => Math.abs(x) > 0.05)).toBe(true);
  });
});
