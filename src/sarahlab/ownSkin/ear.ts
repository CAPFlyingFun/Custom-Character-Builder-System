/**
 * HER EARS ON OUR OWN SKIN (2026-12-21; `template.ts` `HeadPlan.ear`, the parts `earL`, `earR`; laid from `anchors.ts`
 * `headAnchors`). Her head's columns pass straight under her ear (`OWN_HEAD.ear`); a block of her head's grid round each ear is
 * taken out and its loop (80 of her head's points round her ear) closed by rings drawn in on her ear's skin -- round her
 * concha's floor, its rings of the loop's points, then a band halving them, rings of half, a band halving them again, rings of a
 * quarter, and a small grid over the floor of her concha (every face a quad).
 *
 * HOW IT IS LAID, AND WHY. Her ear is a sheet folded over itself (her helix rolled over its edge, the hollow behind her ear, her
 * concha a cup), and anything walked or followed on it loses its way: rays from her head pass under it; streamlines of a field
 * solved on it (`proto`) stalled in its valleys and tore in the pocket behind it (MEASURED 2026-12-21: 6 of 80 stuck, long spikes
 * where they wandered). So her skin inside the loop -- a disk (MEASURED: Euler characteristic 1, one edge) -- is first LAID FLAT
 * IN A DISK, its edge on a circle by its length and every other point the mean-value average of its neighbours (Floater 2003):
 * a disk with a convex edge lies flat that way with no triangle turned over (MEASURED: none of its 5,086). In that flat:
 *  - each COLUMN is the straight line from where a loop point lies to where the floor of her concha lies, carried back onto her
 *    (two straight lines from one point never cross, so neither do the columns);
 *  - each RING is a share of each column's length on her, the length weighed up where her skin turns (`gamma`: a radian of turn
 *    counted as that many metres more), so more rings go round her helix's roll and her ridges;
 *  - each ring's points are then evened along it on her by `beta` of the way (eased in over the rings of the loop's count), so
 *    they do not crowd where many columns come into the notch under her tragus (MEASURED, below);
 *  - a band's middle points half way in the flat between its finer ring's point and its coarser ring's place at that share round;
 *  - the grid over her concha's floor, its inner points the average of their neighbours in the flat;
 *  - then every point but the loop's EVENED along her skin (`relax`): moved toward the middle of its neighbours on her, along her
 *    skin, with her facing's turn counted as length (`relaxTurn`) so it keeps to her ridges, the move made in the flat. Laid by
 *    shares of each column alone, a ring stepped from one column to the next where one column went round her lobe and the next did
 *    not: behind her lobe and her helix the rings ran in zigzags, their quads slivers, drawn as streaks of shade (pictured).
 * Every point is then where its flat place lies on her (on her triangles: never off her).
 *
 * MEASURED 2026-12-21 on her left ear at her 0% (the block rings 3..27, columns 28..44: 80 loop points): her ear's skin inside the
 * loop off ours p50 0.13 mm, p90 0.34, p99 0.70, at most 2.3 (with the rings not evened: p90 0.41, p99 1.09); 12 of its 3,088
 * triangles facing against hers (35 not evened); their least angle p1 6.1 degrees, p10 14.6 (3.6 and 13.8). EVENED ALONG HER SKIN
 * (2026-12-21, both ears, before / after): quads longer than four times their width 131 / 37 (left), 156 / 40 (right); facing
 * against hers 6 / 2, 11 / 2; least angle p1 9.1 / 14.8, 10.5 / 13.8 degrees; our facing off hers at our points (the shade) p90
 * 8.3 / 7.7, 10.3 / 7.6 degrees, over 20 degrees 20 / 20, 42 / 18 points; her skin off ours p90 0.32 / 0.36, 0.35 / 0.37 mm, p99
 * 0.78 / 1.20, 1.03 / 1.40 (her helix's top at its back: a few points slide off its roll). Evened with no turn counted, her skin
 * off ours p90 0.95 mm; with 1 cm a radian, its quads turned to slivers again. GAME TUNING but where MEASURED.
 */
import { weldedEdges } from './patches';

type V3 = [number, number, number];

export const OWN_EAR = Object.freeze({
  /** the floor of her left concha (MEASURED 2026-12-21 on her points, seen from her side: the deepest of her ear's cup); her
   *  right's mirrored */
  centre: Object.freeze([0.0603, 1.561, -0.087] as const),
  /** her skin inside the loop: past this out from her middle (her other side and her face are not of it) */
  side: 0.02,
  /** a radian of her skin's turn along a column counted this many metres more (rings closer where her skin turns) */
  gamma: 0.003,
  /** how far each ring's points are evened along it on her (0 none, 1 all of the way), eased in over the outer rings */
  beta: 0.7,
  /** the columns end this far (metres, on her) short of the floor of her concha: the grid over it is laid in its place */
  stop: 0.003,
  /** the grid over her concha's floor takes this many rings' worth of each column's length */
  coreDepth: 2,
  /** rounds of EVENING every point along her skin toward the middle of its neighbours (`relax`; moved in the flat, so never off
   *  her skin nor across a fold of it), how far of the way a round (`step`), with a radian of her facing's turn counted
   *  `relaxTurn` metres (so points keep to her ridges), on the rings to `relaxRings[0]` and eased off by `relaxRings[1]`. MEASURED
   *  2026-12-21 on her ears at her 0%: the header */
  relax: 40, step: 0.5, relaxTurn: 0.003, relaxRings: Object.freeze([99, 100] as const),
  /** samples a column, in the flat */
  samples: 300,
  /** the flat's rounds at most, and how still it must be to stop */
  rounds: 20000, still: 1e-12,
});

/** An ear's rings: `outer` of its loop's count, a band halving them, `half` of half, (with `quarter` over 0) a band halving them
 *  again and `quarter` of a quarter; a grid `cols` by `rows` over its floor (its edge the last ring: 2 (cols + rows) points). */
