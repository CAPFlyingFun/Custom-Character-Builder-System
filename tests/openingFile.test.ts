/**
 * HER OPENING IN A GAME'S FILE (gameSkin/openingFile.ts): the game skin's picture see-through in the region round her
 * opening (and the fallback, its triangles there left out), and the patch -- her own skin there and past it, laid out in
 * one piece, sunk under the game skin where both are drawn. On stand-ins for her hips: a tube round the middle her cleft
 * runs round (so the region's own frame unrolls it), a game skin of coarser chords over it, a sheet folded over itself as
 * the walls of the cleft of her buttocks are, a slit as her split is.
 */
import { describe, expect, it } from 'vitest';
import { cutInside, holeDepth, OPENING_FILE, patchLayout, patchMargin, patchOf, regionAlpha, restFrame, sinkBand } from '../src/sarahlab/gameSkin/openingFile';
import { HOLE_MIDDLE, holeFrame, inOpeningHole, OPENING_HOLE, openingHole, type OpeningHole } from '../src/sarahlab/gameSkin/openingHole';
import { SurfaceGrid } from '../src/sarahlab/gameSkin/surfaceGrid';
import { vertexNormals } from '../src/sarahlab/gameSkin/link';

const centre = { y: 0.85, z: -0.03 };
/** a place round the middle her cleft runs round: across her, an angle from her cleft's middle, out from it */
const at = (x: number, angDeg: number, r: number): [number, number, number] => { const a = HOLE_MIDDLE + (angDeg * Math.PI) / 180; return [x, centre.y - r * Math.cos(a), centre.z + r * Math.sin(a)]; };
const span = (from: number, to: number, n: number) => Array.from({ length: n }, (_, i) => from + ((to - from) * i) / (n - 1));

/** A grid of her skin round the middle: columns across her (`xs`), rows round her (`angs`), its triangles facing out. */
function sheet(xs: number[], angs: number[], r: (x: number, ang: number, i: number, j: number) => number = () => 0.05, place: (x: number, ang: number, i: number, j: number) => [number, number, number] = (x, a, i, j) => at(x, a, r(x, a, i, j))) {
  const rest: number[] = [], index: number[] = [], C = xs.length, R = angs.length;
  for (let j = 0; j < R; j++) for (let i = 0; i < C; i++) rest.push(...place(xs[i], angs[j], i, j));
  for (let j = 0; j + 1 < R; j++) for (let i = 0; i + 1 < C; i++) { const a = j * C + i; index.push(a, a + 1, a + C, a + 1, a + C + 1, a + C); }
  // (facing out from the middle: its first triangle tells which way it is wound)
  const n = vertexNormals(rest, index), p = rest.slice(0, 3), radial = [0, p[1] - centre.y, p[2] - centre.z];
  if (n[0] * radial[0] + n[1] * radial[1] + n[2] * radial[2] < 0) for (let t = 0; t < index.length; t += 3) [index[t + 1], index[t + 2]] = [index[t + 2], index[t + 1]];
  return { rest: Float64Array.from(rest), index: Uint32Array.from(index), normal: vertexNormals(rest, index), C, R };
}
/** The region round an "area" of it: its triangles across her within `x` and round her within `ang` degrees. */
function holeOf(s: { rest: ArrayLike<number>; index: ArrayLike<number> }, x = 0.04, ang = 40): OpeningHole {
  const area: number[] = [];
  for (let t = 0; t < s.index.length; t += 3) {
    const c = [s.index[t], s.index[t + 1], s.index[t + 2]];
    if (c.every((v) => { const f = holeFrame(s.rest[v * 3], s.rest[v * 3 + 1], s.rest[v * 3 + 2], centre); return Math.abs(f[0]) <= x + 1e-9 && Math.abs(f[1]) <= (0.048 * ang * Math.PI) / 180 + 1e-9; })) area.push(...c);
  }
  return openingHole(s.rest, area, centre)!;
}
const rng = (seed: number) => () => { seed = (seed * 1103515245 + 12345) & 0x7fffffff; return seed / 0x7fffffff; };

