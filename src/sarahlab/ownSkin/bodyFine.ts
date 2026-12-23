/**
 * OUR OWN SKIN CUT AS FINE AS HER APPROVED SKIN OVER HER BODY (Joshua, 2026-12-22: "raise the head and anything lower than the
 * original at the same or a touch higher as needed... so the end goal is this model skin will replace the original"). MEASURED
 * 2026-12-22, points a square centimetre of her skin, ours (the lay of 2026-12-22, head on, no hands or feet) against her body
 * file's at her 0%: her trunk 0.38 to 0.42 against 4.1 to 4.4, her upper arms 0.54 against 4.5, her forearms 0.84 against 5.6,
 * her thighs 0.38 against 2.6, her shins 0.62 against 2.9, her neck 3.4 against 9.9 -- her body ten times as fine as ours; her
 * head, her face's parts, her breasts and her opening near hers already.
 *
 * So after everything is laid (her patches, her creases' islands, her opening), each coarse quad of her trunk, her limbs, the
 * gusset and her neck is cut into a grid of its own, `around` x `along` (`BODY_FINE`), and its fine points laid on her between
 * its corners. Every point laid before is kept where it is, with its index: the fine points come after all of them, so what
 * was read by index (her lips, her navel, her islands, her opening) reads as before. Each EDGE is cut as finely as the least of
 * the quads on it ask (a quad not cut asks 1): a cut quad whose two opposite sides come out the same is a plain grid; whose one
 * side is a third of its opposite, takes that side in threes by a band (`template.ts` `refineQuads`' way: each coarse edge's two
 * ends and two points half a row in, four quads); any other is left uncut and the counts worked out again, until none is.
 * Every face stays a quad. Pure.
 *
 * HER HEAD, HER EARS AND HER NOSE ARE CUT IN TWOS (2026-12-22: MEASURED, her face 4.8 points a square centimetre to her 7.0, the
 * back of her head 4.6 to 5.5, her ears 21 to 33, her nose 40 to 49). A quad cut in ones and twos fits with an even number of
 * sides in two (the sides of a quad add up to an even number of edges): none, two opposite (a strip), all four (a grid), or TWO
 * MEETING AT A CORNER, three quads -- from the end of one to its middle, the quad's middle and the far corner; round the corner
 * between the two middles; and from the quad's middle by the other's middle to the far corner. Beside a part not cut (her eyes',
 * her nose's, her lips', her ears') a quad of her head's columns has one side in two: it is paired with the nearest such quad
 * across quads cut in twos and each side on the way taken from one to two or two to one (`refineBody`'s `parity`), so each comes
 * out a corner of three.
 *
 * HER TRUNK 4 ALONG HER, HER GUSSET 9 FRONT TO BACK, HER OPENING'S OUTER RINGS 3 x 3 (Joshua, 2026-12-23: "The skin around the opening
 * and the last 15% of the trunk first"; MEASURED 2026-12-22, points a square centimetre, ours / hers: her trunk's front 3.5 / 4.2,
 * its back 3.8 / 4.3 -- its fine edges 4.6 mm round her and 5.3 along her; round her opening 2.0 / 18.7, the gusset's rows 2.5 to
 * 3.5 cm front to back cut in three, 7 to 12 mm, and her opening's rings of 20 and 40 points 6 to 12 mm at its two ends, where
 * hers is 2 to 6 mm). A quad that does not fit (her trunk's 4 beside a patch, which is not cut, or beside an armhole, whose arm
 * takes 3 there) lowers that pair of its WHOLE STRIP: a quad's two opposite sides lie on one strip of quads, her trunk's ring-row
 * round her, to the next part not its own, so every quad on it stays a grid, or a band where it meets a patch (`lowerStrip`). A
 * row that meets a breast, her navel or an armhole is 3 x 3 all round her, the rest 3 x 4. (Tried first and taken out: a quad
 * one more on a side of each pair than on its opposite, its corner cell cut in three, and such quads paired as her head's are:
 * where a breast's patch meets her right armhole a quad was asked to band from one to three on one pair and step from four to
 * three on the other, and a pairing put a side at five -- 291 quads left uncut.) Her gusset meets her legs, which take 3, on its
 * sides: a band from three to nine there. Its back row, where it meets her trunk at the foot of her cleft, stays 3 x 3: its quads
 * by her legs' seams are folded at a corner (a dart) and cut in nine their points crowded into it -- two 0.1 mm apart, which
 * squatting drew out 33 times (MEASURED 2026-12-23). Her opening's quads are cut out to its third ring (its loop is the gusset's), and band
 * to its inner rings, which are as fine as hers; their fine points stay where their quads put them (`BODY_FINE_LAY.span`).
 */

import type { OwnTemplate } from './template';
import { OWN_PART } from './template';
import { OWN_OPENING_PART } from './patches';

/** How a part's quads are cut, round it and along it. */
export type Cut = readonly [around: number, along: number];
export interface BodyFine {
  readonly trunk: Cut;
  readonly arm: Cut;
  /** a leg's quads to ring `kneeRing`, and past it */
  readonly legUpper: Cut;
  readonly legLower: Cut;
  readonly kneeRing: number;
  readonly crotch: Cut;
  /** the gusset's back row, where it meets her trunk at the foot of her cleft (its own strip of quads round her) */
  readonly crotchBack?: Cut;
  readonly neck: Cut;
  /** her head's columns (not its cap), her ears' cups and her nose's grid: each side cut in 1 or 2, so a quad of them may take a
   *  side in two where its opposite is one (`refineBody`'s corner of three quads) */
  readonly head?: Cut;
  readonly ear?: Cut;
  readonly nose?: Cut;
  /** her opening's quads from its loop in to its ring `openingRings` (cut the same both ways, so whichever way a quad of its
   *  doubling bands lies): its inner rings are already as fine as hers */
  readonly opening?: Cut;
  readonly openingRings?: number;
}

/**
 * GAME TUNING, to her density (MEASURED above): her trunk 3 x 3 (9 times ours, hers 10.5); her arms 3 x 3 (hers 8.3 her upper
 * arm, 6.6 her forearm); her thighs 3 x 3 (hers 6.8) and below her knee 3 round and 2 along (hers 4.7): ring 25 of 46 is 4
 * cm under her knee joint (MEASURED, ring 21 at it, 15 mm a ring); the gusset as her trunk; her neck along it 3 (hers 2.9), round
 * it as it was -- its columns meet her trunk's top ring in threes (a band), and over its band 112 her head's. Her head's columns
 * (not its cap) along them 2, its rings 5.4 mm apart over her face and 3.8 round it (MEASURED); her ears' cups and her nose's grid
 * along them 2 (from one ring to the next): each about twice as many points, a touch over hers. Her trunk 4 along her (12 times
 * ours, hers 10.5; its edges along her the longer, MEASURED above), 3 on a row that meets a patch or an armhole; her gusset 3
 * across and 9 front to back (its rows 2.5 to 3.5 cm, to some 3 mm) but its back row 3 x 3; her opening's three outer rings 3 x 3.
 */
export const BODY_FINE: BodyFine = Object.freeze({
  trunk: [3, 4] as Cut, arm: [3, 3] as Cut, legUpper: [3, 3] as Cut, legLower: [3, 2] as Cut, kneeRing: 25, crotch: [3, 9] as Cut, crotchBack: [3, 3] as Cut, neck: [1, 3] as Cut,
  head: [1, 2] as Cut, ear: [1, 2] as Cut, nose: [1, 2] as Cut, opening: [3, 3] as Cut, openingRings: 3,
});

/** What `refineBody` gives: the template with its fine points after its own and its quads cut, and where each fine point lies. */
export interface BodyFineResult<T extends OwnTemplate> {
  readonly template: T;
  /** points before it (every point laid before) */
  readonly coarseCount: number;
  /** each fine point (index - coarseCount): its coarse quad's corners and its place in it (u from a to b, v from a to d) */
  readonly a: Int32Array; readonly b: Int32Array; readonly c: Int32Array; readonly d: Int32Array;
  readonly u: Float32Array; readonly v: Float32Array;
  /** quads left uncut that were asked to be (a side neither the same as its opposite nor a third of it) */
  readonly leftUncut: number;
}

