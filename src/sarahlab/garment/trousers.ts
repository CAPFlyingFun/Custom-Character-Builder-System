/**
 * JOGGERS, DRAFTED FROM HER LEGS (Joshua, 2026-12-16, of more clothes both bodies share: "cargo type pants, blue jeans (skin
 * tight/loose), jackets/coat"; of his own: "Sweatpants / joggers"; and the order: "fix the back and tank, then start the
 * rest"). The first of the loose trousers: CLOTH, made as the tee is (types.ts: measure -> pattern -> mesh -> sew -> place
 * -> run), so jeans, cargo pants and board shorts are the same pattern with other numbers.
 *
 * STAGE 1 (this file): her legs measured, and the pattern drafted from them.
 *
 * - HER LEGS (`measureLegs`): her CROTCH -- the highest level under her pelvis where nothing of her crosses her middle --
 *   and down each leg to her ankle, level by level, the girth of that leg alone (the convex outline of its slice, her
 *   arms' skin left out: they hang beside her thighs at rest) and its middle. Above her crotch her trunk is her dress form
 *   (`measure.form`), both legs and her pelvis in one outline.
 * - FOUR PIECES, A FRONT AND A BACK FOR EACH LEG, from her waistband to her ankle. Each piece at a height is its share of
 *   what the garment goes round there: above her crotch her trunk's girth and `ease.seat`, a front piece `front.seat` of a
 *   half of it; below, her leg's girth and that height's ease (`ease`: thigh, knee, calf; the CUFF at her ankle), a front
 *   piece `front.leg` of it. A pattern maker's CREASE LINE: below the crotch each piece is even about one upright line, and
 *   the CROTCH EXTENSION is what the leg is wider than the seat at the crotch, past the centre line -- toward the other leg
 *   -- so it goes under her between her legs. The rise curves into it; the back's rise is raised at its waist
 *   (`backRaise`) and its crotch is lower (`crotchDrop`, the seat's room to sit).
 * - SEWN with an outseam and an inseam down each leg, the front rise and the back rise: one sheet with THREE OPENINGS, her
 *   waist and her two ankles (a sphere less three holes: V - E + F = -1).
 *
 * The planes, as the tee's: a front piece x = her x, y = her height; a back piece x = -her x. Each piece's outline is
 * counter-clockwise from its outside: hem, side (the outseam), waist, rise, inseam. Plain TypeScript; metres. GAME TUNING
 * are the eases, shares and lengths in `JOGGERS`; MEASURED are her heights and girths.
 */
import { convexHull2D, hullAt, perimeter, sliceTriangles } from './measure';
import { bezier, densify, line, mirrorReverse, polyLength, smooth } from './curves';
import { edgeKey, planSeams, sew, validate } from './sew';
import { meshPiece } from './mesh';
import type { BodyInput, BodyMeasure, GarmentReport, Pattern, PatternEdge, PatternPiece, PieceMesh, Seam, SewnGarment, Vec2 } from './types';

/** One level of a leg: its height, its girth (metres round), and its middle (x, z). */
export interface LegLevel { readonly y: number; readonly girth: number; readonly x: number; readonly z: number }
export interface LegMeasure {
  /** Her middle (x) where her legs part, and the height they part at. */
  readonly midX: number;
  readonly crotchY: number;
  /** Each leg top to bottom, her +x leg's then her -x leg's: from her crotch to her ankle joint, `LEG_STEP` apart. */
  readonly legs: readonly [readonly LegLevel[], readonly LegLevel[]];
  readonly ankleY: number;
  readonly kneeY: number;
}

/** Levels down a leg are this far apart (metres); the crotch is found to this. */
export const LEG_STEP = 0.02;
const CROTCH_SCAN = 0.002;

/**
 * GAME TUNING: what joggers are cut with.
 * - `waist`: where its waistband sits, 0 her high hip .. 1 her waist (`BodyMeasure.highHip`, `.waist`).
 * - `ease` (metres round, more than her): over her seat, at the top of her thigh, at her knee, her calf, and the cuff at
 *   her ankle; between them, straight.
 * - `front`: a front piece's share of the girth -- of her trunk above her crotch, of her leg below it.
 * - `backRaise`: the back's waist this much higher at the middle of her back; `crotchDrop`: both crotch points this far
 *   under her crotch (a back's a little more: `backDrop`).
 * - `spacing`: the cloth's points this far apart (the tee's are 1 to 1.2 cm).
 */
