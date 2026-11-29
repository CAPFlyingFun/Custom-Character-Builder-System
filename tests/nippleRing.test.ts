/**
 * HIS NIPPLES, FOUND BY THE SKIN ROUND EACH (bodyDetail.ts `nippleWay: 'ring'`; a fault found 2026-11-29: found by his pecs'
 * apexes, BREAST DETAIL softened a point of each pec 4 to 5 cm from his nipple). Each side's strongest bump over the plane
 * of the skin round it -- not the most forward point of a slope, and not a bump lower than `least`.
 */
import { describe, expect, it } from 'vitest';
import { BODY_REGIONS, type BodyMap } from '../src/sarahlab/bodyRegions';
import { nipplesByRing } from '../src/sarahlab/bodyDetail';

const CHEST = BODY_REGIONS.findIndex((r) => r.id === 'chest') + 1;

/** A chest 30 cm wide and 20 tall, leaning back (its top 4 cm further forward: its most forward point is its top edge), bumps where asked. */
function chest(bumps: readonly (readonly [number, number, number])[]) {
  const step = 0.004, nx = 76, ny = 51, n = nx * ny, P = new Float32Array(n * 3);
  const region = new Uint8Array(n).fill(CHEST), front = new Int8Array(n).fill(1), across = new Float32Array(n), trunk = new Float32Array(n);
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
    const v = j * nx + i, x = (i - (nx - 1) / 2) * step, y = 1.15 + j * step;
    let z = 0.1 + (y - 1.15) * 0.2;
    for (const [bx, by, h] of bumps) { const d = Math.hypot(x - bx, y - by); z += h * Math.exp(-(d * d) / (2 * 0.004 * 0.004)); }
    P[v * 3] = x; P[v * 3 + 1] = y; P[v * 3 + 2] = z;
    across[v] = Math.abs(x) / 0.19; trunk[v] = (y - 0.93) / 0.56;
  }
  return { P, map: { region, front, across, trunk, facing: 1, trunkLength: 0.56 } as unknown as BodyMap };
}
const at = (P: Float32Array, v: number) => [P[v * 3], P[v * 3 + 1]];

describe('his nipples, by the skin round each', () => {
  it('finds each side\'s bump, not the most forward point', () => {
    const c = chest([[0.12, 1.24, 0.009], [-0.11, 1.235, 0.009]]);
    const [l, r] = nipplesByRing(c.map, c.P, 0.56);
    expect(at(c.P, l)[0]).toBeCloseTo(0.12, 2); expect(at(c.P, l)[1]).toBeCloseTo(1.24, 2);
    expect(at(c.P, r)[0]).toBeCloseTo(-0.11, 2); expect(at(c.P, r)[1]).toBeCloseTo(1.235, 2);
  });
  it('finds none where nothing stands out', () => {
    const c = chest([[0.12, 1.24, 0.0005]]);
    expect(nipplesByRing(c.map, c.P, 0.56)).toEqual([-1, -1]);
  });
});
