/**
 * OUR OWN SKIN'S FINER PARTS: HER NAVEL AND HER NIPPLES (`src/sarahlab/ownSkin/patches.ts`), set into the trunk's grid, laid
 * on her at 0% (the room's 0% shape), their shape under cloth, and what of them a garment shows (`garment.ts` `garmentKeep`,
 * `detailShares`: the room's BREAST and NAVEL DETAIL, AUTO by the garment's fabric). `scripts/ownSkin/trunk.mts` lays the
 * same; `scripts/ownSkin/garments.mts` pictures it.
 */
import { readFileSync } from 'node:fs';
import { beforeAll, describe, expect, it } from 'vitest';
import { loadBody } from '../scripts/preview/body.mjs';
import { vertexNormals } from '../src/sarahlab/gameSkin/link';
import { trunkAnchors, type HerJoints } from '../src/sarahlab/ownSkin/anchors';
import { bridgedNear, layOnHer } from '../src/sarahlab/ownSkin/fit';
import { OWN_GARMENTS, detailShares, garmentKeep } from '../src/sarahlab/ownSkin/garment';
import { SurfaceGrid } from '../src/sarahlab/gameSkin/surfaceGrid';
import { OWN_PATCH, PATCHES, findMiddles, insertPatches, layPatch, navelMove, underCloth, weldedEdges, type PatchAt, type PatchedTemplate } from '../src/sarahlab/ownSkin/patches';
import { navelHeight } from '../src/sarahlab/navelPiece';
import { parseZeroRefine, ZERO_REFINE_PATH } from '../src/sarahlab/zeroRefine';
import { OWN_PART, stubChains, trunkTemplate } from '../src/sarahlab/ownSkin/template';
import { autoKeep, detailMaterial } from '../src/sarahlab/detailMaterials';

const plain = trunkTemplate();
const AT: PatchAt[] = [{ part: OWN_PATCH.navel, ring: 7, col: 0 }, { part: OWN_PATCH.nippleL, ring: 23, col: 3 }, { part: OWN_PATCH.nippleR, ring: 23, col: 53 }];

describe('our own skin: her navel and nipples set into the trunk', () => {
  const t = insertPatches(plain, AT);
  const ringsOf = (kind: 'navel' | 'nipple') => PATCHES[kind].radii.length + PATCHES[kind].shares.length;

  it('adds a ring of the loop\'s points for each of its rings, and keeps every point and every open edge it had', () => {
    // a block's loop: 2 (width + height) of the trunk's points (the navel's 4 x 4, a nipple's 6 x 8)
    const loopOf = (a: PatchAt) => { const b = PATCHES[a.part === OWN_PATCH.navel ? 'navel' : 'nipple'].box; return 2 * (b.inward + b.outward + b.down + b.up); };
    const added = AT.reduce((s, a) => s + ringsOf(a.part === OWN_PATCH.navel ? 'navel' : 'nipple') * loopOf(a), 0);
    expect(t.count).toBe(plain.count + added);
    // each patch: its block's quads out, a band of the loop's a ring and the block's drawn to the last ring in
    const quadsNow = plain.quads.length / 4 + AT.reduce((s, a) => s + ringsOf(a.part === OWN_PATCH.navel ? 'navel' : 'nipple') * loopOf(a), 0);
    expect(t.quads.length / 4).toBe(quadsNow);
    const uses = new Map<string, number>();
    for (let q = 0; q < t.quads.length; q += 4) {
      const four = Array.from(t.quads.subarray(q, q + 4));
      expect(new Set(four).size).toBe(4);
      for (let k = 0; k < 4; k++) { const a = four[k], b = four[(k + 1) % 4], key = a < b ? `${a},${b}` : `${b},${a}`; uses.set(key, (uses.get(key) ?? 0) + 1); }
    }
    const open = new Set<number>();
    for (const [key, n] of uses) { expect(n).toBeLessThanOrEqual(2); if (n === 1) for (const v of key.split(',')) open.add(Number(v)); }
    const L = plain.loops, ends = new Set([...L.neck, ...L.armEndL, ...L.armEndR, ...L.legEndL, ...L.legEndR]);
    expect([...open].sort((a, b) => a - b)).toEqual([...ends].sort((a, b) => a - b));
  });

  it('labels its points by its part, its loop the trunk\'s own', () => {
    for (const p of t.patches) {
      for (const v of p.loop) expect(t.part[v]).toBe(OWN_PART.trunk);
      for (const v of p.points) expect(t.part[v]).toBe(p.part);
      expect(p.rings.length).toBe(ringsOf(p.kind));
    }
  });
});

