/**
 * OUR OWN SKIN'S PICTURE LAYOUT, BY ITS PARTS (2026-12-23, Joshua of the flecks on her leggings drawn onto our skin: "Looks
 * good now, keep working"). xatlas laid our skin out in some 9,000 pieces whatever it was asked (MEASURED: its trunk's
 * 70,804 triangles in 2,461 pieces at a cost of 8 and of 32, her head's in 1,055 to 1,125 at 0.5, 8 and 1000) -- on a skin
 * this fine it gives up on its pieces and lays them a few triangles at a time -- and every piece's edge is a seam where what
 * she wears, drawn onto it, takes copies and patches (`seams.ts`) and shows flecks. Our skin knows its own parts, so its
 * pieces are its parts:
 *
 *  - A PIECE A PART (`ownChartOf`): her trunk with her breasts and navel, each arm, each leg with its foot, forefoot and the
 *    island under her seat on its side, her crotch with her opening, her head with her neck, eyes, nose and lips, each ear,
 *    each nostril, her mouth's pocket, each palm, each finger, each thumb, each toe. A triangle is the piece most of its
 *    corners are, and a triangle the pieces round it all disagree with goes with them (`settle`).
 *  - EACH PIECE MADE A DISK: its edges where it meets another piece joined by the shortest way along its own skin, where a
 *    seam is least seen (`SEAM`: down her back's middle, up the back of her head, down the inner side of a limb); an edge it
 *    shares with a finger, a toe, an ear, a nostril or her mouth, or with nothing (her opening's split), left a hole in it.
 *  - LAID FLAT AS ITS OWN SHAPE IS, ITS ANGLES KEPT (least-squares conformal maps, Lévy et al. 2002: each triangle's own map
 *    as near a turn and a scale as can be, solved by conjugate gradients); where it is squeezed past `STRETCH` against the
 *    piece as a whole, cut again from its edge to its most squeezed place, at most `STRETCH.cuts` times.
 *  - EVERY PIECE AT ONE SIZE (pixels a metre the same all over her), turned to its smallest box and packed on shelves.
 *
 * Pure: points, facing and triangles in; each drawn point's place, its picture's place (0..1, as xatlas gave it) and its
 * triangles out.
 */

export type V3 = [number, number, number];

/**
 * Which piece a place is in, by its part, its column and its ring (`template.ts`: `OWN_PART`, a hand's and a toe's columns),
 * and for her opening which side of her split its column is (`side`, ±1: `openingSides`). Her trunk is two pieces, her front
 * and her back, parted down her sides (laid as one, cut down her back, its shoulders lay over one another: MEASURED, 22,888
 * pixels of the picture under two of its triangles); her lips two, upper and lower, parted along the seam of her lips, and
 * her opening two, either side of her split -- a slit inside a piece, its two sides at one place, lay over itself.
 */
export function ownChartOf(part: number, col: number, ring = 0, side = 0): number {
  switch (part) {
    case 1: return col < TRUNK_SIDE[0] || col >= TRUNK_SIDE[1] ? CHART.trunk : CHART.back;
    case 7: case 8: case 9: return CHART.trunk;
    case 24: return ring < 0 ? CHART.head : ring >= LIP_SEAM_ROW ? CHART.lipUpper : CHART.lipLower;
    case 2: return CHART.armL; case 3: return CHART.armR;
    case 4: case 11: case 15: return CHART.legL;
    case 5: case 12: case 16: return CHART.legR;
    case 6: return CHART.crotch;
    case 10: return side < 0 ? CHART.openingR : CHART.openingL;
    case 19: case 20: case 21: case 22: case 23: return CHART.head;
    case 25: return CHART.earL; case 26: return CHART.earR; case 27: return CHART.nostrilL; case 28: return CHART.nostrilR;
    case 31: return CHART.mouth;
    case 17: case 18: {
      const base = part === 17 ? CHART.fingersL : CHART.fingersR;
      if (col < 24) return part === 17 ? CHART.palmL : CHART.palmR;
      if (col < 48) return base + Math.floor((col - 24) / 6);
      if (col < 60) return base + 4;
      return base + Math.min(4, col - 60);
    }
    case 29: case 30: {
      if (col < 30) return part === 29 ? CHART.legL : CHART.legR;
      const base = part === 29 ? CHART.toesL : CHART.toesR;
      if (col < 44 || col >= 100) return base;
      return base + 1 + Math.min(3, Math.floor((col - 44) / 4));
    }
    default: return -1;
  }
}

/** Her trunk's columns (56 round her, 0 her front's middle, 14 her left side): her back from TRUNK_SIDE[0] to before [1]. */
export const TRUNK_SIDE = [14, 42] as const;
/** Her lips' row on the seam of her lips (`template.ts` `HeadPlan.mouth`): her upper lip from it up. */
export const LIP_SEAM_ROW = 18;
/** Each of her opening's columns' side of her split: +1 her left (x over her middle), -1 her right, by its points' mean. */
export function openingSides(part: ArrayLike<number>, col: ArrayLike<number>, pos: ArrayLike<number>): Map<number, number> {
  const sum = new Map<number, [number, number]>();
  for (let v = 0; v < part.length; v++) if (part[v] === 10) { const s = sum.get(col[v]) ?? [0, 0]; s[0] += pos[v * 3]; s[1]++; sum.set(col[v], s); }
  return new Map([...sum].map(([c, [x, k]]) => [c, x / k >= 0 ? 1 : -1]));
}
export const CHART = Object.freeze({ trunk: 1, armL: 2, armR: 3, legL: 4, legR: 5, crotch: 6, back: 7, openingL: 8, openingR: 9, lipUpper: 10, lipLower: 11, head: 20, earL: 25, earR: 26, nostrilL: 27, nostrilR: 28, mouth: 31, palmL: 40, palmR: 41, fingersL: 100, fingersR: 110, toesL: 120, toesR: 130 });

/** Pieces whose edge on another piece is a hole in that piece (each is laid apart, its own disk). */
export function holeChart(c: number): boolean {
  return (c >= 100 && c < 140) || c === CHART.earL || c === CHART.earR || c === CHART.nostrilL || c === CHART.nostrilR || c === CHART.mouth;
}

/**
 * Where a seam is least seen: a multiplier of a place's share of a seam's length, by its facing and place against its piece's
 * middle (GAME TUNING): her trunk and her head down their backs' middles, a limb down its inner side (the side facing her
 * middle), a finger and a toe and the rest by length alone.
 */
export const SEAM = Object.freeze({ back: 3, middle: 4, middleWidth: 0.12, inner: 3 });
export function seamCost(chart: number, middle: V3, p: V3, n: V3): number {
  if (chart === CHART.trunk || chart === CHART.head) return 1 + (SEAM.back * (1 + n[2])) / 2 + SEAM.middle * Math.min(1, Math.abs(p[0] - middle[0]) / SEAM.middleWidth);
  if (chart >= CHART.armL && chart <= CHART.legR) { const s = middle[0] >= 0 ? 1 : -1; return 1 + (SEAM.inner * (1 + n[0] * s)) / 2; }
  return 1;
}

