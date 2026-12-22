/**
 * OUR OWN SKIN, LAID ON HER (`template.ts` is what is laid). Her approved surface is what it is laid ON -- her shape is
 * hers -- and nothing else of her file is taken: not its points, not its triangles, not its weights.
 *  1. ANCHORS: some of the template's points are put on her first, each by a ray from inside her out to her skin (the
 *     rings that say where a part begins and ends: her hips' line, her waist, the base of her neck, each armscye, each
 *     stub's end -- `anchors.ts` for her).
 *  2. HARMONIC: every other point the mean of its neighbours until it rests (a membrane between the anchors).
 *  3. ON HER: each free point taken to the nearest of her skin (a first time with no gate; then which way each part of the
 *     template faces is read against her skin's facing and a part laid inside out is turned over).
 *  4. RELAXED ON HER: rounds of each free point moved toward its neighbours' mean ALONG her skin (its move out of her
 *     skin taken off), then laid back on the nearest of her skin FACING ITS WAY -- so a row spreads over the underside of
 *     her breast or her bump, never jumps it, and never crosses a gap onto skin behind it (between her arm and her side).
 *  5. CHAINS EVENED: a stub's columns, from its loop to its end, each point set at an even share of the column's length
 *     along her skin. Relaxed alone, a column's first rings were drawn into the fold of her armpit (the loop runs along its
 *     floor): 0.9 mm from the loop to the arm's first ring under her left arm, 14 mm at its last (MEASURED, her 0%).
 * Pure: arrays in, arrays out.
 */
import { SurfaceGrid } from '../gameSkin/surfaceGrid';
import { OWN_PART, templateNeighbours, templateTriangles, type OwnTemplate } from './template';

/** GAME TUNING: rounds and steps of the fit. */
export const OWN_FIT = Object.freeze({
  /** the membrane between the anchors: rounds of Gauss-Seidel, and when it is at rest (metres moved in a round) */
  harmonicRounds: 4000, harmonicRest: 1e-7,
  /** rounds of moving along her skin and back onto it, and the share of the way to the neighbours' mean a round */
  relaxRounds: 60, relaxStep: 0.5,
  /** how far a point is looked for her skin (metres), and the least cosine between its facing and her skin's */
  reach: 0.06, gate: 0.2,
  /** a stub's columns evened by their 'length' along her, or by their 'height' along the stub */
  evenBy: 'height' as 'length' | 'height',
});

export interface Laid {
  readonly pos: Float64Array;
  /** each point: the triangle of hers it lies on and where in it (u, v, w on its corners) */
  readonly tri: Int32Array;
  readonly bary: Float64Array;
  /** the template's quads, turned over where a part was inside out */
  readonly quads: Uint32Array;
  /** each point: how far it is from her skin after the last laying (metres) */
  readonly off: Float64Array;
}

/** Each point's facing from the template's triangles (area-weighted, unit). */
export function pointNormals(pos: ArrayLike<number>, tris: ArrayLike<number>, n: number): Float64Array {
  const out = new Float64Array(n * 3);
  for (let t = 0; t < tris.length; t += 3) {
    const a = tris[t] * 3, b = tris[t + 1] * 3, c = tris[t + 2] * 3;
    const ux = pos[b] - pos[a], uy = pos[b + 1] - pos[a + 1], uz = pos[b + 2] - pos[a + 2];
    const vx = pos[c] - pos[a], vy = pos[c + 1] - pos[a + 1], vz = pos[c + 2] - pos[a + 2];
    const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
    for (const v of [a, b, c]) { out[v] += nx; out[v + 1] += ny; out[v + 2] += nz; }
  }
  for (let v = 0; v < n; v++) { const l = Math.hypot(out[v * 3], out[v * 3 + 1], out[v * 3 + 2]) || 1; out[v * 3] /= l; out[v * 3 + 1] /= l; out[v * 3 + 2] /= l; }
  return out;
}

/**
 * Lays the template on her. `anchors`: three numbers a point, NaN where it is free; `soft`, 1 where an anchor shapes the
 * membrane alone and is let go for the relaxing. `skin`: her points, triangles and points' facing (metres).
 */
