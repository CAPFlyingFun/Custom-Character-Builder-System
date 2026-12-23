/**
 * OUR OWN SKIN: HER OUTER LIPS, CARRIED FROM THE ROOM (2026-12-21; Joshua, of our own skin's remaining parts: "it will affect the
 * clothing especially around the opening... but still keep it link it to the clothing visible slider for manual adjustments but
 * leave auto the default"). The room rebuilds her opening's area as a mesh of its own (`vulvaMesh.ts`) and, bare, shapes her
 * outer lips on it (`VULVA_OPEN`'s rise, crest and rounded edge: up to 15 mm out of her skin beside her split, as approved);
 * dressed, as much of that shape as shows through (VULVA DETAIL). Here that shape is MEASURED from the room
 * BY THE ROOM'S OWN RULE (`vulvaMesh.ts` `lipProfile`: VULVA_OPEN's numbers, shut) at each of our points' distance from her
 * split along our skin and its place along her split (`lipsByRule`), along her own skin's facing there. Read off the room's
 * area as it draws her instead (`scripts/probe-vulva-lips.mjs` writes `scripts/data/sarah-v2-vulva-lips.bin`, `lipsOn`), the
 * lips stood in steps along her split from one of our points to the next -- 1.7 mm on the mean along its innermost rings, up
 * to 5 (MEASURED 2026-12-21): the room lays them by its area's own columns, which are uneven along her split, and draws them
 * with her skin's pictures over them. That reading is kept to hold ours to the room's (`tests/ownSkinLips.test.ts`). Our
 * opening (`patches.ts`) is cut finer toward her split to draw them; they reach past it onto the gusset's sides and the first
 * rings of her legs, and those points take them too. A garment draws `keep` of them where it covers her (`garment.ts`
 * `detailShares`, its VULVA DETAIL: AUTO by its fabric, or set by hand). Pure.
 */
import { SurfaceGrid } from '../gameSkin/surfaceGrid';
import { lipProfile } from '../vulvaMesh';
import { OWN_PART } from './template';
import { OWN_OPENING_PART } from './patches';

/** The room's area at rest: each point's place on her skin (rest metres, 3 each), what her lips add there, its triangles. */
export interface RoomLips { readonly rest: Float32Array; readonly move: Float32Array; readonly index: Uint32Array }

/** GAME TUNING: how far from the room's area (metres) a point of ours still takes her lips -- our opening's outer rings lie
 *  between her own shape and her crotch bridged (`OPENING.easeFrom`), a few millimetres off her skin there */
/**
 * `reach`: how far off the room's area a point of ours still reads it (`lipsOn`); `least`: a move under this is no move;
 * `even`: the facing her lips stand out along, evened over our lifted points within this of each other (a linear weight).
 * Lifted along her skin's own facing at each point (her bridged skin's, `fit.ts` `bridgedNear`), they stood in facets down
 * her split: her file's skin in her cleft turns its facing up to 19 degrees from point to point, and a lift of 15 mm along
 * it moves a point up to 5 mm across (MEASURED 2026-12-21). `soft`: the most of a lip's move toward her split that is kept,
 * its move eased into it (`keepApart`); `frame`: her split's frame there evened along it over this either way. GAME TUNING.
 */
export const OWN_LIPS = Object.freeze({ reach: 0.006, least: 1e-5, even: 0.008, soft: 0.0003, frame: 0.008 });

/** `scripts/data/sarah-v2-vulva-lips.bin` (`scripts/probe-vulva-lips.mjs` says its layout). */
export function readLips(bytes: Uint8Array): RoomLips {
  const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  if (dv.getUint32(0, true) !== 1) throw new Error('readLips: not a version 1 file of her lips');
  const n = dv.getUint32(4, true), t = dv.getUint32(8, true);
  if (bytes.byteLength !== 12 + n * 24 + t * 12) throw new Error('readLips: its length is not its points\' and triangles\'');
  const f = (at: number, count: number) => { const out = new Float32Array(count); for (let i = 0; i < count; i++) out[i] = dv.getFloat32(at + i * 4, true); return out; };
  const index = new Uint32Array(t * 3); for (let i = 0; i < t * 3; i++) index[i] = dv.getUint32(12 + n * 24 + i * 4, true);
  return { rest: f(12, n * 3), move: f(12 + n * 12, n * 3), index };
}