const ownCut = (plan: BodyFine, part: number, rings: number[], parts: number[], headRings = Infinity, backRow = Infinity): Cut | null => {
  if (part === OWN_PART.trunk) return plan.trunk;
  if (part === OWN_PART.armL || part === OWN_PART.armR) return plan.arm;
  if (part === OWN_PART.legL || part === OWN_PART.legR) {
    let r = Infinity; rings.forEach((x, k) => { if (parts[k] === part) r = Math.min(r, x); });
    return Number.isFinite(r) && r >= plan.kneeRing ? plan.legLower : plan.legUpper;
  }
  // (its back row: its quads with corners on her trunk and on its last row)
  if (part === OWN_PART.crotch) return plan.crotchBack && parts.includes(OWN_PART.trunk) && rings.some((x, k) => parts[k] === part && x >= backRow) ? plan.crotchBack : plan.crotch;
  if (part === OWN_PART.neck) return plan.neck;
  // her head's columns, not its cap (whose points are its rings past the head's last)
  if (part === OWN_PART.head) return rings.some((x, k) => parts[k] === part && x > headRings) ? null : plan.head ?? null;
  if (part === OWN_PART.earL || part === OWN_PART.earR) return plan.ear ?? null;
  if (part === OWN_PART.nose) return plan.nose ?? null;
  // her opening's outer rings (its own points' rings 1.. from its loop in; its loop is the gusset's)
  if (part === OWN_OPENING_PART) return plan.opening && rings.every((x, k) => parts[k] !== part || x <= (plan.openingRings ?? 0)) ? plan.opening : null;
  return null;
};

/**
 * Its quads cut (`BODY_FINE`): the template given back with its fine points appended (part its quad's, ring and column its
 * nearest coarse corner's) and every quad cut replaced by its fine ones. Deterministic: the same template, the same points.
 */
