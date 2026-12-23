/**
 * OUR OWN SKIN: THE TRUNK'S TEMPLATE (Joshua, 2026-12-20: "what about cloning the Meshy's skin and redoing it over and
 * basically rebuild it over the approved body mesh"; "Yeah, sounds good"). Her body is to be skinned again by us, part
 * by part, over her approved shape: our own points in rings and grids, our own weights from her skeleton, every point
 * labelled with what of her it is. This is the TOPOLOGY of the first part, her trunk -- which point is next to which --
 * before anything is laid on her (`fit.ts` lays it).
 *
 * THE TRUNK is a tube of `rows` rings round her, `columns` points a ring: ring 0 at her hips (the line where her legs
 * leave her trunk: over her hips' sides, down each groin's crease, under her seat along its fold), ring `rows - 1` round
 * the base of her neck. Column 0 is her front's middle, column `columns / 4` her LEFT side, `columns / 2` her back's middle,
 * `3 columns / 4` her right side (each ring runs from her front toward her left).
 *  - TWO ARM HOLES, one each side: the quads of rings `armRows[0]..armRows[1]` and of the `armColumns` columns about her
 *    side left out. Each hole's edge is a loop of `2 (armRows span + armColumns)` points: under her arm (its bottom),
 *    the back of her armpit, over her shoulder (its top), the front of her armpit -- her ARMSCYE (`fit.ts`).
 *  - THE CROTCH (a gusset): ring 0's `bridgeWidth` edges about her front's middle and the same about her back's middle
 *    joined under her by `bridgeRows` rows -- so ring 0 and the gusset leave TWO LOOPS, one round the top of each thigh
 *    (her legs' openings): ring 0 from her groin round her hip to under her seat, and the gusset's side back to her groin.
 *    Her seat is her trunk's (ring 0 runs along the fold under it), as a pelvis carries it, not her thighs'.
 *  - HER LIMBS: from each arm hole a tube of `armRings` rings down her arm to her wrist, from each leg loop `legRings`
 *    rings down her leg to above her ankle (her hands and feet are parts of their own, to come). Ring `armHeld` / `legHeld`
 *    of each is held where each stub ended in the test piece (above her elbow, at her mid-thigh), so a limb's first rings
 *    are laid as they were (Joshua, 2026-12-20: "work on the remaining body parts").
 * Quads are counter-clockwise from outside where the template is laid as written; `fit.ts` turns a part over if it is
 * laid the other way. Pure.
 */

import { buildTeeth, type TeethPlan, type TonguePlan } from './teeth';

/** What of her a point is. */
export const OWN_PART = Object.freeze({ trunk: 1, armL: 2, armR: 3, legL: 4, legR: 5, crotch: 6, footL: 15, footR: 16, handL: 17, handR: 18, neck: 19, head: 20, eyeL: 21, eyeR: 22, nose: 23, lips: 24, earL: 25, earR: 26, nostrilL: 27, nostrilR: 28, toesL: 29, toesR: 30, mouth: 31, teethUpper: 32, teethLower: 33, tongue: 34 } as const);
export type OwnPart = (typeof OWN_PART)[keyof typeof OWN_PART];
export const OWN_PART_NAMES: Readonly<Record<number, string>> = Object.freeze({ 1: 'trunk', 2: 'armL', 3: 'armR', 4: 'legL', 5: 'legR', 6: 'crotch', 15: 'footL', 16: 'footR', 17: 'handL', 18: 'handR', 19: 'neck', 20: 'head', 21: 'eyeL', 22: 'eyeR', 23: 'nose', 24: 'lips', 25: 'earL', 26: 'earR', 27: 'nostrilL', 28: 'nostrilR', 29: 'toesL', 30: 'toesR', 31: 'mouth', 32: 'teethUpper', 33: 'teethLower', 34: 'tongue' });
/** A foot's part's leg (her feet are her legs' for her weights: `weights.ts`). */
export const FOOT_LEG: Readonly<Record<number, number>> = Object.freeze({ 15: 4, 16: 5, 29: 4, 30: 5 });
/** A hand's part's arm. */
export const HAND_ARM: Readonly<Record<number, number>> = Object.freeze({ 17: 2, 18: 3 });
/**
 * A HAND'S PLAN (2026-12-21): its palm `palm` rings on from its arm's end ring at her wrist (24 points: each of her four fingers
 * three of them on her palm's side and three on its back, its last ring the WEB RING at the root of her fingers); a hole for her
 * thumb in the palm's rings `thumbRows` over its columns `thumbCols` (`handHole`: six points round it, on her palm's side by her
 * index finger, where her thumb's root joins it); each finger and her thumb a tube of six columns, `finger` / `thumb` rings,
 * closed at its tip by three quads round a point. Its columns: the palm's the arm's 0..23 (on her palm's side her index
 * finger's 0..2, her middle finger's 3..5, her ring finger's 6..8, her little finger's 9..11, then on its back from her little
 * finger back to her index finger 12..23); a finger's 24 + 6 f + k (f 0 her index finger .. 3 her little finger, k round it),
 * her thumb's 48 + k; a tip's point 60 + f (64 her thumb's).
 */
export interface HandPlan { readonly palm: number; readonly thumbRows: readonly [number, number]; readonly thumbCols: readonly [number, number]; readonly finger: number; readonly thumb: number; readonly fine?: HandFine }
/**
 * A HAND'S FINER GRID (Joshua, 2026-12-21: "1mm for all 10 fingers and toes, I'd do 3mm for the hand and feet to the wrist and
 * ankle"): each of its coarse quads cut into a grid of its own -- its palm's (her palm's rings and the web between her fingers)
 * `palm` quads a side; a finger's and her thumb's `finger` round them and `along` down them; a tip's three quads `finger` each
 * way -- and where a quad meets a coarser side (her wrist, where her palm meets her arm, which is not cut; where each finger
 * and her thumb leave her palm) a band of quads takes that side's edges in threes: each coarse edge's two ends and two points
 * between them, half way to the quad's first fine row, to three fine edges, four quads. So a finer quad's side is three times
 * its coarser neighbour's (`palm` 3 her arm's, `finger` 3 `palm`'s) or the same, and every face is a quad. Every coarse point is a corner
 * of the grid: what `HandPlan` lays is laid as it was, and the fine points are laid between (`OwnTemplate.refined`).
 * Measured on her (2026-12-21): her coarse palm's quads about 8 mm round her hand and 13 along it, her fingers' 8 round them and
 * 10 along them.
 */
export interface HandFine { readonly palm: number; readonly finger: number; readonly along: number }
/**
 * HER TOES, FIVE OF THEM (Joshua, 2026-12-21, of one piece or five: "5 and if we can rig the toes that would be cool"). Her toes
 * are cut apart from one another as her fingers are (`toes.ts`), so each is a tube of its own, as a finger is, off a WEB RING at
 * their roots:
 *  - `web` rings of the foot's columns on from its end ring over her forefoot, the last of them the web ring;
 *  - the web ring's columns over her foot (`TOE_RING`: 15 of its 30, from her foot's inner edge outward) her big toe's first
 *    `big` and each other toe's `small` after it; under her foot as many, from her little toe back to her big toe;
 *  - each toe a tube of its columns (her big toe `2 big`, each other `2 small`), `rings` rings, closed at its tip -- her big
 *    toe's by a grid `capAcross` over its top's middle by `capOver` round its sides (2 (across + over) its columns), each
 *    other's by one quad;
 *  - between each two toes one quad at the web ring, from the one's last column over her foot to the next's first and under
 *    her foot back again: the skin between them where they come apart.
 * Its columns: the forefoot's and the web ring's the foot's 0..29; a toe's 30 + its first column + k round it (her big toe
 * 30..43, then 44.., 48.., 52.., 56.. her little toe's); its cap's own points 100 + k. Its rings: the forefoot's 1..`web`, a
 * toe's `web` + 1.., its cap's points one more. Its finer grid (`fine`): each toe `toe` round, `along` along (her big toe
 * `big`, her little toe `little`), its cap `toe` both ways; the forefoot and the web between toes as her foot's round
 * (`FootFine.round`), along it `web`, its last ring of quads up to the web ring `rootAlong` times that (a side as the side it
 * meets or in three times as many: `toe` the foot's or three times it).
 */
export interface ToePlan { readonly web: number; readonly rings: number; readonly capAcross: number; readonly capOver: number; readonly fine?: { readonly toe: number; readonly along: number; readonly big: number; readonly little?: number; readonly web: number; readonly rootAlong?: number } }
/** The web ring's columns (`ToePlan`): on a foot of 30, over her foot from her foot's inner edge (MEASURED, her laid feet's end
 *  ring: columns 25..9 lie over her foot, 10..24 under it), her big toe's `big` and each other toe's `small`. */
export const TOE_RING = Object.freeze({ columns: 30, start: 25, big: 7, small: 2 });
/** Each toe's columns on the web ring, round it in the ring's order (her big toe first, her little toe last), and each toe's
 *  first column label (`ToePlan`). */
export function toeColumns(): { cols: number[][]; first: number[] } {
  const { columns: K, start, big, small } = TOE_RING, top = (j: number) => (start + j) % K, under = (j: number) => (start + K / 2 + j) % K;
  const counts = [big, small, small, small, small], cols: number[][] = [], first: number[] = [];
  let t = 0, u = K / 2, f0 = 30;
  for (const c of counts) { u -= c; cols.push([...Array.from({ length: c }, (_, k) => top(t + k)), ...Array.from({ length: c }, (_, k) => under(u + k))]); t += c; first.push(f0); f0 += 2 * c; }
  return { cols, first };
}
/** A FOOT CUT FINER (Joshua's 3 mm to the ankle): its quads `round` round it by `along` along it; `round` 1 or 3 (her leg's in
 *  threes, a quad's sides adding up to an even number of edges). */