export const JOGGERS = Object.freeze({
  waist: 0.45,
  ease: Object.freeze({ seat: 0.12, thigh: 0.1, knee: 0.1, calf: 0.08, cuff: 0.06 }),
  front: Object.freeze({ seat: 0.46, leg: 0.48 }),
  backRaise: 0.03, crotchDrop: 0.02, backDrop: 0.01,
  spacing: 0.016,
});
export type JoggerParams = typeof JOGGERS;

/** The level plane at y through her non-arm triangles: its segments' ends, (x, z) pairs. */
function cutAt(body: BodyInput, keep: Uint8Array, y: number): Float64Array { return sliceTriangles(body.positions, body.triangles, keep, y); }

/** Her legs, measured (see the file's header). */
export function measureLegs(body: BodyInput): LegMeasure {
  const J = body.joints, P = body.positions, T = body.triangles, nT = T.length / 3;
  const midX = J.pelvis[0], pelvisY = J.pelvis[1], ankleY = (J.ankle[0][1] + J.ankle[1][1]) / 2, kneeY = (J.knee[0][1] + J.knee[1][1]) / 2;
  // her non-arm triangles under her pelvis and over her ankles (her arms hang beside her thighs at rest)
  const keep = new Uint8Array(nT);
  for (let t = 0; t < nT; t++) {
    const a = T[3 * t], b = T[3 * t + 1], c = T[3 * t + 2];
    const arm = (body.arm[a] >= 0.5 ? 1 : 0) + (body.arm[b] >= 0.5 ? 1 : 0) + (body.arm[c] >= 0.5 ? 1 : 0);
    const lo = Math.min(P[3 * a + 1], P[3 * b + 1], P[3 * c + 1]), hi = Math.max(P[3 * a + 1], P[3 * b + 1], P[3 * c + 1]);
    keep[t] = arm <= 1 && hi > ankleY - 0.02 && lo < pelvisY + 0.02 ? 1 : 0;
  }
  // her crotch: going down from her pelvis, the first level where no segment crosses her middle
  let crotchY = pelvisY - 0.02;
  for (let y = pelvisY; y > kneeY; y -= CROTCH_SCAN) {
    const s = cutAt(body, keep, y);
    let crosses = false;
    for (let k = 0; k < s.length && !crosses; k += 4) if ((s[k] - midX) * (s[k + 2] - midX) <= 0) crosses = true;
    if (!crosses && s.length) { crotchY = y; break; }
  }
  const legs: [LegLevel[], LegLevel[]] = [[], []];
  for (let y = crotchY - 0.005; y >= ankleY; y -= LEG_STEP) {
    const s = cutAt(body, keep, y);
    for (const [k, sign] of [[0, 1], [1, -1]] as const) {
      const pts: number[] = [];
      for (let i = 0; i < s.length; i += 2) if ((s[i] - midX) * sign > 0) pts.push(s[i], s[i + 1]);
      if (pts.length < 6) continue;
      const hull = convexHull2D(pts);
      let cx = 0, cz = 0;
      for (let i = 0; i < hull.length; i += 2) { cx += hull[i]; cz += hull[i + 1]; }
      legs[k].push({ y, girth: perimeter(hull), x: cx / (hull.length / 2), z: cz / (hull.length / 2) });
    }
  }
  return { midX, crotchY, legs, ankleY, kneeY };
}

/** Her trunk's girth at a height, round her dress form (both legs and her pelvis in one outline). */
function trunkGirth(measure: BodyMeasure, y: number): number { return perimeter(hullAt(measure.form, y)); }

/**
 * What a loose leg goes round at a height: the two legs' mean girth there, or the most of it anywhere under it (a jogger's
 * leg tapers from her thigh to its cuff and never comes in over her calf or her knee: followed girth for girth, its seams
 * waved in and out down her leg), linear between levels and held at the ends.
 */