export function refineBody<T extends OwnTemplate>(t: T, plan: BodyFine = BODY_FINE): BodyFineResult<T> {
  const n0 = t.count, nq = t.quadPart.length, Q = t.quads;
  const part: number[] = Array.from(t.part), ring: number[] = Array.from(t.ring), col: number[] = Array.from(t.col);
  const corners = (q: number) => [Q[q * 4], Q[q * 4 + 1], Q[q * 4 + 2], Q[q * 4 + 3]];
  // each quad's ask by side: its side s from corner s to s + 1 is ROUND its part (its two corners on one ring of it, or both
  // another part's: a loop's) or ALONG it (one ring to the next); a side opposite takes the same
  const asked: (number[] | null)[] = [];
  for (let q = 0; q < nq; q++) {
    const C = corners(q), p = t.quadPart[q], cut = ownCut(plan, p, C.map((v) => ring[v]), C.map((v) => part[v]), t.plan?.head?.rings ?? Infinity, (t.plan?.bridgeRows ?? Infinity) - 1);
    if (!cut || (cut[0] === 1 && cut[1] === 1)) { asked.push(null); continue; }
    const round = (s: number) => { const x = C[s], y = C[(s + 1) % 4], ox = part[x] === p, oy = part[y] === p; return ox && oy ? ring[x] === ring[y] : !ox && !oy; };
    const k0 = round(0) ? cut[0] : cut[1], k1 = round(1) ? cut[0] : cut[1];
    asked.push([k0, k1]);
  }
  const key = (x: number, y: number) => (x < y ? x * 4294967296 + y : y * 4294967296 + x);
  const counts = () => {
    const want = new Map<number, number>();
    for (let q = 0; q < nq; q++) {
      const C = corners(q), f = asked[q] ?? [1, 1];
      for (let s = 0; s < 4; s++) { const k = key(C[s], C[(s + 1) % 4]), m = f[s % 2]; want.set(k, Math.min(want.get(k) ?? Infinity, m)); }
    }
    return want;
  };
  // (left uncut where its sides can not be filled with quads, and the counts worked out again, until none is)
  let want = counts(), leftUncut = 0;
  const sides = (q: number) => { const C = corners(q); return [0, 1, 2, 3].map((s) => want.get(key(C[s], C[(s + 1) % 4]))!); };
  // a quad cut in ones and twos (`two`) fits with an even number of sides in two: none, two opposite (a strip), two meeting at a
  // corner (three quads) or all four (a grid); any other with opposite sides the same, or one a third of its opposite
  const two = asked.map((f) => !!f && Math.max(f[0], f[1]) === 2 && Math.min(f[0], f[1]) >= 1);
  const fits = (n: number[], q: number) => {
    if (two[q]) return n.every((x) => x === 1 || x === 2) && n.filter((x) => x === 2).length % 2 === 0;
    const pair = (x: number, y: number) => (x === y ? 0 : x * 3 === y || y * 3 === x ? 1 : 2);
    const a = pair(n[0], n[2]), b = pair(n[1], n[3]);
    return a + b <= 1;
  };
  // A QUAD IN ONES AND TWOS WITH AN ODD NUMBER OF SIDES IN TWO (beside a part not cut: her eyes', her nose's, her lips', her ears')
  // is paired with the nearest other such quad across quads of its own kind, and each side crossed on the way taken from one to
  // two or two to one: every quad on the way keeps its count's evenness, the two at its ends come out even
  const parity = () => {
    const sideOf = new Map<number, number[]>();
    for (let q = 0; q < nq; q++) if (asked[q] && two[q]) { const C = corners(q); for (let s = 0; s < 4; s++) { const k = key(C[s], C[(s + 1) % 4]); (sideOf.get(k) ?? sideOf.set(k, []).get(k)!).push(q); } }
    const odd = (q: number) => sides(q).filter((x) => x === 2).length % 2 === 1;
    const flip = (k: number) => want.set(k, want.get(k) === 2 ? 1 : 2);
    for (let q0 = 0; q0 < nq; q0++) {
      if (!asked[q0] || !two[q0] || !odd(q0)) continue;
      const from = new Map<number, [number, number]>([[q0, [-1, -1]]]), queue = [q0];
      let end = -1;
      for (let h = 0; h < queue.length && end < 0; h++) {
        const q = queue[h], C = corners(q);
        for (let s = 0; s < 4 && end < 0; s++) {
          const k = key(C[s], C[(s + 1) % 4]), on = sideOf.get(k)!;
          if (on.length !== 2) continue;
          const o = on[0] === q ? on[1] : on[0];
          if (from.has(o)) continue;
          from.set(o, [q, k]); queue.push(o);
          if (odd(o)) end = o;
        }
      }
      if (end < 0) continue;
      for (let o = end; o !== q0; o = from.get(o)![0]) flip(from.get(o)![1]);
    }
  };
  parity();
  // A QUAD CUT IN MORE THAT DOES NOT FIT (her trunk cut 4 along her beside a breast's or her navel's patch, which is not cut, or
  // beside an armhole, whose arm takes 3 there): the whole strip of quads its two sides of that pair lie on (each quad's two
  // opposite sides are on one strip: her trunk's ring-row round her, to the next part not of its own) takes that pair in fewer
  // -- a third of the other side's, so a band, or the same -- and every quad on it stays a grid
  const lowered = new Uint16Array(nq);
  let stamp = 1;
  const lowerStrip = (q0: number, s0: number, to: number) => {
    const seen = new Set<number>([q0]), todo: [number, number][] = [[q0, s0], [q0, (s0 + 2) % 4]];
    asked[q0]![s0 % 2] = Math.min(asked[q0]![s0 % 2], to); lowered[q0] = stamp;
    while (todo.length) {
      const [q, s] = todo.pop()!, C = corners(q), k = key(C[s], C[(s + 1) % 4]), on = edgeQuads.get(k) ?? [];
      for (const o of on) {
        if (o === q || seen.has(o) || !asked[o] || two[o] || t.quadPart[o] !== t.quadPart[q0]) continue;
        const D = corners(o), so = [0, 1, 2, 3].find((x) => key(D[x], D[(x + 1) % 4]) === k)!;
        seen.add(o); asked[o]![so % 2] = Math.min(asked[o]![so % 2], to); lowered[o] = stamp;
        todo.push([o, (so + 2) % 4]);
      }
    }
  };
  const edgeQuads = new Map<number, number[]>();
  for (let q = 0; q < nq; q++) { const C = corners(q); for (let s = 0; s < 4; s++) { const k = key(C[s], C[(s + 1) % 4]); (edgeQuads.get(k) ?? edgeQuads.set(k, []).get(k)!).push(q); } }
  for (let round = 0; round < 50; round++) {
    let changed = false;
    stamp = round + 1;
    for (let q = 0; q < nq; q++) {
      // (a quad whose strip was lowered in this round waits for its sides to be counted again)
      if (!asked[q] || lowered[q] === stamp || fits(sides(q), q)) continue;
      if (!two[q]) {
        const n = sides(q), f = asked[q]!;
        let did = false;
        for (const s of [0, 1]) {
          const lo = Math.min(n[s], n[s + 2]), hi = Math.max(n[s], n[s + 2]); if (lo === hi || hi === lo * 3) continue;
          const to = lo * 3 <= f[s] ? lo * 3 : lo;
          if (to < f[s]) { lowerStrip(q, s, to); did = true; }
        }
        if (did) { changed = true; continue; }
      }
      asked[q] = null; leftUncut++; changed = true;
    }
    if (!changed) break;
    want = counts();
    parity();
  }
  // the fine points and quads
  const fa: number[] = [], fb: number[] = [], fc: number[] = [], fd: number[] = [], fu: number[] = [], fv: number[] = [];
  const add = (p: number, C: number[], u: number, v: number) => {
    const near = C[u < 0.5 ? (v < 0.5 ? 0 : 3) : v < 0.5 ? 1 : 2], i = part.length;
    part.push(p); ring.push(ring[near]); col.push(col[near]);
    fa.push(C[0]); fb.push(C[1]); fc.push(C[2]); fd.push(C[3]); fu.push(u); fv.push(v);
    return i;
  };
  const edges = new Map<string, number[]>(), kept: number[] = [], keptPart: number[] = [], fine: number[] = [], finePart: number[] = [];
  for (let q = 0; q < nq; q++) {
    const Qc = corners(q), p = t.quadPart[q];
    if (!asked[q]) { kept.push(...Qc); keptPart.push(p); continue; }
    const n = sides(q);
    if (n.every((x) => x === 1)) { kept.push(...Qc); keptPart.push(p); continue; }
    const corner = two[q] && n.filter((x) => x === 2).length === 2 ? [0, 1, 2, 3].find((s) => n[s] === 2 && n[(s + 1) % 4] === 2) : undefined;
    if (corner !== undefined) {
      // TWO SIDES IN TWO MEETING AT A CORNER: turned so they are its bottom and its right (they meet at B), three quads -- from A
      // to the bottom's middle, the middle of the quad and D; from the bottom's middle round B to the right's middle and the
      // quad's middle; and from the quad's middle by the right's middle round C to D
      const s0 = corner, a4 = [0, 1, 2, 3].map((k) => Qc[(k + s0) % 4]);
      const orig = (u: number, v: number): [number, number] => (s0 === 0 ? [u, v] : s0 === 1 ? [1 - v, u] : s0 === 2 ? [1 - u, 1 - v] : [v, 1 - u]);
      const make = (u: number, v: number) => { const [ou, ov] = orig(u, v); return add(p, Qc, ou, ov); };
      const mid = (x: number, y: number, uv: [number, number]) => {
        const there = edges.get(`${x}>${y}`); if (there) return there[1];
        const back = edges.get(`${y}>${x}`); if (back) return back[1];
        const m = make(...uv); edges.set(`${x}>${y}`, [x, m, y]); return m;
      };
      const [A, B, C, D] = a4, Mb = mid(A, B, [0.5, 0]), Mr = mid(B, C, [1, 0.5]), Pm = make(0.5, 0.5);
      fine.push(A, Mb, Pm, D, Mb, B, Mr, Pm, Pm, Mr, C, D); finePart.push(p, p, p);
      continue;
    }
    // turned so its coarser side (if any) is its bottom
    const low = [0, 1, 2, 3].filter((s) => n[s] * 3 === n[(s + 2) % 4]), s0 = low.length ? low[0] : 0;
    const a4 = [0, 1, 2, 3].map((k) => Qc[(k + s0) % 4]), fuN = n[(s0 + 2) % 4], fvN = n[(s0 + 1) % 4];
    const orig = (u: number, v: number): [number, number] => (s0 === 0 ? [u, v] : s0 === 1 ? [1 - v, u] : s0 === 2 ? [1 - u, 1 - v] : [v, 1 - u]);
    const make = (u: number, v: number) => { const [ou, ov] = orig(u, v); return add(p, Qc, ou, ov); };
    const edge = (x: number, y: number, m: number, uv: (s: number) => [number, number]): number[] => {
      const there = edges.get(`${x}>${y}`); if (there) return there;
      const back = edges.get(`${y}>${x}`); if (back) return [...back].reverse();
      const out = [x]; for (let k = 1; k < m; k++) out.push(make(...uv(k / m))); out.push(y);
      edges.set(`${x}>${y}`, out); return out;
    };
    const [A, B, C, D] = a4, bottomN = n[s0];
    const left = edge(A, D, fvN, (s) => [0, s]), right = edge(B, C, fvN, (s) => [1, s]), top = edge(D, C, fuN, (s) => [s, 1]);
    const bottom = edge(A, B, bottomN, (s) => [s, 0]);
    const G: number[][] = [];
    for (let j = 0; j <= fvN; j++) {
      if (j === fvN) { G.push(top); continue; }
      if (j === 0) { G.push(low.length ? [] : bottom); continue; }
      const row = [left[j]]; for (let i = 1; i < fuN; i++) row.push(make(i / fuN, j / fvN)); row.push(right[j]); G.push(row);
    }
    const fq = (w: number, x: number, y: number, z: number) => { fine.push(w, x, y, z); finePart.push(p); };
    if (low.length) {
      // the band: each coarse edge of its bottom to its three fine ones over it, by two points half way to its first row
      const R1 = G[1];
      for (let i = 0; i < bottomN; i++) {
        const m1 = make((3 * i + 1) / fuN, 0.5 / fvN), m2 = make((3 * i + 2) / fuN, 0.5 / fvN), b0 = bottom[i], b1 = bottom[i + 1];
        fq(b0, b1, m2, m1); fq(b0, m1, R1[3 * i + 1], R1[3 * i]); fq(m1, m2, R1[3 * i + 2], R1[3 * i + 1]); fq(m2, b1, R1[3 * i + 3], R1[3 * i + 2]);
      }
    }
    for (let j = low.length ? 1 : 0; j < fvN; j++) for (let i = 0; i < fuN; i++) fq(G[j][i], G[j][i + 1], G[j + 1][i + 1], G[j + 1][i]);
  }
  const template = {
    ...t, count: part.length, part: Uint8Array.from(part), ring: Int16Array.from(ring), col: Int16Array.from(col),
    quads: Uint32Array.from([...kept, ...fine]), quadPart: Uint8Array.from([...keptPart, ...finePart]),
  } as T;
  return { template, coarseCount: n0, a: Int32Array.from(fa), b: Int32Array.from(fb), c: Int32Array.from(fc), d: Int32Array.from(fd), u: Float32Array.from(fu), v: Float32Array.from(fv), leftUncut };
}

/** A per-point value at each fine point, its coarse corners' bilinear mix (`size` numbers a point; `period`, the ones that wrap round:
 *  each corner's taken to the side of corner a's nearest it). NaN where any corner's is. */
