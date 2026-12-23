/**
 * OUR OWN SKIN'S FINER PARTS: HER NAVEL AND HER NIPPLES (Joshua, 2026-12-20, of the trunk's test piece: "missing the approved
 * bellybutton and nipples"; then "work on the remaining body parts as it will affect the clothing especially around the
 * opening, and bellybutton/nipples, but still keep it link it to the clothing visible slider for manual adjustments but leave
 * auto the default"). The trunk's grid is a centimetre and more a quad: her navel is a pit a centimetre across, her nipple a
 * bump half that, and the grid laid over them drew neither. So each is A PATCH OF ITS OWN SET INTO THE GRID:
 *  - TOPOLOGY (`insertPatches`): a block of the trunk's quads round the place (`box`: its navel's 4 x 4, a nipple's whole
 *    breast) is taken out; its edge (a loop of the trunk's own points) stays; inside it `rings` new loops of as many points, each a ring of
 *    quads to the next; and inside the last, the block's own inner points again, the block's quads drawn to it -- every face a
 *    quad, no point but the patch's new ones added, none taken away.
 *  - ON HER (`layPatch`): in polar co-ordinates on her skin about the place's middle (her navel's floor, a nipple's tip):
 *    how far along her skin from the middle (Dijkstra over her edges, her texture's seams welded), and which way round (in
 *    the plane her skin about the middle faces). The loop's points are where the trunk laid them; a ring's point is its ring's
 *    distance from the middle (`PATCHES[kind].radii`: a few millimetres apart in her nipple and her navel's pit), at its loop
 *    point's way round -- read off her own triangles in that polar chart. So the rings go down the walls of her navel and up her
 *    nipple, and the patch meets the trunk's grid at its loop exactly.
 *  - ITS SHAPE UNDER CLOTH (`flat`): each point carried by where it lies on her (her triangle and its weights) onto her skin
 *    with the pit or the bump bridged (`fit.ts` `bridgedNear`, its middle `bridge` metres round): what a fabric spans. A garment
 *    over a patch draws it `flat + keep (laid - flat)`, `keep` its DETAIL (`detailMaterials.ts`: AUTO the fabric's row, or set
 *    by hand), as the room's BREAST and NAVEL DETAIL decide.
 * Pure.
 */
import { OWN_PART, type OwnTemplate } from './template';
import { BIRTH_AREA } from '../birthArea';

export const OWN_PATCH = Object.freeze({ navel: 7, nippleL: 8, nippleR: 9 } as const);
export type OwnPatchPart = (typeof OWN_PATCH)[keyof typeof OWN_PATCH];
export const OWN_PATCH_NAMES: Readonly<Record<number, string>> = Object.freeze({ 7: 'navel', 8: 'nippleL', 9: 'nippleR' });

/**
 * GAME TUNING (2026-12-20). `box`: the block's quads each way from its middle (`boxOf`); `radii`: each ring's distance along her skin
 * from the middle (metres, innermost first; the patch's middle points at half the first) -- each held under 0.85 of the
 * loop's own distance that way; `bridge`: the radius of her skin bridged for the shape under cloth (under the loop's own
 * distance, so the loop is where it is under cloth too); `reach`: how far along her skin the polar chart is worked out.
 * MEASURED on her at 0%, her height over the bowl that fits her skin 1.5 to 4 cm out: her nipple 5.1 mm at its tip, 3.0 at 4
 * to 8 mm out, 1.7 at 8 to 12, 1.0 at 12 to 16, none past; her navel's floor 6.8 mm under it, 5.1, 3.2 and 1.1 mm the same
 * rings out. With five rings a share of the block's way out (to the 1.5th power, closer toward the middle), two of them fell in her nipple and her
 * navel's pit, and each was drawn a cone.
 */
const MM = 0.001;
/**
 * A ring of a `plan` (inside out): where it is laid -- `mm` its distance along her skin from the middle (metres; laid as it is
 * within `trueTo`, past it stretched or squeezed toward the loop: `layPatch`), `crease` an offset from her crease (metres, under
 * it negative; `PatchCrease`), `out` a share of the way from the last ring about her crease to the loop, `share` a share of the
 * loop's distance (the navel's outer rings) -- and its points: `m` a loop's edge (1, 2, 4...), `mc` along the edges in the
 * crease's `section`. Two rings whose points along an edge differ by two are joined by a band of quads (`joinRun`).
 */
export interface RingSpec { readonly kind: 'mm' | 'crease' | 'out' | 'share'; readonly v: number; readonly m: number; readonly mc?: number }
/**
 * A crease the patch's rings follow (her fold under her breast): found on her skin as `layPatch` lays the patch -- along each way
 * round from `from` to `to` (degrees in its chart: 0 up her, 90 toward her right, 180 down), her skin's bend toward her facing
 * over `bendHalf` either side of each millimetre from `near` to `far` out, and the one smooth line of most bend through them
 * (a step of r mm from one way to the next, `step` degrees on, costing `lambda` r^2). Where its bend is past `strong` degrees the
 * rings follow it all the way, under `weak` none; there they are laid evenly from the last `mm` ring to the loop. `gapIn`: from
 * the last `mm` ring to the first ring about the crease, where they follow it. `section`: the loop's edges that carry `mc`
 * points, by the way their middle is in the trunk's chart (degrees: 0 out from her middle, 90 up, 180 toward her middle, 270
 * down).
 */
export interface PatchCrease {
  readonly from: number; readonly to: number; readonly step: number; readonly near: number; readonly far: number; readonly bendHalf: number;
  readonly lambda: number; readonly weak: number; readonly strong: number; readonly gapIn: number;
  readonly section: readonly [number, number];
}
/** A patch's rings. Either `radii` (metres, innermost first) and `shares` (of the loop's distance) -- every ring as many points
 *  as the loop -- or a `plan` (`RingSpec`, inside out), and with it maybe a `crease` its rings follow. */
export interface PatchConfig {
  readonly box: PatchBox; readonly bridge: number; readonly reach: number;
  readonly radii?: readonly number[]; readonly shares?: readonly number[];
  readonly plan?: readonly RingSpec[]; readonly trueTo?: number; readonly crease?: PatchCrease;
  /** degrees of the chart over which the loop's distance is evened for the rings inside it, all of it for the innermost of the
   *  rings laid out to the loop, none for the loop: so a corner of the loop is not carried in through them */
  readonly soften?: number;
  readonly outline?: PatchOutline;
}
/**
 * A BREAST'S LOOP ON HER BREAST'S OWN OUTLINE (`patchOutline`): `gap` past her crease where the rings follow it (metres along her
 * skin), and elsewhere the trunk's block as laid, its corners rounded over `round` degrees round (a Gaussian's sigma); the two
 * mixed by how much the rings follow her crease (evened over `follow` degrees), and evened over `smooth` degrees; never nearer
 * her front's middle than `middle` (metres across her).
 */
export type PatchOutline = { readonly gap: number; readonly round: number; readonly smooth: number; readonly follow: number; readonly middle: number; readonly corner: number; readonly rise: number };
const R = (r: number, m: number, mc?: number): RingSpec => Object.freeze({ kind: 'mm', v: r * MM, m, mc });
const ON = (o: number, mc: number): RingSpec => Object.freeze({ kind: 'crease', v: o * MM, m: 4, mc });
const OUT = (t: number, m: number, mc?: number): RingSpec => Object.freeze({ kind: 'out', v: t, m, mc });
export const PATCHES: Readonly<Record<'navel' | 'nipple', PatchConfig>> = Object.freeze({
  // HER NAVEL AS FINE AS HER APPROVED SKIN'S (Joshua, 2026-12-22: "raise the head and anything lower than the original at the
  // same or a touch higher"): MEASURED on her at 0%, her navel's patch 4.7 points a square centimetre to her body file's 14.8 (its
  // rings at 1.5, 3, 4.5, 6, 8, 11 and 15 mm and at 0.62 and 0.82 of the loop's distance, 16 points each). Now a ring a millimetre
  // apart down her pit's walls to 6 mm out, its points as many as the loop's (2.4 mm round at 6 mm), then twice as many (32) from
  // 7.5 mm out, 1.5 to 2 mm apart out to 20 mm, and four rings to 0.82 of the loop's distance, 4 to 6.5 mm round there; laid as
  // they are to 12 mm out and the rest stretched to the loop. MEASURED after: 13.5 points a square centimetre against her 13.5
  // (with rings to 19 mm, 11.8). GAME TUNING.
  navel: Object.freeze({
    box: Object.freeze({ inward: 2, outward: 2, down: 2, up: 2 }),
    plan: Object.freeze([
      R(1, 1), R(2, 1), R(3, 1), R(4, 1), R(5, 1), R(6, 1),
      R(7.5, 2), R(9, 2), R(10.5, 2), R(12, 2), R(14, 2), R(16, 2), R(18, 2), R(20, 2),
      Object.freeze({ kind: 'share' as const, v: 0.6, m: 2 }), Object.freeze({ kind: 'share' as const, v: 0.67, m: 2 }),
      Object.freeze({ kind: 'share' as const, v: 0.74, m: 2 }), Object.freeze({ kind: 'share' as const, v: 0.82, m: 2 }),
    ]),
    trueTo: 0.012, bridge: 0.022, reach: 0.07,
  }),
  // A NIPPLE'S BLOCK IS ITS BREAST (Joshua, 2026-12-20, of its first one, two quads each way: "Can it be a little smoother and
  // not look so pixelated/gridded around the nipple… also the breast profile shape?"), and the crease under it with room under
  // that (his, of the crease drawn in steps: "make around the creases at 1mm"): MEASURED on her at 0%, along her skin from her
  // nipple, her crease 80 mm out under and toward her middle, 91 straight down, 125 out at her side; the trunk's ring 18 is 118
  // to 119 under her nipple and its column 9 141 to 148 out at her side (rings 19 and 7: 103, and 114 to 123 -- in the crease).
  // So the block reaches 5 rings down, 4 up, 2 columns toward her middle and 6 out.
  // ITS RINGS BY HIS SPACING (Joshua, 2026-12-20: "1mm for the nipple, 2mm within a 6mm radius, go to 4mm spacing from
  // 6.1-12mm, etc…"; of the three ways offered past that, "Build C": 5 mm out to 7.5 cm, then widening to the body's grid):
  // 1 mm apart to 4 mm out, 2 mm to 6, 3 mm to 12, then 5 mm, its points round each ring doubled from the loop's to twice past
  // 3 cm and to four times past 6.5 cm (the way round between two 2.5 to 7 mm). Before, its rings went 25 mm to 51 mm out with
  // none between, then 12 mm apart, 10 to 16 mm round over her outer breast (MEASURED 2026-12-20): a polygon.
  // AND ON HER CREASE, RINGS 1 MM APART ACROSS IT AND ITS POINTS 1 MM APART ALONG IT (Joshua, 2026-12-20: "make around the
  // creases at 1mm"; "I'm good with 1mm and okay with the extra budget"): five rings at -2 to +2 mm about her crease as found,
  // sixteen points a loop's edge along its section (1.1 to 1.5 mm), four elsewhere; graded in from four a loop's edge 10 mm
  // inside it (eight at 6.5 and 4 mm) and back out to four 7 mm outside it (eight at 4: her chest under it is flat, and at her
  // side the loop is 13 mm past her crease), each band that doubles its points about as deep as its coarser ring's points are
  // apart; then to the loop. Where she has no crease the rings past
  // 77 mm are laid evenly to the loop. MEASURED 2026-12-20, ON THE WAY: joined straight from sixteen to eight over a band 6 mm
  // deep, our facing turned up to 55 degrees from one point to the next along the rings beside it (p90 18 to 20), and the skin
  // under her crease was drawn in stripes across it; graded, p90 3.0 to 4.2 and at most 14. Laid with her rings across her
  // crease on a slant (v0.9.95's block), the fold was drawn in steps (pictured). GAME TUNING but where MEASURED.
  nipple: Object.freeze({
    box: Object.freeze({ inward: 2, outward: 6, down: 5, up: 4 }),
    plan: Object.freeze([
      R(1, 1), R(2, 1), R(3, 1), R(4, 1), R(6, 1), R(9, 1), R(12, 1), R(17, 1), R(22, 1), R(27, 1),
      R(32, 2), R(37, 2), R(42, 2), R(47, 2), R(52, 2), R(57, 2), R(62, 2), R(67, 4), R(72, 4), R(77, 4),
      ON(-10, 4), ON(-6.5, 8), ON(-4, 8), ON(-2, 16), ON(-1, 16), ON(0, 16), ON(1, 16), ON(2, 16), ON(4, 8), ON(7, 4),
      OUT(0.45, 4), OUT(0.75, 2),
    ]),
    trueTo: 0.025, bridge: 0.026, reach: 0.19,
    // MEASURED 2026-12-20 on her at 0% (the line found: her bend there 10 to 31 degrees over 6 mm from 125 to 245 degrees round,
    // 6 to 8 at its ends; 3 to 5 past 260, where her side has no fold)
    crease: Object.freeze({ from: 90, to: 290, step: 2.5, near: 0.045, far: 0.16, bendHalf: 0.003, lambda: 0.6, weak: 6, strong: 10, gapIn: 0.0045, section: Object.freeze([190, 365] as const) }),
    // ITS LOOP ON HER BREAST'S OWN OUTLINE (`patchOutline`): 25 mm past her crease, 22 mm across her off her middle (kept off it by
    // nothing, 30 mm past her crease, the two breasts' lines met there under her cleavage, pictured), its bottom flat on one
    // floor under both, its corners rounded over 2 degrees (at 6 they stood 5 mm over the floor, the strip between her breasts
    // ending 5 mm higher than the line under them; at none, a fold more squatting: MEASURED); GAME TUNING
    outline: Object.freeze({ gap: 0.025, round: 18, smooth: 10, follow: 10, middle: 0.022, corner: 2, rise: 0.015 }),
    // the loop's corners eased off for the rings inside it over 20 degrees of the chart: its next ring in turned 42 degrees in
    // 3 mm at its bottom's outer corner, 21 eased (MEASURED); GAME TUNING
    soften: 20,
  }),
});

/** A patch's rings inside out (`RingSpec`). */
export function patchPlan(kind: 'navel' | 'nipple'): RingSpec[] {
  const c = PATCHES[kind];
  if (c.plan) return c.plan.slice();
  return [...(c.radii ?? []).map((r) => ({ kind: 'mm' as const, v: r, m: 1 })), ...(c.shares ?? []).map((v) => ({ kind: 'share' as const, v, m: 1 }))];
}

/** How far out a ring of a `plan` is laid in a way its loop is `D` out (along her skin), the loop being `mean` out on the mean:
 *  as it is within `trueTo`, and past it its share of the way from there to the loop. A share (negative) is of `D`. */
export function ringDistance(r: number, D: number, mean: number, trueTo: number): number {
  if (r <= 0) return -r * D;
  if (r <= trueTo) return r;
  return trueTo + ((r - trueTo) * (D - trueTo)) / Math.max(1e-6, mean - trueTo);
}

/** A block's columns and rings either side of its middle: `inward` toward her front's middle (column 0), `outward` away. */
export type PatchBox = { readonly inward: number; readonly outward: number; readonly down: number; readonly up: number };

/** A block's corner and size in the trunk's chart: its first column (it runs `width` on, toward her left), its first ring. */
export function boxOf(box: PatchBox, ring: number, col: number, columns: number): { c0: number; r0: number; width: number; height: number; left: number; right: number } {
  const onRight = col > columns / 2, left = onRight ? box.outward : box.inward, right = onRight ? box.inward : box.outward;
  return { c0: col - left, r0: ring - box.down, width: left + right, height: box.down + box.up, left, right };
}

/** A block's edge in the trunk's chart (column, ring): along its bottom ring, up its right column, back along its top ring,
 *  down its left column; 2 (width + height) points. */
export function boxLoop(b: { c0: number; r0: number; width: number; height: number }): [number, number][] {
  const out: [number, number][] = [];
  for (let k = 0; k < b.width; k++) out.push([b.c0 + k, b.r0]);
  for (let k = 0; k < b.height; k++) out.push([b.c0 + b.width, b.r0 + k]);
  for (let k = 0; k < b.width; k++) out.push([b.c0 + b.width - k, b.r0 + b.height]);
  for (let k = 0; k < b.height; k++) out.push([b.c0, b.r0 + b.height - k]);
  return out;
}

export interface OwnPatch {
  readonly part: OwnPatchPart;
  readonly kind: 'navel' | 'nipple';
  /** the trunk's ring and column at the block's middle, and the block about it (`boxOf`) */
  readonly ring: number; readonly col: number; readonly box: PatchBox;
  readonly block: { readonly c0: number; readonly r0: number; readonly width: number; readonly height: number };
  /** the block's edge, the trunk's own points, counter-clockwise in the trunk's chart from its lower-left corner */
  readonly loop: Uint32Array;
  /** the new rings, outermost first (`patchPlan` read from its end), in its order round */
  readonly rings: readonly Uint32Array[];
  /** each ring's points along each of the loop's edges (`RingSpec.m`, or `mc` in the crease's section) */
  readonly subs: readonly Uint8Array[];
  /** the loop's edges in the crease's section (1), each */
  readonly section: Uint8Array;
  /** the points between two rings whose points along an edge differ (`joinRun`), each such band's */
  readonly joins: readonly Uint32Array[];
  /** the block's own inner points, kept as the patch's middle */
  readonly core: Uint32Array;
  /** each of the patch's points (rings, joins and core), in order: its ring's place in the plan (`spec`: an index of
   *  `patchPlan`; -1 the loop; -3 the core, out `radius` metres) -- a join's point is laid half way between its two rings'
   *  places, `spec` and `spec2` (-2 for every other point) -- and its way out in the trunk's chart (columns, rings: to the
   *  block's edge) */
  readonly points: Uint32Array;
  readonly spec: Int16Array;
  readonly spec2: Int16Array;
  readonly radius: Float32Array;
  readonly dir: Float32Array;
}

/**
 * A BAND OF QUADS THAT DOUBLES ITS POINTS, along a run of two rings: `coarse` n + 1 points (n even) and `fine` 2n + 1 over the
 * same run, end to end (a whole ring: its first point again at its end). For each two of the coarser's edges (its points 2p,
 * 2p + 1, 2p + 2 over the finer's 4p .. 4p + 4), three points between them (`mid`, at the finer's 4p + 1, 4p + 2, 4p + 3) and
 * six quads -- the finer's four edges each a quad down to those three, and two quads from them to the coarser's two edges. Every
 * face a quad. `outerFine`: the finer is the outer ring. Each quad's corners go round as a band's ([outer j, outer j + 1, inner
 * j + 1, inner j]).
 */
