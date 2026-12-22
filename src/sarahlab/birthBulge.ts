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
  /** laid on her body's skin round her opening's area at all: since the afternoon of 2026-12-22 not -- the bulge is a hill
   * of the area itself (vulvaMesh.ts `BULGE_IN_AREA`): laid here, its full lift covered the whole area, crease to crease
   * and mound to perineum (20 by 24 cm in RECLINE), and fell away over her inner thighs, 3 cm up (MEASURED) */
  onSkin: false,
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
  opts: { margin?: number; reach?: number; split?: { centre: readonly [number, number, number]; along: readonly [number, number, number]; half: number }; bottom?: number } = {}): { index: Uint32Array; move: Float32Array; normal: Float32Array } {
  const margin = opts.margin ?? BIRTH_BULGE.margin, reach = opts.reach ?? BIRTH_BULGE.reach, far = margin + reach, n = rest.length / 3;
  // her opening's area's points, in a grid of cells `far` across
  const inArea = new Uint8Array(n);
  for (let k = 0; k < area.length; k++) inArea[area[k]] = 1;
  const cell = Math.max(far, 1e-3), grid = new Map<string, number[]>();
  const key = (x: number, y: number, z: number) => `${Math.floor(x / cell)},${Math.floor(y / cell)},${Math.floor(z / cell)}`;
  for (let i = 0; i < n; i++) if (inArea[i]) { const k = key(rest[i * 3], rest[i * 3 + 1], rest[i * 3 + 2]); (grid.get(k) ?? grid.set(k, []).get(k)!).push(i); }
  const share = new Float64Array(n);
  for (let i = 0; i < n; i++) {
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
