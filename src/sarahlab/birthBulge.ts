/**
 * BIRTH BULGE: HER WHOLE OPENING CARRIED OUT, A HILL OF HER SKIN ROUND IT (Joshua, 2026-12-22: "an oval around the opening
 * (I think the same size + 2mm all around it) which offsets outward the whole opening as well separate from the opening
 * slider… from 0-5cm… Basically, should act like a hill offsetting the whole opening outward, while the skin is smooth and
 * blends with gentle curves"; first, 2026-11-01: "at the full 10cm open it is pushed out an additional 5cm").
 *
 * WHAT WAS WRONG (MEASURED 2026-12-22 in the room, RECLINE): the bulge was a dome laid inside her opening's own area alone
 * (`vulvaMesh.ts`), eased to nothing within 2 cm of that area's edge. Opened wide her rim comes within that of the edge, so
 * her rim did not move out at all (the same to the micron at a bulge of 0, 2.5 and 5 cm) while the skin beside it stood up
 * in spikes; and it was the LARGER of her opening's own 2 cm dome and the bulge, the bulge on a curve (its power 1.3), so
 * the slider's first half did nothing in SQUAT and RECLINE (2.03 cm at 50%, where its line says 2.5).
 *
 * NOW: a shape field on her body's skin (`shape:birthBulge`), so her skin round the area takes part. All of her opening's
 * area (every point of it, so her opening at any size, and its rim) and `margin` round it are carried straight out the way
 * her opening faces by the bulge -- a plateau -- and her skin from there falls away to nothing over `reach` in one smooth
 * curve (smootherstep: its slope nothing at both ends). Weighed by the bulge (0..1), `height` metres at 1: straight with the
 * slider, on top of her opening's own dome. Her opening's area reads her skin as it is shaped, so it is carried with it.
 * All in her rest frame (metres, +x her left, +y up, +z her front). GAME TUNING but where said.
 */

export const BIRTH_BULGE_FIELD = 'shape:birthBulge';

export const BIRTH_BULGE = Object.freeze({
  /** laid on her body's skin round her opening's area: since the afternoon of 2026-12-22 as one hill the same both sides
   * (`hillShares`), her opening's area carried with it and lifting her rim the rest of the way as she opens (vulvaMesh.ts
   * `BULGE_IN_AREA`). Until then its full lift covered the whole area, crease to crease and mound to perineum (20 by 24 cm
   * in RECLINE), and fell away over her inner thighs, 3 cm up (MEASURED) */
  onSkin: true,
  /** round her opening's area, carried out whole (metres: his "+ 2mm all around it") */
  margin: 0.002,
  /** how far out from that her skin falls away to nothing (metres) */
  reach: 0.07,
  /** at her opening's bottom (her perineum's side) this much of it, all of it at its top (her mound's side), eased between
   * along her split (Joshua, 2026-12-22: "max top would be 5cm, max bottom would be 4.5cm" -- "basically even all around") */
  bottom: 0.9,
});

/** Along her split, how much of the bulge: `bottom` at its back end and behind, all of it at its front end and ahead,
 * smoothly between. `q`: how far along it from its middle (metres, + toward her front); `half`: half its length. */
export function bulgeLean(q: number, half: number, bottom: number = BIRTH_BULGE.bottom): number {
  const t = half > 0 ? Math.min(1, Math.max(0, (q + half) / (2 * half))) : 1;
  return bottom + (1 - bottom) * t * t * (3 - 2 * t);
}

const smoother = (t: number) => { const u = Math.min(1, Math.max(0, t)); return u * u * u * (u * (u * 6 - 15) + 10); };

/** BIRTH BULGE as a hill of her opening's area (vulvaMesh.ts `BULGE_IN_AREA`): how much of it a point of the area takes,
 * by its way from her rim (`fromRim`, metres) against its way on to the area's nearest edge (`toEdge`): all of it at her
 * rim, none at the edge, one smooth fall between (smootherstep: its slope nothing at both ends). */
