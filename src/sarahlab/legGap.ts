/**
 * THE SPACE BETWEEN HER LEGS (Joshua, 2026-12-22, of her legs' gap under her crotch: "the average spacing is around
 * 3-4"… which would make the opening never cut into the legs"; of his mannequin marked "6cm" between its legs: "I would
 * make the leg to leg spacing 6cm"; of a 6 cm version beside her own: "How about between what you did and the default?
 * That would look about the same as the mannequin"; of that one, "Let's do halfway").
 *
 * MEASURED on her as the room draws her at 0% (`scripts/data/sarah-v2-shaped-0.bin`), across her between her inner thighs 3 cm
 * under the top of the gap (her crotch, `roof`): 4.5 cm at the front of her opening (z 0), 1.9 at 3 cm behind it, 1.5 at 6 cm behind it (its back) --
 * her thighs meet under it. HALFWAY: 5.3, 4.0 and 3.7.
 *
 * HOW (each part tried against the others and pictured, 2026-12-22). Her inner thighs are carried straight out from her
 * middle, as they are -- a sideways push, never laid onto a plane (that flattened each thigh's inside into a wall) and never
 * pushed on a band of them alone (her thigh bulged back in under the band):
 *   - how far: at each place along her (z), what her gap lacks of `gap` at `at` under its top, half to each side, eased in
 *     at the front of her crotch and out behind her opening (`front`, `back`), the run smoothed;
 *   - how far down: a quarter of it at the top of the gap (a round arch: her crotch's top stays narrow, where her lips are),
 *     all of it from `at` under it, eased out down her thigh by `fade`; a quarter at the top easing out over 4 cm above it;
 *   - across: inside the gap her skin is stretched across (her middle held still: a point's share is how far out it is of
 *     her thigh's own distance from her middle there), on her thigh all of it, eased out from 3 to 12 cm past her inner
 *     thigh across it;
 *   - then evened over her skin (her points welded by place), 20 rounds, her middle and the edge of the region held;
 *   - and `share` of all of it: HALFWAY is half of the 6 cm one (6.8 cm asked: so its gap is 6 cm 3 cm under its top).
 * Only x moves (straight out from her middle).
 *
 * A SHAPE FIELD laid on her as she loads (`shape:legGap`, from `models/sarah-v2-leg-gap.bin`, made by
 * `npx tsx scripts/legGap.mts`), weighed 1 -- but in a birth position (SQUAT, RECLINE), where her inner thighs are held 7.25 cm
 * apart under her opening by `birthGap.ts` (his number of 2026-11-01), measured on her body as it was: it is 0 there.
 * All in her rest frame (metres, +x her left, +y up, +z her front). Her body file is not changed.
 */

export const LEG_GAP_FIELD = 'shape:legGap';
export const LEG_GAP_PATH = 'models/sarah-v2-leg-gap.bin';

/** GAME TUNING but where said. */
export const LEG_GAP = Object.freeze({
  /** her legs' gap asked (metres), `at` under the top of it, before `share` */
  gap: 0.068, at: 0.03,
  /** how far down her thigh the move eases out (metres under the top of the gap) */
  fade: 0.30,
  /** the rounds it is evened over her skin */
  rounds: 20,
  /** HALFWAY (Joshua, 2026-12-22): half of the move to 6 cm */
  share: 0.5,
  /** where her crotch is sliced to measure her gap: z from `zFrom` back to `zTo` in `zStep`, and down from its top in `dyStep`
   * to `dyMost` (metres) */
  zFrom: 0.03, zTo: -0.115, zStep: 0.005, dyStep: 0.005, dyMost: 0.30,
  /** her opening's front (the move eased in over `frontOver` behind z 0) and its back (eased out from `backFrom` over
   * `backOver`) */
  frontOver: 0.025, backFrom: -0.08, backOver: 0.03,
  /** her middle, held still (metres either side of it) */
  middle: 0.0015,
  /** the region the move lives in: |x|, z, and how far over and under the top of the gap */
  region: { x: 0.17, zFront: 0.10, zBack: -0.20, over: 0.10, under: 0.34 },
});

const ss = (t: number) => { const u = Math.min(1, Math.max(0, t)); return u * u * (3 - 2 * u); };