describe('our own skin on her: her navel and nipples laid', () => {
  let t: PatchedTemplate, pos: Float64Array, flat: Float64Array, her0: Float32Array, herN: Float32Array, idx: Uint32Array, middles: ReturnType<typeof findMiddles>;
  let navelUV: Float32Array = new Float32Array(0), navelNormal: number[] = [];
  beforeAll(async () => {
    const body = await loadBody({ picture: false });
    const raw = readFileSync('scripts/data/sarah-v2-shaped-0.bin'), mesh0 = new Float32Array(raw.buffer, raw.byteOffset, raw.byteLength / 4);
    her0 = new Float32Array(mesh0.length);
    for (let i = 0; i < mesh0.length; i += 3) { her0[i] = 0.89974678 * mesh0[i]; her0[i + 1] = 0.89974678 * mesh0[i + 1] + 0.8002533; her0[i + 2] = 0.89974678 * mesh0[i + 2] - 0.0340415; }
    const herLaid = bridgedNear(her0, body.index, [0, 0.8, -0.06], 0.12); idx = body.index;
    herN = vertexNormals(herLaid, body.index);
    const names = { hipL: 'Bone_014', hipR: 'Bone_009', kneeL: 'Bone_013', kneeR: 'Bone_008', ankleL: 'Bone_012', ankleR: 'Bone_007', shoulderL: 'Bone_026', shoulderR: 'Bone_021', elbowL: 'Bone_025', elbowR: 'Bone_020', wristL: 'Bone_024', wristR: 'Bone_019' } as const;
    const J = Object.fromEntries(Object.entries(names).map(([k, name]) => [k, body.joint(name)])) as unknown as HerJoints;
    const skin = { pos: herLaid, index: body.index, normal: herN, limb: body.limb };
    const a = trunkAnchors(plain, skin, J), laid0 = layOnHer(plain, a.anchors, skin, {}, a.soft, stubChains(plain));
    middles = findMiddles(herLaid, herN);
    t = insertPatches({ ...plain, quads: laid0.quads }, AT);
    pos = new Float64Array(t.count * 3); pos.set(laid0.pos); flat = Float64Array.from(pos);
    const welded = weldedEdges(herLaid, body.index);
    for (const p of t.patches) {
      const L = p.loop.length, lp = new Float64Array(L * 3), lt = new Int32Array(L), lb = new Float64Array(L * 3);
      for (let j = 0; j < L; j++) { const v = p.loop[j]; lp.set(laid0.pos.subarray(v * 3, v * 3 + 3), j * 3); lt[j] = laid0.tri[v]; lb.set(laid0.bary.subarray(v * 3, v * 3 + 3), j * 3); }
      const m = middles[p.part === OWN_PATCH.navel ? 'navel' : p.part === OWN_PATCH.nippleL ? 'nippleL' : 'nippleR'];
      const lay = layPatch(p, { pos: lp, tri: lt, bary: lb }, skin, m, welded), under = underCloth(lay.pos, m, { pos: herLaid, normal: herN }, PATCHES[p.kind].bridge);
      p.points.forEach((v, i) => { pos.set(lay.pos.subarray(i * 3, i * 3 + 3), v * 3); flat.set(under.subarray(i * 3, i * 3 + 3), v * 3); });
      if (p.kind === 'navel') { navelUV = lay.uv; navelNormal = [...lay.normal]; }
    }
  }, 180_000);

  it('finds her navel\'s floor on her middle and her nipples\' tips, one each side, level with each other', () => {
    // MEASURED 2026-12-20: her navel's floor (-0.0008, 1.0091, 0.0622); her nipples (0.1045, 1.2820, 0.0715), (-0.1046, 1.2820, 0.0713)
    expect(Math.abs(middles.navel[0])).toBeLessThan(0.003);
    expect(middles.nippleL[0]).toBeGreaterThan(0.09);
    expect(middles.nippleR[0]).toBeLessThan(-0.09);
    expect(Math.abs(middles.nippleL[1] - middles.nippleR[1])).toBeLessThan(0.003);
    expect(Math.abs(middles.nippleL[0] + middles.nippleR[0])).toBeLessThan(0.003);
  });

  it('lays each ring further out along her skin than the ring inside it', () => {
    for (const p of t.patches) {
      const m = middles[p.part === OWN_PATCH.navel ? 'navel' : p.part === OWN_PATCH.nippleL ? 'nippleL' : 'nippleR'];
      // each ring's mean distance from the middle (straight: the rings are within 4 cm)
      const mean = (ring: ArrayLike<number>) => Array.from(ring).reduce((s, v) => s + Math.hypot(pos[v * 3] - m[0], pos[v * 3 + 1] - m[1], pos[v * 3 + 2] - m[2]), 0) / ring.length;
      const out = [...p.rings].reverse().map(mean);
      for (let k = 1; k < out.length; k++) expect(out[k]).toBeGreaterThan(out[k - 1]);
    }
  });

  it('draws her nipple standing out and her navel\'s pit, and under cloth neither', () => {
    // her height over the bowl her skin makes 1.5 to 4 cm out, at a patch's middle: hers, ours, and ours under cloth
    // (MEASURED 2026-12-20 on her: her nipple 5.1 mm over it, her navel's floor 6.8 under it)
    for (const p of t.patches) {
      const m = middles[p.part === OWN_PATCH.navel ? 'navel' : p.part === OWN_PATCH.nippleL ? 'nippleL' : 'nippleR'];
      const centre = p.points[p.points.length - 5]; // the block's middle point, kept as the patch's middle
      const at = (arr: ArrayLike<number>) => [arr[centre * 3], arr[centre * 3 + 1], arr[centre * 3 + 2]];
      const reliefOf = (q: number[]) => { const u = underCloth(Float64Array.from(q), m, { pos: her0, normal: herN }, 0.022); return Math.hypot(u[0] - q[0], u[1] - q[1], u[2] - q[2]); };
      expect(reliefOf(at(pos))).toBeGreaterThan(0.004);
      expect(reliefOf(at(flat))).toBeLessThan(0.0006);
    }
  });

  it('reads the room\'s navel piece where it lies: its outie out of the middle, its bowl in, a plane facing her front', () => {
    // MEASURED 2026-12-20: the outie 10.3 mm out at the most, the bowl 8.9 in; the plane 3 degrees off straight ahead
    const zero = parseZeroRefine(new Uint8Array(readFileSync(`public/${ZERO_REFINE_PATH}`)).buffer).navel, K = 1.11142;
    const out: number[] = [], bowl: number[] = [], r: number[] = [];
    for (let i = 0; i < navelUV.length / 2; i++) {
      const u = navelUV[i * 2], v = navelUV[i * 2 + 1];
      out.push(navelHeight(zero, 0, u * K, v * K) / K); bowl.push(navelHeight(zero, 1, u * K, v * K) / K); r.push(Math.hypot(u, v));
    }
    const most = out.indexOf(Math.max(...out)), deepest = bowl.indexOf(Math.min(...bowl));
    expect(out[most]).toBeGreaterThan(0.007); expect(out[most]).toBeLessThan(0.014);
    expect(bowl[deepest]).toBeLessThan(-0.006);
    expect(r[most]).toBeLessThan(0.004); expect(r[deepest]).toBeLessThan(0.004);
    expect(navelNormal[2]).toBeGreaterThan(0.99);
  });

  it('lies on her skin, every one of its points', () => {
    const grid = new SurfaceGrid(her0, idx);
    for (const p of t.patches) for (const v of p.points) { const h = grid.closest(pos[v * 3], pos[v * 3 + 1], pos[v * 3 + 2], 0.01); expect(h).not.toBeNull(); expect(Math.sqrt(h!.d2)).toBeLessThan(0.0005); }
  });
});

