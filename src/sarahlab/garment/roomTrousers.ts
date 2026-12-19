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
import { fabricRestOf, REST_SCALE, tailoredShape } from './roomGarment';
import { measureBody } from './measure';
import { JOGGERS, SHELL_AREA_EXTRA, joggerLegs, otherLegSkin, outlineReach, shellParams, tailorJoggers, type JoggerParams, type LegMeasure, type TailoredJoggers } from './trousers';
import type { BodyInput } from './types';
import { SKIRT_CORD, WaistCord, tightOf } from '../skirt/waistCord';
import { SKIRT_CUT, cordOutlineRound } from '../skirt/skirtDraft';
import { cordFollow } from '../skirt/waistCord';
import { RoomShell } from './roomShell';
import { SHELL } from './shellSpans';

/**
 * ITS WAIST CORD, EXACTLY A SKIRT'S (Joshua, 2026-12-18, of the joggers sitting low with her bikini showing over them: "how
 * did we do the skirts? I thought we had a wristband with adjustable tightness to keep it from falling down… we need to do
 * the same with the pants"; "make it exactly like the skirt and see how that works first"): `skirt/waistCord.ts`'s
 * `WaistCord` on its waistband's line (trousers.ts `joggerLine`, the same 72 columns round the same kind of axis as a
 * skirt's ring) -- an elastic loop started `SKIRT_CORD.startUp` over the line (her front `front.up`) where her outline lets
 * it, let fall onto her and held by her hips' skin and its elastic, in her rest frame as her pelvis carries it, TIGHTNESS
 * its length (`tight`), LET IT FALL to the floor (`falling`). Its carried waistband (GarmentCloth's `heldCarry`) goes where
 * the cord has gone: each carried particle's place where it settled, moved by the cord's move from the line at its own way
 * round her (`carryShift`), then carried by her pelvis. The cord reads her skin under it off the waistband's own top edge
 * (the edge particle nearest each column, last frame). Not drawn as a tube: a jogger's waistband is its own band.
 */
export const JOGGERS_CORD = Object.freeze({ on: true });

/**
 * ITS EXTRA SKIN'S WAISTBAND IS LEVEL IN HER PELVIS (FIT 0; roomShell.ts `level`): each particle of its edge, and of the
 * `rings` rows under it less and less so, where her skin carries it but at its own height as her pelvis stands -- moved
 * along her pelvis's up to it -- all round her. On her skin alone, seated at her 100 and 200% the skin at her hips' sides
 * rode up with her thighs and took its edge up in two peaks a hand tall (pictured with her body hidden); carried whole by her
 * pelvis as the cloth's is (her skin at the small of her back), its top stood in teeth under her belly standing and in
 * spikes seated, where the carried and the skin-borne met (pictured). GAME TUNING.
 */
export const SHELL_WAIST_LEVEL = Object.freeze({ on: true, rings: 3 });

/**
 * Its waistband's own edge rests this far round her more than her girth where it sits (metres): the elastic. Cut with the
 * seat's ease (`JOGGERS.ease.seat`), it would hang off her hips; at her girth and this, it grips and the cloth under it
 * gathers. GAME TUNING.
 */
export const WAIST_GRIP = 0.02;

/**
 * Its cloth's bend compliance: GAME TUNING (a tee's is BEND_COMPLIANCE, 1e-5; at it a jogger stood stiff, a lump on each
 * hip; at 1e-4 the lump was smaller; at 3e-4, with less ease over her seat, the cloth lies on her hip's side -- MEASURED).
 */
export const JOGGERS_BEND = 3e-4;
/**
 * Its cloth against the room's tee (CLOTH_TUNE_DEFAULT): as heavy as gravity (the tee's WEIGHT is half of it) and held to
 * her skin a fifth as firmly (GRIP 0.15 up and down her, 0.03 across), so it hangs from its waistband and falls past her
 * hips; with the tee's grip and weight its legs rode up to her thighs (pictured). It stretches as the tee does: stiffer
 * (give 1e-7, up to 1.1x), her legs' jump from standing to mid-stride as her walk begins, in one frame, tore it to
 * twenty-five times its length (MEASURED), where at the tee's it walks whole. GAME TUNING.
 */
export const JOGGERS_CLOTH: Partial<ClothSettings> = Object.freeze({ gravity: [0, -981, 0] as [number, number, number], friction: 0.15, frictionAcross: 0.03, floorDepth: 2.5 });

/**
 * Drawn this far out from where it is simulated (metres), along her skin's normal: a fleece's thickness, and over her
 * springs' play as she walks (her thighs' springs move her drawn skin up to a centimetre, which her skin under the cloth
 * follows on the CPU as well as it can) -- at the tee's 3 mm her skin showed through a thigh in patches mid-stride
 * (pictured). GAME TUNING.
 */
