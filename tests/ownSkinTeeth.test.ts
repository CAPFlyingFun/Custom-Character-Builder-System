/**
 * Our own skin's teeth and tongue (`teeth.ts`): each a closed shell of quads facing out, laid about the room's seam of her lips,
 * no tooth in another, her lower teeth under her upper teeth's edges, her tongue behind and under her lower teeth and in no tooth.
 */
import { describe, expect, it } from 'vitest';
import { HEAD_PLAN, OWN_PART, TRUNK_PLAN, trunkTemplate } from '../src/sarahlab/ownSkin/template';
import { layTeeth, type V3 } from '../src/sarahlab/ownSkin/teeth';
import { FACE_MOUTH } from '../src/sarahlab/faceRig';

const t = trunkTemplate({ ...TRUNK_PLAN, head: HEAD_PLAN });
const MO = HEAD_PLAN.mouth!, TP = MO.teeth!, GP = MO.tongue!;
const parts = { upper: OWN_PART.teethUpper, lower: OWN_PART.teethLower, tongue: OWN_PART.tongue };
const pos = new Float64Array(t.count * 3).fill(NaN);
layTeeth(t, parts, TP, GP, { y: FACE_MOUTH.seamY, z: FACE_MOUTH.seamZ }, (v, p) => pos.set(p, v * 3));
const P = (v: number): V3 => [pos[v * 3], pos[v * 3 + 1], pos[v * 3 + 2]];

/** each shell's quads (by its part and its tooth) */
const shellOf = (v: number) => (t.part[v] === OWN_PART.tongue ? 'tongue' : t.part[v] === OWN_PART.teethUpper || t.part[v] === OWN_PART.teethLower ? `${t.part[v]}:${Math.floor(t.ring[v] / TP.rings)}` : null);
const shells = new Map<string, number[][]>();
for (let q = 0; q < t.quads.length; q += 4) {
  const four = Array.from(t.quads.subarray(q, q + 4)), s = shellOf(four[0]);
  if (!s) continue;
  expect(four.every((v) => shellOf(v) === s)).toBe(true);
  if (!shells.has(s)) shells.set(s, []);
  shells.get(s)!.push(four);
}
const tris = (quads: number[][]) => quads.flatMap(([a, b, c, d]) => [[a, b, c], [a, c, d]]);
const volume = (quads: number[][]) => tris(quads).reduce((s, [a, b, c]) => { const A = P(a), B = P(b), C = P(c); return s + (A[0] * (B[1] * C[2] - B[2] * C[1]) - A[1] * (B[0] * C[2] - B[2] * C[0]) + A[2] * (B[0] * C[1] - B[1] * C[0])) / 6; }, 0);
/** a point inside a closed shell: a ray's crossings odd */
function inside(p: V3, quads: number[][]) {
  const d: V3 = [0.5773, 0.6123, 0.5401]; let n = 0;
  for (const [a, b, c] of tris(quads)) {
    const A = P(a), B = P(b), C = P(c), e1 = [B[0] - A[0], B[1] - A[1], B[2] - A[2]], e2 = [C[0] - A[0], C[1] - A[1], C[2] - A[2]];
    const h = [d[1] * e2[2] - d[2] * e2[1], d[2] * e2[0] - d[0] * e2[2], d[0] * e2[1] - d[1] * e2[0]], det = e1[0] * h[0] + e1[1] * h[1] + e1[2] * h[2];
    if (Math.abs(det) < 1e-18) continue;
    const s = [p[0] - A[0], p[1] - A[1], p[2] - A[2]], u = (s[0] * h[0] + s[1] * h[1] + s[2] * h[2]) / det; if (u < 0 || u > 1) continue;
    const q = [s[1] * e1[2] - s[2] * e1[1], s[2] * e1[0] - s[0] * e1[2], s[0] * e1[1] - s[1] * e1[0]], w = (d[0] * q[0] + d[1] * q[1] + d[2] * q[2]) / det; if (w < 0 || u + w > 1) continue;
    if ((e2[0] * q[0] + e2[1] * q[1] + e2[2] * q[2]) / det > 0) n++;
  }
  return n % 2 === 1;
}