/** A piece cut again where it is squeezed (GAME TUNING): its area-weighted `low` quantile of each triangle's area against the
 * piece's as a whole under `least`, or its `high` quantile over `most` times its `low`, at most `cuts` times. */
/** A piece open at one end is long (and cut along its length) when its furthest point is `LONG` times its open end's
 * radius from it (GAME TUNING). */
export const LONG = 1.5;
export const STRETCH = Object.freeze({ low: 0.01, high: 0.99, least: 0.12, spread: 30, cuts: 6 });

/** The solver: conjugate gradients to a residual of `tol` of its first, at most `iterations`. */
export const SOLVE = Object.freeze({ tol: 1e-7, iterations: 40000 });
/**
 * A piece that lies over itself: more than `most` of its triangles' pairs crossing by more than `tol` metres (`overlapsOf`;
 * 0.05 mm, a twentieth of a pixel at 1,170 a metre: told exactly, 705 single triangles were peeled off, most where a fold of
 * our skin lies over the skin beside it by a hair). Its holes are joined to its edge first, then one cut from its edge to where it lies over itself furthest
 * from that edge (`cuts` 2: a small piece round a saddle point of her skin, whose angles add up to more than a turn, lies
 * over itself however little it is squeezed, and a cut through that point opens it; cutting on in a large piece, up to six
 * times, MEASURED, left it as much over itself -- a cut's tip in a saddle of her skin, her thumb's root or under her ear,
 * folds the cut's two sides over each other wherever the cut ends); then what of it still lies over itself, and `rings` rings of
 * triangles round that, is PEELED OFF as pieces of their own, laid flat again, up to `depth` times (`peel`). The rest keeps
 * its place: taking triangles away can lay nothing over anything. GAME TUNING.
 */
export const OVERLAP = Object.freeze({ most: 0, tol: 5e-5, cuts: 2, rings: 1, depth: 8 });

/**
 * Where a piece laid flat lies over itself: each two of its triangles whose insides cross (by their separating axes, so a
 * triangle beside another on its edge or its corner is not over it, and one turned over onto its neighbour is), counted, and
 * those triangles; two that cross by no more than `tol` on some axis are not counted. (Told first on a grid of cells, it missed slivers smaller than a cell between two cells' middles, which
 * the picture's pixels still found: MEASURED, 85 pixels under two triangles.)
 */
export function overlapsOf(tri: ArrayLike<number>, U: ArrayLike<number>, tol = 0): { cells: number; tris: number[] } {
  const T = tri.length / 3;
  if (!T) return { cells: 0, tris: [] };
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity, edge = 0;
  for (let k = 0; k < U.length; k += 2) { x0 = Math.min(x0, U[k]); x1 = Math.max(x1, U[k]); y0 = Math.min(y0, U[k + 1]); y1 = Math.max(y1, U[k + 1]); }
  const bx = new Float64Array(T * 4);
  for (let t = 0; t < T; t++) {
    const a = tri[t * 3], b = tri[t * 3 + 1], c = tri[t * 3 + 2];
    bx[t * 4] = Math.min(U[a * 2], U[b * 2], U[c * 2]); bx[t * 4 + 1] = Math.min(U[a * 2 + 1], U[b * 2 + 1], U[c * 2 + 1]);
    bx[t * 4 + 2] = Math.max(U[a * 2], U[b * 2], U[c * 2]); bx[t * 4 + 3] = Math.max(U[a * 2 + 1], U[b * 2 + 1], U[c * 2 + 1]);
    edge += Math.max(bx[t * 4 + 2] - bx[t * 4], bx[t * 4 + 3] - bx[t * 4 + 1]);
  }
  const size = Math.max(1e-12, (edge / T) * 2), nx = Math.min(4096, Math.ceil((x1 - x0) / size) + 1), ny = Math.min(4096, Math.ceil((y1 - y0) / size) + 1);
  const sx = nx / Math.max(1e-12, x1 - x0 + 1e-12), sy = ny / Math.max(1e-12, y1 - y0 + 1e-12);
  const bins = new Map<number, number[]>();
  for (let t = 0; t < T; t++) {
    const i0 = Math.min(nx - 1, Math.floor((bx[t * 4] - x0) * sx)), i1 = Math.min(nx - 1, Math.floor((bx[t * 4 + 2] - x0) * sx));
    const j0 = Math.min(ny - 1, Math.floor((bx[t * 4 + 1] - y0) * sy)), j1 = Math.min(ny - 1, Math.floor((bx[t * 4 + 3] - y0) * sy));
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const k = j * nx + i; (bins.get(k) ?? bins.set(k, []).get(k)!).push(t); }
  }
  const eps = size * 1e-9, P = [0, 0, 0, 0, 0, 0], Q = [0, 0, 0, 0, 0, 0];
  const load = (t: number, o: number[]) => { for (let c = 0; c < 3; c++) { const v = tri[t * 3 + c]; o[c * 2] = U[v * 2]; o[c * 2 + 1] = U[v * 2 + 1]; } };
  // a separating axis among either triangle's edges' normals
  const apart = (A: number[], B: number[]): boolean => {
    for (const S of [A, B]) for (let e = 0; e < 3; e++) {
      const ax = -(S[((e + 1) % 3) * 2 + 1] - S[e * 2 + 1]), ay = S[((e + 1) % 3) * 2] - S[e * 2];
      let a0 = Infinity, a1 = -Infinity, b0 = Infinity, b1 = -Infinity;
      for (let c = 0; c < 3; c++) { const pa = A[c * 2] * ax + A[c * 2 + 1] * ay, pb = B[c * 2] * ax + B[c * 2 + 1] * ay; a0 = Math.min(a0, pa); a1 = Math.max(a1, pa); b0 = Math.min(b0, pb); b1 = Math.max(b1, pb); }
      const l = Math.hypot(ax, ay) * (eps + tol);
      if (a1 <= b0 + l || b1 <= a0 + l) return true;
    }
    return false;
  };
  const seen = new Set<number>(), hit = new Set<number>(); let cells = 0;
  for (const ts of bins.values()) for (let i = 0; i < ts.length; i++) for (let j = i + 1; j < ts.length; j++) {
    const a = ts[i], b = ts[j], key = a < b ? a * T + b : b * T + a;
    if (bx[a * 4] >= bx[b * 4 + 2] || bx[b * 4] >= bx[a * 4 + 2] || bx[a * 4 + 1] >= bx[b * 4 + 3] || bx[b * 4 + 1] >= bx[a * 4 + 3]) continue;
    if (seen.has(key)) continue; seen.add(key);
    load(a, P); load(b, Q);
    if (apart(P, Q)) continue;
    cells++; hit.add(a); hit.add(b);
  }
  return { cells, tris: [...hit] };
}

export interface OwnLayoutInput {
  pos: ArrayLike<number>;
  normal: ArrayLike<number>;
  index: ArrayLike<number>;
  /** Each place's piece (`ownChartOf`). */
  chartOfPlace: ArrayLike<number>;
  side: number;
  padding: number;
  log?: (s: string) => void;
}
export interface OwnLayout {
  /** Each drawn point's place. */
  old: Uint32Array;
  /** Each drawn point's place in the picture, 0..1. */
  uv: Float32Array;
  /** Triangles over the drawn points. */
  index: Uint32Array;
  pieces: number;
  flipped: number;
  /** Pixels a metre. */
  ppm: number;
  report: { chart: number; triangles: number; loops: number; holes: number; cuts: number; flipped: number; low: number; high: number; iterations: number; overlap: number }[];
}

