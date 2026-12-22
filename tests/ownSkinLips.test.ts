import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { lipQ, lipsByRule, lipsOn, readLips, lipSeed, lipCrest } from '../src/sarahlab/ownSkin/lips';
import { lipProfile } from '../src/sarahlab/vulvaMesh';

describe('her lips on our own skin', () => {
  it('her place along her split is 1 - 2 y / length on it and turns round its tips', () => {
    const L = 0.06;
    for (const y of [0, 0.01, 0.03, 0.05, L]) expect(lipQ(0, y, L)).toBeCloseTo(1 - (2 * y) / L, 9);
    // round the back tip, from straight behind it (-1) to beside it, smoothly: no step between neighbours 1 degree apart
    let last = lipQ(0, L + 0.006, L);
    expect(last).toBeCloseTo(-1, 9);
    for (let a = 1; a <= 90; a++) {
      const r = (a * Math.PI) / 180, q = lipQ(0.006 * Math.sin(r), L + 0.006 * Math.cos(r), L);
      expect(Math.abs(q - last)).toBeLessThan(0.02);
      last = q;
    }
    expect(last).toBeGreaterThan(-0.95);
  });

  it('lays the room\'s profile at each seed and carries it on to its neighbours, along the evened facing', () => {
    // a strip of quads across a split along y: x from -30 to 30 mm, y from 0 to 40 mm, 1 mm apart, facing +z
    const nx = 61, ny = 41, pos = new Float64Array(nx * ny * 3), normal = new Float64Array(nx * ny * 3), quads: number[] = [];
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const v = j * nx + i; pos[v * 3] = (i - 30) / 1000; pos[v * 3 + 1] = j / 1000; normal[v * 3 + 2] = 1; }
    for (let j = 0; j + 1 < ny; j++) for (let i = 0; i + 1 < nx; i++) quads.push(j * nx + i, j * nx + i + 1, (j + 1) * nx + i + 1, (j + 1) * nx + i);
    // the seeds: the strip within 10 mm of the split
    const seeds: { v: number; d: number; q: number }[] = [];
    for (let j = 0; j < ny; j++) for (let i = 20; i <= 40; i++) seeds.push({ v: j * nx + i, d: Math.abs(i - 30) / 1000, q: lipQ((i - 30) / 1000, j / 1000, 0.04) });
    const lips = lipsByRule(pos, quads, seeds, normal);
    expect(lips.most).toBeCloseTo(lipProfile(0.006, 0, 0), 4);
    lips.index.forEach((v, k) => {
      const j = Math.floor(v / nx), i = v % nx, d = Math.abs(i - 30) / 1000, h = lipProfile(d, lipQ(Math.max(-10, Math.min(10, i - 30)) / 1000, j / 1000, 0.04), 0, 0);
      expect(lips.distance[v]).toBeCloseTo(d, 9);
      expect(lips.move[k * 3 + 2]).toBeCloseTo(h, 6);
      expect(Math.abs(lips.move[k * 3])).toBeLessThan(1e-9);
    });
  });

  it('keeps her two lips from passing through one another where her skin leans in toward her split', () => {
    // the strip as above, its facing leaning 50 degrees in toward the split (her inner thighs' walls behind her split's middle)
    const nx = 61, ny = 41, pos = new Float64Array(nx * ny * 3), quads: number[] = [], lean = (50 * Math.PI) / 180;
    const facing = (sign: number) => { const normal = new Float64Array(nx * ny * 3); for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const v = j * nx + i, x = i - 30; normal[v * 3] = -sign * Math.sign(x) * Math.sin(x ? lean : 0); normal[v * 3 + 2] = x ? Math.cos(lean) : 1; } return normal; };
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const v = j * nx + i; pos[v * 3] = (i - 30) / 1000; pos[v * 3 + 1] = j / 1000; }
    for (let j = 0; j + 1 < ny; j++) for (let i = 0; i + 1 < nx; i++) quads.push(j * nx + i, j * nx + i + 1, (j + 1) * nx + i + 1, (j + 1) * nx + i);
    const seeds: { v: number; d: number; q: number; y: number; side: number }[] = [];
    for (let j = 0; j < ny; j++) for (let i = 20; i <= 40; i++) seeds.push({ v: j * nx + i, d: Math.abs(i - 30) / 1000, q: lipQ((i - 30) / 1000, j / 1000, 0.04), y: j / 1000, side: Math.sign(i - 30) });
    const split = { pos: Array.from({ length: ny }, (_, j) => [0, j / 1000, 0]).flat(), y: Array.from({ length: ny }, (_, j) => j / 1000) };
    // leaning in: by the facing alone a lip's points pass her split; kept apart, none does, and how far out of her each stands is as it was
    const free = lipsByRule(pos, quads, seeds, facing(1)), kept = lipsByRule(pos, quads, seeds, facing(1), split);
    const across = (lips: typeof free) => Array.from(lips.index, (v, k) => Math.sign(v % nx - 30) * (pos[v * 3] + lips.move[k * 3]));
    expect(Math.min(...across(free))).toBeLessThan(-0.003);
    expect(Math.min(...across(kept))).toBeGreaterThan(-1e-9);
    kept.index.forEach((v, k) => {
      expect(free.index[k]).toBe(v);
      expect(kept.move[k * 3 + 2]).toBeCloseTo(free.move[k * 3 + 2], 9);
      expect(Math.sign(v % nx - 30) * kept.move[k * 3]).toBeGreaterThanOrEqual(-0.0003 - 1e-7);
    });
    // leaning out, away from her split: as it was
    const away = lipsByRule(pos, quads, seeds, facing(-1)), awayKept = lipsByRule(pos, quads, seeds, facing(-1), split);
    away.move.forEach((m, k) => expect(awayKept.move[k]).toBeCloseTo(m, 5));
  });

  it('keeps her two lips apart by her split\'s frame evened along it, where her split\'s points wander', () => {
    // the strip leaning in, as above; her split's points 0.6 mm off a straight line, one to the next, across her and out of her
    const nx = 61, ny = 41, pos = new Float64Array(nx * ny * 3), quads: number[] = [], lean = (50 * Math.PI) / 180, normal = new Float64Array(nx * ny * 3);
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const v = j * nx + i, x = i - 30; pos[v * 3] = x / 1000; pos[v * 3 + 1] = j / 1000; normal[v * 3] = -Math.sign(x) * Math.sin(x ? lean : 0); normal[v * 3 + 2] = x ? Math.cos(lean) : 1; }
    for (let j = 0; j + 1 < ny; j++) for (let i = 0; i + 1 < nx; i++) quads.push(j * nx + i, j * nx + i + 1, (j + 1) * nx + i + 1, (j + 1) * nx + i);
    const seeds: { v: number; d: number; q: number; y: number; side: number }[] = [];
    for (let j = 0; j < ny; j++) for (let i = 20; i <= 40; i++) seeds.push({ v: j * nx + i, d: Math.abs(i - 30) / 1000, q: lipQ((i - 30) / 1000, j / 1000, 0.04), y: j / 1000, side: Math.sign(i - 30) });
    const split = { pos: Array.from({ length: ny }, (_, j) => [((j % 2) * 2 - 1) * 0.0006, j / 1000, ((j % 3) - 1) * 0.0006]).flat(), y: Array.from({ length: ny }, (_, j) => j / 1000) };
    const free = lipsByRule(pos, quads, seeds, normal), kept = lipsByRule(pos, quads, seeds, normal, split);
    const at = new Map<number, number>(); kept.index.forEach((v, k) => at.set(v, k));
    // what is taken off each lip's move steps along her split by no more than 0.4 mm (read a split point apart: 3.5 mm)
    for (const i of [25, 27, 33, 35]) for (let j = 5; j + 1 < 36; j++) {
      const a = at.get(j * nx + i)!, b = at.get((j + 1) * nx + i)!;
      expect(Math.abs(kept.move[b * 3] - free.move[b * 3] - (kept.move[a * 3] - free.move[a * 3]))).toBeLessThan(0.0004);
    }
    expect(Math.min(...Array.from(kept.index, (v, k) => Math.sign(v % nx - 30) * (pos[v * 3] + kept.move[k * 3])))).toBeGreaterThan(-0.0006);
  });

  it('lays her lips along her split by the room\'s crest, across it past its tips too', () => {
    const length = 0.066;
    // the whole of the lip in the middle, none 20 mm ahead of the front tip or 18 mm past the back one
    expect(lipCrest(0.026, length)).toBe(1);
    expect(lipCrest(-0.02, length)).toBe(0);
    expect(lipCrest(length + 0.018, length)).toBe(0);
    // falling to nothing at each end, never rising on the way
    for (let y = -0.025; y < 0.025; y += 0.001) expect(lipCrest(y + 0.001, length)).toBeGreaterThanOrEqual(lipCrest(y, length) - 1e-12);
    for (let y = 0.026; y < length + 0.025; y += 0.001) expect(lipCrest(y + 0.001, length)).toBeLessThanOrEqual(lipCrest(y, length) + 1e-12);
    // the profile's own taper comes to the crest's share; the distance is across the split, past its tips too
    for (const [x, y] of [[0.004, -0.005], [0.006, 0.02], [0.003, length + 0.006]]) {
      const { q, d } = lipSeed(x, y, length);
      expect(Math.pow(1 - q * q, 0.35)).toBeCloseTo(lipCrest(y, length), 9);
      expect(d).toBeCloseTo(x, 12);
    }
    // in the middle its profile is the room's own at q 0
    const mid = lipSeed(0.006, 0.026, length);
    expect(lipProfile(mid.d, mid.q, 0)).toBeCloseTo(lipProfile(0.006, 0, 0), 12);
  });

  it('reads the room\'s area as it draws her bare', () => {
    const bytes = readFileSync('scripts/data/sarah-v2-vulva-lips.bin'), room = readLips(new Uint8Array(bytes.buffer, bytes.byteOffset, bytes.byteLength));
    const points = room.rest.length / 3;
    expect(points).toBe(6191);
    // its own points read themselves: the move at each is the move there
    const some = Array.from({ length: 50 }, (_, k) => Math.floor((k * points) / 50));
    const at = Float64Array.from(some.flatMap((p) => [room.rest[p * 3], room.rest[p * 3 + 1], room.rest[p * 3 + 2]]));
    const read = lipsOn(room, at);
    read.index.forEach((k, i) => { const p = some[k]; for (let c = 0; c < 3; c++) expect(read.move[i * 3 + c]).toBeCloseTo(room.move[p * 3 + c], 5); });
    expect(read.most).toBeLessThan(0.016);
  });
});
