/**
 * HER TOES AS OUR OWN SKIN'S FEET ARE LAID ON THEM (2026-12-21): her body file's toes are one surface, each against the next with
 * a groove over and under (MEASURED: a slice across them is one outline), so a ray from inside a toe out toward the next meets
 * the skin between them, and a toe laid on it would be flat at its sides and fused to the next, as her fingers were. Her toes
 * found and cut apart (`src/sarahlab/ownSkin/toes.ts`), each one's cut side closed round (actor/fingerFillShape.ts
 * `roundFills`, by `toeShapes`), on her body file's rest and its own facing, in her rest metres: her points, the closing's own
 * points after hers, and the triangles she is drawn with. Each point's limb flag hers (-1 for the closing's: her legs' skin), and
 * its toe (`toe`: her left foot's 0..4 from her big toe, her right's 5..9; -1 off her toes).
 * Her feet's triangles alone are to be used from it.
 */
import { roundFills } from '../../src/actor/fingerFillShape';
import { vertexNormals } from '../../src/sarahlab/gameSkin/link';
import { findToes, splitToes, toeFrame, toeShapes, type HerToes, type V3 } from '../../src/sarahlab/ownSkin/toes';

/**
 * HER CLEFTS EVENED (GAME TUNING): the closing round each toe's cut side is laid by an ellipse a 2 mm slice of the toe, and her
 * cut runs along her triangles, so the wall between two toes stood in ridges and steps, and our toes' sides laid on it at 1 mm
 * took them (pictured, the fine lay from below and in front). The closing's points and her own within `rings` of it evened
 * (Taubin, `rounds` times, shrink-free), every other point held.
 */
export const OWN_TOE_CLEFT = { rings: 2, rounds: Number(process.env.OWN_CLEFT_ROUNDS ?? 20) } as const;

function evenClefts(P: Float32Array, tris: Uint32Array, n: number, o: { readonly rings: number; readonly rounds: number }): void {
  const N = P.length / 3, nb: Set<number>[] = Array.from({ length: N }, () => new Set<number>()), free = new Uint8Array(N);
  for (let k = 0; k < tris.length; k += 3) for (let s = 0; s < 3; s++) { const a = tris[k + s], b = tris[k + ((s + 1) % 3)]; nb[a].add(b); nb[b].add(a); }
  let ring: number[] = [];
  for (let i = n; i < N; i++) { free[i] = 1; ring.push(i); }
  for (let r = 0; r < o.rings; r++) { const next: number[] = []; for (const i of ring) for (const j of nb[i]) if (!free[j]) { free[j] = 1; next.push(j); } ring = next; }
  const used: number[] = []; for (let i = 0; i < N; i++) if (free[i] && nb[i].size) used.push(i);
  for (let r = 0; r < o.rounds * 2; r++) {
    const f = r % 2 ? -0.53 : 0.5, next = Float32Array.from(P);
    for (const i of used) { let x = 0, y = 0, z = 0; for (const j of nb[i]) { x += P[j * 3]; y += P[j * 3 + 1]; z += P[j * 3 + 2]; } const m = nb[i].size; next[i * 3] += f * (x / m - P[i * 3]); next[i * 3 + 1] += f * (y / m - P[i * 3 + 1]); next[i * 3 + 2] += f * (z / m - P[i * 3 + 2]); }
    P.set(next);
  }
}

export function herDrawnToes(pos: Float32Array, index: Uint32Array, limb: ArrayLike<number>, joints: { toesL: V3; toesR: V3; ankleL: V3; ankleR: V3 }, normal?: ArrayLike<number>): { pos: Float32Array; index: Uint32Array; limb: Float32Array; normal: Float32Array; feet: HerToes[]; owner: Int8Array; toe: Int8Array; split: { cut: number; filled: number; holes: number; open: number } } {
  const n = pos.length / 3, nrm = normal ?? vertexNormals(pos, index);
  const feet = [findToes(pos, index, toeFrame(joints.toesL, joints.ankleL, 1)), findToes(pos, index, toeFrame(joints.toesR, joints.ankleR, -1))];
  const split = splitToes(pos, index, feet, nrm);
  if (split.cut === 0 || split.open > 0) throw new Error(`herDrawnToes: her toes could not be cut apart (${split.cut} cut, ${split.open} edges open)`);
  const T = split.tris.length / 3, first = (T - split.filled) * 3, all = Array.from(split.tris), herPart = all.slice(0, first), closing = all.slice(first);
  const place = toeShapes(pos, split.owner, feet), round = roundFills(pos, closing, herPart, split.owner, (f, p) => place(f, [p[0], p[1], p[2]]));
  if (round.base !== n) throw new Error(`herDrawnToes: the closing's own points start at ${round.base}, not after her ${n}`);
  const N = n + round.count, out = new Float32Array(N * 3), fl = new Float32Array(N), toe = new Int8Array(N);
  out.set(pos); for (let i = 0; i < n; i++) { fl[i] = limb[i]; toe[i] = split.owner[i]; }
  for (let k = 0; k < round.count; k++) {
    for (let j = 0; j < 3; j++) for (let c = 0; c < 3; c++) out[(n + k) * 3 + c] += round.bary[k * 3 + j] * pos[round.parents[k * 3 + j] * 3 + c];
    for (let c = 0; c < 3; c++) out[(n + k) * 3 + c] += round.offset[k * 3 + c];
    fl[n + k] = -1; toe[n + k] = split.owner[round.parents[k * 3]];
  }
  const tris = Uint32Array.from([...herPart, ...round.tris]);
  evenClefts(out, tris, n, OWN_TOE_CLEFT);
  return { pos: out, index: tris, limb: fl, normal: vertexNormals(out, tris), feet, owner: split.owner, toe, split: { cut: split.cut, filled: split.filled, holes: split.holes, open: split.open } };
}
