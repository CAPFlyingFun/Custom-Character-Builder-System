import { describe, expect, it } from 'vitest';
import { FINISH, finishGlsl, finishNumbers, flakeCell, glossOf, roughnessOf } from '../src/sarahlab/fabricFinish';

describe('fabric finish', () => {
  it('gloss and roughness round-trip', () => {
    for (const g of [0, 0.2, 0.5, 0.9, 1]) expect(glossOf(roughnessOf(g))).toBeCloseTo(g, 10);
    expect(roughnessOf(0)).toBe(FINISH.roughnessMatte);
    expect(roughnessOf(1)).toBe(FINISH.roughnessGloss);
    expect(glossOf(5)).toBe(0);
    expect(glossOf(-1)).toBe(1);
  });
  it('an absent finish is the family\'s own roughness, exactly', () => {
    expect(finishNumbers(undefined, 0.72)).toEqual({ roughness: 0.72, metalness: 0, shimmer: 0 });
    expect(finishNumbers({}, 0.72).roughness).toBe(0.72);
    expect(finishNumbers({ gloss: glossOf(0.72) }, 0.5).roughness).toBeCloseTo(0.72, 10);
  });
  it('metal and shimmer clamp', () => {
    const n = finishNumbers({ metal: 5, shimmer: -2 }, 0.72);
    expect(n.metalness).toBe(FINISH.metalnessMax);
    expect(n.shimmer).toBe(0);
    expect(finishNumbers({ shimmer: 9 }, 0.7).shimmer).toBe(1);
    expect(finishNumbers({ metal: NaN }, 0.7).metalness).toBe(0);
    expect(finishNumbers({ metal: 1 }, 0.9).roughness).toBeLessThan(0.9);
  });
  it('the GLSL defines both functions and calls only ES 3.00 built-ins', () => {
    const g = finishGlsl(); const code = g.replace(/\/\/.*$/gm, "");
    expect(g).toMatch(/vec4 fabricFinishFlake\(vec3 place, float cell, float amount\)/);
    expect(g).toMatch(/vec3 fabricFinishStudio\(vec3 reflectView, float roughness, mat4 viewMatrix\)/);
    const known = new Set(['vec2', 'vec3', 'vec4', 'ivec3', 'uint', 'float', 'mat4', 'if', 'return', 'floor', 'fract', 'length', 'smoothstep', 'mix', 'clamp', 'max', 'min', 'normalize', 'dot', 'fwidth', 'abs']);
    const own = new Set(['fabricFinishHash', 'fabricFinishFlake', 'fabricFinishStudio']);
    for (const m of code.matchAll(/\b([A-Za-z_]\w*)\s*\(/g)) expect(known.has(m[1]) || own.has(m[1]), m[1]).toBe(true);
  });
  it('the flake hash gives about the target fraction and is stable', () => {
    let n = 0, total = 0;
    for (let x = -20; x < 20; x++) for (let y = -20; y < 20; y++) for (let z = -20; z < 20; z++) { total++; if (flakeCell(x, y, z, 1).flake) n++; }
    expect(n / total).toBeGreaterThan(FINISH.flakeFraction - 0.02);
    expect(n / total).toBeLessThan(FINISH.flakeFraction + 0.02);
    expect(flakeCell(3, -4, 5, 1)).toEqual(flakeCell(3, -4, 5, 1));
    let half = 0;
    for (let x = 0; x < 30; x++) for (let y = 0; y < 30; y++) for (let z = 0; z < 30; z++) if (flakeCell(x, y, z, 0.5).flake) half++;
    expect(half / 27000).toBeCloseTo(FINISH.flakeFraction / 2, 1);
    expect(flakeCell(1, 2, 3, 0).flake).toBe(false);
  });
});
