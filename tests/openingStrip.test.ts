import { describe, expect, it } from 'vitest';
import { OPENING_STRIP, evenHipWeights, evenOpeningStrip, fineWeights, placeInQuad } from '../src/sarahlab/ownSkin/bodyFine';
import { OWN_OPENING_PART } from '../src/sarahlab/ownSkin/patches';
import { OWN_PART } from '../src/sarahlab/ownSkin/template';

// a flat grid of quads in the x-z plane facing +y, `N` x `N` points `h` apart round the origin
function grid(N: number, h: number) {
  const pos = new Float64Array(N * N * 3), quads: number[] = [];
  for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) { const v = i * N + j; pos[v * 3] = (j - (N - 1) / 2) * h; pos[v * 3 + 2] = (i - (N - 1) / 2) * h; }
  for (let i = 0; i < N - 1; i++) for (let j = 0; j < N - 1; j++) { const a = i * N + j; quads.push(a, a + N, a + N + 1, a + 1); }
  return { pos, quads: Uint32Array.from(quads), count: N * N };
}
// how many quads have a corner turned against +y (each corner's two sides' cross)
const folded = (pos: ArrayLike<number>, quads: ArrayLike<number>) => {
  let c = 0;
  for (let q = 0; q < quads.length; q += 4) {
    let bad = false;
    for (let k = 0; k < 4; k++) {
      const v = quads[q + k], nx = quads[q + ((k + 1) % 4)], pv = quads[q + ((k + 3) % 4)];
      const e = [0, 1, 2].map((i) => pos[nx * 3 + i] - pos[v * 3 + i]), f = [0, 1, 2].map((i) => pos[pv * 3 + i] - pos[v * 3 + i]);
      if (e[2] * f[0] - e[0] * f[2] <= 0) bad = true;
    }
    if (bad) c++;
  }
  return c;
};

describe('the strip from her opening to her thighs evened (bodyFine.ts evenOpeningStrip)', () => {
  it('unfolds a point folded over its neighbours, and leaves alone what is past its reach or not of the strip', () => {
    const N = 41, h = 0.005, g = grid(N, h), part = new Uint8Array(g.count).fill(OWN_PART.crotch), ring = new Int16Array(g.count);
    // her opening at the middle; a band of her trunk's across one side, which is not of the strip
    const mid = (N - 1) / 2;
    for (const [i, j] of [[mid, mid], [mid, mid + 1], [mid + 1, mid], [mid + 1, mid + 1]]) part[i * N + j] = OWN_OPENING_PART;
    for (let j = 0; j < N; j++) part[(N - 2) * N + j] = OWN_PART.trunk;
    const pos = Float64Array.from(g.pos), fold = (mid - 4) * N + mid;
    pos[fold * 3] += 1.6 * h; // past the next point along
    expect(folded(pos, g.quads)).toBeGreaterThan(0);
    const before = Float64Array.from(pos), e = evenOpeningStrip({ count: g.count, quads: g.quads, part, ring }, pos);
    expect(folded(pos, g.quads)).toBe(0);
    expect(e.moved).toContain(fold);
    // a flat sheet stays flat
    for (let v = 0; v < g.count; v++) expect(Math.abs(pos[v * 3 + 1])).toBeLessThan(1e-12);
    // past its reach, and her trunk's, as they were
    const cx = h / 2, cz = h / 2;
    for (let v = 0; v < g.count; v++) {
      const far = Math.hypot(before[v * 3] - cx, before[v * 3 + 2] - cz) > OPENING_STRIP.reach + h;
      if (far || part[v] === OWN_PART.trunk) for (let k = 0; k < 3; k++) expect(pos[v * 3 + k]).toBe(before[v * 3 + k]);
    }
  });

  it('leaves her split\'s back tip as it is', () => {
    const N = 41, h = 0.005, g = grid(N, h), part = new Uint8Array(g.count).fill(OWN_PART.crotch), ring = new Int16Array(g.count), mid = (N - 1) / 2;
    part[mid * N + mid] = OWN_OPENING_PART;
    const pos = Float64Array.from(g.pos), tip = (mid - 3) * N + mid;
    for (let v = 0; v < g.count; v++) pos[v * 3 + 1] = 0.002 * Math.sin(v * 1.7); // a rough sheet, so the evening moves it
    const before = Float64Array.from(pos), at: [number, number, number] = [pos[tip * 3], pos[tip * 3 + 1], pos[tip * 3 + 2]];
    evenOpeningStrip({ count: g.count, quads: g.quads, part, ring }, pos, {}, at);
    let still = 0, near = 0;
    for (let v = 0; v < g.count; v++) {
      const d = Math.hypot(before[v * 3] - at[0], before[v * 3 + 1] - at[1], before[v * 3 + 2] - at[2]);
      if (d < OPENING_STRIP.backFrom) { near++; if ([0, 1, 2].every((k) => pos[v * 3 + k] === before[v * 3 + k])) still++; }
    }
    expect(near).toBeGreaterThan(0); expect(still).toBe(near);
    expect(Math.max(...Array.from(pos, (x, i) => Math.abs(x - before[i])))).toBeGreaterThan(1e-4);
  });

  it('moves points at one place as one', () => {
    const N = 21, h = 0.005, g = grid(N, h), part = new Uint8Array(g.count).fill(OWN_PART.crotch), ring = new Int16Array(g.count);
    part[10 * N + 10] = OWN_OPENING_PART;
    // a copy of a point at its place, on a quad of its own beside it (her split's two sides are such)
    const v = 8 * N + 10, pos = new Float64Array((g.count + 1) * 3); pos.set(g.pos); pos.set(g.pos.subarray(v * 3, v * 3 + 3), g.count * 3);
    pos[v * 3] += 0.003; pos[g.count * 3] += 0.003;
    const quads = Uint32Array.from([...g.quads, g.count, v + N, v + N + 1, v + 1]);
    evenOpeningStrip({ count: g.count + 1, quads, part: Uint8Array.from([...part, OWN_PART.crotch]), ring: Int16Array.from([...ring, 0]) }, pos);
    for (let k = 0; k < 3; k++) expect(pos[g.count * 3 + k]).toBe(pos[v * 3 + k]);
  });
});

