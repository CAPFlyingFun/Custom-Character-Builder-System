/**
 * HER CREASES, FOUND ON HER SKIN ACROSS A LINE (Joshua, 2026-12-20, of the crotch and under the arms after the breasts: "the
 * hardest areas are the breast, navel, crouch, and any creases like under the arms"; of the creases under her breasts: "make
 * around the creases at 1mm"). A line laid near a crease of hers -- a leg's loop along her groin and under her seat, an
 * armscye under her arm -- is walked a millimetre at a time ACROSS itself on her skin, either side of it, at each step along
 * it; at each millimetre across, her skin's bend toward her facing over `half` either side (a valley bends toward her facing:
 * the crease); and the one smooth line of most bend through the steps (dynamic programming, as `patches.ts` finds the crease
 * under a breast). How much a line should follow it: all where she bends past `strong` degrees, none under `weak`.
 * Pure: her points, triangles and facing in, places out.
 */
import { SurfaceGrid } from '../gameSkin/surfaceGrid';

type V3 = [number, number, number];
const sub = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const dot = (a: V3, b: V3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const unit = (a: V3): V3 => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };

export interface CreaseOpts {
  /** along the line between steps (metres) */
  readonly step: number;
  /** how far across it either side to look (metres) */
  readonly reach: number;
  /** her bend is taken over this either side of each millimetre across (metres) */
  readonly half: number;
  /** the line's smoothness: what a millimetre's change of offset from one step to the next costs, squared (degrees) */
  readonly lambda: number;
  /** the most its offset may change from one step to the next (millimetres) */
  readonly jump: number;
  /** none followed under this bend, all past `strong` (degrees over twice `half`) */
  readonly weak: number; readonly strong: number;
  /** a closed loop (its last point joins its first) */
  readonly closed: boolean;
}
export const CREASE_ACROSS: CreaseOpts = Object.freeze({ step: 0.002, reach: 0.03, half: 0.003, lambda: 0.6, jump: 2, weak: 6, strong: 10, closed: true });

export interface HerSurface { readonly pos: ArrayLike<number>; readonly index: ArrayLike<number>; readonly normal: ArrayLike<number> }
export interface CreaseFound {
  /** the line, a point every `step` along it on her skin */
  readonly base: Float64Array;
  /** each step: the way across (unit, toward `side`) */
  readonly across: Float64Array;
  /** each step: her crease's offset across the line (metres, toward `side` positive) and the place on her */
  readonly off: Float64Array; readonly at: Float64Array;
  /** each step: her bend there (degrees over twice `half`) and how much a line should follow it (0 to 1) */
  readonly bend: Float64Array; readonly weight: Float64Array;
  /** each step's share of the way along the line given (0 to 1, by length) */
  readonly share: Float64Array;
}

/** Her facing at a hit (her points' facing, by its weights on its triangle). */
export function facingAt(s: HerSurface, h: { tri: number; u: number; v: number; w: number }): V3 {
  const a = s.index[h.tri * 3], b = s.index[h.tri * 3 + 1], c = s.index[h.tri * 3 + 2], N = s.normal;
  return unit([0, 1, 2].map((k) => h.u * N[a * 3 + k] + h.v * N[b * 3 + k] + h.w * N[c * 3 + k]) as V3);
}

/**
 * A line on her (points in order, close to her skin), resampled every `step` along it and put on her skin; then at each step
 * her skin walked a millimetre at a time across it, `reach` either side, and her crease found (see the header). `side(p)`
 * says which way across is positive at p (a direction the way across is turned toward).
 */
