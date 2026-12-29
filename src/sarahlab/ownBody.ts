/**
 * OUR OWN SKIN AS HER BODY: HER NUMBERS KEPT A POINT OF HERS, CARRIED TO OURS (Joshua, 2026-12-24: "we are almost done ✔️
 * and can replace the main skin with this").
 *
 * Much of what the room knows of her is kept a point of her file each (115,710 of them): her 0% shapes and her navel's
 * (zeroRefine.ts), the space between her legs (legGap.ts), her womb's and milk's shapes, a designed garment's outline and
 * her legs-apart places (athleticBottomStencil.ts and its kin). Our own skin as her body (`SARAH_OWN_BODY_MODEL`) is her
 * file with her skin replaced by ours, its points in our game file's order, so its link (`sarah-own-link.bin`, link.ts)
 * names each of them: three points of hers and a share of each, where it lies on her. A number of hers is carried to one
 * of our points as the sum of its three points' numbers by their shares -- as our point's place is the sum of theirs.
 *
 * The room sets the link when our skin is her body (`setOurLink`) and takes it off when another is (`null`); while it is
 * set, `fromHer` carries an array of hers to ours, and a getter that keeps a number a point of hers answers our body's
 * count of points with ours (`herOrOurs`).
 */
import { decodeLink, type GameLink } from './gameSkin/link';
import type { AnchoredPart, WombFile, ZeroRefine } from './zeroRefine';
import type { NavelData } from './navelPiece';
import type { DetailPoints } from './detailSpots';

/** Her file's points (her approved body, `sarah-v2-body.glb`): what every number of hers is kept a point of. */
export const HER_POINTS = 115710;

let link: GameLink | null = null;
const carried = new Map<string, Float32Array>();

/** Our skin's link while it is her body; null when it is not. */
export function setOurLink(l: GameLink | null): void { link = l; zone = null; legsApart = null; carried.clear(); }

/**
 * OUR OPENING, FILLED FROM ROUND IT (`setOurZone`). Our skin spans her cleft, and its points there are linked to her points
 * in its folds -- the skin the room draws her own opening's area over (vulvaMesh.ts) and never shows -- one of ours to a
 * fold's one face, the next to its other: carried from them, her numbers jumped from one of our points to the next
 * (MEASURED in the room 2026-12-24, our body standing in her bikini: the places her bikini bottom's field is looked up at
 * drawn 1.8 times as far apart as our points are at the middle, 10 times at the 99th percentile, 545 of the 4,841
 * triangles of our opening crossing its outline -- black strands of its edging and her skin through it from below; and
 * our opening as her carried shapes laid it 11 mm off where our skin laid it at the middle, 34 at the most). So within
 * our opening's zone (our lips' points, `sarah-own-lips.bin`), every number carried from her is the smooth fill of what it
 * is round the zone (harmonic, over our skin's places), as our skin itself spans her cleft.
 */
interface Zone { readonly inZone: Uint8Array; readonly list: Int32Array; readonly start: Int32Array; readonly nbr: Int32Array; readonly first: Int32Array; readonly ties: Int32Array }
let zone: Zone | null = null;
/**
 * Our opening's zone: our skin's points `points` (drawn), over our triangles `index`, and the two sides of our split (`pairs`,
 * two of our points a pair: each pair's numbers kept one, its two places neighbours); null takes it off.
 */