export interface FootFine { readonly round: number; readonly along: number }
/**
 * HER NECK AND HEAD'S PLAN (2026-12-21): `neck` rings on up from the trunk's neck ring (part `neck`, rings 1..neck, the last
 * of them round her neck where it meets her head: under her jaw, under her ears, her nape), its rings 1..neck-1 of the trunk's
 * columns, then a band of quads doubling them (ring -1 of part `neck`, three points between each two of the edges of the ring
 * under it: `patches.ts` `joinRun`'s shape), so where her neck meets her head is twice the trunk's columns; her head's `rings`
 * rings of as many (rings 1..rings: column 0 her front's middle, a quarter round her left side, as the trunk's); and a CAP over her crown, a grid of (2 columns / 4) quads a side whose edge is her head's last ring
 * (its interior points `ring` rings + i, `col` j, i and j 1.. side - 1), its sides' middles at her front, left, back and right so
 * its corners are on her crown's diagonals. Every face a quad; her face's eyes, brows and lips are painted on it as on her own skin
 * (`faceRig.ts`: no holes), her ears are parts of their own, to come.
 */
export interface HeadPlan {
  readonly neck: number; readonly rings: number;
  /** the neck ring (1..neck) the band doubling her neck's columns comes up to: that ring and those over it of twice the trunk's
   *  columns (absent: `neck`, where her neck meets her head) */
  readonly band?: number;
  /** her left eye's block of the head's grid (its rings and columns, from..to, each an even number of quads): its quads made
   *  twice as fine each way (`eyeL`; her right eye's mirrored, `eyeR`) */
  readonly eye?: { readonly rings: readonly [number, number]; readonly cols: readonly [number, number] };
  /** blocks down her face's middle made twice as fine each way as an eye's is (her nose, `nose`; her lips, `lips`): its rings,
   *  from..to, and `half` its columns either side of her front's middle (each an even number of quads) */
  readonly middle?: readonly { readonly part: 'nose' | 'lips'; readonly rings: readonly [number, number]; readonly half: number }[];
  /** her left ear's block of the head's grid (its rings and columns, from..to, each a multiple of 4 quads; her right's mirrored):
   *  taken out and closed by rings drawn in on her ear (`ear.ts`): `outer` rings of its loop's points, a band halving them,
   *  `half` rings of half (the band's coarser ring the first), a band halving them again, `quarter` rings of a quarter, and a
   *  grid a quarter of the block's quads each way over the floor of her concha (`earL`, `earR`: a ring's points ring k col i,
   *  the bands' points rings -1 and -2, the grid's inner points ring 100 + its row, col its column) */
  readonly ear?: { readonly rings: readonly [number, number]; readonly cols: readonly [number, number]; readonly outer: number; readonly half: number; readonly quarter: number };
  /** her left nostril's block of her nose's finer grid (its rows and columns there, from..to; her right's mirrored about her
   *  middle), taken out and closed as an ear's is (`ear.ts`, `NOSTRIL`): `outer` rings of its loop's points, a band halving them,
   *  `half` rings of half, (with `quarter` over 0) a band halving them again and `quarter` of a quarter, and a grid over its floor
   *  (`nostrilL`, `nostrilR`, numbered as an ear's) */
  readonly nostril?: { readonly rows: readonly [number, number]; readonly cols: readonly [number, number]; readonly outer: number; readonly half: number; readonly quarter: number };
  /** HER MOUTH, OPEN (2026-12-21): her lips' finer grid split along its row `row` (her lips' seam: `anchors.ts` `OWN_HEAD.lipSeam`)
   *  between its columns `cols` (her mouth's corners, kept one point each): the row's points between them her upper lip's, and a
   *  copy of each her lower lip's (`mouth`, ring 0, its lips' column); the slit between closed by a pocket drawn in behind her lips,
   *  `rings` rings of the slit's points (`mouth`, ring k, col t round the slit: t 0 the corner at `cols[0]`, along her upper lip to
   *  the corner at `cols[1]`, t n, and back along her lower lip), its last ring closed by a row of quads, each point of its upper
   *  lip with the next of its lower's. Closed, the two lips' points lie together; her jaw opens them. In the pocket, her `teeth`
   *  (`teethUpper`, `teethLower`) and her `tongue` (`tongue`), each a closed shell of their own (`teeth.ts`). */
  readonly mouth?: { readonly row: number; readonly cols: readonly [number, number]; readonly rings: number; readonly teeth?: TeethPlan; readonly tongue?: TonguePlan };
}

/** A block of her head's grid made twice as fine each way: its part, its columns c0..c1 (c0 below 0 round past her front's middle,
 *  column F + c0) and its rings r0..r1. Two blocks may share an edge, never a quad. */
export interface HeadBlock { readonly part: number; readonly c0: number; readonly c1: number; readonly r0: number; readonly r1: number; readonly ear?: boolean }
/** Her head's finer blocks (`HeadPlan.eye`, her left eye's and her right's mirrored; `HeadPlan.middle`), on a head of F columns. */
export function headBlocks(head: HeadPlan, F: number): HeadBlock[] {
  const out: HeadBlock[] = [];
  if (head.eye) {
    const { rings: [r0, r1], cols: [c0, c1] } = head.eye;
    out.push({ part: OWN_PART.eyeL, c0, c1, r0, r1 }, { part: OWN_PART.eyeR, c0: F - c1, c1: F - c0, r0, r1 });
  }
  for (const m of head.middle ?? []) out.push({ part: OWN_PART[m.part], c0: -m.half, c1: m.half, r0: m.rings[0], r1: m.rings[1] });
  if (head.ear) {
    const { rings: [r0, r1], cols: [c0, c1] } = head.ear;
    out.push({ part: OWN_PART.earL, c0, c1, r0, r1, ear: true }, { part: OWN_PART.earR, c0: F - c1, c1: F - c0, r0, r1, ear: true });
  }
  for (const b of out) if ((b.c1 - b.c0) % 2 || (b.r1 - b.r0) % 2) throw new Error('headBlocks: a block wants an even number of columns and rings');
  for (const b of out) if (b.ear && ((b.c1 - b.c0) % 4 || (b.r1 - b.r0) % 4)) throw new Error('headBlocks: an ear\'s block wants a multiple of 4 columns and rings');
  return out;
}

export interface TrunkPlan {
  /** points round her trunk a ring (a multiple of 4: her front, left, back and right each on a column) */
  readonly columns: number;
  /** rings from her hips to the base of her neck */
  readonly rows: number;
  /** the arm holes' bottom and top rings */
  readonly armRows: readonly [number, number];
  /** columns of an arm hole, centred on her side (even) */
  readonly armColumns: number;
  /** ring 0's edges about her front's and her back's middle that the gusset joins (even) */
  readonly bridgeWidth: number;
  /** the gusset's rows from front to back */
  readonly bridgeRows: number;
  /** each arm's rings past its hole (to her wrist), each leg's past its loop (to above her ankle) */
  readonly armRings: number;
  readonly legRings: number;
  /** the ring of each arm, and of each leg, held by rays where the test piece's stub ended (`anchors.ts` `OWN_STUB_END`);
   *  equal to `armRings` / `legRings` (or absent) for a stub with nothing past it */
  readonly armHeld?: number;
  readonly legHeld?: number;
  /** each foot's rings past its leg's end ring, round her heel and along her foot to the root of her toes (`anchors.ts`
   *  `OWN_FOOT`); absent or 0, no foot */
  readonly footRings?: number;
  /** each foot cut finer (`FootFine`); absent, as laid */
  readonly footFine?: FootFine;
  /** each foot's toes (`ToePlan`), on from its end ring; absent, her feet end open behind her toes */
  readonly toes?: ToePlan;
  /** each hand (`HandPlan`), on from its arm's end ring; absent, no hands (her arms end open at her wrists) */
  readonly hand?: HandPlan;
  /** her neck and head (`HeadPlan`), on from the trunk's neck ring; absent, our skin ends open round the base of her neck */
  readonly head?: HeadPlan;
  /** her body cut as fine as her own skin once all of it is laid (`bodyFine.ts` `refineBody`); absent, as laid */
  readonly bodyFine?: import('./bodyFine').BodyFine;
}

/**
 * GAME TUNING (the test piece, 2026-12-20): 56 columns -- 1.3 cm a column round her waist, 1.9 round her hips, about 2.5
 * over a 200% bump; 38 rings, 1.6 to 2.2 cm apart; arm holes of 6 + 6 (24 points round her armscye, some 40 cm); a
 * gusset 6 wide and 8 long; stubs to above her elbow (9 rings) and to mid-thigh (12), held there; her limbs on from there
 * to her wrist and to above her ankle (2026-12-21), their rings about as far apart as the stubs'.
 */
