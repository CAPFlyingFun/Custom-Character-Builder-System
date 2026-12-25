/**
 * OUR LEGS-APART PLACES (2026-12-24; probeLegsApart.mts writes them, ownBody.ts `setOurLegsApart` lays them). A garment
 * designed with her legs apart (designPose.ts) is a field in space round her legs-apart skin, looked up at each point's
 * place in that pose. Carried from her, a place of ours was the link's three points of hers in that pose AND the link's
 * carry -- the gap where our skin spans her creases, laid in her rest frame and not turned with her pose -- and over our
 * opening our own places measured with her legs apart, met at its edge to those (`setOurZone`, `fillZone`).
 *
 * Now each of our places is looked up:
 *   - where the link has its three points of her carried, at the place of her legs-apart skin it names -- her points'
 *     own legs-apart places weighed by the link, its carry left out: the same place of her skin, on it;
 *   - over our opening's zone (where the link names the folds of her cleft), at our own place measured with her legs
 *     apart, moved by the smooth difference, filled in from round the zone, between those and the link's places: the two
 *     meet at the zone's edge;
 *   - the two sides of our split at one place.
 * Our measured places over our opening stand up to 2 cm off her legs-apart skin (over her cleft): the field holds how far
 * ACROSS a curve's wall a place is (designAthleticBottom.mjs, step 8), so a place off her skin reads as the skin under it.
 * (Set on her skin by its nearest point, they drew her edging in kinks: that squeezes a sheet over her folds onto their
 * ridges -- MEASURED offline, the look-up's stretch across our triangles there 12 times its stretch along them at the
 * 99th percentile, against 6 times for these.)
 * Pure: in her rest frame, her mesh's own units.
 */

export interface LegsApartInput {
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
  /** her rest places and her carries to her legs-apart skin (none where she is not carried) */
  readonly herRest: ArrayLike<number>;
  readonly herCarry: ArrayLike<number>;
}

/** GAME TUNING: rounds of the zone's fill (Gauss-Seidel, over-relaxed by `over`). */
export const LEGS_APART_FILL = Object.freeze({ rounds: 2000, over: 1.9 });

/**
 * Each of our places' carry to its legs-apart place (three numbers a place, NaN for a place left as it was: one the link
 * names an uncarried point of hers for, outside the zone), how many are kept, how many of them are the zone's, and the
 * largest difference filled in over the zone (her mesh's units).
 */
export function legsApartPlaces(o: LegsApartInput): { readonly carry: Float32Array; readonly kept: number; readonly zone: number; readonly fill: number } {
  const n = o.placeOf.length, places = o.corners.length / 3, H = o.herRest.length / 3;
  const first = new Int32Array(places).fill(-1);
  for (let p = 0; p < n; p++) if (first[o.placeOf[p]] < 0) first[o.placeOf[p]] = p;
  const carried = new Uint8Array(H);
  for (let v = 0; v < H; v++) carried[v] = o.herCarry[v * 3] !== 0 || o.herCarry[v * 3 + 1] !== 0 || o.herCarry[v * 3 + 2] !== 0 ? 1 : 0;
  // the zone, and our places' neighbours about it (over our triangles, our split's two sides among them)
  const inZone = new Uint8Array(places);
  for (let i = 0; i < o.zone.length; i++) inZone[o.placeOf[o.zone[i]]] = 1;
  const nbr: Set<number>[] = [];
  const join = (a: number, b: number) => { if (a === b) return; (nbr[a] ??= new Set()).add(b); (nbr[b] ??= new Set()).add(a); };
  for (let t = 0; t < o.ourIndex.length; t += 3) for (let e = 0; e < 3; e++) { const a = o.placeOf[o.ourIndex[t + e]], b = o.placeOf[o.ourIndex[t + (e + 1) % 3]]; if (inZone[a] || inZone[b]) join(a, b); }
  for (let i = 0; i + 1 < o.pairs.length; i += 2) join(o.placeOf[o.pairs[i]], o.placeOf[o.pairs[i + 1]]);
  // the link's place of her legs-apart skin, for every place all of whose points of hers are carried
  const target = new Float64Array(places * 3).fill(NaN);
  for (let p = 0; p < places; p++) {
    if (first[p] < 0) continue;
    let ok = true; const t = [0, 0, 0];
    for (let c = 0; c < 3 && ok; c++) {
      const v = o.corners[p * 3 + c], w = o.weights[p * 3 + c];
      if (!w) continue;
      if (!carried[v]) { ok = false; break; }
      for (let k = 0; k < 3; k++) t[k] += w * (o.herRest[v * 3 + k] + o.herCarry[v * 3 + k]);
    }
    if (ok) for (let k = 0; k < 3; k++) target[p * 3 + k] = t[k];
  }
  // our measured places (rest place and measured carry)
  const has = (p: number) => first[p] >= 0 && !Number.isNaN(o.measured[p * 3]);
  const placeAt = (p: number, k: number) => o.ourRest[first[p] * 3 + k] + o.measured[p * 3 + k];
  // the difference at the zone's edge (the link's place less ours measured), filled in over the zone
  const zoneList: number[] = []; for (let p = 0; p < places; p++) if (inZone[p] && has(p)) zoneList.push(p);
  const D = new Float64Array(places * 3), fixed = new Uint8Array(places), free = new Uint8Array(places);
  for (const p of zoneList) free[p] = 1;
  for (let p = 0; p < places; p++) if (!inZone[p] && has(p) && !Number.isNaN(target[p * 3])) { fixed[p] = 1; for (let k = 0; k < 3; k++) D[p * 3 + k] = target[p * 3 + k] - placeAt(p, k); }
  for (let r = 0; r < LEGS_APART_FILL.rounds; r++) for (const p of zoneList) {
    const s = nbr[p]; if (!s) continue;
    let m = 0; const t = [0, 0, 0];
    for (const b of s) { if (!fixed[b] && !free[b]) continue; m++; for (let k = 0; k < 3; k++) t[k] += D[b * 3 + k]; }
    if (m) for (let k = 0; k < 3; k++) D[p * 3 + k] += LEGS_APART_FILL.over * (t[k] / m - D[p * 3 + k]);
  }
  let fill = 0;
  const carry = new Float32Array(places * 3).fill(NaN);
  for (let p = 0; p < places; p++) {
    const r = first[p]; if (r < 0) continue;
    if (inZone[p]) {
      if (!free[p]) continue;
      fill = Math.max(fill, Math.hypot(D[p * 3], D[p * 3 + 1], D[p * 3 + 2]));
      for (let k = 0; k < 3; k++) carry[p * 3 + k] = o.measured[p * 3 + k] + D[p * 3 + k];
    } else if (!Number.isNaN(target[p * 3])) for (let k = 0; k < 3; k++) carry[p * 3 + k] = target[p * 3 + k] - o.ourRest[r * 3 + k];
  }
  // the two sides of our split at one place (their rest places are one)
  for (let i = 0; i + 1 < o.pairs.length; i += 2) {
    const a = o.placeOf[o.pairs[i]], b = o.placeOf[o.pairs[i + 1]];
    if (a === b || Number.isNaN(carry[a * 3]) || Number.isNaN(carry[b * 3])) continue;
    for (let k = 0; k < 3; k++) { const m = (carry[a * 3 + k] + carry[b * 3 + k]) / 2; carry[a * 3 + k] = m; carry[b * 3 + k] = m; }
  }
  let kept = 0; for (let p = 0; p < places; p++) if (!Number.isNaN(carry[p * 3])) kept++;
  return { carry, kept, zone: zoneList.length, fill };
}