export function setOurZone(points: ArrayLike<number> | null, index: ArrayLike<number> | null, pairs: ArrayLike<number> = []): void {
  zone = null; carried.clear();
  const l = link;
  if (!l || !points || !index) return;
  const places = l.corners.length / 3, inZone = new Uint8Array(places), first = new Int32Array(places).fill(-1);
  for (let p = 0; p < l.placeOf.length; p++) if (first[l.placeOf[p]] < 0) first[l.placeOf[p]] = p;
  for (let i = 0; i < points.length; i++) inZone[l.placeOf[points[i]]] = 1;
  const nb = new Map<number, Set<number>>();
  for (let t = 0; t < index.length; t += 3) for (let e = 0; e < 3; e++) {
    const a = l.placeOf[index[t + e]], b = l.placeOf[index[t + (e + 1) % 3]];
    if (a === b) continue;
    if (inZone[a]) { let s = nb.get(a); if (!s) nb.set(a, (s = new Set())); s.add(b); }
    if (inZone[b]) { let s = nb.get(b); if (!s) nb.set(b, (s = new Set())); s.add(a); }
  }
  const ties: number[] = [];
  for (let i = 0; i + 1 < pairs.length; i += 2) {
    const a = l.placeOf[pairs[i]], b = l.placeOf[pairs[i + 1]];
    if (a === b || !inZone[a] || !inZone[b]) continue;
    ties.push(a, b); nb.get(a)?.add(b); nb.get(b)?.add(a);
  }
  const list: number[] = [], start: number[] = [0], nbr: number[] = [];
  for (const [q, s] of nb) { list.push(q); nbr.push(...s); start.push(nbr.length); }
  zone = { inZone, list: Int32Array.from(list), start: Int32Array.from(start), nbr: Int32Array.from(nbr), first, ties: Int32Array.from(ties) };
}
/**
 * The two sides of our split, each pair as all of our drawn points at its two places (its copies at its picture's seams
 * among them): the room keeps them at one place whatever its pose's fields do to each side (`SarahLabScene` `tiePost`).
 */
export function ourSplitGroups(): Uint32Array[] {
  const z = zone, l = link;
  if (!z || !l || !z.ties.length) return [];
  const at = new Map<number, number>(); for (let i = 0; i < z.ties.length; i += 2) { at.set(z.ties[i], i >> 1); at.set(z.ties[i + 1], i >> 1); }
  const groups: number[][] = Array.from({ length: z.ties.length / 2 }, () => []);
  for (let p = 0; p < l.placeOf.length; p++) { const g = at.get(l.placeOf[p]); if (g !== undefined) groups[g].push(p); }
  return groups.map((g) => Uint32Array.from(g));
}
/** Our opening's zone's places (for a probe), or null. */
export function ourZoneSize(): number { return zone ? zone.list.length : 0; }

/**
 * OUR LEGS-APART PLACES (`setOurLegsApart`; `scripts/ownSkin/probeLegsApart.mts` makes them, `legsApartPlaces.mts` says
 * how). A garment designed with her legs apart (designPose.ts) is looked up at each point's place in that pose. Carried
 * from her, a place of ours was the link's points of hers in that pose AND the link's carry -- the gap where our skin
 * spans her creases, laid in her rest frame and not turned with her pose -- and over our opening our own places measured
 * in that pose, met to those at its edge. Kept for every place that has one: where the link has its points of her
 * carried, the place of her legs-apart skin it names (its carry left out), and over our opening our own measured place
 * met to those at its edge (MEASURED offline on the room's points 2026-12-24, with her field now holding how far across
 * a garment's wall a place is: her bikini bottom's edging under 2 mm across along 0.0 % of its outline with her legs
 * apart, 10.5 % before; its outline 0.48 mm rough at the 90th percentile, 0.62 before, her own skin's 0.32). A place
 * that has one takes it; one that has none is carried from her as everything else is. Kept a place each, metres; NaN
 * where none; null where none are set.
 */
let legsApart: Float32Array | null = null;
/** Our legs-apart carries: `points` (drawn) and three numbers each, metres (her rest frame); null takes them off. */
export function setOurLegsApart(points: ArrayLike<number> | null, carry: ArrayLike<number> | null): void {
  legsApart = null; carried.clear();
  const l = link;
  if (!l || !points || !carry) return;
  const v = new Float32Array(l.corners.length).fill(NaN);
  for (let i = 0; i < points.length; i++) { const q = l.placeOf[points[i]]; for (let k = 0; k < 3; k++) v[q * 3 + k] = carry[i * 3 + k]; }
  legsApart = v;
}
/** How many of our places have a measured legs-apart place (for a probe). */
export function ourLegsApartSize(): number { if (!legsApart) return 0; let n = 0; for (let i = 0; i < legsApart.length; i += 3) if (!Number.isNaN(legsApart[i])) n++; return n; }
/** `size` numbers a place, filled in over the zone from round it (successive over-relaxation, ZONE_FILL rounds). */
const ZONE_FILL = { rounds: 600, over: 1.9 } as const;
function fillZone(v: Float32Array, size: number): void {
  const z = zone;
  if (!z) return;
  for (let r = 0; r < ZONE_FILL.rounds; r++) for (let i = 0; i < z.list.length; i++) {
    const q = z.list[i], a = z.start[i], b = z.start[i + 1], d = b - a;
    if (!d) continue;
    for (let k = 0; k < size; k++) { let t = 0; for (let j = a; j < b; j++) t += v[z.nbr[j] * size + k]; v[q * size + k] += ZONE_FILL.over * (t / d - v[q * size + k]); }
  }
  for (let i = 0; i < z.ties.length; i += 2) { const a = z.ties[i], b = z.ties[i + 1]; for (let k = 0; k < size; k++) { const m = (v[a * size + k] + v[b * size + k]) / 2; v[a * size + k] = m; v[b * size + k] = m; } }
}
/**
 * Carried numbers, `size` a drawn point: filled in over the zone, in place; and legs-apart carries (`unitsPerMetre` of
 * them a metre) our own wherever a place has one (`setOurLegsApart`).
 */