export function joinRun(coarse: ArrayLike<number>, fine: ArrayLike<number>, mid: ArrayLike<number>, outerFine: boolean): number[][] {
  const n = coarse.length - 1, out: number[][] = [];
  if (fine.length !== 2 * n + 1 || n % 2 !== 0 || mid.length !== (3 * n) / 2) throw new Error(`joinRun: ${n} edges to ${fine.length - 1} with ${mid.length} between`);
  for (let p = 0; p < n / 2; p++) {
    const C0 = coarse[2 * p], C1 = coarse[2 * p + 1], C2 = coarse[2 * p + 2];
    const f = (k: number) => fine[4 * p + k], A = mid[3 * p], B = mid[3 * p + 1], D = mid[3 * p + 2];
    if (outerFine) out.push([f(0), f(1), A, C0], [f(1), f(2), B, A], [f(2), f(3), D, B], [f(3), f(4), C2, D], [A, B, C1, C0], [B, D, C2, C1]);
    else out.push([C0, A, f(1), f(0)], [A, B, f(2), f(1)], [B, D, f(3), f(2)], [D, C2, f(4), f(3)], [C0, C1, B, A], [C1, C2, D, B]);
  }
  return out;
}

/** `joinRun` round a whole ring: `coarse` n points (n even), `fine` 2n, `mid` 3n/2. */
export function joinBand(coarse: ArrayLike<number>, fine: ArrayLike<number>, mid: ArrayLike<number>, outerFine: boolean): number[][] {
  const n = coarse.length;
  if (fine.length !== 2 * n || n % 2 !== 0 || mid.length !== (3 * n) / 2) throw new Error(`joinBand: ${n} to ${fine.length} points with ${mid.length} between`);
  return joinRun([...Array.from(coarse), coarse[0]], [...Array.from(fine), fine[0]], mid, outerFine);
}

export interface PatchedTemplate extends OwnTemplate {
  readonly patches: readonly OwnPatch[];
  /** each point's place in the trunk's chart (columns, rings: a trunk point's own col and ring), NaN off the trunk's chart */
  readonly chart: Float32Array;
}

const mod = (a: number, n: number) => ((a % n) + n) % n;

/** Where a patch goes: the trunk's ring and column nearest its middle. */
export interface PatchAt { readonly part: OwnPatchPart; readonly ring: number; readonly col: number }

/** The template with patches set into its trunk (each block wholly on the trunk's grid, no two blocks overlapping). */
export function insertPatches(t: OwnTemplate, at: readonly PatchAt[]): PatchedTemplate {
  const N = t.plan.columns;
  const part = Array.from(t.part), ring = Array.from(t.ring), col = Array.from(t.col);
  let quads = Array.from(t.quads), quadPart = Array.from(t.quadPart);
  const chartArr: number[] = [];
  for (let v = 0; v < t.count; v++) { const tr = t.part[v] === OWN_PART.trunk; chartArr.push(tr ? t.col[v] : NaN, tr ? t.ring[v] : NaN); }
  const T = new Map<string, number>();
  for (let v = 0; v < t.count; v++) if (t.part[v] === OWN_PART.trunk) T.set(`${t.ring[v]}:${t.col[v]}`, v);
  const at2 = (r: number, c: number) => { const v = T.get(`${r}:${mod(c, N)}`); if (v === undefined) throw new Error(`insertPatches: no trunk point at ring ${r}, column ${c}`); return v; };
  const patches: OwnPatch[] = [];
  for (const p of at) {
    const kind = p.part === OWN_PATCH.navel ? 'navel' : 'nipple', bx = PATCHES[kind].box, plan = patchPlan(kind), K = plan.length;
    if (plan[0].m !== 1 || plan[0].mc) throw new Error('insertPatches: a patch\'s innermost ring is as many points as its loop (the block\'s own quads are drawn to it)');
    const B = boxOf(bx, p.ring, p.col, N), r0 = B.r0, c0 = B.c0;
    const loopRC: [number, number][] = boxLoop(B).map(([c, r]) => [r, c]);
    const loop = loopRC.map(([r, c]) => at2(r, c)), L = loop.length;
    const loopIndex = new Map<number, number>(); loop.forEach((v, k) => loopIndex.set(v, k));
    // the block's quads, taken out (found by their corners: all four in the block)
    const inBlock = new Set<number>();
    for (let r = r0; r <= r0 + B.height; r++) for (let c = c0; c <= c0 + B.width; c++) inBlock.add(at2(r, c));
    const core: number[] = [];
    for (let r = r0 + 1; r < r0 + B.height; r++) for (let c = c0 + 1; c < c0 + B.width; c++) core.push(at2(r, c));
    const kept: number[] = [], keptPart: number[] = [], block: number[][] = [];
    for (let q = 0; q < quads.length / 4; q++) {
      const four = quads.slice(q * 4, q * 4 + 4);
      if (four.every((v) => inBlock.has(v))) block.push(four); else { kept.push(...four); keptPart.push(quadPart[q]); }
    }
    if (block.length !== B.width * B.height) throw new Error(`insertPatches: the block at ring ${p.ring}, column ${p.col} is not whole (${block.length} quads)`);
    // the trunk laid the other way round (`fit.ts` turns a part over): its quads go (r, c), (r + 1, c), ...
    const b0 = block[0], flipped = ring[b0[1]] !== ring[b0[0]];
    quads = kept; quadPart = keptPart;
    // the loop's edges in the crease's section: by the way each edge's middle is in the chart (0 out from her middle, 90 up)
    const crease = PATCHES[kind].crease, onRight = p.col > N / 2;
    const section = new Uint8Array(L);
    if (crease) for (let j = 0; j < L; j++) {
      const a = loopRC[j], b = loopRC[(j + 1) % L], dc = (a[1] + b[1]) / 2 - p.col, dr = (a[0] + b[0]) / 2 - p.ring;
      const th = ((Math.atan2(dr, onRight ? -dc : dc) * 180) / Math.PI + 360) % 360, [lo, hi] = crease.section;
      section[j] = (th >= lo && th <= hi) || (th + 360 >= lo && th + 360 <= hi) ? 1 : 0;
    }
    const subOf = (S: RingSpec) => Uint8Array.from(section, (x) => (x && S.mc ? S.mc : S.m));
    // the new rings, outermost first, and between two whose points along an edge differ the join's points
    const rings: number[][] = [], subs: Uint8Array[] = [], joins: number[][] = [], pts: number[] = [], spec: number[] = [], spec2: number[] = [], radius: number[] = [], dir: number[] = [];
    // a place round the block, `u` of the loop's points round from its first: its way out in the chart
    const dirAt = (u: number): [number, number] => {
      const j = Math.floor(u) % L, f = u - Math.floor(u), a = loopRC[j], b = loopRC[(j + 1) % L];
      return [a[1] + f * (b[1] - a[1]) - p.col, a[0] + f * (b[0] - a[0]) - p.ring];
    };
    const newPoint = (k: number, j: number, s1: number, s2: number, d: [number, number]) => {
      const v = part.length; part.push(p.part); ring.push(k); col.push(j); chartArr.push(NaN, NaN);
      pts.push(v); spec.push(s1); spec2.push(s2); radius.push(NaN); dir.push(d[0], d[1]); return v;
    };
    const turn = (q: number[]) => (flipped ? [q[0], q[3], q[2], q[1]] : q);
    const put = (q: number[]) => { quads.push(...turn(q)); quadPart.push(p.part); };
    // a ring's points along its edges, and where each edge begins in it
    const startsOf = (sub: Uint8Array) => { const st = new Int32Array(L + 1); for (let j = 0; j < L; j++) st[j + 1] = st[j] + sub[j]; return st; };
    let outer: number[] = loop, outerSub = new Uint8Array(L).fill(1), outerSpec = -1;
    for (let k = 1; k <= K; k++) {
      const si = K - k, S = plan[si], sub = subOf(S), so = startsOf(outerSub), sn = startsOf(sub), M = sn[L];
      const now: number[] = [], nowU: number[] = [];
      for (let j = 0; j < L; j++) for (let q = 0; q < sub[j]; q++) nowU.push(j + q / sub[j]);
      for (let i = 0; i < M; i++) now.push(newPoint(k, i, si, -2, dirAt(nowU[i])));
      // the two rings' points along a run of edges j0 .. j1 (round), end to end
      const along = (ringPts: number[], st: Int32Array, j0: number, j1: number) => {
        const out: number[] = [], total = st[L];
        for (let j = j0; ; j = (j + 1) % L) { for (let q = st[j]; q < st[j + 1]; q++) out.push(ringPts[q]); if (j === j1) break; }
        out.push(ringPts[st[(j1 + 1) % L] % total]); return out;
      };
      const kindOf = (j: number) => (sub[j] === outerSub[j] ? 0 : sub[j] === 2 * outerSub[j] ? 1 : outerSub[j] === 2 * sub[j] ? -1 : NaN);
      const kinds = Array.from({ length: L }, (_, j) => kindOf(j));
      if (kinds.some((x) => Number.isNaN(x))) throw new Error(`insertPatches: ring ${si} and the ring outside it differ by more than twice along an edge`);
      // runs of edges of one kind, from an edge where the kind changes (or the whole ring)
      const first = kinds.findIndex((x, j) => x !== kinds[(j + L - 1) % L]);
      const runs: [number, number, number][] = [];
      if (first < 0) runs.push([0, L - 1, kinds[0]]);
      else for (let j = first, n = 0; n < L; ) { let e = j; while (n + 1 < L && kinds[(e + 1) % L] === kinds[j]) { e = (e + 1) % L; n++; } runs.push([j, e, kinds[j]]); n++; j = (e + 1) % L; }
      const mids: number[] = [];
      for (const [j0, j1, kd] of runs) {
        const o = along(outer, so, j0, j1), q = along(now, sn, j0, j1);
        if (kd === 0) { for (let i = 0; i + 1 < o.length; i++) put([o[i], o[i + 1], q[i + 1], q[i]]); continue; }
        const fineOut = kd < 0, coarse = fineOut ? q : o, fine = fineOut ? o : q, fineU: number[] = [];
        // the finer's places round, along the run (for the join's points' ways out)
        const fineSub = fineOut ? outerSub : sub;
        for (let j = j0; ; j = (j + 1) % L) { for (let i = 0; i < fineSub[j]; i++) fineU.push(j + i / fineSub[j]); if (j === j1) break; }
        fineU.push(j1 + 1);
        const n = coarse.length - 1, these: number[] = [];
        if (n % 2) throw new Error(`insertPatches: a join over ${n} edges (an even number is wanted)`);
        for (let pp = 0; pp < n / 2; pp++) for (const oo of [1, 2, 3]) these.push(newPoint(k, 4 * pp + oo, outerSpec, si, dirAt(fineU[4 * pp + oo])));
        for (const qd of joinRun(coarse, fine, these, fineOut)) put(qd);
        mids.push(...these);
      }
      if (mids.length) joins.push(mids);
      rings.push(now); subs.push(sub); outer = now; outerSub = sub; outerSpec = si;
    }
    // the core: the block's inner points inside the innermost ring, as far out as they are toward the block's edge (its middle
    // at the middle)
    for (const v of core) {
      part[v] = p.part; ring[v] = K + 1; chartArr[v * 2] = NaN; chartArr[v * 2 + 1] = NaN;
      const dc = ((t.col[v] - p.col + N / 2) % N + N) % N - N / 2, dr = t.ring[v] - p.ring;
      const sq = Math.max(Math.abs(dc) / (dc < 0 ? B.left : B.right), Math.abs(dr) / (dr < 0 ? bx.down : bx.up));
      pts.push(v); spec.push(-3); spec2.push(-2); radius.push(sq ? plan[0].v * sq : 0); dir.push(sq ? dc / sq : 0, sq ? dr / sq : 0);
    }
    // the quads: the loop to the first ring and ring to ring (above), and the block's own drawn to the last ring
    const last = rings[K - 1];
    for (const four of block) { quads.push(...four.map((v) => (loopIndex.has(v) ? last[loopIndex.get(v)!] : v))); quadPart.push(p.part); }
    patches.push({
      part: p.part, kind, ring: p.ring, col: p.col, box: bx, block: { c0, r0, width: B.width, height: B.height }, loop: Uint32Array.from(loop), rings: rings.map((r) => Uint32Array.from(r)), subs, section, joins: joins.map((r) => Uint32Array.from(r)), core: Uint32Array.from(core),
      points: Uint32Array.from(pts), spec: Int16Array.from(spec), spec2: Int16Array.from(spec2), radius: Float32Array.from(radius), dir: Float32Array.from(dir),
    });
  }
  return {
    ...t, refined: undefined, count: part.length, part: Uint8Array.from(part), ring: Int16Array.from(ring), col: Int16Array.from(col),
    quads: Uint32Array.from(quads), quadPart: Uint8Array.from(quadPart), patches, chart: Float32Array.from(chartArr),
  };
}

type V3 = [number, number, number];

/** Her skin's points welded where her texture's seams split them (one index for each place), and its neighbours. */
export function weldedEdges(pos: ArrayLike<number>, index: ArrayLike<number>): { root: Int32Array; nb: Map<number, Set<number>> } {
  const n = pos.length / 3, root = new Int32Array(n), seen = new Map<string, number>();
  for (let v = 0; v < n; v++) { const k = `${pos[v * 3].toFixed(6)},${pos[v * 3 + 1].toFixed(6)},${pos[v * 3 + 2].toFixed(6)}`; const r = seen.get(k); if (r === undefined) { seen.set(k, v); root[v] = v; } else root[v] = r; }
  const nb = new Map<number, Set<number>>();
  const link = (a: number, b: number) => { if (a === b) return; if (!nb.has(a)) nb.set(a, new Set()); nb.get(a)!.add(b); };
  for (let t = 0; t < index.length; t += 3) for (let k = 0; k < 3; k++) { const a = root[index[t + k]], b = root[index[t + (k + 1) % 3]]; link(a, b); link(b, a); }
  return { root, nb };
}

/** How far along her skin (her edges, welded) each of her points is from `from`, out to `reach` (Infinity past it). */
export function alongHer(pos: ArrayLike<number>, welded: ReturnType<typeof weldedEdges>, from: number, reach: number): Float64Array {
  const n = pos.length / 3, d = new Float64Array(n).fill(Infinity), r0 = welded.root[from];
  d[r0] = 0;
  const heap: [number, number][] = [[0, r0]];
  const push = (e: [number, number]) => { heap.push(e); let i = heap.length - 1; while (i > 0) { const p = (i - 1) >> 1; if (heap[p][0] <= heap[i][0]) break; [heap[p], heap[i]] = [heap[i], heap[p]]; i = p; } };
  const pop = () => { const top = heap[0], last = heap.pop()!; if (heap.length) { heap[0] = last; let i = 0; for (;;) { const l = i * 2 + 1, r = l + 1; let m = i; if (l < heap.length && heap[l][0] < heap[m][0]) m = l; if (r < heap.length && heap[r][0] < heap[m][0]) m = r; if (m === i) break; [heap[m], heap[i]] = [heap[i], heap[m]]; i = m; } } return top; };
  while (heap.length) {
    const [dist, v] = pop(); if (dist > d[v] || dist > reach) continue;
    for (const u of welded.nb.get(v) ?? []) {
      const e = Math.hypot(pos[u * 3] - pos[v * 3], pos[u * 3 + 1] - pos[v * 3 + 1], pos[u * 3 + 2] - pos[v * 3 + 2]);
      if (dist + e < d[u]) { d[u] = dist + e; push([d[u], u]); }
    }
  }
  for (let v = 0; v < n; v++) d[v] = d[welded.root[v]];
  return d;
}

/**
 * How far along her skin each of her points is from `from`, out to `reach` (Infinity past it), ACROSS her triangles: a front
 * marched out from the middle (each of her points' distance from two of a triangle's corners as a front crossing it, or along
 * an edge where the front can not cross; Novotni and Klein's update). `alongHer` counts along her edges, which zigzag: at 10 cm
 * out a ring laid by it wavered across her a millimetre each way from one of her triangles to the next, and where it ran along
 * her crease it was drawn in stripes across it (pictured 2026-12-20).
 */
export function acrossHer(pos: ArrayLike<number>, index: ArrayLike<number>, welded: ReturnType<typeof weldedEdges>, from: number, reach: number): Float64Array {
  const n = pos.length / 3, root = welded.root, d = new Float64Array(n).fill(Infinity), known = new Uint8Array(n), r0 = root[from];
  const around = new Map<number, number[]>(), T: number[] = [];
  for (let t = 0; t < index.length; t += 3) {
    const a = root[index[t]], b = root[index[t + 1]], c = root[index[t + 2]]; if (a === b || b === c || a === c) continue;
    const k = T.length / 3; T.push(a, b, c);
    for (const v of [a, b, c]) { const l = around.get(v); if (l) l.push(k); else around.set(v, [k]); }
  }
  const len = (a: number, b: number) => Math.hypot(pos[a * 3] - pos[b * 3], pos[a * 3 + 1] - pos[b * 3 + 1], pos[a * 3 + 2] - pos[b * 3 + 2]);
  // the front over a triangle: x's distance from a and b (known), through the source the two distances put across ab from x
  const cross = (a: number, b: number, x: number): number => {
    const c = len(a, b), ax = len(a, x), bx = len(b, x), da = d[a], db = d[b], edge = Math.min(da + ax, db + bx);
    if (c < 1e-12) return edge;
    const xx = ((pos[x * 3] - pos[a * 3]) * (pos[b * 3] - pos[a * 3]) + (pos[x * 3 + 1] - pos[a * 3 + 1]) * (pos[b * 3 + 1] - pos[a * 3 + 1]) + (pos[x * 3 + 2] - pos[a * 3 + 2]) * (pos[b * 3 + 2] - pos[a * 3 + 2])) / c;
    const yx = Math.sqrt(Math.max(0, ax * ax - xx * xx)), xs = (da * da - db * db + c * c) / (2 * c), ys2 = da * da - xs * xs;
    if (ys2 < 0 || yx < 1e-12) return edge;
    const ys = -Math.sqrt(ys2), t = -ys / (yx - ys), xc = xs + t * (xx - xs);
    return xc >= 0 && xc <= c ? Math.min(edge, Math.hypot(xx - xs, yx - ys)) : edge;
  };
  const heap: [number, number][] = [];
  const push = (e: [number, number]) => { heap.push(e); let i = heap.length - 1; while (i > 0) { const q = (i - 1) >> 1; if (heap[q][0] <= heap[i][0]) break; [heap[q], heap[i]] = [heap[i], heap[q]]; i = q; } };
  const pop = () => { const top = heap[0], last = heap.pop()!; if (heap.length) { heap[0] = last; let i = 0; for (;;) { const l = i * 2 + 1, r = l + 1; let m = i; if (l < heap.length && heap[l][0] < heap[m][0]) m = l; if (r < heap.length && heap[r][0] < heap[m][0]) m = r; if (m === i) break; [heap[m], heap[i]] = [heap[i], heap[m]]; i = m; } } return top; };
  d[r0] = 0; push([0, r0]);
  while (heap.length) {
    const [dist, v] = pop(); if (known[v] || dist > d[v]) continue;
    known[v] = 1; if (dist > reach) break;
    for (const k of around.get(v) ?? []) {
      const tri = [T[k * 3], T[k * 3 + 1], T[k * 3 + 2]];
      for (const x of tri) {
        if (known[x]) continue;
        const [a, b] = tri.filter((y) => y !== x);
        const nd = known[a] && known[b] ? cross(a, b, x) : known[a] ? d[a] + len(a, x) : d[b] + len(b, x);
        if (nd < d[x]) { d[x] = nd; push([nd, x]); }
      }
    }
  }
  const out = new Float64Array(n);
  for (let v = 0; v < n; v++) { const e = d[root[v]]; out[v] = e <= reach ? e : Infinity; }
  return out;
}