export function hillShare(fromRim: number, toEdge: number): number {
  if (!Number.isFinite(toEdge)) return 0;
  const a = Math.max(0, fromRim), b = Math.max(0, toEdge);
  return a + b > 1e-12 ? 1 - smoother(a / (a + b)) : 1;
}

/**
 * BIRTH BULGE AS ONE HILL ON HER SKIN, THE SAME BOTH SIDES (Joshua, 2026-12-22, his line across the hill drawn as one smooth
 * curve from thigh to thigh: "part of her bulge isn't drawn"): every point of her skin within `region` of her opening, by
 * its way ALONG HER SKIN (welded by place) from her split's own skin -- her split's length, `coreWide` either side of it,
 * no more than `coreDeep` out of her opening's plane -- falling from all of it there to none at `side` out to her sides,
 * `front` toward her mound and `back` toward her bottom (his crowning photographs: further toward the mound than toward the
 * bottom; the creases of her thighs about twice the opening's width apart), eased between those by how far along her split
 * a point lies. In her rest frame (metres). Laid in her opening's area alone, ending where her legs' skin first comes into
 * it, it stopped 3.1 cm out on one side and 4 to 4.9 on the other (MEASURED): a lopsided hill. GAME TUNING but where said.
 */
export const BULGE_HILL = { side: 0.045, front: 0.065, back: 0.05, coreWide: 0.008, coreDeep: 0.015, region: 0.18, even: 30 };

