/**
 * A GAME SKIN'S PLACES CARRIED ONLY BY POINTS OF HERS THAT ARE DRAWN (Joshua, 2026-12-23, of our own skin on his phone in
 * T-POSE, LEGS APART, SQUAT and RECLINE: "a few areas need some help like under the arms, under the breasts, and biggest
 * problem is the legs").
 *
 * WHY. A game skin's place is three points of her FILE and a share of each (link.ts), laid on her skin as the room draws it at
 * her full list of triangles. On a phone she is drawn by her LIGHT list (`LIGHT_BODY_TRIANGLES`, skinChoice.ts): the same
 * points, fewer triangles, and 35,085 of her 115,710 points are in none of them (MEASURED 2026-12-23 in the room, `?body=light`).
 * The room's pose corrections -- her groin's and knees' smoothings, her hips' turn, her folds' repair -- are worked out over
 * the triangles she is drawn by, and move only the points those reach; a point in none of them stays where it was while the
 * skin round it slides along her by centimetres. Her own skin never draws such a point; a game skin carried by one did: 43%
 * of our own skin's places lean on one, and SQUATTING 72% of its crumpled places did (a place 7 cm off the mean of its
 * neighbours, where standing the most is 1.4).
 *
 * WHAT. Each place that leans on a point her drawn triangles do not reach is laid again on the nearest of her DRAWN triangles,
 * found where it lies on her rest skin and facing its way, its share of each corner where it falls in that triangle; its
 * carry and its turn are kept. Where a place's carry is to be let go (`dropCarry`), its carry and its turn are set to
 * nothing: it lies on her skin where it was linked and takes her facing there.
 */

/** GAME TUNING: the grid her triangles are found in (metres a cell), and how far a place is looked for (metres). */
export const RELINK = Object.freeze({ cellM: 0.01, reachM: 0.01 });
/** GAME TUNING: a carry let go only if it is longer than this (metres): a hair's carry anywhere is left as it is. */
export const CARRY_DROP_LEAST_M = 0.002;

export interface RelinkLink {
  readonly corners: Uint32Array;
  readonly weights: Float32Array;
  readonly offsets: Float32Array;
  readonly turns?: Float32Array | null;
}
export interface Relinked {
  /** places that leaned on a point her drawn triangles do not reach */
  readonly leaning: number;
  /** of them, laid again on a drawn triangle */
  readonly relinked: number;
  /** of them, none found facing its way within `RELINK.reachM` (left as they were) */
  readonly missed: number;
  /** places whose carry was let go */
  readonly carriesDropped: number;
  /** the farthest a relinked place moved on her rest skin (metres), and the middle and 99th percentile of how far */
  readonly movedM: number;
  readonly movedP50M: number;
  readonly movedP99M: number;
  /** how long it took (the room's: milliseconds) */
  readonly ms?: number;
}

/** The point of triangle abc nearest p, as its share of each corner (`out`), and the squared distance (Ericson's way). */
export function nearestShares(px: number, py: number, pz: number, a: ArrayLike<number>, ia: number, ib: number, ic: number, out: Float64Array): number {
  const ax = a[ia], ay = a[ia + 1], az = a[ia + 2], bx = a[ib], by = a[ib + 1], bz = a[ib + 2], cx = a[ic], cy = a[ic + 1], cz = a[ic + 2];
  const abx = bx - ax, aby = by - ay, abz = bz - az, acx = cx - ax, acy = cy - ay, acz = cz - az, apx = px - ax, apy = py - ay, apz = pz - az;
  const d1 = abx * apx + aby * apy + abz * apz, d2 = acx * apx + acy * apy + acz * apz;
  const done = (u: number, v: number, w: number) => { out[0] = u; out[1] = v; out[2] = w; const x = u * ax + v * bx + w * cx - px, y = u * ay + v * by + w * cy - py, z = u * az + v * bz + w * cz - pz; return x * x + y * y + z * z; };
  if (d1 <= 0 && d2 <= 0) return done(1, 0, 0);
  const bpx = px - bx, bpy = py - by, bpz = pz - bz, d3 = abx * bpx + aby * bpy + abz * bpz, d4 = acx * bpx + acy * bpy + acz * bpz;
  if (d3 >= 0 && d4 <= d3) return done(0, 1, 0);
  const vc = d1 * d4 - d3 * d2;
  if (vc <= 0 && d1 >= 0 && d3 <= 0) { const v = d1 / (d1 - d3); return done(1 - v, v, 0); }
  const cpx = px - cx, cpy = py - cy, cpz = pz - cz, d5 = abx * cpx + aby * cpy + abz * cpz, d6 = acx * cpx + acy * cpy + acz * cpz;
  if (d6 >= 0 && d5 <= d6) return done(0, 0, 1);
  const vb = d5 * d2 - d1 * d6;
  if (vb <= 0 && d2 >= 0 && d6 <= 0) { const w = d2 / (d2 - d6); return done(1 - w, 0, w); }
  const va = d3 * d6 - d5 * d4;
  if (va <= 0 && d4 - d3 >= 0 && d5 - d6 >= 0) { const w = (d4 - d3) / (d4 - d3 + (d5 - d6)); return done(0, 1 - w, w); }
  const den = 1 / (va + vb + vc), v = vb * den, w = vc * den;
  return done(1 - v - w, v, w);
}

