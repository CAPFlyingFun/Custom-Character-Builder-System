/**
 * THE GAME SKINS: her full skin laid over with a new, lighter one at each size asked for (Joshua, 2026-11-28: "add new
 * (procedural) skin over the existing skin... link it to the skeleton/old skin points"; of its sizes: "Yes to both" -- about
 * 8k points for crowds, about 20k for a main character).
 *   npx tsx scripts/gameSkin/make.mts [--body female|male] [--points 8000,20000] [--rounds 12] [--out scripts/data/gameSkin]
 * HIS (`--body male`, Joshua, 2026-11-29: "start the clothes and male skin as well"): laid on his skin as the room draws him
 * -- his fingers cut apart, formed and closed as hers are (MEASURED in the room: 431 cuts, 20 holes) -- at his file's own
 * shape (his belly is the room's field, none at 0%: its 100% is the file's `shape:belly`, weighed by his belly's % / 100);
 * none of her zero shape, her navel's piece, her breasts' fold rule or her bigger bellies' sizing.
 * Stage 1 (this file so far): her skin welded, her sizes worked out (`sizing.ts`), a start made by meshoptimizer and the
 * skin remeshed on her (`remesh.ts`), and how near it lies to her, read back: written as `<out>/skin-<n>.json`.
 */
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import sharp from 'sharp';
import { MeshoptEncoder, MeshoptSimplifier } from 'meshoptimizer';
import { cloneDocument, meshopt, prune, quantize } from '@gltf-transform/functions';
import { Api } from 'xatlasjs/dist/node/api.mjs';
import createXAtlasModule from 'xatlasjs/dist/node/xatlas.js';
import { BODY_FILE, gltfIo, JOINTS, loadBody } from '../preview/body.mjs';
import { withoutShapes } from './roomCopy.mjs';
import { readMale } from '../male/maleSideLock.mjs';
import { hisBone } from '../../src/sarahlab/maleRig';
import { MALE_BELLY, maleBellyField } from '../../src/sarahlab/maleBelly';
import { SurfaceGrid } from '../../src/sarahlab/gameSkin/surfaceGrid';
import { remesh } from '../../src/sarahlab/gameSkin/remesh';
import { curvatureRadius, sizedAt, sizedFor } from '../../src/sarahlab/gameSkin/sizing';
import { findNipples, PART, regionShares, weld } from '../../src/sarahlab/gameSkin/weld';
import { FINGER_SPLIT, splitFingers } from '../../src/actor/fingerSplit';
import { formFingers, handBack } from '../../src/actor/ownFingers';
import { betterTris } from '../../src/actor/betterTris';
import { roundFills } from '../../src/actor/fingerFillShape';
import { nippleFields } from '../../src/sarahlab/nippleShape';
import * as THREE from 'three';
import { parseZeroRefine, ZERO_REFINE_PATH } from '../../src/sarahlab/zeroRefine';
import { NavelPiece } from '../../src/sarahlab/navelPiece';
import { navelMove } from '../../src/sarahlab/ownSkin/patches';
import { BELLY_TARGET } from '../../src/sarahlab/sarahLabTool';
import { encodeLink, gameLinkOf, linkValues, linkWeights, TURN_OWN, turnedFacing, vertexNormals, type LinkPoint } from '../../src/sarahlab/gameSkin/link';
import { bake, sample, tangents, type FillSkin, type Picture } from '../../src/sarahlab/gameSkin/bake';
import { FILL_LOOK } from '../../src/sarahlab/fingerFills';
import { faceTargets } from '../../src/sarahlab/gameSkin/faceTargets';
import { HER_FACE } from '../../src/sarahlab/faceRig';
import { MALE_FACE } from '../../src/sarahlab/maleFace';

/**
 * Under her breasts (her rest metres at her 0% belly; MEASURED off her file, the underside of her breast 10 cm from her
 * middle at 1.21 to 1.22 m, her nipples at 1.28 m 9 to 10 cm from it; the crease runs on round her breast's outer side to
 * her side): where the bake leaves her normal map off a triangle bridging a hollow of hers, all within the box, none `ease`
 * past it (GAME TUNING; held to 2 to 18 cm from her middle, the line stayed along each breast's outer underside).
 */
const FOLD_UNDER_BREASTS = Object.freeze({ y: [1.1, 1.3] as const, x: [0.0, 0.25] as const, z: -0.06, ease: 0.02 });
/** The game skin's picture, a side, by its points (GAME TUNING): a crowd's 1024, a main character's 2048. */
const PICTURE_SIDE = (points: number) => (points <= 10000 ? 1024 : 2048);
const SITE_OUT = arg2('site', 'public/models/game');
/** Whose skin: hers (the female base model's) or his (the male base model's). */
const MALE = arg2('body', 'female') === 'male';
/**
 * OUR OWN SKIN AS A GAME FILE (`--own <lay dir>`, 2026-12-23; Joshua, of the skin we lay ourselves: "start on steps 1 & 2" --
 * its own picture's layout and her look baked onto it, and worn in the room through the link): our skin as `trunk.mts` laid
 * it (`own-trunk.json`, her lips and navel as laid; her teeth and tongue left out: they want their own material), each of
 * its points linked to her skin where it lies on her (the nearest of her facing its way), and written by stage 2 as a game
 * skin is (`<site>/sarah-own.glb`, `-link.bin`, `-height.png`, `-her-uv.bin`). The room wears it as the game skins
 * (`gameSkin('own')`, GAME BODY › OWN). Hers alone.
 */
const OWN = arg2('own', '');
const BODY = MALE
  ? { file: 'public/models/male-base.glb', name: 'male-game', midX: MALE_BELLY.midX, colour: 'public/models/skins/male-base-skin-even-2048.webp', rough: null as string | null, height: 'public/models/skins/male-base-skin-height-2048.png' }
  : { file: BODY_FILE, name: 'sarah-game', midX: 0.0033, colour: 'public/models/skins/sarah-v2-skin-even-2048.webp', rough: 'public/models/skins/sarah-v2-skin-rough-2048.webp' as string | null, height: 'public/models/skins/sarah-v2-skin-height-2048.png' };
/** A joint's name in the body's rig (his are named one on from hers: maleRig.ts). */
const J = (k: keyof typeof JOINTS) => (MALE ? hisBone(JOINTS[k]) : JOINTS[k]);
function arg2(name: string, fallback: string) { const i = process.argv.indexOf(`--${name}`); return i > 0 ? process.argv[i + 1] : fallback; }
const arg = (name: string, fallback: string) => { const i = process.argv.indexOf(`--${name}`); return i > 0 ? process.argv[i + 1] : fallback; };
const sizes = arg('points', '8000,20000').split(',').map(Number);
const rounds = Number(arg('rounds', '12'));
const out = arg('out', 'scripts/data/gameSkin');
mkdirSync(out, { recursive: true });

const t0 = Date.now();
const doc = await (await gltfIo()).read(BODY.file);
const body = MALE ? loadHim(doc) : await loadBody({ picture: false });
const joints = doc.getRoot().listSkins()[0].listJoints();
const drawn = herDrawnSkin();
const herTris = drawn.tris, herRest = drawn.rest, herNormal = drawn.normal, herFormed = drawn.formed;
const w = weld(herRest, herTris, herNormal);
console.log(`her skin: ${body.rest.length / 3} points, ${w.pos.length / 3} places, ${w.index.length / 3} triangles`);

// her parts by the bone weighing most on a place: her head (her neck's bone and all under it), her hands (under her
// wrists), her feet (under her ankles)
const under = (k: number, top: string) => { for (let x: any = joints[k]; x; x = x.getParentNode?.()) { if (x.getName() === top) return true; if (!joints.includes(x)) return false; } return false; };
const boneClass = joints.map((_, k) => (under(k, J('neck')) ? PART.head : under(k, J('wristL')) || under(k, J('wristR')) ? PART.hand : under(k, J('ankleL')) || under(k, J('ankleR')) ? PART.foot : PART.body));
const part = new Uint8Array(w.pos.length / 3);
for (let p = 0; p < part.length; p++) {
  const v = drawn.rep[w.pointAt[p]], J = body.bones.joints, W = body.bones.weights;
  let best = 0; for (let k = 1; k < 4; k++) if (W[v * 4 + k] > W[v * 4 + best]) best = k;
  part[p] = boneClass[J[v * 4 + best]];
}
// her landmarks (rest metres, MEASURED off her file): her navel, the middle of what her navel's own shape moves; her nipples;
// her opening's middle (`birthAreaCentre`)
const mesh = doc.getRoot().listMeshes()[0], names: string[] = (mesh.getExtras() as { targetNames?: string[] })?.targetNames ?? [];
const flat = mesh.listPrimitives()[0].listTargets()[names.indexOf('navelFlat')]?.getAttribute('POSITION');
let navel: [number, number, number] | null = null;
if (flat) {
  const e: number[] = []; let x = 0, y = 0, z = 0, m = 0;
  // (where it stands on the shape the game skin is laid on: her 0% belly)
  for (let v = 0; v < flat.getCount(); v++) { flat.getElement(v, e); if (Math.hypot(e[0], e[1], e[2]) > 1e-6) { x += herRest[v * 3]; y += herRest[v * 3 + 1]; z += herRest[v * 3 + 2]; m++; } }
  if (m) navel = [x / m, y / m, z / m];
}
// (his: the floor of his navel's hollow, his midline's most forward point there less its depth -- maleBelly.ts, MEASURED)
if (MALE) { let front = -Infinity; for (let p = 0; p < w.pos.length / 3; p++) if (Math.abs(w.pos[p * 3] - MALE_BELLY.midX) < 0.02 && Math.abs(w.pos[p * 3 + 1] - MALE_BELLY.navelY) < 0.03) front = Math.max(front, w.pos[p * 3 + 2]);
  if (Number.isFinite(front)) navel = [MALE_BELLY.midX, MALE_BELLY.navelY, front - MALE_BELLY.navelDepth]; }
// (her opening and the skin between her legs about it: her skin within 2 cm of her middle under her crotch's line and
// over her thighs' -- y 0.70 to 0.835, z -0.15 to -0.02: her lips hang to 0.76 m at her middle, MEASURED down her middle
// 2026-11-28 -- and its middle. `birthAreaCentre` reads the room's own frame, not this one)
let opening: [number, number, number] | null = null;
{ let x = 0, y = 0, z = 0, m = 0;
  for (let p = 0; p < w.pos.length / 3; p++) { const px = w.pos[p * 3], py = w.pos[p * 3 + 1], pz = w.pos[p * 3 + 2]; if (Math.abs(px - 0.0033) < 0.02 && py > 0.7 && py < 0.835 && pz > -0.15 && pz < -0.02) { x += px; y += py; z += pz; m++; } }
  if (m && !MALE) opening = [x / m, y / m, z / m]; }
