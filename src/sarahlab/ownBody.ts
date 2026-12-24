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

/** Her file's points (her approved body, `sarah-v2-body.glb`): what every number of hers is kept a point of. */
export const HER_POINTS = 115710;

let link: GameLink | null = null;
const carried = new Map<string, Float32Array>();

/** Our skin's link while it is her body; null when it is not. */
export function setOurLink(l: GameLink | null): void { link = l; carried.clear(); }
export function ourLink(): GameLink | null { return link; }
/** Read a link file (link.ts `decodeLink`). */
export function readOurLink(buf: ArrayBuffer): GameLink { return decodeLink(buf); }
/** Whether a body of `points` points is our skin as her body (its link set). */
export function isOurs(points: number): boolean { return !!link && link.placeOf.length === points; }

/** An array of hers, `size` numbers a point of hers, carried to each of our points (`size` a point). */
export function fromHer(src: ArrayLike<number>, size: number): Float32Array {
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
  return out;
}

/**
 * A getter of a number kept a point of hers, asked for `points` points: hers as it is for her body, ours carried (and kept,
 * by `key`) for our skin as her body, null for another.
 */
export function herOrOurs(key: string, points: number | undefined, size: number, hers: () => Float32Array | null): Float32Array | null {
  if (points === undefined || points === HER_POINTS) return hers();
  if (!isOurs(points)) return null;
  const have = carried.get(key);
  if (have) return have;
  const h = hers();
  if (!h) return null;
  const ours = fromHer(h, size);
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
  return { index: Uint32Array.from(mine), values: out as T };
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
