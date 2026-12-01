/**
 * THE SHAPE OF A FACE IN A GAME SKIN'S FILE (`gameSkin/faceTargets.ts`, laid by `scripts/gameSkin/make.mts`): one target a
 * face slider, named as the room weighs it (`face:<slider>`); on her body file's own points and on his, through each
 * body's face frame, each target is the room's own field at +1 in the file's own units -- read here against the field in
 * space at her rest place as her bones give it (`scripts/preview/body.mjs`), and his as the hair toolkit's own frame gives
 * it (`scripts/hair/head.mjs`), and taken back into the file by that toolkit's frame -- and nothing below the neck moves.
 */
import { beforeAll, describe, expect, it } from 'vitest';
import { gltfIo, loadBody, type PreviewBody } from '../scripts/preview/body.mjs';
import { BODIES, fromRest, toRest, type HairBody } from '../scripts/hair/head.mjs';
import { FACE_HEAD, FACE_REST_OFFSET, FACE_REST_SCALE, HER_FACE, type FaceFrame } from '../src/sarahlab/faceRig';
import { MALE_FACE } from '../src/sarahlab/maleFace';
import { FACE_SHAPE_BOX, FACE_SLIDERS, FACE_TYPES, NECK, faceShapeField } from '../src/sarahlab/faceShapes';
import { FACE_FIELD_PREFIX, faceFieldOn, faceFieldWeights, headPoints } from '../src/sarahlab/faceShapeFields';
import { FACE_TARGET_NAMES, faceTargets, type FaceTarget } from '../src/sarahlab/gameSkin/faceTargets';

/** A place in her rest metres as a point of her body file (its own units). */
const unit = (m: readonly number[]): number[] => m.map((x, k) => (x - FACE_REST_OFFSET[k]) / FACE_REST_SCALE);
/** A repeatable spread of numbers in 0..1. */
function spread(seed: number): () => number {
  let s = seed >>> 0;
  return () => { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 4294967296; };
}
/** Points all over a box of her rest metres, each with a unit normal, as a body file's points. */
function cloud(n: number, box: { x: [number, number]; y: [number, number]; z: [number, number] }, seed = 11): { pos: Float32Array; nrm: Float32Array } {
  const r = spread(seed), pos: number[] = [], nrm: number[] = [];
  for (let i = 0; i < n; i += 1) {
    const m = [box.x[0] + (box.x[1] - box.x[0]) * r(), box.y[0] + (box.y[1] - box.y[0]) * r(), box.z[0] + (box.z[1] - box.z[0]) * r()];
    const v = [r() - 0.5, r() - 0.5, r() - 0.5], l = Math.hypot(v[0], v[1], v[2]) || 1;
    pos.push(...unit(m)); nrm.push(v[0] / l, v[1] / l, v[2] / l);
  }
  return { pos: Float32Array.from(pos), nrm: Float32Array.from(nrm) };
}
const B = FACE_SHAPE_BOX;
const at = (a: ArrayLike<number>, v: number): [number, number, number] => [a[v * 3], a[v * 3 + 1], a[v * 3 + 2]];
const length = (a: ArrayLike<number>, v: number) => Math.hypot(a[v * 3], a[v * 3 + 1], a[v * 3 + 2]);

