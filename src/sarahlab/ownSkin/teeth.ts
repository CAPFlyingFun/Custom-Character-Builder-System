/**
 * OUR OWN SKIN: HER TEETH AND HER TONGUE, in her mouth's pocket (Joshua, 2026-12-21, of teeth and a tongue inside the mouth that
 * opens: "Yeah, sounds good to me:)"). The room paints a row of teeth on the curtain its jaw stretches across her lips
 * (`faceRig.ts` FACE_MOUTH_INSIDE); ours are solid, each a closed shell of quads:
 *  - EACH TOOTH a tube of `rings` rings of `around` points from the top of its root (hidden in the pocket's wall, which is her
 *    gum) to its biting edge, both ends closed by a row of quads across it (the last a flat biting edge, an incisor's thin, a
 *    premolar's its table). `perSide` teeth each side of her middle in each jaw: central and lateral incisors, canine, first and
 *    second premolars -- what an open mouth shows (her cheeks hide what is further back). Numbered `ring` tooth x rings + its
 *    ring (0 its root's top), `col` round it; teeth 0..perSide-1 her left (+x), the rest her right, each from her middle out.
 *  - HER TONGUE a tube of `rings` rings of `around` points from its tip back, both ends closed the same way.
 * Her upper teeth are her head's; her lower teeth and her tongue her jaw's (`weights.ts` `ownJawWeights`).
 *
 * Where (`layTeeth`), all in her rest metres about the room's seam of her lips (`faceRig.ts` FACE_MOUTH): her upper teeth's lip
 * side on one curve round her mouth (`OWN_TEETH.upper.arch`), her lower teeth's on that curve brought in by `overjet`; each tooth
 * centred on its share of the curve's length, its crown leaning out from its root by `tilt`, its cross-section a rounded box
 * narrower on its tongue side (`wedge`), widest a third of the way up from its edge and narrower at its neck, thin at its edge.
 * Shut, her lower teeth's tops are under her upper teeth's edges everywhere (her lips hide the bite; an open jaw parts them),
 * and her tongue lies behind and under her lower teeth, never wider than their tongue side leaves it. BIOLOGICAL SHAPE where
 * said (a woman's crowns, the usual tables a little smaller), the rest GAME TUNING. Pure.
 */

export type V3 = [number, number, number];

/** her teeth's template (`HeadPlan.mouth.teeth`) */
export interface TeethPlan { readonly perSide: number; readonly around: number; readonly rings: number }
/** her tongue's template (`HeadPlan.mouth.tongue`) */
export interface TonguePlan { readonly around: number; readonly rings: number }

/** A row of teeth from her middle out, each by its own numbers (mm). */
interface ToothRow {
  /** her teeth's lip side at their edges: a curve d = `depth` (|x| / `at`)^`power` behind its middle, its middle `back` behind
   *  the room's seam of her lips (the upper row; the lower row's is the upper's brought in by `overjet`) */
  readonly width: readonly number[];
  /** front to back at its neck (labiolingual) */
  readonly thick: readonly number[];
  /** its crown, edge to neck */
  readonly height: readonly number[];
  /** its edge's height against the room's seam (+ up), before its cusp */
  readonly edge: readonly number[];
  /** its cusp: its edge's middle that much further out of its gum */
  readonly cusp: readonly number[];
  /** its width at its edge, as a share of its widest */
  readonly edgeWide: readonly number[];
  /** its thickness at its edge, as a share of its neck's */
  readonly edgeThick: readonly number[];
  /** degrees its crown leans out (its edge toward her lips) from its root */
  readonly tilt: readonly number[];
  /** its top rounded over this far down from its edge (mm; 0 a flat edge, as an incisor's): a quarter ellipse from its sides in
   *  to `domeTop` of its edge's size at its edge, so a canine's or a premolar's top is a dome, not a table */
  readonly dome: readonly number[];
  readonly domeTop: readonly number[];
  /** its cross-section's corners: 2 an ellipse, more squarer */
  readonly boxy: readonly number[];
}

