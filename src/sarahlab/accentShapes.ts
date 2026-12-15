/**
 * AN ACCENT'S SHAPE, FOR EACH PIXEL: where a place of her rest skin is on a body part (how far along it, which way
 * round it, how far from its line) and how far inside an accent's shape it is -- on the CPU and in GLSL, formula for
 * formula. The contract (what an accent is, its parts' coordinates, its presets) is `accents.ts`; this file is its
 * arithmetic. `fabricMaterial.ts` reads `accentGlsl()` and `packAccents()`; the CPU twin is for tests and probes.
 *
 * WHY THESE SHAPES, AND WHY NOT A VALUE A VERTEX (as GDM's `paintMask.ts` `plate` / `stripe` and `suitShapes.ts`
 * `band` / `kneeRing` are, which these follow): a shape written into one number a point of her skin is only as fine as
 * her points, and an edge laid that way runs in teeth along her triangles. Here a shape is a SIGNED DISTANCE IN HER
 * MESH'S OWN UNITS (+ inside, 0 on its edge) worked out at the pixel's own rest place, smooth wherever it can draw an
 * edge, so the shader can antialias it by its own slope ("A painted top, drawn": each edge by its own slope).
 *
 * WHERE A PART APPLIES IS A WEIGHT, NOT A YES OR NO (`w`, 0..1): outside it a shape's distance is taken toward
 * `ACCENT_OUT` (far outside). Where that weight is a smooth function of PLACE (a part's reach from its bone, how far
 * along it), the edge it makes is a smooth curve on her. Where it has to read the LIMB FLAG (her arm's skin, her
 * leg's: a centroid varying that steps across ONE ROW of her triangles), the edge would follow that row in teeth
 * (CLAUDE.md "WHICH OF HER SKIN A PIXEL IS") -- so near her shoulder, where that row runs over the top of her
 * shoulder and down the front and back of her armpit, BOTH her arm and her trunk apply to both skins (`ACCENT_ZONE`),
 * and an accent crossing from one to the other has no edge there; lower down, her arm hangs clear of her side
 * (MEASURED below) and the row is in the crease of her armpit.
 *
 * MEASURED 2026-12-15 on her body file (her rest skin, mesh units, 1.11142 a metre; `tests/accentShapes.test.ts`):
 * her arm's skin round her upper arm's bone is at most 0.088 from it (her deltoid), and from 0.36 of the way from her
 * shoulder to her wrist down her arm's skin lies 0.066 to 0.070 from its bone and her trunk's skin 0.079 and more --
 * above that, in her armpit, the two overlap (her trunk's skin 0.051 from her upper arm's bone at 0.2).
 * With these rules, sampled six to a triangle's side over every triangle near a preset's edge, the limb flag interpolated
 * as the shader's centroid varying is: no step in the distance on the limb row for any preset but ARMS (155 of its
 * 402 row triangles, below her armpit's hollow, where its edge IS her arm's skin); a 2.5 cm leg stripe 2.47 cm across,
 * a 3 cm knee ring 3.06 cm along her leg.
 */
import { hexToLinear, type Accent, type AccentKind, type AccentPart, type PipingEdge } from './accents';

type V3 = readonly [number, number, number];

export interface AccentFrameInput {
  /** her rest points, three numbers each, her mesh's own units (BodyMap.rest) */
  readonly rest: ArrayLike<number>;
  /** her named joints in the same space (BodyMap.joints) */
  readonly joints: Readonly<Record<string, readonly [number, number, number]>>;
  /** +1 or -1: which way she faces along z (BodyMap.facing) */
  readonly facing: number;
  /** her mesh's units a metre (about 1.11142 on her) */
  readonly unitsPerMetre: number;
  /** per vertex: 1 her arm's skin, -1 her leg's, 0 the rest (bottomCut.limbSkin's meaning) */
  readonly limb: ArrayLike<number>;
  /** each nipple's rest place (her left, her right), or null where not found */
  readonly nipples: readonly [readonly [number, number, number] | null, readonly [number, number, number] | null];
}

export interface AccentFrame {
  /** the frame as the shader holds it: `ACCENT_FRAME_VEC4` vec4s (the layout under `F`) */
  readonly uniform: Float32Array;
  readonly unitsPerMetre: number;
  /** her trunk's middle at each of `TRUNK_TABLE` heights (forward of her hips' line, her units): also in `uniform` */
  readonly trunkMiddle: Float32Array;
}

/** How many vec4 the frame uniform holds. */
export const ACCENT_FRAME_VEC4 = 24;
/** vec4 per accent (the packed layout in `packAccents`). */
export const ACCENT_VEC4 = 6;

/** How many heights her trunk's middle is measured at (between `TRUNK_SPAN`'s ends). */
export const TRUNK_TABLE = 16;

/**
 * THE FRAME'S LAYOUT, vec4 by vec4 (`F.x` is its index). Her left leg and arm are the ones whose joints' x are over her
 * middle (accents.ts: "her left is the side her rest x is over her middle"), whatever the joints are named.
 */