describe('her opening in a game\'s file: the region, told as a distance and in her rest frame', () => {
  const tube = sheet(span(-0.12, 0.12, 25), span(-120, 120, 25)), hole = holeOf(tube);

  it('how far inside the region a place is, is the region\'s own test as a distance', () => {
    const r = rng(3);
    for (let k = 0; k < 4000; k++) {
      const p = at(-0.15 + 0.3 * r(), -170 + 340 * r(), 0.005 + 0.25 * r()), d = holeDepth(hole, p[0], p[1], p[2]);
      for (const grow of [0, 0.01, -0.01, 0.03]) if (Math.abs(d + grow) > 1e-9) expect(inOpeningHole(hole, p[0], p[1], p[2], grow)).toBe(d > -grow);
    }
  });

  it('takes the room\'s own numbers (her mesh\'s units) into her rest frame by a column-major matrix', () => {
    // (her geometry's units to her rest metres: faceRig.ts FACE_REST_SCALE and FACE_REST_OFFSET)
    const s = 0.89974678, m = [s, 0, 0, 0, 0, s, 0, 0, 0, 0, s, 0, 0, 0.8002533, -0.0340415, 1];
    const out = restFrame([1, 2, 3, -0.5, 0, 0.25], m);
    expect(Array.from(out)).toEqual([s * 1, s * 2 + 0.8002533, s * 3 - 0.0340415, -0.5 * s, 0.8002533, 0.25 * s - 0.0340415].map((v) => Math.fround(v)));
  });
});