/** What of a piece laid flat lies over itself, and `rings` rings round it, taken off as pieces of their own; the rest as it lies. */
function peel(f: Flat, rings: number, single = false): { rest: Flat | null; out: Piece[] } {
  const ov = overlapsOf(f.tri, f.uv, OVERLAP.tol);
  if (ov.cells <= OVERLAP.most) return { rest: f, out: [] };
  const T = f.tri.length / 3, n = f.place.length, off = new Uint8Array(T);
  for (const t of ov.tris) off[t] = 1;
  const trisOf: number[][] = Array.from({ length: n }, () => []);
  for (let t = 0; t < T; t++) for (let c = 0; c < 3; c++) trisOf[f.tri[t * 3 + c]].push(t);
  for (let r = 0; r < rings; r++) {
    const touch = new Uint8Array(n); for (let t = 0; t < T; t++) if (off[t]) for (let c = 0; c < 3; c++) touch[f.tri[t * 3 + c]] = 1;
    for (let v = 0; v < n; v++) if (touch[v]) for (const t of trisOf[v]) off[t] = 1;
  }
  // the rest, its points as they lie
  const keep = new Int32Array(n).fill(-1), place: number[] = [], uv: number[] = [], tri: number[] = [];
  for (let t = 0; t < T; t++) if (!off[t]) for (let c = 0; c < 3; c++) { const v = f.tri[t * 3 + c]; if (keep[v] < 0) { keep[v] = place.length; place.push(f.place[v]); uv.push(f.uv[v * 2], f.uv[v * 2 + 1]); } tri.push(keep[v]); }
  const rest: Flat | null = tri.length ? { place: Int32Array.from(place), tri: Int32Array.from(tri), uv: Float64Array.from(uv), report: { ...f.report, triangles: tri.length / 3, overlap: 0, flipped: 0 } } : null;
  // what is taken off, a piece for each part of it joined by its edges (its points as the flat has them, so its cuts stay cut)
  const parent = new Int32Array(T).fill(-1); const find = (a: number): number => { while (parent[a] !== a) a = parent[a] = parent[parent[a]]; return a; };
  for (let t = 0; t < T; t++) if (off[t]) parent[t] = t;
  const edge = new Map<number, number>();
  for (let t = 0; t < T; t++) if (off[t]) for (let c = 0; c < 3; c++) { const k = ekey(f.tri[t * 3 + c], f.tri[t * 3 + ((c + 1) % 3)]), u = edge.get(k); if (u === undefined) edge.set(k, t); else { const a = find(t), b = find(u); if (a !== b) parent[a] = b; } }
  const groups = new Map<number, number[]>(); for (let t = 0; t < T; t++) if (off[t]) { const r = single ? t : find(t); (groups.get(r) ?? groups.set(r, []).get(r)!).push(t); }
  const out: Piece[] = [];
  for (const g of groups.values()) {
    const local = new Map<number, number>(), pl: number[] = [], tr: number[] = [];
    for (const t of g) for (let c = 0; c < 3; c++) { const v = f.tri[t * 3 + c]; let l = local.get(v); if (l === undefined) { l = pl.length; local.set(v, l); pl.push(f.place[v]); } tr.push(l); }
    out.push({ chart: f.report.chart, place: pl, tri: tr });
  }
  return { rest, out };
}

// ---------------------------------------------------------------- small helpers

class Heap {
  private k: number[] = []; private v: number[] = [];
  get size() { return this.k.length; }
  push(key: number, val: number) { const k = this.k, v = this.v; k.push(key); v.push(val); let i = k.length - 1; while (i > 0) { const p = (i - 1) >> 1; if (k[p] <= k[i]) break; [k[p], k[i]] = [k[i], k[p]]; [v[p], v[i]] = [v[i], v[p]]; i = p; } }
  pop(): [number, number] { const k = this.k, v = this.v, top: [number, number] = [k[0], v[0]], lk = k.pop()!, lv = v.pop()!; if (k.length) { k[0] = lk; v[0] = lv; let i = 0; for (;;) { const l = 2 * i + 1, r = l + 1; let m = i; if (l < k.length && k[l] < k[m]) m = l; if (r < k.length && k[r] < k[m]) m = r; if (m === i) break; [k[m], k[i]] = [k[i], k[m]]; [v[m], v[i]] = [v[i], v[m]]; i = m; } } return top; }
}

const ekey = (a: number, b: number) => (a < b ? a * 4294967296 + b : b * 4294967296 + a);

/** A piece of the skin: its own points (local), their places, its triangles (local). */
interface Piece { chart: number; place: number[]; tri: number[] }

interface Edges { adj: number[][]; boundary: Set<number>; loops: number[][]; loopEdges: [number, number][][] }

/** Its points' neighbours, its boundary edges and boundary loops (each loop its points in order along its edges). */
function edgesOf(n: number, tri: ArrayLike<number>): Edges {
  const count = new Map<number, number>(), dir = new Map<number, [number, number]>();
  const adj: number[][] = Array.from({ length: n }, () => []);
  for (let t = 0; t < tri.length; t += 3) for (let c = 0; c < 3; c++) {
    const a = tri[t + c], b = tri[t + ((c + 1) % 3)], k = ekey(a, b), was = count.get(k) ?? 0;
    count.set(k, was + 1); if (!was) { adj[a].push(b); adj[b].push(a); dir.set(k, [a, b]); }
  }
  const boundary = new Set<number>(), out = new Map<number, number[]>();
  for (const [k, c] of count) if (c === 1) { boundary.add(k); const [a, b] = dir.get(k)!; (out.get(a) ?? out.set(a, []).get(a)!).push(b); }
  const used = new Set<number>(), loops: number[][] = [], loopEdges: [number, number][][] = [];
  for (const [start, nexts] of out) for (const first of nexts) {
    if (used.has(ekey(start, first))) continue;
    const loop = [start], es: [number, number][] = []; let a = start, b = first;
    for (let guard = 0; guard < 1e7; guard++) {
      used.add(ekey(a, b)); es.push([a, b]);
      if (b === start) break;
      loop.push(b);
      const cand = out.get(b) ?? []; const nb = cand.find((x) => !used.has(ekey(b, x)));
      if (nb === undefined) break;
      a = b; b = nb;
    }
    loops.push(loop); loopEdges.push(es);
  }
  return { adj, boundary, loops, loopEdges };
}

/** Shortest weighted ways from a set of sources over a piece's edges. */
function dijkstra(n: number, adj: number[][], P: Float64Array, cost: Float64Array, sources: Iterable<number>, stop?: (v: number) => boolean): { dist: Float64Array; prev: Int32Array; hit: number } {
  const dist = new Float64Array(n).fill(Infinity), prev = new Int32Array(n).fill(-1), heap = new Heap();
  for (const s of sources) { dist[s] = 0; heap.push(0, s); }
  let hit = -1;
  while (heap.size) {
    const [d, v] = heap.pop(); if (d > dist[v]) continue;
    if (stop && stop(v)) { hit = v; break; }
    for (const w of adj[v]) {
      const l = Math.hypot(P[v * 3] - P[w * 3], P[v * 3 + 1] - P[w * 3 + 1], P[v * 3 + 2] - P[w * 3 + 2]) * 0.5 * (cost[v] + cost[w]);
      if (d + l < dist[w]) { dist[w] = d + l; prev[w] = v; heap.push(d + l, w); }
    }
  }
  return { dist, prev, hit };
}