const marks = { navel, nipples: findNipples(w, part, BODY.midX), opening };
console.log('landmarks', JSON.stringify(marks), 'parts', [0, 1, 2, 3].map((c) => part.filter((x) => x === c).length));
const region = { share: regionShares(w, part, marks), floor: new Float64Array(w.pos.length / 3) };
// HER HANDS' CURVATURE MAKES THEIR EDGES NO SHORTER THAN HALF THEIR SHARE (GAME TUNING): read off her formed fingers, her
// nails, her knuckles' creases and the closing's edges, her hands' radius is 3.6 mm at the middle and 0.3 at the tenth
// (MEASURED 2026-11-28; her body's 34.5 and 3.9), and the 8k skin gave its hands 3,187 of its 8,000 points
for (let p = 0; p < part.length; p++) if (part[p] === PART.hand) region.floor[p] = 0.5 * region.share[p];
// (each place's place of the point of hers standing for it: itself, or for a point of the closing, its finger's)
const repPlace = Uint32Array.from(w.pointAt, (q) => w.placeOf[drawn.rep[q]]);

// HER CREASES AT HER BIGGER BELLIES SIZE IT AS WELL (2026-11-29; Joshua: "fix the belly/bump"). Laid at her 0% belly, the
// game skin is carried to her 100% and 200% by her triangles; where her bump meets her breasts a crease forms that her 0%
// shape has not got, and its triangles, sized for her 0% shape, spanned it -- a soft lighter line along it at her 100%
// (pictured, both skins). So her curvature is read on her file's 100% and at her 150% and 200% too, wherever her belly's
// shapes move her `BELLY_SIZED.moved` and more, and the tightest of the four is taken. Her navel is left out (the room lays
// it afresh at every size: her file's is a hole), and her fingers are not moved by her belly.
const BELLY_SIZED = Object.freeze({ shapes: ['belly150', 'belly200'], moved: 0.002, navelClear: 0.05 });
/** (his: none -- his belly is the room's field, an egg with no crease) */
const bellyRadius = OWN ? new Float64Array(0) : (() => {
  const n = body.rest.length / 3, P = w.pos.length / 3, out = new Float64Array(P).fill(Infinity);
  if (MALE) return out;
  const m = doc.getRoot().listMeshes()[0], tn: string[] = (m.getExtras() as { targetNames?: string[] })?.targetNames ?? [];
  const prim = m.listPrimitives().find((p) => p.getMaterial()?.getName() === 'Material_0')!, e: number[] = [];
  const shapes: { name: string; pos: Float64Array; nrm: Float64Array }[] = [];
  for (const name of [null, ...BELLY_SIZED.shapes]) {
    const pos = new Float64Array(n * 3), nrm = new Float64Array(n * 3);
    for (let v = 0; v < n * 3; v++) { pos[v] = herFormed[v]; nrm[v] = body.normal[v]; }
    if (name) {
      const t = prim.listTargets()[tn.indexOf(name)];
      if (!t) throw new Error(`her file has no '${name}' shape`);
      const tp = t.getAttribute('POSITION')!, tnm = t.getAttribute('NORMAL');
      for (let v = 0; v < n; v++) { tp.getElement(v, e); for (let c = 0; c < 3; c++) pos[v * 3 + c] += drawn.scale * e[c]; if (tnm) { tnm.getElement(v, e); for (let c = 0; c < 3; c++) nrm[v * 3 + c] += e[c]; } }
    }
    shapes.push({ name: name ?? 'her file (100%)', pos, nrm });
  }
  for (const s of shapes) {
    const pos = new Float64Array(P * 3), nrm = new Float64Array(P * 3), moved = new Uint8Array(P);
    for (let p = 0; p < P; p++) {
      const q = w.pointAt[p];
      if (q >= n) { for (let c = 0; c < 3; c++) { pos[p * 3 + c] = w.pos[p * 3 + c]; nrm[p * 3 + c] = w.normal[p * 3 + c]; } continue; }
      const l = Math.hypot(s.nrm[q * 3], s.nrm[q * 3 + 1], s.nrm[q * 3 + 2]) || 1;
      for (let c = 0; c < 3; c++) { pos[p * 3 + c] = s.pos[q * 3 + c]; nrm[p * 3 + c] = s.nrm[q * 3 + c] / l; }
      const d = Math.hypot(pos[p * 3] - w.pos[p * 3], pos[p * 3 + 1] - w.pos[p * 3 + 1], pos[p * 3 + 2] - w.pos[p * 3 + 2]);
      const nv = marks.navel ? Math.hypot(w.pos[p * 3] - marks.navel[0], w.pos[p * 3 + 1] - marks.navel[1], w.pos[p * 3 + 2] - marks.navel[2]) : Infinity;
      moved[p] = d > BELLY_SIZED.moved && nv > BELLY_SIZED.navelClear ? 1 : 0;
    }
    const r = curvatureRadius({ pos, index: w.index, normal: nrm, region: region.share });
    for (let p = 0; p < P; p++) if (moved[p] && r[p] < out[p]) out[p] = r[p];
    console.log(`  her curvature at ${s.name}: ${moved.reduce((a, b) => a + b, 0)} places moved by her belly`);
  }
  return out;
})();

const surface = new SurfaceGrid(w.pos, w.index);
await MeshoptSimplifier.ready;
/**
 * THE CROWD SKIN'S HANDS FINER, THE REST OF HER AS IT WAS (Joshua, 2026-11-29, of the 8k's hands -- 788 of its 7,955
 * points, the 20k's 2,351: "why not keep the hands at 8K around 1500 and not take anything from the 'body'… at least the
 * hands and fingers will look better even for lower quality models"). For a size named here, her hands' share of the
 * rest (`GAME_SKIN_REGIONS.hand`) is this, their curvature's floor half of it as before, and the rest of her is sized at
 * the very length the size's own skin has: its points are the size's and the hands' more (GAME TUNING).
 */
const HANDS_FINER: Readonly<Record<number, number>> = Object.freeze({ 8000: 0.3 });
/**
 * THE CROWD SKIN FINER ALONG THE CREASE HER BUMP MAKES, THE REST OF HER AS IT WAS (the work on the 9K and 20K, Joshua,
 * 2026-12-01: "The order sounds good and good to start"; its fifth: "the 9K's outline along the crease under her bump at
 * 100-200%, which is a little uneven"). For a size named here, her bigger bellies' curvature (`bellyRadius`) is taken this
 * much tighter, so its edges along the crease her bump makes with her breasts and round her bump's foot are that much
 * shorter; the rest of her is sized at the very length the size's own skin has, as its hands are (GAME TUNING). Her own:
 * none (his belly has no crease: `bellyRadius` is none on him).
 */