describe('the game skin\'s picture see-through in the region (regionAlpha)', () => {
  // the tube in three of a picture's pieces, 4 px apart and off the pixels' own lines: her right half (A) and her left half
  // (B), cut apart down her middle, through the region; and between them (C) a piece of her far round her back, nowhere
  // near the region, packed against A's edge where A's edge is inside the region
  const size = 128, angs = span(-120, 120, 25), xs = span(-0.12, 0.12, 25);
  const pieces: { xs: number[]; angs: number[]; u: [number, number]; v: [number, number] }[] = [
    { xs: xs.slice(0, 13), angs, u: [4.3, 40.3], v: [4.3, 100.3] },
    { xs: span(-0.02, 0.02, 5), angs: span(150, 170, 5), u: [44.6, 60.6], v: [4.3, 100.3] },
    { xs: xs.slice(12), angs, u: [64.9, 100.9], v: [4.3, 100.3] },
  ];
  const rest: number[] = [], uv: number[] = [], index: number[] = [];
  for (const p of pieces) {
    const s = sheet(p.xs, p.angs), base = rest.length / 3;
    rest.push(...s.rest);
    for (let j = 0; j < s.R; j++) for (let i = 0; i < s.C; i++) uv.push((p.u[0] + ((p.u[1] - p.u[0]) * i) / (s.C - 1)) / size, (p.v[0] + ((p.v[1] - p.v[0]) * j) / (s.R - 1)) / size);
    for (const v of s.index) index.push(base + v);
  }
  const hole = holeOf(sheet(xs, angs));

  /** what a pixel should say, worked out the long way: every triangle near it tried at every pixel */
  const laidOut = Array.from({ length: index.length / 3 }, (_, t) => {
    const c = [index[t * 3], index[t * 3 + 1], index[t * 3 + 2]], X = c.map((v) => uv[v * 2] * size - 0.5), Y = c.map((v) => uv[v * 2 + 1] * size - 0.5);
    return { c, X, Y, x0: Math.min(...X), x1: Math.max(...X), y0: Math.min(...Y), y1: Math.max(...Y) };
  });
  function expected(grow: number): Uint8Array {
    const out = new Uint8Array(size * size).fill(255);
    for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
      let best = Infinity, say = 255;
      for (const { c, X, Y, x0, x1, y0, y1 } of laidOut) {
        if (x < x0 - grow - 1 || x > x1 + grow + 1 || y < y0 - grow - 1 || y > y1 + grow + 1) continue;
        const area = (X[1] - X[0]) * (Y[2] - Y[0]) - (Y[1] - Y[0]) * (X[2] - X[0]);
        let w = [((X[1] - x) * (Y[2] - y) - (Y[1] - y) * (X[2] - x)) / area, ((X[2] - x) * (Y[0] - y) - (Y[2] - y) * (X[0] - x)) / area, 0];
        w[2] = 1 - w[0] - w[1];
        let d = 0;
        if (Math.min(...w) < -1e-7) {
          if (!grow) continue;
          d = Infinity;
          for (let e = 0; e < 3; e++) {
            const a = e, b = (e + 1) % 3, ex = X[b] - X[a], ey = Y[b] - Y[a], tt = Math.min(1, Math.max(0, ((x - X[a]) * ex + (y - Y[a]) * ey) / (ex * ex + ey * ey)));
            const dd = Math.hypot(X[a] + tt * ex - x, Y[a] + tt * ey - y);
            if (dd < d) { d = dd; w = [0, 0, 0]; w[a] = 1 - tt; w[b] = tt; }
          }
          if (d > grow) continue;
        }
        if (d > best + 1e-6) continue;
        const q = [0, 1, 2].map((k) => w[0] * rest[c[0] * 3 + k] + w[1] * rest[c[1] * 3 + k] + w[2] * rest[c[2] * 3 + k]);
        const v = inOpeningHole(hole, q[0], q[1], q[2]) ? 0 : 255;
        if (d < best - 1e-6 || v === 255) { best = Math.min(best, d); say = v; }
      }
      out[y * size + x] = say;
    }
    return out;
  }
  /** a picture read as a graphics card reads it: the four pixels round a place, blended */
  const read = (a: Uint8Array, u: number, v: number) => {
    const x = u * size - 0.5, y = v * size - 0.5, x0 = Math.floor(x), y0 = Math.floor(y), fx = x - x0, fy = y - y0;
    const px = (i: number, j: number) => a[Math.min(size - 1, Math.max(0, j)) * size + Math.min(size - 1, Math.max(0, i))];
    return ((1 - fx) * (1 - fy) * px(x0, y0) + fx * (1 - fy) * px(x0 + 1, y0) + (1 - fx) * fy * px(x0, y0 + 1) + fx * fy * px(x0 + 1, y0 + 1)) / 255;
  };
  /** random places on its triangles: where they are on her (how far inside the region) and in the picture */
  function places(n: number) {
    const r = rng(11), out: { depth: number; u: number; v: number; piece: number }[] = [];
    const T = index.length / 3;
    for (let k = 0; k < n; k++) {
      const t = Math.floor(r() * T), c = [index[t * 3], index[t * 3 + 1], index[t * 3 + 2]];
      let a = r(), b = r(); if (a + b > 1) { a = 1 - a; b = 1 - b; } const w = [1 - a - b, a, b];
      const q = [0, 1, 2].map((k2) => w[0] * rest[c[0] * 3 + k2] + w[1] * rest[c[1] * 3 + k2] + w[2] * rest[c[2] * 3 + k2]);
      out.push({ depth: holeDepth(hole, q[0], q[1], q[2]), u: w[0] * uv[c[0] * 2] + w[1] * uv[c[1] * 2] + w[2] * uv[c[2] * 2], v: w[0] * uv[c[0] * 2 + 1] + w[1] * uv[c[1] * 2 + 1] + w[2] * uv[c[2] * 2 + 1], piece: c[0] < 325 ? 0 : c[0] < 350 ? 1 : 2 });
    }
    return out;
  }
  // (a pixel's width on her, at the most: across her 0.12 m over 36 px)
  const pixel = 0.12 / 36;

  it('clears exactly the pixels whose place on her rest skin is inside the region, and nothing outside it', () => {
    for (const grow of [0, OPENING_FILE.grow]) {
      const got = regionAlpha(uv, index, rest, hole, size, grow), want = expected(grow);
      let zeros = 0, wantZeros = 0, differ = 0;
      for (let q = 0; q < got.length; q++) { if (!got[q]) zeros++; if (!want[q]) wantZeros++; if (got[q] !== want[q]) differ++; expect(got[q] === 0 || got[q] === 255).toBe(true); }
      expect(differ).toBe(0);
      expect(zeros).toBe(wantZeros);
      expect(zeros).toBeGreaterThan(500);
    }
    // with nothing grown, a pixel no triangle covers is never cleared, and growing clears only such pixels
    const g0 = regionAlpha(uv, index, rest, hole, size, 0), g2 = regionAlpha(uv, index, rest, hole, size);
    const cov = new Uint8Array(size * size);
    for (const { X, Y, x0, x1, y0, y1 } of laidOut) {
      const area = (X[1] - X[0]) * (Y[2] - Y[0]) - (Y[1] - Y[0]) * (X[2] - X[0]);
      for (let y = Math.max(0, Math.floor(y0)); y <= Math.min(size - 1, Math.ceil(y1)); y++) for (let x = Math.max(0, Math.floor(x0)); x <= Math.min(size - 1, Math.ceil(x1)); x++) {
        const w0 = ((X[1] - x) * (Y[2] - y) - (Y[1] - y) * (X[2] - x)) / area, w1 = ((X[2] - x) * (Y[0] - y) - (Y[2] - y) * (X[0] - x)) / area;
        if (w0 >= -1e-9 && w1 >= -1e-9 && 1 - w0 - w1 >= -1e-9) cov[y * size + x] = 1;
      }
    }
    let grown = 0;
    for (let q = 0; q < g0.length; q++) {
      if (!cov[q]) expect(g0[q]).toBe(255);
      if (cov[q]) expect(g2[q]).toBe(g0[q]);
      else if (!g2[q]) grown++;
    }
    expect(grown).toBeGreaterThan(0);
  });

  it('read as a graphics card reads it: nothing drawn inside the region, even along a piece\'s edge, and nothing see-through outside it', () => {
    const g0 = regionAlpha(uv, index, rest, hole, size, 0), g2 = regionAlpha(uv, index, rest, hole, size);
    let inside = 0, outside = 0, ring0 = 0, ring2 = 0, holes0 = 0, holes2 = 0, nextDoor = 0;
    for (const p of places(60000)) {
      if (p.depth > 1.5 * pixel) { inside++; if (read(g0, p.u, p.v) >= 0.5) ring0++; if (read(g2, p.u, p.v) >= 0.5) ring2++; }
      else if (p.depth < -1.5 * pixel) { outside++; if (read(g0, p.u, p.v) < 0.5) holes0++; if (read(g2, p.u, p.v) < 0.5) holes2++; if (p.piece === 1) nextDoor++; }
    }
    expect(inside).toBeGreaterThan(5000);
    expect(outside).toBeGreaterThan(5000);
    expect(nextDoor).toBeGreaterThan(500);
    // with nothing grown, the pixels past the edge of her right half where it runs through the region are blended in
    expect(ring0).toBeGreaterThan(0);
    expect(ring2).toBe(0);
    // and the piece packed against that edge, and everything outside the region, are drawn whole
    expect(holes0).toBe(0);
    expect(holes2).toBe(0);
  });
});

