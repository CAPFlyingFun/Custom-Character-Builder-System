/**
 * A SKIRT'S BELT (Joshua, 2026-12-03, of the skirts' tops: "can we make the top part of the skirt more like a belt (like
 * in GDM) so it looks even all around at all belly sizes?… making the top part (hem/edging) not cloth, but more belt
 * like"; of what holds it: "Try her skin first… or a hybrid of both skin and hips"; its colour: "the same color but can be
 * customized… like the shirts and bottoms"; its size, after a first reading of it as its thickness: "I was thinking height
 * not thickness… Thickness (min-0.1mm, max-1mm) Height (min-0.5mm, max-5mm)", its height an inch -- read as 0.5 to 5 cm,
 * an inch being 2.54 cm). Galaxy Defenders' belt (its `beltGear.ts`) is a solid band 3.6 cm tall
 * laid round her along a line, straight across every hollow of hers and tucked in under a big belly; this is that band
 * over a skirt's top.
 *
 * - A SOLID BAND, `width` tall (an inch: GAME TUNING, his; `widthRange` 0.5 to 5 cm on its slider) and `thick` thick (0.5
 *   mm; 0.1 to 1 mm, his), the same height all the way round her at every belly size.
 * - OVER THE SKIRT'S TOP LINE (the ring, `skirtDraft.ts` `SKIRT_LATCH`): reaching `lift` (2 cm) over it -- over her
 *   underwear's top edge, which stood up to 1.8 cm over the skirt's top at her 200% (MEASURED on her body file, her
 *   bikini bottom's wings across her seat) -- and the rest of its height down over the cloth, so the cloth's top edge is
 *   behind it. A narrow belt is lifted less: never more than it is tall less `tuck` (it always covers the cloth's top by
 *   that). IN FRONT, UNDER HER BELLY, it is lifted no further than her belly lets it sit within `flareMost` (2 cm) of the
 *   ring's own reach (her belly hangs over the ring there: GDM's "tucked under her belly, not inside it"), the lift evened
 *   round her (the least of the columns `smooth` either side, then their mean) so it dips under her bump in one curve.
 *   MEASURED on her body file, the pencil: lifted 2 cm all round her at her 0%; at her 100% 1.6 cm in front; at her 200%
 *   none across her front, 0.9 cm at her sides (her belly's flanks), the whole 2 cm from a third of the way round behind.
 * - ITS LINES, top to bottom (`lines` 5): its top; one half-way down to the skirt's top; AT the skirt's top (outside the
 *   cloth by `gap`); half-way on; its bottom. Over the skirt's top each is on her own outline (convex: a band stretched
 *   round her, straight across her cleft) `standOff` off her; at and under it, outside the cloth as it is drawn there as
 *   well. Each line's place is kept as how far over the ring and how far out from it (`dy`, `dr`): the room lays the belt
 *   each frame from where the ring is (`clothSkirt.ts`), so it is held as the ring is -- by her skin, her hips, or a mix.
 *
 * Pure: her body and the skirt's draft in, metres out.
 */
import { dressForm } from '../garment/measure';
import type { BodyInput } from '../garment/types';
import { reachOf, type SkirtDraft } from './skirtDraft';

/** GAME TUNING (metres, a share): the belt (above). `hips`: how much of its ring is carried whole by her hips (1) rather than by her skin (0). */
export const SKIRT_BELT = Object.freeze({
  width: 0.0254, widthRange: Object.freeze([0.005, 0.05] as const),
  thick: 0.0005, thickRange: Object.freeze([0.0001, 0.001] as const),
  lift: 0.02, tuck: 0.005, standOff: 0.003, gap: 0.0015, flareMost: 0.02, smooth: 4, lines: 5,
  hips: 0,
});
const clampTo = (v: number, [lo, hi]: readonly [number, number]) => Math.min(hi, Math.max(lo, v));
/** A skirt's belt's height and thickness, metres: its own where it says nothing. */
export const beltWidthOf = (s: { readonly beltWidth?: number | undefined }): number => clampTo(Number.isFinite(s.beltWidth) ? s.beltWidth! : SKIRT_BELT.width, SKIRT_BELT.widthRange);
export const beltThickOf = (s: { readonly beltThick?: number | undefined }): number => clampTo(Number.isFinite(s.beltThick) ? s.beltThick! : SKIRT_BELT.thick, SKIRT_BELT.thickRange);