export function layOnHer(template: OwnTemplate, anchors: Float64Array, skin: { pos: ArrayLike<number>; index: ArrayLike<number>; normal: ArrayLike<number>; limb?: ArrayLike<number> }, tune: Partial<typeof OWN_FIT> = {}, soft?: Uint8Array, chains: readonly (readonly number[])[] = []): Laid {
  const T = { ...OWN_FIT, ...tune }, n = template.count, nb = templateNeighbours(template);
  const fixed = new Uint8Array(n), pos = new Float64Array(n * 3);
  let cx = 0, cy = 0, cz = 0, k = 0;
  for (let v = 0; v < n; v++) if (Number.isFinite(anchors[v * 3])) { fixed[v] = 1; for (let c = 0; c < 3; c++) pos[v * 3 + c] = anchors[v * 3 + c]; cx += anchors[v * 3]; cy += anchors[v * 3 + 1]; cz += anchors[v * 3 + 2]; k++; }
  if (!k) throw new Error('layOnHer: no anchors');
  for (let v = 0; v < n; v++) if (!fixed[v]) { pos[v * 3] = cx / k; pos[v * 3 + 1] = cy / k; pos[v * 3 + 2] = cz / k; }

  // 2. the membrane between the anchors
  for (let round = 0; round < T.harmonicRounds; round++) {
    let most = 0;
    for (let v = 0; v < n; v++) {
      if (fixed[v]) continue;
      let x = 0, y = 0, z = 0; const s = nb.start[v], e = nb.start[v + 1];
      for (let j = s; j < e; j++) { const u = nb.list[j] * 3; x += pos[u]; y += pos[u + 1]; z += pos[u + 2]; }
      const m = e - s; x /= m; y /= m; z /= m;
      most = Math.max(most, Math.abs(x - pos[v * 3]) + Math.abs(y - pos[v * 3 + 1]) + Math.abs(z - pos[v * 3 + 2]));
      pos[v * 3] = x; pos[v * 3 + 1] = y; pos[v * 3 + 2] = z;
    }
    if (most < T.harmonicRest) break;
  }

  const grid = new SurfaceGrid(skin.pos, skin.index);
  // AN ARM'S STUB IS LAID ON HER ARM'S SKIN ALONE (her `limb` flag, where given): with its first ring held square across from
  // her armscye (`bands.ts` `squareRings`), its second ring under her arm, between the two, was laid on her SIDE -- in
  // the gap between her arm and her trunk, 34 mm from where it lay before (MEASURED 2026-12-20)
  const flag = (skin as { limb?: ArrayLike<number> }).limb, armTris: number[] = [];
  if (flag) for (let t = 0; t < skin.index.length / 3; t++) if (Math.max(flag[skin.index[t * 3]], flag[skin.index[t * 3 + 1]], flag[skin.index[t * 3 + 2]]) >= 0.5) armTris.push(t);
  const armGrid = armTris.length ? new SurfaceGrid(skin.pos, Uint32Array.from(armTris.flatMap((t) => [skin.index[t * 3], skin.index[t * 3 + 1], skin.index[t * 3 + 2]]))) : null;
  const onArm = (v: number) => armGrid !== null && (template.part[v] === OWN_PART.armL || template.part[v] === OWN_PART.armR || template.part[v] === OWN_PART.handL || template.part[v] === OWN_PART.handR);
  const herFacing = (tri: number, u: number, v: number, w: number): [number, number, number] => {
    const a = skin.index[tri * 3] * 3, b = skin.index[tri * 3 + 1] * 3, c = skin.index[tri * 3 + 2] * 3, N = skin.normal;
    const x = N[a] * u + N[b] * v + N[c] * w, y = N[a + 1] * u + N[b + 1] * v + N[c + 1] * w, z = N[a + 2] * u + N[b + 2] * v + N[c + 2] * w, l = Math.hypot(x, y, z) || 1;
    return [x / l, y / l, z / l];
  };
  const tri = new Int32Array(n).fill(-1), bary = new Float64Array(n * 3), off = new Float64Array(n);
  const onHer = (v: number, way: [number, number, number] | null, gate: number, reach: number = T.reach): boolean => {
    const arm = onArm(v), h = (arm ? armGrid! : grid).closest(pos[v * 3], pos[v * 3 + 1], pos[v * 3 + 2], reach, way, gate);
    if (!h) return false;
    off[v] = Math.sqrt(h.d2);
    if (!fixed[v]) { pos[v * 3] = h.x; pos[v * 3 + 1] = h.y; pos[v * 3 + 2] = h.z; }
    tri[v] = arm ? armTris[h.tri] : h.tri; bary[v * 3] = h.u; bary[v * 3 + 1] = h.v; bary[v * 3 + 2] = h.w;
    return true;
  };

  // 3. on her, then each part turned the way her skin faces
  for (let v = 0; v < n; v++) onHer(v, null, 0, 0.3);
  const quads = Uint32Array.from(template.quads);
  {
    const tris = templateTriangles({ ...template, quads }, pos), nrm = pointNormals(pos, tris, n);
    const agree = new Map<number, [number, number]>();
    for (let q = 0; q < quads.length; q += 4) {
      const p = template.quadPart[q / 4];
      let s = 0;
      for (let j = 0; j < 4; j++) {
        const v = quads[q + j]; if (tri[v] < 0) continue;
        const f = herFacing(tri[v], bary[v * 3], bary[v * 3 + 1], bary[v * 3 + 2]);
        s += f[0] * nrm[v * 3] + f[1] * nrm[v * 3 + 1] + f[2] * nrm[v * 3 + 2];
      }
      const a = agree.get(p) ?? [0, 0]; if (s >= 0) a[0]++; else a[1]++; agree.set(p, a);
    }
    // (her mouth's pocket, `HeadPlan.mouth`, is turned as her lips are: it lies inside her, and her skin's facing says nothing of it)
    // (her teeth and her tongue, closed shells inside her, are laid facing out: `teeth.ts`)
    const turned = (p: number) => { if (p === OWN_PART.teethUpper || p === OWN_PART.teethLower || p === OWN_PART.tongue) return false; const a = agree.get(p === OWN_PART.mouth ? OWN_PART.lips : p); return !!a && a[1] > a[0]; };
    for (const p of agree.keys()) if (turned(p)) for (let q = 0; q < quads.length; q += 4) if (template.quadPart[q / 4] === p) { const b = quads[q + 1]; quads[q + 1] = quads[q + 3]; quads[q + 3] = b; }
  }

  // 4. relaxed along her, laid back on her facing its way (a soft anchor let go)
  if (soft) for (let v = 0; v < n; v++) if (soft[v]) fixed[v] = 0;
  const fitted = { ...template, quads };
  for (let round = 0; round < T.relaxRounds; round++) {
    const nrm = pointNormals(pos, templateTriangles(fitted, pos), n), next = Float64Array.from(pos);
    for (let v = 0; v < n; v++) {
      if (fixed[v]) continue;
      let x = 0, y = 0, z = 0; const s = nb.start[v], e = nb.start[v + 1];
      for (let j = s; j < e; j++) { const u = nb.list[j] * 3; x += pos[u]; y += pos[u + 1]; z += pos[u + 2]; }
      const m = e - s; let dx = x / m - pos[v * 3], dy = y / m - pos[v * 3 + 1], dz = z / m - pos[v * 3 + 2];
      const o = dx * nrm[v * 3] + dy * nrm[v * 3 + 1] + dz * nrm[v * 3 + 2];
      dx -= o * nrm[v * 3]; dy -= o * nrm[v * 3 + 1]; dz -= o * nrm[v * 3 + 2];
      next[v * 3] += T.relaxStep * dx; next[v * 3 + 1] += T.relaxStep * dy; next[v * 3 + 2] += T.relaxStep * dz;
    }
    pos.set(next);
    for (let v = 0; v < n; v++) if (!fixed[v]) onHer(v, [nrm[v * 3], nrm[v * 3 + 1], nrm[v * 3 + 2]], T.gate);
  }
  // 5. each chain's points at even shares of its length along her -- or, `evenBy` 'height', of its HEIGHT along its stub (from
  // its loop's middle to its end ring's middle): a column under her arm runs down into the fold of her armpit and out again,
  // longer than its neighbours, and put at even shares of its length each ring dipped toward her armpit in a V, which her
  // T-pose turned up under her arm: a sleeve's hem with a pinch in it (Joshua, 2026-12-20: "a slight pinch offset in the
  // fabric but is it the skin?"). MEASURED, a ring's point off the curve its four nearest make, at most: by length 13.1 mm on
  // her arm's first ring, 1.9 on its eighth; by height 3.7 and 0.5. (Fairing the rings as curves afterwards, moving each point
  // along its column, bunched the first two rings by the loop, 4 mm apart where the rest are 11, and folded them posed.)
  // (a whole limb's columns: two axes, from its loop to its ring held where the test piece's stub ended (`TrunkPlan.armHeld`,
  // `legHeld`) and from there to its end -- her upper arm and her forearm, her thigh and her shin; a stub's, one)
  const stubOf = new Int32Array(n).fill(-1), axes: { o: number[]; d: number[]; at: number; o2?: number[]; d2?: number[] }[] = [];
  if (T.evenBy === 'height') {
    const byPart = new Map<number, (readonly number[])[]>();
    for (const chain of chains) { const p = template.part[chain[1]]; if (!byPart.has(p)) byPart.set(p, []); byPart.get(p)!.push(chain); }
    for (const [p, cs] of byPart) {
      const len0 = cs[0].length, arm = p === OWN_PART.armL || p === OWN_PART.armR, limb = arm || p === OWN_PART.legL || p === OWN_PART.legR;
      const H = limb ? ((arm ? template.plan.armHeld : template.plan.legHeld) ?? len0 - 1) : len0 - 1, at = H > 0 && H < len0 - 1 && cs.every((c) => c.length === len0) ? H : len0 - 1;
      const mean = (i: number) => { const m = [0, 0, 0]; for (const c of cs) { const v = i < 0 ? c[c.length - 1] : c[i]; for (let k = 0; k < 3; k++) m[k] += pos[v * 3 + k] / cs.length; } return m; };
      const dir = (a: number[], b: number[]) => { const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], l = Math.hypot(d[0], d[1], d[2]) || 1; return d.map((x) => x / l); };
      const o = mean(0), m = at < len0 - 1 ? mean(at) : mean(-1), e = mean(-1);
      axes.push(at < len0 - 1 ? { o, d: dir(o, m), at, o2: m, d2: dir(m, e) } : { o, d: dir(o, e), at: Infinity });
      for (const c of cs) for (const v of c) stubOf[v] = axes.length - 1;
    }
  }
  for (let round = 0; round < (chains.length ? 3 : 0); round++) {
    const nrm = pointNormals(pos, templateTriangles(fitted, pos), n);
    for (const chain of chains) {
      const at = chain.map((v) => [pos[v * 3], pos[v * 3 + 1], pos[v * 3 + 2]]), len = [0];
      const ax = stubOf[chain[1]] >= 0 ? axes[stubOf[chain[1]]] : null;
      if (ax) for (let i = 1; i < at.length; i++) {
        const on = (j: number, o: number[], d: number[]) => (at[j][0] - o[0]) * d[0] + (at[j][1] - o[1]) * d[1] + (at[j][2] - o[2]) * d[2];
        const h = i <= ax.at ? on(i, ax.o, ax.d) - on(0, ax.o, ax.d) : len[ax.at] + on(i, ax.o2!, ax.d2!) - on(ax.at, ax.o2!, ax.d2!);
        len.push(Math.max(len[i - 1], h));
      }
      else for (let i = 1; i < at.length; i++) len.push(len[i - 1] + Math.hypot(at[i][0] - at[i - 1][0], at[i][1] - at[i - 1][1], at[i][2] - at[i - 1][2]));
      // (between each two of its fixed points -- its loop, its end, and a ring held between them, as a crease band's limb side
      // holds its stub's first ring: `bands.ts` -- even shares of that run; with none held between, the whole column's)
      const held = [0]; for (let i = 1; i < chain.length - 1; i++) if (fixed[chain[i]]) held.push(i); held.push(chain.length - 1);
      for (let i = 1, j = 0, h = 0; i < chain.length - 1; i++) {
        const v = chain[i]; if (fixed[v]) continue;
        while (held[h + 1] < i) h++;
        const a = held[h], b = held[h + 1], want = len[a] + ((len[b] - len[a]) * (i - a)) / (b - a);
        while (j < len.length - 2 && len[j + 1] < want) j++;
        const f = (want - len[j]) / Math.max(1e-12, len[j + 1] - len[j]);
        for (let c = 0; c < 3; c++) pos[v * 3 + c] = at[j][c] + f * (at[j + 1][c] - at[j][c]);
      }
    }
    for (const chain of chains) for (const v of chain) if (!fixed[v]) onHer(v, [nrm[v * 3], nrm[v * 3 + 1], nrm[v * 3 + 2]], T.gate);
  }
  // anchors' own places on her (their triangle) for the link
  const nrm = pointNormals(pos, templateTriangles(fitted, pos), n);
  for (let v = 0; v < n; v++) if (fixed[v]) onHer(v, [nrm[v * 3], nrm[v * 3 + 1], nrm[v * 3 + 2]], T.gate) || onHer(v, null, 0);
  return { pos, tri, bary, quads, off };
}