describe('the fallback for a picture with no alpha (cutInside)', () => {
  const tube = sheet(span(-0.12, 0.12, 25), span(-120, 120, 25)), hole = holeOf(tube);
  const inside = (v: number, g = 0) => inOpeningHole(hole, tube.rest[v * 3], tube.rest[v * 3 + 1], tube.rest[v * 3 + 2], g);

  it('leaves out only the triangles wholly inside the region, and says how far the kept reach into it', () => {
    for (const shrink of [0, 0.01, -0.005]) {
      const c = cutInside(tube.index, tube.rest, hole, shrink), T = tube.index.length / 3;
      expect(c.removed + c.index.length / 3).toBe(T);
      expect(c.removed).toBeGreaterThan(0);
      // every kept triangle keeps a corner outside; every one left out had all three inside
      const kept = new Set<string>();
      for (let t = 0; t < c.index.length; t += 3) { const k = [c.index[t], c.index[t + 1], c.index[t + 2]]; kept.add(k.join(',')); expect(k.some((v) => !inside(v, -shrink))).toBe(true); }
      let reach = 0;
      for (let t = 0; t < tube.index.length; t += 3) {
        const k = [tube.index[t], tube.index[t + 1], tube.index[t + 2]];
        if (kept.has(k.join(','))) { for (const v of k) reach = Math.max(reach, holeDepth(hole, tube.rest[v * 3], tube.rest[v * 3 + 1], tube.rest[v * 3 + 2])); }
        else expect(k.every((v) => inside(v, -shrink))).toBe(true);
      }
      expect(c.reach).toBeCloseTo(reach, 12);
      // (its hole is inside the region: the kept reach in no further than one of its triangles past the shrunk line)
      if (shrink >= 0) { expect(c.reach).toBeGreaterThan(shrink); expect(c.reach).toBeLessThan(shrink + 0.012); }
    }
  });
});

