/**
 * Our own skin's mouth (`template.ts` `HeadPlan.mouth`, `weights.ts` `ownJawWeights`): her lips' seam row split between her mouth's
 * corners into her upper lip's points and her lower lip's copies of them, the slit closed by a pocket behind her lips, and her jaw's
 * share of her head: her upper lip's seam none at her middle, her lower lip's copies all of it, the pocket's halves as their lips.
 */
import { describe, expect, it } from 'vitest';
import { HEAD_PLAN, OWN_PART, TRUNK_PLAN, trunkTemplate } from '../src/sarahlab/ownSkin/template';
import { ownJawWeights } from '../src/sarahlab/ownSkin/weights';
import { FACE_MOUTH } from '../src/sarahlab/faceRig';

const t = trunkTemplate({ ...TRUNK_PLAN, head: HEAD_PLAN });
const MO = HEAD_PLAN.mouth!, [iL, iR] = MO.cols, n = iR - iL;

describe('our own skin: her mouth', () => {
  it('splits her lips\' seam row between her mouth\'s corners and closes the slit with a pocket', () => {
    const copies = Array.from({ length: t.count }, (_, v) => v).filter((v) => t.part[v] === OWN_PART.mouth && t.ring[v] === 0);
    expect(copies.map((v) => t.col[v]).sort((a, b) => a - b)).toEqual(Array.from({ length: n - 1 }, (_, k) => iL + 1 + k));
    for (let k = 1; k <= MO.rings; k++) expect(t.part.filter((p, v) => p === OWN_PART.mouth && t.ring[v] === k).length).toBe(2 * n);
    // each copy in her lower lip's quads, none of her upper lip's; her upper lip's seam points in none of her lower lip's
    const seam = new Map<number, number>(); for (let v = 0; v < t.count; v++) if (t.part[v] === OWN_PART.lips && t.ring[v] === MO.row && !seam.has(t.col[v])) seam.set(t.col[v], v);
    for (let q = 0; q < t.quads.length; q += 4) {
      const four = Array.from(t.quads.subarray(q, q + 4)), lips = four.filter((v) => t.part[v] === OWN_PART.lips);
      if (lips.length !== 4 && four.some((v) => t.part[v] === OWN_PART.mouth && t.ring[v] === 0) && lips.length) expect(Math.max(...lips.map((v) => t.ring[v]))).toBeLessThanOrEqual(MO.row);
      for (let i = iL + 1; i < iR; i++) if (four.includes(seam.get(i)!) && lips.every((v) => t.ring[v] <= MO.row)) expect(lips.filter((v) => t.ring[v] < MO.row).length).toBe(0);
    }
  });

  it('gives her jaw her lower lip and its half of the pocket, and not her upper lip', () => {
    // (her lips' points on the room's seam line, `faceRig.ts` FACE_MOUTH, a column every 1.2 mm; the rows over and under it 2 mm apart)
    const rest = new Float64Array(t.count * 3), A2 = 4 * (HEAD_PLAN.middle!.find((m) => m.part === 'lips')!.half);
    const place = (v: number, col: number, dy: number) => { const x = (col - A2 / 2) * 0.0012; rest.set([x, FACE_MOUTH.seamY + dy, FACE_MOUTH.seamZ - 0.02 * (x / FACE_MOUTH.cornerX) ** 2], v * 3); };
    for (let v = 0; v < t.count; v++) {
      if (t.part[v] === OWN_PART.lips) place(v, t.col[v], (t.ring[v] - MO.row) * 0.002);
      else if (t.part[v] === OWN_PART.mouth && t.ring[v] === 0) place(v, t.col[v], 0);
      else if (t.part[v] === OWN_PART.mouth) place(v, iL + (t.col[v] <= n ? t.col[v] : 2 * n - t.col[v]), 0);
    }
    const w = ownJawWeights(t, rest), mid = (iL + iR) / 2;
    for (let v = 0; v < t.count; v++) {
      if (t.part[v] === OWN_PART.lips && t.ring[v] === MO.row && t.col[v] === mid) expect(w[v]).toBeLessThan(0.02);
      if (t.part[v] === OWN_PART.mouth && t.ring[v] === 0 && t.col[v] === mid) expect(w[v]).toBeGreaterThan(0.98);
      if (t.part[v] === OWN_PART.mouth && t.ring[v] > 0 && t.col[v] === mid - iL) expect(w[v]).toBeLessThan(0.02);
      if (t.part[v] === OWN_PART.mouth && t.ring[v] > 0 && t.col[v] === 2 * n - (mid - iL)) expect(w[v]).toBeGreaterThan(0.98);
      if (t.part[v] === OWN_PART.head || t.part[v] === OWN_PART.nose) expect(w[v]).toBeGreaterThanOrEqual(0);
    }
    // her lower lip opening less toward her mouth's corners (the room's corner taper), more than her upper lip there
    const copyAt = (c: number) => { for (let v = 0; v < t.count; v++) if (t.part[v] === OWN_PART.mouth && t.ring[v] === 0 && t.col[v] === c) return w[v]; return NaN; };
    expect(copyAt(iL + 1)).toBeLessThan(copyAt(mid));
    expect(copyAt(iL + 1)).toBeGreaterThan(0.2);
  });
});
