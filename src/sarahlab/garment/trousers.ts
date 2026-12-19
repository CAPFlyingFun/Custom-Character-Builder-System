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
 *   piece `front.leg` of it, a back the rest and, at the top of her thigh, `backLeg` of its ease. A pattern maker's CREASE LINE: below the crotch each piece is even about one upright line, and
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
import { convexHull2D, dressForm, hullAt, measureBody, perimeter, sliceTriangles } from './measure';
import { SKIRT_CUT, SKIRT_LINE, draftSkirt, evened, reachOf, ringOn, underLine } from '../skirt/skirtDraft';
import { aroundHer, sideArc, type Placed } from './place';
import { BIND_TRUNK, bindParticles, type GarmentBinding } from './bind';
import { bezier, densify, line, mirrorReverse, polyLength, smooth } from './curves';
import { edgeKey, planSeams, sew, validate } from './sew';
import { meshPiece } from './mesh';
import type { BodyInput, BodyMeasure, DressForm, GarmentReport, Pattern, PatternEdge, PatternPiece, PieceMesh, Seam, SewnGarment, Vec2 } from './types';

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
 * - `front`: a front piece's share of the girth -- of her trunk above her crotch, of her leg below it. `backLeg`: a back
 *   piece takes this share of its leg's ease at her crotch, all of it again by her knee (Joshua, 2026-12-18, of them from
 *   her back: "the backend seems too loose. Can it be tighter?"). The seat was 0.46 a front: MEASURED on her body file at her 0%, her front half way round her to her
 *   side (`sideArc`, where the side seams hang) is 26.6 cm over her seat and her back 25.7 -- each back piece was cut 3.9
 *   cm wider than her back there, each front 1.4 cm narrower than her front. At 0.5, and half the ease at the back of her
 *   thighs, the cloth stands off the back of her thighs 2.1 cm at her 100% (2.4 before) and 0.9 at her 200% (1.6), p50,
 *   MEASURED in the room (with half the ease down to her ankle; at her 200% striding, the back of her rear calf tore open). Cut instead as her own front and back (`sideArc`) and 3.5 cm of ease in front, 1.5 behind, its
 *   waistband slipped 6 cm under its line at her sides at her 200% and stood off her there in flaps (pictured).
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
  readonly backLeg: number;
  readonly backRaise: number; readonly crotchDrop: number; readonly backDrop: number;
  readonly hemUp: number;
  readonly stack: number;
  readonly spacing: number;
  /** On a line that has given way, its fronts cut as long as her body under her belly (`FRONT_LIFT`); null, by height alone. */
  readonly frontLift?: FrontLiftParams | null;
}
export const JOGGERS: JoggerParams = Object.freeze({
  waist: 0.45,
  ease: Object.freeze({ waist: 0.04, seat: 0.05, thigh: 0.1, knee: 0.1, calf: 0.08, cuff: 0.06 }),
  front: Object.freeze({ seat: 0.5, leg: 0.48 }),
  backLeg: 0.5,
  backRaise: 0.03, crotchDrop: 0.02, backDrop: 0.01,
  hemUp: 0.03,
  stack: 0.06,
  spacing: 0.016,
});

/**
 * ITS EXTRA SKIN'S PATTERN (FIT 0, `roomShell.ts`): the joggers' own, as close as it is laid -- its ease all round her what
 * the shell's `off` adds to her girth (2 pi x 8 mm: its knit at its own size on her), its crotch points at her crotch (2 cm
 * under it, the shell's legs went down her inner thighs from it and left the underside of her crotch and the top of the gap
 * between her thighs bare -- her bikini seen there in a bow, pictured at 0 and 100%), and no stack (nothing to take up).
 * GAME TUNING.
 */
export function shellParams(p: JoggerParams, off: number): JoggerParams {
  const e = 2 * Math.PI * off;
  return { ...p, ease: { waist: e, seat: e, thigh: e, knee: e, calf: e, cuff: e }, crotchDrop: 0, backDrop: 0, stack: 0 };
}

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

/**
 * ITS WAISTBAND LATCHED AT HER HIPS, AND GIVING WAY UNDER HER BELLY AS IT GROWS (Joshua, 2026-12-17, of the joggers'
 * front falling under her belly in a pouch at her 100% and hanging in a flap at her 200%, cut as they were for her 0% and
 * let out over her bump: "Lock the pants top like how you did the skirt that as the belly grows it gives way"). Its
 * waistband is a LINE round her (`JoggerLine`), the skirt's own when her belly is grown (skirtDraft.ts `SKIRT_LATCH`):
 * - at her 0% it is its own level waist (`JOGGERS.waist`: 18.7 cm over her hip joints on her body file -- MEASURED), as
 *   drafted and passed before;
 * - from her belly's `full` share up it is the skirt's latched line in front (`latchedHeights` on the under-belly leggings'
 *   hoop: at her sides where that line crosses them, and one straight line from there down under her belly) and the
 *   under-belly leggings' own line behind her sides, up over her seat (a skirt's back is level with its latches, and a
 *   jogger's showed her bikini over it -- pictured at her 100%); MEASURED on her body file, cm over her hip joints, front /
 *   side / back: her 100% -2.0, 10.3, 16.5; her 200% -4.4, 9.3, 16.6;
 * - between, each column of it eased from the one to the other (a smoothstep of her belly over `full`): its front gives
 *   way first, and most.
 * The pattern's waist follows it, what it goes round is her skin under it alone (her belly's underside never: the line's
 * own `covered`, as a skirt's), its waistband is laid on it, its elastic is drawn in to its length, and in the room it is
 * cut again as her belly changes and carried whole by her pelvis (roomTrousers.ts). GAME TUNING: `full` (a share of her
 * belly: 0.5 her 50%), `cols` (the skirt's columns).
 */
export const JOGGERS_LATCH = Object.freeze({ cols: 72, full: 0.5, dip: false });
/**
 * IN FRONT OF HER SIDES IT IS THE SKIRT'S OWN RING (Joshua, 2026-12-18, of the joggers' top beside the pencil skirt's, a
 * couple of centimetres lower in front and at her sides with her bikini showing over it: "make it the same as the skirt
 * since pants normally don't ride that low"): an under-belly skirt drafted on her as she stands (`draftSkirt`), its ring's
 * heights (found ON its latched lines at her reach there, `ringReach`) and its reach (less its `ease`), column for column;
 * behind her sides the under-belly line's own height and reach, up over her seat. Its reach was read before on her skin
 * under the joggers' own line, 3 mm under it -- a slice that holds only the cut's edge (MEASURED on her body file at her
 * 100%: 6.9 cm in front of its axis where the skirt's ring is 12.0, and 12.0 at her back's middle where the line's own is
 * 17.6), so its front lay in the crease under her bump; the skirt reads it as `ringReach` does. The skirt's settings here are
 * only for its ring: the pencil's top (`SKIRT_UNDER`), FIT 1 (no second cut), LENGTH 0 (its fewest rows).
 */
const SKIRT_UNDER = Object.freeze({ top: 'under' as const, length: 0, flare: 0, fit: 1, tucked: false });
/** Its line's reach is read on her skin this far under it (metres): at the line itself her skin under it is the line's own edge. */
const LINE_UNDER = 0.003;

