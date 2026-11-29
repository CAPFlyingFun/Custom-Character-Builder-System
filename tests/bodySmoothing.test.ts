/**
 * BODY DETAIL THROUGH CLOTHES (bodySmoothing.ts): the trunk's smooth copy takes away what is smaller than its window -- a
 * six-pack's ripples -- and keeps the trunk's own round form; nothing outside the trunk moves, nor a nipple's or the
 * navel's own area; and what is laid is the copy's move times what is worn there.
 */
import { describe, expect, it } from 'vitest';
import { BODY_REGIONS, type BodyMap } from '../src/sarahlab/bodyRegions';
import { bodySmoothing, scaledField } from '../src/sarahlab/bodySmoothing';

const REGION = (id: string) => BODY_REGIONS.findIndex((r) => r.id === id) + 1;

/** A trunk as a cylinder (radius 15 cm, 50 cm tall, +z its front), ripples on its front, its top 5 cm a neck. */
function trunk(ripple: number) {
  const R = 0.15, H = 0.5, step = 0.0075, around = Math.round((2 * Math.PI * R) / step), rows = Math.round(H / step) + 1;
  const n = around * rows, P = new Float32Array(n * 3), N = new Float32Array(n * 3), region = new Uint8Array(n);
  const lambda = 0.06;
  for (let j = 0; j < rows; j++) for (let i = 0; i < around; i++) {
    const v = j * around + i, a = (i / around) * 2 * Math.PI, y = j * step;
    const front = Math.max(0, Math.cos(a)) ** 2;
    const r = R + ripple * front * Math.cos((2 * Math.PI * y) / lambda) * Math.cos((2 * Math.PI * R * a) / lambda);
    P[v * 3] = r * Math.sin(a); P[v * 3 + 1] = y; P[v * 3 + 2] = r * Math.cos(a);
    N[v * 3] = Math.sin(a); N[v * 3 + 1] = 0; N[v * 3 + 2] = Math.cos(a);
    region[v] = y > H - 0.05 ? REGION('neck') : REGION('belly');
  }
  return { P, N, n, around, rows, map: { region, trunkLength: H } as unknown as BodyMap };
}
/** How far each point is from the trunk's axis, after the field is laid. */
const radius = (P: Float32Array, f: { index: Uint32Array; pos: Float32Array }, v: number) => {
  let x = P[v * 3], z = P[v * 3 + 2];
  const k = f.index.indexOf(v);
  if (k >= 0) { x += f.pos[k * 3]; z += f.pos[k * 3 + 2]; }
  return Math.hypot(x, z);
};

describe('BODY DETAIL: the trunk made smooth under what is worn', () => {
  it('takes a six-pack\'s ripples away and keeps the trunk\'s round form', () => {
    const t = trunk(0.004), s = bodySmoothing({ map: t.map, rest: t.P, normal: t.N, trunkLength: 0.5, nipples: [], navel: -1, chest: true });
    // the ripples on its front, half-way up: their spread before, and after
    let before = 0, after = 0;
    const j = Math.round(t.rows * 0.45);
    for (let i = -6; i <= 6; i++) for (let dj = -4; dj <= 4; dj++) {
      const v = (j + dj) * t.around + ((i + t.around) % t.around);
      before = Math.max(before, Math.abs(Math.hypot(t.P[v * 3], t.P[v * 3 + 2]) - 0.15));
      after = Math.max(after, Math.abs(radius(t.P, s, v) - 0.15));
    }
    expect(before).toBeGreaterThan(0.0035);
    expect(after).toBeLessThan(before * 0.3);
    // a plain cylinder is kept: none of it moved a millimetre
    const plain = trunk(0), q = bodySmoothing({ map: plain.map, rest: plain.P, normal: plain.N, trunkLength: 0.5, nipples: [], navel: -1, chest: true });
    expect(q.most).toBeLessThan(0.001);
  });

  it('moves nothing outside the trunk, nor a nipple\'s or the navel\'s own area, and eases in from the trunk\'s edge', () => {
    const t = trunk(0.004);
    const nip = Math.round(t.rows * 0.45) * t.around, navel = Math.round(t.rows * 0.25) * t.around;
    const s = bodySmoothing({ map: t.map, rest: t.P, normal: t.N, trunkLength: 0.5, nipples: [nip, -1], navel, chest: true });
    const moved = new Set(s.index);
    for (let v = 0; v < t.n; v++) if (t.map.region[v] !== REGION('belly')) expect(moved.has(v)).toBe(false);
    expect(s.mask[nip]).toBe(0);
    expect(s.mask[navel]).toBe(0);
    // a point a row under the neck takes little of it; one well inside, all of it
    const row = (j: number) => j * t.around + 5;
    expect(s.mask[row(Math.floor(0.45 / 0.0075))]).toBeLessThan(0.2);
    expect(s.mask[row(Math.round(t.rows * 0.7))]).toBe(1);
  });

  it('leaves the chest as it is where it is asked to (her bust)', () => {
    const t = trunk(0.004);
    for (let v = 0; v < t.n; v++) if (t.P[v * 3 + 1] > 0.3 && t.map.region[v] === REGION('belly')) t.map.region[v] = REGION('chest');
    const s = bodySmoothing({ map: t.map, rest: t.P, normal: t.N, trunkLength: 0.5, nipples: [], navel: -1, chest: false });
    for (const v of s.index) expect(t.map.region[v]).toBe(REGION('belly'));
  });

  it('lays the move times what is worn there, and nothing where nothing is', () => {
    const t = trunk(0.004), s = bodySmoothing({ map: t.map, rest: t.P, normal: t.N, trunkLength: 0.5, nipples: [], navel: -1, chest: true });
    expect(scaledField(s, new Float32Array(t.n)).index.length).toBe(0);
    const half = scaledField(s, new Float32Array(t.n).fill(0.5));
    expect(half.index.length).toBe(s.index.length);
    for (let k = 0; k < 30; k++) expect(half.pos[k * 3 + 2]).toBeCloseTo(s.pos[k * 3 + 2] * 0.5, 7);
  });
});