export interface LaidPatch {
  /** each of the patch's points (`OwnPatch.points` order): its place on her, her triangle and its weights there */
  readonly pos: Float64Array; readonly tri: Int32Array; readonly bary: Float64Array;
  /** each point's share of the way out to the loop (its distance over the loop's that way): its place in the trunk's chart is
   *  the middle and that share of its way out (`patchChart`) */
  readonly rho: Float32Array;
  /** each point's place in the plane her skin about the middle faces, as the room's navel piece reads its shapes there
   *  (`navelPiece.ts` `navelHeight`): u across her toward her left, v up her (metres, along her skin from the middle) */
  readonly uv: Float32Array;
  /** that plane's facing (her skin's mean facing about the middle) */
  readonly normal: V3;
  /** her crease as found (a breast's): along each way round (`PatchCrease`: `from` to `to` by `step` degrees, mirrored for her
   *  right breast), how far out (metres along her skin) and how much the rings follow it (0 to 1); her skin's bend there */
  readonly crease?: { readonly ways: Float32Array; readonly at: Float32Array; readonly weight: Float32Array; readonly bend: Float32Array };
  /** each point: how much its ring follows her crease along its way (0 to 1; less than the crease's weight where the loop or
   *  the middle is too near for the rings about it) */
  readonly follow: Float32Array;
  /** each point's place in the trunk's chart (column, ring), where it lies in the trunk's own grid over the block (`PatchGrid`)
   *  -- or, with no grid given, by its share of the way out (`patchChart`) */
  readonly chart: Float32Array;
}

/** A patch's points' places in the trunk's chart (columns, rings), from their shares of the way out. */
export function patchChart(patch: OwnPatch, rho: ArrayLike<number>): Float32Array {
  const out = new Float32Array(patch.points.length * 2);
  for (let i = 0; i < patch.points.length; i++) { out[i * 2] = patch.col + rho[i] * patch.dir[i * 2]; out[i * 2 + 1] = patch.ring + rho[i] * patch.dir[i * 2 + 1]; }
  return out;
}

type LoopLaid = { pos: ArrayLike<number>; tri: ArrayLike<number>; bary: ArrayLike<number> };
/** The trunk's own grid over a patch's block as it was laid before the patch was set in: its points on her (her triangle and
 *  its weights) and in the trunk's chart (column, unwrapped about the patch's; ring), and its quads (indices into these). */
export interface PatchGrid { readonly tri: ArrayLike<number>; readonly bary: ArrayLike<number>; readonly col: ArrayLike<number>; readonly ring: ArrayLike<number>; readonly quads: ArrayLike<number> }

/** The trunk's grid over a patch's block (`PatchGrid`), from the plain trunk (`trunkTemplate`) and where it was laid. */
export function blockGrid(plain: OwnTemplate, patch: OwnPatch, laid: { tri: ArrayLike<number>; bary: ArrayLike<number> }): PatchGrid {
  const N = plain.plan.columns, b = patch.block, at = new Map<number, number>(), tri: number[] = [], bary: number[] = [], col: number[] = [], ring: number[] = [], quads: number[] = [];
  const rel = (c: number) => (((c - b.c0) % N) + N) % N;
  const inside = (v: number) => plain.part[v] === OWN_PART.trunk && rel(plain.col[v]) <= b.width && plain.ring[v] >= b.r0 && plain.ring[v] <= b.r0 + b.height;
  for (let q = 0; q < plain.quads.length; q += 4) {
    const four = [0, 1, 2, 3].map((k) => plain.quads[q + k]);
    if (!four.every(inside)) continue;
    for (const v of four) {
      if (!at.has(v)) { at.set(v, col.length); tri.push(laid.tri[v]); for (let k = 0; k < 3; k++) bary.push(laid.bary[v * 3 + k]); col.push(b.c0 + rel(plain.col[v])); ring.push(plain.ring[v]); }
      quads.push(at.get(v)!);
    }
  }
  return { tri: Int32Array.from(tri), bary: Float64Array.from(bary), col: Float32Array.from(col), ring: Float32Array.from(ring), quads: Uint32Array.from(quads) };
}
type SkinOf = { pos: ArrayLike<number>; index: ArrayLike<number>; normal: ArrayLike<number> };

/**
 * A patch's frame on her: her skin's distance from the middle along her and its way round (a polar chart of her skin, and
 * the place of her skin at any place of it: `lift`), the loop's distance and way at each of its points and between them
 * (`along`, by the way out in the trunk's chart), and her crease as found (a breast's).
 */
function patchFrame(patch: OwnPatch, loop: LoopLaid, skin: SkinOf, middle: V3, welded: ReturnType<typeof weldedEdges>) {
  const P = skin.pos, I = skin.index, n = P.length / 3, cfg = PATCHES[patch.kind];
  // her point nearest the middle, and the plane her skin about it faces
  let m0 = 0, md = Infinity;
  for (let v = 0; v < n; v++) { const d = (P[v * 3] - middle[0]) ** 2 + (P[v * 3 + 1] - middle[1]) ** 2 + (P[v * 3 + 2] - middle[2]) ** 2; if (d < md) { md = d; m0 = v; } }
  const c: V3 = [P[m0 * 3], P[m0 * 3 + 1], P[m0 * 3 + 2]];
  const d = cfg.plan ? acrossHer(P, I, welded, m0, cfg.reach) : alongHer(P, welded, m0, cfg.reach);
  const nrm: V3 = [0, 0, 0];
  for (let v = 0; v < n; v++) if (d[v] < cfg.bridge) for (let k = 0; k < 3; k++) nrm[k] += skin.normal[v * 3 + k];
  const nl = Math.hypot(...nrm) || 1; for (let k = 0; k < 3; k++) nrm[k] /= nl;
  // the way round: 0 along her skin's "up" in that plane, a quarter turn toward her left
  const upDot = nrm[1], e1u: V3 = [-nrm[0] * upDot, 1 - nrm[1] * upDot, -nrm[2] * upDot], e1l = Math.hypot(...e1u) || 1;
  const e1: V3 = [e1u[0] / e1l, e1u[1] / e1l, e1u[2] / e1l];
  const e2: V3 = [nrm[1] * e1[2] - nrm[2] * e1[1], nrm[2] * e1[0] - nrm[0] * e1[2], nrm[0] * e1[1] - nrm[1] * e1[0]];
  const way = (x: number, y: number, z: number) => Math.atan2((x - c[0]) * e2[0] + (y - c[1]) * e2[1] + (z - c[2]) * e2[2], (x - c[0]) * e1[0] + (y - c[1]) * e1[1] + (z - c[2]) * e1[2]);
  // her triangles in the chart (each corner: distance times its way round)
  const tris: number[] = [];
  for (let t = 0; t < I.length / 3; t++) { const a = I[t * 3], b = I[t * 3 + 1], e = I[t * 3 + 2]; if (d[a] < cfg.reach && d[b] < cfg.reach && d[e] < cfg.reach) tris.push(t); }
  const cx = new Float64Array(n), cy = new Float64Array(n);
  for (const t of tris) for (let k = 0; k < 3; k++) { const v = I[t * 3 + k], w = way(P[v * 3], P[v * 3 + 1], P[v * 3 + 2]); cx[v] = d[v] * Math.cos(w); cy[v] = d[v] * Math.sin(w); }
  // her triangles by the cells of the chart they cover (4 mm), so a place is found among a few
  const G = 0.004, cells = new Map<number, number[]>(), cellKey = (a: number, b: number) => (a + 4096) * 8192 + (b + 4096);
  for (const t of tris) {
    const a = I[t * 3], b = I[t * 3 + 1], e = I[t * 3 + 2];
    const x0 = Math.floor(Math.min(cx[a], cx[b], cx[e]) / G), x1 = Math.floor(Math.max(cx[a], cx[b], cx[e]) / G);
    const y0 = Math.floor(Math.min(cy[a], cy[b], cy[e]) / G), y1 = Math.floor(Math.max(cy[a], cy[b], cy[e]) / G);
    for (let u = x0; u <= x1; u++) for (let v = y0; v <= y1; v++) { const k = cellKey(u, v); const l = cells.get(k); if (l) l.push(t); else cells.set(k, [t]); }
  }
  const inTri = (t: number, X: number, Y: number): V3 | null => {
    const a = I[t * 3], b = I[t * 3 + 1], e = I[t * 3 + 2];
    const x0 = cx[a], y0 = cy[a], x1 = cx[b], y1 = cy[b], x2 = cx[e], y2 = cy[e];
    const den = (y1 - y2) * (x0 - x2) + (x2 - x1) * (y0 - y2); if (Math.abs(den) < 1e-14) return null;
    const u = ((y1 - y2) * (X - x2) + (x2 - x1) * (Y - y2)) / den, w = ((y2 - y0) * (X - x2) + (x0 - x2) * (Y - y2)) / den;
    return [u, w, 1 - u - w];
  };
  const placeOf = (t: number, bb: V3): V3 => { const a = I[t * 3], b = I[t * 3 + 1], e = I[t * 3 + 2]; return [0, 1, 2].map((k) => bb[0] * P[a * 3 + k] + bb[1] * P[b * 3 + k] + bb[2] * P[e * 3 + k]) as V3; };
  /** the place of her skin at a place of the chart: the triangle it is in, or (off the chart) the one it is least outside of */
  const lift = (X: number, Y: number, strict = false): { p: V3; tri: number; bary: V3 } | null => {
    let best = -1, bb: V3 = [1, 0, 0], worst = -Infinity;
    const gx = Math.floor(X / G), gy = Math.floor(Y / G);
    for (let ring = 0; ring <= 2 && worst < 0; ring++) {
      for (let u = gx - ring; u <= gx + ring; u++) for (let v = gy - ring; v <= gy + ring; v++) {
        if (Math.max(Math.abs(u - gx), Math.abs(v - gy)) !== ring) continue;
        for (const t of cells.get(cellKey(u, v)) ?? []) {
          const q = inTri(t, X, Y); if (!q) continue;
          const least = Math.min(q[0], q[1], q[2]);
          if (least > worst) { worst = least; best = t; bb = q; }
        }
      }
      if (strict) break;
    }
    if (worst < -1e-9 && strict) return null;
    if (best < 0) for (const t of tris) { const q = inTri(t, X, Y); if (!q) continue; const least = Math.min(q[0], q[1], q[2]); if (least > worst) { worst = least; best = t; bb = q; } }
    if (best < 0) return null;
    if (worst < 0) { const s = Math.max(0, bb[0]) + Math.max(0, bb[1]) + Math.max(0, bb[2]) || 1; bb = [Math.max(0, bb[0]) / s, Math.max(0, bb[1]) / s, Math.max(0, bb[2]) / s]; }
    return { p: placeOf(best, bb), tri: best, bary: bb };
  };
  // the loop's points in the chart: how far along her from the middle (her points' distances, by where each lies), which way
  const L = patch.loop.length, loopD: number[] = [], loopW: number[] = [];
  for (let j = 0; j < L; j++) {
    const t = loop.tri[j], x = loop.pos[j * 3], y = loop.pos[j * 3 + 1], z = loop.pos[j * 3 + 2];
    let D = 0; for (let k = 0; k < 3; k++) D += loop.bary[j * 3 + k] * d[I[t * 3 + k]];
    loopD.push(Number.isFinite(D) ? D : Math.hypot(x - c[0], y - c[1], z - c[2]));
    loopW.push(way(x, y, z));
  }
  // unwrapped: the loop's ways on her and its angles in the trunk's chart, each run one way round, closed a turn on
  for (let j = 1; j < L; j++) { while (loopW[j] - loopW[j - 1] > Math.PI) loopW[j] -= 2 * Math.PI; while (loopW[j - 1] - loopW[j] > Math.PI) loopW[j] += 2 * Math.PI; }
  const loopChart = boxLoop(patch.block);
  const A = loopChart.map(([cc, rr]) => Math.atan2(rr - patch.ring, cc - patch.col));
  for (let j = 1; j < L; j++) { while (A[j] - A[j - 1] > Math.PI) A[j] -= 2 * Math.PI; while (A[j - 1] - A[j] > Math.PI) A[j] += 2 * Math.PI; }
  const turnW = Math.sign(loopW[L - 1] - loopW[0]) || 1;
  A.push(A[0] + 2 * Math.PI); loopW.push(loopW[0] + 2 * Math.PI * turnW); loopD.push(loopD[0]);
  const along = (phi: number): [number, number] => {
    let a = phi; while (a < A[0]) a += 2 * Math.PI; while (a >= A[0] + 2 * Math.PI) a -= 2 * Math.PI;
    let j = 0; while (j < L - 1 && A[j + 1] < a) j++;
    const f = (a - A[j]) / (A[j + 1] - A[j] || 1);
    return [loopD[j] + f * (loopD[j + 1] - loopD[j]), loopW[j] + f * (loopW[j + 1] - loopW[j])];
  };
  let meanD = 0; for (let j = 0; j < L; j++) meanD += loopD[j] / L;
  // HER CREASE (a breast's), found on her skin along each way round: her bend toward her facing over `bendHalf` either side of
  // each millimetre out, evened over a millimetre either side, and the one smooth line of most bend through the ways
  const cr = cfg.crease, mirror = patch.part === OWN_PATCH.nippleR ? -1 : 1;
  let creaseOut: LaidPatch['crease'];
  let crease = (_W: number): { c: number; w: number } => ({ c: 0, w: 0 });
  if (cr) {
    const NA = Math.round((cr.to - cr.from) / cr.step) + 1, R0 = Math.round(cr.near * 1000), R1 = Math.round(cr.far * 1000), NR = R1 - R0 + 1, H = Math.round(cr.bendHalf * 1000);
    const bend = new Float64Array(NA * NR);
    for (let i = 0; i < NA; i++) {
      const ang = (mirror * (cr.from + i * cr.step) * Math.PI) / 180, pts: (V3 | null)[] = [];
      for (let r = R0 - H; r <= R1 + H; r++) pts.push(lift((r / 1000) * Math.cos(ang), (r / 1000) * Math.sin(ang), true)?.p ?? null);
      for (let j = 0; j < NR; j++) {
        const A0 = pts[j], B0 = pts[j + H], C0 = pts[j + 2 * H]; if (!A0 || !B0 || !C0) continue;
        const u = [B0[0] - A0[0], B0[1] - A0[1], B0[2] - A0[2]], w = [C0[0] - B0[0], C0[1] - B0[1], C0[2] - B0[2]];
        const cos = (u[0] * w[0] + u[1] * w[1] + u[2] * w[2]) / (Math.hypot(u[0], u[1], u[2]) * Math.hypot(w[0], w[1], w[2]) || 1);
        const deg = (Math.acos(Math.max(-1, Math.min(1, cos))) * 180) / Math.PI;
        const sd = (C0[0] + A0[0] - 2 * B0[0]) * nrm[0] + (C0[1] + A0[1] - 2 * B0[1]) * nrm[1] + (C0[2] + A0[2] - 2 * B0[2]) * nrm[2];
        bend[i * NR + j] = sd > 0 ? deg : -deg;
      }
    }
    const sm = new Float64Array(NA * NR);
    for (let i = 0; i < NA; i++) for (let j = 0; j < NR; j++) { let t = 0, k = 0; for (let q = -1; q <= 1; q++) { const jj = j + q; if (jj < 0 || jj >= NR) continue; t += bend[i * NR + jj]; k++; } sm[i * NR + j] = t / k; }
    const score = new Float64Array(NA * NR), from = new Int32Array(NA * NR), reachStep = 8;
    for (let j = 0; j < NR; j++) score[j] = Math.max(0, sm[j]);
    for (let i = 1; i < NA; i++) for (let j = 0; j < NR; j++) {
      let best = -Infinity, bj = j;
      for (let k = Math.max(0, j - reachStep); k <= Math.min(NR - 1, j + reachStep); k++) { const t = score[(i - 1) * NR + k] - cr.lambda * (j - k) * (j - k); if (t > best) { best = t; bj = k; } }
      score[i * NR + j] = best + Math.max(-2, sm[i * NR + j]); from[i * NR + j] = bj;
    }
    let jEnd = 0; for (let k = 1; k < NR; k++) if (score[(NA - 1) * NR + k] > score[(NA - 1) * NR + jEnd]) jEnd = k;
    const path = new Int32Array(NA); for (let i = NA - 1; i >= 0; i--) { path[i] = jEnd; jEnd = from[i * NR + jEnd]; }
    // to a fraction of a millimetre (the bend's peak by a parabola through its three), evened along the ways
    const at0 = new Float64Array(NA), b0 = new Float64Array(NA);
    for (let i = 0; i < NA; i++) {
      const j = path[i], y0 = sm[i * NR + Math.max(0, j - 1)], y1 = sm[i * NR + j], y2 = sm[i * NR + Math.min(NR - 1, j + 1)], den = y0 - 2 * y1 + y2;
      const off = j > 0 && j < NR - 1 && den < 0 ? Math.max(-0.5, Math.min(0.5, (0.5 * (y0 - y2)) / den)) : 0;
      at0[i] = (R0 + j + off) / 1000; b0[i] = y1;
    }
    const even = (x: Float64Array, rounds: number) => { let y = x; for (let r = 0; r < rounds; r++) { const z = new Float64Array(NA); for (let i = 0; i < NA; i++) { let t = 0, k = 0; for (let q = -2; q <= 2; q++) { const ii = Math.max(0, Math.min(NA - 1, i + q)); const wq = 3 - Math.abs(q); t += wq * y[ii]; k += wq; } z[i] = t / k; } y = z; } return y; };
    const at = even(at0, 2), smooth = (e: number) => e * e * (3 - 2 * e);
    // how much the rings follow it: all where she bends past `strong`, none under `weak`, eased over the range's last 7.5 degrees
    const w0 = new Float64Array(NA);
    for (let i = 0; i < NA; i++) {
      const e = smooth(Math.max(0, Math.min(1, (b0[i] - cr.weak) / (cr.strong - cr.weak))));
      const edge = Math.min(i, NA - 1 - i) * cr.step, taper = smooth(Math.max(0, Math.min(1, edge / 7.5)));
      w0[i] = e * taper;
    }
    const weight = even(w0, 2);
    creaseOut = { ways: Float32Array.from({ length: NA }, (_, i) => cr.from + i * cr.step), at: Float32Array.from(at), weight: Float32Array.from(weight), bend: Float32Array.from(b0) };
    crease = (W: number) => {
      let deg = ((mirror * W * 180) / Math.PI) % 360; if (deg < 0) deg += 360;
      if (deg < cr.from || deg > cr.to) return { c: 0, w: 0 };
      const f = (deg - cr.from) / cr.step, i0 = Math.min(NA - 2, Math.floor(f)), t = f - i0;
      return { c: at[i0] + t * (at[i0 + 1] - at[i0]), w: weight[i0] + t * (weight[i0 + 1] - weight[i0]) };
    };
  }
  return { P, I, n, cfg, d, nrm, lift, L, loopD, loopW, A, along, meanD, cr, mirror, crease, creaseOut, way, c };
}