export function hillShares(rest: ArrayLike<number>, index: ArrayLike<number>, frame: { centre: readonly [number, number, number]; along: readonly [number, number, number]; out: readonly [number, number, number]; half: number },
  opts: Partial<typeof BULGE_HILL> = {}): Float64Array {
  const o = { ...BULGE_HILL, ...opts }, n = rest.length / 3, c = frame.centre, a = frame.along, u = frame.out, share = new Float64Array(n);
  // her points near her opening, welded by place (her skin is cut along her picture's seams)
  const wkey = new Map<string, number>(), W = new Int32Array(n).fill(-1);
  for (let i = 0; i < n; i++) {
    const dx = rest[i * 3] - c[0], dy = rest[i * 3 + 1] - c[1], dz = rest[i * 3 + 2] - c[2];
    if (dx * dx + dy * dy + dz * dz > o.region * o.region) continue;
    const k = `${Math.round(rest[i * 3] / 1e-5)},${Math.round(rest[i * 3 + 1] / 1e-5)},${Math.round(rest[i * 3 + 2] / 1e-5)}`;
    let w = wkey.get(k); if (w === undefined) { w = wkey.size; wkey.set(k, w); } W[i] = w;
  }
  const m = wkey.size, first = new Int32Array(m).fill(-1); for (let i = 0; i < n; i++) if (W[i] >= 0 && first[W[i]] < 0) first[W[i]] = i;
  const nb: number[][] = Array.from({ length: m }, () => []);
  for (let t = 0; t + 2 < index.length; t += 3) for (let e = 0; e < 3; e++) {
    const i = index[t + e], j = index[t + ((e + 1) % 3)], wi = W[i], wj = W[j];
    if (wi < 0 || wj < 0 || wi === wj) continue;
    const l = Math.hypot(rest[i * 3] - rest[j * 3], rest[i * 3 + 1] - rest[j * 3 + 1], rest[i * 3 + 2] - rest[j * 3 + 2]);
    nb[wi].push(wj, l); nb[wj].push(wi, l);
  }
  const q = (i: number) => (rest[i * 3] - c[0]) * a[0] + (rest[i * 3 + 1] - c[1]) * a[1] + (rest[i * 3 + 2] - c[2]) * a[2];
  const h = (i: number) => (rest[i * 3] - c[0]) * u[0] + (rest[i * 3 + 1] - c[1]) * u[1] + (rest[i * 3 + 2] - c[2]) * u[2];
  // the way along her skin from her split's own skin (Dijkstra)
  const dist = new Float64Array(m).fill(Infinity), heap: number[] = [], key: number[] = [];
  const push = (p: number, d: number) => { heap.push(p); key.push(d); let i = heap.length - 1; while (i > 0) { const up = (i - 1) >> 1; if (key[up] <= key[i]) break; [heap[up], heap[i]] = [heap[i], heap[up]]; [key[up], key[i]] = [key[i], key[up]]; i = up; } };
  const pop = (): [number, number] => { const top: [number, number] = [heap[0], key[0]], lp = heap.pop()!, lk = key.pop()!; if (heap.length) { heap[0] = lp; key[0] = lk; let i = 0; for (;;) { const l = 2 * i + 1, r = l + 1; let sm = i; if (l < heap.length && key[l] < key[sm]) sm = l; if (r < heap.length && key[r] < key[sm]) sm = r; if (sm === i) break; [heap[sm], heap[i]] = [heap[i], heap[sm]]; [key[sm], key[i]] = [key[i], key[sm]]; i = sm; } } return top; };
  for (let w = 0; w < m; w++) {
    const i = first[w], qq = q(i), hh = h(i), dx = rest[i * 3] - c[0] - qq * a[0] - hh * u[0], dy = rest[i * 3 + 1] - c[1] - qq * a[1] - hh * u[1], dz = rest[i * 3 + 2] - c[2] - qq * a[2] - hh * u[2];
    if (Math.abs(qq) <= frame.half && Math.hypot(dx, dy, dz) <= o.coreWide && Math.abs(hh) <= o.coreDeep) { dist[w] = 0; push(w, 0); }
  }
  while (heap.length) { const [p, d] = pop(); if (d > dist[p]) continue; const L = nb[p]; for (let k = 0; k < L.length; k += 2) { const r = L[k], nd = d + L[k + 1]; if (nd < dist[r]) { dist[r] = nd; push(r, nd); } } }
  const ease = (t: number) => { const v = Math.min(1, Math.max(0, t)); return v * v * (3 - 2 * v); };
  for (let i = 0; i < n; i++) {
    const w = W[i]; if (w < 0 || !Number.isFinite(dist[w])) continue;
    const qq = q(i), half = Math.max(1e-6, frame.half), along = qq >= 0 ? ease((qq - 0.3 * half) / half) : ease((-qq - 0.3 * half) / half);
    const reach = o.side + ((qq >= 0 ? o.front : o.back) - o.side) * along, g = dist[w];
    share[i] = hillShare(g, Math.max(0, reach - g));
  }
  // (EVENED OVER HER SKIN, `even` rounds of each point to the mean of it and its neighbours: a way along her skin found
  // edge by edge is a few per cent long or short by how her edges lie, and carried 5 cm out that drew the hill in wrinkles
  // -- Joshua, of his picture, 2026-12-22: "can the vertices be smoother and not look so wrinkly")
  if (o.even > 0) {
    let sw = new Float64Array(m); for (let i = 0; i < n; i++) if (W[i] >= 0) sw[W[i]] = share[i];
    for (let r = 0; r < o.even; r++) {
      const nx = new Float64Array(m);
      for (let w = 0; w < m; w++) { const L = nb[w]; let sum = sw[w], cnt = 1; for (let k = 0; k < L.length; k += 2) { sum += sw[L[k]]; cnt++; } nx[w] = 0.5 * sw[w] + 0.5 * (sum / cnt); }
      sw = nx;
    }
    for (let i = 0; i < n; i++) if (W[i] >= 0) share[i] = sw[W[i]];
  }
  return share;
}

/** Her points wholly under her opening's area: every triangle of hers they are in is one the area is drawn in place of
 * (`area`, three points a triangle), the copies of a point at her picture's seams taken together (welded by place). */