/**
 * Lay again, in place, each place of `link` that leans on a point of hers `drawn` does not reach (`rest`: her points where
 * they lie at rest, 3 a point, in her mesh's units; `drawn`: the triangles she is drawn by; `also`: points of hers taken as
 * drawn though no triangle reaches them -- her opening's area, which is drawn by meshes of its own). `dropCarry(p, x, y, z)`
 * (her rest point under the place, her mesh's units): whether this place's carry, when longer than `CARRY_DROP_LEAST_M`, is
 * let go. `restNormal` (her facing at rest, 3 a point): the way a place faces is hers at its corners, weighed -- a link's three
 * corners are in no order of their own, and the way their triangle turns says nothing (MEASURED 2026-12-23: by it, half the
 * places of a forearm or an ankle were laid on the far side of it). Without it, the corners' own triangle's.
 */
export function relinkToDrawn(link: RelinkLink, rest: ArrayLike<number>, drawn: ArrayLike<number>, unitsPerMetre: number, dropCarry?: ((p: number, x: number, y: number, z: number) => boolean) | null, also?: ArrayLike<number> | null, restNormal?: ArrayLike<number> | null): Relinked {
  const { corners: C, weights: W, offsets: O, turns: T } = link, m = C.length / 3, nPoints = rest.length / 3;
  const reached = new Uint8Array(nPoints);
  for (let k = 0; k < drawn.length; k++) reached[drawn[k]] = 1;
  const counted = Uint8Array.from(reached);
  if (also) for (let k = 0; k < also.length; k++) counted[also[k]] = 1;
  const under = (p: number, k: number) => p * 3 + k;
  let carriesDropped = 0;
  const needs: number[] = [];
  for (let p = 0; p < m; p++) {
    let lean = false;
    for (let k = 0; k < 3; k++) if (W[under(p, k)] > 1e-4 && !counted[C[under(p, k)]]) lean = true;
    if (lean) needs.push(p);
    if (dropCarry) {
      let x = 0, y = 0, z = 0;
      for (let k = 0; k < 3; k++) { const c = C[under(p, k)] * 3, w = W[under(p, k)]; x += w * rest[c]; y += w * rest[c + 1]; z += w * rest[c + 2]; }
      if (Math.hypot(O[p * 3], O[p * 3 + 1], O[p * 3 + 2]) > CARRY_DROP_LEAST_M * unitsPerMetre && dropCarry(p, x, y, z)) {
        O[p * 3] = 0; O[p * 3 + 1] = 0; O[p * 3 + 2] = 0;
        if (T) { T[p * 3] = 0; T[p * 3 + 1] = 0; T[p * 3 + 2] = 0; }
        carriesDropped++;
      }
    }
  }
  if (!needs.length) return { leaning: 0, relinked: 0, missed: 0, carriesDropped, movedM: 0, movedP50M: 0, movedP99M: 0 };
  // her drawn triangles in a grid by their bounds
  const cell = RELINK.cellM * unitsPerMetre, nt = drawn.length / 3;
  let lx = Infinity, ly = Infinity, lz = Infinity;
  for (let v = 0; v < nPoints; v++) if (reached[v]) { lx = Math.min(lx, rest[v * 3]); ly = Math.min(ly, rest[v * 3 + 1]); lz = Math.min(lz, rest[v * 3 + 2]); }
  const key = (i: number, j: number, k: number) => (i * 4096 + j) * 4096 + k;
  const grid = new Map<number, number[]>();
  for (let t = 0; t < nt; t++) {
    const a = drawn[t * 3] * 3, b = drawn[t * 3 + 1] * 3, c = drawn[t * 3 + 2] * 3;
    const i0 = Math.floor((Math.min(rest[a], rest[b], rest[c]) - lx) / cell), i1 = Math.floor((Math.max(rest[a], rest[b], rest[c]) - lx) / cell);
    const j0 = Math.floor((Math.min(rest[a + 1], rest[b + 1], rest[c + 1]) - ly) / cell), j1 = Math.floor((Math.max(rest[a + 1], rest[b + 1], rest[c + 1]) - ly) / cell);
    const k0 = Math.floor((Math.min(rest[a + 2], rest[b + 2], rest[c + 2]) - lz) / cell), k1 = Math.floor((Math.max(rest[a + 2], rest[b + 2], rest[c + 2]) - lz) / cell);
    for (let i = i0; i <= i1; i++) for (let j = j0; j <= j1; j++) for (let k = k0; k <= k1; k++) { const g = key(i + 1, j + 1, k + 1); let list = grid.get(g); if (!list) grid.set(g, (list = [])); list.push(t); }
  }
  const sh = new Float64Array(3), best = new Float64Array(3), reach2 = (RELINK.reachM * unitsPerMetre) ** 2, rings = Math.ceil(RELINK.reachM / RELINK.cellM);
  let relinked = 0, missed = 0, moved = 0;
  const moves: number[] = [];
  for (const p of needs) {
    const a = C[p * 3] * 3, b = C[p * 3 + 1] * 3, c = C[p * 3 + 2] * 3, wa = W[p * 3], wb = W[p * 3 + 1], wc = W[p * 3 + 2];
    const px = wa * rest[a] + wb * rest[b] + wc * rest[c], py = wa * rest[a + 1] + wb * rest[b + 1] + wc * rest[c + 1], pz = wa * rest[a + 2] + wb * rest[b + 2] + wc * rest[c + 2];
    // the way it faces: hers at its corners, weighed (or, with none given, the way its corners' triangle turns)
    let fx: number, fy: number, fz: number;
    if (restNormal) { fx = wa * restNormal[a] + wb * restNormal[b] + wc * restNormal[c]; fy = wa * restNormal[a + 1] + wb * restNormal[b + 1] + wc * restNormal[c + 1]; fz = wa * restNormal[a + 2] + wb * restNormal[b + 2] + wc * restNormal[c + 2]; }
    else { const ux = rest[b] - rest[a], uy = rest[b + 1] - rest[a + 1], uz = rest[b + 2] - rest[a + 2], vx = rest[c] - rest[a], vy = rest[c + 1] - rest[a + 1], vz = rest[c + 2] - rest[a + 2]; fx = uy * vz - uz * vy; fy = uz * vx - ux * vz; fz = ux * vy - uy * vx; }
    const faced = fx * fx + fy * fy + fz * fz > 0;
    const ci = Math.floor((px - lx) / cell) + 1, cj = Math.floor((py - ly) / cell) + 1, ck = Math.floor((pz - lz) / cell) + 1;
    let found = -1, d2 = reach2;
    const seen = new Set<number>();
    for (let r = 0; r <= rings; r++) {
      if (found >= 0 && (r - 1) * cell * ((r - 1) * cell) > d2) break;
      for (let i = ci - r; i <= ci + r; i++) for (let j = cj - r; j <= cj + r; j++) for (let k = ck - r; k <= ck + r; k++) {
        if (Math.max(Math.abs(i - ci), Math.abs(j - cj), Math.abs(k - ck)) !== r) continue;
        const list = grid.get(key(i, j, k));
        if (!list) continue;
        for (const t of list) {
          if (seen.has(t)) continue;
          seen.add(t);
          const ta = drawn[t * 3] * 3, tb = drawn[t * 3 + 1] * 3, tc = drawn[t * 3 + 2] * 3;
          if (faced) {
            const sx = rest[tb] - rest[ta], sy = rest[tb + 1] - rest[ta + 1], sz = rest[tb + 2] - rest[ta + 2], qx = rest[tc] - rest[ta], qy = rest[tc + 1] - rest[ta + 1], qz = rest[tc + 2] - rest[ta + 2];
            const gx = sy * qz - sz * qy, gy = sz * qx - sx * qz, gz = sx * qy - sy * qx;
            if (gx * fx + gy * fy + gz * fz <= 0) continue;
          }
          const e = nearestShares(px, py, pz, rest, ta, tb, tc, sh);
          if (e < d2) { d2 = e; found = t; best.set(sh); }
        }
      }
    }
    if (found < 0) { missed++; continue; }
    for (let k = 0; k < 3; k++) { C[p * 3 + k] = drawn[found * 3 + k]; W[p * 3 + k] = best[k]; }
    moved = Math.max(moved, Math.sqrt(d2) / unitsPerMetre); moves.push(Math.sqrt(d2) / unitsPerMetre);
    relinked++;
  }
  moves.sort((x, y) => x - y);
  const at = (q: number) => (moves.length ? moves[Math.min(moves.length - 1, Math.floor(q * moves.length))] : 0);
  return { leaning: needs.length, relinked, missed, carriesDropped, movedM: moved, movedP50M: at(0.5), movedP99M: at(0.99) };
}
