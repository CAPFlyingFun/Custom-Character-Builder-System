/**
 * HER HANDS AS THE ROOM DRAWS THEM, for our own skin's hands to be laid on (2026-12-21). Her body file's fingers are joined one to
 * the next by triangles along their length (the room cuts them apart as she loads: actor/fingerSplit.ts, ownFingers.ts,
 * betterTris.ts, fingerFillShape.ts), so a ray from inside a finger out toward the next finger meets the join, and each finger
 * laid on her file's skin was flat at its sides and fused to the next (pictured). This is the game skin generator's
 * `herDrawnSkin` (scripts/gameSkin/make.mts), on her body file's rest and its own facing (her hands are the same at her 0%:
 * that script checks it; cut on her points with their facing worked out afresh, 122 edges were left open), in her rest metres:
 * her points with her fingers formed, the closing's own points after hers, and the triangles she is drawn with. Each point's
 * limb flag hers (1 for the closing's: her arms' skin). Her hands' triangles alone are to be used from it.
 */
import { FINGER_SPLIT, splitFingers } from '../../src/actor/fingerSplit';
import { formFingers, handBack } from '../../src/actor/ownFingers';
import { betterTris } from '../../src/actor/betterTris';
import { roundFills } from '../../src/actor/fingerFillShape';
import { vertexNormals } from '../../src/sarahlab/gameSkin/link';

type V3 = [number, number, number];
export interface HandChains { readonly wrist: V3; readonly thumb: readonly V3[]; readonly fingers: readonly (readonly V3[])[] }

export function herDrawnHands(pos: Float32Array, index: Uint32Array, limb: ArrayLike<number>, uv: ArrayLike<number>, hands: readonly HandChains[], normal?: ArrayLike<number>): { pos: Float32Array; index: Uint32Array; limb: Float32Array; normal: Float32Array; split: { cut: number; filled: number; holes: number; open: number } } {
  const n = pos.length / 3, nrm = normal ?? vertexNormals(pos, index);
  const lines: V3[][] = [], backs: V3[] = [], centres: V3[] = [];
  for (const h of hands) {
    const back = handBack(h.wrist, h.fingers.map((c) => c[0]), h.thumb[0]) as V3;
    for (const c of h.fingers) { lines.push(c.map((p) => [...p] as V3)); backs.push(back); }
    centres.push([0, 1, 2].map((k) => h.fingers.reduce((a, c) => a + c[0][k], 0) / h.fingers.length) as V3);
  }
  const split = splitFingers(pos, index, lines, FINGER_SPLIT, nrm);
  if (split.cut === 0 || split.open > 0) throw new Error(`herDrawnHands: her fingers could not be cut apart as the room cuts them (${split.cut} cut, ${split.open} edges open)`);
  const R = formFingers(pos, split.tris, split.owner, lines, backs);
  const Q = Float32Array.from(pos);
  for (let k = 0; k < R.index.length; k++) for (let c = 0; c < 3; c++) Q[R.index[k] * 3 + c] += R.delta[k * 3 + c];
  const T = split.tris.length / 3, first = (T - split.filled) * 3, all = Array.from(split.tris), herPart = all.slice(0, first), closing = all.slice(first);
  const nearHand = (i: number) => centres.some((c) => Math.hypot(Q[i * 3] - c[0], Q[i * 3 + 1] - c[1], Q[i * 3 + 2] - c[2]) < 0.11);
  const better = betterTris(Q, herPart, (t) => nearHand(herPart[t * 3]) && nearHand(herPart[t * 3 + 1]) && nearHand(herPart[t * 3 + 2]), nrm, uv);
  const round = roundFills(Q, closing, better.tris, split.owner, (f, p) => R.place(f, p));
  if (round.base !== n) throw new Error(`herDrawnHands: the closing's own points start at ${round.base}, not after her ${n}`);
  const N = n + round.count, out = new Float32Array(N * 3), fl = new Float32Array(N);
  out.set(Q); for (let i = 0; i < n; i++) fl[i] = limb[i];
  for (let k = 0; k < round.count; k++) {
    for (let j = 0; j < 3; j++) for (let c = 0; c < 3; c++) out[(n + k) * 3 + c] += round.bary[k * 3 + j] * Q[round.parents[k * 3 + j] * 3 + c];
    for (let c = 0; c < 3; c++) out[(n + k) * 3 + c] += round.offset[k * 3 + c];
    fl[n + k] = 1;
  }
  const tris = Uint32Array.from([...better.tris, ...round.tris]);
  return { pos: out, index: tris, limb: fl, normal: vertexNormals(out, tris), split: { cut: split.cut, filled: split.filled, holes: split.holes, open: split.open } };
}
