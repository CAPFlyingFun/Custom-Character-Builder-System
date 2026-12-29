import { afterEach, describe, expect, it } from 'vitest';
import { HER_POINTS, detailPointsFromHer, fromHer, herOrOurs, isOurs, navelFromHer, partFromHer, pointsFromHer, setOurLink } from '../src/sarahlab/ownBody';
import type { GameLink } from '../src/sarahlab/gameSkin/link';
import type { NavelData } from '../src/sarahlab/navelPiece';

// a stand-in link: our 6 points at 4 places (points 4 and 5 are copies of places 1 and 2, as at a picture's seam), each place
// three points of hers and a share of each
const link: GameLink = {
  placeOf: Uint32Array.from([0, 1, 2, 3, 1, 2]),
  corners: Uint32Array.from([10, 11, 12, 11, 12, 13, 12, 13, 14, 20, 21, 22]),
  weights: Float32Array.from([1, 0, 0, 0.5, 0.5, 0, 0.25, 0.25, 0.5, 0.2, 0.3, 0.5]),
  offsets: new Float32Array(12),
};

afterEach(() => setOurLink(null));

describe('her numbers carried to our skin as her body', () => {
  it('carries an array of hers to each of our points by its three points\' shares', () => {
    setOurLink(link);
    const hers = new Float32Array(HER_POINTS * 2);
    for (let v = 0; v < HER_POINTS; v++) { hers[v * 2] = v; hers[v * 2 + 1] = -v; }
    const ours = fromHer(hers, 2);
    expect(ours.length).toBe(12);
    expect(Array.from(ours.slice(0, 2))).toEqual([10, -10]);
    expect(ours[2]).toBeCloseTo(11.5); expect(ours[4]).toBeCloseTo(0.25 * 12 + 0.25 * 13 + 0.5 * 14);
    expect(ours[6]).toBeCloseTo(0.2 * 20 + 0.3 * 21 + 0.5 * 22);
    // copies at one place carry the same
    expect(ours[8]).toBeCloseTo(ours[2]); expect(ours[10]).toBeCloseTo(ours[4]);
  });

  it('answers her count with hers, ours with ours (kept), and another body with nothing', () => {
    const hers = new Float32Array(HER_POINTS).fill(3);
    let read = 0;
    const get = () => { read++; return hers; };
    expect(herOrOurs('k', HER_POINTS, 1, get)).toBe(hers);
    expect(herOrOurs('k', 6, 1, get)).toBeNull();
    setOurLink(link);
    expect(isOurs(6)).toBe(true);
    const a = herOrOurs('k', 6, 1, get), b = herOrOurs('k', 6, 1, get);
    expect(a).toBe(b);
    expect(Array.from(a!)).toEqual([3, 3, 3, 3, 3, 3]);
    expect(herOrOurs('k', 7, 1, get)).toBeNull();
  });

  it('carries a field kept on some points of hers to the points of ours that touch it', () => {
    setOurLink(link);
    const index = Uint32Array.from([12, 13]), pos = Float32Array.from([1, 0, 0, 0, 2, 0]);
    const c = partFromHer(index, { pos });
    // places 1 (11, 12, 13), 2 (12, 13, 14) touch it: our points 1, 2, 4, 5
    expect(Array.from(c.index)).toEqual([1, 2, 4, 5]);
    expect(Array.from(c.values.pos.slice(0, 3))).toEqual([0.5, 0, 0]);
    expect(c.values.pos[3]).toBeCloseTo(0.25); expect(c.values.pos[4]).toBeCloseTo(0.5);
  });

  it('lays her navel\'s zone on ours, its inside where our navel\'s heights are, held by an edge and a ring', () => {
    // a strip of our places 0..6 in a row, each point its own place, each place the next point of hers
    const n = 7, l: GameLink = { placeOf: Uint32Array.from({ length: n }, (_, i) => i), corners: Uint32Array.from({ length: n * 3 }, (_, i) => Math.floor(i / 3)), weights: Float32Array.from({ length: n * 3 }, (_, i) => (i % 3 === 0 ? 1 : 0)), offsets: new Float32Array(n * 3) };
    setOurLink(l);
    const index: number[] = [];
    for (let i = 0; i + 1 < n; i++) index.push(i, i + 1, i);
    const her: NavelData = { count: 1, flags: Uint8Array.from([1]), splitStart: Uint32Array.from([0, 1]), splits: Uint32Array.from([3]), neighbourStart: Uint32Array.from([0, 0]), neighbours: new Uint32Array(0), triangles: new Uint32Array(0), seed: 0, grid: 2, gridRadius: 1, outie: new Float32Array(4), bowl: new Float32Array(4) };
    const heights = new Float32Array(n * 2); heights[3 * 2 + 1] = -0.01;
    const z = navelFromHer(her, index, heights);
    const flagOf = (p: number) => { for (let k = 0; k < z.count; k++) for (let j = z.splitStart[k]; j < z.splitStart[k + 1]; j++) if (z.splits[j] === p) return z.flags[k]; return 0; };
    expect([0, 1, 2, 3, 4, 5, 6].map(flagOf)).toEqual([0, 4, 2, 1, 2, 4, 0]);
    expect(z.heights).toBeDefined();
    expect(z.splits[z.splitStart[z.seed]]).toBe(3);
  });
});

