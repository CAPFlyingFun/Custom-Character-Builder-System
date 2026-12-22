/**
 * WHERE OUR SKIN'S RINGS GO ON HER: the anchors `fit.ts` lays the trunk's template from. Each anchor is a ray from a line
 * inside her (her trunk's middle, her neck's, an arm's or a thigh's bone) out to the first of her skin it meets.
 *  - RING 0, HER HIPS' LINE: round the top of each thigh, a curve through four heights along her thigh (`OWN_LEG_LINE`:
 *    shares of hip-to-ankle past her hip joint, at her hip's side, her front, her inner thigh and under her seat, as a
 *    brief's leg opening is drawn: `bottomCut.legOpenOf`'s form); the gusset's two ends straight across her front's middle
 *    and her back's middle between the two loops, laid on her from inside.
 *  - HER WAIST, a ring level round her trunk's middle (`OWN_WAIST`), a column each way round.
 *  - THE BASE OF HER NECK, a ring round her neck's middle in a plane tilted down at her front (`OWN_NECK`).
 *  - EACH ARMSCYE: the loop round her shoulder the accents tell her arm from her trunk by (`ACCENT_ARMSCYE.fallback`,
 *    fitted on her body file 2026-12-15), its four sides on the hole's four sides: under her arm, the back of her armpit,
 *    over her shoulder, the front of her armpit.
 *  - EACH STUB'S END: a ring round her upper arm above her elbow, round her thigh at mid-thigh.
 * Pure: her points, triangles, limb flags and joints (metres) in, places out.
 */
import { ACCENT_ARMSCYE } from '../accentShapes';
import { SurfaceGrid } from '../gameSkin/surfaceGrid';
import { creaseAcross, walkOn, type HerSurface } from './creases';
import { OWN_BANDS, OWN_SQUARE, bandRuns, creaseFrame, loopShifts, stubRing, type BandLimb, type LimbCrease } from './bands';
import { handHole, headBlocks, OWN_PART, toeColumns, type OwnTemplate } from './template';
import type { HerToes } from './toes';
import { layEar, NOSTRIL, nostrilFrame } from './ear';
import { layTeeth, pocketPoint } from './teeth';
import { FACE_MOUTH } from '../faceRig';

