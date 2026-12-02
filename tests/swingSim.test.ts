/**
 * THE SPRING-BONE SIMULATION FOR CHECKING (swingSim.ts): the spec's reference algorithm, as three-vrm runs it. A chain at
 * rest stays at rest; moved, it swings and settles back; a tail never ends inside a collider; drag and stiffness do what
 * their names say; and the default numbers do what their comments in swingBones.ts say they do.
 */
import { describe, expect, it } from 'vitest';
import { capsuleInWorld, createSwingSim, distanceToCapsule, type WorldCapsule } from '../src/sarahlab/gameSkin/swingSim';
import { m4compose, m4decompose, m4invert, m4mul, m4translation, SKIRT_SWING, TEE_SWING, type SwingTuning } from '../src/sarahlab/gameSkin/swingBones';

const deg = 180 / Math.PI, DT = 1 / 60;
/** A chain hanging from (x0, 0.95, 0): `links` links of `len`, each `phi` out from the vertical toward +x, then its tail. */
function chain(links: number, len: number, phi = 0, x0 = 0) {
  const bones: { world: number[]; parent: number }[] = [];
  let p = [x0, 0.95, 0];
  for (let k = 0; k <= links; k++) { bones.push({ world: [...p], parent: k - 1 }); p = [p[0] + Math.sin(phi) * len, p[1] - Math.cos(phi) * len, p[2]]; }
  return { bones };
}
/** The parent joint: at (x, 1, 0), turned `rotZ` about z, and turned 30° about y at its bind (so its bones' local frames are not the world's). */
const TWIST = [0, Math.sin(Math.PI / 12), 0, Math.cos(Math.PI / 12)];
const parentAt = (x: number, rotZ = 0) => m4mul(m4compose([x, 1, 0], [0, 0, Math.sin(rotZ / 2), Math.cos(rotZ / 2)], [1, 1, 1]), m4compose([0, 0, 0], TWIST, [1, 1, 1]));
const tune = (o: Partial<SwingTuning> = {}) => ({ stiffness: 1, gravityPower: 0.1, dragForce: 0.4, hitRadius: 0.02, ...o });
const at = (p: Float32Array, i: number) => [p[i * 3], p[i * 3 + 1], p[i * 3 + 2]];
const dist = (a: ArrayLike<number>, b: ArrayLike<number>) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);

/** The last tail's distance from where it rests under the parent, through a sideways move of `move` m in `frames` frames and `hold` frames after. */
function jolt(T: ReturnType<typeof tune>, links = 4, len = 0.106, move = 0.2, frames = 12, hold = 180) {
  const rig = chain(links, len), sim = createSwingSim(rig, T, parentAt(0));
  for (let f = 0; f < 600; f++) sim.step(DT, parentAt(0));
  const rest = sim.positions(), trace: number[] = [];
  for (let f = 1; f <= frames + hold; f++) {
    const x = Math.min(1, f / frames) * move, p = sim.step(DT, parentAt(x));
    trace.push(dist(at(p, links), [rest[links * 3] + x, rest[links * 3 + 1], rest[links * 3 + 2]]));
  }
  return { trace, after: trace.slice(frames) };
}