/**
 * The piece cut along `cut` (edges by `ekey`): each of its points copied once for each fan of its triangles round it that the
 * cut (and its own boundary) parts. Returns each corner's new point and each new point's old one.
 */
function cutAlong(tri: ArrayLike<number>, cut: Set<number>): { corner: Int32Array; source: Int32Array } {
  const T = tri.length, parent = Int32Array.from({ length: T }, (_, i) => i);
  const find = (a: number): number => { while (parent[a] !== a) a = parent[a] = parent[parent[a]]; return a; };
  // corners round each point that share an edge out of it, not cut, are one
  const seen = new Map<number, number>();
  for (let t = 0; t < T; t += 3) for (let c = 0; c < 3; c++) {
    const v = tri[t + c], corner = t + c;
    for (const o of [tri[t + ((c + 1) % 3)], tri[t + ((c + 2) % 3)]]) {
      const k = v * 4294967296 + o, was = seen.get(k);
      if (was === undefined) seen.set(k, corner);
      else if (!cut.has(ekey(v, o))) parent[find(corner)] = find(was);
    }
  }
  const corner = new Int32Array(T), id = new Map<number, number>(), src: number[] = [];
  for (let i = 0; i < T; i++) { const r = find(i); let k = id.get(r); if (k === undefined) { k = src.length; id.set(r, k); src.push(tri[i]); } corner[i] = k; }
  return { corner, source: Int32Array.from(src) };
}

// ---------------------------------------------------------------- least-squares conformal map

interface Lscm { u: Float64Array; iterations: number }

/**
 * Lays a disk (with holes) flat, its angles kept: each triangle's two residuals of the Cauchy-Riemann equations over its own
 * frame, weighed by the root of its area, their squares summed and least, two points pinned. `guess` starts it.
 */
function lscm(n: number, tri: ArrayLike<number>, P: ArrayLike<number>, pins: [number, number], pinAt: [[number, number], [number, number]], guess?: Float64Array): Lscm {
  const T = tri.length / 3, G = new Float64Array(T * 6);
  const diag = new Float64Array(n * 2);
  for (let t = 0; t < T; t++) {
    const i = tri[t * 3], j = tri[t * 3 + 1], k = tri[t * 3 + 2];
    const ex = [P[j * 3] - P[i * 3], P[j * 3 + 1] - P[i * 3 + 1], P[j * 3 + 2] - P[i * 3 + 2]], f = [P[k * 3] - P[i * 3], P[k * 3 + 1] - P[i * 3 + 1], P[k * 3 + 2] - P[i * 3 + 2]];
    const nx = ex[1] * f[2] - ex[2] * f[1], ny = ex[2] * f[0] - ex[0] * f[2], nz = ex[0] * f[1] - ex[1] * f[0], nl = Math.hypot(nx, ny, nz), el = Math.hypot(ex[0], ex[1], ex[2]);
    const A = nl / 2; if (A < 1e-16 || el < 1e-12) continue;
    const xh = [ex[0] / el, ex[1] / el, ex[2] / el], nh = [nx / nl, ny / nl, nz / nl], yh = [nh[1] * xh[2] - nh[2] * xh[1], nh[2] * xh[0] - nh[0] * xh[2], nh[0] * xh[1] - nh[1] * xh[0]];
    const q = [[0, 0], [el, 0], [f[0] * xh[0] + f[1] * xh[1] + f[2] * xh[2], f[0] * yh[0] + f[1] * yh[1] + f[2] * yh[2]]];
    const s = Math.sqrt(A), inv = 1 / (2 * A);
    for (let c = 0; c < 3; c++) {
      const a = q[(c + 1) % 3], b = q[(c + 2) % 3];
      const gx = -(b[1] - a[1]) * inv * s, gy = (b[0] - a[0]) * inv * s;
      G[t * 6 + c * 2] = gx; G[t * 6 + c * 2 + 1] = gy;
      const v = tri[t * 3 + c]; diag[v * 2] += gx * gx + gy * gy; diag[v * 2 + 1] += gx * gx + gy * gy;
    }
  }
  const x = guess ? Float64Array.from(guess) : new Float64Array(n * 2);
  const free = new Uint8Array(n * 2).fill(1);
  for (let k = 0; k < 2; k++) { const v = pins[k]; x[v * 2] = pinAt[k][0]; x[v * 2 + 1] = pinAt[k][1]; free[v * 2] = 0; free[v * 2 + 1] = 0; }
  const H = (inp: Float64Array, out: Float64Array) => {
    out.fill(0);
    for (let t = 0; t < T; t++) {
      const a = tri[t * 3], b = tri[t * 3 + 1], c = tri[t * 3 + 2], g = t * 6;
      const r1 = inp[a * 2] * G[g] - inp[a * 2 + 1] * G[g + 1] + inp[b * 2] * G[g + 2] - inp[b * 2 + 1] * G[g + 3] + inp[c * 2] * G[g + 4] - inp[c * 2 + 1] * G[g + 5];
      const r2 = inp[a * 2] * G[g + 1] + inp[a * 2 + 1] * G[g] + inp[b * 2] * G[g + 3] + inp[b * 2 + 1] * G[g + 2] + inp[c * 2] * G[g + 5] + inp[c * 2 + 1] * G[g + 4];
      out[a * 2] += r1 * G[g] + r2 * G[g + 1]; out[a * 2 + 1] += -r1 * G[g + 1] + r2 * G[g];
      out[b * 2] += r1 * G[g + 2] + r2 * G[g + 3]; out[b * 2 + 1] += -r1 * G[g + 3] + r2 * G[g + 2];
      out[c * 2] += r1 * G[g + 4] + r2 * G[g + 5]; out[c * 2 + 1] += -r1 * G[g + 5] + r2 * G[g + 4];
    }
  };
  const N = n * 2, r = new Float64Array(N), z = new Float64Array(N), p = new Float64Array(N), Ap = new Float64Array(N);
  H(x, r); for (let i = 0; i < N; i++) r[i] = free[i] ? -r[i] : 0;
  let rz = 0, r0 = 0;
  for (let i = 0; i < N; i++) { z[i] = free[i] && diag[i] > 0 ? r[i] / diag[i] : 0; p[i] = z[i]; rz += r[i] * z[i]; r0 += r[i] * r[i]; }
  r0 = Math.sqrt(r0);
  let it = 0;
  for (; it < SOLVE.iterations && r0 > 0; it++) {
    H(p, Ap); let pAp = 0; for (let i = 0; i < N; i++) { if (!free[i]) Ap[i] = 0; pAp += p[i] * Ap[i]; }
    if (pAp <= 0) break;
    const alpha = rz / pAp; let rr = 0;
    for (let i = 0; i < N; i++) { x[i] += alpha * p[i]; r[i] -= alpha * Ap[i]; rr += r[i] * r[i]; }
    if (Math.sqrt(rr) < SOLVE.tol * r0) { it++; break; }
    let rz2 = 0; for (let i = 0; i < N; i++) { z[i] = free[i] && diag[i] > 0 ? r[i] / diag[i] : 0; rz2 += r[i] * z[i]; }
    const beta = rz2 / rz; rz = rz2;
    for (let i = 0; i < N; i++) p[i] = z[i] + beta * p[i];
  }
  return { u: x, iterations: it };
}

