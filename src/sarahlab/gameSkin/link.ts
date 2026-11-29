/**
 * THE GAME SKIN LINKED TO HER OLD SKIN'S POINTS (Joshua, 2026-11-28: "link it to the skeleton/old skin points"). Each point of
 * the game skin lies on one triangle of her full skin (`SurfaceGrid`'s hit: the triangle and its weights on its three
 * corners), and whatever her full skin carries a point at a time is carried to it by those three corners and weights:
 * her bones' weights (`linkWeights`), each of her shapes' moves and anything else a number or a few a point (`linkValues`).
 * Her triangle's corners are her FILE's points (a triangle of the welded surface is the same triangle of her file:
 * `weld.ts`), so a corner's numbers are its own and never another copy's.
 * Pure.
 */

/** A game skin point's place on her: her triangle and its weights on the triangle's three corners. */
export interface LinkPoint { readonly tri: number; readonly u: number; readonly v: number; readonly w: number }

/** A few numbers a point of hers (`size` of them) carried to each game skin point. */
export function linkValues(link: readonly LinkPoint[], index: ArrayLike<number>, values: ArrayLike<number>, size: number): Float32Array {
  const out = new Float32Array(link.length * size);
  for (let p = 0; p < link.length; p++) {
    const L = link[p], a = index[L.tri * 3] * size, b = index[L.tri * 3 + 1] * size, c = index[L.tri * 3 + 2] * size;
    for (let k = 0; k < size; k++) out[p * size + k] = L.u * values[a + k] + L.v * values[b + k] + L.w * values[c + k];
  }
  return out;
}

/**
 * Her bones' weights carried to each game skin point: every bone of her triangle's three corners weighed by the corner's
 * share, the four heaviest kept and made to sum to one -- and, as bytes, to 255 exactly (the largest takes what rounding
 * leaves). `joints` and `weights` four a point; `weights` 0..1 or bytes (`of`: 255).
 */
export function linkWeights(link: readonly LinkPoint[], index: ArrayLike<number>, joints: ArrayLike<number>, weights: ArrayLike<number>, of = 1): { joints: Uint16Array; weights: Float32Array; bytes: Uint8Array } {
  const n = link.length, J = new Uint16Array(n * 4), W = new Float32Array(n * 4), B = new Uint8Array(n * 4);
  const sum = new Map<number, number>();
  for (let p = 0; p < n; p++) {
    const L = link[p];
    sum.clear();
    const corners: [number, number][] = [[index[L.tri * 3], L.u], [index[L.tri * 3 + 1], L.v], [index[L.tri * 3 + 2], L.w]];
    for (const [v, share] of corners) for (let k = 0; k < 4; k++) {
      const wt = (weights[v * 4 + k] / of) * share;
      if (wt > 0) sum.set(joints[v * 4 + k], (sum.get(joints[v * 4 + k]) ?? 0) + wt);
    }
    const top = [...sum].sort((x, y) => y[1] - x[1]).slice(0, 4), total = top.reduce((s, x) => s + x[1], 0) || 1;
    let given = 0, most = 0;
    top.forEach(([j, wt], k) => {
      J[p * 4 + k] = j; W[p * 4 + k] = wt / total;
      B[p * 4 + k] = Math.round((255 * wt) / total); given += B[p * 4 + k];
      if (B[p * 4 + k] > B[p * 4 + most]) most = k;
    });
    B[p * 4 + most] += 255 - given;
  }
  return { joints: J, weights: W, bytes: B };
}

/**
 * THE LINK AS A FILE (`sarah-game-<n>k-link.bin`): what a room or a game needs to carry anything of hers -- a shape file of
 * hers, her points as the room has shaped them -- to the game skin. The game skin is drawn with its picture's pieces' edges
 * doubled, so each DRAWN point names its PLACE (`placeOf`), and each place lies on her: her three points (`corners`, her
 * file's own), its weights on them (`weights`), and a carry (`offsets`, her mesh's own units) -- nothing for a place on one
 * of her triangles; for one on the skin the room lays round a finger's closed side (actor/fingerFillShape.ts), whose points
 * are blends of hers carried off them, what its three nearest points of hers leave. Little-endian: four Uint32
 * (`LINK_MAGIC`, points drawn, places, 0), then `placeOf` (Uint32 a point drawn), `corners` (3 Uint32 a place), `weights`
 * (3 Float32 a place), `offsets` (3 Float32 a place).
 */