const BELLY_FINER: Readonly<Record<number, number>> = Object.freeze({ 8000: 0.6 });
if (OWN) await ownSkinFile(OWN);
else for (const asked of sizes) {
  const t1 = Date.now();
  // (the closing laid round a finger's side is cut fine and its facing is the room's straight closing's, worked out again:
  // its curvature read off it is a few millimetres -- MEASURED 2026-11-28, the 8k skin gave its hands 3,031 of its 8,000
  // points -- so each of its points is sized as the point of hers it stands for)
  let bellyTighter = 0;
  const radiusOf = (finer: number) => (radius: Float64Array) => {
    bellyTighter = 0;
    for (let p = 0; p < radius.length; p++) if (w.pointAt[p] >= body.rest.length / 3) radius[p] = radius[repPlace[p]];
    for (let p = 0; p < radius.length; p++) { const b = bellyRadius[p] * finer; if (b < radius[p]) { if (b < 0.6 * radius[p]) bellyTighter++; radius[p] = b; } }
  };
  let sized = sizedFor({ pos: w.pos, index: w.index, normal: w.normal, region: region.share, floor: region.floor }, asked, {}, radiusOf(1));
  console.log(`  her curvature at her bigger bellies the tighter at ${bellyTighter} places (by 40% and more)`);
  const hands = HANDS_FINER[asked], crease = BELLY_FINER[asked] ?? 1;
  if (hands !== undefined || crease !== 1) {
    const share = Float64Array.from(region.share), floor = Float64Array.from(region.floor);
    if (hands !== undefined) for (let p = 0; p < part.length; p++) if (part[p] === PART.hand) { share[p] = Math.min(share[p], hands); floor[p] = 0.5 * share[p]; }
    const was = sized.predicted;
    sized = sizedAt({ pos: w.pos, index: w.index, normal: w.normal, region: share, floor }, sized.length, {}, radiusOf(crease));
    console.log(`  ${hands !== undefined ? `her hands at ${hands} of the rest` : ''}${hands !== undefined && crease !== 1 ? ', ' : ''}${crease !== 1 ? `her bump's crease at ${crease} of its curvature (${bellyTighter} places tighter by 40% and more)` : ''}: ${Math.round(sized.predicted - was)} points more, the rest of her as at ${asked}`);
  }
  const points = Math.round(sized.predicted);
  console.log(`\n== ${asked} (${points} points): base edge ${(sized.length * 1000).toFixed(1)} mm, predicted ${Math.round(sized.predicted)}`);
  // (the sizes asked, times `scale`: an isotropic remesh lays its edges a little under the size asked, so it is run, its
  // points counted, the sizes scaled by the root of how far off it came, and run again from where it stands)
  let scale = 1;
  const sizeAt = (h: { tri: number; u: number; v: number; w: number }) => {
    const I = w.index, t = h.tri * 3;
    return scale * (h.u * sized.size[I[t]] + h.v * sized.size[I[t + 1]] + h.w * sized.size[I[t + 2]]);
  };
  // a start: her skin simplified to about the points wanted, its points hers
  const [startIndex] = MeshoptSimplifier.simplify(Uint32Array.from(w.index), Float32Array.from(w.pos), 3, Math.round(points * 2 * 3), 1, ['Prune'] as never);
  const used = new Int32Array(w.pos.length / 3).fill(-1), startPos: number[] = [];
  const reIndex = Array.from(startIndex, (v) => { if (used[v] < 0) { used[v] = startPos.length / 3; startPos.push(w.pos[v * 3], w.pos[v * 3 + 1], w.pos[v * 3 + 2]); } return used[v]; });
  console.log(`start: ${startPos.length / 3} points, ${reIndex.length / 3} triangles`);
  let skin = remesh(startPos, reIndex, { surface, sizeAt, rounds, progress: (r, p, t) => console.log(`  round ${r + 1}: ${p} points, ${t} triangles`) });
  for (let again = 0; again < 3; again++) {
    const got = skin.pos.length / 3;
    if (Math.abs(got / points - 1) < 0.04) break;
    scale *= Math.sqrt(got / points);
    console.log(`  ${got} points: sizes scaled by ${scale.toFixed(3)}`);
    skin = remesh(skin.pos, skin.index, { surface, sizeAt, rounds: Math.max(4, Math.round(rounds / 2)), progress: (r, p, t) => console.log(`  again ${r + 1}: ${p} points, ${t} triangles`) });
  }
  const report = quality(skin.pos, skin.index, sizeAt, skin.hits);
  // how near it lies to her: each of her points to the nearest of it
  const back = new SurfaceGrid(skin.pos, skin.index);
  const off: number[] = [], byPart: number[][] = [[], [], [], []];
  for (let v = 0; v < w.pos.length / 3; v += 1) { const h = back.closest(w.pos[v * 3], w.pos[v * 3 + 1], w.pos[v * 3 + 2], 0.05); const mm = h ? Math.sqrt(h.d2) * 1000 : 50; off.push(mm); byPart[part[v]].push(mm); }
  const pcts = (a: number[]) => { a.sort((x, y) => x - y); const q = (f: number) => a[Math.floor(f * (a.length - 1))].toFixed(2); return `p50 ${q(0.5)} p95 ${q(0.95)} p99 ${q(0.99)} most ${q(1)}`; };
  console.log(`  ${skin.pos.length / 3} points, ${skin.index.length / 3} triangles; her skin off it (mm): ${pcts(off)}`);
  ['body', 'head', 'hands', 'feet'].forEach((name, k) => console.log(`    ${name}: ${pcts(byPart[k])}`));
  // and how many of its points each part has
  const partOf = skin.hits.map((h) => part[w.index[h.tri * 3]]);
  console.log(`    its points by part: body ${partOf.filter((x) => x === 0).length}, head ${partOf.filter((x) => x === 1).length}, hands ${partOf.filter((x) => x === 2).length}, feet ${partOf.filter((x) => x === 3).length}`);
  console.log(`  quality: ${JSON.stringify(report)}`);
  console.log(`  ${((Date.now() - t1) / 1000).toFixed(1)} s`);
  writeFileSync(`${out}/skin-${asked}.json`, JSON.stringify({ points, pos: Array.from(skin.pos, (x) => +x.toFixed(6)), index: Array.from(skin.index), link: skin.hits.map((h) => [h.tri, +h.u.toFixed(6), +h.v.toFixed(6), +h.w.toFixed(6)]) }));
  await stageTwo(asked, skin.pos, skin.index, skin.hits);
}
console.log(`\ndone in ${((Date.now() - t0) / 1000).toFixed(1)} s`);

/**
 * HER SKIN AS THE ROOM DRAWS IT (Joshua, 2026-11-28: the game skin is laid "over the existing skin"). Her file joins her
 * index, middle and ring fingers' sides past her webbing; the room cuts the joins and closes each finger's side
 * (actor/fingerSplit.ts; P4, Joshua, 2026-11-05: "Separate in code"), gives her fingers a finger's shape
 * (actor/ownFingers.ts `formFingers`), joins her thin triangles round her hands better (actor/betterTris.ts) and lays the
 * closing round each finger, finer, with points of its own (actor/fingerFillShape.ts) -- and the game skin is laid on that
 * surface, so a finger lifted from the next is a round finger in a game too (MEASURED 2026-11-28: laid on her file's
 * joined fingers, cut and only rounded, the room drew the game skin's fingers with their sides sunk in a zigzag: its points
 * on the straight closing across each hole, inside her formed finger). Her fingers found as the room finds them
 * (`findFingers`): under each wrist the first joint with four branches or more is the hand, each branch a finger to its
 * tip, the thumb the branch whose base is furthest from the others' middle (not cut, not formed).
 *   `rest`, `normal`: her points as formed and the closing's own points after them (rest metres); `tris` her triangles as
 *   drawn and the closing's; `rep` one point of hers standing for each; `expand` a place on the surface as three points of
 *   hers, its weights and a carry; `keep` how much of her shape's detail each point of hers gives the bake (bake.ts).
 */
function herDrawnSkin() {
  const parent = joints.map((j) => joints.indexOf(j.getParentNode() as never)), kids = joints.map(() => [] as number[]);
  parent.forEach((p, i) => { if (p >= 0) kids[p].push(i); });
  const at = (i: number) => joints[i].getWorldTranslation() as [number, number, number];
  const lines: [number, number, number][][] = [], backs: [number, number, number][] = [], centres: number[][] = [];
  for (const name of [J('wristL'), J('wristR')]) {
    const wrist = joints.findIndex((j) => j.getName() === name);
    let hand = -1;
    for (const queue = [wrist]; queue.length;) { const j = queue.shift()!; if (kids[j].length >= 4) { hand = j; break; } queue.push(...kids[j]); }
    if (hand < 0) continue;
    const chains = kids[hand].map((root) => { const c = [root]; for (let j = root; kids[j].length;) { j = kids[j][0]; c.push(j); } return c; });
    const bases = chains.map((c) => at(c[0])), mid = [0, 1, 2].map((k) => bases.reduce((a, b) => a + b[k], 0) / bases.length);
    const far = (b: number[]) => Math.hypot(b[0] - mid[0], b[1] - mid[1], b[2] - mid[2]);
    const thumb = bases.reduce((best, b, i) => (far(b) > far(bases[best]) ? i : best), 0);
    const mine = chains.filter((_, i) => i !== thumb);
    const back = mine.length >= 2 ? handBack(at(wrist), mine.map((c) => at(c[0])), at(chains[thumb][0])) as [number, number, number] : [0, 0, 1] as [number, number, number];
    for (const c of mine) { lines.push(c.map(at)); backs.push(back); }
    centres.push([0, 1, 2].map((k) => mine.reduce((a, c) => a + at(c[0])[k], 0) / mine.length));
  }
  const n = body.rest.length / 3;
  const split = splitFingers(body.rest, body.index, lines, FINGER_SPLIT, body.normal);
  console.log(`her fingers apart: ${lines.length} fingers, ${split.cut} triangles cut, ${split.filled} closing, ${split.holes} holes, ${split.open} edges open`);
  if (split.cut === 0 || split.open > 0) throw new Error('her fingers could not be cut apart as the room cuts them');
  // given a finger's shape (the room's FINGERS_FORM_FIELD)
  const R = formFingers(body.rest, split.tris, split.owner, lines, backs);
  const Q = Float32Array.from(body.rest), QN = Float32Array.from(body.normal);
  for (let k = 0; k < R.index.length; k++) for (let c = 0; c < 3; c++) { Q[R.index[k] * 3 + c] += R.delta[k * 3 + c]; QN[R.index[k] * 3 + c] = R.normal[k * 3 + c]; }
  // (kept as formed for the file: her navel there as her file has it, at her file's 100% belly; and her facing so)
  const formed = Float32Array.from(Q), formedNormal = Float32Array.from(QN);
  // LAID AND BAKED ON HER AS THE ROOM OPENS HER, AT HER 0% BELLY (her belly's `belly` key, her 0% shape refined, her upper
  // belly's, her cleavage's and her groin's smoothings at their 0%: zeroRefine.ts), not on her file's 100% bump. Laid over
  // her file's bump, the game skin spanned the crease between it and her breasts, and at her 0% belly -- where that crease
  // opens -- its pictures drew the crease's few texels across the skin it opened onto: a dark line along each breast's
  // underside (MEASURED 2026-11-28/29, both game skins). Her file's own numbers are as they were: the game skin's file is
  // her 100% shape with her shapes on it (`formed`), only where it lies on her and what it reads off her are her 0%.
  if (!MALE) {
  const zero = parseZeroRefine(new Uint8Array(readFileSync(`public/${ZERO_REFINE_PATH}`)).buffer);
  const sc0 = (() => { let lo = Infinity, hi = -Infinity, rlo = Infinity, rhi = -Infinity; const fp = doc.getRoot().listMeshes()[0].listPrimitives().find((p) => p.getMaterial()?.getName() === 'Material_0')!.getAttribute('POSITION')!, e: number[] = [];
    for (let v = 0; v < n; v++) { fp.getElement(v, e); lo = Math.min(lo, e[1]); hi = Math.max(hi, e[1]); rlo = Math.min(rlo, body.rest[v * 3 + 1]); rhi = Math.max(rhi, body.rest[v * 3 + 1]); } return (rhi - rlo) / (hi - lo); })();
  const atZero = new Float32Array(n * 3), atZeroN = new Float32Array(n * 3);
  { const m = doc.getRoot().listMeshes()[0], tn: string[] = (m.getExtras() as { targetNames?: string[] })?.targetNames ?? [];
    const prim = m.listPrimitives().find((p) => p.getMaterial()?.getName() === 'Material_0')!, e: number[] = [];
    const t = prim.listTargets()[tn.indexOf(BELLY_TARGET)];
    if (!t) throw new Error(`her file has no '${BELLY_TARGET}' shape`);
    const tp = t.getAttribute('POSITION')!, tnm = t.getAttribute('NORMAL');
    for (let v = 0; v < n; v++) { tp.getElement(v, e); for (let c = 0; c < 3; c++) atZero[v * 3 + c] = e[c]; if (tnm) { tnm.getElement(v, e); for (let c = 0; c < 3; c++) atZeroN[v * 3 + c] = e[c]; } }
    const fields = [zero.body, zero.upper.get(BELLY_TARGET), zero.chest.find((p) => p.slider === 0), zero.groin.find((p) => p.slider === 0)];
    for (const f of fields) if (f) f.index.forEach((v, k) => { for (let c = 0; c < 3; c++) { atZero[v * 3 + c] += f.pos[k * 3 + c]; atZeroN[v * 3 + c] += f.nrm[k * 3 + c]; } });
    let most = 0, atHands = 0;
    for (const v of R.index) atHands = Math.max(atHands, Math.hypot(atZero[v * 3], atZero[v * 3 + 1], atZero[v * 3 + 2]) * sc0);
    for (let v = 0; v < n; v++) {
      const d = Math.hypot(atZero[v * 3], atZero[v * 3 + 1], atZero[v * 3 + 2]) * sc0; most = Math.max(most, d);
      for (let c = 0; c < 3; c++) Q[v * 3 + c] += sc0 * atZero[v * 3 + c];
      const nx = QN[v * 3] + atZeroN[v * 3], ny = QN[v * 3 + 1] + atZeroN[v * 3 + 1], nz = QN[v * 3 + 2] + atZeroN[v * 3 + 2], l = Math.hypot(nx, ny, nz) || 1;
      QN[v * 3] = nx / l; QN[v * 3 + 1] = ny / l; QN[v * 3 + 2] = nz / l;
    }
    // (her fingers are not moved by it: a finger's closing is carried from her points by an offset worked out on this shape)
    if (atHands > 1e-5) throw new Error(`her 0% shape moves her fingers ${(atHands * 1000).toFixed(2)} mm`);
    console.log(`  laid on her 0% belly: her points moved up to ${(most * 1000).toFixed(1)} mm (${fields.filter(Boolean).length} of her smoothings)`); }
  // HER NAVEL LAID FLAT FOR THE GAME SKIN TO LIE ON AND HER PICTURES TO BE READ OFF, AS THE ROOM LAYS IT (navelPiece.ts, at
  // its flat: in/out 0.5): the room lays her navel's zone afresh at every size, in the plane of the ring round it, and her
  // file's at rest is a hole a centimetre and more deep. Laid over the hole, the game skin's picture read her navel's walls
  // across its opening (a dark slit 2 cm long where her own skin has a soft dimple), and laid over a zone flattened another
  // way its points were carried by her triangles into folds (MEASURED 2026-11-28, the 20k at NAVEL -100 and +100).
  { const fp = doc.getRoot().listMeshes()[0].listPrimitives().find((p) => p.getMaterial()?.getName() === 'Material_0')!;
    const read = (a: { getCount(): number; getElement(i: number, e: number[]): number[] }) => { const o = new Float32Array(a.getCount() * 3), e: number[] = []; for (let i = 0; i < a.getCount(); i++) { a.getElement(i, e); o.set(e.slice(0, 3), i * 3); } return o; };
    const local = read(fp.getAttribute('POSITION')!), localN = read(fp.getAttribute('NORMAL')!);
    // (at her 0% belly, as the room lays it there)
    for (let v = 0; v < n; v++) { for (let c = 0; c < 3; c++) { local[v * 3 + c] += atZero[v * 3 + c]; localN[v * 3 + c] += atZeroN[v * 3 + c]; } const l = Math.hypot(localN[v * 3], localN[v * 3 + 1], localN[v * 3 + 2]) || 1; for (let c = 0; c < 3; c++) localN[v * 3 + c] /= l; }
    if (zero.vertices !== n) throw new Error(`her navel's file is for ${zero.vertices} points; she has ${n}`);
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(local, 3)); g.setAttribute('normal', new THREE.BufferAttribute(localN, 3));
    const mesh = new THREE.Mesh(g); mesh.morphTargetDictionary = {};
    new NavelPiece(zero.navel).apply(mesh, {}, 0.5);
    // (back into her rest metres: one scale and a carry, read off her file's first point)
    const d = zero.navel, sc = sc0;
    let moved = 0, most = 0;
    for (let k = 0; k < d.count; k++) for (let j = d.splitStart[k]; j < d.splitStart[k + 1]; j++) {
      const v = d.splits[j];
      // (the first point's carry: rest = scale x her file's + carry; every point of her file shares it)
      const r = [0, 1, 2].map((c) => sc * local[v * 3 + c] + (body.rest[c] - sc * fp.getAttribute('POSITION')!.getElement(0, [])[c]));
      const mv = Math.hypot(r[0] - Q[v * 3], r[1] - Q[v * 3 + 1], r[2] - Q[v * 3 + 2]);
      if (mv > 1e-7) moved++; most = Math.max(most, mv);
      for (let c = 0; c < 3; c++) { Q[v * 3 + c] = r[c]; QN[v * 3 + c] = localN[v * 3 + c]; }
    }
    console.log(`  her navel laid flat as the room lays it: ${d.count} places, ${moved} of her points moved, ${(most * 1000).toFixed(1)} mm at the most`);
  }
  }
  // her thin triangles round her hands joined better (within 11 cm of the middle of a hand's knuckles: the room's
  // HAND_REACH), and the closing laid round her fingers
  const T = split.tris.length / 3, first = (T - split.filled) * 3, all = Array.from(split.tris), herPart = all.slice(0, first), closing = all.slice(first);
  const nearHand = (i: number) => centres.some((c) => Math.hypot(Q[i * 3] - c[0], Q[i * 3 + 1] - c[1], Q[i * 3 + 2] - c[2]) < 0.11);
  const better = betterTris(Q, herPart, (t) => nearHand(herPart[t * 3]) && nearHand(herPart[t * 3 + 1]) && nearHand(herPart[t * 3 + 2]), body.normal, body.uv);
  const round = roundFills(Q, closing, better.tris, split.owner, (f, p) => R.place(f, p));
  if (round.base !== n) throw new Error(`the closing's own points start at ${round.base}, not after her ${n}`);
  console.log(`  formed: ${R.index.length} of her points, ${(Math.max(...Array.from(R.delta, Math.abs)) * 1000).toFixed(1)} mm at the most; ${better.turned} triangles turned; the closing ${round.tris.length / 3} triangles on ${round.count} points of its own`);
  // the whole surface: her points, then the closing's own
  const N = n + round.count, rest = new Float32Array(N * 3), normal = new Float32Array(N * 3), rep = new Uint32Array(N);
  rest.set(Q); normal.set(QN);
  for (let i = 0; i < n; i++) rep[i] = i;
  for (let k = 0; k < round.count; k++) {
    let best = 0;
    for (let j = 0; j < 3; j++) { if (round.bary[k * 3 + j] > round.bary[k * 3 + best]) best = j; for (let c = 0; c < 3; c++) rest[(n + k) * 3 + c] += round.bary[k * 3 + j] * Q[round.parents[k * 3 + j] * 3 + c]; }
    for (let c = 0; c < 3; c++) rest[(n + k) * 3 + c] += round.offset[k * 3 + c];
    rep[n + k] = round.parents[k * 3 + best];
  }
  const tris = Uint32Array.from([...better.tris, ...round.tris]);
  // (the closing's own points face as the surface round them does)
  { const fn = vertexNormals(rest, tris); for (let i = n * 3; i < N * 3; i++) normal[i] = fn[i]; }
  // her file in her rest metres: rest = scale x her file's place + a carry (one scale: MEASURED 0.89974678)
  let scale = 0; { let lo = Infinity, hi = -Infinity, rlo = Infinity, rhi = -Infinity; const fp = doc.getRoot().listMeshes()[0].listPrimitives().find((p) => p.getMaterial()?.getName() === 'Material_0')!.getAttribute('POSITION')!, e: number[] = [];
    for (let v = 0; v < n; v++) { fp.getElement(v, e); lo = Math.min(lo, e[1]); hi = Math.max(hi, e[1]); rlo = Math.min(rlo, body.rest[v * 3 + 1]); rhi = Math.max(rhi, body.rest[v * 3 + 1]); } scale = (rhi - rlo) / (hi - lo); }
  // a place on the surface (a triangle of `tris` and its weights) as three points of hers, its weights on them and a carry
  // (rest metres) that puts it back where it stands (`at`): none on her own triangles, unless `carry` -- our own skin, which
  // stands off her in places (its mouth's pocket, its lips, the gusset over her crotch: dropped onto her, its pocket lay on
  // her chin and lips, drawn as dark marks there -- pictured 2026-12-23)
  const share = new Map<number, number>();
  const expand = (t: number, u: number, v: number, ww: number, x: number, y: number, z: number, carry = false) => {
    share.clear();
    let added = false;
    [u, v, ww].forEach((s, c) => {
      const q = tris[t * 3 + c];
      if (q < n) { share.set(q, (share.get(q) ?? 0) + s); return; }
      added = true;
      for (let j = 0; j < 3; j++) { const h = round.parents[(q - n) * 3 + j]; share.set(h, (share.get(h) ?? 0) + s * round.bary[(q - n) * 3 + j]); }
    });
    const top = [...share].sort((a, b) => b[1] - a[1]).slice(0, 3);
    while (top.length < 3) top.push([top[0][0], 0]);
    const sum = top.reduce((a, b) => a + b[1], 0) || 1, weights = top.map((e) => e[1] / sum), corners = top.map((e) => e[0]);
    const offset = [0, 0, 0];
    if (added || carry) for (let c = 0; c < 3; c++) offset[c] = [x, y, z][c] - weights.reduce((a, wt, k) => a + wt * Q[corners[k] * 3 + c], 0);
    return { corners, weights, offset };
  };
  // HOW MUCH OF HER SHAPE THE BAKE KEEPS: none where her belly's shapes or her navel's move her more than 15 mm, all where
  // they move her less than 3 (GAME TUNING; her belly's sways and her seat's corrective left out: they move her a
  // centimetre everywhere on her belly as she moves, and her shape there is still hers)
  const keep = new Float32Array(n).fill(1);
  { const mesh = doc.getRoot().listMeshes()[0], names: string[] = (mesh.getExtras() as { targetNames?: string[] })?.targetNames ?? [];
    const prim = mesh.listPrimitives().find((p) => p.getMaterial()?.getName() === 'Material_0')!, e: number[] = [];
    prim.listTargets().forEach((t, k) => {
      const nm = names[k] ?? '';
      if (!/^(belly|navel)/.test(nm) || /^belly(Bob|Sway|SeatV2)$/.test(nm)) return;
      const a = t.getAttribute('POSITION')!;
      for (let v = 0; v < n; v++) { a.getElement(v, e); const mv = Math.hypot(e[0], e[1], e[2]) * scale, f = Math.min(1, Math.max(0, (mv - 0.003) / 0.012)); keep[v] = Math.min(keep[v], 1 - f * f * (3 - 2 * f)); }
    });
    let off = 0; for (let v = 0; v < n; v++) if (keep[v] < 0.5) off++;
    console.log(`  her shape's detail given up where her belly and her navel reshape her: ${off} of her points`); }
  // the bake reads her pictures off her own triangles alone (the closing has no place in her picture)
  const places = weld(Q, body.index, QN);
  // (the closing on its own, for the bake: fingerFills.ts colours it in her finger's own colour)
  const fill = { tris: Uint32Array.from(round.tris), owner: split.owner, past: split.past, parents: round.parents, bary: round.bary, offset: round.offset, count: round.count, base: n };
  return { tris, rest, normal, formed, formedNormal, rep, expand, scale, keep, fill, bakeIndex: better.tris, bakeSurface: new SurfaceGrid(places.pos, Uint32Array.from(better.tris, (q) => places.placeOf[q])) };
}