export const OWN_TEETH = Object.freeze({
  /** BIOLOGICAL SHAPE: the usual crown tables (central incisor, lateral, canine, first and second premolar) at 0.95 for a woman */
  upper: Object.freeze({
    width: [8.1, 6.2, 7.1, 6.65, 6.2], thick: [6.65, 5.7, 7.6, 8.55, 8.55], height: [10.0, 8.6, 9.5, 8.1, 7.1],
    // her lips closed over them: her upper incisors' edges behind her lower lip, under the seam of her lips, as a woman's show 2 to
    // 4 mm under her upper lip with her lips apart; her canines' tips level with them, her premolars' rising back (GAME TUNING)
    edge: [-2.6, -2.0, -1.6, -1.2, -0.9], cusp: [0, 0, 1.0, 0.3, 0.2],
    edgeWide: [0.97, 0.95, 0.5, 0.8, 0.82], edgeThick: [0.2, 0.2, 0.35, 0.8, 0.8], tilt: [14, 12, 8, 4, 3],
    dome: [0, 0, 2.2, 2.0, 1.8], domeTop: [1, 1, 0.55, 0.45, 0.45], boxy: [3.4, 3.0, 2.3, 2.3, 2.3],
  } as ToothRow),
  lower: Object.freeze({
    width: [4.75, 5.2, 6.65, 6.65, 6.65], thick: [5.7, 5.7, 7.1, 7.1, 7.6], height: [8.6, 9.0, 10.5, 8.1, 7.6],
    // shut, her lower incisors' and canines' edges behind her upper ones' and 2 mm over them (the overbite), her premolars' under
    // her upper premolars' (no cusps to fit between: GAME TUNING)
    edge: [-0.5, -0.6, -1.8, -2.7, -2.2], cusp: [0, 0, 1.0, 0.4, 0.3],
    edgeWide: [0.97, 0.97, 0.5, 0.8, 0.82], edgeThick: [0.25, 0.25, 0.35, 0.75, 0.8], tilt: [10, 8, 6, 3, 2],
    dome: [0, 0, 2.2, 2.0, 1.8], domeTop: [1, 1, 0.55, 0.45, 0.45], boxy: [3.4, 3.0, 2.3, 2.3, 2.3],
  } as ToothRow),
  /** her upper teeth's lip side at their edges: `back` mm behind the room's seam of her lips at her middle (her lips' thickness
   *  there), then d = `depth` (|x| / `at`)^`power` further back (BIOLOGICAL SHAPE: her canines' tips about 34 mm apart and 9.5 mm
   *  behind her front teeth, her second premolars' cheek sides 48 mm apart and 21 mm behind) */
  arch: Object.freeze({ back: 7.0, depth: 9.5, at: 18, power: 2.75 }),
  /** her lower teeth's lip side: her upper's brought in this far (mm) */
  overjet: 4.0,
  /** between two teeth where they meet (mm) */
  gap: 0.1,
  /** its root's top above its neck, as a share of its crown */
  root: 0.35,
  /** a crown's tongue side this much narrower than its lip side (its corners: each row's `boxy`) */
  wedge: [0.4, 0.35, 0.3, 0.15, 0.12],
  /** its widest this far up from its edge (a share of its crown), its neck this share of its widest */
  widest: 0.3, neck: 0.86,
});

/** Her tongue (mm): at each of its stations from its tip back, `s` behind its tip, its half-width `w`, its half-height `h` (its
 *  underside `under` times deeper), its top `top` against the room's seam of her lips. Its tip `tip` behind her lower teeth's lip
 *  side at her middle; never nearer her lower teeth than `clear`; a groove down its middle `groove` deep and `grooveWide` wide.
 *  GAME TUNING. */