describe('our opening filled in from round it (setOurZone)', () => {
  // a strip of 7 places in a row (0 .. 6), our points one a place; places 2..4 our opening's zone, and places 3 and 7 a pair of
  // our split's two sides (place 7 beside 3 only through the pair)
  const n = 8;
  const strip: GameLink = {
    placeOf: Uint32Array.from({ length: n }, (_, i) => i),
    corners: Uint32Array.from({ length: n * 3 }, (_, i) => (i % 3 === 0 ? 100 + i / 3 : 0)),
    weights: Float32Array.from({ length: n * 3 }, (_, i) => (i % 3 === 0 ? 1 : 0)),
    offsets: new Float32Array(n * 3),
  };
  // triangles along the strip, and one from place 7 to 6 and 5 so it has neighbours of its own
  const index = [0, 1, 0, 1, 2, 1, 2, 3, 2, 3, 4, 3, 4, 5, 4, 5, 6, 5, 7, 6, 5];
  it('fills each number in the zone smoothly from round it, and keeps a pair one', async () => {
    const { setOurZone } = await import('../src/sarahlab/ownBody');
    setOurLink(strip);
    setOurZone([2, 3, 4, 7], index, [3, 7]);
    const hers = new Float32Array(HER_POINTS);
    // round the zone a straight line (10 a place); in the zone her folds' numbers, nothing like it
    for (let q = 0; q < n; q++) hers[100 + q] = q * 10;
    hers[102] = 500; hers[103] = -400; hers[104] = 900; hers[107] = 77;
    const ours = fromHer(hers, 1);
    expect(ours[1]).toBeCloseTo(10); expect(ours[5]).toBeCloseTo(50);
    for (const q of [2, 4]) expect(Math.abs(ours[q] - q * 10)).toBeLessThan(15);
    expect(ours[3]).toBeCloseTo(ours[7], 5);
    expect(Math.abs(ours[3])).toBeLessThan(80);
  });
});