/** Her points carried to the template's points by where each lies on her (`Laid.tri`, `bary`): her shape at another size. */
export function carried(laid: Laid, herPos: ArrayLike<number>, herIndex: ArrayLike<number>): Float32Array {
  const n = laid.tri.length, out = new Float32Array(n * 3);
  for (let v = 0; v < n; v++) {
    const t = laid.tri[v]; if (t < 0) { out.set([laid.pos[v * 3], laid.pos[v * 3 + 1], laid.pos[v * 3 + 2]], v * 3); continue; }
    const a = herIndex[t * 3] * 3, b = herIndex[t * 3 + 1] * 3, c = herIndex[t * 3 + 2] * 3, u = laid.bary[v * 3], w1 = laid.bary[v * 3 + 1], w2 = laid.bary[v * 3 + 2];
    for (let k = 0; k < 3; k++) out[v * 3 + k] = herPos[a + k] * u + herPos[b + k] * w1 + herPos[c + k] * w2;
  }
  return out;
}

/**
 * HER SKIN WITH ITS NARROW CREVICES BRIDGED, ROUND A PLACE: her points within `radius` of `centre` evened (Taubin: a step
 * toward the neighbours' mean, then one away, so nothing shrinks), all of each step within `radius * 0.55`, none at
 * `radius`. Our skin is laid over her crotch as cloth lies over it -- across the cleft of her vulva and the foot of the
 * cleft between her cheeks, not down into them (laid on her skin as it is, the gusset's points fell into her vulva's
 * cleft and stood in folds: pictured 2026-12-20). Her opening is to be a part of its own.
 */