function fillZoneDrawn(out: Float32Array, size: number, unitsPerMetre: number | null = null): void {
  const z = zone, l = link;
  if (z && l) {
    const places = z.first.length, v = new Float32Array(places * size);
    for (let q = 0; q < places; q++) { const p = z.first[q]; if (p >= 0) for (let k = 0; k < size; k++) v[q * size + k] = out[p * size + k]; }
    fillZone(v, size);
    for (let p = 0; p < l.placeOf.length; p++) { const q = l.placeOf[p]; if (z.inZone[q]) for (let k = 0; k < size; k++) out[p * size + k] = v[q * size + k]; }
  }
  const M = unitsPerMetre !== null && size === 3 && l ? legsApart : null;
  if (M && l) for (let p = 0; p < l.placeOf.length; p++) { const q = l.placeOf[p]; if (!Number.isNaN(M[q * 3])) for (let k = 0; k < 3; k++) out[p * 3 + k] = M[q * 3 + k] * unitsPerMetre!; }
}
export function ourLink(): GameLink | null { return link; }
/** Read a link file (link.ts `decodeLink`). */
export function readOurLink(buf: ArrayBuffer): GameLink { return decodeLink(buf); }
/** Whether a body of `points` points is our skin as her body (its link set). */
export function isOurs(points: number): boolean { return !!link && link.placeOf.length === points; }

/** An array of hers, `size` numbers a point of hers, carried to each of our points (`size` a point). */
/** (`legsApart`: these are legs-apart carries, in that many units a metre: a place that has one takes ours, `setOurLegsApart`) */
export function fromHer(src: ArrayLike<number>, size: number, legsApartUnits: number | null = null): Float32Array {
  const l = link;
  if (!l) throw new Error('our own skin is not her body: no link to carry her numbers by');
  if (src.length !== HER_POINTS * size) throw new Error(`${src.length} numbers is not ${size} a point of hers`);
  const n = l.placeOf.length, out = new Float32Array(n * size), C = l.corners, W = l.weights;
  for (let p = 0; p < n; p++) {
    const q = l.placeOf[p] * 3;
    for (let c = 0; c < 3; c++) {
      const v = C[q + c], w = W[q + c];
      if (!w) continue;
      for (let k = 0; k < size; k++) out[p * size + k] += w * src[v * size + k];
    }
  }
  fillZoneDrawn(out, size, legsApartUnits);
  return out;
}

/**
 * A getter of a number kept a point of hers, asked for `points` points: hers as it is for her body, ours carried (and kept,
 * by `key`) for our skin as her body, null for another.
 */
export function herOrOurs(key: string, points: number | undefined, size: number, hers: () => Float32Array | null, opts: { readonly legsApartUnits?: number } = {}): Float32Array | null {
  if (points === undefined || points === HER_POINTS) return hers();
  if (!isOurs(points)) return null;
  const have = carried.get(key);
  if (have) return have;
  const h = hers();
  if (!h) return null;
  const ours = fromHer(h, size, opts.legsApartUnits ?? null);
  carried.set(key, ours);
  return ours;
}

/**
 * A field kept on some points of hers (`index`, and `size` numbers each in every array of `values`), carried to ours: our
 * points with any of their three points in it, each value the sum of its three points' by their shares (none for a point
 * of hers not in it). Where the field fades to nothing at its edge, ours does too.
 */