/** The stations her gap is measured at: z (front to back) and how far under the top of the gap (negative). */
export function legGapStations(): { z: number[]; dy: number[] } {
  const z: number[] = [], dy: number[] = [];
  for (let k = 0; LEG_GAP.zFrom - k * LEG_GAP.zStep > LEG_GAP.zTo - 1e-9; k++) z.push(LEG_GAP.zFrom - k * LEG_GAP.zStep);
  for (let k = 1; k * LEG_GAP.dyStep < LEG_GAP.dyMost - 1e-9; k++) dy.push(-k * LEG_GAP.dyStep);
  return { z, dy };
}

/** Her triangles that can cross her crotch's slices (in a box round it). */
function crotchTriangles(pos: ArrayLike<number>, index: ArrayLike<number>): number[] {
  const out: number[] = [];
  for (let t = 0; t < index.length; t += 3) {
    let x = 0, y = 0, z = 0;
    for (let k = 0; k < 3; k++) { const i = index[t + k] * 3; x += pos[i]; y += pos[i + 1]; z += pos[i + 2]; }
    x /= 3; y /= 3; z /= 3;
    if (Math.abs(x) < 0.2 && y > 0.5 && y < 1.0 && z > -0.2 && z < 0.12) out.push(t);
  }
  return out;
}

/** Her skin cut at z: its segments in (x, y), four numbers each. */
function sliceAt(pos: ArrayLike<number>, index: ArrayLike<number>, tris: readonly number[], z: number): number[] {
  const segs: number[] = [];
  for (const t of tris) {
    const pts: number[] = [];
    for (let e = 0; e < 3; e++) {
      const i = index[t + e] * 3, j = index[t + (e + 1) % 3] * 3, si = pos[i + 2] - z, sj = pos[j + 2] - z;
      if ((si < 0) !== (sj < 0)) { const u = si / (si - sj); pts.push(pos[i] + u * (pos[j] - pos[i]), pos[i + 1] + u * (pos[j + 1] - pos[i + 1])); }
    }
    if (pts.length === 4) segs.push(...pts);
  }
  return segs;
}

/** Where a slice's segments cross axis = v (0: x = v, read y; 1: y = v, read x), inside (lo, hi). */
function crossings(segs: readonly number[], axis: 0 | 1, v: number, lo: number, hi: number): number[] {
  const out: number[] = [], o = 1 - axis;
  for (let s = 0; s < segs.length; s += 4) {
    const a = segs[s + axis], b = segs[s + 2 + axis];
    if ((a - v) * (b - v) >= 0) continue;
    const u = (v - a) / (b - a), val = segs[s + o] + u * (segs[s + 2 + o] - segs[s + o]);
    if (val > lo && val < hi) out.push(val);
  }
  return out;
}

/**
 * Her gap between her inner thighs: at each z, the top of it (`roof`, metres up, NaN where her middle is not crossed) and
 * across at each depth under it (NaN where a side is not crossed).
 */
export function legGapsAcross(pos: ArrayLike<number>, index: ArrayLike<number>, zs: readonly number[], dys: readonly number[]): { roof: number[]; gap: number[][] } {
  const tris = crotchTriangles(pos, index), roof: number[] = [], gap: number[][] = [];
  for (const z of zs) {
    const segs = sliceAt(pos, index, tris, z), ys = crossings(segs, 0, 0, 0.70, 0.95);
    if (!ys.length) { roof.push(NaN); gap.push(dys.map(() => NaN)); continue; }
    const r = Math.min(...ys); roof.push(r);
    gap.push(dys.map((dy) => {
      const xs = crossings(segs, 1, r + dy, -0.14, 0.14);
      let R = Infinity, L = -Infinity;
      for (const x of xs) { if (x > 0) R = Math.min(R, x); else if (x < 0) L = Math.max(L, x); }
      return Number.isFinite(R) && Number.isFinite(L) ? R - L : NaN;
    }));
  }
  return { roof, gap };
}

/** np.interp: x in an increasing list, held at its ends. */
function interp(x: number, xp: readonly number[], fp: readonly number[]): number {
  if (Number.isNaN(x)) return NaN;
  if (x <= xp[0]) return fp[0];
  if (x >= xp[xp.length - 1]) return fp[fp.length - 1];
  let i = 0; while (xp[i + 1] < x) i++;
  const t = (x - xp[i]) / (xp[i + 1] - xp[i]);
  return fp[i] + t * (fp[i + 1] - fp[i]);
}