/** Her lips on our points (rest metres, 3 each): the points they move (`index`), each one's move (`move`, 3 each), the most. */
export function lipsOn(lips: RoomLips, points: ArrayLike<number>, reach: number = OWN_LIPS.reach): { index: Uint32Array; move: Float32Array; most: number } {
  const grid = new SurfaceGrid(lips.rest, lips.index), n = points.length / 3, I = lips.index, M = lips.move;
  let lo = [Infinity, Infinity, Infinity], hi = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i < lips.rest.length; i += 3) for (let k = 0; k < 3; k++) { lo[k] = Math.min(lo[k], lips.rest[i + k]); hi[k] = Math.max(hi[k], lips.rest[i + k]); }
  lo = lo.map((x) => x - reach); hi = hi.map((x) => x + reach);
  const index: number[] = [], move: number[] = [];
  let most = 0;
  for (let v = 0; v < n; v++) {
    const x = points[v * 3], y = points[v * 3 + 1], z = points[v * 3 + 2];
    if (x < lo[0] || x > hi[0] || y < lo[1] || y > hi[1] || z < lo[2] || z > hi[2]) continue;
    const h = grid.closest(x, y, z, reach); if (!h) continue;
    const a = I[h.tri * 3], b = I[h.tri * 3 + 1], c = I[h.tri * 3 + 2];
    const m = [0, 1, 2].map((k) => h.u * M[a * 3 + k] + h.v * M[b * 3 + k] + h.w * M[c * 3 + k]), l = Math.hypot(m[0], m[1], m[2]);
    if (l < OWN_LIPS.least) continue;
    index.push(v); move.push(m[0], m[1], m[2]); most = Math.max(most, l);
  }
  return { index: Uint32Array.from(index), move: Float32Array.from(move), most };
}

/** Her split, for `lipsByRule` to keep her two lips apart by. */
export interface LipSplit {
  /** her split's points from its front tip back (rest metres, 3 each; its two sides lie at one place) */
  readonly pos: ArrayLike<number>;
  /** each one's place along it (its chart's y, metres from its front tip) */
  readonly y: ArrayLike<number>;
}

/**
 * Her lips on our skin by the room's rule: each of our points (`pos`, rest metres) within the lips' reach of her split, moved
 * out along her skin's facing there (`normal`, 3 a point; her bridged skin's, evened over `OWN_LIPS.even`) by `lipProfile` at
 * its distance from her split and its place along it (`q`: 1 her front tip .. -1 her back), shut, with no taper toward an
 * area's edge (the room's area reaches 6.6 to 7.7 cm out beside her split, past the lips' own `width`). `seeds`: the points
 * whose distance and place are known (our opening's, by its chart of her skin about her split: `layOpening`; its place along
 * her split `lipQ`, so her lips round her split's tips); every other point within reach takes them on from those
 * over our quads' edges (Dijkstra). Taken over our quads' edges from her split alone, a point's distance was its path out round
 * the opening's rings, up to a half more than the chart's, and her lips' crest stood nearer her split than the room's.
 * `split`, with each seed's `y` (its chart's place along her split) and `side` (-1 her right, 1 her left, 0 on her split): her two
 * lips kept from passing through one another (`keepApart`).
 */