const F = Object.freeze({
  base: 0, // mid x, facing, units a metre, hips' height
  trunk: 1, // hips' z, neck's height, trunk length (hips to neck), a leg's reach from its bone
  legL: 2, // hip xyz, knee's share of hip->ankle ; +1 knee xyz, - ; +2 ankle xyz, hip->ankle length
  legR: 5,
  armL: 8, // shoulder xyz, elbow's share of shoulder->wrist ; +1 elbow xyz, - ; +2 wrist xyz, shoulder->wrist length
  armR: 11,
  neck: 14, // neck base xyz, arms' middle x
  head: 15, // head joint xyz, neck->head length
  nipL: 16, // xyz, 1 if found
  nipR: 17,
  table: 18, // the trunk table's lowest and highest height, -, -
  middle: 19, // four vec4: her trunk's middle at the table's sixteen heights
  tune: 23, // `ACCENT_ZONE` and `ACCENT_REACH` numbers in her units (below)
});

/**
 * GAME TUNING, in shares of a part or of her trunk's length (on her: a trunk 0.583 of her units, hips to neck; a leg
 * 0.864, hip to ankle; an arm 0.536, shoulder to wrist).
 */
export const ACCENT_REACH = Object.freeze({
  /** a leg applies out to this far from its bone (of her leg's length; her thigh at its widest about 0.14, GDM's 0.24) */
  legRadius: 0.23,
  /** ...down to this far along it (past it her shin and foot are hers however far her toes reach: a foot is 0.2 long) */
  legReachTo: 0.55,
  /** and from this far above her hip joint (of her leg's length: the side of her hip), eased over 0.02 */
  legTop: -0.32,
  /** her arm's place goes on over her hand to this share of shoulder-to-wrist (her fingertips) */
  handEnd: 1.6,
  /** her trunk applies from this share of her trunk under her hip joints to this over the base of her neck */
  trunkLow: -0.28,
  trunkHigh: 1.16,
  /** low on her trunk (under `axisAlong` of it), a place nearer her trunk's middle than this (of her trunk) is between her legs */
  axisRadius: 0.13,
  axisAlong: 0.05,
  /** a neck place further than this from its line (of her trunk) is her shoulders, not her neck */
  neckRadius: 0.18,
  /** her neck applies from this share of neck-to-head under its base */
  neckLow: -0.35,
});

/**
 * WHERE HER ARM AND HER TRUNK BOTH APPLY (GAME TUNING on what is MEASURED in the header): her skin within `reach` of her
 * upper arm's bone (her arm's units: of her shoulder-to-wrist length) and under `along` down her arm -- the top of her
 * shoulder and the start of her armpit, where the limb flag's row runs. There an arm's shape (a shoulder cap) goes on
 * over her trunk's skin, and a trunk's shape (her chest) over her arm's, and neither ends on that row.
 */
export const ACCENT_ZONE = Object.freeze({ along: 0.16, alongEase: 0.03, reach: 0.19, reachEase: 0.04, pitAlong: 0.34, pitSide: 65, pitSideEase: 20, pitReach: 0.12 });

/** Her trunk's table: from `low` to `high` of her trunk's length about her hips (its along). */
const TRUNK_SPAN = Object.freeze({ low: -0.3, high: 1.2, near: 0.09, passes: 2 });

/** What a place far outside every part is given (her units: about 90 cm). */
export const ACCENT_OUT = 1;

const KIND_ID: Record<AccentKind, number> = { stripe: 0, ring: 1, panel: 2, cups: 3, piping: 4, twoTone: 5 };
const PART_ID: Record<AccentPart, number> = { leg: 0, arm: 1, trunk: 2, neck: 3 };
const EDGE_ID: Record<PipingEdge, number> = { neck: 0, sleeve: 1, hem: 2, waist: 3, leg: 4 };

// ------------------------------------------------------------------ the frame, measured on her

const sub = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const dot3 = (a: V3, b: V3): number => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];