/** Bilinear on a grid, carried on straight past its edges (scipy's RegularGridInterpolator with no fill). */
function grid2(ga: readonly number[], gb: readonly number[], v: readonly (readonly number[])[], a: number, b: number): number {
  const cell = (g: readonly number[], x: number) => { let i = 0; while (i < g.length - 2 && g[i + 1] < x) i++; return [i, (x - g[i]) / (g[i + 1] - g[i])] as const; };
  const [i, s] = cell(ga, a), [j, t] = cell(gb, b);
  return (1 - s) * ((1 - t) * v[i][j] + t * v[i][j + 1]) + s * ((1 - t) * v[i + 1][j] + t * v[i + 1][j + 1]);
}

/**
 * Her inner thighs' move: each point of her skin that moves, its move (metres, her rest frame) and its normal's change.
 * `pos`: her points in her rest metres as the room draws her at 0%; `index`: her triangles.
 */
export function legGapField(pos: Float32Array, index: ArrayLike<number>): { index: Uint32Array; move: Float32Array; normal: Float32Array } {
  const L = LEG_GAP, n = pos.length / 3, { z: Z, dy: DYG } = legGapStations();
  const { roof: yr, gap: CUR } = legGapsAcross(pos, index, Z, DYG);
  const front = Z.map((z) => 1 - ss((z - 0) / L.frontOver)), back = Z.map((z) => 1 - ss((L.backFrom - z) / L.backOver));
  // how far each side moves at each z: what the gap lacks of `gap` at `at` under its top, halved, eased, smoothed
  let k3 = 0; for (let k = 1; k < DYG.length; k++) if (Math.abs(DYG[k] + L.at) < Math.abs(DYG[k3] + L.at)) k3 = k;
  let D = Z.map((_, k) => { const g = CUR[k][k3], d = Math.max(0, L.gap - g) / 2; return (Number.isNaN(d) ? 0 : d) * front[k] * back[k]; });
  for (let r = 0; r < 6; r++) D = D.map((d, k) => 0.25 * D[Math.max(0, k - 1)] + 0.5 * d + 0.25 * D[Math.min(D.length - 1, k + 1)]);
  const nZ = Z.map((z) => -z), nDy = DYG.map((d) => -d), half = CUR.map((row) => row.map((g) => (Number.isNaN(g) ? 0.01 : g / 2)));
  // her points welded by place (her skin is cut along her picture's seams: evened apart, the seams would open)
  const key = new Map<string, number>(), inv = new Uint32Array(n), Q: number[] = [];
  for (let i = 0; i < n; i++) {
    const k = `${Math.round(pos[i * 3] / 1e-5)},${Math.round(pos[i * 3 + 1] / 1e-5)},${Math.round(pos[i * 3 + 2] / 1e-5)}`;
    let w = key.get(k);
    if (w === undefined) { w = Q.length / 3; key.set(k, w); Q.push(pos[i * 3], pos[i * 3 + 1], pos[i * 3 + 2]); }
    inv[i] = w;
  }
  const m = Q.length / 3, edges = new Set<number>(), ea: number[] = [], eb: number[] = [];
  for (let t = 0; t < index.length; t += 3) for (let e = 0; e < 3; e++) {
    let a = inv[index[t + e]], b = inv[index[t + (e + 1) % 3]];
    if (a === b) continue; if (a > b) [a, b] = [b, a];
    const k = a * m + b; if (edges.has(k)) continue; edges.add(k); ea.push(a); eb.push(b);
  }
  const u = new Float64Array(m), hold = new Uint8Array(m);
  for (let w = 0; w < m; w++) {
    const x = Q[w * 3], y = Q[w * 3 + 1], z = Q[w * 3 + 2], dy = y - interp(-z, nZ, yr);
    const inRegion = Math.abs(x) < L.region.x && z > L.region.zBack && z < L.region.zFront && dy > -L.region.under && dy < L.region.over;
    if (!inRegion || Math.abs(x) < L.middle) { hold[w] = 1; continue; }
    const Dz = interp(-z, nZ, D);
    let f = dy >= -L.at ? 0.25 + 0.75 * ss(-dy / L.at) : 1 - ss((-L.at - dy) / (L.fade - L.at));
    if (dy > 0) f = 0.25 * (1 - ss(dy / 0.04));
    const wq = Math.max(grid2(nZ, nDy, half, -z, Math.min(0.295, Math.max(0.005, -dy))), 0.003), ax = Math.abs(x);
    const g = ax <= wq ? ax / wq : 1 - ss((ax - wq - 0.03) / 0.09);
    u[w] = Math.sign(x) * Dz * f * g * L.share;
  }
  // (outside the region and at her middle it is held at nothing as it is evened)
  const deg = new Float64Array(m); for (let e = 0; e < ea.length; e++) { deg[ea[e]]++; deg[eb[e]]++; }
  let cur = u;
  for (let r = 0; r < L.rounds; r++) {
    const acc = new Float64Array(m);
    for (let e = 0; e < ea.length; e++) { acc[ea[e]] += cur[eb[e]]; acc[eb[e]] += cur[ea[e]]; }
    const next = new Float64Array(m);
    for (let w = 0; w < m; w++) next[w] = hold[w] ? cur[w] : 0.5 * cur[w] + 0.5 * acc[w] / Math.max(deg[w], 1);
    cur = next;
  }
  // her normals' change (welded, area-weighed), before and after
  const normals = (dx: Float64Array | null) => {
    const N = new Float64Array(m * 3);
    for (let t = 0; t < index.length; t += 3) {
      const a = inv[index[t]], b = inv[index[t + 1]], c = inv[index[t + 2]];
      const P = (w: number, k: number) => Q[w * 3 + k] + (k === 0 && dx ? dx[w] : 0);
      const ux = P(b, 0) - P(a, 0), uy = P(b, 1) - P(a, 1), uz = P(b, 2) - P(a, 2), vx = P(c, 0) - P(a, 0), vy = P(c, 1) - P(a, 1), vz = P(c, 2) - P(a, 2);
      const fx = uy * vz - uz * vy, fy = uz * vx - ux * vz, fz = ux * vy - uy * vx;
      for (const w of [a, b, c]) { N[w * 3] += fx; N[w * 3 + 1] += fy; N[w * 3 + 2] += fz; }
    }
    for (let w = 0; w < m; w++) { const l = Math.hypot(N[w * 3], N[w * 3 + 1], N[w * 3 + 2]) || 1; N[w * 3] /= l; N[w * 3 + 1] /= l; N[w * 3 + 2] /= l; }
    return N;
  };
  const N0 = normals(null), N1 = normals(cur);
  const idx: number[] = [], mv: number[] = [], dn: number[] = [];
  for (let i = 0; i < n; i++) {
    const w = inv[i], d = [N1[w * 3] - N0[w * 3], N1[w * 3 + 1] - N0[w * 3 + 1], N1[w * 3 + 2] - N0[w * 3 + 2]];
    if (Math.abs(cur[w]) < 1e-7 && Math.hypot(d[0], d[1], d[2]) < 1e-5) continue;
    idx.push(i); mv.push(cur[w], 0, 0); dn.push(...d);
  }
  return { index: Uint32Array.from(idx), move: Float32Array.from(mv), normal: Float32Array.from(dn) };
}