describe('our own skin: her teeth and her tongue', () => {
  it('builds twenty teeth and a tongue, each a closed shell of quads', () => {
    expect(t.part.filter((p) => p === OWN_PART.teethUpper).length).toBe(2 * TP.perSide * TP.rings * TP.around);
    expect(t.part.filter((p) => p === OWN_PART.teethLower).length).toBe(2 * TP.perSide * TP.rings * TP.around);
    expect(t.part.filter((p) => p === OWN_PART.tongue).length).toBe(GP.rings * GP.around);
    expect(shells.size).toBe(4 * TP.perSide + 1);
    for (const quads of shells.values()) {
      // each edge once each way round
      const edges = new Map<string, number>();
      for (const f of quads) for (let k = 0; k < 4; k++) { const key = `${f[k]}>${f[(k + 1) % 4]}`; edges.set(key, (edges.get(key) ?? 0) + 1); }
      for (const [key, n] of edges) { expect(n).toBe(1); const [a, b] = key.split('>'); expect(edges.get(`${b}>${a}`)).toBe(1); }
    }
  });

  it('lays each facing out, no tooth in another, her tongue in none', () => {
    for (let v = 0; v < t.count; v++) if (shellOf(v)) expect(Number.isFinite(pos[v * 3])).toBe(true);
    const list = [...shells.entries()];
    for (const [, quads] of list) expect(volume(quads)).toBeGreaterThan(0);
    const pointsOf = (name: string) => [...new Set(shells.get(name)!.flat())];
    for (const [a, qa] of list) for (const [b] of list) if (a !== b) for (const v of pointsOf(b)) if (inside(P(v), qa)) expect(`${b} point ${v} in ${a}`).toBe('');
  });

  it('bites as a mouth does: her lower incisors behind her upper ones and over their edges, her tongue behind her lower teeth', () => {
    let upperLow = Infinity, lowerTop = -Infinity, lowerFront = -Infinity, upperFront = -Infinity, tongueFront = -Infinity;
    for (let v = 0; v < t.count; v++) {
      const mid = Math.abs(pos[v * 3]) < 0.004;
      if (t.part[v] === OWN_PART.teethUpper && mid) { upperLow = Math.min(upperLow, pos[v * 3 + 1]); upperFront = Math.max(upperFront, pos[v * 3 + 2]); }
      if (t.part[v] === OWN_PART.teethLower && mid) { lowerTop = Math.max(lowerTop, pos[v * 3 + 1]); lowerFront = Math.max(lowerFront, pos[v * 3 + 2]); }
      if (t.part[v] === OWN_PART.tongue) tongueFront = Math.max(tongueFront, pos[v * 3 + 2]);
    }
    expect(lowerTop - upperLow).toBeGreaterThan(0.0015);
    expect(lowerFront).toBeLessThan(upperFront - 0.002);
    expect(tongueFront).toBeLessThan(lowerFront - 0.004);
    // all of it behind her lips' seam
    expect(upperFront).toBeLessThan(FACE_MOUTH.seamZ - 0.005);
  });

  it('crosses no shell with another: no edge of one through a triangle of the other', () => {
    const list = [...shells.entries()].map(([name, quads]) => {
      const pts = [...new Set(quads.flat())], lo = [0, 1, 2].map((k) => Math.min(...pts.map((v) => pos[v * 3 + k]))), hi = [0, 1, 2].map((k) => Math.max(...pts.map((v) => pos[v * 3 + k])));
      const edges = new Set<string>(); for (const f of quads) for (let k = 0; k < 4; k++) { const a = f[k], b = f[(k + 1) % 4]; edges.add(a < b ? `${a},${b}` : `${b},${a}`); }
      return { name, tris: tris(quads), edges: [...edges].map((e) => e.split(',').map(Number)), lo, hi };
    });
    const crossing = (p: V3, q: V3, [a, b, c]: number[]) => {
      const A = P(a), B = P(b), C = P(c), d = [q[0] - p[0], q[1] - p[1], q[2] - p[2]], e1 = [B[0] - A[0], B[1] - A[1], B[2] - A[2]], e2 = [C[0] - A[0], C[1] - A[1], C[2] - A[2]];
      const h = [d[1] * e2[2] - d[2] * e2[1], d[2] * e2[0] - d[0] * e2[2], d[0] * e2[1] - d[1] * e2[0]], det = e1[0] * h[0] + e1[1] * h[1] + e1[2] * h[2];
      if (Math.abs(det) < 1e-18) return false;
      const s = [p[0] - A[0], p[1] - A[1], p[2] - A[2]], u = (s[0] * h[0] + s[1] * h[1] + s[2] * h[2]) / det; if (u < 0 || u > 1) return false;
      const r = [s[1] * e1[2] - s[2] * e1[1], s[2] * e1[0] - s[0] * e1[2], s[0] * e1[1] - s[1] * e1[0]], w = (d[0] * r[0] + d[1] * r[1] + d[2] * r[2]) / det; if (w < 0 || u + w > 1) return false;
      const f = (e2[0] * r[0] + e2[1] * r[1] + e2[2] * r[2]) / det; return f >= 0 && f <= 1;
    };
    const near = (a: (typeof list)[number], b: (typeof list)[number]) => [0, 1, 2].every((k) => a.lo[k] <= b.hi[k] && b.lo[k] <= a.hi[k]);
    const found: string[] = [];
    for (const a of list) for (const b of list) if (a !== b && near(a, b)) for (const [x, y] of a.edges) for (const tri of b.tris) if (crossing(P(x), P(y), tri)) { found.push(`${a.name} edge ${x}-${y} through ${b.name}`); break; }
    expect(found.slice(0, 5)).toEqual([]);
  });
});
