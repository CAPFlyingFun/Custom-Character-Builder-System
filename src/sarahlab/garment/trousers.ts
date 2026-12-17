/**
 * JOGGERS, DRAFTED FROM HER LEGS (Joshua, 2026-12-16, of more clothes both bodies share: "cargo type pants, blue jeans (skin
 * tight/loose), jackets/coat"; of his own: "Sweatpants / joggers"; and the order: "fix the back and tank, then start the
 * rest"). The first of the loose trousers: CLOTH, made as the tee is (types.ts: measure -> pattern -> mesh -> sew -> place
 * -> run), so jeans, cargo pants and board shorts are the same pattern with other numbers.
 *
 * STAGE 1: her legs measured, and the pattern drafted from them. STAGE 2: laid round her and bound to her skin
 * (`placeJoggers`, `tailorJoggers`), worn by the room as cloth (`roomTrousers.ts`).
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
import { convexHull2D, hullAt, measureBody, perimeter, sliceTriangles } from './measure';
import { aroundHer, sideArc, type Placed } from './place';
import { BIND_TRUNK, bindParticles, type GarmentBinding } from './bind';
import { bezier, densify, line, mirrorReverse, polyLength, smooth } from './curves';
import { edgeKey, planSeams, sew, validate } from './sew';
import { meshPiece } from './mesh';
import type { BodyInput, BodyMeasure, GarmentReport, Pattern, PatternEdge, PatternPiece, PieceMesh, Seam, SewnGarment, Vec2 } from './types';

/** One level of a leg: its height, its girth (metres round), its middle (x, z), and its convex outline ((x, z) pairs, counter-clockwise). */
export interface LegLevel { readonly y: number; readonly girth: number; readonly x: number; readonly z: number; readonly hull: Float64Array }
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
 * - `ease` (metres round, more than her): at its waistband (the elastic gathers it), over her seat (from her hip's widest
 *   down), at the top of her thigh, at her knee, her calf, and the cuff; between them, straight. Her seat's 5 cm (8 cm
 *   and the waist's 5 stood out in a soft lump at each hip under the waistband, from her front and her back: MEASURED in
 *   the room, the cloth 2.5 cm off her side there, 1.5 now -- pictured).
 * - `hemUp`: its hem this far over her ankle joint (at it, the cuff lay on her instep and stood stretched three times its
 *   length at its outer corner: MEASURED in the room).
 * - `front`: a front piece's share of the girth -- of her trunk above her crotch, of her leg below it.
 * - `backRaise`: the back's waist this much higher at the middle of her back; `crotchDrop`: both crotch points this far
 *   under her crotch (a back's a little more: `backDrop`).
 * - `stack`: its leg cut this much longer than her leg from her knee to its cuff, laid round her gathered (`stackOf`): a
 *   jogger's leg stacks over its cuff, and that length is what her knee bent sitting and striding takes up. Cut to her
 *   length, a knee bent seated drew its cuff up to her mid-calf, and held there a stride tore it (MEASURED in the room).
 * - `spacing`: the cloth's points this far apart (the tee's are 1 to 1.2 cm).
 */
export interface JoggerParams {
  readonly waist: number;
  readonly ease: { readonly waist: number; readonly seat: number; readonly thigh: number; readonly knee: number; readonly cuff: number; readonly calf: number };
  readonly front: { readonly seat: number; readonly leg: number };
  readonly backRaise: number; readonly crotchDrop: number; readonly backDrop: number;
  readonly hemUp: number;
  readonly stack: number;
  readonly spacing: number;
}
export const JOGGERS: JoggerParams = Object.freeze({
  waist: 0.45,
  ease: Object.freeze({ waist: 0.04, seat: 0.05, thigh: 0.1, knee: 0.1, calf: 0.08, cuff: 0.06 }),
  front: Object.freeze({ seat: 0.46, leg: 0.48 }),
  backRaise: 0.03, crotchDrop: 0.02, backDrop: 0.01,
  hemUp: 0.03,
  stack: 0.06,
  spacing: 0.016,
});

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
      legs[k].push({ y, girth: perimeter(hull), x: cx / (hull.length / 2), z: cz / (hull.length / 2), hull });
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
  /** Its leg's stack (`JoggerParams.stack`): from `kneeY` down, the pattern is `k` times her length (`stackOf`). */
  readonly stack: { readonly kneeY: number; readonly k: number };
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
/** Its leg's stack from her legs and its params: under her knee, `k` of the pattern's length to a length of her leg. */
function stackFor(legs: LegMeasure, p: JoggerParams): { kneeY: number; k: number } {
  const hemY = legs.ankleY + p.hemUp, span = Math.max(0.05, legs.kneeY - hemY);
  return { kneeY: legs.kneeY, k: 1 + Math.max(0, p.stack ?? 0) / span };
}
/** A height of her leg as the pattern has it (under her knee, its stack's length). */
export function patternY(stack: { readonly kneeY: number; readonly k: number }, y: number): number { return y >= stack.kneeY ? y : stack.kneeY - (stack.kneeY - y) * stack.k; }
/** A height of the pattern as her leg has it (`patternY` turned round). */
export function bodyY(stack: { readonly kneeY: number; readonly k: number }, y: number): number { return y >= stack.kneeY ? y : stack.kneeY - (stack.kneeY - y) / stack.k; }

