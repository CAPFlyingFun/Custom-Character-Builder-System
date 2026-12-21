/**
 * OUR OWN SKIN: HER LEGS' CREASES IN ISLANDS OF RINGS A MILLIMETRE APART (`src/sarahlab/ownSkin/bands.ts`). The island's make
 * (every face a quad, its edge the strip's own), its shape in its own chart (every quad convex), and on her at 0%: its line on
 * her crease, its rings a millimetre and two off it, its points about a millimetre apart along it, none of its triangles facing
 * into her but a few by its ends, and its weights between its loop's and its first ring's.
 */
import { readFileSync } from 'node:fs';
import { beforeAll, describe, expect, it } from 'vitest';
import { loadBody } from '../scripts/preview/body.mjs';
import { vertexNormals } from '../src/sarahlab/gameSkin/link';
import { trunkAnchors, type HerJoints } from '../src/sarahlab/ownSkin/anchors';
import { OWN_BANDS, bandRuns, chartAt, insertBands, layBand, loopShifts, stubRing, type BandSpec, type LimbCrease } from '../src/sarahlab/ownSkin/bands';
import { bridgedNear, layOnHer } from '../src/sarahlab/ownSkin/fit';
import { SurfaceGrid } from '../src/sarahlab/gameSkin/surfaceGrid';
import { stubChains, trunkTemplate, underArmChains } from '../src/sarahlab/ownSkin/template';
import { ownWeights } from '../src/sarahlab/ownSkin/weights';

const plain = trunkTemplate();

