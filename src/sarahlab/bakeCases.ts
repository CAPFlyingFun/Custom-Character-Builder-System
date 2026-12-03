/**
 * THE BAKE ROOM'S CASES (Joshua, 2026-12-03: "could you basically set up a script in your DEV room that will automatically
 * run each one after the other so I can view and render myself?… not sure if you can do batches as well"). The lead's
 * room batches (scripts/room/) take minutes to hours on a build machine with no graphics card; on his phone they take a
 * minute. A CASE is one set-up of her and the pictures to take of it, as data: the bake room (bakeRoom.ts) runs a list of
 * them one after another through the room's hooks, reads what each says, and puts it all in its report.
 *
 * A new piece of work adds its cases here, and he runs them from the work preview (`/work/?bakeroom`).
 *
 * Pure: the cases and the numbers read off the points the hooks hand back.
 */

/** A camera for a picture: [yaw (radians, 0 her front), pitch, distance (cm), right (m), up (m)] -- the bake room's VIEWS. */
export type CaseView = readonly [number, number, number, number, number];

export interface BakeCase {
  readonly id: string;
  readonly label: string;
  /** A built-in outfit by its full name (the room's `wearOutfitNamed`: the cards' names, those off the menu too). */
  readonly outfit?: string;
  /** Her belly, % (0 to 200). */
  readonly belly?: number;
  /** STAND, WALK (moments: seconds into her walk, a picture set at each), SIT. */
  readonly pose?: 'stand' | 'sit' | { readonly walk: readonly number[] };
  /** Probe hooks called before it is let settle, [name, ...args] (the tee riding the skirt, the skirt's top's anchors…). */
  readonly set?: readonly (readonly [string, ...unknown[]])[];
  /** What to read once it has settled: the skirt and its top, and the skirt against the cloth tee over it. */
  readonly read?: readonly ('skirt' | 'teeOverSkirt')[];
  /** The pictures: a label and a view each. */
  readonly views: readonly (readonly [string, CaseView])[];
}

/** GAME TUNING: close on her hips and the top of a skirt, as the lead's skirt batches have it. */
export const SKIRT_VIEWS = Object.freeze({
  q: [0.6, 0.03, 170, 0, -0.15] as CaseView,
  side: [1.57, 0.03, 170, 0, -0.15] as CaseView,
  back: [3.14, 0.03, 170, 0, -0.15] as CaseView,
  front: [0, 0.03, 170, 0, -0.15] as CaseView,
  low: [0.5, -0.25, 170, 0, -0.2] as CaseView,
  walkSide: [1.57, 0.03, 190, 0, -0.25] as CaseView,
  walkBack: [3.14, 0.03, 190, 0, -0.25] as CaseView,
});

const TEE_MINI = 'cloth tee over mini skirt (under belly)';
const TEE_PENCIL = 'cloth tee over pencil skirt (under belly)';
const V = SKIRT_VIEWS;

/**
 * THE SKIRTS (2026-12-03): the cloth tee over a skirt, riding it (the skirt never hidden) against the hiding it had from
 * 2026-11-17; the skirt's top one smooth curve through 8 anchors against each point held to its own spot.
 */
export const SKIRT_CASES: readonly BakeCase[] = Object.freeze([
  { id: 'mini-hidden', label: 'Tee over mini · OLD (skirt hidden) · 0%', outfit: TEE_MINI, belly: 0, pose: 'stand', set: [['teeOverSkirt', false]], read: ['skirt', 'teeOverSkirt'], views: [['¾', V.q]] },
  { id: 'mini-rides', label: 'Tee over mini · NEW (tee rides it) · 0%', outfit: TEE_MINI, belly: 0, pose: 'stand', set: [['teeOverSkirt', true]], read: ['skirt', 'teeOverSkirt'], views: [['¾', V.q], ['side', V.side], ['back', V.back]] },
  { id: 'pencil-0', label: 'Tee over pencil · 0%', outfit: TEE_PENCIL, belly: 0, pose: 'stand', set: [['teeOverSkirt', true]], read: ['skirt', 'teeOverSkirt'], views: [['¾', V.q], ['side', V.side], ['back', V.back]] },
  { id: 'pencil-100', label: 'Tee over pencil · 100%', outfit: TEE_PENCIL, belly: 100, pose: 'stand', read: ['skirt', 'teeOverSkirt'], views: [['¾', V.q], ['side', V.side]] },
  { id: 'pencil-200', label: 'Tee over pencil · 200%', outfit: TEE_PENCIL, belly: 200, pose: 'stand', read: ['skirt', 'teeOverSkirt'], views: [['¾', V.q], ['side', V.side], ['from below', V.low]] },
  { id: 'pencil-walk', label: 'Tee over pencil · walking · 0%', outfit: TEE_PENCIL, belly: 0, pose: { walk: [0.95, 1.25, 1.55] }, read: ['skirt', 'teeOverSkirt'], views: [['side', V.walkSide], ['back', V.walkBack]] },
  { id: 'pencil-sit', label: 'Tee over pencil · seated · 0%', outfit: TEE_PENCIL, belly: 0, pose: 'sit', read: ['skirt', 'teeOverSkirt'], views: [['¾', V.q], ['side', V.side]] },
  { id: 'mini-100', label: 'Tee over mini · NEW · 100%', outfit: TEE_MINI, belly: 100, pose: 'stand', read: ['skirt', 'teeOverSkirt'], views: [['¾', V.q], ['side', V.side]] },
  { id: 'aline-0', label: 'Tee over A-line · NEW · 0% (off the menu)', outfit: 'cloth tee over A-line skirt (under belly)', belly: 0, pose: 'stand', read: ['skirt', 'teeOverSkirt'], views: [['¾', V.q], ['back', V.back]] },
  { id: 'maxi-0', label: 'Tee over maxi · NEW · 0% (off the menu)', outfit: 'cloth tee over maxi skirt (under belly)', belly: 0, pose: 'stand', read: ['skirt', 'teeOverSkirt'], views: [['¾', V.q], ['back', V.back]] },
  { id: 'top-old', label: 'Pencil alone · top OLD (72 points) · 0%', outfit: 'cloth pencil skirt (under belly)', belly: 0, pose: 'stand', set: [['skirtTop', 0]], read: ['skirt'], views: [['¾', V.q], ['back', V.back]] },
  { id: 'top-new', label: 'Pencil alone · top NEW (8 anchors) · 0%', outfit: 'cloth pencil skirt (under belly)', belly: 0, pose: 'stand', set: [['skirtTop', 8]], read: ['skirt'], views: [['¾', V.q], ['back', V.back]] },
  { id: 'top-new-sit', label: 'Pencil alone · top NEW · seated', outfit: 'cloth pencil skirt (under belly)', belly: 0, pose: 'sit', set: [['skirtTop', 8]], read: ['skirt'], views: [['back', V.back], ['side', V.side]] },
  { id: 'top-old-sit', label: 'Pencil alone · top OLD · seated', outfit: 'cloth pencil skirt (under belly)', belly: 0, pose: 'sit', set: [['skirtTop', 0]], read: ['skirt'], views: [['back', V.back]] },
]);

