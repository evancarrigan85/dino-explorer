# Plan, 24 December 2026

One page. Replace lines, don't stack them. History is in `docs/HISTORY.md`.

**Live:** `main` at b980b93, released 23 Dec with Evan’s word (“Make all the screen updates live on the site max effort”): 22 living scenes, the creature library, be an animal, carcasses, reactions, the slower time bar near today, and the paper corrections. **Building:** `claude/studio-5-6`.

## Now
`docs/briefs/lead.md`. Moves 0 and 1 are live, and most of move 3.

**On the branch, not live** (Evan, 23 Dec: “The creatures need more animation … they look bad in movement”; “The animal frames and structures are shit compared to what I see out there on x”; “the maps still don't utilize 95 % of the space”; animals “need to move naturally”; “do the animals without backbones next”; “A mix of this perspective and the angled one for different scenes”): every animal, with a backbone or without, is a real body in the round, lit and jointed: walkers with planted feet, swimmers, snakes, birds, bats, pterosaurs, and the Burgess, Mistaken Point, Gogo and Joggins animals (`app/src/creatures/body/`); animals that stop have something to do, chosen as they go (`busy` in `behave.ts`); the 14 land scenes are filled with groups (`populate.mjs --fill`, then `--tidy`) and 13 of them hold four kinds of country (Solnhofen, an island shore, has none marked). Every animal’s card and family page has one button to the scene it lives in (Evan: “1 to 2 clicks away”), and a speed control runs time slower or faster in the scenes and on the globe. The first river seen from the side is Gadoufaoua in Niger (`bank.ts`): herds at the water and Sarcosuchus under them.

Also there, 23 Dec: the family pages, cards and doors show the solid bodies (Evan: “the updated models, not the old cutout drawings”), with real fur and feathers, a rebuilt cat's face and a truer Spinosaurus tail. Four new places, so 27 scenes: **Laetoli** (`laetoli`, the first scene you stand in: you walk with Lucy’s kind, footprints form, ash covers them), **Dinosaur Provincial Park** (`dinopark`, angled, with the behaviour grid and play mode; reworked once to a judge's list, not judged again) **Lake Sihetun** in China (`jehol`, from the side; the feathered dinosaurs, snow, volcanoes), and **Denisova Cave** in Siberia (`denisova`, from the side: one cave whose tenants change, people, a bear, hyenas). The people are solid too, and **the human family** has its page: 24 kinds, true heights, one button to their scene.

24 Dec (Evan: “We need strategic texture packs it still looks too bad”): shared texture packs on every animal, ground, plant, cliff and river bed in all 27 scenes (`docs/HOW-IT-WORKS.md`, Texture packs). Same day (Evan: “the child has to walk along … a friendly interaction”): a child walks beside every animal on every family page, and they meet, nose to hand and hand on its side (`docs/HOW-IT-WORKS.md`, The child who visits).

**Next, in order:** homes for the other relatives that have no scene (Borealopelta and Sauropelta; Shasta ground sloth and Homotherium; Torosaurus, Kosmoceratops; Citipati and Gigantoraptor; Utahraptor and Deinonychus; the long-necks; Vasuki and Gigantophis), from the side at a water’s edge, angled on open ground; what is still flat (the fliers of the two side-view seas) in the round; the behaviour grid and play mode in more scenes; more caves and dens (Diictodon burrows in the Karoo, sloth tunnels in the Pampas); more scenes per period from `docs/research/more/sites.json`; a main event for the Kansas Sea; then the rest of move 2 (`alive()`, two taps to a story, the retelling test).

Evan’s words that steer all of this: “More land variation and build out scenes like this for other sites through the time periods and locations”; the land “needs to be its own character”; “It can’t be like a cardboard cutout floating around”; animals “have to be based in science”; “2 clicks away from the start, to get to the whole family”; “still have that charm, but more accuracy”.

## Waiting on Evan
- The Kem Kem card's opening words: three sentences' worth (as built), or a shorter opening that shows more Earth. Both rounds of judges found it long.