/** Its waistband's line round her (`JOGGERS_LATCH`). Column c is at angle 2 pi c / cols round the upright axis (0, cz): 0 her front, a quarter round her +x side (x = sin, z = cos). Rest metres. */
export interface JoggerLine {
  readonly cols: number;
  /** its height at each column */
  readonly y: Float64Array;
  /** how far out from the axis it is at each column */
  readonly r: Float64Array;
  readonly cz: number;
  /** how far it has given way: 0 its own level waist, 1 the skirt's latched line */
  readonly give: number;
  /** her skin under it, a body of its own (`underLine`'s), where it has given way; null at its own level waist (all of her under it, as drafted before) */
  readonly covered: BodyInput | null;
  /** its length round her at its reach, metres */
  readonly length: number;
}

/**
 * Its waistband's line on her (`JOGGERS_LATCH`): `ownY` its own level waist's height, `inside` how far inside the
 * under-belly leggings' waistband each of her points is (`bottomCut.hoopInside`; null, or a line not found round her: its
 * own waist alone), `belly` her belly's share (1 her 100%).
 */
export function joggerLine(body: BodyInput, ownY: number, inside: ArrayLike<number> | null, belly: number, latch: { readonly cols: number; readonly full: number; readonly dip?: boolean } = JOGGERS_LATCH): JoggerLine {
  const cols = latch.cols, step = (Math.PI * 2) / cols;
  const u = Math.min(1, Math.max(0, belly / Math.max(1e-6, latch.full)));
  let give = inside && inside.length * 3 === body.positions.length ? u * u * (3 - 2 * u) : 0;
  // its own level waist's outline, and the axis half-way between her front and her back there
  const hull = hullAt(dressForm(body, ownY - 0.01, ownY + 0.011, 0.01), ownY);
  let cz = 0, lo = Infinity, hi = -Infinity;
  for (let k = 1; k < hull.length; k += 2) { if (hull[k] < lo) lo = hull[k]; if (hull[k] > hi) hi = hull[k]; }
  if (hi > lo) cz = (lo + hi) / 2;
  // the skirt's line, where it has given way: the under-belly waistband's line on her (`underLine`, `ringOn`, evened as a
  // skirt's is) and latched (`latchedHeights`)
  let yH: Float64Array | null = null, rH: Float64Array | null = null, S: Float64Array | null = null, rS: Float64Array | null = null;
  if (give > 0) {
    const cut = underLine(body, inside!, SKIRT_LINE.inside);
    let zMin = Infinity, zMax = -Infinity;
    for (let k = 2; k < cut.line.length; k += 3) { if (cut.line[k] < zMin) zMin = cut.line[k]; if (cut.line[k] > zMax) zMax = cut.line[k]; }
    if (zMax > zMin) {
      const c0 = (zMin + zMax) / 2, on = ringOn(cut.line, 0, c0, cols);
      if (on.found >= SKIRT_LINE.least) {
        cz = c0; yH = evened(on.y, SKIRT_LINE.smooth); rH = evened(on.r, SKIRT_LINE.smooth);
        // (in front of her sides the skirt's own ring, `SKIRT_UNDER`; behind them the under-belly waistband's own line, up
        // over her seat to the small of her back: a skirt's is level with her hips there, and a jogger's back there showed
        // what she wore under it)
        const z = Array.from(rH, (v, c) => Math.cos(c * step) * v), q = Math.round(cols / 4), zSide = (z[q % cols] + z[(3 * q) % cols]) / 2;
        const d = draftSkirt(body, SKIRT_UNDER, inside);
        if (d.latched && d.columns === cols && Math.abs(d.axis[1] - c0) < 1e-6) {
          const ring = d.rest, ease = SKIRT_CUT.ease;
          S = Float64Array.from(yH, (v, c) => (z[c] >= zSide ? d.ringY[c] : v));
          rS = Float64Array.from(rH, (v, c) => (z[c] >= zSide ? Math.max(0.03, Math.hypot(ring[c * 3] - d.axis[0], ring[c * 3 + 2] - d.axis[1]) - ease) : v));
        }
      }
    }
    if (!S) give = 0;
  }
  const y = new Float64Array(cols), r = new Float64Array(cols);
  for (let c = 0; c < cols; c++) {
    const rL = reachOf(hull, 0, cz, c * step);
    y[c] = S ? ownY + give * (S[c] - ownY) : ownY;
    r[c] = rS ? rL + give * (rS[c] - rL) : rL;
  }
  if (give > 0 && latch.dip) clearUnderBelly(body, y, r, cz);
  // her skin under it: the hoop's own `inside`, its level set moved from the hoop's line up to this one, column by column
  // (read between the two columns a point lies between)
  let covered: BodyInput | null = null;
  if (give > 0 && yH && inside) {
    const P = body.positions, n = P.length / 3, shifted = new Float32Array(n);
    for (let v = 0; v < n; v++) {
      let a = Math.atan2(P[v * 3], P[v * 3 + 2] - cz) / step;
      if (a < 0) a += cols;
      const i = Math.floor(a) % cols, j = (i + 1) % cols, t = a - Math.floor(a);
      shifted[v] = inside[v] + (y[i] - yH[i]) * (1 - t) + (y[j] - yH[j]) * t;
    }
    covered = underLine(body, shifted, SKIRT_LINE.inside).covered;
    // (its reach is the skirt's ring's and the line's own, `SKIRT_UNDER`: read on her skin 3 mm under it, the slice held
    // only the cut's edge)
  }
  let length = 0;
  for (let c = 0; c < cols; c++) {
    const d = (c + 1) % cols, a = c * step, b = d * step;
    length += Math.hypot(Math.sin(b) * r[d] - Math.sin(a) * r[c], y[d] - y[c], Math.cos(b) * r[d] - Math.cos(a) * r[c]);
  }
  return { cols, y, r, cz, give, covered, length };
}

/**
 * A LITTLE UNDER THE LIP OF HER BELLY (`UNDER_BELLY`): at her 200% the line lies in the crease where her bump overhangs her
 * hips, and its waistband touched the bump's underside, 0.5 to 1 mm off it (MEASURED); carried by her pelvis, her bump's
 * breath and springs put it out of her a particle at a time and its top edge stood in teeth with its inside showing
 * (pictured; at her 150% it lies clear and is smooth). So where skin of hers facing down overhangs a column (its normal
 * `down` and more downward, within `reach` of the waistband's place round her, `out` past her skin, and `above` over it),
 * that column is lowered to `clear` under the lowest of it -- a dip under her belly, not the whole line (straightened
 * again from her sides, her 100%'s front went under her crotch: MEASURED) -- and the line is evened along itself. GAME TUNING.
 */
