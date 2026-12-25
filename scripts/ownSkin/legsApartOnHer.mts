/**
 * OUR LEGS-APART PLACES SET ON HER LEGS-APART SKIN (2026-12-24; probeLegsApart.mts writes them, ownBody.ts
 * `setOurLegsApart` lays them). A garment designed with her legs apart (designPose.ts) is a field in space round her
 * legs-apart skin, and each of its cells holds its STRAIGHT distance to the garment's nearest curve
 * (designAthleticBottom.mjs, step 8): a place a few millimetres off her skin is never nearer an outline than it is off her,
 * and the edging's inner line, 5 mm in, is not reached at all from 5 mm off her. Our skin stands off hers where it spans
 * her creases (the link's carry) and over our opening (our own places, measured with her legs apart), and looked up there
 * her bikini bottom's edging went thin and broke, red meeting her skin in teeth along her groin with her legs apart
 * (MEASURED offline on the room's points: of its outline's length, 10.5 % with an edging under 2 mm across; the outline
 * 2.2 times as rough as on her own skin where our look-ups stood 4 to 8 mm off her, and our look-ups 4.5 mm off her at
 * the 90th percentile).
 *
 * So each of our places is looked up ON her legs-apart skin:
 *   - where the link has its three points of her carried, at the place of her legs-apart skin it names -- her points' own
 *     legs-apart places weighed by the link, its carry left out (the same place of her skin as before, on it);
 *   - over our opening's zone (where the link names the folds of her cleft, ownBody.ts `setOurZone`), at our own place
 *     measured with her legs apart, moved to the nearest of her legs-apart skin, and moved by the smooth difference,
 *     filled in from round the zone, between those and the link's places, then set on her skin again: the two meet at the
 *     zone's edge;
 *   - the two sides of our split at one place.
 * Pure: in her rest frame, her mesh's own units.
 */

/** The nearest point of triangle abc to p (Ericson, Real-Time Collision Detection 5.1.5), written into `out`. */
export function closestOnTriangle(px: number, py: number, pz: number, a: ArrayLike<number>, ai: number, bi: number, ci: number, out: Float64Array): void {
  const ax = a[ai], ay = a[ai + 1], az = a[ai + 2], bx = a[bi], by = a[bi + 1], bz = a[bi + 2], cx = a[ci], cy = a[ci + 1], cz = a[ci + 2];
  const abx = bx - ax, aby = by - ay, abz = bz - az, acx = cx - ax, acy = cy - ay, acz = cz - az;
  const apx = px - ax, apy = py - ay, apz = pz - az;
  const d1 = abx * apx + aby * apy + abz * apz, d2 = acx * apx + acy * apy + acz * apz;
  const set = (x: number, y: number, z: number) => { out[0] = x; out[1] = y; out[2] = z; };
  if (d1 <= 0 && d2 <= 0) return set(ax, ay, az);
  const bpx = px - bx, bpy = py - by, bpz = pz - bz, d3 = abx * bpx + aby * bpy + abz * bpz, d4 = acx * bpx + acy * bpy + acz * bpz;
  if (d3 >= 0 && d4 <= d3) return set(bx, by, bz);
  const vc = d1 * d4 - d3 * d2;
  if (vc <= 0 && d1 >= 0 && d3 <= 0) { const v = d1 / (d1 - d3); return set(ax + v * abx, ay + v * aby, az + v * abz); }
  const cpx = px - cx, cpy = py - cy, cpz = pz - cz, d5 = abx * cpx + aby * cpy + abz * cpz, d6 = acx * cpx + acy * cpy + acz * cpz;
  if (d6 >= 0 && d5 <= d6) return set(cx, cy, cz);
  const vb = d5 * d2 - d1 * d6;
  if (vb <= 0 && d2 >= 0 && d6 <= 0) { const w = d2 / (d2 - d6); return set(ax + w * acx, ay + w * acy, az + w * acz); }
  const va = d3 * d6 - d5 * d4;
  if (va <= 0 && d4 - d3 >= 0 && d5 - d6 >= 0) { const w = (d4 - d3) / ((d4 - d3) + (d5 - d6)); return set(bx + w * (cx - bx), by + w * (cy - by), bz + w * (cz - bz)); }
  const den = 1 / (va + vb + vc), v = vb * den, w = vc * den;
  set(ax + abx * v + acx * w, ay + aby * v + acy * w, az + abz * v + acz * w);
}