export function accentFrame(input: AccentFrameInput): AccentFrame {
  const { rest: P, joints: J, facing, unitsPerMetre: U, limb } = input;
  const j = (name: string): V3 => { const p = J[name]; if (!p) throw new Error(`accentFrame: no joint ${name}`); return [p[0], p[1], p[2]]; };
  const hipA = j('hipL'), hipB = j('hipR');
  const mid = (hipA[0] + hipB[0]) / 2, hipY = (hipA[1] + hipB[1]) / 2, hipZ = (hipA[2] + hipB[2]) / 2;
  const neck = j('neck'), head = j('head'), neckY = neck[1], T = Math.max(1e-6, neckY - hipY);
  // her left: the side over her middle
  const legSides = hipA[0] >= mid ? ['L', 'R'] : ['R', 'L'];
  const armSides = j('shoulderL')[0] >= mid ? ['L', 'R'] : ['R', 'L'];
  const u = new Float32Array(ACCENT_FRAME_VEC4 * 4);
  const put = (i: number, a: number, b: number, c: number, d: number) => { u[i * 4] = a; u[i * 4 + 1] = b; u[i * 4 + 2] = c; u[i * 4 + 3] = d; };
  let legLength = 0, armLength = 0;
  legSides.forEach((s, k) => {
    const hip = j('hip' + s), knee = j('knee' + s), ankle = j('ankle' + s), line = sub(ankle, hip), l2 = dot3(line, line);
    const kneeAt = dot3(sub(knee, hip), line) / l2, len = Math.sqrt(l2), at = k === 0 ? F.legL : F.legR;
    put(at, hip[0], hip[1], hip[2], kneeAt); put(at + 1, knee[0], knee[1], knee[2], 0); put(at + 2, ankle[0], ankle[1], ankle[2], len);
    legLength += len / 2;
  });
  armSides.forEach((s, k) => {
    const sh = j('shoulder' + s), el = j('elbow' + s), wr = j('wrist' + s), line = sub(wr, sh), l2 = dot3(line, line);
    const elbowAt = dot3(sub(el, sh), line) / l2, len = Math.sqrt(l2), at = k === 0 ? F.armL : F.armR;
    put(at, sh[0], sh[1], sh[2], elbowAt); put(at + 1, el[0], el[1], el[2], 0); put(at + 2, wr[0], wr[1], wr[2], len);
    armLength += len / 2;
  });
  const armMid = (j('shoulderL')[0] + j('shoulderR')[0]) / 2;
  put(F.base, mid, facing, U, hipY);
  put(F.trunk, hipZ, neckY, T, ACCENT_REACH.legRadius * legLength);
  put(F.neck, neck[0], neck[1], neck[2], armMid);
  put(F.head, head[0], head[1], head[2], Math.hypot(head[0] - neck[0], head[1] - neck[1], head[2] - neck[2]));
  const nip = (k: 0 | 1, at: number) => { const n = input.nipples[k]; if (n) put(at, n[0], n[1], n[2], 1); else put(at, 0, 0, 0, 0); };
  // her left nipple is the one over her middle, whichever came first
  const [n0, n1] = input.nipples;
  if (n0 && n1 && n0[0] < n1[0]) { nip(1, F.nipL); nip(0, F.nipR); } else { nip(0, F.nipL); nip(1, F.nipR); }

  // ---- HER TRUNK'S MIDDLE AT EACH HEIGHT (GDM's "THE MIDDLE OF HER TRUNK", paintMask.ts): which way round her a place
  // is has to be measured round a line INSIDE her. Straight up from her hips that line runs out behind her upper back
  // (her shoulders sit forward of her hips) and at her neck behind it. So at each height: her back's skin near her middle
  // and from there forward by half her trunk's usual depth (the middle depth of all heights: neither her breasts nor her
  // belly drag it forward) -- or half her own depth there, where she is shallower than usual (her neck: else the front
  // of her neck read as behind her middle). Evened between heights.
  const yLow = hipY + TRUNK_SPAN.low * T, yHigh = hipY + TRUNK_SPAN.high * T, step = (yHigh - yLow) / (TRUNK_TABLE - 1);
  const back = new Float64Array(TRUNK_TABLE).fill(Infinity), front = new Float64Array(TRUNK_TABLE).fill(-Infinity);
  const near = TRUNK_SPAN.near * T;
  for (let v = 0; v < P.length / 3; v++) {
    if (limb[v] > 0.5) continue;
    const x = P[v * 3], y = P[v * 3 + 1];
    if (Math.abs(x - mid) > near) continue;
    const b = Math.round((y - yLow) / step);
    if (b < 0 || b >= TRUNK_TABLE || Math.abs(y - (yLow + b * step)) > step / 2) continue;
    const fwd = (P[v * 3 + 2] - hipZ) * facing;
    if (fwd < back[b]) back[b] = fwd;
    if (fwd > front[b]) front[b] = fwd;
  }
  const depths: number[] = [];
  for (let b = 0; b < TRUNK_TABLE; b++) {
    const along = (yLow + b * step - hipY) / T;
    if (along >= 0 && along <= 1 && Number.isFinite(back[b])) depths.push(front[b] - back[b]);
  }
  depths.sort((a, b) => a - b);
  const usual = depths.length ? depths[Math.floor(depths.length / 2)] : 0.5 * T;
  const middle = new Float32Array(TRUNK_TABLE);
  let last = NaN;
  for (let b = 0; b < TRUNK_TABLE; b++) {
    if (Number.isFinite(back[b])) last = back[b] + Math.min(usual, front[b] - back[b]) / 2;
    middle[b] = last;
  }
  let first = NaN;
  for (let b = TRUNK_TABLE - 1; b >= 0; b--) { if (Number.isFinite(middle[b])) first = middle[b]; else middle[b] = first; }
  for (let b = 0; b < TRUNK_TABLE; b++) if (!Number.isFinite(middle[b])) middle[b] = 0;
  for (let pass = 0; pass < TRUNK_SPAN.passes; pass++) {
    const was = Float32Array.from(middle);
    for (let b = 0; b < TRUNK_TABLE; b++) middle[b] = 0.25 * was[Math.max(0, b - 1)] + 0.5 * was[b] + 0.25 * was[Math.min(TRUNK_TABLE - 1, b + 1)];
  }
  put(F.table, yLow, yHigh, 0, 0);
  for (let k = 0; k < 4; k++) put(F.middle + k, middle[k * 4], middle[k * 4 + 1], middle[k * 4 + 2], middle[k * 4 + 3]);
  put(F.tune, ACCENT_ZONE.reach * armLength, ACCENT_ZONE.reachEase * armLength, ACCENT_REACH.axisRadius * T, ACCENT_REACH.neckRadius * T);
  return { uniform: u, unitsPerMetre: U, trunkMiddle: middle };
}

