/**
 * THE JOGGERS AS AN EXTRA SKIN (FIT 0; `src/sarahlab/garment/shellSpans.ts`, `trousers.ts` `placeJoggers`'s `shell`):
 *
 * - a particle graph's neighbours, and its spans laid by the shell round them: a straight run between two anchors with no
 *   rest offset, and the shell as it was laid held as it is (its rest offsets kept: a fixed point);
 * - its stand-off over her opening's area eased off along the shell, and each point put out of her skin to its own floor;
 * - on her body file at 0% belly, its own close pattern (`shellParams`) laid `SHELL.off` off her outline: none of it nearer
 *   her than that, most of it within 2 mm of it, its crotch zone smoothed and clear of her, its spans her seat's cleft, her
 *   groin's creases and round her crotch.
 */
import { beforeAll, describe, expect, it } from 'vitest';
import { JOGGERS, SHELL_CROTCH, shellAreaExtra, shellParams, tailorJoggers, type TailoredJoggers } from '../src/sarahlab/garment/trousers';
import { outOfSkin } from '../src/sarahlab/garment/roomShell';
import { SHELL, neighboursAlong, relaxSpans, shellSpans } from '../src/sarahlab/garment/shellSpans';
import { FACE_REST_OFFSET, FACE_REST_SCALE } from '../src/sarahlab/faceRig';
import { loadSarahInput } from './garmentSarahBody';

describe('a shell\'s spans', () => {
  it('reads a particle graph\'s neighbours', () => {
    const g = neighboursAlong(4, [0, 1, 1, 2, 2, 3, 0, 2]);
    const of = (p: number) => Array.from(g.list.subarray(g.start[p], g.start[p + 1])).sort();
    expect(of(0)).toEqual([1, 2]); expect(of(2)).toEqual([0, 1, 3]); expect(of(3)).toEqual([2]);
  });

  it('lays a run between two anchors straight, and keeps a shell as it was laid', () => {
    // a chain 0..6, its ends near her skin, its middle off her
    const n = 7, edges: number[] = [], places = new Float32Array(n * 3), distance = new Float32Array(n);
    for (let p = 0; p < n; p++) { places[p * 3] = p * 0.01; places[p * 3 + 1] = 0.02 * Math.sin((p / 6) * Math.PI); distance[p] = p === 0 || p === 6 ? 0.008 : 0.03; if (p) edges.push(p - 1, p); }
    const S = shellSpans(places, distance, edges, null);
    expect(Array.from(S.free).sort()).toEqual([1, 2, 3, 4, 5]);
    expect(S.depth).toBe(3);
    // no rest offset: straight between its ends
    const x = Float32Array.from(places);
    relaxSpans(x, S, new Float32Array(S.free.length * 3), 400);
    for (let p = 1; p < 6; p++) { expect(x[p * 3]).toBeCloseTo(p * 0.01, 5); expect(x[p * 3 + 1]).toBeCloseTo(0, 5); }
    // its own rest offsets: as it was laid, whatever it starts from
    const y = Float32Array.from(places);
    for (let p = 1; p < 6; p++) y[p * 3 + 1] = 0.2;
    relaxSpans(y, S, S.delta, 400);
    for (let i = 0; i < n * 3; i++) expect(y[i]).toBeCloseTo(places[i], 5);
  });

  it('never makes a span of a kept particle, nor of one no anchor reaches', () => {
    const S = shellSpans(new Float32Array(9), Float32Array.from([0.03, 0.03, 0.03]), [0, 1, 1, 2], Uint8Array.from([0, 1, 0]));
    expect(Array.from(S.free).sort()).toEqual([0, 2]);
    const lone = shellSpans(new Float32Array(6), Float32Array.from([0.03, 0.03]), [0, 1], null);
    expect(lone.free.length).toBe(0);
  });
});