/** A surface's triangles filed by cell, for the nearest point of it to a place (`nearest`). */
export class SurfaceGrid {
  private readonly cells = new Map<number, number[]>();
  private readonly lo: [number, number, number];
  constructor(private readonly at: ArrayLike<number>, private readonly tris: ArrayLike<number>, private readonly cell: number) {
    const lo: [number, number, number] = [Infinity, Infinity, Infinity];
    for (let t = 0; t < tris.length; t++) for (let k = 0; k < 3; k++) lo[k] = Math.min(lo[k], at[tris[t] * 3 + k]);
    this.lo = lo;
    for (let t = 0; t < tris.length; t += 3) {
      const b0 = [Infinity, Infinity, Infinity], b1 = [-Infinity, -Infinity, -Infinity];
      for (let c = 0; c < 3; c++) for (let k = 0; k < 3; k++) { const v = at[tris[t + c] * 3 + k]; b0[k] = Math.min(b0[k], v); b1[k] = Math.max(b1[k], v); }
      const i0 = b0.map((v, k) => Math.floor((v - lo[k]) / cell)), i1 = b1.map((v, k) => Math.floor((v - lo[k]) / cell));
      for (let x = i0[0]; x <= i1[0]; x++) for (let y = i0[1]; y <= i1[1]; y++) for (let z = i0[2]; z <= i1[2]; z++) {
        const key = this.key(x, y, z); let l = this.cells.get(key); if (!l) this.cells.set(key, (l = [])); l.push(t);
      }
    }
  }
  private key(x: number, y: number, z: number): number { return ((x + 512) * 1024 + (y + 512)) * 1024 + (z + 512); }
  /** The nearest point of the surface to p within `reach` (written into `out`), and how far it is; Infinity with none. */
  nearest(px: number, py: number, pz: number, reach: number, out: Float64Array): number {
    const c = this.cell, lo = this.lo, q = new Float64Array(3);
    const r = Math.ceil(reach / c), cx = Math.floor((px - lo[0]) / c), cy = Math.floor((py - lo[1]) / c), cz = Math.floor((pz - lo[2]) / c);
    let best = reach * reach, found = false;
    for (let x = cx - r; x <= cx + r; x++) for (let y = cy - r; y <= cy + r; y++) for (let z = cz - r; z <= cz + r; z++) {
      const l = this.cells.get(this.key(x, y, z)); if (!l) continue;
      for (const t of l) {
        closestOnTriangle(px, py, pz, this.at, this.tris[t] * 3, this.tris[t + 1] * 3, this.tris[t + 2] * 3, q);
        const d = (q[0] - px) ** 2 + (q[1] - py) ** 2 + (q[2] - pz) ** 2;
        if (d < best) { best = d; out[0] = q[0]; out[1] = q[1]; out[2] = q[2]; found = true; }
      }
    }
    return found ? Math.sqrt(best) : Infinity;
  }
}

/** GAME TUNING (her mesh's units, about a metre's 1.11): the cell her legs-apart skin is filed in, and how far off it a place is looked for. */
export const ON_HER = Object.freeze({ cell: 0.01, reach: 0.06 });

export interface OnHerInput {
  /** our points' rest places, three numbers a drawn point */
  readonly ourRest: ArrayLike<number>;
  /** our triangles (drawn points) */
  readonly ourIndex: ArrayLike<number>;
  /** the link: each drawn point's place, each place's three points of hers and their weights */
  readonly placeOf: ArrayLike<number>;
  readonly corners: ArrayLike<number>;
  readonly weights: ArrayLike<number>;
  /** our opening's zone (drawn points: our lips' points) and the two sides of our split (two drawn points a pair) */
  readonly zone: ArrayLike<number>;
  readonly pairs: ArrayLike<number>;
  /** our places measured with her legs apart: a place's carry (three numbers a place, NaN where none) */
  readonly measured: Float32Array;
  /** her rest places, her carries to her legs-apart skin (none where she is not carried), her triangles */
  readonly herRest: ArrayLike<number>;
  readonly herCarry: ArrayLike<number>;
  readonly herIndex: ArrayLike<number>;
}