describe('createSwingSim', () => {
  it('a chain at rest stays at rest', () => {
    // hanging straight down, gravity along it: not a hair moves
    for (const T of [tune(), tune({ gravityPower: 0 }), tune({ stiffness: 0 })]) {
      const rig = chain(4, 0.1), sim = createSwingSim(rig, T, parentAt(0)), start = sim.positions();
      for (let f = 0; f < 600; f++) sim.step(DT, parentAt(0));
      const now = sim.positions();
      for (let i = 0; i < rig.bones.length; i++) expect(dist(at(now, i), at(start, i))).toBeLessThan(1e-9);
      for (const q of [sim.turns()]) for (let i = 0; i < rig.bones.length; i++) expect(Math.abs(q[i * 4 + 3])).toBeCloseTo(1, 9);
    }
    // flared, with no gravity: the same
    const rig = chain(3, 0.12, 20 / deg), sim = createSwingSim(rig, tune({ gravityPower: 0 }), parentAt(0)), start = sim.positions();
    for (let f = 0; f < 600; f++) sim.step(DT, parentAt(0));
    for (let i = 0; i < rig.bones.length; i++) expect(dist(at(sim.positions(), i), at(start, i))).toBeLessThan(1e-9);
  });

  it('a flared link with gravity comes to the angle where its stiffness and gravity balance (k sin α = g sin(φ − α))', () => {
    for (const [k, g, phi] of [[1, 0.3, 30], [2, 0.5, 45], [0.5, 0.1, 15]]) {
      const rig = chain(1, 0.1, phi / deg), sim = createSwingSim(rig, tune({ stiffness: k, gravityPower: g }), parentAt(0));
      for (let f = 0; f < 3000; f++) sim.step(DT, parentAt(0));
      const p = sim.positions(), dx = p[3] - p[0], dy = p[4] - p[1], now = Math.atan2(dx, -dy) * deg;
      let a = 0; for (let it = 0; it < 200; it++) a = Math.asin((g / k) * Math.sin(phi / deg - a));
      expect(phi - now).toBeCloseTo(a * deg, 1);
    }
  });

  it('moved sideways it swings, and settles back where it rested under its parent', () => {
    const { trace, after } = jolt(tune());
    expect(Math.max(...trace)).toBeGreaterThan(0.1);   // (the hem lags the move)
    expect(after[after.length - 1]).toBeLessThan(1e-3); // (and is back, to a millimetre, three seconds on)
  });

  it('turned with its parent (lying on her side) it keeps its rest under the parent but for gravity\'s droop', () => {
    const rig = chain(4, 0.106), side = Math.PI / 2;
    const free = createSwingSim(rig, tune({ gravityPower: 0 }), parentAt(0));
    free.reset(parentAt(0, side));
    for (let f = 0; f < 1200; f++) free.step(DT, parentAt(0, side));
    const p = free.positions(), droop = (x: Float32Array) => -Math.atan2(x[13] - x[1], x[12] - x[0]) * deg;
    expect(Math.abs(droop(p))).toBeLessThan(1e-6); // with no gravity: straight out along her hips' line
    const heavy = createSwingSim(rig, tune(), parentAt(0));
    heavy.reset(parentAt(0, side));
    for (let f = 0; f < 1200; f++) heavy.step(DT, parentAt(0, side));
    expect(droop(heavy.positions())).toBeGreaterThan(5);
  });

  it('a tail never ends inside a capsule: a skirt\'s chain jolted into the leg beside it', () => {
    // her leg 4 cm beside the chain's tails at rest (its surface 2 cm past their spheres), carried with her hips; her hips
    // jolted away from it, so the chain lags into it. MEASURED: the spec's one pass (push out, then back to length) eats
    // up to 3.5 mm of the 2 cm hit radius here; without the leg the tails go 6 cm into where it is.
    const leg = (x: number): WorldCapsule => ({ head: [0.1 + x, 0.95, 0], tail: [0.1 + x, 0.45, 0], radius: 0.06 }), links = 4;
    const P = (x: number) => m4compose([x, 1, 0], [0, 0, 0, 1], [1, 1, 1]);
    for (const [move, frames] of [[0.2, 12], [0.3, 6], [0.5, 6]] as const) {
      const run = (withLeg: boolean, given: boolean) => {
        const rig = { bones: chain(links, 0.106).bones.map((b) => ({ ...b, world: [b.world[0], b.world[1], b.world[2]] })) };
        const sim = createSwingSim(rig, SKIRT_SWING, P(0), withLeg ? [leg(0)] : []);
        let least = Infinity;
        for (let f = 1; f <= frames + 120; f++) {
          const x = -Math.min(1, f / frames) * move, p = sim.step(DT, P(x), withLeg && given ? [leg(x)] : undefined);
          for (let i = 1; i <= links; i++) least = Math.min(least, distanceToCapsule(at(p, i), leg(x)));
        }
        return least;
      };
      expect(run(false, false)).toBeLessThan(-0.05);
      // given each step, or carried by the parent from the bind's: never inside, and the hit radius kept but for the pass's few mm
      for (const given of [true, false]) { const least = run(true, given); expect(least).toBeGreaterThan(0); expect(least).toBeGreaterThan(SKIRT_SWING.hitRadius - 0.005); }
    }
  });

  it('the spec\'s one pass: a tail driven hard into a capsule can be left inside it (as a game\'s would be)', () => {
    // gravity three times the spring's pull, sideways into a leg: pushed out, then put back at its length, inward again
    const leg: WorldCapsule = { head: [0.12, 1.0, 0], tail: [0.12, 0.5, 0], radius: 0.06 }, rig = chain(4, 0.1);
    const sim = createSwingSim(rig, tune({ stiffness: 0.2, gravityPower: 3 }), parentAt(0), [leg], [1, 0, 0]);
    let least = Infinity;
    for (let f = 0; f < 300; f++) { const p = sim.step(DT, parentAt(0)); for (let i = 1; i <= 4; i++) least = Math.min(least, distanceToCapsule(at(p, i), leg)); }
    expect(least).toBeLessThan(0); expect(least).toBeGreaterThan(-0.03); // (MEASURED: 16 mm inside its surface)
  });

  it('more drag, less overshoot after a move; more stiffness, less lag behind a steady move', () => {
    const overshoot = [0.1, 0.3, 0.5, 0.7].map((d) => {
      // the hem's swing past where it rests, along the move, once the parent has stopped
      const rig = chain(4, 0.106), sim = createSwingSim(rig, tune({ dragForce: d }), parentAt(0)), rest = sim.positions();
      let most = 0;
      for (let f = 1; f <= 252; f++) { const x = Math.min(1, f / 12) * 0.2, p = sim.step(DT, parentAt(x)); if (f > 12) most = Math.max(most, p[12] - rest[12] - x); }
      return most;
    });
    for (let k = 1; k < 3; k++) expect(overshoot[k]).toBeLessThan(overshoot[k - 1]);
    expect(overshoot[3]).toBeLessThanOrEqual(overshoot[2]);
    expect(overshoot[0]).toBeGreaterThan(0.1); // (MEASURED: 24 cm at 0.1, 7.7 at 0.3, none from 0.5)
    const lag = [0.5, 1, 2, 4].map((k) => {
      // the parent sliding at 1 m/s for 2 s: the hem's lag behind where it rests
      const rig = chain(4, 0.106), sim = createSwingSim(rig, tune({ stiffness: k }), parentAt(0)), rest = sim.positions();
      let p = rest;
      for (let f = 1; f <= 120; f++) p = sim.step(DT, parentAt(f * DT));
      return dist(at(p, 4), [rest[12] + 2, rest[13], rest[14]]);
    });
    for (let k = 1; k < lag.length; k++) expect(lag[k]).toBeLessThan(lag[k - 1]);
  });

  it('its local rotations, put on the nodes from the parent down, stand each bone where it is', () => {
    const rig = chain(4, 0.106, 10 / deg), sim = createSwingSim(rig, tune(), parentAt(0));
    for (let f = 1; f <= 30; f++) sim.step(DT, parentAt(Math.min(1, f / 12) * 0.2, f * 0.01));
    const P = parentAt(0.2, 0.3), q = sim.localRotations(), worlds = sim.worlds(), pos = sim.positions(), placed: Float64Array[] = [];
    rig.bones.forEach((b, i) => {
      const up = b.parent < 0 ? parentAt(0) : m4translation(rig.bones[b.parent].world), local = m4decompose(m4mul(m4invert(up), m4translation(b.world)));
      const W = m4mul(b.parent < 0 ? P : placed[b.parent], m4compose(local.t, q.subarray(i * 4, i * 4 + 4), local.s));
      placed.push(W);
      // (what the simulation hands out is Float32)
      for (let e = 0; e < 16; e++) expect(W[e]).toBeCloseTo(worlds[i * 16 + e], 6);
      expect(dist([W[12], W[13], W[14]], at(pos, i))).toBeLessThan(1e-6);
    });
    // and the bones keep their lengths
    for (let i = 1; i < rig.bones.length; i++) expect(dist(at(pos, i), at(pos, i - 1))).toBeCloseTo(0.106, 6);
  });

  it('carries a joint\'s collider into the world by its world matrix, radius as it is', () => {
    const c = capsuleInWorld({ offset: [0, 0, 0], tail: [0, -0.4, 0], radius: 0.07 }, m4compose([0.1, 0.9, 0], [0, 0, 0, 1], [2, 2, 2]));
    expect(c.head).toEqual([0.1, 0.9, 0]); expect(c.tail[1]).toBeCloseTo(0.1, 12); expect(c.radius).toBe(0.07);
  });
});

