import { describe, expect, it } from 'vitest';
import { nippleAt200, nippleFields, NipplePiece, nippleTube, nippleZones, NIPPLES, NIPPLES_FIELD, NIPPLES_FLAT_FIELD } from '../src/sarahlab/nippleShape';
import { bodyShapeFieldWeights } from '../src/sarahlab/sarahLabTool';
import { BODY_CONTROLS, defaultBodyShape, setControl } from '../src/actor/bodyShape';

/** A ball of radius `r` about `c` (a breast's front for the test), outward winding. */
function ball(c: readonly number[], r: number, rings = 48, segs = 96) {
  const pos: number[] = [], index: number[] = [], normal: number[] = [];
  for (let i = 0; i <= rings; i++) for (let j = 0; j < segs; j++) {
    const th = (Math.PI * i) / rings, ph = (2 * Math.PI * j) / segs, n = [Math.sin(th) * Math.cos(ph), Math.sin(th) * Math.sin(ph), Math.cos(th)];
    pos.push(c[0] + r * n[0], c[1] + r * n[1], c[2] + r * n[2]); normal.push(...n);
  }
  const at = (i: number, j: number) => i * segs + (j % segs);
  for (let i = 0; i < rings; i++) for (let j = 0; j < segs; j++) index.push(at(i, j), at(i + 1, j), at(i, j + 1), at(i, j + 1), at(i + 1, j), at(i + 1, j + 1));
  return { pos, index, normal };
}

describe('her nipples, flat to out', () => {
  it('is a control from 0 to 200, 100 as she is: out over 100, flush under it', () => {
    const spec = BODY_CONTROLS.find((c) => c.key === 'nipples')!;
    expect([spec.min, spec.max, spec.fallback, spec.group]).toEqual([0, 200, 100, 'breasts']);
    const w = (v: number) => bodyShapeFieldWeights(setControl(defaultBodyShape(), 'nipples', v), 100);
    const at = (v: number) => w(v)[NIPPLES_FIELD], flat = (v: number) => w(v)[NIPPLES_FLAT_FIELD];
    expect(at(100)).toBe(0); expect(at(0)).toBe(0); expect(at(150)).toBeCloseTo(0.5); expect(at(200)).toBe(1);
    expect(flat(100)).toBe(0); expect(flat(200)).toBe(0); expect(flat(50)).toBeCloseTo(0.5); expect(flat(0)).toBe(1);
  });

  it('at 200% is a rounded nipple on a raised areola: level on top, steep at its side, the areola soft at its edge', () => {
    const N = NIPPLES.nipple, A = NIPPLES.areola;
    expect(nippleAt200(0)).toBeCloseTo(N.h + A.h, 9);
    // its top round: level to `top` of its radius, and still most of its height half way out
    expect(nippleAt200(N.top * N.r * 0.99)).toBeCloseTo(N.h + A.h, 9);
    expect(nippleAt200(N.r * 0.5)).toBeGreaterThan(A.h + 0.8 * N.h);
    // its side: down to the areola by its radius, steep between (not a cone: a cone's middle is half its height)
    expect(nippleAt200(N.r)).toBeCloseTo(A.h, 9);
    expect(nippleAt200(N.r * 0.75)).toBeGreaterThan(A.h + 0.35 * N.h);
    // the areola: level, then none past its radius
    expect(nippleAt200(A.r - A.edge)).toBeCloseTo(A.h, 9);
    expect(nippleAt200(A.r)).toBe(0);
  });

  it('on a smooth breast stands the nipple and areola out along her skin, and moves nothing past its reach', () => {
    // a ball whose front passes through the areola's middle, facing +z there
    const c = NIPPLES.at[0], r = 0.08, B = ball([c[0], c[1], c[2] - r], r);
    const { out: f, flat } = nippleFields(B.pos, B.index, B.normal, { ...NIPPLES, at: [c] });
    expect(f.most).toBeGreaterThan(0.95 * (NIPPLES.nipple.h + NIPPLES.areola.h));
    expect(f.most).toBeLessThan(NIPPLES.nipple.h + NIPPLES.areola.h + 0.0003);
    // a ball is its own smooth curve: nothing of it is pressed flush (within 0.3 mm: the quadric's fit to a ball)
    expect(flat.most).toBeLessThan(0.0003);
    for (let k = 0; k < f.index.length; k++) {
      const v = f.index[k], d = Math.hypot(B.pos[v * 3] - c[0], B.pos[v * 3 + 1] - c[1], B.pos[v * 3 + 2] - c[2]), m = Math.hypot(f.move[k * 3], f.move[k * 3 + 1], f.move[k * 3 + 2]);
      if (d > NIPPLES.flush[1] * 1.02) expect(m).toBe(0);
      if (d > NIPPLES.areola.r * 1.05) expect(m).toBeLessThan(0.0002);
      // outward, along her skin's facing there
      if (m > 0.0002) expect(f.move[k * 3 + 2]).toBeGreaterThan(0);
    }
    // her facing turns on the nipple's slope
    expect(f.normal.some((x) => Math.abs(x) > 0.05)).toBe(true);
  });

  it('presses a cone on her breast flush with it at 0%, and makes it the rounded nipple at 200%', () => {
    // the ball with her sculpt's cone on it: 5.3 mm at its middle, none from 18 mm (MEASURED on her body file)
    const c = NIPPLES.at[0], r = 0.08, B = ball([c[0], c[1], c[2] - r], r), cone = (d: number) => 0.0053 * Math.max(0, 1 - d / 0.018);
    const pos = B.pos.slice();
    for (let v = 0; v < pos.length / 3; v++) {
      const d = Math.hypot(pos[v * 3] - c[0], pos[v * 3 + 1] - c[1]);
      if (pos[v * 3 + 2] > c[2] - 0.02) for (let k = 0; k < 3; k++) pos[v * 3 + k] += cone(d) * B.normal[v * 3 + k];
    }
    const { out, flat } = nippleFields(pos, B.index, B.normal, { ...NIPPLES, at: [c] });
    const moved = (f: typeof out) => { const m = new Float64Array(pos); f.index.forEach((v, k) => { for (let i = 0; i < 3; i++) m[v * 3 + i] += f.move[k * 3 + i]; }); return m; };
    const F = moved(flat), O = moved(out);
    for (let v = 0; v < pos.length / 3; v++) {
      const x = B.pos[v * 3] - c[0], y = B.pos[v * 3 + 1] - c[1], z = B.pos[v * 3 + 2] - (c[2] - r), d = Math.hypot(x, y);
      if (z < 0.06 || d > 0.03) continue;
      // flush: back on the ball within 0.3 mm (the quadric fitted to a ball 8 cm round, from 18 to 40 mm out)
      expect(Math.abs(Math.hypot(F[v * 3] - c[0], F[v * 3 + 1] - c[1], F[v * 3 + 2] - (c[2] - r)) - r)).toBeLessThan(0.0003);
      // out: the rounded nipple over the ball
      expect(Math.abs(Math.hypot(O[v * 3] - c[0], O[v * 3 + 1] - c[1], O[v * 3 + 2] - (c[2] - r)) - r - nippleAt200(d))).toBeLessThan(0.0005);
    }
  });
});

