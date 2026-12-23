/**
 * A GARMENT ON OUR OWN SKIN, DRAWN BY ITS EDGES OVER THE SKIN'S GRID (Joshua, 2026-12-20: "how can we make a clothing builder
 * that I can do manually… saying like wear a bra or something it will know the chest area to cover and then different
 * styles will be within that area"; of the trunk test piece, "Yeah, looking good so far"). Our skin is a clean grid -- a
 * ring round her trunk every 1.6 to 2.2 cm, a column every 1.3 to 2.5 cm -- so a garment is said in the grid's own terms,
 * the same on every belly and in every pose (the grid is carried by her; nothing slides):
 *  - its TOP EDGE and its BOTTOM EDGE: each a smooth curve of a ring round her (`EdgeHandle`s: a way round her in degrees,
 *    0 her front's middle, 90 her left side, 180 her back's middle, and the ring there; drawn on her left and mirrored),
 *    through its handles without overshooting them (a monotone cubic), sharp at a `corner` handle (a V's point). Rings run
 *    level round her from her navel to her bust (MEASURED on her at 0%: within a centimetre from ring 5 to 22), along her
 *    legs' line under that (ring 0), and over her bust to the base of her neck above (ring 37);
 *  - ITS ARMHOLES: the opening round each arm hole past the hole itself -- `under` rings under it, `front` and `back` columns
 *    before and behind it, `over` rings over it -- or none, the cut at her armscye itself;
 *  - ITS SLEEVES and ITS LEGS: rings down each arm's and each thigh's stub (0: cut at the armscye, at the leg's line);
 *  - ITS CROTCH: covered where its bottom edge comes down to her legs' line at her front's and back's middle.
 * Each pixel is told by where it lies on the grid -- its column and ring read inside its own triangle -- so an edge is
 * the curve itself, never a row of triangles.
 *  - WHAT OF HER SHOWS THROUGH IT (Joshua, 2026-12-20: "still keep it link it to the clothing visible slider for manual
 *    adjustments but leave auto the default"): its `fabric`, a row of the room's own table (`detailMaterials.ts`: AUTO, the
 *    default), or its `detail` set by hand (0 to 1, each of her nipples, her navel, her vulva) -- the room's BREAST, NAVEL and
 *    VULVA DETAIL. Over her navel and nipples (`patches.ts`) the garment draws her shape `flat + keep (hers - flat)`.
 * Pure.
 */
import { FOOT_LEG, OWN_PART, type OwnTemplate } from './template';
import { autoKeep, autoVulva, detailMaterial } from '../detailMaterials';
import { OWN_PATCH } from './patches';
import { BAND_LIMB_PART } from './bands';

export interface EdgeHandle {
  /** the way round her: 0 her front's middle, 90 her left side, 180 her back's middle (her right is mirrored) */
  readonly deg: number;
  /** the ring there (0 her legs' line, 12 her waist, 37 the base of her neck; fractions between rings) */
  readonly ring: number;
  /** a sharp point here (a V), not a smooth turn */
  readonly corner?: boolean;
}

export interface Armhole {
  /** rings under the arm hole, columns before and behind it, rings over it */
  readonly under: number; readonly front: number; readonly back: number; readonly over: number;
}

export interface OwnGarment {
  readonly name: string;
  readonly top: readonly EdgeHandle[];
  readonly bottom: readonly EdgeHandle[];
  readonly armhole?: Armhole | null;
  /** rings down each arm stub (0 cut at the armscye) */
  readonly sleeve?: number;
  /** rings down each thigh stub (0 cut at her legs' line) */
  readonly leg?: number;
  /** its colour, linear 0..1 */
  readonly colour: readonly [number, number, number];
  /** what it is made of: a row of `DETAIL_MATERIALS` (absent: the athletic knit's) -- how much of her shows through, AUTO */
  readonly fabric?: string;
  /** how much of her shows through it, set by hand (0 none of her shape, 1 all of it): over AUTO where given */
  readonly detail?: { readonly nipple?: number; readonly navel?: number; readonly vulva?: number };
}

/** The fabric a garment is AUTO when it names none (the room's stretch knit). */
export const OWN_DEFAULT_FABRIC = 'athleticKnit';

