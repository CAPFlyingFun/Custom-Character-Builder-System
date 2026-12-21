/**
 * OUR TOES' OWN BONES (2026-12-21; Joshua, of five toes cut apart: "if we can rig the toes that would be cool"). Her rig has
 * one bone for all five toes of a foot (Bone_011 her left, Bone_006 her right, its joint across the roots of her toes), so a toe
 * of ours could only bend with the other four. Each toe of ours has two of its own, children of that bone:
 *  - its ROOT (her metatarsal's head, where the toe bends against her foot), on the toe's middle line carried straight back
 *    from where the line starts, `root` of her foot's length from its tip;
 *  - its MIDDLE JOINT (her big toe's one joint; a small toe's first, its last two left as one: they bend little), `middle` of the
 *    way from its tip back to its root.
 * Each bends about the line across her foot, level, square to the toe (`ToeJoint.axis`): turned the positive way the toe curls
 * under her foot. Where along her toes they are is GAME TUNING by the toes' length as a share of a foot's (a big toe some
 * 0.22 of the foot from its tip to its root, the second 0.19 and so on to the little toe's 0.125; a small toe's middle joint a
 * little under half way from its tip): her rig has no joints of her toes to measure them by.
 */
import type { HerToes, V3 } from './toes';

export const OWN_TOE_BONES = Object.freeze({
  /** each toe's root (metatarsal head) from its tip: a share of her foot's length, her big toe first */
  root: Object.freeze([0.22, 0.19, 0.17, 0.15, 0.125]),
  /** each toe's middle joint from its tip: a share of the way back to its root */
  middle: Object.freeze([0.43, 0.46, 0.46, 0.46, 0.46]),
  /** a middle joint no further from its tip than this share of the toe's length past its web */
  free: 0.6,
});

/** A toe's joints, in her rest metres: its root, its middle joint and its tip, and the way it bends (positive: under her foot). */
export interface ToeJoint { readonly root: V3; readonly middle: V3; readonly tip: V3; readonly axis: V3 }

const sub = (a: readonly number[], b: readonly number[]): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const add = (a: readonly number[], b: readonly number[], k = 1): V3 => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
const dot = (a: readonly number[], b: readonly number[]) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a: readonly number[], b: readonly number[]): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const unit = (a: readonly number[]): V3 => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };

/** Each toe's joints on a foot (`footLength`: her foot from her heel to her big toe's tip, metres). */
export function toeJoints(foot: HerToes, footLength: number, o = OWN_TOE_BONES): ToeJoint[] {
  return foot.toes.map((t, k) => {
    // its line from its tip back: the fitted part (its last point, the tip's own, left out), and on straight back past its start
    const line = t.line.slice(0, -1), tip = t.tip, back: V3[] = [tip, ...[...line].reverse()];
    const at = (d: number): V3 => {
      let run = 0;
      for (let i = 0; i + 1 < back.length; i++) { const seg = Math.hypot(...sub(back[i + 1], back[i])); if (run + seg >= d) return add(back[i], unit(sub(back[i + 1], back[i])), d - run); run += seg; }
      const n = back.length, way = unit(sub(back[n - 1], back[n - 2])); return add(back[n - 1], way, d - run);
    };
    // (its middle joint no further from its tip than `free` of its length past its web: her little toe is short, and at its share
    // of a foot's its middle joint was behind its web -- all of the toe on its middle bone, bent at its web -- MEASURED)
    let free = 0; { let run = 0; for (let i = 0; i + 1 < back.length; i++) { const seg = Math.hypot(...sub(back[i + 1], back[i])); if (dot(sub(back[i + 1], foot.frame.origin), foot.frame.way) < t.root) { free = run + seg * Math.max(0, Math.min(1, (dot(sub(back[i], foot.frame.origin), foot.frame.way) - t.root) / Math.max(1e-9, dot(sub(back[i], back[i + 1]), foot.frame.way)))); break; } run += seg; free = run; } }
    const dRoot = o.root[k] * footLength, root = at(dRoot), middle = at(Math.min(dRoot * o.middle[k], o.free * free));
    // bends about the level line square to the toe (its root to its tip seen from above), the positive way curling it under
    const along = unit([tip[0] - root[0], 0, tip[2] - root[2]]); let axis = unit(cross(along, [0, 1, 0]));
    // (turned about the axis a little, its tip goes down when it curls: the axis is the toe's way crossed with up, or its other way)
    const probe = cross(axis, sub(tip, root)); if (dot(probe, [0, 1, 0]) > 0) axis = [-axis[0], -axis[1], -axis[2]];
    return { root, middle, tip, axis };
  });
}

/** A bone of ours added after her rig's (as `poseChain` and the skinning read hers). */
export interface ToeBone { readonly name: string; readonly x: number; readonly y: number; readonly z: number; readonly parent: number }

/**
 * Our toes' bones for her two feet, numbered on from `base` (her rig's bone count): each foot's five roots then their five middle
 * joints' bones, each root a child of her foot's toe bone (`parents`: her left foot's, her right's), each middle joint's of its root.
 */
export function ownToeBones(feet: readonly (readonly ToeJoint[])[], parents: readonly [number, number], base: number): { bones: ToeBone[]; root: number[][]; middle: number[][] } {
  const bones: ToeBone[] = [], root: number[][] = [], middle: number[][] = [];
  feet.forEach((toes, f) => {
    const side = f === 0 ? 'L' : 'R';
    root.push(toes.map((j, k) => { bones.push({ name: `own_toe${side}${k}`, x: j.root[0], y: j.root[1], z: j.root[2], parent: parents[f] }); return base + bones.length - 1; }));
    middle.push(toes.map((j, k) => { bones.push({ name: `own_toe${side}${k}_mid`, x: j.middle[0], y: j.middle[1], z: j.middle[2], parent: root[f][k] }); return base + bones.length - 1; }));
  });
  return { bones, root, middle };
}
