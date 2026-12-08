/**
 * A SLEEVELESS TEE'S ARMHOLE, A ROUNDED CUTOUT (`topCut.TEE_ARMHOLE`; Joshua, 2026-12-04, his Breezy's crop top at
 * SLEEVE's least: "You can see around the armpits and actually all the painted shirts when you cut it"; 2026-12-08: "it
 * should be a rounded cutout and also; no paint under the arms"). On her rest skin as the room maps her.
 */
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { armSide, armholeArm, armholeAt, armholeOval, cutAt, topCut, topCutSpec, topFrame } from '../src/sarahlab/topCut';
import { COVERAGE_TEMPLATES, withDial } from '../src/sarahlab/paintTemplates';
import { seamDepth } from '../src/sarahlab/bodyRegions';
import { loadHerBody } from './herBodyMap';

const t = (id: string) => COVERAGE_TEMPLATES.find((x) => x.id === id)!.params;

describe("a sleeveless tee's armhole", () => {
  it('MEASURED: at SLEEVE\'s least it is laid, her armpit bare, the mix of her two skins never moving its edge, her arm bare', async () => {
    const her = await loadHerBody(), m = her.map, J = m.joints!, U = her.unitsPerMetre, P = m.rest!, isArm = (v: number) => Number.isFinite(m.arm[v]);
    const f = topFrame({ rest: P, index: her.index, unitsPerMetre: U, facing: m.facing, joints: { neck: J.neck, hipL: J.hipL, hipR: J.hipR, shoulderL: J.shoulderL, elbowL: J.elbowL, wristL: J.wristL, shoulderR: J.shoulderR, elbowR: J.elbowR, wristR: J.wristR }, sideSeam: seamDepth(m), armSkin: isArm });
    const least = withDial(t('crop'), 'sleeve', -0.05), cut = topCut(topCutSpec(least, f, least.hemFront), f), A = cut.spec.armhole!;
    expect(A).toBeTruthy();
    console.log(`the oblong ${(2 * A.wu / U * 100).toFixed(1)} by ${(2 * A.hv / U * 100).toFixed(1)} cm, its middle ${((f.neckY - A.cv) / U * 100).toFixed(1)} cm under her neck joint; its gate ${(A.gateTop / U * 100).toFixed(1)} cm out at its top, ${(A.gateBottom / U * 100).toFixed(1)} at its foot`);
    // NO EDGE ALONG HER TRIANGLES, on her full skin and her light one: wherever the cut is a millimetre and more either
    // side of its edge, the row's mix of her two skins says the same as either skin alone; in the oblong's bottom fifth
    // the row is bare (her armpit: no paint under her arms)
    const buf = readFileSync('public/models/sarah-v2-body-light.bin'), light = new Uint32Array(buf.buffer, buf.byteOffset, buf.byteLength / 4);
    for (const L of [her.index, light]) {
      let n = 0, differ = 0, low = 0, lowCovered = 0;
      for (let k = 0; k + 2 < L.length; k += 3) {
        const v = [L[k], L[k + 1], L[k + 2]], a = v.map((i) => (isArm(i) ? 1 : 0)), s = a[0] + a[1] + a[2];
        if (s === 0 || s === 3) continue;
        for (let p = 0; p <= 12; p++) for (let q = 0; p + q <= 12; q++) {
          const w = [p / 12, q / 12, 1 - p / 12 - q / 12], at = (c: number) => w[0] * P[v[0] * 3 + c] + w[1] * P[v[1] * 3 + c] + w[2] * P[v[2] * 3 + c];
          const y = at(1);
          if (y < A.cv - A.hv || y > A.cv + A.hv || y < cut.spec.hemY + 0.01 * U) continue;
          const share = w[0] * a[0] + w[1] * a[1] + w[2] * a[2], d = cutAt(cut, at(0), y, at(2), share), d0 = cutAt(cut, at(0), y, at(2), 0), d1 = cutAt(cut, at(0), y, at(2), 1);
          n++;
          if ((Math.abs(d0) > 0.001 * U && Math.sign(d) !== Math.sign(d0)) || (Math.abs(d1) > 0.001 * U && Math.sign(d) !== Math.sign(d1))) differ++;
          if (y < A.cv - 0.6 * A.hv) { low++; if (d > 0) lowCovered++; }
        }
      }
      const which = L === her.index ? 'full' : 'light';
      console.log(`${which}: ${n} places of the row, ${differ} where the mix of her skins changes the cut; ${low} in its bottom fifth, ${lowCovered} covered`);
      expect(n, which).toBeGreaterThan(5000); expect(differ, which).toBe(0);
      expect(low, which).toBeGreaterThan(1000); expect(lowCovered, which).toBe(0);
    }
    // her arm's skin outside the oblong bare, down to her hand; her trunk's skin covered across her chest, inside the gate,
    // down to her hem
    let arm = 0, armCovered = 0, chest = 0, chestBare = 0;
    for (let v = 0; v < P.length / 3; v++) {
      const x = P[v * 3], y = P[v * 3 + 1], z = P[v * 3 + 2], out = Math.abs(x - f.mid);
      if (isArm(v)) { if (armholeOval(A, z * f.facing, y) < 0) { arm++; if (cutAt(cut, x, y, z, 1) > 0) armCovered++; } continue; }
      if (y < cut.spec.hemY + 0.01 * U || y > f.neckY - 0.12 * U || out > A.gateBottom - 0.01 * U) continue;
      chest++; if (cutAt(cut, x, y, z, 0) <= 0) chestBare++;
    }
    expect(arm).toBeGreaterThan(5000); expect(armCovered).toBe(0);
    expect(chest).toBeGreaterThan(1500); expect(chestBare).toBe(0);
    // (her arm's own say and her trunk's are one over her shoulders: `armholeArm` is the armhole's own there)
    expect(armholeArm(A, A.gateTop - 0.002 * U, A.cz, A.cv + A.hv * 0.5)).toBeCloseTo(-armholeAt(A, A.gateTop - 0.002 * U, A.cz, A.cv + A.hv * 0.5), 9);
    // ITS SIZE: smaller, its gate further out over her shoulder and its foot nearer her armpit; the row in it at either
    const small = topCut(topCutSpec({ ...least, armOpening: 0 }, f, least.hemFront), f).spec.armhole!, big = topCut(topCutSpec({ ...least, armOpening: 1 }, f, least.hemFront), f).spec.armhole!;
    expect(small.gateTop).toBeGreaterThan(big.gateTop + 0.03 * U); expect(small.cv - small.hv).toBeGreaterThan(big.cv - big.hv); expect(small.wu).toBeLessThan(big.wu);
    for (const [k, a] of [['small', small], ['big', big]] as const) console.log(`${k}: ${(2 * a.wu / U * 100).toFixed(1)} by ${(2 * a.hv / U * 100).toFixed(1)} cm, foot ${((f.neckY - (a.cv - a.hv)) / U * 100).toFixed(1)} cm under her neck joint, gate ${(a.gateTop / U * 100).toFixed(1)} to ${(a.gateBottom / U * 100).toFixed(1)}`);
  }, 120_000);

  it('a top with a sleeve has none, and its sleeve ends where it always did', async () => {
    const her = await loadHerBody(), m = her.map, J = m.joints!, U = her.unitsPerMetre, P = m.rest!, isArm = (v: number) => Number.isFinite(m.arm[v]);
    const f = topFrame({ rest: P, index: her.index, unitsPerMetre: U, facing: m.facing, joints: { neck: J.neck, hipL: J.hipL, hipR: J.hipR, shoulderL: J.shoulderL, elbowL: J.elbowL, wristL: J.wristL, shoulderR: J.shoulderR, elbowR: J.elbowR, wristR: J.wristR }, sideSeam: seamDepth(m), armSkin: isArm });
    for (const p of [t('teeShort'), t('crop'), withDial(t('crop'), 'sleeve', 0)]) expect(topCut(topCutSpec(p, f, p.hemFront), f).spec.armhole).toBeUndefined();
    // (and with her arm's skin not told, none either)
    const g = topFrame({ rest: P, index: her.index, unitsPerMetre: U, facing: m.facing, joints: { neck: J.neck, hipL: J.hipL, hipR: J.hipR, shoulderL: J.shoulderL, elbowL: J.elbowL, wristL: J.wristL, shoulderR: J.shoulderR, elbowR: J.elbowR, wristR: J.wristR } });
    const least = withDial(t('crop'), 'sleeve', -0.05);
    expect(topCut(topCutSpec(least, g, least.hemFront), g).spec.armhole).toBeUndefined();
    void armSide;
  }, 120_000);
});