export function fineMix(r: Pick<BodyFineResult<OwnTemplate>, 'coarseCount' | 'a' | 'b' | 'c' | 'd' | 'u' | 'v'>, values: Float32Array | Float64Array, size: number, period: (k: number, corners: number[]) => number = () => 0): void {
  const n0 = r.coarseCount;
  for (let i = 0; i < r.a.length; i++) {
    const C = [r.a[i], r.b[i], r.c[i], r.d[i]], u = r.u[i], v = r.v[i], w = [(1 - u) * (1 - v), u * (1 - v), u * v, (1 - u) * v];
    for (let k = 0; k < size; k++) {
      const P = period(k, C), x0 = values[C[0] * size + k];
      let s = 0;
      for (let j = 0; j < 4; j++) {
        let x = values[C[j] * size + k];
        if (P > 0) { while (x - x0 > P / 2) x -= P; while (x0 - x > P / 2) x += P; }
        s += w[j] * x;
      }
      values[(n0 + i) * size + k] = P > 0 ? ((s % P) + P) % P : s;
    }
  }
}

/** GAME TUNING: how a fine point is laid on her (`layBodyFine`): no further from where its quad puts it than `reach` (metres);
 *  only on her skin facing within `gate` (a cosine) of its quad's way; read `phong` of the way smooth between her points (her
 *  flat triangles are coarser than ours there); evened `rounds` times, `step` of the way to the middle of its neighbours; and
 *  taken no deeper into a crease of hers than `deep` past where its quad puts it (the coarse quad spans the crease: taken to her
 *  skin, the fine points either side of a crease went to its floor together, two of them 0.1 mm apart at the front corner of
 *  each armpit, and her T-pose drew that edge out to 5 mm -- MEASURED 2026-12-22). The parts in `span` (her opening) are not taken
 *  to her skin nor evened: each fine point stays where its coarse quad puts it. Her opening's rings are laid on a surface of their
 *  own (`layOpening`: her bridged skin at its loop, eased to her own shape inward); taken to her bridged skin, the fine points of
 *  its outer rings crossed where they crowd at her split's back tip -- 48 of its quads folded there (6 before), a crumple seen
 *  behind her split (MEASURED and pictured 2026-12-23). */
export const BODY_FINE_LAY = Object.freeze({ reach: 0.02, gate: 0.2, phong: 0.75, rounds: 8, step: 0.5, deep: 0.0015, slide: 0.0015, tight: 0.3, untangle: 40, span: Object.freeze([OWN_OPENING_PART]) as readonly number[] });

/**
 * Each fine point laid on her: at its coarse quad's bilinear mix of its corners as they were laid (`pos`, the coarse points'),
 * taken to the nearest of her skin facing its quad's way, then evened along her skin (each toward the middle of its neighbours
 * on its quads, square to her facing) and taken to her again, `BODY_FINE_LAY.rounds` times. The coarse points stay where they
 * are. Gives every point's place (`pos`, the coarse points' as given) and, for the fine ones, the triangle of hers it lies on and
 * its weights there (`tri`, `bary`: -1 where none was found).
 */