describe('our own skin: an island of rings at a crease', () => {
  const spec: BandSpec = { limb: 'legL', j0: 17, n: 4 };
  const t = insertBands(plain, [spec]), b = t.bands[0];

  it('adds its points after the template\'s own, and keeps every face a quad, every edge in two of them but at the open ends', () => {
    const R = OWN_BANDS.runSubs, n = spec.n;
    // rings: (2n + 2) edges, runs and caps (each its share), joins 3/2 of each doubling; the line 16n + 1
    let count = 0, outer = Array.from({ length: 2 * n + 2 }, (_, j) => (j === n || j === 2 * n + 1 ? 1 : 1));
    for (let k = 0; k < R.length; k++) {
      const now = Array.from({ length: 2 * n + 2 }, (_, j) => (j === n || j === 2 * n + 1 ? OWN_BANDS.capSubs[k] : R[k]));
      count += now.reduce((a, x) => a + x, 0);
      for (let j = 0; j < now.length; j++) if (now[j] === 2 * outer[j]) count += (3 * outer[j]) / 2;
      outer = now;
    }
    count += R[R.length - 1] * n + 1;
    expect(b.points.length).toBe(count);
    expect(t.count).toBe(plain.count + count);
    expect(Math.min(...b.points)).toBe(plain.count);
    const uses = new Map<string, number>();
    for (let q = 0; q < t.quads.length; q += 4) {
      const four = Array.from(t.quads.subarray(q, q + 4));
      expect(new Set(four).size).toBe(4);
      for (let k = 0; k < 4; k++) { const a = four[k], c = four[(k + 1) % 4], key = a < c ? `${a},${c}` : `${c},${a}`; uses.set(key, (uses.get(key) ?? 0) + 1); }
    }
    const open = new Set<number>(); for (const [key, k] of uses) { expect(k).toBeLessThanOrEqual(2); if (k === 1) for (const v of key.split(',')) open.add(Number(v)); }
    const L = t.loops, ends = new Set([...L.neck, ...L.armEndL, ...L.armEndR, ...L.legEndL, ...L.legEndR]);
    expect([...open].sort((a, c) => a - c)).toEqual([...ends].sort((a, c) => a - c));
    // the island's edge is the strip's own points: the loop's j0..j0+n and its stub's first ring back
    const r1 = stubRing(plain, 'legL');
    expect(Array.from(b.block)).toEqual([...[17, 18, 19, 20, 21].map((k) => plain.loops.legL[k]), ...[21, 20, 19, 18, 17].map((k) => r1[k])]);
  });

  it('draws every quad of it convex in its own chart, its rings nested, the edge\'s steep first and last sides too', () => {
    // her seat's island as laid (MEASURED 2026-12-21: the loop moved 7.9 mm onto her trunk inside it -- 21 to 23 mm until then,
    // `OWN_BANDS.leg.G` -- the first ring 16 to 35 mm down)
    for (const [sp, X, T, E] of [
      [spec, [0, 0.02, 0.04, 0.06, 0.08], [0, 0.0079, 0.0079, 0.0079, 0], [0.016, 0.035, 0.035, 0.033, 0.018]],
      [{ limb: 'armL', j0: 7, n: 2 } as BandSpec, [0, 0.017, 0.034], [0, 0.0075, 0], [0.006, 0.009, 0.009]],
    ] as [BandSpec, number[], number[], number[]][]) {
      const n = sp.n, tt = insertBands(plain, [sp]), bb = tt.bands[0];
      const inv = (x: number) => { let i = 0; while (i < n - 1 && X[i + 1] < x) i++; return Math.min(n, Math.max(0, i + (x - X[i]) / (X[i + 1] - X[i]))); };
      const by = (a: number[], x: number) => { const u = inv(x), i = Math.min(n - 1, Math.floor(u)), g = u - i; return a[i] + g * (a[i + 1] - a[i]); };
      const Xf = (u: number) => { const i = Math.min(n - 1, Math.floor(u)), g = u - i; return X[i] + g * (X[i + 1] - X[i]); };
      const at = new Map<number, [number, number]>();
      bb.points.forEach((v, i) => { const c = chartAt(sp.limb, n, bb.beta[i], bb.level[i], Xf, X[n], (x) => by(T, x), (x) => by(E, x)); at.set(v, [c.x, c.w]); });
      for (let i = 0; i <= n; i++) { at.set(bb.block[i], [X[i], -T[i]]); at.set(bb.block[2 * n + 1 - i], [X[i], E[i]]); }
      const pts = new Set(bb.points); let bad = 0, all = 0;
      for (let q = 0; q < tt.quads.length; q += 4) {
        const f = Array.from(tt.quads.subarray(q, q + 4)); if (!f.some((v) => pts.has(v))) continue;
        const p = f.map((v) => at.get(v)!), cr = (a: number[], c: number[], d: number[]) => (c[0] - a[0]) * (d[1] - a[1]) - (c[1] - a[1]) * (d[0] - a[0]);
        const s = [cr(p[0], p[1], p[2]), cr(p[1], p[2], p[3]), cr(p[2], p[3], p[0]), cr(p[3], p[0], p[1])];
        all++; if (!(s.every((x) => x > 0) || s.every((x) => x < 0))) bad++;
      }
      expect(all).toBeGreaterThan(300);
      expect(bad).toBe(0);
    }
  });
});