export const UNDER_BELLY = Object.freeze({ clear: 0.012, down: 0.3, reach: 0.03, out: 0.012, above: 0.12 });
// (OFF SINCE 2026-12-18, `JOGGERS_LATCH.dip`: its front is the skirt's ring now, and a skirt's has no such dip -- Joshua: "make
// it the same as the skirt". Its waist cord holds the band, and her skin facing down over it puts none of it out:
// roomTrousers.ts, GarmentCloth's `CARRY_OVERHANG`.)
function clearUnderBelly(body: BodyInput, y: Float64Array, r: Float64Array, cz: number): void {
  const N = body.normals, P = body.positions, A = body.arm, n = P.length / 3, cols = y.length, step = (Math.PI * 2) / cols, U = UNDER_BELLY;
  if (!N) return;
  const lowest = new Float64Array(cols).fill(Infinity), place = Array.from({ length: cols }, (_, c) => [Math.sin(c * step) * (r[c] + U.out), Math.cos(c * step) * (r[c] + U.out)]);
  for (let v = 0; v < n; v++) {
    if (A[v] >= 0.5 || !(N[v * 3 + 1] < -U.down)) continue;
    const x = P[v * 3], h = P[v * 3 + 1], z = P[v * 3 + 2] - cz;
    let a = Math.atan2(x, z) / step;
    if (a < 0) a += cols;
    for (const c of [Math.floor(a) % cols, Math.ceil(a) % cols]) {
      if (Math.hypot(x - place[c][0], z - place[c][1]) > U.reach) continue;
      if (h > y[c] && h < y[c] + U.above && h < lowest[c]) lowest[c] = h;
    }
  }
  let moved = false;
  for (let c = 0; c < cols; c++) if (lowest[c] - y[c] < U.clear) { y[c] = lowest[c] - U.clear; moved = true; }
  if (moved) y.set(evened(y, SKIRT_LINE.smooth));
}

/** Its line's side height (where its pattern's side seams end): the mean of its two side columns. */
export function lineSide(line: JoggerLine): number { const q = Math.round(line.cols / 4); return (line.y[q % line.cols] + line.y[(3 * q) % line.cols]) / 2; }
/** Whether its line is level (its own waist, all round). */
function isLevel(line: JoggerLine): boolean { let lo = Infinity, hi = -Infinity; for (const v of line.y) { if (v < lo) lo = v; if (v > hi) hi = v; } return hi - lo < 0.002; }

/**
 * A quarter of its line, from its front's middle (or its back's) to her side, both sides' mean: at each column k from 0
 * (the middle) to a quarter round (her side), its height and how far along it, horizontally, from the middle -- that
 * share of the way to her side (1 at her side).
 */
export function lineQuarter(line: JoggerLine, back: boolean): { readonly h: Float64Array; readonly s: Float64Array; readonly run: number } {
  const cols = line.cols, q = Math.round(cols / 4), step = (Math.PI * 2) / cols, half = Math.round(cols / 2);
  const h = new Float64Array(q + 1), s = new Float64Array(q + 1);
  const at = (c: number) => { const k = ((c % cols) + cols) % cols, a = k * step; return [Math.sin(a) * line.r[k], Math.cos(a) * line.r[k]] as const; };
  for (const sign of [1, -1]) {
    let run = 0, [px, pz] = at(back ? half : 0);
    for (let k = 0; k <= q; k++) {
      const c = back ? half - sign * k : sign * k, [x, z] = at(c);
      run += Math.hypot(x - px, z - pz); px = x; pz = z;
      h[k] += line.y[((c % cols) + cols) % cols] / 2; s[k] += run / 2;
    }
  }
  const run = s[q], total = run > 1e-9 ? run : 1;
  for (let k = 0; k <= q; k++) s[k] /= total;
  return { h, s, run };
}

/** The angle round her of a share `f` of the way along a quarter (`lineQuarter`) from its middle to her side: 0 .. pi/2. */
export function quarterAngle(quarter: { readonly s: Float64Array }, f: number): number {
  const s = quarter.s, q = s.length - 1, step = Math.PI / 2 / q;
  if (!(f > 0)) return 0;
  for (let k = 1; k <= q; k++) if (s[k] >= f) { const t = (f - s[k - 1]) / Math.max(1e-9, s[k] - s[k - 1]); return (k - 1 + Math.min(1, Math.max(0, t))) * step; }
  return Math.PI / 2;
}

/**
 * On a line that has given way: where a FRONT's cloth stands round her at height y, at its share `f` of the way from its
 * middle to her side (`f` along the line's front quarter, `quarterAngle`) and `off` out -- on the line at the line, her
 * skin under it from `LINE_READ` down (its reach as the skirt's ring's is read, `ringReach`: at the line her skin under it
 * is cut there, and a slice of it holds only the edge), eased between. `placeJoggers` lays a front's top by it, and
 * `frontLift` walks it down her to know how long a front's cloth must be.
 */
export function frontReach(line: JoggerLine, form: DressForm, waistY: number, hug = false): (f: number, sgn: number, y: number, off: number) => [number, number] {
  const quarterF = lineQuarter(line, false), kept = new Map<number, Float64Array>(), C = line.cols;
  const hullOf = (y: number) => { const k = Math.round(y / 0.0005); let h = kept.get(k); if (!h) { h = hullAt(form, k * 0.0005); kept.set(k, h); } return h; };
  return (f, sgn, y, off) => {
    // (`hug`, its extra skin's: on her skin to the line itself, read `HUG_READ` under it at the most)
    const a = sgn * quarterAngle(quarterF, f), yr = Math.min(y, waistY - LINE_UNDER);
    const k = ((a / ((Math.PI * 2) / C)) % C + C) % C, i = Math.floor(k) % C, j = (i + 1) % C, t = k - Math.floor(k);
    const rLine = line.r[i] * (1 - t) + line.r[j] * t, yLine = line.y[i] * (1 - t) + line.y[j] * t;
    const skin = reachOf(hullOf(hug ? Math.min(yr, yLine - HUG_READ) : yr), 0, line.cz, a), w = hug ? 1 : Math.min(1, Math.max(0, (yLine - y) / LINE_READ));
    const R = skin > 0.03 ? rLine + (skin - rLine) * w : rLine;
    return [Math.sin(a) * (R + off), line.cz + Math.cos(a) * (R + off)];
  };
}

/**
 * A FRONT AS LONG AS HER BODY UNDER HER BELLY (Joshua, 2026-12-18, of a V of her bikini down the middle of their front from
 * her 100%, and asked whether its front seam should be cut as long as her body's curve there: "yes"). On a line that has
 * given way its front's middle is under her bump, and from there her body goes DOWN AND BACK to her crotch: at her 100% the
 * line's front is 4.4 cm over her crotch and 10.4 cm ahead of where her skin is at her crotch (MEASURED on her body file).
 * Cut by height alone the front was as short as the 4.4 cm, and drawn taut from its waistband to its crotch it took the
 * short way, through her: its middle 6 to 8 cm behind the front of her, in her groin's folds, and her bikini between.
 *
 * So each column of a front, at its share `f` of the way from its middle to her side, is cut as long as her body is from
 * her crotch up to the line there (`frontReach` walked from `y0`, her crotch, up to the line in `step`s: what it goes round,
 * the outline of her skin, spans the hollows between her thighs as cloth does), and `ease` of that more at its middle (a
 * share: at her 200% the line's front is 2.3 cm over her crotch, and a centimetre more stood in a frill), none from
 * `easeTo` of the way out; from `sideFrom` of the way to her side, eased to none (its side seam is the back's length). Its
 * line's `give` of it: nothing on a level line. Each height of her in a column is cut that much higher (`up`), and laid
 * back at her height (`down`): the cloth, its length its own, then hangs out over her. MEASURED, how much longer than its
 * height her body is at the middle of a front: 2.7 cm at her 50%, 3.6 at her 100%, 5.0 at her 150%, 0.8 at her 200% (the
 * line there is 2.3 cm over her crotch); none from 0.7 of the way to her side. GAME TUNING but where MEASURED.
 */
