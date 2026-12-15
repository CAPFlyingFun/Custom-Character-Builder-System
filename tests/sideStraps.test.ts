/**
 * A CROP TOP'S SIDE STRAPS (`topCut.SIDE_STRAPS`; Joshua, 2026-12-08, his Breezy against his reference, a latched harness:
 * "need to do the side belt/strap connector"). On her rest skin as the room maps her: one strap each side of her, down
 * from the top's hem to under her bump, its width as set and nothing of it on her arm; none until WIDTH is moved.
 */
import { describe, expect, it } from 'vitest';
import { SIDE_STRAPS, cutAt, strapAt, topCut, topCutSpec, topFrame } from '../src/sarahlab/topCut';
import { BREEZY_WIP, COVERAGE_TEMPLATES, dialValue, dialsFor, withDial } from '../src/sarahlab/paintTemplates';
import { seamDepth } from '../src/sarahlab/bodyRegions';
import { loadHerBody } from './herBodyMap';

const t = (id: string) => COVERAGE_TEMPLATES.find((x) => x.id === id)!.params;

describe("a crop top's side straps", () => {
  it('are offered on a crop top alone (in the work preview: BREEZY_WIP), none until their WIDTH is moved, and keep what the sliders set', () => {
    const was = BREEZY_WIP.on;
    BREEZY_WIP.on = false;
    for (const id of ['crop', 'cropTee', 'maternity']) expect(dialsFor(t(id)), id).not.toContain('strapWidth');
    BREEZY_WIP.on = true;
    try { for (const id of ['crop', 'cropTee', 'maternity']) expect(dialsFor(t(id)), id).toEqual(expect.arrayContaining(['strapWidth', 'strapRound', 'strapDown'])); } finally { BREEZY_WIP.on = was; }
    for (const id of ['teeCrew', 'tank', 'bandeau', 'leggingsHigh']) { const p = COVERAGE_TEMPLATES.find((x) => x.id === id)?.params; if (p) expect(dialsFor(p), id).not.toContain('strapWidth'); }
    const crop = t('crop');
    expect(dialValue(crop, 'strapWidth')).toBe(0);
    expect(dialValue(crop, 'strapRound')).toBe(SIDE_STRAPS.round);
    expect(dialValue(crop, 'strapDown')).toBeCloseTo(SIDE_STRAPS.down * 100, 9);
    const set = withDial(withDial(withDial(crop, 'strapWidth', 3), 'strapRound', 120), 'strapDown', 5);
    expect(set.straps).toEqual({ width: 0.03, round: SIDE_STRAPS.roundRange[1], down: 0.05 });
    expect(dialValue(set, 'strapWidth')).toBeCloseTo(3, 9);
    expect(withDial(set, 'strapWidth', 99).straps!.width).toBe(SIDE_STRAPS.most);
  });

  it('MEASURED: down each side of her from under its hem to under her bump, its width as set, never on her arm', async () => {
    const her = await loadHerBody(), m = her.map, J = m.joints!, U = her.unitsPerMetre, P = m.rest!, isArm = (v: number) => Number.isFinite(m.arm[v]);
    const f = topFrame({ rest: P, index: her.index, unitsPerMetre: U, facing: m.facing, joints: { neck: J.neck, hipL: J.hipL, hipR: J.hipR, shoulderL: J.shoulderL, elbowL: J.elbowL, wristL: J.wristL, shoulderR: J.shoulderR, elbowR: J.elbowR, wristR: J.wristR }, sideSeam: seamDepth(m), armSkin: isArm });
    const crop = withDial(withDial(t('crop'), 'sleeve', -0.05), 'hem', 0.63), plain = topCut(topCutSpec(crop, f, crop.hemFront), f);
    expect(plain.spec.straps).toBeUndefined();
    const worn = withDial(crop, 'strapWidth', SIDE_STRAPS.width * 100), cut = topCut(topCutSpec(worn, f, worn.hemFront), f), S = cut.spec.straps!;
    expect(S).toBeTruthy();
    const hem = cut.spec.hemY;
    // her trunk under the hem: inside a strap by 3 mm and more covered, outside it by 3 mm and more bare, each side of her
    const sides = [0, 0], inside = [0, 0];
    let covered = 0, bare = 0, wrong = 0, lowest = Infinity;
    for (let v = 0; v < P.length / 3; v++) {
      const x = P[v * 3], y = P[v * 3 + 1], z = P[v * 3 + 2];
      if (isArm(v)) { expect(cutAt(cut, x, y, z, 1)).toBe(cutAt(plain, x, y, z, 1)); continue; }
      // (by its hem the strap is the top's and the top's own cut is as it was: nothing is taken off)
      if (y > hem - 0.005 * U) { expect(cutAt(cut, x, y, z, 0)).toBeGreaterThanOrEqual(cutAt(plain, x, y, z, 0)); continue; }
      const s = strapAt(S, f.mid, f.facing, x, y, z), d = cutAt(cut, x, y, z, 0), k = x >= f.mid ? 0 : 1;
      if (Math.abs(s) < 0.003 * U) continue;
      if (s > 0) { inside[k]++; covered++; lowest = Math.min(lowest, y); if (!(d > 0)) wrong++; } else { bare++; if (!(d < 0)) wrong++; }
      sides[k]++;
    }
    console.log(`her trunk under the hem: ${covered} points in her straps (left ${inside[0]}, right ${inside[1]}), ${bare} bare; the lowest ${((lowest - f.hipY) / U * 100).toFixed(1)} cm over her hip joints`);
    expect(wrong).toBe(0);
    expect(inside[0]).toBeGreaterThan(150); expect(inside[1]).toBeGreaterThan(150);
    expect(Math.abs(inside[0] - inside[1]) / (inside[0] + inside[1])).toBeLessThan(0.1);
    // (it goes down to under her bump, past her bikini bottom's waistband: SIDE_STRAPS.down)
    expect(lowest).toBeLessThan(f.hipY + 0.01 * U);
    // ITS WIDTH: straight across it at its middle height, the covered skin is its width, along her surface
    const mid = (hem + S.endY) / 2;
    let span = 0;
    const strip: { x: number; y: number; z: number }[] = [];
    for (let v = 0; v < P.length / 3; v++) { const y = P[v * 3 + 1]; if (Math.abs(y - mid) < 0.004 * U && !isArm(v) && P[v * 3] > f.mid && P[v * 3 + 2] * f.facing > S.axis[1]) strip.push({ x: P[v * 3], y, z: P[v * 3 + 2] }); }
    strip.sort((a, b) => Math.atan2(a.x - f.mid, a.z) - Math.atan2(b.x - f.mid, b.z));
    // (each step round her counted for the share of it inside the strap, its two ends' say read in a straight line)
    for (let k = 1; k < strip.length; k++) {
      const a = strip[k - 1], b = strip[k], sa = strapAt(S, f.mid, f.facing, a.x, mid, a.z), sb = strapAt(S, f.mid, f.facing, b.x, mid, b.z), step = Math.hypot(a.x - b.x, a.z - b.z);
      span += sa > 0 && sb > 0 ? step : sa > 0 || sb > 0 ? step * Math.max(sa, sb) / Math.abs(sa - sb) : 0;
    }
    console.log(`across it half-way down: ${(span / U * 100).toFixed(1)} cm of her skin`);
    expect(span / U).toBeGreaterThan(SIDE_STRAPS.width * 0.7); expect(span / U).toBeLessThan(SIDE_STRAPS.width * 1.4);
  }, 60000);
});