describe('the default numbers do what swingBones.ts says (60 steps a second)', () => {
  /** A hem φ out from the vertical: how far it sags in, its links each `len`. */
  const sag = (T: SwingTuning, links: number, len: number, phi: number) => {
    const rig = chain(links, len, phi / deg), sim = createSwingSim(rig, T, parentAt(0));
    for (let f = 0; f < 900; f++) sim.step(DT, parentAt(0));
    const p = sim.positions(), tail = rig.bones[links].world;
    return dist(at(p, links), tail);
  };
  const droop = (T: SwingTuning, links: number, len: number) => {
    const rig = chain(links, len), sim = createSwingSim(rig, T, parentAt(0));
    sim.reset(parentAt(0, Math.PI / 2));
    for (let f = 0; f < 1200; f++) sim.step(DT, parentAt(0, Math.PI / 2));
    const p = sim.positions();
    return -Math.atan2(p[links * 3 + 1] - p[1], p[links * 3] - p[0]) * deg;
  };
  const settle = (T: SwingTuning, links: number, len: number) => {
    const { trace } = jolt(T, links, len, 0.2, 12, 588);
    let last = -1; trace.forEach((d, f) => { if (f >= 12 && d > 0.01) last = f; });
    return { most: Math.max(...trace), settled: (last + 1 - 11) / 60 };
  };

  it('the skirt: a 15° hem sags in 23 mm, lying on her side it droops 14°, after a 20 cm jolt it lags 28 cm and is back in 0.37 s', () => {
    expect(sag(SKIRT_SWING, 4, 0.106, 15) * 1000).toBeCloseTo(23, -0.5);
    expect(droop(SKIRT_SWING, 4, 0.106)).toBeCloseTo(14, -0.5);
    const s = settle(SKIRT_SWING, 4, 0.106);
    expect(s.most * 100).toBeCloseTo(28, -0.5);
    expect(s.settled).toBeCloseTo(0.37, 1);
  });

  it('the tee: a 15° hem sags in 2 mm, lying it droops 2°, after a 20 cm jolt it lags 8.5 cm and is back in 0.08 s', () => {
    expect(sag(TEE_SWING, 2, 0.12, 15) * 1000).toBeCloseTo(2, -0.5);
    expect(droop(TEE_SWING, 2, 0.12)).toBeCloseTo(2, -0.5);
    const s = settle(TEE_SWING, 2, 0.12);
    expect(s.most * 100).toBeCloseTo(8.5, -0.5);
    expect(s.settled).toBeCloseTo(0.08, 1);
  });
});
