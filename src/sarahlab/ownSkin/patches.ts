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
/** A patch's rings. Either `radii` (metres, innermost first) and `shares` (of the loop's distance) -- every ring as many points
 *  as the loop -- or a `plan`: each ring inside out, [its distance out (metres, laid as it is within `trueTo` and past it
 *  stretched or squeezed toward the loop's own distance that way: `ringDistance`), its points as a multiple of the loop's
 *  (1, 2 or 4)]; two rings whose counts differ by two are joined by a band of quads that doubles its points (`joinBand`). */
export interface PatchConfig {
  readonly box: PatchBox; readonly bridge: number; readonly reach: number;
  readonly radii?: readonly number[]; readonly shares?: readonly number[];
  readonly plan?: readonly (readonly [number, number])[]; readonly trueTo?: number;
}
export const PATCHES: Readonly<Record<'navel' | 'nipple', PatchConfig>> = Object.freeze({
  navel: Object.freeze({ box: Object.freeze({ inward: 2, outward: 2, down: 2, up: 2 }), radii: Object.freeze([1.5, 3, 4.5, 6, 8, 11, 15].map((x) => x * MM)), shares: Object.freeze([0.62, 0.82]), bridge: 0.022, reach: 0.07 }),
  // A NIPPLE'S BLOCK IS ITS BREAST (Joshua, 2026-12-20, of its first one, two quads each way: "Can it be a little smoother and
  // not look so pixelated/gridded around the nipple… also the breast profile shape?"): her breast is the trunk's rings 19 to 27
  // and its columns 1 to 6 (MEASURED on her at 0%: her crease under it 1.20 m, its top 1.35, her cleavage's middle at column
  // 0), so the block reaches 4 rings down and up, 2 columns toward her middle and 4 out. (A ring further down and a column
  // further out each way put its outer rings over the crease under her breast, and the rays drew spokes of shade across it:
  // pictured.)
  // ITS RINGS BY HIS SPACING (Joshua, 2026-12-20: "1mm for the nipple, 2mm within a 6mm radius, go to 4mm spacing from
  // 6.1-12mm, etc…"; of the three ways offered past that, "Build C": 5 mm out to 7.5 cm, then widening to the body's grid at
  // the block's edge): 1 mm apart to 4 mm out, 2 mm to 6, 3 mm to 12, then 5 mm to 77 mm, its points round each ring doubled
  // from the loop's 28 to 56 past 3 cm and to 112 past 6.5 cm (so the way round between two stays 2.5 to 7 mm), and halved
  // back to 56 and the loop's 28 over the last 2 cm (the chest round her breast). Before, its rings went 25 mm to 51 mm out
  // with none between, then 12 mm apart, its 28 points round each 10 to 16 mm apart over her outer breast (MEASURED
  // 2026-12-20): her outline drawn as a polygon. 1,351 points a breast (399 before). GAME TUNING.
  nipple: Object.freeze({
    box: Object.freeze({ inward: 2, outward: 4, down: 4, up: 4 }),
    plan: Object.freeze(([[1, 1], [2, 1], [3, 1], [4, 1], [6, 1], [9, 1], [12, 1], [17, 1], [22, 1], [27, 1], [32, 2], [37, 2], [42, 2], [47, 2], [52, 2], [57, 2], [62, 2], [67, 4], [72, 4], [77, 4], [86, 2]] as const).map(([r, m]) => Object.freeze([r * MM, m] as const))),
    trueTo: 0.025, bridge: 0.026, reach: 0.14,
  }),
});