export function bridgedNear(pos: ArrayLike<number>, index: ArrayLike<number>, centre: readonly [number, number, number], radius: number, rounds = 40): Float32Array {
  const n = pos.length / 3, out = Float32Array.from(pos), share = new Float32Array(n);
  const inner = radius * 0.55;
  for (let v = 0; v < n; v++) {
    const d = Math.hypot(pos[v * 3] - centre[0], pos[v * 3 + 1] - centre[1], pos[v * 3 + 2] - centre[2]);
    share[v] = d >= radius ? 0 : d <= inner ? 1 : (radius - d) / (radius - inner);
  }
  const sets = new Map<number, Set<number>>();
  for (let t = 0; t < index.length; t += 3) for (let k = 0; k < 3; k++) {
    const a = index[t + k], b = index[t + ((k + 1) % 3)];
    if (!share[a] && !share[b]) continue;
    if (!sets.has(a)) sets.set(a, new Set()); if (!sets.has(b)) sets.set(b, new Set());
    sets.get(a)!.add(b); sets.get(b)!.add(a);
  }
  // her points at one place (her texture's seams) moved as one
  const key = (v: number) => `${pos[v * 3].toFixed(6)},${pos[v * 3 + 1].toFixed(6)},${pos[v * 3 + 2].toFixed(6)}`;
  const same = new Map<string, number[]>();
  for (const v of sets.keys()) { const k = key(v); same.set(k, [...(same.get(k) ?? []), v]); }
  const nb = new Map<number, number[]>();
  for (const v of sets.keys()) { const all = new Set<number>(); for (const w of same.get(key(v))!) for (const u of sets.get(w)!) all.add(u); nb.set(v, [...all]); }
  const step = (f: number) => {
    const was = Float32Array.from(out);
    for (const [v, list] of nb) {
      if (!share[v]) continue;
      let x = 0, y = 0, z = 0; for (const u of list) { x += was[u * 3]; y += was[u * 3 + 1]; z += was[u * 3 + 2]; }
      const m = list.length, k = f * share[v];
      out[v * 3] += k * (x / m - was[v * 3]); out[v * 3 + 1] += k * (y / m - was[v * 3 + 1]); out[v * 3 + 2] += k * (z / m - was[v * 3 + 2]);
    }
  };
  for (let r = 0; r < rounds; r++) { step(0.5); step(-0.53); }
  return out;
}

