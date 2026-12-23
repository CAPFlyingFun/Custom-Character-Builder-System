/**
 * WHAT SHE WEARS, ON A GAME SKIN (Phase C; Joshua, 2026-11-29: "start the clothes… as well"). The game skins have pictures of
 * her bare skin baked into their own layout (bake.ts); what is painted on her -- her painted clothes, her face's layer, her
 * freckles, a picture of his own over her skin -- is drawn by her skin's program in the room (fabricMaterial.ts, faceRig.ts,
 * ...), from her own points' numbers. Nothing of that is written again for the game skin: the room DRAWS HER SKIN, her own
 * program and all, laid out in the game skin's picture (storyBake.ts `bakeUV`, by `uvName`), each of her points where the
 * generator found it on the game skin (`<name>-her-uv.bin`: scripts/gameSkin/make.mts), and the game skin's picture takes
 * that over its own where it is drawn. The same picture is what a game is handed (the dressed .glb: NOT DONE).
 *
 * A triangle of hers whose corners lie in two pieces of the game skin's picture is not drawn (laid out, it would run across
 * the picture between them): the band it leaves along a piece's edge is filled from the piece round it (the bake's dilation).
 * Pure but for the GLSL laid on the game skin's material.
 */
import * as THREE from 'three';

/** Her points in the game skin's picture: each point's place (u, v; NaN where none) and the piece of the picture it is in. */
export interface HerUv {
  readonly uv: Float32Array;
  readonly piece: Uint16Array;
  /** each of her triangles (by its first index / 3) across a CUT INSIDE ONE PIECE (`markCuts`): drawn as copies, not whole */
  readonly cut?: Uint8Array;
}

/**
 * HER TRIANGLES ACROSS A CUT INSIDE ONE PIECE (2026-12-23). Our own skin's picture is laid out a piece a part, each piece cut
 * to lie flat (src/sarahlab/ownSkin/uvLayout.ts: a sleeve down its inner side, her trunk down her back), and a triangle of
 * hers across such a cut has its corners in one piece but on its two edges: drawn whole it was a sliver right across the
 * piece (MEASURED in the room, her painted leggings and crop tee on our skin: the tee's grey and the leggings' black split
 * diagonally across her trunk). Such a triangle is told by its stretch: its longest edge in the picture against its longest
 * edge on her, over `CUT_STRETCH` times the middle of her triangles' in that piece. It is drawn as copies, one about each
 * corner (`seamPasses`). The game skins laid out by xatlas have no cut inside a piece: none of theirs is.
 */
export const CUT_STRETCH = 4;
export function markCuts(index: ArrayLike<number>, h: HerUv, rest: ArrayLike<number>): HerUv {
  const T = Math.floor(index.length / 3), ratio = new Float32Array(T).fill(NaN), byPiece = new Map<number, number[]>();
  const d3 = (a: number, b: number) => Math.hypot(rest[a * 3] - rest[b * 3], rest[a * 3 + 1] - rest[b * 3 + 1], rest[a * 3 + 2] - rest[b * 3 + 2]);
  const d2 = (a: number, b: number) => Math.hypot(h.uv[a * 2] - h.uv[b * 2], h.uv[a * 2 + 1] - h.uv[b * 2 + 1]);
  for (let t = 0; t < T; t++) {
    const a = index[t * 3], b = index[t * 3 + 1], c = index[t * 3 + 2], p = h.piece[a];
    if (p === 65535 || h.piece[b] !== p || h.piece[c] !== p) continue;
    const e3 = Math.max(d3(a, b), d3(b, c), d3(c, a));
    if (!(e3 > 0)) continue;
    ratio[t] = Math.max(d2(a, b), d2(b, c), d2(c, a)) / e3;
    (byPiece.get(p) ?? byPiece.set(p, []).get(p)!).push(ratio[t]);
  }
  const mid = new Map<number, number>();
  for (const [p, r] of byPiece) { r.sort((x, y) => x - y); mid.set(p, r[Math.floor(r.length / 2)]); }
  const cut = new Uint8Array(T);
  for (let t = 0; t < T; t++) if (Number.isFinite(ratio[t]) && ratio[t] > CUT_STRETCH * mid.get(h.piece[index[t * 3]])!) cut[t] = 1;
  return { ...h, cut };
}

