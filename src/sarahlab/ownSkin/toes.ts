/**
 * HER TOES FOUND ON HER, AND CUT APART (Joshua, 2026-12-21, of five toes or one piece: "5 and if we can rig the toes that would be
 * cool"). Her body file's toes are one surface: each lies against the next, and between them her skin runs down a groove over
 * them and up the next, and under them the same -- a slice across her toes is ONE outline (MEASURED: one piece in every slice
 * from her toes' joint to her big toe's tip, both feet). One bone carries them all (Bone_011, Bone_006). So, as her fingers are
 * (actor/fingerSplit.ts), each toe is found and cut from the next, and the hole each is left with is closed: its side where it
 * pressed against its neighbour.
 *
 *  - HER FOOT'S FRAME: from her toes' joint, her foot's way (her ankle to her toes' joint, level) and across it outward
 *    (`ToeFrame`).
 *  - EACH TOE'S TIP from her foot's front outline: the furthest along at each millimetre across, her big toe its furthest, and
 *    each next toe begins where that outline turns sharply forward again (its kink: the furthest-along of two millimetres
 *    either side, less twice its own, `OWN_TOE_FIND.kink`, the four strongest past her big toe's tip 7 mm and more apart).
 *    MEASURED 2026-12-21, her left foot: tips across -14, 9, 19, 33, 44 mm and 87, 67, 53, 38, 22 mm along; her right
 *    -7, 13, 28, 40, 52 and 87, 66, 52, 37, 21 (her feet are not mirror images of each other about her toes' joints).
 *  - EACH TOE'S MIDDLE, traced back from its tip slice by slice square to her foot's way: each slice's outline points go to the
 *    nearest toe's middle as traced so far, and a toe's middle is the middle of its own points' extent (across, up), half way
 *    to where it was; then a straight line and a bend (a quadratic in her foot's way) fitted to them, from its web on.
 *  - WHERE EACH TWO COME APART (`webs`): in each slice, the outline between the two toes' middles -- its top's lowest and its
 *    bottom's highest in the middle half between them -- against the thinner toe: the BRIDGE the two are joined by. It is
 *    thinnest a little past where they come apart (the valley between their bases) and thick again behind it; a web is where,
 *    going back from its thinnest, the bridge is `OWN_TOE_FIND.bridge` of the thinner toe again. MEASURED 2026-12-21 (her left
 *    foot, mm along from her toes' joint): big toe and second 35, second and third 29, third and fourth 13, fourth and fifth 3
 *    -- where the grooves on top of her foot end (her skin's sharpest folds, pictured).
 *    THE BRIDGE AT 0.7 OF THE THINNER TOE (2026-12-21; it was 0.8): her third and fourth toes' bridge is thinnest (0.52) 23 mm
 *    along and rises slowly behind it -- 0.72 at 12 mm, 0.79 at 6 -- the shallow groove between her foot's bones, and at 0.8 their
 *    web was 4 mm along on her left and 8 on her right, her fourth toe cut from her foot 10 mm deeper than the groove on top of her
 *    foot ends (pictured, from above): its first ring's inner side 4 mm inside her skin and the web between it and her third toe a
 *    sheet 16 mm long standing in their cleft, a fin (MEASURED). At 0.7: 36, 28, 14, 10 on her left and 36, 28, 16, 14 on her
 *    right; the other pairs' as at 0.8 (their bridges rise steeply behind their thinnest).
 *  - CUT APART (`splitToes`): her joins (triangles with corners on two toes, actor/fingerSplit.ts) taken out past each two
 *    toes' web, and each toe's hole closed along it.
 * Pure.
 */
import { FINGER_SPLIT, splitFingers, type FingerSplit } from '../../actor/fingerSplit';

export type V3 = [number, number, number];

/** GAME TUNING (metres) but where MEASURED. `kink`: the least a toe's start bends her front outline; `apart` the least between
 *  two toes' starts; `step` her slices; `claim` how far from a toe's middle a slice's point may be and still be its; `bridge`
 *  a web's bridge against the thinner toe; `before` how far behind its web a toe's line starts; `reach` how far from a toe's
 *  line her skin may be its (a toe of the middle width: the others' by their width); `foot` her foot's points (out from her middle, up to). */
