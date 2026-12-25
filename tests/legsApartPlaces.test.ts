import { describe, expect, it } from 'vitest';
import { legsApartPlaces } from '../scripts/ownSkin/legsApartPlaces.mjs';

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
// our opening's zone: the 3 by 3 points about the middle; ours measured there and on the ring round it, 4 mm off her
// legs-apart skin and slid by `shift`
const zone: number[] = [], ring: number[] = [];
for (let j = 3; j <= 7; j++) for (let i = 3; i <= 7; i++) (i >= 4 && i <= 6 && j >= 4 && j <= 6 ? zone : ring).push(id(i, j));
function measuredWith(shift: (v: number) => [number, number, number]): Float32Array {
  const m = new Float32Array(N * N * 3).fill(NaN);
  for (const v of [...zone, ...ring]) { const s = shift(v); m.set([s[0], s[1], OUT + 0.004 - OFF + s[2]], v * 3); }
  return m;
}
const base = { ourRest, ourIndex: index, placeOf, corners, weights, zone, pairs: [] as number[], herRest, herCarry };
const placeOfIt = (got: { carry: Float32Array }, v: number, k: number) => ourRest[v * 3 + k] + got.carry[v * 3 + k];

describe('our legs-apart places (legsApartPlaces)', () => {
  it('outside our opening: the link\'s place of her legs-apart skin, its carry left out', () => {
    const got = legsApartPlaces({ ...base, measured: measuredWith(() => [0.001, 0, 0]) });
    expect(got.kept).toBe(N * N); expect(got.zone).toBe(zone.length);
    for (let v = 0; v < N * N; v++) if (!zone.includes(v)) for (let k = 0; k < 3; k++) expect(placeOfIt(got, v, k)).toBeCloseTo(herRest[v * 3 + k] + herCarry[v * 3 + k], 6);
  });
  it('over our opening: ours measured, met to the link\'s at its edge -- a difference the same all round is taken off whole', () => {
    const got = legsApartPlaces({ ...base, measured: measuredWith(() => [0.001, 0, 0]) });
    for (const v of zone) for (let k = 0; k < 3; k++) expect(placeOfIt(got, v, k)).toBeCloseTo(herRest[v * 3 + k] + herCarry[v * 3 + k], 6);
    expect(got.fill).toBeCloseTo(Math.hypot(0.001, 0.004), 6);
  });
  it('keeps what our measured places do inside the zone', () => {
    const middle = id(5, 5);
    const got = legsApartPlaces({ ...base, measured: measuredWith((v) => [0.001 + (v === middle ? 0.003 : 0), 0, v === middle ? 0.002 : 0]) });
    expect(placeOfIt(got, middle, 0)).toBeCloseTo(5 * S + 0.003, 6);
    expect(placeOfIt(got, middle, 2)).toBeCloseTo(OUT + 0.002, 6);
  });
  it('leaves a place whose points of hers are not carried as it was, outside the zone', () => {
    const c = Float32Array.from(herCarry); c.set([0, 0, 0], id(0, 0) * 3);
    const got = legsApartPlaces({ ...base, herCarry: c, measured: measuredWith(() => [0, 0, 0]) });
    expect(Number.isNaN(got.carry[id(0, 0) * 3])).toBe(true); expect(got.kept).toBe(N * N - 1);
  });
  it('keeps the two sides of our split at one place', () => {
    const a = id(4, 5), b = id(6, 5);
    const got = legsApartPlaces({ ...base, pairs: [a, b], measured: measuredWith(() => [0, 0, 0]) });
    for (let k = 0; k < 3; k++) expect(got.carry[a * 3 + k]).toBeCloseTo(got.carry[b * 3 + k], 6);
  });
});