/** The generator's file: three Uint16 a point of hers -- u and v over 65535 (65535: none), and its piece. */
export function decodeHerUv(buf: ArrayBuffer, points: number): HerUv {
  if (buf.byteLength !== points * 6) throw new Error(`her points in the game skin's picture: ${buf.byteLength} bytes for ${points} points`);
  const a = new Uint16Array(buf), uv = new Float32Array(points * 2), piece = new Uint16Array(points);
  for (let v = 0; v < points; v++) {
    const u = a[v * 3], w = a[v * 3 + 1];
    if (u === 65535 || w === 65535) { uv[v * 2] = NaN; uv[v * 2 + 1] = NaN; piece[v] = 65535; continue; }
    uv[v * 2] = u / 65535; uv[v * 2 + 1] = w / 65535; piece[v] = a[v * 3 + 2];
  }
  return { uv, piece };
}

/** Her triangles (`index`) whose three corners lie in one piece of the game skin's picture, not across a cut in it: the ones drawn in its layout. */
export function dressTriangles(index: ArrayLike<number>, h: HerUv): Uint32Array {
  const out: number[] = [];
  for (let t = 0; t + 2 < index.length; t += 3) {
    const a = index[t], b = index[t + 1], c = index[t + 2], p = h.piece[a];
    if (p === 65535 || h.piece[b] !== p || h.piece[c] !== p || h.cut?.[t / 3]) continue;
    out.push(a, b, c);
  }
  return Uint32Array.from(out);
}

/** The uniforms the game skin is dressed by: her look laid out in its picture (`map`, sRGB) and what her paint covers there (`cover`: r her paint, g her roughness, a drawn). */
export interface GameDressUniforms {
  gameDressOn: { value: number };
  gameDressMap: { value: THREE.Texture | null };
  gameDressCover: { value: THREE.Texture | null };
}
export function gameDressUniforms(): GameDressUniforms {
  return { gameDressOn: { value: 0 }, gameDressMap: { value: null }, gameDressCover: { value: null } };
}

/**
 * Lay the dressing on the game skin's material: its colour her look where it was drawn (its own picture elsewhere), and
 * where her paint covers her, its roughness the paint's and its normal map's relief laid flat -- as her skin's program does
 * under paint (fabricMaterial.ts `fabricMatte`). Off (`gameDressOn` 0), its program draws as it did.
 */
export function patchGameDress(material: THREE.Material, u: GameDressUniforms): void {
  const before = material.onBeforeCompile, key = material.customProgramCacheKey?.bind(material);
  material.onBeforeCompile = (shader, renderer) => {
    before?.call(material, shader, renderer);
    Object.assign(shader.uniforms, u);
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform float gameDressOn;\nuniform sampler2D gameDressMap;\nuniform sampler2D gameDressCover;')
      .replace('#include <map_fragment>', `#include <map_fragment>
#ifdef USE_MAP
  vec4 gameDressC = gameDressOn > 0.5 ? texture2D(gameDressCover, vMapUv) : vec4(0.0);
  if (gameDressOn > 0.5) { vec4 gd = texture2D(gameDressMap, vMapUv); diffuseColor.rgb = mix(diffuseColor.rgb, gd.rgb, gd.a); }
#else
  vec4 gameDressC = vec4(0.0);
#endif`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n  roughnessFactor = mix(roughnessFactor, gameDressC.g, gameDressC.r * gameDressC.a);')
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n  normal = normalize(mix(normal, nonPerturbedNormal, gameDressC.r * gameDressC.a));');
  };
  material.customProgramCacheKey = () => `${key ? key() : ''}|gameDress`;
  material.needsUpdate = true;
}

/** A baked picture (RGBA bytes, row 0 at v = 0) as a texture the game skin reads by its own UVs. */
export function dressTexture(rgba: Uint8Array, size: number, srgb: boolean): THREE.DataTexture {
  const t = new THREE.DataTexture(rgba, size, size, THREE.RGBAFormat, THREE.UnsignedByteType);
  t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  t.flipY = false; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true;
  t.needsUpdate = true;
  return t;
}