// ------------------------------------------------------------------ packing

/** Every accent packed for the shader, `ACCENT_VEC4` vec4 each (the layout in this file's GLSL and the lead's). */
export function packAccents(frame: AccentFrame, accents: readonly Accent[]): Float32Array {
  const out = new Float32Array(accents.length * ACCENT_VEC4 * 4), U = frame.unitsPerMetre, cm = U / 100, RAD = Math.PI / 180;
  accents.forEach((a, i) => {
    const o = i * ACCENT_VEC4 * 4, f = a.finish ?? {};
    const v = [
      KIND_ID[a.kind], PART_ID[a.part], a.sides === 'L' ? 1 : a.sides === 'R' ? 2 : 0, a.arms ? 1 : 0,
      a.around * RAD, a.aroundEnd * RAD, a.from, a.to,
      (a.widthCm / 2) * cm, a.cornerCm * cm, a.borderCm * cm, a.insetCm * cm,
      ...hexToLinear(a.colour), EDGE_ID[a.edge],
      ...(a.border ? hexToLinear(a.border) : [0, 0, 0]), a.border ? 1 : 0,
      f.gloss ?? -1, f.metal ?? -1, f.shimmer ?? -1, 0,
    ];
    for (let k = 0; k < v.length; k++) out[o + k] = v[k];
  });
  return out;
}

// ------------------------------------------------------------------ the arithmetic: GLSL, then its JS port
//
// GLSL ES 3.00 reserves `flat`, `half` and `sample`, and `round` is a built-in: none is a name here.
// The two blocks are written side by side, function for function and in the same order. Change one, change the other
// (`tests/accentShapes.test.ts` holds the GLSL's names and that what it calls is defined in it).

