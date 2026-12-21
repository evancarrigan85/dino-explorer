# Design: the bar Before Us is held to, and how it is judged

**Judging changed on 21 Dec 2026:** `tools/look/PROTOCOL.md` replaces `judge.mjs`, `rubric.json` and the share eval described below. The words, dos and don'ts and styles here still stand.

Written 21 Dec 2026. This is the build agents' copy of the **Before Us section of Evan's design book** (a document he keeps for
every product in his studio; this session could reach it, a later one may not, so the section is copied here). Read it before
drawing a screen or writing a line a reader sees. `CLAUDE.md` and `docs/ART.md` win where they are stricter; Evan's newest words
win over everything. `[Evan, date]` marks his own words, which are rules. `[Inferred]` marks a reading of his taste: a proposal
to confirm, which a judge flags but never fails work on alone. The judge's checks are `tools/look/rubric.json`, run by
`tools/look/judge.mjs`.

Why it exists (Evan, 21 Dec 2026, of the work his other product's design book had just had): “the performance of the globe the way
it's shown we should be doing the same process, but also more in depth of animal analysis interesting connections ways to show
their relationship and how they live together in the world and how the world moved.”

## The studio's bar (from the book, for every product)

- “Polish and intention”: a brand should be “acknowledging and admiring and loving the past, understanding what our capabilities
  are, understanding aesthetic, and like it doesn’t just mean more detail, it just means like polish and intention.” [Evan, 19 Dec]
- **Beautiful and true, both required.** A pretty screen on a weak system fails; a strong system in an ugly screen fails too.
  [Evan, 19 Dec]
- **Every scene needs charm, polish and a reason**: any scene “would have to be completely charming and polished and like have
  some rationale.” [Evan, 19 Dec] The builder must be able to say in one sentence why this style suits this content.
- **Ready to share**: “Needs to have a purpose and needs polish and elegance and insight and good taste throughout.” [Evan, 16 Dec]
- **Accessible, with real depth**: “Accessible but unbelievable depth for people who take it there”; accessible “does not mean
  dumbing it down”. [Evan, 16 Dec]
- **Anchored**: he loves “a deterministic anchored system” that builds “amazing insights that are like anchored in reality”.
  [Evan, 19 Dec] Here that is rule 5 of `CLAUDE.md`: everything on screen is a function of the data, the moment and the clock.
- **A language of display, the same four layers in every product**: “we need to find this brand image, find this language of
  display, language of transferring information to people.” [Evan, 19 Dec] A scene of the world; zones in it that open; a map of
  what is in it; the plain grid underneath. For Before Us [Inferred]: the globe at a moment (or a place from above); regions and
  dig sites; what was found and how we know (perhaps, in time, the animals together); species by evidence.
- **His wider taste** [Inferred]: texture over shine, matte over glossy, warm natural materials, understated quality, visible
  care in the making. Nothing neon or loud.

## The bar for Before Us

- **A feeling, rooted in the truth.** “Our visual style needs to be anchored in our humanity and evoke a feeling, have roots in
  our historical truth but give credence to the capabilities and advancements we are blessed with. Users should feel empowered,
  capable and leave feeling like they have an understanding of what came before us.” [Evan, 1 Dec]
- **Beautiful, and not muddy.** “This needs to be beautiful high quality not muddy.” [Evan, 9 Dec] The globe has to “look
  amazing”. [Evan, 7 Dec]
- **Cutting edge in how it works, not only how it looks.** “They all need work it's not cutting edge on executiiin and function
  and visuals yet.” [Evan, 9 Dec] Of the layers under the ground: “This all looks basic still it need to use cutting edge
  principles and methods.” [Evan, 16 Dec]
- **The whole has to beat the older map.** Of the first 3D globe on his phone: “when you take it as a whole, it doesn't even
  stand a candle to the older style.” [Evan, 13 Dec] New technology earns nothing by itself.
- **The hand leads.** “The movement needs to be reactive and buttery smooth”; “if that requires a new approach then so be it”.
  [Evan, 16 Dec]
- **Taste and presentation.** “I want the taste and presentation to be improved.” [Evan, 15 Dec] Nothing was removed to get
  there; it was arranged better.
- **A real model underneath.** A “really functioning model with real plates and layers … and materials”. [Evan, Dec]
- **The animals, together, in a world that moves.** The 21 Dec words above. Not built yet.

## Dos and don'ts

| Do | Don't | Source |
|---|---|---|
| Draw the globe as the atlas draws: an even light, crisp inked coasts, waterlines, pale shelves, a calm steel-blue sea | A darker, glossier 3D look that loses the old map's clarity | [Evan, 13 Dec] |
| Choose colours as they look, then light them properly; lighten a colour in the palette | Muddy colour; brightening after the fact to make something read | [Evan, 9 Dec] |
| Paint believable detail below what the data holds, and say on the page that it is painted | Blur at close range: “the lack of detail is pretty bad” | [Evan, 9 Dec] |
| The point under the finger stays under the finger; a flick glides and slows | Lag, or steps: “The movement is choppy too” | [Evan, 15 and 16 Dec] |
| A card shares the screen with the Earth and appears when asked for | Pop-ups that “cover too much”; a panel that is “there the whole time” | [Evan, 8 Dec]; [Evan, Dec] |
| Work a journey out and say it in a sentence | A dotted track across the globe with labels: “way too messy” | [Evan, 10 Dec] |
| One bar for all of time, scrubbed like a video, with chapters you tap to zoom | A slider that is “not intuitive” | [Evan, 14 and 16 Dec] |
| A “?” beside each thing it explains | One long page about how it is all made | [Evan, 15 Dec] |
| Add to what works and arrange it better | Removing a thing people use to make the screen calmer | [Evan, 15 Dec] |
| Say how each thing is known: found in the rocks, worked out from clues, or imagined | A guess shown like a fact; a colour stated as known | `CLAUDE.md` rule 4 |
| Name every glow, ring or burst on the map | An unlabelled effect | `CLAUDE.md` rule 5 |
| Motion from the data and the clock, stopped for readers who ask for less | Anything left to chance | `CLAUDE.md` rule 5 |
| Credit every borrowed outline where it is shown, and say when it is a relative's | A stretched or uncredited outline; another artist's creature design copied | `CLAUDE.md` rule 10 |
| In a diorama: short strokes, a few colours, the one bright colour on the animals only | Crude pixel art; a lawn of grass before grass existed | [Evan, 20 Dec]; `content/eras.json` |

## The styles

One convention runs through all of them: **colour means found or measured, pencil means worked out, and the page says which.**

- **The living globe** (the standard view; `app/src/Globe3D.tsx`). The Earth at one moment, drawn only from the atlas's own
  evidence, as a fine printed atlas would draw a globe: light from just over the viewer's shoulder (no night side), relief shaded
  from the upper left, inked coasts with six waterlines, a steel-blue sea paler over the shelves, a cartographer's sparse haloed
  names. Finer than the data is painted grain, and the page says so. *Reference:* the classic view's own map. *Wording to copy:*
  THE EARTH AT ONE MOMENT, drawn as a fine printed atlas would draw a globe. An even light from over the viewer's shoulder, no
  night side. Land in muted natural colours from the climate of the time; a calm steel-blue sea, paler over the shelves; every
  coast a crisp dark line with fine waterlines beside it. Only what the evidence holds is drawn; finer detail is painted grain
  and labelled as painted. Names sparse, haloed, never overlapping.
- **The classic map** (`dino-explorer.html`). A canvas map in a nineteenth-century atlas manner: waterlines, ripples for seas
  that came and went, reed tufts for marsh, battlement ticks for a wall. It is the reference for clarity. Water and land are
  drawn with marks a map-maker would use, never with photo texture.
- **Deep-Time History Painting** (the period plates and the site paintings; `docs/ART.md`). One real place at one moment, from a
  reconstruction brief whose decisions are documented, inferred or imagined; checked against its evidence before a reader sees
  it. “The high quality, emotive and evocative unified art scene of the dig sites, and fossil locations identified.” [Evan, 1 Dec]
- **The diorama** (the book's Style E, his pick of 20 Dec; `app/src/Diorama.tsx`, `CLAUDE.md` › The diorama). A fossil site from
  straight above at true scale. What makes his reference work [Inferred]: two greens and one deep blue carry the whole scene; the
  texture is thousands of short, directional strokes rather than drawn detail; small subjects sit in a lot of open space; the
  only bright colour is on the subjects; there are no outlines on the land, only soft shadows. “Keep the line: crude pixel art
  still fails.” *Wording to copy:* A FOSSIL SITE FROM STRAIGHT ABOVE at true scale. Fill the ground with short directional
  strokes of one fixed size, at most four base colours, no outlines on the land, soft shadows only. Animals from the site's
  published list at their published lengths, small in a lot of open space, muted bodies with one bright accent on head and neck.
  Tall things stand up the page with their shadow on the plan. Nothing the site's brief rules out, and nothing before its time.
  No text in the picture.

## Words

The reader is a curious ten-year-old with an adult reading over their shoulder. One idea a sentence, under 20 words, concrete,
said the way a person would say it out loud. And: **a sentence never claims more than the evidence does.**

| Instead of | Write | Source |
|---|---|---|
| 66 MYA; 66 Myr | 66 million years ago | the ready-to-share pass, 16 Dec |
| There was no ice | The map draws no ice caps | `CLAUDE.md` › The Earth, then |
| The dinosaurs died out | The dinosaurs other than birds died out | `tools/eyeroll.mjs` |
| The ancestor of birds | A close cousin, not the ancestor itself | `tools/eyeroll.mjs`; Your ancestor, then |
| Spinosaurus was grey | Its colours are this picture's: no fossil here keeps a colour | `tools/eyeroll.mjs`; the diorama's cards |
| Where it lived | Where it is known from: where its fossils were found, not everywhere it lived | `CLAUDE.md`, the range on a card |
| The plate moved as fast as a fingernail grows | The plate's speed in centimetres a year, from the model | `CLAUDE.md` rule 3 |
| 13 m long | Up to about 13 m long: about nine ten-year-olds lying head to toe | You beside them, 17 Dec |

## How it is judged

A judge that did not build the work is shown fixed screens with no labels and answers pass or fail for each check that applies,
with one sentence of reason; never a score from 1 to 5. Work reaches Evan only with no fail on his own checks or on the project's
rules. `[Inferred]` checks are flagged and never block. `node tools/look/judge.mjs` photographs the screens and writes what waits
for the judge; the judge (a session or a person that did not build the screen) writes its verdicts beside them; `--again` counts
them. The checks, and how each reads for an atlas, are in `tools/look/rubric.json`:

- From the book: **V1** charm and reason, **V2** craft level, **V3** intention over detail, **W1** concrete, **B1** one brand;
  for maps and the diorama **V8** accurate enough to use; for the diorama **X3** colour discipline [Inferred].
- The project's own, which block whatever the judge thinks of the look: **T1** says how sure, **T2** nothing before its time,
  **T3** every effect named.
- The 30-second test for an atlas [Inferred]: shown the screen cold, can a new person say what moment and place they are looking
  at, and one thing they would try next?
- **Not yet trustworthy.** Evan has marked no Before Us screen pass or fail; the judge's verdicts are advice until it agrees with
  him on about 20 screens. The measured evals (`look.mjs`, `geo.mjs`, `share.mjs`) stay: they count what a machine can count.

## Still open

The animals together (research first; anything guessed labelled; checks for each); more places from above (each needs a brief);
whether “the animals together” is the truer map layer [Inferred]; and the calls only Evan can make: whether the diorama is the
manner he meant, pass or fail on about 20 screens, and when any of it goes live.
