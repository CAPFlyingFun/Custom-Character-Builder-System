/**
 * HER LEGS' AND ARMS' CREASES IN RINGS A MILLIMETRE APART (Joshua, 2026-12-20, of the crease where each leg and each arm
 * leaves her trunk: "go with C, sorry… want it smoother" -- rings a millimetre apart across each crease and points a
 * millimetre apart along it, as under her breasts). Each leg's loop and each armscye already lies on her crease where she
 * has one (`anchors.ts` `OWN_ON_CREASE`); here, where it follows her crease (`follow`, read off the crease finder's bend):
 *  - THE LOOP IS MOVED ONTO HER TRUNK, `G` times how much it follows (along her skin, square to the line), and the stub's
 *    first ring is held `E` down the limb (`plain` where it follows none): the strip of quads between them is where the
 *    crease's rings go, and the crease itself is inside it. Her trunk's rows and the stub's rings are laid about them.
 *  - AN ISLAND OF RINGS (`insertBands`) in place of a run of that strip's quads (the loop's edges whose middle follows her
 *    crease `from` and more): her crease itself a line of points (`runSubs`' last: 16 a loop edge, some 1.2 mm apart), rings
 *    round it at 1 and 2 mm either side as many points, then 4, 7, 13 mm with half, a quarter, an eighth as many (each two
 *    rings joined by a band that halves its points: `patches.ts` `joinRun`), and the strip's own quads round the outside.
 *    Round each end of the line a ring turns in a cap (two edges), so every face is a quad and the rings end where her crease
 *    fades. Where a ring's points are, along it and across: `chartAt`.
 *  - ITS POINTS ARE WALKED ON HER from the line her loop was laid along (`walkOn`): a ring's offset across her skin is its
 *    offset, a millimetre to the millimetre.
 * Pure.
 */
import { SurfaceGrid } from '../gameSkin/surfaceGrid';
import { facingAt, walkOn, type HerSurface } from './creases';
import { joinRun } from './patches';
import { OWN_PART, type OwnTemplate } from './template';

type V3 = [number, number, number];
interface OnHerHit { p: V3; tri: number; u: number; v: number; w: number }
const sub = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const dot = (a: V3, b: V3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const unit = (a: V3): V3 => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };

export type BandLimb = 'legL' | 'legR' | 'armL' | 'armR';
export const BAND_LIMBS: readonly BandLimb[] = Object.freeze(['legL', 'legR', 'armL', 'armR'] as BandLimb[]);
/** An island's points' part, by its limb (its loop's stub is the limb's own part). */
export const OWN_BAND_PART = Object.freeze({ legL: 11, legR: 12, armL: 13, armR: 14 } as const);
export const LIMB_PART: Readonly<Record<BandLimb, number>> = Object.freeze({ legL: OWN_PART.legL, legR: OWN_PART.legR, armL: OWN_PART.armL, armR: OWN_PART.armR });
/** an island's part to its limb's own part */
export const BAND_LIMB_PART: Readonly<Record<number, number>> = Object.freeze({ 11: OWN_PART.legL, 12: OWN_PART.legR, 13: OWN_PART.armL, 14: OWN_PART.armR });
export const isBandPart = (p: number) => p >= 11 && p <= 14;

/**
 * GAME TUNING but where MEASURED. Metres. `G`: the loop moved onto her trunk where it follows her crease (her legs': 8 mm
 * since 2026-12-21, its rings onto her trunk 4, 3, 2.5 mm -- moved 24 mm for rings 13, 7, 4 mm, its moved loop's ends turned
 * sharply into the trunk's rows beside them and the briefs and the bike shorts were shaded in facets there, pictured; at 12 mm
 * fewer, at 8 fewer still and seated and squatting no worse, MEASURED; at 8 with rings 6, 4, 3 mm the first of them was 2 mm
 * inside the edge and two quads of its chart by the island's ends were not convex; her arms': the fold where her arm meets her chest is
 * 2 cm from her breast's outline, MEASURED 2026-12-20 -- moved 12 mm, the trunk's column between them was drawn to 1.9 mm and
 * her T-pose drew it out 4.2 times); `A` / `B`: each ring's offset onto her trunk and down the limb, outermost first. The stub's first ring stays where the
 * trunk laid it without the islands (`LimbCrease.reach`: 15 to 23 mm from her crease on her legs, 16 to 22 at her arms' folds,
 * MEASURED): held 24 mm down, as first tried, it stood level with the next ring of the column beside it at her arm's front
 * fold (1.8 mm from it; 4.85 times out in her T-pose) and sheared against the free ring beside it by her groin (folds
 * seated and squatting). So the limb's rings past 2 mm are spread between 2 mm and that first ring (`B` as if it were `Enom`
 * down); the trunk's are all scaled where the loop follows less. Its line ends `end` in from each end of the island (a third
 * of its length at the most).
 */
export const OWN_BANDS = Object.freeze({
  /** the limbs whose creases get islands. NOT HER ARMS: at her arms' folds the stub's first ring lay 13 to 16 mm ALONG her
   *  armscye (MEASURED 2026-12-20), and an island laid in that strip was sheared flat, 21 to 29 of its 1,328 triangles facing
   *  into her. Since the sleeve's first rings are walked square (`squareRings`, 2026-12-21) it fits -- 11 and 10 facing into her,
   *  posed no worse -- but at each island's two ends the tank's armhole drew a step and the crop tee a dent in her T-pose
   *  (pictured); with its rings 4, 3, 2.5 mm onto her trunk as her seat's, 14 and 10, a fold in her T-pose and one more
   *  squatting. Its islands are two loop edges long, beside the armscye's corners. */
  limbs: Object.freeze(['legL', 'legR'] as BandLimb[]),
  /** a loop's edges in an island: their middle follows her crease this much and more (`follow`) */
  from: 0.3,
  /** how far from a run held where it was laid (her crotch's, under her arm) the follow comes in (metres) */
  taper: 0.02,
  end: 0.01,
  /** a cap's middle point, its share of the ring's extension past the line's end further out */
  bulge: 0.25,
  /** the rings a millimetre apart: offsets at and under this are kept as they are on the limb's side */
  core: 0.002,
  Enom: 0.024,
  leg: Object.freeze({ G: 0.008, A: Object.freeze([0.004, 0.003, 0.0025, 0.002, 0.001]), B: Object.freeze([0.013, 0.007, 0.004, 0.002, 0.001]) }),
  arm: Object.freeze({ G: 0.008, A: Object.freeze([0.006, 0.004, 0.003, 0.002, 0.001]), B: Object.freeze([0.013, 0.007, 0.004, 0.002, 0.001]) }),
  /** each ring's place, from the island's edge (0) to its own lens (1): the edge, then the rings outermost first, the line */
  toward: Object.freeze([0, 0.45, 0.75, 0.9, 1, 1, 1]),
  /** each ring's points a loop edge along it (outermost first: the strip's own is 1) and round each end of the line */
  runSubs: Object.freeze([2, 4, 8, 16, 16]),
  capSubs: Object.freeze([2, 2, 2, 2, 2]),
});
export const bandParams = (limb: BandLimb) => (limb === 'legL' || limb === 'legR' ? OWN_BANDS.leg : OWN_BANDS.arm);

