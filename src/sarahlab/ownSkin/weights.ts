/**
 * OUR OWN SKIN'S WEIGHTS, FROM HER SKELETON BY RULE -- none of her file's (Joshua, 2026-12-20: Meshy's weights "isn't
 * exactly the best as far as weights and predictable"). Each point's bones are told by WHAT IT IS on the template and
 * WHERE it is, never by the nearest of her old skin:
 *  - HER TRUNK by height: her pelvis's below her lower back, her spine's from her waist, her chest's from under her bust,
 *    each giving way to the next smoothly over a band about that joint's height (`OWN_WEIGHTS.spine`, `.chest`); the two
 *    rings round the base of her neck partly her neck's.
 *  - A LIMB by HOW FAR ALONG HER SKIN a point is from the loop where the limb leaves her trunk (its armscye, its hip's
 *    line): all of it `out` out along the limb, none `in` in on her trunk, a smooth step between (on the loop half of it
 *    where the two are equal, as an arm's are; a leg's loop 0.35). Told by distance, not by rings: in the fold of her armpit the loop and the arm's first ring lie a
 *    millimetre apart (MEASURED, her 0%), and by rings (half and 0.8 of her shoulder) the T-pose drew that millimetre out to
 *    4.7 cm; by distance they move together and the stretch is spread over the skin as it is long.
 *  - DOWN A LIMB, ITS BONES BY WHERE A POINT IS ABOUT EACH JOINT (`OWN_WEIGHTS.bend`; with `OwnBones.bend`): the limb's share
 *    given from its upper bone to its lower (her forearm, her shin) across a band about the plane through her elbow or knee
 *    that halves the angle between the two bones, and from the lower bone to her hand or foot across a band about her wrist
 *    or ankle square to the lower bone.
 *  - HER HANDS (with `OwnBones.hand`): her hand's bone's share given on to her fingers' and her thumb's bones, each across a
 *    band about its joint (`OWN_WEIGHTS.hand`): a finger's points, and her palm's by their columns (`fingerOf`), from her hand's
 *    bone to the finger's first bone about her knuckle, on about its middle and last joints; her thumb's (its tube and the hole
 *    it starts from) from her hand's bone to her thumb's root bone about its root, on about its knuckle and last joint, and her
 *    palm's points near her thumb's root bone a share of it by how near (`thumbNear`, `thumbFar`).
 * Pure.
 */
import { BAND_LIMB_PART, isBandPart, stubRing, type BandLimb } from './bands';
import { FOOT_LEG, HAND_ARM, OWN_PART, templateNeighbours, type OwnTemplate } from './template';
import type { ToeJoint } from './toeBones';
import { faceJawSeam, faceJawWeight } from '../faceRig';