/** The skin's triangles' least angles and its points' edge counts, and its edges against the sizes asked. */
function quality(pos: Float64Array, index: Uint32Array, sizeAt: (h: never) => number, hits: unknown[]) {
  const angles: number[] = [], valence = new Map<number, number>(), ratio: number[] = [];
  const edges = new Set<number>();
  for (let t = 0; t < index.length; t += 3) {
    const p = [0, 1, 2].map((c) => [pos[index[t + c] * 3], pos[index[t + c] * 3 + 1], pos[index[t + c] * 3 + 2]]);
    let least = 180;
    for (let c = 0; c < 3; c++) {
      const a = p[c], b = p[(c + 1) % 3], d = p[(c + 2) % 3];
      const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = d[0] - a[0], vy = d[1] - a[1], vz = d[2] - a[2];
      const cos = (ux * vx + uy * vy + uz * vz) / (Math.hypot(ux, uy, uz) * Math.hypot(vx, vy, vz) || 1);
      least = Math.min(least, (Math.acos(Math.max(-1, Math.min(1, cos))) * 180) / Math.PI);
      const i = index[t + c], j = index[t + (c + 1) % 3], k = i < j ? i * 0x100000 + j : j * 0x100000 + i;
      if (!edges.has(k)) {
        edges.add(k); valence.set(i, (valence.get(i) ?? 0) + 1); valence.set(j, (valence.get(j) ?? 0) + 1);
        const want = 0.5 * ((sizeAt as (h: unknown) => number)(hits[i]) + (sizeAt as (h: unknown) => number)(hits[j]));
        ratio.push(Math.hypot(ux, uy, uz) / want);
      }
    }
    angles.push(least);
  }
  angles.sort((a, b) => a - b); ratio.sort((a, b) => a - b);
  const hist: Record<number, number> = {};
  for (const v of valence.values()) hist[v] = (hist[v] ?? 0) + 1;
  const q = (a: number[], f: number) => +a[Math.floor(f * (a.length - 1))].toFixed(2);
  return { leastAngle: { p1: q(angles, 0.01), p5: q(angles, 0.05), p50: q(angles, 0.5), least: q(angles, 0) }, edgeOverSize: { p5: q(ratio, 0.05), p50: q(ratio, 0.5), p95: q(ratio, 0.95) }, valence: hist };
}

