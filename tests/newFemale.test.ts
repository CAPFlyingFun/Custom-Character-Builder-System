/**
 * THE NEW FEMALE MODEL's room file (Joshua, 2026-12-01: "Add as a second version for now…", scaled to adult height and her
 * pictures re-saved smaller: "Yes…", "Yes…"): `scripts/newFemale/make.mjs` from the delivered `PregnantMom.glb` (the
 * release's: 196 MB, more than GitHub takes). What the room's copy must still be: her skeleton, meshes, shapes and
 * weights as delivered, 1.68 m tall, every picture WebP and no larger than 2048 a side, and a file the site can hold.
 */
import { describe, expect, it } from 'vitest';
import { statSync } from 'node:fs';
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';

const FILE = 'public/models/new-female.glb';

describe('the new female model as the room loads it', () => {
  it('is 1.68 m tall, her 63-bone metarig, her eleven parts with her four shapes, her pictures WebP at 2048 and under', async () => {
    const doc = await new NodeIO().registerExtensions(ALL_EXTENSIONS).read(FILE), root = doc.getRoot();
    // her height: the highest point of any part at rest
    let top = -Infinity, bottom = Infinity;
    for (const m of root.listMeshes()) for (const p of m.listPrimitives()) { const a = p.getAttribute('POSITION')!; top = Math.max(top, a.getMax([])[1]); bottom = Math.min(bottom, a.getMin([])[1]); }
    expect(top).toBeCloseTo(1.68, 3);
    expect(Math.abs(bottom)).toBeLessThan(0.002);
    // her skeleton as delivered: one skin, 63 joints, the metarig's names
    const skins = root.listSkins();
    expect(skins).toHaveLength(1);
    const joints = skins[0].listJoints().map((j) => j.getName());
    expect(joints).toHaveLength(63);
    for (const name of ['spine', 'spine.006', 'upper_arm.L', 'forearm.R', 'hand.L', 'f_index.03.R', 'thigh.L', 'shin.R', 'toe.L']) expect(joints).toContain(name);
    // her parts: eight of her body (by material), her two outfits and her hair; her four shapes on all but her hair
    const parts = root.listMeshes().flatMap((m) => m.listPrimitives().map((p) => ({ material: p.getMaterial()?.getName(), targets: p.listTargets().length, names: (m.getExtras()?.targetNames as string[] | undefined) ?? [] })));
    expect(parts.map((p) => p.material)).toEqual(['Head', 'Body', 'Arm', 'Leg', 'Nails', 'Eyelash', 'Eye_R', 'Eye_L', 'Dress1', 'Dress2', 'Hairs']);
    for (const p of parts) if (p.material !== 'Hairs') { expect(p.targets).toBe(4); expect(p.names).toEqual(['Belly', 'Brest', 'Hips', 'Thies']); }
    // every point's weights sum to one
    for (const m of root.listMeshes()) for (const p of m.listPrimitives()) {
      const W = p.getAttribute('WEIGHTS_0')!.getArray()!;
      for (let i = 0; i < W.length; i += 4) expect(Math.abs(W[i] + W[i + 1] + W[i + 2] + W[i + 3] - 1)).toBeLessThan(2e-3);
    }
    // her pictures
    for (const t of root.listTextures()) { expect(t.getMimeType()).toBe('image/webp'); for (const s of t.getSize()!) expect(s).toBeLessThanOrEqual(2048); }
    // and a file the site holds (GitHub takes none over 100 MB)
    expect(statSync(FILE).size).toBeLessThan(20e6);
  }, 120_000);
});
