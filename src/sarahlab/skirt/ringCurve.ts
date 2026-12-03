/**
 * A SKIRT'S TOP EDGE IS ONE SMOOTH CURVE THROUGH A FEW ANCHORS (Joshua, 2026-12-03, of the skirts' tops "too wavy": "can
 * leave at 4 minimum like the pencil skirt… as that's a lot of points to track… I would set a max of 8 points").
 *
 * A skirt's ring is `columns` points round her (72), each held to its own spot of her skin, so its top edge followed every
 * small dip of her skin from one spot to the next -- and seated, her skin's own folds at the small of her back (MEASURED
 * 2026-11-17: 1 to 8 mm). Here those points are replaced by the periodic cubic B-spline with `anchors` control points
 * (4 to 8) that lies nearest them all (least squares): one smooth curve round her that keeps her shape at the scale of
 * a hand, and none of her skin's ripples between. Her skin is still its floor: a point the curve takes inside her is put
 * out of her as before, as any held point of the cloth is (`clothSim.ts`, `clothSkirt.ts` `outOfHer`).
 *
 * Pure: plain arrays in and out, in whatever units they are given.
 */

/** The fewest and the most anchors (his: "4 minimum… a max of 8 points"), and the default. GAME TUNING. */
export const RING_ANCHORS = Object.freeze({ least: 4, most: 8, default: 8 });

/** The four weights of a uniform cubic B-spline at `u` (0..1 within a segment), on control points s-1, s, s+1, s+2. */
function basis(u: number, out: number[]): void {
  const u2 = u * u, u3 = u2 * u, v = 1 - u;
  out[0] = (v * v * v) / 6;
  out[1] = (3 * u3 - 6 * u2 + 4) / 6;
  out[2] = (-3 * u3 + 3 * u2 + 3 * u + 1) / 6;
  out[3] = u3 / 6;
}

/** The least-squares fit's matrix for `n` evenly spaced samples round a closed curve and `k` control points: (k x k), and each sample's four weights. */
interface RingFit { readonly n: number; readonly k: number; readonly w: Float64Array; readonly at: Int32Array; readonly inv: Float64Array }
const fits = new Map<string, RingFit>();

function fitFor(n: number, k: number): RingFit {
  const key = `${n}:${k}`;
  const had = fits.get(key);
  if (had) return had;
  const w = new Float64Array(n * 4), at = new Int32Array(n * 4), ata = new Float64Array(k * k), b: number[] = [0, 0, 0, 0];
  for (let i = 0; i < n; i++) {
    const t = (i * k) / n, s = Math.floor(t);
    basis(t - s, b);
    for (let j = 0; j < 4; j++) { w[i * 4 + j] = b[j]; at[i * 4 + j] = (((s - 1 + j) % k) + k) % k; }
    for (let a = 0; a < 4; a++) for (let c = 0; c < 4; c++) ata[at[i * 4 + a] * k + at[i * 4 + c]] += b[a] * b[c];
  }
  // (k x k, symmetric and positive: inverted once by Gauss-Jordan)
  const inv = new Float64Array(k * k), m = Float64Array.from(ata);
  for (let i = 0; i < k; i++) inv[i * k + i] = 1;
  for (let col = 0; col < k; col++) {
    let piv = col;
    for (let r = col + 1; r < k; r++) if (Math.abs(m[r * k + col]) > Math.abs(m[piv * k + col])) piv = r;
    if (piv !== col) for (let c = 0; c < k; c++) { [m[col * k + c], m[piv * k + c]] = [m[piv * k + c], m[col * k + c]]; [inv[col * k + c], inv[piv * k + c]] = [inv[piv * k + c], inv[col * k + c]]; }
    const d = m[col * k + col];
    for (let c = 0; c < k; c++) { m[col * k + c] /= d; inv[col * k + c] /= d; }
    for (let r = 0; r < k; r++) {
      if (r === col) continue;
      const f = m[r * k + col];
      if (f === 0) continue;
      for (let c = 0; c < k; c++) { m[r * k + c] -= f * m[col * k + c]; inv[r * k + c] -= f * inv[col * k + c]; }
    }
  }
  const fit = { n, k, w, at, inv };
  fits.set(key, fit);
  return fit;
}

/**
 * The `n` points of a closed ring (`points`, three a point from slot `from`, evenly spaced round it in order) replaced in
 * place by the smooth curve through `anchors` control points nearest them. Returns how far the furthest point was moved
 * (the units given). `anchors` is held to `RING_ANCHORS`; a ring of fewer points than twice that is left as it is.
 */
export function smoothRing(points: Float32Array, from: number, n: number, anchors: number = RING_ANCHORS.default): number {
  const k = Math.round(Math.min(RING_ANCHORS.most, Math.max(RING_ANCHORS.least, anchors)));
  if (n < 2 * k) return 0;
  const { w, at, inv } = fitFor(n, k), o = from * 3;
  const rhs = new Float64Array(k * 3), ctrl = new Float64Array(k * 3);
  for (let i = 0; i < n; i++) for (let j = 0; j < 4; j++) {
    const c = at[i * 4 + j], q = w[i * 4 + j], p = o + i * 3;
    rhs[c * 3] += q * points[p]; rhs[c * 3 + 1] += q * points[p + 1]; rhs[c * 3 + 2] += q * points[p + 2];
  }
  for (let a = 0; a < k; a++) for (let c = 0; c < k; c++) {
    const q = inv[a * k + c];
    ctrl[a * 3] += q * rhs[c * 3]; ctrl[a * 3 + 1] += q * rhs[c * 3 + 1]; ctrl[a * 3 + 2] += q * rhs[c * 3 + 2];
  }
  let most = 0;
  for (let i = 0; i < n; i++) {
    let x = 0, y = 0, z = 0;
    for (let j = 0; j < 4; j++) { const c = at[i * 4 + j], q = w[i * 4 + j]; x += q * ctrl[c * 3]; y += q * ctrl[c * 3 + 1]; z += q * ctrl[c * 3 + 2]; }
    const p = o + i * 3, d = Math.hypot(x - points[p], y - points[p + 1], z - points[p + 2]);
    if (d > most) most = d;
    points[p] = x; points[p + 1] = y; points[p + 2] = z;
  }
  return most;
}

/**
 * How wavy a closed ring is (`points` from slot `from`, `n` of them): the mean and the most of each point's distance from
 * the middle of its two neighbours (the ring's second difference, the units given). A circle of 72 points 50 cm round has
 * 0.3 mm everywhere; a ripple of a millimetre every few points stands out at once.
 */
export function ringWave(points: ArrayLike<number>, from: number, n: number): { mean: number; most: number; heightSpread: number } {
  let sum = 0, most = 0, lo = Infinity, hi = -Infinity;
  for (let i = 0; i < n; i++) {
    const a = from + ((i + n - 1) % n), b = from + i, c = from + ((i + 1) % n);
    const dx = points[b * 3] - (points[a * 3] + points[c * 3]) / 2, dy = points[b * 3 + 1] - (points[a * 3 + 1] + points[c * 3 + 1]) / 2, dz = points[b * 3 + 2] - (points[a * 3 + 2] + points[c * 3 + 2]) / 2;
    const d = Math.hypot(dx, dy, dz);
    sum += d; if (d > most) most = d;
    const y = points[b * 3 + 1]; if (y < lo) lo = y; if (y > hi) hi = y;
  }
  return { mean: n ? sum / n : 0, most, heightSpread: n ? hi - lo : 0 };
}