/**
 * HER NOSTRILS (2026-12-21; `template.ts` `HeadPlan.nostril`, the parts `nostrilL`, `nostrilR`): a block of her nose's finer grid
 * round each taken out and closed as an ear's is, seen along her nostril's pit (`across`), her skin between `low` and `high` and off
 * her middle by `middle`, its rings drawn in to the ceiling of her nostril (`centre`, MEASURED 2026-12-21 on her points: the
 * highest of her skin facing down in each, (0.0058, 1.5470, 0.0111) and (-0.0056, 1.5473, 0.0131); her right's mirrored), its
 * columns ending `lay.stop` short of it. Her nose's own grid bridged each as a slot 3 columns wide (pictured).
 */
export const NOSTRIL = Object.freeze({
  centre: Object.freeze([0.0057, 1.547, 0.012] as const), low: 1.528, high: 1.556, middle: 0.0005,
  /** seen along her nostril's pit, up and back (MEASURED: from its opening, (6.5, 1540, 17) mm, to its ceiling, (5.8, 1547, 11)
   *  mm, 40 degrees back from straight up): across it her x and this. Seen from straight under her nose, the back of her pit (z
   *  9.2 to 10, behind the sill of her nostril) lay outside the loop and the cup's floor was a flat lid across her nostril. */
  across: Object.freeze([0, 0.651, 0.759] as const),
  lay: Object.freeze({ ...OWN_EAR, stop: 0.001 }) as EarSettings,
});
export const nostrilFrame = (side: 1 | -1): CupFrame => ({
  plane: [[1, 0, 0], NOSTRIL.across], centre: [side * NOSTRIL.centre[0], NOSTRIL.centre[1], NOSTRIL.centre[2]],
  keep: (x, y) => side * x > NOSTRIL.middle && y > NOSTRIL.low && y < NOSTRIL.high,
});

export interface EarPlan { readonly outer: number; readonly half: number; readonly quarter: number; readonly cols: number; readonly rows: number }
/** A cup laid as an ear is (her nostrils: `NOSTRIL`): her skin inside the loop seen across `plane` (two of x, y, z -- an ear's is
 *  y and z, seen from her side -- or two ways across), the points of her `keep` keeps, its rings drawn in to `centre`. */
export interface CupFrame { readonly plane: readonly [number, number] | readonly [readonly [number, number, number], readonly [number, number, number]]; readonly keep: (x: number, y: number, z: number) => boolean; readonly centre: readonly [number, number, number] }

export interface EarLaid {
  /** rings, outermost first: `outer` of the loop's count, `half` of half, `quarter` of a quarter */
  readonly rings: V3[][];
  /** each band's middle points (3 for each two of its coarser ring's edges) */
  readonly bands: V3[][];
  /** the grid over her concha's floor: its inner points, row by row (rows 1..rows-1, columns 1..cols-1) */
  readonly core: V3[][];
  /** how many of the loop's points go back round her concha's floor in the flat (0: no column crosses another) */
  readonly backward: number;
  /** her skin's triangles inside the loop, and how many the flat turned over */
  readonly triangles: number; readonly turned: number;
  /** handles cut out of her skin inside the loop (her right ear: one) */
  readonly handles: number;
}

const dist = (a: ArrayLike<number>, b: ArrayLike<number>) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
const angleBetween = (u: V3, v: V3) => Math.acos(Math.max(-1, Math.min(1, (u[0] * v[0] + u[1] * v[1] + u[2] * v[2]) / ((Math.hypot(...u) * Math.hypot(...v)) || 1e-18))));
const ease = (x: number) => { const t = Math.min(1, Math.max(0, x)); return t * t * (3 - 2 * t); };

/**
 * Lay an ear inside `loop` (its points on her head, round her ear, in the template's walk: along the block's bottom ring, up its
 * back column, back along its top ring, down its front column), `side` 1 her left, -1 her right.
 */