export function lipsByRule(pos: ArrayLike<number>, quads: ArrayLike<number>, seeds: readonly { v: number; d: number; q: number; y?: number; side?: number }[], normal: ArrayLike<number>, split?: LipSplit): { index: Uint32Array; move: Float32Array; most: number; distance: Float64Array } {
  const n = pos.length / 3, nb: number[][] = Array.from({ length: n }, () => []);
  for (let q = 0; q < quads.length; q += 4) for (let k = 0; k < 4; k++) { const a = quads[q + k], b = quads[q + ((k + 1) % 4)]; nb[a].push(b); nb[b].push(a); }
  const reach = 0.035, d = new Float64Array(n).fill(Infinity), qs = new Float64Array(n), heap: [number, number][] = [];
  const push = (e: [number, number]) => { heap.push(e); let i = heap.length - 1; while (i > 0) { const p = (i - 1) >> 1; if (heap[p][0] <= heap[i][0]) break; [heap[p], heap[i]] = [heap[i], heap[p]]; i = p; } };
  const pop = () => { const top = heap[0], last = heap.pop()!; if (heap.length) { heap[0] = last; let i = 0; for (;;) { const l = i * 2 + 1, r = l + 1; let m = i; if (l < heap.length && heap[l][0] < heap[m][0]) m = l; if (r < heap.length && heap[r][0] < heap[m][0]) m = r; if (m === i) break; [heap[m], heap[i]] = [heap[i], heap[m]]; i = m; } } return top; };
  const fixed = new Uint8Array(n), ys = new Float64Array(n).fill(NaN), sides = new Float64Array(n);
  for (const s of seeds) { d[s.v] = s.d; qs[s.v] = s.q; ys[s.v] = s.y ?? NaN; sides[s.v] = s.side ?? 0; fixed[s.v] = 1; push([s.d, s.v]); }
  while (heap.length) {
    const [dist, v] = pop(); if (dist > d[v] || dist > reach) continue;
    for (const u of nb[v]) { if (fixed[u]) continue; const e = Math.hypot(pos[u * 3] - pos[v * 3], pos[u * 3 + 1] - pos[v * 3 + 1], pos[u * 3 + 2] - pos[v * 3 + 2]); if (dist + e < d[u]) { d[u] = dist + e; qs[u] = qs[v]; ys[u] = ys[v]; sides[u] = sides[v]; push([d[u], u]); } }
  }
  const index: number[] = [], heights: number[] = [];
  let most = 0;
  for (let v = 0; v < n; v++) {
    if (!(d[v] <= reach)) continue;
    const h = lipProfile(d[v], qs[v], 0, 0);
    if (Math.abs(h) < OWN_LIPS.least) continue;
    index.push(v); heights.push(h); most = Math.max(most, h);
  }
  // (the facing evened over the lifted points round each: a grid of cells `even` wide)
  const R = OWN_LIPS.even, cells = new Map<string, number[]>(), key = (x: number, y: number, z: number) => `${Math.floor(x / R)},${Math.floor(y / R)},${Math.floor(z / R)}`;
  index.forEach((v, i) => { const k = key(pos[v * 3], pos[v * 3 + 1], pos[v * 3 + 2]); (cells.get(k) ?? cells.set(k, []).get(k)!).push(i); });
  const move = new Float32Array(index.length * 3);
  index.forEach((v, i) => {
    const cx = Math.floor(pos[v * 3] / R), cy = Math.floor(pos[v * 3 + 1] / R), cz = Math.floor(pos[v * 3 + 2] / R);
    let x = 0, y = 0, z = 0;
    for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) for (let c = -1; c <= 1; c++) for (const j of cells.get(`${cx + a},${cy + b},${cz + c}`) ?? []) {
      const u = index[j], e = Math.hypot(pos[u * 3] - pos[v * 3], pos[u * 3 + 1] - pos[v * 3 + 1], pos[u * 3 + 2] - pos[v * 3 + 2]);
      if (e < R) { const w = 1 - e / R; x += w * normal[u * 3]; y += w * normal[u * 3 + 1]; z += w * normal[u * 3 + 2]; }
    }
    const l = Math.hypot(x, y, z) || 1, h = heights[i];
    move[i * 3] = (h * x) / l; move[i * 3 + 1] = (h * y) / l; move[i * 3 + 2] = (h * z) / l;
  });
  if (split) { keepApart(pos, index, move, ys, sides, normal, split); most = 0; for (let i = 0; i < index.length; i++) most = Math.max(most, Math.hypot(move[i * 3], move[i * 3 + 1], move[i * 3 + 2])); }
  return { index: Uint32Array.from(index), move, most, distance: d };
}

/**
 * HER TWO LIPS NEVER PASS THROUGH ONE ANOTHER (2026-12-22, of the crease where their inner faces met and the twist down the
 * back half of her split; Joshua: "go ahead and work"). Lifted along her bridged skin's facing, each lip went over toward the
 * other: behind her split's middle her split lies at the top of the arch between her inner thighs, whose walls face each other,
 * and the facing there leans 30 to 64 degrees in toward her middle (MEASURED on the lay of 2026-12-22, 4 to 15 mm out from her
 * split): a lip's point 2.6 mm out was carried 2.7 mm across, one 5.7 mm out 6.7 -- every point of each lip past her split, the
 * two lips changing sides (a section across her 42 mm behind her split's front tip: the lips' heights out of her a smooth pair
 * of pillows, their places across her each the other's). (The room's own area does the same, 8 mm across from 2.6 mm out at
 * its back: its inner faces are painted in her opening's tones and pass for lips pressed together; ours are her skin's and
 * showed the line where the two met, wandering as her legs moved.)
 * So a lifted point's move TOWARD her split (in the frame of her split where it is: along it, out of her as its own points'
 * facing has it, across it) is taken out, eased to no more than `soft`; its move away from her split and its other shares are as they
 * were. Her split's own points (its two sides at one place) are not moved across. TRIED AND NOT TAKEN, each pictured: each
 * point kept 0.35 of its distance across her split (two grooves down her lips, a fin between them: a point's height out of her
 * is its move's other share, and a share of it went with the clamp); the move toward her split taken out and the move made as
 * long as it was (her lips flattened into a ridge along her split).
 */
