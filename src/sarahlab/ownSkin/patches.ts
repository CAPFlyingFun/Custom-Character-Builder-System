/**
 * OUR OWN SKIN'S FINER PARTS: HER NAVEL AND HER NIPPLES (Joshua, 2026-12-20, of the trunk's test piece: "missing the approved
 * bellybutton and nipples"; then "work on the remaining body parts as it will affect the clothing especially around the
 * opening, and bellybutton/nipples, but still keep it link it to the clothing visible slider for manual adjustments but leave
 * auto the default"). The trunk's grid is a centimetre and more a quad: her navel is a pit a centimetre across, her nipple a
 * bump half that, and the grid laid over them drew neither. So each is A PATCH OF ITS OWN SET INTO THE GRID:
 *  - TOPOLOGY (`insertPatch`): a block of the trunk's quads round the place (`half` quads each way: 4 x 4) is taken out; its
 *    edge (a loop of `8 half` points, the trunk's own) stays; inside it `rings` new loops of as many points, each a ring of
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

export const OWN_PATCH = Object.freeze({ navel: 7, nippleL: 8, nippleR: 9 } as const);
export type OwnPatchPart = (typeof OWN_PATCH)[keyof typeof OWN_PATCH];
export const OWN_PATCH_NAMES: Readonly<Record<number, string>> = Object.freeze({ 7: 'navel', 8: 'nippleL', 9: 'nippleR' });

/**
 * GAME TUNING (2026-12-20). `half`: the block's quads each way from its middle; `radii`: each ring's distance along her skin
 * from the middle (metres, innermost first; the patch's middle points at half the first) -- each held under 0.85 of the
 * loop's own distance that way; `bridge`: the radius of her skin bridged for the shape under cloth (under the loop's own
 * distance, so the loop is where it is under cloth too); `reach`: how far along her skin the polar chart is worked out.
 * MEASURED on her at 0%, her height over the bowl that fits her skin 1.5 to 4 cm out: her nipple 5.1 mm at its tip, 3.0 at 4
 * to 8 mm out, 1.7 at 8 to 12, 1.0 at 12 to 16, none past; her navel's floor 6.8 mm under it, 5.1, 3.2 and 1.1 mm the same
 * rings out. With five rings a share of the block's way out (to the 1.5th power, closer toward the middle), two of them fell in her nipple and her
 * navel's pit, and each was drawn a cone.
 */
const MM = 0.001;
export const PATCHES = Object.freeze({
  navel: Object.freeze({ half: 2, radii: Object.freeze([1.5, 3, 4.5, 6, 8, 11, 15].map((x) => x * MM)), shares: Object.freeze([0.62, 0.82]), bridge: 0.022, reach: 0.07 }),
  nipple: Object.freeze({ half: 2, radii: Object.freeze([1.5, 3, 4.5, 6, 8, 11, 15].map((x) => x * MM)), shares: Object.freeze([0.62, 0.82]), bridge: 0.026, reach: 0.08 }),
});