/** GAME TUNING (2026-12-20, the test piece). Heights in metres about the joint, from / to; distances along her skin, metres. */
export const OWN_WEIGHTS = Object.freeze({
  spine: Object.freeze({ from: -0.09, to: 0.07 }),
  chest: Object.freeze({ from: -0.09, to: 0.05 }),
  /** of the neck's ring and the rings under it, the neck's share. [0.45, 0.12] until 2026-12-21: her head turned 40 degrees
   *  (`posed.mts --pose look`, her neck flexed 25 and tipped 15) drew the 5 mm between the neck's ring and the next out to 2 cm
   *  at the back of her neck on her right, 3.66 times; spread down four rings, 2.46 (MEASURED, with her head on). */
  neck: Object.freeze([0.55, 0.35, 0.18, 0.06] as const),
  /** a limb's share: none `in` inside the loop on her trunk, half on the loop, all of it `out` along the limb. MEASURED
   * 2026-12-20 offline, her T-pose, seated and squatting, ours against the same poses (`scripts/ownSkin/posed.mts --measure`):
   * the arm at 4.5 / 5 cm drew one edge of her armpit 15.8 times its length in her T-pose, at 7 / 7 cm 10.9 and no fold; the
   * leg at 4 / 6 cm the fewest folds seated and squatting (11 and 10). Growing the reach under her arm and behind her hip
   * (tried) folded her side and her seat more. */
  arm: Object.freeze({ in: 0.07, out: 0.07 }),
  leg: Object.freeze({ in: 0.04, out: 0.06 }),
  /** a limb's share evened over the template's edges where it is between none and all (rounds of half way to its
   *  neighbours' mean). TRIED 2026-12-20 for the pinch in a sleeve's edge under her arm in her T-pose, and not it: the rings
   *  themselves bent there (`fit.ts` `fairRings`), and evened weights stretched her side standing (an edge 3.98 times its
   *  length for 1.30). Off. */
  even: 0,
  /** a limb's share SOLVED SMOOTH (harmonic, over the template's edges, Gauss-Seidel `rounds`) between all of it from its
   *  limb's ring `armFrom` / `legFrom` out (about 10 cm down her arm, 12 down her leg) and none on her trunk `in` past its loop
   *  (GAME TUNING). Told by distance from the loop alone (`in`/`out`, along the grid's edges), the share's lines ran in
   *  diamonds from the armscye's corners across the arm's first rings, and in her T-pose those rings bent in a V under her
   *  arm: a sleeve's hem with a notch in it (Joshua, 2026-12-20: "a slight pinch offset in the fabric but is it the skin?").
   *  MEASURED with the stubs' columns evened by height (fit.ts), a stub ring's point off the curve its four nearest make, at
   *  the most: her T-pose's arms by distance 10.5 mm, solved 1.6; seated her legs' by distance 6.7, solved 2.7, squatting 8.2
   *  and 1.8. Held from a nearer ring her armpit and the fold of her seat drew out more posed (from the third, 7.5 and 7.7
   *  times); held from a DISTANCE instead of a ring (along the grid's edges, ragged) the rings bent again. 0: by distance. */
  solve: Object.freeze({ armFrom: 6, legFrom: 8, rounds: 1500 }),
  /** a limb's joints down it (metres either side of each joint's plane, the lower bone's side +): her elbow, her wrist (her
   *  arm's end ring is at her wrist joint: half her hand's), her knee, her ankle. GAME TUNING (2026-12-21). */
  bend: Object.freeze({ elbow: 0.035, wrist: 0.02, knee: 0.05, ankle: 0.03 }),
  /** her hands' joints (metres either side of each joint's plane): a finger's knuckle, its middle and last joints; her thumb's
   *  root (in her palm), its knuckle and last joint; and her palm's share of her thumb's root bone, all of it within `thumbNear`
   *  of that bone, none past `thumbFar`. GAME TUNING (2026-12-21). ON A HAND CUT FINER (`template.ts` `HandFine`) her palm's share
   *  of it is by how far along our skin a point is from her thumb (all of it within `thumbSkinNear`, none past `thumbSkinFar`),
   *  and only her thumb's own points are wholly hers: a point is her thumb's or her palm's by its labels, its coarse quad's
   *  nearest corner, and in a fist an edge of 2.4 mm by her thumb's root was drawn out 4.3 times (MEASURED 2026-12-21). */
  hand: Object.freeze({ knuckle: 0.012, middle: 0.008, last: 0.006, thumbRoot: 0.015, thumbKnuckle: 0.01, thumbLast: 0.007, thumbNear: 0.012, thumbFar: 0.03, thumbSkinNear: 0.006, thumbSkinFar: 0.025 }),
  /** her neck's rings: her chest's share and her head's, by a ring's share of the way up her neck (0 the trunk's neck ring, 1
   *  where it meets her head), straight between these. GAME TUNING (2026-12-21): with half her head's where her neck meets her
   *  head and all of it on the next, 2 mm on, her head turned 40 degrees drew those 2 mm out to 2.4 cm at her nape (MEASURED,
   *  `posed.mts --pose look`); her head's share is spread down her neck, as her neck twists along its length. (Tuned on five
   *  rings, its chest's 0.3 and 0.1 on the first two and its head's 1, 0.75, 0.5, 0.25, 0.08 down from the top: the same shares
   *  at the same heights, read for any number of rings.) */
  /** her toes' joints (metres either side of each joint's plane): a toe's root and its middle joint (`toeBones.ts`). Where a
   *  point is shared by the two toes whose middle lines (root to tip) are nearest it, half each where it is as near one as the other,
   *  all of the nearer's from `blend` nearer it: a toe's own skin is its own, and the web between two toes and her forefoot over
   *  them are shared (each wholly its own toe's by its place in the template, the two sides of a web 0.6 mm apart were drawn out
   *  17 times with her toes curled -- MEASURED). GAME TUNING (2026-12-21). */
  toe: Object.freeze({ root: 0.012, middle: 0.006, blend: 0.006 }),
  head: Object.freeze({
    chest: Object.freeze([[0, 0.45], [0.2, 0.3], [0.4, 0.1], [0.6, 0]] as const),
    head: Object.freeze([[0, 0], [0.2, 0.08], [0.4, 0.25], [0.6, 0.5], [0.8, 0.75], [1, 1]] as const),
  }),
});

/** A finger's or her thumb's bones, from its root, and where its joints are: its three joints and its end (metres). */
export interface OwnDigit { readonly bones: readonly [number, number, number]; readonly at: readonly (readonly number[])[] }
/** A hand's: her thumb's and her fingers' from her index finger. */
export interface OwnHandBones { readonly thumb: OwnDigit; readonly fingers: readonly OwnDigit[] }

/** Which finger a point of a hand is (0 her index finger .. 3 her little finger), or -1 her thumb: a finger's tube and tip by its
 *  columns, her thumb's and the hole it starts from, and her palm's points by their columns (the template's `HandPlan`). */
