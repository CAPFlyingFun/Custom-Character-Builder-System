/**
 * THE CLOTH CARRIED TO A NEW POSE AS IT HANGS (`garment/clothCarry.ts`; a fault found 2026-12-01: his cloth tee into
 * SQUAT, laid where it was bound, had its sleeves torn from their gussets -- the seam laid at 50 times its length).
 */
import { describe, expect, it } from 'vitest';
import { carryCloth, clothWeights, invertAffine, poseTurn, type PoseMatrices } from '../src/sarahlab/garment/clothCarry';

const IDENTITY = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0];
/** A turn of `deg` about z through (px, py), as 3 x 4 rows. */
function turnZ(deg: number, px = 0, py = 0): number[] {
  const a = (deg * Math.PI) / 180, c = Math.cos(a), s = Math.sin(a);
  return [c, -s, 0, px - c * px + s * py, s, c, 0, py - s * px - c * py, 0, 0, 1, 0];
}
const pose = (...bones: number[][]): PoseMatrices => ({ bones: Float64Array.from(bones.flat()), world: Float64Array.from(IDENTITY) });

/** A strip of cloth along x from 0 to 1 m, `n` points, each its own neighbour's: the first half bound to bone 0 (her side), the rest to bone 1 (her arm). */
function strip(n: number) {
  const x = new Float32Array(n * 3), tri = new Uint32Array(n * 3), bary = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { x[i * 3] = i / (n - 1); tri.set([i, i, i], i * 3); bary.set([1, 0, 0], i * 3); }
  // vertex i hangs wholly from bone 0 on the first half, bone 1 on the second
  const skinIndex = new Uint16Array(n * 4), skinWeight = new Float32Array(n * 4);
  for (let i = 0; i < n; i++) { skinIndex[i * 4] = i < n / 2 ? 0 : 1; skinWeight[i * 4] = 1; }
  const start = new Uint32Array(n + 1), list: number[] = [];
  for (let i = 0; i < n; i++) { start[i] = list.length; if (i > 0) list.push(i - 1); if (i < n - 1) list.push(i + 1); }
  start[n] = list.length;
  return { x, tri, bary, skinIndex, skinWeight, graph: { start, list: Uint32Array.from(list) }, order: Uint32Array.from({ length: n }, (_, i) => i) };
}
/** The longest edge of the strip over its rest length. */
function stretch(p: Float32Array, n: number): number {
  let most = 0;
  for (let i = 1; i < n; i++) most = Math.max(most, Math.hypot(p[i * 3] - p[i * 3 - 3], p[i * 3 + 1] - p[i * 3 - 2], p[i * 3 + 2] - p[i * 3 - 1]) * (n - 1));
  return most;
}