export const JOGGERS_LIFT = 0.006;

/**
 * ITS CUFFS ARE ON A LEASH (`cuffs` 'leash', as it is; GarmentCloth's `heldLeash`): free, at their full weight, within
 * `CUFF_LEASH` of their place at her ankle, and past that drawn back toward it by `CUFF_PULL` of the way a substep. Each
 * cuff's own edge is an elastic, drawn in to her girth where it sits and `CUFF_GRIP` more. GAME TUNING, all MEASURED in the
 * room (her walk's moments, standing and seated):
 * - PINNED there (even softly, at 0.02 of the way a substep), a stride's bent knee and swung thigh wanted more length
 *   than lay between its cuff and its waistband, and its leg was pulled open in front, her shin through it, in most
 *   moments of a walk (430 to 920 of its edges past 1.4 times their length);
 * - FREE, her bent knee seated drew its cuffs up her calves to her knees, stretched two and three times round (their
 *   rings' middles 49 cm off the floor seated), and standing they lay over her shoes.
 */
export const CUFF_LEASH = 0.03;
/**
 * EACH LEG'S CLOTH IS TETHERED to where it lies on her (GarmentCloth's `tethers`): under her crotch a particle may go
 * `LEG_TETHER` (metres) from where its binding carries it and is drawn back past that by `LEG_TETHER_PULL` of the way a
 * substep -- inside it, it hangs and slides as cloth. Untethered, a striding shin went out through the front of its leg in
 * some moments of a walk (her skin's floors and her legs' capsules push a particle straight out of her, and the cloth
 * round a fast shin was pushed aside, not along: MEASURED, its edges three and four times their length there). GAME TUNING.
 */
export const LEG_TETHER = 0.04;
export const LEG_TETHER_PULL = 0.1;
export const CUFF_PULL = 0.05;
export const CUFF_GRIP = 0.015;

/**
 * EACH LEG A CHAIN OF CAPSULES INSIDE HER SKIN, carried by her own bones (`legChains`): stations down each leg from
 * `top` under her crotch to `ankle` over her ankle joint, `step` apart, each the middle of her leg there and `share` of
 * the largest circle inside its outline (so the chain is inside her skin all the way, and only catches cloth that has
 * gone into her). A station over her knee is carried by her thigh's bone, from her knee down by her shin's. Her skin's
 * floor under each particle is one plane, from the nearest of her it walked to, and a walk is local: cloth that has gone
 * round a limb can keep a plane on its far side (clothSim.ts `floorDepth`). A capsule is solid and moves with her a
 * substep at a time. GAME TUNING; MEASURED in the room, inside her skin by 3 to 11 mm standing.
 */
export const LEG_CHAIN = Object.freeze({ top: 0.03, ankle: 0.04, step: 0.06, share: 0.85 });

/**
 * LATCHED, ITS WAISTBAND AT THE SMALL OF HER BACK RIDES HER SKIN (`latch`; GarmentCloth's `heldCarryShare`): within `loose`
 * degrees of her back's middle its waistband is held by its own spot of her skin, from `held` on carried whole by her
 * pelvis, eased between. Carried by her pelvis all round, seated at her 200% it stood off the small of her back in a flap
 * a hand high (her pelvis tips back as she sits, her lower back does not -- pictured); held by her skin all round, her
 * seat's skin slid down her as she sat and took the joggers off her seat (pictured). As a skirt's back (clothSkirt.ts
 * `SKIRT_BACK`). GAME TUNING.
 */
export const JOGGERS_BACK = Object.freeze({ loose: 55, held: 115, pin: 0.3 });
/** Each particle's share of the pelvis's carry (`JOGGERS_BACK`), by its laid place's angle round her axis (0, cz). */
function carryShares(placed: Float32Array, cz: number): Float32Array {
  const n = placed.length / 3, out = new Float32Array(n), a0 = (JOGGERS_BACK.loose * Math.PI) / 180, a1 = (JOGGERS_BACK.held * Math.PI) / 180;
  for (let p = 0; p < n; p++) {
    const d = Math.PI - Math.abs(Math.atan2(placed[p * 3], placed[p * 3 + 2] - cz)), u = Math.min(1, Math.max(0, (d - a0) / (a1 - a0)));
    out[p] = u * u * (3 - 2 * u);
  }
  return out;
}