function legPiece(id: string, side: 'front' | 'back', legs: LegMeasure, measure: BodyMeasure, waistY: number, p: JoggerParams): { piece: PatternPiece; widths: { y: number; w: number }[]; rise: number } {
  const share = side === 'front' ? p.front : { seat: 1 - p.front.seat, leg: 1 - p.front.leg };
  const crotchY = legs.crotchY - p.crotchDrop - (side === 'back' ? p.backDrop : 0), hemY = legs.ankleY + p.hemUp;
  // (a back's waist rises from its side seam, where it meets the front's, to `backRaise` over it at the middle of her back)
  const top = waistY + (side === 'back' ? p.backRaise : 0);
  // above the crotch: the piece's width from the centre line out to its side seam
  // (its ease over her seat up to her hip's widest, easing to the waist's at its waistband: a pattern's waist is cut to
  // her waist, not her hips, and the elastic gathers only what is left)
  const easeAt = (y: number) => p.ease.seat + (p.ease.waist - p.ease.seat) * Math.min(1, Math.max(0, (y - measure.hip.y) / Math.max(1e-6, waistY - measure.hip.y)));
  const seatW = (y: number) => ((trunkGirth(measure, Math.min(y, waistY)) + easeAt(Math.min(y, waistY))) / 2) * share.seat;
  // below: the leg's width, even about the crease line
  const legW = (y: number) => (legGirth(legs, y) + legEase(legs, y, p)) * share.leg;
  const wSeatC = seatW(legs.crotchY), wLegC = legW(legs.crotchY - 0.005);
  const ext = Math.max(0.03, wLegC - wSeatC), crease = (wSeatC - ext) / 2;
  const step = 0.01, outer: Vec2[] = [], inner: Vec2[] = [], widths: { y: number; w: number }[] = [], stack = stackFor(legs, p);
  // the side seam: from the hem up to the crotch even about the crease, then the seat's side up to the waist (under her
  // knee each of her heights at the pattern's, its stack's, `patternY`)
  for (let y = hemY; y < crotchY; y += step) { const w = legW(y), py = patternY(stack, y); outer.push([crease + w / 2, py]); inner.push([crease - w / 2, py]); widths.push({ y, w }); }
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
  return { pattern: { pieces, seams }, legs, waistY, crotchY: legs.crotchY - p.crotchDrop, hemY: legs.ankleY + p.hemUp, stack: stackFor(legs, p), widths, rise: { front: f.rise, back: b.rise } };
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

// ---------------------------------------------------------------------------------------------------------------------
// Stage 2: laid round her

/**
 * GAME TUNING: how the cloth is laid round her before it is let hang. `off` metres off her skin at its waistband; under
 * it the ease is spread round her too (`ease / 2 pi` more), over `easeIn` metres under the waistband. `blend`: from just
 * under her crotch (`below`) up to `above` over it, each point goes from round its own leg to round her trunk.
 */
export const JOGGERS_LAY = Object.freeze({ off: 0.006, easeIn: 0.08, blend: Object.freeze({ below: 0.01, above: 0.06 }), fold: 0.035 });

/** Each piece: front or back, and which of her legs (+1 her +x leg). Their planes: a front's x is her x, a back's is -her x. */
const JOGGER_PIECES: Readonly<Record<string, { readonly front: boolean; readonly leg: 1 | -1 }>> = Object.freeze({
  frontP: { front: true, leg: 1 }, frontM: { front: true, leg: -1 }, backP: { front: false, leg: 1 }, backM: { front: false, leg: -1 },
});

/** How far a convex outline ((x, z) pairs) reaches from (cx, cz) along the unit (dx, dz): where that ray leaves it. */
export function outlineReach(hull: ArrayLike<number>, cx: number, cz: number, dx: number, dz: number): number {
  const n = hull.length / 2;
  let best = 0;
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n, ax = hull[2 * i] - cx, az = hull[2 * i + 1] - cz, ex = hull[2 * j] - hull[2 * i], ez = hull[2 * j + 1] - hull[2 * i + 1];
    // c + t d = a + s e  ->  t d - s e = a
    const det = dx * -ez - dz * -ex;
    if (Math.abs(det) < 1e-12) continue;
    const t = (ax * -ez - az * -ex) / det, sAlong = (dx * az - dz * ax) / det;
    if (t >= 0 && sAlong >= -1e-9 && sAlong <= 1 + 1e-9) best = Math.max(best, t);
  }
  return best;
}