export const TRUNK_PLAN: TrunkPlan = Object.freeze({
  columns: 56, rows: 38, armRows: Object.freeze([25, 31] as const), armColumns: 6, bridgeWidth: 6, bridgeRows: 8,
  armRings: 27, legRings: 46, armHeld: 9, legHeld: 12, footRings: 18,
});
/** Her neck and head, IN PROGRESS (2026-12-21): not in `TRUNK_PLAN` yet -- `scripts/ownSkin/trunk.mts` lays them with OWN_HEAD=1.
 *  GAME TUNING: eight rings up her neck (about 9 mm apart in front, 1.2 cm at her sides), the band doubling its columns half way
 *  up it (under ring 5); 112 columns and 40 rings over her head. PICTURED 2026-12-21: five rings 1.5 to 2 cm apart with the band
 *  where her neck meets her head, at the corner of her throat and the underside of her jaw, its quads drew a comb of shade under
 *  her chin; under that ring (eight rings) and with that ring 4 and 8 mm lower, fainter streaks hung under her jaw still, the
 *  band's quads a 4-column pattern of facings; half way up her neck (ring 5) and low (ring 2) none, her throat smooth. */
export const HEAD_PLAN: HeadPlan = Object.freeze({
  neck: 8, band: 5, rings: 40, eye: Object.freeze({ rings: Object.freeze([21, 29] as const), cols: Object.freeze([3, 19] as const) }),
  // MEASURED on our head as laid (2026-12-21, the ring and column nearest each of her landmarks): her nose's tip ring 19, the foot
  // of her nose (subnasale) ring 15, its wings ring 17 column 6, where it leaves her cheek ring 21 column 4; her lips' corners
  // ring 13 column 8, her lower lip's foot ring 8, her chin ring 7. Each block two columns past what it holds (GAME TUNING). Her
  // lips' block down over her chin to its underside (ring 3; it ended at her chin, ring 7, and where its band turned its corners
  // there our facing was 13 degrees off hers, drawn as a V of creases across her chin: MEASURED and pictured 2026-12-21).
  middle: Object.freeze([
    Object.freeze({ part: 'nose' as const, rings: Object.freeze([15, 21] as const), half: 8 }),
    Object.freeze({ part: 'lips' as const, rings: Object.freeze([3, 15] as const), half: 10 }),
  ]),
  // her ear's block: her ear (MEASURED from her side: y 1.545 to 1.597, z -0.113 to -0.078) and 1 to 2.5 cm round it (on our head
  // as laid, her ear's front 2.4 cm behind column 28, her helix's back 1.3 cm before column 44, her lobe 1.8 cm over ring 3); its
  // rings and bands as many as keep its quads about as long round as across (`ear.ts`: GAME TUNING)
  ear: Object.freeze({ rings: Object.freeze([3, 27] as const), cols: Object.freeze([28, 44] as const), outer: 14, half: 6, quarter: 2 }),
  // her nostril's block of her nose's finer grid: rows 1..7 (from her nose's foot forward to under its tip), columns 17..25 (1.8 to
  // 13 mm off her middle) -- MEASURED 2026-12-21, her nostril's pit seen from under her nose (where a ray straight up meets her over
  // 1.5435 m) at x 5 to 8 mm, z 16 to 18 mm, and our nose's grid dipping into it at columns 19..21, rows 3..6; GAME TUNING
  nostril: Object.freeze({ rows: Object.freeze([1, 7] as const), cols: Object.freeze([17, 25] as const), outer: 4, half: 3, quarter: 0 }),
  // her mouth: her lips' grid's row 18 (where her seam is laid: MEASURED, `lipSeamRows`' row at her middle), its corners at columns
  // 2 and 38 (|x| 24 mm, the room's corners of her mouth, `faceRig.ts` FACE_MOUTH), a pocket of 6 rings (GAME TUNING)
  mouth: Object.freeze({
    row: 18, cols: Object.freeze([2, 38] as const), rings: 6,
    // her teeth, five a side in each jaw (her incisors, canines and premolars: what an open mouth shows), each 9 rings of 12; her
    // tongue 12 rings of 16 (GAME TUNING; `teeth.ts`)
    teeth: Object.freeze({ perSide: 5, around: 12, rings: 9 }), tongue: Object.freeze({ around: 16, rings: 12 }),
  }),
});
/** Her hands, IN PROGRESS (2026-12-21): not in `TRUNK_PLAN` yet -- `scripts/ownSkin/trunk.mts` lays them with OWN_HANDS=1. Her
 *  fingers lie on her drawn fingers; her thumb and her palm's side under her fingers are not right yet (CLAUDE.md). */
export const HAND_PLAN: HandPlan = Object.freeze({ palm: 7, thumbRows: Object.freeze([4, 5] as const), thumbCols: Object.freeze([1, 2] as const), finger: 6, thumb: 5 });
/**
 * A hand's finer grid at Joshua's spacing (2026-12-21: fingers and thumb 1 mm, palm 3 mm to the wrist): her coarse palm's quads
 * (about 8 mm round her hand by 13 along it, MEASURED) in threes each way, 2.7 by 4.3 mm; her fingers' (8 round by 10 along) in
 * nines round them and tens along, 0.9 by 1 mm. A side is cut as the side it meets or in three times as many (a quad's sides
 * add up to an even number of edges), so a palm is cut in 1 or 3 and a finger round it as its palm or three times it: for 1.5 mm,
 * 3, 9, 7 (0.9 by 1.4 mm).
 */
export const HAND_FINE: HandFine = Object.freeze({ palm: 3, finger: 9, along: 10 });
/** Her toes (`ToePlan`), IN PROGRESS (2026-12-21): not in `TRUNK_PLAN` yet -- `scripts/ownSkin/trunk.mts` lays them with OWN_TOES=1.
 *  GAME TUNING: three rings over her forefoot, four along each toe, her big toe's tip a grid 4 by 3; cut finer at his spacing
 *  (each toe 9 round, her big toe 10 along and the others 6, her forefoot 3 round and 4 along: about 1 mm on her toes). */
export const TOE_PLAN: ToePlan = Object.freeze({ web: 3, rings: 4, capAcross: 4, capOver: 3, fine: Object.freeze({ toe: 9, along: 6, big: 10, little: 3, web: 4, rootAlong: 3 }) });
/** Her feet cut finer at his spacing (2026-12-21, "3mm for the hand and feet to the wrist and ankle"): her foot's coarse quads
 *  (5 to 12 mm round it, 10 to 19 along it, MEASURED) in threes round and fours along, about 3 mm. GAME TUNING. */
export const FOOT_FINE: FootFine = Object.freeze({ round: 3, along: 4 });

export interface OwnLoops {
  /** ring `rows - 1`, columns 0.. */
  readonly neck: Uint32Array;
  /** each arm hole's edge, from under her arm at its front corner, under her arm to its back, up the back of her armpit,
   *  over her shoulder to the front, down the front of her armpit */
  readonly armL: Uint32Array; readonly armR: Uint32Array;
  /** each leg's loop, from her groin (ring 0 at the gusset's front corner) round her hip to under her seat, then along
   *  the gusset's side back to her groin */
  readonly legL: Uint32Array; readonly legR: Uint32Array;
  /** each limb's last ring (at her wrist, above her ankle), in its loop's order */
  readonly armEndL: Uint32Array; readonly armEndR: Uint32Array; readonly legEndL: Uint32Array; readonly legEndR: Uint32Array;
  /** each foot's last ring (round the root of her toes), in its leg's order; its leg's end where there is no foot */
  readonly footEndL: Uint32Array; readonly footEndR: Uint32Array;
  /** ring 0's front band and back band (the gusset's two ends), each from her right to her left */
  readonly front: Uint32Array; readonly back: Uint32Array;
  /** her neck's last ring (where it meets her head) and her head's last ring (the cap's edge), where there is a head */
  readonly jaw?: Uint32Array; readonly crown?: Uint32Array;
}

export interface OwnTemplate {
  readonly plan: TrunkPlan;
  readonly count: number;
  /** each point: `OWN_PART` */
  readonly part: Uint8Array;
  /** each point: its ring (trunk: 0 at her hips; a stub: 0 its hole's or loop's own points, 1.. down the limb; the gusset: its row) */
  readonly ring: Int16Array;
  /** each point: its column (trunk: round her from her front toward her left; a stub: round its loop; the gusset: across, from her right) */
  readonly col: Int16Array;
  /** four points a quad */
  readonly quads: Uint32Array;
  /** each quad: its part */
  readonly quadPart: Uint8Array;
  readonly loops: OwnLoops;
  /** each point cut into a hand's finer grid (`HandFine`), in `trunkTemplate`'s own numbering (an insert drops it): the coarse
   *  quad it lies in (its corners `a`, `b`, `c`, `d`; `a` -1 for every other point) and where in it (`u` from a to b, `v` from a
   *  to d, 0..1, its place the corners' bilinear mix); and the hands' coarse quads, which the fine ones replace. Its labels (ring
   *  and column) are its nearest coarse corner's: `handPoint`-style look-ups find the coarse point, made first. */
  readonly refined?: { readonly a: Int32Array; readonly b: Int32Array; readonly c: Int32Array; readonly d: Int32Array; readonly u: Float32Array; readonly v: Float32Array; readonly coarse: Uint32Array };
}

const mod = (a: number, n: number) => ((a % n) + n) % n;

