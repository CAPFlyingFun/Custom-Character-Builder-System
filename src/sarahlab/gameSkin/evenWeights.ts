/**
 * A GAME SKIN'S BONE WEIGHTS EVENED OVER ITS OWN SKIN, ROUND HER ARMPITS (Joshua, 2026-12-24, of the new skin in her T-pose,
 * fins under each arm: "Fix the armpits then push").
 *
 * Each of its places takes her bones' weights from the three points of hers it is linked to (the room's `followGameWeights`).
 * In her armpit our own skin spans the hollow between her arm and her side, and of two neighbouring places there one may be
 * linked to her arm's skin and the next to her side's: the one all her arm's bones, the next all her chest's. Raise her arm
 * and the triangles between them are drawn out into a fin. Her own skin goes round the hollow, its weights changing a little
 * at each of its points. So where a place's weights jump against its neighbours', near an armpit, they are evened over the
 * game skin's own triangles: each pass a place goes part of the way to the mean of its neighbours' weights, kept to four
 * bones, summing to one.
 *
 * Pure of the room: the room hands it its places' neighbours, weights and a share a place.
 */

/** Its places' neighbours, as a list per place (`start[p]` to `start[p + 1]` in `nb`). */
import type * as THREE from 'three';

export interface PlaceGraph { readonly start: Int32Array; readonly nb: Int32Array }

/** Its places' neighbours from its triangles (`index` over its drawn points, `placeOf` each drawn point's place). */
export function placeGraph(index: ArrayLike<number>, placeOf: ArrayLike<number>, places: number): PlaceGraph {
  const sets: Set<number>[] = Array.from({ length: places }, () => new Set<number>());
  for (let t = 0; t + 2 < index.length; t += 3) {
    const a = placeOf[index[t]], b = placeOf[index[t + 1]], c = placeOf[index[t + 2]];
    if (a !== b) { sets[a].add(b); sets[b].add(a); }
    if (b !== c) { sets[b].add(c); sets[c].add(b); }
    if (c !== a) { sets[c].add(a); sets[a].add(c); }
  }
  const start = new Int32Array(places + 1);
  for (let p = 0; p < places; p++) start[p + 1] = start[p] + sets[p].size;
  const nb = new Int32Array(start[places]);
  for (let p = 0; p < places; p++) { let o = start[p]; for (const q of sets[p]) nb[o++] = q; }
  return { start, nb };
}

/** The L1 distance between two places' weights (four bones each), 0 alike to 2 nothing shared. */
export function weightDistance(J: ArrayLike<number>, W: ArrayLike<number>, p: number, q: number): number {
  let d = 0;
  for (let a = 0; a < 4; a++) {
    const wa = W[p * 4 + a]; if (!(wa > 0)) continue;
    let wb = 0; for (let b = 0; b < 4; b++) if (J[q * 4 + b] === J[p * 4 + a]) wb += W[q * 4 + b];
    d += Math.abs(wa - wb);
  }
  for (let b = 0; b < 4; b++) {
    const wb = W[q * 4 + b]; if (!(wb > 0)) continue;
    let has = false; for (let a = 0; a < 4; a++) if (J[p * 4 + a] === J[q * 4 + b] && W[p * 4 + a] > 0) has = true;
    if (!has) d += wb;
  }
  return d;
}

/** Each place's largest jump of weights against a neighbour (`weightDistance`), only where `only` is over 0 (or everywhere). */
export function weightJumps(J: ArrayLike<number>, W: ArrayLike<number>, g: PlaceGraph, only?: ArrayLike<number>): Float32Array {
  const m = g.start.length - 1, out = new Float32Array(m);
  for (let p = 0; p < m; p++) {
    if (only && !(only[p] > 0)) continue;
    let most = 0;
    for (let o = g.start[p]; o < g.start[p + 1]; o++) most = Math.max(most, weightDistance(J, W, p, g.nb[o]));
    out[p] = most;
  }
  return out;
}

export interface EvenedWeights { readonly places: number; readonly bones: number; readonly ms: number }

/**
 * Evened in place: `J`, `W` four bones a place; `share` how much of each pass a place takes (0 kept as it is: those round the
 * evened ones hold them), `rounds` passes, `lambda` the most of the way a pass goes. Jacobi passes over a dense table of the
 * bones met among the places evened and their neighbours.
 */