function legGirth(legs: LegMeasure, y: number): number {
  const at = (L: readonly LegLevel[]) => {
    if (!L.length) return 0;
    // (levels run top to bottom: each the most of its own and every one under it)
    const env = L.map((l) => l.girth);
    for (let i = env.length - 2; i >= 0; i--) env[i] = Math.max(env[i], env[i + 1]);
    if (y >= L[0].y) return env[0];
    for (let i = 1; i < L.length; i++) if (L[i].y <= y) { const u = (L[i - 1].y - y) / (L[i - 1].y - L[i].y); return env[i - 1] + (env[i] - env[i - 1]) * u; }
    return env[env.length - 1];
  };
  return (at(legs.legs[0]) + at(legs.legs[1])) / 2;
}

/** The ease round her leg at a height: the thigh's at her crotch, the knee's at her knee, the calf's half way on, the cuff's at her ankle. */
function legEase(legs: LegMeasure, y: number, p: JoggerParams): number {
  const { crotchY, kneeY, ankleY } = legs, calfY = (kneeY + ankleY) / 2;
  const lerp = (a: number, b: number, u: number) => a + (b - a) * Math.min(1, Math.max(0, u));
  if (y >= kneeY) return lerp(p.ease.knee, p.ease.thigh, (y - kneeY) / (crotchY - kneeY));
  if (y >= calfY) return lerp(p.ease.calf, p.ease.knee, (y - calfY) / (kneeY - calfY));
  return lerp(p.ease.cuff, p.ease.calf, (y - ankleY) / (calfY - ankleY));
}

export interface JoggerDraft {
  readonly pattern: Pattern;
  readonly legs: LegMeasure;
  /** Where its waistband sits (her height), its crotch points' heights, and its hem's. */
  readonly waistY: number; readonly crotchY: number; readonly hemY: number;
  /** Each front and back piece's half-girths as drafted at a few heights, for the tests and the report. */
  readonly widths: { readonly y: number; readonly front: number; readonly back: number }[];
  /** The rises' lengths as cut (the front's and the back's edge, waist to crotch point). */
  readonly rise: { readonly front: number; readonly back: number };
}

const edge = (name: string, points: readonly Vec2[], spacing: number): PatternEdge => ({ name, points, spacing });

/**
 * One piece as drafted with its side at +x (a front of her +x leg): its outline counter-clockwise -- hem (inner end to
 * outer), side up, waist in to the centre, rise down and out to the crotch point, inseam down to the hem.
 */
function legPiece(id: string, side: 'front' | 'back', legs: LegMeasure, measure: BodyMeasure, waistY: number, p: JoggerParams): { piece: PatternPiece; widths: { y: number; w: number }[]; rise: number } {
  const share = side === 'front' ? p.front : { seat: 1 - p.front.seat, leg: 1 - p.front.leg };
  const crotchY = legs.crotchY - p.crotchDrop - (side === 'back' ? p.backDrop : 0), hemY = legs.ankleY;
  // (a back's waist rises from its side seam, where it meets the front's, to `backRaise` over it at the middle of her back)
  const top = waistY + (side === 'back' ? p.backRaise : 0);
  // above the crotch: the piece's width from the centre line out to its side seam
  const seatW = (y: number) => ((trunkGirth(measure, Math.min(y, waistY)) + p.ease.seat) / 2) * share.seat;
  // below: the leg's width, even about the crease line
  const legW = (y: number) => (legGirth(legs, y) + legEase(legs, y, p)) * share.leg;
  const wSeatC = seatW(legs.crotchY), wLegC = legW(legs.crotchY - 0.005);
  const ext = Math.max(0.03, wLegC - wSeatC), crease = (wSeatC - ext) / 2;
  const step = 0.01, outer: Vec2[] = [], inner: Vec2[] = [], widths: { y: number; w: number }[] = [];
  // the side seam: from the hem up to the crotch even about the crease, then the seat's side up to the waist
  for (let y = hemY; y < crotchY; y += step) { const w = legW(y); outer.push([crease + w / 2, y]); inner.push([crease - w / 2, y]); widths.push({ y, w }); }
  // (between the crotch point's height and her crotch the leg's width runs on into the seat's: one smooth side seam)
  for (let y = crotchY; y < waistY; y += step) { const w = y < legs.crotchY ? Math.max(seatW(y), crease + legW(y) / 2) : seatW(y); outer.push([w, y]); widths.push({ y, w: w + ext }); }
  outer.push([seatW(waistY), waistY]);
  const sideEdge = densify(smooth(outer, 6));
  // the waist: from its side seam in to the centre (a back's rising to `backRaise` there)
  const waist = line(sideEdge[sideEdge.length - 1], [0, top]);
  // the rise: down the centre line to over the crotch, then out under her to the crotch point
  const crotchPt: Vec2 = [crease - legW(crotchY) / 2, crotchY];
  const turn = Math.min(top - crotchY - 0.02, (side === 'back' ? 0.09 : 0.07));
  const rise = [...line([0, top], [0, crotchY + turn]), ...bezier([0, crotchY + turn], [0, crotchY + turn * 0.35], [crotchPt[0] * 0.45, crotchY], crotchPt).slice(1)];
  // the inseam: from the crotch point down to the hem's inner end, even about the crease
  const innerEdge = densify(smooth([crotchPt, ...inner.filter((q) => q[1] < crotchY - 0.03).reverse()], 6));
  const hemEdge = line(innerEdge[innerEdge.length - 1], sideEdge[0]);
  const sp = p.spacing;
  const piece: PatternPiece = {
    id, role: 'torso', side: 0, symmetric: false, spacing: sp,
    edges: [edge('hem', hemEdge, sp * 0.8), edge('side', sideEdge, sp), edge('waist', waist, sp * 0.8), edge('rise', rise, sp * 0.7), edge('inseam', innerEdge, sp)],
  };
  return { piece, widths, rise: polyLength(rise) };
}