export function layBodyFine(r: BodyFineResult<OwnTemplate>, pos: ArrayLike<number>, skin: { pos: ArrayLike<number>; index: ArrayLike<number>; normal: ArrayLike<number> }, grid: { closest(x: number, y: number, z: number, reach?: number, way?: readonly [number, number, number] | null, gate?: number): { tri: number; u: number; v: number; w: number; x: number; y: number; z: number; d2: number } | null; readonly faceNormal: ArrayLike<number> }, tune: Partial<typeof BODY_FINE_LAY> = {}): { pos: Float64Array; tri: Int32Array; bary: Float64Array } {
  const F = { ...BODY_FINE_LAY, ...tune }, t = r.template, n = t.count, n0 = r.coarseCount, nf = n - n0;
  const P = new Float64Array(n * 3), N = new Float64Array(n * 3), tri = new Int32Array(n).fill(-1), bary = new Float64Array(n * 3);
  for (let i = 0; i < n0 * 3; i++) P[i] = pos[i];
  // each coarse quad's way out: its diagonals' cross (its corners as given), turned the way her skin faces at its middle
  const ways = new Map<string, [number, number, number]>();
  const wayOf = (i: number): [number, number, number] => {
    const C = [r.a[i], r.b[i], r.c[i], r.d[i]], k = C.join(','), had = ways.get(k); if (had) return had;
    const at = (v: number) => [P[v * 3], P[v * 3 + 1], P[v * 3 + 2]];
    const [A, B, Cc, D] = C.map(at), e = [Cc[0] - A[0], Cc[1] - A[1], Cc[2] - A[2]], f = [D[0] - B[0], D[1] - B[1], D[2] - B[2]];
    let w: [number, number, number] = [e[1] * f[2] - e[2] * f[1], e[2] * f[0] - e[0] * f[2], e[0] * f[1] - e[1] * f[0]];
    const l = Math.hypot(...w) || 1; w = [w[0] / l, w[1] / l, w[2] / l];
    const mid = [0, 1, 2].map((c) => (A[c] + B[c] + Cc[c] + D[c]) / 4), h = grid.closest(mid[0], mid[1], mid[2], F.reach);
    if (h && w[0] * grid.faceNormal[h.tri * 3] + w[1] * grid.faceNormal[h.tri * 3 + 1] + w[2] * grid.faceNormal[h.tri * 3 + 2] < 0) w = [-w[0], -w[1], -w[2]];
    ways.set(k, w); return w;
  };
  const toHer = (v: number, x: number, y: number, z: number, way: [number, number, number]) => {
    const h = grid.closest(x, y, z, F.reach, way, F.gate) ?? grid.closest(x, y, z, F.reach);
    if (!h) { P[v * 3] = x; P[v * 3 + 1] = y; P[v * 3 + 2] = z; N[v * 3] = way[0]; N[v * 3 + 1] = way[1]; N[v * 3 + 2] = way[2]; return; }
    // (into a crease no deeper than `deep`, nor along her further than `slide`: the move scaled back, the point spanning the crease
    // as its quad does -- in the crease at the front of her armpit the fine points either side slid along her to its floor)
    { const din = (h.x - x) * way[0] + (h.y - y) * way[1] + (h.z - z) * way[2], all = Math.hypot(h.x - x, h.y - y, h.z - z);
      const k = Math.min(din < -F.deep ? F.deep / -din : 1, all > F.slide ? F.slide / all : 1);
      if (k < 1) { P[v * 3] = x + k * (h.x - x); P[v * 3 + 1] = y + k * (h.y - y); P[v * 3 + 2] = z + k * (h.z - z); N[v * 3] = way[0]; N[v * 3 + 1] = way[1]; N[v * 3 + 2] = way[2]; tri[v] = h.tri; bary[v * 3] = h.u; bary[v * 3 + 1] = h.v; bary[v * 3 + 2] = h.w; return; } }
    const c = [skin.index[h.tri * 3], skin.index[h.tri * 3 + 1], skin.index[h.tri * 3 + 2]], b = [h.u, h.v, h.w];
    // her facing at her three points mixed, and the point taken to each one's tangent plane and those mixed (Phong)
    let qx = 0, qy = 0, qz = 0, mx = 0, my = 0, mz = 0;
    for (let k = 0; k < 3; k++) {
      const i = c[k] * 3, ax = skin.normal[i], ay = skin.normal[i + 1], az = skin.normal[i + 2], d = (h.x - skin.pos[i]) * ax + (h.y - skin.pos[i + 1]) * ay + (h.z - skin.pos[i + 2]) * az;
      qx += b[k] * (h.x - d * ax); qy += b[k] * (h.y - d * ay); qz += b[k] * (h.z - d * az); mx += b[k] * ax; my += b[k] * ay; mz += b[k] * az;
    }
    P[v * 3] = h.x + F.phong * (qx - h.x); P[v * 3 + 1] = h.y + F.phong * (qy - h.y); P[v * 3 + 2] = h.z + F.phong * (qz - h.z);
    const l = Math.hypot(mx, my, mz) || 1; N[v * 3] = mx / l; N[v * 3 + 1] = my / l; N[v * 3 + 2] = mz / l;
    tri[v] = h.tri; bary[v * 3] = h.u; bary[v * 3 + 1] = h.v; bary[v * 3 + 2] = h.w;
  };
  const spans = new Uint8Array(nf);
  for (let i = 0; i < nf; i++) {
    const v = n0 + i, u = r.u[i], w = r.v[i], wt = [(1 - u) * (1 - w), u * (1 - w), u * w, (1 - u) * w], C = [r.a[i], r.b[i], r.c[i], r.d[i]];
    let x = 0, y = 0, z = 0; for (let k = 0; k < 4; k++) { x += wt[k] * P[C[k] * 3]; y += wt[k] * P[C[k] * 3 + 1]; z += wt[k] * P[C[k] * 3 + 2]; }
    if (F.span.includes(t.part[v])) {
      // (where its quad puts it: the triangle of hers under it found, and it not moved)
      spans[i] = 1; P[v * 3] = x; P[v * 3 + 1] = y; P[v * 3 + 2] = z; const way = wayOf(i); N[v * 3] = way[0]; N[v * 3 + 1] = way[1]; N[v * 3 + 2] = way[2];
      const h = grid.closest(x, y, z, F.reach, way, F.gate) ?? grid.closest(x, y, z, F.reach);
      if (h) { tri[v] = h.tri; bary[v * 3] = h.u; bary[v * 3 + 1] = h.v; bary[v * 3 + 2] = h.w; }
      continue;
    }
    toHer(v, x, y, z, wayOf(i));
  }
  // evened along her skin: each fine point's neighbours on the quads
  const nb: number[][] = Array.from({ length: nf }, () => []);
  const Q = t.quads;
  for (let q = 0; q < Q.length; q += 4) for (let s = 0; s < 4; s++) {
    const a = Q[q + s], b = Q[q + ((s + 1) % 4)];
    if (a >= n0 && !nb[a - n0].includes(b)) nb[a - n0].push(b);
    if (b >= n0 && !nb[b - n0].includes(a)) nb[b - n0].push(a);
  }
  const next = new Float64Array(nf * 3);
  for (let round = 0; round < F.rounds; round++) {
    for (let i = 0; i < nf; i++) {
      if (spans[i]) continue;
      const v = n0 + i, L = nb[i]; let x = 0, y = 0, z = 0;
      for (const j of L) { x += P[j * 3]; y += P[j * 3 + 1]; z += P[j * 3 + 2]; }
      const m = L.length || 1, dx = x / m - P[v * 3], dy = y / m - P[v * 3 + 1], dz = z / m - P[v * 3 + 2];
      const dn = dx * N[v * 3] + dy * N[v * 3 + 1] + dz * N[v * 3 + 2];
      next[i * 3] = P[v * 3] + F.step * (dx - dn * N[v * 3]); next[i * 3 + 1] = P[v * 3 + 1] + F.step * (dy - dn * N[v * 3 + 1]); next[i * 3 + 2] = P[v * 3 + 2] + F.step * (dz - dn * N[v * 3 + 2]);
    }
    for (let i = 0; i < nf; i++) if (!spans[i]) toHer(n0 + i, next[i * 3], next[i * 3 + 1], next[i * 3 + 2], wayOf(i));
  }
  // A COARSE QUAD FOLDED IN ON ITSELF (at the front corner of each armpit one corner lies on the line between two others: a dart,
  // and its fine points came out on top of one another -- two 0.1 mm apart, which her T-pose drew out to 5 mm, MEASURED
  // 2026-12-22): where any of its fine points is nearer another of its own than `tight` of its quad's fine spacing, its points
  // inside it (not on its sides, which its neighbours share) are spread evenly between its sides, `untangle` rounds, and not
  // taken to her skin -- they span the fold as its coarse quad does.
  const byQuad = new Map<string, number[]>();
  for (let i = 0; i < nf; i++) { const k = `${r.a[i]},${r.b[i]},${r.c[i]},${r.d[i]}`; (byQuad.get(k) ?? byQuad.set(k, []).get(k)!).push(i); }
  const dist = (p: number, q: number) => Math.hypot(P[p * 3] - P[q * 3], P[p * 3 + 1] - P[q * 3 + 1], P[p * 3 + 2] - P[q * 3 + 2]);
  for (const list of byQuad.values()) {
    const i0 = list[0], C = [r.a[i0], r.b[i0], r.c[i0], r.d[i0]];
    const side = (dist(C[0], C[1]) + dist(C[1], C[2]) + dist(C[2], C[3]) + dist(C[3], C[0])) / 4, cut = Math.max(1, Math.round(Math.sqrt(list.length + 4)) - 1);
    const near = F.tight * side / cut, pts = [...C, ...list.map((i) => n0 + i)];
    let tangled = false;
    for (let x = 0; x < pts.length && !tangled; x++) for (let y = x + 1; y < pts.length; y++) if (dist(pts[x], pts[y]) < near) { tangled = true; break; }
    if (!tangled) continue;
    const inner = list.filter((i) => !spans[i] && r.u[i] > 1e-6 && r.u[i] < 1 - 1e-6 && r.v[i] > 1e-6 && r.v[i] < 1 - 1e-6);
    for (let round = 0; round < F.untangle; round++) for (const i of inner) {
      const L = nb[i]; let x = 0, y = 0, z = 0; for (const j of L) { x += P[j * 3]; y += P[j * 3 + 1]; z += P[j * 3 + 2]; }
      const m = L.length || 1, v = n0 + i; P[v * 3] = x / m; P[v * 3 + 1] = y / m; P[v * 3 + 2] = z / m;
    }
  }
  return { pos: P, tri, bary };
}

/**
 * THE STRIP FROM HER OPENING'S OUTER RINGS TO HER THIGHS, EVENED (Joshua, 2026-12-23, his circles round her inner thighs beside her
 * opening, legs apart: "check that the upper thigh and around underneath is smooth, looks like the lines are not even"). Her
 * opening's outer rings, the gusset left round them and her legs' first rows all meet in the corner of her bridged crotch, where
 * its floor turns down her inner thighs' walls, each laid its own way (the opening's outer fine points where their quads put them,
 * `BODY_FINE_LAY.span`; the legs' on her skin): MEASURED on the lay of 2026-12-23, her leg's first row stood 3 mm up over her
 * opening's last band there in a Z (a section square to her split), and drawn as one skin, legs apart, two and three thin sharp
 * lines ran down each side between her lips and her thighs -- with her lips left off as well. Taubin's evening (`lambda`, `mu`,
 * `rounds` pairs) over the points of her opening out to its `openingRings`th ring, the gusset and her legs out to their
 * `legRings`th row, all of it within `full` of her opening's middle and none from `reach`, points at one place as one: the folds
 * go and the corner is one soft groove; her lips are laid on it after. NOT ROUND HER SPLIT'S BACK TIP (`backTip`: none within
 * `backFrom`, all of it from `backTo`): evened there too, the rounded edge across her perineum where her lips end stood sharp, a
 * chevron of folds over it from behind (pictured). MEASURED (that lay, her lips laid again on it; quads in the strip whose
 * neighbour faces more than 100 / 30 degrees away): legs apart 31 / 214 -> 9 / 126, standing 75 / 267 -> 40 / 227, seated 74 /
 * 368 -> 75 / 412, squatting 4 / 203 -> 4 / 185. Its points moved up to 5 mm -- off the corner, not into her. GAME TUNING. Returns
 * the points moved and the most any moved. Pure: `pos` is changed.
 */