export const OWN_TONGUE = Object.freeze({
  s: [0.3, 2, 5, 10, 16, 24, 34, 44, 50, 52],
  w: [1.8, 6, 9.5, 12.5, 15, 17, 18.5, 18.5, 15, 8],
  h: [1.0, 2.5, 4, 5.5, 7, 8.5, 9.5, 9.5, 8, 4],
  top: [-2.6, -2.2, -1.9, -1.6, -1.3, -1.0, -0.8, -0.8, -1.2, -2.0],
  under: 1.5, tip: 7.5, clear: 1.0, groove: 0.4, grooveWide: 3,
});

/** Each tube's rings, from its first ring to its last, closed at both ends; quads counter-clockwise from outside when the
 *  rings are laid as `layTeeth` lays them (`flip` the other way round). */
function tube(rings: number[][], part: number, flip: boolean, quad: (a: number, b: number, c: number, d: number, p: number) => void) {
  const N = rings[0].length, q = (a: number, b: number, c: number, d: number) => (flip ? quad(d, c, b, a, part) : quad(a, b, c, d, part));
  for (let j = 0; j + 1 < rings.length; j++) for (let i = 0; i < N; i++) { const A = rings[j], B = rings[j + 1], i1 = (i + 1) % N; q(A[i], A[i1], B[i1], B[i]); }
  const A = rings[0], B = rings[rings.length - 1];
  for (let i = 0; i <= N / 2 - 2; i++) { q(A[i + 1], A[i], A[N - 1 - i], A[N - 2 - i]); q(B[i], B[i + 1], B[N - 2 - i], B[N - 1 - i]); }
}

/** Her teeth's and tongue's points and quads, into a template being built (`template.ts`). */
export function buildTeeth(
  add: (p: number, r: number, c: number) => number, quad: (a: number, b: number, c: number, d: number, p: number) => void,
  parts: { readonly upper: number; readonly lower: number; readonly tongue: number }, teeth?: TeethPlan, tongue?: TonguePlan,
) {
  if (teeth) {
    const { perSide: P, around: N, rings: R } = teeth;
    if (N % 2 || N < 6 || R < 4 || P < 1 || P > OWN_TEETH.upper.width.length) throw new Error('buildTeeth: a tooth wants an even ring of 6 and more, 4 rings and more, and teeth the table has');
    for (const [part, upper] of [[parts.upper, true], [parts.lower, false]] as const) {
      for (let k = 0; k < 2 * P; k++) {
        const rings: number[][] = [];
        for (let j = 0; j < R; j++) { const r: number[] = []; for (let i = 0; i < N; i++) r.push(add(part, k * R + j, i)); rings.push(r); }
        tube(rings, part, !upper, quad);
      }
    }
  }
  if (tongue) {
    const { around: N, rings: R } = tongue;
    if (N % 2 || N < 6 || R < 3) throw new Error('buildTeeth: a tongue wants an even ring of 6 and more and 3 rings and more');
    const rings: number[][] = [];
    for (let j = 0; j < R; j++) { const r: number[] = []; for (let i = 0; i < N; i++) r.push(add(parts.tongue, j, i)); rings.push(r); }
    tube(rings, parts.tongue, false, quad);
  }
}

/** HER MOUTH'S POCKET (`anchors.ts` `OWN_HEAD.mouth`): a point of the slit between her lips (`side` +1 her upper lip's, -1 her
 *  lower lip's, 0 her mouth's corners) carried `f` (0..1) of the way back: `depth` straight back, up or down by `open` times a lens
 *  across her mouth (`lens`, 1 at her middle, none at her corners) times sin(pi f)^`round` (none at the slit and at its far end),
 *  and `end` times f, `wide` wider at its far end. */
export function pocketPoint(p: V3, side: number, f: number, lens: number, M: { readonly depth: number; readonly open: number; readonly end: number; readonly wide: number; readonly round?: number }): V3 {
  const bump = Math.sin(Math.PI * f) ** (M.round ?? 2);
  return [p[0] * (1 + M.wide * Math.sin((Math.PI * f) / 2)), p[1] + side * (M.open * lens * bump + M.end * f), p[2] - M.depth * f];
}