/** GLSL text: `uniform vec4 fabricAccentFrame[ACCENT_FRAME_VEC4];` and `fabricAccentDistance(a0, a1, a2, q, limb, across)`. */
export function accentGlsl(): string {
  return `
uniform vec4 fabricAccentFrame[${ACCENT_FRAME_VEC4}];
#define FABRIC_ACCENT_OUT ${ACCENT_OUT.toFixed(4)}
float fabricAccentSs(float a, float b, float x) { float t = clamp((x - a) / (b - a), 0.0, 1.0); return t * t * (3.0 - 2.0 * t); }
float fabricAccentTurn(float a, float b) { float d = mod(a - b + 3.14159265, 6.28318531); return d - 3.14159265; }
// her trunk's middle at height y: its table's sixteen heights, a straight line between each two
float fabricAccentMiddle(float y) {
  vec4 t = fabricAccentFrame[${F.table}];
  float f = clamp((y - t.x) / (t.y - t.x) * ${(TRUNK_TABLE - 1).toFixed(1)}, 0.0, ${(TRUNK_TABLE - 1).toFixed(1)});
  float m = 0.0;
  for (int k = 0; k < 4; k++) {
    vec4 c = fabricAccentFrame[${F.middle} + k];
    float i = float(k) * 4.0;
    m += c.x * max(0.0, 1.0 - abs(f - i)) + c.y * max(0.0, 1.0 - abs(f - i - 1.0)) + c.z * max(0.0, 1.0 - abs(f - i - 2.0)) + c.w * max(0.0, 1.0 - abs(f - i - 3.0));
  }
  return m;
}
// along her arm on the place's side: x along, yzw the bone's point beside it; and its outward sign, its length
vec4 fabricAccentArmAxis(vec3 q, out float outward, out float len, out vec3 dir) {
  vec4 B = fabricAccentFrame[${F.base}];
  bool left = q.x >= fabricAccentFrame[${F.neck}].w;
  vec4 s = left ? fabricAccentFrame[${F.armL}] : fabricAccentFrame[${F.armR}];
  vec4 e = left ? fabricAccentFrame[${F.armL + 1}] : fabricAccentFrame[${F.armR + 1}];
  vec4 w = left ? fabricAccentFrame[${F.armL + 2}] : fabricAccentFrame[${F.armR + 2}];
  outward = s.x >= B.x ? 1.0 : -1.0;
  len = w.w;
  vec3 line = w.xyz - s.xyz;
  float along = dot(q - s.xyz, line) / dot(line, line);
  vec3 axis = along <= s.w ? mix(s.xyz, e.xyz, max(0.0, along) / s.w) : mix(e.xyz, w.xyz, min(1.0, (along - s.w) / (1.0 - s.w)));
  dir = normalize(e.xyz - s.xyz);
  return vec4(along, axis);
}
// where her arm and her trunk both apply: the top of her shoulder and the start of her armpit
float fabricAccentZone(float along, float reach) {
  vec4 Z = fabricAccentFrame[${F.tune}];
  return (1.0 - fabricAccentSs(${(ACCENT_ZONE.along - ACCENT_ZONE.alongEase).toFixed(4)}, ${(ACCENT_ZONE.along + ACCENT_ZONE.alongEase).toFixed(4)}, along)) * (1.0 - fabricAccentSs(Z.x, Z.x + Z.y, reach));
}
// down into her armpit, her arm's inner side (trunk on arm: lim 1e3) and her side's skin within lim of her arm's bone
float fabricAccentPit(float along, vec3 fl, float outward, float lim) {
  float inner = abs(fabricAccentTurn(atan(fl.x * outward, fl.z * fabricAccentFrame[${F.base}].y + 1e-9), ${(-Math.PI / 2).toFixed(6)}));
  return (1.0 - fabricAccentSs(${(ACCENT_ZONE.pitAlong - ACCENT_ZONE.alongEase).toFixed(4)}, ${(ACCENT_ZONE.pitAlong + ACCENT_ZONE.alongEase).toFixed(4)}, along))
    * (1.0 - fabricAccentSs(${(ACCENT_ZONE.pitSide * Math.PI / 180).toFixed(6)}, ${((ACCENT_ZONE.pitSide + ACCENT_ZONE.pitSideEase) * Math.PI / 180).toFixed(6)}, inner))
    * (1.0 - fabricAccentSs(lim, lim * 1.25, length(fl)));
}
// a place on a part: along, around (radians), radius (her units), w (how much the part applies, 0..1); len its length
vec4 fabricAccentPlace(int part, vec3 q, float limb, out float len) {
  vec4 B = fabricAccentFrame[${F.base}];
  vec4 T = fabricAccentFrame[${F.trunk}];
  float armness = fabricAccentSs(0.4, 0.6, limb);
  if (part == 0) {
    bool left = q.x >= B.x;
    vec4 h = left ? fabricAccentFrame[${F.legL}] : fabricAccentFrame[${F.legR}];
    vec4 k = left ? fabricAccentFrame[${F.legL + 1}] : fabricAccentFrame[${F.legR + 1}];
    vec4 a = left ? fabricAccentFrame[${F.legL + 2}] : fabricAccentFrame[${F.legR + 2}];
    float outward = h.x >= B.x ? 1.0 : -1.0;
    vec3 line = a.xyz - h.xyz;
    float along = dot(q - h.xyz, line) / dot(line, line);
    vec3 axis = along <= h.w ? mix(h.xyz, k.xyz, along / h.w) : mix(k.xyz, a.xyz, (along - h.w) / (1.0 - h.w));
    float dx = (q.x - axis.x) * outward, dz = (q.z - axis.z) * B.y;
    float r = length(vec2(dx, dz));
    len = a.w;
    float w = (1.0 - armness) * max(1.0 - fabricAccentSs(T.w * 0.95, T.w * 1.05, r), fabricAccentSs(${ACCENT_REACH.legReachTo.toFixed(4)}, ${(ACCENT_REACH.legReachTo + 0.1).toFixed(4)}, along)) * fabricAccentSs(${(ACCENT_REACH.legTop - 0.02).toFixed(4)}, ${ACCENT_REACH.legTop.toFixed(4)}, along);
    return vec4(along, atan(dx, dz + 1e-9), r, w);
  }
  if (part == 1) {
    float outward; vec3 dir;
    vec4 at = fabricAccentArmAxis(q, outward, len, dir);
    vec3 off = q - at.yzw;
    vec3 fl = off - dir * dot(off, dir);
    float zone = max(fabricAccentZone(at.x, length(off)), fabricAccentPit(at.x, fl, outward, ${ACCENT_ZONE.pitReach.toFixed(4)} * len));
    float w = max(armness, zone) * (1.0 - fabricAccentSs(${(ACCENT_REACH.handEnd - 0.05).toFixed(4)}, ${ACCENT_REACH.handEnd.toFixed(4)}, at.x));
    return vec4(at.x, atan(fl.x * outward, fl.z * B.y + 1e-9), length(fl), w);
  }
  if (part == 2) {
    len = T.z;
    float along = (q.y - B.w) / T.z;
    float dx = abs(q.x - B.x), dz = (q.z - T.x) * B.y - fabricAccentMiddle(q.y);
    float r = length(vec2(dx, dz));
    float outward; vec3 dir; float alen;
    vec4 at = fabricAccentArmAxis(q, outward, alen, dir);
    vec3 off = q - at.yzw;
    vec3 fl = off - dir * dot(off, dir);
    float zone = max(fabricAccentZone(at.x, length(off)), fabricAccentPit(at.x, fl, outward, 1e3));
    vec4 Z = fabricAccentFrame[${F.tune}];
    float w = (1.0 - armness * (1.0 - zone))
      * fabricAccentSs(${(ACCENT_REACH.trunkLow - 0.03).toFixed(4)}, ${ACCENT_REACH.trunkLow.toFixed(4)}, along)
      * (1.0 - fabricAccentSs(${ACCENT_REACH.trunkHigh.toFixed(4)}, ${(ACCENT_REACH.trunkHigh + 0.03).toFixed(4)}, along))
      * max(fabricAccentSs(${ACCENT_REACH.axisAlong.toFixed(4)}, ${(ACCENT_REACH.axisAlong + 0.04).toFixed(4)}, along), fabricAccentSs(Z.z, Z.z * 1.15, r));
    return vec4(along, atan(dx, dz + 1e-9), r, w);
  }
  vec4 n = fabricAccentFrame[${F.neck}];
  vec4 hd = fabricAccentFrame[${F.head}];
  len = hd.w;
  vec3 line = hd.xyz - n.xyz;
  float along = dot(q - n.xyz, line) / dot(line, line);
  vec3 axis = n.xyz + line * along;
  float dx = abs(q.x - axis.x), dz = (q.z - axis.z) * B.y;
  float r = length(vec2(dx, dz));
  vec4 Z = fabricAccentFrame[${F.tune}];
  float w = (1.0 - armness) * fabricAccentSs(${(ACCENT_REACH.neckLow - 0.04).toFixed(4)}, ${ACCENT_REACH.neckLow.toFixed(4)}, along) * (1.0 - fabricAccentSs(Z.w, Z.w * 1.15, r));
  return vec4(along, atan(dx, dz + 1e-9), r, w);
}
// how far inside an accent's shape a rest place is (her units, + inside); piping is the lead's (its piece's edges)
float fabricAccentDistance(vec4 a0, vec4 a1, vec4 a2, vec3 q, float limb, float across) {
  int kind = int(a0.x + 0.5), part = int(a0.y + 0.5), sides = int(a0.z + 0.5);
  if (kind == 4) return -1e9;
  vec4 B = fabricAccentFrame[${F.base}];
  float len;
  vec4 p = fabricAccentPlace(kind == 3 || kind == 5 ? 2 : part, q, limb, len);
  float s = part == 2 || kind == 3 || kind == 5 ? across : 1.0;
  float d;
  if (kind == 0) {
    float span = max(1e-5, a1.w - a1.z);
    float al = clamp(p.x, min(a1.z, a1.w), max(a1.z, a1.w));
    float path = mix(a1.x, a1.y, (al - a1.z) / span);
    float slope = (a1.y - a1.x) * p.z * s / (span * len);
    float acr = fabricAccentTurn(p.y, path) * p.z * s / sqrt(1.0 + slope * slope);
    d = a2.x - length(vec2(acr, (p.x - al) * len));
  } else if (kind == 1) {
    d = a2.x - abs(p.x - a1.z) * len;
  } else if (kind == 2) {
    float halfLen = abs(a1.w - a1.z) * 0.5 * len;
    float down = abs(p.x - (a1.z + a1.w) * 0.5) * len;
    bool allRound = a1.y >= 3.1415;
    float halfW = allRound ? 1e3 : a1.y * p.z * s;
    float acr = allRound ? 0.0 : abs(fabricAccentTurn(p.y, a1.x)) * p.z * s;
    float c = min(a2.y, min(halfW, halfLen));
    vec2 b = vec2(acr - (halfW - c), down - (halfLen - c));
    d = c - (length(max(b, 0.0)) + min(max(b.x, b.y), 0.0));
  } else if (kind == 3) {
    vec4 nl = fabricAccentFrame[${F.nipL}];
    vec4 nr = fabricAccentFrame[${F.nipR}];
    float dl = nl.w > 0.5 ? length(q - nl.xyz) : 1e3;
    float dr = nr.w > 0.5 ? length(q - nr.xyz) : 1e3;
    d = 2.0 * a2.x - min(dl, dr);
  } else {
    d = (p.x - a1.z) * len;
    if (a0.w > 0.5) d = mix(d, FABRIC_ACCENT_OUT, fabricAccentSs(0.4, 0.6, limb));
  }
  if (kind != 5 || a0.w < 0.5) d = mix(-FABRIC_ACCENT_OUT, d, p.w);
  if (sides == 1) d = min(d, q.x - B.x);
  if (sides == 2) d = min(d, B.x - q.x);
  return d;
}
`;
}