export const OWN_TOE_FIND = Object.freeze({ kink: 0.0015, apart: 0.007, step: 0.002, claim: 0.03, bridge: 0.7, before: 0.008, reach: 0.02, footOut: 0.03, footUp: 0.08 });

export interface ToeFrame { readonly origin: V3; readonly way: V3; readonly across: V3; readonly side: number }
export interface HerToe {
  /** its tip: her skin's furthest point along her foot within its front */
  readonly tip: V3;
  /** its middle line from its web (less `before`) to near its tip, then its tip (rest metres) */
  readonly line: readonly V3[];
  /** how far along her foot (metres from her toes' joint) its web on each side is: the nearer the root of the two */
  readonly root: number;
  /** its width across her foot and its thickness, at the middle of its free length (metres) */
  readonly width: number; readonly thick: number;
}
export interface HerToes {
  readonly frame: ToeFrame;
  /** her big toe first, her little toe last */
  readonly toes: readonly HerToe[];
  /** where each two neighbours come apart (metres along her foot from her toes' joint): big and second, ..., fourth and fifth */
  readonly webs: readonly number[];
  /** which toe a place on her foot is (0 her big toe .. 4 her little toe), by the partings of its slice; -1 none */
  readonly ownerAt: (p: readonly number[]) => number;
  /** toe `k`'s room across her foot at a place: between its partings from its neighbours at that place's height (metres across
   *  her foot from her toes' joint; -Infinity / Infinity where it has no neighbour there) */
  readonly roomAt: (k: number, p: readonly number[]) => { readonly lo: number; readonly hi: number };
}

const sub = (a: readonly number[], b: readonly number[]): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const dot = (a: readonly number[], b: readonly number[]) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];

/** Her foot's frame: from her toes' joint, her foot's way (her ankle to it, level) and across it, outward (`side` +1 her left). */
export function toeFrame(joint: readonly number[], ankle: readonly number[], side: number): ToeFrame {
  const f = [joint[0] - ankle[0], 0, joint[2] - ankle[2]], l = Math.hypot(f[0], f[2]) || 1, way: V3 = [f[0] / l, 0, f[2] / l];
  return { origin: [joint[0], joint[1], joint[2]], way, across: [way[2] * side, 0, -way[0] * side], side };
}

