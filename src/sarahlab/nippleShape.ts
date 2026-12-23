/**
 * HER NIPPLES, FLAT TO OUT (Joshua, 2026-11-28: "can we also make the nipples adjustable from flat to out (a slider 0-200%
 * normal is 100% like the belly)"; 2026-12-23, of 0% and of 200%: "Does the nipples when bigger just turn into a wedge? Haha,
 * it looks really pointed and not rounded… also, 0% should be flush with the breasts so nothing protruding out… or if it
 * needs a little bit to not look weird, 0.1mm"). The NIPPLES control (actor/bodyShape.ts), 100 as she is, is two shape
 * fields on her rest shape, each over her BREAST'S OWN SMOOTH CURVE round it -- a quadric fitted to her skin from `fit[0]`
 * to `fit[1]` out (MEASURED 2026-12-23 on her body file: her sculpt is a CONE there, 5.3 mm over that curve at its middle,
 * 4.1 at 3 to 6 mm out, 2.3 at 6 to 9, 1.7, 1.1, 0.7 and none from 18 mm; until then 0% left the cone as it was and eased
 * off only her normal map's relief, and over 100% a narrow bump was stacked on its tip: a spike):
 *   - UNDER 100 `shape:nipplesFlat`, laid at (100 - NIPPLES) / 100: at 0% her cone pressed flush onto that curve (all of it
 *     within `flush[0]`, none past `flush[1]`), and her normal map's relief over her areolas eased off with it
 *     (`skinDetail.ts` `skinNipples`, `skinNippleRelief`);
 *   - OVER 100 `shape:nipples`, laid at (NIPPLES - 100) / 100: at 200% her cone made a ROUNDED nipple on a raised areola --
 *     her areola `areola.h` over the curve, its edge soft over `areola.edge`; her nipple `nipple.h` more, its top round
 *     (level to `nipple.top` of its radius), its sides a smooth S down to the areola at `nipple.r`.
 * Each point moves along her skin's facing there. Where they are: the middle of each areola as her EVEN skin's colour has it
 * (MEASURED 2026-11-28: the points of her chest whose red stands 25 over her skin's there, 242 and 231 of them, half within
 * 6.5 mm of their middle, nine tenths within 13) -- not the most forward point of her breast, 16 mm nearer her middle.
 * Pure: plain arrays in, plain arrays out (rest metres).
 */

type V3 = readonly [number, number, number];

/** Its fields' names: laid by the room on her rest shape as she loads (they are not in her body file). */
export const NIPPLES_FIELD = 'shape:nipples';
export const NIPPLES_FLAT_FIELD = 'shape:nipplesFlat';

export const NIPPLES = Object.freeze({
  /** each areola's middle, her left then her right (rest metres; MEASURED, above) */
  at: [[0.1034, 1.2811, 0.0684], [-0.1032, 1.2806, 0.0685]] as readonly V3[],
  /** her breast's own curve: fitted to her skin from fit[0] to fit[1] out (metres; MEASURED: her cone is none from 18 mm) */
  fit: [0.018, 0.04] as readonly [number, number],
  /** her cone pressed flush at 0%, and her own shape left as it is: all of it within flush[0], none past flush[1] (metres) */
  flush: [0.015, 0.02] as readonly [number, number],
  /** at 200% (metres; GAME TUNING): her nipple `h` over her areola, `r` across to the foot of its sides, its top round
   * and level to `top` of its radius; her areola `h` over her breast's curve, out to `r`, its edge soft over `edge` */
  nipple: { r: 0.005, top: 0.45, h: 0.007 },
  /** at 200%, laid where her skin is (`NipplePiece`): a TEST TUBE (Joshua, 2026-12-23: "it should stay close to the same
   * general dome shape, but more like a test tube") as wide as her own nipple's dome -- `r` its radius, its top a half
   * ball of that radius, `h` over her areola, its foot rounded by `fillet` into the areola (metres; GAME TUNING by eye on
   * her 100% close up: her nipple's dome about 8.5 mm across) */
  tube: { r: 0.00425, h: 0.007, fillet: 0.0015 },
  areola: { r: 0.013, edge: 0.004, h: 0.0015 },
  /** where her normal map's relief is eased off below 100%: all within `r`, none past `r + fade` (metres; GAME TUNING) */
  relief: { r: 0.013, fade: 0.005 },
});

