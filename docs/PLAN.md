# Plan, 22 December 2026

One page. Replace lines, don't stack them. History is in `docs/HISTORY.md`.

**Live:** `main`, released from `claude/studio-5-6` on 22 Dec with Evan’s word (“I want the live update so that it’s posted to the site”): twenty scenes, then the creature library. **Building:** the same branch.

## Now
`docs/briefs/lead.md`. Moves 0 and 1 are built, and most of move 3: twenty living scenes, two or more from each era, one tap from the globe. The creature library is under way (`docs/briefs/creatures.md`): 70 animals in ten families, drawn in code, side by side at true size, two taps from the first screen. All of them walk, slither or swim, and 53 more walkers now stand in the scenes in place of the outlines. **Next: more families (amphibians, early reptiles, flyers, fishes, people’s relatives), the drawn animals in food webs and place cards; then finish move 2** (site age ranges, `alive()`, the *Struthiomimus* check, the retelling test).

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
- Onchopristis and Alanqa read as small kites at phone size. The dots on the sand are pebbles; nothing says so until they are tapped.
- Not found in any source reached: an Onchopristis bone stuck in a Spinosaurus jaw. Kept off the screens.
- Hassler 2018 is cited from its abstract; the full paper was not reachable.
- Stand-in fossil sites carry no age, so an animal can be shown millions of years from when it lived (move 2).

- The twenty scenes: papers were read as abstracts and registry records, not whole. Sizes marked “about the size of its relatives” are not measured. Held back for thin evidence: Sansan. Left out of their scenes: Stegosaurus and lungfish (Dry Mesa), pareiasaur (Karoo), camel (White Sands), mammoth (La Brea).

- The creature library: papers read as abstracts or search summaries, not whole. Colours, poses and markings are imagined unless a line on the page says how we know. Several members carry one paper only (Kronosaurus, Euoplocephalus, Edmontonia). The Columbian mammoth is left out: no paper checked for its looks. A taste judge has seen the families but not the walk. The scenes’ 53 extra animals follow their kind’s build from general knowledge, with no paper checked for each.

## Working here
- Cloud sessions reach Crossref and Zenodo only on the environment named `dino-explorer`; the Default refuses both.
- `node app/scripts/check.cjs --only story` (a block, under a minute); `--list` names them. `tools/look/phone.mjs` is the walkers' phone.

## Later
- More dioramas at famous sites, one Evan picks at a time (move 3). Family trees by site. Kin through time, events backlog (`docs/EVENTS.md`), the evolution game (only on Evan's word).
