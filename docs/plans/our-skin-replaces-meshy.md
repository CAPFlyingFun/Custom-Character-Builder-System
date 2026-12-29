# Plan: our skin replaces her Meshy skin, then a live DETAIL of it

Written 2026-12-24 (Joshua: "Let's actually come up with a plan so when the time comes, you can automatically start
working it"). Work starts Tuesday 2026-12-29, 12:00 EST (a scheduled task wakes this session then).

## The goal, in his words

- "we are almost done ✔️ and can replace the main skin with this, and then we can do a lower detail game skin of the
  same HD skin with lower vertices like planned" (2026-12-24)
- "one dynamic model that looks good from like 1-100% and we figure out how to make the detail dynamic like GDM,
  Anthill Airways, TOTL" (2026-12-23)
- "the end goal is this model skin will replace the original, and then, we will have two copies of this model until we
  lower and optimize again" (2026-12-22)

## Where it stands (v0.9.102 live on `main`, 395b649)

- Our skin is her body as a BETA: Settings › New Skin › New skin as her body (`?herbody=own`). CLAUDE.md, "Our own skin
  as her body (BETA)", has everything done and every NOT DONE.
- Under her bikini: fixed (pink line, streaks, flecks). Her strip's width left as it is (his: "it will replace Meshy's
  skin" -- our skin is the one to match now).
- What does NOT work on our body yet (CLAUDE.md's NOT DONE list): (a birth, BIRTH OPENING, the legs opening her and BIRTH
  BULGE work on `claude-work` since 2026-12-29: Phase 1); her face's rig on
  our mouth not looked at; her teeth and tongue not in the file; a dark patch over our opening's top under the bikini;
  faint specks beside her navel; a tone change along her bikini line on her back undressed; close-ups of armpits, hands,
  feet and seat in her poses not looked at; a phone NOT MEASURED (331k triangles, all drawn: GAME BODY's light list is
  off on our body).

## How it runs while he is away

- Everything on `claude-work`, pushed after each step. `main` only on his "good to push", with pictures, as v0.9.103,
  v0.9.104… (named when asking and after pushing; the 5-minute wait between deploys).
- The items in this plan are approved by his saying yes to it. A NEW fault found outside them is pictured and asked
  about first (CLAUDE.md's standing rule), unless it is plainly part of the step in hand.
- A large batch of pictures is his phone's, through the bake room's cases (`bakeCases.ts`); one-off checks and fine
  tuning in the lead's own room.
- A follow-up reminder every 5-6 minutes while working (his preference), and a short message with pictures as each
  step lands.
- Measure before calling anything a fault; label numbers MEASURED / BIOLOGICAL SHAPE / GAME TUNING; tests and CLAUDE.md
  with each step.

## Phase 0 -- the audit (Tuesday, first)

0. FIRST, HIS PHONE'S MEMORY (Joshua, 2026-12-28: WEAR NEW SKIN restarted the app and crashed it on his iPhone again --
   iOS closing a page that holds too much). Measure in the room as a phone (430 x 932, touch; the page's array buffers and
   the graphics' own allocations, as v0.9.98's were measured) for WEAR NEW SKIN (her Meshy body and the game skin over
   her) and NEW SKIN AS HER BODY (ours in her place: 172,679 points to her 115,710, each shape the room lays kept for
   every point, in the page and on the graphics chip). Make it lighter, starting with the shape table holding only the
   shapes in use; and a guard: NEW SKIN AS HER BODY is kept on the device, so if the room did not finish opening last
   time it opens on her Meshy body (else a crash on open repeats on every open of his Home Screen app). Show him the
   numbers before and after, then ask to push. The audit below runs on his phone and would crash the same way first.
   DONE ON `claude-work` 2026-12-29 (v0.9.103, his own idea for it: WEAR NEW SKIN loads the room again on our skin as her
   body, downloading first; the guard; CLAUDE.md "WEAR NEW SKIN IS THIS, ONE BUTTON"). MEASURED as a phone on the build
   machine, peak MB: her Meshy body 1,882, our skin as her body 2,004, the game skin over her (what crashed) 2,575. No trim of
   the shapes was needed by those numbers; his phone says.
1. `git pull` on `claude-work`; check `main` is v0.9.102 and live; read CLAUDE.md's "Our own skin as her body".
2. Write `OWN_SKIN_CASES` in `bakeCases.ts`: every room feature on our body, each beside the same on her Meshy skin --
   standing, T-POSE, LEGS APART, SQUAT, RECLINE, seated, walking; bellies 0/100/200; nipples 0/100/200; navel in, flat,
   out; outfits (bikini, painted tee + leggings, cloth tee, pencil skirt, catsuit with accents, skinny jeans, joggers);
   close on face (blink, mouth), hands, feet, armpits, seat; X-RAY; PERFORMANCE on both bodies. The report says which
   body each picture is of. DONE ON `claude-work` 2026-12-29: OUR SKIN · HER BODY, OUR SKIN · OUTFITS, OUR SKIN · ALL and
   OPEN ON THE OTHER SKIN in the bake room (CLAUDE.md, "THE AUDIT ON HIS PHONE").
3. Publish the work preview (a run by hand of `deploy.yml` on `main`) and send him the link
   (`/work/?bakeroom&herbody=own`) to RUN ALL on his iPhone. His report gives (a) the list of what is off on our body
   and (b) the phone's real memory and frame rate for 331k triangles, which decides how soon Phase 3 is needed.
4. While he runs it: start Phase 1's reading (below).

## Phase 1 -- birth on our body (the biggest gap)

The room's birth needs an opening that opens, a hill round it, a canal behind it and a rim the baby's head comes through.
On Meshy those are her rebuilt area (`vulvaMesh.ts`, 3,719 lines) laid on her skin. On ours the opening IS our skin
("two-in-one", his words of 2026-12-22): its rings and split are ours (`ownSkin/patches.ts` `layOpening`, our lips
`shape:ownLips`).

1. DESIGN FIRST (read `vulvaMesh.ts`'s rim, columns, rings, canal and `mouthRest`; `birthBulge.ts`; `birthSequence.ts`):
   either carry the room's area onto our opening's rings, or drive our own rings by the same rules (rim widening by
   BIRTH OPENING, rings walked out down their columns, the canal joined at our innermost ring). Show him the choice with
   one picture (RECLINE, shut / half / wide, ours beside Meshy) before building it all.
   MEASURED 2026-12-29, the pictures sent to him: way A (the room's area made on our points, as on her Meshy skin) opens
   in RECLINE at 50 and 100% as on Meshy, its bake 1.0 s; its costs: the area draws the room's lips and rings in place of
   ours, smudges of our skin's picture above it (the area samples our picture across its pieces), and under her bottoms
   the clothing work done on our opening is the area's again unless ours is drawn dressed (A': the area bare, ours
   dressed). Way B (our own points opened by the same rules) keeps ours, at the cost of most of `vulvaMesh.ts` rebuilt on
   our rings and a chart reaching 17 cm round our split. HIS CHOICE: A ("Yeah, do A", 2026-12-29), with A' (the area
   bare, ours dressed). BUILT ON `claude-work` the same day (CLAUDE.md, "A BIRTH ON OUR BODY"): the area laid round our own
   split, our lips off while it is drawn, hidden under clothes, its canal a centimetre under our skin, BIRTH BULGE's rim
   make-up eased off at the area's edge. Steps 2 to 5 come with it (the room's own rules); step 6 at RECLINE 73% done.
