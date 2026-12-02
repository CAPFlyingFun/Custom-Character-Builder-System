/**
 * SWING BONES FOR A CLOTH GARMENT'S GAME FILE: the chains placed round a garment, its points' weights, the bind matrix of a
 * game skin, and a cloth file with the bones, their weights and the VRMC_springBone 1.0 extension added -- read back, it
 * stands at the bind pose exactly as it did (nothing moves until a spring turns a bone).
 */
import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import sharp from 'sharp';
import { Logger, NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { MeshoptDecoder } from 'meshoptimizer';
import { parseGlb } from '../src/sarahlab/gameSkin/dressedFile';
import { writeClothGlb } from '../src/sarahlab/gameSkin/clothFile';
import { createSwingSim } from '../src/sarahlab/gameSkin/swingSim';
import {
  addSwingBones, bindMatrixOf, bindWorldOf, m4compose, m4decompose, m4invert, m4mul, m4point, m4translation, nodeWorlds, restClearance,
  SKIRT_SWING, swingRig, TEE_SWING, type SwingCollider, type SwingInput, type SwingTuning, type Vec3,
} from '../src/sarahlab/gameSkin/swingBones';

const TAU = Math.PI * 2;
const GAME_SKIN = 'public/models/game/sarah-game-8k.glb';

/** A skirt-like cone in the world (rows down it, columns round it), its points taken into geometry units by S⁻¹. */
function cone(S: ArrayLike<number>, rows: number, cols: number, o: { cx: number; cz: number; top: number; hem: number; r0: number; r1: number; keep?: (angle: number) => boolean }) {
  const Si = m4invert(S), pos: number[] = [], hang: number[] = [], around: number[] = [], world: Vec3[] = [], grid: number[] = [];
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
    const h = r / (rows - 1), a = (TAU * c) / cols;
    if (o.keep && !o.keep(a)) { grid.push(-1); continue; }
    const rad = o.r0 + (o.r1 - o.r0) * h, w: Vec3 = [o.cx + rad * Math.sin(a), o.top + (o.hem - o.top) * h, o.cz + rad * Math.cos(a)];
    grid.push(world.length); world.push(w); pos.push(...m4point(Si, w)); hang.push(h); around.push(a);
  }
  const index: number[] = [];
  for (let r = 0; r + 1 < rows; r++) for (let c = 0; c < cols; c++) {
    const d = (c + 1) % cols, q = [grid[r * cols + c], grid[(r + 1) * cols + c], grid[r * cols + d], grid[(r + 1) * cols + d]];
    if (q.some((v) => v < 0)) continue;
    index.push(q[0], q[1], q[2], q[2], q[1], q[3]);
  }
  return { position: Float32Array.from(pos), hang: Float32Array.from(hang), around: Float32Array.from(around), world, index: Uint32Array.from(index) };
}
const expectedAt = (o: { cx: number; cz: number; top: number; hem: number; r0: number; r1: number }, angle: number, h: number): Vec3 => {
  const rad = o.r0 + (o.r1 - o.r0) * h;
  return [o.cx + rad * Math.sin(angle), o.top + (o.hem - o.top) * h, o.cz + rad * Math.cos(angle)];
};
const dist = (a: ArrayLike<number>, b: ArrayLike<number>) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
/** the skirt's numbers at 12 chains (these tests count chains and columns at 30° apart; SKIRT_SWING has 24) */
const TWELVE: SwingTuning = { ...SKIRT_SWING, chains: 12 };
const identities = (k: number) => { const a = new Float32Array(k * 16); for (let j = 0; j < k; j++) a.set([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1], j * 16); return a; };