/**
 * OUR SKIN AT ANOTHER SIZE OF HERS, EVENED. Carried by where each point lies on her (`carried`), our points take her shapes'
 * slide along her skin with them -- each of her triangles its own (her slip, `skinSlip.ts`) -- and at her 200% belly our
 * rows under her bust ran in waves a centimetre high (pictured: a garment's edge along a ring there drawn ragged). So the
 * move from her 0% (`carried` at her 0%: `rest`) to the size asked is evened over our grid -- Taubin, `rounds` of 0.5 and
 * -0.53, its large moves kept, the waves of a point or two taken out -- and laid back on her skin at that size, facing its
 * way. The points of `hold` (where ours meets her own skin: the neck ring, the stubs' ends) are not moved off where she
 * carries them.
 */
export function evenedAt(template: OwnTemplate, rest: ArrayLike<number>, at: ArrayLike<number>, skin: { pos: ArrayLike<number>; index: ArrayLike<number> }, hold: ArrayLike<number>, rounds = 12): Float32Array {
  const n = template.count, nb = templateNeighbours(template), held = new Uint8Array(n);
  for (let k = 0; k < hold.length; k++) held[hold[k]] = 1;
  let d = new Float64Array(n * 3);
  for (let i = 0; i < n * 3; i++) d[i] = at[i] - rest[i];
  const step = (f: number) => {
    const next = Float64Array.from(d);
    for (let v = 0; v < n; v++) {
      if (held[v]) continue;
      const s = nb.start[v], e = nb.start[v + 1]; let x = 0, y = 0, z = 0;
      for (let j = s; j < e; j++) { const u = nb.list[j] * 3; x += d[u]; y += d[u + 1]; z += d[u + 2]; }
      const m = e - s;
      next[v * 3] += f * (x / m - d[v * 3]); next[v * 3 + 1] += f * (y / m - d[v * 3 + 1]); next[v * 3 + 2] += f * (z / m - d[v * 3 + 2]);
    }
    d = next;
  };
  for (let r = 0; r < rounds; r++) { step(0.5); step(-0.53); }
  const out = new Float32Array(n * 3);
  for (let i = 0; i < n * 3; i++) out[i] = rest[i] + d[i];
  // back on her skin at that size, facing its way
  const grid = new SurfaceGrid(skin.pos, skin.index), tris = templateTriangles(template, out), nrm = pointNormals(out, tris, n);
  for (let v = 0; v < n; v++) {
    if (held[v]) { out.set([at[v * 3], at[v * 3 + 1], at[v * 3 + 2]], v * 3); continue; }
    const h = grid.closest(out[v * 3], out[v * 3 + 1], out[v * 3 + 2], 0.03, [nrm[v * 3], nrm[v * 3 + 1], nrm[v * 3 + 2]], 0.2);
    if (h) out.set([h.x, h.y, h.z], v * 3);
  }
  return out;
}