export function partFromHer<T extends Record<string, Float32Array>>(index: ArrayLike<number>, values: T, size = 3): { index: Uint32Array; values: T } {
  const l = link;
  if (!l) throw new Error('our own skin is not her body: no link to carry her numbers by');
  const at = new Int32Array(HER_POINTS).fill(-1);
  for (let i = 0; i < index.length; i++) at[index[i]] = i;
  const n = l.placeOf.length, C = l.corners, W = l.weights, keys = Object.keys(values), mine: number[] = [];
  for (let p = 0; p < n; p++) { const q = l.placeOf[p] * 3; if ((at[C[q]] >= 0 && W[q] > 0) || (at[C[q + 1]] >= 0 && W[q + 1] > 0) || (at[C[q + 2]] >= 0 && W[q + 2] > 0)) mine.push(p); }
  const out = Object.fromEntries(keys.map((k) => [k, new Float32Array(mine.length * size)])) as Record<string, Float32Array>;
  mine.forEach((p, i) => {
    const q = l.placeOf[p] * 3;
    for (let c = 0; c < 3; c++) {
      const j = at[C[q + c]], w = W[q + c];
      if (j < 0 || !w) continue;
      for (const k of keys) { const src = values[k], dst = out[k]; for (let s = 0; s < size; s++) dst[i * size + s] += w * src[j * size + s]; }
    }
  });
  if (!zone) return { index: Uint32Array.from(mine), values: out as T };
  // (filled in over our opening's zone: the field on all of our points, filled, and kept where it is not nothing)
  const full = Object.fromEntries(keys.map((k) => { const f = new Float32Array(n * size); mine.forEach((p, i) => { for (let s = 0; s < size; s++) f[p * size + s] = out[k][i * size + s]; }); fillZoneDrawn(f, size); return [k, f]; })) as Record<string, Float32Array>;
  const kept: number[] = [];
  for (let p = 0; p < n; p++) { let any = false; for (const k of keys) { for (let s = 0; s < size && !any; s++) if (full[k][p * size + s] !== 0) any = true; if (any) break; } if (any) kept.push(p); }
  const vals = Object.fromEntries(keys.map((k) => { const f = new Float32Array(kept.length * size); kept.forEach((p, i) => { for (let s = 0; s < size; s++) f[i * size + s] = full[k][p * size + s]; }); return [k, f]; })) as Record<string, Float32Array>;
  return { index: Uint32Array.from(kept), values: vals as T };
}

/**
 * Points of hers named by their index, each carried to the point of ours that leans on it most (the largest share of it
 * in our point's link): where something names a point of her file -- detailSpots.ts `SARAH_V2_DETAIL_POINTS`, her navel's
 * and nipples' points and the rings round them, which keep the cloth tee and a skirt clear of them -- our body names its
 * own. A point no point of ours leans on is tried by its `copies` (her other points at its place: the link leans on one
 * copy of a point on a seam of her skin's picture); -1 where none.
 * A FAULT FOUND 2026-12-29: on our skin as her body those numbers named other points of ours, and the cloth tee's dome
 * over each nipple stood somewhere else -- her nipples showed through it as two small discs of her skin (pictured).
 */
export function pointsFromHer(hers: readonly number[], copies: Readonly<Record<number, readonly number[]>> = {}): number[] {
  const l = link;
  if (!l) throw new Error('our own skin is not her body: no link to carry her numbers by');
  const asked = new Map<number, number[]>();
  hers.forEach((v, i) => { if (v >= 0) for (const u of [v, ...(copies[v] ?? [])]) { const at = asked.get(u); if (at) at.push(i); else asked.set(u, [i]); } });
  // (her own point first: a copy is asked for only where she has none of ours)
  const out = hers.map(() => -1), most = hers.map(() => 0), byCopy = hers.map(() => -1), mostCopy = hers.map(() => 0), C = l.corners, W = l.weights;
  for (let p = 0; p < l.placeOf.length; p++) {
    const q = l.placeOf[p] * 3;
    for (let c = 0; c < 3; c++) {
      const v = C[q + c], at = asked.get(v), w = W[q + c];
      if (!at || !(w > 0)) continue;
      for (const i of at) {
        if (hers[i] === v) { if (w > most[i]) { most[i] = w; out[i] = p; } }
        else if (w > mostCopy[i]) { mostCopy[i] = w; byCopy[i] = p; }
      }
    }
  }
  return out.map((p, i) => (p >= 0 ? p : byCopy[i]));
}

