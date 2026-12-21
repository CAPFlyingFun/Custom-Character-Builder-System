/**
 * OUR OWN SKIN POSED, AND WHAT A POSE DOES TO A SKIN. `linearSkin` carries points by four bones a point (the room's
 * skinning, done on the CPU: each bone's turn about its rest joint, then its joint's place); `skinStrain` reads a skin in a
 * pose against the same skin at rest -- each edge's length against its rest length, and its FOLDS (two triangles across an
 * edge turned more than 120 degrees from each other where at rest they were not). `scripts/ownSkin/posed.mts` reads both
 * over her and over ours. Pure.
 */
import { qRotate } from '../../actor/bodyAngles';
import type { BindJoint } from '../../actor/humanRig';

type Q = Parameters<typeof qRotate>[0];

/** Points skinned by four bones a point: `acc` each bone's turn, `at` its joint's place (`poseChain`), `bind` its rest joint. */
export function linearSkin(src: ArrayLike<number>, joints: ArrayLike<number>, weights: ArrayLike<number>, bind: readonly BindJoint[], acc: readonly Q[], at: readonly (readonly number[])[]): Float32Array {
  const n = src.length / 3, out = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) {
    let x = 0, y = 0, z = 0;
    for (let k = 0; k < 4; k++) {
      const w = weights[i * 4 + k]; if (!w) continue;
      const b = joints[i * 4 + k], r = qRotate(acc[b], [src[i * 3] - bind[b].x, src[i * 3 + 1] - bind[b].y, src[i * 3 + 2] - bind[b].z]);
      x += w * (at[b][0] + r[0]); y += w * (at[b][1] + r[1]); z += w * (at[b][2] + r[2]);
    }
    out[i * 3] = x; out[i * 3 + 1] = y; out[i * 3 + 2] = z;
  }
  return out;
}

export interface Strain {
  /** edges read, and their length posed over at rest: 1st, 50th, 99th percentile and the most */
  readonly edges: number; readonly p1: number; readonly p50: number; readonly p99: number; readonly max: number;
  /** edges more than half again as long, and under 0.6 of their length */
  readonly over15: number; readonly under6: number;
  /** folds made by the pose, and a point of each */
  readonly folds: number; readonly foldAt: readonly number[];
  /** each fold's edge */
  readonly foldEdge?: readonly (readonly [number, number])[];
}

const facing = (P: ArrayLike<number>, I: ArrayLike<number>, t: number): [number, number, number] => {
  const a = I[t * 3] * 3, b = I[t * 3 + 1] * 3, c = I[t * 3 + 2] * 3;
  const ux = P[b] - P[a], uy = P[b + 1] - P[a + 1], uz = P[b + 2] - P[a + 2], vx = P[c] - P[a], vy = P[c + 1] - P[a + 1], vz = P[c + 2] - P[a + 2];
  const x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx, l = Math.hypot(x, y, z) || 1;
  return [x / l, y / l, z / l];
};

/** A skin `now` against itself at `rest`, over the triangles `keep` lets in. */
export function skinStrain(rest: ArrayLike<number>, now: ArrayLike<number>, index: ArrayLike<number>, keep: (t: number) => boolean = () => true): Strain {
  const edges = new Map<number, number[]>(), n = rest.length / 3;
  for (let t = 0; t < index.length / 3; t++) {
    if (!keep(t)) continue;
    for (let k = 0; k < 3; k++) {
      const a = index[t * 3 + k], b = index[t * 3 + ((k + 1) % 3)], key = a < b ? a * n + b : b * n + a;
      const list = edges.get(key); if (list) list.push(t); else edges.set(key, [t]);
    }
  }
  const ratios: number[] = [], foldAt: number[] = [], foldEdge: [number, number][] = [];
  for (const [key, ts] of edges) {
    const a = Math.floor(key / n), b = key - a * n;
    const L0 = Math.hypot(rest[a * 3] - rest[b * 3], rest[a * 3 + 1] - rest[b * 3 + 1], rest[a * 3 + 2] - rest[b * 3 + 2]);
    const L = Math.hypot(now[a * 3] - now[b * 3], now[a * 3 + 1] - now[b * 3 + 1], now[a * 3 + 2] - now[b * 3 + 2]);
    if (L0 > 1e-6) ratios.push(L / L0);
    if (ts.length === 2) {
      const n0 = facing(now, index, ts[0]), n1 = facing(now, index, ts[1]), r0 = facing(rest, index, ts[0]), r1 = facing(rest, index, ts[1]);
      if (n0[0] * n1[0] + n0[1] * n1[1] + n0[2] * n1[2] < -0.5 && r0[0] * r1[0] + r0[1] * r1[1] + r0[2] * r1[2] > -0.5) { foldAt.push(a); foldEdge.push([a, b]); }
    }
  }
  ratios.sort((x, y) => x - y);
  const q = (f: number) => ratios[Math.min(ratios.length - 1, Math.floor(f * ratios.length))] ?? 1;
  return {
    edges: ratios.length, p1: q(0.01), p50: q(0.5), p99: q(0.99), max: ratios[ratios.length - 1] ?? 1,
    over15: ratios.filter((r) => r > 1.5).length, under6: ratios.filter((r) => r < 0.6).length, folds: foldAt.length, foldAt, foldEdge,
  };
}