/** The trunk's template from its plan. */
export function trunkTemplate(plan: TrunkPlan = TRUNK_PLAN): OwnTemplate {
  const N = plan.columns, R = plan.rows, [ra0, ra1] = plan.armRows, dc = plan.armColumns, W = plan.bridgeWidth, M = plan.bridgeRows;
  if (N % 4 || dc % 2 || W % 2 || ra1 <= ra0 || ra1 >= R - 1) throw new Error('trunkTemplate: a plan that does not close');
  const part: number[] = [], ring: number[] = [], col: number[] = [], quads: number[] = [], quadPart: number[] = [];
  const add = (p: number, r: number, c: number) => { part.push(p); ring.push(r); col.push(c); return part.length - 1; };
  const quad = (a: number, b: number, c: number, d: number, p: number) => { quads.push(a, b, c, d); quadPart.push(p); };

  // ---- the trunk's grid, its arm holes' insides left out
  const left = N / 4, right = (3 * N) / 4;
  const holeCols = (side: number) => [side - dc / 2, side + dc / 2] as const;
  const inHole = (r: number, c: number) => {
    if (r <= ra0 || r >= ra1) return false;
    for (const side of [left, right]) { const [a, b] = holeCols(side); if (c > a && c < b) return true; }
    return false;
  };
  const T: number[][] = [];
  for (let r = 0; r < R; r++) { T.push([]); for (let c = 0; c < N; c++) T[r].push(inHole(r, c) ? -1 : add(OWN_PART.trunk, r, c)); }
  const quadInHole = (r: number, c: number) => {
    if (r < ra0 || r >= ra1) return false;
    for (const side of [left, right]) { const [a, b] = holeCols(side); if (c >= a && c < b) return true; }
    return false;
  };
  for (let r = 0; r < R - 1; r++) for (let c = 0; c < N; c++) {
    if (quadInHole(r, c)) continue;
    quad(T[r][c], T[r][mod(c + 1, N)], T[r + 1][mod(c + 1, N)], T[r + 1][c], OWN_PART.trunk);
  }

  // ---- each arm hole's loop: under her arm (front to back), up the back of her armpit, over her shoulder (back to front),
  // down the front of her armpit. On her left the front of the hole is its lower column; on her right (the mirror) its upper.
  const holeLoop = (side: number): number[] => {
    const [a, b] = holeCols(side), mirrored = side === right;
    const fwd = mirrored ? b : a, aft = mirrored ? a : b, step = mirrored ? -1 : 1, out: number[] = [];
    for (let k = 0; k < dc; k++) out.push(T[ra0][fwd + step * k]);
    for (let k = 0; k < ra1 - ra0; k++) out.push(T[ra0 + k][aft]);
    for (let k = 0; k < dc; k++) out.push(T[ra1][aft - step * k]);
    for (let k = 0; k < ra1 - ra0; k++) out.push(T[ra1 - k][fwd]);
    return out;
  };
  const armL = holeLoop(left), armR = holeLoop(right);

  // ---- the gusset: ring 0's front band (columns -W/2..W/2, from her right to her left) joined under her to its back band
  // (columns N/2 + W/2 .. N/2 - W/2: her right to her left, behind her)
  const front: number[] = [], back: number[] = [];
  for (let i = 0; i <= W; i++) { front.push(T[0][mod(i - W / 2, N)]); back.push(T[0][mod(N / 2 + W / 2 - i, N)]); }
  const B: number[][] = [front];
  for (let m = 1; m < M; m++) { const row: number[] = []; for (let i = 0; i <= W; i++) row.push(add(OWN_PART.crotch, m, i)); B.push(row); }
  B.push(back);
  for (let m = 0; m < M; m++) for (let i = 0; i < W; i++) quad(B[m][i + 1], B[m][i], B[m + 1][i], B[m + 1][i + 1], OWN_PART.crotch);

  // ---- each leg's loop: ring 0 from the front band's end round her hip to the back band's end, then the gusset's side
  // from behind her forward to her groin
  const legLoop = (isLeft: boolean): number[] => {
    const out: number[] = [];
    const span = N / 2 - W;
    for (let k = 0; k < span; k++) out.push(T[0][isLeft ? W / 2 + k : mod(-W / 2 - k, N)]);
    const side = isLeft ? W : 0;
    for (let m = M; m > 0; m--) out.push(B[m][side]);
    return out;
  };
  const legL = legLoop(true), legR = legLoop(false);

  // ---- stubs: a tube of rings off a loop
  const stub = (loop: number[], rings: number, p: OwnPart): number[] => {
    const K = loop.length;
    let prev = loop;
    for (let j = 1; j <= rings; j++) {
      const now: number[] = [];
      for (let k = 0; k < K; k++) now.push(add(p, j, k));
      for (let k = 0; k < K; k++) quad(prev[k], prev[(k + 1) % K], now[(k + 1) % K], now[k], p);
      prev = now;
    }
    return prev;
  };
  const armEndL = stub(armL, plan.armRings, OWN_PART.armL), armEndR = stub(armR, plan.armRings, OWN_PART.armR);
  const legEndL = stub(legL, plan.legRings, OWN_PART.legL), legEndR = stub(legR, plan.legRings, OWN_PART.legR);
  // ---- each foot: on from its leg's end ring, its own part, its rings counted from 1 (`footRings`)
  const F = plan.footRings ?? 0;
  const footEndL = F > 0 ? stub(legEndL, F, OWN_PART.footL) : legEndL, footEndR = F > 0 ? stub(legEndR, F, OWN_PART.footR) : legEndR;
  // ---- each foot's toes (`ToePlan`): its forefoot's rings on from its end ring to the web ring, each toe's tube off it, the
  // web between each two, each toe's tip
  const TP = plan.toes;
  const toes = (end: number[], p: number) => {
    if (!TP || F <= 0) return;
    const K = end.length, { cols, first } = toeColumns();
    if (K !== TOE_RING.columns) throw new Error(`trunkTemplate: her toes want a foot of ${TOE_RING.columns} columns, not ${K}`);
    const web = TP.web > 0 ? stub(end, TP.web, p as OwnPart) : end;
    cols.forEach((cs, s) => {
      const loop = cs.map((c) => web[c]), n = loop.length;
      let prev = loop;
      for (let j = 1; j <= TP.rings; j++) {
        const now = loop.map((_, k) => add(p, TP.web + j, first[s] + k));
        for (let k = 0; k < n; k++) quad(prev[k], prev[(k + 1) % n], now[(k + 1) % n], now[k], p);
        prev = now;
      }
      if (n === 4) { quad(prev[0], prev[1], prev[2], prev[3], p); return; }
      // her big toe's tip: a grid over its top's middle (`capAcross`) and round its sides (`capOver`), its edges its last ring
      const a = TP.capAcross, b = TP.capOver;
      if (2 * (a + b) !== n) throw new Error(`trunkTemplate: her big toe's tip ${a} by ${b} wants its ${n} columns`);
      const c0 = (n / 2 - 1 - a) / 2, G: number[][] = [];
      for (let i = 0; i <= a; i++) {
        G.push([]);
        for (let j = 0; j <= b; j++) {
          const edge = j === 0 ? c0 + i : i === a ? c0 + a + j : j === b ? c0 + a + b + (a - i) : i === 0 ? c0 + 2 * a + b + (b - j) : -1;
          G[i].push(edge >= 0 ? prev[edge % n] : add(p, TP.web + TP.rings + 1, 100 + (i - 1) * (b - 1) + (j - 1)));
        }
      }
      for (let i = 0; i < a; i++) for (let j = 0; j < b; j++) quad(G[i][j], G[i + 1][j], G[i + 1][j + 1], G[i][j + 1], p);
    });
    // the web between each two toes: from the one's last column over her foot to the next's first, under her foot back again
    for (let s = 0; s + 1 < cols.length; s++) { const A = cols[s], B = cols[s + 1], h = A.length / 2, g = B.length / 2; quad(web[A[h - 1]], web[B[0]], web[B[2 * g - 1]], web[A[h]], p); }
  };
  toes(footEndL, OWN_PART.toesL); toes(footEndR, OWN_PART.toesR);
  // ---- each hand (`HandPlan`): its palm on from its arm's end ring, its four fingers off its web ring, its thumb off a hole
  const HP = plan.hand;
  const tube = (loop: number[], R: number, p: number, col0: number, capCol: number) => {
    let prev = loop;
    for (let j = 1; j <= R; j++) {
      const now = loop.map((_, k) => add(p, j, col0 + k));
      for (let k = 0; k < loop.length; k++) quad(prev[k], prev[(k + 1) % loop.length], now[(k + 1) % loop.length], now[k], p);
      prev = now;
    }
    const c = add(p, R + 1, capCol);
    quad(prev[0], prev[1], prev[2], c, p); quad(prev[2], prev[3], prev[4], c, p); quad(prev[4], prev[5], prev[0], c, p);
  };
  const hand = (end: number[], p: number) => {
    if (!HP) return;
    const K = end.length, [t0, t1] = HP.thumbRows, [c0, cn] = HP.thumbCols, inHole = (k: number) => (k - c0 + K) % K < cn;
    if (K !== 24) throw new Error('trunkTemplate: a hand wants an arm of 24 columns');
    const rings = [end];
    for (let r = 1; r <= HP.palm; r++) {
      const now = end.map((_, k) => add(p, r, k)), prev = rings[r - 1];
      for (let k = 0; k < K; k++) if (!(inHole(k) && r > t0 && r <= t1)) quad(prev[k], prev[(k + 1) % K], now[(k + 1) % K], now[k], p);
      rings.push(now);
    }
    const web = rings[HP.palm], under = (f: number) => 12 + 3 * (3 - f);
    for (let f = 0; f < 4; f++) tube([3 * f, 3 * f + 1, 3 * f + 2, under(f), under(f) + 1, under(f) + 2].map((i) => web[i]), HP.finger, p, 24 + 6 * f, 60 + f);
    for (let f = 0; f < 3; f++) quad(web[3 * f + 2], web[3 * f + 3], web[under(f + 1) + 2], web[under(f)], p);
    tube(handHole(rings, HP, K), HP.thumb, p, 48, 64);
  };
  hand(armEndL, OWN_PART.handL); hand(armEndR, OWN_PART.handR);
  // ---- her neck and head (`HeadPlan`)
  const HD = plan.head;
  let jaw: number[] | undefined, crown: number[] | undefined;
  if (HD) {
    if (N % 2) throw new Error('trunkTemplate: a head wants an even number of columns');
    let prev = T[R - 1];
    const K0 = HD.band ?? HD.neck, F = 2 * N;
    for (let j = 1; j < K0; j++) {
      const now = prev.map((_, c) => add(OWN_PART.neck, j, c));
      for (let c = 0; c < N; c++) quad(prev[c], prev[(c + 1) % N], now[(c + 1) % N], now[c], OWN_PART.neck);
      prev = now;
    }
    // the band doubling her neck's columns, ON HER NECK: for each two of the edges of the ring under it, three points between
    // (ring -1 of part `neck`) and six quads; ring `band` and those over it twice her neck's columns (its column 2c over the
    // neck's column c), where her neck meets her head (ring `neck`) and on up her head
    const mid = Array.from({ length: (3 * N) / 2 }, (_, k) => add(OWN_PART.neck, -1, k));
    let up = Array.from({ length: F }, (_, i) => add(OWN_PART.neck, K0, i));
    for (let p = 0; p < N / 2; p++) {
      const C0 = prev[2 * p], C1 = prev[2 * p + 1], C2 = prev[(2 * p + 2) % N], f = (k: number) => up[(4 * p + k) % F], A = mid[3 * p], B = mid[3 * p + 1], D = mid[3 * p + 2];
      quad(C0, A, f(1), f(0), OWN_PART.neck); quad(A, B, f(2), f(1), OWN_PART.neck); quad(B, D, f(3), f(2), OWN_PART.neck); quad(D, C2, f(4), f(3), OWN_PART.neck);
      quad(C0, C1, B, A, OWN_PART.neck); quad(C1, C2, D, B, OWN_PART.neck);
    }
    for (let j = K0 + 1; j <= HD.neck; j++) {
      const now = up.map((_, c) => add(OWN_PART.neck, j, c));
      for (let c = 0; c < F; c++) quad(up[c], up[(c + 1) % F], now[(c + 1) % F], now[c], OWN_PART.neck);
      up = now;
    }
    jaw = up;
    let ring = Array.from({ length: F }, (_, i) => add(OWN_PART.head, 1, i));
    for (let i = 0; i < F; i++) quad(jaw[i], jaw[(i + 1) % F], ring[(i + 1) % F], ring[i], OWN_PART.head);
    // her face's finer blocks (`headBlocks`: her eyes', her nose's, her lips'): no point inside, no quad
    const blocks = headBlocks(HD, F), md = (i: number) => ((i % F) + F) % F, rel = (b: HeadBlock, i: number) => md(i - b.c0);
    const inside = (r: number, i: number) => blocks.some((b) => r > b.r0 && r < b.r1 && rel(b, i) > 0 && rel(b, i) < b.c1 - b.c0);
    const quadIn = (r: number, i: number) => blocks.some((b) => r >= b.r0 && r < b.r1 && rel(b, i) < b.c1 - b.c0);
    for (let r = 1; r < HD.rings; r++) for (let i = 0; i < F; i++) if (blocks.filter((b) => r >= b.r0 && r < b.r1 && rel(b, i) < b.c1 - b.c0).length > 1) throw new Error('trunkTemplate: two of her face\'s blocks share a quad');
    const H: number[][] = [[], ring];
    for (let j = 2; j <= HD.rings; j++) {
      const now = ring.map((_, i) => (inside(j, i) ? -1 : add(OWN_PART.head, j, i)));
      for (let i = 0; i < F; i++) if (!quadIn(j - 1, i)) quad(ring[i], ring[(i + 1) % F], now[(i + 1) % F], now[i], OWN_PART.head);
      ring = now; H.push(now);
    }
    crown = ring;
    // EACH BLOCK, TWICE AS FINE: its loop (along its bottom ring, up its right column, back along its top ring, down its left
    // column), a band doubling it (`joinRun`'s shape), and inside a grid of twice its quads each way (its part, `eyeL`, `eyeR`,
    // `nose`, `lips`: the band's points ring -1, the grid's its row and column, 0 at its bottom left)
    if (blocks.length) {
      const join = (coarse: number[], fine: number[], mid: number[], p: number) => {
        const n = coarse.length;
        for (let q = 0; q < n / 2; q++) {
          const C0 = coarse[2 * q], C1 = coarse[2 * q + 1], C2 = coarse[(2 * q + 2) % n], f = (k: number) => fine[(4 * q + k) % (2 * n)], A = mid[3 * q], B = mid[3 * q + 1], D = mid[3 * q + 2];
          quad(C0, A, f(1), f(0), p); quad(A, B, f(2), f(1), p); quad(B, D, f(3), f(2), p); quad(D, C2, f(4), f(3), p); quad(C0, C1, B, A, p); quad(C1, C2, D, B, p);
        }
      };
      // A CUP (`ear.ts`): rings of the loop's points drawn in, a band halving them, rings of half, (with `quarter` over 0) a band
      // halving them again and rings of a quarter, a grid `ca` by `ch` over its floor -- her ears, her nostrils
      const cup = (loop: number[], p: number, E2: { outer: number; half: number; quarter: number }, ca: number, ch: number) => {
        const M = loop.length, ring = (k: number, m: number) => Array.from({ length: m }, (_, i) => add(p, k, i));
        const band = (outer: number[], inner: number[]) => { for (let j = 0; j < outer.length; j++) quad(outer[j], outer[(j + 1) % outer.length], inner[(j + 1) % inner.length], inner[j], p); };
        const halve = (fine: number[], coarse: number[], mid: number[]) => {
          const n = coarse.length;
          for (let q = 0; q < n / 2; q++) {
            const C0 = coarse[2 * q], C1 = coarse[2 * q + 1], C2 = coarse[(2 * q + 2) % n], f = (k: number) => fine[(4 * q + k) % (2 * n)], A = mid[3 * q], B = mid[3 * q + 1], D = mid[3 * q + 2];
            quad(f(0), f(1), A, C0, p); quad(f(1), f(2), B, A, p); quad(f(2), f(3), D, B, p); quad(f(3), f(4), C2, D, p); quad(A, B, C1, C0, p); quad(B, D, C2, C1, p);
          }
        };
        let outer = loop, k = 0;
        for (let j = 0; j < E2.outer; j++) { const now = ring(++k, M); band(outer, now); outer = now; }
        { const now = ring(++k, M / 2); halve(outer, now, Array.from({ length: (3 * M) / 4 }, (_, i) => add(p, -1, i))); outer = now; }
        for (let j = 1; j < E2.half; j++) { const now = ring(++k, M / 2); band(outer, now); outer = now; }
        if (E2.quarter > 0) { const now = ring(++k, M / 4); halve(outer, now, Array.from({ length: (3 * M) / 8 }, (_, i) => add(p, -2, i))); outer = now; }
        for (let j = 1; j < E2.quarter; j++) { const now = ring(++k, M / 4); band(outer, now); outer = now; }
        if (2 * (ca + ch) !== outer.length) throw new Error(`trunkTemplate: a cup's grid ${ca} by ${ch} on a ring of ${outer.length}`);
        const Gc: number[][] = Array.from({ length: ch + 1 }, (_, j) => Array.from({ length: ca + 1 }, (_, i) => (j > 0 && j < ch && i > 0 && i < ca ? add(p, 100 + j, i) : -1)));
        const walk: [number, number][] = [];
        for (let i = 0; i < ca; i++) walk.push([0, i]); for (let j = 0; j < ch; j++) walk.push([j, ca]); for (let i = ca; i > 0; i--) walk.push([ch, i]); for (let j = ch; j > 0; j--) walk.push([j, 0]);
        walk.forEach(([j, i], q) => { Gc[j][i] = outer[q]; });
        for (let j = 0; j < ch; j++) for (let i = 0; i < ca; i++) quad(Gc[j][i], Gc[j][i + 1], Gc[j + 1][i + 1], Gc[j + 1][i], p);
      };
      blocks.forEach((b) => {
        const p = b.part, a = b.c1 - b.c0, h = b.r1 - b.r0;
        const loop: number[] = [];
        for (let i = b.c0; i < b.c1; i++) loop.push(H[b.r0][md(i)]);
        for (let r = b.r0; r < b.r1; r++) loop.push(H[r][md(b.c1)]);
        for (let i = b.c1; i > b.c0; i--) loop.push(H[b.r1][md(i)]);
        for (let r = b.r1; r > b.r0; r--) loop.push(H[r][md(b.c0)]);
        if (b.ear && HD.ear) { cup(loop, p, HD.ear, a / 4, h / 4); return; }
        const A2 = 2 * a, H2 = 2 * h;
        // her nostrils' blocks in her nose's finer grid (`HeadPlan.nostril`; her right's mirrored about her middle): no point
        // inside, no quad
        const NS = p === OWN_PART.nose && HD.nostril ? HD.nostril : undefined;
        const holes = NS ? [{ part: OWN_PART.nostrilL, i0: NS.cols[0], i1: NS.cols[1] }, { part: OWN_PART.nostrilR, i0: A2 - NS.cols[1], i1: A2 - NS.cols[0] }].map((o) => ({ ...o, j0: NS.rows[0], j1: NS.rows[1] })) : [];
        const inHole = (j: number, i: number) => holes.some((o) => j > o.j0 && j < o.j1 && i > o.i0 && i < o.i1);
        const quadInHole = (j: number, i: number) => holes.some((o) => j >= o.j0 && j < o.j1 && i >= o.i0 && i < o.i1);
        const G2: number[][] = Array.from({ length: H2 + 1 }, (_, j) => Array.from({ length: A2 + 1 }, (_, i) => (inHole(j, i) ? -1 : add(p, j, i))));
        const fine: number[] = [];
        for (let i = 0; i < A2; i++) fine.push(G2[0][i]);
        for (let j = 0; j < H2; j++) fine.push(G2[j][A2]);
        for (let i = A2; i > 0; i--) fine.push(G2[H2][i]);
        for (let j = H2; j > 0; j--) fine.push(G2[j][0]);
        join(loop, fine, Array.from({ length: (3 * loop.length) / 2 }, (_, k) => add(p, -1, k)), p);
        // her mouth (`HeadPlan.mouth`): her lower lip's copy of the seam row between her mouth's corners
        const MO = p === OWN_PART.lips ? HD.mouth : undefined;
        if (MO && (MO.row < 1 || MO.row >= H2 || MO.cols[0] < 1 || MO.cols[1] > A2 - 1 || MO.cols[1] - MO.cols[0] < 3 || MO.rings < 1)) throw new Error('trunkTemplate: a mouth wants its row and corners inside her lips\' grid');
        const low = new Map<number, number>(); if (MO) for (let i = MO.cols[0] + 1; i < MO.cols[1]; i++) low.set(i, add(OWN_PART.mouth, 0, i));
        const G2at = (j: number, i: number) => (MO && j === MO.row && low.has(i) ? low.get(i)! : G2[j][i]);
        for (let j = 0; j < H2; j++) for (let i = 0; i < A2; i++) if (!quadInHole(j, i)) {
          // (the quads under the seam row -- her lower lip's -- on her lower lip's copy of it)
          if (MO && j === MO.row - 1) quad(G2[j][i], G2[j][i + 1], G2at(j + 1, i + 1), G2at(j + 1, i), p);
          else quad(G2[j][i], G2[j][i + 1], G2[j + 1][i + 1], G2[j + 1][i], p);
        }
        if (MO) {
          // the slit: along her upper lip from one corner to the other, back along her lower lip's copy
          const [iL, iR] = MO.cols, n = iR - iL, slit: number[] = [];
          for (let i = iL; i <= iR; i++) slit.push(G2[MO.row][i]);
          for (let i = iR - 1; i > iL; i--) slit.push(low.get(i)!);
          let outer = slit;
          for (let k = 1; k <= MO.rings; k++) {
            const inner = slit.map((_, t) => add(OWN_PART.mouth, k, t));
            for (let t = 0; t < 2 * n; t++) quad(outer[(t + 1) % (2 * n)], outer[t], inner[t], inner[(t + 1) % (2 * n)], OWN_PART.mouth);
            outer = inner;
          }
          // its last ring closed: each point of its upper lip with the next of its lower's
          for (let t = 0; t <= n - 2; t++) quad(outer[2 * n - 1 - t], outer[2 * n - 2 - t], outer[t + 1], outer[t], OWN_PART.mouth);
          // her teeth and her tongue in it, closed shells of their own
          buildTeeth(add, quad, { upper: OWN_PART.teethUpper, lower: OWN_PART.teethLower, tongue: OWN_PART.tongue }, MO.teeth, MO.tongue);
        }
        for (const o of holes) {
          const lp: number[] = [], a3 = o.i1 - o.i0, h3 = o.j1 - o.j0, q = NS!.quarter > 0 ? 4 : 2;
          for (let i = o.i0; i < o.i1; i++) lp.push(G2[o.j0][i]); for (let j = o.j0; j < o.j1; j++) lp.push(G2[j][o.i1]);
          for (let i = o.i1; i > o.i0; i--) lp.push(G2[o.j1][i]); for (let j = o.j1; j > o.j0; j--) lp.push(G2[j][o.i0]);
          cup(lp, o.part, NS!, a3 / q, h3 / q);
        }
      });
    }
    // the cap: a grid S quads a side, its edge walked along its top row, down its right column, back along its bottom row and up
    // its left column; the head's last ring's column c at the walk's (c + S / 2), so her front is the middle of a side
    if (F % 4) throw new Error('trunkTemplate: a cap wants its ring a multiple of 4');
    const S = F / 4, G: number[][] = Array.from({ length: S + 1 }, () => new Array(S + 1).fill(-1));
    const walk = (q: number): [number, number] => (q < S ? [0, q] : q < 2 * S ? [q - S, S] : q < 3 * S ? [S, S - (q - 2 * S)] : [S - (q - 3 * S), 0]);
    for (let c = 0; c < F; c++) { const [i, j] = walk((c + S / 2) % F); G[i][j] = ring[c]; }
    for (let i = 1; i < S; i++) for (let j = 1; j < S; j++) G[i][j] = add(OWN_PART.head, HD.rings + i, j);
    for (let i = 0; i < S; i++) for (let j = 0; j < S; j++) quad(G[i][j], G[i][j + 1], G[i + 1][j + 1], G[i + 1][j], OWN_PART.head);
  }
  // (a loop's own points are the trunk's or the gusset's; the stubs' labels start at ring 1)

  // ---- each hand's finer grid (`HandFine`)
  const FF = F > 0 ? plan.footFine : undefined, refined = HP?.fine || FF ? refineQuads(cutOf(HP?.fine, FF, FF && TP?.fine ? TP : undefined), part, ring, col, quads, quadPart, add) : undefined;
  const u32 = (a: number[]) => Uint32Array.from(a);
  return {
    plan, count: part.length, part: Uint8Array.from(part), ring: Int16Array.from(ring), col: Int16Array.from(col),
    quads: u32(quads), quadPart: Uint8Array.from(quadPart), ...(refined ? { refined } : {}),
    loops: {
      neck: u32(T[R - 1]), armL: u32(armL), armR: u32(armR), legL: u32(legL), legR: u32(legR),
      armEndL: u32(armEndL), armEndR: u32(armEndR), legEndL: u32(legEndL), legEndR: u32(legEndR), footEndL: u32(footEndL), footEndR: u32(footEndR), front: u32(front), back: u32(back),
      ...(jaw && crown ? { jaw: u32(jaw), crown: u32(crown) } : {}),
    },
  };
}