/**
 * Lays a patch on her skin (her points, triangles and facing, metres), about `middle` (a point of her skin: her navel's
 * floor, a nipple's tip), given where the trunk laid its loop's points.
 */
export function layPatch(patch: OwnPatch, loop: LoopLaid, skin: SkinOf, middle: V3, welded = weldedEdges(skin.pos, skin.index), grid?: PatchGrid): LaidPatch {
  const { P, I, cfg, d, nrm, lift, along, meanD, cr, crease, creaseOut, way } = patchFrame(patch, loop, skin, middle, welded);
  const XY = new Float64Array(patch.points.length * 2);
  const count = patch.points.length, pos = new Float64Array(count * 3), tri = new Int32Array(count), bary = new Float64Array(count * 3);
  const rho = new Float32Array(count), uv = new Float32Array(count * 2), follow = new Float32Array(count), plan = patchPlan(patch.kind), trueTo = cfg.trueTo ?? 0;
  // each ring's distance out along a way the loop is `D` out. Where she has no crease: as the plan has it to its last `mm` ring
  // (`ringDistance`), then the rest evenly on to the loop. Where the rings follow her crease: about it by their offsets, the
  // `mm` rings squeezed or stretched past `trueTo` to `gapIn` inside the first of them, the `out` rings their shares of the way
  // on to the loop. Between, the two mixed by how much they follow it.
  const rOut = cfg.radii ? cfg.radii[cfg.radii.length - 1] : 0, hold = cfg.shares ? cfg.shares[0] - 0.08 : 0;
  let lastMM = -1; plan.forEach((S, k) => { if (S.kind === 'mm') lastMM = k; });
  const vLast = lastMM >= 0 ? plan[lastMM].v : trueTo, rest = plan.length - 1 - lastMM;
  let oMin = Infinity, oMax = -Infinity; for (const S of plan) if (S.kind === 'crease') { oMin = Math.min(oMin, S.v); oMax = Math.max(oMax, S.v); }
  let followNow = 0;
  const ringsAt = (D: number, W: number, Ds = D): Float64Array => {
    const out = new Float64Array(plan.length); followNow = 0;
    if (!cfg.plan) { plan.forEach((S, k) => (out[k] = S.kind === 'share' ? S.v * D : Math.min(S.v, (hold * D * S.v) / rOut))); return out; }
    const base = lastMM >= 0 ? ringDistance(vLast, D, meanD, trueTo) : trueTo;
    let { c, w } = crease(W);
    // never so near the loop that the rings past it are crowded, nor so near the middle that the rings inside are: eased off
    // where less than 6 mm is left either way, none at 2
    if (w > 0 && Number.isFinite(oMin)) {
      const room = Math.min(D - (c + oMax), c + oMin - cr!.gapIn - trueTo);
      w *= Math.max(0, Math.min(1, (room - 0.002) / 0.004));
    }
    followNow = w;
    const inner = Number.isFinite(oMin) ? c + oMin - (cr?.gapIn ?? 0) : c, top = Number.isFinite(oMax) ? c + oMax : c;
    plan.forEach((S, k) => {
      // the loop's distance as a ring past the last `mm` one takes it: the loop's own toward the loop, its corners eased off
      // inward (`soften`)
      const at = (f: number) => f * D + (1 - f) * Ds, fe = (k - lastMM) / (rest + 1);
      const even = k <= lastMM ? ringDistance(S.v, D, meanD, trueTo) : base + fe * (at(fe) - base);
      if (S.kind === 'share') { out[k] = S.v * D; return; }
      let follow = even;
      if (S.kind === 'mm') follow = S.v <= trueTo ? S.v : trueTo + ((S.v - trueTo) * (inner - trueTo)) / Math.max(1e-6, vLast - trueTo);
      else if (S.kind === 'crease') follow = c + S.v;
      else if (S.kind === 'out') follow = top + S.v * (at(S.v) - top);
      out[k] = w * follow + (1 - w) * even;
    });
    return out;
  };
  // each point: at its way out in the chart, the loop's distance and way round on her; out its ring's distance, a join's
  // point half way between its two rings', the core's own
  for (let i = 0; i < count; i++) {
    const dc = patch.dir[i * 2], dr = patch.dir[i * 2 + 1], sp = patch.spec[i], sp2 = patch.spec2[i];
    let X = 0, Y = 0;
    if (dc !== 0 || dr !== 0) {
      const th = Math.atan2(dr, dc), [D, W] = along(th);
      // (`soften`: the loop's distance evened over that many degrees of the chart either way, for the rings inside it)
      let Ds = D;
      if (cfg.soften) { const h = (cfg.soften * Math.PI) / 180; let sum = 0, ws = 0; for (let q = -4; q <= 4; q++) { const wt = 5 - Math.abs(q); sum += wt * along(th + (q * h) / 4)[0]; ws += wt; } Ds = sum / ws; }
      const rs = ringsAt(D, W, Ds);
      const of = (q: number) => (q === -1 ? D : q === -3 ? ringDistanceCore(patch.radius[i], D) : rs[q]);
      const dist = sp2 === -2 ? of(sp) : (of(sp) + of(sp2)) / 2;
      X = dist * Math.cos(W); Y = dist * Math.sin(W); rho[i] = dist / (D || 1); follow[i] = followNow;
    }
    // (the chart's second way, e2, is toward her right: the room's u is toward her left)
    uv[i * 2] = -Y; uv[i * 2 + 1] = X; XY[i * 2] = X; XY[i * 2 + 1] = Y;
    const hit = lift(X, Y)!;
    pos.set(hit.p, i * 3); tri[i] = hit.tri; bary.set(hit.bary, i * 3);
  }
  function ringDistanceCore(r: number, D: number): number { return cfg.plan ? Math.min(r, ringDistance(r, D, meanD, trueTo)) : Math.min(r, (hold * D * r) / rOut); }
  // ITS PLACE IN THE TRUNK'S CHART, WHERE IT LIES IN THE TRUNK'S OWN GRID OVER THE BLOCK: the grid's points carried into the
  // patch's chart on her (how far out along her skin, which way round), each of the patch's points found in the grid's
  // triangles there and its column and ring read off their corners. By its share of the way out instead (`patchChart`), a
  // ring of the trunk was drawn bunched over her breast toward its loop and kinked through her navel's middle (pictured).
  let chart: Float32Array;
  if (!grid) chart = patchChart(patch, rho);
  else {
    const G = grid.col.length, gx = new Float64Array(G), gy = new Float64Array(G);
    for (let g = 0; g < G; g++) {
      const t = grid.tri[g], u = grid.bary[g * 3], v = grid.bary[g * 3 + 1], w = grid.bary[g * 3 + 2], a = I[t * 3], b = I[t * 3 + 1], e = I[t * 3 + 2];
      const x = u * P[a * 3] + v * P[b * 3] + w * P[e * 3], y = u * P[a * 3 + 1] + v * P[b * 3 + 1] + w * P[e * 3 + 1], z = u * P[a * 3 + 2] + v * P[b * 3 + 2] + w * P[e * 3 + 2];
      const D = u * d[a] + v * d[b] + w * d[e], W = way(x, y, z);
      gx[g] = D * Math.cos(W); gy[g] = D * Math.sin(W);
    }
    const tris: number[] = [];
    for (let q = 0; q < grid.quads.length; q += 4) tris.push(grid.quads[q], grid.quads[q + 1], grid.quads[q + 2], grid.quads[q], grid.quads[q + 2], grid.quads[q + 3]);
    chart = new Float32Array(count * 2);
    for (let i = 0; i < count; i++) {
      const X = XY[i * 2], Y = XY[i * 2 + 1];
      let best = 0, worst = -Infinity, bb = [1, 0, 0];
      for (let f = 0; f < tris.length; f += 3) {
        const A = tris[f], B = tris[f + 1], C = tris[f + 2];
        const den = (gy[B] - gy[C]) * (gx[A] - gx[C]) + (gx[C] - gx[B]) * (gy[A] - gy[C]); if (Math.abs(den) < 1e-14) continue;
        const l0 = ((gy[B] - gy[C]) * (X - gx[C]) + (gx[C] - gx[B]) * (Y - gy[C])) / den, l1 = ((gy[C] - gy[A]) * (X - gx[C]) + (gx[A] - gx[C]) * (Y - gy[C])) / den, l2 = 1 - l0 - l1;
        const m = Math.min(l0, l1, l2); if (m > worst) { worst = m; best = f; bb = [l0, l1, l2]; }
        if (m >= 0) break;
      }
      if (worst < 0) { const c0 = Math.max(0, bb[0]), c1 = Math.max(0, bb[1]), c2 = Math.max(0, bb[2]), s = c0 + c1 + c2 || 1; bb = [c0 / s, c1 / s, c2 / s]; }
      const A = tris[best], B = tris[best + 1], C = tris[best + 2];
      chart[i * 2] = bb[0] * grid.col[A] + bb[1] * grid.col[B] + bb[2] * grid.col[C];
      chart[i * 2 + 1] = bb[0] * grid.ring[A] + bb[1] * grid.ring[B] + bb[2] * grid.ring[C];
    }
  }
  return { pos, tri, bary, rho, uv, normal: nrm, crease: creaseOut, follow, chart };
}

/** The middle a patch is laid about (`findMiddles`). */
export function middleOf(patch: OwnPatch, middles: { navel: V3; nippleL: V3; nippleR: V3 }): V3 {
  return middles[patch.kind === 'navel' ? 'navel' : patch.part === OWN_PATCH.nippleL ? 'nippleL' : 'nippleR'];
}

/**
 * The trunk's anchors with each breast's loop held on her breast's outline (`patchOutline`), to lay the trunk again with
 * (`layOnHer`): the rows under her breast then bend with her crease as a bra's band does, less and less toward her waist.
 */
export function outlineAnchors(t: PatchedTemplate, anchors: Float64Array, laid: LoopLaid, skin: SkinOf, middles: { navel: V3; nippleL: V3; nippleR: V3 }, welded = weldedEdges(skin.pos, skin.index)): Float64Array {
  const out = Float64Array.from(anchors), outlined = t.patches.filter((p) => PATCHES[p.kind].outline);
  const loopOf = (patch: OwnPatch): LoopLaid => {
    const L = patch.loop.length, lp = new Float64Array(L * 3), lt = new Int32Array(L), lb = new Float64Array(L * 3);
    for (let j = 0; j < L; j++) { const v = patch.loop[j]; for (let k = 0; k < 3; k++) { lp[j * 3 + k] = laid.pos[v * 3 + k]; lb[j * 3 + k] = laid.bary[v * 3 + k]; } lt[j] = laid.tri[v]; }
    return { pos: lp, tri: lt, bary: lb };
  };
  // one floor for both: the mean of their lowest, so the line under them is one level line
  const lows = outlined.map((p) => patchOutline(p, loopOf(p), skin, middleOf(p, middles), welded)!.lowest);
  const floor = lows.length ? lows.reduce((a, x) => a + x, 0) / lows.length : undefined;
  for (const patch of outlined) {
    const o = patchOutline(patch, loopOf(patch), skin, middleOf(patch, middles), welded, floor)!;
    for (let j = 0; j < patch.loop.length; j++) for (let k = 0; k < 3; k++) out[patch.loop[j] * 3 + k] = o.pos[j * 3 + k];
  }
  return out;
}

/**
 * A BREAST'S LOOP LAID ON HER BREAST'S OWN OUTLINE (Joshua, 2026-12-20, of the trunk's rectangle under her breast, the rings
 * turning from her crease's U back to it: "trying to map out like a bra area or something else would be challenging because
 * the vertices are not evenly spaced much and rounded around the breasts"; of the fix put to him -- the patch ending on her
 * breast's outline, the trunk's rows under it following her crease as a bra's band does: "Yeah, go ahead and fix it"). Along
 * each way round, `PatchOutline.gap` past her crease where the rings follow it, elsewhere the block as the trunk laid it with
 * its corners rounded; the loop's points set on that line, its four corners at the ways they were laid at and the points of
 * each side even along it between them. The trunk is laid again with these held (`layOnHer`), and the patch laid inside.
 * Each loop point's place on her, and its distance and way (the patch's chart); null for a patch with no outline.
 */
