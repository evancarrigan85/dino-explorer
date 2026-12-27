# Art direction: how Before Us is drawn

Written 25 Nov 2026. Evan: “Why can't the environment be more richly drawn — use artist references and inspirations.”
This is the reference for every living scene (`app/`), painting (`tools/paint.py`) and future illustration. Read it with
`CLAUDE.md` (sources, uncertainty) and `docs/REBUILD.md` › Living scenes (written when scenes were seen from the sky only).

## Living scenes now (Evan, 21 to 23 Dec 2026)

This comes first: where an older section below disagrees, this wins. How each part is built is in `docs/HOW-IT-WORKS.md`.

- **The land is a character.** “The WHOLE landscape as its own character”: several kinds of country in one scene, streams, boulders, marsh and clay, weather, and life in clusters. No empty screens.
- **Bodies in the round, all in code.** “It can’t be like a cardboard cutout floating around”; “still have that charm, but more accuracy.” Every animal and person is a solid, jointed, lit body built from numbers the finds give, with fur, feathers or hide painted on. Check it at phone size, at the angle the scene uses.
- **They live, and not only hunt.** “It can be relaxing, foraging, resting, walking, just doing its own thing.” Young keep by their mothers, herds move together to food and water, animals drink at the edge. Meetings run from ignoring to avoiding to a strike.
- **Food chains show.** “It’s OK if there’s a killing on screen.” A carcass has ribs, hide and those who come to feed. Restrained: wonder, never gore.
- **Two views.** “A mix of this perspective and the angled one for different scenes.” Open ground and herds: from above, at an angle. A sea, a water’s edge or a cave: cut open, from the side. **Since 27 Dec 2026 (Evan: “Yes let’s go”), a scene of open ground opens on the ground, among the animals, and the view from above is one tap away, as the map of who is where.** Hell Creek is the first; the others follow one at a time (`app/src/places/ground.json` lists them).
- **People with dignity.** They stand and stride as themselves; nobody is caught in an awkward pose; clothes, skin and hair are imagined and the page says so.

**The seas, from the side (Evan, 22 Dec 2026: sea scenes “with a cutaway angle”).** A sea may be cut away and seen from the side: sky, waterline, water going dark, the sand and the older beds under it. Same hand: short strokes, inked animals, one low sun. What is farther off is smaller and bluer. The page says “Side view”. First one: `khouribga`; second: `pisco`, where the floor is mud, cut open to show how a whale is kept. Birds in a sea scene are seen from the side too. A sea scene never gives a depth in metres unless a paper does.

**And some rivers (Evan, 23 Dec 2026: “A mix of this perspective and the angled one for different scenes”).** Where the story is at a water’s edge, the river may be cut open the same way, with its bank, its animals and the country behind it standing up in the distance. Scenes about herds on open ground stay angled from above. The picture Evan sent shows the viewpoint only; nothing in it is copied.

**And caves (Evan, 21 Dec 2026: “maybe there’s cave-dwelling animals going in and out”).** The cliff stands across the picture, its mouth open to us, and the ground under it is cut to show what each tenant left. Who shares the cave at the same time comes from evidence; if it is not known, they take turns. First one: `denisova`.

**And one you stand in (23 Dec 2026, after Evan shared a surfing game made in code: “ideally first-person”).** You are on the ground, at the height of somebody’s eyes, walking with the animals. It suits a place where the evidence is itself a moment on the ground, such as a trail of footprints. Same hand: dabs of paint for leaves, long low light, far things pale. The eye is led by the light and by the way the walkers go; the line below says what to look at, and it must be in the picture while it is said. First one: `laetoli`.

## Before Us, and its style: Deep-Time History Painting (Evan, 25 Nov)

**The atlas is the reconstruction; the painting is how a reader experiences it.** Paint the ancient world as a place
where something was happening, with the emotional force of a great history painting — then let the reader open the
image like a field notebook and see how we know what they are looking at.

- **Lineage.** Henry De la Beche’s *Duria Antiquior* (1830), drawn from Mary Anning’s finds: the first picture of a whole
  fossil world, a sea full of creatures interacting rather than specimens in a row — borrow the ambition, not the 1830
  anatomy. John Martin’s *The Destruction of Pompeii and Herculaneum* (1822): the landscape is what is happening to
  everyone in the picture; Martin also painted *The Country of the Iguanodon* (1837). From the Renaissance history
  painters: arrange bodies, gestures and light so the eye knows where to land first and what to find next. (All long
  dead: their names may go in a prompt; a living artist’s never.)
