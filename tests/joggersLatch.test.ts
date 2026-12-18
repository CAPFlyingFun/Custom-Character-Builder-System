/**
 * THE JOGGERS' WAISTBAND LATCHED AT HER HIPS, GIVING WAY UNDER HER BELLY AS IT GROWS (`garment/trousers.ts`
 * `JOGGERS_LATCH`, `joggerLine`, `tailorJoggers`'s `latch`; Joshua, 2026-12-17: "Lock the pants top like how you did the
 * skirt that as the belly grows it gives way"), on her own skin -- the room's body file with its own `belly` and
 * `belly200` morphs (her 0%, her 100% and her 200%) and between -- and the under-belly leggings' hoop as it lies on her
 * at each (`bottomCut.hoopInside`, as a skirt is cut):
 *
 * - at her 0% it is its own level waist, cut and laid exactly as the joggers were before;
 * - from her 50% its front is under her belly, its sides where the under-belly line crosses them, its back up over her
 *   seat; between, eased;
 * - the pattern's front waist is as long as the line's front, its waistband laid on the line, nothing laid far off her.
 */
import { beforeAll, describe, expect, it } from 'vitest';
import { COVERAGE_TEMPLATES } from '../src/sarahlab/paintTemplates';
import { hoopInside, limbSkin, lowFrame, lowSpec, type LowFrame } from '../src/sarahlab/bottomCut';
import { FACE_REST_OFFSET, FACE_REST_SCALE } from '../src/sarahlab/faceRig';
import { bodyInputOf } from '../src/sarahlab/garment/bodyInput';
import { measureBody } from '../src/sarahlab/garment/measure';
import { JOGGERS, JOGGERS_LATCH, UNDER_BELLY, lineQuarter, lineSide, tailorJoggers, type TailoredJoggers } from '../src/sarahlab/garment/trousers';
import type { BodyInput } from '../src/sarahlab/garment/types';
import { SKIRT_UNDER_BAND } from '../src/sarahlab/sarahLabTool';
import { SKIRT_CORD, WaistCord } from '../src/sarahlab/skirt/waistCord';
import { cordOutlineRound } from '../src/sarahlab/skirt/skirtDraft';
import { loadHerBody, type HerBody } from './herBodyMap';

let her: HerBody, frame: LowFrame, limb: Float32Array, zero: BodyInput, ownY = 0;
const SIZES = { none: [{ belly: 1 }, 0], quarter: [{ belly: 0.75 }, 0.25], full: [{}, 1], twice: [{ belly200: 1 }, 2] } as const;
type Size = keyof typeof SIZES;
const cut: Partial<Record<Size, { t: TailoredJoggers; input: BodyInput; hipY: number }>> = {};

const at = (size: Size) => {
  if (cut[size]) return cut[size]!;
  const [morphs, belly] = SIZES[size];
  const input = bodyInputOf(her.mesh, morphs), P = input.positions, places = new Float32Array(P.length);
  for (let i = 0; i < P.length; i++) places[i] = (P[i] - FACE_REST_OFFSET[i % 3]) / FACE_REST_SCALE;
  const inside = hoopInside(frame, lowSpec(COVERAGE_TEMPLATES.find((t) => t.id === SKIRT_UNDER_BAND)!.params, frame), limb, places)!;
  const t = tailorJoggers(input, { scale: FACE_REST_SCALE, offset: FACE_REST_OFFSET, latch: { inside, belly, ownY, legs: zero } });
  cut[size] = { t, input, hipY: (input.joints.hip[0][1] + input.joints.hip[1][1]) / 2 };
  return cut[size]!;
};

beforeAll(async () => {
  her = await loadHerBody(); limb = limbSkin(her.map);
  frame = lowFrame({ unitsPerMetre: her.unitsPerMetre, facing: her.map.facing, joints: her.map.joints!, skin: { rest: her.rest, limb, index: her.index } });
  zero = bodyInputOf(her.mesh, { belly: 1 });
  const m = measureBody(zero);
  ownY = m.highHip.y + (m.waist.y - m.highHip.y) * JOGGERS.waist;
}, 180_000);

