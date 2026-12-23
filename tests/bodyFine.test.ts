import { describe, expect, it } from 'vitest';
import { HEAD_PLAN, OWN_PART, TRUNK_PLAN, trunkTemplate } from '../src/sarahlab/ownSkin/template';
import { BODY_FINE, fineMix, fineWeights, refineBody, type BodyFineResult } from '../src/sarahlab/ownSkin/bodyFine';
import { OWN_OPENING_PART, OWN_PATCH, insertOpening, insertPatches, type PatchAt } from '../src/sarahlab/ownSkin/patches';
import type { OwnTemplate } from '../src/sarahlab/ownSkin/template';

// edges and how many quads each is a side of
const edgeUse = (quads: ArrayLike<number>) => {
  const m = new Map<string, number>();
  for (let q = 0; q < quads.length; q += 4) for (let s = 0; s < 4; s++) { const a = quads[q + s], b = quads[q + ((s + 1) % 4)], k = a < b ? `${a},${b}` : `${b},${a}`; m.set(k, (m.get(k) ?? 0) + 1); }
  return m;
};

// each fine quad's corners at their places in its coarse quad (a coarse corner at its own; a fine point a quad beside it made on an
// edge they share, by its place between that edge's two ends): how many were checked, every one convex and its coarse quad's way
// round, or -1 at the first that is not
function convexInCoarse(t: OwnTemplate, r: BodyFineResult<OwnTemplate>): number {
  const f = r.template, n0 = r.coarseCount, Q = f.quads, nq = Q.length / 4, unit = [[0, 0], [1, 0], [1, 1], [0, 1]];
  const weightsOf = (k: number) => { const u = r.u[k], v = r.v[k]; return [(1 - u) * (1 - v), u * (1 - v), u * v, (1 - u) * v]; };
  const placeIn = (abcd: number[], v: number): number[] | null => {
    if (v < n0) { const j = abcd.indexOf(v); return j < 0 ? null : unit[j]; }
    const k = v - n0, own = [r.a[k], r.b[k], r.c[k], r.d[k]], w = weightsOf(k), out = [0, 0];
    for (let j = 0; j < 4; j++) { if (w[j] < 1e-9) continue; const at = abcd.indexOf(own[j]); if (at < 0) return null; out[0] += w[j] * unit[at][0]; out[1] += w[j] * unit[at][1]; }
    return out;
  };
  const quadsAt = new Map<number, number[][]>();
  for (let q = 0; q < t.quads.length; q += 4) { const cq = [t.quads[q], t.quads[q + 1], t.quads[q + 2], t.quads[q + 3]]; for (const v of cq) (quadsAt.get(v) ?? quadsAt.set(v, []).get(v)!).push(cq); }
  let checked = 0;
  for (let q = 0; q < nq; q++) {
    const C = [Q[q * 4], Q[q * 4 + 1], Q[q * 4 + 2], Q[q * 4 + 3]], fineOnes = C.filter((v) => v >= n0);
    if (!fineOnes.length) continue;
    let uv: number[][] | null = null;
    // the coarse quads it may lie in: those at its first fine point's own corners (on an edge, the quads either side of it)
    const k0 = fineOnes[0] - n0, own0 = [r.a[k0], r.b[k0], r.c[k0], r.d[k0]], w0 = weightsOf(k0);
    const keep = own0.filter((_, j) => w0[j] > 1e-9), cands = (quadsAt.get(keep[0]) ?? []).filter((cq) => keep.every((v) => cq.includes(v)));
    for (const abcd of cands) {
      const got = C.map((v) => placeIn(abcd, v));
      if (got.every((x) => x)) { uv = got as number[][]; break; }
    }
    if (!uv) return -1;
    for (let k = 0; k < 4; k++) {
      const [a, b, c] = [uv![k], uv![(k + 1) % 4], uv![(k + 2) % 4]];
      if (!((b[0] - a[0]) * (c[1] - b[1]) - (b[1] - a[1]) * (c[0] - b[0]) > 0)) return -1;
    }
    checked++;
  }
  return checked;
}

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

  it('cuts her trunk 3 round and 4 along (3 x 3 round her where a row meets an armhole), her shins 3 round and 2 along', () => {
    const fineTrunk = Array.from(f.quadPart).filter((p) => p === OWN_PART.trunk).length;
    // (each coarse trunk quad twelve fine ones, or nine on a ring-row round her that meets an armhole: its arm takes 3 there)
    const rows = new Set<number>(), Q = t.quads, armSides = new Set<string>(), side = (x: number, y: number) => (x < y ? `${x},${y}` : `${y},${x}`);
    for (let q = 0; q < t.quadPart.length; q++) if (t.quadPart[q] === OWN_PART.armL || t.quadPart[q] === OWN_PART.armR) for (let s = 0; s < 4; s++) armSides.add(side(Q[q * 4 + s], Q[q * 4 + ((s + 1) % 4)]));
    for (let q = 0; q < t.quadPart.length; q++) {
      if (t.quadPart[q] !== OWN_PART.trunk) continue;
      const C = [Q[q * 4], Q[q * 4 + 1], Q[q * 4 + 2], Q[q * 4 + 3]];
      // (an armhole's side: two corners on two rings, the side shared with an arm's quad)
      if ([0, 1, 2, 3].some((s) => t.ring[C[s]] !== t.ring[C[(s + 1) % 4]] && armSides.has(side(C[s], C[(s + 1) % 4])))) rows.add(Math.min(...C.map((v) => t.ring[v])));
    }
    let want = 0;
    for (let q = 0; q < t.quadPart.length; q++) if (t.quadPart[q] === OWN_PART.trunk) { const C = [Q[q * 4], Q[q * 4 + 1], Q[q * 4 + 2], Q[q * 4 + 3]]; want += rows.has(Math.min(...C.map((v) => t.ring[v]))) ? 9 : 12; }
    expect(rows.size).toBeGreaterThan(0);
    expect(fineTrunk).toBe(want);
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

describe('her head, ears and nose cut in twos (bodyFine.ts)', () => {
  const t = trunkTemplate({ ...TRUNK_PLAN, head: HEAD_PLAN }), r = refineBody(t, BODY_FINE), f = r.template, n0 = r.coarseCount;
  const count = (tt: typeof t, p: number) => Array.from(tt.quadPart).filter((x) => x === p).length;

  it('leaves no quad uncut and every edge a side of one or two quads', () => {
    expect(r.leftUncut).toBe(0);
    expect([...edgeUse(f.quads).values()].every((x) => x === 1 || x === 2)).toBe(true);
  });

  it('doubles her head\'s rings but its cap, and her ears\' and nose\'s, the corners of three quads beside the parts not cut', () => {
    const fineOf = (p: number) => { let k = 0; for (let v = n0; v < f.count; v++) if (f.part[v] === p) k++; return k; };
    expect(fineOf(OWN_PART.head)).toBeGreaterThan(2500);
    for (const p of [OWN_PART.earL, OWN_PART.earR, OWN_PART.nose]) expect(fineOf(p)).toBeGreaterThan(400);
    // her eyes, lips, nostrils, mouth and teeth as they were
    for (const p of [OWN_PART.eyeL, OWN_PART.lips, OWN_PART.nostrilL, OWN_PART.mouth, OWN_PART.teethUpper]) expect(count(f, p)).toBe(count(t, p));
    // her head's quads: two for each coarse one in its columns, three where two sides in two meet at a corner
    expect(count(f, OWN_PART.head)).toBeGreaterThan(count(t, OWN_PART.head) * 1.6);
  });

  it('lays every fine quad inside its coarse quad the same way round, convex', () => {
    expect(convexInCoarse(t, r)).toBeGreaterThan(30000);
  });
});

describe('her trunk, her gusset and her opening with her patches set in (bodyFine.ts)', () => {
  const AT: PatchAt[] = [{ part: OWN_PATCH.navel, ring: 7, col: 0 }, { part: OWN_PATCH.nippleL, ring: 23, col: 3 }, { part: OWN_PATCH.nippleR, ring: 23, col: 53 }];
  const t = insertOpening(insertPatches(trunkTemplate(TRUNK_PLAN), AT)), r = refineBody(t, BODY_FINE), f = r.template;
  const by = (tt: OwnTemplate, p: number) => Array.from(tt.part).filter((x) => x === p).length;
  const plain = refineBody(t, { ...BODY_FINE, trunk: [3, 3], crotch: [3, 3], opening: undefined });

  it('leaves no quad uncut beside a breast\'s or her navel\'s patch, an armhole or her opening, every edge a side of one or two', () => {
    expect(r.leftUncut).toBe(0);
    expect([...edgeUse(f.quads).values()].every((x) => x === 1 || x === 2)).toBe(true);
  });

  it('cuts her trunk 4 along her but on the rows that meet a patch or an armhole, a fifth finer than 3 x 3', () => {
    expect(by(f, OWN_PART.trunk) / by(plain.template, OWN_PART.trunk)).toBeGreaterThan(1.15);
  });

  it('cuts her gusset 9 along but its back row, her opening\'s rings to its third, and none of its rings past it', () => {
    expect(by(f, OWN_PART.crotch)).toBeGreaterThan(by(plain.template, OWN_PART.crotch) * 2);
    // (its back row 3 x 3: cut 9 along as well, it would have more)
    const allRows = refineBody(t, { ...BODY_FINE, crotchBack: undefined });
    expect(allRows.leftUncut).toBe(0);
    expect(by(allRows.template, OWN_PART.crotch)).toBeGreaterThan(by(f, OWN_PART.crotch) + 50);
    expect(by(f, OWN_OPENING_PART)).toBeGreaterThan(by(plain.template, OWN_OPENING_PART) + 500);
    const inner = (tt: OwnTemplate) => { let n = 0; for (let q = 0; q < tt.quadPart.length; q++) { const C = [0, 1, 2, 3].map((k) => tt.quads[q * 4 + k]); if (C.every((v) => tt.part[v] === OWN_OPENING_PART && tt.ring[v] > (BODY_FINE.openingRings ?? 0) && v < t.count)) n++; } return n; };
    expect(inner(f)).toBe(inner(t));
  });

  it('lays every fine quad inside its coarse quad the same way round, convex', () => {
    expect(convexInCoarse(t, r)).toBeGreaterThan(30000);
  });
});