describe('swingRig', () => {
  // S: a scale of 0.01 and an offset (geometry in centimetres about another origin)
  const S = Float32Array.from([0.01, 0, 0, 0, 0, 0.01, 0, 0, 0, 0, 0.01, 0, 0.2, 0.5, -0.1, 1]);
  const shape = { cx: 0.003, cz: -0.04, top: 1.0, hem: 0.5, r0: 0.18, r1: 0.28 };
  const g = cone(S, 26, 72, shape), n = g.hang.length;
  const input = (over: Partial<SwingInput> = {}): SwingInput => ({
    position: g.position, hang: g.hang, around: g.around, S, inverseBinds: identities(3), parentJoint: 1,
    joints: Uint16Array.from({ length: n * 4 }, (_, k) => (k % 4 === 0 ? 2 : 0)), weights: Float32Array.from({ length: n * 4 }, (_, k) => (k % 4 === 0 ? 1 : 0)), ...over,
  });

  it('places each chain round the garment at its angle and each bone at its hang, on the garment', () => {
    const T = TWELVE, rig = swingRig(input(), T);
    expect(rig.dropped).toEqual([]);
    expect(rig.baseJoint).toBe(3);
    expect(rig.bones.length).toBe(T.chains * (T.links + 1));
    let worst = 0;
    rig.bones.forEach((b, i) => {
      expect(b.angle).toBeCloseTo((TAU * b.chain) / T.chains, 12);
      expect(b.hang).toBeCloseTo(T.from + ((1 - T.from) * b.link) / T.links, 12);
      expect(b.tail).toBe(b.link === T.links);
      expect(b.parent).toBe(b.link === 0 ? -1 : i - 1);
      worst = Math.max(worst, dist(b.world, expectedAt(shape, b.angle, b.hang)));
    });
    // (the hem's tail on the hem, though all the points near it are above it; and on the round, not inside it)
    expect(worst).toBeLessThan(0.001);
  });

  it('weighs a point by its body above `from`, more and more by its two chains and two links below, all swing at the hem', () => {
    const T = TWELVE, rig = swingRig(input(), T), base = rig.baseJoint, total = base + rig.bones.length;
    const tails = new Set(rig.bones.flatMap((b, i) => (b.tail ? [base + i] : [])));
    for (let i = 0; i < n; i++) {
      let sum = 0, used = 0;
      for (let k = 0; k < 4; k++) { const w = rig.weights[i * 4 + k], j = rig.joints[i * 4 + k]; sum += w; if (w > 0) { used++; expect(j).toBeLessThan(total); expect(tails.has(j)).toBe(false); } }
      expect(sum).toBeCloseTo(1, 5);
      expect(used).toBeLessThanOrEqual(4);
      if (g.hang[i] <= T.from) { expect([...rig.joints.subarray(i * 4, i * 4 + 4)]).toEqual([2, 0, 0, 0]); expect([...rig.weights.subarray(i * 4, i * 4 + 4)]).toEqual([1, 0, 0, 0]); }
      if (g.hang[i] === 1) for (let k = 0; k < 4; k++) if (rig.weights[i * 4 + k] > 0) expect(rig.joints[i * 4 + k]).toBeGreaterThanOrEqual(base);
    }
    const boneJoint = (c: number, k: number) => base + rig.bones.findIndex((b) => b.chain === c && b.link === k);
    // a hem point at chain 3's angle (column 18 of 72): all of it on chain 3's last turning link
    const hem3 = 25 * 72 + 18;
    expect(rig.joints[hem3 * 4]).toBe(boneJoint(3, T.links - 1)); expect(rig.weights[hem3 * 4]).toBeCloseTo(1, 6);
    // a third of the way from chain 0 to chain 1 (column 2), at hang 0.6: its body keeps 1 − s, its chains 2/3 and 1/3 of s
    const p = 15 * 72 + 2, h = g.hang[p], t = Math.min(1, Math.max(0, (h - T.from) / (T.full - T.from))), s = t * t * (3 - 2 * t);
    const got = new Map<number, number>(); for (let k = 0; k < 4; k++) if (rig.weights[p * 4 + k] > 0) got.set(rig.joints[p * 4 + k], rig.weights[p * 4 + k]);
    const u = (h - T.from) / ((1 - T.from) / T.links), k0 = Math.floor(u), gk = u - k0, f = 1 / 3;
    const all: [number, number][] = [[2, 1 - s], [boneJoint(0, k0), (1 - f) * s * (1 - gk)], [boneJoint(0, k0 + 1), (1 - f) * s * gk], [boneJoint(1, k0), f * s * (1 - gk)], [boneJoint(1, k0 + 1), f * s * gk]];
    // (four kept: the smallest of its five shares -- chain 1's lower link -- dropped, the rest renormalised)
    const kept = all.sort((a, b) => b[1] - a[1] || a[0] - b[0]).slice(0, 4), sum = kept.reduce((x, e) => x + e[1], 0);
    expect(got.size).toBe(4);
    expect(got.has(boneJoint(1, k0 + 1))).toBe(false);
    for (const [j, w] of kept) expect(got.get(j)).toBeCloseTo(w / sum, 5);
  });

  it('drops the chains a one-sided garment does not reach, and gives their swing to the kept chains either side', () => {
    const half = cone(S, 26, 72, { ...shape, keep: (a) => Math.abs(((a + Math.PI) % TAU) - Math.PI) <= (100 * Math.PI) / 180 });
    const m = half.hang.length;
    const rig = swingRig({ ...input(), position: half.position, hang: half.hang, around: half.around, joints: new Uint16Array(m * 4).fill(2), weights: Float32Array.from({ length: m * 4 }, (_, k) => (k % 4 === 0 ? 1 : 0)) }, TWELVE);
    expect(rig.dropped).toEqual([4, 5, 6, 7, 8]);
    expect(new Set(rig.bones.map((b) => b.chain))).toEqual(new Set([0, 1, 2, 3, 9, 10, 11]));
    // the chain at the garment's edge (90°, the garment to 100°) still on it
    for (const b of rig.bones.filter((x) => x.chain === 3)) expect(dist(b.world, expectedAt(shape, b.angle, b.hang))).toBeLessThan(0.003);
    // a hem point at 100° swings on chains 3 (90°) and 9 (270°), nearly all on 3
    const p = half.around.findIndex((a, i) => half.hang[i] === 1 && Math.abs(a - (100 * Math.PI) / 180) < 1e-6);
    const chainOf = (j: number) => rig.bones[j - rig.baseJoint].chain, w = new Map<number, number>();
    for (let k = 0; k < 4; k++) if (rig.weights[p * 4 + k] > 0) w.set(chainOf(rig.joints[p * 4 + k]), (w.get(chainOf(rig.joints[p * 4 + k])) ?? 0) + rig.weights[p * 4 + k]);
    expect(w.get(3)).toBeCloseTo(1 - 10 / 180, 5); expect(w.get(9)).toBeCloseTo(10 / 180, 5);
  });

  it('keeps the body weights of a point that lies on her (`free`), in proportion', () => {
    const free = Float32Array.from({ length: n }, (_, i) => (i % 3) / 2), rig = swingRig(input({ free }), TWELVE), plain = swingRig(input(), TWELVE);
    for (let i = 0; i < n; i++) {
      const body = (r: typeof rig) => { let w = 0; for (let k = 0; k < 4; k++) if (r.joints[i * 4 + k] === 2) w += r.weights[i * 4 + k]; return w; };
      const t = Math.min(1, Math.max(0, (g.hang[i] - TWELVE.from) / (TWELVE.full - TWELVE.from))), s = t * t * (3 - 2 * t);
      // (its four largest kept and renormalised: the body's share is exact while it is among them)
      if (free[i] === 0) expect(body(rig)).toBeCloseTo(1, 6);
      else if (s * free[i] < 0.5) expect(body(rig)).toBeGreaterThanOrEqual(1 - s * free[i] - 1e-6);
      if (free[i] === 1) expect([...rig.weights.subarray(i * 4, i * 4 + 4)]).toEqual([...plain.weights.subarray(i * 4, i * 4 + 4)]);
    }
    expect(() => swingRig(input({ free: new Float32Array(3) }), TWELVE)).toThrow(/free/);
  });

  it('puts a chain every 15° round a skirt, so one stands in front of a leg (a thigh over her knee is some 12 cm across)', () => {
    expect(SKIRT_SWING.chains).toBe(24);
    const rig = swingRig(input(), SKIRT_SWING), hem = rig.bones.filter((b) => b.tail);
    const apart = Math.max(...hem.map((b, i) => dist(b.world, hem[(i + 1) % hem.length].world)));
    expect(apart).toBeLessThan(0.08);
  });

  it('places the tee\'s chains over its lower part', () => {
    const tee = swingRig(input(), TEE_SWING);
    expect(tee.bones.length).toBe(TEE_SWING.chains * (TEE_SWING.links + 1));
    expect(Math.min(...tee.bones.map((b) => b.hang))).toBeCloseTo(TEE_SWING.from, 12);
    // (its chains 45° apart, so its window round her is wider and the fit of the round a little looser: 1.04 mm, MEASURED)
    for (const b of tee.bones) expect(dist(b.world, expectedAt(shape, b.angle, b.hang))).toBeLessThan(0.002);
  });

  it('refuses what it can not place', () => {
    expect(() => swingRig({ ...input(), hang: new Float32Array(n) }, SKIRT_SWING)).toThrow(/no chain/);
    expect(() => swingRig(input({ parentJoint: 3 }), SKIRT_SWING)).toThrow(/parent joint/);
    expect(() => swingRig(input(), { ...SKIRT_SWING, from: 1 })).toThrow(/under 1/);
  });
});

