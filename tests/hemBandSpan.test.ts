import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { convexHull, gradientInto, toOutline, HEM_SPAN } from '../src/sarahlab/hemBand';

// A painted shirt's hem band spans a groove of hers (hemBand.ts, `HEM_SPAN`): at each height along its hem, the convex
// outline round her cross-section -- a taut band -- and each of its places out to it, square to the outline's side.

/** A cross-section with a groove at its back: a circle of radius 1 whose points within `half` of angle -90 degrees are
 *  pushed `deep` in toward the middle, deepest at -90 (a V). */
function grooved(n: number, half: number, deep: number): number[] {
  const xy: number[] = [];
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2 - Math.PI, off = Math.abs(a + Math.PI / 2), r = off < half ? 1 - deep * (1 - off / half) : 1;
    xy.push(Math.cos(a) * r, Math.sin(a) * r);
  }
  return xy;
}

describe('the span across a groove', () => {
  it('a convex outline goes round the groove and keeps the round of her', () => {
    const xy = grooved(360, 0.35, 0.3), at = convexHull(xy);
    // every point is on or inside it, counter-clockwise
    const H = new Float64Array(at.length * 2);
    at.forEach((q, k) => { H[k * 2] = xy[q * 2]; H[k * 2 + 1] = xy[q * 2 + 1]; });
    let area = 0;
    for (let k = 0; k < at.length; k++) { const j = (k + 1) % at.length; area += H[k * 2] * H[j * 2 + 1] - H[j * 2] * H[k * 2 + 1]; }
    expect(area).toBeGreaterThan(0);
    // none of the groove's points but its two lips is a corner of it
    const inGroove = at.filter((q) => Math.abs(Math.atan2(xy[q * 2 + 1], xy[q * 2]) + Math.PI / 2) < 0.34);
    expect(inGroove.length).toBe(0);
  });

  it('a point in the groove is moved square to the side over it, out to it; a point on the round of her, not at all', () => {
    const xy = grooved(360, 0.35, 0.3), at = convexHull(xy), H = new Float64Array(at.length * 2), out = [0, 0, 0, 0];
    at.forEach((q, k) => { H[k * 2] = xy[q * 2]; H[k * 2 + 1] = xy[q * 2 + 1]; });
    // the groove's floor (0, -0.7): out to the chord between its lips, y = -cos(0.35)
    toOutline(H, 0, -0.7, out);
    expect(out[0]).toBeCloseTo(0, 6);
    expect(-0.7 + out[1]).toBeCloseTo(-Math.cos(0.35), 3);
    // a point on the round of her (on its side, 90 degrees round): within a hair of the outline, so hardly moved
    toOutline(H, 1, 0, out);
    expect(Math.hypot(out[0], out[1])).toBeLessThan(1e-3);
    // two points on the groove's two walls at one height: moved the same way (all under one side), so never crossing
    const a = [0.1, -0.8], b = [-0.1, -0.8], oa = [0, 0, 0, 0], ob = [0, 0, 0, 0];
    toOutline(H, a[0], a[1], oa); toOutline(H, b[0], b[1], ob);
    expect(oa[2]).toBe(ob[2]);
    expect(a[0] + oa[0]).toBeGreaterThan(b[0] + ob[0]);
    // where along the side it lies, 0..1, the two walls either side of its middle
    expect(oa[3]).toBeGreaterThan(0.5);
    expect(ob[3]).toBeLessThan(0.5);
  });

  it('the way a number rises over triangles is told whatever their sizes', () => {
    // a height laid on a tilted plane's triangles: its rise is the plane's up-slope, times their area
    const P = [0, 0, 0, 1, 0, 0, 0, 1, 1, 1, 1, 1], f = [0, 0, 1, 1], g = new THREE.Vector3();
    gradientInto(P, f, 0, 1, 2, g);
    gradientInto(P, f, 1, 3, 2, g);
    // over the plane y = z, the number y climbs along (0, 1, 1) / sqrt 2, by 1 / sqrt 2 a unit; the two triangles' area is sqrt 2
    const n = g.clone().normalize();
    expect(n.x).toBeCloseTo(0, 9);
    expect(n.y).toBeCloseTo(Math.SQRT1_2, 9);
    expect(n.z).toBeCloseTo(Math.SQRT1_2, 9);
    expect(g.length()).toBeCloseTo(Math.SQRT2 * Math.SQRT1_2, 9);
  });

  it('its numbers are GAME TUNING within reason', () => {
    expect(HEM_SPAN.groove[0]).toBeLessThan(HEM_SPAN.groove[1]);
    expect(HEM_SPAN.back[0]).toBeLessThan(HEM_SPAN.back[1]);
    expect(HEM_SPAN.lit[0]).toBeLessThan(HEM_SPAN.lit[1]);
    expect(HEM_SPAN.most).toBeGreaterThan(HEM_SPAN.groove[1]);
  });
});
