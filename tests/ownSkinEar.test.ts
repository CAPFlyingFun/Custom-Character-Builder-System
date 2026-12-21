/**
 * OUR OWN SKIN'S EARS (`ear.ts` `layEar`, `shortestHandle`; `template.ts` `HeadPlan.ear`): an ear laid inside a loop on a
 * stand-in for her (a sheet facing her left with a dome on it where her concha is) -- every ring, band and the grid over the
 * floor of her concha as many points as the template has, every point on her skin, the flat with no triangle turned over and
 * no column going back -- and a handle found in a patch of skin with one, none in a sheet.
 */
import { describe, expect, it } from 'vitest';
import { earGrid, layEar, OWN_EAR, shortestHandle } from '../src/sarahlab/ownSkin/ear';
import { HEAD_PLAN, OWN_PART, TRUNK_PLAN, headBlocks, trunkTemplate } from '../src/sarahlab/ownSkin/template';
import { vertexNormals } from '../src/sarahlab/gameSkin/link';

type V3 = [number, number, number];
const [cy, cz] = [OWN_EAR.centre[1], OWN_EAR.centre[2]];
// her side, a sheet at x 0.05 with a dome 1 cm high and 2 cm across where her concha's floor is
const surfaceX = (y: number, z: number) => 0.05 + 0.01 * Math.exp(-(((y - cy) / 0.012) ** 2) - ((z - cz) / 0.012) ** 2);
function sheet(n = 90): { pos: Float32Array; index: Uint32Array; normal: Float32Array } {
  const pos: number[] = [], index: number[] = [], y0 = 1.49, y1 = 1.66, z0 = -0.17, z1 = -0.02;
  for (let j = 0; j <= n; j++) for (let i = 0; i <= n; i++) { const y = y0 + ((y1 - y0) * j) / n, z = z0 + ((z1 - z0) * i) / n; pos.push(surfaceX(y, z), y, z); }
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const a = j * (n + 1) + i, b = a + 1, c = a + n + 2, d = a + n + 1; index.push(a, c, b, a, d, c); }
  const P = Float32Array.from(pos), I = Uint32Array.from(index);
  return { pos: P, index: I, normal: vertexNormals(P, I) };
}
// the template's walk round a block 16 columns by 24 rings: along its bottom (back from her front), up its back, along its top,
// down its front
function loopOf(): V3[] {
  const a = 16, h = 24, yb = 1.53, yt = 1.61, zf = -0.05, zb = -0.13, out: V3[] = [];
  const at = (u: number, v: number): V3 => { const y = yb + (yt - yb) * v, z = zf + (zb - zf) * u; return [surfaceX(y, z), y, z]; };
  for (let i = 0; i < a; i++) out.push(at(i / a, 0)); for (let j = 0; j < h; j++) out.push(at(1, j / h)); for (let i = a; i > 0; i--) out.push(at(i / a, 1)); for (let j = h; j > 0; j--) out.push(at(0, j / h));
  return out;
}