export function patchOutline(patch: OwnPatch, loop: LoopLaid, skin: SkinOf, middle: V3, welded = weldedEdges(skin.pos, skin.index), floor?: number): { pos: Float64Array; tri: Int32Array; bary: Float64Array; D: Float64Array; way: Float64Array; lowest: number; floor: number } | null {
  const o = PATCHES[patch.kind].outline;
  if (!o) return null;
  const { L, loopD, loopW, crease, lift, c: c0 } = patchFrame(patch, loop, skin, middle, welded);
  const turn = loopW[L] - loopW[0], K = 720, step = turn / K;
  // the block's distance at each way, its points' ways held in order
  const s = loopW.map((w) => (w - loopW[0]) / turn);
  for (let j = 1; j <= L; j++) s[j] = Math.max(s[j], s[j - 1]);
  const base = new Float64Array(K);
  for (let k = 0, j = 0; k < K; k++) {
    const f = k / K; while (j < L - 1 && s[j + 1] <= f) j++;
    const t = (f - s[j]) / Math.max(1e-9, s[j + 1] - s[j]);
    base[k] = loopD[j] + Math.max(0, Math.min(1, t)) * (loopD[j + 1] - loopD[j]);
  }
  const blur = (a: Float64Array, deg: number) => {
    const sg = Math.abs((deg * Math.PI) / 180 / step), R = Math.ceil(3 * sg), out = new Float64Array(K);
    if (sg < 1e-6) return Float64Array.from(a);
    for (let k = 0; k < K; k++) { let t = 0, ws = 0; for (let q = -R; q <= R; q++) { const g = Math.exp(-(q * q) / (2 * sg * sg)); t += g * a[(((k + q) % K) + K) % K]; ws += g; } out[k] = t / ws; }
    return out;
  };
  // how far out along each way her front's middle comes within `middle` of it (every 2 degrees, and between)
  const side = Math.sign(c0[0]) || 1, mid = new Float64Array(K).fill(Infinity), every = Math.max(1, Math.round(K / 180));
  for (let k = 0; k < K; k += every) {
    const W = loopW[0] + k * step;
    for (let r = 0.03; r <= PATCHES[patch.kind].reach; r += 0.002) { const h = lift(r * Math.cos(W), r * Math.sin(W), true); if (h && side * h.p[0] < o.middle) { mid[k] = r; break; } }
  }
  for (let k = 0; k < K; k++) if (k % every) { const a = k - (k % every), b = (a + every) % K, t = (k % every) / every; mid[k] = Number.isFinite(mid[a]) && Number.isFinite(mid[b]) ? mid[a] + t * (mid[b] - mid[a]) : Math.min(mid[a], mid[b]); }
  const rounded = blur(base, o.round), weight = new Float64Array(K), at = new Float64Array(K), mixed = new Float64Array(K);
  for (let k = 0; k < K; k++) { const { c, w } = crease(loopW[0] + k * step); weight[k] = w; at[k] = c; }
  const wide = blur(weight, o.follow);
  for (let k = 0; k < K; k++) mixed[k] = Math.min(mid[k], wide[k] * (at[k] + o.gap) + (1 - wide[k]) * rounded[k]);
  // (evened after it is kept off her middle, and not kept off it again: the corner where the two meet is rounded)
  const T0 = blur(mixed, o.smooth);
  // A FLAT BOTTOM, LEVEL UNDER BOTH BREASTS (Joshua, 2026-12-20, his line drawn straight under both breasts and the two inner
  // outlines down to it: "can we also have the mesh follow the same general shape and keep everything straight or curved?").
  // Following her crease's U all the way, the loop's bottom rose toward her middle and the trunk's rows under her cleavage
  // stood in a peak between her breasts, a W under them (pictured). Now, under her nipple, wherever going on out along a way
  // takes the line down, it goes on to `floor` (a height: the lowest of the line, both breasts' mean), or to her middle's
  // margin, or out to the line's own furthest at her side, whichever first -- its inner side straight down her cleavage, its
  // bottom level, its outer side straight down -- and its corners are rounded over `corner` degrees.
  // MEASURED 2026-12-20 on her at 0%: its bottom level within 2.6 mm, both breasts' at 1190 mm off the floor; its inner side
  // 20.5 to 21.9 mm off her middle; the trunk's rings 18 to 14 under both breasts level within 2.9, 1.4, 1.3, 1.0 and 1.6 mm
  // (22.3, 14.4, 9.6, 6.4 and 3.6 before).
  const reach = PATCHES[patch.kind].reach;
  const liftAt = (k: number, r: number) => { const Wk = loopW[0] + k * step; return lift(r * Math.cos(Wk), r * Math.sin(Wk)); };
  const hT = new Float64Array(K).fill(NaN), xT = new Float64Array(K).fill(NaN);
  for (let k = 0; k < K; k++) { const h = liftAt(k, T0[k]); if (h) { hT[k] = h.p[1]; xT[k] = side * h.p[0]; } }
  let lowest = Infinity;
  for (let k = 0; k < K; k++) if (hT[k] < lowest) lowest = hT[k];
  // its outer side comes straight down where the line round her breast is `rise` over the floor (further out, the way on round
  // her side reaches the floor only behind her: MEASURED, the line laid 30 mm off her skin there)
  const yFloor = floor ?? lowest, ext = Float64Array.from(T0), kind = new Int8Array(K);
  let xOut = -Infinity;
  for (let k = 0; k < K; k++) if (hT[k] <= yFloor + o.rise && xT[k] > xOut) xOut = xT[k];
  for (let k = 0; k < K; k += every) {
    if (!(hT[k] < c0[1])) continue;
    if (hT[k] <= yFloor) { kind[k] = 1; continue; }
    const h1 = liftAt(k, T0[k] + 0.003); if (!h1 || h1.p[1] >= hT[k]) continue;
    let r = T0[k];
    for (; r <= reach; r += 0.0015) {
      const h = liftAt(k, r); if (!h) break;
      if (h.p[1] <= yFloor) { kind[k] = 1; break; }
      if (side * h.p[0] <= o.middle) { kind[k] = 2; break; }
      if (side * h.p[0] >= xOut) { kind[k] = 3; break; }
    }
    if (r > reach || !kind[k]) { kind[k] = 0; continue; }
    ext[k] = r;
  }
  for (let k = 0; k < K; k++) if (k % every) { const a = k - (k % every), b = (a + every) % K, t = (k % every) / every; ext[k] = ext[a] + t * (ext[b] - ext[a]); kind[k] = t < 0.5 ? kind[a] : kind[b]; }
  const T = blur(ext, o.corner);
  // the run of it laid on the floor, about its lowest: its ends are the block's two bottom corners
  let kLow = 0; for (let k = 0; k < K; k++) if (hT[k] < hT[kLow]) kLow = k;
  let e0 = kLow, e1 = kLow;
  for (let n = 0; n < K / 2 && kind[(e0 - 1 + K) % K] === 1; n++) e0 = (e0 - 1 + K) % K;
  for (let n = 0; n < K / 2 && kind[(e1 + 1) % K] === 1; n++) e1 = (e1 + 1) % K;
  // its length along it, on her (the chart's own r dθ is not: toward her side, where she curves away from the middle, it read
  // the line's last stretch to her armpit short, and a side's points were 15 mm apart there and 26 at its end), and the points
  // of each side even along it between the corners
  const S = new Float64Array(K + 1), onHer = new Float64Array(K * 3);
  for (let k = 0; k < K; k++) { const W = loopW[0] + k * step, h = lift(T[k] * Math.cos(W), T[k] * Math.sin(W)); if (h) onHer.set(h.p, k * 3); }
  for (let k = 0; k < K; k++) { const a = k * 3, b = ((k + 1) % K) * 3; S[k + 1] = S[k] + Math.hypot(onHer[b] - onHer[a], onHer[b + 1] - onHer[a + 1], onHer[b + 2] - onHer[a + 2]); }
  // (round the loop, a turn on: the arc length past a turn is a whole length more)
  const atS = (x: number) => { const n = Math.floor(x / S[K]), y = x - n * S[K]; let k = 0; while (k < K - 1 && S[k + 1] < y) k++; const t = (y - S[k]) / Math.max(1e-12, S[k + 1] - S[k]); return n * K + k + Math.max(0, Math.min(1, t)); };
  const SofF = (f: number) => { const n = Math.floor(f), g = f - n, k = Math.min(K - 1, Math.floor(g * K)), t = g * K - k; return n * S[K] + S[k] + t * (S[k + 1] - S[k]); };
  const b = patch.block, corners = [0, b.width, b.width + b.height, 2 * b.width + b.height, L];
  // the bottom corners at the floor's two ends (the one nearer her middle to the bottom corner nearer it), the top two as laid
  const f = [0, 1, 2, 3].map((c) => s[corners[c]]);
  if (kind[kLow] === 1 && e0 !== e1) {
    const inner0 = side * loop.pos[0] < side * loop.pos[b.width * 3], innerEnd = xT[e0] < xT[e1] ? e0 : e1, outerEnd = innerEnd === e0 ? e1 : e0;
    f[0] = (inner0 ? innerEnd : outerEnd) / K; f[1] = (inner0 ? outerEnd : innerEnd) / K;
    for (let c = 1; c < 4; c++) while (f[c] <= f[c - 1]) f[c] += 1;
  }
  f.push(f[0] + 1);
  const pos = new Float64Array(L * 3), tri = new Int32Array(L), bary = new Float64Array(L * 3), D = new Float64Array(L), W = new Float64Array(L);
  for (let c = 0; c < 4; c++) {
    const j0 = corners[c], j1 = corners[c + 1], S0 = SofF(f[c]), S1 = SofF(f[c + 1]);
    for (let j = j0; j < j1; j++) {
      const at = atS(S0 + ((j - j0) / (j1 - j0)) * (S1 - S0)), k = Math.floor(at) % K, t = at - Math.floor(at);
      D[j] = T[k] + t * (T[(k + 1) % K] - T[k]); W[j] = loopW[0] + (Math.floor(at) % K + t) * step;
      const hit = lift(D[j] * Math.cos(W[j]), D[j] * Math.sin(W[j]));
      if (hit) { pos.set(hit.p, j * 3); tri[j] = hit.tri; bary.set(hit.bary, j * 3); }
      else { for (let k3 = 0; k3 < 3; k3++) pos[j * 3 + k3] = loop.pos[j * 3 + k3]; tri[j] = loop.tri[j]; for (let k3 = 0; k3 < 3; k3++) bary[j * 3 + k3] = loop.bary[j * 3 + k3]; }
    }
  }
  return { pos, tri, bary, D, way: W, lowest, floor: yFloor };
}

/**
 * HER NAVEL IN AND OUT, AS THE ROOM'S NAVEL PIECE HAS IT (`navelPiece.ts` `navelHeight`: its outie and the reference body's
 * bowl as heights over her skin laid clean): `out` and `bowl` each point's two heights (metres), `x` the room's in/out number
 * -- 0 her outie, 0.5 flat, 1 the bowl (her navel as the room draws it at her 0%, and our skin is laid on), below 0 a fuller
 * outie, over 1 a deeper bowl. How far a point moves along the patch's facing from where it was laid: none at 1.
 */
export function navelMove(out: number, bowl: number, x: number): number {
  const s = Number.isFinite(x) ? x : 1;
  const h = s <= 0 ? (1 - s) * out : s <= 0.5 ? (1 - 2 * s) * out : s <= 1 ? (2 * s - 1) * bowl : s * bowl;
  return h - bowl;
}

/**
 * Her navel's floor and her nipples' tips on her skin: about a first guess, her skin's height along its mean facing over the
 * bowl that best fits it 1.5 to 4 cm out (h = a + b r^2), and of her points within 1.5 cm the one deepest under it (her
 * navel) or highest over it (a nipple); twice, the second about the first's find. By how far her skin bridged moves, a point
 * on the hood over her navel's pit was found, a centimetre to her right of its floor (MEASURED 2026-12-20).
 */
export function findMiddles(pos: ArrayLike<number>, normal: ArrayLike<number>): { navel: V3; nippleL: V3; nippleR: V3 } {
  const n = pos.length / 3;
  const most = (guess: V3, sign: 1 | -1): V3 => {
    let c = guess;
    for (let pass = 0; pass < 2; pass++) {
      const near: number[] = [], nm: V3 = [0, 0, 0];
      for (let v = 0; v < n; v++) { const d = Math.hypot(pos[v * 3] - c[0], pos[v * 3 + 1] - c[1], pos[v * 3 + 2] - c[2]); if (d < 0.04) { near.push(v); if (d < 0.03) for (let k = 0; k < 3; k++) nm[k] += normal[v * 3 + k]; } }
      const l = Math.hypot(...nm) || 1; for (let k = 0; k < 3; k++) nm[k] /= l;
      const hr = near.map((v) => { const d = [pos[v * 3] - c[0], pos[v * 3 + 1] - c[1], pos[v * 3 + 2] - c[2]], h = d[0] * nm[0] + d[1] * nm[1] + d[2] * nm[2]; return [Math.hypot(d[0] - h * nm[0], d[1] - h * nm[1], d[2] - h * nm[2]), h]; });
      let sx = 0, sy = 0, sxx = 0, sxy = 0, k = 0;
      for (const [r, h] of hr) if (r > 0.015 && r < 0.04) { const x = r * r; sx += x; sy += h; sxx += x * x; sxy += x * h; k++; }
      const b = (k * sxy - sx * sy) / (k * sxx - sx * sx || 1), a = (sy - b * sx) / (k || 1);
      let best = -1, bd = -Infinity;
      near.forEach((v, i) => { const [r, h] = hr[i]; if (r > 0.015) return; const m = sign * (h - (a + b * r * r)); if (m > bd) { bd = m; best = v; } });
      c = [pos[best * 3], pos[best * 3 + 1], pos[best * 3 + 2]];
    }
    return c;
  };
  // first guesses MEASURED on her at 0% (2026-12-20): her navel's floor 7.7 mm under the front of her belly round it; her
  // areolas' middles by her EVEN skin's colour (nippleShape.ts)
  return { navel: most([0, 1.0075, 0.0624], -1), nippleL: most([0.1034, 1.2811, 0.0684], 1), nippleR: most([-0.1032, 1.2806, 0.0685], 1) };
}

/**
 * A PATCH'S SHAPE UNDER CLOTH: each of its points taken to the bowl her skin makes about the middle, 1.5 to 4 cm out (its
 * height along her skin's mean facing there, h = a + b r^2: what a fabric spans), all of the way within `bridge * 0.55` of the
 * middle and none at `bridge`. Her skin smoothed instead (`fit.ts` `bridgedNear`, 40 rounds) moved her navel's floor 3.5 mm of
 * its 6.8 and her nipple's tip less (MEASURED 2026-12-20): the shape under cloth was hers.
 */
export function underCloth(points: ArrayLike<number>, middle: V3, skin: { pos: ArrayLike<number>; normal: ArrayLike<number> }, bridge: number): Float64Array {
  const P = skin.pos, n = P.length / 3, nm: V3 = [0, 0, 0], near: number[] = [];
  for (let v = 0; v < n; v++) { const d = Math.hypot(P[v * 3] - middle[0], P[v * 3 + 1] - middle[1], P[v * 3 + 2] - middle[2]); if (d < 0.04) { near.push(v); if (d < 0.03) for (let k = 0; k < 3; k++) nm[k] += skin.normal[v * 3 + k]; } }
  const l = Math.hypot(...nm) || 1; for (let k = 0; k < 3; k++) nm[k] /= l;
  const hr = (x: number, y: number, z: number): [number, number] => { const d = [x - middle[0], y - middle[1], z - middle[2]], h = d[0] * nm[0] + d[1] * nm[1] + d[2] * nm[2]; return [Math.hypot(d[0] - h * nm[0], d[1] - h * nm[1], d[2] - h * nm[2]), h]; };
  let sx = 0, sy = 0, sxx = 0, sxy = 0, k = 0;
  for (const v of near) { const [r, h] = hr(P[v * 3], P[v * 3 + 1], P[v * 3 + 2]); if (r > 0.015 && r < 0.04) { const x = r * r; sx += x; sy += h; sxx += x * x; sxy += x * h; k++; } }
  const b = (k * sxy - sx * sy) / (k * sxx - sx * sx || 1), a = (sy - b * sx) / (k || 1);
  const out = Float64Array.from(points), inner = bridge * 0.55;
  for (let i = 0; i < out.length / 3; i++) {
    const [r, h] = hr(out[i * 3], out[i * 3 + 1], out[i * 3 + 2]);
    const t = r <= inner ? 1 : r >= bridge ? 0 : (bridge - r) / (bridge - inner), w = t * t * (3 - 2 * t), m = w * (a + b * r * r - h);
    for (let c = 0; c < 3; c++) out[i * 3 + c] += m * nm[c];
  }
  return out;
}

/**
 * HER OPENING, A PART OF ITS OWN IN THE GUSSET (Joshua, 2026-12-20: "it will affect the clothing especially around the
 * opening"). A block of the gusset's quads over her vulva -- its rows `rows[0]..rows[1]`, all of its columns (the leg loops
 * its sides) -- is taken out, and its inner points with it; inside its loop, rings closer toward the middle, the last of them
 * HER SPLIT: a loop laid along her cleft whose two halves are the edges of her two lips -- apart in the mesh, at one place at
 * rest, touching -- as the room's rebuilt area has it (`vulvaPatch.ts`), so it can open.
 *  - FINER TOWARD HER SPLIT, AS THE ROOM'S AREA IS (2026-12-21, to carry the room's lips onto it: `lips.ts`). Its rings (`rings`)
 *    each `at` a share of the way out along her skin from her split to the loop, `m` times as many points as the loop -- 1, 2, 4,
 *    8: each doubling a band of quads (`joinBand`), every face a quad. With 20 round and 8 rings it drew the room's lips as a pucker
 *    (pictured 2026-12-21: its 160 points under lips 15 mm high).
 *  - ITS POINTS CROWDED AT HER SPLIT'S TIPS AND SPACED OUT ALONG ITS MIDDLE (Joshua, 2026-12-22: "Could the tips be more and fade
 *    to more spacing and still look good?"; of the trial: "will be better in the long run I believe as when it opens, has less
 *    points to cross into itself"; `splitWay`, `tips`): its rings in from the doubling to 4 its split 80 points, 0.7 mm apart at
 *    each tip and 2.2 mm through its middle, where her lips run long and smooth. MEASURED 2026-12-22 on her at 0%: 1,230 points
 *    (2,150 with 160 even along her split, 0.8 mm apart); folds near it 79 with her lips (101); her lips' height against the
 *    room's at our points p50 0.9 mm, p90 2.8 (0.8 and 2.3); 80 even along it (1.6 mm) no better to the eye than 160. Pictured
 *    with her legs apart from in front low, below and her three-quarter, and laid flat: the rings round each tip a tight web, no
 *    band where they double through her lips' middle; to the eye as good as 160.
 *  - Each point is a place round its rings (`around`, 0..1, the loop's point j at j / L) and a share of the way out (`share`):
 *    its way round the split (`nu`, in confocal elliptic co-ordinates about the split's ends) the loop's at its place round in
 *    the outer rings, and from `evenFrom` inward eased to even steps along her split (`evenTo` on all of it), so her split's
 *    two sides lie point for point at one place, its two tips points of their own; its distance out its share of the loop's
 *    there, along her skin.
 */
export const OWN_OPENING_PART = 10;
export const OPENING = Object.freeze({
  /** the gusset's rows the block runs between (its front band is row 0, its back band row `bridgeRows`); GAME TUNING on her at 0%:
   *  her cleft runs from under row 2 to under row 4.3 (MEASURED 2026-12-20, the gusset's middle column). TO ROW 6 SINCE 2026-12-23
   *  (Joshua: "fix the issue with the opening and crumping up"): to row 5 its loop was 12 mm behind her split's back tip at her
   *  middle, where her lips run on 18 mm past it (the room's own, MEASURED), and every ring was pressed into those 12 mm -- her
   *  lips' ends fell off them in a crumple; to row 6, 38 mm (MEASURED) */
  rows: Object.freeze([1, 6] as const),
  /** its rings, outermost first: each `at` its share of the way out from the split (0) to the loop (1) along her skin, `m` its
   *  points as many times the loop's (each step up a doubling); the last is the split. GAME TUNING: about a millimetre apart
   *  within the room's lips' rounded edge (`vulvaMesh.ts` VULVA_OPEN: its crest 6 mm out) at her split's sides */
  rings: Object.freeze([
    { at: 0.9, m: 1 }, { at: 0.78, m: 2 }, { at: 0.66, m: 2 }, { at: 0.56, m: 4 }, { at: 0.47, m: 4 }, { at: 0.39, m: 4 },
    { at: 0.32, m: 4 }, { at: 0.26, m: 4 }, { at: 0.21, m: 4 }, { at: 0.165, m: 4 }, { at: 0.125, m: 4 }, { at: 0.09, m: 4 },
    { at: 0.06, m: 4 }, { at: 0.035, m: 4 }, { at: 0.015, m: 4 }, { at: 0, m: 4 },
  ].map((r) => Object.freeze(r))),
  /** its points' ways round: the loop's out from `evenFrom`, even along her split in from `evenTo` (shares of the way out) */
  evenFrom: 1, evenTo: 0.9,
  /** how far her split's points are drawn toward its two tips (`splitWay`): 0 even along it, 1 even in their way round its ends
   *  (as cos: none apart at a tip); between, the two mixed by their place along it. GAME TUNING: 0.6, with 80 points, 0.7 mm apart
   *  at each tip and 2.2 mm through its middle (MEASURED 2026-12-22) */
  tips: 0.6,
  /** her shape (not the bridged skin the gusset is laid on) from this share of the way out inward, eased in from `easeFrom` */
  easeFrom: 0.9, easeTo: 0.55,
  /** BEHIND HER SPLIT'S BACK TIP, ITS RINGS AT THEIR DISTANCES OUT AS AT HER SPLIT'S SIDES (`openingLayout`), so her lips' ends fall
   *  off over rings as fine as their sides do; past them, stretched out to the loop by `backPow` of their share. MEASURED 2026-12-23
   *  (her 0%, legs apart): each ring its share of the way to the loop there, her lips' ends lay on its outer rings, 4 to 6 mm apart,
   *  a crisp crescent where they stopped; at its side distances alone (to 0.9 of her split's side reach), its outer band 17 mm
   *  long and a sharp V where it met the loop; stretched by the square, by the cube, a soft rounded edge (the two to the eye the
   *  same). GAME TUNING */
  back: 1, backPow: 2,
});

