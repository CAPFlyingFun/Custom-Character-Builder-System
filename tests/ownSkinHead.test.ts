/**
 * OUR OWN SKIN'S NECK AND HEAD, IN PROGRESS (`template.ts` `HEAD_PLAN`; `anchors.ts` `OWN_HEAD`, `headAnchors`; `weights.ts`):
 * off by default, laid by `scripts/ownSkin/trunk.mts` with OWN_HEAD=1. The template with them: its counts, every edge of her neck
 * and head in two quads turned opposite ways (her neck joined to the trunk's neck ring, the band doubling its columns, her head's
 * rings, the cap over her crown, her eyes' finer grids each in its block), and its weights: her head and eyes her head's bone's,
 * her neck's rings her neck's taking on her head's up it.
 */
import { describe, expect, it } from 'vitest';
import { HEAD_PLAN, OWN_PART, TRUNK_PLAN, headBlocks, openEnds, trunkTemplate } from '../src/sarahlab/ownSkin/template';
import { ownWeights } from '../src/sarahlab/ownSkin/weights';

const plain = trunkTemplate(), t = trunkTemplate({ ...TRUNK_PLAN, head: HEAD_PLAN });
const HEADS = new Set<number>([OWN_PART.neck, OWN_PART.head, OWN_PART.mouth, OWN_PART.teethUpper, OWN_PART.teethLower, OWN_PART.tongue, OWN_PART.eyeL, OWN_PART.eyeR, OWN_PART.nose, OWN_PART.lips, OWN_PART.earL, OWN_PART.earR, OWN_PART.nostrilL, OWN_PART.nostrilR]);
const isHead = (v: number) => HEADS.has(t.part[v]);

describe('our own skin: her neck and head (in progress)', () => {
  it('adds her neck, her head, its cap and her face\'s finer blocks, and leaves the rest as it was', () => {
    const N = TRUNK_PLAN.columns, F = 2 * N, S = F / 4, blocks = headBlocks(HEAD_PLAN, F);
    expect(blocks.map((b) => b.part)).toEqual([OWN_PART.eyeL, OWN_PART.eyeR, OWN_PART.nose, OWN_PART.lips, OWN_PART.earL, OWN_PART.earR]);
    // her neck's rings of the trunk's columns; the band's points between; her head's rings of twice them, less each block's
    // inside; the cap's inside; each block's grid twice as fine and its band's points
    // (an ear's block: rings of its loop's points, of half, of a quarter, two bands' points between and the grid's inner points)
    const E = HEAD_PLAN.ear!;
    const block = ({ c0, c1, r0, r1, ear }: { c0: number; c1: number; r0: number; r1: number; ear?: boolean }) => {
      const a = c1 - c0, h = r1 - r0, M = 2 * (a + h);
      if (ear) return E.outer * M + (E.half * M) / 2 + (E.quarter * M) / 4 + (3 * M) / 4 + (3 * M) / 8 + (a / 4 - 1) * (h / 4 - 1) - (a - 1) * (h - 1);
      return (2 * a + 1) * (2 * h + 1) + 3 * (a + h) - (a - 1) * (h - 1);
    };
    // (her neck's rings under its band of the trunk's columns, those over it twice them, the band's points between)
    // (her nostrils' blocks in her nose's finer grid: their inside taken out, a cup of their own each, numbered as an ear's)
    const NS = HEAD_PLAN.nostril, cupOf = (a: number, h: number, c: { outer: number; half: number; quarter: number }) => {
      const M = 2 * (a + h), q = c.quarter > 0 ? 4 : 2;
      return c.outer * M + (c.half * M) / 2 + (c.quarter * M) / 4 + (3 * M) / 4 + (c.quarter > 0 ? (3 * M) / 8 : 0) + (a / q - 1) * (h / q - 1);
    };
    const nostril = NS ? { hole: (NS.cols[1] - NS.cols[0] - 1) * (NS.rows[1] - NS.rows[0] - 1), cup: cupOf(NS.cols[1] - NS.cols[0], NS.rows[1] - NS.rows[0], NS) } : { hole: 0, cup: 0 };
    const B = HEAD_PLAN.band ?? HEAD_PLAN.neck;
    // (her mouth: her lower lip's copy of the seam row between its corners, and its pocket's rings of the slit's points)
    // (and in it her teeth and her tongue, `teeth.ts`)
    const MO = HEAD_PLAN.mouth, slit = MO ? MO.cols[1] - MO.cols[0] : 0, pocket = MO ? slit - 1 + MO.rings * 2 * slit : 0;
    const teeth = MO?.teeth ? 4 * MO.teeth.perSide * MO.teeth.rings * MO.teeth.around : 0, tongue = MO?.tongue ? MO.tongue.rings * MO.tongue.around : 0, mouth = pocket + teeth + tongue;
    expect(t.part.filter((p) => p === OWN_PART.mouth).length).toBe(pocket);
    expect(t.count - plain.count).toBe((B - 1) * N + (HEAD_PLAN.neck - B + 1) * F + (3 * N) / 2 + HEAD_PLAN.rings * F + (S - 1) ** 2 + blocks.reduce((s, b) => s + block(b), 0) + 2 * (nostril.cup - nostril.hole) + mouth);
    for (const b of blocks) expect(t.part.filter((p) => p === b.part).length).toBe(block(b) + (b.c1 - b.c0 - 1) * (b.r1 - b.r0 - 1) - (b.part === OWN_PART.nose ? 2 * nostril.hole : 0));
    for (const p of [OWN_PART.nostrilL, OWN_PART.nostrilR]) expect(t.part.filter((q) => q === p).length).toBe(nostril.cup);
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
    expect(t.loops.jaw!.length).toBe(2 * TRUNK_PLAN.columns);
    expect(t.loops.crown!.length).toBe(2 * TRUNK_PLAN.columns);
  });

  it('weights her head, eyes, ears and nostrils to her head bone, and her neck from her neck bone toward it', () => {
    const rest = new Float64Array(t.count * 3);
    // (her neck and head a metre over the trunk, so no limb's share by distance reaches them)
    for (let v = 0; v < t.count; v++) rest[v * 3 + 1] = 1 + t.ring[v] * 0.01 + (isHead(v) ? 1 : 0);
    const B = { pelvis: 0, spine: 1, chest: 2, neck: 3, head: 9, shoulderL: 4, shoulderR: 5, hipL: 6, hipR: 7, spineY: 1.05, chestY: 1.25 };
    const { joints, weights } = ownWeights(t, rest, B, { solve: { rounds: 0 } } as never);
    const share = (v: number, bone: number) => [0, 1, 2, 3].reduce((s, k) => s + (joints[v * 4 + k] === bone ? weights[v * 4 + k] : 0), 0);
    for (let v = 0; v < t.count; v++) {
      if (HEADS.has(t.part[v]) && t.part[v] !== OWN_PART.neck) expect(share(v, 9)).toBeCloseTo(1, 5);
      if (t.part[v] === OWN_PART.neck && t.ring[v] === HEAD_PLAN.neck) expect(share(v, 9)).toBeCloseTo(1, 5);
      if (t.part[v] === OWN_PART.neck && t.ring[v] === 1) { expect(share(v, 3)).toBeGreaterThan(share(v, 2)); expect(share(v, 2)).toBeGreaterThan(share(v, 9)); }
      // the band's points, half a ring under the band's ring: between that ring's head share and the one under it
      if (t.part[v] === OWN_PART.neck && t.ring[v] === -1) { expect(share(v, 9)).toBeGreaterThan(0.25); expect(share(v, 9)).toBeLessThan(0.75); }
    }
  });
});