/**
 * A limb's crease as `anchors.ts` found it: the line its loop was laid along on her crease, closed, a point every couple of
 * millimetres (`line`, its running length `cum`, K + 1), how much the loop follows her crease at each of them (`follow`,
 * 0..1), each loop point's share along it (`shares`), and a point down the limb (`toward`).
 */
export interface LimbCrease {
  readonly limb: BandLimb;
  readonly line: Float64Array;
  readonly cum: Float64Array;
  readonly follow: Float64Array;
  readonly shares: Float64Array;
  readonly toward: V3;
  /** each loop point: how far down the limb (metres, across her skin) its stub's first ring is, as the trunk laid it */
  readonly reach: Float64Array;
  /** the loop's corners (indices): an island ends short of one (its stub's columns turn there) */
  readonly corners: readonly number[];
}

/** The line's place (on her skin), its way along and across (toward the limb), and the follow at a share along it. */
export function creaseFrame(c: LimbCrease, surface: HerSurface, grid: SurfaceGrid) {
  const K = c.follow.length, total = c.cum[K];
  const lineAt = (s: number): V3 => {
    const want = (((s % 1) + 1) % 1) * total; let k = 1; while (k < K && c.cum[k] < want) k++;
    const u = (want - c.cum[k - 1]) / Math.max(1e-12, c.cum[k] - c.cum[k - 1]), a = (k - 1) * 3, b = (k % K) * 3;
    return [c.line[a] + u * (c.line[b] - c.line[a]), c.line[a + 1] + u * (c.line[b + 1] - c.line[a + 1]), c.line[a + 2] + u * (c.line[b + 2] - c.line[a + 2])];
  };
  const followAt = (s: number): number => {
    const want = (((s % 1) + 1) % 1) * total; let k = 1; while (k < K && c.cum[k] < want) k++;
    const u = (want - c.cum[k - 1]) / Math.max(1e-12, c.cum[k] - c.cum[k - 1]);
    return c.follow[k - 1] + u * (c.follow[k % K] - c.follow[k - 1]);
  };
  const facing = (h: { tri: number; u: number; v: number; w: number }): V3 => {
    const I = surface.index, N = surface.normal, a = I[h.tri * 3], b = I[h.tri * 3 + 1], d = I[h.tri * 3 + 2];
    return unit([0, 1, 2].map((k) => h.u * N[a * 3 + k] + h.v * N[b * 3 + k] + h.w * N[d * 3 + k]) as V3);
  };
  const ds = 0.002 / total;
  /** the line at share s: its place on her skin, its way along, its way across toward the limb */
  const at = (s: number): { p: V3; along: V3; across: V3 } => {
    const q = lineAt(s), h = grid.closest(q[0], q[1], q[2], 0.05), p: V3 = h ? [h.x, h.y, h.z] : q;
    const along = unit(sub(lineAt(s + ds), lineAt(s - ds))), n = h ? facing(h) : ([0, 0, 1] as V3);
    let across = unit(cross(n, along)); if (dot(across, sub(c.toward, p)) < 0) across = [-across[0], -across[1], -across[2]];
    return { p, along, across };
  };
  return { at, followAt, total };
}

/** How far a loop point is moved onto her trunk, by how much it follows her crease. */
export function bandShift(limb: BandLimb, follow: number): number { return bandParams(limb).G * follow; }

export interface BandSpec {
  readonly limb: BandLimb;
  /** the loop's first edge in the island, and how many */
  readonly j0: number;
  readonly n: number;
}

/** The runs of a loop's edges whose middle follows her crease `OWN_BANDS.from` and more (two edges at the least). */
export function bandRuns(c: LimbCrease): BandSpec[] {
  if (!OWN_BANDS.limbs.includes(c.limb)) return [];
  const K = c.shares.length, total = c.cum[c.follow.length];
  const fAt = (s: number) => {
    const want = (((s % 1) + 1) % 1) * total, N = c.follow.length; let k = 1; while (k < N && c.cum[k] < want) k++;
    const u = (want - c.cum[k - 1]) / Math.max(1e-12, c.cum[k] - c.cum[k - 1]); return c.follow[k - 1] + u * (c.follow[k % N] - c.follow[k - 1]);
  };
  const mid = (j: number) => { let a = c.shares[j], b = c.shares[(j + 1) % K]; if (b < a) b += 1; return (a + b) / 2; };
  // (no island has a corner of the loop in it or at its end: there the stub's first ring lies 20 mm along the loop from its own
  // point, MEASURED at her groin's corner, and an island laid there folded on itself)
  const corner = new Set(c.corners.map((k) => ((k % K) + K) % K));
  const on = Array.from({ length: K }, (_, j) => fAt(mid(j)) >= OWN_BANDS.from && !corner.has(j) && !corner.has((j + 1) % K));
  if (on.every(Boolean)) throw new Error(`bandRuns: all of ${c.limb}'s loop follows her crease`);
  const out: BandSpec[] = [], first = on.findIndex((x, j) => !x && on[(j + 1) % K]);
  if (first < 0) return out;
  for (let j = (first + 1) % K, seen = 0; seen < K; ) {
    if (!on[j]) { j = (j + 1) % K; seen++; continue; }
    let n = 0; const j0 = j;
    while (on[j] && seen < K) { n++; j = (j + 1) % K; seen++; }
    if (n >= 2) out.push({ limb: c.limb, j0, n });
  }
  return out;
}