const ss = (a: number, b: number, x: number) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const norm = (v: V3): V3 => { const l = Math.hypot(v[0], v[1], v[2]) || 1; return [v[0] / l, v[1] / l, v[2] / l]; };
/** her table's numbers by station, on a straight line between */
function at(xs: readonly number[], ys: readonly number[], x: number) {
  if (x <= xs[0]) return ys[0];
  for (let k = 1; k < xs.length; k++) if (x <= xs[k]) return mix(ys[k - 1], ys[k], (x - xs[k - 1]) / (xs[k] - xs[k - 1]));
  return ys[ys.length - 1];
}

/** A curve round her mouth (x, z metres) by its length from her middle: its point, its way along (toward her left at her front)
 *  and its way out (toward her lips and cheeks). Her right is her left mirrored. */
interface Curve { readonly at: (s: number) => { p: [number, number]; along: [number, number]; out: [number, number] } }
function curveOf(points: [number, number][]): Curve {
  // points from her middle out along her left (x >= 0); its length along them
  const len = [0]; for (let k = 1; k < points.length; k++) len.push(len[k - 1] + Math.hypot(points[k][0] - points[k - 1][0], points[k][1] - points[k - 1][1]));
  return {
    at(s: number) {
      const side = s < 0 ? -1 : 1, a = Math.abs(s);
      let k = 1; while (k < len.length - 1 && len[k] < a) k++;
      const f = (a - len[k - 1]) / (len[k] - len[k - 1] || 1), p0 = points[k - 1], p1 = points[k];
      const x = mix(p0[0], p1[0], f), z = mix(p0[1], p1[1], f);
      let ax = p1[0] - p0[0], az = p1[1] - p0[1]; const l = Math.hypot(ax, az) || 1; ax /= l; az /= l;
      // mirrored on her right: x and its way along turned about her middle (along still toward her left there: forward)
      const along: [number, number] = side > 0 ? [ax, az] : [ax, -az];
      return { p: [side * x, z], along, out: [-along[1], along[0]] };
    },
  };
}

/** Her upper teeth's lip-side curve at their edges (rest metres), and her lower teeth's (the upper's brought in by `overjet`). */
export function teethArches(seamZ: number) {
  const A = OWN_TEETH.arch, mm = 0.001, up: [number, number][] = [];
  for (let x = 0; x <= 40; x += 0.05) up.push([x * mm, seamZ - (A.back + A.depth * (x / A.at) ** A.power) * mm]);
  const upper = curveOf(up), low: [number, number][] = [];
  // the lower row's: each point of the upper's brought in along its way out
  for (let k = 0; k < up.length; k++) {
    const k0 = Math.max(0, k - 1), k1 = Math.min(up.length - 1, k + 1), ax = up[k1][0] - up[k0][0], az = up[k1][1] - up[k0][1], l = Math.hypot(ax, az) || 1;
    const ox = -az / l, oz = ax / l;
    low.push([up[k][0] - ox * OWN_TEETH.overjet * mm, up[k][1] - oz * OWN_TEETH.overjet * mm]);
  }
  // (brought in, its first points lie either side of her middle: from her middle on)
  while (low.length > 1 && low[0][0] < 0) low.shift();
  low[0] = [0, low[0][1]];
  return { upper, lower: curveOf(low) };
}