describe('which of her triangles the patch takes (patchOf)', () => {
  // her skin coarse at the band's edge: columns 3 cm apart, wider than the region's margin and the band together (2.5 cm),
  // so a triangle with a corner inside the region has another past the band
  const coarse = sheet(span(-0.12, 0.12, 9), span(-120, 120, 49)), hole = holeOf(coarse);

  it('takes every triangle with any corner in the region or the band, and one across its corner with none, numbered afresh', () => {
    const P = patchOf(coarse.rest, coarse.index, hole), R = coarse.rest, near = (v: number) => inOpeningHole(hole, R[v * 3], R[v * 3 + 1], R[v * 3 + 2], OPENING_HOLE.overlap);
    const taken = new Set(P.triangles);
    /** any of the triangle in the region or the band, read 60 to an edge */
    const reaches = (t: number) => {
      const [a, b, c] = [0, 1, 2].map((k) => coarse.index[t * 3 + k]);
      for (let i = 0; i <= 60; i++) for (let j = 0; j <= 60 - i; j++) {
        const wb = i / 60, wc = j / 60, wa = 1 - wb - wc;
        if (inOpeningHole(hole, wa * R[a * 3] + wb * R[b * 3] + wc * R[c * 3], wa * R[a * 3 + 1] + wb * R[b * 3 + 1] + wc * R[c * 3 + 1], wa * R[a * 3 + 2] + wb * R[b * 3 + 2] + wc * R[c * 3 + 2], OPENING_HOLE.overlap)) return true;
      }
      return false;
    };
    let across = 0;
    for (let t = 0; t < coarse.index.length / 3; t++) {
      const corner = [0, 1, 2].some((c) => near(coarse.index[t * 3 + c]));
      if (corner) { expect(taken.has(t)).toBe(true); continue; }
      expect(taken.has(t)).toBe(reaches(t));
      if (taken.has(t)) across++;
    }
    // (the sheet's triangles across the corners of the region and its band, a corner of each past two of its sides)
    expect(across).toBeGreaterThan(0);
    // its points in her order, its triangles on them her own
    for (let k = 1; k < P.vertices.length; k++) expect(P.vertices[k]).toBeGreaterThan(P.vertices[k - 1]);
    P.triangles.forEach((t, k) => { for (let c = 0; c < 3; c++) expect(P.vertices[P.index[k * 3 + c]]).toBe(coarse.index[t * 3 + c]); });
    expect(new Set(P.index).size).toBe(P.vertices.length);
  });

  it('covers all of the region and the band where her triangles are wider than the band: all three corners would not', () => {
    const P = patchOf(coarse.rest, coarse.index, hole), taken = new Set(P.triangles);
    const allThree = new Set<number>();
    for (let t = 0; t < coarse.index.length / 3; t++) if ([0, 1, 2].every((c) => { const v = coarse.index[t * 3 + c]; return inOpeningHole(hole, coarse.rest[v * 3], coarse.rest[v * 3 + 1], coarse.rest[v * 3 + 2], OPENING_HOLE.overlap); })) allThree.add(t);
    // places on her skin (the grid's own cells: each place's triangle known), those in the region and the band
    const r = rng(5), C = coarse.C;
    let inRegion = 0, missedAny = 0, missedAll = 0;
    for (let k = 0; k < 20000; k++) {
      const fi = r() * (C - 1), fj = r() * (coarse.R - 1), i = Math.floor(fi), j = Math.floor(fj), a = fi - i, b = fj - j;
      // (its cell's two triangles: the first below the cell's diagonal)
      const t = (j * (C - 1) + i) * 2 + (a + b > 1 ? 1 : 0);
      const ws = a + b > 1 ? [0, 1 - b, 1 - a, a + b - 1] : [1 - a - b, a, b, 0];
      const corners = [j * C + i, j * C + i + 1, (j + 1) * C + i, (j + 1) * C + i + 1];
      const q = [0, 1, 2].map((c) => corners.reduce((s, v, n) => s + ws[n] * coarse.rest[v * 3 + c], 0));
      if (!inOpeningHole(hole, q[0], q[1], q[2], OPENING_HOLE.overlap)) continue;
      inRegion++;
      if (!taken.has(t)) missedAny++;
      if (!allThree.has(t) && inOpeningHole(hole, q[0], q[1], q[2])) missedAll++;
    }
    expect(inRegion).toBeGreaterThan(3000);
    expect(missedAny).toBe(0);
    expect(missedAll).toBeGreaterThan(0);
  });
});

