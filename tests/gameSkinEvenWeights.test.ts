import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { armpitShares, evenPosed, evenWeights, placeGraph, posedZone, raisedShare, weightDistance, weightJumps, GAME_BLUR_ATTRIBUTE, GAME_POSED_EVEN, gameBlurUniforms, patchGameBlur } from '../src/sarahlab/gameSkin/evenWeights';

/** A flat grid of `n` x `n` places a centimetre apart (metres), its triangles, one drawn point a place. */
function grid(n: number) {
  const rest = new Float32Array(n * n * 3), index: number[] = [];
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const p = y * n + x; rest[p * 3] = x * 0.01; rest[p * 3 + 1] = y * 0.01; }
  for (let y = 0; y + 1 < n; y++) for (let x = 0; x + 1 < n; x++) { const a = y * n + x, b = a + 1, c = a + n, d = c + 1; index.push(a, b, d, a, d, c); }
  const placeOf = Array.from({ length: n * n }, (_, i) => i);
  return { rest, index, placeOf, g: placeGraph(index, placeOf, n * n) };
}

/** Bone 1 left of `split` (a column), bone 2 right of it: a jump down the grid. */
function halves(n: number, split: number) {
  const J = new Uint16Array(n * n * 4), W = new Float32Array(n * n * 4);
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const p = y * n + x; J[p * 4] = x < split ? 1 : 2; W[p * 4] = 1; }
  return { J, W };
}

