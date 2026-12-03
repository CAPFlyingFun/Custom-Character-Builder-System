/**
 * A SKIRT'S WAIST CORD (`skirt/waistCord.ts`; Joshua, 2026-12-03: "add a 0.5mm round cord along the top of the skirt and
 * actually make it like a real skirt and you can adjust how tight or loose to set it, but the default is just enough to
 * stop it from falling… automatically sit and fall like above her hip bone, and her hips would naturally hold it in
 * place"). On a stand-in for her hips -- a round body that widens going down -- the cord let go at a height comes to rest
 * where it fits: at its own height at TIGHTNESS 50%, lower when looser, higher when tighter; level all round; never in
 * the body; and its numbers as a save keeps them.
 */
import { describe, expect, it } from 'vitest';
import { SKIRT_CORD, WaistCord, cordFollow, cordLength, cordTubePoints, cordTubeTriangles, tightOf } from '../src/sarahlab/skirt/waistCord';
import { clampSkirt, readSkirtRecord, sameSkirt, SKIRT_RECORD_VERSION } from '../src/sarahlab/skirt/skirtDraft';

// her stand-in: round about the y axis, 15 cm out at 1 m up and 1 cm more for every 5 cm lower (her hips widening)
const R = (y: number) => 0.15 + 0.2 * (1 - y);
const C = 72;
/** the nearest of the body to each cord point, and its facing, as her skin's walk would find it */
function contacts(cord: WaistCord) {
  const point = new Float32Array(C * 3), normal = new Float32Array(C * 3);
  // (the body's outline in a half-plane: r = R(y), a line r = 0.35 - 0.2 y; its facing out and up)
  const nl = Math.hypot(1, 0.2), nr = 1 / nl, ny = 0.2 / nl;
  for (let c = 0; c < C; c++) {
    const r = cord.r[c], y = cord.y[c], s = Math.sin((c / C) * Math.PI * 2), co = Math.cos((c / C) * Math.PI * 2);
    // nearest point of the line r + 0.2 y = 0.35 to (r, y)
    const d = (r + 0.2 * y - 0.35) / (1 + 0.04), pr = r - d, py = y - d * 0.2;
    point[c * 3] = s * pr; point[c * 3 + 1] = py; point[c * 3 + 2] = co * pr;
    normal[c * 3] = s * nr; normal[c * 3 + 1] = ny; normal[c * 3 + 2] = co * nr;
  }
  return { point, normal };
}
/** a ring round her stand-in at `y`, just off it */
function ringAt(y: number): Float32Array {
  const out = new Float32Array(C * 3), r = R(y) + SKIRT_CORD.standOff;
  for (let c = 0; c < C; c++) { const a = (c / C) * Math.PI * 2; out[c * 3] = Math.sin(a) * r; out[c * 3 + 1] = y; out[c * 3 + 2] = Math.cos(a) * r; }
  return out;
}
/** the cord let go at 1 m and left `seconds` at a sixtieth */
function settle(tight: number, seconds = 4) {
  const cord = new WaistCord([0, 0], ringAt(1), C, tight);
  for (let t = 0; t < seconds * 60; t++) cord.step(1 / 60, [0, -1, 0], contacts(cord));
  const ys = Array.from(cord.y), mean = ys.reduce((a, b) => a + b, 0) / C;
  let inside = 0;
  for (let c = 0; c < C; c++) if (cord.r[c] < R(cord.y[c]) - 1e-4) inside++;
  return { cord, mean, spread: Math.max(...ys) - Math.min(...ys), inside };
}