function keepApart(pos: ArrayLike<number>, index: readonly number[], move: Float32Array, ys: Float64Array, sides: Float64Array, normal: ArrayLike<number>, split: LipSplit): void {
  const S = split.y.length;
  if (S < 2) return;
  // her split's frame at each of its points: along it, out of her (its points' facing, the two sides' summed: her own skin's
  // facing over her split, square to it), across it toward her left (+x)
  const at = (k: number, c: number) => split.pos[k * 3 + c];
  const out: number[][] = [];
  for (let k = 0; k < S; k++) {
    let x = 0, y = 0, z = 0;
    for (const v of index) { const e = Math.hypot(pos[v * 3] - at(k, 0), pos[v * 3 + 1] - at(k, 1), pos[v * 3 + 2] - at(k, 2)); if (e < OWN_LIPS.even) { const w = 1 - e / OWN_LIPS.even; x += w * normal[v * 3]; y += w * normal[v * 3 + 1]; z += w * normal[v * 3 + 2]; } }
    out.push([x, y, z]);
  }
  // (both evened along her split over `frame` either way: read a point apart, her split's frame turned from one of its points
  // to the next by up to 15 degrees behind her split's middle (her facing there leaning across her 15 degrees at 49 and 62 mm
  // from its front tip, MEASURED; summed with her two sides weighed alike, the same), and her two lips with it, unevenly along
  // her split: a crease down her right lip by her split's back tip)
  const F = OWN_LIPS.frame;
  const along = (k: number, dy: number): number[] => {
    // her split's place `dy` along it from its point k (held at its tips)
    const yy = Math.max(split.y[0], Math.min(split.y[S - 1], split.y[k] + dy));
    let j = 0; while (j < S - 2 && split.y[j + 1] < yy) j++;
    const f = Math.max(0, Math.min(1, (yy - split.y[j]) / Math.max(1e-9, split.y[j + 1] - split.y[j])));
    return [0, 1, 2].map((c) => at(j, c) + f * (at(j + 1, c) - at(j, c)));
  };
  const outF = F > 0 ? out.map((_, k) => {
    const o = [0, 0, 0];
    for (let j = 0; j < S; j++) { const e = Math.abs(split.y[j] - split.y[k]); if (e < F) { const w = 1 - e / F, l = Math.hypot(...out[j]) || 1; for (let c = 0; c < 3; c++) o[c] += (w * out[j][c]) / l; } }
    return o;
  }) : out;
  const across = (k: number): number[] => {
    const a = Math.max(0, k - 1), b = Math.min(S - 1, k + 1);
    const pa = F > 0 ? along(k, -F / 2) : [at(a, 0), at(a, 1), at(a, 2)], pb = F > 0 ? along(k, F / 2) : [at(b, 0), at(b, 1), at(b, 2)];
    const t = [pb[0] - pa[0], pb[1] - pa[1], pb[2] - pa[2]], o = outF[k];
    const w = [t[1] * o[2] - t[2] * o[1], t[2] * o[0] - t[0] * o[2], t[0] * o[1] - t[1] * o[0]], l = (w[0] < 0 ? -1 : 1) * (Math.hypot(w[0], w[1], w[2]) || 1);
    return [w[0] / l, w[1] / l, w[2] / l];
  };
  const W = Array.from({ length: S }, (_, k) => across(k));
  // each lifted point's way across her split, unit, toward its own side (none on her split itself)
  const way = new Float64Array(index.length * 3), on = new Uint8Array(index.length);
  index.forEach((v, i) => {
    const side = sides[v], yv = ys[v];
    if (!side || !Number.isFinite(yv)) return;
    // her split's frame where the point is along it (held at its tips)
    let k = 0; while (k < S - 2 && split.y[k + 1] < yv) k++;
    const f = Math.max(0, Math.min(1, (yv - split.y[k]) / Math.max(1e-9, split.y[k + 1] - split.y[k])));
    const w = [0, 1, 2].map((c) => W[k][c] + f * (W[k + 1][c] - W[k][c]));
    const wl = Math.hypot(w[0], w[1], w[2]) || 1;
    for (let c = 0; c < 3; c++) way[i * 3 + c] = (side * w[c]) / wl;
    on[i] = 1;
  });
  for (let i = 0; i < index.length; i++) {
    if (!on[i]) continue;
    // (its move away from her split, `a`: kept; toward it, `a` < 0, eased to no more than `soft`, its slope unbroken at nothing)
    const a = move[i * 3] * way[i * 3] + move[i * 3 + 1] * way[i * 3 + 1] + move[i * 3 + 2] * way[i * 3 + 2], r = OWN_LIPS.soft, b = a >= 0 ? a : r * (Math.exp(a / r) - 1);
    for (let c = 0; c < 3; c++) move[i * 3 + c] += (b - a) * way[i * 3 + c];
  }
}