/** her chart about her split (`splitChart`): her points within `seed` of her cleft's line seed the distances along her skin at
 *  their own distance to it; a point's place along it is looked for among `segs` segments either side of the one its distance
 *  came from; `reach` the most it reaches along her skin. GAME TUNING */
export const OPENING_CHART = Object.freeze({ seed: 0.005, segs: 3, reach: 0.08 });
/** her split's points: as many times the loop's as its last ring */
const splitM = () => OPENING.rings[OPENING.rings.length - 1].m;

/**
 * Her split's way round (`nu`) at u, 0..1 round it from its front tip (its back tip at a half): its place along it from its front
 * tip, p 0..1, even in u -- or, by `tips`, mixed with (1 - cos 2 pi u) / 2, which crowds its points toward its two tips and
 * spaces them out along its middle; its other side mirrored, so its two sides lie point for point at one place.
 */
export function splitWay(u: number, tips: number = OPENING.tips): number {
  const h = u <= 0.5 ? u : 1 - u, p = (1 - tips) * 2 * h + (tips * (1 - Math.cos(2 * Math.PI * h))) / 2, nu = Math.acos(Math.max(-1, Math.min(1, 1 - 2 * p)));
  return u <= 0.5 ? nu : 2 * Math.PI - nu;
}

export interface OwnOpening {
  readonly part: number;
  readonly kind: 'opening';
  /** the block's loop, the gusset's own points, in the gusset's winding (along its first row, up its side, ...) */
  readonly loop: Uint32Array;
  /** each loop point's place in the gusset's chart (column, row) */
  readonly loopChart: Float32Array;
  /** the rings, outermost first; the last is her split */
  readonly rings: readonly Uint32Array[];
  /** the rings' points and the bands' between them: each one's place round (`around`, 0..1) and share of the way out (`share`) */
  readonly points: Uint32Array;
  readonly around: Float32Array;
  readonly share: Float32Array;
  /** its own quads (the template's of its part), four corners each */
  readonly quads?: Uint32Array;
}

/** The template with her opening set into its gusset; its points renumbered, the block's inner points left out (`from`). */
export function insertOpening(t: PatchedTemplate, rows: readonly [number, number] = OPENING.rows): PatchedTemplate & { readonly opening: OwnOpening; readonly from: Int32Array; readonly gusset: Float32Array } {
  const W = t.plan.bridgeWidth, M = t.plan.bridgeRows, [m0, m1] = rows;
  if (m0 < 1 || m1 > M - 1 || m1 - m0 < 2) throw new Error('insertOpening: rows inside the gusset, two apart at least');
  const G: number[][] = Array.from({ length: M + 1 }, () => new Array(W + 1).fill(-1));
  for (let v = 0; v < t.count; v++) if (t.part[v] === OWN_PART.crotch) G[t.ring[v]][t.col[v]] = v;
  for (let i = 0; i <= W; i++) { G[0][i] = t.loops.front[i]; G[M][i] = t.loops.back[i]; }
  // the loop, in the gusset quads' winding: along row m0 from column W to 0, up column 0 to row m1, along row m1 back to W,
  // down column W to row m0
  const loopIM: [number, number][] = [];
  for (let i = W; i > 0; i--) loopIM.push([i, m0]);
  for (let m = m0; m < m1; m++) loopIM.push([0, m]);
  for (let i = 0; i < W; i++) loopIM.push([i, m1]);
  for (let m = m1; m > m0; m--) loopIM.push([W, m]);
  const loop = loopIM.map(([i, m]) => G[m][i]), L = loop.length;
  if (loop.some((v) => v < 0)) throw new Error('insertOpening: the gusset is not whole');
  if (L % 2) throw new Error('insertOpening: a loop of an even count (its doublings)');
  const inner = new Set<number>();
  for (let m = m0 + 1; m < m1; m++) for (let i = 1; i < W; i++) inner.add(G[m][i]);
  const inBlock = new Set<number>([...loop, ...inner]);
  let quads: number[] = [], quadPart: number[] = [];
  let flipped = false, found = false;
  for (let q = 0; q < t.quads.length / 4; q++) {
    const four = Array.from(t.quads.subarray(q * 4, q * 4 + 4));
    if (four.every((v) => inBlock.has(v))) { if (!found) { flipped = t.ring[four[1]] !== t.ring[four[0]]; found = true; } continue; }
    quads.push(...four); quadPart.push(t.quadPart[q]);
  }
  const part = Array.from(t.part), ring = Array.from(t.ring), col = Array.from(t.col), chart = Array.from(t.chart);
  const R = OPENING.rings, rings: number[][] = [], pts: number[] = [], around: number[] = [], share: number[] = [];
  const add = (r: number, c: number, s: number, f: number) => { const v = part.length; part.push(OWN_OPENING_PART); ring.push(r); col.push(c); chart.push(NaN, NaN); pts.push(v); around.push(s); share.push(f); return v; };
  const opQuads: number[] = [];
  const put = (q: number[]) => { const o = flipped ? [q[0], q[3], q[2], q[1]] : q; quads.push(...o); quadPart.push(OWN_OPENING_PART); opQuads.push(...o); };
  let prev = loop, prevAt = 1;
  for (let k = 0; k < R.length; k++) {
    const N = L * R[k].m, now: number[] = [];
    for (let i = 0; i < N; i++) now.push(add(k + 1, i, i / N, R[k].at));
    if (N === prev.length) for (let j = 0; j < N; j++) put([prev[j], prev[(j + 1) % N], now[(j + 1) % N], now[j]]);
    else if (N === 2 * prev.length) {
      // a doubling: three points between each two of the coarser's edges (`joinBand`), half way out between the two rings
      const mid: number[] = [];
      for (let p = 0; p < prev.length / 2; p++) for (let q = 1; q <= 3; q++) mid.push(add(k + 1, N + mid.length, (4 * p + q) / N, (prevAt + R[k].at) / 2));
      for (const q of joinBand(prev, now, mid, false)) put(q);
    } else throw new Error('insertOpening: a ring as many points as the one outside it, or twice');
    rings.push(now); prev = now; prevAt = R[k].at;
  }
  // renumbered without the block's inner points
  const n = part.length, to = new Int32Array(n).fill(-1), from: number[] = [];
  for (let v = 0; v < n; v++) if (!inner.has(v)) { to[v] = from.length; from.push(v < t.count ? (t as { from?: Int32Array }).from?.[v] ?? v : -1); }
  const re = (a: ArrayLike<number>) => Uint32Array.from(Array.from(a, (v) => to[v]));
  const keep = <T>(a: T[]) => a.filter((_, v) => to[v] >= 0);
  const chartKept: number[] = []; for (let v = 0; v < n; v++) if (to[v] >= 0) chartKept.push(chart[v * 2], chart[v * 2 + 1]);
  quads = quads.map((v) => to[v]);
  const L0 = t.loops;
  return {
    ...t, refined: undefined, count: from.length, part: Uint8Array.from(keep(part)), ring: Int16Array.from(keep(ring)), col: Int16Array.from(keep(col)),
    quads: Uint32Array.from(quads), quadPart: Uint8Array.from(quadPart), chart: Float32Array.from(chartKept),
    loops: {
      neck: re(L0.neck), armL: re(L0.armL), armR: re(L0.armR), legL: re(L0.legL), legR: re(L0.legR),
      armEndL: re(L0.armEndL), armEndR: re(L0.armEndR), legEndL: re(L0.legEndL), legEndR: re(L0.legEndR), footEndL: re(L0.footEndL ?? L0.legEndL), footEndR: re(L0.footEndR ?? L0.legEndR), front: re(L0.front), back: re(L0.back),
    },
    patches: t.patches.map((p) => ({ ...p, loop: re(p.loop), rings: p.rings.map(re), joins: p.joins.map(re), core: re(p.core), points: re(p.points) })),
    // the islands of rings at her limbs' creases (`bands.ts`), if set in first
    ...((t as { bands?: readonly { block: ArrayLike<number>; points: ArrayLike<number> }[] }).bands ? { bands: (t as unknown as { bands: readonly { block: ArrayLike<number>; points: ArrayLike<number> }[] }).bands.map((b) => ({ ...b, block: re(b.block), points: re(b.points) })) } : {}),
    opening: {
      part: OWN_OPENING_PART, kind: 'opening', loop: re(loop), loopChart: Float32Array.from(loopIM.flat()), rings: rings.map(re), points: re(pts),
      around: Float32Array.from(around), share: Float32Array.from(share), quads: re(opQuads),
    },
    from: Int32Array.from(from),
    /** each point's place in the gusset's chart (column, row) where it is the opening's: `layOpening` fills it */
    gusset: new Float32Array(from.length * 2).fill(NaN),
  };
}

/** Elliptic co-ordinates about the segment from (0, y0) to (0, y1): mu (0 on it) and nu (0 at its first end, pi at its other;
 *  its sign the side of x), and back. */
export function elliptic(x: number, y: number, y0: number, y1: number): { mu: number; nu: number } {
  const a = (y1 - y0) / 2, ym = (y0 + y1) / 2, r1 = Math.hypot(x, y - y0), r2 = Math.hypot(x, y - y1);
  const ch = Math.max(1, (r1 + r2) / (2 * a)), c = Math.max(-1, Math.min(1, (r2 - r1) / (2 * a)));
  void ym;
  const nu = Math.acos(c) * (x < 0 ? -1 : 1);
  return { mu: Math.acosh(ch), nu };
}
export function fromElliptic(mu: number, nu: number, y0: number, y1: number): [number, number] {
  const a = (y1 - y0) / 2, ym = (y0 + y1) / 2;
  // nu 0 at (0, y0): y = ym - a cosh(mu) cos(nu)
  return [a * Math.sinh(mu) * Math.sin(Math.abs(nu)) * Math.sign(nu || 1), ym - a * Math.cosh(mu) * Math.cos(nu)];
}

const ss = (a: number, b: number, x: number) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
/** A point's distance from the segment (0, 0)..(0, len) (a chart's metres). */
function fromSegment(x: number, y: number, len: number): number { return y < 0 ? Math.hypot(x, y) : y > len ? Math.hypot(x, y - len) : Math.abs(x); }

/**
 * HER OPENING'S POINTS IN A CHART OF IT (`layOpening`): each point at its place round (`s`, 0..1) and its share of the way out
 * (`f`) -- its way round, `nu`, the loop's at s (unwrapped, on a straight line between the loop's points) out from
 * `OPENING.evenFrom`, and in from `evenTo` at even steps along the split (its two tips at `front` and half a turn on, snapped to
 * the split's own points), eased between; its distance from the split f of the loop's at s, along the chart (mu found for it).
 * The segment from 0 to `len` along y. `front`: the front tip's place round, if given (another chart's, so the two agree).
 */
export function openingWays(loop: readonly { mu: number; nu: number }[], len: number, front?: number, columns?: { path: Float64Array[]; length: Float64Array }) {
  const L = loop.length, theta = new Float64Array(L + 1), dist = new Float64Array(L + 1), mus = new Float64Array(L + 1);
  theta[0] = loop[0].nu;
  for (let j = 1; j <= L; j++) { let d = loop[j % L].nu - loop[j - 1].nu; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI; theta[j] = theta[j - 1] + d; }
  const dir = Math.sign(theta[L] - theta[0]) || 1;
  for (let j = 0; j <= L; j++) { const [x, y] = fromElliptic(loop[j % L].mu, loop[j % L].nu, 0, len); dist[j] = fromSegment(x, y, len); mus[j] = loop[j % L].mu; }
  const lerp = (arr: Float64Array, s: number) => { const u = (((s % 1) + 1) % 1) * L, j = Math.min(L - 1, Math.floor(u)), t = u - j; return arr[j] + t * (arr[j + 1] - arr[j]); };
  const thetaLoop = (s: number) => lerp(theta, s) + (s >= 1 ? theta[L] - theta[0] : 0);
  // the front tip: where the loop's way round crosses a whole turn (nu 0)
  let sf = front ?? 0;
  if (front === undefined) {
    for (let j = 0; j < L; j++) {
      const a = theta[j] / (2 * Math.PI), b = theta[j + 1] / (2 * Math.PI), k = Math.floor(Math.max(a, b));
      if ((a - k) * (b - k) <= 0 && a !== b) { sf = (j + (k - a) / (b - a)) / L; break; }
    }
    // (snapped to a split's points: as many times the loop's as its last ring)
    sf = Math.round(sf * splitM() * L) / (splitM() * L);
  }
  const evenFixed = (s: number) => dir * splitWay((((s - sf) % 1) + 1) % 1);
  const muFor = (nu: number, d: number) => {
    if (d <= 0) return 0;
    let lo = 0, hi = 0.5; while (fromSegment(...fromElliptic(hi, nu, 0, len), len) < d && hi < 20) hi *= 2;
    for (let k = 0; k < 50; k++) { const m = (lo + hi) / 2; if (fromSegment(...fromElliptic(m, nu, 0, len), len) < d) lo = m; else hi = m; }
    return (lo + hi) / 2;
  };
  // (each loop point's way out, at a share of its distance: on its own line of `nu`)
  // (on its column, `columns`: f of its length up from the split; else on its own way out, `nu`)
  const slot = (j: number, f: number): [number, number] => {
    const jj = ((j % L) + L) % L;
    if (columns) return alongPath(columns.path[jj], f * columns.length[jj]);
    const e = loop[jj]; return fromElliptic(muFor(e.nu, f * dist[jj]), e.nu, 0, len);
  };
  return {
    front: sf,
    /**
     * The chart point at s, f: between two of the loop's points ON THE STRAIGHT LINE BETWEEN THEIR OWN POINTS at that share out
     * (between them, its way round and its distance taken half way, the outer rings crossed the loop's lines of `nu` where the
     * loop turns, and lay over one another in the chart -- 139 of the 2,060 quads folded, MEASURED 2026-12-21), eased in from
     * `OPENING.evenFrom` to its even place along the split (its way round even along it, its distance f of the loop's there).
     */
    at(s: number, f: number): [number, number] {
      const u = (((s % 1) + 1) % 1) * L, j = Math.floor(u), t = u - j, A = slot(j, f), B = slot(j + 1, f);
      const chord: [number, number] = [A[0] + t * (B[0] - A[0]), A[1] + t * (B[1] - A[1])], b = ss(OPENING.evenFrom, OPENING.evenTo, f);
      if (b <= 0) return chord;
      const tl = thetaLoop(s); let te = evenFixed(s); te += 2 * Math.PI * Math.round((tl - te) / (2 * Math.PI));
      const even = fromElliptic(muFor(te, f * lerp(dist, s)), te, 0, len);
      return [chord[0] + b * (even[0] - chord[0]), chord[1] + b * (even[1] - chord[1])];
    },
  };
}

/**
 * HER OPENING'S COLUMNS, FROM ITS LOOP DOWN TO HER SPLIT, AS LINES THAT NEVER CROSS (`layOpening`): in a chart of her skin about
 * her split (the segment (0, 0)..(0, `len`) along y), the function that is 1 on the loop (`loop`: its points, a closed polygon
 * round the split) and 0 on the split, and in between the mean of its neighbours (Laplace's, on a grid `cell` metres a square,
 * by successive over-relaxation), and from each loop point a line down its slope to the split. Laid along each one's own way
 * out of the split's ends' elliptic co-ordinates, the gusset's front corners' lines ran ALONG its sides, nearly toward her
 * split's front tip, and the rings between them lay over one another in the chart: 138 of 2,060 quads folded (MEASURED
 * 2026-12-21); down the slope of one smooth function no two lines meet. Each column's points from the split up, and its
 * length.
 */
export function openingColumns(loop: readonly (readonly [number, number])[], len: number, cell = 0.0004): { path: Float64Array[]; length: Float64Array; value: (x: number, y: number) => number } {
  const L = loop.length;
  let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
  for (const [x, y] of loop) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
  x0 = Math.min(x0, -cell) - 3 * cell; x1 = Math.max(x1, cell) + 3 * cell; y0 = Math.min(y0, 0) - 3 * cell; y1 = Math.max(y1, len) + 3 * cell;
  const W = Math.ceil((x1 - x0) / cell) + 1, H = Math.ceil((y1 - y0) / cell) + 1;
  const inside = (x: number, y: number) => { let c = false; for (let i = 0, j = L - 1; i < L; j = i++) { const [xi, yi] = loop[i], [xj, yj] = loop[j]; if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) c = !c; } return c; };
  // (fixed: 1 outside the loop, 0 on the split; free: the rest)
  const u = new Float64Array(W * H).fill(1), free = new Uint8Array(W * H);
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
    const x = x0 + i * cell, y = y0 + j * cell, k = j * W + i;
    if (Math.abs(x) <= cell * 0.75 && y >= -cell * 0.25 && y <= len + cell * 0.25) { u[k] = 0; continue; }
    if (inside(x, y)) { free[k] = 1; u[k] = 0.5; }
  }
  // (successive over-relaxation, coarse grids first would be quicker; this is a few hundred thousand cells at most)
  const omega = 1.9;
  for (let sweep = 0; sweep < 4000; sweep++) {
    let most = 0;
    for (let j = 1; j < H - 1; j++) for (let i = 1; i < W - 1; i++) {
      const k = j * W + i; if (!free[k]) continue;
      const next = (u[k - 1] + u[k + 1] + u[k - W] + u[k + W]) / 4, d = next - u[k];
      u[k] += omega * d; if (Math.abs(d) > most) most = Math.abs(d);
    }
    if (most < 1e-7) break;
  }
  const value = (x: number, y: number) => {
    const fi = Math.max(0, Math.min(W - 1.001, (x - x0) / cell)), fj = Math.max(0, Math.min(H - 1.001, (y - y0) / cell));
    const i = Math.floor(fi), j = Math.floor(fj), a = fi - i, b = fj - j, k = j * W + i;
    return (1 - a) * (1 - b) * u[k] + a * (1 - b) * u[k + 1] + (1 - a) * b * u[k + W] + a * b * u[k + W + 1];
  };
  const path: Float64Array[] = [], length = new Float64Array(L), step = cell / 2, e = cell / 2;
  for (let n = 0; n < L; n++) {
    let [x, y] = loop[n];
    const pts: number[] = [x, y];
    for (let k = 0; k < 20000; k++) {
      // on the split (or within a step of it): ended there
      const onSeg = y >= 0 && y <= len ? Math.abs(x) : Math.hypot(x, y < 0 ? y : y - len);
      if (onSeg <= step) { const py = Math.max(0, Math.min(len, y)); pts.push(0, py); break; }
      let gx = (value(x + e, y) - value(x - e, y)) / (2 * e), gy = (value(x, y + e) - value(x, y - e)) / (2 * e);
      const g = Math.hypot(gx, gy);
      if (g < 1e-9) { gx = -x; gy = (Math.max(0, Math.min(len, y)) - y); const l = Math.hypot(gx, gy) || 1; gx /= -l; gy /= -l; } else { gx /= g; gy /= g; }
      x -= gx * step; y -= gy * step; pts.push(x, y);
    }
    // from the split up
    const up = new Float64Array(pts.length);
    for (let k = 0; k < pts.length / 2; k++) { up[k * 2] = pts[pts.length - 2 - k * 2]; up[k * 2 + 1] = pts[pts.length - 1 - k * 2]; }
    let total = 0; for (let k = 1; k < up.length / 2; k++) total += Math.hypot(up[k * 2] - up[k * 2 - 2], up[k * 2 + 1] - up[k * 2 - 1]);
    path.push(up); length[n] = total;
  }
  return { path, length, value };
}