/** A piece's outline's extent across its plane at height y (the least and most x where its edges cross y), or null. */
export function spanAt(piece: PatternPiece, y: number): [number, number] | null {
  let lo = Infinity, hi = -Infinity;
  for (const e of piece.edges) for (let i = 1; i < e.points.length; i++) {
    const a = e.points[i - 1], b = e.points[i];
    if ((a[1] - y) * (b[1] - y) > 0) continue;
    if (a[1] === b[1]) { lo = Math.min(lo, a[0], b[0]); hi = Math.max(hi, a[0], b[0]); continue; }
    const x = a[0] + ((y - a[1]) / (b[1] - a[1])) * (b[0] - a[0]);
    lo = Math.min(lo, x); hi = Math.max(hi, x);
  }
  return lo <= hi ? [lo, hi] : null;
}

/** A leg's middle and its outline's reach at height y along the unit (dx, dz), read between its levels (held at its ends). */
function legAt(L: readonly LegLevel[], y: number, dx: number, dz: number): { x: number; z: number; r: number } {
  const at = (l: LegLevel) => ({ x: l.x, z: l.z, r: outlineReach(l.hull, l.x, l.z, dx, dz) });
  if (y >= L[0].y) return at(L[0]);
  for (let i = 1; i < L.length; i++) if (L[i].y <= y) {
    const u = (L[i - 1].y - y) / (L[i - 1].y - L[i].y), a = at(L[i - 1]), b = at(L[i]);
    return { x: a.x + (b.x - a.x) * u, z: a.z + (b.z - a.z) * u, r: a.r + (b.r - a.r) * u };
  }
  return at(L[L.length - 1]);
}

const smoothstep = (t: number) => { const u = Math.min(1, Math.max(0, t)); return u * u * (3 - 2 * u); };

/**
 * THE JOGGERS LAID ROUND HER (rest metres): a first place for every particle, good enough that each binds to the right
 * part of her -- a leg's front and back round that leg, the seat round her seat, the crotch under her. The cloth then
 * hangs it: the PATTERN's lengths are the garment. Every particle is bound to her trunk's skin (her arms, which hang
 * beside her thighs, are never its skin).
 *
 * - UNDER HER CROTCH a point at height y goes round its own leg: across its piece there (its inseam to its outseam, a
 *   share t) is half way round the leg -- a front from her inner side through her front to her outer side, a back through
 *   her back -- at that leg's outline's reach in that direction from its middle, and its ease (`legEase / 2 pi`) and
 *   `off` more.
 * - OVER IT, round her trunk: its across (her x) from her midline round her outline (`aroundHer`, the tee's), its seat's
 *   ease spread round her from `easeIn` under the waistband. The crotch extension, past the centre line, goes on round.
 * - BETWEEN, from `blend.below` under her crotch to `blend.above` over it, the two mixed.
 * - UNDER HER KNEE its stack (`JoggerParams.stack`) is laid gathered: at her height for its own (`bodyY`), in and out
 *   round her leg in folds `fold` apart, as deep as takes up its length (laid flat and pressed short, it stood out stiff).
 */