describe('the cloth carried to a new pose as it hangs', () => {
  it('inverts an affine map', () => {
    const m = turnZ(37, 0.2, -0.4), inv = new Float64Array(12);
    m[0] *= 1.5; m[4] *= 1.5; m[8] *= 1.5;
    expect(invertAffine(m, inv)).toBe(true);
    const p = [0.3, -0.7, 0.25], q = [0, 0, 0], r = [0, 0, 0];
    for (let k = 0; k < 3; k++) q[k] = m[k * 4] * p[0] + m[k * 4 + 1] * p[1] + m[k * 4 + 2] * p[2] + m[k * 4 + 3];
    for (let k = 0; k < 3; k++) r[k] = inv[k * 4] * q[0] + inv[k * 4 + 1] * q[1] + inv[k * 4 + 2] * q[2] + inv[k * 4 + 3];
    for (let k = 0; k < 3; k++) expect(r[k]).toBeCloseTo(p[k], 9);
    expect(invertAffine([0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 0], inv)).toBe(false);
  });

  it('weights: each point\'s sum to 1, the ends their own bone, the middle a blend that runs smoothly', () => {
    const n = 41, s = strip(n), w = clothWeights(s.tri, s.bary, n, s.skinIndex, s.skinWeight, s.graph, 60);
    const armShare = (i: number) => { let a = 0; for (let k = 0; k < 4; k++) if (w.bone[i * 4 + k] === 1) a += w.weight[i * 4 + k]; return a; };
    for (let i = 0; i < n; i++) expect(w.weight[i * 4] + w.weight[i * 4 + 1] + w.weight[i * 4 + 2] + w.weight[i * 4 + 3]).toBeCloseTo(1, 5);
    expect(armShare(0)).toBeLessThan(0.1);
    expect(armShare(n - 1)).toBeGreaterThan(0.9);
    // no step from one point to the next as hard as the binding's (0 to 1)
    for (let i = 1; i < n; i++) expect(Math.abs(armShare(i) - armShare(i - 1))).toBeLessThan(0.15);
    // and none evened: the binding's own
    const raw = clothWeights(s.tri, s.bary, n, s.skinIndex, s.skinWeight, s.graph, 0);
    expect(raw.weight[(n - 1) * 4]).toBe(1);
  });

  it('carries nothing when the pose has not changed', () => {
    const n = 21, s = strip(n), w = clothWeights(s.tri, s.bary, n, s.skinIndex, s.skinWeight, s.graph, 30);
    const p = pose(turnZ(20), turnZ(-35, 0.5, 0)), out = carryCloth(s.x, s.order, n, w, p, p, new Float32Array(n * 3));
    for (let k = 0; k < n * 3; k++) expect(out[k]).toBeCloseTo(s.x[k], 5);
  });

  it('reads a bone as another where asked (a top carried by her pelvis where her skin hangs from a thigh)', () => {
    const n = 21, s = strip(n);
    const w = clothWeights(s.tri, s.bary, n, s.skinIndex, s.skinWeight, s.graph, 0, undefined, new Map([[1, 0]]));
    for (let i = 0; i < n; i++) { expect(w.bone[i * 4]).toBe(0); expect(w.weight[i * 4]).toBeCloseTo(1, 6); }
    const out = carryCloth(s.x, s.order, n, w, pose(IDENTITY, IDENTITY), pose(IDENTITY, turnZ(90, 0.5, 0)), new Float32Array(n * 3));
    for (let k = 0; k < n * 3; k++) expect(out[k]).toBeCloseTo(s.x[k], 6);
  });

  it('tells how far a pose has turned where the cloth hangs: an arm against her chest, not her whole body', () => {
    const rest = pose(IDENTITY, IDENTITY), arm = pose(IDENTITY, turnZ(45, 0.3, 0.2));
    expect(poseTurn(rest, arm, [[1, 0]])).toBeCloseTo(45, 4);
    expect(poseTurn(rest, rest, [[1, 0]])).toBeCloseTo(0, 4);
    // her whole body turned 70 degrees and moved: no turn of her arm against her chest
    const all = pose(turnZ(70, -1, 2), turnZ(70, -1, 2));
    expect(poseTurn(rest, all, [[1, 0]])).toBeCloseTo(0, 4);
    // and the largest of the pairs
    expect(poseTurn(rest, pose(turnZ(10), turnZ(-20)), [[1, 0], [0, 1]])).toBeCloseTo(30, 4);
  });

  it('carries a point on one bone with that bone', () => {
    const n = 21, s = strip(n), w = clothWeights(s.tri, s.bary, n, s.skinIndex, s.skinWeight, s.graph, 0);
    const from = pose(IDENTITY, IDENTITY), to = pose(IDENTITY, turnZ(90, 0.5, 0)), out = carryCloth(s.x, s.order, n, w, from, to, new Float32Array(n * 3));
    // the last point (x = 1) turned 90 degrees about (0.5, 0): (0.5, 0.5)
    expect(out[(n - 1) * 3]).toBeCloseTo(0.5, 5);
    expect(out[(n - 1) * 3 + 1]).toBeCloseTo(0.5, 5);
  });

  it('goes out of the old pose by the old weights and into the new by the new, as her skin does when her pose re-weights it', () => {
    // her skin under a point hangs from bone 0 in the pose before and from bone 1 in the pose now (SQUAT gives her lower
    // trunk to her pelvis): a vertex there is skinned by bone 0 before and by bone 1 now, and the point goes with it
    const n = 1, tri = new Uint32Array([0, 0, 0]), bary = new Float32Array([1, 0, 0]), graph = { start: new Uint32Array([0, 0]), list: new Uint32Array(0) };
    const was = clothWeights(tri, bary, n, new Uint16Array([0, 0, 0, 0]), new Float32Array([1, 0, 0, 0]), graph, 0);
    const now = clothWeights(tri, bary, n, new Uint16Array([1, 0, 0, 0]), new Float32Array([1, 0, 0, 0]), graph, 0);
    const from = pose(turnZ(30), turnZ(-50)), to = pose(turnZ(10), turnZ(80, 0.1, 0.1));
    // where it lay: its rest point skinned by bone 0 in the pose before
    const rest = [0.3, -0.2, 0.05], b0 = turnZ(30), b1 = turnZ(80, 0.1, 0.1);
    const lay = [0, 1, 2].map((k) => b0[k * 4] * rest[0] + b0[k * 4 + 1] * rest[1] + b0[k * 4 + 2] * rest[2] + b0[k * 4 + 3]);
    const want = [0, 1, 2].map((k) => b1[k * 4] * rest[0] + b1[k * 4 + 1] * rest[1] + b1[k * 4 + 2] * rest[2] + b1[k * 4 + 3]);
    const out = carryCloth(Float32Array.from(lay), [0], n, was, from, to, new Float32Array(3), now);
    for (let k = 0; k < 3; k++) expect(out[k]).toBeCloseTo(want[k], 5);
  });

  it('an arm lifted 90 degrees: laid by its binding the seam between side and arm tears; carried evened it stretches a little everywhere', () => {
    const n = 41, s = strip(n), from = pose(IDENTITY, IDENTITY), to = pose(IDENTITY, turnZ(90, 0.45, 0));
    const bound = carryCloth(s.x, s.order, n, clothWeights(s.tri, s.bary, n, s.skinIndex, s.skinWeight, s.graph, 0), from, to, new Float32Array(n * 3));
    const carried = carryCloth(s.x, s.order, n, clothWeights(s.tri, s.bary, n, s.skinIndex, s.skinWeight, s.graph, 60), from, to, new Float32Array(n * 3));
    expect(stretch(s.x, n)).toBeCloseTo(1, 5);
    // MEASURED here: as bound, the seam's edge 3.61 times its length; carried, 1.22 (evened 60 rounds; 20 rounds 1.30)
    expect(stretch(bound, n)).toBeGreaterThan(3);
    expect(stretch(carried, n)).toBeLessThan(1.3);
  });
});
