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
import { OWN_PATCH, PATCHES, blockGrid, patchChart, findMiddles, insertPatches, joinBand, layPatch, middleOf, navelMove, outlineAnchors, patchPlan, ringDistance, underCloth, weldedEdges, type PatchAt, type PatchedTemplate } from '../src/sarahlab/ownSkin/patches';
import { navelHeight } from '../src/sarahlab/navelPiece';
import { parseZeroRefine, ZERO_REFINE_PATH } from '../src/sarahlab/zeroRefine';
import { OWN_PART, stubChains, trunkTemplate } from '../src/sarahlab/ownSkin/template';
import { autoKeep, detailMaterial } from '../src/sarahlab/detailMaterials';

const plain = trunkTemplate();
const AT: PatchAt[] = [{ part: OWN_PATCH.navel, ring: 7, col: 0 }, { part: OWN_PATCH.nippleL, ring: 23, col: 3 }, { part: OWN_PATCH.nippleR, ring: 23, col: 53 }];

describe('our own skin: her navel and nipples set into the trunk', () => {
  const t = insertPatches(plain, AT);
  const kindOf = (a: PatchAt) => (a.part === OWN_PATCH.navel ? 'navel' : 'nipple');
  // a patch's points and quads by its plan: a ring its multiple of the loop's points along each of the loop's edges (`mc` along
  // the crease's section), and a band of quads to the ring outside it; where the two differ along an edge, a join of half again
  // the coarser's points and three quads to each of its edges
  const planned = (kind: 'navel' | 'nipple', section: ArrayLike<number>) => {
    const plan = patchPlan(kind), L = section.length; let pts = 0, quads = 0, outer = new Array(L).fill(1);
    for (let k = plan.length - 1; k >= 0; k--) {
      const sub = Array.from(section, (x) => (x && plan[k].mc ? plan[k].mc! : plan[k].m));
      for (let j = 0; j < L; j++) {
        pts += sub[j];
        if (sub[j] !== outer[j]) { const n = Math.min(sub[j], outer[j]); pts += 1.5 * n; quads += 3 * n; } else quads += sub[j];
      }
      outer = sub;
    }
    return { pts, quads };
  };
  const loopOf = (a: PatchAt) => { const b = PATCHES[kindOf(a)].box; return 2 * (b.inward + b.outward + b.down + b.up); };

  it('adds its rings and joins, and keeps every point and every open edge it had', () => {
    // a block's loop: 2 (width + height) of the trunk's points (the navel's 4 x 4, a nipple's 8 x 9)
    const sectionOf = (a: PatchAt) => t.patches.find((p) => p.part === a.part)!.section;
    for (const a of AT) expect(sectionOf(a).length).toBe(loopOf(a));
    const added = AT.reduce((s, a) => s + planned(kindOf(a), sectionOf(a)).pts, 0);
    expect(t.count).toBe(plain.count + added);
    // each patch: its block's quads out and drawn again to the last ring in, and its bands and joins
    const quadsNow = plain.quads.length / 4 + AT.reduce((s, a) => s + planned(kindOf(a), sectionOf(a)).quads, 0);
    expect(t.quads.length / 4).toBe(quadsNow);
    // his spacing (option C, 2026-12-20) and 1 mm about her crease: 5,202 points a breast (1,351 with option C alone, 399
    // before), its loop's edges from straight in from her middle and a little under, down round under her breast, to straight
    // out at her side the crease's section (19 of its 34); her navel's 153 as they were
    for (const p of t.patches) {
      expect(p.points.length).toBe(p.kind === 'navel' ? 153 : 5202);
      expect(Array.from(p.section).reduce((s, x) => s + x, 0)).toBe(p.kind === 'navel' ? 0 : 19);
    }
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
      expect(p.rings.length).toBe(patchPlan(p.kind).length);
      p.rings.forEach((r, k) => { const S = patchPlan(p.kind)[patchPlan(p.kind).length - 1 - k]; expect(r.length).toBe(Array.from(p.section).reduce((s, x) => s + (x && S.mc ? S.mc : S.m), 0)); expect(Array.from(p.subs[k]).reduce((s, x) => s + x, 0)).toBe(r.length); });
    }
  });
});