describe('our own skin: what of her a garment shows', () => {
  const t = insertPatches(plain, AT);
  // its chart: as `trunk.mts` lays it each point lies at its share of the way out; here, all of the way (enough for which side)
  for (const p of t.patches) p.points.forEach((v, i) => { t.chart[v * 2] = p.col + 0.5 * p.dir[i * 2]; t.chart[v * 2 + 1] = p.ring + 0.5 * p.dir[i * 2 + 1]; });

  it('is AUTO by its fabric\'s row of the room\'s own table, or as set by hand', () => {
    const tank = OWN_GARMENTS.find((g) => g.name === 'tank top')!, k = autoKeep(detailMaterial(tank.fabric!)!);
    expect(garmentKeep(tank).nipple).toBe(k.nipple);
    expect(garmentKeep(tank).navel).toBe(k.navel);
    expect(garmentKeep({ ...tank, detail: { nipple: 0.2 } }).nipple).toBe(0.2);
    expect(garmentKeep({ ...tank, fabric: undefined }).nipple).toBe(autoKeep(detailMaterial('athleticKnit')!).nipple);
  });

  it('flattens her navel and nipples only where it covers them, by what of them does not show through', () => {
    const tank = OWN_GARMENTS.find((g) => g.name === 'tank top')!, bandeau = OWN_GARMENTS.find((g) => g.name === 'bandeau')!;
    const navel = t.patches.find((p) => p.part === OWN_PATCH.navel)!, nipple = t.patches.find((p) => p.part === OWN_PATCH.nippleL)!;
    const a = detailShares(tank, t), b = detailShares(bandeau, t);
    for (const v of nipple.points) expect(a[v]).toBeCloseTo(1 - garmentKeep(tank).nipple, 6);
    for (const v of navel.points) expect(a[v]).toBeCloseTo(1 - garmentKeep(tank).navel, 6);
    // the bandeau is over her bust (rings 20 to 26), not her navel (ring 7)
    for (const v of navel.points) expect(b[v]).toBe(0);
    for (const v of nipple.points) expect(b[v]).toBeCloseTo(1 - garmentKeep(bandeau).nipple, 6);
    // nothing but her navel and nipples
    const inPatch = new Set(t.patches.flatMap((p) => Array.from(p.points)));
    for (let v = 0; v < t.count; v++) if (!inPatch.has(v)) expect(a[v]).toBe(0);
  });
});

describe('our own skin: her navel in and out (the room\'s in/out number)', () => {
  it('moves nothing at her navel as laid (1), takes the bowl out at flat (0.5), and stands the outie at 0', () => {
    const out = 0.01, bowl = -0.008;
    expect(navelMove(out, bowl, 1)).toBe(0);
    expect(navelMove(out, bowl, 0.5)).toBeCloseTo(-bowl, 12);
    expect(navelMove(out, bowl, 0)).toBeCloseTo(out - bowl, 12);
    // as the room's navelHeight: no step at 0.5 or 1, a fuller outie under 0 and a deeper bowl over 1
    for (const x of [0, 0.5, 1]) expect(Math.abs(navelMove(out, bowl, x - 1e-6) - navelMove(out, bowl, x + 1e-6))).toBeLessThan(1e-6);
    expect(navelMove(out, bowl, -0.5)).toBeGreaterThan(navelMove(out, bowl, 0));
    expect(navelMove(out, bowl, 1.5)).toBeLessThan(0);
  });
});
