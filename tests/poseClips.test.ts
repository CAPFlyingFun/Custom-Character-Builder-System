/** Fixed poses written into a game file as one-frame STEP animations; and the test of whether two poses differ. */
import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { MeshoptDecoder } from 'meshoptimizer';
import { parseGlb, readGlbImage } from '../src/sarahlab/gameSkin/dressedFile';
import { addPoseClips, clipsDiffer, type PoseClip } from '../src/sarahlab/gameSkin/poseClips';

const io = async () => { await MeshoptDecoder.ready; return new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.decoder': MeshoptDecoder }); };
const s = Math.SQRT1_2;

describe.each(['public/models/game/sarah-game-8k.glb', 'public/models/game/male-game-8k.glb'])('addPoseClips on %s', (file) => {
  const glb = new Uint8Array(readFileSync(file));
  const { json } = parseGlb(glb);
  const joints: string[] = json.skins[0].joints.map((j: number) => json.nodes[j].name);
  const clips: PoseClip[] = [
    { name: 'pose:test', extras: { id: 'test' }, tracks: [
      { node: joints[0], translation: [0, 0.1, 0.2], rotation: [0, 2, 0, 2] },
      { node: joints[1], rotation: [s, 0, 0, s] },
      { node: joints[2], rotation: [0, 0, 3, 4] },
      { node: 'NoSuchBone', rotation: [0, 0, 0, 1] },
    ] },
    { name: 'pose:ghost', tracks: [{ node: 'NoSuchBone', rotation: [0, 0, 0, 1] }, { node: 'Nope', translation: [1, 2, 3] }] },
  ];

  it('writes one STEP animation per clip with normalised outputs; the rest of the file as it was', async () => {
    const { glb: out, missing } = addPoseClips(glb, clips);
    expect(missing).toEqual(['NoSuchBone', 'Nope', 'clip:pose:ghost']);
    const a = parseGlb(glb), b = parseGlb(out);
    expect(b.bin.subarray(0, a.bin.length)).toEqual(a.bin);
    expect(b.json.buffers[0].byteLength).toBe(b.bin.length);
    expect(b.json.animations.length).toBe(1);
    expect(b.json.animations[0].extras).toEqual({ id: 'test' });
    expect(readGlbImage(out, 'gameColour').bytes).toEqual(readGlbImage(glb, 'gameColour').bytes);

    const io1 = await io();
    const before = (await io1.readBinary(glb)).getRoot().listMeshes()[0].listPrimitives()[0].getAttribute('POSITION')!.getCount();
    const doc = await io1.readBinary(out);
    expect(doc.getRoot().listMeshes()[0].listPrimitives()[0].getAttribute('POSITION')!.getCount()).toBe(before);
    const anims = doc.getRoot().listAnimations();
    expect(anims.map((x) => x.getName())).toEqual(['pose:test']);
    const ch = anims[0].listChannels();
    expect(ch.map((c) => `${c.getTargetNode()!.getName()}:${c.getTargetPath()}`).sort()).toEqual([`${joints[0]}:rotation`, `${joints[0]}:translation`, `${joints[1]}:rotation`, `${joints[2]}:rotation`].sort());
    const get = (n: string, p: string) => ch.find((c) => c.getTargetNode()!.getName() === n && c.getTargetPath() === p)!;
    expect(ch.length).toBe(4);
    for (const c of ch) {
      const sm = c.getSampler()!;
      expect(sm.getInterpolation()).toBe('STEP');
      expect([...sm.getInput()!.getArray()!]).toEqual([0]);
      expect(sm.getInput()!.getCount()).toBe(1);
    }
    expect(ch.every((c) => c.getSampler()!.getInput() === ch[0].getSampler()!.getInput())).toBe(true);
    const q0 = get(joints[0], 'rotation').getSampler()!.getOutput()!.getArray()!;
    expect([...q0].map((x) => +x.toFixed(6))).toEqual([0, 0.707107, 0, 0.707107]);
    const q2 = get(joints[2], 'rotation').getSampler()!.getOutput()!.getArray()!;
    expect([...q2].map((x) => +x.toFixed(6))).toEqual([0, 0, 0.6, 0.8]);
    expect([...get(joints[0], 'translation').getSampler()!.getOutput()!.getArray()!].map((x) => +x.toFixed(6))).toEqual([0, 0.1, 0.2]);
  }, 60000);

  it('keeps animations the file already has, and a second call adds after them', async () => {
    const once = addPoseClips(glb, [clips[0]]).glb;
    const twice = addPoseClips(once, [{ name: 'pose:two', tracks: [{ node: joints[0], rotation: [0, 0, 0, 1] }] }]);
    expect(twice.missing).toEqual([]);
    const doc = await (await io()).readBinary(twice.glb);
    expect(doc.getRoot().listAnimations().map((x) => x.getName())).toEqual(['pose:test', 'pose:two']);
    expect(addPoseClips(glb, [clips[1]]).glb).toBe(glb);
  }, 60000);

  it('keeps them small: one buffer view, a value written once, and (still) a node no clip turns left out of all', () => {
    const rest = (k: number) => (json.nodes[json.skins[0].joints[k]].rotation ?? [0, 0, 0, 1]) as [number, number, number, number];
    const twoClips: PoseClip[] = [
      { name: 'pose:a', tracks: [{ node: joints[0], rotation: [0, 0, 0, 1], translation: [0, 0.9, 0] }, { node: joints[3], rotation: rest(3) }, { node: joints[4], rotation: [s, 0, 0, s] }] },
      { name: 'pose:b', tracks: [{ node: joints[0], rotation: [0, 0, 0, 1], translation: [0, 0.5, 0] }, { node: joints[3], rotation: rest(3) }, { node: joints[4], rotation: rest(4) }] },
    ];
    const plain = addPoseClips(glb, twoClips), still = addPoseClips(glb, twoClips, { still: true });
    const a = parseGlb(glb).json, b = parseGlb(plain.glb).json, c = parseGlb(still.glb).json;
    expect(b.bufferViews.length).toBe(a.bufferViews.length + 1);
    // the time, and each distinct value once: the hips' two turns are one
    const distinct = new Set(twoClips.flatMap((cl) => cl.tracks.flatMap((t) => [t.rotation && `r${t.rotation.map((x) => x.toFixed(6))}`, t.translation && `t${t.translation}`].filter(Boolean))));
    expect(plain.tracks).toBe(8);
    expect(plain.values).toBe(1 + distinct.size);
    expect(plain.values).toBeLessThan(1 + plain.tracks);
    expect(b.accessors.length).toBe(a.accessors.length + plain.values);
    // joint 3 at its own rotation in both clips: left out of both; joint 4, turned in one, in both
    const named = (j: any) => j.animations.map((x: any) => x.channels.map((ch: any) => j.nodes[ch.target.node].name).sort());
    expect(named(c)).toEqual([[joints[0], joints[0], joints[4]].sort(), [joints[0], joints[0], joints[4]].sort()]);
    expect(still.tracks).toBe(6);
  });

  it('refuses a zero quaternion', () => {
    expect(() => addPoseClips(glb, [{ name: 'bad', tracks: [{ node: joints[0], rotation: [0, 0, 0, 0] }] }])).toThrow(/zero quaternion/);
  });
});

describe('clipsDiffer', () => {
  const clip = (r: [number, number, number, number], t?: [number, number, number]): PoseClip => ({ name: 'c', tracks: [{ node: 'a', rotation: r, translation: t }] });
  const deg = (d: number): [number, number, number, number] => [Math.sin((d * Math.PI) / 360), 0, 0, Math.cos((d * Math.PI) / 360)];
  it('a sign flip is the same turn', () => {
    expect(clipsDiffer(clip([0, 0, 0, 1]), clip([0, 0, 0, -1]), 0.1)).toBe(false);
    expect(clipsDiffer(clip(deg(40)), clip(deg(40).map((x) => -x) as any), 0.1)).toBe(false);
  });
  it('2 degrees differs at a threshold of 1, not at 3', () => {
    expect(clipsDiffer(clip(deg(0)), clip(deg(2)), 1)).toBe(true);
    expect(clipsDiffer(clip(deg(0)), clip(deg(2)), 3)).toBe(false);
  });
  it('translation by the metres threshold; a node in one clip alone differs', () => {
    expect(clipsDiffer(clip([0, 0, 0, 1], [0, 0, 0]), clip([0, 0, 0, 1], [0, 0.004, 0]), 1)).toBe(false);
    expect(clipsDiffer(clip([0, 0, 0, 1], [0, 0, 0]), clip([0, 0, 0, 1], [0, 0.006, 0]), 1)).toBe(true);
    expect(clipsDiffer(clip([0, 0, 0, 1], [0, 0, 0]), clip([0, 0, 0, 1], [0, 0.05, 0]), 1, 0.1)).toBe(false);
    expect(clipsDiffer(clip([0, 0, 0, 1]), { name: 'd', tracks: [] }, 1)).toBe(true);
    expect(clipsDiffer(clip([0, 0, 0, 1]), { name: 'd', tracks: [{ node: 'b', rotation: [0, 0, 0, 1] }] }, 1)).toBe(true);
  });
});