describe('a fine point weighed where it lies (bodyFine.ts fineWeights, placeInQuad)', () => {
  it('finds a point\'s place in a bent quad', () => {
    const A = [0, 0, 0], B = [1, 0.2, 0], C = [1.1, 0, 1], D = [0, 0.3, 0.9];
    for (const [u, v] of [[0.2, 0.7], [0.5, 0.5], [0.9, 0.1]]) {
      const p = [0, 1, 2].map((k) => A[k] * (1 - u) * (1 - v) + B[k] * u * (1 - v) + C[k] * u * v + D[k] * (1 - u) * v);
      const [a, b] = placeInQuad(A, B, C, D, p, 0.5, 0.5);
      expect(a).toBeCloseTo(u, 6); expect(b).toBeCloseTo(v, 6);
    }
  });

  it('mixes its corners\' weights at where it lies, not at where the cut put it', () => {
    // one coarse quad, bone 1 on its a-d side and bone 2 on its b-c side; its fine point cut at u 0.4, laid at u 0.6
    const r = { coarseCount: 4, a: Int32Array.from([0]), b: Int32Array.from([1]), c: Int32Array.from([2]), d: Int32Array.from([3]), u: Float32Array.from([0.4]), v: Float32Array.from([0.5]) };
    const J = Uint16Array.from([1, 0, 0, 0, 2, 0, 0, 0, 2, 0, 0, 0, 1, 0, 0, 0]), W = Float32Array.from([1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0]);
    const pos = Float64Array.from([0, 0, 0, 1, 0, 0, 1, 0, 1, 0, 0, 1, 0.6, 0, 0.5]);
    const cut = fineWeights(r, J, W), lies = fineWeights(r, J, W, { pos, part: new Uint8Array(5).fill(OWN_PART.legL) });
    const of = (o: { joints: Uint16Array; weights: Float32Array }, bone: number) => [0, 1, 2, 3].reduce((s, j) => s + (o.joints[16 + j] === bone ? o.weights[16 + j] : 0), 0);
    expect(of(cut, 2)).toBeCloseTo(0.4, 5);
    expect(of(lies, 2)).toBeCloseTo(0.6, 5);
    // but not her opening's points, nor the gusset's, nor a point of a quad with a corner of theirs: the cut's own
    const opening = fineWeights(r, J, W, { pos, part: Uint8Array.from([OWN_PART.legL, OWN_PART.crotch, OWN_PART.legL, OWN_PART.legL, OWN_PART.legL]) });
    expect(of(opening, 2)).toBeCloseTo(0.4, 5);
    // nor one it would move more than FINE_PLACE.most of its quad, nor a quad folded on itself
    const far = fineWeights(r, J, W, { pos: Float64Array.from([0, 0, 0, 1, 0, 0, 1, 0, 1, 0, 0, 1, 0.9, 0, 0.5]), part: new Uint8Array(5).fill(OWN_PART.legL) });
    expect(of(far, 2)).toBeCloseTo(0.4, 5);
    const bent = fineWeights(r, J, W, { pos: Float64Array.from([0, 0, 0, 1, 0, 0, 0.1, 0, 0.1, 0, 0, 1, 0.6, 0, 0.5]), part: new Uint8Array(5).fill(OWN_PART.legL) });
    expect(of(bent, 2)).toBeCloseTo(0.4, 5);
  });
});