/** Each triangle's area in 3D and flat (signed). */
function areas(tri: ArrayLike<number>, P: ArrayLike<number>, U: ArrayLike<number>): { a3: Float64Array; a2: Float64Array } {
  const T = tri.length / 3, a3 = new Float64Array(T), a2 = new Float64Array(T);
  for (let t = 0; t < T; t++) {
    const i = tri[t * 3], j = tri[t * 3 + 1], k = tri[t * 3 + 2];
    const e = [P[j * 3] - P[i * 3], P[j * 3 + 1] - P[i * 3 + 1], P[j * 3 + 2] - P[i * 3 + 2]], f = [P[k * 3] - P[i * 3], P[k * 3 + 1] - P[i * 3 + 1], P[k * 3 + 2] - P[i * 3 + 2]];
    a3[t] = Math.hypot(e[1] * f[2] - e[2] * f[1], e[2] * f[0] - e[0] * f[2], e[0] * f[1] - e[1] * f[0]) / 2;
    a2[t] = ((U[j * 2] - U[i * 2]) * (U[k * 2 + 1] - U[i * 2 + 1]) - (U[k * 2] - U[i * 2]) * (U[j * 2 + 1] - U[i * 2 + 1])) / 2;
  }
  return { a3, a2 };
}

/** An area-weighted quantile. */
function quantile(vals: Float64Array, w: Float64Array, q: number): number {
  const idx = Array.from({ length: vals.length }, (_, i) => i).filter((i) => w[i] > 0 && Number.isFinite(vals[i])).sort((a, b) => vals[a] - vals[b]);
  let tot = 0; for (const i of idx) tot += w[i];
  let acc = 0; for (const i of idx) { acc += w[i]; if (acc >= q * tot) return vals[i]; }
  return idx.length ? vals[idx[idx.length - 1]] : 1;
}

/** Points laid on their own best plane (its two widest ways, by their spread), in metres. */
function onPlane(CP: Float64Array): Float64Array {
  const m = CP.length / 3, c = [0, 0, 0]; for (let k = 0; k < m; k++) for (let j = 0; j < 3; j++) c[j] += CP[k * 3 + j] / m;
  const C = [0, 0, 0, 0, 0, 0, 0, 0, 0];
  for (let k = 0; k < m; k++) for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) C[i * 3 + j] += (CP[k * 3 + i] - c[i]) * (CP[k * 3 + j] - c[j]);
  // its two widest ways by power iteration, the second kept square to the first
  const way = (not?: number[]) => { let v = not ? [0.3, 1, 0.7] : [1, 0.3, 0.1]; for (let it = 0; it < 60; it++) { let w = [0, 1, 2].map((i) => C[i * 3] * v[0] + C[i * 3 + 1] * v[1] + C[i * 3 + 2] * v[2]); if (not) { const d = w[0] * not[0] + w[1] * not[1] + w[2] * not[2]; w = w.map((x, i) => x - d * not[i]); } const l = Math.hypot(w[0], w[1], w[2]) || 1; v = w.map((x) => x / l); } return v; };
  const a = way(), b = way(a), U = new Float64Array(m * 2);
  for (let k = 0; k < m; k++) { const d = [0, 1, 2].map((j) => CP[k * 3 + j] - c[j]); U[k * 2] = d[0] * a[0] + d[1] * a[1] + d[2] * a[2]; U[k * 2 + 1] = d[0] * b[0] + d[1] * b[1] + d[2] * b[2]; }
  return U;
}

// ---------------------------------------------------------------- a piece, flat

interface Flat { place: Int32Array; tri: Int32Array; uv: Float64Array; report: OwnLayout['report'][number] }