export const OPENING_STRIP = Object.freeze({ openingRings: 8, legRings: 6, full: 0.06, reach: 0.09, rounds: 40, lambda: 0.5, mu: -0.53, backFrom: 0.01, backTo: 0.025 });
export function evenOpeningStrip(t: { count: number; quads: ArrayLike<number>; part: ArrayLike<number>; ring: ArrayLike<number> }, pos: Float64Array, tune: Partial<typeof OPENING_STRIP> = {}, backTip?: readonly [number, number, number]): { moved: number[]; most: number } {
  const S = { ...OPENING_STRIP, ...tune }, n = t.count;
  let mx = 0, my = 0, mz = 0, mc = 0;
  for (let v = 0; v < n; v++) if (t.part[v] === OWN_OPENING_PART) { mx += pos[v * 3]; my += pos[v * 3 + 1]; mz += pos[v * 3 + 2]; mc++; }
  if (!mc) return { moved: [], most: 0 };
  mx /= mc; my /= mc; mz /= mc;
  // points at one place (her split's two sides) as one
  const key = new Map<string, number>(), node = new Int32Array(n), first: number[] = [], members: number[][] = [];
  for (let v = 0; v < n; v++) {
    const k = `${Math.round(pos[v * 3] * 1e6)},${Math.round(pos[v * 3 + 1] * 1e6)},${Math.round(pos[v * 3 + 2] * 1e6)}`;
    let id = key.get(k); if (id === undefined) { id = first.length; key.set(k, id); first.push(v); members.push([]); }
    node[v] = id; members[id].push(v);
  }
  const m = first.length, share = new Float64Array(m);
  const smooth = (e0: number, e1: number, x: number) => { const s = Math.max(0, Math.min(1, (x - e0) / (e1 - e0))); return s * s * (3 - 2 * s); };
  const inStrip = (v: number) => { const p = t.part[v], r = t.ring[v]; return (p === OWN_OPENING_PART && r <= S.openingRings) || p === OWN_PART.crotch || ((p === OWN_PART.legL || p === OWN_PART.legR) && r <= S.legRings); };
  for (let i = 0; i < m; i++) {
    if (!members[i].every(inStrip)) continue;
    const v = first[i], d = Math.hypot(pos[v * 3] - mx, pos[v * 3 + 1] - my, pos[v * 3 + 2] - mz);
    share[i] = 1 - smooth(S.full, S.reach, d);
    if (backTip) share[i] *= smooth(S.backFrom, S.backTo, Math.hypot(pos[v * 3] - backTip[0], pos[v * 3 + 1] - backTip[1], pos[v * 3 + 2] - backTip[2]));
  }
  const nb: Set<number>[] = Array.from({ length: m }, () => new Set());
  for (let q = 0; q < t.quads.length; q += 4) for (let k = 0; k < 4; k++) { const a = node[t.quads[q + k]], b = node[t.quads[q + ((k + 1) % 4)]]; if (a !== b && (share[a] > 0 || share[b] > 0)) { nb[a].add(b); nb[b].add(a); } }
  const free: number[] = []; for (let i = 0; i < m; i++) if (share[i] > 0 && nb[i].size) free.push(i);
  const P = new Float64Array(m * 3); for (let i = 0; i < m; i++) for (let c = 0; c < 3; c++) P[i * 3 + c] = pos[first[i] * 3 + c];
  const start = Float64Array.from(P), next = new Float64Array(free.length * 3);
  const step = (lam: number) => {
    free.forEach((i, k) => { let x = 0, y = 0, z = 0; for (const u of nb[i]) { x += P[u * 3]; y += P[u * 3 + 1]; z += P[u * 3 + 2]; } const s = nb[i].size, w = lam * share[i]; next[k * 3] = P[i * 3] + w * (x / s - P[i * 3]); next[k * 3 + 1] = P[i * 3 + 1] + w * (y / s - P[i * 3 + 1]); next[k * 3 + 2] = P[i * 3 + 2] + w * (z / s - P[i * 3 + 2]); });
    free.forEach((i, k) => { P[i * 3] = next[k * 3]; P[i * 3 + 1] = next[k * 3 + 1]; P[i * 3 + 2] = next[k * 3 + 2]; });
  };
  for (let r = 0; r < S.rounds; r++) { step(S.lambda); step(S.mu); }
  const moved: number[] = []; let most = 0;
  for (const i of free) {
    const d = Math.hypot(P[i * 3] - start[i * 3], P[i * 3 + 1] - start[i * 3 + 1], P[i * 3 + 2] - start[i * 3 + 2]); if (d < 1e-9) continue;
    most = Math.max(most, d);
    for (const v of members[i]) { for (let c = 0; c < 3; c++) pos[v * 3 + c] = P[i * 3 + c]; moved.push(v); }
  }
  return { moved, most };
}

/**
 * Where a point lies in its coarse quad: the (u, v) whose bilinear mix of the quad's corners (a, b, c, d; u along a to b, v along a
 * to d) is nearest `p`, from (u0, v0), held to the quad.
 */
export function placeInQuad(A: ArrayLike<number>, B: ArrayLike<number>, C: ArrayLike<number>, D: ArrayLike<number>, p: ArrayLike<number>, u0: number, v0: number): [number, number] {
  let u = u0, v = v0;
  for (let it = 0; it < 8; it++) {
    let a11 = 0, a12 = 0, a22 = 0, b1 = 0, b2 = 0;
    for (let k = 0; k < 3; k++) {
      const at = A[k] * (1 - u) * (1 - v) + B[k] * u * (1 - v) + C[k] * u * v + D[k] * (1 - u) * v;
      const du = (B[k] - A[k]) * (1 - v) + (C[k] - D[k]) * v, dv = (D[k] - A[k]) * (1 - u) + (C[k] - B[k]) * u, r = p[k] - at;
      a11 += du * du; a12 += du * dv; a22 += dv * dv; b1 += du * r; b2 += dv * r;
    }
    const det = a11 * a22 - a12 * a12; if (Math.abs(det) < 1e-24) break;
    u = Math.max(-0.3, Math.min(1.3, u + (a22 * b1 - a12 * b2) / det)); v = Math.max(-0.3, Math.min(1.3, v + (a11 * b2 - a12 * b1) / det));
  }
  return [Math.max(0, Math.min(1, u)), Math.max(0, Math.min(1, v))];
}

export const FINE_PLACE = Object.freeze({ skew: 0.25, most: 0.25 });
/** Each fine point's bones and weights: its four coarse corners' (four bones each, `joints` / `weights` of the coarse points),
 *  mixed by where it lies in its quad, the four heaviest kept and summed to 1. Every coarse point keeps its own.
 *
 *  WHERE IT LIES, given `pos` (every point's place as laid): its (u, v) found again from its place (`placeInQuad`), not the cut's
 *  own. The fine points are evened along her skin after the cut (`layBodyFine`), up to a millimetre and a half, and their weights
 *  mixed at the cut's (u, v) were not the weights of where they lie: posed, the skin moved by its bones as if it lay elsewhere, a
 *  dimple or a bump at every coarse corner -- MEASURED 2026-12-23, her inner thighs legs apart, seated and squatting, a point's
 *  height over its neighbours' middle changed by up to 0.16 mm at the coarse corners where the points between moved 0.05, in
 *  rows of dots across her thighs (a map of the change, pictured), gone with this. 11,490 of the 57,044 points cut moved their
 *  (u, v) by more than 0.02. */
