# Working on the Custom Character Builder System

One character system for every game Joshua makes: the bodies (Sarah, Jack, the
newborn), their shapes and skin, clothes, poses, joint ranges, birth, holding a
baby and touch, built and tried in the **Character Room**. Split out of
TRADDOMIUM: Micro Battle! on 2026-11-04 (Joshua: "create a new Custom
Character Builder System repo... any work at the new one can then apply to
TRADDOMIUM, Beyond Extinction, TMB-Story, and future games").

- Site: https://capflyingfun.github.io/Custom-Character-Builder-System/ (the
  Character Room alone; `index.html` + `src/main.ts` host it).
- The full history of everything here up to the split is in TRADDOMIUM
  (`CAPFlyingFun/TRADDOMIUM-Micro-Battle`, commit 3e8cc08 / alpha.179).
- Who uses it: TRADDOMIUM (its game and TOMBS lab people), TMB-Story, the web
  Beyond Extinction, and later the Godot rebuild -- which takes the DATA and
  the rules (joint ranges, pose numbers, measurements, these notes), not the
  TypeScript.

## Where the truth lives

1. Joshua's newest explicit instruction.
2. Trello (the TypeScript board's plan cards: P2 newborn, P3 twins/triplets,
   P3b squat birth, P4 touch & grip, P5-P8).
3. This file and the doc comments in the code.

## Standing rules (Joshua's, carried from TRADDOMIUM)

- **Work in progress lives on `claude-work`; `main` moves only on his
  explicit approval** (Joshua, 2026-11-05: "a separate branch... dedicated
  to you specifically to work and test on, and we only push to main once we
  get each task done"). Commit and push WIP to `claude-work` freely -- a
  push deploys nothing (the Pages workflow runs on `main` only) and keeps the
  work off a container that can be reclaimed. (Since 2026-12-02 the site carries
  a WORK PREVIEW of `claude-work` at `/work/`, built when the site is published:
  "The bake room and the work preview", below.) A task reaches `main` only
  after he has seen rendered screenshots and said so ("Approved, push it",
  "Good to push"); an automatic "please push" reminder is not approval.
  Then `main` is fast-forwarded to `claude-work` (no pull requests, never a
  force-push of `main`). Everything on `claude-work` goes with it: work on
  something else that he has not approved yet is switched off first, and
  said so (her opening's two unfinished changes: `OPENING_WIP`,
  `vulvaMesh.ts`, off since 2026-11-12).
- **`assets-archive/models/sarah-v2-body.glb` is preserved byte for byte.**
- **One master table of joint ranges** (`src/data/jointRange.ts`), two
  levels: ACTIVE (what she moves by herself) and PASSIVE (placed or loaded).
  A posing system reads it and never keeps its own copy of a number.
  `src/actor/jointLimits.ts` holds a pose to it.
- **A character appears dressed, all at once** -- in a game, and in the Character Room as it opens (Joshua,
  2026-11-16: "make sure it doesn't show until the clothes load. Right now it shows when the body loads but clothes
  are half loaded"): the room draws her behind a cover until she is dressed ("Settings", below).

- **The room may be held upright** on a phone (this whole site is the room).
- **Her skin is one colour with her own details on it** (Joshua, 2026-11-11: "no image texture, but then allow a
  solid color for the outside skin and then we could add skin color... you can still body paint over the solid
  color and save"; her face and the rest: "I would keep the details I have"). EVEN (`skinChoices.ts`, baked by
  `scripts/evenSkin.mjs`) is the skin she wears unless another is chosen; what is drawn flat beside her skin (her
  opening's doors) takes that colour. Looks are painted over it (PAINT SKIN), never baked light.
- **A garment's cut is his drawing, and is drawn with her legs apart** (Joshua, 2026-11-12: "I draw how I want it
  to look like and your shape should be close"; "I think we need to design the bottom with the legs apart and when
  they close, should hopefully look right. We are doing it backwards"). A strap is one smooth curve in her groove
  ("the front strap isn't a smooth curve. It should naturally curve in her groove from her pelvis to her upper
  thigh/hips"): no corner where it leaves a panel. He draws on her own DRAWING SHEETS
  (`scripts/probe-body-sheets.mjs`: "so that way I can draw directly on her model so the proportions match exactly").
  A reference picture he shares may be kept in the repo WHILE WHAT IT SHOWS IS BEING BUILT, and is taken out once it
  is (`docs/reference/`; Joshua, 2026-11-14: "I don't mind if reference images are on the Repo while building it
  especially on your branch, but anything I share with visible watermarks, I would pass on them" -- until then they
  never went in). Never one with a visible watermark, and never his marked-up sheets of her bare body.
- **Her bikini's top and bottom are one set, matched by default** (Joshua, 2026-11-12: "match up the bikini top and
  bottom together now and can use the default texture we have now in the builder under athletic fabric... just have
  them matching by default (sync)"). Both wear the pack's ATHLETIC knit in his red, their edging his black
  (`BIKINI_FABRIC`, `sarahLabTool.ts`): the bottom's edging layer, and the top's cords and the cord round each cup
  (`bikiniTrim`). The editor keeps the two in one fabric while TOP + BOTTOM MATCH is on (`fabricLibrary.matchSet`).
- **The Character Builder holds what carries over to any game: stats and numbers, not game logic** (Joshua, 2026-11-13:
  "avoid adding a lot of technical game stuff in CCBS, keep it mainly stats and numbers. When we get to the actual game
  Repo (TRADDOMIUM Micro Battle), then we can take it further. For now, in CCBS, keep to starting and ending stats, the
  average real time drain of stuff like food, digestion, etc"; "CCBS is a Character builder not a real game... it should
  have stuff that can carry over easily"). The NPC brain's part here (P6) is where each need starts, where it ends and
  how fast it moves in real time, by age, sex, pregnancy and newborn, each number with its unit, kind and source. Who
  controls a character, a story director, objects that offer things and scenes are the game's, in the game's own repo.
- **One model on the menu, called what it is, and nothing on screen says "Sarah"** (Joshua, 2026-11-13: "disable all
  other models and call it like it's supposed to "Female Base Model", once we add in the Male model, can just add two
  buttons (Male/Female) model"; "let's remove the word Sarah and keep everything generic"; of where her belly starts:
  "probably should set at 0% by default"). The room opens on the FEMALE BASE MODEL: her approved body at 0%, not
  pregnant, in the room's first outfit, with no character named (`sarahLook.ts` `lookOpenedOn`, `PREGNANCY_OPENING`).
  MODEL is not shown while there is one model to choose (`sarahLabTool.ts` `SARAH_LAB_MODELS_OFF_MENU`, `modelsOnMenu`;
  `MODEL_NAMES` is what a model is called on screen). THE BODIES HERS WAS BUILT FROM ARE GONE (Joshua, 2026-11-19:
  "delete all the other female models we aren't using so in the end should be x1 (skeleton, male, female) model with the
  skeleton being used in both"): v1, v2, v2-arms, the first `sarah.glb`, the non-pregnant Meshy female and Meshy's male
  original are out of the site and the archive (git has them); a save made on one opens on her body. What stays: her
  approved archive `sarah-v2-body.glb` (byte for byte, below), the room's body made from it with its parts (its shape
  files, its light skin, its KTX2 pilot for a phone), her bare skeleton (`sarah-skeleton.glb`, the ONE skeleton, from
  `meshy-female-skeleton.glb`), the story's bake, and THE MALE BASE MODEL's file, `male-base-touched.glb` (his touched
  one, "2", chosen over Meshy's original). Names in the code
  and of files stay as they are (`sarahlab/`, `sarah-v2-body.glb`): it is what the room SHOWS that is generic.
  - A probe (`?probe=`), the story's bake (`?bake=story`) and `?look=sarah` still open on Sarah as he set her
    (`SARAH_LOOK`: 73%, pregnant, her red spandex tee): what was measured in the room was measured on her, and the
    story player's Sarah is baked from her.
  - A script waits for her by the status line's `data-model` (`[data-field="sarahlab-status"]`, `v2-body` once she is
    shown), never by its words: the words are for the screen and change.
  - A save that holds an outfit's old name ("Sarah · red raglan tee + charcoal leggings") still opens in that outfit
    (`outfitNamed`, `OUTFIT_FORMER_NAMES`). An outfit's card picture is of the base model as the room opens her
    (`scripts/bakeOutfitThumbs.mjs`): bake them again when what the room opens on changes.
- **A fault found is SHOWN AND ASKED ABOUT BEFORE IT IS FIXED, and nothing extra is built unasked** (Joshua, 2026-12-03,
  replacing his rule of 2026-11-13 that a fault was fixed at once and told: "Don't do extra stuff without asking first… if
  you think something should be fixed, share the rendered image and ask first… you "Fixing" something that maybe really
  doesn't need to be fixed, and then me telling you to put it back like it was, that's double the work"). Send him the
  rendered picture and the measurement, and change it only once he says so; then on `claude-work`, as a small change of
  its own with its test. Measure before calling something a fault (her bowel looked slow over three days from her resting
  start and was right over two weeks: left as it was). `main` still moves only on his approval.
- **A large batch is his device's, through the bake room; one or two outfits and fine tuning are the lead's** (Joshua,
  2026-12-03, of the lead's room batches -- an hour on the build machine, a minute on his phone: "let's try doing any
  baking or heavy rendering directly on my phone or computer"; then, busy: "if it's a large batch, let me do it, if it is
  one or two outfits and like fine tuning stuff, you do it… once they are bottom related, just do a painted top and then
  skirt for faster rendering on your side"). For a large batch the lead writes the cases (`bakeCases.ts`, "The bake room
  and the work preview"), publishes the work preview, and reads his report; for fine tuning it renders in its own room
  (one outfit, a painted top over the piece being tuned), and sends him the pictures.
- Every number is labelled MEASURED, BIOLOGICAL SHAPE or GAME TUNING.
- No unrelated refactoring. Measure rather than assume: render and look.

## Garments painted on her skin

- A designed garment is an OUTLINE laid on her skin (`scripts/designAthleticBottom.mjs`) and kept as a FIELD in space
  round her (`public/models/paint/*-field.png`), looked up for each pixel at its own place on her skin
  (`fabricMaterial.ts`). Not a value per vertex and not a mask in her UV layout: both drew jagged in the room
  (MEASURED 2026-11-12 -- her shapes slide her skin's points along her skin by up to 15 mm beside an outline).
- Each cell of the field holds how far ACROSS the nearest curve's wall it is (its distance to the curve less its height
  along the wall, her skin's normal there), so a place off her skin reads as the skin under it (since 2026-12-24: our own
  skin as her body's edging, below).
- It is laid, and looked up, on her skin IN THE POSE HE DREW IT IN: her legs apart (`designPose.ts`). At rest her
  crotch and the folds of her thighs are creases a field cannot tell the two sides of, and a line laid there drew
  kinked whenever her legs opened (MEASURED 2026-11-12). Her legs-apart places are MEASURED from the room
  (`scripts/probe-legs-apart.mjs` writes `scripts/data/sarah-v2-legs-apart.bin`; her hips and thighs only -- her arms
  hang beside them and a measurement of them does not repeat): after anything changes how the room draws LEGS APART,
  measure again, then run the design script, then build.
- Her shapes' slide is taken off before the look-up: her points' SLIP (`skinSlip.ts`), worked out over ALL of her
  skin's triangles, the area under her opening's patch among them (`fabricPanel.ts`'s `skinTriangles`), and taken
  through the pose's turn of her skin. It is her own shapes' alone: what her POSE does to her skin before her bones
  (the birth poses' shape fields, `POSE_SHAPE_FIELDS`) a garment rides, as it rides her bones.
- A drawing sheet's marks are carried back to her skin by its corner squares and `sheets.json` (the sheets' script),
  each to its pixel's own place on her legs-apart skin, as the room looks that pixel up.

## A picture of his own on a piece, and exporting characters

- **UPLOAD IMAGE is in the fabric section of the piece selected** (Joshua, 2026-11-19: "why I can't upload my own textures
  to replace the default textures/solid color? It asks where the texture goes, but it should be for that top/bottom,
  etc… and what's selected"; "I tried loading and nothing happens"). The old TEXTURE · custom image panel
  (`garmentTexturePanel.ts`, taken out) chose among the old modelled garments by name: nothing she wears now is one, so
  an upload found nothing, and choosing in it could put an old modelled outfit on her. Now a picture is a FABRIC CHOICE
  of the selected piece (`FabricPick.image`, its family FLAT): painted tops and bottoms and the cloth tee wear it, tiled
  `IMAGE_TILE_CM` (25 cm, GAME TUNING) at STITCH 1; a family, a swatch or a colour picked after puts it back. Skirts are
  one flat colour still and do not wear it ("The skirts": NOT DONE).
- **It is kept on the device** (Joshua: "Kept with you save a character (held locally in the PWA)"): `pictureStore.ts`,
  the browser's own database, by an id made from the picture's bytes (made no larger than 1024 a side first). A save
  holds the id alone.
- **EXPORT… chooses one, several or all characters** (Joshua: "you can select 1, multiple, or all"; "modify the output to
  a zip with JSON + image if a custom image was used"): `characterExport.ts`. The shared outfits a chosen character's
  clothes are based on go with her, or every shared outfit; with FOR GAMES off and no picture of his own it is the .json
  it always was, with one a .zip of `characters.json` and `pictures/<id>.<ext>` (FOR GAMES on, the default since
  2026-11-28: "A character for a game", below). IMPORT takes either.
- MEASURED in the room 2026-11-19 (light skin, a phone 430 x 932 at 2x, touch): a picture put on the cloth tee and on the
  painted leggings by UPLOAD IMAGE; the character saved, the page loaded again and she loaded back in it; exported as a
  .zip (the .json and the picture); imported into a fresh browser and loaded in it. No error on the page.
- After anything changes it: `tests/characterExport.test.ts`, `tests/characterSaves.test.ts`, `tests/sarahLabFabric.test.ts`.

## A character for a game: the export, and what the room says it put on

- **ONE FILE A CHARACTER THAT A GAME READS WITHOUT THE BUILDER'S CODE** (Joshua, 2026-11-28, of his Kimberly in PocketForge in
  the bikini where she was saved in her own outfit: "figure out in the CCBS side, how to export more for game including
  TRADDOMIUM, BE, GDM, and all future games the ability for easy export looks and stats"; of the three parts offered --
  the file, a dressed .glb, a load report -- the file and the report first: "Yes, go ahead and start on it…").
  `gameExport.ts` `gameCharacter`: format `ccbs-character` v1, written up for a game's own code in `docs/GAME_EXPORT.md`.
  A save is a RECIPE only this room reads (an outfit named in its table, clothes "a shared outfit and her changes", a
  body text of the sliders moved); this is her WRITTEN OUT: which builder (version, commit, site), every body control
  with its value, unit, approved value and range, her head, her clothes RESOLVED (the outfit, what is taken off, each
  painted piece top first with its template, its sliders by name, its fabric as a colour's name and hex and her own
  picture's file, its edging; the cloth tee's and the skirt's numbers), her lungs and heart and what they come to at rest
  and at her hardest (age 28), her pregnancy as typed and as it stands by the rule (one baby), and `recipe`: the book of
  her alone, which `importBook` takes as a book.
- **EXPORT… › + FOR GAMES** (on by default): a .zip of `characters.json` (the book, as IMPORT, Galaxy Defender and
  PocketForge read it before), `game/<name>.json` and her card `game/<name>.jpg` for each, `README.txt`, `pictures/`
  (`packGameExport`). Off, the export is as it was.
- **THE LOAD REPORT** (`characterReport.ts`; the room's `beginLoadReport`, `stepLoadReport`). Until now a save the room
  could not dress as saved was dressed in what it could show, and said so -- if at all -- in the Library's status line,
  which a game running the room hidden never reads. Now, as a character's card is pressed, what of her save this builder
  has not got is told at once (her body, her outfit or its being offered on her body, a shared outfit she is based on, a
  piece's template, her hairstyle: `loadProblems`); once the room has her dressed (shown, no outfit or clothes pending,
  nothing in `dressedWaits`) what she wears is set against what was asked (her body, her outfit, each paint layer's
  template by its slot, her hair: `dressedProblems`): 'done'. Not dressed `LOAD_REPORT_WAIT_MS` (90 s, GAME TUNING) on, it
  is sent as 'late', saying what the room still waits for, and 'done' follows once she is. It is on the status line
  (`[data-field="sarahlab-character-status"]`: its words, `data-report` the JSON, `data-report-state` `loading` / `late` /
  `done`), sent from it as the bubbling event `ccbs:character-loaded` (`CHARACTER_LOADED_EVENT`), to the
  room's hook `onCharacterLoaded`, and the probe's `characterReport()`. `report.ok` false is ANY difference.
- **A PIECE CUT BY A TEMPLATE THIS BUILDER HAS NOT GOT IS LEFT OFF, AND THE REST OF HER GOES ON** (a fault found by the
  report, fixed; `fabricPanel.putOnClothes`). Such a piece's sliders threw as the editor drew them ("Cannot read
  properties of undefined (reading 'toFixed')", twice), out of the putting on: what of her save came after it was never
  put on, and her clothes stayed pending -- MEASURED, the report still waiting 92 s on.
- MEASURED in the room 2026-11-28 (the build machine's software renderer, 900 x 900 at 1x, no error on the page after the
  fix): a character saved in the painted V-neck tee and leggings, the room's red raglan put on, and she loaded back --
  'done', ok, in 9.8 s; a female character loaded from the male body -- 'done', ok, 96.6 s (her body file and her first
  compile); one loaded before her body was in (the page loaded again and her card pressed at once, as PocketForge does)
  -- 'done', ok, 82.7 s, pictured in her V-neck and leggings; a file naming an outfit, a template and a hairstyle this
  builder has not got -- 'done' in 0.8 s, her known piece on, and six problems said (each of the three, what she wears in
  their place). EXPORT with FOR GAMES: `characters.zip` of the book, `README.txt`, `game/kim.json` (23 KB: 43 body
  controls, two pieces with their hexes and sliders, her lungs, heart and pregnancy) and `game/kim.jpg`.
- NOT DONE: part 2, a dressed .glb (her painted clothes, face and hair baked on); the head's colours left null (the body's
  own) are not resolved to a hex; a save's paint layers past six are left off (the room has six: the report says so).
- After anything changes them: `tests/gameExport.test.ts`, `tests/characterReport.test.ts`, `tests/characterExport.test.ts`,
  `tests/characterSaves.test.ts`; then the room: a character saved and loaded back (`ok`), loaded across bodies, a file
  naming what this builder has not got, and EXPORT with FOR GAMES unzipped.

## Sprites for PocketForge

- **THE ROOM PHOTOGRAPHS HER INTO ONE SPRITE SHEET FOR HIS PHONE GAME MAKER** (Joshua, 2026-11-28: PocketForge,
  `CAPFlyingFun/PocketForge`, turns 3D models into 2D sprites; a plain GLB of her loses what the room draws -- her painted
  clothes, her skin's colour, her face -- and of photographing her in the room instead: "do option 1"). Library tab, SPRITES
  FOR POCKETFORGE (`spriteExportPanel.ts`): NAME, DIRECTIONS 1 / 4 / 8, CAMERA SIDE / ¾ / HIGH / TOP (0, 30, 55, 90
  degrees), SIZE 64 to 256 px a frame, SPEED (fps), and what: THIS POSE, WALK (its frames over one stride of hers), any of
  the library's poses (a frame each), his clips (8 frames). EXPORT SPRITES hands over `<name>-sprites.pfsprite.zip`:
  `sprite.json` (PocketForge's `SpriteSheet`: rows animation x direction, a column a frame, direction 0 facing screen-RIGHT,
  counter-clockwise) and `sheet.png`. PocketForge: File › Import sprite sheet. Pure part and format: `spriteExport.ts`.
- HOW (`SarahLabScene.ts` `exportSprites`): the clock held and stepped by hand (`clock.step`, a frame waited each step);
  an ORTHOGRAPHIC camera on a square of her height as built and a tenth more, its foot 4% under the floor, following her
  hips across the floor; the lights turned with the camera (each direction lit as her front is); the floor, its ring, the
  walking strip and the birth mat hidden; each frame shot over black and over white and her see-through edge worked out
  from the two (`matte`: exact for any blend at her outline). What she was doing is put back after. Not during a birth.
- MEASURED in the room 2026-11-28 (build machine, software renderer, 900 x 900 at 1x, the room as it opens): 8
  directions, 128 px, THIS POSE, WALK at 8 frames, HANDS ON HIPS and the LUNGE -- a 1024 x 4096 sheet, 0.8 MB, in 383 s
  (a phone's own GPU NOT MEASURED); direction 0 facing right, 90 her back, 180 left, 270 her front, her outline clean.
  Imported into PocketForge and walked by its joystick: the walk's frames and her direction by her angle.
- `tests/spriteExport.test.ts`.

## The game skins: 8k for crowds, 20k for a main character

- **A NEW, LIGHTER SKIN LAID OVER HER FULL ONE AND LINKED TO IT** (Joshua, 2026-11-28: "add new (procedural) skin over the
  existing skin and if it looks good and I approve, you can link it to the skeleton/old skin points and then remove/hide the
  other larger GLB model all together"; of its sizes, "Let's keep for both versions (it can have less vertices in the lower
  version)"). `scripts/gameSkin/make.mts` writes `public/models/game/sarah-game-8k.glb` and `-20k.glb`, each with its
  `-link.bin` and `-height.png`: `npx tsx scripts/gameSkin/make.mts [--points 8000,20000] [--rounds 10] [--site <dir>]`
  (some 2 minutes; the same files every run). APPROVAL 1 GIVEN (Joshua, 2026-11-29, of his pictures of it beside her full
  skin: "Good to push"; v0.9.80). In the room it is GAME BODY in SETTINGS (below).
  - LAID AND BAKED ON HER AS THE ROOM OPENS HER, AT HER 0% BELLY (since 2026-11-29: her `belly` key and her 0% smoothings,
    zeroRefine.ts -- the shape, her body, refined, upper belly, cleavage and groin at 0%), not on her file's 100% bump; her
    navel's piece laid on that shape. Its FILE is her 100% shape as before (`formed`): only where it lies on her and what
    it reads off her are her 0%. Laid over her file's bump it spanned the crease between the bump and her breasts.
  - LAID ON HER SKIN AS THE ROOM DRAWS IT, not as her file has it (`herDrawnSkin`): her fingers cut apart, given a finger's
    shape and their closing laid round them as the room does (actor/fingerSplit.ts, ownFingers.ts `formFingers`,
    betterTris.ts, fingerFillShape.ts: the same 581 cuts, 18 holes, as the room's `fingerSplit` probe); her navel's zone
    laid flat under it BY HER OWN NAVEL PIECE at its flat (navelPiece.ts, in/out 0.5: the room lays her navel afresh at
    every size, and her file's at rest is a hole -- laid over it, its picture read the hole's walls as a dark slit; laid
    over a zone flattened another way, its points were carried into folds).
  - REMESHED (`src/sarahlab/gameSkin/remesh.ts`: split, collapse, flip toward six a point, smoothed, every point laid back
    on her skin -- on skin FACING ITS WAY, so a point never crosses a gap onto the skin behind it), sized by her curvature
    and by where her detail is kept (`weld.ts` `GAME_SKIN_REGIONS`: face 0.3, head 0.6, hands 0.45, feet 0.75, navel 0.2
    and its middle 0.1, nipples 0.4, opening 0.3 of the rest; her hands' curvature held to half their share; GAME TUNING),
    graded, scaled to the points asked. MEASURED 2026-11-29 (laid at her 0%, sized at her bigger bellies too -- below): 8k
    7,921 points, her skin off it p50 0.56 mm, p95 2.98, at most 8.1, the least angle 14.2 degrees, ten edges a point at the
    most; 20k 19,748 points, p50 0.23 mm, p95 1.02, at most 6.0, the least angle 14.7 (sized at her 0% alone: 7,903 and
    19,660 points, at most 10.0 and 7.0; laid at her 100%: the least angles 12.6 and 12.8).
  - ITS PICTURE'S LAYOUT by xatlas, its pictures BAKED from hers (`bake.ts`: her EVEN colour, her roughness, her own
    height, her normal map with her shape's detail written in its own tangent frame -- 1024 px for 8k, 2048 for 20k), but
    where her belly's and her navel's shapes move her more than 3 mm her SHAPE's detail is given up and only her normal
    map's kept (`FullSkin.keep`): her file's 100% navel and the crease under its bump were drawn on it at her 0% belly; and
    on her body where the game skin stands more than 1.5 mm OUT of her skin, spanning a fold of hers (`FullSkin.span`,
    `BAKE`), her shape's and her normal map's detail are both given up, and what it reads off her there is the nearest of
    her FACING ITS WAY (`spanFacing`: the nearest of her under a span across the corner under her breast is the breast's
    underside, which faces down -- MEASURED, her colour there 176 to 183 of 255 against 195 round it). And UNDER HER
    BREASTS, WHERE A TRIANGLE OF IT BRIDGES A HOLLOW OF HERS deeper than a twentieth of its longest edge (`foldFrom`, all by a
    tenth), her normal map is left off it and the triangles round it: the game skin's own facing is drawn (the 8k's 326
    points of 10,367, the 20k's 401 of 24,276; `FOLD_UNDER_BREASTS`, `FullSkin.foldMask`). The line along each breast's
    underside at her 0% belly was her normal map's alone: MEASURED 2026-11-29, the 20k with its pictures one at a time --
    colour alone and no pictures at all smooth, its normal map alone the line. Everywhere, the rule left her normal map off
    her groin's creases as well (the hollows bridged there as deep as under her breasts: MEASURED, `FOLD_REPORT=1`), and in
    RECLINE, where they open, they showed as flat patches edged by its triangles.
    THE CLOSING ROUND A FINGER'S SIDE has its own look (`FullSkin.fill`, `fillSkin`): where the game skin lies nearer the
    closing than her own skin, its pixel is the closing's as the room colours it (fingerFills.ts: her finger's colour, her
    own at her skin's edge; its roughness; its facing), not her picture read off the next finger -- the 8k's lighter patch
    and specks down a finger's side.
  - ITS FILE: her file with her body's numbers carried over (her bones' weights, her cover, her 43 shapes and `shape:nipples`
    -- nippleShape.ts), quantised and meshopt-packed: 1.8 MB and 4.3 MB.
  - ITS LINK (`link.ts` `encodeLink`, 'GSL3'): each point drawn, its place; each place, three points of her FILE, its
    weights, a carry (her mesh's units; nothing but on the skin the room lays round a finger's closed side) and a TURN (below).
    Written in the file's own order (the packing reorders its points: `_DRAWN` carried through it).
  - ITS FACING IS HERS, AS SHE TURNS (since 2026-11-29, Joshua: "fix the belly/bump"; link.ts `turnedFacing`). Worked out on
    its own triangles, its facing could not turn where hers turns between two of its points: at her 100% belly a crease forms
    where her bump meets her breasts, which her 0% shape (the one it is laid on) has not got, and its triangles spanning it
    faced forward where her skin faces down -- a soft lighter line along each breast's underside on both (pictured; its places
    lie on her there within a millimetre at the 20k's 99th percentile, MEASURED: the line was its facing, not where it lay).
    So a place's facing is HER facing carried to it by its three points, and its TURN, its own facing less hers where it was
    laid and baked (her 0%): there it is its own facing to the bit (its pictures are baked to that facing), and wherever she
    is shaped another way -- her belly, her pose's smoothings, her build -- it turns as she turns. MEASURED, the turns: under
    her breasts and over her bump p50 1.4 degrees, p95 12.9 on the 20k (2.6 and 14.3 on the 8k); the large ones at a finger's
    closed side and her ears (179 at the most), where nothing of hers turns -- and WHERE THE TURN IS GREAT ITS OWN FACING IS
    KEPT (`TURN_OWN`: from 35 degrees, all of it by 60; 127 places of the 8k, 167 of the 20k). HER FACING IS READ WITHOUT
    HER FOLDS' REPAIR (bodyCrease.ts `laidNormals`: the repair turns a few of her triangles, and carried to its coarser
    triangles it drew specks along the underside of each breast at her 0% belly -- pictured, with the repair on and off).
    Its FILE's facing is the same (hers at her file's 100% turned by it; its shapes' turns of facing hers carried); a link
    before 'GSL3' is followed over its own triangles. The probe's `gameSkinTurns(on)` switches it.
    IN THE ROOM, ONLY OVER THE SKIN HER BELLY'S SHAPES MOVE AND AS HER BUMP GROWS (SarahLabScene.ts `GAME_TURN`: where they
    move a place 1 to 3 mm and more, from her 25% to her 75%; GAME TUNING). At her 0% belly the room's facing of her is not
    the facing it was laid on to the bit (her 519 folds there repaired, and summed another way), and hers turned drew the
    underside of each breast faintly mottled where its own (v0.9.80's, approved) is smooth -- pictured; the crease it is for
    forms as her bump grows. Elsewhere, and at her small bellies, its own facing as before, her pose's smoothings added.
  - AND IT IS SIZED BY HER CURVATURE AT HER 100%, 150% AND 200% AS WELL (`BELLY_SIZED`): where her belly's shapes move her 2 mm
    and more (her navel left out: the room lays it afresh), the tightest of her four shapes' curvature sizes it -- finer along
    the crease her bump makes (3,228 places tighter by 40% and more; its base edge 29.4 mm to 29.6 for the 8k).
- **SEEN IN THE ROOM IN HER PLACE** (the probe's `gameSkin('8k' | '20k' | null)`; `SarahLabScene.ts` `wearGameSkin`,
  `stepGameSkin`): on her skeleton, FOLLOWING her points as the room has shaped them (`GameFollow`: her shape fields, her
  build, her pose's fields, her formed fingers, her navel's push, which her shader adds -- navelSoft.ts), HER MORPHS LAID ON
  ITS PLACES ON THE CPU (`linkGameMorphs`: the room writes her navel and her crease into her rest points LESS what her morphs
  add, and a facing worked out on the rest points alone was the facing of no surface -- MEASURED: at her 0% belly its navel
  was a crumpled slit, none of its triangles folded), its facing HERS TURNED BY ITS OWN (her facing as the room has shaped
  it and her morphs' turns of it, carried: `turnedFacing`, above), her springs and breath, her face
  and her skin's relief; her own skin left out of the picture. A game's way of drawing it is its file alone. Its files are
  not fetched ahead (`keepList.ts`). The probe's `gameSkinNavel()` measures it round her navel against her own skin there,
  `gameSkinMaps(colour, relief)` switches its pictures, `gameSkin()` says which is worn and its region (below).
  ON THE LIGHT SKIN ITS PLACES ARE LAID AGAIN ON HER DRAWN TRIANGLES AS IT IS PUT ON, AND IN HER POSES ITS FACING IS HERS TURNED
  OVER ALL OF IT (v0.9.99: our own skin's section, "IN HER POSES IT NO LONGER CRUMPLES"; `gameSkin/relink.ts`): its places leaned
  on points of hers her light list draws in no triangle, which her pose's corrections never move.
- **GAME BODY, IN SETTINGS** (Phase B; `settingsPanel.ts` `GAME_BODIES`, the room's `gameBody` hooks): FULL · 20K · 8K, at
  once and not kept (a look at her as a game draws her; the room opens on FULL); the line under it says what is drawn
  (its points, triangles and picture); the female base model's alone. The status line says it (`data-game-body`).
- **ROUND HER OPENING, HER OWN SKIN AND HER OPENING** (`gameSkin/openingHole.ts`; the room's `gameHoleU`): the game skins
  are closed over her opening, and her opening is the room's rebuilt area (vulvaMesh.ts). So while one is worn the room
  draws, inside ONE REGION round her opening's area -- a box in the frame that area is laid out in (across her, round the
  middle her cleft runs round, out from it), the area's extent and 1.5 cm more (`OPENING_HOLE.margin`) -- her opening's
  meshes and her own skin (her skin's program on her: `ensureSkinFabric`), and the game skin outside it, each pixel told
  by its place on her REST skin (hers `vFabricPos`; the game skin's `gameRest`, carried from hers through the link). Her own
  skin is drawn 1 cm further, under the game skin (`overlap`), and seen there (the game skin held a little behind it, a
  polygon offset): told by one line, the two left a crack along it, dark dashes across her lower belly and her seat
  (MEASURED 2026-11-29, standing); overlapping with the depth test alone, the band was a mottle of both (a birth at 2x). So a birth, SQUAT, RECLINE and LEGS APART play on
  her own opening as on her full skin. In a GAME the opening's area is not in the file (it is the room's): NOT DONE.
- **HER BONES' WEIGHTS AND HER POSE'S FACING, AS THE ROOM HAS THEM NOW** (a fault found 2026-11-29, fixed: `followGameWeights`,
  `followGameFacing`). In SQUAT, RECLINE and seated the room hands her skin to other bones (birthWeights.ts) and lays her
  pose's fields for those weights; the game skins kept her file's weights and in RECLINE stood in another pose from hers --
  her thighs closer, the game skin's belly a band over her own, and with the region on, torn where the two crossed
  (MEASURED, the 20k at her 73%). Each place now takes the bones of its three points of hers, weighed by its link, the four
  heaviest, whenever hers change. And her pose's smoothings of her facing alone (her groin's and her knees',
  `GAME_FACING_FIELDS`), which turn her facing more than they move her: worked out on its own triangles its facing did not
  turn with them, and the game skins shone on the insides of her thighs in RECLINE where her own skin does not. Its facing
  is hers turned over her belly as it grows (above), and has them there; elsewhere they are added (`followGameFacing`).
- MEASURED in the room 2026-11-28 (full skin, 1x): her full skin, the 20k and the 8k, each from her front, side and back,
  close on her face, a hand and her navel, at 100 and 200%, squatting and reclining; her nipples at 0, 100 and 200%; her
  navel at NAVEL -100, 0 and +100 at 0% and at 200% -- an innie, her dimple, an outie and her outie at 200% on all three
  (round her navel, none of the game skin's triangles folded; its places within 4.3 mm of a point of hers).
- MEASURED in the room 2026-11-29 (full skin; 1x, and 2x for the pictures): GAME BODY pressed to 20K and to 8K (its line:
  "The 20K game skin: 19,660 points, 39,320 triangles, its picture 2048 px…"); under her breast at 0% and 100% on both and
  on her full skin; her lower belly, her opening and her seat standing on both; a hand on both; RECLINE at her 73% and a
  birth there (78 s, crowning) on both and on her full skin; SQUAT on the 8k. No error on the page.
  And the same evening (v0.9.81, its facing hers turned over her belly; Joshua: "fix the belly/bump, then push"): her 100%
  belly where her bump meets her breasts from her front three-quarter and her side on her full skin and both game skins (2x),
  her 200% on both, her 0% close under her breast on the 20k with her facing turned and its own, with her folds' repair on
  and off, RECLINE at her 73%, an 8k hand with its facing turned and its own (the same: its own is kept there).
- NOT RIGHT YET, AND NAMED: under her breasts the game skins' shadow is a little crisper at its edge than her own skin's
  (their triangles, not their pictures); along that crease at her 100% and 200% the 8k's outline is a little uneven (its
  triangles); the 8k's fingers are coarse; the region round her opening shows as a change of tone
  where her own skin and the game skin meet -- faintly at the top of her cleft standing, in patches on her inner thighs in
  RECLINE, more on the 8k (its picture half her picture's sharpness); painted clothes are not drawn on a game skin
  (Phase C).
- **HIS GAME SKINS** (Joshua, 2026-11-29: "start the clothes and male skin as well"; v0.9.82, its files in `public/models/game/`):
  `npx tsx scripts/gameSkin/make.mts --body male` writes `male-game-8k` and `-20k` beside hers. Laid on his skin as the room
  draws him -- his fingers cut apart, formed and closed as hers are (MEASURED in the room: 431 cuts, 20 holes, 5,137 closing
  triangles) -- at his file's own shape; none of her zero shape, her navel's piece, her breasts' fold rule or her bigger
  bellies' sizing. His file read as hers is (`loadHim`, `readMale`: his weights 32-bit numbers, given over 255), his joints
  one on from hers (`hisBone`), his navel his hollow's floor (maleBelly.ts), his roughness his file's own picture. His BELLY
  is the room's field: in his file `shape:belly`, his 100%, weighed by his belly's % / 100. GAME BODY is offered on him
  (`offered`), his face's layer his own (`MALE_FACE`). MEASURED 2026-11-29: 8k 7,853 points (his skin off it p50 0.63 mm,
  at most 10.8), 1.53 MB; 20k 19,466 places, 3.72 MB. Her files are the same to the byte with the generator's change
  (compared). A FAULT FOUND ON THE WAY, fixed: his file's points' numbers are INTERLEAVED (his bone indices, weights and
  places one buffer of 52 bytes a point), and the room read them as packed -- his game skin drawn as a heap of slivers and
  three throwing as it bounded it; read now through `packedOf`.
- **WHAT SHE WEARS, ON A GAME SKIN** (Phase C, `gameSkin/dress.ts`; v0.9.82, his too): the room draws HER skin (or his), her own
  program and all (her painted clothes, her face's layer, her freckles, her skin picture), laid out in the game skin's
  picture (storyBake.ts `bakeUV` by `uvName`, `skinned`: as she stands, her bones carrying it), each of her points where the
  generator found it on the game skin (`<name>-her-uv.bin`: u, v and the picture's piece, three Uint16 a point); her
  triangles across two pieces are left out and the band grown over (`GAME_DRESS.dilate`, 6 rings a 1024 px picture). Her
  colour, and what her paint covers with its roughness (the `cover` channel: `fabricMatte`), are laid over its own picture
  (`patchGameDress`: under paint its normal map flat). Drawn again when her look changes (`fabricLookKey` and her paint,
  her face, her skin's picture, her shape; not what her bones carry each frame), at most every 700 ms. MEASURED 2026-11-29
  (the build machine's software renderer): her painted leggings on the 20k from her front and back, as on her full skin;
  a drawing 32 s on the 20k, 18 s on the 8k there (a phone's GPU NOT MEASURED); its dilation is that many rings a 1024 px
  of the picture (a 2048 px picture 12: at 6 the 20k's seams showed specks of her bare picture). His boxer briefs on his
  8k and 20k from his front, side and back. (Its notches along a hem where it crosses a piece's edge, and specks of bare
  skin: below, "HER TRIANGLES ACROSS ITS PICTURE'S SEAMS".) The probe's `gameSkinDress(on)`.
- **HER TRIANGLES ACROSS ITS PICTURE'S SEAMS, AND ITS PIECES OF ONE OR TWO TRIANGLES** (Joshua, 2026-11-29: "Yes, fix the
  seams"; `gameSkin/seams.ts`). Drawn onto the 20k in a painted tee, her back showed bare skin in flecks and diamonds, in
  the room and in the dressed file alike. THREE CAUSES, MEASURED (her triangles laid out on the CPU as the room draws
  them): (1) her triangles whose corners lie in two pieces were left out -- 20,955 of her 208,592 on the 8k, 25,455 on
  the 20k; (2) what they left empty was grown over by the image alone (storyBake.ts `dilate`), and by a piece's edge took
  the colour of the piece PACKED NEXT TO IT in the picture -- her bare arm's; (3) 72 of the 20k's 268 pieces were still
  over 30% empty, most of them ONE OR TWO of its triangles on her back (xatlas cuts a piece off where the surface turns):
  no triangle of hers lies wholly in such a piece, so neither her own drawing nor (1)'s copies reach it -- the diamonds.
  NOW: (1) each such triangle is drawn ONCE IN EACH PIECE IT TOUCHES, its other corners carried into that piece's layout
  by the layout's slope over her skin there (`layoutSlopes`, `seamPasses`: 5 or 6 drawings, a point at one place a
  drawing; a copy's pixel kept only where nothing is drawn and the pixel is its piece's or none's, `mergeSeams`); (3) in a
  piece under 60% drawn, each of its triangles under 70% drawn is drawn once more from her triangles over it, each corner
  laid out by the triangle of that piece it lies most inside of, and kept inside those triangles' own pixels
  (`patchPasses`, `mergePatch`, `PATCH`: GAME TUNING; a drawing a PIECE, never two pieces' copies overlapping in the
  picture -- a drawing a triangle took 50 drawings on the 20k); (2) what is left is grown over PIECE BY PIECE
  (`fillByPiece`), a margin pixel from any piece out to the rings it had. MEASURED in the room 2026-11-29 (software
  renderer, her 73%, the painted V-neck tee and leggings): her back on the 20k and the 8k clean, as on her full skin, and
  her front; 6 + 5 drawings on the 20k (2,828 of its triangles patched), 5 + 6 on the 8k (1,167); what she wears drawn in
  125 s on the 20k and 100 s on the 8k there (92 and 59 with the copies alone, 33 and 18 before; a phone NOT MEASURED);
  laid out once as it is worn, 1.5 s and 0.9 s. The probe's `gameSkinSeams(on)`.
- **THE DRESSED GAME FILES** (IN THE SITE SINCE v0.9.85, with the seams and the morphs' names: Joshua, 2026-11-29, "you can push
  what you have so far"; first asked: "when will the 8/20k characters be ready at the soonest? I have a few
  games waiting on them"): Settings › GAME BODY › EXPORT DRESSED (`SarahLabScene.ts` `dressedGameFiles`;
  `gameSkin/dressedFile.ts`, its pure part written by an agent and checked here; `docs/GAME_EXPORT.md`). A .zip: the game
  skin worn with what she wears written into its own three pictures as the room lays it over them (her colour mixed in
  linear light, her paint's roughness, her normal map flat under paint), her shapes as she is set as its default morph
  weights by name (what the file has not got is said in its README), her hairstyle's file in her hair's colour
  (`recolourHair`) at her length, and `asset.extras.ccbs`. Pictures WebP, or JPEG where a browser writes no WebP; the
  normal map PNG. MEASURED in the room 2026-11-29 (software renderer): the 20k in the painted V-neck tee, the file drawn
  with nothing but its own pictures beside the room's drawing from her front and back -- the same; 4.3 MB and her
  ponytail 0.85 MB; 185 s there (a phone NOT MEASURED). NOT IN IT: her pose and her shoes (her cloth tee and skirt since
  2026-11-30, her build, her face's shapes and her opening since 2026-12-01: below).
- **ITS MORPHS ARE NAMED** (a fault found on the way, 2026-11-29): every game file's 44 `targetNames` were '' -- a new
  target has no name and gltf-transform writes the file's names from its targets'. `make.mts` names each shape; the four
  files made again, their BIN chunks and every other byte of their JSON, links, heights and her-uv files the same
  (compared). `tests/gameSkinNames.test.ts`.
- **THE CLOTH TEE AND THE SKIRT, IN THE DRESSED FILES** (Joshua, 2026-11-29, of the plan put to him -- each its own .glb on
  her skeleton as her hair's is, its shape as it hangs when EXPORT is pressed, carried by her bones, its fabric baked: "Good
  to keep working"). In the room they were drawn on a game skin already (pictured 2026-11-29: the crew tee on her full skin,
  the 20k and the 8k from her back and side; the A-line on the 20k -- the same). `gameSkin/clothFile.ts` (pure) and the
  room's `teeGameFile`, `skirtGameFile`: `<stem>-tee.glb`, `<stem>-skirt.glb` in the zip.
  - ITS POINTS taken back to her bind pose (`unskin`: S⁻¹ × where it is drawn now, S = Σ w × each bone's world times its
    inverse bind; its facing by Sᵀ), each carried by the bones of the spot of her skin it is bound to (`weightsFromBinding`
    on `GarmentCloth.boundNow`, `ClothSkirt.shownBinding`: her triangle's three points' bones, weighed where on it). A
    skirt's eased toward her hips' down its length (`easeToTop`, `SKIRT_GAME.hemToTop` 0.5, GAME TUNING: its own alone, a
    long one follows each thigh and in a game is pulled apart between her legs).
  - ITS PICTURE: the tee's pattern pieces laid side by side at one scale (`packPieces`), a skirt round her and down it, its
    join at her back (`gridLayout`); its fabric drawn in by its own program (`bakeUV`), the pixels its cut leaves out
    see-through (`cutMask`; alpha MASK 0.5); its roughness its fabric's mean. Its nodes and joints her game skin's file's,
    its inverse binds her skeleton's own (`writeClothGlb`, plain glTF, nothing compressed).
    - ITS SEE-THROUGH GROWN PAST ITS TRIANGLES, ITS COLOUR OVER ALL OF THE PICTURE (`maskAlpha`, `dilate` over the whole
      picture; a fault found 2026-12-02, fixed). The tee's mesh keeps whole the triangles its cut crosses (the room's shader
      leaves out what is past the cut), so in its picture the hem is a row of scallops of see-through triangles with gaps
      between them in no triangle; those gaps were opaque, and a texel's filtering drew them as specks along the 9K's tee's
      hem, about 2 cm apart (pictured, the file beside the room), and the 20K's picture had them too. Now each pixel in no
      triangle takes the kind (kept or cut away) most of its neighbours have, ring by ring out from the triangles, and the
      colour is grown over all the picture (black past a piece's edge darkens its mipmaps: seams on a far-off model).
      MEASURED on the 9K's own picture: opaque pixels in no triangle beside a cut one, 1,032 before, none after.
    - A SKIRT'S PIXELS UNDER THE TEE'S HEM ARE SEE-THROUGH (the skirt's pixels the bake leaves undrawn, the room's
      `vSkirtHidden`; a fault found 2026-12-02, fixed): the file drew them in its picture's blank, a black and white band
      over the tee's hem at her hips. The two files are made to be worn together (`docs/GAME_EXPORT.md`). MEASURED: the A-line
      under the cloth tee, 235,959 of its 1024 x 1024 picture's pixels; PICTURED from her three-quarter at 0 and 100%, the
      file as the room draws her.
  - ALL THE TEE'S DRAWN TRIANGLES (`GarmentCloth.drawnTriangles`): those under its navel are drawn in the room by a fine
    mesh of their own (`navelPatch.ts`), and the first file had a hole there (a fault found in its picture, fixed).
  - MEASURED in the room 2026-11-30 (software renderer, her 0%, standing, the clock held; the probe's `gameClothCheck`): each
    file read back by GLTFLoader, its joints put as her bones stand, every point skinned on the CPU -- the tee 0.00 mm from
    where the room draws it at every point (4,890 points), the A-line 0.00 (1,971), at 0% and 150%. PICTURED, the files drawn
    beside her by GLTFLoader alone (`gameFilesShow`): the same but for her shoes (not in the files: the README says so).
- **`shape:asExported`, ON THE DRESSED FILE** (a fault found 2026-11-30 reading the dressed 20k back against the room, her 0%:
  p50 0.06 mm, but her lower belly up to 26.7 mm flatter -- the room lays her 0% smoothings, `shape:zeroRefine`,
  `shape:upper:belly`, `shape:chest:0`, `shape:groin:0`, and BODY DETAIL's `shape:bodySmooth`, which the file has no shape
  for). One more morph target, on at 1 (`asExportedOf`, `dressedFile.ts` `addMorphTarget`): each point where the room draws
  it at rest, taken into the file's frame (her inverse binds against the file's, `GameFileShape.toFile`), less the file's
  own point with its own shapes at their weights; its facing the same. The four files on the site are as they were.
  MEASURED after: p50 0.00 mm, p95 0.01, at most 1.98 at her 0%; p95 0.03, at most 1.98 at her 150%.
- **A FABRIC'S WEAVE IN A GAME PICTURE IS ITS MEAN COLOUR** (a fault found 2026-11-30: wavy stripes about a centimetre apart
  down her leggings on the 20k and 8k, pictured beside her full skin's fine knit; `storyBake.ts` `averagedWeave`,
  `BAKE_WEAVE`). The knit's loops are finer than the game picture's pixel and the knit picture's own small mipmaps carry them
  as broad bands: read 2 x 2 over the pixel, the same stripes (pictured); read at its smallest (8 levels coarser), smooth, in
  her full skin's tone (pictured). The dress bakes and the cloth files' (`weave`), not her full skin.
- THE 8K'S HANDS FINER, ON THE SITE SINCE 2026-11-30 (Joshua, 2026-11-29: "keep the hands at 8K around 1500 and not take
  anything from the 'body'"; of the comparison, 2026-11-30: "yes, around 1400-1500 hand points for the 8K model which might
  as well round to 9K"; `make.mts` `HANDS_FINER`, `sizing.ts` `sizedAt`): her hands at 0.3 of the rest, the rest of her
  sized at the 8k's own length. MEASURED: hers 1,499 hand points (788 before), 8,686 points in all (7,955), body 4,569
  (4,524), head 1,753 (1,776); his 1,551, 8,620 in all. Its files are still called 8K (a game reads them by that name).
  Her 20k made again with the change: the same to the byte; the four 8K files of each body made again, the same to the
  byte as the candidate pictured in the room beside today's (her hand and his, from his three-quarter).
- **HER FACE, HER BUILD AND HER OPENING, IN THE DRESSED FILES** (Joshua, 2026-12-01, of the 9K and 20K: "finish the remaining
  work on the 9K and 20K models… would it be possible or efficient to use multiple agents"; of the order put to him -- her
  build, her face's shapes, her opening, the cloth following her shapes, the 9K's crease: "The order sounds good and good to
  start:)"; three agents wrote the pure parts, `faceTargets.ts`, `openingFile.ts` and `clothFile.ts`'s shapes, checked here):
  - HER FACE'S 22 SLIDERS ARE SHAPES OF EVERY GAME FILE (`gameSkin/faceTargets.ts`, `make.mts`): `face:<slider>`, each its
    move at +1 through her face's frame (his through his), weight 0 on the site; the dressed file sets them to her face. Her
    hair takes none. The four files made again; her 20K the same to the byte as the agent's run. `tests/gameSkinFaceTargets.test.ts`.
  - THE 9K FINER ALONG HER BUMP'S CREASE (`make.mts` `BELLY_FINER` 0.6, as `HANDS_FINER`: the rest of her sized at the 9K's
    own length): 9,027 points (8,686), its base edge 29.6 mm as it was.
  - HER BUILD ON THE JOINTS (`bodyBuild.ts` `buildBoneTransforms`, `dressedFile.ts` `setJointTransforms`): each joint's
    translation and size as her build sets them, in every file of the zip. MEASURED (HEIGHT +10 cm and four more): the 20K
    read back with its own joints and her bones' turns alone, p50 0.00 mm, p95 0.06, one point at a hand 6.9.
  - HER OPENING (`openingFile.ts`, the room's `openingGameFile`): `<stem>-opening.glb`, hers alone -- her skin round her
    opening and her opening's area as drawn, in her bind pose, laid out in one piece and drawn there, carrying her shapes,
    sunk under the game skin where it is drawn over it (`sinkBand`); the game skin's triangles inside the region left out of
    its file (`replaceIndices`). ONE FILE, NO CLOSED TWIN (Joshua, 2026-12-01, offered a closed 9K and 20K beside it: "Might
    as well just leave it with it instead of two models… I am not worried about 15-25K triangles"; "no closed models… only
    open for the female… like now"). MEASURED on the 20K (her 0%, the painted leggings): the opening file 11,863 points
    (5,672 of her skin, 6,191 of the area) and 20,371 triangles, the game skin's 5,031 left out, 59 s; read back as a game
    holds them, at their own joints and weights, the game skin's cut edge 0.5 to 1.5 mm OUT of the patch all the way round
    (p50 0.65) and the patch's outer edge under the game skin everywhere (0.11 mm at the least). Its picture 512 px.
  - A FAULT FOUND ON THE WAY, fixed: her morphs and her weights were read raw (16- and 8-bit numbers for -1..1 and 0..1):
    each shape 32,767 times its size (`herShapesOf`, `fourAt`: read denormalised).
  - THE TEE AND THE SKIRT FOLLOW HER BELLY AND BUST IN A GAME (`clothFile.ts` `clothShapes`, the room's `garmentSpots`,
    `clearAtHerSizes`): each carries her shapes by name, each point moved as a spot of her skin moves.
    - WHICH SPOT (`CLOTH_BEHIND`, GAME TUNING): a point within 8 mm of the spot it is bound to, that spot; one further than
      2 cm off it, the skin BEHIND it -- where a line from it straight in, against its facing, first meets her from her
      front, within 15 cm (`skinBehind`); between, the two mixed (`spotsMixed`, six of her points a point). ONE SPOT A
      PARTICLE, its copies' facings summed EACH TURNED AWAY FROM ITS BOUND SPOT first; each shape then evened over the
      garment's triangles, 6 rounds of 0.5, its seams' copies as one (`evenTargets`). Bound alone, a tee hanging from her
      bust followed the underside of her breasts, which her belly does not move. FAULTS ON THE WAY, MEASURED and fixed: a
      spot a drawn point split the shapes along its seams (a hairline of her skin down its sides and over its shoulders at
      her 100%); its two sides' facings summed as drawn cancelled, and the way taken was up into her breast. ITS BONES STAY
      THE BOUND SPOT'S: from the skin behind, in her T-pose and mid-stride it drew long spikes from under her arms to her
      hips; bound, a web under each arm as a loose tee has.
    - KEPT OUT OF THE GAME SKIN AT HER OTHER BELLY SIZES (`clothClear`, `CLOTH_CLEAR`, GAME TUNING): at each of her belly's
      key sizes as the room sets her there (her key, her upper belly, refine, bust and resting tilt: `lookWeights`;
      `bellyStates`), each point set against the game skin the files are made with (its file's shapes, in the room's
      frame), as both are put there; one nearer it than 3 mm (or than it hung, if nearer) moved out along its facing, the
      move spread over the garment (8 rounds of 0.5, never less where asked) and looked at again, 4 passes; given to that
      size's own shape (her 100% to the keys on now). Followed alone, at her 100% the tee lay on her bump within 2 mm under
      her bust and the game skin showed through it in a patch (pictured, the files drawn beside her); at her 200%, 76 of its
      points more than 2 mm inside the game skin, 8.5 mm at the deepest (MEASURED on the files as a game holds them).
      MEASURED 2026-12-02 (her 20K at her 0%, her build, the crew tee): her 100% 730 points moved, 6.5 mm at the most;
      belly200 592, 5.9 mm; 1.1 s. Read back, the tee 0.00 mm from the room at her 0%, and at 50, 73, 100, 125, 150, 175 and
      200% none of it nearer the game skin than at her 0% (where 6 points at the back of each armpit lie up to 2 cm inside
      it, between her arm and her side as the room draws them). PICTURED at 100, 175 and 200%: none of her through it.
      AND ON HER 9K (2026-12-02, her build, a face and the crew tee; the cloth tee over the A-line): the game skin read back
      p50 0.00 mm, p95 0.05, one point at a hand 6.8; the tee and the skirt 0.00 at every point; the tee's clearing 5.8 mm at
      the most (her 25%), the skirt's 12.4 (her 200%); the opening file 20,371 triangles, the 9K's 2,480 left out.
  - HIS BELLY, IN HIS FILES (a fault found 2026-12-02, fixed: `GAME_FIELD_NAME`). His belly is a field the room lays
    (`shape:maleBelly`, maleBelly.ts) and a shape of his game skin's file named `shape:belly`, the same move at the same
    weight (his belly's % / 100). The dressed file left `shape:belly` at 0, his belly in `shape:asExported`, and his tee
    carried no belly: read as a game holds them (his 20K at his 0%, his build, a face, a short beard, his cloth tee), set to
    his 100% 818 of the tee's points stood more than 2 mm inside the game skin, 57.5 mm at the deepest; at his 200% 956,
    108.7 mm. Now the room's field is carried by the cloth files and set on the game skin under the file's name. MEASURED
    after (his 9K exported at his 100%): the game skin read back p50 0.00 mm, p95 0.06, at most 4.4; the tee 0.00; the tee
    inside the game skin by more than 2 mm at his 0, 100 and 200%: 14, 13 and 13 points, all but one at the back of one of
    his armpits (6.2 mm at the most) as hers are, the one 9.6 mm at his side at his 0%. His belly is one shape, so his
    tee is not kept out of him at its sizes (`clearAtHerSizes` is hers): not needed by those numbers. Before it, at his 0%
    with his build (his 20K and 9K): the game skin p50 0.01 mm, p95 0.13 and 0.12, one point 5.1 mm 12 cm in front of his
    hip joints; the tee 0.00.
  - HIS CREW CUT'S TIPS DREW BLACK IN THE FILE (a fault found the same day, pictured beside the room; fixed:
    `dressedFile.ts` `bothSidesLit`). A strand is a sheet drawn from both sides; glTF turns a double-sided face's facing
    round where its back is seen, the room never does (`HAIR_NORMAL_LINE`), and the tips over his crown, seen from their
    backs, were lit as facing away. The hair file is written with each triangle twice, the second turned round, its material
    one-sided; its triangles read off the hair the room wears. PICTURED after: his crown as the room has it, and her
    ponytail on her 9K (exported at her 100% in the crew tee: the game skin read back p50 0.00 mm, p95 0.03, at most 2.0;
    the tee 0.00).
  - A PICTURE WITH SEE-THROUGH TEXELS IS WRITTEN STRAIGHT (`gameSkin/png.ts`; the same day): a canvas multiplies the alpha in,
    and the colour grown under the tee's, the skirt's and the hair's see-through texels came out black (MEASURED: under the
    hair's 132,762 texels of alpha 0, RGB 0, where the site's own file has its colour). Those pictures are PNG written from
    their bytes now (his tee's file with its 1024 px picture 0.17 MB more, his crew cut's 0.48 MB more with its triangles twice), the hair's colour grown under them (`growUnder`).
  - READ THE FILES WITH THE ROOM'S CLOCK HELD (`hold(true)` before EXPORT, until the pictures are taken): between EXPORT and a
    picture her bones go on moving, and a tee read back after showed her shoulder through it (MEASURED: the tee 1.5 mm off
    where it was drawn at p50, 2.5 at most, with the clock running; 0.00 held, 2026-11-30).
- **DROPPED FOR ONE MODEL WITH A LIVE DETAIL** (Joshua, 2026-12-02, of his phone's first bake report, the 9K dressed and read
  back in 49 s: "I am wanting to not have 3 models total… I rather just one, and we already have "Detail" in our games that
  do basically the same thing without needing to bake each outfit 3 times per model"; to his other games' agents: "Disregard
  all about the lower models, we already have it working well"). Nothing below is built on; the room is made faster
  instead ("Running smoother: one model, a live DETAIL", below).
  ITS UNFINISHED PARTS ARE SWITCHED OFF ON THE SITE (v0.9.90, as the PERFORMANCE check went to main; `GAME_PARKED_ON`): her
  shoes' file, her poses as clips, the cloth's swing bones and her opening's shapes for how open are put in EXPORT DRESSED's
  files in the work preview alone (`__CCBS_PREVIEW__`), and the bake room shows its parked checks there alone; on the site
  EXPORT DRESSED is as v0.9.89 has it. `docs/GAME_EXPORT.md` says PARKED at each.
  WHAT IS ON THE SITE STAYS (Joshua, 2026-12-02, the same evening: "I do like we still have the lower export in the CCBS
  settings, definitely keep that feature as it also bakes the outfits in the lower model if I want for custom
  characters"): GAME BODY (FULL · 20K · 8K) and EXPORT DRESSED in SETTINGS are kept and not taken out; only the parked
  parts above wait. In the room a game skin carries her kicks, her womb's and baby's push, her springs and her breath
  (`wearGameSkin`: her jiggle program on its material; `stepGameSkin`: her `jiggle` and push attributes carried through
  the link). MEASURED 2026-12-02 in the room (her 73%, the bikini, the 8K; the clock held): a kick held at its height
  (18 mm, on her left side under her ribs) pictured from her front on the 8K and on her full skin, and with it over -- the
  same bump on both, its lower edge a little sharper on the 8K (its triangles); the 20K not pictured (the same code). Its
  exported file has none of them (they are the room's live body): a game draws its own.
- **THE 9K AND 20K POSTPONED** (Joshua, 2026-12-02: "Let's stop and postpone the 9K and 20 K models"), part-way through
  finishing four parts of the dressed files ("finishing up the shoes, poses, cloth swing, and opening"). IN `main` BUT
  SWITCHED OFF ON THE SITE (`GAME_PARKED_ON`: the work preview's alone), NOT YET SHOWN TO HIM:
  - HER SHOES: `<stem>-shoes.glb` (`shoesGameFile`, `gameSkin/meshesFile.ts`, `shoeCut.ts`), simplified to some 2,470 points
    a shoe (`GAME_SHOES`); their lift in `asset.extras.ccbs.shoes`; the game skin's triangles under them left out (1,616 on
    the 9K). MEASURED 2026-12-02 (her 0%, the crew tee over the A-line): read back 0.00 mm at full size; pictured beside her.
  - HER POSES: one-frame clips in the body's file (`poseClipsNow`, `gameSkin/poseClips.ts`), `pose:<id>` and `@200` where
    her bump changes the pose. MEASURED: STAND played by GLTFLoader, p50 0.87 mm (her breath), 12 mm at her fingers; the
    other poses NOT READ (the batch was stopped).
  - THE SWING: VRMC_springBone chains on the tee and the skirt (`gameSkin/swingBones.ts`, `swingSim.ts`, `swingGarment`).
    Walking beside her, a slit of her thigh up the skirt's front and her seat through the tee's hem: fixed in the code
    (the skirt at 24 chains; a tee's points that lie on her kept on her skin's bones, `SWING_FREE`) and NOT YET SEEN IN THE
    ROOM.
  - HER OPENING OPEN: `opening:<key>` shapes in her opening's file, none under clothes (drawn closed there); NOT YET READ
    BACK bare (`gameOpeningCheck`).
  - FOR POCKETFORGE: her shape weights by belly size (`gameShapes.ts`, the table in `docs/GAME_EXPORT.md`,
    `docs/game-shape-weights.json`). Asked of him, not answered: `shape:zeroRefine` exported as its own shape.
  MEASURED, NOT NEEDED: his facing turned over his belly (his 0, 100 and 200% on the 20k and 8k from his side and
  three-quarter, lit as his full skin is: he has no crease, as she has).
- FOUND, NOT LOOKED INTO: on his full skin at 200% a wet-looking streaky shine on his upper belly under his chest (pictured;
  not on the game skins, not at 100%).
- FOUND, NOT FIXED: in her T-pose the 9K shows a band of white-blue glints along the crease where her raised arm meets her
  side (pictured 2026-12-02 from her side, a little under her arm; her full skin has none). MEASURED, WHAT IT IS NOT: its
  facing turned or its own (`gameSkinTurns`), its normal map (`gameSkinMaps`), what she wears drawn on it (`gameSkinDress`
  off) and its colour picture (off: the glints white on white) -- the same in each; its roughness picture is not low there
  (its lowest texels, 78 to 94 of 255 against 106 over her, all on her fingers). Most likely its own coarse triangles at
  the crease, seen at a grazing angle, their facing away from the eye, with her skin's relief tile on them: not measured.
- After anything changes it: `tests/gameSkin.test.ts`, `tests/gameSkinRelink.test.ts`, `tests/gameSkinEvenWeights.test.ts`, `tests/gameBody.test.ts`, `tests/settingsPanel.test.ts`,
  `tests/clothFile.test.ts`, `tests/dressedFile.test.ts`, `tests/bakeWeave.test.ts`; then the generator, and the room: the
  three skins side by side, under her breast at 0 and 100%, her opening's region from in front and behind, a birth on both,
  and EXPORT DRESSED read back (`gameClothCheck` with the dressed file) and drawn beside her (`gameFilesShow`).

## Her nipples, flat to out

- **NIPPLES, 0 to 200%, 100 as she is** (Joshua, 2026-11-28: "make the nipples adjustable from flat to out (a slider 0-200%
  normal is 100% like the belly)"; `actor/bodyShape.ts`, the breasts' group; kept with her body). `sarahlab/nippleShape.ts`.
- **0% FLUSH, 200% A TEST TUBE, LAID WHERE HER SKIN IS** (Joshua, 2026-12-23: "0% should be flush with the breasts so nothing
  protruding out… or if it needs a little bit to not look weird, 0.1mm"; "Does the nipples when bigger just turn into a
  wedge?"; "it should stay close to the same general dome shape, but more like a test tube"; in `main` since v0.9.96).
  - HER SCULPT IS A CONE THERE (MEASURED on her body file, over a quadric fitted to her breast 18 to 40 mm out: 5.3 mm at its
    middle, 4.1 at 3 to 6 mm out, 2.3 at 6 to 9, 1.7, 1.1, 0.7, none from 18 mm). Until then 0% eased off only her normal map
    (the cone poked out from her side) and over 100% a 4.5 mm bump (`shape:nipples`) was stacked on its tip; and her shapes
    slide her skin's points round it, so the bump, laid at her rest, leaned to one side and spread into a cone (MEASURED at
    her 73%: its top 2 mm off its middle; 4 mm high at 4 to 5 mm out where it was laid to stand 2).
  - `NipplePiece` (laid by the room's `layNipplePiece` after her navel, `layNavel`, as her navel's piece is): each nipple's zone
    found once on her rest shape (`nippleZones`: her points within 44 mm facing its way, welded by place); on her as she is
    shaped, less her morphs, her breast's curve fitted through the ring round it (`fit`), each point inside `flush[1]` raised
    to its height over that curve -- her own sculpt at 100% (nothing written), none of it at 0% (all within `flush[0]`, 15 mm,
    none from 20), and at 200% laid out ABOUT ITS OWN REST MIDDLE carried by the turn, scale and carry that best take the
    ring from her rest to now, spread along a test tube's profile (`nippleTube`: `tube` 4.25 mm round, 7 mm over her areola,
    its top a half ball, its side straight, its foot rounded by 1.5 mm; her areola 1.5 mm up), between them a straight mix.
    It writes over what her fields laid and puts it back when they have not laid it again (`orig`, a probe point). GAME
    TUNING: `NIPPLES.tube`, `.areola`, `.flush`. The probe's `nipplePiece(on)`.
  - UNDER 100 her normal map's relief over her areolas is eased off as well (`skinDetail.ts` `skinNipples`, `skinNippleRelief`).
  - Where: each areola's middle as her EVEN skin's colour has it (MEASURED: (0.1034, 1.2811, 0.0684) and (-0.1032,
    1.2806, 0.0685) rest metres), 16 mm out from her breasts' most forward points.
  - MEASURED in the room 2026-12-23 (light skin, 1x, her 73%): at 0% her breast's curve within 0.5 mm at her nipple;
    PICTURED close at 0, 100, 150 and 200% from her side and three-quarter, and on our own skin (GAME BODY › OWN) at 0, 100
    and 200%: it follows her.
- The game skins carry it: in the room by following her. In their FILES it is still two fields on her rest
  (`nippleFields`: `shape:nipples` at (NIPPLES - 100) / 100 to `nippleAt200`'s rounded bump, `shape:nipplesFlat` at
  (100 - NIPPLES) / 100) -- a morph target can not lay a point where her skin has slid it: at her bigger bellies a game's
  nipple at 200% leans as hers did (NOT FIXED). The site's 20K and 8K files have `shape:nipples` as it was and no
  `shape:nipplesFlat` (made again when they are).
- NOT DONE: her breasts flattened (a Trello card of its own: Joshua, "maybe a later task"); his nipples; a garment over her
  nipples (her bikini top) is given her fields and not the piece.
- `tests/nippleShape.test.ts`, `tests/bodyShape.test.ts`.

## BODY DETAIL through clothes (the trunk's muscles under a top)

- **IN THE SITE SINCE v0.9.84** (Joshua, 2026-11-29: "Good to push"; first asked of the male base model's painted shirt: "can we have the options
  to smoother his chest area to not see the muscles/abs? Maybe add a fabric show like how we have the navel, breasts, etc…
  per fabric which can show more of less with manual override?"). A fourth slider beside BREAST, NAVEL and VULVA DETAIL,
  one for the outfit, AUTO (each piece's fabric row, `detailMaterials.ts` `body`, `autoBody`, `resolveBody`: GAME TUNING --
  fine jersey 37%, athletic knit 51%, sweater 0, sheer nylon and thin paint 100) or MANUAL 0 to 100%. Kept with a save
  (`DetailOverride.body`; absent is AUTO) and in the game export (`detailThrough.body`).
- `bodySmoothing.ts`: THE TRUNK'S SMOOTH COPY, worked out once a body -- at each point of his chest, belly, back and hips
  the quadric fitted to the skin round it (a Gaussian 5% of his trunk wide, 2.2 of it out; skin facing its way, no arm,
  hand or head) -- a dome is kept, the grooves of his abs and the edges of his pecs are not. HER CHEST IS LEFT AS IT IS
  (`chest: false`: her bust and the crease under it are approved shapes); a nipple's and the navel's own areas are out of
  it (BREAST and NAVEL DETAIL's); it eases in over 8% of the trunk from its edges. The room lays it as `shape:bodySmooth`
  (`keepBodySmooth`), at each point by how much paint covers it times (1 - that layer's BODY DETAIL) (`bodyHide` in the
  fabric panel), and over all of the trunk by the tee's own under a cloth tee (`clothShirtOver`); nothing under 0.1
  anywhere (her bikini's 8%) is worked out or laid. Worked out a slice at a time (`bodySmoothingSteps`, `inSlices`), held
  behind the opening cover while it is (`dressedWaits` 'body detail'); a change waits until it rests 250 ms.
- MEASURED 2026-11-29 in the room (light skin, 1x): on him 19,189 points, the copy's move 5.4 mm at the most, worked out in
  1.9 s of slices on the build machine (a phone NOT MEASURED); his jersey tee AUTO 3.4 mm; on her (a painted tee and
  leggings) 12,637 points, 6.8 mm, 1.2 s. PICTURED: his painted tee off, AUTO and 0% from his three-quarter -- his abs and
  the lines of his pecs and ribs gone at 0%, his navel and nipples their own; her back under a painted tee, off and AUTO.
  Under his cloth tee it is laid (19,189 points) and the tee lies a little smoother: the cloth bridges most of it already.
- TWO FAULTS FOUND ON THE WAY, fixed and pushed alone in v0.9.83: VULVA DETAIL read back from a save; his nipples and navel
  found where they are ("The male base model": HIS NIPPLES AND NAVEL ARE FOUND WHERE THEY ARE) -- the field keeps out of
  the areas those two say are his.
- NOT DONE: her back's and his back's own look under a top not tuned; the copy is of the body at rest (her belly and his
  shapes laid on it as they are).
- The probe's `bodySmooth(on, tune)`, `keep('body', value)`. After anything changes it: `tests/bodySmoothing.test.ts`,
  `tests/nippleRing.test.ts`, `tests/sarahLabFabric.test.ts`, `tests/characterSaves.test.ts`; then the room: his painted tee
  at off, AUTO and 0% from his three-quarter, and her back under a painted tee.

## Six paint layers, and their order

- **SIX LAYERS** (Joshua, 2026-11-19: "we have a 3 layers, and can we actually raise that amount up to 6 layers? Will be
  better in games to have more layer to make more complex outfits"; `bodyPaint.PAINT_LAYER_COUNT`). Her skin's vertex
  shader has every attribute a phone gives it (16 of 16, MEASURED in the room), so the six weights ride the one vec3
  `fabricPaint` the three had, TWO TO A NUMBER in 255ths (`packPaint`; layer c and c + 3), unpacked at each vertex
  before they are spread over her triangles (`fabricMaterial.ts`). The weights themselves are kept six a vertex on her
  geometry (`BodyPaint.weights`, `userData.paintWeights`). WHATEVER ELSE READS THE ATTRIBUTE READS IT THROUGH
  `paintAt` (her opening's area, `vulvaMesh.ts` `samplePaintInto`; the story bake's `paintSplit`; a probe). Her
  skin's program's texture units, its fragment stage: 10 of a phone's 16 with three layers, 13 with six (MEASURED: its
  samplers listed at link); a layer not worn is skipped on its uniform. Saves held up to 8 layers already.
- **THEIR ORDER IS HIS TO SET** (Joshua, 2026-11-19: "make each layer adjustable so you can like place above or below
  another layer and maybe set layer 1 as way top and 6 as bottom, and then you can drag or press an arrow to move
  them"). On screen LAYER 1 is the top -- drawn over all the others -- and 6 the bottom (layer index 5 is L1); the
  pieces are listed top first (`TOP · L3 …`), and a paint piece selected shows `LAYER n of 6 · 1 is on top` with ▲ UP and
  ▼ DOWN (`fabricPanel` `moveLayer`; `BodyPaint.swapLayers` swaps the two layers' weights and UNDO's steps for them;
  its template, fabric and detail go with it, and a drawn bottom's band is worked out again). A piece moves into an
  empty layer as well. Arrows, not dragging: a drag in that row scrolls it on a phone.
- MEASURED in the room 2026-11-19 (light skin): the pencil skirt's outfit with knee socks, a sports bra and a tank added
  as layers 4 to 6, each drawn; the tank moved under the crop tee and back by the arrows, drawn so each time.
- `tests/paintLayers.test.ts`.

## A piece's finish and its accents (trims, stripes, panels; gloss, metal, shimmer)

- **SMOOTH TRIMS, STRIPES AND PANELS OVER A PAINTED PIECE, AND HOW IT TAKES THE LIGHT** (Joshua, 2026-12-15: "can we mask body
  parts like breast, chest, arms, legs, etc… but really want the ability to like paint smooth trims and stripes over outfit
  colors and custom outfits by shape? Like GDM made trim and striped over the base catsuit, added shimmer/shine/gloss";
  of the plan put to him, "good to work on all of it and use multiple agents"). In the Fabric tab, for the piece selected,
  under its fabric: FINISH (GLOSS, AUTO the fabric's own; METAL; SHIMMER) and STRIPES & PANELS (ADD: leg, side and arm
  stripes, a pinstripe, piping along the piece's own neckline, sleeves, hem, waistband or legs' ends, a LEG LINE; knee ring, ankle band,
  cuff, arm band, waist band, two-tone; side panel, shoulder cap, knee pad, cups; CHEST, BELLY, BACK, ARMS, LEGS, THIGHS,
  CALVES), each with its colour, sides, its numbers, a BORDER (a colour and a width just outside it) and its own finish,
  ▲ ▼ REMOVE, at most eight a piece (`MAX_ACCENTS`). Files: `accents.ts` (the contract: types, ranges, presets, reading a
  save), `accentShapes.ts` (where she is measured and each shape's signed distance, on the CPU and in GLSL formula for
  formula), `fabricFinish.ts` (gloss to roughness, metal, the flakes and the studio, GLSL), `accentPanel.ts` (the controls);
  `fabricMaterial.ts` and `fabricPanel.ts` put them together. Three agents wrote the three pure parts; the lead the rest.
- **WHAT GDM DOES, AND WHY NOT ITS WAY** (read 2026-12-15, its `paintMask.ts`, `suitShapes.ts`, `outfitMaterial.ts`): its
  shapes are signed distances on her body parts' measures written into a hand-paint layer, ONE NUMBER A POINT OF HER SKIN --
  as fine as her points (a centimetre apart on her back): thin lines tore, edges stood in teeth over a big belly, and it
  moved its best ones into its shader. Here every accent is drawn FOR EACH PIXEL from the start, as a drawn top's neck
  opening is: at the pixel's place on her REST skin with her slip pulled back (`pulledSlip.ts`, laid while accents are worn:
  `layLowSlip`), its distances ROUND her trunk times her skin's stretch across her there, so a stripe keeps its width on her
  bump; drawn on the piece's own cloth BEFORE the piece is laid on her, so it is never past the piece's own edges (a stripe
  stops at a legging's hem, ARMS at a catsuit's wrists); in its colour on the piece's own knit (an edging's way); held to
  `ACCENT_HOLD` before its slope is taken (where a part stops applying its distance jumps).
- **WHERE SHE IS MEASURED** (`accents.ts`'s header; `accentShapes.ts`, its 27-vec4 frame from her joints and her rest skin,
  `accentFrame`, made once a body): leg (0 hip joint .. 1 ankle, round its own bone, 0 front, 90 outer), arm (0 shoulder
  joint .. 1 wrist), trunk (0 hip joints .. 1 base of her neck, round her trunk's MIDDLE at each height, measured from her
  back's skin and half her usual depth, as GDM's), neck. A part applies by a smooth weight, never along her triangles.
  MEASURED (`tests/accentShapes.test.ts`, her body file): a 2.5 cm leg stripe 2.47 cm across, a 3 cm knee ring 3.06 cm
  along her leg; no step on her limb row in any preset's shape.
- **HER ARMHOLE: WHICH SKIN IS HER ARM'S, BY PLACE** (Joshua, 2026-12-15, of ARMS hanging a ragged tab down the front and back
  of her armpit and stopping at a level line across her deltoid, his marks on the pictures: "mainly fix around the arms";
  `accentShapes.ts` `ACCENT_ARMSCYE`, `armholeOf`, `fabricAccentArmDistance`). Until then her arm and her trunk both applied
  near her shoulder and down her armpit (`ACCENT_ZONE`, gone) and her limb flag decided below that. Now a SIGNED DISTANCE,
  worked out once a pixel, tells her arm from her trunk; an arm's shape ends there and every other shape begins there,
  as a set-in sleeve's seam runs; a two-tone's ARMS TOO is everything past it:
  - past a LOOP round her shoulder, `along` her arm against her way round it, seven numbers FITTED on each body to the row
    of its triangles where its bones hand its skin from its arm to its trunk -- through the row's DEEP side (its 90th
    percentile down her arm each 20 degrees round): through its middle, islands of her side's and back's skin stood past
    it (pictured), the row zigzagging 5 cm down the front and back of her armpit;
  - past it by 1.4 cm, within her arm's reach of its bone (MEASURED on each body: half way between her arm's skin's
    furthest and her trunk's nearest, to her wrist and past it), the reach widening toward the loop so her deltoid is
    never cut; never past her fingertips;
  - facing away from her upper arm's bone (her rest normal, `vFabricNrm`; `ARMSCYE_FACING`): the skin of her side and
    back in her armpit faces her arm, and the loop and the reach alone left a smooth tab of it (pictured).
  ARMS starts at -0.2 down her arm (it was 0.08: the level line), so it is everything past her armhole.
  MEASURED on her body file: her trunk's skin told her arm's 67 points, none deeper than 1.5 cm; ARMS covers every point
  of her arm's skin from 0.3 to 1.4 down it and none of her trunk's there. PICTURED in the room (light skin, 2x), the
  body-part suit's ARMS from her front three-quarter, over her shoulder and from her back: a set-in sleeve, no tab.
  THE SPORT SUIT'S SHOULDER CAP now ends at her armhole as a sleeve's top does (it went 3 cm onto her shoulder's top).
- **A LEG LINE** (Joshua, 2026-12-15: "adding the belt style hem along the front crotch and buttocks cheeks to make it look
  more like a shirt… give better use control and I can tweak it and share what I did in the front and back, then you can
  adjust and make sure it's smooth for all belly sizes"; `accents.ts` `legLine`, `LegLine`, `LEG_LINE`, `legLineAt`): a band
  round each leg where a leotard's leg opening runs, the one smooth curve round the thigh through four heights along her
  leg -- HIP (OUTSIDE), FRONT, CROTCH (INSIDE), SEAT (BACK), its sliders -- as his briefs' leg opening is drawn
  (`bottomCut.legOpenOf`). Kept as the accent's `line` (on a leg line alone). Default -0.12, 0.02, 0.13, 0.07 (GAME
  TUNING by eye): at 0.06 at her crotch the two legs' bands met there and ran down her crotch's middle in a strip.
  HIS NUMBERS FROM FRONT AND BACK ARE TO COME; then it is looked at again at every belly size.
  - ITS EDGE BY HER CROTCH WAS RAGGED, at 0% and 200% (pictured): it runs through the creases at the tops of her thighs,
    10 cm under her hip joints, where her shapes slide her skin each triangle its own way, and her pulled slip stopped at 8
    cm under them. Her slip now reaches 18 cm under them (`LOW_CUT.slipUnder`, 25,500 points for 23,527), and an accent
    takes it less toward the region's ends, none at them (`ACCENT_SLIP`). The drawn bottoms' waistbands read the same slip:
    MEASURED, from 3 cm under her hip joints up, it moved p50 0.01 mm, p99 0.29, at most 0.68 at her 0% belly; 0.05, 0.70 and
    1.67 at her 200%. PICTURED after, close on her crotch at 0 and 200%: one smooth edge.
  - MEASURED on her body file: the band's middle at its four ways round within 0.02 of its heights (its seat 0.087, the
    band crossing her seat at a slant), 2.75 cm across at the front of her thigh for 2.5. PICTURED (light skin, 2x) at 0,
    100 and 200% from her front, side, back and below; the controls on a phone-sized page.
- **IN HER SHADER ONLY WHEN WORN** (`fabricMaterial.ts`): a finish's code (`-fin`) and room for accents (`-acc<n>`,
  `ACCENT_ROOM` 4, 8, 16, 32 for all her layers together, one vec4 array, each layer's own start and count) are compiled
  in the first time a piece asks; until then her program is the text it was (`tests/topDetails.test.ts`'s hashes). It only
  grows, so moving an accent never compiles her again. HER CLEAVAGE BRIDGE takes the accents of the layer it belongs to (at
  its own rest place): without them a two-tone's and the cups' colour stopped at its edges in a white bar across her chest
  (pictured, then fixed).
- **THE FINISH** (`fabricFinish.ts` `FINISH`, GAME TUNING): GLOSS a straight line from roughness 0.95 to 0.12 (absent: the
  fabric family's own); METAL 1 is metalness 0.6, its roughness pulled toward 0.35; SHIMMER, flakes 3 mm a cell (at 1.2 mm
  they were under two pixels from a metre off: MEASURED), each a small mirror (roughness 0.18) tilted its own way,
  faded where under two pixels. THE ROOM HAS NO ENVIRONMENT TO REFLECT: a soft studio (light above, a horizon band, a dark
  floor) is added in the reflection of a piece WITH A FINISH OF ITS OWN alone (`fabricStudio`), so plain clothes and her
  skin are as they were. With a finish the topmost cloth over a pixel decides its roughness (before, the last layer's).
- **A CHANGE IS LAID AT ONCE, THEN AT MOST EVERY 120 MS** while a slider is dragged (`ACCENT_LAY_MS`): laying every piece
  again (the editor's sync) is 65 to 80 ms on the build machine (MEASURED 2026-12-15).
- **KEPT AND EXPORTED**: `FabricChoice.finish`, `.accents` (only where set: a save from before is the text it was;
  `characterSaves.readChoice`); the game export's piece `finish` (as kept, and the roughness, metalness and shimmer it comes
  to) and `accents` (`docs/GAME_EXPORT.md`, "A piece's accents"). The probe's `accents(layer, finish, list)`.
- **THE BAKE ROOM'S ACCENTS** (`bakeCases.ts` `ACCENT_CASES`, 7 cases): a sport suit (red stripes with white borders, rings,
  a silver metal shoulder cap), a two-tone suit (a navy top and arms, gold metal cups with shimmer, knee pads, gold piping
  at its neck) and a gold metal suit, at 0, 100 and 200% and with her arms out, for his phone.
- MEASURED in the room 2026-12-15 (light skin, 900 x 900 at 1x; a phone-sized page, 430 x 932 at 2x, for the controls): the
  sport suit at her 73% from her front, three-quarter and back, at 200% from her three-quarter and side, in her T-pose from
  her front and under her arm; the two-tone suit at 0 and 200%, close on her chest; the gold suit; CHEST with LEGS, BACK with
  ARMS, BELLY with SIDE PANELS and CALVES, each from her front, three-quarter and back -- every edge clean, each inside the
  suit; the controls opened on the suit's piece. No error on the page.
- NOT DONE, AND NAMED: accents on the cloth tee and the skirt (their FINISH is offered); a list row is named by its kind
  and part ("LEG BAND" for a knee ring); glitter shows only from about a metre and a half in, and its flakes read as DARK
  SPECKS close up (pictured; asked of him, not fixed); a phone's speed with accents NOT MEASURED (the bake room's
  PERFORMANCE says). FOUND, NOT TOUCHED: white flecks at the middle of her crotch on a painted suit with no accent (pictured).
- After anything changes them: `tests/accentShapes.test.ts`, `tests/fabricAccents.test.ts`, `tests/fabricFinish.test.ts`,
  `tests/accentPanel.test.ts`, `tests/topDetails.test.ts`, `tests/characterSaves.test.ts`, `tests/gameExport.test.ts`,
  `tests/bottomCut.test.ts` (her slip's region); then the room: the ACCENTS cases, a stripe at 0 and 200%, a shoulder cap
  with her arms out, the cups under a high neck, ARMS close on her armpit from her front and back, and a LEG LINE close on
  her crotch at 0 and 200%.

## A painted top, drawn

- **A shirt's cut is DRAWN, not painted per vertex** (Joshua, 2026-11-14: "fix the painted clothes and add smooth edges,
  shirt collars/sleeves like how you did the bikini bottom"; of his sheet of sixteen tops: "Hopefully these will help to
  get started and have more than our list"). A top with a neck opening, a level hem and no straps (`topCut.ts`
  `isCutTop`: the sleeveless shirt, the crew, U, V, scoop and square tees, the ringer, the 3/4 and the long sleeve) is
  one paint layer whose edge the shader draws for each pixel (`fabricMaterial.ts` `FabricLayer.cut`):
  - its NECK OPENING's rim is two drawings, from her front and from her back, on her rest shape: a picture about the
    base of her neck, 1.25 mm a cell, holding how far inside the rim each place is (to 30 mm). A pixel reads her front's
    or her back's by its depth against her middle depth, the two blended across 6 mm; on top of her shoulders they
    agree to a few millimetres (MEASURED, `tests/topCut.test.ts`). `NECK_STYLES` are his sheet's, and a style's
    NECKLINE until it is moved is his sheet's depth on her (`DRAWN_NECK`: crew 0.966 of her trunk, U 0.809, V 0.819,
    scoop 0.838, square 0.847 -- the crew was 0.94, the U 0.76 and the V 0.72 before; GAME TUNING);
  - its SLEEVES end at a plane square to the bone the sleeve ends on (`sleevePlane`), CARRIED BY THAT BONE each frame and
    measured on her posed skin (`setFabricCutArms`): a flat ring round her arm in any pose. Looked up on her rest
    skin, the end ran ragged toward her armpit, where her arm's skin and her trunk's share points (MEASURED in her
    T-pose, a ringer's band);
  - its HEM is at its LENGTH: painted since 2026-11-24, a stitched band inside it ("A painted shirt's hem, painted");
    until then the drape's band was the edge there.
- **A SAVED LOOK KEEPS ITS NUMBERS** (`paintTemplates.wornParams`): a tee saved with NECKLINE 94% opens at 94% (his
  three characters of 2026-11-14 do), and a field a template has gained since (a long sleeve's cuff) is the
  template's. Only a style picked afresh starts at his sheet's depth.
- **Her mesh's units**: her rest places are 1.11142 units a metre (`rig.bindScale`, the panel's `unitsPerMetre` hook);
  the cut is laid in them. FOUND 2026-11-14 AND LEFT: the panel's older `unitsPerCm` reads her mesh's node and says 100
  a metre, so a fabric's weave and a brush's size are a tenth under their numbers -- they were approved by eye as
  they are; changing it changes every fabric on her.
- **BANDS** (`TEE_BANDS`: collar 16 mm, sleeve hem 18; a ringer 16 and 16; a long sleeve's cuff 5 cm; GAME TUNING to
  his sheet): inside the cut's line, the top's own fabric a tenth darker with a seam. Each edge's band is shaded by ITS
  OWN distance: taken from the nearer of the neck's and the sleeve's, the shade's edge was drawn where the nearer one
  changed -- a dashed line 3 cm from the rim all round her collar (MEASURED, the ringer).
  A HEM'S BAND SINCE 2026-11-24, when a painted shirt's drape was taken off ("A painted shirt's hem, painted", below:
  20 mm, `SHIRT_HEM_BAND`, in the shirt's own shade whatever its EDGING). Until then none: a shirt's hem was its drape's
  hem band (`tunicDrape.ts`), a sheet in its own fabric over the last 18 mm above the hem, and a band drawn on her skin
  there (20 mm) showed only where that sheet dipped under her skin -- MEASURED 2026-11-14 in the room: a grey patch at
  her side in the top's own fabric, and, a pink tee with a red edging, chips of red at her side and hairlines of it.
- **EDGING: one colour of its own for a top's bands, or MATCH** (Joshua, 2026-11-14: "for the collars and sleeve bands,
  are those colors also adjustable? So for example can pick a solid pink shirt with solid red color edging"). A drawn
  top's layer shows the editor's trim controls as EDGING: MATCH (the default: every look saved before wears its bands
  as it did) or a colour -- any swatch or the picker -- for its collar and its sleeve bands or cuffs together
  (`fabricLibrary.edgingOf`, kept as the layer's `match` / `trim`). The shader lays that colour on the top's
  own knit (each pixel's light over the fabric's average), or flat when the trim is FLAT's. The room's ringer is a tee
  with his navy for its edging: one layer (it was two for an afternoon, bands under fill).
- **FLAT, a sixth fabric family with no weave** (Joshua, 2026-11-14, of the custom colour picker, which dyes a knit: "we
  do have a solid custom color picker option set up under all the textures, or does it just alter the texture color?"
  -- it alters the texture's; of a flat one: "go ahead and add that in since I thought it was"). Its two atlases are
  small pictures of its sixteen colours (`SWATCH_HEX.flat`, drawn by `scripts/makeFlatFabric.mjs`: run it again after
  changing one); a custom colour dyes its White to exactly the colour picked.
- **ITS NECK OPENING HANGS FROM HER FRAME, NOT FROM HER BUST'S SKIN** (`skinSlip.makeFrameSlip`, `CUT_FRAME_M`). What the
  shader adds to a pixel's rest place for the drawings' look-up is her points' movement OFF HER FRAME: all that her
  shapes and morphs move a point, less the one stretch, turn and carry that best fits what they do to her frame -- her
  back down to 22 cm under the base of her neck, and the base of her neck all round. So the rim stays where it was
  drawn about her neck and shoulders: it follows her build, and not her bust or her belly under it. (Her pose's and
  her motion's shapes, `MOTION_SHAPES`, are left out: it rides them as it rides her bones.) MEASURED 2026-11-14 with
  it riding her skin instead (her slip alone taken off, as a designed garment's is): a change of her bust moves her
  breasts' skin a centimetre and more against her chest's beside it, and the scoop's lower corners stepped about a
  centimetre at her smallest bust and at her largest -- on her skin itself, her cleavage bridge left off -- and the U
  was squeezed to a funnel at her largest.
- **HER CLEAVAGE BRIDGE UNDER A DRAWN TOP** (Joshua, 2026-11-14: "need to just make sure the bridge skin between the
  breasts need to be able to work from the smallest to maximum size the sliders allow"; `cleavageBridge.ts`). The
  sheet spans all of her cleavage and is cut by the top's rim pixel by pixel, as her skin is: a V keeps its point
  between her breasts (the level-cut sheet gave it a flat bar as wide as her cleavage). Each of its points has a rest
  place (its weave's) and a slip of its own (the rim's look-up), and WHEREVER IT LIES ON HER SKIN IT SAYS WHAT HER SKIN
  SAYS: under each column of each slice the point of her skin seen there from her front (`skinSeen`, `spots`).
  - At its top, where it goes back onto her, and at its bottom, where it grows out of her cleavage, it lies on those
    points themselves -- posed with her each frame, lit as her skin faces there -- and rises from them straight forward
    to the span, so it is never behind the skin that is seen.
  - Beside its ends, and all of a small bust's sheet, its rest place and slip are her skin's own while it is within
    `OWN_NEAR` of her (4 mm: as far as her skin behind it keeps its paint, which shows through the opening the rim
    cuts in the sheet) and ease into the even spread between its ends by `OWN_FAR`.
  - A top whose cut is not drawn (the tank, the crop, the sports bra...) keeps the level-cut sheet as it was.
  MEASURED in the room 2026-11-14 (`paintCutState(true)`'s junction: at each of the sheet's points, how far the place
  it looks the rim up at is from her skin's own there, as seen from her front), her bust at its smallest (SIZE -100),
  as the room opens her, at SIZE +100, and at her largest (her belly at 200%, SIZE +100, MILK 100):
  - its top row and its bottom row lie on her skin at all four (0.0 mm apart, 0.0 off; her largest's bottom 0.1 and
    0.4), and its ends say what her skin says to 0.1 mm;
  - wherever it is seen within 4.4 mm of her skin: within 0.3, 0.4, 0.2 and 0.3 mm of her skin's own place;
  - anywhere it is seen at all, however far it stands off her (up to 29 mm): within 0.4, 0.4, 0.2 and 0.9 mm -- the
    rim is looked up where a point stands about her frame, which a point of the sheet and the skin behind it share;
  - of its 605 to 616 points that are seen, 5, 1, 17 and 15 are behind her skin by more than 0.3 mm (3.0 mm at the
    most: its ends, evened from slice to slice, sit a little inside her breasts' fronts).
  A READING MOVES A FEW TENTHS OF A MILLIMETRE WITH HER BREATH AND HER SOFT BODY (the spans are chosen when her shape
  changes; she goes on breathing). Read again on the code as committed, straight after each change of bust: within 4.4 mm
  of her 0.6, 0.7, 0.5 and 0.6 mm, anywhere 0.7, 0.7, 0.5 and 0.9; and at the bust the room opens her with, three
  readings 2 and 3 seconds of her clock apart: 0.2, 0.2 and 0.1 mm, anywhere 0.4, 0.2 and 0.3.
  BEFORE, the same day, measured the same way as each part went in: with its rest places spread evenly between its ends
  and her slip alone taken off, where it lay on her beside its ends (within 1.5 mm, solid) it was 3.8 mm off her
  skin's own place at her smallest bust, 0.3 as the room opens her, 5.9 at SIZE +100 and 11.9 at her largest, and 10.1,
  1.6, 11.0 and 16.4 mm anywhere; a first try at its top (her skin's rest places read off a level line at each
  slice's height) stepped the V's point 2 to 3 mm at the bust the room opens her with; and at its bottom, on the two
  straight runs, it came out through the undersides of a large bust from 2.8 mm behind her skin to 9.8 in front in
  one row -- the dark patch under each breast, gone from a drawn top now (pictured at SIZE +100 and at her largest).
- After anything changes the cut, its look-up, the bridge or her frame: `tests/topCut.test.ts`,
  `tests/cleavageBridge.test.ts`, `tests/skinSlip.test.ts`, `tests/fabricEdging.test.ts`,
  `tests/sarahLabFabric.test.ts`; then the room: the junction at those four busts, and the V, the scoop and the U
  pictured over each (`paintBridgeOff` leaves the bridge off, to tell what is the sheet's and what her skin's).
- **PICTURE A NECK OPENING WITH HER ARMS DOWN AS WELL** (STAND, then the ARMS slider at 0: T-POSE sets it to 90 and
  STAND leaves it there). In her T-pose its corners by her shoulders ride her raised arms' skin, as paint does.
  MEASURED 2026-11-14, the scoop: in her T-pose its corners kinked 1 to 2 mm at the bust the room opens her with, and
  stepped 6 mm by 2 where they cross the crease between a large bust and her shoulder (SIZE +100, and her largest);
  with her arms down it is round and smooth at all three.
- A PIECE ADDED BY HAND STAYS ON under the next outfit put on (`wearOutfit` clears only what the last outfit laid): a
  probe that adds one pictures it last.
- NOT DONE (the other ten of his sixteen are drawn since 2026-11-15: "The rest of his sixteen tops", below): the
  level-cut tops' sheet, which still shows the patch under a large bust; a band at a hem
  (above); and, seen from her side at her largest bust, a hairline and a sliver of her skin 3 cm long where the
  scoop's rim passes from the sheet onto her near breast (the sheet stands up to 44 mm off her there; from her front
  the two rims agree to 0.9 mm).
- (UNTIL 2026-11-24, WHILE A PAINTED SHIRT WORE ITS DRAPE'S BAND: "A painted shirt's hem, painted", below.) **A PAINTED
  SHIRT'S HEM: her paint ends at the hem band's own bottom edge, on a line that is straight across her
  biggest triangles** (a fault found and fixed; Joshua, 2026-11-14: "Go ahead and push then fix the issues you see";
  `tunicDrape.ts` `HEM_PAINT_ROWS`, `paintTemplates.templateCut`). MEASURED 2026-11-14 on v0.9.23 and on v0.9.24 alike:
  at her side, just above a painted shirt's hem, two chips of what is under the shirt (her leggings, or her skin), each
  about 35 mm by 11 and straight-sided. Her skin's paint was taken off below a line one row above the band's edge by a
  value a vertex of her skin that ran from 0 to 1 over a centimetre: across her hips' triangles (37 mm) the half-way
  line fell where each triangle's shape put it, up to 11 mm above the hem, and the band lies 0.4 mm off her -- under
  her skin there. Now the value runs straight for 42 mm either side of the band's own edge, the line is AT that edge,
  and a DRAWN top's paint runs to the hem itself (it stopped 5.5 mm short, as a top painted per vertex still does).
  `tests/tunicDrapeHemPaint.test.ts`; then the room: her hem from her side, her back and her front.
- MEASURED 2026-11-14, NOT A FAULT (it stood here as one for an afternoon): the line where her breasts meet her chest,
  pictured frayed under a bust at SIZE +100. It is her skin's own fold there BEFORE THE ROOM'S REPAIR OF IT LANDS
  (`bodyCrease.ts`: a worker, `CREASE_SETTLE_MS` after her controls rest -- at SIZE +100 it finds 716 folded edges and
  161 crossings and leaves 26 and none, 128 to 493 ms later on the build machine). A probe that steps the room and
  pictures her at once catches the repair lifted: with it switched off (`creaseOff`) the line is frayed; with it laid it
  is smooth, in her T-pose and with her arms down. PICTURE HER AFTER A CHANGE OF SHAPE ONCE `crease().pending` IS CLEAR
  (or a second and a half after), AND STEP NOTHING IN BETWEEN: a probe's `animate` before the picture lifts the repair
  again until it lands once more (MEASURED the same evening: dark dashes under a breast at her 200% belly with SIZE
  +100, pictured a step after the repair and gone when pictured with none).

## The rest of his sixteen tops

- **Every one of his sixteen is a style and an outfit** (Joshua, 2026-11-14: "finish all 10 remaining shirt tops";
  2026-11-15: "Looks great to push, but finish the head (face, hair, eyes, etc) part, the remaining clothes, then push it
  all at once"). In his sheet's order and colours (`sarahLabTool.ts` `SHEET_TOPS`, GAME TUNING by eye off it): 06 the
  tank, 07 the sports bra, 08 the raglan, 09 the henley, 10 the polo, 11 the mock neck, 12 the square neck, 13 the
  camisole, 14 the boxy crop tee, 15 the wrap, 16 the button-up -- each `painted <top> + leggings` in `OUTFITS`, put
  after the tops there were (no outfit before them has moved), each with its card's picture
  (`scripts/bakeOutfitThumbs.mjs`).
- **AN OUTLINE** (`topCut.ts` `TOP_OUTLINES`: the tank, the sports bra with its racerback and the wide band under her
  bust, the camisole, the mock neck) is a drawn top of a kind of its own: straps, armholes, a straight top edge or a
  collar, no sleeves; the boxy crop tee is a crew tee with a hem of its own (`CutTopKind`). Its front and its back are
  drawings as a tee's are (`outlinePath`).
- **AN ARMHOLE'S SIDE PROFILE IS HIS DRAWING** (Joshua, 2026-11-14, of the tanks: "make the side a smoother curve… it
  looks like it changes shape in the curve… round the sides of the breasts"; his green line over each, from her side
  and her three-quarter: "Update to the side profile… make it smoother…"; "basically, the side cutout profile matches
  the side profile of the breasts"). Each outline has an ARMSCYE of its own (`ARMSCYES`): one C seen from her side --
  [how far ahead of her shoulder joints, how far under the base of her neck] -- from the strap round the side of her
  bust to level under her arm. It is a THIRD drawing, of her side, kept in the cut picture's alpha; skin further out
  from her middle than `gate` is covered where it lies in front of or under the C (`armscyeAt`), and the corner
  between it and her front's and her back's is rounded (`smoothMax`, `ARMSCYE.join` 5 mm). Her front keeps only a LIMIT
  line down from the strap (`FRONT_ARM`, each top's `armLimit`); a camisole's begins at its peak (`CAMI_FALL`).
  MEASURED on her rest skin (`tests/topOutline.test.ts`), the edge's turn in 4 mm at the most, from her front, her
  three-quarter and her side: the tank 12.8, 15.3 and 14.0 degrees; the sports bra 14.4, 15.8, 13.8; the camisole 21.6,
  24.7, 17.7 (its peak); the mock neck 9.1, 8.0, 7.5. Her areolas are 14 mm and more inside every one.
- **WHAT IS DRAWN ON A TOP** (`topDetails.ts` `TOP_DETAIL_STYLES`, his sheet's 08, 09, 10, 15, 16): the raglan's sleeves,
  shoulders and neckband in its EDGING colour (his maroon on his heather grey); the henley's placket and three buttons;
  the polo's collar, placket and two buttons; the wrap's crossing edge to a knot at her left waist; the button-up's
  collar, its placket to its hem and its chest pocket. One table (`DETAIL_LOOK`) read by the CPU and written into the
  shader formula for formula; a program has the details' code only when a layer wears one (its key ends `-detail`).
- **ALL OF IT MET A GRAPHICS CARD FOR THE FIRST TIME ON 2026-11-15** (the build machine's software renderer; until then
  it was judged on `scripts/preview/`'s sketches). MEASURED in the room, the base model at 0%: each of the eleven new
  ones put on from its card and pictured from her front, her three-quarter and her side, ten of them from her back as
  well; the tank at SIZE +100 and at -100; no error on the page. Two faults were found, fixed and told:
  - A DOTTED HAIRLINE DOWN THE FRONT OF EACH SHOULDER of a sleeveless top, in the top's shade, stepped as her triangles
    are. A sleeveless top has her arm's skin bare by a distance of a metre and more, which comes in across the one row
    of triangles that joins her arm to her trunk; the layer's edge was antialiased on the NEARER of its two distances
    (its neck opening's, and its sleeve's or its hem's), whose slope there is some twenty ranges a pixel, and the edge
    function, which draws a line a pixel wide by that slope, put a third of the cloth on the first pixel of it. Now
    EACH EDGE IS ANTIALIASED BY ITS OWN SLOPE and the layer is there where both have it (`fabricMaterial.ts` `fe`). It
    was in v0.9.26 on the sleeveless shirt too. The CPU can not show it (it has no pixels' slopes):
    `tests/topDetails.test.ts` holds the shader's lines.
  - A SPORTS BRA'S AND A CROP TEE'S HEM WAS TORN, in teeth of 3 to 5 mm. A shirt's hem is under its drape's band; these
    two have none, and their hem was a level line on her REST skin -- her file's shape, with its 100% belly -- which
    her shapes slide along her, each triangle by its own amount. Their hem is the top's OWN edge now
    (`FabricCut.ownHem`): level on her AS SHE IS SHAPED, at the height each pixel stands about her frame, as its neck
    opening is looked up; her points' movement off her frame is worked out down past it (`CUT_SLIP_HEM_M`). A shirt's
    hem is as it was.
- **STYLE IS A ROW OF PICTURES** in the outfit editor (Joshua, 2026-11-14: "are the new shirts available now in the
  clothing tab with updated images of their style?… or modify the UI to work better"): the four kinds of piece above a
  row that scrolls sideways, each style its cut on her in one colour over what a person would wear with it
  (`stylePictures.ts`; `fabricPanel.ts` `fillStyleStrip`), the list under it as before. Baked by
  `node scripts/bakeStyleThumbs.mjs` into `public/sarahlab/styles/`: run it again when a style is added or its cut
  changes (ONLY=<ids> for just those), then build. A style with no picture shows its initials. A piece with no top of
  its own (the tied bikini bottom, which the editor keeps with the one-pieces) is pictured as a bottom, under a tee
  (`picturedAs`): as a one-piece it was a picture of her bare to the waist. (A bottom's tee is a crop tee since
  2026-11-15, so its waist is in its picture: "A painted bottom, drawn", below.)
- (The painted LEGGINGS' WAISTBAND, torn wherever a top left her middle bare -- under the sports bra, seen in its card
  -- is drawn since 2026-11-15: "A painted bottom, drawn", below.)
- NOT DONE, AND NAMED: the RAGLAN's second colour is ragged
  where its seam runs out under her arm and over the top of her shoulder (there its edge is her arm's skin's own, a
  value a vertex); the polo's and the button-up's collars lie on a closed crew (no opening between the leaves); the
  mock neck's collar is its bound edge alone; a camisole whose top edge is taken lower has no band from its peak to
  its armscye past its limit; the tank's neck opening is the scoop's, with the scoop's chip at its corner at her
  smallest bust.
- **A COLLAR'S SHADOW ENDS BESIDE ITS RIM** (a fault found 2026-12-17 on his polo, fixed, in `main` since v0.9.96;
  `topDetails.ts` `collarRimReach`, the pack's slot 31). A pixel's distance from the neck opening is read off the cut's
  picture, which holds it to `TOP_CUT.range` (30 mm); the polo's and the button-up's collar is 28 mm wide and its shadow reached
  `shadowReach` (8 mm) past it, so where the distance stops at 30 mm the shadow was 84% of its full and never ended: ALL OF BOTH
  SHIRTS MORE THAN 3 CM FROM THE NECK WAS 15% DARKER than its fabric, on her and on him, since v0.9.27. Beside its rim it now
  reaches 1.5 mm (the range less its width, less half a millimetre); beside its points' edges in front `shadowReach` as before.
  Both shirts are their fabric's colour now: a little lighter than they were (pictured for him, before and after, his polo's
  back and his button-up's front). Their cards and style pictures are to be baked again once he has seen it.
  `tests/topDetails.test.ts` ("a collar's shadow ends beside its rim").
- **AN OUTLINE'S ARMHOLE ON HIM** (Joshua, 2026-12-16: "Yes, fix the back and tank"; in `main` since v0.9.96;
  `topCut.ts` `OUTLINE_ROW`, `outlineStretch`). Her armscyes (`ARMSCYES`) end 17.9 cm under her neck joint and the row joining her
  arm's skin to her trunk's ends 18.7 cm under it, so all of that row is in the opening. His arm's skin is told by his arm's
  bones' reach (`MALE_ARM_REACH`) and its row runs down his side to 25.6 and 26.4 cm under his neck joint (MEASURED on his rest
  skin): under the armscye's foot it was covered, and along it the edge was his trunk's distance and his arm's a vertex at a
  time -- his tank's armhole ragged down his side. On a body whose row's foot (`frameArmhole`'s row) is deeper than 8 mm under
  the armscye's own foot by 5 mm more, the armscye is stretched down below its first point until its foot is 8 mm over the
  row's, and the front's limit with it: a deep, men's tank armhole. Hers is as drawn, to the bit (`tests/topOutline.test.ts`:
  her four outlines' stretch 1; a stand-in row 26 cm down stretches the tank's past 20 cm). PICTURED on him (light skin, 1x,
  arms down): his tank from his front three-quarter, side and back, one smooth edge; a corner where the front's limit meets the
  armscye on his chest's side -- HIS TO ROUND NOW (Joshua, 2026-12-17: "Can we make the corner size adjustable?"): ARMHOLE
  CORNER (CM) on every outline top (`topCut.ARMSCYE_CORNER`, `armCornerOf`, `CoverageParams.armCorner`, the side spec's `join`:
  the `smoothMax` rounding of the armscye's drawing into her front's and back's, on the CPU and the shader's `fabricCutSide.w`),
  0.2 to 6 cm, unset 0.5 (`ARMSCYE.join`, as always: every look saved before is as it was). PICTURED on his tank at 0.5, 2, 4 and
  6 cm from his front three-quarter: the corner a curve by 4. FOUND, NOT FIXED, HERS AS WELL: in a T-POSE an outline's armhole is ragged on both
  bodies (its drawings are of her rest shape; pictured, her tank and his) -- picture an outline with the arms down.
- After anything changes an outline, an armscye, a detail or the edge's lines: `tests/topOutline.test.ts`,
  `tests/topDetails.test.ts`, `tests/topCut.test.ts`, `tests/stylePictures.test.ts`; then the room: the four outlines
  from her front, three-quarter, side and back, and the sports bra's and the crop tee's hems at 0%.

## The crop top, the maternity tee and the bandeau, drawn; two tees' hems follow her belly

- **THEIR EDGES ARE DRAWN** (Joshua, 2026-11-23, his pictures on his phone of their painted edges: "For the cropped top,
  it's jagged for some reason. (Fix)"; the maternity tee "had bad edges as well"; "Fix the Bandeau… only fix the ragged
  edges… make it look better", with a picture of a bandeau). Until then all three were paint a value a vertex.
  - THE CROP TOP AND THE MATERNITY TEE are tees whose hem is their own (`top: 'cropTee'`, as the boxy crop tee: level on
    her as she is shaped, no drape under it), in the neck each was painted with: the crop top's a scoop at 0.86 (a crew
    under 0.94 was painted as a scoop, `isScoop`), the maternity tee's a SQUARE at 0.94 (painted, a crew's line level
    across her chest: wide and shallow). A look saved before keeps its numbers and wears that neck (`wornParams`).
  - THE BANDEAU IS A TUBE (`topCut.BANDEAU`, `bandeauArms`, `top: 'bandeau'`; Joshua, 2026-11-24, with his picture of a
    ribbed tube, its arms down over it: "the Bandeau should look the same on top as bottom… it's not even looking… like my
    reference photo"; of an armhole cut under each arm, the hour after: "check the arms?… Think like a mini skirt wrap with
    a top and bottom hem… yours only has a bottom and the side top has like a top cutout…"; 2026-11-23: "Make sure you do
    with arms raise… let it ignore the arm weights and follow body level lines"): strapless, its hem its own. ITS TOP EDGE
    IS LEVEL ALL ROUND HER, under her arms too, at its NECKLINE / TOP EDGE (`topFront` 0.82: 9.4 cm under her neck joint),
    a stitched band inside its top edge and its hem alike (`BANDEAU.band`, 1.5 cm).
    - IN THE ROOM ITS TOP EDGE IS TOLD WHERE HER BONES CARRY EACH POINT AS HER SHAPES AND MORPHS HAVE PUT IT (her raised
      arms' shapes among them: `fabricMorphed`, laid straight after her morphs and before her breath and her soft body,
      whose patch is laid on her first), taken back about her chest's bone (the vertex stage's `vFabricAlong` while
      `fabricCutSide.w` is under 0; `setFabricCutChest`, laid each frame by `layCutArms` with `boneCarry('chest')`). So
      the skin of her armpits, which her arms' bones carry, is in the tube while it is under its level and leaves it as her
      arms lift it over: the edge stays a level line round her body. On the CPU (her paint a value a vertex, the tests) it
      is her rest height. TRIED in her T-pose: her rest place and slip carried by her bones (a tab rose up the front of her
      arm: her raised arms' shapes were left out); and her arm's skin carried out past her trunk's reach (read in the
      vertex stage) put over it too (a notch into her armpit, toothed a triangle at a time).
    - ITS ARMS ARE HERS: nothing of it further out from her middle than HER TRUNK REACHES there (`topCut.frameReach`, laid the
      first time a bandeau asks -- a third of a second on the build machine -- from her trunk's vertices and the places of
      the row of triangles joining her arm's skin to her trunk's that keep any of her trunk's share, spread, taken across
      between the creases of her armpit, evened and 5 mm more: `SIDE_REACH`), read in a picture of her side at her rest
      place, her left's in the cut picture's alpha and her right's in its green. So the tube goes into the creases of her
      armpits and no further: her arm's front and back are bare. Told as a sleeve's end, with no band (`cutEdgeAt`).
    Its sliders as they were (HEM / BELLY 0.56; NECKLINE / TOP EDGE moving front and back together); `topSide` and
    `topBack` are not read by its drawn cut. MEASURED on her (`tests/topOutline.test.ts`): her areolas 18.9 mm under its top
    edge; her trunk 4.8 mm and more inside its edge at her arms; the row's places with any of her trunk's share 2.6 mm and
    more inside it, full list and light (so no edge is drawn along her triangles); her arm's skin 3 cm under her armpit
    all bare. PICTURED in the room 2026-11-24 (light skin, 1x): at 0, 100 and 200% with her arms down from
    her front, three-quarter, side and back, and in her T-pose from the four -- one level line round her, into the creases of
    her armpits, and level through her armpit with her arms raised.
    BEFORE: (2026-11-23) its top edge a line round her body by where a pixel stands round her (her map's `around`, her
    side seam's depth as its picture's middle depth, `fabricCutRound`): his 0.82 over her front, eased from 0.7 round her
    to 19 cm under her neck joint at her side seam and level there all round her back -- the band 13.7 cm deep in front
    and 4 at her sides and back; (2026-11-24) level front and back with an ARMHOLE under each arm 7 mm clear of that row --
    a notch down into each armpit from her three-quarter and her back, "a top cutout"; then her arm's skin in it out to a
    fixed 14.5 cm from her middle -- tabs of it on the backs of her arms (most of that skin faces her front or her back,
    MEASURED by its normals).
- **THE BOXY CROP TEE'S AND THE MATERNITY TEE'S HEM FOLLOW HER BELLY, as the under-belly leggings' waistband does**
  (Joshua, 2026-11-23, his five settings of each on Blaze, pictured; of the maternity tee: "I changed my mind… Yes,
  follow the belly"). `paintTemplates.ts` `BELLY_FOLLOW` (a table of his settings for each following dial, by template:
  `followDials`, `followedValues`), `followedAt(id, …)`, `withDialAt(id, …)`, `withFollow(id, …)`, and FOLLOWS BELLY on
  each. HEM / BELLY: the boxy crop tee 0.29, 0.33, 0.42, 0.53, 0.59; the maternity tee 0.19, 0.12, 0.02, 0.02, 0.02 at
  0, 50, 100, 150 and 200% (GAME TUNING, his). Their NECKLINE and SLEEVE stay where they are set. A follow keeps what a
  slider moved each dial by under the dial's own id (`{ hem: … }`; v0.9.74's waistband's `front` / `back` still read).
  AN OUTFIT THAT SETS ONE OF THOSE DIALS ITSELF -- the grey crop tee's hem (0.42) over his sheet's leggings and under the
  skirts -- keeps the outfit's number at every size, as before; FOLLOWS BELLY puts it on his settings. MEASURED in the
  room (light skin, 1x): the crop tee's HEM / BELLY read 0.29, 0.31, 0.33, 0.38, 0.42, 0.47, 0.53, 0.56, 0.59 at 0 to
  200% by 25s, the maternity tee's 0.19, 0.15, 0.12, 0.07, 0.02 and 0.02 on; one laying (a hem's new cut drawn, her
  paint laid) 64 to 77 ms on the build machine, at most every 250 ms while her belly is dragged.
- After anything changes them: `tests/underBellyFollow.test.ts`, `tests/topOutline.test.ts`, `tests/topCut.test.ts`;
  then the room: the bandeau at 0, 100 and 200% from her front, three-quarter, side and back; the two tees at 0 to 200%.

## A painted shirt's hem, painted

- **A PAINTED SHIRT HAS NO DRAPE: ITS HEM IS PAINTED, A STITCHED BAND INSIDE IT** (Joshua, 2026-11-24, of the henley's
  hem band standing off her bump at 150 to 200%: "instead of trying to make it fit if yours having issues, can we
  instead, add painted edges instead like we did with leggings and shirts sleeves?"; asked whether all of them or the
  henley first: "let's do all for now… we can come back to it later if I want… but we do have the cloth simulation which
  we could freeze as well"). `paintTemplates.PAINTED_SHIRT_DRAPE` is 'off': every drawn top with a LENGTH -- the tees, the
  henley, the polo, the raglan, the wrap, the button-up, the tank, the camisole, the mock neck -- wears no drape's hem
  band (`tunicDrape.ts`, kept for 'band' and 'full'), and its hem is its cut's own edge, drawn for each pixel
  (`FabricCut.skinHem`, the shader's `fabricCutHem` 2).
- **ITS LINE IS THE HIGHER OF TWO, ROUNDED WHERE THEY CROSS** (`fabricMaterial.SKIN_HEM_ROUND`, 2 cm; GAME TUNING):
  level on her as she is shaped (a top's own hem's: her points' movement off her frame, `ownHem`, worked out down past
  it), and ON HER SKIN, at its rest height on the skin it was put on, looked up through her skin's slip PULLED BACK
  through her skin's own stretch (`pulledSlip.ts`), as a drawn bottom's waistband is -- laid while a painted shirt is
  worn whether or not a drawn bottom is (`layLowSlip`). About her hips and her back the two are one; under a big bump
  her skin's goes down with her bump to its underside. MEASURED 2026-11-24 in the room, the henley (light skin):
  - level alone (the boxy crop tee's way): at 150% and 200% a level line across the lower third of her bump, under it
    her leggings' grey;
  - on her skin alone: the skin under her body file's bump goes back up her as her bump goes, and at 0% the hem rose
    over her mound in a U some 5 cm high, her leggings' grey in it;
  - the higher of the two: PICTURED (light skin; the henley at 0, 100, 150 and 200% from her front, three-quarter, side
    and back, and seated at 0 and 200%; a plain tee at 0 and 200%): at 0% level round her, a stitched band inside it; from
    100% her bump covered to its underside, the hem going under it and down round its sides, level round her hips and
    back. Seated, it lies on her lap as paint does.
- **A STITCHED BAND** (`topCut.SHIRT_HEM_BAND`, 20 mm, his sheet's stitched hem; GAME TUNING) inside its hem, in the
  shirt's own fabric a shade darker ALWAYS: a top's EDGING colours its collar and its sleeves' bands, never its hem (a
  raglan's or a ringer's hem is the body's colour; the shader's `fbe`). A template may say its own (`band.hem`): the
  ringer's is none. The tops cut above a LENGTH's reach keep their own: the crop tees none, the sports bra its wide band.
- WHAT WENT WITH THE DRAPE: a painted top to her hips worn over a skirt stood through it in chips at her hips (its
  drape's band, which no skirt was told of: "The skirts", (d)); a painted shirt's paint taken off below the band's edge
  (`HEM_PAINT_ROWS`: "A painted top, drawn"); seated, the drape's front rode up by its fabric's stretch.
- NOT DONE, OFFERED: the maternity tee and the boxy crop tee keep their level hem (his settings on Blaze were set on it):
  at 100% and over, the maternity tee's leaves a strip of what is under it below her bump.
- After anything changes it: `tests/topOutline.test.ts` ("a painted shirt's hem is painted"), `tests/topDetails.test.ts`,
  `tests/bottomCut.test.ts`, `tests/topCut.test.ts`; then the room: the henley and a tee at 0, 100, 150 and 200% from her
  front, three-quarter, side and back, and seated.

## A painted shirt's hem band, of her own skin's points (ON THE SITE SINCE v0.9.95)

- **ON THE SITE SINCE v0.9.95** (Joshua, 2026-12-16, of the pictures with her skin under the span bare: "Looks great now! Good
  to push:)"): the level hem, the band, its span and her bare skin under it.
- **ITS HEM LEVEL TO HER 50% BELLY** (Joshua, 2026-12-15, of the hem on her skin's line at 0%: "keep the bottom edge
  flat/straight as least at lower belly size… from 0-50%, flat bottom edges. It looks weird with a slight upwards crest").
  `fabricMaterial.ts` `SKIN_HEM_BELLY`, `skinHemShare`, `skinHemDistance`, the uniform `fabricCutSkinShare`: a painted
  shirt's hem is the level line alone to her 50% belly, the higher-of-two (on her skin as well) eased in by her 100%. GAME
  TUNING. `tests/topOutline.test.ts` ("a painted shirt's hem is level at her small bellies").
- **A BAND OVER ITS PAINTED HEM, MADE OF HER OWN POINTS** (Joshua, 2026-12-15: "adding our bottom shirt 👚 hems back… but
  make it follow the skins points… was offset (off the body around the belly) when looking at an angle"; "let's add the
  painted hems back"). `hemBand.ts` `HemBand` (the panel's `dressHemBand`): her triangles under the painted band, each point
  hers where her shapes and morphs put it, carried out along her facing by its lift (`tunicDrape.HEM_LIFT_*`), on her
  bones, her springs and her baby's push; its edges drawn for each pixel by the numbers her skin reads, its stitched band
  and seam, and its bottom lit as a hem's fold turning under (`HEM_BAND.roll`, turned by the level line's rise laid with
  each point: told from the pixels' slopes it broke into dashes at her big bellies). Laid again when her shape, weights or
  slips change, at most every 200 ms. The probe's `hemBand({ off, lift, roll, share, span, points })`.
- **ACROSS A GROOVE OF HERS IT SPANS FLAT** (Joshua, of it dipping into the top of her cleft: "Yes, span the groove, but
  need to make sure the front and back look good standing to sitting"; `HEM_SPAN`, the header of `hemBand.ts` has each
  part and why). Where her bones pose her, at each height along the hem (the level line's), the convex outline round her
  cross-section -- a taut band; each point under a side bridging a hollow a centimetre deep and more goes out to it, square
  to it, spread evenly along it, lit as her skin faces at the groove's lips, its weave read where it lies; above its
  stitched band it eases back onto her over 6 cm, drawn on past its band where lifted. Across the groove its hem is the
  level line carried to meet her skin's beside it. Behind her at every size of belly, in front while her hem is level; as
  far as she STANDS (`FabricHooks.standing`, `HEM_SPAN.stand`: all of it standing, none a third of the way down to a seat --
  seated its hem is under her on the seat, and spanned there the hollow between her seat and the stool showed in a patch
  of shade; half-way down her cheeks lean across its rows and it lifted the skin beside her groove in patches). Its
  underside is never drawn (turned-over triangles of its ease showed dark as she sat down).
  - WRONG TURNS ON THE WAY, EACH SEEN IN THE ROOM AND TAKEN OUT: an averaged envelope (it lifted only the groove's floor,
    a centimetre, where her cheeks stand 4 cm further back); lit by its own slope (a white patch over the groove); easing
    off within its band (a crumpled tab at the hem); spanning shallow hollows (seated, it slid into her skin in patches);
    behind her told by the band's middle (at 200% a sling between her thighs); lifted square to her hips' bone (it tilts
    with her bump: its edge in teeth); its hem on her skin's line, its offset smoothed over her skin, or from the
    outline's ends (teeth each time -- THE CAUSE, READ OFF ITS TRIANGLES: picked by the shirt's paint a point, which
    follows her skin's dipping line, the triangles stopped above the hem across the groove, and its edge was their ragged
    end; `HEM_BAND.coverRings` takes them a few rings past). READ THE TRIANGLES BEFORE A FOURTH GUESS.
- MEASURED in the room 2026-12-15/16 (light skin; 1x for readings, 2x for his pictures), the painted henley + leggings: at
  0% standing her cleft at its hem 3.6 cm deep under the outline (the span lifts it 36.6 to 38.5 mm, the bridge flat to a
  millimetre across: laid z -0.198 from cheek to cheek), about 360 of its points lifted at 0% and 400 at 100 and 200%; a lay
  of the span 30 to 45 ms on the build machine (a phone NOT MEASURED), laid again as her bones turn more than about 3
  degrees against her hips; seated none. PICTURED standing at 0, 100 and 200% from behind, below, above and her
  three-quarters, sitting down at 0.6, 1.25, 1.9 and 2.5 s, seated at 0, 100 and 200%, standing up again. The full suite
  passes (249 files, 2741 tests).
- **HER SKIN UNDER THE SPAN IS BARE OF THE SHIRT'S PAINT** (Joshua, 2026-12-16: "Can you remove the painted part under the
  hem? It looks weird with both…"; `hemBand.ts` `bareUnder`, `HemBand.under`; `HEM_SPAN.bare`). Seen from below, her skin
  in the groove under the span was the shirt down to its hem -- a tongue of shirt under the span's own hem. Now where the
  span stands off her by 3 mm her skin shows what she wears under the shirt: laid on her skin as a shirt's drape's "hangs
  clear of her" was (`fabricMaterial.setHang`, the aux attribute's x, the shirt's layer; the panel's `layHang`, while no
  drape is worn), one value a point, the lift over twice the threshold, so the edge is read between her points as the
  lift is. OVER THE SPAN'S EASE 8 MM, from its band's top all of it 1.5 cm up: at 3 mm all over, her bare skin showed in
  specks where the ease runs back onto her (her own roundness stands through it between its points by a few millimetres:
  painted, they had never shown); at 6 mm all over, chips of the shirt under its hem at the groove's lips. MEASURED
  2026-12-16 (light skin, 2x, the henley): 290, 326 and 326 of her points bare at 0, 100 and 200%, none seated; PICTURED
  standing at 0, 100 and 200% from below, behind and her three-quarter and sitting down at 0.6 and 1.25 s -- no tongue,
  no speck (blue in the shirt counted: none, but 3 pixels at 200% from her three-quarter), no chip. The probe's
  `hemBand({ bare })` switches it, `hemBand().hang` says what is laid. The full suite passes (249 files, 2745 tests).
- NOT DONE: walking is laid again at most five times a second (the span is her pose's); other painted tops than the
  henley not looked at; the light skin alone looked at.
- After anything changes it: `tests/hemBandSpan.test.ts`, `tests/topOutline.test.ts`, `tests/topDetails.test.ts`; then the
  room: the henley standing at 0, 100 and 200% close on her cleft from behind and below, seated, and sitting down.

## Breezy: a stocking's slanted top, a tee's armhole and side straps (HANDED TO GDM's AGENT, unfinished, on `claude-work`)

- **HANDED OVER** (Joshua, 2026-12-08, 15:40: "hold off on doing clothing, let me have the GDM agent do it instead for the
  game like the other outfits, and I will keep your work only on CCBS features… It can read your branch and take over").
  The lead does no more clothing here. OFF ON THE SITE SINCE v0.9.94 (it went to `main` with the accents, his "Push what you
  have"): the armhole, the side straps and the slanted top are drawn and offered in the work preview alone
  (`paintTemplates.BREEZY_WIP`, as `GAME_PARKED_ON`; the bake room's BREEZY there alone); on the site a tee at SLEEVE's least
  is as v0.9.93 had it. A drawn tee's NECKLINE to a turtleneck is on (his space outfits wear it). WHERE IT WAS LEFT (all on `claude-work`, none of it on `main`, none shown to him
  in the room but the first straps picture):
  - THE ARMHOLE, REWORKED THE SAME EVENING and NOT YET SEEN IN THE ROOM: its foot a level about her chest as she moves
    (`TEE_ARMHOLE`, `armholeLimb`, `fabricCutReach`), her side and her arm told apart under it by her trunk's reach. The
    CPU's tests pass (`tests/teeArmhole.test.ts`); the shader has it formula for formula, compiled by the tests, never drawn.
    His phone's bake of the build before (296651c) showed the cutout eating her side to a flap at the hem and a faint line
    round her upper arm; the lead's room pictures of the next try (her foot on her rest skin, dd1e25b) showed teeth under
    her raised arm and a patch of her back's fold on her arm.
  - THE STRAPS: drawn in the room at 55 degrees round her (pictured for him). He: "they don't cross the belly… it stays on
    the side" -- read as: his reference's straps stay on her sides down to her bikini at her hips, and these went in under
    her bump. Begun: an angle at the hem and another at the foot (`TopStraps.phiLow`, `StrapParams.roundLow`,
    `SIDE_STRAPS.roundLow`), on the CPU alone -- THE SHADER STILL DRAWS ONE ANGLE (`fabricCutStrap.x`), the same as the CPU
    while the two are equal (the default, 55). SKETCHED on her body file and not yet put in: 50 degrees at the hem, 75 at
    the foot, down to 4.5 cm over her hip joints -- on her sides to the bikini at her hips, as his reference has them.
    To finish: the second angle in the shader and a slider for it, then the defaults.

- **HIS BREEZY** (`docs/reference/gdm-outfits/03-breezy-*`: his character, his notes, his picture of her in the room; the
  reference `03-latched-bikini-harness-and-thigh-boots.png`). Joshua, 2026-12-08, of what is left: "need to do the side
  belt/strap connector, adjust the leggings slanted shape, and colors/textures"; "Yes, also fix the edges around the arms
  and make sure straight down and straight out (90°) looks good and doesn't show ragged edges". NOT DONE: the colours, the
  arched hem (asked), her outfit on the menu. HIS PHONE BAKES HER: the bake room's BREEZY (`bakeCases.ts` `BREEZY_CASES`:
  her paint as he set it and the straps, 100% arms down and out, 0% and 200%), 10 s there (his report, 2026-12-08).
- **SLANT · OUTSIDE HIGHER** on legwear (`paintTemplates.ts` `legSlant`, the dial `legSlant`; `bottomCut.ts` `LEG_SLANT`,
  `legSlantOf`, `LowSpec.topOpen`): its top a curve round the thigh through four heights, as his briefs' leg opening is
  (`legOpenOf`) -- at 1 the outside 0.10 of her leg higher than LEG TOP, behind 0.06 higher, in front 0.04 lower, inside
  0.12 lower (GAME TUNING off his reference), LEG TOP their mean; 0 (and a look saved before) the flat ring it was. Its way
  round read at the rest place, how far down as posed (a flat top's measure). In the shader it rides in the layer's
  opening numbers (legwear has no leg's end to shape), `fabricLowLeg.w` saying so. PICTURED 2026-12-08 (light skin, 1x,
  her 100%): 0 and 1 from her front, side and back. `tests/bottomCut.test.ts` ("legwear's top slanted").
- **A SLEEVELESS TEE'S ARMHOLE, A ROUNDED CUTOUT** (`topCut.ts` `TEE_ARMHOLE`, `armholeAt`, `armholeArm`, `armholeSized`;
  ARMHOLE · NO SLEEVE, `armOpening`; the shader's `fabricCutAt` where `fabricCutSide.w` is 0 and `fabricCutStart.z` over
  0). A sleeve cut short of her armpit -- SLEEVE at its least is none -- ended where the one row of her triangles joining
  her arm's skin to her trunk's mixed its sleeve's distance with its hem's: ragged over her shoulder and into her armpit,
  on every drawn tee (his screenshot, 2026-12-04). Now, seen from her side at her rest place, a U round that row (open
  above), and of it what lies further out from her middle than a gate (past her shoulder joint at its top, inside her
  armpit at its foot) is the opening; her trunk's skin and her arm's alike take that edge. TRIED FIRST the same day and
  taken out (his marks: "it should be a rounded cutout and also; no paint under the arms"): her arm's skin covered as far
  out as her trunk reaches (the bandeau's `frameReach`) -- a grey wedge on the underside of her raised arm. Its SIZE
  (0..1) moves its gate over her shoulder and its foot; a drawn tee takes the turtleneck (`takesTurtleneck`).
  - ITS FOOT AT HER ARMPIT (his phone's pictures, her side under her arm cut away to a flap at her hem: "her arm sleeve looks
    off/missing"; asked whether that was it: "Yes, 1"): at its smallest 2 cm over the row's lowest place -- MEASURED on her
    as the room maps her arm (`BodyMap.arm`): that row runs down the crease between her arm and her side to 18.7 cm under
    her neck joint, her armpit's hollow is 16.6 to 17.6; the foot was 18.3 (the oblong grown to hold all the row) and his
    crop top's hem is 19.4. Now 16.7, her side under it covered down to the hem. What of the row is outside the oblong
    (the crease) is covered on her arm's skin as on her trunk's: her arm's skin outside it covered out to `below` (the
    row's places there and `clear` more) and down to the row's foot, bare further (MEASURED: 253 of her arm's points, in
    the crease; none of the row where the mix of her two skins changes the cut).
  - NO LINE ROUND HER UPPER ARM (his pictures, the same evening): her arm's skin was told as the oblong less the hole, which
    is nothing on both sides of the oblong's rim beyond the gate, and the edge's antialiasing drew a faint line there. Past
    `below` it is kept `apart` (6 mm) inside the rim (`tests/teeArmhole.test.ts`: none of her arm's points by the rim
    within 3 mm of an edge).
- **SIDE STRAPS** on a crop top (`topCut.ts` `SIDE_STRAPS`, `strapsOn`, `strapAt`, `TopCutSpec.straps`; `paintTemplates.ts`
  `CoverageParams.straps`, the dials SIDE STRAPS · WIDTH (CM) -- 0 none, the default -- · ROUND HER (°), · DOWN TO (CM OVER
  HER HIPS), `takesStraps`; the shader's `fabricCutStrapAt`, `fabricCutStrap`, `fabricCutStrapAxis`). Joshua: "the side
  belt/strap connector"; 2026-12-04: "have a strap between the top and the bottom". One each side of her, part of the top's
  layer and its fabric: the skin within half its width (round her, along her) of a line at one angle round her from her
  front, laid round her spine's line (`TopFrame.spine`, her neck joint to the middle of her hip joints) carried 8 cm ahead
  into the middle of her trunk; from 2 cm over the hem down. 3 cm, 55 degrees, down to 3 cm under her hip joints (MEASURED
  off his reference's front view: the strap 0.82 of the way out to her side at its hem and at her hips alike; on her body
  file at her 100%: her athletic bikini bottom's waistband under the strap 2.2 cm under her hip joints -- the strap goes
  down the side of her bump and in under it; round her spine itself it ran down her side behind her bump). Read where her
  skin was put on (her pulled slip, `pulledSlip.ts`, laid while straps are worn as for a painted shirt's hem): it stays on
  the skin it was laid on as her belly grows. `tests/sideStraps.test.ts`. NOT YET PICTURED AT 0% AND 200% (his bake).
- After anything changes them: `tests/teeArmhole.test.ts`, `tests/sideStraps.test.ts`, `tests/bottomCut.test.ts`,
  `tests/topCut.test.ts`, `tests/topOutline.test.ts`, `tests/topDetails.test.ts`; then his phone's BREEZY bake, or the
  room: the crop top at SLEEVE's least with her arms down (STAND, ARMS 0) and out (T-POSE), from her front and back
  three-quarter, close on her shoulder and under her arm, and the straps at 0, 100 and 200%.

## The cloth tops

- **Ten of the painted tops as the cloth tee, ADDED beside them** (Joshua, 2026-11-16: "Can we instead convert all the
  painted tops to the cloth sim ones? We have a few sliders already to help with that"; "Just add, don't replace. Just
  the 10 is fine"). `sarahLabTool.ts` `CLOTH_TOPS`: the procedural tee (`garment/`) at ten settings of the sliders it
  has -- crew, U, V and scoop necks, sleeveless, cap, three-quarter and long sleeves, a crop and a tunic -- each
  `cloth <top> + leggings` in `OUTFITS`, put after everything there was (no outfit has moved), each in its painted
  twin's colour with its card's picture. An outfit sets its tee's own settings by `BuiltInOutfit.cut`
  (`adoptGarment`); TEE DEFAULTS still gives the approved tee. Nothing new is cut or sewn.
- The sleeveless and the cap sleeve are SET-IN: MEASURED in the room on the base model, a raglan cut off at her
  shoulder leaves its armhole open down her side; a set-in's lies round her arm, and is still deep seen from her side.
- MEASURED in the room 2026-11-16 (the light skin, the base model at 0%): each of the ten put on from its card and
  pictured from her front three-quarter and her back; no error on the page.
- NOT DONE, AND WHY THEY STAY PAINTED ALONE: a square neck (the tee's neckline runs from a U to a V); a second colour
  for bands (the ringer, the raglan's sleeves); plackets, buttons, pockets and collars; a mock neck; a wrap; and the
  sports bra and the camisole, which are skin-tight. Every cloth top is simulated each frame; a painted one is free.
- The card bake waits for a cloth tee to be tailored, eased on and let hang (`bakeOutfitPictures`).
- NEXT, NOT BEGUN (he is to say when): skirts as paint and cloth together -- `docs/reference/README.md` has what he
  asked of them.

## The skirts (paint and cloth together): the pilot

- **2026-12-03: EVERY SKIRT BUT THE PENCIL OFF THE MENU, THE TEE RIDES THE SKIRT, AND ITS TOP IS LATCHED AT HER HIPS.**
  - OFF THE MENU while they are fixed (Joshua: "hide all the other skirts while we fix it, leave the pencil skirt"):
    `sarahLabTool.ts` `OUTFITS_OFF_MENU`, `onMenu`, `menuOutfits` -- the A-line, mini and maxi and the three tee + skirt
    outfits are not on the cards nor stepped by OUTFIT, and are still OFFERED (a save in one opens in it). `TEE_PENCIL`:
    the cloth tee over the pencil skirt, put after everything there was.
  - THE CLOTH TEE OVER A SKIRT RIDES IT, AND NONE OF THE SKIRT IS HIDDEN (his: "the cloth shirt was above the skirts at one
    point which looked fine… not sure why you chose to hide it… that's not how it works"; of it riding: "the shirt looks
    fine as it can lay over like that"): the tee's floors raised over the skirt AS DRAWN (`raiseOver`), the skirt stepped
    first. The hiding of 2026-11-17 (`holdInside`, `besideCloth`, below) is the probe's `teeOverSkirt(false)`. MEASURED on
    his device (the bake room, 2026-12-03): the skirt through the tee, 66 points and 22.6 mm at the most with the hiding,
    0 to 6 points and 7.4 mm riding, over the pencil, the mini, the A-line and the maxi at 0, 100 and 200%, walking and seated.
  - ITS TOP IS LATCHED AT HER HIPS (his: "All skirts should be a straight line all around… not bow up… try only the side
    hip points… and not front and back… then, don't have to worry about trying to link or not link front and back to
    different poses"; with a picture of a bikini latched at each hip, `docs/reference/gdm-outfits/03-…`: "that bottom
    would be like the top of the skirt and it would be held on at the sides"). `skirtDraft.ts` `SKIRT_LATCH`,
    `latchedHeights`, `latchShare`: the latches where the under-belly waistband's line crosses her sides; IN FRONT one
    straight line (seen from her side) down from them, as steep as it needs to stay at or under that line over all of
    her front; BEHIND one straight line level with them (`backDrop` 0); each column's point found ON those lines at her
    own reach there (`ringReach`: the line's reach on the line, her skin's 3 cm and more under it). `clothSkirt.ts`
    `holdTop`: the ring's places carried WHOLE BY HER PELVIS each frame, not each by its own spot of her skin. HELD AT is
    LEFT and RIGHT alone (each holds its half). The 8-anchor smoothing of the same morning is gone with it.
    MEASURED on her body file (`tests/skirtLine.test.ts`), cm over her hip joints, front / side / back: at 0% 4.3, 10.8,
    10.8 (the line's 4.7, 10.9, 16.5); at 100% -2.4, 10.3, 10.3 (-1.8, 10.4, 16.5); at 200% -4.5, 9.3, 9.3 (-4.1, 9.4,
    16.6); seen from her side straight to 1.5 mm; never inside her skin under the line; at 200% tucked under her belly in
    20 of its front columns, where the line itself is in 25. Seated on his device before it (8 anchors): its edge 1.2 mm
    wavy on the mean, 2.9 at the most; held spot by spot 2.7 and 9.8, in a U at her back.
  - SEEN ON HIS DEVICE (his bake report of 2026-12-03): "Looks good"; seated in the pencil, her skin through it, and in a
    few pictures her underwear over its top.
  - ITS BACK HANGS LOOSE FROM ITS RING (his, of his phone's pictures of the site seated, its top at her back dragged down
    in a jagged dip: "just fix the back part and let it be loose so it can span the gap without distortion… I like the
    side, front, and everything is good… just the back… why make it more complicated than it needs to be").
    `clothSkirt.ts` `SKIRT_BACK`, `backShares`, `holdTop`: behind her (all of it within 50 degrees of her back's middle,
    none past 90) her places under the latched ring are carried by her pelvis as the ring is, by less the further under it
    (none by 20 cm), and put out of her by her skin (`outOfHer`). Seated, her seat's skin slides some 11 cm down her:
    held by her skin the ring went down with it in a U; held by her pelvis alone the run from the ring to the first row
    (12.3 cm under it seated, 2 cm standing) went straight through her seat, her skin through it in two patches; carried
    to 4 cm and none by 14, its rows were 5 cm apart where it eased off and her seat showed in specks there. MEASURED in
    the room 2026-12-03 (light skin, 1x, the pencil under a painted crop tee): seated at 0, 100 and 200% from her back, at
    0 and 100% from her back three-quarter, standing and in two moments of a stride from her back -- its top straight
    behind her, none of her through it. The probe's `skirtBack({ full, none, back, off })`. `tests/skirtBack.test.ts`.
  - A BELT OVER ITS TOP (a solid band an inch tall, held as its ring is: his, the same morning, "more like a belt (like in
    GDM)") was built and TAKEN OUT ("why make it more complicated"): git has it (5c5d3b5, 7c70605).
  - FOUND (shown to him, his: "Did you fix the skin coming through the skirt?"): seated at 100 and 200%, in front of her
    side under her belly, a gap in its top with her underwear in it -- the latched ring there lay up to 4 mm inside her
    hip (MEASURED), and its rows stood up to 3 cm over it. Fixed by its waist cord (next).
  - ITS TOP IS A WAIST CORD (his: "skirts have elastic bands at the top so it stays pretty consistent all around and the
    top doesn't fold over… add a 0.5mm round cord along the top of the skirt and actually make it like a real skirt and
    you can adjust how tight or loose to set it, but the default is just enough to stop it from falling… automatically
    sit and fall like above her hip bone, and her hips would naturally hold it in place"; of drawing it: "1mm would be big
    enough and not visible…. The best is to somehow wrap the top fabric around it… but it can be faked").
    `skirt/waistCord.ts` `WaistCord`, `SKIRT_CORD`; `clothSkirt.ts` `stepCord`, `holdTop`, `layCord`. A latched skirt's
    ring is where its cord lies: an elastic loop, a point a column (each kept to its own way round her), simulated in her
    pelvis's rest frame -- gravity, its elastic taken back as ONE (a frictionless cord is as taut all along; taken back
    segment by segment a cord let go at its own length fell 15 cm), her skin pushing it out (the nearest of her under the
    ring's points last frame, `outOfHer`'s), HER SKIN HOLDING IT by how hard it presses (`friction`: frictionless, it slid
    6 cm down her front standing at 0%, MEASURED), smooth along itself (`even`), and never more than 2 cm under where it
    starts, 1 cm over it or 3 cm further out (seated at 100 and 200% her thighs and bump caught it and carried it off
    otherwise, MEASURED). IT STARTS ON A SMOOTH LINE ROUND HER (his: "It looks a little pointed and not like at 0% belly…
    sits a few cm too low with the bigger belly"): the ring's heights as cut evened round the loop (`startEven`), never
    higher than cut -- the latch's two straight runs met at her hips in a corner, and with a bump it slid to a 4 cm limit
    keeping it. THEN UP TO 3 CM HIGHER (his: "It's falling too low in the front… the whole thing should probably start
    about 3cm higher so it will fall and hold properly"; `SKIRT_CORD.startUp`): each column as far up as that where HER
    SKIN'S OWN REACH there (`CordOutline.skin`, `measure.ts` `trunkReachRound`: her outline at her 200% spans from her bump
    to her hips) is no further out than the cord as cut, the raises evened round the loop within each column's own, each
    point laid on her outline there (never further out than cut, never nearer her skin than 2 mm), so its own length is
    her girth there and her hips hold it. MEASURED on her body file: at 0% 2.85 cm higher in front and 3 behind; at 100%
    0.6 in front (her bump's underside) and 3 at her sides and back; at 200% none in front, 1 to 2.5 at her sides, 3 behind.
    MEASURED in the room (light skin, 1x, the pencil under a painted crop tee), where it rests against the ring as cut,
    front / side / back: standing at 0% +1.1, +1.4, +3.2 cm (it was -2 all round; its front slid 1.9 from where it started,
    its back none); at 100% -2.0, +1.0, +1.0 (the room's shape gives its front no room under her bump; it slid its full 2 cm
    all round); at 200% -0.9, +1.1, +2.6 (her back holds it, 4 mm under where it started); seated at 100% -0.1, +1.0, +2.3,
    lying 16% longer than its own; seated at 200% +1.0, +1.1, +1.7. ITS FRONT 4 CM UP, ONTO HER BUMP WHERE ITS MIDDLE CAN CLIMB IT
    (his, of 100% from her front, "it shows a little too much… raise only front up about 4cm at start and see if that
    works after it falls down before changing any tightness"; `SKIRT_CORD.front`, `frontShare`): within 30 degrees of her
    front's middle 4 cm and none past 70 (eased to the 3 cm round her), up onto her skin no more than 4.5 cm further out
    than cut and where it leans out no more than 3 cm a cm up -- and only where her front's middle can climb so (at her
    200% the underside of her bump is 12 cm out 1 cm up: none of the front climbs, the line as it was; climbed at her
    front's sides alone it bowed up round her bump, and ended at 50 degrees a dip of 2 cm stood at her 100% between the
    front's 4 and her sides' 3). MEASURED on her body file: at 0% and 100% its front starts 4.0 cm up (at 100% 4.6 cm
    further out, on her bump), at 200% where it was; no corner over 1.3 mm. MEASURED in the room (light skin, 1x, the
    pencil under a painted crop tee, standing at 100%): her belly brought up from 0%, its front's middle starts 3.5 cm up
    and rests 1.8 over its cut (it was 2 under), no gap under her bump; brought DOWN from 200%, the skirt is cut 122.2 cm
    round where from 0% it is 111.6 (116.7 on an earlier run from 200%), its middle starts 1.3 up and rests 0.7 under --
    a smaller dip in the middle of its front (FOUND; Joshua, 2026-12-03: "Leave it for now"). At 0% its front rests 2.1
    over its cut (1.1 before; his: "1cm is not noticeable and realistic as it does shift around a little bit"). PASSED
    (his, of the three at 100%: "Looks good to me"). WHAT IT COLLIDES WITH (his: "what does the collision mask look like?"; the probe's `skirtCordPicture`,
    drawn by `scripts/room/`-style plots): the one nearest point of her skin under each of its 72 points, 2 mm off it --
    at 200% its front lies in the corner under her bump, its back spans the hollow of her lower back. TRIED AND NOT THE
    DEFAULT (`SKIRT_CORD.collide` 'outline', `cordOutline`): her outline at its height and her skin facing up, started in
    the crease under her bump -- on her body file it started with a 10 cm step at her hips (`tests/waistCordOnHer.test.ts`). At TIGHTNESS 50% (the default) it is 2% shorter than the ring as cut (`grip`): looser slides
    lower, tighter grips harder (`slack` 6% either way). The sheet's places within 10 cm under it follow it (`follow`).
    Drawn as the skirt's top wrapped round it: a tube 1 mm across in the skirt's colour (`casing`). Kept with a save
    (`SkirtSettings.tight`). The jump check, with a cord, is by where the ring was cut (the cord sliding on her is no jump).
    The probe's `skirtCord(tight, fall)`.
  - LET IT FALL (his: "Loose should allow it to fall off completely… but like, only if you allow it (a toggle or
    button)… so like in games where they have a bikini under their outfits, the skirt can drop"): a button in its panel
    (and PUT IT BACK ON). Its cord let out to `fallLength` of its own, her skin's hold and its limits off, the whole sheet
    following it down, nothing through the floor; put back, laid on her afresh. A game's moment: not kept with her. A
    pose changed while it lies on the floor lays it on her again (NOT DONE). Taking a top off: his "another later task".
  - MEASURED in the room 2026-12-03 (light skin, 1x, the pencil under a painted crop tee, no bikini bottom -- his: "render
    without the bottoms to get the exact look"): standing at 0% its top a smooth curve under her lower belly in front
    (3.0 cm under its cut), 2.7 at her sides, level behind; seated at 0, 100 and 200% none of her through it and no gap at
    her hip, its back smooth; standing at 100 and 200% at its 4 cm limit, dipping under her bump in front; walking at 200%
    from her back clean; let fall, on the floor round her feet in a second, and back on her.
    Then (the smooth start and the 2 cm limit): standing at 0% a smooth curve, a fold down the front of her left thigh
    (NOT LOOKED INTO); standing at 100 and 200% a smooth curve round her and under her bump, a small flap under it in front
    at 100%; seated at 100 and 200% a small ragged flap at the top by her hip (NOT FIXED).
- **NO PAINT UNDER A SKIRT BUT HER UNDERWEAR -- THE SHEET IS THE SKIRT, A SHELL ROUND HER** (Joshua, 2026-11-17: "I would do
  0% fit for the pencil skirt. Did you remove all the paint under the skirts? That would allow more flexibility for
  undergarments or none for birth, etc…"; "basically create a shell around the body as the skirt"; 2026-11-19: "maybe for
  all skirts add the Athletic Bikini 👙 Bottom… so she has underwear but can be removed if wanted later"). WHAT IS
  WRITTEN BELOW OF A SKIRT'S PAINTED PART ("a short painted on her", "ITS PAINTED PART IS THE UNDER-BELLY LEGGINGS CUT
  SHORT", "ITS PAINTED PART'S LEGS", `paintedLegs`, `SKIRT_PAINT`, `setDial`, `laySkirtPaint`, `skirtPaint`,
  `SKIRT_UNDER_LEGS`) IS v0.9.44's AND TAKEN OUT; the pencil's FIT is answered: 0.
  - THE SEVEN OUTFITS (`sarahLabTool.ts` `SKIRTS`, `TEE_SKIRTS`) wear HER ATHLETIC BIKINI BOTTOM under the skirt
    (`skirtUnderwear`: its edging and its fill, two paint layers a piece in the Outfit tab takes off) IN THE SKIRT'S OWN
    COLOUR (his, the same day: "match by default the color of the panties to the skirt, but like with top and bottom or the
    edgings, you can change if you want"): the skirt's tint of the ATHLETIC knit, each piece's fabric his to change -- the four skirts with the grey crop tee over it, the three with the cloth tee nothing else painted -- and
    say the skirt's colour themselves (`BuiltInOutfit.skirtTint`, a tint of the ATHLETIC knit; `syncSkirt`). THE PENCIL IS
    `fit: 0`. `SKIRT_UNDER_BAND` stays as the STYLE whose waistband line a low ring is laid on (`fabricPanel.hoopOn`), worn
    or not. A look saved in a skirt before keeps the short it was saved with.
  - HER BIKINI BOTTOM'S BACK SQUATTING (his: "the ABB shape changes and has rough edges when sitting or like squatting…
    Mainly it's the back end that changes and gets jagged edges… front is sides seem to be okay"). A designed bottom is
    looked up through her slip; in SQUAT and RECLINE her birth poses' smoothing of her skin (`BIRTH_NORMALS_FIELD`) slides
    her skin's points along her as well, and behind her a garment rode that slide into teeth. Now a garment rides that
    smoothing IN FRONT of her and takes its slide off BEHIND her (`SarahLabScene.ts` `GROIN_RIDE`: from 3 cm behind the
    middle of her opening, all of it by 8 cm; the panel's `poseRide` hook) -- taken off everywhere, black spikes stood
    beside its front panel. MEASURED in the room: SQUAT from her front, back and three-quarter and RECLINE from her front and
    side, one smooth line round each leg.
  - IN SQUAT AND RECLINE A SKIRT RIDES UP (his: "recline and squat would naturally make them sit about mid pelvis to just
    below the belly line because it would ride up the thighs in real life"): it is cut at LENGTH 0, where her legs part
    (`SKIRT_RIDES_UP`), and cut again as she goes into those poses and out of them (a change of pose that does not cross
    that line lays it afresh as before). Its settings are not moved: STAND gives back its length. MEASURED in the room
    (light skin, 1x, 0%): the pencil, the A-line and the maxi a band round her hips in both (hem 80.6 cm from the floor
    standing up out of it), their lengths again standing. Points under her skin, SQUAT: the pencil 77 (11.2 mm at the
    most), the A-line 70 (26.4), the maxi 37 (26) -- where her thighs fold up against her belly; RECLINE 0, 1 and 10.
    Pictured: no patch of her skin through it from her front, back or side.
  - ON HER (FIT 0) HER SKIN IS THE SHEET'S FLOOR AS WELL (`clothSkirt.ts` `outOfHer`, for `only` too: her places' own slots,
    walked again in the same frame). With no paint and no floor, MEASURED in the room in a stride: 157 to 163 of the pencil's
    2,160 points under her skin, 8.8 to 9.3 mm, her thigh through the skirt.
  - AND IT IS TAUT ACROSS HER CREASES (`tautColumns`, `SHEET_TAUT`: its comment has the why). Without it, a crescent of her
    skin 6 to 8 cm long under the seat of her rear leg, from her back, in two strides of four: the sheet went into the fold,
    behind the lip of skin over it -- no point of it under her skin. `skirtParts(capsules, skin, floor, taut)` switches each.
  - MEASURED in the room (light skin, 1x, her belly at 0%, the pencil at FIT 0, no paint; walking with the clock held at a
    thirtieth, six moments 0.2 s apart): points under her skin standing none; striding none, one (a point of a span between
    her thighs, row 12 column 70, 35.9 mm), none, none, none, none; seated one, 1.1 mm. NO PATCH OF HER SKIN ENCLOSED BY THE
    SKIRT in any of eighteen pictures (standing from three sides, the six moments from her back and her front, seated from
    three: `scripts/room/holes.py`). Her skin 3.4 to 7.6 ms a frame, the "cloth" 0.6 to 1.6 (none is stepped). The pencil at
    FIT 0 standing at six LENGTHs from 0 to 1, its hem 80.6 to 6.0 cm from the floor: clean. 2026-11-19, with her bikini
    bottom under them: the four skirts standing, the three with the cloth tee from her three-quarter and her back, the
    pencil and the A-line at 100 and 200% from her side and her back: clean.
  - TWO WRONG READINGS OF MINE, EACH CAUGHT BEFORE A CURE WAS BUILT (the lesson a third and fourth time: READ THE POINTS):
    (1) "a band of her skin over the stool, seated, from her back" is the sheet's OWN underside, lit warm by the room's
    `under` light, seen through the gap between the back of her seat and the stool -- drawn flat with the stool hidden (the
    `sheet` probe hides it: from her back, from 10 degrees above and from below) there is no skin, and a z-buffer of the
    sheet's points and her skin's has none either (`scripts/room/seen.py`, `seen2.py`); (2) the "crescent still there" under
    her seat in one stride is the sheet's fold, a dark grey (30, 30, 30), not skin.
  - FOUND, NOT FIXED: (a) ONE POINT THROWN OUT OF THE SHEET in one moment of six: row 25 column 36, between her calves at her
    back, put 51.8 mm out by `sheetOutOfSkin` (a point of a span: her skin's walk had lost its place -- the far side of a
    calf), a dent by its hem from her back; and in strides the points at the backs of her knees (row 25, columns 31, 32 and
    40) stand 12 to 22 mm off their four neighbours' mean, where standing none is over 8.4 (`scripts/room/rough.py`).
    PLANNED, NOT WRITTEN: at the end of `outOfHer`, a point further than 12 mm from its neighbours' mean brought back (to
    12 squared over its distance; the hem by its two side neighbours). (b) THE RING'S TOP EDGE WAVERS SEATED, 1 to 8 mm, at
    the small of her back (its heights there 78.4, 77.9, 78.6, 77.8 cm; standing it is smooth; on her full skin as well, and
    with each of her pose's fields switched off in turn). PLANNED: the drawn ring evened along itself, shrink-free (two
    rounds of 0.5 and -0.53). (c) `SHEET_TAUT.most` (3 cm) is reached in two strides of six and seated. (d) (GONE 2026-11-24 with a painted shirt's drape: "A painted shirt's hem, painted") A PAINTED TOP TO
    HER HIPS worn over a skirt: its hem band stands through the skirt in chips at her hips (a painted top's hem is its
    drape's band, which no skirt is told of). (e) Her shoes through the maxi's hem (below). (f) The points under her skin
    squatting (above).
  - NOT LOOKED AT YET WITHOUT PAINT: the pencil half-way (FIT 0.5) walking; the A-line, the mini and the maxi walking.
  - THE LEAD'S ROOM DRIVER AND ITS READERS ARE KEPT IN `scripts/room/` (they were a session's scratch files, and their paths
    are that session's: set `S` and the repo's path): `room.mjs` opens the built room once and runs posted scripts against
    that one page ("One preview, one page"), `pre.js` its helpers, `n3.js` a batch as an example; `inside*.py` a sheet's
    points against her skin, `seen.py` / `seen2.py` what is seen from a side (flat, or by a camera with the stool),
    `holes.py` not-skirt patches inside a skirt in a picture, `rough.py` where a sheet is rough, `grid.py` / `sheet.py`
    pictures side by side.
- **A skirt is a short painted on her and one sheet of cloth hung from just under its waistband** (Joshua, 2026-11-16:
  "a combination of paint and cloth for like skirts, etc… that are loose and flowing"; "have the top of the skirt above
  or below the belly, with adjustable length all the way down to the ground and you can select how tight/close it is
  to the body"; "the top is either one or the other, but both can reach the floor length"). `skirt/skirtDraft.ts`
  (pure) drafts it round her rest shape as she is built (below: cut for her as she is) from his three numbers (and FIT, his fourth: below) -- TOP (`over` / `under`: the ring's
  heights -- OVER in the crease at the base of her breasts, his, 2026-11-17: "the high skirt point is too low, it should
  basically sit at the base of the breasts at that crease" (MEASURED on her body file: the crease is 0.61 to 0.64 of her
  trunk; the painted band's top is 0.63, `SKIRT_OVER_BAND`, the ring 0.61 in front, and the crop tee ends 0.03 under the
  band's top, under it -- ended at it, a sliver of her skin showed); UNDER on the under-belly leggings' own line: below), LENGTH (0 where her
  legs part, 1 the floor, a level hem: his drawing, below) and FLARE (0 a tube that falls from the widest of her, 1 a full skirt): a ring just off her and
  under it a surface that never comes back in toward her (her dress form, which spans her legs) and opens by FLARE's
  angle. `clothSkirt.ts` wears it: bound to her skin (`garment/bind.ts`), her skin its floor (`clothSkin.ts`), moved by
  the room's cloth (`clothSim.ts`). Four outfits wear one (`sarahLabTool.ts` `SKIRTS`, `BuiltInOutfit.skirt`), put
  after everything there was: an A-line and a maxi over her belly, a mini and a pencil under it, each over
  `shortsAthletic` in its colour and the grey crop tee (all four under her belly since 2026-11-17, over the under-belly
  leggings cut short: below). The probe's `skirt({ top, length, flare })` puts any on.
- WHAT WAS LEARNED MAKING IT STAND (all MEASURED 2026-11-16, in the room and off it):
  - A COLUMN HANGS FROM ITS OWN RING POINT AS HER SKIN HAS IT. Laid whole by her pelvis, the row under the ring began
    centimetres from the ring (her spine carries her waist too); the strain limit closed that in one substep and the
    whip threw a floor-length hem up round her waist in a quarter of a second.
  - HOW STIFF AND HOW LONG: a cone of 72 columns hung from its ring with nothing under it comes to rest at 30 rows with
    `bendCompliance` 2e-4 and never does at 4e-5, nor at 54 rows 2 cm apart short of 1e-2. So no skirt has more than
    `SKIRT_CUT.mostRows` (30): a long one's rows are further apart.
  - HER SKIN UNDER A POINT THAT HANGS OFF HER FACES THE POINT (`ClothSkirt.floors`): the sim's floor is a half-space by
    the nearest triangle's own facing, right for cloth lying on her and wrong a hand off her, where the nearest of
    her is an edge of her.
  - HER LEGS ARE CAPSULES ABOUT THEIR OWN SIZE (`SKIRT_BODY`), since her skin's walk is local; and what she sits on is one.
  - NO POINT FASTER THAN `SKIRT_FASTEST` (1.6 m/s), gravity one and a half times, damped 6 a second (his: "Try setting
    gravity about 1.5x, and maybe keep it more stiff to help with a lot of the flapping around"): a stride threw the hem
    over her hips.
- MEASURED in the room (the light skin, 1x, no error on the page): the four standing from her three-quarter and her
  back at 0%; the A-line walking and seated; the A-line, the mini and the maxi at 100%. About 5 ms of her skin and 4 ms
  of cloth a frame on the build machine (2,160 to 2,304 points).
- **WORN WITH THE CLOTH TEE: ONE CLOTH OVER THE OTHER, 3 MM APART** (Joshua, 2026-11-16: "an option for a high waisted
  skirt to be above or under the shirt, while under the belly is always under the shirt"; "I would add collisions…
  shirt to skirt with it to know which way to offset by maybe 3mm spacing between cloths"). `SkirtSettings.tucked`
  (an under-belly skirt: always false) says which is outside, so nothing is searched both ways (`clothLayers.ts`): the
  OUTER cloth's floors on her skin are raised to the inner cloth's height off her there and 3 mm more; the inner cloth
  is not told. Tucked, the skirt is outer: its ring is cut 8 mm off her and keeps its floor, and no floor is raised over
  1.2 cm (the tee's loose hem flapping under it threw the skirt about until then -- MEASURED); the tee is the cropped
  one. Untucked, the tee is outer (`GarmentCloth.over`). Skin to shirt was 1.5 mm and skin to skirt 4 mm already.
  Three outfits (`TEE_SKIRTS`): the tee tucked into a high A-line, over a high one, over a low mini. MEASURED in the
  room (light skin, 1x), standing from three sides and walking: tucked, clean; over the mini, clean; over the high
  skirt, no tee through the skirt, and the tee lies in ridges across her back where it rides the skirt's band. Two
  cloths at once: about 9 ms of skirt and 12 to 24 ms of tee a frame on the build machine -- NOT MEASURED on a phone.
- **CUT FOR HER AS SHE IS** (Joshua, 2026-11-17: "Yes, do the recut…"). Cut once for her 0% belly, a high skirt at 200%
  was not wide enough to go round her bump and was pushed up into a ring on top of it, her legs bare (MEASURED, the
  three with the tee). A skirt is drafted from her shape as it stands -- her rest places with her shape fields as laid
  and every morph she wears but her pose's and her motion's (`MOTION_SHAPES`) -- and drafted again
  `SKIRT_RECUT_AFTER` (0.6 s) after her shape last changed (`syncSkirt`, `skirtRecut`). MEASURED after, the same three
  and the maxi at 100 and 200%, standing from three sides and walking: each hangs over her bump to its hem. A re-cut
  is 1.3 to 2.6 s on the build machine beside a render (her dress form and the binding): a pause as a slider is let
  go -- NOT MEASURED on a phone.
- **ITS FOUR ANCHORS** (Joshua, 2026-11-17: "I would add 4 anchor points for skirts either high or low sitting:
  front/back/both sides"; "releasing all of them should make it fall down for the skirts"). `SkirtSettings.anchors`
  (`skirtDraft.ts` `SkirtAnchors`, `anchorShare`; absent: all four): her front, her back, her left and her right each
  hold the quarter of the ring round them, eased to nothing at the next -- all four, the whole ring as it always was.
  MEASURED in the room: her sides let go, it hangs from front and back as before to the eye; all four let go, a high
  one and a low one fall to the floor round her feet (the room's floor is its floor now, `GROUND_CLEAR`: without one it
  went on through and out of sight). HELD AT in its panel sets them ("Its controls", below), and the probe's `skirt({ ..., anchors })`.
- **A TUCKED TEE IS HELD IN BY THE SKIRT'S TOP** (`clothLayers.ts` `cinchUnder`, `GarmentCloth.belt`). At the crease the
  cloth tee hangs from her bust in front of the skirt's top: tucked, its hem showed ragged over it. Where the skirt's
  first 8 rows lie over a point of the tee's floor, the tee's point stands no more than 2 mm past its stand-off, after
  its step. And the tee is DRAWN 3 mm out of where it is simulated (`DRAW_LIFT`) -- exactly the skirt's floor over it:
  over a bump it showed through in bands, so a tucked skirt's floors are raised by that and 2 mm more, the rows held
  in part among them (only the ring itself keeps its floor), and its ring is cut 10 mm off her. The tucked tee's
  LENGTH is 6 (at 14 its hem drew a line across her bump). MEASURED in the room (light skin, 1x): 0% from four sides
  and walking, 100 and 200% standing from her three-quarter and side: the tee bloused over the band, none of it
  through the skirt. Walking at 100% it still came through under the band, so:
- **WHAT OF THE TEE IS UNDER THE SKIRT IS NOT DRAWN** (Joshua, 2026-11-17: "hide it under the skirt, but if the skirt
  moves, it will automatically show… Definitely don't hide skin, but can hide clothing or do a simple collision that
  hides touching vertices on collision"). `clothLayers.ts` `coveredBy`, `GarmentCloth.hidden`: each frame a point of
  the tucked tee is marked while the skirt (under its top two rows, whose edge covers where the hiding ends) lies over
  its floor on her, no nearer her than the point itself; the tee leaves out the triangles whose three points are all
  marked. HER SKIN IS NEVER HIDDEN, and where the skirt lifts away the tee is drawn again. That left three flecks by
  the band (his three circles on v0.9.41's pictures: 100% from two sides, 200% walking): in the crease the tee's
  nearest skin is the underside of her breast, which faces down, so no skirt was found over the point. So a point
  BELOW THE SKIRT'S TOP EDGE where it stands round her (`underTop`: 1.5 cm under it -- at 0.5 her skin showed in the
  gap between the ring and her) is marked as well, while it is within the edge's own reach and 1.5 cm, or lies within
  2.5 cm of the skirt's top rows (the shelf over a bump). MEASURED in the room (light skin, 1x): 0, 100 and 200%
  standing from three and four sides and walking: no fleck, her sleeves whole.
  (The seven cards were baked again, 2026-11-17.)
- **A TEE OVER A SKIRT DOES NOT RIDE IT** (2026-11-17; `clothLayers.ts` `holdInside`, `besideCloth`, `ClothSkirt.hide`;
  Joshua, of the tries shown on the way: "Right now, only OVA.jpg looks good enough to push… keep working" -- OVA the
  tee riding the skirt as v0.9.42 has it). Riding a skirt that sits in the crease under her bust, the tee stood in
  darts from her armpits, in a ridge right across her back, and at 100% bunched on top of her bump. Each MEASURED in
  the room at 0, 100 and 200%, standing from four sides and walking:
  - riding, read evenly and not where a floor faces down: no darts, the ridge and the bunching still; the skirt held
    within 2.5 cm of her under it as well: the same;
  - the skirt brought to her skin at once under the tee: a hand's jump in a frame, the skirt in pieces;
  - not riding, the skirt undrawn only where the tee is outside it: it hangs wider than a tee, and showed through it
    in blocks; undrawn wherever the tee is over its floor: holes to her legs under a bump (the nearest of her to the
    skirt there is the bump's underside, and the tee lies on that).
  NOW: the tee hangs as it does with no skirt (smooth, and over her bump at every size; it is laid again a second
  after a skirt's re-cut). A point of the skirt is brought in toward the tee's height over its floor, 3 mm a frame at
  the most; and it is not drawn while the tee stands LEVEL WITH IT on its own side of her -- looked for 3.2 cm under
  its own height (so the skirt's edge is at the tee's hem, not 2 cm under it with her skin between), no further out
  than 3 cm past it, no further in than 10 cm (the tee on a bump's underside) -- with every triangle that has ANY
  such point left out (with only the wholly hidden ones, teeth a row tall over the hem). MEASURED: clean standing at
  0, 100 and 200% from every side. NOT RIGHT: at 100 and 200% the skirt's top edge is seen from her three-quarter
  and side, standing off her under the tee's hem (it hangs from the front of her bump); walking, the skirt gathers
  between her legs in some strides. The tee over the LOW mini goes the same way: not pictured since.
- **EVERY SKIRT ON THE MENU SITS LOW, UNDER HER BELLY** (Joshua, 2026-11-17: "Leave it sit low, most don't actually ride
  high, although there are some clothing styles that do… but the better way is keep the shirt, make it longer like a
  dress and add the flair under the belly and created basically a two tone piece look from one piece doing a hybrid if
  over the belly skirt over shirt. For now, only do under the belly since that's how most skirts sit, lol, we can come
  back to the look over later"). The A-line and the maxi, and the two with the cloth tee that were high (tucked, and
  over), are under her belly; a name one had still finds its outfit (`OUTFIT_FORMER_NAMES`). An over-belly skirt, the
  tuck and the crease are as built, the probe's to put on. THE LOOK OVER HER BELLY, WHEN HE COMES BACK TO IT, IS ONE
  PIECE: the shirt made long like a dress, its flare beginning under her belly, in two tones -- not a skirt over a shirt.
  MEASURED in the room (light skin, 1x): the A-line and the maxi at 0 and 100%, standing: clean; with the tee at 0%:
  clean; at 100 and 200% the skirt's top edge is seen under the tee's hem and, at 200%, gaps beside it (its ring was
  then at three heights on her trunk, on her bump by 100%: the next is what was done about it).
- **UNDER HER BELLY ITS TOP IS THE UNDER-BELLY LEGGINGS' OWN LINE** (Joshua, 2026-11-17, of those pictures: "how the
  skirt should sit is like how we did the lower rider leggings, just above her pelvis, below her belly following that
  same curved lines…"). A low skirt's ring was at `SKIRT_TOPS.under`'s three heights (5.0, 7.6 and 8.9 cm over her hip
  joints) over a short of its own whose waistband is ON her belly -- which rides her skin as it stretches, up the
  front of her bump. Now:
  - ITS PAINTED PART IS THE UNDER-BELLY LEGGINGS CUT SHORT (`sarahLabTool.ts` `SKIRT_UNDER_BAND`, `SKIRT_UNDER_LEGS`,
    `skirtPaint`): that style's waistband -- his line, the hoop ("The under-belly waistband (a hoop)") -- its bowl and
    its 1.5 cm band, with LEG LENGTH 0.12, the short shorts' own. An over-belly skirt's is the short it was.
  - ITS RING IS LAID ON THAT LINE AS IT LIES ON HER. `bottomCut.hoopInside` (`fabricPanel.hoopOn`) tells how far
    inside that waistband each point of her skin is as she is shaped -- `planeAt`, its hoop swung (`swingOf`) and its
    front told (`planeFront`) off the very points the skirt is cut from; `skirtDraft.ts` finds where that is 8 mm, in
    the painted band, on her triangles (`underLine`), reads its height and how far out it is in each of the ring's 72
    directions (`ringOn`: the furthest where a direction crosses it twice), and evens the two round her
    (`SKIRT_LINE`). UNDER THE RING THE CLOTH GOES ROUND HER SKIN UNDER THE LINE ALONE -- her hips, her seat, her legs:
    a dress form of what that waistband covers -- never the belly that hangs in front of it. Its hem is still counted
    from `SKIRT_TOPS`' heights: a ring that follows her belly down does not take the hem with it. A line not found all
    the way round her (`SKIRT_LINE.least`) is not used, and the ring is at the three heights.
  - HER OPENING'S AREA IS HER SKIN TOO. It is drawn by a patch of its own (`vulvaMesh.ts`) and her drawn list of
    triangles has a hole there; at a big belly the line runs across it, a centimetre over her opening. MEASURED in the
    room at 200%: on her drawn list 15 of the 72 directions were uncrossed, all in front of her (the ring's front was
    eased between its neighbours, 2 cm high). So a skirt is drafted on, bound to and walks over ALL of her skin's
    triangles (`SarahLabScene.ts` `skinTrianglesOf`, the list her fabric is laid by; `ClothSkirtOptions.skin`,
    `ClothSkin`'s `triangles`), as her cloth bikini bottom is. (Bound to her drawn list alone, and to all of her
    skin, the A-line at 200% pictured the same standing and walking.)
  - MEASURED in the room (light skin, 1x; the probe's `skirt()`: `ring`, `lineFound`), centimetres over her hip joints
    at her front, her side and her back: 0%: 4.3, 10.4, 16.4; 50%: 2.0, 9.2, 16.4; 100%: -1.9, 9.8, 16.4; 150%: -6.0,
    8.6, 16.6; 200%: -7.5, 6.8, 16.7 -- the line found in all 72 directions at each. Off the room, on her points read
    out of it (her full list of triangles and the light one: the same ring to a millimetre), the same fronts.
    PICTURED (light skin, 1x, no error on the page): the A-line at 0, 50, 100, 150 and 200%, from four sides at 0, 100
    and 200% and from below at 200%; the mini, the maxi and the pencil at 0, 100 and 200%; the cloth tee over the
    A-line at 0, 100 and 200% from four sides and over the mini at 0, 100, 150 and 200%: its top under her belly at
    every size, as the leggings' is, and the tee's hem over it with no edge standing off and no gap beside it.
  - TWO THINGS FOUND IN THE DRAFT ON THE WAY, fixed and told. (1) A ROW IS READ AT ITS OWN HEIGHT: read only on the
    slices' steps from the row above, a row between two slices was cut for the slice OVER it, and where she widens fast
    going down -- the top of her seat, under a ring at the small of her back -- the cloth as cut was 3 mm inside her
    (MEASURED at 0%; her skin put it out as it was worn). (2) HER OUTLINE'S REACH TOWARD EACH COLUMN IS READ ONCE A
    SLICE (a height between two slices: between their two reaches): asked of `hullAt` for every row and every slice
    between rows, each asking made two outlines again. A cut was 1.3 to 2.6 s in the room beside a render and is 0.33
    to 0.61 s (0.9 to 2.6 s off it, now 0.06 to 0.24); the shapes cut differ by under 0.6 mm but for the rows (1)
    moves out, up to 7 mm over a big belly under an over-belly ring.
- **LENGTH IS HIS DRAWING, AND HE HAS DRAWN A SECOND NUMBER** (Joshua, 2026-11-17, a figure from its front with a green
  line "Top" under its belly, three yellow lines across its legs -- "0%", "50%", "100%" -- and two red lines down its
  side, "0%" and "100%": "Here is the drawing with two variables. 1) Length 2) How tightly it curves with the body from
  legs to legs. Maybe for tighter ones, it's actually a simple bridge like between the breasts that span the front and
  back gap between the legs… not cloth and if you do a looser one, it fades somehow to cloth sim"). His marked-up
  figure is not kept in the repo.
  - LENGTH, DONE (`skirtDraft.ts` `SKIRT_CUT.shortest`, `floorClear`, `hemOf`): 0 where her legs part, 1 the floor,
    straight between -- half-way is a hand under her knee, as his 50% line is. MEASURED off his drawing: his 0% line
    545 px down a figure whose legs part at 548 (give or take 8) and whose feet stand at 992; his 50% line at 746, 46%
    of the way from his 0% to his 100% and 46 px under its knees. MEASURED on her (the room's points at 0%): the gap
    between her thighs opens 8.0 cm under her hip joints, 0.22 of the 36.5 cm to her knees; 50% is 43.3 cm from the
    floor, 8.8 under her knee joints. Counted on her legs whatever its top (it was 30 cm under the ring at 0: 11 cm
    over her knee, longer than a mini), and never nearer the lowest of its ring than 8 cm (`leastDrop`: a ring gone
    down under a big belly would meet a short hem). THE OUTFITS ON IT: the A-line 0.36, the pencil 0.54 and the maxi
    1 end where they did (within 3 mm); THE MINI IS 0.15, at her mid-thigh, 17 cm over her knee -- it was 8. GAME
    TUNING, his to set. MEASURED in the room (light skin, 1x, her belly at 0%; `skirt()`'s `hem`): 80.6, 69.4, 53.8,
    43.3 and 6.0 cm from the floor at 0, 0.15, 0.36, 0.5 and 1, each pictured from her front and her side; the mini
    from four sides, seated, walking with the clock held, at 100 and 200%, and under the cloth tee at 0, 100 and
    200%. Its two cards baked again.
  - HIS SECOND NUMBER IS FIT: "FIT, between her and the cloth", below.
- **FIT, BETWEEN HER AND THE CLOTH** (his second number; Joshua, 2026-11-17, the same drawing's two red lines, "0%" along
  the figure's leg from hip to ankle and "100%" straight down from its hip: "How tightly it curves with the body from
  legs to legs. Maybe for tighter ones, it's actually a simple bridge like between the breasts that span the front and
  back gap between the legs… not cloth and if you do a loser one, it fades somehow to cloth sim"). READ AS a number of
  its own beside FLARE, which stays the number it was (asked of him before it was built; he had not said, and was told
  which reading was taken). `SkirtSettings.fit`, `skirtDraft.SKIRT_FIT`: 0 on her all the way to its hem, 1 straight
  from her hips -- every skirt until now, and what a skirt that says nothing is (`fitOf`).
  - THE CLOTH IS THE CLOTH AT EVERY FIT: its cut and its ring's grip are FIT 1's to the last bit
    (`tests/skirtFit.test.ts`). Under 1 it has a SECOND CUT, ON HER (`SkirtDraft.hug`): her own outline at each height,
    her hips and under them the convex outline of both her legs, `ease` off her, in and out as she goes -- EACH POINT
    THE NEAREST OF HER OUTLINE TO THAT POINT OF THE CLOTH AS CUT (`nearestOn`), so the straight way from the one to the
    other is straight out of her and no share of it is in her.
  - EACH POINT HAS A PLACE ON HER, AND THE SHEET IS DRAWN FIT OF THE WAY FROM THAT PLACE TO THE CLOTH
    (`clothSkirt.ts`, `shown`): at 0 on her and no cloth made at all (`only`), at 1 the cloth and nothing else, between
    them his two lines' in-between -- his "fades somehow to cloth sim". Her places are particles of the cloth's own,
    held outright, with no cloth between them (`fitted`, `base`): her skin is walked under each, and each is put out
    of her as a held point of cloth is.
    - A place is where its on-her cut is bound to her skin, carried by that skin;
    - or, UNDER WHERE HER LEGS PART, for a point cut over the gap between them (`heldSpans`: further than 1.6 cm off
      her skin, `below` `hemOf(joints, 0)`), on the straight span between the places either side of it in its row --
      his "simple bridge… not cloth" -- put out of a leg that stands in the span's way to as far from that leg's line
      as it was CUT (`spanKeep`). By her legs' capsules' size alone, her leg over her knee being thinner than its
      capsule, every span beside it was put a centimetre out and the skirt stood in pleats from her knees to its hem;
    - and ACROSS THE CREASE AT THE TOP OF HER THIGHS, IN FRONT OF HER, taut from its ring to her thighs (`bridgeTo`: each
      front column's places from under its ring down to 4 cm under where her legs part, on the straight run from the
      one to the other; all of it within 50 degrees of her front, none past 85). A place bound to her skin goes where
      that skin goes, and there her skin FOLDS. MEASURED on the sheet's own points (the probe's `skirtPoints`), FIT 0,
      mid-stride, her front's middle column: its rows ran down her front to 83 cm, then stood 2 cm HIGHER and 1.5 cm
      further forward, and on down -- the part her thighs carry ridden up over the part her trunk carries: a ledge
      round a V of her front from hip to hip, in every stride. (A WRONG READING OF MINE FIRST: taken from the pictures
      for the sheet gone INTO her there, its paint showing, and two cures for that built and taken out -- every hollow
      of her spanned across, a place put out of her by her skin's own facing -- before the sheet's points were read.
      READ THE POINTS BEFORE A THIRD CURE.)
  - BETWEEN HER AND THE CLOTH HER SKIN IS THE SHEET'S OWN FLOOR (`between`, `ClothSkirt.outOfHer`,
    `sheetOutOfSkin`, `SHEET_FLOOR`). At rest the straight way from a place to its cloth is straight out of her; she
    does not stay at rest -- her places turn with her legs, and the cloth hangs and slides round her. So the sheet's
    points AS DRAWN are a third set of her skin's (after the cloth's and her places'), and once the cloth has been
    stepped her skin is walked under them WHERE THEY ARE (`ClothSkin.update`'s `again`: other slots served in the
    same frame, her pose read once). A point squarely behind the nearest of her skin, and no deeper than 6 cm, is IN
    her and is put straight out through that skin; one before it, or off an edge of it, and nearer than its
    stand-off: out to the stand-off the way it lies. The stand-off is between her places' and the cloth's.
  - ITS PAINTED PART'S LEGS (`skirtDraft.paintedLegs`, `fabricPanel.setDial`, the room's `laySkirtPaint`): to its hem
    under a skirt that lies ON her (FIT 0: what of her stands through a sheet 6 mm off her is in its colour); between
    her and the cloth less far, by how far its hem rides up her leg in a stride (`SKIRT_PAINT.rise`, 15 cm at FIT 1
    and that share of it: her paint goes where her leg goes and the sheet only part of the way); from FIT 0.6 to 1 less
    far again, to the short every skirt has (LEG LENGTH 0.12); and NEVER TO ITS HEM ITSELF (1.2 cm short of it), which
    is also what a skirt shorter than its short needed -- at LENGTH 0 the short's legs ended 9.3 cm under her hip
    joints and the hem was 8.0.
  - FAULTS FOUND IN ITS OWN PICTURES ON THE WAY, each fixed and told (all MEASURED 2026-11-17):
    - HER CALVES THROUGH IT FROM HER BACK, at every FIT from a quarter to three quarters, standing. Each row of the
      on-her cut was laid round its outline's own middle, a point in each column's direction from there; the
      cloth's is laid round the one upright axis at its ring, and her calves stand BEHIND that axis (her outline
      under her knees does not hold it at all). A point's place and its cloth were up to 8.6 cm apart round her leg,
      and the straight way between them cut the corner through the back of her calf: on her body file, half-way, 32
      of the pencil's 2,088 points under its ring inside her outline, 11.7 mm, all in its last four rows. At the
      nearest of her: none, in the pencil, the A-line, the mini and the maxi.
    - HER SKIN THROUGH IT IN A STRIDE: the pencil at FIT 0.5, three moments of a stride, the sheet's own points against
      her skin as the skirt poses it (the probes' `skirtPoints`, `skirtSkin`; `inside.py` beside the work): 17, 60
      and 53 of 2,160 under her skin, 8.1, 17.7 and 12.5 mm -- across the tops of her thighs and at her calves. (Kept
      out of her legs' capsules, as a span is: 12, 48 and 44, to 15.7 mm; taken out again. Her skin walked under where
      the sheet was drawn a frame BEFORE: two to five a frame left 1 to 2 mm under.) With her skin its floor where it
      is drawn: none.
    - HER PAINTED CALF UNDER ITS HEM: painted to its hem at FIT 0.5, about 6 cm of her painted calf under the sheet's
      hem at the back of her rear leg in a stride, like the leg of a short worn under it (`SKIRT_PAINT.rise`).
  - A WRONG READING OF MINE, THE SAME LESSON A SECOND TIME: THE MAXI'S SHELF ACROSS HER SEAT in a stride at FIT 0.5,
    taken from its pictures for the sheet torn by being put out of her skin (a row put up through the back of her
    seat, the next down through its underside). Three cures were built and taken out -- a point slid along its own
    way to her skin's plane (6 points left 43 mm under); the way halved until it was out (her skin's walk is local,
    and over centimetres it loses its place); the way first and then straight out (the shelf still there) -- before
    its rows were read down her back: it is the CLOTH's own fold, at FIT 1 as v0.9.43 has it ("The maxi walking",
    below), drawn half-way to her. READ THE POINTS.
  - TWO BUILDS OF IT BEFORE THIS ONE, the same day, each MEASURED in the room on the pencil skirt walking with the clock
    held (`SKIRT_FIT`'s comment has both): ON HER DOWN TO SOME HEIGHT AND CLOTH FROM THERE -- cloth let go on her legs
    is a tube as big round as her two thighs, 74 cm at her knees, and her stride wants 108 there and 131 at her calf:
    it rode up and stood in a crumpled roll at her knees; and CUT FIT OF THE WAY FROM ON-HER TO STRAIGHT, EVERY POINT
    TOLD WHERE TO BE (that share of the way to the straight cut as her pelvis carries it) -- that cut knows nothing of
    her legs: her knee came out through it, and as cloth drawn toward such places it was pulled through her legs. The
    cloth as it always was already goes round her legs; half-way between it and her is round them too.
  - MEASURED in the room (light skin, 1x, her belly at 0% but where said, no error on the page; walking with the clock
    held at a thirtieth; the sheet's points read against her skin, not judged by the pictures alone): the pencil at FIT
    0.25, 0.5 and 0.75 standing from her back, her side and her three-quarter, and at three moments of a stride each:
    none of its 2,160 points under her skin (standing at 73% as well); half-way and laid afresh as her walk begins,
    three moments: none; half-way on her 100 and 200% bellies, standing from her side and her back: none, its top under
    her belly; seated half-way it sits whole -- 12 points under her skin at the crease of her lap, 9.4 mm, in her
    paint's colour there (FIT 0: 5, 3.0 mm) -- where as cloth (FIT 1) it passes through the stool's edge as it did; the
    A-line half-way, standing and in two strides: none; the maxi half-way standing: none, and in four moments of a
    stride none, none, one (33.8 mm, at her seat) and two (16 mm, at its hem by her foot); the mini at LENGTH 0 from her
    front and her back: nothing of its painted part under its hem (its legs end at 0.076 of her leg). Her painted legs
    end at 0.526 of her leg under the pencil at FIT 0, 0.484 at a quarter, 0.442 half-way, 0.307 at three quarters and
    the short's own at 1; under the A-line at 0.376 and 0.292 (FIT 0, and half-way), under the maxi at 0.867 and 0.825.
    PICTURED FOR HIM at a phone's 2x: the pencil at FIT 0, 0.5 and 1 standing, walking and seated; the A-line and the
    maxi at 0 and 0.5; the mini at LENGTH 0.
  - WHAT IT COSTS (the build machine): cut again in 0.38 to 1.1 s at a FIT between (three sets bound to her skin
    where a skirt has one); striding at a FIT between, her skin 6.5 to 8.8 ms a frame and the cloth 2.3 to 5 (FIT
    1: about 5 and 4; FIT 0: 2.4 to 3.6 and 1.2 -- no cloth is stepped); 219 to 461 of the pencil's 2,160 points put
    out of her a frame, 18.1 mm at the most (standing 242 to 326, 2.1 mm). NOT MEASURED on a phone.
  - NOT RIGHT, AND NAMED: a narrow skirt as her walk begins ("As her walk begins", below); seated at a FIT under 1, the
    dozen points at the crease of her lap; a point or two of the maxi's under her skin in a stride half-way; HER SHOES
    stand through a maxi's hem, standing at a FIT under 1 and walking at any (her skin is the sheet's floor and the
    cloth's; her shoes are neither's); from BELOW, the mini at LENGTH 0 shows the ends of its painted part's legs
    between her legs (a leg's end under 0.08 of her leg: "A painted bottom, drawn" names it); HELD AT lets go of the
    cloth alone (at FIT 0 nothing falls); nothing of it has been measured on a phone.
- **AS HER WALK BEGINS A SKIRT IS LAID AFRESH, AS v0.9.43 HAS IT: LEFT HANGING WAS TRIED AND PUT BACK** (2026-11-17;
  the room's pose switch, `ClothSkirt.restart`). Her legs go from standing to mid-stride in ONE frame. The pencil's
  first pictures walking showed it rolled up to her knees half a second into a walk: laid afresh there it is cut
  through her legs, and for the half second it settles it keeps a quarter of its speed a frame -- it can not fall,
  and her striding legs walk it up them. For an afternoon a skirt was left hanging from standing to walking and back
  instead. MEASURED in the room with the clock held, at FIT 1, its hem's height from the floor all round and at the
  most:
  - the pencil (37.8 cm standing): laid afresh, 53.9 and 61.2 half a second in; left hanging 45.4 then -- but 73.8
    and 76.3 a fifth of a second in, at her thighs. Half-way to her (FIT 0.5; 39.9): laid afresh 55.5 and 59.1 half a
    second in and 46.4 by a second; left hanging 46.3. (The settling kept and nothing laid afresh: 63.6 and 74.4.)
  - the maxi (1.3 standing: it lies on the floor), a fifth of a second in: left hanging 56 and 92 -- its hem at her
    thighs --, laid afresh 7 and 9; the A-line (49.8) 70 and 85, and 54 and 56; the mini (66.1) laid afresh 69 and 72.
  Left hanging is worse for three of the four and no better for the pencil: it is as v0.9.43 has it. NOT FIXED: A
  NARROW SKIRT BEGINS A WALK BADLY, for half a second, at any FIT but 0. WHAT WOULD MEND IT, NOT TRIED: her legs' jump
  taken over several of the cloth's own steps on that frame (its contacts and her legs' capsules eased from where they
  were to where they are), or her pose itself eased from standing into the walk, as SIT is (`poseBlend.ts`).
  - Cut again WHILE she walks (a slider let go, her belly changed) it is laid afresh in mid-stride the same way, and a
    narrow one rides up for that half second (the pencil 69 cm at 0.3 s).
  - THE PENCIL AS CLOTH (FIT 1) CAN NOT TAKE HER STRIDE, AND IS HIS TO SAY: a straight skirt to her calf is 100 cm
    round at her hips, 108 stretched, and her stride wants 108 at her knees and 131 at her calf. It rides up in every
    stride -- its hem 44 to 53 cm from the floor all round, 60 at the most, where it hangs at 37.8 -- and its top
    stands off her hips in an ear. At FIT 0.5 it walks whole (41 to 46 cm), at FIT 0 clean. ASKED OF HIM: whether the
    pencil outfit should come at a FIT under 1.
  - THE MAXI WALKING, FOUND THE SAME EVENING AND NOT FIXED: IT IS v0.9.43's (the maxi had been pictured standing, at
    three sizes of belly, and never walking). In some strides its back folds into a roll across her seat and its hem
    is at her mid-calf: MEASURED down her back's middle column at FIT 1, 1.6 s into a walk at a thirtieth (that walk
    begun left hanging; pictured the same begun laid afresh, at a thirtieth and at a sixtieth), its rows at 104, 99,
    95, 92, 90, 91, 95, 97, 98 and 95 cm from the floor (standing: 107, 103, 100, 95, 92, 89, 85, 82, 78, 75) -- rows
    from under her seat stood ON it; gone 0.8 s later and back in a later stride. Walking, its hem is 10 to 29 cm
    from the floor all round (1.3 standing: it lies on the floor), and her shoes come through it. And begun left
    hanging, at a thirtieth, her calf stood through its back in two pictures of eight. ITS CAUSE IS NOT KNOWN;
    nothing was tried.
- **ITS CONTROLS** (Joshua, 2026-11-17: "is the length adjustable yet or not yet? Setting preset lengths first then will
  add customization like the painted bottoms?"). `skirtPanel.ts`, in the OUTFIT tab while the outfit has a skirt, plain
  DOM as the new tee's (`garmentPanel.ts`): LENGTH (chips MINI 15%, KNEE 40%, MIDI 66%, MAXI 100%: GAME TUNING), FIT
  (TIGHT, HALF, STRAIGHT), FLARE, HELD AT (its four anchors, each on or off) and SKIRT DEFAULTS (the outfit's own
  again). A line says where its hem is on her own joints ("LENGTH · 36% · 2 cm over her knee").
  - A SKIRT IS CUT AGAIN FOR EVERY ONE OF THEM, a third of a second and more: a slider shows as it is dragged (its line
    ends "let go to cut") and the skirt is cut when the finger lets go (`skirtShown`, `skirtWorn`, `skirtChanged`).
  - A SAVE KEEPS THEM (`skirtDraft.SkirtRecord`, `SavedClothes.skirt`): only where they are not the outfit's own -- a
    save from before, and a skirt nobody moved, hold none and are that outfit's skirt. They are part of how an outfit
    is MADE, as a painted bottom's sliders are (`characterSaves.sameMake`): a character who moves one wears an outfit
    of her own. Its top and whether a tee is tucked into it are the outfit's always (`adoptSkirt`).
  - The probe's `skirtSettings(patch)` moves them as the panel does and says what a save would keep; `skirt()` is as it
    was, a skirt of the probe's own over whatever she wears; `skirtPoints(of)` is the sheet's points as drawn (or its
    cloth's, or her places'), `skirtSkin()` her skin as the skirt poses it, `skirtParts(capsules, skin, floor)`
    switches a part of it off, `skirtRestart()` lays it afresh.
  - MEASURED in the built room opened as a phone (430 x 932 at 2x, a touch screen; light skin, no error on the page):
    the panel in the Outfits tab; HALF and MIDI by real touches, each landing on its own button -- "FIT · 50% ·
    half-way", "LENGTH · 66% · 20 cm over her ankle", the skirt cut again each time (shown and worn the same) and a save
    holding them; FLARE's own input moved to 60%: shown and not worn until it is let go, then cut; LEFT let go (its
    anchors front, back and right) and held again; SKIRT DEFAULTS: "LENGTH · 54% · 12 cm under her knee", "FIT · 100% ·
    straight from her hips", and a save holds nothing again. Its chips are 30 px tall and 49 to 121 wide, as the new
    tee's are (one style: `CHIP_CSS`) -- under the 32 px he asked of the face's swatches: TOLD TO HIM. NOT TRIED: a
    slider dragged by a real finger; a character saved and loaded through the Library on a phone
    (`tests/characterSaves.test.ts` holds the record).
- **ITS EDGE UNDER A TEE'S HEM IS DRAWN A PIXEL AT A TIME** (`clothSkirt.ts` `hiddenEdge`, `HIDDEN_EDGE`): the marks of
  what is under the tee ride each triangle as a number and a pixel past 0.15 of the way to a marked point is not drawn.
  Until then a triangle with any point marked was left out whole, and the edge ran in steps a row of triangles tall.
  Under FIT 1 what is left out is told by where the sheet is DRAWN (`ClothSkirt.shown`). MEASURED in the room 2026-11-17
  (light skin, 1x, 0%), the cloth tee over the mini and over the A-line, close from her three-quarter and her back: no
  triangle's teeth, and IT STILL STEPS A ROW AT A TIME in places -- two each side of her back over the mini, one by her
  hand over the A-line, three small ones over the A-line half-way to her (FIT 0.5). NOT RIGHT YET: a mark is one number
  a point (under the tee, or not), and where the marked row changes from one column to the next the line jumps a row.
  What it wants is HOW FAR over the tee's hem each point stands, as a length, so that the line drawn is the hem's own:
  not begun.
- **A WALK IS NOT A JUMP** (a fault found in those pictures, fixed and told; `clothSkirt.ts` `JUMP_SPEED`). A low skirt's
  ring is on her hips; in a long frame (a tenth of a second on the build machine) a stride carried it over 6 cm, which
  was read as a pose put on, and the skirt was laid afresh in mid-stride: crumpled round her thighs. MEASURED: 2
  restarts in 4.5 s of walking in the A-line and 5 in the mini; now none in either or with the tee, a jump being
  further than 6 cm AND than 3 m/s over the frame.
- **HOW SHE WALKS IN IT IS READ WITH THE ROOM'S CLOCK HELD** (a wrong reading of mine, found and told). The probe's
  `animate(seconds)` steps her at a sixtieth of a second; between two of a script's calls the room's own frames go on
  moving her, a tenth of a second and more at a time on the build machine, and a picture taken after one shows the
  cloth as that frame threw it. The skirts pictured walking on 2026-11-17 -- crumpled, gathered between her legs, a
  hole under a tee's hem -- were that, and were told to him as the skirt's own. `hold(true)` first, then
  `animate(seconds, 1 / 60)` (or `1 / 30`) and the picture. MEASURED so (light skin, 1x): the A-line at 0% at a
  sixtieth and at a thirtieth, the mini at 0 and 100%, the A-line at 100%, and the A-line under the cloth tee at 0 and
  100%: it swings with her stride and hangs, no restart, nothing gathered between her legs, no hole. At 200% the
  A-line GATHERS IN FOLDS BETWEEN HER THIGHS under her belly in some strides (its front is in the crease her thighs
  move in): named below. A phone's frames; a device that draws ten a second throws it about as the build machine does.
- HIS TWO SHEETS OF SKIRTS (`docs/reference/skirts/`): 31 pictures, 24 styles. As outfits: 4 (A-line, mini, maxi,
  pencil). By the numbers there are, not yet outfits: tube, skater, circle. Wanting something a skirt has not got:
  pleats (pleated, accordion, box, knife); tiers and layers (ruffled, layered, tulle, gypsy); an uneven or wrapped hem
  (asymmetrical, wrap, tulip, draped); shaped panels (godet, mermaid, paneled, bubble); a deep waistband in a second
  colour (yoke-waist).
- **HER NAVEL THROUGH A SKIRT OVER HER BELLY** (his, the same day: the side profile showed it, "but didn't show from the
  front… probably need to add the same thing for the skirt like the shirt"): drawn through the fabric as through the
  cloth tee (`clothDetail.ts`, `DetailSpots.cloth`), at the tee's NAVEL DETAIL. MEASURED at 100%, front and three-quarter.
- **A SKIRT IS A PIECE, AND A GARMENT CAN BE TAKEN OFF** (Joshua, 2026-11-20: "make the skirts as a layer to remove,
  different textures + custom import texture like the other ones… I can't remove as a bottom"; "check the cloth shirts as
  well"). The skirt is the outfit editor's BOTTOM piece `garment:skirt` (`fabricPanel` `garmentKind`): its material is
  named 'skirt' and its mesh is among the panel's (`meshes`), its points carry a REST PLACE for the weave (`clothSkirt.ts`:
  each point where it is cut, in the room's units, and its way out from the skirt's axis -- the weave triplanar there,
  so it stays on the cloth as it moves), so every fabric family, swatch, custom colour and a picture of his own are
  offered as for the cloth tee; an outfit's skirt opens in the ATHLETIC knit in its own colour. REMOVE PIECE on a
  garment's piece takes it off her (`FabricHooks.takeOff`, the room's `takenOff`: the skirt, the cloth tee, any modelled
  garment) until another outfit is put on; a save keeps the list (`SavedClothes.off`, `sameMake`). MEASURED in the room
  (light skin, 1x, 10%): the A-line in SWEATER and in FLAT, then removed (her bikini bottom under it); the cloth crew
  tee removed; no error on the page. NOT TRIED in the room: a picture of his own on the skirt (the same path as the tee's).
- NOT DONE, AND NAMED: seated, the CLOTH passes through the
  stool's edge and shows a hole at her side (pictured again at 0 and 100% on the new line: as it was; on her, FIT 0,
  and half-way it sits whole); her hands pass through it; it does not collide with itself; walking at 200% it gathers
  between her thighs; the maxi walking and a narrow skirt as her walk begins ("As her walk begins", above); a look saved in a low skirt on v0.9.41
  or v0.9.42 keeps the short it was saved with, its waistband on her belly, under a ring on the new line; at a big
  belly an over-belly ring is stretched round her and the cloth bunches in front; RECLINE and SQUAT not looked at;
  HELD AT lets go of the cloth alone (at FIT 0 nothing falls); the looser trousers and the jackets wait on it.
- After anything changes it: `tests/skirtDraft.test.ts`, `tests/skirtLine.test.ts`, `tests/skirtFit.test.ts`, `tests/waistCord.test.ts`, `tests/skirtBack.test.ts`,
  `tests/clothSkirt.test.ts` (a skirt worn on a stand-in for her), `tests/skirtPanel.test.ts`,
  `tests/characterSaves.test.ts`, `tests/clothLayers.test.ts`, `tests/clothSkin.test.ts`; then the room: the four
  standing at 0, 100 and 200% (the probe's `skirt()` says `lineFound` 1), the A-line seated, and ALL FOUR walking WITH
  THE CLOCK HELD, from her back as well, their hems read as her walk begins (`skirtPoints`) -- and the pencil at FIT 0
  and 0.5 (`skirtSettings({ fit })`) standing, walking and seated, FROM HER BACK AND HER SIDE as well as her front,
  with the sheet's points read against her skin (`skirtPoints`, `skirtSkin`) and not judged by the pictures alone.

## A painted bottom, drawn

- **A bottom's edges are DRAWN, as a top's are** (Joshua, 2026-11-15: "Looks good!!! Let's work on all the bottoms…"; of
  his sheet of sixteen, the same morning: "Here is 16 bottoms ChatGPT did (you can save to your branch), but let's still
  fix the ragged edges for the painted bottoms to still work like pantyhose or tighter bottoms… this has a few looser
  ones which would need extra "fabric" to do, but not impossible"; "the length of the legs and top are still adjustable
  like how the painted bottoms work, just in a straight line on the body that also matches her (body) curves"). A
  template with a waistband or a leg's top, legs, and no top, leg cut or outline of its own (`bottomCut.ts`
  `isDrawnBottom`: the leggings, the shorts, the stockings and the socks; not the one-pieces, not her bikini's designed
  bottoms) is one paint layer whose edges the shader draws for each pixel (`fabricMaterial.ts` `FabricLayer.low`; a
  program has the code only while a layer wears one, its key ends `-low`, and her skin's program without one is the
  text it was, to the letter):
  - its WAISTBAND is the line it always was -- a height at her front's middle, at her sides and at her back's middle,
    eased round her (`waistLine`) -- now looked up at each pixel's own place on her REST skin with her skin's slip
    PULLED BACK through her skin's own stretch (`pulledSlip.ts`), so it lies on the skin it was put on and is a line at
    every size of belly;
  - its LEGS' ENDS, and a stocking's or a sock's top, are FLAT RINGS square to the bone they are on, CARRIED BY THAT
    BONE each frame (`legPlanes`, `setFabricLowLegs`; her thigh's, her shin's and her foot's bones: `boneCarry`), as a
    drawn top's sleeves are: how far along her leg a place is, is counted in her own rest lengths down her thigh's bone
    and on down her shin's (a leg her build has made longer keeps its hem at the same share of it), the two blended
    round her knee by where the skin lies at rest (`LOW_CUT.kneeBlend`, 4 cm). A leg's end cuts her LEG's skin (her
    bones say which, `limbSkin`: her seat and her hips' sides hang from her thigh bones and are among it); the rest of
    her under a waistband is covered whatever her legs do; her ARM's skin, which hangs beside her hips under any
    waistband, never (`fabricNotArm`: a first build painted her hands as gloves);
  - OR A LEG OPENING SHAPED ROUND THE THIGH, four heights round it (`CoverageParams.legOpen`, `bottomCut.legOpenOf`), and a
    gusset under the crotch (since 2026-11-30: "The male base model", HIS TRUE BRIEFS);
  - BANDS (`LOW_BANDS`: a waistband 3 cm deep, a hem 1.2 cm at each leg's end, a welt 3 cm at a stocking's top; a
    template's own in `CoverageParams.lowBand`; GAME TUNING): the bottom's own fabric a tenth darker with a seam, or its
    EDGING colour -- the editor's EDGING is offered for a drawn bottom as for a drawn top.
- **THE SLIDERS ARE AS THEY WERE**: WAISTBAND (FRONT), HIPS & BACK RISE, LEG LENGTH, LEG TOP move the same numbers
  (`withDial`), her paint per vertex (`paintTemplates.coverage`) is laid exactly as before for what reads it (a save,
  a brush, her navel's flattening, AUTO's detail), and A SAVED LOOK KEEPS ITS NUMBERS. MEASURED in the room by the
  editor's own inputs: a bike short's LEG LENGTH from 0.23 to 0.40 moved its legs' ends from 17.9 to 31.2 cm down her
  leg, its WAISTBAND from 0.39 to 0.20 and its HIPS & BACK RISE to 0.24 its line to those heights; a stocking's LEG TOP
  from 0.22 to 0.36.
- **WHY HER SLIP, AND WHY PULLED BACK** (`pulledSlip.ts`; MEASURED 2026-11-15 on her skin's points read out of the room
  at 0, 73, 100, 150 and 200% of her belly: a waistband's line found on her triangles, its turns from one triangle to
  the next counted, pieces under 1.5 mm left out). A value a vertex rides her points, and her shapes slide her points
  along her skin, each triangle by its own amount: the over-belly leggings' waistband, a line on her body file (3.4
  degrees at its turns' 90th percentile, 8.7 at the most), turned 29 and 49 degrees as the room draws her at 100%, 34
  and 67 at 0%, 29 and 75 at 200%. Her slip as `skinSlip.ts` tells it mends that at the sizes near her body file's and
  not at 200% (22 and 53): a slip is told where her points STAND and laid on her REST skin, and her belly's skin at
  200% is half as long again. Pulled back through the smooth movement's own stretch and turn at each point: 3.9 and
  6.5 at 200%, 4.0 and 6.3 at 150%, 4.3 and 5.7 at 100%, 4.8 and 6.7 at 73%, 6.1 and 11.4 at 0% -- no turn over 15
  degrees at any size. (`tests/bottomCut.test.ts` holds it on her body file's own `belly200` and `belly` morphs: 16.7
  and 61 torn, 4.0 and 7.9 pulled back; 31.0 and 68, and 5.7 and 20.6.)
  - IT STAYS ON HER SKIN, and is not held level in the room: the skin under an under-belly waistband stands 8.6 cm
    lower at 200% than on her body file (4.8 at 150%), and a line held level would cut across her bump. From her body
    file's 100% belly to none her skin keeps its heights (within 8 mm, from under her hips to under her bust) and comes
    in up to 13.8 cm: a level waistband is level at 0%.
  - IT IS WORKED OUT A LITTLE AT A TIME: her middle is 23,527 points (from 8 cm under her hip joints to 40 over them),
    a movement's smoothing costs a tenth of a second on the build machine, so it is a job stepped within a share of
    each frame (`fabricPanel.ts` `LOW_SLIP_BUDGET_MS`), kept a part for her shapes and a part for each morph and summed
    by their weights; the pull itself is 7 to 24 ms. A slider dragged leaves the line a few tenths of a second behind
    her shape, never the frame. MEASURED in the room: standing at 73% for three seconds, and walking for three, nothing
    is smoothed again (one movement more as her pose changes).
  - IT RIDES IN THE SHOW REGIONS OVERLAY'S ATTRIBUTE (`fabricMaterial.LOW_SLIP_ATTRIBUTE`): her skin's vertex shader
    has no attribute left, and her opening's area is drawn by a mesh of its own that reads her skin's attributes
    (`vulvaMesh.ts`, which reads this one where each of its points lies in her triangle, as it does her rest place).
    While SHOW REGIONS is on a waistband is looked up at her rest place itself.
- **A BAND IS SQUARE TO ITS LINE AS THE LINE LIES ON HER** (`waistAt`'s `across`; the attribute's fourth number,
  `PULLED_SLIP.across`): how much longer her skin is ACROSS her there than at rest, by the same stretch. MEASURED: at 0%
  her belly's skin is 0.55 to 0.6 as long across her in front, and 0.32 to 0.37 where an under-belly line climbs her
  hips; at 200% up to twice as long.
- **A WAISTBAND'S BAND STOPS AT A LEVEL LINE ABOVE HER CLEFT** (`LOW_CUT.bandFloor`: 2.6 cm under her hip joints; the
  top of her cleft is 3.45 under them), and an edge's distance is held to the edge's own range before its slope is
  taken. Between her legs WHERE A PLACE STANDS ROUND HER HAS NO MEANING: her axis comes out of her there. MEASURED in
  the room in a black edging, the under-belly cut at 0%: a band run to her crotch had its lower edge dotted and two
  dark ovals under its point; held to a depth by its line's height alone, black streaks from its corners down to her
  cleft; cut at the floor by a distance, a dashed seam along where its old edge ran. Drawn as two edges, each
  antialiased by its own slope -- inside the line by less than its depth, and over the floor -- none of them.
- **A PLACE IS NEVER NEARER A WAISTBAND'S LINE THAN IT IS UNDER THE LOWEST OF IT, OR OVER THE HIGHEST** (`waistAt`, the
  shader's `fabricLowInside`: the distance to a straight line, held to those two). The same place between her legs, in
  the garment's own edge: where a place's distance from her axis goes to nothing the line's climb round her goes to no
  end and the distance "square to the line" to nothing, a hand under any waistband -- drawn part cloth, part her skin.
  MEASURED 2026-11-15 on her rest skin (twenty-eight places a triangle, from 12 cm under her hip joints up to 2 cm
  under the lowest of the line): told to be within 1.5 cm of the line, 2,291 of 339,444 places under an under-belly
  line (the nearest a quarter of a millimetre, 2.8 cm under the lowest of it), 54 under a low rise, 22 under an
  over-belly one (24.8 cm under it), none under the high rise; the nearest within a millimetre of her axis, 3.8 cm
  under her hip joints. IN THE ROOM it was a pale hairline V under the point of an under-belly front, seen from below
  at 100% (its two strokes the two directions round her in which the line climbs), and one speck under an over-belly
  one. With the bound none of the places (`tests/bottomCut.test.ts`); between the lowest and the highest of a line it
  changes nothing, and a band's depth as it lies on her (below) reads the same to a tenth of a millimetre. Found in the
  pictures for him, fixed and told.
- **WHICH OF HER SKIN A PIXEL IS, IS READ INSIDE THE TRIANGLE THE PIXEL IS DRAWN FOR** (`fabricMaterial.ts` `vFabricLimb`,
  a `centroid` varying: 1 her arm's skin, -1 her leg's, 0 the rest of her). The flag steps from -1 to 0 across the one
  row of her triangles that joins her leg's skin to her trunk's -- up her hips' sides and along the folds of her groin
  -- and a pixel a triangle only partly covers is told the triangle's numbers AT THE PIXEL'S MIDDLE, outside the
  triangle, where they run on past its corners': on a triangle of that row seen thin, the flag ran on past 0 to a
  half, "her arm's skin", which no bottom covers -- and that part of the pixel was bare. MEASURED 2026-11-15 in the
  room at a phone's 2x, her legs whole in the picture, her front square on: three pairs of pixels a quarter her skin
  down each of her hips' outlines, and a few at her groin's folds -- at the same places of her from 170, 180 and 190
  cm, gone when she was turned 3 degrees, on a light stage and a dark one alike. WHAT IT WAS NOT, each tried first:
  the pixel's slope on a sliver of a triangle (held to a third of the edge's range, they stayed; there is no sliver
  there: the least of 596 triangles by her outline is 3 mm long); a hole through her (they do not take the stage's
  colour); what her points are told (the copies of a point at her texture's seams agree, at 10,780 places, in flag,
  slip and stretch). The cover's three parts shown as colours (a view put in the shader for an hour and taken out)
  were each all of it at the pixel's middle; the cover itself was 0.9 there. Read inside the triangle the flag stays
  between its corners': none of them, at the same pixels, the high rise in black and the capri in charcoal. Found in
  the pictures for him, fixed and told.
  - A PROBE THAT STAYED: `bodyAttribute(name)` hands back one of her skin's attributes as it is laid (base64 Float32),
    beside `bodyPoints`.
  - THE SAME IN A DRAWN TOP, v0.9.27's (a fault found, fixed and told): `fabricCutAt` read the flag at the pixel's
    middle too, and on that row a part of a pixel was told "her arm's skin" -- cut by the sleeve's END and not the
    hem, which at her hips is bare unless the sleeve reaches that far down her arm. MEASURED the same hour, a
    short-sleeved tee to her hips in charcoal, the same view: the same pairs of pixels at the same places, a fifth
    lighter (102, 99 and 94 where the cloth is 78); a long-sleeved one had none. So the flag is read inside the
    triangle by EVERY program of her painted skin (`vFabricLimb` beside `vFabricAux`; the fabric program's key is
    `-v18`; `tests/topDetails.test.ts` holds its text's hash, and `tests/bottomCut.test.ts` the same). After: 91, 77
    and 77 there.
  - LEFT IN THE TEE, AND NAMED: a line a tenth lighter, a pixel wide, along that row at her hips' outlines (83 to 91
    on 78; with its drape hidden as well: 80 to 90), where the capri has none. ITS CAUSE AS THE CODE READS, NOT
    MEASURED: a top's cut MIXES ITS TWO DISTANCES -- to its hem, to its sleeve's end -- by the flag and draws one
    edge from the mix, a pixel wide by the mix's slope; a pixel's slope is told from its neighbours, the neighbours
    of a partly covered pixel are still told the flag past the triangle's corners, and the edge can take up to 7% of
    the cloth off. A bottom keeps each edge its own and mixes the two COVERS by the flag (`lowLine`), and has no such
    line. Not changed in a top: its armhole at the row that joins her arm to her trunk is drawn by that same mix.
- **HIS SHEET OF BOTTOMS' TIGHT ONES ARE STYLES AND OUTFITS** (`docs/reference/bottoms/`; GAME TUNING to it, on her at
  0%: her navel is 12.2 cm over her hip joints, 0.232 of her trunk -- MEASURED): 01 HIGH-RISE LEGGINGS (`leggingsHigh`:
  `RISES.high`, 0.39 in front and 0.38 round her, level a hand over her navel; its band 10.5 cm deep, its seam 2.3 cm
  under her navel -- at 7.5 it ran through her navel's hollow), 02 LOW-RISE LEGGINGS (`leggingsLow`: `RISES.low`, 0.125
  in front, 0.175 over her hips, 0.2 behind; its band 4.5 cm), 03 OVER-BELLY and 04 UNDER-BELLY (the two there were,
  as they were), 05 CAPRI (`leggingsCapri`: the high rise to 0.72 of her leg -- it was the over-belly rise to 0.78) and
  06 BIKE SHORTS (`shortsBike`: the high rise to 0.23 -- it was the under-belly rise to 0.36). A look saved before
  keeps the rise and length it was saved with, and on a rise that is not its style's now it wears the plain band
  (`wornParams`: a hand-deep band is its style's own rise's). Each is an outfit in his sheet's colour
  (`sarahLabTool.ts` `SHEET_BOTTOMS`) under the grey crop tee his figures wear, its hem at 0.42 (`PaintedLayer.dials`:
  a built-in outfit may set a template's sliders), put after everything there was: `painted high-rise leggings`,
  `painted low-rise leggings`, `painted over-belly leggings`, `painted under-belly leggings`, `painted capri leggings`,
  `painted bike shorts`.
- **A BOTTOM'S STYLE PICTURE SHOWS ITS WAIST** (`stylePictures.ts`): his sheet tells a high rise from a low one by its
  waistband, each figure in a crop tee, and under a tee to her hips the four full-length leggings were one picture four
  times. A bottom is pictured under the pale CROP tee, its hem where his sheet's outfits have it (0.42), from the floor
  to just over that hem (`STYLE_FRAME.bottom.to` 0.82; it was 0.74 under a tee to her hips). Legwear is as it was, under
  shorts and a tee. GAME TUNING.
- **THE PICTURES BAKED AGAIN** (2026-11-15): the twenty-seven outfit cards that wear a drawn bottom, his six among them,
  and the eighteen style pictures that show one's edge or a bottom's new frame -- the twelve bottoms', the three
  legwear's, and the sports bra's, the crop top's and the bandeau's, whose leggings' waistband is seen. The other
  twenty-two styles' are as they were (a top to her hips covers its leggings' waistband, and its picture ends under her
  hips, over her leggings' ends). BOTH BAKES WAIT FOR HER SLIP (`SarahLabScene.ts` `lowSlipSettled`): a picture taken
  before it lands is of a line on her rest skin, torn.
- MEASURED in the room 2026-11-15 (the build machine's software renderer, the base model at 0% unless said, no error
  on the page): each of his six from her front; the high rise from her three-quarter, her side and her back, squatting
  (front and side), seated and with her legs apart; the low rise from her three-quarter and her back; the capri and the
  bike shorts from her three-quarter (and the bike shorts put on by its card: the tee's hem where the outfit sets it);
  the over-belly leggings' waistband under the sports bra, the one that was torn; the under-belly band in a black
  edging at 0% from her front and her three-quarter (and the short shorts', which is the same line, from below), and
  at 100 and 200% from her three-quarter and from below; every short and legging length and the stockings, knee socks
  and crew socks standing, squatting and seated, their hems close. And for him, at a phone's 2x on the build as
  committed: his six from her front, the over-belly and the under-belly at 100% from her front and her side as his
  sheet has them; the over-belly waistband under the sports bra, the high rise's band and her ankles close; the bike
  shorts with LEG LENGTH and WAISTBAND moved in the editor.
- A BAND'S DEPTH AS IT LIES ON HER (MEASURED on her skin's points from the room: from the band's inner edge straight
  to its line): the high rise's 10.5 cm is 11.3 at 0%, 11.6 at 100%, 12.1 at 200% (a band is counted by height, and
  her belly's skin leans); the low rise's 4.5 is 4.8, 5.0, 5.1; an under-belly band's 3 cm is 3.1 to 3.2 where its
  line runs level at every size, and BESIDE WHERE IT CLIMBS HER HIPS 1.7 at 0%, 2.4 at 73%, 2.9 at 100%, 3.2 at 150%,
  3.4 at 200% (by her rest skin alone: 1.3 at 0%, 5.2 at 200%).
- NOT DONE, AND NAMED:
  - THE LOOSER TEN of his sheet (07 running shorts, 08 denim shorts, 09 jeans, 10 wide-leg trousers, 11 cargo pants,
    12 joggers, 13 flared yoga pants, 14 and 15 the skirts, 16 the skort): they hang off her and want fabric of their
    own over the paint. He is shown the first before the rest.
  - (SUPERSEDED 2026-11-16 by the hoop's plane, "The under-belly waistband (a hoop)" below: its band is one depth.)
  - BEFORE: AN UNDER-BELLY BAND WAS NARROW BESIDE WHERE ITS LINE CLIMBS HER HIPS, half its depth at 0% (above). Its cause is
    known: a place's distance is told by the line's slope AT THAT PLACE ROUND HER, which is the distance to a straight
    line, and at 0% the whole climb, from her front to her side, is 3 cm of her skin across her (11 on her body file)
    -- past her side the line "there" runs level 10 cm above. TRIED offline (`bottomCut.waistAt`'s comment): the
    distance to the line itself, its heights eight steps either side of a place: 3.1 cm at 73%, 3.4 at 100%, 3.3 at
    150%, 3.4 at 200%, and 2.0 at 0% (her skin's length across her changes threefold within the climb, and a place
    has one number for it) -- nine looks at the line a pixel, for a band nobody would tell apart: not taken.
  - THE OTHER SHORTS AND THE KNEE-LENGTH LEGGINGS KEEP THEIR MATERNITY RISES (short and mid-thigh shorts the
    under-belly's, knee shorts and knee leggings the over-belly's): on the base model at 0% an under-belly front is a V
    down to her pubic bone, cut for a bump. ASKED OF HIM, with a picture.
  - the under-belly line's corners (where its level front turns up her hips, and where it levels at her sides) are the
    line's own easing, a centimetre and a half round, and are seen as corners now its edge is crisp; it keeps a
    handful of sharp turns where it crosses the creases at the tops of her thighs, as it does on her body file.
  - his sheet's deep bands have a seam that dips at her front's middle; ours is level with the band's top.
  - a leg's end between her legs (LEG LENGTH under about 0.08) and a waistband dragged under the floor: not looked at.
  - FOUND, NOT ACTED ON (the room's `vulvaCopies` probe: her opening's area has 752 places where pieces of her texture
    meet, a copy of the point for each piece, 779 copies): the copies are laid at one place (0 mm apart), with one
    rest place, one slip and the same weights -- but they are told her rest NORMAL, her limbs' and her drapes' flags
    and her paint through her texture's own copy of a triangle, and disagree (her normal by up to 1.3 at 768 of them,
    a flag by 1 at 25, her paint by 0.04 at 155). Nothing drawn was traced to it.
- A SKETCH WITHOUT A BROWSER: `npx tsx scripts/preview/bottom.mts --template shortsBike` (`--all`: every drawn bottom, a
  row each), her rest shape from four sides, each pixel asking the cut as the shader does.
- After anything changes a bottom's cut, its bands, her slip about her hips or the edge's lines:
  `tests/bottomCut.test.ts`, `tests/pulledSlip.test.ts`, `tests/topDetails.test.ts` (her skin's program without a
  bottom), `tests/stylePictures.test.ts`, `tests/sarahLabFabric.test.ts`; then the room: the high rise, the low rise
  and the under-belly leggings from her front, three-quarter and back at 0%, the under-belly at 100 and 200% and from
  below in an EDGING that is not its fabric's, short shorts' hems standing and squatting, her slip's state
  (`paintLowState`: not `pending`, nothing smoothed again while nothing changes) -- and, at a phone's 2x with her legs
  whole in the picture and her front square on, her hips' outlines and the point of an under-belly front from below
  READ PIXEL BY PIXEL for single lighter ones (both faults above were a pixel or two wide).

## A painted one-piece, drawn

- **The swimsuit and the leotard are a drawn top with no hem and her bikini bottom's two leg openings** (Joshua,
  2026-11-16: "finish the swimsuit and leotard as those two still have jagged edges all over it including between the
  legs and underneath"; "use the bikini bottom work to set the size between the legs and when you do it, do it both
  standing and reclined to make sure it covers every and down to that approximately 3cm width"). `topCut.ts`
  `isOnePiece` (a leg cut, a neck opening, no top edge of its own: `bodysuit`, `swimsuit`; the full bodysuit has no
  leg openings and is as it was). One paint layer with BOTH:
  - a top's `cut` (the leotard a crew tee's neck and long sleeves; the swimsuit the tank's outline, `top: 'tank'`), its
    hem told far under the floor (`paintTemplates.ONE_PIECE_HEM`);
  - a designed `field` (`public/models/paint/sarah-v2-one-piece-field.png`, written by
    `scripts/designAthleticBottom.mjs` beside the bottom's own: the bottom's two leg curves WITHOUT its waistband, in
    the bottom's block, looked up on her legs-apart skin by the same numbers), `open`: outside the block her trunk is
    the garment and her leg's skin is not. The layer is there where the cut and the field both have it
    (`fabricMaterial.ts`: `fe = min(cut's edges, field's edge)`, her arm's skin left to the cut alone). Between her
    legs it is the bottom's own strip: 4.2 cm at the front of her crotch, 3.3 under it, 2.8 between her cheeks.
  - The cut is laid only once the field is in (`fabricPanel.ts`): until then it is the per-vertex paint it was.
- **LEG CUT HEIGHT is not offered for a one-piece** (`dialsFor`): its leg openings are the drawn line, one height.
  NECKLINE and the leotard's SLEEVE are as they were. TOLD TO HIM; a higher or lower leg wants a second line drawn.
- Two faults met and fixed on the way: with the hem told as -Infinity her arms were half covered (a NaN in the mix of
  the hem's and the sleeve's distances); and with it metres under her a dotted hairline ran down the front of each of
  the leotard's shoulders (the trunk's distance from that hem against the sleeve's, across the one row that joins her
  arm to her trunk: many ranges a pixel) -- a one-piece's two distances are held to 12 cm before they are mixed.
- MEASURED in the room 2026-11-16 (the light skin, the base model at 0%, no error on the page): both from her front,
  three-quarter, side, back, from below in front and behind; LEGS APART from her front and below; SQUAT; RECLINE from
  her front, low and three-quarter: one smooth line round each leg, covered between her legs in each.
- NOT DONE: no band or edging at the leg openings; not pictured on a bump (the field is the bottom's, which is).
- After anything changes it: `tests/topCut.test.ts`, `tests/topDetails.test.ts`, `tests/bottomCut.test.ts`; after the
  bottom's curves change, run the design script (it writes both fields); then the room, standing, apart and reclined.

## The catsuit, and a one-piece's neckline to a turtleneck

- **THE CATSUIT IS DRAWN** (Joshua, 2026-11-20, sharing two of his characters in it: "look at the catsuit's edges (neck,
  arms, feet) and neckline"). The full bodysuit (`bodysuitFull`, `top: 'catsuit'`, `topCut.isCatsuit`) is a drawn top
  with NO HEM (`hasNoHem`: its hem told far under the floor, as a one-piece's) -- its neck opening and its sleeves drawn
  as a tee's -- and its legs end in a DRAWN BOTTOM'S RINGS (`fabricPanel` `catsuitLegs`: `lowSpec` with no waistband), a
  cuff at each, at its LEG LENGTH (offered: a catsuit to a capri). In the shader a layer with a cut and a `low` beside it
  is there where the cut has it and, on her leg's skin, inside its rings (`fabricMaterial.ts`, the low line's
  `fe = min(fe, mix(1, flg, fabricLegShare))`). Its paint a value a vertex is laid as it always was (what reads it).
  As a one-piece's, its cut is the ONE cut worn at a time (the topmost).
- **NECKLINE · LOW → TURTLENECK, NECK WIDTH, NECK SHAPE** (Joshua, the same morning: "Can we make the neckline adjustable
  from a low V-U, to up a mid-neck turtleneck?"; "do the same for the swimsuit and leotard… Make the length adjustable,
  but also the width of the neckline and shape like some of our other outfits"). On the catsuit, the leotard and the
  swimsuit (`takesTurtleneck`), in place of NECKLINE: `topCut.NECK_RANGE` -- the neckline from 0.6 of her trunk up past
  the base of her neck (1) to 1.1, where from 1 its rim is a COLLAR level round her neck (`collarAt`, `TopCutSpec.collarY`)
  up to 5 cm over her neck joint (MEASURED on her body file down her front's middle: her neck's front 6 to 7.5 cm ahead
  of her neck joint from 3 cm under it to 6 over it, the underside of her chin from 6.5 cm over it -- so the collar is
  on her neck, never her chin); NECK WIDTH 0.6 to 1.6 of the shape's own width (`neckWide`; a swimsuit's straps' inner
  edges, never past 1.2 cm inside their outer); NECK SHAPE chips CREW · U · V · SCOOP · SQUARE (each at its tee's own
  depth, `DRAWN_NECK`) and TURTLENECK (`neckShape`, over the template's style or the outline's own). A swimsuit taken
  past the base of her neck wears the mock neck's collar front and back: a sleeveless turtleneck. All GAME TUNING.
  A look saved before keeps its numbers (`neckShape`, `neckWide` absent: the style it had, its own width).
- **A NECKLINE UNDER A CREW'S HAS NO CLEAVAGE BRIDGE** (`fabricPanel.ts` `LOW_NECK_NO_BRIDGE`, 0.9 of her trunk: the V,
  U, scoop and square tees and every low one have none; a crew, 0.966, keeps its). MEASURED 2026-11-20 in the room, a
  low V and a low U (0.7) at her 10% and 73% bellies: from her three-quarter a notch in the far side of the rim at the
  sheet's top, gone with the sheet left off; then (Joshua, of the V and U tees at 0.78: "from the side view… I see a
  spike in the paint") the same spike at the V's point and the U's foot. Pictured without it: the V, U, scoop and square
  tees at 10, 73, 150 and 200% from her front and three-quarter, clean.
  TRIED AND TAKEN OUT the same morning: the sheet folded down to a little over the neckline's lowest point (its top rows
  stood across the opening as the garment), and seen only up to there (her skin behind it was cut in steps).
  Pictured after: the low V and U from her front and three-quarter, clean; the V and U tees as they were.
- **A CHEST CUTOUT** (Joshua, 2026-11-20, of another game's bronze catsuit cut out over her chest: "can add as a new style
  with a cutout which is adjustable"). `topCut.CHEST_CUTOUT`: a hole in her FRONT's drawing alone (`cutOut`, after the
  neck opening or the collar is drawn), so its edge is drawn and banded as the neck opening's is; OVAL, DIAMOND or
  KEYHOLE (a round hole with a slit up through the neckline), CUTOUT WIDTH, HEIGHT and DROP under her neck joint in cm
  (`CoverageParams.cutout`, `heldCutout`'s stops); its chips CHEST CUTOUT · NONE OVAL DIAMOND KEYHOLE beside NECK SHAPE on
  the catsuit, the leotard and the swimsuit; a piece with one has no cleavage bridge. A new style, `catsuitCutout`
  ("Catsuit, chest cutout": a diamond 9 by 8 cm, 13 cm under her neck joint, at the top of her cleavage -- her breasts'
  tops 11 cm under it, MEASURED on her body file). GAME TUNING. PICTURED in the room (light skin, 1x, his copper) at her
  10% and 73% bellies from her front and three-quarter: each shape, a keyhole under the turtleneck, a big diamond, an oval
  on the swimsuit -- clean, each with its band. Its per-vertex paint has no hole (what reads it: a save, a brush).
- `tests/topCut.test.ts` (its last describe); after anything changes them, the room: the catsuit at each shape, low and
  wide, at the collar's top from her front, side and back; the swimsuit and the leotard at a shape and a collar.

## The under-belly waistband (a hoop)

- **One plane on her as she stands** (Joshua, 2026-11-15, of the edging still uneven after a day on her rest skin: "Try
  doing body line but set the front just below the belly with the high at just above the hips at that approximate 35°…
  in a straight line all around… then we can work on tweaking the sides to be more rounded"). An under-belly waistband
  (`leggingsUnder`: a hoop, `spec.hinge`) is drawn by `bottomCut.ts` `planeAt` at every size of belly (`planeShare`): the
  hoop's own swung surface told ON HER SHAPED SKIN and nothing of her rest skin's, so nothing of how far her skin is
  drawn out under her belly. Its band is the same distance over its own slope (`fabricLowNearTo`), 1.5 cm
  (`UNDER_BELLY_BANDS`; he asked for half the 3 cm, "or better yet, make it adjustable").
- **EDGING WIDTH (CM)** is a slider of every drawn bottom's waistband (`paintTemplates.ts` the `band` dial, `BAND_DIAL`:
  0.5 to 12 cm; it moves `lowBand.waist`, and a saved look keeps it). A HOOP's is held to 1.5 cm (`hoopMax`): MEASURED
  in the room at 0, 100, 150 and 200%, to 1.5 its band is whole; at 2 a tooth at her front's middle at 0% and specks
  under her belly at 150%; from 2.5 its inner edge breaks up in the fold. So for the under-belly leggings the slider
  only narrows it. `tests/bandDial.test.ts`. PICTURED on other waistbands (the low rise at 2, 4.5 and 8 cm, the bike
  shorts at 1 and 6): whole at each.
  WHY A HOOP'S WIDER BAND BREAKS (Joshua, of the pictures at 3 and 6 cm: "why does the black line look like it is cut
  off on the last 2 images? I would fix before pushing"): its band is "how far inside the edge" told as the surface's
  number over its own slope -- right beside the edge, and less and less a distance further in, where her skin turns
  (the slope is one number a triangle: a ragged inner edge); and under her belly her LEG's skin is measured from the
  lifted surface, which stands clear of the crease, so it has no band at all within 1.5 cm and patches of one within
  3. TRIED 2026-11-16 and taken out: her leg's skin there told how far it is from the fold's own edge -- the band ran
  on across her thighs' tops at 3 cm, with holes in it at 150% and a ragged inner edge at 100%. A wider band on a
  hoop wants a distance worked out on her skin itself, not a number over its slope: its own piece of work.
  The older machinery there (the line on her rest skin, her crease, the moon, `FOLD_LINE`, the band's stations) is still
  worked out and is not drawn for a hoop: to be taken out once he is done with the shape.
- **The fold under her belly** (`LOW_CUT.foldDepth` 4.6 cm in front of her axis at her middle, `foldCurve` less further
  out): in front of it the surface runs level and her TRUNK's skin is bare (her belly's underside), out to 13 cm from her
  middle and eased off by 16 (`foldDeepIn`, `foldOut`; ended sooner, cloth climbed her belly's flank -- MEASURED).
- **Its front comes down with her belly** (`planeFront`; his orange line level across her hips at 0%: "it can be slightly
  flat, but would like a slight downward curve"): 3 cm under her side's height while the middle of her front stands 8.5 cm
  ahead of her axis and less (0%), the waistband's own front from her body file's 100%, straight between.
- **Its front rises to the crease her belly hangs from once it has swung** (his yellow line over v0.9.30 at 200%: "how
  much higher to go up, basically, 1cm above the opening"; `planeRise` 4.5 cm). MEASURED on the room's points at 200%: the
  swung surface's front is level with the BOTTOM of her belly (9.9 cm under her hip joints) and the skin from her
  opening forward to that crease runs nearly level 6.4 to 7.5 cm under them -- lifted just onto it (2 and 3 cm tried) the
  two lay along one another, a smeared band and a bare patch. So it is lifted well clear and the edge in front is the
  fold's. Eased to `planeRiseSide` (0.55) of itself from 7 to 16 cm out and HELD round her hip, run out toward her back
  by `planeRiseAhead` at her middle and the longer `planeRiseAheadSide` at her side.
- **From her side it is one smooth curve from the top of her hip to under her belly** (his orange arc, and in words: "a
  smooth curve downward from top of hip cheeks to the pelvis… at about 45° view, the look should be downward to level…
  front/back view straight line with a max of 30° between up and down slopes"; a drawing of it made for him was
  passed, "You got it right").
- **A WAISTBAND'S LINE CLIMBS THE SAME EITHER SIDE OF HER SIDE** (`waistLine`, the shader's `fabricLowLine`; a fault
  found for his "black edging with pokes in it and not like one smooth line"). The line is two runs that meet at her
  side; a front BOWL (`UNDER_BELLY_BOWL` 0.7, his "not so V shaped but like a U") read the run from her side
  (1 + bowl) times as steep as the run from her back ends: a corner in the edge at her side and a spike in its band,
  where her leg's skin meets her trunk's (MEASURED in a sketch at five times the size, at every setting of the lift).
  The run's first slope is told 1 / (1 + bowl) of the sweep's. Not the lift, not the fold's guard, not her leg's skin.
- MEASURED in the room (the light skin, 1x): 0, 100, 120, 150 and 200% from her front and the side view he marked, 200%
  square from her side and from behind-below: one line, its band one depth.
- A SKETCH WITHOUT A BROWSER reads the room's own points (her shaped skin read out at each size): keep one beside the
  work -- the room's pictures cost minutes, a sketch three seconds -- AND JUDGE BY THE ROOM: a sketch draws the band by
  the raw number, the room by the number over its slope.
- A CLOTH SKIRT UNDER HER BELLY HANGS FROM THIS LINE (`bottomCut.hoopInside`: how far inside the hoop each point of her
  skin is, as `planeAt` tells a pixel; "The skirts": its ring is laid where that is 8 mm).
- **ITS HEIGHT FOLLOWS HER BELLY SLIDER** (Joshua, 2026-11-23: "Is there a way when doing under the belly leggings for it
  to automatically adjust the height so instead of programming each % in, it does it automatically with the slider?";
  `paintTemplates.ts` `UNDER_BELLY_FOLLOW`, `followedAt`, `CoverageParams.follow`). His five settings, set by eye on his
  character Blaze: WAISTBAND (FRONT) 0.13, -0.03, -0.06, -0.04, -0.05 and HIPS & BACK RISE 0.37, 0.33, 0.30, 0.27, 0.24 at
  her belly slider's 0, 50, 100, 150 and 200% (GAME TUNING, his), read on the straight line between two, held at the
  ends. The two sliders move it ON TOP of his settings, and what they moved it by is kept at every size
  (`withDialAt`); FOLLOWS BELLY (a chip over them, `FABRIC_ACTION.follow`) off leaves it where it is (`withFollow`).
  The panel lays it again as her belly changes, at most every 250 ms while the slider is dragged (a laying is 37
  to 52 ms on the build machine) and at the size it rests on (`fabricPanel.ts` `layFollow`, the room's `bellyPct` hook): not a change by hand. A LOOK SAVED BEFORE keeps
  its numbers: untouched it follows; with its rises set by hand it keeps them, FOLLOWS BELLY off, until it is pressed
  (`wornParams`). Her outfit is the same make at any size of her belly (`characterSaves` `make` leaves a following
  waistband's rises out). The skirt's ring (`hoopOn`) is laid on the style's own line as before. MEASURED in the room
  (light skin, 1x, no error on the page): its two sliders read 0.13 / 0.37, 0.05 / 0.35, -0.03 / 0.33, -0.04 / 0.32,
  -0.06 / 0.30, -0.05 / 0.29, -0.04 / 0.27, -0.04 / 0.26 and -0.05 / 0.24 at 0, 25, 50, 75, 100, 125, 150, 175 and 200%; WAISTBAND (FRONT) moved 0.05 up at
  100% read 0.18 at 0% and 0.01 at 150%; FOLLOWS BELLY off at 150% stayed 0.01 / 0.27 at 50%, and on again was his 50%'s.
  Pictured from her side and three-quarter at 0 to 200% by 25s: just under her belly at each, one smooth line.
  `tests/underBellyFollow.test.ts`.
- After anything changes the hoop: `tests/bottomCut.test.ts`, `tests/skirtLine.test.ts`; then the room at 0, 100, 150
  and 200% from her front, the side view he marked and behind-below -- and a low skirt at 100 and 200%.

## Denim, and painted skinny jeans

- **DENIM, A SEVENTH FABRIC FAMILY, AND SKINNY JEANS FOR BOTH BODIES** (Joshua, 2026-12-16: "add more clothing options for the
  male model… but, there was also other clothes both can share like cargo type pants 👖 blue jeans (skin tight/loose),
  jackets/coat, 🧥 etc…"; asked which first, "Skinny jeans (painted)"). IN `main` SINCE v0.9.96, NOT YET SHOWN TO HIM
  BUT IN PICTURES.
- **DENIM** (`fabricLibrary.ts`, `scripts/makeDenimFabric.mjs`): a 3/1 right-hand twill drawn thread by thread at the pack's
  1536 px -- an indigo (or dyed) warp over three rows of an undyed weft, each warp yarn its own shade with lighter slubs along
  it, the weft a speck between the floats (`WEFT_SHOWS` 0.55: at 1 it drew a carbon-fibre check), the swatch mottled a little;
  every noise repeats with the swatch. 100 warp ends and 84 picks a 4 cm tile. Its sixteen are washes and dyes
  (`DENIM_COLOURS`: White -- the base a custom colour dyes --, Bleached, Light, Mid and Dark wash, Raw indigo, Black, Washed
  black, Grey, Ecru, Stone, Khaki, Olive, Brown, Rust, Burgundy); `SWATCH_HEX.denim` is each cell's mean as the script
  prints it (run it again after changing a shade, and copy them over: `tests/sarahLabFabric.test.ts` reads the atlas).
  Roughness 0.95, stretch 0.3; its detail row `denim` (`detailMaterials.ts`: nipples 0, navel 32%, body 0 by the formula --
  not his sheet's row; GAME TUNING).
- **THE JEANS** (`paintTemplates.ts`, the group PANTS, a bottom): `jeansSkinny` (hers, `RISES.mid`: 0.2 / 0.23 / 0.28 of her
  trunk, a finger under her navel at her front, higher behind) and `jeansSkinnyLow` (his, low on his hips, a little over his
  underwear's waistband: 0.13 / 0.17 / 0.22), both to 0.96 of the leg, a 4 cm waistband and a 2 cm hem (`JEANS_BANDS`). Drawn
  bottoms, as the leggings are. Each style its picture (`scripts/bakeStyleThumbs.mjs`, his with MALE=1).
- **WHAT MAKES THEM JEANS ARE ACCENTS** (`sarahLabTool.ts` `jeansStitching`, `JEANS_UNDER`, `JEANS_THREAD`; an outfit's paint
  layer may carry `accents` since then, put on as the piece's own, kept with a save as any): two rows of copper thread along
  the waistband, one over the hem, one down each inseam; a slanted front pocket opening each side from under the waistband to
  the side seam; the back pockets and the fly, each a panel in the denim's own mean colour with a thread's border. Each is
  his to move or take off in STRIPES & PANELS. Where its waistband's foot is on each body (`JEANS_UNDER`, along the trunk) the
  pieces under it stop: accents are drawn over a piece's bands. GAME TUNING by eye: the back pockets on her seat, from 0.34
  to 0.1 under the waistband's foot behind (at 0.24 to 0.04 they sat on the small of her back, pictured).
- TWO OUTFITS, put after everything there was: `painted skinny jeans + crop tee` (mid wash under his sheet's grey crop tee)
  and `his skinny jeans + tee` (dark wash under his white tee). His back pockets are higher on his trunk (`JEANS_UNDER.his.back`
  0.23): at 0.14 they ran past the fold of his seat and stepped where his trunk gives way to his leg (pictured).
- **HIS OWN CARDS OF FOUR TOPS THERE WERE** (Joshua, the same day, of more for the male model: "More outfit cards"): `his henley
  + jeans`, `his polo shirt + jeans`, `his button-up shirt + jeans`, `his raglan tee + athletic shorts`. NOT THE TANK (yet): on
  him its armhole was ragged down his side ("An outline's armhole on him", "A painted top, drawn").
- THE LIGHTER BLOTCH ON HIS LOWER BACK OVER A PAINTED SHIRT'S HEM SPAN WAS THE POLO'S, NOT THE SPAN'S (Joshua, 2026-12-16: "Yes, fix
  the back and tank"; found 2026-12-17, fixed, in `main` since v0.9.96): the polo and the button-up were 15% darker all
  over than their fabric, their collar's shadow never ending (`topDetails.collarRimReach`, "A painted top, drawn"); the hem band,
  drawn without the collar, showed the true colour over its span's ease. MEASURED after, his forest polo from his back: the band
  48.9 / 72.9 / 61.1 of 255 where the shirt beside it is 49.1 / 73.8 / 60.0 (18 to 26% lighter in linear light before). What
  it was NOT, each tried in the room first: the span's lighting by her facing (`lit`), her normal map on the band, her own normals
  on the band, its transparency, his skin's relief (`skinDetail`); a white tee and an oatmeal henley read the band 3% darker
  than the shirt (its stitched band's shade), the polo 8 to 11% lighter.
- PICTURED in the room 2026-12-16 (light skin, 1x, 0%, arms down): hers from her front, three-quarter, back, side and close
  on her ankle; his the same. No error on the page.
- NOT DONE: a curved (scoop) front pocket (a panel's border is all round it: the opening is a slanted stripe); belt loops,
  rivets, a yoke, the coin pocket; the jeans at 100 and 200% and seated not looked at; loose jeans, cargo pants and his
  other clothes (cloth: to be planned with him).
- After anything changes them: `tests/sarahLabFabric.test.ts`, `tests/assetsMetered.test.ts`, `tests/stylePictures.test.ts`;
  then the room: both outfits from the front, back and side.

## Cloth joggers (the loose trousers): the pattern, and worn in the room

- **THE FIRST OF THE LOOSE TROUSERS, CLOTH, MADE AS THE TEE IS** (Joshua, 2026-12-16, of clothes both bodies share: "cargo type
  pants, blue jeans (skin tight/loose), jackets/coat"; of his own: "Sweatpants / joggers"; then "fix the back and tank, then
  start the rest"; 2026-12-17: "what's next? Pants?"; of stage 2's pictures: "Looking good! Go ahead and fix the issues you
  see"). `garment/trousers.ts`: her legs measured, a pattern drafted from them, meshed and sewn by the tee's own `mesh.ts`
  and `sew.ts`, laid round her and bound; `garment/roomTrousers.ts` wears them as the procedural tee is worn (`GarmentCloth`).
  IN `main` SINCE v0.9.96, A PROBE'S ONLY (`joggers(on, colour, tune)`, `joggersState`, `joggersMaps`,
  `joggersPoints`, `joggersContacts`, `joggersWorst`, `joggersCapsuleList`, `joggersCarry`, `joggersCapsules`): NOT AN
  OUTFIT YET, so no fabric choice (the outfit editor's fabrics are an outfit's pieces').
  - HER LEGS (`measureLegs`): her crotch -- the highest level under her pelvis where nothing of her crosses her middle -- and
    each leg's girth and convex outline (her arms' skin left out) every 2 cm down to her ankle joint.
  - FOUR PIECES, a front and a back for each leg (`draftJoggers`, `JOGGERS`, GAME TUNING): its waistband 45% of the way from
    her high hip to her waist; above her crotch a piece is its share of her trunk's girth and its ease -- 5 cm over her seat
    from her hip's widest down, easing to 4 cm at its waistband (8 and 5 stood out in a soft lump at each hip under the
    waistband: MEASURED, the cloth 2.5 cm off her side there, 1.5 now; cut with the seat's ease to the top, a bigger lump)
    -- the front 46% of a half; below it her leg's girth and its ease (thigh 10 cm, knee 10, calf 8, the cuff 6), the front
    48%, the leg TAPERING from her thigh to the cuff (each level the most of her leg's girth under it); even about a crease
    line, its crotch extension what the leg is wider than the seat; the back's waist rising 3 cm at her back's middle, the
    crotch points 2 cm under her crotch (the back's 3); its hem 3 cm over her ankle joint (`hemUp`). Seams: an outseam and
    an inseam a leg, the front rise and the back rise: ONE sheet, THREE openings.
  - ITS STACK (`JOGGERS.stack`, 6 cm; `patternY`, `bodyY`): the leg cut that much longer than her leg from her knee to its
    cuff, laid gathered in folds 3.5 cm apart (`JOGGERS_LAY.fold`), as a jogger's leg stacks over its cuff: the length her
    bent knee takes up seated and striding. More seat room (a back raised 6 cm, a crotch dropped 5) changed nothing seated.
  - LAID ROUND HER (`placeJoggers`, `JOGGERS_LAY`): under her crotch each point round its own leg -- half way round from her
    inner side to her outer through her front or her back, at that leg's outline's reach and its ease -- over it round her
    trunk (`place.ts` `aroundHer`, its width spread over her arc to her side, `sideArc`), mixed between from 1 cm under her
    crotch to 6 over it.
  - BOUND EACH LEG TO ITS OWN LEG (`bindJoggers`, `otherLegSkin`): her inner thighs touch under her crotch, and a leg's
    inner side laid with its ease stood past her middle -- bound to the nearest of her, 62 particles took her other thigh
    (MEASURED). Never as it settles either (`GarmentCloth.rebindOk`).
  - WORN (`RoomTrousers`): its WAISTBAND held (`GarmentCloth.held` 'waist') at her girth there and 2 cm (`WAIST_GRIP`: the
    elastic). Its own cloth (`JOGGERS_CLOTH`): as heavy as gravity, a fifth of the tee's grip, the tee's stretch; bending
    3e-4 (`JOGGERS_BEND`). Bound where it lies as it settles, as a tee is; a pose switch lays it where it is bound, not
    carried (`joggersCarry`). Not her arms' capsules (pushed out of her forearms, which hang against her hips, it stood out
    in two lumps of their shape); seated, the stool's. And five things for her stride and her seat (below).
- **IT WALKS AND SITS WHOLE** (2026-12-17). Stage 2's two pictured strides were lucky: read at eight moments of a walk, its
  legs were pulled open in front, her shin out through them, in most (430 to 920 of its edges past 1.4 times their length).
  Each found by reading its points, contacts and most stretched edges (`joggersWorst`), and each GAME TUNING:
  1. ITS CUFFS ARE ON A LEASH (`CUFF_LEASH` 3 cm, `CUFF_PULL` 0.05; GarmentCloth's `heldLeash`, clothSim.ts `leash`): free at
     their full weight within 3 cm of their place at her ankle, drawn back past it; each cuff's own edge an elastic, her
     girth there and 1.5 cm (`CUFF_GRIP`; GarmentCloth's `bands`). Pinned there with its waistband, even softly (0.02 of the
     way a substep), a stride wanted more length than lay between them, and tore it; free, her bent knee seated drew its
     cuffs up her calves to her knees (their rings 49 cm off the floor, stretched two and three times round).
  2. EACH LEG IS TETHERED to where it lies on her (`LEG_TETHER` 4 cm, pull 0.1; GarmentCloth's `tethers`): under her crotch a
     particle may go 4 cm from where its binding carries it, and is drawn back past that. Untethered, a striding shin went
     out through the front of its leg in some moments however the rest was set.
  3. DRAWN 6 MM OUT ALONG HER SKIN'S NORMAL (`JOGGERS_LIFT`; GarmentCloth's `liftAlongSkin`): along the cloth's own normal,
     which turns over in a fold, its folds were drawn into her and her skin showed through in patches mid-stride.
  4. HER SKIN'S PLANE IS NOT TRUSTED PAST 2.5 CM UNDER IT (`JOGGERS_CLOTH.floorDepth`, clothSim.ts `floorDepth`): a walk is
     local, and cloth that has gone round a limb can keep a plane on its far side, which put it out back through the limb.
  5. A FAR CONTACT TAKES A NEARER ONE FROM ITS CLOTH NEIGHBOURS, every update (clothSkin.ts `neighbourSeed`): seated, a patch
     on her inner thigh by her knee kept contacts 15 cm off across the fold of her lap, 4.5 mm under her skin, and showed her
     skin through it (the knee notch). And each leg is A CHAIN OF CAPSULES INSIDE HER SKIN carried by her bones
     (`LEG_CHAIN`, 85% of her leg's inscribed circle; 3 to 11 mm inside her standing).
- MEASURED in the room 2026-12-17 (light skin, 1x, her belly at 0%, a painted crop tee over her athletic bikini bottom):
  4,535 particles; standing its cuffs gathered at her ankles, strain 1.6 at the most (11 edges over 1.4); EIGHT MOMENTS OF A
  WALK whole, 25 to 158 edges over 1.4, 3.6 at the most; seated whole to her ankles, no skin through it (113 edges over 1.4;
  263 before). HIM (charcoal): standing, four moments of a walk (25 to 140) and seated whole. PICTURED for Joshua: her hips
  before and after, four strides, seated; him walking and seated.
- **ITS WAISTBAND LATCHED AT HER HIPS, GIVING WAY UNDER HER BELLY AS IT GROWS** (Joshua, 2026-12-17, of its front in a pouch
  under her belly at 100% and a flap at 200%, cut for her 0% and let out over her bump: "Lock the pants top like how you did
  the skirt that as the belly grows it gives way"). On her, IN `main` SINCE v0.9.96, a probe's still (`joggers`,
  `latch: false` as it was; `lock: false` held by her skin; `backPin`). His are as they were.
  - ITS LINE (`trousers.ts` `JOGGERS_LATCH`, `joggerLine`): at her 0% its own level waist (18.7 cm over her hip joints); from
    her 50% (`full`) the skirt's latched line in front (`latchedHeights` on the under-belly leggings' hoop: straight from her
    sides down under her belly) and the hoop's own line behind her sides, up over her seat (level with her hips, as a skirt's,
    her bikini showed over its back -- pictured); between, each column eased (a smoothstep of her belly). It dips 1.2 cm under
    skin of hers facing down over it (`UNDER_BELLY`: at her 200% it touched her belly's underside, 0.5 to 1 mm off it). Its
    reach is her skin's a little under it (`LINE_UNDER`; the hoop's own reach stands out over her belly's flanks: laid there
    it stood off her hips in a shelf -- pictured). MEASURED in the room, metres from the floor (front / side / back): 25%
    1.001, 1.030, 1.064; 50% 0.887, 0.981, 1.051; 100% 0.848, 0.979, 1.051; 200% 0.800, 0.952, 1.054 (her 0%'s 1.072 all
    round).
  - CUT ON IT (`tailorJoggers`'s `latch`): her shape as she stands, on all of her triangles (`skinTrianglesOf`: at her 200% the
    line runs over her opening's area, where her drawn list has a hole, and was not found round her in front); what it goes
    round her skin under the line alone (`underLine`'s `covered`, as a skirt's); her legs off her 0% (at 200% her belly hangs
    under her crotch's level); a front's waist the line's own quarter, its width there the line's way round her (cut as her
    skin under it, it was 8% longer than the line and drew in to it in teeth -- pictured); its waistband laid on the line and
    a front over the line's middle laid by the line (walked round her outline there it lay on a chord through her belly);
    its elastic drawn in to the line's length. Cut again `SKIRT_RECUT_AFTER` after her shape last changes, as a skirt is, and
    dressed afresh (some 1.1 s a cut on the build machine).
  - CARRIED WHOLE BY HER PELVIS (GarmentCloth's `heldCarry`), but at the small of her back held softly (`JOGGERS_BACK`: 30% of a
    pin within 55 degrees of her back's middle, all of it from 115; at 8% its back sank at her 150% standing, her bikini over
    it): rigid all round, seated it stood off her back in a flap a hand high; held by her skin, her seat's skin took it down
    her as she sat (both pictured). Her skin facing well down over it (`CARRY_OVERHANG` 0.6, her belly's underside) does not
    put it out of her: put out a particle at a time its top edge stood in teeth (at 0.3 her 25% belly's lower front came
    through its waistband in specks -- pictured).
  - MEASURED 2026-12-17 (light skin, 1x): standing at 0, 25, 50, 73, 100, 150 and 200%, 14 to 24 edges over 1.4; four
    moments of a walk at 0% 7 to 150, at 100% 27 to 123, at 200% 29, 73, 671 and 32; seated 80, 140 and 142 at 0, 100 and
    200%. PICTURED for Joshua: the seven sizes from her front, side, three-quarter and back; walking and seated at 0, 100, 200%.
- **ITS WAIST CORD, EXACTLY A SKIRT'S** (Joshua, 2026-12-18, of them sitting low, her bikini over them: "how did we do the
  skirts? I thought we had a wristband with adjustable tightness to keep it from falling down… we need to do the same with
  the pants"; "make it exactly like the skirt and see how that works first"; ON `claude-work`, A PROBE'S: `joggers(on, colour,
  { tight, cord })`, `joggersCord(tight, fall)`). `roomTrousers.ts` `JOGGERS_CORD`: the skirt's `WaistCord` on its line
  (`joggerLine`: the same 72 columns round the same kind of axis), its outline `skirtDraft.cordOutlineRound` (the skirt's
  `cordOutline`, shared): started 3 cm over the line (her front 4) where her outline lets it, let fall onto her hips and held
  by them, TIGHTNESS its length, LET IT FALL to the floor (GarmentCloth's `loose`: its tethers and cuffs' leashes let go;
  `ground`). Its carried waistband goes where the cord has gone: each carried particle's place moved by the cord's move from
  the line at its own way round her (GarmentCloth's `carryShift`, kept out of what `recordCarry` records the second time)
  before her pelvis carries it. The cord reads her skin off the waistband's top edge (`skinUnder`). A pose switch lays the
  cord afresh to fall again (`RoomTrousers.restart`), as a skirt's. Not drawn as a tube. Hers alone (his are not latched).
  MEASURED in the room 2026-12-18 (light skin, 1x, a painted crop tee over her athletic bikini bottom), cm over the line,
  front / side / back, 5 s standing: 0% +3.9, +3.9, +2.9 (at her waist: her bikini covered); 100% +0.7, +0.1, +1.0 (its front
  does not climb under her bump, as a skirt's at 200%); 200% +1.0, -0.3, +1.0; TIGHTNESS 0 at 100% slid to its limits (front
  -2), at 1 held (+1). Walking at 0% 14 to 170 edges over 1.4, at 100% 72 to 197; seated 252 and 227 (before it, 4 to 139,
  25 to 129, 153 and 207). Let fall at 100%: to the floor round her shoes in 3 s; put back, on her again. FOUND: at her 0%
  with her arms at 0 her forearm stands through the cloth at her hip (the cloth lies nearer her hip under a waistband at her
  waist; her arms are not its capsules): gone with ARMS at 10. `tests/joggersLatch.test.ts` (its cord's start).
- **IN FRONT OF HER SIDES ITS LINE IS THE SKIRT'S OWN RING** (Joshua, 2026-12-18, of the pants beside the pencil skirt, 2 cm lower
  in front and at her sides from her 100% and her bikini showing: "make it the same as the skirt since pants normally don't ride
  that low"; `trousers.ts` `SKIRT_UNDER`, `JOGGERS_LATCH.dip`). An under-belly skirt drafted on her as she stands (`draftSkirt`):
  its ring's heights and reach (less its `ease`) column for column in front of her sides, the under-belly line's own behind them;
  its reach read as the skirt's `ringReach` is (`placeJoggers`' `lineAt`: the line's own on the line, her skin's from `LINE_READ`
  under it). Read on her skin 3 mm under its own line before, the slice held only the cut's edge (MEASURED on her body file at
  her 100%: 6.9 cm ahead of its axis where the skirt's ring is 12.0): its front lay in the crease under her bump, and its cord's
  front could not climb onto her bump. The dip under her belly's lip (`UNDER_BELLY`) is off: a skirt's has none. Its cord's ring
  is cut with the skirt's `ease` (at the line's own reach its start was held in at her sides, 2.2 cm up for 3). MEASURED in the
  room 2026-12-18 (light skin, 1x, beside the pencil skirt over the same bikini and crop tee; its cord after 5 s, all 72
  columns): in front of her sides the pants 0.27 to 1.21 cm under the skirt at her 100% (0.56 on the mean; her front 87.5
  against 88.0, her side 98.4 against 99.5), 0.02 to 0.90 at her 200% (0.30); behind them up over her seat (105.8 at her back's
  middle where the skirt's is 101.3). Before: 2.3 cm under in front and 1.9 at her sides at her 100%. At her 0% as it was
  (+3.7, +4.0, +2.9 over its line). Standing 25 to 36 edges over 1.4; walking at her 100% 135 to 172 (6.4 at the most);
  seated 212. `tests/joggersLatch.test.ts` ("in front of her sides is the skirt's own ring").
- **ITS FRONT AS LONG AS HER BODY UNDER HER BELLY** (Joshua, 2026-12-18, of a V of her bikini down the middle of its front from
  her 100%, asked whether to cut its front seam as long as her body's curve there: "yes"; `trousers.ts` `FRONT_LIFT`,
  `frontLift`, `frontReach`, `JoggerDraft.frontLift`). Its front was cut by height alone: at her 100% the line's front is 4.4 cm
  over her crotch and 10.4 cm ahead of her skin there, and drawn taut from its waistband to its crotch the middle of its front
  took the short way, through her (its points 6 to 8 cm behind the front of her mound, in her groin's folds). Now each column
  of a front, at its share of the way from its middle to her side, is cut as long as her body from her crotch up to the line
  there (walked round the outline of her skin, as cloth spans the hollows between her thighs) and 12% of that more at its
  middle (none from 0.6 out; at 1 cm whatever its length, at her 200% where the column is 2.3 cm tall it stood in a frill),
  none from 0.75 of the way to her side (its side seam the back's length), the line's `give` of it: higher in the pattern
  (`up`), laid back at her height (`down`), and the cloth hangs out over her. MEASURED on her body file, her body there longer
  than its height at the middle of a front: 2.7 cm at her 50%, 3.6 at 100%, 5.0 at 150%, 0.8 at 200%, none from 0.7 out; its
  front rise 16.8 cm at her 100% (13.5 before). The probe's `joggers(on, colour, { frontLift: null })` cuts it by height.
- **ITS BACK TAKEN IN** (Joshua, the same day: "the backend seems too loose. Can it be tighter?"; `JOGGERS.front.seat` 0.5,
  `backLeg` 0.5). Its seat was 0.46 a front: MEASURED on her body file at her 0%, her front half way round her to her side is
  26.6 cm over her seat and her back 25.7, and each back piece was 3.9 cm wider than her back there, each front 1.4 narrower
  than her front. Now an even split, and a back piece takes half its leg's ease at her crotch, all of it again by her knee.
  MEASURED in the room (light skin, 1x, standing, p50 of how far the cloth stands off the back of her thighs): 2.1 cm at her
  100% (2.4 with the old seat and the long front), 0.9 at 200% (1.6). TRIED AND TAKEN OUT, each pictured: her own front and back
  (`sideArc`) and 3.5 cm of ease in front, 1.5 behind -- its waistband slipped 6 cm under its line at her sides at her 200% and
  stood off her there in flaps; half the ease down the back of her whole leg -- at her 200% striding, the back of her rear
  calf tore open (915 edges over 1.4 in one moment); a front of 0.48 -- the V again at her 100% (one run of one). The probe's
  `joggers(on, colour, { front: { seat }, backLeg })`.
- MEASURED in the room 2026-12-18 with both (light skin, 1x, the painted crop tee over her athletic bikini bottom): standing
  12, 56, 48 and 32 edges over 1.4 at her 0, 100, 150 and 200%; of its points within 3 cm of the middle of its front at her
  100%, 31 of 56 with her groin's folds under them (55 of 70 before); walking at her 200%, two runs of six
  moments a quarter second apart, 45 to 140; at her 100% 76 to 217; at her 0% 15 to 172; seated 135 and 168 at her 200%, 189
  at her 100%, 235 at her 0%. PICTURED from her front, low front, three-quarter, side and back at 0, 100, 150 and 200%, four
  moments of a walk from her back at 100 and 200%, and seated.
- NOT RIGHT YET, AND NAMED:
  - at her 200% its waistband's top a little uneven at her front's sides, and behind her a little under the line at her sides;
  - at her 200%, a light fleck of its inside at one flank of its waistband standing, and seated a patch of it under her belly
    and a corner standing up at her side; at her 100% seated a smaller corner there;
  - at her 200% one moment of four of a walk, its front leg bunched at her knee (671 edges over 1.4; with the old seat in two
    runs of six, a crack across the back of one knee, 253): NOT LOOKED INTO further;
  - a speck of her skin a moment at the side of a hip under its waistband in some strides; a phone NOT MEASURED.
- **FIT 0: AN EXTRA SKIN, NOT CLOTH** (Joshua, 2026-12-18: "Can you not make the pants cloth and like an extra skin, or maybe
  between skin and cloth?"; of FIT as the skirt has it, 0 a shell on her and 1 the cloth, FIT 0 first: "Sounds good. Go
  ahead"). IN `main` SINCE v0.9.96, a probe's: `joggers(on, colour, { fit: 0 })`, `joggersState().shell`,
  `joggersMesh()`. `garment/roomShell.ts` `RoomShell`, `garment/shellSpans.ts`; `trousers.ts` `shellParams`, `clearCrotch`,
  `pushOut`, `shellAreaExtra`; `roomTrousers.ts` (`fit` ≤ 0). NOTHING OF IT IS SIMULATED.
  - ITS PATTERN AND ITS PLACE: the joggers' own pattern with no ease but its offset round (`shellParams`: 2π·8 mm everywhere,
    no crotch drop, no back drop, no stack), sewn and laid as the cloth is, `SHELL.off` (8 mm) off her outline, its front's
    waistband on HER SKIN under her belly (`frontReach`'s `hug`: the line's own reach stood 1.5 cm inside her lower belly at her
    100% and her bikini showed in a V). At rest, her crotch's zone (`SHELL_CROTCH`: 7 cm either side of her middle, from 5 cm
    under her crotch to 7 over) evened (Taubin) and put out of her, 4 rounds -- laid as cloth it lay inside her there, her
    skin and her bikini in petals through it; then all of it put out of her to its offset, and its waistband's edge to
    exactly its offset. Over her opening's area (her vulvaMesh patch, drawn finer and standing off her own triangles) 8 mm more
    (`SHELL_AREA_EXTRA`), eased over 6 rings (`SHELL_AREA_EASE`: a step drew a ledge on her inner thighs).
  - EACH FRAME (`RoomShell.frame`, 6 to 9 ms on the build machine): each particle where the spot of her skin it is bound to
    puts it (`ClothSkin.pinTargets`, her skin and its offset along her facing); its waistband LEVEL about her pelvis (each band
    particle at its rest height in her pelvis's frame, eased over 3 rings: `SHELL_WAIST_LEVEL` -- seated, her hips' skin rides
    up her sides and took its back's top edge into waves and teeth; carried by her pelvis instead, it stood in spikes); its
    waist cord's shift, as the cloth's (`cordFollow`); its SPANS -- what stands more than `SHELL.anchor` (1.5 cm) off her at
    rest, and her crotch's zone -- each the mean of its neighbours and its rest offset from them, turned by her pelvis
    (Gauss-Seidel, 24 rounds: `relaxSpans`), so it bridges her crotch and the hollows between her thighs as it was laid; its
    waistband's edge and 4 rings under it evened (`SHELL_EDGE`); then put out of her skin (her skin walked under it again,
    `outOfSkin`, 6 mm floor and the area's extra).
  - MEASURED in the room 2026-12-18 (light skin, 1x, her athletic bikini bottom and the crop tee; 3,543 to 4,057 particles, 310
    to 347 spans, depth 6): put out of her a frame, standing 394, 391 and 409 at 0, 100 and 200% (22.8, 17.6 and 15.0 mm at the
    most); walking 337 to 430 (24 mm); seated 668, 545 and 374. HIM (4,250 particles, 324 spans): standing 30 (3 mm), walking
    45 to 58 (6 mm), seated 142 (19 mm). PICTURED: her at 0, 100 and 200% standing from her front, three-quarter, side and
    back, two moments of a walk and seated; him standing, walking and seated -- whole in each, no tear, no skin through it.
  - NOT RIGHT YET, AND NAMED: seated at her 100 and 200% her bikini shows under her belly in front and at the fronts of her hips,
    and at 200% its band over the pants at her sides standing; at 200% seated a few specks; walking, a lighter crescent under
    her seat (her own fold under her cheek, drawn through it); on him its cuffs' edge scalloped; LET IT FALL does nothing at
    FIT 0; the in-between (the sheet drawn FIT of the way from the shell to the cloth) NOT BUILT; tailored in 1.6 to 2.1 s in
    the room (the cloth's 1.1: its binds again).
- After anything changes them: `tests/joggersDraft.test.ts`, `tests/joggersPlace.test.ts`, `tests/joggersLatch.test.ts`, `tests/clothSimLeash.test.ts`,
  `tests/joggersShell.test.ts`,
  the garment and cloth tests (`tests/garment*.test.ts`, `tests/cloth*.test.ts`); then the room: `joggers(true)` standing
  from her front, three-quarter and back, EIGHT MOMENTS of a walk a fifth of a second apart, and seated -- on her and on him;
  and on her at 0, 25, 50, 100, 150 and 200% standing, close under her belly at 150 and 200%, and seated at 100 and 200% from
  her side and back.

## A modelled garment and the shapes laid on her afterwards

- **Her bikini top takes her milk's and her baby's weight's shapes from her skin** (a fault Joshua found, 2026-11-14:
  "There is a bug for the breasts when wearing a bikini 👙 where when I add more "Milk" size, it doesn't follow the skin
  but everything else doesn't. I set everything at max (size) and it covered but milk for some reason didn't… should
  fix soon…"). Those two are laid on her BODY from files of their own (`zeroRefine.ts`: `shape:milk:`, `shape:baby:`),
  made after her body file was: a garment modelled in that file has her bust's SIZE and her belly, and none of these.
  The room gave them to the recovered shirts and leggings (`SarahLabScene.followMissingGarmentFields`,
  `garmentShapeTransfer.ts`: each of a garment's points moves as the place of her rest skin nearest it does) and never
  to her top. MEASURED in the room on v0.9.23 and v0.9.24 alike: at MILK 50 and at 100 her breasts were out through
  both cups, a sliver of each cup left under them. Now `FOLLOWS_HER_SHAPES` (`sarahLabTool.ts`: her bikini, its
  edging's parts with it, by the name of a part's material) names the garments of her body file that are given them the
  same way. MEASURED after, in the room, her belly at 0%: her cups cover her at MILK 50, at MILK 100, and at MILK 100
  with SIZE +100; as the room opens her and at SIZE +100 alone she is as she was.
- Her body file's tee and swimsuit, off the menu, are not named there: they have not been read in the room with it.
- **Her top's strings are evened along themselves** (`cordEvening.ts`; `GarmentShapeTransfer.syncSet`, her top's twelve
  parts bound as ONE garment; a fault found in the pictures of the one above). One of her shapes moves her skin's SHAPE
  and SLIDES her skin's points along her skin, each of her triangles by its own amount (her slip, `skinSlip.ts`);
  nobody sees the slide on her skin or on a cup lying on it, and a string, a line across her, turns a corner where it
  passes from one of her triangles to the next -- and a string that spans the air (her neck strings stand up to 15 mm
  off her, the string between her cups 7) has no one place of her under it: the nearest changes sides from one of its
  rings to the next. MEASURED on the room's files at MILK 100, her belly at 0% (the roughest of her milk's shapes): a
  neck string turned 50 degrees more sharply than at rest over 9 mm of it, the string between her cups 20; a string's
  rings, 1.5 mm apart, stepped up to 2.1 mm from one to the next. So, for a STRING (a cord point 6 mm or more from every
  panel):
  - its move is the mean of the cords' moves round each point, weighed by a bell that is nothing `reachM` (18 mm) away;
  - a point lying on her (within 1.5 mm at rest) keeps its own share OUT FROM her skin, takes the evened share ALONG
    it, and is lifted off her by up to 0.4 of how far that slides it (what else shapes her turns her skin under it); a
    point that spans the air (4 mm off her or more) takes all of the evened move;
  - it eases to her skin's own numbers over its last 6 mm to a panel, so its end stays on the cord it is tied to.
  MEASURED after, the same files: no string turns more than 12.7 degrees more sharply than at rest (a neck string,
  where the top of her breast rises under it) or steps its rings more than 1.2 mm; none is moved more than 2.7 mm from
  where her skin alone put it; of its points lying on her none is under her skin, and none is nearer her than it was
  by more than 0.04 mm (lifted 0.42 at the most). At her 100% and 200% bellies' milk: 7.8 and 5.1 degrees (her skin
  alone: 17.8 and 16.3). In the room: her neck strings run as lines at MILK 100, and with SIZE +100 as well. The
  evening is built once (under 0.1 s on the build machine) and costs about 10 ms a shape after.
  `CORD_EVENING` is GAME TUNING: `reachM` is the one to turn (MEASURED, the same files: at 9 mm a neck string is left
  23 degrees sharper than at rest, at 12 mm 18, at 18 mm 12.7, at 27 mm 11.6 -- and moved 3.4 mm from her skin's
  place).
- **A PANEL, AND THE CORD SEWN ROUND IT, ARE NEVER SLID ALONG HER APART FROM HER SKIN.** A cup lies half a millimetre off
  her, and it covers her because it and her skin under it are moved BY THE SAME NUMBERS. A first build evened each
  cord and each cup's edge with it: edges and strings ran smooth, and at SIZE +100 with MILK 100 a chip of her skin
  stood through a cup's edge (MEASURED in the room, 2026-11-14) -- a slide along her skin as she rests is under her
  skin as soon as another of her shapes turns it. So her cups and the cord round each (a cord point within 2 mm of a
  panel: all of those two cords' points are within 1.63) are exactly as her skin alone has them, and
  `tests/bikiniTopMilk.test.ts` holds them to it.
- NOT FIXED, AND WHY: at MILK 100 each cup's EDGE by her arm runs in small waves, and its top corner in a notch (the
  cord round a cup turned 44 degrees more sharply than at rest, its rings stepped 2.6 mm). It is her milk's own
  slide, and by the rule above it can not be taken off her top alone. The cure is at its source: her milk's shapes
  baked again with an even slide (the same shapes; her skin's points sliding along her evenly), which is a change to
  a shape he approved -- TO BE ASKED OF HIM, with before and after. Tried offline on her skin's points (each taking
  the mean of its neighbours' slides, eight times over): the cord round a cup 9 degrees, a neck string 8, with nothing
  evened on the garment at all; but some of her skin's points then slide a centimetre from where they do now, and a
  slide along her skin AT REST is not along it once her milk has turned it -- it has to be laid along her FILLED
  skin, which is a bake.
- **Her skin's SMOOTHINGS lift her top, and never slide it** (a fault found in the same pictures: at her 200% belly,
  SIZE and MILK at 0, slivers of her skin at the inner lower corner and the lower edge of her right cup and at the top
  corner of her left, and her neck strings' feet sunk into her; of the three things found, Joshua, 2026-11-14: "Okay.
  Sounds good. Push when fixed:)"). THE CAUSE, MEASURED on the room's files: her skin's smoothings are laid on her
  body from a file of their own as well (`zeroRefine.ts` `smoothsHerSkin`: her cleavage's `shape:chest:`, her sides',
  her 0% shape refined, her upper belly's, her groin's), and her top has none of them. Under her top's points at 200%
  her cleavage's moves her skin up to 9.0 mm: 2.4 mm out from her at her left cup's top corner, 2.8 under a neck
  string's foot; her sides' 2.0 mm out under her cups' lower edges and 4.4 under the string round her back (at 100%:
  2.2 and 4.5; at 0% her cleavage's 0.3 under her cups).
  - THEY CAN NOT BE GIVEN TO HER TOP AS HER MILK IS. They are relaxations of her skin: they slide her skin's points up
    to 9.5 mm along her, each triangle its own way. Taken as her milk is, her top's strings rode that into zigzags
    (offline, at 200%: the string round her back turned 65 degrees more sharply than at rest over 9 mm of it; at 0%,
    as the room opens her, 93).
  - SO EACH POINT OF HER TOP IS LIFTED, straight out from her skin as she rests, by as far as a smoothing brings her
    skin out under it, and left where it is where her skin goes in (`GarmentShapeTransfer.syncSet`'s `lifts`; the
    room, `followMissingGarmentFields`, for a garment of `FOLLOWS_HER_SHAPES` WHILE IT IS WORN: nothing is bound for a
    top she does not have on). A STRING's point is lifted less by the room it had over her beyond `LIFT_KEEP_M` (a
    millimetre: a string that spans the air is lifted only once her skin has come that near it).
  - A PANEL, AND THE CORD SEWN ROUND IT, ARE LIFTED WHOLE however far off her they lie (`CordEvening.stringShare`: what
    is not a string is one layer of cloth on another). Her cups lie up to 2.2 mm off her at their edges and the cord
    round each up to 2.5. MEASURED 2026-11-14 with that room taken off EVERY point alike, at 200%: 1,456 of her cups'
    points and some 420 of each cup cord's were laid at ONE height, a millimetre over her skin as it then is -- 60 of
    a cord's points level with the cup under them and 3 beneath it, a cord's point lifted up to 0.82 mm less than its
    cup's -- and in the room her right cup showed through its own cord along 8 mm of its lower edge. Lifted whole, a
    cord's point and the cup's nearest it are lifted within 0.30 mm of one another.
  MEASURED after, the same files: at 200% her cups are lifted up to 2.4 mm, her neck strings' feet 2.6 and 2.8, the
  string round her back 1.0 (it stands off her at her side); at 100% her cups 2.2; as the room opens her, at 0%,
  her cups 0.33 and nothing 0.8; no cord turns 12 degrees more sharply than at rest (11.6: the cord round her left cup
  at its top corner, where her skin itself comes out in a bump). IN THE ROOM, HER SKIN'S FOLDS REPAIRED BEFORE EACH
  PICTURE (the `followed` probe says what each part was given: nothing before her top is on; her cleavage's 0% shape
  lifting 516 and 564 of the two cup cords' points, 0.35 and 0.27 mm): v0.9.23 has the slivers and the sunk feet as
  found; now, at 100% and at 200%, no sliver at any corner, each cup's cord whole round it and her neck strings on her
  to their feet -- from her front, from her right, and close on her strings and on her right cup's lower edge -- and
  the same at 200% with SIZE +100.
- NOT FIXED, WITH MILK AT HER BIGGEST BELLY: at 200% with MILK 100 a chip of her skin 4 mm across is left at her right
  cup's top corner, a speck at her left cup's and one at her right cup's inner lower corner; with SIZE +100 as well a
  chip at each top corner (before the lift: both top corners, her right cup's inner lower corner and lower edge, and
  her neck strings' feet sunk). ITS CAUSE IS NOT KNOWN. MEASURED, what it is not: the room's repair of her skin's
  folds (the chips are there with it laid and with it off, `creaseOff`); and her milk being taken from her REST skin,
  which her cleavage's smoothing has slid 9 mm under that corner (offline, by the shapes laid on her from files
  alone, her cups clear her skin there -- 14 points under it, 0.08 mm at the deepest -- and worse if her milk is taken
  from her smoothed skin instead: 290 points, 0.66 mm). Not yet looked at: her belly's and her bust's own morphs,
  which her top carries in its file and offline leaves out.
- FOUND IN THE SAME PICTURES, HER SKIN'S AND NOT HER TOP'S, NOT LOOKED INTO: at her largest of everything (200%, SIZE
  +100, MILK 100) a few hairlines low in her cleavage, a fifth of a millimetre wide and up to 6 mm long, with her
  skin's folds repaired and with the repair off, with the lift and without it.
- PICTURE HER TOP WITH HER SKIN'S FOLDS REPAIRED, AND STEP NOTHING BEFORE THE PICTURE ("A painted top, drawn": the
  repair lands `CREASE_SETTLE_MS` after her controls rest, and a probe's `animate` lifts it again). MEASURED
  2026-11-14: dark dashes under her right breast at 200% with SIZE +100, written here for an hour as a fault of her
  skin's, were her skin's folds pictured a step of the clock after the repair -- wait for `crease().pending` to
  clear, a second and a half more, and picture her with no step between.
- After anything changes which garments are given her shapes, how, the evening or the lift:
  `tests/garmentShapeTransfer.test.ts`, `tests/cordEvening.test.ts`, `tests/bikiniTopMilk.test.ts`,
  `tests/bikiniTopSmoothings.test.ts`; then the room: her top as the room opens her, at MILK 50 and 100, at SIZE +100,
  and with both, from her front and her side and close on her strings; and at her 100% and 200% bellies.

## The new female model, and her clothes refitted to ours

- **TAKEN OUT OF THE SITE, FOR NOW** (Joshua, 2026-12-02: "remove the new model from the Repo, it has some issues… for
  now"; "Remove the model from the person who made the model"): her file, NEW FEMALE, HER OUTFIT and her test are out of
  `main` and `claude-work`. Git has them (`public/models/new-female.glb`, `tests/newFemale.test.ts` at 5c886ad); the
  scripts that made her and fitted her clothes stay, and `MODELLED_SETS` with the room's way of wearing a set. What
  follows is as she was.
- **A SECOND VERSION OF HER, KEPT TO COMPARE AND TO TAKE CLOTHES FROM** (Joshua, 2026-12-01, of an artist's
  `PregnantMom.glb`: "Add as a second version for now…"). `node scripts/newFemale/make.mjs` makes
  `public/models/new-female.glb`: 1.70 m to the top of her head, as ours is (MEASURED: ours at rest; her hair above), her
  pictures WebP at 2048 (196 MB to 9.8 MB). NEW FEMALE beside FEMALE and MALE; HER OUTFIT steps her two modelled outfits and
  her underwear one at a time (`NEW_FEMALE_OUTFITS`: both are drawn on her one body and clashed worn together: "there are two
  custom made outfits on the same model and why it is clashing"). Fetched when chosen, never ahead (`keepList.ts`).
  `tests/newFemale.test.ts`.
- **HER TEE SET IS PASSED ON; HER COAT SET IS TO COME** (Joshua, 2026-12-01, of the tee set refitted, pictured: "Let's pass on
  this shirt as we have the cloth and painted one that looks good… The bellybutton looks too big and we already have something
  that works. I think the coat is fine though as we don't have one yet"). Its file is off the work branch (git has it:
  `public/models/garments/new-female-tee.glb` at 7576a2a); `MODELLED_SETS` is empty; the fit, the room's sets, their binding
  and their weights stay for the coat set. Of her clothes, the room HAS a tee, leggings, sneakers, a tank and underwear; it
  has NOT a coat (no jacket of any kind), loose trousers (her cargo pants: the first; jeans, wide-leg and joggers wait on
  them), boots, a belt or a watch (no accessory). What the tee set taught, below, is written for the coat.
- **OURS IS KEPT, AND HER CLOTHES ARE MOVED ONTO OURS** (Joshua, 2026-12-01: "would it be smarter to use the work they did,
  but maybe trying to apply the clothing and some of the methods to our model? I like it, but it's not very customizable like
  ours and seems more fixed"; of the plan put to him -- her tee, leggings and sneakers first, then her coat set -- "Yes, it
  sounds like a plan… that way it's not a waste"). Her body against ours (MEASURED, both 1.70 m): her bust 10 cm smaller round,
  her waist 7, her hips 12, her calves 8; her joints within 2 cm of ours. So her clothes are MOVED, not just re-rigged:
  `npx tsx scripts/newFemale/fitGarment.mts --set tee|coat [--report <dir>]` writes `public/models/garments/new-female-<set>.glb`
  (its header has each step): her pose turned to ours bone by bone (her rest is an A-pose); our skin's place against hers
  carried over her skin and evened; the garment moved by it, cut finer first (each triangle in four: at 200% her belly's folds
  drew stripes on the coarse one), pushed out of our skin to as far as it lay off hers (`CLEAR`, 2.5 to 5 mm; `PUSH_MOST`
  6 cm in all, never back the way it came), its seams' copies welded; its bones and weights our skin's under it, evened over
  it; our morphs carried (not her navel's, nor `shape:*`); its rest written at our file's rest (her 100% belly) as her rest
  under it and its place off her 0% skin. Fitted on our 0% skin as the room draws her (`scripts/data/sarah-v2-shaped-0.bin`,
  the probe's `bodyPoints('shaped')`: bare, NAVEL 0, not pregnant, no smoothing under paint) with HER NAVEL BRIDGED
  (`NAVEL_BRIDGE`: cloth spans it; fitted into it, the tee dented the size of her navel -- MEASURED in the room) and 5 mm
  more room over it (`NAVEL_MORE`: her navel's piece is laid afresh at every size, and no garment is given it).
  - ITS WEIGHTS ARE OUR SKIN'S UNDER IT, EXACTLY (`EVEN.weights` 0). Evened over it (3 rounds), more of it stood under her
    skin in the room (2026-12-01, points of the tee under her skin by more than a millimetre): in her T-pose 78 against 65,
    squatting 181 against 105 (its leggings 230 against 167), seated its leggings 58 against 43; standing the same.
  - NOTHING OF ITS CLOTH FOLDED OVER (`UNFOLD`): moved by our skin's place and pushed out along our facing, it folded where
    our skin turns sharply under it (MEASURED: 103 to 112 of the tee set's triangles turned more than 120 degrees against
    their neighbours, none before the fit). Its cloth's folded triangles, two rings round them, are laid smooth and pushed
    out again, 12 rounds; a point the smoothing takes deeper into our skin is slid back out along our facing to the depth it
    had. Not its shoes: laid smooth, a sneaker's tongue went 4.5 cm into her ankle (its tongue, laces and collar are layers
    over one another). Left after it: 15, at the back of its armpits (put back where they were instead of slid: 60).
- **THE ROOM WEARS A SET** (`sarahLabTool.ts` `MODELLED_SETS`: its file and whether it has shoes; `SarahLabScene.ts`
  `wearModelled`): its pieces bound to her skeleton, her morphs by name, all of her CPU fields from the skin under them
  (`followMissingGarmentFields`), her springs; its leggings close her opening's area as her leggings do (`vulvaDressed`),
  with none of her lips' shape under them (`vulvaKeepNow`: at the panel's 55% her area stood out of her skin by up to 8 mm
  and through their crotch by up to 3.4, a pale speck -- MEASURED standing at 0%, gone with the area undrawn), and come off
  in a birth; its shoes stand her sneakers aside and keep her feet the shape they were fitted on. BOUND WHERE IT WAS FITTED
  (`GarmentShapeTransfer.bindAt`): its points take her CPU fields from the spot of her skin its file names (`_hertri`,
  `_herbary`), not from the nearest of her rest skin -- bound by the nearest, three points of the tee over her navel were
  given the field of the side of her navel's hollow at her file's rest and stood 8 to 10 mm into her skin at 0%, her skin
  through them in pale shapes, and squatting her skin stood through its leggings at her seat (MEASURED in the room
  2026-12-01: its leggings' points under her skin squatting 230, 12.8 mm at the most; after, 110 and 4.7). At 0% it is
  where it was fitted, by construction. ITS WEIGHTS FOLLOW
  HERS (`modelledWeights.ts`, `followModelledWeights`): each point its file's and what her skin under it (`_hertri`,
  `_herbary`) has gained and lost against her own (birthWeights.ts `ownIndex`, `ownWeight`) -- seated, in SQUAT and RECLINE
  the room hands her skin to other bones; standing and walking it wears its file's as they are.
  - A FAULT FOUND ON THE WAY, fixed: the set's file INTERLEAVES a point's numbers (80 bytes a point), and the weights were
    written into its buffer as if packed -- its places overwritten with bone numbers, the room throwing as it bounded the
    pieces. Written into attributes of their own now.
  - WHILE A PILOT IT IS ON NO OUTFIT'S CARD: the probe's `modelledSet('new-female-tee')`, `modelledPoints()`,
    `modelledWeightsFrom('file' | 'skin')`, `vulvaPoints()`, `wearOutfitNamed(name)`, `navelPiece(on)`.
  - NOT RIGHT YET, AND NAMED (pictured 2026-12-01, light skin, 1x): its ARMPITS -- in her T-pose a web of cloth from each
    sleeve's underside to her side, seated and squatting a small flap at a sleeve's underarm; all its points under her skin
    are there (74 standing, 70 in her T-pose). Fitted with her arms turned down to ours (14 degrees out, hers 25), its
    underarm is squeezed between our arm and our side and pushed out of both: PLANNED, fitted with our arms raised to
    hers and taken back to our rest through our own bones. Over her navel a mound 4 to 5 mm high (`NAVEL_MORE`, a step);
    squatting a small dark flap under its leggings' crotch; seated, ridges across the small of its back; under her bust the
    gathers of their own tee, which our bigger bust stands out in ridges.
- **OUR BASE MODELS FOR AN ARTIST** (Joshua, 2026-12-01: the artist to make clothes and hair on OUR models, "basically
  everything else except for the body and skin"): `npx tsx scripts/exportForArtist.mts --body female|male --shaped <dir>
  --out <file.glb>` -- each body as the room opens it (0%), rest pose, metres, facing +Z with Y up, its skin's picture, and
  `belly100` / `belly200` shape keys; its joints, names, order and weights the file's, so what is skinned to it is skinned to
  the room's skeleton.

## Her head

- **One record, and `null` is HER OWN** (Joshua, 2026-11-14: "making the eye color adjustable and more hairstyles and
  colors so we can do Lena and add more of a customizable character, as it's kind of limited hair and face wise to one
  look"; "create different hairstyles, hair length and color, different face types, eye and lip colors").
  `headLook.ts` `HeadLook`: her hair (style, length, colour), her eyes, her brows, her lips, her lashes and the shape
  of her face. A colour is '#rrggbb' or `null`, what the part drew before it could be chosen, by the part's own
  numbers: `HEAD_DEFAULT` draws exactly as the room did before. Stats and numbers: a character's save keeps it with
  her body (`characterSaves.ts` `headOf`, `savedHead`: nothing at all for the head she always had), and a game is
  handed it.
- **HER HAIR IS A STYLE, A LENGTH AND A COLOUR.** `hairStyles.ts` `HAIR_STYLES`: the ponytail she has had, Lena's wavy
  low ponytail, long loose hair, a braid, a high bun and a bob. Each is one small file of its own on the hair toolkit
  (`scripts/hair/styles/<id>.mjs`, `node scripts/hair/bake.mjs --style <id>`; its contract is `scripts/hair/glb.mjs`:
  one skinned mesh on her skeleton, one material `sarahHair`, one morph `shorter`, a LIGHT twin for a game with many
  characters). The room wears the style of her head's look: another style's file is fetched, the one before stays on
  her until it is in, and its memory is let go (`loadHair`, `dropHair`); LENGTH is its `shorter` morph at 1 - length;
  its COLOUR is worked out in its material from its texture's tone (`hairColours.ts`, `hairMaterial.setHairColour`:
  not compiled in until a colour is first chosen). Her brows follow her hair's colour unless they have one of their
  own (`browFromHair`). The light twins and the file her first style was baked from (which the story's bake still
  reads: `?bake=story`) are not fetched ahead (`keepList.ts` `NOT_AHEAD`).
- **HER FACE'S COLOURS** (`faceLook.ts`): thirteen eye colours, twelve lip shades, any colour a picker gives; a picked
  eye colour is given a collar and a ring of its own so that the iris, over its area, IS that colour (`irisPalette`).
- **THE SHAPE OF HER FACE IS TWENTY-ONE SLIDERS AND SEVEN FACE TYPES** (`faceShapes.ts`): each slider a smooth, mirrored
  field in space, eased to nothing down her neck; a type is a set of sliders (ROUND is Lena's). The room lays a
  slider's field on her skin and on her hair the first time the look moves it (`faceShapeFields.ts`: the field read at
  each of a mesh's points, its normals turned as the surface it moves turns) and weighs it with her other shape fields
  (`face:<slider>`, `fieldWeightsAt`): her hairline stays on her forehead.
- **HER FACE'S PAINTED LAYER RIDES HER SKIN.** Her eyes, brows and lips are drawn by where a point is ON HER SCULPT
  (`faceRig.ts`). That was the point's `position`, which nothing of hers moved on her head; a shaped face moves it. The
  layer reads `fabricRest` instead -- her skin's place before any shape -- which her skin's material carries once the
  fabric's program is on it (`FACE_REST_DEFINE`, said by `fabricMaterial.ts`; the room puts that program on with the
  first shape: `ensureSkinFabric`; no attribute is added, her skin has none left). A bigger eye is the eye drawn there,
  bigger; a lifted brow carries its brow. Her mouth's inside is told from the SCULPT's point turned with her jaw, so a
  longer chin is not read as an open mouth.
- **THE FACE TAB'S PANEL** (`headPanel.ts`, written by an agent, wired by the lead): HAIR (style chips and None, LENGTH,
  colour swatches: her own, the list, custom), EYES, BROWS (match her hair or custom; amount), LASHES, LIPS, FACE SHAPE
  (type chips, the sliders in groups that say how many are moved, RESET FACE), RESET HEAD. The room owns the look
  (`setHead`); the panel keeps no copy. Swatches are 32 px with 8 px between (Joshua: "it's hard to press certain
  buttons").
- MEASURED in the room 2026-11-15 (the build machine's software renderer): each of the six styles from her front, her
  side and her back, in her own copper and in six other colours, three at a short LENGTH; Lena's look whole -- black
  wavy ponytail, dark brown eyes, a rose lip, the ROUND face -- from her front and her three-quarter: her eyes and her
  lips lie where her shaped face has them, her hair on her head; and on a phone's upright screen (430 px) the panel
  used by real touches: a style, a hair colour, an eye colour, a lip shade, a face type and a slider, each landing on
  her. No error on the page. Her skin's program then: the fabric's, with `|face-rig-v3`.
- NOT DONE, AND NAMED: the BOB reads a little like a wig (a straight front cut, lumpy over her ear); LONG LOOSE HAIR's
  side falls bunch seen from her front, and under about 40% of its LENGTH its hem is a row of thin strands; a few
  wisps stand off her shoulder on the wavy ponytail and the long hair; no fringe or parting of its own to choose yet;
  RANDOMIZE leaves her head as it is; a head's look is not in the story's bake.
- **HER STRANDS' DEPTH** (Joshua, 2026-11-19, of his Local Texture Lab: "add better depth and detail on like the hair so it
  doesn't look so flat"): `node scripts/hair/height.mjs` takes the strand atlas through the lab's Convert mode (`--large 15
  --detail 100 --contrast 160`: its fine detail, not its broad form), evens it DOWN each strand (24 px: along a strand it drew
  rungs across her hair), and draws its normal map by the lab's `normalCanvas` (`hair-height-1024.png`,
  `hair-normal-1024.png`, every style's). The room wears it as her hair's NORMAL MAP (`hairMaterial.setHairDepth`,
  `HAIR_DEPTH`: strength 1, grooves 12% darker; the probe's `hairDepth({ strength, groove })`). TRIED FIRST, AND WHY NOT: the
  height's slope across the screen (as her skin's tile): strands thinner than a pixel drew a woven checker. And a FAULT FOUND
  AND FIXED on the way: three builds a normal map's frame with a back face's normal turned round, and her hair gives the
  normal back (`HAIR_NORMAL_LINE`) but not the frame -- a lock by her face went brown (`HAIR_TBN_LINE`). MEASURED in the room:
  the ponytail from her three-quarter and her back at 0, 1 and 2. Run the script again after `texture.mjs` paints the atlas.
- After anything changes her head: `tests/headLook.test.ts`, `tests/headPanel.test.ts`, `tests/faceShapes.test.ts`,
  `tests/faceShapeFields.test.ts`, `tests/faceLook.test.ts`, `tests/faceRig.test.ts`, `tests/hairStyles.test.ts`,
  `tests/hairColours.test.ts`, `tests/characterSaves.test.ts`; then the room: her head from her front and her side in
  a style and a colour that is not her own, with a face type on.

## Her opening's area and her skin round it

- Her opening's rebuilt area (`vulvaMesh.ts`) is drawn in place of her own skin there, and every point of its edge is
  one of her own vertices: WHATEVER MOVES HER SKIN MOVES THAT EDGE THE SAME. Her springs move her skin in the shader
  (`softBody.ts`: her belly, her breasts, each thigh and calf), so her skin under the area keeps all of her legs'
  springs at the area's edge and less the further in, none `VULVA_OPEN.legSpringBand` in (`vulvaPatch.ts`
  `edgeShare`) -- her lips and the skin her doors stand on carry none -- and BOTH the area and her own skin drawn
  behind it take her springs through those numbers. Her legs' weights are packed into the breasts' channels and
  are read back before they are blended (`blendLegs`, `shareLegs`). Without them the edge stood still beside her
  thigh's skin and tore as she walked (Joshua, 2026-11-12: "When walking, there is taring on both thighs"; MEASURED
  8.5 mm apart): her far side seen through it under anything worn (her own skin is not drawn behind the area then),
  and bare, her own skin behind the area standing out through it in pale chips.
- After anything changes where the area's edge lies or what her springs weigh, measure her walking: the room's
  `springSeams` probe (MEASURED 2026-11-12, her thighs' springs at 9.5 and 10.0 mm: the area's edge 0.000 mm from her
  skin at all 189 of its points, the area within 0.011 mm of her skin behind it at all 6,191, and the copies along
  her own texture seams 0.008 mm apart).

## The space between her legs (HALFWAY)

- **HER INNER THIGHS STAND FURTHER APART UNDER HER CROTCH** (Joshua, 2026-12-22, of her opening never cutting into her legs:
  "the average spacing is around 3-4""; of his mannequin, "I would make the leg to leg spacing 6cm"; of a 6 cm version and her
  own side by side, "How about between what you did and the default?"; "Let's do halfway"; of more on top -- her legs further
  out, or her inner thighs rolled out at her crotch: "Let's keep as is"). `src/sarahlab/legGap.ts`, its header has the how: a
  sideways push of her inner thighs, a quarter of it at the top of the gap (a round arch), all of it 3 cm under, eased out down
  her thigh over 30 cm and across it, her middle held, evened over her skin -- HALF of the push to a 6 cm gap. A shape field,
  `shape:legGap`, from `public/models/sarah-v2-leg-gap.bin` (`npx tsx scripts/legGap.mts`: worked out on her as the room
  draws her at 0%, `scripts/data/sarah-v2-shaped-0.bin`; run it again when that is measured again), fetched beside her 0%
  shape's file and laid with it; weighed 1, but 0 in SQUAT and RECLINE, where `birthGap.ts` holds her inner thighs 7.25 cm
  apart under her opening (measured on her body file as it was: the two would add). Hers alone. The probe's `legGap(on)`.
- MEASURED on her room 0% (`tests/legGap.test.ts`), her gap 3 cm under its top: 4.5 cm at the front of her opening, 1.9 at 3 cm
  behind it, 1.5 at 6 cm behind it -- now 5.3, 4.0 and 3.7; 14,785 points moved, 12.4 mm at the most, only straight out.
- WHAT IT GIVES HER OPENING (MEASURED offline, her own weights, the room from her opening's middle to the nearest skin her legs
  carry, each side, front / middle / back; a full opening, 10 cm, wants 5 a side): standing 2.6 / 4.0 / 5.0 (2.4 / 3.4 / 4.8
  before); legs apart 3.5 / 4.5 / 5.4; one leg up 45 degrees out, its side 6.1 / 5.2 / 4.8 and her standing leg's 4.8 / 4.0 /
  4.2 -- some 8 cm open cleanly; one leg straight up, its side 3.6 / 3.4 / 2.9 (the raised thigh's back swings in). TRIED AND
  NOT TAKEN: her inner thighs rolled out 1 cm more at her crotch (+0.3 to 0.7 cm at its front, little else, and her outer lips'
  skin spread wider); her Leg spacing +2 cm (+0.2 to 0.5 cm, and a wider stance).
- PICTURED in the room 2026-12-22 (light skin, 1x, her 0%): bare standing from her front, below and her three-quarter, off and
  on; her bikini, the painted swimsuit and the bike shorts from her front, below and behind, off and on (their edges ride her
  skin: the designed bottoms' legs-apart places were NOT measured again, so each covers the skin it covered); legs apart,
  seated and walking. No error on the page.
- NOT DONE: our own skin is laid on her 0% without it; the game skins' files on the site are as they were (a dressed export
  carries it in `shape:asExported`).
- After anything changes it: `tests/legGap.test.ts`; then the room: bare from below, a bottom from below and behind, off and on.

## BIRTH BULGE: her whole opening carried out, a hill of her skin round it

- **ON HER BODY'S SKIN, APART FROM HER OPENING'S SLIDER** (Joshua, 2026-12-22: "should act like a hill offsetting the whole
  opening outward, while the skin is smooth and blends with gentle curves"; "Keep the bulge separate from the opening"; "max
  top would be 5cm, max bottom would be 4.5cm"). `src/sarahlab/birthBulge.ts` (its header has the why): a shape field,
  `shape:birthBulge`, laid as her opening's area is made (the room's `layBirthBulge`): every point of the area and 2 mm round
  it carried straight out the way her opening faces (`VulvaPatch.restFrame`), her skin round it falling away to nothing over
  7 cm (smootherstep); all of it at her opening's top, 90% at its bottom, eased along her split (`BIRTH_BULGE.bottom`).
  Weighed by what of the bulge is laid (`VulvaPatch.bulgeShown`: its slider or a birth's, none dressed or on her seat),
  `VULVA_OPEN.bulge` (5 cm) at 1, straight with the slider; laid again when that moves (`followBulge`). One of
  `POSE_SHAPE_FIELDS`. Her opening's own 2 cm dome is as it was, under it (`skinDome`: the bulge no longer in it); her canal's
  mouth goes out with her rim (`BIRTH_BULGE_MOUTH`). A birth's own bulge (0.6 at the most) is 3 cm out now.
- WHAT WAS WRONG (MEASURED 2026-12-22, RECLINE): the bulge was a dome inside the area alone, eased to nothing near its
  edge, so opened wide her rim did not move out at all while the skin beside it stood up in spikes; and it was the larger of
  her 2 cm dome and the bulge on a curve, so 50% did nothing in SQUAT and RECLINE.
- MEASURED in the room 2026-12-22 (light skin, 1x, her 0%, RECLINE): her opening's middle out by 2.37 and 4.75 cm at a bulge
  of 50 and 100% shut, 2.55 and 5.13 opened wide. PICTURED from a still camera at 0, 50 and 100%, shut and wide open.
- NOT DONE: SQUAT not pictured; the hill reaches onto her inner thighs at her sides (her opening's area itself reaches
  her leg creases).
- `tests/birthBulge.test.ts`, `tests/skinOpening.test.ts`; then the room: RECLINE at 0, 50 and 100%, shut and open, from a
  still camera (the probe's `clipPlane` cuts a section).
- **ONE HILL, HER SKIN AND HER OPENING'S AREA TOGETHER** (IN `main` SINCE v0.9.96; Joshua, 2026-12-22: "Fix the upper
  leg/thigh first and blend it around the opening and rest of her body"; of the area's own hill, his smooth curve drawn from
  thigh to thigh over it: "part of her bulge isn't drawn… can the vertices be smoother and not look so wrinkly"; "the
  opening is in the bulge, and they share the same skin, so it's two-in-one"). His reference photographs (from the web,
  some watermarked: NOT KEPT, his to share again) MEASURED by their pixels: the bulge 2 to 2.25 times her opening's width
  (90 / 40, 78 / 37, 44 / 21 and 100 / 60 px), reaching about an opening's height above it and two thirds of one below; her
  thighs do not move, the creases between them and the bulge deepen.
  - THE HILL (`birthBulge.ts` `BULGE_HILL`, `hillShares`): its height at each point of her skin by how far ALONG HER SKIN it
    is from the skin along her split (|q| under its half-length, 8 mm across, 15 mm deep: `coreWide`, `coreDeep`; Dijkstra
    over her points welded by place), falling to nothing (`hillShare`) by `side` 4.5 cm to her sides, `front` 6.5 toward her
    mound, `back` 5 toward her bottom, eased between; then EVENED over her skin (`even`, 30 rounds of half way to the mean of
    a point and its neighbours: a way found edge by edge is a few per cent long or short by how her edges lie, and 5 cm out
    that drew the hill in wrinkles). GAME TUNING, off his pictures.
  - HER OPENING'S AREA CARRIES IT WHERE IT COVERS HER (`vulvaMesh.ts` `setBulgeSkin`, the bulge stage's first branch): each
    of its points lifted by the hill's share read on her skin where it lies (`curSrc`), made up to all of it within
    `BULGE_RIM_EASE` (2.5 cm) of her rim (so opened wide, her rim, walked down the hill's side, stays at its top), less what
    her skin under it is lifted by. HER SKIN WHOLLY UNDER THE AREA IS NOT LIFTED (`underArea`, the room's `layBirthBulge`):
    lifted, it is what the area is laid on, and wide open the area's skin by the top of her rim went up with it as the
    canal did not -- a grey patch inside the top of her opening. Her skin the area does not cover -- past the hill's edge,
    her legs' skin in its holes -- is lifted by the shape field, and the area meets it there.
  - A STRIP OF THE AREA IS LEFT OUT (`trimEdge`) ONLY WHERE THE BULGE LIFTS IT UNDER A MILLIMETRE (`TRIM_FLAT`): her skin
    behind a strip is not lifted, and left out on the hill's side it showed as a dark crack beside her thigh's top.
  - THE POSED-SKIN STEP DOES NOT PUSH THE AREA IN BESIDE HER RIM, NOR IN TOWARD HER OPENING'S MIDDLE, NOR LAY WHAT IS INSIDE
    HER RIM'S OUTLINE (`AREA_POSED_SKIN.inside` 4 mm, `near` 2.5 cm past her rim's outline in its plane): wide open her posed
    skin lies up to 7 mm under the area there (MEASURED, RECLINE), and moved onto it the area 4 to 10 mm past the top of her
    rim came in through the canal's wall -- a grey patch inside the top of her opening at BIRTH BULGE 0 (a sliver) and 100
    (a blob), there since the posed-skin step went in (MEASURED: gone with the step off; gone with it starting 1 cm past her
    rim; gone with this).
  - WRONG TURNS, EACH PICTURED: the hill the area's own by each column's foot (the first edge of the area along it, evened):
    lopsided, 3.1 cm on one side and 4 to 4.9 on the other, cut short by its holes (his red circle); her skin under the area
    lifted with it (the patch above); her skin turned from the way her opening faces counted longer, to keep the hill off
    her creases' walls (cliffs where it stopped, at the top corners); her skin behind the area told as deep as the bulge
    carried her rim (holes in the area's strips).
  - MEASURED in the room 2026-12-22 (light skin, 1x, her 0%, RECLINE): her rim out by 4.77 cm at 100% shut and 4.76 wide
    open; the area's triangles turned more than 90 degrees from 0 to 100% shut 116 before the evening, 40 after, more than
    60 degrees 1,629 and 377 (most at the top of her split and the ends of its wings). PICTURED at 0, 50 and 100%, shut and
    wide open, from her three-quarter, her front and down her split: a round hill, the same both sides, no crack, no patch.
  - FOUND, NOT FIXED (both since mended: "Her opening's skin round a wide-open rim" -- the patches were the area's back
    faces, the ragged wall its skin leaning over the rim): SQUAT wide open, white patches inside her canal at its side at
    bulge 0, larger at 100 (not the posed-skin step, not her skin behind the area); RECLINE wide open, the near side's wall
    ragged (as before). A probe that lays
    the hill again (`bulgeHill`) reads her opening's frame as she is then, not as she stood when the room laid it: measure
    from a fresh room.
  - `tests/birthBulgeHill.test.ts`, `tests/areaPosedSkin.test.ts`, `tests/skinOpening.test.ts`; then the room, fresh: RECLINE
    at 0, 50 and 100%, shut and wide open, from her three-quarter, her front and down her split.

## The skin round her opening, smooth as she is posed (IN `main` SINCE v0.9.96)

- **NO SPIKE BESIDE THE FRONT CORNERS OF HER OPENING** (Joshua, 2026-12-22, his marks on RECLINE at every BIRTH BULGE, shut
  and open: "the skin around the opening has spikes and not smooth… it's hard to tell if the dome is working… fix the skin
  around the opening before I change anything"; of a cloth sim for it: "don't do the cloth 😅 and keep it fixed").
  `vulvaMesh.ts` `AREA_POSED_SKIN` (its header has the why), `domeFallen`, `lieOnPosedSkin`, `nearestOnTriangle`. Her legs
  open her 20% in RECLINE and SQUAT, so the area's whole layout runs there. TWO CAUSES, MEASURED (her points read against
  her posed skin; `scripts/room/`-style dumps of `vulvaPoints`, `bodyPoints('posed')`):
  - HER DOME REACHED UP HER GROIN'S CREASES: it fell away by how far a point is from her rim in the opening's PLANE, and her
    groin's creases turn up out of that plane beside the front of her opening -- their skin lifted up to 7 mm and carried round
    by her thighs, turned up 100 degrees: a spike on each thigh. Now whichever is further, the plane or HER SKIN along her
    column from her rim (`domeSkin` 1: the same reach). PICTURED: with no dome at all, or this, no spike.
  - THE AREA STOOD OFF HER POSED SKIN, up to 10 mm at its outer rings (p90 1.7 to 2.0 mm): its points walked along their
    columns as she opens and evened round their rings after, a centimetre and more along her skin from where each was read,
    still carried by the bones of where it was read; and her bones blend linearly inside her triangles. Now, where her pose
    lays the area again (opening, BIRTH BULGE, her seat), each point from 4 mm out of her rim (all of it by 15 mm: `from`,
    `to`) is found again on her rest skin (the nearest of her triangles within `reach`, 3 cm, of where its column read it),
    given the weights there, and moved in her rest shape until her bones carry it onto her posed skin there, the dome and her
    lips on top. RECLINE shut: some 4,100 points moved, 5 mm at the most; wide open 3,700, 11 mm. After: p90 0.5 mm; at most
    8 mm, which is the dome's own lift 2 cm from her rim.
- TRIED AND TAKEN OUT: the layout's lift carried by her pelvis instead of each point's bones (the spikes 15 mm); BIRTH BULGE
  kept off her legs by her leg openings' line (`birthWeights.legDistance`, 1.5 cm in to 0.5 cm past): a sharp step where the
  hill stopped, on both thighs (pictured) -- the hill still reaches onto her inner thighs, a soft shoulder on her far thigh
  at 100%.
- PICTURED in the room 2026-12-22 (light skin, 1x, her 0%): RECLINE from his camera at 0, 50 and 100%, shut and wide open,
  before and after; close on each front corner; SQUAT shut and wide open, LEGS APART, on and off. Standing and walking it is
  not laid (her opening shut, no bulge): as before.
- NOT RIGHT YET, AND NAMED: at BIRTH BULGE 30 to 50% two dark dots on her far thigh in RECLINE (there before, in his own
  marked picture; gone at 70%; not the bulge's move on her thigh, not her groin's smoothing -- NOT FOUND); wide open in
  RECLINE the skin between her rim and her near thigh is a steep fold (softer than it was); a phone's time for the step NOT
  MEASURED.
- The probe's `areaPosedSkin({ on, from, to, reach, domeSkin })` switches and tunes it (lays it again); `vulva…debug().posedFix`
  says what it moved. `tests/areaPosedSkin.test.ts`; then the room: RECLINE at 0, 50 and 100%, shut and open, from his camera.

## Her opening's skin blended into her legs, in RECLINE and SQUAT (IN `main` SINCE v0.9.96)

- **THE FLAT FLOOR BETWEEN HER THIGHS ROUNDED INTO THEM** (Joshua, 2026-12-22, of RECLINE seen down her split: "always looks flat
  and weird from the middle and legs… can we blend the opening skin more into the legs so it doesn't look so flat"; of the first
  try: "A lot better, but anyway to blend that line going up at an angle?"). `birthNormals.ts` `BIRTH_BLEND`, laid with her birth
  poses' field (`compute`'s `legBlend`, the room's `birthBlend`, ON: 1). MEASURED first, a section across her opening's middle
  in RECLINE: her skin flat within 3 mm from 2 to 9 cm either side of her middle, her thighs rising from 10 cm.
  - ITS ZONE: her posed skin smoothed 120 more passes, 0.7 of the way, over her groin and the tops of her inner thighs (rest
    metres from her vulva's middle: from 2 to 5 cm in front of it to 16 cm behind, to 12 cm up, 14 down, to 17 cm out), none
    within 3 cm of her opening's middle, all of it from 5 cm (`keepNear`, `keepFar`). Her outer lips rounder and the creases
    beside them deeper from her front; the hill at BIRTH BULGE 100% a little narrower.
  - ITS LINE (`BIRTH_BLEND.front`, `fillValleys`): the valley where her thigh meets her middle runs on forward of her opening
    -- MEASURED on her posed skin in RECLINE (mean curvature, `scripts/room`-style dumps), sharpest 2 to 4 cm in front of her
    opening's middle and 2 to 4 cm out, on to 12 cm out by her hip -- past the zone's front edge: his line from beside her
    opening up and out. FILLED there, off her middle (none within 6 mm of it, all by 16): 240 passes, each point in the valley
    (its neighbours' middle further out of her) going 0.7 of the way out to it, a point on a ridge only spreading 0.07 of the
    way along her. MEASURED (RECLINE, her 0%): her crease's sharp points (over 40 a metre) 135 to 1, its p99 96 to 18 a metre;
    her mound moved 0.01 mm at the most; the field worked out in 1.2 s on the build machine (1.06 without the fill, 0.74 with
    no blend; a phone NOT MEASURED). GAME TUNING.
  - TRIED, NOT TAKEN: plain steps there (as the zone) took the crease out but sank her mound's sides 2.3 mm, 6 at the most;
    Taubin's steps left it as it was (it is her shape's own corner, not fine detail); the fill spreading 0.3 along her -- a
    few more small folds in her opening's area at its front corner (cols 108 to 116, rings 13 to 23), a dark dash there in some
    pictures (pictured, a fresh room); the fill's move evened after (its crease came back as its folds went).
  - HER OPENING'S AREA FOLLOWS IT (MEASURED: her skin under the area moved 9.3 mm at the most, the area 9.1). ITS FRONT CORNER
    ALREADY HOLDS SMALL FOLDS (9 there with the blend alone, 5 with the posed-skin step off: `AREA_POSED_SKIN`), and any change
    of her skin there moves which: a probe's toggling reads differently from a fresh room -- picture it from a fresh room.
  - PICTURED in the room 2026-12-22 (light skin, 1x readings, 2x pictures; a fresh room, the clock held): RECLINE down her
    split, from her front and three-quarter at BIRTH BULGE 0 and 100%, wide open from her front and three-quarter, with the
    fill and without; SQUAT from her side and three-quarters (the same to the eye).
  - The probe's `birthBlend(amount, { ...zone, front: { ... } }, true)` sets it and says `computeMs`. `tests/birthBlendFill.test.ts`,
    `tests/birthNormals.test.ts`; then the room: RECLINE down her split, from her front and three-quarter, at 0 and 100%.
- **HER THIGH ROUNDED AT HER CROTCH, IN RECLINE** (Joshua, 2026-12-22, of the line still seen down her split after the fill: "it's
  probably actually the upper thigh at the crotch... Anyway to curve the thighs more rounded to reduce that line?").
  - WHAT THE LINE IS, MEASURED (her posed skin cut square to it at four places; the room's camera matched offline, its view
    offset and fov from `stageShare`): a RIDGE, not a valley -- the skin beside the back half of her opening turning down
    toward her seat, about a centimetre off her middle, from 2 to 10 cm under her opening's middle at rest. Its first 3 cm lay
    inside the blend's keep (3 to 5 cm round her opening's middle): not rounded there, a corner turning some 60 degrees in a
    few millimetres. A WRONG TURN OF MINE FIRST: picked through a camera that did not match the room's (no view offset), the
    line was read as the crease where her outer lip meets her thigh.
  - UNDER HER OPENING'S MIDDLE THE KEEP IS 1.5 TO 3.5 CM (`BIRTH_BLEND.keepNearLow`, `keepFarLow`, eased over 1 cm either side
    of its height), IN RECLINE ALONE (`compute`'s `keepLow`). All round her middle it showed her skin's ragged edge over the
    top of her rim wide open; in SQUAT it put white flecks on her lips and spread the pale patch inside her opening (pictured).
    TRIED, NOT TAKEN: more passes (her thigh lowered, the corner as it was); only shaving the ridge (a notch at its top);
    Taubin's steps over it (next to no change).
  - AND WHAT THE POSED-SKIN STEP FOLDS IN HER OPENING'S AREA IS IRONED (`AREA_POSED_SKIN.iron`, `vulvaMesh.ts`
    `ironPosedFolds`): with the ridge rounded, the area's folds at its front corner (rings 12 to 15, columns 114 to 118: there
    before, hidden) showed as dark slivers beside her opening. MEASURED (RECLINE, her 0%, shut): the step folds 115 to 125
    pairs of the area's triangles (152 between its rings 4 and 26 before any of this; 35 with the step off); ironed 8 rounds,
    66 to 76 left, none seen. Each round a folded pair's points and those round them that the step laid go half way to their
    neighbours' middle as posed, along her skin there, 1.5 mm at the most, taken back through their own bones' turn; not her
    lips, not the area's last 4 rings. TRIED: moved in full (the area sank into her, her skin showed through in a speck); the
    edge's ring moved (pale flecks along her cleft, and in SQUAT beside her opening, wide open).
  - MEASURED in the room's pictures down her split (the line's brightness across it at 2x, its steepest step a pixel): 6.0 to
    2.1 and 3.3 to 1.3 at the two places nearest her opening; further out it was already soft (about 1). The field worked out
    in 1.3 to 1.5 s, as before. PICTURED from a fresh room (light skin, 1x readings, 2x pictures; plain and her own skin, and
    with the lights softened by the probe's `lights`): RECLINE down her split, from her front and three-quarter, shut, at BIRTH
    BULGE 100% and wide open; SQUAT shut and wide open from both three-quarters.
  - The probes: `areaPosedSkin({ iron })` (and `laid.folds`, `foldsLeft`, `ironed`), `birthBlend(1, { keepNearLow, keepFarLow })`,
    `lights({ hemi, key, rim, under })`, `meshVisible(name, on, nth)`. `tests/birthThighRound.test.ts`.

## Her opening's skin round a wide-open rim (IN `main` SINCE v0.9.96)

- **NOTHING OF HER SKIN LEANS OVER HER RIM** (Joshua, 2026-12-22, his circle round a lump over the top corner of her rim wide
  open in RECLINE, three-quarter: "what is that skin over the opening? If the opening is sharing the same skin, there
  shouldn't be any overlapping or is it separate?"; told it was the area's own skin, "Yeah, go ahead and smooth it").
  - WHAT IT WAS, MEASURED (each mesh hidden in turn; the area alone; its points in the posed rim's frame): the area's own
    skin on her near side (columns about 118 to 135), its rings 4 to 7 rising from her rim and leaning IN over it, 9.2 mm in
    past the rim and 10 mm above it, 553 of its points inside the rim's outline. Not the lips (with none, 8.4 mm), not the
    posed-skin step (off, the same), not the dome (`domeSkin` 0, the same), not the walk's `room` (0.85, 0.95: the same).
    The rim is laid at 4.2 cm from her opening's middle there and made round (`rimRound`, last of all) out to 5.0, and the
    rings behind it were carried less and less over `rimRings` (10 rings): the rim went out past them.
  - NOW (`vulvaMesh.ts` `RIM_CARRY`): the part of each column's move straight out from her opening's middle is carried down
    its column too, all of it at the rim, none `reach` (3) times as far along her skin as the rim goes out there (at least
    `least`, 5 mm), smoothstep between, evened round her rim `even` (3) rounds; only outward. GAME TUNING.
  - AND THE BARE AREA IS DRAWN FROM ITS FRONT ALONE (`AREA_SIDE`; her body's material draws both sides and the area took its
    settings): a turned-over sliver of it drew its back dark, its normal turned round -- black dashes beside her rim once the
    skin there moved, and the specks seen before along her lips' edges and above her split shut (pictured), and the white
    patches inside her canal in SQUAT wide open ("Found, not fixed" before: pictured gone). Her dressed area and her own
    skin behind it (`backMat`) are as they were.
  - TRIED AND TAKEN OUT, each pictured: the whole move carried down the whole column (dark slashes at the top of her near
    side where columns that were carried meet ones that were not); the outward part to the column's end; a fixed reach of
    2.5 to 8 cm; each point taken back through its own bones' turn (more slashes); more ironing (40 rounds: one slash left);
    the lips' lift kept from leaning in (8.4 mm); the walk's `room`.
  - MEASURED in the room 2026-12-22 (light skin, 1x, her 0%, RECLINE): wide open the near side 0.4 mm in past the rim (9.2),
    102 points inside its outline (553); wide open at BIRTH BULGE 100% 0.5 (0.6); half open and shut no lean either way.
    The posed-skin step finds more folds wide open (183, 109 left after ironing; 82 and 27 before), none of them drawn.
    PICTURED before and now: RECLINE wide open, wide open at bulge 100%, half open, shut, shut at bulge 100% (down her split,
    from her front and both three-quarters); SQUAT shut and wide open, LEGS APART and standing (three views); a birth at
    1:17 and 1:26 (the same). No error on the page.
  - NOT RIGHT YET: wide open the near side's skin still rises steeply from the rim (a wall, not over it); faint light flecks
    at the top of her near side and along her crease in SQUAT shut (as before).
  - The probes: `vulvaTry({ rimCarry, carryReach, carryLeast, carryEven })` (0 the carry off), `areaSide(front)`,
    `meshSide(name | 'her', side | null)`. `tests/rimCarry.test.ts`; then the room: RECLINE wide open from his three-quarter
    and down her split close, SQUAT wide open, a birth at crowning.

## Her sides under her arms

- Her sides hold still under her arms (Joshua, 2026-11-12: "make sure we can lock the skin from stretching especially if
  trying to paint"; of the ways the test showed him, "I'd do A", locked for good, the soft one): on her TRUNK below her
  armpits her arm's bones keep their share at her armpit's own height and lose it over the 2 cm under it, none from there
  down, and her raised-arm shapes (armRaiseL/R) fade the same (`scripts/sarahV2SideLock.mjs`, `SIDE_LOCK`: GAME TUNING). It
  is IN the room's body file and its KTX2 twin -- her skin, and the bikini top's lower strap, which takes the fade of her
  skin under it. The approved archive is as it was, and `tests/sarahV2SideLock.test.ts` holds the room's file to "the
  archive's numbers with the rule laid on them, and nothing else".
- MEASURED in the room (a line painted level at the strap's height, 1.244 m, with ARMS at 90, then her arms brought down):
  the line within 2.6 mm at every arm position (66.7 before); her skin under the strap 3.1 mm up with her arms level (46.3
  before). The bikini top's strap under her arms rose 50.5 mm with them (78.7 at the most) and now 0.8 (3.4): a level line.
- What it costs: a crease in the 2 cm under her armpit while her arms are raised, and the same under her BUILD -- a longer
  or shorter upper arm is taken up by the few edges at her armpit's apex (`tests/bodyBuildView.test.ts` pins it: the worst
  edge at +26 cm 6.36x before and 9.25x now, at -13 cm 2.96x and 5.90x; inside his 3.5x bar from -7 cm to +9 cm).
- Whatever is worn on her side has to move as her skin does there. Paint, cloth laid on her and parts made from her skin
  do; a part with weights of its own must take the lock (the script gives every part in her file the fade of the nearest
  point of her trunk's skin, evened along the part). The light tee's own file is left as it is: it stands off her side
  and rides up with her arms as a tee does (MEASURED in the script's header).
- A file that carries the lock is refused a second one. After anything writes her file again from the archive
  (`scripts/sarahV2Recovery/body-slim.mjs`) or rewrites her armpits' weights, lay it again; to lay it with other numbers,
  start from the file as it was before (git: 5b07495).

## A stroke held to a level

- The brushes can hold a stroke to a level (Joshua, 2026-11-12: "an option when painting to draw straight lines probably
  both either room level or body level"): LINE steps FREE, BODY LEVEL, ROOM LEVEL, in PAINT SKIN's brush and in the outfit
  editor's BODY PAINT (`levelLine.ts`, called by `skinPaint.ts` and `bodyPaint.ts`). BODY LEVEL is her own height as she
  stands -- on her STANDING SHAPE (`standingShape`: her points as she is built, before her bones pose her: her shape
  fields, her build's morphs and her belly's push, without her pose's shape fields and her motion's morphs,
  `MOTION_SHAPES`) -- so the line runs straight round her whatever pose she is painted in; ROOM LEVEL is her height in the
  room as she is posed, level with the floor. A dab lands ON the level -- where it crosses her triangles -- at its point
  nearest the finger on screen, not at the vertex under the finger.
- A held stroke is LAID ON THE SURFACE IT IS LEVEL ON (her standing shape, or her points in the room), not on her body
  file's rest shape (`fabricRest`) where the brushes otherwise work: the level is found there, and each dab chooses its
  texels (PAINT SKIN) or her vertices (BODY PAINT) by where they are there. The room does not draw her body file: her
  shapes carry her points by different amounts from one to the next (`skinSlip.ts`). MEASURED 2026-11-13 on her points
  read out of the room in her T-pose: her trunk's points within 2 mm of one height in her body file stand over 14.7 mm of
  the room's height at her under-bust and 25.7 mm across her belly; within 1 mm of one height on her standing shape, over
  1.9 mm at 0.95 m and at 0.80 m (the band itself is 2 mm), and over 4.4 to 6.1 mm in her STAND pose, which poses her
  trunk itself: the line is level on HER. The first build held BODY LEVEL to her body file's height: in the room's
  picture the line's middle ran over 38 pixels of height and its edges were torn; laid on her standing shape, 6 pixels in
  the same view, its band even.
- A stroke that starts within a finger's width of the last line carries it on at exactly its height (so a strap can be
  painted from several sides and meet itself); one that starts anywhere else starts a line of its own.
- After anything changes how the room shapes her before her bones (a new kind of shape field, a morph that is her pose's
  or her motion's), look at `standingSourceOf` and `MOTION_SHAPES`: her standing shape has to stay what she is standing.

## Her breath and her heartbeat

- Her skin breathes and her breath and heart follow what she does and the energy she has left (Joshua, 2026-11-13:
  "link up the outer skin to the lungs during breathing so the chest and belly would naturally move in and out per
  breath and synced to like stamina"). `actor/vitals.ts` (pure): ACTIVITY (rest, walk, jog, run, sprint) sets her effort,
  which lags it; above her threshold her ENERGY drains (a hard run empties her in about 14 minutes, her hardest in about
  5), easing off refills it; spent energy keeps her winded. Her breath grows first in size (to about half her vital
  capacity) then in rate; her heart from 70 to 206 - 0.88 x her age (Gulati 2010). Pregnant at term: a breath 40% bigger,
  2 more a minute, her heart 12 higher. Every number's source is in its comment.
- Her chest's share of each breath is MEASURED by how she lies (Bai et al. 2024: standing 59.5%, sitting 54.5%, on her
  back 43.2%, on her front 47.8%), constant with work (Aliverti 1997). Pregnancy moves it no one way in the research
  (Gilroy 1988: her rib cage takes the extra; LoMauro 2019: her diaphragm's share grows), so it is kept, and her lower
  ribs' widening in pregnancy is drawn instead (`breathFlare`). The room's CHEST button can fix it (50-80%).
- `sarahlab/breathSkin.ts`: her chest's front forward, its sides out (down to her lowest ribs at her sides), her belly's
  front forward; her back and her arms stay. Laid by where each point is in her rest frame (no attribute: her body has
  none left), in the vertex shader with her other soft moves (`patchJiggle`) and on the CPU the same (`breathAt` in
  `jiggleAt`), so what she wears and her paint ride it. Her trunk's width is measured from her own skin when her shape
  changes (`layBreathTable`, her arms' skin left out by their bones), and each move sweeps exactly its share of the air
  (`breathVolumes`; MEASURED in the room 2026-11-13: 690.9 mL breathed, 690.9 swept; a quiet breath at term moves her
  skin 6 mm at the most, a running breath 15 mm).
- Her lungs, heart and the organs under her diaphragm are drawn from her vitals (`ThoraxView.drive`).

## A character's own lungs and heart

- **Each character breathes and beats by numbers of her own** (Galaxy Defender, for its Mary and John, 2026-11-25: "John,
  on the male base body, breathes and beats exactly like Mary"; "Per-character lung settings, saved with the character
  and in its JSON export, as customizable defaults (not fixed by sex)"; "Nothing about stamina or endurance changes").
  `actor/vitals.ts` `Lungs` (total and vital capacity, a breath at rest, breaths a minute at rest, the biggest working
  breath as a share of the vital capacity, the most air a minute, the most breaths a minute) and `Heart` (at rest, and
  the peak's formula: its value at age 0 and its drop a year), taken by `vitalsFor` and `stepVitals` through
  `VitalsBody.lungs` / `.heart` -- left out, the female body's. A pregnancy's changes are laid on top of them.
  `vitalsFor` and `VitalsNow` say the air moved a minute (`airLPerMin`): over `mostLPerMin`, how hard breathing works.
- **THE TWO BODIES' OWN** (exported for a game: `FEMALE_LUNGS`, `FEMALE_HEART`, `MALE_LUNGS`, `MALE_HEART`, `lungsDefault`,
  `heartDefault`, `readLungs`, `readHeart`): the female body's are `BREATHING` and `HEARTBEAT`, number for number, and
  her total 4.2 L; the male base body's are GDM's (GAME TUNING within physiology's: total 6.0 L, vital 4.7, a breath 0.5,
  14 a minute, the biggest 55% of his vital capacity, 120 L a minute, 50 a minute; his heart 65 at rest, 208 - 0.7 x his
  age, Tanaka 2001). Ranges in `LUNG_RANGE`, `HEART_RANGE`.
- MEASURED: Mary to the last bit as before, with her numbers passed or left out (every felt effort and energy, weeks 0,
  20 and 40, three ages; ten minutes of each activity stepped, two resting after): at rest 14 a minute, 0.5 L, 70; at her
  hardest 46.9, 1.705 L, 80 L a minute, 181.4. John: at rest 14, 0.5 L, 65; at his hardest 46.4 a minute, 2.585 L, 120 L
  a minute, 188.4 at 28 years; held there until spent, up to 124.5 L a minute as he empties (the quicker, shallower
  breathing of spent energy, hers too: up to 82.4), 109.9 once spent. His effort and energy go exactly as hers at every
  activity.
- **KEPT WITH HER BODY** (`characterSaves` `SavedBody.lungs`, `.heart`, every number, written with each save, in its
  export; `lungsOf`, `heartOf`: a save from before is its model's own). In the room, the Body tab's LUNGS & HEART:
  each box blank until typed, her body's own in grey, a ↺ each and BODY'S OWN for all, and what they come to at her
  hardest. What is typed is kept for each body, as her head is (`typedVitals`).
- **HIS SKIN BREATHES ON HIS OWN LANDMARKS** (`SarahLabScene.ts` `MALE_BREATH_MARKS`, `breathMarksNow`): her breath's moves
  are anchored on her bones' landmarks (src/data); his were hers until 2026-11-25. MEASURED on the skeleton laid in him
  (the probe's `breathMarks`): the top of his pubic bone 2.0 cm lower than hers, the bottom of his breastbone 1.0 cm
  lower and its top 1.8 cm higher, the bottom of his rib cage at his sides 1.6 cm lower. Kept as numbers, as hers are,
  so his breath lays no skeleton. MEASURED in the room on him at his hardest: his skin sweeps 2,518 mL for 2,518 mL
  breathed, 24 mm at the most (at the bottom of his breastbone; 4.9 mm at rest). PICTURED at his 0% from his side and
  three-quarter, all out and all in.
- **HIS DRAWN CHEST BREATHES BY HIS OWN SHARE** (`breathDepth`): a breath's share of the body's vital capacity, as that
  share of hers; hers is the litres over 0.5 as before.
- **NEVER CARRYING ON THE MALE BASE BODY** (a fault found 2026-11-25, `pregnancy.ts` `carryingFor`): her PREGNANT left on
  and the body switched to his, he breathed with a pregnancy's numbers (16 a minute, 0.70 L, his heart 77 at rest), and
  his navel and his balance took her weeks. MEASURED after, her PREGNANT still on: 14, 0.50 L, 65.
- After anything changes them: `tests/lungsAndHeart.test.ts`, `tests/vitals.test.ts`, `tests/pregnantToggle.test.ts`,
  `tests/characterSaves.test.ts`, `tests/characterExport.test.ts`; then the room: her vitals line at rest and her
  hardest, MALE and his, and `breathCheck` on him.

## The pose library and the pose builder

- **FIXED POSES ANY GAME CAN READ, NOT ANIMATIONS** (Joshua, 2026-11-26: "Can you create more animations and poses other
  games can use?"; then "do fixed poses"; then "don't do the animations as it's game specific and I told the other agent
  that"). A pose is DATA (`actor/poseLibrary.ts` `PoseSpec`, the sheets in `src/data/poses/`): a name, what it is for, the
  picture it is drawn from (`ref`; his sheets are NOT kept in the repo), what holds her (`support`: her feet, a seat
  `seat` metres high, the floor), her body's turn as a whole (`body`: yaw, pitch, roll about her hips' middle), her joints'
  ANGLES IN A CLINICIAN'S DEGREES (`actor/bodyAngles.ts`) and, where a bump changes it, the same pose at her 200% belly
  (`bump`, mixed in by her belly). `posePose` makes any body's turns from it BY ROLE: the female and the male base models,
  and any rig `measureHuman` reads. How a game moves her from one pose to another is the game's.
- **THE ANGLES** (`bodyAngles.ts`, its header has every sign): her back and neck, hips, knees and ankles in the joint
  table's own terms (`JointLimits.compose` is `read` turned round: `tests/bodyAngles.test.ts` reads them back as written);
  each arm as where its upper arm points from her chest (`raise` from hanging, `toward` out / forward / across / behind),
  its twist, elbow, forearm roll, wrist, and `fingers` (0 straight .. 1 a loose fist, `FINGER_CURL`). A `reach` puts a
  wrist -- or, with `hand` and `palm` given, the PALM'S MIDDLE, the hand turned so -- at a place on her own body (a joint
  of hers and an offset in metres in that part's frame), so a hand on her hip or at her ear stays there whatever her build.
  `resolveReach` and `anglesOfTurns` read any pose back as plain angles (the builder starts from them).
- **HELD TO HER PASSIVE RANGES IN THE ROOM** (`limitedTurns` 'passive', as a birth position): her knees bend no further than
  142 degrees (the table's), so KNEELING ON HER HEELS has her just above them, and CHILD'S POSE and COBRA are written within
  her back's 80 and 25 degrees (her cobra is a low one, elbows bent).
- **PLACING HER**: turned as a whole, her hips over the room's middle, her lowest point on the floor -- or, on a seat, the
  lowest of what her pelvis and thighs carry on the stool's top (`placeLibrary`, her skin read on the CPU once a pose, size
  and build). A game without her skin is to be handed the heights (NOT DONE: the preview can measure them).
- **THE CHECK** (`actor/selfContact.ts` `throughEachOther`): each of her arms, legs and her trunk against the nearest skin of
  ANY OTHER part, a joint's blend zone among it -- a point behind that skin by more than 2 mm, square to it, is through it
  (the probe's `libraryCheck`, the preview's report). A point by her own skin's edge is level with it, not through.
- **THE PREVIEW WITHOUT A BROWSER** (`scripts/preview/pose.mts`): her or his body file, its belly laid on, skinned on the
  CPU, set on the floor, pictured from four sides, with the report -- parts through one another, joints held at their
  walls, and her named contacts' heights over the floor (`data/contacts/female-v2.json`, female only). `--fit
  body.pitch=60:95,legs.flex=60:100` searches those numbers for the pose's contacts on the floor (`lo:lo` sets one); at
  `--bump 200` it searches the pose's 200% numbers (`bump`, `bumpBody`).
- **A POSE AT A BUMP IS ITS TWO SETS MIXED** (`mixAngles`): a reach's place, elbow and hand's way on a straight line. A
  FAULT FOUND 2026-11-26: the mix dropped the hand's way (`hand`, `palm`), so at any bump but none -- 200% too, which is
  the mix at its end -- a reached hand hung as her arm left it: her hands on her hips came out with their fingers down
  her seat, 6 cm into it (MEASURED on her, the preview).
- **THE CORE SIXTEEN** (`data/poses/core.ts`, his "Pose Reference -- 4x4 Core Set"): GAME TUNING by eye off its pictures,
  the floor poses fitted by `--fit` (MEASURED on her, 0%: knees, toes and soles within 2 to 6 cm of the floor -- a contact
  site sits that far up her skin; the lunge's back knee and the stool's free foot a few cm off it).
- **TUNING A POSE** (`scripts/preview/tunePose.mts tries.json [--bump 0,200] [--where]`): a pose tried several ways, her
  body read once, each try's parts through one another and her contacts' heights; `--where` names the bone that carries
  the deepest point. It counts PART AGAINST PART only: a joint's blend zone reads 2 to 3 cm "through" at her groin and
  armpits in her rest pose (MEASURED 2026-11-26, the neutral pose: some 200 points a leg), and is left out. What it found
  in the sixteen as first written, and changed (MEASURED, 0%): a hand 2 cm into her hips (a palm's middle is half the
  hand's thickness under its skin: put 1.5 cm off it); the hand behind her head 2.4 cm into it, and its standing foot 7.6
  cm off the floor (the other foot's toes pointed under it); the THINKING arm round the BACK of her waist, 6 cm through
  it (its elbow pointed back: now under her bust, in front); the TABLET's arm across her belly 6 cm into it; the WALKING
  KEY's swinging arm 6 cm into its own thigh (swung straight back past her hips: now back and out); hands into her
  thighs kneeling 4 cm; the lunge's and the stool's hands stacked 2 cm into one another. LEFT, AND NAMED: an upper arm
  brought across her (arms crossed, the lunge, the stool) sinks 3 to 4 cm into the side of her bust -- her skin's own
  crease, as her armpit's is, hidden between the two; CROSS-LEGGED, her shins 3 cm through one another where they cross;
  CHILD'S POSE, her belly 5 cm into her thighs (her knees bend no more than 142, so her hips can not sit back onto her
  heels).
  AT HER 100 AND 200% BUMPS (MEASURED the same way): the stool's crossed legs are uncrossed by 200%, a hand on each knee
  (across her bump her forearms went 6 cm into it); the lunge's front knee goes wide and its right hand to her own hip;
  kneeling and all fours take her knees wider; the tablet's arm goes further forward; CHILD'S POSE from her 100% kneels
  wide and leans forward onto her knees (her bump on the floor held her knees 14 cm off it). LEFT, AND NAMED: at 100%,
  half-way between, the stool's right thigh 4 cm into her belly and the lunge's front thigh 4 cm (a seated or lunging
  belly resting on a thigh); all fours and child's pose, her thighs 3 to 5 cm into her bump; COBRA lies on her bump from
  her 100% (it says so: not for late pregnancy).
- **A REACH IN ONE OF A POSE'S TWO SETS ONLY** (`mixAngles`) is that set's up to half-way: child's pose's hands go to her
  knees from her 100% bump, not from her first percent. A clip from a reaching pose to one that does not reach changes
  the arm at half-way, as the poses' own angles stand (NOT DONE: the reach worked out into plain angles first).
- **THE POSE BUILDER** (Joshua, 2026-11-26: "copy and import Beyond Extinction's animation/pose builder in CCBS so I can save
  my own poses and animations and upload to you to save in the Repo, then you can just do animations between different
  poses"). Beyond Extinction's Animation Editor (bone groups turned by X/Y/Z, keys on a timeline, saved and exported by bone
  NAME) brought in with the library's own numbers: `poseBuilderPanel.ts` in the Pose tab under POSE BUILDER -- start from
  the pose she is in (any: `anglesOfTurns`), a part's sliders in degrees with -5 / +5 / reset, COPY TO OTHER SIDE, SWAP
  SIDES, what holds her, SAVE POSE (his own, on the device: `poseStore.ts`, the library's MINE sheet), keys on a timeline
  (`actor/poseClip.ts`: poses at times, eased, played and scrubbed in the room), SAVE CLIP, EXPORT ALL (`ccbs-poses.json`)
  and IMPORT. A file he sends is added to the repo as a sheet of its own. An arm put on her by a reach keeps where it is
  when he first moves one of its joints (`hooks.plain`: `resolveReach`).
  MEASURED in the built room opened as a phone (430 x 932, a touch screen, light skin; no error on the page): POSE BUILDER
  opened, HANDS ON HIPS chosen and START FROM CURRENT POSE pressed, L ARM's RAISE +5 four times by real touches (55 to
  75 degrees, her arm lifting off her hip), SAVE POSE (in MINE), + KEY, six more +5 and BACK's FLEX +5 four times, + KEY,
  PLAY (the clip played in the room), SAVE CLIP, EXPORT ALL (`ccbs-poses.json`: the pose and the clip), IMPORT of a file
  made from it with a pose of another name (in MINE, "IMPORTED 1 POSE, 0 CLIPS"). The software renderer takes a minute
  and more over each touch there: a phone's own time NOT MEASURED.
- **ONE LIBRARY POSE TO THE NEXT LAYS HER CLOTH AFRESH** (`clothPoseNow`; a fault found 2026-11-26 in the pictures, fixed
  and told): the room's pose was 'library' for all of them, so the cloth tee, a skirt and her cloth bikini bottom rode the
  jump from one to the next -- from COBRA to the LUNGE the tee, settled lying down, was thrown up over her bust. The
  builder's pose and a clip move her a little at a time and are worn through.
- NOT DONE: his other sheets (standing, stool, floor, kneeling, yoga); props in her hands (phone, tablet: named on a pose,
  not drawn); a placed pose's heights as numbers for a game; the male body's contacts measured.
- After anything changes them: `tests/bodyAngles.test.ts`, `tests/poseLibrary.test.ts`, `tests/poseStore.test.ts`,
  `tests/poseBuilderPanel.test.ts`; the preview `--sheet core --check-only`; then the room: the poses changed, and the
  builder by real touches on a phone-sized page.

## Her armpits in a held pose

- **IN A HELD POSE OF THE LIBRARY HER ARMPITS' SKIN SLIDES ALONG HER** (Joshua, 2026-11-28, of HAND BEHIND HEAD: "the
  underside of her arm looks distorted, but apparently is the texture… it could also be the arm itself, so check arm and
  texture before continuing with more"). IT IS HER ARM: MEASURED on her body file posed by the library
  (`scripts/preview/pose.mts`), her raised arm stretches edges of her skin within 10 cm of its armpit up to 28 times
  their length (half the points there past twice) and folds it over itself (699 folds within 25 cm of her shoulder, 66
  standing) -- her side lock (`scripts/sarahV2SideLock.mjs`) holds her trunk still under her armpit, so the stretch is
  all in a few rows; her skin's picture is laid on her triangles and draws stretched where they are. Not that pose
  alone: by the same reading CHILD'S POSE 53%, ALL FOURS 25%, PHONE AT EAR's raised side 26%, HANDS ON HIPS 22%, the
  seated poses 7 to 10%; NEUTRAL, TEXTING and WALKING under 1.5%.
- So (`sarahlab/armpitRelax.ts` on the pure `actor/skinRelax.ts`; the room's `keepArmpits`, field `shape:armpitRelax`,
  one of `POSE_SHAPE_FIELDS`): round each armpit (all of it within 10 cm of its top, none past 18 at rest) the folds
  the pose made are ironed out -- her own creases, standing, are left (`FOLD_OWN`: else the crease under her breasts
  was ironed flat in the seated poses) --, her skin slides ALONG ITSELF toward edges no longer than 1.3 of their own
  lengths and no shorter than 0.7 (`slack`: a mild squeeze of her bent back is not chased), is ironed again and evened
  (Taubin, 10 rounds, over what moved), and her surface's own facing is given where it moved. A side is let slide while
  2% of the points near its armpit are past twice (`gate`). All GAME TUNING but the armpits' tops, MEASURED on the body
  files (hers 11 cm under her shoulder joints and 2 to 3 cm in, his 15).
  - Laid at once for another pose of the library; anything else -- the builder's pose, her belly or her shape dragged --
    once it rests 0.4 s (`ARMPIT_SETTLE_MS`), keeping what was laid till then (a working out is half a second and
    more); never on a clip's moment, played or scrubbed (a field worked out for one moment is wrong for the next: a
    sprite sheet photographs a clip a moment a frame, and its poses with it); taken off out of the library. The probe's `armpits(on, tune)` (`ArmpitTune`: `normals`, `even`) says what it found.
  - HER BIND'S INVERSE IS NOT HER BIND INVERTED (MEASURED 2026-11-28: her mesh's `bindMatrixInverse` is a scale of 0.01
    and an offset where her `bindMatrix` is the identity): a joint at rest is read through `bindMatrix` inverted, as
    the room reads every joint -- through `bindMatrixInverse` her shoulders lay 3 mm apart at her waist's height.
- MEASURED in the room 2026-11-28 (light skin, 1x, her belly at 0%): HAND BEHIND HEAD her raised side on (51%), its
  pose's folds 962 to 29, a point moved 10.6 cm at the most, 0.45 to 0.6 s on the build machine; at her 100% the same;
  CHILD'S POSE both sides (55% and 54%), 2,488 to 92, 0.8 to 1.1 s; ALL FOURS 26% a side; HANDS ON HIPS 22%; PHONE AT
  EAR its raised side; NEUTRAL and TEXTING nothing laid. HIM, HAND BEHIND HEAD: 34%, 1,320 to 34, 13.8 cm, 1.1 s.
  PICTURED in her bikini: HAND BEHIND HEAD from her front three-quarter and from under her arm, the streaks under her arm
  gone and her top's strap under her arm running round her side (it went into her skin); CHILD'S POSE from her side, the fold out of her
  armpit gone.
- NOT RIGHT YET, AND NAMED: in CHILD'S POSE (her arms over her head, 153 degrees) the skin drawn into her armpit meets in
  a pucker where her arm joins her side, a small grey nub at its middle; a few folds stay (29 to 92); NOT MEASURED on a
  phone (a pose chosen there waits about a second, as a birth position's fields do).
- After anything changes it: `tests/skinRelax.test.ts`; then the room: HAND BEHIND HEAD and CHILD'S POSE in her bikini,
  from under her arm, `armpits()` on and off, and him.

## Her skeleton and her bare feet, laid a slice at a time

- **SNEAKERS · OFF LAYS HER SKELETON AND FITS HER BARE FEET OVER IT, AND THE ROOM GOES ON DRAWING** (a fault Joshua found,
  2026-11-24: "pressing to turn off the sneakers causes the app to lock up for about 60s, then crash/restart afterwards").
  Barefoot, her feet are fitted over her foot bones (`footCover.ts`), so her skeleton is laid (`skeletonInV2.ts`) if it is
  not yet -- all of it, in one piece of work. MEASURED in the room as a phone (430 x 932, touch; the build machine):
  140.6 s of the page doing nothing else, one task of 137 s.
- WHAT IT COST, by the profile: her skin's depth at each of her bones' 45,112 points (six rays each and the nearest of
  her triangles, `insideSkin.ts` `depthsInSkin`) every pass and every step of the fit; the distance to a triangle made a
  function of its own at every call; Math.hypot (a dozen times a plain root: MEASURED, 2e7 of each); sorting thousands of
  her points within 10 cm of each bone point for the four nearest; her feet's rounding hunting her points across a Map
  of string keys.
- NOW, WHAT IS LAID IS THE SAME: the rays' answer is kept for a point while it has moved less than it stood from her
  skin (`RaysKept`); a cell, or a triangle's box, no nearer than the nearest found is passed over; the four nearest are
  kept as they are found, the first found first among equals, as the sort had them; cells are numbers (`cellKey`); her
  feet's points are read straight through memory, in the order they were summed; a plain root where Math.hypot was.
  MEASURED against the old laying, number for number (the probe's `skeletonLaid`): her bare feet's field the same to the
  last bit; her skeleton's 45,112 points 4,909 of them moved, by 0.055 mm at the most (a root's last bit tips a point at
  its margin from one pass to the next), and so 4,275 of its weights by up to 0.027.
- AND IT IS DONE A SLICE AT A TIME (`insideSkin.ts` `Steps`, `runSteps`; `SkeletonInV2.stepped`, `footCoverSteps`;
  SarahLabScene's `inSlices`, `SLICE_MS`): each slice as long as the room took since the last, 12 to 100 ms (GAME
  TUNING), so the room draws at about half its rate while her feet are fitted and never stops. MEASURED as above: its
  work 18.8 s in 163 slices, the longest 347 ms (140.6 s in one before); on a phone, NOT MEASURED -- by the old laying's
  minute there, some 8 s of work over twice that. Left off if another
  laying, or another body, comes first. `new SkeletonInV2(...)` and `footCover(...)` still lay it at once (a probe's
  relaying, the tests).
- The probe's `skeletonLaid()`: her skeleton's points and weights and her feet's field as laid, how long it took, and
  its slices' work.
- After anything changes how her skeleton or her feet are laid: `tests/insideSkin.test.ts`, `tests/footCover.test.ts`,
  `tests/herOwnSkeleton.test.ts`, `tests/sarahSkeleton.test.ts`; then the room as a phone: SNEAKERS · OFF, its time, its
  longest slice, and `skeletonLaid()` against the laying before.
- **HER BREATH'S ARRAYS ARE MADE ONCE AND REFILLED** (Joshua, 2026-11-24: "make them once, refill them so belly changes
  don't churn memory on iPhone"). Her breath is laid again when her shape changes, at most twice a second (`layBreath`):
  her standing shape and her rest places (`breathWork`, 1.4 MB each) and each move's shape at her points
  (`breathSkin.ts` `volumeWork`, 4.2 MB) were new at every laying; so were a held stroke's surface's in the painters
  (`levelWork`: her standing shape, its heights and its normals; `LevelMesh.normals`' sums). `tests/vitals.test.ts`
  holds that a refilled laying says what a fresh one does. MEASURED 2026-11-24 in the room (every typed array of a
  megabyte and more made, counted by where it is made, over ten 1% steps of her belly): none of her breath's or a held
  stroke's after. FOUND THE SAME WAY, AND MADE ONCE SINCE: her opening's area's copies of her attributes
  (`vulvaMesh.ts` `readExtras`: her attribute copied whole, and the area's own made new, at every change -- 29.6 MB in the
  ten steps; now read where it is and the area's refilled) and her womb's wall field (`baby.ts` `wallField`, a 1.1 MB
  grid for each new shape of her womb: 68 MB in the ten steps; now the last four wombs' grids are kept and a new womb
  takes over the oldest's, `WALL_FIELDS_KEPT`, `tests/wallField.test.ts`) -- NEITHER COUNTED AGAIN. FOUND AND LEFT: her
  rest shape's shift (4.6 MB) and her pulled slip's working (about 12 MB).

## Her organs

- Her lungs, heart and diaphragm (`actor/thoracicOrgans.ts`); under her diaphragm her liver, gallbladder, spleen and
  pancreas, and her windpipe (`actor/upperOrgans.ts`, laid again with her diaphragm as she breathes; drawn by
  `thoraxView.ts`); her stomach, bowel, rectum and kidneys (`actor/abdominalOrgans.ts`); her womb, canal and bladder
  (`actor/pelvicOrgans.ts`), and her ovaries and tubes beside whichever womb she has (`actor/adnexa.ts`, drawn by
  `pelvicOrgansView.ts`).
- **Only under X-RAY** (Joshua, 2026-11-13: "all the organs and even skeleton doesn't have to actually render underneath
  the skin and be transparent... only with X-Ray mode will it all show up to help with performance"): her skeleton and
  her organs are not built until X-RAY is first used; with X-RAY at 0 none of them is drawn and none of them is stepped
  (her pelvic organs only while her skeleton's doors are in use).
- **Organ against organ** (Joshua, 2026-11-13, of her spleen pressing into her kidney and her pancreas laid low: "is it
  an easy fix?" -- "Yes."). Her own rib cage, measured on her bones, puts her diaphragm about a vertebra lower against
  her spine than a textbook's (the bottom of her breastbone is level with her T11/T12 disc), and the organs first laid
  from her landmarks alone did not fit under it. MEASURED 2026-11-13 at the end of a quiet breath out, before: her
  stomach's fundus 2.7 cm up through her diaphragm, 17% of it in her left lung; 43% of her right kidney inside her liver;
  18% of her spleen inside her left kidney, its foot below her lowest ribs; her liver up to 3.2 cm into her spine; her
  pancreas at her navel's height, two vertebrae low; 11% of her stomach in her colon. Now:
  - her liver lies in front of her spine and rests on her right kidney and her pancreas, its underside coming down beside
    them in a slope (`OFF_KIDNEYS.skirt`); her spleen is seated under her left dome's slope, in front of her left kidney's
    outer edge, within her ribs; her pancreas's neck is at her L1/L2 disc, level with her stomach's pylorus, in front of
    her kidneys; her kidneys are 2 cm lower, 6 mm nearer her spine and 6 mm further back; her colon's top is lower, its
    middle under her stomach (`ABDOMEN_PLACE`, `LIVER`, `SPLEEN`, `PANCREAS`: each number's reason is in its comment);
  - her stomach is one even turn from its fundus to its pylorus (a J: `ABDOMEN_PLACE.stomach`, `stomachLine`), flat front
    to back, its turn never tighter than its own half-size, and it is SET in place all of a piece (`tubeSetOff`,
    `tubeSetOffTube`, `tubeSetUnder`): pushed into place station by station its skin crumpled (79 of its edges folded
    back) and it held 5 to 16% less than its number. Now it holds its number to the millilitre and its skin has no fold;
  - what lies under her diaphragm is laid on what is already there -- her upper belly's organs on her kidneys (`layUpper`'s
    `kidneys`, `OFF_KIDNEYS`), her stomach and colon under and off them (`upperBelly`, `layAbdomen`'s `upper`) -- so
    another body is kept clear by the same rules;
  - what lies under her diaphragm rides its domes down all of a piece as she breathes in (`domeDrop`, `BREATH_RIDE`: her
    stomach, kidneys and the tops of her colon and her bowel with her liver, spleen and pancreas -- `abdomenView.ts`
    `ride`), so they keep their places against one another at every breath.
  `tests/upperOrgans.test.ts` holds it: none of her liver, gallbladder, spleen, pancreas, kidneys, stomach or colon lies in
  another, in her lungs or heart, up through her diaphragm, out through her ribs or in her spine, at a quiet breath out, a
  quiet breath in and her deepest breath (her gallbladder in its hollow in her liver excepted). After anything moves one
  of them, or her diaphragm, run it. MEASURED in the room 2026-11-13, her organs as drawn in her STAND pose (the
  `organsDrawn` probe), with no bump: none of them in another at a breath out and a breath in, but for her colon's
  bumps in her bowel (11 and 10 of its 576 points; 30 with her stomach full, which presses her colon down) -- her bowel
  is pressed down from above and does not yet bulge forward as her belly's skin does.
- **In a pregnancy** (Joshua, 2026-11-13: "go ahead and fix and do the last two things you mentioned"). v2's womb is a sac
  drawn rounder than a woman's womb -- its back stands through the front of her spine at every height -- so FOR HER ORGANS
  her womb's room is the sac IN FRONT OF A BACK WALL that leans forward off her spine from her promontory
  (`actor/pregnantWomb.ts` `WombWall`, `WOMB_WALL_SLOPE`; `sarahlab/wombRoom.ts`). Nothing of her womb, her baby or her
  belly is changed; the sac's see-through back, and her placenta on it, still overlap what lies behind the wall. Then:
  - her diaphragm is pushed up with her weeks, 4 cm at term (`DIAPHRAGM_RISE`, `vitals.ts` `diaphragmRise`): her lungs are
    shorter, and her heart, her liver, her spleen, her stomach and her colon's top go up with it;
  - her liver rests on her womb's top (`wombFloor`), her gallbladder on it further back, where there is room under her
    diaphragm (`bladderBack`), and her liver on her gallbladder (`liverOver`: ONE laying for what is drawn and for what her
    stomach and colon are set under; while her womb is low, exactly as with no womb). As she breathes in that seat gives
    with her diaphragm's drop, so what is under her diaphragm still rides it all of a piece (`layUpper`'s `seat`);
  - her colon has two ways round her womb (`layAbdomen`): over its top while it is low; once that would press it into her
    liver and her stomach, across her BEHIND the wall and under her stomach (`tubeBehindWall`) -- whichever leaves less
    of it in what is round it (`colonTrouble`). It changes way at one size of womb, between 50% and 73% of her bump: a
    jump, seen once as the slider passes it. Her caecum goes round her womb as before, up and to her side;
  - her bowel is packed behind the wall, and under her colon once that lies there (`packedIntestines`): by term a band
    about 4.5 cm tall and 2 cm deep -- flat, its loops kept on its face (`coiledMass`'s `relief`). A woman's goes up and to
    her sides as well; behind v2's womb there is no more room than that.
  `tests/upperOrgans.test.ts` ("her insides in a pregnancy") holds it. After anything changes her womb's shape, its wall,
  her diaphragm's rise or what lies under her diaphragm, run it and measure in the room again (her organs as drawn: the
  `organsDrawn` probe). MEASURED in the room 2026-11-13 at 25, 50, 73, 100, 150 and 200% of her bump at a breath out, at
  73 and 100% at a breath in, and at 100% at her hardest breath held in: none of them in another at 73% and at 100%
  breathed in; elsewhere a point or two -- from 100% up, at a breath out, one of her liver's 1,402 points in her left
  lung; at 100% one of her colon's 576 in her liver; at her hardest 6 of her left kidney's 270 in her colon, 3 mm --
  and at 25 and 50%, before her colon goes behind the wall, her bowel's bumps against it (2 and 18 points).
- **A full stomach** (the same instruction; then, of her whole belly moving out, Joshua, 2026-11-13: "leave the top
  fixed, but make the bottom part curve rounded... it tends to be down lower near her pelvis... like a smaller belly shape
  of around 40% on the belly slider with that side profile"): what her stomach holds beyond the room she has for it
  (`ABDOMEN_PLACE.stomachRoomMl`, 450 mL) her belly's skin gives for (`stomachGiveMl`, `bellyGive`), by a move of its own
  beside her breath's (`breathSkin.ts` `BREATH_SHAPE.full*`, `uBreathFull`; the room's `stepBreath` sizes it by its sweep,
  so what she wears and her paint ride it): low and round, its top held -- her own small bump's shape. MEASURED 2026-11-13
  off her skin, her 40% bump over her 0% belly: 62.4 mm forward at the most, 0.27 of the way up from the top of her pubic
  bone to the bottom of her breastbone, next to nothing by her breastbone (its numbers by height and across her are in
  `BREATH_SHAPE`'s comment; her 20% bump adds about 0.4 L to her belly and stands out 24 mm, her 40% 1.8 L and 63 mm).
  The move is within 0.04 of that shape above its most; below, it comes in to nothing at the top of her pubic bone (her
  bump carries her pubic area forward, a full belly does not). MEASURED in the room: 600 mL in her stomach, 150 mL swept
  and 5.1 mm at the most; a litre, 550 mL and 18.6 mm; a litre and a half, 1,050 mL and 35.5 mm -- at 0.96 m on her
  midline (the even move it replaced: 7.8 and 14.9 mm); with her bump at 40, 100 and 200% that litre and a half stands
  her belly out 36.1, 33.3 and 32.6 mm. So a full stomach is about her 20% bump and the most it holds about her 30%
  (Joshua, by eye, the same day: "about 20-30% belly size difference look right to me"). The sweep is the move's first
  order: her mesh really gains 3% more at a litre and 4% more at a litre and a half, her skin spreading as it stands
  out. `bellyGive` is the one number to turn down if it shows too much. NOT DONE: her stomach is still DRAWN no fuller
  than 450 mL. A litre in her own rib cage is a long J down to her navel that takes her colon down with it (tried
  2026-11-13 with its pylorus held and its depth kept to her belly's: set down all of a piece under her liver it sank
  8 cm and stood 2 cm out through her belly's skin) -- it wants a stem to its line, its fundus kept narrow in the notch
  between her liver's left tip and her ribs, and her colon laid under it.
- **What a breath step and a womb change cost** (X-RAY only): her liver is laid again about 22 times a breath in; its room
  over her kidneys, her pancreas and her womb is looked up some 5,000 times a laying, so those look-ups allocate nothing
  and work their reaches out once (`beanTop`'s `frame`, `tubeTopOf`). MEASURED 2026-11-13 on the build machine with a
  render running beside it: a laying 22 ms before, 8 ms now, over a womb as without; her belly's organs laid round a term
  womb 80 ms a change of womb (her stomach's fit behind the wall tries none of its forward run first).

## Her pregnancy as numbers

- **Three simple numbers and a baby counter, each one optional** (Joshua, 2026-11-13: "keep the numbers simple and easier
  to understand. The gameplay depending on the game, can then work with those numbers and adjust between them"; "Keep it
  optional, but still there like my example which can save stats per character... like now... just rename the beginning
  and end of it basically... and maybe a baby counter"). HER PREGNANCY, in the Body section (`pregnancy.ts`, kept with
  her body in her save): her BABY COUNTER (the pregnancies she has had before this one, by what each was: three small
  boxes, single / twins / triplets), her START BELLY (what WEEK 1 BELLY was), her BIGGEST BELLY and its week (DELIVERY
  BELLY, DELIVERY WEEK), her END BELLY after the birth (new: a number for a game -- nothing in the room is drawn from
  it), and under them the exact week for the belly she has now. A save's own names for them are the ones it always had
  (`firstWeekBump`, `deliveryBump`, `deliveryWeek`), with `afterBump` and `births` added. Stats and numbers: the room
  never picks her a week and never moves her between them.
- **THE RULE for a box left blank: every pregnancy adds its own amount to her belly for good** (`PREGNANCY_RULE`; his,
  as he corrected it the same evening: "I meant if a woman has triplets for example, she gains +20% to her starting
  number vs +10% for only one baby. Single: start 5%, birth 120%, end 15, 2nd birth 130%, end 25%, 3rd birth 140%, end
  35%. Twins: start 10%, birth 175%, end 25%, 2nd birth (single this time) 185%, end 35%. Triplets: start 20%, birth
  180%, end 40%, 2nd birth (single this time) 190%, end 50%... Single always adds +10% to belly size for pregnancy and
  after, twins +15%, and triplets +20%").
  - her START is what the pregnancies she has had added (from 0; a woman who began with more has it typed, and it is
    then where she last ended); her END is her START and what this one adds;
  - her BIGGEST in a first pregnancy is what its babies need -- one baby 120%, twins and triplets the chart's own 175%
    at week 37 and 180% at week 34 ("My rules on top") -- and each pregnancy after adds its own amount to her last
    (`baby.ts` `ruleBiggest`). It does NOT move with her START ("start 5%, birth 120%"). One baby after twins is 185%;
    twins after one baby are 185% too (their 175% and the 10% she had kept): his examples do not reach that one, and
    he passed it ("Looks good to me") -- it is the reading that gives the same number whichever came first;
  - what is typed wins (his Sarah: 15% -> 130% at week 41 -> 25%, her END the rule's from her typed START);
  - a week not typed is a game's to pick, a whole week from 38 to 42 for one baby (`pickDeliveryWeek`; 36-38 twins,
    33-35 triplets); the room draws her chart at the middle one;
  - after a birth a game puts one more of its kind on her counter (`bornTo`) and writes her START where she ended.
  All GAME TUNING; what was looked up behind it is in `PREGNANCY_RULE`'s comment.
- **Past the belly slider** (Joshua, 2026-11-13: "I guess anything past the 200% default slider will carry over into
  the extra depth slider which can go an additional +15%"). Her belly's SIZE is her belly slider's %, and once that is
  at its top what her Depth control adds (`bellySize`; `bellySetting` the other way, for a game): a size runs to 215%.
  Her BIGGEST is a size -- the rule's and a typed one run to 215% -- and the room reads her week at her size (`sized`).
  Below the slider's top her Depth is her shape, as it was, and not her size. GAME TUNING: his reckoning, a point of
  Depth for a point of size.
- **Her chart follows it** (`baby.ts` `herChart`): her belly reaches the chart's delivery week at her BIGGEST, so a
  first baby's 120% belly is week 40 and her 100% is week 35.3. The belly slider's "past full term" is past HER biggest
  (`bumpLine`).
- **No count is the chart, as it always was.** A save from before the counter has none (`births` null: the three boxes
  are blank and the line says "no baby count: the chart's own"), and keeps 0% -> 100% at week 40 for one baby. Sarah's
  look is one, so a probe, the story's bake, and everything MEASURED in the room before 2026-11-13 are on the chart.
  The room itself opens with her counter at none, on the rule; her counter's ↺ is no count again.
- MEASURED in the room 2026-11-13 (one page, a 430 x 932 screen). His three women read off the panel as he wrote them:
  one baby from a START of 5%, 120% and 15%, then 130% and 25%, then 140% and 35%; twins from 10%, 175% and 25%, then
  one baby 185% and 35%; triplets from 20%, 180% and 40%, then one baby 190% and 50%; and twins after one baby 185%.
  A first baby by the rule: her week 12 at 0%, 26 at 60%, 35.3 at 100%, 40 at 120%, 40.6 at 150%, 41.6 at 200%; his
  Sarah's numbers typed, 41 at 130%, and 32 typed for her 73% held; twins 37 at 175% and triplets 34 at 180%. Past
  the slider, with 210% her BIGGEST (two singles and triplets had): week 38.4 at the slider's 200%, and with her Depth
  at +10 "WEEK AT 210%" and week 40; at 190% her Depth at +15 changes nothing; a BIGGEST typed 400 is 215.
- MEASURED the same day, a first baby by the rule, her organs as drawn (the `organsDrawn` probe) at 60, 100, 120, 150
  and 200% at a breath out, and at 120% breathed in and at her hardest breath, with the same bellies measured with no
  count beside them: none in another at 100%, at 150% and at 120% breathed in; one of her liver's 1,402 points in her
  left lung at 120% and at 200% (the same one with no count); at her hardest breath at 120% a point or two of her
  colon, her bowel and her kidneys in one another and 9 of her left kidney's 270 in her colon, 3 mm (10 with no count);
  and at 60%, her week 26, her bowel's bumps against her colon (23 of its 736 points, 6 of her colon's 576) -- the
  contact the chart has at ITS week 26, her 50% (21 and 7), where her womb's top is at the same height to 0.1 mm
  (1.0887 and 1.0886 m): before her colon goes behind the wall, it is her week that says where her womb stands, and the
  rule reaches a week at a bigger belly. With no count her 60% is week 28.8, and clear. Her baby is never bigger for
  her belly by the rule than on the chart (the chart's % is at most her own: tested), and at full term it is drawn the
  same either way -- 51.0 cm, 3.46 kg, 1% smaller to fit -- on the chart at her 100% and by the rule at her 120%.
- **HER BELLY GROWS ON A CURVE, NOT A STRAIGHT LINE** (Joshua, 2026-11-19, of a character typed START 10%, BIGGEST 150%
  at week 42, whose belly went from 80% to 150% in her last two weeks: "70% size difference over 2 weeks is quite large…
  does pregnancy belly size kind of look like a power curve starting small at first, but accelerating in the 3rd
  trimester?"; of an even line and the curve, "Maybe a hybrid"; "Yes, so hybrid"). `baby.ts` `BELLY_CURVE` (0.5),
  `bellyGrown`: from week 12 to her delivery week the share of her growth is half an even line and half a square of the
  share of those weeks gone. HER OWN CHART IS HOW FAR ALONG SHE IS (`HerChart.anchors`: her belly %, 0 at her START, 1 at
  her BIGGEST), her week read through the curve from 12 to HER delivery week -- so a delivery week past 40 is no longer
  squeezed into the chart's oversized top. The chart itself (`BUMP_WEEKS`, nothing typed) is on the curve from 0% at
  week 12 to its delivery belly (one baby 100% at 40, twins 175% at 37, triplets 180% at 34; twins were 100% at week 32
  and triplets at 29, straight), then on straight to 200% (42, 38, 35). PAST HER BIGGEST it is as before, a % of the
  chart for each % of her belly: her baby is never bigger for her belly than on the chart (`tests/pregnancyRule.test.ts`).
  His character: 10% week 12, 49% week 24, 77% week 30, 111% week 36, 136% week 40, 150% week 42 -- 2.6% a week at first,
  7.2 at the end. The room opens her on a first baby by the rule (120% at 40): 60% is week 29.3 (26 on the straight line),
  100% week 36.8. WHAT IS WRITTEN BELOW OF WEEKS AT A BELLY % WAS MEASURED ON THE STRAIGHT LINE. `tests/kickWeeks.test.ts`.
- **AT HER START SHE IS WEEKS 1 TO 12** (Joshua, 2026-11-19: "I want one character to have a 10% starting belly, be at
  150% at 42 weeks, and end up with a belly size of 30%… But it kept saying she was 12 weeks at 10%"). Her belly does not
  show before week 12 (`EARLY_WEEK`), so her START belly is every week to 12: the panel says `1–12` there, not 12
  (`atHerStart`). A week to 12 typed at that belly is kept as her week (`herWeek`), and with no START typed that belly IS
  her START; one typed over a START typed under it is not used, and says so. Her chart past it is as it was.
  `tests/earlyWeek.test.ts`.
- **EXACT: HER BELLY TYPED, OR PICKED FROM A LIST THAT NARROWS AS IT IS TYPED** (Joshua, 2026-11-19: "the option to type a
  specific amount like max belly and stuff… like exactly 30%, or 76%… a scrollable list with a smart look up so if you
  start typing 5… it will only show things starting at 5 like 50-59"). `valueLookup.ts`: `valuesStartingWith` (pure)
  and `attachLookup`, a list fixed to the screen under its box, rows 32 px. Under the belly slider (`bumpExact`; Enter
  or a row tapped) and on each of HER PREGNANCY's boxes, each in its own range. MEASURED in the built room as a phone
  (430 x 932 at 2x, real touches): 5 typed listed 5% and 50-59%, 56% tapped set her belly to 56; 76 and Enter, 76; in
  BIGGEST, 1 listed 1, 10-19 and 100-199 (111), 150 tapped set 150. `tests/valueLookup.test.ts`.
- After anything changes the rule, her chart or the panel: `tests/pregnancyRule.test.ts`, `tests/pregnantToggle.test.ts`, `tests/earlyWeek.test.ts`.

## Her baby's kicks by her week

- **They follow her week, as a real pregnancy's do** (Joshua, 2026-11-19: "Baby kicks should follow her pregnancy week…
  Right now the baby moves and kicks show on her belly at any week"). `baby.ts` `kickStage(week, deliveryWeek)`,
  `KICK_WEEKS`; the room works it out each step from her chart (`herWeek`, `herChart().deliveryWeek`: a typed week, her
  START, BIGGEST and delivery week) and scales how often her babies move (`often`, times BABY KICKS) and how big a kick
  shows on her belly (`seen`): none before week 16; felt, rare, and nothing on her belly to week 22, `firstFelt` (19, HIS
  TUNING NUMBER: a first pregnancy's average) the week they reach `felt` of their most; from 22 they show, a quarter size
  at first, both growing to their most by 28; their most to 36, or to 4 weeks before her delivery week (twins 37,
  triplets 34) if sooner, then down to 0.8 at it. Twins and triplets the same weeks. BABY KICKS still scales how often,
  0 none. The KICK button still starts a kick at any week; her belly shows it as her week does.
- Its sources are in `KICK_WEEKS`' comment: MKUH NHS "Fetal movements in pregnancy" (18 to 20 weeks most; 16 for a woman
  who has been pregnant before; after 20 for a first; rising to 32 weeks, then level -- NOT less toward the end, so his
  "a little less" is kept to 0.8), Cleveland Clinic "Quickening", the American Pregnancy Association. Week 22 for a kick
  seen from outside is his (GAME TUNING): none of them says.
- `tests/kickWeeks.test.ts`.

## Her baby's birth

- **While she is pregnant, from RECLINE or SQUAT; no size of belly is asked** (Joshua, 2026-11-02, the two positions;
  2026-11-14, of the belly: he set one that morning -- "only when pregnancy is on and the belly size is greater than 90%"
  -- and took it back the same day: "let's remove the minimum pregnancy limit as that's automatically set from the max",
  read as: her belly at a birth is her BIGGEST BELLY's to say, not a second number's). `birthSequence.ts` `BIRTH_NEEDS`,
  `birthNeeds`; the room's `beginBirth`. The birth's buttons and its TIMELINE are dimmed while she is not pregnant, and
  the birth's line says what is needed next ("BIRTH · not pregnant (PREGNANT · ON)", "BIRTH · from RECLINE or SQUAT").
  MEASURED in the room: BIRTH on at 73% and at 20% of her belly; and a birth played through at 20% and at 0% (on the
  chart her weeks 17.6 and 12: a baby of 21.5 cm, and one with a head 1.5 cm across), RECLINE and SQUAT -- its body within
  2.3 cm of its way from 0:62 to 0:98, its feet at 61 degrees from 0:91, born at 1:40 as at any size, no error on the page.
- **Her pregnancy ends with the birth** (Joshua, 2026-11-14: "just keep it simple and automatically turn off the
  pregnancy state after birth"). Once her last baby is out of her (`pregnantAt`: its 'after', what the birth's line calls
  born; with twins and triplets the last of them) her state is off: PREGNANT · OFF, as it is kept with her, and HER
  PREGNANCY's line says "not pregnant". The birth on the clock is drawn to its end all the same -- her newborn on her,
  its cord, her placenta: what draws her asks `carrying()` (her state, or a birth on the clock), what she IS asks
  `pregnant()`. It is the clock's, as all of the birth is: dragged back before then she is pregnant again, and RESET puts
  her back as she was before it, pregnant. Her state switched by hand with a birth on the clock, or another body put on,
  puts the birth back first (`setPregnancy`). Nothing else of hers is moved: her belly slider and her baby counter are as
  they were (her END BELLY and one more on her counter are a game's to write). MEASURED in the room, one baby, RECLINE at
  150%: PREGNANT · ON at 1:39.9, OFF at 1:40.1 with "BIRTH · born"; her newborn on her at 1:45 and her afterbirth at 2:05
  drawn as before; dragged back to 1:00, ON; RESET, ON and "BIRTH · not started"; PREGNANT pressed once it is born, the
  birth put back and ON; pressed in labour, the birth put back and OFF, BIRTH dimmed. Twins: ON once the first is born
  ("baby A born · B next", 1:40 of 3:18) and at 2:32; OFF at 2:33 with "born · 2 of 2"; RESET, ON. Triplets: ON once
  the first is born (1:40 of 4:01), once the second is ("baby B born · C next", 2:33) and at 3:25; OFF at 3:26 with
  "born · 3 of 3"; dragged back to 2:48, ON; RESET, ON.
- **It begins where she is** (of a birth played from BIRTH OPENING at 40%, her belly at 150%: "the opening didn't sync up
  as when I tried it, I set the start at 40% opening before I pressed it"). By hand BIRTH OPENING opens her opening and
  her cervix together. A birth then took what was set as a floor under all of it: MEASURED on v0.9.22, four seconds in
  the line said "Cervix 2.7 cm" beside an opening drawn 4.0 cm (labour began from 1 cm whatever was set), and once her
  baby was born she stood at 40% for good. Now (`birthBeginsAt`, `BirthEvents.openFrom`, `BirthMoment.held`): her cervix
  is never less than she began; its clock starts at the contraction that takes her further (40%: the second, 0:08 FAST,
  0:40 REALISTIC), never later than the one her baby's head begins to settle in; her opening is held that open until her
  first baby's head is born, and from there it is the birth's -- as wide as what passes, easing back after to what her
  legs have her (`vulvaMesh.ts`: while a birth holds her, what was set by hand is left out). BIRTH OPENING's slider is
  off while a birth has her and says where it began; RESET gives it back as it was set. MEASURED in the room, RECLINE at
  150% from 40%: "BIRTH · labour · Cervix 4.0 cm · not yet · Opening 4.0 cm" as it begins; her cervix 4.6 cm at 0:13, 6.3
  at 0:20, 10.0 by 0:38; her opening 4.0 cm until its head, then 8.5, 10.0, 9.3 as its body passes, 3.5 as it is born,
  2.5, 2.0; after RESET 40% again. From 0%: the clock at 0:00, "Cervix 1.0 cm", her opening her legs' 2.0 cm until its
  head, then the same.
- **Her legs open her** (Joshua, 2026-11-14: "how far the 🦵 legs are spread apart does naturally open the opening to a
  max of 20% in recline and squat, legs apart would be 12%"; first, 2026-11-02, 15% and 30%). `legsOpen.ts`, pure: how
  far her thighs are spread ACROSS her (`legSpreadDeg`: each thigh's lean out from her hips' line -- a walk's stride,
  37 degrees between her thighs in space, is not a spread) through `LEGS_OPEN.table`: closed to 28 degrees, 12% from 36
  to 62, 20% from 90. In every pose, a birth or not: her skin-made opening had been held shut out of a birth since
  2026-11-11. Nothing is drawn under what she wears; her cervix opens by hand and with a birth, not with her legs; with
  her skeleton's doors in her opening's place (a probe's) it is as it was. BIRTH OPENING's line says what her legs add
  ("BIRTH OPENING 0% · her legs open her 12% · 1.2 cm across"). MEASURED on her own bones, across her, at 0, 100, 150 and
  200% of her belly: standing 0, 8, 11 and 14 degrees; LEGS APART 36, 47, 54 and 60; SQUAT 103, 111, 113 and 116; RECLINE
  93, 101, 104 and 108; walking up to 14 at 150% and 17 at 200%; seated 22 at 150% and 31 at 200% (5% open there). And
  with nothing worn, at 150%: closed standing, 12% drawn in LEGS APART, 20% in SQUAT and in RECLINE.
- **Her bones are read off HER skeleton** (the fault found that day, fixed and told as he asks). Her model carries her
  baby once it is loaded -- its holder hangs from her spine -- and its skeleton has 71 bones to her 68, so "the skinned
  mesh with the most bones in her model" (`HumanRig.ts` `findSkinnedMesh`) was her baby's from then on. MEASURED with her
  baby loaded, at 150%: the room's angle between her thighs read 169, 169, 171 and 169 degrees standing, in LEGS APART,
  in SQUAT and in RECLINE (11, 54, 112 and 104 on her own bones), so her pose's opening stood at its most through every
  birth; and seated she was set 23 cm too low, her ankles 10 cm under the floor (now 13 cm over it, as standing). The
  room reads her through `herSkinned()`, which leaves out what hangs in her baby's holder -- her legs' spread, her
  torso's lean, her place seated, her legs' springs, what a garment's file is bound to, and the probes' aim. A model
  with as many bones as her baby (`sarah-base.glb`: 71) does not show it.
- **Its body lies along her canal** (Joshua, 2026-11-14: "the baby wasn't bending down the tube"). `birthAlong` lays what
  of it is in her along her canal, and on up the way her canal comes from; it was switched on only for her skeleton's
  doors. Her skin-made opening (the room's own since 2026-11-11) holds v2's canal's top at the middle of her pelvis --
  15 cm of canal that turns up into her womb -- and her baby was still one stiff length down it. Now wherever her canal
  is held (`canalHeld`, `alongCanal`). MEASURED, RECLINE at 150%, the joints of its back and legs against her canal's
  middle line carried on (the probe's `bodyOnWay`), at eight moments from 0:62 to 0:98: stiff, up to 19.9 cm off in her
  canal and 30.1 cm above it -- as it crowned its legs lay straight on back from her opening, not up into her womb; laid
  along, never more than 5.9 cm in her canal, 4.8 above it and 6.6 out of her (its neck's joint lies 5 cm off the line
  its head's middle rides, and its hips and knees stand off its own middle). SQUAT at 150% within 6.4; RECLINE at 100%
  and 120% within 4.9; twins' first within 4.5.
- **Its feet as its straight body has them** ("the feet was flat"). Made long, only its thighs and shins were turned:
  each foot kept the angle it has curled in her womb -- MEASURED on the model's bones, 112 and 119 degrees off its shin's
  line, its toes drawn up past a right angle -- while its straight body was baked with its feet at 61. `baby.ts`
  `pointFoot`, `DESCENT.footOff` (61: the straight body's own, MEASURED on `sarah-baby-straight.glb`): turned at its ankle
  as its legs straighten. MEASURED in the room: 105 and 111 at 0:62, 68 by crowning, 61 from 0:88 until it is born.
  NOT TOUCHED: lifted onto her its feet go back to its curl's and past (122 to 147 degrees with its stretch).
- **ITS HEAD COMES OUT OF THE MIDDLE OF HER OPENING, AS HER OPENING IS** (Joshua, 2026-11-19: "the opening, opened a little
  late and the baby's head appeared to be off centered at first… The head poked through the skin at a few spots"; then, of
  her opening drawn wide and off its middle round the head: "Don't move the opening to proportions that is unrealistic to
  fit the baby's head, that doesn't happen and looks weird…. Just shift the head in the right place"). `SarahLabScene.ts`
  `BIRTH_STRAIGHT`: over the last 10 cm of her canal its head's way (and its body's, `birthAlong`) is brought onto the
  straight line out of her opening's OWN middle, square to it (`vulvaMesh.ts` `mouthRest`: as her bones carry it, before it
  is drawn round anything), all of it from 4.5 cm before her opening, and on out along that line; and her opening widens to
  its own round shape as a sphere 1.25 times its head's meets it (the head as drawn reaches further forward than its 4.3 cm
  sphere). MEASURED in the room, RECLINE at her 73%, before: from 1:10 to 1:17 its hair stood through her skin under and
  beside her opening, shut at 2 cm, and from 1:20 it sat high in her opening with a crescent of her open beside it. After:
  nothing through her skin at 1:10, 1:14 and 1:16; her opening widening from 1:16; the head in its middle from 1:17; born
  with its cord at 1:40 as before; SQUAT the same from her front. TRIED AND TAKEN OUT the same night: her rim following the
  head sooner (0.5 of its way down) and her perineum bulging sooner -- the head stood out further.
  THEN (2026-11-20, his marks on those pictures: "the first 4 frames, I see the head poking through the skin at the bottom,
  the next 6 frames, the center of the head is slightly off center to the top and there is a gap at the bottom"): it comes
  to her opening 4 degrees in from her front (`tiltDeg`) and is let down 1.2 cm toward her perineum (`drop`) from 7.5 to
  4.5 cm before her opening (`dropFrom`, `dropFull`) AND ONLY AS HER OPENING OPENS round it (`openFrom` 0.3 to `openFull`
  0.8: let down while she is nearly shut between pushes, it stood through her skin under her opening at 1:14). And her
  opening's middle (`mouthRest`) is read on her rim BEFORE the round that draws it round the head (`iter === 0`): read
  after, it was the middle of a rim already drawn round the head, which the head was then steered to -- MEASURED, the
  head 2.4 cm across her one moment and 2.1 the other way the next; now 0.0 at every moment. MEASURED in the room,
  RECLINE at 73%, the head's middle in her opening's frame (the `birth` probe's `headInMouth`): across 0.0 from 1:06 to
  1:22; toward her perineum 0.8 to 1.0 cm from 1:17 on. Pictured at 1:12, 1:14, 1:16, 1:17 to 1:20: nothing through her
  skin, the head filling her opening (the pink seen past it from her side is her opening's inner wall).
- After anything changes the birth, her canal, her legs' poses or its poses: `tests/birthBegins.test.ts`,
  `tests/legsOpen.test.ts`, `tests/babyFeet.test.ts`, `tests/babyAlong.test.ts`, `tests/herOwnSkeleton.test.ts`,
  `tests/birthSequence.test.ts`; then the birth read in the room (the `birth` and `legSpread` probes).

## Her belly in RECLINE and SQUAT

- **Her belly is her body's, not her thighs'** (Joshua, 2026-11-16, RECLINE and SQUAT at 200%, on the full skin and the
  light one: "the lower belly shape looks flattened and it appears the womb skin pokes out just a little bit. The
  underbelly also looks flat squatting"; "maybe because of the leg positions it ends up accidentally pulling the
  underside of the belly, altering the shape"). It does. MEASURED in the room at 200% in RECLINE: the skin low on the
  front of her belly is carried 0.09 by a THIGH, and at her middle by her left thigh on one point and her right on the
  next -- 35 mm apart once her thighs are drawn up 104 degrees. `hipTurn.ts` `BELLY_HOLD`, `bellyHold()`: skin that
  stands far from a hip joint AS SHE IS SHAPED (none within 10 cm, all from 22) and that a thigh carries less than a
  fifth of is carried by her body's bones alone and takes none of the hip's turn -- by her belly's size, none to 100%
  (everything measured there is as it was), all from 150%. Laid with the hip turn's field (`HIP_TURN_FIELD`) in RECLINE
  and SQUAT (`bellyHeldHere`; the `bellyHold` probe switches it, and SQUAT alone).
  - Its body carry is evened from the skin round it (`evenBody`): her file keeps four bones a point, and where a thigh
    has a share one of her body's bones has lost its own.
  - By where it stands, not by her belly follow weight: that tore a line along her flank where the paint falls away.
- **Her soft belly's moves reach her flanks** (`softBody.ts` `softShare`, `BELLY_SOFT_HOLD` 4). Leaning back her belly
  is told shallower (his rule 1: 16% at 200% in RECLINE), each point by how far it stands out TIMES its belly follow
  weight -- painted for her bounce, 1 on her front and falling away over her flanks. At 200% most of her belly is
  flank: her front came back whole, a flat face with a ledge round it. A point takes 1 - (1 - weight)^4 of the soft
  moves; her womb's sac the same. Standing at 100 and 200% pictured after: round, as it was.
- **Her navel is laid on her without the hips' field, which is put back over it** (`layNavel`). The piece
  (`navelPiece.ts`) lays the skin inside its ring on one smooth surface fitted to the ring IN HER REST SHAPE; the hips'
  field is not smooth there (each point's own way back from where a thigh's share would take it), so the piece smoothed
  it away inside its ring and left it outside: a raised patch with a ragged edge round her navel, 6 to 14 mm. HOW IT
  WAS FOUND, after soft belly, the poses' smoothing, her seat, her knees, the crease repair, her baby, the field's
  normals and its body carry were each ruled out by a picture: her points as her bones alone carry them (the
  `bodyPoints('posed')` probe), the hold on against off -- SMOOTHER held (0.36 mm from its neighbours' mean across the
  394 edges where a thigh's share begins, 0.91 not held). No step in her skinning: so it was laid after her fields.
  MEASURE HER POINTS BEFORE A SIXTH PICTURE.
- **Her knees are not turned round in RECLINE either** (Joshua, 2026-11-16, of her calf behind and just under her knee:
  "needs to match the look of squat regardless of outfit… recline looks off and pitches too small, squat is better and
  more natural looking"). `kneeTurn.ts`'s turn (on in RECLINE since 2026-11-02, off in SQUAT since 2026-11-04) is off
  by default (`SarahLabScene.ts` `kneeTurnOn`; the `kneeTurn` probe switches it on). MEASURED in the room at 0%, the
  light skin and the full one alike: turned (3,827 and 3,969 points, 33 mm at the most) the top of her calf was drawn
  in thin with a hook behind her knee; not turned it is full, and the front of her knee is round at RECLINE's bend, at
  0 and 150%. Her knees' smoothing (`BIRTH_KNEES_FIELD`) stays: without it the back of her knee is torn.
- **SEATED, HER BODY IS ONE PIECE AND EACH LEG ANOTHER, AS IN RECLINE AND SQUAT** (Joshua, 2026-11-20, from under the
  stool at 0 to 200%: "at 0% belly size there is no pelvis, lol, it's all hidden"; "it's okay if the legs alter shape to
  fit the belly a little"; 2026-11-21, of a room between her thighs laid alone: "The belly looks like a flat piece of skin
  in front… it is not blended yet from standing to sitting… don't push until correctly fixed"; and "you can render
  standing to sitting and see… what angle and when it messes up"). `SarahLabScene.ts` `sitWay`, `sitWeightsShare`,
  `sitTenths`, `sitRoomHere`, `keepBirthRoom`.
  - WHERE IT WENT WRONG, MEASURED in the room going from standing to seated at 0% (the probe's `sitReading`: each hip's
    bend, her legs' spread, how far her inner thighs near her crotch have come inside where they stand standing): fine to
    about 55 degrees of her hips' bend; by 75 the tops of her thighs rise over her groin and cover her mound and her vulva,
    her lower belly ending in a flat ledge (seated: 84 degrees). Her inner thighs come NO nearer her middle than standing
    (1 mm at the most): it is her skinning -- the skin of her groin is half her thighs' -- not her thighs closing.
  - SO SEATED SHE WEARS WHAT RECLINE AND SQUAT WEAR: "the leotard" (`birthWeights.ts`: her belly, mound and vulva her
    pelvis's, each leg its thigh's, across a soft band at each leg opening); her hips turned round in that band, not
    averaged (`hipTurn.ts`; eased in by her thigh's share of a point, `SIT_HIP_EASE` 0.15 -- turned from a fiftieth at
    once, a dashed hairline across her belly's flank at 100%, MEASURED; `tests/hipTurnEase.test.ts`); and her groin
    smoothed (`birthNormals.ts`, with no half-turn, her hips being turned).
  - HER BELLY IS NOT HELD SEATED, AS RECLINE'S IS (`sitHoldOn` false; Joshua, 2026-11-21, of v0.9.66 at 150 and 200% from
    his phone, low in front: "100% and below is good, after 100%, you can see it changed the front profile and the sides
    of the belly is like sucked in… the side profile is good, it's the front profile"). v0.9.66 held it (`BELLY_HOLD`:
    none to 100%, all from 150%): her bump's far skin carried by her body's bones evened, which lean with her spine
    seated, while the leotard keeps what is under it with her pelvis -- a crescent tucked in along the lower sides of her
    bump. MEASURED in the room: the hold moves 3,750 to 3,850 points of her belly at 150 and 200%, up to 47 mm; at 100%
    none over 1.2 mm; her side profile the same either way. Pictured from his view at 100, 150 and 200%, v0.9.65,
    v0.9.66 and without the hold: no crescent; the lower belly runs down into her groin as it does at 100%.
  - HER BUMP KEEPS ITS STANDING SHAPE, CARRIED AS ONE PIECE, A LITTLE LOWER IN ITS MIDDLE (Joshua, 2026-11-21: "before
    looked better as it kept the rounder belly and also sat lower… below the belly into the pelvis/opening, keep your
    fix"; then, of v0.9.67: "lower the belly more and maybe right in the middle of the belly a slight sag/downwards dip";
    "make sure the belly shape from the side and front doesn't change, 73% is changing from the front view like 200%
    did"; "fix the hips, the skin is not closing leaving some gaps"). `sitBelly.ts`, field `shape:sitBelly`: each point
    of her bump where it stands STANDING (her own weights, her standing bones read for a moment, her seated correctives
    left out), moved by the one turn and carry that best take the top of her bump from standing to seated (`rigidFit`:
    her own weights, which give her thighs none of it there; MEASURED 1.1 to 2.3 degrees), let down under its middle
    (`SIT_BELLY.sag` 1 cm at 200%, a bell 8 cm either side of her middle, all of it at its lowest and none half-way up
    it), taken back through the leotard's weights. Laid by her bump's FOOTPRINT -- how far her 200% bump moves each
    point from her 0% belly over the most it moves any, 0.15 to 0.5 (her mound is 0.12, MEASURED down her middle) --
    times her bump's size (none at 0%, all from 50%, `grow`). Her hips' turn and her groin's smoothing are kept off it by
    the same share (`SitBelly.under`). GAME TUNING all.
    - v0.9.67 HAD laid her OWN weights' place by how far over the under-belly line a point stands (`hoopInside`): her
      thighs' share of her bump's lower sides pulled them, and the line ran across her lower back and her hips, where her
      own weights and the leotard's differ and its value steps between her leg's skin and her trunk's -- a ragged tear
      across the top of her seat (pictured at 200% from behind with the field on and off). The footprint touches nothing
      behind her (MEASURED: none of its points behind her rest middle).
    - 2 cm of sag let her bump over her mound at 200% from in front and low (past his red line, just over it); her flat
      belly carried so at 0% stood forward of her mound in a fold (44 mm at the most): hence 1 cm, and `grow`.
    - MEASURED in the room (light skin, 1x; her points against her standing points): her bump's shape, any two of its
      points' distance apart against standing, p50 / p95 0.4 / 1.7 mm at 50%, 0.8 / 2.7 at 73%, 1.0 / 4.1 at 100%,
      2.1 / 11.4 at 150%, 2.4 / 18.2 at 200% (the sag); v0.9.65 1.2 / 4.0 to 8.7 / 26, v0.9.66 4.0 / 21 to 13.8 / 60. The
      lowest of her bump 58.1, 58.0, 57.8, 57.8 and 57.8 cm off the floor at 50, 73, 100, 150 and 200% (v0.9.65 57.7 to
      60.1, v0.9.66 59.1 to 62.8). Her bump's points under the top of a thigh (a 1 cm grid of her thighs' tops): 12 (7 mm
      at the most) at 73%, 25 (10 mm) at 100%, none at 50, 150 and 200% (v0.9.65 more at each). PICTURED at 0, 50, 73,
      100, 150 and 200% from his view, in front low, close under her bump, her side and behind; and going from standing
      to seated and back at 200%: no tear behind her, her mound and vulva under her bump at every size.
    - The probe's `sitBelly(on, { from, to, sag, sagHigh, sagWide, grow, normals })`, `sitBellyMask()` (her footprint
      as laid). `tests/sitBelly.test.ts`.
  - SEATED, THE SIDE AND THE BACK OF HER HIPS KEEP HER OWN WEIGHTS (Joshua, 2026-11-21, of her seated side profile at 0
    and 100%, the leotard's beside her own weights: the leotard's crossed out, her own ticked -- "keep the fix on… looks
    better"; `birthWeights.ts` `SIT_KEEP`, `apply`'s `keep`, `keepOf`). The leotard's leg opening runs up the side of her
    hip, and seated the skin on its leg side swung up with her thigh: a hollow diagonally across the side of her hip, and
    her seat an upright wall, its fullest point 24 cm over the stool and its foot 7 cm further forward (MEASURED, sections
    of her posed skin at 100%). Now behind her hip joints (from 2 cm in front, all by 3 cm behind) and out at her sides
    (from 10 cm out, all by 14, no more than 8 cm in front of her hip joints) her skin keeps her own weights; her front --
    belly, mound, vulva, the creases of her groin -- and the strip behind her vulva (within 3 to 5 cm of her middle, near
    her crotch) stay the leotard's. SQUAT and RECLINE are as they were (no `keep`). GAME TUNING. MEASURED in the room
    (light skin, 1x, nothing worn): her seat's points where her own weights put them (its lowest 47.8 cm off the floor,
    46.4 with the leotard's); her bump's points under the top of a thigh 11 (7.6 mm) at 73% and 14 (7.6) at 100% (10 and
    11 before). PICTURED at 0, 50, 100, 150 and 200% from her side, her three-quarter behind, his view and close under
    her bump: the side profile of her own weights, her mound and vulva in view as before; going from standing to seated
    and back at 100%: smooth. The probe's `sitKeep(on, tune)`. `tests/sitKeep.test.ts`.
  - FROM STANDING TO SEATED AND BACK: the leotard's weights all at once as she sets off (standing, weights move nothing),
    and its fields worked out ONCE on her SEATED pose as she sets off (`sitAsSeated`; kept as she stands again) and laid
    as far as she has sat, in `SIT_LAY_STEPS` (10) steps -- each her fields laid again (MEASURED: 25 ms a step on the build
    machine; working them out 1.1 to 1.7 s, once, as she sets off -- as RECLINE's are as it is pressed). The weights
    eased in by tenths instead tore a ragged line along each groin crease on the way (her weights blended past four bones
    a point and the smallest dropped, point by point): MEASURED, and not done.
  - TRIED FIRST AND TAKEN OUT: the birth poses' room between her thighs laid in SIT (`birthRoom.ts`; no change he could
    see), then a room of its own twice as wide (`SIT_ROOM`, 7.5 cm off her middle) -- pushed every point of her inner
    thighs to one plane and stretched her mound between: his "flat piece of skin". The probe can still lay one
    (`sitRoom(true, normals, tune)`; `sitRoomOn` false).
  - MEASURED in the room 2026-11-21 (light skin, 1x, nothing worn): seated at 0, 50, 100, 150 and 200% from her front,
    his low view, her three-quarter and her side: her lower belly runs into her mound and her vulva, her thighs beside
    them, at every size; going from standing to seated and back at 0%, pictured at each second: smooth throughout; with
    her seated correctives (`bellySeat`, `bellySeatV2`) on and off at 100 and 200%: as good either way, left on.
- MEASURED in the room, both poses at 200 and 150% on the light skin and 200% on the full one: round, no line down her
  belly's sides, no patch. LEFT, AND NAMED: faint ripples low on her belly's front in SQUAT at 200%.
- **IN SQUAT AND RECLINE TOO, HER BUMP IS CARRIED AS SHE STANDS, AND HER THIGHS GIVE WAY TO IT** (Joshua, 2026-11-21: "fix
  the pinch issues… while preserving her belly shape regardless of pose. If anything, the thighs adjust its shape a
  little, but never the belly"; of the pictures, "Recline and now your last Squat pose looked great"). Seated's carry
  (`sitBelly.ts`, above: her standing bump, one turn and carry, the 1 cm sag at 200%) is laid in both birth poses as well
  (`birthBellyOn`; worked out on her pose as it is, not her seated one), and the hip turn, her groin's and knees' smoothing
  and her room are kept off it by its footprint, as seated. Before, a crease pinched across the lower front of her bump
  in SQUAT at 80% and its underside sank into her thighs at 165 and 200%; it keeps its egg shape now. RECLINE was turned
  0.08 to 0.23 degrees (MEASURED): it looks as it did.
  - HER THIGHS GIVE WAY (`bellyContact.ts`, field `shape:bellyContact`, laid wherever her bump is carried, last of her
    pose's fields): a point of her thigh (its leg bones carry half of it or more, none of her bump's footprint) that stands
    behind the nearest point of her bump's skin, or within `gap` (2 mm), where the two face each other, is put out along
    her bump's facing to `gap` off it, the move spread over her thigh round it (never less where it was asked for) and
    taken back to her rest shape through each point's own blended bones. Her bump is never moved. GAME TUNING:
    `BELLY_CONTACT`.
  - MEASURED in the room (light skin, 1x, nothing worn): in SQUAT at 80 and 200% and RECLINE at 80, 165 and 200% with
    the carry, no point of her thigh in her bump -- it moves nothing there. SEATED it does: at 73% 144 to 182 points of
    her thighs, 2.4 mm at the most; at 100% 309 to 330, 12 mm. Her bump's points under the top of a thigh (the 1 cm grid
    above): 15 (7.7 mm) and 24 (10.2 mm) without, 10 (6.2) and 11 (5.1) with -- halved, not gone (what is left is points
    of her thigh it does not take: under half a leg's, or in her bump's footprint). Pictured seated at 73 and 100% from
    his view, close under her bump and her side, with and without: no edge on her thigh, no change to the eye.
  - A BIRTH: RECLINE at 150%, at 0:30, 1:00 and 1:17 from her front, her side and below, with the carry and without:
    the same, nothing through her belly, her baby's head in her opening's middle (`headInMouth` across 0.0 and -0.15 cm).
  - The probe's `bellyContact(on, tune, birth)` (`birth`: the carry in SQUAT and RECLINE). `tests/bellyContact.test.ts`.
- After anything changes the hold, her soft belly's share or her navel's lay: `tests/bellyHold.test.ts`,
  `tests/softBelly.test.ts`, `tests/softBody.test.ts`; then RECLINE and SQUAT at 100, 150 and 200% from her
  three-quarter and her front, close on her navel, and standing at 200%.

## Her light skin

- **A second list of triangles over her own points** (Joshua, 2026-11-16: "set up this lower version for web when it
  detects a mobile device vs computer… PC would use the higher quality and if it starts to lag, would automatically fade
  into the lower one especially if multiple characters on screen"; "once it's setup always do the lower count first, if
  I approve, than you can apply to the larger one"). `public/models/sarah-v2-body-light.bin` (Uint32 triples), made by
  `node scripts/lightBody.mjs` (meshoptimizer, fitted to her rest shape and her `belly` and `belly200` morphs, her
  texture's seams kept): the same vertices, morphs, weights and attributes, fewer triangles between them. Laid at load
  (`SarahLabScene.ts` `lightBodyOn`, `LIGHT_BODY_TRIANGLES`); SETTINGS says which skin is drawn, and a script reads
  the status line's `data-skin` (`light` / `full`). Not fetched
  ahead by a device that does not wear it (`NOT_AHEAD`).
- **Which device wears it** (`skinChoice.ts` `wearsLightSkin`; it is what AUTO picks, and SETTINGS may set it by hand:
  `graphicsSettings.ts`, read once by `main.ts`): a phone or a tablet (its first
  pointer a finger and no mouse, trackpad or pen beside it), and a screen with fewer pixels of its own than 1920 x 1080
  (CSS pixels times its pixel ratio); `?body=light` / `?body=full` says which whatever the device. A PROBE OR A BAKE
  (`?probe=`, `?bake=`) WEARS HER FULL SKIN unless its address says light: what is measured is measured on her, and a
  card's picture is baked from her, in a window of whatever size the script opened. `tests/skinChoice.test.ts`.
  NOT DONE: a computer that is drawing slowly falling back to it (his "if it starts to lag…") -- her triangles are
  read by much of the room as her file is read, and the list is put on her before any of it, once.
- **Left whole** (his, the same morning: "keep the (opening, belly/bellybutton, breasts/nipples, and head) at full
  quality, everywhere else can be less"; then "we forgot to add the hands in"): her head and neck, the front of her
  trunk from under her opening to over her bust, her opening's area, her hands. Her legs, hips and feet are the denser
  part of the rest (thinned as her arms and back are they stood in facets in SQUAT). And HER SHOULDERS, HER ARMPITS AND
  THE TOPS OF HER ARMS (a fault he found on his phone, 2026-11-16, his Sarah seated in her red tee: "look at the hole in
  her shirt on her left side only"): the tee is cloth that rests on her triangles (`clothSkin.ts`), a triangle two of
  whose corners hang from her arm is her ARM's and the tee's body never rests on it, and thinned the triangles over
  the top of her shoulder were big and counted as her arm's well onto her trunk -- her skin stood through the cloth in
  six-sided holes. MEASURED in the room with his tee's own settings (ease 0, neck 0.24), seated: holes on the light
  skin, none on the full one, none with her shoulders whole (`SHOULDER`: from 1.24 to 1.42 m, her arm's skin and what
  is over 9 cm out from her middle). AND DOWN TO 1.18 M SINCE 2026-11-24 (a fault found in the bandeau's pictures, fixed
  and told): thinned under 1.24, the row of triangles that joins her arm's skin to her trunk's at the back of her armpit
  came 15 mm down into the bandeau's band, and in her T-pose its top edge was ragged along them; kept whole from 1.18 the
  row is her full skin's, triangle for triangle (863). 146,172 triangles of her 208,592 (143,640 before, 127,704 at
  first): her hands alone are some 33,000 -- the first saving to take if he allows them less.
- A re-meshed body (Meshy, 6,737 points) was looked at and not used: another shape and pose, its points in other
  places, her face lost.
- WORK ON THE LIGHT SKIN FIRST (`?probe=cloth&body=light`, 1x): what he approves there is applied to the full one.
- After the list is made again: the room on it -- her bust at 0%, SQUAT and RECLINE at 200%, a hand.

## Our own skin: the trunk's test piece (a new skin of ours over her approved shape)

- **HER SHAPE IS KEPT, HER FILE'S SKIN IS NOT** (Joshua, 2026-12-20: "what if we make our own body skin… procedural skin and
  can start with the head, neck, shoulders, arms, hands, chest, belly, etc, and if each area we do ourselves, then saying
  like wear a bra or something it will know the chest area to cover… target for 7-10k total vertices"; of cloning Meshy's
  skin over the approved body, "Yeah, sounds good. 👍 You could use multiple agents to maybe build each part or do it yourself
  at first before assigning agents"). A RETOPOLOGY: a skin of our own in clean rings and grids, each point named by its part,
  ring and column, laid on her approved surface (her 0% as the room draws her), weighted on her skeleton BY RULE, none of her
  file's points, triangles or weights taken. Her file stays as the surface it is traced on. PILOT: THE TRUNK (chest, belly,
  back, shoulders, hips), with short stubs of her arms and thighs and a gusset; then a clothing builder on it; then the other
  parts (arms, legs, hands, head, her opening's area), maybe by agents. ON `claude-work`, OFFLINE ONLY: nothing in the room
  wears it yet (a SETTINGS switch beside her body is planned).
- THE TEMPLATE (`ownSkin/template.ts` `trunkTemplate`, `TRUNK_PLAN`): her trunk a grid, 56 columns round her (0 her front's
  middle, a quarter her left side) by 38 rows from her hips' line to the base of her neck; an armhole under each shoulder
  (rows 25 to 31, 6 columns); a gusset 6 columns across under her crotch (8 rows); 9 rings of each arm and 12 of each thigh.
  3,279 points, 3,200 quads; its five open ends the neck ring and the four stubs' ends. `OWN_PART` names each point's part.
  (Since 2026-12-21 the stubs go on to her wrists and over her ankles: "HER WHOLE ARMS AND LEGS", below.)
- ITS ANCHORS (`ownSkin/anchors.ts` `trunkAnchors`, each number's reason by it): rays from inside her out to her skin, each
  run evened by its length along her (`evenRun`) -- each leg's line round her thigh (`OWN_LEG_LINE`, a curve through seven
  ways round it: the side of her hip a centimetre over her hip joint, her seat's fold 11% down her leg behind) and along the
  crease of her groin (`OWN_CROTCH_PATH`); the gusset's front and back; her waist (soft: it shapes the membrane and is let
  go); the base of her neck (its heights first read in a plane tilted 20 degrees, then a level ray at each way round at the
  height a smooth curve through them gives -- its mean and two waves round, `OWN_NECK.waves`, `fourier`: in the plane it rose
  and fell with her collarbones, the notch between them 1.2 cm higher than its sides and 6.5 mm off a smooth curve, and a crew
  neck along the next rings was drawn wavy -- Joshua, of the pictures: "a few issues with the neck collar and edgings"); each
  armscye (`ACCENT_ARMSCYE`'s loop); each stub's end.
- **ITS LEG LOOPS ON HER CREASES** (Joshua, 2026-12-20, of the crotch and under the arms after the breasts: "Both, doesn't
  matter which order"; shown her creases found beside our loops: "Looks good so far"; in `main` since v0.9.96).
  `ownSkin/creases.ts` `creaseAcross`: a line on her walked a millimetre at a time ACROSS itself on her skin, 3 cm either side,
  at each 2 mm along it; her bend toward her facing over 3 mm either side of each millimetre (a valley bends toward her facing);
  the one smooth line of most bend (dynamic programming, as under a breast); followed all where she bends past 10 degrees over
  6 mm, none under 6. Read on her skin AS IT IS (not bridged). `anchors.ts` `OWN_ON_CREASE`, `loopOnCrease`: each leg's loop,
  laid as before, moved onto her crease where she has one -- her groin's crease and the fold under each cheek -- and across a
  stretch where she has none (the side of her hip) the offset carried straight from one end of it to the other (dropped back
  to the line as laid, it turned a corner there: pictured), the move evened along it over 15 mm, its points evened again
  between its two corners. ITS RUN BY HER CROTCH IS HELD WHERE IT WAS LAID (`OWN_CROTCH_PATH`): moved onto the creases of her
  crotch as she is, the two loops came together under her cleft and the gusset between them tore there (pictured; 5 points
  23.6 mm off her). The stubs' ends are laid at each loop point's new way round her thigh. GAME TUNING but where MEASURED.
  MEASURED 2026-12-20 on her at 0% (`tests/ownSkin.test.ts`): before, her crease 12 mm off our loops at the middle (p50)
  where she has one, 28 at the most; now 0.2 mm (p90 0.3 to 1.0) along the 9 cm of each loop's arc round her hip that
  follows it (the rest of her crease is by her crotch, held); posed, an edge's length over its own at most and folds, all but
  her opening: standing 1.22, 1 fold (2 before); T-pose 3.62, none; seated 2.96, 5 (3.25, 5); squatting 3.42, 6 (3.66, 7).
  PICTURED: the briefs' leg openings now in her groin's crease and the fold under her seat (they dipped under her cheeks in
  an arc), the high-cut bottom; the groin's wires seated and squatting. Her cleft is already on our back's middle column
  (2.3 mm at the middle).
- **ITS ARMSCYES ON THE FOLD WHERE HER ARM MEETS HER CHEST AND HER BACK** (the same request; on `claude-work`, NOT ON
  `main`). Each armscye's front and back moved onto her crease as a leg's loop is, over her shoulder (where she has none) the
  move carried straight between them -- about a centimetre nearer her neck. ITS SIDE UNDER HER ARM IS HELD AT THE TOP OF HER
  ARMPIT, the move eased from none there to all of it over 4 cm up its front and back (`OWN_ON_CREASE.armTaper`,
  `loopOnCrease`'s `taper`): under her arm the finder's "crease" is the valley where her hanging arm meets her side, 15 to 28
  mm down it, and moved there the trunk's row under the armhole stood within a millimetre of it and her T-pose drew that quad
  out 19 times; held with no ease, the move smeared into the held side and sheared her arm's first ring against it (2.9 mm,
  5.8 times out in her T-pose). MEASURED 2026-12-20 on her at 0%: the fold 2.4 and 1.6 mm off the armscyes' fronts (p50),
  4.1 and 1.7 off their backs (15.0 and 11.1, 9.4 and 5.8 before; with a 3 cm ease 1.0 and 0.6, 2.3 and 1.1, a fold more
  standing; with 5 cm 4.8 and 1.9, 5.4 and 2.4); posed, standing 1.25, 2 folds (1.22, 1); T-pose 3.58, none (3.62); seated
  2.96, 6 (5); squatting 3.42, 8 (6) -- the folds added at the front corners of her armpits under her arms (one was there
  before, on her left: r25 c12), where the trunk's row under the armhole, the breast's outline and the arm's first ring meet
  (FOUND, NOT FIXED: shown to him). Her left arm's second column under it is 19.4 mm from the loop to its first ring and 11.3
  on down (0.59; `tests/ownSkin.test.ts`). The tank's shoulders a little narrower, the crop tee's sleeves a little longer
  (pictured).
- **THE TRUNK'S COLUMNS UNDER EACH ARM HOLE EVENED BY THEIR HEIGHT** (the same request -- "fix the armpit issue"; in `main` since v0.9.96; `template.ts` `underArmChains`, laid with the stubs' chains): the hole's own columns, not its
  corners', 8 rows down from it. Relaxed alone, the trunk's ring 24 at her left armpit's front corner (columns 13 and 14) sat
  9 mm OVER ring 25, the armscye's underside: the fold there standing. Evened with the corners' columns too, or 4 rows, her
  T-pose drew it 5.4 to 6.2 times out. MEASURED 2026-12-20: her left armpit's fold gone (pictured from in front and below);
  HER RIGHT'S STAYED (ring 25 column 44 against her right arm's first ring: the stub's first ring lies along her armscye there):
  fixed by the next.
- **A SLEEVE'S FIRST RINGS WALKED SQUARE ACROSS FROM ITS ARMSCYE** (Joshua, 2026-12-20: "Go ahead and self fix any issues you
  see, but keep me updated"; in `main` since v0.9.96; `bands.ts` `squareRings`, `squareShare`, `OWN_SQUARE`; held as
  `anchors.ts` `OWN_RING1_SQUARE`; laid by `trunk.mts` on her arm's own skin). Unrolled round her arm, a stub's rings are its
  loop moved straight down it; where the loop runs steeply down beside its columns -- the front and back of her armpit, its U
  45 mm deep -- each ring lay ALONG the loop (MEASURED under her arm: the first ring 1 to 7 mm across it, up to 18 mm along),
  a strip of slivers turned over at rest (7 of each arm's 432 triangles facing into her). Now each of the first three rings
  is walked straight across her skin from its loop point, square to the loop, as far as its column ran to it, and laid 3/4,
  1/2 and 1/4 of the way there (none over the top of her shoulder, where the loop runs level; half at the points beside it
  and at her armpit's front and back corners), then evened along itself twice. AN ARM'S STUB IS LAID ON HER ARM'S OWN SKIN
  (`fit.ts`: walked or held under her arm, its rings were laid on her side, 30 to 46 mm from the arm's skin). TRIED AND TAKEN
  OUT, each MEASURED 2026-12-21 (`OWN_SQUARE`'s comment has the numbers): the point of the stub as laid, read in its own grid,
  square across at the first ring's distance (under her arm it lay past the second ring, which turned over behind it); one,
  two and four rings; all of it at the corners; not evened.
  - MEASURED 2026-12-21 on her at 0%: under her arm the first ring 9 to 14 mm across the loop and at most 6 along it; down the
    front of her armpit 12 to 24 across (7 to 18 before), 5 to 12 along (14 to 18); an arm's triangles facing into her 3 and 1
    (7 and 7); posed, an edge's length over its own at most and folds, at 0 / 100 / 200%: standing 1.32 and 0, 0, 0 (1, 1,
    1); T-pose 3.57 and none; seated 3.02 and 4, 7, 6 (5, 8, 7); squatting 3.49 and 8, 12, 10 (8, 13, 11). PICTURED: both
    armpits from in front and below, standing and in her T-pose. NOT HER THIGHS (`OWN_RING1_SQUARE`'s comment: by her groin's
    front a thigh's first ring lies 14 to 19 mm along its loop, and walked square there her squat folded more). NOT RIGHT YET:
    at the front corner of her armpit the second
    and third rings are still sheared (2 to 3 mm across, 10 to 15 along: the stub below them runs along the loop as laid).
- **HER SEAT'S FOLDS IN ISLANDS OF RINGS A MILLIMETRE APART** (Joshua, 2026-12-20, of rings a millimetre apart at her legs' and
  arms' creases: "go with C, sorry… want it smoother"; in `main` since v0.9.96). `ownSkin/bands.ts` (its header has each
  part and why): where a leg's loop follows her crease, the loop is moved up to 8 mm onto her trunk and the stub's first ring
  held where the plain trunk laid it (`trunkAnchors`' `bands.natural`, a second laying), and a run of the strip between them
  (the loop's edges whose middle follows her crease 0.3 and more, never through a loop's corner) is an ISLAND: her crease a
  line of points 16 a loop edge (0.8 mm apart), rings 1 and 2 mm either side as many, then 4, 7 and 13 mm with half, a quarter
  and an eighth (joined 2:1, `joinRun`), the strip's own quads round it; round each end of the line a ring turns in a cap, so
  every face is a quad. Its line and its 1 and 2 mm rings are WALKED ACROSS HER SKIN from her crease (`creases.ts` `walkOn`);
  the rings outside them on the straight way from the 2 mm ring to the island's edge, put on her skin. Each point's place
  between its loop (0) and its stub's first ring (1) and where her crease is between them (`band`: u, a, ac), saved with our
  skin. ITS WEIGHTS: solved on our skin with the islands taken out, each island point its loop's and its first ring's shares
  mixed by where it lies (`weights.ts`). A GARMENT READS ITS LIMB'S SIDE in the limb's chart from her crease, and ITS TRUNK'S
  SIDE, the moved loop and the trunk's points within 6 cm of it in THE TRUNK'S CHART AS THE TRUNK LAY BEFORE THE ISLANDS
  (`naturalChart`: in the trunk's chart, the high-cut bottom's leg edge went up with the trunk's rows over the moved loop, in a
  step at each end of each island -- pictured; a triangle across the line round a cap, with no chart all three shared, read
  "column 0, ring 0" and drew a spike of the briefs down her thigh -- pictured). GAME TUNING but where MEASURED.
  - WHERE: under each cheek of her seat (each leg's loop edges 17 to 20, 636 points each; our skin 15,132 points). NOT AT HER
    GROIN'S FRONT (her crease there runs into her loop's corner) and NOT AT HER ARMS: at her arms' folds the stub's first ring
    lies 13 to 16 mm ALONG the armscye, and an island in that strip was sheared flat (21 to 29 of its 1,328 triangles facing into
    her; walked straight across, her arm's first rings crossed the hollow of her armpit 25 to 49 mm off her). A sleeve's first
    rings are laid square to her armscye since (above): the islands there are the next try.
  - MEASURED 2026-12-20 on her at 0% (`tests/ownSkinBands.test.ts`): its line 65 points a seat, 0.82 to 0.84 mm apart, 52 and 54
    mm long; its 1 and 2 mm rings 0.96 to 0.97 and 1.89 to 1.94 mm off the line (p50); every quad convex in its own chart; 4
    of its 2,560 triangles facing into her (by its ends). Posed, an edge's length over its own at most and folds (`--skip 10`,
    her opening left out): standing 1.32, 1 fold (her right armpit's; 1.25, 2 before); T-pose 3.57, none (3.58); seated 3.02,
    5 (2.96, 6); squatting 3.49, 8 (3.42, 8). PICTURED: the islands' wires from behind, before and after; the briefs, the
    high-cut bottom and the bike shorts at her seat standing, seated and squatting, as before.
  - ITS ENDS (Joshua, 2026-12-20: "self fix any issues you see"; 2026-12-21): the loop was moved 24 mm onto her trunk (her
    trunk's side's rings 13, 7, 4 mm onto it), and at each island's end it turned sharply back into the trunk's rows beside it:
    the briefs, the high-cut bottom and the bike shorts were shaded in facets there from behind (pictured). Now 8 mm, its rings
    4, 3, 2.5, 2 and 1 mm onto her trunk (`OWN_BANDS.leg`): MEASURED 2026-12-21, its loop points moved 7.9 mm; 1 and 0 of the
    islands' 1,280 triangles facing into her (2 and 2); seated and squatting 2.97 and 3.42 at the most (3.02, 3.49), its folds
    as before. PICTURED, the briefs, the bike shorts and the high-cut bottom from behind: the facets mostly gone (a small one
    stays at the briefs' hem by her crotch). TRIED AND TAKEN OUT: the move eased off past the island's ends (the briefs' edge
    drew a tooth there: the strips beside it moved and the garment read them in the trunk's chart as it lay before); 12 mm (a
    few more facets); 8 mm with rings 6, 4, 3 mm (two quads of the island's chart by its ends not convex).
- LAID (`ownSkin/fit.ts` `layOnHer`): a membrane between the anchors, laid on the nearest of her skin, each part turned the
  way her skin faces, relaxed along her skin facing its way (60 rounds), and A STUB'S COLUMNS EVENED BY THEIR HEIGHT down
  the stub (`stubChains`, `OWN_FIT.evenBy`: from its loop's middle to its end ring's): relaxed alone, under her arm the loop
  runs along her armpit's fold and the arm's first rings were drawn into it -- 0.9 mm from the loop to the first ring, 14 mm at
  the last (MEASURED). Evened by their LENGTH instead, a column under her arm, which runs down into the fold of her armpit and
  out again, put each ring's point there lower than its neighbours': a V in every ring, which her T-pose turned up under her
  arm -- a sleeve's hem with a notch in it (Joshua, 2026-12-20: "I still see like a slight pinch offset in the fabric but is it
  the skin?"; MEASURED, a ring's point off the curve its four nearest make: her arm's first ring 13.1 mm by length, 3.7 by
  height; its eighth 1.9 and 0.5). TRIED AND TAKEN OUT: the rings faired as curves afterwards, each point moved along its
  column -- the first two rings bunched by the loop, 4 mm apart where the rest are 11, and folded posed. Over her crotch she is
  BRIDGED first (`bridgedNear`: her points within 12 cm evened), so the gusset lies over her clefts as cloth does.
- ITS WEIGHTS (`ownSkin/weights.ts` `ownWeights`, `OWN_WEIGHTS`): her trunk by height (pelvis, spine at her waist, chest
  under her bust; the neck ring and the one under it partly her neck's); a limb by HOW FAR ALONG HER SKIN a point is from its
  loop (`distanceFrom`), none on her trunk `in` past it (an arm 7 cm, a leg 4), and SOLVED SMOOTH (harmonic over its edges)
  to all of it from the limb's sixth ring on her arm (10 cm down it) and its eighth on her leg (12 cm: `OWN_WEIGHTS.solve`).
  Told by distance alone, its lines ran in diamonds from the armscye's corners across the arm's first rings, and in her T-pose
  those rings bent in a V under her arm (MEASURED, her T-pose's arm rings off a smooth curve at the most: 10.5 mm by distance,
  1.6 solved; seated her legs' 6.7 and 2.7). Held from a ring nearer the loop her armpit and the fold of her seat drew out more
  (from the third, 7.5 and 7.7 times); held from a distance instead of a ring (ragged along the grid's edges) the rings bent
  again. By rings alone, the millimetre between her armpit's loop and its first ring was drawn out to 4.7 cm in her T-pose.
- OFFLINE: `npx tsx scripts/ownSkin/trunk.mts` lays it (12 s) and writes `own-trunk.json` and pictures;
  `npx tsx scripts/ownSkin/posed.mts [--pose stand|tpose|seated|squat] [--bump 0,100,200]` poses ours beside her (her own
  skinning: `ownSkin/strain.ts` `linearSkin`), `--close` close views, `--measure` (`skinStrain`: each edge's length posed over
  at rest, folds) and `--worst` the worst edges and the folds' places.
- MEASURED 2026-12-20 offline (her 0%, ours over her and over the same region of hers; at 200% the same within two folds):
  laid, 3 of its points more than 2 mm off her skin, 3.1 mm at the most; its edges 7.6 mm (p1), 15.8 (p50), 32.3 (p99), 4.8 cm
  at the most -- the gusset under her crotch 1.7 cm across in its six columns (1.5 to 3.3 mm). Posed, an edge's length over
  its own, ours / hers: standing at most 1.31 / 2.26, no fold / 11; T-pose 5.65 / 14.9, 1 fold / 12; seated 4.49 / 10.1, 4
  folds / 153; squatting 5.83 / 12.3, 11 folds / 369. PICTURED standing, T-pose, seated and squatting at 0, 100 and 200%, and
  close on her armpit, her groin, her seat and her crotch from below. With its stubs evened by height and their shares solved
  (the same day; its navel, nipples and opening in, their own edges left out): standing 1.22, 2 folds; T-pose 3.62, none;
  seated 3.25, 5; squatting 3.66, 7. PICTURED for him: the crop tee's sleeve in her T-pose from the front and from below, a
  smooth hem where it had a notch, and the bike shorts' hem seated.
- NOT RIGHT YET, AND NAMED: squatting, a small pinch at the gusset's front and a small fold at its back under her cleft, and
  her seat's cleft is shallow (a column round her every 1.9 cm, narrower than her cleft); seated and squatting, a fold or two
  at the side of each hip on her leg's loop; the back of her armpit in her T-pose still stretched 5 times (one edge); the
  stubs' ends and the neck ring meet her own skin within 3 mm when posed (it is a test piece: her own limbs and head).
- **HER WHOLE ARMS AND LEGS** (Joshua, 2026-12-21, of the next body part offered: "Sounds good. Keep working:)"; in `main` since v0.9.96). Each stub carried on: an arm 27 rings to her wrist joint, a leg 46 rings to 4 cm over her ankle joint
  (`TRUNK_PLAN` `armRings`, `legRings`; `OWN_LIMB_END`), its rings about 15 mm apart down it as the stubs' are. 6,183 points
  plain, 18,036 laid with her patches and islands (15,132 before). Her hands and feet are parts of their own, to come: our skin
  meets hers at her wrists and over her ankles.
  - ITS RING WHERE THE STUB ENDED IS HELD (`armHeld` 9, `legHeld` 12: by the stub's own rays, `OWN_STUB_END`), so everything
    from the loop to it is laid as the test piece's was (MEASURED: the trunk and the stubs within 0.12 mm at p99, 0.39 at the
    most, of the laying before), and a limb's columns are evened by height on two axes, loop to held ring and held ring to end
    (`fit.ts`).
  - PAST IT, EACH RING BY RAYS SQUARE TO ITS BONE (`anchors.ts` `down`; past the elbow or knee the lower bone's frame, turned
    from the upper's by the least turn: `limbFrame` `wayAt`), its end ring held, the rings between SOFT (they shape the
    membrane and are let go). A membrane alone between the held ring and the end 34 rings on drew in toward the bone at its
    middle, as a long tube between two rings does, and laid on the nearest of her from there its points were in no order round
    her shin (MEASURED: a column's way round her jumping 100 degrees and more from ring to ring, her lower legs and elbows
    crumpled; pictured).
  - ITS COLUMNS COME EVEN ROUND IT over `OWN_LIMB_EVEN` (16) rings, by length along each ring, column 0 where it was. At the held
    ring they are where her loop put them (7 to 29 mm apart round her thigh); carried straight down they drew the front of her
    shin in strips a third as wide as its back; evened over 8 rings the columns slanted 40 degrees in 12 cm (pictured). MEASURED
    after: round her knee 10 to 14 mm, her ankle 7; her forearm 7 to 11, her wrist 6 to 7.
  - ITS WEIGHTS BEND AT HER ELBOW AND KNEE (`weights.ts` `OWN_WEIGHTS.bend`, `OwnBones.bend`): down the limb its share given from
    the upper bone to the lower across a band about the plane halving the angle at the joint (elbow 3.5 cm either side, knee
    5), and to her hand across 2 cm about her wrist (its end ring half her hand's), to her foot about her ankle. GAME TUNING:
    the knee at 3.5, 5, 7 and 9 cm, folds seated 10, 8, 12, 13 and squatting 26, 20, 10, 11.
  - MEASURED 2026-12-21 (her 0%, `posed.mts --measure --skip 10`): standing at most 1.32, no fold; T-pose 3.58, none; seated
    2.97, 8 folds (4 at her knees); squatting 3.43, 20 (14 at the sides of her knees, a little over the joint). PICTURED: whole from her front, side and
    back, seated, squatting, in her T-pose; close on her knee from behind and in front and her elbow, standing and squatting.
  - NOT RIGHT YET, AND NAMED: squatting, the front of her knee pinches in a notch and the sides of her knees fold (plain bones'
    weights: the room lays pose fields on her own knees, `BIRTH_KNEES_FIELD`); a forearm's quads 7 by 16 mm (24 columns round
    it, as round her upper arm); the hem of the briefs by her crotch (the leg loop's corner there, its points 3 cm apart).
- **HER FEET, TO THE ROOT OF HER TOES** (the same night, "Keep working:)"; in `main` since v0.9.96). Each foot its own part
  (`OWN_PART.footL`, `footR`; `FOOT_LEG` its leg), 18 rings of its leg's 30 columns on from the leg's end ring (`footRings`), its
  end ring 8 mm behind the joint at the root of her toes (`anchors.ts` `OWN_FOOT`, `layFoot`; her toes' joints `HerJoints.toesL`,
  `toesR`: Bone_011, Bone_006). 540 points a foot; our skin 19,116 in all. Her toes are her own, to come (a part like her hands'
  fingers). Read in its leg's chart, its rings on from the leg's last (`garment.ts`: a sock is a leg's rings to its end).
  - A BENT TUBE: a path from the leg's end ring down her shin's line to her ankle joint, round a quarter circle of 8 cm onto her
    foot's way (level, toward her toes' joint) and along it; each ring by rays square to the path (the leg's end ring's frame
    turned with the path), its columns even round it by length, column 0 where its leg's is; its rings spaced evenly along her
    HEEL's side of the path (6 cm out: round the bend 1.75 times as far apart as along its middle).
  - THEN EACH COLUMN EVEN ALONG ITS OWN LENGTH ON HER, AND ALL OF IT HELD (not soft). MEASURED 2026-12-21, as each was tried: the
    rays alone, her instep's rings 4 to 8 mm apart where her heel's were 19; soft, the membrane's relaxing drew the columns off
    her heel round each ring, 21 to 26 mm apart there and 9 elsewhere (12 as laid), and her heel stood in facets from behind and
    below, a point under it (pictured beside her own); 26 rings in place of 18 changed none of that. Held: round each ring 5 to
    12 mm, her heel within 0.4 to 1.5 mm of hers every way from straight back to straight down, round from behind and below.
  - ITS END RING 8 mm BEHIND HER TOES' JOINT: at the joint and 1 cm past it, its rays fell into the cleft between her big toe and
    the next (two of its points 1.7 mm apart, the next 16.7).
  - ITS WEIGHTS her leg's (`weights.ts` `limbOf`), given to her foot about her ankle (`OWN_WEIGHTS.bend.ankle`).
  - MEASURED 2026-12-21 (her 0%, `posed.mts --measure --skip 10`): no fold in her feet in any pose; all poses as with the limbs
    alone (squatting 20 folds, seated 9 -- her knees'). PICTURED: from her front, side, back, below and her inner side standing,
    squatting, and her heel beside her own from below, behind and her side.
  - NOT RIGHT YET, AND NAMED: from her side her heel's corner a little sharper than hers (its column there 19 mm a ring); her toes.
  - CUT FINER AT HIS SPACING (Joshua, 2026-12-21: "3mm for the hand and feet to the wrist and ankle"; `template.ts` `FootFine`,
    `FOOT_FINE`; `trunk.mts` OWN_FOOT_FINE=1): each foot's coarse quads 3 round by 4 along (a band of threes at her leg's end ring,
    which is not cut), laid as the hands' fine points are (`anchors.ts` `layFine`, on her foot, no fingers to keep apart); a point
    on its open end ring (her toes are her own) is not evened (evened, its neighbours all on one side, the edge stood in teeth --
    pictured). A FAULT FOUND ON THE WAY, fixed: a foot's rings were found by their labels, the last point with them (`footRing`),
    and a finer foot's fine points share their nearest corner's labels: every coarse ring point of the foot was left unlaid and the
    fit spread the foot in shards (pictured). The first with them now, as `handPoint` and the toes' are. MEASURED 2026-12-21 (her
    0%): 6,540 points a foot (540 coarse); its edges p50 3.0 mm, p95 4.4, none over 1 cm; on her p50 0.04 mm, at most 0.33. Posed
    (with the finer hands, `--skip 10`): standing 1.32 and none; T-pose 3.57, none; seated 2.97, 9; squatting 3.42, 20 (under 0.6
    of their length 300 edges, 233 coarse: the front of her ankle); her head turned 2.46; the fist as the hands'. PICTURED from
    her sides and below beside the coarse foot.
- **HER FIVE TOES, CUT APART AND RIGGED, OFF BY DEFAULT** (Joshua, 2026-12-21, of one piece or five: "5 and if we can rig the toes
  that would be cool… 😎"; in `main` since v0.9.96; `trunk.mts` OWN_TOES=1 with OWN_FOOT_FINE=1). Before it, one piece
  (part `toesL` 29, `toesR` 30) whose tip lay in flat lids across her toes' fronts.
  - HER TOES FOUND (`toes.ts` `findToes`): their tips by her foot's front outline (her big toe the furthest along, each next where
    the outline turns forward), each traced back slice by slice (2 mm), each two parted at the groove over and under them; each
    pair's WEB where the bridge between them is again 0.7 of the thinner toe (it was 0.8: her third and fourth toes' bridge rises
    slowly behind its thinnest, the shallow groove between her foot's bones, and their web was 4 mm along on her left and 8 on her
    right -- her fourth toe cut 10 mm deeper than the groove on top of her foot ends, its first ring 4 mm inside her skin and the web
    between it and her third toe a sheet 16 mm long standing in their cleft, a fin; MEASURED); a neighbour not yet begun in a slice (past its tip)
    parts a toe at the edge of their spans and the place past it is the neighbour's (by distance alone her big toe took her
    second toe's tip end and the skin under it, a tab cut off her second toe -- pictured). `roomAt`: a toe's room across her foot
    between its partings. MEASURED (left): tips 87, 67, 53, 37, 22 mm along her foot from her rig's toe joint; webs 36, 28, 14, 10
    (right 36, 28, 16, 14).
  - CUT APART (`scripts/ownSkin/herToes.mts` `herDrawnToes`; `fingerSplit.ts` takes `more`: each point's owner and which
    triangles to cut, past each pair's web), each cut side closed and rounded by an ellipse a slice (`toeShapes`) KEPT ON ITS OWN
    SIDE OF ITS PARTINGS (`OWN_TOE_SHAPE.gap` 0.3 mm: rounded alone, each closed side stood into the next toe and our toes went
    through one another -- pictured), and the closings with two rings of her points round them evened (`OWN_TOE_CLEFT`, 20 rounds:
    the walls between toes stood in ridges). MEASURED: 1,593 triangles cut, 1,497 closing, 27 holes, none open; her feet at her 0%
    are her file's rest (0.00 mm).
  - THE TEMPLATE (`ToePlan`, `TOE_RING`, `toeColumns`): three forefoot rings of the foot's 30 columns, the last the WEB RING; from
    it each toe a tube of its own columns (her big toe 14, the others 4), 4 rings, its tip a 4 x 3 grid (her big toe) or one quad;
    between each two toes a WEB quad across their cleft where it ends. Cut finer (toe 9 round, 6 along, big toe 10, LITTLE TOE 3:
    at 6 her short little toe's fine rings were a fifth of a millimetre apart, folded). THE FOREFOOT'S LAST RING OF QUADS, UP TO THE
    WEB RING, AND THE WEBS CUT AS HER TOES ARE ROUND THEM (9) AND `rootAlong` (3) TIMES AS FINE ALONG (2026-12-21, "clean up the
    areas"): cut as her foot is, 3 mm across, they lay 0.1 to 0.2 mm under her skin between their points over the round of each toe's
    root, her toes' own 1 mm quads on it -- a line across the top of each toe like a sock's cuff (MEASURED down her second toe's
    middle; pictured); the band of threes is now a ring behind, where her forefoot is flatter. 13,690 points a foot (10,522).
  - LAID (`anchors.ts` `layToes`, `OWN_TOES`): each toe's rings by rays square to its line from the middle of ITS OWN POINTS within
    a millimetre of each plane (its fitted line ran out of her right little toe; rays met her foot 4 cm off -- MEASURED), on its own
    skin and closing only; its first ring at its webs (slanted, `slant` 8 mm at the most); its last where its girth is still
    `endGirth` (0.75) of its first, a small toe's `endGirthSmall` (0.55); a ray past `far` (1.8) times the ring's middle reach taken
    as through a gap. TRIED AND OFF (`saddle`): each first-ring point at its own web: a small toe's top corner went onto her foot's top
    in a spike. The forefoot's rings on her skin as it is.
    A SMALL TOE'S RINGS EVENLY ALONG ITS SKIN (`OWN_TOES.arc`, 2026-12-21): its middle followed from its first ring along her toe's
    way (each 0.25 mm step a plane, its middle its rays' mean, again and again; rays at its own triangles within 25 mm of its line),
    until the reach is under 0.8 mm; its rings at even shares of its skin's length (each step's way along and its reach's change,
    not its middle's drift across), its last at 2 A / (C + 2 A) of it (A its rings' cuts along, C its tip's), so its tip's quad is
    cut as finely as its rings. By its girth alone her little toes' four rings lay within 4 mm and its one-quad tip was the rest of
    it (MEASURED, the left's rings 1.0 to 1.4 mm apart, its fine rings a third of a millimetre; and her right little toe's fitted line
    runs out of it 12 mm along, where the middle of its own points within a millimetre of each plane stood 3 to 4 mm off it, at its
    closing, its last three rings drawn in to 3 mm). Now: left 1.6 to 2.8 mm apart, right 2.0 to 2.5. HER LITTLE TOE'S OUTER SIDE
    `outerBack` (6 mm) behind its web (it has no neighbour there; its round side runs into her foot's outer edge 5 to 8 mm behind
    its web, where the crease under it is -- MEASURED on her; upright at its web, her foot's quads covered its back half). TRIED AND
    NOT TAKEN: its ring planes squared to its way sooner or later (its inner side under it went backward, or stalled).
  - ITS FINE POINTS (`layFine` with `toeDigit`, `toeCentres`): a point's toe by its COARSE QUAD (not its nearest corner: points
    by a toe's web ring went to her groove and stood in fins): a toe's own quads on that toe, started out from its middle as far as
    its quad's corners stand (`toeCentres`: at a quad's bilinear mix, a quarter of the way round a small toe, a point stood a third
    of the way in and went to the far side or the closing -- her small toes crumpled); the forefoot's, and the forefoot quad over a
    cleft's top, on her skin as it is, not evened (`free`); a web quad (-2) its bilinear sheet, evened.
  - A TOE'S ROOT, BETWEEN HER FOREFOOT'S LAST RING AND THE WEB RING (`toeBand`, `layFine`'s `band`; `OWN_TOES.band`; 2026-12-21,
    "keep working" on the notch at each cleft's top): each fine point laid on her skin as she is and on her toe as cut (its toe's
    own) or where it was put (the forefoot's quad over a cleft's top), mixed by a smoothstep of its share of the way to the web
    ring. Her toes are cut apart from each two's web on, a few millimetres behind our first ring, and a small toe's first ring
    stands on its side in the cleft, its points there 3 to 6 mm under her skin as she is (MEASURED, `ringw.mts`): laid all on
    her toes as cut, a toe's root went down into the cleft behind its first ring while the quad over the cleft's top stayed on her
    groove -- a pocket at the cleft's top, the notch (MEASURED in sections square to her foot through the first cleft's top: her
    toes' roots 1 to 1.3 mm under her groove for 4 mm behind it, the quad over it turned down at its ends); laid all on her skin as
    she is, a step across each small toe's root where it met its first ring (pictured). MEASURED after (her 0%; folds counted on
    each quad's facing against its neighbours', quads turned as `layOnHer` turns them): folds at rest 202 and 177 a foot (259 and
    230 before); standing 1.32, none; curled 3.97, 97 (99); turned up 3.38, 104 (3.13, 132). PICTURED, the cleft tops of both feet
    from above (`toe-cleft-tops-before-after.png`): the first two clefts of each foot a groove deepening into the gap.
    TRIED AND TAKEN OUT: a small toe's first ring laid at its second ring's ways round (its four points, evened by length along the
    cleft's wall, stand a quarter turn from its second ring's): folds at rest 127 on her left, and a line across each small toe's
    root (pictured).
  - A SMALL TOE'S FIRST RING OUT OF ITS CLEFTS UNDER IT (`OWN_TOES.lift`, in `layToes`): a point of it under its middle more than
    `deep` (0.5 mm) under her skin as she is -- on a cleft's wall -- taken round its ring the least way (1 degree a step, to 70) to
    where it is within that of her skin, the foot of the wall. Under her fourth toe's root the quads of her forefoot, on her skin as
    she is, went down to its first ring's point on the wall 6 mm under her (MEASURED) in a star of slivers. MEASURED after (her
    0%): her small toes' first rings' points under them 0.0 to 0.5 mm off her skin as she is (2.6 to 6.0 before); folds at rest
    125 and 168 a foot (202 and 177 with the root alone); standing 1.32, none; curled 4.00, 81 folds (97); turned up 2.79, 90
    (104). PICTURED from below (`toe-roots-from-below-before-after.png`): the star under her left fourth toe's root gone.
    TRIED AND TAKEN OUT: its points over its middle as well, to her skin, to 2 mm and to 3.5 mm under it -- the web across each small
    toe's cleft stood at the cleft's top as a flat triangle seen from above (pictured, all three); and, for the knob at the inner
    top of her fourth toe's root (its root's quads curled over toward her third toe, pictured in wire), its points over its middle
    no deeper than its second ring's and 0.5 mm (folds 111 and 156, the flat triangles faintly), and a toe's root's points laid out
    from its middle as its tube's are (`toeCentres` over its root: the knob rounder, pictured), and a toe's root on her skin as she is
    of that toe or none alone (by `HerToes.ownerAt`: the knob as it was, folds 147 and 173, a speck by her fourth toe).
    THE KNOB'S CAUSE, READ OFF ITS POINTS (2026-12-21, Joshua: "Keep going with the knob then mouth"): three things meet at the top
    of the cleft between her third and fourth toes. (1) Her fourth toe's first ring's point over its middle on that side is 5.6 mm
    down the cleft's wall, her third toe's beside it on its top (each ring evened round by length from one way round: the deep point
    at each small cleft is the toe on her little toe's side's), so the forefoot's quad over the cleft's top and the fourth toe's root
    are twisted, three corners up and one deep. (2) Her third toe's first ring meets that cleft 6 mm further along it than her
    fourth toe's (`slant` holds her third toe's plane; her other clefts' two sides meet at one place, MEASURED). (3) Where her toes
    are cut apart at that web her closing is crumpled -- her third toe's closing curls over the top of the cut and its triangles
    face every way (pictured, `cutpic.mts` in the scratch work): our first rows either side of the web ring were taken to one spot
    of it, 0.01 mm apart (aspect 341). TRIED AND TAKEN OUT, each laid and pictured: its points round it evened (Taubin; folds 113
    and 164, the same to the eye); evened and taken to her toe as cut (the same); the two sides at each cleft met at the further of
    the two (the pocket gone, a sharp lip across the fourth toe's root, folds 174 and 188); its top points taken to the cleft's lip
    (its root a narrow stem, shelves at the cleft tops); the web ring's own fine points laid from its toe's middle as its tube's
    are, with her folded triangles left out of what is laid on (96 of 30,006: the slivers 0.1 mm at the least, aspect 20; folds 111
    and 165; to the eye the same knob). The cure is at (1) to (3) together: her toes' rings meeting each cleft at one place and
    as deep either side, and her closing clean where the cut begins -- not begun.
  - ITS BONES (`toeBones.ts`): each toe two of its own after her rig's (68): its ROOT, `root` of her foot's length (276 mm,
    MEASURED) from its tip back along its line (0.22, 0.19, 0.17, 0.15, 0.125), a child of her toe bone (Bone_011 / Bone_006), and
    its MIDDLE JOINT `middle` of the way from its tip (0.43, then 0.46), never further from its tip than `free` (0.6) of its length
    past its web (her little toe's was behind its web); each bends about the level line square to it, positive under her foot. GAME
    TUNING: her rig has no joints of her toes to measure. Weighted (`weights.ts` `toeShares`, `OWN_WEIGHTS.toe`): past its root's
    band (12 mm) its root bone's, past its middle joint's (6 mm) its middle's; every point shared by the two toes whose lines are
    nearest it, half each where as near one as the other, all the nearer's from `blend` (6 mm) nearer (each point wholly its own
    toe's by the template, a web's two sides 0.6 mm apart were drawn out 17 times curled -- MEASURED).
  - THE SKETCHES (`stage.mts` `bind`, `toeTurns`; `posed.mts` poses `toecurl` (root 30, middle 45 degrees) and `toeup` (-35, -10),
    close views CLOSE=toes). MEASURED 2026-12-21 (her 0%, `--skip 10`), before the cleanup: her foot's skin off ours p50 0.05 mm,
    our foot's off hers 0.05; folds in our toes at rest 85 (left) and 206 (right, most on her little toe) of 10,476 quads a foot;
    standing 1.32 at the most, no fold; toes curled 4.28 at the most, 97 folds; turned up 2.57, 63 folds. AFTER (the bridge, the arc,
    the little toe's outer side and the root ring): folds at rest 126 and 152 of 13,644 quads a foot (most along the crease under
    her fourth toe's root, now cut finer); standing 1.32, none; curled 3.97, 99; turned up 3.13, 132 (the root ring's finer quads
    over her toes' tops); the whole lay 220 s (130: the arc's rays). PICTURED before and after, both feet at rest from her front,
    side and below (`toes-cleanup-before-after.png`): the line across each toe's root gone, her right little toe round.
    A LAY WITH OWN_ANCHORS_ONLY=1 IS NOT TURNED (`layOnHer` turns each part the way her skin faces): pictured smooth-shaded as it is,
    her forefoot drew as a dome over her toes. Its places are the full lay's to 0.01 mm; turn its quads before picturing it.
  - NOT RIGHT YET: a knob at the top of the cleft between her third and fourth toes, at her fourth toe's root, both feet (its
    cause above); a crease down the inner side of
    each small toe from its root (its first ring's points over its middle on the cleft's wall, 3 to 6 mm under her skin as she
    is); a sliver under her little toe's root by her fourth toe; under her fourth toe's root, a notch
    along her deep crease there; curled, crumpling where the small toes' clefts close; our foot shows less of her tendons than hers
    (3 mm); the room does not wear it.
- **HER HANDS, IN PROGRESS, OFF BY DEFAULT** (the same night; in `main` since v0.9.96; `scripts/ownSkin/trunk.mts` lays them
  with OWN_HANDS=1, `template.ts` `HAND_PLAN`, not in `TRUNK_PLAN`). Each hand its own part (`OWN_PART.handL`, `handR`; `HAND_ARM`):
  its palm 7 rings on from its arm's wrist ring (24 points: each finger three on her palm's side and three on its back, the last
  ring the WEB RING at her fingers' roots), a six-point hole for her thumb on her palm by her index finger (`thumbRows` 4 to 5,
  `thumbCols` 1 to 3: `handHole`), each finger and her thumb a tube of six columns closed at its tip by three quads round a point.
  347 points a hand; 7,957 in all plain. Laid by rays (`anchors.ts` `layHand`, `OWN_HAND`), all held, on her hands as the room
  draws them (below). GAME TUNING but where MEASURED:
  - HER WRIST RING turned over her forearm so its column 0 is on her thumb's side (`down`'s `endWay`).
  - EACH FINGER round the middle of its cross-section (`centred`: her bones lie off it, her thumb's 3 mm from its pad's skin and
    16 from its back), to its real tip (a ray on along its last bone: her last bones end 7 to 14 mm short of her tips, and her
    right ring finger's, curled, 2.5 mm past it -- MEASURED; rings laid to the bone's end missed her there).
  - ITS WEB RING WHERE THE FINGER COMES FREE of the next (every ray round it within `free`, 22 mm): 13 to 16 mm past her
    knuckles (MEASURED). At 12 mm her fingers are one, and a ray sideways from one met her two fingers on: her palm's side under
    her fingers was drawn in shards (pictured).
  - HER PALM'S COLUMNS AT THEIR SHARE OF THE WAY ROUND, by length, from her wrist ring's to her web ring's, laid along her palm's
    own outline (`outline` 360 rays). By their way round about her hand's line, her flat palm's columns crossed one another under
    her fingers (a finger's middle point is further round than its side's, seen from there). HER OUTLINE IS COUNTED OFF HER THUMB
    (`onThumb`): where her thumb is joined to her palm her palm's outline went round it, and her palm's columns 4 to 6 were laid
    on it -- and in the hole's own rings the hole's columns take none of her outline, so the columns either side of the hole lie
    either side of her thumb (laid by their shares alone they were carried 8 mm toward her little finger: a fan of slivers from
    her thumb's root across her palm, pictured).
  - HER THUMB round its middle from WHERE IT COMES FREE of her palm to its tip; ITS FIRST RING IS THE HOLE, its points turned so
    the hole's bottom ring is toward her palm and its last column toward her little finger, then the way round that faces as her
    palm does in the template. Laid round its root bone from a hole at her palm's edge (the first try), her thumb was a flat
    sliver off her palm's side; by the hole alone, inside out (pictured).
  - ON HER HANDS AS THE ROOM DRAWS THEM (`scripts/ownSkin/herHands.mts` `herDrawnHands`, the game skin's `herDrawnSkin`: her
    fingers cut apart and closed, 581 cut, 18 holes, on her body file's rest and facing -- on her 0% points with their facing
    worked out afresh, 122 edges were left open). Her file's fingers are joined one to the next along their length: laid on it,
    each finger was flat at its sides and fused to the next (pictured).
  - ITS WEIGHTS (`weights.ts` `fingerOf`, `OWN_WEIGHTS.hand`, `OwnBones.hand`; the sketches' `herHandBones`): her hand's bone's
    share given on to each finger's three bones across a band about its knuckle (12 mm), its middle (8) and last joints (6), her
    palm's points by their columns; her thumb's (its tube and the hole) to its root bone about its root (15 mm), its knuckle (10)
    and last joint (7); her palm's points near her thumb's root bone a share of it, all within 12 mm, none past 30.
  - MEASURED 2026-12-21 (her 0%, `posed.mts --measure --skip 10`): standing, T-pose, seated and squatting the same with her hands
    as without them (1.32 / 3.57 / 2.97 / 3.42 at the most; folds 0, 0, 9, 20); a loose fist (`posed.mts` `fist`) 2.16 at the most,
    6 folds, all on the palm's side of her left fingers' bent joints (hers 599). No point missed. PICTURED both hands from her
    back, palm, thumb's side and little finger's side beside hers at rest, her thumb's root close, and the fist.
  - CUT FINER AT HIS SPACING (Joshua, 2026-12-21: "1mm for all 10 fingers and toes, I'd do 3mm for the hand and feet to the wrist
    and ankle"; `template.ts` `HandFine`, `HAND_FINE`, `refineHands`; `anchors.ts` `layHandFine`). Each coarse quad of a hand cut into
    a grid of its own -- her palm's (and the web between her fingers) 3 by 3, a finger's and her thumb's 9 round by 10 along, a tip's
    9 by 9 -- and where a quad meets a coarser side (her wrist, where her arm is not cut; each digit's root) a band of quads takes
    that side's edges in threes (each coarse edge's two ends and two points half a row in, four quads). A quad's sides add up to an
    even number of edges, so a side is cut as its neighbour or in three times as many: a palm in 1 or 3, a finger round it as its
    palm or three times it (for 1.5 mm: 3, 9, 7, 0.9 by 1.4 mm; OWN_HAND_FINE=3,9,7, or 0 for the coarse hand). Every coarse point is
    kept, made first, with its labels and laid as before; a fine point is labelled by its coarse quad's nearest corner
    (`OwnTemplate.refined` has its quad and place, on the template before any insert: an insert drops it). Laid between the coarse
    points: each at its quad's bilinear mix, taken to her hand facing the quad's way, evened along her 8 rounds and taken to her
    again, her hand read:
    - SMOOTH (Phong's way, 0.75; flat, our quads, finer than her triangles, drew her facets in a sawtooth -- pictured), EVENED
      FIRST (10 rounds of Taubin's), OVER HER POINTS WELDED BY PLACE (her mesh is cut along her picture's seams; evened apart, the
      seams opened in cracks -- pictured);
    - EACH FINGER ON ITS OWN FINGER: her triangles told by the digit of our nearest coarse point along her skin (her fingers are cut
      apart, so the way from one to the next goes round by her web), a finger's points taken to that finger and her palm, unless
      that is further than all of her by 1.5 mm (`fine.slack`: where a cut's side was not closed, a hole). Her fingers lie against
      one another a millimetre apart, and a point beside a cut's top went to the next finger's side and back ring by ring (MEASURED,
      her ring finger's first ring's side column 1.3 to 2.7 mm in and out of its neighbours; pictured, flaps). Told by her bone
      lines instead, her index finger's side went to her middle finger's (pictured).
    - ITS WEIGHTS: her palm's share of her thumb by how far along our skin a point is from her thumb's own points (6 mm all of it,
      none past 25: `thumbSkinNear`, `thumbSkinFar`; GAME TUNING), not by its labels: in a fist an edge of 2.4 mm by her thumb's
      root, one end her thumb's by its label and the other her palm's, was drawn out 4.3 times. TRIED AND TAKEN OUT: its shares
      evened over its quads (points laid within a hair of each other on her little finger's crest came apart, 14 times out).
    - MEASURED 2026-12-21 (her 0%, against her hands as the room draws them, `herDrawnHands`): 36,998 points in both (694 coarse),
      18,500 a hand; the whole skin 67,079; its edges round a finger p50 0.96 mm (p5 0.64, p95 1.34), its palm p50 2.1 (p95 5.7);
      ours on her p50 0.05 mm, p99 0.34 on her fingers; HER HANDS OFF OURS p50 0.04 mm, p90 0.40 (coarse 0.87 and 3.16); folds
      (neighbours over 100 degrees apart) 418 of 73,752 triangles (coarse 47 of 1,336). Posed, at the most and folds (`--skip 10`):
      standing 1.32, none; T-pose 3.57, none; seated 2.97, 9; squatting 3.42, 20 (all as coarse); her head turned 2.46, none; a fist
      2.78 and 50 (coarse 2.16 and 6; hers 10.1 and 599): over 1.5 times 2,396 edges, most across the back of a bent joint, the
      worst over her right ring finger's last joint. PICTURED, her left hand beside the coarse and the fine, smooth and flat, from
      her back, palm, thumb's and little finger's sides and below; close on a fingertip, her knuckles and her curled little finger.
  - NOT RIGHT YET: at the top of each cut between her fingers a small flap of the finger's first rows, where her own cut stands in
    spikes; across the crest of her curled left little finger's knuckle its coarse rings 4 and 5 were laid 0.7 and 0.9 mm apart (rays
    square to its bones meet there), and 85 of its fine edges are under 0.1 mm there (freeing those coarse points into the evening
    changed nothing: her crest draws them back); a tip's three quads meet its tube at a corner of 180 degrees (9 folds a tip); her
    thumb's tip a little pointed; not in any garment's chart; the room does not wear it.
- **HER NECK AND HEAD, IN PROGRESS, OFF BY DEFAULT** (2026-12-21, the next part after her hands: "Sounds good. Keep working:)"; in `main` since v0.9.96; `trunk.mts` lays them with OWN_HEAD=1, `template.ts` `HEAD_PLAN`, `anchors.ts` `OWN_HEAD`,
  `headAnchors`). Her neck `neck` (19) eight rings on from the trunk's neck ring, its last where her neck meets her head, a band
  doubling its 56 columns to 112 half way up it (under ring 5: `HeadPlan.band`); her head `head` (20) 40 rings of 112; a cap over her crown, a 28 x 28 grid whose edge is her head's last ring
  (its corners on her crown's diagonals); each eye's block (rings 21..29, columns 3..19, mirrored) twice as fine each way (`eyeL`,
  `eyeR`, 21 and 22: a band doubling the block's loop, `joinRun`'s shape, and a grid inside); and down her face's middle her NOSE's
  block (rings 15..21, 8 columns either side, `nose` 23) and her LIPS' (rings 3..15 since 2026-12-21, 10 either side, `lips` 24), the same
  (`HeadPlan.middle`, `headBlocks`; MEASURED, the ring and column nearest her landmarks: her nose's tip ring 19, its foot ring 15,
  its wings ring 17 column 6; her lips' corners ring 13 column 8, her lower lip's foot ring 8, her chin ring 7; each block two
  columns past them, GAME TUNING). Two blocks may share an edge (her nose's and her lips' at ring 15, her nose's top and each eye's
  foot), never a quad. Every face a quad, closed: no open end at her neck. 7,697 points (her eyes 528 each more, her nose 420, her
  lips 648), 14,960 in the plain template (with her ears and her neck as it is now, 17,672). Laid by rays, all held:
  - WHERE HER NECK MEETS HER HEAD: a level ray from her neck's middle line (`OWN_NECK.centre` to `neckTop`) at each way round at the
    height of a smooth curve through `jaw` (MEASURED on her profiles about that line, 2026-12-21: the corner of her throat and the
    underside of her jaw 1.478 m at her front's middle to 1.513 at 60 degrees; under her ears and round her nape no corner, GAME
    TUNING), 4 mm under the corner in front. Her neck's rings straight between it and the trunk's neck ring, out from that line;
    the band's points half a ring under its ring.
  - HER NECK'S BAND HALF WAY UP IT (`HEAD_PLAN.band` 5 of 8 rings; a fault found 2026-12-21, fixed). With the band where her neck
    meets her head, at the corner of her throat and the underside of her jaw, its quads drew a comb of dark streaks under her chin
    from her front, her three-quarter and below (pictured); her neck's five rings were 1.5 to 2 cm apart. Moved down under that ring
    (eight rings, about 9 mm apart in front), and with that ring 4 and 8 mm lower, fainter streaks hung under her jaw still: the
    band's quads a 4-column pattern of facings beside the corner. Half way up her neck, and low (ring 2), none: her throat smooth
    from her front, three-quarter, side and back (pictured). +392 points (the rings over the band of 112). Its weights by a ring's
    share of the way up her neck (`OWN_WEIGHTS.head`: the shares tuned on five rings, at the same heights).
  - HER HEAD: each column a path from that line to the cap's edge, a ray at each step from inside her head (`low` under her jaw to
    `high` in her skull) rising evenly to the cap's angle, round her from where it leaves her neck to its place among her face's
    columns (crowded to her front, `t - 0.4 sin t`) and even again by the cap; its rings by length, three times as many a length over
    her face (1.49 to 1.645 m, on her front): lips and nose about 4 mm apart. A column's path is worked for any column u (a fraction
    between two for her face's finer grids), cached (`pathFor`, `along(u, v)`).
  - A JUMP IS COUNTED 2 MM (`OWN_HEAD.jump`): a step of a column's rays longer than that, where none was passed over, is across a
    hollow the rays see edge on (into a nostril and out over her nose's wing; along the underside of her nose), and counts 2 mm in
    its length. MEASURED 2026-12-21: her rays' steps over her face 0.8 to 1.5 mm; the column 6 mm off her middle jumped 12.8 mm out
    of her nostril, 38 mm more weighted length than its neighbours, and every ring under her nose stood 2 to 4 mm higher on it than
    on them and every ring over it lower: her lips in zigzags and her chin in vertical ridges (pictured). A point of a ring off the
    middle of its neighbours round her, at her chin: 3.3 mm at the most before, 1.1 after.
  - HER EARS PASSED OVER (`ear`, an ellipse from her side MEASURED on her points): a ray's hit on one is skipped and the column goes
    straight across under it, as the side of her head is there. The first rays met her ears' roots and our skin wrapped up into them in
    jagged flaps (pictured 2026-12-21). Her ears are parts of their own (below).
  - ITS WEIGHTS (`weights.ts`): her head and eyes all her head's bone (`OwnBones.head`: the one her poses turn her head by, Bone_015,
    her measure's `head`); her neck's rings her neck's bone's, her chest's 0.3 and 0.1 a fifth and two fifths up it, her head's 1,
    0.75, 0.5, 0.25, 0.08 down from where it meets her head by fifths, straight between (`OWN_WEIGHTS.head`). With half her head's on that ring and all of it 2 mm on, her head
    turned 40 degrees (`posed.mts --pose look`: neck flexed 25, tipped 15) drew the 2 mm out to 2.4 cm at her nape. And the trunk's
    neck share spread down its top four rings, 0.55, 0.35, 0.18, 0.06 (it was 0.45, 0.12: the trunk's top rings 3.66 times there).
  - MEASURED 2026-12-21 (her 0%): her head's skin off ours p50 0.09 mm, p90 0.30, p99 1.23, at most 2.35 (inside her nostrils); her
    eyes p90 0.16 and at most 0.49 (0.46 and 0.92 before their finer grids); her nose p90 0.72 (1.12 before its block), her lips 0.25
    and at most 0.83 (0.76 and 2.4). Our head's triangles facing into her: 2 of the head's 9,996 and 3 of the nose's 914 (in her
    nostrils). Posed, at the most and folds (`--skip 10`): standing 1.32, none; T-pose 3.57, none; seated 2.97, 9; squatting 3.42,
    20 (all as before); her head turned 2.46, none. PICTURED: her head from her front, three-quarter, side, back, above and below
    beside hers; an eye close; her head turned; her nose and lips from her front, three-quarter, side and below, before and after.
  - HER EARS, PARTS OF THEIR OWN (2026-12-21; `ear.ts` `layEar`, `HeadPlan.ear`, `earL` 25, `earR` 26): her head's block round each
    ear (rings 3..27, columns 28..44, mirrored: her ear and 1 to 2.5 cm round it) taken out, its loop of 80 of her head's points
    closed by rings drawn in to the floor of her concha (`OWN_EAR.centre`, MEASURED from her side: the deepest of her ear's cup) --
    14 rings of 80, a band halving them, 6 of 40, a band halving them again, 2 of 20, and a 4 x 6 grid over the floor of her concha;
    every face a quad. 1,505 points an ear (1,160 more than the head's grid there), 17,280 in the plain template. LAID FLAT FIRST:
    her skin inside the loop (seen from her side) laid in a disk, its edge on a circle by its length, every other point the
    mean-value average of its neighbours (no triangle turned over); a column the straight line in that flat from a loop point to
    her concha's floor, carried back onto her (two such never cross); a ring a share of each column's length on her, weighed up
    where her skin turns (`gamma`, 3 mm a radian); each ring's points evened along it on her 0.7 of the way (`beta`), eased in over
    the outer rings; the bands' points half way in the flat; the grid's inner points averaged in the flat. All on her triangles.
    - WRONG TURNS, EACH PICTURED AND TAKEN OUT: rays straight in from her side (they pass under her helix's roll); streamlines of a
      field solved on her ear (6 of 80 stuck in its valleys, spikes and tears in the pocket behind her ear); rings not evened
      (her ear's skin off ours p99 1.09 mm, 35 triangles facing against hers, thin quads fanned into the notch under her tragus).
    - A HANDLE IN HER RIGHT EAR'S SKIN IS CUT (`shortestHandle`, `largestPiece`): her right helix is joined to her ear under its
      roll at two places, a tunnel between (her skin inside the loop of genus 1, Euler characteristic -1; laid flat as it was, 85
      triangles turned over and our right ear folded at its helix's top, pictured). The shortest loop round it (Erickson and
      Har-Peled: from each point a tree of shortest ways; a loop must cross a line of the other generators an odd number of times)
      and the triangles on it taken out, 8 points at (-0.073, 1.591, -0.099); a loop round a hole is no handle. The first try, the
      shortest of the loops two spanning trees close, was 36.6 mm round her helix's roll and tore it (pictured).
    - ITS WEIGHTS her head's bone's, as her face's.
    - MEASURED 2026-12-21 (her 0%; `ownSkinEar.test.ts` a stand-in): her ear's skin off ours, left / right, p50 0.12 / 0.13 mm,
      p90 0.31 / 0.35, p99 0.78 / 1.07, at most 2.29 / 1.78; ours on her (0.01 at most); triangles facing against hers 6 and 6 of
      3,088; their least angle p1 9.0 / 10.4 degrees, p10 23.4 / 22.5. The rest of her head and every pose as before. PICTURED
      beside hers from her side, behind, in front and below.
    - THEN EVENED ALONG HER SKIN (`OWN_EAR.relax` 40, `relaxTurn` 3 mm a radian; `earGrid`, the template's ear block point for
      point; 2026-12-21, "Go ahead and self fix any issues you see"): behind her lobe and her helix the rings stepped from one column
      to the next where one went round her lobe and the next did not, quads as slivers, streaks of shade. Every point but the
      loop's moved toward the middle of its neighbours on her, her facing's turn counted as length, the move made in the flat.
      MEASURED (left / right, before / after): quads longer than four times their width 131 / 37, 156 / 40; facing against hers 6 /
      2, 11 / 0 (the full lay); least angle p1 9.0 / 15.7, 10.4 / 16.0 degrees; our facing off hers at our points (the shade) over
      20 degrees 20 / 20, 42 / 18 points; her ear's skin off ours p90 0.31 / 0.37, 0.35 / 0.39 mm, p99 0.78 / 1.18, 1.07 / 1.36 (a
      few points slide off the top of her helix's roll at its back). With no turn counted her skin off ours p90 0.95 mm; at 1 cm a
      radian the slivers came back. PICTURED from behind, below and in front: the streaks behind her lobe all but gone.
    - NOT RIGHT YET: a few faint streaks just under her lobe from behind (her facing off ours there 15 degrees at the most; her
      own skin is a ragged crevice there: pictured beside ours); her tragus and antitragus softer than hers -- by their look, not
      their place: round them and her concha her skin lies p90 0.28 to 0.47 mm off ours, at most 1.27 deep in her concha's floor
      (MEASURED 2026-12-21, her left); a normal map baked from her gives their edges back.
  - HER NOSTRILS, CUPS OF THEIR OWN (2026-12-21; `ear.ts` `NOSTRIL`, `nostrilFrame`, `HeadPlan.nostril`, `nostrilL` 27,
    `nostrilR` 28; "Keep working on the head, ears, and neck"). Her nose's own grid bridged each as a slot three columns wide (it
    dipped 3 to 4 mm into each: pictured). A block of her nose's finer grid round each (rows 1..7, columns 17..25: 1.8 to 13 mm off
    her middle, from her nose's foot to under its tip; her right's mirrored) taken out and closed as an ear is (`layEar`, made
    general: a `CupFrame`, and a cup halved once, `quarter` 0): her skin inside the loop seen ALONG HER NOSTRIL'S PIT (up and back
    40 degrees: MEASURED from its opening to its ceiling; seen from straight under her nose the back of her pit, behind the sill of
    her nostril at z 9 to 10 mm, lay outside the loop and the cup's floor was a flat lid across her nostril: pictured), between
    1.528 and 1.556 m, its rings drawn in to her nostril's ceiling (MEASURED: the highest of her skin facing down in each, (0.0058,
    1.547, 0.0111) and (-0.0056, 1.5473, 0.0131)) -- 4 rings of 28, a band halving them, 3 of 14, a 4 x 3 grid; 181 points a
    nostril, 70 of her nose's grid's taken out. MEASURED (the full lay, her 0%): her nose's skin off ours p90 0.72 -> 0.20 mm, at
    most 2.35 -> 1.16; her skin round her nostrils p90 1.04 -> 0.24, p99 1.99 -> 0.74; our nose's and nostrils' triangles facing
    against hers 3 -> 2; her head p99 1.33 -> 0.61 mm. PICTURED from under her nose and her three-quarter beside hers: her oval
    openings and their pits. `tests/ownSkinEar.test.ts` (a nostril numbered as the template has it).
  - HER LIPS' BLOCK DOWN OVER HER CHIN (rings 3..15, it was 7..15: `HEAD_PLAN.middle`). Ended at her chin, where its band turned its
    corners our facing was 13 degrees off hers at the head's ring under it (MEASURED), drawn as a V of creases across her chin from
    her front (pictured); its band under her chin now, none (pictured). +264 points.
  - THE SEAM OF HER LIPS, AND HER LIPS' ROWS EVENED (`OWN_HEAD.lipSeam`, `rowEven`; `lipSeamRows`, `evenedRows`). Her lips' rows,
    laid by each column's own length, crossed the seam of her lips at a slant (our facing up to 37 degrees off hers along it) and
    stood 0.3 to 0.8 mm higher or lower on one column than the next (each column's length its own: her nostrils, her philtrum),
    drawn as vertical streaks down her lips (MEASURED and pictured). Now on each column the deepest hollow between rings 9 and 14
    (her skin further out on both sides of it) is her seam there, a row laid on it (the row nearest it at her middle) and the rows
    either side 1 mm along her skin from it, the rows over and under spread between, eased to nothing where her seam is shallow
    (her mouth's corners) and over the block's last 4 columns; then each inner row's heights evened along it ([1 2 1] / 4, 3
    rounds) and each point moved along its column to its evened height. Her columns' paths pass over her nostrils' pits as over
    her ears (`OWN_HEAD.nostrils`, a box each side). MEASURED (her lips, our facing off hers): over 10 degrees 35 -> 19 points,
    over 20 degrees 11 -> 5, p99 26 -> 17.5 degrees; the rows' heights across her lips within 0.1 to 0.2 mm of the next column's.
    PICTURED from her front, three-quarter and below: no streaks down her lips, her mouth a clean line.
  - HER MOUTH OPENS (2026-12-21, Joshua: "Keep going with the knob then mouth"; asked before, "Is the mouth able to open and close
    or that's later?"; `HeadPlan.mouth`, `mouth` 31). Her lips' grid's seam row (row 18) is split between her mouth's corners
    (columns 2 and 38, |x| 24 mm: the room's corners, `faceRig.ts` FACE_MOUTH): its points her upper lip's, a copy of each her
    lower lip's (ring 0), and the slit closed by a POCKET behind her lips -- 6 rings of the slit's 72 points, each `depth` 30 mm
    straight back, up or down `open` 8 mm at its middle (a sin² of the way back, a lens across), `wide` 15% wider at its far end, its
    last ring closed by a row of quads, each upper point with the next lower one (`OWN_HEAD.mouth`, GAME TUNING); turned as her lips
    are (`fit.ts`: her skin's facing says nothing inside her). Shut, the two lips' points lie together. Toward her mouth's corners,
    where her seam is shallow, the seam row goes on at a height eased from her seam's to her mouth's corners' (y 1.518, MEASURED)
    and is held there as the rows are evened (evened on to the grid's edge, where the row turns down her cheek, her corners were
    2 mm under hers). +467 points.
    - OUR JAW'S BONE (`OwnBones.jaw`; the sketches' `own_jaw`, a child of her head's at her jaw's hinge, FACE_JAW_HINGE, turned about
      her left-right line up to FACE_JAW_MAX, 14 degrees, as the room turns her jaw): of her head bone's share, the room's jaw weight
      (`ownJawWeights`, `faceJawWeight`) -- her chin and lower lip all of it, her lower lip less toward her corners -- READ WITH ITS
      SEAM MOVED ONTO HERS in each column: the room's seam is a curve through her middle and corners, hers wanders up to 2 mm under
      it, and her lower lip's copies there took a third of the turn, her lower lip's edge drawn up in spikes as it opened (MEASURED,
      pictured). Her upper lip's seam points take what her upper lip has a millimetre over the seam, her lower lip's copies what it
      has a millimetre under, each half of the pocket as its lip's point (held at none, her upper lip's seam points stayed while the
      row over them took a little near her corners and went past them: a fold at each corner).
    - MEASURED 2026-12-21 (her 0%, `posed.mts --skip 10`): standing as before, 1.32 at the most, no fold; jaw half open 3.55, 4 folds;
      all the way 6.23, 5 folds -- the worst the pocket's far end, 3 mm drawn to 19 mm (the back of her mouth opening), the folds one
      at each corner and three at the pocket's far corners. PICTURED shut, half and all the way open from her front, three-quarter,
      side and below (`posed.mts` poses `jawhalf`, `jaw`; WIRE=0 for no edges): a lens-shaped opening, its inside a dark pocket;
      shut, a line where her lips meet.
    - NOT DONE: the room does not wear it; a small crease at each corner as it opens.
    - ITS POCKET ROOMIER SINCE HER TEETH AND TONGUE WENT IN (below): 4 cm deep, 9 mm open, sin(pi f) of the way back (`round` 1;
      `teeth.ts` `pocketPoint`). At 3 cm, 8 mm and a sin² it was a narrow slot behind her teeth, her tongue under its floor all but
      its tip (pictured). MEASURED after (the full lay, her 0%, `--skip 10`): jaw half open 3.21 at the most, 4 folds; all the way
      5.58, 5 folds (the pocket's far end, 3 mm drawn to 16.6); standing 1.32, none; her head turned 2.46, none. Its rings two and
      on at least 6.8 mm inside her outer skin, shut and open (4.9 before).
  - HER TEETH AND HER TONGUE (2026-12-21, Joshua, of teeth and a tongue in the mouth that opens: "Yeah, sounds good to me:)";
    `teeth.ts`, `HeadPlan.mouth.teeth`, `.tongue`; parts `teethUpper` 32, `teethLower` 33, `tongue` 34). The room paints a row of
    teeth on the curtain its jaw stretches (`faceRig.ts` FACE_MOUTH_INSIDE); ours are solid, each a CLOSED SHELL OF QUADS facing
    out (`fit.ts` never turns them):
    - FIVE TEETH A SIDE IN EACH JAW (central and lateral incisors, canine, two premolars: what an open mouth shows), each a tube of
      9 rings of 12 points from its root's top (hidden in the pocket's wall, which is its gum) to its edge, both ends closed by a row
      of quads across it. Its crown by the usual tables at 0.95 for a woman (BIOLOGICAL SHAPE: width, thickness, height); its
      cross-section a rounded box widest a third of the way up from its edge, narrower at its neck and toward its tongue side, thin
      at an incisor's edge, a canine's and premolars' edge a cusp; leaning out from its root (14 to 2 degrees). A CANINE'S AND A
      PREMOLAR'S TOP A DOME (`dome` 2.2, 2.0, 1.8 mm, `domeTop` 0.55, 0.45, 0.45; their corners rounder, `boxy` 2.3): a quarter
      ellipse in from its sides to its edge. Flat, its last two rings were nearly the same size, and from her three-quarter her far
      lower canine and premolars read as a clump of blocks (pictured, before and after: a rounded crown).
    - ON ONE CURVE: her upper teeth's lip side at their edges 7 mm behind the seam of her lips at her middle, then 9.5 (|x| / 18)^2.75
      mm further back (her canines' tips 34 mm apart and 9.5 mm back, her second premolars' cheek sides 48 mm apart and 21 mm back:
      BIOLOGICAL SHAPE); her lower teeth's on that curve brought in 4 mm (overjet); each tooth on its share of the curve's length, and
      FLATTENED AT ITS CONTACTS: never past the upright plane across the curve where it meets each neighbour, less 0.1 mm (spaced alone,
      round the curve its corners ran into the next tooth's -- MEASURED by the test; spaced 0.6 mm apart, gaps at every tooth). Less
      0.05 mm since the same evening (0.1 mm apart), its incisors' corners squarer (`boxy` 3.4 and 3.0) and every tooth fuller at its
      neck (0.86 of its widest; it was 0.72): a dark V stood between each two teeth at their necks, where her gum's papillae would be
      (pictured from above and below, gone after).
    - SHUT, as a mouth bites: her upper incisors' edges 2.6 mm under the seam of her lips (a woman's show 2 to 4 mm under her upper
      lip with her lips apart), her lower incisors behind them and 2 mm over their edges (overbite); her premolars, which a box cannot
      fit cusp into fossa, her lower ones' tops under her upper ones' (GAME TUNING). With her lower incisors' edges under her upper
      ones' (the first try), her lower teeth hid behind her lower lip when open (pictured).
    - HER TONGUE a tube of 12 rings of 16 from its tip back 52 mm (stations of half-width, half-height, top: GAME TUNING), its tip
      7.5 mm behind her lower incisors' lip side, a groove down its middle, never nearer any tooth than 1 mm at its sides.
    - Her upper teeth her head's, her lower teeth and her tongue her jaw's (`ownJawWeights`: 0 and 1).
    - MEASURED 2026-12-21: `tests/ownSkinTeeth.test.ts` -- each shell closed and facing out, no edge of one through a triangle of
      another, overbite and overjet; posed (the sketches' stage, shut, half and all the way open): none of them nearer her outer
      skin than 8.6 mm (her upper teeth), 10.8 (her lower) and 3.6 (her tongue, open, under her chin), and none outside her but in
      the mouth's cavity. +2,352 points. PICTURED shut, half and all the way open from her front, three-quarter, above and below
      (`posed.mts`, CLOSE=mouth, MOUTH_VIEWS for others).
    - NOT RIGHT YET: no molars (behind her cheeks); no gum of its own between them (the pocket's wall); the room does not wear them.
  - THE WHOLE SKIN WITH HER HEAD (no hands): 32,900 points with her teeth and tongue (30,548 with her mouth, 30,081 before it; the
    template 21,047, 18,695, 18,228). Every pose as before (standing 1.32, her head turned 2.46, T-pose 3.57, seated 2.97 and 9
    folds, squatting 3.42 and 20).
  - HERS, NOT OURS (MEASURED 2026-12-21, each before a cure was built): (1) THE FAINT LINE DOWN HER CHIN'S MIDDLE AND HER LOWER
    LIP'S: our points there lie on her skin (within 0.04 mm), and her skin bends more at her middle than beside it (her bend over
    1.5 mm either side, 0.07 mm at her middle and 0.03 to 0.04 a column out; ours 0.09 to 0.15 at our middle column, 0.03 to 0.07
    beside it); her own mesh lit by its facing as ours is draws the same line (pictured). Put on her middle exactly (x 0; ours is
    at 0.3 mm) it changed nothing seen. (2) HER UPPER LIP'S BORDER: down her upper lip at her middle and 5, 9 and 12 mm out, her
    skin turns no more than 17 degrees over 1.5 mm above the seam of her lips; the crisp edge seen on hers is her facets.
  - HER THROAT'S HOLLOW (the notch at the base of her neck) is softer than hers: our points lie on her skin (0.01 mm) but its
    walls are between our columns there (6 to 7 mm apart; the hollow 8 mm deep, its rim 10 to 11 mm either side of her middle),
    her skin off ours p90 0.94 mm, at most 1.74. TRIED, NOT TAKEN: her neck 12 rings with its band at its first ring (112 columns
    from there up) draws the hollow and its walls nearly as crisp as hers, but the band lies in the hollow and from below its
    quads draw teeth across it (pictured); with the band at the third ring, a little crisper and teeth again. A normal map baked
    from her, as the game skins have, gives the hollow back on the skin as it is.
  - NOT RIGHT YET: the room does not wear it.
- **HER NAVEL, HER NIPPLES AND HER OPENING, PATCHES OF THEIR OWN** (Joshua, 2026-12-20, of the test piece: "missing the
  approved bellybutton and nipples, but can be added later with the opening"; then "work on the remaining body parts as it will
  affect the clothing especially around the opening, and bellybutton/nipples, but still keep it link it to the clothing visible
  slider for manual adjustments but leave auto the default"). `ownSkin/patches.ts` (its header has each part and why):
  - SET INTO THE GRID (`insertPatches`): a block of the trunk's quads round the place taken out, its loop kept, rings of as many
    points inside it (a few millimetres apart in her nipple and her navel's pit), the block's own inner points as its middle;
    every face a quad. Her navel's block 4 x 4; A NIPPLE'S BLOCK IS ITS BREAST (`PATCHES.nipple.box`: 4 rings down and up, 2
    columns toward her middle and 4 out; his, of the first, 4 x 4: "Can it be a little smoother and not look so
    pixelated/gridded around the nipple… also the breast profile shape?"). A ring further down and a column further out each
    way put its outer rings over the crease under her breast and drew spokes of shade (pictured).
  - A BREAST'S RINGS BY HIS SPACING (Joshua, 2026-12-20: "1mm for the nipple, 2mm within a 6mm radius, go to 4mm spacing from
    6.1-12mm, etc…"; of three ways past that, "Build C": 5 mm out to 7.5 cm, then widening to the body's grid at the block's
    edge; in `main` since v0.9.96). `PATCHES.nipple.plan`: rings 1 mm apart to 4 mm out, 2 to 6, 3 to 12, 5 to 77 mm,
    laid at their own distance to 2.5 cm and past it stretched or squeezed toward the loop's own distance that way
    (`ringDistance`: the loop is 79 to 117 mm from the tip); the points round a ring doubled from the loop's 28 to 56 past 3 cm
    and 112 past 6.5 cm, halved back over the last 2 cm, by a band of quads that doubles a ring's points (`joinBand`: three
    points between each two of the coarser's edges, six quads; every face a quad). 1,351 points a breast (399 before); our skin
    6,200 in all. MEASURED on her at 0%: rings 0.9 to 1.0 mm apart to 4 mm, 1.8 to 2.9 to 11, 4.5 to 4.9 to 72 mm, the way round
    at most 5.7 mm out to 72 mm (before: none between 25.7 and 51.1 mm out, and 10 to 16 mm round over her outer breast); its
    edges p50 4.0 mm (hers 3.3), the turn of its facing from one point to the next p50 3.6 and p90 8.7 degrees (hers 3.8 and
    8.3; before 7.0 and 13.7). Its breasts stretch no more than before in any pose (1.04 at the most, her T-pose).
    The crease under her breast was then drawn in steps (the dense rings crossed it on a slant: the crease is a U and the
    block's bottom edge, the trunk's ring 19, lay level in it under her nipple): pictured, and fixed next.
  - AND ON HER CREASE, RINGS 1 MM APART ACROSS IT AND ITS POINTS 1 MM APART ALONG IT (Joshua, 2026-12-20: "make around the
    creases at 1mm"; "I'm good with 1mm and okay with the extra budget"; in `main` since v0.9.96). Her crease is FOUND
    ON HER SKIN as the patch is laid (`PatchCrease`, `layPatch`): along each way round from 90 to 290 degrees (0 up her, 90 toward
    her middle for her left breast, mirrored for her right), her skin's bend toward her facing over 3 mm either side of each
    millimetre from 45 to 160 mm out, and the one smooth line of most bend through the ways (dynamic programming), followed all
    the way where she bends 10 degrees and more over 6 mm, none under 6. Five rings at -2 to +2 mm about it (`RingSpec` kind
    `crease`), sixteen points a loop's edge along its section (the loop's edges from straight in toward her middle round under
    her breast to straight out at her side: 19 of 34; 1.1 to 1.5 mm), graded in from 10 mm inside it and out to 7 mm outside it
    (four and eight a loop's edge), each band that doubles its points about as deep as its coarser ring's points are apart; where
    she has no crease the rings past 77 mm are laid evenly to the loop, and between, the two mixed. THE BLOCK 5 RINGS DOWN, 4 UP,
    2 COLUMNS IN AND 6 OUT (MEASURED, along her skin from her left nipple: her crease 80 mm out under and toward her middle, 91
    straight down, 125 out at her side; the trunk's ring 18 118 to 119 mm under her nipple, its column 9 141 to 148 out at her
    side). Where the loop is within 6 mm of the rings about her crease it is followed less, none at 2 (`LaidPatch.follow`): toward
    her middle, where the two blocks' columns stop, 9 points of her right breast's crease ring.
    WRONG TURNS ON THE WAY, EACH PICTURED AND MEASURED: (1) joined straight from sixteen a loop's edge to eight over a band 6 mm
    deep, our facing turned up to 55 degrees from one point to the next along the rings beside it (p90 18 to 20), and under her
    crease the skin was drawn in stripes across it a millimetre apart; graded, p90 3.0 to 4.2, at most 14 -- the stripes gone.
    (2) Before that was found, two cures that changed nothing: her distance counted across her triangles instead of along her
    edges (`acrossHer`, kept for the breasts: it is the truer measure), and our points laid on her surface smoothed by her own
    facing (Phong: 0.17 mm at the most). READ OUR FACING ALONG THE RINGS (its turn from one point to the next round each) BEFORE GUESSING AT HER SKIN.
    (3) A FAULT FOUND ON THE WAY, fixed: `insertOpening` renumbered every patch's points but its joins' (`OwnPatch.joins`).
    MEASURED 2026-12-20 on her at 0% (`tests/ownSkinPatches.test.ts`): her crease followed along 59 and 66 of the 81 ways round
    under her left and right breasts, 75 to 126 mm out; the crease ring on it within 0.1 mm; the rings either side 0.96 to 1.04 mm
    from it (p5 to p95); its points at most 0.98 mm apart along it; her facing turns 25 and 29 degrees over the 4 mm across her
    crease, 12.5 and 9.8 over the 6 mm inside it. Her breast's edges p50 1.8 mm (hers 3.4), the turn of its facing from one point
    to the next p50 2.4 and p90 6.8 degrees (hers 3.6 and 7.9). Posed: its breasts stretch at most 1.04 standing and seated, 1.11
    squatting, 2.07 in her T-pose (the block now reaches her side toward her armpit, where the trunk's quads were: the rest of
    our skin as before, at most 3.63). 5,202 points a breast (1,351 with option C alone): MORE THAN THE 2,000 OR SO TOLD HIM.
    Trims worked out, not built: three rings at 1 mm (4,474), and the section only where she has a crease (4,054); 2 mm along it
    (3,350). NOT LOOKED AT: the crease at her 100 and 200% bellies (carried as our skin is: `evenedAt`).
  - EACH BREAST ENDS ON ITS OWN OUTLINE, AND THE TRUNK'S ROWS UNDER IT FOLLOW HER CREASE AS A BRA'S BAND DOES (Joshua,
    2026-12-20, of the block's rectangle under her breast, his marks round the rings turning from her crease's U back to it:
    "trying to map out like a bra area or something else would be challenging because the vertices are not evenly spaced much
    and rounded around the breasts. We haven't done the bellybutton yet, but the same…"; of the fix put to him: "Yeah, go ahead
    and fix it… the hardest areas are the breast, navel, crouch, and any creases like under the arms… the rest is easier";
    `patches.ts` `patchOutline`, `outlineAnchors`, `PatchOutline`; in `main` since v0.9.96). Along each way round her
    nipple the loop is `gap` (25 mm) past her crease where her rings follow it, elsewhere the block as the trunk first laid it
    with its corners rounded (`round` 18 degrees), the two mixed by how much her rings follow her crease evened over 10 degrees,
    the line evened over 10 more; never nearer her front's middle than 22 mm across her (`middle`: kept off it by nothing, 30 mm past her
    crease, the two breasts' lines met at her middle under her cleavage, pictured). The loop's four corners stay at the ways they were laid
    at and each side's points go evenly along the line BY THEIR LENGTH ON HER (by the chart's own r dθ the last points toward her
    armpit were 26 mm apart where the rest were 15, and a quad there turned over squatting: MEASURED, a fold more). The whole
    trunk is then laid again with the loops held there (`layOnHer`), and the patch inside them: between her crease and the loop
    its rings run parallel to her crease, evenly spaced, where they turned from her crease's U back to the rectangle before.
    GAME TUNING but where MEASURED. MEASURED 2026-12-20 on her at 0%: the loop turns at most 26.2 and 26.8 degrees from one
    point to the next (the block's corners before: 67 to 95), its points 13 to 16 mm apart on her (12 to 23 before), 20.8 mm
    from her middle at the nearest; the patch's outermost ring at most 8.4 mm from it under her crease; how much higher the
    trunk's rings 18 to 14 are at her breast's sides than under it, 21.6, 13.8, 8.3, 4.8 and 2.5 mm (5.4, 3.7 and 1.9 for 18
    to 16 before); posed, as before (standing 1.22, 2 folds; T-pose 3.62, none; seated 3.25, 5; squatting 3.66, 7); her
    breasts at most 2.00 in her T-pose (2.07 before), 1.19 squatting (1.11); the facing along the rings under her crease p90 2.8 to 4.2 degrees
    (3.0 to 4.5 before). Her points as many as before (13,860).
  - AND ITS BOTTOM IS FLAT, ONE LEVEL LINE UNDER BOTH BREASTS, THE STRIP BETWEEN THEM STRAIGHT DOWN TO IT (Joshua, 2026-12-20,
    his marks on the rows' picture: a curve down each breast's inner outline and one straight line under both: "can we also have
    the mesh follow the same general shape and keep everything straight or curved?"; in `main` since v0.9.96). Following
    her crease's U all the way, the loop's bottom rose toward her middle: the strip between her breasts split into a peak under
    her cleavage, and the trunk's rows under them ran in a W. Now (`patchOutline`): under her nipple, wherever going on out
    along a way takes the line down, it goes on until it reaches `floor` (one height for both breasts: the mean of their lowest,
    `outlineAnchors` laying them twice), her middle's margin (`middle`), or the line's own furthest out at her side within
    `rise` (15 mm) over the floor -- its inner side straight down her cleavage, its bottom level, its outer side straight down
    -- its corners rounded over `corner` (2 degrees: at 6 they stood 5 mm over the floor, the strip's foot 5 mm over the line
    under her breasts; at none, a fold more squatting); its two bottom corners at the ends of the run laid on the floor, the
    bottom side's points evenly along it. The rings past her crease take the loop's corners less the further in (`soften`, 20
    degrees of the chart: its next ring in turned 42 degrees in 3 mm at the bottom's outer corner, 21 eased). And the trunk's
    chart over the block, read from the trunk as laid inside the new loops (`blockGrid`), runs level across each breast's lower
    part. GAME TUNING but where MEASURED. MEASURED 2026-12-20 on her at 0%: the loop's bottom level within 2.6 mm, both breasts'
    at 1190 mm off the floor; its inner side 20.5 to 21.9 mm off her middle from her nipples' height down; its bottom corners
    turn 59 to 75 degrees, every other point at most 24.2; the trunk's rings 18 to 14 across both breasts (columns 47 round to
    9) within 2.9, 1.4, 1.3, 1.0 and 1.6 mm of level (22.3, 14.4, 9.6, 6.4 and 3.6 before); posed, as before (standing 1.22, 2
    folds; T-pose 3.62, none; seated 3.25, 5; squatting 3.66, 7), her breasts at most 1.89 in her T-pose (2.00), 1.17
    squatting (1.19); the facing along the rings under her crease p90 2.9 to 4.3 degrees. PICTURED, wires and the trunk's rows
    on her skin from her front and three-quarter, close on the bottom's outer corner, and the sports bra (its bottom now one
    level edge), the bandeau and the crop tee. The crop tee's hem is left at ring 15 (ring 18 is level now).
  - A PATCH'S PLACE IN THE TRUNK'S CHART IS WHERE IT LIES IN THE TRUNK'S OWN GRID OVER ITS BLOCK (`layPatch`'s `grid`,
    `blockGrid`; `LaidPatch.chart`): the trunk as laid (before the patch was set in) has its own quads over the block, those are
    carried into the patch's chart on her, and each of the patch's points reads its column and ring off the corners of the one
    it lies in. By its share of the way out (`patchChart`, kept for the tests) a ring ran bunched over a breast toward its loop
    and kinked through her navel's middle (pictured): now the rows run straight through her navel (MEASURED: her navel's points
    off the height their rows give them at most 1.33 mm; 4.40 by their share of the way out) and smooth over each breast, round
    under it along her crease. So a hem meant level goes at ring 15 or lower (`OWN_GARMENTS`: the crop tee's, at 18 before, ran
    in a scallop under each breast, pictured; it is at 15). The sports bra's band and the bandeau keep their rings: pictured,
    one smooth edge each (the bandeau's seam down her middle, the sports bra's step under each breast, gone).
  - LAID IN POLAR CO-ORDINATES ON HER SKIN (`layPatch`) about her navel's floor and each nipple's tip (`findMiddles`: her
    skin's height over the bowl it makes 1.5 to 4 cm out; MEASURED, her navel (-0.0008, 1.0091, 0.0622), her nipples (±0.1045,
    1.2820, 0.0714)): how far along her skin, which way round.
  - UNDER CLOTH (`underCloth`): each point taken to the bowl her skin makes round it; a garment draws it `flat + keep (laid -
    flat)`, keep its DETAIL -- AUTO by its fabric (`OwnGarment.fabric`, the room's table: `detailMaterials.ts` `autoKeep`,
    `autoVulva`) or set by hand (`OwnGarment.detail`), as the room's BREAST, NAVEL and VULVA DETAIL (`garment.ts`
    `garmentKeep`, `detailShares`).
  - HER NAVEL IN AND OUT (his: "I haven't see the outie bellybutton yet"): the room's own navel piece's two shapes
    (`navelPiece.ts` `navelHeight`: her outie and the reference bowl) read at each of the patch's points where it lies in the
    plane her skin faces (`LaidPatch.uv`, `normal`), kept in `own-trunk.json` (`navel.out`, `.bowl`), and moved along that
    facing by the room's in/out number (`navelMove`: 0 her outie, 0.5 flat, 1 her navel as laid, and past them as the room's).
    MEASURED: the outie 10.3 mm out at the most, the bowl 8.9 in. The sketches' `--navel <x>`.
  - HER OPENING (`insertOpening`, `layOpening`): the gusset's rows 1 to 5 taken out, rings closing on a split along her cleft
    (`herCleft`, from the room's `BIRTH_AREA`; `cleftRows` where its ends lie along the gusset), confocal ellipses about it, the
    last the split itself, open, its two sides at one place. Its shape is her body file's at her cleft, eased in toward the split
    -- MEASURED 0.4 mm at the most from her crotch bridged: her body file's cleft is shallow there.
    ITS RINGS FINER TOWARD HER SPLIT, AS LEVEL LINES ROUND IT (2026-12-21, of the room's lips to be carried onto ours; `OPENING`
    `rings`, `openingLayout`): sixteen rings, the loop's 20 points doubled to 160 by `joinBand`s, about a millimetre apart
    within the lips' rounded edge at her split's sides; each ring a level line of a harmonic function of the chart about her
    split (1 on the loop, 0 on the split; `openingColumns`, SOR on a 0.4 mm grid), its level chosen so that across the middle of
    her split's sides it lies its share of the way to the loop; each point's way round even along her split. Laid as her
    loop's points' ways (interpolated between the loop's slots, or along columns of the harmonic function, or by those columns'
    lengths), the side bands folded: 138 to 140 of the chart's 2,060 quads (5 now). 2,150 points (160 before); our skin 34,890
    with her head.
    ITS POINTS CROWDED AT HER SPLIT'S TIPS, SPACED OUT ALONG ITS MIDDLE (Joshua, 2026-12-22: "how many vertices do we have around
    the opening? Could the tips be more and fade to more spacing and still look good?"; of the trial: "will be better in the long
    run I believe as when it opens, has less points to cross into itself"; `OPENING.tips` 0.6, `splitWay`): its rings in from
    the doubling at 4 times the loop's, its split 80 points, 0.7 mm apart at each tip and 2.2 mm through its middle (its place
    along her split even in u mixed with (1 - cos 2 pi u) / 2), the rings across it as they were. MEASURED 2026-12-22 on her at
    0%: 1,230 points (2,150 with 160 even, 0.8 mm apart); our skin 33,970 with her head; folds near the opening 79 with her lips
    (101), 21 without (38); her lips against the room's height at our points p50 0.9 mm, p90 2.8 (0.8 and 2.3: not seen in the
    pictures); 80 points even along it (1.6 mm apart) no better. Its split's two sides still at one place, point for point.
    PICTURED with her legs apart from in front low, below and her three-quarter beside 160, and laid flat: the rings round each
    tip a tight web, no band where they double through her lips' middle, to the eye as good as 160; the twist down her split's
    back half in all three.
    WHICH SIDE OF HER SPLIT A PLACE OF HER SKIN IS ON IS TOLD BY WHICH SIDE OF HER MIDDLE IT LIES (a fault found 2026-12-21,
    fixed; `layOpening`'s chart). By each cleft sample's own way across her, a place of her right side near her split's back,
    where her cleft turns up between her cheeks, was read as her left's: the chart had a hole there (four points of a lay with
    a row more behind found no triangle, and had no place) and two layers on her left; our points there were laid on the
    nearest triangle's edge. MEASURED, our opening's quads folded at rest (neighbours' facings over 100 degrees apart): 76 before,
    39 after, laid alone; in the full lay, its and the gusset's round it 85 before, 46 after (the coarse opening's 50).
    HER LIPS, BY THE ROOM'S OWN RULE (Joshua, 2026-12-21, of the next part: "her opening, carried over from the room's detailed
    one"; `lips.ts` `lipsByRule`, the room's profile `vulvaMesh.ts` `lipProfile`, taken out of its area's closure): each of our
    points within 3.5 cm of her split along our skin lifted by the room's profile (VULVA_OPEN's numbers, shut) at its distance
    from her split in the chart and its place along it, `lipQ` -- the cosine of its elliptic angle about her split, so they
    round her split's tips (by its place along her split alone they stood in a cliff by each tip, and our points by her
    split's back crumpled: pictured) -- along her bridged skin's facing evened over 8 mm (`OWN_LIPS.even`: along her own facing
    they stood in facets down her split, her file's facing turning up to 19 degrees there: pictured). Read off the room's area
    as it draws her instead (`scripts/probe-vulva-lips.mjs` writes `scripts/data/sarah-v2-vulva-lips.bin`: the area's points
    and its lips' move, read from the room bare at her 0%; `lipsOn`), they stood in steps along her split, 1.7 mm on the mean
    along its innermost rings and up to 5: that reading holds ours to the room's -- MEASURED, ours off its height p50 1.1 mm,
    p90 2.4. 2,135 points lifted, 15.0 mm at the most; 7 of the gusset's (3.1 mm). Under cloth `keep` of them, VULVA DETAIL's
    (`garment.ts` `detailShares`). The sketches' `--lips <x>`; a close view of part of the opening, OPENING_NEAR='x,y,z,r'.
    MEASURED at rest, folds near the opening 73 with her lips (46 without). PICTURED with her legs apart from in front and low,
    below and her three-quarter, beside the room's, and close on her split's back standing.
    THE LEGS' SEAMS MOVED OUT SO HER LIPS FIT (Joshua, 2026-12-21, of moving them: "yes"; `anchors.ts` `OWN_CROTCH_PATH`'s two
    middle places down her inner thighs' walls beside her opening). Our opening reached 10 to 12 mm from her split along her
    skin; the room's lips go 28 mm out and were still 13 mm high at its edge, then dropped to her skin: petals of them stood off
    its sides (pictured). Her crotch's flat bottom is only 9 to 14 mm either side of her middle and her inner thighs go straight
    down under it (MEASURED, sections across her); the room's lips lie down those walls. Now 22 to 25 mm (the chart's edge,
    MEASURED). PICTURED with her legs apart beside the room's, and the briefs, the high-cut bottom and the swimsuit from below
    and behind standing (their crotch a little wider, as it was else).
    HER LIPS ALONG HER SPLIT AS THE ROOM'S CREST HAS IT (2026-12-22, Joshua: "go ahead and work" on her lips' front end;
    `lips.ts` `LIP_CREST`, `lipCrest`, `lipSeed`): their height along it a table read off the room's crest at our chart's y (its
    crest over 15 mm, in from her split's front tip and on from its back one), and each point's distance ACROSS her split, past
    its tips too, so her two lips run on either side of a groove there and fade, as the room's do. By her elliptic angle (`lipQ`,
    every place past a tip at its end: none of the lip) they were nothing down her middle ahead of her split's front tip, with a
    lobe either side 3 to 5 mm higher than the room's -- a boxed notch at its front (pictured) -- and ended 6 mm sooner than the
    room's behind its back tip. (A WRONG READING OF MINE FIRST, told to him: "her lips' front ends about 7 mm sooner than the
    room's" -- our mesh has no points down her middle there; along her crest ours ran FURTHER forward than the room's.) MEASURED
    (her 0%), her crest at 2 mm steps of z, the room's / ours: z +1 3.7 / 3.9 (6.8 before), +3 2.1 / 1.8 (5.0), -1 5.9 / 7.4
    (8.7); behind her back tip z -69 6.7 / 6.7 (8.1), -66 7.8 / 7.9 (9.2), -78 3.4 / 1.6 (2.8), -81 2.1 / 0.4 (0); 2,152 points
    lifted, 15.0 mm at the most; off the room's height p50 0.8 mm, p90 2.3; folds near the opening 38 without her lips, 101 with
    (86 before; a count of neighbours over 100 degrees apart, most along its middle rings and where her lips' inner faces meet:
    the pictures show no flap). PICTURED close on her split's front tip and back tip, before and after (front: the notch gone,
    her lips meeting in a hood; back: softer), and whole beside the room's.
    HER TWO LIPS NEVER PASS THROUGH ONE ANOTHER (2026-12-22, the crease and the twist down the back half of her split; `lips.ts`
    `keepApart`, its `LipSplit`; the lay gives each seed its place along her split and its side, and her split itself). Behind
    her split's middle her split lies at the top of the arch between her inner thighs, and lifted along their facing, which
    leans 30 to 64 degrees in toward her middle, every point of each lip was carried past her split: the two lips' heights out
    of her a smooth pair of pillows, their places across her each the other's (MEASURED in sections across her; the room's own
    area does the same, its inner faces painted). Now a lip's move toward her split (in her split's own frame) is taken out,
    eased to no more than 0.3 mm (`OWN_LIPS.soft`); its move away from it and out of her kept. MEASURED (her 0%): points of a
    lip past her split as it is lifted by more than 0.5 mm, 257 of 1,148 before (5.0 mm at the deepest), none after (0.4);
    their height against the room's p50 1.4 mm, p90 5.0 (0.9 and 2.9: the room's lips cross too); folds near the opening 85
    with her lips (79). PICTURED with her legs apart from in front low, below and behind, and standing from below and behind:
    two lips and one seam down her split, the twist gone. TRIED AND NOT TAKEN, each pictured: each point kept 0.35 of its
    distance across her split (two grooves down her lips with a fin between); the move toward her split taken out and the move
    made as long as before (her lips flattened into a ridge). `tests/ownSkinLips.test.ts`.
    HER SPLIT'S FRAME EVENED ALONG IT (`OWN_LIPS.frame` 8 mm either way; 2026-12-22, the lumps by her split's back tip): its way
    along her split read 8 mm apart, and its facing (out of her) summed over that much of her split. Read a point apart, it
    turned by up to 15 degrees from one point to the next behind her split's middle (her facing leaning across her at 49 and 62
    mm from its front tip, MEASURED; summed with her two sides weighed alike, the same), and what was taken off her lips' moves
    stepped with it: a crease down her right lip by her back tip, lumps under it (a stand-in whose split's points wander 0.6 mm:
    3.5 mm steps read a point apart, 0.34 evened). MEASURED (her 0%, the full lay): folds near the opening 85 -> 54, none of a lip
    past her split, her lips' height against the room's as it was (p50 1.4, p90 5.1 mm). PICTURED close on her back tip from
    below, behind and her three-quarter: the crease and the lumps softened. TRIED AND NOT TAKEN: the lips' moves evened over our
    quads after (12 rounds: folds 46, but 5 points of a lip past her split by up to 0.9 mm).
    NOT RIGHT YET: behind her back tip her lips end a few millimetres sooner than the room's (our opening's chart ends there);
    from below a fold along each lip's outer side by her back tip (the rule's own: with nothing kept apart it is there); a sharp fold between each lip and her thigh down the back half of her split (from below
    it reads as the crease there); her lips' inner faces and their colour (the room paints them) are not ours yet.
    ITS SPLIT'S TWO SIDES POINT FOR POINT AT ONE PLACE, WITH ONE SHARE OF HER THIGHS (a fault found 2026-12-21, fixed): a
    hairline of light down the middle of the crotch of the briefs, the high-cut bottom and the swimsuit (pictured). Each side's
    points were its loop points' ways round, not the same on the two sides (MEASURED 1.7 mm apart along her cleft at the most),
    and posed, the solve had given each side its own share of her thighs. Now, its two ends kept, each side's points in order
    along it are paired and laid at one place (`layOpening`), and points at one place take one share (`weights.ts`). PICTURED
    after: the hairline gone, a speck at its ends.
  - MEASURED 2026-12-20: 3,279 points plain; the navel 153 more, each breast 399 more (1,351 since his spacing, 5,202 since
    her crease, above), the opening 160 in place of 15: 4,296 in all (6,200 with his spacing, 13,860 now), of the 7,000 to
    10,000 he set for her whole body.
- **AT ANOTHER SIZE OF HER BELLY IT IS EVENED** (`fit.ts` `evenedAt`; the sketches' `stage.mts` `ownAtSize`). Carried by
  where each point lies on her, it took her shapes' slide along her skin with it, each of her triangles its own (her slip):
  at her 200% its rows under her bust ran in waves, and a garment's edge along a ring there was drawn ragged (pictured). Its
  move from her 0% is evened over its grid (Taubin, 12 rounds) and laid back on her skin at that size facing its way, the
  neck ring and the stubs' ends held where she carries them. MEASURED, rows 14 to 22, a point off the middle of its two
  neighbours round her: at her 0% 23.6 mm at the most (her own roundness); at her 200% 54.3 carried, 24.1 evened. Posed at
  her 200% as at her 0% (standing 1.31, T-pose 5.65, seated 4.30, squatting 5.57 at the most; 1, 1, 8 and 10 folds).
- **A GARMENT ON IT, BY ITS EDGES ON ITS GRID: THE CLOTHING BUILDER'S FIRST PART** (Joshua, 2026-12-20: "how can we make a
  clothing builder that I can do manually… saying like wear a bra or something it will know the chest area to cover and
  then different styles will be within that area"; of the next step offered, the builder on the trunk: "Yeah").
  `ownSkin/garment.ts`: a garment is its TOP EDGE and its BOTTOM EDGE, each a curve of a ring round her through handles (a
  way round her in degrees, 0 her front's middle, 90 her left side, 180 her back's middle; drawn on her left and mirrored),
  monotone between them (it never overshoots a handle: a strap held at the base of her neck stays there), sharp at a
  `corner` (a V); its ARMHOLES (an opening round each arm hole past it: under, front, back, over); its SLEEVES and LEGS (rings
  down each stub; 0 cut at her armscye, at her legs' line -- which is a brief's line already); its CROTCH (covered where its
  bottom edge comes to her legs' line at her front's and back's middle). Rings run level round her from her navel to her
  bust (MEASURED at her 0%: within a centimetre from ring 5 to 22), along her legs' line under that, over her bust to the
  base of her neck above. Each pixel is told by where it lies on the grid, read inside its own triangle (`gridPlaces`: a
  triangle's chart is the part all three corners share, a stub's or the gusset's before the trunk's; a seam's corners read on
  one side of it): an edge is the curve itself, the same on every belly and in every pose, nothing sliding. EIGHT TO START
  FROM (`OWN_GARMENTS`, GAME TUNING by eye): a crop tee, a tank, a sports bra, a bandeau, briefs, a high-cut bottom, bike
  shorts, a swimsuit. `npx tsx scripts/ownSkin/garments.mts [--only <names>] [--bump 0,200]` pictures each posed (standing
  from three sides, T-pose, seated, squatting), `--close` close on edges (`--ours` without her skin), `--chart` the trunk's
  chart as the builder is to show it (her front's middle in the middle, each garment's cover, its arm holes and handles).
  PICTURED 2026-12-20 at 0 and 200%: every edge one smooth line, a ring's edge under her bust smooth at 200% once evened.
- **THE SKETCHES' STAGE IS HER AS THE ROOM DRAWS HER** (`stage.mts` `herAt`; the same day, of his "edgings"): the room's 0%
  (`sarah-v2-shaped-0.bin`, what our trunk is laid on) and her body file's belly from its 0% to the size asked. Carried onto her
  body file's own 0% (`shaped(her, 0)`: without the room's 0% smoothings, which slide her skin a few millimetres along her), our
  trunk took that slide: its rows zigzagged at her side, 3.1 mm p95 and 11 at the most off where a line's four nearest put a point
  (`templateLines`, `lineWiggle`), and a hem along a ring stepped at her side in her T-pose (pictured). On the room's 0%: rings p95
  0.60 mm, columns 0.46 (the arm holes' and the gusset's corners aside), in every pose.
- **A SKETCH READS HER PICTURE A PIXEL AT A TIME, AS A BAKE WOULD** (`stage.mts` `herColourAt`): the nearest of her skin at her
  0% to the pixel's own place on ours, facing its way. Each of our points' colour spread over its triangles drew her areola a
  polygon with streaks out from her nipple along the patch's rays (the "pixelated/gridded" he saw); read at our points' places
  in her layout and mixed over a triangle, wedges where one spans two of its pieces (her layout is cut in hundreds). IN THE ROOM
  OUR SKIN IS TO HAVE A LAYOUT AND A PICTURE OF ITS OWN, BAKED THIS WAY (as the game skins' are): NOT BEGUN.
- **WHERE OURS MEETS HER SKIN IN A SKETCH, NO GAP** (`stage.mts` `covered`, `herSide`): near an open end (the neck ring, the
  stubs' ends) her skin is left out only where its nearest of ours is inside the end ring and within 6 mm, by how far from the
  ring LINE it lies, and her triangles across a ring are cut along it a pixel at a time, 1.5 mm under ours (`herMesh`'s `keep`).
  Left out by distance, a grey line a triangle wide showed round her neck and each stub. The test piece's alone: once every part
  of her is ours there is no seam to her skin.
- **HER BODY CUT AS FINE AS HER APPROVED SKIN** (Joshua, 2026-12-22: "raise the head and anything lower than the original at the
  same or a touch higher as needed... so the end goal is this model skin will replace the original, and then, we will have two
  copies of this model until we lower and optimize again"; in `main` since v0.9.96; `ownSkin/bodyFine.ts`, laid by
  `trunk.mts` unless OWN_BODY_FINE=0). MEASURED first, points a cm² of her skin at her 0%, ours against her body file's (each of her
  points given the region of our nearest point; `/home/claude/scratch/dens/dens.py`): her trunk 0.38 to 0.42 against 4.1 to 4.4,
  her upper arm 0.54 against 4.5, forearm 0.84 against 5.6, thigh 0.38 against 2.6, shin 0.62 against 2.9, neck 3.4 against 9.9;
  her head 4.6 against 5.5 (back) and 4.8 against 7.0 (cheeks), her ears 21 against 33, her nose 40 against 49, her navel's patch
  4.7 against 14.8; her eyes, lips, breasts and opening at or over hers.
  - CUT ONCE EVERYTHING IS LAID (`refineBody`): each coarse quad of her trunk, limbs, gusset and neck a grid of its own (`BODY_FINE`:
    trunk, arms, gusset and thighs 3 round by 3 along; her legs from ring 25, 4 cm under her knee, 3 by 2; her neck 1 by 3), each
    edge cut as finely as the least of its quads ask (a quad not cut asks 1), a side a third of its opposite taken in threes by a
    band (`template.ts` `refineQuads`' way), any other quad left uncut and the counts worked out again (none is). Every point laid
    before keeps its index: the fine ones come after (her lips, navel, islands and opening read by index as before). Her lips are
    laid after it (a fine point beside her opening takes their move).
  - LAID ON HER (`layBodyFine`): at its coarse quad's bilinear mix, taken to the nearest of her skin facing its quad's way (Phong's
    way, 0.75), evened along her 8 rounds; no deeper into a crease than 1.5 mm past where its quad puts it, nor along her further
    than 1.5 mm (`BODY_FINE_LAY`): taken to her skin, the fine points either side of a crease went to its floor together. A COARSE
    QUAD FOLDED IN ON ITSELF (the front corner of each armpit, r24-25 c41-42 and c11-12: one corner on the line between two others)
    has its inner fine points spread between its sides and not taken to her (`tight`, `untangle`): there two were 0.1 mm apart and
    her T-pose drew the edge out 64 times (MEASURED).
  - ITS NUMBERS: each fine point's charts, gusset, island place, navel numbers and shape under cloth its corners' mixed (`fineMix`,
    round her trunk the short way); its bones and weights its corners' mixed, the four heaviest (`fineWeights`; the coarse points'
    solved as before). The lay writes where each fine point lies in its coarse quad (`fine` in `own-trunk.json`): the stage reads it,
    as cut afresh on the coarse quads unturned a part laid the other way (`fit.ts` turns its quads) numbered its fine points another
    way (MEASURED: her right arm folded all round its first six rings). A garment reads a fine point in every chart all four corners
    are in, mixed (`garment.ts` `gridPlaces`).
  - MEASURED 2026-12-22 (body and head, no hands or feet: 79,622 points, 45,652 of them fine; the original's same parts 71,117 at
    distinct places): points a cm², ours / hers -- trunk back 3.75 / 4.29, front 3.47 / 4.24, upper arm 4.61 / 4.63, forearm 7.17 /
    5.57, thigh 3.33 / 2.32, shin 3.90 / 2.93, neck 10.3 / 9.9. Posed (`--skip 10`), at the most and folds, now / coarse: standing
    1.58, 4 / 1.32, 0; T-pose 8.11, 4 / 3.57, 0; seated 3.67, 25 / 2.97, 9; squatting 5.57, 31 / 3.42, 20 (nine times the triangles).
    PICTURED: the grid close on her hips and her shoulder, before and after.
  - NOT RIGHT YET: in her T-pose a crease or two at the front corner of each armpit (her skin's own fold there, which the coarse grid
    spanned); folds where the gusset meets her legs beside her opening and behind her knees seated and squatting; her trunk a little
    under hers (3 by 3 for her 10.5 times); her face's cheeks, her ears, her nose and her navel's patch under hers (next).
  - `tests/bodyFine.test.ts`; the density measure `/home/claude/scratch/dens/dens.py <lay>/own-trunk.json`; a lay's fine points laid
    again alone (no 9-minute lay) `/home/claude/scratch/fine/relay.mts <in> <out>` (TUNE='{...}' for `BODY_FINE_LAY`).
- **HER HEAD, EARS, NOSE AND NAVEL AS FINE AS HER APPROVED SKIN, A TOUCH OVER** (the same request; on `claude-work`, NOT ON
  `main`). MEASURED first (points a cm², ours / hers): her face 4.8 / 7.0, the back and top of her head 4.6 / 5.5, her ears 21 / 33,
  her nose 40 / 49, her navel's patch 4.7 / 14.8. Her head's quads 3.8 mm round by 5.4 along it over her face (from one ring to the
  next), 4.1 by 4.7 behind.
  - CUT IN TWOS (`bodyFine.ts` `BODY_FINE.head`, `.ear`, `.nose`: each [1, 2], from one ring to the next): her head's columns (not
    its cap), her ears' cups and her nose's grid. A cut of three would be nine or three times as many; in twos a side of a quad may
    be two where its opposite is one only if another side is two as well (a quad's sides add up to an even number of edges): beside
    her eyes', nose's, lips' and ears' blocks (not cut) a quad of her head's columns has its side there one and its far side two, and
    is PAIRED with the next such quad (`refineBody`'s `parity`: across quads cut in twos, each side on the way taken from one to two
    or two to one), each then two sides in two meeting at a corner -- THREE QUADS (from the end of one to its middle, the quad's
    middle and the far corner; round the corner between the two middles; from the quad's middle by the other's middle to the far
    corner). Every block's rings are an even number, so every quad beside one pairs. Her eyes, lips, nostrils, mouth and teeth as
    they were.
  - HER NAVEL'S RINGS (`patches.ts` `PATCHES.navel`, now a `plan`): a millimetre apart to 6 mm out (16 points, as its loop), 32
    points from 7.5 mm out, 1.5 to 2 mm apart to 20 mm, and four rings to 0.82 of the loop's distance; laid true to 12 mm out. 537
    points (153).
  - MEASURED 2026-12-22 (the lay of that evening, ours / hers, points a cm²): her face 9.7 / 7.0, the back and top of her head 8.1 /
    5.5, her ears 39 / 32, her nose 63 / 49, her navel 13.3 / 13.5; body and head (no hands or feet) 86,778 points, the original's
    same parts 71,117; our head and neck 19,585 without the inside of her mouth (22,404 with it) to her 15,496. Posed, at the most and
    folds, as before her head was cut: standing 1.58, 4; T-pose 8.11, 3; seated 3.67, 25; squatting 5.57, 31; her head turned 2.87,
    7 (all seven at the back of her neck's band, which the body cut cut in threes; hers 196); her jaw half open 3.21, 8 and all the
    way 5.58, 9 (her mouth's corners and its pocket's far corners, and the armpits' four). PICTURED, her head from her
    three-quarter and side, with wires and without, and her ear and navel close, before and after: no shade where the corners of
    three are, beside her ears or her nose.
  - NOT DONE: the gusset's ends round her opening (her mound and her perineum) are 2.0 points a cm² to her body file's 18.7 -- the
    room's sculpted detail there; to be raised with her opening's own rings when the room's opening is carried onto ours. Her trunk is
    still a little under hers (back 3.8 / 4.3, front 3.5 / 4.2). Her cap (her crown) is not cut. (The trunk and round her opening
    raised since: next.)
  - `tests/bodyFine.test.ts` ("her head, ears and nose cut in twos": no quad left uncut, each fine quad inside its coarse quad the
    same way round and convex), `tests/ownSkinPatches.test.ts` (the navel's 537).
- **HER TRUNK AND THE SKIN ROUND HER OPENING AS FINE AS HER APPROVED SKIN** (Joshua, 2026-12-23: "The skin around the opening and
  the last 15% of the trunk first"; in `main` since v0.9.96; `bodyFine.ts`, its header has the why). MEASURED first: her
  trunk's fine edges 4.6 mm round her and 5.3 along her; from below (her edges coloured by length, ours beside them), her mound in
  front of her split 9 to 12 mm and more where hers is 3 to 5 (the gusset's front row, 2.5 cm front to back cut in three, and her
  opening's rings of 20 and 40 points at its front end), behind her opening 7 to 12 mm where hers is 3 to 6 with a 1 to 2 mm line
  down her middle (the gusset's back rows, 2.5 to 3.5 cm each cut in three); along her opening's sides ours as fine as hers.
  - HER TRUNK 3 ROUND BY 4 ALONG (`BODY_FINE.trunk`). Beside a breast's or her navel's patch (not cut) a quad's four along her can
    not band to one (a band is a third), and beside an armhole its arm takes 3: such a quad LOWERS THAT PAIR OF ITS WHOLE STRIP
    (`lowerStrip`: a quad's two opposite sides lie on one strip of quads, her trunk's ring-row round her), to a third of the other
    side (a band) or the same. So the rows that meet a breast, her navel or an armhole are 3 x 3 all round her, the rest 3 x 4.
    TRIED FIRST AND TAKEN OUT: a quad with a side of each pair one more than its opposite, its corner cell cut in three, and such
    quads paired across the trunk as her head's are -- where her right breast's patch meets her right armhole a quad was asked to
    band on one pair and step on the other, a pairing put a side at five, 291 quads left uncut.
  - HER GUSSET 3 ACROSS BY 9 FRONT TO BACK (`BODY_FINE.crotch`; it meets her legs, 3, by a band), BUT ITS BACK ROW 3 x 3
    (`crotchBack`: where it meets her trunk at the foot of her cleft its quads by her legs' seams are folded at a corner, and cut in
    nine their points crowded into it -- two 0.1 mm apart, which squatting drew out 33 times and seated 25).
  - HER OPENING'S THREE OUTER RINGS 3 x 3 (`BODY_FINE.opening`, `openingRings`: its quads from its loop in to ring 3, cut the same
    both ways so its doubling bands' quads cut as any; they band to its inner rings), THEIR FINE POINTS WHERE THEIR QUADS PUT THEM
    (`BODY_FINE_LAY.span`): its rings are laid on a surface of their own (`layOpening`: her bridged skin at its loop, eased to her
    own shape inward), and taken to her bridged skin its fine points crossed where they crowd at her split's back tip (48 of its
    quads folded there, 6 before). TRIED AND TAKEN OUT, each laid and pictured: its loop's ways round eased to even over its three
    outer rings (`OPENING.evenTo` 0.66: its folds 58 to 85); its back row moved to the gusset's row 6 (`OPENING.rows` [1, 6], its
    split's back tip given 1.4 rows as its front has 1.2: the crumple moved, its folds 58 to 68).
  - MEASURED 2026-12-23 (the lay of that morning, ours / hers, points a cm²): her trunk's front 4.25 / 4.17, its back 4.47 / 4.31;
    round her opening (her points nearest the gusset's) 6.3 / 19.2 -- what is left is the line down her middle and the foot of her
    cleft. From below: her mound 3 to 4 mm like hers; her opening's two ends 2 to 3 mm; behind it 2 to 5 mm; the gusset's back row
    10 to 12 mm and her trunk's lowest rows behind 8 to 9 (hers 4 to 6). Body and head (no hands or feet) 91,460 points (86,778);
    her trunk 20,281 (16,921), the gusset 576 (234), her opening 2,210 (1,230); the longest edge 2.26 cm (6.03). Posed, at the most
    and folds (`--skip 10`, now in `--worst`'s list too), before / now: standing 1.58, 4 / 1.58, 6; T-pose 8.11, 3 / 8.11, 3;
    seated 3.67, 25 / 4.93, 18; squatting 5.57, 31 / 7.86, 34; legs apart 1.88, 0 / 2.50, 4 -- the worst now the gusset's quads
    behind her opening by her right leg's seam (slivers, a side 1.7 mm: 0.4 mm across once cut); hers 10.96 / 15.19 / 10.26 / 13.94
    / 12.18. PICTURED from below with her legs apart, close on her split's back tip, squatting from behind and in front.
  - FOUND (shown to him), THEN FIXED: a small crumple at her split's back tip, where her opening meets the gusset. Her opening's
    rings all squeeze into the 3 to 4 mm between her split's back tip and the gusset's back row at the top of the arch between her
    cheeks, and its first ring stands 3 mm above the loop there: a coarse quad twisted 82 degrees, which cut in nine shows.
    FIXED 2026-12-23 (Joshua: "Yes, fix the issue with the opening and crumping up"; in `main` since v0.9.96): "HER SPLIT'S
    BACK TIP, UNCRUMPLED", next.
  - HER SPLIT'S BACK TIP, UNCRUMPLED (`patches.ts` `splitChart`, `untangleChart`, `OPENING.rows`, `OPENING.back`; `trunk.mts`'s lips).
    FOUR THINGS, each MEASURED on her at 0% and pictured with her legs apart from below, her three-quarter and behind:
    - HER CHART ABOUT HER SPLIT (`splitChart`, taken out of `layOpening`): each of her points at its own distance along her skin
      from her cleft's LINE (seeded by her points within 5 mm of it at their exact distance), its place along her cleft its
      nearest point of the line among the 3 segments either side of the one its distance came from, its side by her middle;
      each end's frame from her facing with its x taken out. Before, its place along her cleft was the nearest cleft sample's (2 mm
      apart) and her back cap's frame leaned 0.38 across her: 1,381 of her triangles within 3 cm of her cleft were flat in the
      chart and 29 + 16 turned over (her right cheek's points laid on the chart's middle line behind her back tip); now 1 of 3,154.
    - ITS RINGS UNTANGLED IN THE CHART (`untangleChart`): a folded quad's free points half way to their neighbours' middle, 60
      rounds at the most. 9 left: 4 at her split's tips, 5 in the band from its loop to its outer ring (2 at the loop's front
      corners, 3 down her cheeks behind her split).
    - EVERY POINT OF THE OPENING SEEDS HER LIPS (`trunk.mts` `lipsAt`, its body cut's points' chart places mixed from their
      corners'): seeded by its coarse points alone, the cut points of its outer rings took their lips by the way along our quads
      from the coarse ones, and stood in pleats behind her back tip.
    - ITS LOOP TO THE GUSSET'S ROW 6 (`OPENING.rows`: to row 5 the loop was 12 mm behind her back tip at her middle, 38 mm now), and
      behind her back tip its rings at their distances as at her split's sides, stretched to the loop by the square of their share
      (`OPENING.back`, `backPow`): each ring its share of the way to the loop there, her lips' ends lay on its outer rings 4 to 6 mm
      apart in a crisp crescent; at its side distances alone, its outer band 17 mm long and a sharp V where it met the loop; by the
      square or the cube, a soft rounded edge (the two alike). 1,353 of its points before the body cut (1,230); 91,516 in all.
    - TRIED AND NOT TAKEN, each pictured: her lips' keep-apart faded past the tips (folds 66 and 96 for 48); her lips' facing evened
      over 12 to 24 mm; the opening's outer fine points laid on her skin (`BODY_FINE_LAY.span` empty: folds in slits along its
      sides by her leg seams); its rings evened in from 0.5 of the way out (blocky ledges); its outer rings relaxed in the chart;
      her own shape eased out by distance behind the back tip (no change seen).
    - MEASURED (`posed.mts --measure --skip 10`), at the most and folds: standing 1.58, 6; legs apart 1.83, 4; seated 5.53, 18;
      squatting 7.22, 33. Folds near her back tip (neighbours' facings over 100 degrees apart, `folds.py`) 21 before, 45 now: 36 of
      them without her lips, in the opening's two outer bands 5 to 8 mm either side of her middle, behind her back tip (the soft
      edge); none seen as a crumple.
    - NOT RIGHT YET: a soft rounded edge across her perineum where her lips' ends fall off, 1.5 to 2 cm behind her back tip.
  - `tests/bodyFine.test.ts` ("her trunk, her gusset and her opening with her patches set in": none uncut, the trunk a fifth finer,
    the gusset's back row 3 x 3, the opening's inner rings not cut, each fine quad convex in its coarse quad).
- **HER INNER THIGHS BESIDE HER OPENING, AND THEIR WEIGHTS, SMOOTH** (Joshua, 2026-12-23, his yellow circles round her inner thighs and
  under them on "Opening whole before after", legs apart: "check that the upper thigh and around underneath is smooth, looks like
  the lines are not even"; in `main` since v0.9.96). TWO CAUSES, EACH MEASURED, drawn in one skin colour (the part colours
  hide it) and as a map of each point's height over its neighbours' middle, posed against at rest:
  - THE STRIP BETWEEN HER LIPS AND HER THIGHS FOLDED: two and three thin sharp lines down each side, legs apart, her lips left off as
    well. Her opening's outer rings, the gusset round them and her legs' first rows meet in the corner of her bridged crotch, each
    laid its own way, and her leg's first row stood 3 mm up over her opening's last band in a Z (a section square to her split).
    Taubin's evening over that strip after the body cut, before her lips (`bodyFine.ts` `evenOpeningStrip`, `OPENING_STRIP`; the
    lay's "the strip from her opening to her thighs evened"), not round her split's back tip (evened there, its rounded edge stood
    sharp with a chevron of folds over it from behind: pictured). Quads in the strip whose neighbour faces more than 100 / 30
    degrees away, the lay of 2026-12-23 against the lay with it (her lips laid again on each): legs apart 31 / 214 -> 9 / 126,
    standing 75 / 267 -> 40 / 227, seated 74 / 368 -> 75 / 412, squatting 4 / 203 -> 4 / 185; its points moved up to 5 mm.
    TRIED AND TAKEN OUT: untangled along her bridged skin at each point's height over it (more folds at the corner: 73 -> 95
    quads facing against her); only the folded quads and two rings round them.
  - DOTS AND RINGS ACROSS HER THIGHS POSED: a fine point's weights were mixed at the cut's (u, v) in its coarse quad, and it lies up
    to 1.5 mm from there (`layBodyFine` evens it along her) -- posed, moved as if it lay elsewhere, a dimple or bump at every
    coarse corner; and her thighs' share solved over the coarse quads creased at every coarse edge and at the eighth ring where it
    stops (a line round each thigh 12 cm down, legs apart). Now `fineWeights` mixes at where each fine point lies (`placeInQuad`)
    and `evenHipWeights` evens her pelvis's, spine's and thighs' shares over her skin as it lies (one over the length a
    neighbour, `HIP_WEIGHTS`), both NOT for her opening's points and the gusset's (folded and twisted at the corner of her
    crotch: found again there, legs apart its folds 4 -> 62; evened, 4 -> 10), and a point's place not found again in a quad bent
    or folded on itself (`FINE_PLACE`: at the back of each armpit two points 2 mm apart took 0.55 and 0.66 of the arm's bone and
    her T-pose drew them out ten times). The sketches' stage (`stage.mts`) weighs so. Posed, at the most and folds (`--skip 10`),
    the lay before / the lay with both: standing 1.58, 6 / 1.58, 7; T-pose 8.11, 3 / 8.11, 2; legs apart 1.83, 4 / 2.09, 6 (a
    0.7 mm edge of the gusset behind her back tip); seated 5.53, 18 / 5.60, 14; squatting 7.22, 33 / 7.31, 24.
  - PICTURED 2026-12-23 (the sketches, legs apart, her lips on, part colours and one skin colour): from in front low, below and
    her three-quarter, before and after; close on her split's back tip from below, her three-quarter, behind and in front;
    the map of the posed change legs apart and seated. NOT RIGHT YET: one soft groove down each side remains (her inner thigh
    meeting her lips' outer flank); seated a few more mild folds in the strip than before (more than 30 degrees, 368 -> 400).
  - `tests/openingStrip.test.ts`; then the lay, `scratch`-style folds in the strip in five poses, and the three views legs apart in
    one skin colour.
- **THE CREASE BETWEEN HER LIPS' OUTER SIDES AND HER THIGHS, FILLED FROM ITS BOTTOM** (Joshua, 2026-12-23, of the soft groove left
  down each side: "Fix the one issue"; in `main` since v0.9.96; `lips.ts` `fillLipCrease`, `LIP_CREASE`, laid by `trunk.mts`
  straight after her lips, its moves added to theirs). MEASURED first (sections square to her split, lay of 2026-12-23): her lips
  stand up to 14 mm out of a crotch floor 11 to 13 mm wide each side of her middle, and their outer flank rose straight into the
  corner where the floor turns down into her thigh -- a V 5 to 7 mm deep, some 50 degrees open at its bottom, drawn as a sharp dark
  line down each side. Each pass a point in a hollow goes half way out to its neighbours' middle, out along THE WAY HER LIPS ARE
  LIFTED THERE (their moves within 1 cm summed), 40 passes, then Taubin 5 rounds over what moved; ridges never move; points at one
  place move as one; the zone her opening's rings out from ring 7, the gusset and her legs' first 4 rings, eased over 3 rings, none
  near her split's tips. TRIED AND TAKEN OUT, each in sections: `fillValleys` along each point's own facing (the V's two sides,
  0.3 mm apart and facing each other, ran into each other); along her facing evened over 6 mm (the lip's flank carried sideways
  into a cliff 1.4 mm high); a rolling ball (both sides projected onto it in a tangle); evening along the evened facing (it rounded
  the corner where the opening meets her thigh inward and folded the leg's first quad there).
  - MEASURED 2026-12-23 (lay17 against lay16, her 0%): 902 points filled, 2.9 mm at the most; legs apart, the crease's bottom
    against her lip's crest 5.4 mm deep at 2 cm behind her split's front tip and 3.6 at 3.5 cm, now 3.7 and 1.6, its bottom
    rounded. Folds in the strip (>100 / >60 / >30 degrees): rest 61/133/234 -> 51/104/201, standing 40/107/227 -> 33/80/190,
    legs apart 9/44/126 -> 8/18/89, seated 75/176/412 -> 77/172/374, squatting 4/22/185 -> 3/15/127. Posed at the most and folds
    as before (standing 1.58, 7; T-pose 8.11, 2; legs apart 2.09, 6; seated 5.60, 15; squatting 7.31, 24). PICTURED in one skin
    colour, legs apart and standing, before and after: the line along each lip's outer side softened into a rounded valley.
  - `tests/lipCrease.test.ts`.
- **THE STRIP'S FOLDS UNTANGLED: NO DASHED LINE ALONG HER THIGH'S CREASE, NO SPECKS BY HER SPLIT'S BACK** (Joshua, 2026-12-23, his
  marks on the standing views: "can you fix the seems and looks like a line that's missing skin or not joined?"; in `main` since v0.9.96; `bodyFine.ts` `untangleStrip`, `STRIP_UNTANGLE`, run by `trunk.mts` on her base shape after the strip's evening and
  again with her lips on, its moves added to theirs). WHAT IT WAS, MEASURED (lay17, our points read at rest and posed, part colours
  and wires close on the marked places): not a crack -- no two copies of a point there come apart posed (79 places have copies, all
  at her mouth) -- but the strip's own folds: where her opening's outermost rings, the gusset's narrow sides and her legs' first rings
  meet, quads turned over against their neighbours (more than 100 degrees between their facings) in a line down the front half of
  each side (her right from 3 cm in front of her split's middle to 2 cm behind it, her left a little shorter) and round her split's
  back tip, the gusset's slivers showing between: 70 such pairs at rest with her lips off, 92 with them on, 63 standing. Each round
  the folded quads' points and a ring round them go half way to their neighbours' middle, half a millimetre at the most, until none
  is folded (60 rounds at the most). Taubin's evening leaves a fold a fold.
  - MEASURED 2026-12-23 (lay17's shape, the two passes as written): folded pairs in the strip, rest 92 -> 2, standing 63 -> 0, legs
    apart 18 -> 0, seated 141 -> 119, squatting 24 -> 21; its points moved up to 7.4 mm (the gusset's back row 12 cm behind her
    split, folded), p90 2.3. PICTURED standing (his three views) and legs apart, and close from below on her split's back tip: the
    dashed line and the specks gone; the ridge across her perineum a little softer.
  - `tests/untangleStrip.test.ts`.
- **OUR OWN SKIN AS A GAME FILE, ITS OWN PICTURE'S LAYOUT AND HER LOOK BAKED ON, WORN IN THE ROOM** (Joshua, 2026-12-23: "start on
  steps 1 & 2" -- of the plan put to him: our skin's own texture layout with her colour, roughness, normal and height baked onto it,
  as the 20K and 8K are, then worn in the room through the link as a GAME BODY choice; the swap for her HD skin and the room's
  features on it, after; in `main` since v0.9.96). `scripts/gameSkin/make.mts --own <lay dir>` (`ownSkinFile`): our skin as
  `trunk.mts` laid it (her lips and navel as laid; her teeth and tongue left out, they want a material of their own), each of its
  points linked to her skin where it lies on her (the nearest of her drawn skin facing its way, within 4 cm: `drawn.expand`, a carry
  where it stands off her), and written by stage 2 as a game skin is: `public/models/game/sarah-own.glb`, `-link.bin`, `-height.png`,
  `-her-uv.bin`. Its picture's layout by xatlas A GROUP OF ITS PARTS AT A TIME (xatlasjs takes 16-bit indices: its head, its trunk,
  each leg with its foot and toes, each arm with its hand -- `stageTwo`'s `groups`), packed into one picture of 2048. The room wears
  it as the game skins (`wearGameSkin('own')`, base `models/game/sarah-own`; SETTINGS › GAME BODY › OWN, hers alone: `offers`).
  - **ON THE SITE SINCE v0.9.96** (Joshua, 2026-12-23: "add to the Body tab like where pregnancy on/off is as a skin swap"; of it on
    `main` and what went with it, "B": all of `claude-work`), first as SKIN · MESHY / SKIN · NEW beside PREGNANT. A PREVIEW, NOT YET
    THE BODY: the plan (his: "one dynamic model that looks good from like 1-100% and we figure out how to make the detail dynamic like
    GDM, Anthill Airways, TOTL") is our skin made the body file the room loads (her HD file left in the archive, not loaded), then
    live DETAIL over its points ("Running smoother"), the visible fixes, and his phone's check. The bake room stays for large batches.
  - **SINCE v0.9.97 IN SETTINGS › NEW SKIN, DOWNLOADED ON PURPOSE WITH A BAR** (Joshua, the same evening, on his phone: "It's not
    downloading the new skin and keeps restarting… can you move to settings with the option to save/download locally or show a
    loading bar? I think it's my internet connection speed"; then "Good to push once done"). The Body tab's button is gone; GAME
    BODY's OWN chip is not shown beside the card (`settingsPanel.ts` `newSkin`, `NewSkinState`). DOWNLOAD TO THIS DEVICE fetches
    the four files the room reads (`NEW_SKIN_FILES`) one at a time past the worker, counting the bytes into a bar, and puts each in
    the room's cache store at the address the room asks for it by (`pwa/keepFiles.ts`: a file cut short is not kept, a press again
    carries on from the next file; with no worker in charge, 'cannot': WEAR is offered and downloads as it is worn); then WEAR NEW
    SKIN / BACK TO MESHY SKIN. The files are kept with every public file's revision (`list.files`), so `tidy` keeps them.
    - THE RESTARTS WERE ITS MEMORY, NOT HIS CONNECTION (WORKED OUT from the files; the build machine had the memory): the room read
      its file's 67 shapes (139 MB as kept, 16-bit), copied them for EXPORT DRESSED (`GameFileShape`: 278 MB as numbers, held while
      worn), and kept each of HER morphs carried to its 165,542 places (some 4 MB a morph with its turn of her facing, some 200 MB).
      Now (a) the room reads `sarah-own-room.glb`, the file without its shapes (`scripts/gameSkin/roomCopy.mts`, written by
      `make.mts --own` beside it: its points, order, triangles and pictures read back the same; 5.4 MB for 11.2), and (b) her
      morphs are summed on her own points as weighed and carried once (`sumHerMorphs`, `herSum`: the carry is a weighed sum of three
      of her points a place, so the same) -- for every game skin. EXPORT DRESSED of OWN was not offered before either (it reads
      `sarah-game-own.glb`, which there is not).
    - MEASURED in the built room 2026-12-23 (a phone's page, 430 x 932, touch, its worker in charge; the build machine): NEW SKIN
      DOWNLOAD at 4 MB a second, the bar and its line from 0 to 15.4 MB, the four files in the cache store at their revisions;
      WEAR with the connection off, all four answered by the worker, worn in 144 s there (a phone NOT MEASURED); her tee and
      leggings drawn onto it (pictured); BACK TO MESHY. The page's array buffers (CDP `Runtime.getHeapUsage`, after a
      collection), on one probe's page: her own skin 390 MB, ours from its full file 1,077 MB, ours from the room copy 562 MB
      (both with her morphs summed; on the plain page 387 and 544).
  - **v0.9.98: WHAT SHE WEARS DRAWN ONTO IT WITHOUT A STORM OF WORK** (Joshua, 2026-12-23, on v0.9.97: "It said it downloaded, but
    when I tried to 'Put it on' it restarted the app and crashed the second time"). MEASURED on the build machine, the room's
    resident memory and the graphics' own allocations every quarter second while it is put on (WebGL wrapped: `/tmp`'s script,
    not kept): the file read and linked in 12 to 17 s, and then, in ONE frame, what she wears drawn onto it (`stepGameDress`):
    her triangles in one piece, and 19 passes across its picture's seams and 19 patch passes (our own skin's 573 pieces), two
    bakes each -- 78 `bakeUV`s, each with its own capture program (78 of her skin's program compiled) and its own geometry, to
    which three gives its own morph texture (her 20 shapes, 72.5 MB of numbers made in JS and sent to the graphics each time),
    and 46 MB of pictures made in JS each. 96 to 118 s on the build machine.
    - NOW one `UvBaker` a drawing (`storyBake.ts`): one render target, one program a channel, and HER OWN GEOMETRY drawn with each
      bake's triangles in an index of its own (one a renderer, kept: `bakeIndex`), swapped in for the draw and put back, so her
      morph texture is three's own; the pictures and `mergeSeams`' work made once a drawing; ONE attribute for all the passes'
      places, each pass kept for the points it draws (`seams.ts` `compactPass`, `layPass`: 0.9 MB a pass and as much on the
      graphics, 38 of them, before). The same pictures to the byte but her irises (they move with her clock held: compared,
      the live build and this, a probe page as a phone, her clock held -- 0 pixels of the cover picture differ, 170 to 318 of the
      colour, all inside her two irises). `bakeUV` itself is as it was (the story bake, EXPORT DRESSED).
    - MEASURED after (the same page, 430 x 932, touch): the drawing 5.5 to 6.1 s (96 to 118); programs made 36 (112); the graphics'
      own allocations at the most 174 MB (258); the page's array buffers once worn 498 MB (562); the renderer and GPU processes
      together at the most while it is put on 2,314 to 2,354 MB (2,429), settled 2,115 (2,185), her own skin 1,782 to 1,808.
      His flow on the built site (its worker in charge): DOWNLOAD, then WEAR with the connection off -- worn in 21 s (144), her
      tee and leggings drawn on it (pictured), BACK TO MESHY, no error. An iPhone NOT MEASURED: the skin still adds some 330 MB
      over hers settled (its four pictures at 2048, what she wears drawn at 2048, its link); the next step if a phone can not
      hold it is its pictures at 1024 on a phone (asked of him, not done).
    - FOUND, NOT LOOKED INTO (pre-existing, on her own skin too): three makes some 6 WebGL buffers a second and never lets them
      go (77 in 10 s, none deleted; small: the graphics' allocations do not grow), from geometries' attributes replaced or
      geometries not disposed, uploaded in render.
    - `tests/dressBakeLean.test.ts`.
  - **v0.9.99: IN HER POSES IT NO LONGER CRUMPLES** (Joshua, 2026-12-23, on his phone after v0.9.98 stayed on: "a few areas need
    some help like under the arms, under the breasts, and biggest problem is the legs"; his pictures in T-POSE, LEGS APART, SQUAT
    and RECLINE: bark-like shards down her thighs and knees, a ragged band under each cup, fins under each arm). The same on the
    20K, and on her full skin smaller; her own HD skin clean in each. THREE CAUSES, MEASURED in the room (the probes
    `gameSkinFollow()`: its points skinned on the CPU against her skin under them, `gameSkinSurface()`: how rough its places are
    posed and which of her points they lean on):
    1. ON THE LIGHT SKIN (a phone's) 35,085 of her 115,710 points are in NO triangle she is drawn by, and the room's pose
       corrections (her groin's and knees' smoothings, her hips' turn, her folds' repair) are worked out over those triangles
       and never move them; 43% of our own skin's places leaned on one. Squatting 12,072 of its places stood 2 mm and more off
       their neighbours' mean (68 mm at the most), 72% of them on such a point; standing 1,826 (14 mm). Each place is now laid
       again, as it is put on, on the nearest of her DRAWN triangles facing its way on her rest skin (`gameSkin/relink.ts`
       `relinkToDrawn`; her opening's area counts as drawn: its own meshes draw it): 68,124 places, moved 0.05 mm at the middle,
       0.3 at the 99th percentile, 0.8 at the most, in 1.3 s on the build machine (a phone NOT MEASURED). The way a place faces is
       hers at its corners (`fabricRestNormal`): a link's corners are in no order of their own, and by its corners' triangle half
       the places of a forearm or an ankle were laid on the far side of it (a first try, pictured: specks down her forearms).
       After, on the light skin: squatting 5,790 (the full skin's 4,755), legs apart 4,901 (8,377), reclining 5,770, standing 1,892.
       On her full skin nothing leans on such a point.
    2. ITS FACING IN HER POSES. Her pose's corrections slide her points along her skin and lay her facing for the surface they
       make; its own facing, worked out over its triangles at rest from points so slid, drew a crumpled patch down each thigh
       squatting on her full skin too. While any of her pose's corrections is laid (`POSE_SHAPE_FIELDS`) its facing is hers
       turned by its own over ALL of it (`stepGameSkin`'s `poseLaid`; standing and walking as before: only over her belly's
       shapes, `GAME_TURN`). Pictured: squatting clean on the full skin and the light; standing the same as before.
    3. ITS ARMPITS: v0.9.100, below (here its carry there was let go, `GAME_ARMPIT_CARRY`: it changed nothing seen).
    PICTURED (light skin, 1x, the bikini, her 73%): squatting, legs apart and T-POSE before and after; squatting and reclining
    after. Its places relinked once as it is put on: a change of her drawn triangles after (a probe's `ownFingers`) is not
    followed. `tests/gameSkinRelink.test.ts`.
  - **v0.9.100: ITS ARMPITS IN HER T-POSE, THE FINS GONE** (Joshua, 2026-12-24: "Fix the armpits then push").
    `gameSkin/evenWeights.ts`, the room's `evenGameArmpits` and `posedGameArmpits`. WHAT THEY WERE, MEASURED (its places round
    each armpit read out of the room, `gameSkinZone(radius, side)`, and posed again off the room as the room poses them, to 0.01
    mm): in each armpit our own skin spans her hollow, and of two places a centimetre apart one is linked to her arm's skin and
    the next to her side's (her two sheets touch there at rest) -- the one all her arm's bones, the next all her shoulder's.
    Raised, her arm drew the triangles between them out into fins hanging from the armpit (its places 50 to 68 mm off their
    neighbours' mean). Her side lock stretches her own skin there into long thin triangles as well; her drawn skin hides its fold.
    1. ITS WEIGHTS EVENED OVER ITS OWN SKIN where they jump against a neighbour's (`armpitShares`: within 8 cm of an armpit's
       top, none past 14; a jump of 0.4 (none) to 1 (all) in weights summing to one; `evenWeights`: 40 Jacobi passes half way to
       its neighbours' mean, four bones each). TWO RINGS ROUND THE JUMPS AS WELL WERE TRIED AND NOT TAKEN: as smooth, and twice
       the places moved off her skin across her bikini top's strap -- under her left arm the strap broken for 2 cm, pictured.
    2. ITS ARMPITS' CARRIES KEPT (v0.9.99 let them go): let go, its twenty places bridging each hollow lay in it, 24 to 26 mm off
       their neighbours' mean standing; kept, 8.6 (MEASURED).
    3. THEN ITS PLACES THERE EVENED AS POSED (`posedGameArmpits`, `GAME_POSED_EVEN`): within 8 cm of each armpit's top, posed on
       the CPU as the graphics card poses them, its folds ironed (actor/skinRelax.ts `ironFolds`: two of its triangles turned
       against each other where its rest shape has no such fold) and Taubin's passes over it, what that moves each taken back
       to her rest through its own blended bones and added to its places. ONLY AS FAR AS AN ARM IS RAISED from hanging (none to
       35 degrees, all from 60: standing hers hang 18 degrees out, MEASURED, and nothing is moved); worked out again when her
       arms stand otherwise against her chest in a held pose (each arm's way from shoulder to elbow in her chest's frame, a
       degree or so), not walking, not on a clip's moment, not on the way to a seat. 6 to 130 ms on the build machine.
    MEASURED in the room 2026-12-24 (light skin, 1x, the bikini, her 73%; `gameSkinSurface`, its places more than 2 mm off the
    mean of their neighbours and the most): T-POSE 2,377 and 67.5 mm before, 1,962 and 8.6 after (standing's own 8.6);
    squatting 6,073 and 58.3 before, 5,627 and 19.0 after (its roughest now not at her armpits); standing 1,891 and 26.1 before (the carries let go),
    1,844 and 12.5 after; its ARMS slider at 45 degrees 8.7. PICTURED (T-POSE from below, both sides and behind; standing from
    behind and the side): the hanging fins gone. The probes' `gameSkinEven(on, tune, drop)`, `gameSkinPosed(on, tune)`,
    `gameSkinZone(radius, side)`. `tests/gameSkinEvenWeights.test.ts`.
  - **v0.9.101: ITS ARMPITS' STREAKS, TAB AND THE STRAP UNDER HER ARM** (Joshua, 2026-12-24, of v0.9.100's three left: "Keeping
    fixing first…"). THREE FAULTS OF v0.9.100's, each MEASURED in the room before it was mended (light skin, 1x, the bikini, her
    73%, T-POSE, close under her arm):
    1. ITS FACING WAS THE FACING IT HAD BEFORE IT WAS EVENED (`posedGameArmpits`): its places moved, its facing was worked out
       as it was followed, before, and its old fins were drawn by their light alone -- the bright tab at the top of each
       armpit and the glints down from it were there with its pictures off (pictured). Now each place's facing there is its
       triangles' as evened (by their areas), evened over its neighbours (`GAME_POSED_FACING_EVEN`, 24 rounds: at none it
       stood in soft ridges, pictured at 0, 8 and 24), taken back to its rest through its own bones and laid over the facing
       it had by its share (all of it from `GAME_POSED_FACING` 0.25).
    2. ITS NORMAL MAP THERE (evenWeights.ts `patchGameBlur`): with its colour alone it was smooth, with its relief alone the
       streaks (pictured) -- her armpit's hollow baked in it at rest, read in tangents its evening has turned. Where a drawn
       point takes a share of the evening (`GAME_BLUR_ATTRIBUTE`, laid by `layGameBlur`; none standing) its facing is that
       share of the way to its facing without its normal map, and its colour and what she wears drawn on it that share of the
       way to level `GAME_BLUR.lod` (3) of their pictures. MEASURED with its relief alone: the colour's level changes little.
    3. HER BIKINI TOP'S STRING UNDER IT (`rideGameArmpits`): the string round her side runs through her armpit's fold on her
       skin; evened, ours spans the fold, and the string lay under it by up to 2.6 mm -- broken for about 2 cm under her right
       arm (MEASURED: under ours by more than half a millimetre at 110 of its points under her right arm and 39 under her
       left; never under her own skin). Now each point of a garment following her shapes (`FOLLOWS_HER_SHAPES`), worn, less
       than `GAME_RIDE.clear` (0.4 mm) over a triangle of ours the evening moved is lifted along its facing to that, each lift
       the largest within 2 mm of it, evened over 5 mm (along the string), taken back to the garment's rest through its own
       bones and added to its points as laid (`gameRide`; laid again by `applyLook` when its shape fields write them afresh;
       taken off with the evening and the game skin). TRIED FIRST: the string carried by the evening's own moves round it --
       a step in it at each end of what moved (pictured). MEASURED after: none of its points under ours by more than half a
       millimetre (0.35 mm at the deepest), 1,176 lifted, 2.7 mm at the most; 0.25 to 0.36 s on the build machine with the
       evening, once a held pose (a phone NOT MEASURED).
    PICTURED: T-POSE close under each arm beside her own skin and v0.9.100, from below, her back and both sides; at ARMS 45;
    HAND BEHIND HEAD; CHILD'S POSE (as without the evening). The probes' `gameSkinPosedFacing(on, rounds)`,
    `gameSkinBlur(on, lod)`, `gameSkinRide(on)`, `shapedPoints(filter)` (a part's points as drawn in its own frame: its
    metres times 100, where the game skin's `gameSkinZone` gives its own times 1.1114, each and 1.6 cm up, are her
    `bodyPoints('posed')`'s -- MEASURED). NOT RIGHT YET, AND NAMED: a faint lighter patch in her armpit's band (its colour);
    the shading of her back a little deeper than her own skin's from behind; in CHILD'S POSE the posed evening moves a place
    of its rest up to 52 cm (why NOT LOOKED INTO), drawn as without it. FOUND, NOT TOUCHED: on the new skin the
    bikini bottom's black edging ragged from her side and below (on her own skin smooth); in CHILD'S POSE a red patch of her
    bikini top through her side on both skins, larger on ours.
  - MEASURED 2026-12-23 (the full lay, `OWN_HEAD=1 OWN_HANDS=1 OWN_FOOT_FINE=1 OWN_TOES=1`, full18): 165,542 places of its 167,894
    points (teeth and tongue out), 330,994 triangles, 222,999 points drawn (its picture's 9,006 pieces' edges doubled), 66 shapes;
    linked within 39 mm of her (2,335 places further than 5 mm: her lips, the gusset over her crotch, her mouth's pocket); her skin
    under each baked pixel p50 0.03 mm, p95 0.17; the file 14.6 MB, its link 8.8 MB, made in 9 min on the build machine. Worn in the
    room (software renderer, Sarah's probe at her 73%): 274 s to wear, no error on the page; PICTURED from her front, side and back
    in her bikini.
  - EACH OF ITS PLACES KEEPS ITS CARRY OFF HER (`drawn.expand`'s `carry`, `stageTwo`'s `carry`): the game skins lie on her, so a
    place on her own triangles had none; ours stands off her in places (its mouth's pocket 3 to 4 cm in, its lips, the gusset
    over her crotch), and dropped onto her in the room its pocket lay on her chin and lips -- dark marks round her mouth and on
    her chin, with its pictures, her face's layer and what she wears drawn on it each switched off (pictured 2026-12-23). With
    the carry: gone (pictured from her front and side).
  - ITS NAVEL LAID FLAT FOR THE LINK (`ownSkinFile`, `navelMove` at in/out 0.5), as her skin it is linked to is
    (`herDrawnSkin`): linked as laid (her 0% innie), its hollow went in as a carry under the room's navel, and at her 73% her
    outie was drawn on it as a shallow dent (pictured beside her full skin, with its pictures off: the shape). After, it
    follows NAVEL -100, 0 and +100 at 73% and her 0% as her full skin does (pictured front and side); from the front its
    middle still reads a little dark at 0 and +100 (its baked picture: her navel's shading is painted in it).
  - ITS PICTURE LAID OUT BY ITS OWN PARTS, NOT BY XATLAS (Joshua, 2026-12-23, of the flecks on her leggings drawn onto it: "Looks
    good now, keep working"; `ownSkin/uvLayout.ts`, `make.mts`'s `ownLayout` -- `--xatlas` for the old way). xatlas cut it in 9,006
    pieces, a few triangles each (its trunk's 70,804 triangles in 2,461 at any cost asked), and every piece's edge was a seam where
    what she wears took copies and showed flecks. Now (the file's header has each part and why):
    - A PIECE A PART (`ownChartOf`): her trunk's FRONT and BACK, parted down her sides at her trunk's columns 14 and 42
      (`TRUNK_SIDE`; as one piece cut down her back its shoulders lay over each other: 22,888 pixels under two of its
      triangles), each arm, each leg with its foot, her crotch, her opening's two sides of her split, her head and neck, her
      upper and lower lips (`LIP_SEAM_ROW`), each ear, nostril, palm, finger, thumb and toe, her mouth's pocket. A triangle across
      two pieces goes to the first in CHART's order (by most of its corners, the row of quads where one part meets the next was
      split a triangle to each, the edge between them ran in teeth, and a painted tee's collar at the back of her neck drew a saw
      of her skin there: pictured, gone with this).
    - EACH PIECE A DISK, LAID FLAT KEEPING ITS ANGLES (least-squares conformal maps by conjugate gradients): its edges on other
      pieces joined by the shortest way where a seam is least seen (`SEAM`); a hole where it meets a finger, toe, ear, nostril or
      her mouth; a long piece cut along its length; cut again where squeezed (`STRETCH`).
    - WHERE A PIECE LIES OVER ITSELF (`OVERLAP`, `overlapsOf`: two of its triangles crossing by more than 0.05 mm, told by
      separating axes): its holes joined to its edge and one cut to where it lies over itself; what still does, and a ring round
      it, PEELED OFF as pieces of their own and laid again, up to 8 times; the last time a triangle a piece (where our skin
      folds over itself -- the front corner of each armpit, a toe's root -- no piece across the fold lies flat). A solve that
      laid a small piece along a line is laid on its own best plane (`onPlane`).
    - Packed on a skyline at one size all over (pixels a metre).
    - Her triangles across a cut INSIDE one piece (`dress.ts` `markCuts`: its layout over 4 times longer than on her) are left
      out of the dress's own drawing and drawn as copies about each corner (`seams.ts`); and a triangle of hers BESIDE a seam
      (a neighbour of a corner in another piece) is drawn in that piece too (`seamPasses`).
    - MEASURED 2026-12-23 (full18, the harness `scripts/ownSkin/uvLayout.mts`): 573 pieces (390 single triangles, peeled off at
      folds), 172,679 points drawn (222,999 with xatlas), 1,184 pixels a metre, one pixel under two triangles (24,964 the first
      try), 12 triangles turned over; laid out in 90 to 170 s; the file 11.3 MB (14.6). IN THE ROOM (light skin, 1x, her 73%):
      the painted crop tee and high-rise leggings from her front, three-quarter, side and back -- no flecks; her lips whole (torn
      and scrambled with the first try's layout, which lay over itself at her mouth: pictured beside her HD skin); the tee's
      collar at the back of her neck smooth (a saw before). The dress drawn in 90 to 120 s there (a phone NOT MEASURED).
  - NOT RIGHT YET, AND NAMED: a faint line where a piece's edge crosses bare skin (across her wrist); a dark nick at each corner of
    our mouth, shut (its pocket's corners, our geometry: there with the dress off); at her 73% belly with NAVEL 0 our navel is a
    shallow innie where her HD skin is an outie -- THE SAME ON THE SITE'S 20K, and on our file before today's layout (pictured):
    not today's; the room's navel piece and her opening's region are laid on it as on the game skins; her face's rig on our mouth
    not looked at; a phone NOT MEASURED. Its files are made again whenever our skin is laid again.
- NEXT, NOT BEGUN: THE BUILDER'S PAGE -- the chart with its handles to drag, a garment's own numbers beside it, and our trunk in
  3D wearing it, posed and at her belly's sizes (light: 3,279 points); then the garment as a mesh of its own (its quads lifted
  off her) for a cloth sim and a GLB. FIRST, THE REST OF HER (Joshua, 2026-12-20: "fix them, and then work on the remaining body
  parts as it will affect the clothing especially around the opening, and bellybutton/nipples, but still keep it link it to the
  clothing visible slider for manual adjustments but leave auto the default").
- After anything changes it: `tests/ownSkin.test.ts`, `tests/ownSkinGarment.test.ts`, `tests/ownSkinPatches.test.ts`, `tests/ownSkinBands.test.ts`, `tests/ownSkinHead.test.ts`, `tests/ownSkinEar.test.ts` (her ears and nostrils), `tests/ownSkinMouth.test.ts`, `tests/ownSkinTeeth.test.ts`,
  `tests/ownSkinOpening.test.ts`, `tests/ownSkinLips.test.ts`, `tests/skinOpening.test.ts`, `tests/ownSkinHands.test.ts`, `tests/openingStrip.test.ts`, `tests/lipCrease.test.ts`, `tests/untangleStrip.test.ts`, `tests/ownUvLayout.test.ts`, `tests/dressCuts.test.ts`, `tests/gameSkinSeams.test.ts`, `tests/newSkinDownload.test.ts`, `tests/dressBakeLean.test.ts`, `tests/gameSkinRelink.test.ts`, `tests/gameSkinEvenWeights.test.ts`; then `trunk.mts`, `posed.mts --measure` and the four poses' pictures (with toes, `tests/ownSkinToes.test.ts` and the poses `toecurl`, `toeup`), and `garments.mts` with
  `--close`; her breast close from her front, three-quarter and side, close under each breast in a flat colour (a stripe or a
  step there is our facing, not her picture), and her navel at `--navel 1`, `0.5` and `0`.

## Our own skin as her body (BETA, on `claude-work`)

- **THE PLAN FROM HERE: `docs/plans/our-skin-replaces-meshy.md`** (Joshua, 2026-12-24: "Let's actually come up with a plan
  so when the time comes, you can automatically start working it"; work resumes Tuesday 2026-12-29, 12:00 EST): an audit on
  his phone, birth on our body, everything else that is off on it, a live DETAIL, then the swap. Read it first.

- **HER MODEL WITH OUR SKIN'S POINTS, LOADED IN PLACE OF HER MESHY SKIN** (Joshua, 2026-12-24: "we are almost done ✔️ and can
  replace the main skin with this, and then we can do a lower detail game skin of the same HD skin with lower vertices like
  planned"). Not a game skin following her: her model (`v2-body`) and everything of hers, its skin our points. Off unless chosen:
  `?herbody=own` (`?herbody=meshy` the other way), or SETTINGS › NEW SKIN › WEAR NEW SKIN (below), kept on the device
  (`character-builder-her-body`) and loading the room again; a probe or a bake opens on her Meshy skin unless its address says.
  The status line says it (`data-her-body="own"`).
- **WEAR NEW SKIN IS THIS, ONE BUTTON** (v0.9.103; Joshua, 2026-12-28, of the game skin over her crashing his iPhone again:
  "when you say Wear New Skin, it on purpose resets and drops the old skin, loading the new skin if saved, otherwise, will
  download/update first"). SETTINGS › NEW SKIN has one button (`SarahLabScene.ts` `wearNewSkin`, `NewSkinState.asBody`): our
  body's five files (`NEW_SKIN_FILES`: `SARAH_OWN_BODY_MODEL`, `SARAH_OWN_LINK`, `OWN_SKIN_HEIGHT`, `OWN_LIPS_PATH`,
  `OWN_LEGS_APART_PATH`, 24.7 MB) downloaded first with the bar where they are not all kept (a new build's revision is
  downloaded again), then the choice kept and the room loaded again on our skin; BACK TO MESHY SKIN loads it again on hers.
  The game skin over her is a probe's now (`gameSkin('own')`); the separate AS HER BODY button is not shown.
  - A GUARD (`herBodyGuard.ts`): while our skin opens a mark is kept beside the choice (`character-builder-her-body-opening`),
    cleared `OWN_OPEN_SETTLE_MS` (30 s, GAME TUNING) after she is shown; opened with the mark still there, the last open never
    stood (a phone short of memory closed it), so the room opens on her Meshy body, the choice dropped, and the card says why.
    Without it a crash on open repeated at every open of his Home Screen app. The address is never guarded.
  - MEASURED 2026-12-29 (`node scripts/room/memory.mjs meshy own wear`: the built room as a phone, 430 x 932 at 3x, touch, each
    in a fresh browser, the renderer's and GPU process's resident memory from opening to 20 s after she is shown; the build
    machine's software renderer, not a phone's numbers): her Meshy body (light list) peak 1,882 MB, settled 1,879, the page's
    array buffers 386; OUR SKIN AS HER BODY 2,004, 1,966, 491; the game skin over her Meshy body (what crashed) 2,575, 2,223,
    488. So WEAR NEW SKIN now holds 571 MB less at its peak than before, 122 MB more than her Meshy body alone.
  - MEASURED the same day, as a phone with its worker in charge (the built site): the card's line and button before ("WEAR NEW
    SKIN · downloads 24.7 MB first"), the bar while it downloads, the room loaded again on our skin with the mark kept, the
    mark gone 30 s on, BACK TO MESHY SKIN shown; the mark put back by hand and the room loaded again: on her Meshy body, the
    choice dropped, the card saying so. No error on the page.
- **HER NIPPLES AND NAVEL BY HER OWN POINTS, CARRIED TO OURS** (a fault found 2026-12-29; Joshua: "Yes, fix that next").
  Two things named her nipples by her file's points, and on our skin missed them:
  - THE CLOTH TEE AND A SKIRT keep clear of her navel and nipples by `SARAH_V2_DETAIL_POINTS` (detailSpots.ts: her points
    by index, and the rings round each): on our skin those indices are other points, the tee's dome over each nipple stood
    elsewhere, and her nipples showed through it as two small discs of her skin (pictured; what was first read as paint).
    Now each is the point of ours that leans most on it in our link (ownBody.ts `pointsFromHer`, `detailPointsFromHer`;
    the room's `herDetailPoints`), her copy of it on a seam of her skin's picture where none of ours leans on her own
    (`SARAH_V2_DETAIL_COPIES`, MEASURED on her slim file: 61079's copy 93119), a ring's point none of ours leans on left out
    of the ring (her navel's inner ring's 21915).
  - BREAST DETAIL UNDER PAINT finds her nipples on her skin (bodyDetail.ts 'apex'), and on our skin found her left one 8 cm
    under it (its finer points smooth less far, and another bump stood stronger): under a painted tee her left nipple stood
    whole at any BREAST DETAIL. On our skin it takes the carried points (`nippleHint`).
  PICTURED in the room (light skin, 1x, `?herbody=own`): the cloth tee from her front and both three-quarters, no disc;
  the painted tee at its own BREAST DETAIL and at 0, both nipples softened together (her right one alone flattened before).
  FOUND, NOT ASKED ABOUT YET: under the painted tee a ragged dark edge along the crease under her breasts, on our skin.
- **ITS FILE** (`npx tsx scripts/ownSkin/bodyFile.mts [--lay <dir>] [--ours …] [--her …]`; `public/models/sarah-own-body.glb`,
  15 MB, not fetched ahead): her slim body file with her skin's primitive replaced by our game file's (`sarah-own.glb`) -- our
  points, triangles, layout, tangents, pictures; her file's rest and her 43 shapes carried to our points by the link, in her
  order; her weights carried by the link, her cover -- and nothing else of hers changed (her skeleton, its inverse binds, her
  bikini top's 13 parts, to the byte). IN HER FILE'S FRAME: a skinned mesh's quantisation is taken back by its skin's inverse
  binds, so each file's points are in a frame of their own; ours are taken into hers (IBM'her(j)^-1 · IBM'ours(j), the same at
  every joint), so every number of the room's in her units holds. Its points in our game file's order: the link names them.
  OUR NAVEL'S HEIGHTS (`_NAVEL`: each point's height over her skin for her outie and her bowl, read off her navel's two shapes
  where our lay laid our navel, `own-trunk.json` `navel.out`, `.bowl`) -- 406 points. Make it again after `make.mts --own`.
- **HER NUMBERS KEPT A POINT OF HERS, CARRIED TO OURS** (`ownBody.ts`): the room fetches the link (`sarah-own-link.bin`) beside
  the body and sets it (`setOurLink`); a number of hers comes to one of our points as the sum of its three points' by their
  shares. Her 0% shapes and smoothings (`zeroFromHer`: every part of `sarah-v2-body-zero.bin`), the space between her legs
  (`legGapFromHer`), her womb's and milk's shapes (`wombFromHer`), her designed bottoms' outline and legs-apart places and the
  other stencils (`herOrOurs` in `athleticBottomStencil.ts`, `bikiniBottomStencil.ts`, `leotardStencil.ts`, the panel's
  carries; `designedField` takes our count). zeroRefine.ts takes a file marked ours for our count.
- **HER NAVEL ON OURS** (`navelFromHer`, navelPiece.ts `NavelData.heights`): the zone's inside where our navel's heights are, in
  one piece with no holes, held by an edge and a ring; each inside point put its height for in/out over its FLAT place (kept
  while what was written still stands) along the ring's facing -- no layout. MEASURED 2026-12-24: laid out as hers is (every
  neighbour alike), our navel's fine middle was drawn out over the shape and it stood in lumps beside the navel; weighed by one
  over each edge's length, a puckered innie with spokes (both pictured). At her 73% now her small outie, as on her.
- **OFF ON OUR BODY, HERS ALONE**: her light list (another count of points: our body is drawn whole); her fingers cut apart and
  closed (`fingersJoined`: ours are apart); her birth area's cleft and lips fields; GAME BODY and NEW SKIN's game skin (they follow her points); FACE's skins (her layout's:
  ours wears its file's pictures, `applySkin`) and her even roughness; her own skin picture's height (ours, `OWN_SKIN_HEIGHT`).
  Undressed it is put on in 12 s. HER AREA REBUILT ON OUR POINTS (MEASURED 2026-12-29, the room's `remakeVulva` let through on
  our body for a test, not kept): the bake 1.0 s offline (7,458 of our triangles taken out, 6,732 points rebuilt, its outline
  204 of ours, none missed), the room shown at 28 s with it made, and BIRTH OPENING opening it in RECLINE at 50 and 100% as
  on her Meshy skin (pictured). The 13 minutes once measured did not come again. Profiled the same open, the most of the
  main thread is our zone's fill (ownBody.ts `fillZone`, 9.5 s on the build machine), not the area. It is made since: next.
- **A BIRTH ON OUR BODY: THE ROOM'S AREA MADE ON OUR POINTS** (Joshua, 2026-12-29, of the two ways shown him in RECLINE -- the
  room's area made on our points, or our own points opened by its rules: "Yeah, do A"). `remakeVulva` makes the area on our
  body as on hers, so BIRTH OPENING, her legs opening her, BIRTH BULGE and a birth run on it by the room's own rules:
  - ROUND OUR OWN SPLIT (the room's `ourAreaCentre`, `createVulvaPatch`'s `centreAt`): the room finds the middle her cleft runs
    round from the lowest point of her middle between her thighs, on our skin our bridged crotch's floor, and the area's split
    lay 2 to 3 cm behind ours (MEASURED, her rest frame: ours z -0.059 to -0.004 m, the area's -0.093 to -0.022). Now the
    middle is our split's own half-way point and `VULVA.shell` round from it: the area's split -0.071 to +0.002. Its shade
    the same. THE OTHER BIRTH-POSE FIELDS KEEP THE ROOM'S MIDDLE (her thighs' room, her seat, her leg openings, her groin's
    smoothing): given ours too, her bikini bottom with her legs apart and reclining was cut wider and ragged (pictured
    beside v0.9.104's) -- they and what a garment rides of them were measured and tuned on the room's.
  - OUR LIPS ARE NOT LAID WHILE IT IS DRAWN (`fieldWeightsAt`: `OWN_LIPS_FIELD` at `vulva?.shown ? 0`): its own are drawn.
  - UNDER WHAT SHE WEARS IT IS NOT DRAWN (`vulva.show(!vulvaDressed(view))` on our body; the area's `shown`): our skin and our
    lips at VULVA DETAIL's share, as before it was made. Dressed, it stood out of her bikini bottom in a tab reclining
    (pictured). After: her bikini standing from below, legs apart, squatting, reclining and seated as on v0.9.104 (pictured).
  - ITS CANAL A CENTIMETRE UNDER OUR SKIN (`keepTubeUnderSkin`, `OWN_AREA.tubeSkin` 0.01): each point of the canal's rings
    past its first two, posed, kept that far behind the nearest of the area's points from its third ring out along its
    facing. MEASURED at crowning (RECLINE, her 73%): none, dark red patches of the canal through her perineum from 1:12 to
    1:28; 3 mm specks; 6 mm one speck; 10 mm none.
  - BIRTH BULGE'S MAKE-UP AT HER RIM EASES TO NONE AT THE AREA'S EDGE (vulvaMesh.ts `BULGE_EDGE_FADE`, a quarter of each column):
    our area is smaller behind her split, and opened wide its edge there was within `BULGE_RIM_EASE` of her rim -- lifted off
    our skin, light cracks across her perineum at crowning (MEASURED, `springSeams`' `posedMm` 5.78 mm at 20 of its 157 edge
    points at 1:28; 0 with the ease off). After: 0 at 1:12, 1:17, 1:20, 1:28 and 1:40. On her Meshy skin 0 at every moment, and
    her birth's pictures the same as before it (a mean 0.4 to 1.2 of 255 apart: her breath).
  - MEASURED 2026-12-29 (RECLINE, her 73%, light skin's device, 1x): her baby's head in her opening's middle across 0.0 from
    1:12, 0.6 to 1.2 cm toward her perineum (Meshy's 0.1 to 1.2), born at 1:40, her newborn on her. PICTURED beside her Meshy
    skin at 1:12, 1:17, 1:20, 1:28 and 1:52 from below and her three-quarter; bare with her legs apart and squatting at BIRTH
    OPENING 0 and 100%, reclining at 0, 50 and 100%, standing from below.
  - NOT RIGHT YET: light streaks just above the front of the area's split, close up only (its own geometry there: there with
    every picture of the skin off and with its own facing); a small grey sliver inside the top of her rim at 1:28 (Meshy has
    one too); the area samples our skin's picture across its pieces (a smudge or two above it). The line across under her
    bump in RECLINE is our skin's own (there with the area off).
  - AND SQUAT AT HER 73%, RECLINE AT 150% AND TWINS (MEASURED the same day, `springSeams`' `posedMm` 0 at every moment read):
    SQUAT the head across 0.0, 0.75 to 1.16 cm toward her perineum; RECLINE at 150% across 0.0, 0.89 to 1.15, born; twins at
    1:28, 1:40, 2:25, 2:32 and 2:40, baby B crowning at 2:25. PICTURED squatting from her side and back three-quarter beside
    Meshy (a sharper fold at the side of her hip on ours: our skin's own squatting fold), RECLINE at 150% and twins from below
    (the dark shape at the lower left is the birth mat, on Meshy too). No error on the page.
  - The probes' `ownAreaTube(m)`, `ownSplitVsArea()`, `tubeOutside(over)`. `tests/ownBirthArea.test.ts`.
- **THE KNOB ON HER SEAT BESIDE EACH THIGH IN RECLINE** (Joshua, 2026-12-29, his circles on the three-quarter birth sheet:
  "what's the little pokey spot on the leg like a knob? After that's fixed, good to push"; IN `main` SINCE v0.9.105). A
  small cone of light with a tail, on her seat beside each thigh (standing rest about (±0.15, 0.85, -0.15) m in the
  room), at every moment of a birth and in RECLINE alone, on our skin and not on Meshy. WHAT IT WAS, MEASURED (our points,
  her stored normals and each field's move and facing read out of the room; our posed skin drawn in its triangles
  offline; `markPoints`, `fieldsAt`, `bodyLook('flat')`, all probes'): not her skin's pictures, its fine relief, the room's
  area or its canal (each taken off: still there). Our skin there, drawn flat-shaded, is crumpled in RECLINE where the fold
  under each cheek is cut in rings a millimetre apart (the seat islands, ownSkin/bands.ts): each pass of the groin
  smoothing (birthNormals.ts) reaches only as far as the points are apart, so the island stayed crumpled where the skin
  round it was ironed, and the smoothing's facing, worked out from it and evened four passes, turned 18 degrees against its
  neighbours' at one point by the island's end (standing, 0.3). NOW (`birthNormals.ts` `BIRTH_FINE`, `setFine`; laid on
  our body alone, `if (ourBody) birthNormals?.setFine(BIRTH_FINE)`): in the gluteal fold's zone a point whose edges at rest
  are 1.5 mm long on the mean and shorter (none from 3 mm; not within 6 to 8 cm of her vulva's middle, the area's) is
  smoothed 600 more passes (over its own triangles), and the facing evened 100 passes more, each half way to its
  neighbours' by the zone's share. Either alone left a smaller knob (pictured: 600 and 1,500 passes; 20, 60, 100 and 250
  facing passes). GAME TUNING. The probe's `birthFine(tune | null)`.
  - AND THE GROIN SMOOTHING'S SLIDE IS EVENED OVER ALL OF OUR SKIN (`evenTris`: `VulvaPatch.fullTris`, the triangles before
    the area took its own out). Since the area is made on our points (babb40e) our drawn triangles have a hole there, and
    evened over them alone the points at its edge took their neighbours' slide from one side only: in RECLINE a point by
    each groin crease 11 mm out from its neighbours (MEASURED: none with the evening off; 2.8 mm over all of our skin).
  - MEASURED 2026-12-29 (light skin's device, 1x, her 73%): the field worked out in 2.2 to 3.1 s on the build machine
    (2.3 without; a phone NOT MEASURED); a birth's head across 0.0, born, `springSeams`' `posedMm` 0 at 1:12, 1:17, 1:20,
    1:28 and 1:52. PICTURED from his three-quarter at those moments beside the build before (the knob gone at each), crowning
    at 1:28 with it on, off and on again in one room (the rim the same), SQUAT, seated, and her bikini reclining and with her
    legs apart, on and off (a mean 0.1 to 0.5 of 255 apart). Meshy's: not laid (by construction).
  - Tried and taken out: her seat's field (birthSeat.ts) read by its facing evened over 1.5 cm (the knob as it was).
  - `tests/ownSeatFold.test.ts`.
- PICTURED in the room 2026-12-24 (light skin's device, 1x, her 73% unless said): in her bikini from her front, side,
  three-quarter and back; at 0 and 200%; T-POSE, SQUAT, seated; close on her navel; undressed from below and behind -- each as
  she is, but as named below. No error on the page.
- **ITS ARMPITS IN T-POSE** (2026-12-24, Joshua: "keep working… we are almost done"). Two things, each MEASURED in the room
  beside her Meshy skin in T-POSE (pictured from her front and under her arm):
  - ITS WEIGHTS EVENED WHERE THEY JUMP (`bodyFile.mts`, gameSkin/evenWeights.ts as the game skins' at her armpits): her weights
    carried by the link are her two sheets' at her armpit, and raised, her arm drew the triangles between them out in fins. Every
    place whose bones jump against a neighbour's by 0.4 (none) to 1 (all), 40 passes half way: 3,248 places; jumps over 0.5
    2,094 -> 327, over 1 318 -> 2. The fins gone; streaks left.
  - ITS NORMAL MAP LAID FLAT WHERE T-POSE STRETCHES IT (`armpitFlat.mts` writes `<lay>/own-armpit-flat.bin` from the room's
    `bodyPoints('shaped')` standing and `bodyPoints('posed')` in T-POSE; `bodyFile.mts` lays each texel that share of the way to
    flat, grown 4 texels past its pieces' edges): the streaks were its normal map alone -- off, smooth; its colour off, the
    streaks (its normal map has her armpit's hollow baked in it). Share: each point's most stretched edge through 1.6 to 2.6, grown
    3 rings, evened 4 (GAME TUNING); over half on 2,204 points, any on 5,828 (its armpits and the tops of its shoulders); 161,773
    of its 2048 x 2048 texels. Standing, no flat patch seen. Make it again when the body's weights change.
  - TRIED AND NOT TAKEN, each pictured: our own weights by rule (`ruleWeights.mts`, `bodyFile.mts --rule-weights`) -- the
    armpit streaked as before and her bikini top, her file's on her weights, parted from our skin under her arm (its string
    broken there); her armpits' relax (armpitRelax.ts) laid in T-POSE on our body -- dark creases added.
  - (FOUND then: from below her bikini bottom's crotch ragged in red patches -- next.)
- **ITS OPENING UNDER HER BOTTOMS, AND WHERE OUR SKIN LAID IT** (2026-12-24, keep working). Her bikini bottom from below:
  ragged red patches over our opening, her skin through them, black strands of its edging; legs apart and squatting, a gap
  down the middle. FOUR CAUSES, EACH MEASURED in the room (`?bakeroom&herbody=own`, the field read on the CPU where the room
  looks it up: `bodyPoints('rest')` + `('slip')`, its PNG's slices) before it was mended:
  1. OUR LIPS IN THE FILE'S POINTS: what is painted on her is looked up at its rest place (`fabricRest`, the file's points),
     and our lips stand 15 mm off her. The file's points are our skin WITHOUT them (their move taken out by the lay's frame,
     fitted on her shins: `bodyFile.mts`), and the room lays them as a shape, `shape:ownLips` (`sarah-own-lips.bin`, 'OLC2'):
     all of them bare, VULVA DETAIL's share under her bottoms (`ownLipsShown`).
  2. HER NUMBERS CARRIED FROM HER CLEFT'S FOLDS: within our opening our points are linked to her points in its folds -- the skin
     the room draws her own area over -- one of ours to a fold's one face, the next to its other. Her bikini's lookups were drawn
     1.8 times as far apart as our points at the middle (10 at the 99th percentile), 545 of the 4,841 triangles there crossing its
     outline; her carried shapes laid our opening 11 mm off our lay at the middle, 34 at the most. Within OUR OPENING'S ZONE (our
     lips' points, 2,515 places) every number carried from her is filled in from round it, harmonic over our places (ownBody.ts
     `setOurZone`, `fillZone`: her 0% shapes, the space between her legs, her womb's, a designed garment's legs-apart places),
     and in the file her weights and her 43 shapes the same (`bodyFile.mts`).
  3. THE FILE'S POINTS THERE: her file's three points carried, with a carry worked out on her as the room shaped her with her own
     area's fields (off on our body): at the base model's 0% (bare, not pregnant, the space between her legs off) the zone 6 mm off
     our lay at the middle, 19 at the most; outside it 0.08 mm, ring after ring. The room's miss is added to the file's points
     there (`scripts/data/own-opening-fix.bin`, 'OOF1'; measured on a file made with `--no-fix`, written by `--fix-shaped`), their
     facing worked out afresh. After: 0.02 mm at the middle, 0.05 at the most.
  4. OUR SPLIT'S TWO SIDES (44 pairs of points at one place, joined by no triangle) parted: her morphs on them 2.4 mm at the
     middle and 7.3 at the most LEGS APART, her poses handing each side to another thigh (birthWeights.ts) 2.9 mm. Each pair's
     numbers are one in the fill, its weights and shapes in the file, its points and facings after the room's fields
     (`tiePost`) and its weights after her poses' (`tieSplitWeights`). After: 0 mm, standing and LEGS APART.
  PICTURED (light skin's device, 1x), her bikini from below standing, LEGS APART, SQUAT, RECLINE, and bare from below, front and
  LEGS APART: the bottom whole over our opening; bare, our lips without the pale strands they had. The probe's `ownLips()`.
- **HER BIKINI BOTTOM WITH HER LEGS APART AND RECLINING, A V AS ON HER** (2026-12-24, the same evening). On our body it stood
  with its top corners pulled out in wings and a drip down its middle (pictured beside her Meshy skin). TWO CAUSES, each found
  by switching it off in the room, and BOTH MENDED (with either alone the drip stays):
  1. OUR LEGS-APART PLACES OVER OUR OPENING (ownBody.ts `setOurLegsApart`; `scripts/ownSkin/probeLegsApart.mts` measures them as
     `scripts/probe-legs-apart.mjs` measured hers, `public/models/sarah-own-legs-apart.bin`, our opening's zone and the ring round
     it). A designed garment is looked up at each point's place with her legs apart (designPose.ts), the same place in every
     pose -- the legs-apart pictures show what is hidden standing. Carried from her, ours give her line point for point outside
     our opening (MEASURED, offline: of our points her athletic bottom covers, ours and hers carried disagree at 20 of some
     3,500); over our opening they were the fill from round it, and a straight fill across our opening ran straight across her
     crotch strip: 761 points of ours inside her bottom by the fill and outside it by our own measured places -- its wings and
     its drip. Now over our opening: our measured places plus the smooth difference, filled in from round the zone, between ours
     measured and hers carried (`fromHer`'s `legsApartUnits`; the two meet at its edge: measured and carried there differ by up
     to 12 mm, today's LEGS APART against November's).
  2. HER GROIN'S SMOOTHING'S SLIDE ALONG OUR SKIN EVENED (`OWN_NORMALS_EVEN`, 30 rounds, fieldEven.ts as his: the garment rides
     it in front of her, `GROIN_RIDE`; MEASURED: 300 and 2,000 rounds no better). Tried, no change: its slide taken off the
     look-up everywhere instead of ridden; its move out of our skin alone.
  PICTURED (light skin's device, 1x): her bikini standing from below as it was; LEGS APART close and from below, and RECLINE
  close and from below -- one V, its edging a little ragged along the walls of her groin, as on her Meshy skin.
  (1. IS SUPERSEDED: next.)
- **HER BIKINI BOTTOM'S EDGING WHOLE ON OUR SKIN: THE FIELD HOLDS HOW FAR ACROSS A CURVE'S WALL A PLACE IS** (Joshua,
  2026-12-24: "keep fixing the last bit before continuing on with other things"). Its edging was ragged and broken in teeth
  along her groin with her legs apart and reclining, the black thin or gone and the red meeting her skin. MEASURED offline on
  the room's points (her look-ups and posed points read out of the room, `fieldParts` and `bodyPoints`; the field read as the
  shader reads it; its outline and the edging's inner line found on our triangles; scratch scripts, not kept): where our
  look-ups stood 4 to 8 mm off her legs-apart skin the outline was 2.2 times as rough, and the edging under 2 mm across along
  12.2 % of its outline (none on her own skin). THE CAUSE: each cell of the field held its STRAIGHT distance to the garment's
  nearest curve, so a place h off her skin was never nearer an outline than h -- the outline a cliff from -h to +h that a
  2 mm cell draws in steps, and from 5 mm off her the edging's inner line never reached -- and our skin stands off hers
  where it spans her creases (the link's carry) and over our opening (our measured places, up to 2 cm over her cleft).
  - THE FIELD NOW HOLDS HOW FAR ACROSS THE NEAREST CURVE'S WALL A CELL IS (`designAthleticBottom.mjs` step 8, `fieldVolume`:
    its distance less its height along the wall, her skin's normal there; the wall decides its side within 8 mm ACROSS).
    Both fields made again (the bikini bottom's and the one-piece's); on her own skin the same but cleaner (her outline's
    roughness at the 90th percentile 0.37 mm, 0.32 after; pictured beside her before: the same to the eye).
  - THE GENERATOR WRITES OUR SKIN'S LINES INTO THE MODULE IT MAKES (`herOrOurs` in `athleticBottomField` and
    `athleticBottomCarry`): run again, it makes `athleticBottomStencil.ts` the same to the byte (it had been edited by hand).
  - OUR LEGS-APART PLACES (`scripts/ownSkin/legsApartPlaces.mts`, `probeLegsApart.mts`; ownBody.ts `setOurLegsApart`: a place
    that has one takes it, in the zone or out of it): where the link has its points of her carried, the place of her
    legs-apart skin it names, its carry left out; over our opening, ours measured (without the space between her legs:
    hers were measured before it) and met to those at the zone's edge. 14,451 places. TRIED AND NOT TAKEN: ours set on her
    legs-apart skin by its nearest point -- the edging whole, but in kinks: a nearest point squeezes a sheet over her folds
    onto their ridges (the look-up's stretch across our triangles 12 times its stretch along them at the 99th percentile).
  - MEASURED after (legs apart / reclining, our outline's roughness at the 90th percentile, the edging under 2 mm across):
    0.48 mm and 0.2 % / 0.53 mm and 2.0 % (0.63 and 12.2 % / 0.61 and 8.1 % before). PICTURED from her front low with her
    legs apart, reclining close, and standing from below: the black whole round the strip, its edges a little wavy.
  - LEFT AS IT IS (Joshua, 2026-12-24: "Leave it as is, as it will replace Meshy's skin"): the strip is not as wide as on her
    Meshy skin -- wider over our opening (61 mm 2 cm behind its front, hers 49), narrower behind it (21 mm at 14 and 16 cm,
    hers 29): our skin poses another way from hers there with her legs apart (cut across her crotch, ours a centimetre higher
    over our opening and flatter over her seat); reclining it narrows behind our opening in a waist. Our skin is the one to
    match, not hers.
- **OUR LIPS UNDER HER POSE'S FIELDS, AND ITS NORMAL MAP OVER THEM** (2026-12-24). Close, bare, our lips showed dark nicks and
  white streaks: ITS NORMAL MAP (gone with it off, there with its colour off) -- the bake read her own skin there, her cleft's
  grooves. Laid flat over our lips (`bodyFile.mts` `LIPS_FLAT`: all of it where they lift our skin 3 mm and more, none under
  0.5; with the armpits' flat, 176,945 texels). And each of her pose's fields is worked out on our skin WITHOUT our lips and
  they are laid back over it (`keepBirthRoom`'s `ourLips`, as her own lips are a patch over her smoothed skin): no change seen
  (her groin's smoothing was not what flattened them), kept as right, and the lips' weight left out of what makes those
  fields be worked out again (dressing does not lay them again).
- FOUND ON HER MESHY SKIN TOO (shown to him): her bikini bottom's black edging a little ragged along the walls of her groin
  LEGS APART and reclining; there with the space between her legs, her thighs' blend and her hips' turn each off, worse with
  her groin's smoothing off (her creases fold). A little cleaner with the field across its walls (above).
- **THE LAST BITS UNDER HER BIKINI** (Joshua, 2026-12-24: "keep fixing the last bit before continuing on with other things").
  Each found by switching her pictures off in the room (`skinMaps`), then by reading our points:
  - THE PINK LINE DOWN HER CROTCH FROM BELOW (`bodyFile.mts`): it stayed with her colour and her normal map each off -- the
    file's own facing. The opening's fix (`own-opening-fix.bin`) was measured on the room's points, which keep each pair of our
    split one (`tiePost`), so in the file each side stood where its own carry put it, up to 6.6 mm from the other, and the
    facing the script works out there turned along our split. Now the two sides are put at their mean in the file BEFORE its
    facing is worked out (the room puts them there anyway: its shape is as it was). MEASURED, triangles beside our split
    turned against their facing standing in the room: 10 before, 3 after. And our skin WITHOUT our lips (what her bikini shows)
    stood along our split in a ridge 2.95 mm proud of its neighbours 2 to 5 mm across (on the lay): laid again within 3.5 mm
    of our split as a membrane (`SPLIT_SMOOTH`), our lips' move what is left, our skin with them as it was. TRIED AND TAKEN
    OUT: held 8 mm out, the membrane flattened the arch of her crotch's floor by up to 9 mm; a fairing left the ridge.
  - THE GLASSY STREAKS ALONG HER GROIN'S CREASES WITH HER LEGS APART (`CREASE_FLAT`): fainter with the normal map off. Where
    our skin spans her creases its facing is turned from hers (the link's turn), and the bake wrote her crease's walls into our
    normal map as that tilt. Laid flat where the turn is 6 to 18 degrees and more over her trunk, legs, crotch, our opening and
    the islands under her seat between 0.62 and 0.93 m of her rest (4,121 places; bare a little cleaner too, pictured).
  - THE LIGHT FLECKS RECLINING, AND WHAT WAS LEFT OF THE STREAKS: OUR BODY IS DRAWN FROM ITS FRONT ALONE (the room, beside
    `keepArmpits`), as her opening's area is (`AREA_SIDE`). They were slivers of our skin her pose folds over (MEASURED, two of
    our triangles sharing an edge more than 100 degrees apart where at rest under 60: standing 44, legs apart 337, reclining
    880 -- her groin's creases, the islands under her seat, the sides of her hips, her knees), their backs drawn. Our skin's
    triangles face out (396 of 330,994 against their points' facing at rest: folds' slivers); pictured front-only beside both
    sides standing from front and back, her face, an ear and a hand: the same. TRIED AND TAKEN OUT: the folds ironed out as a
    pose field (`ironFolds` over her hips, worked out on our posed skin and taken back through her bones; 449 folds to 37
    reclining) -- soft lumps where her pose crushes her skin (moved up to 11 mm), and held to 2.5 mm a point, lumps still.
  - OUR LEGS-APART PLACES MEASURED AGAIN after (`probeLegsApart.mts`): the edging as it was (pictured).
  - PICTURED in the room 2026-12-24 (light skin's device, 1x): her bikini from below standing, LEGS APART close, RECLINE from
    the front and side, SQUAT, before and after; bare from below and LEGS APART with the crease flat and without.
- NOT RIGHT YET: a dark patch under the bikini over our opening's top with a straight upper edge (NOT LOOKED INTO). Her
  strip's width against her Meshy skin's is left as it is (above).
- NOT DONE, AND NAMED: a phone NOT MEASURED (331k
  triangles, all drawn; the planned DETAIL); her face's rig on our mouth not looked at; close-ups of her armpits, hands, feet and
  seat in her poses not looked at; faint dark specks beside her navel; undressed, a change of tone along her bikini's line on her
  back (cause NOT LOOKED INTO); her teeth and tongue not in the file.
- **THE AUDIT ON HIS PHONE: OUR SKIN BESIDE MESHY** (the plan's Phase 0 step 2; `bakeCases.ts` `OWN_SKIN_CASES_BODY`,
  `OWN_SKIN_CASES_OUTFITS`, `OWN_VIEWS`): the bake room's OUR SKIN · HER BODY (26 cases: standing, T-POSE, LEGS APART, SQUAT,
  RECLINE, seated and walking at 0%, the three birth poses and seated at 200%, her nipples at 0/100/200 and her navel at
  -100/0/+100 bare, her face, its eyes held shut and its mouth open, a hand, HAND BEHIND HEAD and CHILD'S POSE, her seat bare,
  X-RAY, her bare feet last) and OUR SKIN · OUTFITS (19: painted tee + leggings, the cloth tee, the cloth tee over the pencil
  skirt, the sport catsuit with its accents, skinny jeans, the cloth joggers, the painted swimsuit), and OUR SKIN · ALL (both,
  then PERFORMANCE). A page holds one skin: OPEN ON THE OTHER SKIN opens the bake room again at `?bakeroom&herbody=meshy` or
  `=own`, and each check, each picture's label and each picture's `view.herBody` says which skin. A case may now pose her in
  LEGS APART, SQUAT, RECLINE or a library pose (`pose`), put back what it set (`after`), raise X-RAY (`xray`), take her
  sneakers off (`barefoot`, waited for by the room's `skeletonDone`), and aim 'ahead' as well (a view's sixth number). Her
  eyelids can be held shut (`FaceMotion.shut`, the face hook's `shut`: the larger of it and her own blink). Views pictured on
  our skin in the lead's room 2026-12-29 (900 x 900 at 1x): each framed, but squatting from below (the mat hides her: her hips
  from above it instead). `tests/bakeCases.test.ts`, `tests/faceMotion.test.ts`.
- After anything changes it: `tests/ownBody.test.ts`, `tests/ownBirthArea.test.ts`, `tests/legsApartPlaces.test.ts`, `tests/herBodyGuard.test.ts`, `tests/newSkinDownload.test.ts`, `tests/sarahLabFabric.test.ts`; then `bodyFile.mts` (after a change of what the room carries into our
  opening: with `--no-fix`, the room measured bare at the base model's 0%, the space between her legs off, then `--fix-shaped`),
  then `probeLegsApart.mts` (after our body file or LEGS APART changes), and the room with `?herbody=own`: her bikini from four
  sides and from below, LEGS APART and RECLINE close and from below, 0 and 200%, T-POSE, SQUAT, seated, her navel close, and
  bare close from below and LEGS APART.

## Settings

- **A ⚙ at the stage's top right, where LIGHT / DARK was, opens SETTINGS** (Joshua, 2026-11-16: "add a toggle max
  performance/max visuals in settings"; "Manual on/off + auto"; "move the Light/Dark theme in settings"; "Move the
  Settings ⚙️ at the top right and have it replace the UI theme"; "Yes to all"). A section of the layout with no
  button on the rail (`studioLayout.ts` `STUDIO_OFF_RAIL`: the rail held upright has no room for an eighth); pressed
  again it folds away. `settingsPanel.ts`, plain DOM, keeps no copy:
  - PERFORMANCE: AUTO · MAX PERFORMANCE · MAX VISUALS, then three rows a mode sets and a hand may set over it ("Make
    these with manual overrides from the default for mix and match… Her Skin, Screen Sharpness, Edge Smoothing"):
    HER SKIN (light / full), SCREEN SHARPNESS (1× / up to 2× / up to 3×), EDGE SMOOTHING (off / on). Each row's first
    chip is BY MODE and says what the mode picks; a mode picked gives all three back to it.
  - UP TO 3× (Joshua, 2026-12-02: "on my iPhone 15 plus at least, the pixels or sharpness can go up to x3… vs x1 or x2";
    "Yes, go ahead and add it"): BY HAND ALONE -- no mode picks it, MAX VISUALS stays at 2× (`graphicsSettings.ts`
    `Sharpness`; `Renderer.ts` draws up to 2 unless asked, up to 3 when asked). 3× draws 2.25 times the pixels of 2×: the
    bake room's PERFORMANCE check tries it on a screen that has it ('Screen at 3×', said as what it costs). MEASURED in the
    built room as a 3× phone (430 x 932, touch, `?bakeroom`): the row's four chips 91 x 38 px; UP TO 3× pressed, kept, LOAD
    THE ROOM AGAIN -- the canvas 860 x 1864 before, 1290 x 2796 after; no error on the page.
  - THEME (LIGHT / DARK, at once; its button keeps `sarahlab:theme`), THIS DEVICE (what is kept here -- the Library's
    last line until now, still `[data-field="sarahlab-device"]` -- and what the phone did; the notice under her name
    stays as well), ABOUT (the version and commit, and what is drawn now).
- **`graphicsSettings.ts`, pure**: AUTO is the room as it was (her skin by the device, up to 2×, smoothed); MAX
  PERFORMANCE the light skin at 1× unsmoothed; MAX VISUALS her full skin at up to 2×, smoothed (GAME TUNING). By hand
  wins over the mode, `?body=` over both, and A PROBE OR A BAKE IS NEVER MOVED BY A SETTING. Kept on the device
  (`character-builder-graphics` in localStorage), not with a character.
- **A change is kept and takes hold when the room is loaded again**: the graphics are made with all three
  (`Renderer`'s `antialias` and `maxPixelRatio`, her skin's triangles as her file is read). The panel shows LOAD THE
  ROOM AGAIN only while what is kept is not what the page was started with, and says to save her first: a reload at
  each tap would lose her and cost three loads to mix three rows.
- **SHE IS NOT SHOWN UNTIL SHE IS DRESSED** (`SarahLabScene.ts` `holdOpen`, `dressedWaits`, `OPENING_HOLD_MS` 12 s:
  GAME TUNING). Her body and her outfit's files were always in before she was shown; what could come in after, in
  front of him, was her skin's picture, her hair, her painted clothes' fabrics and fields (`fabricPanel.busy`) and a
  drawn bottom's waistband. While the room opens she is drawn behind a cover in the stage's colour
  (`[data-role="sarahlab-opening-cover"]`, its `data-waits` what it waits for), the loading card over it, until those
  are in and, if any came late, compiled and drawn twice -- or 12 s after her first compile, so a file that never
  lands does not keep the room shut. A probe and a bake wait as they did (the status line's `data-model`).
  MEASURED 2026-11-16 on the build machine as a phone (software renderer): her body and outfit in at 18 s, her first
  compile done at 29 s (1x) and 36 s (2x) with nothing waited for by then (that time is the compile, which the card
  covered before as well; the cover's own going was read on the build before it stopped compiling a second time
  for nothing: 31 and 45 s);
  pictured as the cover went and 4 s later: the same dressed figure, hair and shoes on, only her breath between them.
  After LOAD AGAIN on MAX PERFORMANCE with HER SKIN full by hand: the canvas 430 x 739 where it was 860 x 1478, no
  antialiasing, `data-skin="full"`. No error on the page.
- After anything changes them: `tests/graphicsSettings.test.ts`, `tests/settingsPanel.test.ts`,
  `tests/studioLayout.test.ts`, `tests/skinChoice.test.ts`; then the built site opened as a phone: the ⚙ by a real
  touch, a mode, a row by hand, LOAD AGAIN.
- **CHECK FOR UPDATE**, under ABOUT (Joshua, 2026-11-16: "a check for a newest update… if you press on it if there is
  one, it will automatically restart the app"). `onDevice.ts` `checkForUpdate`: the server's page asked for afresh --
  past the worker (`AHEAD_HEADER`) and the browser's copy -- and the bundle it names set beside this page's own
  (`pageEntry`): another name is another build. Newer: the new build's worker is installed if there is one
  (`OnDevice.update`, `UPDATE_WAIT_MS`) and the page loaded again, by itself; the same: "This is the newest version";
  no answer is "no connection", never "newest"; one already known to be kept reads UPDATE NOW. MEASURED in the built
  room as a phone, its worker in charge: both answers, the second by a server made to answer with another build's
  page -- one question, the page loaded again, she in again. NOT TRIED: a real second build behind the worker.
  `tests/onDevice.test.ts`, `tests/settingsPanel.test.ts`.
- NOT DONE: a computer that draws slowly falling back by itself; the hairstyles' light twins on MAX PERFORMANCE.
- **Asking him to push is a normal message, never a popup** (Joshua, 2026-11-16: "don't do a popup asking to push or
  not and just a normal message with the question so I can see the images").

## Kept on the device (the room as an app)

- **The site keeps its own files on the device, in stages** (Joshua, 2026-11-13: "what it should do, is load everything at
  one time and hold it locally especially if I have it saved as a PWA... It's about holding and loading the model, clothing,
  etc at once or in stages"). A service worker (`src/pwa/sw.ts`; all it decides is in `keeper.ts`) built into `sw.js` with
  the build's own list of files (`vite.config.ts` `keepOnDevice`), and a manifest and icons (`public/manifest.webmanifest`,
  `public/icons/`, drawn by `scripts/makeIcons.mjs`), so the room can be saved to a Home Screen as an app. The stages
  (`onDevice.ts`): the page and its code as the worker is installed; what she wears as the room loads it (on a device's
  first visit her files wait up to 2.5 s for the worker, so they are kept as they land and none is fetched twice); then
  everything else she can wear or be, fetched ahead once she is in and drawn, the small files first. The Library's last
  line says how far it is.
- MEASURED 2026-11-13 behind a stand-in for GitHub Pages (`scripts/probe-on-device.mjs`: Pages' cache headers, 20 Mbit/s,
  60 ms a request; the build machine draws with a software renderer, so its seconds compare builds and are not a
  phone's). v0.9.20, which kept nothing: a first visit 34.3 MB in 16 files; a visit again fetched her 15.45 MB body in
  full a second time (the browser's own cache had kept every small file and not the big one); with no internet she
  never appeared. Now (MEASURED again the same evening, on the build that opens on the Female Base Model and no longer
  fetches ahead the bodies hers was built from): a first visit fetches 32.5 MB for the room in 15 files, then 12.5 MB
  more ahead of need in 25, and 45 MB is kept (41 files; "the whole room is saved here (37 files, 44 MB)" -- it was
  42.7 MB more and 77 MB kept with the old bodies among them); a visit again, and the page loaded again in the same
  tab, fetch 0 MB (one question to the server: has the page changed); a turn of the screen and LIGHT / DARK ask for
  nothing, then as before; a new build (new code, one changed skin) fetches 1.2 MB, shows itself at once, and the old
  code and the old skin are gone from the device; with no internet she stands dressed. Her seconds to dressed there:
  22.2 on the first visit, 12.3 to 13.9 after.
- NOT MEASURED AGAIN since her head and the rest of his tops went in (2026-11-15), only added up from the files: the
  room's own first visit wears `models/hair/ponytail.glb` (0.87 MB) where it wore `models/sarah-v2-hair.glb` (0.81 MB);
  fetched ahead as well are the five other hairstyles (4.57 MB), thirty-eight STYLE pictures and eleven more outfit
  cards (some 4 KB each). The hairstyles' light twins (2.2 MB, a game's) and the old hair file (the story's bake's) are
  on the site and are not fetched ahead (`NOT_AHEAD`). With the drawn bottoms (the same day): two more STYLE pictures
  (forty) and six more outfit cards.
- NOT MEASURED AGAIN since a phone wears her light skin (2026-11-16): a phone's first visit fetches its triangles as
  well (`models/sarah-v2-body-light.bin`, 1.5 MB), kept as they land; a computer never asks for them. The probe
  (`scripts/probe-on-device.mjs`) opens the room as a phone, so its megabytes are a phone's now.
- **What the worker answers with depends on what may change behind an address** (`keeper.ts` `kindOf`). The page is asked
  of the server first, past the browser's ten-minute copy, so a new build shows the moment it is live; the page kept
  here answers with no network, or none in 3 s. A file that can not change behind its address -- Vite's bundles, and a
  public file asked for with `?r=` its revision (`assetUrl`) -- is answered from the device and fetched once. Anything
  else of the site's is network first. So a public file has to be asked for through `assetUrl` to be kept for good.
- **What is kept is one build's.** The page kept is the one fetched when the worker was installed, with the bundles it
  names (a page naming other bundles is refused); files of an older build go only when a page of the worker's own build
  says hello (`tidy`), so a page still open from the build before keeps what it may yet ask for. Every
  capflyingfun.github.io site shares one cache store: this site's is `character-builder-kept-*`, and no other is read or
  removed. A cache store that fails costs only the keeping: every request still goes to the network.
- A public file the room does not ask for by itself is named in `NOT_AHEAD` (`keepList.ts`: the KTX2 pilot, the story
  bake, the Home Screen's own) and is not fetched ahead; a file not named there is. After adding a public file, think
  which it is.
- **The room says what a phone did to it** (the notice under her name, there only when it has something to say): "page
  loaded again ×N" (`countLoad`: the phone dropped the page and loaded it afresh, or it was loaded again by hand),
  "graphics restarted ×N" (below), "update ready: reopen". Nothing of what Joshua's phone does on a turn of the screen
  could be tried on the build machine: these lines are how his phone says which it was.
- After anything changes what is kept or how: `tests/keeper.test.ts`, `tests/onDevice.test.ts`, then the probe.

## On a phone

- **Her pictures and the phone's graphics memory** (Joshua, 2026-11-13, of her skin gone black when the screen was turned
  and turned back: "like it wasn't refreshing the skin texture on rotation... not sure if it could be a phone memory
  thing as well"). Not reproduced on the build machine by turning the screen. Reproduced by what a phone short of memory
  does: its graphics taken away and given back WITH HER DECODED PICTURES DROPPED (`lostPictures.ts`: a model file's
  pictures are handed to the 3D library already decoded, and a phone keeps a decoded picture with its graphics) -- her
  normal map and roughness gone, her skin drew dark and mottled. Now, a moment after the graphics are back
  (`reviveGraphics`), every picture in the room is looked at (`pictureLost`), each one dropped is decoded again from the
  model file it came in (`assets.ts` `redecodePictures`: the file comes off the device; the picture's place in graphics
  memory is let go first, or a fresh picture can not be poured into it), and the skin she wears, when it is one fetched
  for her, is fetched and laid afresh. MEASURED in the room: her skin right again, nothing asked of the network, the
  notice "graphics restarted ×1 (2 of her pictures decoded again)". A picture with no file here to come from (one of his
  own laid on her, a painting not saved) can not be brought back: the notice says so.
- **The file's own skin is not left in graphics memory when another is put on** (`applySkin` `wear`). MEASURED 2026-11-13
  in the room, counted where the graphics make and let go of each picture (a JS-side count of what her materials name
  had said 87 MB with the file's own skin among it: wrong both ways): opened in EVEN she holds 172 MB of textures in 18,
  and the file's own skin is not among them (a picture is taken into graphics memory the first time it is drawn); once
  ORIGINAL had been worn and EVEN put back, its 21.3 MB stayed -- 193 MB in 19. Now 172 MB whichever she has worn.
- **A FINDING, NOT YET ACTED ON**: more than half of those 172 MB is not pictures. The 3D library keeps a mesh's morphs
  as one table of 32-bit numbers: the room's largest is 8192 x 29 x 20, 72.5 MB, and a second is 15 MB -- against 43 MB
  for her skin and her normal map together.
- **The finger's target on the stage's small buttons is bigger than the button looks** (Joshua, 2026-11-13: "it's hard to
  press certain buttons like (LIGHT/DARK) like it's glitching or lagging"; `studioLayout.ts` `PILL_REACH`). MEASURED: the
  press itself costs 3 to 8 ms and fetches nothing; the button was 34 px tall in 3 px of glass, and a touch on that
  glass or just past it turned her instead. Each button now answers 9 px above and below its box (52 px), and the stage
  leaves a touch on a pill's glass alone. MEASURED in the room: every button's own box is its own at all 25 points
  tried, and a real touch 2 px above LIGHT/DARK and 6 px below it both change the theme.

## The male base model

- **On the menu beside her, FEMALE and MALE** (Joshua, 2026-11-19: "Can we work on the male character now?... load the same
  skeleton, redraw the organs for a male, size the skeleton to fit the male model, get the sliders to work… minus the
  breasts"; of the two male files, "go with 2"). `public/models/male-base.glb`, made from `assets-archive/models/male-base-touched.glb`
  by `node scripts/male/maleSideLock.mjs` (the archive is not changed). `sarahLabTool.ts` `MALE_BASE_MODEL`, `isMaleModel`;
  the Body tab's FEMALE / MALE (`SARAH_LAB_ACTION.baseModel`); MODEL stays, hidden, for a probe. On screen: "Male Base Model".
- **HIS BONES ARE NAMED ONE ON FROM HERS** (MEASURED: his spine has one bone more -- Bone_001, Bone_005, Bone_004, Bone_003,
  Bone_002 to hers Bone_001, Bone_004, Bone_003, Bone_002 -- and every bone after it is one further on). The room finds his
  bones BY ROLE (`measureHuman`); what knew her bones by name is mapped (`maleRig.ts` `hisBone`, `herBone`; her arms' bones
  for her breath, `armShareOf`, by role now).
- **HIS ARMPITS AND SIDES** (a fault of his file: in T-POSE his back and sides stood in flaps up to his arms; Meshy gave his arm
  bones up to 0.79 of his side down to 14 cm under his armpit). `scripts/male/maleArmWeights.mjs` (her armpit script with his
  own arm numbers: thicker upper arm, `ARM_RADIUS_M` 0.075) and her side lock (`SIDE_LOCK`), his weights as 32-bit numbers.
  `tests/maleBase.test.ts`.
- **HIS BELLY** (`maleBelly.ts`; his: "maybe a max 100%", then "200% will be just doubled the size"): one smooth field in
  space on his rest shape, between the BOTTOM of his pubic bone and his breastbone's tip as the skeleton laid in him has them
  (his: "it should sit below the ribs"). An EGG (his: "more of an egg / oval shape, bottom a little bigger then the top";
  "blend all around the belly into the surrounding skin"): from his side fullest at 0.42 of the way up, soft at both ends
  (`bellyEgg`); from his front an oval a third narrower at his ribs than at his pubic bone, eased into his sides; its bottom
  edge a U along his groin. 6.75 cm forward at 100% (his drawn curve's 13.5 at 200%), the belly slider's %, to 200.
  Moves none of what his arms carry, and all of the skin low on his belly that his file half gives his thighs ("It's still
  squished at the bottom"). Taken off his own side photograph and then his drawing over the chart of it (neither kept): his
  profile is nearest her belly at 40% in shape and 45% in size. GAME TUNING: `MALE_BELLY`.
- **HIS NAVEL**: an innie as modelled; NAVEL · INNIE / HALF OUT / OUTIE (`maleOutie`) pushes its floor out to his skin and 4 mm
  past (an adult outie is mostly a small umbilical hernia: Cleveland Clinic). KEPT WITH HIS BODY since 2026-11-30
  (`SavedBody.maleNavel`, 0.5 or 1; an innie, hers and a save from before keep none: `maleNavelOf`; the game export's
  `body.navelOut`). A FAULT FOUND ON THE WAY: the book kept it and its reader (`sanitizeBook`'s `readBody`) dropped it --
  loaded, he was an innie; `navelKept` now (`tests/characterSaves.test.ts`, through an export and back). MEASURED in the
  room 2026-11-30 (software renderer, 1x): him at OUTIE saved, the page loaded again (she opens), his card pressed -- NAVEL ·
  OUTIE, pictured; the load report 'late' at 90 s (waiting for his hair alone), then 'done', ok, at 339 s (his crew cut on:
  his body file, its first compile and his hair across bodies; the other way, 96.6 s; a phone NOT MEASURED).
- **THE ONE SKELETON IN HIM** (her `sarah-skeleton.glb`, laid by `skeletonInV2.ts` through `bodyName`), HIS RIB CAGE SIZED TO
  HIM (`trunkShape`, `MALE_TRUNK_SHAPE_OF`): MEASURED with hers as laid, his breastbone 5 to 8 cm behind his skin and her ribs
  2.5 to 4.5 cm inside his sides; deepened 1.35 from the back of the ribs and widened 1.07 over his chest, his breastbone is 1 to
  3 cm under his skin. Her pelvis stays (NOT YET a male pelvis).
- A fault found switching models, fixed: three's `compileAsync` threw in a timer when a body was let go under it
  (`compileSafely`).
- **HIS SKIN'S FINE RELIEF** (Joshua, 2026-11-19, of his Local Texture Lab, `tools/`: "add better depth and detail"; of
  Galaxy Defender's skin made with it: "use the HTML directly to redo it… and also test on the male model"). That skin's
  maps (512 px) were made from a body's whole skin picture cut up by the lab's seamless blend -- pieces of a face, nipples, a
  navel -- and its height is those pieces' edges: not used. `scripts/skinDetail.mjs` makes a 1024 px seamless height map by
  the lab's own procedural maths and a pore layer (`public/models/skins/skin-detail-1024.png`); `skinDetail.ts` lays it
  TRIPLANAR on his rest place (his atlas's islands are every size), 6 cm a tile, 0.4 mm deep, as a bump over his normal map,
  its pits a little darker (`SKIN_DETAIL`: GAME TUNING; the probe's `skinDetail({ depthM, tileM, cavity })`). MEASURED in the
  room: front, close and back, on and off. HERS TOO (Joshua, 2026-11-19: "How does it look on the female model?"): laid on her
  rest place as her skin's program carries it (`vFabricPos`, `vFabricNrm`: nothing added to her vertex stage, which has
  every attribute a phone gives it), her skin's program put on her for it (`ensureSkinFabric`), and NONE OF IT UNDER HER
  PAINT (`fabricMatte`). MEASURED in the room: the painted bike shorts and crop tee at 100%, her side and her belly, on and off.
- **THE HYBRID, AS IT IS NOW** (Joshua, 2026-11-19: "Can you do a hybrid of yours and theirs, push, and then I can have it
  grab the latest update and grab your work to apply" -- "theirs" Galaxy Defender's agent's): two depths on bare skin, as
  one bump of the drawn normal (`skinDetail.ts`), none under paint:
  1. EACH BODY'S OWN SKIN PICTURE'S DEPTH, 0.5 mm (`SKIN_DETAIL.ownDepthM`): `node scripts/skinHeight.mjs --in <its EVEN
     skin> --out <height png>` -- the lab's Convert mode at its own defaults (`LAB_CONVERT`), its SEAMLESS blend OFF (it
     tears an atlas into patches), read at the body's UVs where its colour is (`sarah-v2-skin-height-2048.png`,
     `male-base-skin-height-2048.png`). Make it again whenever a body's skin picture changes;
  2. THE TILE, 0.3 mm (`depthM`; 0.4 alone): `scripts/skinDetail.mjs`'s seamless pores and creases, triplanar on the rest
     place, 6 cm a tile, its pits 18% darker (`cavity`).
  FOR ANOTHER GAME (TRADDOMIUM, Galaxy Defender, the Godot rebuild): take the two scripts, the tile, and these numbers; a
  body's own height map is made from ITS OWN skin picture (its own UV layout), never borrowed from another body's.
  PICTURED in the room: plain, its own picture alone, the tile alone, both -- her bare belly and her face.
  HALF OF IT ON A FACE (`SKIN_DETAIL.face` 0.5, eased in between 0.83 and 0.87 of the body's height in its rest place --
  BIOLOGICAL SHAPE: the base of the neck to the chin): close on her face both depths read as orange peel (pictured
  2026-11-19, Joshua: "Haha, yeah…"). MEASURED in the room after: her face and his close, her belly as it was.
- **HER ROUGHNESS EVEN, AND HER OPENING'S AREA GIVEN THE RELIEF** (Joshua, 2026-11-19: "the pelvis wasn't the same texture
  and looks weird like wearing a bikini seeing different textures around that area"). Her file's roughness map was baked
  with a bikini on her: MEASURED at her vertices, from her navel to her crotch 127.5 of 255, her thighs 97.7 (her colour
  map has the same tan line, which EVEN took out; her normal map is flat there as everywhere). `node scripts/evenSkin.mjs
  --rough public/models/skins/sarah-v2-skin-rough-2048.webp` evens it as her colour is (her skin 106.5, her details'
  steps kept), worn with every skin but ORIGINAL (`skinChoices.ts` `SKIN_EVEN_ROUGHNESS`, `applyRoughness`; the probe's
  `evenRough(on)`). And her opening's area and her skin drawn behind it (`vulvaMesh.ts`), which are her material without
  her skin's program, take the relief too (`setSkinDetail`). PICTURED in the room: before, her belly glossy over a matte
  groin; after, one sheen. `tests/skinDetail.test.ts`.
- His organs (a prostate, no womb or ovaries), the pregnancy controls hidden for him, and his EVEN skin are done.
- **HIS BODY WEARS HIS OWN SKIN, AND NOTHING OF HERS** (a fault Joshua found, 2026-11-21: "John shows pieces of her skin
  scattered over him: a brown speck under his left eye, a strip down his forehead, patches on his jaw and neck"). FACE's
  SKIN choices are pictures of HER body on her UVs; `applySkin` put the chosen one on him as he loaded while the room
  fetched his own even skin beside it, and whichever landed last was worn -- hers, at once, when she had been shown first
  (her fetched skin is kept for a body loaded again). Now `applySkin` gives a male body his own (`wearHisSkin`,
  `MALE_EVEN_SKIN`, fetched once and kept as `hisEven`; his file's own map until it lands, never one of hers), SKIN and
  UPLOAD SKIN are not offered on him, and her choice waits for her. MEASURED in the room (light skin, 1x; the probe's
  `skinChoice().src`, the picture's file): she opened in `sarah-v2-skin-even-2048.webp`; switched to him,
  `male-base-skin-even-2048.webp` at once and every second for 16 s; back to her, hers; to him again, his for 8 s.
  Pictured: his face and three-quarter, no piece of her skin.
- **HIS BUILD** (Joshua, 2026-11-19: "get the sliders to work… minus the breasts"): HEIGHT & PROPORTIONS work on him as on her
  (`prepareBuildRig` on his rest, his bones by role, his geometry's units told by his rest frame: `metresPerUnitOf` --
  taken as his geometry's height over 1.70 m first, his height read 1.56 m; now 1.70). WALK is his too. BELLY SHAPE and
  BREAST SHAPE are not shown for him (`shapeBoxes`: her bump's and her breasts' controls, which move nothing on him).
  MEASURED in the room: his height at 0, +20 and -20 cm with shoulders, waist, hips, upper arms and head moved with it;
  walking and squatting with a build on.
- HIS SQUAT, TRIED AND NOT TAKEN (2026-11-19): his groin's skin is his thighs' -- MEASURED on his file, in the band from 44
  to 54% of his height within 20 cm of his middle his two thighs carry 7,728 of its weight and his body's bones 968, and
  down his midline one point is his left thigh's and the next his right's. Each thigh's share solved smooth along his skin
  round each hip joint (a harmonic solve, held at his region's edge, down each thigh, and on his midline at nothing and
  then at half of what the two carry): standing and walking as before, and in SQUAT the seam down his crotch from his
  front, three-quarter and below the same as without it (held at nothing, a web between his thighs). The seam is the
  fold of his skin between thighs spread past 100 degrees, a SHAPE his weights can not undo: it wants a pose's own field
  as hers has (`hipTurn.ts`, her groin's normals), laid for him.
- **HIS GROIN SMOOTHED IN SQUAT** (`SarahLabScene.ts` `MALE_GROIN`, `keepMaleSquat`; the probe's `maleGroin(on)`): as her knees
  are (`birthNormals.ts` with a band: it needs no birth area of hers now), his posed skin round the point 7 cm under the middle
  of his hip joints is smoothed where it stands -- 150 passes, 0.7 of the way, all within 8 cm, none past 17 -- and laid as a
  shape field while he squats (worked out again when his shape changes). PICTURED in the room from his front, three-quarter
  and below, off and on (60 passes within 7 cm tried first: the pinch gone, a line left down his middle): one surface from
  thigh to thigh. LEFT: a soft line of shade down his middle; a white streak along his lower belly's left side from below,
  there without it too.
- **HIS BELLY IS HIS BODY'S IN SQUAT, AS HERS IS** (Joshua, 2026-11-20: "at max belly for the male squatting, his lower belly
  was squished"; `SarahLabScene.ts` `MALE_HOLD`, `maleHeld`, field `shape:maleHold`, laid by `keepMaleSquat` before his groin's
  smoothing; `hipTurn.ts` `createHipTurn`'s `opts`: his units and his numbers). His lower belly is up to half his thighs'
  in his file, so the hold takes points his thigh carries up to half of (`most` 0.5, none past 0.85 -- hers 0.12/0.22: at
  hers it held 2,000 points a side and left a torn edge across his belly), and by his belly's size from 0 to 50% (his
  file has none; at 100% unheld his belly was squashed flat). MEASURED in the room, SQUAT: 0% as before; 100% and 200%
  round over his thighs from his side and three-quarter, about 4,700 points held a side, 82 mm moved at the most at 200%.
  The probe's `maleHold(on, numbers)`. LEFT: a firm fold where the underside of a 200% belly meets his thighs.
- **HIS BELLY IS CARRIED BY HIS PELVIS, AND KEEPS ITS SIDE PROFILE IN SQUAT** (Joshua, 2026-11-20: "Is it possible for the
  male model to keep the same side profile of the belly from 0-200% while squatting? It still appears to be off and
  flatten the bottom"; `SarahLabScene.ts` `MALE_BELLY_CARRY`, `carryMaleBelly`). SUPERSEDES THE HOLD ABOVE, which is off
  (`maleHoldOn` false; the probe's `maleHold(true)` puts it back). Where his belly's own shape is (`maleBellyFoot`: what it
  moves him at 100%, none under 2 mm, all from 15 mm) his thighs' share of his skin is handed to his PELVIS bone, by his
  belly's size: none at 0% -- his file's weights exactly, as he has always been -- all from 50%; the skinWeight attribute
  is written again from his file's own copy whenever that share changes, in every pose. His groin's smoothing (MALE_GROIN)
  is kept off the same points by the same share: it smoothed the bulge's underside away. GAME TUNING.
  - WHAT WAS TRIED FIRST, MEASURED in the room (light skin, 1x), each taken out: the hold given the belly's footprint (his
    body's bones evened in from round it: a boxy belly with seams where one bone's share gave way to the next); the
    bulge alone carried by ONE turn, his belly's own (as good as none: the squash is where his skinning carries the skin
    UNDER the bulge, not how it turns the bulge); all of it by one rigid carry (his groin's skin pulled up into a sheet).
  - A FAULT FOUND ON THE WAY, in v0.9.64 as live: in SQUAT his hands rest on his hips, and at 100 and 200% the hold carried
    a piece of his flank up with them in a flap (his file gives his arm bones a share of his flank, and the hold evened
    it inward). Gone with the hold.
  - MEASURED in the room (light skin, 1x, his boxer briefs): SQUAT at 0, 50, 100 and 200% from his side and three-quarter
    -- round over his thighs, its underside curved as standing; standing and walking at 200%. `maleCarry(on)` switches it.
- **HIS CLOTHES: HIS OWN OUTFITS, PAINTED** (Joshua, 2026-11-20: "start on some clothing options for the male model"; the
  order he passed: his underwear first, so he never loads bare, then the painted basics, then the cloth tee, then cuts of
  his own). The outfit editor's paint is laid on him as on her (`SarahLabScene.ts`: his skin given an all-nothing
  `_cloth_cover`, the attribute the editor finds its body by; `wearPaint`'s `dressable`). SIX OUTFITS OF HIS
  (`sarahLabTool.ts` `BuiltInOutfit.his`, put after everything there was; `offeredOutfits(available, his)`: his on him
  and hers on her, and her OUTFIT never steps onto his): his boxer briefs (`HIS_DEFAULT_OUTFIT`: what he opens in), his
  trunks, a tee, a V-neck tee, a sleeveless shirt over athletic shorts, a long-sleeve shirt over compression tights, in
  `MALE_COLOURS`. Four templates of his (`paintTemplates.ts`): `trunks` (0.105 of his leg), `boxerBriefs` (0.17),
  `shortsMale` (0.32), `tightsMale`, all on `MALE_RISE` (0.1 / 0.14 / 0.18 of his trunk: under his navel in front,
  over his seat behind) with a 3.5 cm waistband; his tops are her drawn tops as they are. All GAME TUNING.
  - THREE FAULTS FOUND PUTTING THEM ON HIM, each fixed: (1) HER OPENING'S AREA WAS REBUILT ON HIM (`remakeVulva`; her birth
    shade and her cleft's and lips' fields too) and drawn over his own skin -- a patch on the inside of his right thigh and
    under his seat that no paint reached; it is hers alone now. (2) HE WAS READ FACING BACKWARD: `bodyRegions.mapBody` tells
    which way a body faces by its torso (a pregnant torso reaches further forward than back), and his seat and back reach
    further back: every drawn top's neck opening was laid on his back (a V-neck a crew in front) and a waistband's front
    and back were swapped. His facing is told by his feet now (`mapBody`'s `facing`: his toes reach further from his
    ankles than his heels). (3) HIS FILE GIVES HIS ARM BONES THE SIDE OF HIS CHEST under his armpit: a sleeveless shirt's
    armhole was bare there in a ragged patch. His arm's skin is what lies within `MALE_ARM_REACH` (8.5 cm) of his arm's
    bones (`mapBody`'s `armReach`); further, it is his torso's. Hers is told as it always was.
  - TRUE BRIEFS ARE NOT A RING ROUND HIS LEG: tried at 0.04 of his leg, the lower half of his seat was bare. MEASURED in the
    room (light skin, 1x): the six from his three-quarter and his back, his underwear from his front, side, back and below,
    the sleeveless from both sides. (His true briefs since 2026-11-30: "HIS TRUE BRIEFS", below.)
  - Their cards: `MALE=1 node scripts/bakeOutfitThumbs.mjs` (ONLY= his); his styles' pictures: `MALE=1
    ONLY=trunks,boxerBriefs,shortsMale,tightsMale,briefsMale node scripts/bakeStyleThumbs.mjs`.
- **HIS TRUE BRIEFS: A LEG OPENING SHAPED ROUND HIS THIGH** (Joshua, 2026-11-30: "work on the male model/clothing"; the order
  given 2026-11-20, his underwear first). `paintTemplates.ts` `briefsMale` ("Briefs"), the outfit `his briefs` (black, put
  after everything there was). A drawn bottom's legs end in a flat ring; a template may give its opening FOUR HEIGHTS instead
  (`CoverageParams.legOpen`: at the outside of his hip, his front, the inside of his thigh and his back, shares of his leg
  past `legEnd`), and its edge is the one smooth curve round his thigh through them (`bottomCut.legOpenOf`: `c0 + c1 cos t +
  s1 sin t + c2 cos 2t`, t his way round his thigh from its outside -- exact at the four). The way round is READ AT A PIXEL'S
  REST PLACE against each thigh's two sides at rest (`legSides`, the shader's `fabricLowOpenAt`): it is the skin's own. (A
  first build carried the sides by the thigh's bone and read them at the place before his bones posed it: right standing,
  not posed.) A template with none is as it was to the letter.
  - HOW FAR DOWN HIS THIGH IS READ ON HIS SKIN TOO (`legSides`' third plane, `legRestAlong`, the shader's
    `fabricLowRestAlong` at the waistband's place) -- BUT SQUATTING (`fabricMaterial.setFabricLowOnSkin`, the room's
    `LEG_ON_SKIN_NOT`). A FAULT FOUND IN v0.9.87, fixed: SEATED his briefs were gone but for the gusset's strip -- read down
    his thigh as posed, as a ring's hem is, an edge 1 to 5 cm from his hip joint turns with a thigh turned 90 degrees forward,
    and all of their front read past the leg's end (MEASURED in the room; his boxer briefs, a ring 6 cm down his thigh, whole).
    Squatting her groin's smoothing irons his crotch by 20 cm and more (below), and read on his skin the briefs stood torn
    there: squatting they are read as posed, clean, and reach down his thighs (as v0.9.87's). The probe's `legOnSkin(share)`.
  - HIS HEIGHTS (`BRIEF_AT`, GAME TUNING by eye in the room): outside -0.0125 (a centimetre over his hip joint), front 0.03,
    inside 0.13, back 0.12; its LEG LENGTH their mean. The inside at 0.0625 and 0.105 left a strip of his skin bare under his
    crotch (from below, and from behind a wedge between his cheeks); at 0.13 they run under it, front to back.
  - A GUSSET (`bottomCut.GUSSET`, `gussetAt`; `legOpen.gusset`, his 1.5 cm a side): a strip down his middle from his hip
    joints' height to 6 cm under them, eased out over 1 and 2 cm, that is cloth whatever his legs do -- a stride pulled the two
    legs' openings apart where they meet, a ragged notch of skin at the front of his crotch. To 12 cm it hung between his
    thighs as a tab; to 4 cm the notch was back; to 8 cm (2 cm a side) a small square tab under the front of his crotch at 2x
    and its corners ragged with his legs apart. The probe's `lowGusset(patch)` tries its numbers.
  - MEASURED in the room 2026-11-30 (light skin; 1x, 2x for his pictures): standing from his front, three-quarter, side, back,
    back three-quarter and below; SQUAT, LEGS APART, seated and three moments of a stride: one smooth line from his hip down
    the crease of his groin, under his crotch and under his seat. And after the two below, the same evening: standing,
    walking, seated (front and side), with his legs apart, squatting (front and three-quarter) and reclining (front and
    three-quarter), his briefs and his boxer briefs -- no error on the page.
  - NOT RIGHT YET: squatting the briefs reach down his thighs like short shorts, their edges a little wavy; RECLINING a small
    notch at the top of his crotch, on his briefs and his boxer briefs alike (the skin there, not the cut).
  - `tests/bottomCut.test.ts` ("a leg opening shaped round the thigh", "is cut where it lies on the skin").
- **HER GROIN'S SMOOTHING ON HIM, AS HIS DRAWN BOTTOMS WEAR IT** (a fault found 2026-11-30, fixed: the top edge of his drawn
  bottoms' waistband in teeth, about a centimetre, with his legs apart and squatting, and his briefs' leg openings wavy;
  Joshua: "go ahead and fix the issue that you saw"). Her birth poses' groin smoothing (birthNormals.ts) is laid on him in
  LEGS APART, SQUAT and RECLINE and seated: it irons the folds of his groin and thighs (off, his inner thighs stood in
  folds and dark creases -- pictured), and on the front of his lower belly, smooth skin already, it moved his points ALONG
  his skin by up to 13 mm with his legs apart and 38 squatting, each its own way (MEASURED: along his waistband's lines on
  his rest skin, 2.1, 1.6 and 0.8 mm off their own 3 cm running mean (p50) at 2, 4 and 6 cm over his hip joints with his
  legs apart, 3.1, 3.7 and 1.8 squatting; off, 0.1 to 0.2). His garments rode it. The room's `MALE_NORMALS_EVEN` has all of it:
  - OUT OF SQUAT ITS MOVE ALONG HIS SKIN IS EVENED (`fieldEven.ts` `evenAlongSkin`: 30 rounds, its move out of his skin as it
    was, a seam's copies one point) and his garments ride it: one line, and his briefs' leg openings, read on his skin, clean.
  - SQUATTING NOT: there it irons the fold at his crotch by sliding his skin 20 cm and more, and evened his crotch crumpled
    (pictured, his boxer briefs; its moves under 1.2 cm alone evened, dark slivers hung under it). Squatting his garments ride
    it under his hip joints, and over them its slide is taken off their look-up as his shapes' is (`MALE_NORMALS_RIDE`:
    all ridden 0.75 cm over his hip joints and under, none 2 cm over and higher).
  - TRIED FIRST AND TAKEN OUT: its slide taken off all round (the slip round his crotch 23 mm with his legs apart and 117
    squatting; the briefs' leg openings torn and cut far into his groin); taken off over his hip joints alone in every pose
    (the leg openings as torn); her smoothing off on him (his creases).
  - Her own is as it was (`GROIN_RIDE`). The probe's `maleNormalsEven(rounds)`. `tests/fieldEven.test.ts`,
    `tests/maleGroinEven.test.ts`. NOT RIGHT YET: his crotch squatting wants a smoothing of his own.
- **HIS GROIN'S FIELDS ARE HIS POSE'S, AS HIS DRAWN BOTTOMS READ THEM** (a fault found 2026-11-30 putting his briefs on him,
  fixed: `POSE_SHAPE_FIELDS` has `shape:maleGroin` and `shape:maleHold`, and her birth poses' groin smoothing is ridden all
  round him -- `GROIN_RIDE` is hers). Their slide was read as his shape's: the waistband's slip 149 mm squatting and 14.5 mm
  with his legs apart, 2.2 standing (MEASURED, `paintLowState().slip.longest`), now 2.2 in every pose. Most of it round his
  crotch, under the cloth: nothing of it was seen in the pictures. A WRONG READING OF MINE FIRST, told to him and taken back:
  a bare back seen in SQUAT from behind and above is his lower back over his waistband, his seat facing the floor.
  `tests/poseFieldsMale.test.ts`.
- **HIS CLOTH TEE** (Joshua, 2026-11-20: "we should focus on his cloth tee now"). The procedural tee (`garment/`) DRAFTED ON
  HIM: `bodyInput.ts` `rigOf` (his joints by role, his arm bones every bone from a shoulder down, his geometry's metres as
  they are: `bindScale` 1, no offset) in place of her `SARAH_V2_RIG`; `RoomGarment`'s `rig`, `detailPoints: null` (her
  navel and nipples' detail points are hers) and `fabricScale` (his weave laid in metres, as hers is: `1 / M`, or the
  jersey drew in blotches). Its material is `shirtSpandexLite`, so the outfit editor's fabrics, colours and a picture of
  his own reach it. Three outfits of his, put after his six (`sarahLabTool.ts`): `his cloth tee`, `his cloth V-neck tee`
  and `his cloth long-sleeve tee + athletic shorts`, each at LENGTH 17 (the drafted hem, her hip's, is at his mid-thigh:
  his widest girth is low -- at 12 a gap of skin over his shorts' waistband), fetching nothing. GAME TUNING.
  - TWO WRONG STEPS OF MINE ON THE WAY: `unitsPerMetre` must be the room's (M, world cm): at 1 the tee closed to a ring;
    and a HALF TURN I gave his body on the way in, thinking her rest frame faces -z -- `measure.ts` reads her front as
    the LARGEST z, as his faces: turned, the V-neck was on his back. Taken out.
  - MEASURED in the room (light skin, 1x): the three from his three-quarter and his back, the crew from his side; hem
    86 to 87 cm from the floor, over his shorts' waistband; no error on the page.
  - NOT DONE: his tee in his poses (squat, seated, walking) looked at; its sleeves stand a little off his arms (the
    draft's ease is hers); a cuff's edge at the long sleeve's wrist.
- **HIS NIPPLES AND NAVEL ARE FOUND WHERE THEY ARE** (a fault found 2026-11-29, fixed in v0.9.83): BREAST and NAVEL DETAIL
  soften a nipple and the navel under paint where `bodyDetail.ts` finds them, and on him it found a point of each pec 4 to 5
  cm in from his nipple and 2 cm under it (his nipples are lower on his trunk than `NIPPLE_WINDOW` looks, 0.55 of it), and
  his navel 14 cm over it, between his upper abs (the deepest dip down his belly's middle) -- his nipples showed whole
  through a painted shirt. Now his nipples are each side's strongest bump over the plane of the skin round it, on skin
  facing his front (`nippleWay` 'ring', `NIPPLE_RING`; by the ring alone it found the fold in front of each armpit), and
  his navel is the floor of its hollow as `MALE_BELLY` has it (the room's `navelHint`). MEASURED in the room: his nipples
  at (0.1205, 1.2379, 0.1035) and (-0.1054, 1.2366, 0.1032) m, his navel at (0.0087, 1.0437, 0.1132); his painted tee
  pictured, his nipples softened. Hers are found as before. `tests/nippleRing.test.ts`.
- NOT DONE: his own pelvis bone; loose shorts and trousers;
  RECLINE floats (her bed is not drawn either).
- After anything changes him: `tests/maleBase.test.ts`, `tests/maleBelly.test.ts`, `tests/sarahBase.test.ts`; then the room:
  MALE, his belly at 0, 100 and 200% from his side and front, T-POSE from his back, X-RAY from his side.

## His head: face, eyes, facial hair and hair

- **HIS FACE IS HERS DRAWN THROUGH A FRAME FITTED TO HIS** (Joshua, 2026-11-21: "Let's work on hair, face, and eye options for
  the male model now"). The face layer (`faceRig.ts`) is numbers measured on her sculpt in her rest metres; a body's face is a
  `FaceSpec`: a FRAME taking its geometry into her rest metres (`rest = scale · turnX(pitch) · position + offset`, a turn about
  x alone, the jaw's own axis, so the jaw turns the same in both) and brows, lashes, lips and defaults of its own. HER
  PROGRAM'S TEXT IS AS IT WAS TO THE LETTER (`HER_FACE`; the lines are built by `shaderFor(spec)`, its key `|face-rig-v3`);
  his is another program (`|face-rig-v3-male`).
  - HIS FRAME, MEASURED 2026-11-21 (`maleFace.ts` `MALE_FACE_FIT`): her face, brow to chin, nose to ears, fitted onto his by
    an iterative closest-point fit allowing a scale, a turn about x and a carry: `his = 1.0234 · turnX(-4.35°) · hers +
    (0.0096, -0.0225, 0.1978)`, half her points within 1.41 mm of his skin; his nose's tip, not fitted to, falls 2.0 mm from
    hers. Her eyes' centres fall in his sockets, her lips' seam on his. His head bone is `Bone_017`.
  - HIS BROWS, LASHES AND LIPS (GAME TUNING by eye): brows lower and flatter, fuller, a squarer head, dark brown; lashes
    shorter, no flick; lips their own colour nearer his skin's, his upper lip a little thinner. Eyes, their colours, blinking,
    looking, the mouth's inside and the jaw are hers as they are.
  - HIS FACE'S SHAPES: the same sliders and face types, laid through his frame (`faceShapeFields.ts` `headPoints`, `faceFieldOn`'s
    `frame`: a move and a normal's turn taken back out by the frame's turn).
- **HIS FACIAL HAIR** (his answer to stubble, a short beard, a full beard, a mustache and a goatee: "All sounds good"):
  `FaceSpec.beard` (`BeardDesign`, `maleFace.ts` `BEARD`), PAINTED IN THE FACE LAYER as the brows are, so it rides his jaw, his
  face's shapes and his skin. Its AREA is lines MEASURED on his face in her rest metres (the underside of his chin at y 1.478,
  his jaw's angle (0.060, 1.526, -0.066), the front of his ear z -0.087 to -0.099) -- a cheek line, a back edge in front of his
  ear, a neckline plane, the upper lip and the chin -- its edges wavered by a smooth noise; its HAIRS short strokes in a chart of
  his lower face (a sphere's angles about a point inside his jaw), growing down it, a mustache's leaning out from his philtrum,
  over a fill broken into grain (stubble's most). Six kinds (`BEARD_STYLE_IDS`: none, stubble, short, full, mustache, goatee),
  a THICKNESS and a COLOUR (null: his brows', which follow his hair's). A face with no design (hers) has none of it in its
  program. GAME TUNING but where MEASURED. NOT DONE: no volume (a full beard is painted, not a shell: from his side his jaw's
  outline is his skin's).
- **HIS HEAD IS HIS OWN LOOK**: `headLook.ts` `HEAD_DEFAULT_MALE` (a crew cut in a dark brown '#3b2a20', clean-shaven); the
  room keeps a head for each body (`headForBody`): switching body shows that body's head. A look's `beard` is kept only when
  there is some; a save of his untouched head writes nothing (`savedHead(head, male)`, `headOf(body, male)`), and a colour a
  save names -- even null, the toolkit's copper -- is what was chosen. The FACE tab (`headPanel.ts`) shows FACIAL HAIR where the
  face has a design for it (`hooks.beard`), his hairstyles (`hooks.styles`), RESET HEAD to his own head (`hooks.own`), and its
  lines say "his" (`hooks.male`).
- **HIS MUSTACHE IS A CRESCENT, HIS GOATEE'S CHIN TAPERS** (`BeardDesign.mustache.corner`, `chin.topHalfWidth`): square,
  each read as a block stuck on his face (pictured in the room 2026-11-21). The mustache's top comes down from 2.5 cm
  under his nose to 6 mm over its bottom at its ends, from 0.3 of its half-width out; the chin patch is 3.2 cm wide under
  his lower lip and 5.4 cm at its foot, over 2.2 cm of height. GAME TUNING.
- **HIS HAIRSTYLES** (his: "keep the variety"): built by the hair toolkit ON HIS HEAD (`--body male`: `scripts/hair/head.mjs`
  `BODIES.male`, his head read into her rest metres by his face's frame, so a style is drawn in one frame for either head; the
  file written back into his geometry and onto his skeleton). `hairStyles.ts` `MALE_HAIR_STYLES`: six men's cuts (crew, buzz,
  side part, slicked back, curly top, man bun) and her six as he wears them, each `models/hair/male/<id>.glb` and its light
  twin. Her six's files are byte for byte as they were (a style chooses his numbers by `kit.head.body.id`).
  - A MAN'S HAIRLINE COVERS HIS TEMPLE AND COMES DOWN AS A SIDEBURN (the first cuts ran in one diagonal from his forehead to
    behind his ear: a bare temple, read as receded). Each cut's hairline goes back about 1.2 cm from his forehead's corner,
    straight down in front of his ear to a sideburn about 1.2 cm wide to mid-ear (y 1.565), AHEAD of his ear's front (z
    -0.087 to -0.099; up it at z -0.088 to -0.090 -- further back, the cap lay up to 0.86 mm under the root of his ear,
    MEASURED by `fit.mjs --body male`), over the ear and down behind it to his nape. `buzz.mjs` `MALE_HAIRLINE` (the crew's
    too), `side-part.mjs` `HIS_HAIRLINE` (the slicked back's), `curly-top.mjs` `CURLY_HAIRLINE`, `man-bun.mjs`
    `MALE_HAIRLINE`, `ponytail.mjs` `HIS_HAIRLINE` (her five others' on him). GAME TUNING on his MEASURED landmarks.
  - THE CAP MUST REACH WHAT THE HAIRLINE KEEPS: the hairline is a mask on the cap, and the cap is a grid round its gather out
    to `phiMax`; at 2.75 the curly top's grid stopped above his temples and its new hairline kept nothing there (3.13 now,
    as the side part's).
  - A HAIRLINE CUT ALONG A CURVE, NOT A STAIRCASE: the kit's alpha fades over about 5 mm of hairline distance, one cell of
    the cap, so the alpha test cut along the cells. His cuts scale the frame's `hairMask` (buzz and crew `softEdge` 0.5 and
    0.25 light; the side part and slicked back 0.4 and 0.2, divided by the line's slope where it runs upright): about 2.5
    cells, the line where it was. The kit is as it was, so hers are.
  - HER SIX ON HIM (`ponytail.mjs` `onHim`): each of her fixed points moved out or in from the head's upright axis by how
    much further out his surface is than hers, a table MEASURED on both bodies' files every 30 degrees and 3 cm of height
    (his back of head about 2 cm shallower, his neck thicker, his upper back further back). The ponytail's and the braid's
    fall come 2.2 cm in at his nape (none from 1.40 m down: brought in there, the tail lay up to 5.8 mm under his upper
    back); the long loose hair's falls lie on his shoulders (at her reach they stood off them like wings); the bob's crown
    rounded over his head (it peaked). THE WAVY PONYTAIL FALLS DOWN HIS BACK (her way, over his shoulder, his wider and
    higher shoulder stood it off him in a slab, its locks apart, and from behind it stuck out sideways: pictured in the
    room) -- its tail's own path for him, side [1, 0, 0], no transport.
  - MEASURED off the room 2026-11-21 (`fit.mjs --body male`, each of the 24 files at its longest and shortest): none of it
    under his skin but one point of the side part's cap at his right ear's front, 0.50 mm, at the alpha cutoff. Triangles:
    the man bun 29,312 (its coils' and combed locks' segments cut to stay under 30,000), the curly top 18,720 in curls.
  - His twelve full files are fetched ahead (12.3 MB), his light twins not (`keepList.ts` `NOT_AHEAD`, `male/` in the rule).
  - MEASURED in the room 2026-11-21 (light skin, 1x, no error on the page): each of the twelve on him from his
    three-quarter and his back, the crew from four sides, each style pictured only once the room says it is worn
    (`face` probe: `hair.worn` its id, not `loading` -- a picture taken a few seconds after a style is asked for shows
    the one before it); the five kinds of facial hair; the SQUARE face with a short beard and the side part from his
    front, three-quarter and side.
  - NOT DONE, AND NAMED: the man bun's bun is a smooth ball from behind and its sides' combed locks barely show; the side
    part's fringe stands in a few spikes from his side; a few dark pixels at his ear's outer edge in the buzz and crew from
    his front; the light files' hairlines step more than the full ones'; the bob on him is a little lumpy at its front.
- After anything changes his head: `tests/maleHead.test.ts`, `tests/faceRig.test.ts`, `tests/faceShapeFields.test.ts`,
  `tests/headLook.test.ts`, `tests/headPanel.test.ts`, `tests/hairStyles.test.ts`; then the room: MALE, his face from his front,
  three-quarter and side, each kind of facial hair, a face type, a hairstyle of each kind.

## A face's details, and a picture over the skin

- **FIVE THINGS FOR GDM'S MARY AND JOHN FISHER** (Joshua, 2026-11-22: "1. Freckles / skin marks in the face layer: amount,
  colour, size, area (nose, cheeks, forehead, shoulders). 2. Two-tone iris (inner ring colour + outer colour) for hazel eyes.
  3. Brow shape per character (arch height, straightness), not only colour and thickness. 4. Deeper face realism: eyelid
  crease, deep-set eyes, smile lines, philtrum; or per-character head morphs. 5. A per-character skin overlay picture (UV
  decal) saved with the character, for face detail"; his reference pictures, AI-made, are on the `claude-reference` branch,
  `faces/`: "Keep in your branch, main doesn't need it"). For her and for him, each kept with the character (`headLook.ts`:
  `eyes.inner`, `eyes.innerSize`, `brows.arch / straight / tilt / thick`, `marks`, `detail`, `overlay`; each kept only where
  it is not as before, so a save of an older look is the text it was).
- **THE FACE LAYER DRAWS THEM ONLY IN A PROGRAM THAT HAS THEM** (`faceRig.ts` `faceNeedsDetails`, `shaderFor(spec, x)`): her
  program and his are the text they were (`tests/maleHead.test.ts` holds hers to the letter) until a look asks for a detail;
  then the material's program with the details goes on, once (its key ends `-details`), and later changes are uniforms.
  - FRECKLES (`FACE_MARKS`): spots in her rest metres, a jittered point in a 3D grid of cells a disc where her skin passes
    near it (the depth it is crossed at sizes it: no two alike), two layers, clustered by a noise; their AREAS soft
    ellipsoids MEASURED on her skin (nose, both cheeks, forehead) and a band over her shoulders. Far off, a pixel wider than
    a freckle lays the tone they average to. NEVER OVER HER PAINT: the fabric's program's `fabricMatte` says where paint
    covers her; it goes in by its own patch, so the face's lines say `FACE_PAINT_COVER` and a last step on the material
    (`finishDetails`) puts the name in -- the room lays the fabric's program on her before it asks for the details (`faceFrame`).
  - TWO-TONE IRIS: the inner ring's colour (`irisInner`) laid round the pupil as it is, the base then the OUTER colour itself
    (not the palette's solved base); INNER RING SIZE moves where it gives way (`FACE_IRIS_SPLIT`, 0.5 her own).
  - BROW SHAPE (`FACE_BROW_SHAPE`): ARCH lifts its arch (head kept, tail keeping 0.3), STRAIGHT draws it to the line from its
    head to its tail, TILT lifts its tail, THICKNESS. The CPU mirrors (`faceBrowLine`, `faceIrisColour`) agree.
  - FACE DETAIL (`FACE_DETAIL`), painted as a warm shade: EYELID CREASE over each upper lid; SMILE LINES from the nose's wing
    past the mouth's corner (MEASURED: the wing |x| 0.018 at 1.546); PHILTRUM, two ridges under the nose (MEASURED: her
    philtrum is short, 1.534 to 1.528); DEEP-SET EYES is a FACE SHAPE slider (`faceShapes.ts` `eyeDepth`, max 3.4 mm: her
    eyes back, her brow ridge forward) whose number lays the socket's shade too; the FACE tab shows it in FACE DETAIL.
- **SKIN PICTURE** (`SarahLabScene.ts` `layOverlay`, `drawOverlay`): a picture of his own laid over the skin worn, in its
  layout, AMOUNT of it, on a copy of that skin drawn on a canvas -- her skin's program reads no further picture (a phone has
  13 of its 16 at her skin's fragment stage). Kept on the device at up to 2048 a side (`pictureStore.ts` `OVERLAY_MAX`) by its
  id; an exported character takes it in the zip (`picturesUsed`; an import takes up to 16 MB a picture). TEMPLATE saves the
  skin worn with its layout's triangles drawn on it, to paint over. His is laid on his skin, in his layout.
- MEASURED in the room 2026-11-22 (light skin; 1x, the pictures for Joshua at 2x; no error on the page): a Mary look on her
  (green eyes with a gold inner ring, arched brows, freckles on her nose, cheeks and shoulders, crease, smile lines,
  philtrum) from her front, three-quarter and close on an eye and on her cheek; a John look on him (blue-grey eyes with a
  grey inner ring, straight heavy brows, DEEP-SET 60%, crease, smile lines, philtrum, stubble) the same. Her freckled
  shoulders under the painted scoop-neck tee: none on the paint, to its edge. A test picture (blue dots) uploaded through
  the panel's own file input: laid over her skin in its layout, under her painted top, at 30% fainter; TEMPLATE saved
  `skin-template-female-2048.png` (100 s on the build machine's software renderer: NOT MEASURED on a phone).
  FOUND: HER SKIN'S LAYOUT IS CUT INTO HUNDREDS OF SMALL ISLANDS (Meshy's unwrap; her face in several), so a SKIN PICTURE
  is for a picture made by a tool that paints onto the model or bakes into its layout -- painted by hand on the template it
  is hard to line up. A picture of a face laid on from the front (projected) would be the hand-painted way: NOT BUILT, told.
  First builds, pictured and changed the same evening: freckles in a 3D grid (too few, too alike); the details' shades a
  tenth of what they are now (not to be seen); the smile line a hairline 0.7 mm wide running past the mouth to the jaw.
- After anything changes them: `tests/faceDetails.test.ts`, `tests/headPanelDetails.test.ts`, `tests/faceRig.test.ts`,
  `tests/maleHead.test.ts`, `tests/faceShapes.test.ts`, `tests/headLook.test.ts`; then the room: a Mary look on her and a John
  look on him from the front, three-quarter and close on an eye, her shoulders under a top.

## The bake room and the work preview

- **HIS DEVICE RUNS THE ROOM'S CHECKS** (Joshua, 2026-12-02: "Add a test bake room, you do your work and I open the
  ?=bakeroom… view it a lot faster, share issues… comment issues in the file I share back with you… maybe the export
  could take a snapshot, comment and place in a ZIP?"; "Yeah, go ahead and set it up… and share the link"). A frame of
  her is 9 to 14 s on the build machine and a fraction of one on his phone or laptop. `?bakeroom` (`bakeRoom.ts`, mounted
  by `main.ts`) puts a BAKE ROOM panel over the room, which hands it the probe's hooks (`__sarahLabCloth`, and nothing
  else of a probe's): GAME FILES (9K or 20K: worn, EXPORT DRESSED, every file read back, the files drawn beside her, two
  pictures), WALK + SWING (her walk, the files following her live and their cloth swinging, `gameFilesLive`; frames a
  second; five pictures), POSES (each `pose:` clip of the body's file played against her in the pose, a picture each),
  OPENING (bare: exported again, her opening's shapes read back at 12, 25, 50 and 100%; her outfit put back), SNAPSHOT,
  FILES LIVE, HIDE FILES, STOP. He taps a picture to pin a numbered note. SAVE REPORT / SHARE REPORT hands back
  `bake-report-<time>.zip` (`bakeReport.ts`, `ccbs-bake-report` v1): `report.json` (the build and its address, his device
  and GPU, each check's steps and how long each took, what each read, his notes, the page's errors), `snapshots/NN-*.jpg`
  with his pins drawn, and `files/` the exported game files if he ticks it. READ IT FIRST FOR THE TIMINGS: they are a real
  device's, where these notes say NOT MEASURED.
- **THE WORK PREVIEW** (`.github/workflows/deploy.yml`): whenever the site is published -- a push to `main`, or the
  workflow run by hand on `main` (`gh workflow run deploy.yml --ref main`; a run by hand skips the tests, `main` having
  been tested on its push) -- `claude-work` as it stands is built with `CCBS_PREVIEW=1` into the site's `/work/`:
  capflyingfun.github.io/Custom-Character-Builder-System/work/?bakeroom, opened from the live site by SETTINGS' last card,
  DEV › DEV BAKE ROOM (Joshua, 2026-12-02: "adding a link in main to your branch… under settings at the way bottom like
  'DEV Bake Room'"; `settingsPanel.ts` `devBakeRoomUrl`, on `main` since that day). Its build registers no worker (`main.ts`: the
  site's own, one folder up, keeps the site, and a second would share its cache store) and its title says WORK PREVIEW.
  A run by hand is a deploy: his rule of a deploy done and 5 minutes between pushes holds for it.
- **ITS PICTURES ARE OF THE STAGE, AS HE SEES HER; IT MINIMIZES; A CHECK SHOWS ITS CLOCK** (Joshua, 2026-12-02, the first
  time he opened it on his phone: "the camera was too low and the tab window wasn't minimize to adjust it… Would be nice to
  have a minimize option"; "Is there a timer when I start"). A picture was a square from the canvas's middle (`centreCrop`);
  on a phone held upright the room draws her above its controls (`frame`'s view offset), so it was cut low. Now a picture
  is the stage's part of the canvas (the room's `stageShare`, kept by `frame`; `snapshot.ts` `regionRect`, ShotOptions
  `region`; the `picture` hook's `inStage`), at most 1024 on its longer side, and a check's view is fitted to the stage's
  shape (`aim`). MINIMIZE ▴ in its header (or the pill) folds the panel away and a 📷 SNAPSHOT floats under the pill;
  while a check runs its time and step are in the panel and on the pill each second (`bakeReport.ts` `clock`). MEASURED
  in the room as a phone (430 x 932, touch): the stage 6% to 46% down the canvas, the floating SNAPSHOT 430 x 371 of her
  whole as on screen (pictured); GAME FILES' clock 0:06 and 0:12 on the pill, then STOP.
- **CASES, AND RUN ALL: HIS DEVICE RENDERS THE LEAD'S BATCHES** (Joshua, 2026-12-03: "could you basically set up a script in
  your DEV room that will automatically run each one after the other so I can view and render myself?… not sure if you can do
  batches as well"; of the lead's batches, an hour and more on the build machine: "can take me less than a minute").
  `bakeCases.ts` (pure): a CASE is an outfit by name (`wearOutfitNamed`: those off the menu too), her belly, a pose
  (standing, seated, or moments of her walk), probe hooks to set, readings to take and pictures (a label and a view each);
  the bake room runs a list of them one after another (`casesCheck`: dressed with the clock running until her clothes are
  tailored and cut, then the clock held, her cloth laid afresh by T-POSE and STAND, posed, read, pictured; her outfit, belly
  and the hooks put back after). SKIRTS is `SKIRT_CASES`; RUN ALL runs every check that is not parked, one after another,
  STOP ending the batch. A NEW PIECE OF WORK ADDS ITS CASES THERE and he runs them from the work preview: the report's
  readings and pictures are what the lead reads back. `skirtThroughTee` reads the skirt against a cloth tee over it.
  A case may name its BASE MODEL (`body`: the room's FEMALE / MALE pressed and waited for by the status line's
  `data-model`, and the body before put back after). STAND leaves her arms where T-POSE put them: a case that wants them down
  says `armsDown` (or `sitArmsDown`). HEMS · HER TOPS 1–8, 9–16 and HIS TOPS (`HEM_CASES_A`, `_B`, `_HIS`; Joshua,
  2026-12-16, of the hem band checked on the henley alone: "Check the rest"): each painted top with a LENGTH at 0, 100 and
  200% standing and seated at 100%, close on its hem (`HEM_VIEWS`); the sleeveless shirt and the 3/4 sleeve, which no outfit
  wears, put on by `paintWear`. `tests/hemCases.test.ts`.
- After anything changes them: `tests/bakeReport.test.ts`; then the room at `?bakeroom` (`QUERY='?bakeroom'` for
  `scripts/room/room.mjs`): a check run by its button, a picture pinned, SAVE REPORT unzipped.

## Running smoother: one model, a live DETAIL

- **THE ROOM IS MADE FASTER ON ONE MODEL, AS HIS GAMES DRAW IT** (Joshua, 2026-12-02: "maybe you can looks at GDM and
  Anthill Airways to see what they did, and apply the same in room to run smoother but keeping max detail when close"; of
  the order put to him -- a check on his phone first, then her shapes locked in, then DETAIL with AUTO -- "Yeah, looks
  good!"). Three steps:
  1. THE PERFORMANCE CHECK (done, below): what slows the room on his phone, before anything is built.
  2. LOCK-IN (NOT BEGUN): her shapes summed into her points once she has rested (GDM `heroine/fast/shapedBody.ts`), her
     motion's shapes, her breath and her springs live.
  3. DETAIL (NOT BEGUN): lighter triangle lists over her same points (GDM `detailWorker.ts`, `detailLevels.ts`,
     `otherDetail.ts`, `autoDetail.ts`, `fastHeroine.ts`; GDM's CLAUDE.md "STAY SHARP", "iPHONE AUDIT", "MEMORY"), with
     AUTO by her height on screen and the frame rate. WHAT GDM LEARNED, his summary of 2026-12-02: (1) the lightening in a
     web worker (meshoptimizer's `simplifyWithAttributes`), never on the main thread; (2) her head and face, bust, belly
     and navel, hands and arms LOCKED at 100% while the rest is lightened (at 1% her face and belly looked bad, her fingers
     round a bar wrong, an arm "flat like a pancake"); (3) a part can have its own percent, lightened in passes -- the
     band of her shoulders and neck at 60% near and 30% far (under 30% the top of each shoulder folds into a slab with a
     hard corner); (4) two sets of levels, the sharp one within 12 m of the camera and the plain one past 12.5 (the gap
     stops flicker); (5) MEMORY, what closed the page on his iPhone: no level may carry her shapes (a lighter LIST over
     her same points carries none), a level made only when wanted, the last 3 and 100% kept, a level she has left let go;
     (6) AUTO follows the frame rate, a second character a level at a time by distance, never a snap.
- **THE PERFORMANCE CHECK** (the bake room's PERFORMANCE; `perfCheck.ts`, pure; the room's `perfInfo`, `perfShapes`,
  `perfDetail`, `perfHide`; `lighterSkin.ts`). The page's loop (main.ts, only with `?bakeroom`) keeps each frame's time
  (`FrameTimes`): the whole frame, the room's JavaScript (`scene.update`), the handing of it to the graphics (`render`'s CPU
  side) and what three drew. The check takes her as he has set her up and his view, takes a picture, then reads 5 s
  standing and 5 s walking; at the screen's top speed (`screenCap`: the nearest screen rate to its fastest frames; none
  read from under 20 frames) the room is drawn 4 times a frame, then 8 (`extraDraws`), so a saving can show. Then each try
  is switched on for 4 s between two readings of her as she was (`gainOf`: against their mean, a phone warming is not a
  try's doing), and put back:
  - SCREEN AT 1× (`setPixelRatio`, by the page's hook);
  - SHAPES LOCKED IN: every shape of hers but her motion's (`PERF_LIVE_SHAPES`) at nothing each frame after the room lays
    them -- three's shader fetches no shape at nothing, so the graphics chip does as with them baked; she shows her body
    file's own shape while it is on (her weights kept and put back exactly);
  - DETAIL 50% and 25%: her skin drawn by a lighter list over her same points (meshoptimizer's `simplify`, plain, nothing
    kept sharp: a measurement of the triangles' cost, not a look), her list put back; `allIndices` set first if nothing had;
  - HAIR OFF; HER HIDDEN (what the rest of the room costs: the most anything done to her could buy).
  `perfVerdict` says it in a few lines, shown in the panel and kept in the report with every reading.
  MEASURED in the room 2026-12-02 (software renderer, 900 x 900 at 1x, the room as it opens): it runs through and puts
  everything back -- her 139,335 triangles, her one shape on (of 20 on her skin; 80 held off over her skin, her clothes and
  hair), her hair; no error on the page; the check 4:06 there. Her skin at 50% 69,662 triangles, at 25% 34,832 (made in
  5.3 to 15.9 s on the build machine's main thread); PICTURED at 25% from the room's view: to the eye her as she is. Her
  skin has 115,710 points. Its frame-rate numbers there mean nothing (a frame is seconds): HIS DEVICE'S REPORT IS THE
  MEASUREMENT.
- After anything changes it: `tests/perfCheck.test.ts`, `tests/lighterSkin.test.ts`, `tests/bakeReport.test.ts`; then the
  room at `?bakeroom`: PERFORMANCE run through, and `perfInfo()` the same after as before.

## A room opened and closed in code is let go

- **POCKETFORGE OPENS A HIDDEN ROOM FOR EACH LIVE BODY, BAKE AND LIVE CHARACTER, AND DISPOSES IT** (its agent, relayed by
  Joshua, 2026-12-02: two leaks, "about 285 MB kept per room; four opens and disposes went from 184 MB to 1.3 GB and
  crashed my iPhone"). Fixed on `claude-work`:
  - `SarahLabScene.dispose()` lets go of every panel that listens on the page -- the pose builder's was never disposed
    (`builderPanel`; the head's, the tee's and the skirt's were) -- and of what the room hangs outside itself
    (`letGoOnClose`): each typed value's look-up list, which sits on the page's own body (valueLookup.ts: nine a room,
    left behind, their rows' clicks closing over the room), and the device's watcher (`SarahLabHooks.device.watch` may
    hand back a way to stop; onDevice.ts's does); the studio's ResizeObserver; two timers.
  - A top's frame has no accessor of its own (`topCut.ts` `frameReach`, a WeakMap beside the frame). It was
    `Object.defineProperty(frame, 'reach', { get })`: the browser keeps the first accessor in the hidden class later frames
    share, and through it the first room's fabric panel (their heap snapshot: Map -> DescriptorArray -> AccessorPair ->
    get -> armSkin -> the fabric panel's hooks), some 300 MB for the page's life. LAY NO ACCESSOR ON AN OBJECT AFTER IT
    IS MADE (`Object.defineProperty` with `get`) where the getter closes over a room.
- `node scripts/room/leak.mjs [rounds]` (OUT=<dir>; SNAPSHOT=1 a heap snapshot after): the dev server's
  `scripts/room/leakRoom.html` opens a room in code on its own renderer, draws it until she is shown, disposes it, takes
  it off the page, collects the garbage and reads what is left -- each closed room's scene, its own object and its
  controls by WeakRef, the page's listeners on `document` and `window` (Playwright's own are among them), what is left on
  the page's body, the heap. MEASURED 2026-12-02 (software renderer, 600 x 600): BEFORE, each closed room kept whole
  (JS heap 19 MB at the start, 93 after one room closed, 152 after two; ArrayBuffers 20.5, 269, 513 MB), two page
  listeners and nine look-up lists left a room; AFTER, six rooms opened and closed, none kept, no listener or list left,
  the heap after each 30.2, 31.7, 33.0, 33.4, 33.5, 34.0 MB (levelling: the first room's compiled code and the modules'
  own caches) and ArrayBuffers 24.5 MB every time (405 MB with a room open). A phone NOT MEASURED: PocketForge's to say.
- MEASURED BY GDM 2026-12-03 on 8f9e511 (its own copy of the game, Chrome, built; her hidden live body switched off and on
  4 times, GDM's own listener safety net OFF): memory with the room closed 257, 261, 261, 262 MB, the page's pointerup /
  pointercancel listeners back to 0 each time; on v0.9.79 the same way 540 then 854 MB, 1 then 2 listeners left, some
  300 MB kept a room. An iPhone NOT MEASURED.
- **A GAME THAT BUNDLES THE ROOM NEEDS `meshoptimizer`** (^1.3.0, the builder's own dependency): the room imports it
  (`meshoptimizer/simplifier` in `lighterSkin.ts`, the PERFORMANCE check's; `meshoptimizer` for the game files' shoes),
  and DETAIL will (GDM's `detailWorker.ts` does already). Both are loaded only when used, but a bundler resolves them as it
  builds: GDM aliased the two names to v1.3.0; added to the game's own package.json does the same.
- `tests/roomLetsGo.test.ts`: every panel class that listens on the page is disposed in `dispose()`, every look-up list is
  let go, the pose builder takes off what it put on the page, a frame has no accessor.

## Verification

`npm run typecheck`, `npm test`, `npm run build`. Render probes are local
(Playwright + swiftshader, one browser at a time; never rebuild `dist` while
one runs). Kill a stray process by its PID only.

**One preview, one page** (Joshua, 2026-11-13: "When you check how things look,
keep one local preview running while you work and reuse the same browser page
for all your screenshots instead of reloading or restarting for each one. Only
screenshot the parts that changed. Shut the preview down when you're done").
Open the room once and drive that page for every reading and picture of a piece
of work (the probe's `picture` hands back what the room's own camera sees in one
frame; a screenshot through the page costs some ten, two seconds each on the
build machine); load it again only when `dist` has been built again; picture the panel
or the part of her that changed, not the whole screen each time; and close the
browser and the preview when the work is done. A software renderer's frame
costs by the pixel and the page answers between frames: read and measure at 1x,
and draw at a phone's 2x only for the pictures a person will see. (A preview
left running in the background is stopped by the session after two hours: past
that, open it for a bounded batch of readings and close it.)

**The room's frame on the build machine is seconds, not milliseconds** (MEASURED
2026-12-02, 900 x 900 at 1x, each draw waited for by reading a pixel: her skin's
one draw 8.7 s, his 14.6 s; everything else in the frame under half a second).
A script's call into the page waits up to a frame, so a polling loop of 300
calls is an hour. Keep what a batch reads on disk as it reads it (`save`), and
check what `press` returns: a built-in outfit is pressed by its FULL name (his
tee is `his cloth tee + athletic shorts`), and a name the panel does not list
presses nothing -- on 2026-12-02 a wrong name was read for an hour as the room
freezing on him.

## Several agents, one lead

- **Agents write, the lead reads, checks and puts together** (Joshua, 2026-11-14: "Can you run multiple agents to maybe
  code each remaining top, hair, face, etc?... they would code, you review, implement, test, and adjust as needed… You
  can also set the models less to maybe Opus on Low, or Sonnet on medium depending on how complex it is"; and
  TRADDOMIUM's rule of 2026-09-08, carried: agents only write code, one file or folder each, 8 at most, no separate
  review or test agent, `SarahLabScene.ts` touched by one hand). Each agent works in a worktree of its own
  (`/home/claude/wt/<name>`, branch `agent/<name>`) on files that are its alone; `SarahLabScene.ts`, `fabricPanel.ts`,
  `characterSaves.ts` and anything two pieces of work meet in are the lead's. THE ROOM IS THE LEAD'S: one browser, and
  an agent never starts one, never builds `dist`, never pushes.
- **What the parts of her head agree on is `headLook.ts`**: one record a character (her hair's style, length and
  colour, her eyes', brows' and lips' colours and amounts, her lashes, her face's sliders). A colour is `null` -- her
  own, drawn by the part's own numbers exactly as before it could be chosen -- or '#rrggbb'.
- **A picture without a browser** (`scripts/preview/`): `raster.mjs` draws triangles square on, in software, into a PNG
  in about a second; `body.mjs` reads her body file into her rest METRES with her skin's picture, her joints and her
  arm's skin; `head.mjs` pictures her head and a hair file from four sides (`node scripts/preview/head.mjs`), `top.mts`
  a drawn top's cut on her, each pixel asking the cut as the shader does (`npx tsx scripts/preview/top.mts --style v`).
  A SKETCH TO WORK BY: her file's own shape, one light, none of the room's shaders. Work is judged by the room's own
  pictures ("Verification").

## Git

Commit trailer:

    Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
