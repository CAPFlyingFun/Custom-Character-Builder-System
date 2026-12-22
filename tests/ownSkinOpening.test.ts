/**
 * OUR OWN SKIN'S OPENING (`src/sarahlab/ownSkin/patches.ts` `insertOpening`, `layOpening`): set into the gusset under her
 * crotch, rings closing on a split along her cleft; laid on her at 0% (the room's 0% shape), its shape under cloth her crotch
 * bridged, and what of it a garment shows (`garment.ts` `detailShares`: the room's VULVA DETAIL, AUTO by the garment's
 * fabric). `scripts/ownSkin/trunk.mts` lays the same.
 */
import { readFileSync } from 'node:fs';
import { beforeAll, describe, expect, it } from 'vitest';
import { loadBody } from '../scripts/preview/body.mjs';
import { vertexNormals } from '../src/sarahlab/gameSkin/link';
import { SurfaceGrid } from '../src/sarahlab/gameSkin/surfaceGrid';
import { trunkAnchors, type HerJoints } from '../src/sarahlab/ownSkin/anchors';
import { bridgedNear, layOnHer } from '../src/sarahlab/ownSkin/fit';
import { OWN_GARMENTS, detailShares, garmentKeep } from '../src/sarahlab/ownSkin/garment';
import { OPENING, OWN_OPENING_PART, OWN_PATCH, cleftRows, herCleft, insertOpening, insertPatches, layOpening, splitWay, weldedEdges, type PatchAt } from '../src/sarahlab/ownSkin/patches';
import { OWN_PART, openEnds, stubChains, trunkTemplate } from '../src/sarahlab/ownSkin/template';

const plain = trunkTemplate();
const AT: PatchAt[] = [{ part: OWN_PATCH.navel, ring: 7, col: 0 }, { part: OWN_PATCH.nippleL, ring: 23, col: 3 }, { part: OWN_PATCH.nippleR, ring: 23, col: 53 }];

describe('our own skin: her opening set into the gusset', () => {
  const patched = insertPatches(plain, AT), t = insertOpening(patched);
  const W = plain.plan.bridgeWidth, [m0, m1] = OPENING.rows, L = 2 * (W + (m1 - m0)), inner = (W - 1) * (m1 - m0 - 1);

  it('takes the block\'s inner points out and adds a ring of the loop\'s points for each of its rings', () => {
    expect(t.opening.loop.length).toBe(L);
    expect(t.opening.rings.length).toBe(OPENING.rings.length);
    // each ring its multiple of the loop's points, and three points between each two of the coarser's edges at a doubling
    let added = 0, prev = L;
    for (const r of OPENING.rings) { const N = L * r.m; added += N + (N === 2 * prev ? (3 * prev) / 2 : 0); prev = N; }
    expect(t.count).toBe(patched.count - inner + added);
    // every point kept is where it was, by `from`; the new ones from nowhere
    for (let v = 0; v < t.count; v++) {
      const o = t.from[v];
      if (t.part[v] === OWN_OPENING_PART) { expect(o).toBe(-1); continue; }
      expect(o).toBeGreaterThanOrEqual(0);
      expect(t.part[v]).toBe(patched.part[o]); expect(t.ring[v]).toBe(patched.ring[o]); expect(t.col[v]).toBe(patched.col[o]);
    }
  });

  it('is quads, each edge in two of them but at its five open ends and at her split', () => {
    const uses = new Map<string, number>();
    for (let q = 0; q < t.quads.length; q += 4) {
      const four = Array.from(t.quads.subarray(q, q + 4));
      expect(new Set(four).size).toBe(4);
      for (let k = 0; k < 4; k++) { const a = four[k], b = four[(k + 1) % 4], key = a < b ? `${a},${b}` : `${b},${a}`; uses.set(key, (uses.get(key) ?? 0) + 1); }
    }
    const ends = new Set(openEnds(t).flatMap((l) => Array.from(l))), split = new Set(t.opening.rings[t.opening.rings.length - 1]);
    let splitEdges = 0;
    for (const [key, n] of uses) {
      expect(n).toBeLessThanOrEqual(2);
      if (n !== 1) continue;
      const [a, b] = key.split(',').map(Number);
      if (split.has(a) && split.has(b)) splitEdges++;
      else { expect(ends.has(a)).toBe(true); expect(ends.has(b)).toBe(true); }
    }
    // her split: its last ring, open all the way round
    expect(splitEdges).toBe(L * OPENING.rings[OPENING.rings.length - 1].m);
  });
});