/**
 * THE CLOSING ROUND HER FINGERS' SIDES AS THE ROOM COLOURS IT (fingerFills.ts, `FILL_LOOK`), for the bake: each of her points
 * on it her own colour there; each of its own points her finger's colour -- the lighter half of her picture's colours over
 * that finger's skin a band (`FILL_LOOK.band`) along it at a time -- eased from her own over `FILL_LOOK.ease` from her
 * skin's edge. Its heights the same way (the mean of her height picture's, not its lighter half).
 */
function fillSkin(pics: { colour: Picture; height: Picture }): FillSkin {
  const F = drawn.fill, n = F.base, N = n + F.count, s4 = new Float64Array(4);
  const texel = (h: number): [number, number, number, number] => { sample(pics.colour, body.uv[h * 2], body.uv[h * 2 + 1], s4); const c: [number, number, number, number] = [s4[0], s4[1], s4[2], 0]; sample(pics.height, body.uv[h * 2], body.uv[h * 2 + 1], s4); c[3] = s4[0]; return c; };
  const bandOf = (h: number) => `${F.owner[h]}:${Math.floor(F.past[h] / FILL_LOOK.band)}`;
  const bands = new Map<string, number[][]>(), whole = new Map<number, number[][]>();
  for (let h = 0; h < n; h++) { if (!(F.owner[h] >= 0)) continue; const t = texel(h), k = bandOf(h); (bands.get(k) ?? bands.set(k, []).get(k)!).push(t); (whole.get(F.owner[h]) ?? whole.set(F.owner[h], []).get(F.owner[h])!).push(t); }
  const lighter = (list: number[][]) => {
    const sorted = [...list].sort((a, b) => (a[0] * 0.3 + a[1] * 0.59 + a[2] * 0.11) - (b[0] * 0.3 + b[1] * 0.59 + b[2] * 0.11));
    const lo = Math.floor(sorted.length * FILL_LOOK.light[0]), hi = Math.max(lo + 1, Math.ceil(sorted.length * FILL_LOOK.light[1])), m = [0, 0, 0, 0];
    for (let k = lo; k < hi && k < sorted.length; k++) for (let j = 0; j < 3; j++) m[j] += sorted[k][j];
    const cnt = Math.max(1, Math.min(hi, sorted.length) - lo);
    for (const e of list) m[3] += e[3];
    return [m[0] / cnt, m[1] / cnt, m[2] / cnt, m[3] / list.length];
  };
  const made = new Map<string, number[]>();
  const inside = (h: number): number[] => {
    if (!(F.owner[h] >= 0)) return texel(h);
    const k = bandOf(h); let m = made.get(k);
    if (!m) { const list = bands.get(k), all = whole.get(F.owner[h]); m = list && list.length >= 8 ? lighter(list) : all && all.length ? lighter(all) : texel(h); made.set(k, m); }
    return m;
  };
  const look = new Float32Array(N * 4);
  for (let t = 0; t < F.tris.length; t++) { const h = F.tris[t]; if (h < n) look.set(texel(h), h * 4); }
  for (let k = 0; k < F.count; k++) {
    const edge = [0, 0, 0, 0], ins = [0, 0, 0, 0]; let near = Infinity;
    for (let j = 0; j < 3; j++) {
      const q = F.parents[k * 3 + j], b = F.bary[k * 3 + j]; if (!(b > 0)) continue;
      const e = texel(q), m = inside(q); for (let i = 0; i < 4; i++) { edge[i] += b * e[i]; ins[i] += b * m[i]; }
      let d2 = 0; for (let i = 0; i < 3; i++) { let x = F.offset[k * 3 + i]; for (let jj = 0; jj < 3; jj++) x += F.bary[k * 3 + jj] * herRest[F.parents[k * 3 + jj] * 3 + i]; x -= herRest[q * 3 + i]; d2 += x * x; }
      near = Math.min(near, Math.sqrt(d2));
    }
    const t = Math.min(1, near / FILL_LOOK.ease), u = t * t * (3 - 2 * t);
    for (let i = 0; i < 4; i++) look[(n + k) * 4 + i] = edge[i] + (ins[i] - edge[i]) * u;
  }
  return { surface: new SurfaceGrid(herRest, F.tris), index: F.tris, normal: herNormal, look, rough: FILL_LOOK.roughness };
}