export function placeJoggers(sewn: SewnGarment, draft: JoggerDraft, measure: BodyMeasure, params: JoggerParams = JOGGERS): Placed {
  const n = sewn.count, sum = new Float64Array(n * 3), hits = new Uint16Array(n), L = JOGGERS_LAY;
  const legs = draft.legs, yL = legs.crotchY, pieces = draft.pattern.pieces;
  for (let v = 0; v < sewn.vertexParticle.length; v++) {
    const piece = pieces[sewn.vertexPiece[v]], who = JOGGER_PIECES[piece.id];
    if (!who) continue;
    const u = sewn.uv[v * 2], yP = sewn.uv[v * 2 + 1], y = bodyY(draft.stack, yP), hx = who.front ? u : -u, p = sewn.vertexParticle[v];
    // round her trunk
    const ease = smoothstep((draft.waistY - y) / L.easeIn) * (Math.max(0, params.ease.seat - params.ease.waist) / (2 * Math.PI)) + params.ease.waist / (2 * Math.PI);
    // (its width to its side seam spread over her arc to her side: walked as cut, the ease the piece has over her was
    // piled at her side and stood there as a fold down each hip -- pictured)
    const span = spanAt(piece, yP) ?? [u, u + 1e-6], width = Math.max(1e-6, span[1] - span[0]);
    const toSide = Math.abs(who.front ? span[who.leg > 0 ? 1 : 0] : span[who.leg > 0 ? 0 : 1]), arc = sideArc(measure.form, y, who.front ? 1 : -1, who.leg);
    const spread = hx * who.leg > 0 && toSide > 1e-3 && arc > 0 ? Math.min(1, arc / toSide) : 1;
    const [tx, tz] = aroundHer(measure.form, y, who.front ? 1 : -1, hx * spread, L.off + ease);
    // round its leg: half way round from her inner side to her outer, through her front or her back
    const lo = who.front ? span[0] : -span[1], t = Math.min(1, Math.max(0, (hx - lo) / width));
    // (t runs from her least x to her most: for her +x leg from its inner side to its outer, for her -x leg the other way)
    const fromInner = who.leg > 0 ? t : 1 - t, phi = (who.leg > 0 ? Math.PI * (1 - fromInner) : Math.PI * fromInner) * (who.front ? 1 : -1);
    const dx = Math.cos(phi), dz = Math.sin(phi), leg = legAt(legs.legs[who.leg > 0 ? 0 : 1], y, dx, dz);
    // (its stack's folds: a triangle wave in and out of `fold` length, as deep as makes its length the pattern's)
    const st = draft.stack, under = y < st.kneeY && st.k > 1 ? Math.min(1, (st.kneeY - y) / L.fold) : 0;
    const phase = ((st.kneeY - y) / L.fold) % 1, depth = (L.fold / 4) * Math.sqrt(Math.max(0, st.k * st.k - 1));
    const r = leg.r + legEase(legs, Math.min(y, yL), params) / (2 * Math.PI) + L.off + under * depth * (2 * Math.abs(phase - 0.5) * 2 - 1);
    const lx = leg.x + dx * r, lz = leg.z + dz * r;
    const k = smoothstep((y - (yL - L.blend.below)) / (L.blend.below + L.blend.above));
    sum[p * 3] += lx + (tx - lx) * k; sum[p * 3 + 1] += y; sum[p * 3 + 2] += lz + (tz - lz) * k; hits[p]++;
  }
  const positions = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) if (hits[i]) for (let c = 0; c < 3; c++) positions[i * 3 + c] = sum[i * 3 + c] / hits[i];
  return { positions, region: new Uint8Array(n).fill(BIND_TRUNK), trunkOnly: new Uint8Array(n).fill(1) };
}

/**
 * Bound to her: each particle to the nearest of her trunk's skin, and a LEG's cloth under her crotch to that leg alone.
 * Her inner thighs touch a hand under her crotch, and the inner side of a leg, laid with its ease, stood a centimetre or
 * two past her middle: bound to the nearest of her, 62 of its particles took her other thigh as their skin (MEASURED on
 * her body file). So it is bound in three: what is over her crotch (or on a seam joining her two legs) to all of her trunk,
 * each leg's to her trunk with the other leg's side under her crotch left out.
 */
/** Each particle's leg under her crotch: +1 her +x leg's, -1 her -x leg's, 0 over her crotch (or on a seam joining the two). */
export function joggerLegs(sewn: SewnGarment, draft: JoggerDraft): Int8Array {
  const n = sewn.count, legOf = new Int8Array(n), seen = new Uint8Array(n);
  for (let v = 0; v < sewn.vertexParticle.length; v++) {
    const who = JOGGER_PIECES[draft.pattern.pieces[sewn.vertexPiece[v]].id], p = sewn.vertexParticle[v];
    const g = who && sewn.uv[v * 2 + 1] < draft.legs.crotchY ? who.leg : 0;
    if (!seen[p]) { legOf[p] = g; seen[p] = 1; } else if (legOf[p] !== g) legOf[p] = 0;
  }
  return legOf;
}