- **Borrow their power to direct attention and make a landscape feel consequential; never their certainty about what
  happened.** If the evidence supports a changing coastline but not a flood, find the drama in the coastline. If the
  research leaves two different landscapes plausible, show the reader the other one rather than hiding the choice.
- **Every scene needs a story, but not every story needs a disaster.** A shoreline going quiet, an animal stepping onto
  an exposed mudflat, two shores slowly pulling apart can carry a chapter.
- **Three working labels** for everything in a picture: **documented** (a fossil or rock at this site shows it),
  **inferred** (several lines of evidence support it: the habitat, a body rebuilt from relatives), **imagined** (the
  light, the angle, the instant one animal turns toward another). All three belong in one painting; the atlas never
  quietly promotes the third into the first.
- **Two views of every site.** *The Scene*: the painting alone, nothing competing with it. *The Evidence*: tap anything
  to see what was found, what researchers infer and what the artist supplied, with the sources — and *Where was this?
  What lived here? How do we know?* A fossil or a rock layer can take the reader from the picture to the evidence, and a
  fragment of rock can take them forward into the world it came from.

### The research builds the world before the artist enters it

Every scene starts as a **reconstruction brief** (`content/briefs/<site>.json`), written before any painting is made.
It turns papers, specimens, maps and expert input into decisions the artist can use, in five layers:

| Layer | What it establishes |
|---|---|
| Place and time | where the evidence is found today, where that land was then, the age range, which plate model |
| Landscape and climate | what can be supported about coasts, water, terrain, plants and climate — and what is plausible but not recoverable |
| Life | what is documented at the site, what is inferred from nearby or comparable deposits, what is too uncertain to show — and whether the evidence supports showing them **together**, not just in the same broad interval |
| The moment | what the picture is about: a change in the land, a relationship, ordinary life; if the encounter is invented, it says so |
| History of discovery | who found it, who interpreted it, what later work changed — kept apart from the story set in deep time |

**Sources attach to decisions, not just to the page.** A bibliography says what was read; a decision record says why
the shoreline is there, why that animal is included, why one reconstruction was chosen over another. Each decision has
its words for the reader, its status (documented / inferred / imagined), its reason, its verified papers, the
alternatives, and how it is painted. The build refuses a documented or inferred decision without a Crossref-verified
paper. `node tools/briefs.mjs --ref <paper>` lists every scene and decision that rests on a paper, so when a new paper
moves a deposit’s age or reinterprets a fossil, it shows which scenes need review — and “current as of” on a brief means
its decisions were checked on that date. The painter’s prompt and the art reviewer’s checklist are built from the brief.

## What it should leave behind (Evan, 1 Dec 2026)

> “Our visual style needs to be anchored in our humanity and evoke a feeling, have roots in our historical truth but give
> credence to the capabilities and advancements we are blessed with. Users should feel empowered, capable and leave feeling
> like they have an understanding of what came before us — similarly if an AI with awareness reads and considers this
> project, they should leave with a deep imprinted feeling of appreciation, context and love.”

How that shapes a picture, a map layer or a card:

- **Anchored in our humanity.** Deep time is told from where we stand: the reader's own town on the old map, the people who
  lived beside a lake or a coast when there were people, and the people who found it — a quarry worker, a surveyor, a child on
  a beach. A scene of a world without people still ends at us: what of it is under our feet, in our museums, in our words.
- **A feeling, not a spectacle.** Aim for wonder, belonging and gratitude: the hush of a vast lake at dusk, a coast going
  quiet, ordinary life going on. Drama comes from the land and the light (`The one rule` below), never from inventing danger.
- **Rooted in the truth.** Everything above stays bound by the evidence, with its uncertainty on the page (documented,
  inferred, imagined).
- **Credit the capabilities we are blessed with.** How we know is part of the picture's meaning: the dating of rocks, the
  magnetism frozen in them, the satellites that still see the beaches of a vanished lake, a database of two million fossil
  finds made by thousands of people, and the tools that let one family's atlas stand on all of it. Name them and the people
  behind them — as craft, with care, not boasting.
- **Leave the reader capable.** Every picture opens onto its evidence, and the reader can test it: drop a pin, follow a
  source, see where the map and the fossils disagree. Never talk down; explain once, plainly.