describe("a game skin's weights evened round her armpits", () => {
  it('knows its places\' neighbours from its triangles', () => {
    const { g } = grid(3);
    const of = (p: number) => Array.from(g.nb.subarray(g.start[p], g.start[p + 1])).sort((a, b) => a - b);
    expect(of(4)).toEqual([0, 1, 3, 5, 7, 8]);
    expect(of(0)).toEqual([1, 3, 4]);
  });

  it('measures how far two places\' weights are apart', () => {
    const J = new Uint16Array([1, 0, 0, 0, 1, 2, 0, 0, 3, 0, 0, 0]), W = new Float32Array([1, 0, 0, 0, 0.5, 0.5, 0, 0, 1, 0, 0, 0]);
    expect(weightDistance(J, W, 0, 0)).toBeCloseTo(0);
    expect(weightDistance(J, W, 0, 1)).toBeCloseTo(1);
    expect(weightDistance(J, W, 0, 2)).toBeCloseTo(2);
  });

  it('evens a jump of weights over the places that take part, four bones each summing to one', () => {
    const n = 9, { g } = grid(n), { J, W } = halves(n, 4);
    const share = new Float32Array(n * n);
    for (let y = 0; y < n; y++) for (let x = 2; x <= 5; x++) share[y * n + x] = 1;
    const before = Math.max(...weightJumps(J, W, g, share));
    expect(before).toBeCloseTo(2);
    const done = evenWeights(J, W, g, share, 40, 0.5);
    expect(done.bones).toBe(2);
    const after = Math.max(...weightJumps(J, W, g, share));
    expect(after).toBeLessThan(0.8);
    for (let p = 0; p < n * n; p++) { const s = W[p * 4] + W[p * 4 + 1] + W[p * 4 + 2] + W[p * 4 + 3]; expect(s).toBeCloseTo(1, 5); }
    // the places that do not take part are as they were
    expect(J[0]).toBe(1); expect(W[0]).toBe(1);
    expect(J[(n - 1) * 4]).toBe(2); expect(W[(n - 1) * 4]).toBe(1);
  });

  it('takes part only near an armpit and where the weights jump', () => {
    const n = 21, { rest, g } = grid(n), { J, W } = halves(n, 10);
    const apex = [0.1, 0.1, 0];
    const share = armpitShares(rest, [apex], J, W, g, { near: 0.03, far: 0.06, grow: 0 });
    const at = (x: number, y: number) => share[y * n + x];
    expect(at(10, 10)).toBeGreaterThan(0.9); // by the jump, at the apex
    expect(at(9, 10)).toBeGreaterThan(0.9);
    expect(at(5, 10)).toBe(0); // no jump there
    expect(at(10, 0)).toBe(0); // the jump, but too far from the apex
    const grown = armpitShares(rest, [apex], J, W, g, { near: 0.03, far: 0.06, grow: 2 });
    expect(grown[10 * n + 7]).toBeGreaterThan(0);
    expect(grown[10 * n + 7]).toBeLessThan(grown[10 * n + 9]);
  });

  it('evens a spike of the skin as posed and holds what is round it', () => {
    const n = 15, { rest, g } = grid(n);
    const z = posedZone(rest, [[0.07, 0.07, 0]], g, { near: 0.03, far: 0.05 });
    expect(z.share[z.local[7 * n + 7]]).toBe(1);
    expect(z.local[0]).toBe(-1);
    const P = new Float64Array(z.places.length * 3);
    z.places.forEach((p, k) => { P[k * 3] = rest[p * 3]; P[k * 3 + 1] = rest[p * 3 + 1]; P[k * 3 + 2] = p === 7 * n + 7 ? 0.02 : 0; });
    const held = Array.from(z.places).map((p, k) => [p, k] as const).filter(([, k]) => z.share[k] === 0);
    const was = held.map(([, k]) => P[k * 3 + 2]);
    evenPosed(z, g, P);
    expect(P[z.local[7 * n + 7] * 3 + 2]).toBeLessThan(0.006);
    held.forEach(([, k], i) => expect(P[k * 3 + 2]).toBe(was[i]));
    // its own share kept off: as it was
    const Q = new Float64Array(P.length); Q[z.local[7 * n + 7] * 3 + 2] = 0.02;
    evenPosed(z, g, Q, {}, new Float32Array(z.places.length));
    expect(Q[z.local[7 * n + 7] * 3 + 2]).toBe(0.02);
  });

  it('is laid only as far as an arm is raised from hanging', () => {
    const [a, b] = GAME_POSED_EVEN.raised;
    expect(raisedShare(18)).toBe(0); // standing, her arms hang 18 degrees out (MEASURED in the room)
    expect(raisedShare(a)).toBe(0);
    expect(raisedShare(b)).toBe(1);
    expect(raisedShare(90)).toBe(1); // her T-pose
    expect(raisedShare((a + b) / 2)).toBeCloseTo(0.5);
  });

  it('lays its relief flat and softens its colour where a drawn point is evened, what she wears too', () => {
    const mat = new THREE.MeshStandardMaterial();
    // (the dressing's lines as gameSkin/dress.ts lays them, to be read softened too)
    mat.onBeforeCompile = (shader) => { shader.fragmentShader = shader.fragmentShader.replace('#include <map_fragment>', '#include <map_fragment>\n  vec4 gd = texture2D(gameDressMap, vMapUv);'); };
    patchGameBlur(mat, gameBlurUniforms());
    const shader = { vertexShader: '#include <common>\nvoid main() {\n}', fragmentShader: '#include <common>\nvoid main() {\n#include <map_fragment>\n#include <normal_fragment_maps>\n}', uniforms: {} as Record<string, unknown> };
    mat.onBeforeCompile(shader as never, null as never);
    expect(shader.vertexShader).toContain(`attribute float ${GAME_BLUR_ATTRIBUTE};`);
    expect(shader.vertexShader).toContain(`vGameBlur = ${GAME_BLUR_ATTRIBUTE};`);
    expect(shader.fragmentShader).toContain('textureLod(map, vMapUv, gameBlurLod)');
    expect(shader.fragmentShader).toContain('textureLod(gameDressMap, vMapUv, gameBlurLod)');
    expect(shader.fragmentShader).toContain('normal = normalize(mix(normal, nonPerturbedNormal, vGameBlur));');
    expect(shader.fragmentShader).not.toContain('#include <map_fragment>');
    expect(shader.uniforms.gameBlurLod).toBeDefined();
    expect(mat.customProgramCacheKey()).toContain('gameBlur');
  });
});