export function fingerOf(t: OwnTemplate, v: number): number {
  const c = t.col[v], r = t.ring[v], HP = t.plan.hand;
  if ((c >= 48 && c < 54) || c === 64) return -1;
  if (c >= 24 && c < 48) return Math.floor((c - 24) / 6);
  if (c >= 60 && c < 64) return c - 60;
  if (HP && r >= HP.thumbRows[0] && r <= HP.thumbRows[1] && (c - HP.thumbCols[0] + 24) % 24 <= HP.thumbCols[1]) return -1;
  return c < 12 ? Math.floor(c / 3) : 3 - Math.floor((c - 12) / 3);
}

export interface OwnBones {
  readonly pelvis: number; readonly spine: number; readonly chest: number; readonly neck: number;
  readonly shoulderL: number; readonly shoulderR: number; readonly hipL: number; readonly hipR: number;
  /** the heights (metres) of her spine's and her chest's joints */
  readonly spineY: number; readonly chestY: number;
  /** each limb's bones down it, past its upper bone (the `shoulder`/`hip` above): its lower bone and its end's (her forearm and
   *  hand, her shin and foot), and where its three joints are (metres). Absent: the limb is its upper bone's all the way down. */
  readonly bend?: Readonly<Record<'armL' | 'armR' | 'legL' | 'legR', { readonly lower: number; readonly end: number; readonly at: readonly [readonly number[], readonly number[], readonly number[]] }>>;
  /** each hand's fingers' and thumb's bones. Absent: a hand is its arm's end bone's. */
  readonly hand?: Readonly<Record<'armL' | 'armR', OwnHandBones>>;
  /** her head's bone (the one a pose turns her head by: `bodyAngles.ts`), where the template has a head. Absent: her head is
   *  her neck's bone's. */
  readonly head?: number;
  /** each foot's toes' bones (`toeBones.ts`): each toe's root bone and middle joint's, and where its joints are. Absent: a foot
   *  is its leg's end bone's, toes and all. */
  readonly toes?: Readonly<Record<'legL' | 'legR', OwnToeBones>>;
  /** our jaw's bone (a child of her head's, turned about her jaw's hinge: `faceRig.ts` FACE_JAW_HINGE), where the template has a
   *  mouth: of her head bone's share, the room's jaw weight (`ownJawWeights`). Absent: her jaw is her head's. */
  readonly jaw?: number;
}

/**
 * HER JAW'S SHARE OF HER HEAD (`OwnBones.jaw`): each point's as the room opens her jaw (`faceRig.ts` `faceJawWeight`, where she
 * stands at rest: her chin and lower lip all of it, the seam's step across her lips, a soft one across her cheeks, her lower
 * lip's opening less toward her mouth's corners), but at her mouth (`HeadPlan.mouth`), which the room's seam step would halve:
 * her upper lip's points on the seam what her upper lip has `lip` (a millimetre) over it, her lower lip's copies what it has `lip` under the
 * seam, and the pocket behind her lips each half as its lip's point on the slit, its corners
 * as her mouth's corners. -1 where the template has no head.
 */