/** The same piece mirrored (x -> -x) and its outline walked the other way round, so it stays counter-clockwise. */
function mirrored(piece: PatternPiece, id: string): PatternPiece {
  return { ...piece, id, edges: [...piece.edges].reverse().map((e) => edge(e.name, mirrorReverse(e.points), e.spacing)) };
}

/** The joggers' pattern on her (`JOGGERS`). */
export function draftJoggers(measure: BodyMeasure, legs: LegMeasure, params: JoggerParams = JOGGERS): JoggerDraft {
  const p = params, waistY = measure.highHip.y + (measure.waist.y - measure.highHip.y) * p.waist;
  const f = legPiece('frontP', 'front', legs, measure, waistY, p), b = legPiece('backP', 'back', legs, measure, waistY, p);
  // a front of her +x leg is drafted with its side at +x (x = her x); her -x leg's front, mirrored. A back is drafted the
  // same, and as its plane is x = -her x, her +x leg's back is the mirrored one.
  const pieces = [f.piece, mirrored(f.piece, 'frontM'), mirrored(b.piece, 'backP'), { ...b.piece, id: 'backM' }];
  const s = (name: string, a: string, ea: string, bb: string, eb: string): Seam => ({ name, a: { piece: a, edge: ea }, b: { piece: bb, edge: eb } });
  const seams: Seam[] = [
    s('outseamP', 'frontP', 'side', 'backP', 'side'), s('outseamM', 'backM', 'side', 'frontM', 'side'),
    s('inseamP', 'frontP', 'inseam', 'backP', 'inseam'), s('inseamM', 'backM', 'inseam', 'frontM', 'inseam'),
    s('frontRise', 'frontP', 'rise', 'frontM', 'rise'), s('backRise', 'backM', 'rise', 'backP', 'rise'),
  ];
  const widths = f.widths.filter((_, i) => i % 10 === 0).map((q) => ({ y: q.y, front: q.w, back: b.widths.find((r) => Math.abs(r.y - q.y) < 0.006)?.w ?? 0 }));
  return { pattern: { pieces, seams }, legs, waistY, crotchY: legs.crotchY - p.crotchDrop, hemY: legs.ankleY, widths, rise: { front: f.rise, back: b.rise } };
}

/** The pattern meshed and sewn, and what `validate` says of it. */
export function sewJoggers(draft: JoggerDraft): { meshes: Map<string, PieceMesh>; sewn: SewnGarment; report: GarmentReport } {
  const counts = planSeams(draft.pattern), meshes = new Map<string, PieceMesh>();
  for (const piece of draft.pattern.pieces) {
    const c = new Map<string, number>();
    for (const e of piece.edges) c.set(e.name, counts.get(edgeKey(piece.id, e.name))!);
    meshes.set(piece.id, meshPiece(piece, c));
  }
  const sewn = sew(draft.pattern, meshes);
  return { meshes, sewn, report: validate(sewn, draft.pattern, meshes) };
}