/**
 * A place's share along her split for her lips (1 her front tip, -1 her back) in a chart about her split ((0, 0) its front tip,
 * (0, `length`) its back): the cosine of its elliptic angle about the split, (r2 - r1) / length, r1 and r2 its distances from the
 * two tips. On her split it is 1 - 2 y / length, as the room's columns have it; round each tip it turns with the place, so her
 * lips round the tip. By its place along her split alone, a place beside a tip took that tip's -1 and her lips stood in a
 * cliff there, from their height a millimetre in front of the tip to nothing beside it (pictured 2026-12-21).
 */
export function lipQ(x: number, y: number, length: number): number {
  return Math.max(-1, Math.min(1, (Math.hypot(x, y - length) - Math.hypot(x, y)) / length));
}

/**
 * HER LIPS' HEIGHT ALONG HER SPLIT, AS THE ROOM'S CREST HAS IT: their crest over its height in the middle (`lipProfile`'s at
 * `q` 0), at our chart's y about our split -- `front` in from its front tip (y), `back` on from its back tip (y less its
 * length), each a list of [metres, share] read straight between. MEASURED 2026-12-22 off the room's area as it draws her
 * bare at her 0% (`scripts/data/sarah-v2-vulva-lips.bin`, each of its points read at the nearest of our opening's): its crest
 * 0.3 to 3.4 mm in the 14 mm ahead of her split's front tip, 9.4 at the tip, the whole 15 by 25 mm in; 9.4 at 7 mm before its
 * back tip, 6.0 at 1 mm past it, 3.5 at 7 mm past, nothing by 18; evened a little (GAME TUNING).
 * Laid by her elliptic angle about our split (`lipQ`, every place past a tip at 1 or -1: none of the lip), our lips were
 * nothing down her middle ahead of its front tip and stood in two lobes either side of it, 3 to 5 mm higher than the room's
 * (pictured: a notch at its front, boxed by the two lobes), and ended 6 mm sooner than the room's behind its back tip.
 */
export const LIP_CREST = Object.freeze({
  front: [[-0.02, 0], [-0.014, 0.04], [-0.01, 0.13], [-0.006, 0.3], [-0.002, 0.55], [0.002, 0.72], [0.006, 0.85], [0.01, 0.91], [0.014, 0.95], [0.02, 0.99], [0.026, 1]] as const,
  back: [[-0.037, 1], [-0.033, 0.98], [-0.027, 0.955], [-0.023, 0.94], [-0.019, 0.87], [-0.015, 0.8], [-0.011, 0.73], [-0.007, 0.63], [-0.003, 0.47], [0.001, 0.4], [0.005, 0.27], [0.0073, 0.23], [0.0088, 0.14], [0.0118, 0.07], [0.0148, 0.03], [0.0178, 0]] as const,
});

/** a list of [x, y] read straight between, held at its ends */
function readStraight(t: readonly (readonly number[])[], v: number): number {
  if (v <= t[0][0]) return t[0][1];
  for (let i = 1; i < t.length; i++) if (v <= t[i][0]) return t[i - 1][1] + ((v - t[i - 1][0]) / (t[i][0] - t[i - 1][0])) * (t[i][1] - t[i - 1][1]);
  return t[t.length - 1][1];
}

/** her lips' crest along her split at our chart's y (`LIP_CREST`), 0..1 */
export function lipCrest(y: number, length: number, crest: { front: readonly (readonly number[])[]; back: readonly (readonly number[])[] } = LIP_CREST): number {
  return Math.max(0, Math.min(1, readStraight(crest.front, y), readStraight(crest.back, y - length)));
}

/**
 * A place's share along her lips' split and its distance from it (`lipsByRule`'s seed), at (x, y) in our chart about our split,
 * whose back tip is `length` along it: its distance ACROSS the split (|x|: past a tip too, so the two lips run on either side of
 * a groove there, as the room's do), and the share `lipProfile` tapers by to the crest's height there (`lipCrest`).
 */
export function lipSeed(x: number, y: number, length: number): { q: number; d: number } {
  const taper = lipCrest(y, length);
  return { q: Math.sqrt(Math.max(0, 1 - Math.pow(taper, 1 / 0.35))), d: Math.abs(x) };
}