describe('our own skin on her: her opening laid', () => {
  let her0: Float32Array, bridged: Float32Array, idx: Uint32Array, pos: Float64Array, flat: Float64Array, cleft: [number, number, number][], t: ReturnType<typeof insertOpening>;
  beforeAll(async () => {
    const body = await loadBody({ picture: false });
    const raw = readFileSync('scripts/data/sarah-v2-shaped-0.bin'), mesh0 = new Float32Array(raw.buffer, raw.byteOffset, raw.byteLength / 4);
    her0 = new Float32Array(mesh0.length);
    for (let i = 0; i < mesh0.length; i += 3) { her0[i] = 0.89974678 * mesh0[i]; her0[i + 1] = 0.89974678 * mesh0[i + 1] + 0.8002533; her0[i + 2] = 0.89974678 * mesh0[i + 2] - 0.0340415; }
    const herLaid = bridgedNear(her0, body.index, [0, 0.8, -0.06], 0.12); idx = body.index; bridged = Float32Array.from(herLaid);
    const herN = vertexNormals(herLaid, body.index);
    const names = { hipL: 'Bone_014', hipR: 'Bone_009', kneeL: 'Bone_013', kneeR: 'Bone_008', ankleL: 'Bone_012', ankleR: 'Bone_007', shoulderL: 'Bone_026', shoulderR: 'Bone_021', elbowL: 'Bone_025', elbowR: 'Bone_020', wristL: 'Bone_024', wristR: 'Bone_019' } as const;
    const J = Object.fromEntries(Object.entries(names).map(([k, name]) => [k, body.joint(name)])) as unknown as HerJoints;
    const skin = { pos: herLaid, index: body.index, normal: herN, limb: body.limb };
    const a = trunkAnchors(plain, skin, J, { pos: her0, index: body.index, normal: vertexNormals(her0, body.index) }), laid0 = layOnHer(plain, a.anchors, skin, {}, a.soft, stubChains(plain));
    cleft = herCleft(herLaid, body.index);
    // (no patches here: the opening is laid by the gusset's own points, which they do not touch)
    t = insertOpening(insertPatches({ ...plain, quads: laid0.quads }, []));
    pos = new Float64Array(t.count * 3); flat = new Float64Array(t.count * 3);
    const tri = new Int32Array(t.count).fill(-1), bary = new Float64Array(t.count * 3);
    for (let v = 0; v < t.count; v++) { const o = t.from[v]; if (o < 0) continue; pos.set(laid0.pos.subarray(o * 3, o * 3 + 3), v * 3); flat.set(laid0.pos.subarray(o * 3, o * 3 + 3), v * 3); tri[v] = laid0.tri[o]; bary.set(laid0.bary.subarray(o * 3, o * 3 + 3), v * 3); }
    const op = t.opening, lt = new Int32Array(op.loop.length), lb = new Float64Array(op.loop.length * 3);
    for (let j = 0; j < op.loop.length; j++) { const v = op.loop[j]; lt[j] = tri[v]; lb.set(bary.subarray(v * 3, v * 3 + 3), j * 3); }
    const o = layOpening(op, { tri: lt, bary: lb }, skin, her0, cleft, cleftRows(plain, laid0.pos, cleft), plain.plan.bridgeWidth, weldedEdges(herLaid, body.index));
    op.points.forEach((v, i) => { pos.set(o.pos.subarray(i * 3, i * 3 + 3), v * 3); flat.set(o.flat.subarray(i * 3, i * 3 + 3), v * 3); });
  }, 180_000);

  it('lies on her own skin, every one of its points', () => {
    // MEASURED 2026-12-20: within 0.5 mm of her (the rings outside the split eased from her bridged skin to her own)
    const grid = new SurfaceGrid(her0, idx);
    for (const v of t.opening.points) { const h = grid.closest(pos[v * 3], pos[v * 3 + 1], pos[v * 3 + 2], 0.02); expect(h).not.toBeNull(); expect(Math.sqrt(h!.d2)).toBeLessThan(0.002); }
  });

  it('closes on her cleft: its split\'s two sides together, along her cleft from its front to its back', () => {
    const split = t.opening.rings[t.opening.rings.length - 1], K = split.length;
    // each point of the split and the one across it (its ring run the other way round) at one place
    const near = (v: number) => Math.min(...cleft.map((c) => Math.hypot(pos[v * 3] - c[0], pos[v * 3 + 1] - c[1], pos[v * 3 + 2] - c[2])));
    for (const v of split) expect(near(v)).toBeLessThan(0.004);
    let paired = 0;
    for (let j = 0; j < K; j++) for (let k = j + 1; k < K; k++) if (Math.hypot(pos[split[j] * 3] - pos[split[k] * 3], pos[split[j] * 3 + 1] - pos[split[k] * 3 + 1], pos[split[j] * 3 + 2] - pos[split[k] * 3 + 2]) < 0.0005) paired++;
    expect(paired).toBeGreaterThanOrEqual(K / 2 - 2);
    // and point for point at one place, but its two ends (MEASURED 2026-12-21: 1.7 mm apart along her cleft, before; a hairline
    // of light down every garment's crotch), on and under cloth alike
    for (const arr of [pos, flat]) {
      let exact = 0;
      for (let j = 0; j < K; j++) for (let k = j + 1; k < K; k++) if (Math.hypot(arr[split[j] * 3] - arr[split[k] * 3], arr[split[j] * 3 + 1] - arr[split[k] * 3 + 1], arr[split[j] * 3 + 2] - arr[split[k] * 3 + 2]) < 1e-9) exact++;
      expect(exact).toBeGreaterThanOrEqual(K / 2 - 1);
    }
  });

  it('lies on her crotch bridged under cloth, and meets the gusset at its loop as laid', () => {
    // MEASURED 2026-12-20: its own shape (her body file's, eased in toward the split) and its shape under cloth (her crotch
    // bridged) are 0.4 mm apart at the most -- her body file's cleft is shallow there; the room draws her opening's area as a
    // mesh of its own (vulvaMesh.ts), which is not carried onto ours yet
    const grid = new SurfaceGrid(bridged, idx);
    for (const v of t.opening.points) { const h = grid.closest(flat[v * 3], flat[v * 3 + 1], flat[v * 3 + 2], 0.02); expect(h).not.toBeNull(); expect(Math.sqrt(h!.d2)).toBeLessThan(0.0005); }
    for (const v of t.opening.loop) expect(Math.hypot(pos[v * 3] - flat[v * 3], pos[v * 3 + 1] - flat[v * 3 + 1], pos[v * 3 + 2] - flat[v * 3 + 2])).toBe(0);
  });
});