export function creaseAcross(surface: HerSurface, line: readonly V3[], side: (p: V3) => V3, opts: Partial<CreaseOpts> = {}, grid?: SurfaceGrid): CreaseFound {
  const o = { ...CREASE_ACROSS, ...opts }, g = grid ?? new SurfaceGrid(surface.pos, surface.index);
  // ---- the line resampled by its length, each point put on her
  const pts = o.closed ? [...line, line[0]] : [...line], cum = [0];
  for (let i = 1; i < pts.length; i++) cum.push(cum[i - 1] + Math.hypot(...sub(pts[i], pts[i - 1])));
  const total = cum[cum.length - 1], K = Math.max(2, Math.round(total / o.step) + (o.closed ? 0 : 1));
  const base: V3[] = [], nrm: V3[] = [], share: number[] = [];
  for (let k = 0; k < K; k++) {
    const want = o.closed ? (total * k) / K : (total * k) / (K - 1);
    let i = 1; while (i < cum.length - 1 && cum[i] < want) i++;
    const f = (want - cum[i - 1]) / Math.max(1e-12, cum[i] - cum[i - 1]), p = [0, 1, 2].map((c) => pts[i - 1][c] + f * (pts[i][c] - pts[i - 1][c])) as V3;
    const h = g.closest(p[0], p[1], p[2], 0.05);
    base.push(h ? [h.x, h.y, h.z] : p); nrm.push(h ? facingAt(surface, h) : [0, 0, 1]); share.push(want / total);
  }
  // ---- each step: the way across, and her skin walked across it a millimetre at a time
  const R = Math.round(o.reach * 1000), H = Math.round(o.half * 1000), NR = 2 * R + 1;
  const across: V3[] = [], walked: (V3 | null)[][] = [], walkedN: (V3 | null)[][] = [];
  for (let k = 0; k < K; k++) {
    const prev = base[o.closed ? (k - 1 + K) % K : Math.max(0, k - 1)], next = base[o.closed ? (k + 1) % K : Math.min(K - 1, k + 1)];
    const t = unit(sub(next, prev)), n = nrm[k];
    let a = unit(cross(n, t)); if (dot(a, side(base[k])) < 0) a = [-a[0], -a[1], -a[2]];
    across.push(a);
    const row: (V3 | null)[] = new Array(2 * (R + H) + 1).fill(null), rowN: (V3 | null)[] = new Array(row.length).fill(null);
    row[R + H] = base[k]; rowN[R + H] = n;
    for (const sgn of [1, -1]) {
      let p = base[k], pn = n, dir: V3 = sgn > 0 ? a : [-a[0], -a[1], -a[2]];
      for (let s = 1; s <= R + H; s++) {
        // a millimetre on along her skin's plane there, kept square to the line, and put on her skin facing her way
        let d = sub(dir, [pn[0] * dot(dir, pn), pn[1] * dot(dir, pn), pn[2] * dot(dir, pn)]);
        d = unit(sub(d, [t[0] * dot(d, t), t[1] * dot(d, t), t[2] * dot(d, t)]));
        const q: V3 = [p[0] + d[0] * 0.001, p[1] + d[1] * 0.001, p[2] + d[2] * 0.001];
        const h = g.closest(q[0], q[1], q[2], 0.004, pn, 0.2);
        if (!h) break;
        const np: V3 = [h.x, h.y, h.z];
        if (Math.hypot(...sub(np, p)) < 2e-4) break;
        dir = unit(sub(np, p)); p = np; pn = facingAt(surface, h);
        row[R + H + sgn * s] = p; rowN[R + H + sgn * s] = pn;
      }
    }
    walked.push(row); walkedN.push(rowN);
  }
  // ---- her bend toward her facing at each millimetre across, evened over a millimetre either side
  const bend = new Float64Array(K * NR);
  for (let k = 0; k < K; k++) for (let j = 0; j < NR; j++) {
    const A = walked[k][j], B = walked[k][j + H], C = walked[k][j + 2 * H], n = walkedN[k][j + H]; if (!A || !B || !C || !n) { bend[k * NR + j] = -2; continue; }
    const u = sub(B, A), w = sub(C, B);
    const cos = dot(u, w) / (Math.hypot(...u) * Math.hypot(...w) || 1), deg = (Math.acos(Math.max(-1, Math.min(1, cos))) * 180) / Math.PI;
    bend[k * NR + j] = dot([C[0] + A[0] - 2 * B[0], C[1] + A[1] - 2 * B[1], C[2] + A[2] - 2 * B[2]], n) > 0 ? deg : -deg;
  }
  const sm = new Float64Array(K * NR);
  for (let k = 0; k < K; k++) for (let j = 0; j < NR; j++) { let s = 0, c = 0; for (let q = -1; q <= 1; q++) { const jj = j + q; if (jj < 0 || jj >= NR) continue; s += bend[k * NR + jj]; c++; } sm[k * NR + j] = s / c; }
  // ---- the one smooth line of most bend (a closed loop: three times round, the middle kept)
  const reps = o.closed ? 3 : 1, M = K * reps, score = new Float64Array(M * NR), from = new Int32Array(M * NR);
  for (let j = 0; j < NR; j++) score[j] = Math.max(-2, sm[j]);
  for (let i = 1; i < M; i++) {
    const k = i % K;
    for (let j = 0; j < NR; j++) {
      let best = -Infinity, bj = j;
      for (let q = Math.max(0, j - o.jump); q <= Math.min(NR - 1, j + o.jump); q++) { const s = score[(i - 1) * NR + q] - o.lambda * (j - q) * (j - q); if (s > best) { best = s; bj = q; } }
      score[i * NR + j] = best + Math.max(-2, sm[k * NR + j]); from[i * NR + j] = bj;
    }
  }
  let jEnd = 0; for (let q = 1; q < NR; q++) if (score[(M - 1) * NR + q] > score[(M - 1) * NR + jEnd]) jEnd = q;
  const path = new Int32Array(M); for (let i = M - 1; i >= 0; i--) { path[i] = jEnd; jEnd = from[i * NR + jEnd]; }
  const pick = (k: number) => path[o.closed ? K + k : k];
  // to a fraction of a millimetre (its peak by a parabola through its three), its weight by its bend, both evened along it
  const off0 = new Float64Array(K), b0 = new Float64Array(K);
  for (let k = 0; k < K; k++) {
    const j = pick(k), y0 = sm[k * NR + Math.max(0, j - 1)], y1 = sm[k * NR + j], y2 = sm[k * NR + Math.min(NR - 1, j + 1)], den = y0 - 2 * y1 + y2;
    const f = j > 0 && j < NR - 1 && den < 0 ? Math.max(-0.5, Math.min(0.5, (0.5 * (y0 - y2)) / den)) : 0;
    off0[k] = (j - R + f) / 1000; b0[k] = y1;
  }
  const even = (x: Float64Array, rounds: number) => {
    let y = x;
    for (let r = 0; r < rounds; r++) {
      const z = new Float64Array(K);
      for (let k = 0; k < K; k++) { let s = 0, c = 0; for (let q = -2; q <= 2; q++) { const kk = o.closed ? (k + q + K) % K : Math.max(0, Math.min(K - 1, k + q)); const wq = 3 - Math.abs(q); s += wq * y[kk]; c += wq; } z[k] = s / c; }
      y = z;
    }
    return y;
  };
  const off = even(off0, 2), smooth = (e: number) => e * e * (3 - 2 * e);
  const weight = even(Float64Array.from(b0, (b) => smooth(Math.max(0, Math.min(1, (b - o.weak) / (o.strong - o.weak))))), 2);
  // the crease's place on her: the walk's point at its offset
  const at = new Float64Array(K * 3);
  for (let k = 0; k < K; k++) {
    const x = off[k] * 1000 + R + H, j = Math.max(0, Math.min(walked[k].length - 2, Math.floor(x))), f = x - j;
    const p = walked[k][j] ?? base[k], q = walked[k][j + 1] ?? p;
    for (let c = 0; c < 3; c++) at[k * 3 + c] = p[c] + f * (q[c] - p[c]);
  }
  return { base: Float64Array.from(base.flat()), across: Float64Array.from(across.flat()), off, at, bend: b0, weight, share: Float64Array.from(share) };
}

