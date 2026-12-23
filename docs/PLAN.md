# Plan, 22 December 2026

One page. Replace lines, don't stack them. History is in `docs/HISTORY.md`.

**Live:** `main`, released from `claude/studio-5-6` on 22 Dec with Evan’s word (“I want the live update so that it’s posted to the site”): twenty scenes, then the creature library. **Building:** the same branch.

## Now
`docs/briefs/lead.md`. Moves 0 and 1 are live, and most of move 3: twenty living scenes and the creature library (71 animals in ten families, all walking, two taps from the first screen).

**On the branch, not live** (Evan, 22 Dec: “Can the user control one?”; “a few scenes per time”; “we can do like multiple biomes … the WHOLE landscape as its own character”; “interaction animations … neutral, avoidance, impact, injury”; time “needs to slow down considerably” near today; “add more animal types, many times there are like no animals”): be an animal at Hell Creek and La Brea; carcasses; reactions; one hunt that ends in a kill; the time bar slows near today; scenes stacked by period; 39 more kinds of animal in nine scenes; every screen a reader can pan to holds something alive (`populate.mjs`); four or more kinds of country in six scenes; fliers painted with beating wings (`flight.ts`); a 21st scene, the Mosasaurus sea at Khouribga, cut away and seen from the side (`side.ts`; Evan: “Wee need a great mosasaurus scene too”); a 22nd, the megalodon sea at Cerro Colorado, Peru (`pisco`; Evan, asked if it should be from the side: “Yes from the side Maybe?”).

**Next, in order:** more than one kind of country in the scenes that lack it (seven have it; Hell Creek, Kem Kem, Joggins, the Flaming Cliffs, Messel and White Sands do not); more scenes per period from `docs/research/more/sites.json`; caves and dens with animals going in and out; the human family (24 people drawn, on no page yet); the behaviour grid and play mode in more scenes; then the rest of move 2 (site age ranges, `alive()`, *Struthiomimus*).

Evan, 21 Dec: use the artwork for inspiration and lookbook, lean into code visualizations. New pictures are drawn in code.

Evan, 21 Dec, after seeing it: “More land variation and build out scenes like this for other sites through the time periods and locations.” So move 3 is no longer one site at his pick: richer ground first, then place after place, each with its own brief, papers and story.

Evan, 21 Dec: “like at least 20 different living scenes”, “that need to be even better than you’ve done”; the land “needs to be its own character”; “easy one tap access to all the nearby live scenes”.

Evan, 22 Dec: all families walk. “It can’t be like a cardboard cutout floating around.” “Really great work people have done figuring out how to do coded animal movement.”

Evan, 22 Dec: “all the outlines of the animals also need to be redone as code … they have to have character … but they also have to be based in science”; “side by side hanging out”; “2 clicks away from the start, to get to the whole family”; “the animals and environments are the star”.

## Waiting on Evan
- The Kem Kem card's opening words: three sentences' worth (as built), or a shorter opening that shows more Earth. Both rounds of judges found it long.

## Known, not fixed
- Bench: `gogo-reef`, `isotelus-sea` and `kem-kem-land` fail, all in the baseline already (88.5%).
- Geography, on 7aa8b3c: one worse than its baseline, `factsAgree` 0.9333 against 1 (`isotelus-sea`: the globe draws sea, its engine says land). The run before it on this branch gave the same figure.
- The view from above: the animals stand apart, each in profile. All six judges said so. No hunt or herd may be shown, so the answer is in how they are placed and turned.
- Onchopristis reads as a small kite at phone size. The dots on the sand are pebbles; nothing says so until they are tapped.
- Found (22 Dec): two Spinosaurus jaws with fish pieces at the tooth sockets, one an Onchopristis saw tooth. Now in the Kem Kem story, still marked worked out.
- Hassler 2018 is cited from its abstract; the full paper was not reachable.
- Stand-in fossil sites carry no age, so an animal can be shown millions of years from when it lived (move 2).

- The twenty scenes: papers were read as abstracts and registry records, not whole. Sizes marked “about the size of its relatives” are not measured. Held back for thin evidence: Sansan. Left out of their scenes: Stegosaurus and lungfish (Dry Mesa), camel (White Sands), mammoth (La Brea).

- The creature library: papers read as abstracts or search summaries, not whole. Colours, poses and markings are imagined unless a line on the page says how we know. Several members carry one paper only (Kronosaurus, Euoplocephalus, Edmontonia). The Columbian mammoth is left out: no paper checked for its looks. A taste judge has seen the families but not the walk. The scenes’ 53 extra animals follow their kind’s build from general knowledge, with no paper checked for each.

- The 39 newcomers: most sizes are “about”, from relatives. At Agate the three-toed horse, tortoise and *Blastomeryx* come from the same layer elsewhere in the county and may be a little younger. In the Pampas, *Panochthus*, *Scelidotherium* and the tinamou are not confirmed on the shore itself. Each scene’s brief says so (`newcomers`).
- Khouribga: papers read as abstracts and summaries, not whole. The shoal, the turtle’s shell, the sizes of *Gavialimimus* and *Ocepechelon* and the depth of the water are guesses and say so. *Xenodens* is left out (disputed).
- The megalodon sea: two papers read in their main parts, the rest as abstracts or summaries. Megalodon’s head, fins and tail, Livyatan’s body, the sizes of four animals with no published length, the water’s colour and depth, and every meeting are guesses, and the page says so. Sternes 2024 (its body shape) did not match in Crossref, so it is not cited.
- Seas, 22 Dec: judges passed neither the first Mosasaurus sea, the Kansas Sea nor the first megalodon sea. All three were reworked to their lists. Still open from that report: the Kansas Sea has no main event, and its smallest animals are specks. The globe draws land at Khouribga (its card says so).
- Titanoboa’s hunt at Cerrejón, 22 Dec: a judge preferred it to the old scene but did not pass the first version. The snake now lies in the water, the strike and hold were redrawn, and the forest and palms repainted. Nobody has judged that second version. The full text of the paper on what anacondas eat could not be opened here, so it is cited only for how they wait in water.
- Not run since the seas were added: the whole app check in one go, the classic suite, bench, geography.
- At Hell Creek one hunt must end in a kill, and which one is worked out from where everybody stands: adding or moving an animal there can lose it. The `behaviour` check says so at once.

## Working here
- Cloud sessions reach Crossref and Zenodo only on the environment named `dino-explorer`; the Default refuses both.
- `node app/scripts/check.cjs --only story` (a block, under a minute); `--list` names them. `tools/look/phone.mjs` is the walkers' phone.

## Later
- More dioramas at famous sites, one Evan picks at a time (move 3). Family trees by site. Kin through time, events backlog (`docs/EVENTS.md`), the evolution game (only on Evan's word).