describe('a face slider as a game skin\'s target', () => {
  it('is named as the room weighs it, one a slider, in the sliders\' order', () => {
    expect(FACE_TARGET_NAMES).toEqual(FACE_SLIDERS.map((s) => `${FACE_FIELD_PREFIX}${s.id}`));
    expect(new Set(FACE_TARGET_NAMES).size).toBe(FACE_SLIDERS.length);
    const C = cloud(4000, { x: [B.xFrom, B.xTo], y: [B.yFrom, B.yTo], z: [B.zFrom, B.zTo] }), T = faceTargets(C.pos, C.nrm);
    expect(T.map((t) => t.name)).toEqual(FACE_TARGET_NAMES);
    expect(T.map((t) => t.id)).toEqual(FACE_SLIDERS.map((s) => s.id));
    for (const t of T) { expect(t.pos.length).toBe(C.pos.length); expect(t.nrm?.length).toBe(C.pos.length); expect(t.points, t.id).toBeGreaterThan(0); }
    // no normals given: no normals' change
    for (const t of faceTargets(C.pos, null)) expect(t.nrm).toBeNull();
  });

  it('is what a look\'s weights name: the room weighs a face by these names and no others, each by the slider\'s own number', () => {
    const r = spread(3), all: Record<string, number> = { noSuchSlider: 0.7 };
    for (const s of FACE_SLIDERS) all[s.id] = 2 * r() - 1;
    for (const look of [all, ...FACE_TYPES.map((t) => t.look)]) {
      const w = faceFieldWeights(look);
      for (const [name, x] of Object.entries(w)) {
        expect(FACE_TARGET_NAMES).toContain(name);
        expect(x).toBe(look[name.slice(FACE_FIELD_PREFIX.length)]);
      }
    }
    expect(Object.keys(faceFieldWeights(all)).length).toBe(FACE_SLIDERS.length);
  });

  it('leaves out a slider that moves none of a body\'s points', () => {
    // a body with nothing in the face's box: no target at all
    const hips = cloud(500, { x: [-0.15, 0.15], y: [0.8, 1.1], z: [-0.1, 0.1] });
    expect(faceTargets(hips.pos, hips.nrm)).toEqual([]);
    // a body of her nose's tip alone: her nose's sliders, and not her ears'
    const N = FACE_HEAD.noseTip, nose = cloud(300, { x: [N[0] - 0.004, N[0] + 0.004], y: [N[1] - 0.004, N[1] + 0.004], z: [N[2] - 0.004, N[2] + 0.004] });
    const ids = faceTargets(nose.pos, nose.nrm).map((t) => t.id);
    expect(ids).toContain('noseTip'); expect(ids).toContain('noseLength');
    expect(ids).not.toContain('earSize'); expect(ids).not.toContain('browHeight');
  });
});

/** A body's file as the generator reads it: its skin's primitive's POSITION and NORMAL, three numbers a point, its own units. */
async function fileOf(file: string): Promise<{ pos: Float32Array; nrm: Float32Array }> {
  const io = await gltfIo(), doc = await io.read(file);
  const prim = doc.getRoot().listMeshes()[0].listPrimitives().find((p) => p.getMaterial()?.getName() === 'Material_0');
  if (!prim) throw new Error(`${file}: no skin (Material_0)`);
  const read = (name: string) => {
    const a = prim.getAttribute(name)!, out = new Float32Array(a.getCount() * 3), e: number[] = [];
    for (let i = 0; i < a.getCount(); i += 1) { a.getElement(i, e); out[i * 3] = e[0]; out[i * 3 + 1] = e[1]; out[i * 3 + 2] = e[2]; }
    return out;
  };
  return { pos: read('POSITION'), nrm: read('NORMAL') };
}

interface Read { pos: Float32Array; nrm: Float32Array; rest: ArrayLike<number>; targets: FaceTarget[]; frame: FaceFrame; kit: HairBody }
const bodies: Record<'her' | 'him', Read> = {} as never;
beforeAll(async () => {
  // HER: her rest metres as her bones give them (body.mjs: bone 0's world matrix times its inverse bind)
  const her = await fileOf('public/models/sarah-v2-body-slim.glb'), herBody: PreviewBody = await loadBody({ picture: false });
  bodies.her = { ...her, rest: herBody.rest, targets: faceTargets(her.pos, her.nrm, HER_FACE.frame), frame: HER_FACE.frame, kit: BODIES.female };
  // HIM: his points taken into her rest metres by the hair toolkit's own frame (head.mjs, written apart from faceRig.ts)
  const him = await fileOf('public/models/male-base.glb'), rest = new Float64Array(him.pos.length);
  for (let v = 0; v < him.pos.length / 3; v += 1) rest.set(toRest(BODIES.male, at(him.pos, v)), v * 3);
  bodies.him = { ...him, rest, targets: faceTargets(him.pos, him.nrm, MALE_FACE.frame), frame: MALE_FACE.frame, kit: BODIES.male };
}, 60_000);