// ================================================================ stage 2: its picture's layout, her numbers, her look, the file
async function stageTwo(asked: number, restPos: Float64Array, restIndex: Uint32Array, hits: LinkPoint[], opts: { name?: string; side?: number; groups?: Uint8Array; carry?: boolean; maxCost?: number; layout?: { old: Uint32Array; uv: Float32Array; index: Uint32Array } } = {}) {
  const t2 = Date.now(), side = opts.side ?? PICTURE_SIDE(asked);
  let herUv: Uint16Array | null = null;
  const prim = mesh.listPrimitives().find((p) => p.getMaterial()?.getName() === 'Material_0')!;
  // each place linked to three points of HER FILE (a place on the closing round a finger's side to the three of hers its
  // own points come from most, and a carry: `drawn.expand`)
  const m = hits.length, herIndex = new Uint32Array(m * 3), offsets = new Float32Array(m * 3), link: LinkPoint[] = [];
  for (let p = 0; p < m; p++) {
    const h = hits[p], x = drawn.expand(h.tri, h.u, h.v, h.w, restPos[p * 3], restPos[p * 3 + 1], restPos[p * 3 + 2], opts.carry);
    herIndex.set(x.corners, p * 3); link.push({ tri: p, u: x.weights[0], v: x.weights[1], w: x.weights[2] });
    for (let c = 0; c < 3; c++) offsets[p * 3 + c] = x.offset[c] / drawn.scale;
  }
  const floats = (a: { getCount(): number; getElement(i: number, e: number[]): number[] }, size: number) => { const o = new Float32Array(a.getCount() * size), e: number[] = []; for (let i = 0; i < a.getCount(); i++) { a.getElement(i, e); for (let c = 0; c < size; c++) o[i * size + c] = e[c]; } return o; };
  // her numbers on her file's own points: her place in her mesh's own units, her bones, her cover, her shapes
  const herLocal = floats(prim.getAttribute('POSITION')!, 3);
  // (her fingers as the game skin was laid on them, rounded, in her file's own units: rest = s local + offset, one scale --
  // MEASURED 0.89974678)
  { let lo = Infinity, hi = -Infinity, rlo = Infinity, rhi = -Infinity;
    for (let v = 1; v < herLocal.length; v += 3) { lo = Math.min(lo, herLocal[v]); hi = Math.max(hi, herLocal[v]); rlo = Math.min(rlo, body.rest[v]); rhi = Math.max(rhi, body.rest[v]); }
    const scale = (rhi - rlo) / (hi - lo);
    if (Math.abs(scale / drawn.scale - 1) > 1e-6) throw new Error('her file and her rest metres disagree');
    for (let i = 0; i < herLocal.length; i++) herLocal[i] += (herFormed[i] - body.rest[i]) / scale; }
  const localPos = linkValues(link, herIndex, herLocal, 3);
  for (let i = 0; i < localPos.length; i++) localPos[i] += offsets[i];
  const restNormal = vertexNormals(restPos, restIndex);
  // ITS FACING IS HERS, AS SHE TURNS (link.ts `turnedFacing`): each place's turn, its own facing where it was laid (her 0%
  // belly, `restNormal`: the facing its pictures are baked to) less her facing carried to it there -- and its file's facing,
  // at her file's 100% belly, hers there turned by it (worked out on its own triangles at her 100%, its facing spanned the
  // crease between her bump and her breasts: a soft lighter line along each breast's underside, pictured)
  const turns = new Float32Array(m * 3), localNormal = new Float32Array(m * 3);
  { const her0 = linkValues(link, herIndex, herNormal, 3);
    let most = 0;
    for (let p = 0; p < m; p++) {
      const l = Math.hypot(her0[p * 3], her0[p * 3 + 1], her0[p * 3 + 2]) || 1;
      for (let c = 0; c < 3; c++) turns[p * 3 + c] = restNormal[p * 3 + c] - her0[p * 3 + c] / l;
      most = Math.max(most, Math.hypot(turns[p * 3], turns[p * 3 + 1], turns[p * 3 + 2]));
    }
    const turned = { placeOf: new Uint32Array(0), corners: herIndex, weights: Float32Array.from(link.flatMap((h) => [h.u, h.v, h.w])), offsets, turns };
    turnedFacing(turned, drawn.formedNormal, null, localNormal, vertexNormals(localPos, restIndex));
    { const lo = 2 * Math.sin((TURN_OWN.from * Math.PI) / 360); let own = 0; for (let p = 0; p < m; p++) if (Math.hypot(turns[p * 3], turns[p * 3 + 1], turns[p * 3 + 2]) > lo) own++; console.log(`  its own facing kept (in part) where its turn from hers is over ${TURN_OWN.from} degrees: ${own} of its ${m} places`); }
    // (and back at her 0%, as the room turns it: its own facing there to the bit)
    const back = new Float32Array(m * 3); turnedFacing(turned, herNormal, null, back, restNormal);
    let off = 0; for (let p = 0; p < m; p++) off = Math.max(off, Math.hypot(back[p * 3] - restNormal[p * 3], back[p * 3 + 1] - restNormal[p * 3 + 1], back[p * 3 + 2] - restNormal[p * 3 + 2]));
    const deg = (x: number) => ((2 * Math.asin(Math.min(1, x / 2)) * 180) / Math.PI).toFixed(1);
    console.log(`  its facing turned from hers by ${deg(most)} degrees at the most; at her 0% her facing turned is its own within ${deg(off)} degrees`); }
  const bones = linkWeights(link, herIndex, body.bones.joints, body.bones.weights, 255);
  const coverAt = prim.getAttribute('_CLOTH_COVER'), coverSize = coverAt ? coverAt.getElementSize() : 0;
  const cover = coverAt ? linkValues(link, herIndex, floats(coverAt, coverSize), coverSize) : null;
  // (each shape keeps its NAME: a new target has none, and the file's targetNames are written from its targets' names --
  // MEASURED 2026-11-29, every game file's 44 names were '': a game could not tell her belly from her breasts)
  const shapes = prim.listTargets().map((t, k) => ({
    name: t.getName() || names[k] || `shape${k}`,
    pos: linkValues(link, herIndex, floats(t.getAttribute('POSITION')!, 3), 3),
    nrm: t.getAttribute('NORMAL') ? linkValues(link, herIndex, floats(t.getAttribute('NORMAL')!, 3), 3) : null,
  }));
  // HER NIPPLES OUT (nippleShape.ts, as the room lays them): one more shape, `shape:nipples`, weighed (NIPPLES - 100) / 100
  if (MALE) {
    // HIS BELLY (maleBelly.ts, as the room lays it: his trunk's share of each point, none of what his arms carry, his thighs'
    // eased out at his hips): one shape, `shape:belly`, at his 100% -- weighed by his belly's % / 100 (to 2 at his 200%)
    const n = body.rest.length / 3, Jn = joints.map((j) => j.getName()), bones = body.bones;
    const below = (tops: string[]) => Uint8Array.from(joints, (_, k) => (tops.some((t) => under(k, t)) ? 1 : 0));
    const arm = below([J('shoulderL'), J('shoulderR')]), leg = below([J('hipL'), J('hipR')]), trunk = new Float32Array(n);
    const ease = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
    for (let i = 0; i < n; i++) { let a = 0, l = 0, all = 0; for (let c = 0; c < 4; c++) { const wt = bones.weights[i * 4 + c], k = bones.joints[i * 4 + c]; all += wt; if (arm[k]) a += wt; else if (leg[k]) l += wt; } if (all > 0) trunk[i] = (1 - a / all) * (1 - (l / all) * ease(0.07, 0.13, Math.abs(body.rest[i * 3] - MALE_BELLY.midX))); }
    const move = maleBellyField(Float32Array.from(body.rest), trunk), moved = Float32Array.from(body.rest);
    for (let i = 0; i < moved.length; i++) moved[i] += move[i];
    const n0 = vertexNormals(body.rest, body.index), n1 = vertexNormals(moved, body.index), pos = new Float32Array(n * 3), nrm = new Float32Array(n * 3);
    for (let i = 0; i < n * 3; i++) { pos[i] = move[i] / drawn.scale; nrm[i] = n1[i] - n0[i]; }
    let most = 0; for (let i = 0; i < n; i++) most = Math.max(most, Math.hypot(move[i * 3], move[i * 3 + 1], move[i * 3 + 2]));
    console.log(`  his belly at 100%: ${(most * 100).toFixed(1)} cm forward at the most (${Jn.length} bones)`);
    shapes.push({ name: 'shape:belly', pos: linkValues(link, herIndex, pos, 3), nrm: linkValues(link, herIndex, nrm, 3) });
  } else { const both = nippleFields(body.rest, body.index, body.normal);
    // (and `shape:nipplesFlat`, weighed (100 - NIPPLES) / 100: her cone pressed flush with her breast at 0%)
    for (const [name, f] of [['shape:nipples', both.out], ['shape:nipplesFlat', both.flat]] as const) {
      const n = body.rest.length / 3, pos = new Float32Array(n * 3), nrm = new Float32Array(n * 3);
      f.index.forEach((v, k) => { for (let c = 0; c < 3; c++) { pos[v * 3 + c] = f.move[k * 3 + c] / drawn.scale; nrm[v * 3 + c] = f.normal[k * 3 + c]; } });
      shapes.push({ name, pos: linkValues(link, herIndex, pos, 3), nrm: linkValues(link, herIndex, nrm, 3) });
    } }
  // THE SHAPE OF THE FACE (gameSkin/faceTargets.ts): one shape a face slider, `face:<slider>`, the room's own field at +1
  // read at her file's own points through her face's frame (his through his, maleFace.ts) and carried to its places as her
  // other shapes are -- weighed in a game by the slider's own number, -1 to 1, as the room weighs it (`faceFieldWeights`).
  // (Her file's every other number is the same to the bit with them. HIS points and his other shapes are rounded again,
  // within 0.2 mm -- two steps of their 14 bits -- of his file without them, MEASURED 2026-12-01: the packing's quantize,
  // run twice, sizes its grid by the points and by every shape's moves doubled with the origin among them, and his feet
  // stand at his file's origin, so the face's downward moves widen his first grid.)
  { const base = floats(prim.getAttribute('POSITION')!, 3), baseN = floats(prim.getAttribute('NORMAL')!, 3), said: string[] = [];
    for (const t of faceTargets(base, baseN, MALE ? MALE_FACE.frame : HER_FACE.frame)) {
      const pos = linkValues(link, herIndex, t.pos, 3);
      let moved = 0, most = 0;
      for (let p = 0; p < m; p++) { const d = Math.hypot(pos[p * 3], pos[p * 3 + 1], pos[p * 3 + 2]); if (d > 0) moved++; most = Math.max(most, d); }
      shapes.push({ name: t.name, pos, nrm: t.nrm ? linkValues(link, herIndex, t.nrm, 3) : null });
      said.push(`${t.id} ${moved} (${(most * drawn.scale * 1000).toFixed(1)} mm)`);
    }
    console.log(`  the face's shapes, ${said.length} (places each moves, and its most): ${said.join(', ')}`); }
  // its picture's layout (xatlas: the tool Godot lays its lightmaps by), larger pieces than its own default -- or one given
  // (our own skin's, a piece a part: src/sarahlab/ownSkin/uvLayout.ts)
  let n: number, old: Uint32Array, uv: Float32Array, index: Uint32Array, atlasSide = side;
  if (opts.layout) { ({ old, uv, index } = opts.layout); n = old.length; }
  else {
    const XA = Api(createXAtlasModule);
    const wasm = createRequire(import.meta.url).resolve('xatlasjs/dist/node/xatlas.wasm');
    const xa: any = await new Promise((done) => { const a: any = new XA(() => done(a), (p: string, d: string) => (p === 'xatlas.wasm' ? wasm : d + p)); });
    xa.createAtlas();
    // (xatlas here takes 16-bit indices: a skin of more points is laid out a group of its places at a time, `opts.groups` -- each
    // triangle in the group of its first corner, a group's points its own, so a group's edge is a seam of the picture -- and the
    // groups' pieces packed into one picture)
    const groupOf = opts.groups ?? new Uint8Array(restPos.length / 3), groupIds = [...new Set(groupOf)].sort((a, b) => a - b), groupPlaces: Uint32Array[] = [];
    for (const g of groupIds) {
      const local = new Map<number, number>(), places: number[] = [], tri: number[] = [];
      for (let t = 0; t < restIndex.length; t += 3) { if (groupOf[restIndex[t]] !== g) continue; for (let c = 0; c < 3; c++) { const v = restIndex[t + c]; let l = local.get(v); if (l === undefined) { l = places.length; local.set(v, l); places.push(v); } tri.push(l); } }
      if (places.length > 65535) throw new Error(`a group of the picture's layout has ${places.length} points; xatlas takes 65535`);
      const pick3 = (src: ArrayLike<number>) => Float32Array.from({ length: places.length * 3 }, (_, i) => src[places[Math.floor(i / 3)] * 3 + (i % 3)]);
      xa.addMesh(Uint16Array.from(tri), pick3(restPos), pick3(restNormal), null, undefined, true, false, 1);
      groupPlaces.push(Uint32Array.from(places));
    }
    const atlas = xa.generateAtlas({ maxCost: opts.maxCost ?? 8, maxIterations: 4, normalSeamWeight: 4, roundnessWeight: 0.05 }, { resolution: side, padding: 4, bilinear: true, rotateCharts: true, bruteForce: false });
    if (atlas.atlasCount > 1) throw new Error(`its picture's layout took ${atlas.atlasCount} pictures`);
    n = atlas.meshes.reduce((s: number, m: any) => s + m.vertexCount, 0); old = new Uint32Array(n); uv = new Float32Array(n * 2); const allIndex: number[] = []; atlasSide = atlas.width;
    { let at = 0; atlas.meshes.forEach((am: any, k: number) => { for (let i = 0; i < am.vertexCount; i++) { old[at + i] = groupPlaces[k][am.oldIndexes[i]]; uv[(at + i) * 2] = am.vertex.coords1[i * 2]; uv[(at + i) * 2 + 1] = am.vertex.coords1[i * 2 + 1]; } for (const v of am.index) allIndex.push(at + v); at += am.vertexCount; }); }
    index = Uint32Array.from(allIndex);
    xa.destroyAtlas();
  }
  const pick = (src: ArrayLike<number>, size: number) => { const o = new Float32Array(n * size); for (let i = 0; i < n; i++) for (let c = 0; c < size; c++) o[i * size + c] = src[old[i] * size + c]; return o; };
  const R = { pos: pick(restPos, 3), normal: pick(restNormal, 3) };
  const tangent = tangents(R.pos, R.normal, uv, index);
  // (its picture's pieces: each drawn point's piece, numbered)
  const chartOf = new Uint16Array(n);
  let charts = 0; { const parent = Int32Array.from({ length: n }, (_, i) => i); const find = (a: number): number => { while (parent[a] !== a) a = parent[a] = parent[parent[a]]; return a; }; for (let t = 0; t < index.length; t += 3) { parent[find(index[t + 1])] = find(index[t]); parent[find(index[t + 2])] = find(index[t]); } const roots = new Map<number, number>(); for (let i = 0; i < n; i++) { const r = find(i); if (!roots.has(r)) roots.set(r, roots.size); chartOf[i] = roots.get(r)!; } charts = roots.size; }
  console.log(`  its picture: ${atlasSide} x ${atlasSide}, ${charts} pieces; ${n} points drawn (${restPos.length / 3} places, its pieces' edges doubled)`);
  // her pictures, read
  const read = async (bytes: Buffer | Uint8Array): Promise<Picture> => { const { data, info } = await sharp(bytes).ensureAlpha().raw().toBuffer({ resolveWithObject: true }); return { width: info.width, height: info.height, data: new Uint8Array(data) }; };
  const normalMap = await read(prim.getMaterial()!.getNormalTexture()!.getImage()!);
  const pics = {
    colour: await read(readFileSync(BODY.colour)),
    // (his roughness his file's own picture: glTF's, its green the roughness)
    rough: await read(BODY.rough ? readFileSync(BODY.rough) : prim.getMaterial()!.getMetallicRoughnessTexture()!.getImage()!),
    height: await read(readFileSync(BODY.height)),
    normalMap,
  };
  // (her pictures read off her own triangles alone: a finger's closing triangles run across her picture's pieces --
  // fingerFills.ts -- and a pixel over one is coloured from the skin of the finger beside it)
  // (her body alone gives up her shape's detail where the game skin spans a fold: her face's, her hands' and her feet's
  // hollows are kept -- the game skin is finest there)
  const span = new Float32Array(body.rest.length / 3);
  for (let v = 0; v < span.length; v++) span[v] = part[w.placeOf[v]] === PART.body ? 1 : 0;
  // (the rule of a triangle bridging a hollow of hers, under her breasts alone -- `FOLD_UNDER_BREASTS`: everywhere, it left
  // her normal map off over her groin's creases as well, and in RECLINE, where those open, they showed as flat patches
  // edged by its triangles; MEASURED 2026-11-29, the hollows it bridges as deep at her groin as under her breasts)
  const foldMask = new Float32Array(body.rest.length / 3);
  if (!MALE) { const B = FOLD_UNDER_BREASTS, sm = (a: number, b: number, v: number) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
    for (let v = 0; v < foldMask.length; v++) { const x = Math.abs(herRest[v * 3]), y = herRest[v * 3 + 1], z = herRest[v * 3 + 2];
      foldMask[v] = sm(B.y[0] - B.ease, B.y[0], y) * (1 - sm(B.y[1], B.y[1] + B.ease, y)) * sm(B.x[0] - B.ease, B.x[0], x) * (1 - sm(B.x[1], B.x[1] + B.ease, x)) * sm(B.z - B.ease, B.z, z); } }
  const baked = bake({ surface: drawn.bakeSurface, index: drawn.bakeIndex, pos: herRest, normal: herNormal, uv: body.uv, keep: drawn.keep, span, fill: fillSkin(pics), foldMask }, { pos: R.pos, normal: R.normal, tangent, uv, index }, pics, side);
  // HER POINTS IN ITS PICTURE (Phase C, what she wears baked onto it: the room draws HER skin, her own program and all, laid out
  // in its picture's layout): each of her file's points, where it lies on the game skin as it was laid -- the nearest of it
  // facing her way -- as its picture's place (u, v) and the piece of its picture that is in, three Uint16 a point (u and v
  // over 65535; 65535 where none is within 3 cm). A triangle of hers whose corners lie in two pieces is not drawn there.
  { const nh = body.rest.length / 3, out = new Uint16Array(nh * 3).fill(65535), grid = new SurfaceGrid(R.pos, index);
    let none = 0, most = 0;
    for (let v = 0; v < nh; v++) {
      const h = grid.closest(herRest[v * 3], herRest[v * 3 + 1], herRest[v * 3 + 2], 0.03, [herNormal[v * 3], herNormal[v * 3 + 1], herNormal[v * 3 + 2]], 0.1) ?? grid.closest(herRest[v * 3], herRest[v * 3 + 1], herRest[v * 3 + 2], 0.03);
      if (!h) { none++; continue; }
      most = Math.max(most, Math.sqrt(h.d2));
      const a = index[h.tri * 3], b = index[h.tri * 3 + 1], c = index[h.tri * 3 + 2];
      const u = h.u * uv[a * 2] + h.v * uv[b * 2] + h.w * uv[c * 2], vv = h.u * uv[a * 2 + 1] + h.v * uv[b * 2 + 1] + h.w * uv[c * 2 + 1];
      out[v * 3] = Math.min(65534, Math.max(0, Math.round(u * 65535))); out[v * 3 + 1] = Math.min(65534, Math.max(0, Math.round(vv * 65535)));
      out[v * 3 + 2] = chartOf[h.u >= h.v && h.u >= h.w ? a : h.v >= h.w ? b : c];
    }
    herUv = out;
    console.log(`  her points in its picture: ${nh - none} of ${nh}, the farthest ${(most * 1000).toFixed(1)} mm off it`); }
  console.log(`  baked at ${side}: her skin under each pixel p50 ${baked.offMm[0]} mm, p95 ${baked.offMm[1]}, most ${baked.offMm[2]}; her normal map left off by ${baked.folded} of its ${n} points (bridging a hollow of hers)`);
  if (process.env.FOLD_REPORT) {
    // (where its triangles bridge her hollows, and how deep: under her breasts, at her groin, elsewhere)
    const where = (i: number) => { const x = R.pos[i * 3], y = R.pos[i * 3 + 1], z = R.pos[i * 3 + 2]; return y > 1.1 && y < 1.3 && Math.abs(x) < 0.25 && z > -0.06 ? 'under breasts' : y > 0.72 && y < 0.95 && Math.abs(x) < 0.2 ? 'groin and hips' : 'elsewhere'; };
    const by = new Map<string, number[]>();
    for (let i = 0; i < n; i++) { const k = where(i); (by.get(k) ?? by.set(k, []).get(k)!).push(baked.foldAt[i]); }
    for (const [k, a] of by) { a.sort((x, y) => x - y); const q = (f: number) => a[Math.floor(f * (a.length - 1))].toFixed(3); console.log(`  fold ${k}: ${a.length} points, p50 ${q(0.5)} p90 ${q(0.9)} p99 ${q(0.99)} most ${q(1)}; over 0.05 ${a.filter((x) => x > 0.05).length}, over 0.1 ${a.filter((x) => x > 0.1).length}, over 0.15 ${a.filter((x) => x > 0.15).length}`); }
  }
  const png = (d: Uint8Array) => sharp(Buffer.from(d), { raw: { width: side, height: side, channels: 4 } }).removeAlpha().png({ compressionLevel: 9 }).toBuffer();
  const webp = (d: Uint8Array) => sharp(Buffer.from(d), { raw: { width: side, height: side, channels: 4 } }).removeAlpha().webp({ quality: 92 }).toBuffer();
  const [colourPng, normalPng, roughWebp, heightPng] = await Promise.all([webp(baked.colour), png(baked.normal), webp(baked.rough), png(baked.height)]);
  // the file: her file with her body's numbers put back as the game skin's, her worn parts left out, quantised and packed
  const game = cloneDocument(doc);
  const gRoot = game.getRoot(), gMesh = gRoot.listMeshes()[0];
  for (const p of gMesh.listPrimitives()) if (p.getMaterial()?.getName() !== 'Material_0') { gMesh.removePrimitive(p); p.dispose(); }
  const gPrim = gMesh.listPrimitives()[0], buffer = gRoot.listBuffers()[0];
  const acc = (array: Float32Array | Uint16Array | Uint8Array | Uint32Array, type: 'SCALAR' | 'VEC2' | 'VEC3' | 'VEC4', normalized = false) => game.createAccessor().setArray(array).setType(type).setNormalized(normalized).setBuffer(buffer);
  for (const sem of gPrim.listSemantics()) gPrim.setAttribute(sem, null);
  gPrim.setAttribute('POSITION', acc(pick(localPos, 3), 'VEC3'));
  gPrim.setAttribute('NORMAL', acc(pick(localNormal, 3), 'VEC3'));
  // (its tangents on the file's own shape, her 100% belly, as a game reads them: the pictures' frame at her 0% is the same
  // frame of its picture's layout, turned with her skin)
  gPrim.setAttribute('TANGENT', acc(tangents(pick(localPos, 3), pick(localNormal, 3), uv, index), 'VEC4'));
  gPrim.setAttribute('TEXCOORD_0', acc(uv, 'VEC2'));
  { const j = new Uint16Array(n * 4), b = new Uint8Array(n * 4); for (let i = 0; i < n; i++) for (let c = 0; c < 4; c++) { j[i * 4 + c] = bones.joints[old[i] * 4 + c]; b[i * 4 + c] = bones.bytes[old[i] * 4 + c]; } gPrim.setAttribute('JOINTS_0', acc(j, 'VEC4')); gPrim.setAttribute('WEIGHTS_0', acc(b, 'VEC4', true)); }
  if (cover) gPrim.setAttribute('_CLOTH_COVER', acc(pick(cover, coverSize), (['SCALAR', 'VEC2', 'VEC3', 'VEC4'] as const)[coverSize - 1]));
  // (each drawn point's own number, carried through the packing below, which REORDERS the points for a graphics card's
  // cache: the link is written in the file's final order from it, and it is taken out before the file is written --
  // MEASURED 2026-11-28, a link written in the atlas's order drew the game skin as a heap of slivers in the room)
  gPrim.setAttribute('_DRAWN', acc(Float32Array.from({ length: n }, (_, i) => i), 'SCALAR'));
  gPrim.setIndices(acc(index, 'SCALAR'));
  for (const t of gPrim.listTargets()) { gPrim.removeTarget(t); t.dispose(); }
  shapes.forEach((sh) => { const t = game.createPrimitiveTarget(sh.name); t.setAttribute('POSITION', acc(pick(sh.pos, 3), 'VEC3')); if (sh.nrm) t.setAttribute('NORMAL', acc(pick(sh.nrm, 3), 'VEC3')); gPrim.addTarget(t); });
  { const extras = (gMesh.getExtras() ?? {}) as { targetNames?: string[] }; gMesh.setExtras({ ...extras, targetNames: shapes.map((sh) => sh.name) }); gMesh.setWeights(shapes.map((_, k) => gMesh.getWeights()[k] ?? 0)); }
  const mat = gPrim.getMaterial()!;
  const tex = (bytes: Buffer, mime: string, name: string) => game.createTexture(name).setImage(new Uint8Array(bytes)).setMimeType(mime);
  mat.setBaseColorTexture(tex(colourPng, 'image/webp', 'gameColour')).setNormalTexture(tex(normalPng, 'image/png', 'gameNormal')).setMetallicRoughnessTexture(tex(roughWebp, 'image/webp', 'gameRough'));
  await MeshoptEncoder.ready;
  await game.transform(prune(), quantize({ quantizePosition: 14, quantizeNormal: 10, quantizeTexcoord: 12, quantizeWeight: 8 }), meshopt({ encoder: MeshoptEncoder, level: 'medium' }));
  const drawnAt = gPrim.getAttribute('_DRAWN')!, finalOrder = new Uint32Array(drawnAt.getCount());
  { const e: number[] = []; for (let i = 0; i < finalOrder.length; i++) finalOrder[i] = drawnAt.getElement(i, e)[0]; }
  if (new Set(finalOrder).size !== n) throw new Error('the packing lost or doubled a drawn point');
  gPrim.setAttribute('_DRAWN', null); drawnAt.dispose();
  mkdirSync(SITE_OUT, { recursive: true });
  const name = opts.name ?? `${BODY.name}-${Math.round(asked / 1000)}k`;
  const bytes = await (await gltfIo()).registerDependencies({ 'meshopt.encoder': MeshoptEncoder }).writeBinary(game);
  writeFileSync(`${SITE_OUT}/${name}.glb`, bytes);
  writeFileSync(`${SITE_OUT}/${name}-height.png`, heightPng);
  writeFileSync(`${SITE_OUT}/${name}-her-uv.bin`, Buffer.from(herUv!.buffer));
  // and its link to her, for the room (and a game) to carry her shape files and her shaped points over: each drawn point's
  // place, and each place's three points of her file and its weights on them (link.ts `encodeLink`)
  writeFileSync(`${SITE_OUT}/${name}-link.bin`, Buffer.from(encodeLink({ ...gameLinkOf(link, herIndex, Uint32Array.from(finalOrder, (j) => old[j]), offsets), turns })));
  console.log(`  wrote ${SITE_OUT}/${name}.glb: ${(bytes.length / 1048576).toFixed(2)} MB (${n} points, ${index.length / 3} triangles, ${shapes.length} shapes); ${((Date.now() - t2) / 1000).toFixed(1)} s`);
}