export interface OwnBand {
  readonly spec: BandSpec;
  readonly part: number;
  /** the island's edge, the strip's own points: its loop's points j0..j0+n, then its stub's first ring back from j0+n to j0 */
  readonly block: Uint32Array;
  /** its new points, and each one's place round the island (`beta`: 0..n along her trunk's side, n..n+1 the cap at its far
   *  end, n+1..2n+1 back along the limb's side, 2n+1..2n+2 the cap at its near end) and ring (`level`: 0 the strip's edge, 1..5
   *  its rings outermost first, 6 her crease's line; a join's point half way between its two rings) */
  readonly points: Uint32Array;
  readonly beta: Float32Array;
  readonly level: Float32Array;
}

/** A loop's stub's first ring, in its loop's order. */
export function stubRing(t: OwnTemplate, limb: BandLimb, ring = 1): number[] {
  const K = t.loops[limb].length, out = new Array<number>(K).fill(-1), part = LIMB_PART[limb];
  for (let v = 0; v < t.count; v++) if (t.part[v] === part && t.ring[v] === ring) out[t.col[v]] = v;
  if (out.some((v) => v < 0)) throw new Error(`stubRing: ${limb}'s ring ${ring} is not whole`);
  return out;
}

/**
 * The template with islands of rings set into its stubs' first strips (`OWN_BANDS`, the header). New points are added after
 * the template's own (none of whose numbers change); a per-point array of the template's (`chart`) is lengthened with NaN.
 */
export function insertBands<T extends OwnTemplate>(t: T, specs: readonly BandSpec[]): T & { readonly bands: readonly OwnBand[] } {
  const part = Array.from(t.part), ring = Array.from(t.ring), col = Array.from(t.col);
  let quads = Array.from(t.quads), quadPart = Array.from(t.quadPart);
  const RS = OWN_BANDS.runSubs, CS = OWN_BANDS.capSubs, LV = RS.length;
  const bands: OwnBand[] = [];
  for (const sp of specs) {
    const loop = t.loops[sp.limb], K = loop.length, r1 = stubRing(t, sp.limb), n = sp.n, bp = OWN_BAND_PART[sp.limb];
    if (n < 2 || n >= K) throw new Error(`insertBands: ${sp.limb} run of ${n}`);
    const at = (j: number) => ((j % K) + K) % K;
    const block = [...Array.from({ length: n + 1 }, (_, i) => loop[at(sp.j0 + i)]), ...Array.from({ length: n + 1 }, (_, i) => r1[at(sp.j0 + n - i)])];
    const L = 2 * n + 2, isCap = (j: number) => j === n || j === 2 * n + 1;
    // the strip's quads of the run, taken out (found by their corners), and which way round they were laid
    const want = new Map<string, number>();
    for (let i = 0; i < n; i++) { const j = at(sp.j0 + i); want.set([loop[j], loop[at(j + 1)], r1[at(j + 1)], r1[j]].slice().sort((a, b) => a - b).join(','), j); }
    let flipped: boolean | null = null;
    const kept: number[] = [], keptPart: number[] = [];
    for (let q = 0; q < quads.length / 4; q++) {
      const four = quads.slice(q * 4, q * 4 + 4), key = four.slice().sort((a, b) => a - b).join(',');
      const j = want.get(key);
      if (j === undefined) { kept.push(...four); keptPart.push(quadPart[q]); continue; }
      want.delete(key);
      if (flipped === null) { const a = four.indexOf(loop[j]); flipped = four[(a + 1) % 4] !== loop[at(j + 1)]; }
    }
    if (want.size) throw new Error(`insertBands: ${sp.limb}'s strip is not whole (${want.size} quads missing)`);
    quads = kept; quadPart = keptPart;
    const put = (q: number[]) => { quads.push(...(flipped ? [q[0], q[3], q[2], q[1]] : q)); quadPart.push(bp); };
    const pts: number[] = [], beta: number[] = [], level: number[] = [];
    const newPoint = (lv: number, b: number) => { const v = part.length; part.push(bp); ring.push(Math.round(lv * 2)); col.push(pts.length); pts.push(v); beta.push(b); level.push(lv); return v; };
    // ---- the rings, outermost first, each joined to the one outside it (as `patches.ts` `insertPatches`)
    let outer: number[] = block, outerSub = new Uint8Array(L).fill(1);
    const startsOf = (s: Uint8Array) => { const st = new Int32Array(L + 1); for (let j = 0; j < L; j++) st[j + 1] = st[j] + s[j]; return st; };
    const along = (ringPts: number[], st: Int32Array, j0: number, j1: number) => {
      const out: number[] = [], total = st[L];
      for (let j = j0; ; j = (j + 1) % L) { for (let q = st[j]; q < st[j + 1]; q++) out.push(ringPts[q]); if (j === j1) break; }
      out.push(ringPts[st[(j1 + 1) % L] % total]); return out;
    };
    for (let k = 1; k <= LV; k++) {
      const s = Uint8Array.from({ length: L }, (_, j) => (isCap(j) ? CS[k - 1] : RS[k - 1])), so = startsOf(outerSub), sn = startsOf(s);
      const now: number[] = [];
      for (let j = 0; j < L; j++) for (let q = 0; q < s[j]; q++) now.push(newPoint(k, j + q / s[j]));
      const kindOf = (j: number) => (s[j] === outerSub[j] ? 0 : s[j] === 2 * outerSub[j] ? 1 : outerSub[j] === 2 * s[j] ? -1 : NaN);
      const kinds = Array.from({ length: L }, (_, j) => kindOf(j));
      if (kinds.some((x) => Number.isNaN(x))) throw new Error(`insertBands: ring ${k} differs by more than twice along an edge`);
      const first = kinds.findIndex((x, j) => x !== kinds[(j + L - 1) % L]);
      const runs: [number, number, number][] = [];
      if (first < 0) runs.push([0, L - 1, kinds[0]]);
      else for (let j = first, m = 0; m < L; ) { let e = j; while (m + 1 < L && kinds[(e + 1) % L] === kinds[j]) { e = (e + 1) % L; m++; } runs.push([j, e, kinds[j]]); m++; j = (e + 1) % L; }
      for (const [j0, j1, kd] of runs) {
        const o = along(outer, so, j0, j1), q = along(now, sn, j0, j1);
        if (kd === 0) { for (let i = 0; i + 1 < o.length; i++) put([o[i], o[i + 1], q[i + 1], q[i]]); continue; }
        const fineOut = kd < 0, coarse = fineOut ? q : o, fine = fineOut ? o : q, fineSub = fineOut ? outerSub : s, fineB: number[] = [];
        for (let j = j0; ; j = (j + 1) % L) { for (let i = 0; i < fineSub[j]; i++) fineB.push(j + i / fineSub[j]); if (j === j1) break; }
        fineB.push(j1 + 1);
        const m = coarse.length - 1, these: number[] = [];
        if (m % 2) throw new Error(`insertBands: a join over ${m} edges`);
        for (let pp = 0; pp < m / 2; pp++) for (const oo of [1, 2, 3]) these.push(newPoint(k - 0.5, fineB[4 * pp + oo] % L));
        for (const qd of joinRun(coarse, fine, these, fineOut)) put(qd);
      }
      outer = now; outerSub = s;
    }
    // ---- her crease's line, and the innermost ring round it: along each side a quad a step, round each end a cap
    const M = RS[LV - 1] * n, line: number[] = [];
    for (let i = 0; i <= M; i++) line.push(newPoint(LV + 1, (i / M) * n));
    if (CS[LV - 1] !== 2) throw new Error('insertBands: the innermost ring turns round each end of the line in two edges');
    const st = startsOf(outerSub), T = (i: number) => outer[i], cB = st[n] + 1, l0 = st[n + 1], cA = st[2 * n + 1] + 1;
    for (let i = 0; i < M; i++) put([T(i), T(i + 1), line[i + 1], line[i]]);
    put([T(M), T(cB), T(l0), line[M]]);
    for (let i = 0; i < M; i++) put([T(l0 + i), T(l0 + i + 1), line[M - i - 1], line[M - i]]);
    put([T(l0 + M), T(cA), T(0), line[0]]);
    bands.push({ spec: sp, part: bp, block: Uint32Array.from(block), points: Uint32Array.from(pts), beta: Float32Array.from(beta), level: Float32Array.from(level) });
  }
  const added = part.length - t.count, chart = (t as { chart?: Float32Array }).chart;
  const extra: Record<string, unknown> = {};
  if (chart) { const c = new Float32Array(part.length * 2).fill(NaN); c.set(chart); extra.chart = c; }
  void added;
  return {
    ...t, ...extra, refined: undefined, count: part.length, part: Uint8Array.from(part), ring: Int16Array.from(ring), col: Int16Array.from(col),
    quads: Uint32Array.from(quads), quadPart: Uint8Array.from(quadPart), bands,
  };
}

