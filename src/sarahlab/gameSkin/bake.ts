/**
 * HER LOOK BAKED ONTO THE GAME SKIN'S OWN PICTURE (its layout from xatlas: a few large pieces where hers is 317). For each
 * pixel of the game skin's picture: the point of the game skin it shows, the point of her full skin under it
 * (`SurfaceGrid`, facing-gated), and there her own pictures read -- her skin's colour, its roughness, its height -- and the
 * way her skin faces, her normal map's detail on it, written as the game skin's normal map. So her fine shape the game
 * skin has not the points for (her navel's rim, her nipples, her lips, a finger's crease) is drawn in its light.
 *
 * THE TWO NORMAL MAPS' FRAMES. Hers is read as three.js reads a glTF mesh with no tangents: the frame of her picture's own
 * gradients on each triangle (`normalmap_pars_fragment` `getTangentFrame`), its green turned round (GLTFLoader: "normalScale.y
 * *= -1" where tangents are derived). The game skin's is written for the TANGENTS IT CARRIES (`tangents`: glTF's own
 * convention, the bitangent cross(normal, tangent) * w), which three.js, Godot and Unity all read alike.
 * Pure: plain arrays in; the pictures are RGBA bytes.
 */
import type { SurfaceGrid } from './surfaceGrid';

/** A picture: RGBA bytes, row 0 at the top (glTF's v 0). */
export interface Picture { readonly width: number; readonly height: number; readonly data: Uint8Array | Uint8ClampedArray }

/** A picture read at (u, v), bilinear, wrapping; into `out` (0..1 a channel). */
export function sample(p: Picture, u: number, v: number, out: Float64Array): Float64Array {
  const x = u * p.width - 0.5, y = v * p.height - 0.5, x0 = Math.floor(x), y0 = Math.floor(y), fx = x - x0, fy = y - y0;
  const W = p.width, H = p.height, D = p.data;
  const at = (i: number, j: number, c: number) => D[((((j % H) + H) % H) * W + (((i % W) + W) % W)) * 4 + c];
  for (let c = 0; c < 4; c++) {
    out[c] = ((1 - fx) * (1 - fy) * at(x0, y0, c) + fx * (1 - fy) * at(x0 + 1, y0, c) + (1 - fx) * fy * at(x0, y0 + 1, c) + fx * fy * at(x0 + 1, y0 + 1, c)) / 255;
  }
  return out;
}

/**
 * Per-point tangents for glTF (xyz and the bitangent's sign w): each triangle's way of increasing u, summed at its corners
 * by area, made square to the point's normal.
 */
export function tangents(pos: ArrayLike<number>, normal: ArrayLike<number>, uv: ArrayLike<number>, index: ArrayLike<number>): Float32Array {
  const n = pos.length / 3, T = new Float64Array(n * 3), B = new Float64Array(n * 3), out = new Float32Array(n * 4);
  for (let t = 0; t < index.length; t += 3) {
    const i = index[t], j = index[t + 1], k = index[t + 2];
    const e1 = [pos[j * 3] - pos[i * 3], pos[j * 3 + 1] - pos[i * 3 + 1], pos[j * 3 + 2] - pos[i * 3 + 2]];
    const e2 = [pos[k * 3] - pos[i * 3], pos[k * 3 + 1] - pos[i * 3 + 1], pos[k * 3 + 2] - pos[i * 3 + 2]];
    const du1 = uv[j * 2] - uv[i * 2], dv1 = uv[j * 2 + 1] - uv[i * 2 + 1], du2 = uv[k * 2] - uv[i * 2], dv2 = uv[k * 2 + 1] - uv[i * 2 + 1];
    const det = du1 * dv2 - du2 * dv1;
    if (Math.abs(det) < 1e-20) continue;
    const r = 1 / det;
    for (const v of [i, j, k]) for (let c = 0; c < 3; c++) {
      T[v * 3 + c] += (e1[c] * dv2 - e2[c] * dv1) * r * Math.abs(det);
      B[v * 3 + c] += (e2[c] * du1 - e1[c] * du2) * r * Math.abs(det);
    }
  }
  for (let v = 0; v < n; v++) {
    const N = [normal[v * 3], normal[v * 3 + 1], normal[v * 3 + 2]];
    let t = [T[v * 3], T[v * 3 + 1], T[v * 3 + 2]];
    const d = t[0] * N[0] + t[1] * N[1] + t[2] * N[2];
    t = [t[0] - d * N[0], t[1] - d * N[1], t[2] - d * N[2]];
    let l = Math.hypot(t[0], t[1], t[2]);
    if (l < 1e-12) { const a = Math.abs(N[0]) < 0.9 ? [1, 0, 0] : [0, 1, 0]; const e = a[0] * N[0] + a[1] * N[1] + a[2] * N[2]; t = [a[0] - e * N[0], a[1] - e * N[1], a[2] - e * N[2]]; l = Math.hypot(t[0], t[1], t[2]); }
    t = [t[0] / l, t[1] / l, t[2] / l];
    // (glTF's bitangent is cross(normal, tangent) * w: w says which way it runs against the picture's v)
    const c = [N[1] * t[2] - N[2] * t[1], N[2] * t[0] - N[0] * t[2], N[0] * t[1] - N[1] * t[0]];
    const w = c[0] * B[v * 3] + c[1] * B[v * 3 + 1] + c[2] * B[v * 3 + 2] < 0 ? -1 : 1;
    out.set([t[0], t[1], t[2], w], v * 4);
  }
  return out;
}

