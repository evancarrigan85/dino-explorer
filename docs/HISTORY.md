# History (the long plan, as it stood on 21 Dec 2026)

What was planned, built and learned. Search it; the plan for now is `docs/PLAN.md`.

Written 15 Nov 2026, at the end of the session that shipped the Finds tab and the family trees. It is meant to be picked up
cold: each release below says what to build, in what order, from which data, and how to know it is
done. Read `CLAUDE.md` first — its rules apply to every release here.

**How to use this file.** Work the releases in order unless Evan chooses otherwise. One release = one
commit that builds, passes `node tools/test.js`, has been looked at on desktop and phone, and is
pushed to `main`. When a release ships, move it to "Shipped" with the date and the numbers, and
correct anything below that turned out to be wrong. Where a step says **ask Evan**, stop and ask.

## Next up (updated 26 Nov 2026 — start here)

**21 Dec 2026, later: the evals on the final build, and what the look eval found** (branch only). The whole app check on the place card's
build: 590 passed, 1 failed, and the one was the check's own (a phone's time panel goes hidden 0.2 s after the Layers sheet opens, and the check
read it after exactly 200 ms; it waits 600 ms now); the classic page's suite 435 passed, 0 failed. *The look eval, run alone:* 85.45 against the
baseline's 84.57, with single measures reading worse. Looked at one by one: (1) **a real fault**: in the plain view of 252 million years ago
“Siberian Traps” stood at a tenth of its ink at the Earth's rim, its name out over the stars, and on a phone's Today a faint roundel sat on the
rim. Fixed: at rest a mark is whole or not there, and an eruption's name lies wholly on the Earth in any view (`CLAUDE.md` › At rest a mark is
whole or not there). (2) *On purpose, so blessed after looking:* more names lettered in recorded history (a name finds room: 17 → 23 over Rome,
none on another); a phone's Earth is bigger since the judges' phone list (0.226 → 0.276 of the screen), so the same land spreads over more
pixels and reads a little less sharp per pixel, and a card's shadow touches the Earth's foot (6% of the disc); the sea-at-times wash and the Ice
Age's plant map were eased on purpose, which the sharpness measure counts as less edge. (3) *Not changed:* a land's name over pale ground
(“LAURASIA”) stands at 4.2 to 1 against the 4.5 the measure asks; it reads well to the eye, and a heavier halo smudges it.
*Then the whole check found what the fix had left:* a names pass made while the Earth still moved left its fades standing, with no pass at rest
to follow (two checks), and the bench hook's forced frame counted as moving (one check). Fixed: a full pass made while moving still owes the one
at rest, and a frame a hook forces is placed as at rest. (4) **A second real fault, from the next look at the pictures**: on a desktop's Today
“The International Space Station”, its dot in Kazakhstan, ran off the Earth's right edge from well inside the rim. The on-Earth rule now holds
for every name beside a dot: the other side, under or over, else the name steps back to its dot (an eruption waits with its name). (5) **A third,
from looking over all 28 pictures before blessing them**: on a phone, the two scenes after the cut-open one (an animal's card; “The Earth, then”)
had the cut's names, “Upper mantle”, “Outer core: liquid”, “5,000 km”, standing on a whole Earth. Turning “Beneath the ground” off hid only the
names' parent, and each name sets its own visibility. On the branch since those names were added on 16 Dec, never live; the numbers could not see
it (the eval counted only the globe's marks, and the stray letters even raised “contrast” and “sharp”). Fixed, with the two checks that turn the
layer off holding it, and the look eval now lists any name of a layer that is off as worse. *The lesson, kept:* look at every picture before a
bless, not only the scenes whose numbers moved.
*Still open:* in the plain view of 252 Ma the moment's line says the Siberian Traps are erupting while the Earth, as it stands, has them at the
far rim, so they are not drawn until it turns; a plain moment could turn a little towards the event its line names (only named moments do now).

**21 Dec 2026: a place, told whole** (branch only, not on main or live). Evan, relayed from his other chat, pasted a write-up of eastern Canada
50 to 40 million years ago — it began with the place and the time, said plainly that Atlantic Canada has almost no land fossils of that age and
that Ellesmere Island and the rest of North America stand in, then gave the cast by how each lived (the top land hunters, the ambush hunters in
the water, the heavy plant-eaters) — and said: “this cohesion is what we want” · “A complete thought”. *What was wrong.* A tap on the globe
answered with a table of measurements; the animals were on other cards, one at a time. *What is built.* The place card tells the place in that
order, from the atlas's own data: two short paragraphs (the warmth of the world then, what the climate rocks nearby say with their counts, and what
the globe draws the land as, said as the sketch it is — and where the rocks mostly say dry and the sketch draws forest, as at the Morrison 150
million years ago, the card says “Those rocks say otherwise” (“Most of those rocks”, where several kinds lie near); then what fossils the rocks right here hold, or that they hold none, “a gap in the rocks, not proof that nothing lived here”; which fossil sites stand in, how far and which way,
and that a far site is less sure), then **who lived here** — every animal of the atlas alive at that moment whose nearest fossil site, carried
back on its plate, lay within 500 km (then 1,000, 2,000, 4,000 until four are found), grouped by how each lived, biggest first, each with its
size, site and distance — then **how they lived together** (who ate whom in the food web of the time, evidence found or likely; which the same
digs list), then the measurements it always had, under “This ground, measured”. Each animal's site asks “Who else lived here?”, and every step
has its way back. Where Halifax lay 50 million years ago the card now reads as the write-up did: no fossils listed here, the nearest sites the
Bighorn Basin about 3,500 km to the north-west and the Red Deer River about 3,700 km, thirteen animals within 4,000 km, “the less sure it is that
the same animals lived here”. *What it found on the way.* To group the cast every card had to say where it lived (land, fresh water, sea, air:
read once from the card's habitat, 34 cards pinned by eye), and the eval got the rules that follow (no sea reptile off the sea; a plant-eater
given no animal to eat in its web). The second rule found the Gastornis card still calling a plant-eater “a fearsome predator”, against the
paper already on the card (Angst et al. 2014) and the Paleogene food web; and the Hyaenodon card called a hyaenodont a nimravid that hunted in
packs. Both are corrected. Where the map draws sea but land animals' sites lie on the spot (La Brea, whose one-degree cell is mostly ocean) the
card tells it as land and says the maps are drawn to about a degree. *Checks*: 22 in check.cjs's block “A PLACE, TOLD WHOLE” (the cast worked out
again from the engine alone, six places, both devices, every sentence through the eyeroll test at its own moment), the new rules in
`tools/together.mjs`. *What it does not do, said plainly*: it tells only the atlas's 745 cards. The write-up's own animals are **leads, not
cards**: the hyaenodonts and oxyaenids, *Machaeroides* as the earliest saber-toothed mammal, *Borealosuchus* and the bite marks on turtle
shells, and the brontotheres beyond the one on a card (*Megacerops*; *Coryphodon*, *Hyaenodon* and *Gastornis* have cards too) each need a paper matched in Crossref and a date check against the fossil database,
which a cloud session cannot reach; nothing from the write-up was typed onto a card. Next for this: those cards, from Evan's Mac or once the
host is allowed; the sketch itself where the card now shows it at odds with its rocks (the Morrison drawn as forest beside seven salt and
desert-crust sites: a target for the land's colours, with the geography eval to hold it); and the same telling as the opening of a diorama.

*The write-up's leads, as far as the registry goes* (21 Dec; asked of Crossref by title words, a generic client; these are what it lists as
published journal articles — none has been read here, none has gone through `tools/verify_refs.py`, and nothing from them is on a card):
for **Ellesmere Island standing in**, Eberle & Greenwood, “Life at the top of the greenhouse Eocene world — A review of the Eocene flora and
vertebrate fauna from Canada's High Arctic”, *GSA Bulletin* (10.1130/b30571.1), and Eberle, Fricke & Humphrey 2009, “Lower-latitude mammals as
year-round residents in Eocene Arctic forests”, *Geology* (10.1130/g25633a.1); for ***Machaeroides* and the earliest saber-toothed mammals**,
Zack, Poust & Wagner 2022, “*Diegoaelurus*, a new machaeroidine (Oxyaenidae) from the Santiago Formation (late Uintan) of southern California
and the relationships of Machaeroidinae, the oldest group of sabertooth mammals”, *PeerJ* (10.7717/peerj.13032), and Zack 2018, “A skeleton of
a Uintan machaeroidine ‘creodont’ and the phylogeny of carnivorous eutherian mammals”, *J. Systematic Palaeontology*
(10.1080/14772019.2018.1466374) — the claim in the write-up is about the group, and the first title says it of the group, not of the one
genus; for ***Borealosuchus***, Brochu 1997, “A review of ‘*Leidyosuchus*’ (Crocodyliformes, Eusuchia) from the Cretaceous through Eocene of
North America”, *J. Vertebrate Paleontology* (10.1080/02724634.1997.10011017); for **the brontotheres**, Mihlbachler 2008, “Species Taxonomy,
Phylogeny, and Biogeography of the Brontotheriidae”, *Bulletin of the AMNH*; for ***Hyaenodon***, whose card has no source, Bastl & Nagel
2011, “Differences in the tooth eruption sequence in *Hyaenodon* (‘Creodonta’: Mammalia) and implications for the systematics of the genus”,
*J. Vertebrate Paleontology* (10.1080/02724634.2011.540052). **Not found**: any paper for *Borealosuchus* bite marks on turtle shells (the
registry's nearest is a bitten turtle shell from the Paleocene of Denmark, with no crocodile named in its title): until a paper is found
that line of the write-up stays off every card. To make the cards: each line through `verify_refs.py` with its card, the paper read for the
size, dates and sites, and the dates checked against the fossil database (Evan's Mac).

**21 Dec 2026: the design-book judge, climbed** (branch only, not on main or live). Evan, relayed: “the performance of the globe the way it's
shown we should be doing the same process”. One judge who did not build the screens was shown the 16 Dec live site and the branch unlabelled
(`tools/look/judge.mjs`, rubric `tools/look/rubric.json`, the bar in `docs/DESIGN.md`). **Before** (the live site, 12 screens): 60 of 84 checks,
all 12 screens passing the 30-second test. **After the first round of fixes** (20 screens, the diorama's among them): 118 of 152. What it faulted
was fixed one fault at a time, each with a check (`CLAUDE.md` › The design-book judge's list): Hudson Bay and the Baltic drawn as land today; a
symbol with no name beside it (rule 5); pins hanging off the Earth; names under a phone's card; no mark where the reader tapped; a block number
on the place card; an emoji for an animal with no outline; in the diorama, smooth trees in a stroked picture and a wader with no tail. *Then the
climb went wrong once, and that is recorded*: “no symbol without its name” alone removed things (close over the Mediterranean in 117 CE the Roman
Empire, the roads of Rome and the Great Wall were not drawn), against Evan's rule to arrange better and never remove; three older checks caught
it. **A name finds room** now: a course is named at the middle of any of its legs, an empire anywhere well inside its sketch, a dot with neither
side free under or over it. And three faults of the drawing itself: the wash of the sea at times stood as straight-edged blocks; the Ice Age's
coast ink lay as a stepped band; the Ice Age's plant map stood as tan polygons beside the ice. *The look eval caught a fault of its own harness*:
its first run on this build read 84.03 against a baseline of 84.57, “one name runs off the screen”; the name was one a moving frame had only
carried after the eval's own bench call, on a machine busy with another build. The bench hook now leaves a settled view, names are never placed
past any edge of the screen, and the evals are run with nothing beside them.

**21 Dec 2026: animals together** (branch only, not on main or live). Evan, relayed from his other chat: “more in depth of animal analysis
interesting connections ways to show their relationship and how they live together in the world and how the world moved”. *Research first.* The
atlas already held three kinds of evidence that had never been joined: the dig sites of the Paleobiology Database (`tiles/finds`), the cards' own
fossil sites, and the classic view's twenty food webs. Joining them showed what was wrong before anything was built: five food-web links joined
animals whose cards never overlapped in time (Hyneria eating Tiktaalik and Eusthenopteron, 7–18 million years its elders; Hylonomus eaten by a
scorpion 15 million years older and an amphibian 9 million years younger; a seaweed 200 million years older than its eater), one “fossil proof”
named no fossil, the Cryogenian's one “found” link rested on Tonian fossils, seven of the twenty webs had no verified paper, the Permian's note
said “proto-mammals … grazed” (no mammals, no grass), and the Mesosaurus card called a reptile “one of the first synapsids … part of the mammal
family tree”. All are corrected in the classic data, and the build now stops on each kind. *What is built, on the living globe.* An animal's
card says who it was **found alongside** (the same digs, counted, or the cards' sites within 50 km: 549 of 745 cards, 1,414 pairs; it says this
shows a shared place and age, not that they met), **what it ate and what ate it** (each line “Evidence found”, with what was found, or “Likely”),
and **how the ground has moved** under its sites (Mesosaurus: Brazil and Namibia about 6,700 km apart today, about 1,400 km at its moment, by the
plate model — the animal Wegener argued from). “The whole food web” opens a picture of it (every living thing a named disc, a line from each
meal up to its eater, solid where evidence was found, dashed where it is worked out) with the same in words and its papers; a link and “Take me
to…” reach it. *The eval* (`node tools/together.mjs`, ratcheted like the benchmark): rules that must hold and three measures — famous pairs found
alongside where the atlas itself says so, 8 of 8; food-web pairs the digs or sites also join, 31 of 52; food webs with a verified paper, 20 of 20
(13 before). *Checks*: 30 in check.cjs's block “ANIMALS TOGETHER” (every name and number worked out again from the data, one dig count counted
again from the tiles, all 20 webs walked on a desktop and a phone, every line through the eyeroll test at its web's own time), one in
`tools/test.js`, and the classic build's own. *What it does not do yet*: 21 food-web pairs are joined by no dig or site the atlas holds (two
places in one web, or digs past the three kinds the tiles keep: `--list` names them); the webs are still one a period, gathered from the place or
places each names, not one per site; the food web is not drawn on the globe itself; nothing yet says who lived *where* in a habitat (the diorama
is the place for that); the globe's own motion of the continents is the timeline's ▶, with no trail.

**21 Dec 2026: the diorama, in the manner of Evan's picture** (branch only, not on main or live). Evan, 20 Dec: “a bird's eye view of the
ages … at different fossil sites first … so then they have an idea of the type of environment” · “It's like a diorama view”, and of a picture he
sent (three long-necked dinosaurs on stroke-textured grass cut by deep blue channels): “Something about this art style speaks to me”. The Kem Kem
rivers are the first site (`#/diorama/kemkem`, three ways in from the living globe). *What is drawn.* A true plan at one scale, turned 60° so the
river crosses the page (an arrow says where north is), filled with short strokes of one size on the screen; the five dinosaurs stand on it as
cut-outs of the site's own outlines by PhyloPic's artists (each credited on its card, and said to be a relative's where it is), in a muted tone
with one bright line along head and neck; they walk, stand a while and walk on; the fish, the crocodile relative, the turtles and the pterosaurs are
broad shapes drawn in code. It opens close: on a desktop the Spinosaurus is about a fifth of the picture's width, as his picture's animals were.
*What it holds to.* Every part of the ground rests on a decision of the site's brief; the animals and lengths are the site's own list; the moment
is imagined and the page says so; no colour is claimed; there is no grass (the plants at the water are leafy rosettes; the guardrails read the
scene's words at its own time). *Checks*: 33 in check.cjs's two diorama blocks, both devices. *Not done*: the manner has not been judged against
his design book's rubric yet (that is the next piece: a Before Us section of the book, then judge checks in the look eval); one site only (the
Morrison and White Sands are next, each needs a brief and its outlines checked by eye); the swimmers are plain shapes; no sound, no day and night.

**20 Dec 2026: the blind judges' phone list, P1–P10** (branch only, not on main or live). Four judges were shown phone pictures of the
16 Dec live site and of the branch, unlabelled, and scored each out of 10 (6.05 → 7.07). Their faults became a list, fixed one at a time,
each with a check: P1 the life list's dates whole and a key for its strip; P2 Layers as a sheet with the whole Earth above it; P3 the gold on
an animal's card named; P4 the Earth below the title with a card open, its haze too; P5 a “?” part says which line it explains; P6 no land's
or sea's name hangs off the Earth (moved in along its own line; before, about a third of the names shown crossed the disc's edge in views
near the rim); P7 the landing on a phone (no “Classic view | The drawn globe” and no bare counts; the older views lead “How this globe is
made”); P8–P10 and S1–S3 smaller ones (see `CLAUDE.md` › The blind judges' phone list). What it did not fix: the judges' wish for a more
painterly close view; that is the next direction (Evan, 20 Dec: a bird's-eye diorama at famous fossil sites).

**17 Dec 2026: You beside them** (branch `feat-beside`, not on main or live; the third of the first features judged worth learning from Google
Earth, Vigil and others — Evan: “consider some features Google earth has or even apps like this one ... We are getting on the right track”; the
judges' rule 9, *begin where the reader stands*: the reader's own body is the yardstick). At the head of an animal's card on the living globe the
animal is now drawn to scale beside a child of the reader's height, with one sentence worked out from the two numbers: “Up to about 13 m long:
about nine ten-year-olds lying head to toe.” It is the classic view's entry figure made again in the app (`app/src/GlobeBeside.tsx`), and it adds
no chrome: it takes the place of the card's big picture and its three chips, which are one quiet line under it, so on a phone the title, the
drawing, the sentence and when the animal lived all show without scrolling. *What it holds to.* The size is the card's own, read once in the
export (`app/scripts/size-of.mjs` → `life.json` `len`, `lk`, `lq`), never typed and never parsed in the app; the card's own “up to”, “or more”,
“under” and “perhaps” stay in the sentence. A wingspan is a measured line, never an outline stretched to fit. One of the human family is a measured
line of its height: no outline of theirs is used until it is checked against the bones. An outline is laid to the size along the line of its own
body (`tools/build_sil_extent.py`), and eight outlines that cannot be (coiled, curled, seen from the front) get the line instead. A relative's
outline says whose it is right under the drawing, with its artist. Under 30 cm the animal is a mark beside the child and is drawn again, larger,
and labelled so; under 12 cm the sentence says it would sit in your hand. A card with no length says so and draws nothing. The child is a
ten-year-old, about 140 cm, until the reader taps “use my height” and types one number; it is kept on the device under the classic view's own key
(the two views share it) and sent nowhere. *The counts* (the export prints them): of 745 cards, 569 give a length (11 of them across, or a
shell's), 22 a wingspan, 87 a height (44 tall, 27 at the shoulder, 16 of the human family) and 67 nothing to draw to scale (microbes, “duck-sized”,
a skull alone, 9 of the human family whose height is not known); 536 are drawn as an outline to scale and 142 as a measured line. Against the
classic view's `c.len` (the largest number anywhere in the size text): the same on 673 cards, different on 5 (Endoceras 3.5 m not 6, Dunkleosteus
4 m not 9, Diplodocus 25 m not 30, Giraffatitan 13 m tall not 23 m long because its outline stands, the aye-aye 40 cm without its tail), and 6 get
no drawing where the classic drew a skull's or a fragment's length as the animal's (Cameroceras, Pneumodesmus, Sinophoneus, Hadrocodium, Vintana,
the Messel moths). *Checks*: 13 a device in `check.cjs` (the scale to the pixel on a laptop and a phone, measured from the child and from the
animal separately; the sentence's number worked out again; every card's size one its own words state; no outline stretched or borrowed; the
height in no request, address, cookie or shared link), and one look-eval scene (`p-66-animal`, the phone's Tyrannosaurus card). *Still to judge
on a real phone*: beside a sauropod the child is about 5 px tall, and only the dot and the words under the drawing say who it is; whether “use my
height” is found without being told, and whether the number pad leaves the card in view above it; whether an animal seen from above with its head
up (trilobites, sea scorpions, ammonites) reads well with an upright line while the sentence says “long” or “across”. *Still open*: the outlines'
lengths are worked out from the pictures, close but not exact (an animal drawn bent comes out a little big; all 427 were looked at once on
contact sheets, by the builder, not by Evan or an expert); the classic view still draws by its own `c.len`, so the two views disagree on the 11
cards above until it takes `len` from the same reading; the human family waits for checked outlines; no postcard carries the drawing yet.

**17 Dec 2026: The Earth, then · Your ancestor, then** (branch `feat-then`, not on main or live; Evan, sending a screenshot of Vigil: Live
Earth, an app that says its moment in a headline, a sentence and three figures: “consider some features Google earth has or even apps like this
one … We are getting on the right track”; the first two features of the judged list in that research, built together because the ancestor closes
the paragraph and leads the life list). *Built* (`app/src/GlobeThen.tsx`): **one line under the period**, at most 20 words, from fixed templates
— the shape of the land by the names lettered on the globe, warmth against today, the ice as the map draws it, the eruption or impact of the
moment — each clause only when its data exists (“No one knows where the land was this far back” before 1.8 billion years ago; no temperature
before 540 million); a tap opens **the card**: a small tracked line (period · time) and a serif headline, a paragraph of at most 60 words whose
bold values each open how they are known (a “?” part with its papers, the eruption's own card, the ancestor's stand-in), one clause from the
reader's town when one is set, at most three figures between hairlines with today's beside each (warmth; the sea level in the last 3.6 million
years, else the seas over the continents; how far the map's ice reaches), **Already here · Not yet · Gone** from the guardrails' firsts and
lasts with each one's distance in time and paper, and the temperature's curve under a sentence counted from it. **Your ancestor, then**: the
classic page's own line (`YOU_LINE`) exported into `globe.json` with its `j:you` papers (the build stops on a gap in time or a stand-in with no
card); it closes the paragraph and is the pinned first row of “Life then”, with “Shown: X, a close cousin, not the ancestor itself. It lived
…”; the stand-in's card opens at the reader's moment and offers “Take me to its time”. No AI, no chance: the same moment gives the same
words. *Replaced, so the chrome is net down*: the climate line and its card (the card's lower half now), the note “the land is drawn flat”
(a clause of the line now), the opener paragraph in the header, and the laptop's list of moments beside the title (it repeated the bar's marks
and the first offers of “Take me to…”). A phone's header went from three stacked lines to two (period, line). *Chosen, and why*:
(1) **the line and the opener on a first visit**: the line is the moment's own from the first frame, at Today too (“Our Earth today, as
satellites see it. Drag the timeline to go back 4.6 billion years.”), and the opener's sentence (“Our Earth as it was, drawn from the
evidence.”) moved into the hint's pill above the time panel, with what to try first; so a first screen says what this is and what to do at
Today *and* on a shared link to another moment (there the line is that moment's, and the pill says what this is, to drag and to tap), and a
phone's header never holds three paragraphs; the pill goes at the first touch, the line stays. (2) **Beside a card on a wide screen** the line
is wrapped to the title's column (at most 410 px) and, between 601 and 1,199 px, steps aside while a card is open, as the climate line did on a
phone: at 1000 × 640 its words would have lain on the Earth, or pushed it under the card (the fault of 16 Dec, when a folded opener's width was
counted). (3) **The headline is “The Earth, then”** with the period and the time in the line above it, not the time alone as the judge wrote:
the header already says the time in large type a thumb away. (4) **The figures are rows, not three columns**: each carries its caveat in its
line (“how far the map draws ice. Approximate.”), which a 105 px column cannot hold on a phone. (5) **Ice is only ever what the map draws**
(`W.iceReach`, a read-only accessor added to `engine.js`, not a copy of its table): its caps' reach, and of the records' sheets only those of a
million km² or more (Patagonia's mountain ice had read as “62° from the South Pole”); “great” from 10° past today's. (6) Before 1.8 billion
years ago the words on the Earth no longer repeat the line (“The globe shows only the sea”, and when the oldest map begins), and they ride on
the Earth's middle, so a phone's card no longer lies across them. (7) At a shared edge of the reader's line the older span holds, as the classic
page has it. *Checks*: at twelve fixed moments and every plate check.cjs works out each number in the line, the paragraph, the figures and the
curve's sentence again from the engine and the exported data, holds the word limits, and hands every rendered sentence and every span of the
line to the eyeroll test (`read()`); the same words from a fresh page and after other moments; the first screen at Today and on a link; two
look-eval scenes added (a phone at 252 million years ago with the card open; a small laptop at Today). *Still to judge on a real phone*:
whether the bold values read as things to tap (a dotted underline, and smaller than a thumb's 44 px inside a paragraph); the gap between a
one-line header and the Earth (the line keeps three lines' room so the Earth does not jump as the words change); the card at 20 thousand years
ago, whose third figure starts at the fold of the bottom sheet; `text-wrap: balance` and `:has()` on an older iPhone (the card is readable
without them, less tidy); the first visit's pill, two lines now, over the Earth's lower rim on a laptop. *For the lead*: the look eval needs its
baseline for the two new scenes (`--update` after looking), and the share eval's phone/landing and phone/time re-run. *Open question for an
expert's eye*: the seas figure (16% of the continents under the sea 150 million years ago against 25% today) is the engine's own, from the maps
of land and sea, and the card says how it is counted (drowned edges to about 1,400 m); a reader may expect more sea over the land in a warm
age with no ice caps drawn, so it is worth an expert's look now that it is a headline figure and not a line of small type.
*Decided by the lead, 20 Dec 2026*: the figure no longer sets today's share beside a past map's (“21% then, today about 25%” at the end of
the Cretaceous read as less sea over the land than now). The maps' own numbers show why it is not a fair yardstick: from today's map to the one of
5 million years ago the share falls from 25% to 19%, more than the sea moved, because today's sea floor is measured and an older one is worked
out. The figure now reads “as the map of that time draws it”, and the small print gives today's number with that reason. Still worth an expert's look.

**17 Dec 2026: smooth motion 1, turning — a name is a grab, and a turn writes only what changed** (Evan, from his phone: “the movement needs to
be reactive and buttery smooth … if that requires a new approach then so be it”; branch `smooth-1`, not on main or live). The turn was measured
with every WebGL draw cut to one pixel, so the page's own work can be timed in headless Chromium by the processor's time, not the clock's; an
independent judge read the figures and listed nine fixes. These are the first three (`CLAUDE.md` › The living globe names the functions).
*1. A press on a name is a grab.* A drag that began on a name did nothing (0° turned; in 1500 CE the names cover 11% of the Earth's disc on a
desktop, 8% on a phone). The controls now listen on the host, which holds the canvas, the lines and the names: a press on a name waits; let go
within 6 px it is a tap and the card opens, as it does from the keyboard; once it has moved 6 px the hand has the Earth, holding the point then
under it, and no card opens. A second finger makes a pinch at once. The page's cards and panels are outside the host and never turn the globe.
*2. The lines* (trade routes, walls, roads, a belief's travels): each of the 46 paths was rewritten on every frame, an empty string to each one
whose layer was off. A path is now written only when its string changes, a hidden layer's once, each point to the half pixel (whole pixels made
a straight sea route a line of small kinks on a phone's screen: looked at, `LINE_Q`).
*3. The names*: nothing is read back from the page (each mark keeps what its element holds), and the pass that chooses which names are shown runs
on every third moving frame, the names only carried on the two between; what stands when the hand stops is always a full pass's, and then the
loop rests. *Measured* (median processor ms per drawn frame while a hand turns the globe for 10 s, base → after; phone = 390 × 844 with the
processor slowed 3×): the page's script, 1500 CE with the lines on, desktop 0.92 → 0.84, phone 3.27 → 2.84; 150 Ma, desktop 0.50 → 0.42, phone
1.73 → 1.63; 1500 CE with Trade routes and Great works off, desktop 0.53 → 0.46, phone 2.71 → 1.44 (and its style work 2.07 → 1.58, script and
page work together 7.81 → 5.04); writes to a line's path per frame with those layers off, 46 → 0. *What it did not buy, said plainly*: with the
lines on and the globe turning, every line in view moves on every frame, so it is still written and painted again: the browser's painting of
the lines' layer (8–9 ms a frame on the desktop) is as it was, and so is the style work of moving thirty-odd names. That cost needs another way
of drawing, not fewer writes; the judge's list for later has it (the lines drawn in the globe's own picture as ribbons, the names from one
sheet of lettering, the buttons kept for the keyboard and the cards).
*Checks* (`app/scripts/check.cjs`, the block “THE HAND ON A NAME, AND WHAT A TURN WRITES”, 9 on a desktop, 10 on a phone): a 120 px drag of
a real mouse or finger begun on a name turns the Earth more than 5° and opens no card; a tap and the keyboard still open it; a drag on the
title turns nothing; a second finger makes a pinch; with the lines' layers off a turn writes to no path; no name's style or class is read back
(counted by wrapped getters); full passes on every third moving frame; the names at rest equal a fresh full pass; the loop then asks for no
frames; with the lines on a still frame writes nothing. The picture at rest is unchanged: `hash()` at 150, 66, 20, 0.02 and 800 Ma equals the
base build's on both devices, and so do the names shown.

**16 Dec 2026: ready to share, first climb** (branch `share-climb`, not on main or live: Evan's yes first). The share eval (`tools/look/share.mjs`,
rubric `share-rubric.md`) scored the live build 65.7 (phone 62.9, laptop 68.5); after this climb 74.4 (phone 73.8, laptop 75.0; run
`~/.cache/before-us/look/2026-12-16-share-c3`). Changed, nothing removed: a one-line opener and a first-step hint
on the first screen; phone cards tall enough for their title, first line and button, the Earth moved up above them; the Layers panel opens on
eight with “More layers”; the place card leads with a plain sentence, its plate's speed in plain words; the “How this globe is made” parts
in short sentences, every claim and source kept; ages in words (no MYA, Myr); no type a reader needs under 12 px; 44 px touch areas on pins and
“?”; a bigger Earth on a phone with no stranded word on the climate line; the search box opaque; eruptions and impacts named at the rim. Still
between the site and sharing: an independent judge's re-score (this climb's screens were judged by the session that made them); the phone's
header is text-heavy on the first screen; the Layers and life panels still cover much of a phone's globe; the place card's height line repeats
its lead; the classic view on a phone is a desktop page squeezed.

**15 Dec 2026: Evan chose** (“I don't really care about this place through time … it was showing I was in like India … Search and shareable
links. And work through the Permian. And yeah, break out the how this globe is made. A question mark beside each thing it explains. Fix the
time controls.”). Shipped: **3 Take me to…** (with the firsts and lasts), **9 a link to a moment** (time, view, town, open card; no postcard
yet), **the “?” parts** of “How this globe is made”, and **the time panel** in three rows (the moments in Take me to…, true scale and the dial in
the bar's “?”). Idea 2 is dropped. The “India”: not reproduced — every town, tap and pin checked lands where it should; most likely a tapped
ground followed and left on the device as “This ground”, so a followed ground is now named by its nearest town, and “Use where I am” is there.
**The Permian on the living globe** (survey 300–252 Ma: each climate rock where it lay, against the drawn cap and the land's colours): the southern
cap had held at 39–31° through 286–280 Ma, so 67 of the 188 coal sites of 290–252 Ma (the Glossopteris swamps) lay under ice at 286 and the pins
of Glossopteris with them, though the rocks put stones left by ice all over Gondwana only in 299–290 Ma. Now the cap follows the rocks: at its
greatest about 296 Ma (57 of 72 of those stones inside it), gone by 290, with sea ice in the far south for eastern Australia's glaciers until 260
(Montañez & Poulsen 2013; Fielding et al. 2008, now verified for `m:ice`); and coal in the cold is forest, not tundra (23 coal sites at 286 had
been). Checked in both the classic page and the globe; said in “How this map is made” and the globe's ice “?”. Shipped 15 Dec (4a6d91d).

**The Carboniferous on the living globe** (survey 360–300 Ma, the same way): the cap had held at 10–14° through 352–340 Ma, in a Mississippian the
temperature curve puts at 19–21 °C, with none of the five stones left by ice of 359–331 Ma within 35° of the pole. Now a small cap stands for the
ice about the end of the Devonian (Isaacson et al. 2008, verified for `m:ice`), none from 355 to 334, then the ice age's cap grows as before (from
325 Ma its stones lie in a ring 30–50° from the pole, Argentina, eastern Australia and Arabia, as moderate ice sheets from several centres would).
And in the coal-forest age the low ground beside coal is swamp: at 306 Ma the coal had been mostly plain forest (45 of its land sites); now it is
swamp or rainforest, boreal in the cold north. Shipped 15 Dec (ca30bad).

**The Devonian on the living globe** (survey 400–358 Ma): the land had been low green to 385 Ma and then forest everywhere it could grow the
next million years (88% moss, then 62–87% forest). The first forests grew on wet lowlands, and only the seed plants, at the very end of the
Devonian, left the wet ground for drier uplands (Algeo & Scheckler 1998, verified, now also for `m:landcover`). Measured on the Devonian land,
the sketch's dryness is nil on most of it; height carries the spread (half the land under 300 m, a tenth over 1,100 m). So the forest now
climbs from the shore: 3% of the land at 384, 12% at 380, 45% at 375, 65% at 370, 88% at 358, the uplands and the dry ground's scrub last;
before 385 the uplands over 800 m are bare. The end-Devonian cap had been 14°, reaching none of the stones ice left of 383–359 Ma (55–72° from
the equator at 360 on our plates: Brazil, Niger, Bolivia); it now reaches past 60° with sea ice to 52° over 362–358, so five of the six lie
under it (the sixth, in the Appalachians at 30°, is from mountain glaciers). Checked in both the classic page and the globe; said in “How this
map is made” and the globe's “?”. Shipped 15 Dec (3621137).

**The Silurian on the living globe** (survey 446–420 Ma): the cap had shrunk from 30° at 442 to 14° by 436, so none of the climate rocks' stones
left by ice of 444–419 Ma (Brazil, and one in Sudan; 37–72° from the equator over 440–434 Ma on our plates) lay under it. The cold that began in the
late Ordovician lasted into the Early Silurian (Finnegan et al. 2011, now also for `m:ice`) and ice came and went in Brazil through the Llandovery
(Grahn & Caputo 1992, verified): the cap now holds at 26–30° to 434 Ma (three of the six under it by then) and is gone by 431. And the land's sketch
had drawn no cold at all until the greening passed its threshold on the coasts about 432 Ma, so at 430 14% of the land flicked to tundra for one dip
of the temperature curve, while the Hirnantian, 7 °C colder, had none: before the forests cold ground is now tundra only beside the stones the ice
left (1% of the land through the Silurian). The hex map's climate line said “no plants on land yet” on every bare tile, the Devonian's uplands
too; now only before 470 Ma. Shipped 15 Dec (6050152).

**The Ordovician on the living globe** (survey 484–440 Ma): the land had been bare until the greening passed a threshold on the coasts about 458 Ma
and then half of it low green within a few million years; the first land plants are known from spores of about 470 Ma (Rubinstein et al. 2010,
the guardrail `landplants`, now also for `m:landcover`), so they now spread over the wet coasts in patches over thirty million years (1% of the land
at 462, 7% at 458, 33% at 450, 51% at 440). The climate rocks' stones left by ice of 470–444 Ma, almost all from the Hirnantian, had made tundra
beside them from 470, twenty million years before the ice: before the forests they now make it only while the age has ice. The cap at its
greatest had reached 40° from the pole for a moment, over 14 of the 24 stones; a great ice sheet lay over North Africa (Le Heron & Dowdeswell 2009,
verified) and the stones lie across Gondwana, from the Sahara to Arabia and Brazil, so it now reaches 40° from the equator on land over 445.5–444 Ma,
over 18 of them, the rest beside it in Bolivia, Nova Scotia, Germany and South Africa; its sea ice stays at 44° (to 34° it was a white disc over
a third of the southern ocean). Shipped 15 Dec (0829eb6).

**The Cambrian on the living globe** (survey 540–485 Ma): no ice, no land plants, 22–25 °C, salt and a few hot-climate clays in the rocks. All of
the land was one bare brown, the dry belts and the ground beside the salt too, so nothing on it said what the rocks say. Now dry land with no plants
(where the sketch would put scrub or desert) is sand: 7–10% of the land, nearly all the salt on land on it (17 of 17 sites at 530), none of the
clays; and so is the Devonian's dry ground the forest has not reached, so the sand runs on unbroken (10–13% from 470 to 370 Ma, then scrub as the
plants arrive). This is the last period with heights; before 540 Ma the globe draws the plate model's land flat. Shipped 15 Dec (b829255).

**The evidence lens on the globe** (idea 1 of 14 Dec; Evan: “Proceed”): “How sure are we?”, a button beside Layers, opens a bar over the timeline
with the paintings' three stops. *Without what is painted*: the grain below the maps' degree, the patches, the coasts' uneven reading, the chop and
the Ice Age ice sheets' height go (the fine detail at 150 Ma drops as `octaves(0)`). *Only what was found*: the plate model's land, its heights,
coasts, colours, seas and ice turn to pencil (relief shading on paper, the sea a cooler paper with its waterlines), and the fossil finds (37,113 at
150 Ma) and climate rocks (230) are drawn in colour, inked, with the animals' sites; today stays in colour (satellites, surveys, soundings); before
540 Ma all the land is pencil. The words say which is which and give the counts, and its “?” says how each is known (Merdith et al. 2021, Scotese
& Wright 2018, the Paleobiology Database and why its finds map where people dug, Raja et al. 2022). A link carries it (`sure=`). Checking it found an older fault: the time panel growing (the bar opening) fitted the
whole Earth again and threw a close view away; now it does so only if the reader was not closer in. Shipped 15 Dec (d35aa05). Next: ride the
plate, then and now, the postcard, the tidy-up, if Evan agrees.

**15 Dec 2026: taste and presentation** (Evan: “Skip ride the plate, I want the taste and presentation to be improved”). Nothing removed; arranged
better (from the 14 Dec list below). The other views are quiet words beside the search (“Classic view · The drawn globe”), not two pills
competing with the title. The tools under the timeline are one set: each an icon and a word, a count in quiet type instead of a yellow or green
badge, all one height; on a phone one row of six (Find, Layers, Life, How sure, My town, About) with a word under each icon, as a phone's own tab
bar is (it had been two rows). **The names are thinned by how big the Earth is on the screen** (`wantsName`, `globeR` in `placeMarks`): the land,
seas, paintings, eruptions, impacts and the town are always named; on a phone's whole Earth the faiths are their rings and the trade routes their
dashes, the cities the four biggest, the animals the three best known; closer in the rest are named; a name with no room (or that would run off
the screen) steps back to its dot, and a touch names it. The moments beside the title are dated and joined by a thread; the timeline's marks are
small and quiet, brighter in the stretch the handle is in; a card's facts read down the card, each label over its words (beside the labels the
words had a third of the card); the sky's rim is a soft haze, not a neon line. Checks: the dock, the place card, the names (phone, far and near). Shipped 16 Dec (b6439df; app 283 passed, page 433 passed).

**16 Dec 2026: evals, a hill climb, and the geography eval** (Evan: “do an eyeroll test on the presence, effectiveness and adequacy of the
deterministic systems … Why haven't you suggested building an eval? Likewise a hill climb” and “run eval on the geography features too”).
*The deterministic systems, audited*: the rule (everything on screen a function of the data, the moment and the clock) was held only by
reading; now `tools/test.js` scans the page's and the app's sources for `Math.random` (the quiz and “Surprise me” only), and check.cjs draws
150 Ma from a fresh page and again after other moments and a card, and holds the two the same picture to the pixel (`__globe3d.hash()`) with
the same names. *The look eval* (`tools/look/look.mjs`, `analyze.py`): 23 fixed scenes measured the same way every time (names: how many,
overlapping, cut by the screen's edge, legible at WCAG's 4.5 against the pixels round their letters; cover; the Earth's share; the smallest
type; the land's colour, contrast and sharpness; drift; sameness), each scored out of 100, ratcheted. Its first finding: the names were
legible less than half the time (pale letters over sand and ice, blue sea names on blue sea, a ring of half-faded names at the rim). With a
cartographer's halo, lighter colours and a narrow fade at the rim the score went from 72.77 to 82.97 (legible names 0.36 → 0.71 on today's
desktop, 0.4 → 1 at 66 Ma). Still low: the Ice Age (66–68: pale land and ice under pale names), 150 Ma up close (soft: contrast 1.7), the
pencil lens (no colour, by design), the phone's 9.5 px type. *The hill climb* (`tools/look/climb.mjs`): moves only presentation settings
(`LOOK0`: relief shading, colour strength, exposure, the size from which lesser names appear) against six fast scenes, a step at a time,
kept only when the score rises and nothing is worse; its best goes in by hand after a look. Not yet run to the end.
*The geography eval* (`tools/look/geo.mjs`): does the globe draw what its evidence holds, so a reader sees it? The benchmark's named sea
facts drawn; land and sea on a 3° grid at eight moments against the engine (0.99 agree, away from coasts); relief texture on mountains
against plains (2.6×); three layers switched (all visible); ten great lakes at their middles; ten places at the last glacial peak; the land's
and seas' names over their own ground. It found, and this release fixes: the Caspian drawn the palest water on the screen though the page
calls it a plain middle blue (a slope test switched it off); the Ice Age's polar desert near-white beside the ice, so the ice's edge was lost
over England, Germany and Alaska; a dot near the rim lettering its name across another land (the Haudenosaunee over the North Atlantic) or
off the Earth. *Then open, now drawn (below)*: the globe did not draw the land the sea reached at its highest (the atlas map's blue ripples,
Kocsis & Scotese 2021), so Borealopelta, found in sea rocks, and the Gogo reef stood on dry land on the globe. Chicago, at the very edge of the ice at 21,000 years, is drawn just outside it (the edge's smoothing).
Two facts the engine itself misses (Isotelus at Churchill, Spinosaurus's Bahariya site) are the benchmark's targets, not the drawing's.
*xQc's approach* (16 Dec; the streamer builds a Roblox game, “Rot Run”, live with Claude Code: plain words and sketches, several sessions at
once on cars, the island, graphics and gameplay, “swarms”, and he plays each change in Roblox Studio —
[Dexerto, 11 Dec](https://www.dexerto.com/twitch/xqc-is-building-a-roblox-game-with-claude-and-his-ai-workers-already-took-a-break-to-play-it-3436077/)).
What to take: *play it after every change* (for us the look and geography evals are that playtest, run the same way each time); *know what
good looks like* (the measures are calibrated by eye: bless only after looking, and Evan's picks are the reference); parallel agents only
with separate files and a shared contract, and a fresh reviewer for each; and a budget — an OpenAI Codex developer puts more than two agents at
once as mostly wasted tokens ([The Decoder](https://the-decoder.com/ai-agent-swarms-are-a-massive-waste-of-tokens-with-zero-quality-gain-says-openai-codex-developer/)).
Reports of his token bill and of deleted prototypes could not be confirmed and are left out. Shipped 16 Dec (3f23a37): look 82.97, geography 0.99 coast, check.cjs 285, tools/test.js 434.

**15 Dec 2026: what's out there** (Evan: “do some research too on what's out there … not directly narrowly scoped dinosaur or globe comps but
other cool things people are doing with AI code”). Read 15 Dec; what to take from each:
- *Deep-time globes are now a crowded field*, most on the same data (Scotese's PaleoDEMs): [Atlas of Time](https://github.com/alexvb11/atlas-of-time)
  (750 Ma, three.js), [Paleo Earth](https://paleo-earth.com/) (540 Ma, with an AI assistant), [WhenEarth](https://whenearth.org/) (717 Ma),
  [World Evolution](https://github.com/danieltedwards/world-evolution) (4.5 Ga, hatches what is hypothetical, as we do), [Chrono·Earth](https://github.com/hoai2k/earth),
  [PDMap](https://github.com/andytradewave/pdmap) (fossil localities on globe.gl), [Earth Deep Time](https://github.com/Liber1917/earth-deep-time), and the
  original [Ancient Earth](https://www.planetary.org/articles/3021) (Ian Webster). *Our difference is the evidence*: every layer sourced and verified,
  “How sure are we?”, the fossil record per animal, the people who found it, recorded history on the same globe. Theirs is simplicity: one screen,
  few controls. Keep cutting chrome; never cut the evidence.
- *The Earth's inside*: [Terrascan](https://github.com/bowd/terrascan) turns the globe inside out with PREM and seismic tomography, and says its
  lateral features are a synthesis, not a measurement; [Planet interior cutaways](https://freetoolonline.com/space-3d/planet-interior-cutaways.html) marks
  each layer measured or modelled. Both fit our own rule (say what is measured and what is worked out). See “Beneath the ground” below.
- *AI-built 3D on the web*: WebGPU and three.js's shading language (TSL) are the year's trend ([Utsubo's 2026 list](https://www.utsubo.com/blog/best-threejs-websites-2026));
  whole games and worlds are being made with coding agents ([Vibe-Coded Games](https://github.com/delightc123/Vibe-Coded-Games), [webgpu.com showcase](https://www.webgpu.com/tag/showcase/));
  Gaussian splats now stream in a browser on a phone ([Spark 2.0, World Labs](https://worldlabs.ai/blog/spark-2.0); [Visionary](https://arxiv.org/abs/2512.08478)). For us:
  WebGPU later, once Safari's is everywhere; a painted site as a splat world you can step into would be *imagined* by a model, so only with the
  brief's statuses on it and Evan's say (the 1 Dec rule: no 3D models for now).
- *Explorables*: Bret Victor's [explorable explanations](https://worrydream.com/ExplorableExplanations/) guide the reader's attention to a phenomenon
  rather than handing over a widget; Nicky Case's [Nutshell](https://blog.ncase.me/archive) makes expandable explanations (our “?” are this); scrollytelling
  won at least 13 of 27 Information is Beautiful awards in one year ([an analysis](https://datavizuniverse.substack.com/p/insights-from-the-iib-awards)): guided
  stories on the globe (idea 10, 14 Dec) are the most proven next step. A [GSA Today study](https://www.geosociety.org/gsa-today/september-2023/paleogeographic-maps-audience-insights-on-portrayal-of-ancient-terrain-and)
  asked readers how ancient terrain should be drawn: read it before the next look change.

**16 Dec 2026: the sea at times, and a bar that zooms.** *The sea at times* (the geography eval's open item): the land the sea covered when it
rose highest (Kocsis & Scotese 2021) and the soft spots where sea creatures' own fossils show a sea both maps leave dry are drawn on the living
globe as the atlas map draws them, a watery wash and rows of small ripples a pixel or so wide at any distance; the place card says so (“The sea
at times”, with the digs and kinds where fossils show it) and its “?” says what the ripples mean and that each map stands for 5 million years.
Making it found a fault of its own: a fossil spot's radius was measured along a direction the plates had turned east–west, stretched twice, so
near the poles a 220 km spot reached ~300 km and drew the sea over the Siberian Traps; each spot is now its true size. *The bar zooms* (Evan,
of the classic view's range chips: “select the different periods to quickly change the range of the slider? That's convenient”): the names
under the timeline bar are buttons; the Mesozoic makes the bar the Mesozoic, its names its periods, the Jurassic its epochs (ICS, as the
classic timeline has them), “‹” back up; the zoom is a window on the same bar, so it glides and nothing jumps. *Measured*: the app's 288 checks
pass (one new for each); the geography eval now finds 13 of the 15 named sea facts drawn as the papers have them (10 before: Borealopelta at
sea, Dunkleosteus and the Gogo reef), every one as its engine says, the sea at times drawn at every point away from its edges and kept off 99.8%
of the dry land beside it. Blessed on purpose, after looking: the relief measure 2.631 → 2.605 and the coast 0.9908 → 0.9902, because the
Earth is drawn a pixel higher (the names row under the bar is two pixels taller) and the measures' windows on the rim and coasts moved; only 5
of the 250 plains points whose texture changed at 300 Ma lie near ripples. The look eval 82.97 → 83.1, blessed on purpose: the land's colour
is a little less strong at 66 and 150 Ma, where the wash now covers what the sea had just left (the middle of North America at 66 Ma), and
one name, Pliosaurus at 150 Ma over the wash in England, is now just under WCAG's 4.5 (4.07). `look.mjs --again` measures the last run's
pictures again, as `geo.mjs --again` does, so a run can be blessed after looking without drawing it twice. Still open: the Kem Kem's and
Isotelus's places (the engine's own land and sea, a data question), Chicago just outside the ice, three continents' names over sea. Shipped 16 Dec (fa4a899): look 83.1, geography 13 of 15 sea facts, check.cjs 288, tools/test.js 434.

**16 Dec 2026: turned like a knob, and a compass** (Evan, 16 Dec 2026: “One or two finger control for the knob turn style. And a reset
orientation button”). North no longer has to be up: two fingers twist the globe on a phone (about the point between them, once past 12°, so a pinch
alone never turns it), and one finger, or the mouse, that starts on the space round the Earth turns it about its middle as a dial (Shift or the right
button anywhere on a desktop); let go while turning and it turns on a little and slows. The grab, the flick, the pinch and the page's own glides all
keep the turn. The light stays over the reader's shoulder (worked out from the screen's own directions). A compass shows where north is (under the
title on a phone, above the time panel at the left on a wide screen): a tap puts north back up, and, north up and closer in, brings the whole Earth
back. A shared link carries the turn. The account's paragraph on the light says how. Checks on both devices: the dial (40°, needle and words), the
grab and the flick with north turned, the compass's two taps, the twist (phone) or Shift-drag (desktop) without zooming, the dial's spin, a shared
link's turn. Still to judge on a real phone: whether 12° is the right threshold, and whether a one-finger dial from the space round the Earth is
found without being told (the compass appears turned the moment it is used, which is the hint).

**16 Dec 2026: the hand holds the Earth** (Evan, 16 Dec 2026: “the movement needs to be reactive and buttery smooth”). OrbitControls is gone from the
living globe: its damping moved the camera 7% of the way to the hand each frame, so the globe trailed a quarter of a second behind a drag and drifted on
after it, and it turned the same angle per pixel close in as far out, so near the ground the land ran from the finger. `app/src/globeControls.ts` holds
the point under the finger under it at every frame (Newton's method on the camera's two angles, north up), glides on after a flick and slows over about
0.4 s (the speed read from the pointer events' own times), stays put after a release that paused, pinches and wheels about the point under the hand,
comes halfway down on a double click. The moving frame's sharpness is fitted to the device from the time between moving frames (smaller below about
44 a second, up to the still picture's own where the device keeps up, so a fast machine shows no change when the hand stops; remembered on the
device). (Leaving the belts' patches out of a moving frame was tried and dropped: a coast's green faded as the hand moved.) Measured in a model of the controls over 3,000 random drags: the point stays within 0.06° of the finger except where
north-up cannot follow it (grabbing near a pole); in the page, 0.0° after each frame. Checks: grab, flick, pause, pinch (phone), wheel (desktop).
Still open: scrubbing time is as quick as a moment can be built (a quick moment at most every 1.5 builds' time); keeping the moments a hand has
passed would make going back over them instant.

**16 Dec 2026: beneath the ground — the crust as a shell** (Evan, 15 Dec 2026: “We need to cue up the layers underneath. How the crust is like a
shell”). A layer switch, “Beneath the ground” (and a line in Take me to…): a corner of the Earth is cut away towards the reader, upper right, as a
geologist's block diagram is cut, and the layers show on its three faces, to scale from PREM (Dziewonski & Anderson 1981): the crust, the stiff lid
of the plates to 80 km, the upper mantle to 670, the lower mantle to 2,891, the liquid outer core and the solid inner core from 5,149.5. The crust
at the rim is a sketch from the heights of the moment (7 km under the deep ocean, 35 under land at sea level, a root under mountains, Airy 1855).
A slider from true scale — on a desktop the crust is a line under two pixels, “if the Earth were an egg, its crust would be thinner than the shell”
— to “stretched to see”, the card saying how many times thicker each part is drawn. A tap on a face names its layer; the card says for each what
was measured and what was worked out, with papers (11 verified for `m:inside`: Oldham 1906 and Jeffreys 1926 for the core and its liquid, Herak &
Herak 2007 on Mohorovičić, Kölbl-Ebert 2001 on Lehmann, Mooney et al. 1998 for the crust, Barrell 1914 for the stiff shell, Kozlovsky 1984 for
the 12-km hole; Gutenberg 1914,
Lehmann 1936 and Mohorovičić's own paper are not in Crossref and are named without links). The inner core's age is argued (Biggin et al. 2015
against Bono et al. 2019): drawn from 540 Ma, hatched with a dashed edge 540–1,500 Ma, not drawn before. Under “How sure are we?” it is all pencil.
Faces are a mesh of their own, so the ground's shader spends no texture unit. Two new look-eval scenes hold how it looks (desktop and phone).
**The hill climb's first run** (six scenes, 87.5 → 88.7) kept one step: the colours' strength 0.88 → 1, the palette's own; looked at side by side.
Still open: the plates' cracks show only with the Plates layer on (the model's many small blocks drew cracks along every rim); a phone hides the
tools under the card, so the layer is turned off by closing the card first.
**Made rich, as measured** (Evan, 16 Dec: “The layers need a much richer generated result … cutting edge principles and methods”; branch
`inside-rich`, not shipped). Today the cut shows the insides as seismologists image them, not only the average Earth: the mantle coloured by
S40RTS (Ritsema et al. 2011; `tools/build_mantle.py` evaluates its spherical harmonics and radial splines as ASPECT does → `tiles/inside/mantle.bin`,
251 kB, a 3D texture), in Crameri's vik (Crameri et al. 2020), red where earthquake waves are slower than average for their depth, blue where
faster, one scale darkest at 1½%, lines every ½%; the two great slow masses under Africa and the Pacific (Garnero et al. 2016) and sinking slabs
(van der Meer et al. 2018) named where a face shows them; the crust's own layers and the plates' floor from LITHO1.0 (Pasyanos et al. 2014;
`tools/build_litho.py` → `tiles/inside/litho.bin`, 185 kB); a ruler of true km along one edge at any stretch; the faces lit as a cut block (shade
in the inner corner and under the rim) with a painted grain, said so. It fades out between 2 and 10 Ma: the mantle of the past cannot be
measured, so the cut goes back to PREM and the sketched crust, and says so. Under the lens it is all pencil (worked out from waves), contours in
graphite. A tap says the speed there in words. Fixed on the way: the title's full-width boxes had pushed “Upper mantle” off a face (names now keep
off the panels by the extent of their words), and a global `.bar` style had pulled the key's gradient to the top of the card. Five papers verified.
Still open: S40RTS resolves ~1,000 km, so plumes and thin slabs do not show; a finer model (e.g. a regional one) would need its own licence check.

**15 Dec 2026: smooth motion** (Evan: “The movement is choppy too”). Three causes, measured in headless Chromium (software drawing, so as
relative costs only): every step of ▶ or the dial built its moment in one go on the page, 0.4–1.2 s (a few times that on a phone), and
nothing moved meanwhile; the ground's shader read both moments' textures in every frame though only one is shown at rest; and each touch
resized the canvas to draw lighter frames (~50 ms each time, twice a touch). Now a moment is made a piece at a time — the globe's own steps
and the engine's (coast, layers, waters as jobs; the seas' maps traced by its worker; the ice domes paused; outlines that never move kept
projected) — in slices of 8 ms with frames drawn between: the longest piece of a step of ▶ fell from 120–230 ms (the whole build before
that, 300–1,200 ms) to 30–60 ms, with a garbage collection or a first projection at a new width now and then 80–100 ms. A frame at rest
reads one moment (a third cheaper, the same pixels); a moving frame is drawn into a picture of its own and stretched, the canvas never
resized; the slow turn goes by the time passed. Built moments are the same pixels as before (a handful within 2 levels at 120 Ma). A phone
has not been timed: headless Chromium cannot say how a phone feels, so Evan's eye is the test. Shipped 15 Dec (b49f3da).

**14 Dec 2026: what we are missing, and what we have overdone** (Evan: “think outside the box … really go off script, like reimagine new
features. Don't remove anything … What paradigms are we missing? What have we overdone that's just making it a mess?”). Ideas, none built yet;
ask Evan which first. Recommended order: 1, 2, 3, then 9.
1. **The evidence lens on the globe** (built 15 Dec: “How sure are we?”). The atlas's promise is that a picture can be traced back to its evidence, and the paintings have “How sure
   are we?” — the globe has nothing like it. One slider from *painted* to *evidence only*: the grain goes (`octaves(0)`), the sketch's colours go grey,
   and what is left lit is what was measured or found: the plate model's land, the maps' heights, the climate rocks, the fossil finds, the ice records.
   A child sees, in one move, how much of a beautiful globe is known and how much is painted.
2. **This place through time, on the globe.** The classic map's tile story (`WorldMap.tileStory`, `placeStoryHTML()`: latitude, land or sea, rocks
   and finds from 540 Ma to today, one chart) is not on the living globe's place card or the town card. It is the best answer to “what was my town?”.
3. **“Take me to…”**: one search box for everything the atlas holds — an animal (life.json), a town, a period, an eruption, an empire, a first
   (`content/eras.json`: first trees, first flowers, the human family). Today each lives behind its own button.
4. **Then and now**: a divider across the globe, one moment on each side (today against 250 million years ago; the Ice Age against today), dragged
   like a before-and-after photograph. The two moments the globe already keeps for its fades could be split by screen position.
5. **Ride the plate**: with a town or any tapped place followed, ▶ keeps the camera over it as the plates move, so a child rides their own ground
   from Pangaea to today (the path stays undrawn, as Evan asked on 10 Dec).
6. **Read it to me**: the browser's own speech reads the moment aloud — the time, the period, how warm, how high the sea, what lived here, where
   your town was — written from the data, for the youngest readers and for a car trip.
7. **How long was a day?** Days were shorter when the Moon was closer (growth lines in fossil corals and shells count the days in a year); a line
   beside the climate, with its papers, once verified. It fits the bar's “Earth's history as one day”.
8. **Guess the moment**: the globe at a moment picked at random (allowed: it is a game, like the quiz), the reader drags the timeline bar to where they
   think it is, and is told how close, with what gave it away (the ice, the shape of the land, who lived there).
9. **A link to a moment, and a postcard**: the address keeps the time; it could keep the view, the layers and the open card too, and make a picture
   with its credits, so a child can send “your town 300 million years ago” to a grandparent.
10. **Stories on the globe**: the classic's journeys and “Watch the Earth being made” played on the living globe, each step moving time, view and
   layers, with the words beside it.
11. **On the kitchen table**: the globe in augmented reality where the browser allows it (WebXR on Android; not iOS Safari), a model to walk round.
12. **A time-lapse to keep**: a short video of the plates moving, the town pinned, recorded from the canvas.

What has grown messy (keep everything; arrange it better):
- **Three views of one Earth** (Classic, the drawn globe, the living globe), two pills on every screen and three names for the atlas. Say in a line
  what each is for, or fold the drawn globe in as the way to the paintings.
- **The time controls**: the moments list duplicated the markers, and the dial brought −, +, “All of time” and a scale under a play button.
  The timeline bar takes four of those away by default; the moments could later become the bar's markers plus a short list.
- **Twelve layer switches**: offer three or four ready-made lenses (Land and sea · Life · People · How we know) above the full list.
- **“How this globe is made”** is one card of nearly 3,000 words. Split it into a “?” beside each thing it explains (the bar, the climate line, the
  legend, a card), with the long version kept.
- **Everything named at once**: on a phone the names, life pins, places, eruptions and the town compete; thin them by how close the view is.
- **Long cards**: an animal's card opens with everything. Lead with three lines and a picture; the rest one tap down.

**7 Dec 2026: the living globe, a pilot** (Evan: “Why can't we leverage threejs” → “Yes proceed. Need to look amazing though”).
`#/globe3d` in the new app: the PaleoDEM relief raised on a sphere and carried on our plates, the map's coasts, the Ice Age ice
sheets and sea level, the polar caps by age, today's measured landscapes for the present, under a sun and a thin sky; six moments
and a slider, 540 Ma to today. Then a working model (Evan: “really functioning model with real plates and layers … and materials”): layer
switches, the plate model's blocks and seams, where each was heading (cm a year), the fossil finds of the moment, ▶ through time,
a card for any place tapped, materials by ground. Then (“proceed to build it out”) the atlas's names and places on it: continents and oceans of
each age, the paintings' real places (each opens its painting), every eruption and impact with its papers. And “Where was my town?”: a town's ground followed back
over 540 million years, with what lay there and how far the plate carried it. Then (“make sure the textures are high quality … feature parity
and beyond … timelines, branches … a full time scale slider … a zooming dial”): the time dial over all 4,567 million years, the globe before
540 Ma (the plate model's land, flat; Snowball Earth; before 1.8 Ga only the sea, said), smooth cubic reading of heights, colours and coasts,
today's real shaded relief for the last 2 Myr, mipmapped layers; and life — every animal card pinned at its fossil sites where they lay,
the life of each moment with its spans, the card with how we know and its papers, and its branch of the family through time. Then the
climate rocks (Boucot et al. 2013) where they lay, in the legend and the place card, and the switches gathered into one Layers panel.
**8 Dec** (Evan: “let's continue lots of work to do here”): rivers and lakes — the atlas map's waters on the globe, each carried on the
plate under it (today's rivers back to 3 million years, on across the dry sea floor when the sea was low; today's lakes since the Ice Age;
marshes and salt flats for recorded history; Lake Mega-Chad, Bonneville, Lahontan and the Chotts named, a tap saying what each was and
how we know), lying flat and catching the sun. Then recorded history: the empires and kingdoms of each year washed onto the land in their
colours and named across it, each card stepping through its borders (sketches, and said to be), and the great cities as the atlas map counts
them, biggest first, each card with its count, which estimate and the records' gaps; a moment for 117 CE (Rome and Han China). Then the
old map's beliefs (each where it began; its card draws where it had travelled by the year), trade routes (dashed through their main stops) and
great works (walls and roads along their courses), as lines that stay sharp at any distance and cross the seas. Then the climate line under the
period (temperature, sea level, sea over the continents), its card charting the temperature through 540 million years. Then the family
trees beside the branch chart: an animal's card names the tree it hangs on, which opens with its branch unfolded and the animal picked out —
the trunk straight down, each branch's new feature (＋) and the time its members span, the moment marked, what is argued and the papers.
Then “Step into it”: the globe turns to a site where it lay and comes down close over it, and the painting takes over; Back returns to the
globe at the site's time. **Evan's verdict, 8 Dec: “the new standard view with the old atlas as classic view”** — the live site's front door
now opens the new app on the living globe (`atlas/`, from `app/scripts/publish.mjs`), with “Classic view” (the old atlas page, at its old
address) and “The drawn globe” at the top, and the classic page's header links back (“The living globe”). Then, at Evan's ask the same day
(“clicking an icon of a finding should enable an estimated range of the creature”), **where it is known from**: an animal's card shades in
gold its dig sites in the Paleobiology Database, carried on their plates to the moment, about 250 km round each, and says it is where the
animal is known from, not where it lived. Then, at Evan's word the same evening (“It's pretty slow and unresponsive and pops cover too
much”), **a lighter globe that shares the screen**: frames only when something changed, a lower resolution while a hand turns it, the
sphere's corners shared, the land's slope read with its height, the landscapes drawn half as wide (they are softened anyway), the cells
spread by rows and columns, the dial's quick moments paced to the hand; measured in the test browser (software drawing, so only the
comparison counts): a frame 1,100 → 650 ms, a card opening 18.8 → 4.3 s, today's moment built in 0.5 s instead of 1.1 s. A card now takes the
time panel's place at the bottom of a phone, with a handle to raise it, and on a wide screen the globe slides out from under it. That
release froze on its first load for anyone with motion on (Evan: “It completely freezes on initial load”): while the globe turned by
itself, each frame asked twice for the next, so they doubled at every refresh. Fixed the same night, with a check that runs with motion on
(every other check runs with reduced motion, which is why none saw it). **9 Dec: detail through the periods** (Evan: “the textures and
detail needs major work through the time periods the lack of detail is pretty bad”). Close up, every moment before two million years ago was
soft smudges, blurred coasts and flat colour, because the maps of the time give one height a degree (about 110 km) and the globe only
smoothed them. Now everything below that degree is painted and the page says so: a fractal grain of ridges and valleys shaped by the maps'
heights and slopes, the belts' colours in clumps and drifts with rock on steep ground, banks and channels in the shallow seas, a shelf edge,
crisp coasts with a surf line, and bays and islets on the coasts only the maps of the time draw (today's coasts carried on their plates
are never moved). Close over the land, with the new light, the frame holds 6 to 19 times the fine detail of the maps alone on a desktop and 7 to 50
times on a phone (`grain()`, inland at 66, 252 and 500 million years ago); a far frame costs about 5% more than before this work and a
close one the same (test browser). Also fixed: the coast and ice masks were read from the canvas's colour,
which is all-or-nothing at each pixel, so the oldest plate blocks had saw-toothed coasts and the Ice Age's ice ignored its fading.
**Then: beautiful, not muddy** (Evan: “This needs to be beautiful high quality not muddy”; “Scroll band is weird too”). The light is now
worked out as light (the colours turned into light, a sun and a blue sky's fill, the sea mirroring the sky more the flatter you look across
it, a broad soft sheen of sun on the water far away and a glitter only close up), then finished as film finishes it (a filmic curve), so a
slope in shadow stays a clean, darker colour instead of going grey-brown, and sand and ice do not burn out. The shallows are a quieter teal;
the big colour blotches are smaller and a fine grain sharper (an octave is whole once it is four pixels or more, not ten). The time dial
no longer draws a dark block past today, and its bands fade at an edge where they run on; on a phone the row of moments fades only at an
edge with more beyond it, and settles on a whole moment.
**Then working back from today, period by period** (Evan: “Work backwards they all need work it's not cutting edge on executiiin and function
and visuals yet”). **Today** first: the land in its own colours as satellites saw it (NASA's Blue Marble: Next Generation, a summer month of
2004, for the last two or three hundred years only), the shape of the ocean floor shaded into the sea from the same picture (the last 100,000
years), today's relief at 8,192 points round the world (4,096 on a phone) with the maps' broad one-degree shadow eased under it, and the
Caspian back as a sea: the plate data had made it land, because three blocks overlap across it (`tools/cut_plate_seas.py` cuts Natural
Earth's great enclosed seas back out of today's land; the classic map gets it too). Its depth is not in the maps, so it is an even middle
blue, and the page says so. **The Ice Age** next: the ice sheets were flat white paint on the ground, so each is given the shape an ice sheet takes on its bed (Nye 1951's profile, square root of the distance from its edge, eased in over 200 km), about 4 km at the middle of the North American ice and 3 km over Scandinavia, as reconstructions find (Gowan et al. 2021); over a bed smoothed across a few hundred km and then rounded, so thick ice does not dip into the Great Lakes' basins or crease along its divides; the lakes and rivers under it are covered; the page says the height is painted. **Then the Ice Age's polish**: the ice's edge a line, not a veil (read smoothly at half a degree, the dry sea floor beside it covered); the Barents Sea's ice resting on its floor, troughs and all, where too thick to float, and burying today's small ice caps (they had left pits in it); the dome's edge keeping its own profile (it stood as a stepped wall); the West Siberian holes in the Ice Age plant map filled with the plants around them (today's forest showed through); and rivers on the dry sea floor joining within about 20 km of a bigger one, so the Rhine, Meuse and Scheldt no longer run as four parallel lines. **The first fix for the Age of Mammals came with it**: going back in time the plate model's rigid blocks part over Tibet (a range squeezed shorter since), and the gap drew as two trenches of deep ocean across the plateau; such seams are now filled from the high ground either side, only where the two sides close on each other on the way to today (so a young sea such as the Gulf of Aden stays sea), and a tap there says so. **Then the Age of Mammals** (with a fix to the classic map: a new choice of time stops a glide still on its way): trees stop with height (Körner & Paulsen 2004: where the growing season averages less than about 6–7 °C; today about 4,000 m to 25°, down to the sea at about 70°, raised about 160 m and 1.5° for each degree of the world's warmth), so the 6 km plateau the maps give Tibet 15 million years ago is rock and alpine meadow, not the sketch's forest; the slope is drawn no steeper than about 35° (the Himalayan front, 22 times taller and facing away from the sun, was a black wall); the sketch's colours are blended over about 100 km, and the broad paint layers on the plains eased (Africa's green read as moss). The Congo basin's lumpy look up close is the maps' own heights, a few hundred metres either way, drawn 22 times taller: left as the evidence draws it. **Then the Cretaceous** (with a fix to the classic map: a tile or the waterlines arriving while a hand pans it no longer forces a full frame under the hand, which on a slower machine stalled the pan for ~300 ms each time; twenty pan frames went from 1.0–1.7 s to about 0.5 s): where the map of the time overrules today's coast (its high sea over Europe and North Africa), the coast was a smooth curve traced from a one-degree grid, rounded blobs close up; it now takes the painted grain as the coasts before 405 Ma do, by as much as the ground's own slope (so a coast wanders some tens of km, and a wide plain just above the sea is not dotted with puddles), never within about half a degree of today's coast (today's coasts carried on their plates are never moved); grain-made bays are shallow water, and the strip at the foot of a coast's slope is no longer painted the even blue of a sea of unknown depth (it drew a dark line along every map-drawn coast in today's sea); islets take the colour of the land beside them. Then, at Evan's word (10 Dec: “way too messy”), the living globe's “Where was my town?” draws no path: the dotted line across the globe and its labels every 100 million years are gone; the pin and its card stay, the card still adding up how far the plate carried the place. **Then the Jurassic**: the living globe coloured every age with today's cold climate (the app's copy of the map engine had no temperature curve), so the Jurassic poles were tundra; it now follows the curve (Scotese et al. 2021), as the atlas map always did. The colours lean on the climate rocks of the age (Boucot et al. 2013) within about 400 km: the Morrison country, ringed by salt and desert crusts, is dry; north-east Siberia, near the Jurassic North Pole, has stones dropped by ice and is tundra. The treeline now rises faster towards the poles than near the equator (the poles warm more than the average; Holland & Bitz 2003), so in the warm ages lowland forest reaches them, as fossil forests show (Spicer & Chapman 1990; Rees et al. 2004). No forest is drawn before the oldest fossil forest, 385 Ma (`content/eras.json`), only low green by the water and bare ground. And the poles are no longer holes: cells near a pole are spread by their true distance all the way round. **Then the Triassic**: the land's colours now agree with the climate rocks in every age, measured at the rocks' own places from 540 Ma to today: salt and desert crusts had sat on rainforest at 22% of their places (630 of 2,883), most in the tropics of Pangaea; now under 2%, coal on desert likewise. In the age of Pangaea, about 270 to 190 Ma, the land far from the sea is drawn dry even near the equator, the forest along its coasts, as a model of its climate finds (Kutzbach & Gallimore 1989: dry everywhere but its eastern coasts, its tropical western coast and beyond 40°); Arizona's fossil forest still stands in forest. And on every age, up close, the belts of colour meet in patches, forest in clumps out into the scrub, not a blur a degree wide (painted, and said so). **Then the globe as a whole** (Evan, 13 Dec, from a phone: “when you take it as a whole, it doesn't even stand a candle to the older style”): set beside the classic map and the drawn globe at the same size, the older views won on an even light, crisp inked coasts with waterlines, pale shelves and a calm steel-blue sea, and on a phone on size. So the living globe now draws its coast with the atlas map's own code (`W.globeCoast`, so the two agree: 98–99.7% of 1,000+ places away from the coasts at 90, 120, 250 and 450 Ma; the rest are near the plate model's seams), inks it, lays the map's six waterlines beside it from a true distance field, lights the whole face from over the viewer's shoulder with the relief shaded from the upper left, and takes the atlas's sea and lighter greens. On a phone nothing over the globe is blurred through any more (Evan's screenshot showed a red swirl over the card, most likely iOS Safari's blur over WebGL), and the title and controls are compact: the Earth went from about 250 to 340 px across on a 430 × 740 screen. **Then the timeline bar** (Evan, 14 Dec: “the slider for the timeline is still kind of not intuitive … best in class … cutting edge”): all
of time on one bar, scrubbed like a video (`app/src/TimeScrub.tsx`): the periods its chapters, stretched and saying so (each great stretch of time
its share; “True scale” shows the real thing and how thin the last parts are), the handle dragged with finer steps as the finger slides up, a
bubble naming the moment, its period, its hour of Earth's history as one day and the painting near it, a soft settle on a painting, eruption or
impact, and what has not yet happened dimmed. The zooming dial stays, one tap away, and the choice is remembered. Next, in order: the Permian, and on back (the sketch's dry belt hugs the foot of the Himalaya as a cream arc; the Andes' western slope is green where the Atacama has been dry since the Miocene; both are the sketch's belts, for when the sketch is redone by evidence).
Still to come on it: a phone speed budget measured on a real phone (now that it is live, on Evan's own phone). The ranges come from
`tiles/finds`, which keeps the first three kinds listed at each dig, so they miss about half of all digs (T. rex: 47 of 82 drawn): **on
Evan's Mac** (the fossil cache), build `ranges.json` from every kind at every dig and the cards' “not drawn yet” lines go. **Ask Evan** which of the
classic view's parts the living globe has not got yet (the human family, Finds, the quiz, the food webs, the stories) come across first.

**30 Nov, later: the Denver test and the eyeroll review** (Evan: run the deeper survey “but also consider that view in an
eyeroll review of the project”). Report: https://claude.ai/artifact/Y4mMMR7tkffgkNpziKArb1. Seven projects (Before Us,
Ancient Earth, PBDB Navigator, paleolatitude.org, Climate Archive, OneZoom, EarthViewer) run through one script — where was
Denver 150 Ma, what lived there, how do we know, then at phone width — against an answer key from the Paleobiology Database
(Morrison Formation quarries 20 km west of Denver) and paleolatitude.org. Before Us was the only one to answer all three on
desktop (3 actions). What it got wrong, in order of how fast an expert would see it:
- **Three impossible family lines**: Stegosaurus, Triceratops, Ankylosaurus read “Dinosauria › Saurischia › Ornithischia”
  (3 of the 15 cards that have a `taxonomy` line; 706 have none). Stegosaurus's sites leave out Morrison (Lakes Quarry 5, its
  type locality, Marsh 1877), so the pin card says the nearest is 140 km from Denver instead of 20.
- **One latitude, no range**: the pin card says 36°N; the database's three models give 26.3°/29.5°/35.5°N and paleolatitude.org
  (Vaes et al. 2023) 41.4°N (39.3–43.6°, 95%). Over 0–320 Ma our Denver track is inside that 95% band at 17 of 33 ages (median
  gap 1.5°, worst 5.7° at 151 Ma and 7.6° at 320 Ma). Climate words come from today's latitude belts and contradict the animal
  card on the same screen (“warm to temperate” vs “seasonally dry floodplains”).
- **Phones lose the answer**: `#pinCard .pc-near{display:none}` under 768 px hides “Lived nearby”.
- **“How do we know?” on 148 of 721 cards**; card text median Flesch–Kincaid grade 7 (8 for “How do we know?”).
- **Busy on load**: 2.5 s of long tasks on a simulated mid-range phone (second-worst of the seven; Climate Archive 6.9 s).
The three changes, each with a kid test in the report: (1) give the range in numbers, and add a bench score against Vaes et al.
2023 at named sites; (2) build family lines from the database's classification and check every card's dates against its first
and last finds at build time, with a reviewed list of accepted disagreements (a first run: 18 of 619 differ; about half are the
database lagging or name clashes); (3) put the nearest real find (place, rock layer, setting, who dug it) one tap from the pin
card. Fixes with no debate: the three family lines, “Lived nearby” on phones, Morrison for Stegosaurus.
**Done 30 Nov** (Evan: “Yes”): the three lines now read “Dinosauria › Ornithischia › …”, and the build refuses a line that holds
two sister branches (`SISTERS` in `assemble.mjs`); Stegosaurus has Morrison first (“first find, 1877”), and its citation is now
the naming paper, Marsh 1877, verified (the old one, “1879, AJS 17:513–514”, mixed two papers); phones show “Lived nearby”, and a
tap there raises the sheet onto that card; a picked animal's site names no longer pile up (the first-listed keeps its name;
other pins step aside). Denver at 150 Ma now answers “Stegosaurus (20 km), Apatosaurus (20 km)” on desktop and phone.
**Done 1 Dec**: the pin card's climate now comes from the climate rocks of the time within 600 km of where the place lay then
(Boucot et al. 2013; `rocksNear`, `climateLine` in `app.js`) — Denver at 150 Ma: “dry: salt and desert crusts at 9 spots”;
where no rocks are mapped (about half of places and times) today's latitude belt is shown as “only a guess”.
**Done 1 Dec, later** (Evan: “Proceed”):
- *The load block*: the welcome screen covered the map while it repainted 7 times, once per piece of data that arrived
  (~300 ms each on a phone slowed 4×). Now the map paints its first picture and one complete one under the welcome, then rests
  (`WorldMap.setHold`, `prime()`); a terrain map that arrives for later no longer repaints; and the second terrain map of a
  pair, which used to be left out until time moved, is used. Phone, welcome open: long tasks 2.4–2.7 s → 1.3 s, nothing after
  the tap; link without the welcome: 9 frames → 7; idle busy 3.3% → 0.4% (desktop 7.2% → 1.8%).
- *Change 2, the dates half*: every one-genus card (673) is checked against the Paleobiology Database at build time (dates,
  and the family on the 15 cards with a family line); 10 differ, each with a reason in `content/ages_reviewed.json`: 1 name
  clash (Qingshania), 1 living (horseshoe crab), 2 debated (Tully monster, Vetulicola), 6 **to check** — Giganotosaurus,
  Mapusaurus, Argentinosaurus, Skorpiovenator (the database dates their finds 7–10 Myr older), Gigantoraptor (database
  84–72 Ma, card 98–94) and Tiktaalik's family. Those six say so on their cards. Targets: settle each against a verified
  source, then fix the card or the reason. Family lines *from* the database: not done — its ranked classification reads
  badly for children (Dimetrodon: “Chordata › Osteichthyes › Cotylosauria”); a tree source (Open Tree of Life) would be needed.
- *Change 3, smallest version*: the pin card names the nearest real dig of the moment (Denver 150 Ma: 20 km, Stegosaurus,
  Allosaurus, Goniopholis and 1 more, in rock from a river), and a tap brings its record from the database (Lakes Quarry 5,
  Morrison Formation, Brushy Basin Member, sandstone; Marsh 1877). Kid test still to run.
**Done 1 Dec, evening** (Evan: “Digs, the people, etc. Also what else to bring this to next level — look at its presentation
and UI”): *the dig's people and story* — a tap on the nearest dig now gives who dug it and when (Lakes Quarry 5: A. Lakes,
1877), the museum that keeps it (Yale Peabody Museum), every kind found there with the atlas's cards one tap away, the rock,
the paper that first described it (Marsh 1877), the atlas's own story of it (The Bone Wars) and who entered the record (M.
Carrano, 2003). *The presentation review* (screenshots of every tab, desktop and phone): fixed at once — phones held upright
open on the globe (the flat map was a strip using about a third of its frame); the Life list opens “Best known first”
(most finds in the database per million years: 150 MYA leads with Apatosaurus, Allosaurus, Stegosaurus; 68 MYA with
Triceratops and Tyrannosaurus — it used to open on ammonites); map labels are measured in their own
font and place names keep off other places' marks (Sumer and the Nile used to overprint); the human-family chart's axis no
longer sits on Sahelanthropus. The bigger moves, for the new app (in order): the map full-screen with the globe as home and
the controls floating on it (the desktop map has 44% of the screen; ~320 px of controls sit above it); one picture per moment
at the top of the panel (the reviewed paintings); calmer pins (the stars of the moment as silhouettes, the rest as dots until
zoomed; no lettered discs at world zoom); one display serif for titles, matching the map; five sections instead of seven.
*Change 1, the latitude range* (Evan: “yes” to the download): the pin card now gives, for 0–320 Ma, the latitude the
magnetism of rocks gives as a 95% range, beside the map's own, and says when they differ (Vaes et al. 2023, verified; the
authors' table `V23_gapwap.xlsx`, Zenodo 10727855, CC BY 4.0 → `tools/build_apwp.py` → `apwp-data.js`). The pole is carried to
the place with this map's own Africa (`WorldMap.carry`), so the range tests where the plates put the continents against the
spin axis, not the map's relative motions. Denver 150 MYA: map 36°N, rocks 36–40°N, agrees; London 150 MYA: map 33°N, rocks
37–42°N. New bench score `apwp` (20 cities on stable ground × every 10 Myr, 10–320 Ma): **39.5%** inside the range, median miss
0.3°. What it shows: the map and the rocks part most at 150–190 Ma (the map has most continents 4–7° further south; Asia and
Australia the other way) and at 310–320 Ma (up to 8.7°); and the rocks' own path zigzags at 10 and 40 Ma (3–4°) where the
map moves smoothly. **Known difference**: the authors' site (paleolatitude.org) carries the pole with their own plate model and
gives Denver 150 MYA 41.4°N (39.3–43.6°), 3.5° north of this card. (Done the same night, below: their way.)

**Done 1 Dec, night** (Evan: “Both and yes” — the Kem Kem painting you can question *and* the globe home, and the plate circuit):
- *The latitude the authors' way.* Their plate circuit (`Euler_poles_plate_circuit.csv`, Zenodo 10727855, 231 KB, CC BY 4.0; 24 plates,
  every 1 Myr to 330 Ma) is in `APWP.c`. Checked against their own website for Denver: 15.5° at 200 Ma here, 15.1° at 203.8 Ma there;
  7.3°/7.5° at 300 Ma; −3.8°/−3.9° at 320 Ma. On the big plates the pin card now uses it, so none of this map goes into the rocks'
  answer; which plate comes from 24 anchor cities (each city's plate as paleolatitude.org gives it; a check proves each anchor is its
  plate's best match for where this map puts it beside Africa, 10–100 Ma, median 0–1.5°). Denver 150 MYA: rocks **37–41°N**, map 36°N
  — about 1° south (it was “agrees” the first way); London 150 MYA: rocks 36–41°N, map about 4° south. The website's 41.4°N for
  150 Ma uses their poles for 135 and 151 Ma with a straight line between; this card uses the paper's 150 Ma pole. New bench score
  **`apwpOwn` 38.4%** (19 cities, Novosibirsk left out: Siberia is not in the circuit; median miss 0.4°). What it shows: at 10–140 Ma
  and 190–300 Ma this map and the authors agree to about a degree almost everywhere; **at 150 Ma nearly every continent is 4–7° further
  south on this map** — every plate at once, so it is the map's frame against the spin axis, not its relative motions (why
  needs a verified source before the page says it); and Europe at 250–310 Ma differs by 3.5–9.5° (how the plates fitted together then).
  Target: those two, without breaking the coasts.
- *The Kem Kem painting you can question* (new app, Evidence view: “How sure are we?”). A slider from the whole painting to only what
  was found: first what the artist imagined goes to pencil (the sky and haze; Spinosaurus, Carcharodontosaurus, Deltadromeus and the
  pterosaurs *as painted* — their bones are found here, not their colours, or this moment together), then what scientists reason from
  clues (the monkey-puzzle conifers, the plants, the drift logs), leaving the river and its banks in colour — the parts the rocks
  record. A tap anywhere opens that part's decisions (the sky: imagined, “a hot, hazy afternoon”). Accurate by construction: *where*
  each part is comes from the 3D scene the painting was made from — the app at commit 77a9ce2, rebuilt in a scratch folder and captured
  kind by kind (its capture is the painter's guide pixel for pixel; today's scene has been re-planted) — and from the five animals
  traced on the painting (the painter moved and enlarged them); *how sure* comes from the brief's decisions (the moment now names
  its animals). The pencil is drawn from the painting itself. 110 app checks pass (desktop and phone); one reads the canvas and proves exactly the
  parts the brief calls imagined (then inferred) are in pencil. The painting is still Evan's to release: the new app is not live.
- *The globe home* (new app, `#/`): the old page's map engine moved in whole (one cached 1 MB script, same plates, seas, relief, ice,
  benchmark-tested), full screen at the Kem Kem's time, the timeline floating on it with the site and the six painted events as
  thumbnails on a squeezed deep-time scale over the period colours. Choosing one glides the clock there (and the globe to a site);
  the Kem Kem's pin rides its plate and leaves when its time does; “Step into it” turns the globe, zooms in and the painting takes over
  (no second opening). Phones open on the globe alone. Not yet: labels of seas and continents, the painted finish of REBUILD (it uses
  the map's own living finish), event places on the globe (the events carry no place yet), the tabs.
  Next for the new app, in order: the globe's place names; one picture per moment at the top; event places (the eruptions and
  impacts of `SPARKS`); then the tabs, five sections instead of seven.

**Done 1 Dec, night, while the painting waits for credits** (Evan: “Just proceed with other things for now”):
- *“How do we know?” on 674 of 721 cards* (was 148): every one-genus card now says what the fossil record holds — how many fossils
  the Paleobiology Database lists and from how many dig sites, the age of the rocks most of them come from, who named it — e.g.
  Triceratops: 166 fossils from 161 dig sites, most in rocks 72–66 million years old, named by Marsh in 1889; 130 animals are known
  from a single dig site. The database's own first appearance put Triceratops at 84 Ma (one stray record), so the age is the range
  most finds fall in. The 47 left are group cards (microbe mats, “ammonites”) with no one genus. Written answers stay first.
- *The globe home*: the atlas's continent and ocean names for each time, and every eruption and impact (23), drawn and named as the
  atlas draws them, tappable for what it was, when and its verified papers (Chicxulub: Hildebrand et al. 1991, Schulte et al. 2010),
  with “See the painting” where one exists; the asteroid and the Great Lakes moments turn the globe to their place.

**Done 1 Dec, late** (Evan, on the Kem Kem painting: “I like this one, but why are the flora placed so weirdly? And why is it built
in a table with the end points on background?” — then: “no 3d models for now just the high quality, emotive and evocative unified
art scene of the dig sites, and fossil locations identified”):
- *Why*: the trees' painting line in the brief said “spaced along the far bank”; the 3D scene took it literally (a tree every
  11–33 m along the bank, one model copied) and the painter, told to keep the 3D layout exactly, kept the row; and the 3D ground is a
  640 × 390 m slab whose edge the painter turned into a hazy ridge. The brief now says where the trees stand is the painter's, and
  “not: trees in a straight, evenly spaced row”.
- *No 3D for now*: no button in the app leads to the 3D scene (kept at `#/site/kemkem/3d`). New paintings come from the brief alone:
  `paint.py scene-ref` with the painting Evan likes as the style reference, told what was wrong (the land runs to a far horizon; plants
  in loose groves and patches, never planted; natural sand; pterosaur anatomy). **Not painted yet**: Google answered “prepayment
  credits are depleted” (402) on the first call, so nothing was made or charged. Evan tops up AI Studio, then: 4 candidates (~$0.54),
  pick by eye, `choose-scene`, review, sign-off; then place the spots and trace its parts for “How sure are we?” on the painting.
- *Fossil locations identified*: “Where they were found” in the site view — the 33 Kem Kem Group dig sites where an animal of the
  painting was found (Spinosaurus at 15, Carcharodontosaurus 8, Onchopristis 7 …), from the Paleobiology Database: each with its
  rock, who dug it and when (Zrigat: N. Ibrahim et al., 2008–2019, Douira Formation — the 2014 skeleton's paper), how exactly its place
  is known (from “as the paper gives it, to about 2 km” to “only the district”), what else was found and the record; on a map of
  their own in true proportion, with this atlas's map of north-west Africa as the where-on-Earth inset. Each animal's card links to
  its digs, and a dig's animals link back into the painting.

**Done 1 Dec, last** (Evan, on a phone over North Africa: “Wasn't there a shallow sea here at times?” — then: “The water should
look better than just basic blue stripes; look at how real cartographers and atlases and explorers would show it combined with your
ingenuity”):
- *The sea its own animals show*: checked against the Paleobiology Database, the coast maps keep the Trans-Saharan Seaway (over Niger
  and Mali, Late Cretaceous–early Paleogene; O'Leary et al. 2019, verified) almost all dry — 59 of 105 Late Cretaceous sea-rock digs
  there sat on map land. `tools/build_fossil_seas.py` now adds, for every 5-Myr map, each ~1° pixel the maps call dry where a dig of
  that age holds an animal that lives only in the sea (echinoderms, brachiopods, cephalopods, corals, trilobites, graptolites,
  conodonts, reef sponges; a dig counts for a map only if half its possible age falls in it): 1,561 pixel-maps in 540 Myr. They draw
  as soft spots fading over ~200 km, with a shell close up; the pin card says how many digs and which animals (Tilemsi, Mali, 60 Ma:
  sea urchins and ammonites). The benchmark keeps scoring the coast maps alone (`seaAt(…, 'maps')`): a layer built from fossils is
  not scored against fossils, so there is no new bench fact for the seaway (it would pass on its own evidence).
- *Water drawn as cartographers drew it*: **waterlines** — six fine lines following every coast out to sea, closer near the shore,
  as engravers drew water on the atlases of the 1800s (Stieler, Johnston, Bartholomew); **ripples** for land the sea covered at times,
  as sea charts draw ground the tide covers (replacing the diagonal stripes); the close-up copy of the traced coasts corner-cut once
  so the 1° grid no longer shows as a staircase. Waterlines cost a full frame ~50–100 ms in headless Chromium, so they are drawn
  once the view and the moment have rested 0.4 s, at the page's own scale; `tools/perf` then matches the last release (phone
  scrubbing varies 36–46 fps run to run on the old page too). Checks: 379 + 126 app; the benchmark is unchanged.
- *Next for the water*: sea names in the hydrographers' italic for the seaways of their time (Western Interior Seaway,
  Trans-Saharan, Turgai), each with a source; a seaway joined between its digs only where a published map draws it.

**Done 1 Dec, later still** (Evan: “Was there African inland seas in last million years?” — then, on the vision: “Our visual style
needs to be anchored in our humanity and evoke a feeling, have roots on our historical truth but give credence to the capabilities and
advancements we are blessed with…” — now at the top of `CLAUDE.md` and in `docs/ART.md` › What it should leave behind):
- *Lake Mega-Chad*: no sea came inland in the last million years, but lakes as big as seas did. Traced from the heights (Terrain Tiles,
  SRTM) as the land below the 325 m overflow joined to Lake Chad: 341,698 km² (papers: 340,000–361,000), spilling over just above 326 m
  as the Mayo Kebbi overflow does. Drawn 11,500–5,000 years ago, falling in steps to 4,700, and a 290 m lake about 3,000 years ago; cut
  out of the land so its shore is a coast (ink, glow, waterlines), named in the water, on the timeline with its papers (Armitage et al.
  2015, Leblanc et al. 2006), the pin card links it to the people of the Green Sahara, and “How this map is made” gives the debate over
  other Saharan megalakes (Quade et al. 2018 against, Drake et al. 2022 for), which are not drawn yet. All four papers verified.

**Done 1 Dec, night** (Evan: “Yes to all” — the four steps below — and “What about near the atlas mountains”):
- *Recorded history*: Natural Earth 1:10m rivers (1,432, from 593), lakes (631, from 124), 73 salt pans (the Chotts of Tunisia and
  Algeria, Etosha, Uyuni …) stippled in a dashed shore, 29 marshes and deltas with reed tufts (the Sudd, the Pantanal, the Sundarbans,
  Entre Ríos, 12 deltas), and 236 names of ranges, plains, steppes, deserts, plateaus, wetlands and salt pans in atlas lettering (the
  Atlas Mountains and its parts, the Grand Erg, the Sahel, the Pampas, the Great Plains …), placed after the animals. Missing still:
  the Okavango, the Inner Niger Delta, the Everglades, the Mesopotamian marshes (need GLWD v2, 925 MB).
- *The Green Sahara*, 11,500–5,500 years ago, from Hoelzmann et al. 1998 (1° cells of steppe, savanna, woodland, lakes and wetlands
  6,000 years ago), soft and feathered at its edges; the debate (Quade et al. 2018) said.
- *Ice-age lakes*: Lake Bonneville (spill level 1,513 m on today's heights, 42,467 km², 18,000–15,500 years ago; Oviatt 2015) and Lake
  Lahontan (1,338 m, 21,253 km² against 22,300, about 15,500 years ago; Adams & Rhodes 2019). Not drawn: Lake Carpentaria (the tiles'
  sea floor in the Gulf is 20–30 m too shallow; a better bathymetry would allow it, Reeves et al. 2008 verified), the Black Sea lake
  (argued over, and already shown as dry shelf around it), Lake Agassiz (its ready outline is LGPL; the ice dam defeats tracing), and
  the Chotts megalake (no shoreline height found yet in what could be read; Drake et al. 2022 is the paper to read).
- *Ice-age vegetation*, 25,000–15,000 years ago, from Ray & Adams 2001: 24 classes washed over the land, the steppe-tundra of the
  mammoths across Eurasia and Beringia; the pin card says what grew there then.
- Checks 389 + 126; benchmark unchanged; `tools/perf` on a par (the page is 335 KB bigger, 164 KB gzipped: phone load +~50 ms).

**Done 1 Dec, late night** (Evan: “Animal cluster icons can maybe show as a unified mini panel? And aboriginal sites of native
Americans and their tribes and ruins. And last 5000 years back into recorded history we should have events, walls, roads, trade routes,
major centers etc. Proceed”):
- *Mini panels*: animals sharing a spot on screen now share one card — the place's name, a row of small discs, each one tap from its
  animal — pinned to the spot by one pointer, instead of medallions fanned out on lines (150 Ma: the Morrison beds, Tendaguru).
- *Indigenous peoples' places*, each with verified papers: ways of life for Budj Bim (the Gunditjmara's 6,600-year-old eel farms;
  McNiven 2012), the Olmec (the Cascajal writing; Rodríguez Martínez 2006), the garden cities of the Amazon (Rostain 2024, Prümers 2022,
  Heckenberger 2003) and Chaco and the Ancestral Puebloans (Kennett 2017, Plog & Heitman 2010, Bocinsky & Kohler 2014, Watson 2015); works
  for Poverty Point (Ortmann & Kidder 2013), Serpent Mound (Herrmann 2014, with the dating debate), the Newark Earthworks (Hively & Horn
  1982), Chaco's Great North Road, Tikal and the lidar cities (Canuto 2018) and Tiwanaku (Kolata 1986); routes for turquoise and macaws
  and the Hopewell exchange.
- *Walls and roads* drawn along their courses: the Great Wall (Ming line), Hadrian's Wall (Graafstal 2018), the Antonine Wall, the Great
  Wall of Gorgan (Nokandeh 2006), the Persian Royal Road, the roads of Rome (de Soto 2025), the Tōkaidō; and the Amber Road.
- *The timeline*: 21 more events for the last 5,000 years, from writing to the Great Acceleration; the Bronze Age collapse, 536, the
  Norse in America, the Black Death, 1492, the Great Dying and the Anthropocene carry verified papers.
- *Not yet*: the nations themselves (to be placed from Glottolog's language locations, CC BY 4.0, and named in their own terms) and the
  major centres through time (Reba, Reitsma & Seto 2016's dataset of city populations from 3700 BCE), both waiting on a download.

**Done 1 Dec, past midnight** (Evan: “Get the databases too. Yes and it shouldn't be there the whole time just when you mouse over or
click on a smaller icon it pops up”):
- *Stacks that open*: animals sharing a spot wait in one small stack (the first animal's disc, two behind it, the count); hovering it, or
  a tap on a phone, opens the mini panel, and moving away or tapping elsewhere closes it.
- *Great cities* (Reba, Reitsma & Seto 2016, verified; Chandler's and Modelski's counts, 3700 BCE to 1975: the 1,117 cities that are
  ever among the 400 biggest of their moment, the most the map draws, of 1,587 with 20,000 people or more): atlas town marks graded by people (◉ a million or more), named as they were called then (Byzantium, Constantinople, Chang’an,
  Pataliputra, Tenochtitlan, Edo, Batavia, Leningrad …, 16 cities), biggest first by a small labeller (London, Paris, Berlin, Vienna named
  in 1900; Baghdad, Constantinople, Chang’an in 900). A count stands for 50 years either side (10 after 1800: a city first counted in 1950
  no longer shows in 1900 at its 1950 size). The card says which count, that many are rough, and that the records hold far fewer cities in
  the Americas and Africa (before 1500: 24 and 35 cities, against about 460 in Europe and Asia).
- *Indigenous nations* (Glottolog CLDF, CC BY 4.0; Hammarström & Forkel 2022 verified): 1,550 languages of the Americas and Australia in
  108 families, 118 nations named first in their own names where that is also the common English one (Diné, Anishinaabe, Muscogee,
  Lenape, Wendat, Inuit, Yolŋu …), the rest by Glottolog's names close up; shown from about 1700 only, because Glottolog's points are
  where a language was written down (Cherokee in western North Carolina, Choctaw in Mississippi — but the Osage and the Pawnee in
  Oklahoma, where they were moved); every card says so, links the language in Glottolog, and says a name is not a border.
- *Wetlands* (GLWD v2, Lehner et al. 2025, verified; 925 MB download): 1,548 marshes, swamps, floodplains and deltas with their dry
  islands, replacing Natural Earth's 29 — the Sudd, the Inner Niger Delta, the Mesopotamian marshes, the Everglades, the Danube Delta,
  the Camargue, the Pantanal, the Amazon's floodplains. What was learned: GLWD shows each wetland's *largest* extent 1984–2020, and its
  “regularly flooded, open riverine” class covers old floodplains under cities (38% of central Paris, a fifth of London, Moscow and
  Chicago; 0–6% of the great wetlands), so it counts half; the forested peat of the tropics (most of Borneo) and the north are left out.
- *Also*: a tap on another animal while a stack's panel is open now picks it (it used to only close the panel); nation names are the
  last thing a tap finds; the wetlands are unpacked in an idle moment, never on a drawing frame; 🏙 and 🗣 have line icons (Lucide
  `building`, `languages`). The new app's engine bundle carries the wetlands only (the cities and nations are the old page's).
- Checks 404 + 126 app; benchmark unchanged (every score at its baseline); references 669 audited, all published papers. `tools/perf`
  against the last release on this machine: desktop 59–60 fps throughout as before; phone drag 50 → 50, zoom 41 → 40, scrub 36 → 41,
  play 32 → 33 fps; load on a par (phone 960 → 937 ms, desktop 380 → 447 ms). The page is 2,992 → 3,269 KB (1,179 → 1,296 KB gzipped;
  cities 114 KB, nations 76 KB, wetlands 65 KB).
- *Next, for this layer*: the Okavango is drawn only in parts (GLWD calls most of its fan seasonally saturated, which counts half); some
  irrigated land shows as flooded (around Baghdad); the peat bogs of Hudson Bay and western Siberia — famous wetlands — are not drawn.
  For the nations: before 1700 nothing is shown; a sourced map of where nations lived at contact (and the removals) would let the map go
  further back. For the cities: the records' gaps in the Americas and Africa could be filled only from archaeology, city by city.

**Done 2 Dec** (Evan, on the Chott el Djerid: “people think this was an inland deal and maybe led to Atlantis”): the great lake of the
Chotts on the map in the flood episodes its shells date (about 220–180, 150–130 and 105–90 thousand years ago; Causse et al. 1989, 2003),
drawn only as the chott floors under water, because its shoreline height is not settled and wind has lowered the floors since; and a
Finds card, “The lake in the chotts — and Atlantis?”, with Lake Tritonis (Peyras & Trousset 1988), the 1982 sea-deposit claim (Richards &
Vita-Finzi) and why the evidence points away from Atlantis (water never from the sea; Herodotus’s Pillars of Heracles).

**Done 2 Dec** (Evan: “There is tons of info about native settlements in the 1000 years prior to our arrival — and even older”): six
new ways of life in the Humans tab, each with Crossref-verified papers — the first steps into the Americas (White Sands, Bluefish Caves,
Cooper’s Ferry, Paisley Caves; Bennett 2021, Bourgeon 2017, Davis 2019, Jenkins 2012), Clovis hunters (Waters & Stafford 2007), Watson
Brake (Saunders 1997), the clam gardens of the Northwest Coast (Lepofsky 2015), the Calusa of Mound Key (Thompson 2016) and the longhouse
towns of the Great Lakes (Birch 2012). Then five more (Evan: “Proceed with both”): the Hohokam canal builders (Caseldine 2023, Showalter 1993), Etowah
(King et al. 2026, cacao DNA; Cobb & King 2005), Moundville (Welch & Scarry 1995, Lacquement 2010), the Chimú and Chan Chan (Netherly
1984, Correa-Trigoso 2021, Keatinge 1974) and the first Caribbean islanders and the Taíno (Fitzpatrick 2015).

**Done 2 Dec** (Evan: “the coastlines when we go back in time, how it instantly switches over to a simpler model. Like, I think the
coastlines were probably stable for a lot longer back in time… How can we solve this?”):
- *What it was*: at 4 Ma (the middle of the seas maps' fade-in) the land was swapped wholesale for the maps' 1° outlines — every
  fjord, estuary and island of Britain, Ireland, Italy and the Baltic replaced by 100 km blocks.
- *What the maps say* (`seas-data.js`, cell by cell on the same crust, against the maps' own 0 Ma): the coast within one pixel of
  today's — 96.7% at 5 Ma, 95.8% at 10, 91.3% at 20, 86.7% at 30, 86.6% at 40, 73.2% at 50 (the warm Eocene seas), 80–84% at 60–70,
  58.5% at 80–90 (the Cretaceous high sea), 50–70% before. Evan's intuition holds for tens of millions of years.
- *The fix*: today's coast stays as the base and the map of the time cuts in only what it changes by more than a pixel (seaways,
  flooded plains, exposed shelves, straits not yet open), back to 405 Ma; detail eases with age (full for 23 Myr, ~30 km to 66 Ma,
  ~90 km before), because fine coastal shapes are young. Seams that plate motion opens between pieces of today's land are closed
  from the map's own land. The pin card's sea answer follows the land as drawn (Lisbon, Cape Town, Naples, Athens at 10 Ma: the 1°
  pixels say sea, today's coast says land). Across 4 Ma the land changes 1.4% in Africa (was 4.4%), 2.2% in South America (was 6.2%);
  what still changes is the maps' own content (Australia joined to New Guinea over the Arafura shelf at 5 Ma, the Baltic sea).
- Checks 407 + 126 app; benchmark unchanged; `tools/perf` on a par or better (phone drag 50 → 54, zoom 40 → 45, scrub 41 → 40,
  play 33 → 32 fps, within the run-to-run spread). Not changed: the close-up coast tiles still stop where sea level falls more than
  2 m below today's (~6,500 years ago), because the shore then truly moved.

**Next: the missing waters and landscapes** (Evan, 1 Dec 2026: “seems like many major rivers and lakes and marshes and wetlands and
forests and plains are missing”). What the map has now, and the gap, era by era:
| Era | Has | Missing |
|---|---|---|
| Recorded history (last ~6,000 years) | rivers (Natural Earth 1:50m, rank ≤ 6: the biggest only), lakes, climate-zone landscapes | **wetlands** (Sudd, Okavango, Inner Niger Delta, Pantanal, Mesopotamian marshes, Everglades, Congo swamps, West Siberian and Hudson Bay lowlands); many second-rank rivers; forests and grasslands drawn as colour only |
| Holocene (6,000–11,700 years ago) | today's rivers and lakes; Mega-Chad | the **Green Sahara** (land goes back to the latitude sketch); other Holocene lakes (Ptolemy, Megafezzan — debated) |
| Last ice age (~11,700–115,000) | ice sheets, sea level, rivers on the dry shelves | **ice-age lakes** (Agassiz, Bonneville, Lahontan, the Black Sea lake, Lake Carpentaria); the **mammoth steppe** and other vegetation |
| Before 3 Ma | seas, terrain, climate rocks, plant sketch | rivers and lakes of their own (few reconstructions exist; say so) |
Order I would build it in, each from published data with its licence checked, drawn as cartographers draw them (marsh tufts, tree and
grass marks — `docs/ART.md` › What it should leave behind): (1) wetlands and more rivers for the recorded-history map (candidates: the
Global Lakes and Wetlands Database v2, Lehner et al.; Natural Earth 1:10m rivers — licences to check); (2) the Green Sahara and Holocene
vegetation (candidates: BIOME 6000 pollen-based biomes at 6,000 years; Hoelzmann et al. 1998 for northern Africa); (3) the ice-age lakes
already listed under Release 2; (4) ice-age vegetation (candidate: Ray and Adams 2001).

**30 Nov: what the leading projects do that we could borrow** (Evan: “look at other leading edge projects, games, maps,
visualizations”). In order of what I would build:
1. **Your home through time** — Ancient Earth (dinosaurpictures.org/ancient-earth, Ian Webster, on Scotese's maps) went viral on
   one hook: *where was my town?* We already have the pin and This place through time; add a place search (an offline list of
   towns, or the browser's own “use my location”, so nothing personal leaves the page) that opens the place's story.
2. **The rocks under this place** — Macrostrat's API (`/api/v2/columns?lat=&lng=`, CC BY 4.0; Evan's Mac reaches it) gives the
   real rock column under a point: units, ages, rock types, settings. A row in This place through time (North America first).
3. **Life through time from our own finds** — Globaïa's *Geohistory of Life on Earth* (2026) stacks biodiversity by group, habitat
   and skeleton under narrated stories, with a climate band (PhanDA) beside it; the PBDB Navigator draws diversity for the region
   in view. We hold per-slice group counts now: a stacked band under the timeline, with the “where people looked” warning.
4. **Modelled climate** — climatearchive.org (Bristol; three.js) shows the same 109 HadCM3 runs on the Scotese maps, with
   temperature, rain, vegetation, currents and jet-stream layers and a “plot this place through time” button. The download is
   sized (0.9 GB, see the 30 Nov entry below); a climate row would then join This place through time.
5. **The real bone** — Smithsonian 3D (3d.si.edu) has CC0 glTF scans of fossils (check each record's notice); a 3D viewer on the
   cards whose specimen has one.
6. **Small deep-time facts** — HHMI's EarthViewer layers day length, the Sun's brightness, oxygen and CO₂ through time; each a
   one-line fact on the timeline once a verified source backs it.
Also seen: OneZoom (zoom from all life to one species; link out from cards), WebGPU globes (Earthquake Pulse Map, Semantic Globe:
type a phrase and the globe flies there, all in the browser), Genie 3 / Project Genie world models (explorable worlds from a
prompt, but DeepMind says they cannot place real geography accurately — only ever as a labelled *imagined* layer), and for the
planned game, *Ecosystem* and *ANLIFE* (creatures evolving to move). None of these says, tile by tile and line by line, what is
found, modelled or sketched — that is still what sets Before Us apart.

**30 Nov, later: This place through time** (the hex map's “city view”). A tile's card opens one chart of that spot from
540 Ma to today: where it lay (plate model, every 5 Myr), land or sea by the coast maps, land or sea by its own rocks
(the setting most of its dated sites record, from the Paleobiology Database), and its fossil finds per slice (log bars),
with purple dots where the rocks and the maps disagree, and plain sentences made from the same numbers. A tap on the chart
moves the timeline there. `WorldMap.tileStory(cell, done)` (engine; fetches all 109 fossil slices once, ~600 KB) and
`placeStoryHTML()` in `app.js`. Also opened from every animal card: each fossil site under “Fossils found at” is a button
(`placeStoryAt(lat, lon, name)`, `WorldMap.cellOf`). **Next:** real modelled climate per tile instead of the sketch (the
Valdes et al. 2021 HadCM3L runs on the same 109 Scotese maps, Zenodo 8237751, CC BY 4.0: scotese_02_tas.zip 305 MB + scotese_02_pr.zip 515 MB, plus PaleoCoastlines_v7.1.zip 85 MB for the PALEOMAP rotations — ask Evan before the ~0.9 GB
download); then the app.

**30 Nov: real fossil finds on the hex map** (Evan: “proceed, let's get a lot done”). The whole Paleobiology Database
(2.0 million finds at 279,000 sites, CC BY 4.0; about 350 MB downloaded with Evan's OK, kept outside the project) is
counted per tile and 5-million-year slice by `tools/build_fossils.py` into `tiles/fossils/` (one small file per slice,
loaded as the hex map needs it; `pbSlice()` in `engine.js`). The Fossils lens now colours tiles by finds (1–9 … 1,000+);
a tile's card says how many finds, at how many sites, about how many kinds, the biggest groups in plain words, and where
the rock was laid down (sea, shore, land) — and whether that agrees with the map. The How we know lens marks the
disagreements in purple. The page says, with a verified source (Raja et al. 2022), that counts follow where people have
looked. Also: tiles follow the coast maps where the two maps of the ancient Earth disagree (height then “not known”), and
land the elevation maps leave out is drawn plain instead of letting the painted map show through. **Next for it:** a
city-view-like panel for a site's tiles; the same map in the new app; possibly a bench score from the database's marine
and land sites once we know whether the coast maps were built from them (they may not be independent).

**29 Nov: the hex map** (Evan pointed at a strategy-game map of the US built from 31 public datasets on one hex grid;
“let's keep going, we were on to something”). The hexagon button turns the world into tiles: each is one cell of the
Scotese & Wright elevation maps (about 100 km), riding its plate (`drawTiles`, `hxState` in `engine.js`). Land or sea and
height are those maps' estimates; where it lay is the plate model's; climate and plants are the land-colour sketch,
drawn per tile as little trees, peaks, dunes by era (all code, no pictures). Lenses: Landscape, Height, Climate (a
sketch), Fossils (this atlas's animals of the moment on their tile), Rocks (climate rocks), Evidence (fossils or rocks
here, near, or the models alone). A tap says what the atlas holds for the tile, each line marked plate model, estimate,
sketch or found. 540 Ma to today. **Next for it:** the Paleobiology Database (CC BY; Evan's Mac reaches it) for real
fossil counts per tile and time — ask Evan before the download (size first); a city-view-like panel for a site's
tiles; then the same map in the new app.

**26 Nov: the living globe is live, and its land and sea are drawn by code** (Evan: “the sparkle looks bad / the land
isn't that great”; “can't we turn some aspects to pure code?”). Shipped: calm water (no sparkle, streaks or surf), crisper
clouds, the land coloured by climate at full size, and then, all in shader code: **eroded relief** (gullies cut down the
slopes, each finer set branching off the last, strong only where the elevation maps put high ground and steered downhill
by their slope; detail is added as you zoom, never finer than the screen can show) and **the sun's glint as Cox & Munk
measured it** (1954, verified; wider and dimmer where today's wind belts blow harder). Review hooks:
`WorldMap._relief(k)`, `_glint(k)`. Still to do on the globe: the creatures up close (off until they look polished),
Safari untested, and the globe in the new app.

**25 Nov, latest of all: Before Us is an evidence-led atlas of deep time; its style is Deep-Time History Painting**
(Evan; `docs/ART.md` › Before Us, and its style). Built: the **reconstruction brief** (`content/briefs/`, rules in
`tools/briefs.mjs`, checked by the build), the Kem Kem as the first brief (25 decisions: 14 documented, 9 inferred,
2 imagined, 13 papers), the painter's prompt and the reviewer's checklist built from it, and in the app **The Scene**
(the painting alone) and **The Evidence** (every part ringed by its status; *Where was this? What lived here? How do we
know?*). The living globe (moving sea and sky; the land coloured by its climate) shipped on 26 Nov (above).
**Next:** *A More Ancient Dorset* as the first brief written from scratch in this form — Lyme Regis in the
Early Jurassic, from Mary Anning's finds, after De la Beche's *Duria Antiquior* (1830): verify its papers first
(`tools/verify_refs.py`), then the brief, then the painting (Gemini credits needed). The story: perhaps the viewer at
the waterline, a small disturbance in the foreground, a large shape coming into view below — every scene needs a story,
not every story a disaster. Then: the switch between the fossil site on today's map and the same crust on the ancient one.

**25 Nov, later: every picture is checked before it is shown** (Evan: “every piece of artwork … verifies based on the
scientific papers and evidence … which version of the understanding … but then it still has to evoke that emotional
response”). `tools/review_art.py` keeps a registry of every picture (`tools/paint/art.json`), reviews each one against a
checklist built from the data with a second model, scores the feeling it raises, repairs failures by painting again with
the reviewer’s objections, and waits for Evan’s sign-off (`approve` / `reject`). The app shows only pictures that passed,
each with “How this picture was checked”. How it works: `docs/ART.md` › Every picture is checked.
State on 25 Nov: the Gemini credits ran out mid-repair. Shown: the Kem Kem scene (fixed Spinosaurus), the animals, ground,
plants, Earth, and 6 of the 32 events. Out until repaired: 24 events (20 never retried; capitanian, carnian, devonian and
grandecoupure failed 3 tries — the painter turns tree ferns and cycads into palms; consider leaving tree ferns out of
those prompts), and grenville and mackenzie are **held** (checked against a rule that allowed sea creatures before
580 Ma). The Kem Kem zoom tiles were cut from the previous painting and are not used until remade (`paint.py detail
kemkem --pro`, then `detail-assemble`). **Next, once Evan adds credits:**
`PAINT_MAX_CALLS=80 PAINT_BUDGET_USD=10 python3 -I tools/review_art.py repair` (then `repair event:grenville event:mackenzie`),
remake the tiles; then Evan signs off (`report` lists what waits). Then the globe in the new style (`docs/REBUILD.md`).

**25 Nov: life up close on the map** (Evan: “a top-down … charming vector drawn … version of some key animals … mosasaurus
swimming in the shoreline, triceratops … and the trees and vegetation … swaying in the wind”). Shipped on the old map:
29 animals in 14 body plans (`data_mapfauna.js`, `creatures.js`) and plants by era (`placePlants` in `engine.js`).
Next for it: more animals per period (each needs a plan; a pliosaur and a whale plan would cover many), nests at Egg
Mountain, the same layer in the new app’s globe when the engine moves.

**25 Nov, later: the rebuild comes first — read `docs/REBUILD.md`.** Evan wants the site moved off the one-generated-page
build into an app that can grow (“professional grade”). Steps 0 (measuring), **1 (engine speed) and 2 (content in `content/`) shipped 25 Nov**; **Step 3, the new app, is next.**
Content work below goes on in the data files; no new screens on the old app. The Kem Kem painting is built and tested
locally but **held by Evan — do not ship it until he says.** The hand-off steps just below are done (clone, key check,
first painting).

**Hand-off, 25 Nov: Evan is moving to a local session on his Mac mini.** Everything is on `main`. On the Mac:
1. `cd` into the dino-explorer clone (or `git clone https://github.com/evancarrigan85/dino-explorer.git`), then
   `git checkout main && git pull`.
2. Once: `npm i -D playwright && npx playwright install chromium` (for `node tools/test.js`) and `pip3 install pillow`
   (for `tools/paint.py`). The painter reads `GEMINI_API_KEY` from the shell, as Groundwork does; Evan’s new key starts
   `AQ.` rather than `AIza`, so it may need sending as a Bearer token.
3. `python3 -I tools/paint.py check` (free): does the key work, which way must it be sent (if Bearer, use
   `PAINT_AUTH=bearer` on every run), and are the image models visible?
4. `python3 -I tools/paint.py site kemkem --n 3` (~$0.20, capped at $0.75); look at every candidate in
   `tools/paint/candidates/kemkem/`; `tools/paint.py choose kemkem <n>`; then write the page side (item 1 below).
After the paintings: the polish release (battery, share card, home screen and offline, tap targets, a shorter phone
timeline, clean address, self-hosted fonts), then the card rewrite, a period per session.

**Evan, 25 Nov: “move away from the generic emoticons … we need a proper capability for the paintings of the landscape
scenes.”** Two answers, in this order:
1. **Painted landscapes — built, waiting for the key.** `tools/paint.py` paints the land, water, plants and light behind a
   scene with Google’s image model (`gemini-3.1-flash-image`, ~$0.07 an image at 1K; `--pro` for `gemini-3-pro-image`,
   ~$0.13). The prompt is built from the scene’s own `paint` brief in `data_sites.js` (a paraphrase of the paper: land,
   water, plants, light, and what not to paint), with a fixed museum-painting style, a layout sketch so the page’s zones
   still fit, and a hard ban on animals, people and text: **the animals stay the scientists’ silhouettes, on top, to
   scale.** Caps per run (`PAINT_MAX_CALLS` 8, `PAINT_BUDGET_USD` 0.75), `--dry-run`, and a committed spend log
   (`tools/paint/spend.jsonl`); the prompt sent is kept in `tools/paint/prompts/`. **Blocked on the key:** the form asking
   for it was declined on 25 Nov. Evan adds it himself: the environment menu in the session’s title bar → Edit → Network
   secrets, host `generativelanguage.googleapis.com`, header `x-goog-api-key`, no prefix. Then:
   `python3 -I tools/paint.py site kemkem --n 3`; look at every candidate (no animals, plants as briefed, no grass, palms or
   flowers, the far bank level where the bank animals stand); `tools/paint.py choose kemkem <n>` writes
   `tiles/scenes/kemkem.webp` and `PAINT` (`paintings-data.js`). Still to write when the first painting exists: the page
   draws `PAINT[id]` behind the silhouettes in `drawSite()` (cover-fit; the flat drawing stays as the fallback), a caption
   saying it is an AI-made painting of the setting the papers describe, checked by eye, with the prompt one tap away, and
   checks. After the Kem Kem: the next sites, then one landscape per period for the Insights tab.
2. ~~Icons instead of emoji, pass 1~~ **shipped 25 Nov** (see Shipped). **Pass 2:** the data icons still drawn as emoji:
   history and beliefs (choose each symbol with the same care as the text, never a stand-in from another faith), food-web
   nodes and finds not in `icon_map.js` yet, the timeline’s rarer event icons. Extend the table and rebuild
   (`node tools/build_icons.mjs <lucide-static 1.70.0>/icon-nodes.json`); the page changes everywhere at once.

**25 Nov: the audit’s order, as Evan approved it (“proceed”).** (a) ~~Silhouettes on pins and cards~~ and (b) ~~the phone layout~~
**shipped 25 Nov**; **(c) the polish release is next**: the share card (`og:image`, a fixed description), a real icon,
a web-app manifest and service worker (home screen, offline), `index.html` as the page itself, self-hosted fonts, the
map’s idle work (draw only when something changes; the water and wakes at a low frame rate, paused after a few
seconds without a touch), and 44 px tap targets. Then (d) the card rewrite, a period per session; then 12.3 and more
sites. On the phone the timeline bar still takes about a quarter of the screen: worth a look in (c). The plan as written on 23 Nov follows.


Evan asked for “a visual step forward” and for a plan that survives the session resetting. It is
**Release 12** below. Work it in this order: **12.0 → 12.2 → 12.3 → 12.1**. Then comes **Release 13**, more
events period by period (the backlog is `docs/EVENTS.md`). Its first batch, the empty Permian and Neoarchean
and the sparks already on the list, is a good small session to slot in between the others. 12.1 (the animal art) waits on
Evan’s choice and setup, and nothing else does. If he has chosen by the time you read this, do 12.1 right after
12.0. Before starting, check what Evan has done since: run `get_environment` and look for an `api.pixellab.ai`
network secret and for `api.phylopic.org` among the allowed hosts.

## The audit of 24 Nov 2026: what makes it look amateur (Evan: “what am I overlooking, what exposes that I’m an amateur most?”)

Measured on an emulated iPhone 13 and Pixel 7 (4× slower CPU, 9 Mbps), with axe-core, and by eye. Ranked by how much a
first-time visitor on a phone would notice. Evan works only from his phone now, so the phone is the product.
1. **On a phone the tabs do nothing you can see.** The tab content sits about 7,900 px down a scrolling box under the
   map; tapping “Humans” leaves the screen unchanged (all seven tabs screenshot the same). The map, the heart of it, gets
   about a third of the screen under the header, timeline and period text. **Fix:** a phone layout with the map
   full-width and the tab content in a bottom sheet that slides up (three heights), like a maps app. At the very least a
   tab tap must bring its content into view.
2. **Emoji are the animals.** At 150 Ma the map is ~30 identical green dinosaur emoji, and emoji look different on every
   device. **Fix:** silhouettes as map pins and on cards (12.1 step 4); an SVG icon set for the buttons.
3. **Two voices, and two-thirds of the cards unsourced.** 506 of 745 animal cards have no verified source; 56 use
   exclamation-mark hype (“The ocean EXPLODES with life!”, “all appeared at once!”, “longer than a bus”), and there are
   typos (“strait-shelled”). These are the original page’s cards; everything added since is careful. **Fix:** a rewrite
   and sourcing pass, period by period, with the `debate`/`wrong` fields filled where the science moved.
4. **Sharing and identity.** A shared link shows no picture (`twitter:card` says large image, but there is no `og:image`),
   and the description repeats itself and still says “from Snowball Earth”. The icon is a dinosaur emoji from the old name.
   The address ends in `dino-explorer.html` behind a redirect. There is no home-screen icon and no offline use.
   Fonts come from Google, which sends every visitor’s address to Google. **Fix:** a share card, a real icon, a web-app
   manifest and service worker (installable, works offline in the car), `index.html` as the page itself, self-hosted fonts.
5. **It runs the phone hot.** With the map’s decorative motion on, an idle mid-range phone’s main thread is **100% busy**
   (0% with motion off). **Fix:** draw only when something changes; run the water and wakes at a low frame rate and pause
   them after a few seconds without a touch.
6. **Small targets.** 53 controls under 32 px on a phone (Apple asks for 44). Children’s fingers.
7. **Map crowding.** Pins cover the continent and ocean names (“LAURASIA”, “TETHYS SEA”). **Fix:** labels avoid pins, and
   at world zoom one pin per group with a count.
What is already beyond most professional sites, and should be kept as it is: Crossref-verified references, the
benchmark ratchet, 289 checks, and uncertainty said on the page. axe-core finds only two moderate issues (landmarks).

**Proposed order:** (a) silhouettes on pins and cards; (b) the phone layout; (c) a polish release for 4–6; (d) the card
rewrite, a period per session; (e) hero pictures (below); (f) real fossils in 3D. Plus a review gallery after every
release (`tools/eye`, below), published as a private page Evan can open on his phone.

**Better pictures of the animals, three tiers.** (1) Silhouettes everywhere: done for the scene, next for pins and cards.
(2) Hero pictures for the ~50 animals children look for first: painted by an image model **inside the scientist-drawn
PhyloPic outline** (the outline sets the anatomy, the model only paints), with a check that the painted shape matches the
outline, a by-eye check against the card (feathers, hands, posture), and a label saying it is AI-painted over whose outline.
Palaeontologists and palaeoartists object to AI pictures that invent anatomy (#PaleoAgainstAI), so disclosure and the
outline rule are not optional. Or commission a palaeoartist for the same 50. Evan already has a Gemini key (Groundwork);
it would go in as a network secret for this environment, never in chat. (3) The real thing: Smithsonian 3D scans are CC0
and download as glTF, which `<model-viewer>` shows in the page and in AR on a phone. Needs `3d.si.edu` approved.

**`tools/eye` (the review tool, not built yet).** One command that walks every tab at six times on phone and desktop,
screenshots each, measures load, idle CPU, tap targets, overlaps, console errors and axe, and writes a gallery. Claude
reads the gallery as a reviewer, and it is published as a private page for Evan. Plus the two human eyes no tool
replaces: Evan’s children using it for ten minutes, with notes on where they get stuck, and one palaeontologist or
museum educator reading 20 random cards.

## Where things stand

| | |
|---|---|
| Animals | 745 + 24 members of the human family; 194 dinosaurs; 47 proto-mammals (synapsids); 17 signs of life from before 720 Ma (microbes, seaweeds, the first possible signs of life), 6 of them older than any map of the land |
| Family trees | Four, linked to each other and to every animal card: the road to mammals, the dinosaur tree, from fish to four legs, the reptile tree |
| Tabs | Life · Humans · Insights · Finds · Quiz · Geology |
| Timeline | **4,567 million years ago → today**: the Hadean, the four Archean eras and every Proterozoic period, each with its insights and sources. Before 1,800 Ma no map of the land exists, so none is drawn and the map says so in words |
| Map | Plate motion **1,800 Ma → today** (Merdith et al. 2021 for the last billion years, Cao et al. 2024 before); **seas over the continents 540 → 3 Ma** (Kocsis & Scotese 2021, a map every 5 Myr); **ancient relief and sea depth** (Scotese & Wright 2018 PaleoDEMs, WebGL, blended between maps); Ice Age shorelines at 9 sea levels; ice sheets; today's mountains for the last 5 Ma; temperature readout and stripe (540 Ma → today); **the last 3.6 Ma from published records**: sea level (Lambeck 2014, Spratt & Lisiecki 2016, Berends 2021), ice sheets (PaleoMIST every 2,500 years to 80 ka, Batchelor et al. 2019 to 3.6 Ma), today’s rivers back to 3 Ma, and rivers traced across the dry sea floor |
| Finds | 59 discovery stories, 16 from before 1800 (every one from 1500 on with a source), and “What this atlas borrows” |
| References | 594, every one a published work confirmed in Crossref |
| Age of Mammals | Told epoch by epoch: Paleocene, Eocene, Oligocene, Miocene and Pliocene each have their own chapter (header, map title, Insights), with sources |
| What helped and threatened people | 11 helps and 10 threats in the Humans tab (“At this time”), from 7 Ma to the Black Death, each with its papers and what is argued over |
| History | 27 empires and kingdoms (25 sketched on the map) and 17 beliefs in six families, in the Humans tab; calendar years and a “Recorded history” zoom |
| Extinctions | Their own tab: seven events, a severity chart, and a map scene for each; then 13 smaller crises, each a sourced timeline event |
| Connection | “Your ancestor at this moment” bar under the map (26 steps, the birth of the Earth → today); four guided journeys |
| Living map | Wakes behind drifting land, light on the water, eruptions and impacts at 22 places (511 Ma → 1815 CE), each tied to a sourced event |
| Animal art | PhyloPic silhouettes (CC0, public domain and CC BY, every artist credited) on the map pins, cards and lists for 601 of the 720 animal cards (380 the animal itself, 16 one member of its group, 205 a relative, each labelled), 427 drawings in `tiles/sil/p`; the other 119 and the human family keep their emoji |
| Checks | 289 passing, plus the benchmark ratchet (`tools/bench`) |
| Page | about 2.2 MB, one file (plus tiles loaded on demand: close-up terrain and coast, and 1.2 MB of ancient elevation maps) |
| Name | **Before Us — a deep-time atlas of Earth, life and people** (title and header; repository and file names unchanged) |

**Source coverage** (entries that cite at least one verified paper):

| Area | Covered | Missing |
|---|---|---|
| Human species | 24 / 24 | — |
| Animals | 174 / 636 | dinosaurs 43/159, mammals 35/143, invertebrates 28/83, fish 9/47, synapsids 3/22, amphibians 3/19, reptiles 8/29, marine reptiles 4/20, pterosaurs 0/12, crocs 1/14, birds 12/26, plants 2/14, microbes 0/3 |
| Finds | 38 / 52 | xenophanes, cyclops, dragonbones, shenkuo, steno, maastricht, megatherium, cuvier, owen, hadrosaurus, bernissart, tyrrell, trex, tendaguru |
| Cultures | 22 / 33 | jomon, jericho, catalhoyuk, skara-brae, uruk, indus, egypt, thule, cahokia, great-zimbabwe, cities-today |
| Drowned sites | 8 / 14 | cosquer, tybrind, pavlopetri, heracleion, baiae, port-royal |
| Periods | 12 / 15 | cambrian, carboniferous, jurassic |
| Food webs | 8 / 15 | cryogenian, ordovician, silurian, devonian, carboniferous, permian, jurassic |

## Is the map as good as it can be? No — and this is the honest list

What it does well: the land really moves the way the published plate model says; Ice Age coasts,
land bridges and ice are drawn from real depth data and a real sea-level curve; nothing is drawn
that the data cannot support.

What is missing, most important first:

1. ~~Before the Ice Age, the coastlines are today's coasts carried back in time.~~ **Fixed 17 Nov
   2026** for 540 → 3 Ma: the sea over the continents and the ancient coasts are drawn from Kocsis &
   Scotese (2021). What remains: their coast is the sea at its *highest* in each 5-Myr stage, the dots
   are ~1° (about 100 km), they were made on another plate model (PALEOMAP), and nothing exists before
   540 Ma. All four are said in "How this map is made".
2. ~~No ancient mountains.~~ **Fixed 17 Nov 2026**: light and shadow from the PaleoDEMs, 540 → 3 Ma,
   and the depth of the shallow seas. Limits: 1° points, estimates of heights long worn away, WebGL
   and http needed (a saved copy shows the map without them).
3. **Land colour is a latitude sketch**, not reconstructed climate. Release 3 adds the rock evidence
   (coal, salt, glacial deposits) as a layer, which is both more honest and more interesting.
4. ~~Ice sheets are drawn shapes.~~ **Fixed 18 Nov 2026**: PaleoMIST 1.0 (every 2,500 years, 80 ka → today) and
   Batchelor et al. 2019 (12 moments to 3.6 Ma), each shown only while the sea level says the ice was that big.
   Limits: unmapped glacials (1.8–0.9 Ma) use the nearest outline, paler; Patagonia before 80 ka is a stand-in.
5. **Ice Age coasts are coarse** — a 37 km depth grid. Fine for the world view, blurry when zoomed in
   on Doggerland or Beringia. No rivers, no Ice Age lakes. Release 4.
6. **Markers are emoji and pile up** where many animals share a fossil site (Morrison, Hell Creek,
   Liaoning). Release 5 (clustering) and Release 6 (custom sprites).
7. **Shorelines near the old ice sheets are wrong in a known way**: the map lowers the sea evenly,
   but land under the ice was pushed down and has been rising since (Hudson Bay, Scandinavia). This
   cannot be fixed cheaply; it is stated in "How this map is made" as part of Release 4.

---

## Release 0 — Make it feel real (Evan, 16 Nov: "richer, more impactful, more natural")

What shipped that day: a tap on the map no longer moves the map or the time (it used to jump to the
animal's first fossil site); view changes glide; and for recorded history the land is coloured and
textured from a published climate-zone map. What is still to do, most valuable first:

1. **Landscape in deep time, from the rocks.** The land texture is research-based only for the last
   6,000 years. For everything older it is still the latitude sketch. Three sources, in order of how
   soon they can be used:
   - *Climate-indicator rocks* — **shipped 16 Nov** (`tools/build_rocks.py`, Boucot, Chen & Scotese
     2013, credited on the page; Evan said proceed). 6,305 patches from 8,521 dated sites, painted as
     soft washes and carried on the plates. Next: tune patch size against Evan's eye on a phone; add
     the atlas's other indicators (reefs, evaporite basins) only if they read clearly; and still
     confirm the atlas's reuse terms with SEPM before anything commercial.
   - *Ancient shorelines and mountains* (Release 2) — needs `www.earthbyte.org` or `zenodo.org`.
   - *Ice Age vegetation* (the mammoth steppe, shrunken rainforests): find a published, downloadable
     reconstruction of the world 21,000 years ago before promising this.
2. **Custom sprites** (Release 6) — the single biggest change to how it looks. Blocked on the
   PixelLab token.
3. **Animals that arrive and leave** — shipped 16 Nov: a short rise on arrival, a fading medallion on
   departure (skipped when the change is wholesale, e.g. a tab switch).
4. **Fewer, calmer pins** — partly shipped 16 Nov: a "+N" badge where animals did not fit (tap to zoom
   in), and place names hidden on a crowded map until you zoom; on a phone the history section starts
   with two of its four layers on.
5. **A front door** — shipped 16 Nov: six ways in (Your story first), on every fresh visit and from
   the globe in the header; a shared link skips it. Next: remember a returning reader's choice.
6. **Rivers and lakes** — shipped 16 Nov, for the last 12,000 years only (before that the ice sheets
   and other river courses make today's map wrong). Next: Ice Age lakes (Agassiz, Bonneville,
   Mega-Chad) from a published source, and **night lights** for the last century.
7. **Sound**, off by default. Ask Evan first.

## Release 0b — Animal coverage (Evan, 16 Nov: "lots of areas not having anything")

A count of animals by period and region found whole continents empty. 37 animals were added to fill
the worst gaps (India, Australia, Antarctica and Siberia in the dinosaur age; Africa and East Asia in
the Ice Age). Still thin, and next in line — re-run the count before choosing:

- **Carboniferous** outside North America and Europe (almost nothing: it was the ice-covered south).
- **Ordovician, Silurian and Devonian** in Asia, South America and Africa.
- **Permian** in China, India and Australia; **Triassic** in India, Australia and Siberia.
- **Cretaceous** Europe (11) against North America (63); **Jurassic** South America and Africa.
- **Paleogene and Neogene** in Australia, Africa and East Asia; **Quaternary** Africa and India.
- North America is over-represented everywhere, because most famous fossils are from there. Say so
  on the page rather than hide it: empty map is partly empty science.
Each new animal goes in its period’s file in `content/animals/` with the paper that described it.

## Release 1 — Finish the sources (no blockers; start here)

**Goal.** Every card cites at least one verified paper, or says plainly that it rests on standard
references. This is what Evan asked for: research is foundational.

**Order.** (a) the 14 finds and the 3 periods / 7 food webs / 6 drowned sites / 11 cultures listed
above — small and visible; (b) the 116 dinosaurs without a source; (c) Ice Age and other famous
mammals; (d) everything else, group by group, worst coverage first (pterosaurs, microbes, crocs).

**How.** Add lines to `tools/source/refs_wanted.txt` (`key | surname | year | title | targets | DOI`),
about 40 at a time, then `python3 -I tools/verify_refs.py`. For each animal prefer, in order: the
paper that named it; a recent redescription or review; the paper behind the specific claim on the
card (size, diet, colour). One paper may carry several targets. For a `MISS`, read the "closest"
line: usually the title is slightly off. Correct it or pin the DOI. If it still cannot be matched,
leave the entry unsourced.

Pre-1900 naming papers often have no DOI (Leidy 1858, Owen 1842, Osborn 1905 in the AMNH Bulletin).
Do not hunt for them; cite a modern redescription instead. Books (Mayor's *The First Fossil Hunters*,
Rudwick on Cuvier) may be in Crossref as `book` — the checker accepts that type.

**While there:** every card's facts get re-read against the paper just attached. Where they disagree,
the paper wins and the card is corrected in `content/animals/<period>.json` (or the relevant `data_*.js`).

**Done when.** Coverage table above is 100% for finds, periods, food webs, drowned, cultures and
dinosaurs; `--audit` exits 0; the "All sources" panel count matches. Expect roughly 250–350 more
references. Several sessions; ship after each batch.

**Claims in the Finds data to double-check against a source in this release** (written from general
knowledge; believed right, not yet tied to a paper): Tendaguru "more than 200 tonnes"; Walcott "more
than 65,000 specimens"; Bernissart "at least 38" and "more than 300 m"; Buckland's 12 m estimate;
Rising Star "about 18 cm" and "more than 1,500 pieces, at least 15 individuals"; Borealopelta "about
7,000 hours"; the Kamoyapithecus naming; Tina Negus's age and the teacher's reply; the Laetoli dung
story (1976) and trail length; Jefferson's hope for living mammoths; Sue's sale price; the Munich
bombing date; the Tiktaalik naming with the Nunavut elders. Fix or soften anything a source does
not support.

## Release 2 — Ancient shorelines and mountains

**Shipped (17 Nov 2026): the shorelines.** No host was needed after all: Kocsis & Scotese's
PaleoCoastlines (CC-BY 4.0), already turned back to present-day positions as ~1° pixels by
J. Salvador Arias, are in a public GitHub repository (`js-arias/gml-kocsis`) that `git clone` reaches.
`tools/build_seas.py` ties every pixel to one of our plate families; the page traces the outlines
itself, plate by plate. See `tools/README.md`. A check on every one of the 109 maps makes sure each
outline closes and no plate's outline reads as most of the globe (one did, before a fix: the whole
Atlantic turned to land at 65 Ma in a zoomed view).

**Found in the 18 Nov review, not yet fixed:**
- *Long-lived animals show their famous sites at every age they lived* — the Dorset and Seppenrade
  ammonites appear in the Devonian. Give sites of long-ranging groups their own ages (from the papers
  that describe each site) and show a marker only inside its site's age.
- *Coasts change in one step every 5 million years* (e.g. 250→245 Ma drains much of Pangaea's shelf at
  once). A short dissolve between neighbouring maps would soften it without drawing an in-between shape.
- *Up to a tenth of the land drawn at 400–280 Ma is today's outline with no sea map under it* (terranes
  the two plate models place differently). Consider fading such pieces.

**Next for the seas, in order:** name the great seaways on the map (Western Interior Seaway, the
Trans-Saharan seaway, the Turgai Strait, the Zechstein Sea), each with a verified source and dates
taken from the maps; a “Watch the Earth being made” story for the Western Interior Seaway; a share of
marine fossil sites that fall in water before vs after (report it); a cross-fade between neighbouring
maps instead of a jump.

**Shipped (17 Nov 2026): the mountains and the depths.** An earlier note here said the PaleoDEMs were
CC-BY-NC-ND; that came from a 2019 mirror's label and was wrong — the authors' own Zenodo record
(10.5281/zenodo.5460860, now reachable) is **CC BY 4.0**, and so is the licence file in the download.
`tools/build_dem.py` turns them back to today's positions and `engine.js` draws them with WebGL.
**Next for the terrain:** sharper close-ups from the 0.1° PaleoDEMs (207 MB on Zenodo; cut into tiles
by region and age like `tiles/relief`), a gentle tint for high ground, and ocean-floor depth beyond
the continents (needs seafloor ages — not on disk).

**Goal (original).** For 400 Ma → 2 Ma, draw where the sea actually covered the continents and where the
mountain belts stood, on top of the moving plates.

**Data.** Cao, Zahirovic, Flament, Williams, Golonka & Müller (2017), *Improving global
paleogeography since the late Paleozoic using paleobiology*, Biogeosciences 14, 5425 (verify the DOI
with the checker; believed `10.5194/bg-14-5425-2017`, CC-BY). It ships polygons for land, shallow
sea, mountains and ice at 24 time slices, built for the Matthews et al. 2016 plate model. The
supplement is hosted by EarthByte.

**Blocker.** `www.earthbyte.org` is not reachable from the cloud environment (tested 15 Nov 2026;
`zenodo.org` is not either). **Ask Evan** to approve the host (the session can propose it with the
environment tools), or to drop the zip into the repository. Alternative if Cao is unavailable:
Scotese & Wright (2018) PaleoDEM rasters on Zenodo (1° grid every 5 Myr, back to 540 Ma) — same
method below, starting from rasters instead of polygons.

**Method.** The polygons are in *ancient* coordinates for a *different* plate model, so they cannot
be drawn directly. Convert each one to present-day coordinates, then let our own plates carry it:

1. For each time slice, reverse-reconstruct the polygons to today with pygplates, using the
   Matthews 2016 rotations and static polygons. Those files are already cloned at
   `gplates-web-service/django/GWS/data/deprecated/MODELS/MATTHEWS2016` (see `tools/README.md` for
   the clone command).
2. Intersect with our plate pieces (the same cut `tools/build_plates.py` makes) so each fragment has
   a plate id, and simplify (tolerance about 0.15°).
3. Pack as `build_shelf.py` does into `tools/source/paleogeo-data.js`: slices → classes (shallow
   sea, mountain) → polygons. Budget 250 KB; coarsen until it fits.
4. `engine.js`: at time *t*, take the nearest slice (cross-fade between neighbours as the shelf
   levels do), rotate its polygons with the existing plate rotations, and draw shallow sea as a
   pale-blue wash over the land layer and mountains with the relief tint. Turn off the present-day
   relief layer wherever a slice exists.
5. Add a paragraph to "How this map is made" naming the source, the slice spacing, and that between
   slices the picture is blended.

**Done when.** At 90 Ma a seaway splits North America; at 150 Ma much of Europe is islands; at
300 Ma a mountain belt crosses Pangaea; markers for marine animals at those times sit in water more
often than before (add a check: share of marine fossil sites that fall on shallow sea or ocean,
before vs after — report it, do not hard-code a threshold on the first pass). Page stays under
1.5 MB. New checks for the layer's presence and for two or three named features.

**Risk.** The two plate models disagree by a few hundred km in places, so reverse-then-forward can
leave slivers. If it looks wrong, restrict the layer to polygons whose present-day position falls
inside or within 2° of our land pieces.

## Release 3 — Climate clues layer (data is already on disk; check the licence first)

**Goal.** A map toggle, "🌡 Climate clues", that shows the rocks geologists actually read climate
from: coal (wet), salt and gypsum (dry), glacial deposits (ice), bauxite and laterite (hot and wet).
It answers "how do we know it was warm?" on the map itself.

**Data.** `gplates-web-service/django/GWS/data/paleo/Boucot_paleolithology.csv` — 8,698 points with
today's lat/lon (`X`,`Y`), a code (`LithCode`), and an age range (`FROMAGE`,`TOAGE`). From Boucot,
Chen & Scotese (2013), *Phanerozoic Paleoclimate: An Atlas of Lithologic Indicators of Climate*.

**First:** find the redistribution terms for this dataset. It is distributed inside a GPL repository,
but the atlas is a SEPM publication. If the terms are unclear, **ask Evan** before embedding it.

**How.** `tools/build_clues.py`: map the codes to four or five kid-readable classes, thin to one
point per 4° cell per class per 10 Myr bin (target under 3,000 points, about 40 KB packed), write
`clues-data.js`. Engine: a `clues` layer of small coloured dots attached with `WorldMap.attach(lat,
lon, age)` and shown when the timeline is inside the point's age range. App: a toggle button beside
the globe button, a legend, and one paragraph in Insights ("How do we know?") that points to it.

**Done when.** At 300 Ma coal dots line the equator and glacial dots cover southern Gondwana; at
250 Ma salt dots sit in the middle of Pangaea. Checks for both.

## Release 4 — The recent world in detail (Evan asked for this twice)

1. **Finer Ice Age coasts where people lived.** Regional shelf tiles at about 2 km for Doggerland,
   Beringia, Sundaland–Sahul, the Persian Gulf, the Adriatic and the Black Sea, drawn in place of the
   global level when the map is zoomed past a threshold. Source: ETOPO 2022 or GEBCO. Check which
   host is reachable (`www.ngdc.noaa.gov`, `download.gebco.net`); if neither, **ask Evan**.
   Extend `tools/build_shelf.py` with a `--region` mode.
2. ~~Published ice-sheet edges.~~ **Shipped 18 Nov 2026** (PaleoMIST 1.0 and Batchelor et al. 2019; see Shipped).
   Dalton et al. 2020 (North America, finer steps) is still better for the deglaciation if its files can be reached.
3. **Ice Age lakes.** Rivers are done (today’s back to 3 Ma; traced across the dry sea floor, 18 Nov 2026).
   Still to do: Lake Agassiz (an outline traced from Teller et al. 2005 is in github.com/evangowan/glacial_lakes,
   LGPL — check the licence), Lake Bonneville and Lahontan, Mega-Chad, the Black Sea lake, Lake Carpentaria —
   as polygons with a date range, each with a verified source; the ice-dammed lakes of Siberia (Mangerud et al. 2004).
4. **More drowned and early sites**, sourced as they are added: Yonaguni is *not* one (natural
   rock — say so if Evan asks); candidates with real literature include the Sunda and Sahul shelf
   finds, the North Sea's Brown Bank, Hoyo Negro (Mexico), Lake Huron's caribou drives (already in),
   Florida sinkholes, and the Black Sea settlements debate.
5. **State the rebound limitation** in "How this map is made" (item 7 in the list above).

## Release 5 — Map polish (no blockers; good small session)

- **Cluster markers** that overlap at the current zoom into one bubble with a count; tap to zoom in.
  The fan-out lines stay for groups of up to about six.
- **Keep big labels clear of markers** (the "LAURASIA" label is hidden at 150 Ma): nudge or fade a
  label when markers cover it.
- **Ocean names by time**: check that "Pacific Ocean" does not appear before the Pacific plate
  existed (about 190 Ma); use Panthalassa before that. Review every row of `OCEANS`/`LABELS`.
- **Make the temperature stripe readable**: it is 4 px tall. Try 6 px with a small legend, or a
  thermometer beside the map title on wide screens.
- **Plate boundaries toggle** only if it can be done from the model's topologies in under 150 KB.

## Release 6 — Custom sprites with PixelLab (blocked on the API token)

**23 Nov 2026: superseded by Release 12.1.** PixelLab makes pixel art only (16–768 px), which suits the game
better than the atlas. The art decision is now in 12.1; the method notes below still hold if pixel art is chosen.

**Blocker.** The token has not been saved: the secure form was declined or could not be shown, twice.
Evan adds it himself in the cloud environment's settings (environment menu in the session title bar →
Edit → Network secrets) for host `api.pixellab.ai`, as a bearer token. Never ask for it in chat.

**Method — reuse what Groundwork learned** (`px/pixellab.py` in the Groundwork repository):

- Endpoint `https://api.pixellab.ai/mcp`, tool `create_map_object`: one credit per image (about
  2,000 per cycle). `create_1_direction_object` costs 20–40; do not use it.
- **Generate at 192 px and scale down**; small canvases smear detail.
- Put every decision in one batch; a small tweak is lost in the generator's variance.
- One style suffix on every prompt so the set looks like a set: side view, facing right, single
  animal, transparent background, clean pixel art, readable silhouette.

**Pilot (12 credits, then stop and show Evan):** Tyrannosaurus rex, Triceratops, Stegosaurus,
Brachiosaurus, Velociraptor (feathered), Spinosaurus, Woolly Mammoth, Smilodon, Dunkleosteus,
Anomalocaris, Dimetrodon, Tiktaalik. Prompts must follow the card's own facts (feathers, posture,
proportions) — a sprite is a claim about the animal. Write `tools/sprites.py` (batch file in,
PNGs out to `tools/sprites/`, a contact sheet on light and dark), commit the PNGs, and embed them
as one packed sheet used by the cards and the map markers, with emoji as the fallback.

**Do not** generate all 616 before Evan has seen the pilot sheet and chosen a style.

## Release 7 — Finds, second pass

- **"Named in" chart.** Add `named: <year>` to every dinosaur (from the naming paper attached in
  Release 1) and draw dinosaurs named per decade. The point for kids: most were named in their
  parents' lifetime.
- **Quiz questions from finds** (`quiz.js`): who found it, what did they get wrong, which came first.
- **More finds**, each sourced: Hooke 1665; Gesner 1565; Ötzi 1991; Java Man 1891; La Brea; the
  Karoo; Messel; Dinosaur Provincial Park and the Sternbergs; Ghost Ranch; Dorothy Garrod at Mount
  Carmel; the Leakeys at Koobi Fora; Patagotitan 2014; Yutyrannus 2012; the Dakota "mummy".
- **Who found it — on the cards.** A one-line "Found by" on animal cards that have a find.

## Release 7b — Family trees, second pass

The tree view (`data_trees.js`, `treeHTML()` in `app.js`) hangs every animal on the branch with the
longest matching lineage path, so a new tree is mostly data.

- **More trees**, each with two or three verified sources and a "where the experts disagree" note:
  fish to four legs (lobe-fins → Tiktaalik → early tetrapods → amphibians and amniotes); the ruling
  reptiles (crocodile line, pterosaurs, dinosaurs — one tree that shows pterosaurs are *not*
  dinosaurs); sea reptiles (ichthyosaurs, plesiosaurs, mosasaurs — three separate returns to the
  sea); whales from hoofed mammals; elephants; horses; arthropods. The human family already has its
  chart in the Humans tab; link the two both ways.
- **Split the mammals properly.** The Mammals branch currently lists its 28 groups as a flat fan of
  twigs. Give it real structure: egg-layers, pouched mammals, placentals and the four great
  placental branches, with the extinct groups placed (and marked uncertain where they are).
- **Check every "＋ new feature" line against a source** (Release 1 standard). They were written from
  general knowledge and reviewed for plausibility, not yet each tied to a paper. The same goes for
  the 44 animals added with the trees: 25 of them cite the paper that named or described them; the
  sizes, dates and one-line facts of the rest need the Release 1 treatment.
- **A time-scaled drawing.** The outline view works on a phone; on a wide screen a real branching
  diagram with time left to right would show *when* each split happened. Split dates must come from
  a published dated tree, not be estimated here.
- **Link from the cards**: a "🌳 See it on the family tree" button on every animal that has one.

## Release 7c — The other families (asked for by Evan; designed, not built)

Evan asked for the synapsid treatment — a tree, plus the missing members — for the other families.
The design was worked out on 15–16 Nov and nothing has been built yet. Build it as data in
`data_trees.js` plus a new `data_branches.js` for the animals.

- **Two of the three new trees shipped 16 Nov** (*From fish to four legs* and *The reptile tree*, built
  from animals already in the app, with `link` branches between trees and a “Family tree” button on
  every card). Still to do: *Jointed legs* (arthropods), and the ~30 animals for thin families below.
- **Originally planned:** *From fish to four legs* (early chordates → jawless fishes → jaws → bony fishes
  → lobe-fins → fish with limbs → four-legged animals → the egg laid on land, ending in two link
  branches that open the mammal tree and the reptile tree). *The reptile tree* (early reptiles;
  lizards, snakes and the mosasaurs that belong with them; turtles; the sea reptiles, with their
  uncertain place stated; then the ruling reptiles splitting into the crocodile line and the bird
  line — pterosaur cousins, pterosaurs, dinosaur cousins, dinosaurs). *Jointed legs* (lobopodians →
  Opabinia → radiodonts → true arthropods: trilobites, the pincer-mouths, the jaw-biters).
- **Give the Mammals branch real structure** in place of the flat fan of 28 twigs: egg-layers; the
  extinct side branches; pouched mammals; placentals in their four great groups (Africa's mammals,
  the sloth-and-armadillo group, primates-and-rodents, and the northern group that holds bats,
  carnivores, hoofed mammals and whales), with an honest "placement uncertain" branch.
- **A `link` field on a branch** that opens another tree, and a "🌳 See it on the family tree" button
  on every animal card.
- **About 30 animals for thin families**, each with the paper that described it: pterosaurs
  (Anurognathus, Dsungaripterus, Tapejara, Anhanguera, Ctenochasma, Cryodrakon from Alberta,
  Caelestiventus, Kunpengopterus) and their cousins (Lagerpeton, Scleromochlus); the crocodile line
  (Protosuchus, Terrestrisuchus, Carnufex, Dakosaurus, Pakasuchus, a phytosaur); sea and other
  reptiles (Cartorhynchus, Stenopterygius, Dinocephalosaurus, Albertonectes from Alberta,
  Polycotylus, Platecarpus, Odontochelys, Najash); amphibians and early tetrapods (Elpistostege from
  Quebec, Diadectes, Gerobatrachus, Triadobatrachus, Metoposaurus, Koolasuchus, Beelzebufo).

## Release 0c — Make the map feel alive (Evan, 17 Nov: "make the map feel like nothing else, like it's alive")

Shipped so far: wakes behind drifting land, light on the water, eruptions and impacts, animals that
rise and fade, flick momentum, fly-to, stories and extinction scenes. In order of impact, next:

1. **Life that moves.** Herds and migrations drawn as soft moving trails where the evidence supports
   them: mammoths and people across Beringia, wildebeest-like grazers on the Ice Age steppe, whales
   along today's routes. Each path needs a source; draw only what a paper says moved.
2. **Seasons and daylight.** A slow day/night terminator on the globe and a yearly pulse of sea ice and
   snow at the poles in the last few thousand years — the planet breathing. Pure astronomy, no claims.
3. **Ice Age cycles that breathe.** Animate ice sheets growing and shrinking with the sea-level curve
   already in the page, instead of stepping.
4. **Ocean currents.** Flowing particles along today's great currents (Gulf Stream, Kuroshio, the
   Antarctic Circumpolar) for recent times, from a published current climatology; earlier only where
   a reconstruction exists.
5. **Weather of deep time.** Gentle cloud bands in the tropics and storm tracks, shifting with the
   reconstructed temperature — labelled as an illustration.
6. **Sound, off by default** — wind, surf, an eruption's rumble. Ask Evan first.
7. **WebGL map** for smooth 3D zoom and lit relief (see the render discussion of 17 Nov) — the biggest
   single step, several sessions.

## Release 7d — Finding your way around (navigation)

The content has outgrown six tabs and a list. In order of value:

1. **Search everything.** One box that finds animals, humans, cultures, drowned sites, finds,
   periods, places and family-tree branches, and goes there. Today's box only searches animals.
2. **A front door.** A first screen (and a Home button) with four or five ways in: *Your story*,
   *Pick a time*, *Pick an animal*, *How do we know?*, *Where was my town?* — instead of landing in
   the Jurassic with a list.
3. **More journeys**, since they are cheap to write and are the easiest way in: the Ice Age world;
   the first people in the Americas; from dinosaur to bird; the return to the sea (whales); the
   Cambrian explosion. Add journey sources under `j:<id>` and show them on the last stop.
4. **Deep links for everything**: finds, tree branches, journeys and stops in the address bar, so a
   page can be shared at an exact place.
5. **"Related" on every card**: its family-tree branch, its find, what it ate and what ate it (from
   the food webs), and who else lived then — so every card leads somewhere.
6. **Two reading levels**: a short card for a six-year-old, the full one for everyone else.

## Release 7e — The living map, second pass

Shipped so far: wakes, light on the water, eruptions and impacts. Next, in order:

- **Extinction scenes, second pass.** Seven scenes shipped (`SCENES` in `app.js`). To add: the
  end-Guadalupian crisis (about 260 Ma, Emeishan Traps) and the Carnian rains (233 Ma) as smaller
  events; a scene for the Late Devonian's second crisis; palaeogeography under the scenes once
  Release 2 lands (the seaway matters for the asteroid's tsunami); and check each scene's timings
  and colours with Evan and the kids — they were tuned from still frames.
- **Ice that breathes**: animate the ice-sheet edge as the Ice Age cycles pass, rather than stepping.
- **A terminator line and soft daylight on the globe view**, turning slowly while idle.
- **Markers that arrive**: a short rise-and-settle when an animal first appears as time moves, and a
  fade when it goes extinct — so scrubbing through an extinction visibly empties the map.
- **Sound, off by default**: one low tone for eruptions and impacts, wind over ice. Ask Evan first.
- **Ancient shorelines (Release 2)** remain the biggest visual gain; the motion will look far better
  on real palaeogeography.

## Release 7f — History, second pass (empires, kingdoms and beliefs)

Shipped: `data_history.js`, shown in the Humans tab once the timeline is inside the last 5,500 years.
Next, in order:

1. **Better borders.** Seven empires now shift (Rome, Persia, Han, the Caliphates, the Mongols, the
   Ottomans, the Inca: two to five hand sketches each, switched by date). The other eighteen still show
   one sketch of greatest reach for their whole life — Russia, Qing, the Mughals and Maurya most need
   stages next, and the Mongols need the four khanates after 1294. The open
   `historical-basemaps` dataset on GitHub (reachable from here) has world borders at about fifty
   dates, which would let empires grow and shrink truthfully. It is GPL-3.0, so embedding it puts
   that licence on the page — **ask Evan** before using it. Until then, do not animate the sketches'
   size: that would claim borders nobody has data for here.
2. **Fill the gaps.** Missing and worth adding, each with a source: Sumer's city-states, the Hittites,
   Kush and Nubia, Carthage, Alexander's empire and its successors, the Parthians and Sasanians,
   Byzantium, the Vikings, Ghana and Songhai, Great Zimbabwe (a culture card exists), Benin, Ethiopia
   after Aksum, the Khmer (a culture card exists), Japan, Korea, Vietnam, the Olmec, Teotihuacan,
   Tiwanaku and Wari, the Mississippian towns, the Comanche and Lakota, Hawai‘i and Tonga, the
   Portuguese, Dutch and French empires, the Soviet Union, and the countries of today.
3. **Beliefs.** Add Mesopotamian religion, Manichaeism, Tengrism (the sky-god of the steppe), Yoruba
   religion and its Atlantic descendants, the Dreaming of Aboriginal Australia (with care, and from
   published Aboriginal-authored sources), Mormonism, and "no religion" as a modern position. Give
   Christianity and Islam their main branches. Tie each belief's "today" figure to the one book
   already cited, or to a newer published count.
4. **Read every card with Evan before his kids do.** The belief texts were written to be fair and
   plain, in each tradition's own terms; a family will have its own view of what is right for its
   children, and this is exactly the content where that matters. Change whatever he asks.
5. **Sources.** 24 of 27 empires cite something (not yet: the Greek city-states, Srivijaya, the
   Aztecs) and 10 of 17 beliefs (not yet: the gods of Egypt, Greece and Rome, the Maya and Aztecs and
   the Norse; Confucianism, Daoism, Shinto); the stories and "what it left
   us" lines are from general knowledge. Give each the Release 1 treatment (history sources are
   mostly books — the checker accepts books and chapters registered in Crossref).
6. **Spheres of influence beyond borders.** Evan asked for "shifting boundaries of influence". Borders
   are done for seven empires; still to do is influence that was never a border: where each belief
   was the main one at a few dates (sketched and dated like the empires, and handled with the same
   care as the belief cards), the reach of languages and scripts (Greek, Latin, Arabic, Chinese
   characters, Sanskrit), and trading spheres such as the Swahili coast and the Hanseatic towns.
7. **More routes and works.** Routes: the Amber Road, the Tea Horse Road, the Hanseatic League, Roman
   grain ships, Polynesian voyaging (a culture card exists), the Columbian Exchange as an animation of
   crops and animals crossing. Works: Göbekli Tepe (a culture card exists), Mohenjo-daro's drains,
   Angkor's waterworks, Great Zimbabwe, the moai, the printing press, vaccination, the Green
   Revolution, the Human Genome Project. Sea routes are drawn as straight hops between ports and some
   cut corners over land — give them more waypoints.
8. **A history journey** ("Six thousand years in ten stops"), and writing systems and inventions as a layer.
9. **Sources.** 3 of 11 routes and 6 of 26 works cite a paper; the rest are from general knowledge.

## The name

Changed on 16 Nov 2026 to **Before Us — a deep-time atlas of Earth, life and people**, in the page
title and header. Evan liked the deep-time angle and said yes to a distinct name carrying it in the
tagline; if he meant something else it is one line in `body.html` and two in `assemble.mjs`.
Not done: a trademark check on the name, and renaming the repository or `dino-explorer.html` — that
changes the live address, so **ask Evan** first.

## Release 10 — Kin through time, and life at the site (Evan, 19 Nov: “if you pick an elephant we should see a view option for all those types of animals through time … when we zoom you see the creatures there, herds, individuals, environment features … Spinosaurus chilling in the swamps”)

1. ~~Kin through time~~ **Shipped 23 Nov 2026.** Was: (buildable now). On every animal card, a button: “All elephants and their kin
   through time”. It opens the range chart filtered to the card’s family branch (`c.path`), every member
   a bar on one time axis, and puts every member’s fossil sites on the map at once, each pin marked
   with its age. Tapping a bar goes to that animal and its time. Works for any branch with 3+ members.
2. **Life at the site** (needs new data, and rules first). Zoomed in on a fossil site at its own time,
   the map shows the animals found there in their setting. Rules, so it stays a museum and not a game:
   - The setting comes from the rock: each site gets `rock` (river sandstone, lake shale, reef
     limestone, beach sand, volcanic ash) and `setting` (river channel, swamp, lake, coast, dunes, forest),
     each with a source. Plants only where fossil plants or pollen are known there.
   - **A herd is drawn only where the evidence shows one** — a bonebed of one species, parallel
     trackways, a nesting colony (Maiasaura, Centrosaurus, Ashfall’s Teleoceras). Otherwise one animal.
     New field `social: [kind, evidence, ref]`.
   - Who ate whom at the site from direct evidence first (stomach contents, bite marks, coprolites),
     then from size and teeth — the second kind labelled as inferred. This also feeds the food webs.
   - Sizes are drawn to scale against each other; every animal has a label; the scene is captioned
     “a picture built from the finds at this site” and says what is guessed.
   - First sites: the Kem Kem (Spinosaurus in the river channels, with sawfish, coelacanths and
     crocodile relatives — Ibrahim et al. 2014, 2020), Hell Creek, the Morrison, Messel, Ashfall, La Brea.
3. Pictures for the scenes come with Release 6 (custom sprites) — until then, the map’s own icons.

## Release 11 — Back to the birth of the Earth (Evan, 23 Nov: “go back to the proto-Earth, before the Moon collided”; “Earth like a geoid, the real shape, as an option”)

The honest map runs out in steps; each step is said on the page.
1. ~~1000 → 720 Ma~~ **Shipped 23 Nov 2026.** Was: (Rodinia breaking up). Merdith et al. 2021 already covers it — the site stops at 720 Ma
   only because `MAXT = 720` in `tools/build_plates.py`. Model on Zenodo 4485738 (CC BY 4.0). Rebuild the plates,
   seas (PaleoDEMs stop at 540 Ma, so before that land only), labels, timeline (Tonian), and the benchmark.
2. ~~1800 → 1000 Ma~~ **Shipped 23 Nov 2026.** Was: (Nuna/Columbia). Cao et al. 2024, “Earth’s tectonic and plate boundary evolution over
   1.8 billion years”, full-plate model on Zenodo 13628813 (CC BY 4.0). Check it joins Merdith at 1000 Ma;
   say on the page that these maps are far less certain.
3. ~~4567 → 1800 Ma: no map exists of where the land was.~~ **Shipped 23 Nov 2026, except the impact scene (3b).**
   Was: Draw no continents; show what the evidence says
   instead, each with a verified source: the Solar System’s first solids (4.567 Ga), the Moon-forming impact
   (~4.5 Ga, a model — versions argued over), the oldest crystals (Jack Hills zircons, 4.4 Ga), the oldest
   rocks (Acasta, ~4.0 Ga), the oldest stromatolites (~3.5 Ga), the Great Oxidation Event (~2.4 Ga), the
   Huronian ice ages. A scene for the impact, like the extinction scenes, labelled as a model.
3b. ~~The Moon-forming impact as a scene.~~ **Shipped 23 Nov 2026** (“How the Moon was made”, Geology tab). Was: A Geology-tab story (`data_stories.js`, `STORY_SCENES`) from
   4,567 to ~4,400 Ma: dust and rock gathering, a Mars-sized body (Theia) striking, a ring of debris, the Moon
   forming close and drifting outward, the surface cooling to oceans. Every frame captioned, and the card says
   which parts are a model and argued over (giant-impact versions: Canup & Asphaug 2001; ages: Barboni et al.
   2017 and later work). It draws over the map's empty sphere; it must not show anything the card does not say.
4. ~~The real shape (today only).~~ **Shipped 23 Nov 2026** (EGM2008 rather than EGM96: it has a published paper; bumps 10,000× rather than 8,000×). Was: Flattening is 21 km at the poles (0.3%) and the geoid’s bumps are ±100 m —
   invisible unless exaggerated. A globe toggle, “today’s gravity shape, exaggerated about 8,000×”, from EGM96
   or EGM2008 (Zenodo 14537811, CC BY 4.0). Not drawn for the past: no gravity model of ancient Earth exists.

## Release 12 — A visual step forward (planned 23 Nov 2026; Evan: “what else to visually take a step forward”, “set up a plan for when our session resets”)

Research done in the planning session is written into each step, so none of it needs repeating.

### 12.0 — The gravity shape at real size — **shipped 24 Nov 2026** (see Shipped)
- In the Geology card “The real shape of the Earth”, a slider from 1× to 20,000× (default 10,000×), so a reader can
  shrink the bumps to real size and watch the lumpy globe become a perfect ball. `GEO_X` in `engine.js` becomes a
  setting (`WorldMap.setGeoidScale(x)`); `GEO_FIT` follows it; the legend reads “bumps N× taller”.
- Add the comparison Evan liked, to the card’s “Too small to see”. On a 30 cm classroom globe: the equator bulge is
  about 1 mm, Everest about 0.2 mm, the deepest trench about 0.26 mm, the gravity bumps about 0.0025 mm (thinner
  than a hair). These are sums from the card’s own numbers (radius 6,371 km), and the text should say so.
- Checks: at 1× `_limb()` ratio < 1.001; at 20,000× > 1.2; the legend follows the slider; phone screenshot.

### 12.1 — Real animal art instead of emoji — **silhouettes on every card that can have one shipped 25 Nov** (see Shipped)
**What is left:** the human family (check each outline against its card: posture, tools, how upright); the 119 cards
without an outline (mostly microbes, plants and Ediacaran life, which PhyloPic barely covers, and groups whose members
look too different for one shape); and better drawings where the review accepted a weak one (Diplocaulus, Endoceras,
Patagosaurus). Fixing one is: correct `NAMES`/`GROUPS`/`BAD` in `build_silhouettes.py`, delete that card from
`tools/silhouette-picks.json`, `--animals ... --resume` into it, look at the pick, then `--fetch`.
**Where it stands (24 Nov).** `tools/build_silhouettes.py` asks PhyloPic for each animal in its `WANT` list, then for
each broader group in turn, keeps only CC0, public domain and CC BY 3.0/4.0, and writes `tiles/sil/<key>.png` and
`SIL` (`silhouettes-data.js`: file, size, artist, licence, the taxon shown, `level` own | member | relative, image
id). `--only k1,k2` rebuilds just those keys. An `img=<uuid>` entry in `WANT` pins one picture when the first pick
is wrong. The build refuses a cast entry whose silhouette or file is missing. Lessons:
- **Check every pick by eye.** First picks included a skull only (Alanqa), a head-on Dimetrodon, a swimming
  Spinosaurus (the scene shows it at the edge), and a burbot for Tiktaalik (a name match on the wrong genus: the
  genus check now stops that).
- **The view must match the measure.** A pterosaur sized by its wingspan is drawn from below with its wings spread,
  so the drawn width is the wingspan. PhyloPic’s three ornithocheirids are side views, so Siroccopteryx uses
  *Pterodactylus* from below. Pteranodon’s crest would have claimed a head Siroccopteryx did not have.
- **Say whose outline it is.** For a group (“side-necked turtles”, “an abelisaurid”) the outline is one named member,
  and for a missing genus it is a relative. The page names the animal the outline shows.
- PhyloPic’s API answers “no match” with a 404, and lists only the first page of images per group, which was enough so far.

What was found (23 Nov):
- **PixelLab** (`api.pixellab.ai`, reachable; REST v2 with a Bearer token, or its hosted MCP server at
  `/mcp`) makes **pixel art only**, 16–768 px. Its prices are in “generations”: a basic image is about 1
  (roughly $0.008 in credits) and the better models 5–25. A first image for all 769 animals would be roughly
  800–5,000 generations. The token is **still not saved**: `get_environment` lists no network secrets.
  Pixel art suits the planned game (Release 9). On the atlas it would clash with the parchment-and-ink look,
  unless the whole map moved to a pixel style.
- **PhyloPic** silhouettes are ink-black outlines drawn by scientists and artists from specimens, and they fit
  the atlas and field-book backdrops. Licences are mixed: use only CC0 and CC BY, with each artist credited on
  the card, and never BY-SA or NC. **Not reachable**: `api.phylopic.org` and `images.phylopic.org` must be
  approved, and no copy exists on Zenodo or GitHub (searched 23 Nov).

**The recommendation to put to Evan:** silhouettes for the atlas (map pins, cards, site scenes) and pixel art
for the game. The alternatives are pixel art everywhere, or keeping the emoji. **What he must do himself:** for
silhouettes, approve the two PhyloPic hosts in the environment’s network settings; for pixel art, add the
PixelLab API token as a network secret for `api.pixellab.ai` (never pasted in chat).

Then (steps 2 and the scene are done; 1 and 4 are next):
1. **Coverage first (silhouettes).** `python3 -I tools/build_silhouettes.py --coverage names.json` counts it (dump the
   names from the page’s `ALL`). For all 745 animals and 24 humans, find a CC0 or CC BY silhouette at
   species, then genus, then family level. A family-level outline is labelled “a relative’s outline”. Report
   the counts before drawing anything.
2. **Pilot sheet, then stop for Evan.** Use the 12 pilot animals of Release 6, on light and dark backdrops,
   at map-pin and card sizes.
3. **Rules.** A picture is a claim, so it follows the card: feathers, posture, proportions. Where the shape is
   argued over (Spinosaurus), use the cautious version, and the card’s `debate` says why. Keep emoji as the
   fallback. Credit every artist and licence in the card’s sources. Build to a packed sheet in the page, or to
   `tiles/` if it is large, with a check that every picture has a licence on the allowed list.
4. **Cards and map pins.** Show the silhouette on each card (with its credit line under the sources) and as the map
   pin at a size that stays readable at 24 px. Keep the emoji where no silhouette exists, and count those on the page.
   For humans, check each outline against the card (posture, tools); none is drawn yet.

### 12.2 — Life at the site: the Kem Kem first — **the Kem Kem shipped 24 Nov 2026** (see Shipped); next sites below
- **Data.** A new `data_sites.js`, one record per site: `id`, `name`, `at` [lat, lon], `t` (Ma), `rock`,
  `setting`, `plants` (only where fossil plants or pollen are known), and `animals`. Each animal has `name`
  (must match the page’s animal list or the site’s source list), `role` (in the water / at the edge / on the
  bank / in the air), `size_m`, `social` [kind, evidence, ref] (a herd only with a bonebed or trackways), and
  `ate` [what, evidence: direct | inferred, ref]. Sources go under a new target prefix, `z:<site id>`, added
  to `okTarget` in `assemble.mjs` and to the prefix list in `CLAUDE.md`.
- **Sources for the Kem Kem, all checked in Crossref on 23 Nov** (add them to `refs_wanted.txt` and verify):
  - Already verified: `ibrahim2014` (semiaquatic adaptations), `ibrahim2020` (the tail).
  - The fauna list and the setting: Ibrahim et al. 2020, ZooKeys, “Geology and paleontology of the Upper
    Cretaceous Kem Kem Group of eastern Morocco”.
  - The puzzle of too many big predators: Läng et al. 2013, Palaeogeography, Palaeoclimatology,
    Palaeoecology, “Unbalanced food web in a Late Cretaceous dinosaur assemblage”.
  - The debate: Hone & Holtz 2021, Palaeontologia Electronica, “Evaluating the ecology of Spinosaurus:
    shoreline generalist or aquatic pursuit specialist?”; Fabbri et al. 2022, Nature, “Subaqueous foraging
    among carnivorous dinosaurs”; and Sereno et al. 2022, eLife, “Spinosaurus is not an aquatic dinosaur”.
    For Sereno, **pin the DOI in the sixth column**: a title search finds the peer-review notes first. The
    article itself is type journal-article in Crossref (checked).
- **The scene** is a window over the map, like the Moon story. It opens from “See life here” on the site’s
  card, or from the site’s pin when zoomed in, and the clock goes to the site’s time.
  - The picture is a river channel: water, sandbanks, the bank. Every animal sits in its `role`, drawn to
    scale against the others, and has a label. Take every name from the ZooKeys list.
  - Spinosaurus is shown wading at the water’s edge. All four papers allow that much; how much it swam is
    the debate, and the card says so.
  - Caption: “a picture built from the finds at this site · poses and plants are guesses where not stated”.
  - “Still debated” covers how aquatic Spinosaurus was, and why there are so many big predators (one idea is
    bones from different times and places mixed together; Läng et al.).
  - ~~Until 12.1 lands it uses the map’s own icons~~ It draws PhyloPic silhouettes since 24 Nov: lengths to scale, the
    unknown ones paler.
- **The benchmark.** `kem-kem-land` is one of the three facts still missing. While building the scene, look at
  the coast there and see whether the river can be placed on land honestly.
- **Checks.** The scene opens at the site’s time. Every animal drawn is in the site’s sourced list. Sizes keep
  the cards’ ratios (within 10%). Every label and the caption are present. It runs on a phone.
- **Next sites, in order:** Hell Creek, Messel, La Brea, Ashfall (a herd is allowed: a bonebed of one
  species), the Morrison.

### 12.3 — Ancient landscapes: climate zones on the land (data found; test it before drawing it)
- **The candidate.** Pohl, Wong Hearing, Franc, Sepulchre & Scotese 2022, Data in Brief, “Dataset of
  Phanerozoic continental climate and Köppen–Geiger climate classes” (in Crossref). The data are Zenodo
  record 6620748, CC BY 4.0: one NetCDF or CSV per 20 Myr from 540 to 0 Ma, about 8 MB each.
  - It is a climate model (FOAM) run on the Scotese & Wright 2018 maps, the same maps the seas and terrain
    layers use.
  - The grid is 128 × 128 (2.8° of longitude by 1.4° of latitude). Arrays are stored **[lon, lat]**, and
    longitude runs 0–360.
  - Variables: `koppen`, plus monthly precipitation, soil temperature, evaporation and runoff.
  - **Class codes**, decoded from the figures PDF legend and checked against today’s slice (Sahara = BW,
    Amazon and Congo = Af, Greenland = EF): 1 ET, 2 EF, 3 Dw, 4 Ds, 5 Df, 6 Cw, 7 Cs, 8 Cf, 9 BW, 10 BS,
    11 Aw, 12 Am, 13 Af.
- **The caution found.** Today’s slice puts Paris and Siberia in tundra (ET) and central Australia in Cf.
  The model’s simple ocean carries no heat (so no Gulf Stream) and its orbit is simplified, so its
  high-latitude land is too cold. So:
  1. **Score it before drawing it.** Carry the model’s cells and the dated climate rocks (Boucot et al., already
     in the map) onto the same plates. Then score agreement slice by slice: salt and gypsum in dry (B), coal
     in humid (A, C, Df), bauxite and laterite in A or C, glacial deposits in E or D. Report the per-slice
     scores to Evan. If agreement is poor, stop there and say so.
  2. **If it passes, draw it.** Show only the five main groups (tropical wet, dry, temperate, cold, polar) as
     soft washes on the land, carried on our plates the way `build_seas.py` carries the seas, and blended
     between slices.
     - In “How this map is made” it is called a climate model’s sketch, with its score.
     - The rocks stay on top, as the evidence.
     - Record the score in the benchmark as a tracked number, not a ratchet: it measures the model, not us.
- **Rejected for now.** The PANALESIS atlas (Zenodo 19134591) is under review and is built on a different
  plate model. Guo 2026 (vegetation since plants reached land) does not include its model output.

## Release 14 — The atlas as a book: the plate, the entry, the binding (proposed 2 Dec 2026; not started)

Evan, 2 Dec: “What about famous atlas prints, famous dinosaur encyclopedias, famous book bindings, presentation styles, but also infused
with our current capabilities and ability to kind of like change the way that we look at things with our technology?” The atlas already
borrows its painting (Knight, Zallinger, Burian, De la Beche) and its map conventions (waterlines, atlas lettering, town marks). What it
has not borrowed is **the book**: the way a great atlas or encyclopedia hands a reader the world, one plate at a time. Recommended, in
this order (each is original design after a tradition, never a copy of one book):
1. **The plate** (after the great physical atlases: Berghaus's *Physikalischer Atlas*, 1838–48; Keith Johnston's *Physical Atlas*,
   1848; Stieler's *Hand-Atlas*; Bartholomew's layer colouring): each moment is a numbered plate — the 109 seas maps are 109 plates —
   with an engraved double rule, the title cartouche the map already has, a scale bar, the key in the margin, and an engraver's line
   naming whose data drew it (“Coasts after Scotese & Wright 2018 · plates after Merdith et al. 2021”). What print could not do: the
   plate re-engraves itself as time moves, and every line on it opens its evidence.
2. **The entry** (after the illustrated encyclopedias and museum guides: Augusta & Burian's plates, the cut-away and labelled spreads
   of the 1980s–90s): each animal card as a spread — the animal to scale beside a child of the reader's own height (entered once, kept
   on the device), vital numbers, “How do we know?” as a margin note, “Found by” with the people's names, and the bones actually found
   shown as a tissue overlay (documented / inferred / imagined, as the paintings already do).
3. **The binding** (after publishers' cloth bindings stamped in gilt, marbled endpapers, the ribbon marker, tissue guards over plates,
   and the volvelle — the turning paper disc that was a book's computer, as in Apian's *Astronomicum Caesareum*, 1540): the new app
   opens like a book — a gilt-stamped cover of our own design; endpapers that are the world on the day it is opened, the reader's town
   marked; a bookplate with the reader's name (kept on the device only); the ribbon keeps their place in time; the tissue guard is the
   “How sure are we?” layer lifted off a painting; the timeline as a volvelle-like dial on phones.
Ship the plate first: it changes every screen, reuses what exists, and is mostly framing and type.
**Done 2 Dec — 1, the plate** (Evan: “Proceed with both”): a double rule with a graduated neat line round the map (`#plateFrame`);
“PLATE XXIII OF XXXI” over the cartouche's title (`PLATES` in `app.js`: one plate a period, the Age of Mammals one an epoch); a scale
bar in round kilometres and miles, “at the centre” on the globe (`plateScale`, `WorldMap.kmPerPx()`); the engraver's line naming whose
evidence drew the moment (`plateCredit(t)`: Cao 2024, Merdith 2021, Scotese & Wright 2018, then the sea-level and ice records), a tap
opening how the map is made. On phones the plate number, scale and credit are in the cartouche, opened with a tap. Next: the entry.
**Done 2 Dec — 2, the entry** (Evan: “Yes and the art work inspirations too”): every animal card opens its page in the atlas
(`openEntry`, `#entry`): a parchment spread — the animal to scale on a metre rule beside a child of the reader's own height (kept on
the device, `beforeus.height`; tiny animals drawn enlarged and saying so; a wingspan drawn as a measured line, because no free outline
shows wings spread), and the account with “How do we know?”, “Found by” and “Still debated” as margin notes and the papers at the
foot; one scrolling page on phones. Finds › “What this atlas borrows” gains Berghaus, Keith Johnston, James Perry Wilson and Zallinger,
each with a verified paper (Burian is left out until a published paper about his work can be cited). Still to do from the entry: the
bones actually found as a tissue overlay (needs per-animal data on which bones are known). Next: the binding, in the new app. The binding belongs to the new app's
home (`docs/REBUILD.md`).
**Done 2 Dec — the making of this atlas** (Evan: “a consolidated area of how we build our art how we construct the data”, and “What
we care about what we value what we appreciate. It's about enabling us to connect to the past”): a colophon (`makingHTML()`,
`openMaking()`, the header's “How it’s made” and a link in “How this map is made”), in the entry's spread, in eight chapters — what we
care about, the land, the life, the sources, the pictures, the checks, whom we learn from, what we do not know. Every count in it
(cards, papers, outlines, artists, benchmark scores) is read from the page's own data when it opens, so it cannot fall out of date.
**Done 2 Dec — wonders of the land** (Evan, on the Richat Structure: “Or is it the flood plains in west Africa coast with the circular
ruins”, then “Yeah interesting structures today etc”): a new Finds lane, ⛰️ Wonders of the land (`theme:'land'`; the card says
“Formed”, and its pin is carried back to where the rock lay then): the Eye of Africa (a dome worn into rings, not ruins or a crater,
and why it is not Atlantis), Meteor Crater (coesite, 1960), the Grand Canyon (70 vs 5–6 million years, still argued), the Giant’s
Causeway (cooling cracks, cornflour) and Devils Tower, Bear Lodge (its nations’ names; how it formed still open). 13 verified papers.
Next candidates once papers are found: Uluru and Kata Tjuta, the Yonaguni “monument”, the hand axes of the Richat.
**Done 2 Dec — paintings that tell a story, opened as plates** (Evan, with $30 of painting credit: “an evocative, principled approach …
rooted in actual painting and techniques that are renowned for evoking feeling … the paintings have to tell a story … a beautiful
pop-up scene”): `docs/ART.md` › How a painting tells a story — eight questions every painting answers before it is painted (one
sentence; the pregnant moment, Lessing; one focal contrast, Caravaggio and Rembrandt; the eye's path, Claude; repoussoir and aerial
perspective; a figure seen from behind, Friedrich, inside Bruegel's world landscape; one light; the tie to us), set down per painting
in `content/compositions/<id>.json` and turned into the prompt by `paint.py event-story`; the reviewer checks the figure and focal
point too. Pilot: the asteroid, repainted at dusk in the seconds before impact, with birds — the dinosaurs that came through —
watching from a branch (2 candidates, ~$0.27; passed review). In the app a painting now rises over the globe as a framed plate
(`app/src/Plate.tsx`), its light comes up, the view travels to each of its three beats with a caption, then it rests beside a museum
label; still for readers who ask for less motion. **Next:** with Evan's look at the pilot, compose and repaint the 26 event paintings
the review keeps out (~$0.30 each with review), then the site paintings.

**3 Dec — the periods as panoramas** (Evan: “we need equal paintings for each major period from Cambrian onward … equal rigor … the
spirit and essence of the period … panoramic ultra wide where you can expand and explore”): `docs/ART.md` › The periods, as panoramas.
Twelve briefs, one real place each, 3–6 verified papers each (14 new ones, all through Crossref); `paint.py event-story` (21:9 for a
period), `event-fix` (keeps the shape), `event-pano` (wings with a measured join), `beats` (where each beat landed); the plate became a
window onto the panorama with drag, zoom, widen and a strip of the whole. Lessons, so nobody pays twice: a correction must ask for the
source's shape (two 16:9 crops of 21:9 cores, $0.27); the Friedrich figure must be a person and only when people existed; the
reviewer holds the brief to the letter, so a brief says only what matters (“walking away from us” failed a side view); a deep join
inside the core erased the Triassic’s logs, so joins are at the edge only, with a hard-edge test and a check that the core came
through unchanged; `event-patch` corrects one window of a finished panorama and keeps the model’s raw answers so a refused
try is not paid twice; the reviewer was being told the brief’s *feeling* was “ruled out” (it failed the Laetoli family’s
tenderness) — now it is the aim.
**Still to do on the periods** (Evan, 3 Dec: “weird ai repeating is not good … feet look like human heels … is the scale right?”; the Gemini credit ran out): correct the copies (Silurian sea scorpions, Ordovician nautiloids, Jurassic Diplodocus, Stegosaurus pair and tree ferns, White Sands mammoth herds), Tiktaalik’s foot-like back fin and the Laetoli bodies (shorter legs, longer arms) with `paint.py event-patch`; then re-review all twelve against the stricter checklist (copies, feet, sizes). Each fault is said on its plate until then. Then the 26 hidden events, the same way. The briefs are ready for it (6 Dec): every period brief, and the asteroid’s, has its `anatomy` line (bodies, limbs and feet of each animal shown) and sizes from the atlas’s own cards, so all thirteen clear the preflight; waiting only on the Gemini credit.

## Release 13 — More events, period by period (backlog in `docs/EVENTS.md`; Evan, 23 Nov: “identify more event areas that we could expand upon for each period possible”)

`docs/EVENTS.md` counts what each period has, and lists candidates by period. Each candidate has a kind (a
timeline pin, a spark on the map, a smaller crisis, a story, a fossil site, or an ambient picture), and a source
status: 29 papers were found in Crossref on 23 Nov; the rest are marked “?”. Suggested batches, one release each:
1. ~~Empty and thin periods.~~ **Shipped 23 Nov 2026** (24 sourced events; see Shipped). Was: Pins for the
   Permian (none yet; its two sparks have no events) and the Neoarchean (none), then the Silurian,
   Mesoarchean, Ectasian and Stenian, with a check on the minimum per period.
2. ~~Sparks.~~ **Shipped 23 Nov 2026** (13 new; see Shipped). Was: About ten, Paleozoic to Holocene, every one
   named on the map, with a check that every spark has a timeline event and a source.
3. ~~The Cretaceous~~ **Shipped 23 Nov 2026** (eight new events; see Shipped). Was: seven or more pins for its 77 Myr.
4. ~~“Smaller crises” in the Extinctions tab.~~ **Shipped 23 Nov 2026** (13; see Shipped).
5. ~~Snowball Earth as a story~~ **Shipped 23 Nov 2026**, and ~~the Missoula floods~~ **shipped the same day** (see Shipped).
6. **What is left** is the lines in `docs/EVENTS.md` still marked “?” (no paper found yet), plus the fossil sites,
   which belong to Release 12.2.

## Data hosts worth approving
`api.phylopic.org` and `images.phylopic.org` were approved on 24 Nov. Still closed: `paleobiodb.org` and `macrostrat.org` (fossil collections with their environments and rocks — the basis for
Release 10’s site scenes and Release 8), `nowdatabase.org` (Cenozoic mammal localities with tooth crown
height: an independent test of where grassland was, for the benchmark). Evan approves hosts in the
environment’s network settings.

## Release 8 — Real fossil occurrences (needs one host approved)

Show every recorded fossil of a selected animal or group as dots, from the Paleobiology Database
(`paleobiodb.org`, CC BY 4.0; reachable from Evan’s Mac since 25 Nov, not from cloud sessions — see `docs/REBUILD.md` › Sources). Fetch at build time, thin, pack, and
cite PBDB plus the date of download. Use it also to audit our hand-entered fossil sites.

## Release 9 — The game (not started; needs Evan's go-ahead)

An original side-scrolling evolution game in five acts, each ending in a mass extinction, where the
survivors are not the strongest but the best fitted to what comes next. First a one-page design
document (`docs/GAME.md`), then a Devonian demo: one level, one playable fish, three body upgrades,
the Late Devonian extinction as the ending. It reuses the page's animal data and, once Release 6
exists, its sprites. It must not copy any existing game's name, characters, levels or art.

## Later, unordered

- Kid mode: larger type, shorter cards, read-aloud with the browser's speech synthesis.
- Split the page when it passes about 2 MB: load plate, shelf and palaeogeography data as separate
  files. Until then one file is a feature (it works offline and from a download).
- A printable "passport" of animals met and periods visited — only if it stays free of streaks and
  rewards.
- Translations.

## Climbing the benchmark (`tools/bench`) — the standing to-do list

The baseline (18 Nov 2026): poles 88.3% · ice 90.0% · salt 93.3% · tropics 70.5% · seaLife 84.6% ·
landLife 93.6% · facts 23/26. Next moves, best first:
1. **tropics (70%)** — which bauxites, laterites and kaolins land above 40°? Separate real greenhouse
   cases (Paleocene–Eocene high-latitude laterites are known) from plate or dating errors; add a fact
   for each understood case.
2. **The three missing facts** — Gogo reef, Isotelus at Churchill, the Kem Kem rivers: all lost to the
   1° coast. Try the 0.1° PaleoDEMs near fossil sites before anything else.
3. **poles (88%)** — list the worst-fitting poles by plate and age; the Merdith model's reference frame
   changes near 250 and 410 Ma (see the jumps in the geometry review).
4. **More facts.** Every story, extinction scene and journey stop makes claims about where things were:
   turn each into a fact with its sources. Aim for 60+.

## Shipped

- **25 Nov 2026 — Icons instead of emoji, pass 1.** Evan: “move away from the generic emoticons.” The header, the tabs, the
  timeline’s event marks, every button, the map’s controls, the front door, the chips and the card headings now use line
  icons (Lucide 1.70.0, ISC licence, a release more than two weeks old; four drawn for this atlas in the same style:
  volcano, meteor, mushroom, rock). One table (`icon_map.js`) maps each emoji to an icon, or, for an animal, to the
  silhouette of a real animal from the cards (a fish chip shows a coelacanth); the page swaps them into everything it
  draws, and the map paints the same icons on its canvas for places, eruptions and impacts. An emoji not in the table
  stays as it is: beliefs and peoples are left alone on purpose until each symbol is chosen with care. Animals with no
  silhouette, and the human family, get a **lettered roundel** in the atlas’s ink, as on a printed map (Au for
  *Australopithecus*): no invented shape. The build refuses an icon that does not exist or a stand-in animal without
  its own outline. Also in this commit, not yet used by the page: `tools/paint.py` (see Next up).

- **25 Nov 2026 — The phone layout: the map has the screen, the panel is a sheet (the audit’s item 1).** On a phone the
  tab content used to sit about 7,900 px down a scrolling box under the map, so tapping a tab changed nothing you could
  see. Now the map fills the space between the timeline and the bottom (310 px tall on an iPhone 13, from 242), the
  period line is one line until tapped, and the tabs sit in a sheet at the bottom: a tab tap raises it to half the
  screen with that tab’s content; the open tab again, or the grip, lowers it; dragging the grip sets the height and
  lets go at peek, half or full. Stories, scenes, journeys and fossil sites lower it so the map can be seen. The grip is
  a button (Enter works, `aria-expanded` follows). Desktop and tablets (768 px and wider) are unchanged. Eight new checks.

- **25 Nov 2026 — Silhouettes on the map pins, the cards and the lists (Release 12.1).** The audit’s second item: the map
  was thirty identical green cartoon dinosaurs. Now 601 of the 720 animal cards have a PhyloPic silhouette: 380 of the
  animal itself (or its genus), 16 of one member of the group the card is about, 205 of a relative by the card’s group.
  The map pins draw them in ink inside the parchment disc. The cards show them in parchment colour, with “a relative”
  under the picture where that is so, and a credit line naming the artist, the licence and the PhyloPic page. The lists
  use them too, and Finds › “What this atlas borrows” credits all of them. Every one of the 720 picks was checked by eye
  on contact sheets, and about 60 were corrected: skulls and skeleton diagrams excluded; a legless Ophiderpeton given
  no relative with legs; four-legged animals removed from lobe-finned fishes; a burbot, a modern fern, a spider for a
  snail, a moa for a thunder bird; leatherback flippers on land turtles; humps on a camel nobody knows had them. Where a
  group looks too varied for one shape (Ediacaran life, early whales, sloths with armadillos, insects) there is no
  relative’s outline, on purpose: the emoji is better than a wrong shape. The picks are kept in
  `tools/silhouette-picks.json`, because PhyloPic does not always list drawings in the same order. Only over http(s), as
  on the live site: from a file the map could not read its own pixels, so the emoji stay. Also fixed: the card
  “Marella” is **Marrella** (Walcott 1912), in the card, its group and the Cambrian food web. 427 drawings, 3.7 MB, each
  loaded only when shown. Six new checks.

- **24 Nov 2026 — Silhouettes from PhyloPic: the Kem Kem scene and the pilot (Release 12.1, first part).** Evan chose
  silhouettes. `tools/build_silhouettes.py` fetches them with their credits (CC0, public domain or CC BY only) into
  `tiles/sil` (24 pictures, 272 KB) and `SIL`. The Kem Kem scene now draws every animal as a silhouette in the
  atlas’s ink, with the swimmers under the water. The four with a known length are drawn to scale (Spinosaurus to
  Carcharodontosaurus is 17 : 12.5, and a pterosaur’s width is its wingspan). The rest are paler and marked “size
  not known”. A “Silhouettes” credit line names every artist and licence, with links. Where the outline is a
  relative’s (5) or one member of a group (2), the cast list names it. The pilot covers 11 more animals (T. rex to
  Tiktaalik), ready for the cards. One new check (289).

- **24 Nov 2026 — Life at the Kem Kem rivers (Release 12.2, the first site).** The Spinosaurus and Carcharodontosaurus
  cards open a scene over the map: the rivers of south-east Morocco about 100–95 million years ago.
  - **Who is in it:** 13 animals, every one from Ibrahim et al. 2020. Four big meat-eating dinosaurs and
    Rebbachisaurus are on the bank; Spinosaurus stands at the water’s edge; turtles sit on a sandbank. In the
    water are Elosuchus, the sawfish-like Onchopristis, the giant coelacanth Axelrodichthys, a lungfish and a
    gar; two pterosaurs fly overhead. The conifers come from the petrified wood.
  - **Sizes:** a strip of bars shows the known lengths to scale beside a grown-up person. Animals with no known
    length get no bar and say “size not known”; the pictures themselves are not to scale, and the caption says so.
  - **Phones:** numbers stand in for the names, matching the numbered list below the picture.
  - **Below the picture:** the place, the rock, the plants, who was found, how we know, and what is argued over
    (“Stromer’s riddle”, and how much Spinosaurus swam, with both sides cited).
  - **The source:** the paper’s full text came from its Zenodo copy (record 19068755, CC BY 4.0). PubMed
    Central blocked automated reading with a CAPTCHA, which was not worked around.
  5 new references (594). 288 checks.

- **24 Nov 2026 — The gravity shape at real size (Release 12.0).** The “real shape” card has a slider from real size to
  20,000×, on a log scale so that 1×, 10×, 100× and so on each get room.
  - At 1× the globe is a round ball; the legend and the card say how much taller the bumps are drawn.
  - “Too small to see” now measures on a 30 cm classroom globe: the bulge at the equator about 1 mm, the biggest
    gravity bumps about 0.0025 mm. Both are sums from the card’s own numbers.
  - Fixed on the way: the globe’s colours dropped out near the edge at large stretches (the inverse projection
    is now kept on the disc), and the paper behind the globe kept an old outline when only the stretch changed.
  283 checks.

- **23 Nov 2026 — No ice-age water on Nuna and Rodinia.** Evan saw Hudson Bay and the Great Lakes on the 1.7-billion-year-old
  continent. Before 540 Ma the land is today’s outline on its plates, so it carried today’s lakes and bays with it.
  - Where no seas map is in charge (before 540 Ma, and 3–2.6 Ma), today’s lakes are no longer cut out of the land:
    nearly all were made by the ice ages of the last 2.6 Myr.
  - Hudson Bay and the Baltic, basins the ice sheets pressed down and the sea then flooded, are filled in, each
    riding the plate under its shore.
  - The Black Sea and the Caspian stay until 540 Ma, where the seas maps take over.
  - The dotted “today’s coast” line and the seas maps (540–3 Ma) are untouched. “How this map is made” says so,
    and a check pins it. 282 checks.

- **23 Nov 2026 — The Missoula floods (Release 13, batch 6).** A seventh story: “The floods that carved the Scablands”,
  20,000 → 14,000 years ago.
  - The ice dam in Idaho holds back Glacial Lake Missoula, which fills, lifts the dam and breaks it.
  - The water crosses eastern Washington and runs down the Columbia gorge to the Pacific; it happens dozens
    of times, until the ice melts back about 15,000 years ago.
  - J Harlen Bretz, who said so in 1923 and was scoffed at, is proved right.
  - The lake, the dam and the routes are labelled sketches; the ice sheet is the map’s own reconstruction.
    The timeline has a sourced event for it.
  5 new references (589). 281 checks.

- **23 Nov 2026 — Snowball Earth (Release 13, batch 5).** A sixth story in “Watch the Earth being made”: “When the Earth
  froze over”, 722 → 632 Ma.
  - It follows the Franklin eruptions in Arctic Canada, then ice spreading from the poles, nearly 60 million
    years frozen, the carbon dioxide build-up, the second freeze, the great thaw with its cap carbonates, and
    life coming through.
  - The ice is drawn on the map whenever the clock is inside a freeze, whether or not the story plays
    (`AMBIENT`, `snowIce()`). It is labelled a sketch, with a strip near the equator marked “open water here?
    (argued over)”.
  - The Franklin eruptions are a new event and spark. “How this map is made” explains the ice.
  5 new references (584). 280 checks.

- **23 Nov 2026 — Smaller crises (Release 13, batch 4).** Under the great dyings, the Extinctions tab now lists 13 smaller
  crises, oldest first: the end of the Ediacaran creatures, Kalkarindji, SPICE, Ireviken, Lau, Hangenberg, the
  coal-forest collapse, the Capitanian, the Carnian rains, the Toarcian, the seas running short of oxygen 94 Ma,
  the 56-million-year warming and the Great Break.
  - Each is a timeline event with its papers; a tap goes to its time and shows them.
  - The Carnian and 56-Ma events now say what was lost, as their papers do.
  - The build refuses a crisis that is not a timeline event.
  8 new references (579). 277 checks.

- **23 Nov 2026 — The Cretaceous gets its events (Release 13, batch 3).** The Cretaceous had four timeline events for
  77 million years; with the eruptions of batch 2 and these eight it has 15. Each cites its papers:
  - the South Atlantic opening;
  - dinosaurs inside the Antarctic Circle at Dinosaur Cove;
  - Patagotitan, about 70 tonnes;
  - Spinosaurus’s rivers in the Kem Kem, and the puzzle of their many big predators;
  - mosasaurs ruling the seas;
  - Dinosaur Provincial Park;
  - baby dinosaurs nesting in the Arctic;
  - grass in dinosaur dung.
  A check keeps the Cretaceous at a dozen events or more. 8 new references (571). 275 checks.

- **23 Nov 2026 — More eruptions and impacts on the map (Release 13, batch 2).** The map’s sparks go from nine to 22.
  - New: Kalkarindji (511 Ma, the first big animal extinction), Viluy (the Late Devonian), Karoo–Ferrar (the
    Toarcian, in Africa and Antarctica), Paraná–Etendeka (before the South Atlantic opened), Popigai, the
    Columbia River, Ries, Yellowstone’s Huckleberry Ridge, Mount Mazama, Thera, Vesuvius and Tambora.
  - Every spark, old and new, now belongs to a timeline event with its papers, and tapping a spark shows
    them; the build refuses a spark without one.
  - Ontong Java is a timeline event only: the plates carry continents, not the Pacific floor, so its glow
    would have landed south of India. It was taken off the map and a check keeps it off.
  - Toba’s event no longer calls it “the largest” eruption of the last two million years; it is “one of
    the largest”, as its map label already said.
  16 new references (563). 274 checks.

- **23 Nov 2026 — More events: the empty and thin periods (Release 13, batch 1).** 24 new timeline events,
  each citing its papers. Timeline events can now carry sources (`n:<id>`), shown as links in the event’s popup,
  and the build refuses an event id with no verified source.
  - The Permian goes from none to six: the southern ice melting back, Mesosaurus (the drift clue),
    the dinocephalians, the Capitanian crisis with the Emeishan eruptions, the first gliding reptiles, and the
    start of the Siberian Traps.
  - The Neoarchean goes from none to three: fossil raindrops, a burst of continent-making, banded iron.
  - The Mesoarchean gains the oldest ice age and the Witwatersrand gold.
  - The Ectasian gains the Mackenzie dykes; the Stenian, the Lake Superior rift and the Grenville mountains.
  - The Ediacaran gains the Gaskiers ice age and Mistaken Point; the Cambrian, the first steps on land
    (Ontario).
  - The Ordovician gains Fezouata, the great burst of new species and the asteroid break-up.
  - The Silurian gains the Herefordshire fossils, the first land animals (Kerrera), Scotland meeting England
    and the Lau crisis.
  - A check keeps every period from the Ediacaran on at three events or more, and every older one at one or
    more.
  24 new references (547). 270 checks.

- **23 Nov 2026 — The real shape of the Earth.** On the globe, for today, the Geology tab’s new card turns on the Earth’s
  gravity shape (the geoid): the level the sea would settle at if it could flow under the land, 107 m below the smooth
  shape south of Sri Lanka and 86 m above it over New Guinea, with every bump drawn 10,000 times taller. From EGM2008
  (Pavlis et al. 2012; Zenodo copy, CC BY 4.0), averaged to 2° and smoothed. The globe itself takes the shape — land,
  labels and taps follow it — coloured blue for lower and orange for higher, with light and shadow on the bumps, a
  legend, and the deepest low and highest high named. The bulge at the equator is left out and the card says why; in
  the past the globe is round again and says the shape is for today only. 4 new references (523). 267 checks.

- **23 Nov 2026 — How the Moon was made.** A fifth story in “Watch the Earth being made” (Geology tab), played
  from 4,567 to 4,390 million years ago with the timeline zoomed to the Hadean: rocks and small planets falling
  into the molten young Earth, Theia striking a glancing blow, a glowing ring of rock and vapour, the Moon
  clumping from it and drifting outward, and the Earth cooling to oceans. It is drawn as a window into space
  inside the map’s frame, captioned “a picture of the computer models · not to scale”, and every glow is named.
  The card says how we know (Apollo rocks’ oxygen and zinc, the small iron core, lunar laser ranging) and what
  is argued over (four versions of the impact; an age from 4.51 to 4.35 billion years). 11 new references (519).
  258 checks.

- **23 Nov 2026 — Back to the birth of the Earth.** The timeline now starts 4,567 million years ago, when the
  first solids formed around the young Sun. Eight new spans — the Hadean, the Eoarchean, Paleoarchean,
  Mesoarchean and Neoarchean eras, and the Siderian, Rhyacian and Orosirian periods — each with insights and
  sources (the Moon-forming impact, the Jack Hills crystals and early water, the oldest rocks, the Great
  Oxidation Event and the Huronian ice). Before 1,800 Ma no map of the land is drawn: the map says “Nobody
  knows where the land was” (or, before 4.43 Ga, “No map exists this far back”, on a glowing sea), wrapped to
  fit on a phone. Life with no plate to ride is listed without pins: Isua (argued over), Dresser, Strelley
  Pool, Moodies, the Francevillian fossils (argued over) and Gunflint. A span with no named fossil says why
  (`lifeNote`). The reader’s own line starts at the birth of the Earth. 19 new references (508). Benchmark
  unchanged. 256 checks.

- **23 Nov 2026 — Back to 1.8 billion years: Nuna and the boring billion.** The map now starts 1,800 million
  years ago. Before 1,000 Ma the plates follow Cao et al. (2024), who carried Merdith et al. (2021) back to
  1.8 Ga; the last billion years stay exactly Merdith (the benchmark caught Cao’s small changes there, so
  they were not taken), and over 1,050–1,000 Ma the map eases from one to the other without a jump. The
  benchmark also caught a builder bug that would have drawn the older model’s blocks frozen in place for
  600 million years; fixed (a block counts only while it exists) and pinned by a check. Four new periods —
  Statherian (“The World of Nuna”), Calymmian, Ectasian, Stenian — each with insights, a food web and sources;
  life: Qingshania (1.63 Ga), the Gaoyuzhuang seaweeds (1.56 Ga, the oldest life big enough to see),
  Rafatazmia (marked as argued over), Tappania, Bangiomorpha (the oldest known sex, perhaps) and the
  Torridon lake microbes (the first known life away from the sea). The Ectasian has no named fossil and its
  card says why. 11 new references (489). Benchmark unchanged. 250 checks.

- **23 Nov 2026 — Back to a billion years: the Tonian and Rodinia.** The map and timeline now start at
  1,000 million years ago instead of 720: the plate model (Merdith et al. 2021) always reached that far,
  the site had stopped at the Cryogenian by choice. Plates rebuilt (220 families), and the seas and terrain
  layers rebuilt on them. A Tonian period card (“The World of Rodinia”) with sourced insights — Rodinia
  gathering around North America and breaking up, bare land, 19-hour days — and its life: the oldest
  fungus (Ourasphaira), the oldest green seaweed (Proterocladus), a possible 890-million-year-old sponge
  (marked as argued over), and amoebae in vase-shaped shells; a food web; six timeline events; a first
  stop for the reader’s own line and the drift journey; a Rodinia label. The map follows the model, where
  many blocks are still apart a billion years ago, and the card says which pieces belonged is argued over.
  Plants and seaweeds no longer say “Plant-eater”: they make their own food from sunlight. 6 new
  references (478). Benchmark unchanged. 245 checks.

- **23 Nov 2026 — Dragging the map, fixed.** Evan: “when I try to drag the map it’s super glitchy.” Measured:
  a full deep-time frame took 250–300 ms (most of it copying the WebGL terrain and a soft coastal glow), the
  globe redrew in full on every movement (about 4 frames a second), the flat map at full size froze while
  spun and then jumped, and the fading wakes forced full redraws even mid-drag. Now: while a hand is on the
  map the frames are light (about 4× quicker), decorations wait, and a spin of the flat map slides each row
  of latitude by exactly its own amount so the picture follows the hand; full quality returns 160 ms after
  it lets go. 241 checks.

- **23 Nov 2026 — Kin through time.** Evan: “if you pick an elephant we should see a view option for all
  those types of animals through time.” Every card now has “All 15 elephants & kin through time →” (or
  its own family: the deepest branch of its lineage with three or more animals). It opens the family on one
  time axis, oldest first, with the ones alive at this moment lit; on the map every relative’s fossil site
  appears at once, each with its age, faded when not alive now. Tapping one takes the map to its time and
  the view stays. 109 families qualify. 239 checks.

- **23 Nov 2026 — The Age of Mammals, chapter by chapter.** Evan: “the age of mammals, 65 million years
  to now, needs way more detail.” Two period cards covered 64 million years. Now the Paleocene (“The
  World Starts Over”), Eocene (“The Hothouse”), Oligocene (“The Big Chill”), Miocene (“Grasslands and
  Apes”) and Pliocene (“The Ape That Stood Up”) each have a chapter: the header, the map’s title and
  the Insights tab change at each epoch, every chapter with its own signs, how we know, why it matters,
  and sources (`data_mammals.js`). 16 new animals, each placed and sourced — the oldest primate-relative
  skeleton, the first penguins, a Balrog-named crocodile relative, Messel’s coloured moths, an 8 m
  toothed whale from Antarctica, the monkeys that rafted across the Atlantic, the oldest ape, Alesi,
  a buffalo-sized rodent, camels and a sweet-toothed bear in the Pliocene Arctic, the only hyena that
  reached the Americas (Paleocene 16 → 20, Oligocene 24 → 30). 9 more timeline events. The map now shows
  the Mediterranean dried to salt whenever the clock is inside the salinity crisis, not only while its
  story plays. 34 new references (472). 235 checks.

- **18 Nov 2026 — The last 3 million years, from the evidence.** Evan: “the rivers shouldn’t just
  disappear — we need more fact-based detail from 3 million years to now.” Three things were sketches
  and are now published data. **Sea level**: the dated shorelines for the last 30,000 years (Lambeck
  2014), the Spratt & Lisiecki (2016) stack of seven deep-sea records to 800,000 years (it replaced a
  hand-simplified curve), and Berends et al. (2021) to 3.6 Ma (it replaced a made-up 41,000-year wave).
  **Ice sheets**: the old map drew the full last-glacial ice for 2.6 million years without a break and
  removed it at 12,500 years ago; now PaleoMIST 1.0 (Gowan et al. 2021) every 2,500 years to 80 ka and
  Batchelor et al. (2019) for 12 moments to 3.6 Ma, each shown only while the sea level says the ice was
  that big — so the warm spells (the Eemian, MIS 11) have only Greenland’s ice. **Rivers**: today’s rivers
  are drawn back to 3 Ma, hidden under the ice; and when the sea was low they run on across the dry sea
  floor, traced downhill over today’s sea floor with the ice as a wall (`tools/build_shelf_rivers.py`):
  the Channel River (the Rhine joins it only when ice fills the northern North Sea, and only after the
  Strait of Dover was cut, ~450 ka), the Ur-Schatt down the Gulf, the rivers of Sundaland. The page says
  they are traced routes, not mapped channels. Nine new references (438). 229 checks.
  Next: Ice Age lakes (Release 4, item 3); Dalton et al. 2020 for the deglaciation of North America.

- **18 Nov 2026 — What helped people, and what threatened them.** Evan: “what would be a resource for
  humans at any given time and what would be a threat”. The Humans tab has a new panel, “At this time”,
  that follows the clock: two columns, what helped (a sharp edge from 3.3 Ma, fire, spears, a clean bed,
  clothes, food from the shore, boats and hooks, land bridges, tending wild grain, dogs, farming) and what
  threatened (being hunted, weather that would not settle, Toba, losing the big game, the coldest part of
  the Ice Age, the rising sea, living close together, salty fields, the 4.2 ka drought, the Black Death).
  Each opens to say how we know, where the evidence is, what is argued over (Toba cites both the
  volcanic-winter idea and the Lake Malawi core that found no winter), and its papers. Each starts at
  its oldest evidence, and the page says most began earlier. Data in `data_survival.js`, source target
  `v:`; nine new references (430). Next: pins on the map for where each one's evidence was found;
  helps and threats for the recorded-history era beyond Mesopotamia (the Little Ice Age, the Columbian
  exchange — both need sources first). 223 checks.

- **18 Nov 2026 — Sounds of the time.** Evan: “what about sounds of the time?” A 🔈 Sound button (off by
  default) plays a soundscape synthesized in the browser — never a recording — of only what there is
  evidence for: wind and waves always (the wind harder in a colder world; only wind in a Snowball
  Earth); insect song from 165 Ma, a ~6.4 kHz pure note in 16 ms pulses as rebuilt for the katydid
  Archaboilus musicus (Gu et al. 2012); bird calls from 67 Ma, after the oldest fossil syrinx, in
  Vegavis (Clarke et al. 2016). The page says birds and insects may have sung earlier, and that the
  calls are generic. Noise comes from a fixed seed. Next: frogs and crickets need sources before they
  sing; fire crackle from the first good evidence of fire; a quieter, filtered sea for inland places.
  215 checks.

- **18 Nov 2026 — Backdrops, and the water comes alive.** Evan: “options for a space backdrop or a more
  tactical workshop backdrop and a planetarium backdrop … a field book that's come alive … sparkle over
  water — weather or some effective and charming implementation?” A 🎨 button cycles five backdrops —
  Atlas, Field book (squared page, margin rule and an engraver's lined sea, after Lhwyd and Gessner),
  Workshop (a cutting mat under a lamp), Planetarium and Space (stars, a galaxy band, an atmosphere glow;
  the oceans deepen as seen from far off) — remembered on the device. While someone explores, glints
  flash on the water and clouds drift with today's wind belts (west in the tropics, east beyond); all
  of it is decoration, said so on the page, and stops for reduced motion. Map buttons are a little
  smaller on phones to fit the sixth. 211 checks.

- **18 Nov 2026 — Before modern science, expanded; what this atlas borrows.** Evan: “love the before
  modern science stuff, expand on that” and “inspiration and homage … when the very first fossils were
  being diagrammed … a field book that's come alive”. Seven new finds: fossil sea urchins kept as fairy
  loaves and thunderstones from the Old Stone Age to the Anglo-Saxons (McNamara 2007; Oakley 1965),
  Gessner's 1565 book of fossil pictures, the Quedlinburg unicorn (Leibniz's Protogaea; who drew it is
  argued over), Lhwyd's 1699 field guide (Roos 2018), William Smith's 1815 map, De la Beche's Duria
  antiquior painted to help Mary Anning (Sharpe 2022), and the Crystal Palace dinosaurs (Hales 2017).
  Steno's card now tells how his famous shark's head was borrowed from Mercati (Yamada 2024). Every find
  from 1500 to 1800 now has a source (21 new verified sources, 420). A new “What this atlas borrows”
  section in the Finds tab names nine inspirations and what each gave this page.

- **18 Nov 2026 — The benchmark.** Evan: “anchor your review on known discoveries, locations, events,
  features … to bootstrap and hill-climb … build systems to ensure this keeps getting better.”
  `tools/bench` scores the map against evidence it was not built from — 367 paleomagnetic poles
  (Torsvik et al. 2012), 3,390 climate rocks (Boucot et al. 2013, method of Cao et al. 2019), every
  fossil site's environment, and 26 named facts with sources — and the test suite refuses any change
  that makes a score worse or breaks a fact that held. The page shows the scores in “How this map is
  made”. `tools/review_geometry.js` walks the timeline for jumps, gaps, labels and terrain fit.

- **18 Nov 2026 — A review of the geometry through the whole timeline, and what it fixed.** Evan:
  “review geometry through the timeline, in depth”. Measured, not just looked at:
  *Plate motion* — every family's rotation against the Merdith model in pygplates at 525 ages: median
  0.19° (≈20 km), within the keyframe tolerance; the worst (2.9°) only where the model itself jumps
  instantly (≈100, 115, 250 and 410 Ma — joins between its parts), which the map slides over a million
  years (now said on the page). *Land* — every half-million years 720→0, flat and globe: no streaks or
  inverted shapes; thin gaps like today's straits, except seams between Rodinia's blocks (under Snowball
  ice). *Terrain* — the WebGL layer sits on the traced coasts to within a pixel in eight views, desktop
  and phone. *Seas* — the big finding: the ready-made pixel version behaved like the elevation maps'
  coast while the page credited Kocsis & Scotese's sea-at-its-highest coast, and pygplates had silently
  read nothing from eight of their coast maps. Rebuilt from the published sources: coast from the
  PaleoDEMs, plus **blue-striped land the sea reached at its highest** from the original PaleoCoastlines.
  Sea creatures' fossils in the sea or stripes: 58% → 84%; dinosaurs' on land or stripes: 93%. Fixed too:
  muddy half-faded land at 545→540 and 5→3 Ma; the ocean's tone jumping at 540 Ma; Kazakhstania's name
  on open ocean and the Tethys, Iapetus and Rheic names on land. The Geology chart now shows the sea at
  its highest as a dashed line. 201 checks.

- **17 Nov 2026 — Ancient mountains and sea depths.** Evan sent a reconstruction of the Gulf of
  Mexico 160 million years ago drawn from the PALEOMAP PaleoDEMs and said “look at that”. It also
  showed the licence was CC BY 4.0, not the no-derivatives label the session had read from a mirror
  — Zenodo confirmed it. The map now has light and shadow on the land and paler-to-deeper blue in the
  shallow seas from Scotese & Wright's 109 elevation maps (540 Ma → 3 Ma), carried on our plates and
  drawn with WebGL, blending smoothly between maps. Data beside the page in `tiles/dem` (1.2 MB,
  loaded two maps at a time). One new verified source (Scotese 2021 atlas, 397). 198 checks, including
  terrain served over http in the suite.

- **17 Nov 2026 — Seas over the continents, 540 million years ago to the Ice Age.** Evan: “no
  indication of the shallow seas, even way back in the Ordovician”. The map now draws, from Kocsis &
  Scotese (2021), where the sea lay over the continents: pale blue over the drowned continents, darker
  deep ocean, and land only where the coast then stood — the Ordovician seas over North America, the
  Western Interior Seaway, Jurassic Europe as islands, the Trans-Saharan seaway. A dotted line shows
  today's coast on its plate (after 410 Ma). The title box says how much of the continents was under
  the sea (“43% · today 30%”); the Geology tab charts it from 540 Ma, taps to travel, and explains
  that the sea's height in metres is argued over (Haq 2014 vs Miller et al. 2005; Haq & Schutter 2008
  for the Paleozoic). The pin card now says whether your town was under the sea. Six new verified
  sources (396). 191 checks, including all 109 maps traced and checked.

- **17 Nov 2026 — A slimmer title box on phones.** Evan: the banner "covers the map too much". On a
  phone the title box is now one slim line (date, sea level when it matters, temperature) — the
  period's name is already in the panel above the map — and a tap opens the full card for six
  seconds. The bottom note reads just "How this map is made" on phones. Desktop unchanged. 174 checks.

- **17 Nov 2026 — Three more Earth stories; a camera that flies.** Geology tab: the Himalayas (India's
  track north from 80 Ma, the Deccan eruptions, the collision, the mountains rising), the Mediterranean
  drying to salt and the Zanclean flood refilling it, and Hawaii's islands born over the hot spot and
  carried north-west (today's islands hidden while the story builds its own). 11 verified sources.
  The map now coasts after a flick and flies (pulls back and swoops in) on long jumps when zoomed in.
  172 checks.

- **17 Nov 2026 — How the Great Lakes were made.** Evan: the glaciers scraping them out "should be an
  event". A new “Watch the Earth being made” section in the Geology tab plays it on the map over 26
  seconds: the ice sheet at its height, scraping; the edge melting back north (a dated sketch after
  Dalton et al. 2020); meltwater lakes at the ice front; Niagara Falls beginning; Lake Agassiz and its
  flood into Hudson Bay 8,200 years ago; the land still rising. Four verified sources. 165 checks.
  **Next stories, same machinery:** the Himalayas rising as India hits Asia; the Mediterranean
  drying out and refilling (the Zanclean flood); Hawaii's islands on the conveyor belt; the
  Grand Canyon; the Channeled Scablands floods; the Sahara turning green and back.

- **17 Nov 2026 — The Great Lakes.** Evan: "the Great Lakes aren't doing great". `build_rivers.py`
  treated Natural Earth's rank 0 (most important) as "no rank" and dropped every top-ranked lake and
  river — all five Great Lakes, Victoria, Baikal, Great Bear — leaving only the centrelines that run
  through them as a tangle of blue lines. Fixed; centrelines through lakes dropped; a fine shoreline at
  close zoom; a check now tests points in each Great Lake, Victoria and Baikal. 124 lakes. 161 checks.

- **17 Nov 2026 — A missing band of Siberia.** Evan saw a thin strip floating over the top of the
  map (108.7 Ma, zoomed in). Cause: Natural Earth's Eurasia outline crosses the date line at Chukotka,
  which made it an invalid flat polygon, and cleaning it dropped a band of land from Scandinavia to
  eastern Siberia between about 65° and 69°N — drawn as sea in every era for the last 410 million
  years, leaving the Arctic coast as a loose strip. `tools/build_plates.py` now joins outlines across
  the date line before cutting them, and gives any leftover land to the plate polygon that contains it
  on the sphere; plate data rebuilt. A check now tests inland points across the band. 160 checks.

- **17 Nov 2026 — Close-up detail; the Nile and the Indus.** Evan: zooming in showed "just flat
  texture". Today's terrain now appears as light and shadow at three levels of detail
  (`tools/build_hillshade.py`, `tiles/relief/`); zoomed in on the last ~7,000 years the coastline
  switches to Natural Earth 1:10m (`tools/build_coast.py`, `tiles/coast/`); the coarse climate-zone
  colours fade as you come close; dragging the zoomed flat map runs at full frame rate. The first-cities
  layer gains the Nile (its lost Canopic and Pelusiac branches, Memphis, Bubastis, Tanis, Naukratis,
  Alexandria, the flood fields) and the Indus (Mohenjo-daro, Harappa, Dholavira, Lothal, Rakhigarhi,
  Kalibangan, and the dried-up Ghaggar–Hakra). 5 new verified sources. 159 checks.
  **Next:** a finer terrain source (the 4 km image is the limit here — SRTM or GEBCO at ~500 m would
  need a host approved); rebuild the plate coastlines from 1:10m so deep-time coasts are crisp too;
  the old head of the Gulf as a dated sketch.

- **17 Nov 2026 — Rivers as they were.** Evan, looking for Ur: today's rivers were stored to only
  11 km and showed where the rivers run now. Rivers are now stored to about 1 km; Sumer gets its own
  layer — eight excavated cities, the Euphrates as it ran past them (a dated sketch), and the watered
  fields between the rivers (a sketch), with five verified sources. The flat map zooms to city scale
  (36×, was 10×), and the globe button switches back to the flat map again (it could not before).
  **Next in this line:** the same for the Nile delta's old branches and the Indus and the vanished
  Ghaggar–Hakra; the old head of the Gulf as a dated sketch once a source gives coordinates.

- **16 Nov 2026 — Two more family trees.** From fish to four legs, and the reptile tree (pterosaurs,
  ichthyosaurs and mosasaurs each on their own branch, not with the dinosaurs). Trees link to one
  another; every animal card has a button to its branch. 148 checks.
- **16 Nov 2026 — A front door, rivers and lakes, 16 more animals.** Fresh visits open on six ways in;
  rivers and lakes appear after the Ice Age (Natural Earth, `tools/build_rivers.py`); Europe's
  Cretaceous islands, the Jurassic of Africa and South America, Silurian China, Miocene Australia and
  Ice Age India and Africa get animals. 144 checks.
- **16 Nov 2026 — The land read from its rocks; named eruptions; animals that come and go.** Deep-time
  land now carries colour and grain from 8,521 dated climate rocks (coal, salt, bauxite, glacial
  rubble). Every great eruption and impact is labelled on the map and explains itself on a tap —
  Evan saw the Deccan Traps glow over India and took it for the asteroid. At a period boundary the
  header now names the younger period, as the epoch rows already did. Markers rise in and fade out;
  crowded spots show "+N". 138 checks.
- **16 Nov 2026 — A calmer, truer map; 37 animals for the empty regions.** Tapping the map no longer
  moves it or changes the time; moves glide. For recorded history the land is drawn from a published
  climate-zone map (rainforest, savanna, steppe, desert, temperate, Mediterranean, boreal, tundra,
  ice), each with its own grain (`tools/build_landcover.py`). 37 animals chosen by a count of empty
  regions, 17 with the paper that described them. 132 checks.
- **16 Nov 2026 — Shifting borders, trade routes, great works; the new name.** Seven empires change
  shape by date; 11 trade routes drawn on the map for the years they ran (Incense Route, Silk Roads,
  monsoon sea routes, trans-Sahara, Viking river roads, Inca Road, Cape Route, Manila galleons, the
  Atlantic slave trade, the fur-trade canoe routes, the Grand Trunk Road); 26 great works from
  Stonehenge to the Large Hadron Collider; switches for each map layer; site renamed Before Us.
  10 new verified references. 126 checks.
- **16 Nov 2026 — Empires, kingdoms and beliefs.** In the Humans tab, for the last 5,500 years:
  27 empires and kingdoms (Egypt and Akkad to the British Empire, with the Maya, Mali, the Inca, the
  Aztecs and the Haudenosaunee), 25 of them sketched on the map at their greatest reach; 17 beliefs in
  six families (the first beliefs and shamanism, the old gods, Zoroastrianism, the Abrahamic
  religions, the Indian religions, East Asia), each with where it began and dated routes showing how
  far it had travelled. Calendar years on the clock and ticks, a "Recorded history" zoom, and a map
  cleared of animals for that span. 11 new verified references. 114 checks.
- **16 Nov 2026 — Extinctions view.** A seventh tab: the five great dyings, the loss of the Ice Age
  giants, and now. Each has a card (toll, cause, recovery, who was lost and who came through — counted
  from the app's own animals — how we know, what is argued) and a "Watch it happen" scene on the map:
  ice growing and seas draining; coasts blooming and seas going stagnant; lava, gas and acid seas;
  the rift; the asteroid, the shock wave, fire and darkness; people arriving land by land; last
  sightings. Animals in the app go out on the map as the scene passes their last date. 103 checks.
- **16 Nov 2026 — Sources pass, your ancestors, journeys, the living map.** Every reference re-fetched
  and confirmed published; titles and author names cleaned; seven cards that named a study without
  citing it now cite it (one gap left: Palorchestes — find the skull study or reword the card). A bar
  under the map names the reader's own ancestor at every moment; four guided journeys; wakes, water
  light, and nine eruptions and impacts on the map. 92 checks.
- **15 Nov 2026 — Family trees and the road to mammals.** Two trees (synapsids → mammals; dinosaurs →
  birds) with the feature each branch added and where experts disagree; 44 new animals (28 mammal
  ancestors and early mammals, plus dinosaurs from families that had none or few — alvarezsaurs,
  more oviraptorosaurs, therizinosaurs, troodontids, megaraptors); sail-backs split into their two
  real families; 33 new verified references. 78 checks.
- **15 Nov 2026 — Finds, mountains, temperature, stricter references.** 52 finds; relief for the
  last 5 Ma; temperature readout and stripe; checker rejects preprints and abstracts, refuses
  duplicate keys, has `--audit`; two references that pointed at preprint versions corrected. 71 checks.
- **15 Nov 2026 — Peer-reviewed sources.** 241 references wired into cards, profiles, Insights and
  map notes.
- Earlier: detailed Ice Age coastlines and drowned worlds; Ice Age sea levels; range chart; quiz;
  "Where was my town?"; food webs; cultures; 600+ animals; zoomable timeline; the moving map.