export interface NippleField {
  /** her points moved (her file's own), how far at a weight of 1 (rest metres, three a point), and her facing's change there */
  readonly index: Uint32Array;
  readonly move: Float32Array;
  readonly normal: Float32Array;
  /** the most a point is moved (metres) */
  readonly most: number;
}

const smooth = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

/** Her nipple and areola at 200% over her breast's curve, `r` out from the middle (metres). */
export function nippleAt200(r: number, o = NIPPLES): number {
  return o.areola.h * (1 - smooth(o.areola.r - o.areola.edge, o.areola.r, r)) + o.nipple.h * (1 - smooth(o.nipple.top * o.nipple.r, o.nipple.r, r));
}

/**
 * The test tube at 200% (`NIPPLES.tube`), as where a point `r0` out at her rest goes: its distance out `rho` and height over
 * her breast's curve `h` (her areola's raise and the tube's), metres. Her points within the tube's foot are spread along its
 * profile by their share of the way out -- its half-ball top, its straight side, the round of its foot -- so its side
 * stands straight up; past its foot they stay where they are.
 */
export function nippleTube(r0: number, o = NIPPLES): [number, number] {
  const { r: a, h: H, fillet: fr } = o.tube, cap = (a * Math.PI) / 2, side = Math.max(0, H - a - fr), foot = (fr * Math.PI) / 2, L = cap + side + foot, reach = a + fr;
  const areola = (rho: number) => o.areola.h * (1 - smooth(o.areola.r - o.areola.edge, o.areola.r, rho));
  if (r0 >= reach) return [r0, areola(r0)];
  const s = (r0 / reach) * L;
  let rho: number, h: number;
  if (s <= cap) { const t = s / a; rho = a * Math.sin(t); h = H - a + a * Math.cos(t); }
  else if (s <= cap + side) { rho = a; h = H - a - (s - cap); }
  else { const p = (s - cap - side) / fr; rho = a + fr - fr * Math.cos(p); h = fr - fr * Math.sin(p); }
  return [rho, areola(rho) + h];
}

/** The quadric h = c0 + c1 x + c2 y + c3 x^2 + c4 xy + c5 y^2 that best fits (x, y, h), least squares. */
function quadric(pts: [number, number, number][]): number[] {
  const M = Array.from({ length: 6 }, () => new Array(6).fill(0)), r = new Array(6).fill(0);
  for (const [x, y, h] of pts) { const row = [1, x, y, x * x, x * y, y * y]; for (let p = 0; p < 6; p++) { r[p] += row[p] * h; for (let q = 0; q < 6; q++) M[p][q] += row[p] * row[q]; } }
  for (let p = 0; p < 6; p++) {
    let piv = p; for (let q = p + 1; q < 6; q++) if (Math.abs(M[q][p]) > Math.abs(M[piv][p])) piv = q;
    [M[p], M[piv]] = [M[piv], M[p]]; [r[p], r[piv]] = [r[piv], r[p]];
    if (Math.abs(M[p][p]) < 1e-30) continue;
    for (let q = p + 1; q < 6; q++) { const k = M[q][p] / M[p][p]; for (let s = p; s < 6; s++) M[q][s] -= k * M[p][s]; r[q] -= k * r[p]; }
  }
  const c = new Array(6).fill(0);
  for (let p = 5; p >= 0; p--) { let s = r[p]; for (let q = p + 1; q < 6; q++) s -= M[p][q] * c[q]; c[p] = Math.abs(M[p][p]) < 1e-30 ? 0 : s / M[p][p]; }
  return c;
}