describe('our own legs-apart places, on her legs-apart skin (setOurLegsApart)', () => {
  // the strip above: places 0..6 in a row, 2..4 our opening's zone; a legs-apart carry (three numbers a place) of hers
  const n = 7;
  const strip: GameLink = {
    placeOf: Uint32Array.from({ length: n }, (_, i) => i),
    corners: Uint32Array.from({ length: n * 3 }, (_, i) => (i % 3 === 0 ? 100 + i / 3 : 0)),
    weights: Float32Array.from({ length: n * 3 }, (_, i) => (i % 3 === 0 ? 1 : 0)),
    offsets: new Float32Array(n * 3),
  };
  const index = [0, 1, 0, 1, 2, 1, 2, 3, 2, 3, 4, 3, 4, 5, 4, 5, 6, 5];
  it('a place that has one takes ours, in the zone and out of it; one that has none is carried and filled as before', async () => {
    const { setOurZone, setOurLegsApart } = await import('../src/sarahlab/ownBody');
    setOurLink(strip);
    setOurZone([2, 3, 4], index, []);
    const hers = new Float32Array(HER_POINTS * 3);
    for (let q = 0; q < n; q++) hers[(100 + q) * 3] = q; // her carry: x = the place's number
    // ours kept for places 1 (out of the zone), 2 and 3 (in it): ten more than hers; place 4 (in the zone) has none
    const pts = [1, 2, 3], carry: number[] = [];
    for (const q of pts) carry.push(q + 10, 0, 0);
    setOurLegsApart(pts, carry);
    // in metres (one unit a metre): ours where kept, hers carried elsewhere, the zone's place without one filled from round it
    const ours = fromHer(hers, 3, 1);
    expect(ours[0]).toBeCloseTo(0); expect(ours[1 * 3]).toBeCloseTo(11); expect(ours[2 * 3]).toBeCloseTo(12, 5); expect(ours[3 * 3]).toBeCloseTo(13, 5);
    expect(ours[4 * 3]).toBeCloseTo(4, 3); expect(ours[5 * 3]).toBeCloseTo(5); expect(ours[6 * 3]).toBeCloseTo(6);
    // in another unit (two a metre): ours scaled to it
    const twice = new Float32Array(HER_POINTS * 3); for (let q = 0; q < n; q++) twice[(100 + q) * 3] = 2 * q;
    expect(fromHer(twice, 3, 2)[3 * 3]).toBeCloseTo(26, 5);
    // not a legs-apart carry: filled from round the zone as before (a straight line through it)
    expect(fromHer(hers, 3)[3 * 3]).toBeCloseTo(3, 3);
    setOurLegsApart(null, null);
  });
});

describe('points of hers named by index, carried to ours (pointsFromHer)', () => {
  it('names the point of ours that leans most on each, -1 where none does', () => {
    setOurLink(link);
    // 10: only place 0 leans on it (all of it); 12: places 1 (0.5, by its corner) and 2 (0.25)... place 1's 0.5 wins;
    // 14: place 2 (0.5); 22: place 3; 99: none
    expect(pointsFromHer([10, 12, 14, 22, 99, -1])).toEqual([0, 1, 2, 3, -1, -1]);
  });

  it('carries her navel, nipples and their rings whole, keeping their shape', () => {
    setOurLink(link);
    const d = detailPointsFromHer({ navel: 10, navelRings: [[11, 13], [14]], nipples: [21, 22], nippleRings: [[[12], [13]], [[20], [99]]] });
    expect(d.navel).toBe(0);
    expect(d.navelRings).toEqual([[1, 2], [2]]);  // (13: place 1 holds none of it)
    expect(d.nipples).toEqual([3, 3]);
    // (a ring's point none of ours leans on is left out of it)
    expect(d.nippleRings).toEqual([[[1], [2]], [[3], []]]);
  });

  it('tries her copies of a point where none of ours leans on it, her own point first', () => {
    setOurLink(link);
    // 99 has no leaner; its copy 14 does (place 2). 10's copy 22 (place 3) is not asked: 10 has its own (place 0)
    expect(pointsFromHer([99, 10], { 99: [14], 10: [22] })).toEqual([2, 0]);
    expect(detailPointsFromHer({ navel: 99, navelRings: [], nipples: [], nippleRings: [] }, { 99: [14] }).navel).toBe(2);
  });

  it('asks for a link', () => {
    expect(() => pointsFromHer([1])).toThrow();
  });
});
