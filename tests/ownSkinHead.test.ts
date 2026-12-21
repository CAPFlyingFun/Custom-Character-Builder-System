/**
 * OUR OWN SKIN'S NECK AND HEAD, IN PROGRESS (`template.ts` `HEAD_PLAN`; `anchors.ts` `OWN_HEAD`, `headAnchors`; `weights.ts`):
 * off by default, laid by `scripts/ownSkin/trunk.mts` with OWN_HEAD=1. The template with them: its counts, every edge of her neck
 * and head in two quads turned opposite ways (her neck joined to the trunk's neck ring, the band doubling its columns, her head's
 * rings, the cap over her crown, her eyes' finer grids each in its block), and its weights: her head and eyes her head's bone's,
 * her neck's rings her neck's taking on her head's up it.
 */
import { describe, expect, it } from 'vitest';
import { HEAD_PLAN, OWN_PART, TRUNK_PLAN, openEnds, trunkTemplate } from '../src/sarahlab/ownSkin/template';
import { ownWeights } from '../src/sarahlab/ownSkin/weights';

const plain = trunkTemplate(), t = trunkTemplate({ ...TRUNK_PLAN, head: HEAD_PLAN });
const HEADS = new Set<number>([OWN_PART.neck, OWN_PART.head, OWN_PART.eyeL, OWN_PART.eyeR]);
const isHead = (v: number) => HEADS.has(t.part[v]);

describe('our own skin: her neck and head (in progress)', () => {
  it('adds her neck, her head, its cap and her eyes, and leaves the rest as it was', () => {
    const N = TRUNK_PLAN.columns, F = 2 * N, S = F / 4, [r0, r1] = HEAD_PLAN.eye!.rings, [c0, c1] = HEAD_PLAN.eye!.cols, a = c1 - c0, h = r1 - r0;
    // her neck's rings of the trunk's columns; the band's points between; her head's rings of twice them, less each eye block's
    // inside; the cap's inside; each eye's grid twice as fine and its band's points
    const eye = (2 * a + 1) * (2 * h + 1) + 3 * (a + h) - (a - 1) * (h - 1);
    expect(t.count - plain.count).toBe(HEAD_PLAN.neck * N + (3 * N) / 2 + HEAD_PLAN.rings * F + (S - 1) ** 2 + 2 * eye);
    for (let v = 0; v < plain.count; v++) expect([t.part[v], t.ring[v], t.col[v]]).toEqual([plain.part[v], plain.ring[v], plain.col[v]]);
  });

  it('closes her: every edge of her neck and head in two quads, turned opposite ways', () => {
    const used = new Map<string, number>(), key = (a: number, b: number) => `${a},${b}`;
    for (let q = 0; q < t.quads.length; q += 4) for (let i = 0; i < 4; i++) { const k = key(t.quads[q + i], t.quads[q + ((i + 1) % 4)]); used.set(k, (used.get(k) ?? 0) + 1); }
    let edges = 0;
    for (let q = 0; q < t.quads.length; q += 4) {
      if (![0, 1, 2, 3].some((i) => isHead(t.quads[q + i]))) continue;
      for (let i = 0; i < 4; i++) {
        const a = t.quads[q + i], b = t.quads[q + ((i + 1) % 4)];
        expect(used.get(key(a, b)), key(a, b)).toBe(1);
        expect(used.get(key(b, a)), `${key(a, b)} back`).toBe(1);
        edges++;
      }
    }
    expect(edges).toBeGreaterThan(0);
    // no open end at her neck: her wrists and the roots of her toes are
    expect(openEnds(t).length).toBe(4);
    expect(t.loops.jaw!.length).toBe(TRUNK_PLAN.columns);
    expect(t.loops.crown!.length).toBe(2 * TRUNK_PLAN.columns);
  });

  it('weights her head and eyes to her head bone, and her neck from her neck bone toward it', () => {
    const rest = new Float64Array(t.count * 3);
    // (her neck and head a metre over the trunk, so no limb's share by distance reaches them)
    for (let v = 0; v < t.count; v++) rest[v * 3 + 1] = 1 + t.ring[v] * 0.01 + (isHead(v) ? 1 : 0);
    const B = { pelvis: 0, spine: 1, chest: 2, neck: 3, head: 9, shoulderL: 4, shoulderR: 5, hipL: 6, hipR: 7, spineY: 1.05, chestY: 1.25 };
    const { joints, weights } = ownWeights(t, rest, B, { solve: { rounds: 0 } } as never);
    const share = (v: number, bone: number) => [0, 1, 2, 3].reduce((s, k) => s + (joints[v * 4 + k] === bone ? weights[v * 4 + k] : 0), 0);
    for (let v = 0; v < t.count; v++) {
      if (t.part[v] === OWN_PART.head || t.part[v] === OWN_PART.eyeL || t.part[v] === OWN_PART.eyeR) expect(share(v, 9)).toBeCloseTo(1, 5);
      if (t.part[v] === OWN_PART.neck && t.ring[v] === HEAD_PLAN.neck) expect(share(v, 9)).toBeCloseTo(1, 5);
      if (t.part[v] === OWN_PART.neck && t.ring[v] === 1) { expect(share(v, 3)).toBeGreaterThan(share(v, 2)); expect(share(v, 2)).toBeGreaterThan(share(v, 9)); }
    }
  });
});
