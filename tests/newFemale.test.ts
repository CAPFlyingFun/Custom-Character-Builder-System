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
import { PropertyBinding } from 'three';
import { NEW_FEMALE_OUTFITS, NEW_FEMALE_OUTFIT_PARTS, isNewFemale } from '../src/sarahlab/sarahLabTool';

const FILE = 'public/models/new-female.glb';

describe('the new female model as the room loads it', () => {
  it('is 1.70 m to the top of her head as ours is, her 63-bone metarig, her eleven parts with her four shapes, her pictures WebP at 2048 and under', async () => {
    const doc = await new NodeIO().registerExtensions(ALL_EXTENSIONS).read(FILE), root = doc.getRoot();
    // her height: the top of her head's skin at rest (our female base model's, MEASURED 1.7000), her hair above it
    let top = -Infinity, hair = -Infinity, bottom = Infinity;
    for (const m of root.listMeshes()) for (const p of m.listPrimitives()) {
      const a = p.getAttribute('POSITION')!;
      if (p.getMaterial()?.getName() === 'Head') top = Math.max(top, a.getMax([])[1]);
      hair = Math.max(hair, a.getMax([])[1]); bottom = Math.min(bottom, a.getMin([])[1]);
    }
    expect(top).toBeCloseTo(1.70, 3);
    expect(hair).toBeGreaterThan(top);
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

  it('her two outfits are parts of her file by the names three gives them, one at a time, the first alone as she opens', async () => {
    // (Joshua, 2026-12-01: "there are two custom made outfits on the same model and why it is clashing")
    const doc = await new NodeIO().registerExtensions(ALL_EXTENSIONS).read(FILE);
    const meshNodes = doc.getRoot().listNodes().filter((n) => n.getMesh()).map((n) => PropertyBinding.sanitizeNodeName(n.getName()));
    for (const part of NEW_FEMALE_OUTFIT_PARTS) expect(meshNodes.filter((n) => n === part)).toHaveLength(1);
    for (const o of NEW_FEMALE_OUTFITS) { expect(o.parts.length).toBeLessThanOrEqual(1); for (const p of o.parts) expect(NEW_FEMALE_OUTFIT_PARTS).toContain(p); }
    expect(NEW_FEMALE_OUTFITS[0].parts).toHaveLength(1);
    expect(new Set(NEW_FEMALE_OUTFITS.map((o) => o.parts.join()))).toHaveProperty('size', NEW_FEMALE_OUTFITS.length);
    expect(isNewFemale('new-female') && !isNewFemale('v2-body') && !isNewFemale('male-base')).toBe(true);
  }, 120_000);
});
