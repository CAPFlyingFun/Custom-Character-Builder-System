/**
 * A PIECE'S FINISH AND ITS ACCENTS IN HER SKIN'S SHADER (`fabricMaterial.ts`; accents.ts, accentShapes.ts,
 * fabricFinish.ts). Her program is exactly as it was until a layer asks for either (the hashes in topDetails.test.ts
 * hold that); then it is compiled once with their code, and every later change is a uniform.
 */
import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { ACCENT_ROOM, fabricAccentsWorn, setFabricLayer, type FabricLayer } from '../src/sarahlab/fabricMaterial';
import { ACCENT_VEC4 } from '../src/sarahlab/accentShapes';

const STUB = {
  vertex: '#include <beginnormal_vertex>\n#include <begin_vertex>\n#include <morphtarget_vertex>\n#include <skinning_vertex>',
  fragment: '#include <roughnessmap_fragment>\n#include <metalnessmap_fragment>\n#include <normal_fragment_maps>\n#include <map_fragment>\n#include <lights_fragment_maps>',
};
function dressed(masked: boolean, layers: readonly (Partial<FabricLayer> | null)[]) {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(9), 3));
  const m = new THREE.MeshStandardMaterial(), mesh = new THREE.Mesh(g, m);
  layers.forEach((l, i) => setFabricLayer(mesh, m, i, l ? { texture: new THREE.Texture(), tile: 1, opacity: 1, roughness: 0.72, ...l } : null, { layers: masked ? 6 : 1, masked, rest: null }));
  const compile = () => {
    const s = { uniforms: {} as Record<string, THREE.IUniform>, vertexShader: STUB.vertex, fragmentShader: STUB.fragment };
    m.onBeforeCompile(s as unknown as THREE.WebGLProgramParametersWithUniforms, {} as THREE.WebGLRenderer);
    return { ...s, key: m.customProgramCacheKey() };
  };
  return { m, mesh, compile };
}
const accents = (count: number, knit = 2) => {
  const data = new Float32Array(count * ACCENT_VEC4 * 4);
  for (let k = 0; k < data.length; k++) data[k] = k + 1;
  return { data, count, knit };
};
const count = (text: string, part: string) => text.split(part).length - 1;

describe("a piece's finish", () => {
  it('a plain layer leaves her program as it was; a finish compiles its code in once, on a garment as on her skin', () => {
    const plain = dressed(false, [{}]).compile();
    expect(plain.key).not.toContain('-fin');
    expect(plain.fragmentShader).not.toContain('fabricFinish');
    const { m, compile } = dressed(false, [{ finish: { roughness: 0.2, metalness: 0.5, shimmer: 0.3 } }]);
    const s = compile();
    expect(s.key).toContain('-fin');
    expect(count(s.fragmentShader, 'vec4 fabricFinishFlake(')).toBe(1);
    expect(count(s.fragmentShader, 'vec3 fabricFinishStudio(')).toBe(1);
    expect(s.fragmentShader).toContain('metalnessFactor = mix(metalnessFactor, fabricMetal, fabricMatte);');
    expect(s.fragmentShader).toContain('radiance += fabricFinishStudio(');
    expect(s.fragmentShader).toContain('fabricFlake = fabricFinishFlake(vFabricPos, fabricFlakeCell, fabricShimmer);');
    // (its numbers are a uniform: roughness, metalness, shimmer, and that it has one)
    expect((s.uniforms.fabricFinish0.value as THREE.Vector4).toArray()).toEqual([0.2, 0.5, 0.3, 1]);
    void m;
  });
});

describe("a piece's accents", () => {
  it('are laid into one array, each layer at its own start, the program given room for them as they need it', () => {
    const { m, mesh, compile } = dressed(true, [{ accents: accents(2) }, null, { accents: accents(1, 0) }]);
    expect(fabricAccentsWorn(m)).toBe(true);
    const s = compile();
    expect(s.key).toContain(`-acc${ACCENT_ROOM[0]}`);
    expect(s.key).toContain('-fin');
    expect(s.fragmentShader).toContain(`uniform vec4 fabricAccents[${ACCENT_ROOM[0] * ACCENT_VEC4}];`);
    expect(count(s.fragmentShader, 'float fabricAccentDistance(')).toBe(1);
    expect((s.uniforms.fabricAccentRange0.value as THREE.Vector4).toArray()).toEqual([0, 2, 2, 0]);
    expect((s.uniforms.fabricAccentRange1.value as THREE.Vector4).toArray()).toEqual([0, 0, 0, 0]);
    expect((s.uniforms.fabricAccentRange2.value as THREE.Vector4).toArray()).toEqual([2, 1, 0, 0]);
    const all = s.uniforms.fabricAccents.value as Float32Array, size = ACCENT_VEC4 * 4;
    expect(Array.from(all.subarray(0, 2 * size))).toEqual(Array.from(accents(2).data));
    expect(Array.from(all.subarray(2 * size, 3 * size))).toEqual(Array.from(accents(1).data));
    // MORE THAN THE ROOM: the program's room grows (it compiles once more), never shrinks
    setFabricLayer(mesh, m, 1, { texture: new THREE.Texture(), tile: 1, opacity: 1, roughness: 0.72, accents: accents(5) }, { layers: 6, masked: true, rest: null });
    const t = compile();
    expect(t.key).toContain(`-acc${ACCENT_ROOM.find((r) => r >= 8)}`);
    expect((t.uniforms.fabricAccentRange2.value as THREE.Vector4).x).toBe(7);
    setFabricLayer(mesh, m, 1, null, { layers: 6, masked: true, rest: null });
    expect(compile().key).toContain(`-acc${ACCENT_ROOM.find((r) => r >= 8)}`);
    // taken off, none are worn (her slip is no longer laid for them)
    for (const i of [0, 2]) setFabricLayer(mesh, m, i, null, { layers: 6, masked: true, rest: null });
    expect(fabricAccentsWorn(m)).toBe(false);
  });
});