/** The point of a body nearest a place in her rest metres, and how far it is. */
function nearest(rest: ArrayLike<number>, q: readonly number[]): { v: number; d: number } {
  let v = -1, d = Infinity;
  for (let i = 0; i * 3 < rest.length; i += 1) { const e = Math.hypot(rest[i * 3] - q[0], rest[i * 3 + 1] - q[1], rest[i * 3 + 2] - q[2]); if (e < d) { d = e; v = i; } }
  return { v, d };
}
/** Its cheek: the most forward of its points 4.5 to 5.5 cm left of her middle, 1.525 to 1.535 m up (her rest metres). */
function cheekOf(rest: ArrayLike<number>): number {
  let v = -1;
  for (let i = 0; i * 3 < rest.length; i += 1) { const x = rest[i * 3], y = rest[i * 3 + 1]; if (x > 0.045 && x < 0.055 && y > 1.525 && y < 1.535 && (v < 0 || rest[i * 3 + 2] > rest[v * 3 + 2])) v = i; }
  return v;
}

for (const who of ['her', 'him'] as const) {
  describe(`${who === 'her' ? 'her' : 'his'} body file's face, as targets`, () => {
    it('has every slider, each the room\'s own field on the file\'s own points to the bit', () => {
      const b = bodies[who], points = headPoints(b.pos, b.frame);
      expect(b.targets.map((t) => t.name)).toEqual(FACE_TARGET_NAMES);
      for (const t of b.targets) {
        const f = faceFieldOn(t.id, b.pos, b.nrm, points, b.frame), named = new Uint8Array(b.pos.length / 3);
        expect(t.points).toBe(f.index.length);
        let unlike = 0, stray = 0;
        for (let k = 0; k < f.index.length; k += 1) {
          const v = f.index[k]; named[v] = 1;
          for (let c = 0; c < 3; c += 1) if (t.pos[v * 3 + c] !== f.pos[k * 3 + c] || t.nrm![v * 3 + c] !== f.nrm![k * 3 + c]) unlike += 1;
        }
        for (let v = 0; v < named.length; v += 1) if (!named[v] && (length(t.pos, v) > 0 || length(t.nrm!, v) > 0)) stray += 1;
        expect(unlike, t.id).toBe(0);
        expect(stray, t.id).toBe(0);
      }
    }, 30_000);

    it('moves its nose tip and its cheek as the field in space says there, in the file\'s own units', () => {
      const b = bodies[who], { v: nose, d } = nearest(b.rest, FACE_HEAD.noseTip), cheek = cheekOf(b.rest);
      // (its nose's tip is hers, through its frame: MEASURED 0.11 mm hers, 0.58 his)
      expect(d).toBeLessThan(0.002);
      expect(cheek).toBeGreaterThanOrEqual(0);
      for (const t of b.targets) for (const v of [nose, cheek]) {
        // the field at its rest place, taken back into the file by the toolkit's frame (a straight line: its turn and scale)
        const r = at(b.rest, v), dm = faceShapeField(t.id)(r), o = fromRest(b.kit, r), e = fromRest(b.kit, [r[0] + dm[0], r[1] + dm[1], r[2] + dm[2]]);
        for (let c = 0; c < 3; c += 1) expect(Math.abs(t.pos[v * 3 + c] - (e[c] - o[c])), `${t.id} at ${v === nose ? 'its nose' : 'its cheek'}`).toBeLessThan(1e-6);
      }
      const move = (id: string, v: number) => length(b.targets.find((t) => t.id === id)!.pos, v) * (who === 'her' ? FACE_REST_SCALE : 1);
      // (millimetres, MEASURED: her nose's tip 3.91 and 3.45, his 3.89 and 3.47; her cheek 6.94, his 7.25)
      expect(move('noseLength', nose)).toBeGreaterThan(0.003); expect(move('noseTip', nose)).toBeGreaterThan(0.003);
      expect(move('cheekFullness', cheek)).toBeGreaterThan(0.006);
      expect(move('noseTip', cheek)).toBe(0); expect(move('cheekFullness', nose)).toBe(0);
    }, 30_000);

    it('moves nothing below its neck', () => {
      // (a millimetre under the line every field is eased to nothing at: her rest metres as her bones give them stand
      // within 0.0002 mm of her face frame's, MEASURED)
      const b = bodies[who];
      let below = 0, moved = 0;
      for (let v = 0; v * 3 < b.rest.length; v += 1) {
        if (!(b.rest[v * 3 + 1] < NECK.from - 0.001)) continue;
        below += 1;
        for (const t of b.targets) if (length(t.pos, v) > 0 || length(t.nrm!, v) > 0) moved += 1;
      }
      expect(below).toBeGreaterThan(90_000);
      expect(moved).toBe(0);
    }, 30_000);
  });
}
