import { describe, expect, it } from 'vitest';
import { fillLipCrease, LIP_CREASE } from '../src/sarahlab/ownSkin/lips';
import { OWN_PART } from '../src/sarahlab/ownSkin/template';
import { OWN_OPENING_PART } from '../src/sarahlab/ownSkin/patches';

// A stand-in for the crease beside her lips: a sheet facing -y (out of her, as her crotch's floor faces), x across her (mm), z
// along her split. Her opening (x 0..12) is lifted by her lips out along -y, 10 mm at x 0 and none at x 12, and from x 12 her
// thigh's wall goes down (-y) three times as fast as it goes out: a V at x 12 whose bottom stands furthest into her. The column at
// x 12 is two copies at one place, the opening's and the leg's, as the opening's loop and her leg's first ring are.
function crease() {
  const mm = 0.001, X = 24, Z = 60, pos: number[] = [], part: number[] = [], ring: number[] = [], id = new Map<string, number>();
  const add = (x: number, z: number, p: number) => { id.set(`${x},${z},${p}`, part.length); pos.push(x * mm, x > 12 ? -(x - 12) * 3 * mm : 0, z * mm); part.push(p); ring.push(p === OWN_OPENING_PART ? 2 : 1); };
  for (let z = 0; z <= Z; z++) { for (let x = 0; x <= 12; x++) add(x, z, OWN_OPENING_PART); for (let x = 12; x <= X; x++) add(x, z, OWN_PART.legL); }
  const tris: number[] = [];
  for (let z = 0; z < Z; z++) for (let x = 0; x < X; x++) {
    const p = x < 12 ? OWN_OPENING_PART : OWN_PART.legL, at = (i: number, k: number) => id.get(`${i},${k},${p}`)!;
    tris.push(at(x, z), at(x + 1, z), at(x, z + 1), at(x + 1, z), at(x + 1, z + 1), at(x, z + 1));
  }
  const index: number[] = [], move: number[] = [];
  for (let z = 0; z <= Z; z++) for (let x = 0; x < 12; x++) { index.push(id.get(`${x},${z},${OWN_OPENING_PART}`)!); move.push(0, -10 * (1 - x / 12) * mm, 0); }
  // (a point of somewhere else, beside it: never moved)
  pos.push(30 * mm, 0, 30 * mm); part.push(OWN_PART.trunk); ring.push(0);
  return { t: { count: part.length, part, ring }, pos, tris, lips: { index, move }, tips: { front: id.get(`12,0,${OWN_OPENING_PART}`)!, back: id.get(`12,${Z},${OWN_OPENING_PART}`)! }, id };
}
const lifted = (c: ReturnType<typeof crease>, r: { index: ArrayLike<number>; move: ArrayLike<number> }, v: number) => {
  const p = [c.pos[v * 3], c.pos[v * 3 + 1], c.pos[v * 3 + 2]];
  for (let i = 0; i < r.index.length; i++) if (r.index[i] === v) for (let k = 0; k < 3; k++) p[k] += r.move[i * 3 + k];
  return p;
};

describe("the crease between her lips' outer sides and her thighs (fillLipCrease)", () => {
  it('fills the crease from its bottom, out of her, as one way across both its sides', () => {
    const c = crease(), r = fillLipCrease(c.t, c.pos, c.tris, c.lips, c.tips);
    const bottom = c.id.get(`12,30,${OWN_OPENING_PART}`)!, was = lifted(c, c.lips, bottom), now = lifted(c, r, bottom);
    expect(was[1] - now[1]).toBeGreaterThan(0.001); // out of her (-y) by more than a millimetre
    expect(Math.abs(now[0] - was[0])).toBeLessThan(0.0005); // and not across
    // its two sides go out as well, less the further from its bottom; the lip's flank far from it as it was
    const side = (x: number) => { const v = c.id.get(`${x},30,${x <= 12 ? OWN_OPENING_PART : OWN_PART.legL}`)!; return lifted(c, c.lips, v)[1] - lifted(c, r, v)[1]; };
    expect(side(11)).toBeGreaterThan(0.0003);
    expect(side(13)).toBeGreaterThan(0.0003);
    expect(side(11)).toBeLessThan(was[1] - now[1]);
    expect(Math.abs(side(3))).toBeLessThan(0.0002);
  });

  it('moves the opening and the leg at one place as one, adds to her lips, and leaves the rest of her', () => {
    const c = crease(), r = fillLipCrease(c.t, c.pos, c.tris, c.lips, c.tips);
    const a = lifted(c, r, c.id.get(`12,30,${OWN_OPENING_PART}`)!), b = lifted(c, r, c.id.get(`12,30,${OWN_PART.legL}`)!);
    expect(Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2])).toBeLessThan(1e-9);
    // a lip point's move is its lips' move and the fill (no lip point dropped)
    for (const v of c.lips.index) expect(Array.from(r.index)).toContain(v);
    expect(Array.from(r.index)).not.toContain(c.t.count - 1);
    expect(r.filled).toBeGreaterThan(0);
  });

  it("leaves her split's tips as they are", () => {
    const c = crease(), r = fillLipCrease(c.t, c.pos, c.tris, c.lips, c.tips);
    for (const z of [0, 5, 60]) { const v = c.id.get(`12,${z},${OWN_OPENING_PART}`)!; expect(Math.abs(lifted(c, c.lips, v)[1] - lifted(c, r, v)[1])).toBeLessThan(1e-6); }
    expect(LIP_CREASE.frontFrom).toBeGreaterThan(0.005);
  });

  it('never moves a ridge', () => {
    const c = crease(), mm = 0.001;
    // her lips lifted most at x 12 (10 mm out of her) and her thigh's wall going back up into her from there: a ridge standing out
    const ridge = { index: c.lips.index, move: c.lips.move.map((x, i) => (i % 3 === 1 ? -10 * mm * ((Math.round(c.pos[c.lips.index[Math.floor(i / 3)] * 3] / mm)) / 12) : x)) };
    // (the opening's column at x 12, which her lips do not move, set out with the leg's copy of it)
    const pos = c.pos.map((x, i) => { const v = Math.floor(i / 3), at = Math.round(c.pos[v * 3] / mm); return i % 3 !== 1 ? x : c.t.part[v] === OWN_PART.legL ? -10 * mm + (at - 12) * 3 * mm : c.t.part[v] === OWN_OPENING_PART && at === 12 ? -10 * mm : x; });
    const r = fillLipCrease(c.t, pos, c.tris, ridge, c.tips);
    // (the sheet's own edges, which have neighbours on one side only, go out a little, and that creeps in a few microns)
    for (let z = 10; z <= 50; z += 5) for (const x of [10, 11, 12, 13, 14]) {
      const v = c.id.get(`${x},${z},${x <= 12 ? OWN_OPENING_PART : OWN_PART.legL}`)!, was = lifted({ ...c, pos }, ridge, v), now = lifted({ ...c, pos }, r, v);
      expect(Math.hypot(now[0] - was[0], now[1] - was[1], now[2] - was[2])).toBeLessThan(2e-5);
    }
  });
});