describe('our own skin: what of her opening a garment shows', () => {
  const t = insertOpening(insertPatches(plain, AT));
  // its chart: as `layOpening` lays it each point lies in the gusset's chart; here at its loop point's place (enough for which side)
  t.opening.points.forEach((v, i) => { const s = Math.round(t.opening.around[i] * t.opening.loop.length) % t.opening.loop.length; t.gusset[v * 2] = t.opening.loopChart[s * 2]; t.gusset[v * 2 + 1] = t.opening.loopChart[s * 2 + 1]; });

  it('flattens it by what of it does not show through, under a garment over her crotch, and not under one that is not', () => {
    const briefs = OWN_GARMENTS.find((g) => g.name === 'briefs')!, tank = OWN_GARMENTS.find((g) => g.name === 'tank top')!;
    const a = detailShares(briefs, t), b = detailShares(tank, t);
    for (const v of t.opening.points) { expect(a[v]).toBeCloseTo(1 - garmentKeep(briefs).vulva, 6); expect(b[v]).toBe(0); }
    // and nothing else of her trunk is flattened by it
    for (let v = 0; v < t.count; v++) if (t.part[v] === OWN_PART.trunk) expect(a[v]).toBe(0);
  });
});

describe('our own skin: her split\'s points crowded at its tips', () => {
  // its place along her split from its front tip (0) to its back tip (1) at u round it
  const along = (u: number, tips?: number) => (1 - Math.cos(splitWay(u, tips))) / 2;
  it('is even along her split with no crowding, as it was', () => {
    for (let k = 0; k <= 40; k++) { const u = k / 80; expect(along(u, 0)).toBeCloseTo(2 * u, 12); expect(along(1 - u, 0)).toBeCloseTo(2 * u, 12); }
  });
  it('has its two sides point for point at one place, from its front tip round to its back tip and on', () => {
    let last = -1;
    for (let k = 0; k <= 40; k++) {
      const u = k / 80, p = along(u);
      expect(p).toBeGreaterThan(last); last = p;
      expect(along(1 - u)).toBeCloseTo(p, 12);
      expect(splitWay(1 - u)).toBeCloseTo(2 * Math.PI - splitWay(u), 12);
    }
    expect(along(0.5)).toBeCloseTo(1, 12);
  });
  it('crowds its points at its tips and spaces them out along its middle: 80 points, a third as far apart at a tip', () => {
    const N = OPENING.rings[OPENING.rings.length - 1].m * 20, step = (k: number) => along((k + 1) / N) - along(k / N);
    expect(N).toBe(80);
    const tip = step(0), mid = step(N / 4 - 1);
    expect(tip).toBeLessThan((2 / N) * 0.5);
    expect(mid).toBeGreaterThan((2 / N) * 1.2);
    for (let k = 1; k < N / 4; k++) expect(step(k)).toBeGreaterThanOrEqual(step(k - 1) - 1e-12);
  });
});