/**
 * Her navel's and nipples' points and the rings round them (detailSpots.ts), as our points (`pointsFromHer`); a ring's
 * point none of ours leans on is left out of the ring (MEASURED 2026-12-29: one of her navel's inner ring, 21915).
 */
export function detailPointsFromHer(p: DetailPoints, copies: Readonly<Record<number, readonly number[]>> = {}): DetailPoints {
  const at = (list: readonly number[]) => pointsFromHer(list, copies);
  const ring = (list: readonly number[]) => at(list).filter((v) => v >= 0);
  return Object.freeze({
    navel: at([p.navel])[0],
    navelRings: p.navelRings.map(ring),
    nipples: at(p.nipples),
    nippleRings: p.nippleRings.map((rings) => rings.map(ring)),
  });
}

// ---------------------------------------------------------------- her files of numbers, carried whole


/** A file's numbers that are ours (carried), told apart from hers by the room's checks (zeroRefine.ts `fitsZeroRefine`). */
export interface Ours { readonly ours: true }

function anchoredFromHer(p: AnchoredPart): AnchoredPart {
  const c = partFromHer(p.index, { pos: p.pos, nrm: p.nrm });
  return { kind: p.kind, slider: p.slider, index: c.index, pos: c.values.pos, nrm: c.values.nrm };
}

/**
 * HER NAVEL'S ZONE ON OUR SKIN (navelPiece.ts `NavelData`): what the room lays her navel on, afresh at every size. Its inside
 * our points whose nearest of their three points of hers (the heaviest share) is inside hers; its edge, held, the points
 * next to the inside; its ring, for her skin's facing, the points next to the edge. A point is our skin's place (its copies
 * at its picture's seams, the points of our file at that place, its `splits`). Its navel's own point the place with the
 * largest share of her navel's own point. Her navel's two shapes are hers: heights in her file's frame, which is ours.
 */