/** A point `d` along a path (x, y pairs) from its start; past its end, its end. */
function alongPath(path: Float64Array, d: number): [number, number] {
  let acc = 0;
  for (let k = 1; k < path.length / 2; k++) {
    const l = Math.hypot(path[k * 2] - path[k * 2 - 2], path[k * 2 + 1] - path[k * 2 - 1]);
    if (acc + l >= d) { const t = l > 0 ? (d - acc) / l : 0; return [path[k * 2 - 2] + t * (path[k * 2] - path[k * 2 - 2]), path[k * 2 - 1] + t * (path[k * 2 + 1] - path[k * 2 - 1])]; }
    acc += l;
  }
  return [path[path.length - 2], path[path.length - 1]];
}

/**
 * HER OPENING'S POINTS IN THE CHART OF HER SKIN ABOUT HER SPLIT (`layOpening`), ITS RINGS LEVEL LINES OF ONE SMOOTH FUNCTION
 * (`openingColumns`: 1 on its loop, 0 on her split). Each ring is the level line where that function is a ring's value, the
 * value whose level line lies `f` of the way out from her split to the loop across the middle of her split's sides (so the
 * plan's spacing holds there, a millimetre and less beside her split); a point of it at its place round (`s`) between two of the
 * loop's columns, on the straight line between where they cross it, eased in from `OPENING.evenFrom` to the place on that
 * level line at even steps along her split (on its line of `nu` about the split's ends: its way round even along the split, its
 * two tips at `front` and half a turn on). Laid instead by a share of each column's own length, its rings crossed its columns
 * where their lengths change -- the gusset's front corners' columns are three times its sides' -- and lay over one another:
 * 140 of 2,060 quads folded in the chart (MEASURED 2026-12-21). The segment from (0, 0) to (0, `len`).
 */
export function openingLayout(loop: readonly { mu: number; nu: number }[], loopXY: readonly (readonly [number, number])[], len: number) {
  const L = loop.length, cols = openingColumns(loopXY, len), theta = new Float64Array(L + 1);
  theta[0] = loop[0].nu;
  for (let j = 1; j <= L; j++) { let d = loop[j % L].nu - loop[j - 1].nu; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI; theta[j] = theta[j - 1] + d; }
  const dir = Math.sign(theta[L] - theta[0]) || 1;
  // the front tip: where the loop's way round crosses a whole turn (nu 0), snapped to a split's points (as many times the loop's as its last ring)
  let sf = 0;
  for (let j = 0; j < L; j++) {
    const a = theta[j] / (2 * Math.PI), b = theta[j + 1] / (2 * Math.PI), k = Math.floor(Math.max(a, b));
    if ((a - k) * (b - k) <= 0 && a !== b) { sf = (j + (k - a) / (b - a)) / L; break; }
  }
  sf = Math.round(sf * splitM() * L) / (splitM() * L);
  const evenWay = (s: number) => dir * splitWay((((s - sf) % 1) + 1) % 1);
  // each column's function along it (from the split up), and the point where it is `U`
  const colU = cols.path.map((p) => { const out = new Float64Array(p.length / 2); for (let k = 0; k < out.length; k++) out[k] = cols.value(p[k * 2], p[k * 2 + 1]); out[0] = 0; return out; });
  const onColumn = (j: number, U: number): [number, number] => {
    const p = cols.path[j], u = colU[j], n = u.length;
    for (let k = 1; k < n; k++) if (u[k] >= U) { const t = u[k] > u[k - 1] ? (U - u[k - 1]) / (u[k] - u[k - 1]) : 1; return [p[k * 2 - 2] + t * (p[k * 2] - p[k * 2 - 2]), p[k * 2 - 1] + t * (p[k * 2 + 1] - p[k * 2 - 1])]; }
    return [p[n * 2 - 2], p[n * 2 - 1]];
  };
  // on a line of `nu`: the point where the function is `U` (it rises out along it from the split to the loop)
  const onWay = (nu: number, U: number): [number, number] => {
    let hi = 0.05; while (cols.value(...fromElliptic(hi, nu, 0, len)) < U && hi < 20) hi *= 2;
    let lo = 0; for (let k = 0; k < 40; k++) { const m = (lo + hi) / 2; if (cols.value(...fromElliptic(m, nu, 0, len)) < U) lo = m; else hi = m; }
    return fromElliptic((lo + hi) / 2, nu, 0, len);
  };
  // a share out's level: across the middle of her split's sides (nu a quarter turn each way), f of the way to the loop
  const levels = new Map<number, number>();
  const levelOf = (f: number) => {
    if (f <= 0) return 0;
    let U = levels.get(f);
    if (U === undefined) {
      let sum = 0;
      for (const nu of [Math.PI / 2, -Math.PI / 2]) {
        const D = fromSegment(...onWay(nu, 0.999), len), [x, y] = fromElliptic(0, nu, 0, len);
        // (straight out from the split's middle, square to it: x grows, y stays)
        const side = Math.sign(fromElliptic(1, nu, 0, len)[0]);
        sum += cols.value(x + side * f * D, y);
      }
      U = sum / 2; levels.set(f, U);
    }
    return U;
  };
  // the point on a line of `nu` at distance r from the split (fromSegment rises out along it)
  const atDistance = (nu: number, r: number): [number, number] => {
    if (r <= 0) return fromElliptic(0, nu, 0, len);
    let hi = 0.05; while (fromSegment(...fromElliptic(hi, nu, 0, len), len) < r && hi < 20) hi *= 2;
    let lo = 0; for (let k = 0; k < 40; k++) { const m = (lo + hi) / 2; if (fromSegment(...fromElliptic(m, nu, 0, len), len) < r) lo = m; else hi = m; }
    return fromElliptic((lo + hi) / 2, nu, 0, len);
  };
  const sideReach = (() => { let D = 0; for (const nu of [Math.PI / 2, -Math.PI / 2]) D += fromSegment(...onWay(nu, 0.999), len) / 2; return D; })();
  const reachAt = new Map<number, number>();
  const loopReach = (nu: number) => { let R = reachAt.get(nu); if (R === undefined) { R = fromSegment(...onWay(nu, 0.999), len); reachAt.set(nu, R); } return R; };
  return {
    front: sf,
    at(s: number, f: number): [number, number] {
      const U = levelOf(f);
      if (U <= 0) { const nu = evenWay(s); return fromElliptic(0, nu, 0, len); }
      const u = (((s % 1) + 1) % 1) * L, j = Math.floor(u) % L, t = u - Math.floor(u), A = onColumn(j, U), B = onColumn((j + 1) % L, U);
      const chord: [number, number] = [A[0] + t * (B[0] - A[0]), A[1] + t * (B[1] - A[1])], b = ss(OPENING.evenFrom, OPENING.evenTo, f);
      if (b <= 0) return chord;
      const nu = evenWay(s);
      let E = onWay(nu, U);
      {
        // behind her split's back tip (`OPENING.back`): at its distance out as the rings stand at her split's sides, stretched to
        // the loop there by the square of its share, or its share of the way to the loop if that is nearer -- eased in round the
        // tip by its way round (all of it from 0.7 of the way from her split's side to straight back)
        const back = -Math.cos(nu), w = OPENING.back * ss(0, 0.7, back);
        if (w > 0) {
          const r0 = fromSegment(...E, len), R = loopReach(nu);
          const r1 = R > sideReach ? f * sideReach + (R - sideReach) * Math.pow(f, OPENING.backPow) : f * R;
          E = atDistance(nu, r0 + w * (r1 - r0));
        }
      }
      return [chord[0] + b * (E[0] - chord[0]), chord[1] + b * (E[1] - chord[1])];
    },
  };
}

/**
 * Where her cleft's two ends lie along the gusset's middle column as the trunk laid it (the plain template, before patches:
 * its row, with the share of the way to the next): the split's ends in the gusset's chart.
 */
export function cleftRows(plain: OwnTemplate, pos: ArrayLike<number>, cleft: readonly V3[]): [number, number] {
  const W = plain.plan.bridgeWidth, M = plain.plan.bridgeRows;
  const midCol: number[] = [plain.loops.front[W / 2]];
  for (let m = 1; m < M; m++) midCol.push(plain.part.findIndex((p, v) => p === OWN_PART.crotch && plain.ring[v] === m && plain.col[v] === W / 2));
  midCol.push(plain.loops.back[W / 2]);
  const rowOf = (q: readonly number[]) => {
    let best = 0, bd = Infinity;
    for (let m = 0; m < M; m++) {
      const a = midCol[m] * 3, b = midCol[m + 1] * 3, e = [0, 1, 2].map((k) => pos[b + k] - pos[a + k]);
      const f = Math.max(0, Math.min(1, ((q[0] - pos[a]) * e[0] + (q[1] - pos[a + 1]) * e[1] + (q[2] - pos[a + 2]) * e[2]) / (e[0] ** 2 + e[1] ** 2 + e[2] ** 2)));
      const d = Math.hypot(pos[a] + f * e[0] - q[0], pos[a + 1] + f * e[1] - q[1], pos[a + 2] + f * e[2] - q[2]);
      if (d < bd) { bd = d; best = m + f; }
    }
    return best;
  };
  return [rowOf(cleft[0]), rowOf(cleft[cleft.length - 1])];
}

/**
 * HER CLEFT, AS A LINE ON HER SKIN: of the room's own numbers (`birthArea.ts` `BIRTH_AREA`: the middle the cleft runs round,
 * `centreUp` over and `centreForward` ahead of her crotch's lowest point; the cleft from `front` to `back` degrees round it, 0
 * straight down), rays in her middle plane out to her skin, `samples` of them evenly along it, from her front back (as the
 * gusset's rows run).
 */
export function herCleft(pos: ArrayLike<number>, index: ArrayLike<number>, samples = 33): V3[] {
  const n = pos.length / 3;
  let low = -1;
  for (let v = 0; v < n; v++) { const x = pos[v * 3], y = pos[v * 3 + 1], z = pos[v * 3 + 2]; if (Math.abs(x) > 0.005 || z > 0 || z < -0.1 || y < 0.7 || y > 0.95) continue; if (low < 0 || y < pos[low * 3 + 1]) low = v; }
  const c: V3 = [0, pos[low * 3 + 1] + BIRTH_AREA.centreUp, pos[low * 3 + 2] + BIRTH_AREA.centreForward];
  // her triangles within 9 cm of it
  const near: number[] = [];
  for (let t = 0; t < index.length / 3; t++) { const a = index[t * 3] * 3; if (Math.hypot(pos[a] - c[0], pos[a + 1] - c[1], pos[a + 2] - c[2]) < 0.09) near.push(t); }
  const hit = (d: V3): V3 | null => {
    let best = Infinity;
    for (const t of near) {
      const A = index[t * 3] * 3, B = index[t * 3 + 1] * 3, C = index[t * 3 + 2] * 3;
      const e1: V3 = [pos[B] - pos[A], pos[B + 1] - pos[A + 1], pos[B + 2] - pos[A + 2]], e2: V3 = [pos[C] - pos[A], pos[C + 1] - pos[A + 1], pos[C + 2] - pos[A + 2]];
      const p: V3 = [d[1] * e2[2] - d[2] * e2[1], d[2] * e2[0] - d[0] * e2[2], d[0] * e2[1] - d[1] * e2[0]], det = e1[0] * p[0] + e1[1] * p[1] + e1[2] * p[2];
      if (Math.abs(det) < 1e-14) continue;
      const sv: V3 = [c[0] - pos[A], c[1] - pos[A + 1], c[2] - pos[A + 2]], u = (sv[0] * p[0] + sv[1] * p[1] + sv[2] * p[2]) / det; if (u < 0 || u > 1) continue;
      const q: V3 = [sv[1] * e1[2] - sv[2] * e1[1], sv[2] * e1[0] - sv[0] * e1[2], sv[0] * e1[1] - sv[1] * e1[0]], w = (d[0] * q[0] + d[1] * q[1] + d[2] * q[2]) / det; if (w < 0 || u + w > 1) continue;
      const tt = (e2[0] * q[0] + e2[1] * q[1] + e2[2] * q[2]) / det; if (tt > 1e-4 && tt < best) best = tt;
    }
    return Number.isFinite(best) ? [c[0] + d[0] * best + 3e-4, c[1] + d[1] * best, c[2] + d[2] * best] : null;
  };
  const out: V3[] = [];
  for (let k = 0; k < samples; k++) {
    const a = ((BIRTH_AREA.front + ((BIRTH_AREA.back - BIRTH_AREA.front) * k) / (samples - 1)) * Math.PI) / 180;
    const h = hit([0, -Math.cos(a), Math.sin(a)]); if (h) out.push(h);
  }
  return out;
}

/**
 * HER OPENING'S RINGS UNTANGLED IN ITS CHART (`layOpening`): where a quad of it is folded over in the chart (a corner's
 * triangle turned against the rest), each of its points that is free -- not on its loop, not on her split -- goes half way to
 * the middle of its neighbours along its edges, again until none is folded (`OPENING_UNTANGLE.rounds` at the most). Behind
 * her split's back tip, where the gusset's back row comes within 12 mm of it at her middle and runs 23 mm down each cheek,
 * every ring is pressed into a few millimetres and a coarse ring's chord there was crossed by the finer ring inside it: the
 * doubling bands folded (MEASURED 2026-12-23). Changes `chart` in place.
 */
export const OPENING_UNTANGLE = Object.freeze({ rounds: 60, step: 0.5 });
export function untangleChart(op: OwnOpening, chart: Float64Array, loopXY: readonly (readonly [number, number])[]): { rounds: number; moved: number; left: number } {
  const Q = op.quads!, slot = new Map<number, number>(), fixed = new Map<number, [number, number]>();
  op.points.forEach((v, i) => slot.set(v, i));
  Array.from(op.loop).forEach((v, j) => fixed.set(v, [loopXY[j][0], loopXY[j][1]]));
  const xy = (v: number): [number, number] => { const i = slot.get(v); return i !== undefined ? [chart[i * 2], chart[i * 2 + 1]] : fixed.get(v)!; };
  const nb = new Map<number, Set<number>>();
  for (let q = 0; q < Q.length; q += 4) for (let k = 0; k < 4; k++) { const a = Q[q + k], b = Q[q + ((k + 1) % 4)]; if (!nb.has(a)) nb.set(a, new Set()); if (!nb.has(b)) nb.set(b, new Set()); nb.get(a)!.add(b); nb.get(b)!.add(a); }
  const turn = (a: [number, number], b: [number, number], c: [number, number]) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
  const signs = (q: number) => { const p = [0, 1, 2, 3].map((k) => xy(Q[q + k])); return [turn(p[0], p[1], p[2]), turn(p[0], p[2], p[3]), turn(p[0], p[1], p[3]), turn(p[1], p[2], p[3])]; };
  let sum = 0; for (let q = 0; q < Q.length; q += 4) { const s = signs(q); sum += Math.sign(s[0] + s[1]); }
  const way = Math.sign(sum) || 1;
  const folded = () => { const out: number[] = []; for (let q = 0; q < Q.length; q += 4) if (signs(q).some((x) => x * way <= 0)) out.push(q); return out; };
  const free = (v: number) => { const i = slot.get(v); return i !== undefined && op.share[i] > 0; };
  const moved = new Set<number>();
  let rounds = 0, bad = folded();
  for (; rounds < OPENING_UNTANGLE.rounds && bad.length; rounds++) {
    const move = new Set<number>(); for (const q of bad) for (let k = 0; k < 4; k++) if (free(Q[q + k])) move.add(Q[q + k]);
    const to = new Map<number, [number, number]>();
    for (const v of move) { let x = 0, y = 0, m = 0; for (const u of nb.get(v) ?? []) { const p = xy(u); x += p[0]; y += p[1]; m++; } if (m) to.set(v, [x / m, y / m]); }
    for (const [v, [x, y]] of to) { const i = slot.get(v)!; chart[i * 2] += OPENING_UNTANGLE.step * (x - chart[i * 2]); chart[i * 2 + 1] += OPENING_UNTANGLE.step * (y - chart[i * 2 + 1]); moved.add(v); }
    bad = folded();
  }
  return { rounds, moved: moved.size, left: bad.length };
}

/**
 * HER CHART ABOUT HER SPLIT (`layOpening`): each of her points within `OPENING_CHART.reach` of her cleft, along her skin, at
 * (across, along): how far along her skin it is from her cleft's line, its sign the side of her middle it lies on (+ her left),
 * and how far along her cleft the nearest point of its line is; past an end of it, round that end, by its way round in the end's
 * frame. Her cleft from her front back (`herCleft`); `d` each point's distance (by its welded root).
 */