export interface BeltDraft {
  readonly columns: number;
  readonly lines: number;
  /** each line's places, top line first, `columns` a line (lines x columns x 3), metres, her rest frame */
  readonly rest: Float32Array;
  /** each place's height over its column's ring point, and how far further out from the skirt's axis (lines x columns) */
  readonly dy: Float32Array;
  readonly dr: Float32Array;
  /** how far its top is over the ring at each column (metres) */
  readonly lift: Float32Array;
  /** the line that is at the skirt's top (its ring): lines under it are outside the cloth */
  readonly ringLine: number;
  readonly width: number;
}

/** The skirt's sheet as it is drawn at rest, point `p`'s coordinate `k` (its on-her cut and its cloth mixed by its FIT). */
const drawnAt = (d: SkirtDraft, p: number, k: number): number => (d.hug ? d.hug[p * 3 + k] + (d.rest[p * 3 + k] - d.hug[p * 3 + k]) * d.fit : d.rest[p * 3 + k]);

/** Its belt for a skirt cut (`d`) on her `body` (the body it was cut on), `width` tall. */
export function draftBelt(body: BodyInput, d: SkirtDraft, width: number): BeltDraft {
  const B = SKIRT_BELT, cols = d.columns, L = B.lines, [cx, cz] = d.axis, ringLine = 2;
  let lo = Infinity, hi = -Infinity;
  for (let c = 0; c < cols; c++) { if (d.ringY[c] < lo) lo = d.ringY[c]; if (d.ringY[c] > hi) hi = d.ringY[c]; }
  // her outline round her (her trunk and her legs, her arms left out: a dress form), where the belt can be
  const step = 0.005, form = dressForm(body, lo - width - 0.01, hi + B.lift + 0.01, step), levels = form.hulls.length;
  const table = new Float64Array(levels * cols).fill(NaN);
  for (let i = 0; i < levels; i++) { const h = form.hulls[i]; if (h.length >= 6) for (let c = 0; c < cols; c++) table[i * cols + c] = reachOf(h, cx, cz, (c / cols) * Math.PI * 2); }
  const reach = (c: number, y: number): number => {
    if (!levels) return 0;
    const f = Math.min(levels - 1, Math.max(0, (y - form.y0) / form.step)), i = Math.min(levels - 1, Math.floor(f)), j = Math.min(levels - 1, i + 1), p = table[i * cols + c], q = table[j * cols + c];
    return p !== p ? (q !== q ? 0 : q) : q !== q ? p : p + (f - i) * (q - p);
  };
  const ringR = (c: number) => Math.hypot(drawnAt(d, c, 0) - cx, drawnAt(d, c, 2) - cz);
  // the sheet as drawn at a height in a column: between the two of its rows either side (its ring's at and over it)
  const sheetR = (c: number, y: number): number => {
    for (let r = 0; r + 1 < d.rows; r++) {
      const a = r * cols + c, b = a + cols, ya = drawnAt(d, a, 1), yb = drawnAt(d, b, 1);
      if (y > ya && r === 0) return ringR(c);
      if (y <= ya && y >= yb) { const t = ya - yb > 1e-9 ? (ya - y) / (ya - yb) : 0, ra = Math.hypot(drawnAt(d, a, 0) - cx, drawnAt(d, a, 2) - cz), rb = Math.hypot(drawnAt(d, b, 0) - cx, drawnAt(d, b, 2) - cz); return ra + (rb - ra) * t; }
    }
    return ringR(c);
  };
  // HOW FAR OVER THE SKIRT'S TOP: `lift`, or less where her belly hangs over it
  const want = Math.max(0, Math.min(B.lift, width - B.tuck)), raw = new Float64Array(cols);
  for (let c = 0; c < cols; c++) {
    const most = ringR(c) + B.flareMost;
    let l = want;
    while (l > 1e-6 && reach(c, d.ringY[c] + l) + B.standOff > most) l = Math.max(0, l - 0.002);
    raw[c] = l;
  }
  const least = new Float64Array(cols), lift = new Float32Array(cols);
  for (let c = 0; c < cols; c++) { let m = raw[c]; for (let k = -B.smooth; k <= B.smooth; k++) m = Math.min(m, raw[(c + k + cols) % cols]); least[c] = m; }
  for (let c = 0; c < cols; c++) { let sum = 0; for (let k = -B.smooth; k <= B.smooth; k++) sum += least[(c + k + cols) % cols]; lift[c] = Math.min(raw[c], sum / (2 * B.smooth + 1)); }
  // ITS LINES (top, half-way to the skirt's top, at it, half-way on, its bottom)
  const rest = new Float32Array(L * cols * 3), dy = new Float32Array(L * cols), dr = new Float32Array(L * cols);
  for (let c = 0; c < cols; c++) {
    const a = (c / cols) * Math.PI * 2, top = d.ringY[c] + lift[c], ring = d.ringY[c], bottom = top - width, rr = ringR(c);
    const ys = [top, (top + ring) / 2, ring, (ring + bottom) / 2, bottom];
    for (let k = 0; k < L; k++) {
      const y = ys[k];
      // on her, a stand-off from her outline; at and under the skirt's top, outside the cloth as well
      let r = reach(c, y) + B.standOff;
      if (k >= ringLine) r = Math.max(r, sheetR(c, y) + B.gap);
      const i = k * cols + c;
      rest[i * 3] = cx + Math.sin(a) * r; rest[i * 3 + 1] = y; rest[i * 3 + 2] = cz + Math.cos(a) * r;
      dy[i] = y - ring; dr[i] = r - rr;
    }
  }
  return { columns: cols, lines: L, rest, dy, dr, lift, ringLine, width };
}