/** Its extra skin's waistband reads her skin this far (metres) under its line at the most: at the line her skin under it is cut there (`frontReach`). */
const HUG_READ = 0.01;

export const FRONT_LIFT = Object.freeze({ cols: 20, step: 0.004, ease: 0.12, easeTo: 0.6, sideFrom: 0.75 });
export type FrontLiftParams = typeof FRONT_LIFT;

/** A front's columns cut as long as her body (`FRONT_LIFT`): `up` a height of her to the pattern's at a column `f`, `down` back. */
export interface FrontLift {
  /** Her crotch: under it nothing is lifted. */
  readonly y0: number;
  /** The front's waist at its side, across the pattern: a column's `f` is its x over this. */
  readonly end: number;
  /** How much higher its waist is cut at its middle than the line there (metres). */
  readonly most: number;
  up(f: number, y: number): number;
  down(f: number, yP: number): number;
}

export function frontLift(line: JoggerLine, form: DressForm, waistY: number, y0: number, least: number, end: number, lift: FrontLiftParams = FRONT_LIFT): FrontLift {
  const q = lineQuarter(line, false), at = frontReach(line, form, waistY), cols = lift.cols;
  const topAt = (f: number) => {
    let k = 1; while (k < q.s.length - 1 && q.s[k] < f) k++;
    const u = Math.min(1, Math.max(0, (f - q.s[k - 1]) / Math.max(1e-9, q.s[k] - q.s[k - 1])));
    return Math.max(least, q.h[k - 1] + (q.h[k] - q.h[k - 1]) * u);
  };
  const ys: Float64Array[] = [], ps: Float64Array[] = [];
  let most = 0;
  for (let c = 0; c <= cols; c++) {
    const f = c / cols, top = topAt(f), g = line.give * (1 - smoothstep((f - lift.sideFrom) / (1 - lift.sideFrom))), e = lift.ease * (1 - smoothstep(f / lift.easeTo));
    const n = Math.max(1, Math.ceil((top - y0) / lift.step)), y = new Float64Array(n + 1), pp = new Float64Array(n + 1);
    let S = 0, prev = at(f, 1, y0, 0);
    y[0] = y0; pp[0] = y0;
    for (let i = 1; i <= n; i++) {
      const yi = y0 + ((top - y0) * i) / n, c3 = at(f, 1, yi, 0);
      S += Math.hypot(c3[0] - prev[0], (top - y0) / n, c3[1] - prev[1]); prev = c3;
      const h = yi - y0;
      y[i] = yi; pp[i] = yi + g * Math.max(0, S - h + e * S);
    }
    ys.push(y); ps.push(pp);
    if (c === 0) most = pp[n] - y[n];
  }
  const column = (c: number, yy: number) => {
    const y = ys[c], pp = ps[c], n = y.length - 1;
    if (yy >= y[n]) return pp[n] + (yy - y[n]);
    let lo = 0, hi = n;
    while (hi - lo > 1) { const m = (lo + hi) >> 1; if (y[m] <= yy) lo = m; else hi = m; }
    const t = (yy - y[lo]) / Math.max(1e-12, y[hi] - y[lo]);
    return pp[lo] + (pp[hi] - pp[lo]) * t;
  };
  const up = (f: number, yy: number) => {
    if (yy <= y0) return yy;
    const k = Math.min(1, Math.max(0, f)) * cols, i = Math.min(cols - 1, Math.floor(k)), t = k - i;
    return column(i, yy) * (1 - t) + column(i + 1, yy) * t;
  };
  const down = (f: number, yP: number) => {
    if (yP <= y0) return yP;
    let lo = y0, hi = yP;
    for (let it = 0; it < 48; it++) { const m = (lo + hi) / 2; if (up(f, m) < yP) lo = m; else hi = m; }
    return (lo + hi) / 2;
  };
  return { y0, end, most, up, down };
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
  /** Its waistband's line (`JOGGERS_LATCH`), where it was cut on one; `waistY` is then the line's side height. */
  readonly line: JoggerLine | null;
  /** On a line that has given way, its fronts cut as long as her body under her belly (`FRONT_LIFT`); else null. */
  readonly frontLift: FrontLift | null;
}

const edge = (name: string, points: readonly Vec2[], spacing: number): PatternEdge => ({ name, points, spacing });

/**
 * One piece as drafted with its side at +x (a front of her +x leg): its outline counter-clockwise -- hem (inner end to
 * outer), side up, waist in to the centre, rise down and out to the crotch point, inseam down to the hem.
 */
/** On a line that has given way, its waist at the middle of her front no nearer the piece's crotch point than this (metres): a rise to turn under her. GAME TUNING. */
const RISE_LEAST = 0.035;
/** On a line that has given way, her skin under it is read no nearer its side height than this (metres), and the seat is its share of the line from this far under its front's middle up. GAME TUNING. */
const LINE_READ = 0.03;
/** Its leg's stack from her legs and its params: under her knee, `k` of the pattern's length to a length of her leg. */
function stackFor(legs: LegMeasure, p: JoggerParams): { kneeY: number; k: number } {
  const hemY = legs.ankleY + p.hemUp, span = Math.max(0.05, legs.kneeY - hemY);
  return { kneeY: legs.kneeY, k: 1 + Math.max(0, p.stack ?? 0) / span };
}
/** A height of her leg as the pattern has it (under her knee, its stack's length). */
export function patternY(stack: { readonly kneeY: number; readonly k: number }, y: number): number { return y >= stack.kneeY ? y : stack.kneeY - (stack.kneeY - y) * stack.k; }
/** A height of the pattern as her leg has it (`patternY` turned round). */
export function bodyY(stack: { readonly kneeY: number; readonly k: number }, y: number): number { return y >= stack.kneeY ? y : stack.kneeY - (stack.kneeY - y) / stack.k; }