/**
 * Each hand's coarse quads cut into their finer grids (`HandFine`), in place: the hands' coarse quads taken out of `quads` and
 * `quadPart` and their fine ones put after the rest, the fine points added by `add` after every coarse point (part its hand's,
 * ring and column the coarse corner's nearest it: so a point's finger, her thumb or her palm is told by its labels as before,
 * `weights.ts` `fingerOf`, and a coarse point, made first, is the first with its labels). A coarse quad of the hand is its palm's unless a corner is a
 * finger's or her thumb's (column 24 and on); a tip's if a corner is a tip (60 and on).
 */
/** How a quad is cut (round it, along it), by its part and its corners' labels; null, not cut. A side is cut as the side it meets
 *  or in three times as many (a quad's sides add up to an even number of edges): a palm or a foot in 1 or 3 (her limb's in threes),
 *  a finger or her toes as its palm or foot or three times it. */
function cutOf(HF: HandFine | undefined, FF: FootFine | undefined, TP: ToePlan | undefined) {
  if (HF && (![1, 3].includes(HF.palm) || ![HF.palm, 3 * HF.palm].includes(HF.finger) || HF.along < 1 || HF.along % 1)) throw new Error(`refineQuads: a palm's cut ${HF.palm} wants 1 or 3 (her arm's in threes), a finger's ${HF.finger} the palm's or three times it`);
  if (FF && (![1, 3].includes(FF.round) || FF.along < 1 || FF.along % 1)) throw new Error(`refineQuads: a foot's cut ${FF.round} wants 1 or 3 (her leg's in threes)`);
  const T = TP?.fine;
  if (T && (!FF || ![FF.round, 3 * FF.round].includes(T.toe) || T.along < 1 || T.big < 1 || T.web < 1)) throw new Error(`refineQuads: her toes' cut ${T.toe} wants her foot's or three times it`);
  return (cs: number[], p: number, rs: number[]): [number, number] | null => {
    if (HF && (p === OWN_PART.handL || p === OWN_PART.handR)) return cs.some((c) => c >= 60) ? [HF.finger, HF.finger] : cs.some((c) => c >= 24) ? [HF.finger, HF.along] : [HF.palm, HF.palm];
    if (FF && (p === OWN_PART.footL || p === OWN_PART.footR)) return [FF.round, FF.along];
    if (T && FF && TP && (p === OWN_PART.toesL || p === OWN_PART.toesR)) {
      // its tips (her big toe's grid, each other's quad), its tubes, the web between toes, its forefoot
      if (cs.some((c) => c >= 100) || (cs.every((c) => c >= 30 && c < 100) && rs.every((r) => r === rs[0]))) return [T.toe, T.toe];
      if (cs.some((c) => c >= 30)) return [T.toe, cs.some((c) => c >= 30 && c < 44) ? T.big : cs.some((c) => c >= 56 && c < 60) ? (T.little ?? T.along) : T.along];
      // (its last ring of quads, up to the web ring, and the web between toes, cut as her toes are round them and `rootAlong` times
      // as fine along her foot (`ToePlan`): her toes' roots are round, and cut as her foot is, 3 mm across, they lay 0.1 to 0.2 mm
      // under her skin between their points, her toes' own 1 mm quads on it -- a ledge across each toe's root where they met at the
      // web ring (MEASURED down the middle of her second toe; pictured, a line across the top of each toe, like a sock's cuff). The
      // band of threes between her foot's cut and her toes' is then at the ring behind, where her forefoot is flatter.)
      const root = (T.rootAlong ?? 1) > 1;
      if (rs.every((r) => r === TP.web)) return root ? [T.toe, T.toe] : [FF.round, FF.round];
      return rs.includes(TP.web) ? [root ? T.toe : FF.round, (T.rootAlong ?? 1) * T.web] : [FF.round, T.web];
    }
    return null;
  };
}

