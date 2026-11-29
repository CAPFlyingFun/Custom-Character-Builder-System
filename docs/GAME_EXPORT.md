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

## Versions

- A game file carries `version`. A change that a game would read wrongly makes a new version; new fields can arrive without one.
- `builder.commit` names the exact code that wrote the file.