/** How much of her shape shows through a garment: AUTO by its fabric's row, or as set by hand. */
export function garmentKeep(g: OwnGarment): { nipple: number; navel: number; vulva: number } {
  const m = detailMaterial(g.fabric ?? OWN_DEFAULT_FABRIC) ?? detailMaterial(OWN_DEFAULT_FABRIC)!, k = autoKeep(m);
  return { nipple: g.detail?.nipple ?? k.nipple, navel: g.detail?.navel ?? k.navel, vulva: g.detail?.vulva ?? autoVulva(m) };
}

/**
 * Each point's share of its shape under cloth while a garment is worn: under the garment, over her navel or a nipple, one
 * less what shows through (`garmentKeep`); elsewhere nothing. Read at each point's place in the trunk's chart. `lips`: the
 * points her outer lips move (`lips.ts`) -- her opening's and, past it, the gusset's and her legs' first rings -- each one
 * less what of her VULVA DETAIL shows through, where the garment covers it (read in its own part's chart).
 */
export function detailShares(g: OwnGarment, t: OwnTemplate & { readonly patches?: readonly { readonly part: number; readonly points: ArrayLike<number> }[]; readonly chart?: Float32Array; readonly opening?: { readonly points: ArrayLike<number> }; readonly gusset?: Float32Array }, lips?: ArrayLike<number>): Float32Array {
  const out = new Float32Array(t.count);
  if (!t.patches?.length || !t.chart) return out;
  const cover = garmentCover(g, t), keep = garmentKeep(g), colDeg = 360 / t.plan.columns;
  if (t.opening && t.gusset) for (let i = 0; i < t.opening.points.length; i++) {
    const v = t.opening.points[i];
    if (cover({ part: OWN_PART.crotch, around: t.gusset[v * 2], along: t.gusset[v * 2 + 1] })) out[v] = 1 - keep.vulva;
  }
  if (lips) for (let i = 0; i < lips.length; i++) {
    const v = lips[i], p = t.part[v];
    if (t.gusset && Number.isFinite(t.gusset[v * 2])) continue;
    const at = p === OWN_PART.trunk ? { part: OWN_PART.trunk, around: Number.isFinite(t.chart[v * 2]) ? ((t.chart[v * 2] * colDeg) % 360 + 360) % 360 : t.col[v] * colDeg, along: Number.isFinite(t.chart[v * 2 + 1]) ? t.chart[v * 2 + 1] : t.ring[v] }
      : p === OWN_PART.crotch || p === OWN_PART.legL || p === OWN_PART.legR ? { part: p, around: t.col[v], along: t.ring[v] } : null;
    if (at && cover(at)) out[v] = 1 - keep.vulva;
  }
  for (const p of t.patches) {
    const k = p.part === OWN_PATCH.navel ? keep.navel : keep.nipple;
    for (let i = 0; i < p.points.length; i++) {
      const v = p.points[i];
      if (cover({ part: OWN_PART.trunk, around: ((t.chart[v * 2] * colDeg) % 360 + 360) % 360, along: t.chart[v * 2 + 1] })) out[v] = 1 - k;
    }
  }
  return out;
}

type Knot = { x: number; y: number; corner: boolean };

/**
 * A periodic curve (period 360) through knots, monotone between them (Fritsch-Carlson: it never overshoots a knot, so a
 * strap held at the base of her neck stays there), its slope taken from each side alone at a corner.
 */
export function periodicMonotone(knots: readonly Knot[]): (deg: number) => number {
  const K = [...knots].sort((a, b) => a.x - b.x), n = K.length;
  if (n === 0) return () => 0;
  if (n === 1) return () => K[0].y;
  const gap = (i: number) => (i === n - 1 ? K[0].x + 360 - K[i].x : K[i + 1].x - K[i].x) || 1e-9;
  const secant = (i: number) => ((i === n - 1 ? K[0].y : K[i + 1].y) - K[i].y) / gap(i);
  // each knot's slopes coming in and going out
  const inS = new Float64Array(n), outS = new Float64Array(n);
  for (let i = 0; i < n; i++) {
    const before = secant((i - 1 + n) % n), after = secant(i);
    if (K[i].corner) { inS[i] = before; outS[i] = after; continue; }
    let m = before * after <= 0 ? 0 : (before + after) / 2;
    // Fritsch-Carlson: no more than three times either secant
    if (m !== 0) { const lim = 3 * Math.min(Math.abs(before), Math.abs(after)); if (Math.abs(m) > lim) m = Math.sign(m) * lim; }
    inS[i] = m; outS[i] = m;
  }
  return (deg: number) => {
    const d = ((deg % 360) + 360) % 360;
    let i = n - 1; for (let k = 0; k < n; k++) if (K[k].x <= d) i = k;
    const j = (i + 1) % n, h = gap(i), t = ((((d - K[i].x) % 360) + 360) % 360) / h, t2 = t * t, t3 = t2 * t;
    return (2 * t3 - 3 * t2 + 1) * K[i].y + (t3 - 2 * t2 + t) * h * outS[i] + (-2 * t3 + 3 * t2) * K[j].y + (t3 - t2) * h * inS[j];
  };
}

