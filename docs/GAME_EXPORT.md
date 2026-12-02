# A character for a game: the Character Builder's export

Library › CHARACTERS › EXPORT… › **+ FOR GAMES** (on by default) hands over one `.zip`:

| File | What it is |
|---|---|
| `characters.json` | The builder's own book. IMPORT reads it in the builder, and so does any game that runs a copy of the builder's code (Galaxy Defender, PocketForge): an exact reload. |
| `game/<name>.json` | Each character written out for **any** game (format `ccbs-character`, below). |
| `game/<name>.jpg` | Her card's picture. |
| `pictures/<id>.<ext>` | Your own pictures that her fabrics wear. |
| `README.txt` | What each file is. |

The builder's IMPORT also takes a single `game/<name>.json`, because its `recipe` is her save.

The format lives in `src/sarahlab/gameExport.ts` (types `GameCharacter` and the rest). `tests/gameExport.test.ts` holds it.

## Which way to read it

1. **Your game runs the builder's code** (a hidden Character Room, the TypeScript): load `characters.json` or the game file's `recipe`. You get her exactly as she was saved.
   - Then read the room's **load report**. When she is dressed, the Library's status line `[data-field="sarahlab-character-status"]` sends the event `ccbs:character-loaded` (it bubbles; `detail` is the report).
   - The same report is on that line as `data-report` (JSON), with `data-report-state` set to `loading`, `late` or `done`. The room hook `onCharacterLoaded` gets it too, and so does the probe `characterReport()`.
   - `late` means she is still not dressed 90 s on; `problems` says what the room is waiting for. A `done` follows if she gets dressed after all.
   - `report.ok` is false whenever she is not wearing what she was saved in. `report.problems` says why in plain words. For example:
     - "she was saved in X and wears Y"
     - "her layer 2, "teeV", was not put on"
     - "her outfit X is not one of this builder's"
     - "the room was still waiting for hair after 90 s" (a `late` report)
   - Never assume she loaded as saved. Read `ok`.
2. **Your game has its own renderer** (Godot, another engine): read the game file's numbers. They are all written out, so there is nothing to look up in the builder. You also need the builder's base bodies from its site, `builder.site`.

## `game/<name>.json`

```text
format "ccbs-character" · version 1
builder { version, commit, site }   which build made it; site = where its bodies, fabrics and pictures are
name, savedAt, picture              picture: her card in the zip, or null
body
  sex "female" | "male" · model (the builder's id: "v2-body", "male-base")
  belly { percent, size }           percent: the belly slider, 0..200; size: the same, plus her Depth past 200 (to 215)
  refine                            her refined 0% shape on
  controls { <key>: { value, unit, approved, min, max, group, label } }   every body control, moved or not
  navelOut                          his navel (male base body): 0 innie, 0.5 half out, 1 outie; 0 for hers
head                                the builder's HeadLook: hair { style, length 0..1, colour }, eyes, brows, lips,
                                    lashes, face sliders, beard / marks / detail / overlay when she has them.
                                    A colour is "#rrggbb", or null: the body's own (the part's own picture).
clothes
  outfit, outfitKnown               the builder's outfit she starts from (its table, OUTFITS)
  basedOn                           the shared outfit her clothes were based on, already resolved here (null: her own)
  wears { garments[], clothTee, skirt }   what the outfit wears that is not paint
  takenOff[], shoes                 what she has taken off; shoes "sneakers" | "none" | null (as the outfit has it)
  pieces[]                          the painted pieces, TOP FIRST (order 1 is drawn over every other piece)
    order, slot (0 = bottom layer)
    kind "top" | "bottom" | "onePiece" | "legwear" | null (painted by hand)
    template, name                  the cut, by id and as the editor names it
    sliders { <id>: { label, value, min, max } }   as the editor shows them
    fabric { family, familyName, colour, hex, custom, picture, tileCm, roughness, sheer }
    edging  "match" (its own fabric) | a fabric
    stitch, opacity, params         params: every number of its cut (to rebuild it with the builder's code)
  garmentFabrics { <name>: { fabric, edging } }   a modelled or cloth garment's fabric
  clothTee, skirt                   the cloth tee's and the skirt's own settings, where she has them (null: the outfit's)
  detailThrough { nipple, navel, vulva, body }   0..1 through her clothes, null = AUTO (body: the trunk's muscles)
  builtPieces                       straps and cords made in the clothing builder (they are in the recipe)
stats
  lungs { totalL, vitalL, tidalL, perMinute, tidalOfVital, mostLPerMin, mostPerMinute }
  heart { restPerMinute, peakAt, peakPerYear }    peak = peakAt - peakPerYear x age
  age 28 · atRest / hardest { breathsPerMinute, breathL, airLPerMin, heartPerMinute }
  pregnancy (null for the male body)
    asSaved                         PREGNANT, and what was typed (null each: not typed)
    inForce { startBelly, biggestBelly, deliveryWeek, endBelly, weekNow }   by the builder's rule, for one baby
problems[]                          what could not be written out (a shared outfit missing from the book)
recipe                              the builder's book holding her and the shared outfits she needs
```