/** Her five toes on one foot (`findToes`). `pos` her points at rest (metres), `index` her triangles. */
export function findToes(pos: ArrayLike<number>, index: ArrayLike<number>, frame: ToeFrame, o = OWN_TOE_FIND): HerToes {
  const { origin: J, way, across, side } = frame;
  const A = (i: number) => (pos[i * 3] - J[0]) * way[0] + (pos[i * 3 + 2] - J[2]) * way[2];
  const C = (i: number) => (pos[i * 3] - J[0]) * across[0] + (pos[i * 3 + 2] - J[2]) * across[2];
  const inFoot = (i: number) => pos[i * 3] * side > o.footOut && pos[i * 3 + 1] < o.footUp;
  const tris: number[] = [];
  for (let t = 0; t < index.length / 3; t++) if (inFoot(index[t * 3]) && inFoot(index[t * 3 + 1]) && inFoot(index[t * 3 + 2])) tris.push(index[t * 3], index[t * 3 + 1], index[t * 3 + 2]);
  const world = (c: number, a: number, y: number): V3 => [J[0] + c * across[0] + a * way[0], y, J[2] + c * across[2] + a * way[2]];
  // her front outline, a millimetre at a time
  const front = new Map<number, { a: number; i: number }>();
  for (const i of tris) { const k = Math.round(C(i) * 1000), a = A(i), f = front.get(k); if (!f || a > f.a) front.set(k, { a, i }); }
  const ks = [...front.keys()].sort((x, y) => x - y), fa = (k: number) => front.get(k)?.a ?? -1;
  let big = ks[0]; for (const k of ks) if (fa(k) > fa(big)) big = k;
  const kink = (k: number) => fa(k - 2) - 2 * fa(k) + fa(k + 2);
  const cand = ks.filter((k) => k > big + o.apart * 1000 && front.has(k - 2) && front.has(k + 2) && kink(k) > o.kink && kink(k) >= kink(k - 1) && kink(k) >= kink(k + 1)).sort((x, y) => kink(y) - kink(x));
  const starts: number[] = [];
  for (const k of cand) if (starts.length < 4 && starts.every((q) => Math.abs(q - k) >= o.apart * 1000)) starts.push(k);
  if (starts.length < 4) throw new Error(`findToes: her foot's front outline turned forward ${starts.length} times past her big toe, not 4`);
  starts.sort((x, y) => x - y);
  const spans = [[ks[0], starts[0] - 1], [starts[0], starts[1] - 1], [starts[1], starts[2] - 1], [starts[2], starts[3] - 1], [starts[3], ks[ks.length - 1]]];
  const tips = spans.map(([lo, hi]) => { let best = lo; for (let k = lo; k <= hi; k++) if (fa(k) > fa(best)) best = k; const i = front.get(best)!.i; return { a: fa(best), c: C(i), y: pos[i * 3 + 1], i, lo: lo / 1000, hi: hi / 1000 }; });

  // each slice's outline
  const slice = (s: number) => {
    const out: [number, number][] = [];
    for (let t = 0; t < tris.length; t += 3) {
      const v = [tris[t], tris[t + 1], tris[t + 2]], d = v.map((i) => A(i) - s);
      for (let k = 0; k < 3; k++) { const a = v[k], c = v[(k + 1) % 3], da = d[k], dc = d[(k + 1) % 3]; if ((da < 0) !== (dc < 0)) { const u = da / (da - dc); out.push([C(a) + u * (C(c) - C(a)), pos[a * 3 + 1] + u * (pos[c * 3 + 1] - pos[a * 3 + 1])]); } }
    }
    return out;
  };
  // (which toe a place in a slice is: between its partings from its neighbours -- over a parting's middle height its groove
  // over them, under it its groove under them -- and within `claim` of its middle)
  const toeOf = (sl: { act: number[]; cur: { c: number; y: number }[]; top: Map<number, { c: number; y: number }>; bot: Map<number, { c: number; y: number }> }, c: number, y: number): number => {
    for (let i = 0; i < sl.act.length; i++) {
      const k = sl.act[i], left = i > 0 ? sl.act[i - 1] : -1, right = i + 1 < sl.act.length ? k : -1;
      if (left >= 0) { const T = sl.top.get(left)!, B = sl.bot.get(left)!, q = y > (T.y + B.y) / 2 ? T : B; if (c < q.c) continue; }
      if (right >= 0) { const T = sl.top.get(right)!, B = sl.bot.get(right)!, q = y > (T.y + B.y) / 2 ? T : B; if (c > q.c) continue; }
      // (a neighbour not yet begun in this slice -- the slices past its tip, its tip's end within a slice of it -- parts it at
      // the edge of their spans along her foot's front, the place past that the neighbour's: claimed by distance alone, her big
      // toe took the end of her second toe's tip and the skin under it, a tab of it cut off her second toe and closed round --
      // pictured)
      const near = (j: number) => (Math.hypot(c - sl.cur[j].c, y - sl.cur[j].y) <= o.claim ? j : -1);
      if (left < 0 && k > 0 && !sl.act.includes(k - 1) && c < tips[k].lo) return near(k - 1);
      if (right < 0 && k < tips.length - 1 && !sl.act.includes(k + 1) && c > tips[k].hi) return near(k + 1);
      return Math.hypot(c - sl.cur[k].c, y - sl.cur[k].y) <= o.claim ? k : -1;
    }
    return -1;
  };
  // each toe traced back from its tip: in each slice each two neighbours parted at their groove over them (the lowest of the
  // outline's top in the middle of the way between their middles) and under them (the highest of its bottom), each toe's own
  // points those between its two partings, its middle the middle of their extent (half way to where it was); the bridge between
  // each two, from the groove over them to the groove under them, against the thinner toe. (Parted at half way between their
  // middles instead -- by distance alone, or by distance over each toe's girth -- her second toe took the side of her big toe
  // that lay against it, or her big toe took her second toe: MEASURED, their middles 5 mm off and 13 mm off.)
  const mids: { s: number; c: number; y: number; w: number; t: number }[][] = tips.map(() => []);
  const cur = tips.map((t, k) => ({ c: k === 0 ? t.c : (t.lo + t.hi) / 2, y: t.y }));
  const bridges: { s: number; r: number }[][] = [[], [], [], []];
  const sliceAt: { s: number; act: number[]; cur: { c: number; y: number }[]; top: Map<number, { c: number; y: number }>; bot: Map<number, { c: number; y: number }> }[] = [];
  const sTop = Math.max(...tips.map((t) => t.a)) - o.step / 2;
  for (let s = sTop; s > -0.03; s -= o.step) {
    const pts = slice(s), on = tips.map((t) => t.a - 0.0005 > s), act = tips.map((_, k) => k).filter((k) => on[k]);
    if (!act.length) { sliceAt.push({ s, act, cur: cur.map((q) => ({ ...q })), top: new Map(), bot: new Map() }); continue; }
    // (each neighbouring pair's partings over and under them)
    const partTop = new Map<number, { c: number; y: number }>(), partBot = new Map<number, { c: number; y: number }>();
    for (let i = 0; i + 1 < act.length; i++) {
      const a = act[i], b = act[i + 1], lo = Math.min(cur[a].c, cur[b].c), hi = Math.max(cur[a].c, cur[b].c), m = 0.2 * (hi - lo);
      const between = pts.filter((p) => p[0] > lo + m && p[0] < hi - m), yMid = (cur[a].y + cur[b].y) / 2;
      const tops = between.filter((p) => p[1] > yMid), bots = between.filter((p) => p[1] <= yMid);
      const top = tops.reduce((x, p) => (!x || p[1] < x[1] ? p : x), null as [number, number] | null), bot = bots.reduce((x, p) => (!x || p[1] > x[1] ? p : x), null as [number, number] | null);
      const midC = (lo + hi) / 2;
      partTop.set(a, { c: top ? top[0] : midC, y: top ? top[1] : yMid }); partBot.set(a, { c: bot ? bot[0] : midC, y: bot ? bot[1] : yMid });
    }
    const here = { s, act, cur: cur.map((q) => ({ ...q })), top: partTop, bot: partBot };
    sliceAt.push(here);
    act.forEach((k) => {
      const own = pts.filter((p) => toeOf(here, p[0], p[1]) === k);
      if (own.length < 4) return;
      const xs = own.map((p) => p[0]), ys = own.map((p) => p[1]);
      const c = (Math.min(...xs) + Math.max(...xs)) / 2, top = Math.max(...ys), bot = Math.min(...ys);
      mids[k].push({ s, c, y: (top + bot) / 2, w: Math.max(...xs) - Math.min(...xs), t: top - bot });
      cur[k] = { c: 0.5 * cur[k].c + 0.5 * c, y: 0.5 * cur[k].y + 0.5 * (top + bot) / 2 };
    });
    for (let i = 0; i + 1 < act.length; i++) {
      const a = act[i], b = act[i + 1]; if (b !== a + 1 || !mids[a].length || !mids[b].length) continue;
      const thin = Math.min(mids[a][mids[a].length - 1].t, mids[b][mids[b].length - 1].t);
      bridges[a].push({ s, r: (partTop.get(a)!.y - partBot.get(a)!.y) / thin });
    }
  }
  // each web: going back from the bridge's thinnest (evened over three slices), where it is `bridge` of the thinner toe again
  const webs = bridges.map((row, k) => {
    if (row.length < 3) throw new Error(`findToes: her toes ${k} and ${k + 1} were not found side by side`);
    const r = row.map((_, i) => { const w = row.slice(Math.max(0, i - 1), i + 2).map((x) => x.r).sort((x, y) => x - y); return w[w.length >> 1]; });
    let m = 0; for (let i = 1; i < r.length; i++) if (r[i] < r[m]) m = i;
    let i = m; while (i < r.length - 1 && r[i] < o.bridge) i++;
    if (typeof process !== 'undefined' && process.env?.OWN_DEBUG_WEBS) console.log(`webs ${k}/${k + 1}: ${row.map((x, j) => `${(x.s * 1000).toFixed(0)}:${r[j].toFixed(2)}`).join(' ')} -> ${(row[i].s * 1000).toFixed(1)}`);
    return row[i].s;
  });
  // each toe's middle line: a bend fitted to its middles from its web (the nearer its root of its two) to 3 mm before its tip
  const toes = tips.map((tip, k) => {
    const root = Math.min(k > 0 ? webs[k - 1] : Infinity, k < 4 ? webs[k] : Infinity), from = root - o.before;
    const ms = mids[k].filter((m) => m.s >= from && m.s <= tip.a - 0.003);
    if (ms.length < 4) throw new Error(`findToes: her toe ${k} has ${ms.length} slices from its web to its tip`);
    const fit = (val: (m: (typeof ms)[number]) => number) => quadratic(ms.map((m) => m.s), ms.map(val));
    const fc = fit((m) => m.c), fy = fit((m) => m.y), at = (s: number) => world(fc(s), s, fy(s));
    const line: V3[] = [];
    const end = tip.a - 0.003, n = Math.max(2, Math.ceil((end - from) / 0.004));
    for (let j = 0; j <= n; j++) line.push(at(from + ((end - from) * j) / n));
    line.push([pos[tip.i * 3], pos[tip.i * 3 + 1], pos[tip.i * 3 + 2]]);
    const half = ms.reduce((b, m) => (Math.abs(m.s - (root + tip.a) / 2) < Math.abs(b.s - (root + tip.a) / 2) ? m : b), ms[0]);
    return { tip: [pos[tip.i * 3], pos[tip.i * 3 + 1], pos[tip.i * 3 + 2]] as V3, line, root, width: half.w, thick: half.t };
  });
  // which toe each of her points is: by its slice's partings, from its toe's line's start on
  const ownerAt = (p: readonly number[]): number => {
    const a = (p[0] - J[0]) * way[0] + (p[2] - J[2]) * way[2], c = (p[0] - J[0]) * across[0] + (p[2] - J[2]) * across[2];
    const i = Math.round((sTop - a) / o.step); if (i < 0 || i >= sliceAt.length) return -1;
    const k = toeOf(sliceAt[i], c, p[1]); return k >= 0 && a >= toes[k].root - o.before ? k : -1;
  };
  const roomAt = (k: number, p: readonly number[]) => {
    const a = (p[0] - J[0]) * way[0] + (p[2] - J[2]) * way[2], y = p[1];
    const i = Math.max(0, Math.min(sliceAt.length - 1, Math.round((sTop - a) / o.step))), sl = sliceAt[i];
    const cut = (pair: number) => { const T = sl.top.get(pair), B = sl.bot.get(pair); if (!T || !B) return null; const t = Math.max(0, Math.min(1, (y - B.y) / ((T.y - B.y) || 1e-9))); return B.c + (T.c - B.c) * t; };
    const lo = k > 0 && sl.act.includes(k - 1) && sl.act.includes(k) ? cut(k - 1) : null, hi = k < tips.length - 1 && sl.act.includes(k + 1) && sl.act.includes(k) ? cut(k) : null;
    return { lo: lo ?? -Infinity, hi: hi ?? Infinity };
  };
  return { frame, toes, webs, ownerAt, roomAt };
}