export function ownJawWeights(t: OwnTemplate, rest: ArrayLike<number>, lip = 0.001): Float64Array {
  const out = new Float64Array(t.count).fill(-1), MO = t.plan.head?.mouth;
  if (!t.plan.head) return out;
  const seamAt = new Map<number, number>(), copyAt = new Map<number, number>();
  if (MO) for (let v = 0; v < t.count; v++) {
    if (t.part[v] === OWN_PART.lips && t.ring[v] === MO.row && !seamAt.has(t.col[v])) seamAt.set(t.col[v], v);
    if (t.part[v] === OWN_PART.mouth && t.ring[v] === 0) copyAt.set(t.col[v], v);
  }
  // (the room's seam, `faceJawSeam`, is a curve through her middle and her mouth's corners; her own seam, where her lips' seam
  // row is laid, wanders off it -- MEASURED 2026-12-21, up to 2 mm under it 11 mm from her middle -- and her lower lip's points
  // there took a third of her jaw's turn, her lower lip's edge drawn up in spikes as it opened (pictured). Her lips' points are
  // read moved up or down by as far as the room's seam is from hers in their column, all of it between her mouth's corners,
  // none at her lips' grid's edges.)
  const A2 = Math.max(0, ...Array.from(seamAt.keys())), shift = new Float64Array(A2 + 1);
  if (MO) {
    for (let i = MO.cols[0]; i <= MO.cols[1]; i++) {
      const v = seamAt.get(i); if (v === undefined) continue;
      const x = rest[v * 3], y = rest[v * 3 + 1], z = rest[v * 3 + 2]; let lo = y - 0.01, hi = y + 0.01;
      if (!(faceJawSeam([x, lo, z]) > 0.5 && faceJawSeam([x, hi, z]) < 0.5)) continue;
      for (let it = 0; it < 30; it++) { const m = (lo + hi) / 2; if (faceJawSeam([x, m, z]) > 0.5) lo = m; else hi = m; }
      shift[i] = (lo + hi) / 2 - y;
    }
    for (let i = 0; i < MO.cols[0]; i++) shift[i] = (shift[MO.cols[0]] * i) / MO.cols[0];
    for (let i = MO.cols[1] + 1; i <= A2; i++) shift[i] = (shift[MO.cols[1]] * (A2 - i)) / (A2 - MO.cols[1]);
  }
  const at = (v: number): [number, number, number] => {
    const c = t.part[v] === OWN_PART.lips || (t.part[v] === OWN_PART.mouth && t.ring[v] === 0) ? shift[t.col[v]] ?? 0 : 0;
    return [rest[v * 3], rest[v * 3 + 1] + c, rest[v * 3 + 2]];
  };
  const lower = (v: number) => { const p = at(v); return faceJawWeight([p[0], p[1] - lip, p[2]]); };
  const upper = (v: number) => { const p = at(v); return faceJawWeight([p[0], p[1] + lip, p[2]]); };
  for (let v = 0; v < t.count; v++) {
    if (!FACE_PARTS.has(t.part[v]) && t.part[v] !== OWN_PART.neck) continue;
    // (her upper teeth her head's, her lower teeth and her tongue her jaw's)
    if (t.part[v] === OWN_PART.teethUpper) { out[v] = 0; continue; }
    if (t.part[v] === OWN_PART.teethLower || t.part[v] === OWN_PART.tongue) { out[v] = 1; continue; }
    if (MO && t.part[v] === OWN_PART.mouth) {
      if (t.ring[v] === 0) { out[v] = lower(v); continue; }
      const [iL, iR] = MO.cols, n = iR - iL, k = t.col[v];
      out[v] = k === 0 ? faceJawWeight(at(seamAt.get(iL)!)) : k === n ? faceJawWeight(at(seamAt.get(iR)!)) : k < n ? upper(seamAt.get(iL + k)!) : lower(copyAt.get(iR - (k - n))!);
      continue;
    }
    // (her upper lip's points on the seam as her upper lip a millimetre over it: none of it at her middle, a little toward her
    // mouth's corners, where the room's step across her cheeks is soft; held at none there, the row over them took its share and
    // went down past them as her jaw opened, a fold at each corner -- MEASURED)
    if (MO && t.part[v] === OWN_PART.lips && t.ring[v] === MO.row && t.col[v] > MO.cols[0] && t.col[v] < MO.cols[1]) { out[v] = upper(v); continue; }
    out[v] = faceJawWeight(at(v));
  }
  return out;
}
/** A foot's toes' bones, her big toe first. */
export interface OwnToeBones { readonly bones: readonly (readonly [number, number])[]; readonly joints: readonly ToeJoint[] }

const unit3 = (a: number[]) => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
const smooth = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

/** How far along the template's edges (metres, at `rest`) each point is from a loop (`init`: each loop point's own start). */
export function distanceFrom(t: OwnTemplate, rest: ArrayLike<number>, loop: ArrayLike<number>, nb = templateNeighbours(t), init?: ArrayLike<number>): Float64Array {
  const d = new Float64Array(t.count).fill(Infinity), done = new Uint8Array(t.count);
  // a binary heap of [distance, point]
  const heap: number[] = [];
  const push = (dist: number, v: number) => { heap.push(dist, v); let i = heap.length / 2 - 1; while (i > 0) { const p = (i - 1) >> 1; if (heap[p * 2] <= heap[i * 2]) break; [heap[p * 2], heap[i * 2]] = [heap[i * 2], heap[p * 2]]; [heap[p * 2 + 1], heap[i * 2 + 1]] = [heap[i * 2 + 1], heap[p * 2 + 1]]; i = p; } };
  const pop = (): [number, number] => {
    const top: [number, number] = [heap[0], heap[1]], lastV = heap.pop()!, lastD = heap.pop()!;
    if (heap.length) { heap[0] = lastD; heap[1] = lastV; let i = 0; const n = heap.length / 2; for (;;) { const l = i * 2 + 1, r = l + 1; let m = i; if (l < n && heap[l * 2] < heap[m * 2]) m = l; if (r < n && heap[r * 2] < heap[m * 2]) m = r; if (m === i) break; [heap[m * 2], heap[i * 2]] = [heap[i * 2], heap[m * 2]]; [heap[m * 2 + 1], heap[i * 2 + 1]] = [heap[i * 2 + 1], heap[m * 2 + 1]]; i = m; } }
    return top;
  };
  for (let k = 0; k < loop.length; k++) { const d0 = init ? init[k] : 0; d[loop[k]] = d0; push(d0, loop[k]); }
  while (heap.length) {
    const [dist, v] = pop(); if (done[v]) continue; done[v] = 1;
    for (let j = nb.start[v]; j < nb.start[v + 1]; j++) {
      const u = nb.list[j], e = Math.hypot(rest[u * 3] - rest[v * 3], rest[u * 3 + 1] - rest[v * 3 + 1], rest[u * 3 + 2] - rest[v * 3 + 2]);
      if (dist + e < d[u]) { d[u] = dist + e; push(d[u], u); }
    }
  }
  return d;
}