/** Where the game skin spans a fold of hers, her shape's detail given up (metres out of her skin; GAME TUNING). */
export const BAKE = Object.freeze({ spanFrom: 0.0015, spanTo: 0.004 });

export interface FullSkin {
  /** Her surface, welded (`weld.ts`), to stand on; and her file's own points' numbers by her file's triangles. */
  readonly surface: SurfaceGrid;
  readonly index: ArrayLike<number>;
  readonly pos: ArrayLike<number>;
  readonly normal: ArrayLike<number>;
  readonly uv: ArrayLike<number>;
  /**
   * How much of her SHAPE's detail each of her points gives the game skin's normal map (0..1; all where none is said): the
   * difference between her surface's facing and the game skin's own. Where her shapes reshape her -- her belly's sizes,
   * her navel -- the shape baked from her file is not her shape at another size (MEASURED 2026-11-28: her file's 100%
   * navel and the crease under its bump drawn sharp on the game skin at her 0% belly, where her own skin has a soft
   * dimple and none), and only her normal map's own detail is laid there, on the game skin's facing.
   */
  readonly keep?: ArrayLike<number>;
  /** Where (1) the game skin spanning a fold of hers gives up her shape's detail (`BAKE.span*`); none where not said. */
  readonly span?: ArrayLike<number>;
}

export interface GameMesh {
  readonly pos: ArrayLike<number>;
  readonly normal: ArrayLike<number>;
  readonly tangent: ArrayLike<number>;
  readonly uv: ArrayLike<number>;
  readonly index: ArrayLike<number>;
}

export interface BakeOut {
  readonly colour: Uint8Array;
  readonly normal: Uint8Array;
  readonly rough: Uint8Array;
  readonly height: Uint8Array;
  /** 1 where a pixel shows the game skin (before the edges are grown into the empty ones). */
  readonly covered: Uint8Array;
  /** How far under or over its own skin the game skin lies at each pixel shown (mm): its p50, p95, most. */
  readonly offMm: readonly [number, number, number];
}

/**
 * Bake her pictures (`colour`, `normalMap`, `rough`, `height`: hers, read by her own UVs) onto the game skin's picture, `size`
 * a side; the empty pixels round each piece filled from their pieces' edges (`grow` rounds), so no seam shows its gap.
 */
