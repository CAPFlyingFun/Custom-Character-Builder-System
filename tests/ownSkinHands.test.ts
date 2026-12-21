/**
 * OUR OWN SKIN'S HANDS, IN PROGRESS (`template.ts` `HAND_PLAN`, `handHole`; `weights.ts` `fingerOf`): off by default, laid by
 * `scripts/ownSkin/trunk.mts` with OWN_HANDS=1. The template with them: its counts, every edge in two quads turned opposite ways
 * (its wrist joined to its arm, its fingers and thumb closed), the hole its thumb starts from, and which finger each point is.
 */
import { describe, expect, it } from 'vitest';
import { HAND_FINE, HAND_PLAN, OWN_PART, TRUNK_PLAN, handHole, openEnds, trunkTemplate } from '../src/sarahlab/ownSkin/template';
import { fingerOf } from '../src/sarahlab/ownSkin/weights';

const plain = trunkTemplate(), t = trunkTemplate({ ...TRUNK_PLAN, hand: HAND_PLAN });
const isHand = (v: number) => t.part[v] === OWN_PART.handL || t.part[v] === OWN_PART.handR;
const point = (part: number, ring: number, col: number) => { for (let v = 0; v < t.count; v++) if (t.part[v] === part && t.ring[v] === ring && t.col[v] === col) return v; return -1; };

describe('our own skin: her hands (in progress)', () => {
  it('adds 347 points and 358 quads a hand, and leaves the rest as it was', () => {
    // a palm of 7 rings of 24; four fingers of 6 rings of 6 and a tip; a thumb of 5 rings of 6 and a tip
    expect(t.count - plain.count).toBe(2 * (7 * 24 + 4 * (6 * 6 + 1) + 5 * 6 + 1));
    expect((t.quads.length - plain.quads.length) / 4).toBe(2 * 358);
    for (let v = 0; v < plain.count; v++) expect([t.part[v], t.ring[v], t.col[v]]).toEqual([plain.part[v], plain.ring[v], plain.col[v]]);
  });

  it('closes each arm: every edge of a hand in two quads, turned opposite ways', () => {
    const used = new Map<string, number>(), key = (a: number, b: number) => `${a},${b}`;
    for (let q = 0; q < t.quads.length; q += 4) for (let i = 0; i < 4; i++) { const k = key(t.quads[q + i], t.quads[q + ((i + 1) % 4)]); used.set(k, (used.get(k) ?? 0) + 1); }
    let edges = 0;
    for (let q = 0; q < t.quads.length; q += 4) {
      if (![0, 1, 2, 3].some((i) => isHand(t.quads[q + i]))) continue;
      for (let i = 0; i < 4; i++) {
        const a = t.quads[q + i], b = t.quads[q + ((i + 1) % 4)];
        expect(used.get(key(a, b)), key(a, b)).toBe(1);
        expect(used.get(key(b, a)), `${key(a, b)} back`).toBe(1);
        edges++;
      }
    }
    expect(edges).toBe(2 * 358 * 4);
    expect(openEnds(t).length).toBe(3); // her neck and her two feet: no wrist is open
  });

  it('starts her thumb from a hole of six points on her palm by her index finger', () => {
    const rings = Array.from({ length: 8 }, (_, r) => Array.from({ length: 24 }, (_, c) => `${r}/${c}`));
    expect(handHole(rings, HAND_PLAN, 24)).toEqual(['4/1', '4/2', '4/3', '5/3', '5/2', '5/1']);
    // (the hole as it was: between her palm's columns 23 and 0)
    expect(handHole(rings, { ...HAND_PLAN, thumbRows: [3, 5], thumbCols: [23, 1] }, 24)).toEqual(['3/23', '3/0', '4/0', '5/0', '5/23', '4/23']);
    // its first ring's points are the hole's
    const hole = handHole(Array.from({ length: 8 }, (_, r) => Array.from({ length: 24 }, (_, c) => point(OWN_PART.handL, r, c))), HAND_PLAN, 24);
    const ring1 = [0, 1, 2, 3, 4, 5].map((k) => point(OWN_PART.handL, 1, 48 + k));
    for (let k = 0; k < 6; k++) expect(t.quads.some((_, q) => q % 4 === 0 && [hole[k], hole[(k + 1) % 6], ring1[k], ring1[(k + 1) % 6]].every((v) => Array.from(t.quads.slice(q, q + 4)).includes(v)))).toBe(true);
  });

  it('tells which finger each point of a hand is', () => {
    const H = OWN_PART.handL;
    expect(fingerOf(t, point(H, 3, 48))).toBe(-1); // her thumb
    expect(fingerOf(t, point(H, 6, 64))).toBe(-1); // its tip
    expect(fingerOf(t, point(H, 4, 2))).toBe(-1); // the hole
    expect([24, 30, 36, 42].map((c) => fingerOf(t, point(H, 2, c)))).toEqual([0, 1, 2, 3]);
    expect([60, 61, 62, 63].map((c) => fingerOf(t, point(H, 7, c)))).toEqual([0, 1, 2, 3]);
    // her palm by its columns: on her palm's side 0..11, on its back from her little finger 12..23
    expect([0, 3, 6, 9, 12, 15, 18, 21].map((c) => fingerOf(t, point(H, 2, c)))).toEqual([0, 1, 2, 3, 3, 2, 1, 0]);
  });
});