export interface GameLink {
  readonly placeOf: Uint32Array;
  readonly corners: Uint32Array;
  readonly weights: Float32Array;
  readonly offsets: Float32Array;
}
/** 'GSL2' (the first, 'GSL1', had no carries) */
export const LINK_MAGIC = 0x324c5347;
const LINK_MAGIC_1 = 0x314c5347;

export function encodeLink(l: GameLink): ArrayBuffer {
  const n = l.placeOf.length, m = l.corners.length / 3, out = new ArrayBuffer(16 + n * 4 + m * 36);
  new Uint32Array(out, 0, 4).set([LINK_MAGIC, n, m, 0]);
  new Uint32Array(out, 16, n).set(l.placeOf);
  new Uint32Array(out, 16 + n * 4, m * 3).set(l.corners);
  new Float32Array(out, 16 + n * 4 + m * 12, m * 3).set(l.weights);
  new Float32Array(out, 16 + n * 4 + m * 24, m * 3).set(l.offsets);
  return out;
}

export function decodeLink(buf: ArrayBuffer): GameLink {
  const head = new Uint32Array(buf, 0, 4), n = head[1], m = head[2], first = head[0] === LINK_MAGIC_1;
  if (head[0] !== LINK_MAGIC && !first) throw new Error('not a game skin link');
  if (buf.byteLength !== 16 + n * 4 + m * (first ? 24 : 36)) throw new Error('a game skin link of the wrong length');
  const at = 16 + n * 4;
  return {
    placeOf: new Uint32Array(buf.slice(16, at)),
    corners: new Uint32Array(buf.slice(at, at + m * 12)),
    weights: new Float32Array(buf.slice(at + m * 12, at + m * 24)),
    offsets: first ? new Float32Array(m * 3) : new Float32Array(buf.slice(at + m * 24, at + m * 36)),
  };
}

/** The link of each place (`hits`, one a place) to her file's points through her triangles (`index`), with each drawn point's place. */
export function gameLinkOf(hits: readonly LinkPoint[], index: ArrayLike<number>, placeOf: ArrayLike<number>, offsets?: ArrayLike<number>): GameLink {
  const m = hits.length, corners = new Uint32Array(m * 3), weights = new Float32Array(m * 3);
  hits.forEach((h, p) => { for (let c = 0; c < 3; c++) corners[p * 3 + c] = index[h.tri * 3 + c]; weights.set([h.u, h.v, h.w], p * 3); });
  return { placeOf: Uint32Array.from(placeOf), corners, weights, offsets: offsets ? Float32Array.from(offsets) : new Float32Array(m * 3) };
}

/**
 * THE GAME SKIN FOLLOWING HER: each place where her points stand now (her shape fields, her build, her pose's fields as
 * the room lays them), and each drawn point's place and facing -- the facing worked out over the PLACES' triangles, so a
 * piece's edge, doubled, is one facing either side of it (as the bake had it: the game skin's picture was baked to its own
 * facings, `bake.ts`). Allocates once.
 */