type V3 = [number, number, number];
const sub = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const add = (a: V3, b: V3, s = 1): V3 => [a[0] + b[0] * s, a[1] + b[1] * s, a[2] + b[2] * s];
const dot = (a: V3, b: V3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const unit = (a: V3): V3 => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
const deg = Math.PI / 180;

/**
 * HER HIPS' LINE, by her thigh: how far along her thigh (share of hip-to-ankle past her hip joint) the line runs at each
 * way round it (degrees: 0 her front, 90 the side of her hip, 180 behind, 270 her inner thigh), a smooth periodic curve
 * through them. GAME TUNING (2026-12-20) on her MEASURED crotch (her body file at 0%: down her middle the lowest of her
 * crotch is 0.82 m from the floor; under it her inner thighs touch for 3 cm and then part; her hip joints 0.887): over
 * the side of her hip a centimetre above her hip joint; in front the crease of her groin; at her inner thigh the crease
 * beside her crotch, never lower (a line lower ran between her touching thighs, and the gusset between the two lines was
 * a sliver folded into that crease: pictured); behind, the fold under her seat, rising to the foot of the cleft between
 * her cheeks.
 */
export const OWN_LEG_LINE: readonly (readonly [number, number])[] = Object.freeze([
  [0, 0.0], [90, -0.012], [135, 0.07], [180, 0.115], [225, 0.085], [270, 0.072], [315, 0.04],
].map((p) => Object.freeze(p as [number, number])));
/** Where on a leg's loop its groin corner and its corner under her seat are (degrees round the thigh: 0 front, 90 out). */
export const OWN_LEG_CORNERS = Object.freeze({ front: -20, back: 200 });
/**
 * THE LOOP BY HER CROTCH (between the two corners, under her): not a ray from her thigh's bone -- there her crotch joins
 * her two thighs into one, and a ray from one thigh's bone in toward her middle runs through her and out of the far side of
 * her other hip (MEASURED, pictured) -- but a path laid along the crease beside her crotch and put on the nearest of her
 * skin: from the corner under her seat, by these places (her left; x mirrored for her right), to the corner in her groin.
 * GAME TUNING on her MEASURED crotch (down her middle: the lowest of her crotch 0.82 m at z -0.03 to -0.05; the cleft
 * between her cheeks rising behind it, her vulva in front).
 * ITS TWO MIDDLE PLACES ARE DOWN HER INNER THIGHS' WALLS BESIDE HER OPENING (Joshua, 2026-12-21, of moving the legs' seams out
 * so her lips fit: "yes"): they were in the corners beside her crotch ((0.022, 0.826, -0.06), (0.022, 0.827, -0.025)), and our
 * opening between them was 10 to 12 mm from her split to its edge along her skin, where the room's lips go 28 mm out from it
 * and reached its edge still 13 mm high. MEASURED in sections of her across her crotch: its flat bottom is only 9 mm either
 * side of her middle at z -0.036 (10 to 14 at -0.02), and under it her inner thighs go straight down, 8 to 11 mm from her
 * middle; the room's lips lie down those walls.
 */
export const OWN_CROTCH_PATH: readonly V3[] = Object.freeze([[0.032, 0.835, -0.105], [0.009, 0.801, -0.06], [0.0105, 0.801, -0.025], [0.028, 0.84, 0.005]] as V3[]);
/** Her waist's ring: its height (metres from the floor; her narrowest, MEASURED 1.14 m at 0%) and its row. */
export const OWN_WAIST = Object.freeze({ y: 1.1, row: 12 });
/** The base of her neck: the middle of her neck there (metres), the plane's tilt (degrees, its front lower) its heights are
 *  first read in, and how many waves round her neck the smooth curve through them keeps. */
export const OWN_NECK = Object.freeze({ centre: Object.freeze([0, 1.43, -0.115] as const), tilt: 20, waves: 2 });
/** Where the test piece's stubs ended, and each limb's ring `armHeld` / `legHeld` is held: along her arm (share of
 *  shoulder-to-wrist), along her thigh (share of hip-to-ankle). */
export const OWN_STUB_END = Object.freeze({ arm: 0.42, leg: 0.3 });
/**
 * WHERE HER LIMBS END (2026-12-21): her arm at her wrist joint (1 of shoulder-to-wrist: her hand to be its own part, joined
 * there); her leg at 0.95 of hip-to-ankle, 4 cm over her ankle joint -- under it her shin's skin runs onto the top of her foot
 * in front and her heel behind, the foot's own part to come. A limb's end ring is laid by rays square to its LOWER bone (her
 * forearm, her shin), carried round from the upper bone's frame by the least turn (`limbFrame`'s `wayAt`), so a column runs
 * down the limb on one side of it. GAME TUNING but where MEASURED (her joints at rest: shoulder (0.156, 1.371, -0.116), elbow
 * (0.216, 1.119, -0.096), wrist (0.282, 0.913, -0.037): her forearm 12 degrees off her upper arm; hip (0.103, 0.887,
 * -0.063), knee (0.103, 0.521, -0.083), ankle (0.110, 0.110, -0.129): her left).
 */
export const OWN_LIMB_END = Object.freeze({ arm: 1, leg: 0.95 });
/**
 * HER FEET (2026-12-21): each a tube on from its leg's end ring (4 cm over her ankle joint), down her shin's line to her ankle
 * joint, round a quarter circle of `bend` metres onto her foot's way (level, from her ankle joint toward the root of her toes)
 * and along it to `ahead` metres past the joint at the root of her toes -- her heel the bend's outside, her instep its inside.
 * Each ring by rays square to that path, its columns even round it by length (column 0 where its leg's is); then each column
 * even along its own length on her, all of it held.
 * Its rings are spaced evenly along her HEEL's side of the path (`heel` metres out from it: round the bend, (bend + heel) /
 * bend as far apart as along its middle): spaced along its middle, the bend's 7 rings were 3 cm apart round her heel, and
 * its quads cut across her heel's round in facets, to a point under it (pictured).
 * Her toes are her own, to come. GAME TUNING on her MEASURED foot (her left at rest: ankle joint (0.110, 0.110, -0.129), the
 * joint at her toes' root (0.103, 0.037, 0.003); her foot from z -0.186 (her heel's back) to 0.090 (her big toe's tip), its
 * middle some 3 cm off the floor under her arch): the bend's end 8 cm forward and 8 down from her ankle joint, at 3 cm.
 */
export const OWN_FOOT = Object.freeze({ bend: 0.08, ahead: -0.008, heel: 0.06 });
/** Her toes (`layToes`): each toe's first ring `past` its web (the further of its two: there it is cut free of both its
 *  neighbours), its last ring where it is still `endGirth` of its girth at its first (its tip the rest), `round` rays round its
 *  middle for each ring's middle (`centred`); her big toe's tip as a fan of rays from the middle of each of its columns' ends over
 *  its top and under it; a ring's ray that meets her further than `far` times the ring's middle reach from its middle is taken as
 *  through a gap (out between her toe's skin and its closing, to her sole: MEASURED, a ring of her fourth toe's 35 mm off its
 *  ring) and its point is the nearest of her toe to where that reach puts it. A small toe's rings evenly along its skin (`arc`:
 *  its middle followed `arcStep` at a time, `arcRounds` rounds of its rays' mean a step, to where its reach is under `arcEnd`; see
 *  `layToes`); her little toe's outer side `outerBack` behind its web. GAME TUNING. */
export const OWN_TOES = Object.freeze({ past: 0.002, slant: 0.008, endGirth: 0.75, endGirthSmall: 0.55, round: 24, far: 1.8, saddle: false, arc: true, arcStep: 0.00025, arcEnd: 0.0008, arcRounds: 4, outerBack: 0.006, band: true, lift: { on: true, deep: 0.0005, step: 1, most: 70 } });
/**
 * HER HANDS (2026-12-21; the template's `HandPlan`): her arm's wrist ring turned over her forearm so its column 0 is on her thumb's
 * side (`down`'s `endWay`); her web ring where each finger comes free of the next (every ray round it within `free`, and `web`
 * past her knuckle at the least), three points over each finger's palm side and three over its back; her palm's columns at their
 * share of the way round, by length, from her wrist ring's to her web ring's, laid along her palm's own outline at each ring
 * (`outline` rays round her hand's line), her outline counted off her thumb (within its reach and `thumbClear` of its middle, from
 * `thumbBefore` of its first ring's step before it); each finger's and her thumb's rings by rays square to its bones round the
 * middle of its cross-section (`round` rays), to its tip, a ray on along its last bone (its last ring `tipGap` of a ring's step
 * short of it); her thumb's so from where it comes free of her palm, its first ring the hole in her palm. All held. GAME TUNING
 * but where MEASURED (her left hand at rest: wrist (0.282, 0.913, -0.037), knuckles 0.827 to 0.833 m up, her index finger's
 * front z 0.003 to her little finger's -0.050; her fingers come free 13 to 16 mm past her knuckles).
 */
export const OWN_HAND = Object.freeze({
  web: 0.012, tipGap: 0.6, round: 16, free: 0.022, outline: 360, thumbClear: 0.0015, thumbBefore: 0.5,
  /** its finer grid's laying (`template.ts` `HandFine`): how far from a quad's bilinear mix her hand is looked for, facing within
   *  `gate` (a cosine) of its quad's way; how many rounds it is evened along her and how far each. GAME TUNING. */
  fine: Object.freeze({ reach: 0.012, gate: 0.2, rounds: 8, step: 0.5, phong: 0.75, smooth: 10, slack: 0.0015 }),
});
/** Over how many rings past a limb's held ring its columns come even round it (`trunkAnchors`' `down`). GAME TUNING. */
export const OWN_LIMB_EVEN = 16;
/**
 * HER NECK AND HEAD (2026-12-21; `template.ts` `HeadPlan`), laid by rays, all held:
 *  - THE LINE WHERE HER NECK MEETS HER HEAD, her neck's last ring: a level ray out from her neck's middle line (`OWN_NECK.centre`
 *    to `neckTop`) at each way round her at the height a smooth curve through `jaw` gives (heights MEASURED 2026-12-21 on her
 *    profiles about her neck's middle line, the corner where her throat meets the underside of her jaw: 1.478 m at her front's
 *    middle, 1.484 at 15 degrees, 1.491 at 30, 1.502 at 45, 1.513 at 60; under her ears and round her nape her neck widens into
 *    her head with no corner, and the line is taken where it starts to: GAME TUNING), held 4 mm under the corner in front: a
 *    level ray at the corner's own height runs on along the underside of her jaw to her chin. Even along her skin.
 *  - HER NECK'S RINGS between the trunk's neck ring and that line, each column straight from one to the other and out from her
 *    neck's middle line onto her.
 *  - HER HEAD: each column a path over her from that line to the cap's edge, a ray at each step from a point inside her head
 *    (`low` under her jaw, moving up to `high` in her skull by `highFrom` of the way) at an angle up from it rising evenly to the
 *    cap's (`cap`), and round her: from where the column leaves her neck to its place among her face's columns (crowded to her
 *    front, `t - front sin t` of an even turn t) by `faceFrom` of the way, even round her again from `evenFrom` to the cap. Its
 *    rings along it by length, `face.times` as many a length over her face (between `face.from` and `face.to` in height, eased
 *    over `ease`, on her front by the cosine of the way round her raised to `wide`): her lips, nose and eyes about 4 mm apart, the
 *    underside of her jaw and her scalp further. The first of her skin a ray meets; a hit on her ear (`ear`) passed over, so
 *    the column goes straight across under it as the side of her head is there: the first rays met the roots of her ears and
 *    our skin wrapped up into them in jagged flaps (pictured 2026-12-21). Her ears are parts of their own, to come.
 *  - THE CAP: its edge the head's last ring; inside, a grid laid out harmonic in the plane each ray from `high` meets one metre
 *    over it (a ray up through each point of it), a ray from `high` out to her through each of its points.
 * GAME TUNING but where MEASURED.
 */
export const OWN_HEAD = Object.freeze({
  neckTop: Object.freeze([0, 1.51, -0.104] as const),
  jaw: Object.freeze([[0, 1.474], [15, 1.48], [30, 1.487], [45, 1.497], [60, 1.507], [75, 1.515], [90, 1.52], [120, 1.515], [150, 1.508], [180, 1.505]] as const),
  low: Object.freeze([0, 1.53, -0.09] as const), high: Object.freeze([0, 1.585, -0.075] as const), highFrom: 0.5,
  cap: 60, front: 0.4, faceFrom: 0.25, evenFrom: 0.7,
  face: Object.freeze({ from: 1.49, to: 1.645, ease: 0.012, times: 3, wide: 1 }),
  /** her ears, seen from her side: an ellipse round each (MEASURED 2026-12-21 on her points: z -0.113 to -0.078, y 1.545 to
   *  1.597) and a little more, past `x` out from her middle */
  ear: Object.freeze({ y: 1.571, z: -0.095, ry: 0.032, rz: 0.023, x: 0.055 }),
  /** her nostrils' pits, passed over as her ears are (a box each side, metres: off her middle, up, forward): a column into one was
   *  a few millimetres longer than its neighbours, and every row of it under her nose a few tenths lower than theirs -- streaks
   *  down her lips (MEASURED 2026-12-21: her lips' rows 0.4 to 0.8 mm lower on the columns 4 to 8 mm off her middle; her pits x
   *  3.8 to 8.6 mm, y over 1.5445 m, z 9.2 to 16.7 mm, their walls from 1.5405 m). Her nostrils are cups of their own (`ear.ts`). */
  nostrils: Object.freeze({ x: Object.freeze([0.003, 0.0095] as const), y: Object.freeze([0.04155, 0.051] as const), z: Object.freeze([0.0085, 0.0185] as const), y0: 1.5 }),
  /** her face's finer grids (`HeadPlan.eye`, `.middle`) inset this much of a column and a ring inside their blocks */
  eyeInset: 0.5,
  steps: 400,
  /** a step of a column's rays longer than this (metres) is a JUMP across a hollow the rays see edge on -- into a nostril and
   *  out over her nose's wing, along the underside of her nose -- and is counted this long in the column's length (a jump across
   *  her ear, where rays were passed over, is counted whole: it is her head's side). MEASURED 2026-12-21: her rays' steps over her
   *  face 0.8 to 1.5 mm; the column 6 mm off her middle jumped 12.8 mm out of her nostril, 38 mm of its weighted length more than
   *  its neighbours', and every ring under her nose stood 2 to 4 mm higher on it than on them (her chin and lips in vertical
   *  ridges, pictured) and every ring over it lower. */
  jump: 0.002,
  /** THE SEAM OF HER LIPS (her lips' finer grid, `HeadPlan.middle`'s `lips`): on each of its columns, the most inward of her skin
   *  between rings `from` and `to` (along the column's way out from her head's middle line) with her skin `depth` further out on
   *  both sides of it is her seam there; a row of the grid laid on it (the row nearest it at her middle) and the rows either side
   *  `wall` along her skin from it, the rows over and under spread evenly between, eased to nothing where her seam is shallow and
   *  over the grid's last `edge` columns. Its rows laid by the column's length alone crossed her seam at a slant (our facing 37
   *  degrees off hers along it: MEASURED 2026-12-21, her seam y 1.5185 to 1.5195 m from her middle to 12 mm out, 1.5170 at 18;
   *  shallow by 22). GAME TUNING but where MEASURED. */
  lipSeam: Object.freeze({ from: 9, to: 14, depth: 0.0008, wall: 0.001, edge: 4, even: 2 }),
  /** her lips' rows evened across their columns (`evenedRows`): rounds of [1 2 1] / 4 on each row's heights, and how far (rings)
   *  a point may go along its column to its height. GAME TUNING. */
  rowEven: Object.freeze({ rounds: 3, reach: 0.6 }),
  /** HER MOUTH'S POCKET (`HeadPlan.mouth`, `teeth.ts` `pocketPoint`), behind her lips, from each point of the slit between them:
   *  `depth` straight back (metres), up (her upper lip's) or down (her lower lip's) `open` at its middle (sin(pi f)^`round` of the
   *  way back f, none at the slit and at its far end but `end`, and less toward her mouth's corners as a lens), `wide` wider at
   *  its far end than at the slit. With her teeth and tongue in it (2026-12-21) 4 cm deep, 9 mm open and round 1: at 3 cm, 8 mm
   *  and round 2 (a sin²) it was a narrow slot behind her teeth, her tongue under its floor all but its tip (pictured).
   *  Where her seam is shallow, toward her mouth's corners, her lips' seam row goes on at a height eased from her seam's to her
   *  mouth's corners' (`faceRig.ts` FACE_MOUTH, MEASURED). GAME TUNING. */
  mouth: Object.freeze({ depth: 0.04, open: 0.009, end: 0.0015, wide: 0.15, round: 1 }),
});
/**
 * THE LOOPS ON HER CREASES (Joshua, 2026-12-20: "the hardest areas are the breast, navel, crouch, and any creases like under
 * the arms"; shown her creases found beside our loops, red and blue: "Both, doesn't matter which order"). Each leg's loop and
 * each armscye, laid as above, is moved onto her own crease where she has one (`creases.ts` `creaseAcross`, read on her skin
 * as it is, not bridged: her groin's crease, the fold under each cheek, the crease beside her crotch, the crease where her arm
 * meets her chest and her back) and left where it was laid where she has none (over the side of her hip, over the top of
 * her shoulder). How much it is moved is evened along it over `ease` (metres either side): eased over the finder's own 4 mm,
 * a loop 2 cm off her crease would turn a corner where it began to follow it. Never nearer her middle than `middle` across
 * her (the gusset between the two leg loops: beside her crotch her crease runs into her vulva's). GAME TUNING but where
 * MEASURED: before it, the leg loops lay 12 mm off her crease at the middle (p50) where she has one, 28 at the most; the
 * armscyes 6 to 15, 28 at the most.
 *
 * AN ARMSCYE'S SIDE UNDER HER ARM IS HELD AT THE TOP OF HER ARMPIT, and its move eased from none there to all of it over
 * `armTaper` (metres along it) up its front and its back. Under her arm the finder's "crease" is the valley where her
 * hanging arm meets her side, 15 to 28 mm down it (MEASURED): moved there, the trunk's row under the armhole stood within a
 * millimetre of it and her T-pose drew that quad out 19 times; held with no ease, the move smeared into the held side and
 * sheared her arm's first ring against it (2.9 mm from it, 5.8 times out in her T-pose). With a 4 cm ease (3 and 5 tried):
 * the fold where her arm meets her chest 2.4 and 1.6 mm off its front (p50), 4.1 and 1.7 off its back (15.0 and 11.1, 9.4
 * and 5.8 before); over her shoulder, where she has none, it is carried straight between them, about 1 cm nearer her neck.
 */
export const OWN_ON_CREASE = Object.freeze({ legs: true, arms: true, ease: 0.015, middle: 0.02, armTaper: 0.04 });

/**
 * THE LIMBS WHOSE FIRST RINGS ARE LAID SQUARE ACROSS FROM THEIR LOOP (`bands.ts` `squareRings`, `squareShare`), held there as
 * the trunk is laid again: her arms. NOT HER THIGHS: by her groin's front corner a thigh's first ring lies 14 to 19 mm along its
 * loop (MEASURED 2026-12-21), and walked square there (all of it at the loop's points 1, 2, 27 to 29, half at the corner) her
 * squat drew 15 folds for 8, half of it 12; half of it at those four points alone none fewer and none more (seated 4, squatting
 * 8). Held where they were laid, every ring of them: the same. GAME TUNING but where MEASURED (`OWN_SQUARE`).
 */
export const OWN_RING1_SQUARE = Object.freeze({ limbs: Object.freeze(['armL', 'armR']) as readonly BandLimb[], rings: OWN_SQUARE.rings });

export interface HerSkin {
  /** her points (metres: her feet at y 0, facing +z, +x her left), her triangles, her points' facing */
  readonly pos: ArrayLike<number>; readonly index: ArrayLike<number>; readonly normal?: ArrayLike<number>;
  /** each point: 1 her arm's skin, -1 her leg's, 0 the rest of her */
  readonly limb: ArrayLike<number>;
}
export interface HerJoints {
  readonly hipL: V3; readonly hipR: V3; readonly kneeL: V3; readonly kneeR: V3; readonly ankleL: V3; readonly ankleR: V3;
  readonly shoulderL: V3; readonly shoulderR: V3; readonly elbowL: V3; readonly elbowR: V3; readonly wristL: V3; readonly wristR: V3;
  /** the joint at the root of each foot's toes (her toes' bone's head), for her feet (`OWN_FOOT`) */
  readonly toesL?: V3; readonly toesR?: V3;
  /** each hand's joints, for her hands (`OWN_HAND`) */
  readonly handL?: HerHand; readonly handR?: HerHand;
}
/** A hand's joints: her thumb's four (its root, its middle joints, its end), each finger's four (its knuckle, its two middle
 *  joints, its end) from her index finger to her little finger. */
export interface HerHand {
  readonly thumb: readonly V3[];
  readonly fingers: readonly (readonly V3[])[];
}

/** The first of her skin a ray meets past `from` (Moller-Trumbore over the triangles listed). */
export function firstHit(skin: HerSkin, tris: ArrayLike<number>, o: V3, d: V3, from = 1e-4): V3 | null {
  const P = skin.pos, I = skin.index;
  let best = Infinity;
  for (let k = 0; k < tris.length; k++) {
    const t = tris[k], a = I[t * 3] * 3, b = I[t * 3 + 1] * 3, c = I[t * 3 + 2] * 3;
    const e1: V3 = [P[b] - P[a], P[b + 1] - P[a + 1], P[b + 2] - P[a + 2]], e2: V3 = [P[c] - P[a], P[c + 1] - P[a + 1], P[c + 2] - P[a + 2]];
    const p = cross(d, e2), det = dot(e1, p);
    if (Math.abs(det) < 1e-12) continue;
    const inv = 1 / det, s: V3 = [o[0] - P[a], o[1] - P[a + 1], o[2] - P[a + 2]], u = dot(s, p) * inv;
    if (u < 0 || u > 1) continue;
    const q = cross(s, e1), v = dot(d, q) * inv;
    if (v < 0 || u + v > 1) continue;
    const t2 = dot(e2, q) * inv;
    if (t2 > from && t2 < best) best = t2;
  }
  return Number.isFinite(best) ? add(o, d, best) : null;
}

/** Her triangles whose middle is inside a box and whose points' limb flags pass. */
export function trianglesWhere(skin: HerSkin, keep: (x: number, y: number, z: number, limb: number) => boolean): Uint32Array {
  const P = skin.pos, I = skin.index, out: number[] = [];
  for (let t = 0; t < I.length / 3; t++) {
    const a = I[t * 3], b = I[t * 3 + 1], c = I[t * 3 + 2];
    const x = (P[a * 3] + P[b * 3] + P[c * 3]) / 3, y = (P[a * 3 + 1] + P[b * 3 + 1] + P[c * 3 + 1]) / 3, z = (P[a * 3 + 2] + P[b * 3 + 2] + P[c * 3 + 2]) / 3;
    const l = Math.abs(skin.limb[a]) >= Math.abs(skin.limb[b]) ? (Math.abs(skin.limb[a]) >= Math.abs(skin.limb[c]) ? skin.limb[a] : skin.limb[c]) : Math.abs(skin.limb[b]) >= Math.abs(skin.limb[c]) ? skin.limb[b] : skin.limb[c];
    if (keep(x, y, z, l)) out.push(t);
  }
  return Uint32Array.from(out);
}

/** A hand's point's digit (`layFine`): 0..3 her fingers from her index finger, 4 her thumb, -1 her palm. */
export const handDigit = (template: OwnTemplate) => (v: number): number => { const c = template.col[v]; return c === 64 || (c >= 48 && c < 54) ? 4 : c >= 60 && c < 64 ? c - 60 : c >= 24 && c < 48 ? Math.floor((c - 24) / 6) : -1; };
/** A foot's point's toe (`layFine`, `template.ts` `ToePlan`): 0 her big toe (its tube and its tip) .. 4 her little toe, -1 her
 *  foot, her forefoot and the web between her toes. */
export const toeDigit = (template: OwnTemplate, web: number) => {
  // (a coarse point's toe by its column -- her web ring's columns are its toe's first ring's; her forefoot's rings under it are
  // none of them; a fine point's by its coarse quad's corners that have one: a quad of her forefoot's alone none (-1, laid on her
  // skin as it is, her toes not cut apart), a quad of one toe's that toe (its forefoot's last quads up to its first ring too),
  // the forefoot's quad over a cleft's top none (on her groove there, as she is: a flat sheet roofing the cleft stood up in a
  // fin where two toes' first rings are at different places along her foot -- pictured), the web across a cleft where it ends
  // -2, laid on no skin of hers: the quad's bilinear sheet, evened. By its nearest corner, the points of a tube's first quads near its web ring
  // went to her skin as it is, which there is the groove over the cleft, and stood up in fins; and the web's points went to
  // the two toes' sides, which it spans: pictured, the fine lay from below)
  const { cols, first } = toeColumns(), ends = [...first.slice(1), first[first.length - 1] + 4], R = template.refined;
  const ofWeb = new Map<number, number>(); cols.forEach((cs, s) => cs.forEach((c) => ofWeb.set(c, s)));
  const coarse = (v: number): number => {
    const p = template.part[v], c = template.col[v]; if (p !== OWN_PART.toesL && p !== OWN_PART.toesR) return -1;
    if (template.ring[v] < web) return -1; if (template.ring[v] === web) return ofWeb.get(c) ?? -1; if (c >= 100) return 0;
    for (let s = 0; s < first.length; s++) if (c >= first[s] && c < ends[s]) return s; return -1;
  };
  return (v: number): number => {
    if (!R || R.a[v] < 0) return coarse(v);
    const all = [R.a[v], R.b[v], R.c[v], R.d[v]].map(coarse), d = all.filter((x) => x >= 0);
    if (!d.length) return -1;
    if (d.every((x) => x === d[0])) return d[0];
    return all.some((x) => x < 0) ? -1 : -2;
  };
};

/**
 * A TOE'S MIDDLE FOR A PLACE ON IT (`layFine`'s `digits.centre`): the nearest point of its fitted line (its last point, the tip's
 * own, left out); past the line's end less half the toe's thickness, that point -- a tip's points are taken out from a middle
 * inside its round end. Its forefoot's quads have none (they are laid on her foot as before). GAME TUNING.
 */
export function toeCentres(foot: HerToes, template: OwnTemplate, web: number): (v: number, d: number, p: V3) => V3 | null {
  const lines = foot.toes.map((t) => { const l = t.line.slice(0, -1), len = [0]; for (let i = 1; i < l.length; i++) len.push(len[i - 1] + Math.hypot(...sub(l[i], l[i - 1]))); return { l, len, back: Math.max(0.002, t.thick / 2) }; });
  const R = template.refined, onToe = (v: number) => template.ring[v] >= web;
  return (v, d, p) => {
    if (R && R.a[v] >= 0 ? ![R.a[v], R.b[v], R.c[v], R.d[v]].every(onToe) : !onToe(v)) return null;
    const L = lines[d]; if (!L || L.l.length < 2) return null;
    let best = Infinity, at = 0;
    for (let i = 0; i + 1 < L.l.length; i++) {
      const a = L.l[i], ab = sub(L.l[i + 1], a), ll = dot(ab, ab) || 1e-12, t = Math.max(0, Math.min(1, dot(sub(p, a), ab) / ll)), q = add(a, ab, t), e = Math.hypot(...sub(p, q));
      if (e < best) { best = e; at = L.len[i] + t * Math.sqrt(ll); }
    }
    const end = L.len[L.len.length - 1] - L.back;
    const s = Math.min(at, end);
    let i = 0; while (i < L.l.length - 2 && L.len[i + 1] < s) i++;
    const ab = sub(L.l[i + 1], L.l[i]), seg = Math.hypot(...ab) || 1e-12;
    return add(L.l[i], ab, (s - L.len[i]) / seg);
  };
}

/** A toe's fine point between her forefoot's last ring and her toes' web ring (`layFine`'s `band`): its share of the way to the
 *  web ring (its coarse quad's corners on that ring, weighed as its bilinear mix weighs them); -1 for any other point.
 *  `OWN_TOES.band`. */
export const toeBand = (template: OwnTemplate, web: number) => {
  const R = template.refined, on = OWN_TOES.band && !(typeof process !== 'undefined' && process.env?.OWN_TOE_BAND === '0');
  return (v: number): number => {
    if (!on || !R || R.a[v] < 0 || (template.part[v] !== OWN_PART.toesL && template.part[v] !== OWN_PART.toesR)) return -1;
    const cs = [R.a[v], R.b[v], R.c[v], R.d[v]], rs = cs.map((c) => template.ring[c]);
    if (!rs.includes(web) || !rs.includes(web - 1) || rs.some((r) => r !== web && r !== web - 1)) return -1;
    const u = R.u[v], w = R.v[v], ws = [(1 - u) * (1 - w), u * (1 - w), u * w, (1 - u) * w];
    return rs.reduce((acc, r, k) => acc + (r === web ? ws[k] : 0), 0);
  };
};

/**
 * A PART'S FINER GRID (`template.ts` `HandFine`, `ToePlan.fine`), laid between its coarse points as they were put (`at`): each fine
 * point of the part `part` (a hand, a foot, her toes) at its coarse quad's bilinear mix, taken to the nearest of her hand (`on`'s triangles `tris`) facing the quad's way
 * within `OWN_HAND.fine.reach`, then evened along her skin `fine.rounds` times (each toward the middle of its neighbours on its
 * quads, square to her facing, `fine.step` of the way) and taken to her again. Her surface is read SMOOTH between her points
 * (`fine.phong`: her facing at her three points mixed, Phong's way): taken to her flat triangles, our quads, finer than hers,
 * crossed the edges between them and drew her facets in a sawtooth (pictured 2026-12-21, flat-shaded).
 */
export function layFine(template: OwnTemplate, parts: number | readonly number[], at: (v: number) => V3, on: HerSkin, tris: ArrayLike<number>, digits?: { readonly of: (v: number) => number; readonly count: number; readonly centre?: (v: number, d: number, p: V3) => V3 | null; readonly band?: (v: number) => number }, tune: Partial<typeof OWN_HAND.fine> = {}, free?: { readonly on: HerSkin; readonly tris: ArrayLike<number> }): Map<number, V3> {
  const partSet = new Set<number>(typeof parts === 'number' ? [parts] : parts);
  const R = template.refined!, F = { ...OWN_HAND.fine, ...tune }, n = template.count, ours: number[] = [], out = new Map<number, V3>();
  for (let v = 0; v < n; v++) if (R.a[v] >= 0 && partSet.has(template.part[v])) ours.push(v);
  // her skin evened and read smooth (`smoothedOf`): the part's, and where `free` is given (her feet as they are, her toes not cut
  // apart), that for the part's points of no digit -- her forefoot's and the web between her toes, which lie in her clefts' ends
  const smoothedOf = (on: HerSkin, tris: ArrayLike<number>, rounds: number) => {
    const sub3 = Uint32Array.from(Array.from(tris).flatMap((t) => [on.index[t * 3], on.index[t * 3 + 1], on.index[t * 3 + 2]]));
    // her hand evened first (`fine.smooth` rounds of Taubin's, shrink-free), and its facing worked out again: where her fingers are
    // cut apart her skin stands in spikes at the top of each cut (`herHands.mts`), and at 1 mm our skin took them (pictured)
    // (her points at one place are one: her mesh is cut along her picture's seams, and evened apart the two sides of a seam came
    // apart in cracks -- pictured -- as the way along her skin was cut there, below)
    const Pn = Float64Array.from(on.pos), nv = Pn.length / 3, one = new Map<string, number>(), canon = new Int32Array(nv).fill(-1);
    for (let k = 0; k < sub3.length; k++) { const v = sub3[k]; if (canon[v] >= 0) continue; const key = `${Math.round(on.pos[v * 3] * 1e6)},${Math.round(on.pos[v * 3 + 1] * 1e6)},${Math.round(on.pos[v * 3 + 2] * 1e6)}`; const c = one.get(key); if (c === undefined) { one.set(key, v); canon[v] = v; } else canon[v] = c; }
    const copies: number[] = []; for (let v = 0; v < nv; v++) if (canon[v] >= 0 && canon[v] !== v) copies.push(v);
    if (rounds > 0) {
      const nbH: Set<number>[] = [];
      for (let k = 0; k < sub3.length; k += 3) for (let s = 0; s < 3; s++) { const a = canon[sub3[k + s]], b = canon[sub3[k + ((s + 1) % 3)]]; if (a === b) continue; (nbH[a] ??= new Set()).add(b); (nbH[b] ??= new Set()).add(a); }
      const used = nbH.map((x, i) => (x ? i : -1)).filter((i) => i >= 0);
      for (let r = 0; r < rounds * 2; r++) {
        const f = r % 2 ? -0.53 : 0.5, next = Float64Array.from(Pn);
        for (const i of used) { let x = 0, y = 0, z = 0; for (const j of nbH[i]) { x += Pn[j * 3]; y += Pn[j * 3 + 1]; z += Pn[j * 3 + 2]; } const m = nbH[i].size; next[i * 3] += f * (x / m - Pn[i * 3]); next[i * 3 + 1] += f * (y / m - Pn[i * 3 + 1]); next[i * 3 + 2] += f * (z / m - Pn[i * 3 + 2]); }
        Pn.set(next);
      }
      for (const v of copies) { const c = canon[v]; Pn[v * 3] = Pn[c * 3]; Pn[v * 3 + 1] = Pn[c * 3 + 1]; Pn[v * 3 + 2] = Pn[c * 3 + 2]; }
    }
    const N = new Float64Array(nv * 3);
    for (let k = 0; k < sub3.length; k += 3) {
      const a = canon[sub3[k]] * 3, b = canon[sub3[k + 1]] * 3, c = canon[sub3[k + 2]] * 3, u: V3 = [Pn[b] - Pn[a], Pn[b + 1] - Pn[a + 1], Pn[b + 2] - Pn[a + 2]], w: V3 = [Pn[c] - Pn[a], Pn[c + 1] - Pn[a + 1], Pn[c + 2] - Pn[a + 2]], n3 = cross(u, w);
      for (const i of [a, b, c]) { N[i] += n3[0]; N[i + 1] += n3[1]; N[i + 2] += n3[2]; }
    }
    for (const v of copies) { const c = canon[v]; N[v * 3] = N[c * 3]; N[v * 3 + 1] = N[c * 3 + 1]; N[v * 3 + 2] = N[c * 3 + 2]; }
    for (let i = 0; i < nv; i++) { const l = Math.hypot(N[i * 3], N[i * 3 + 1], N[i * 3 + 2]) || 1; N[i * 3] /= l; N[i * 3 + 1] /= l; N[i * 3 + 2] /= l; }
    return { Pn, N, sub3, canon, copies, surf: new SurfaceGrid(Pn, sub3) };
  };
  // (her skin as it is, where `free` gives it, not evened: it was not cut, and evened it lost the grooves between her toes' roots
  // over her foot -- pictured, her forefoot a smooth dome over our toes)
  const S0 = smoothedOf(on, tris, F.smooth), { Pn, N, sub3, canon, surf } = S0, S1 = free ? smoothedOf(free.on, free.tris, 0) : null;
  // EACH FINGER'S POINTS ARE TAKEN TO HER HAND LESS HER OTHER FINGERS (and her thumb's less her fingers): her fingers lie against
  // one another, the sides she was cut apart along a millimetre apart and facing each other, and a point beside the top of a cut
  // went over to the next finger's side and back, ring by ring -- a flap of our finger stood out between two of hers (pictured;
  // MEASURED, the side column of her ring finger's first ring 1.3 to 2.7 mm in and out of its neighbours). Which finger a
  // triangle of hers is: the digit of the nearest of our coarse points to it ALONG HER SKIN (her fingers are cut apart, so the
  // way from one finger's side to the next goes round by her web). Told by her bone lines instead, her fingers' sides, which
  // lie off them, went to the wrong finger (pictured: her right index finger's side in folds).
  // (her toes the same, each on its own toe: `toeDigit`)
  const digitOf = (v: number): number => (digits ? digits.of(v) : -1);
  const surfFor: (SurfaceGrid | null)[] = Array.from({ length: digits?.count ?? 0 }, () => null);
  if (digits) {
    // (her points' graph over her hand, each edge its length; our coarse points the seeds, each at the nearest of her points)
    const adj = new Map<number, Map<number, number>>(), link = (a0: number, b0: number) => {
      const a = canon[a0], b = canon[b0]; if (a === b) return; const l = Math.hypot(Pn[a * 3] - Pn[b * 3], Pn[a * 3 + 1] - Pn[b * 3 + 1], Pn[a * 3 + 2] - Pn[b * 3 + 2]); let m = adj.get(a); if (!m) adj.set(a, (m = new Map())); m.set(b, l);
    };
    for (let k = 0; k < sub3.length; k += 3) for (let s = 0; s < 3; s++) { const a = sub3[k + s], b = sub3[k + ((s + 1) % 3)]; link(a, b); link(b, a); }
    const dist = new Map<number, number>(), label = new Map<number, number>(), heap: [number, number][] = [];
    const push = (d: number, v: number) => { heap.push([d, v]); let i = heap.length - 1; while (i > 0) { const p = (i - 1) >> 1; if (heap[p][0] <= heap[i][0]) break; [heap[p], heap[i]] = [heap[i], heap[p]]; i = p; } };
    const pop = (): [number, number] => { const top = heap[0], last = heap.pop()!; if (heap.length) { heap[0] = last; let i = 0; for (;;) { const l = 2 * i + 1, r = l + 1; let m = i; if (l < heap.length && heap[l][0] < heap[m][0]) m = l; if (r < heap.length && heap[r][0] < heap[m][0]) m = r; if (m === i) break; [heap[m], heap[i]] = [heap[i], heap[m]]; i = m; } } return top; };
    for (let v = 0; v < n; v++) {
      if (!partSet.has(template.part[v]) || R.a[v] >= 0) continue;
      const p = at(v), h = surf.closest(p[0], p[1], p[2], F.reach); if (!h) continue;
      const corners = [surf.index[h.tri * 3], surf.index[h.tri * 3 + 1], surf.index[h.tri * 3 + 2]], w = [h.u, h.v, h.w], seed0 = corners[w.indexOf(Math.max(...w))]; const seed = canon[seed0];
      if (!dist.has(seed) || dist.get(seed)! > 0) { dist.set(seed, 0); label.set(seed, digitOf(v)); push(0, seed); }
    }
    while (heap.length) {
      const [d, v] = pop(); if (d > dist.get(v)!) continue;
      for (const [u, l] of adj.get(v) ?? []) { const e = d + l; if (e < (dist.get(u) ?? Infinity)) { dist.set(u, e); label.set(u, label.get(v)!); push(e, u); } }
    }
    for (let d = 0; d < surfFor.length; d++) {
      const keep: number[] = [];
      for (let k = 0; k < sub3.length; k += 3) { const ls = [label.get(canon[sub3[k]]) ?? -1, label.get(canon[sub3[k + 1]]) ?? -1, label.get(canon[sub3[k + 2]]) ?? -1]; if (ls.some((x) => x === d || x === -1)) keep.push(sub3[k], sub3[k + 1], sub3[k + 2]); }
      surfFor[d] = new SurfaceGrid(Pn, Uint32Array.from(keep));
    }
  }
  // each coarse quad's way out: its diagonals' cross, turned the way her skin faces at its middle
  const wayOf = new Map<string, V3>();
  const quadWay = (v: number): V3 => {
    const k = `${R.a[v]},${R.b[v]},${R.c[v]},${R.d[v]}`, had = wayOf.get(k); if (had) return had;
    const A = at(R.a[v]), B = at(R.b[v]), C = at(R.c[v]), D = at(R.d[v]);
    let w = unit(cross(sub(C, A), sub(D, B)));
    const mid: V3 = [(A[0] + B[0] + C[0] + D[0]) / 4, (A[1] + B[1] + C[1] + D[1]) / 4, (A[2] + B[2] + C[2] + D[2]) / 4], h = surf.closest(mid[0], mid[1], mid[2], F.reach);
    if (h && dot(w, [surf.faceNormal[h.tri * 3], surf.faceNormal[h.tri * 3 + 1], surf.faceNormal[h.tri * 3 + 2]]) < 0) w = add([0, 0, 0], w, -1);
    wayOf.set(k, w); return w;
  };
  const P = new Float64Array(n * 3), Nf = new Float64Array(n * 3), mine = new Uint8Array(n);
  // A TOE'S ROOT BEHIND ITS FIRST RING (`digits.band`: its share of the way from her forefoot's last ring, 0, to the web ring, 1):
  // laid on her skin as she is toward her forefoot and as her toe is cut (a toe's own point) or where it was put (the forefoot's
  // quad over a cleft's top) toward its toe, the two mixed (a smoothstep of the share). Her toes are cut apart from each two's web
  // on, a few millimetres behind our first ring, and each toe's first ring at a cleft stands on its side in the cleft, 1 to 6 mm
  // under her skin as she is there (MEASURED 2026-12-21): laid all on her toes as cut, a toe's root went down into the cleft
  // behind its first ring and the quad over the cleft's top stayed on her groove, a pocket at each cleft's top -- the notch;
  // laid all on her skin as she is, a step across the root of each small toe where it met its first ring (both pictured).
  const toHer = (v: number, x: number, y: number, z: number, way: V3): boolean => {
    const s = digits?.band ? digits.band(v) : -1;
    if (s < 0 || !S1) return toHerAs(v, x, y, z, way, digitOf(v));
    const t = s * s * (3 - 2 * s), d0 = digitOf(v);
    if (!toHerAs(v, x, y, z, way, -1)) return toHerAs(v, x, y, z, way, d0 >= 0 ? d0 : -2);
    const a: V3 = [P[v * 3], P[v * 3 + 1], P[v * 3 + 2]], na: V3 = [Nf[v * 3], Nf[v * 3 + 1], Nf[v * 3 + 2]];
    if (!toHerAs(v, x, y, z, way, d0 >= 0 ? d0 : -2)) { P.set(a, v * 3); Nf.set(na, v * 3); return true; }
    for (let k = 0; k < 3; k++) { P[v * 3 + k] = a[k] + t * (P[v * 3 + k] - a[k]); Nf[v * 3 + k] = na[k] + t * (Nf[v * 3 + k] - na[k]); }
    const l = Math.hypot(Nf[v * 3], Nf[v * 3 + 1], Nf[v * 3 + 2]) || 1; for (let k = 0; k < 3; k++) Nf[v * 3 + k] /= l;
    return true;
  };
  function toHerAs(v: number, x: number, y: number, z: number, way: V3, d: number): boolean {
    // (its own finger's skin unless that is further than the nearest of all of her by `fine.slack`: where her fingers were cut
    // apart and the cut's side was not closed she has a hole, and a point there went to the far side of its own finger)
    const mineG = d >= 0 ? surfFor[d] : null;
    // (a point of two digits -- a toes' web -- on no skin of hers: where it was put, facing its quad's way)
    if (d === -2) { P[v * 3] = x; P[v * 3 + 1] = y; P[v * 3 + 2] = z; Nf[v * 3] = way[0]; Nf[v * 3 + 1] = way[1]; Nf[v * 3 + 2] = way[2]; return true; }
    // (a point of no digit on her skin as it is, where that is given: `free`)
    const onFree = d < 0 && !!S1, base = onFree ? S1!.surf : surf, NN = onFree ? S1!.N : N, PP = onFree ? S1!.Pn : Pn;
    const hAll = base.closest(x, y, z, F.reach, way, F.gate), hOwn = mineG ? mineG.closest(x, y, z, F.reach, way, F.gate) : null;
    let g = base, h = hAll;
    if (mineG && hOwn && (!hAll || Math.sqrt(hOwn.d2) <= Math.sqrt(hAll.d2) + F.slack)) { g = mineG; h = hOwn; }
    if (!h) { g = mineG ?? base; h = g.closest(x, y, z, F.reach); }
    if (!h) { P[v * 3] = x; P[v * 3 + 1] = y; P[v * 3 + 2] = z; return false; }
    const c = [g.index[h.tri * 3], g.index[h.tri * 3 + 1], g.index[h.tri * 3 + 2]], b = [h.u, h.v, h.w];
    let px = h.x, py = h.y, pz = h.z, nx = g.faceNormal[h.tri * 3], ny = g.faceNormal[h.tri * 3 + 1], nz = g.faceNormal[h.tri * 3 + 2];
    if (F.phong > 0) {
      // her facing at her three points mixed, and the point taken to each one's tangent plane and those mixed (Phong)
      let qx = 0, qy = 0, qz = 0, mx = 0, my = 0, mz = 0;
      for (let k = 0; k < 3; k++) {
        const i = c[k] * 3, ax = NN[i], ay = NN[i + 1], az = NN[i + 2], d = (h.x - PP[i]) * ax + (h.y - PP[i + 1]) * ay + (h.z - PP[i + 2]) * az;
        qx += b[k] * (h.x - d * ax); qy += b[k] * (h.y - d * ay); qz += b[k] * (h.z - d * az); mx += b[k] * ax; my += b[k] * ay; mz += b[k] * az;
      }
      px = h.x + F.phong * (qx - h.x); py = h.y + F.phong * (qy - h.y); pz = h.z + F.phong * (qz - h.z);
      const l = Math.hypot(mx, my, mz) || 1; if ((mx * nx + my * ny + mz * nz) / l > 0) { nx = mx / l; ny = my / l; nz = mz / l; }
    }
    P[v * 3] = px; P[v * 3 + 1] = py; P[v * 3 + 2] = pz; Nf[v * 3] = nx; Nf[v * 3 + 1] = ny; Nf[v * 3 + 2] = nz;
    return true;
  };
  for (const v of ours) {
    mine[v] = 1;
    const u = R.u[v], w = R.v[v], A = at(R.a[v]), B = at(R.b[v]), C = at(R.c[v]), D = at(R.d[v]);
    const m = [0, 1, 2].map((c) => (1 - u) * (1 - w) * A[c] + u * (1 - w) * B[c] + u * w * C[c] + (1 - u) * w * D[c]) as V3;
    // (a digit with a middle -- a toe: each fine point started out from it, as far as its quad's corners stand from it, and taken
    // to her facing that way. A toe's coarse quads are a quarter of the way round it, and a point at their bilinear mix stood a
    // third of the way in to its middle: taken to the nearest of her facing its quad's way, it went to the far side or the
    // closing, and her small toes were crumpled -- pictured)
    const d = digitOf(v), mid = d >= 0 && digits?.centre ? digits.centre(v, d, m) : null;
    if (mid) {
      const ws = [(1 - u) * (1 - w), u * (1 - w), u * w, (1 - u) * w], r = [A, B, C, D].reduce((acc, q, k) => { const c = digits!.centre!([R.a[v], R.b[v], R.c[v], R.d[v]][k], d, q); return acc + ws[k] * (c ? Math.hypot(...sub(q, c)) : 0); }, 0);
      const out = sub(m, mid), l = Math.hypot(...out);
      if (l > 1e-6 && r > 0) { const way = add([0, 0, 0], out, 1 / l), q = add(mid, way, r); toHer(v, q[0], q[1], q[2], way); continue; }
    }
    toHer(v, m[0], m[1], m[2], quadWay(v));
  }
  // (its neighbours over its hand's quads; a coarse neighbour is held where it was put)
  const nb: number[][] = []; for (const v of ours) nb[v] = [];
  for (let q = 0; q < template.quadPart.length; q++) {
    if (!partSet.has(template.quadPart[q])) continue;
    for (let s = 0; s < 4; s++) { const a = template.quads[q * 4 + s], b = template.quads[q * 4 + ((s + 1) % 4)]; if (mine[a] && !nb[a].includes(b)) nb[a].push(b); if (mine[b] && !nb[b].includes(a)) nb[b].push(a); }
  }
  const pt = (v: number): V3 => (mine[v] ? [P[v * 3], P[v * 3 + 1], P[v * 3 + 2]] : at(v));
  // (a point on an open edge of ours -- a foot's end ring, where her toes are her own -- is not evened: its neighbours are all on
  // one side of it, and evened it was drawn in from the edge, the edge in teeth; pictured)
  const used = new Map<string, number>();
  for (let q = 0; q < template.quads.length; q += 4) for (let k = 0; k < 4; k++) { const a = template.quads[q + k], b = template.quads[q + ((k + 1) % 4)], key = a < b ? `${a},${b}` : `${b},${a}`; if (mine[a] || mine[b]) used.set(key, (used.get(key) ?? 0) + 1); }
  const open = new Uint8Array(n); for (const [key, c] of used) if (c === 1) for (const v of key.split(',').map(Number)) open[v] = 1;
  for (let round = 0; round < F.rounds; round++) {
    const next = Float64Array.from(P);
    for (const v of ours) {
      if (open[v]) continue;
      const list = nb[v].filter((u) => Number.isFinite(pt(u)[0])); if (!list.length) continue;
      const m = list.reduce((s, u) => add(s, pt(u), 1 / list.length), [0, 0, 0] as V3), p = pt(v), nf: V3 = [Nf[v * 3], Nf[v * 3 + 1], Nf[v * 3 + 2]];
      const d = sub(m, p), t = sub(d, add([0, 0, 0], nf, dot(d, nf)));
      next[v * 3] = p[0] + F.step * t[0]; next[v * 3 + 1] = p[1] + F.step * t[1]; next[v * 3 + 2] = p[2] + F.step * t[2];
    }
    for (const v of ours) toHer(v, next[v * 3], next[v * 3 + 1], next[v * 3 + 2], [Nf[v * 3], Nf[v * 3 + 1], Nf[v * 3 + 2]]);
  }
  for (const v of ours) out.set(v, [P[v * 3], P[v * 3 + 1], P[v * 3 + 2]]);
  if (typeof process !== 'undefined' && process.env?.OWN_DEBUG_FINE) { let nanC = 0, nanP = 0; for (const v of ours) { if (!Number.isFinite(P[v * 3])) nanP++; if ([R.a[v], R.b[v], R.c[v], R.d[v]].some((c) => !Number.isFinite(at(c)[0]))) nanC++; } console.log(`layFine ${[...partSet]}: ${ours.length} points, ${nanP} not laid, ${nanC} with a corner not laid`); }
  return out;
}

/** A limb's frame: its line, and the way round it (0 her front, +90 its outer side) as a direction. */
function limbFrame(top: V3, mid: V3, end: V3, outward: number) {
  const line = sub(end, top), len = Math.hypot(...line), dir = unit(sub(mid, top));
  const f = unit(sub([0, 0, 1], add([0, 0, 0], dir, dir[2])));
  const oRaw: V3 = [outward, 0, 0], o = unit(sub(sub(oRaw, add([0, 0, 0], dir, dot(oRaw, dir))), add([0, 0, 0], f, dot(oRaw, f))));
  const lineDir = unit(line);
  const midAt = dot(sub(mid, top), line) / dot(line, line);
  // the lower bone's frame: the upper's turned onto it by the least turn (about their cross, by the angle between them)
  const dir2 = unit(sub(end, mid)), axis = cross(dir, dir2), sn = Math.hypot(...axis), cs = dot(dir, dir2);
  const k = sn > 1e-9 ? ([axis[0] / sn, axis[1] / sn, axis[2] / sn] as V3) : ([1, 0, 0] as V3);
  const turn = (v: V3): V3 => { const kv = cross(k, v), kd = dot(k, v); return [0, 1, 2].map((i) => v[i] * cs + kv[i] * sn + k[i] * kd * (1 - cs)) as V3; };
  const f2 = turn(f), o2 = turn(o);
  return {
    len,
    /** the point on the line at `along` (past the top along the line itself; between top and mid, mid and end, the bones) */
    at(along: number): V3 {
      if (along <= 0) return add(top, lineDir, along * len);
      if (along <= midAt) return add(top, sub(mid, top), along / midAt);
      return add(mid, sub(end, mid), Math.min(1, (along - midAt) / (1 - midAt)));
    },
    way(t: number): V3 { return unit(add(add([0, 0, 0], f, Math.cos(t)), o, Math.sin(t))); },
    /** the way round at `along`: the upper bone's to its joint, the lower bone's past it */
    wayAt(along: number, t: number): V3 { return along <= midAt ? this.way(t) : unit(add(add([0, 0, 0], f2, Math.cos(t)), o2, Math.sin(t))); },
    /** the way round (radians) a place is from the line at `along`, in that place's frame (`wayAt`'s) */
    wayOfAt(p: V3, along: number): number { const d = sub(p, this.at(along)), a = along <= midAt ? f : f2, b = along <= midAt ? o : o2; return Math.atan2(dot(d, b), dot(d, a)); },
    /** the way round (radians) a place is from the line at `along` */
    wayOf(p: V3, along: number): number { const d = sub(p, this.at(along)); return Math.atan2(dot(d, o), dot(d, f)); },
  };
}

/**
 * A closed loop of points (`hits`, on her), moved onto her crease where she has one (`OWN_ON_CREASE`), its points laid again
 * evenly along the line it now follows between each two of its `corners` (indices kept, each at its own share along it).
 */
function loopOnCrease(hits: V3[], corners: number[], toward: (p: V3) => V3, crease: HerSurface, creaseGrid: SurfaceGrid, onSkin: SurfaceGrid, middle: number, pinned?: readonly [number, number], taper = 0): { hits: V3[]; line?: Omit<LimbCrease, 'limb' | 'toward' | 'reach' | 'corners'> } {
  const f = creaseAcross(crease, hits, toward, {}, creaseGrid), K = f.off.length, step = Math.hypot(f.base[3] - f.base[0], f.base[4] - f.base[1], f.base[5] - f.base[2]) || 0.002;
  const base = (k: number): V3 => [f.base[k * 3], f.base[k * 3 + 1], f.base[k * 3 + 2]];
  // each loop point's share along the line it was laid on, and the line's length
  const old = [0]; for (let i = 1; i <= hits.length; i++) old.push(old[i - 1] + Math.hypot(...sub(hits[i % hits.length], hits[i - 1])));
  // a run of the loop held where it was laid (`pinned`: from one of its points to another): a leg's by her crotch, laid along
  // the crease there over her crotch bridged (`OWN_CROTCH_PATH`) -- moved onto the creases of her crotch as she is, the two
  // loops came together under the cleft between her cheeks and the gusset between them was torn there (pictured)
  const held = (k: number) => { if (!pinned) return false; const sh = f.share[k], a = old[pinned[0]] / old[hits.length], b = old[pinned[1] % hits.length || hits.length] / old[hits.length]; return a <= b ? sh >= a && sh <= b : sh >= a || sh <= b; };
  // where she has a crease (followed half and more) its place; across a stretch where she has none, the offset carried
  // straight from the crease's place at one end to its place at the other (dropped back to the line as laid, it turned a
  // corner where she stops having one: pictured, the front of her hip and of her armpit)
  const strong = Array.from(f.weight, (w, k) => w >= 0.5 || held(k));
  if (!Array.from(f.weight, (w, k) => w >= 0.5 && !held(k)).some(Boolean)) return { hits };
  const off = Float64Array.from(f.off, (x, k) => (held(k) ? 0 : x));
  for (let k = 0; k < K; k++) {
    if (strong[k]) continue;
    let a = k, b = k, da = 0, db = 0;
    while (!strong[(a - 1 + K) % K] && da < K) { a = (a - 1 + K) % K; da++; }
    while (!strong[(b + 1) % K] && db < K) { b = (b + 1) % K; db++; }
    const A = (a - 1 + K) % K, B = (b + 1) % K, u = (da + 1) / (da + db + 2);
    off[k] = f.off[A] + u * (f.off[B] - f.off[A]);
  }
  const P: V3[] = [];
  for (let k = 0; k < K; k++) {
    if (held(k)) { P.push(base(k)); continue; }
    if (strong[k]) { P.push([f.at[k * 3], f.at[k * 3 + 1], f.at[k * 3 + 2]]); continue; }
    const b0 = base(k), q: V3 = [b0[0] + f.across[k * 3] * off[k], b0[1] + f.across[k * 3 + 1] * off[k], b0[2] + f.across[k * 3 + 2] * off[k]];
    const h = creaseGrid.closest(q[0], q[1], q[2], 0.03);
    P.push(h ? [h.x, h.y, h.z] : q);
  }
  // its move off the line as laid, evened along it (a bell over `ease` either side), so that where it starts and stops
  // following her crease it turns no corner
  const reach = Math.max(1, Math.round(OWN_ON_CREASE.ease / step)), Q: V3[] = [];
  // and, with a `taper`, none of it on the run held and from none to all of it over `taper` (metres along it) beside that run
  const toHeld = new Float64Array(K).fill(Infinity);
  if (pinned) {
    for (let k = 0; k < K; k++) if (held(k)) toHeld[k] = 0;
    for (let round = 0; round < 2; round++) for (let k = 0; k < 2 * K; k++) { const i = k % K, j = (k - 1 + K) % K; toHeld[i] = Math.min(toHeld[i], toHeld[j] + step); }
    for (let round = 0; round < 2; round++) for (let k = 2 * K - 1; k >= 0; k--) { const i = k % K, j = (k + 1) % K; toHeld[i] = Math.min(toHeld[i], toHeld[j] + step); }
  }
  const taperAt = (k: number) => { if (!(taper > 0) || !pinned) return 1; const u = Math.min(1, toHeld[k] / taper); return u * u * (3 - 2 * u); };
  for (let k = 0; k < K; k++) {
    const d: V3 = [0, 0, 0]; let c = 0;
    for (let q = -reach; q <= reach; q++) {
      const kk = (k + q + K) % K, g = Math.exp(-(((2 * q) / reach) ** 2)), b0 = base(kk);
      for (let i = 0; i < 3; i++) d[i] += g * (P[kk][i] - b0[i]);
      c += g;
    }
    const b0 = base(k), t = taperAt(k);
    let p: V3 = [b0[0] + (t * d[0]) / c, b0[1] + (t * d[1]) / c, b0[2] + (t * d[2]) / c];
    // never nearer her middle than `middle`, where it was laid further off it
    if (Math.abs(p[0]) < middle && Math.abs(b0[0]) >= Math.abs(p[0])) p = [Math.sign(b0[0] || 1) * Math.min(Math.abs(b0[0]), middle), p[1], p[2]];
    Q.push(p);
  }
  // the new line's length
  const cum = [0]; for (let k = 1; k <= K; k++) cum.push(cum[k - 1] + Math.hypot(...sub(Q[k % K], Q[k - 1])));
  const atShare = (s: number): V3 => {
    const want = (((s % 1) + 1) % 1) * cum[K]; let k = 1; while (k < K && cum[k] < want) k++;
    const u = (want - cum[k - 1]) / Math.max(1e-12, cum[k] - cum[k - 1]), A = Q[k - 1], B = Q[k % K];
    return [A[0] + u * (B[0] - A[0]), A[1] + u * (B[1] - A[1]), A[2] + u * (B[2] - A[2])];
  };
  // the corners at their own shares (the new line's share of the step the corner was at), the rest even between them
  const shareOf = (i: number) => { const s = old[i] / old[hits.length], k = Math.min(K - 1, Math.round(s * K)); return cum[k] / cum[K]; };
  const cs = corners.map(shareOf), out: V3[] = new Array(hits.length), shares = new Float64Array(hits.length);
  for (let c = 0; c < corners.length; c++) {
    const i0 = corners[c], i1 = c + 1 < corners.length ? corners[c + 1] : corners[0] + hits.length, s0 = cs[c], s1 = c + 1 < corners.length ? cs[c + 1] : cs[0] + 1;
    for (let i = i0; i < i1; i++) { const s = s0 + ((s1 - s0) * (i - i0)) / (i1 - i0); out[i % hits.length] = atShare(s); shares[i % hits.length] = ((s % 1) + 1) % 1; }
  }
  // how much it follows her crease, each step (`bands.ts`): her crease's weight there, none on a run held, evened along it as
  // its move is, and from none beside a held run to all of it over `OWN_BANDS.taper` (and its move's own `taper`)
  const raw = Float64Array.from(f.weight, (w, k) => (held(k) ? 0 : w)), follow = new Float64Array(K);
  const bandT = (k: number) => { if (!pinned) return 1; const u = Math.min(1, toHeld[k] / OWN_BANDS.taper); return u * u * (3 - 2 * u); };
  for (let k = 0; k < K; k++) {
    let s = 0, c = 0;
    for (let q = -reach; q <= reach; q++) { const g = Math.exp(-(((2 * q) / reach) ** 2)); s += g * raw[(k + q + K) % K]; c += g; }
    follow[k] = Math.min(1, s / c) * taperAt(k) * bandT(k);
  }
  const line = new Float64Array(K * 3); Q.forEach((p, k) => line.set(p, k * 3));
  // put on the skin our skin is laid on (her crotch bridged)
  return {
    hits: out.map((p) => { const h = onSkin.closest(p[0], p[1], p[2], 0.05); return h ? [h.x, h.y, h.z] as V3 : p; }),
    line: { line, cum: Float64Array.from(cum), follow, shares },
  };
}

/** Each loop point's stub's first ring's distance from it, as the trunk was laid without the islands (`natural`). */
function reachOf(ref: V3[], ring1: ArrayLike<number>, natural: ArrayLike<number>): Float64Array {
  return Float64Array.from(ref, (p, k) => { const v = ring1[k] * 3; return Math.hypot(natural[v] - p[0], natural[v + 1] - p[1], natural[v + 2] - p[2]); });
}

/**
 * A limb's loop moved onto her trunk and its stub's first ring held down the limb where the loop follows her crease
 * (`bands.ts` `bandShift`), each walked from its place on her crease's line across her skin.
 */
function shiftLoop(c: LimbCrease, loop: ArrayLike<number>, rings: readonly ArrayLike<number>[], skin: HerSkin, grid: SurfaceGrid, put: (v: number, p: V3 | null) => void, natural: ArrayLike<number>, hold = false) {
  const ring1 = rings[0];
  if (!skin.normal) throw new Error('trunkAnchors: her points\' facing is wanted to walk across her skin');
  const surface = { pos: skin.pos, index: skin.index, normal: skin.normal }, fr = creaseFrame(c, surface, grid);
  const specs = bandRuns(c), shifts = loopShifts(c, specs, surface, grid);
  for (let k = 0; k < loop.length; k++) {
    const at = fr.at(c.shares[k]), a = walkOn(surface, grid, at.p, at.across, at.along, -shifts[k]);
    put(loop[k], [a.x, a.y, a.z]);
    // where the loop is moved, its stub's first ring held where it lay without the islands (left free, it went with the loop:
    // a stub's columns are evened from the loop down); held at an island's ends, square across a corner of the loop, it
    // sheared against the ring's next point and folded seated and squatting (MEASURED 2026-12-20)
    const v = ring1[k] * 3;
    // (laid square across from its loop, `OWN_RING1_SQUARE`: held where it was laid so, all round, and its next rings)
    if (hold) for (const ring of rings) { const w = ring[k] * 3; put(ring[k], [natural[w], natural[w + 1], natural[w + 2]]); }
    else if (shifts[k] > 0) put(ring1[k], [natural[v], natural[v + 1], natural[v + 2]]);
  }
}

/** The stub's rings held under a moved loop: its first; laid square (`OWN_RING1_SQUARE`), its first `rings`. */
function heldRings(t: OwnTemplate, limb: BandLimb, square: boolean): number[][] {
  const out = [stubRing(t, limb)];
  if (square) for (let r = 2; r <= OWN_RING1_SQUARE.rings; r++) out.push(stubRing(t, limb, r));
  return out;
}

/** The loop's way round (degrees) at each of its points: a leg's, from her groin corner round her hip to under her seat, then back by her crotch. */
export function legLoopWays(outer: number, inner: number): number[] {
  const { front, back } = OWN_LEG_CORNERS, out: number[] = [];
  for (let k = 0; k < outer; k++) out.push(front + ((back - front) * k) / outer);
  for (let k = 0; k < inner; k++) out.push(back + ((front + 360 - back) * k) / inner);
  return out;
}
/** An armscye's way round (degrees) at each of its points: under her arm from the front corner, up the back, over her shoulder, down the front. */
export function armLoopWays(dc: number, dr: number): number[] {
  const out: number[] = [];
  for (let k = 0; k < dc; k++) out.push(315 - (90 * k) / dc);
  for (let k = 0; k < dr; k++) out.push(225 - (90 * k) / dr);
  for (let k = 0; k < dc; k++) out.push(135 - (90 * k) / dc);
  for (let k = 0; k < dr; k++) out.push(45 - (90 * k) / dr);
  return out;
}
/** The least-squares sum of a mean and `waves` waves round (cos k t, sin k t) through (radians, value) samples, read at radians. */
export function fourier(samples: readonly (readonly [number, number])[], waves: number): (t: number) => number {
  const K = 1 + 2 * waves, A = Array.from({ length: K }, () => new Float64Array(K)), b = new Float64Array(K);
  const basis = (t: number) => { const f = [1]; for (let k = 1; k <= waves; k++) f.push(Math.cos(k * t), Math.sin(k * t)); return f; };
  for (const [t, y] of samples) { const f = basis(t); for (let i = 0; i < K; i++) { b[i] += f[i] * y; for (let j = 0; j < K; j++) A[i][j] += f[i] * f[j]; } }
  // Gauss-Jordan
  const c = Array.from(b);
  for (let i = 0; i < K; i++) {
    let p = i; for (let r = i + 1; r < K; r++) if (Math.abs(A[r][i]) > Math.abs(A[p][i])) p = r;
    [A[i], A[p]] = [A[p], A[i]]; [c[i], c[p]] = [c[p], c[i]];
    const d = A[i][i] || 1e-12;
    for (let r = 0; r < K; r++) { if (r === i) continue; const f = A[r][i] / d; for (let j = i; j < K; j++) A[r][j] -= f * A[i][j]; c[r] -= f * c[i]; }
  }
  const w = c.map((x, i) => x / (A[i][i] || 1e-12));
  return (t: number) => basis(t).reduce((s, f, i) => s + f * w[i], 0);
}

/** A smooth periodic curve through (degrees, value) points (Catmull-Rom), read at radians. */
function periodic(points: readonly (readonly [number, number])[]): (t: number) => number {
  const P = [...points].sort((a, b) => a[0] - b[0]), n = P.length;
  return (t: number) => {
    const d = (((t / deg) % 360) + 360) % 360;
    let i = n - 1; for (let k = 0; k < n; k++) if (P[k][0] <= d) i = k;
    const a = P[(i - 1 + n) % n], b = P[i], c = P[(i + 1) % n], e = P[(i + 2) % n];
    const span = (((c[0] - b[0]) % 360) + 360) % 360 || 360, f = ((((d - b[0]) % 360) + 360) % 360) / span;
    const m1 = (c[1] - a[1]) / 2, m2 = (e[1] - b[1]) / 2, f2 = f * f, f3 = f2 * f;
    return (2 * f3 - 3 * f2 + 1) * b[1] + (f3 - 2 * f2 + f) * m1 + (-2 * f3 + 3 * f2) * c[1] + (f3 - f2) * m2;
  };
}
const legAlong = periodic(OWN_LEG_LINE);
const armAlong = (t: number) => { const c = ACCENT_ARMSCYE.fallback; return c[0] + c[1] * Math.cos(t) + c[2] * Math.sin(t) + c[3] * Math.cos(2 * t) + c[4] * Math.sin(2 * t) + c[5] * Math.cos(3 * t) + c[6] * Math.sin(3 * t); };

export interface Anchored {
  /** each limb's crease, where its loop follows one (`bands.ts`) */
  readonly creases?: readonly LimbCrease[];
  /** three numbers a template point, NaN where free */
  readonly anchors: Float64Array;
  /** each point: 1 where its anchor only shapes the membrane and is let go once the template lies on her (her waist) */
  readonly soft: Uint8Array;
  /** how many rays found no skin (each left free) */
  readonly missed: number;
}

/**
 * Points EVEN ALONG HER SKIN on a run of rays: `at(s)` a ray's hit for its parameter (an angle) or null; `edges + 1`
 * parameters from `s0` to `s1` at equal lengths along the run of hits (`dense` rays an edge found first), each hit again.
 */
export function evenRun(at: (s: number) => V3 | null, s0: number, s1: number, edges: number, dense = 16): { s: number[]; p: (V3 | null)[] } {
  const m = edges * dense, ss: number[] = [], len: number[] = [];
  let last: V3 | null = null, sum = 0;
  for (let i = 0; i <= m; i++) {
    const s = s0 + ((s1 - s0) * i) / m, p = at(s);
    if (!p) continue;
    if (last) sum += Math.hypot(p[0] - last[0], p[1] - last[1], p[2] - last[2]);
    ss.push(s); len.push(sum); last = p;
  }
  const outS: number[] = [];
  for (let k = 0; k <= edges; k++) {
    if (ss.length < 2) { outS.push(s0 + ((s1 - s0) * k) / edges); continue; }
    const want = (sum * k) / edges;
    let j = 1; while (j < len.length - 1 && len[j] < want) j++;
    const f = len[j] > len[j - 1] ? (want - len[j - 1]) / (len[j] - len[j - 1]) : 0;
    outS.push(ss[j - 1] + (ss[j] - ss[j - 1]) * Math.min(1, Math.max(0, f)));
  }
  outS[0] = s0; outS[edges] = s1;
  return { s: outS, p: outS.map(at) };
}

/**
 * The trunk template's anchors on her. With `bands.natural` (the template as laid from these anchors without them: each
 * point's place), each limb's loop is moved onto her trunk where it follows her crease and its stub's first ring held where
 * it lay (`bands.ts`), and each limb's crease is handed back.
 */
export function trunkAnchors(template: OwnTemplate, skin: HerSkin, J: HerJoints, crease?: HerSurface, bands?: { readonly natural: ArrayLike<number>; readonly square?: readonly BandLimb[] }, hands?: HerSkin, herToes?: { readonly skin: HerSkin; readonly feet: readonly HerToes[]; readonly toe: ArrayLike<number> }): Anchored {
  const n = template.count, anchors = new Float64Array(n * 3).fill(NaN), soft = new Uint8Array(n), plan = template.plan, L = template.loops;
  const creases: LimbCrease[] = [];
  let missed = 0;
  const put = (v: number, p: V3 | null) => { if (!p) { missed++; if (typeof process !== 'undefined' && process.env?.OWN_DEBUG) console.log('missed', template.part[v], template.ring[v], template.col[v]); return; } anchors[v * 3] = p[0]; anchors[v * 3 + 1] = p[1]; anchors[v * 3 + 2] = p[2]; };
  const notArm = trianglesWhere(skin, (_x, y, _z, l) => l < 0.5 && y > 0.6 && y < 1.6);
  const legTris = trianglesWhere(skin, (_x, y, _z, l) => l < 0.5 && y > 0.45 && y < 1.05);
  const armTris = trianglesWhere(skin, (x, y) => y > 0.95 && y < 1.6 && Math.abs(x) > 0.04);
  // (past the held rings: her arm's own skin down to her wrist, her legs' and her trunk's down to her ankles)
  const foreTris = trianglesWhere(skin, (_x, y, _z, l) => l >= 0.5 && y > 0.7 && y < 1.6);
  const shinTris = trianglesWhere(skin, (_x, y, _z, l) => l < 0.5 && y > 0.03 && y < 1.05);
  // a limb's ring held where the test piece's stub ended (`TrunkPlan.armHeld`, `legHeld`); a stub with nothing past it, its end
  const heldRing = (limb: BandLimb, end: ArrayLike<number>): ArrayLike<number> => {
    const arm = limb === 'armL' || limb === 'armR', R = arm ? plan.armRings : plan.legRings, H = arm ? plan.armHeld : plan.legHeld;
    return H !== undefined && H < R ? stubRing(template, limb, H) : end;
  };
  // A LIMB PAST ITS HELD RING: each ring by rays square to its bone, its columns coming EVEN ROUND IT (by length along that
  // ring, column 0 where it was) over `OWN_LIMB_EVEN` rings: at the held ring they are where her loop put them, 9 to 16 degrees apart round her thigh (her
  // crotch's run of the loop sparser than her groin's), and carried straight down they drew the front of her shin in strips a
  // third as wide as its back (pictured 2026-12-21). The rings between, SOFT (they shape the membrane, then are let go:
  // `fit.ts`), each by rays at its share of the way down the bone and of the way from the held ring's ways to the end's: a
  // membrane alone between the held ring and the end ring 34 rings on (55 cm of leg, 7 cm round) drew in toward the bone at
  // its middle, as a long tube between two rings does, and laid on the nearest of her from there its points were in no order
  // round her shin (MEASURED 2026-12-21: a column's way round her shin jumping 100 degrees and more from ring to ring between her
  // knee and her ankle, the skin there crumpled).
  const down = (limb: BandLimb, end: ArrayLike<number>, ways: number[], f: ReturnType<typeof limbFrame>, tris: Uint32Array, endWay?: number) => {
    const arm = limb === 'armL' || limb === 'armR', R = arm ? plan.armRings : plan.legRings, H = (arm ? plan.armHeld : plan.legHeld) ?? R;
    const a0 = arm ? OWN_STUB_END.arm : OWN_STUB_END.leg, a1 = arm ? OWN_LIMB_END.arm : OWN_LIMB_END.leg, K = ways.length;
    // (her triangles about each ring's height, for its rays: `OWN_LIMB_BAND` either side)
    const ys = Float64Array.from(tris, (t) => (skin.pos[skin.index[t * 3] * 3 + 1] + skin.pos[skin.index[t * 3 + 1] * 3 + 1] + skin.pos[skin.index[t * 3 + 2] * 3 + 1]) / 3);
    const near = (y: number) => Uint32Array.from(Array.from(tris).filter((_, i) => Math.abs(ys[i] - y) < 0.06));
    // (unwrapped, the way the loop runs round)
    const un = [ways[0]]; for (let k = 1; k < K; k++) { let d = ways[k] - ways[k - 1]; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI; un.push(un[k - 1] + d); }
    const turn = Math.sign(un[K - 1] - un[0]) || 1;
    // (with `endWay`, column 0 turned round the limb as it goes down, from where its loop put it to that way at its end)
    let toTurn = 0; if (endWay !== undefined) { toTurn = endWay - un[0]; while (toTurn > Math.PI) toTurn -= 2 * Math.PI; while (toTurn < -Math.PI) toTurn += 2 * Math.PI; }
    for (let r = H + 1; r <= R; r++) {
      const ring = r === R ? end : stubRing(template, limb, r), share = (r - H) / (R - H), along = a0 + (a1 - a0) * share, o = f.at(along), band = near(o[1]);
      const hit = (t: number) => firstHit(skin, band, o, f.wayAt(along, t)), first = un[0] + toTurn * share * share * (3 - 2 * share), shift = first - un[0];
      // even round THIS ring, by length along it (column 0 where it was, or turned)
      const even = evenRun(hit, first, first + turn * 2 * Math.PI, K).s, e = Math.min(1, (r - H) / OWN_LIMB_EVEN), toEven = e * e * (3 - 2 * e);
      for (let k = 0; k < K; k++) { const v = ring[k], b = un[k] + shift; put(v, hit(b + toEven * (even[k] - b))); if (r < R) soft[v] = 1; }
    }
  };
  // A FOOT (`OWN_FOOT`): its path from its leg's end ring's middle down to her ankle joint, round the bend, along her foot
  const layFoot = (limb: BandLimb, legWays: number[], f: ReturnType<typeof limbFrame>, ankle: V3, toes: V3, outward: number) => {
    const F = plan.footRings!, K = legWays.length, FT = OWN_FOOT, part = limb === 'legL' ? OWN_PART.footL : OWN_PART.footR;
    const S = f.at(OWN_LIMB_END.leg), d1 = unit(sub(ankle, S)), d2 = unit([toes[0] - ankle[0], 0, toes[2] - ankle[2]]);
    const nRaw = sub(d2, add([0, 0, 0], d1, dot(d2, d1))), nb = unit(nRaw), Phi = Math.acos(Math.max(-1, Math.min(1, dot(d1, d2)))), C = add(ankle, nb, FT.bend);
    const E = add(C, add(add([0, 0, 0], nb, -Math.cos(Phi)), d1, Math.sin(Phi)), FT.bend), last = dot(sub(toes, E), d2) + FT.ahead;
    const l0 = Math.hypot(...sub(ankle, S)), l1 = FT.bend * Phi;
    // (the rings even along her heel's side: round the bend a length of the path is (bend + heel) / bend of it there)
    const grow = (FT.bend + FT.heel) / FT.bend, heelTotal = l0 + l1 * grow + Math.max(0, last);
    const lengthAt = (u: number) => (u <= l0 ? u : u <= l0 + l1 * grow ? l0 + (u - l0) / grow : u - l1 * grow + l1);
    // the path's point, way and frame at a length along it (the leg's end ring's frame, turned with the path about the bend's axis)
    const axis = unit(cross(d1, nb)), turnBy = (v: V3, a: number): V3 => { const c = Math.cos(a), s2 = Math.sin(a), kv = cross(axis, v), kd = dot(axis, v); return [0, 1, 2].map((i) => v[i] * c + kv[i] * s2 + axis[i] * kd * (1 - c)) as V3; };
    const at = (len: number): { p: V3; turn: number } => {
      if (len <= l0) return { p: add(S, d1, len), turn: 0 };
      if (len <= l0 + l1) { const a = (len - l0) / FT.bend; return { p: add(C, add(add([0, 0, 0], nb, -Math.cos(a)), d1, Math.sin(a)), FT.bend), turn: a }; }
      return { p: add(E, d2, len - l0 - l1), turn: Phi };
    };
    // (on her toes as cut apart, where they are given: `herToes`)
    const on = herToes?.skin ?? skin, footTris = trianglesWhere(on, (x, y, _z, l) => l < 0.5 && y < 0.22 && x * outward > 0.02);
    const un = [legWays[0]]; for (let k = 1; k < K; k++) { let d = legWays[k] - legWays[k - 1]; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI; un.push(un[k - 1] + d); }
    const turn = Math.sign(un[K - 1] - un[0]) || 1;
    const rings: ArrayLike<number>[] = [limb === 'legL' ? L.legEndL : L.legEndR], hits: (V3 | null)[][] = [];
    for (let r = 1; r <= F; r++) {
      rings.push(r === F ? (limb === 'legL' ? L.footEndL : L.footEndR) : footRing(part, r, K));
      const { p, turn: a } = at(lengthAt((heelTotal * r) / F)), hit = (t: number) => firstHit(on, footTris, p, turnBy(f.wayAt(OWN_LIMB_END.leg, t), a));
      const even = evenRun(hit, un[0], un[0] + turn * 2 * Math.PI, K).s;
      hits.push(even.slice(0, K).map(hit));
    }
    // EACH COLUMN EVEN ALONG ITS LENGTH ON HER, from its leg's end to the root of her toes, and held there: laid by the rays
    // alone her instep's rings were 4 to 8 mm apart where her heel's are 19; let go (soft) the membrane's relaxing drew the
    // columns off her heel round each ring, 21 to 26 mm apart there and 9 elsewhere (MEASURED 2026-12-21, 12 as laid), and her
    // heel stood in facets from behind and below (pictured beside her own)
    for (let k = 0; k < K; k++) {
      const v0 = rings[0][k], line: V3[] = [[anchors[v0 * 3], anchors[v0 * 3 + 1], anchors[v0 * 3 + 2]], ...hits.map((h) => h[k] as V3)];
      if (line.some((q) => !q || !Number.isFinite(q[0]))) { for (let r = 1; r <= F; r++) put(rings[r][k], hits[r - 1][k]); continue; }
      const len = [0]; for (let i = 1; i < line.length; i++) len.push(len[i - 1] + Math.hypot(...sub(line[i], line[i - 1])));
      for (let r = 1, j = 0; r <= F; r++) {
        const want = (len[F] * r) / F; while (j < F - 1 && len[j + 1] < want) j++;
        const u = (want - len[j]) / Math.max(1e-12, len[j + 1] - len[j]), q = add(line[j], sub(line[j + 1], line[j]), u), h = r < F ? grid.closest(q[0], q[1], q[2], 0.02) : null;
        put(rings[r][k], r === F ? line[F] : h ? [h.x, h.y, h.z] : q);
      }
    }
    if (plan.toes) {
      if (!herToes) throw new Error('trunkAnchors: her toes want her toes as cut apart (`herToes`)');
      layToes(limb, rings[F], on, footTris, herToes.feet[limb === 'legL' ? 0 : 1], herToes.toe, limb === 'legL' ? 0 : 5);
    }
    // its finer grid (`FootFine`) and its toes' (`ToePlan.fine`), between the coarse points as laid (`layFine`; each toe on its own)
    if (template.refined && plan.footFine) {
      const laid = (v: number): V3 => [anchors[v * 3], anchors[v * 3 + 1], anchors[v * 3 + 2]];
      const freeTris = herToes ? trianglesWhere(skin, (x, y, _z, l) => l < 0.5 && y < 0.22 && x * outward > 0.02) : undefined;
      const toeMid = herToes ? toeCentres(herToes.feet[limb === 'legL' ? 0 : 1], template, plan.toes!.web) : undefined;
      for (const [v, q] of layFine(template, plan.toes?.fine ? [part, limb === 'legL' ? OWN_PART.toesL : OWN_PART.toesR] : part, laid, on, footTris, plan.toes?.fine ? { of: toeDigit(template, plan.toes!.web), count: 5, centre: toeMid, band: toeBand(template, plan.toes!.web) } : undefined, typeof process !== 'undefined' && process.env?.OWN_FOOT_TUNE ? JSON.parse(process.env.OWN_FOOT_TUNE) : {}, freeTris ? { on: skin, tris: freeTris } : undefined)) put(v, q);
    }
  };
  // HER TOES (`template.ts` `ToePlan`, `toes.ts`), each a tube of its own on her toes as cut apart: each toe's rings round its
  // middle line (`HerToe.line`) from `OWN_TOES.past` past the further of its two webs (where it is free of both neighbours) to
  // short of its tip, each ring's points by rays from the middle of its cross-section, even round it by length, from its inner
  // side over its top (`TOE_RING`: the web ring's columns over her foot run from her foot's inner edge outward), its first ring
  // the web ring's; her big toe's tip as a fan of rays; her forefoot's rings between her foot's end ring and the web ring, each
  // column's ray turned from its end ring's way to its web ring's.
  const layToes = (limb: BandLimb, endRing: ArrayLike<number>, on: HerSkin, footTris: Uint32Array, foot: HerToes, toeOf: ArrayLike<number>, first0: number) => {
    const TP = plan.toes!, part = limb === 'legL' ? OWN_PART.toesL : OWN_PART.toesR, W = TP.web, R = TP.rings, TS = OWN_TOES, { cols, first } = toeColumns();
    const at = (v: number): V3 => [anchors[v * 3], anchors[v * 3 + 1], anchors[v * 3 + 2]];
    const label = new Map<string, number>(); for (let v = 0; v < template.count; v++) { if (template.part[v] !== part) continue; const k = `${template.ring[v]},${template.col[v]}`; if (!label.has(k)) label.set(k, v); }
    const pt = (r: number, c: number): number => { if (r === 0) return endRing[c]; const v = label.get(`${r},${c}`); if (v === undefined) throw new Error(`layToes: no toe point ${r}/${c}`); return v; };
    // (each toe's rays meet its own skin and closing and her foot's, never the next toe's: rounded, two toes' closed sides can
    // cross, and a ray from the middle of her little toe met her fourth toe's side a millimetre off -- MEASURED, its rings drawn
    // in to a point)
    const ownTris = foot.toes.map((_, s) => Uint32Array.from(Array.from(footTris).filter((t) => [0, 1, 2].every((k) => { const x = toeOf[on.index[t * 3 + k]]; return x < 0 || x === first0 + s; }))));
    const toeGrid = ownTris.map((t) => new SurfaceGrid(on.pos, Uint32Array.from(Array.from(t).flatMap((k) => [on.index[k * 3], on.index[k * 3 + 1], on.index[k * 3 + 2]]))));
    const mine: V3[][] = foot.toes.map(() => []); for (let i = 0; i < on.pos.length / 3; i++) { const k = toeOf[i] - first0; if (k >= 0 && k < foot.toes.length) mine[k].push([on.pos[i * 3], on.pos[i * 3 + 1], on.pos[i * 3 + 2]]); }
    const way = foot.frame.way, out = foot.frame.across, along = (p: V3) => dot(sub(p, foot.frame.origin), way);
    const frameOn = (u: V3): [V3, V3] => { const D = unit(sub([0, 1, 0], add([0, 0, 0], u, u[1]))), A0 = sub(out, add([0, 0, 0], u, dot(out, u))); return [D, unit(sub(A0, add([0, 0, 0], D, dot(A0, D))))]; };
    // (the middle of its cross-section square to u round o: the mean of `round` rays, taken back onto the plane)
    const centred = (o: V3, u: V3, D: V3, A: V3, ray: (o: V3, d: V3) => V3 | null): V3 => {
      let m: V3 = [0, 0, 0], n = 0;
      for (let k = 0; k < TS.round; k++) { const a = (2 * Math.PI * k) / TS.round, h = ray(o, add(add([0, 0, 0], D, Math.cos(a)), A, Math.sin(a))); if (!h) continue; m = add(m, h, 1); n++; }
      if (n < TS.round / 2) return o;
      m = add([0, 0, 0], m, 1 / n); return add(m, u, -dot(sub(m, o), u));
    };
    const lastRing: V3[][] = [];
    foot.toes.forEach((toe, s) => {
      const ray = (o: V3, d: V3) => firstHit(on, ownTris[s], o, unit(d));
      // (its way along it from its fitted line alone, not the last step to its tip's point, which turned the last ring's plane
      // back along her toe: MEASURED, its rays met her 10 mm behind the ring before it)
      const line = toe.line, len = [0]; for (let i = 1; i < line.length; i++) len.push(len[i - 1] + Math.hypot(...sub(line[i], line[i - 1])));
      const L = len[len.length - 1], fitted = line.length - 2;
      const pointAt = (x: number): { o: V3; u: V3 } => { let i = 0; while (i < line.length - 2 && len[i + 1] < x) i++; const k = Math.min(i, fitted - 1); return { o: add(line[i], unit(sub(line[i + 1], line[i])), Math.min(x, L) - len[i]), u: unit(sub(line[k + 1], line[k])) }; };
      // (where along its line it is free of both its neighbours)
      // ITS FIRST RING (the web ring's) AT ITS WEBS: its side toward each neighbour `past` that pair's web, so the web between
      // two toes is a quad across their cleft where it ends (her big toe's other side and her little toe's at its one web). At
      // the further of its two webs all round, each two toes' rings were apart by the length between their webs, and the quad
      // between them stood up in the gap as a fin (pictured).
      // (her little toe's outer side `outerBack` further back than its web: it has no neighbour there, its round side runs on into her
      // foot's outer edge from 5 to 8 mm behind its web, where the crease under it is -- MEASURED on her, both feet; its first ring
      // upright at its web cut its round side across the middle, her foot's 3 mm quads over its back half and its own 1 mm ones
      // crumpled into its front -- pictured)
      const aIn0 = (s > 0 ? foot.webs[s - 1] : foot.webs[s]) + TS.past, aOut0 = s < foot.webs.length ? foot.webs[s] + TS.past : aIn0 - TS.outerBack;
      const aIn = Math.max(aIn0, aOut0 - TS.slant), aOut = Math.max(aOut0, aIn0 - TS.slant);
      const wide = Math.min(0.04, Math.max(0.008, toe.width)), h0 = unit(add(add([0, 0, 0], out, wide), way, aOut - aIn));
      let n0 = unit(cross(h0, [0, 1, 0])); if (dot(n0, way) < 0) n0 = add([0, 0, 0], n0, -1);
      let x0 = 0; while (x0 < L && along(pointAt(x0).o) < (aIn + aOut) / 2) x0 += 0.0005;
      // (each plane's middle the middle of her toe's own points within a millimetre of it, where there are enough: its fitted line
      // ran out of her right little toe a millimetre past its first ring, and its rings' rays met her foot 4 cm off -- MEASURED)
      const own = mine[s];
      const planeAt = (x: number, f: number) => {
        const at = pointAt(x), u = unit(add(add([0, 0, 0], n0, 1 - f), at.u, f)), [D, A] = frameOn(u);
        let m: V3 = [0, 0, 0], k = 0; for (const q of own) { if (Math.abs(dot(sub(q, at.o), u)) > 0.001) continue; m = add(m, q, 1); k++; }
        const o = k >= 8 ? (() => { const c = add([0, 0, 0], m, 1 / k); return add(c, u, -dot(sub(c, at.o), u)); })() : at.o;
        return { o, u, D, A };
      };
      // (its last ring where it is still `endGirth` of its girth at its first, its tip past it: her little toe is free of the next
      // for 10 mm, and its last 6 its rounded tip -- MEASURED; rings laid on to 0.7 of the way to its tip were drawn in to a point)
      const girth = (x: number, f: number) => { const q = planeAt(x, f); let sum = 0, n = 0; for (let k = 0; k < 12; k++) { const a = (2 * Math.PI * k) / 12, h = ray(q.o, add(add([0, 0, 0], q.D, Math.cos(a)), q.A, Math.sin(a))); if (h) { sum += Math.hypot(...sub(h, q.o)); n++; } } return n >= 10 ? sum / n : 0; };
      // (a small toe's to `endGirthSmall` of it: her little toe narrows fast from its web, and at `endGirth` its four rings were
      // laid within 4 mm and its one-quad tip was 6 mm long -- MEASURED, its fine rings a fifth of a millimetre apart, folded; laid
      // to 2.5 mm before its tip, its last ring was drawn in to a point)
      const n = cols[s].length, rings: V3[][] = [], endG = n === 4 ? TS.endGirthSmall : TS.endGirth;
      const g0 = girth(x0, 0); let x1 = x0 + 0.002; while (x1 + 0.0005 < L && girth(x1 + 0.0005, 1) >= endG * g0) x1 += 0.0005;
      if (typeof process !== 'undefined' && process.env?.OWN_DEBUG_TOES) { const prof: string[] = []; for (let x = x0; x < L; x += 0.001) prof.push(`${(x * 1000).toFixed(0)}:${(girth(x, Math.min(1, (x - x0) / Math.max(1e-6, x1 - x0))) * 1000).toFixed(1)}`); console.log(`toe ${first0 + s}: L ${(L * 1000).toFixed(1)} x0 ${(x0 * 1000).toFixed(1)} x1 ${(x1 * 1000).toFixed(1)} thick ${(toe.thick * 1000).toFixed(1)} width ${(toe.width * 1000).toFixed(1)} girth ${prof.join(' ')}`); }
      // ITS RINGS EACH SIDE AT ITS OWN WEB (`OWN_TOES.saddle`): a point of its first ring at its share of the way from its inner web
      // to its outer by how far round to its outer side it is, each in the plane square to her toe there, and each ring after it
      // that share of the way on from there to its last. In one slanted plane, the slant held to `slant`, her third toe's side
      // toward her fourth began 20 mm past their web -- the web between them a wall 20 mm long across their cleft, a fin; and a
      // plane slanted all the way drew spikes (pictured, both)
      const xAt = (a: number) => { let x = 0; while (x < L && along(pointAt(x).o) < a) x += 0.0005; return x; };
      const xIn = TS.saddle ? xAt(aIn0) : x0, xOut = TS.saddle ? xAt(aOut0) : x0;
      const mids = new Map<number, { c: V3; D: V3; A: V3 }>();
      const midAt = (x: number) => { const k = Math.round(x * 2000); let m = mids.get(k); if (!m) { const at = pointAt(k / 2000), [D, A] = frameOn(at.u); m = { c: centred(at.o, at.u, D, A, ray), D, A }; mids.set(k, m); } return m; };
      // A SMALL TOE'S RINGS EVENLY ALONG ITS SKIN (`OWN_TOES.arc`): its middle followed from its first ring along her toe's way there,
      // each step a plane square to that way, its middle the mean of its rays' hits (again and again, from the step before's), until
      // the rays' reach is under `arcEnd`; its rings then at even shares of its skin's length from its first ring (each step's way
      // along and its reach's change -- not the middle's own drift across, which is not skin -- and the last reach to its tip), its last at `arcShare` of it so its tip's quad, cut `toe` both ways,
      // is cut as finely as the rings (its share 2 A / (C + 2 A), A its rings' cuts along, C its tip's). By its girth alone (to
      // `endGirthSmall` of its first) her little toes' four rings were laid within 4 mm of one another and its one-quad tip was the
      // rest of it -- MEASURED, the left's rings 1.0 to 1.4 mm apart, their fine rings a third of a millimetre apart and folded; and
      // her right little toe's fitted line runs out of it 12 mm along, where the middle of her toe's own points within a millimetre
      // of each plane stood 3 to 4 mm off it, at her closing, and its last three rings were drawn in to 3 mm (MEASURED 2026-12-21).
      let ringAt: ((j: number) => { o: V3; u: V3; D: V3; A: V3 }) | null = null;
      if (TS.arc && n === 4) {
        const F = TP.fine, cutsAlong = s === foot.toes.length - 1 ? (F?.little ?? F?.along ?? 6) : (F?.along ?? 6), cutsTip = F?.toe ?? 9;
        const share = (2 * R * cutsAlong) / (cutsTip + 2 * R * cutsAlong), w0 = pointAt(x0).u, [D0, A0] = frameOn(w0);
        // (its rays cast at its own triangles within 25 mm of its line alone: some 2,000 of her foot's 11,000)
        const near = Uint32Array.from(Array.from(ownTris[s]).filter((t) => { const i = on.index[t * 3] * 3, q: V3 = [on.pos[i], on.pos[i + 1], on.pos[i + 2]]; return line.some((l) => Math.hypot(...sub(q, l)) < 0.025); }));
        const rayNear = (o: V3, d: V3) => firstHit(on, near, o, unit(d));
        const middle = (from: V3): { c: V3; r: number } | null => {
          let c = from;
          for (let it = 0; it <= TS.arcRounds; it++) {
            const hs: V3[] = []; for (let k = 0; k < 24; k++) { const a = (2 * Math.PI * k) / 24, h = rayNear(c, add(add([0, 0, 0], D0, Math.cos(a)), A0, Math.sin(a))); if (h && Math.hypot(...sub(h, c)) < 0.02) hs.push(h); }
            if (hs.length < 16) return null;
            if (it === TS.arcRounds) { const rr = hs.map((h) => Math.hypot(...sub(h, c))).sort((a, b) => a - b); return { c, r: rr[rr.length >> 1] }; }
            let m: V3 = [0, 0, 0]; for (const h of hs) m = add(m, h, 1 / hs.length); c = add(m, w0, -dot(sub(m, c), w0));
          }
          return null;
        };
        const track: { c: V3; r: number; s: number }[] = [], first = middle(planeAt(x0, 0).o);
        if (first) {
          track.push({ ...first, s: 0 });
          for (let k = 0; k < 400; k++) {
            const prev = track[track.length - 1], next = middle(add(prev.c, w0, TS.arcStep)); if (!next) break;
            track.push({ ...next, s: prev.s + Math.hypot(TS.arcStep, next.r - prev.r) });
            if (next.r < TS.arcEnd) break;
          }
        }
        if (track.length > 4) {
          const last = track[track.length - 1], total = last.s + last.r;
          ringAt = (j) => {
            const want = (share * total * j) / R; let i = 0; while (i < track.length - 2 && track[i + 1].s < want) i++;
            const a = track[i], b = track[i + 1], t = Math.max(0, Math.min(1, (want - a.s) / Math.max(1e-9, b.s - a.s))), o = add(a.c, sub(b.c, a.c), t);
            const u = unit(add(add([0, 0, 0], n0, 1 - j / R), w0, j / R)), [D, A] = frameOn(u);
            return { o, u, D, A };
          };
          if (typeof process !== 'undefined' && process.env?.OWN_DEBUG_TOES) console.log(`toe ${first0 + s}: followed ${track.length} steps, its skin ${(total * 1000).toFixed(1)} mm, its last ring at ${(share * total * 1000).toFixed(1)}`);
        }
      }
      for (let j = 0; j <= R; j++) {
        // (its first ring upright -- all of it past its webs; tilted with her toe, its lowest point was 10 mm further back, joined to
        // the next toe yet, and its rays went through into it: MEASURED -- turned to her toe's way along it)
        const x = x0 + ((x1 - x0) * j) / R, q = j > 0 && ringAt ? ringAt(j) : planeAt(x, j / R), o = q.o, u = q.u, D = q.D, A = q.A, c = centred(o, u, D, A, ray);
        const dirAt = (phi: number) => add(add([0, 0, 0], D, Math.cos(phi)), A, Math.sin(phi));
        const reach = (() => { const r: number[] = []; for (let k = 0; k < 24; k++) { const h = ray(c, dirAt((2 * Math.PI * k) / 24)); if (h) r.push(Math.hypot(...sub(h, c))); } r.sort((x, y) => x - y); return r.length ? r[r.length >> 1] : 0.005; })();
        const hit = (phi: number): V3 | null => {
          let cc = c, dd = dirAt(phi);
          if (TS.saddle) { const xs = xIn + ((xOut - xIn) * (1 + Math.sin(phi))) / 2, m = midAt(xs + ((x1 - xs) * j) / R); cc = m.c; dd = add(add([0, 0, 0], m.D, Math.cos(phi)), m.A, Math.sin(phi)); }
          const h = ray(cc, dd); if (h && Math.hypot(...sub(h, cc)) <= TS.far * reach) return h;
          const g = add(cc, dd, reach), near = toeGrid[s].closest(g[0], g[1], g[2], 0.02); return near ? [near.x, near.y, near.z] : null;
        };
        const phi0 = -Math.PI / 2 + Math.PI / n, even = evenRun(hit, phi0, phi0 + 2 * Math.PI, n).s.slice(0, n);
        // A SMALL TOE'S FIRST RING OUT OF ITS CLEFTS UNDER IT (`OWN_TOES.lift`): a point of it under its middle on the wall of a
        // cleft, deeper than `lift.deep` under her skin as she is, is taken round its ring the least way to where it is within that of
        // her skin -- the foot of the cleft's wall. Evened round by length, its points at a cleft stood on her cleft's wall 3 to 6 mm
        // under her skin as she is (MEASURED 2026-12-21, `ringw.mts`), and the quads of her forefoot behind them, on her skin as she
        // is, went down to them in a pinch: a star of slivers under her fourth toe's root (pictured from below). Its points over its
        // middle are left on the wall: taken to her skin, or to 2 and 3.5 mm under it, the web across each small toe's cleft stood
        // at the cleft's top as a flat triangle seen from above (pictured, all three).
        if (j === 0 && n === 4 && TS.lift.on && !(typeof process !== 'undefined' && process.env?.OWN_TOE_LIFT === '0')) {
          const depth = (q: V3 | null) => { if (!q) return Infinity; const h = grid.closest(q[0], q[1], q[2], 0.02); return h ? Math.sqrt(h.d2) : Infinity; };
          for (let k = 0; k < n; k++) {
            const q0 = hit(even[k]), deep = TS.lift.deep; if (!q0 || q0[1] > c[1] || depth(q0) <= deep) continue;
            const step = (Math.PI / 180) * TS.lift.step;
            for (let a = step; a <= (Math.PI / 180) * TS.lift.most; a += step) {
              const up = depth(hit(even[k] + a)) <= deep, down = depth(hit(even[k] - a)) <= deep;
              if (up || down) { even[k] += up ? a : -a; break; }
            }
          }
        }
        const ring = even.map((phi) => hit(phi) ?? add(c, dirAt(phi), reach));
        if (typeof process !== 'undefined' && process.env?.OWN_DEBUG_TOES) console.log(`  toe ${first0 + s} ring ${j}: x ${(x * 1000).toFixed(1)} reach ${(reach * 1000).toFixed(1)} c ${c.map((q) => (q * 1000).toFixed(1)).join(',')} o ${o.map((q) => (q * 1000).toFixed(1)).join(',')} ring ${ring.map((q) => q.map((w) => (w * 1000).toFixed(0)).join(',')).join(' | ')}`);
        ring.forEach((q, k) => put(j === 0 ? pt(W, cols[s][k]) : pt(W + j, first[s] + k), q));
        rings.push(ring);
      }
      lastRing.push(rings[R]);
      // her big toe's tip: each of its grid's columns across its top a fan of rays from the middle of its top and bottom points
      if (n !== 4) {
        const a = TP.capAcross, b = TP.capOver, c0 = (n / 2 - 1 - a) / 2, ring = rings[R], u = pointAt(L).u;
        for (let i = 1; i < a; i++) {
          const T = ring[(c0 + i) % n], B = ring[(c0 + a + b + (a - i)) % n], O = add(add([0, 0, 0], T, 0.5), B, 0.5), up = unit(sub(T, O)), fwd = unit(sub(u, add([0, 0, 0], up, dot(u, up))));
          for (let j = 1; j < b; j++) {
            const th = (Math.PI * j) / b, d = unit(add(add([0, 0, 0], up, Math.cos(th)), fwd, Math.sin(th))), h = ray(O, d), guess = add(O, d, Math.hypot(...sub(T, O)));
            const near = h ? null : grid.closest(guess[0], guess[1], guess[2], 0.03);
            put(pt(W + R + 1, 100 + (i - 1) * (b - 1) + (j - 1)), h ?? (near ? [near.x, near.y, near.z] : guess));
          }
        }
      }
    });
    // her forefoot's rings: each column's point at its share of the way from its end ring point to its web ring point, taken to
    // the nearest of her skin as it is (not her toes as cut: the clefts behind her toes' rings are closed inside). By rays from the
    // middle of each ring, turned from her end ring's way to her web ring's, a column toward her little toe went back along her
    // foot and in again: a spike (MEASURED, her left little toe's columns 9 mm in from their rings either side).
    const K = endRing.length, webPts = Array.from({ length: K }, (_, c) => at(pt(W, c))), endPts = Array.from(endRing, at);
    for (let r = 1; r < W; r++) {
      const f = r / W;
      for (let c = 0; c < K; c++) { const q = add(endPts[c], sub(webPts[c], endPts[c]), f), h = grid.closest(q[0], q[1], q[2], 0.03); put(pt(r, c), h ? [h.x, h.y, h.z] : q); }
    }
  };
  // A HAND (`OWN_HAND`, the template's `HandPlan`)
  const handPoint = (part: number, ring: number, col: number): number => { for (let v = 0; v < template.count; v++) if (template.part[v] === part && template.ring[v] === ring && template.col[v] === col) return v; throw new Error(`no hand point ${part}/${ring}/${col}`); };
  const layHand = (limb: BandLimb, end: ArrayLike<number>, hand: HerHand, outward: number) => {
    const HP = plan.hand!, part = limb === 'armL' ? OWN_PART.handL : OWN_PART.handR, K = end.length, P = HP.palm;
    // (on her hand as the room draws it, her fingers cut apart and closed, where it is given: `hands`)
    const on = hands ?? skin, tris = trianglesWhere(on, (x, y, _z, l) => l >= 0.5 && y < 0.97 && x * outward > 0.12);
    const ray = (o: V3, d: V3) => firstHit(on, tris, o, unit(d));
    const at = (v: number): V3 => [anchors[v * 3], anchors[v * 3 + 1], anchors[v * 3 + 2]];
    const mcp = hand.fingers.map((c) => c[0]), mid = mcp.reduce((m, p) => add(m, p, 1 / mcp.length), [0, 0, 0] as V3);
    const wrist = end.length ? Array.from(end).reduce((m, v) => add(m, at(v), 1 / K), [0, 0, 0] as V3) : mid;
    // her hand's frame: its line down from her wrist, across it toward her little finger, its back
    const axis = unit(sub(mid, wrist)), across0 = sub(mcp[3], mcp[0]), across = unit(sub(across0, add([0, 0, 0], axis, dot(across0, axis))));
    const back = add([0, 0, 0], unit(cross(axis, across)), outward);
    // which face of her hand the palm's columns 0..11 run along (from her index finger's side): the one her wrist's column 1 is turned to
    const ang = (p: V3, o: V3, ax: V3) => { const d = sub(p, o), dd = sub(d, add([0, 0, 0], ax, dot(d, ax))); return Math.atan2(dot(dd, across), dot(dd, back)); };
    const a0 = ang(at(end[0]), wrist, axis), a1 = ang(at(end[1]), wrist, axis), faceSign = Math.sin(a1 - a0) > 0 ? 1 : -1;
    const T = add([0, 0, 0], back, faceSign);
    const six = (D: V3, A: V3): V3[] => [add(add([0, 0, 0], D, 0.5), A, -0.866), D, add(add([0, 0, 0], D, 0.5), A, 0.866), add(add([0, 0, 0], D, -0.5), A, 0.866), add([0, 0, 0], D, -1), add(add([0, 0, 0], D, -0.5), A, -0.866)];
    const frameOn = (u: V3, D0: V3): [V3, V3] => { const D = unit(sub(D0, add([0, 0, 0], u, dot(D0, u)))); let A = unit(cross(u, D)); if (dot(A, across) < 0) A = add([0, 0, 0], A, -1); return [D, A]; };
    // a finger's tip: a ray on along its last bone from its last knuckle (the bone's own end where it misses)
    const tipOf = (c: readonly V3[]): V3 => ray(c[2], unit(sub(c[3], c[2]))) ?? c[3];
    // the middle of her finger's cross-section square to `u` round `o` (her bones lie off it: her thumb's 3 mm from its pad's
    // skin and 16 from its back -- MEASURED), from `OWN_HAND.round` rays round it; `o` where they miss
    const centred = (o: V3, u: V3, D: V3, A: V3, most = Infinity): V3 => {
      let m: V3 = [0, 0, 0], n = 0;
      for (let k = 0; k < OWN_HAND.round; k++) { const a = (2 * Math.PI * k) / OWN_HAND.round, h = ray(o, add(add([0, 0, 0], D, Math.cos(a)), A, Math.sin(a))); if (!h || Math.hypot(...sub(h, o)) > most) return o; m = add(m, h, 1); n++; }
      m = add([0, 0, 0], m, 1 / n); return add(m, u, -dot(sub(m, o), u));
    };
    // her web ring, and each finger's rings and tip
    const under = (f: number) => 12 + 3 * (3 - f), webCentre: V3[] = [];
    hand.fingers.forEach((chain, f) => {
      // (her web ring where her finger comes free of the next, every ray round it within `free`, and `web` past her knuckle at
      // the least: 12 mm past it her fingers are one, a ray sideways from one met her two fingers on -- MEASURED, 13 to 16 mm past
      // her knuckles they come free)
      const u0 = unit(sub(chain[1], chain[0]));
      let [D, A] = frameOn(u0, T), w = OWN_HAND.web;
      for (let o = add(chain[0], u0, w); w < 0.04 && centred(o, u0, D, A, OWN_HAND.free) === o; o = add(chain[0], u0, w)) w += 0.001;
      const C = centred(add(chain[0], u0, w), u0, D, A); webCentre.push(C);
      const cols = [3 * f, 3 * f + 1, 3 * f + 2, under(f), under(f) + 1, under(f) + 2], web = cols.map((c) => handPoint(part, P, c));
      six(D, A).forEach((d, k) => put(web[k], ray(C, d)));
      // (to her fingertip itself, a ray on from her last knuckle: her last bone ends 7 to 14 mm short of it, and on her right
      // ring finger, curled, 2.5 mm past it -- MEASURED; rings from there missed her)
      const tip = tipOf(chain), line = [C, chain[1], chain[2], tip], len = [0]; for (let i = 1; i < 4; i++) len.push(len[i - 1] + Math.hypot(...sub(line[i], line[i - 1])));
      for (let j = 1; j <= HP.finger; j++) {
        const want = (len[3] * j) / (HP.finger + OWN_HAND.tipGap); let i = 0; while (i < 2 && len[i + 1] < want) i++;
        const u = unit(sub(line[i + 1], line[i])), o = add(line[i], u, want - len[i]);
        [D, A] = frameOn(u, D);
        six(D, A).forEach((d, k) => put(handPoint(part, j, 24 + 6 * f + k), ray(centred(o, u, D, A), d)));
      }
      put(handPoint(part, HP.finger + 1, 60 + f), tip);
    });
    // her thumb: round the middle of her thumb, its first ring (the hole in her palm, `handHole`) where it comes free of her palm
    // (`OWN_HAND.free`), its rings on from there to its tip. Its root bone lies in her palm, 7 mm under her thenar's skin and 70 to
    // 80 from her palm's other side (MEASURED): rings laid round it drew a flat sliver off the side of her palm; and her palm's rays
    // at its columns 1 to 3 met her thumb's skin where it joins her palm, which the hole is laid on now.
    const hole = handHole(Array.from({ length: P + 1 }, (_, r) => Array.from({ length: K }, (_, c) => (r === 0 ? end[c] : handPoint(part, r, c)))), HP, K);
    const th = hand.thumb, tTip = tipOf(th), tline = [th[0], th[1], th[2], tTip], tl = [0];
    for (let i = 1; i < 4; i++) tl.push(tl[i - 1] + Math.hypot(...sub(tline[i], tline[i - 1])));
    const along = (s: number): [V3, V3] => { let i = 0; while (i < 2 && tl[i + 1] < s) i++; const u = unit(sub(tline[i + 1], tline[i])); return [add(tline[i], u, s - tl[i]), u]; };
    // (where she comes free: the first place along her thumb where every ray round it meets her within `free`)
    let [Dt, At] = frameOn(unit(sub(th[1], th[0])), T), sFree = tl[3] * 0.5;
    for (let s = 0; s < tl[3] * 0.8; s += 0.001) {
      const [o, u] = along(s); [Dt, At] = frameOn(u, Dt);
      if (centred(o, u, Dt, At, OWN_HAND.free) !== o) { sFree = s; break; }
    }
    const rings: { o: V3; u: V3; D: V3; A: V3; reach: number }[] = [];
    [Dt, At] = frameOn(unit(sub(th[1], th[0])), T);
    for (let j = 0; j <= HP.thumb; j++) {
      const s = sFree + ((tl[3] - sFree) * j) / (HP.thumb + OWN_HAND.tipGap), [o, u] = along(s); [Dt, At] = frameOn(u, Dt);
      // (its reach round it: the mean of its rays' and a quarter more -- by the most of them, a ray between her thumb and her
      // palm met her palm and took it in)
      const m = centred(o, u, Dt, At); let reach = 0, n = 0;
      for (let k = 0; k < OWN_HAND.round; k++) { const a = (2 * Math.PI * k) / OWN_HAND.round, h = ray(m, add(add([0, 0, 0], Dt, Math.cos(a)), At, Math.sin(a))); if (h) { reach += Math.hypot(...sub(h, m)); n++; } }
      reach = (1.25 * reach) / Math.max(1, n);
      rings.push({ o: m, u, D: Dt, A: At, reach });
    }
    // (her thumb's skin, where it is free of her palm and a little before: within its reach and `thumbClear` of its middle. Her
    // palm's outline is laid round it: her palm's outline under her thumb met her thumb, and laid on it her palm's columns 4 and 5
    // ran over her thumb -- MEASURED.)
    const onThumb = (p: V3): boolean => {
      for (let j = 0; j < rings.length; j++) {
        const a = rings[j].o, b = j + 1 < rings.length ? rings[j + 1].o : tTip, ab = sub(b, a), t = dot(sub(p, a), ab) / Math.max(1e-12, dot(ab, ab));
        if ((j === 0 && t < -OWN_HAND.thumbBefore) || (j > 0 && t < 0) || t > 1) continue;
        const reach = rings[j].reach + (j + 1 < rings.length ? rings[j + 1].reach - rings[j].reach : 0) * Math.max(0, t);
        if (Math.hypot(...sub(p, add(a, ab, t))) < reach + OWN_HAND.thumbClear) return true;
      }
      return false;
    };
    // her palm's rings: each column's way round her hand's line from her wrist's to her web ring's
    const webMid = webCentre.reduce((m, p) => add(m, p, 1 / webCentre.length), [0, 0, 0] as V3), palmAxis = unit(sub(webMid, wrist));
    const [Dp, Ap] = frameOn(palmAxis, T), angOf = (p: V3, o: V3) => { const d = sub(p, o); return Math.atan2(dot(d, Ap), dot(d, Dp)); };
    // (each column at its share of the way round: the share it has round her wrist's ring, by length, moving to its share round
    // her web ring, laid along her palm's own outline at that ring -- `OWN_HAND.outline` rays round her hand's line -- from where
    // its column 0's way round is. By its way round alone, her flat palm's columns crossed one another under her fingers: seen
    // from her hand's line, a finger's middle point on her palm's side is further round than its side's (MEASURED, quads turned
    // into her between each two fingers' columns).)
    const webRing = Array.from({ length: K }, (_, c) => handPoint(part, P, c));
    const shares = (pts: V3[]): number[] => { const cum = [0]; for (let k = 1; k <= K; k++) cum.push(cum[k - 1] + Math.hypot(...sub(pts[k % K], pts[k - 1]))); return cum.slice(0, K).map((x) => x / cum[K]); };
    const shareW = shares(Array.from(end, at)), shareP = shares(webRing.map(at));
    const wrap = (d: number) => { while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI; return d; };
    let turn = 0; for (let k = 0; k < K; k++) turn += wrap(angOf(at(end[(k + 1) % K]), wrist) - angOf(at(end[k]), wrist));
    const way = Math.sign(turn) || 1, N = OWN_HAND.outline, dirP = (a: number): V3 => add(add([0, 0, 0], Dp, Math.cos(a)), Ap, Math.sin(a));
    for (let r = 1; r < P; r++) {
      const sh = r / P, o = add(wrist, sub(webMid, wrist), sh);
      // (her palm's outline there: a ray each 360 / N degrees, from the way column 0 lies, `way` round)
      const aw0 = angOf(at(end[0]), wrist), a0 = aw0 + wrap(angOf(at(webRing[0]), webMid) - aw0) * sh;
      const hits: V3[] = [];
      for (let i = 0; i < N; i++) { const h = ray(o, dirP(a0 + (way * 2 * Math.PI * i) / N)); if (h) hits.push(h); else hits.push(hits.length ? hits[hits.length - 1] : o); }
      // (her outline's length counted off her thumb alone, so no column of her palm is laid on it)
      const thumbHit = hits.map(onThumb), cum = [0];
      for (let i = 1; i <= N; i++) cum.push(cum[i - 1] + (thumbHit[i % N] || thumbHit[i - 1] ? 0 : Math.hypot(...sub(hits[i % N], hits[i - 1]))));
      // (where her thumb is in it, the hole's columns take none of it, and the columns either side of the hole lie either side of
      // her thumb: laid on by their shares alone, her palm's columns past the hole were carried 8 mm toward her little finger from
      // the rings above and below -- MEASURED)
      const S = Array.from({ length: K }, (_, c) => shareW[c] + (shareP[c] - shareW[c]) * sh), [hc0, hcn] = HP.thumbCols;
      const inHoleRows = r >= HP.thumbRows[0] && r <= HP.thumbRows[1];
      const span = inHoleRows && thumbHit.some((x) => x) && hc0 + hcn < K ? S[hc0 + hcn] - S[hc0] : 0;
      for (let c = 0; c < K; c++) {
        const sc = !span || c < hc0 ? S[c] : c > hc0 + hcn ? S[c] - span : S[hc0];
        const want = (sc / (1 - span)) * cum[N]; let i = 0; while (i < N - 1 && cum[i + 1] < want) i++;
        const u = (want - cum[i]) / Math.max(1e-12, cum[i + 1] - cum[i]);
        put(handPoint(part, r, c), ray(o, dirP(a0 + (way * 2 * Math.PI * (i + u)) / N)));
      }
    }
    // (its columns turned so the hole's bottom ring is under her thumb, toward her palm, and run the way round that brings the
    // hole's last column toward her little finger -- each from her palm's ring under the hole, as laid)
    const r0 = rings[0], inPlane = (d: V3) => sub(d, add([0, 0, 0], r0.u, dot(d, r0.u))), angle = (d: V3) => Math.atan2(dot(d, r0.A), dot(d, r0.D));
    const [c0, cn] = HP.thumbCols, below = (i: number) => at(handPoint(part, HP.thumbRows[1] + 1, (c0 + i) % K));
    const towardPalm = angle(inPlane(sub(below(cn / 2), r0.o))), pinkyward = inPlane(sub(below(cn), below(0)));
    const nHole = hole.length, kPalm = cn + 1 + (HP.thumbRows[1] - HP.thumbRows[0]) + cn / 2 - 1; // the bottom ring's middle point
    const wayOf = (sense: number, k: number) => towardPalm + (sense * (k - kPalm) * 2 * Math.PI) / nHole;
    const dirAt = (a: number): V3 => add(add([0, 0, 0], r0.D, Math.cos(a)), r0.A, Math.sin(a));
    const byHole = dot(dirAt(wayOf(1, kPalm - 1)), pinkyward) > dot(dirAt(wayOf(1, kPalm + 1)), pinkyward) ? 1 : -1;
    // (checked against her palm's facing in the template, which the laying turns out of her as one part (`fit.ts`): its quad from
    // its first ring to its second at its columns 0 and 1 against her palm's at its second and third rings' columns 6 and 7, each
    // against the way out from its own middle. Laid the other way round, her thumb was inside out.)
    const coarse = template.refined?.coarse ?? template.quads, quadOf = (vs: number[]): number[] => { for (let i = 0; i < coarse.length; i += 4) { const q = Array.from(coarse.slice(i, i + 4)); if (vs.every((v) => q.includes(v))) return q; } return []; };
    const facing = (p: V3[], middle: V3): number => { const n = cross(sub(p[2], p[0]), sub(p[3], p[1])), c = p.reduce((m, x) => add(m, x, 0.25), [0, 0, 0] as V3); return Math.sign(dot(n, sub(c, middle))); };
    const palmQuad = quadOf([handPoint(part, 2, 6), handPoint(part, 2, 7), handPoint(part, 3, 6), handPoint(part, 3, 7)]);
    const palmPts = palmQuad.map(at), palmC = palmPts.reduce((m, x) => add(m, x, 0.25), [0, 0, 0] as V3);
    const palmSign = facing(palmPts, add(wrist, palmAxis, dot(sub(palmC, wrist), palmAxis)));
    const thumbQuad = quadOf([handPoint(part, 1, 48), handPoint(part, 1, 49), handPoint(part, 2, 48), handPoint(part, 2, 49)]);
    const placed = (sense: number) => (v: number): V3 => { const r = rings[template.ring[v]]; return add(r.o, dirAt(wayOf(sense, template.col[v] - 48)), 0.01); };
    const sense = facing(thumbQuad.map(placed(byHole)), add(add([0, 0, 0], rings[1].o, 0.5), rings[2].o, 0.5)) === palmSign ? byHole : -byHole;
    if (sense !== byHole && typeof process !== 'undefined' && process.env?.OWN_DEBUG) console.log('hand: her thumb turned against her palm by its facing');
    rings.forEach((r, j) => { for (let k = 0; k < nHole; k++) put(j === 0 ? hole[k] : handPoint(part, j, 48 + k), ray(r.o, add(add([0, 0, 0], r.D, Math.cos(wayOf(sense, k))), r.A, Math.sin(wayOf(sense, k))))); });
    put(handPoint(part, HP.thumb + 1, 64), tTip);
    // ITS FINER GRID (`HandFine`), between the coarse points as laid (`layFine`)
    if (template.refined) { const fine = layFine(template, part, at, on, tris, { of: handDigit(template), count: 5 }); for (const [v, p] of fine) put(v, p); }
  };
  // (the first point with its labels: a part cut finer labels its fine points by their coarse quad's nearest corner, made after it)
  const footRing = (part: number, r: number, K: number): number[] => { const out = new Array<number>(K).fill(-1); for (let v = 0; v < template.count; v++) if (template.part[v] === part && template.ring[v] === r && out[template.col[v]] < 0) out[template.col[v]] = v; return out; };
  // (a ray down her middle is moved off it by a hair: her mesh's seam runs there)
  const off = (p: V3): V3 => [Math.abs(p[0]) < 1e-4 ? 3e-4 : p[0], p[1], p[2]];

  // ---- each leg's loop (its arc round her hip by rays from her thigh's bone, its arc by her crotch along the crease
  // there, each even along her skin), and each thigh stub's end at the same ways round
  const grid = new SurfaceGrid(skin.pos, skin.index), creaseGrid = crease ? new SurfaceGrid(crease.pos, crease.index) : null;
  const outerEdges = plan.columns / 2 - plan.bridgeWidth;
  for (const [loop, end, hip, knee, ankle, outward, limb] of [[L.legL, L.legEndL, J.hipL, J.kneeL, J.ankleL, 1, 'legL'], [L.legR, L.legEndR, J.hipR, J.kneeR, J.ankleR, -1, 'legR']] as const) {
    const f = limbFrame(hip, knee, ankle, outward), C = OWN_LEG_CORNERS;
    const at = (w: number) => { const t = w * deg; return firstHit(skin, legTris, off(f.at(legAlong(t))), f.way(t)); };
    const outer = evenRun(at, C.front, C.back, outerEdges);
    const back0 = outer.p[outer.p.length - 1], front0 = outer.p[0];
    const innerEdges = loop.length - outerEdges;
    let innerHits: (V3 | null)[] = new Array(innerEdges).fill(null);
    if (back0 && front0) {
      const path = [back0, ...OWN_CROTCH_PATH.map((p) => [p[0] * outward, p[1], p[2]] as V3), front0];
      const along = (s: number): V3 | null => {
        // a Catmull-Rom path through the places, put on the nearest of her
        const m = path.length - 1, x = Math.min(m - 1e-9, Math.max(0, s * m)), i = Math.floor(x), u = x - i;
        const a = path[Math.max(0, i - 1)], b = path[i], c = path[i + 1], d = path[Math.min(m, i + 2)];
        const q = [0, 1, 2].map((k) => 0.5 * (2 * b[k] + (-a[k] + c[k]) * u + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * u * u + (-a[k] + 3 * b[k] - 3 * c[k] + d[k]) * u * u * u)) as V3;
        const h = grid.closest(q[0], q[1], q[2], 0.04);
        return h ? [h.x, h.y, h.z] : null;
      };
      innerHits = evenRun(along, 0, 1, innerEdges).p.slice(0, -1);
    }
    let hits = [...outer.p.slice(0, -1), ...innerHits];
    // onto her crease where she has one (its groin corner and its corner under her seat kept as corners)
    const moved = crease && creaseGrid && OWN_ON_CREASE.legs && hits.every((p) => p);
    let lc: LimbCrease | null = null;
    if (moved) {
      const endC = f.at(OWN_STUB_END.leg), r = loopOnCrease(hits as V3[], [0, outerEdges], (p) => sub(endC, p), crease, creaseGrid, grid, OWN_ON_CREASE.middle, [outerEdges, hits.length]);
      hits = r.hits; if (r.line && bands) lc = { limb: limb as BandLimb, ...r.line, toward: endC, reach: reachOf(hits as V3[], stubRing(template, limb), bands.natural), corners: [0, outerEdges] };
    }
    if (lc) { creases.push(lc); shiftLoop(lc, loop, heldRings(template, lc.limb, !!bands?.square?.includes(lc.limb)), skin, grid, put, bands!.natural, !!bands?.square?.includes(lc.limb)); }
    else hits.forEach((p, k) => put(loop[k], p));
    // the ring held where the stub ended, and the leg's end over her ankle, at each loop point's own way round her thigh
    const held = heldRing(limb, end), legWays = hits.map((p, k) => ((k >= outerEdges || moved) && p ? f.wayOf(p, 0.1) : (outer.s[Math.min(k, outer.s.length - 1)] ?? 0) * deg));
    legWays.forEach((t, k) => put(held[k], firstHit(skin, legTris, f.at(OWN_STUB_END.leg), f.way(t))));
    if (held !== end) down(limb, end, legWays, f, shinTris);
    // her foot, on from her leg's end
    const footEnd = limb === 'legL' ? L.footEndL : L.footEndR, toes = limb === 'legL' ? J.toesL : J.toesR;
    if (footEnd && footEnd !== end && toes && (plan.footRings ?? 0) > 0) layFoot(limb, legWays, f, ankle, toes, outward);
  }
  // ---- the gusset's two ends: straight between the loops' corners, laid on the nearest of her facing her front (or her back)
  for (const [band, way] of [[L.front, 1], [L.back, -1]] as const) {
    const a = band[0], b = band[band.length - 1];
    const pa: V3 = [anchors[a * 3], anchors[a * 3 + 1], anchors[a * 3 + 2]], pb: V3 = [anchors[b * 3], anchors[b * 3 + 1], anchors[b * 3 + 2]];
    for (let i = 1; i < band.length - 1; i++) {
      const s = i / (band.length - 1), p = off(add(pa, sub(pb, pa), s)), h = grid.closest(p[0], p[1], p[2], 0.12, [0, 0, way], 0);
      put(band[i], h ? [h.x, h.y, h.z] : null);
    }
  }
  // ---- her waist (a soft anchor: it shapes the membrane, then is let go), even along her skin from her front's middle
  const N = plan.columns, wr = OWN_WAIST.row;
  let zf = -Infinity, zb = Infinity;
  for (let v = 0; v < skin.pos.length / 3; v++) {
    if (skin.limb[v] > 0.5 || Math.abs(skin.pos[v * 3 + 1] - OWN_WAIST.y) > 0.005 || Math.abs(skin.pos[v * 3]) > 0.02) continue;
    zf = Math.max(zf, skin.pos[v * 3 + 2]); zb = Math.min(zb, skin.pos[v * 3 + 2]);
  }
  const waistMid: V3 = [3e-4, OWN_WAIST.y, (zf + zb) / 2];
  const waist = evenRun((t) => firstHit(skin, notArm, waistMid, [Math.sin(t), 0, Math.cos(t)]), 0, 2 * Math.PI, N);
  for (let c = 0; c < N; c++) {
    const v = template.part.findIndex((p, i) => p === OWN_PART.trunk && template.ring[i] === wr && template.col[i] === c);
    put(v, waist.p[c]); soft[v] = 1;
  }
  // ---- the base of her neck, even along her skin from her front's middle
  const C = OWN_NECK.centre as unknown as V3, a = OWN_NECK.tilt * deg, up: V3 = [0, Math.cos(a), Math.sin(a)];
  const neckTris = trianglesWhere(skin, (_x, y, _z, l) => l < 0.5 && y > 1.3 && y < 1.55);
  const neckWay = (t: number): V3 => { const d0: V3 = [Math.sin(t), 0, Math.cos(t)]; return unit(sub(d0, add([0, 0, 0], up, dot(d0, up)))); };
  // first in the tilted plane, then each way round at the height a smooth curve through those heights gives it (its mean, and
  // a turn of one and two waves round her neck: `OWN_NECK.waves`), a level ray out from her neck's middle: a plane through
  // her collarbones and the notch between them rose and fell with them (the notch's hollow 1.2 cm higher than its sides, seen
  // from her front: a crew neck drawn along the next rings wavy, pictured 2026-12-20)
  const plane = (t: number) => firstHit(skin, neckTris, off(C), neckWay(t));
  const M = 72, hs: [number, number][] = [];
  for (let i = 0; i < M; i++) { const t = (2 * Math.PI * i) / M, p = plane(t); if (p) hs.push([t, p[1]]); }
  const height = fourier(hs, OWN_NECK.waves);
  const level = (t: number) => firstHit(skin, neckTris, off([C[0], height(t), C[2]]), [Math.sin(t), 0, Math.cos(t)]);
  const neck = evenRun(level, 0, 2 * Math.PI, N);
  for (let c = 0; c < N; c++) put(L.neck[c], neck.p[c]);
  // ---- each armscye (its four sides, each even along her skin), and each arm stub's end at the same ways round
  const dc = plan.armColumns, dr = plan.armRows[1] - plan.armRows[0];
  for (const [loop, end, sh, el, wr2, outward, limb] of [[L.armL, L.armEndL, J.shoulderL, J.elbowL, J.wristL, 1, 'armL'], [L.armR, L.armEndR, J.shoulderR, J.elbowR, J.wristR, -1, 'armR']] as const) {
    const f = limbFrame(sh, el, wr2, outward);
    const at = (w: number) => { const t = w * deg; return firstHit(skin, armTris, f.at(armAlong(t)), f.way(t)); };
    const sides = [[315, 225, dc], [225, 135, dr], [135, 45, dc], [45, -45, dr]].map(([s0, s1, e]) => evenRun(at, s0, s1, e));
    let ways = sides.flatMap((r) => r.s.slice(0, -1)), hits = sides.flatMap((r) => r.p.slice(0, -1));
    // onto her crease where she has one (its four corners kept)
    let lc: LimbCrease | null = null;
    if (crease && creaseGrid && OWN_ON_CREASE.arms && hits.every((p) => p)) {
      const endC = f.at(OWN_STUB_END.arm);
      // (its side under her arm held at the top of her armpit, the move eased in up its front and its back: `OWN_ON_CREASE`)
      const r = loopOnCrease(hits as V3[], [0, dc, dc + dr, 2 * dc + dr], (p) => sub(endC, p), crease, creaseGrid, grid, 0, [0, dc], OWN_ON_CREASE.armTaper);
      hits = r.hits; if (r.line && bands) lc = { limb: limb as BandLimb, ...r.line, toward: endC, reach: reachOf(hits as V3[], stubRing(template, limb), bands.natural), corners: [0, dc, dc + dr, 2 * dc + dr] };
      ways = hits.map((p) => (f.wayOf(p as V3, 0.05) * 180) / Math.PI);
    }
    if (lc) { creases.push(lc); shiftLoop(lc, loop, heldRings(template, lc.limb, !!bands?.square?.includes(lc.limb)), skin, grid, put, bands!.natural, !!bands?.square?.includes(lc.limb)); }
    else hits.forEach((p, k) => put(loop[k], p));
    // the ring held where the stub ended, and the arm's end at her wrist, at each loop point's own way round her arm
    const held = heldRing(limb, end), armWays = ways.map((w) => w * deg);
    armWays.forEach((t, k) => put(held[k], firstHit(skin, armTris, f.at(OWN_STUB_END.arm), f.way(t))));
    const hand = limb === 'armL' ? J.handL : J.handR, hands = !!plan.hand && !!hand && held !== end;
    if (held !== end) down(limb, end, armWays, f, foreTris, hands ? f.wayOfAt(hand!.thumb[0], OWN_LIMB_END.arm) : undefined);
    if (hands) layHand(limb, end, hand!, outward);
  }
  // ---- her neck and head (`OWN_HEAD`), on from the base of her neck
  if (plan.head) {
    const h = headAnchors(template, skin, Array.from(L.neck, (v) => (Number.isFinite(anchors[v * 3]) ? [anchors[v * 3], anchors[v * 3 + 1], anchors[v * 3 + 2]] as V3 : null)));
    for (let v = 0; v < template.count; v++) if (Number.isFinite(h.anchors[v * 3])) put(v, [h.anchors[v * 3], h.anchors[v * 3 + 1], h.anchors[v * 3 + 2]]);
    missed += h.missed;
  }
  return { anchors, soft, missed, creases };
}

/** Her neck's and head's anchors (`OWN_HEAD`; the template's `HeadPlan`), from the trunk's neck ring as laid (`neck`, its columns'
 *  places): three numbers a point, NaN where it is not her neck's or her head's. */
export function headAnchors(template: OwnTemplate, skin: HerSkin, neck: readonly (V3 | null)[], tune: Partial<typeof OWN_HEAD> = {}): { anchors: Float64Array; missed: number } {
  const HD = template.plan.head, L = template.loops, N = template.plan.columns, anchors = new Float64Array(template.count * 3).fill(NaN);
  let missed = 0;
  if (!HD || !L.jaw || !L.crown) return { anchors, missed };
  const put = (v: number, p: V3 | null) => { if (!p) { missed++; if (typeof process !== 'undefined' && process.env?.OWN_DEBUG) console.log('missed', template.part[v], template.ring[v], template.col[v]); return; } anchors[v * 3] = p[0]; anchors[v * 3 + 1] = p[1]; anchors[v * 3 + 2] = p[2]; };
  const off = (p: V3): V3 => [Math.abs(p[0]) < 1e-4 ? 3e-4 : p[0], p[1], p[2]];
  const H = { ...OWN_HEAD, ...tune }, F = 2 * N, n0 = OWN_NECK.centre as unknown as V3, n1 = H.neckTop as unknown as V3;
  const headTris = trianglesWhere(skin, (_x, y, _z, l) => l < 0.5 && y > 1.36 && y < 1.75);
  const axisAt = (y: number): V3 => { const f = (y - n0[1]) / (n1[1] - n0[1]); return [n0[0] + (n1[0] - n0[0]) * f, y, n0[2] + (n1[2] - n0[2]) * f]; };
  // where her neck meets her head: heights round her (mirrored on her right), a smooth curve through them, a level ray out
  const js: [number, number][] = [];
  for (const [a, y] of H.jaw) { js.push([a * deg, y]); if (a > 0 && a < 180) js.push([(360 - a) * deg, y]); }
  const jawY = fourier(js, 4);
  const jawAt = (t: number) => firstHit(skin, headTris, off(axisAt(jawY(t))), [Math.sin(t), 0, Math.cos(t)]);
  const jawRun = evenRun(jawAt, 0, 2 * Math.PI, F), start = jawRun.p.slice(0, F);
  for (let c = 0; c < F; c++) put(L.jaw[c], start[c]);
  // her neck's rings, straight between the trunk's neck ring and that line, out from her neck's middle line (over the band, of
  // the jaw line's columns: the trunk's ring under them at half a column); the band's points (ring -1) half a ring under the
  // band's ring, over its columns 4q+1..4q+3
  const K0 = HD.band ?? HD.neck;
  const neckPlace = (m: number, f: number): V3 | null => {
    const c0 = Math.floor(m / 2) % N, c1 = (c0 + 1) % N, g = m / 2 - Math.floor(m / 2), a0 = neck[c0], a1 = neck[c1], b = start[((m % F) + F) % F];
    if (!a0 || !a1 || !b) return null;
    const a = add(a0, sub(a1, a0), g), p = add(a, sub(b, a), f), o = axisAt(p[1]), d = unit([p[0] - o[0], 0, p[2] - o[2]]);
    return firstHit(skin, headTris, off(o), d);
  };
  const neckAt = new Map<string, number>(); for (let v = 0; v < template.count; v++) if (template.part[v] === OWN_PART.neck) neckAt.set(`${template.ring[v]}:${template.col[v]}`, v);
  for (let j = 1; j < HD.neck; j++) {
    const f = j / HD.neck;
    if (j < K0) for (let c = 0; c < N; c++) put(neckAt.get(`${j}:${c}`)!, neckPlace(2 * c, f));
    else for (let c = 0; c < F; c++) put(neckAt.get(`${j}:${c}`)!, neckPlace(c, f));
  }
  for (let k = 0; k < (3 * N) / 2; k++) put(neckAt.get(`-1:${k}`)!, neckPlace(4 * Math.floor(k / 3) + 1 + (k % 3), (K0 - 0.5) / HD.neck));
  // her head's columns
  const lo = H.low as unknown as V3, hi = H.high as unknown as V3, K = HD.rings, S = F / 4;
  const ease = (x: number) => { const t = Math.min(1, Math.max(0, x)); return t * t * (3 - 2 * t); };
  const wrap = (a: number, near: number) => { while (a - near > Math.PI) a -= 2 * Math.PI; while (a - near < -Math.PI) a += 2 * Math.PI; return a; };
  const headAt = new Map<string, number>(); for (let v = 0; v < template.count; v++) if (template.part[v] === OWN_PART.head) headAt.set(`${template.ring[v]}:${template.col[v]}`, v);
  // (each of her head's triangles' way round her and how far out, about her head's middle line)
  const triWay = new Float64Array(headTris.length), triFar = new Float64Array(headTris.length);
  headTris.forEach((tr, k) => { let x = 0, z = 0; for (let q = 0; q < 3; q++) { const v = skin.index[tr * 3 + q]; x += skin.pos[v * 3] / 3; z += skin.pos[v * 3 + 2] / 3; } triWay[k] = Math.atan2(x, z - lo[2]); triFar[k] = Math.hypot(x, z - lo[2]); });
  // (her ears: a ray's hit on one is passed over, and the column goes straight across under it, as her head's side is there)
  const inEar = (p: V3) => Math.abs(p[0]) > H.ear.x && ((p[1] - H.ear.y) / H.ear.ry) ** 2 + ((p[2] - H.ear.z) / H.ear.rz) ** 2 < 1;
  const NB = H.nostrils, inNostril = (p: V3) => !!NB && Math.abs(p[0]) > NB.x[0] && Math.abs(p[0]) < NB.x[1] && p[1] - NB.y0 > NB.y[0] && p[1] - NB.y0 < NB.y[1] && p[2] > NB.z[0] && p[2] < NB.z[1];
  const face = H.face, band = (y: number) => ease((y - face.from + face.ease) / (2 * face.ease)) * (1 - ease((y - face.to + face.ease) / (2 * face.ease)));
  const crown: (V3 | null)[] = new Array(F).fill(null), paths = new Map<number, { pts: V3[]; len: number[] }>();
  // a column's path for a column u (a fraction between two columns for her eyes' finer grids: its start straight between theirs)
  const pathFor = (u: number): { pts: V3[]; len: number[] } => {
    const key = Math.round(u * 1e6) / 1e6, had = paths.get(key); if (had) return had;
    const i0 = Math.floor(u), g = u - i0, sa = start[((i0 % F) + F) % F], sb = start[(((i0 + 1) % F) + F) % F];
    const p0 = sa && sb ? add(sa, sub(sb, sa), g) : null, tt = (2 * Math.PI * u) / F, W = tt - H.front * Math.sin(tt), U = tt;
    if (!p0) { const none = { pts: [], len: [] }; paths.set(key, none); return none; }
    const d0 = sub(p0, lo), a0 = wrap(Math.atan2(d0[0], d0[2]), W), e0 = Math.asin(d0[1] / Math.hypot(d0[0], d0[1], d0[2]));
    const pts: V3[] = [], len: number[] = [];
    // (her triangles round her within a wedge about this column's ways round her: the rays are tried against those alone)
    const ways = [a0, W, U], amid = (Math.min(...ways) + Math.max(...ways)) / 2, ahalf = (Math.max(...ways) - Math.min(...ways)) / 2 + 0.7;
    const near = headTris.filter((_, k) => { let d = triWay[k] - amid; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI; return Math.abs(d) < ahalf || triFar[k] < 0.03; });
    let sum = 0, passed = false;
    for (let k = 0; k <= H.steps; k++) {
      const s = k / H.steps, o = add(lo, sub(hi, lo), ease(s / H.highFrom));
      const a = a0 + (W - a0) * ease(s / H.faceFrom) + (U - W) * ease((s - H.evenFrom) / (1 - H.evenFrom)), e = e0 + (H.cap * deg - e0) * s;
      const p = k === 0 ? p0 : firstHit(skin, near, off(o), [Math.cos(e) * Math.sin(a), Math.sin(e), Math.cos(e) * Math.cos(a)]);
      if (!p || inEar(p) || inNostril(p)) { passed = true; continue; }
      if (pts.length) {
        const q = pts[pts.length - 1], w = 1 + (face.times - 1) * ((1 + Math.cos(W)) / 2) ** face.wide * band((p[1] + q[1]) / 2), step = Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]);
        sum += w * (passed ? step : Math.min(step, H.jump));
      }
      pts.push(p); len.push(sum); passed = false;
    }
    const out = { pts, len }; paths.set(key, out); return out;
  };
  // a place on her head by its column u and its ring v (fractions between for her eyes' finer grids), by the column's weighted length
  const along = (u: number, v: number): V3 | null => {
    const { pts, len } = pathFor(u); if (pts.length < 2) return null;
    const want = (len[len.length - 1] * v) / K; let j = 1; while (j < len.length - 1 && len[j] < want) j++;
    const f = len[j] > len[j - 1] ? Math.min(1, Math.max(0, (want - len[j - 1]) / (len[j] - len[j - 1]))) : 0, a = pts[j - 1], b = pts[j];
    return add(a, sub(b, a), f);
  };
  for (let r = 1; r <= K; r++) for (let i = 0; i < F; i++) { const v = headAt.get(`${r}:${i}`); const p = along(i, r); if (v !== undefined) put(v, p); if (r === K) crown[i] = p; }
  // THE SEAM OF HER LIPS (`OWN_HEAD.lipSeam`): each column's ring parameters for a block's rows, its seam row on her seam
  const lipSeamRows = (gu: (i: number) => number, gv: (j: number) => number, A2: number, H2: number) => {
    const S = H.lipSeam, seam = new Float64Array(A2 + 1).fill(NaN), below = new Float64Array(A2 + 1), above = new Float64Array(A2 + 1), wt = new Float64Array(A2 + 1);
    for (let i = 0; i <= A2; i++) {
      const u = gu(i), { pts, len } = pathFor(u); if (pts.length < 3) continue;
      const L = len[len.length - 1], vOf = (k: number) => (len[k] / L) * K, tt = (2 * Math.PI * u) / F, W = tt - H.front * Math.sin(tt);
      const outward = (q: V3) => (q[0] - lo[0]) * Math.sin(W) + (q[2] - lo[2]) * Math.cos(W);
      // (of the hollows in the window, the deepest: her skin further out than it on both sides within the window -- the lowest
      // of her skin in the window is the hollow over her chin, under her lower lip)
      const ks: number[] = []; for (let k = 0; k < pts.length; k++) { const v = vOf(k); if (v >= S.from && v <= S.to) ks.push(k); }
      if (ks.length < 3) continue;
      const o = ks.map((k) => outward(pts[k])), lowB = o.map((_, q) => Math.max(...o.slice(0, q + 1))), highA = o.map((_, q) => Math.max(...o.slice(q)));
      let bq = -1, depth = 0;
      for (let q = 1; q < o.length - 1; q++) { const dq = Math.min(lowB[q], highA[q]) - o[q]; if (dq > depth) { depth = dq; bq = q; } }
      if (bq < 0) continue;
      const best = ks[bq];
      // the rows either side: `wall` along her skin from the seam
      const walk = (dir: 1 | -1) => { let s2 = 0, k = best; while (k + dir >= 0 && k + dir < pts.length && s2 < S.wall) { s2 += Math.hypot(pts[k + dir][0] - pts[k][0], pts[k + dir][1] - pts[k][1], pts[k + dir][2] - pts[k][2]); k += dir; } return vOf(k); };
      seam[i] = vOf(best); below[i] = walk(-1); above[i] = walk(1); wt[i] = Math.min(1, depth / S.depth);
    }
    // (with a mouth, `HeadPlan.mouth`: toward its corners, where her seam is shallow, on at a height eased from her seam's at the
    // last column where it is deep to her mouth's corners' -- `faceRig.ts` FACE_MOUTH -- at the corner's column, its rows either
    // side as far from it as there)
    const MO = HD.mouth;
    if (MO) {
      const yAt = (i: number, v: number) => { const q = along(gu(i), v); return q ? q[1] : NaN; };
      const vAtY = (i: number, y: number) => { let lo: number = S.from, hi: number = S.to; if (!(yAt(i, lo) < y && y < yAt(i, hi))) return NaN; for (let it = 0; it < 30; it++) { const m = (lo + hi) / 2; if (yAt(i, m) < y) lo = m; else hi = m; } return (lo + hi) / 2; };
      const deep = Array.from({ length: A2 + 1 }, (_, i) => i).filter((i) => wt[i] >= 0.9 && Number.isFinite(seam[i]));
      if (deep.length) for (const [corner, from] of [[MO.cols[0], deep[0]], [MO.cols[1], deep[deep.length - 1]]] as const) {
        const y0 = yAt(from, seam[from]), dB = seam[from] - below[from], dA = above[from] - seam[from], dir = corner < from ? -1 : 1;
        for (let i = from + dir; dir < 0 ? i >= corner : i <= corner; i += dir) {
          const f = (i - from) / (corner - from), vT = vAtY(i, y0 + (FACE_MOUTH.cornerY - y0) * f); if (!Number.isFinite(vT)) continue;
          const w = Number.isFinite(seam[i]) ? wt[i] : 0;
          seam[i] = w * (Number.isFinite(seam[i]) ? seam[i] : vT) + (1 - w) * vT; below[i] = seam[i] - dB; above[i] = seam[i] + dA; wt[i] = 1;
        }
      }
    }
    // evened along the grid's row (a seam's place, weighed by how deep it is there), eased over its last columns
    for (let r = 0; r < S.even; r++) for (const arr of [seam, below, above]) {
      const prev = Float64Array.from(arr);
      for (let i = 0; i <= A2; i++) { let sw = 0, sv = 0; for (const k of [i - 1, i, i + 1]) if (k >= 0 && k <= A2 && Number.isFinite(prev[k])) { const w = (k === i ? 2 : 1) * Math.max(0.05, wt[k]); sw += w; sv += w * prev[k]; } if (sw > 0) arr[i] = sv / sw; }
    }
    const mid = Math.round(A2 / 2), js = Number.isFinite(seam[mid]) ? Math.max(2, Math.min(H2 - 2, Math.round(((seam[mid] - gv(0)) / (gv(H2) - gv(0))) * H2))) : -1;
    if (typeof process !== 'undefined' && process.env?.OWN_DEBUG) console.log('lip seam: row', js, 'at', Array.from(seam, (x, i) => `${i}:${x.toFixed(2)}/${wt[i].toFixed(2)}`).join(' '));
    const at = (i: number, j: number): number => {
      if (js < 0 || !Number.isFinite(seam[i])) return gv(j);
      const e = MO ? Math.min(S.edge, MO.cols[0], A2 - MO.cols[1]) : S.edge, w = wt[i] * Math.min(1, i / e, (A2 - i) / e); if (w <= 0) return gv(j);
      const lo1 = gv(js - 1) + w * (below[i] - gv(js - 1)), at = gv(js) + w * (seam[i] - gv(js)), hi1 = gv(js + 1) + w * (above[i] - gv(js + 1));
      if (j === js) return at; if (j === js - 1) return lo1; if (j === js + 1) return hi1;
      return j < js ? gv(0) + ((lo1 - gv(0)) * j) / (js - 1) : hi1 + ((gv(H2) - hi1) * (j - js - 1)) / (H2 - js - 1);
    };
    return { at, keep: (_j: number) => false };
  };
  // A BLOCK'S ROWS EVENED ACROSS ITS COLUMNS (`OWN_HEAD.rowEven`): each inner row's heights smoothed along it, then each of its
  // points moved along its column to its smoothed height. A row laid by each column's own length stood 0.3 to 0.8 mm higher or
  // lower on one column than on the next (each column's length its own: her nostrils, her philtrum), drawn as streaks down her
  // lips (MEASURED and pictured 2026-12-21). Not the rows `keep` keeps, nor its edges. (Her lips' seam row too: found a sample of
  // her column at a time, a millimetre apart, it stood 0.8 mm higher on one column than the next.)
  const evenedRows = (gu: (i: number) => number, vAt: (i: number, j: number) => number, A2: number, H2: number, keep: (j: number) => boolean) => {
    const E2 = H.rowEven, V = Array.from({ length: H2 + 1 }, (_, j) => Array.from({ length: A2 + 1 }, (_, i) => vAt(i, j)));
    const yAt = (i: number, v: number) => { const q = along(gu(i), v); return q ? q[1] : NaN; };
    for (let j = 1; j < H2; j++) {
      if (keep(j)) continue;
      const y0 = V[j].map((v, i) => yAt(i, v)); if (y0.some((y) => !Number.isFinite(y))) continue;
      let y = y0.slice();
      // (with a mouth, its seam row and the rows either side held at her mouth's corners and evened between them alone: evened
      // on out to the grid's edge, where the row turns down her cheek, her mouth's corners were drawn 2 mm under hers)
      const MO = HD.mouth, held = (i: number) => !!MO && Math.abs(j - MO.row) <= 1 && (i <= MO.cols[0] || i >= MO.cols[1]);
      for (let r = 0; r < E2.rounds; r++) { const prev = y.slice(); for (let i = 1; i < A2; i++) if (!held(i)) y[i] = 0.25 * prev[i - 1] + 0.5 * prev[i] + 0.25 * prev[i + 1]; }
      for (let i = 1; i < A2; i++) {
        // along its column to that height: by bisection within `reach` rings either side (her lips' rows run up their columns)
        let lo = V[j][i] - E2.reach, hi = V[j][i] + E2.reach, ylo = yAt(i, lo), yhi = yAt(i, hi);
        if (!(ylo < y[i] && y[i] < yhi)) continue;
        for (let it = 0; it < 24; it++) { const m = (lo + hi) / 2, ym = yAt(i, m); if (ym < y[i]) { lo = m; ylo = ym; } else { hi = m; yhi = ym; } }
        V[j][i] = (lo + hi) / 2;
      }
    }
    return (i: number, j: number) => V[j][i];
  };
  // HER FACE'S FINER GRIDS (`headBlocks`: her eyes', her nose's, her lips'): the grid inset `OWN_HEAD.eyeInset` of a column and a
  // ring inside its block, the band's points half way between the grid's loop and the block's at the same share of the way round
  {
    const d = H.eyeInset;
    headBlocks(HD, F).filter((b) => !b.ear).forEach(({ part: p, c0, c1, r0, r1 }) => {
      const a = c1 - c0, h = r1 - r0;
      const at2 = new Map<string, number>(); for (let v = 0; v < template.count; v++) if (template.part[v] === p) at2.set(`${template.ring[v]}:${template.col[v]}`, v);
      const gu = (i: number) => c0 + d + ((a - 2 * d) * i) / (2 * a), gv = (j: number) => r0 + d + ((h - 2 * d) * j) / (2 * h);
      const seamRows = p === OWN_PART.lips && H.lipSeam ? lipSeamRows(gu, gv, 2 * a, 2 * h) : null;
      const rowAt = seamRows ? evenedRows(gu, seamRows.at, 2 * a, 2 * h, seamRows.keep) : (_i: number, j: number) => gv(j);
      for (let j = 0; j <= 2 * h; j++) for (let i = 0; i <= 2 * a; i++) { const v = at2.get(`${j}:${i}`); if (v !== undefined) put(v, along(gu(i), rowAt(i, j))); }
      const coarse: [number, number][] = [], fine: [number, number][] = [];
      for (let i = c0; i < c1; i++) coarse.push([i, r0]); for (let r = r0; r < r1; r++) coarse.push([c1, r]); for (let i = c1; i > c0; i--) coarse.push([i, r1]); for (let r = r1; r > r0; r--) coarse.push([c0, r]);
      for (let i = 0; i < 2 * a; i++) fine.push([gu(i), gv(0)]); for (let j = 0; j < 2 * h; j++) fine.push([gu(2 * a), gv(j)]); for (let i = 2 * a; i > 0; i--) fine.push([gu(i), gv(2 * h)]); for (let j = 2 * h; j > 0; j--) fine.push([gu(0), gv(j)]);
      const n = coarse.length;
      for (let k = 0; k < (3 * n) / 2; k++) {
        const q = 4 * Math.floor(k / 3) + 1 + (k % 3), f = fine[q], cq = q / 2, ca = coarse[Math.floor(cq) % n], cb = coarse[(Math.floor(cq) + 1) % n], g = cq - Math.floor(cq);
        const c: [number, number] = [ca[0] + (cb[0] - ca[0]) * g, ca[1] + (cb[1] - ca[1]) * g];
        put(at2.get(`-1:${k}`)!, along((f[0] + c[0]) / 2, (f[1] + c[1]) / 2));
      }
    });
  }
  // HER MOUTH (`HeadPlan.mouth`, `OWN_HEAD.mouth`): her lower lip's copy of each point of the slit where her upper lip's is (her
  // mouth closed), and the pocket's rings behind them
  if (HD.mouth) {
    const MO = HD.mouth, M = H.mouth, [iL, iR] = MO.cols, n = iR - iL;
    const lipsAt = new Map<number, number>(), mouthAt = new Map<string, number>();
    for (let v = 0; v < template.count; v++) {
      if (template.part[v] === OWN_PART.lips && template.ring[v] === MO.row && !lipsAt.has(template.col[v])) lipsAt.set(template.col[v], v);
      if (template.part[v] === OWN_PART.mouth) mouthAt.set(`${template.ring[v]}:${template.col[v]}`, v);
    }
    const laid = (v: number | undefined): V3 | null => (v === undefined || !Number.isFinite(anchors[v * 3]) ? null : [anchors[v * 3], anchors[v * 3 + 1], anchors[v * 3 + 2]]);
    for (let i = iL + 1; i < iR; i++) put(mouthAt.get(`0:${i}`)!, laid(lipsAt.get(i)));
    const slit: { p: V3 | null; side: number }[] = [];
    for (let i = iL; i <= iR; i++) slit.push({ p: laid(lipsAt.get(i)), side: i === iL || i === iR ? 0 : 1 });
    for (let i = iR - 1; i > iL; i--) slit.push({ p: laid(lipsAt.get(i)), side: -1 });
    const xc = Math.max(Math.abs(slit[0].p?.[0] ?? FACE_MOUTH.cornerX), Math.abs(slit[n].p?.[0] ?? FACE_MOUTH.cornerX));
    for (let k = 1; k <= MO.rings; k++) {
      const f = k / MO.rings;
      slit.forEach(({ p, side }, t) => {
        if (!p) { put(mouthAt.get(`${k}:${t}`)!, null); return; }
        put(mouthAt.get(`${k}:${t}`)!, pocketPoint(p, side, f, Math.sqrt(Math.max(0, 1 - (p[0] / xc) ** 2)), M));
      });
    }
    // her teeth and her tongue in it (`teeth.ts`), about the seam of her lips at her middle as ours is laid
    const mid = laid(lipsAt.get(Math.round((iL + iR) / 2)));
    if (mid) layTeeth(template, { upper: OWN_PART.teethUpper, lower: OWN_PART.teethLower, tongue: OWN_PART.tongue }, MO.teeth, MO.tongue, { y: mid[1], z: mid[2] }, put);
  }
  // HER NOSTRILS (`ear.ts` `NOSTRIL`): her skin inside each nostril's block of her nose's finer grid laid flat, seen from under her
  // nose, its rings drawn in to her nostril's ceiling
  if (HD.nostril && skin.normal) {
    const NS = HD.nostril, nose = headBlocks(HD, F).find((b) => b.part === OWN_PART.nose);
    if (nose) {
      const A2 = 2 * (nose.c1 - nose.c0), noseAt = new Map<string, number>();
      for (let v = 0; v < template.count; v++) if (template.part[v] === OWN_PART.nose) noseAt.set(`${template.ring[v]}:${template.col[v]}`, v);
      const surface = { pos: skin.pos, index: skin.index, normal: skin.normal }, q = NS.quarter > 0 ? 4 : 2;
      for (const [p, side, i0, i1] of [[OWN_PART.nostrilL, 1, NS.cols[0], NS.cols[1]], [OWN_PART.nostrilR, -1, A2 - NS.cols[1], A2 - NS.cols[0]]] as const) {
        const [j0, j1] = NS.rows, lv: (number | undefined)[] = [];
        for (let i = i0; i < i1; i++) lv.push(noseAt.get(`${j0}:${i}`)); for (let j = j0; j < j1; j++) lv.push(noseAt.get(`${j}:${i1}`));
        for (let i = i1; i > i0; i--) lv.push(noseAt.get(`${j1}:${i}`)); for (let j = j1; j > j0; j--) lv.push(noseAt.get(`${j}:${i0}`));
        const at3 = new Map<string, number>(); for (let v = 0; v < template.count; v++) if (template.part[v] === p) at3.set(`${template.ring[v]}:${template.col[v]}`, v);
        const loop = lv.map((v) => (v === undefined ? null : ([anchors[v * 3], anchors[v * 3 + 1], anchors[v * 3 + 2]] as V3)));
        if (loop.some((x) => !x || !Number.isFinite(x[0]))) { for (const v of at3.values()) put(v, null); continue; }
        const laid = layEar(loop as V3[], surface, side, { outer: NS.outer, half: NS.half, quarter: NS.quarter, cols: (i1 - i0) / q, rows: (j1 - j0) / q }, NOSTRIL.lay, nostrilFrame(side));
        if (typeof process !== 'undefined' && process.env?.OWN_DEBUG) console.log(`nostril ${p}: her triangles ${laid.triangles}, turned in the flat ${laid.turned}, loop points going back ${laid.backward}, handles ${laid.handles}`);
        laid.rings.forEach((rg, k) => rg.forEach((x, i) => put(at3.get(`${k + 1}:${i}`)!, x)));
        laid.bands.forEach((bd, k) => bd.forEach((x, i) => put(at3.get(`${-1 - k}:${i}`)!, x)));
        laid.core.forEach((row, j) => row.forEach((x, i) => put(at3.get(`${101 + j}:${i + 1}`)!, x)));
      }
    }
  }
  // HER EARS (`ear.ts`): her ear's skin inside each ear's block laid flat, its rings drawn in to the floor of her concha
  if (HD.ear) {
    if (!skin.normal) throw new Error('headAnchors: her points\' facing is wanted to lay her ears');
    const surface = { pos: skin.pos, index: skin.index, normal: skin.normal };
    headBlocks(HD, F).filter((b) => b.ear).forEach(({ part: p, c0, c1, r0, r1 }) => {
      const md = (i: number) => ((i % F) + F) % F, loopV: number[] = [];
      for (let i = c0; i < c1; i++) loopV.push(headAt.get(`${r0}:${md(i)}`)!); for (let r = r0; r < r1; r++) loopV.push(headAt.get(`${r}:${md(c1)}`)!);
      for (let i = c1; i > c0; i--) loopV.push(headAt.get(`${r1}:${md(i)}`)!); for (let r = r1; r > r0; r--) loopV.push(headAt.get(`${r}:${md(c0)}`)!);
      const loop = loopV.map((v) => [anchors[v * 3], anchors[v * 3 + 1], anchors[v * 3 + 2]] as V3);
      const at2 = new Map<string, number>(); for (let v = 0; v < template.count; v++) if (template.part[v] === p) at2.set(`${template.ring[v]}:${template.col[v]}`, v);
      if (loop.some((q) => !Number.isFinite(q[0]))) { for (const v of at2.values()) put(v, null); return; }
      const E2 = HD.ear!, laid = layEar(loop, surface, p === OWN_PART.earL ? 1 : -1, { outer: E2.outer, half: E2.half, quarter: E2.quarter, cols: (c1 - c0) / 4, rows: (r1 - r0) / 4 });
      if (typeof process !== 'undefined' && process.env?.OWN_DEBUG) console.log(`ear ${p}: her triangles ${laid.triangles}, turned in the flat ${laid.turned}, loop points going back ${laid.backward}`);
      laid.rings.forEach((rg, k) => rg.forEach((q, i) => put(at2.get(`${k + 1}:${i}`)!, q)));
      laid.bands.forEach((bd, k) => bd.forEach((q, i) => put(at2.get(`${-1 - k}:${i}`)!, q)));
      laid.core.forEach((row, j) => row.forEach((q, i) => put(at2.get(`${101 + j}:${i + 1}`)!, q)));
    });
  }
  // the cap: harmonic in the plane one metre over `high`, a ray from `high` through each of its points
  const G: ([number, number] | null)[][] = Array.from({ length: S + 1 }, () => new Array(S + 1).fill(null));
  const walk = (q: number): [number, number] => (q < S ? [0, q] : q < 2 * S ? [q - S, S] : q < 3 * S ? [S, S - (q - 2 * S)] : [S - (q - 3 * S), 0]);
  for (let c = 0; c < F; c++) { const p = crown[c], [i, j] = walk((c + S / 2) % F); if (p) { const d = sub(p, hi); G[i][j] = [d[0] / d[1], d[2] / d[1]]; } }
  for (let i = 1; i < S; i++) for (let j = 1; j < S; j++) G[i][j] = [0, 0];
  for (let round = 0; round < 3000; round++) for (let i = 1; i < S; i++) for (let j = 1; j < S; j++) {
    const ns = [G[i - 1][j], G[i + 1][j], G[i][j - 1], G[i][j + 1]].filter((g): g is [number, number] => !!g);
    G[i][j] = [ns.reduce((s2, g) => s2 + g[0], 0) / ns.length, ns.reduce((s2, g) => s2 + g[1], 0) / ns.length];
  }
  for (let i = 1; i < S; i++) for (let j = 1; j < S; j++) { const g = G[i][j]!; put(headAt.get(`${K + i}:${j}`)!, firstHit(skin, headTris, off(hi), unit([g[0], 1, g[1]]))); }
    return { anchors, missed };
}