/**
 * Each of our places' carry to her legs-apart skin (three numbers a place, NaN for a place left as it was: one the link
 * names an uncarried point of hers for, outside the zone), and what was found doing it: how many places are kept, how many
 * of the zone's, how far our measured places in the zone were off her legs-apart skin (the median, the 90th percentile and
 * the most) and the largest difference filled in over the zone (her mesh's units).
 */
export function legsApartOnHer(o: OnHerInput): { readonly carry: Float32Array; readonly kept: number; readonly zone: number; readonly offHer: readonly number[]; readonly fill: number } {
  const n = o.placeOf.length, places = o.corners.length / 3, H = o.herRest.length / 3;
  const first = new Int32Array(places).fill(-1);
  for (let p = 0; p < n; p++) if (first[o.placeOf[p]] < 0) first[o.placeOf[p]] = p;
  // her legs-apart skin: her carried points' places, and the triangles all three of whose points are carried
  const carried = new Uint8Array(H), apart = new Float64Array(H * 3);
  for (let v = 0; v < H; v++) {
    const x = o.herCarry[v * 3], y = o.herCarry[v * 3 + 1], z = o.herCarry[v * 3 + 2];
    carried[v] = x !== 0 || y !== 0 || z !== 0 ? 1 : 0;
    for (let k = 0; k < 3; k++) apart[v * 3 + k] = o.herRest[v * 3 + k] + o.herCarry[v * 3 + k];
  }
  const tris: number[] = [];
  for (let t = 0; t < o.herIndex.length; t += 3) if (carried[o.herIndex[t]] && carried[o.herIndex[t + 1]] && carried[o.herIndex[t + 2]]) tris.push(o.herIndex[t], o.herIndex[t + 1], o.herIndex[t + 2]);
  const grid = new SurfaceGrid(apart, tris, ON_HER.cell), q = new Float64Array(3);
  // the zone, and our places' neighbours (over our triangles, our split's two sides among them)
  const inZone = new Uint8Array(places);
  for (let i = 0; i < o.zone.length; i++) inZone[o.placeOf[o.zone[i]]] = 1;
  const nbr: Set<number>[] = [];
  const link = (a: number, b: number) => { if (a === b) return; (nbr[a] ??= new Set()).add(b); (nbr[b] ??= new Set()).add(a); };
  for (let t = 0; t < o.ourIndex.length; t += 3) for (let e = 0; e < 3; e++) { const a = o.placeOf[o.ourIndex[t + e]], b = o.placeOf[o.ourIndex[t + (e + 1) % 3]]; if (inZone[a] || inZone[b]) link(a, b); }
  for (let i = 0; i + 1 < o.pairs.length; i += 2) link(o.placeOf[o.pairs[i]], o.placeOf[o.pairs[i + 1]]);
  // the link's place of her legs-apart skin, for every place all three of whose points of hers are carried
  const target = new Float64Array(places * 3).fill(NaN);
  for (let p = 0; p < places; p++) {
    let ok = true; const t = [0, 0, 0];
    for (let c = 0; c < 3; c++) { const v = o.corners[p * 3 + c], w = o.weights[p * 3 + c]; if (!w) continue; if (!carried[v]) { ok = false; break; } for (let k = 0; k < 3; k++) t[k] += w * apart[v * 3 + k]; }
    if (ok && first[p] >= 0) for (let k = 0; k < 3; k++) target[p * 3 + k] = t[k];
  }
  // over the zone: our measured places, on her legs-apart skin
  const onHer = new Float64Array(places * 3).fill(NaN), off: number[] = [];
  for (let p = 0; p < places; p++) {
    const r = first[p]; if (r < 0 || Number.isNaN(o.measured[p * 3])) continue;
    if (!inZone[p] && Number.isNaN(target[p * 3])) continue;
    const d = grid.nearest(o.ourRest[r * 3] + o.measured[p * 3], o.ourRest[r * 3 + 1] + o.measured[p * 3 + 1], o.ourRest[r * 3 + 2] + o.measured[p * 3 + 2], ON_HER.reach, q);
    if (!Number.isFinite(d)) continue;
    for (let k = 0; k < 3; k++) onHer[p * 3 + k] = q[k];
    if (inZone[p]) off.push(d);
  }
  // the difference at the zone's edge (the link's place less ours on her), filled in over the zone (Gauss-Seidel, over-relaxed)
  const zoneList: number[] = []; for (let p = 0; p < places; p++) if (inZone[p] && !Number.isNaN(onHer[p * 3])) zoneList.push(p);
  const D = new Float64Array(places * 3), fixed = new Uint8Array(places);
  for (let p = 0; p < places; p++) if (!inZone[p] && !Number.isNaN(onHer[p * 3]) && !Number.isNaN(target[p * 3])) { fixed[p] = 1; for (let k = 0; k < 3; k++) D[p * 3 + k] = target[p * 3 + k] - onHer[p * 3 + k]; }
  for (let r = 0; r < 2000; r++) for (const p of zoneList) {
    const s = nbr[p]; if (!s) continue;
    let m = 0; const t = [0, 0, 0];
    for (const b of s) { if (!fixed[b] && !(inZone[b] && !Number.isNaN(onHer[b * 3]))) continue; m++; for (let k = 0; k < 3; k++) t[k] += D[b * 3 + k]; }
    if (m) for (let k = 0; k < 3; k++) D[p * 3 + k] += 1.9 * (t[k] / m - D[p * 3 + k]);
  }
  let fill = 0;
  const carry = new Float32Array(places * 3).fill(NaN);
  for (let p = 0; p < places; p++) {
    const r = first[p]; if (r < 0) continue;
    let x = target[p * 3], y = target[p * 3 + 1], z = target[p * 3 + 2];
    if (inZone[p]) {
      if (Number.isNaN(onHer[p * 3])) continue;
      fill = Math.max(fill, Math.hypot(D[p * 3], D[p * 3 + 1], D[p * 3 + 2]));
      const d = grid.nearest(onHer[p * 3] + D[p * 3], onHer[p * 3 + 1] + D[p * 3 + 1], onHer[p * 3 + 2] + D[p * 3 + 2], ON_HER.reach, q);
      if (Number.isFinite(d)) { x = q[0]; y = q[1]; z = q[2]; } else { x = onHer[p * 3] + D[p * 3]; y = onHer[p * 3 + 1] + D[p * 3 + 1]; z = onHer[p * 3 + 2] + D[p * 3 + 2]; }
    }
    if (Number.isNaN(x)) continue;
    carry[p * 3] = x - o.ourRest[r * 3]; carry[p * 3 + 1] = y - o.ourRest[r * 3 + 1]; carry[p * 3 + 2] = z - o.ourRest[r * 3 + 2];
  }
  // the two sides of our split at one place (their rest places are one)
  for (let i = 0; i + 1 < o.pairs.length; i += 2) {
    const a = o.placeOf[o.pairs[i]], b = o.placeOf[o.pairs[i + 1]];
    if (a === b || Number.isNaN(carry[a * 3]) || Number.isNaN(carry[b * 3])) continue;
    for (let k = 0; k < 3; k++) { const m = (carry[a * 3 + k] + carry[b * 3 + k]) / 2; carry[a * 3 + k] = m; carry[b * 3 + k] = m; }
  }
  let kept = 0; for (let p = 0; p < places; p++) if (!Number.isNaN(carry[p * 3])) kept++;
  off.sort((a, b) => a - b);
  const at = (f: number) => off.length ? off[Math.min(off.length - 1, Math.floor(f * off.length))] : 0;
  return { carry, kept, zone: zoneList.length, offHer: [at(0.5), at(0.9), at(1)], fill };
}
