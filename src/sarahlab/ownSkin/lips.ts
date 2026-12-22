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

/** The room's area at rest: each point's place on her skin (rest metres, 3 each), what her lips add there, its triangles. */
export interface RoomLips { readonly rest: Float32Array; readonly move: Float32Array; readonly index: Uint32Array }

/** GAME TUNING: how far from the room's area (metres) a point of ours still takes her lips -- our opening's outer rings lie
 *  between her own shape and her crotch bridged (`OPENING.easeFrom`), a few millimetres off her skin there */
/**
 * `reach`: how far off the room's area a point of ours still reads it (`lipsOn`); `least`: a move under this is no move;
 * `even`: the facing her lips stand out along, evened over our lifted points within this of each other (a linear weight).
 * Lifted along her skin's own facing at each point (her bridged skin's, `fit.ts` `bridgedNear`), they stood in facets down
 * her split: her file's skin in her cleft turns its facing up to 19 degrees from point to point, and a lift of 15 mm along
 * it moves a point up to 5 mm across (MEASURED 2026-12-21). GAME TUNING.
 */
export const OWN_LIPS = Object.freeze({ reach: 0.006, least: 1e-5, even: 0.008 });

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

/**
 * Her lips on our skin by the room's rule: each of our points (`pos`, rest metres) within the lips' reach of her split, moved
 * out along her skin's facing there (`normal`, 3 a point; her bridged skin's, evened over `OWN_LIPS.even`) by `lipProfile` at
 * its distance from her split and its place along it (`q`: 1 her front tip .. -1 her back), shut, with no taper toward an
 * area's edge (the room's area reaches 6.6 to 7.7 cm out beside her split, past the lips' own `width`). `seeds`: the points
 * whose distance and place are known (our opening's, by its chart of her skin about her split: `layOpening`; its place along
 * her split `lipQ`, so her lips round her split's tips); every other point within reach takes them on from those
 * over our quads' edges (Dijkstra). Taken over our quads' edges from her split alone, a point's distance was its path out round
 * the opening's rings, up to a half more than the chart's, and her lips' crest stood nearer her split than the room's.
 */
export function lipsByRule(pos: ArrayLike<number>, quads: ArrayLike<number>, seeds: readonly { v: number; d: number; q: number }[], normal: ArrayLike<number>): { index: Uint32Array; move: Float32Array; most: number; distance: Float64Array } {
  const n = pos.length / 3, nb: number[][] = Array.from({ length: n }, () => []);
  for (let q = 0; q < quads.length; q += 4) for (let k = 0; k < 4; k++) { const a = quads[q + k], b = quads[q + ((k + 1) % 4)]; nb[a].push(b); nb[b].push(a); }
  const reach = 0.035, d = new Float64Array(n).fill(Infinity), qs = new Float64Array(n), heap: [number, number][] = [];
  const push = (e: [number, number]) => { heap.push(e); let i = heap.length - 1; while (i > 0) { const p = (i - 1) >> 1; if (heap[p][0] <= heap[i][0]) break; [heap[p], heap[i]] = [heap[i], heap[p]]; i = p; } };
  const pop = () => { const top = heap[0], last = heap.pop()!; if (heap.length) { heap[0] = last; let i = 0; for (;;) { const l = i * 2 + 1, r = l + 1; let m = i; if (l < heap.length && heap[l][0] < heap[m][0]) m = l; if (r < heap.length && heap[r][0] < heap[m][0]) m = r; if (m === i) break; [heap[m], heap[i]] = [heap[i], heap[m]]; i = m; } } return top; };
  const fixed = new Uint8Array(n);
  for (const s of seeds) { d[s.v] = s.d; qs[s.v] = s.q; fixed[s.v] = 1; push([s.d, s.v]); }
  while (heap.length) {
    const [dist, v] = pop(); if (dist > d[v] || dist > reach) continue;
    for (const u of nb[v]) { if (fixed[u]) continue; const e = Math.hypot(pos[u * 3] - pos[v * 3], pos[u * 3 + 1] - pos[v * 3 + 1], pos[u * 3 + 2] - pos[v * 3 + 2]); if (dist + e < d[u]) { d[u] = dist + e; qs[u] = qs[v]; push([d[u], u]); } }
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
  return { index: Uint32Array.from(index), move, most, distance: d };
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
 * Where her lips' own split lies against ours, in our chart about it: `ahead` past its front tip, `short` of its back tip. Laid
 * on our split, down her middle her lips stood 2 to 3 mm higher than the room's within 15 mm of her split's back tip, and 1 to 2
 * mm lower within 10 mm of its front (MEASURED 2026-12-21, their height at each 5 mm down her middle against the room's area
 * as it draws her bare: at 2.5, 5, 7.5 and 10 mm from her back tip the room's 0.9, 2.7, 4.7 and 7.0 mm, ours 0, 2.5, 5.8 and
 * 9.3). Ended 4 mm sooner at the back and begun 2 mm further forward: 0, 1.1, 4.6 and 7.1, and the room's within 1.3 mm on the
 * median from 6 to 20 mm of either tip (2.5 before). GAME TUNING to the room's area.
 */
export const LIP_SPLIT = Object.freeze({ ahead: 0.002, short: 0.004 });

/** A place's share along her lips' split and its distance from it (`lipsByRule`'s seed), at (x, y) in our chart about our split, whose back tip is `length` along it. */
export function lipSeed(x: number, y: number, length: number, split: { ahead: number; short: number } = LIP_SPLIT): { q: number; d: number } {
  const along = y + split.ahead, l = length + split.ahead - split.short;
  return { q: lipQ(x, along, l), d: along < 0 ? Math.hypot(x, along) : along > l ? Math.hypot(x, along - l) : Math.abs(x) };
}