export function fineWeights(r: Pick<BodyFineResult<OwnTemplate>, 'coarseCount' | 'a' | 'b' | 'c' | 'd' | 'u' | 'v'>, joints: ArrayLike<number>, weights: ArrayLike<number>, lies?: { pos: ArrayLike<number>; part: ArrayLike<number> }): { joints: Uint16Array; weights: Float32Array } {
  const n0 = r.coarseCount, n = n0 + r.a.length, J = new Uint16Array(n * 4), W = new Float32Array(n * 4);
  for (let i = 0; i < n0 * 4; i++) { J[i] = joints[i]; W[i] = weights[i]; }
  const at = (v: number) => [lies!.pos[v * 3], lies!.pos[v * 3 + 1], lies!.pos[v * 3 + 2]];
  // (not her opening's points nor the gusset's, nor any of a quad with a corner of theirs: her opening's outer fine points stay
  // where their quads put them, and its quads and the gusset's round it are twisted and folded at the corner of her crotch, where
  // where a point lies in its quad has no one answer -- found again there, her opening's outer rings posed stood in folds,
  // legs apart 4 -> 62 of them, MEASURED 2026-12-23)
  const strip = (v: number) => lies!.part[v] === OWN_OPENING_PART || lies!.part[v] === OWN_PART.crotch;
  // (nor a quad bent or folded on itself, its corners' turn of u to v against its middle's way under `FINE_PLACE.skew` of the most
  // of them, or one any of whose points it would move more than `FINE_PLACE.most` of the quad: its points are mixed as cut. At the
  // back of each armpit the arm's first rings lie along its armscye, and found again there, two points 2 mm apart took 0.55 and 0.66
  // of the arm's bone and her T-pose drew them out ten times, MEASURED 2026-12-23)
  const placed = new Map<string, [number, number][] | null>();
  const placesOf = (i: number) => {
    const C = [r.a[i], r.b[i], r.c[i], r.d[i]], k = C.join(',');
    if (placed.has(k)) return placed.get(k)!;
    const X = C.map(at), sub = (p: number[], q: number[]) => [p[0] - q[0], p[1] - q[1], p[2] - q[2]], cr = (p: number[], q: number[]) => [p[1] * q[2] - p[2] * q[1], p[2] * q[0] - p[0] * q[2], p[0] * q[1] - p[1] * q[0]];
    const N = cr(sub(X[2], X[0]), sub(X[3], X[1])), turns = [0, 1, 2, 3].map((j) => { const c = cr(sub(X[(j + 1) % 4], X[j]), sub(X[(j + 3) % 4], X[j])); return c[0] * N[0] + c[1] * N[1] + c[2] * N[2]; });
    let out: [number, number][] | null = null;
    if (Math.min(...turns) > FINE_PLACE.skew * Math.max(...turns)) {
      const list = (byQuad.get(k) ?? []).map((m) => placeInQuad(X[0], X[1], X[2], X[3], at(n0 + m), r.u[m], r.v[m]));
      out = (byQuad.get(k) ?? []).every((m, j) => Math.abs(list[j][0] - r.u[m]) <= FINE_PLACE.most && Math.abs(list[j][1] - r.v[m]) <= FINE_PLACE.most) ? list : null;
    }
    placed.set(k, out); return out;
  };
  const byQuad = new Map<string, number[]>();
  if (lies) for (let i = 0; i < r.a.length; i++) { const k = `${r.a[i]},${r.b[i]},${r.c[i]},${r.d[i]}`; (byQuad.get(k) ?? byQuad.set(k, []).get(k)!).push(i); }
  for (let i = 0; i < r.a.length; i++) {
    const C = [r.a[i], r.b[i], r.c[i], r.d[i]], list = lies && !strip(n0 + i) && !C.some(strip) ? placesOf(i) : null;
    const [u, v] = list ? list[byQuad.get(C.join(','))!.indexOf(i)] : [r.u[i], r.v[i]];
    const wt = [(1 - u) * (1 - v), u * (1 - v), u * v, (1 - u) * v], share = new Map<number, number>();
    for (let k = 0; k < 4; k++) for (let j = 0; j < 4; j++) { const w = wt[k] * weights[C[k] * 4 + j]; if (w > 0) share.set(joints[C[k] * 4 + j], (share.get(joints[C[k] * 4 + j]) ?? 0) + w); }
    const top = [...share.entries()].sort((a, b) => b[1] - a[1]).slice(0, 4), sum = top.reduce((s, e) => s + e[1], 0) || 1;
    top.forEach(([bone, w], k) => { J[(n0 + i) * 4 + k] = bone; W[(n0 + i) * 4 + k] = w / sum; });
  }
  return { joints: J, weights: W };
}

/**
 * HER HIPS' WEIGHTS EVENED OVER HER SKIN AS IT LIES (the same request as `evenOpeningStrip`). Her legs' shares of their thighs'
 * bones are solved over the coarse quads (`weights.ts`, a harmonic solve to all of a thigh's from its eighth ring) and mixed
 * across each coarse quad (`fineWeights`): each coarse edge a crease in them, and the eighth ring, where the solve stops, a crease
 * of its own. Posed, every crease in a point's weights is one in its skin: legs apart, a line round each thigh 12 cm down it and
 * faint bands at every coarse ring between (a map of each point's height over its neighbours' middle, posed against at rest,
 * pictured 2026-12-23). So where a point's bones are her pelvis's, her spine's and her thighs' alone, two or more and one of them a
 * thigh's, and `grow` rings round that (points of those bones alone), its weights are evened `rounds` times, `step` of the way to
 * its neighbours' middle, each neighbour weighed by one over how far it is (so the weights come out even over her skin where it
 * lies, not over the quads' numbering), points at one place as one; the rest are its edge and are held. MEASURED (that lay, legs
 * apart, seated, squatting): the line round each thigh and the bands gone; its strain and folds as before. GAME TUNING.
 */
export const HIP_WEIGHTS = Object.freeze({ rounds: 20, step: 0.5, grow: 4 });
export function evenHipWeights(quads: ArrayLike<number>, pos: ArrayLike<number>, joints: Uint16Array, weights: Float32Array, bones: { pelvis: number; spine: number; hipL: number; hipR: number }, tune: Partial<typeof HIP_WEIGHTS> = {}, part?: ArrayLike<number>): { joints: Uint16Array; weights: Float32Array; evened: number } {
  const H = { ...HIP_WEIGHTS, ...tune }, n = pos.length / 3, zoneBones = new Set([bones.pelvis, bones.spine, bones.hipL, bones.hipR]);
  const key = new Map<string, number>(), node = new Int32Array(n), first: number[] = [];
  for (let v = 0; v < n; v++) { const k = `${Math.round(pos[v * 3] * 1e6)},${Math.round(pos[v * 3 + 1] * 1e6)},${Math.round(pos[v * 3 + 2] * 1e6)}`; let id = key.get(k); if (id === undefined) { id = first.length; key.set(k, id); first.push(v); } node[v] = id; }
  const m = first.length, nb: Set<number>[] = Array.from({ length: m }, () => new Set());
  for (let q = 0; q < quads.length; q += 4) for (let k = 0; k < 4; k++) { const a = node[quads[q + k]], b = node[quads[q + ((k + 1) % 4)]]; if (a !== b) { nb[a].add(b); nb[b].add(a); } }
  let W: Map<number, number>[] = Array.from({ length: m }, (_, i) => { const s = new Map<number, number>(), v = first[i]; for (let j = 0; j < 4; j++) if (weights[v * 4 + j] > 0) s.set(joints[v * 4 + j], (s.get(joints[v * 4 + j]) ?? 0) + weights[v * 4 + j]); return s; });
  // (her opening's points and the gusset's held, with `part`: their weights are their own, and evened with the rest's the strip
  // round her opening stood in more folds posed -- legs apart 4 -> 10, seated 68 -> 84, MEASURED 2026-12-23)
  const held = new Uint8Array(m); if (part) for (let v = 0; v < n; v++) if (part[v] === OWN_OPENING_PART || part[v] === OWN_PART.crotch) held[node[v]] = 1;
  const ownBones = (i: number) => !held[i] && [...W[i].keys()].every((b) => zoneBones.has(b));
  const zone = new Uint8Array(m);
  for (let i = 0; i < m; i++) { const b = [...W[i].entries()].filter(([, w]) => w > 1e-4).map(([x]) => x); zone[i] = b.length >= 2 && ownBones(i) && b.some((x) => x === bones.hipL || x === bones.hipR) ? 1 : 0; }
  for (let g = 0; g < H.grow; g++) { const add: number[] = []; for (let i = 0; i < m; i++) if (!zone[i] && ownBones(i) && [...nb[i]].some((u) => zone[u])) add.push(i); for (const i of add) zone[i] = 1; }
  const free: number[] = []; for (let i = 0; i < m; i++) if (zone[i] && nb[i].size) free.push(i);
  const near = free.map((i) => { const v = first[i], list = [...nb[i]].map((u) => { const w = first[u]; return [u, 1 / (Math.hypot(pos[v * 3] - pos[w * 3], pos[v * 3 + 1] - pos[w * 3 + 1], pos[v * 3 + 2] - pos[w * 3 + 2]) || 1e-6)] as [number, number]; }), s = list.reduce((a, e) => a + e[1], 0); return list.map(([u, w]) => [u, w / s] as [number, number]); });
  for (let r = 0; r < H.rounds; r++) {
    const next = W.slice();
    free.forEach((i, k) => {
      const mid = new Map<number, number>(); for (const [u, w] of near[k]) for (const [b, x] of W[u]) mid.set(b, (mid.get(b) ?? 0) + w * x);
      const out = new Map<number, number>(); for (const b of new Set([...mid.keys(), ...W[i].keys()])) { const x = (W[i].get(b) ?? 0) + H.step * ((mid.get(b) ?? 0) - (W[i].get(b) ?? 0)); if (x > 1e-6) out.set(b, x); }
      next[i] = out;
    });
    W = next;
  }
  const J = Uint16Array.from(joints), Wt = Float32Array.from(weights);
  let evened = 0;
  for (let v = 0; v < n; v++) {
    const i = node[v]; if (!zone[i]) continue;
    const top = [...W[i].entries()].sort((a, b) => b[1] - a[1]).slice(0, 4), s = top.reduce((a, e) => a + e[1], 0) || 1;
    for (let j = 0; j < 4; j++) { J[v * 4 + j] = top[j]?.[0] ?? 0; Wt[v * 4 + j] = top[j] ? top[j][1] / s : 0; }
    evened++;
  }
  return { joints: J, weights: Wt, evened };
}