// ---- the JS port, function for function

const ss = (a: number, b: number, x: number): number => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
/** GLSL's mod is x - y floor(x / y). */
const turn = (a: number, b: number): number => { const x = a - b + 3.14159265, y = 6.28318531; return x - y * Math.floor(x / y) - 3.14159265; };
const vec = (u: Float32Array, i: number): [number, number, number, number] => [u[i * 4], u[i * 4 + 1], u[i * 4 + 2], u[i * 4 + 3]];
const mix3 = (a: readonly number[], b: readonly number[], t: number): V3 => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
const len3 = (a: V3): number => Math.sqrt(dot3(a, a));
const smix = (a: number, b: number, t: number): number => a + (b - a) * t;

function middleAt(u: Float32Array, y: number): number {
  const t = vec(u, F.table), n = TRUNK_TABLE - 1;
  const f = Math.min(n, Math.max(0, ((y - t[0]) / (t[1] - t[0])) * n));
  let m = 0;
  for (let k = 0; k < 4; k++) {
    const c = vec(u, F.middle + k), i = k * 4;
    m += c[0] * Math.max(0, 1 - Math.abs(f - i)) + c[1] * Math.max(0, 1 - Math.abs(f - i - 1)) + c[2] * Math.max(0, 1 - Math.abs(f - i - 2)) + c[3] * Math.max(0, 1 - Math.abs(f - i - 3));
  }
  return m;
}