/** A cuff's own edge's share of its length as cut, drawn in to her girth where it sits and `grip` more (0.6 .. 1). */
function cuffGrip(t: TailoredJoggers, grip: number): number {
  const legs = t.legs, y = t.draft.hemY;
  let girth = 0, n = 0;
  for (const L of legs.legs) { if (!L.length) continue; let l = L[0]; for (const q of L) if (Math.abs(q.y - y) < Math.abs(l.y - y)) l = q; girth += l.girth; n++; }
  // its edge as cut: every piece's hem edge, both legs (four edges, two to a cuff)
  let cut = 0;
  for (const piece of t.draft.pattern.pieces) { const e = piece.edges.find((q) => q.name === 'hem'); if (!e) continue; for (let i = 1; i < e.points.length; i++) cut += Math.hypot(e.points[i][0] - e.points[i - 1][0], e.points[i][1] - e.points[i - 1][1]); }
  if (!n || !(cut > 0)) return 1;
  return Math.min(1, Math.max(0.6, (girth / n + grip) / (cut / 2)));
}

interface LegStation { readonly bone: number; readonly at: THREE.Vector3; readonly r: number }

/** Each leg's stations (`LEG_CHAIN`): its bone, its place in her bind space (bindMatrix x her rest), its radius (metres). */
function legChains(body: THREE.SkinnedMesh, legs: LegMeasure, rig: GarmentRig): LegStation[][] {
  const J = rig.joints, m = new THREE.Matrix4(), toRest = body.bindMatrix.clone().invert(), restY = (bone: number) => {
    const p = new THREE.Vector3().setFromMatrixPosition(m.copy(body.skeleton.boneInverses[bone]).invert()).applyMatrix4(toRest);
    return p.y * rig.scale + rig.offset[1];
  };
  const out: LegStation[][] = [];
  for (let s = 0; s < 2; s++) {
    const L = legs.legs[s], kneeY = restY(J.knee[s]), chain: LegStation[] = [];
    if (!L.length) { out.push(chain); continue; }
    const from = legs.crotchY - LEG_CHAIN.top, to = legs.ankleY + LEG_CHAIN.ankle;
    for (let y = from; y >= to - 1e-9; y -= LEG_CHAIN.step) {
      // the level nearest y (they are LEG_STEP apart)
      let l = L[0];
      for (const q of L) if (Math.abs(q.y - y) < Math.abs(l.y - y)) l = q;
      let r = Infinity;
      for (let k = 0; k < 24; k++) { const a = (k / 24) * Math.PI * 2; r = Math.min(r, outlineReach(l.hull, l.x, l.z, Math.cos(a), Math.sin(a))); }
      if (!(r > 0.01 && r < 0.2)) continue;
      const geom = new THREE.Vector3((l.x - rig.offset[0]) / rig.scale, (l.y - rig.offset[1]) / rig.scale, (l.z - rig.offset[2]) / rig.scale).applyMatrix4(body.bindMatrix);
      chain.push({ bone: l.y > kneeY ? J.hip[s] : J.knee[s], at: geom, r: r * LEG_CHAIN.share });
    }
    out.push(chain);
  }
  return out;
}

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
  /** Its cuffs on a leash (`CUFF_LEASH`, absent), pinned at her ankles as its waistband is ('held'), or free ('free'). */
  readonly cuffs?: 'leash' | 'held' | 'free';
  /** How firmly a leash or a pin draws them back, of the way a substep (`CUFF_PULL` absent). */
  readonly cuffHold?: number;
  /** Each leg's tether (metres: `LEG_TETHER` absent; 0 none). */
  readonly legTether?: number;
  /** Its leash (metres: `CUFF_LEASH` absent). */
  readonly cuffLeash?: number;
  /** Each cuff's own edge this much round her more than her girth where it sits (`CUFF_GRIP` absent). */
  readonly cuffGrip?: number;
  /** Bound where it lies as it settles, as a tee is (GarmentCloth's `rebindAtSettle`): true absent. */
  readonly rebindAtSettle?: boolean;
  /** Drawn this far out from where it is simulated, metres (`JOGGERS_LIFT` absent). */
  readonly drawLift?: number;
  /** Drawn out along her skin's normal, not its own (GarmentCloth's `liftAlongSkin`): on absent. */
  readonly liftAlongSkin?: boolean;
  /** Each leg's chain of capsules inside her skin (`LEG_CHAIN`): on absent. */
  readonly legChains?: boolean;
  /**
   * ITS WAISTBAND LATCHED AT HER HIPS AND GIVING WAY UNDER HER BELLY (trousers.ts `JOGGERS_LATCH`; Joshua, 2026-12-17: "Lock
   * the pants top like how you did the skirt that as the belly grows it gives way"): cut on her as she stands now
   * (`input`, her shape fields and every morph she wears but her pose's and her motion's, as a skirt is), on its line --
   * `inside` how far inside the under-belly leggings' waistband each of `input`'s points is (`bottomCut.hoopInside`),
   * `belly` her belly's share; `skin` all of her triangles, her opening's area among them, as `input` has them (at her
   * 200% the under-belly line runs over her opening's area, where her drawn list has a hole, and was not found round her
   * in front -- MEASURED; a skirt's the same) -- its own level waist and her legs read off her at her 0% (`designRest`); its waistband
   * carried whole by her pelvis once it has settled (GarmentCloth's `heldCarry`). The room cuts it again as her shape
   * changes (as a skirt is), so it is not let out for her shape as a tee is (no `tailoredShape`). Absent: as it was.
   */
  /** Latched, its waistband's pin at the small of her back, of a full one (`JOGGERS_BACK.pin` absent; 1: carried there by her skin instead, `heldCarryShare`). A probe's. */
  readonly backPin?: number;
  readonly latch?: { readonly input: BodyInput; readonly inside: ArrayLike<number> | null; readonly belly: number; readonly skin?: ArrayLike<number> | null; readonly carry?: boolean };
  /** Latched and carried: its waist cord (`JOGGERS_CORD`), at this TIGHTNESS (0..1; `SKIRT_CORD.tight` absent); false: none (its waistband carried where it settled, as before). */
  readonly cord?: boolean;
  readonly tight?: number;
  /** World units of the room's floor (let fall, nothing goes under it). */
  readonly floor?: number;
  /**
   * ITS FIT (Joshua, 2026-12-18: "Can you not make the pants cloth and like an extra skin, or maybe between skin and cloth?"):
   * 0 its extra skin (`roomShell.ts`: nothing simulated), 1 its cloth (absent: 1). Between: NOT DONE (its cloth, for now).
   */
  readonly fit?: number;
  /** Its extra skin against `SHELL` (a probe's). */
  readonly shellTune?: Partial<typeof SHELL>;
  /** Her vertices in her opening's area (1 a vertex): its extra skin stands `areaExtra` (`SHELL_AREA_EXTRA` absent) further off them. */
  readonly area?: Uint8Array | null;
  readonly areaExtra?: number;
}