describe('our own skin: a band of quads that doubles its points (joinBand)', () => {
  // two rings in a plane, the coarser n points, the finer 2n, the join's 3n/2 between them half way out
  const ringAt = (count: number, radius: number, from = 0, step = 1) => Array.from({ length: count }, (_, i) => { const a = ((from + i * step) * 2 * Math.PI) / (2 * 12); return [radius * Math.cos(a), radius * Math.sin(a)]; });
  const signed = (q: number[][]) => { let a = 0; for (let k = 0; k < 4; k++) { const [x0, y0] = q[k], [x1, y1] = q[(k + 1) % 4]; a += x0 * y1 - x1 * y0; } return a / 2; };
  for (const outerFine of [false, true]) it(`covers the band between them with quads all one way round, the finer ring ${outerFine ? 'outside' : 'inside'}`, () => {
    const n = 12, rc = outerFine ? 1 : 2, rf = outerFine ? 2 : 1;
    const pts = [...ringAt(n, rc, 0, 2), ...ringAt(2 * n, rf), ...Array.from({ length: n / 2 }, (_, p) => [1, 2, 3].map((o) => ringAt(1, 1.5, 4 * p + o)[0])).flat()];
    const coarse = Array.from({ length: n }, (_, i) => i), fine = Array.from({ length: 2 * n }, (_, i) => n + i), mid = Array.from({ length: (3 * n) / 2 }, (_, i) => 3 * n + i);
    const quads = joinBand(coarse, fine, mid, outerFine);
    expect(quads.length).toBe(3 * n);
    const areas = quads.map((q) => signed(q.map((v) => pts[v])));
    // the band's quads go round as a band's do ([outer j, outer j + 1, inner j + 1, inner j]): all the same way, none folded
    const sign = Math.sign(areas[0]);
    for (const a of areas) expect(Math.sign(a)).toBe(sign);
    // and fill the ring between the two polygons exactly
    const poly = (r: number, m: number) => 0.5 * m * r * r * Math.sin((2 * Math.PI) / m);
    expect(Math.abs(areas.reduce((s, a) => s + a, 0))).toBeCloseTo(Math.abs(poly(2, outerFine ? 2 * n : n) - poly(1, outerFine ? n : 2 * n)), 9);
    // each edge used once or twice; once only on the two rings
    const uses = new Map<string, number>();
    for (const q of quads) for (let k = 0; k < 4; k++) { const a = q[k], b = q[(k + 1) % 4], key = a < b ? `${a},${b}` : `${b},${a}`; uses.set(key, (uses.get(key) ?? 0) + 1); }
    const onRing = (a: number, b: number) => (a < n && b < n && (Math.abs(a - b) === 1 || Math.abs(a - b) === n - 1)) || (a >= n && b >= n && a < 3 * n && b < 3 * n && (Math.abs(a - b) === 1 || Math.abs(a - b) === 2 * n - 1));
    for (const [key, u] of uses) { const [a, b] = key.split(',').map(Number); expect(u).toBe(onRing(a, b) ? 1 : 2); }
    expect([...uses.keys()].filter((k) => { const [a, b] = k.split(',').map(Number); return onRing(a, b); }).length).toBe(3 * n);
  });

  it('lays a planned ring at its own distance near the middle and stretched toward the loop past it', () => {
    expect(ringDistance(0.012, 0.08, 0.1, 0.025)).toBe(0.012);
    expect(ringDistance(0.1, 0.08, 0.1, 0.025)).toBeCloseTo(0.08, 12);
    expect(ringDistance(0.1, 0.12, 0.1, 0.025)).toBeCloseTo(0.12, 12);
    expect(ringDistance(-0.5, 0.08, 0.1, 0.025)).toBeCloseTo(0.04, 12);
  });
});