/**
 * Where an island's point is, in the island's own chart: `x` metres along her crease's line from the island's first loop point
 * (its loop's points at their own lengths along it), `w` metres across her skin from it (negative onto her trunk).
 * `X(t)`: the length along the line from the island's first loop point to its loop point j0 + t (t fractional), `Lrun` the
 * island's whole length; `Tb(x)`, `Lb(x)`: how far onto her trunk its loop is there, and down the limb its stub's first ring.
 * A join's point (a level half way between two rings) is half way between its two rings' places.
 */
export function chartAt(limb: BandLimb, n: number, b: number, lv: number, X: (t: number) => number, Lrun: number, Tb: (x: number) => number, Lb: (x: number) => number): { x: number; w: number } {
  const i0 = Math.floor(lv), f = lv - i0;
  if (f > 1e-6) {
    const p = chartAt(limb, n, b, i0, X, Lrun, Tb, Lb), q = chartAt(limb, n, b, i0 + 1, X, Lrun, Tb, Lb);
    return { x: p.x + f * (q.x - p.x), w: p.w + f * (q.w - p.w) };
  }
  // the island's edge (the trunk's own points: straight between them), and each ring drawn from it toward its own lens shape
  // (`OWN_BANDS.toward`): drawn as its lens alone, a ring by an end of the island ran across the edge's steep first and last
  // sides, and the join's quads there were slivers turned over (MEASURED in the island's chart, 4 of 794)
  const edgeAt = (bb: number): { x: number; w: number } => {
    if (bb <= n) { const x = X(bb); return { x, w: -Tb(x) }; }
    if (bb >= n + 1 && bb <= 2 * n + 1) { const x = X(2 * n + 1 - bb); return { x, w: Lb(x) }; }
    const far = bb < n + 1, cc = far ? bb - n : bb - (2 * n + 1), x = far ? Lrun : 0;
    const w0 = far ? -Tb(x) : Lb(x), w1 = far ? Lb(x) : -Tb(x);
    return { x, w: w0 + cc * (w1 - w0) };
  };
  const mu = OWN_BANDS.toward[i0];
  if (mu < 1) {
    const e = edgeAt(b);
    if (mu <= 0) return e;
    const l = lensAt(limb, n, b, i0, X, Lrun, Tb, Lb);
    return { x: e.x + mu * (l.x - e.x), w: e.w + mu * (l.w - e.w) };
  }
  return lensAt(limb, n, b, i0, X, Lrun, Tb, Lb);
}

