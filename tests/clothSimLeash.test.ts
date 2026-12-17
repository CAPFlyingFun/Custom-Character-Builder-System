/**
 * THE JOGGERS' TWO RULES IN THE CLOTH (clothSim.ts; roomTrousers.ts): a LEASH -- a particle free within its length of its
 * pin target and drawn back past it -- and a FLOOR DEPTH -- a particle further under its skin's plane than that is not
 * put out by it (the plane is the far side of a limb it walked round, and would throw it back through the limb).
 */
import { describe, expect, it } from 'vitest';
import { ClothSim, type ClothTopology } from '../src/sarahlab/clothSim';
import { createContacts } from '../src/sarahlab/clothTypes';

/** One particle, alone: a topology with no edges. */
function one(at: [number, number, number], extra: Partial<ClothTopology> = {}): ClothTopology {
  return { count: 1, triangles: new Uint32Array(0), rest: new Float32Array(at), pin: new Float32Array(1), ...extra };
}

describe('a leash', () => {
  it('leaves a particle inside its length alone and draws one past it back toward that sphere', () => {
    const c = createContacts(1);
    c.normal.set([0, 1, 0]); c.point.set([0, -100, 0]); c.carried.set([0, -100, 0]); c.standOff[0] = 0; c.pinTarget.set([0, 0, 0]);
    const settings = { gravity: [0, 0, 0] as [number, number, number], damping: 0, friction: 0, frictionAcross: 0, substeps: 1 };
    // inside: 2 from its target, leash 3 -- it does not move
    const inside = new ClothSim(one([2, 0, 0], { leash: new Float32Array([0.5]), leashLength: new Float32Array([3]) }), settings);
    inside.step(1 / 60, c, c);
    expect(inside.positions[0]).toBeCloseTo(2, 5);
    // past it: 10 from its target, leash 3 -- drawn half the way (its pull) to the sphere in a substep
    const past = new ClothSim(one([10, 0, 0], { leash: new Float32Array([0.5]), leashLength: new Float32Array([3]) }), settings);
    past.step(1 / 60, c, c);
    expect(past.positions[0]).toBeCloseTo(6.5, 4);
    // a pinned particle is its pin's, not its leash's
    const pinned = new ClothSim(one([10, 0, 0], { pin: new Float32Array([1]), leash: new Float32Array([0.5]), leashLength: new Float32Array([3]) }), settings);
    pinned.step(1 / 60, c, c);
    expect(pinned.positions[0]).toBeCloseTo(0, 4);
    // no leash: it stays where it was put
    const free = new ClothSim(one([10, 0, 0]), settings);
    free.step(1 / 60, c, c);
    expect(free.positions[0]).toBeCloseTo(10, 5);
  });
});

describe('a floor depth', () => {
  it('puts out a particle a little under its plane, and leaves one deeper than the depth', () => {
    const c = createContacts(1);
    c.normal.set([0, 1, 0]); c.point.set([0, 0, 0]); c.carried.set([0, 0, 0]); c.standOff[0] = 0.15;
    const settings = { gravity: [0, 0, 0] as [number, number, number], damping: 0, friction: 0, frictionAcross: 0, floorDepth: 2.5, substeps: 1 };
    const shallow = new ClothSim(one([0, -1, 0]), settings);
    shallow.step(1 / 60, c, c);
    expect(shallow.positions[1]).toBeCloseTo(0.15, 4);
    const deep = new ClothSim(one([0, -6, 0]), settings);
    deep.step(1 / 60, c, c);
    expect(deep.positions[1]).toBeCloseTo(-6, 4);
    // with none (the room's other cloth), as before: put out from any depth
    const before = new ClothSim(one([0, -6, 0]), { ...settings, floorDepth: undefined });
    before.step(1 / 60, c, c);
    expect(before.positions[1]).toBeCloseTo(0.15, 4);
  });
});
