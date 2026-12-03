import { describe, expect, it } from 'vitest';
import { RING_ANCHORS, ringWave, smoothRing } from '../src/sarahlab/skirt/ringCurve';

/** A ring of `n` points round an ellipse at height `y`, with a ripple of `amp` every `every` points (in and out, and up and down). */
function ring(n: number, amp = 0, every = 3, from = 0): Float32Array {
  const out = new Float32Array((from + n) * 3);
  for (let i = 0; i < n; i++) {
    const t = (i / n) * Math.PI * 2, bump = amp * Math.sin((i / every) * Math.PI * 2);
    out[(from + i) * 3] = (0.17 + bump) * Math.cos(t);
    out[(from + i) * 3 + 1] = 0.95 + bump;
    out[(from + i) * 3 + 2] = (0.13 + bump) * Math.sin(t);
  }
  return out;
}

describe('a skirt\'s top edge: one smooth curve through 4 to 8 anchors (Joshua, 2026-12-03)', () => {
  it('keeps her shape at the scale of a hand: an ellipse round her hips moves under a millimetre', () => {
    const x = ring(72);
    const moved = smoothRing(x, 0, 72, 8);
    expect(moved).toBeLessThan(0.001);
    expect(ringWave(x, 0, 72).heightSpread).toBeLessThan(1e-6);
  });

  it('takes out a ripple from one spot of her skin to the next', () => {
    const x = ring(72, 0.004, 3), before = ringWave(x, 0, 72);
    smoothRing(x, 0, 72, 8);
    const after = ringWave(x, 0, 72);
    expect(before.most).toBeGreaterThan(0.004);
    expect(after.most).toBeLessThan(before.most / 10);
    expect(after.heightSpread).toBeLessThan(before.heightSpread / 10);
  });

  it('works on the ring where it is (a slot past the first), and leaves the rest alone', () => {
    const x = ring(72, 0.004, 3, 10);
    const head = x.slice(0, 30);
    smoothRing(x, 10, 72, 6);
    expect(Array.from(x.slice(0, 30))).toEqual(Array.from(head));
    expect(ringWave(x, 10, 72).most).toBeLessThan(0.0008); // (an ellipse of 72 points has 0.65 mm of its own)
  });

  it('holds the anchors to his 4 to 8, and leaves a ring too few to fit as it is', () => {
    expect(RING_ANCHORS).toMatchObject({ least: 4, most: 8, default: 8 });
    // 30 anchors asked: 8 used -- a 3-point ripple is still taken out
    const x = ring(72, 0.004, 3);
    smoothRing(x, 0, 72, 30);
    expect(ringWave(x, 0, 72).most).toBeLessThan(0.0008);
    // 10 points, 8 anchors: under twice as many points as anchors, untouched
    const y = ring(10, 0.004, 3), was = y.slice();
    expect(smoothRing(y, 0, 10, 8)).toBe(0);
    expect(Array.from(y)).toEqual(Array.from(was));
  });

  it('keeps an egg-shaped ring to a millimetre with 8 anchors; with 4 it drifts centimetres (8 is the default)', () => {
    // her ring under a big belly is wider in front than behind: an egg, not an ellipse
    const n = 72, x = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) { const t = (i / n) * Math.PI * 2, r = 0.16 + 0.03 * Math.cos(t); x[i * 3] = r * Math.cos(t); x[i * 3 + 1] = 0.9 + 0.02 * Math.cos(t); x[i * 3 + 2] = r * Math.sin(t); }
    const four = x.slice(), eight = x.slice();
    expect(smoothRing(eight, 0, n, 8)).toBeLessThan(0.001);
    const drift = smoothRing(four, 0, n, 4);
    expect(drift).toBeGreaterThan(0.01); expect(drift).toBeLessThan(0.02);
  });
});