/** An edge drawn on her left (0..180 degrees), mirrored onto her right. */
export function edgeCurve(handles: readonly EdgeHandle[]): (deg: number) => number {
  const knots: Knot[] = [];
  for (const h of handles) {
    const d = Math.min(180, Math.max(0, h.deg));
    knots.push({ x: d, y: h.ring, corner: !!h.corner });
    if (d > 1e-6 && d < 180 - 1e-6) knots.push({ x: 360 - d, y: h.ring, corner: !!h.corner });
  }
  return periodicMonotone(knots);
}

/** Where a pixel is on the grid: its part, and its place in that part's own chart. */
export interface GridPlace {
  readonly part: number;
  /** trunk: degrees round her; a stub: its loop's index (fractional); the gusset: its column across */
  readonly around: number;
  /** trunk: its ring; a stub: rings down the limb from its loop; the gusset: its row from her front */
  readonly along: number;
}

/** A garment made ready to be asked of each pixel: 1 covered, 0 not. */
export function garmentCover(g: OwnGarment, t: OwnTemplate): (p: GridPlace) => boolean {
  const top = edgeCurve(g.top), bottom = edgeCurve(g.bottom), N = t.plan.columns, colDeg = 360 / N;
  const [ra0, ra1] = t.plan.armRows, hx = t.plan.armColumns / 2, hy = (ra1 - ra0) / 2, cy = (ra0 + ra1) / 2;
  const crotch = bottom(0) <= 0.5 && bottom(180) <= 0.5;
  const sleeve = g.sleeve ?? 0, leg = g.leg ?? 0, A = g.armhole;
  const inOpening = (deg: number, ring: number): boolean => {
    if (!A) return false;
    for (const side of [90, 270]) {
      let dc = (deg - side) / colDeg; // columns from the hole's middle; her front is toward 0 (and 360)
      if (Math.abs(dc) > N / 4) continue;
      const toFront = side === 90 ? dc < 0 : dc > 0;
      dc = Math.abs(dc);
      const dy = ring - cy, ax = hx + (toFront ? A.front : A.back), ay = hy + (dy < 0 ? A.under : A.over);
      if (ax <= 0 || ay <= 0) continue;
      if ((dc / ax) ** 4 + (Math.abs(dy) / ay) ** 4 <= 1) return true;
    }
    return false;
  };
  const trunkAt = (deg: number, ring: number) => ring >= bottom(deg) && ring <= top(deg) && !inOpening(deg, ring);
  // each limb's loop: each point's place on her trunk (its column's way round and its ring) or in the gusset (null)
  const loopPlaces: Record<number, ([number, number] | null)[]> = {};
  for (const [part, loop] of [[OWN_PART.armL, t.loops.armL], [OWN_PART.armR, t.loops.armR], [OWN_PART.legL, t.loops.legL], [OWN_PART.legR, t.loops.legR]] as const)
    loopPlaces[part] = Array.from(loop, (v) => (t.part[v] === OWN_PART.trunk ? [t.col[v] * colDeg, t.ring[v]] as [number, number] : null));
  /** a stub's place at its loop (along 0; an island's line of her crease, `bands.ts`): as her trunk is covered at its loop there */
  const atLoop = (part: number, around: number): boolean => {
    const P = loopPlaces[part], K = P.length, k0 = ((Math.floor(around) % K) + K) % K, k1 = (k0 + 1) % K, f = around - Math.floor(around);
    const a = P[k0], b = P[k1];
    if (!a || !b) { const near = f < 0.5 ? a : b; return near ? trunkAt(near[0], near[1]) : crotch; }
    let db = b[0] - a[0]; if (db > 180) db -= 360; if (db < -180) db += 360;
    return trunkAt((((a[0] + f * db) % 360) + 360) % 360, a[1] + f * (b[1] - a[1]));
  };
  return (p: GridPlace) => {
    switch (p.part) {
      case OWN_PART.trunk: return trunkAt(p.around, p.along);
      case OWN_PART.crotch: return crotch;
      case OWN_PART.armL: case OWN_PART.armR: return p.along <= 0 ? atLoop(p.part, p.around) : sleeve > 0 && p.along <= sleeve;
      case OWN_PART.legL: case OWN_PART.legR: return p.along <= 0 ? atLoop(p.part, p.around) : crotch && leg > 0 && p.along <= leg;
      default: return false;
    }
  };
}