### What a piece's numbers mean

A cut is laid on the body's own coordinates, so it fits any build of the same base body:

- `trunk`: 0 at her hip joints, 1 at the base of her neck.
- `leg`: 0 at the hip joint, 1 at the ankle.
- `arm`: 0 at the shoulder, 1 at the wrist.

The sliders use these coordinates:

- **WAISTBAND (FRONT)** and **HIPS & BACK RISE**: heights on her trunk.
- **LEG LENGTH**: how far down her leg.
- **LEG TOP**: where a stocking or sock begins down her leg.
- **HEM / BELLY** and **NECKLINE / TOP EDGE**: heights on her trunk.
- **SLEEVE**: how far down her arm.

The exceptions carry their unit in their label, for example EDGING WIDTH (CM) and CUTOUT DROP (CM UNDER HER NECK).

A fabric's `hex` is its swatch's colour, or the colour picked. `tileCm` is one repeat of its weave on her at `stitch` 1. `family` `"flat"` has no weave.

## A dressed game body (8K or 20K)

Settings › GAME BODY › **20K** or **8K**, then **EXPORT DRESSED** hands over one `.zip` for the character shown:

| File | What it is |
|---|---|
| `<name>-20k.glb` (or `-8k`) | The game skin with what she wears drawn into its own pictures: painted clothes, face (eyes, brows, lips), freckles, skin colour. Its roughness and normal pictures carry the paint's too (smooth and flat under paint). On the builder's one skeleton. |
| `<name>-hair.glb` | Her hairstyle on the same skeleton, its picture in her hair's colour (PNG, its colour kept under its see-through texels). Its morph `shorter` is set to her length (0 its longest, 1 its shortest). Its strands are written from both sides, each triangle twice with the second turned round, and its material is one-sided: a strand's back is lit as its front, as the builder lights it. (A double-sided material has its back faces' facing turned round, and the tips over a crown drew black.) |
| `<name>-tee.glb` | The cloth tee, when she wears one: its shape as it hangs on her when EXPORT is pressed, skinned to the same skeleton (each point carried by the bones of the skin under it), its fabric baked into its own picture (PNG, its colour kept under its see-through texels), the edges its cut leaves see-through in that picture's alpha (alpha mask, cutoff 0.5). Both sides drawn. Plain glTF: nothing compressed. It carries her shapes (below). |
| `<name>-skirt.glb` | The cloth skirt, when she wears one: as the tee, its bones eased toward her hips' down its length (its hem half its own, half her hips'). It carries her shapes too. Where the tee's hem lies over it, its picture is see-through, as the builder leaves it undrawn there: the two are made to be worn together. |
| `<name>-opening.glb` | Hers only: her skin round her opening and her opening's area as the builder drew them, a piece of its own on the same skeleton with its own picture, carrying her shapes. The game skin's triangles over it are left out of `<name>-20k.glb` (or `-8k`), so a game draws the two together; where they meet it lies a little under the game skin (0.5 mm and more, by how far the game skin's triangles dip under her skin there), so the game skin's cut edge is drawn over it and nothing shows through. |
| `<name>-shoes.glb` | Her sneakers, when she wears them: two meshes (`sneakerL`, `sneakerR`), each its seven parts (upper, midsole, outsole, laces, collar, tongue, label) as primitives with a material each, on the same skeleton, carried by the bones of her skin nearest each point. Their colours are the builder's; the upper and the tongue take a per-point colour (`COLOR_0`, the upper's two blues) over a knit picture, the label a picture of its own. Fewer triangles than the builder's (a fifth on the 8K, two fifths on the 20K, each part on its own, where one part meets the next held). Plain glTF. |
| `README.txt` | What each file is, and the shape `shape:asExported` (below). |