function flatten(piece: Piece, pos: ArrayLike<number>, normal: ArrayLike<number>, neighbour: (a: number, b: number, own: number) => number): Flat {
  const n = piece.place.length, P = new Float64Array(n * 3), N = new Float64Array(n * 3);
  piece.place.forEach((g, l) => { for (let c = 0; c < 3; c++) { P[l * 3 + c] = pos[g * 3 + c]; N[l * 3 + c] = normal[g * 3 + c]; } });
  const middle: V3 = [0, 0, 0]; for (let l = 0; l < n; l++) for (let c = 0; c < 3; c++) middle[c] += P[l * 3 + c] / n;
  const cost = new Float64Array(n); for (let l = 0; l < n; l++) cost[l] = seamCost(piece.chart, middle, [P[l * 3], P[l * 3 + 1], P[l * 3 + 2]], [N[l * 3], N[l * 3 + 1], N[l * 3 + 2]]);
  const E = edgesOf(n, piece.tri);
  // its loops: a hole where it meets a hole piece or nothing
  const holes: boolean[] = E.loopEdges.map((es) => {
    const by = new Map<number, number>(); for (const [a, b] of es) { const c = neighbour(piece.place[a], piece.place[b], piece.chart); by.set(c, (by.get(c) ?? 0) + 1); }
    let best = -1, most = -1; for (const [c, k] of by) if (k > most) { most = k; best = c; }
    return best < 0 || holeChart(best);
  });
  const cut = new Set<number>();
  const addPath = (prev: Int32Array, end: number) => { let v = end; while (prev[v] >= 0) { cut.add(ekey(v, prev[v])); v = prev[v]; } };
  // its edges on other pieces joined, the longest first
  const len = (loop: number[]) => { let s = 0; for (let i = 0; i < loop.length; i++) { const a = loop[i], b = loop[(i + 1) % loop.length]; s += Math.hypot(P[a * 3] - P[b * 3], P[a * 3 + 1] - P[b * 3 + 1], P[a * 3 + 2] - P[b * 3 + 2]); } return s; };
  const open = E.loops.map((_, i) => i).filter((i) => !holes[i]).sort((a, b) => len(E.loops[b]) - len(E.loops[a]));
  // (a piece every edge of which is a hole -- one on its own -- is open at its longest)
  if (!open.length && E.loops.length) open.push(E.loops.map((_, i) => i).sort((a, b) => len(E.loops[b]) - len(E.loops[a]))[0]);
  if (open.length > 1) {
    const joined = new Set<number>(E.loops[open[0]]); const left = new Set(open.slice(1));
    while (left.size) {
      const loopOf = new Map<number, number>(); for (const i of left) for (const v of E.loops[i]) loopOf.set(v, i);
      const d = dijkstra(n, E.adj, P, cost, joined, (v) => loopOf.has(v));
      if (d.hit < 0) break;
      addPath(d.prev, d.hit); const i = loopOf.get(d.hit)!; left.delete(i);
      for (const v of E.loops[i]) joined.add(v); let v = d.hit; while (v >= 0) { joined.add(v); v = d.prev[v]; }
    }
  }
  // a long piece open at one end (a leg with its foot, a finger, a toe, her head on her neck, her mouth's pocket): cut from
  // that end to its furthest point, as a sleeve is cut along its length -- laid flat uncut, its far end was squeezed to a
  // point in the middle of a disk (MEASURED: her legs squeezed to 0 of their area there)
  if (open.length === 1) {
    const ones = new Float64Array(n).fill(1), d = dijkstra(n, E.adj, P, ones, E.loops[open[0]]);
    let far = -1; for (let l = 0; l < n; l++) if (Number.isFinite(d.dist[l]) && (far < 0 || d.dist[l] > d.dist[far])) far = l;
    if (far >= 0 && d.dist[far] > LONG * (len(E.loops[open[0]]) / (2 * Math.PI))) {
      const loop = new Set(E.loops[open[0]]), w = dijkstra(n, E.adj, P, cost, [far], (v) => loop.has(v));
      if (w.hit >= 0) addPath(w.prev, w.hit);
    }
  }
  // a closed piece (no loop at all): a slit between its two furthest points
  if (!E.loops.length) {
    let a = 0, far = -1; for (let l = 0; l < n; l++) { const dd = (P[l * 3] - P[0]) ** 2 + (P[l * 3 + 1] - P[1]) ** 2 + (P[l * 3 + 2] - P[2]) ** 2; if (dd > far) { far = dd; a = l; } }
    const d = dijkstra(n, E.adj, P, cost, [a]); let b = a; for (let l = 0; l < n; l++) if (Number.isFinite(d.dist[l]) && d.dist[l] > d.dist[b]) b = l;
    addPath(d.prev, b);
  }
  const holeCount = holes.filter((h) => h).length;
  let cuts = 0, res: Flat | null = null, guess: { source: Int32Array; u: Float64Array } | null = null, overlap = 0, joinedHoles = false, overCuts = 0, stretchCuts = 0;
  const network = () => { const from = new Set<number>(); for (const l of E.loops) for (const v of l) from.add(v); for (const k of cut) { from.add(Math.floor(k / 4294967296)); from.add(k % 4294967296); } return from; };
  for (;;) {
    const { corner, source } = cutAlong(piece.tri, cut);
    const m = source.length, CP = new Float64Array(m * 3); for (let k = 0; k < m; k++) for (let c = 0; c < 3; c++) CP[k * 3 + c] = P[source[k] * 3 + c];
    const tri = corner;
    // pins: two points far apart on its edge
    const ce = edgesOf(m, tri), onEdge: number[] = []; for (const l of ce.loops) onEdge.push(...l);
    const pool = onEdge.length ? onEdge : [0];
    const furthest = (from: number) => { let b = pool[0], f = -1; for (const v of pool) { const dd = (CP[v * 3] - CP[from * 3]) ** 2 + (CP[v * 3 + 1] - CP[from * 3 + 1]) ** 2 + (CP[v * 3 + 2] - CP[from * 3 + 2]) ** 2; if (dd > f) { f = dd; b = v; } } return b; };
    const p0 = furthest(pool[0]), p1 = furthest(p0), L = Math.hypot(CP[p0 * 3] - CP[p1 * 3], CP[p0 * 3 + 1] - CP[p1 * 3 + 1], CP[p0 * 3 + 2] - CP[p1 * 3 + 2]) || 1;
    let start: Float64Array | undefined;
    if (guess) { start = new Float64Array(m * 2); const by = new Map<number, number>(); guess.source.forEach((s, k) => by.set(s, k)); for (let k = 0; k < m; k++) { const g = by.get(source[k]); if (g !== undefined) { start[k * 2] = guess.u[g * 2]; start[k * 2 + 1] = guess.u[g * 2 + 1]; } } }
    const sol = lscm(m, tri, CP, [p0, p1], [[0, 0], [L, 0]], start);
    let U = sol.u;
    let { a3, a2 } = areas(tri, CP, U);
    let s2 = 0, s3 = 0; for (let t = 0; t < a2.length; t++) { s2 += a2[t]; s3 += a3[t]; }
    if (s2 < 0) { for (let k = 0; k < m; k++) U[k * 2] = -U[k * 2]; ({ a3, a2 } = areas(tri, CP, U)); s2 = -s2; }
    // a solve that laid it all along a line (a small piece across a fold of our skin): laid on its own best plane instead
    if (!(s2 > 1e-3 * s3)) {
      U = onPlane(CP); ({ a3, a2 } = areas(tri, CP, U)); s2 = 0; for (let t = 0; t < a2.length; t++) s2 += a2[t];
      if (s2 < 0) { for (let k = 0; k < m; k++) U[k * 2] = -U[k * 2]; ({ a3, a2 } = areas(tri, CP, U)); s2 = -s2; }
    }
    const scale = Math.sqrt(s3 / Math.max(1e-30, s2)); for (let k = 0; k < m * 2; k++) U[k] *= scale;
    ({ a3, a2 } = areas(tri, CP, U));
    const ratio = new Float64Array(a2.length); let flipped = 0;
    for (let t = 0; t < a2.length; t++) { ratio[t] = a3[t] > 0 ? a2[t] / a3[t] : 1; if (a2[t] < 0) flipped++; }
    const low = quantile(ratio, a3, STRETCH.low), high = quantile(ratio, a3, STRETCH.high);
    const over = overlapsOf(tri, U, OVERLAP.tol);
    overlap = over.cells;
    res = { place: Int32Array.from(source, (s) => piece.place[s]), tri: Int32Array.from(tri), uv: U, report: { chart: piece.chart, triangles: a2.length, loops: E.loops.length, holes: holeCount, cuts, flipped, low: +low.toFixed(3), high: +high.toFixed(3), iterations: sol.iterations, overlap } };
    const stretched = !(low >= STRETCH.least && high / Math.max(1e-9, low) <= STRETCH.spread);
    if (stretched && stretchCuts < STRETCH.cuts) {
      // cut again: from its edge (and the cuts so far) to its most squeezed place
      let worst = -1, wv = Infinity; for (let t = 0; t < ratio.length; t++) if (a3[t] > 0 && ratio[t] < wv) { wv = ratio[t]; worst = t; }
      const target = worst >= 0 ? source[tri[worst * 3]] : -1, from = network();
      if (target >= 0 && !from.has(target)) {
        const d = dijkstra(n, E.adj, P, cost, [target], (v) => from.has(v));
        if (d.hit >= 0) { addPath(d.prev, d.hit); cuts++; stretchCuts++; guess = { source, u: U }; continue; }
      }
      stretchCuts = STRETCH.cuts;
    }
    if (overlap <= OVERLAP.most || overCuts >= OVERLAP.cuts) break;
    // it lies over itself: first its holes joined to its edge, as its other edges are (a hole left free curls over the
    // skin round it: MEASURED, a palm's finger holes and her head round her ears); then cut from its edge to where it lies
    // over itself furthest from that edge
    const from = network();
    const openSet = new Set(open), unjoined = E.loops.map((_, i) => i).filter((i) => holes[i] && !openSet.has(i));
    if (!joinedHoles && unjoined.length) {
      joinedHoles = true;
      const left = new Set(unjoined);
      const joined = new Set<number>(); for (const i of open) for (const v of E.loops[i]) joined.add(v);
      for (const k of cut) { joined.add(Math.floor(k / 4294967296)); joined.add(k % 4294967296); }
      while (left.size) {
        const loopOf = new Map<number, number>(); for (const i of left) for (const v of E.loops[i]) loopOf.set(v, i);
        const d = dijkstra(n, E.adj, P, cost, joined, (v) => loopOf.has(v));
        if (d.hit < 0) break;
        addPath(d.prev, d.hit); const i = loopOf.get(d.hit)!; left.delete(i);
        for (const v of E.loops[i]) joined.add(v); let v = d.hit; while (v >= 0) { joined.add(v); v = d.prev[v]; }
      }
    } else {
      const dist = dijkstra(n, E.adj, P, new Float64Array(n).fill(1), from).dist;
      let target = -1; for (const t of over.tris) for (let c = 0; c < 3; c++) { const g = source[tri[t * 3 + c]]; if (Number.isFinite(dist[g]) && (target < 0 || dist[g] > dist[target])) target = g; }
      if (target < 0 || from.has(target)) break;
      const d = dijkstra(n, E.adj, P, cost, [target], (v) => from.has(v));
      if (d.hit < 0) break;
      addPath(d.prev, d.hit);
    }
    overCuts++; cuts++; guess = { source, u: U };
  }
  return res!;
}