/** The file: 'LGP1', its count, its points (Uint32), their moves (metres) and their normals' change (Float32, three each). */
const MAGIC = 0x3150474c; // 'LGP1'
export function encodeLegGap(f: { index: Uint32Array; move: Float32Array; normal: Float32Array }): Uint8Array {
  const c = f.index.length, out = new ArrayBuffer(8 + c * 4 + c * 24), v = new DataView(out);
  v.setUint32(0, MAGIC, true); v.setUint32(4, c, true);
  new Uint32Array(out, 8, c).set(f.index);
  new Float32Array(out, 8 + c * 4, c * 3).set(f.move);
  new Float32Array(out, 8 + c * 16, c * 3).set(f.normal);
  return new Uint8Array(out);
}
export function parseLegGap(buf: ArrayBuffer): { index: Uint32Array; move: Float32Array; normal: Float32Array } | null {
  if (buf.byteLength < 8) return null;
  const v = new DataView(buf), c = v.getUint32(4, true);
  if (v.getUint32(0, true) !== MAGIC || buf.byteLength !== 8 + c * 28) return null;
  return { index: new Uint32Array(buf.slice(8, 8 + c * 4)), move: new Float32Array(buf.slice(8 + c * 4, 8 + c * 16)), normal: new Float32Array(buf.slice(8 + c * 16, 8 + c * 28)) };
}
export async function loadLegGap(url: string): Promise<{ index: Uint32Array; move: Float32Array; normal: Float32Array } | null> {
  try { const r = await fetch(url); return r.ok ? parseLegGap(await r.arrayBuffer()) : null; } catch { return null; }
}