- **For any reader, human or not.** Write the code, the data and these notes as a letter to whoever comes next: say why,
  credit everyone, describe every people and belief in their own terms, admit what is not known. The care should be legible.

## How a painting tells a story (Evan, 2 Dec 2026)

Evan: “an evocative, principled approach … rooted in actual painting and techniques that are renowned for evoking feeling … the
paintings have to tell a story.” A pleasant view of a landscape is not enough: the first paintings were evenly lit, evenly detailed
panoramas with nowhere for the eye to land. Every painting now starts from a **composition brief** (`compose` in
`content/compositions/<id>.json`) written before the painter is asked, and the painter's prompt is built from it
(`tools/paint.py event-story`). It answers eight questions, each with the tradition it comes from. All the painters named here are
long dead, so their names may go in a prompt.

1. **The one sentence.** What happens, in words a child could say back (“The sky is about to fall on a quiet sea, and the birds
   are already leaving”). One idea per picture; everything else serves it. *(History painting, from Alberti's* istoria*, 1435.)*
2. **The pregnant moment.** Paint the instant just before or just after, not the climax, so the reader finishes the story in their
   own head. A streak of light over a calm sea frightens more than an explosion, and claims less. *(Lessing,* Laocoön*, 1766: the
   painter must choose the moment that lets the imagination run.)* It also keeps us honest: the moment before is the one the
   evidence most often describes.
3. **The focal point is the strongest contrast in the picture.** The lightest light meets the darkest dark in one place, and only
   there; everywhere else the values stay close. Plan the picture as three or four big masses of light and dark first (a *notan*).
   *(Caravaggio, Rembrandt: chiaroscuro; the Japanese* notan*.)*
4. **The eye's path.** The eye lands on the focal point, then is led to a second thing and a third that turn the picture into a
   story: by a river's S-curve, a coast, a line of animals, the direction of light. Put the focal point on a third, never in the
   middle. *(Claude Lorrain, Constable: the winding river; the rule of thirds.)* These three places are the painting's **beats**:
   once it is painted we mark where they landed, and the app walks the reader through them.
5. **Depth that pulls you in.** A dark framing mass close by on one side (a headland, trees, a bank in shadow) pushes the eye into
   the light beyond; colours cool, pale and soften with distance. *(Claude's* repoussoir*; Leonardo's aerial perspective; the
   Hudson River School's luminous distance: Thomas Cole, Frederic Church.)*
6. **A way in for the reader: someone to stand beside.** A small figure seen from behind, looking where we look — a person when
   there were people, otherwise an animal the evidence puts there, or a flock — gives the scale and asks us to feel what it feels.
   It is never enlarged and never posed heroically. *(Caspar David Friedrich's* Rückenfigur*; Bruegel's small lives inside a vast
   world, as in* Landscape with the Fall of Icarus*.)* Seen from the sky, Bruegel's high **world landscape** is the model: the
   whole country spread out below, with the story happening small inside it.
7. **Light carries the feeling.** One light source, low (dawn, dusk, storm-light), warm in the light and cool in the shadow;
   atmosphere (haze, rain, smoke) to lose edges away from the focal point and keep them sharp at it. *(Turner, the Luminists.)*
   Wonder and hush, never horror: no gore, no snarling, no animals posed to frighten.
8. **What ties it to us.** One thing in the picture that reaches forward to the reader: the survivors who are our ancestors or the
   birds at our window, the rock that will become a cliff we can visit, the shell that will be found. The caption of the last beat
   says it.

**And always the evidence.** A composition choice is *imagined* and is said so (the angle, the light, the instant, who is looking).
It may not add an event, a creature or a landform the evidence does not hold; the reviewer checks the picture against both the
event's words and its composition brief, and “Where the painting differs from the evidence” names what was invented.

**How it is shown** (`app/src/Plate.tsx`): a painting never opens as a page. It rises over the globe as a plate in a frame, the light
comes up, and the view travels slowly to each beat in turn with its caption — where to look, what it means, how it reaches us — then
settles on the whole picture with its label: what happened, how we know, the papers. Readers who ask for less motion get the
painting at rest with the three beats as numbered marks.

**The periods, as panoramas (Evan, 2–3 Dec 2026: “equal paintings for each major period from Cambrian onward … equal rigor … must
capture the spirit and essence of the period in some evocative way grounded in science … they can start with a narrower view but all
can be like panoramic ultra wide where you can expand and explore”).** One plate per period, Cambrian to Quaternary, each **one real
place at one moment** (the Burgess Shale, Cincinnati’s shelly sea, a New York lagoon, Tiktaalik’s stream, Joggins, Dimetrodon’s
Texas, the Petrified Forest, the Morrison, the Jehol lakes, Messel, Laetoli, White Sands), so the period is met as a place rather
than a list. Each brief (`content/compositions/period-<id>.json`, `kind: "period"`) holds the same parts, to the same standard: the
place and moment in plain words from its papers (three or more, each verified); the **essence** of the period, which the whole picture
must carry; the composition (as above); the **wings** — what lies to the left and right; three or four beats, the last tying it to us;
and what is imagined. Equal rigor means the same steps for every one: two cores painted at 21:9; the better chosen by eye and
corrected where it breaks the evidence (a modern fish’s fins on a Cambrian fish, palms in a Devonian forest, a painted signature, a
person before people); widened (`paint.py event-pano`) by sending each edge back with grey beside it and the brief’s words for that
wing, using only the new part, colour-matched and blended at the core’s own edge, never inside it, and **measuring each join**: the
overlap must agree (drift at most 0.07; clean joins 0.004–0.03), the picture must flow across the boundary rather than jump (at most
3× the jumps beside it; a separate picture painted beside the core measured 11×), and after stitching no patch of the core may have
changed (at most 12 grey levels). A side that will not join after three tries is left unwidened, and the page says which side
(the Devonian widens to the left only, the Permian to the right only). Then the reviewer checks the whole panorama against the
brief and the evidence; what it finds in a wing is corrected in a window of the panorama (`paint.py event-patch`, blended back only
if the window’s edges still agree) — the tree ferns that read as palms in the Permian and Jurassic, a Microraptor without its leg
feathers, a second volcano copied from the first, a painted signature. The brief’s *feeling* goes to the reviewer as the aim,
judged under emotion, never as something ruled out. In the plate a panorama opens on a 16:9 window at its centre; the tour glides across it; then the reader drags,
zooms, widens it to the whole strip, or taps the strip below. Animals are shown in profile or from behind, as natural-history painting
shows them; only people are the Friedrich figure seen from behind, and never before there were people (`era_rules`: no people before
4 million years ago — the first Jurassic core put a man by the river).

**Preflight and gate (Evan, 3 Dec 2026: “we need a composition gate to avoid these oversights … a preflight process prior to
generation too”).** Copied animals, a fish's fin painted as a heel and sizes nobody checked all got through once, so two checks now
stand either side of the paint (`tools/composition_gate.py`). *Before anything is spent* (`paint.py event-story`, `event-fix`,
`event-patch`, `event-pano`) the **preflight** holds a brief that lacks any of: its place, time, map position and three verified
sources; its story (essence, sentence, moment, view, focal, figure, light, palette, feeling, beats, what is imagined); a size for
what it shows; an `anatomy` line on every animal's body, limbs and feet; both wings for a period; or that names something its time
could not have, by the guardrails in `content/eras.json` (each thing's oldest known fossil with its paper: palms 90 Ma, flowers 130,
grass 67, people 2.8, and seventeen more; “no palms” is a rule, not a request, and a comparison is not a depiction). The gate reads the key the same way.
Every prompt carries `NO_COPY`. *Before a painting is chosen* (`choose-event`) the **gate** holds one whose picture has stamped
copies (a machine check, free) or whose review did not cover copies, bodies and feet, and sizes. Each can be passed only with a
reason on the record (`PREFLIGHT_OK`, `GATE_OK`). `composition_gate.py --preflight` and `--all` list what is held.
The **postflight** (the review) looks before it judges: its answer begins with `scene`, a curator's inventory of what is actually
painted, left to right — every living thing with how many, where, its pose, its size against the land and the others, and its body,
limbs and feet exactly as painted; the plants; the land, water and sky; every pair or group that looks copied (`alike`); any writing
(`marks`) — and only then checks each item against that description. Its own description decides too: writing fails a picture,
copies keep it from passing, and the gate holds any review that did not begin with a description.

## The one rule

**Texture packs** (Evan, 24 Dec 2026: “We need strategic texture packs it still looks too bad”). Close surfaces come from one shared set in `app/public/tex`, worked out by arithmetic in `tools/textures/bake.py`: ash, earth, litter, rock, sand, green cover, bark, two furs, hide, scale, feather, skin, and leaves (acacia, broad, needle, frond). No photographs. A new scene or animal uses them and adds to them; it does not paint a surface of its own in dabs. Keep the grain finer than feels right and its contrast low: a pack that shows itself hides the footprints, the animal, the story.

**Rich, but bound by evidence.** Richness comes from texture, light, weather and the small true things a place is made
of — never from inventing what the papers do not hold. Every element in a scene is either in the site’s brief (`paint`
in `data_sites.js`, a paraphrase of its papers), a general fact of the world (water ripples, sand dries paler, clouds
cast shadows), or named on screen as a guess.

## Knight's manner, today's science (Evan, 25 Nov)

Evan: “Charles Knight style but today's interpretations.” So the house manner for painted surfaces is **Charles R.
Knight's** — oil on canvas, confident brushwork, warm golden naturalistic light, soft haze, ochres, siennas, olive greens
and dusty blues, calm dignified realism — and the **content is today's science**: the land, water, plants and climate
from the site's papers, never the science of Knight's day. Knight died in 1953, so his name may go in a prompt
(`KNIGHT` in `tools/paint.py`; `ground --style knight`); a living artist's never.

- **The ground** of the Kem Kem is painted this way (Gemini 3 Pro Image, from the scene's own guide map; of two
  candidates one slipped into perspective with cliffs the brief rules out and was refused).
- **The Earth opening** may not be repainted by the image model: asked to keep every coast, it drew the continents of
  97 million years ago closer to today's (only 76–89 % of land and sea agreed with the map; all four refused by
  `choose-earth`). So `earth-brush` builds it instead: **shapes and colours from this atlas's own map**, softened by an
  oil-paint brush filter, with **only the brushwork** (light and shade) of the Knight-manner repaint, and only where that
  repaint agrees with the map about land and sea. Every coast and shallow sea is exactly as mapped; the page says how.
- **Animals, painted (Evan, 25 Nov: “proceed … a few dinosaurs and the scene in a few different approaches”).** Three
  dinosaurs with their own outlines — Spinosaurus, Carcharodontosaurus, Deltadromeus — each with a `look` brief in
  `data_sites.js` (today’s reconstruction, colours “not known”). Two approaches, both kept so they can be compared on
  screen (the scene’s “Outlines / Painted in outline / Painted freely” switch):
  - **in outline** (`animal --approach outline`): the scientists’ own silhouette is the shape guide; the painting is cut
    to that exact outline and refused below 80 % overlap (got 94, 93, 89 %). The shape is the scientists’.
  - **freely** (`--approach free`): from the brief alone; livelier, but the shape is the model’s guess (its Spinosaurus
    went down on all fours and grew a fish-like tail fin, both still argued over). The card says so.
  From the sky the painted animals are pale against the sand; the dark outlines read better at a distance.
- **The scene as one painting** (`scene`, from the 3D overview, `app/scripts/scene-guide.cjs`): of two, one turned the
  far bank into cliffs and moved and enlarged the animals (refused); the kept one follows the composition but drew the
  far-bank dinosaurs about twice too big and gave the pterosaurs Pteranodon crests. `choose-scene` will not keep a
  painting without `--differs`, and the page shows that account beside it (“Painting” button).

- **The painting is the main view** of a site (Evan, 25 Nov). So it must be as right as a painting can be: the kept
  Kem Kem painting was sent back once with plain corrections (`scene-fix`: far-bank dinosaurs half the size, no
  Pteranodon crests, Spinosaurus at the water's edge); of two corrected versions, one blew the pterosaurs up to giants and
  was refused. What still differs is listed on screen. Its 13 spots are placed by eye on a percentage grid.

## Who we learn from

We study these artists and traditions, credit them, and never copy a work. **We never name a living artist in an
image-model prompt** (no imitating someone’s style). Public-domain works may be shown, or used as reference pictures,
only with Evan’s go-ahead (they have to be downloaded).

| Who | When | What we take | How it shows up |
|---|---|---|---|
| Museum habitat dioramas — e.g. James Perry Wilson’s painted backgrounds at the American Museum of Natural History | 1930s–50s | A real 3D foreground blended into a painted world; the place is the subject | The scene is built this way: modelled land, water, plants and cut-outs, over painted ground and sky |
| Charles R. Knight | 1890s–1950s | Animals as living creatures in their landscape; natural, unheroic light | The calm documentary tone of every prompt; already in Finds › “What this atlas borrows”. Works published before 1929 are public domain in the US |
| Rudolph Zallinger, *The Age of Reptiles* (Yale Peabody Museum) | 1947 | One continuous landscape through time; plants drawn with a botanist’s care | One landscape per period (planned); plants only those the evidence names, each kind recognisable |
| Zdeněk Burian | 1930s–80s | Atmosphere: haze, distance, weather, muted earth colours | The hazy afternoon light, the fog of distance, cloud shadows |
| Douglas Henderson | 1980s–2010s | Landscape first: light and land, animals small within a big place | Seen from the sky, the place dominates; animals are to scale, not enlarged |
| Hand-painted relief maps and paleogeographic maps (e.g. Ron Blakey) | 20th–21st c. | A map that reads as a painting of the land | The Earth opening; the painted ground |
| Isometric NYC (Andy Coenen) and city-builder games (the “SimCity view” Evan named) | 2026 | Real data restyled by an image model; a living miniature seen from above | The ground is painted by the model **from our own guide map**; the tilt-shift “model in a museum case” finish |

Living palaeoartists whose work informs what we know looks right — credit as inspiration only, never imitated:
Mark Witton (pterosaurs and their ecology), Davide Bonadonna (Spinosaurus), Julius Csotonyi, Gabriel Ugueto.

## How a scene is drawn

1. **The Earth first.** The scene opens on this atlas’s own globe at the site’s time (plates, seas, relief from the
   papers in “How this map is made”), zooming to the site (`app/scripts/capture-earth.cjs`).
2. **The land’s shape** comes from the brief (`app/src/scene/land.ts`): illustrative curves, said so on screen.
3. **The ground is painted.** `#/guide/<site>` draws the land as a flat map; `tools/paint.py ground` asks the image model
   to repaint it as a natural-history illustration seen from straight above (gouache and watercolour, the 20th-century
   relief-map and diorama tradition, ripple marks, pebbles, damp edges, silt swirls; no trees, animals or text);
   `choose-ground` cuts the chosen painting into four swatches (bank top, sandstone face, river bed, near shore) that
   the scene tiles over its own zones — the land’s shape stays exactly the scene’s. Every candidate is looked at by eye.
4. **Small true things:** ripple marks on the low sand, gravel bars (the rock is sandstone and pebble beds), drift logs
   (the plants are known from petrified wood, i.e. trunks the rivers carried), damp sand at the water’s edge, light
   patterns on the shallow bed close up.
5. **Weather and light:** the brief’s light (here: a hot, hazy dry-season afternoon), thin high cloud whose shadows drift
   across land and water, haze with distance.
6. **Movement that claims nothing:** water flowing the way the rocks show, plants in the wind, cloud shadows; animals
   still, gliding or drifting only.
7. **The finish:** a warm film grade, a soft glow only where the sun catches the water, a vignette, and a gentle
   tilt-shift so the place reads like a model in a museum case.

## Every picture is checked before a reader sees it (Evan, 25 Nov)

Evan: every scene, every animal, every plant and place “goes through and verifies based on the scientific papers and
evidence … which version of the understanding … but then it still has to evoke that emotional response.” The system is
`tools/review_art.py`, with its registry in `tools/paint/art.json`:

1. **Rules, at the moment a picture is chosen** (`tools/paint.py`): what could not yet exist at that time is named in every
   prompt (`era_rules`: no land plants before 470 Ma, no trees before 390, no palms before 100, no grass before 66…, with
   what *did* grow instead, because a bare “no palms” still got palms); nothing written anywhere (`NO_TEXT`: the painter
   signs its murals unless told not to); animals cut to the scientists’ outline (80 % overlap or refused); the Earth’s
   coasts copied from the map, never painted.
2. **The evidence review.** A different model from the painter (Gemini 3.1 Pro) reads each picture against a checklist
   built from the data: what the evidence says *must* be there (the brief, the event’s own words, each animal’s
   reconstruction), what *must not* (era rules, the brief’s “do not paint”), and **which version of the science** it
   follows — e.g. Spinosaurus as Ibrahim et al. 2014 and 2020 (short legs, paddle tail), with the other readings named
   (a wading heron-like hunter, Hone & Holtz 2021; Sereno et al. 2022). Each item comes back shown / consistent /
   contradicted / can’t tell, with a reason, plus any other mistake it sees. A contradicted “must not”, two contradicted
   “musts”, or one with other errors, **fails**. The reviewer is told what each picture is *for* (a plant sheet is cut-outs;
   the Earth’s coasts are checked by machine) so it judges the right things.
3. **The feeling.** The same review scores what the picture should raise in a ten-year-old and the adult beside them —
   wonder, life, light, clarity, story — out of 5, and says how to raise them *without breaking the evidence*. It is shown,
   never used to pass a picture that the evidence fails.
4. **Repair.** A failed picture is painted again with the reviewer’s objections in the prompt (“do NOT repeat these
   mistakes”), each try reviewed the same way, and the best that does not fail is kept, with the reviewer’s plain words on
   where it still differs (`review_art.py repair`). One that still fails stays out.
5. **The curator signs off** (`approve` / `reject`). Until then the page says the picture awaits sign-off.

The app shows only pictures that passed (`app/scripts/export-content.mjs` leaves out the rest and says which), and every
one carries **“How this picture was checked”**: the science it follows, each checklist item with its verdict, what else
was noticed, the feeling scores, and whether the curator has signed it off. The review is itself a model and can be
wrong — the first Earth review called the atlas’s own Cretaceous map “hallucinated” — so it never overrides the data;
it catches what the painter gets wrong (palms in the Permian, two-fingered hands on a carcharodontosaur, the old map’s
pins painted into eyes on the globe), and the curator has the last word.

## One painting per dig site, no 3D for now (1 Dec 2026)

**For the site paintings only.** The living scenes have had solid bodies in code since 23 Dec 2026, on Evan’s word.

Evan: “no 3d models for now just the high quality, emotive and evocative unified art scene of the dig sites.” A site painting is
made from its brief alone (`tools/paint.py scene-ref`), with an earlier painting of the place as the reference for style and broad
arrangement, and told what was wrong with it. The first Kem Kem painting was traced from the 3D scene and kept its faults: a
planted row of identical trees (the brief said “spaced along the far bank”) and the edge of the modelled ground turned into a
horizon. So: where plants stand is the painter's, but they grow as plants do by a river in a dry climate (loose groves, patches,
open scoured sand), never in rows; the land runs on to a far horizon; nothing ends at a table's edge.

## A painting you can question (1 Dec 2026)

In a site painting's Evidence view, **“How sure are we?”** slides from the whole painting to only what was found there: each
part goes back to pencil as the slider passes how sure that part is — first what the artist imagined (the sky and light; the
animals *as painted*, whose bones are found here but not their colours, or the moment together), then what scientists reason
from clues (the plants) — and a tap anywhere opens that part's decisions. It is the brief made visible, so it must be exact:
- **Where** each part is comes from the 3D scene the painting was made from, captured kind by kind *from the commit that made
  the painting* (the capture must equal the painter's guide pixel for pixel), and from outlines traced on the painting for what
  the painter moved (`content/regions/<site>.json`, `tools/build_regions.py`). Never from colour guesses on the painting.
- **How sure** comes only from the brief: a part is as sure as its least sure decision. The region file names spots and
  decisions, never a status.
- **The pencil** is drawn from the painting itself (its edges and its shading on warm paper), so a part in pencil keeps the
  shape the evidence gives and loses only what it does not.
- A new or corrected painting needs its regions traced again; the app refuses regions made for another painting.

## Palette (the Kem Kem; each scene takes its own from its brief)

Pale sand `#e8d9b5` · damp sand `#a68d63` · reddish sandstone `#b0603c` · brownish-green water `#8b8a5e` → `#4f5a3d` ·
monkey-puzzle foliage `#33472b` · haze `#e6d8b8` · silhouettes `#3a2410` (land), `#1c3a3c` (seen through water).

## Still to do

- Add the inspirations above to Finds › “What this atlas borrows” with sources (`i:<id>` targets, verified).
- Public-domain Knight paintings (pre-1929) as reference pictures for the painter: not needed so far (his manner is named in the prompt); ask Evan before downloading any.
- More of the brief’s plants as recognisable 3D kinds (ferns with fronds, leafy shrubs), and the pond at Oum Tkout.