export function underArea(rest: ArrayLike<number>, index: ArrayLike<number>, area: ArrayLike<number>): Uint8Array {
  const n = rest.length / 3, wkey = new Map<string, number>(), W = new Int32Array(n);
  for (let i = 0; i < n; i++) { const k = `${Math.round(rest[i * 3] / 1e-5)},${Math.round(rest[i * 3 + 1] / 1e-5)},${Math.round(rest[i * 3 + 2] / 1e-5)}`; let w = wkey.get(k); if (w === undefined) { w = wkey.size; wkey.set(k, w); } W[i] = w; }
  const tri = (a: number, b: number, c: number) => { const t = [a, b, c].sort((x, y) => x - y); return `${t[0]},${t[1]},${t[2]}`; };
  const inArea = new Set<string>(), touched = new Uint8Array(wkey.size), outside = new Uint8Array(wkey.size);
  for (let t = 0; t + 2 < area.length; t += 3) { inArea.add(tri(area[t], area[t + 1], area[t + 2])); for (let k = 0; k < 3; k++) touched[W[area[t + k]]] = 1; }
  for (let t = 0; t + 2 < index.length; t += 3) if (!inArea.has(tri(index[t], index[t + 1], index[t + 2]))) for (let k = 0; k < 3; k++) outside[W[index[t + k]]] = 1;
  const out = new Uint8Array(n);
  for (let i = 0; i < n; i++) out[i] = touched[W[i]] && !outside[W[i]] ? 1 : 0;
  return out;
}

/** How much of the bulge a point of her skin takes, by how far it is from her opening's area (metres). */
export function bulgeShare(distance: number, margin: number = BIRTH_BULGE.margin, reach: number = BIRTH_BULGE.reach): number {
  return distance <= margin ? 1 : Math.max(0, 1 - smoother((distance - margin) / reach));
}

/**
 * The field: every point of her skin within `reach` of her opening's area, its move (`out` times `height` times its share)
 * and its normal's change. `rest`: her points (rest metres); `index`: her triangles; `area`: the triangles her opening's
 * area is drawn in place of (her own vertices); `out`: the way her opening faces (rest, unit).
 */