describe('the patch sunk under the game skin where both are drawn (sinkBand)', () => {
  // her skin (fine: 1 cm by 5 degrees) and a game skin over it whose points are hers, every third column and every sixth
  // row: its triangles chords 3 cm by 30 degrees, dipping 1.7 mm under her round skin at their middles
  const her = sheet(span(-0.12, 0.12, 25), span(-120, 120, 49)), hole = holeOf(her);
  const game = sheet(span(-0.12, 0.12, 9), span(-120, 120, 9));
  const P = patchOf(her.rest, her.index, hole);
  const rest = Float64Array.from(Array.from(P.vertices).flatMap((v) => [her.rest[v * 3], her.rest[v * 3 + 1], her.rest[v * 3 + 2]]));
  const normal = Float64Array.from(Array.from(P.vertices).flatMap((v) => [her.normal[v * 3], her.normal[v * 3 + 1], her.normal[v * 3 + 2]]));
  const depth = OPENING_FILE.sink;
  const radius = (p: ArrayLike<number>, i: number) => Math.hypot(p[i * 3 + 1] - centre.y, p[i * 3 + 2] - centre.z);

  /** where the patch stands against the game skin at its places drawn (`drawn`), along its facing: the most in front, and how many */
  function against(pos: ArrayLike<number>, tris: ArrayLike<number>, drawn: (x: number, y: number, z: number) => boolean) {
    const grid = new SurfaceGrid(pos, P.index), G = game.rest;
    let most = -Infinity, front = 0, checked = 0;
    for (let t = 0; t < tris.length; t += 3) {
      const a = tris[t], b = tris[t + 1], c = tris[t + 2];
      const way = [0, 1, 2].map((k) => (G[a * 3 + k] + G[b * 3 + k] + G[c * 3 + k]) / 3 - [0, centre.y, centre.z][k]) as [number, number, number];
      way[0] = 0; const l = Math.hypot(...way); way[1] /= l; way[2] /= l;
      for (let i = 0; i <= 23; i++) for (let j = 0; j <= 23 - i; j++) {
        const wb = i / 23, wc = j / 23, wa = 1 - wb - wc, q = [0, 1, 2].map((k) => wa * G[a * 3 + k] + wb * G[b * 3 + k] + wc * G[c * 3 + k]);
        if (!drawn(q[0], q[1], q[2])) continue;
        const h = grid.closest(q[0], q[1], q[2], 0.01, way, 0.3);
        if (!h) continue;
        const e = (h.x - q[0]) * way[0] + (h.y - q[1]) * way[1] + (h.z - q[2]) * way[2];
        if (h.d2 - e * e > 1e-6) continue;
        checked++; most = Math.max(most, e); if (e > 0) front++;
      }
    }
    return { most, front, checked };
  }
  const outsideDrawn = (x: number, y: number, z: number) => !inOpeningHole(hole, x, y, z);

  it('without the game skin: every corner of a triangle reaching past the line moves back by the depth along its facing, and nothing else', () => {
    const s = sinkBand(rest, normal, rest, P.index, hole);
    const out = new Int8Array(rest.length / 3);
    for (let i = 0; i < out.length; i++) out[i] = inOpeningHole(hole, rest[i * 3], rest[i * 3 + 1], rest[i * 3 + 2]) ? 0 : 1;
    const band = new Uint8Array(out.length);
    for (let t = 0; t < P.index.length; t += 3) if (out[P.index[t]] || out[P.index[t + 1]] || out[P.index[t + 2]]) band[P.index[t]] = band[P.index[t + 1]] = band[P.index[t + 2]] = 1;
    let moved = 0, insideMoved = 0;
    for (let i = 0; i < band.length; i++) {
      const dx = rest[i * 3] - s.position[i * 3], dy = rest[i * 3 + 1] - s.position[i * 3 + 1], dz = rest[i * 3 + 2] - s.position[i * 3 + 2];
      if (!band[i]) { for (let c = 0; c < 3; c++) expect(s.position[i * 3 + c]).toBe(Math.fround(rest[i * 3 + c])); expect(s.sink[i]).toBe(0); continue; }
      moved++; if (!out[i]) insideMoved++;
      // by the depth, straight back along its facing: in toward the middle, out of her skin's own way
      // (to a float's last bits: its places are written in 32 bits, as the file holds them)
      expect(dx * normal[i * 3] + dy * normal[i * 3 + 1] + dz * normal[i * 3 + 2]).toBeCloseTo(depth, 7);
      expect(Math.hypot(dx, dy, dz)).toBeCloseTo(depth, 7);
      expect(radius(s.position, i)).toBeLessThan(radius(rest, i));
      expect(s.sink[i]).toBe(Math.fround(depth));
    }
    expect(s.count).toBe(moved);
    // (the corners inside of the triangles across the line among them)
    expect(insideMoved).toBeGreaterThan(0);
    expect(s.deepest).toBeCloseTo(depth, 9);
    // in another frame (her geometry's units), by the depth in its units
    const k = 1 / 0.89974678, g = sinkBand(rest.map((x) => x * k), normal, rest, P.index, hole, { unitsPerMetre: k });
    for (let i = 0; i < band.length; i++) for (let c = 0; c < 3; c++) expect(g.position[i * 3 + c]).toBeCloseTo(s.position[i * 3 + c] * k, 6);
  });

  it('points at one place move as one: a copy on no triangle of the band goes with its twin', () => {
    // a copy of each of the patch's points, on no triangle at all
    const n = rest.length / 3, r2 = Float64Array.from([...rest, ...rest]), n2 = Float64Array.from([...normal, ...normal]);
    const s = sinkBand(r2, n2, r2, P.index, hole);
    for (let i = 0; i < n; i++) for (let c = 0; c < 3; c++) expect(s.position[(n + i) * 3 + c]).toBe(s.position[i * 3 + c]);
  });

  it('given the game skin, the patch is behind it at every place it is drawn, where the depth alone leaves it in front', () => {
    const flat = sinkBand(rest, normal, rest, P.index, hole);
    const over = sinkBand(rest, normal, rest, P.index, hole, { over: { rest: game.rest, index: game.index } });
    const f = against(flat.position, game.index, outsideDrawn), o = against(over.position, game.index, outsideDrawn);
    expect(f.checked).toBeGreaterThan(2000);
    expect(o.checked).toBeGreaterThan(2000);
    // (its chords dip 1.7 mm under her skin: the depth alone, half a millimetre, leaves her skin in front of them)
    expect(f.front).toBeGreaterThan(100);
    expect(o.front).toBe(0);
    expect(o.most).toBeLessThan(-0.5 * depth);
    // sunk as far as the chords ask, and no further than their deepest dip and the depth
    expect(over.deepest).toBeGreaterThan(0.0015);
    expect(over.deepest).toBeLessThan(0.0017 * 2 + depth);
    // inside the region, further in than one of her triangles from its line across her and round her, nothing is moved
    let deep = 0;
    for (let i = 0; i < rest.length / 3; i++) {
      const f = holeFrame(rest[i * 3], rest[i * 3 + 1], rest[i * 3 + 2], centre), du = hole.u[1] - Math.abs(f[0] - hole.u[0]), ds = Math.min(f[1] - hole.s[0], hole.s[1] - f[1]);
      if (du > 0.012 && ds > 0.012) { deep++; expect(over.sink[i]).toBe(0); }
    }
    expect(deep).toBeGreaterThan(50);
  });

  it('given the game skin as its file holds it, in the patch\'s own frame, the same', () => {
    // (a frame twice the size: every number in it the same number in metres to the bit, so the two choose the same of
    // the patch's triangles under each place -- in her mesh's own units, 1 / 0.89974678 a metre, two of them equally
    // near one place are told apart by a float's last bit, MEASURED here: a sink 0.024 mm apart at one corner)
    const k = 2;
    const a = sinkBand(rest, normal, rest, P.index, hole, { over: { rest: game.rest, index: game.index } });
    const b = sinkBand(rest.map((x) => x * k), normal, rest, P.index, hole, { unitsPerMetre: k, over: { rest: game.rest, index: game.index, position: game.rest.map((x) => x * k) } });
    for (let i = 0; i < a.sink.length; i++) expect(b.sink[i]).toBeCloseTo(a.sink[i], 9);
    for (let i = 0; i < a.position.length; i++) expect(b.position[i]).toBeCloseTo(a.position[i] * k, 9);
  });

  it('with the fallback\'s kept triangles, sunk as far in as they reach: behind them everywhere they are', () => {
    const c = cutInside(game.index, game.rest, hole);
    expect(c.reach).toBeGreaterThan(0);
    const s = sinkBand(rest, normal, rest, P.index, hole, { grow: -c.reach, over: { rest: game.rest, index: c.index } });
    const o = against(s.position, c.index, () => true);
    expect(o.checked).toBeGreaterThan(2000);
    expect(o.front).toBe(0);
  });
});