export class GameFollow {
  readonly link: GameLink;
  /** The drawn triangles on the places. */
  private readonly placeIndex: Uint32Array;
  private readonly place: Float32Array;
  private readonly placeNormal: Float32Array;
  constructor(link: GameLink, drawnIndex: ArrayLike<number>) {
    this.link = link;
    this.placeIndex = Uint32Array.from(drawnIndex, (v) => link.placeOf[v]);
    const m = link.corners.length / 3;
    this.place = new Float32Array(m * 3);
    this.placeNormal = new Float32Array(m * 3);
  }
  /**
   * Her points as they stand (`her`, 3 a point) into the drawn points' places and facings (`pos`, `nrm`: 3 a drawn point);
   * `add` (3 a place), when given, added to each place before its facing is worked out (her morphs as they are weighed now).
   */
  follow(her: ArrayLike<number>, pos: Float32Array, nrm: Float32Array, add?: ArrayLike<number> | null): void {
    const { corners: C, weights: W, offsets: O, placeOf } = this.link, P = this.place, N = this.placeNormal, I = this.placeIndex;
    for (let p = 0, m = C.length / 3; p < m; p++) {
      const a = C[p * 3] * 3, b = C[p * 3 + 1] * 3, c = C[p * 3 + 2] * 3, u = W[p * 3], v = W[p * 3 + 1], w = W[p * 3 + 2];
      for (let k = 0; k < 3; k++) P[p * 3 + k] = u * her[a + k] + v * her[b + k] + w * her[c + k] + O[p * 3 + k] + (add ? add[p * 3 + k] : 0);
    }
    N.fill(0);
    for (let t = 0; t < I.length; t += 3) {
      const a = I[t] * 3, b = I[t + 1] * 3, c = I[t + 2] * 3;
      const ux = P[b] - P[a], uy = P[b + 1] - P[a + 1], uz = P[b + 2] - P[a + 2], vx = P[c] - P[a], vy = P[c + 1] - P[a + 1], vz = P[c + 2] - P[a + 2];
      const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
      N[a] += nx; N[a + 1] += ny; N[a + 2] += nz; N[b] += nx; N[b + 1] += ny; N[b + 2] += nz; N[c] += nx; N[c + 1] += ny; N[c + 2] += nz;
    }
    for (let i = 0; i < placeOf.length; i++) {
      const p = placeOf[i] * 3, l = Math.hypot(N[p], N[p + 1], N[p + 2]) || 1;
      pos[i * 3] = P[p]; pos[i * 3 + 1] = P[p + 1]; pos[i * 3 + 2] = P[p + 2];
      nrm[i * 3] = N[p] / l; nrm[i * 3 + 1] = N[p + 1] / l; nrm[i * 3 + 2] = N[p + 2] / l;
    }
  }
  /** Three of her numbers a point carried to each PLACE by its weights (`out`: 3 a place). */
  placeValues(values: ArrayLike<number>, out: Float32Array): void {
    const { corners: C, weights: W } = this.link;
    for (let p = 0, m = C.length / 3; p < m; p++) for (let k = 0; k < 3; k++) out[p * 3 + k] = W[p * 3] * values[C[p * 3] * 3 + k] + W[p * 3 + 1] * values[C[p * 3 + 1] * 3 + k] + W[p * 3 + 2] * values[C[p * 3 + 2] * 3 + k];
  }
  /** One of her numbers a point (`size` of them) at each drawn point, from her NEAREST corner of its place (for numbers that may not be blended, as packed ones). */
  nearest(values: ArrayLike<number>, size: number, out: Float32Array): void {
    const { corners: C, weights: W, placeOf } = this.link;
    for (let i = 0; i < placeOf.length; i++) {
      const p = placeOf[i] * 3, k = W[p] >= W[p + 1] && W[p] >= W[p + 2] ? 0 : W[p + 1] >= W[p + 2] ? 1 : 2, v = C[p + k] * size;
      for (let s = 0; s < size; s++) out[i * size + s] = values[v + s];
    }
  }
}

/** Each point's facing from its triangles (area-weighted, unit). */
export function vertexNormals(pos: ArrayLike<number>, index: ArrayLike<number>): Float32Array {
  const n = pos.length / 3, out = new Float32Array(n * 3);
  for (let t = 0; t < index.length; t += 3) {
    const a = index[t] * 3, b = index[t + 1] * 3, c = index[t + 2] * 3;
    const ux = pos[b] - pos[a], uy = pos[b + 1] - pos[a + 1], uz = pos[b + 2] - pos[a + 2], vx = pos[c] - pos[a], vy = pos[c + 1] - pos[a + 1], vz = pos[c + 2] - pos[a + 2];
    const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
    for (const i of [a, b, c]) { out[i] += nx; out[i + 1] += ny; out[i + 2] += nz; }
  }
  for (let i = 0; i < n; i++) { const l = Math.hypot(out[i * 3], out[i * 3 + 1], out[i * 3 + 2]) || 1; out[i * 3] /= l; out[i * 3 + 1] /= l; out[i * 3 + 2] /= l; }
  return out;
}