export type EarSettings = { readonly [K in keyof typeof OWN_EAR]: (typeof OWN_EAR)[K] extends number ? number : (typeof OWN_EAR)[K] extends readonly [number, number] ? readonly [number, number] : readonly [number, number, number] };
export function layEar(loop: readonly V3[], skin: { pos: ArrayLike<number>; index: ArrayLike<number>; normal: ArrayLike<number> }, side: 1 | -1, plan: EarPlan, E: EarSettings = OWN_EAR, frame?: CupFrame): EarLaid {
  const P = skin.pos, I = skin.index, n = P.length / 3, M = loop.length;
  const centre: V3 = frame ? [...frame.centre] as V3 : [side * E.centre[0], E.centre[1], E.centre[2]];
  // ---- her skin inside the loop (seen from her side: `frame`'s plane), its triangles with any corner inside
  const root = weldedEdges(P, I).root, plane = frame?.plane ?? [1, 2];
  const across = (x: number, y: number, z: number): [number, number] => {
    if (typeof plane[0] === 'number') { const q = [x, y, z]; return [q[plane[0] as number], q[plane[1] as number]]; }
    const [u, w] = plane as readonly [readonly number[], readonly number[]]; return [x * u[0] + y * u[1] + z * u[2], x * w[0] + y * w[1] + z * w[2]];
  };
  const L2 = loop.map((q) => across(q[0], q[1], q[2]));
  const inPoly = (y: number, z: number) => { let ins = false; for (let i = 0, j = M - 1; i < M; j = i++) { const yi = L2[i][0], zi = L2[i][1], yj = L2[j][0], zj = L2[j][1]; if ((yi > y) !== (yj > y) && z < ((zj - zi) * (y - yi)) / (yj - yi) + zi) ins = !ins; } return ins; };
  const keep = frame?.keep ?? ((x: number) => side * x > E.side);
  const inside = new Uint8Array(n);
  for (let v = 0; v < n; v++) if (root[v] === v && keep(P[v * 3], P[v * 3 + 1], P[v * 3 + 2]) && inPoly(...across(P[v * 3], P[v * 3 + 1], P[v * 3 + 2]))) inside[v] = 1;
  const T: number[] = [];
  for (let t = 0; t < I.length / 3; t++) { const a = root[I[t * 3]], b = root[I[t * 3 + 1]], c = root[I[t * 3 + 2]]; if (a !== b && b !== c && a !== c && (inside[a] || inside[b] || inside[c])) T.push(a, b, c); }
  // A HANDLE IN HER SKIN IS CUT (her right ear's helix is joined to her ear under its roll at two places, a tunnel between:
  // MEASURED 2026-12-21, its skin inside the loop of genus 1; laid flat as it was, 85 triangles turned over): the shortest loop
  // round it -- of the loops each edge outside a tree of her points and a tree of her triangles closes -- and the triangles on it
  // taken out, until none is left. What is taken out is a hole a triangle wide, which the columns step across.
  let handles = 0;
  largestPiece(T);
  for (;;) {
    const cut = shortestHandle(T, P); if (!cut) break; handles++;
    const off = new Set(cut), kept: number[] = [];
    for (let t = 0; t < T.length; t += 3) if (!off.has(T[t]) && !off.has(T[t + 1]) && !off.has(T[t + 2])) kept.push(T[t], T[t + 1], T[t + 2]);
    T.length = 0; T.push(...kept); largestPiece(T);
    if (handles > 8) break;
  }
  // local numbers
  const local = new Map<number, number>(), glob: number[] = [];
  for (const v of T) if (!local.has(v)) { local.set(v, glob.length); glob.push(v); }
  const V = glob.length, NT = T.length / 3, LT = Int32Array.from(T, (v) => local.get(v)!);
  const p3 = (l: number): V3 => [P[glob[l] * 3], P[glob[l] * 3 + 1], P[glob[l] * 3 + 2]];
  // ---- its edge: the longest run of edges in one triangle alone, turned to run as the loop does from beside its first point
  const edgeKey = (a: number, b: number) => a * V + b;
  const count = new Map<number, number>();
  for (let t = 0; t < NT; t++) for (let k = 0; k < 3; k++) { const a = LT[t * 3 + k], b = LT[t * 3 + ((k + 1) % 3)], key = a < b ? edgeKey(a, b) : edgeKey(b, a); count.set(key, (count.get(key) ?? 0) + 1); }
  const next = new Map<number, number>();
  for (let t = 0; t < NT; t++) for (let k = 0; k < 3; k++) { const a = LT[t * 3 + k], b = LT[t * 3 + ((k + 1) % 3)]; if (count.get(a < b ? edgeKey(a, b) : edgeKey(b, a)) === 1) next.set(b, a); }
  const seen = new Set<number>(); let B: number[] = [];
  for (const s of next.keys()) { if (seen.has(s)) continue; const run: number[] = []; let v = s; while (!seen.has(v) && next.has(v)) { seen.add(v); run.push(v); v = next.get(v)!; } if (run.length > B.length) B = run; }
  const nearest = (q: V3) => B.reduce((bi, v, i) => (dist(p3(v), q) < dist(p3(B[bi]), q) ? i : bi), 0);
  { const i0 = nearest(loop[0]); B = B.slice(i0).concat(B.slice(0, i0)); const i1 = nearest(loop[Math.round(M / 16)]); if (i1 > B.length / 2) B = [B[0], ...B.slice(1).reverse()]; }
  const cum = [0]; for (let i = 1; i <= B.length; i++) cum.push(cum[i - 1] + dist(p3(B[i - 1]), p3(B[i % B.length])));
  // ---- laid flat: its edge on a circle by its length, every other point the mean-value average of its neighbours
  const X = new Float64Array(V), Y = new Float64Array(V), held = new Uint8Array(V);
  B.forEach((v, i) => { const th = (2 * Math.PI * cum[i]) / cum[B.length]; X[v] = Math.cos(th); Y[v] = Math.sin(th); held[v] = 1; });
  const nbW = Array.from({ length: V }, () => new Map<number, number>());
  for (let t = 0; t < NT; t++) {
    const k3 = [LT[t * 3], LT[t * 3 + 1], LT[t * 3 + 2]];
    for (let i = 0; i < 3; i++) {
      const a = k3[i], b = k3[(i + 1) % 3], c = k3[(i + 2) % 3], pa = p3(a), pb = p3(b), pc = p3(c);
      const ab: V3 = [pb[0] - pa[0], pb[1] - pa[1], pb[2] - pa[2]], ac: V3 = [pc[0] - pa[0], pc[1] - pa[1], pc[2] - pa[2]];
      const tn = Math.max(1e-4, Math.tan(angleBetween(ab, ac) / 2));
      nbW[a].set(b, (nbW[a].get(b) ?? 0) + tn / Math.max(1e-5, Math.hypot(...ab)));
      nbW[a].set(c, (nbW[a].get(c) ?? 0) + tn / Math.max(1e-5, Math.hypot(...ac)));
    }
  }
  const free: number[] = [], start = new Int32Array(V + 1), nbs: number[] = [], ws: number[] = [];
  for (let v = 0; v < V; v++) { start[v] = nbs.length; for (const [u, w] of nbW[v]) { nbs.push(u); ws.push(w); } if (!held[v]) free.push(v); }
  start[V] = nbs.length;
  for (let round = 0; round < E.rounds; round++) {
    let most = 0;
    for (const v of free) {
      let sx = 0, sy = 0, sw = 0;
      for (let k = start[v]; k < start[v + 1]; k++) { sx += ws[k] * X[nbs[k]]; sy += ws[k] * Y[nbs[k]]; sw += ws[k]; }
      const nx = sx / sw, ny = sy / sw; most = Math.max(most, Math.abs(nx - X[v]) + Math.abs(ny - Y[v])); X[v] = nx; Y[v] = ny;
    }
    if (most < E.still) break;
  }
  let turned = 0;
  for (let t = 0; t < NT; t++) { const a = LT[t * 3], b = LT[t * 3 + 1], c = LT[t * 3 + 2]; if ((X[b] - X[a]) * (Y[c] - Y[a]) - (X[c] - X[a]) * (Y[b] - Y[a]) <= 0) turned++; }
  // ---- the flat's triangles in cells, to find which a flat place lies in; a flat place carried onto her (and her facing there)
  const G = 64, cells: number[][] = Array.from({ length: G * G }, () => []);
  const cell = (x: number) => Math.max(0, Math.min(G - 1, Math.floor(((x + 1) / 2) * G)));
  for (let t = 0; t < NT; t++) {
    const xs = [X[LT[t * 3]], X[LT[t * 3 + 1]], X[LT[t * 3 + 2]]], ys = [Y[LT[t * 3]], Y[LT[t * 3 + 1]], Y[LT[t * 3 + 2]]];
    for (let i = cell(Math.min(...xs)); i <= cell(Math.max(...xs)); i++) for (let j = cell(Math.min(...ys)); j <= cell(Math.max(...ys)); j++) cells[i * G + j].push(t);
  }
  const findTri = (x: number, y: number): { bt: number; w3: [number, number, number] } => {
    let bt = -1, bOut = Infinity, b1 = 0, b2 = 0, b3 = 0;
    const cx0 = cell(x), cy0 = cell(y); let list = cells[cx0 * G + cy0];
    for (let r = 1; list.length === 0 && r < G; r++) { list = []; for (let i = Math.max(0, cx0 - r); i <= Math.min(G - 1, cx0 + r); i++) for (let j = Math.max(0, cy0 - r); j <= Math.min(G - 1, cy0 + r); j++) list = list.concat(cells[i * G + j]); }
    for (const t of list) {
      const a = LT[t * 3], b = LT[t * 3 + 1], c = LT[t * 3 + 2];
      const d = (Y[b] - Y[c]) * (X[a] - X[c]) + (X[c] - X[b]) * (Y[a] - Y[c]);
      const l1 = ((Y[b] - Y[c]) * (x - X[c]) + (X[c] - X[b]) * (y - Y[c])) / d, l2 = ((Y[c] - Y[a]) * (x - X[c]) + (X[a] - X[c]) * (y - Y[c])) / d, l3 = 1 - l1 - l2;
      const out = Math.max(0, -l1, -l2, -l3);
      if (out < bOut) { bOut = out; bt = t; b1 = Math.max(0, l1); b2 = Math.max(0, l2); b3 = Math.max(0, l3); }
      if (out === 0) break;
    }
    if (bt < 0) throw new Error('layEar: a flat place lies on none of her triangles');
    const s = b1 + b2 + b3; return { bt, w3: [b1 / s, b2 / s, b3 / s] };
  };
  const onHer = (x: number, y: number): { p: V3; nrm: V3; bt: number } => {
    const { bt, w3 } = findTri(x, y), g3 = [glob[LT[bt * 3]], glob[LT[bt * 3 + 1]], glob[LT[bt * 3 + 2]]];
    const p: V3 = [0, 0, 0], nrm: V3 = [0, 0, 0];
    for (let k = 0; k < 3; k++) for (let q = 0; q < 3; q++) { p[k] += w3[q] * P[g3[q] * 3 + k]; nrm[k] += w3[q] * skin.normal[g3[q] * 3 + k]; }
    const l = Math.hypot(...nrm) || 1; return { p, nrm: [nrm[0] / l, nrm[1] / l, nrm[2] / l], bt };
  };
  // a move on her (in her triangle `bt`, along her skin) as a move in the flat: the triangle's flat-to-her map, least squares
  // a move on her (in her triangle `bt`), and of her facing there weighed by `g` (a radian counted g metres), as a move in the
  // flat: the triangle's flat-to-her map (and flat-to-her-facing, `g` of it), least squares
  const flatMove = (bt: number, d: V3, dn: V3 = [0, 0, 0], g = 0): [number, number] => {
    const a = LT[bt * 3], b = LT[bt * 3 + 1], c = LT[bt * 3 + 2], A = p3(a), Bp = p3(b), C = p3(c);
    const nA = [0, 1, 2].map((k) => skin.normal[glob[a] * 3 + k]), nB = [0, 1, 2].map((k) => skin.normal[glob[b] * 3 + k]), nC = [0, 1, 2].map((k) => skin.normal[glob[c] * 3 + k]);
    const m11 = X[b] - X[a], m21 = Y[b] - Y[a], m12 = X[c] - X[a], m22 = Y[c] - Y[a], det = m11 * m22 - m12 * m21 || 1e-18;
    const i11 = m22 / det, i12 = -m12 / det, i21 = -m21 / det, i22 = m11 / det;
    // J = [B-A, C-A] M^-1 (3 x 2), and its facing's g [nB-nA, nC-nA] M^-1: six rows
    const j1: number[] = [], j2: number[] = [], r: number[] = [];
    for (let k = 0; k < 3; k++) { const e1 = Bp[k] - A[k], e2 = C[k] - A[k]; j1.push(e1 * i11 + e2 * i21); j2.push(e1 * i12 + e2 * i22); r.push(d[k]); }
    if (g > 0) for (let k = 0; k < 3; k++) { const e1 = g * (nB[k] - nA[k]), e2 = g * (nC[k] - nA[k]); j1.push(e1 * i11 + e2 * i21); j2.push(e1 * i12 + e2 * i22); r.push(g * dn[k]); }
    let g11 = 0, g12 = 0, g22 = 0, r1 = 0, r2 = 0;
    for (let k = 0; k < j1.length; k++) { g11 += j1[k] * j1[k]; g12 += j1[k] * j2[k]; g22 += j2[k] * j2[k]; r1 += j1[k] * r[k]; r2 += j2[k] * r[k]; }
    const gd = g11 * g22 - g12 * g12 || 1e-30;
    return [(g22 * r1 - g12 * r2) / gd, (g11 * r2 - g12 * r1) / gd];
  };
  // where a place on her (or near her) lies in the flat: on the nearest of her triangles inside the loop
  const flatOf = (q: V3): [number, number] => {
    let best = Infinity, fx = 0, fy = 0;
    for (let t = 0; t < NT; t++) {
      const a = LT[t * 3], b = LT[t * 3 + 1], c = LT[t * 3 + 2], A = p3(a), Bp = p3(b), C = p3(c);
      const e1 = [Bp[0] - A[0], Bp[1] - A[1], Bp[2] - A[2]], e2 = [C[0] - A[0], C[1] - A[1], C[2] - A[2]], d = [q[0] - A[0], q[1] - A[1], q[2] - A[2]];
      const a11 = e1[0] * e1[0] + e1[1] * e1[1] + e1[2] * e1[2], a12 = e1[0] * e2[0] + e1[1] * e2[1] + e1[2] * e2[2], a22 = e2[0] * e2[0] + e2[1] * e2[1] + e2[2] * e2[2];
      const r1 = d[0] * e1[0] + d[1] * e1[1] + d[2] * e1[2], r2 = d[0] * e2[0] + d[1] * e2[1] + d[2] * e2[2], det = a11 * a22 - a12 * a12 || 1e-18;
      let s = (a22 * r1 - a12 * r2) / det, u = (a11 * r2 - a12 * r1) / det; s = Math.max(0, s); u = Math.max(0, u); if (s + u > 1) { const k = s + u; s /= k; u /= k; }
      const dd = Math.hypot(A[0] + s * e1[0] + u * e2[0] - q[0], A[1] + s * e1[1] + u * e2[1] - q[1], A[2] + s * e1[2] + u * e2[2] - q[2]);
      if (dd < best) { best = dd; fx = (1 - s - u) * X[a] + s * X[b] + u * X[c]; fy = (1 - s - u) * Y[a] + s * Y[b] + u * Y[c]; }
    }
    return [fx, fy];
  };
  // ---- the columns: straight in the flat from each loop point to her concha's floor, sampled, carried onto her
  const [cx, cy] = flatOf(centre), starts = loop.map(flatOf);
  let backward = 0;
  { const a = starts.map(([x, y]) => Math.atan2(y - cy, x - cx)); for (let j = 0; j < M; j++) { let d = a[(j + 1) % M] - a[j]; while (d < -Math.PI) d += 2 * Math.PI; while (d > Math.PI) d -= 2 * Math.PI; if (d <= 0) backward++; } }
  const NS = E.samples, colP: V3[][] = [], colW: number[][] = [], colEnd: number[] = [];
  for (let j = 0; j < M; j++) {
    const [bx, by] = starts[j], pts: V3[] = [], w: number[] = [0]; let prevN: V3 | null = null;
    for (let i = 0; i <= NS; i++) {
      const f = i / NS, h = onHer(bx + f * (cx - bx), by + f * (cy - by));
      if (prevN) w.push(w[w.length - 1] + dist(h.p, pts[pts.length - 1]) + E.gamma * angleBetween(h.nrm, prevN));
      pts.push(h.p); prevN = h.nrm;
    }
    // the column ends `stop` (on her) short of the floor of her concha
    let iEnd = NS, back = 0; while (iEnd > 0 && back + dist(pts[iEnd], pts[iEnd - 1]) < E.stop) { back += dist(pts[iEnd], pts[iEnd - 1]); iEnd--; }
    colP.push(pts); colW.push(w); colEnd.push(iEnd);
  }
  // a column's flat place at a share of its weighted length
  const flatAt = (j: number, f: number): [number, number] => {
    const w = colW[j], iEnd = colEnd[j], want = f * w[iEnd]; let i = 1; while (i < iEnd && w[i] < want) i++;
    const g = Math.min(1, Math.max(0, (want - w[i - 1]) / ((w[i] - w[i - 1]) || 1))), t = (i - 1 + g) / NS, [bx, by] = starts[j];
    return [bx + t * (cx - bx), by + t * (cy - by)];
  };
  // ---- the rings, evened along themselves on her by `beta` (eased in over the outer rings)
  const evenRing = (xy: [number, number][], beta: number): [number, number][] => {
    if (beta <= 0) return xy;
    const m = xy.length, SUB = 8, s: number[] = [0], dense: [number, number][] = []; let prev: V3 | null = null, acc = 0;
    for (let i = 0; i < m; i++) for (let q = 0; q < SUB; q++) {
      const a = xy[i], b = xy[(i + 1) % m], f = q / SUB, d: [number, number] = [a[0] + f * (b[0] - a[0]), a[1] + f * (b[1] - a[1])], p = onHer(d[0], d[1]).p;
      if (prev) { acc += dist(prev, p); s.push(acc); } dense.push(d); prev = p;
    }
    const Lr = acc + dist(prev!, onHer(xy[0][0], xy[0][1]).p), own = Array.from({ length: m }, (_, i) => s[i * SUB]);
    const wrap = (d: number) => { while (d > Lr / 2) d -= Lr; while (d < -Lr / 2) d += Lr; return d; };
    let off = 0; for (let i = 0; i < m; i++) off += wrap(own[i] - (i * Lr) / m) / m;
    const at = (want: number): [number, number] => {
      const w = ((want % Lr) + Lr) % Lr; let k = 0; while (k + 1 < s.length && s[k + 1] < w) k++;
      const s1 = k + 1 < s.length ? s[k + 1] : Lr, f = (w - s[k]) / ((s1 - s[k]) || 1), a = dense[k], b = dense[(k + 1) % dense.length];
      return [a[0] + f * (b[0] - a[0]), a[1] + f * (b[1] - a[1])];
    };
    return xy.map((_, i) => at(own[i] + beta * wrap((i * Lr) / m + off - own[i])));
  };
  const KT = plan.outer + plan.half + plan.quarter + E.coreDepth;
  const ringXY = (pos: number, every: number) => { const xy: [number, number][] = []; for (let j = 0; j < M; j += every) xy.push(flatAt(j, pos / KT)); return evenRing(xy, E.beta * ease(pos / plan.outer)); };
  const ringFlat: [number, number][][] = [], bandFlat: [number, number][][] = [];
  const mids = (fine: [number, number][], coarse: [number, number][]) => {
    const out: [number, number][] = [], m = coarse.length;
    for (let q = 0; q < m / 2; q++) for (const o of [1, 2, 3]) {
      const fi = fine[(4 * q + o) % (2 * m)], cu = (4 * q + o) / 2, ca = coarse[Math.floor(cu) % m], cb = coarse[(Math.floor(cu) + 1) % m], g = cu - Math.floor(cu);
      out.push([(fi[0] + ca[0] + g * (cb[0] - ca[0])) / 2, (fi[1] + ca[1] + g * (cb[1] - ca[1])) / 2]);
    }
    return out;
  };
  let pos = 0, last: [number, number][] = starts;
  const ring = (every: number) => { pos++; const xy = ringXY(pos, every); ringFlat.push(xy); return xy; };
  for (let k = 0; k < plan.outer; k++) last = ring(1);
  { const fine = last; last = ring(2); bandFlat.push(mids(fine, last)); }
  for (let k = 1; k < plan.half; k++) last = ring(2);
  if (plan.quarter > 0) { const fine = last; last = ring(4); bandFlat.push(mids(fine, last)); }
  for (let k = 1; k < plan.quarter; k++) last = ring(4);
  // ---- the grid over her concha's floor: its edge the last ring (the template's walk), its inner points averaged in the flat
  const ca = plan.cols, ch = plan.rows;
  if (2 * (ca + ch) !== last.length) throw new Error(`layEar: a grid ${ca} by ${ch} on a ring of ${last.length}`);
  const GX: [number, number][][] = Array.from({ length: ch + 1 }, () => new Array(ca + 1).fill([cx, cy]));
  const walk: [number, number][] = [];
  for (let i = 0; i < ca; i++) walk.push([0, i]); for (let j = 0; j < ch; j++) walk.push([j, ca]); for (let i = ca; i > 0; i--) walk.push([ch, i]); for (let j = ch; j > 0; j--) walk.push([j, 0]);
  walk.forEach(([j, i], q) => { GX[j][i] = last[q]; });
  for (let round = 0; round < 2000; round++) for (let j = 1; j < ch; j++) for (let i = 1; i < ca; i++) {
    const ns = [GX[j - 1][i], GX[j + 1][i], GX[j][i - 1], GX[j][i + 1]];
    GX[j][i] = [(ns[0][0] + ns[1][0] + ns[2][0] + ns[3][0]) / 4, (ns[0][1] + ns[1][1] + ns[2][1] + ns[3][1]) / 4];
  }
  // ---- every point in the flat, numbered as `earGrid` numbers them; RELAXED along her skin (`relax`), moved in the flat
  const grid = earGrid(M, plan), F: [number, number][] = new Array(grid.count);
  starts.forEach((q, i) => { F[i] = q; });
  grid.rings.forEach((r, k) => r.forEach((v, i) => { F[v] = ringFlat[k][i]; }));
  grid.mids.forEach((r, k) => r.forEach((v, i) => { F[v] = bandFlat[k][i]; }));
  grid.core.forEach((r, j) => r.forEach((v, i) => { F[v] = GX[j + 1][i + 1]; }));
  const at3: V3[] = F.map((f, v) => (v < M ? loop[v] : onHer(f[0], f[1]).p));
  if (E.relax > 0) {
    const nb: number[][] = Array.from({ length: grid.count }, () => []);
    for (let q = 0; q < grid.quads.length; q += 4) for (let k = 0; k < 4; k++) {
      const a = grid.quads[q + k], b = grid.quads[q + ((k + 1) % 4)];
      if (!nb[a].includes(b)) nb[a].push(b); if (!nb[b].includes(a)) nb[b].push(a);
    }
    const nrm3: V3[] = F.map((f, v) => (v < M ? onHer(...flatOf(loop[v])).nrm : onHer(f[0], f[1]).nrm));
    // how much of a round each point takes, by its ring (a band's middle points, the ring between its two; the grid, the last)
    const share = new Float64Array(grid.count), [ra, rb] = E.relaxRings, byRing = (k: number) => (k <= ra ? 1 : k >= rb ? 0 : 1 - ease((k - ra) / (rb - ra)));
    grid.rings.forEach((r, k) => r.forEach((v) => { share[v] = byRing(k + 1); }));
    grid.mids.forEach((r, k) => { const kk = k === 0 ? plan.outer + 0.5 : plan.outer + plan.half + 0.5; r.forEach((v) => { share[v] = byRing(kk); }); });
    grid.core.forEach((r) => r.forEach((v) => { share[v] = byRing(grid.rings.length + 1); }));
    for (let round = 0; round < E.relax; round++) for (let v = M; v < grid.count; v++) {
      if (share[v] <= 0) continue;
      const h = onHer(F[v][0], F[v][1]), t: V3 = [0, 0, 0], tn: V3 = [0, 0, 0];
      for (const u of nb[v]) for (let k = 0; k < 3; k++) { t[k] += at3[u][k] / nb[v].length; tn[k] += nrm3[u][k] / nb[v].length; }
      const d: V3 = [t[0] - h.p[0], t[1] - h.p[1], t[2] - h.p[2]], dn = d[0] * h.nrm[0] + d[1] * h.nrm[1] + d[2] * h.nrm[2];
      const st = E.step * share[v];
      for (let k = 0; k < 3; k++) d[k] = st * (d[k] - dn * h.nrm[k]);
      const [mx, my] = flatMove(h.bt, d, [st * (tn[0] - h.nrm[0]), st * (tn[1] - h.nrm[1]), st * (tn[2] - h.nrm[2])], E.relaxTurn);
      F[v] = [Math.max(-1, Math.min(1, F[v][0] + mx)), Math.max(-1, Math.min(1, F[v][1] + my))];
      const h2 = onHer(F[v][0], F[v][1]); at3[v] = h2.p; nrm3[v] = h2.nrm;
    }
  }
  const rings = grid.rings.map((r) => r.map((v) => at3[v])), bands = grid.mids.map((r) => r.map((v) => at3[v])), core = grid.core.map((r) => r.map((v) => at3[v]));
  return { rings, bands, core, backward, triangles: NT, turned, handles };
}

