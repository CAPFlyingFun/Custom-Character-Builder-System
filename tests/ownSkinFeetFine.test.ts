/**
 * OUR OWN SKIN'S FEET CUT FINER, AND HER TOES (IN PROGRESS) (`template.ts` `FootFine`, `FOOT_FINE`, `ToePlan`, `TOE_PLAN`): a foot's
 * coarse quads cut 3 round by 4 along, a band of threes at her leg's end ring; her five toes, each a tube off a web ring over
 * her forefoot, closed; every coarse point kept first with its labels.
 */
import { describe, expect, it } from 'vitest';
import { FOOT_FINE, OWN_PART, TOE_PLAN, TRUNK_PLAN, openEnds, toeColumns, trunkTemplate } from '../src/sarahlab/ownSkin/template';

const feetOf = (t: ReturnType<typeof trunkTemplate>) => Array.from(t.part).filter((p) => p === OWN_PART.footL || p === OWN_PART.footR || p === OWN_PART.toesL || p === OWN_PART.toesR).length;
const closed = (t: ReturnType<typeof trunkTemplate>, parts: number[]) => {
  const used = new Map<string, number>(), key = (a: number, b: number) => `${a},${b}`;
  for (let q = 0; q < t.quads.length; q += 4) for (let i = 0; i < 4; i++) { const k = key(t.quads[q + i], t.quads[q + ((i + 1) % 4)]); used.set(k, (used.get(k) ?? 0) + 1); }
  let open = 0, twice = 0;
  for (const [k, c] of used) { const [a, b] = k.split(',').map(Number); if (!parts.includes(t.part[a]) && !parts.includes(t.part[b])) continue; if (c > 1) twice++; if (!used.has(key(b, a))) open++; }
  return { open, twice };
};

describe('our own skin: her feet cut finer', () => {
  const coarse = trunkTemplate(), fine = trunkTemplate({ ...TRUNK_PLAN, footFine: FOOT_FINE });
  it('keeps every coarse point first, with its labels, and cuts each foot 3 by 4', () => {
    for (let v = 0; v < coarse.count; v++) expect([fine.part[v], fine.ring[v], fine.col[v]]).toEqual([coarse.part[v], coarse.ring[v], coarse.col[v]]);
    // a foot's 18 rings of 30: 540 quads in 3 by 4, 360 of them (the end ring's row aside) twelve, its first row a band
    expect(feetOf(fine)).toBe(2 * 6540);
  });
  it('is wound one way, open only at the end ring behind her toes', () => {
    const c = closed(fine, [OWN_PART.footL, OWN_PART.footR]);
    expect(c.twice).toBe(0);
    expect(c.open).toBe(2 * 30 * 3);
    expect(openEnds(fine).length).toBe(5);
  });
  it("asks a foot's cut to be 1 or 3 round it", () => {
    expect(() => trunkTemplate({ ...TRUNK_PLAN, footFine: { round: 2, along: 4 } })).toThrow();
  });
});

describe('our own skin: her five toes (in progress)', () => {
  it('closes each foot over her toes: three rings over her forefoot, five tubes of four rings, their tips and the web between', () => {
    const t = trunkTemplate({ ...TRUNK_PLAN, toes: { ...TOE_PLAN, fine: undefined } }), plain = trunkTemplate();
    // a foot's forefoot 3 rings of 30; her big toe 14 round, the others 4, 4 rings each; her big toe's tip grid 4 by 3 (6 of its own)
    expect(t.count - plain.count).toBe(2 * (3 * 30 + 4 * (14 + 4 * 4) + 3 * 2));
    expect(closed(t, [OWN_PART.footL, OWN_PART.footR, OWN_PART.toesL, OWN_PART.toesR])).toEqual({ open: 0, twice: 0 });
    expect(openEnds(t).length).toBe(3);
  });
  it('gives her big toe 7 columns over her foot and each other toe 2, the web ring round', () => {
    const { cols, first } = toeColumns();
    expect(cols.map((c) => c.length)).toEqual([14, 4, 4, 4, 4]);
    expect(first).toEqual([30, 44, 48, 52, 56]);
    expect(new Set(cols.flat()).size).toBe(30);
    expect(cols[0].slice(0, 7)).toEqual([25, 26, 27, 28, 29, 0, 1]);
    expect(cols[4]).toEqual([8, 9, 10, 11]);
  });
  it('cuts them three times as fine as her feet round them, closed', () => {
    const t = trunkTemplate({ ...TRUNK_PLAN, footFine: FOOT_FINE, toes: TOE_PLAN });
    expect(closed(t, [OWN_PART.footL, OWN_PART.footR, OWN_PART.toesL, OWN_PART.toesR])).toEqual({ open: 0, twice: 0 });
    // (cut only with her feet: a toe's side is cut as the foot's it meets, or in three times as many)
    expect(trunkTemplate({ ...TRUNK_PLAN, toes: TOE_PLAN }).count).toBe(trunkTemplate({ ...TRUNK_PLAN, toes: { ...TOE_PLAN, fine: undefined } }).count);
  });
});