function armAxis(u: Float32Array, q: V3): { along: number; axis: V3; outward: number; len: number; dir: V3 } {
  const B = vec(u, F.base), left = q[0] >= vec(u, F.neck)[3];
  const s = vec(u, left ? F.armL : F.armR), e = vec(u, (left ? F.armL : F.armR) + 1), w = vec(u, (left ? F.armL : F.armR) + 2);
  const outward = s[0] >= B[0] ? 1 : -1, len = w[3];
  const line = sub([w[0], w[1], w[2]], [s[0], s[1], s[2]]);
  const along = dot3(sub(q, [s[0], s[1], s[2]]), line) / dot3(line, line);
  const axis = along <= s[3] ? mix3(s, e, Math.max(0, along) / s[3]) : mix3(e, w, Math.min(1, (along - s[3]) / (1 - s[3])));
  const d = sub([e[0], e[1], e[2]], [s[0], s[1], s[2]]), dl = len3(d) || 1;
  return { along, axis, outward, len, dir: [d[0] / dl, d[1] / dl, d[2] / dl] };
}

function zoneAt(u: Float32Array, along: number, reach: number): number {
  const Z = vec(u, F.tune);
  return (1 - ss(ACCENT_ZONE.along - ACCENT_ZONE.alongEase, ACCENT_ZONE.along + ACCENT_ZONE.alongEase, along)) * (1 - ss(Z[0], Z[0] + Z[1], reach));
}

function pitAt(u: Float32Array, along: number, fl: V3, outward: number, lim: number): number {
  const inner = Math.abs(turn(Math.atan2(fl[0] * outward, fl[2] * vec(u, F.base)[1] + 1e-9), -Math.PI / 2));
  return (1 - ss(ACCENT_ZONE.pitAlong - ACCENT_ZONE.alongEase, ACCENT_ZONE.pitAlong + ACCENT_ZONE.alongEase, along))
    * (1 - ss((ACCENT_ZONE.pitSide * Math.PI) / 180, ((ACCENT_ZONE.pitSide + ACCENT_ZONE.pitSideEase) * Math.PI) / 180, inner))
    * (1 - ss(lim, lim * 1.25, len3(fl)));
}

/** A place on a part: along, around (RADIANS), radius (her units), w (0..1), and the part's length. */
function placeOn(u: Float32Array, part: number, q: V3, limb: number): { along: number; around: number; radius: number; w: number; len: number } {
  const B = vec(u, F.base), T = vec(u, F.trunk), armness = ss(0.4, 0.6, limb);
  if (part === 0) {
    const left = q[0] >= B[0], at = left ? F.legL : F.legR;
    const h = vec(u, at), k = vec(u, at + 1), a = vec(u, at + 2);
    const outward = h[0] >= B[0] ? 1 : -1;
    const line = sub([a[0], a[1], a[2]], [h[0], h[1], h[2]]);
    const along = dot3(sub(q, [h[0], h[1], h[2]]), line) / dot3(line, line);
    const axis = along <= h[3] ? mix3(h, k, along / h[3]) : mix3(k, a, (along - h[3]) / (1 - h[3]));
    const dx = (q[0] - axis[0]) * outward, dz = (q[2] - axis[2]) * B[1], r = Math.hypot(dx, dz);
    const w = (1 - armness) * Math.max(1 - ss(T[3] * 0.95, T[3] * 1.05, r), ss(ACCENT_REACH.legReachTo, ACCENT_REACH.legReachTo + 0.1, along)) * ss(ACCENT_REACH.legTop - 0.02, ACCENT_REACH.legTop, along);
    return { along, around: Math.atan2(dx, dz + 1e-9), radius: r, w, len: a[3] };
  }
  if (part === 1) {
    const at = armAxis(u, q), off = sub(q, at.axis), o = dot3(off, at.dir);
    const fl: V3 = [off[0] - at.dir[0] * o, off[1] - at.dir[1] * o, off[2] - at.dir[2] * o];
    const zone = Math.max(zoneAt(u, at.along, len3(off)), pitAt(u, at.along, fl, at.outward, ACCENT_ZONE.pitReach * at.len));
    const w = Math.max(armness, zone) * (1 - ss(ACCENT_REACH.handEnd - 0.05, ACCENT_REACH.handEnd, at.along));
    return { along: at.along, around: Math.atan2(fl[0] * at.outward, fl[2] * B[1] + 1e-9), radius: len3(fl), w, len: at.len };
  }
  if (part === 2) {
    const along = (q[1] - B[3]) / T[2];
    const dx = Math.abs(q[0] - B[0]), dz = (q[2] - T[0]) * B[1] - middleAt(u, q[1]), r = Math.hypot(dx, dz);
    const at = armAxis(u, q), off = sub(q, at.axis), o = dot3(off, at.dir);
    const fl: V3 = [off[0] - at.dir[0] * o, off[1] - at.dir[1] * o, off[2] - at.dir[2] * o];
    const zone = Math.max(zoneAt(u, at.along, len3(off)), pitAt(u, at.along, fl, at.outward, 1e3));
    const Z = vec(u, F.tune);
    const w = (1 - armness * (1 - zone))
      * ss(ACCENT_REACH.trunkLow - 0.03, ACCENT_REACH.trunkLow, along)
      * (1 - ss(ACCENT_REACH.trunkHigh, ACCENT_REACH.trunkHigh + 0.03, along))
      * Math.max(ss(ACCENT_REACH.axisAlong, ACCENT_REACH.axisAlong + 0.04, along), ss(Z[2], Z[2] * 1.15, r));
    return { along, around: Math.atan2(dx, dz + 1e-9), radius: r, w, len: T[2] };
  }
  const n = vec(u, F.neck), hd = vec(u, F.head), Z = vec(u, F.tune);
  const line = sub([hd[0], hd[1], hd[2]], [n[0], n[1], n[2]]);
  const along = dot3(sub(q, [n[0], n[1], n[2]]), line) / dot3(line, line);
  const axis: V3 = [n[0] + line[0] * along, n[1] + line[1] * along, n[2] + line[2] * along];
  const dx = Math.abs(q[0] - axis[0]), dz = (q[2] - axis[2]) * B[1], r = Math.hypot(dx, dz);
  const w = (1 - armness) * ss(ACCENT_REACH.neckLow - 0.04, ACCENT_REACH.neckLow, along) * (1 - ss(Z[3], Z[3] * 1.15, r));
  return { along, around: Math.atan2(dx, dz + 1e-9), radius: r, w, len: hd[3] };
}