describe('her nipples laid where her skin is (NipplePiece)', () => {
  it('at 200% is a test tube: a half ball on top, its side straight up, its foot rounded into the areola', () => {
    const T = NIPPLES.tube, A = NIPPLES.areola, reach = T.r + T.fillet;
    expect(nippleTube(0)[0]).toBe(0); expect(nippleTube(0)[1]).toBeCloseTo(T.h + A.h, 9);
    // the half ball: at 45 degrees round it, its radius out and its height down by the same share
    const L = (T.r * Math.PI) / 2 + (T.h - T.r - T.fillet) + (T.fillet * Math.PI) / 2, at = (s: number) => nippleTube((s / L) * reach);
    const q = at((T.r * Math.PI) / 4);
    expect(q[0]).toBeCloseTo(T.r * Math.SQRT1_2, 9); expect(q[1] - A.h).toBeCloseTo(T.h - T.r + T.r * Math.SQRT1_2, 9);
    // its side: as wide all the way down
    const s0 = (T.r * Math.PI) / 2, side = T.h - T.r - T.fillet;
    for (const f of [0.01, 0.5, 0.99]) expect(at(s0 + f * side)[0]).toBeCloseTo(T.r, 9);
    // its foot meets the areola where it was, and past it her points stay where they are
    expect(nippleTube(reach)[0]).toBeCloseTo(reach, 9); expect(nippleTube(reach * 0.999)[1] - A.h).toBeLessThan(0.00002);
    expect(nippleTube(0.01)[0]).toBe(0.01);
  });

  // a ball with her sculpt's cone on it, in a mesh's own units: a hundred to the metre
  const U = 100, c = NIPPLES.at[0].map((x) => x * U) as unknown as [number, number, number], R = 0.08 * U;
  const B = ball([c[0], c[1], c[2] - R], R, 96, 192), cone = (d: number) => 0.0053 * U * Math.max(0, 1 - d / (0.018 * U));
  const pos = Float32Array.from(B.pos);
  for (let v = 0; v < pos.length / 3; v++) { const d = Math.hypot(pos[v * 3] - c[0], pos[v * 3 + 1] - c[1]); if (pos[v * 3 + 2] > c[2] - 0.02 * U) for (let k = 0; k < 3; k++) pos[v * 3 + k] += cone(d) * B.normal[v * 3 + k]; }
  const nrm = Float32Array.from(B.normal);
  // her shapes sliding her skin round the nipple: 3 mm down her breast, all of it at the nipple, none by 2.5 cm
  const slide = (v: number, out: number[]) => { const d = Math.hypot(B.pos[v * 3] - c[0], B.pos[v * 3 + 1] - c[1]); out[0] = 0; out[1] = -0.003 * U * Math.max(0, 1 - d / (0.025 * U)); out[2] = 0; };
  const shaped = (P: Float32Array, morph: (v: number, o: number[], n: boolean) => void) => { const o = [0, 0, 0], S = Float64Array.from(P); for (let v = 0; v < P.length / 3; v++) { morph(v, o, false); for (let k = 0; k < 3; k++) S[v * 3 + k] += o[k]; } return S; };
  const zones = nippleZones(pos, nrm, B.index, [c], U);

  it('writes nothing at 100%', () => {
    const P = Float32Array.from(pos), N = Float32Array.from(nrm);
    new NipplePiece(zones, U).apply(P, N, (_, o) => { o[0] = 0; o[1] = 0; o[2] = 0; }, 100, '');
    expect(P).toEqual(pos);
  });

  it('presses her cone flush at 0%, where her shapes have slid it', () => {
    const P = Float32Array.from(pos), N = Float32Array.from(nrm), morph = (v: number, o: number[]) => slide(v, o);
    new NipplePiece(zones, U).apply(P, N, morph, 0, 'slid');
    const S = shaped(P, morph);
    for (let v = 0; v < S.length / 3; v++) {
      const d = Math.hypot(S[v * 3] - c[0], S[v * 3 + 1] - c[1]);
      if (S[v * 3 + 2] < c[2] - 0.01 * U || d > 0.014 * U) continue;
      expect(Math.abs(Math.hypot(S[v * 3] - c[0], S[v * 3 + 1] - c[1], S[v * 3 + 2] - (c[2] - R)) - R) / U).toBeLessThan(0.0004);
    }
  });

  it('stands the rounded nipple at 200% round its rest middle, carried as her skin is: not leaning where she slides', () => {
    const P = Float32Array.from(pos), N = Float32Array.from(nrm), morph = (v: number, o: number[]) => slide(v, o);
    new NipplePiece(zones, U).apply(P, N, morph, 200, 'slid');
    const S = shaped(P, morph);
    // its top: as tall as it is laid, and its middle where her skin's rest middle is carried by the ring (her slide barely
    // moves the ring: under 0.9 mm at 18 mm, none past 25) -- not 3 mm down her breast with her slide
    const H = (NIPPLES.nipple.h + NIPPLES.areola.h) * U;
    let sx = 0, sy = 0, k = 0, top = 0;
    for (let v = 0; v < S.length / 3; v++) {
      if (S[v * 3 + 2] < c[2] - 0.02 * U) continue;
      const h = Math.hypot(S[v * 3] - c[0], S[v * 3 + 1] - c[1], S[v * 3 + 2] - (c[2] - R)) - R;
      top = Math.max(top, h);
      if (h > 0.7 * H) { sx += S[v * 3]; sy += S[v * 3 + 1]; k++; }
    }
    expect(top).toBeGreaterThan(0.93 * H);
    expect(k).toBeGreaterThan(5);
    expect(Math.abs(sx / k - c[0]) / U).toBeLessThan(0.0003);
    expect(Math.abs(sy / k - c[1]) / U).toBeLessThan(0.0008);
  });
});
