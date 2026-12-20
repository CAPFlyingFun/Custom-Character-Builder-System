/**
 * OUR OWN SKIN: THE TRUNK'S TEMPLATE (Joshua, 2026-12-20: "what about cloning the Meshy's skin and redoing it over and
 * basically rebuild it over the approved body mesh"; "Yeah, sounds good"). Her body is to be skinned again by us, part
 * by part, over her approved shape: our own points in rings and grids, our own weights from her skeleton, every point
 * labelled with what of her it is. This is the TOPOLOGY of the first part, her trunk -- which point is next to which --
 * before anything is laid on her (`fit.ts` lays it).
 *
 * THE TRUNK is a tube of `rows` rings round her, `columns` points a ring: ring 0 at her hips (the line where her legs
 * leave her trunk: over her hips' sides, down each groin's crease, under her seat along its fold), ring `rows - 1` round
 * the base of her neck. Column 0 is her front's middle, column `columns / 4` her LEFT side, `columns / 2` her back's middle,
 * `3 columns / 4` her right side (each ring runs from her front toward her left).
 *  - TWO ARM HOLES, one each side: the quads of rings `armRows[0]..armRows[1]` and of the `armColumns` columns about her
 *    side left out. Each hole's edge is a loop of `2 (armRows span + armColumns)` points: under her arm (its bottom),
 *    the back of her armpit, over her shoulder (its top), the front of her armpit -- her ARMSCYE (`fit.ts`).
 *  - THE CROTCH (a gusset): ring 0's `bridgeWidth` edges about her front's middle and the same about her back's middle
 *    joined under her by `bridgeRows` rows -- so ring 0 and the gusset leave TWO LOOPS, one round the top of each thigh
 *    (her legs' openings): ring 0 from her groin round her hip to under her seat, and the gusset's side back to her groin.
 *    Her seat is her trunk's (ring 0 runs along the fold under it), as a pelvis carries it, not her thighs'.
 *  - STUBS: from each arm hole a tube of `armRings` rings down her arm, from each leg loop `legRings` rings down her
 *    thigh (the test piece's joints, her shoulders and hips, have both sides of them).
 * Quads are counter-clockwise from outside where the template is laid as written; `fit.ts` turns a part over if it is
 * laid the other way. Pure.
 */

/** What of her a point is. */
export const OWN_PART = Object.freeze({ trunk: 1, armL: 2, armR: 3, legL: 4, legR: 5, crotch: 6 } as const);
export type OwnPart = (typeof OWN_PART)[keyof typeof OWN_PART];
export const OWN_PART_NAMES: Readonly<Record<number, string>> = Object.freeze({ 1: 'trunk', 2: 'armL', 3: 'armR', 4: 'legL', 5: 'legR', 6: 'crotch' });

export interface TrunkPlan {
  /** points round her trunk a ring (a multiple of 4: her front, left, back and right each on a column) */
  readonly columns: number;
  /** rings from her hips to the base of her neck */
  readonly rows: number;
  /** the arm holes' bottom and top rings */
  readonly armRows: readonly [number, number];
  /** columns of an arm hole, centred on her side (even) */
  readonly armColumns: number;
  /** ring 0's edges about her front's and her back's middle that the gusset joins (even) */
  readonly bridgeWidth: number;
  /** the gusset's rows from front to back */
  readonly bridgeRows: number;
  /** each arm stub's rings past its hole, each thigh stub's past its loop */
  readonly armRings: number;
  readonly legRings: number;
}

/**
 * GAME TUNING (the test piece, 2026-12-20): 56 columns -- 1.3 cm a column round her waist, 1.9 round her hips, about 2.5
 * over a 200% bump; 38 rings, 1.6 to 2.2 cm apart; arm holes of 6 + 6 (24 points round her armscye, some 40 cm); a
 * gusset 6 wide and 8 long; stubs to above her elbow and to mid-thigh.
 */
export const TRUNK_PLAN: TrunkPlan = Object.freeze({
  columns: 56, rows: 38, armRows: Object.freeze([25, 31] as const), armColumns: 6, bridgeWidth: 6, bridgeRows: 8, armRings: 9, legRings: 12,
});

export interface OwnLoops {
  /** ring `rows - 1`, columns 0.. */
  readonly neck: Uint32Array;
  /** each arm hole's edge, from under her arm at its front corner, under her arm to its back, up the back of her armpit,
   *  over her shoulder to the front, down the front of her armpit */
  readonly armL: Uint32Array; readonly armR: Uint32Array;
  /** each leg's loop, from her groin (ring 0 at the gusset's front corner) round her hip to under her seat, then along
   *  the gusset's side back to her groin */
  readonly legL: Uint32Array; readonly legR: Uint32Array;
  /** each stub's last ring, in its loop's order */
  readonly armEndL: Uint32Array; readonly armEndR: Uint32Array; readonly legEndL: Uint32Array; readonly legEndR: Uint32Array;
  /** ring 0's front band and back band (the gusset's two ends), each from her right to her left */
  readonly front: Uint32Array; readonly back: Uint32Array;
}