describe('its numbers', () => {
  it('50% where a skirt says nothing; its length the ring as cut there, longer looser and shorter tighter', () => {
    expect(tightOf({})).toBe(0.5); expect(tightOf({ tight: 2 })).toBe(1); expect(tightOf({ tight: -1 })).toBe(0);
    expect(cordLength(1, 0.5)).toBeCloseTo(1 - SKIRT_CORD.grip, 9); expect(cordLength(1, 0)).toBeCloseTo(1 - SKIRT_CORD.grip + SKIRT_CORD.slack, 9); expect(cordLength(1, 1)).toBeCloseTo(1 - SKIRT_CORD.grip - SKIRT_CORD.slack, 9);
    expect(SKIRT_CORD.diameter).toBe(0.0005);
  });
  it('a skirt that says nothing of it is the skirt it was; one that does keeps it, and a save reads it back', () => {
    const plain = clampSkirt({ top: 'under', length: 0.54, flare: 0, fit: 0 });
    expect('tight' in plain).toBe(false);
    expect(sameSkirt(plain, clampSkirt({ ...plain, tight: 0.5 }))).toBe(true);
    const snug = clampSkirt({ ...plain, tight: 0.8 });
    expect(snug.tight).toBeCloseTo(0.8, 9); expect(sameSkirt(plain, snug)).toBe(false);
    const back = readSkirtRecord(JSON.parse(JSON.stringify({ version: SKIRT_RECORD_VERSION, settings: snug })));
    expect(back && sameSkirt(back.settings, snug)).toBe(true);
  });
  it('the sheet under it follows it: all of it at the ring, none by its reach', () => {
    expect(cordFollow(0)).toBe(1); expect(cordFollow(SKIRT_CORD.follow)).toBe(0); expect(cordFollow(SKIRT_CORD.follow / 2)).toBeCloseTo(0.5, 6);
  });
  it('its tube: points and triangles agree, its faces facing out', () => {
    const line = ringAt(1), out = new Float32Array(C * 3);
    for (let c = 0; c < C; c++) { const a = (c / C) * Math.PI * 2; out[c * 3] = Math.sin(a); out[c * 3 + 2] = Math.cos(a); }
    const S = SKIRT_CORD.sides, P = new Float32Array(C * S * 3), N = new Float32Array(C * S * 3), T = cordTubeTriangles(C, S), rad = 0.005;
    cordTubePoints(line, out, C, rad, P, N, S);
    expect(Math.max(...T)).toBe(C * S - 1);
    let outward = 0;
    for (let t = 0; t < T.length; t += 3) {
      const a = T[t] * 3, b = T[t + 1] * 3, c = T[t + 2] * 3;
      const ux = P[b] - P[a], uy = P[b + 1] - P[a + 1], uz = P[b + 2] - P[a + 2], vx = P[c] - P[a], vy = P[c + 1] - P[a + 1], vz = P[c + 2] - P[a + 2];
      const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
      if (nx * (N[a] + N[b] + N[c]) + ny * (N[a + 1] + N[b + 1] + N[c + 1]) + nz * (N[a + 2] + N[b + 2] + N[c + 2]) > 0) outward++;
    }
    expect(outward).toBe(T.length / 3);
  });
});

describe('let go on her stand-in, it falls onto her hips and rests where it fits', () => {
  it('at 50% (its own height): where it was let go, level all round, never in her', () => {
    const s = settle(0.5);
    expect(Math.abs(s.mean - 1)).toBeLessThan(0.006);
    expect(s.spread).toBeLessThan(0.002); expect(s.inside).toBe(0);
  });
  it('looser slides lower on her hips and stops where they grip it; tighter stays put', () => {
    const loose = settle(0), snug = settle(1), own = settle(0.5);
    // (4% longer than the ring as cut: where she is 4% wider round and more, 3 cm and more lower on this stand-in)
    expect(loose.mean).toBeLessThan(own.mean - 0.02); expect(Math.abs(snug.mean - 1)).toBeLessThan(0.006);
    expect(loose.inside).toBe(0); expect(snug.inside).toBe(0);
    expect(loose.spread).toBeLessThan(0.003); expect(snug.spread).toBeLessThan(0.003);
    console.log('cord at rest (m over the floor): loose', loose.mean.toFixed(4), 'own', own.mean.toFixed(4), 'snug', snug.mean.toFixed(4));
  });
  it('tipped (her pelvis back, seated): it still rests on her', () => {
    const cord = new WaistCord([0, 0], ringAt(1), C, 0.5), down: [number, number, number] = [0, -Math.cos(0.4), -Math.sin(0.4)];
    for (let t = 0; t < 240; t++) cord.step(1 / 60, down, contacts(cord));
    let inside = 0; for (let c = 0; c < C; c++) if (cord.r[c] < R(cord.y[c]) - 1e-4) inside++;
    expect(inside).toBe(0);
    // (gripping her: as long as she is round there, its own length and its grip more)
    expect(Math.abs(cord.lying() - cord.length) / cord.length).toBeLessThan(SKIRT_CORD.grip + 0.01);
  });
  it('let fall: down past her hips, to where nothing holds it or to the floor; put back, where it was cut', () => {
    const cord = new WaistCord([0, 0], ringAt(1), C, 0.5);
    cord.falling = true; cord.floor = 0.7;
    for (let t = 0; t < 300; t++) cord.step(1 / 60, [0, -1, 0], contacts(cord));
    const mean = Array.from(cord.y).reduce((a, b) => a + b, 0) / C;
    expect(mean).toBeLessThan(0.8); expect(Math.min(...cord.y)).toBeGreaterThanOrEqual(0.7 - 1e-9);
    cord.falling = false; cord.reset();
    expect(Math.max(...Array.from(cord.y, (y) => Math.abs(y - 1)))).toBe(0);
  });
});