describe('the patch\'s picture in one piece (patchLayout)', () => {
  const tube = sheet(span(-0.12, 0.12, 25), span(-120, 120, 49), (x, a) => 0.05 + 0.006 * Math.sin(x * 40) * Math.cos((a * Math.PI) / 90)), hole = holeOf(tube);
  const size = 512, m = patchMargin(size) / size;
  /** each triangle's area as laid out (signed) */
  const laid = (uv: ArrayLike<number>, index: ArrayLike<number>) => { const out: number[] = []; for (let t = 0; t < index.length; t += 3) { const a = index[t], b = index[t + 1], c = index[t + 2]; out.push((uv[b * 2] - uv[a * 2]) * (uv[c * 2 + 1] - uv[a * 2 + 1]) - (uv[b * 2 + 1] - uv[a * 2 + 1]) * (uv[c * 2] - uv[a * 2])); } return out; };
  const corr = (a: number[], b: number[]) => { const ma = a.reduce((s, x) => s + x, 0) / a.length, mb = b.reduce((s, x) => s + x, 0) / b.length; let ab = 0, aa = 0, bb = 0; a.forEach((x, i) => { ab += (x - ma) * (b[i] - mb); aa += (x - ma) ** 2; bb += (b[i] - mb) ** 2; }); return ab / Math.sqrt(aa * bb); };

  it('lays it out inside the picture with its margin, nothing turned over, her front at the top and her left on the right', () => {
    const L = patchLayout(tube.rest, tube.index, hole, size);
    expect(L.pieces).toBe(1);
    expect(L.flipped).toBe(0);
    const areas = laid(L.uv, tube.index);
    expect(areas.every((a) => a > 0) || areas.every((a) => a < 0)).toBe(true);
    for (let i = 0; i < L.uv.length; i++) { expect(L.uv[i]).toBeGreaterThanOrEqual(m - 1e-9); expect(L.uv[i]).toBeLessThanOrEqual(1 - m + 1e-9); }
    const us: number[] = [], ss: number[] = [], U: number[] = [], V: number[] = [];
    for (let v = 0; v < tube.rest.length / 3; v++) { const f = holeFrame(tube.rest[v * 3], tube.rest[v * 3 + 1], tube.rest[v * 3 + 2], centre); us.push(f[0]); ss.push(f[1]); U.push(L.uv[v * 2]); V.push(L.uv[v * 2 + 1]); }
    // (its turn and its sides, not a straight line: laid on a circle its across and round are bent)
    expect(corr(U, us)).toBeGreaterThan(0.5);
    expect(corr(V, ss)).toBeLessThan(-0.5);
    // its edge on a circle: the picture used to its margin all round
    expect(Math.min(...U)).toBeCloseTo(m, 2); expect(Math.max(...U)).toBeCloseTo(1 - m, 2);
    expect(L.scale).toBeGreaterThan(0);
  });

  it('a sheet folded over itself, as the walls of the cleft of her buttocks are, is laid out with nothing turned over, where the region\'s own frame turns it', () => {
    // across her, a fold: her skin runs out, back over itself further from the middle, and out again
    const folded = sheet(span(-1, 1, 41), span(-60, 60, 25), undefined, (t, a) => at(0.06 * t - 0.025 * Math.sin(Math.PI * t), a, 0.05 + 0.03 * t));
    const plain = new Float64Array((folded.rest.length / 3) * 2);
    for (let v = 0; v < folded.rest.length / 3; v++) { const f = holeFrame(folded.rest[v * 3], folded.rest[v * 3 + 1], folded.rest[v * 3 + 2], centre); plain[v * 2] = f[0]; plain[v * 2 + 1] = -f[1]; }
    const pa = laid(plain, folded.index), pos = pa.filter((a) => a > 0).length, neg = pa.filter((a) => a < 0).length;
    expect(Math.min(pos, neg)).toBeGreaterThan(20);
    const L = patchLayout(folded.rest, folded.index, hole, size);
    expect(L.flipped).toBe(0);
    expect(L.pieces).toBe(1);
  });

  it('a slit in it (her split) lies open, points at one place are one, and each piece of two is laid out apart', () => {
    // her right half and her left half as two sets of points with one column at one place (a seam), and a slit -- a row of
    // cells left out -- down the middle of her
    const C = tube.C, R = tube.R, idx: number[] = [], rest = Array.from(tube.rest), copy = new Map<number, number>();
    const twin = (v: number) => { let c = copy.get(v); if (c === undefined) { c = rest.length / 3; rest.push(tube.rest[v * 3], tube.rest[v * 3 + 1], tube.rest[v * 3 + 2]); copy.set(v, c); } return c; };
    for (let j = 0; j + 1 < R; j++) for (let i = 0; i + 1 < C; i++) {
      if (j === 24 && i >= 8 && i < 16) continue;
      const t = (j * (C - 1) + i) * 2;
      for (const tt of [t, t + 1]) { const tri = [tube.index[tt * 3], tube.index[tt * 3 + 1], tube.index[tt * 3 + 2]]; idx.push(...(i >= 12 ? tri.map((v) => (v % C === 12 ? twin(v) : v)) : tri)); }
    }
    const L = patchLayout(rest, idx, hole, size);
    expect(L.pieces).toBe(1);
    expect(L.flipped).toBe(0);
    for (const [v, c] of copy) { expect(L.uv[c * 2]).toBe(L.uv[v * 2]); expect(L.uv[c * 2 + 1]).toBe(L.uv[v * 2 + 1]); }
    // two pieces: each its own circle, apart
    const other = sheet(span(-0.12, -0.06, 7), span(150, 170, 5)), base = tube.rest.length / 3;
    const two = patchLayout([...tube.rest, ...other.rest], [...tube.index, ...Array.from(other.index, (v) => v + base)], hole, size);
    expect(two.pieces).toBe(2);
    expect(two.flipped).toBe(0);
    const box = (from: number, to: number) => { let x0 = 1, x1 = 0, y0 = 1, y1 = 0; for (let v = from; v < to; v++) { x0 = Math.min(x0, two.uv[v * 2]); x1 = Math.max(x1, two.uv[v * 2]); y0 = Math.min(y0, two.uv[v * 2 + 1]); y1 = Math.max(y1, two.uv[v * 2 + 1]); } return [x0, y0, x1, y1]; };
    const A = box(0, base), B = box(base, base + other.rest.length / 3);
    expect(A[2] < B[0] || B[2] < A[0] || A[3] < B[1] || B[3] < A[1]).toBe(true);
  });

  it('places only the points of its triangles', () => {
    const extra = [...tube.rest, 1, 2, 3];
    const L = patchLayout(extra, tube.index, hole, size);
    const v = extra.length / 3 - 1;
    expect(L.uv[v * 2]).toBe(0); expect(L.uv[v * 2 + 1]).toBe(0);
  });
});