/**
 * A HAND CUT FINER (`template.ts` `HandFine`, `HAND_FINE`: Joshua's spacing, fingers 1 mm and palm 3 mm): its coarse quads cut
 * into grids, a band of threes where a finer quad meets a coarser side, every face a quad, closed, wound one way; every coarse
 * point kept with its labels and made first; each fine point labelled by its coarse quad's nearest corner.
 */
describe('our own skin: her hands cut finer', () => {
  const fine = trunkTemplate({ ...TRUNK_PLAN, hand: { ...HAND_PLAN, fine: HAND_FINE } }), R = fine.refined!;
  const hands = (x: typeof t) => Array.from(x.part).filter((p) => p === OWN_PART.handL || p === OWN_PART.handR).length;

  it('keeps every coarse point first, with its labels, and adds the fine ones after', () => {
    for (let v = 0; v < t.count; v++) expect([fine.part[v], fine.ring[v], fine.col[v]]).toEqual([t.part[v], t.ring[v], t.col[v]]);
    for (let v = 0; v < t.count; v++) expect(R.a[v]).toBe(-1);
    for (let v = t.count; v < fine.count; v++) expect(R.a[v]).toBeGreaterThanOrEqual(0);
    // a palm's quad in 3 by 3, a finger's 9 round by 10 along, a tip's 9 by 9, bands of threes at her wrist and each digit's root
    expect(hands(fine)).toBe(36998);
    expect(hands(fine) - hands(t)).toBe(fine.count - t.count);
  });

  it('closes each hand: every edge of it in two quads, turned opposite ways', () => {
    const used = new Map<string, number>(), key = (a: number, b: number) => `${a},${b}`;
    for (let q = 0; q < fine.quads.length; q += 4) for (let i = 0; i < 4; i++) { const k = key(fine.quads[q + i], fine.quads[q + ((i + 1) % 4)]); used.set(k, (used.get(k) ?? 0) + 1); }
    const isFineHand = (v: number) => fine.part[v] === OWN_PART.handL || fine.part[v] === OWN_PART.handR;
    for (let q = 0; q < fine.quads.length; q += 4) {
      if (![0, 1, 2, 3].some((i) => isFineHand(fine.quads[q + i]))) continue;
      for (let i = 0; i < 4; i++) { const a = fine.quads[q + i], b = fine.quads[q + ((i + 1) % 4)]; expect(used.get(key(a, b))).toBe(1); expect(used.get(key(b, a))).toBe(1); }
    }
    const inQuad = new Uint8Array(fine.count); for (const v of fine.quads) inQuad[v] = 1;
    expect(inQuad.every((x) => x === 1)).toBe(true);
    expect(openEnds(fine).length).toBe(3);
  });

  it('lays each fine point in its coarse quad, labelled by the corner nearest it', () => {
    for (let v = t.count; v < fine.count; v++) {
      const u = R.u[v], w = R.v[v], near = u < 0.5 ? (w < 0.5 ? R.a[v] : R.d[v]) : w < 0.5 ? R.b[v] : R.c[v];
      expect(u >= 0 && u <= 1 && w >= 0 && w <= 1).toBe(true);
      expect([fine.ring[v], fine.col[v]]).toEqual([fine.ring[near], fine.col[near]]);
    }
    // a finger's points tell their finger as its coarse ones do
    for (let v = t.count; v < fine.count; v += 97) if (fine.col[v] >= 24 && fine.col[v] < 48) expect(fingerOf(fine, v)).toBe(Math.floor((fine.col[v] - 24) / 6));
  });

  it("cuts a side as the side it meets or in three times as many", () => {
    expect(() => trunkTemplate({ ...TRUNK_PLAN, hand: { ...HAND_PLAN, fine: { palm: 2, finger: 6, along: 7 } } })).toThrow();
    expect(() => trunkTemplate({ ...TRUNK_PLAN, hand: { ...HAND_PLAN, fine: { palm: 3, finger: 6, along: 10 } } })).toThrow();
    // (1.5 mm: 0.9 round a finger by 1.4 along it)
    const less = trunkTemplate({ ...TRUNK_PLAN, hand: { ...HAND_PLAN, fine: { palm: 3, finger: 9, along: 7 } } });
    expect(hands(less)).toBeLessThan(hands(fine));
  });
});