/** A least-squares quadratic through (x, y) pairs, as a function. */
function quadratic(xs: readonly number[], ys: readonly number[]): (x: number) => number {
  const n = xs.length, x0 = xs.reduce((a, b) => a + b, 0) / n;
  const S = [0, 0, 0, 0, 0], T = [0, 0, 0];
  for (let i = 0; i < n; i++) { const x = xs[i] - x0; let p = 1; for (let k = 0; k < 5; k++) { S[k] += p; if (k < 3) T[k] += p * ys[i]; p *= x; } }
  const M = [[S[0], S[1], S[2]], [S[1], S[2], S[3]], [S[2], S[3], S[4]]], det = (m: number[][]) => m[0][0] * (m[1][1] * m[2][2] - m[1][2] * m[2][1]) - m[0][1] * (m[1][0] * m[2][2] - m[1][2] * m[2][0]) + m[0][2] * (m[1][0] * m[2][1] - m[1][1] * m[2][0]);
  const D = det(M);
  if (Math.abs(D) < 1e-30) { const mean = ys.reduce((a, b) => a + b, 0) / n; return () => mean; }
  const c = [0, 1, 2].map((j) => det(M.map((row, i) => row.map((v, k) => (k === j ? T[i] : v)))) / D);
  return (x: number) => { const d = x - x0; return c[0] + c[1] * d + c[2] * d * d; };
}