Load the .glb files and bind them to one skeleton (they share its bone names). Nothing of the builder's code or shaders is needed: they are ordinary glTF 2.0 with `EXT_meshopt_compression`, `KHR_mesh_quantization` and (where a picture is WebP) `EXT_texture_webp`. A browser that cannot write WebP (Safari) writes JPEG pictures.

**Her shapes.** The game skin's morphs are named (`mesh.extras.targetNames`: `belly`, `belly200`, `breast100`, `navelOut`, `shape:bellyWidth`, … `shape:nipples`; his: `armRaiseL`, `armRaiseR`, `shape:belly`). The dressed file sets `mesh.weights` to her shapes as she was set, so it opens shaped. The bare files on the site (`models/game/*.glb`) have the same names with every weight 0.

**Her face.** The game skins carry the builder's 22 face sliders as shapes of their own, `face:<slider>` (`face:faceWidth`, `face:jawWidth`, `face:noseLength`, … `face:eyeDepth`, `face:earSize`), each the slider's move at +1. A slider runs -1 to 1 and its shape is linear in it: set the weight to the slider's number, negative too (glTF allows any weight; an engine that clamps weights to 0..1 needs each split in two). The dressed file sets them to her face as she was set. They cost memory: in three.js a morph is a picture of the mesh's points, about 0.4 MB each on the 9K and 0.8 MB on the 20K, for each distinct geometry.

