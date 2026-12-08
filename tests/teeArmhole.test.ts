/**
 * A TEE'S ARMHOLE where its sleeve does not reach (`topCut.TEE_ARMHOLE`; Joshua, 2026-12-04, his Breezy's crop top at
 * SLEEVE's least: "You can see around the armpits and actually all the painted shirts when you cut it"; 2026-12-08: "fix
 * the edges around the arms and make sure straight down and straight out (90°) looks good and doesn't show ragged
 * edges"). On her rest skin as the room maps her.
 */
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { SIDE_REACH, armSide, cutAt, frameReach, teeArmholeAt, topCut, topCutSpec, topFrame } from '../src/sarahlab/topCut';
import { COVERAGE_TEMPLATES, withDial } from '../src/sarahlab/paintTemplates';
import { seamDepth } from '../src/sarahlab/bodyRegions';
import { loadHerBody } from './herBodyMap';

const MM = 0.001;
const t = (id: string) => COVERAGE_TEMPLATES.find((x) => x.id === id)!.params;

describe("a tee's armhole at her trunk's reach", () => {
  it('MEASURED: at SLEEVE\'s least her trunk is covered and her arm not, and no edge lies along the row that joins the two', async () => {
    const her = await loadHerBody(), m = her.map, J = m.joints!, U = her.unitsPerMetre, P = m.rest!, isArm = (v: number) => Number.isFinite(m.arm[v]);
    const f = topFrame({ rest: P, index: her.index, unitsPerMetre: U, facing: m.facing, joints: { neck: J.neck, hipL: J.hipL, hipR: J.hipR, shoulderL: J.shoulderL, elbowL: J.elbowL, wristL: J.wristL, shoulderR: J.shoulderR, elbowR: J.elbowR, wristR: J.wristR }, sideSeam: seamDepth(m), armSkin: isArm });
    const crop = t('crop'), least = withDial(crop, 'sleeve', -0.05);
    const cut = topCut(topCutSpec(least, f, least.hemFront), f);
    expect(cut.armReach).toBeTruthy();
    // (her two sides' reach, which the picture keeps as one: how far apart where both are laid)
    const [L, R] = frameReach(f)!;
    let apart = 0;
    for (let k = 0; k < L.length; k++) if (Number.isFinite(L[k]) && Number.isFinite(R[k])) apart = Math.max(apart, Math.abs(L[k] - R[k]));
    console.log(`her two sides' reach at most ${(apart / U / MM).toFixed(1)} mm apart`);
    const inTop = (y: number) => y < f.neckY - SIDE_REACH.top * U && y > Math.max(cut.spec.hemY, f.neckY - SIDE_REACH.bottom * U) + 0.005 * U;
    // NO EDGE ALONG HER TRIANGLES, on her full skin and her light one: at every place of the row joining her arm's skin
    // to her trunk's over her shoulders (`TEE_ARMHOLE.down`), whatever the mix of her two skins there, the cut says the
    // same; under that, every place of it with any of her trunk's share is inside her reach (the edge on her arm's skin)
    const buf = readFileSync('public/models/sarah-v2-body-light.bin'), light = new Uint32Array(buf.buffer, buf.byteOffset, buf.byteLength / 4);
    const A = cut.spec.armhole!;
    for (const Lst of [her.index, light]) {
      let n = 0, differ = 0, most = 0;
      for (let k = 0; k + 2 < Lst.length; k += 3) {
        const v = [Lst[k], Lst[k + 1], Lst[k + 2]], a = v.map((i) => (isArm(i) ? 1 : 0)), s = a[0] + a[1] + a[2];
        if (s === 0 || s === 3) continue;
        for (let p = 0; p <= 12; p++) for (let q = 0; p + q <= 12; q++) {
          const w = [p / 12, q / 12, 1 - p / 12 - q / 12], at = (c: number) => w[0] * P[v[0] * 3 + c] + w[1] * P[v[1] * 3 + c] + w[2] * P[v[2] * 3 + c];
          const share = w[0] * a[0] + w[1] * a[1] + w[2] * a[2];
          if (at(1) < A.topY + 0.001 * U || at(1) < cut.spec.hemY + 0.01 * U) continue;
          const d = cutAt(cut, at(0), at(1), at(2), share), d0 = cutAt(cut, at(0), at(1), at(2), 0), d1 = cutAt(cut, at(0), at(1), at(2), 1);
          n++; most = Math.max(most, Math.abs(d - d0), Math.abs(d - d1));
          if (Math.abs(d0) > 0.001 * U && Math.sign(d) !== Math.sign(d0)) differ++;
        }
      }
      console.log(`${Lst === her.index ? 'full' : 'light'}: ${n} places of the row over her shoulders, the mix moving the cut ${(most / U / MM).toFixed(2)} mm at the most`);
      expect(n, Lst === her.index ? 'full' : 'light').toBeGreaterThan(1000);
      expect(differ, Lst === her.index ? 'full' : 'light').toBe(0);
      let near = Infinity;
      for (let k = 0; k + 2 < Lst.length; k += 3) {
        const v = [Lst[k], Lst[k + 1], Lst[k + 2]], a = v.map((i) => (isArm(i) ? 1 : 0)), s = a[0] + a[1] + a[2];
        if (s === 0 || s === 3) continue;
        for (let p = 0; p <= 12; p++) for (let q = 0; p + q <= 12; q++) {
          const w = [p / 12, q / 12, 1 - p / 12 - q / 12], at = (c: number) => w[0] * P[v[0] * 3 + c] + w[1] * P[v[1] * 3 + c] + w[2] * P[v[2] * 3 + c];
          if (armSide(w[0] * a[0] + w[1] * a[1] + w[2] * a[2]) > 0.999 || at(1) > A.topY - 0.02 * U || !inTop(at(1))) continue;
          near = Math.min(near, teeArmholeAt(cut, at(0), at(1), at(2))!);
        }
      }
      console.log(`${Lst === her.index ? 'full' : 'light'}: under them, the row ${(near / U / MM).toFixed(1)} mm and more inside her reach`);
      expect(near / U / MM, Lst === her.index ? 'full' : 'light').toBeGreaterThan(1);
    }
    // and no near-edge on her trunk's skin down the side of her chest (the dotted line, arms out): her trunk's skin from her
    // shoulders' window to her armpit is the drawings' range and more inside the cut, but where its hem or its neck is near
    // (the crop let down to her waist, so its hem is out of the way)
    const longer = topCut(topCutSpec(withDial(least, 'hem', 0.35), f, 0.35), f);
    let side = Infinity, sides = 0;
    for (let v = 0; v < P.length / 3; v++) {
      const y = P[v * 3 + 1];
      if (isArm(v) || y > A.topY - 0.02 * U || y < A.topY - 0.1 * U || Math.abs(P[v * 3] - f.mid) < 0.08 * U) continue;
      sides++; side = Math.min(side, cutAt(longer, P[v * 3], y, P[v * 3 + 2], 0));
    }
    expect(sides).toBeGreaterThan(500);
    console.log(`her trunk's side under her shoulders: ${(side / U / MM).toFixed(1)} mm and more inside`);
    expect(side / U / MM).toBeGreaterThan(25);
    // her arm, by her bones, 3 cm and more under her armpit, is bare; her trunk under her neck opening covered
    let arm = 0, armCovered = 0, trunk = 0, trunkBare = 0;
    // (her arm's skin is never cut by a hem: under her armpit, whatever the crop's hem, down to where her reach is laid)
    for (let v = 0; v < P.length / 3; v++) {
      const y = P[v * 3 + 1], d = cutAt(cut, P[v * 3], y, P[v * 3 + 2], isArm(v) ? 1 : 0);
      if (isArm(v)) { if (f.neckY - y < 0.215 * U || f.neckY - y > SIDE_REACH.bottom * U) continue; arm++; if (d > 0) armCovered++; }
      else if (inTop(y) && f.neckY - y > 0.12 * U) { trunk++; if (d <= 0) trunkBare++; }
    }
    expect(arm).toBeGreaterThan(100); expect(armCovered).toBe(0);
    expect(trunk).toBeGreaterThan(3000); expect(trunkBare).toBe(0);
  }, 120_000);

  it('a sleeve that reaches past her armpit ends where it always did', async () => {
    const her = await loadHerBody(), m = her.map, J = m.joints!, U = her.unitsPerMetre, P = m.rest!, isArm = (v: number) => Number.isFinite(m.arm[v]);
    const f = topFrame({ rest: P, index: her.index, unitsPerMetre: U, facing: m.facing, joints: { neck: J.neck, hipL: J.hipL, hipR: J.hipR, shoulderL: J.shoulderL, elbowL: J.elbowL, wristL: J.wristL, shoulderR: J.shoulderR, elbowR: J.elbowR, wristR: J.wristR }, sideSeam: seamDepth(m), armSkin: isArm });
    const tee = t('teeShort'), cut = topCut(topCutSpec(tee, f, tee.hemFront), f), none = { ...cut, armReach: null };
    let changed = 0, n = 0;
    for (let v = 0; v < P.length / 3; v++) {
      if (!isArm(v)) continue;
      const a = cutAt(cut, P[v * 3], P[v * 3 + 1], P[v * 3 + 2], 1), b = cutAt(none, P[v * 3], P[v * 3 + 1], P[v * 3 + 2], 1);
      if (Math.abs(b) < 0.01 * U) { n++; if (Math.abs(a - b) > 1e-6) changed++; }
    }
    expect(n).toBeGreaterThan(100); expect(changed).toBe(0);
  }, 120_000);
});