/**
 * Her toes cut apart (`findToes` for each foot): her joins taken out past each two toes' web (actor/fingerSplit.ts, with each
 * pair's web its own, `cutHere`), and each toe's hole closed along it. The toes are the split's fingers, her left foot's five
 * then her right's.
 */
export function splitToes(pos: ArrayLike<number>, index: ArrayLike<number>, feet: readonly HerToes[], nrm?: ArrayLike<number>, o = OWN_TOE_FIND): FingerSplit {
  const lines = feet.flatMap((f) => f.toes.map((t) => t.line));
  const along = (foot: HerToes, i: number) => dot(sub([pos[i * 3], pos[i * 3 + 1], pos[i * 3 + 2]], foot.frame.origin), foot.frame.way);
  const Pn = (i: number) => [pos[i * 3], pos[i * 3 + 1], pos[i * 3 + 2]];
  return splitFingers(pos, index, lines, { ...FINGER_SPLIT, reach: o.reach, web: -Infinity }, nrm, {
    // (each of her points is the toe its slice's partings say: `findToes`)
    ownerOf: (i) => { for (let f = 0; f < feet.length; f++) { const k = feet[f].ownerAt(Pn(i)); if (k >= 0) return f * 5 + k; } return -1; },
    cutHere: (corners, a, b) => {
      const fa = Math.floor(a / 5), fb = Math.floor(b / 5);
      if (fa !== fb || b - a !== 1) return false;
      const foot = feet[fa], web = foot.webs[a % 5];
      return Math.max(...corners.map((i) => along(foot, i))) > web;
    },
  });
}