/** A ring's own shape: a lens about her crease's line, its runs `A` / `B` off it, round each end in a cap. */
function lensAt(limb: BandLimb, n: number, b: number, i0: number, X: (t: number) => number, Lrun: number, Tb: (x: number) => number, Lb: (x: number) => number): { x: number; w: number } {
  const P = bandParams(limb), Enom = OWN_BANDS.Enom, core = OWN_BANDS.core;
  const Aall = [P.G, ...P.A, 0], Ball = [Enom, ...P.B, 0];
  const bNom = Ball[i0], xA = Math.min(OWN_BANDS.end, Lrun / 3), c = (bNom / Enom) * xA, start = xA - c, end = Lrun - xA + c;
  const runX = (t: number) => start + (X(t) / Lrun) * (end - start);
  // onto her trunk: each ring's offset as the loop's own is there; down the limb: its first ring where it is, the rings past
  // 2 mm spread between 2 mm and it
  const trunkW = (x: number) => -(Aall[i0] / P.G) * Tb(x);
  const limbW = (x: number) => (i0 === 0 ? Lb(x) : Ball[i0] <= core ? Ball[i0] : core + ((Ball[i0] - core) * (Lb(x) - core)) / (Enom - core));
  if (b <= n) { const x = runX(b); return { x, w: trunkW(x) }; }
  if (b >= n + 1 && b <= 2 * n + 1) { const x = runX(2 * n + 1 - b); return { x, w: limbW(x) }; }
  // a cap: from the trunk's side round to the limb's (far end), or from the limb's round to the trunk's (near end)
  const far = b < n + 1, cc = far ? b - n : b - (2 * n + 1), th = cc * Math.PI;
  const x0 = far ? end : start, room = far ? Lrun - end : start, bulge = Math.min(OWN_BANDS.bulge * c, 0.9 * room);
  const w0 = far ? trunkW(x0) : limbW(x0), w1 = far ? limbW(x0) : trunkW(x0);
  return { x: x0 + (far ? 1 : -1) * bulge * Math.sin(th), w: w0 + ((w1 - w0) * (1 - Math.cos(th))) / 2 };
}

/**
 * An island's frame along her crease: the length along the line from its first loop point to its loop point j0 + t (`X`), its
 * whole length (`Lrun`), a length back to a share along the line (`toShare`) and to the loop's points (`uOf`, fractional), and
 * how much its loop is moved onto her trunk there (`F`: the follow, eased from none at the island's two ends over its line's
 * inset -- so the loop is moved inside an island alone, and the trunk's grid round it is as it was laid).
 */
export function islandFrame(c: LimbCrease, spec: BandSpec, fr: ReturnType<typeof creaseFrame>) {
  const { j0, n } = spec, K = c.shares.length, total = fr.total, s0 = c.shares[j0];
  const shareOf = (u: number) => { const k = Math.floor(u), f = u - k; const a = c.shares[((k % K) + K) % K]; let b = c.shares[(((k + 1) % K) + K) % K]; if (b < a) b += 1; let s = a + f * (b - a); if (s < s0 - 1e-9) s += 1; return s; };
  const X = (t: number) => (shareOf(j0 + t) - s0) * total, Lrun = X(n), xA = Math.min(OWN_BANDS.end, Lrun / 3);
  const toShare = (x: number) => s0 + x / total;
  const uOf = (x: number) => { if (x <= 0) return j0 + x / Math.max(1e-9, X(1)); if (x >= Lrun) return j0 + n + (x - Lrun) / Math.max(1e-9, Lrun - X(n - 1)); let t = 0; while (t < n - 1 && X(t + 1) < x) t++; return j0 + t + (x - X(t)) / Math.max(1e-9, X(t + 1) - X(t)); };
  const ease = (e: number) => { const u = Math.min(1, Math.max(0, e)); return u * u * (3 - 2 * u); };
  const F = (x: number) => fr.followAt(toShare(x)) * ease(x / xA) * ease((Lrun - x) / xA);
  return { X, Lrun, xA, toShare, uOf, F };
}

/** How far each of a limb's loop points is moved onto her trunk (metres): inside its islands alone (`islandFrame`). */
export function loopShifts(c: LimbCrease, specs: readonly BandSpec[], surface: HerSurface, grid: SurfaceGrid): Float64Array {
  const K = c.shares.length, out = new Float64Array(K), fr = creaseFrame(c, surface, grid);
  for (const sp of specs) {
    if (sp.limb !== c.limb) continue;
    const f = islandFrame(c, sp, fr);
    for (let t = 1; t < sp.n; t++) out[(sp.j0 + t) % K] = bandShift(c.limb, f.F(f.X(t)));
  }
  return out;
}

/** Whether a loop point is in one of a limb's islands (its ends too). */
export function inIsland(c: LimbCrease, specs: readonly BandSpec[], k: number): boolean {
  const K = c.shares.length;
  return specs.some((sp) => sp.limb === c.limb && (((k - sp.j0) % K) + K) % K <= sp.n);
}

/**
 * An island's points laid on her: each walked from her crease's line across her skin by its offset. Its edge is the trunk's
 * own points as they were laid (`at`: a point's place): down the limb its stub's first ring lies where it lies -- MEASURED
 * 2026-12-20, at her arms' folds 14 to 16 mm along her crease from its loop point for 16 to 22 mm in all -- so the island's
 * limb side is sheared as that ring is (each of its points moved along the line by its offset times the ring's slant there),
 * and its rings meet that edge. Returns each point's place, triangle and weights on it, and its place between its loop (0) and
 * its stub's first ring (1) round the loop: `u` (the loop's points, fractional), `a` (by length across), `ac` (where her
 * crease is between them, the same way).
 */
