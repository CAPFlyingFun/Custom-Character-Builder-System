/**
 * THE CLOTH JOGGERS IN THE ROOM (stage 2; Joshua, 2026-12-16, of his own clothes: "Sweatpants / joggers"; and "start the
 * rest"): tailored to her as she stands (`trousers.ts` `tailorJoggers`: her legs measured, the pattern drafted, meshed,
 * sewn, laid round her and bound) and worn as the procedural tee is (`GarmentCloth`), held by its WAISTBAND as a tee is by
 * its neckline (`held: 'waist'`) -- its own edge resting at her girth there (`WAIST_GRIP`), the elastic that gathers it --
 * and hanging from there by the room's cloth, its cuffs weighing as a hem does.
 *
 * - Every particle is her trunk's (never her arm's: her hands hang beside her thighs), and each leg's under her crotch
 *   is bound to that leg (`trousers.ts` `bindJoggers`).
 * - Seated, pushed out of the stool's capsule. Not her arms': her forearms hang against her hips, and pushed out of them
 *   the cloth at her hips stood out in two lumps, a forearm's shape, from her elbows to her wrists (pictured). Nor her
 *   thighs': her legs are its floor where it is bound, as a tee's are its body's, and a thigh's capsule is one radius hip
 *   to knee (capsules.ts: for a tee's front seated).
 * - A pose switch lays it where it is bound unless her thighs have turned more than CARRY_FROM_DEG against her pelvis
 *   (garmentCloth.ts), then carries it by its own bones as it hung.
 *
 * three.js, the room's side. A probe puts it on (`joggers`); not yet an outfit.
 */
import * as THREE from 'three';
import type { Capsules, ClothSettings } from '../clothSim';
import { bodyInputOf, SARAH_V2_RIG, type GarmentRig } from './bodyInput';
import { bodyCapsules, type CapsuleRequest } from './capsules';
import { GarmentCloth } from './garmentCloth';
import { DRAW_LIFT, fabricRestOf, REST_SCALE, tailoredShape } from './roomGarment';
import { JOGGERS, tailorJoggers, type JoggerParams, type TailoredJoggers } from './trousers';
import type { BodyInput } from './types';

/**
 * Its waistband's own edge rests this far round her more than her girth where it sits (metres): the elastic. Cut with the
 * seat's ease (`JOGGERS.ease.seat`), it would hang off her hips; at her girth and this, it grips and the cloth under it
 * gathers. GAME TUNING.
 */
export const WAIST_GRIP = 0.02;

export interface RoomTrousersOptions {
  readonly body: THREE.SkinnedMesh;
  readonly settings: Partial<ClothSettings>;
  readonly standOff: number;
  readonly unitsPerMetre: number;
  readonly scale: number;
  readonly offset: readonly [number, number, number];
  readonly material: THREE.Material;
  readonly params?: JoggerParams;
  /** The body's rig (its joints, its arm bones): hers unsaid. */
  readonly rig?: GarmentRig;
  /** Runs `measure` with her rest shape as designed at 0% belly (the room's, as for the tee); absent, as she stands. */
  readonly designRest?: (measure: () => void) => void;
  /** Metres a unit of the fabric's rest surface (as `RoomGarment`'s). */
  readonly fabricScale?: number;
  /** The FIT dial against its default (as `RoomGarment`'s). */
  readonly fitScale?: number;
}

export class RoomTrousers {
  readonly tailored: TailoredJoggers;
  readonly cloth: GarmentCloth;
  capsules: CapsuleRequest = { arms: false, legs: false, stool: null };
  private readonly options: RoomTrousersOptions;
  private capsuleBuffer: Capsules | undefined;

  constructor(options: RoomTrousersOptions) {
    this.options = options;
    const design = options.designRest ?? ((measure: () => void) => measure());
    const rig = options.rig ?? SARAH_V2_RIG;
    let input!: BodyInput;
    design(() => { input = bodyInputOf(options.body, rig === SARAH_V2_RIG ? { belly: 1 } : {}, { ...rig, scale: options.scale, offset: options.offset }); });
    this.tailored = tailorJoggers(input, { scale: options.scale, offset: options.offset, params: options.params ?? JOGGERS });
    const t = this.tailored, J = rig.joints;
    const grip = Math.min(1, Math.max(0.6, (t.waist.girth + WAIST_GRIP) / Math.max(1e-6, t.waist.cut)));
    this.cloth = new GarmentCloth({
      body: options.body, sewn: t.sewn, binding: t.binding, trunkOnly: t.placed.trunkOnly, armBones: rig.armBones,
      carryPairs: [[J.hip[0], J.pelvis], [J.hip[1], J.pelvis]],
      settings: { ...options.settings, restScale: REST_SCALE * (options.fitScale ?? 1) }, standOff: options.standOff, material: options.material, unitsPerMetre: options.unitsPerMetre,
      tailoredShape: (measure) => design(() => tailoredShape(options.body, measure)),
      held: 'waist', neckBand: grip, armpitRule: false,
      drawLift: DRAW_LIFT * options.unitsPerMetre, fabricRest: fabricRestOf(t.placed.positions, options.fabricScale ?? options.scale, options.offset),
    });
    this.cloth.mesh.name = 'sarah-procedural-joggers';
  }

  /** One frame of the cloth, her capsules read from her as she is now. */
  frame(dt: number): void {
    const J = (this.options.rig ?? SARAH_V2_RIG).joints;
    const caps = bodyCapsules(this.options.body, { shoulder: J.shoulder, elbow: J.elbow, wrist: J.wrist, hip: J.hip, knee: J.knee }, this.tailored.measure, this.capsules, this.options.unitsPerMetre, this.capsuleBuffer);
    this.capsuleBuffer = caps;
    this.cloth.frame(dt, caps.count ? caps : undefined);
  }

  dispose(): void { this.cloth.dispose(); }
}