export function evenWeights(J: Uint16Array | Uint32Array, W: Float32Array, g: PlaceGraph, share: ArrayLike<number>, rounds: number, lambda: number): EvenedWeights {
  const t0 = typeof performance !== 'undefined' ? performance.now() : 0;
  const m = g.start.length - 1, local = new Int32Array(m).fill(-1), list: number[] = [];
  for (let p = 0; p < m; p++) {
    if (!(share[p] > 0)) continue;
    if (local[p] < 0) { local[p] = list.length; list.push(p); }
    for (let o = g.start[p]; o < g.start[p + 1]; o++) { const q = g.nb[o]; if (local[q] < 0) { local[q] = list.length; list.push(q); } }
  }
  const K = list.length;
  if (!K || rounds <= 0) return { places: 0, bones: 0, ms: 0 };
  const boneOf = new Map<number, number>(), bones: number[] = [];
  for (const p of list) for (let a = 0; a < 4; a++) if (W[p * 4 + a] > 0 && !boneOf.has(J[p * 4 + a])) { boneOf.set(J[p * 4 + a], bones.length); bones.push(J[p * 4 + a]); }
  const B = bones.length;
  let D = new Float32Array(K * B), E = new Float32Array(K * B);
  for (let k = 0; k < K; k++) { const p = list[k]; for (let a = 0; a < 4; a++) { const w = W[p * 4 + a]; if (w > 0) D[k * B + boneOf.get(J[p * 4 + a])!] += w; } }
  for (let r = 0; r < rounds; r++) {
    E.set(D);
    for (let k = 0; k < K; k++) {
      const p = list[k], s = share[p];
      if (!(s > 0)) continue;
      const s0 = g.start[p], s1 = g.start[p + 1], c = s1 - s0; if (!c) continue;
      const l = Math.min(1, lambda * s), row = k * B;
      for (let b = 0; b < B; b++) {
        let mean = 0; for (let o = s0; o < s1; o++) mean += D[local[g.nb[o]] * B + b];
        E[row + b] = (1 - l) * D[row + b] + (l * mean) / c;
      }
    }
    const t = D; D = E; E = t;
  }
  // each place evened: its four heaviest, summing to one
  const top = [0, 0, 0, 0], wt = [0, 0, 0, 0];
  let changed = 0;
  for (let k = 0; k < K; k++) {
    const p = list[k]; if (!(share[p] > 0)) continue;
    top.fill(-1); wt.fill(0);
    for (let b = 0; b < B; b++) {
      const w = D[k * B + b]; if (!(w > wt[3])) continue;
      let i = 3; while (i > 0 && w > wt[i - 1]) { wt[i] = wt[i - 1]; top[i] = top[i - 1]; i--; }
      wt[i] = w; top[i] = b;
    }
    const sum = wt[0] + wt[1] + wt[2] + wt[3] || 1;
    for (let a = 0; a < 4; a++) { J[p * 4 + a] = top[a] >= 0 ? bones[top[a]] : 0; W[p * 4 + a] = top[a] >= 0 ? wt[a] / sum : 0; }
    changed++;
  }
  return { places: changed, bones: B, ms: (typeof performance !== 'undefined' ? performance.now() : 0) - t0 };
}

const smooth = (a: number, b: number, v: number) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };

/**
 * GAME TUNING: within `near` metres (at rest) of an armpit's top all of each pass, none past `far`; a place takes part
 * where its weights jump against a neighbour's by `jump[0]` (none) to `jump[1]` (all) -- then `grow` rings round it.
 */
export interface EvenWeightsTune { readonly near: number; readonly far: number; readonly jump: readonly [number, number]; readonly grow: number; readonly rounds: number; readonly lambda: number }
export const GAME_EVEN_WEIGHTS: EvenWeightsTune = Object.freeze({ near: 0.08, far: 0.14, jump: [0.4, 1.0] as const, grow: 0, rounds: 40, lambda: 0.5 });

/**
 * How much each place takes of each pass: near an armpit's top (`apexes`, rest metres; `rest` its places there, three a
 * place) and where its weights jump, with `grow` rings round that.
 */