/** A patch's rings inside out: each its distance (metres; minus a share of the loop's distance) and its points as a multiple of the loop's. */
export function patchPlan(kind: 'navel' | 'nipple'): { r: number; m: number }[] {
  const c = PATCHES[kind];
  if (c.plan) return c.plan.map(([r, m]) => ({ r, m }));
  return [...(c.radii ?? []).map((r) => ({ r, m: 1 })), ...(c.shares ?? []).map((s) => ({ r: -s, m: 1 }))];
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
  /** the new rings, outermost first, each the loop's points or a multiple of them (`patchPlan`), in its order */
  readonly rings: readonly Uint32Array[];
  /** the points between two rings whose counts differ (`joinBand`), each such band's */
  readonly joins: readonly Uint32Array[];
  /** the block's own inner points, kept as the patch's middle */
  readonly core: Uint32Array;
  /** each of the patch's points (rings and core), in order: how far out from the middle it is meant to be (metres, along her
   *  skin; an outer ring's minus its share of the loop's distance), and its way out in the trunk's chart (columns, rings: to the
   *  block's edge) */
  readonly points: Uint32Array;
  readonly radius: Float32Array;
  /** a join's point: the ring inside its band's distance (it is laid half way between the two); NaN for every other point */
  readonly radius2: Float32Array;
  readonly dir: Float32Array;
}

/**
 * A BAND OF QUADS THAT DOUBLES ITS POINTS: between a ring of `n` points and one of `2n` (n even), for each two of the coarser's
 * edges (its points 2p, 2p + 1, 2p + 2 over the finer's 4p .. 4p + 4) three points between them (at the finer's 4p + 1, 4p + 2,
 * 4p + 3) and six quads -- the finer's four edges each a quad down to those three, and two quads from them to the coarser's
 * two edges. Every face a quad. `outerFine`: the finer is the outer ring (its quads turned the other way round). Each quad's
 * corners go round as a band's ([outer j, outer j + 1, inner j + 1, inner j]). `mid(k)` the k-th of the 3n/2 new points.
 */
