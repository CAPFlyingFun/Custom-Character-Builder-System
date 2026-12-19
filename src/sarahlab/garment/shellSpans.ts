/**
 * THE JOGGERS AS AN EXTRA SKIN, ITS PURE PART (Joshua, 2026-12-18: "Can you not make the pants cloth and like an extra skin,
 * or maybe between skin and cloth?"; of FIT 0 first, a shell carried by her bones and her shapes, nothing simulated: "Sounds
 * good. Go ahead"). The room's part is `roomShell.ts`; where each particle lies on the shell, `trousers.ts` `placeJoggers`
 * (`shell`).
 *
 * A shell particle near her skin (`SHELL.anchor`) is carried by the spot of her skin it is bound to, as a cloth's pin is
 * (`ClothSkin`). One further off her -- over the cleft of her seat, across the creases of her groin and the gap under her
 * crotch, where the shell spans what her outline spans -- has no spot of her that carries it well: bound to the nearest
 * (the inner slope of a cheek, a thigh's side) it swings with that spot's facing. So it is a SPAN: laid each frame where
 * the shell round it puts it, as a stretched membrane is -- each the mean of its neighbours along the shell's own edges
 * and its own rest offset from that mean (its `delta`, turned as her pelvis turns), solved by Gauss-Seidel from where it
 * was last frame (`relaxSpans`). Plain TypeScript.
 */

/**
 * GAME TUNING (metres, rounds): the shell lies `off` off her outline (a jersey's thickness, and over her springs' play,
 * which her skin under it follows on the CPU as well as it can -- as the cloth's `JOGGERS_LIFT`); a point is put out of
 * her to `floor` (`sheetOutOfSkin`), and within `deep` behind her skin it is in her; a particle further off her skin than
 * `anchor` at rest is a span; `rounds` of Gauss-Seidel a frame lay the spans.
 */
export const SHELL = Object.freeze({ off: 0.008, floor: 0.006, deep: 0.06, anchor: 0.015, rounds: 24 });

/** A particle graph, compressed rows: particle p's neighbours are `list[start[p] .. start[p + 1])`. */
export interface Neighbours { readonly start: Uint32Array; readonly list: Uint32Array }

/** The neighbours of each of `count` particles along `edges` (pairs). */
export function neighboursAlong(count: number, edges: ArrayLike<number>): Neighbours {
  const start = new Uint32Array(count + 1);
  for (let e = 0; e + 1 < edges.length; e += 2) { start[edges[e] + 1]++; start[edges[e + 1] + 1]++; }
  for (let i = 0; i < count; i++) start[i + 1] += start[i];
  const at = start.slice(0, count), list = new Uint32Array(start[count]);
  for (let e = 0; e + 1 < edges.length; e += 2) { list[at[edges[e]]++] = edges[e + 1]; list[at[edges[e + 1]]++] = edges[e]; }
  return { start, list };
}

export interface ShellSpans {
  /** The span particles, in the order they are laid (nearest an anchor first, ring by ring). */
  readonly free: Uint32Array;
  /** Each span particle's rest offset from its neighbours' mean (metres, her rest frame; 3 a span, in `free`'s order). */
  readonly delta: Float32Array;
  /** 1 for a span particle (by particle). */
  readonly isFree: Uint8Array;
  /** How many edges the furthest span particle is from an anchor (its rounds' reach). */
  readonly depth: number;
  readonly graph: Neighbours;
}

/**
 * Which particles are spans: those whose signed distance from her skin at rest (`distance`, metres) is more than
 * `anchor`, or that `also` marks (round her crotch: `trousers.ts` `SHELL_CROTCH`), but never one `keep` marks (its waistband,
 * carried as it is), nor one with no anchor reachable along the shell.
 * `places` the shell's particles at rest (metres).
 */
export function shellSpans(places: ArrayLike<number>, distance: ArrayLike<number>, edges: ArrayLike<number>, keep: Uint8Array | null, anchor: number = SHELL.anchor, also: Uint8Array | null = null): ShellSpans {
  const n = distance.length, graph = neighboursAlong(n, edges), { start, list } = graph;
  const isFree = new Uint8Array(n);
  for (let p = 0; p < n; p++) if ((distance[p] > anchor || (also && also[p])) && !(keep && keep[p])) isFree[p] = 1;
  // ring by ring out from the anchors: the order they are laid in, and how far in each lies
  const ring = new Int32Array(n).fill(-1), order: number[] = [];
  let front: number[] = [];
  for (let p = 0; p < n; p++) if (!isFree[p]) { ring[p] = 0; front.push(p); }
  let depth = 0;
  while (front.length) {
    const next: number[] = [];
    for (const p of front) for (let k = start[p]; k < start[p + 1]; k++) { const q = list[k]; if (ring[q] < 0) { ring[q] = ring[p] + 1; next.push(q); order.push(q); } }
    if (next.length) depth++;
    front = next;
  }
  // (a span no anchor reaches is laid by its own binding: an anchor)
  for (let p = 0; p < n; p++) if (isFree[p] && ring[p] < 0) isFree[p] = 0;
  const free = Uint32Array.from(order.filter((p) => isFree[p])), delta = new Float32Array(free.length * 3);
  free.forEach((p, i) => {
    const a = start[p], b = start[p + 1], k = b - a;
    if (!k) return;
    for (let c = 0; c < 3; c++) { let m = 0; for (let j = a; j < b; j++) m += places[list[j] * 3 + c]; delta[i * 3 + c] = places[p * 3 + c] - m / k; }
  });
  return { free, delta, isFree, depth, graph };
}

/**
 * The spans laid in `x` (world, three a particle; the anchors already where they go, the spans where they were): `rounds`
 * of Gauss-Seidel, each span the mean of its neighbours and its delta as it lies now (`deltaNow`, world, 3 a span).
 */
export function relaxSpans(x: Float32Array, spans: ShellSpans, deltaNow: ArrayLike<number>, rounds: number = SHELL.rounds): void {
  const { free } = spans, { start, list } = spans.graph;
  for (let r = 0; r < rounds; r++) for (let i = 0; i < free.length; i++) {
    const p = free[i], a = start[p], b = start[p + 1], k = b - a;
    if (!k) continue;
    let mx = 0, my = 0, mz = 0;
    for (let j = a; j < b; j++) { const q = list[j] * 3; mx += x[q]; my += x[q + 1]; mz += x[q + 2]; }
    const p3 = p * 3, i3 = i * 3;
    x[p3] = mx / k + deltaNow[i3]; x[p3 + 1] = my / k + deltaNow[i3 + 1]; x[p3 + 2] = mz / k + deltaNow[i3 + 2];
  }
}