/**
 * Each triangle's chart and its corners' places in it, so a pixel's place is read inside its own triangle. A point on a
 * loop is in two charts (the trunk's and its stub's, or the trunk's and the gusset's): a triangle takes the chart all
 * three of its corners share, a stub's or the gusset's before the trunk's; across the trunk's seam at her back's middle,
 * and a stub's where its loop closes, its corners are read on one side of it.
 */
export function gridPlaces(t: OwnTemplate, tris: ArrayLike<number>): { part: Uint8Array; around: Float32Array; along: Float32Array } {
  const N = t.plan.columns, M = t.plan.bridgeRows, colDeg = 360 / N, band = (t as { band?: Float32Array }).band;
  // each point's places by chart
  const charts: Map<number, [number, number]>[] = [];
  for (let v = 0; v < t.count; v++) {
    const m = new Map<number, [number, number]>();
    const p = t.part[v], chart = (t as { chart?: Float32Array }).chart, gusset = (t as { gusset?: Float32Array }).gusset;
    const inChart = chart && Number.isFinite(chart[v * 2]);
    // a trunk's point beside an island is read where it lay before the islands moved its loop (`bands.ts` `naturalChart`)
    if (p === OWN_PART.trunk) m.set(OWN_PART.trunk, inChart ? [chart[v * 2] * colDeg, chart[v * 2 + 1]] : [t.col[v] * colDeg, t.ring[v]]);
    // an island of rings at a limb's crease (`bands.ts`): its limb's side read in its limb's chart, 0 at her crease, 1 at
    // the stub's first ring (each place by its length across: `band` u, a, ac); her trunk's side in the trunk's chart, where
    // it lay before the islands; her crease's line in both
    else if (BAND_LIMB_PART[p] && band && Number.isFinite(band[v * 3])) {
      m.set(BAND_LIMB_PART[p], [band[v * 3], (band[v * 3 + 1] - band[v * 3 + 2]) / (1 - band[v * 3 + 2])]);
      if (inChart) m.set(OWN_PART.trunk, [chart[v * 2] * colDeg, chart[v * 2 + 1]]);
    }
    // a patch set into the trunk (her navel, a nipple: `patches.ts`) is read in the trunk's chart, where its point lies in it
    else if (inChart) m.set(OWN_PART.trunk, [chart[v * 2] * colDeg, chart[v * 2 + 1]]);
    // her opening, set into the gusset (`patches.ts` `insertOpening`): read in the gusset's chart
    else if (gusset && Number.isFinite(gusset[v * 2])) m.set(OWN_PART.crotch, [gusset[v * 2], gusset[v * 2 + 1]]);
    // a foot (`template.ts` `FOOT_LEG`): in its leg's chart, its rings on from the leg's last (a sock is a leg's rings to its end)
    else if (FOOT_LEG[p]) m.set(FOOT_LEG[p], [t.col[v], t.plan.legRings + t.ring[v]]);
    else m.set(p, [t.col[v], t.ring[v]]);
    charts.push(m);
  }
  // a loop's point: ring 0 of its stub's chart, or (moved onto her trunk where it follows her crease) as far from her crease
  const onLoop = (loop: ArrayLike<number>, part: number) => { for (let k = 0; k < loop.length; k++) charts[loop[k]].set(part, [k, 0]); };
  onLoop(t.loops.armL, OWN_PART.armL); onLoop(t.loops.armR, OWN_PART.armR); onLoop(t.loops.legL, OWN_PART.legL); onLoop(t.loops.legR, OWN_PART.legR);
  for (let i = 0; i < t.loops.front.length; i++) charts[t.loops.front[i]].set(OWN_PART.crotch, [i, 0]);
  for (let i = 0; i < t.loops.back.length; i++) charts[t.loops.back[i]].set(OWN_PART.crotch, [i, M]);
  const loopLength: Record<number, number> = { [OWN_PART.armL]: t.loops.armL.length, [OWN_PART.armR]: t.loops.armR.length, [OWN_PART.legL]: t.loops.legL.length, [OWN_PART.legR]: t.loops.legR.length };
  // HER BODY CUT FINER (`bodyFine.ts`): each fine point in every chart all four of its coarse corners are in, at its place in its
  // quad (its corners' places mixed; round her trunk, and round a limb's loop, each taken to the side of the first's nearest it).
  // Read by its nearest corner's labels, a garment's edge stepped half a coarse quad at a time.
  const fine = (t as { fine?: { coarseCount: number; a: Int32Array; b: Int32Array; c: Int32Array; d: Int32Array; u: Float32Array; v: Float32Array } }).fine;
  if (fine) for (let i = 0; i < fine.a.length; i++) {
    const C = [fine.a[i], fine.b[i], fine.c[i], fine.d[i]], u = fine.u[i], w = fine.v[i], wt = [(1 - u) * (1 - w), u * (1 - w), u * w, (1 - u) * w], m = new Map<number, [number, number]>();
    for (const [key, first] of charts[C[0]]) {
      if (!C.every((v) => charts[v].has(key))) continue;
      const P = key === OWN_PART.trunk ? 360 : loopLength[key] ?? 0;
      let x = 0, y = 0;
      C.forEach((v, k) => { let a = charts[v].get(key)![0]; if (P > 0) { while (a - first[0] > P / 2) a -= P; while (first[0] - a > P / 2) a += P; } x += wt[k] * a; y += wt[k] * charts[v].get(key)![1]; });
      m.set(key, [P > 0 ? ((x % P) + P) % P : x, y]);
    }
    if (m.size) charts[fine.coarseCount + i] = m;
  }
  const nt = tris.length / 3, part = new Uint8Array(nt), around = new Float32Array(nt * 3), along = new Float32Array(nt * 3);
  const LIMBS = [OWN_PART.armL, OWN_PART.armR, OWN_PART.legL, OWN_PART.legR], prefer = [...LIMBS, OWN_PART.crotch, OWN_PART.trunk];
  for (let f = 0; f < nt; f++) {
    const c = [tris[f * 3], tris[f * 3 + 1], tris[f * 3 + 2]];
    // in the trunk's chart where all three are on her trunk's side of every crease (an island's points there are in both);
    // else a stub's, the gusset's, the trunk's (a triangle across an island's line, round its caps: its limb's)
    const trunkSide = c.every((v) => charts[v].has(OWN_PART.trunk) && LIMBS.every((lp) => !((charts[v].get(lp)?.[1] ?? 0) > 1e-6)));
    const chart = trunkSide ? OWN_PART.trunk : prefer.find((p) => c.every((v) => charts[v].has(p))) ?? OWN_PART.trunk;
    part[f] = chart;
    const at = c.map((v) => charts[v].get(chart) ?? [0, 0]);
    // read across a wrap on the side of the first corner
    const period = chart === OWN_PART.trunk ? 360 : loopLength[chart] ?? 0;
    for (let k = 0; k < 3; k++) {
      let a = at[k][0];
      if (period) { while (a - at[0][0] > period / 2) a -= period; while (at[0][0] - a > period / 2) a += period; }
      around[f * 3 + k] = a; along[f * 3 + k] = at[k][1];
    }
  }
  return { part, around, along };
}

