import { describe, expect, it } from 'vitest';
import { followedWeights } from '../src/sarahlab/modelledWeights';

// her skin: three points. Bone 0 her pelvis, 1 her left thigh, 2 her spine. Her own weights, as her file has them (whole
// numbers out of 255, as a normalized attribute holds them).
const OWN = { joints: Uint16Array.from([1, 0, 0, 0, 1, 0, 0, 0, 2, 0, 0, 0]), weights: Float32Array.from([1, 0, 0, 0, 0.6, 0.4, 0, 0, 1, 0, 0, 0]) };
const OWN_255 = { joints: OWN.joints, weights: Float32Array.from(OWN.weights, (w) => Math.round(w * 255)) };
// one piece's point over her first two points, half of each; its own weights evened over the piece (not hers exactly)
const PIECE = { joints: Uint16Array.from([1, 0, 2, 0]), weights: Float32Array.from([0.7, 0.25, 0.05, 0]) };
const TRI = [0, 1, 2], BARY = [0.5, 0.5, 0];
const out = () => ({ joints: new Uint16Array(4), weights: new Float32Array(4) });

describe('a modelled piece follows her weights as they change', () => {
  it('wears its file\'s weights as they are while her skin under it has its own', () => {
    for (const now of [OWN, OWN_255]) {
      const o = out();
      followedWeights(PIECE, TRI, BARY, now, OWN, 3, o);
      expect(Array.from(o.joints)).toEqual(Array.from(PIECE.joints));
      expect(Array.from(o.weights)).toEqual(Array.from(PIECE.weights));
    }
    // and with no record of her own weights at all
    const o = out();
    followedWeights(PIECE, TRI, BARY, OWN, null, 3, o);
    expect(Array.from(o.weights)).toEqual(Array.from(PIECE.weights));
  });

  const shareOf = (o: { joints: Uint16Array; weights: Float32Array }, j: number) => { let s = 0; for (let b = 0; b < 4; b++) if (o.joints[b] === j && o.weights[b] > 0) s += o.weights[b]; return s; };

  it('gains what her skin under it gains: her thigh\'s share handed to her pelvis, its own handed the same', () => {
    // her first point 0.8 thigh and 0.2 pelvis now, her second half and half
    const now = { joints: Uint16Array.from([1, 0, 0, 0, 1, 0, 0, 0, 2, 0, 0, 0]), weights: Float32Array.from([0.8, 0.2, 0, 0, 0.5, 0.5, 0, 0, 1, 0, 0, 0]) };
    const o = out();
    followedWeights(PIECE, TRI, BARY, now, OWN, 3, o);
    // her skin under it went from thigh 0.8 / pelvis 0.2 to 0.65 / 0.35: the piece's thigh 0.7 -> 0.55, pelvis 0.25 -> 0.4
    expect(shareOf(o, 1)).toBeCloseTo(0.55, 6);
    expect(shareOf(o, 0)).toBeCloseTo(0.4, 6);
    expect(shareOf(o, 2)).toBeCloseTo(0.05, 6);
  });

  it('a share it loses past none is gone, and the rest are shares of one (her weights in whole numbers too)', () => {
    // seated: her first point all her pelvis's, her second 230 / 255 pelvis and 25 / 255 thigh
    const now = { joints: Uint16Array.from([0, 0, 0, 0, 0, 1, 0, 0, 2, 0, 0, 0]), weights: Float32Array.from([255, 0, 0, 0, 230, 25, 0, 0, 255, 0, 0, 0]) };
    const o = out();
    followedWeights(PIECE, TRI, BARY, now, OWN, 3, o);
    // her skin under it: thigh 0.8 -> 0.049, pelvis 0.2 -> 0.951. The piece's thigh 0.7 - 0.751 is none; pelvis 1.001 and
    // spine 0.05, as shares of one
    const pelvis = 0.25 + (0.5 + 0.5 * (230 / 255) - 0.2);
    expect(shareOf(o, 1)).toBe(0);
    expect(shareOf(o, 0)).toBeCloseTo(pelvis / (pelvis + 0.05), 5);
    expect(shareOf(o, 2)).toBeCloseTo(0.05 / (pelvis + 0.05), 5);
  });

  it('never takes a bone past her skeleton, nor a share under none', () => {
    const now = { joints: Uint16Array.from([0, 0, 0, 0, 9, 0, 0, 0, 2, 0, 0, 0]), weights: Float32Array.from([1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0]) };
    const o = out();
    followedWeights(PIECE, TRI, BARY, now, OWN, 3, o);
    for (let b = 0; b < 4; b++) { expect(o.joints[b]).toBeLessThan(3); expect(o.weights[b]).toBeGreaterThanOrEqual(0); }
    expect(o.weights.reduce((a, w) => a + w, 0)).toBeCloseTo(1, 6);
  });
});
