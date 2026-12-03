/**
 * THE PENCIL SKIRT'S WAIST CORD ON HER OWN BODY (`skirt/waistCord.ts`, `clothSkirt.ts` `cordOutline`; Joshua, 2026-12-03:
 * "Is it still holding on to the sides? It looks a little pointed and not like at 0% belly and also, sits a few cm too low
 * with the bigger belly… what does the collision mask look like?"). On her body file at its 0%, 100% and 200% bellies,
 * the cord starts on a smooth line round her -- no corner at her hips, where the latch's two straight runs meet -- and never
 * higher than the ring as cut (evened, its front rose into her bump's underside at 200%).
 */
import { beforeAll, describe, expect, it } from 'vitest';
import { COVERAGE_TEMPLATES } from '../src/sarahlab/paintTemplates';
import { hoopInside, limbSkin, lowFrame, lowSpec, type LowFrame } from '../src/sarahlab/bottomCut';
import { FACE_REST_OFFSET, FACE_REST_SCALE } from '../src/sarahlab/faceRig';
import { bodyInputOf } from '../src/sarahlab/garment/bodyInput';
import { clampSkirt, draftSkirt } from '../src/sarahlab/skirt/skirtDraft';
import { SKIRT_CORD, WaistCord } from '../src/sarahlab/skirt/waistCord';
import { cordOutline } from '../src/sarahlab/clothSkirt';
import { SKIRT_UNDER_BAND } from '../src/sarahlab/sarahLabTool';
import { loadHerBody, type HerBody } from './herBodyMap';

describe('the pencil skirt\'s cord on her body file, standing', () => {
  let her: HerBody, frame: LowFrame, limb: Float32Array;
  const sizes = { none: { belly: 1 }, full: {}, twice: { belly200: 1 } } as const;
  beforeAll(async () => {
    her = await loadHerBody(); limb = limbSkin(her.map);
    frame = lowFrame({ unitsPerMetre: her.unitsPerMetre, facing: her.map.facing, joints: her.map.joints!, skin: { rest: her.rest, limb, index: her.index } });
  }, 120_000);

  it('starts on a smooth line round her, never higher than cut', () => {
    const out: Record<string, unknown> = {};
    for (const size of ['none', 'full', 'twice'] as const) {
      const input = bodyInputOf(her.mesh, sizes[size]), P = input.positions, places = new Float32Array(P.length);
      for (let i = 0; i < P.length; i++) places[i] = (P[i] - FACE_REST_OFFSET[i % 3]) / FACE_REST_SCALE;
      const spec = lowSpec(COVERAGE_TEMPLATES.find((t) => t.id === SKIRT_UNDER_BAND)!.params, frame), inside = hoopInside(frame, spec, limb, places)!;
      const d = draftSkirt(input, clampSkirt({ top: 'under', length: 0.54, flare: 0, fit: 0 }), inside), C = d.columns, outline = cordOutline(input, d)!;
      const cord = new WaistCord(d.axis, d.rest, C, SKIRT_CORD.tight, outline), none = { point: new Float32Array(C * 3), normal: new Float32Array(C * 3) };
      const start = Array.from(cord.y), r0 = Array.from(cord.r);
      // (its start: on her outline, and no corner -- no point's height more than a few mm off its neighbours' mean)
      let corner = 0;
      for (let c = 0; c < C; c++) corner = Math.max(corner, Math.abs((start[(c + C - 1) % C] + start[(c + 1) % C]) / 2 - start[c]));
      for (let t = 0; t < 240; t++) cord.step(1 / 60, [0, -1, 0], none);
      const drop = Array.from({ length: C }, (_, c) => start[c] - cord.y[c]), most = Math.max(...drop);
      const q = C / 4, cm = (v: number) => +(v * 100).toFixed(2);
      out[size] = { cutCm: cm(cord.cut), ownCm: cm(cord.length), lyingCm: cm(cord.lying()), frontOutCm: cm(r0[0]), ringFrontOutCm: cm(Math.hypot(d.rest[0] - d.axis[0], d.rest[2] - d.axis[1])), cornerMm: +(corner * 1000).toFixed(2), dropCm: [0, q, 2 * q, 3 * q].map((c) => cm(drop[c])), mostDropCm: cm(most) };
      (out[size] as Record<string, unknown>).startCm = start.filter((_, c) => c % 4 === 0).map((v) => cm(v - start[0]));
      (out[size] as Record<string, unknown>).higherMm = +(Math.max(...start.map((v, c) => v - d.rest[c * 3 + 1])) * 1000).toFixed(3);
    }
    console.log('cord on her, standing:', JSON.stringify(out));
    for (const size of ['none', 'full', 'twice'] as const) { const o = out[size] as { cornerMm: number; higherMm: number }; expect(o.cornerMm, size).toBeLessThan(2); expect(o.higherMm, size).toBeLessThanOrEqual(0.001); }
  });
});