describe('our own skin on her: her legs\' creases in islands, at her 0%', () => {
  let t: ReturnType<typeof insertBands<ReturnType<typeof trunkTemplate>>>, creases: LimbCrease[], pos: Float64Array, tri: Int32Array, band: Float32Array, herN: Float32Array, idx: Uint32Array;
  beforeAll(async () => {
    const body = await loadBody({ picture: false });
    const raw = readFileSync('scripts/data/sarah-v2-shaped-0.bin'), mesh0 = new Float32Array(raw.buffer, raw.byteOffset, raw.byteLength / 4);
    const her0 = new Float32Array(mesh0.length);
    for (let i = 0; i < mesh0.length; i += 3) { her0[i] = 0.89974678 * mesh0[i]; her0[i + 1] = 0.89974678 * mesh0[i + 1] + 0.8002533; her0[i + 2] = 0.89974678 * mesh0[i + 2] - 0.0340415; }
    const herLaid = bridgedNear(her0, body.index, [0, 0.8, -0.06], 0.12), laidN = vertexNormals(herLaid, body.index);
    const names = { hipL: 'Bone_014', hipR: 'Bone_009', kneeL: 'Bone_013', kneeR: 'Bone_008', ankleL: 'Bone_012', ankleR: 'Bone_007', shoulderL: 'Bone_026', shoulderR: 'Bone_021', elbowL: 'Bone_025', elbowR: 'Bone_020', wristL: 'Bone_024', wristR: 'Bone_019' } as const;
    const J = Object.fromEntries(Object.entries(names).map(([k, name]) => [k, body.joint(name)])) as unknown as HerJoints;
    const skin = { pos: herLaid, index: body.index, normal: laidN, limb: body.limb }, crease = { pos: her0, index: body.index, normal: vertexNormals(her0, body.index) };
    const chains = [...stubChains(plain), ...underArmChains(plain)];
    const first = trunkAnchors(plain, skin, J, crease);
    const natural = layOnHer(plain, first.anchors, skin, {}, first.soft, chains).pos;
    const second = trunkAnchors(plain, skin, J, crease, { natural });
    creases = [...(second.creases ?? [])];
    const laid = layOnHer(plain, second.anchors, skin, {}, second.soft, chains);
    t = insertBands({ ...plain, quads: laid.quads }, creases.flatMap(bandRuns));
    pos = new Float64Array(t.count * 3); pos.set(laid.pos); tri = new Int32Array(t.count).fill(-1); tri.set(laid.tri);
    band = new Float32Array(t.count * 3).fill(NaN);
    const surface = { pos: herLaid, index: body.index, normal: laidN }, grid = new SurfaceGrid(herLaid, body.index);
    for (const c of creases) {
      const shifts = loopShifts(c, t.bands.map((x) => x.spec), surface, grid), loop = plain.loops[c.limb], r1 = stubRing(plain, c.limb);
      for (let k = 0; k < loop.length; k++) { const ac = shifts[k] / (shifts[k] + c.reach[k]); band.set([k, 0, ac], loop[k] * 3); band.set([k, 1, ac], r1[k] * 3); }
    }
    for (const b of t.bands) {
      const o = layBand(b, creases.find((c) => c.limb === b.spec.limb)!, surface, grid, (v) => [laid.pos[v * 3], laid.pos[v * 3 + 1], laid.pos[v * 3 + 2]], plain);
      b.points.forEach((v, i) => { pos.set(o.pos.subarray(i * 3, i * 3 + 3), v * 3); tri[v] = o.tri[i]; band.set([o.u[i], o.a[i], o.ac[i]], v * 3); });
    }
    herN = laidN; idx = body.index;
  }, 300_000);

  it('sets an island under each of her cheeks, along the fold there, and none at her arms yet', () => {
    expect(OWN_BANDS.limbs).toEqual(['legL', 'legR']);
    expect(t.bands.map((b) => `${b.spec.limb} ${b.spec.j0} ${b.spec.n}`)).toEqual(['legL 17 4', 'legR 17 4']);
    // its loop moved onto her trunk inside it alone (its two ends where they were laid)
    for (const c of creases) for (const b of t.bands.filter((x) => x.spec.limb === c.limb)) {
      const loop = plain.loops[c.limb], K = loop.length;
      for (const k of [b.spec.j0, b.spec.j0 + b.spec.n]) { const v = loop[k % K]; expect(band[v * 3 + 2]).toBe(0); }
      for (let i = 1; i < b.spec.n; i++) { const v = loop[(b.spec.j0 + i) % K]; expect(band[v * 3 + 2]).toBeGreaterThan(0.25); }
    }
  });

  it('lays its line along her crease, its 1 and 2 mm rings that far off it across her skin, its points about a millimetre apart', () => {
    for (const b of t.bands) {
      const lineV = Array.from(b.points).filter((_, i) => b.level[i] === OWN_BANDS.runSubs.length + 1);
      const P = (v: number) => [pos[v * 3], pos[v * 3 + 1], pos[v * 3 + 2]];
      const steps = lineV.slice(1).map((v, i) => Math.hypot(...P(v).map((x, k) => x - P(lineV[i])[k])));
      steps.sort((a, c) => a - c);
      // her crease's line: some 1.2 mm a step (16 a loop edge of 18 to 22 mm, its ends drawn in)
      expect(steps[Math.floor(steps.length / 2)]).toBeGreaterThan(0.0008); expect(steps[Math.floor(steps.length / 2)]).toBeLessThan(0.0016);
      for (const [lv, want] of [[OWN_BANDS.runSubs.length, 0.001], [OWN_BANDS.runSubs.length - 1, 0.002]] as const) {
        // each of the ring's points on its runs (not round the ends): the nearest of the line
        const d: number[] = [];
        b.points.forEach((v, i) => {
          if (b.level[i] !== lv) return; const bb = b.beta[i], n = b.spec.n;
          if (!(bb > 0.5 && bb < n - 0.5) && !(bb > n + 1.5 && bb < 2 * n + 0.5)) return;
          d.push(Math.min(...lineV.map((u) => Math.hypot(...P(v).map((x, k) => x - P(u)[k])))));
        });
        d.sort((a, c) => a - c);
        const p50 = d[Math.floor(d.length / 2)];
        console.log(`${b.spec.limb} ring ${lv}: off her crease's line p50 ${(p50 * 1000).toFixed(2)} mm (${d.length} points)`);
        expect(Math.abs(p50 - want)).toBeLessThan(0.0004);
      }
    }
  });

  it('turns no more than a few of its triangles to face into her (by its ends), where none of the trunk\'s do more than before', () => {
    let bad = 0, all = 0;
    const herNrm = (v: number) => { const tt = tri[v]; if (tt < 0) return [0, 0, 0]; const a = idx[tt * 3], c = idx[tt * 3 + 1], d = idx[tt * 3 + 2]; return [0, 1, 2].map((k) => (herN[a * 3 + k] + herN[c * 3 + k] + herN[d * 3 + k]) / 3); };
    for (let q = 0; q < t.quads.length; q += 4) {
      const f = Array.from(t.quads.subarray(q, q + 4)); if (!f.some((v) => t.part[v] >= 11)) continue;
      for (const [a, c, d] of [[f[0], f[1], f[2]], [f[0], f[2], f[3]]]) {
        const A = [pos[a * 3], pos[a * 3 + 1], pos[a * 3 + 2]], u = [pos[c * 3] - A[0], pos[c * 3 + 1] - A[1], pos[c * 3 + 2] - A[2]], w = [pos[d * 3] - A[0], pos[d * 3 + 1] - A[1], pos[d * 3 + 2] - A[2]];
        const nn = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]], h = herNrm(a);
        all++; if (nn[0] * h[0] + nn[1] * h[1] + nn[2] * h[2] < 0) bad++;
      }
    }
    console.log(`islands: ${bad} of ${all} triangles facing into her`);
    expect(all).toBeGreaterThan(2000);
    expect(bad).toBeLessThanOrEqual(4);
  });

  it('gives each island point its loop\'s and its first ring\'s shares where it lies between them', () => {
    const own = { ...t, band } as typeof t & { band: Float32Array };
    const B = { pelvis: 0, spine: 1, chest: 2, neck: 3, shoulderL: 4, shoulderR: 5, hipL: 6, hipR: 7, spineY: 1.0, chestY: 1.2 };
    const { joints, weights } = ownWeights(own, pos, B);
    const share = (v: number, bone: number) => { let s = 0; for (let j = 0; j < 4; j++) if (joints[v * 4 + j] === bone) s += weights[v * 4 + j]; return s; };
    for (const b of t.bands) {
      const loop = plain.loops[b.spec.limb], r1 = stubRing(plain, b.spec.limb), K = loop.length, hip = b.spec.limb === 'legL' ? 6 : 7;
      b.points.forEach((v) => {
        let sum = 0; for (let j = 0; j < 4; j++) sum += weights[v * 4 + j];
        expect(sum).toBeCloseTo(1, 4);
        const u = band[v * 3], a = band[v * 3 + 1], k0 = Math.floor(u) % K, k1 = (k0 + 1) % K, g = u - Math.floor(u);
        const lo = share(loop[k0], hip) + g * (share(loop[k1], hip) - share(loop[k0], hip)), hi = share(r1[k0], hip) + g * (share(r1[k1], hip) - share(r1[k0], hip));
        expect(share(v, hip)).toBeCloseTo(lo + Math.min(1, Math.max(0, a)) * (hi - lo), 2);
      });
    }
  });
});