// ---------------------------------------------------------------------------------------------------------------------
// On the game skin's own skeleton

async function gameSkin() {
  await MeshoptDecoder.ready;
  const io = new NodeIO().setLogger(new Logger(Logger.Verbosity.ERROR)).registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.decoder': MeshoptDecoder });
  const container = new Uint8Array(readFileSync(GAME_SKIN));
  const skin = (await io.readBinary(container)).getRoot().listSkins()[0];
  return { io, container, ibm: Float32Array.from(skin.getInverseBindMatrices()!.getArray()!) };
}

describe('bindMatrixOf', () => {
  it('finds the 8K game skin\'s one geometry → world matrix: a scale of 0.85 and an offset', async () => {
    const { container, ibm } = await gameSkin();
    const { S, worst } = bindMatrixOf(container, ibm);
    expect(worst).toBeLessThan(1e-5);
    for (const e of [0, 5, 10]) expect(S[e]).toBeCloseTo(0.85, 2);
    for (const e of [1, 2, 4, 6, 8, 9]) expect(Math.abs(S[e])).toBeLessThan(1e-5);
    expect(S[13]).toBeCloseTo(0.85, 2); // (her quantised points run -1..1 up her 1.70 m)
    // inverse binds that are not the file's bind pose: far apart
    expect(bindMatrixOf(container, identities(ibm.length / 16)).worst).toBeGreaterThan(0.1);
  });
});