## Known, not fixed
- Swimmers and fliers in the round, 23 Dec: a fresh judge preferred them to the flat ones in five pairs of five, and still did not pass any. Its list, worst first: the Kansas mosasaur needs an eye, a jaw line and a lit back at phone size; Pteranodon’s head reads as a spike; large animals pass under the zoom buttons and the caption.
- Bench: `gogo-reef`, `isotelus-sea` and `kem-kem-land` fail, all in the baseline already (88.5%).
- Geography, on 7aa8b3c: one worse than its baseline, `factsAgree` 0.9333 against 1 (`isotelus-sea`: the globe draws sea, its engine says land). The run before it on this branch gave the same figure.
- The view from above: the animals stand apart, each in profile. All six judges said so (22 Dec, before herds, hunts and solid bodies). Not judged again since.
- Onchopristis reads as a small kite at phone size. The dots on the sand are pebbles; nothing says so until they are tapped.
- Found (22 Dec): two Spinosaurus jaws with fish pieces at the tooth sockets, one an Onchopristis saw tooth. Now in the Kem Kem story, still marked worked out.
- Hassler 2018 is cited from its abstract; the full paper was not reachable.
- Some stand-in fossil sites still carry no age; a card that has none says so (`site-age`).
- Unchecked: how long Elosuchus, Onchopristis, Rebbachisaurus and Carcharodontosaurus were has no paper named on the page.
- The twenty scenes: papers were read as abstracts and registry records, not whole. Sizes marked “about the size of its relatives” are not measured. Held back for thin evidence: Sansan. Left out of their scenes: Stegosaurus and lungfish (Dry Mesa), camel (White Sands), mammoth (La Brea).
- The creature library: papers read as abstracts or search summaries, not whole. Colours, poses and markings are imagined unless a line on the page says how we know. Several members carry one paper only (Kronosaurus, Euoplocephalus, Edmontonia). The Columbian mammoth is left out: no paper checked for its looks. A taste judge has seen the families but not the walk. The scenes’ 53 extra animals follow their kind’s build from general knowledge, with no paper checked for each.
- The 39 newcomers: most sizes are “about”, from relatives. At Agate the three-toed horse, tortoise and *Blastomeryx* come from the same layer elsewhere in the county and may be a little younger. In the Pampas, *Panochthus*, *Scelidotherium* and the tinamou are not confirmed on the shore itself. Each scene’s brief says so (`newcomers`).
- Gadoufaoua: a judge failed it twice (23 Dec), always on the animals; both lists were worked through and it has not been judged since. Still open: a stretch with few animals near second 24, and little life in the open water. Two papers read in full, the rest as abstracts or summaries. The hunt, the herds’ sizes and the colours are imagined, and the page says so. The fish, shark, turtle and pterosaur are kinds, not species.
- Lake Sihetun: papers read as abstracts and registry records. Its animals come from several beds and quarries of the same rocks; the brief says which. The depth, the plants of the shore, the volcanoes’ shapes and the morning itself are guesses, and the page says so.
- Laetoli: papers read as abstracts, records and short extracts. Hair, skin, colours, the hour, and everyone being there in the same minute are guesses, and the page says so. Which volcano dropped the ash is argued over, so none erupts. Not yet tried on a real phone for speed.
- Denisova Cave: a judge failed it twice (23 Dec), both times on the animals; both lists were worked through and it has not been judged since. Papers read as abstracts and records only. The tenants’ order, the days and the Denisovan’s looks are guesses, and the page says so.
- The human family’s page: a judge failed its first version (23 Dec: bodies all one tube, a squat caught mid-way, faces); bodies, stance and hair were rebuilt to that list and not judged again. Eyes and faces are still small and plain. Skin, hair and clothes are imagined.
- Khouribga: papers read as abstracts and summaries, not whole. The shoal, the turtle’s shell, the sizes of *Gavialimimus* and *Ocepechelon* and the depth of the water are guesses and say so. *Xenodens* is left out (disputed).
- The megalodon sea: two papers read in their main parts, the rest as abstracts or summaries. Megalodon’s head, fins and tail, Livyatan’s body, the sizes of four animals with no published length, the water’s colour and depth, and every meeting are guesses, and the page says so. Sternes 2024 (its body shape) did not match in Crossref, so it is not cited.
- Seas, 22 Dec: judges passed neither the first Mosasaurus sea, the Kansas Sea nor the first megalodon sea. All three were reworked to their lists. Still open from that report: the Kansas Sea has no main event, and its smallest animals are specks. The globe draws land at Khouribga (its card says so).
- Titanoboa’s hunt at Cerrejón, 22 Dec: a judge preferred it to the old scene but did not pass the first version. The snake now lies in the water, the strike and hold were redrawn, and the forest and palms repainted. On 23 Dec the snake became one solid body: a fresh judge preferred it “by a wide margin”, and still wanted clearer loops round the catch and a longer crocodile snout. Its catch stays on screen 20 seconds (Evan: fine). The full text of the paper on what anacondas eat could not be opened here, so it is cited only for how they wait in water.
- Whole app check, classic suite, bench and geography ran on the live release. The animals in the round and the fuller maps have had their own blocks only; run all four before they go live.
- At Hell Creek one hunt must end in a kill, and which one is worked out from where everybody stands: adding or moving an animal there can lose it. The `behaviour` check says so at once.

## Working here
- Cloud sessions reach Crossref and Zenodo only on the environment named `dino-explorer`; the Default refuses both.
- `node app/scripts/check.cjs --only story` (a block, under a minute); `--list` names them. `tools/look/phone.mjs` is the walkers' phone.

## Later
- More dioramas at famous sites, one Evan picks at a time (move 3). Family trees by site. Kin through time, events backlog (`docs/EVENTS.md`), the evolution game (only on Evan's word).