export function joinBand(coarse: ArrayLike<number>, fine: ArrayLike<number>, mid: ArrayLike<number>, outerFine: boolean): number[][] {
  const n = coarse.length, F = fine.length, out: number[][] = [];
  if (F !== 2 * n || n % 2 !== 0 || mid.length !== (3 * n) / 2) throw new Error(`joinBand: ${n} to ${F} points with ${mid.length} between`);
  for (let p = 0; p < n / 2; p++) {
    const C0 = coarse[2 * p], C1 = coarse[2 * p + 1], C2 = coarse[(2 * p + 2) % n];
    const f = (k: number) => fine[(4 * p + k) % F], A = mid[3 * p], B = mid[3 * p + 1], D = mid[3 * p + 2];
    if (outerFine) out.push([f(0), f(1), A, C0], [f(1), f(2), B, A], [f(2), f(3), D, B], [f(3), f(4), C2, D], [A, B, C1, C0], [B, D, C2, C1]);
    else out.push([C0, A, f(1), f(0)], [A, B, f(2), f(1)], [B, D, f(3), f(2)], [D, C2, f(4), f(3)], [C0, C1, B, A], [C1, C2, D, B]);
  }
  return out;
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
    if (plan[0].m !== 1) throw new Error('insertPatches: a patch\'s innermost ring is as many points as its loop (the block\'s own quads are drawn to it)');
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
    // the new rings, outermost first, and between two whose points differ the join's points
    // (a ring's distance: in metres, or a share of the loop's distance written as minus the share; the loop all of the way)
    const rings: number[][] = [], joins: number[][] = [], pts: number[] = [], radius: number[] = [], radius2: number[] = [], dir: number[] = [];
    // a place round the block, `u` of the loop's points round from its first: its way out in the chart
    const dirAt = (u: number): [number, number] => {
      const j = Math.floor(u) % L, f = u - Math.floor(u), a = loopRC[j], b = loopRC[(j + 1) % L];
      return [a[1] + f * (b[1] - a[1]) - p.col, a[0] + f * (b[0] - a[0]) - p.ring];
    };
    const newPoint = (k: number, j: number, r1: number, r2: number, d: [number, number]) => {
      const v = part.length; part.push(p.part); ring.push(k); col.push(j); chartArr.push(NaN, NaN);
      pts.push(v); radius.push(r1); radius2.push(r2); dir.push(d[0], d[1]); return v;
    };
    const turn = (q: number[]) => (flipped ? [q[0], q[3], q[2], q[1]] : q);
    let outer: number[] = loop, outerM = 1, outerR = -1;
    for (let k = 1; k <= K; k++) {
      const S = plan[K - k], M = S.m * L;
      const mids: number[] = [];
      if (S.m !== outerM) {
        if (S.m * 2 !== outerM && outerM * 2 !== S.m) throw new Error(`insertPatches: rings of ${outerM} and ${S.m} times the loop's points are not joined`);
        const n = Math.min(S.m, outerM) * L;
        for (let q = 0; q < n / 2; q++) for (const o of [1, 2, 3]) mids.push(newPoint(k, 4 * q + o, outerR, S.r, dirAt(((4 * q + o) * L) / (2 * n))));
      }
      const now: number[] = [];
      for (let i = 0; i < M; i++) now.push(newPoint(k, i, S.r, NaN, dirAt((i * L) / M)));
      if (mids.length) {
        const fineOut = outerM > S.m;
        for (const q of joinBand(fineOut ? now : outer, fineOut ? outer : now, mids, fineOut)) { quads.push(...turn(q)); quadPart.push(p.part); }
        joins.push(mids);
      } else {
        for (let j = 0; j < M; j++) { quads.push(...turn([outer[j], outer[(j + 1) % M], now[(j + 1) % M], now[j]])); quadPart.push(p.part); }
      }
      rings.push(now); outer = now; outerM = S.m; outerR = S.r;
    }
    // the core: the block's inner points inside the innermost ring, as far out as they are toward the block's edge (its middle
    // at the middle)
    for (const v of core) {
      part[v] = p.part; ring[v] = K + 1; chartArr[v * 2] = NaN; chartArr[v * 2 + 1] = NaN;
      const dc = ((t.col[v] - p.col + N / 2) % N + N) % N - N / 2, dr = t.ring[v] - p.ring;
      const sq = Math.max(Math.abs(dc) / (dc < 0 ? B.left : B.right), Math.abs(dr) / (dr < 0 ? bx.down : bx.up));
      pts.push(v); radius.push(sq ? plan[0].r * sq : 0); radius2.push(NaN); dir.push(sq ? dc / sq : 0, sq ? dr / sq : 0);
    }
    // the quads: the loop to the first ring and ring to ring (above), and the block's own drawn to the last ring
    const last = rings[K - 1];
    for (const four of block) { quads.push(...four.map((v) => (loopIndex.has(v) ? last[loopIndex.get(v)!] : v))); quadPart.push(p.part); }
    patches.push({
      part: p.part, kind, ring: p.ring, col: p.col, box: bx, block: { c0, r0, width: B.width, height: B.height }, loop: Uint32Array.from(loop), rings: rings.map((r) => Uint32Array.from(r)), joins: joins.map((r) => Uint32Array.from(r)), core: Uint32Array.from(core),
      points: Uint32Array.from(pts), radius: Float32Array.from(radius), radius2: Float32Array.from(radius2), dir: Float32Array.from(dir),
    });
  }
  return {
    ...t, count: part.length, part: Uint8Array.from(part), ring: Int16Array.from(ring), col: Int16Array.from(col),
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
}

/** A patch's points' places in the trunk's chart (columns, rings), from their shares of the way out. */
export function patchChart(patch: OwnPatch, rho: ArrayLike<number>): Float32Array {
  const out = new Float32Array(patch.points.length * 2);
  for (let i = 0; i < patch.points.length; i++) { out[i * 2] = patch.col + rho[i] * patch.dir[i * 2]; out[i * 2 + 1] = patch.ring + rho[i] * patch.dir[i * 2 + 1]; }
  return out;
}

