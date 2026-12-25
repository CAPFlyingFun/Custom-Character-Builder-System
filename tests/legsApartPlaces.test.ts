import { describe, expect, it } from 'vitest';
import { closestOnTriangle, legsApartOnHer, SurfaceGrid } from '../scripts/ownSkin/legsApartOnHer.mjs';

// her skin a flat sheet of 11 by 11 points 1 cm apart (z = 0), carried 5 mm straight out to her legs-apart skin; our skin
// the same points 2 mm off hers (the link's carry), each linked to its point of hers with all of its weight
const N = 11, S = 0.01, OUT = 0.005, OFF = 0.002;
const id = (i: number, j: number) => j * N + i;
const herRest = new Float32Array(N * N * 3), herCarry = new Float32Array(N * N * 3), ourRest = new Float32Array(N * N * 3);
for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
  const v = id(i, j);
  herRest.set([i * S, j * S, 0], v * 3); herCarry.set([0, 0, OUT], v * 3); ourRest.set([i * S, j * S, OFF], v * 3);
}
const index: number[] = [];
for (let j = 0; j + 1 < N; j++) for (let i = 0; i + 1 < N; i++) index.push(id(i, j), id(i + 1, j), id(i + 1, j + 1), id(i, j), id(i + 1, j + 1), id(i, j + 1));
const placeOf = Uint32Array.from({ length: N * N }, (_, v) => v);
const corners = Uint32Array.from({ length: N * N * 3 }, (_, k) => (k % 3 === 0 ? k / 3 : 0));
const weights = Float32Array.from({ length: N * N * 3 }, (_, k) => (k % 3 === 0 ? 1 : 0));
// our opening's zone: the 3 by 3 points about the middle; ours measured there and on the ring round it
const zone: number[] = [], ring: number[] = [];
for (let j = 3; j <= 7; j++) for (let i = 3; i <= 7; i++) (i >= 4 && i <= 6 && j >= 4 && j <= 6 ? zone : ring).push(id(i, j));
function measuredWith(shift: (v: number) => [number, number, number]): Float32Array {
  const m = new Float32Array(N * N * 3).fill(NaN);
  for (const v of [...zone, ...ring]) { const s = shift(v); m.set([s[0], s[1], OUT + 0.004 - OFF + s[2]], v * 3); }
  return m;
}
const base = { ourRest, ourIndex: index, placeOf, corners, weights, zone, pairs: [] as number[], herRest, herCarry, herIndex: index };

describe('our legs-apart places on her legs-apart skin (legsApartOnHer)', () => {
  it('finds the nearest point of a triangle, inside it, on an edge and at a corner', () => {
    const a = [0, 0, 0, 1, 0, 0, 0, 1, 0], q = new Float64Array(3);
    const near = (want: number[]) => want.forEach((w, k) => expect(q[k]).toBeCloseTo(w, 9));
    closestOnTriangle(0.2, 0.2, 3, a, 0, 3, 6, q); near([0.2, 0.2, 0]);
    closestOnTriangle(0.5, -1, 0, a, 0, 3, 6, q); near([0.5, 0, 0]);
    closestOnTriangle(-1, -1, 0, a, 0, 3, 6, q); near([0, 0, 0]);
    const g = new SurfaceGrid(a, [0, 1, 2], 0.25);
    expect(g.nearest(0.2, 0.2, 0.1, 0.5, q)).toBeCloseTo(0.1); expect(g.nearest(0.2, 0.2, 2, 0.5, q)).toBe(Infinity);
  });
  it('puts every place on her legs-apart skin: the link\'s place of it, its carry left out', () => {
    const got = legsApartOnHer({ ...base, measured: measuredWith(() => [0.001, 0, 0]) });
    expect(got.kept).toBe(N * N); expect(got.zone).toBe(zone.length);
    for (let v = 0; v < N * N; v++) for (let k = 0; k < 3; k++) expect(ourRest[v * 3 + k] + got.carry[v * 3 + k]).toBeCloseTo(herRest[v * 3 + k] + herCarry[v * 3 + k], 6);
    // our measured places stood 4 mm off her legs-apart skin
    expect(got.offHer[0]).toBeCloseTo(0.004, 6);
  });
  it('keeps what our measured places do inside the zone, met to the link\'s at its edge, on her skin', () => {
    const middle = id(5, 5);
    const got = legsApartOnHer({ ...base, measured: measuredWith((v) => [0.001 + (v === middle ? 0.003 : 0), 0, 0]) });
    expect(ourRest[middle * 3] + got.carry[middle * 3]).toBeCloseTo(5 * S + 0.003, 6);
    for (const v of zone) expect(ourRest[v * 3 + 2] + got.carry[v * 3 + 2]).toBeCloseTo(OUT, 6);
    for (const v of ring) expect(ourRest[v * 3] + got.carry[v * 3]).toBeCloseTo(herRest[v * 3], 6);
  });
  it('keeps the two sides of our split at one place', () => {
    const a = id(4, 5), b = id(6, 5);
    const got = legsApartOnHer({ ...base, pairs: [a, b], measured: measuredWith(() => [0, 0, 0]) });
    // (a pair's rest places are one in our skin; here they are not, so their carries are made one)
    for (let k = 0; k < 3; k++) expect(got.carry[a * 3 + k]).toBeCloseTo(got.carry[b * 3 + k], 6);
  });
});
