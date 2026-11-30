/**
 * A SHAPE FIELD'S MOVE ALONG THE SKIN EVENED (`fieldEven.ts`; his drawn bottoms in her birth poses, a fault found
 * 2026-11-30): its part out of the skin is kept as it was, its part along the skin is evened and stays along it.
 */
import { describe, expect, it } from 'vitest';
import { evenAlongSkin } from '../src/sarahlab/fieldEven';

/** A flat sheet in the x-y plane, facing +z: (N+1) x (N+1) points a centimetre apart, two triangles a square. */
function sheet(N: number) {
  const base: number[] = [], normals: number[] = [], tris: number[] = [];
  for (let j = 0; j <= N; j++) for (let i = 0; i <= N; i++) { base.push(i * 0.01, j * 0.01, 0); normals.push(0, 0, 1); }
  const at = (i: number, j: number) => j * (N + 1) + i;
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) tris.push(at(i, j), at(i + 1, j), at(i + 1, j + 1), at(i, j), at(i + 1, j + 1), at(i, j + 1));
  return { base: Float32Array.from(base), normals: Float32Array.from(normals), tris: Uint32Array.from(tris), at };
}

describe('a shape field\'s move along the skin evened', () => {
  const N = 20, s = sheet(N);
  // the field: every point but the border's, moved out of the sheet by a bump and along it by a zigzag a point
  const index: number[] = [];
  for (let j = 1; j < N; j++) for (let i = 1; i < N; i++) index.push(s.at(i, j));
  const pos = new Float32Array(index.length * 3), nrm = new Float32Array(index.length * 3);
  index.forEach((v, k) => { const i = v % (N + 1), j = Math.floor(v / (N + 1)); pos[k * 3] = ((i + j) % 2 ? 1 : -1) * 0.003; pos[k * 3 + 1] = 0.001; pos[k * 3 + 2] = 0.002 * Math.sin((i / N) * Math.PI) * Math.sin((j / N) * Math.PI); });
  const field = { index: Uint32Array.from(index), pos, nrm };

  it('none: the field as it is', () => {
    expect(evenAlongSkin(field, s.base, s.normals, s.tris, 0)).toBe(field);
  });
  it('keeps its move out of the skin exactly, and its move along the skin stays along it', () => {
    const e = evenAlongSkin(field, s.base, s.normals, s.tris, 8);
    for (let k = 0; k < index.length; k++) expect(e.pos[k * 3 + 2]).toBeCloseTo(pos[k * 3 + 2], 6);
    expect(e.nrm).toBe(nrm);
  });
  it('evens the zigzag along the skin: each point\'s move off its neighbours\' mean is a small part of what it was', () => {
    const rough = (p: Float32Array) => {
      let worst = 0;
      for (let k = 0; k < index.length; k++) {
        const v = index[k], i = v % (N + 1), j = Math.floor(v / (N + 1));
        if (i < 3 || j < 3 || i > N - 3 || j > N - 3) continue;
        const nb = [s.at(i - 1, j), s.at(i + 1, j), s.at(i, j - 1), s.at(i, j + 1)].map((u) => index.indexOf(u));
        const m = nb.reduce((a, q) => a + p[q * 3], 0) / nb.length;
        worst = Math.max(worst, Math.abs(p[k * 3] - m));
      }
      return worst;
    };
    const e = evenAlongSkin(field, s.base, s.normals, s.tris, 8);
    expect(rough(pos)).toBeCloseTo(0.006, 6);
    expect(rough(e.pos)).toBeLessThan(0.0002);
    // (its steady part along the skin kept, away from the field's edge)
    expect(e.pos[index.indexOf(s.at(N / 2, N / 2)) * 3 + 1]).toBeGreaterThan(0.0008);
  });
  it('a seam\'s copies of a point (one place, two vertices) move as one', () => {
    // a second copy of the middle point, its own vertex, in the field with a move of its own
    const base = Float32Array.from([...s.base, ...s.base.slice(s.at(N / 2, N / 2) * 3, s.at(N / 2, N / 2) * 3 + 3)]);
    const normals = Float32Array.from([...s.normals, 0, 0, 1]), copy = (N + 1) * (N + 1);
    const f2 = { index: Uint32Array.from([...index, copy]), pos: Float32Array.from([...pos, -0.004, 0, 0]), nrm: new Float32Array((index.length + 1) * 3) };
    const e = evenAlongSkin(f2, base, normals, s.tris, 4), a = index.indexOf(s.at(N / 2, N / 2)), b = index.length;
    for (let c = 0; c < 3; c++) expect(e.pos[b * 3 + c]).toBeCloseTo(e.pos[a * 3 + c], 9);
  });
});