function refineQuads(cut: ReturnType<typeof cutOf>, part: number[], ring: number[], col: number[], quads: number[], quadPart: number[], add: (p: number, r: number, c: number) => number) {
  const nq = quadPart.length, cutting = (q: number) => cut([0, 1, 2, 3].map((k) => col[quads[q * 4 + k]]), quadPart[q], [0, 1, 2, 3].map((k) => ring[quads[q * 4 + k]]));
  const factors = (q: number): [number, number] => cutting(q)!;
  // each edge's count: the least any quad it is a side of asks (a quad not cut asks 1)
  const key = (p: number, q: number) => (p < q ? `${p},${q}` : `${q},${p}`), want = new Map<string, number>();
  for (let q = 0; q < nq; q++) {
    const f = cutting(q) ?? [1, 1];
    for (let s = 0; s < 4; s++) { const k = key(quads[q * 4 + s], quads[q * 4 + ((s + 1) % 4)]), n = f[s % 2]; want.set(k, Math.min(want.get(k) ?? Infinity, n)); }
  }
  const at: { a: number; b: number; c: number; d: number; u: number; v: number }[] = [];
  const edges = new Map<string, number[]>(), kept: number[] = [], keptPart: number[] = [], fine: number[] = [], finePart: number[] = [], coarse: number[] = [];
  const point = (p: number, C: number[], u: number, v: number) => {
    const near = C[u < 0.5 ? (v < 0.5 ? 0 : 3) : v < 0.5 ? 1 : 2], i = add(p, ring[near], col[near]);
    at[i] = { a: C[0], b: C[1], c: C[2], d: C[3], u, v };
    return i;
  };
  for (let q = 0; q < nq; q++) {
    const Q = [0, 1, 2, 3].map((k) => quads[q * 4 + k]);
    if (!cutting(q)) { kept.push(...Q); keptPart.push(quadPart[q]); continue; }
    coarse.push(...Q);
    const p = quadPart[q], [fu0, fv0] = factors(q), n = [0, 1, 2, 3].map((s) => want.get(key(Q[s], Q[(s + 1) % 4]))!);
    const full = (s: number) => (s % 2 ? fv0 : fu0), low = [0, 1, 2, 3].filter((s) => n[s] !== full(s));
    if (low.length > 1 || low.some((s) => 3 * n[s] !== full(s))) throw new Error(`refineQuads: a quad of part ${p} with sides ${n.join(', ')} against ${fu0} by ${fv0}`);
    // turned so a coarser side is its bottom: (a, b, c, d) the coarse corners from it; (u', v') in it to (u, v) in the quad as it is
    const s0 = low.length ? low[0] : 0, a4 = [0, 1, 2, 3].map((k) => Q[(k + s0) % 4]), fu = s0 % 2 ? fv0 : fu0, fv = s0 % 2 ? fu0 : fv0;
    const orig = (u: number, v: number): [number, number] => (s0 === 0 ? [u, v] : s0 === 1 ? [1 - v, u] : s0 === 2 ? [1 - u, 1 - v] : [v, 1 - u]);
    const make = (u: number, v: number) => { const [ou, ov] = orig(u, v); return point(p, Q, ou, ov); };
    // an edge's points from x to y, `m` edges, made once and read back either way
    const edge = (x: number, y: number, m: number, uv: (t: number) => [number, number]): number[] => {
      const there = edges.get(`${x}>${y}`); if (there) return there;
      const back = edges.get(`${y}>${x}`); if (back) return [...back].reverse();
      const out = [x]; for (let k = 1; k < m; k++) out.push(make(...uv(k / m))); out.push(y);
      edges.set(`${x}>${y}`, out); return out;
    };
    const [A, B, C, D] = a4, bottomN = low.length ? n[s0] : fu;
    const left = edge(A, D, fv, (t) => [0, t]), right = edge(B, C, fv, (t) => [1, t]), top = edge(D, C, fu, (t) => [t, 1]);
    const bottom = edge(A, B, bottomN, (t) => [t, 0]);
    const G: number[][] = [];
    for (let j = 0; j <= fv; j++) {
      if (j === fv) { G.push(top); continue; }
      if (j === 0) { G.push(low.length ? [] : bottom); continue; }
      const row = [left[j]]; for (let i = 1; i < fu; i++) row.push(make(i / fu, j / fv)); row.push(right[j]); G.push(row);
    }
    const fq = (w: number, x: number, y: number, z: number) => { fine.push(w, x, y, z); finePart.push(p); };
    if (low.length) {
      // the band: each coarse edge (B_i, B_i+1) to its three fine ones over it, by two points between, half way to the first row
      const R1 = G[1];
      for (let i = 0; i < bottomN; i++) {
        const m1 = make((3 * i + 1) / fu, 0.5 / fv), m2 = make((3 * i + 2) / fu, 0.5 / fv), b0 = bottom[i], b1 = bottom[i + 1];
        fq(b0, b1, m2, m1); fq(b0, m1, R1[3 * i + 1], R1[3 * i]); fq(m1, m2, R1[3 * i + 2], R1[3 * i + 1]); fq(m2, b1, R1[3 * i + 3], R1[3 * i + 2]);
      }
    }
    for (let j = low.length ? 1 : 0; j < fv; j++) for (let i = 0; i < fu; i++) fq(G[j][i], G[j][i + 1], G[j + 1][i + 1], G[j + 1][i]);
  }
  quads.length = 0; quadPart.length = 0;
  for (const list of [kept, fine]) for (const v of list) quads.push(v);
  for (const list of [keptPart, finePart]) for (const v of list) quadPart.push(v);
  const count = part.length, out = { a: new Int32Array(count).fill(-1), b: new Int32Array(count).fill(-1), c: new Int32Array(count).fill(-1), d: new Int32Array(count).fill(-1), u: new Float32Array(count), v: new Float32Array(count), coarse: Uint32Array.from(coarse) };
  at.forEach((x, i) => { if (!x) return; out.a[i] = x.a; out.b[i] = x.b; out.c[i] = x.c; out.d[i] = x.d; out.u[i] = x.u; out.v[i] = x.v; });
  return out;
}