/** Where along a bent line a length `s` is: its place and its way there. */
function lineAt(line: readonly V3[], s: number): { q: V3; u: V3 } {
  let run = 0;
  for (let k = 0; k + 1 < line.length; k++) {
    const ab = sub(line[k + 1], line[k]), len = Math.hypot(ab[0], ab[1], ab[2]) || 1e-12;
    if (s <= run + len || k + 2 === line.length) { const t = Math.max(0, Math.min(1, (s - run) / len)); return { q: [line[k][0] + ab[0] * t, line[k][1] + ab[1] * t, line[k][2] + ab[2] * t], u: [ab[0] / len, ab[1] / len, ab[2] / len] }; }
    run += len;
  }
  return { q: line[0], u: [0, 0, 1] };
}

/** GAME TUNING (metres): a toe's slices for its round shape, and how far short of its tip its shape is not used (its tip is
 *  round of itself). */
export const OWN_TOE_SHAPE = Object.freeze({ slice: 0.002, tipClear: 0.004, gap: 0.0003 });

/**
 * EACH TOE'S ROUND SHAPE, for its cut side to be closed round (actor/fingerFillShape.ts `roundFills`): slice by slice along its
 * line, the extent of its own points up and across it (an ellipse round the middle of that extent). Closed straight across, a
 * toe's side where it pressed against the next is flat from the groove over it to the groove under it; round, its side is the
 * ellipse through its own extent, which reaches the plane it pressed on at the middle of its side and no further (its line is
 * the middle of its own points across, groove to groove: `findToes`). `place(f, p)`: where a point at rest lies round toe f
 * (the split's fingers: her left foot's five, then her right's), or null where its shape is not known.
 */