export interface OwnPatch {
  readonly part: OwnPatchPart;
  readonly kind: 'navel' | 'nipple';
  /** the trunk's ring and column at the block's middle */
  readonly ring: number; readonly col: number; readonly half: number;
  /** the block's edge, the trunk's own points, counter-clockwise in the trunk's chart from its lower-left corner */
  readonly loop: Uint32Array;
  /** the new rings, outermost first, each as many points as the loop, in its order */
  readonly rings: readonly Uint32Array[];
  /** the block's own inner points, kept as the patch's middle */
  readonly core: Uint32Array;
  /** each of the patch's points (rings and core), in order: how far out from the middle it is meant to be (metres, along her
   *  skin; an outer ring's minus its share of the loop's distance), and its way out in the trunk's chart (columns, rings: to the loop's square, `half` quads from the middle) */
  readonly points: Uint32Array;
  readonly radius: Float32Array;
  readonly dir: Float32Array;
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
    const kind = p.part === OWN_PATCH.navel ? 'navel' : 'nipple', h = PATCHES[kind].half, K = PATCHES[kind].radii.length + PATCHES[kind].shares.length;
    const r0 = p.ring - h, c0 = p.col - h, side = 2 * h;
    // the loop: along its bottom ring, up its right column, back along its top ring, down its left column
    const loopRC: [number, number][] = [];
    for (let k = 0; k < side; k++) loopRC.push([r0, c0 + k]);
    for (let k = 0; k < side; k++) loopRC.push([r0 + k, c0 + side]);
    for (let k = 0; k < side; k++) loopRC.push([r0 + side, c0 + side - k]);
    for (let k = 0; k < side; k++) loopRC.push([r0 + side - k, c0]);
    const loop = loopRC.map(([r, c]) => at2(r, c)), L = loop.length;
    const loopIndex = new Map<number, number>(); loop.forEach((v, k) => loopIndex.set(v, k));
    // the block's quads, taken out (found by their corners: all four in the block)
    const inBlock = new Set<number>();
    for (let r = r0; r <= r0 + side; r++) for (let c = c0; c <= c0 + side; c++) inBlock.add(at2(r, c));
    const core: number[] = [];
    for (let r = r0 + 1; r < r0 + side; r++) for (let c = c0 + 1; c < c0 + side; c++) core.push(at2(r, c));
    const kept: number[] = [], keptPart: number[] = [], block: number[][] = [];
    for (let q = 0; q < quads.length / 4; q++) {
      const four = quads.slice(q * 4, q * 4 + 4);
      if (four.every((v) => inBlock.has(v))) block.push(four); else { kept.push(...four); keptPart.push(quadPart[q]); }
    }
    if (block.length !== side * side) throw new Error(`insertPatches: the block at ring ${p.ring}, column ${p.col} is not whole (${block.length} quads)`);
    // the trunk laid the other way round (`fit.ts` turns a part over): its quads go (r, c), (r + 1, c), ...
    const b0 = block[0], flipped = ring[b0[1]] !== ring[b0[0]];
    quads = kept; quadPart = keptPart;
    // the new rings, outermost first
    // (a ring's distance: an inner ring's in metres, an outer ring's a share of the loop's distance, written as minus the share)
    const R = [...PATCHES[kind].radii, ...PATCHES[kind].shares.map((x) => -x)], rings: number[][] = [], pts: number[] = [], radius: number[] = [], dir: number[] = [];
    for (let k = 1; k <= K; k++) {
      const now: number[] = [];
      for (let j = 0; j < L; j++) {
        const v = part.length; part.push(p.part); ring.push(k); col.push(j); chartArr.push(NaN, NaN);
        const [r, c] = loopRC[j];
        now.push(v); pts.push(v); radius.push(R[K - k]); dir.push(c - p.col, r - p.ring);
      }
      rings.push(now);
    }
    // the core: the block's inner points, half the innermost ring's distance out (its middle at the middle)
    for (const v of core) {
      part[v] = p.part; ring[v] = K + 1; chartArr[v * 2] = NaN; chartArr[v * 2 + 1] = NaN;
      const dc = ((t.col[v] - p.col + N / 2) % N + N) % N - N / 2, dr = t.ring[v] - p.ring, sq = Math.max(Math.abs(dc), Math.abs(dr));
      pts.push(v); radius.push(sq ? R[0] * (sq / h) : 0); dir.push(sq ? (dc * h) / sq : 0, sq ? (dr * h) / sq : 0);
    }
    // the quads: the loop to the first ring, ring to ring, and the block's own drawn to the last ring
    const band = (out: number[], inner: number[]) => {
      for (let j = 0; j < L; j++) {
        const q = [out[j], out[(j + 1) % L], inner[(j + 1) % L], inner[j]];
        quads.push(...(flipped ? [q[0], q[3], q[2], q[1]] : q)); quadPart.push(p.part);
      }
    };
    band(loop, rings[0]);
    for (let k = 1; k < K; k++) band(rings[k - 1], rings[k]);
    const last = rings[K - 1];
    for (const four of block) { quads.push(...four.map((v) => (loopIndex.has(v) ? last[loopIndex.get(v)!] : v))); quadPart.push(p.part); }
    patches.push({
      part: p.part, kind, ring: p.ring, col: p.col, half: h, loop: Uint32Array.from(loop), rings: rings.map((r) => Uint32Array.from(r)), core: Uint32Array.from(core),
      points: Uint32Array.from(pts), radius: Float32Array.from(radius), dir: Float32Array.from(dir),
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
  const h = patch.half, r0 = patch.ring - h, c0 = patch.col - h, side = 2 * h, loopChart: [number, number][] = [];
  for (let k = 0; k < side; k++) loopChart.push([c0 + k, r0]);
  for (let k = 0; k < side; k++) loopChart.push([c0 + side, r0 + k]);
  for (let k = 0; k < side; k++) loopChart.push([c0 + side - k, r0 + side]);
  for (let k = 0; k < side; k++) loopChart.push([c0, r0 + side - k]);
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
  // each point: at its way out in the chart, the loop's distance and way round on her; out its own distance (held, in
  // proportion, under the first outer ring), or an outer ring's share of the loop's
  const cfg2 = PATCHES[patch.kind], rOut = cfg2.radii[cfg2.radii.length - 1], hold = cfg2.shares[0] - 0.08, rho = new Float32Array(count);
  for (let i = 0; i < count; i++) {
    const dc = patch.dir[i * 2], dr = patch.dir[i * 2 + 1], r = patch.radius[i];
    let X = 0, Y = 0;
    if (r !== 0) {
      const [D, W] = along(Math.atan2(dr, dc));
      const dist = r < 0 ? -r * D : Math.min(r, (hold * D * r) / rOut);
      X = dist * Math.cos(W); Y = dist * Math.sin(W); rho[i] = dist / (D || 1);
    }
    const hit = lift(X, Y);
    pos.set(hit.p, i * 3); tri[i] = hit.tri; bary.set(hit.bary, i * 3);
  }
  return { pos, tri, bary, rho };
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