const LIMBS = new Set<number>([OWN_PART.armL, OWN_PART.armR, OWN_PART.legL, OWN_PART.legR]);
/** her head and its finer blocks: all her head bone's */
const FACE_PARTS = new Set<number>([OWN_PART.head, OWN_PART.mouth, OWN_PART.teethUpper, OWN_PART.teethLower, OWN_PART.tongue, OWN_PART.eyeL, OWN_PART.eyeR, OWN_PART.nose, OWN_PART.lips, OWN_PART.earL, OWN_PART.earR, OWN_PART.nostrilL, OWN_PART.nostrilR]);

/** Four bones and weights a point. `rest`: the template's points on her at rest (metres). */
export function ownWeights(t: OwnTemplate, rest: ArrayLike<number>, B: OwnBones, tune: Partial<{ [K in keyof typeof OWN_WEIGHTS]: (typeof OWN_WEIGHTS)[K] extends number ? number : Partial<(typeof OWN_WEIGHTS)[K]> }> = {}): { joints: Uint16Array; weights: Float32Array } {
  const n = t.count, L = t.loops;
  // HER CREASES' ISLANDS OF RINGS (`bands.ts`): the shares are solved on the template as it was without them -- each limb's
  // strip of quads from its loop to its stub's first ring whole again -- and an island's point takes its loop's and its first
  // ring's shares where it lies between them, by length across (`band`: u, a, ac a point). Solved over them, a band of
  // rings a millimetre apart drew a limb's share across them in a few millimetres (the solve goes by edges, not lengths).
  const band = (t as { band?: Float32Array }).band, banded = !!band && Array.from(t.part).some(isBandPart);
  const ring1: Partial<Record<BandLimb, number[]>> = {};
  let solveOn: OwnTemplate = t;
  if (banded) {
    const quads: number[] = [], seen = new Set<string>(), key = (q: ArrayLike<number>) => Array.from(q).sort((a, b) => a - b).join(',');
    for (let q = 0; q < t.quads.length; q += 4) { const four = t.quads.subarray(q, q + 4); if (Array.from(four).some((v) => isBandPart(t.part[v]))) continue; quads.push(...four); seen.add(key(four)); }
    for (const limb of ['legL', 'legR', 'armL', 'armR'] as const) {
      const loop = L[limb], r1 = stubRing(t, limb), K = loop.length; ring1[limb] = r1;
      for (let k = 0; k < K; k++) { const q = [loop[k], loop[(k + 1) % K], r1[(k + 1) % K], r1[k]]; if (!seen.has(key(q))) quads.push(...q); }
    }
    solveOn = { ...t, quads: Uint32Array.from(quads) };
  }
  const nb = templateNeighbours(solveOn);
  // a loop moved onto her trunk (`bands.ts` `bandShift`) is that far from where it was: her trunk's distances counted from there
  const shiftOf = (loop: ArrayLike<number>, r1: number[] | undefined) => (banded && r1 ? Array.from(loop, (v, k) => { const ac = band![v * 3 + 2]; if (!Number.isFinite(ac)) return 0; const w = r1[k]; return ac * Math.hypot(rest[w * 3] - rest[v * 3], rest[w * 3 + 1] - rest[v * 3 + 1], rest[w * 3 + 2] - rest[v * 3 + 2]); }) : undefined);
  const W = { ...OWN_WEIGHTS, arm: { ...OWN_WEIGHTS.arm, ...tune.arm }, leg: { ...OWN_WEIGHTS.leg, ...tune.leg }, spine: { ...OWN_WEIGHTS.spine, ...tune.spine }, chest: { ...OWN_WEIGHTS.chest, ...tune.chest }, bend: { ...OWN_WEIGHTS.bend, ...tune.bend }, neck: (tune.neck as readonly number[] | undefined) ?? OWN_WEIGHTS.neck, head: { ...OWN_WEIGHTS.head, ...tune.head } };
  const limbs = [
    { loop: L.armL, part: OWN_PART.armL, bone: B.shoulderL, reach: W.arm }, { loop: L.armR, part: OWN_PART.armR, bone: B.shoulderR, reach: W.arm },
    { loop: L.legL, part: OWN_PART.legL, bone: B.hipL, reach: W.leg }, { loop: L.legR, part: OWN_PART.legR, bone: B.hipR, reach: W.leg },
  ].map((l) => ({ ...l, d: distanceFrom(solveOn, rest, l.loop, nb, shiftOf(l.loop, ring1[(['armL', 'armR', 'legL', 'legR'] as const)[[OWN_PART.armL, OWN_PART.armR, OWN_PART.legL, OWN_PART.legR].indexOf(l.part as 2)]])) }));
  const joints = new Uint16Array(n * 4), weights = new Float32Array(n * 4), R = t.plan.rows;
  const limbOf = (v: number) => FOOT_LEG[t.part[v]] ?? HAND_ARM[t.part[v]] ?? t.part[v];
  // each limb's share by distance from its loop, then evened where it is between none and all
  const SV = { ...OWN_WEIGHTS.solve, ...(tune.solve as object | undefined) } as { armFrom: number; legFrom: number; rounds: number };
  const shares = limbs.map((l) => {
    const a = new Float64Array(n);
    // (her feet are her legs': `FOOT_LEG`; her hands her arms': `HAND_ARM`)
    for (let v = 0; v < n; v++) a[v] = limbOf(v) === l.part ? smooth(-l.reach.in, l.reach.out, l.d[v]) : LIMBS.has(limbOf(v)) ? 0 : smooth(-l.reach.in, l.reach.out, -l.d[v]);
    const from = l.part === OWN_PART.armL || l.part === OWN_PART.armR ? SV.armFrom : SV.legFrom;
    if (from > 0) {
      // held: all of it from the limb's ring `from` out, none on another limb or past `in` on her trunk; solved between
      const held = new Uint8Array(n);
      for (let v = 0; v < n; v++) {
        if (limbOf(v) === l.part) { if (t.ring[v] >= from || FOOT_LEG[t.part[v]] || HAND_ARM[t.part[v]]) { held[v] = 1; a[v] = 1; } }
        else if (LIMBS.has(limbOf(v)) || l.d[v] >= l.reach.in) { held[v] = 1; a[v] = 0; }
      }
      for (let v = 0; v < n; v++) if (isBandPart(t.part[v])) held[v] = 1;
      for (let v = 0; v < n; v++) if (!held[v]) a[v] = t.part[v] === l.part ? 0.75 : 0.25;
      for (let r = 0; r < SV.rounds; r++) for (let v = 0; v < n; v++) {
        if (held[v]) continue;
        let sum = 0; const e = nb.start[v + 1]; for (let j = nb.start[v]; j < e; j++) sum += a[nb.list[j]];
        a[v] = sum / (e - nb.start[v]);
      }
    }
    const free = Array.from({ length: n }, (_, v) => v).filter((v) => a[v] > 1e-6 && a[v] < 1 - 1e-6);
    for (let r = 0; r < (tune.even as number | undefined ?? OWN_WEIGHTS.even); r++) {
      const was = Float64Array.from(a);
      for (const v of free) { let s = 0; const e = nb.start[v + 1]; for (let j = nb.start[v]; j < e; j++) s += was[nb.list[j]]; a[v] += 0.5 * (s / (e - nb.start[v]) - was[v]); }
    }
    // an island's points, between their loop's and their stub's first ring's
    if (banded) for (let v = 0; v < n; v++) {
      if (!isBandPart(t.part[v])) continue;
      const limb = (['legL', 'legR', 'armL', 'armR'] as const)[[OWN_PART.legL, OWN_PART.legR, OWN_PART.armL, OWN_PART.armR].indexOf(BAND_LIMB_PART[t.part[v]] as 4)];
      const loop = L[limb], r1 = ring1[limb]!, K = loop.length, u = band![v * 3], f = band![v * 3 + 1], k0 = Math.floor(u) % K, k1 = (k0 + 1) % K, g = u - Math.floor(u);
      const lo = a[loop[k0]] + g * (a[loop[k1]] - a[loop[k0]]), hi = a[r1[k0]] + g * (a[r1[k1]] - a[r1[k0]]);
      a[v] = lo + Math.min(1, Math.max(0, f)) * (hi - lo);
    }
    return a;
  });
  // POINTS AT ONE PLACE TAKE ONE SHARE: her opening's split is two sides laid point for point at one place (`patches.ts`
  // `layOpening`) and not joined, so the solve gave each side its own share of her thighs, and posed the two sides came apart
  // -- a hairline of light down the middle of every garment's crotch (pictured 2026-12-21)
  {
    const at = new Map<string, number[]>();
    for (let v = 0; v < n; v++) { const key = `${Math.round(rest[v * 3] * 1e6)},${Math.round(rest[v * 3 + 1] * 1e6)},${Math.round(rest[v * 3 + 2] * 1e6)}`; const g = at.get(key); if (g) g.push(v); else at.set(key, [v]); }
    for (const g of at.values()) if (g.length > 1) for (const a of shares) { const m = g.reduce((s, v) => s + a[v], 0) / g.length; for (const v of g) a[v] = m; }
  }
  const HW = { ...OWN_WEIGHTS.hand, ...(tune.hand as object | undefined) } as typeof OWN_WEIGHTS.hand;
  const sub3 = (a: readonly number[], b: readonly number[]) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], dot3 = (a: number[], b: number[]) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  /** a digit's three bones' shares past its root (none before its root's band), each joint's plane halving its two bones */
  const digitShares = (d: OwnDigit, p: number[], widths: readonly [number, number, number]): [number, number, number, number] => {
    const u = [0, 1, 2].map((i) => unit3(sub3(d.at[i + 1], d.at[i])));
    const half = (a: number[], b: number[]) => unit3([a[0] + b[0], a[1] + b[1], a[2] + b[2]]);
    const s1 = smooth(-widths[0], widths[0], dot3(sub3(p, d.at[0]), u[0])), s2 = smooth(-widths[1], widths[1], dot3(sub3(p, d.at[1]), half(u[0], u[1]))), s3 = smooth(-widths[2], widths[2], dot3(sub3(p, d.at[2]), half(u[1], u[2])));
    return [1 - s1, s1 * (1 - s2), s1 * s2 * (1 - s3), s1 * s2 * s3];
  };
  let give: (bone: number, w: number) => void = () => {};
  // (a hand cut finer: how far along our skin each point is from her thumb's own points, its tube and tip)
  const fineHand = !!t.plan.hand?.fine, ownThumb = (v: number) => (t.col[v] >= 48 && t.col[v] < 54) || t.col[v] === 64;
  const fromThumb = fineHand ? distanceFrom(t, rest, Array.from({ length: n }, (_, v) => v).filter((v) => HAND_ARM[t.part[v]] && ownThumb(v)), templateNeighbours(t)) : null;
  const handShares = (h: OwnHandBones, v: number, p: number[], w: number, handBone: number) => {
    const th = h.thumb, f = fromThumb ? (ownThumb(v) ? -1 : t.col[v] < 12 ? Math.floor(t.col[v] / 3) : t.col[v] < 24 ? 3 - Math.floor((t.col[v] - 12) / 3) : fingerOf(t, v)) : fingerOf(t, v);
    // (her thumb's root bone's share of her palm by how near that bone: the segment from its root to its knuckle)
    let thumb = 1;
    if (f >= 0 && fromThumb) thumb = 1 - smooth(HW.thumbSkinNear, HW.thumbSkinFar, fromThumb[v]);
    else if (f >= 0) {
      const a = th.at[0], ab = sub3(th.at[1], a), q = Math.min(1, Math.max(0, dot3(sub3(p, a), ab) / Math.max(1e-12, dot3(ab, ab))));
      thumb = 1 - smooth(HW.thumbNear, HW.thumbFar, Math.hypot(...sub3(p, [a[0] + ab[0] * q, a[1] + ab[1] * q, a[2] + ab[2] * q])));
    }
    const ts = digitShares(th, p, [HW.thumbRoot, HW.thumbKnuckle, HW.thumbLast]);
    give(handBone, w * thumb * ts[0]); th.bones.forEach((b, i) => give(b, w * thumb * ts[i + 1]));
    if (f < 0 || thumb >= 1) return;
    const fs = digitShares(h.fingers[f], p, [HW.knuckle, HW.middle, HW.last]);
    give(handBone, w * (1 - thumb) * fs[0]); h.fingers[f].bones.forEach((b, i) => give(b, w * (1 - thumb) * fs[i + 1]));
  };
  // A FOOT'S TOES: its toe's root bone past its root's band, its middle joint's past that joint's; a point no one toe's shared by
  // the two toes whose middle lines it is nearest
  const TW = OWN_WEIGHTS.toe;
  const toeShares = (T: OwnToeBones, p: number[], w: number, footBone: number) => {
    const far = T.joints.map((j, k) => { const ab = sub3(j.tip, j.root), q = Math.max(0, Math.min(1, dot3(sub3(p, j.root), ab) / Math.max(1e-12, dot3(ab, ab)))); return [k, Math.hypot(...sub3(p, [j.root[0] + ab[0] * q, j.root[1] + ab[1] * q, j.root[2] + ab[2] * q]))] as [number, number]; }).sort((a, b) => a[1] - b[1]);
    const [a, b] = far, wa = 0.5 + 0.5 * smooth(0, TW.blend, b[1] - a[1]), mine: [number, number][] = [[a[0], wa], [b[0], 1 - wa]];
    for (const [k, share] of mine) {
      const j = T.joints[k], u1 = unit3(sub3(j.middle, j.root)), u2 = unit3(sub3(j.tip, j.middle)), half = unit3([u1[0] + u2[0], u1[1] + u2[1], u1[2] + u2[2]]);
      const s1 = smooth(-TW.root, TW.root, dot3(sub3(p, j.root), u1)), s2 = smooth(-TW.middle, TW.middle, dot3(sub3(p, j.middle), half));
      give(footBone, w * share * (1 - s1)); give(T.bones[k][0], w * share * s1 * (1 - s2)); give(T.bones[k][1], w * share * s1 * s2);
    }
  };
  const jaw = B.jaw !== undefined ? ownJawWeights(t, rest) : null;
  for (let v = 0; v < n; v++) {
    const share = new Map<number, number>();
    give = (bone: number, w: number) => { if (w > 1e-6) share.set(bone, (share.get(bone) ?? 0) + w); };
    const asked = shares.map((a) => a[v]);
    const total = asked.reduce((s, a) => s + a, 0), scale = total > 1 ? 1 / total : 1;
    limbs.forEach((l, k) => {
      const w = asked[k] * scale, b = B.bend?.[(['armL', 'armR', 'legL', 'legR'] as const)[k]];
      if (!b || w <= 1e-6) { give(l.bone, w); return; }
      // past the limb's upper bone: its lower bone across a band about the joint's halving plane, its end's about its end joint
      const [a0, a1, a2] = b.at, arm = k < 2, BW = W.bend, p = [rest[v * 3], rest[v * 3 + 1], rest[v * 3 + 2]];
      const u1 = unit3([a1[0] - a0[0], a1[1] - a0[1], a1[2] - a0[2]]), u2 = unit3([a2[0] - a1[0], a2[1] - a1[1], a2[2] - a1[2]]), half = unit3([u1[0] + u2[0], u1[1] + u2[1], u1[2] + u2[2]]);
      const wMid = arm ? BW.elbow : BW.knee, wEnd = arm ? BW.wrist : BW.ankle;
      const lower = smooth(-wMid, wMid, (p[0] - a1[0]) * half[0] + (p[1] - a1[1]) * half[1] + (p[2] - a1[2]) * half[2]);
      const end = smooth(-wEnd, wEnd, (p[0] - a2[0]) * u2[0] + (p[1] - a2[1]) * u2[1] + (p[2] - a2[2]) * u2[2]);
      give(l.bone, w * (1 - lower)); give(b.lower, w * lower * (1 - end));
      const hand = arm && HAND_ARM[t.part[v]] ? B.hand?.[k === 0 ? 'armL' : 'armR'] : undefined;
      const toes = !arm && FOOT_LEG[t.part[v]] ? B.toes?.[k === 2 ? 'legL' : 'legR'] : undefined;
      if (hand) handShares(hand, v, p, w * lower * end, b.end); else if (toes) toeShares(toes, p, w * lower * end, b.end); else give(b.end, w * lower * end);
    });
    let trunk = Math.max(0, 1 - total * scale);
    // HER NECK AND HEAD: her neck's rings her neck bone's, the trunk's share of her chest given up over its first two, her head's
    // bone's taken on up it to all of it where it meets her head; her head her head bone's, all of it (`OWN_WEIGHTS.head`)
    if (FACE_PARTS.has(t.part[v])) { give(B.head ?? B.neck, trunk); trunk = 0; }
    else if (t.part[v] === OWN_PART.neck) {
      const NK = t.plan.head?.neck ?? 1, up = (t.ring[v] < 0 ? (t.plan.head?.band ?? NK) - 0.5 : t.ring[v]) / NK;
      const at = (line: readonly (readonly number[])[]) => { for (let k = 1; k < line.length; k++) if (up <= line[k][0]) { const [x0, y0] = line[k - 1], [x1, y1] = line[k]; return y0 + ((y1 - y0) * Math.max(0, up - x0)) / (x1 - x0); } return line[line.length - 1][1]; };
      const chest = at(W.head.chest), head = at(W.head.head);
      give(B.chest, trunk * chest); give(B.head ?? B.neck, trunk * head); give(B.neck, trunk * (1 - chest - head)); trunk = 0;
    }
    if (t.part[v] === OWN_PART.trunk) {
      const top = R - 1 - t.ring[v];
      if (top < W.neck.length) { give(B.neck, trunk * W.neck[top]); trunk *= 1 - W.neck[top]; }
    }
    const y = rest[v * 3 + 1];
    const toSpine = smooth(B.spineY + W.spine.from, B.spineY + W.spine.to, y), toChest = smooth(B.chestY + W.chest.from, B.chestY + W.chest.to, y);
    give(B.pelvis, trunk * (1 - toSpine));
    give(B.spine, trunk * toSpine * (1 - toChest));
    give(B.chest, trunk * toSpine * toChest);
    // (her jaw's share of her head bone's: `ownJawWeights`)
    if (jaw && B.jaw !== undefined && B.head !== undefined && jaw[v] > 0) { const h = share.get(B.head) ?? 0; if (h > 0) { share.set(B.head, h * (1 - jaw[v])); share.set(B.jaw, (share.get(B.jaw) ?? 0) + h * jaw[v]); } }
    const top4 = [...share.entries()].sort((a, b) => b[1] - a[1]).slice(0, 4), sum = top4.reduce((s, e) => s + e[1], 0) || 1;
    top4.forEach(([bone, w], k) => { joints[v * 4 + k] = bone; weights[v * 4 + k] = w / sum; });
  }
  return { joints, weights };
}