export function navelFromHer(her: NavelData, index: ArrayLike<number>, heights?: ArrayLike<number> | null): NavelData {
  const l = link;
  if (!l) throw new Error('our own skin is not her body: no link to carry her navel by');
  const herInside = new Uint8Array(HER_POINTS), herSeed = new Uint8Array(HER_POINTS);
  for (let k = 0; k < her.count; k++) for (let j = her.splitStart[k]; j < her.splitStart[k + 1]; j++) { if (her.flags[k] & 1) herInside[her.splits[j]] = 1; if (k === her.seed) herSeed[her.splits[j]] = 1; }
  const n = l.placeOf.length, places = l.corners.length / 3, C = l.corners, W = l.weights;
  const share = new Float32Array(places), seedShare = new Float32Array(places);
  for (let q = 0; q < places; q++) for (let c = 0; c < 3; c++) { const v = C[q * 3 + c], w = W[q * 3 + c]; if (herInside[v]) share[q] += w; if (herSeed[v]) seedShare[q] += w; }
  // (with our skin's own navel heights, its inside is where they are: our navel as our skin laid it)
  const own = heights && heights.length === n * 2 ? heights : null;
  if (own) { share.fill(0); for (let p = 0; p < n; p++) if (Math.abs(own[p * 2]) > 1e-6 || Math.abs(own[p * 2 + 1]) > 1e-6) share[l.placeOf[p]] = 1; }
  // (its inside one piece about her navel's own point, with no holes: our skin is finer than hers there, and a place told by
  // its share alone could leave a point of ours held in the middle of it)
  const near = new Map<number, Set<number>>(), touch = (q: number) => { let s = near.get(q); if (!s) near.set(q, (s = new Set())); return s; };
  for (let t = 0; t < index.length; t += 3) {
    const a = l.placeOf[index[t]], b = l.placeOf[index[t + 1]], c = l.placeOf[index[t + 2]];
    if (share[a] > 0 || share[b] > 0 || share[c] > 0) { touch(a).add(b).add(c); touch(b).add(a).add(c); touch(c).add(a).add(b); }
  }
  let seedPlace = -1; for (const q of near.keys()) if (seedPlace < 0 || seedShare[q] > seedShare[seedPlace]) seedPlace = q;
  const inside = new Uint8Array(places);
  { const stack = [seedPlace]; inside[seedPlace] = 1;
    while (stack.length) { const q = stack.pop()!; for (const o of near.get(q) ?? []) if (!inside[o] && share[o] >= 0.5) { inside[o] = 1; stack.push(o); } } }
  { const outside = new Uint8Array(places), stack: number[] = [];
    for (const q of near.keys()) if (!inside[q] && share[q] === 0) { outside[q] = 1; stack.push(q); }
    while (stack.length) { const q = stack.pop()!; for (const o of near.get(q) ?? []) if (!inside[o] && !outside[o]) { outside[o] = 1; stack.push(o); } }
    for (const q of near.keys()) if (!inside[q] && !outside[q]) inside[q] = 1; }
  // (a place's neighbours over our triangles, only round what is asked)
  const ring = (of: Uint8Array): Set<number> => {
    const out = new Set<number>();
    for (let t = 0; t < index.length; t += 3) {
      const a = l.placeOf[index[t]], b = l.placeOf[index[t + 1]], c = l.placeOf[index[t + 2]];
      if (of[a] || of[b] || of[c]) { out.add(a); out.add(b); out.add(c); }
    }
    return out;
  };
  const edgeOf = new Uint8Array(places);
  for (const q of ring(inside)) if (!inside[q]) edgeOf[q] = 1;
  const ringOf = new Uint8Array(places);
  for (const q of ring(edgeOf)) if (!inside[q] && !edgeOf[q]) ringOf[q] = 1;
  const zone: number[] = [], at = new Int32Array(places).fill(-1);
  for (let q = 0; q < places; q++) if (inside[q] || edgeOf[q] || ringOf[q]) { at[q] = zone.length; zone.push(q); }
  const count = zone.length, flags = Uint8Array.from(zone, (q) => (inside[q] ? 1 : edgeOf[q] ? 2 : 4));
  // its copies: the points of our file at each place
  const copies: number[][] = zone.map(() => []);
  for (let p = 0; p < n; p++) { const k = at[l.placeOf[p]]; if (k >= 0) copies[k].push(p); }
  const splitStart = new Uint32Array(count + 1), splits: number[] = [];
  copies.forEach((c, k) => { splitStart[k] = splits.length; splits.push(...c); }); splitStart[count] = splits.length;
  // each inside point's neighbours, and the triangles touching the inside
  const nb: Set<number>[] = zone.map(() => new Set<number>()), tris: number[] = [];
  for (let t = 0; t < index.length; t += 3) {
    const a = at[l.placeOf[index[t]]], b = at[l.placeOf[index[t + 1]]], c = at[l.placeOf[index[t + 2]]];
    if (a < 0 || b < 0 || c < 0) continue;
    if (!(flags[a] & 1) && !(flags[b] & 1) && !(flags[c] & 1)) continue;
    if (a === b || b === c || a === c) continue;
    tris.push(a, b, c);
    for (const [x, y] of [[a, b], [b, c], [c, a]]) { if (flags[x] & 1) nb[x].add(y); if (flags[y] & 1) nb[y].add(x); }
  }
  const neighbourStart = new Uint32Array(count + 1), neighbours: number[] = [];
  nb.forEach((s, k) => { neighbourStart[k] = neighbours.length; neighbours.push(...s); }); neighbourStart[count] = neighbours.length;
  const seed = Math.max(0, at[seedPlace]);
  return { count, flags, splitStart, splits: Uint32Array.from(splits), neighbourStart, neighbours: Uint32Array.from(neighbours), triangles: Uint32Array.from(tris), seed, grid: her.grid, gridRadius: her.gridRadius, outie: her.outie, bowl: her.bowl, weighted: true,
    heights: own ? Float32Array.from({ length: count * 2 }, (_, i) => own[copies[i >> 1][0] * 2 + (i & 1)]) : undefined };
}