export function armpitShares(rest: ArrayLike<number>, apexes: readonly (readonly number[])[], J: ArrayLike<number>, W: ArrayLike<number>, g: PlaceGraph, tune: Partial<typeof GAME_EVEN_WEIGHTS> = {}): Float32Array {
  const T = { ...GAME_EVEN_WEIGHTS, ...tune };
  const m = g.start.length - 1, near = new Float32Array(m);
  for (let p = 0; p < m; p++) {
    let best = 0;
    for (const a of apexes) { const d = Math.hypot(rest[p * 3] - a[0], rest[p * 3 + 1] - a[1], rest[p * 3 + 2] - a[2]); best = Math.max(best, smooth(T.far, T.near, d)); }
    near[p] = best;
  }
  const jumps = weightJumps(J, W, g, near);
  let share = new Float32Array(m);
  for (let p = 0; p < m; p++) share[p] = near[p] * smooth(T.jump[0], T.jump[1], jumps[p]);
  // `grow` rings: a place takes the most of its neighbours' shares, less a step a ring (the edge eased), kept within the zone
  for (let r = 0; r < T.grow; r++) {
    const next = Float32Array.from(share), step = 1 / (T.grow + 1);
    for (let p = 0; p < m; p++) {
      if (!(near[p] > 0)) continue;
      let most = share[p];
      for (let o = g.start[p]; o < g.start[p + 1]; o++) most = Math.max(most, share[g.nb[o]] - step);
      next[p] = Math.min(near[p], Math.max(share[p], most));
    }
    share = next;
  }
  return share;
}

/**
 * GAME TUNING: the game skin as her bones pose it, evened round each armpit's top after its weights are (`armpitShares`):
 * all of each pass within `near` metres (at rest), none past `far`; Taubin's passes (a step to the mean of its neighbours,
 * `lambda`, and one back, `mu`, so it does not shrink), `rounds` of them. MEASURED 2026-12-24 off the room (her T-pose, our own
 * skin's left armpit, its places posed again as the room poses them): with its weights evened alone, 5 places more than 10 mm
 * off the mean of their neighbours (22.6 at the most); evened as posed as well, 1 (10.1); standing, nothing over 8.6 either way.
 * Only as far as her arm is raised from hanging: none to `raised[0]` degrees, all from `raised[1]` (standing, hers hang 20
 * degrees out: at rest our own skin keeps the shape it was laid in).
 */
export interface PosedEvenTune { readonly near: number; readonly far: number; readonly raised: readonly [number, number]; readonly rounds: number; readonly lambda: number; readonly mu: number; readonly iron: { readonly rounds: number; readonly lambda: number; readonly foldAt: number } | null }
export const GAME_POSED_EVEN: PosedEvenTune = Object.freeze({ near: 0.04, far: 0.08, raised: [35, 60] as const, rounds: 10, lambda: 0.5, mu: -0.53, iron: Object.freeze({ rounds: 60, lambda: 0.8, foldAt: 0.3 }) });

/** Its places taking part in the posed evening round her armpits, and their neighbours (held), each with its share. */
export interface PosedZone { readonly places: Int32Array; readonly local: Int32Array; readonly share: Float32Array; /** each zone place's armpit (its apex's index) */ readonly side: Uint8Array }

/** The places within `far` of an armpit's top (`rest` its places at her rest, metres), and their neighbours held. */
export function posedZone(rest: ArrayLike<number>, apexes: readonly (readonly number[])[], g: PlaceGraph, tune: Partial<typeof GAME_POSED_EVEN> = {}): PosedZone {
  const T = { ...GAME_POSED_EVEN, ...tune };
  const m = g.start.length - 1, local = new Int32Array(m).fill(-1), list: number[] = [], share: number[] = [], side: number[] = [];
  for (let p = 0; p < m; p++) {
    let s = 0, at = 0;
    apexes.forEach((a, j) => { const x = smooth(T.far, T.near, Math.hypot(rest[p * 3] - a[0], rest[p * 3 + 1] - a[1], rest[p * 3 + 2] - a[2])); if (x > s) { s = x; at = j; } });
    if (s > 0) { local[p] = list.length; list.push(p); share.push(s); side.push(at); }
  }
  const taking = list.length;
  for (let k = 0; k < taking; k++) { const p = list[k]; for (let o = g.start[p]; o < g.start[p + 1]; o++) { const q = g.nb[o]; if (local[q] < 0) { local[q] = list.length; list.push(q); share.push(0); side.push(side[k]); } } }
  return { places: Int32Array.from(list), local, share: Float32Array.from(share), side: Uint8Array.from(side) };
}