describe('addSwingBones', () => {
  const HIPS = 1, THIGHS = [58, 63], KNEES = [59, 64];
  const shape = { cx: 0.003, cz: -0.04, top: 0.97, hem: 0.5, r0: 0.19, r1: 0.27 };

  async function made(tuning: SwingTuning = SKIRT_SWING) {
    const { io, container, ibm } = await gameSkin(), { S } = bindMatrixOf(container, ibm);
    const g = cone(S, 12, 36, shape), n = g.hang.length;
    const normal = new Float32Array(n * 3); for (let i = 0; i < n; i++) normal.set([Math.sin(g.around[i]), 0, Math.cos(g.around[i])], i * 3);
    const uv = Float32Array.from({ length: n * 2 }, (_, k) => (k % 2 ? g.hang[k >> 1] : g.around[k >> 1] / TAU));
    // her hips and a share of each thigh
    const joints = Uint16Array.from({ length: n * 4 }, (_, k) => [HIPS, THIGHS[0], THIGHS[1], 0][k % 4]), weights = Float32Array.from({ length: n * 4 }, (_, k) => [0.6, 0.2, 0.2, 0][k % 4]);
    const picture = { bytes: new Uint8Array(await sharp({ create: { width: 2, height: 2, channels: 4, background: { r: 200, g: 40, b: 40, alpha: 1 } } }).png().toBuffer()), mimeType: 'image/png' as const };
    const belly = { name: 'belly', position: Float32Array.from({ length: n * 3 }, (_, k) => (k % 3 === 2 ? 0.01 : 0)) };
    const cloth = writeClothGlb(container, { position: g.position, normal, uv, joints, weights, index: g.index }, ibm, picture, { name: 'clothSkirt', roughness: 0.8, extras: { ccbs: { garment: 'skirt' } }, targets: [belly], weights: [0.25] });
    // a one-frame pose clip on her hips, as a dressed file may carry: written by another writer (gltf-transform)
    const doc = await io.readBinary(cloth), root = doc.getRoot(), hipsNode = root.listSkins()[0].listJoints()[HIPS];
    const buffer = root.listBuffers()[0];
    const input = doc.createAccessor().setType('SCALAR').setArray(new Float32Array([0])).setBuffer(buffer);
    const output = doc.createAccessor().setType('VEC4').setArray(new Float32Array([0, 0.1, 0, Math.sqrt(1 - 0.01)])).setBuffer(buffer);
    const sampler = doc.createAnimationSampler().setInput(input).setOutput(output).setInterpolation('STEP');
    doc.createAnimation('pose:standing').addSampler(sampler).addChannel(doc.createAnimationChannel().setTargetNode(hipsNode).setTargetPath('rotation').setSampler(sampler));
    const glb = await io.writeBinary(doc);
    const rig = swingRig({ position: g.position, joints, weights, hang: g.hang, around: g.around, S, inverseBinds: ibm, parentJoint: HIPS }, tuning);
    const knee = (k: number) => m4point(m4invert(bindWorldOf(S, ibm, THIGHS[k])), m4point(bindWorldOf(S, ibm, KNEES[k]), [0, 0, 0]));
    const colliders: SwingCollider[] = THIGHS.map((joint, k) => ({ joint, offset: [0, 0, 0], tail: knee(k), radius: 0.06 }));
    const out = addSwingBones(glb, rig, { S, inverseBinds: ibm, parentJoint: HIPS }, colliders, 'clothSkirt');
    return { io, glb, out, rig, S, ibm, g, colliders, picture };
  }

  it('adds the bones as nodes and skin joints, and the springs as VRMC_springBone 1.0', async () => {
    const { glb, out, rig, colliders } = await made();
    expect(out.length % 4).toBe(0);
    const before = parseGlb(glb).json, { json } = parseGlb(out), skin = json.skins[0], J0 = before.skins[0].joints.length;
    expect(J0).toBe(68);
    expect(skin.joints.length).toBe(J0 + rig.bones.length);
    expect(skin.joints.slice(0, J0)).toEqual(before.skins[0].joints);
    expect(json.accessors[skin.inverseBindMatrices].count).toBe(J0 + rig.bones.length);
    expect(json.nodes.length).toBe(before.nodes.length + rig.bones.length);
    const firstNew = before.nodes.length, childOf = (p: number, c: number) => (json.nodes[p].children ?? []).includes(c);
    rig.bones.forEach((b, i) => {
      const node = firstNew + i;
      expect(skin.joints[J0 + i]).toBe(node);
      expect(json.nodes[node].name).toBe(`clothSkirt_swing_${b.chain}_${b.tail ? 'tail' : b.link}`);
      expect(childOf(b.parent < 0 ? skin.joints[1] : firstNew + b.parent, node)).toBe(true);
      expect(json.nodes[node].mesh).toBeUndefined();
    });
    // the extension
    expect(json.extensionsUsed).toContain('VRMC_springBone');
    expect(json.extensionsRequired ?? []).not.toContain('VRMC_springBone');
    const ext = json.extensions.VRMC_springBone;
    expect(ext.specVersion).toBe('1.0');
    expect(ext.colliders.length).toBe(2);
    ext.colliders.forEach((c: any, k: number) => {
      expect(c.node).toBe(skin.joints[colliders[k].joint]);
      expect(Object.keys(c.shape)).toEqual(['capsule']);
      expect(c.shape.capsule.radius).toBe(0.06);
      expect(c.shape.capsule.offset).toEqual([0, 0, 0]); expect(c.shape.capsule.tail.length).toBe(3);
    });
    expect(ext.colliderGroups).toEqual([{ name: 'clothSkirt-legs', colliders: [0, 1] }]);
    expect(ext.springs.length).toBe(SKIRT_SWING.chains);
    const seen = new Set<number>();
    ext.springs.forEach((s: any, c: number) => {
      expect(s.name).toBe(`clothSkirt-chain-${c}`);
      expect(s.colliderGroups).toEqual([0]);
      expect(s.center).toBeUndefined();
      expect(s.joints.length).toBe(SKIRT_SWING.links + 1);
      s.joints.forEach((j: any, k: number) => {
        expect(j.node).toBeLessThan(json.nodes.length);
        expect(seen.has(j.node)).toBe(false); seen.add(j.node); // (no node in two chains)
        if (k + 1 < s.joints.length) {
          expect(childOf(j.node, s.joints[k + 1].node)).toBe(true);
          expect(j).toEqual({ node: j.node, hitRadius: 0.02, stiffness: 1, gravityPower: 0.1, gravityDir: [0, -1, 0], dragForce: 0.4 });
        } else expect(j).toEqual({ node: j.node }); // (the tail: a node, nothing else)
      });
    });
    // the same, plain, merged into what asset.extras.ccbs held
    const sw = json.asset.extras.ccbs.swing;
    expect(json.asset.extras.ccbs.garment).toBe('skirt');
    expect(sw.parent).toBe(json.nodes[skin.joints[1]].name);
    expect(sw.chains.length).toBe(SKIRT_SWING.chains);
    expect(sw.chains[0].bones).toEqual(ext.springs[0].joints.map((j: any) => json.nodes[j.node].name));
    expect(sw.chains[0].end).toBe('clothSkirt_swing_0_tail');
    expect(sw.colliders.map((c: any) => c.bone)).toEqual(THIGHS.map((j) => json.nodes[skin.joints[j]].name));
    expect(sw.tuning).toEqual({ ...SKIRT_SWING });
  });

  it('keeps its morph targets, its picture and its pose clip, and names every joint in range with weights summing to 1', async () => {
    const { glb, out, io, rig, picture } = await made();
    const before = parseGlb(glb), { json, bin } = parseGlb(out);
    const prim = json.meshes[0].primitives[0];
    expect(json.meshes[0].extras.targetNames).toEqual(['belly']); expect(json.meshes[0].weights).toEqual([0.25]);
    expect(prim.targets.length).toBe(1);
    const im = json.bufferViews[json.images[0].bufferView];
    expect(Buffer.from(bin.slice(im.byteOffset, im.byteOffset + im.byteLength)).equals(Buffer.from(picture.bytes))).toBe(true);
    expect(json.animations.length).toBe(1);
    const ch = json.animations[0].channels[0], chBefore = before.json.animations[0].channels[0];
    expect(ch.target).toEqual(chBefore.target);
    expect(json.nodes[ch.target.node].name).toBe(before.json.nodes[chBefore.target.node].name);
    // read back by another reader
    const doc = await io.readBinary(out), skin = doc.getRoot().listSkins()[0], count = skin.listJoints().length;
    expect(count).toBe(68 + rig.bones.length);
    const p = doc.getRoot().listMeshes()[0].listPrimitives()[0], J = p.getAttribute('JOINTS_0')!, W = p.getAttribute('WEIGHTS_0')!;
    const j = [0, 0, 0, 0], w = [0, 0, 0, 0];
    for (let i = 0; i < J.getCount(); i++) {
      J.getElement(i, j); W.getElement(i, w);
      for (const x of j) expect(x).toBeLessThan(count);
      expect(w[0] + w[1] + w[2] + w[3]).toBeCloseTo(1, 5);
    }
    expect(p.listTargets().length).toBe(1);
    expect(doc.getRoot().listAnimations().length).toBe(1);
  });

  it('stands at the bind pose as it did: every joint\'s world × inverse bind is S, and every point skins to S × p', async () => {
    const { out, io, rig, S, g } = await made();
    const { json } = parseGlb(out), worlds = nodeWorlds(json);
    const doc = await io.readBinary(out), skin = doc.getRoot().listSkins()[0], ibm = skin.getInverseBindMatrices()!.getArray()!;
    const joints: number[] = json.skins[0].joints;
    let worst = 0;
    const skinning = joints.map((node, k) => m4mul(worlds[node], ibm.subarray(k * 16, k * 16 + 16)));
    for (const M of skinning) for (let e = 0; e < 16; e++) worst = Math.max(worst, Math.abs(M[e] - S[e]));
    expect(worst).toBeLessThan(1e-5);
    // (and the other reader's world matrices are the same)
    skin.listJoints().forEach((node, k) => { const W = node.getWorldMatrix(); for (let e = 0; e < 16; e++) expect(W[e]).toBeCloseTo(worlds[joints[k]][e], 6); });
    // each new node where its bone stands
    rig.bones.forEach((b, i) => { const W = worlds[joints[68 + i]]; expect(dist([W[12], W[13], W[14]], b.world)).toBeLessThan(1e-6); });
    // each point, skinned through its new weights at the bind pose: S × p
    const prim = json.meshes[0].primitives[0], n = g.hang.length;
    expect(json.accessors[prim.attributes.POSITION].count).toBe(n);
    let off = 0;
    for (let i = 0; i < n; i++) {
      const p = [g.position[i * 3], g.position[i * 3 + 1], g.position[i * 3 + 2]], at = [0, 0, 0];
      for (let k = 0; k < 4; k++) { const w = rig.weights[i * 4 + k]; if (!w) continue; const q = m4point(skinning[rig.joints[i * 4 + k]], p); for (let c = 0; c < 3; c++) at[c] += w * q[c]; }
      off = Math.max(off, dist(at, m4point(S, p)));
    }
    expect(off).toBeLessThan(1e-5);
  });

  it('writes a bone\'s local place as translation, rotation and scale that put together again are its place', async () => {
    const { out, rig, S, ibm } = await made();
    const { json } = parseGlb(out), first = json.nodes[json.skins[0].joints[68]];
    // the first link under her hips: her hips' bind turn undone; a later link: a translation alone
    const expected = m4decompose(m4mul(m4invert(bindWorldOf(S, ibm, 1)), m4translation(rig.bones[0].world)));
    expect(first.translation.map((x: number) => +x.toFixed(9))).toEqual(expected.t.map((x) => +x.toFixed(9)));
    expect(first.rotation).toBeDefined();
    const second = json.nodes[json.skins[0].joints[69]];
    expect(second.rotation).toBeUndefined(); expect(second.scale).toBeUndefined();
    const d = [0, 1, 2].map((c) => rig.bones[1].world[c] - rig.bones[0].world[c]);
    for (let c = 0; c < 3; c++) expect(second.translation[c]).toBeCloseTo(d[c], 9);
    const back = m4compose(first.translation, first.rotation, first.scale ?? [1, 1, 1]), want = m4mul(m4invert(bindWorldOf(S, ibm, 1)), m4translation(rig.bones[0].world));
    for (let e = 0; e < 16; e++) expect(back[e]).toBeCloseTo(want[e], 6);
  });

  it('its nodes\' rotations are the simulation\'s at rest, so a node is posed by `localRotations()` as written', async () => {
    const { out, rig, S, ibm } = await made();
    const { json } = parseGlb(out), sim = createSwingSim(rig, rig.tuning, bindWorldOf(S, ibm, 1)), q = sim.localRotations();
    rig.bones.forEach((_, i) => {
      const r = json.nodes[json.skins[0].joints[68 + i]].rotation ?? [0, 0, 0, 1];
      const dot = Math.abs(r[0] * q[i * 4] + r[1] * q[i * 4 + 1] + r[2] * q[i * 4 + 2] + r[3] * q[i * 4 + 3]);
      expect(dot).toBeCloseTo(1, 6);
    });
  });

  it('says how far each tail stands clear of the colliders at rest', async () => {
    const { rig, S, ibm, colliders } = await made();
    const clear = restClearance(rig, colliders, S, ibm);
    rig.bones.forEach((b, i) => { if (b.link === 0) expect(clear[i]).toBe(Infinity); else expect(Number.isFinite(clear[i])).toBe(true); });
    const fatter = restClearance(rig, colliders.map((c) => ({ ...c, radius: c.radius + 0.05 })), S, ibm);
    rig.bones.forEach((b, i) => { if (b.link > 0) expect(fatter[i]).toBeCloseTo(clear[i] - 0.05, 6); });
    // the chain at her side (90°, over her left thigh) is the nearest her legs
    const side = rig.bones.findIndex((b) => b.chain === 3 && b.link === 1), front = rig.bones.findIndex((b) => b.chain === 0 && b.link === 1);
    expect(clear[side]).toBeLessThan(clear[front]);
  });

  it('is the same bytes each time, and refuses a file that has springs already or a rig made for another skin', async () => {
    const a = await made(), b = await made();
    expect(Buffer.from(a.out).equals(Buffer.from(b.out))).toBe(true);
    expect(() => addSwingBones(a.out, a.rig, { S: a.S, inverseBinds: a.ibm, parentJoint: 1 }, a.colliders, 'clothSkirt')).toThrow(/already/);
    expect(() => addSwingBones(a.glb, { ...a.rig, baseJoint: 67 }, { S: a.S, inverseBinds: a.ibm, parentJoint: 1 }, a.colliders, 'clothSkirt')).toThrow(/made for 67/);
    const wrong = Float32Array.from(a.ibm); wrong[13] += 0.01;
    expect(() => addSwingBones(a.glb, a.rig, { S: a.S, inverseBinds: wrong, parentJoint: 1 }, a.colliders, 'clothSkirt')).toThrow(/not the file's/);
    // with a center and no colliders
    const { json } = parseGlb(addSwingBones(a.glb, a.rig, { S: a.S, inverseBinds: a.ibm, parentJoint: 1 }, [], 'clothSkirt', { center: 0 }));
    const ext = json.extensions.VRMC_springBone;
    expect(ext.colliders).toBeUndefined(); expect(ext.colliderGroups).toBeUndefined();
    expect(ext.springs[0].colliderGroups).toBeUndefined(); expect(ext.springs[0].center).toBe(0);
  });

  it('gives the tee its own chains', async () => {
    const { out, rig } = await made(TEE_SWING);
    const ext = parseGlb(out).json.extensions.VRMC_springBone;
    expect(ext.springs.length).toBe(TEE_SWING.chains);
    expect(ext.springs[0].joints.length).toBe(TEE_SWING.links + 1);
    expect(ext.springs[0].joints[0]).toMatchObject({ stiffness: TEE_SWING.stiffness, dragForce: TEE_SWING.dragForce, gravityPower: TEE_SWING.gravityPower, hitRadius: TEE_SWING.hitRadius });
    expect(rig.bones.length).toBe(TEE_SWING.chains * (TEE_SWING.links + 1));
  });
});