/** Both of her nipples' fields: `out` (over 100%, at 200%) and `flat` (under 100%, at 0%). */
export function nippleFields(rest: ArrayLike<number>, index: ArrayLike<number>, normal: ArrayLike<number>, o = NIPPLES): { out: NippleField; flat: NippleField } {
  const n = rest.length / 3, out = new Float64Array(n * 3), flat = new Float64Array(n * 3);
  for (const c of o.at) {
    // her skin's facing round it (within twice the areola), and a frame square to it
    const f = [0, 0, 0];
    for (let v = 0; v < n; v++) {
      const d = Math.hypot(rest[v * 3] - c[0], rest[v * 3 + 1] - c[1], rest[v * 3 + 2] - c[2]);
      if (d < 2 * o.areola.r && normal[v * 3 + 2] > 0) for (let k = 0; k < 3; k++) f[k] += normal[v * 3 + k];
    }
    const fl = Math.hypot(f[0], f[1], f[2]) || 1; f[0] /= fl; f[1] /= fl; f[2] /= fl;
    const up = Math.abs(f[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0], d0 = up[0] * f[0] + up[1] * f[1] + up[2] * f[2];
    const a = [up[0] - d0 * f[0], up[1] - d0 * f[1], up[2] - d0 * f[2]], al = Math.hypot(a[0], a[1], a[2]); a[0] /= al; a[1] /= al; a[2] /= al;
    const b = [f[1] * a[2] - f[2] * a[1], f[2] * a[0] - f[0] * a[2], f[0] * a[1] - f[1] * a[0]];
    // her breast's front round it (the skin facing her way): its place in the frame, and the curve through it from fit[0] out
    const near: [number, number, number, number][] = [];
    for (let v = 0; v < n; v++) {
      const dx = rest[v * 3] - c[0], dy = rest[v * 3 + 1] - c[1], dz = rest[v * 3 + 2] - c[2];
      if (Math.hypot(dx, dy, dz) > o.fit[1] * 1.25 || normal[v * 3] * f[0] + normal[v * 3 + 1] * f[1] + normal[v * 3 + 2] * f[2] < 0.2) continue;
      near.push([v, dx * a[0] + dy * a[1] + dz * a[2], dx * b[0] + dy * b[1] + dz * b[2], dx * f[0] + dy * f[1] + dz * f[2]]);
    }
    const q = quadric(near.filter(([, x, y]) => { const r = Math.hypot(x, y); return r >= o.fit[0] && r <= o.fit[1]; }).map(([, x, y, h]) => [x, y, h]));
    const curve = (x: number, y: number) => q[0] + q[1] * x + q[2] * y + q[3] * x * x + q[4] * x * y + q[5] * y * y;
    for (const [v, x, y, h] of near) {
      const r = Math.hypot(x, y);
      if (r >= o.flush[1]) continue;
      // her sculpt over her breast's curve, taken in full within flush[0] and not at all from flush[1]
      const over = (h - curve(x, y)) * (1 - smooth(o.flush[0], o.flush[1], r));
      const toFlat = -over, toOut = nippleAt200(r, o) - over;
      for (let k = 0; k < 3; k++) { flat[v * 3 + k] += toFlat * f[k]; out[v * 3 + k] += toOut * f[k]; }
    }
  }
  return { out: packed(out, rest, index, n), flat: packed(flat, rest, index, n) };
}

/** Her nipples' field over 100% (`nippleFields`' `out`). */
export function nippleField(rest: ArrayLike<number>, index: ArrayLike<number>, normal: ArrayLike<number>, o = NIPPLES): NippleField {
  return nippleFields(rest, index, normal, o).out;
}

/** A field's moved points, its moves and her facing's change (worked out on her triangles before and after). */
function packed(move: Float64Array, rest: ArrayLike<number>, index: ArrayLike<number>, n: number): NippleField {
  let most = 0;
  for (let v = 0; v < n; v++) most = Math.max(most, Math.hypot(move[v * 3], move[v * 3 + 1], move[v * 3 + 2]));
  // her facing as it turns (her copies at a seam alike: each by its own triangles, as her file has her normals)
  const after = Float64Array.from(rest as ArrayLike<number>);
  for (let i = 0; i < n * 3; i++) after[i] += move[i];
  const before = facings(rest, index, n), now = facings(after, index, n);
  const out: number[] = [];
  for (let v = 0; v < n; v++) if (move[v * 3] || move[v * 3 + 1] || move[v * 3 + 2] || Math.abs(now[v * 3] - before[v * 3]) + Math.abs(now[v * 3 + 1] - before[v * 3 + 1]) + Math.abs(now[v * 3 + 2] - before[v * 3 + 2]) > 1e-6) out.push(v);
  const idx = Uint32Array.from(out), mv = new Float32Array(idx.length * 3), nr = new Float32Array(idx.length * 3);
  idx.forEach((v, k) => { for (let c = 0; c < 3; c++) { mv[k * 3 + c] = move[v * 3 + c]; nr[k * 3 + c] = now[v * 3 + c] - before[v * 3 + c]; } });
  return { index: idx, move: mv, normal: nr, most };
}

/** Each point's facing from the triangles round its PLACE (its copies at her texture's seams summed together), unit. */
function facings(P: ArrayLike<number>, index: ArrayLike<number>, n: number): Float64Array {
  const key = new Map<string, number>(), place = new Uint32Array(n);
  for (let v = 0; v < n; v++) { const k = `${(+P[v * 3]).toFixed(6)},${(+P[v * 3 + 1]).toFixed(6)},${(+P[v * 3 + 2]).toFixed(6)}`; let p = key.get(k); if (p === undefined) { p = key.size; key.set(k, p); } place[v] = p; }
  const S = new Float64Array(key.size * 3);
  for (let t = 0; t < index.length; t += 3) {
    const a = index[t] * 3, b = index[t + 1] * 3, c = index[t + 2] * 3;
    const ux = P[b] - P[a], uy = P[b + 1] - P[a + 1], uz = P[b + 2] - P[a + 2], vx = P[c] - P[a], vy = P[c + 1] - P[a + 1], vz = P[c + 2] - P[a + 2];
    const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
    for (const i of [index[t], index[t + 1], index[t + 2]]) { const p = place[i] * 3; S[p] += nx; S[p + 1] += ny; S[p + 2] += nz; }
  }
  const out = new Float64Array(n * 3);
  for (let v = 0; v < n; v++) { const p = place[v] * 3, l = Math.hypot(S[p], S[p + 1], S[p + 2]) || 1; out[v * 3] = S[p] / l; out[v * 3 + 1] = S[p + 1] / l; out[v * 3 + 2] = S[p + 2] / l; }
  return out;
}

/**
 * HER NIPPLES LAID WHERE HER SKIN IS (2026-12-23). As two fields on her rest shape, her nipple at 200% was drawn as a cone
 * leaning to one side: her pregnancy's and her breasts' shapes slide her skin's points along her breast, each its own way
 * (MEASURED at her 73% belly, the round peg laid at her rest: its top 2 mm off its middle, and at 4 to 5 mm out 4.0 mm
 * high where it was laid to stand 2.1). So, as her navel is (navelPiece.ts), each nipple is laid on her as she is shaped,
 * after her fields and less her morphs: the curve of her breast fitted round it as it stands now; each point inside
 * `flush[1]` laid out at its own REST place about the nipple, carried by the turn, scale and carry that best take the ring
 * round it (`fit`) from her rest to now -- so the peg stands where her skin's picture has her nipple -- and raised to the
 * height its NIPPLES number gives over that curve: her own sculpt over it at 100%, none of it at 0%, and at 200% a test
 * tube as wide as her own nipple's dome (`nippleTube`: its points spread along the tube's profile, so its side stands
 * straight up). At 100% nothing is written. Its numbers are her mesh's own units.
 */
export interface NippleZone {
  /** each place's copies (her points at one place), `start` into `copies` */
  readonly copies: Uint32Array;
  readonly start: Uint32Array;
  /** each place's rest place about the nipple, in its rest frame (u, v), and its distance out (her mesh's units) */
  readonly rest: Float64Array;
  readonly r: Float64Array;
  /** 1 inside (laid), 2 on the ring (the curve and the carry are fitted to it) */
  readonly flags: Uint8Array;
  /** the zone's triangles (by place), for its facing */
  readonly triangles: Uint32Array;
  /** its rest frame: the nipple and her breast's facing there, and an axis across it */
  readonly c: V3; readonly f: V3; readonly a: V3;
}

export function nippleZones(P: ArrayLike<number>, N: ArrayLike<number>, index: ArrayLike<number>, centres: readonly V3[], perMetre: number, o = NIPPLES): NippleZone[] {
  const n = P.length / 3, zones: NippleZone[] = [];
  for (const c of centres) {
    const f = [0, 0, 0];
    for (let v = 0; v < n; v++) { const d = Math.hypot(P[v * 3] - c[0], P[v * 3 + 1] - c[1], P[v * 3 + 2] - c[2]); if (d < 2 * o.areola.r * perMetre && N[v * 3 + 2] > 0) for (let k = 0; k < 3; k++) f[k] += N[v * 3 + k]; }
    const fl = Math.hypot(f[0], f[1], f[2]) || 1; f[0] /= fl; f[1] /= fl; f[2] /= fl;
    const up = Math.abs(f[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0], d0 = up[0] * f[0] + up[1] * f[1] + up[2] * f[2];
    const a = [up[0] - d0 * f[0], up[1] - d0 * f[1], up[2] - d0 * f[2]], al = Math.hypot(a[0], a[1], a[2]); a[0] /= al; a[1] /= al; a[2] /= al;
    const b = [f[1] * a[2] - f[2] * a[1], f[2] * a[0] - f[0] * a[2], f[0] * a[1] - f[1] * a[0]];
    const placeOf = new Map<string, number>(), copies: number[][] = [], at: number[] = [];
    for (let v = 0; v < n; v++) {
      const dx = P[v * 3] - c[0], dy = P[v * 3 + 1] - c[1], dz = P[v * 3 + 2] - c[2];
      if (Math.hypot(dx, dy, dz) > o.fit[1] * perMetre * 1.1 || N[v * 3] * f[0] + N[v * 3 + 1] * f[1] + N[v * 3 + 2] * f[2] < 0.2) continue;
      const k = `${(+P[v * 3]).toFixed(6)},${(+P[v * 3 + 1]).toFixed(6)},${(+P[v * 3 + 2]).toFixed(6)}`;
      let p = placeOf.get(k); if (p === undefined) { p = copies.length; placeOf.set(k, p); copies.push([]); at.push(dx * a[0] + dy * a[1] + dz * a[2], dx * b[0] + dy * b[1] + dz * b[2]); }
      copies[p].push(v);
    }
    const m = copies.length, rest = Float64Array.from(at), r = new Float64Array(m), flags = new Uint8Array(m);
    for (let p = 0; p < m; p++) { r[p] = Math.hypot(rest[p * 2], rest[p * 2 + 1]); if (r[p] < o.flush[1] * perMetre) flags[p] |= 1; if (r[p] >= o.fit[0] * perMetre && r[p] <= o.fit[1] * perMetre) flags[p] |= 2; }
    const placeOfV = new Map<number, number>(); copies.forEach((cs, p) => cs.forEach((v) => placeOfV.set(v, p)));
    const tri: number[] = [];
    for (let t = 0; t < index.length; t += 3) { const pa = placeOfV.get(index[t]), pb = placeOfV.get(index[t + 1]), pc = placeOfV.get(index[t + 2]); if (pa === undefined || pb === undefined || pc === undefined) continue; if ((flags[pa] | flags[pb] | flags[pc]) & 1 || r[pa] < o.flush[1] * perMetre * 1.3) tri.push(pa, pb, pc); }
    const start = new Uint32Array(m + 1); copies.forEach((cs, p) => { start[p + 1] = start[p] + cs.length; });
    zones.push({ copies: Uint32Array.from(copies.flat()), start, rest, r, flags, triangles: Uint32Array.from(tri), c: [c[0], c[1], c[2]], f: [f[0], f[1], f[2]], a: [a[0], a[1], a[2]] });
  }
  return zones;
}

/** Her morphs' add at a point (`normals` for her facing's), into `out`. */
export type MorphAdd = (v: number, out: number[], normals: boolean) => void;

export class NipplePiece {
  private orig: Float32Array[] = [];
  private written: Float32Array[] = [];
  private key = '';
  /** each zone's point that it always writes (its middle's first copy): what tells whether her fields have put her back */
  private readonly probe: number[];
  constructor(readonly zones: NippleZone[], readonly perMetre: number, readonly o = NIPPLES) {
    this.probe = zones.map((z) => { let best = 0; for (let p = 1; p < z.r.length; p++) if (z.r[p] < z.r[best]) best = p; return z.copies[z.start[best]]; });
  }

  /** Lays her nipples at NIPPLES `pct` on her rest shape `P` (and facing `N`) as her fields left it, less her morphs. */
  apply(P: Float32Array, N: Float32Array | null, morph: MorphAdd, pct: number, morphKey: string): void {
    const o = this.o, U = this.perMetre, g = [0, 0, 0];
    const fresh = this.zones.some((_, i) => !this.written[i] || P[this.probe[i] * 3] !== this.written[i][0]);
    const key = `${pct.toFixed(2)}|${morphKey}`;
    if (!fresh && key === this.key) return;
    // what was there before it wrote (her fields' shape), put back if it is still written over
    this.zones.forEach((z, i) => {
      const cs = z.copies;
      if (!fresh && this.orig[i]) { const O = this.orig[i]; for (let j = 0; j < cs.length; j++) { const s = cs[j] * 3; P[s] = O[j * 6]; P[s + 1] = O[j * 6 + 1]; P[s + 2] = O[j * 6 + 2]; if (N) { N[s] = O[j * 6 + 3]; N[s + 1] = O[j * 6 + 4]; N[s + 2] = O[j * 6 + 5]; } } }
      else { const O = new Float32Array(cs.length * 6); for (let j = 0; j < cs.length; j++) { const s = cs[j] * 3; O[j * 6] = P[s]; O[j * 6 + 1] = P[s + 1]; O[j * 6 + 2] = P[s + 2]; if (N) { O[j * 6 + 3] = N[s]; O[j * 6 + 4] = N[s + 1]; O[j * 6 + 5] = N[s + 2]; } } this.orig[i] = O; }
    });
    this.key = key;
    if (Math.abs(pct - 100) < 1e-6) { this.zones.forEach((_, i) => { this.written[i] = Float32Array.of(P[this.probe[i] * 3]); }); return; }
    const out = Math.max(0, (pct - 100) / 100), flat = Math.max(0, (100 - pct) / 100);
    this.zones.forEach((z) => {
      const m = z.r.length, X = new Float64Array(m * 3);
      for (let p = 0; p < m; p++) { const s = z.copies[z.start[p]]; morph(s, g, false); X[p * 3] = P[s * 3] + g[0]; X[p * 3 + 1] = P[s * 3 + 1] + g[1]; X[p * 3 + 2] = P[s * 3 + 2] + g[2]; }
      // the ring as it stands: its plane, a frame in it, and each point there
      let cx = 0, cy = 0, cz = 0, k = 0;
      for (let p = 0; p < m; p++) if (z.flags[p] & 2) { cx += X[p * 3]; cy += X[p * 3 + 1]; cz += X[p * 3 + 2]; k++; }
      if (k < 8) return;
      cx /= k; cy /= k; cz /= k;
      const C = [0, 0, 0, 0, 0, 0];
      for (let p = 0; p < m; p++) if (z.flags[p] & 2) { const a = X[p * 3] - cx, b = X[p * 3 + 1] - cy, c = X[p * 3 + 2] - cz; C[0] += a * a; C[1] += a * b; C[2] += a * c; C[3] += b * b; C[4] += b * c; C[5] += c * c; }
      let nrm = smallestAxis(C); if (nrm[0] * z.f[0] + nrm[1] * z.f[1] + nrm[2] * z.f[2] < 0) nrm = [-nrm[0], -nrm[1], -nrm[2]];
      const da = z.a[0] * nrm[0] + z.a[1] * nrm[1] + z.a[2] * nrm[2];
      let e1 = [z.a[0] - da * nrm[0], z.a[1] - da * nrm[1], z.a[2] - da * nrm[2]]; const l1 = Math.hypot(e1[0], e1[1], e1[2]) || 1; e1 = [e1[0] / l1, e1[1] / l1, e1[2] / l1];
      const e2 = [nrm[1] * e1[2] - nrm[2] * e1[1], nrm[2] * e1[0] - nrm[0] * e1[2], nrm[0] * e1[1] - nrm[1] * e1[0]];
      const L = new Float64Array(m * 3);
      for (let p = 0; p < m; p++) { const a = X[p * 3] - cx, b = X[p * 3 + 1] - cy, c = X[p * 3 + 2] - cz; L[p * 3] = a * e1[0] + b * e1[1] + c * e1[2]; L[p * 3 + 1] = a * e2[0] + b * e2[1] + c * e2[2]; L[p * 3 + 2] = a * nrm[0] + b * nrm[1] + c * nrm[2]; }
      // the curve of her breast through the ring as it stands
      const ring: [number, number, number][] = []; for (let p = 0; p < m; p++) if (z.flags[p] & 2) ring.push([L[p * 3], L[p * 3 + 1], L[p * 3 + 2]]);
      const q = quadric(ring), curve = (u: number, v: number) => q[0] + q[1] * u + q[2] * v + q[3] * u * u + q[4] * u * v + q[5] * v * v;
      // the turn, scale and carry that best take the ring from its rest places to now (in the plane)
      let mx0 = 0, my0 = 0, mx1 = 0, my1 = 0; for (let p = 0; p < m; p++) if (z.flags[p] & 2) { mx0 += z.rest[p * 2]; my0 += z.rest[p * 2 + 1]; mx1 += L[p * 3]; my1 += L[p * 3 + 1]; }
      mx0 /= k; my0 /= k; mx1 /= k; my1 /= k;
      let sxx = 0, sxy = 0, s00 = 0;
      for (let p = 0; p < m; p++) if (z.flags[p] & 2) { const x0 = z.rest[p * 2] - mx0, y0 = z.rest[p * 2 + 1] - my0, x1 = L[p * 3] - mx1, y1 = L[p * 3 + 1] - my1; sxx += x0 * x1 + y0 * y1; sxy += x0 * y1 - y0 * x1; s00 += x0 * x0 + y0 * y0; }
      const sc = Math.hypot(sxx, sxy) / (s00 || 1), cs = sxx / (Math.hypot(sxx, sxy) || 1), sn = sxy / (Math.hypot(sxx, sxy) || 1);
      const carried = (p: number): [number, number] => { const x0 = z.rest[p * 2] - mx0, y0 = z.rest[p * 2 + 1] - my0; return [mx1 + sc * (cs * x0 - sn * y0), my1 + sc * (sn * x0 + cs * y0)]; };
      // each point inside: laid out and raised (about her nipple's middle as the ring carries it)
      const mid = (() => { const x0 = -mx0, y0 = -my0; return [mx1 + sc * (cs * x0 - sn * y0), my1 + sc * (sn * x0 + cs * y0)]; })();
      const F = Float64Array.from(X);
      for (let p = 0; p < m; p++) {
        if (!(z.flags[p] & 1)) continue;
        const share = 1 - smoothStep(o.flush[0] * U, o.flush[1] * U, z.r[p]);
        let u = L[p * 3], v = L[p * 3 + 1];
        const over = L[p * 3 + 2] - curve(u, v);
        let h: number;
        if (out > 0) {
          // where the tube puts it: out from the nipple's middle as the ring carries it, at the tube's distance and height
          const lay = out * share, [cu, cv] = carried(p), [rho, th] = nippleTube(z.r[p] / U, o), k = z.r[p] > 1e-12 ? (rho * U) / z.r[p] : 0;
          const tu = mid[0] + (cu - mid[0]) * k, tv = mid[1] + (cv - mid[1]) * k;
          u += lay * (tu - u); v += lay * (tv - v);
          h = curve(u, v) + over * (1 - lay) + lay * th * U;
        } else h = curve(u, v) + over * (1 - flat * share);
        F[p * 3] = cx + u * e1[0] + v * e2[0] + h * nrm[0];
        F[p * 3 + 1] = cy + u * e1[1] + v * e2[1] + h * nrm[1];
        F[p * 3 + 2] = cz + u * e1[2] + v * e2[2] + h * nrm[2];
      }
      // its facing as laid, and written back less her morphs
      const NN = new Float64Array(m * 3), T = z.triangles;
      for (let i = 0; i < T.length; i += 3) {
        const a = T[i] * 3, b = T[i + 1] * 3, c = T[i + 2] * 3;
        const ux = F[b] - F[a], uy = F[b + 1] - F[a + 1], uz = F[b + 2] - F[a + 2], vx = F[c] - F[a], vy = F[c + 1] - F[a + 1], vz = F[c + 2] - F[a + 2];
        const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
        for (const w of [a, b, c]) { NN[w] += nx; NN[w + 1] += ny; NN[w + 2] += nz; }
      }
      for (let p = 0; p < m; p++) {
        if (!(z.flags[p] & 1)) continue;
        const l = Math.hypot(NN[p * 3], NN[p * 3 + 1], NN[p * 3 + 2]) || 1;
        for (let j = z.start[p]; j < z.start[p + 1]; j++) {
          const s = z.copies[j];
          morph(s, g, false); P[s * 3] = F[p * 3] - g[0]; P[s * 3 + 1] = F[p * 3 + 1] - g[1]; P[s * 3 + 2] = F[p * 3 + 2] - g[2];
          if (N) { morph(s, g, true); N[s * 3] = NN[p * 3] / l - g[0]; N[s * 3 + 1] = NN[p * 3 + 1] / l - g[1]; N[s * 3 + 2] = NN[p * 3 + 2] / l - g[2]; }
        }
      }
    });
    this.zones.forEach((_, i) => { this.written[i] = Float32Array.of(P[this.probe[i] * 3]); });
  }
}

const smoothStep = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

/** The unit axis of least spread of a symmetric 3 x 3 (xx, xy, xz, yy, yz, zz): its smallest eigenvector, by inverse iteration. */
function smallestAxis(C: number[]): [number, number, number] {
  const M = [[C[0], C[1], C[2]], [C[1], C[3], C[4]], [C[2], C[4], C[5]]], tr = (C[0] + C[3] + C[5]) * 1e-9 + 1e-30;
  const A = M.map((row, i) => row.map((x, j) => x + (i === j ? tr : 0)));
  const det = (m: number[][]) => m[0][0] * (m[1][1] * m[2][2] - m[1][2] * m[2][1]) - m[0][1] * (m[1][0] * m[2][2] - m[1][2] * m[2][0]) + m[0][2] * (m[1][0] * m[2][1] - m[1][1] * m[2][0]);
  const D = det(A) || 1e-30;
  const inv = [
    [(A[1][1] * A[2][2] - A[1][2] * A[2][1]) / D, (A[0][2] * A[2][1] - A[0][1] * A[2][2]) / D, (A[0][1] * A[1][2] - A[0][2] * A[1][1]) / D],
    [(A[1][2] * A[2][0] - A[1][0] * A[2][2]) / D, (A[0][0] * A[2][2] - A[0][2] * A[2][0]) / D, (A[0][2] * A[1][0] - A[0][0] * A[1][2]) / D],
    [(A[1][0] * A[2][1] - A[1][1] * A[2][0]) / D, (A[0][1] * A[2][0] - A[0][0] * A[2][1]) / D, (A[0][0] * A[1][1] - A[0][1] * A[1][0]) / D],
  ];
  let x = [0.3, 0.5, 0.8];
  for (let it = 0; it < 30; it++) { const y = [inv[0][0] * x[0] + inv[0][1] * x[1] + inv[0][2] * x[2], inv[1][0] * x[0] + inv[1][1] * x[1] + inv[1][2] * x[2], inv[2][0] * x[0] + inv[2][1] * x[1] + inv[2][2] * x[2]]; const l = Math.hypot(y[0], y[1], y[2]) || 1; x = [y[0] / l, y[1] / l, y[2] / l]; }
  return [x[0], x[1], x[2]];
}