/** Her vertices on each leg's other side under her crotch: per vertex, the leg (+1, -1) whose cloth may not take it as its skin; 0 any. */
export function otherLegSkin(body: BodyInput, legs: LegMeasure): Int8Array {
  const P = body.positions, nV = P.length / 3, out = new Int8Array(nV);
  for (let v = 0; v < nV; v++) if (P[v * 3 + 1] < legs.crotchY + 0.01) out[v] = P[v * 3] - legs.midX < 0 ? 1 : -1;
  return out;
}

function bindJoggers(body: BodyInput, sewn: SewnGarment, draft: JoggerDraft, placed: Placed, options: { readonly scale: number; readonly offset: readonly [number, number, number] }): GarmentBinding {
  const n = sewn.count, legs = draft.legs, P = body.positions, nV = P.length / 3;
  // each particle's leg under her crotch (0: over it, or both)
  const legOf = joggerLegs(sewn, draft);
  const out = { count: n, tri: new Uint32Array(n * 3), bary: new Float32Array(n * 3), offset: new Float32Array(n), distance: new Float32Array(n) };
  for (const g of [0, 1, -1] as const) {
    const ids: number[] = [];
    for (let i = 0; i < n; i++) if (legOf[i] === g) ids.push(i);
    if (!ids.length) continue;
    // the other leg's side under her crotch counts as not hers to take (as her arms are)
    let arm = body.arm;
    if (g !== 0) { arm = Float32Array.from(body.arm); for (let v = 0; v < nV; v++) if (P[v * 3 + 1] < legs.crotchY + 0.01 && (P[v * 3] - legs.midX) * g < 0) arm[v] = 1; }
    const sub = new Float32Array(ids.length * 3);
    ids.forEach((i, k) => { sub[k * 3] = placed.positions[i * 3]; sub[k * 3 + 1] = placed.positions[i * 3 + 1]; sub[k * 3 + 2] = placed.positions[i * 3 + 2]; });
    const b = bindParticles({ positions: P, triangles: body.triangles, arm, normals: body.normals }, sub, new Uint8Array(ids.length).fill(BIND_TRUNK), { scale: options.scale, offset: options.offset });
    ids.forEach((i, k) => { for (let c = 0; c < 3; c++) { out.tri[i * 3 + c] = b.tri[k * 3 + c]; out.bary[i * 3 + c] = b.bary[k * 3 + c]; } out.offset[i] = b.offset[k]; out.distance[i] = b.distance[k]; });
  }
  return out;
}

/** The joggers tailored to her, end to end: measured, drafted, meshed, sewn, laid round her and bound. */
export interface TailoredJoggers {
  readonly measure: BodyMeasure;
  readonly legs: LegMeasure;
  readonly draft: JoggerDraft;
  readonly meshes: ReadonlyMap<string, PieceMesh>;
  readonly sewn: SewnGarment;
  readonly report: GarmentReport;
  readonly placed: Placed;
  readonly binding: GarmentBinding;
  /** Her trunk's girth where its waistband sits, and the waistband's length as cut (metres). */
  readonly waist: { readonly girth: number; readonly cut: number };
  readonly ms: number;
}

export function tailorJoggers(body: BodyInput, options: { readonly scale: number; readonly offset: readonly [number, number, number]; readonly params?: JoggerParams; readonly measure?: BodyMeasure }): TailoredJoggers {
  const t0 = globalThis.performance?.now() ?? Date.now();
  const params = options.params ?? JOGGERS, measure = options.measure ?? measureBody(body), legs = measureLegs(body);
  const draft = draftJoggers(measure, legs, params), { meshes, sewn, report } = sewJoggers(draft);
  const placed = placeJoggers(sewn, draft, measure, params);
  const binding = bindJoggers(body, sewn, draft, placed, options);
  let cut = 0;
  for (const piece of draft.pattern.pieces) { const e = piece.edges.find((q) => q.name === 'waist'); if (e) cut += polyLength(e.points); }
  const ms = (globalThis.performance?.now() ?? Date.now()) - t0;
  return { measure, legs, draft, meshes, sewn, report, placed, binding, waist: { girth: trunkGirth(measure, draft.waistY), cut }, ms };
}
