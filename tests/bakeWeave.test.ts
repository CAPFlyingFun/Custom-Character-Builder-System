/**
 * A FABRIC'S WEAVE READ AS AN AVERAGE OVER EACH PIXEL of a game picture (storyBake.ts `averagedWeave`, `BAKE_WEAVE`): a
 * knit's ribs read once a pixel came out of the game skins' pictures in wavy stripes (moiré).
 */
import { describe, expect, it } from 'vitest';
import { averagedWeave, BAKE_WEAVE } from '../src/sarahlab/storyBake';

describe('a fabric\'s weave averaged over a game picture\'s pixel', () => {
  const frag = 'uniform sampler2D fabricMap0;\nuniform sampler2D fabricMap1;\nvoid main() {\n  vec3 fc = texture2D(fabricMap0, fq.zy).rgb * fw.x + texture2D(fabricMap1, fq.xz).rgb;\n  vec4 s = texture2D( map, vMapUv );\n}\n';
  it('reads every weave through the average, and nothing else', () => {
    const out = averagedWeave(frag);
    expect(out).toContain('fabricBakeWeave(fabricMap0, fq.zy)');
    expect(out).toContain('fabricBakeWeave(fabricMap1, fq.xz)');
    expect(out).not.toContain('texture2D(fabricMap');
    expect(out).toContain('texture2D( map, vMapUv )');
    // its helper before main, taps × taps reads, each a little coarser
    expect(out.indexOf('vec4 fabricBakeWeave(')).toBeLessThan(out.indexOf('void main() {'));
    expect(out.match(/texture2D\(m, /g)?.length).toBe(BAKE_WEAVE.taps * BAKE_WEAVE.taps);
    expect(out).toContain(`, ${BAKE_WEAVE.bias.toFixed(2)})`);
  });
  it('leaves a shader with no weave as it was', () => {
    const plain = 'void main() {\n  vec4 s = texture2D( map, vMapUv );\n}\n';
    expect(averagedWeave(plain)).toBe(plain);
  });
  it('spreads its reads evenly across the pixel', () => {
    const out = averagedWeave(frag), at = [...out.matchAll(/dx \* (-?[\d.]+) \+ dy \* (-?[\d.]+)/g)].map((m) => [+m[1], +m[2]]);
    expect(at.length).toBe(BAKE_WEAVE.taps ** 2);
    const mean = at.reduce((a, b) => [a[0] + b[0], a[1] + b[1]], [0, 0]);
    expect(Math.abs(mean[0])).toBeLessThan(1e-6); expect(Math.abs(mean[1])).toBeLessThan(1e-6);
    for (const [x, y] of at) { expect(Math.abs(x)).toBeLessThan(0.5); expect(Math.abs(y)).toBeLessThan(0.5); }
  });
});