/** `fabricAccentDistance`, number for number, on an accent packed as the shader reads it (its first three vec4). */
function distancePacked(u: Float32Array, A: ArrayLike<number>, q: V3, limb: number, across: number): number {
  const kind = Math.round(A[0]), part = Math.round(A[1]), sides = Math.round(A[2]);
  if (kind === 4) return -1e9;
  const B = vec(u, F.base);
  const p = placeOn(u, kind === 3 || kind === 5 ? 2 : part, q, limb), len = p.len;
  const s = part === 2 || kind === 3 || kind === 5 ? across : 1;
  const [ar0, ar1, from, to] = [A[4], A[5], A[6], A[7]], half = A[8], corner = A[9];
  let d: number;
  if (kind === 0) {
    const span = Math.max(1e-5, to - from);
    const al = Math.min(Math.max(from, to), Math.max(Math.min(from, to), p.along));
    const path = smix(ar0, ar1, (al - from) / span);
    const slope = ((ar1 - ar0) * p.radius * s) / (span * len);
    const acr = (turn(p.around, path) * p.radius * s) / Math.sqrt(1 + slope * slope);
    d = half - Math.hypot(acr, (p.along - al) * len);
  } else if (kind === 1) {
    d = half - Math.abs(p.along - from) * len;
  } else if (kind === 2) {
    const halfLen = Math.abs(to - from) * 0.5 * len, down = Math.abs(p.along - (from + to) * 0.5) * len;
    const allRound = ar1 >= 3.1415;
    const halfW = allRound ? 1e3 : ar1 * p.radius * s;
    const acr = allRound ? 0 : Math.abs(turn(p.around, ar0)) * p.radius * s;
    const c = Math.min(corner, Math.min(halfW, halfLen));
    const bx = acr - (halfW - c), by = down - (halfLen - c);
    d = c - (Math.hypot(Math.max(bx, 0), Math.max(by, 0)) + Math.min(Math.max(bx, by), 0));
  } else if (kind === 3) {
    const nl = vec(u, F.nipL), nr = vec(u, F.nipR);
    const dl = nl[3] > 0.5 ? len3(sub(q, [nl[0], nl[1], nl[2]])) : 1e3, dr = nr[3] > 0.5 ? len3(sub(q, [nr[0], nr[1], nr[2]])) : 1e3;
    d = 2 * half - Math.min(dl, dr);
  } else {
    d = (p.along - from) * len;
    if (A[3] > 0.5) d = smix(d, ACCENT_OUT, ss(0.4, 0.6, limb));
  }
  if (kind !== 5 || A[3] < 0.5) d = smix(-ACCENT_OUT, d, p.w);
  if (sides === 1) d = Math.min(d, q[0] - B[0]);
  if (sides === 2) d = Math.min(d, B[0] - q[0]);
  return d;
}

// ------------------------------------------------------------------ the CPU's answers

/** A pixel's place on a part: along, around (DEGREES, as accents.ts defines), radius (her units); ok false where the part does not apply. */
export function accentPlace(frame: AccentFrame, part: AccentPart, x: number, y: number, z: number, limb: number): { along: number; around: number; radius: number; ok: boolean } {
  const p = placeOn(frame.uniform, PART_ID[part], [x, y, z], limb);
  return { along: p.along, around: (p.around * 180) / Math.PI, radius: p.radius, ok: p.w > 0.5 };
}

/**
 * SIGNED distance to the accent's shape at a rest place, her mesh's units, + inside, 0 on its edge (piping: -1e9, the
 * lead draws it from its piece's own edges). `across`: how much longer her skin is across her than at rest there;
 * a trunk shape's distances ROUND her are multiplied by it, so a stripe keeps its real width on a stretched belly.
 */
export function accentDistance(frame: AccentFrame, a: Accent, x: number, y: number, z: number, limb: number, across = 1): number {
  return distancePacked(frame.uniform, packAccents(frame, [a]), [x, y, z], limb, across);
}