/**
 * An ear's points and quads, numbered on their own: its loop 0..M-1 (held), its rings, its bands' middle points, the grid over
 * its concha's floor (its inner points, row by row) -- the template's ear block (`template.ts`) point for point and quad for quad.
 */
export function earGrid(M: number, plan: EarPlan): { count: number; rings: number[][]; mids: number[][]; core: number[][]; quads: number[] } {
  let n = M; const take = (m: number) => Array.from({ length: m }, () => n++);
  const loop = Array.from({ length: M }, (_, i) => i), rings: number[][] = [], mids: number[][] = [], quads: number[] = [];
  const counts = [...new Array(plan.outer).fill(M), ...new Array(plan.half).fill(M / 2), ...new Array(plan.quarter).fill(M / 4)];
  for (const m of counts) rings.push(take(m));
  mids.push(take((3 * M) / 4)); if (plan.quarter > 0) mids.push(take((3 * M) / 8));
  const core = Array.from({ length: plan.rows - 1 }, () => take(plan.cols - 1));
  const band = (o: number[], i: number[]) => { for (let j = 0; j < o.length; j++) quads.push(o[j], o[(j + 1) % o.length], i[(j + 1) % i.length], i[j]); };
  const halve = (fine: number[], coarse: number[], mid: number[]) => {
    const m = coarse.length;
    for (let q = 0; q < m / 2; q++) {
      const C0 = coarse[2 * q], C1 = coarse[2 * q + 1], C2 = coarse[(2 * q + 2) % m], f = (k: number) => fine[(4 * q + k) % (2 * m)], A = mid[3 * q], B = mid[3 * q + 1], D = mid[3 * q + 2];
      quads.push(f(0), f(1), A, C0, f(1), f(2), B, A, f(2), f(3), D, B, f(3), f(4), C2, D, A, B, C1, C0, B, D, C2, C1);
    }
  };
  let outer = loop, k = 0;
  for (let j = 0; j < plan.outer; j++) { band(outer, rings[k]); outer = rings[k++]; }
  halve(outer, rings[k], mids[0]); outer = rings[k++];
  for (let j = 1; j < plan.half; j++) { band(outer, rings[k]); outer = rings[k++]; }
  if (plan.quarter > 0) { halve(outer, rings[k], mids[1]); outer = rings[k++]; }
  for (let j = 1; j < plan.quarter; j++) { band(outer, rings[k]); outer = rings[k++]; }
  const ca = plan.cols, ch = plan.rows, G: number[][] = Array.from({ length: ch + 1 }, (_, j) => Array.from({ length: ca + 1 }, (_, i) => (j > 0 && j < ch && i > 0 && i < ca ? core[j - 1][i - 1] : -1)));
  const walk: [number, number][] = [];
  for (let i = 0; i < ca; i++) walk.push([0, i]); for (let j = 0; j < ch; j++) walk.push([j, ca]); for (let i = ca; i > 0; i--) walk.push([ch, i]); for (let j = ch; j > 0; j--) walk.push([j, 0]);
  walk.forEach(([j, i], q) => { G[j][i] = outer[q]; });
  for (let j = 0; j < ch; j++) for (let i = 0; i < ca; i++) quads.push(G[j][i], G[j][i + 1], G[j + 1][i + 1], G[j + 1][i]);
  return { count: n, rings, mids, core, quads };
}