describe('the joggers latched on her', () => {
  it('at her 0% are their own level waist, cut and laid as before', () => {
    const { t } = at('none'), plain = tailorJoggers(zero, { scale: FACE_REST_SCALE, offset: FACE_REST_OFFSET });
    const L = t.draft.line!;
    expect(L.give).toBe(0);
    expect(L.covered).toBeNull();
    for (const v of L.y) expect(v).toBeCloseTo(ownY, 9);
    expect(t.draft.waistY).toBeCloseTo(plain.draft.waistY, 9);
    expect(t.sewn.count).toBe(plain.sewn.count);
    for (let i = 0; i < t.placed.positions.length; i++) expect(t.placed.positions[i]).toBeCloseTo(plain.placed.positions[i], 6);
  }, 120_000);

  it('from her 50% sit under her belly in front, over her hips at her sides and up over her seat behind', () => {
    for (const size of ['full', 'twice'] as const) {
      const { t, hipY } = at(size), L = t.draft.line!, q = Math.round(L.cols / 4), cm = (y: number) => (y - hipY) * 100;
      expect(L.give, size).toBe(1);
      expect(L.covered, size).not.toBeNull();
      const front = cm(L.y[0]), side = cm(lineSide(L)), back = cm(L.y[2 * q]);
      // (MEASURED, cm over her hip joints: her 100% -3.1, 10.0, 16.5; her 200% -5.4, 9.0, 16.6)
      expect(front, size).toBeLessThan(0);
      expect(side, size).toBeGreaterThan(8); expect(side, size).toBeLessThan(11);
      expect(back, size).toBeGreaterThan(15); expect(back, size).toBeLessThan(18);
      // ...all of it under its own level waist, and its crotch where her 0%'s is
      for (const v of L.y) expect(v, size).toBeLessThan(ownY);
      expect(t.legs.crotchY, size).toBeCloseTo(at('none').t.legs.crotchY, 6);
      expect(t.report.problems, size).toEqual([]);
    }
  }, 180_000);

  it('gives way a little at a time: at her 25% half way from its own waist to the skirt\'s line', () => {
    const L = at('quarter').t.draft.line!, q = Math.round(L.cols / 4);
    expect(L.give).toBeCloseTo(0.5, 6);
    expect(JOGGERS_LATCH.full).toBe(0.5);
    expect(L.y[0]).toBeLessThan(lineSide(L));
    expect(lineSide(L)).toBeLessThan(ownY);
    expect(lineSide(L)).toBeGreaterThan(lineSide(at('full').t.draft.line!));
    expect(L.y[2 * q]).toBeGreaterThan(lineSide(L));
  }, 120_000);

  it('cuts a front\'s waist as long as the line\'s front, lays its waistband on the line, and nothing far off her', () => {
    for (const size of ['quarter', 'full', 'twice'] as const) {
      const { t } = at(size), L = t.draft.line!, cols = L.cols, step = (Math.PI * 2) / cols;
      let front3 = 0;
      for (let c = 0; c < cols / 4; c++) front3 += Math.hypot(Math.sin((c + 1) * step) * L.r[c + 1] - Math.sin(c * step) * L.r[c], L.y[c + 1] - L.y[c], Math.cos((c + 1) * step) * L.r[c + 1] - Math.cos(c * step) * L.r[c]);
      const e = t.draft.pattern.pieces[0].edges.find((q) => q.name === 'waist')!;
      let edge = 0;
      for (let i = 1; i < e.points.length; i++) edge += Math.hypot(e.points[i][0] - e.points[i - 1][0], e.points[i][1] - e.points[i - 1][1]);
      expect(edge / front3, size).toBeGreaterThan(0.95); expect(edge / front3, size).toBeLessThan(1.1);
      // its quarter reaches her side
      expect(lineQuarter(L, false).s[cols / 4]).toBeCloseTo(1, 9);
      // every particle bound to her within 4 cm, and its waistband on the line
      for (let i = 0; i < t.sewn.count; i++) expect(Math.abs(t.binding.distance[i]), size).toBeLessThan(0.04);
      for (const o of t.sewn.openings) if (o.edges.some((n) => n.endsWith(':waist'))) for (const p of o.particles) {
        const x = t.placed.positions[p * 3], y = t.placed.positions[p * 3 + 1], z = t.placed.positions[p * 3 + 2] - L.cz;
        let k = Math.atan2(x, z) / step; if (k < 0) k += cols;
        const i = Math.floor(k) % cols, j = (i + 1) % cols, f = k - Math.floor(k), lineY = L.y[i] * (1 - f) + L.y[j] * f;
        // (a back's waist is the line and its own rise at her back's middle)
        expect(y - lineY, size).toBeGreaterThan(-0.01); expect(y - lineY, size).toBeLessThan(JOGGERS.backRaise + 0.01);
      }
    }
  }, 180_000);

  it('dips under the lip of her belly where her skin overhangs it', () => {
    const { t, input } = at('twice'), L = t.draft.line!, cols = L.cols, step = (Math.PI * 2) / cols, P = input.positions, N = input.normals!, U = UNDER_BELLY;
    let worst = Infinity;
    for (let v = 0; v < P.length / 3; v++) {
      if (!(N[v * 3 + 1] < -U.down) || input.arm[v] >= 0.5) continue;
      const x = P[v * 3], h = P[v * 3 + 1], z = P[v * 3 + 2] - L.cz;
      let k = Math.atan2(x, z) / step; if (k < 0) k += cols;
      const c = Math.round(k) % cols, px = Math.sin(c * step) * (L.r[c] + U.out), pz = Math.cos(c * step) * (L.r[c] + U.out);
      if (Math.hypot(x - px, z - pz) > U.reach * 0.5 || h < L.y[c] || h > L.y[c] + U.above) continue;
      worst = Math.min(worst, h - L.y[c]);
    }
    // (evened along itself after it is lowered, some columns come back up toward it: MEASURED 2.0 mm at the least, where
    // before it lay 0.1 mm under it)
    expect(worst).toBeGreaterThan(0.0015);
  }, 120_000);
});