describe('our own skin: her ears', () => {
  it('lays an ear inside its loop: as many points as the template has, every one on her, nothing turned over', () => {
    const E = HEAD_PLAN.ear!, s = sheet(), loop = loopOf(), M = loop.length;
    const laid = layEar(loop, s, 1, { outer: E.outer, half: E.half, quarter: E.quarter, cols: 4, rows: 6 });
    expect(laid.rings.map((r) => r.length)).toEqual([...new Array(E.outer).fill(M), ...new Array(E.half).fill(M / 2), ...new Array(E.quarter).fill(M / 4)]);
    expect(laid.bands.map((b) => b.length)).toEqual([(3 * M) / 4, (3 * M) / 8]);
    expect(laid.core.map((r) => r.length)).toEqual([3, 3, 3, 3, 3]);
    expect(laid.turned).toBe(0);
    expect(laid.backward).toBe(0);
    expect(laid.handles).toBe(0);
    // on her: within a hair of the sheet (its triangles are 2 mm across the dome)
    for (const p of [...laid.rings.flat(), ...laid.bands.flat(), ...laid.core.flat()]) expect(Math.abs(p[0] - surfaceX(p[1], p[2]))).toBeLessThan(0.0005);
    // the rings go in toward the floor of her concha: each ring's mean nearer it than the last's
    const far = (r: V3[]) => r.reduce((t, p) => t + Math.hypot(p[1] - cy, p[2] - cz), 0) / r.length;
    for (let k = 1; k < laid.rings.length; k++) expect(far(laid.rings[k])).toBeLessThan(far(laid.rings[k - 1]));
  });

  it('finds a handle in a patch of skin with one, and none in a sheet', () => {
    // a torus (a ring 4 cm round its middle, its tube 1 cm across) with one quad taken out: one edge, one handle
    const U = 24, W = 12, pos: number[] = [], T: number[] = [];
    for (let i = 0; i < U; i++) for (let j = 0; j < W; j++) { const u = (2 * Math.PI * i) / U, w = (2 * Math.PI * j) / W, r = 0.02 + 0.005 * Math.cos(w); pos.push(r * Math.cos(u), 0.005 * Math.sin(w), r * Math.sin(u)); }
    const id = (i: number, j: number) => ((i + U) % U) * W + ((j + W) % W);
    for (let i = 0; i < U; i++) for (let j = 0; j < W; j++) { if (i === 0 && j === 0) continue; T.push(id(i, j), id(i + 1, j), id(i + 1, j + 1), id(i, j), id(i + 1, j + 1), id(i, j + 1)); }
    const cyc = shortestHandle(T, pos);
    expect(cyc).not.toBeNull();
    expect(cyc!.length).toBeGreaterThan(3);
    const s = sheet(20);
    expect(shortestHandle(Array.from(s.index), s.pos)).toBeNull();
  });

  it('numbers an ear\'s points and quads as the template has them (`earGrid`, which its evening walks)', () => {
    const E = HEAD_PLAN.ear!, t = trunkTemplate({ ...TRUNK_PLAN, head: HEAD_PLAN }), F = t.plan.columns * 2;
    for (const b of headBlocks(HEAD_PLAN, F).filter((x) => x.ear)) {
      const a = b.c1 - b.c0, h = b.r1 - b.r0, loop: string[] = [], md = (i: number) => ((i % F) + F) % F;
      for (let i = b.c0; i < b.c1; i++) loop.push(`${b.r0}:${md(i)}`); for (let r = b.r0; r < b.r1; r++) loop.push(`${r}:${md(b.c1)}`);
      for (let i = b.c1; i > b.c0; i--) loop.push(`${b.r1}:${md(i)}`); for (let r = b.r1; r > b.r0; r--) loop.push(`${r}:${md(b.c0)}`);
      const M = loop.length, g = earGrid(M, { outer: E.outer, half: E.half, quarter: E.quarter, cols: a / 4, rows: h / 4 });
      const local = (v: number) => {
        if (t.part[v] === OWN_PART.head) { const i = loop.indexOf(`${t.ring[v]}:${t.col[v]}`); if (i < 0) throw new Error('not on the loop'); return i; }
        const k = t.ring[v], i = t.col[v];
        return k > 100 ? g.core[k - 101][i - 1] : k < 0 ? g.mids[-1 - k][i] : g.rings[k - 1][i];
      };
      const canon = (q: number[]) => { const m = q.indexOf(Math.min(...q)); return q.slice(m).concat(q.slice(0, m)).join(','); };
      const fromTemplate: string[] = [];
      for (let q = 0; q < t.quads.length / 4; q++) { const f = Array.from(t.quads.subarray(q * 4, q * 4 + 4)); if (f.some((v) => t.part[v] === b.part)) fromTemplate.push(canon(f.map(local))); }
      const fromGrid: string[] = []; for (let q = 0; q < g.quads.length; q += 4) fromGrid.push(canon(g.quads.slice(q, q + 4)));
      expect(fromGrid.sort()).toEqual(fromTemplate.sort());
      expect(g.count - M).toBe(t.part.filter((p) => p === b.part).length);
    }
  });

  it('numbers a nostril\'s points and quads as the template has them (a cup halved once)', () => {
    const NS = HEAD_PLAN.nostril!, t = trunkTemplate({ ...TRUNK_PLAN, head: HEAD_PLAN }), nose = headBlocks(HEAD_PLAN, t.plan.columns * 2).find((b) => b.part === OWN_PART.nose)!;
    const A2 = 2 * (nose.c1 - nose.c0), [j0, j1] = NS.rows;
    for (const [part, i0, i1] of [[OWN_PART.nostrilL, NS.cols[0], NS.cols[1]], [OWN_PART.nostrilR, A2 - NS.cols[1], A2 - NS.cols[0]]] as const) {
      const loop: string[] = [];
      for (let i = i0; i < i1; i++) loop.push(`${j0}:${i}`); for (let j = j0; j < j1; j++) loop.push(`${j}:${i1}`);
      for (let i = i1; i > i0; i--) loop.push(`${j1}:${i}`); for (let j = j1; j > j0; j--) loop.push(`${j}:${i0}`);
      const M = loop.length, g = earGrid(M, { outer: NS.outer, half: NS.half, quarter: NS.quarter, cols: (i1 - i0) / 2, rows: (j1 - j0) / 2 });
      const local = (v: number) => {
        if (t.part[v] === OWN_PART.nose) { const i = loop.indexOf(`${t.ring[v]}:${t.col[v]}`); if (i < 0) throw new Error('not on the loop'); return i; }
        const k = t.ring[v], i = t.col[v];
        return k > 100 ? g.core[k - 101][i - 1] : k < 0 ? g.mids[-1 - k][i] : g.rings[k - 1][i];
      };
      const canon = (q: number[]) => { const m = q.indexOf(Math.min(...q)); return q.slice(m).concat(q.slice(0, m)).join(','); };
      const fromTemplate: string[] = [];
      for (let q = 0; q < t.quads.length / 4; q++) { const f = Array.from(t.quads.subarray(q * 4, q * 4 + 4)); if (f.some((v) => t.part[v] === part)) fromTemplate.push(canon(f.map(local))); }
      const fromGrid: string[] = []; for (let q = 0; q < g.quads.length; q += 4) fromGrid.push(canon(g.quads.slice(q, q + 4)));
      expect(fromGrid.sort()).toEqual(fromTemplate.sort());
    }
  });
});