export function toeShapes(pos: ArrayLike<number>, owner: ArrayLike<number>, feet: readonly HerToes[], o = OWN_TOE_SHAPE): (f: number, p: V3) => V3 | null {
  const lines = feet.flatMap((ft) => ft.toes.map((t) => t.line));
  const lengths = lines.map((l) => { let s = 0; for (let k = 1; k < l.length; k++) s += Math.hypot(...sub(l[k], l[k - 1])); return s; });
  const frameAt = (f: number, p: V3) => {
    const r = alongLineOf(p, lines[f]), { u } = lineAt(lines[f], r.s);
    const up0: V3 = [0, 1, 0], D = unit(sub(up0, scale(u, dot(up0, u)))), A = cross(u, D);
    return { s: r.s, q: r.q, D, A };
  };
  // each toe's slices: the extent of its own points up (D) and across (A) its line
  const bins = lines.map(() => new Map<number, [number, number, number, number]>());
  for (let i = 0; i < owner.length; i++) {
    const f = owner[i]; if (f < 0 || f >= lines.length) continue;
    const p: V3 = [pos[i * 3], pos[i * 3 + 1], pos[i * 3 + 2]], fr = frameAt(f, p), d = sub(p, fr.q), x = dot(d, fr.D), y = dot(d, fr.A), k = Math.floor(fr.s / o.slice);
    const b = bins[f].get(k) ?? [Infinity, -Infinity, Infinity, -Infinity]; b[0] = Math.min(b[0], x); b[1] = Math.max(b[1], x); b[2] = Math.min(b[2], y); b[3] = Math.max(b[3], y); bins[f].set(k, b);
  }
  return (f: number, p: V3): V3 | null => {
    if (f < 0 || f >= lines.length) return null;
    const fr = frameAt(f, p);
    if (fr.s <= 0 || fr.s > lengths[f] - o.tipClear) return null;
    const b = bins[f].get(Math.floor(fr.s / o.slice));
    if (!b || !(b[1] > b[0]) || !(b[3] > b[2])) return null;
    const cx = (b[0] + b[1]) / 2, cy = (b[2] + b[3]) / 2, ax = (b[1] - b[0]) / 2, ay = (b[3] - b[2]) / 2;
    const d = sub(p, fr.q), x = dot(d, fr.D) - cx, y = dot(d, fr.A) - cy, th = Math.atan2(y / ay, x / ax);
    const q = add(add(fr.q, fr.D, cx + ax * Math.cos(th)), fr.A, cy + ay * Math.sin(th));
    // (kept on its own side of its partings from its neighbours, `gap` off them: rounded by its own points alone, each toe's
    // closed side stood into the next toe's, and our toes laid on them went through one another -- pictured)
    const foot = feet[Math.floor(f / 5)], F = foot.frame, room = foot.roomAt(f % 5, q), c = (q[0] - F.origin[0]) * F.across[0] + (q[2] - F.origin[2]) * F.across[2];
    const to = Math.min(Math.max(c, room.lo + o.gap), room.hi - o.gap);
    return to === c || !(room.hi - room.lo > 2 * o.gap) ? q : add(q, F.across, to - c);
  };
}
const scale = (a: readonly number[], k: number): V3 => [a[0] * k, a[1] * k, a[2] * k];
const add = (a: readonly number[], b: readonly number[], k = 1): V3 => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
const cross = (a: readonly number[], b: readonly number[]): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const unit = (a: readonly number[]): V3 => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
function alongLineOf(p: V3, line: readonly V3[]): { s: number; q: V3 } {
  let best = Infinity, at = 0, run = 0, q: V3 = line[0];
  for (let k = 0; k + 1 < line.length; k++) {
    const ab = sub(line[k + 1], line[k]), ap = sub(p, line[k]), L2 = dot(ab, ab), len = Math.sqrt(L2), t = L2 > 0 ? Math.min(1, Math.max(0, dot(ap, ab) / L2)) : 0;
    const d = Math.hypot(ap[0] - ab[0] * t, ap[1] - ab[1] * t, ap[2] - ab[2] * t);
    if (d < best) { best = d; at = run + t * len; q = [line[k][0] + ab[0] * t, line[k][1] + ab[1] * t, line[k][2] + ab[2] * t]; }
    run += len;
  }
  return { s: at, q };
}