/** Float32 points from the hooks' base64. */
export function pointsOf(b64: string): Float32Array {
  const bin = atob(b64), bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return new Float32Array(bytes.buffer, 0, bytes.length >> 2);
}

export interface ThroughTee {
  /** The skirt's points at the tee's heights (over its hem), with the tee round them. */
  readonly underTee: number;
  /** ...of those, standing OUTSIDE the tee as it is drawn (its `lift` out of where it is simulated) by more than half a millimetre, and the most, mm. */
  readonly outside: number;
  readonly outsideMostMm: number;
  /** The tee's lowest point, and the skirt's top's lowest and highest, cm from the floor. */
  readonly teeHemCm: number;
  readonly skirtTopCm: readonly [number, number];
}

/**
 * THE SKIRT AGAINST THE CLOTH TEE OVER IT (metres): about the skirt's own axis (its ring's middle), each of its points over
 * the tee's hem set against the tee's furthest point at that way round her (2 degrees) and that height (1 cm), and the two
 * either side of each. A point further out than the tee as drawn shows through it.
 */
export function skirtThroughTee(skirt: Float32Array, columns: number, rows: number, tee: Float32Array, lift: number): ThroughTee {
  let ax = 0, az = 0;
  for (let c = 0; c < columns; c++) { ax += skirt[c * 3]; az += skirt[c * 3 + 2]; }
  ax /= columns; az /= columns;
  const bins = new Map<number, number>(), key = (a: number, h: number) => ((a % 180) + 180) % 180 + h * 1000;
  let low = Infinity;
  for (let i = 0; i < tee.length; i += 3) if (tee[i + 1] < low) low = tee[i + 1];
  for (let i = 0; i < tee.length; i += 3) {
    const x = tee[i] - ax, z = tee[i + 2] - az, a = Math.floor((((Math.atan2(z, x) * 180) / Math.PI + 360) % 360) / 2), h = Math.floor(tee[i + 1] * 100), r = Math.hypot(x, z), k = key(a, h);
    if (r > (bins.get(k) ?? -1)) bins.set(k, r);
  }
  let under = 0, outside = 0, most = 0, top0 = Infinity, top1 = -Infinity;
  for (let c = 0; c < columns; c++) { const y = skirt[c * 3 + 1]; if (y < top0) top0 = y; if (y > top1) top1 = y; }
  for (let p = 0; p < columns * rows; p++) {
    const y = skirt[p * 3 + 1];
    if (y < low + 0.01) continue;
    const x = skirt[p * 3] - ax, z = skirt[p * 3 + 2] - az, a = Math.floor((((Math.atan2(z, x) * 180) / Math.PI + 360) % 360) / 2), h = Math.floor(y * 100), r = Math.hypot(x, z);
    let best = -1;
    for (let da = -1; da <= 1; da++) for (let dh = -1; dh <= 1; dh++) { const v = bins.get(key(a + da, h + dh)); if (v !== undefined && v > best) best = v; }
    if (best < 0) continue;
    under++;
    const d = r - (best + lift);
    if (d > 0.0005) { outside++; if (d > most) most = d; }
  }
  const cm = (v: number) => +(v * 100).toFixed(1);
  return { underTee: under, outside, outsideMostMm: +(most * 1000).toFixed(1), teeHemCm: cm(low), skirtTopCm: [cm(top0), cm(top1)] };
}
