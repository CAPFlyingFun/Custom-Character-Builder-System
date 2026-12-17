/**
 * THE JOGGERS LAID ROUND HER AND BOUND (`src/sarahlab/garment/trousers.ts`, stage 2: `placeJoggers`, `tailorJoggers`),
 * on her body file at 0% belly:
 *
 * - every particle is laid (a number) and bound to her trunk's skin, within a hand of it;
 * - under her crotch each leg's cloth is bound to THAT leg (her +x leg's pieces to skin on her +x side), a front's to the
 *   front half of it and a back's to the back half;
 * - its waistband is laid at its waistband's height, round her, and as cut it is longer than she is round there (its
 *   ease, which its elastic takes up in the room).
 */
import { beforeAll, describe, expect, it } from 'vitest';
import { outlineReach, spanAt, tailorJoggers, type TailoredJoggers } from '../src/sarahlab/garment/trousers';
import { FACE_REST_OFFSET, FACE_REST_SCALE } from '../src/sarahlab/faceRig';
import type { BodyInput } from '../src/sarahlab/garment/types';
import { loadSarahInput } from './garmentSarahBody';

let body: BodyInput, t: TailoredJoggers;

beforeAll(async () => {
  body = await loadSarahInput();
  t = tailorJoggers(body, { scale: FACE_REST_SCALE, offset: FACE_REST_OFFSET });
}, 120_000);

describe('a convex outline\'s reach and a piece\'s span', () => {
  it('reads a square\'s reach from its middle and a piece\'s width at a height', () => {
    const square = [1, -1, 1, 1, -1, 1, -1, -1];
    expect(outlineReach(square, 0, 0, 1, 0)).toBeCloseTo(1, 9);
    expect(outlineReach(square, 0, 0, Math.SQRT1_2, Math.SQRT1_2)).toBeCloseTo(Math.SQRT2, 9);
    const piece = t.draft.pattern.pieces[0], s = spanAt(piece, t.draft.legs.kneeY)!;
    expect(s[1] - s[0]).toBeGreaterThan(0.15);
  });
});

describe('the joggers laid round her', () => {
  it('every particle is laid and bound to her trunk\'s skin within a hand of it', () => {
    const { placed, binding, sewn } = t;
    for (let i = 0; i < sewn.count * 3; i++) expect(Number.isFinite(placed.positions[i])).toBe(true);
    let worst = 0;
    for (let i = 0; i < sewn.count; i++) worst = Math.max(worst, Math.abs(binding.distance[i]));
    expect(worst).toBeLessThan(0.08);
    // her arms hang beside her thighs: never its skin
    for (let i = 0; i < sewn.count; i++) {
      const a = binding.tri[i * 3], b = binding.tri[i * 3 + 1], c = binding.tri[i * 3 + 2];
      expect((body.arm[a] >= 0.5 ? 1 : 0) + (body.arm[b] >= 0.5 ? 1 : 0) + (body.arm[c] >= 0.5 ? 1 : 0)).toBeLessThan(2);
    }
  });

  it('under her crotch each leg\'s cloth is bound to that leg, a front to its front and a back to its back', () => {
    const { sewn, binding, draft, legs } = t, P = body.positions, yL = legs.crotchY - 0.04, midX = legs.midX;
    let wrongLeg = 0, wrongSide = 0, under = 0;
    for (let v = 0; v < sewn.vertexParticle.length; v++) {
      const id = draft.pattern.pieces[sewn.vertexPiece[v]].id, p = sewn.vertexParticle[v];
      if (sewn.uv[v * 2 + 1] > yL || sewn.onSeam[p]) continue;
      under++;
      const leg = id.endsWith('P') ? 1 : -1, front = id.startsWith('front');
      let x = 0, y = 0, z = 0;
      for (let k = 0; k < 3; k++) { const q = binding.tri[p * 3 + k]; x += P[q * 3] / 3; y += P[q * 3 + 1] / 3; z += P[q * 3 + 2] / 3; }
      if ((x - midX) * leg < 0) wrongLeg++;
      // the leg's middle at that height
      const L = legs.legs[leg > 0 ? 0 : 1];
      const level = L.reduce((a, b) => (Math.abs(b.y - y) < Math.abs(a.y - y) ? b : a));
      if ((z - level.z) * (front ? 1 : -1) < -0.01) wrongSide++;
    }
    expect(under).toBeGreaterThan(1000);
    expect(wrongLeg).toBe(0);
    expect(wrongSide / under).toBeLessThan(0.02);
  });

  it('its waistband is laid at its height round her, cut longer than she is round there', () => {
    const { sewn, placed, draft, waist } = t;
    const o = sewn.openings.find((q) => q.edges.some((e) => e.endsWith(':waist')))!;
    expect(o).toBeTruthy();
    for (const p of o.particles) expect(Math.abs(placed.positions[p * 3 + 1] - draft.waistY)).toBeLessThan(0.035);
    expect(waist.cut).toBeGreaterThan(waist.girth);
    expect(waist.cut).toBeLessThan(waist.girth + 0.2);
  });
});
