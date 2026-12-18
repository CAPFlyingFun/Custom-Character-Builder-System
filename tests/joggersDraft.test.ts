/**
 * JOGGERS DRAFTED FROM HER LEGS (`src/sarahlab/garment/trousers.ts`, stage 1), on her body file at 0% belly:
 *
 * - her legs measured: her crotch under her pelvis and over her knees, each leg's girth down to her ankle, her thigh the
 *   widest of it, her two legs mirror each other;
 * - the pattern: four pieces, closed counter-clockwise outlines of named edges; each seam's two edges within 5% of each
 *   other's length; it meshes, sews and validates clean -- ONE sheet with THREE openings (her waist, her two ankles);
 * - it goes round her: at every level its girth is her own and more (its ease), never less.
 */
import { beforeAll, describe, expect, it } from 'vitest';
import { polyLength } from '../src/sarahlab/garment/curves';
import { hullAt, measureBody, perimeter } from '../src/sarahlab/garment/measure';
import { JOGGERS, bodyY, draftJoggers, measureLegs, patternY, sewJoggers, type JoggerDraft, type LegMeasure } from '../src/sarahlab/garment/trousers';
import type { BodyMeasure, GarmentReport } from '../src/sarahlab/garment/types';
import { loadSarahInput } from './garmentSarahBody';

let measure: BodyMeasure, legs: LegMeasure, draft: JoggerDraft, report: GarmentReport;

beforeAll(async () => {
  const body = await loadSarahInput();
  measure = measureBody(body);
  legs = measureLegs(body);
  draft = draftJoggers(measure, legs);
  report = sewJoggers(draft).report;
}, 120_000);

describe('her legs, measured', () => {
  it('her crotch is under her pelvis and over her knees; each leg runs from it to her ankle, its thigh the widest', () => {
    expect(legs.crotchY).toBeLessThan(measure.hip.y);
    expect(legs.crotchY).toBeGreaterThan(legs.kneeY + 0.2);
    for (const L of legs.legs) {
      expect(L.length).toBeGreaterThan(30);
      const most = Math.max(...L.map((l) => l.girth));
      expect(L.slice(0, 4).some((l) => l.girth === most)).toBe(true);
      // a thigh is 45 to 75 cm round, an ankle 18 to 30
      expect(most).toBeGreaterThan(0.45); expect(most).toBeLessThan(0.75);
      expect(L[L.length - 1].girth).toBeGreaterThan(0.18); expect(L[L.length - 1].girth).toBeLessThan(0.3);
    }
    // her two legs mirror each other to a centimetre round
    const n = Math.min(legs.legs[0].length, legs.legs[1].length);
    for (let i = 0; i < n; i++) expect(Math.abs(legs.legs[0][i].girth - legs.legs[1][i].girth)).toBeLessThan(0.012);
  });
});