describe("the joggers' waist cord, exactly a skirt's (roomTrousers.ts `JOGGERS_CORD`)", () => {
  const cordOn = (size: Size) => {
    const { t, input } = at(size), L = t.draft.line!, C = L.cols, step = (Math.PI * 2) / C, ring = new Float32Array(C * 3);
    for (let c = 0; c < C; c++) { ring[c * 3] = Math.sin(c * step) * L.r[c]; ring[c * 3 + 1] = L.y[c]; ring[c * 3 + 2] = L.cz + Math.cos(c * step) * L.r[c]; }
    return { cord: new WaistCord([0, L.cz], ring, C, SKIRT_CORD.tight, cordOutlineRound(input, C, [0, L.cz], L.y)), C };
  };
  it('starts over its line where her outline lets it: her front 4 cm and the rest 3 at her 0%; under a grown bump, its back 3 and its front not', () => {
    const none = cordOn('none'), q = Math.round(none.C / 4);
    expect(none.cord.startOver(0)).toBeCloseTo(SKIRT_CORD.front.up, 2);
    expect(none.cord.startOver(2 * q)).toBeCloseTo(SKIRT_CORD.startUp, 2);
    for (let c = 0; c < none.C; c++) { expect(none.cord.startOver(c)).toBeGreaterThanOrEqual(0); expect(none.cord.startOver(c)).toBeLessThanOrEqual(SKIRT_CORD.front.up + 1e-6); }
    const full = cordOn('full');
    expect(full.cord.startOver(2 * q)).toBeCloseTo(SKIRT_CORD.startUp, 2);
    expect(full.cord.startOver(0)).toBeLessThan(0.01);
    // its own length at TIGHTNESS 50% is `grip` shorter than the loop it starts on
    expect(full.cord.length).toBeCloseTo(full.cord.cut * (1 - SKIRT_CORD.grip), 6);
  }, 120_000);
});