/**
 * OUR OWN SKIN read from its lay (`--own`): its places at her 0% as laid (her lips' and navel's moves on), its triangles (the
 * template's quads split as `templateTriangles` splits them), her teeth and tongue left out, each place linked to the nearest of
 * her skin facing its way (within 4 cm), and its picture's layout grouped by its parts (her head, her trunk, each leg and
 * foot, each arm and hand).
 */
async function ownSkinFile(dir: string) {
  if (MALE) throw new Error('our own skin is hers alone');
  const { templateTriangles } = await import('../../src/sarahlab/ownSkin/template');
  const d = JSON.parse(readFileSync(`${dir}/own-trunk.json`, 'utf8')) as { pos: number[]; quads: number[]; part: number[]; col: number[]; ring: number[]; lips?: { index: number[]; move: number[] }; navel?: { normal: number[]; out: number[]; bowl: number[] } };
  const all = d.pos.length / 3, P = Float64Array.from(d.pos);
  d.lips?.index.forEach((v, i) => { for (let c = 0; c < 3; c++) P[v * 3 + c] += d.lips!.move[i * 3 + c]; });
  // HER NAVEL LAID FLAT (`patches.ts` `navelMove` at the room's in/out 0.5), as her skin it is linked to is laid flat
  // (`herDrawnSkin`): the room lays her navel afresh at every size and the link carries that to us. Linked as laid (her
  // bowl at her 0%), our navel's hollow went in as a carry under the room's navel, and at her 73% her outie was drawn on
  // us as a shallow dent (MEASURED 2026-12-23, pictured beside her full skin).
  let flatMoved = 0;
  if (d.navel) for (let v = 0; v < all; v++) {
    const mv = navelMove(d.navel.out[v], d.navel.bowl[v], 0.5);
    if (mv) { flatMoved++; for (let c = 0; c < 3; c++) P[v * 3 + c] += mv * d.navel.normal[c]; }
  }
  if (flatMoved) console.log(`  our navel laid flat for the link: ${flatMoved} points`);
  const tris = templateTriangles({ count: all, quads: Uint32Array.from(d.quads), part: Uint8Array.from(d.part) } as never, P);
  const OUT_PARTS = new Set([32, 33, 34]), keep = new Int32Array(all).fill(-1), kept: number[] = [];
  for (let v = 0; v < all; v++) if (!OUT_PARTS.has(d.part[v])) { keep[v] = kept.length; kept.push(v); }
  const index: number[] = [];
  for (let t = 0; t < tris.length; t += 3) { const a = keep[tris[t]], b = keep[tris[t + 1]], c = keep[tris[t + 2]]; if (a >= 0 && b >= 0 && c >= 0) index.push(a, b, c); }
  const m = kept.length, pos = new Float64Array(m * 3);
  kept.forEach((v, i) => { for (let c = 0; c < 3; c++) pos[i * 3 + c] = P[v * 3 + c]; });
  const restIndex = Uint32Array.from(index), nrm = vertexNormals(pos, restIndex), hits: LinkPoint[] = [];
  let far = 0, most = 0;
  for (let p = 0; p < m; p++) {
    const x = pos[p * 3], y = pos[p * 3 + 1], z = pos[p * 3 + 2];
    const h = surface.closest(x, y, z, 0.04, [nrm[p * 3], nrm[p * 3 + 1], nrm[p * 3 + 2]], 0.1) ?? surface.closest(x, y, z, 0.04) ?? surface.closest(x, y, z);
    if (!h) throw new Error(`our point ${kept[p]} is nowhere near her`);
    const dd = Math.sqrt(h.d2); most = Math.max(most, dd); if (dd > 0.005) far++;
    hits.push({ tri: h.tri, u: h.u, v: h.v, w: h.w });
  }
  // (its picture's layout by groups of its parts: her head and its parts, her trunk and its patches, each leg with its foot and
  // toes, each arm with its hand)
  const GROUP: Record<number, number> = { 19: 0, 20: 0, 21: 0, 22: 0, 23: 0, 24: 0, 25: 0, 26: 0, 27: 0, 28: 0, 31: 0, 4: 2, 15: 2, 29: 2, 5: 3, 16: 3, 30: 3, 2: 4, 17: 4, 3: 5, 18: 5 };
  const groups = Uint8Array.from(kept, (v) => GROUP[d.part[v]] ?? 1);
  console.log(`our own skin (${dir}): ${m} points of its ${all} (its teeth and tongue left out), ${restIndex.length / 3} triangles; linked to her within ${(most * 1000).toFixed(1)} mm (${far} further than 5 mm)`);
  // ITS PICTURE LAID OUT A PIECE A PART (src/sarahlab/ownSkin/uvLayout.ts): xatlas cut it in some 9,000 pieces whatever it
  // was asked (MEASURED), and each piece's edge is a seam where what she wears, drawn on it, shows flecks; `--xatlas` lays
  // it out as before
  const side = Number(arg2('side', '2048'));
  let layout: { old: Uint32Array; uv: Float32Array; index: Uint32Array } | undefined;
  if (!process.argv.includes('--xatlas')) {
    const { openingSides, ownChartOf, ownLayout } = await import('../../src/sarahlab/ownSkin/uvLayout');
    const sides = openingSides(d.part, d.col, d.pos);
    const t = Date.now(), L = ownLayout({ pos, normal: nrm, index: restIndex, chartOfPlace: Int32Array.from(kept, (v) => ownChartOf(d.part[v], d.col[v], d.ring[v], sides.get(d.col[v]) ?? 0)), side, padding: 4, log: (s) => console.log(s) });
    console.log(`  laid out a piece a part in ${((Date.now() - t) / 1000).toFixed(1)} s: ${L.pieces} pieces, ${L.flipped} triangles turned over, ${L.ppm.toFixed(0)} pixels a metre`);
    layout = { old: L.old, uv: L.uv, index: L.index };
  }
  await stageTwo(m, pos, restIndex, hits, { name: 'sarah-own', side, groups, carry: true, maxCost: Number(arg2('max-cost', '8')), layout });
  // and its copy for the room, without its shapes (roomCopy.mts: a phone has not the memory to read them; the room never draws them)
  { const io = (await gltfIo()).registerDependencies({ 'meshopt.encoder': MeshoptEncoder }), d = await io.read(`${SITE_OUT}/sarah-own.glb`), taken = await withoutShapes(d), bytes = await io.writeBinary(d);
    writeFileSync(`${SITE_OUT}/sarah-own-room.glb`, bytes);
    console.log(`  wrote ${SITE_OUT}/sarah-own-room.glb: ${(bytes.length / 1048576).toFixed(2)} MB (${taken} shapes taken out)`); }
}

