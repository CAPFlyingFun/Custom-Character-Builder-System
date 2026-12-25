/**
 * WHERE OUR BODY'S NORMAL MAP IS LAID FLAT: what her raised arms stretch (`bodyFile.mts` reads it).
 *
 *   npx tsx scripts/ownSkin/armpitFlat.mts --shaped <b64> --tpose <b64> [--body <glb>] [--out <lay>/own-armpit-flat.bin]
 *
 * In T-POSE our body's skin under each arm streaked where her own Meshy skin is smooth; MEASURED in the room 2026-12-24
 * (her pictures one at a time, our body, T-POSE): with its normal map off, smooth; with its colour off, the streaks. Our
 * skin spans her armpit's hollow, and its normal map has her hollow baked in it, which her raised arm draws out over our
 * stretched triangles (the game skins' armpits did the same: `evenWeights.ts` `patchGameBlur`). So where T-POSE draws our
 * triangles out, the normal map is laid flat (`bodyFile.mts`).
 *
 * Its two readings are the room's (`bodyPoints('shaped')` standing, `bodyPoints('posed')` in T-POSE, our body worn: base64
 * Float32, a point of our body file's each). Each point's share: the most any of its triangles' edges is drawn out or in
 * (T-POSE against her shape, the shape's units scaled to metres by the edges' median), through `FLAT.stretch`, the most of
 * its neighbours' within `FLAT.grow` rings, evened `FLAT.even` times. A Float32 a point of our body file, after 'OAF1' and
 * the count. GAME TUNING: `FLAT`.
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { gltfIo } from '../preview/body.mjs';

export const FLAT = Object.freeze({ stretch: [1.6, 2.6] as const, grow: 3, even: 4 });
const arg = (name: string, fallback: string) => { const i = process.argv.indexOf(`--${name}`); return i > 0 ? process.argv[i + 1] : fallback; };
const BODY = arg('body', 'public/models/sarah-own-body.glb'), OUT = arg('out', '/home/claude/scratch/fine/full18/own-armpit-flat.bin');
const read = (f: string) => { let s = readFileSync(f, 'utf8').trim(); if (s.startsWith('"')) s = JSON.parse(s); const b = Buffer.from(s, 'base64'); return new Float32Array(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength)); };
const A = read(arg('shaped', '')), POSED = arg('tpose', '').split(',').filter(Boolean).map(read), B = POSED[0];

const io = await gltfIo(), doc = await io.read(BODY);
let prim: ReturnType<ReturnType<ReturnType<typeof doc.getRoot>['listMeshes']>[number]['listPrimitives']>[number] | null = null;
for (const m of doc.getRoot().listMeshes()) for (const p of m.listPrimitives()) if ((p.getAttribute('POSITION')?.getCount() ?? 0) > (prim?.getAttribute('POSITION')?.getCount() ?? 0)) prim = p;
const idx = prim!.getIndices()!.getArray() as Uint32Array, n = prim!.getAttribute('POSITION')!.getCount();
for (const P of POSED) if (A.length !== n * 3 || P.length !== n * 3) throw new Error(`armpitFlat: readings of ${A.length / 3} and ${P.length / 3} points, the body ${n}`);
const len = (P: Float32Array, a: number, b: number) => Math.hypot(P[a * 3] - P[b * 3], P[a * 3 + 1] - P[b * 3 + 1], P[a * 3 + 2] - P[b * 3 + 2]);
const scaleOf = (P: Float32Array) => { const r: number[] = []; for (let t = 0; t < idx.length; t += 300) r.push(len(P, idx[t], idx[t + 1]) / Math.max(1e-9, len(A, idx[t], idx[t + 1]))); r.sort((x, y) => x - y); return r[r.length >> 1]; };
const scales = POSED.map(scaleOf), scale = scales[0];

// each point's most stretched edge, and its neighbours (points at one place as one: our drawn copies)
const key = new Map<string, number>(), rep = new Int32Array(n);
for (let i = 0; i < n; i++) { const k = `${B[i * 3].toFixed(6)},${B[i * 3 + 1].toFixed(6)},${B[i * 3 + 2].toFixed(6)}`; const r = key.get(k); rep[i] = r ?? i; if (r === undefined) key.set(k, i); }
const most = new Float32Array(n), nb: Set<number>[] = Array.from({ length: n }, () => new Set());
for (let t = 0; t < idx.length; t += 3) {
  const v = [rep[idx[t]], rep[idx[t + 1]], rep[idx[t + 2]]];
  let s = 1;
  for (let e = 0; e < 3; e++) { const a = v[e], b = v[(e + 1) % 3]; nb[a].add(b); nb[b].add(a);
    for (let k = 0; k < POSED.length; k++) { const la = len(A, a, b) * scales[k], lb = len(POSED[k], a, b); if (la > 1e-6 && lb > 1e-6) s = Math.max(s, lb / la, la / lb); } }
  for (const x of v) most[x] = Math.max(most[x], s);
}
const smooth = (lo: number, hi: number, x: number) => { const t = Math.min(1, Math.max(0, (x - lo) / (hi - lo))); return t * t * (3 - 2 * t); };
let share = Float32Array.from(most, (s) => smooth(FLAT.stretch[0], FLAT.stretch[1], s));
for (let r = 0; r < FLAT.grow; r++) { const next = share.slice(); for (let i = 0; i < n; i++) if (rep[i] === i) for (const j of nb[i]) next[i] = Math.max(next[i], share[j]); share = next; }
for (let r = 0; r < FLAT.even; r++) { const next = share.slice(); for (let i = 0; i < n; i++) if (rep[i] === i && nb[i].size) { let s = 0; for (const j of nb[i]) s += share[j]; next[i] = 0.5 * share[i] + (0.5 * s) / nb[i].size; } share = next; }
for (let i = 0; i < n; i++) share[i] = share[rep[i]];
const out = Buffer.alloc(8 + n * 4); out.write('OAF1', 0, 'latin1'); out.writeUInt32LE(n, 4);
Buffer.from(share.buffer).copy(out, 8);
writeFileSync(OUT, out);
const over = (x: number) => share.reduce((c, v) => c + (v > x ? 1 : 0), 0);
console.log(`wrote ${OUT}: ${n} points (her shape's units x${scale.toFixed(5)}); laid flat over half ${over(0.5)}, any ${over(0.01)}; its most stretched edge ${most.reduce((m, x) => Math.max(m, x), 0).toFixed(2)}`);