export function layBand(band: OwnBand, c: LimbCrease, surface: HerSurface, grid: SurfaceGrid, at: (v: number) => V3, t: OwnTemplate): { pos: Float64Array; tri: Int32Array; bary: Float64Array; u: Float32Array; a: Float32Array; ac: Float32Array } {
  const { limb, n, j0 } = band.spec, K = c.shares.length, fr = creaseFrame(c, surface, grid), I = islandFrame(c, band.spec, fr);
  const loop = t.loops[limb], r1 = stubRing(t, limb);
  // the stub's first ring at each of the island's loop points: how far across her crease, and its slant along it
  // (and its loop, moved onto her trunk: how far, as the edge between two of its points runs straight)
  const E1k: number[] = [], Sk: number[] = [], Tk: number[] = [];
  for (let i = 0; i <= n; i++) {
    const k = (j0 + i) % K, f = fr.at(c.shares[k]), d = sub(at(r1[k]), f.p), across = dot(d, f.across), along = dot(d, f.along);
    E1k.push(Math.max(OWN_BANDS.core * 2, across)); Sk.push(along / Math.max(OWN_BANDS.core * 2, across));
    Tk.push(Math.max(0, -dot(sub(at(loop[k]), f.p), f.across)));
  }
  const byT = (arr: number[], x: number) => { const u = Math.min(n, Math.max(0, I.uOf(x) - j0)), i = Math.min(n - 1, Math.floor(u)), g = u - i; return arr[i] + g * (arr[i + 1] - arr[i]); };
  const Tb = (x: number) => byT(Tk, x), Lb = (x: number) => byT(E1k, x), slant = (x: number) => byT(Sk, x);
  const m = band.points.length, pos = new Float64Array(m * 3), tri = new Int32Array(m), bary = new Float64Array(m * 3), U = new Float32Array(m), A = new Float32Array(m), AC = new Float32Array(m);
  const chart = (b: number, lv: number) => chartAt(limb, n, b, lv, I.X, I.Lrun, Tb, Lb);
  // ITS RINGS A MILLIMETRE APART, AND ITS LINE, WALKED FROM HER CREASE'S LINE ACROSS HER SKIN (to the millimetre); THE RINGS
  // OUTSIDE THEM ON THE STRAIGHT WAY ACROSS FROM ITS 2 MM RING TO ITS EDGE, AT THE SAME LENGTH ALONG HER CREASE, as far as in
  // the chart, put on her skin. Walked as well, the rings 4 to 13 mm off a line that turns sharply crossed one another, and
  // triangles of them faced into her (MEASURED 2026-12-20: 14 of the legs' 2,000 islands' triangles); drawn from its edge's
  // point of the same ring-place instead, by the island's near end a ring 2.7 mm off her crease in the chart lay 1.4 mm off it,
  // inside the 2 mm ring (3 triangles). The line itself turns no tighter than 2 mm.
  const CORE = OWN_BANDS.runSubs.length - 1, L2 = 2 * n + 2;
  const walked = (x: number, w: number): OnHerHit => {
    const xs = w > 0 ? x + (slant(x) * w * w) / Math.max(1e-6, Lb(x)) : x, f = fr.at(I.toShare(xs)), h = walkOn(surface, grid, f.p, f.across, f.along, w);
    return { p: [h.x, h.y, h.z], tri: h.tri, u: h.u, v: h.v, w: h.w };
  };
  const onSkin = (q: V3): OnHerHit => { const h = grid.closest(q[0], q[1], q[2], 0.03); return h ? { p: [h.x, h.y, h.z], tri: h.tri, u: h.u, v: h.v, w: h.w } : { p: q, tri: -1, u: 0, v: 0, w: 0 }; };
  const edge3 = (b: number): V3 => { const bb = ((b % L2) + L2) % L2, k = Math.floor(bb), g = bb - k, A3 = at(band.block[k]), B3 = at(band.block[(k + 1) % L2]); return [A3[0] + g * (B3[0] - A3[0]), A3[1] + g * (B3[1] - A3[1]), A3[2] + g * (B3[2] - A3[2])]; };
  // the island's edge at a length along her crease: its loop's side (trunk) or its first ring's side (limb), straight between points
  const side3 = (x: number, limbSide: boolean): V3 => { const u = Math.min(n, Math.max(0, I.uOf(x) - j0)), i = Math.min(n - 1, Math.floor(u)), g = u - i; return limbSide ? edge3(2 * n + 1 - i - g) : edge3(i + g); };
  const lens = (lv: number, x: number, limbSide: boolean) => chartAt(limb, n, limbSide ? n + 1 : 0, lv, I.X, I.Lrun, Tb, Lb).w * 0 + (limbSide ? limbAt(lv, x) : trunkAt(lv, x));
  const trunkAt = (lv: number, x: number) => { const P = bandParams(limb), Aall = [P.G, ...P.A, 0]; return -(Aall[lv] / P.G) * Tb(x); };
  const limbAt = (lv: number, x: number) => { const P = bandParams(limb), E = OWN_BANDS.Enom, cr = OWN_BANDS.core, Ball = [E, ...P.B, 0]; return lv === 0 ? Lb(x) : Ball[lv] <= cr ? Ball[lv] : cr + ((Ball[lv] - cr) * (Lb(x) - cr)) / (E - cr); };
  const placeInt = (b: number, lv: number): OnHerHit => {
    if (lv >= CORE) { const c = chart(b, lv); return walked(c.x, c.w); }
    if (lv <= 0) return onSkin(edge3(b));
    const c = chart(b, lv), limbSide = c.w > 0, w4 = lens(CORE, c.x, limbSide), wB = limbSide ? Lb(c.x) : -Tb(c.x);
    const q = walked(c.x, w4).p, e = side3(c.x, limbSide), f = Math.abs(wB - w4) > 1e-9 ? Math.min(1, Math.max(0, (c.w - w4) / (wB - w4))) : 0;
    return onSkin([q[0] + f * (e[0] - q[0]), q[1] + f * (e[1] - q[1]), q[2] + f * (e[2] - q[2])]);
  };
  for (let i = 0; i < m; i++) {
    const b = band.beta[i], lv = band.level[i], i0 = Math.floor(lv), g = lv - i0;
    const { x, w } = chart(b, lv);
    let h: OnHerHit;
    if (g < 1e-6) h = placeInt(b, i0);
    else if (i0 >= CORE) h = walked(x, w);
    else { const P0 = placeInt(b, i0).p, P1 = placeInt(b, i0 + 1).p; h = onSkin([P0[0] + g * (P1[0] - P0[0]), P0[1] + g * (P1[1] - P0[1]), P0[2] + g * (P1[2] - P0[2])]); }
    pos[i * 3] = h.p[0]; pos[i * 3 + 1] = h.p[1]; pos[i * 3 + 2] = h.p[2]; tri[i] = h.tri; bary[i * 3] = h.u; bary[i * 3 + 1] = h.v; bary[i * 3 + 2] = h.w;
    const shift = Tb(x), reach = Lb(x);
    U[i] = ((I.uOf(x) % K) + K) % K; A[i] = (w + shift) / (shift + reach); AC[i] = shift / (shift + reach);
  }
  return { pos, tri, bary, u: U, a: A, ac: AC };
}