2. BIRTH OPENING slider opens our opening (RECLINE, SQUAT, LEGS APART), shut under clothes as now.
3. The legs open her (12% legs apart, 20% squat and recline: `legsOpen.ts`).
4. BIRTH BULGE: the hill as a shape field on our own points (one hill over our skin and opening together).
5. The canal and her rim's inner wall behind our opening; her baby's head brought out of its middle
   (`BIRTH_STRAIGHT`, `headInMouth` 0.0 across).
6. A birth played through: RECLINE and SQUAT at 73% and 150%, twins once; crowning, born, her newborn on her.
7. Pictures for him at 1:10, 1:17, 1:20 and crowning, ours beside Meshy. Then ask to push.

## Phase 2 -- everything else that is off on our body

From the audit (Phase 0) and the NOT DONE list, each a small change with its test, pictured:

1. Her face's layer on our head and mouth (eyes, brows, lips, freckles drawn where they belong; the room's jaw opening
   our mouth, which has its own pocket).
2. Her teeth and tongue into the body file (a material of their own; the pocket already holds them).
3. The dark patch over our opening's top under the bikini; the specks beside her navel; the tone line on her back.
4. Close-ups in poses: armpits (T-POSE, hand behind head, child's pose), hands (fist), feet and toes, seat seated.
5. Anything else the audit shows.

## Phase 3 -- a live DETAIL of the same skin (before the swap reaches phones)

CLAUDE.md, "Running smoother: one model, a live DETAIL", steps 2 and 3, now on OUR skin -- its parts are known by
name (`OWN_PART`), so the parts to keep sharp need no guessing:

1. LOCK-IN: her shapes summed into her points once she rests; motion shapes, breath and springs live.
2. DETAIL levels in a web worker (meshoptimizer), lighter triangle LISTS over the same points (no shapes copied): head
   and face, bust, belly and navel, hands, arms and the opening kept at 100%; shoulders and neck 60% near / 30% far;
   two sets by distance (12 m / 12.5 m); the last 3 levels and 100% kept, others let go.
3. AUTO by her height on screen and the frame rate.
4. His phone's PERFORMANCE check (bake room) on Meshy, ours at 100%, ours with DETAIL.

## Phase 4 -- the swap: our skin becomes her body

Asked of him before it is done (it changes what every save and game opens on):

1. Our body file is what the room loads by default; Meshy's stays as a switch ("old skin") until he says it can go;
   her approved archive `sarah-v2-body.glb` is kept byte for byte, as always.
2. What reads her Meshy points follows: keep-on-device list, outfit cards and style pictures baked again (a large batch:
   his phone), the sprite export, the game export, saves opening on the new body, the pose library's contacts.
3. GAME BODY's 20K / 8K files: made from our skin, or retired in favour of DETAIL (ask him).
4. Pictures, then ask to push.

## Phase 5 -- after (ask him first)

- The male base model given a skin of his own the same way.
- The clothing builder page on our skin's grid (CLAUDE.md "A garment on it, by its edges on its grid"), or clothing
  left with GDM's agent as of 2026-12-08.

## Settled (Joshua, 2026-12-24, of the plan as written: "Looks good to me.")

1. Order: audit → birth → the rest → DETAIL → swap. DETAIL moves to second only if his phone's audit shows our
   331k-triangle body is too heavy.
2. The male base model: later.
3. After the swap, Meshy's skin kept as a switch for a while.