export function birthBulgeField(rest: ArrayLike<number>, index: ArrayLike<number>, area: ArrayLike<number>, out: readonly [number, number, number], height: number,
  opts: { margin?: number; reach?: number; split?: { centre: readonly [number, number, number]; along: readonly [number, number, number]; half: number }; bottom?: number; shares?: ArrayLike<number> } = {}): { index: Uint32Array; move: Float32Array; normal: Float32Array } {
  const margin = opts.margin ?? BIRTH_BULGE.margin, reach = opts.reach ?? BIRTH_BULGE.reach, far = margin + reach, n = rest.length / 3;
  // her opening's area's points, in a grid of cells `far` across
  const inArea = new Uint8Array(n);
  for (let k = 0; k < area.length; k++) inArea[area[k]] = 1;
  const cell = Math.max(far, 1e-3), grid = new Map<string, number[]>();
  const key = (x: number, y: number, z: number) => `${Math.floor(x / cell)},${Math.floor(y / cell)},${Math.floor(z / cell)}`;
  for (let i = 0; i < n; i++) if (inArea[i]) { const k = key(rest[i * 3], rest[i * 3 + 1], rest[i * 3 + 2]); (grid.get(k) ?? grid.set(k, []).get(k)!).push(i); }
  const share = new Float64Array(n);
  if (opts.shares) for (let i = 0; i < n; i++) share[i] = opts.shares[i] ?? 0;
  else for (let i = 0; i < n; i++) {
    if (inArea[i]) { share[i] = 1; continue; }
    const x = rest[i * 3], y = rest[i * 3 + 1], z = rest[i * 3 + 2], cx = Math.floor(x / cell), cy = Math.floor(y / cell), cz = Math.floor(z / cell);
    let best = Infinity;
    for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) for (let c = -1; c <= 1; c++) {
      const list = grid.get(`${cx + a},${cy + b},${cz + c}`);
      if (list) for (const q of list) { const d = (rest[q * 3] - x) ** 2 + (rest[q * 3 + 1] - y) ** 2 + (rest[q * 3 + 2] - z) ** 2; if (d < best) best = d; }
    }
    if (best < far * far) share[i] = bulgeShare(Math.sqrt(best), margin, reach);
  }
  // (its lean along her split: all of it at her opening's top, `bottom` of it at its bottom)
  const sp = opts.split;
  if (sp) for (let i = 0; i < n; i++) if (share[i] > 0) {
    const q = (rest[i * 3] - sp.centre[0]) * sp.along[0] + (rest[i * 3 + 1] - sp.centre[1]) * sp.along[1] + (rest[i * 3 + 2] - sp.centre[2]) * sp.along[2];
    share[i] *= bulgeLean(q, sp.half, opts.bottom ?? BIRTH_BULGE.bottom);
  }
  // her normals' change where it moves (welded by place: her skin is cut along her picture's seams), before and after
  const wkey = new Map<string, number>(), weld = new Int32Array(n).fill(-1);
  let m = 0;
  const near = new Uint8Array(n);
  for (let t = 0; t < index.length; t += 3) if (share[index[t]] > 0 || share[index[t + 1]] > 0 || share[index[t + 2]] > 0) for (let k = 0; k < 3; k++) near[index[t + k]] = 1;
  for (let i = 0; i < n; i++) if (near[i]) {
    const k = `${Math.round(rest[i * 3] / 1e-5)},${Math.round(rest[i * 3 + 1] / 1e-5)},${Math.round(rest[i * 3 + 2] / 1e-5)}`;
    let w = wkey.get(k); if (w === undefined) { w = m++; wkey.set(k, w); } weld[i] = w;
  }
  const normals = (lift: number) => {
    const N = new Float64Array(m * 3);
    const P = (i: number, c: number) => rest[i * 3 + c] + lift * out[c] * height * share[i];
    for (let t = 0; t < index.length; t += 3) {
      const a = index[t], b = index[t + 1], c = index[t + 2];
      if (weld[a] < 0 || weld[b] < 0 || weld[c] < 0) continue;
      const ux = P(b, 0) - P(a, 0), uy = P(b, 1) - P(a, 1), uz = P(b, 2) - P(a, 2), vx = P(c, 0) - P(a, 0), vy = P(c, 1) - P(a, 1), vz = P(c, 2) - P(a, 2);
      const fx = uy * vz - uz * vy, fy = uz * vx - ux * vz, fz = ux * vy - uy * vx;
      for (const w of [weld[a], weld[b], weld[c]]) { N[w * 3] += fx; N[w * 3 + 1] += fy; N[w * 3 + 2] += fz; }
    }
    for (let w = 0; w < m; w++) { const l = Math.hypot(N[w * 3], N[w * 3 + 1], N[w * 3 + 2]) || 1; N[w * 3] /= l; N[w * 3 + 1] /= l; N[w * 3 + 2] /= l; }
    return N;
  };
  const N0 = normals(0), N1 = normals(1);
  const idx: number[] = [], mv: number[] = [], dn: number[] = [];
  for (let i = 0; i < n; i++) {
    if (!(share[i] > 0) && weld[i] < 0) continue;
    const w = weld[i], d = w >= 0 ? [N1[w * 3] - N0[w * 3], N1[w * 3 + 1] - N0[w * 3 + 1], N1[w * 3 + 2] - N0[w * 3 + 2]] : [0, 0, 0];
    if (!(share[i] > 0) && Math.hypot(d[0], d[1], d[2]) < 1e-5) continue;
    idx.push(i); mv.push(out[0] * height * share[i], out[1] * height * share[i], out[2] * height * share[i]); dn.push(...d);
  }
  return { index: Uint32Array.from(idx), move: Float32Array.from(mv), normal: Float32Array.from(dn) };
}