**The tee's and the skirt's shapes.** Each carries her shapes by the same names (the ones that move it more than 0.1 mm: her face's do not), and opens with them set as she was. Hers are her belly's sizes, her bust and her arms raised (`belly` … `belly200`, `breast100`, `armRaiseL`, …). His are his belly (`shape:belly`, his belly's % / 100, up to 2) and his arms raised. Her body controls' shapes (`shape:bellyWidth` and the rest of `shape:*`) are not carried: set in a game, the clothes keep the shape they were exported in. A point lying on her moves as the spot of her skin it is bound to; one hanging off her (over 2 cm) as the skin behind it, the two mixed between. And at each of her belly's key sizes (`belly`, `belly25` … `belly200`, with her upper belly, bust and resting tilt as the builder sets them there), every point is kept at least 3 mm off the game skin it was exported with (or no nearer than it hung), its belly shapes moved to do it. Set the same weights on the game skin and on them, and they follow her belly and her bust together; a size between two keys is the two mixed, on both.

**Her build (HEIGHT & PROPORTIONS).** Written on every file's joints: their translation and size as her build sets them (their rotation and the inverse binds are the base skeleton's). Skinned by the files' own nodes she stands as tall and as long-limbed as she was built; the field her build lays in her skin is in `shape:asExported`. An animation that sets joints' translations (more than the hips') undoes it; one that turns them keeps it.

**`shape:asExported`.** The dressed file has one more morph, last, on at 1: her shape as the builder drew her, less what the file's own shapes make of her at their weights -- the builder's smoothings the file has no shape for (at her 0% belly, up to 2.7 cm on her lower belly). With it the file is her as the builder drew her to 2 mm. Moving her own shapes far from those exported, turn it down.

**Its fabrics.** A fabric's weave (a knit's loops) is finer than a pixel of the game skin's picture: in the dressed pictures it is its even colour.

**Her shoes.** `asset.extras.ccbs.liftM` (in the shoes' file and, as `shoes.liftM`, in the game skin's) is how far they stand her up, in metres (16 mm at the base model's feet): the builder stands her on their soles, so a game raises the whole character by it while she stands on her feet. The game skin's triangles under them are left out of its file (`shoes.trianglesUnderThem`): its feet are inside the shoes, and drawn with them a coarse game skin's foot could stand out through a shoe where it fits close. For bare feet, export again with SNEAKERS off. The knit's relief (a bump map in the builder) is not in the file.

**Her opening, open.** The opening's file has a shape for each key of BIRTH OPENING, `opening:<key>` (0, 12, 20, 25, 50, 75 and 100: 100 is a 10 cm circle, crowning), each 0 in the file: set one to 1, or blend the two either side of what you want, as her belly's keys are. `opening:0` is there only when she was exported open. Her legs open her in the builder -- 12% with her legs apart, 20% squatting or reclining; `asset.extras.ccbs.opening.legsOpen` has the table by how far her thighs are spread (degrees). Her baby passing through it in a birth is the game's.

**Her poses.** The game skin's file holds her poses as glTF animations of one keyframe each (STEP): `pose:<id>` -- the builder's own (`stand`, `tpose`, `sit`, `apart`, `squat`, `recline`) and the pose library's (`core-01-neutral` … `core-16-walking-key`, and the poses he saved) -- and `pose:<id>@200` where her 200% belly changes the pose by more than 2 degrees (blend the two by her belly). Each is the turn of each of her bones on its parent and her hips' bone's place (its translation and turn from the armature, the floor at 0), as the builder puts her in it at her 0% (or 200%) belly, BAREFOOT. Play one (three.js: `mixer.clipAction(clip).play(); mixer.update(0)`; Godot: play and `seek(0, true)`), or read its one frame, to put her in it; a clip finds its bones by name, so play the same clip on every file of the zip. Bones no pose turns are in none of them. Each clip's `extras.ccbs` says what holds her: `support` (`feet`, `seat` and `seatM`, `floor`, `mat` and `matM` -- SQUAT stands on the builder's birth mat -- or `bed` and `hipsM`: RECLINE leans back onto a bed's edge, her hips that high) and `onFeet`: in her shoes, raise her by `liftM` in a clip that is `onFeet`. A pose's smoothings in the builder (her armpits relaxed, her groin, her seated belly) are not in the clips. How a game moves her from one pose to the next is the game's.

**The cloth swings.** The tee's and the skirt's files carry chains of swing bones -- down the skirt from its waist (12 chains of 4), round the tee's hem below her waist (8 of 2) -- each chain ending in a tail bone with no weight, the cloth weighted into them more the further down it hangs; and their springs as `VRMC_springBone` 1.0 (in `extensionsUsed`): each chain's stiffness, gravity, drag and hit radius, and her thighs and shins as capsule colliders on her leg bones. three-vrm's spring-bone loader and Godot's VRM addon read it; `asset.extras.ccbs.swing` has the same numbers by bone name for any other spring-bone tool (Godot's `SpringBoneSimulator3D`). Without one the cloth hangs as exported. The numbers are the builder's tuning (a skirt: stiffness 1, gravity 0.1, drag 0.4; a tee: 2, 0.05, 0.5); a spring's push is per frame, so they behave as tuned at 60 frames a second.

Her hair takes none of her face's shapes (the builder moves her hairline with her forehead). `asset.extras.ccbs` names the builder, its commit, the character and the size.

## Versions

- A game file carries `version`. A change that a game would read wrongly makes a new version; new fields can arrive without one.
- `builder.commit` names the exact code that wrote the file.
