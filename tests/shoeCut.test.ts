import { describe, expect, it } from 'vitest';
import { SHOE_CUT, coveredByShoes, shoeOutline, uncoveredTriangles } from '../src/sarahlab/gameSkin/shoeCut';

/** A shoe as a ring of walls round an ankle at (0, 0): its rim 0.11 m high behind, 0.08 in front, reaching 0.05 m out
 * (0.16 m forward to its toe), its sole at 0. Its top ring is its collar. */
function shoe(): { position: Float32Array; collar: number[] } {
  const P: number[] = [], collar: number[] = [];
  for (let k = 0; k < 72; k++) {
    const a = (k / 72) * 2 * Math.PI, ahead = Math.max(0, Math.cos(a)), r = 0.05 + 0.11 * ahead ** 4, rim = 0.11 - 0.03 * ahead;
    for (const y of [0, 0.03, rim]) { if (y === rim) collar.push(P.length / 3); P.push(r * Math.cos(a), y, r * Math.sin(a)); }
  }
  return { position: Float32Array.from(P), collar };
}

describe('what of a game skin her shoes cover', () => {
  const s = shoeOutline(shoe().position, shoe().collar);

  it('reads a shoe\'s rim round its collar\'s middle', () => {
    expect(Math.abs(s.middle[0])).toBeLessThan(0.02);
    expect(Math.abs(s.middle[1])).toBeLessThan(1e-6);
    const behind = s.rim[Math.floor(s.bins / 2)], ahead = s.rim[0];
    expect(Math.max(behind, ahead)).toBeCloseTo(0.11, 2);
    expect(Math.min(...s.rim)).toBeGreaterThan(0.079);
  });

  it('covers her foot under the rim, and not her ankle over it, nor what is beside the shoe', () => {
    const pts = Float32Array.from([
      0.12, 0.02, 0, // her toes, inside the shoe
      -0.04, 0.05, 0, // her heel, under the collar
      -0.04, 0.11 - SHOE_CUT.margin / 2, 0, // just under the collar's top: kept (the band its padding hides)
      0, 0.16, 0, // her shin, over it
      0, 0.05, 0.2, // beside the shoe (her other foot's place)
    ]);
    expect(Array.from(coveredByShoes(pts, [s]))).toEqual([1, 1, 0, 0, 0]);
  });

  it('leaves out only the triangles all of whose points are covered', () => {
    const covered = Uint8Array.from([1, 1, 1, 0, 1]);
    const out = uncoveredTriangles([0, 1, 2, 1, 2, 3, 2, 4, 0], covered);
    expect(out.removed).toBe(2);
    expect(Array.from(out.index)).toEqual([1, 2, 3]);
  });

  it('refuses a shoe with no collar', () => {
    expect(() => shoeOutline(shoe().position, [])).toThrow(/collar/);
  });
});