/** Each point's neighbours along the template's edges (its quads' sides), as offsets into one list. */
export function templateNeighbours(t: OwnTemplate): { start: Uint32Array; list: Uint32Array } {
  const sets: Set<number>[] = Array.from({ length: t.count }, () => new Set());
  for (let q = 0; q < t.quads.length; q += 4) for (let k = 0; k < 4; k++) {
    const a = t.quads[q + k], b = t.quads[q + ((k + 1) % 4)];
    sets[a].add(b); sets[b].add(a);
  }
  const start = new Uint32Array(t.count + 1);
  for (let v = 0; v < t.count; v++) start[v + 1] = start[v] + sets[v].size;
  const list = new Uint32Array(start[t.count]);
  for (let v = 0; v < t.count; v++) { let k = start[v]; for (const n of sets[v]) list[k++] = n; }
  return { start, list };
}

/** Triangles of the template's quads, each quad by its shorter diagonal where places are given, else (a, b, c), (a, c, d). */
/** The hole in a palm her thumb's tube starts from, its loop in order: along its top ring (`thumbRows[0]`) from its first column
 *  (`thumbCols[0]`) over `thumbCols[1]` columns, down its last column, back along its bottom ring, up its first column. `rings[r][c]`
 *  is the hand's point of ring r and column c (its ring 0 its arm's end ring). */
export function handHole<T>(rings: readonly (readonly T[])[], HP: HandPlan, K: number): T[] {
  const [t0, t1] = HP.thumbRows, [c0, cn] = HP.thumbCols, c = (i: number) => (c0 + i) % K, out: T[] = [];
  for (let i = 0; i <= cn; i++) out.push(rings[t0][c(i)]);
  for (let r = t0 + 1; r <= t1; r++) out.push(rings[r][c(cn)]);
  for (let i = cn - 1; i >= 0; i--) out.push(rings[t1][c(i)]);
  for (let r = t1 - 1; r > t0; r--) out.push(rings[r][c(0)]);
  return out;
}