function legPiece(id: string, side: 'front' | 'back', legs: LegMeasure, measure: BodyMeasure, waistY: number, p: JoggerParams, waistLine: JoggerLine | null = null): { piece: PatternPiece; widths: { y: number; w: number }[]; rise: number; lift: FrontLift | null } {
  const share = side === 'front' ? p.front : { seat: 1 - p.front.seat, leg: 1 - p.front.leg };
  const crotchY = legs.crotchY - p.crotchDrop - (side === 'back' ? p.backDrop : 0), hemY = legs.ankleY + p.hemUp;
  // (on a line that has given way, `waistY` is its side height, and its waist at the middle the line's there -- never
  // nearer its crotch point than `RISE_LEAST`)
  const curved = waistLine && !isLevel(waistLine) ? waistLine : null, quarter = curved ? lineQuarter(curved, side === 'back') : null;
  const least = crotchY + RISE_LEAST, middleY = quarter ? Math.max(least, quarter.h[0]) : waistY;
  // (where the line's front is lowest: the seat's widths are its share of the line from a little under there up)
  const frontMiddle = curved ? Math.max(least, lineQuarter(curved, false).h[0]) : waistY;
  // (a back's waist rises from its side seam, where it meets the front's, to `backRaise` over it at the middle of her back)
  const top = middleY + (side === 'back' ? p.backRaise : 0);
  // above the crotch: the piece's width from the centre line out to its side seam
  // (its ease over her seat up to her hip's widest, easing to the waist's at its waistband: a pattern's waist is cut to
  // her waist, not her hips, and the elastic gathers only what is left)
  const easeAt = (y: number) => p.ease.seat + (p.ease.waist - p.ease.seat) * Math.min(1, Math.max(0, (y - measure.hip.y) / Math.max(1e-6, waistY - measure.hip.y)));
  // (on a line that has given way: her skin under it is read no nearer its side height than `LINE_READ` -- AT the line a
  // slice of what is under it holds the line's own edge alone, and her girth there read 0.3 m at her 100% (MEASURED) --
  // and from a little under its front's middle up the piece is never narrower than its share of the line itself: from
  // there up what it goes round is the line's way round her, not the outline of her skin under it)
  const readTo = quarter ? waistY - LINE_READ : waistY;
  const hullW = (y: number) => ((trunkGirth(measure, Math.min(y, readTo)) + easeAt(Math.min(y, readTo))) / 2) * share.seat;
  // (a FRONT over its line's front's middle is the line's own way round her, its run from her middle to her side and its
  // share of the waist's ease, eased in from `LINE_READ` under it: there the line goes back into the crease under her
  // belly, a way round her narrower than her skin under it, and cut as her skin under it its waistband was 8% longer
  // than the line and drew in to it in teeth along its top edge -- pictured at her 150 and 200%. A back is her own
  // girth up to her sides, its waist rising over them)
  const lineW = curved && side === 'front' ? lineQuarter(curved, false).run + (p.ease.waist / 2) * share.seat : 0;
  const seatW = (y: number) => {
    if (!lineW) return hullW(y);
    const w = Math.min(1, Math.max(0, (y - (frontMiddle - LINE_READ)) / LINE_READ));
    return hullW(y) + (lineW - hullW(y)) * w;
  };
  // below: the leg's width, even about the crease line
  // (a back takes `backLeg` of its leg's ease at the top of her thigh, under her seat, where it hung loose, and all of it
  // again by her knee: taken off the back of her calf as well, her rear leg in a stride at her 200% tore it open there)
  const backAt = (y: number) => (side === 'back' ? 1 + (p.backLeg - 1) * Math.min(1, Math.max(0, (y - legs.kneeY) / Math.max(1e-6, legs.crotchY - legs.kneeY))) : 1);
  const legW = (y: number) => (legGirth(legs, y) + legEase(legs, y, p) * backAt(y)) * share.leg;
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
  // the waist: from its side seam in to the centre (a back's rising to `backRaise` there); on a line that has given way,
  // the line's own quarter from her side to her middle, each point that share of the way along it horizontally
  const end = sideEdge[sideEdge.length - 1];
  let waist: Vec2[];
  if (quarter) {
    const pts: Vec2[] = [];
    for (let k = quarter.h.length - 1; k >= 0; k--) {
      const f = quarter.s[k], yk = k === quarter.h.length - 1 ? end[1] : Math.max(least, quarter.h[k]) + (side === 'back' ? p.backRaise * (1 - f) : 0);
      pts.push(k === quarter.h.length - 1 ? end : [end[0] * f, yk]);
    }
    pts[pts.length - 1] = [0, top];
    waist = densify(pts);
  } else waist = line(end, [0, top]);
  // the rise: down the centre line to over the crotch, then out under her to the crotch point
  const crotchPt: Vec2 = [crease - legW(crotchY) / 2, crotchY];
  const turn = Math.max(0.01, Math.min(top - crotchY - 0.02, (side === 'back' ? 0.09 : 0.07)));
  const rise = [...line([0, top], [0, crotchY + turn]), ...bezier([0, crotchY + turn], [0, crotchY + turn * 0.35], [crotchPt[0] * 0.45, crotchY], crotchPt).slice(1)];
  // (a front on a line that has given way: its columns cut as long as her body under her belly, `FRONT_LIFT` -- its waist
  // and its rise over her crotch higher, its side seam as it was)
  const liftParams = p.frontLift === undefined ? FRONT_LIFT : p.frontLift;
  const lift = side === 'front' && curved && curved.give > 0 && liftParams ? frontLift(curved, measure.form, waistY, legs.crotchY, least, end[0], liftParams) : null;
  if (lift) {
    const lifted = (q: Vec2): Vec2 => [q[0], lift.up(Math.max(0, q[0]) / Math.max(1e-6, end[0]), q[1])];
    waist = waist.map((q, i) => (i === 0 ? q : lifted(q)));
    for (let i = 0; i < rise.length; i++) rise[i] = lifted(rise[i]);
  }
  // the inseam: from the crotch point down to the hem's inner end, even about the crease
  const innerEdge = densify(smooth([crotchPt, ...inner.filter((q) => q[1] < crotchY - 0.03).reverse()], 6));
  const hemEdge = line(innerEdge[innerEdge.length - 1], sideEdge[0]);
  const sp = p.spacing;
  const piece: PatternPiece = {
    id, role: 'torso', side: 0, symmetric: false, spacing: sp,
    edges: [edge('hem', hemEdge, sp * 0.8), edge('side', sideEdge, sp), edge('waist', waist, sp * 0.8), edge('rise', rise, sp * 0.7), edge('inseam', innerEdge, sp)],
  };
  return { piece, widths, rise: polyLength(rise), lift };
}

/** The same piece mirrored (x -> -x) and its outline walked the other way round, so it stays counter-clockwise. */
function mirrored(piece: PatternPiece, id: string): PatternPiece {
  return { ...piece, id, edges: [...piece.edges].reverse().map((e) => edge(e.name, mirrorReverse(e.points), e.spacing)) };
}