/** A place on her and how it lies: its point, its triangle and its weights on that triangle's corners. */
export interface OnHer { readonly x: number; readonly y: number; readonly z: number; readonly tri: number; readonly u: number; readonly v: number; readonly w: number }

/**
 * From a place on her skin, `dist` metres along her skin (signed: negative the other way), the way `across` and kept square to
 * `along` (the line it is walked across), a millimetre at a time -- each step on along her skin's plane there and put back on her
 * skin facing her way, as `creaseAcross` walks. Where her skin runs out (no skin within 4 mm facing her way) it stops there.
 */
export function walkOn(surface: HerSurface, g: SurfaceGrid, start: V3, across: V3, along: V3, dist: number, step = 0.001): OnHer {
  const h0 = g.closest(start[0], start[1], start[2], 0.05);
  if (!h0) return { x: start[0], y: start[1], z: start[2], tri: -1, u: 0, v: 0, w: 0 };
  let p: V3 = [h0.x, h0.y, h0.z], pn = facingAt(surface, h0), last: OnHer = { x: h0.x, y: h0.y, z: h0.z, tri: h0.tri, u: h0.u, v: h0.v, w: h0.w };
  const t = unit(along), sgn = dist < 0 ? -1 : 1;
  let dir: V3 = [across[0] * sgn, across[1] * sgn, across[2] * sgn], left = Math.abs(dist);
  while (left > 1e-7) {
    const s = Math.min(step, left);
    let d = sub(dir, [pn[0] * dot(dir, pn), pn[1] * dot(dir, pn), pn[2] * dot(dir, pn)]);
    d = unit(sub(d, [t[0] * dot(d, t), t[1] * dot(d, t), t[2] * dot(d, t)]));
    const q: V3 = [p[0] + d[0] * s, p[1] + d[1] * s, p[2] + d[2] * s];
    const h = g.closest(q[0], q[1], q[2], 0.004, pn, 0.2);
    if (!h) break;
    const np: V3 = [h.x, h.y, h.z], moved = Math.hypot(...sub(np, p));
    if (moved < s * 0.2) break;
    dir = unit(sub(np, p)); p = np; pn = facingAt(surface, h);
    last = { x: h.x, y: h.y, z: h.z, tri: h.tri, u: h.u, v: h.v, w: h.w };
    left -= s;
  }
  return last;
}