/** Taubin's passes over the zone's places posed (`P`, three a zone place in its order), those of share 0 held; in place. */
export function evenPosed(z: PosedZone, g: PlaceGraph, P: Float64Array, tune: Partial<typeof GAME_POSED_EVEN> = {}, shares: ArrayLike<number> = z.share): void {
  const T = { ...GAME_POSED_EVEN, ...tune }, K = z.places.length, next = new Float64Array(K * 3);
  for (let r = 0; r < T.rounds; r++) for (const f of [T.lambda, T.mu]) {
    next.set(P);
    for (let k = 0; k < K; k++) {
      const s = shares[k]; if (!(s > 0)) continue;
      const p = z.places[k]; let cx = 0, cy = 0, cz = 0, c = 0;
      for (let o = g.start[p]; o < g.start[p + 1]; o++) { const q = z.local[g.nb[o]]; if (q < 0) continue; cx += P[q * 3]; cy += P[q * 3 + 1]; cz += P[q * 3 + 2]; c++; }
      if (!c) continue;
      const l = f * s;
      next[k * 3] += l * (cx / c - P[k * 3]); next[k * 3 + 1] += l * (cy / c - P[k * 3 + 1]); next[k * 3 + 2] += l * (cz / c - P[k * 3 + 2]);
    }
    P.set(next);
  }
}

/** How much of the posed evening an arm takes, by how far it is raised from hanging (degrees, `GAME_POSED_EVEN.raised`). */
export function raisedShare(raisedDeg: number, tune: Partial<typeof GAME_POSED_EVEN> = {}): number {
  const [a, b] = { ...GAME_POSED_EVEN, ...tune }.raised;
  return smooth(a, b, raisedDeg);
}

/**
 * ITS RELIEF LAID FLAT AND ITS COLOUR SOFTENED ROUND HER ARMPITS AS THEY ARE EVENED (a fault of v0.9.100's found 2026-12-24
 * -- Joshua: "Keeping fixing first…"). Its places there slide along her as they are evened, its pictures with them, and its
 * normal map -- her armpit's hollow as baked at rest, read in tangents its evening has turned -- was drawn stretched into
 * streaks down her side under a raised arm, where her own skin draws one soft band (pictured: with its colour alone, smooth;
 * with its relief alone, the streaks). Where a drawn point takes a share of the evening (`GAME_BLUR_ATTRIBUTE`, 0 elsewhere),
 * its facing is that share of the way to its facing without its normal map, and its colour, and what she wears drawn on it,
 * that share of the way to a coarser level of its pictures (`GAME_BLUR.lod`). GAME TUNING.
 */
export const GAME_BLUR_ATTRIBUTE = 'gameBlur';
export const GAME_BLUR = Object.freeze({ lod: 3 });
export interface GameBlurUniforms { gameBlurLod: { value: number } }
export function gameBlurUniforms(): GameBlurUniforms { return { gameBlurLod: { value: GAME_BLUR.lod } }; }
/** (applied after the dressing, `patchGameDress`: what it reads of her look is softened as well; three's `nonPerturbedNormal` is its facing before its normal map) */
export function patchGameBlur(material: THREE.Material, u: GameBlurUniforms): void {
  const before = material.onBeforeCompile, key = material.customProgramCacheKey?.bind(material);
  material.onBeforeCompile = (shader, renderer) => {
    before?.call(material, shader, renderer);
    Object.assign(shader.uniforms, u);
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', `#include <common>\nattribute float ${GAME_BLUR_ATTRIBUTE};\nvarying float vGameBlur;`)
      .replace(/void main\(\)\s*\{/, (m) => `${m}\n  vGameBlur = ${GAME_BLUR_ATTRIBUTE};`);
    const soft = (map: string) => `(vGameBlur > 0.0 ? mix(texture2D(${map}, vMapUv), textureLod(${map}, vMapUv, gameBlurLod), vGameBlur) : texture2D(${map}, vMapUv))`;
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying float vGameBlur;\nuniform float gameBlurLod;')
      .replace('#include <map_fragment>', `#ifdef USE_MAP\n  vec4 sampledDiffuseColor = ${soft('map')};\n  diffuseColor *= sampledDiffuseColor;\n#endif`)
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n  normal = normalize(mix(normal, nonPerturbedNormal, vGameBlur));')
      .split('texture2D(gameDressMap, vMapUv)').join(soft('gameDressMap'));
  };
  material.customProgramCacheKey = () => `${key ? key() : ''}|gameBlur`;
  material.needsUpdate = true;
}