/**
 * WHERE A POINT LIES IN THE TRUNK'S OWN CHART AS THE TRUNK LAY BEFORE THE ISLANDS (`natural`: the plain template laid
 * without them): its column and its ring, read off the plain trunk's quad nearest it (its triangles, a corner's column
 * unwrapped beside the first's). An island moves its loop up to 24 mm onto her trunk, and her trunk's rows over it are laid
 * closer about it: a garment's edge set by the trunk's rings there (a high-cut bottom's at her seat) went up with them, in a
 * step at each end of the island (pictured 2026-12-20, the high-cut bottom and the briefs from behind). Read here, a point
 * of the island on her trunk's side of her crease, the moved loop and the trunk's rows about them are where they lie on her,
 * as the trunk had them. `near` (metres): the plain trunk's quads looked in are those with a corner within it of a point asked.
 */
export function naturalChart(plain: OwnTemplate, natural: ArrayLike<number>, query: ArrayLike<number>, near = 0.1): Float32Array {
  const N = plain.plan.columns, nq = query.length / 3, out = new Float32Array(nq * 2).fill(NaN);
  const P = (a: ArrayLike<number>, v: number): V3 => [a[v * 3], a[v * 3 + 1], a[v * 3 + 2]];
  // the plain trunk's quads near any point asked (all four corners the trunk's own: not the strips to the stubs, the gusset)
  const lo: V3 = [Infinity, Infinity, Infinity], hi: V3 = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i < nq; i++) for (let k = 0; k < 3; k++) { lo[k] = Math.min(lo[k], query[i * 3 + k] - near); hi[k] = Math.max(hi[k], query[i * 3 + k] + near); }
  const tris: [number, number, number][] = [];
  for (let q = 0; q < plain.quads.length; q += 4) {
    const f = [plain.quads[q], plain.quads[q + 1], plain.quads[q + 2], plain.quads[q + 3]];
    if (!f.every((v) => plain.part[v] === OWN_PART.trunk)) continue;
    if (!f.some((v) => { const p = P(natural, v); return p.every((x, k) => x >= lo[k] && x <= hi[k]); })) continue;
    tris.push([f[0], f[1], f[2]], [f[0], f[2], f[3]]);
  }
  // the nearest point of a triangle to p, as its three shares (Ericson, Real-Time Collision Detection 5.1.5)
  const nearestOn = (p: V3, a: V3, b: V3, c: V3): [number, number, number] => {
    const ab = sub(b, a), ac = sub(c, a), ap = sub(p, a), d1 = dot(ab, ap), d2 = dot(ac, ap);
    if (d1 <= 0 && d2 <= 0) return [1, 0, 0];
    const bp = sub(p, b), d3 = dot(ab, bp), d4 = dot(ac, bp);
    if (d3 >= 0 && d4 <= d3) return [0, 1, 0];
    const vc = d1 * d4 - d3 * d2;
    if (vc <= 0 && d1 >= 0 && d3 <= 0) { const v = d1 / (d1 - d3); return [1 - v, v, 0]; }
    const cp = sub(p, c), d5 = dot(ab, cp), d6 = dot(ac, cp);
    if (d6 >= 0 && d5 <= d6) return [0, 0, 1];
    const vb = d5 * d2 - d1 * d6;
    if (vb <= 0 && d2 >= 0 && d6 <= 0) { const w = d2 / (d2 - d6); return [1 - w, 0, w]; }
    const va = d3 * d6 - d5 * d4;
    if (va <= 0 && d4 - d3 >= 0 && d5 - d6 >= 0) { const w = (d4 - d3) / (d4 - d3 + (d5 - d6)); return [0, 1 - w, w]; }
    const den = 1 / (va + vb + vc), v = vb * den, w = vc * den;
    return [1 - v - w, v, w];
  };
  for (let i = 0; i < nq; i++) {
    const p = P(query, i);
    let best = Infinity, at: [number, number] = [NaN, NaN];
    for (const [a, b, c] of tris) {
      const A = P(natural, a), B = P(natural, b), C = P(natural, c), s = nearestOn(p, A, B, C);
      const x: V3 = [s[0] * A[0] + s[1] * B[0] + s[2] * C[0], s[0] * A[1] + s[1] * B[1] + s[2] * C[1], s[0] * A[2] + s[1] * B[2] + s[2] * C[2]];
      const d = (x[0] - p[0]) ** 2 + (x[1] - p[1]) ** 2 + (x[2] - p[2]) ** 2;
      if (d >= best) continue;
      best = d;
      const c0 = plain.col[a], col = (v: number) => { let x = plain.col[v]; while (x - c0 > N / 2) x -= N; while (c0 - x > N / 2) x += N; return x; };
      at = [s[0] * c0 + s[1] * col(b) + s[2] * col(c), s[0] * plain.ring[a] + s[1] * plain.ring[b] + s[2] * plain.ring[c]];
    }
    out[i * 2] = ((at[0] % N) + N) % N; out[i * 2 + 1] = at[1];
  }
  return out;
}

/**
 * HOW A STUB'S FIRST RINGS ARE LAID SQUARE (`squareRings`, `squareShare`). GAME TUNING but where MEASURED, each tried on her
 * at 0% (2026-12-21; an arm's triangles facing into her at rest, and posed: an edge's length over its own at most and folds,
 * standing, T-pose, seated, squatting):
 * - `rings` 3: one (fully square), 6 and 5 facing into her, a fold more squatting; two, 9 and 3 and two folds more; four, 5
 *   and 11 and the fold standing back. Ring r is (rings + 1 - r) / (rings + 1) of the way to square.
 * - `top` 0, `beside` 0.5: over the top of her shoulder none of it, and half of it at the two points beside -- at her
 *   shoulder's back corner half of it turned a quad over in her T-pose (her trunk's ring 31 against the arm's first ring).
 * - `under` 0.5 at the front and back corners of her armpit: all of it, 3 mm diagonals there drawn out 5.2 times in her
 *   T-pose; none of it, 7 and 6 facing into her and the fold standing back.
 * - `even` 2 rounds along each ring (each point halfway to the middle of its neighbours, along the ring): without, the corner
 *   of her armpit's columns crowded (3.0 mm from one ring's point to the next ring's neighbour) and drew out 5.1 times in
 *   her T-pose; with, 3.57 at the most, as before.
 */