describe('our own skin on her: her navel and nipples laid', () => {
  let t: PatchedTemplate, pos: Float64Array, flat: Float64Array, her0: Float32Array, herN: Float32Array, idx: Uint32Array, middles: ReturnType<typeof findMiddles>;
  let navelUV: Float32Array = new Float32Array(0), navelNormal: number[] = [], trunkPos = new Float64Array(0);
  const lays = new Map<number, ReturnType<typeof layPatch>>();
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
    const a = trunkAnchors(plain, skin, J, { pos: her0, index: body.index, normal: vertexNormals(her0, body.index) }), laidPlain = layOnHer(plain, a.anchors, skin, {}, a.soft, stubChains(plain));
    middles = findMiddles(herLaid, herN);
    t = insertPatches({ ...plain, quads: laidPlain.quads }, AT);
    const welded = weldedEdges(herLaid, body.index);
    // each breast's loop on her breast's outline, and the trunk laid again about it (as `scripts/ownSkin/trunk.mts` lays it)
    const laid0 = layOnHer(plain, outlineAnchors(t, a.anchors, laidPlain, skin, middles, welded), skin, {}, a.soft, stubChains(plain));
    trunkPos = laid0.pos;
    pos = new Float64Array(t.count * 3); pos.set(laid0.pos); flat = Float64Array.from(pos);
    for (const p of t.patches) {
      const L = p.loop.length, lp = new Float64Array(L * 3), lt = new Int32Array(L), lb = new Float64Array(L * 3);
      for (let j = 0; j < L; j++) { const v = p.loop[j]; lp.set(laid0.pos.subarray(v * 3, v * 3 + 3), j * 3); lt[j] = laid0.tri[v]; lb.set(laid0.bary.subarray(v * 3, v * 3 + 3), j * 3); }
      const m = middles[p.part === OWN_PATCH.navel ? 'navel' : p.part === OWN_PATCH.nippleL ? 'nippleL' : 'nippleR'];
      const lay = layPatch(p, { pos: lp, tri: lt, bary: lb }, skin, m, welded, blockGrid(plain, p, laid0)), under = underCloth(lay.pos, m, { pos: herLaid, normal: herN }, PATCHES[p.kind].bridge);
      p.points.forEach((v, i) => { pos.set(lay.pos.subarray(i * 3, i * 3 + 3), v * 3); flat.set(under.subarray(i * 3, i * 3 + 3), v * 3); });
      if (p.kind === 'navel') { navelUV = lay.uv; navelNormal = [...lay.normal]; }
      lays.set(p.part, lay);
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

  it('spaces a breast\'s rings as he set them: 1 mm at the nipple, a few to 12 mm, 5 mm out over her breast', () => {
    // (Joshua, 2026-12-20, option C.) MEASURED 2026-12-20, straight from the tip: rings 0.9 to 1.0 mm apart to 4 mm out,
    // 1.8 to 2.9 to 11 mm, 4.5 to 4.9 to 72 mm; the way round between two points at most 5.7 mm out to 72 mm (before: rings
    // 25.7 and 51.1 mm out with none between, and 10 to 16 mm round over her outer breast)
    for (const p of t.patches) {
      if (p.kind !== 'nipple') continue;
      const m = middles[p.part === OWN_PATCH.nippleL ? 'nippleL' : 'nippleR'];
      const out = (v: number) => Math.hypot(pos[v * 3] - m[0], pos[v * 3 + 1] - m[1], pos[v * 3 + 2] - m[2]);
      const rings = [...p.rings].reverse().map((r) => {
        let d = 0, round = 0; for (let j = 0; j < r.length; j++) { const v = r[j], w = r[(j + 1) % r.length]; d += out(v) / r.length; round += Math.hypot(pos[v * 3] - pos[w * 3], pos[v * 3 + 1] - pos[w * 3 + 1], pos[v * 3 + 2] - pos[w * 3 + 2]) / r.length; }
        return { d, round };
      });
      for (let k = 1; k < rings.length; k++) {
        const gap = rings[k].d - rings[k - 1].d;
        if (rings[k].d < 0.0045) expect(gap).toBeLessThan(0.0013);
        else if (rings[k].d < 0.013) expect(gap).toBeLessThan(0.0033);
        else if (rings[k].d < 0.075) { expect(gap).toBeLessThan(0.0055); expect(rings[k].round).toBeLessThan(0.0065); }
      }
    }
  });

  it('lays rings 1 mm apart on her crease under each breast, where she bends the most, their points 1 mm apart along it', () => {
    // (Joshua, 2026-12-20: "make around the creases at 1mm".) MEASURED 2026-12-20 on her at 0%: her crease followed all the way
    // along 59 and 66 of the 81 ways round (2.5 degrees apart) under her left and right breasts, 75 to 126 mm out along her skin
    const plan = patchPlan('nipple'), zero = plan.findIndex((S) => S.kind === 'crease' && S.v === 0), K = plan.length;
    const ringOf = (p: PatchedTemplate['patches'][number], si: number) => ({ pts: p.rings[K - 1 - si], sub: p.subs[K - 1 - si] });
    for (const p of t.patches) {
      if (p.kind !== 'nipple') continue;
      const lay = lays.get(p.part)!, cr = lay.crease!, index = new Map<number, number>(); p.points.forEach((v, i) => index.set(v, i));
      expect(cr.weight.filter((w) => w > 0.5).length).toBeGreaterThan(50);
      const at = (v: number) => [pos[v * 3], pos[v * 3 + 1], pos[v * 3 + 2]];
      // her facing at a point of ours (her vertex normals where it lies on her)
      const herFacing = (v: number) => { const i = index.get(v)!, tt = lay.tri[i]; const n = [0, 0, 0]; for (let k = 0; k < 3; k++) for (let q = 0; q < 3; q++) n[q] += lay.bary[i * 3 + k] * herN[idx[tt * 3 + k] * 3 + q]; const l = Math.hypot(...n); return n.map((x) => x / l); };
      const turn = (a: number, b: number) => { const x = herFacing(a), y = herFacing(b); return (Math.acos(Math.max(-1, Math.min(1, x[0] * y[0] + x[1] * y[1] + x[2] * y[2]))) * 180) / Math.PI; };
      const on = ringOf(p, zero), inner = ringOf(p, zero - 2), outer = ringOf(p, zero + 2), farIn = ringOf(p, zero - 5), farIn2 = ringOf(p, zero - 3);
      expect(plan[zero - 5].v).toBeCloseTo(-0.01, 9); expect(plan[zero - 3].v).toBeCloseTo(-0.004, 9);
      // the point of another ring at the same way round: the same edge of the loop, the same share along it
      const starts = (sub: ArrayLike<number>) => { const st = [0]; for (let j = 0; j < sub.length; j++) st.push(st[j] + sub[j]); return st; };
      const sameWay = (from: { sub: ArrayLike<number> }, i: number, to: { pts: ArrayLike<number>; sub: ArrayLike<number> }) => {
        const a = starts(from.sub), b = starts(to.sub); let j = 0; while (a[j + 1] <= i) j++;
        return to.pts[(b[j] + Math.round(((i - a[j]) * to.sub[j]) / from.sub[j])) % to.pts.length];
      };
      let across = 0, before = 0, count = 0, along = 0, alongN = 0; const apart: number[] = [], offs: number[] = []; let eased = 0;
      for (let i = 0; i < on.pts.length; i++) {
        // the way round of this point (all of a crease ring's rings share their points' ways), and how much it follows her crease
        const ci = index.get(on.pts[i])!, u = lay.uv[ci * 2], w = lay.uv[ci * 2 + 1], way = ((((Math.atan2(-u, w) * 180) / Math.PI) * (p.part === OWN_PATCH.nippleR ? -1 : 1)) % 360 + 360) % 360;
        const f = (way - cr.ways[0]) / (cr.ways[1] - cr.ways[0]), k = Math.floor(f);
        if (k < 0 || k + 1 >= cr.ways.length || cr.weight[k] < 0.99 || cr.weight[k + 1] < 0.99) continue;
        // (where she has a crease but the loop is too near it -- toward her middle, where the two blocks meet -- they ease off)
        eased += lay.follow[ci] < 0.99 ? 1 : 0; if (lay.follow[ci] < 0.99) continue;
        // on her crease: as far out as it was found
        offs.push(Math.abs(Math.hypot(u, w) - (cr.at[k] + (f - k) * (cr.at[k + 1] - cr.at[k]))));
        // 1 mm from the rings either side of it
        for (const r of [ringOf(p, zero - 1), ringOf(p, zero + 1)]) { const a = at(on.pts[i]), b = at(r.pts[i]); apart.push(Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2])); }
        // her facing turns more over the 4 mm across her crease than over the 6 mm inside it (-10 to -4 mm; the rings there are
        // 4 and 8 points a loop's edge: each read at the same way round)
        across += turn(inner.pts[i], outer.pts[i]); count++;
        before += turn(sameWay(on, i, farIn), sameWay(on, i, farIn2));
        const nx = at(on.pts[(i + 1) % on.pts.length]), a0 = at(on.pts[i]); along = Math.max(along, Math.hypot(nx[0] - a0[0], nx[1] - a0[1], nx[2] - a0[2])); alongN++;
      }
      apart.sort((a, b) => a - b); offs.sort((a, b) => a - b);
      console.log(`crease ${p.part}: off it at most ${(offs[offs.length - 1] * 1000).toFixed(3)} mm; ${eased} eased off`);
      expect(offs[offs.length - 1]).toBeLessThan(0.0001); expect(eased).toBeLessThan(0.15 * (count + eased));
      console.log(`crease ${p.part}: ${count} points followed; across 1 mm p5 ${(apart[Math.floor(apart.length * 0.05)] * 1000).toFixed(2)} p95 ${(apart[Math.floor(apart.length * 0.95)] * 1000).toFixed(2)} mm; along at most ${(along * 1000).toFixed(2)} mm; her turn across it ${(across / count).toFixed(1)} deg over 4 mm, inside it ${(before / count).toFixed(1)} over 6`);
      expect(count).toBeGreaterThan(150);
      expect(apart[Math.floor(apart.length * 0.05)]).toBeGreaterThan(0.0007); expect(apart[Math.floor(apart.length * 0.95)]).toBeLessThan(0.0014);
      expect(along).toBeLessThan(0.0022);
      // (a millimetre: across it 4, inside it 6)
      expect(across / count / 4).toBeGreaterThan(1.4 * (before / count / 6));
    }
  });

  it('ends a breast on her breast\'s own outline: down the side of her cleavage, level under her, a smooth line, off her middle', () => {
    // (Joshua, 2026-12-20, of the block's rectangle under her breast: "the vertices are not evenly spaced much and rounded around
    // the breasts"; of the breast ending on its own outline, the trunk's rows under it following her crease: "go ahead and fix
    // it"; then, his line drawn straight under both breasts and the inner outlines down to it: "can we also have the mesh follow
    // the same general shape and keep everything straight or curved?".) MEASURED 2026-12-20 on her at 0%: its bottom side level
    // within 2.6 mm (1189.4 to 1192.0 mm off the floor), both breasts' at 1190; its inner side straight down her cleavage, 20.5
    // to 21.9 mm from her middle from her nipples' height down to 12 mm over the floor; its bottom corners turn 59 to 75
    // degrees, every other point of it at most 24.2 (before its flat bottom: 26.2 and 26.8 at the most all round, the strip
    // between her breasts splitting into a peak and the rows under them in a W)
    const O = PATCHES.nipple.outline!, floors: number[] = [];
    for (const p of t.patches) {
      if (p.kind !== 'nipple') continue;
      const lay = lays.get(p.part)!, cr = lay.crease!, m = middleOf(p, middles), L = p.loop.length, b = p.block, side = Math.sign(m[0]);
      const at = (j: number) => { const v = p.loop[((j % L) + L) % L]; return [trunkPos[v * 3], trunkPos[v * 3 + 1], trunkPos[v * 3 + 2]]; };
      const corners = [0, b.width, b.width + b.height, 2 * b.width + b.height];
      let most = 0, mostCorner = 0;
      for (let j = 0; j < L; j++) {
        const a = at(j - 1), c = at(j), e = at(j + 1);
        const u = [c[0] - a[0], c[1] - a[1], c[2] - a[2]], w = [e[0] - c[0], e[1] - c[1], e[2] - c[2]];
        const turn = (Math.acos(Math.min(1, (u[0] * w[0] + u[1] * w[1] + u[2] * w[2]) / (Math.hypot(u[0], u[1], u[2]) * Math.hypot(w[0], w[1], w[2])))) * 180) / Math.PI;
        if (corners.includes(j)) mostCorner = Math.max(mostCorner, turn); else most = Math.max(most, turn);
        // never nearer her front's middle than its `middle`, give or take what evening the line rounds off
        expect(side * c[0]).toBeGreaterThan(O.middle - 0.004);
      }
      expect(most).toBeLessThan(30);
      expect(mostCorner).toBeLessThan(90);
      // its bottom side level
      const ys = [...Array(b.width + 1).keys()].map((j) => at(j)[1]);
      expect(Math.max(...ys) - Math.min(...ys)).toBeLessThan(0.004);
      floors.push(ys.reduce((x, y) => x + y, 0) / ys.length);
      // its inner side straight down beside her cleavage, from a little over her floor to her nipple's height
      const innerSide = side * at(0)[0] < side * at(b.width)[0] ? 3 : 1, from = innerSide === 3 ? 2 * b.width + b.height : b.width, xs: number[] = [];
      for (let k = 0; k <= b.height; k++) { const q = at(from + k); if (q[1] > ys[0] + 0.012 && q[1] < m[1]) xs.push(side * q[0]); }
      expect(xs.length).toBeGreaterThan(2);
      expect(Math.max(...xs) - Math.min(...xs)).toBeLessThan(0.005);
      // straight down from her nipple her crease is still followed by the rings inside
      const down = cr.ways.findIndex((w) => Math.abs(w - 180) < 1.3);
      expect(cr.weight[down]).toBeGreaterThan(0.95);
      console.log(`${p.part}: the loop turns at most ${most.toFixed(1)} deg but at its corners (${mostCorner.toFixed(1)}); its bottom ${((Math.max(...ys) - Math.min(...ys)) * 1000).toFixed(1)} mm from level; its inner side ${(Math.min(...xs) * 1000).toFixed(1)} to ${(Math.max(...xs) * 1000).toFixed(1)} mm from her middle`);
    }
    // one floor under both
    expect(Math.abs(floors[0] - floors[1])).toBeLessThan(0.0015);
  });

  it('lays the trunk\'s rows under both breasts level, one line across them', () => {
    // rings 18 (the blocks' bottom) to 14, from her right breast's outer side to her left's (columns 47 round to 9). MEASURED
    // 2026-12-20: how far apart the highest and the lowest of each: 2.9, 1.4, 1.3, 1.0 and 1.6 mm (before its flat bottom: 22.3,
    // 14.4, 9.6, 6.4 and 3.6: a W under her breasts)
    const ringAt = (P: Float64Array, r: number, c: number) => { for (let v = 0; v < plain.count; v++) if (plain.part[v] === OWN_PART.trunk && plain.ring[v] === r && plain.col[v] === c) return P[v * 3 + 1]; return NaN; };
    const cols = [...Array(19).keys()].map((k) => (47 + k) % 56);
    const spread = (r: number) => { const ys = cols.map((c) => ringAt(trunkPos, r, c)); return Math.max(...ys) - Math.min(...ys); };
    const spreads = [18, 17, 16, 15, 14].map(spread);
    console.log('rows under both breasts, highest to lowest (mm):', spreads.map((x) => (x * 1000).toFixed(1)).join(', '));
    expect(spreads[0]).toBeLessThan(0.006);
    for (const x of spreads.slice(1)) expect(x).toBeLessThan(0.004);
  });

  it('reads the trunk\'s rows straight through her navel and smooth over her breast (its place in the trunk\'s chart)', () => {
    // a point of a patch is read where it lies in the trunk's own grid over its block. MEASURED 2026-12-20: through her navel, its
    // points off the height their rows give them at most 1.33 mm (by their share of the way out, 4.40: a row kinked into her navel)
    for (const p of t.patches) {
      const ch = lays.get(p.part)!.chart;
      for (let i = 0; i < p.points.length; i++) { expect(Number.isFinite(ch[i * 2])).toBe(true); expect(Number.isFinite(ch[i * 2 + 1])).toBe(true); }
      if (p.kind !== 'navel') continue;
      // her navel's points against a plane of height fitted to their rows: none further from it than a millimetre and a half
      let n = 0, sx = 0, sy = 0, sxx = 0, sxy = 0;
      p.points.forEach((v, i) => { const x = ch[i * 2 + 1], y = pos[v * 3 + 1]; n++; sx += x; sy += y; sxx += x * x; sxy += x * y; });
      const b = (n * sxy - sx * sy) / (n * sxx - sx * sx), a0 = (sy - b * sx) / n;
      let worst = 0; p.points.forEach((v, i) => { worst = Math.max(worst, Math.abs(pos[v * 3 + 1] - (a0 + b * ch[i * 2 + 1]))); });
      // the same by its share of the way out (`patchChart`), for the record
      const old = patchChart(p, lays.get(p.part)!.rho);
      let n2 = 0, tx = 0, ty = 0, txx = 0, txy = 0; p.points.forEach((v, i) => { const x = old[i * 2 + 1], y = pos[v * 3 + 1]; n2++; tx += x; ty += y; txx += x * x; txy += x * y; });
      const b2 = (n2 * txy - tx * ty) / (n2 * txx - tx * tx), c2 = (ty - b2 * tx) / n2;
      let worst2 = 0; p.points.forEach((v, i) => { worst2 = Math.max(worst2, Math.abs(pos[v * 3 + 1] - (c2 + b2 * old[i * 2 + 1]))); });
      console.log(`navel: a ring of the trunk ${(b * 1000).toFixed(1)} mm of her height; her points off their rows' height at most ${(worst * 1000).toFixed(2)} mm (by their share of the way out ${(worst2 * 1000).toFixed(2)})`);
      expect(worst).toBeLessThan(0.0015);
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