export function templateTriangles(t: OwnTemplate, pos?: ArrayLike<number>): Uint32Array {
  const out = new Uint32Array((t.quads.length / 4) * 6);
  const d2 = (a: number, b: number) => (pos ? (pos[a * 3] - pos[b * 3]) ** 2 + (pos[a * 3 + 1] - pos[b * 3 + 1]) ** 2 + (pos[a * 3 + 2] - pos[b * 3 + 2]) ** 2 : 0);
  for (let q = 0, o = 0; q < t.quads.length; q += 4, o += 6) {
    const [a, b, c, d] = [t.quads[q], t.quads[q + 1], t.quads[q + 2], t.quads[q + 3]];
    if (pos && d2(b, d) < d2(a, c)) out.set([a, b, d, b, c, d], o);
    else out.set([a, b, c, a, c, d], o);
  }
  return out;
}

/** Its open ends, where our skin meets her own: the base of her neck where there is no head, her wrists where there are no
 *  hands, the root of each foot's toes (her legs' ends where there are no feet). */
export function openEnds(t: OwnTemplate): Uint32Array[] {
  const L = t.loops;
  return [...(t.plan.head ? [] : [L.neck]), ...(t.plan.hand ? [] : [L.armEndL, L.armEndR]), ...(t.plan.toes && (t.plan.footRings ?? 0) > 0 ? [] : [L.footEndL ?? L.legEndL, L.footEndR ?? L.legEndR])];
}

/** Each stub's columns from its loop out to its end: the loop's point, then the stub's ring 1, 2.. in that column. */
export function stubChains(t: OwnTemplate): number[][] {
  const out: number[][] = [];
  for (const [part, loop] of [[OWN_PART.armL, t.loops.armL], [OWN_PART.armR, t.loops.armR], [OWN_PART.legL, t.loops.legL], [OWN_PART.legR, t.loops.legR]] as const) {
    const cols: number[][] = Array.from({ length: loop.length }, (_, k) => [loop[k]]);
    const pts: number[] = [];
    for (let v = 0; v < t.count; v++) if (t.part[v] === part) pts.push(v);
    pts.sort((a, b) => t.ring[a] - t.ring[b]);
    for (const v of pts) cols[t.col[v]].push(v);
    out.push(...cols);
  }
  return out;
}

/**
 * The trunk's columns under each arm hole, from the hole's bottom ring (its armscye's side under her arm) down `rows` rings:
 * evened as a stub's columns are (`fit.ts`), so the trunk's rows under her arm follow her armscye's side down into the top of
 * her armpit. Laid as a membrane, at the middle of that side her armscye dips 45 mm from its front corner and the trunk's next
 * ring did not: it lay level with it and above it there (MEASURED 2026-12-20, her left: ring 24 at columns 13 and 14 9 mm over
 * ring 25), its quads turned over -- the fold at the front corner of her armpit, standing and seated.
 */
export function underArmChains(t: OwnTemplate, rows = Number(process.env.OWN_UNDERARM_ROWS ?? 8), corners = process.env.OWN_UNDERARM_CORNERS === '1'): number[][] {
  const N = t.plan.columns, [ra0] = t.plan.armRows, dc = t.plan.armColumns, out: number[][] = [];
  const T = new Map<string, number>(); for (let v = 0; v < t.count; v++) if (t.part[v] === OWN_PART.trunk) T.set(`${t.ring[v]}:${t.col[v]}`, v);
  for (const side of [N / 4, (3 * N) / 4]) for (let c = side - dc / 2 + (corners ? 0 : 1); c <= side + dc / 2 - (corners ? 0 : 1); c++) {
    const chain: number[] = []; for (let r = ra0; r >= Math.max(0, ra0 - rows); r--) { const v = T.get(`${r}:${c}`); if (v === undefined) break; chain.push(v); }
    if (chain.length > 2) out.push(chain);
  }
  return out;
}

/**
 * THE TEMPLATE'S LINES: every ring and column as a curve of points, for evening them as curves (`fit.ts` `fairLines`)
 * and for measuring how even they lie. The trunk's rings (closed, or open runs either side of the arm holes, joined round
 * her back), its columns from ring 0 to the neck (cut by the arm holes; through her crotch a column of her front goes
 * down to ring 0, along the gusset under her and up her back -- its front and back columns are one line), each stub's
 * rings (closed) and its columns from its loop out.
 */
export function templateLines(t: OwnTemplate): { lines: number[][]; closed: boolean[] } {
  const N = t.plan.columns, R = t.plan.rows, W = t.plan.bridgeWidth, M = t.plan.bridgeRows;
  const T: number[][] = Array.from({ length: R }, () => new Array(N).fill(-1));
  const G: number[][] = Array.from({ length: M + 1 }, () => new Array(W + 1).fill(-1));
  for (let v = 0; v < t.count; v++) {
    if (t.part[v] === OWN_PART.trunk) T[t.ring[v]][t.col[v]] = v;
    else if (t.part[v] === OWN_PART.crotch) G[t.ring[v]][t.col[v]] = v;
  }
  for (let i = 0; i <= W; i++) { G[0][i] = t.loops.front[i]; G[M][i] = t.loops.back[i]; }
  const lines: number[][] = [], closed: boolean[] = [];
  const runs = (seq: number[], wrap: boolean) => {
    const out: number[][] = []; let cur: number[] = [];
    for (const v of seq) { if (v < 0) { if (cur.length) out.push(cur); cur = []; } else cur.push(v); }
    if (cur.length) out.push(cur);
    if (wrap && out.length > 1 && seq[0] >= 0 && seq[seq.length - 1] >= 0) { const last = out.pop()!; out[0] = [...last, ...out[0]]; }
    return out;
  };
  // rings
  for (let r = 0; r < R; r++) {
    const seq = T[r];
    if (seq.every((v) => v >= 0)) { lines.push([...seq]); closed.push(true); continue; }
    for (const run of runs(seq, true)) if (run.length > 2) { lines.push(run); closed.push(false); }
  }
  // columns: through her crotch for the gusset's columns
  const frontCols = new Map<number, number>(), backCols = new Map<number, number>();
  for (let i = 0; i <= W; i++) { frontCols.set(((i - W / 2) % N + N) % N, i); backCols.set(((N / 2 + W / 2 - i) % N + N) % N, i); }
  for (let c = 0; c < N; c++) {
    if (backCols.has(c)) continue;
    const up = T.map((row) => row[c]);
    if (frontCols.has(c)) {
      const i = frontCols.get(c)!, bc = [...backCols.entries()].find(([, k]) => k === i)![0];
      const back = T.map((row) => row[bc]);
      const seq = [...up.slice().reverse(), ...G.slice(1, M).map((row) => row[i]), ...back];
      for (const run of runs(seq, false)) if (run.length > 2) { lines.push(run); closed.push(false); }
      continue;
    }
    for (const run of runs(up, false)) if (run.length > 2) { lines.push(run); closed.push(false); }
  }
  // the gusset's rows across
  for (let m = 1; m < M; m++) { lines.push(G[m].map((v, i) => (v >= 0 ? v : G[m][i]))); closed.push(false); }
  // stubs: rings and columns
  for (const [part, loop] of [[OWN_PART.armL, t.loops.armL], [OWN_PART.armR, t.loops.armR], [OWN_PART.legL, t.loops.legL], [OWN_PART.legR, t.loops.legR]] as const) {
    const K = loop.length, byRing = new Map<number, number[]>();
    for (let v = 0; v < t.count; v++) if (t.part[v] === part) { if (!byRing.has(t.ring[v])) byRing.set(t.ring[v], new Array(K).fill(-1)); byRing.get(t.ring[v])![t.col[v]] = v; }
    for (const [, ring] of [...byRing].sort((a, b) => a[0] - b[0])) { lines.push(ring); closed.push(true); }
  }
  for (const chain of stubChains(t)) { lines.push(chain); closed.push(false); }
  return { lines, closed };
}

/**
 * How unevenly each point lies on its lines: its distance, square to the line and along her skin, from where the line's
 * four nearest points put it (`(-p[i-2] + 4 p[i-1] + 4 p[i+1] - p[i+2]) / 6`: a smooth curve's own place, to its fourth
 * order). A row that zigzags by a few millimetres reads that; one that bends evenly round her reads next to nothing.
 */
export function lineWiggle(lines: readonly (readonly number[])[], closed: readonly boolean[], pos: ArrayLike<number>, normal?: ArrayLike<number>): Float64Array[] {
  return lines.map((line, li) => {
    const n = line.length, out = new Float64Array(n), cl = closed[li];
    const P = (i: number) => { const k = cl ? ((i % n) + n) % n : i; const v = line[k] * 3; return [pos[v], pos[v + 1], pos[v + 2]]; };
    for (let i = 0; i < n; i++) {
      if (!cl && (i < 2 || i > n - 3)) continue;
      const a = P(i - 2), b = P(i - 1), c = P(i), d = P(i + 1), e = P(i + 2);
      const want = [0, 1, 2].map((k) => (-a[k] + 4 * b[k] + 4 * d[k] - e[k]) / 6);
      let dx = want[0] - c[0], dy = want[1] - c[1], dz = want[2] - c[2];
      const tx = d[0] - b[0], ty = d[1] - b[1], tz = d[2] - b[2], tl = Math.hypot(tx, ty, tz) || 1;
      const along = (dx * tx + dy * ty + dz * tz) / tl;
      dx -= (along * tx) / tl; dy -= (along * ty) / tl; dz -= (along * tz) / tl;
      if (normal) { const v = line[cl ? ((i % n) + n) % n : i] * 3, o = dx * normal[v] + dy * normal[v + 1] + dz * normal[v + 2]; dx -= o * normal[v]; dy -= o * normal[v + 1]; dz -= o * normal[v + 2]; }
      out[i] = Math.hypot(dx, dy, dz);
    }
    return out;
  });
}