export interface OwnTemplate {
  readonly plan: TrunkPlan;
  readonly count: number;
  /** each point: `OWN_PART` */
  readonly part: Uint8Array;
  /** each point: its ring (trunk: 0 at her hips; a stub: 0 its hole's or loop's own points, 1.. down the limb; the gusset: its row) */
  readonly ring: Int16Array;
  /** each point: its column (trunk: round her from her front toward her left; a stub: round its loop; the gusset: across, from her right) */
  readonly col: Int16Array;
  /** four points a quad */
  readonly quads: Uint32Array;
  /** each quad: its part */
  readonly quadPart: Uint8Array;
  readonly loops: OwnLoops;
}

const mod = (a: number, n: number) => ((a % n) + n) % n;

/** The trunk's template from its plan. */
export function trunkTemplate(plan: TrunkPlan = TRUNK_PLAN): OwnTemplate {
  const N = plan.columns, R = plan.rows, [ra0, ra1] = plan.armRows, dc = plan.armColumns, W = plan.bridgeWidth, M = plan.bridgeRows;
  if (N % 4 || dc % 2 || W % 2 || ra1 <= ra0 || ra1 >= R - 1) throw new Error('trunkTemplate: a plan that does not close');
  const part: number[] = [], ring: number[] = [], col: number[] = [], quads: number[] = [], quadPart: number[] = [];
  const add = (p: number, r: number, c: number) => { part.push(p); ring.push(r); col.push(c); return part.length - 1; };
  const quad = (a: number, b: number, c: number, d: number, p: number) => { quads.push(a, b, c, d); quadPart.push(p); };

  // ---- the trunk's grid, its arm holes' insides left out
  const left = N / 4, right = (3 * N) / 4;
  const holeCols = (side: number) => [side - dc / 2, side + dc / 2] as const;
  const inHole = (r: number, c: number) => {
    if (r <= ra0 || r >= ra1) return false;
    for (const side of [left, right]) { const [a, b] = holeCols(side); if (c > a && c < b) return true; }
    return false;
  };
  const T: number[][] = [];
  for (let r = 0; r < R; r++) { T.push([]); for (let c = 0; c < N; c++) T[r].push(inHole(r, c) ? -1 : add(OWN_PART.trunk, r, c)); }
  const quadInHole = (r: number, c: number) => {
    if (r < ra0 || r >= ra1) return false;
    for (const side of [left, right]) { const [a, b] = holeCols(side); if (c >= a && c < b) return true; }
    return false;
  };
  for (let r = 0; r < R - 1; r++) for (let c = 0; c < N; c++) {
    if (quadInHole(r, c)) continue;
    quad(T[r][c], T[r][mod(c + 1, N)], T[r + 1][mod(c + 1, N)], T[r + 1][c], OWN_PART.trunk);
  }

  // ---- each arm hole's loop: under her arm (front to back), up the back of her armpit, over her shoulder (back to front),
  // down the front of her armpit. On her left the front of the hole is its lower column; on her right (the mirror) its upper.
  const holeLoop = (side: number): number[] => {
    const [a, b] = holeCols(side), mirrored = side === right;
    const fwd = mirrored ? b : a, aft = mirrored ? a : b, step = mirrored ? -1 : 1, out: number[] = [];
    for (let k = 0; k < dc; k++) out.push(T[ra0][fwd + step * k]);
    for (let k = 0; k < ra1 - ra0; k++) out.push(T[ra0 + k][aft]);
    for (let k = 0; k < dc; k++) out.push(T[ra1][aft - step * k]);
    for (let k = 0; k < ra1 - ra0; k++) out.push(T[ra1 - k][fwd]);
    return out;
  };
  const armL = holeLoop(left), armR = holeLoop(right);

  // ---- the gusset: ring 0's front band (columns -W/2..W/2, from her right to her left) joined under her to its back band
  // (columns N/2 + W/2 .. N/2 - W/2: her right to her left, behind her)
  const front: number[] = [], back: number[] = [];
  for (let i = 0; i <= W; i++) { front.push(T[0][mod(i - W / 2, N)]); back.push(T[0][mod(N / 2 + W / 2 - i, N)]); }
  const B: number[][] = [front];
  for (let m = 1; m < M; m++) { const row: number[] = []; for (let i = 0; i <= W; i++) row.push(add(OWN_PART.crotch, m, i)); B.push(row); }
  B.push(back);
  for (let m = 0; m < M; m++) for (let i = 0; i < W; i++) quad(B[m][i + 1], B[m][i], B[m + 1][i], B[m + 1][i + 1], OWN_PART.crotch);

  // ---- each leg's loop: ring 0 from the front band's end round her hip to the back band's end, then the gusset's side
  // from behind her forward to her groin
  const legLoop = (isLeft: boolean): number[] => {
    const out: number[] = [];
    const span = N / 2 - W;
    for (let k = 0; k < span; k++) out.push(T[0][isLeft ? W / 2 + k : mod(-W / 2 - k, N)]);
    const side = isLeft ? W : 0;
    for (let m = M; m > 0; m--) out.push(B[m][side]);
    return out;
  };
  const legL = legLoop(true), legR = legLoop(false);

  // ---- stubs: a tube of rings off a loop
  const stub = (loop: number[], rings: number, p: OwnPart): number[] => {
    const K = loop.length;
    let prev = loop;
    for (let j = 1; j <= rings; j++) {
      const now: number[] = [];
      for (let k = 0; k < K; k++) now.push(add(p, j, k));
      for (let k = 0; k < K; k++) quad(prev[k], prev[(k + 1) % K], now[(k + 1) % K], now[k], p);
      prev = now;
    }
    return prev;
  };
  const armEndL = stub(armL, plan.armRings, OWN_PART.armL), armEndR = stub(armR, plan.armRings, OWN_PART.armR);
  const legEndL = stub(legL, plan.legRings, OWN_PART.legL), legEndR = stub(legR, plan.legRings, OWN_PART.legR);
  // (a loop's own points are the trunk's or the gusset's; the stubs' labels start at ring 1)

  const u32 = (a: number[]) => Uint32Array.from(a);
  return {
    plan, count: part.length, part: Uint8Array.from(part), ring: Int16Array.from(ring), col: Int16Array.from(col),
    quads: u32(quads), quadPart: Uint8Array.from(quadPart),
    loops: {
      neck: u32(T[R - 1]), armL: u32(armL), armR: u32(armR), legL: u32(legL), legR: u32(legR),
      armEndL: u32(armEndL), armEndR: u32(armEndR), legEndL: u32(legEndL), legEndR: u32(legEndR), front: u32(front), back: u32(back),
    },
  };
}

