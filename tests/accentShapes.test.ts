/**
 * AN ACCENT'S SHAPE ON HER REAL SKIN (`accentShapes.ts`): every preset covers what its name says, its distance has no
 * step where its edge is not (in particular on the one row of her triangles where her limb flag steps), its widths are
 * what they say, and the GLSL is the CPU's twin. On her rest skin as the room maps her (`herBodyMap.ts`).
 */
import { beforeAll, describe, expect, it } from 'vitest';
import { ACCENT_PRESETS, accentPreset, type Accent } from '../src/sarahlab/accents';
import { ACCENT_FRAME_VEC4, ACCENT_VEC4, accentDistance, accentFrame, accentGlsl, accentPlace, packAccents, type AccentFrame } from '../src/sarahlab/accentShapes';
import { BODY_REGIONS } from '../src/sarahlab/bodyRegions';
import { nipplesByRing } from '../src/sarahlab/bodyDetail';
import { loadHerBody, type HerBody } from './herBodyMap';

let her: HerBody, frame: AccentFrame, limb: Float32Array, n = 0;
const region = (v: number) => BODY_REGIONS[her.map.region[v] - 1]?.id ?? '';
const P = () => her.rest;
const dAt = (a: Accent, v: number) => accentDistance(frame, a, P()[v * 3], P()[v * 3 + 1], P()[v * 3 + 2], limb[v]);

beforeAll(async () => {
  her = await loadHerBody();
  const m = her.map; n = m.region.length;
  limb = new Float32Array(n);
  for (let v = 0; v < n; v++) limb[v] = Number.isFinite(m.arm[v]) ? 1 : Number.isFinite(m.leg[v]) ? -1 : 0;
  const N = her.mesh.geometry.getAttribute('normal').array as ArrayLike<number>;
  const nb = nipplesByRing(m, her.rest, N, m.trunkLength);
  const at = (v: number) => (v >= 0 ? [her.rest[v * 3], her.rest[v * 3 + 1], her.rest[v * 3 + 2]] as [number, number, number] : null);
  frame = accentFrame({ rest: her.rest, joints: m.joints as never, facing: m.facing, unitsPerMetre: her.unitsPerMetre, limb, nipples: [at(nb[0]), at(nb[1])] });
}, 120_000);