/**
 * Lays a patch on her skin (her points, triangles and facing, metres), about `middle` (a point of her skin: her navel's
 * floor, a nipple's tip), given where the trunk laid its loop's points.
 */
export function layPatch(patch: OwnPatch, loop: { pos: ArrayLike<number>; tri: ArrayLike<number>; bary: ArrayLike<number> }, skin: { pos: ArrayLike<number>; index: ArrayLike<number>; normal: ArrayLike<number> }, middle: V3, welded = weldedEdges(skin.pos, skin.index)): LaidPatch {
  const P = skin.pos, I = skin.index, n = P.length / 3, cfg = PATCHES[patch.kind];
  // her point nearest the middle, and the plane her skin about it faces
  let m0 = 0, md = Infinity;
  for (let v = 0; v < n; v++) { const d = (P[v * 3] - middle[0]) ** 2 + (P[v * 3 + 1] - middle[1]) ** 2 + (P[v * 3 + 2] - middle[2]) ** 2; if (d < md) { md = d; m0 = v; } }
  const c: V3 = [P[m0 * 3], P[m0 * 3 + 1], P[m0 * 3 + 2]];
  const d = alongHer(P, welded, m0, cfg.reach);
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
  const lift = (X: number, Y: number): { p: V3; tri: number; bary: V3 } => {
    let best = -1, bb: V3 = [1, 0, 0], worst = -Infinity;
    for (const t of tris) {
      const a = I[t * 3], b = I[t * 3 + 1], e = I[t * 3 + 2];
      const x0 = cx[a], y0 = cy[a], x1 = cx[b], y1 = cy[b], x2 = cx[e], y2 = cy[e];
      const den = (y1 - y2) * (x0 - x2) + (x2 - x1) * (y0 - y2); if (Math.abs(den) < 1e-14) continue;
      const u = ((y1 - y2) * (X - x2) + (x2 - x1) * (Y - y2)) / den, w = ((y2 - y0) * (X - x2) + (x0 - x2) * (Y - y2)) / den, z = 1 - u - w;
      const least = Math.min(u, w, z);
      if (least > worst) { worst = least; best = t; bb = [u, w, z]; if (least >= 0) break; }
    }
    if (worst < 0) { const s = Math.max(0, bb[0]) + Math.max(0, bb[1]) + Math.max(0, bb[2]) || 1; bb = [Math.max(0, bb[0]) / s, Math.max(0, bb[1]) / s, Math.max(0, bb[2]) / s]; }
    const a = I[best * 3], b = I[best * 3 + 1], e = I[best * 3 + 2];
    const p: V3 = [0, 1, 2].map((k) => bb[0] * P[a * 3 + k] + bb[1] * P[b * 3 + k] + bb[2] * P[e * 3 + k]) as V3;
    return { p, tri: best, bary: bb };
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
  const count = patch.points.length, pos = new Float64Array(count * 3), tri = new Int32Array(count), bary = new Float64Array(count * 3);
  // each point: at its way out in the chart, the loop's distance and way round on her; out its own distance (a `plan`'s:
  // `ringDistance`, about the loop's mean distance; else held, in proportion, under the first outer ring), or an outer ring's
  // share of the loop's; a join's point half way between its two rings'
  const cfg2 = PATCHES[patch.kind], rho = new Float32Array(count), uv = new Float32Array(count * 2);
  const rOut = cfg2.radii ? cfg2.radii[cfg2.radii.length - 1] : 0, hold = cfg2.shares ? cfg2.shares[0] - 0.08 : 0;
  let meanD = 0; for (let j = 0; j < L; j++) meanD += loopD[j] / L;
  const distOf = (r: number, D: number) => (r < 0 ? -r * D : cfg2.plan ? ringDistance(r, D, meanD, cfg2.trueTo ?? 0) : Math.min(r, (hold * D * r) / rOut));
  for (let i = 0; i < count; i++) {
    const dc = patch.dir[i * 2], dr = patch.dir[i * 2 + 1], r = patch.radius[i], r2 = patch.radius2[i];
    let X = 0, Y = 0;
    if (r !== 0) {
      const [D, W] = along(Math.atan2(dr, dc));
      const dist = Number.isNaN(r2) ? distOf(r, D) : (distOf(r, D) + distOf(r2, D)) / 2;
      X = dist * Math.cos(W); Y = dist * Math.sin(W); rho[i] = dist / (D || 1);
    }
    // (the chart's second way, e2, is toward her right: the room's u is toward her left)
    uv[i * 2] = -Y; uv[i * 2 + 1] = X;
    const hit = lift(X, Y);
    pos.set(hit.p, i * 3); tri[i] = hit.tri; bary.set(hit.bary, i * 3);
  }
  return { pos, tri, bary, rho, uv, normal: nrm };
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
 * its sides) -- is taken out, and its inner points with it; inside its loop, rings of as many points, closer toward the
 * middle, the last of them HER SPLIT: a loop laid along her cleft whose two halves are the edges of her two lips -- apart in
 * the mesh, at one place at rest, touching -- as the room's rebuilt area has it (`vulvaPatch.ts`), so it can open. The rings
 * are confocal ellipses about the split's two ends (each loop point's way round, `nu`, kept; its distance out, `mu`, a share
 * `fraction` of its own), in the gusset's chart and on her skin alike (`layOpening`).
 */