/** Keep, of a patch of triangles, the piece with the most of them (pieces joined by edges). */
export function largestPiece(T: number[]): void {
  const byEdge = new Map<string, number[]>(), ek = (a: number, b: number) => (a < b ? `${a},${b}` : `${b},${a}`), nt = T.length / 3;
  for (let t = 0; t < nt; t++) for (let k = 0; k < 3; k++) { const key = ek(T[t * 3 + k], T[t * 3 + ((k + 1) % 3)]); (byEdge.get(key) ?? byEdge.set(key, []).get(key)!).push(t); }
  const piece = new Int32Array(nt).fill(-1), sizes: number[] = [];
  for (let t0 = 0; t0 < nt; t0++) {
    if (piece[t0] >= 0) continue; const id = sizes.length, q = [t0]; piece[t0] = id; let size = 0;
    while (q.length) { const t = q.pop()!; size++; for (let k = 0; k < 3; k++) for (const u of byEdge.get(ek(T[t * 3 + k], T[t * 3 + ((k + 1) % 3)]))!) if (piece[u] < 0) { piece[u] = id; q.push(u); } }
    sizes.push(size);
  }
  if (sizes.length < 2) return;
  const big = sizes.indexOf(Math.max(...sizes)), kept: number[] = [];
  for (let t = 0; t < nt; t++) if (piece[t] === big) kept.push(T[t * 3], T[t * 3 + 1], T[t * 3 + 2]);
  T.length = 0; T.push(...kept);
}

