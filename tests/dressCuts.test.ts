import { describe, expect, it } from 'vitest';
import { dressTriangles, markCuts, type HerUv } from '../src/sarahlab/gameSkin/dress';
import { seamPasses } from '../src/sarahlab/gameSkin/seams';

/** Her skin a sleeve (24 round, 6 along), laid out in one piece of a picture unrolled and cut where its angle is 0. */
function sleeve() {
  const segs = 24, rings = 6, rest: number[] = [], uv: number[] = [], index: number[] = [];
  for (let i = 0; i <= rings; i++) for (let j = 0; j < segs; j++) { const a = (2 * Math.PI * j) / segs; rest.push(0.05 * Math.cos(a), 0.02 * i, 0.05 * Math.sin(a)); uv.push(0.1 + (0.6 * j) / segs, 0.1 + 0.03 * i); }
  const at = (i: number, j: number) => i * segs + (j % segs);
  for (let i = 0; i < rings; i++) for (let j = 0; j < segs; j++) index.push(at(i, j), at(i + 1, j), at(i, j + 1), at(i, j + 1), at(i + 1, j), at(i + 1, j + 1));
  const h: HerUv = { uv: Float32Array.from(uv), piece: new Uint16Array(rest.length / 3) };
  return { rest: Float32Array.from(rest), index: Uint32Array.from(index), h, segs, rings };
}

describe('her triangles across a cut inside one piece of the picture', () => {
  it('are told by their stretch, and only they: the column of triangles across the cut', () => {
    const S = sleeve(), h = markCuts(S.index, S.h, S.rest);
    const cut = [...h.cut!].reduce((a, x) => a + x, 0);
    expect(cut).toBe(2 * S.rings);
    // and are not drawn whole
    expect(dressTriangles(S.index, h).length / 3).toBe(S.index.length / 3 - 2 * S.rings);
  });

  it('are drawn as copies, one about each corner, each lying where its corner is, as small as it is on her', () => {
    const S = sleeve(), h = markCuts(S.index, S.h, S.rest), passes = seamPasses(S.index, h, S.rest);
    const copies = passes.reduce((a, p) => a + p.piece.length, 0);
    expect(copies).toBe(3 * 2 * S.rings);
    for (const p of passes) for (let k = 0; k < p.piece.length; k++) {
      const c = [p.triangles[k * 3], p.triangles[k * 3 + 1], p.triangles[k * 3 + 2]], u = c.map((v) => p.uv[v * 2]);
      // a copy spans no more of the picture than a triangle beside it (0.025 across), not the piece (0.6)
      expect(Math.max(...u) - Math.min(...u)).toBeLessThan(0.04);
    }
  });

  it('marks none in a piece without a cut', () => {
    const S = sleeve(), segs = S.segs;
    // the same sleeve with its column across the cut left out: nothing stretched
    const index = Uint32Array.from([...S.index].filter((_, i) => { const t = Math.floor(i / 3), j = Math.floor(t / 2) % segs; return j !== segs - 1; }));
    const h = markCuts(index, S.h, S.rest);
    expect([...h.cut!].every((x) => x === 0)).toBe(true);
  });
});
