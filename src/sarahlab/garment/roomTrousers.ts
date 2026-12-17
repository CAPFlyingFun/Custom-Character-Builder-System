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
import { JOGGERS, joggerLegs, otherLegSkin, tailorJoggers, type JoggerParams, type TailoredJoggers } from './trousers';
import type { BodyInput } from './types';

/**
 * Its waistband's own edge rests this far round her more than her girth where it sits (metres): the elastic. Cut with the
 * seat's ease (`JOGGERS.ease.seat`), it would hang off her hips; at her girth and this, it grips and the cloth under it
 * gathers. GAME TUNING.
 */
export const WAIST_GRIP = 0.02;

/** Its cloth's bend compliance: GAME TUNING (a tee's is BEND_COMPLIANCE, 1e-5; at it a jogger stood stiff, a lump on each hip). */
export const JOGGERS_BEND = 1e-4;
/**
 * Its cloth against the room's tee (CLOTH_TUNE_DEFAULT): as heavy as gravity (the tee's WEIGHT is half of it) and held to
 * her skin a fifth as firmly (GRIP 0.15 up and down her, 0.03 across), so it hangs from its waistband and falls past her
 * hips; with the tee's grip and weight its legs rode up to her thighs (pictured). It stretches as the tee does: stiffer
 * (give 1e-7, up to 1.1x), her legs' jump from standing to mid-stride as her walk begins, in one frame, tore it to
 * twenty-five times its length (MEASURED), where at the tee's it walks whole. GAME TUNING.
 */
export const JOGGERS_CLOTH: Partial<ClothSettings> = Object.freeze({ gravity: [0, -981, 0] as [number, number, number], friction: 0.15, frictionAcross: 0.03 });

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
  /** Its bend compliance (`JOGGERS_BEND` absent). */
  readonly bendCompliance?: number;
  /** Its waistband's own edge this much round her more than her girth (`WAIST_GRIP` absent). */
  readonly waistGrip?: number;
  /** Its cloth over the room's (`JOGGERS_CLOTH` absent). */
  readonly cloth?: Partial<ClothSettings>;
  /**
   * Its cuffs held at her ankles as its waistband is held at her waist (absent: held; false, they hang): a jogger's cuff is
   * elastic. Hanging, its legs rode up her shins as she walked and sat, a stride's knee pushing each up and nothing
   * bringing it down again (pictured, on her and on him).
   */
  readonly cuffs?: boolean;
  /** Bound where it lies as it settles, as a tee is (GarmentCloth's `rebindAtSettle`): true absent. */
  readonly rebindAtSettle?: boolean;
}

export class RoomTrousers {
  readonly tailored: TailoredJoggers;
  readonly cloth: GarmentCloth;
  capsules: CapsuleRequest = { arms: false, legs: false, stool: null };
  private readonly options: RoomTrousersOptions;
  private capsuleBuffer: Capsules | undefined;
  /** Each particle's leg (`joggerLegs`), and her vertices each leg's cloth may not take as its skin (`otherLegSkin`). */
  readonly legOf!: Int8Array;
  readonly otherSkin!: Int8Array;

  /** How many of its particles are bound now to skin of her other leg (a probe's: none, by `rebindOk`). */
  crossed(): number {
    const b = this.cloth.boundNow, L = this.legOf, O = this.otherSkin;
    let k = 0;
    for (let p = 0; p < L.length; p++) { const g = L[p]; if (g && (O[b.tri[p * 3]] === g || O[b.tri[p * 3 + 1]] === g || O[b.tri[p * 3 + 2]] === g)) k++; }
    return k;
  }

  constructor(options: RoomTrousersOptions) {
    this.options = options;
    const design = options.designRest ?? ((measure: () => void) => measure());
    const rig = options.rig ?? SARAH_V2_RIG;
    let input!: BodyInput;
    design(() => { input = bodyInputOf(options.body, rig === SARAH_V2_RIG ? { belly: 1 } : {}, { ...rig, scale: options.scale, offset: options.offset }); });
    this.tailored = tailorJoggers(input, { scale: options.scale, offset: options.offset, params: options.params ?? JOGGERS });
    const t = this.tailored, J = rig.joints;
    // bound where it lies as it settles, as a tee is, but a leg's cloth never to her other leg (`rebindOk`: between her
    // thighs a leg's cloth lies as near her other thigh as its own; a probe counts it, `crossed`). Held where it was
    // TAILORED instead (`rebindAtSettle` false), the waistband was snapped back to where it was laid and the cloth thrown
    // off her as it was let hang (MEASURED: torn to seventeen times its length)
    const legOf = joggerLegs(t.sewn, t.draft), other = otherLegSkin(input, t.legs);
    this.legOf = legOf; this.otherSkin = other;
    const rebindOk = (p: number, a: number, b: number, c: number) => { const g = legOf[p]; return g === 0 || (other[a] !== g && other[b] !== g && other[c] !== g); };
    const grip = Math.min(1, Math.max(0.6, (t.waist.girth + (options.waistGrip ?? WAIST_GRIP)) / Math.max(1e-6, t.waist.cut)));
    this.cloth = new GarmentCloth({
      body: options.body, sewn: t.sewn, binding: t.binding, trunkOnly: t.placed.trunkOnly, armBones: rig.armBones,
      carryPairs: [[J.hip[0], J.pelvis], [J.hip[1], J.pelvis]],
      settings: { ...options.settings, ...(options.cloth ?? JOGGERS_CLOTH), restScale: REST_SCALE * (options.fitScale ?? 1) }, standOff: options.standOff, material: options.material, unitsPerMetre: options.unitsPerMetre,
      tailoredShape: (measure) => design(() => tailoredShape(options.body, measure)),
      held: options.cuffs === false ? 'waist' : ['waist', 'hem'], neckBand: grip, armpitRule: false, rebindOk, rebindAtSettle: options.rebindAtSettle ?? true, bendCompliance: options.bendCompliance ?? JOGGERS_BEND,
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