describe('its stand-off over her opening\'s area, and out of her skin', () => {
  it('eases its extra off along the shell from where it is bound over the area', () => {
    // a chain 0..5, particle 0 bound to a vertex of the area
    const binding = { count: 6, tri: Uint32Array.from([1, 1, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0]), bary: new Float32Array(18), offset: new Float32Array(6), distance: new Float32Array(6) };
    const area = { verts: Uint8Array.from([0, 1]), extra: 0.008 }, e = shellAreaExtra(binding, area, [0, 1, 1, 2, 2, 3, 3, 4, 4, 5]);
    expect(e[0]).toBeCloseTo(0.008, 9);
    for (let p = 1; p < 6; p++) { expect(e[p]).toBeLessThan(e[p - 1]); expect(e[p]).toBeGreaterThanOrEqual(0); }
    expect(shellAreaExtra(binding, area)[1]).toBe(0);
    expect(shellAreaExtra(binding, null)[0]).toBe(0);
  });

  it('puts a point in her out through her skin to its own floor, and one beside it out to its floor', () => {
    const x = Float32Array.from([0, -0.5, 0, 0, 0.2, 0, 5, 5, 5]), point = new Float32Array(9), normal = Float32Array.from([0, 1, 0, 0, 1, 0, 0, 0, 0]);
    const r = outOfSkin(x, point, normal, [0.6, 0.8, 0.6], 6);
    expect(x[1]).toBeCloseTo(0.6, 6); expect(x[4]).toBeCloseTo(0.8, 6); expect(x[7]).toBe(5);
    expect(r.put).toBe(2); expect(r.most).toBeCloseTo(1.1, 6);
  });
});

describe('the joggers as an extra skin, on her at 0%', () => {
  let t: TailoredJoggers;
  beforeAll(async () => { t = tailorJoggers(await loadSarahInput(), { scale: FACE_REST_SCALE, offset: FACE_REST_OFFSET, params: shellParams(JOGGERS, SHELL.off), shell: SHELL.off }); }, 120_000);

  it('is cut close (its ease what the shell adds round her, its crotch at hers, no stack)', () => {
    const p = shellParams(JOGGERS, SHELL.off);
    for (const v of Object.values(p.ease)) expect(v).toBeCloseTo(2 * Math.PI * SHELL.off, 9);
    expect(p.crotchDrop).toBe(0); expect(p.backDrop).toBe(0); expect(p.stack).toBe(0);
    expect(p.front).toEqual(JOGGERS.front);
  });

  it('is laid `SHELL.off` off her: all but a few no nearer, most of it within 2 mm of that, none further than 4 cm', () => {
    const sh = t.shell!, d = sh.binding.distance, n = t.sewn.count;
    expect(sh.placed.positions.length).toBe(n * 3);
    for (let i = 0; i < n * 3; i++) expect(Number.isFinite(sh.placed.positions[i])).toBe(true);
    const ds = Array.from(d).sort((a, b) => a - b), q = (f: number) => ds[Math.floor(f * (n - 1))];
    // (none but a few where her skin turns sharply near another spot of her: nearer than 3 mm of it)
    expect(ds[0]).toBeGreaterThan(SHELL.off - 0.005);
    expect(q(0.05)).toBeGreaterThan(SHELL.off - 0.001);
    expect(q(0.01)).toBeGreaterThan(SHELL.off - 0.002);
    expect(Math.abs(q(0.5) - SHELL.off)).toBeLessThan(0.002);
    expect(q(0.9)).toBeLessThan(SHELL.off + 0.002);
    expect(ds[n - 1]).toBeLessThan(0.04);
  });

  it('marks the shell round her crotch, by her middle, from under her crotch to over it', () => {
    const sh = t.shell!, P = sh.placed.positions;
    let k = 0;
    for (let p = 0; p < t.sewn.count; p++) if (sh.crotch[p]) {
      k++;
      expect(P[p * 3 + 1]).toBeLessThan(t.legs.crotchY + SHELL_CROTCH.above + 0.02);
    }
    expect(k).toBeGreaterThan(50);
  });

  it('spans the cleft of her seat, her groin\'s creases and round her crotch, and little else', () => {
    const sh = t.shell!, S = shellSpans(sh.placed.positions, sh.binding.distance, t.sewn.edges, null, SHELL.anchor, sh.crotch), P = sh.placed.positions;
    expect(S.free.length).toBeGreaterThan(50);
    expect(S.free.length / t.sewn.count).toBeLessThan(0.12);
    expect(S.depth).toBeLessThanOrEqual(8);
    // (all of them by her middle, between under her crotch and her waist)
    for (const p of S.free) {
      expect(Math.abs(P[p * 3])).toBeLessThan(0.08);
      expect(P[p * 3 + 1]).toBeGreaterThan(t.legs.crotchY - 0.06);
      expect(P[p * 3 + 1]).toBeLessThan(t.draft.waistY + 0.05);
    }
    // the shell as laid is held as it is
    const x = Float32Array.from(P);
    relaxSpans(x, S, S.delta, 200);
    let most = 0;
    for (let i = 0; i < x.length; i++) most = Math.max(most, Math.abs(x[i] - P[i]));
    expect(most).toBeLessThan(1e-4);
  });
});