export const OWN_SQUARE = Object.freeze({ rings: 3, top: 0, beside: 0.5, under: 0.5, even: 2 });

/**
 * A STUB'S FIRST RINGS SQUARE ACROSS FROM ITS LOOP (Joshua, 2026-12-20: "self fix any issues you see"). Laid as a membrane, a
 * stub's columns run straight down its limb and its rings follow its loop down them: unrolled round her arm (an angle round
 * it, a height down it), the rings are the loop moved straight down. Where the loop runs steeply down beside the columns --
 * the front and back of her armpit, where her armscye dips in a U 45 mm deep from its corners to the hollow of her armpit --
 * a ring moved straight down lies along the loop, 1 to 7 mm across it where it is 15 to 18 mm down (MEASURED 2026-12-20, her
 * 0%): each strip a sliver, turned over under her arm (7 of each arm's 432 triangles facing into her), the fold at the front
 * corner of her right armpit standing. So each of a stub's first `rings` rings is walked straight across her skin from its
 * loop point, square to the loop there (`walkOn`, in the plane across the loop's way at the point), as far as its own column
 * runs to that ring as laid; ring r is (rings + 1 - r) / (rings + 1) of the way from where it was laid to there, times
 * `share(k)`. Under the U and over her shoulder, where her loop runs level, the walk is the column as laid. TRIED FIRST: the
 * point of the stub as laid (read in its own grid) square across from the loop at its first ring's distance -- under her arm
 * that point is past the second ring as laid (its distance there is mostly along the loop), the second and third rings stayed
 * behind it and turned over (MEASURED 2026-12-21: 10 and 8 triangles facing into her), and at the front corner it was
 * found in the next columns over, past their own first ring. `surface` and `grid`: the skin the stub is laid on (an arm's,
 * her arm's own: `fit.ts`). Pure but for her skin.
 */
export function squareRings(t: OwnTemplate, limb: BandLimb, pos: ArrayLike<number>, surface: HerSurface, grid: SurfaceGrid, rings = OWN_SQUARE.rings, share: (k: number) => number = () => 1): Float64Array[] {
  const loop = t.loops[limb], K = loop.length, R = limb === 'armL' || limb === 'armR' ? t.plan.armRings : t.plan.legRings;
  const P = (v: number): V3 => [pos[v * 3], pos[v * 3 + 1], pos[v * 3 + 2]];
  const rows: V3[][] = [Array.from(loop, P)];
  for (let r = 1; r <= Math.min(R, rings); r++) rows.push(stubRing(t, limb, r).map(P));
  const out: Float64Array[] = rows.slice(1).map(() => new Float64Array(K * 3));
  for (let k = 0; k < K; k++) {
    const L = rows[0][k], T = unit(sub(rows[0][(k + 1) % K], rows[0][(k - 1 + K) % K]));
    // (toward the stub, square to the loop on her skin: her facing there across the loop's way, turned the way its column
    // runs -- the column itself, less its share along the loop, is little more than noise where it runs along the loop)
    const h = grid.closest(L[0], L[1], L[2], 0.05), n = h ? facingAt(surface, h) : unit(cross(T, sub(rows[1][k], L)));
    const down = sub(rows[rows.length - 1][k], L);
    let across = unit(cross(n, T)); if (dot(across, down) < 0) across = [-across[0], -across[1], -across[2]];
    let run = 0;
    for (let r = 1; r < rows.length; r++) {
      run += Math.hypot(...sub(rows[r][k], rows[r - 1][k]));
      const w = walkOn(surface, grid, L, across, T, run), f = (share(k) * (rows.length - r)) / rows.length, o = rows[r][k];
      out[r - 1].set([o[0] + f * (w.x - o[0]), o[1] + f * (w.y - o[1]), o[2] + f * (w.z - o[2])], k * 3);
    }
  }
  // (each ring evened along itself, its points toward the middle of their neighbours along the ring's way there)
  for (let round = 0; round < OWN_SQUARE.even; round++) for (const ring of out) {
    const was = Float64Array.from(ring);
    for (let k = 0; k < K; k++) {
      const a: V3 = [was[((k - 1 + K) % K) * 3], was[((k - 1 + K) % K) * 3 + 1], was[((k - 1 + K) % K) * 3 + 2]], b: V3 = [was[((k + 1) % K) * 3], was[((k + 1) % K) * 3 + 1], was[((k + 1) % K) * 3 + 2]];
      const p: V3 = [was[k * 3], was[k * 3 + 1], was[k * 3 + 2]], m: V3 = [(a[0] + b[0]) / 2 - p[0], (a[1] + b[1]) / 2 - p[1], (a[2] + b[2]) / 2 - p[2]], tg = unit(sub(b, a)), f = 0.5 * dot(m, tg);
      ring.set([p[0] + tg[0] * f, p[1] + tg[1] * f, p[2] + tg[2] * f], k * 3);
    }
  }
  return out;
}

/**
 * How much of each loop point's rings are laid square (`squareRings`, `OWN_SQUARE`): a leg's all of them; an arm's all of them
 * under her arm and down the front and back of her armpit, half at its two corners there, none over the top of her shoulder
 * (half at the two points beside it): there her armscye arcs round her shoulder and runs level, its rings as laid are square to
 * it already, and squared across its arc they drew together, 1.1 to 4.7 mm apart where they are 15 to 25 (MEASURED 2026-12-20).
 */
export function squareShare(t: OwnTemplate, limb: BandLimb): (k: number) => number {
  if (limb === 'legL' || limb === 'legR') return () => 1;
  const dc = t.plan.armColumns, dr = t.plan.armRows[1] - t.plan.armRows[0], top0 = dc + dr, top1 = 2 * dc + dr, S = OWN_SQUARE;
  return (k) => (k >= top0 && k <= top1 ? S.top : k === top0 - 1 || k === top1 + 1 ? S.beside : k === 0 || k === dc ? S.under : 1);
}