/** The joggers' pattern on her (`JOGGERS`). */
export function draftJoggers(measure: BodyMeasure, legs: LegMeasure, params: JoggerParams = JOGGERS, waistLine: JoggerLine | null = null): JoggerDraft {
  const p = params, waistY = waistLine ? lineSide(waistLine) : measure.highHip.y + (measure.waist.y - measure.highHip.y) * p.waist;
  const f = legPiece('frontP', 'front', legs, measure, waistY, p, waistLine), b = legPiece('backP', 'back', legs, measure, waistY, p, waistLine);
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
  return { pattern: { pieces, seams }, legs, waistY, crotchY: legs.crotchY - p.crotchDrop, hemY: legs.ankleY + p.hemUp, stack: stackFor(legs, p), widths, rise: { front: f.rise, back: b.rise }, line: waistLine, frontLift: f.lift };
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
export function placeJoggers(sewn: SewnGarment, draft: JoggerDraft, measure: BodyMeasure, params: JoggerParams = JOGGERS, wholeForm: DressForm = measure.form, shell?: number): Placed {
  // (`shell`: laid as its extra skin, `JOGGERS_SHELL` -- `shell` metres off her outline, none of its ease, no stack's folds)
  const onShell = shell !== undefined, off = onShell ? shell : JOGGERS_LAY.off;
  const n = sewn.count, sum = new Float64Array(n * 3), hits = new Uint16Array(n), L = JOGGERS_LAY;
  const legs = draft.legs, yL = legs.crotchY, pieces = draft.pattern.pieces;
  // ON A LINE THAT HAS GIVEN WAY, a front over its front's middle is laid round her BY THE LINE (`lineAt`): there what is
  // under the line is cut away at her front, and walked round the outline of her skin under it, its cloth was laid on the
  // outline's chord straight across her front from flank to flank -- inside her belly -- and stood out of her in a shelf
  // over each hip (pictured at her 200%)
  const curved = draft.line?.covered && !isLevel(draft.line) ? draft.line : null, quarterF = curved ? lineQuarter(curved, false) : null;
  const frontMiddle = quarterF ? quarterF.h[0] : -Infinity;
  /** A front's point by the line: `f` its share of the way from its middle to her side, at height y, `off` out. */
  const lineAt = curved ? frontReach(curved, measure.form, draft.waistY, onShell) : null;
  for (let v = 0; v < sewn.vertexParticle.length; v++) {
    const piece = pieces[sewn.vertexPiece[v]], who = JOGGER_PIECES[piece.id];
    if (!who) continue;
    // (a front's columns cut as long as her body under her belly, `FRONT_LIFT`: laid back at her height)
    const u = sewn.uv[v * 2], yP = sewn.uv[v * 2 + 1], lift = who.front ? draft.frontLift : null;
    const y = lift && yP > lift.y0 ? lift.down(Math.max(0, u * who.leg) / Math.max(1e-6, lift.end), yP) : bodyY(draft.stack, yP), hx = who.front ? u : -u, p = sewn.vertexParticle[v];
    // round her trunk
    const ease = onShell ? 0 : smoothstep((draft.waistY - y) / L.easeIn) * (Math.max(0, params.ease.seat - params.ease.waist) / (2 * Math.PI)) + params.ease.waist / (2 * Math.PI);
    // (its width to its side seam spread over her arc to her side: walked as cut, the ease the piece has over her was
    // piled at her side and stood there as a fold down each hip -- pictured)
    const span = spanAt(piece, yP) ?? [u, u + 1e-6], width = Math.max(1e-6, span[1] - span[0]);
    // (on a line that has given way, `measure.form` is her skin under it: her front is walked round that, read no nearer
    // the line's side height than `LINE_READ`, where it is the line's edge alone; her back round all of her, `wholeForm`
    // -- a back's waist rises over the line at her back's middle, where under it there is nothing of her to walk round)
    const onLine = !!draft.line?.covered, form = onLine && !who.front ? wholeForm : measure.form, yf = onLine && who.front ? Math.min(y, draft.waistY - LINE_READ) : y;
    const toSide = Math.abs(who.front ? span[who.leg > 0 ? 1 : 0] : span[who.leg > 0 ? 0 : 1]), arc = sideArc(form, yf, who.front ? 1 : -1, who.leg);
    const spread = hx * who.leg > 0 && toSide > 1e-3 && arc > 0 ? Math.min(1, arc / toSide) : 1;
    let [tx, tz] = aroundHer(form, yf, who.front ? 1 : -1, hx * spread, off + ease);
    if (quarterF && who.front && y > frontMiddle - LINE_READ) {
      const w = smoothstep((y - (frontMiddle - LINE_READ)) / LINE_READ), [ax, az] = lineAt!(Math.min(1, Math.abs(hx) / Math.max(1e-6, toSide)), hx >= 0 ? 1 : -1, y, off + ease);
      tx += (ax - tx) * w; tz += (az - tz) * w;
    }
    // round its leg: half way round from her inner side to her outer, through her front or her back
    const lo = who.front ? span[0] : -span[1], t = Math.min(1, Math.max(0, (hx - lo) / width));
    // (t runs from her least x to her most: for her +x leg from its inner side to its outer, for her -x leg the other way)
    const fromInner = who.leg > 0 ? t : 1 - t, phi = (who.leg > 0 ? Math.PI * (1 - fromInner) : Math.PI * fromInner) * (who.front ? 1 : -1);
    const dx = Math.cos(phi), dz = Math.sin(phi), leg = legAt(legs.legs[who.leg > 0 ? 0 : 1], y, dx, dz);
    // (its stack's folds: a triangle wave in and out of `fold` length, as deep as makes its length the pattern's)
    const st = draft.stack, under = y < st.kneeY && st.k > 1 ? Math.min(1, (st.kneeY - y) / L.fold) : 0;
    const phase = ((st.kneeY - y) / L.fold) % 1, depth = (L.fold / 4) * Math.sqrt(Math.max(0, st.k * st.k - 1));
    const r = onShell ? leg.r + off : leg.r + legEase(legs, Math.min(y, yL), params) / (2 * Math.PI) + L.off + under * depth * (2 * Math.abs(phase - 0.5) * 2 - 1);
    const lx = leg.x + dx * r, lz = leg.z + dz * r;
    const k = smoothstep((y - (yL - L.blend.below)) / (L.blend.below + L.blend.above));
    sum[p * 3] += lx + (tx - lx) * k; sum[p * 3 + 1] += y; sum[p * 3 + 2] += lz + (tz - lz) * k; hits[p]++;
  }
  const positions = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) if (hits[i]) for (let c = 0; c < 3; c++) positions[i * 3 + c] = sum[i * 3 + c] / hits[i];
  // ON A LINE THAT HAS GIVEN WAY (`JOGGERS_LATCH`) ITS WAISTBAND IS LAID ON THE LINE: each of its particles at the angle round
  // her its share of the way along its piece's waist is of the line's quarter (`lineQuarter`, as it was cut), its height as
  // cut, out at the line's reach there and `off` and its ease more. Walked round her outline at its height as the rest is,
  // its front over a bump went round the outline of what is under the line at that height, which spans her front straight
  // across from flank to flank (her belly left out)
  const line = draft.line;
  if (line && line.give > 0 && !isLevel(line)) {
    const waist = new Uint8Array(n);
    for (const o of sewn.openings) if (o.edges.some((e) => e.endsWith(':waist'))) for (const q of o.particles) waist[q] = 1;
    const quarter = { front: lineQuarter(line, false), back: lineQuarter(line, true) }, step = (Math.PI * 2) / line.cols, cols = line.cols, done = new Uint8Array(n);
    const sideOf = new Map<string, number>();
    for (const piece of pieces) { const e = piece.edges.find((q) => q.name === 'waist'); let w = 0; if (e) for (const pt of e.points) w = Math.max(w, Math.abs(pt[0])); sideOf.set(piece.id, w); }
    for (let v = 0; v < sewn.vertexParticle.length; v++) {
      const p = sewn.vertexParticle[v], piece = pieces[sewn.vertexPiece[v]], who = JOGGER_PIECES[piece.id];
      if (!waist[p] || done[p] || !who) continue;
      const hx = who.front ? sewn.uv[v * 2] : -sewn.uv[v * 2], f = Math.min(1, Math.abs(hx) / Math.max(1e-6, sideOf.get(piece.id) ?? 0)), sgn = hx >= 0 ? 1 : -1;
      const th = quarterAngle(who.front ? quarter.front : quarter.back, f), a = who.front ? sgn * th : Math.PI - sgn * th;
      let k = a / step; k = ((k % cols) + cols) % cols;
      const i = Math.floor(k) % cols, j = (i + 1) % cols, t = k - Math.floor(k), R = line.r[i] * (1 - t) + line.r[j] * t + (onShell ? off : L.off + params.ease.waist / (2 * Math.PI));
      const yP = sewn.uv[v * 2 + 1], lift = who.front ? draft.frontLift : null, yW = lift && yP > lift.y0 ? lift.down(f, yP) : yP;
      positions[p * 3] = Math.sin(a) * R; positions[p * 3 + 1] = yW; positions[p * 3 + 2] = line.cz + Math.cos(a) * R;
      // (its extra skin's front on her skin under her belly, not out at the line's reach: an open top over a gap, her
      // skin seen inside it at her 100%, pictured)
      if (onShell && who.front && lineAt) { const [hx2, hz2] = lineAt(f, sgn, yW, off); positions[p * 3] = hx2; positions[p * 3 + 2] = hz2; }
      done[p] = 1;
    }
  }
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

function bindJoggers(body: BodyInput, sewn: SewnGarment, draft: JoggerDraft, placed: Placed, options: { readonly scale: number; readonly offset: readonly [number, number, number] }, only: Uint8Array | null = null): GarmentBinding {
  const n = sewn.count, legs = draft.legs, P = body.positions, nV = P.length / 3;
  // each particle's leg under her crotch (0: over it, or both)
  const legOf = joggerLegs(sewn, draft);
  const out = { count: n, tri: new Uint32Array(n * 3), bary: new Float32Array(n * 3), offset: new Float32Array(n), distance: new Float32Array(n) };
  for (const g of [0, 1, -1] as const) {
    const ids: number[] = [];
    for (let i = 0; i < n; i++) if (legOf[i] === g && (!only || only[i])) ids.push(i);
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

/**
 * ITS EXTRA SKIN ROUND HER CROTCH (FIT 0). Laid by the cloth's rule, the shell there went in and out of her: its four
 * pieces meet under her crotch, the front's crotch is laid between her trunk's outline and her leg's, and in front of her
 * vulva and along the creases of her groin it lay up to a centimetre inside her -- her skin through it in petals, and her
 * bikini at the junction (pictured, and MEASURED in sections of her posed skin and the shell at 0 and 100%). So within
 * `half` of her middle, from `below` under her crotch to `above` over it, the shell is SMOOTHED (Taubin, `passes` a
 * round: no shrinking) and PUT `off` OUT OF HER SKIN (each particle's nearest spot of her, its own leg's under her crotch,
 * and her skin's facing there), `rounds` times, at rest -- and in the room it is laid there as a span (`shellSpans`'s
 * `also`): from the shell round it, never from its own spot of her, which is her vulva's and her groin's folds. GAME TUNING.
 */
export const SHELL_CROTCH = Object.freeze({ below: 0.05, above: 0.07, half: 0.07, rounds: 4, passes: 4 });

/** Which of the shell's particles are round her crotch (`SHELL_CROTCH`): 1 a particle. */
export function shellCrotchZone(positions: ArrayLike<number>, draft: JoggerDraft, Z: typeof SHELL_CROTCH = SHELL_CROTCH): Uint8Array {
  const n = positions.length / 3, out = new Uint8Array(n), legs = draft.legs;
  for (let p = 0; p < n; p++) {
    const x = positions[p * 3] - legs.midX, y = positions[p * 3 + 1];
    if (Math.abs(x) < Z.half && y > legs.crotchY - Z.below && y < legs.crotchY + Z.above) out[p] = 1;
  }
  return out;
}

/** Its waistband's own edge (1 a particle): the opening its pieces' `waist` edges make. */
export function shellWaist(sewn: SewnGarment): Uint8Array {
  const out = new Uint8Array(sewn.count);
  for (const o of sewn.openings) if (o.edges.some((e) => e.endsWith(':waist'))) for (const p of o.particles) out[p] = 1;
  return out;
}

/** The shell round her crotch smoothed and put `off` out of her skin, in place (`SHELL_CROTCH`). */
function clearCrotch(body: BodyInput, sewn: SewnGarment, draft: JoggerDraft, placed: Placed, off: number, zone: Uint8Array, options: { readonly scale: number; readonly offset: readonly [number, number, number] }, area: ShellArea | null, Z: typeof SHELL_CROTCH = SHELL_CROTCH): void {
  const n = sewn.count, X = placed.positions, E = sewn.edges;
  const members: number[] = [];
  for (let p = 0; p < n; p++) if (zone[p]) members.push(p);
  if (!members.length) return;
  const start = new Uint32Array(n + 1);
  for (let e = 0; e + 1 < E.length; e += 2) { start[E[e] + 1]++; start[E[e + 1] + 1]++; }
  for (let i = 0; i < n; i++) start[i + 1] += start[i];
  const at = start.slice(0, n), list = new Uint32Array(start[n]);
  for (let e = 0; e + 1 < E.length; e += 2) { list[at[E[e]]++] = E[e + 1]; list[at[E[e + 1]]++] = E[e]; }
  const next = new Float64Array(members.length * 3);
  for (let r = 0; r < Z.rounds; r++) {
    for (let pass = 0; pass < Z.passes * 2; pass++) {
      const k = pass % 2 === 0 ? 0.5 : -0.53;
      members.forEach((p, i) => {
        const a = start[p], b = start[p + 1];
        for (let c = 0; c < 3; c++) { let m = 0; for (let j = a; j < b; j++) m += X[list[j] * 3 + c]; next[i * 3 + c] = b > a ? X[p * 3 + c] + k * (m / (b - a) - X[p * 3 + c]) : X[p * 3 + c]; }
      });
      members.forEach((p, i) => { for (let c = 0; c < 3; c++) X[p * 3 + c] = next[i * 3 + c]; });
    }
    pushOut(body, sewn, draft, placed, off, zone, options, area);
  }
}

/**
 * HER OPENING'S AREA UNDER ITS EXTRA SKIN (`verts`, 1 a vertex of hers in it; `extra` metres). The room draws her opening's
 * area by a finer mesh of its own (`vulvaMesh.ts`), which stands off the triangles of hers under it -- MEASURED in the room
 * at her 0%, its points from her own there p50 2 mm, p95 6.4, at most 13.8 -- and a shell `off` off those triangles had it
 * through its crotch in a bow of her bikini, at 0 and 100% (pictured; gone with the area undrawn). Over it the shell stands
 * `extra` further off her.
 */
export interface ShellArea { readonly verts: Uint8Array; readonly extra: number }
/** GAME TUNING: how much further off her opening's area its extra skin stands (metres). */
export const SHELL_AREA_EXTRA = 0.008;
/**
 * Each particle's extra stand-off over her opening's area by where it is bound (`ShellArea`), metres, 0 elsewhere -- eased
 * off over `SHELL_AREA_EASE` rounds along the shell's own edges (`edges`, pairs), its most held where it was bound over the
 * area: stepped there, the shell stood in a ledge on her inner thighs where the area ends (pictured at 0 and 100%).
 */
export const SHELL_AREA_EASE = 6;
export function shellAreaExtra(binding: GarmentBinding, area: ShellArea | null, edges: ArrayLike<number> | null = null): Float32Array {
  const n = binding.count, out = new Float32Array(n);
  if (!area) return out;
  const on = new Uint8Array(n);
  for (let p = 0; p < n; p++) if (area.verts[binding.tri[p * 3]] || area.verts[binding.tri[p * 3 + 1]] || area.verts[binding.tri[p * 3 + 2]]) { out[p] = area.extra; on[p] = 1; }
  if (!edges) return out;
  const sum = new Float32Array(n), cnt = new Uint16Array(n);
  for (let r = 0; r < SHELL_AREA_EASE; r++) {
    sum.fill(0); cnt.fill(0);
    for (let e = 0; e + 1 < edges.length; e += 2) { const a = edges[e], b = edges[e + 1]; sum[a] += out[b]; cnt[a]++; sum[b] += out[a]; cnt[b]++; }
    for (let p = 0; p < n; p++) if (!on[p] && cnt[p]) out[p] = Math.max(out[p], sum[p] / cnt[p]);
  }
  return out;
}

/**
 * Each particle `only` marks (all, null) that is nearer her skin than `off`, or in her, put `off` out of her along her skin's
 * facing at the nearest spot of her -- and with `snap`, one further off her as well, brought in to `off`; the binding found.
 */
function pushOut(body: BodyInput, sewn: SewnGarment, draft: JoggerDraft, placed: Placed, off0: number, only: Uint8Array | null, options: { readonly scale: number; readonly offset: readonly [number, number, number] }, area: ShellArea | null = null, snap = false): GarmentBinding {
  const X = placed.positions, P = body.positions, Nb = body.normals, n = sewn.count;
  const b = bindJoggers(body, sewn, draft, placed, options, only), extra = shellAreaExtra(b, area, sewn.edges);
  for (let p = 0; p < n; p++) {
    const off = off0 + extra[p];
    if ((only && !only[p]) || (!snap && b.distance[p] >= off)) continue;
    const t0 = b.tri[p * 3], t1 = b.tri[p * 3 + 1], t2 = b.tri[p * 3 + 2], u = b.bary[p * 3], v = b.bary[p * 3 + 1], w = b.bary[p * 3 + 2];
    let nx = 0, ny = 0, nz = 0;
    if (Nb) { nx = u * Nb[t0 * 3] + v * Nb[t1 * 3] + w * Nb[t2 * 3]; ny = u * Nb[t0 * 3 + 1] + v * Nb[t1 * 3 + 1] + w * Nb[t2 * 3 + 1]; nz = u * Nb[t0 * 3 + 2] + v * Nb[t1 * 3 + 2] + w * Nb[t2 * 3 + 2]; }
    const l = Math.hypot(nx, ny, nz);
    if (!(l > 1e-9)) continue;
    X[p * 3] = u * P[t0 * 3] + v * P[t1 * 3] + w * P[t2 * 3] + (nx / l) * off;
    X[p * 3 + 1] = u * P[t0 * 3 + 1] + v * P[t1 * 3 + 1] + w * P[t2 * 3 + 1] + (ny / l) * off;
    X[p * 3 + 2] = u * P[t0 * 3 + 2] + v * P[t1 * 3 + 2] + w * P[t2 * 3 + 2] + (nz / l) * off;
  }
  return b;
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
  /** Its extra skin (`roomShell.ts`, asked for by `shell`): every particle laid on her outline that far off her, and bound there, and which are round her crotch (`SHELL_CROTCH`); null unasked. */
  readonly shell: { readonly placed: Placed; readonly binding: GarmentBinding; readonly off: number; readonly crotch: Uint8Array; readonly waist: Uint8Array; readonly extra: Float32Array } | null;
  /** Her trunk's girth where its waistband sits, and the waistband's length as cut (metres). */
  readonly waist: { readonly girth: number; readonly cut: number };
  readonly ms: number;
}

/**
 * `latch` (`JOGGERS_LATCH`): cut on its waistband's line -- `inside` how far inside the under-belly leggings' waistband each
 * of `body`'s points is (`bottomCut.hoopInside`), `belly` her belly's share, `ownY` its own level waist's height on her
 * (her 0%'s: on a grown belly her waist and high hip are read on her bump), `legs` her own shape to read her legs off (her
 * 0%'s). What it goes round is then her skin under the line, and its elastic is drawn in to the line's length.
 */
export function tailorJoggers(body: BodyInput, options: { readonly scale: number; readonly offset: readonly [number, number, number]; readonly params?: JoggerParams; readonly measure?: BodyMeasure; readonly latch?: { readonly inside: ArrayLike<number> | null; readonly belly: number; readonly ownY?: number; readonly legs?: BodyInput }; readonly shell?: number; readonly shellArea?: ShellArea | null }): TailoredJoggers {
  const t0 = globalThis.performance?.now() ?? Date.now();
  const params = options.params ?? JOGGERS, whole = options.measure ?? measureBody(body);
  let measure = whole, waistLine: JoggerLine | null = null;
  if (options.latch) {
    const ownY = options.latch.ownY ?? whole.highHip.y + (whole.waist.y - whole.highHip.y) * params.waist;
    waistLine = joggerLine(body, ownY, options.latch.inside, options.latch.belly);
    if (waistLine.covered) {
      let top = -Infinity;
      for (const v of waistLine.y) if (v > top) top = v;
      measure = { ...whole, form: dressForm(waistLine.covered, 0.01, top + 0.03, 0.01) };
    }
  }
  // (her legs off her own shape at her 0% where it is handed in: her belly at 200% hangs 10 cm under her hip joints, and
  // her crotch -- the first level going down where nothing of her crosses her middle -- was read under it; read off her
  // skin under the line, at her side height, where nothing of her is left at her middle -- MEASURED)
  const legs = measureLegs(options.latch?.legs ?? body);
  const draft = draftJoggers(measure, legs, params, waistLine), { meshes, sewn, report } = sewJoggers(draft);
  const placed = placeJoggers(sewn, draft, measure, params, whole.form);
  const binding = bindJoggers(body, sewn, draft, placed, options);
  // (its extra skin: the same particles laid `shell` off her outline, and bound where they lie)
  let shell: TailoredJoggers['shell'] = null;
  if (options.shell !== undefined) {
    const on = placeJoggers(sewn, draft, measure, params, whole.form, options.shell), crotch = shellCrotchZone(on.positions, draft);
    clearCrotch(body, sewn, draft, on, options.shell, crotch, options, options.shellArea ?? null);
    // (and all of it clear of her at rest: under her belly its waistband was laid by her outline, which there is cut
    // under the line, 1.5 cm inside her lower belly at her 100% -- MEASURED in sections, her skin through it in a V)
    pushOut(body, sewn, draft, on, options.shell, null, options, options.shellArea ?? null);
    // (its waistband on her skin all round, `off` off it: laid at the line's reach behind her, it spanned the small of her
    // back 2 to 3 cm off her, and seated its top edge there stood off her in waves -- pictured at her 100 and 200%)
    const waist = shellWaist(sewn);
    pushOut(body, sewn, draft, on, options.shell, waist, options, options.shellArea ?? null, true);
    const bound = bindJoggers(body, sewn, draft, on, options);
    shell = { placed: on, binding: bound, off: options.shell, crotch, waist, extra: shellAreaExtra(bound, options.shellArea ?? null, sewn.edges) };
  }
  let cut = 0;
  for (const piece of draft.pattern.pieces) { const e = piece.edges.find((q) => q.name === 'waist'); if (e) cut += polyLength(e.points); }
  const ms = (globalThis.performance?.now() ?? Date.now()) - t0;
  return { measure, legs, draft, meshes, sewn, report, placed, binding, shell, waist: { girth: waistLine ? waistLine.length : trunkGirth(measure, draft.waistY), cut }, ms };
}