describe('her hips\' weights evened over her skin as it lies (bodyFine.ts evenHipWeights)', () => {
  it('takes the crease out of a share that stops, keeps them summed to one, and leaves other bones\' points alone', () => {
    // a strip down a thigh: her pelvis's share falling to none at row 8, then her thigh's alone; below row 14 her knee's
    const N = 9, rows = 24, h = 0.01, pos = new Float64Array(N * rows * 3), quads: number[] = [];
    for (let i = 0; i < rows; i++) for (let j = 0; j < N; j++) { const v = i * N + j; pos[v * 3] = j * h; pos[v * 3 + 1] = -i * h; }
    for (let i = 0; i < rows - 1; i++) for (let j = 0; j < N - 1; j++) { const a = i * N + j; quads.push(a, a + 1, a + N + 1, a + N); }
    const bones = { pelvis: 1, spine: 2, hipL: 3, hipR: 4 }, knee = 5;
    const J = new Uint16Array(N * rows * 4), W = new Float32Array(N * rows * 4);
    for (let i = 0; i < rows; i++) for (let j = 0; j < N; j++) {
      const v = i * N + j;
      if (i >= 14) { J[v * 4] = knee; W[v * 4] = 1; continue; }
      const thigh = Math.min(1, i / 8); J[v * 4] = bones.hipL; W[v * 4] = thigh; J[v * 4 + 1] = bones.pelvis; W[v * 4 + 1] = 1 - thigh;
    }
    const share = (o: { joints: Uint16Array; weights: Float32Array }, v: number) => [0, 1, 2, 3].reduce((s, k) => s + (o.joints[v * 4 + k] === bones.hipL ? o.weights[v * 4 + k] : 0), 0);
    const crease = (o: { joints: Uint16Array; weights: Float32Array }) => { const j = 4, s = (i: number) => share(o, i * N + j); return Math.abs(s(7) - 2 * s(8) + s(9)); };
    const out = evenHipWeights(quads, pos, J, W, bones);
    expect(crease(out)).toBeLessThan(crease({ joints: J, weights: W }) / 2);
    for (let v = 0; v < N * rows; v++) expect(out.weights[v * 4] + out.weights[v * 4 + 1] + out.weights[v * 4 + 2] + out.weights[v * 4 + 3]).toBeCloseTo(1, 5);
    for (let v = 14 * N; v < N * rows; v++) { expect(out.joints[v * 4]).toBe(knee); expect(out.weights[v * 4]).toBe(1); }
    expect(out.evened).toBeGreaterThan(0);
  });
});
