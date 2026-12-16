import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { bareUnder, convexHull, gradientInto, toOutline, HEM_SPAN } from '../src/sarahlab/hemBand';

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

// Her skin under the span is bare of the shirt's paint (Joshua, 2026-12-16: "remove the painted part under the hem… It looks
// weird with both"): one value a point of hers, as a shirt's drape's "hangs clear of her" is (`fabricMaterial.setHang`:
// the shirt's paint off past 0.5) -- 0.5 where the span stands `bare` off her, read between her points as its lift is.
describe('her skin under the span is bare of the shirt', () => {
  const bare = 0.003;
  it('is over a half where the span stands more than `bare` off her, and nothing where it does not lift her', () => {
    // her points 0..5; the band's points laid from 1, 2, 3 and 4, lifted 0, bare / 2, bare, 4 bare
    const out = new Float32Array(6).fill(9);
    const n = bareUnder([0, bare / 2, bare, 4 * bare], [1, 2, 3, 4], 4, null, bare, out);
    expect(Array.from(out)).toEqual([0, 0, 0.25, 0.5, 2, 0].map((x) => Math.fround(x)));
    expect(n).toBe(1);
  });
  it('gives her copies of one point (her texture\'s seams) the most of them', () => {
    // her point 4 is a copy of 1 (weld: its first copy); the band has only 4, lifted 2 bare
    const out = new Float32Array(5);
    const n = bareUnder([2 * bare], [4], 1, [0, 1, 2, 3, 1], bare, out);
    expect(out[1]).toBe(1);
    expect(out[4]).toBe(1);
    expect(n).toBe(2);
  });
  it('lays nothing with no span or no `bare`', () => {
    const out = new Float32Array(3).fill(1);
    expect(bareUnder([], [], 0, null, bare, out)).toBe(0);
    expect(Array.from(out)).toEqual([0, 0, 0]);
    expect(bareUnder([1], [0], 1, null, 0, out)).toBe(0);
    expect(HEM_SPAN.bare[0]).toBeGreaterThan(0);
    expect(HEM_SPAN.bare[0]).toBeLessThan(HEM_SPAN.bare[1]);
    expect(HEM_SPAN.bare[1]).toBeLessThanOrEqual(HEM_SPAN.groove[0]);
    expect(HEM_SPAN.bare[2]).toBeLessThan(HEM_SPAN.above);
  });
  it('takes each point\'s own `bare` (over its ease more: her skin\'s roundness stands through it there)', () => {
    const out = new Float32Array(2);
    // the same lift, 6 mm: bare within its band (3 mm), not over its ease (8 mm)
    expect(bareUnder([0.006, 0.006], [0, 1], 2, null, [0.003, 0.008], out)).toBe(1);
    expect(out[0]).toBeCloseTo(1);
    expect(out[1]).toBeCloseTo(0.375);
  });
});