/** Her 0% shapes and her navel's zone (zeroRefine.ts), carried to our skin as her body: our triangles `index`. */
export function zeroFromHer(z: ZeroRefine, index: ArrayLike<number>, heights?: ArrayLike<number> | null): ZeroRefine & Ours {
  const l = link;
  if (!l) throw new Error('our own skin is not her body');
  const body = partFromHer(z.body.index, { pos: z.body.pos, nrm: z.body.nrm });
  const upper = new Map<string, { index: Uint32Array; pos: Float32Array; nrm: Float32Array }>();
  for (const [k, p] of z.upper) { const c = partFromHer(p.index, { pos: p.pos, nrm: p.nrm }); upper.set(k, { index: c.index, pos: c.values.pos, nrm: c.values.nrm }); }
  return {
    ours: true, vertices: l.placeOf.length, flatMoved: z.flatMoved, flatMax: z.flatMax,
    body: { index: body.index, pos: body.values.pos, nrm: body.values.nrm }, upper,
    sides: z.sides.map(anchoredFromHer), chest: z.chest.map(anchoredFromHer), groin: z.groin.map(anchoredFromHer),
    navel: navelFromHer(z.navel, index, heights),
  };
}
/** Her womb's or milk's shapes (zeroRefine.ts `WombFile`), carried to our skin as her body. */
export function wombFromHer(w: WombFile): WombFile & Ours {
  const l = link;
  if (!l) throw new Error('our own skin is not her body');
  return { ours: true, vertices: l.placeOf.length, parts: w.parts.map(anchoredFromHer) };
}
/** The space between her legs (legGap.ts), carried to our skin as her body. */
export function legGapFromHer(g: { index: Uint32Array; move: Float32Array; normal: Float32Array }): { index: Uint32Array; move: Float32Array; normal: Float32Array } {
  const c = partFromHer(g.index, { move: g.move, normal: g.normal });
  return { index: c.index, move: c.values.move, normal: c.values.normal };
}

/**
 * OUR LIPS, A SHAPE OF THEIR OWN ON OUR BODY (`scripts/ownSkin/bodyFile.mts` writes `models/sarah-own-lips.bin`): our body
 * file's points are our skin without them, so what is painted on her is looked up where her skin is; the room lays them all
 * bare and VULVA DETAIL's share under her bottoms, as her rebuilt area's are (`vulvaMesh.ts` `setDressedLips`). Each point of
 * ours the lips move: its index, the lips' move and how they turn its facing (with them less without), in her rest metres.
 * 'OLC1', the count, Uint32 points, Float32 moves, Float32 facings.
 */
export interface OwnLips { readonly index: Uint32Array; readonly move: Float32Array; readonly normal: Float32Array; readonly pairs: Uint32Array }
export const OWN_LIPS_PATH = 'models/sarah-own-lips.bin';
/** Our measured legs-apart places over our opening (`setOurLegsApart`; scripts/ownSkin/probeLegsApart.mts writes them). */
export const OWN_LEGS_APART_PATH = 'models/sarah-own-legs-apart.bin';
/** Read our legs-apart places' file: 'OLA1', count, Uint32 points (drawn), Float32 carries (three each, metres). */
export function readOwnLegsApart(buf: ArrayBuffer): { points: Uint32Array; carry: Float32Array } {
  const dv = new DataView(buf);
  if (String.fromCharCode(dv.getUint8(0), dv.getUint8(1), dv.getUint8(2), dv.getUint8(3)) !== 'OLA1') throw new Error('not our legs-apart places');
  const k = dv.getUint32(4, true);
  return { points: new Uint32Array(buf.slice(8, 8 + 4 * k)), carry: new Float32Array(buf.slice(8 + 4 * k, 8 + 16 * k)) };
}
/** 'OLC1' as above; 'OLC2' then the count of our split's pairs and the pairs (two of our points a pair, at one place). */
export function readOwnLips(buffer: ArrayBuffer): OwnLips {
  const dv = new DataView(buffer), tag = String.fromCharCode(dv.getUint8(0), dv.getUint8(1), dv.getUint8(2), dv.getUint8(3));
  if (tag !== 'OLC1' && tag !== 'OLC2') throw new Error(`readOwnLips: not our lips (${tag})`);
  const k = dv.getUint32(4, true), pc = tag === 'OLC2' ? dv.getUint32(8 + k * 28, true) : 0;
  if (buffer.byteLength !== 8 + k * 28 + (tag === 'OLC2' ? 4 + pc * 8 : 0)) throw new Error(`readOwnLips: ${buffer.byteLength} bytes for ${k} points`);
  return { index: new Uint32Array(buffer.slice(8, 8 + k * 4)), move: new Float32Array(buffer.slice(8 + k * 4, 8 + k * 16)), normal: new Float32Array(buffer.slice(8 + k * 16, 8 + k * 28)), pairs: tag === 'OLC2' ? new Uint32Array(buffer.slice(12 + k * 28, 12 + k * 28 + pc * 8)) : new Uint32Array(0) };
}