/**
 * The shortest loop of points round a handle in a patch of triangles (welded, with an edge), or null where there is none
 * (Erickson & Har-Peled 2004, on its edges). A tree of its points and a tree of its triangles (the patch's outside one more
 * triangle) leave 2g + b - 1 edges in neither; the loop through each such edge's two triangles across the second tree is a
 * line a loop must cross an odd number of times to go round a handle. From each point, a tree of shortest ways along its
 * edges; each edge outside it closes a loop, and of those that cross one of the lines an odd number of times the shortest is
 * kept. (Of the loops the first two trees close, the shortest round her right ear's handle ran 36.6 mm round her helix's roll,
 * and cut there her helix tore: MEASURED 2026-12-21.)
 */
export function shortestHandle(T: readonly number[], P: ArrayLike<number>): number[] | null {
  const ek = (a: number, b: number) => (a < b ? `${a},${b}` : `${b},${a}`);
  const faces = new Map<string, number[]>(), adj = new Map<number, number[]>();
  for (let t = 0; t < T.length / 3; t++) for (let k = 0; k < 3; k++) {
    const a = T[t * 3 + k], b = T[t * 3 + ((k + 1) % 3)], key = ek(a, b);
    if (!faces.has(key)) { faces.set(key, []); (adj.get(a) ?? adj.set(a, []).get(a)!).push(b); (adj.get(b) ?? adj.set(b, []).get(b)!).push(a); }
    faces.get(key)!.push(t);
  }
  const verts = [...adj.keys()]; if (!verts.length) return null;
  const outside = [...faces.entries()].filter(([, f]) => f.length === 1).map(([k]) => k);
  // its genus, by its Euler characteristic and its edges' loops (a loop round a hole is no handle: none, none is looked for)
  const onEdge = new Map<number, number[]>(); for (const k of outside) { const [a, b] = k.split(',').map(Number); (onEdge.get(a) ?? onEdge.set(a, []).get(a)!).push(b); (onEdge.get(b) ?? onEdge.set(b, []).get(b)!).push(a); }
  let loops = 0; const seenB = new Set<number>(); for (const v of onEdge.keys()) { if (seenB.has(v)) continue; loops++; const st = [v]; seenB.add(v); while (st.length) { const u = st.pop()!; for (const w of onEdge.get(u)!) if (!seenB.has(w)) { seenB.add(w); st.push(w); } } }
  if (2 - (verts.length - faces.size + T.length / 3) - loops <= 0) return null;
  // trees of points and of triangles; the edges in neither
  const tree = new Set<string>(), seenV = new Set<number>([verts[0]]), q = [verts[0]];
  while (q.length) { const v = q.shift()!; for (const u of adj.get(v)!) if (!seenV.has(u)) { seenV.add(u); tree.add(ek(u, v)); q.push(u); } }
  const OUT = -1, parentF = new Map<number, [number, string]>([[OUT, [OUT, '']]]), qf = [OUT];
  const edgesOf = (f: number) => (f === OUT ? outside : [0, 1, 2].map((k) => ek(T[f * 3 + k], T[f * 3 + ((k + 1) % 3)])));
  while (qf.length) { const f = qf.shift()!; for (const e of edgesOf(f)) { if (tree.has(e)) continue; const fs = faces.get(e)!, other = fs.length === 1 ? [OUT, fs[0]] : fs; for (const g of other) if (g !== f && !parentF.has(g)) { parentF.set(g, [f, e]); qf.push(g); } } }
  const cotree = new Set([...parentF.values()].map(([, e]) => e).filter(Boolean));
  const left = [...faces.keys()].filter((e) => !tree.has(e) && !cotree.has(e));
  if (!left.length) return null;
  // each line: the edge in neither and the second tree's way between its two triangles; an edge's bits, the lines it is on
  const bits = new Map<string, number>(), upF = (f: number) => { const out: string[] = []; let g = f; while (g !== OUT) { const [p, e] = parentF.get(g)!; out.push(e); g = p; } return out; };
  left.forEach((e, i) => {
    if (i > 30) return;
    const fs = faces.get(e)!, f1 = fs[0], f2 = fs.length > 1 ? fs[1] : OUT, a = upF(f1), b = upF(f2), on = new Map<string, number>();
    for (const x of [...a, ...b, e]) on.set(x, (on.get(x) ?? 0) ^ 1);
    for (const [x, odd] of on) if (odd) bits.set(x, (bits.get(x) ?? 0) ^ (1 << i));
  });
  // from each point, shortest ways along the edges (Dijkstra, a binary heap); each edge outside that tree closes a loop
  const idx = new Map<number, number>(); verts.forEach((v, i) => idx.set(v, i));
  const n = verts.length, len = (a: number, b: number) => Math.hypot(P[a * 3] - P[b * 3], P[a * 3 + 1] - P[b * 3 + 1], P[a * 3 + 2] - P[b * 3 + 2]);
  const keys = [...faces.keys()], E = keys.length, ea = new Int32Array(E), eb = new Int32Array(E), el = new Float64Array(E), ebits = new Int32Array(E);
  const nbStart = new Int32Array(n + 1), nbList: number[] = [], nbEdge: number[] = [], perV: [number, number][][] = Array.from({ length: n }, () => []);
  keys.forEach((k, e) => { const [a, b] = k.split(',').map(Number); ea[e] = idx.get(a)!; eb[e] = idx.get(b)!; el[e] = len(a, b); ebits[e] = bits.get(k) ?? 0; perV[ea[e]].push([eb[e], e]); perV[eb[e]].push([ea[e], e]); });
  for (let i = 0; i < n; i++) { nbStart[i] = nbList.length; for (const [j, e] of perV[i]) { nbList.push(j); nbEdge.push(e); } } nbStart[n] = nbList.length;
  const dist = new Float64Array(n), par = new Int32Array(n), cls = new Int32Array(n);
  const dijkstra = (s: number, stopAt: number) => {
    dist.fill(Infinity); par.fill(-1); cls.fill(0); dist[s] = 0;
    const hd: number[] = [0], hi: number[] = [s];
    const swap = (x: number, y: number) => { [hd[x], hd[y]] = [hd[y], hd[x]]; [hi[x], hi[y]] = [hi[y], hi[x]]; };
    while (hd.length) {
      const d = hd[0], i = hi[0], ld = hd.pop()!, li = hi.pop()!;
      if (hd.length) { hd[0] = ld; hi[0] = li; let k = 0; for (;;) { const l = 2 * k + 1, r = l + 1; let m = k; if (l < hd.length && hd[l] < hd[m]) m = l; if (r < hd.length && hd[r] < hd[m]) m = r; if (m === k) break; swap(m, k); k = m; } }
      if (d > dist[i]) continue; if (2 * d > stopAt) break;
      for (let k = nbStart[i]; k < nbStart[i + 1]; k++) {
        const j = nbList[k], e = nbEdge[k], nd = d + el[e];
        if (nd < dist[j]) { dist[j] = nd; par[j] = i; cls[j] = cls[i] ^ ebits[e]; hd.push(nd); hi.push(j); let c = hd.length - 1; while (c > 0) { const p = (c - 1) >> 1; if (hd[p] <= hd[c]) break; swap(p, c); c = p; } }
      }
    }
  };
  let best = Infinity, bestFrom = -1, bestEdge = -1;
  for (let s = 0; s < n; s++) {
    dijkstra(s, best);
    for (let e = 0; e < E; e++) {
      const i = ea[e], j = eb[e];
      if (dist[i] === Infinity || dist[j] === Infinity || par[i] === j || par[j] === i) continue;
      if ((cls[i] ^ cls[j] ^ ebits[e]) === 0) continue;
      const L = dist[i] + dist[j] + el[e];
      if (L < best) { best = L; bestFrom = s; bestEdge = e; }
    }
  }
  if (bestFrom < 0) return null;
  dijkstra(bestFrom, Infinity);
  const way = (i: number) => { const out = [i]; while (par[out[out.length - 1]] >= 0) out.push(par[out[out.length - 1]]); return out; };
  const wa = way(ea[bestEdge]).reverse(), wb = way(eb[bestEdge]);
  while (wa.length > 1 && wb.length > 1 && wa[1] === wb[wb.length - 2]) { wa.shift(); wb.pop(); }
  return [...wa, ...wb.slice(0, -1)].map((i) => verts[i]);
}