/**
 * The belt as a solid band (`belt`'s lines, `thick` thick), its faces' points: the outside of every line, its inside, its
 * top edge (inside, then outside) and its bottom edge (outside, then inside), each `columns` a row: (2 x lines + 4) x
 * columns points. The triangles face out of it.
 */
export function beltTriangles(columns: number, lines: number): Uint32Array {
  const out: number[] = [], C = columns, outer = 0, inner = lines * C, topIn = 2 * lines * C, topOut = topIn + C, botOut = topOut + C, botIn = botOut + C;
  // (a strip between rows `a` and `b`, `a` over `b` as seen from the side it faces)
  const strip = (a: number, b: number) => { for (let c = 0; c < C; c++) { const d = (c + 1) % C, p = a + c, q = a + d, u = b + c, v = b + d; out.push(p, u, q, q, u, v); } };
  for (let k = 0; k + 1 < lines; k++) strip(outer + k * C, outer + (k + 1) * C);
  for (let k = 0; k + 1 < lines; k++) strip(inner + (k + 1) * C, inner + k * C);
  strip(topIn, topOut); strip(botOut, botIn);
  return Uint32Array.from(out);
}
/** The number of points `beltTriangles` draws. */
export const beltPointCount = (columns: number, lines: number): number => (2 * lines + 4) * columns;

/**
 * Its points (`out`, as `beltTriangles` numbers them) from its lines' inside places `inside` (lines x columns x 3) and,
 * at each, the way out of it (`outward`, unit, columns x 3: one a column), `thick` thick.
 */
export function beltPoints(inside: ArrayLike<number>, outward: ArrayLike<number>, columns: number, lines: number, thick: number, out: Float32Array): Float32Array {
  const C = columns, n = lines * C, topIn = 2 * n, topOut = topIn + C, botOut = topOut + C, botIn = botOut + C;
  const put = (to: number, from: number, c: number, t: number) => { for (let k = 0; k < 3; k++) out[to * 3 + k] = inside[from * 3 + k] + outward[c * 3 + k] * t; };
  for (let k = 0; k < lines; k++) for (let c = 0; c < C; c++) { const i = k * C + c; put(i, i, c, thick); put(n + i, i, c, 0); }
  for (let c = 0; c < C; c++) { put(topIn + c, c, c, 0); put(topOut + c, c, c, thick); const b = (lines - 1) * C + c; put(botOut + c, b, c, thick); put(botIn + c, b, c, 0); }
  return out;
}