/**
 * THE STRIP FROM HER OPENING TO HER THIGHS UNTANGLED (2026-12-23; Joshua, of a dashed line along the crease of her near thigh and
 * specks beside the back of her split, standing: "can you fix the seams and looks like a line that's missing skin or not
 * joined?"). It was the strip's own folds: where her opening's outermost rings, the gusset's narrow sides and her legs' first
 * rings meet, a quad here and there turned over against its neighbour (more than 100 degrees between their facings), in a line
 * down the front half of each side and round her split's back tip -- MEASURED on the lay of 2026-12-23: 70 such pairs with her
 * lips off, 92 with them on (lay17, at rest), 63 standing; Taubin's evening (`evenOpeningStrip`) leaves a fold as a fold. Each
 * round the folded quads' points and a ring round them go `step` of the way to their neighbours' middle, no further than `cap`,
 * until none is folded or `rounds` are done. Points at one place move as one. Run on her base shape after the strip's evening
 * (`trunk.mts`), and again on her shape with her lips on (its moves added to theirs). GAME TUNING.
 */
export const STRIP_UNTANGLE = Object.freeze({ rounds: 60, step: 0.5, cap: 0.0005, ring: 1, angle: 100, openingRings: 8, legRings: 6 });

export function untangleStrip(t: { count: number; quads: ArrayLike<number>; part: ArrayLike<number>; ring: ArrayLike<number> }, pos: Float64Array, tune: Partial<typeof STRIP_UNTANGLE> = {}): { moved: number[]; most: number; folds: [number, number]; rounds: number } {
  const S = { ...STRIP_UNTANGLE, ...tune }, n = t.count, Q = t.quads, nq = Q.length / 4;
  const inZone = (v: number) => { const p = t.part[v], r = t.ring[v]; return (p === OWN_OPENING_PART && r <= S.openingRings) || p === OWN_PART.crotch || ((p === OWN_PART.legL || p === OWN_PART.legR) && r <= S.legRings); };
  const rep = new Int32Array(n), at = new Map<string, number>(), members = new Map<number, number[]>();
  for (let v = 0; v < n; v++) { const k = `${Math.round(pos[v * 3] * 1e6)},${Math.round(pos[v * 3 + 1] * 1e6)},${Math.round(pos[v * 3 + 2] * 1e6)}`; const r = at.get(k); if (r === undefined) { at.set(k, v); rep[v] = v; } else { rep[v] = r; (members.get(r) ?? members.set(r, [r]).get(r)!).push(v); } }
  const zq: number[] = []; for (let q = 0; q < nq; q++) if (inZone(Q[q * 4]) && inZone(Q[q * 4 + 1]) && inZone(Q[q * 4 + 2]) && inZone(Q[q * 4 + 3])) zq.push(q);
  const nb = new Map<number, Set<number>>();
  for (let q = 0; q < nq; q++) for (let k = 0; k < 4; k++) { const a = rep[Q[q * 4 + k]], b = rep[Q[q * 4 + ((k + 1) % 4)]]; if (a === b) continue; (nb.get(a) ?? nb.set(a, new Set()).get(a)!).add(b); (nb.get(b) ?? nb.set(b, new Set()).get(b)!).add(a); }
  const edgeQ = new Map<string, number[]>();
  for (const q of zq) for (let k = 0; k < 4; k++) { const a = rep[Q[q * 4 + k]], b = rep[Q[q * 4 + ((k + 1) % 4)]], key = a < b ? `${a},${b}` : `${b},${a}`; (edgeQ.get(key) ?? edgeQ.set(key, []).get(key)!).push(q); }
  const pairs = [...edgeQ.values()].filter((qs) => qs.length === 2);
  const face = (q: number) => {
    const a = rep[Q[q * 4]] * 3, b = rep[Q[q * 4 + 1]] * 3, c = rep[Q[q * 4 + 2]] * 3, d = rep[Q[q * 4 + 3]] * 3;
    const ex = pos[c] - pos[a], ey = pos[c + 1] - pos[a + 1], ez = pos[c + 2] - pos[a + 2], fx = pos[d] - pos[b], fy = pos[d + 1] - pos[b + 1], fz = pos[d + 2] - pos[b + 2];
    const x = ey * fz - ez * fy, y = ez * fx - ex * fz, z = ex * fy - ey * fx, l = Math.hypot(x, y, z) || 1;
    return [x / l, y / l, z / l];
  };
  const cosA = Math.cos((S.angle * Math.PI) / 180);
  const folded = () => { const F = new Map<number, number[]>(); for (const q of zq) F.set(q, face(q)); const bad = new Set<number>(); let count = 0; for (const [q0, q1] of pairs) { const a = F.get(q0)!, b = F.get(q1)!; if (a[0] * b[0] + a[1] * b[1] + a[2] * b[2] < cosA) { count++; bad.add(q0); bad.add(q1); } } return { bad, count }; };
  const start = Float64Array.from(pos);
  let f = folded(), r = 0;
  const first = f.count;
  for (; r < S.rounds && f.count; r++) {
    let mark = new Set<number>(); for (const q of f.bad) for (let k = 0; k < 4; k++) mark.add(rep[Q[q * 4 + k]]);
    for (let g = 0; g < S.ring; g++) { const more = new Set(mark); for (const v of mark) for (const u of nb.get(v) ?? []) if (inZone(u)) more.add(u); mark = more; }
    const was = Float64Array.from(pos);
    for (const v of mark) {
      const s = nb.get(v); if (!s || !inZone(v)) continue;
      let x = 0, y = 0, z = 0; for (const u of s) { x += was[u * 3]; y += was[u * 3 + 1]; z += was[u * 3 + 2]; }
      const c = s.size, dx = S.step * (x / c - was[v * 3]), dy = S.step * (y / c - was[v * 3 + 1]), dz = S.step * (z / c - was[v * 3 + 2]), l = Math.hypot(dx, dy, dz), k = l > S.cap ? S.cap / l : 1;
      pos[v * 3] += k * dx; pos[v * 3 + 1] += k * dy; pos[v * 3 + 2] += k * dz;
    }
    for (const [rr, ms] of members) for (const m of ms) for (let c = 0; c < 3; c++) pos[m * 3 + c] = pos[rr * 3 + c];
    f = folded();
  }
  const moved: number[] = []; let most = 0;
  for (let v = 0; v < n; v++) { const d = Math.hypot(pos[v * 3] - start[v * 3], pos[v * 3 + 1] - start[v * 3 + 1], pos[v * 3 + 2] - start[v * 3 + 2]); if (d > 1e-9) { moved.push(v); most = Math.max(most, d); } }
  return { moved, most, folds: [first, f.count], rounds: r };
}