export const OWN_OPENING_PART = 10;
export const OPENING = Object.freeze({
  /** the gusset's rows the block runs between (its front band is row 0, its back band row `bridgeRows`); GAME TUNING on her at 0%:
   *  her cleft runs from under row 2 to under row 4.3 (MEASURED 2026-12-20, the gusset's middle column) */
  rows: Object.freeze([1, 5] as const),
  /** each ring's share of the way from the split (0) to the loop (1), outermost first; the last is the split */
  fractions: Object.freeze([0.84, 0.68, 0.54, 0.41, 0.29, 0.18, 0.08, 0]),
  /** her shape (not the bridged skin the gusset is laid on) from this share of the way out inward, eased in from `easeFrom` */
  easeFrom: 0.9, easeTo: 0.55,
});

export interface OwnOpening {
  readonly part: number;
  readonly kind: 'opening';
  /** the block's loop, the gusset's own points, in the gusset's winding (along its first row, up its side, ...) */
  readonly loop: Uint32Array;
  /** each loop point's place in the gusset's chart (column, row) */
  readonly loopChart: Float32Array;
  /** the rings, outermost first; the last is her split */
  readonly rings: readonly Uint32Array[];
  /** the ring points, ring by ring: each one's loop point (`slot`) and share of the way out (`fraction`) */
  readonly points: Uint32Array;
  readonly slot: Uint16Array;
  readonly fraction: Float32Array;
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
  const F = OPENING.fractions, rings: number[][] = [], pts: number[] = [], slot: number[] = [], fraction: number[] = [];
  for (let k = 0; k < F.length; k++) {
    const now: number[] = [];
    for (let j = 0; j < L; j++) { const v = part.length; part.push(OWN_OPENING_PART); ring.push(k + 1); col.push(j); chart.push(NaN, NaN); now.push(v); pts.push(v); slot.push(j); fraction.push(F[k]); }
    rings.push(now);
  }
  const band = (out: number[], inn: number[]) => {
    for (let j = 0; j < L; j++) {
      const q = [out[j], out[(j + 1) % L], inn[(j + 1) % L], inn[j]];
      quads.push(...(flipped ? [q[0], q[3], q[2], q[1]] : q)); quadPart.push(OWN_OPENING_PART);
    }
  };
  band(loop, rings[0]);
  for (let k = 1; k < F.length; k++) band(rings[k - 1], rings[k]);
  // renumbered without the block's inner points
  const n = part.length, to = new Int32Array(n).fill(-1), from: number[] = [];
  for (let v = 0; v < n; v++) if (!inner.has(v)) { to[v] = from.length; from.push(v < t.count ? (t as { from?: Int32Array }).from?.[v] ?? v : -1); }
  const re = (a: ArrayLike<number>) => Uint32Array.from(Array.from(a, (v) => to[v]));
  const keep = <T>(a: T[]) => a.filter((_, v) => to[v] >= 0);
  const chartKept: number[] = []; for (let v = 0; v < n; v++) if (to[v] >= 0) chartKept.push(chart[v * 2], chart[v * 2 + 1]);
  quads = quads.map((v) => to[v]);
  const L0 = t.loops;
  return {
    ...t, count: from.length, part: Uint8Array.from(keep(part)), ring: Int16Array.from(keep(ring)), col: Int16Array.from(keep(col)),
    quads: Uint32Array.from(quads), quadPart: Uint8Array.from(quadPart), chart: Float32Array.from(chartKept),
    loops: {
      neck: re(L0.neck), armL: re(L0.armL), armR: re(L0.armR), legL: re(L0.legL), legR: re(L0.legR),
      armEndL: re(L0.armEndL), armEndR: re(L0.armEndR), legEndL: re(L0.legEndL), legEndR: re(L0.legEndR), front: re(L0.front), back: re(L0.back),
    },
    patches: t.patches.map((p) => ({ ...p, loop: re(p.loop), rings: p.rings.map(re), core: re(p.core), points: re(p.points) })),
    opening: {
      part: OWN_OPENING_PART, kind: 'opening', loop: re(loop), loopChart: Float32Array.from(loopIM.flat()), rings: rings.map(re), points: re(pts),
      slot: Uint16Array.from(slot), fraction: Float32Array.from(fraction),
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
 * Lays her opening on her skin (`skin`: the gusset's, her crotch bridged; `her`: her own shape, the same triangles), its
 * split along her cleft (`cleft`, from her front back, as the gusset's rows run). A chart of her skin about the split: how far along her skin from
 * it, which side (+ her left), and how far along it (past its ends, round them). The loop's points are where the gusset laid
 * them; a ring's point keeps its loop point's way round the split (`nu`) at its share of its distance out (`mu`). Its shape on
 * the gusset's bridged skin is its shape under cloth (`flat`); her own shape is eased in from `OPENING.easeFrom` inward
 * (`pos`); `gusset` its place in the gusset's chart, the split's ends at rows `ends` (its front, its back), `width` its columns.
 */
export function layOpening(op: OwnOpening, loop: { tri: ArrayLike<number>; bary: ArrayLike<number> }, skin: { pos: ArrayLike<number>; index: ArrayLike<number>; normal: ArrayLike<number> }, her: ArrayLike<number>, cleft: readonly V3[], ends: readonly [number, number], width: number, welded = weldedEdges(skin.pos, skin.index)): { pos: Float64Array; flat: Float64Array; tri: Int32Array; bary: Float64Array; gusset: Float32Array } {
  const P = skin.pos, I = skin.index, n = P.length / 3, S = cleft.length;
  let reach = 0.08;
  // the cleft's samples: her nearest points, and how far along it each is
  const src: number[] = [], along: number[] = [0];
  for (let s = 0; s < S; s++) {
    let b = 0, bd = Infinity; for (let v = 0; v < n; v++) { const d = (P[v * 3] - cleft[s][0]) ** 2 + (P[v * 3 + 1] - cleft[s][1]) ** 2 + (P[v * 3 + 2] - cleft[s][2]) ** 2; if (d < bd) { bd = d; b = v; } }
    src.push(welded.root[b]); if (s) along.push(along[s - 1] + Math.hypot(cleft[s][0] - cleft[s - 1][0], cleft[s][1] - cleft[s - 1][1], cleft[s][2] - cleft[s - 1][2]));
  }
  const Ls = along[S - 1];
  // multi-source distances along her skin, each point labelled by its nearest sample
  const d = new Float64Array(n).fill(Infinity), lab = new Int32Array(n).fill(-1), heap: [number, number][] = [];
  const push = (e: [number, number]) => { heap.push(e); let i = heap.length - 1; while (i > 0) { const p = (i - 1) >> 1; if (heap[p][0] <= heap[i][0]) break; [heap[p], heap[i]] = [heap[i], heap[p]]; i = p; } };
  const pop = () => { const top = heap[0], last = heap.pop()!; if (heap.length) { heap[0] = last; let i = 0; for (;;) { const l = i * 2 + 1, r = l + 1; let m = i; if (l < heap.length && heap[l][0] < heap[m][0]) m = l; if (r < heap.length && heap[r][0] < heap[m][0]) m = r; if (m === i) break; [heap[m], heap[i]] = [heap[i], heap[m]]; i = m; } } return top; };
  src.forEach((v, s) => { if (d[v] > 0) { d[v] = 0; lab[v] = s; push([0, v]); } });
  while (heap.length) {
    const [dist, v] = pop(); if (dist > d[v] || dist > reach) continue;
    for (const u of welded.nb.get(v) ?? []) { const e = Math.hypot(P[u * 3] - P[v * 3], P[u * 3 + 1] - P[v * 3 + 1], P[u * 3 + 2] - P[v * 3 + 2]); if (dist + e < d[u]) { d[u] = dist + e; lab[u] = lab[v]; push([d[u], u]); } }
  }
  // each sample's frame: along the cleft, and across it toward her left in the plane her skin faces
  const frame = cleft.map((p, s) => {
    const a = cleft[Math.max(0, s - 1)], b = cleft[Math.min(S - 1, s + 1)], v = src[s];
    const nrm: V3 = [skin.normal[v * 3], skin.normal[v * 3 + 1], skin.normal[v * 3 + 2]];
    let t: V3 = [b[0] - a[0], b[1] - a[1], b[2] - a[2]]; const o = t[0] * nrm[0] + t[1] * nrm[1] + t[2] * nrm[2]; t = [t[0] - o * nrm[0], t[1] - o * nrm[1], t[2] - o * nrm[2]];
    const tl = Math.hypot(...t) || 1; t = [t[0] / tl, t[1] / tl, t[2] / tl];
    let w: V3 = [nrm[1] * t[2] - nrm[2] * t[1], nrm[2] * t[0] - nrm[0] * t[2], nrm[0] * t[1] - nrm[1] * t[0]]; if (w[0] < 0) w = [-w[0], -w[1], -w[2]];
    return { p, t, w };
  });
  const cx = new Float64Array(n).fill(NaN), cy = new Float64Array(n).fill(NaN);
  for (let v = 0; v < n; v++) {
    const r = welded.root[v]; if (!Number.isFinite(d[r]) || d[r] > reach) continue;
    const s = lab[r], f = frame[s], q: V3 = [P[v * 3] - f.p[0], P[v * 3 + 1] - f.p[1], P[v * 3 + 2] - f.p[2]];
    const a = q[0] * f.t[0] + q[1] * f.t[1] + q[2] * f.t[2], b = q[0] * f.w[0] + q[1] * f.w[1] + q[2] * f.w[2];
    if (s === 0 && a < 0) { const phi = Math.atan2(b, -a); cx[v] = d[r] * Math.sin(phi); cy[v] = -d[r] * Math.cos(phi); }
    else if (s === S - 1 && a > 0) { const phi = Math.atan2(b, a); cx[v] = d[r] * Math.sin(phi); cy[v] = Ls + d[r] * Math.cos(phi); }
    else { cx[v] = (b < 0 ? -1 : 1) * d[r]; cy[v] = along[s]; }
  }
  const tris: number[] = [];
  for (let t = 0; t < I.length / 3; t++) if (Number.isFinite(cx[I[t * 3]]) && Number.isFinite(cx[I[t * 3 + 1]]) && Number.isFinite(cx[I[t * 3 + 2]])) tris.push(t);
  // a point of the chart lifted onto her: of her triangles holding it, the one nearest `near` (the ring outside it: where her
  // thighs meet, a place of the chart lies in the skin of both, and the first found was often the far one -- spikes behind her
  // split, pictured 2026-12-20)
  const centre = (t: number): V3 => [0, 1, 2].map((k) => (P[I[t * 3] * 3 + k] + P[I[t * 3 + 1] * 3 + k] + P[I[t * 3 + 2] * 3 + k]) / 3) as V3;
  const lift = (X: number, Y: number, near: V3) => {
    let best = -1, bb: V3 = [1, 0, 0], bestD = Infinity, worst = -Infinity, wb = -1, wbb: V3 = [1, 0, 0];
    for (const t of tris) {
      const a = I[t * 3], b = I[t * 3 + 1], e = I[t * 3 + 2], den = (cy[b] - cy[e]) * (cx[a] - cx[e]) + (cx[e] - cx[b]) * (cy[a] - cy[e]);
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
  const L = op.loop.length, loopMN: { mu: number; nu: number }[] = [], loopC: { mu: number; nu: number }[] = [];
  for (let j = 0; j < L; j++) {
    const t = loop.tri[j], b = [loop.bary[j * 3], loop.bary[j * 3 + 1], loop.bary[j * 3 + 2]];
    let X = 0, Y = 0, ok = true; for (let k = 0; k < 3; k++) { const v = I[t * 3 + k]; if (!Number.isFinite(cx[v])) ok = false; X += b[k] * cx[v]; Y += b[k] * cy[v]; }
    if (!ok) throw new Error('layOpening: a loop point off the chart');
    loopMN.push(elliptic(X, Y, 0, Ls));
    loopC.push(elliptic(op.loopChart[j * 2] - width / 2, op.loopChart[j * 2 + 1], ends[0], ends[1]));
  }
  const count = op.points.length, pos = new Float64Array(count * 3), flat = new Float64Array(count * 3), tri = new Int32Array(count), bary = new Float64Array(count * 3), gusset = new Float32Array(count * 2);
  const ease = (f: number) => { const x = Math.min(1, Math.max(0, (OPENING.easeFrom - f) / (OPENING.easeFrom - OPENING.easeTo))); return x * x * (3 - 2 * x); };
  const outside: V3[] = [];
  for (let j = 0; j < L; j++) { const t = loop.tri[j]; outside.push([0, 1, 2].map((k) => at(P, t, [loop.bary[j * 3], loop.bary[j * 3 + 1], loop.bary[j * 3 + 2]], k)) as V3); }
  for (let i = 0; i < count; i++) {
    const j = op.slot[i], f = op.fraction[i], e = loopMN[j], [X, Y] = fromElliptic(e.mu * f, e.nu, 0, Ls), h = lift(X, Y, outside[j]), w = ease(f);
    outside[j] = [0, 1, 2].map((k) => at(P, h.tri, h.bary, k)) as V3;
    tri[i] = h.tri; bary.set(h.bary, i * 3);
    for (let k = 0; k < 3; k++) { const fl = at(P, h.tri, h.bary, k), own = at(her, h.tri, h.bary, k); flat[i * 3 + k] = fl; pos[i * 3 + k] = fl + w * (own - fl); }
    const g = loopC[j], [gx, gy] = fromElliptic(g.mu * f, g.nu, ends[0], ends[1]);
    gusset[i * 2] = gx + width / 2; gusset[i * 2 + 1] = gy;
  }
  return { pos, flat, tri, bary, gusset };
}