/**
 * THE CREASE BETWEEN HER LIPS' OUTER SIDES AND HER THIGHS, FILLED FROM ITS BOTTOM (2026-12-23; Joshua, of the soft groove left
 * down each side after her inner thighs were evened: "Fix the one issue"). Her lips are lifted out of her bridged skin up to 14
 * mm (`lipsByRule`), and her bridged crotch's floor is no more than 11 to 13 mm either side of her middle before it turns down
 * into her inner thigh: her lips' outer flank rose straight into that corner, a V 5 to 7 mm deep between it and her thigh's wall
 * with an opening of some 50 degrees at its bottom (MEASURED, sections square to her split of the lay of 2026-12-23: at 2 cm
 * behind her split's front tip her lip's crest 6.6 mm out of the crease's bottom, at 3.5 cm 3.6 mm), drawn as a sharp dark line
 * down each side, standing and with her legs apart.
 *
 * Each pass, a point of the zone whose neighbours' middle stands further out of her than it does (a hollow) goes `lambda` of the
 * way out to it -- out along THE WAY HER LIPS ARE LIFTED THERE, their moves within `way` summed (her own facing, evened over
 * `facing`, where no lip is near): one way across the whole crease, so its two sides move together. TRIED FIRST AND TAKEN OUT,
 * each drawn in sections: each point along its own facing (the crease's two sides 0.3 mm apart, facing each other, went across
 * into each other); along her facing evened over 6 mm (at her lip's flank it leans toward her thigh, and the flank's points were
 * carried sideways into a cliff 1.4 mm high); a ball rolled over her (each point in a crevice taken to the ball's surface: the
 * crease's two sides came together on it in a tangle); the evening along her facing evened (it rounded the convex corner where
 * her opening meets her thigh, inward, and folded the leg's first quad there). Ridges are left as they are. Then the points it
 * moved, and those round them, evened (Taubin, `even` rounds). Points at one place (the opening's loop and her legs' and the
 * gusset's first rings, her split's sides) move as one. Its zone: her opening's rings out from `openingRings`, all of the gusset,
 * her legs' first `legRings`, eased in over `ease` rings at their edges, all of it within `full` of her opening's middle and none
 * past `reach`, none within `backFrom` of her split's back tip (its rounded edge: "Her split's back tip, uncrumpled") nor
 * `frontFrom` of its front tip (her lips' hood), all of it by `backTo` and `frontTo`. Added to her lips' moves, so it goes with
 * them (VULVA DETAIL under cloth). All GAME TUNING but where MEASURED.
 */
export const LIP_CREASE = Object.freeze({ passes: 40, lambda: 0.5, way: 0.01, wayFull: 0.02, facing: 0.006, openingRings: 7, legRings: 4, ease: 3, full: 0.05, reach: 0.08, backFrom: 0.015, backTo: 0.035, frontFrom: 0.012, frontTo: 0.03, even: 5, evenFrom: 0.0002 });