/** Each of her teeth's points (`buildTeeth`'s numbering), rest metres, by its tooth's number and its ring and place round it. */
export function toothPoint(row: 'upper' | 'lower', tooth: number, ring: number, col: number, plan: TeethPlan, seam: { readonly y: number; readonly z: number }, arches = teethArches(seam.z)): V3 {
  const T = OWN_TEETH, R: ToothRow = T[row], P = plan.perSide, N = plan.around, mm = 0.001;
  const side = tooth < P ? 1 : -1, m = tooth % P;
  // its middle's share of the curve: the teeth before it, and half of it; where it meets each of its neighbours
  let s = T.gap / 2; for (let k = 0; k < m; k++) s += R.width[k] + T.gap;
  const mesial = s - T.gap / 2, distal = s + R.width[m] + T.gap / 2; s += R.width[m] / 2;
  const c = arches[row].at(side * s * mm);
  const along: V3 = [c.along[0], 0, c.along[1]], out: V3 = [c.out[0], 0, c.out[1]], upward = row === 'upper' ? 1 : -1;
  const tilt = (R.tilt[m] * Math.PI) / 180, root = norm([-out[0] * Math.tan(tilt), upward, -out[2] * Math.tan(tilt)]);
  // its way out, square to its root's way
  const d = out[0] * root[0] + out[1] * root[1] + out[2] * root[2], lip = norm([out[0] - d * root[0], out[1] - d * root[1], out[2] - d * root[2]]);
  // how far up from its edge (a share of its crown): its root's two rings, then its crown's to its edge
  const Rn = plan.rings, t = ring === 0 ? 1 + T.root : ring === 1 ? 1 + T.root / 3 : (1 - (ring - 2) / (Rn - 3)) ** 1.5;
  const H = R.height[m] * mm, W = R.width[m] * mm, Th = R.thick[m] * mm;
  // its top rounded: a quarter ellipse over `dome` mm down from its edge, to `domeTop` of its size at its edge
  const dome = R.dome[m] > 0 ? mix(R.domeTop[m], 1, Math.sqrt(Math.max(0, 1 - (1 - Math.min(1, (t * R.height[m]) / R.dome[m])) ** 2))) : 1;
  const wide = dome * (t <= T.widest ? mix(R.edgeWide[m], 1, ss(0, T.widest, t)) : mix(1, T.neck, ss(T.widest, 1, Math.min(t, 1))));
  const thick = dome * mix(R.edgeThick[m], 1, ss(0, 0.8, Math.min(t, 1)));
  // the lip side of its edge on the curve, at its edge's height; up its root's way by t of its crown
  const edge: V3 = [c.p[0], seam.y + R.edge[m] * mm, c.p[1]];
  const face: V3 = [edge[0] + root[0] * t * H, edge[1] + root[1] * t * H, edge[2] + root[2] * t * H];
  // (its points half a step round from its sides and its faces: its widest pair brought out to its width)
  const phi = (2 * Math.PI * (col + 0.5)) / N, cs = Math.cos(phi), sn = Math.sin(phi), e = 2 / R.boxy[m], reach = Math.cos(Math.PI / N) ** e;
  const sx = (Math.sign(cs) * Math.abs(cs) ** e) / reach, sz = (Math.sign(sn) * Math.abs(sn) ** e) / reach;
  // narrower from its contacts (sz 0.6) to its tongue side; its cusp: its edge's middle further out of its gum (its last two rings)
  const half = (W * wide) / 2 * (1 - T.wedge[m] * ss(0.6, -1, sz)), deep = (Th * thick) / 2;
  const cusp = (ring >= Rn - 2 ? (ring === Rn - 1 ? 1 : 0.4) : 0) * R.cusp[m] * mm * Math.max(0, 1 - sx * sx);
  const k = [face[0] - lip[0] * deep, face[1] - lip[1] * deep, face[2] - lip[2] * deep];
  const q: V3 = [
    k[0] + along[0] * half * sx + lip[0] * deep * sz - root[0] * cusp,
    k[1] + along[1] * half * sx + lip[1] * deep * sz - root[1] * cusp,
    k[2] + along[2] * half * sx + lip[2] * deep * sz - root[2] * cusp,
  ];
  // its contacts: never past the upright plane across the curve where it meets each neighbour (half `gap` short of it), so a
  // row of teeth round a curve, leaning in from their edges, never runs one into the next -- flattened there as teeth are
  for (const [at, after] of [[mesial, side > 0], [distal, side < 0]] as const) {
    const cp = arches[row].at(side * at * mm), n = cp.along, d = (q[0] - cp.p[0]) * n[0] + (q[2] - cp.p[1]) * n[1], g = (T.gap / 2) * mm;
    const over = after ? g - d : d + g;
    if (over > 0) { const w = after ? 1 : -1; q[0] += w * over * n[0]; q[2] += w * over * n[1]; }
  }
  return q;
}

