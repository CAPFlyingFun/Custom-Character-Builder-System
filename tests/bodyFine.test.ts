import { describe, expect, it } from 'vitest';
import { OWN_PART, TRUNK_PLAN, trunkTemplate } from '../src/sarahlab/ownSkin/template';
import { BODY_FINE, fineMix, fineWeights, refineBody } from '../src/sarahlab/ownSkin/bodyFine';

// edges and how many quads each is a side of
const edgeUse = (quads: ArrayLike<number>) => {
  const m = new Map<string, number>();
  for (let q = 0; q < quads.length; q += 4) for (let s = 0; s < 4; s++) { const a = quads[q + s], b = quads[q + ((s + 1) % 4)], k = a < b ? `${a},${b}` : `${b},${a}`; m.set(k, (m.get(k) ?? 0) + 1); }
  return m;
};

describe('her body cut as fine as her own skin (bodyFine.ts)', () => {
  const t = trunkTemplate(TRUNK_PLAN), r = refineBody(t, BODY_FINE), f = r.template;

  it('keeps every point laid before, with its index and labels, and puts the fine ones after them', () => {
    expect(r.coarseCount).toBe(t.count);
    for (let v = 0; v < t.count; v++) { expect(f.part[v]).toBe(t.part[v]); expect(f.ring[v]).toBe(t.ring[v]); expect(f.col[v]).toBe(t.col[v]); }
    expect(f.count - t.count).toBe(r.a.length);
    expect(r.leftUncut).toBe(0);
  });

  it('is all quads, each edge a side of one or two, and as many open edges as before but cut', () => {
    const before = edgeUse(t.quads), after = edgeUse(f.quads);
    expect([...after.values()].every((x) => x === 1 || x === 2)).toBe(true);
    const open = (m: Map<string, number>) => [...m.values()].filter((x) => x === 1).length;
    // (her limbs' open ends: each edge of an arm's and a leg's end ring cut in three)
    expect(open(after)).toBeGreaterThanOrEqual(open(before));
    for (let q = 0; q < f.quads.length; q++) expect(f.quads[q]).toBeLessThan(f.count);
  });

  it('cuts her trunk 3 x 3, her shins 3 round and 2 along, her neck-less trunk with nothing past it', () => {
    const coarseTrunk = Array.from(t.quadPart).filter((p) => p === OWN_PART.trunk).length, fineTrunk = Array.from(f.quadPart).filter((p) => p === OWN_PART.trunk).length;
    // (each coarse trunk quad nine fine ones; none is left)
    expect(fineTrunk).toBe(coarseTrunk * 9);
    const legQuads = (tt: typeof t) => Array.from(tt.quadPart).filter((p) => p === OWN_PART.legL).length;
    expect(legQuads(f)).toBeGreaterThan(legQuads(t) * 6);
    expect(legQuads(f)).toBeLessThan(legQuads(t) * 9);
  });

  it('mixes a value at each fine point from its corners, round her trunk taken the short way', () => {
    const vals = new Float32Array(f.count * 2).fill(NaN);
    for (let v = 0; v < t.count; v++) { vals[v * 2] = t.col[v]; vals[v * 2 + 1] = t.ring[v]; }
    fineMix(r, vals, 2, (k) => (k === 0 ? TRUNK_PLAN.columns : 0));
    for (let i = 0; i < r.a.length; i++) {
      const v = r.coarseCount + i; if (f.part[v] !== OWN_PART.trunk) continue;
      const cs = [r.a[i], r.b[i], r.c[i], r.d[i]].map((c) => t.ring[c]);
      expect(vals[v * 2 + 1]).toBeGreaterThanOrEqual(Math.min(...cs) - 1e-6);
      expect(vals[v * 2 + 1]).toBeLessThanOrEqual(Math.max(...cs) + 1e-6);
      expect(vals[v * 2]).toBeGreaterThanOrEqual(0); expect(vals[v * 2]).toBeLessThan(TRUNK_PLAN.columns);
    }
  });

  it('gives each fine point its corners\' bones, mixed and summed to one', () => {
    const J = new Uint16Array(t.count * 4), W = new Float32Array(t.count * 4);
    for (let v = 0; v < t.count; v++) { J[v * 4] = v % 7; J[v * 4 + 1] = 7 + (v % 3); W[v * 4] = 0.75; W[v * 4 + 1] = 0.25; }
    const out = fineWeights(r, J, W);
    for (let v = 0; v < f.count; v++) { const s = out.weights[v * 4] + out.weights[v * 4 + 1] + out.weights[v * 4 + 2] + out.weights[v * 4 + 3]; expect(s).toBeCloseTo(1, 5); }
    for (let v = 0; v < t.count * 4; v++) { expect(out.joints[v]).toBe(J[v]); expect(out.weights[v]).toBe(W[v]); }
  });
});
