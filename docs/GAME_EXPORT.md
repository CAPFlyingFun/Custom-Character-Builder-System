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
| `<name>-hair.glb` | Her hairstyle on the same skeleton, its picture in her hair's colour. Its morph `shorter` is set to her length (0 its longest, 1 its shortest). |
| `<name>-tee.glb` | The cloth tee, when she wears one: its shape as it hangs on her when EXPORT is pressed, skinned to the same skeleton (each point carried by the bones of the skin under it), its fabric baked into its own picture, the edges its cut leaves see-through in that picture's alpha (alpha mask, cutoff 0.5). Both sides drawn. Plain glTF: nothing compressed. |
| `<name>-skirt.glb` | The cloth skirt, when she wears one: as the tee, its bones eased toward her hips' down its length (its hem half its own, half her hips'). |
| `README.txt` | What each file is, and the shape `shape:asExported` (below). |

Load the .glb files and bind them to one skeleton (they share its bone names). The tee and the skirt do not swing as cloth, and fit her as she was when exported: change her shapes in the game and they stay as they were. Nothing of the builder's code or shaders is needed: they are ordinary glTF 2.0 with `EXT_meshopt_compression`, `KHR_mesh_quantization` and (where a picture is WebP) `EXT_texture_webp`. A browser that cannot write WebP (Safari) writes JPEG pictures.

**Her shapes.** The game skin's morphs are named (`mesh.extras.targetNames`: `belly`, `belly200`, `breast100`, `navelOut`, `shape:bellyWidth`, … `shape:nipples`; his: `armRaiseL`, `armRaiseR`, `shape:belly`). The dressed file sets `mesh.weights` to her shapes as she was set, so it opens shaped. The bare files on the site (`models/game/*.glb`) have the same names with every weight 0.

**`shape:asExported`.** The dressed file has one more morph, last, on at 1: her shape as the builder drew her, less what the file's own shapes make of her at their weights -- the builder's smoothings the file has no shape for (at her 0% belly, up to 2.7 cm on her lower belly). With it the file is her as the builder drew her to 2 mm. Moving her own shapes far from those exported, turn it down.

**Its fabrics.** A fabric's weave (a knit's loops) is finer than a pixel of the game skin's picture: in the dressed pictures it is its even colour.

**Not in it yet:** her shoes, her opening, her build (HEIGHT & PROPORTIONS), her face's shapes and her pose. `asset.extras.ccbs` names the builder, its commit, the character and the size.

## Versions

- A game file carries `version`. A change that a game would read wrongly makes a new version; new fields can arrive without one.
- `builder.commit` names the exact code that wrote the file.