describe('the joggers\' pattern', () => {
  it('is four closed counter-clockwise pieces, its seams\' sides within 5% of each other', () => {
    expect(draft.pattern.pieces.map((p) => p.id)).toEqual(['frontP', 'frontM', 'backP', 'backM']);
    for (const p of draft.pattern.pieces) {
      let area = 0;
      const pts = p.edges.flatMap((e) => e.points.slice(1));
      for (let i = 0; i < pts.length; i++) { const a = pts[i], b = pts[(i + 1) % pts.length]; area += a[0] * b[1] - b[0] * a[1]; }
      expect(area, p.id).toBeGreaterThan(0);
      for (let k = 0; k < p.edges.length; k++) {
        const e = p.edges[k], next = p.edges[(k + 1) % p.edges.length];
        expect(Math.hypot(e.points[e.points.length - 1][0] - next.points[0][0], e.points[e.points.length - 1][1] - next.points[0][1]), `${p.id} ${e.name}`).toBeLessThan(1e-9);
      }
    }
    const len = (piece: string, edge: string) => polyLength(draft.pattern.pieces.find((p) => p.id === piece)!.edges.find((e) => e.name === edge)!.points);
    for (const s of draft.pattern.seams) {
      const a = len(s.a.piece, s.a.edge), b = len(s.b.piece, s.b.edge);
      expect(Math.abs(a - b) / Math.max(a, b), s.name).toBeLessThan(0.05);
    }
  });

  it('sews clean: one sheet, three openings (her waist and her two ankles)', () => {
    expect(report.problems).toEqual([]);
    expect(report.components).toBe(1);
    expect(report.nonManifoldEdges).toBe(0);
    expect(report.flippedEdges).toBe(0);
    expect(report.openings.length).toBe(3);
    expect(report.euler).toBe(-1);
    const waist = report.openings.find((o) => o.some((e) => e.endsWith(':waist')))!;
    expect([...waist].sort()).toEqual(['backM:waist', 'backP:waist', 'frontM:waist', 'frontP:waist']);
  });

  it('goes round her with room: its girth at each level is hers and more', () => {
    for (const w of draft.widths) {
      const round = 2 * (w.front + w.back);
      const hers = w.y > legs.crotchY ? perimeter(hullAt(measure.form, w.y)) : 2 * (legs.legs[0][0].girth);
      if (w.y < legs.crotchY - 0.05) {
        // below the crotch each leg is its own: a front and a back of one leg round it
        const L = legs.legs[0], at = L.reduce((b, l) => (Math.abs(l.y - w.y) < Math.abs(b.y - w.y) ? l : b));
        expect(w.front + w.back, `y ${w.y.toFixed(2)}`).toBeGreaterThan(at.girth + JOGGERS.ease.cuff * 0.9);
      } else if (w.y > legs.crotchY + 0.03) {
        expect(round, `y ${w.y.toFixed(2)}`).toBeGreaterThan(hers);
      }
    }
  });

  it('splits her seat evenly front and back, and gives the back of her leg `backLeg` of its ease (Joshua: "the backend seems too loose")', () => {
    expect(JOGGERS.front.seat).toBe(0.5);
    expect(JOGGERS.backLeg).toBe(0.5);
    // under her crotch a front is as it was; a back narrower over her knee (less of its ease the nearer her crotch), and
    // under her knee as it was (taken off the back of her calf too, her rear leg in a stride tore it open there)
    const plain = draftJoggers(measure, legs, { ...JOGGERS, backLeg: 1 });
    let over = 0;
    for (let i = 0; i < draft.widths.length; i++) {
      const w = draft.widths[i], p = plain.widths[i];
      if (w.y > legs.crotchY - 0.05) continue;
      expect(w.front, `y ${w.y.toFixed(2)}`).toBeCloseTo(p.front, 9);
      if (w.y > legs.kneeY + 0.05) { expect(w.back, `y ${w.y.toFixed(2)}`).toBeLessThan(p.back - 0.005); over++; }
      else if (w.y <= legs.kneeY) expect(w.back, `y ${w.y.toFixed(2)}`).toBeCloseTo(p.back, 9);
    }
    expect(over).toBeGreaterThan(0);
  });

  it('is cut its stack longer than her leg under her knee, and the same over it', () => {
    const st = draft.stack;
    expect(st.kneeY).toBeCloseTo(legs.kneeY, 6);
    // under her knee its pattern is k of her length, its hem `stack` under hers; over it, one to one
    expect(patternY(st, draft.hemY)).toBeCloseTo(draft.hemY - JOGGERS.stack, 6);
    expect(patternY(st, legs.kneeY + 0.1)).toBeCloseTo(legs.kneeY + 0.1, 9);
    for (const y of [draft.hemY, (draft.hemY + legs.kneeY) / 2, legs.kneeY, 0.9]) expect(bodyY(st, patternY(st, y))).toBeCloseTo(y, 9);
    // its outseam as cut: the leg's pieces reach `stack` lower than her hem
    const front = draft.pattern.pieces.find((p) => p.id === 'frontP')!;
    const lowest = Math.min(...front.edges.flatMap((e) => e.points.map((q) => q[1])));
    expect(lowest).toBeCloseTo(draft.hemY - JOGGERS.stack, 3);
  });
});