// ---------------------------------------------------------------- packing

function hull(pts: [number, number][]): [number, number][] {
  const p = pts.slice().sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  if (p.length < 3) return p;
  const cross = (o: number[], a: number[], b: number[]) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
  const lo: [number, number][] = [], hi: [number, number][] = [];
  for (const q of p) { while (lo.length >= 2 && cross(lo[lo.length - 2], lo[lo.length - 1], q) <= 0) lo.pop(); lo.push(q); }
  for (let i = p.length - 1; i >= 0; i--) { const q = p[i]; while (hi.length >= 2 && cross(hi[hi.length - 2], hi[hi.length - 1], q) <= 0) hi.pop(); hi.push(q); }
  return lo.slice(0, -1).concat(hi.slice(0, -1));
}

/** Turns a piece to its smallest box, lying wider than tall; returns its box. */
function boxed(f: Flat): { w: number; h: number } {
  const m = f.uv.length / 2, pts: [number, number][] = []; for (let k = 0; k < m; k++) pts.push([f.uv[k * 2], f.uv[k * 2 + 1]]);
  const H = hull(pts);
  let best = Infinity, ang = 0;
  for (let i = 0; i < H.length; i++) {
    const a = H[i], b = H[(i + 1) % H.length], th = Math.atan2(b[1] - a[1], b[0] - a[0]), c = Math.cos(-th), s = Math.sin(-th);
    let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
    for (const q of H) { const x = q[0] * c - q[1] * s, y = q[0] * s + q[1] * c; x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
    if ((x1 - x0) * (y1 - y0) < best) { best = (x1 - x0) * (y1 - y0); ang = -th; }
  }
  const c = Math.cos(ang), s = Math.sin(ang);
  let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
  for (let k = 0; k < m; k++) { const x = f.uv[k * 2] * c - f.uv[k * 2 + 1] * s, y = f.uv[k * 2] * s + f.uv[k * 2 + 1] * c; f.uv[k * 2] = x; f.uv[k * 2 + 1] = y; x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
  let w = x1 - x0, h = y1 - y0;
  for (let k = 0; k < m; k++) { f.uv[k * 2] -= x0; f.uv[k * 2 + 1] -= y0; }
  if (h > w) { for (let k = 0; k < m; k++) { const x = f.uv[k * 2], y = f.uv[k * 2 + 1]; f.uv[k * 2] = y; f.uv[k * 2 + 1] = w - x; } [w, h] = [h, w]; }
  return { w, h };
}

/**
 * Packed on a skyline (each box at the lowest place it fits, then the leftmost; laid flat or on its side, whichever lies
 * lower), the largest first: where each box goes at `ppm` and whether it was turned a quarter, or null if they do not fit.
 * (Shelves, the tallest first, left a third of the picture empty under the last row: MEASURED, 981 pixels a metre.)
 */
function skyline(boxes: { w: number; h: number }[], order: number[], ppm: number, side: number, pad: number): { at: [number, number]; turned: boolean }[] | null {
  // the skyline: x where each step starts, and its height
  let xs = [0], ys = [0];
  const out: { at: [number, number]; turned: boolean }[] = new Array(boxes.length);
  const fitAt = (i: number, w: number): number => { let top = 0; const x0 = xs[i], x1 = x0 + w; if (x1 > side) return Infinity; for (let j = i; j < xs.length && xs[j] < x1; j++) top = Math.max(top, ys[j]); return top; };
  for (const i of order) {
    let best: { x: number; y: number; w: number; h: number; turned: boolean } | null = null;
    for (const turned of [false, true]) {
      const w = Math.ceil((turned ? boxes[i].h : boxes[i].w) * ppm) + pad, h = Math.ceil((turned ? boxes[i].w : boxes[i].h) * ppm) + pad;
      for (let k = 0; k < xs.length; k++) {
        const y = fitAt(k, w);
        if (y + h > side) continue;
        if (!best || y + h < best.y + best.h || (y + h === best.y + best.h && xs[k] < best.x)) best = { x: xs[k], y, w, h, turned };
      }
    }
    if (!best) return null;
    out[i] = { at: [best.x + pad, best.y + pad], turned: best.turned };
    // the skyline raised under it: the steps' parts either side of it kept, it laid between, steps of one height merged
    const x0 = best.x, x1 = best.x + best.w, top = best.y + best.h, parts: [number, number][] = [[x0, top]];
    for (let j = 0; j < xs.length; j++) {
      const a = xs[j], b = j + 1 < xs.length ? xs[j + 1] : side;
      if (a < x0) parts.push([a, ys[j]]);
      if (b > x1) parts.push([Math.max(a, x1), ys[j]]);
    }
    parts.sort((p, q) => p[0] - q[0]);
    xs = []; ys = [];
    for (const [x, y] of parts) { if (x >= side) continue; if (ys.length && ys[ys.length - 1] === y) continue; xs.push(x); ys.push(y); }
  }
  return out;
}

// ---------------------------------------------------------------- the whole skin

/** Lays our skin's picture out a piece a part (see the head of this file). */
export function ownLayout(inp: OwnLayoutInput): OwnLayout {
  const { pos, normal, index, side, padding } = inp, log = inp.log ?? (() => {});
  const T = index.length / 3, m = pos.length / 3;
  // each triangle's piece: most of its corners', then settled against its neighbours
  let chart = new Int32Array(T);
  // (a triangle whose corners lie in two pieces goes to the one first in CHART's order, not to most of its corners: where one
  // part's ring of quads meets the next, most-of-its-corners gave the quad's two triangles one to each piece, and the edge
  // between the pieces ran in teeth along the row -- her points in a tooth had no slope of their piece to be carried by, and
  // a painted tee's collar at the back of her neck drew a saw of her skin there: MEASURED, pictured)
  for (let t = 0; t < T; t++) {
    let best = -1;
    for (let k = 0; k < 3; k++) { const c = inp.chartOfPlace[index[t * 3 + k]]; if (c >= 0 && (best < 0 || c < best)) best = c; }
    chart[t] = best;
  }
  const edgeTris = new Map<number, number[]>();
  for (let t = 0; t < T; t++) for (let c = 0; c < 3; c++) { const k = ekey(index[t * 3 + c], index[t * 3 + ((c + 1) % 3)]); (edgeTris.get(k) ?? edgeTris.set(k, []).get(k)!).push(t); }
  chart = settle(chart, index, edgeTris);
  const neighbour = (ga: number, gb: number, own: number): number => { const ts = edgeTris.get(ekey(ga, gb)) ?? []; for (const t of ts) if (chart[t] !== own) return chart[t]; return -1; };
  // the pieces: each chart's triangles, a piece for each part of it joined by its edges
  const byChart = new Map<number, number[]>(); for (let t = 0; t < T; t++) (byChart.get(chart[t]) ?? byChart.set(chart[t], []).get(chart[t])!).push(t);
  const pieces: Piece[] = [];
  for (const [c, ts] of byChart) {
    const parent = new Map<number, number>(); const find = (a: number): number => { let r = a; while (parent.get(r)! !== r) r = parent.get(r)!; let x = a; while (parent.get(x)! !== r) { const nx = parent.get(x)!; parent.set(x, r); x = nx; } return r; };
    for (const t of ts) parent.set(t, t);
    for (const t of ts) for (let k = 0; k < 3; k++) { for (const u of edgeTris.get(ekey(index[t * 3 + k], index[t * 3 + ((k + 1) % 3)]))!) if (u !== t && chart[u] === c) { const a = find(t), b = find(u); if (a !== b) parent.set(a, b); } }
    const groups = new Map<number, number[]>(); for (const t of ts) { const r = find(t); (groups.get(r) ?? groups.set(r, []).get(r)!).push(t); }
    for (const g of groups.values()) {
      const local = new Map<number, number>(), place: number[] = [], tri: number[] = [];
      for (const t of g) for (let k = 0; k < 3; k++) { const v = index[t * 3 + k]; let l = local.get(v); if (l === undefined) { l = place.length; local.set(v, l); place.push(v); } tri.push(l); }
      pieces.push({ chart: c, place, tri });
    }
  }
  log(`  its picture by its parts: ${byChart.size} parts, ${pieces.length} pieces`);
  const flats: Flat[] = [], report: OwnLayout['report'] = [];
  let peeled = 0;
  const lay = (p: Piece, depth: number) => {
    const t0 = Date.now(), f = flatten(p, pos, normal, neighbour);
    if (p.tri.length > 3000) log(`    piece ${p.chart}: ${f.report.triangles} triangles, ${f.report.loops} edges (${f.report.holes} holes), ${f.report.cuts} cuts more, ${f.report.flipped} turned over, squeezed ${f.report.low} .. ${f.report.high}, over itself ${f.report.overlap} pairs; ${f.report.iterations} steps, ${((Date.now() - t0) / 1000).toFixed(1)} s`);
    // the last time, what still lies over itself a triangle a piece (where our skin folds over itself, as at the front corner of
    // each armpit or a toe's root, no piece across the fold lies flat; a triangle alone always does)
    const { rest, out } = depth < OVERLAP.depth ? peel(f, OVERLAP.rings) : depth === OVERLAP.depth ? peel(f, 0, true) : { rest: f, out: [] };
    if (rest) { flats.push(rest); report.push(rest.report); }
    for (const q of out) { peeled++; lay(q, depth + 1); }
  };
  for (const p of pieces) lay(p, 0);
  if (peeled) log(`  ${peeled} pieces peeled off where a piece lay over itself`);
  // a piece that came out of its solve with no place (a triangle of no area on her: its scale has nothing to measure) lies at
  // one point
  let lost = 0; for (const f of flats) if (f.uv.some((x) => !Number.isFinite(x))) { f.uv.fill(0); lost++; }
  if (lost) log(`  ${lost} pieces of no area laid at a point`);
  const boxes = flats.map(boxed);
  const order = boxes.map((_, i) => i).sort((a, b) => boxes[b].w * boxes[b].h - boxes[a].w * boxes[a].h);
  let area = 0; for (const b of boxes) area += b.w * b.h;
  let lo = 1, hi = Math.sqrt((side * side) / area) * 1.05, at: { at: [number, number]; turned: boolean }[] | null = null, ppm = lo;
  for (let k = 0; k < 40; k++) { const mid = (lo + hi) / 2, a = skyline(boxes, order, mid, side, padding); if (a) { lo = mid; at = a; ppm = mid; } else hi = mid; }
  if (!at) { const big = boxes.map((b, i) => [Math.max(b.w, b.h), i]).sort((a, b) => b[0] - a[0]).slice(0, 3); throw new Error(`our skin's pieces do not fit its picture (the largest: ${big.map(([w, i]) => `${w.toFixed(3)} m, piece ${flats[i].report.chart} of ${flats[i].report.triangles} triangles`).join('; ')})`); }
  // the drawn points
  let total = 0; for (const f of flats) total += f.place.length;
  const old = new Uint32Array(total), uv = new Float32Array(total * 2), out: number[] = [];
  let base = 0, flipped = 0;
  flats.forEach((f, i) => {
    const { at: [x0, y0], turned } = at![i], h = boxes[i].h;
    for (let k = 0; k < f.place.length; k++) {
      const x = turned ? h - f.uv[k * 2 + 1] : f.uv[k * 2], y = turned ? f.uv[k * 2] : f.uv[k * 2 + 1];
      old[base + k] = f.place[k]; uv[(base + k) * 2] = (x0 + x * ppm) / side; uv[(base + k) * 2 + 1] = (y0 + y * ppm) / side;
    }
    for (const v of f.tri) out.push(base + v);
    base += f.place.length; flipped += f.report.flipped;
  });
  log(`  its picture: ${flats.length} pieces at ${ppm.toFixed(0)} pixels a metre, ${total} points drawn (${m} places), ${flipped} triangles turned over`);
  return { old, uv, index: Uint32Array.from(out), pieces: flats.length, flipped, ppm, report };
}

/** A triangle none of whose neighbours is in its own piece, and two or more in one other, goes with them; three rounds. */
function settle(chart: Int32Array, index: ArrayLike<number>, edgeTris: Map<number, number[]>): Int32Array {
  const T = chart.length; let cur = chart;
  for (let round = 0; round < 3; round++) {
    const next = Int32Array.from(cur); let moved = 0;
    for (let t = 0; t < T; t++) {
      const count = new Map<number, number>(); let own = 0;
      for (let c = 0; c < 3; c++) for (const u of edgeTris.get(ekey(index[t * 3 + c], index[t * 3 + ((c + 1) % 3)]))!) if (u !== t) { if (cur[u] === cur[t]) own++; else count.set(cur[u], (count.get(cur[u]) ?? 0) + 1); }
      if (own) continue;
      for (const [c, k] of count) if (k >= 2) { next[t] = c; moved++; break; }
    }
    cur = next; if (!moved) break;
  }
  return cur;
}