export function fillLipCrease(t: { count: number; part: ArrayLike<number>; ring: ArrayLike<number> }, pos: ArrayLike<number>, tris: ArrayLike<number>, lips: { index: ArrayLike<number>; move: ArrayLike<number> }, tips: { front: number; back: number }, tune: Partial<typeof LIP_CREASE> = {}): { index: Uint32Array; move: Float32Array; most: number; filled: number } {
  const T = { ...LIP_CREASE, ...tune }, n = t.count;
  const P = Float64Array.from(pos);
  const lipMove = new Map<number, [number, number, number]>();
  for (let i = 0; i < lips.index.length; i++) { const v = lips.index[i]; lipMove.set(v, [lips.move[i * 3], lips.move[i * 3 + 1], lips.move[i * 3 + 2]]); for (let k = 0; k < 3; k++) P[v * 3 + k] += lips.move[i * 3 + k]; }
  const before = Float64Array.from(P);
  const ss = (a: number, b: number, x: number) => { const s = Math.max(0, Math.min(1, (x - a) / (b - a))); return s * s * (3 - 2 * s); };
  const dist = (v: number, x: number, y: number, z: number) => Math.hypot(P[v * 3] - x, P[v * 3 + 1] - y, P[v * 3 + 2] - z);
  let mx = 0, my = 0, mz = 0, mc = 0;
  for (let v = 0; v < n; v++) if (t.part[v] === OWN_OPENING_PART) { mx += P[v * 3]; my += P[v * 3 + 1]; mz += P[v * 3 + 2]; mc++; }
  const out0 = { index: Uint32Array.from(lips.index), move: Float32Array.from(lips.move), most: 0, filled: 0 };
  if (!mc) return out0;
  mx /= mc; my /= mc; mz /= mc;
  const [bx, by, bz] = [P[tips.back * 3], P[tips.back * 3 + 1], P[tips.back * 3 + 2]], [fx, fy, fz] = [P[tips.front * 3], P[tips.front * 3 + 1], P[tips.front * 3 + 2]];
  const share = new Float64Array(n);
  for (let v = 0; v < n; v++) {
    const p = t.part[v], r = t.ring[v], leg = p === OWN_PART.legL || p === OWN_PART.legR;
    if (!((p === OWN_OPENING_PART && r <= T.openingRings) || p === OWN_PART.crotch || (leg && r <= T.legRings))) continue;
    const rings = p === OWN_OPENING_PART ? 1 - ss(T.openingRings - T.ease, T.openingRings + 1, r) : leg ? 1 - ss(T.legRings - T.ease, T.legRings + 1, r) : 1;
    share[v] = rings * (1 - ss(T.full, T.reach, dist(v, mx, my, mz))) * ss(T.backFrom, T.backTo, dist(v, bx, by, bz)) * ss(T.frontFrom, T.frontTo, dist(v, fx, fy, fz));
  }
  // our facing, and evened over `facing`
  const N = new Float64Array(n * 3);
  for (let q = 0; q < tris.length; q += 3) {
    const a = tris[q], b = tris[q + 1], c = tris[q + 2];
    const ux = P[b * 3] - P[a * 3], uy = P[b * 3 + 1] - P[a * 3 + 1], uz = P[b * 3 + 2] - P[a * 3 + 2], wx = P[c * 3] - P[a * 3], wy = P[c * 3 + 1] - P[a * 3 + 1], wz = P[c * 3 + 2] - P[a * 3 + 2];
    const nx = uy * wz - uz * wy, ny = uz * wx - ux * wz, nz = ux * wy - uy * wx;
    for (const k of [a, b, c]) { N[k * 3] += nx; N[k * 3 + 1] += ny; N[k * 3 + 2] += nz; }
  }
  for (let v = 0; v < n; v++) { const l = Math.hypot(N[v * 3], N[v * 3 + 1], N[v * 3 + 2]) || 1; N[v * 3] /= l; N[v * 3 + 1] /= l; N[v * 3 + 2] /= l; }
  const cells = (r: number, of: Iterable<number>, at: ArrayLike<number>) => { const g = new Map<string, number[]>(); for (const v of of) { const k = `${Math.floor(at[v * 3] / r)},${Math.floor(at[v * 3 + 1] / r)},${Math.floor(at[v * 3 + 2] / r)}`; (g.get(k) ?? g.set(k, []).get(k)!).push(v); } return g; };
  const around = (g: Map<string, number[]>, r: number, at: ArrayLike<number>, v: number, f: (u: number, w: number) => void) => {
    const ci = Math.floor(P[v * 3] / r), cj = Math.floor(P[v * 3 + 1] / r), ck = Math.floor(P[v * 3 + 2] / r);
    for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (let k = -1; k <= 1; k++) for (const u of g.get(`${ci + i},${cj + j},${ck + k}`) ?? []) { const e = Math.hypot(at[u * 3] - P[v * 3], at[u * 3 + 1] - P[v * 3 + 1], at[u * 3 + 2] - P[v * 3 + 2]); if (e <= r) f(u, 1 - e / r); }
  };
  const near: number[] = []; for (let v = 0; v < n; v++) if (dist(v, mx, my, mz) < T.reach + 0.02) near.push(v);
  const gN = cells(T.facing, near, P), gL = cells(T.way, lipMove.keys(), before);
  const W = new Float64Array(n * 3);
  for (let v = 0; v < n; v++) {
    if (!share[v]) continue;
    let sx = 0, sy = 0, sz = 0; around(gN, T.facing, P, v, (u, w) => { sx += w * N[u * 3]; sy += w * N[u * 3 + 1]; sz += w * N[u * 3 + 2]; });
    let l = Math.hypot(sx, sy, sz) || 1; let wx = sx / l, wy = sy / l, wz = sz / l;
    let lx = 0, ly = 0, lz = 0; around(gL, T.way, before, v, (u, w) => { const m = lipMove.get(u)!; lx += w * m[0]; ly += w * m[1]; lz += w * m[2]; });
    const ll = Math.hypot(lx, ly, lz);
    if (ll > 1e-6) { const a = Math.min(1, ll / T.wayFull); wx = a * (lx / ll) + (1 - a) * wx; wy = a * (ly / ll) + (1 - a) * wy; wz = a * (lz / ll) + (1 - a) * wz; l = Math.hypot(wx, wy, wz) || 1; wx /= l; wy /= l; wz /= l; }
    W[v * 3] = wx; W[v * 3 + 1] = wy; W[v * 3 + 2] = wz;
  }
  // points at one place as one
  const rep = new Int32Array(n), at = new Map<string, number>(), members = new Map<number, number[]>();
  for (let v = 0; v < n; v++) { const k = `${Math.round(P[v * 3] * 1e6)},${Math.round(P[v * 3 + 1] * 1e6)},${Math.round(P[v * 3 + 2] * 1e6)}`; const r = at.get(k); if (r === undefined) { at.set(k, v); rep[v] = v; } else { rep[v] = r; (members.get(r) ?? members.set(r, [r]).get(r)!).push(v); } }
  for (const [r, ms] of members) { let s = 0, x = 0, y = 0, z = 0; for (const m of ms) { s = Math.max(s, share[m]); if (share[m]) { x += W[m * 3]; y += W[m * 3 + 1]; z += W[m * 3 + 2]; } } share[r] = s; const l = Math.hypot(x, y, z); if (l > 0) { W[r * 3] = x / l; W[r * 3 + 1] = y / l; W[r * 3 + 2] = z / l; } }
  const nb: number[][] = Array.from({ length: n }, () => []);
  { const seen = new Set<number>(); for (let q = 0; q < tris.length; q += 3) for (let a = 0; a < 3; a++) for (let b = 0; b < 3; b++) if (a !== b) { const x = rep[tris[q + a]], y = rep[tris[q + b]]; if (x === y) continue; const k = x * n + y; if (!seen.has(k)) { seen.add(k); nb[x].push(y); } } }
  const zone: number[] = []; for (let v = 0; v < n; v++) if (share[v] && rep[v] === v && nb[v].length) zone.push(v);
  const inZone = new Uint8Array(n); for (const v of zone) inZone[v] = 1;
  for (let it = 0; it < T.passes; it++) {
    const Q = Float64Array.from(P);
    for (const v of zone) {
      let sx = 0, sy = 0, sz = 0; for (const b of nb[v]) { sx += Q[b * 3]; sy += Q[b * 3 + 1]; sz += Q[b * 3 + 2]; }
      const c = nb[v].length, out = (sx / c - Q[v * 3]) * W[v * 3] + (sy / c - Q[v * 3 + 1]) * W[v * 3 + 1] + (sz / c - Q[v * 3 + 2]) * W[v * 3 + 2];
      if (out <= 0) continue;
      const g = T.lambda * share[v] * out; P[v * 3] += g * W[v * 3]; P[v * 3 + 1] += g * W[v * 3 + 1]; P[v * 3 + 2] += g * W[v * 3 + 2];
    }
  }
  if (T.even) {
    const ev = new Float64Array(n);
    for (const v of zone) if (Math.hypot(P[v * 3] - before[v * 3], P[v * 3 + 1] - before[v * 3 + 1], P[v * 3 + 2] - before[v * 3 + 2]) > T.evenFrom) { ev[v] = 1; for (const b of nb[v]) if (inZone[b]) ev[b] = Math.max(ev[b], 0.5); }
    for (const v of zone) ev[v] *= share[v];
    const step = (lam: number) => { const Q = Float64Array.from(P); for (const v of zone) { if (!ev[v]) continue; let sx = 0, sy = 0, sz = 0; for (const b of nb[v]) { sx += Q[b * 3]; sy += Q[b * 3 + 1]; sz += Q[b * 3 + 2]; } const c = nb[v].length, w = lam * ev[v]; P[v * 3] += w * (sx / c - Q[v * 3]); P[v * 3 + 1] += w * (sy / c - Q[v * 3 + 1]); P[v * 3 + 2] += w * (sz / c - Q[v * 3 + 2]); } };
    for (let r = 0; r < T.even; r++) { step(0.5); step(-0.53); }
  }
  for (const [r, ms] of members) for (const m of ms) for (let k = 0; k < 3; k++) P[m * 3 + k] = P[r * 3 + k];
  let most = 0, filled = 0;
  for (let v = 0; v < n; v++) {
    const d = [P[v * 3] - before[v * 3], P[v * 3 + 1] - before[v * 3 + 1], P[v * 3 + 2] - before[v * 3 + 2]], l = Math.hypot(d[0], d[1], d[2]);
    if (l < 1e-7) continue;
    filled++; most = Math.max(most, l);
    const m = lipMove.get(v) ?? [0, 0, 0]; lipMove.set(v, [m[0] + d[0], m[1] + d[1], m[2] + d[2]]);
  }
  const index = [...lipMove.keys()].sort((a, b) => a - b), move = new Float32Array(index.length * 3);
  index.forEach((v, i) => { const m = lipMove.get(v)!; move[i * 3] = m[0]; move[i * 3 + 1] = m[1]; move[i * 3 + 2] = m[2]; });
  return { index: Uint32Array.from(index), move, most, filled };
}