export class RoomTrousers {
  readonly tailored: TailoredJoggers;
  readonly cloth: GarmentCloth;
  /** Its extra skin (FIT 0, `roomShell.ts`), drawn in its cloth's place; null: its cloth. */
  readonly shell: RoomShell | null = null;
  /** What is drawn of it: its extra skin, or its cloth. */
  get mesh(): THREE.Mesh { return this.shell?.mesh ?? this.cloth.mesh; }
  /** Its particles now (world, 3 each, particle order): the extra skin's, or the cloth's. */
  get positions(): Float32Array { return this.shell ? this.shell.positions : this.cloth.positions; }
  /** Her skin under each particle as last found (world). */
  contactsNow(): { point: Float32Array; normal: Float32Array; standOff: Float32Array } { return this.shell ? this.shell.contactsNow() : this.cloth.contactsNow(); }
  capsules: CapsuleRequest = { arms: false, legs: false, stool: null };
  private readonly options: RoomTrousersOptions;
  private capsuleBuffer: Capsules | undefined;
  private allCapsules: Capsules | undefined;
  /** Each leg's capsule chain (`LEG_CHAIN`), and whether it is worn (a probe may switch it). */
  private readonly chains: LegStation[][];
  chainsOn: boolean;
  /** Its waist cord (`JOGGERS_CORD`), or null. */
  readonly cord: WaistCord | null = null;
  /** the line as cut (her rest frame, metres: columns x 3), the cord's points now, her skin under them, the edge particle read for each column, each particle's way round her in columns */
  private readonly cordRing: Float32Array | null = null;
  private readonly cordAt: Float32Array | null = null;
  private readonly cordSkin: { point: Float32Array; normal: Float32Array } | null = null;
  private readonly cordPick: Int32Array | null = null;
  private readonly cordColumn: Float32Array | null = null;
  private readonly cordShift: Float32Array | null = null;
  private cordPrimed = false;
  private readonly cm = new THREE.Matrix4();
  private readonly cmInv = new THREE.Matrix4();
  private readonly cBind = new THREE.Matrix4();
  private readonly cBindInv = new THREE.Matrix4();
  private readonly cv = new THREE.Vector3();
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
    const latch = options.latch;
    // (at FIT 0 its extra skin is laid as well, `SHELL.off` off her outline, from its own close pattern: `shellParams`)
    const shellOff = (options.fit ?? 1) <= 0 ? (options.shellTune?.off ?? SHELL.off) : undefined, shellAsk = shellOff !== undefined ? { shell: shellOff, shellArea: options.area ? { verts: options.area, extra: options.areaExtra ?? SHELL_AREA_EXTRA } : null } : {};
    const params = shellOff !== undefined ? shellParams(options.params ?? JOGGERS, shellOff) : options.params ?? JOGGERS;
    if (latch) {
      // its own level waist on her at her 0% (on a grown belly her waist and high hip are read on her bump), and her legs
      const own = measureBody(input), ownY = own.highHip.y + (own.waist.y - own.highHip.y) * params.waist;
      this.tailored = tailorJoggers(latch.input, { scale: options.scale, offset: options.offset, params, latch: { inside: latch.inside, belly: latch.belly, ownY, legs: input }, ...shellAsk });
      input = latch.input;
    } else this.tailored = tailorJoggers(input, { scale: options.scale, offset: options.offset, params, ...shellAsk });
    const t = this.tailored, J = rig.joints, backPin = options.backPin ?? JOGGERS_BACK.pin;
    // bound where it lies as it settles, as a tee is, but a leg's cloth never to her other leg (`rebindOk`: between her
    // thighs a leg's cloth lies as near her other thigh as its own; a probe counts it, `crossed`). Held where it was
    // TAILORED instead (`rebindAtSettle` false), the waistband was snapped back to where it was laid and the cloth thrown
    // off her as it was let hang (MEASURED: torn to seventeen times its length)
    const legOf = joggerLegs(t.sewn, t.draft), other = otherLegSkin(input, t.legs);
    this.legOf = legOf; this.otherSkin = other;
    const tetherLen = options.legTether ?? LEG_TETHER, tethers = new Float32Array(legOf.length);
    if (tetherLen > 0) for (let p = 0; p < legOf.length; p++) if (legOf[p] !== 0) tethers[p] = tetherLen;
    const rebindOk = (p: number, a: number, b: number, c: number) => { const g = legOf[p]; return g === 0 || (other[a] !== g && other[b] !== g && other[c] !== g); };
    const grip = Math.min(1, Math.max(0.6, (t.waist.girth + (options.waistGrip ?? WAIST_GRIP)) / Math.max(1e-6, t.waist.cut)));
    // (a cuff's elastic: her leg's girth where it sits against its own edge as cut, both legs' mean)
    const cuffs = options.cuffs ?? 'leash', cuff = cuffGrip(t, options.cuffGrip ?? CUFF_GRIP);
    this.cloth = new GarmentCloth({
      body: options.body, sewn: t.sewn, binding: t.binding, trunkOnly: t.placed.trunkOnly, armBones: rig.armBones,
      carryPairs: [[J.hip[0], J.pelvis], [J.hip[1], J.pelvis]],
      settings: { ...options.settings, ...(options.cloth ?? JOGGERS_CLOTH), restScale: REST_SCALE * (options.fitScale ?? 1) }, standOff: options.standOff, material: options.material, unitsPerMetre: options.unitsPerMetre,
      ...(latch ? { ...(latch.carry === false ? {} : { heldCarry: J.pelvis, ...(backPin < 1 ? { heldPinShare: Float32Array.from(carryShares(t.placed.positions, t.draft.line?.cz ?? 0), (k) => backPin + (1 - backPin) * k) } : { heldCarryShare: carryShares(t.placed.positions, t.draft.line?.cz ?? 0) }) }), ...(latch.skin ? { skinTriangles: latch.skin } : {}) } : { tailoredShape: (measure: () => void) => design(() => tailoredShape(options.body, measure)) }),
      held: cuffs === 'free' ? 'waist' : ['waist', 'hem'], heldHold: { hem: options.cuffHold ?? CUFF_PULL }, ...(cuffs === 'leash' ? { heldLeash: { hem: options.cuffLeash ?? CUFF_LEASH } } : {}), bands: { hem: cuff }, neckBand: grip, armpitRule: false, neighbourSeed: true, tethers, tetherPull: LEG_TETHER_PULL, rebindOk, rebindAtSettle: options.rebindAtSettle ?? true, bendCompliance: options.bendCompliance ?? JOGGERS_BEND,
      drawLift: (options.drawLift ?? JOGGERS_LIFT) * options.unitsPerMetre, liftAlongSkin: options.liftAlongSkin !== false, fabricRest: fabricRestOf(t.placed.positions, options.fabricScale ?? options.scale, options.offset),
    });
    this.cloth.mesh.name = 'sarah-procedural-joggers';
    this.chains = legChains(options.body, t.legs, rig);
    this.chainsOn = options.legChains !== false;
    // ITS WAIST CORD (`JOGGERS_CORD`), latched and carried
    const line = t.draft.line, waistOpening = t.sewn.openings.find((o) => o.edges.some((e) => e.endsWith(':waist')));
    if (latch && latch.carry !== false && line && waistOpening && options.cord !== false && JOGGERS_CORD.on) {
      const C = line.cols, step = (Math.PI * 2) / C, ring = new Float32Array(C * 3);
      // (its ring as a skirt's is cut: the line's reach and the skirt's `ease` -- at the line's own reach its start was held
      // in at her sides, 2.2 cm up where a skirt's is 3, and it came to rest 1.8 cm under the skirt's there: MEASURED at her 100%)
      const ease = SKIRT_CUT.ease;
      for (let c = 0; c < C; c++) { const R = line.r[c] + ease; ring[c * 3] = Math.sin(c * step) * R; ring[c * 3 + 1] = line.y[c]; ring[c * 3 + 2] = line.cz + Math.cos(c * step) * R; }
      (this as { cord: WaistCord | null }).cord = new WaistCord([0, line.cz], ring, C, tightOf({ tight: options.tight }), cordOutlineRound(latch.input, C, [0, line.cz], line.y));
      const n = t.sewn.count, P = t.shell ? t.shell.placed.positions : t.placed.positions, col = new Float32Array(n), angle = (p: number) => { let a = Math.atan2(P[p * 3], P[p * 3 + 2] - line.cz) / step; if (a < 0) a += C; return a; };
      for (let p = 0; p < n; p++) col[p] = angle(p);
      // (each column's skin is read off the waistband's top edge particle nearest it round her)
      const pick = new Int32Array(C).fill(-1), best = new Float32Array(C).fill(Infinity);
      for (const p of waistOpening.particles) for (let c = 0; c < C; c++) { let d = Math.abs(col[p] - c); d = Math.min(d, C - d); if (d < best[c]) { best[c] = d; pick[c] = p; } }
      const self = this as unknown as { cordRing: Float32Array; cordAt: Float32Array; cordSkin: { point: Float32Array; normal: Float32Array }; cordPick: Int32Array; cordColumn: Float32Array; cordShift: Float32Array };
      self.cordRing = ring; self.cordAt = new Float32Array(C * 3); self.cordSkin = { point: new Float32Array(C * 3), normal: new Float32Array(C * 3) }; self.cordPick = pick; self.cordColumn = col; self.cordShift = new Float32Array(n * 3);
      this.cBind.copy(options.body.bindMatrix); this.cBindInv.copy(options.body.bindMatrix).invert();
      this.cloth.carryShift = self.cordShift;
    }
    // ITS EXTRA SKIN (FIT 0): its waistband on her skin as the rest of it is, level in her pelvis (`SHELL_WAIST_LEVEL`), its cord's move followed
    // from its waistband down `SKIRT_CORD.follow`, as a skirt's places are
    if (t.shell) {
      const n = t.sewn.count, waist = waistOpening ? new Uint8Array(n) : null;
      if (waist && waistOpening) for (const p of waistOpening.particles) waist[p] = 1;
      // (its band level in her pelvis, `SHELL_WAIST_LEVEL`: its edge and the rows under it, each its share less and less)
      let level: Float32Array | null = null;
      if (SHELL_WAIST_LEVEL.on && latch && latch.carry !== false && waist) {
        const R = SHELL_WAIST_LEVEL.rings, ring = new Int32Array(n).fill(-1), E = t.sewn.edges, nb: number[][] = Array.from({ length: n }, () => []);
        for (let e = 0; e + 1 < E.length; e += 2) { nb[E[e]].push(E[e + 1]); nb[E[e + 1]].push(E[e]); }
        let front: number[] = [];
        for (let p = 0; p < n; p++) if (waist[p]) { ring[p] = 0; front.push(p); }
        for (let r = 1; r <= R; r++) { const next: number[] = []; for (const p of front) for (const q of nb[p]) if (ring[q] < 0) { ring[q] = r; next.push(q); } front = next; }
        level = new Float32Array(n);
        for (let p = 0; p < n; p++) if (ring[p] >= 0) level[p] = 1 - ring[p] / (R + 1);
      }
      let follow: Float32Array | null = null;
      const col = this.cordColumn;
      if (this.cord && line && col) {
        const C = line.cols, Ps = t.shell.placed.positions;
        follow = new Float32Array(n);
        for (let p = 0; p < n; p++) {
          if (waist?.[p]) { follow[p] = 1; continue; }
          const a = col[p], i = Math.floor(a) % C, j = (i + 1) % C, u = a - Math.floor(a), y = line.y[i] * (1 - u) + line.y[j] * u;
          follow[p] = cordFollow(y - Ps[p * 3 + 1]);
        }
      }
      (this as { shell: RoomShell | null }).shell = new RoomShell({
        body: options.body, sewn: t.sewn, binding: t.shell.binding, places: t.shell.placed.positions, scale: options.scale, offset: options.offset, unitsPerMetre: options.unitsPerMetre,
        material: options.material, armBones: rig.armBones, trunkOnly: t.shell.placed.trunkOnly, skinTriangles: latch?.skin ?? null, bone: J.pelvis,
        level, follow, spanAlso: t.shell.crotch, anchored: Uint8Array.from(t.shell.waist), extra: t.shell.extra,
        fabricRest: fabricRestOf(t.shell.placed.positions, options.fabricScale ?? options.scale, options.offset), ...(options.shellTune ? { tune: options.shellTune } : {}),
      });
    }
  }

  /** Laid afresh (a pose switch: GarmentCloth's `restart`), its cord back where it started, to fall again (as a skirt's). */
  restart(carry = false): void { if (this.cord && !this.cord.falling) { this.cord.reset(); this.cordPrimed = false; } if (this.shell) this.shell.restart(); else this.cloth.restart(carry); }
  /** Its waist cord's TIGHTNESS (0..1), at once. */
  setTight(t: number): void { if (this.cord) this.cord.tight = t; }
  /** LET IT FALL off her to the floor (true), or put it back on her (false: the cord where it started, the cloth laid afresh). */
  setFalling(on: boolean): void {
    const cord = this.cord;
    // (its extra skin is not let fall: NOT DONE)
    if (!cord || cord.falling === on || this.shell) return;
    cord.falling = on;
    this.cloth.loose = on;
    this.cloth.ground = on && this.options.floor !== undefined ? this.options.floor : null;
    if (!on) { cord.reset(); this.cordPrimed = false; this.cloth.restart(false); }
  }
  get falling(): boolean { return !!this.cord?.falling; }

  /**
   * One frame of its waist cord: her skin under its points (the waistband's top edge, last frame, into her rest frame), her
   * rest frame's down, the step, and each particle's shift from the line by where the cord is now (`carryShift`).
   */
  private stepCord(dt: number): void {
    const cord = this.cord, ring = this.cordRing, at = this.cordAt, skin = this.cordSkin, pick = this.cordPick, col = this.cordColumn, shift = this.cordShift;
    if (!cord || !ring || !at || !skin || !pick || !col || !shift) return;
    const M = this.cloth.carryMatrixNow(this.cm);
    if (!M) return;
    const o = this.options, inv = this.cmInv.copy(M).invert(), v = this.cv, C = cord.columns, P = skin.point, N = skin.normal;
    // (her rest frame: carried back by her pelvis into her bind frame, out of it into her geometry, into metres)
    const toRest = (x: number, y: number, z: number, out: Float32Array, k: number) => {
      v.set(x, y, z).applyMatrix4(inv).applyMatrix4(this.cBindInv);
      out[k] = v.x * o.scale + o.offset[0]; out[k + 1] = v.y * o.scale + o.offset[1]; out[k + 2] = v.z * o.scale + o.offset[2];
    };
    if (this.cordPrimed) {
      for (let c = 0; c < C; c++) {
        const i = c * 3;
        if (!(this.shell ?? this.cloth).skinUnder(pick[c], P, N, i)) { N[i] = N[i + 1] = N[i + 2] = 0; continue; }
        toRest(P[i], P[i + 1], P[i + 2], P, i);
        v.set(N[i], N[i + 1], N[i + 2]).transformDirection(inv).transformDirection(this.cBindInv);
        N[i] = v.x; N[i + 1] = v.y; N[i + 2] = v.z;
      }
      v.set(0, -1, 0).transformDirection(inv).transformDirection(this.cBindInv);
      const down: [number, number, number] = [v.x, v.y, v.z];
      // (let fall: the floor under her middle, in her rest frame)
      if (cord.falling && o.floor !== undefined) {
        let mx = 0, mz = 0;
        for (let c = 0; c < C; c++) { mx += ring[c * 3]; mz += ring[c * 3 + 2]; }
        v.set((mx / C - o.offset[0]) / o.scale, 0, (mz / C - o.offset[2]) / o.scale).applyMatrix4(this.cBind).applyMatrix4(M);
        const f = new Float32Array(3);
        toRest(v.x, o.floor + (SKIRT_CORD.casing / 2) * o.unitsPerMetre, v.z, f, 0);
        cord.floor = f[1];
      }
      cord.step(dt, down, skin);
    }
    this.cordPrimed = true;
    // each particle's move: the cord's from the line at its own way round her, in her bind frame
    cord.points(at);
    const n = col.length, b = this.cBind.elements;
    for (let p = 0; p < n; p++) {
      const a = col[p], i = Math.floor(a) % C, j = (i + 1) % C, u = a - Math.floor(a);
      const dx = ((at[i * 3] - ring[i * 3]) * (1 - u) + (at[j * 3] - ring[j * 3]) * u) / o.scale;
      const dy = ((at[i * 3 + 1] - ring[i * 3 + 1]) * (1 - u) + (at[j * 3 + 1] - ring[j * 3 + 1]) * u) / o.scale;
      const dz = ((at[i * 3 + 2] - ring[i * 3 + 2]) * (1 - u) + (at[j * 3 + 2] - ring[j * 3 + 2]) * u) / o.scale;
      shift[p * 3] = b[0] * dx + b[4] * dy + b[8] * dz; shift[p * 3 + 1] = b[1] * dx + b[5] * dy + b[9] * dz; shift[p * 3 + 2] = b[2] * dx + b[6] * dy + b[10] * dz;
    }
  }

  /** (a probe's) The capsules it was last stepped with: segment ends and radii, world units. */
  lastCapsules(): { a: number[]; b: number[]; radius: number[] } | null {
    const c = this.allCapsules ?? this.capsuleBuffer;
    return c ? { a: Array.from(c.a), b: Array.from(c.b), radius: Array.from(c.radius) } : null;
  }

  /** How many capsules the legs' chains make now. */
  get chainCapsules(): number { return this.chainsOn ? this.chains.reduce((n, c) => n + Math.max(0, c.length - 1), 0) : 0; }

  /** One frame of the cloth, her capsules read from her as she is now. */
  frame(dt: number): void {
    this.stepCord(dt);
    // its extra skin: nothing simulated (its cloth is not stepped)
    if (this.shell) { this.shell.shift = this.cord ? this.cordShift : null; this.shell.frame(); return; }
    const J = (this.options.rig ?? SARAH_V2_RIG).joints;
    const caps = bodyCapsules(this.options.body, { shoulder: J.shoulder, elbow: J.elbow, wrist: J.wrist, hip: J.hip, knee: J.knee }, this.tailored.measure, this.capsules, this.options.unitsPerMetre, this.capsuleBuffer);
    this.capsuleBuffer = caps;
    const chained = this.chainCapsules;
    if (!chained) { this.cloth.frame(dt, caps.count ? caps : undefined); return; }
    // the legs' chains after her own capsules (the stool, seated), in world units as she stands this frame
    const count = caps.count + chained, all = this.allCapsules && this.allCapsules.count === count ? this.allCapsules : { count, a: new Float32Array(count * 3), b: new Float32Array(count * 3), radius: new Float32Array(count) };
    this.allCapsules = all;
    all.a.set(caps.a.subarray(0, caps.count * 3)); all.b.set(caps.b.subarray(0, caps.count * 3)); all.radius.set(caps.radius.subarray(0, caps.count));
    const body = this.options.body, bones = body.skeleton.bones, inv = body.skeleton.boneInverses, toWorld = new THREE.Matrix4().multiplyMatrices(body.matrixWorld, body.bindMatrixInverse);
    const carry = new Map<number, THREE.Matrix4>(), p = new THREE.Vector3(), q = new THREE.Vector3(), u = this.options.unitsPerMetre;
    const at = (st: LegStation, out: THREE.Vector3) => {
      let m4 = carry.get(st.bone);
      if (!m4) { m4 = new THREE.Matrix4().multiplyMatrices(bones[st.bone].matrixWorld, inv[st.bone]).premultiply(toWorld); carry.set(st.bone, m4); }
      return out.copy(st.at).applyMatrix4(m4);
    };
    let k = caps.count;
    for (const chain of this.chains) for (let i = 0; i + 1 < chain.length; i++, k++) {
      at(chain[i], p); at(chain[i + 1], q);
      all.a[k * 3] = p.x; all.a[k * 3 + 1] = p.y; all.a[k * 3 + 2] = p.z; all.b[k * 3] = q.x; all.b[k * 3 + 1] = q.y; all.b[k * 3 + 2] = q.z;
      all.radius[k] = Math.min(chain[i].r, chain[i + 1].r) * u;
    }
    this.cloth.frame(dt, all);
  }

  dispose(): void { this.shell?.dispose(); this.cloth.dispose(); }
}