/**
 * HIS BODY FILE READ AS `loadBody` READS HERS (scripts/preview/body.mjs: her reader holds to her midline and her byte
 * weights): his rest points (metres, his file's frame: `readMale`), his facing (unit), his picture's places, his triangles,
 * and his bones and weights -- his are 32-bit numbers, given here over 255 as hers are.
 */
function loadHim(d: typeof doc) {
  const m = readMale(d), prim = m.prim, n = m.n;
  const floats = (a: { getCount(): number; getElement(i: number, e: number[]): number[] }, size: number) => { const o = new Float32Array(a.getCount() * size), e: number[] = []; for (let i = 0; i < a.getCount(); i++) { a.getElement(i, e); for (let c = 0; c < size; c++) o[i * size + c] = e[c]; } return o; };
  const normal = floats(prim.getAttribute('NORMAL')!, 3);
  for (let v = 0; v < n; v++) { const l = Math.hypot(normal[v * 3], normal[v * 3 + 1], normal[v * 3 + 2]) || 1; normal[v * 3] /= l; normal[v * 3 + 1] /= l; normal[v * 3 + 2] /= l; }
  const W = m.W.getArray() as Float32Array, weights = new Float32Array(W.length);
  for (let i = 0; i < W.length; i++) weights[i] = W[i] * 255;
  return { rest: Float32Array.from(m.rest), normal, uv: floats(prim.getAttribute('TEXCOORD_0')!, 2), index: Uint32Array.from(m.index), bones: { joints: m.joints, weights } };
}