/** Her tongue's points (`buildTeeth`'s numbering), rest metres; never nearer her teeth's tongue side than `clear` (`teeth`: their
 *  points, rest metres). */
export function tonguePoints(plan: TonguePlan, seam: { readonly y: number; readonly z: number }, teeth: readonly V3[] = [], arches = teethArches(seam.z)): V3[] {
  const G = OWN_TONGUE, mm = 0.001, R = plan.rings, N = plan.around, out: V3[] = [];
  const tipZ = arches.lower.at(0).p[1] - G.tip * mm, sEnd = G.s[G.s.length - 1];
  for (let j = 0; j < R; j++) {
    // its rings closer together at its tip, where it rounds
    const u = j / (R - 1), s = mix(G.s[0], sEnd, u * u * (3 - 2 * u) * 0.35 + u * 0.65);
    const z = tipZ - s * mm, top = seam.y + at(G.s, G.top, s) * mm, h = at(G.s, G.h, s) * mm;
    let w = at(G.s, G.w, s) * mm;
    // its sides never nearer her teeth than `clear`: their tongue side within 2.5 mm of this ring, between its top and its underside
    for (const p of teeth) if (Math.abs(p[2] - z) < 2.5 * mm && p[1] > top - h * (1 + G.under) && p[1] < top + G.clear * mm) w = Math.min(w, Math.abs(p[0]) - G.clear * mm);
    w = Math.max(w, 0.5 * mm);
    const yc = top - h;
    for (let i = 0; i < N; i++) {
      // round it from its right side down under it and up over its top (its around way, so its quads face out)
      const phi = (2 * Math.PI * (i + 0.5)) / N, cs = Math.cos(phi), sn = -Math.sin(phi);
      const x = w * cs, groove = sn > 0 ? G.groove * mm * Math.exp(-((x / (G.grooveWide * mm)) ** 2)) * Math.min(1, s / 3) : 0;
      out.push([x, yc + (sn > 0 ? h * sn - groove : h * G.under * sn), z]);
    }
  }
  return out;
}

/** Her teeth's and tongue's places, for each of a template's points of their parts. */
export function layTeeth(
  template: { readonly count: number; readonly part: ArrayLike<number>; readonly ring: ArrayLike<number>; readonly col: ArrayLike<number> },
  parts: { readonly upper: number; readonly lower: number; readonly tongue: number }, teeth: TeethPlan | undefined, tongue: TonguePlan | undefined,
  seam: { readonly y: number; readonly z: number }, put: (v: number, p: V3) => void,
) {
  const arches = teethArches(seam.z), all: V3[] = [];
  for (let v = 0; v < template.count; v++) {
    const p = template.part[v];
    if (!teeth || (p !== parts.upper && p !== parts.lower)) continue;
    const R = teeth.rings, q = toothPoint(p === parts.upper ? 'upper' : 'lower', Math.floor(template.ring[v] / R), template.ring[v] % R, template.col[v], teeth, seam, arches);
    all.push(q);
    put(v, q);
  }
  if (tongue) {
    const pts = tonguePoints(tongue, seam, all, arches);
    for (let v = 0; v < template.count; v++) if (template.part[v] === parts.tongue) put(v, pts[template.ring[v] * tongue.around + template.col[v]]);
  }
}