export function bake(full: FullSkin, game: GameMesh, pictures: { colour: Picture; normalMap: Picture; rough: Picture; height: Picture }, size: number, grow = 8): BakeOut {
  const S = size, colour = new Uint8Array(S * S * 4), normal = new Uint8Array(S * S * 4), rough = new Uint8Array(S * S * 4), height = new Uint8Array(S * S * 4), covered = new Uint8Array(S * S);
  const G = game, F = full, I = G.index;
  const s4 = new Float64Array(4), off: number[] = [];
  const pt = new Float64Array(3), nn = new Float64Array(3), tt = new Float64Array(3), bb = new Float64Array(3);
  // her triangle's frame of her picture's gradients, as three.js derives it: grad u, grad v on the triangle's plane
  const herFrame = (t: number) => {
    const i = F.index[t * 3], j = F.index[t * 3 + 1], k = F.index[t * 3 + 2], P = F.pos, U = F.uv;
    const e1 = [P[j * 3] - P[i * 3], P[j * 3 + 1] - P[i * 3 + 1], P[j * 3 + 2] - P[i * 3 + 2]];
    const e2 = [P[k * 3] - P[i * 3], P[k * 3 + 1] - P[i * 3 + 1], P[k * 3 + 2] - P[i * 3 + 2]];
    const a = e1[0] * e1[0] + e1[1] * e1[1] + e1[2] * e1[2], b = e1[0] * e2[0] + e1[1] * e2[1] + e1[2] * e2[2], c = e2[0] * e2[0] + e2[1] * e2[1] + e2[2] * e2[2], det = a * c - b * b || 1e-30;
    // (a gradient g with g . e1 = df1 and g . e2 = df2, in the triangle's plane)
    const grad = (d1: number, d2: number) => { const x = (c * d1 - b * d2) / det, y = (a * d2 - b * d1) / det; return [x * e1[0] + y * e2[0], x * e1[1] + y * e2[1], x * e1[2] + y * e2[2]]; };
    return { gu: grad(U[j * 2] - U[i * 2], U[k * 2] - U[i * 2]), gv: grad(U[j * 2 + 1] - U[i * 2 + 1], U[k * 2 + 1] - U[i * 2 + 1]) };
  };
  const frames = new Map<number, ReturnType<typeof herFrame>>();
  for (let t = 0; t < I.length; t += 3) {
    const ia = I[t], ib = I[t + 1], ic = I[t + 2];
    const ua = G.uv[ia * 2] * S, va = G.uv[ia * 2 + 1] * S, ub = G.uv[ib * 2] * S, vb = G.uv[ib * 2 + 1] * S, uc = G.uv[ic * 2] * S, vc = G.uv[ic * 2 + 1] * S;
    const area = (ub - ua) * (vc - va) - (uc - ua) * (vb - va);
    if (Math.abs(area) < 1e-12) continue;
    const x0 = Math.max(0, Math.floor(Math.min(ua, ub, uc))), x1 = Math.min(S - 1, Math.ceil(Math.max(ua, ub, uc)));
    const y0 = Math.max(0, Math.floor(Math.min(va, vb, vc))), y1 = Math.min(S - 1, Math.ceil(Math.max(va, vb, vc)));
    for (let py = y0; py <= y1; py++) for (let px = x0; px <= x1; px++) {
      const cx = px + 0.5, cy = py + 0.5;
      let wa = ((ub - cx) * (vc - cy) - (uc - cx) * (vb - cy)) / area, wb = ((uc - cx) * (va - cy) - (ua - cx) * (vc - cy)) / area, wc = 1 - wa - wb;
      // (a pixel whose middle is just outside is taken too, held to the triangle: the pieces' edges are covered whole)
      const e = -0.02;
      if (wa < e * 10 || wb < e * 10 || wc < e * 10) continue;
      const pi = py * S + px;
      if (covered[pi] && (wa < 0 || wb < 0 || wc < 0)) continue;
      wa = Math.max(0, wa); wb = Math.max(0, wb); wc = Math.max(0, wc); const ws = wa + wb + wc; wa /= ws; wb /= ws; wc /= ws;
      for (let c = 0; c < 3; c++) {
        pt[c] = wa * G.pos[ia * 3 + c] + wb * G.pos[ib * 3 + c] + wc * G.pos[ic * 3 + c];
        nn[c] = wa * G.normal[ia * 3 + c] + wb * G.normal[ib * 3 + c] + wc * G.normal[ic * 3 + c];
        tt[c] = wa * G.tangent[ia * 4 + c] + wb * G.tangent[ib * 4 + c] + wc * G.tangent[ic * 4 + c];
      }
      const nl = Math.hypot(nn[0], nn[1], nn[2]) || 1; nn[0] /= nl; nn[1] /= nl; nn[2] /= nl;
      // (the tangent made square to the normal there, and the bitangent as glTF has it)
      const td = tt[0] * nn[0] + tt[1] * nn[1] + tt[2] * nn[2]; for (let c = 0; c < 3; c++) tt[c] -= td * nn[c];
      const tl = Math.hypot(tt[0], tt[1], tt[2]) || 1; for (let c = 0; c < 3; c++) tt[c] /= tl;
      const w = G.tangent[ia * 4 + 3];
      bb[0] = (nn[1] * tt[2] - nn[2] * tt[1]) * w; bb[1] = (nn[2] * tt[0] - nn[0] * tt[2]) * w; bb[2] = (nn[0] * tt[1] - nn[1] * tt[0]) * w;
      // her skin under it, facing its way
      const hit = F.surface.closest(pt[0], pt[1], pt[2], 0.03, [nn[0], nn[1], nn[2]], 0.1) ?? F.surface.closest(pt[0], pt[1], pt[2], 0.03);
      if (!hit) continue;
      off.push(Math.sqrt(hit.d2) * 1000);
      const t = hit.tri, i = F.index[t * 3], j = F.index[t * 3 + 1], k = F.index[t * 3 + 2];
      const u = hit.u * F.uv[i * 2] + hit.v * F.uv[j * 2] + hit.w * F.uv[k * 2], v = hit.u * F.uv[i * 2 + 1] + hit.v * F.uv[j * 2 + 1] + hit.w * F.uv[k * 2 + 1];
      sample(pictures.colour, u, v, s4); for (let c = 0; c < 3; c++) colour[pi * 4 + c] = Math.round(s4[c] * 255); colour[pi * 4 + 3] = 255;
      sample(pictures.rough, u, v, s4); for (let c = 0; c < 3; c++) rough[pi * 4 + c] = Math.round(s4[c] * 255); rough[pi * 4 + 3] = 255;
      sample(pictures.height, u, v, s4); for (let c = 0; c < 3; c++) height[pi * 4 + c] = Math.round(s4[c] * 255); height[pi * 4 + 3] = 255;
      // her facing there: her points' normals, her normal map's detail in her frame (its green turned, as three.js has it)
      const hn = [0, 1, 2].map((c) => hit.u * F.normal[i * 3 + c] + hit.v * F.normal[j * 3 + c] + hit.w * F.normal[k * 3 + c]);
      const hl = Math.hypot(hn[0], hn[1], hn[2]) || 1; hn[0] /= hl; hn[1] /= hl; hn[2] /= hl;
      let fr = frames.get(t); if (!fr) { fr = herFrame(t); frames.set(t, fr); }
      const proj = (g: number[]) => { const d = g[0] * hn[0] + g[1] * hn[1] + g[2] * hn[2]; return [g[0] - d * hn[0], g[1] - d * hn[1], g[2] - d * hn[2]]; };
      const T = proj(fr.gu), B = proj(fr.gv), sc = 1 / Math.sqrt(Math.max(T[0] ** 2 + T[1] ** 2 + T[2] ** 2, B[0] ** 2 + B[1] ** 2 + B[2] ** 2) || 1e-30);
      sample(pictures.normalMap, u, v, s4);
      const mx = s4[0] * 2 - 1, my = -(s4[1] * 2 - 1), mz = s4[2] * 2 - 1;
      let ox = sc * T[0] * mx + sc * B[0] * my + hn[0] * mz, oy = sc * T[1] * mx + sc * B[1] * my + hn[1] * mz, oz = sc * T[2] * mx + sc * B[2] * my + hn[2] * mz;
      let ol = Math.hypot(ox, oy, oz) || 1; ox /= ol; oy /= ol; oz /= ol;
      // (her shape's own part of it given up where she is reshaped: her facing turned from her surface's onto the game
      // skin's, her normal map's detail kept)
      let keep = F.keep ? hit.u * F.keep[i] + hit.v * F.keep[j] + hit.w * F.keep[k] : 1;
      // (and where the game skin stands OUT of her skin -- spanning a fold of hers, the crease under her breasts in her
      // file's 100% shape: her fold's walls under it face every way, and the fold opens as she changes -- MEASURED
      // 2026-11-28, a dashed dark line along the underside of each breast on both game skins at her 0% belly)
      const out = (pt[0] - hit.x) * hn[0] + (pt[1] - hit.y) * hn[1] + (pt[2] - hit.z) * hn[2];
      const spans = F.span ? hit.u * F.span[i] + hit.v * F.span[j] + hit.w * F.span[k] : 0;
      if (spans > 0 && out > BAKE.spanFrom) { const t = Math.min(1, (out - BAKE.spanFrom) / (BAKE.spanTo - BAKE.spanFrom)); keep *= 1 - spans * t * t * (3 - 2 * t); }
      if (keep < 1) {
        const vx = hn[1] * nn[2] - hn[2] * nn[1], vy = hn[2] * nn[0] - hn[0] * nn[2], vz = hn[0] * nn[1] - hn[1] * nn[0], c = hn[0] * nn[0] + hn[1] * nn[1] + hn[2] * nn[2];
        if (c > -0.9) {
          const d = (vx * ox + vy * oy + vz * oz) / (1 + c), cx = vy * oz - vz * oy, cy = vz * ox - vx * oz, cz = vx * oy - vy * ox;
          const rx = ox * c + cx + vx * d, ry = oy * c + cy + vy * d, rz = oz * c + cz + vz * d;
          ox = keep * ox + (1 - keep) * rx; oy = keep * oy + (1 - keep) * ry; oz = keep * oz + (1 - keep) * rz;
          ol = Math.hypot(ox, oy, oz) || 1; ox /= ol; oy /= ol; oz /= ol;
        }
      }
      // ...written in the game skin's own frame
      let gx = ox * tt[0] + oy * tt[1] + oz * tt[2], gy = ox * bb[0] + oy * bb[1] + oz * bb[2], gz = ox * nn[0] + oy * nn[1] + oz * nn[2];
      const gl = Math.hypot(gx, gy, gz) || 1; gx /= gl; gy /= gl; gz /= gl;
      normal[pi * 4] = Math.round((gx * 0.5 + 0.5) * 255); normal[pi * 4 + 1] = Math.round((gy * 0.5 + 0.5) * 255); normal[pi * 4 + 2] = Math.round((gz * 0.5 + 0.5) * 255); normal[pi * 4 + 3] = 255;
      covered[pi] = 1;
    }
  }
  // the empty pixels round each piece, each the mean of its covered neighbours, `grow` rings out
  const filled = Uint8Array.from(covered);
  for (let g = 0; g < grow; g++) {
    const add: number[] = [];
    for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
      const pi = y * S + x;
      if (filled[pi]) continue;
      let m = 0;
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const X = x + dx, Y = y + dy; if (X >= 0 && Y >= 0 && X < S && Y < S && filled[Y * S + X]) m++; }
      if (m) add.push(pi);
    }
    for (const pi of add) {
      const x = pi % S, y = Math.floor(pi / S);
      for (const img of [colour, normal, rough, height]) {
        let r = 0, gg = 0, b = 0, m = 0;
        for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const X = x + dx, Y = y + dy; if (X >= 0 && Y >= 0 && X < S && Y < S && filled[Y * S + X]) { const q = (Y * S + X) * 4; r += img[q]; gg += img[q + 1]; b += img[q + 2]; m++; } }
        img[pi * 4] = Math.round(r / m); img[pi * 4 + 1] = Math.round(gg / m); img[pi * 4 + 2] = Math.round(b / m); img[pi * 4 + 3] = 255;
      }
    }
    for (const pi of add) filled[pi] = 1;
  }
  off.sort((a, b) => a - b);
  const q = (f: number) => +(off[Math.floor(f * (off.length - 1))] ?? 0).toFixed(2);
  return { colour, normal, rough, height, covered, offMm: [q(0.5), q(0.95), q(1)] };
}
