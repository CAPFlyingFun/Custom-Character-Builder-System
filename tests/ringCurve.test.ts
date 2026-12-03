import { describe, expect, it } from 'vitest';
import { ringWave, sideBend } from '../src/sarahlab/skirt/ringCurve';

/** A ring of `n` points round an ellipse (first her front, +z), its height `height(z)`; a ripple of `amp` every `every` points. */
function ring(n: number, height: (z: number) => number, amp = 0, every = 3): Float32Array {
  const out = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) {
    const t = (i / n) * Math.PI * 2, bump = amp * Math.sin((i / every) * Math.PI * 2), z = 0.13 * Math.cos(t);
    out[i * 3] = 0.17 * Math.sin(t); out[i * 3 + 1] = height(z) + bump; out[i * 3 + 2] = z;
  }
  return out;
}

describe('readings of a skirt\'s top (2026-12-03: latched at her hips, "a straight line all around… not bow up")', () => {
  it('a straight ring from the side reads straight: down to her front, level behind', () => {
    const x = ring(72, (z) => (z > 0 ? 0.98 - 0.4 * z : 0.98));
    const b = sideBend(x, 0, 72);
    expect(b.front).toBeLessThan(1e-6);
    expect(b.back).toBeLessThan(1e-6);
  });

  it('a ring that bows up behind her reads as bent, by how much', () => {
    // half-way to her back's middle 3 cm over the straight line from the latches to it (level), as a bow
    const x = ring(72, (z) => (z > 0 ? 0.98 - 0.4 * z : 0.98 + 0.03 * Math.sin(Math.PI * (-z / 0.13))));
    const b = sideBend(x, 0, 72);
    expect(b.front).toBeLessThan(1e-6);
    expect(b.back).toBeGreaterThan(0.025); expect(b.back).toBeLessThan(0.031);
  });

  it('a ripple from one spot of her skin to the next reads as wavy', () => {
    const smooth = ringWave(ring(72, () => 0.98), 0, 72), rippled = ringWave(ring(72, () => 0.98, 0.004, 3), 0, 72);
    expect(smooth.most).toBeLessThan(0.0008);
    expect(smooth.heightSpread).toBeLessThan(1e-6);
    expect(rippled.most).toBeGreaterThan(0.004);
  });
});