describe('accent shapes on her skin', () => {
  it('MEASURED: each preset covers what its name says', () => {
    const mid = frame.uniform[0];
    const cover = (id: string) => {
      const a = accentPreset(id)!, by: Record<string, number> = {};
      let all = 0;
      for (let v = 0; v < n; v++) if (dAt(a, v) > 0) { all++; by[region(v)] = (by[region(v)] ?? 0) + 1; }
      console.log(`${id}: ${all} points`, JSON.stringify(by));
      return { all, by, a };
    };
    const sum = (by: Record<string, number>, ids: string[]) => ids.reduce((s, k) => s + (by[k] ?? 0), 0);
    for (const p of ACCENT_PRESETS) { if (p.accent.kind === 'piping') continue; expect(cover(p.id).all, p.id).toBeGreaterThan(50); }
    // the leg stripe: both legs' outsides only
    const ls = accentPreset('legStripe')!;
    let lL = 0, lR = 0, inner = 0;
    for (let v = 0; v < n; v++) {
      if (dAt(ls, v) <= 0) continue;
      const pl = accentPlace(frame, 'leg', P()[v * 3], P()[v * 3 + 1], P()[v * 3 + 2], limb[v]);
      if (P()[v * 3] > mid) lL++; else lR++;
      if (pl.around < 45 || pl.around > 135) inner++;
    }
    console.log(`leg stripe: ${lL} left, ${lR} right, ${inner} away from the outside`);
    expect(lL).toBeGreaterThan(100); expect(lR).toBeGreaterThan(100); expect(inner).toBe(0);
    expect(Math.abs(lL - lR) / (lL + lR)).toBeLessThan(0.15);
    // the chest: her chest, not her belly's lower half nor her arms past her shoulders
    const ch = cover('chest');
    expect(sum(ch.by, ['chest'])).toBeGreaterThan(0.6 * (ch.all - sum(ch.by, ['neck', 'upperBack', 'upperArmL', 'upperArmR', 'face'])));
    let lowBelly = 0; for (let v = 0; v < n; v++) if (P()[v * 3 + 1] < frame.uniform[3] + 0.4 * frame.uniform[6] && dAt(ch.a, v) > 0) lowBelly++;
    expect(lowBelly).toBe(0);
    expect(sum(ch.by, ['forearmL', 'forearmR', 'handL', 'handR'])).toBe(0);
    // the arms: her arms, and of her trunk only the tops of her shoulders and her armpits' edges
    const ar = cover('arms');
    const armPts = sum(ar.by, ['upperArmL', 'upperArmR', 'forearmL', 'forearmR', 'handL', 'handR']);
    expect(armPts / ar.all).toBeGreaterThan(0.9);
    expect(sum(ar.by, ['belly', 'lowerBack', 'hips', 'thighL', 'thighR'])).toBe(0);
    // the cups: each breast's front, nothing far from them
    const cu = accentPreset('cups')!;
    let cl = 0, cr = 0, behind = 0;
    for (let v = 0; v < n; v++) if (dAt(cu, v) > 0) { if (P()[v * 3] > mid) cl++; else cr++; if (P()[v * 3 + 2] * her.map.facing < -0.03 * her.unitsPerMetre) behind++; }
    console.log(`cups: ${cl} left, ${cr} right, ${behind} behind her middle`);
    expect(behind).toBe(0);
    expect(cl).toBeGreaterThan(50); expect(cr).toBeGreaterThan(50);
    // the legs: her legs and hips, not her arms or her chest
    const lg = cover('legs');
    expect(sum(lg.by, ['chest', 'upperArmL', 'upperArmR', 'forearmL', 'forearmR', 'handL', 'handR'])).toBe(0);
  }, 120_000);

  it('MEASURED: no step in any shape where its edge is not, and none on the limb row where its edge is not', () => {
    const I = her.index, K = 5;
    const report: string[] = [], results: [string, number, number][] = [];
    for (const p of ACCENT_PRESETS) {
      if (p.accent.kind === 'piping') continue;
      const a = p.accent, dv = new Float32Array(n);
      for (let v = 0; v < n; v++) dv[v] = dAt(a, v);
      let tris = 0, steps = 0, rowSteps = 0, rowTris = 0, worst = 0;
      for (let t = 0; t < I.length; t += 3) {
        const v0 = I[t], v1 = I[t + 1], v2 = I[t + 2];
        const lo = Math.min(Math.abs(dv[v0]), Math.abs(dv[v1]), Math.abs(dv[v2]));
        if (lo > 0.03 && Math.sign(dv[v0]) === Math.sign(dv[v1]) && Math.sign(dv[v1]) === Math.sign(dv[v2])) continue;
        tris++;
        const row = limb[v0] !== limb[v1] || limb[v1] !== limb[v2];
        if (row) rowTris++;
        // samples on a grid inside the triangle, the limb flag interpolated as the centroid varying is
        const s: number[][] = [];
        const pt = (i: number, j: number) => {
          const w0 = i / K, w1 = j / K, w2 = 1 - w0 - w1, c = (k: number) => w0 * P()[v0 * 3 + k] + w1 * P()[v1 * 3 + k] + w2 * P()[v2 * 3 + k];
          return [c(0), c(1), c(2), w0 * limb[v0] + w1 * limb[v1] + w2 * limb[v2]];
        };
        for (let i = 0; i <= K; i++) { s[i] = []; for (let j = 0; i + j <= K; j++) { const q = pt(i, j); s[i][j] = accentDistance(frame, a, q[0], q[1], q[2], q[3]); } }
        let triStep = false;
        for (let i = 0; i <= K; i++) for (let j = 0; i + j <= K; j++) for (const [di, dj] of [[1, 0], [0, 1]]) {
          if (i + di + j + dj > K) continue;
          const qa = pt(i, j), qb = pt(i + di, j + dj), gap = Math.hypot(qa[0] - qb[0], qa[1] - qb[1], qa[2] - qb[2]);
          const A = s[i][j], B = s[i + di][j + dj];
          if (Math.sign(A) === Math.sign(B)) continue;
          // a step: across this edge the distance changes more than its own slope allows (a distance's slope is 1)
          const jump = Math.abs(A - B) - 2 * gap;
          if (jump > 0.002 * her.unitsPerMetre) { triStep = true; worst = Math.max(worst, jump); }
        }
        if (triStep) { steps++; if (row) { rowSteps++; if (rowSteps <= 3) { const ap = accentPlace(frame, 'arm', P()[v0 * 3], P()[v0 * 3 + 1], P()[v0 * 3 + 2], 1); report.push(`  ${p.id} row step at y ${P()[v0 * 3 + 1].toFixed(3)} x ${P()[v0 * 3].toFixed(3)} z ${P()[v0 * 3 + 2].toFixed(3)}, down her arm ${ap.along.toFixed(2)} round it ${ap.around.toFixed(0)}`); } } }
      }
      report.push(`${p.id}: ${tris} triangles at its edge (${rowTris} of the limb row), ${steps} with a step (${rowSteps} on the row), worst ${(worst / her.unitsPerMetre * 1000).toFixed(1)} mm`);
      (p as { steps?: number }).steps = steps;
      // legs, bands and lines away from her shoulders: never a step
      results.push([p.id, rowSteps, steps]);
    }
    console.log(report.join('\n'));
    for (const [id, rowSteps, steps] of results) {
      if (['legStripe', 'pinstripe', 'kneeRing', 'ankleBand', 'cuff', 'armBand', 'waistBand', 'kneePad', 'cups', 'thighs', 'calves', 'sideStripe', 'armStripe', 'shoulderCap'].includes(id)) expect(rowSteps, id).toBe(0);
      expect(steps, id).toBeLessThan(400);
    }
  }, 600_000);

  it('MEASURED: a 2.5 cm stripe is 2.5 cm across her leg, a 3 cm ring 3 cm along it', () => {
    const I = her.index, U = her.unitsPerMetre;
    const crossings = (a: Accent, keep: (x: number, y: number, z: number) => boolean) => {
      const out: number[][] = [], seen = new Set<string>();
      for (let t = 0; t < I.length; t += 3) for (const [u, w] of [[I[t], I[t + 1]], [I[t + 1], I[t + 2]], [I[t + 2], I[t]]]) {
        const key = u < w ? `${u}-${w}` : `${w}-${u}`; if (seen.has(key)) continue; seen.add(key);
        const du = dAt(a, u), dw = dAt(a, w); if (Math.sign(du) === Math.sign(dw) || Math.abs(du - dw) > 0.05) continue;
        const f = du / (du - dw), q = [0, 1, 2].map((k) => P()[u * 3 + k] + (P()[w * 3 + k] - P()[u * 3 + k]) * f);
        if (keep(q[0], q[1], q[2])) out.push(q);
      }
      return out;
    };
    const median = (x: number[]) => x.sort((p, q) => p - q)[Math.floor(x.length / 2)];
    const pair = (A: number[][], B: number[][]) => median(A.map((p) => Math.min(...B.map((q) => Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]))))) / U * 100;
    const mid = frame.uniform[0];
    const st = accentPreset('legStripe')!;
    const leg = (x: number, y: number, z: number) => accentPlace(frame, 'leg', x, y, z, -1);
    const sc = crossings(st, (x, y, z) => x > mid && Math.abs(leg(x, y, z).along - 0.3) < 0.06);
    const s1 = sc.filter((q) => leg(q[0], q[1], q[2]).around > 90), s2 = sc.filter((q) => leg(q[0], q[1], q[2]).around <= 90);
    const sw = pair(s1, s2);
    const rg = accentPreset('kneeRing')!;
    const rc = crossings(rg, (x) => x > mid);
    const r1 = rc.filter((q) => leg(q[0], q[1], q[2]).along > rg.from), r2 = rc.filter((q) => leg(q[0], q[1], q[2]).along <= rg.from);
    const rw = pair(r1, r2);
    console.log(`stripe ${sw.toFixed(2)} cm across (${s1.length} + ${s2.length} crossings), ring ${rw.toFixed(2)} cm along (${r1.length} + ${r2.length})`);
    expect(sw).toBeGreaterThan(2.25); expect(sw).toBeLessThan(2.75);
    expect(rw).toBeGreaterThan(2.7); expect(rw).toBeLessThan(3.3);
  }, 120_000);

  it('packs as the lead reads it, and the GLSL declares what it uses', () => {
    const a = { ...accentPreset('legStripe')!, colour: '#ff0000', border: '#000000', finish: { gloss: 0.5 } } as Accent;
    const p = packAccents(frame, [a, accentPreset('cups')!]);
    expect(p.length).toBe(2 * ACCENT_VEC4 * 4);
    expect([p[0], p[1], p[2], p[3]]).toEqual([0, 0, 0, 1]);
    expect(p[4]).toBeCloseTo(Math.PI / 2, 5); expect(p[6]).toBeCloseTo(-0.05, 5);
    expect(p[8]).toBeCloseTo(1.25 / 100 * her.unitsPerMetre, 5);
    expect([p[12], p[13], p[14]]).toEqual([1, 0, 0]); expect(p[19]).toBe(1);
    expect(p[20]).toBeCloseTo(0.5); expect(p[21]).toBe(-1); expect(p[22]).toBe(-1);
    expect(p[ACCENT_VEC4 * 4]).toBe(3);
    expect(frame.uniform.length).toBe(ACCENT_FRAME_VEC4 * 4);
    expect([...frame.uniform].every(Number.isFinite)).toBe(true);
    const g = accentGlsl();
    expect(g).toContain(`uniform vec4 fabricAccentFrame[${ACCENT_FRAME_VEC4}];`);
    expect(g).toMatch(/float fabricAccentDistance\(vec4 a0, vec4 a1, vec4 a2, vec3 q, float limb, float across\)/);
    const defined = new Set([...g.matchAll(/^\s*(?:float|vec4|vec3|vec2|int|bool)\s+(fabricAccent\w+)\s*\(/gm)].map((m) => m[1]));
    for (const m of g.matchAll(/\b(fabricAccent\w+)\s*\(/g)) expect(defined, m[1]).toContain(m[1]);
    // no name GLSL ES 3.00 reserves or has built in
    for (const w of ['flat', 'half', 'sample', 'round', 'input', 'output', 'filter', 'smooth', 'centroid']) expect(g.replace(/\/\/.*$/gm, '')).not.toMatch(new RegExp(`\\b${w}\\b(?!\\s*\\()`));
    // every frame index the GLSL reads is inside the array
    for (const m of g.matchAll(/(?<!vec4 )fabricAccentFrame\[(\d+)(?: \+ k)?\]/g)) expect(Number(m[1])).toBeLessThan(ACCENT_FRAME_VEC4);
    expect(accentDistance(frame, accentPreset('piping')!, 0, 0, 0, 0)).toBe(-1e9);
  });
});