/**
 * GAME TUNING (2026-12-20, set by eye on her at 0%: her navel at ring 7 in front, her waist at 12, under her bust 19 to 20,
 * the base of her neck 37). The first garments said this way, for the builder to start from. Each breast ends on its own
 * outline (`patches.ts` `patchOutline`), flat under it on one floor under both, and the trunk's rings 18 to 14 under them
 * are level (MEASURED within 2.9 mm). For an hour before that flat bottom they followed her crease, a W under her breasts,
 * and the crop tee's hem was put at 15 (at 18 it ran in a scallop under each breast): it is left there.
 */
export const OWN_GARMENTS: readonly OwnGarment[] = Object.freeze([
  {
    name: 'crop tee', fabric: 'fineJersey', colour: [0.55, 0.06, 0.08],
    top: [{ deg: 0, ring: 34.6 }, { deg: 35, ring: 36.4 }, { deg: 70, ring: 37 }, { deg: 180, ring: 36.4 }],
    bottom: [{ deg: 0, ring: 15 }, { deg: 180, ring: 15 }], sleeve: 3,
  },
  {
    name: 'tank top', fabric: 'fineJersey', colour: [0.05, 0.18, 0.45],
    top: [{ deg: 0, ring: 29.5 }, { deg: 30, ring: 33 }, { deg: 48, ring: 37 }, { deg: 120, ring: 37 }, { deg: 150, ring: 34 }, { deg: 180, ring: 32 }],
    bottom: [{ deg: 0, ring: 3 }, { deg: 90, ring: 4 }, { deg: 180, ring: 4 }],
    armhole: { under: 3.5, front: 1.5, back: 1.5, over: 0 },
  },
  {
    name: 'sports bra', fabric: 'sportsBra', colour: [0.08, 0.08, 0.09],
    top: [{ deg: 0, ring: 29.5 }, { deg: 22, ring: 30.5 }, { deg: 42, ring: 34 }, { deg: 54, ring: 37 }, { deg: 76, ring: 37 }, { deg: 112, ring: 33 }, { deg: 180, ring: 27 }],
    bottom: [{ deg: 0, ring: 19.2 }, { deg: 180, ring: 19.6 }],
    armhole: { under: 1.5, front: 2, back: 2.5, over: 0 },
  },
  {
    name: 'bandeau', fabric: 'athleticKnit', colour: [0.75, 0.42, 0.55],
    top: [{ deg: 0, ring: 26.2 }, { deg: 40, ring: 26 }, { deg: 70, ring: 23.4 }, { deg: 180, ring: 23.4 }],
    bottom: [{ deg: 0, ring: 20.2 }, { deg: 180, ring: 20.2 }],
  },
  {
    name: 'briefs', fabric: 'athleticKnit', colour: [0.85, 0.85, 0.88],
    top: [{ deg: 0, ring: 5 }, { deg: 90, ring: 6 }, { deg: 180, ring: 7 }],
    bottom: [{ deg: 0, ring: 0 }, { deg: 180, ring: 0 }],
  },
  {
    name: 'high-cut bottom', fabric: 'swimsuit', colour: [0.6, 0.05, 0.05],
    top: [{ deg: 0, ring: 4.5 }, { deg: 90, ring: 6 }, { deg: 180, ring: 6.5 }],
    bottom: [{ deg: 0, ring: 0 }, { deg: 22, ring: 0 }, { deg: 90, ring: 4 }, { deg: 150, ring: 0 }, { deg: 180, ring: 0 }],
  },
  {
    name: 'bike shorts', fabric: 'athleticKnit', colour: [0.12, 0.12, 0.14],
    top: [{ deg: 0, ring: 9 }, { deg: 90, ring: 10 }, { deg: 180, ring: 11 }],
    bottom: [{ deg: 0, ring: 0 }, { deg: 180, ring: 0 }], leg: 9,
  },
  {
    name: 'swimsuit', fabric: 'swimsuit', colour: [0.0, 0.32, 0.35],
    top: [{ deg: 0, ring: 28.5, corner: true }, { deg: 28, ring: 32 }, { deg: 46, ring: 37 }, { deg: 72, ring: 37 }, { deg: 110, ring: 31 }, { deg: 180, ring: 22 }],
    bottom: [{ deg: 0, ring: 0 }, { deg: 22, ring: 0 }, { deg: 90, ring: 4 }, { deg: 150, ring: 0 }, { deg: 180, ring: 0 }],
    armhole: { under: 2.5, front: 2, back: 2, over: 0 },
  },
] satisfies OwnGarment[]);