/** Each point's neighbours along the template's edges (its quads' sides), as offsets into one list. */
export function templateNeighbours(t: OwnTemplate): { start: Uint32Array; list: Uint32Array } {
  const sets: Set<number>[] = Array.from({ length: t.count }, () => new Set());
  for (let q = 0; q < t.quads.length; q += 4) for (let k = 0; k < 4; k++) {
    const a = t.quads[q + k], b = t.quads[q + ((k + 1) % 4)];
    sets[a].add(b); sets[b].add(a);
  }
  const start = new Uint32Array(t.count + 1);
  for (let v = 0; v < t.count; v++) start[v + 1] = start[v] + sets[v].size;
  const list = new Uint32Array(start[t.count]);
  for (let v = 0; v < t.count; v++) { let k = start[v]; for (const n of sets[v]) list[k++] = n; }
  return { start, list };
}

/** Triangles of the template's quads, each quad by its shorter diagonal where places are given, else (a, b, c), (a, c, d). */
export function templateTriangles(t: OwnTemplate, pos?: ArrayLike<number>): Uint32Array {
  const out = new Uint32Array((t.quads.length / 4) * 6);
  const d2 = (a: number, b: number) => (pos ? (pos[a * 3] - pos[b * 3]) ** 2 + (pos[a * 3 + 1] - pos[b * 3 + 1]) ** 2 + (pos[a * 3 + 2] - pos[b * 3 + 2]) ** 2 : 0);
  for (let q = 0, o = 0; q < t.quads.length; q += 4, o += 6) {
    const [a, b, c, d] = [t.quads[q], t.quads[q + 1], t.quads[q + 2], t.quads[q + 3]];
    if (pos && d2(b, d) < d2(a, c)) out.set([a, b, d, b, c, d], o);
    else out.set([a, b, c, a, c, d], o);
  }
  return out;
}

/** Each stub's columns from its loop out to its end: the loop's point, then the stub's ring 1, 2.. in that column. */
export function stubChains(t: OwnTemplate): number[][] {
  const out: number[][] = [];
  for (const [part, loop] of [[OWN_PART.armL, t.loops.armL], [OWN_PART.armR, t.loops.armR], [OWN_PART.legL, t.loops.legL], [OWN_PART.legR, t.loops.legR]] as const) {
    const cols: number[][] = Array.from({ length: loop.length }, (_, k) => [loop[k]]);
    const pts: number[] = [];
    for (let v = 0; v < t.count; v++) if (t.part[v] === part) pts.push(v);
    pts.sort((a, b) => t.ring[a] - t.ring[b]);
    for (const v of pts) cols[t.col[v]].push(v);
    out.push(...cols);
  }
  return out;
}