export function splitChart(skin: { pos: ArrayLike<number>; normal: ArrayLike<number> }, cleft: readonly V3[], welded: ReturnType<typeof weldedEdges>): { cx: Float64Array; cy: Float64Array; d: Float64Array; length: number } {
  const P = skin.pos, n = P.length / 3, S = cleft.length, reach = OPENING_CHART.reach;
  // the cleft's samples: her nearest points, and how far along it each is
  const src: number[] = [], along: number[] = [0];
  for (let s = 0; s < S; s++) {
    let b = 0, bd = Infinity; for (let v = 0; v < n; v++) { const d = (P[v * 3] - cleft[s][0]) ** 2 + (P[v * 3 + 1] - cleft[s][1]) ** 2 + (P[v * 3 + 2] - cleft[s][2]) ** 2; if (d < bd) { bd = d; b = v; } }
    src.push(welded.root[b]); if (s) along.push(along[s - 1] + Math.hypot(cleft[s][0] - cleft[s - 1][0], cleft[s][1] - cleft[s - 1][1], cleft[s][2] - cleft[s - 1][2]));
  }
  const Ls = along[S - 1];
  // distances along her skin from her cleft: seeded with her points within `OPENING_CHART.seed` of its line, at their own
  // distance to it, each carrying the segment of it it is nearest (`lab`), and out from them along her skin
  const d = new Float64Array(n).fill(Infinity), lab = new Int32Array(n).fill(-1), heap: [number, number][] = [];
  const push = (e: [number, number]) => { heap.push(e); let i = heap.length - 1; while (i > 0) { const p = (i - 1) >> 1; if (heap[p][0] <= heap[i][0]) break; [heap[p], heap[i]] = [heap[i], heap[p]]; i = p; } };
  const pop = () => { const top = heap[0], last = heap.pop()!; if (heap.length) { heap[0] = last; let i = 0; for (;;) { const l = i * 2 + 1, r = l + 1; let m = i; if (l < heap.length && heap[l][0] < heap[m][0]) m = l; if (r < heap.length && heap[r][0] < heap[m][0]) m = r; if (m === i) break; [heap[m], heap[i]] = [heap[i], heap[m]]; i = m; } } return top; };
  // the nearest point of the cleft's line to p among its segments lo..hi: its distance, how far along it, which segment
  const onLine = (x: number, y: number, z: number, lo = 0, hi = S - 2) => {
    let best = Infinity, u = 0, seg = lo;
    for (let k = Math.max(0, lo); k <= Math.min(S - 2, hi); k++) {
      const a = cleft[k], b = cleft[k + 1], e: V3 = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], ee = e[0] ** 2 + e[1] ** 2 + e[2] ** 2;
      const t = Math.max(0, Math.min(1, ((x - a[0]) * e[0] + (y - a[1]) * e[1] + (z - a[2]) * e[2]) / (ee || 1)));
      const dd = Math.hypot(a[0] + t * e[0] - x, a[1] + t * e[1] - y, a[2] + t * e[2] - z);
      if (dd < best) { best = dd; u = along[k] + t * (along[k + 1] - along[k]); seg = k; }
    }
    return { dist: best, u, seg, foot: (() => { const k = seg, a = cleft[k], b = cleft[k + 1], t = (u - along[k]) / ((along[k + 1] - along[k]) || 1); return [a[0] + t * (b[0] - a[0]), a[1] + t * (b[1] - a[1]), a[2] + t * (b[2] - a[2])] as V3; })() };
  };
  {
    let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity, z0 = Infinity, z1 = -Infinity;
    for (const c of cleft) { x0 = Math.min(x0, c[0]); x1 = Math.max(x1, c[0]); y0 = Math.min(y0, c[1]); y1 = Math.max(y1, c[1]); z0 = Math.min(z0, c[2]); z1 = Math.max(z1, c[2]); }
    const R = OPENING_CHART.seed;
    for (let v = 0; v < n; v++) {
      if (welded.root[v] !== v) continue;
      const x = P[v * 3], y = P[v * 3 + 1], z = P[v * 3 + 2];
      if (x < x0 - R || x > x1 + R || y < y0 - R || y > y1 + R || z < z0 - R || z > z1 + R) continue;
      const o = onLine(x, y, z); if (o.dist > R) continue;
      d[v] = o.dist; lab[v] = o.seg; push([o.dist, v]);
    }
  }
  while (heap.length) {
    const [dist, v] = pop(); if (dist > d[v] || dist > reach) continue;
    for (const u of welded.nb.get(v) ?? []) { const e = Math.hypot(P[u * 3] - P[v * 3], P[u * 3 + 1] - P[v * 3 + 1], P[u * 3 + 2] - P[v * 3 + 2]); if (dist + e < d[u]) { d[u] = dist + e; lab[u] = lab[v]; push([d[u], u]); } }
  }
  // each sample's frame: along the cleft, and across it toward her left in the plane her skin faces -- that plane with nothing
  // across her middle (her cleft lies in it: by her skin's own facing at the sample, which leans 0.38 across her at its back end
  // where the cleft turns up between her cheeks, the way across her ran up her left cheek, and everything of her right cheek
  // behind her split lay along the chart's middle line -- 15 of her triangles there turned over in the chart, MEASURED 2026-12-23)
  const frame = cleft.map((p, s) => {
    const a = cleft[Math.max(0, s - 1)], b = cleft[Math.min(S - 1, s + 1)], v = src[s];
    const nrm: V3 = [0, skin.normal[v * 3 + 1], skin.normal[v * 3 + 2]];
    { const l = Math.hypot(...nrm) || 1; nrm[0] /= l; nrm[1] /= l; nrm[2] /= l; }
    let t: V3 = [b[0] - a[0], b[1] - a[1], b[2] - a[2]]; const o = t[0] * nrm[0] + t[1] * nrm[1] + t[2] * nrm[2]; t = [t[0] - o * nrm[0], t[1] - o * nrm[1], t[2] - o * nrm[2]];
    const tl = Math.hypot(...t) || 1; t = [t[0] / tl, t[1] / tl, t[2] / tl];
    let w: V3 = [nrm[1] * t[2] - nrm[2] * t[1], nrm[2] * t[0] - nrm[0] * t[2], nrm[0] * t[1] - nrm[1] * t[0]]; if (w[0] < 0) w = [-w[0], -w[1], -w[2]];
    return { p, t, w };
  });
  const cx = new Float64Array(n).fill(NaN), cy = new Float64Array(n).fill(NaN);
  for (let v = 0; v < n; v++) {
    const r = welded.root[v]; if (!Number.isFinite(d[r]) || d[r] > reach) continue;
    const x = P[v * 3], y = P[v * 3 + 1], z = P[v * 3 + 2];
    // HOW FAR ALONG HER CLEFT: where the nearest point of its line is, among the few segments of it beside the one her point's
    // distance came from (by the sample it came from, the chart stood in steps a sample apart, 2 mm along her split: half her
    // triangles of the chart's middle lay flat in it and 29 turned over, a sample's reach missing between two others,
    // MEASURED 2026-12-23); past an end of it, round that end (its frame there)
    const o = onLine(x, y, z, lab[r] - OPENING_CHART.segs, lab[r] + OPENING_CHART.segs);
    // (which side of her split a point is on, by which side of her middle it lies: by its frame's way across, a point of
    // her right side near her split's back, where her cleft turns up between her cheeks, was read as her left's, and the
    // chart had a hole there and a double layer on her left -- 69 of our opening's quads folded, MEASURED 2026-12-21)
    const side = x - o.foot[0] < 0 ? -1 : 1;
    const cap = (e: 0 | 1) => { const f = frame[e ? S - 1 : 0], q: V3 = [x - f.p[0], y - f.p[1], z - f.p[2]], a = (q[0] * f.t[0] + q[1] * f.t[1] + q[2] * f.t[2]) * (e ? 1 : -1), b = Math.abs(q[0] * f.w[0] + q[1] * f.w[1] + q[2] * f.w[2]) * side; return { a, b }; };
    const fr = o.u <= 1e-9 ? cap(0) : null, bk = o.u >= Ls - 1e-9 ? cap(1) : null;
    if (fr && fr.a > 0) { const phi = Math.atan2(fr.b, fr.a); cx[v] = d[r] * Math.sin(phi); cy[v] = -d[r] * Math.cos(phi); }
    else if (bk && bk.a > 0) { const phi = Math.atan2(bk.b, bk.a); cx[v] = d[r] * Math.sin(phi); cy[v] = Ls + d[r] * Math.cos(phi); }
    else { cx[v] = side * d[r]; cy[v] = o.u; }
  }
  return { cx, cy, d, length: Ls };
}

/**
 * Lays her opening on her skin (`skin`: the gusset's, her crotch bridged; `her`: her own shape, the same triangles), its
 * split along her cleft (`cleft`, from her front back, as the gusset's rows run). A chart of her skin about the split
 * (`splitChart`): how far along her skin from it, which side (+ her left), and how far along it (past its ends, round them);
 * its rings laid in the chart, untangled there (`untangleChart`), and lifted onto her. The loop's points are where the gusset laid
 * them; a ring's point keeps its loop point's way round the split (`nu`) at its share of its distance out (`mu`). Its shape on
 * the gusset's bridged skin is its shape under cloth (`flat`); her own shape is eased in from `OPENING.easeFrom` inward
 * (`pos`); `gusset` its place in the gusset's chart, the split's ends at rows `ends` (its front, its back), `width` its columns.
 */
export function layOpening(op: OwnOpening, loop: { tri: ArrayLike<number>; bary: ArrayLike<number> }, skin: { pos: ArrayLike<number>; index: ArrayLike<number>; normal: ArrayLike<number> }, her: ArrayLike<number>, cleft: readonly V3[], ends: readonly [number, number], width: number, welded = weldedEdges(skin.pos, skin.index)): { pos: Float64Array; flat: Float64Array; tri: Int32Array; bary: Float64Array; gusset: Float32Array; chart: Float64Array; loopChart: Float64Array; untangled: { rounds: number; moved: number; left: number } } {
  const P = skin.pos, I = skin.index;
  const { cx, cy, d, length: Ls } = splitChart(skin, cleft, welded);
  const tris: number[] = [];
  for (let t = 0; t < I.length / 3; t++) if (Number.isFinite(cx[I[t * 3]]) && Number.isFinite(cx[I[t * 3 + 1]]) && Number.isFinite(cx[I[t * 3 + 2]])) tris.push(t);
  // a point of the chart lifted onto her: of her triangles holding it, the one nearest `near` (the ring outside it: where her
  // thighs meet, a place of the chart lies in the skin of both, and the first found was often the far one -- spikes behind her
  // split, pictured 2026-12-20)
  const centre = (t: number): V3 => [0, 1, 2].map((k) => (P[I[t * 3] * 3 + k] + P[I[t * 3 + 1] * 3 + k] + P[I[t * 3 + 2] * 3 + k]) / 3) as V3;
  // (and only of her triangles no further from her cleft, along her skin, than the place is and 6 mm: across her middle
  // behind her split, the cleft of her seat, her skin's side across the chart flips by its own sign far from her cleft, and a
  // triangle there holds every place along her split -- her split's points 7 mm off her cleft near its back, MEASURED
  // 2026-12-21 with its rings finer)
  const lift = (X: number, Y: number, near: V3) => {
    let best = -1, bb: V3 = [1, 0, 0], bestD = Infinity, worst = -Infinity, wb = -1, wbb: V3 = [1, 0, 0];
    const far = fromSegment(X, Y, Ls) + 0.006;
    for (const t of tris) {
      const a = I[t * 3], b = I[t * 3 + 1], e = I[t * 3 + 2], den = (cy[b] - cy[e]) * (cx[a] - cx[e]) + (cx[e] - cx[b]) * (cy[a] - cy[e]);
      if (Math.min(d[welded.root[a]], d[welded.root[b]], d[welded.root[e]]) > far) continue;
      if (Math.abs(den) < 1e-14) continue;
      const u = ((cy[b] - cy[e]) * (X - cx[e]) + (cx[e] - cx[b]) * (Y - cy[e])) / den, w = ((cy[e] - cy[a]) * (X - cx[e]) + (cx[a] - cx[e]) * (Y - cy[e])) / den, z = 1 - u - w;
      const least = Math.min(u, w, z);
      if (least >= -1e-9) { const c = centre(t), dd = (c[0] - near[0]) ** 2 + (c[1] - near[1]) ** 2 + (c[2] - near[2]) ** 2; if (dd < bestD) { bestD = dd; best = t; bb = [u, w, z]; } }
      else if (least > worst) { const c = centre(t); if ((c[0] - near[0]) ** 2 + (c[1] - near[1]) ** 2 + (c[2] - near[2]) ** 2 < 0.02 ** 2) { worst = least; wb = t; wbb = [u, w, z]; } }
    }
    if (best < 0) { best = wb; bb = wbb; const s2 = Math.max(0, bb[0]) + Math.max(0, bb[1]) + Math.max(0, bb[2]) || 1; bb = [Math.max(0, bb[0]) / s2, Math.max(0, bb[1]) / s2, Math.max(0, bb[2]) / s2]; }
    return { tri: best, bary: bb };
  };
  const at = (arr: ArrayLike<number>, t: number, b: ArrayLike<number>, k: number) => b[0] * arr[I[t * 3] * 3 + k] + b[1] * arr[I[t * 3 + 1] * 3 + k] + b[2] * arr[I[t * 3 + 2] * 3 + k];
  // the loop's points in the chart, and their elliptic places about the split
  const L = op.loop.length, loopMN: { mu: number; nu: number }[] = [], loopC: { mu: number; nu: number }[] = [], loopXY: [number, number][] = [];
  for (let j = 0; j < L; j++) {
    const t = loop.tri[j], b = [loop.bary[j * 3], loop.bary[j * 3 + 1], loop.bary[j * 3 + 2]];
    let X = 0, Y = 0, ok = true; for (let k = 0; k < 3; k++) { const v = I[t * 3 + k]; if (!Number.isFinite(cx[v])) ok = false; X += b[k] * cx[v]; Y += b[k] * cy[v]; }
    if (!ok) throw new Error('layOpening: a loop point off the chart');
    loopMN.push(elliptic(X, Y, 0, Ls)); loopXY.push([X, Y]);
    loopC.push(elliptic(op.loopChart[j * 2] - width / 2, op.loopChart[j * 2 + 1], ends[0], ends[1]));
  }
  // each point's way round (`nu`, unwrapped) and its distance out: the loop's at its place round, and even along her split
  const ways = openingLayout(loopMN, loopXY, Ls), waysC = openingWays(loopC, ends[1] - ends[0], ways.front);
  const count = op.points.length, pos = new Float64Array(count * 3), flat = new Float64Array(count * 3), tri = new Int32Array(count), bary = new Float64Array(count * 3), gusset = new Float32Array(count * 2), chartAt = new Float64Array(count * 2);
  const ease = (f: number) => { const x = Math.min(1, Math.max(0, (OPENING.easeFrom - f) / (OPENING.easeFrom - OPENING.easeTo))); return x * x * (3 - 2 * x); };
  // each ring's points lifted onto her near the ring outside them at their place round (`near`: the loop's, then each ring's)
  let nearAt: { s: number; p: V3 }[] = [];
  for (let j = 0; j < L; j++) { const t = loop.tri[j]; nearAt.push({ s: j / L, p: [0, 1, 2].map((k) => at(P, t, [loop.bary[j * 3], loop.bary[j * 3 + 1], loop.bary[j * 3 + 2]], k)) as V3 }); }
  const nearest = (s: number) => { let best = nearAt[0], bd = Infinity; for (const x of nearAt) { const d = Math.abs(((s - x.s + 1.5) % 1) - 0.5); if (d < bd) { bd = d; best = x; } } return best.p; };
  for (let i = 0; i < count; i++) { const [X, Y] = ways.at(op.around[i], op.share[i]); chartAt[i * 2] = X; chartAt[i * 2 + 1] = Y; }
  const untangled = op.quads ? untangleChart(op, chartAt, loopXY) : { rounds: 0, moved: 0, left: 0 };
  const order = Array.from({ length: count }, (_, i) => i).sort((a, b) => op.share[b] - op.share[a]);
  let shareNow = Infinity, next: { s: number; p: V3 }[] = [];
  for (const i of order) {
    if (op.share[i] !== shareNow) { if (next.length) nearAt = next; next = []; shareNow = op.share[i]; }
    const s = op.around[i], f = op.share[i], X = chartAt[i * 2], Y = chartAt[i * 2 + 1], h = lift(X, Y, nearest(s)), w = ease(f);
    tri[i] = h.tri; bary.set(h.bary, i * 3);
    for (let k = 0; k < 3; k++) { const fl = at(P, h.tri, h.bary, k), own = at(her, h.tri, h.bary, k); flat[i * 3 + k] = fl; pos[i * 3 + k] = fl + w * (own - fl); }
    next.push({ s, p: [flat[i * 3], flat[i * 3 + 1], flat[i * 3 + 2]] });
    const [gx, gy] = waysC.at(s, f);
    gusset[i * 2] = gx + width / 2; gusset[i * 2 + 1] = gy + ends[0];
  }
  // THE SPLIT'S TWO SIDES AT ONE PLACE, point for point (a hairline of light showed through down the middle of every garment's
  // crotch while they were two lines a few tenths of a millimetre apart: pictured 2026-12-21): its points at one place round
  // either side of its front tip lifted once, at their middle, and laid both there.
  {
    const split: number[] = []; for (let i = 0; i < count; i++) if (op.share[i] === 0) split.push(i);
    const N = split.length, byIndex = new Map<number, number>();
    for (const i of split) byIndex.set(Math.round(op.around[i] * N) % N, i);
    const iF = Math.round(ways.front * N) % N;
    for (let k = 1; k < N / 2; k++) {
      const a = byIndex.get((iF + k) % N), b = byIndex.get((iF - k + N) % N);
      if (a === undefined || b === undefined) continue;
      const Y = (ways.at(op.around[a], 0)[1] + ways.at(op.around[b], 0)[1]) / 2, w = ease(0);
      const near: V3 = [0, 1, 2].map((c) => (flat[a * 3 + c] + flat[b * 3 + c]) / 2) as V3, h = lift(0, Y, near);
      const gy = (gusset[a * 2 + 1] + gusset[b * 2 + 1]) / 2;
      for (const i of [a, b]) {
        tri[i] = h.tri; bary.set(h.bary, i * 3);
        for (let c = 0; c < 3; c++) { const fl = at(P, h.tri, h.bary, c), own = at(her, h.tri, h.bary, c); flat[i * 3 + c] = fl; pos[i * 3 + c] = fl + w * (own - fl); }
        gusset[i * 2] = width / 2; gusset[i * 2 + 1] = gy;
      }
    }
  }
  return { pos, flat, tri, bary, gusset, chart: chartAt, loopChart: Float64Array.from(loopXY.flat()), untangled };
}
