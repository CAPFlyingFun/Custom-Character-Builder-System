import { describe, expect, it } from 'vitest';
import { STRIP_UNTANGLE, untangleStrip } from '../src/sarahlab/ownSkin/bodyFine';
import { OWN_PART } from '../src/sarahlab/ownSkin/template';
import { OWN_OPENING_PART } from '../src/sarahlab/ownSkin/patches';

// A sheet in the strip (her opening's outer rings), 2 mm a quad, facing +z; a column of its points pulled back across the one
// before it, so the quads beside it turn over -- as the strip's quads did where her opening meets the gusset and her thighs.
function sheet(part = OWN_OPENING_PART, ring = 2) {
  const W = 12, H = 10, mm = 0.002, pos: number[] = [], quads: number[] = [];
  for (let j = 0; j <= H; j++) for (let i = 0; i <= W; i++) pos.push(i * mm, j * mm, 0);
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) { const a = j * (W + 1) + i; quads.push(a, a + 1, a + W + 2, a + W + 1); }
  const n = pos.length / 3;
  return { t: { count: n, quads, part: new Array(n).fill(part), ring: new Array(n).fill(ring) }, pos: Float64Array.from(pos), W, H, mm };
}
const turned = (s: ReturnType<typeof sheet>) => {
  let c = 0;
  for (let q = 0; q < s.t.quads.length; q += 4) {
    const [a, b, , d] = [0, 1, 2, 3].map((k) => s.t.quads[q + k]);
    const ux = s.pos[b * 3] - s.pos[a * 3], uy = s.pos[b * 3 + 1] - s.pos[a * 3 + 1], wx = s.pos[d * 3] - s.pos[a * 3], wy = s.pos[d * 3 + 1] - s.pos[a * 3 + 1];
    if (ux * wy - uy * wx < 0) c++;
  }
  return c;
};

describe("the strip's folds untangled (untangleStrip)", () => {
  it('turns a fold back over, and leaves the sheet flat', () => {
    const s = sheet();
    for (let j = 3; j <= 7; j++) { const v = j * (s.W + 1) + 6; s.pos[v * 3] = 4.6 * s.mm; s.pos[v * 3 + 2] = 0.0003; }
    expect(turned(s)).toBeGreaterThan(0);
    const r = untangleStrip(s.t, s.pos);
    expect(r.folds[0]).toBeGreaterThan(0);
    expect(r.folds[1]).toBe(0);
    expect(turned(s)).toBe(0);
    for (let v = 0; v < s.t.count; v++) expect(Math.abs(s.pos[v * 3 + 2])).toBeLessThan(0.0004);
    // no point moves further than `cap` a round
    expect(r.most).toBeLessThanOrEqual(STRIP_UNTANGLE.cap * r.rounds + 1e-9);
  });

  it('moves nothing where nothing is folded, or outside the strip', () => {
    const s = sheet(), was = Float64Array.from(s.pos), r = untangleStrip(s.t, s.pos);
    expect(r.moved.length).toBe(0); expect(Array.from(s.pos)).toEqual(Array.from(was));
    const out = sheet(OWN_PART.trunk);
    for (let j = 3; j <= 7; j++) { const v = j * (out.W + 1) + 6; out.pos[v * 3] = 4.6 * out.mm; }
    const before = Float64Array.from(out.pos);
    expect(untangleStrip(out.t, out.pos).moved.length).toBe(0);
    expect(Array.from(out.pos)).toEqual(Array.from(before));
    // a leg's ring past `legRings` is not the strip's
    const far = sheet(OWN_PART.legL, STRIP_UNTANGLE.legRings + 1);
    for (let j = 3; j <= 7; j++) { const v = j * (far.W + 1) + 6; far.pos[v * 3] = 4.6 * far.mm; }
    expect(untangleStrip(far.t, far.pos).moved.length).toBe(0);
  });
});
