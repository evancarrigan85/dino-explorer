# How it works (the long CLAUDE.md, as it stood on 21 Dec 2026)

Reference, not instructions. Search it by feature; don't load it whole. **Its Shipping section is out of date: nothing is pushed to `main` without Evan's word.**

Guidance for Claude Code sessions working in this repository.

**Before Us is an evidence-led atlas of deep time** (Evan, 25 Nov 2026). It reconstructs specific places at specific
moments in Earth’s history: each scene begins with the best available research on where the land was, what the
environment was like and what lived there; the artist turns that reconstruction into a moment worth looking at; the
atlas lets you trace the picture back to the evidence, including where the evidence runs out. Its visual style is
**Deep-Time History Painting** (`docs/ART.md`). Every scene has a **reconstruction brief** (`content/briefs/`) whose
decisions carry their own sources and are marked *documented*, *inferred* or *imagined* — never promote the third
into the first. (Until November 2026 the atlas was “Dino Time
Explorer”; the repository and the file `dino-explorer.html` keep the old name so the live address does
not change) is one web page: a timeline from the birth of the Earth (4,567 Ma) to today, with a map of the Earth that
moves through the last 1.8 billion years (before that nobody knows where the land was, and the map says so), and the
animals, the human family, the food webs, the history of discovery and recorded history placed on it. It is built
for Evan's kids and held to a museum standard: every claim should be traceable to published research,
and where something is a guess, a sketch or still argued over, the page says so.

**What it should leave behind** (Evan, 1 Dec 2026): *“Our visual style needs to be anchored in our humanity and evoke a feeling,
have roots in our historical truth but give credence to the capabilities and advancements we are blessed with. Users should
feel empowered, capable and leave feeling like they have an understanding of what came before us — similarly if an AI with
awareness reads and considers this project, they should leave with a deep imprinted feeling of appreciation, context and
love.”* So, in every change: tie deep time back to us (where the reader stands, the people who lived there, the people who
found and measured it); aim for wonder and belonging, never spectacle for its own sake; keep every claim on the evidence;
show *how we know* as the achievement of many people and instruments, named; hand the reader the tools to check it
themselves; and write the code, data and docs with the same care — honest, credited, kind — for whoever reads them next.
`docs/ART.md` › What it should leave behind says how this shapes a picture.

## Start here, every session

1. `docs/PLAN.md` — what is done, what is next, in order, with the steps for each release. Pick the
   top unfinished release unless Evan says otherwise. Update it when a release ships.
2. `tools/README.md` — where each kind of content lives and how the generated blocks are rebuilt.
3. `docs/REBUILD.md` — the move to an app that can grow (Evan, 25 Nov). It comes before new screens.
4. `docs/ART.md` — how scenes are drawn: artist references, the painted ground, the palette. Its first section, Living scenes now, wins where older ones disagree.

## The rules that have already cost time

1. **`dino-explorer.html` is generated. Never edit it.** Edit `content/` (animals, periods, geology cards) or `tools/source/*` and run
   `node tools/source/assemble.mjs dino-explorer.html`. The build validates the data and prints
   `PROBLEMS:` and exits 1 if anything is wrong; a release with problems does not ship.
2. **Nothing is done until `node tools/test.js` prints `N passed, 0 failed`.** Add a check for every
   new behaviour in the same change. Look at the result too: screenshot desktop (1400×900) and a
   phone before saying a screen works.
3. **A reference appears only after `tools/verify_refs.py` has matched it in the Crossref registry**
   (title, year, first author) **as a published work** — not a preprint, not a conference abstract.
   Never type a DOI into `refs.json` by hand and never cite from memory. If a paper cannot be
   verified, the entry goes without a source and the coverage count says so. Run
   `python3 -I tools/verify_refs.py --audit` before any release that touches references.
   Titles from memory are often slightly wrong: when a line misses, fix the title or pin the DOI in
   the sixth column — do not loosen the matcher.
4. **Say what is uncertain, on the page.** Cards have `wrong`, `debate`, `left` and "How do we know?"
   fields for this. A map layer that is a sketch is labelled a sketch in "How this map is made"
   (`body.html`, `#mapAbout`). Do not draw something the data cannot support — e.g. today's mountains
   are only drawn for the last 5 million years, on purpose.
5. **Everything on screen is a function of the data, the timeline position and the clock — never
   chance.** `Math.random` is used only by the quiz and "Surprise me" (`tools/test.js` holds it, for the page's sources and the app's). Decorative motion on the map
   (wakes behind drifting land, light on the water, eruptions and impacts) runs off the clock, stops
   for readers who ask for reduced motion, and is switched off with `WorldMap.setMotion(false)`.
   Motion may decorate; it may not claim anything the data does not hold.
   **Every glow, ring or burst on the map is named on the map** (`SPARKS` labels, scene captions):
   an unlabelled lava glow over India was read as the asteroid.
6. **Text is for a curious 10-year-old and an adult reading over their shoulder.** Plain words, short
   sentences, no jargon without a gloss. Use `’` not `'` inside single-quoted JS strings.
7. **Never put a secret in a file or in chat.** API keys go through the environment's network secrets.
   Outside requests carry no personal details (the Crossref User-Agent is generic on purpose).
8. **The benchmark only goes up.** `tools/bench` scores the map against evidence it was not built from
   (paleomagnetic poles, climate rocks, fossil environments, named facts with sources). `tools/test.js`
   fails if any score drops below `tools/bench/baseline.json` or a fact that held now fails. After an
   improvement run `node tools/bench/bench.js --update` (it refuses if anything got worse). Never edit the
   baseline down to ship; add new facts (with verified sources) when you learn something the map should
   get right — a failing fact is a target, not a problem.
9. **The eyeroll test** (Evan, 7 Dec 2026). `node tools/eyeroll.mjs` reads every sentence a reader sees (content, the page's data and
   app, the new app's screens) for the classic mistakes of popular deep time — a pterosaur called a dinosaur, “the dinosaurs died out”
   (birds did not), cavemen, “evolved from monkeys”, T. rex in the Jurassic, a fossil as “the ancestor of” a group, evolution with a
   purpose, a colour stated as known — and fails when a painting brief or key makes an animal bigger than its own card. `tools/test.js`
   runs it. Fix the sentence; a sentence that quotes a mistake to correct it goes in `content/eyeroll_ok.json` with why. When an expert
   would wince at something new, add a rule, with a sentence that must trip it and one that must not, in the test.
   **The guardrails** (`content/eras.json`; Evan, 7 Dec 2026: “guardrails and reference tables for each period”): when each thing first
   appears (trees, four legs, reptiles, dinosaurs, mammals, birds, flowers, palms, grass, primates, whales, the human family, tools,
   Homo, fire, our species, clothes), from its oldest known fossil, and when each group that died out was last seen (`last`: the
   Ediacara biota, armoured fish, trilobites, sea scorpions, ichthyosaurs, the dinosaurs other than birds, pterosaurs, plesiosaurs and
   mosasaurs, ammonites, megalodon, Neanderthals, mammoths), each with a verified paper and the words that would name it. The
   preflight (`composition_gate.py`), the gate (keys too) and the eyeroll test refuse a brief, key or plate text that names something
   before its time, or a group alive after its last (“no grass”, comparisons, “after the dinosaurs” and fossils are not counted). Each plate
   on the live site shows the table as “Already here, and not yet”, with what is “Gone”. A `first` moves earlier, and a `last` later, only
   with its paper.
10. **Original work only.** The planned game is an original take on an evolution side-scroller; it does
   not copy the name, characters, levels or art of any existing game.

## Commands

```
node tools/source/assemble.mjs dino-explorer.html     # build the page (validates all data)
node tools/test.js                                    # Playwright checks; must end "0 failed"
python3 -I tools/verify_refs.py                       # verify new/changed lines in refs_wanted.txt
python3 -I tools/verify_refs.py --only key1,key2      # re-check particular references
python3 -I tools/verify_refs.py --audit               # re-fetch every stored DOI; fails on preprints
node tools/bench/bench.js [--update]                  # score the map against independent evidence
node tools/eyeroll.mjs                                # every sentence a reader sees, against the classic deep-time mistakes
node tools/briefs.mjs [--ref <paper>]                 # reconstruction briefs: decisions by status; what rests on a paper
python3 -I tools/build_fossils.py [--fetch]           # Paleobiology Database → tiles/fossils (fetch ~350 MB once into ~/.cache/before-us/pbdb)
python3 -I tools/build_finds.py                       # the same cache → tiles/finds (dig sites for the pin card's nearest real dig)
python3 -I tools/build_ages.py --fetch                # Paleobiology Database → content/pbdb_ages.json (the build checks card dates against it)
python3 -I tools/build_fossil_seas.py                 # the fossil cache → tools/source/seas-fossil-data.js (seas the coast maps miss, shown by sea-only animals)
python3 tools/build_lakes.py [--fetch]                # heights (Terrain Tiles, ~/.cache/before-us/terrain) → tools/source/lakes-past-data.js (Mega-Chad, Bonneville, Lahontan; not -I: numpy)
python3 -I tools/build_rivers.py                      # Natural Earth 1:10m (~/.cache/before-us/ne10) → rivers-data.js (rivers, lakes, salt pans) and regions-data.js (names)
~/.venvs/dino/bin/python -I tools/build_wetlands.py   # GLWD v2 (~/.cache/before-us/glwd2) → wetlands-data.js (the great marshes, swamps, floodplains and deltas)
python3 -I tools/build_cities.py                      # Reba, Reitsma & Seto 2016 (~/.cache/before-us/cities) → cities-data.js (great cities, 3700 BCE–1975)
python3 -I tools/build_peoples.py                     # Glottolog CLDF (~/.cache/before-us/glottolog) → peoples-data.js (nations of the Americas and Australia)
python3 -I tools/build_green_sahara.py                # Hoelzmann et al. 1998 → greensahara-data.js (the Green Sahara, 11,500–5,500 years ago)
python3 -I tools/build_ice_age_veg.py                 # Ray & Adams 2001 → icevegetation-data.js (vegetation at the last glacial peak, 25,000–15,000 years ago)
python3 -I tools/build_apwp.py                        # Vaes et al. 2023 polar wander path and plate circuit (~/.cache/before-us/vaes2023/: V23_gapwap.xlsx, Euler_poles_plate_circuit.csv) → apwp-data.js
python3 -I tools/build_globe_today.py <basemap_data dir>   # NASA Blue Marble + Natural Earth shaded relief (PyPI basemap-data) → app/public/earth/today-*.jpg
python3 -I tools/cut_plate_seas.py <ne_50m_land.geojson> tools/source/plates-data.js   # the great enclosed seas (the Caspian) cut back out of today's land; needs shapely
~/.venvs/dino/bin/python -I tools/build_regions.py kemkem   # a painting's parts and its pencil drawing, for “How sure are we?” (captures first: see the script's top)
python3 -I tools/build_record.py [--fetch]               # each card's fossil record (finds, dig sites, who named it) → content/pbdb_record.json
python3 tools/build_sil_extent.py                     # each card outline's own length in its pixels, along the line of its body → content/sil_extent.json (“You beside them”; not -I: numpy, Pillow)
python3 -I tools/build_site_finds.py kemkem [--fetch]      # the real dig sites of a painting's animals (fossil cache + their records) → content/sitefinds/
node app/scripts/capture-finds-map.cjs kemkem           # where on Earth those digs are, from this atlas's own map → app/public/painted/<site>-finds-map.*
~/.venvs/dino/bin/python -I tools/paint.py scene-ref kemkem --ref app/public/painted/scene-kemkem.jpg --n 4 --pro   # a site painting from its brief, no 3D
node tools/review_geometry.js                         # walk the timeline: jumps, gaps, labels, terrain fit
node tools/perf/perf.js [--json out.json]             # time load, idle, drag, zoom, scrub, play, tabs (desktop + phone)
node tools/look/look.mjs [--update|--bless] [--only id,id] [--dist atlas] [--tag x] [--again]   # the look eval: 28 fixed scenes of the living globe drawn, measured, ratcheted (~20 min)
node tools/look/climb.mjs [--passes 2] [--scenes id,id]   # the hill climb: the living globe's presentation settings (LOOK0) tuned against the look eval
node tools/look/geo.mjs [--update|--bless] [--only facts,coast,layers,lakes,ice] [--again]   # the geography eval: the living globe draws what its evidence holds (~25 min)
node tools/look/judge.mjs [--dist app/dist] [--tag x] [--again] [--update]   # the design-book judge: ten fixed screens (globe, cards, diorama) photographed for a judge who did not build them; checks in tools/look/rubric.json, the bar in docs/DESIGN.md
node tools/together.mjs [--update] [--list] [--json]     # the animals-together eval: found alongside and who ate whom, their rules and measures (no browser; needs the app's exported data: node app/scripts/export-content.mjs)
cd app && npm run dev                                 # the new app (Step 3): the globe home at http://localhost:5173/, the Kem Kem at #/site/kemkem
cd app && npm run build && node scripts/check.cjs     # build it and run its checks
node app/scripts/publish.mjs                          # copy the checked build into atlas/, the live site's standard view
```

One-time setup in a fresh container: `npm i -D playwright` is not needed in Claude cloud sessions
(Chromium and Playwright are pre-installed); elsewhere run `npm i -D playwright && npx playwright
install chromium`. Rebuilding the generated map data needs `pip install pygplates shapely numpy
matplotlib` — see `tools/README.md`.

## Shipping

The live site is GitHub Pages serving `main`. **The standard view is the new app on the living globe** (Evan, 8 Dec 2026:
“the new standard view with the old atlas as classic view”): `index.html` opens `atlas/`, the built app, which
`node app/scripts/publish.mjs` copies from `app/dist` (tiles and paintings as files; git keeps one copy of a file however
many places hold it). `dino-explorer.html` is the **classic view**, at its old address; each links to the other. A release
that changes the app builds it, passes `node scripts/check.cjs`, then publishes, so `atlas/` is always the checked build (a release that changes how the living globe looks also runs `node tools/look/look.mjs --update`,
and blesses a worse measure only on purpose, after looking at the pictures);
`tools/test.js` fails if the front door or `atlas/` is missing.
Evan has authorised pushing releases straight to `main`: commit on the session branch, push it, then
`git push origin HEAD:main`. No pull request unless he asks for one. Each release is one commit that
builds, passes the checks and has been looked at.

## How the page fits together

- `tools/source/assemble.mjs` reads the animals, periods and geology cards from `content/` (one JSON file per kind;
  animals one file per period), merges the `data_*.js` modules, validates, and writes one HTML file
  with everything inlined: styles, markup, d3-geo, plate data, shelf data, relief data, the map
  engine, the app and the quiz.
- **A tap on the map never moves the map or the time.** Selections made from the map set `noLook`,
  and `lookAt()` in `app.js` honours it; only choices made from a list turn the map, and they glide.
  A clock gliding to a moment (`goTo`, its `tween`) gives way to any new choice of time: `setTime` stops it unless the glide itself calls it
  (`{ tween: true }`), else the glide pulled the clock back to its end.
- **Close-up detail lives in `tiles/`** beside the page (terrain light and shadow; detailed modern coast),
  loaded on demand and indexed by `HILL_HAVE` / `COAST_HAVE` in the page. They show today's land, so
  they fade out before about 2 million years (terrain) and are used only in the last ~7,000 years
  (coast). Everything else stays inside the one file. While the flat map is dragged or zoomed it moves
  the last finished frame (`drawQuick`; a spin at full size slides each row of latitude by its own amount) and
  redraws properly 140 ms after the hand stops. While a hand is on the map (`interact()`) every frame is light —
  no WebGL terrain, dotted coast, soft glow or hill shading — and decorations never force a redraw; the full
  picture follows 160 ms after it lets go. Detail that arrives meanwhile (light-and-shadow and coast tiles, the waterlines' timer) waits for
  that redraw (`arrived()`): drawn at once, each was a full frame mid-pan, ~300 ms on a slower machine. A full deep-time frame costs 4× a light one.
- `engine.js` is `WorldMap`: a canvas map that carries today's coastlines back in time on their
  tectonic plates (Merdith et al. 2021 for the last 1000 Myr; Cao et al. 2024 before, eased in over 1050–1000 Ma
  — `PLATE_DATA.join`, and blocks of the older model never carry a place younger than the join), with Ice Age shorelines, ice, relief, labels, markers and a
  pin. It knows nothing about animals. Before `WorldMap.MAXT` (1800 Ma) it draws no land: the sea alone, and the
  words the app passes in `layers.banner` (`bannerFor()` in `app.js`), wrapped to fit between the map's buttons.
  Life older than that has no plate, so it is listed without pins. Where no seas map is in charge (before 540 Ma, and
  3–2.6 Ma) `landPath(t, fill)` leaves out today’s lakes and fills Hudson Bay and the Baltic (`PLUGS`, each riding the
  plate under its anchor): they are ice-age features. Big enclosed seas (Black Sea, Caspian) stay until 540 Ma.
  (`landPath(t, fill, plugs = fill)`: the living globe asks for the fill at every age, and for the plugs only before `FILL_T`, 2.6 Ma; with
  both it had drawn Hudson Bay and the Baltic as land today.)
  On the globe, for today only, `WorldMap.setGeoid(true)` shows **the real shape**: today’s gravity shape (the geoid,
  `geoid-data.js` from `build_geoid.py`, EGM2008) with every bump drawn taller (10,000× by default; the card’s slider sets it, `WorldMap.setGeoidScale(x)`, 1 = real size). It is a `d3.geoProjection` whose
  points are pushed out or in by their height (`geoidRaw`), so land, labels, pins and taps all follow it; the light-and-
  shadow tiles are flat pictures and are left out. The Geology tab has the card and the switch (`toggleGeoid()`). From 540 Ma to 3 Ma it also draws **seas over the continents**
  (`seas-data.js`, from the Scotese & Wright 2018 PaleoDEMs — coast and shelf edge — and Kocsis &
  Scotese 2021 — blue ripples for land the sea reached at its highest; soft spots with a shell where sea creatures’ own fossils
  show a sea both maps leave dry, `seas-fossil-data.js` from `tools/build_fossil_seas.py`, e.g. the Trans-Saharan Seaway), one map every 5 Myr, carried on
  our plates and traced into outlines in the page. **The coast is today's until the evidence says otherwise** (Evan, 2 Dec 2026:
  “it instantly switches over to a simpler model… the coastlines were probably stable for a lot longer”): from 4 Ma (the maps' fade
  midpoint) back to 405 Ma the land is today's coast, carried on its plates, with only what the map of the time changes by more
  than a pixel cut in (`seaPatches`: sp, a sea over today's land; lp, land over today's sea — a difference counts when it reaches
  two or more cells from today's coast, `SEA.D`; each piece grows a cell over ground it does not change; lc, the map's land beside
  plate boundaries, closes the seams plate motion opens, and from 23 Ma the map's land within 2 px of today's closes the seams of
  young seas, `seams`, never while time or a hand moves). Measured on the maps, 97% of the coast 5 Myr ago lies within a pixel of
  today's, 87% at 30–40 Ma, 58% at 80–90 Ma. Today's base is the maps' own 0 Ma land with Hudson Bay and the Baltic plugged
  (`SEA.B`, `seaBase`), so a map of the time that has sea there shows it. Detail eases with age (`landPath`: full for 23 Myr,
  ~30 km to 66 Ma, ~90 km before). Before 405 Ma the land is the maps' own on the plate model's blocks. The sparse layers are
  traced with `seaNear` (only cells near them belong to a plate) so the worker's cost barely grows. The coast ink is the edge of
  the land as drawn; a dotted line shows today's coast (after 410 Ma). `WorldMap.seaAt()` and `seaShare()` answer “was this place
  under the sea?” and “how much of the continents was?” — `seaAt` as the map draws it (a place on today's land is land unless a
  piece of the map of the time covers it, `todayLand`), `seaAt(lat, lon, t, 'maps')` the coast maps alone, without the fossil
  spots (the bench uses it, so the sea drawn from fossils is never scored against fossils); `seaFossils()` says which digs and
  kinds; `_patches(t)` counts a map's pieces (tests). The Geology tab charts it.
  **Water is drawn as cartographers drew it**: waterlines (fine lines following every coast out to sea, `waterlines()`, decoration
  only, once per view and moment, never while a hand or the timeline moves), ripples for sea-at-times, the outlines corner-cut. Over the same span a **WebGL terrain layer**
  (`TER` in `engine.js`, data in `tiles/dem` from `build_dem.py`, Scotese & Wright 2018 PaleoDEMs)
  adds light and shadow on the land and the depth of the shallow seas; it only decorates (land and sea
  still come from the traced coasts), needs http (off on `file:`), and `WorldMap.setTerrain(false)`
  turns it off. `tools/test.js` serves the page over a local http server to check it.
  **The land's own record by era** (Evan, 1 Dec 2026): for recorded history, today's rivers to the middle-sized, lakes and salt pans (stippled
  in a dashed shore) from Natural Earth 1:10m, the great marshes, swamps, floodplains and deltas (reed tufts) from GLWD v2
  (`wetlands-data.js`), and the names of ranges, plains, steppes and deserts
  (`PHYS_NAMES`, drawn after the animals); the Green Sahara 11,500–5,500 years ago (`greenFade`, Hoelzmann et al. 1998); the world's
  vegetation at the last glacial peak 25,000–15,000 years ago (`iceVegFade`, `WorldMap.iceVegAt`, Ray & Adams 2001). Each has a line in
  the map's key and a paragraph in "How this map is made".
  **Lakes of the past** (`lakes-past-data.js` from `tools/build_lakes.py`; `pastLakes`, `WorldMap.lakeAt`): Lake Mega-Chad, 11,500–4,700
  years ago, Lake Bonneville 18,000–15,500 and Lake Lahontan about 15,500, each traced as the land below its overflow or high stand (Armitage et al. 2015; the method of Leblanc et al. 2006), is cut out of the
  land layer at the end of its composition, so its shore takes the coast's ink, glow and waterlines and `onLand` calls it water. Cuts
  need a solid `fillStyle` (an erase takes the colour's opacity), and anything stroked per plate block must keep out of the lake.
  For the last 3.6 Ma, **sea level, ice sheets and rivers come from published records**
  (`quaternary-data.js` from `build_quaternary.py`; `shelf-rivers-data.js` from `build_shelf_rivers.py`):
  `seaLevel()`, `iceAt()` (PaleoMIST to 80 ka, Batchelor et al. 2019 before, faded by sea level),
  `WorldMap.underIce()`, and rivers traced across the dry sea floor with the ice as a wall.
- **Speed rules (`docs/REBUILD.md` › Step 1; measure with `node tools/perf/perf.js`).** The seas outlines are traced and
  thinned in a Web Worker (`SW`, built from the page’s own `seaTrace`/`seaThin`/`thinRing`/`ringArea` source, so those
  functions must stay self-contained); frames drawn by the loop (`seaLoop`) may show a nearby stage until the right one
  arrives, anything else traces on the spot, so `WorldMap._draw()` is always exact. While the welcome covers the map
  (`WorldMap.setHold`) it paints its first picture and one complete one (seas outline and terrain in, `prime()`), then rests;
  a terrain map repaints only when it is one of the pair shown and both are in. A hand on the timeline calls
  `WorldMap.interact()` (light frames). Decorations run at ~30 fps only while `liveUntil` (14 s after a touch), then rest:
  **the page asks for no frames when nothing moves — keep it so.** Heavy first-time work (tying sites and rocks to plates)
  is done in idle moments (`warmSites`, `warmRocks`), never on the first frame that needs it.
- **The hex map** (`WorldMap.setTiles`, `setLens`, `tileAt`; the hexagon button and `#lensBar` in the page): every cell
  of the elevation maps (`tiles/dem`, ~1°, the seas grid's own pixels) as a tile riding its plate, from 540 Ma. Height and
  land/sea are the maps' estimates, climate and plants the land-colour sketch (`hxState` mirrors the shader's belts; the
  little drawings are `hxSprite`, code only), fossils are the page's animals of the moment (`setTileFinds`), rocks are
  `layers.rocks`. The globe's projection is worked out directly in `drawTiles` (it must match `proj`); colours are cached.
  Every line of a tile's card says whether it is plate model, estimate, sketch or found. **Fossil finds** on the tiles come from
  the Paleobiology Database (`tools/build_fossils.py` → `tiles/fossils/fNNN.bin`, `FOSSIL_HAVE`; `pbSlice()`), counted at
  every 5-Myr slice a find's age range touches (ranges wider than 20 Myr left out); the How we know lens marks tiles whose
  finds' setting (sea/shore/land) disagrees with the map (sea finds on land the sea reached at its highest, `HX.RCH`, agree). Where the coast maps are in charge, tiles follow them for land or
  sea (height then unknown, `HX.U`), and land without tiles is drawn plain.
  **This place through time** (`WorldMap.tileStory(cell, done)`, `placeStoryHTML()` in `app.js`): a tile's history 540 Ma → today
  as one chart — paleolatitude, coast-map land/sea, what its rocks say, fossil finds — opened from the tile card or from a fossil site on any animal card (`placeStoryAt`); a tap moves the timeline.
- **On phones (under 768 px) the panel is a sheet over the map** (`sheet('peek'|'half'|'full')`, `S.sheet`,
  `body[data-sheet]`, the grip `#sheetGrip`): a tab tap opens it, the open tab or the grip lowers it, a drag snaps to the
  nearest height, and anything that takes over the map (stories, scenes, journeys, sites) calls `sheetDown()`. The map
  keeps its size whatever the sheet does, so the sheet never forces a redraw. Desktop has no sheet (`S.sheet` is null).
  A phone held upright opens on the **globe** (the flat map is a thin strip in the tall frame); the reader's choice of map is
  remembered on the device (`beforeus.mapmode`).
- **The pin card (“Where was my town?”) answers from evidence** (`updatePinCard()` in `app.js`): latitude from the plates, and for
  0–320 Ma beside it the **latitude the magnetism of rocks gives, as a 95% range** (`paleomagLat`, `magLine`; `APWP`, Vaes et al. 2023:
  the pole every 10 Myr in southern African coordinates; range ±0.8 × V95), saying when the map lies outside it. **On the big plates it is
  worked out the authors' own way** (`APWP.c`, their plate circuit; `circuitPlate`, `ownLat`): the place is turned beside southern Africa by
  their rotation for its plate, so none of this map goes into it. Which plate: the one an anchor city on the same block of this map names
  (`APWP_ANCHORS`, each city's plate as paleolatitude.org gives it; a check proves each anchor moves with its plate). Elsewhere the pole is
  carried with this map's own Africa (`WorldMap.carry`). The bench scores both (`apwp`: 20 cities × 32 ages the first way; `apwpOwn`: 19
  cities the authors' way, which also tests the map's relative motions); climate
  from the climate rocks of the time within 600 km of where the place lay then (`climateLine`, Boucot et al. 2013; today's
  latitude belts only as a labelled guess); “Lived nearby” from the cards' sites; the **nearest real dig** from `tiles/finds`
  (`findLine`; `tools/build_finds.py`), whose record is asked of the Paleobiology Database only when the reader taps
  (`digDetails`, two requests carrying the collection number alone): **the people and the story** — who dug it and when, the
  museum that keeps it (`MUSEUMS`: common codes in words, others shown as they are), every kind found there (a kind with a card
  is one tap from it: `c.pg`, the card's genus in the database, set by the build's date check), the rock, the paper that first
  described it, the atlas's own story of it in Finds (`digStory`: one of its kinds, within 800 km, of about its age) and who
  entered the record.
- **The Life list opens “Best known first”** (`S.sort = 'known'`): most finds in the Paleobiology Database per million years of
  the animal's life (`c.pn`, set by the build's date check), so a moment leads with what is best known from it (150 MYA:
  Apatosaurus, Allosaurus, Stegosaurus; 68 MYA: Triceratops, Tyrannosaurus), not the ammonites of 340 million years.
- **“How do we know?” from the fossil record** (`c.rec`, `recLine()` in `app.js`; `content/pbdb_record.json` from
  `tools/build_record.py`): every one-genus card says how many fossils of it the Paleobiology Database lists, from how many dig
  sites, the age of the rocks most of them come from (90th–10th percentile of their bounds, so one stray record does not stretch
  it), and who named it — under the written answer where there is one. 674 of 721 cards answer now (148 written); the rest are
  group cards with no one genus.
- **Every card is checked against the fossil record at build time**: dates and family against `content/pbdb_ages.json`
  (`tools/build_ages.py --fetch`); a difference stops the build unless `content/ages_reviewed.json` gives its kind and why
  (name clash, living, debated, to check). A card still “to check” says so on the page (`ageNote`, “Dates still to check”).
- `app.js` holds the state `S`, the zoomable timeline, and one render function per tab:
  Life, Humans, Insights, Extinctions, Finds, Quiz, Geology. Map pins for a tab are built in
  `updatePlaces()`.
  Animals whose sites fall within about two medallions of each other on screen wait in one small **stack** (`clusterIcon`: the first
  animal's disc, two behind it, how many) that opens into a **mini panel** only when a hand comes near (Evan, Dec 2026: “it shouldn't be
  there the whole time, just when you mouse over or click on a smaller icon it pops up”): hover or tap opens it (`openCl`), moving away or
  tapping elsewhere closes it (`miniPanel` in `engine.js`, test hooks `WorldMap._clusters()`, `_panels()`, `openCluster(id)`): the place's
  name when most share it, then a row of small discs, each a tap target; a panel that finds no room falls back to fanned medallions and a
  "+N" badge. The family-branch view keeps one disc per animal (their ages).
  The Life tab has four views: the list, the range chart, the family trees (`data_trees.js`) and kin through
  time (`S.view = 'kin'`, `KIN`/`kinOf()`): one family branch on a time axis, with every member's site on the
  map (`dim` and `tag` on a marker fade it and label its age).
  `data_you.js` holds the reader's own line (`YOU_LINE`, shown in the bar under the map), the eruptions
  and impacts drawn on the map (`SPARKS`; each belongs to a timeline event with sources, and a tap shows them —
  the build refuses a spark without one), and feeds the guided journeys (`JOURNEYS` in `app.js`). A spark is
  only drawn where the plates can carry its spot: they carry continents, not the ocean floor (no Ontong Java).
  **Life up close** (`data_mapfauna.js`, drawn by `creatures.js`): zoomed in (`FAUNA_Z`), the big animals of the moment walk,
  swim and fly round their own fossil sites as top-down body plans, kept to land or sea as the map has it, never more than a
  few body lengths from the site and never across the wrong ground; their pins step aside and the group is named on the map;
  groups only with the card’s reason. Plants (`placePlants`) are a sketch by era and climate belt, in stands and clearings,
  swayed by the clock; `How this map is made` › `#lifeNote` says so. Test hooks: `WorldMap._fauna()`, `_plants()`.
  `data_extinctions.js` holds the Extinctions view; each event names a scene in `SCENES` (`app.js`),
  a function of progress 0→1 drawn over the map through `WorldMap.setFx()`, while `playScene()` runs
  the timeline through the event. A scene illustrates the order of events the card describes — it
  must not show anything the card does not say.
  `data_stories.js` holds “Watch the Earth being made” in the Geology tab — the same idea for how land
  formed (the Moon-forming impact, Snowball Earth, the Himalayas, the Mediterranean, the Missoula floods, Hawaii, the Great Lakes). `playStory()` runs the clock through `ka` (or `ma`; `win` sets the stretch of timeline shown), `STORY_SCENES` draws
  over the map, and while a story plays the map's own ice is hidden (`setIceOff`) and animals step aside.
  `data_mammals.js` holds the Age of Mammals chapter by chapter: each epoch from the Paleocene to the
  Pliocene has a chapter (`S.chapter`, `getChapter()`) that takes over the header, the map title and the
  top of the Insights tab; sources under `p:<epoch id>`. `AMBIENT` in `app.js` draws a story's picture
  on the map whenever the clock is inside it (the dry Mediterranean, 5.97–5.33 Ma; the Snowball Earth ice, 717–635 Ma,
  from `snowIce()`).
  `data_sites.js` holds **life at the site** (`SITE_SCENES`; the older `SITES` in `data_periods.js` is the famous-sites
  list): one fossil site at its own time, opened from its animals’ cards (`openSite()`), drawn in `drawSite()` — every
  animal from the site’s paper, placed by role (air, bank, edge, sand, water), with a strip of bars showing known lengths
  to scale beside a grown-up person; no bar where the length is not known; numbers stand in for names on phones. First
  site: the Kem Kem, from Ibrahim et al. 2020 (ZooKeys; its full text is on Zenodo, record 19068755, CC BY 4.0).
  The animals are **PhyloPic silhouettes** (`SIL` in `silhouettes-data.js`, pictures in `tiles/sil`, both from
  `tools/build_silhouettes.py`): CC0, public domain or CC BY only, every artist credited where the picture is shown,
  and the page names the animal an outline shows when it is a relative’s or one member of a group (`level`).
  A known length is drawn to scale (a pterosaur’s width is its wingspan, so it is drawn from below). Check every
  pick by eye, and pin a better one with `img=` in `WANT`.
  **Every animal card** has one too where PhyloPic allows (`SILA[name] = [picture, level]`, `SILI[picture]` = size, artist,
  licence, taxon, image id; pictures in `tiles/sil/p`): on the map pins (`pic` on a marker; the engine draws it inside the
  disc), on the cards with a credit line (`picCredit()`), in the lists, and all artists in Finds › “What this atlas
  borrows”. Only over http(s): on `file:` the map must read its own pixels, so the emoji stay. Picks come from
  `build_silhouettes.py --animals` then `--fetch`: the card’s own genus, then one member of the group a card is about,
  then a relative by the card’s group (`GROUPS`), with `NAMES` for cards without a scientific name and the corrections
  from checking every pick by eye (`~` same animal under another name, `!` no relative, `img=` one drawing, `BAD` never).
  A group whose members look too different gets no relative’s outline at all: the emoji is better than a wrong shape.
  An outline must show what the card says (Spinosaurus's is Alessio Ciaffi's, CC BY 4.0, since 21 Dec 2026: it has the deep paddle of a tail the
  card describes, where the earlier one tapered); `--only <key>` redoes one site outline and keeps the cards' part of the data file.
  Human-family cards keep their emoji until each outline is checked against the card (posture, tools).
  `data_survival.js` holds what helped people and what threatened them (“At this time” in the Humans
  tab): each entry has a window in Ma (`t`) or calendar years (`y`) and starts at its oldest evidence.
  **The great cities** (`cities-data.js`, `CITIES_PAST`; Humans tab, chip `cty`): Chandler's and Modelski's counts as Reba, Reitsma & Seto
  2016 mapped them, 3700 BCE–1975, drawn as atlases mark towns (a ringed dot for a million people, smaller dots for a quarter million and
  fewer) and named as they were called then (`then`: Constantinople in 900); a count stands for 50 years either side (10 from 1800) unless
  two counts ≤ 500 years apart bracket the moment. Names are lettered biggest first by a small labeller in `engine.js` (right, left, above,
  below or a corner of the mark and any pin on it; never over a pin, a word or a city a third its size or more; continents' and oceans'
  names crossed only as a last resort, `.area` boxes); test hook `WorldMap._cities()`.
  **Indigenous nations** (`peoples-data.js`, `PEOPLES`; Humans tab, chip `ppl`, off on phones): every language Glottolog places in the
  Americas and Australia, about a hundred named first, drawn from about 1700 only (Glottolog's points are where a language was written
  down, mostly 1700s–1900s, and for some nations moved by force, where they live now); the card says a language is not the whole of a
  nation and a name is not a border; test hook `WorldMap._peoples()`.
  **Wetlands** (`wetlands-data.js`, GLWD v2, `wetlands()` in `engine.js`, unpacked on first use): the reed-tuft marsh of recorded history,
  replacing Natural Earth's 29 outlines; `WorldMap.wetAt(lat, lon)`.
  `data_history.js` holds the empires, kingdoms and beliefs of the last 5,500 years, shown in the
  Humans tab, with trade routes (`TRADE`) and great works (`WORKS`; one with `paths` and `line: 'wall'|'road'` is drawn along its
  course in the map's own symbols: a wall with battlement ticks, a road cased in red-brown). Years there are calendar years
  (negative = BCE); `tOfYear()`/`yearAt()` convert. Empire shapes are hand sketches and the page says
  so; an empire with `stages` has a sketch per date and the map switches between them — it never
  draws a border moving, because nothing here knows where it was in between. Beliefs are described in their
  followers' own terms (“Muslims hold that…”), never judged, and every one gets the same care.
- **The atlas as a book** (Release 14, `docs/PLAN.md`): every moment is a numbered **plate** (`PLATES` in `app.js`, one a period,
  the Age of Mammals one an epoch; `#plateFrame`, the cartouche's `ctPlate` and `ctScale` from `WorldMap.kmPerPx()`, and the engraver's
  line `plateCredit(t)` naming whose evidence drew it); every animal card opens its **entry** (`openEntry`, `#entry`), a spread with the
  animal to scale beside a child of the reader's height (`beforeus.height`, on the device only). A length that is a wingspan is never
  drawn by stretching an outline: it is a measured line. The colophon, **“The making of this atlas”** (`makingHTML()`, `openMaking()`,
  in the same `#entry` spread), says what we value and how the land, life, sources, pictures and checks are made; its counts are read
  live from the data — when a way of working changes, change its chapter too.
- **Icons, not emoji.** `icon_map.js` maps each emoji to a line icon (`EMOJI_ICON`; Lucide 1.70.0 shapes in
  `icons-data.js`, built by `tools/build_icons.mjs`, plus four drawn here) or to a real animal’s silhouette (`EMOJI_SIL`).
  `iconize()` swaps them into rendered text and a MutationObserver keeps doing it; `ico(name)` writes one; the map paints
  them through `WorldMap.setIconPainter(paintIcon)`. Animals without a silhouette are lettered roundels (`monogram()`,
  `monoHTML()`, `mark` on a marker). Unmapped emoji stay; never map a belief’s or a people’s symbol to a stand-in.
- **Paintings** (`tools/paint.py`): AI paintings for the new app (sites, animals, events, the Earth opening), built from the
  data's own briefs, capped, logged. **Every picture is reviewed before it is shown** (`tools/review_art.py`, registry
  `tools/paint/art.json`): a second model checks it item by item against the evidence and the version of the science it
  follows, scores how it works on a viewer, failures are painted again with its objections, and Evan signs off. The app
  leaves out anything that failed, was held or rejected. Rules in `docs/ART.md` › Every picture is checked.
- **The periods as panoramas** (Evan, 2–3 Dec 2026: “equal paintings for each major period … equal rigor … panoramic ultra wide where
  you can expand and explore”): one real place at one moment per period, Cambrian to Quaternary, each from a brief
  (`content/compositions/period-<id>.json`, `kind: "period"`: essence, wings, beats, sources). Same steps for all: `paint.py event-story`
  (two 21:9 cores), `event-fix` on a core, `event-pano` (wings joined at the core's edge only, checked for drift, a hard edge and an
  unchanged core), `event-patch` (a correction in one window of the panorama), `choose-event`, then `beats` (re-run after every choose:
  it overwrites the json), then `review_art.py review`. `pano.core` says where the core lies; the plate (`app/src/Plate.tsx`) opens on a
  16:9 window and widens to the whole strip. People never before 4 Ma (`era_rules`).
  **Every plate has a numbered key** (`content/keys/<id>.json`: name, x, y, text, placed by eye, names only from the brief; small or busy
  areas grouped as “a mix of …”): “◎ Key” shows numbered dots that name themselves on hover or tap, and “In the painting” lists them.
  Re-place the key whenever a painting is chosen again.
  **On the live site** the twelve plates are `periods/` (the header's “The periods, painted”): `tools/build_periods_page.py` writes it from
  `app/src/content/events.json` and `tools/source/periods.html`; re-run it after any plate, key or brief changes.
  **The preflight and the composition gate** (`tools/composition_gate.py`, `docs/ART.md` › Preflight and gate; the preflight holds a
  brief before any paid call: sources, story, sizes, `anatomy`, wings, era words; Evan, 3 Dec: “we need a composition gate to avoid these oversights”): `choose-event`
  refuses a period painting unless its brief gives sizes, the picture has no stamped copies (a free machine check) and, for the
  published one, its review covered copies, bodies and feet, and sizes and did not fail; `GATE_OK="why"` overrides on the record.
  `composition_gate.py --all` lists what is held. All twelve are held now (reviews predate the checklist; Jurassic and White Sands
  briefs need sourced sizes).
- **The drawn globe** (`app/src/Home.tsx`, `#/at/<Ma>`; the new app's home until 8 Dec 2026, when the living globe became the standard view; the atlas's continent and ocean names and every eruption and impact,
  named, tappable for its papers, `content/globe.json`): the old page's map engine moved in whole as one cached script
  (`app/public/engine/worldmap.js`, made by `app/scripts/export-content.mjs` from `tools/source` in the old page's order; its tiles
  are links to `tiles/`), full screen at one moment, the timeline floating on it with every site scene and painted event as a
  thumbnail (`#/at/<Ma>` keeps the time). A site's pin rides its plate; “Step into it” turns the globe, zooms in and opens the site
  (`#/site/<id>/from-globe`, no second opening). Phones open on the globe alone.
- **The living globe** (Evan, 7 Dec 2026: “Why can't we leverage threejs” — “need to look amazing though”; the standard view since 8 Dec;
  `app/src/Globe3D.tsx`, `#/globe3d/<Ma>`, and what an empty address opens; its header links to the classic view, `CLASSIC`, and the drawn globe;
  “Step into it” on a site's card (`enter`) turns to where the site lay, comes down close over it and opens `#/site/<id>/from-globe3d`, whose Back
  returns to the living globe at the site's time; less motion goes straight there; a browser without WebGL 2 gets `noGL`, a page saying so with
  both other views): the Earth at one moment in three.js, 540 Ma to today,
  drawing only the engine's evidence — `WorldMap.globeCells(t)` (the hex map's cells: where each lay on our plates, its height above the
  sea of the moment from the PaleoDEMs, its land-colour class, and the polar caps the map draws: `ICE` in `engine.js`, approximate extents; **the end of the Ordovician's** at its greatest 445.5–444 Ma reaching 40° from the equator on land (its sea ice 44°), over 18 of the 24 stones ice left (a great ice sheet over North Africa, Le Heron & Dowdeswell 2009; it had peaked at 40° from the pole, reaching 14); **the Silurian's** holding at 26–30° through the Llandovery, gone by 431 Ma (Finnegan et al. 2011; Grahn & Caputo 1992: ice in Brazil; it had shrunk to 14° by 436); **the end of the Devonian's** reaching past 60° with sea ice to 52°, 362–358 Ma, over the stones ice left in Brazil, Niger and Bolivia (Isaacson et al. 2008; it had been 14°, reaching none of them); **the Carboniferous's** none
  355–334 Ma (warm, no stones left by ice near the pole in the climate rocks; it had held at 10–14° through 352–340), then the ice age's growing; **the Permian's** follows the climate rocks — the southern cap over the stones
  ice left until about 290 Ma, gone after, when coal covers that ground, and sea ice in the far south standing in for eastern Australia's glaciers until
  260 Ma, Montañez & Poulsen 2013, Fielding et al. 2008; it had 67 of the 188 coal sites of 290–252 Ma under ice at 286 Ma) and `WorldMap.globeLayers(t, w, h, cover)`
  (the land as the map draws it from today's coasts carried on their plates, the ice of the time, and today's landscapes for recorded
  history, each in plate carrée). The map of the time overrules today's coast only where it clearly differs (as `seaPatches` does);
  before 405 Ma the land is the maps' own. Heights drawn 22× taller, everything below the maps' degree a painted grain, the sun placed to show the relief
  (not a time of day), no clouds — all said in “How this globe is made”. **A working model** (Evan: “really functioning model with real
  plates and layers … and materials”): layer switches, gathered under one “Layers” button whose panel says what each shows (names, places,
  life, relief, plates, plate motion, fossil finds, climate rocks, rivers and lakes, ice, sky); the plates are the model's
  blocks (`globeCells().fam`), each tinted, a seam where two meet; motion arrows are each block's next million years (`V`, cm a year);
  fossil finds are `pbSlice(t)` placed where they lay; **climate rocks** (`app/public/data/rocks.json`, exported from `rocks-data.js`; Boucot,
  Chen & Scotese 2013) are map symbols — coal a green square, salt a sand diamond, hot-climate clays a red-earth disc, glacial rubble a white
  triangle — each tied to its plate at the middle of its age (as `warmRocks` does), counted in the legend, and the place card lists those within
  600 km of where the tapped ground lay (`marks().rocks`); **rivers and lakes** (`WorldMap.globeWaters(t, w, h, col, sizes)`, one premultiplied
  plate-carrée texture a moment, laid on the ground in the shader, flat and mirroring the sun): the atlas map's waters with its own fades —
  today's rivers to 3.3 Ma, the shelf rivers when the sea was low, today's lakes since 12,500 years, marshes and salt flats for recorded
  history, the lakes of the past (named on the globe, `marks().lakes`; the place card says what each was, with its papers, `globe.json`
  `lakes`) — each carried on the plate under it (`carryGeo`: a line point by point, an outline whole; nothing moves under 20,000 years;
  `WorldMap._carry` for tests), counted in `marks().waters`; **empires and great cities** for recorded history (`app/public/data/history.json`,
  fetched when the globe first reaches the last 5,700 years, made by `export-content.mjs` from `data_history.js` and `cities-data.js` with
  each one's verified papers): the empires' sketches of the year washed onto the landscapes (`WorldMap.globeRegions(cv, regions)`, the atlas
  map's wash and dashed edge; the Empires switch rebuilds the moment), each named across its land and opening a card whose dates move the
  globe and keep the card (the border jumps from sketch to sketch, never drawn moving); the great cities as the atlas map counts them
  (`WorldMap.citiesAt(list, year)`, the same function its map draws from), the forty biggest as dots, the twelve biggest named, a card with the
  count, which estimate, the records' gaps and the paper; the calendar year beside the period; hooks `marks().empires`, `cities`, `washed`;
  **beliefs, trade routes and great works** (the same `history.json`, from `data_history.js` `BELIEFS`, `TRADE`, `WORKS` with their papers): each
  belief a ring where it began, its card in its followers' own terms (“Christians hold that…”) with a year for each place it reached (a tap moves the globe, the card stays),
  and while the card is open a dashed violet line to each place reached by the year, named with the year; each trade route named at its middle and
  drawn dashed in its colour through its main stops; each great work a small square, and a wall (dark, battlement ticks) or a road (cased pale and
  red-brown) along its course. The lines are an SVG layer over the canvas (`placeLines`, recomputed after every frame from points lifted onto the
  land, hidden on the far side), so they stay sharp and cross the seas; a name whose right side is taken goes to the left of its dot (`flip`).
  Hooks `marks().beliefs`, `routes`, `works`, `spread`, `lines`;
  **The Earth, then** (`app/src/GlobeThen.tsx`; Evan, 17 Dec 2026, sending a screenshot of an app that says its moment in a headline, a sentence
  and three figures: “consider some features Google earth has or even apps like this one … We are getting on the right track”; it took the place of
  the climate line and its card): one line under the period, the lede (`ledeOf`, at most `LEDE_MAX` 20 words; `.g3-ledebox` › `button.g3-lede`),
  made from fixed templates, each clause only when its data exists: the shape of the land (`landAt`: the names `globe.json` `labels` letters on the
  globe at that age; “drawn flat” before 540 Ma; in the Ice Age the sea's fall instead, `seaOf`), warmth against today (`warmthOf` on `tempAt`: the
  `climate` curve from `data_climate.js`, Scotese et al. 2021; in the Ice Age from the sea level, as `globalTemp` in `app.js`; none before 540 Ma),
  the ice **as the map draws it** (`iceOf` on `W.iceReach(t)`, a read-only accessor in `engine.js`: how far the table `ICE`'s caps and sea ice, and
  the records' great sheets of a million km² or more, reach from each pole; “the map draws no ice caps”, never “there was no ice”; “great” from 10°
  past today's), and the eruption or impact of the moment (`eventAt`, `globe.json` `sparks`). Before `W.MAXT` it says no one knows where the land
  was (the words on the Earth, `.g3-banner`, then say what is drawn, “The globe shows only the sea”, and ride on the Earth's middle, `--g3-cx`,
  `--g3-cy` and `--g3-bw` from `size()`, so a phone's card never lies across them); at Today it says what this is and to drag the timeline. Over 20 words the least news goes first (`tries`). The line follows the time as it
  moves; a tap opens the card of the moment built (`ThenCard`, `thenIn`): an eyebrow (period · time in words) and a serif headline; a paragraph
  (`paraOf`, at most `PARA_MAX` 60 words) whose bold values are buttons (`.th-v`, `data-opens`) to the “?” part that says how each is known, to the
  eruption's own card, or to the ancestor's stand-in; one clause from the reader's town when one is set (`townSay`: its latitude then, land, sea or
  under the ice); at most three figures between hairlines (`figsOf`: warmth; the sea level in the last 3.6 Myr, else the share of the continents
  under the sea, `W.seaShare`; how far the map's ice reaches), each a numeral, a line that says what it means with its caveat, and today's beside
  it (but no share of today's beside a past map's share of the continents under the sea: today's sea floor is measured and an older one worked
  out, and the maps' own step from today to 5 Ma, 25% to 19%, is bigger than the sea's; the small print gives today's number with that reason) — never a count of the atlas's own cards; **Already here · Not yet · Gone** (`stageOf`: the nearest three, two and two of `globe.json`
  `firsts`, each with its distance in time, a name opening its oldest evidence and paper); and the curve (`TempChart`) under a sentence counted from
  it (`readTemp`, `tempRank`: “warmer than about 9 in 10 moments of the last 540 million years”), with the papers of `m:climate`, `m:sealevel` and
  `m:seas`. No AI and no chance: the same moment gives the same words. `open=then` in a shared link; a line in “Take me to…”; “?” parts `then`
  and `climate`. **Your ancestor, then** (the classic page's `YOU_LINE`, `tools/source/data_you.js`, exported by `export-content.mjs` as
  `globe.json` `you`: spans that cover 4,567 Ma to today with no gap, each with its words, the `life.json` id of its stand-in and the `j:you`
  papers; the build stops on a gap or a stand-in with no card): `youAt(t)` (at a shared edge the older span holds) closes the paragraph and leads
  “Life then” as a pinned first row (`YouRow`, `.lf-you`; the list's count sentence is shorter to make its room): the span's words, an outline, and
  “Shown: X, a close cousin, not the ancestor itself. It lived …” (`shownWords`); a tap opens the stand-in's card at the reader's moment
  (`openLife(x, true, true)`, `YouNote`), which offers “Take me to its time” when it lived at another; the three spans before 600 Ma have no card,
  words only; human-family stand-ins keep their emoji or monogram. Hooks `then(t?)` (the lede, paragraph, bold values, figures, stage, the curve's
  sentence, the reader's line and the raw numbers: check.cjs works each out again at twelve fixed moments and every plate, `thenWant`, and hands
  every rendered sentence to `tools/eyeroll.mjs` `read()`), `clim()`;
  ▶ runs the plates towards today; a tap opens the place card (where it lay and lies
  today, height and source, plate block, speed and heading, finds; open ocean says the deep floor is not on the plates); water, sand,
  forest, rock and ice each take the light their own way. **Names and places** (HTML over the canvas, placed after every frame,
  `setMarks`/`placeMarks`): the continents and oceans of each age from `content/globe.json` (as the home's map), the painted places
  (the site scenes and the period paintings with an `at`, within 10% of their age) and every eruption and impact during its span, each
  attached to its plate with `W.attach` and carried with `W.locate`; a place's card opens its painting, a spark's names its papers. A
  moment with `aim` turns to its event (the asteroid to Chicxulub). **Where was my town?** (`setTown`, the towns of `app.js` CITIES exported into
  `globe.json`): a place of today attached at 540 Ma and located every million years, a pin where it lay; the path is worked out, not drawn
  (Evan, 10 Dec 2026: a dotted line across the globe with a label every 100 Myr was “way too messy”); the card gives where it lay, the ground
  there then, and how far the plate has carried it since (the path's steps added up); any tapped
  place can be followed (“Follow this ground”), named by the nearest town on the list (`groundName`: “Ground near Calgary”, else its latitude and
  longitude; a pin saved as “This ground” is renamed so, `savedTown`; Evan, 15 Dec 2026, found a forgotten pin reading as his town “in India”);
  the place card's “today this ground is at …” adds “(near X)”, and says no more than the distance allows (`nearTown`: “at X” under 30 km,
  “near X” under `NEAR_KM` 150, else “about N km from X” to the nearest 50, to 800 km; 430 km away had read “near Madrid”); “Use where I am” (`askHere`, the browser's location rounded to 0.01°, “My place
  (near X)”, said to stay on the device); remembered on the device (`beforeus.globe3d.town`). Hooks `marks().town`, `landPoint()`.
  **Take me to…** (`app/src/GlobeFind.tsx`; Evan, 15 Dec 2026: “Search and shareable links”; the magnifier in the header, in the tools row on a
  phone, or “/”): one box over the moments (its first offers, the time panel no longer holds them), the periods, the paintings, the eruptions
  and impacts, the towns, every animal card, the empires and beliefs (recorded history is fetched when the box opens), and **the firsts and
  lasts** of `content/eras.json` (“first flowers”, “last trilobites”: exported into `globe.json` `firsts` with their verified papers; the build
  stops if one is missing; a card says it is the oldest evidence found so far, and that the date moves only with a new paper). Typed words must
  each begin a word of the name (accents and plurals folded, `fold`/`score`); ↑/↓/Enter/Escape. A result goes to its time (`goTo`), turns the
  globe to it (`aim`: after the moment is built, `aimNext`) and opens its card; a time alone keeps what is open.
  **A shared link** (the arrow beside the title: the phone's own share sheet, else copied, `share()`): `#/globe3d/<Ma>?v=<lat>,<lon>,<dist>&town=
  <name>,<lat>,<lon>&open=<kind>:<id>` (place, spark by name, fact, empire, belief, town, life; `open=then` alone for “The Earth, then”), read once (`readShare`) when the first moment is
  built and the cards it names can be found, or on a hash change in an open tab; its town is shown, never kept on the device. **A pin from “Use
  where I am” is never sent as it is**: the nearest town on the list within 100 km stands in, or “a place near X” rounded to half a degree.
  **How sure are we?** (`app/src/GlobeSure.tsx`, a button in the tools row; `docs/PLAN.md` 14 Dec idea 1, built 15 Dec 2026): the paintings'
  evidence slider for the globe, with the same three stops. Over 0 → 1 what is painted fades (`uPaint`: the grain's octaves, the coasts' and belts'
  uneven reading, the patches, the chop; `uDome`: the ice sheets' painted height; `uOct` 0 at the end, as `octaves(0)`); over 1 → 2 what is worked out
  from clues goes to pencil (`uPencil`: the land warm paper shaded by its relief against flat ground's light, with a faint tone from its colours; the sea a
  cooler paper, its waterlines and the coast's ink kept as pencil lines), except what was measured (`satW`, today's land as satellites saw it, so today
  stays in colour); from the first touch of pencil the fossil finds (inked, normal blending, `uInk`) and the climate rocks are drawn whatever their
  switches, their counts in its words (`sureWords`; before 540 Ma, all the land in pencil, no finds placed); a phone leaves out the legend that brings
  (`.g3-legend.bylens`). A link carries it (`sure=`); closing the bar puts the whole globe back. Hooks `lens()`, `probe().chroma`.
  **Beneath the ground** (`app/src/GlobeInside.tsx`; Evan, 15 Dec 2026: “We need to cue up the layers underneath. How the crust is like a shell”;
  a layer switch, “Beneath the ground”, off by default, and a line in Take me to…): a corner of the Earth is cut away towards the reader, as a
  geologist's block diagram is cut, and the layers show on its three faces. The cut is camera-relative (`cutFrame(f, r, u, CUT_AIM)`, upper right
  of the disc, three planes `U.uN` set every frame); everything in it is left out (`CUT` GLSL: the ground, the range, finds, rocks and arrows; the
  names and lines by `cutIn`). The faces are a mesh of their own (`FACE_VS`/`FACE_FS`, three fans), so the ground's shader spends no texture unit;
  each pixel works out its true depth and its layer: the crust a sketch from the heights of the moment (`mohoAt`: ~7 km below the sea floor
  in the deep ocean, 35 km under land at sea level with a root 5× the land's height, Airy 1855, at most 75; before 540 Ma, PREM's 24.4), the rest
  PREM's average Earth (Dziewonski & Anderson 1981: the lid of the plates to 80 km, 400 and 670, the core at 2,891, the inner core at 5,149.5),
  inked at each boundary; the colours are a key, said so. Each layer is named along the most level run of its band on a face that is seen, never
  over another name or a panel (a layer with no room goes unnamed). A slider from true scale (the crust a line a pixel or two thick, “thinner than the
  shell” of an egg; the card counts its pixels, `crustPx`) to “stretched to see” (knots `KT` → `KS`: the crust and plates several times thicker,
  the mantle a little thinner, the core true; `drawnOf`/`trueOf`; the card says how many times). The **inner core by age** (`innerAt`): drawn from
  540 Ma, hatched with a dashed edge 540–1,500 Ma where Biggin et al. 2015 and Bono et al. 2019 disagree, not drawn before. Cracks where the plates
  meet only with the Plates layer on (the model's blocks are many and small). A tap on a face names its layer in the card (`insideHere`, the
  three planes intersected in `pickAt`); the card lists the layers, each with depth, state and how we know (papers `m:inside`, exported as
  `globe.json` `inside`), and who found the boundaries (Mohorovičić 1909, Oldham 1906, Gutenberg 1914, Jeffreys 1926, Lehmann 1936: the
  originals not in Crossref are named without links); the deepest hole, about 12 km (Kozlovsky 1984). Under “How sure are we?” it is all pencil
  (`uPencil`; `sureWords` says so), the measured view too, its lines kept in graphite: it is worked out from waves, not seen.
  **Today, as measured** (Evan, 16 Dec 2026: “The layers need a much richer generated result … cutting edge principles and methods”): for the
  last 2 Myr, fading out by 10 Ma (`tomoWeight`), the mantle is coloured by S40RTS (Ritsema et al. 2011; `tiles/inside/mantle.bin`, 251 kB, from
  `tools/build_mantle.py`, which evaluates the model's degree-40 spherical harmonics and 21 radial splines as ASPECT's reader does, on a 2° grid
  at 41 depths; a `Data3DTexture`, `uMantle`, read in `FACE_FS`): how much faster or slower than average for its depth earthquake waves cross the
  rock, in Crameri's vik (Crameri et al. 2020; `VIK`, its darkest tenth left out at both ends, `VIK_END`), one scale for the whole mantle
  darkest at 1½% (`TOMO_RANGE`; the deep mantle differs by under 1%), lines every ½% and darker every 1%, thinned where they crowd. The crust's
  own layers (sediments, upper, middle, lower) and the plates' floor are LITHO1.0's (Pasyanos et al. 2014; `tiles/inside/litho.bin`, 185 kB,
  from `tools/build_litho.py`, 1° grid; `uLitho`, `uLid`); before, PREM and the `mohoAt` sketch, and the card and “?” say which. The two great
  slow masses at the mantle's floor (under Africa and the Pacific, Garnero et al. 2016) and sinking slabs (van der Meer et al. 2018) are named
  where a face shows them (`MASS`, set outward of their place so no name lies on the core); a ruler of true km runs along the cut's most upright
  edge (`uRulF`/`uRulE` ticks in the shader, `RUL` numbers placed beside them, the small ones only where they have room) at any stretch. The
  faces are lit as a cut block: ambient occlusion in the inner corner and under the rim, the cores a little brighter, a painted grain (`uPaint`)
  — the card says the light and the grain are painted. A tap on a face gives its part (`partAt`, `insideHere`) and, today, the speed there in
  words (`hereWords`: “1.1% slower than the average for its depth: likely warmer…”), the Moho and the plate's depth above it, with papers
  (`.g3-here`). The data load when the layer first turns on (`insideLoad`, inflated with `DecompressionStream`). Names in the cut keep off the
  panels by the extent of their words (`uiBoxes`: the title's column by its text, not its full-width boxes, which had pushed “Upper mantle” off).
  Hooks `inside(id)` (on, cut, stretch, picked layer, `crustPx`, layers named, the inner core, a layer's middle on the screen, `face`, `tomo`
  {loaded, litho, w}, `masses` with their screen points, `ruler`), `insideAt(face, angle, depth)` (a point of a face: screen place, lat/lon,
  part, dVs), `cutAim(a)`, `pixel(x, y)`.
  **A “?” beside each thing it explains** (Evan, 15 Dec 2026: “break out the how this globe is made”): “How this globe is made” is cut into its
  parts (`app/src/GlobeHow.tsx`: `howParas`, `HowId`, `HOW_TITLE`, the button `Q`), and each part opens from the “?” beside what it explains —
  every layer switch (`LAYER_HOW`), the climate line, the timeline bar, the life list, the legend, the town, and each line of the place card,
  which adds “How it is drawn” (its colours a sketch or as satellites saw them, the coast, the ice, the painted grain). A part hides the other
  cards until it closes (`.g3-right.howing`) and links to the whole, which the “How this globe is made” button still opens.
  **The timeline bar** (`app/src/TimeScrub.tsx`; Evan, 14 Dec 2026: “the slider for the timeline is still kind of not intuitive … best in class”;
  the standard, the zooming dial one tap away, `beforeus.globe3d.timebar`): all 4,567 Myr always on one bar, scrubbed like a video. The periods
  are its chapters (the eons before the Cambrian); it is **stretched, and says so**: each great stretch has its share (`PIECES`: Precambrian 12%,
  Paleozoic 19%, Mesozoic 24.5%, Age of Mammals 16.5%, Ice Age 14%, Holocene 14%), even inside it, the Ice Age's log so the last 100,000 years can
  be found; `uOf`/`tOf` convert; “True scale” (`beforeus.globe3d.truescale`, in the bar's “?” with the zooming dial, so the panel is three rows:
  ▶, the bar and its “?”; the chapters, named only where they fit, `names`, measured as the browser draws them, `textW`, a name stepping aside up to 6 px to fit, still covering the middle of its stretch; one row of buttons) morphs it to one scale and says how thin the last
  parts are, with a way back under it. A hand
  grabs the handle (or moves it there) and moves it by its own motion, slower the higher it slides above the bar (`SPEEDS`: a half, a quarter, a
  tenth); letting go at full speed within a few pixels of a painting, eruption or impact settles on it; a bubble names the moment, its period, the
  hour of Earth's history as one day (`dayClock`) and the painting near it (`painted/thumbs/`, from `tools/build_thumbs.py`; check.cjs holds each
  under 40 kB); what has not happened yet is dimmed; keys: ←/→, Shift for fine, Page Up/Down a chapter, Home/End.
  **The names under the bar zoom it** (Evan, 16 Dec 2026, of the classic view's range chips: “select the different periods to quickly change the
  range of the slider? That's convenient”): each is a button (`.ts-name`); a tap makes the bar that stretch (`path`, the zoom's levels; `partsOf`:
  all of time → the six stretches → the Precambrian's eons, the Proterozoic's eras, the Paleozoic's and Mesozoic's periods, the Age of Mammals'
  epochs, the Ice Age's and the Holocene's ages → a period's epochs, from `content/timescale.json`, the classic's `DIVS` exported, ICS 2024,
  Cohen et al. 2013 cited in the bar's “?”); the zoom is a window on the same stretched bar (`uIn`/`tIn`), so it glides (the morph) and nothing
  jumps; “‹” (`.ts-up`, its words where they leave every name room) goes back up, as does Escape; the moment stays if it lies inside, else goes
  to the middle; moved outside by any other way, the bar zooms out until it fits; the true-scale bar is never zoomed; keys work inside a zoom.
  **The time dial** (`app/src/TimeDial.tsx`; Evan: “a full time scale slider … a zooming dial … ui elite”): a canvas ruler of all 4,567 Myr
  under a needle — eons, eras, periods, the epochs of the Age of Mammals; paintings, eruptions and impacts marked, and the chosen animal's
  life as a green bar; drag (with momentum), wheel, pinch or −/+ to zoom, tap a band to fit it, keyboard too; veils name what the globe cannot
  draw (“the land without its heights” 540–1800 Ma, “no map of the land” before). The moments are the first offers of “Take me to…” and nowhere
  else (their list beside the title on a tall wide screen came out with “The Earth, then”, 17 Dec 2026: it repeated the bar's marks). **All of Earth's history**:
  before 540 Ma `buildDeep` draws the plate model's land flat and bare with the caps of the time (`WorldMap.globeDeep`; the Snowball Earths
  whole, two caps overlapping at the equator); before 1,800 Ma only the sea and a banner; before 4,380 Ma dark rock. A new
  `#/globe3d/<Ma>` address moves the time. **Textures**: heights, colours and the coast mask are read with a cubic B-spline (`smoothTex`, no
  creases or stair-stepped coasts); canvas layers are mipmapped (`fine()`, read with `textureGrad` and wrapped derivatives, so no seam at the
  date line); today's landscapes softened (`soften`); for the last 2 Myr today's ridges and valleys come from Natural Earth's shaded relief made
  as the map's terrain tiles are (`app/public/earth/today-relief-8192.jpg`, 4096 on a phone, `reliefTex`, faded out by 2 Ma, `relief()` hook;
  under it the maps' one-degree slope is eased, or it lays a broad shadow along each range). **Today as satellites see it** (Evan, 9 Dec 2026:
  “Work backwards they all need work it's not cutting edge on executiiin and function and visuals yet”): NASA's Blue Marble: Next Generation
  (a summer month of 2004, clouds out; `today-color-5400.jpg`, 4096 on a phone, both from `tools/build_globe_today.py`) gives the land its
  colours for the last 100–300 years only (`satWeight`; its water and blurred coast are left out, so the climate's colour stays where its coast
  and ours differ) and shades the ocean floor's shape into the sea for the last 100,000 years (`bathWeight`: its sea against its own mean over
  about a degree); a sea the maps give no depth (the Caspian: their height there is its surface) is an even middle blue (`unk`: where the maps' height is above the sea's but today's coast says water, 12–40 km and more from the shore by the coast's own distance field, a blue a little past the palette's middle; a slope test had turned it off over the whole Caspian, drawn the palest water on the screen, found by the geography eval; check.cjs holds it between the Sea of Azov's and the deep Black Sea's). Hooks `sat()`,
  `landAt(lat, lon)`. **The Ice Age's ice sheets have a height, painted and said so** (`iceDomes`): the records give where the ice lay, not its thickness, so each sheet not still there today takes Nye 1951's profile (a body of ice mostly made of today's own ice, `ICE0A`, keeps the maps' heights whatever its size, so today no ice is painted; inside a bigger Ice Age sheet only today's great sheets, Greenland and Antarctica, over 300,000 km², keep them, `ICE0`, and small caps such as Svalbard's are domed over), 3.3 √x m at x m from its edge (eased in over 200 km), over its bed smoothed across a few hundred km, the surface then rounded among the ice's own points (else the Great Lakes' basins show as blue hollows and the divides as creases); the thickness above the maps' height rides in the heights' fourth channel (`heightTex(hd, th)`, the shader's `gIce`; with the Ice layer off the ground is its bed); deep water not joined to the Southern Ocean under the ice is a hole in the land and is covered; the open sea's floor under the ice (the Barents Sea, its troughs) carries the dome wherever the ice is thicker than 1.12 × the water's depth at the sea level of the moment, and nearer the edge it floats, flat; within 150 km of the edge the dome keeps its own profile (rounded there, the outermost points stood as a stepped wall); rivers are left off the ice. **The ice's edge is a line** (`ICE_A`, the canvas alpha where the shader draws it on average): read with `smoothLod` (a B-spline at half a degree, so the ice maps' grid shows no steps), cut at about 0.43 of the ice canvas's alpha with a little noise (between two ice maps it moves across in lobes), widened over the dry sea floor beside it (`gDry`, so no bare step between ice and sea), and wherever the dome stands; the slope's shading is eased on the domes. **The seams of a squeezed range** (`fillSeams`): the plate model carries today's ground on rigid blocks, so going back in time the blocks part where a range has been squeezed shorter since (Tibet), leaving grid points no cell reaches, which drew as trenches of deep ocean; a gap no wider than 6° with high ground both sides (average over 500 m) and no sea of the time between, whose two sides close on each other on the way to today (`V`, the plates' own motion; a young sea's sides draw apart, so the Gulf of Aden stays sea), takes the heights and colours either side; a tap there says so (`cell -4`); hook `seams()` (`n`, `at`; with a point, its height). The page says so under “Where the land was”. **The land's colours follow their own age** (Dec 2026: the app's copy of the engine had no temperature curve, so every age took today's
  cold belts and the Jurassic poles were tundra; `export-content.mjs` now bundles `data_climate.js` and `rocks-data.js`): `hxState`'s sketch moves
  with `TEMP_MA` (`biomeOf`), leans towards the **climate rocks of the age** within ~400 km on today's globe (`ROCKS`, Boucot et al. 2013: coal and
  bauxite push it wetter, salt and desert crusts drier, ±0.5 × reach, pushed not set so no rings, and salt cancels the wet tropics; glacial rubble
  makes `tundra` only where it lies nearer than coal, and coal in the cold is `boreal`, never `tundra` (peat under forest, the Glossopteris swamps); in the coal-forest age (`Bm.lush`, 360–300 Ma)
  the low ground beside coal is `swamp` (`rainforest` above 300 m), where it had mostly been plain `forest`; `HX.RK`; across the ages salt sits on rainforest or swamp at under 2% of its cells, coal on desert likewise, where salt had been 22%),
  is dry far from the sea even in the tropics **in the age of Pangaea** (`Bm.mega`, 1 from 260 to 200 Ma, eased over 280–260 and 200–180; the wet
  belt only within a few hundred km of the sea, `wetT`; Kutzbach & Gallimore 1989: dry everywhere but the eastern coasts, the tropical western coast
  and beyond 40°; the classic map's shader does the same, `uB2.w`), and draws **no forest
  before the oldest fossil forest** (`TREES_MA` 385, = `content/eras.json` `trees`; low growth `moss` where wet and below `UPLAND` 800 m, `bare`
  elsewhere, and cold ground `tundra` only beside the stones ice left, and only while the age has ice (`iceAge`: the sketch's cold rule had come in
  only where the greening passed its threshold, so 14% of the land flicked to tundra at 430 Ma; and the end-Ordovician stones, 470–444 Ma, had made
  it from 470); the first land plants (`LANDPLANTS_MA` 470, = `content/eras.json` `landplants`, Rubinstein et al. 2010) spread over the wet coasts
  in patches over 30 Myr (`first`, the noise `N2`; it had been bare to about 458, then half the land low green within a few million years); dry
  land with no plants (where the sketch would put scrub or desert, `d` > 0.38), and dry Devonian ground the forest has not reached, is `desert`, sand
  (it had all been `bare`, and nearly all the salt on land lay on it);
  check.cjs holds both dates equal to the guardrails), then **the forest climbs from the shore** (Algeo & Scheckler 1998: only the seed plants, at the end of
  the Devonian, left the wet lowlands): its upper edge `HF` rises from the sea at 385 Ma to about 1,300 m at `SEEDS_MA` 359, slowly at first (over
  half the land by 375), dry ground's scrub 400 m behind it, a sketch of the pace; it had been moss to 385 and forest everywhere the next million years. **Trees stop with height** (`treeline`, `highGround`; Körner & Paulsen 2004, a rule of thumb said so on the page): ~4,000 m to
  25°, falling to the sea at ~70° today; ~160 m a degree of the world's warmth near the equator, rising to 2.5× at the poles (`POLAR`; polar
  amplification, Holland & Bitz 2003), so in the warm ages lowland forest reaches the poles (Spicer & Chapman 1990; Rees et al. 2004), and the
  sketch's class gives way to `alpine`, then `rock` 900 m higher; cells within 10° of a pole are spread by their true distance all the way round
  (else the pole drew as a hole of deep sea), and only the rows within 2° are eased to one value; the sketch's colours are blended (`spreadColour`, premultiplied, so a coast keeps its land's colour); the drawn
  slope is capped at about 35° (`inversesqrt` on `g`: a great range's front faced away from the sun as a black wall); hook `ground(lat, lon)`
  (height and colour). **The Ice Age's plants** (Ray & Adams 2001) are drawn with each class first stroked wider underneath, so where they have open water or ice that the ice records here do not (West Siberia) the land takes the plants around it, not today's forest. Their polar and alpine desert is drawn stony grey-tan on the globe (`TONE_OWN`; near-white on their map, it read as the ice beside it, so the ice's edge was lost over England, Germany and Alaska). Hook `ice()` (`max`, `america`, `europe`; with a point, its thickness and height). **The Caspian** was land in the plate data (three blocks overlap across it, so no one block's hole could show):
  `tools/cut_plate_seas.py` cuts Natural Earth's great enclosed seas out of today's pieces (run after `encode_plates.mjs`; idempotent; the
  families do not change, so the seas and terrain stay valid). **Below the maps' one degree everything is painted,
  and said so** (Evan, 9 Dec 2026: “the textures and detail needs major work through the time periods the lack of detail is pretty bad”): the
  ground's shader adds a fractal grain (`OCT` octaves, 5 on a phone, `OCT_PHONE`; each turned against the last so the noise grid never shows;
  an octave only once it is bigger than about two pixels, `top` from `fwidth`, so a far view adds less and never flickers), shaped by the
  evidence — strong where the maps put mountains or steep ground (`mtn`, `rough` from the slope), faint on their plains, worn down where
  already steep; the colours' grain follows the sketch's belts (forest clumps, sand drifts, rock on steep slopes, the belts' borders read a
  little unevenly, `uvC`); the shallow sea floor gets banks and channels (`shoal`) and the shelf edge a few km wide, not a blur; where only
  the maps of the time draw the coast (before 405 Ma, `uMask` 0) the heights are read unevenly (`uvE`) and the grain moves the shoreline,
  so it has bays, headlands and islets, and so does a coast after 405 Ma where the map of the time overrules today's (`landOf`'s `mc`, how much
  the maps are in charge there, nil within about half a degree of today's coast; the grain moves the heights by as much as their own slope, so a
  flat plain just above the sea gets no puddles; `fillColour` gives open-sea points the nearest land's colour, so a raised islet is not tan; a
  bay the grain cut, and the strip at the foot of a coast's slope, are never the even blue of `unk`), while today's coasts carried on their plates
  (the mask) are never moved (hook `landMask()`: a frame drawn as the ground's own land and sea, `uLandOut`, every fourth pixel, compared with `octaves(0)`); every coast is then made a
  line at any distance (`fwidth` threshold) with a faint surf line. Masks and ice are read from the canvases' alpha (their colour,
  unpremultiplied, is a staircase). “How this globe is made” says all of it (“Everything smaller than the maps’ one degree… is painted, not a
  map”). **Belts meet in patches** (`crisp` in the ground's shader): the sketch's colours shaded into each other over a degree or more, a blur up
  close; where the colours round a point (four smooth reads 0.75° away) differ, it takes the darker or lighter of them, whichever its brightness lies
  nearer past a turned noise (`MB`, so no grid shows), never sharper than about a pixel (a far view unchanged), only with octaves on; costs ~14% of a
  software frame. Hooks `grain()` (fine detail in the middle of a frame), `belts()` (the share of the land pixels midway between their darkest and
  lightest in a window round the ground in view, read from the ground's own colour before light, `uLandOut` 2), `patches(k)` (1 as drawn, 0 off,
  2 the patches on the maps' own colours with no grain: the check compares that with `octaves(0)`, since the painted grain moves the share
  either way from one window to the next; over Newark 215 Ma 0.082 against 0.113), `octaves(k)` (0: the maps alone), `landLL()`. **Light, worked out as light** (Evan, 9 Dec: “beautiful high quality not
  muddy”): the colours are chosen as they look, turned into light (`pow 2.2`), lit by the sun (wrapped a little round slopes) and the blue
  sky's fill, the sea mirroring the sky by Fresnel, only a faint sheen of sun far off and a sharp glitter only once the chop shows, then
  finished by a filmic curve (ACES, Narkowicz) and the screen's curve. Never add light after the curve, and never brighten a colour to
  make it read: lighten it in the palette (`LOOK`) or the sea's colours. **Drawn as the atlas draws** (Evan, 13 Dec 2026, from a phone: “when you
  take it as a whole, it doesn't even stand a candle to the older style”; the older views won on an even light, crisp inked coasts, waterlines,
  pale shelves and a calm steel-blue sea): the coast is the atlas map's own, `W.globeCoast(t, w, h)` (its `draw()`'s composition — today's coasts
  carried, the seams, `sea.LC`/`LP` less `SP`, or before 405 Ma `lp` less `sea.M` plus `sea.L` — traced in plate carrée by swapping `proj`), one
  opaque canvas, one texture unit: red the land, blue where the map of the time is in charge (`atlas`; only there the grain moves the coast,
  `uCell` 0), green the distance to the coast for the waterlines (`waterDist`: an exact separable distance transform on a 2,048 grid, 1,024 on a
  phone, east–west steps shrunk by latitude, stored as √(d / `WL_MAX`), 480 km; in the Ice Age the dry shelf counts as land). The shader draws the
  atlas map's six waterlines (`WLD`/`WLA`, the same CSS pixels from the coast and inks as `WL` in `engine.js`, `uDpr`), a pale glow and a fine dark
  ink line on the coast (from the field when far, the mask's own edge when close). **The light comes from just over the viewer's shoulder**
  (`uSun`, about 30° off the line of sight, so no night side) and the relief is shaded by a second light from the upper left (`uRelL`), as a
  printed map is, whichever way the globe turns; the sea is the atlas's steel blue, pale over the shelves. Hooks `coast(lat, lon)` (`atlas`,
  `wlKm`, `km`), `light()` (the disc's 3 × 3 mean brightness, its box). **The sea at times** (16 Dec 2026, found by the geography eval:
  Borealopelta, found in sea rocks, and the Gogo reef stood on dry land): the land the sea covered when it rose highest (Kocsis & Scotese 2021)
  and the soft spots where sea creatures' own fossils show a sea both maps leave dry, as the atlas map draws them — a watery wash and rows of
  little ripples, a pixel or so wide at any distance (`ripples`: two sizes a power of two apart, weighed by how near each is to the atlas
  map's 15 × 10 px tile, on the ground's own degrees so they stay on the land as it turns; not on the ice; in pencil under the lens). The engine
  draws it (`globeCoast`'s `.reach`, its `fossilAt(t, true)` spots stretched east–west by 1 / cos latitude); the globe takes `REACH_A` of the
  coast canvas's alpha away there, after the waterlines, so no texture unit is spent (`uRch0/1`). The place card says so (“The sea at
  times”, with the digs and kinds where fossils show it), and so does its “?” (`reach`). Hooks `reach(lat, lon)`, `landMask(true)` ('r').
  **On a phone** nothing over the globe has a `backdrop-filter` (iOS Safari
  can paint ghosts where a blur sits over WebGL: Evan's screenshot showed a red swirl), the time panel is hidden with `visibility` under a card,
  and under 600 px the title and controls are compact, so the Earth is most of the width (about 340 px on a 430 × 740 screen, from 250).
  **Taste and presentation** (Evan, 15 Dec 2026: “I want the taste and presentation to be improved”; nothing removed, arranged better): the other
  views are quiet words beside the search (`.g3-alt`), the tools under the timeline one set (`.g3-tool`: an icon, a word, a quiet count `.g3-ct`, no
  badges), on a phone one row of six with a word under each icon; **the names are thinned by how big the Earth is on the screen** (`globeR`, its
  radius in px; `wantsName` in `placeMarks`): land, seas, paintings, sparks and the town always; faiths and trade routes from 260 px, the four
  biggest cities and the three best-known animals below 240–260 px, the rest above; a name with no room, or that would run off the screen, steps back
  to its dot (`.bare`, or `named` off for life and cities; each mark measured with and without its name, `m.dw`), and a touch names it; so does
  a dot near the rim (`facing` under 0.5; the town, the chosen animal and the eruptions and impacts keep theirs, rule 5: lettered there a name ran from its place across another
  land, “Haudenosaunee Confederacy” over the North Atlantic, or hung off the Earth); `marks().where` gives each land and sea name's place; hooks
  `marks().named`, `marks().R`, `fitDist()`. The moments are dated, the timeline's marks quiet (`.ts-mk.on` in the handle's stretch), a card's
  facts read down the card (`dl` as a block), the sky's rim a soft haze (`ATMO_R` 1.075). A name's halo is a cartographer's (a tight dark outline at the letters' edges,
  stacked shadows, then the soft glow) and a name fades in over a narrow band at the rim (`facing` 0.15–0.23), so it is readable or not there.
  **Ready to share** (16 Dec 2026, climbed against the share eval, `tools/look/share.mjs`): the first screen says what this is (`INTRO`) and what
  to try first (`HINT`; at Today `HINT_NOW`, since Today's own line already says to drag the timeline) in one pill above the time panel
  (`.g3-hint`), gone at the first touch, key or wheel (`fresh`); the header holds the title, the period and the moment's line and no other prose
  (since “The Earth, then”, 17 Dec 2026: a phone's header never stacks three paragraphs, and a link to another moment still says what this is). The Layers panel opens on eight (`LAYER_MAIN`), the rest under “More layers”, the moment's own first. The
  place card leads with a sentence (`placeLead`: land or sea, its height, how far from the equator, where that ground is today) and gives the
  plate's speed in cm a year (no comparison: one from memory, a fingernail's growth, came out, rule 3); its “?”s are quieter. A phone's card is up to about half the screen and the Earth moves up into the room above it,
  never under the title (`size()`, `under`; a card that grows moves it again, `roCard`); with a card open the moment's line steps aside
  (on a phone, and on a screen 601–1,199 px wide, where its words would lie on the Earth beside the card). Ages are
  words, never MYA or Myr (`livedWords`, `short` in `GlobeLife.tsx`); no text a reader needs is under 12 px; on touch every pin and “?” has a
  44 px hit area (`button.g3-mk::before`, `.g3-q::after`).
  **The blind judges' phone list** (20 Dec 2026; four judges shown the 16 Dec live site and the branch unlabelled, their faults fixed one by one,
  each with its check in check.cjs's “THE JUDGES' PHONE LIST” block): the life list's rows give each animal's dates whole on a line of their own
  (`.lf-when`) under a key for the strip (`.lf-axis.keyed`, `.lf-key`), and a card with more below fades at its foot (`[data-more]::after`, on
  `.g3-info` and `.g3-how`; no hover styles on touch); with a card open on a phone the Earth's top, **its sky's haze too**, stays below the
  title's last line (`size()`: `rpx * ATMO_R`); **a “?” part says which line it explains** (`saidBy(b)` in `GlobeHow.tsx`: the words of the line
  the “?” sits on, without small print and buttons, one phrase per “?” where a line has several, none for a heading, at most 140 letters;
  `Q`'s `onOpen(id, said)`, shown as `.g3-asked`: “This explains: …”), and the parts say “the classic view’s map”, never “the atlas map’s”;
  **no land's or sea's name hangs off the Earth** (`onDisc` in `placeMarks`: a name whose box would cross the disc's edge is moved in along its
  own line, and hidden only when it could no longer lie across its own point; in the full pass and the carried one; measured on a desktop over
  24 views each: 13 of 35 names off the disc at 150 Ma, 33 of 96 at 66 Ma, 40 of 105 today, then none); **a phone's landing** holds no “Classic
  view | The drawn globe” (the two older views are the first lines of “How this globe is made”, `.g3-otherviews`, on every screen; a wide
  screen keeps the quiet words in the header too) and no bare numbers beside the tools (`.g3-ct` hidden under 600 px; the Life and Layers
  buttons say their counts in `aria-label` and `title`), and the opener's pill stands on a nearly opaque ground (0.94) with no blur.
  **The design-book judge's list** (21 Dec 2026; `tools/look/judge.mjs`: one judge who did not build the screens, shown the 16 Dec live site and
  the branch unlabelled; its faults fixed one by one, each with its check in check.cjs's “THE DESIGN-BOOK JUDGE'S LIST” block, both devices):
  **Hudson Bay and the Baltic are sea** for the last 2.6 Myr (see `landPath` above); **no symbol without its name** (rule 5, on the marks: a
  faith's ring, a great work's square and a trade route are drawn only once the Earth's radius on the screen reaches `nameR` (260 px), or when
  theirs is the open card; a great work is lettered from then (a CSS rule had shown its name only under the pointer); a great work, a route or an empire with no
  room for its name at any of its places is not drawn; a pin or dot lies wholly on the Earth or is not drawn, `edge`; near the rim a painting's, faith's, work's,
  route's or empire's name is lettered towards the Earth's middle where it fits wholly on the Earth, `onEarth`, and else the mark waits until
  the Earth has turned; **a line is drawn only while its own mark is**, `Mark.lk`, `LOWN`, `placeLines` after the marks); **the open card's own
  mark is always drawn and named** (`CH.key`, kept by the `chosen` API; placed first in the full pass, so no other name takes its room), and on a
  phone **nothing is lettered under the card** (`cardTop`); **the tapped ground is marked** (`TAP`, `.g3-tap`, `placeTap`: a 22 px gold ring
  that rides the ground it marks and goes when its card closes, `untap`); the place card's source says the plate model, not the model's block
  number; the moment's line is hidden while its own card is open (`.g3-ledebox.said`: the card's headline said it twice); **an animal with no
  outline is a lettered roundel** on the globe (`monoOf`, `i.mono`), never an emoji. Hook `shown()` (every mark as a full pass leaves it: kind,
  name, whether lettered, which side, its box, how far it faces the reader; the lines drawn; the tap mark; the card's top).
  **A name finds room** (the same day: with that rule alone a road, a wall, a route or an empire whose name found its one place taken was not
  drawn at all — close over the Mediterranean in 117 CE the Roman Empire stood unnamed beside Vesuvius, and the roads of Rome and the Great
  Wall were gone, which three older checks caught; Evan's rule is to arrange better, not to remove): a mark may have other places to stand
  (`Mark.alt`, tried in order after its first, `p0`, each only if the name can be lettered there, `tryAt(m, P, strict, chosen)`): a route or a
  great work with a course at the middle of any of its legs, the longest first (`along`), an empire anywhere well inside its sketch (`within`:
  each piece's middle, its capital, points halfway to its corners, kept only inside it); the first place is always tried first, so the same
  view gives the same names. A faith, a great work, a route, a painting, an eruption or impact with neither side of its dot free is lettered
  **under its dot, or over it** (`UNDER` 9 px; `.g3-mk.under`/`.over`, the name hung from the dot's middle so the button keeps its dot's size;
  `Mark.tw` the name's own width, `cv` which way): the Great Pyramid of Giza beside Alexandria's crowd. The Layers panel says, in recorded
  history, that faiths, trade routes and great works are drawn once the Earth is big enough to name them (`.g3-laynote`). `shown()` adds `side`
  (0 beside, 1 under, 2 over), `moved`, and for a name under or over its dot the two boxes `dot` and `nb`.
  **At rest a mark is whole or not there** (the look eval, run alone, 21 Dec 2026: in the plain view of 252 Ma “Siberian Traps” stood at a
  tenth of its ink at the Earth's rim, its name out over the stars; a mark caught in the narrow band where names fade in could be neither read
  nor ignored): in a full names pass with nothing moving (`!moving` in `placeMarks`), a mark under half its ink (`opOf` < 10 twentieths, from
  how far it faces the reader and how near its dot is to the Earth's edge) is not placed, and every other is drawn whole; while the Earth turns
  a mark still fades through the band, and the pass that follows the turn settles it (a full pass made while moving still owes the one at
  rest, `MK.part = moving`; a frame a hook forces is placed as at rest). **Every name beside a dot lies wholly on the Earth in any view**
  (a name can cross the edge from well inside the rim: on a phone's Earth a dot a tenth of the way in is 17 px from it; on a desktop's Today
  “The International Space Station”, its dot in Kazakhstan, ran out over the stars): beside its dot, towards the Earth's middle first at the
  rim, else on its other side (`fits`, `onEarth`), else under or over it (a painting, faith, great work, route, eruption or impact); with no
  such place an eruption or impact waits, dot and name together, until the Earth has turned (rule 5: no glow without its name), and any
  other name steps back to its dot, which a touch names. The open card's own mark, the town and the chosen animal keep their names.
  `shown()` gives each mark's `op`; the check holds both rules in twenty-one views of three moments on both devices.
  **Turned off, the cut takes its names with it** (found the same day, looking over all 28 of the look eval's pictures before blessing them: on a
  phone “Upper mantle”, “Outer core: liquid” and the ruler's “5,000 km” stood on a whole Earth in the two scenes after the cut-open one): each of
  the cut's names sets its own visibility, which a hidden parent does not undo, so `laysShown(false)` hides every one (`layNames`, `massNames`,
  `rulNames`); the two checks that turn the layer off hold that none is left. The look eval counted only the globe's marks (`.g3-mk`), so its
  numbers never showed it; it now lists any name of a layer that is off as worse (`stray` in `domMetrics`). **Look at every picture before a
  bless, not only the scenes whose numbers moved.**
  **Three faults of the drawing itself**, each with its check there: the **wash of the sea at times** ended on one point of its canvas, so it
  stood as straight-edged blocks: the engine now eases it to about a degree before masking it by land (`REACH_SOFT` 360 in `globeCoastJob`:
  halved down and drawn back, no `ctx.filter`, which Safari lacks), and the shader lets its drawn edge wander with the painted grain (`rw`;
  `rch`, which `landMask(true)` reads, is unchanged); **and it is filled from the maps' own pixels, not their traced outline** (the
  geography eval, the same day: Tendaguru, where the map says the sea reached at times, stood as plain land at 150 Ma; the outline is
  traced for a pen from a smoothed grid, so a strip one pixel wide comes out as slivers, and eased, 59% of the edge pixels of that ground
  were still drawn at 120 Ma and 24% of the lone ones, where the hard-edged wash had 84% and 75%): `seaReachCells(s)` in `engine.js` gives
  each reached pixel of the seas grid (the pixels `seaAt` answers from; a pixel only fossils show is left to its soft spot) as its own
  box, `REACH_GROW` (a quarter) bigger all round so a lone pixel keeps over half its ink through the easing, carried by `seaPath`;
  now 90% and 87%, the dry land a pixel or two away as clear as before; the “?” says the wash reaches a little past the squares;
  **the Ice Age's coast ink** lay as a stepped dark band along the Mediterranean from far
  off, because the sea floor the lower sea left dry was read in half-degree cells: `waterDistJob` reads it as a cubic B-spline of the heights
  (land above `DRY_M` 12 m); **the Ice Age's plant map** (Ray & Adams's broad sketch) is eased over more than a degree (`soften(L.cover, width /
  300)` when `t >= 0.009`; today's measured landscapes stay at half a degree), so its zones shade into each other instead of standing as tan
  polygons beside the ice. Hooks `reachRow(lat)` (the wash along a row of its canvas, and the land there), `coverRow(lat)` (the landscapes
  layer's pixels along a row).
  **The look eval** (`tools/look/`; Evan, 15 Dec 2026: “Why haven't you suggested building an eval? Likewise a hill climb”): the checks say a
  thing is there; this says how it looks, the same way every time. 28 fixed scenes (`SCENES` in `look.mjs`: moments from today to 700 Ma, a
  desktop and a phone, the whole Earth and close, a place card, the life list, an animal’s card on a phone, the pencil lens, the Earth cut open, the card of “The Earth, then” on a phone, and Today on a small laptop, `DEVICES.laptop`, 1000 × 640), each drawn in headless Chromium and measured
  by `analyze.py` from three pictures (as seen; the globe alone; without the panels) and the page's own boxes: the names (how many, how dense
  on the disc, none on another or cut by the screen's edge, and how many stand out from the ring of pixels 2 px round their letters at WCAG's
  4.5), cover (the share of the disc the panels change), share (the Earth's share of the screen), the smallest type, the land's colour (CIELAB
  chroma), local contrast and sharpness, drift from the blessed picture (a 24 × 16 grid, ΔE) and sameness (four scenes drawn again from a fresh
  page: the globe's pixels identical, every name and panel in the same place). Each scene scores out of 100 against fixed targets (names 35,
  screen 25, land 40); `baseline.json` ratchets every measure (`--update` refuses if any got worse; `--bless` only after looking at the pictures
  in `~/.cache/before-us/look/`; a run of some scenes, `--only`, changes only theirs; a scene without `sure` closes the lens a scene before it left
  open); `history.jsonl` keeps every run's scores. The numbers are a guide, not taste. **The hill climb**
  (`climb.mjs`) moves only presentation settings, `LOOK0` in `Globe3D.tsx` through `__globe3d.tune()` (`LOOK0` holds the sky's glow, its haze
  over the rim, the waterlines' ink, the relief's shading, the colours' strength, the exposure and the Earth's size from which lesser names
  appear; the climb moves the last four, `KNOBS`, and leaves the sky and the waterlines to the eye, since the measures cannot judge them),
  a step at a time, kept only if the score rises and nothing gets worse; every step goes to `climb.jsonl`, and its best goes into `LOOK0` by
  hand after a look. Its first run (16 Dec 2026, six scenes) kept one step, the colours' strength 0.88 → 1, the palette's own (87.5 → 88.7);
  more relief or more exposure made some names over the land harder to read, less relief made the land flatter, less exposure changed nothing. `__globe3d.hash()` fingerprints a frame; check.cjs holds that a moment drawn from a fresh page and after other moments and a
  card is the same picture. **The geography eval** (`tools/look/geo.mjs`, `geo_analyze.py`; Evan, 16 Dec 2026: “run eval on the geography
  features too”): does the globe *draw* the geography its evidence holds, so a reader can see it? It reads the globe's own land-and-sea frame
  (`landMask`) and its pictures at: the benchmark's named sea facts (`tools/bench/facts.js`, each place carried to its moment; drawn as the
  papers say, and as the engine says, which tells a drawing fault from a data fault); a 3° grid of today's Earth carried to eight moments,
  away from any coast, against the engine's land and sea (`seaAt` 540–3 Ma, else the coast the globe was given); the texture over the maps'
  mountains against their plains; three feature layers switched off and on (rivers and lakes, ice, relief: how much of the Earth each
  changes); ten great lakes of today and the past at their middles (drawn as water against their shores; the past ones' middles are the
  points of the engine's outlines farthest from their shores); ten places at the last glacial peak (pale as ice where `underIce` says so);
  and the land's and seas' names over their own ground; and the sea at times, drawn where the engine says the sea reached and not on its
  dry land. `geo-baseline.json` ratchets the summary and every fact drawn right; `geo-history.jsonl`
  keeps runs; pictures in `~/.cache/before-us/look/<date>-geo`. Hook `colourAt(lat, lon)`: the colour drawn at a place of the moment.
  **The time dial** ends at today with nothing drawn past it, and
  fades its bands at an edge where they run on. **Life** (`app/src/GlobeLife.tsx`, data `app/public/data/life.json` from `export-content.mjs`: every animal card and the human
  family, with silhouette, fossil record, `pn` and verified papers; fetched, not bundled): pins at the fossil sites of the animals alive at
  the moment (each tied to its plate at the animal's own oldest age, best known first, the six best known and the chosen one named; layer
  “Life”); “Life then” lists them with each one's span on a strip of time; a card (how we know, the record, still argued, its family as
  buttons, its sites — a tap turns the globe there — papers, the picture's credit); a branch through time (every member on the cards as a bar
  on a squeezed axis, narrower branches as chips; a member from another time takes the globe to its time); the **family trees** (`TreeView`,
  `app/public/data/trees.json` from `data_trees.js`, fetched when the first card opens): a card names the tree it hangs on (`treeOf`: the
  longest branch path that holds the card's group), the tree opens with that branch unfolded and the animal picked out — the trunk down in gold,
  side branches indented, each branch's new feature (＋), its members' span as a bar with the moment marked (from the cards on it, as the tree
  says), groups no branch names folded under an `auto` branch, links to the other trees; **where it is known from** (Evan, 8 Dec 2026: “clicking an icon of a finding should enable an estimated range of the
  creature”): an open card shades in gold the places on the card (where its pins are) and every dig site `tiles/finds` lists for its genus with rock of its time (`app/public/data/ranges.json`,
  from `export-content.mjs`: half-degree cells, each with its rock's age), each tied to its plate at that age and carried to the moment, about
  `RANGE_KM` (250 km) round a lone dig and joined where digs crowd (`setRange`: additive soft discs on a plate-carrée canvas, the edge at one
  half, drawn over the ground on a coarse sphere of its own raised as the land is, `RANGE_VS`/`RANGE_FS`, without a depth test, because the ground's shader has no texture unit to spare), only while the
  animal is alive at the moment; the card says how many digs, that it is where the animal is known from and not where it lived, and how many
  of the database's digs `tiles/finds` misses (it keeps the first three kinds of each dig). Hooks `marks().life`, `lifeSel`, `range`.
  **You beside them** (`app/src/GlobeBeside.tsx`; 17 Dec 2026, the first of the features learnt from the best: the classic view's entry figure made
  again here, not loaded from there): at the head of an animal's card, where the big picture and the three chips were (the chips are one quiet
  line under it, `.lf-kind`, each word with a dot before it in a strip the line's edge hides, so a line that breaks never starts or ends on a dot),
  the animal is drawn to scale beside a child of the reader's height, with one sentence worked out from the two numbers (`say`: “Up to about 13 m
  long: about nine ten-year-olds lying head to toe.”; words to twelve, digits after, halves below three, `many`; near the reader's height “about as
  long as you are tall”; smaller, “about half as long as”, then “about six of them end to end would reach your height”; under 12 cm “small enough to
  sit in your hand”, the classic view's line; a height “three times as tall as you”; one of the human family by the difference in centimetres; the
  card's own hedge stays in the sentence, `lq`: up to, or more, under, perhaps). **The size is the card's own**: `app/scripts/size-of.mjs` reads
  the card's size once, in the export (`life.json` `len` metres; `lk` what it measures: none long, `t` tall, `s` at the shoulder, `a` across, `sh` a
  shell, `w` a wingspan; `lq`), so the app never parses free text. The classic view's `c.len` is the largest number anywhere in the text; here words
  in brackets, a part's measure (a skull, a tail) and a hedged clause beside a plain one are not the animal's size, so 5 cards differ (Dunkleosteus
  at 4 m, not the 9 m its card calls an older books' figure) and 6 get no drawing (a skull's length alone). The export stops if a size is not one
  the card states, and prints the counts (of 745 cards: 569 a length, 22 a wingspan, 87 a height, 67 nothing to draw). **An outline is laid to that
  size along the line of its own body** (`tools/build_sil_extent.py` → `content/sil_extent.json` → `p[8]`: the ink's length along its principal
  axis in the picture's pixels, upright or not, the ink's box, the height of its back for “at the shoulder”; `PIN`, the eight outlines checked by
  eye that cannot be laid to a length — coiled, curled, seen from the front — which get a measured line; run it after `build_silhouettes.py` adds a
  picture: the export stops on an outline with no measure). `figOf(x, cm, u)` places everything in a stage 340 units across (an aspect-ratio box,
  all in per cent, so the scale holds at any width; only the 12 px lettering is in screen pixels, hence `u`, the stage's pixels to the unit, from a
  ResizeObserver). **A wingspan is a measured line, never an outline stretched to fit; one of the human family is a measured line of its height**
  (no outline of theirs is used until it is checked against the bones; their cards keep their emoji). Under 30 cm the animal is a mark at the
  child's scale and, with an outline, is drawn again larger and labelled “drawn larger”. A card with no size says “No length is known well enough
  to draw it to scale.” and draws nothing. When the drawing does not show the animal's picture, the picture stays small beside the name
  (`besideHasOutline`). A relative's or a group member's outline says whose it is right under the drawing, with its artist; the credit in full
  stays at the card's foot. **The reader's height** (`readerCm`, `beforeus.height`, the classic view's key, so the two views share it; 50–230 cm;
  until given, a ten-year-old, about 140 cm, and the card says so): “use my height” (then “change”) opens one number field; the number is kept on
  the device and sent nowhere (no request, no address, no shared link: `share()` leaves it out); the field left empty gives the ten-year-old back.
  Its “?” is `beside` in `GlobeHow.tsx`. Hooks `beside()` (the open card: its numbers and the drawing's boxes as the browser laid them out),
  `besideAll(cm, set, u)` (every card's drawing and sentence, none opened).
  **Animals together** (`app/src/GlobeTogether.tsx`; Evan, 21 Dec 2026: “more in depth of animal analysis interesting connections ways to show
  their relationship and how they live together in the world and how the world moved”): three things on an animal's card, each said with how it
  is known, and a view of a whole food web. **Found alongside** (`app/public/data/together.json`, from `export-content.mjs`): the atlas's other
  animals dug up with this one, worked out two ways and each row says which — *“in 13 digs”* is found: the dig sites of `tiles/finds` (the
  Paleobiology Database) that list both, each dig's rock dated within each card's life (tolerance 2 Myr or 4% of its age); the count is “at
  least” (the tiles keep three kinds a dig), and a scientific name two cards share (the mammoths, the hippos) is left out; *“same fossil
  site”* is worked out: the cards name sites within 50 km (`SITE_KM`), and neither card covers more than 60 Myr (`LONG`: a whole group's sites
  can be of any age; Trilobite and a Carboniferous amphibian had met at “Bohemia”). Either way the two lives overlap by more than a shared edge,
  and the small print says it shows a shared place and age, **not that they met**. Six rows, then “Show all N”; a row opens that animal's card
  on top of this one (`openLife(…, over)`), so Back returns. 549 of 745 cards have a companion (1,414 pairs: 378 by digs, 1,036 by sites alone).
  **What it ate, and what ate it** (`foodwebs.json`: the classic view's `FOODWEBS`, `tools/source/data_foodweb.js`, one a period, with the
  papers of `f:<period>`): each line “Ate X / Eaten by Y”, then **Evidence found** (the meal left a trace, and the line says what; “Seen” for
  living animals) or **Likely** (worked out from teeth, size and who lived beside it). **The build stops** (`assemble.mjs` and the export) on a
  proof link that names no evidence, on a link between two carded animals whose cards' times never overlap, and on a carded animal outside its
  web's period: five such links came out on 21 Dec (Hyneria no longer eats Tiktaalik, 7 Myr its elder), one unnamed “proof” became likely, the
  Cryogenian's “found” moved to the Tonian web, where its fossils are (Porter 2016: holes drilled in cells of 780–740 Ma), and all 20 webs now
  have a verified paper (7 had none). **The whole food web** (`WebView`, `#/globe3d/<Ma>?open=web:<period id>`, “Take me to… who ate whom”): a
  picture (`place`, `Diagram`: the levels as bands, top hunters at the top; a level with more than three takes two rows; each living thing a
  30 px disc under its name, the names measured as the browser draws them, `textW`, so a row is as tall as its names need; a line from each meal
  up to its eater, solid where evidence was found, dashed where it is worked out, bent round any other disc in its way; a tap picks one out and
  dims the rest) and then the same in words, level by level, with the papers and links to the older and newer web. The levels are named per web
  (`tierName`: before there were animals the second level is “Lives off them”, never plant-eaters; a lowest level with dead or dissolved food is
  “Where the food starts”). **How the ground has moved** (`movedOf` in `Globe3D.tsx`, `farOf`, `movedWords`): each of the card's sites is tied to
  its plate at the animal's oldest age and carried to the moment; a site says “at this moment about 36°N” where its latitude changed by 2° or
  more, and one sentence gives the two sites whose distance changed most (300 km and 15% or more): “Paraná Basin, Brazil and Southern Namibia
  are about 6,700 km apart today. At this moment they lay about 1,400 km apart: the plates have carried them apart since.” (Mesosaurus, the
  animal Wegener argued from); nothing under 0.5 Ma; it says this is the plate model's answer. Its “?” is `together` in `GlobeHow.tsx`.
  **The eval** (`tools/together.mjs`, baseline `tools/together-baseline.json`, as the benchmark's: it only goes up; check.cjs runs it): rules
  (pairs both ways round with the same count, lives that overlap, no dig count on a shared name, site pairs within the distance and the 60 Myr,
  none of five classic mistakes such as Stegosaurus with Tyrannosaurus, the food webs' rules above) and measures (eight famous pairs found,
  each where the atlas itself says so: 8 of 8; food-web pairs the digs or sites also join, 31 of 52; food webs with a verified paper, 20 of 20).
  Hook `together(id?, t?)` (rows, meals, where the sites lay, the sentence). check.cjs's block “ANIMALS TOGETHER” works every name and number
  out again, counts one pair's digs again from the tiles, walks all 20 webs on both devices and hands every line to the eyeroll test at each
  web's own time. **A class is never named `site`** in the globe's cards: the site view's `.site { position: fixed; inset: 0 }` sent “same
  fossil site” to the screen's corner.
  **A place, told whole** (`app/src/GlobePlace.tsx`; Evan, 21 Dec 2026, of a write-up of Eocene eastern Canada that began with a place and a time,
  said what its rocks hold and which sites stand in, then gave the whole cast by how each lived: “this cohesion is what we want” · “A complete
  thought”): the place card (a tap on the globe, `.g3-info.g3-place`) had answered with measurements; it now tells the place as one thought, from
  the atlas's own data, nothing typed in and nothing by chance. In order: the lead (`placeLead`); **two short paragraphs** (`.pl-say`). The first
  (`.pl-weather`, `weatherSay`) is the weather and the land: the world's warmth then (none in the last 11,700 years or before 540 Ma); what the
  climate rocks within 600 km say, each kind with its count, the commonest first (`rocksSay`: “mostly say” only when one kind outnumbers the rest
  together, else “say different things”; the rocks are fetched at the first tap, `needRocks`, whether or not their layer is on, and the open card
  takes them when they arrive); and **what the globe draws the land as** (`landKind` in `Globe3D.tsx`: the commonest of the sketch's kinds among
  the land cells within about 150 km, high ground as the treeline has it, `drawnClass`; `Built.K`, `dT`; words `LAND_WORD`, none of which names
  a plant before its time; not under an ice cap or sheet, not in the last 30,000 years, `LAND_T`, where other maps colour the land, and not before
  540 Ma), **always said as a sketch**: “a sketch from the climate of the time and those rocks, not a record”; with no rocks near, “only a sketch,
  from how far the place lay from the equator and the sea”; and where the commonest rock says dry over a drawn forest, or wet over drawn desert
  or scrub (`landOdd`; the Morrison, 150 Ma: salt at 7 places, the sketch draws forest), “Those rocks say otherwise: the globe’s colours are a
  sketch of the climate, not a record.” (“Most of those rocks say otherwise” where several kinds lie near.) The second (`.pl-record`) is what fossils the
  rocks right here hold (`recordSay`: “Fossils have been dug up right here in rocks of this age: N finds at M digs within about 100 km.”, or “No
  fossils are listed here in rocks of this age: a gap in the rocks, not proof that nothing lived here.”; nothing before 540 Ma, where no finds are
  mapped, or where an atlas site lies right here but the tiles list none), **which fossil sites stand in** (`standSay`: how many of the atlas's
  animals the sites within the reach hold, and where the nearest lie more than 500 km off their two names, how far and which way, with “The
  farther a site, the less sure it is that the same animals lived here.”), and a sentence where the maps and the fossils disagree (`edgeSay`: sea
  life on ground drawn as land, “the sea covered this ground at times”; land animals where the map draws sea, “The maps are drawn to about a
  degree, about 100 km, so the coast was near and this was land.”, La Brea; before 540 Ma, “the globe draws the land without its seas”);
  **the cast** (`castAt` in `Globe3D.tsx`, `castOf`): every animal of `life.json` alive at the moment by its card's dates, placed where its
  nearest fossil site lay then (each site tied to its plate at the animal's own oldest age with `W.attach` and carried with `W.locate`, as its pin
  is; great-circle km, the compass eighth); the reach widens 500, 1,000, 2,000, 4,000 km (`REACH`) until it holds four (`MIN_CAST`), and the
  heading says how near that is (`castTitle`: “Who lived here” · “Who lived here and nearby” · “Who lived here, and the nearest others” · “Who
  lived nearby” · “The nearest known life”); **grouped by how each lived** (`groupsOf`: on land The human family, Meat-eaters, Plant-eaters,
  Others on land, In and by the water, In the air, Growing there, In the sea nearby; over a sea Meat-eaters of the sea, Others in the sea, In the
  air, On the land nearby), each group biggest first by the card's own size (`len`), then nearest; a row gives the animal's outline, name, size
  (`castSize`: “up to 13 m long”, “3.8 m wingspan”), its site and “here” (under `SPOT_KM` 60) or “about 3,500 km to the north-west[, across the
  sea]” (`whereWords`; across the sea only for a land place and a land or freshwater animal 300 km or more off, with the maps' sea at two samples
  in a row on the straight way there, `SEA_STEP` 150 km); three rows a group (`FEW`) until “Show all N”; **How they lived together** (`tiesOf`): at
  most three lines of who ate whom from the food web of the time (“Evidence found” first, then “Likely”) and two of pairs the same digs list
  (`together.json`), each name a button, then the way to the whole web; a note (alive by the cards' dates, the nearest site, “A far site shows
  the life of the wider region, not of this spot. A shared place and age is not proof that two animals met.”); then **“This ground, measured”**,
  the card's `dl` as it was, nothing removed. **A place is told as land** where the maps say so, or where more land than sea animals have a site
  within 60 km (`landOf`). **Where each lived** is the card's own: `app/scripts/realm-of.mjs` reads the card's habitat once, in the export
  (`life.json` `w`: `l` land, `f` in or by fresh water, `s` sea, `a` air: only pterosaurs and cards that measure wings; `PIN` holds the cards
  whose words mislead the rule, each checked by eye; the export stops on a fish or sea reptile it would put on land, and prints the counts: of 745
  cards 487 land, 59 fresh water, 178 sea, 21 air). **Ways through**: each site on an animal's card asks “Who else lived here? →” (`onPlace`:
  the place card of that site at the moment, with “← Back to <animal>”); a row of the cast opens that animal's card with “← Back to the place”
  (`back` state; `pickP`, API `place(x, i)`, `retap`). The “?” beside the cast's heading is `place` in `GlobeHow.tsx`. Hooks `placeAt(lat, lon)`,
  `place()` (the open card's cast with every distance, the groups in order, each sentence, the ties, the rocks' counts and the land's kind). **The eval** (`tools/together.mjs`) holds
  the realm and diet rules for every card: no sea reptile off the sea, no pterosaur off the air, no fish on land, no human-family card off land,
  a plant-eater given no animal to eat in its food web and a meat-eater not given only plants — that last found the Gastornis card still calling
  a plant-eater a hunter against its own paper (Angst et al. 2014) and food web; it and the Hyaenodon card (which called a hyaenodont a nimravid)
  are corrected. check.cjs's block “A PLACE, TOLD WHOLE” (22 checks) works the cast out again in the page from `WorldMap` alone at Hell Creek on
  both devices, and on a desktop at a gap in the rocks (where Halifax lay 50 Ma), La Brea, the sea over Kansas at 85 Ma, the Morrison at 150 Ma
  (the rocks and the sketch disagreeing) and the Ediacara Hills at 560 Ma, works the rocks' sentence out again from their counts and the land's
  kind from the engine's cells, and hands every sentence to the eyeroll test at its own moment. **What it does not do**: it tells only the atlas's 745 cards, so a
  place whose own animals have no card is told by its neighbours; it adds no new animals (the pasted write-up's hyaenodonts, *Machaeroides*,
  *Borealosuchus* and brontotheres are leads, each needing a verified paper and the fossil database's check, which a cloud session cannot run).
  **The bench hook** (`bench(n)`) leaves the view as it was, drawn sharp with its names placed in full, before it returns (the look eval had
  measured a name that a moving frame only carried, off the screen's edge); **a name is never placed past the top or bottom of the screen**
  (`hit` in `placeMarks` counts all four edges).
  **Speed and sharing the screen** (Evan, 8 Dec 2026: “It's pretty slow and unresponsive and pops cover too much”): it asks for frames
  only while something moves, and a frame is drawn only when the camera, a fade or the scene changed (`dirty`, `kick`/`wake`); **a frame
  never asks for the next one twice** (`raf`: the controls' 'change' during `controls.update()` may already have asked — asking again doubled
  the frames at every refresh while the globe turned by itself, and the first load froze, 8 Dec; checks run with reduced motion, so one
  check runs with motion on and counts the loop's runs); **the hand holds the Earth** (`app/src/globeControls.ts`, `GlobeControls`; Evan,
  16 Dec 2026: “the movement needs to be reactive and buttery smooth”): the point under the finger or mouse stays under it at every frame (Newton's
  method on the camera's two angles, north kept up; OrbitControls' damping had left the globe trailing a quarter of a second behind the hand, and
  its turn was the same angle per pixel close in as far out); a flick glides on and slows (`glide`, 0.38 s; its speed read from the pointer events'
  own times, so a busy page does not lose it; a release after a pause stays put); a touch stops a glide, and any turn the page starts takes over from
  one; two fingers pinch about the point between them, a wheel or trackpad eases about the point under the pointer (`zoomEase`), a double click comes
  halfway down; the same 'start', 'change', 'end' and `update(dt)` the page used before; **it turns like a knob** (Evan, 16 Dec 2026: “One or two
  finger control for the knob turn style. And a reset orientation button”): `roll`, the camera's turn about its line of sight (0: north up), kept by
  every move and glide; two fingers that twist turn it about the point between them once past about 12° (`TWIST`, so a pinch alone never turns
  north), one finger or the mouse begun on the space round the Earth (or with Shift or the right button) turns it about its middle as a dial, adding
  up the hand's angle round it (`knob`), and a dial let go while turning turns on and slows (`vro`); `northUp()` eases it back the short way; the
  light is worked out from the screen's own across and up (the camera's quaternion), so it stays over the reader's shoulder; **the compass**
  (`.g3-compass`, in the header so on a phone it sits under the title's block, on a wide screen above the time panel at the left; its needle turned
  by the frames, not React, `CMP`) shows where north is, and a tap puts north back up or, north up and closer in, brings the whole Earth back
  (`compass()`); it is hidden at rest, north up and the whole Earth in view (`data-st` 0), as a map's compass is; a shared link carries the turn (`v=<lat>,<lon>,<dist>,<degrees>`); hooks `hand()` (`roll`, `sun` as the screen sees it,
  `compass`), `view(lat, lon, dist, roll)`, `centre()`;
  **a press on a name is a grab too** (17 Dec 2026: a drag that began on a name did nothing, and in recorded history the names cover a tenth
  of the Earth's disc): the controls listen on the host (`new GlobeControls(camera, canvas, root)`: the canvas, the lines and the names; the
  page's cards and panels are outside it and never turn the globe); a press on a name waits (`soft`): let go within 6 px (`SLOP`) it was a tap
  and the name's own click opens its card, as the keyboard's does; once it has moved 6 px the hand has the Earth (`adopt` → `take`: the canvas
  holds the pointer, the point then under the finger is held as for any grab, Shift makes it the dial), the click that would follow is taken
  away (`hush`; a click with no pointer, `detail` 0, is never taken) and the name gives back the focus the press gave it; a second finger makes
  the two a pinch at once, whichever began on a name; the wheel works over a name; hooks `hand().soft` (grabs begun on a name), `hushed`;
  **a turn writes only what changed** (17 Dec 2026; measured in 1500 CE: every frame rewrote all 46 line paths, an empty string to each one
  whose layer was off, read every name's style and classes back from the page and tested every name against every other): `placeLines` keeps
  the string each line holds (`Line.d`, `tk`) and writes only one that changed, a hidden layer's once, each point to the half pixel (`LINE_Q`;
  whole pixels made a straight sea route a line of kinks on a phone's screen: looked at); each mark keeps what its element holds (`Mark.vis`,
  `op`, `tx`, `ty`, `cf`, `cn`, `cb`, `dx`; written through `seen` and `stand`), and nothing is read back from the page; `placeMarks(force,
  moving)` chooses which names are shown, and on which side of their dots, **in full** when the marks, a layer, the screen's size or `nameR`
  changed, a check asks, the cut is open, the view was put somewhere at one go, it jumped `NAME_JUMP` px, on every third moving frame once the
  view has moved `NAME_PX` (4) px since the last full pass, and as soon as the view has been still `NAME_REST` ms — so **the names at rest are
  always a full pass's** (`MK.part` keeps the loop asking for frames until then, and no longer); on the moving frames between, each shown name
  is only **carried** to where its point now is, with the side and words the last full pass gave it; a frame in which nothing changed does
  nothing. Hooks `perf().names` (`full`, `carried`, `skipped`), `marks().settled`. (What this did not buy: with the lines on and the globe
  turning, every line in view still moves, so it is written and painted again each frame; the browser's painting of that layer, 8–9 ms a
  frame on a desktop, is as it was. `docs/PLAN.md` › 17 Dec 2026 has the figures.);
  a turn the page starts (to a place, a find, a town) goes along the great circle at an even pace (`slerpDir`; a straight line between the two
  directions had rushed through the middle, and to the far side passed near the centre and flipped); hooks `under(x, y)`, `hand(stop)`, `turnTo`. While a hand
  turns it, it draws at a lower resolution (`prMove`, from `PR_MOVE`, **fitted to the device**: the time between moving frames is watched, and the
  moving picture is drawn smaller if they come slower than about 44 a second and sharper, up to the still picture's own, if they keep up with the
  screen, remembered on the device, `beforeus.globe3d.pr`; the slow turn is a moving picture too, and on a device that needs long for one it gets fewer pictures, `spinGap`, and soon rests) and sharp again 200 ms after: the
  still picture is painted **in strips** (`sharpen`: a half of it a frame, or as little as a sixty-fourth, by how soon the next frame came), out of sight, and shown when the last is in, so no frame is long; then nothing is drawn — **into a picture of its own** (`moveRT`) stretched over
  the canvas, which keeps its size (resizing it as a touch began and ended had cost ~50 ms each time; the stars, finds, rocks and arrows have small
  shaders of their own that finish their colours as the canvas does, `oetf`, so a moving frame has a still one's colours); a frame at rest reads
  only the moment shown (`ONE0`/`ONE1`/`MIX2` in `SAMPLE`: two moments only while they fade, a third cheaper, the same pixels); the slow turn goes
  by the time passed (`controls.update(dt)`: a step a frame had turned it twice as fast at 120 Hz). **A moment is made a piece at a time**
  (Evan, 15 Dec 2026: “The movement is choppy too”; made in one go it held the page 0.4–1.2 s at every step of ▶ and the dial, longer on a
  phone): `buildJob` is a generator that pauses (`pause()`) between its steps and every 1,024 cells; `show()` runs it in slices of `SLICE`
  (8 ms) posted through a MessageChannel, so frames are drawn between them, then hands its textures to the graphics chip one at a time
  (`renderer.initTexture`); the engine's own steps are jobs too (`W.globeCoastJob`, `globeLayersJob`, `globeWatersJob`, run by `engineJob`:
  the projection is swapped only inside a piece, and each piece reads one pixel so it pays for its own drawing); the maps of the seas are traced
  by the engine's worker (`W.seaWant`; the build waits with `waitFor`), the ice domes pause between their steps, outlines that never move are
  kept projected by width (`geoPW`), and scratch arrays are kept between builds (`SCR`). `perf().slices` is each build's longest slice and
  `perf().piece` the longest piece with the step it ended in (most are 30–60 ms in headless Chromium; a garbage collection or the first
  projection at a new width can make one 80–100 ms). The sphere's corners are shared (`mergeVertices`), the
  slope of the land is stored beside its height (`heightTex`) so the ground's shader reads it once; a moment's build times each step
  (`PARTS`: cells, splat, grids, layers, cover, waters, and each layer's texture, which is when the browser draws it); the landscapes and the
  empires' washes are drawn 2,048 wide (they are softened anyway), the coasts 4,096 on a desktop; a hand dragging the dial gets a quick moment
  at most every one and a half builds' time (`show(t, true)`), the full one when it lets go. An open card or list shares the screen: on a
  phone it takes the time panel's place at the bottom with a handle to raise it (`carded`, `sheet-up`, `.g3-grip`); on a wide screen the
  globe slides into the space between the title's words and the card (`panel(on)`, `size()`) — only words that are there (`visibility`): the moment's line is wrapped to the title's column (`.g3-ledebox`, at most 410 px) and, stepped aside, is not counted (a first visit's opener, counted while hidden, had left the Earth 70 px further under the card, the cut into it behind the card); a panel or the screen changing size fits the whole
  Earth again only if the reader was not closer in (`fitLen`: the evidence lens's bar, growing the time panel, had thrown a close view away). Test hooks
  `__globe3d.ready()`, `probe()` (one frame read back), `snap()`, `marks()`, `tapAt(x, y)`, `view(lat, lon, dist)`, `offset()` (the globe's
  shift), `perf()` (frames drawn and skipped, builds and their steps, triangles, texture widths), `bench(n)` (n frames drawn and waited for),
  `scrub([t…])` (as a dragging hand asks), `go(t)`, `snapLight()` (a moving frame, drawn and read back), `cam()` (the camera's place). Headless Chromium draws it in software: give checks minutes, and never read its frame
  times as a phone's (`perf()` counts are what the checks hold).
- **A famous place as one complete thought** (`app/src/GlobeSite.tsx`, `DioramaStrip.tsx`, `content/stories/<site>.json`; Evan, 21 Dec 2026: “a
  complete thought” · “we need to lean into code visualizations”; first: the Kem Kem). A pin with a story, or a tap within 100 km of the site at a
  moment inside the story's ages, opens this card. The site's own list of animals (`data_sites.js`) feeds the card, the view from above, the
  painting's page and the place's food web; the story file only says who leads, what each did, how that is known and which papers say so.
  `export-content.mjs` stops on an opening over 60 words, a coordinate, an unknown name, decision or paper. The card's head is the view from
  above itself, small and still (the scene file's `card` frames it; `node app/scripts/doors.cjs --cards <id>`, after a build, keeps it as `public/doors/<id>-card.webp`). Everything measured is behind “How do we know?”. `?who=<name>` on the
  diorama's address opens it on that animal. To add a place: write its story; give it a diorama if it is to have a picture. Check block: `story`.
- **The lit ground of a living scene** (`app/src/diorama/terrain.ts`; 22 Dec 2026). The land of the scene file is worked out as heights and colours on a
  224 by 224 square round the view (`groundAt`), lit with the moment’s sun, filled with water, then laid down in short strokes, on the graphics chip (WebGL 2).
  Without it, or with `?ground=plain`, the first ground (`draw.ts`) is drawn. `land` in the scene file picks the kind of country: `sand forest dunes swamp plain
  reef sea shoals floor platform`; `pal` changes its colours, `green` how much grows. `unit_m` plans a scene in units smaller than a metre (Burgess Shale: a
  centimetre); real sizes are kept in `real_m`, and the scale bar says centimetres. `at` on an animal fixes it in place (fronds, sponges, stromatolites);
  `roam` gives a swimmer its round; `deep` how far down it swims. Asphalt (`surface: tar`) is a place nobody steps. A place where no meal is known has
  `noweb` in its story and no food web. Check block: `lands`.
- **How a living scene keeps moving smoothly** (`app/src/diorama/`; 24 Dec 2026; the rules are in docs/SMOOTH.md). A scene that moves lies in layers: the land on its own canvas
  (`landUnder`, painted twelve times a second, slid with a finger in between), a clear canvas over it for what stands and moves, and the light of the hour on the page over both (`lightOver`).
  The land's heights are worked out beside the page (`land.worker.ts`, `heights.ts`): a rough one first. What never changes is drawn once and kept (`kept`, `floor` in `draw.ts`; `steady.ts` from
  the side). Bodies that are small, or only stand, are painted ten times a second in turn (`bodies.ts`). What the animals ask of the ground is remembered by squares (`cells.ts`). A picture asked for at an
  exact moment, or for less motion, is one whole picture on the one canvas, waited for (`all`). Check block: `layers`.
- **A scene you stand in** (`app/src/Walk.tsx`, `app/src/walk/`; 23 Dec 2026, after a surfing game Evan shared, played in first or third person). A scene file with
  a `stand` block (seconds in the round, seconds of walking) opens at eye height instead of from above; every door, card and link leads to it as to any other
  scene, and `src/seen.ts` gives the words (“from the ground”). `walk/stage.ts` draws sky, ash, footprints, plants, shadows and falling ash through a real camera, and
  the same solid animals as everywhere else (`one1` in `creatures/body/paint.ts`). `walk/laetoli.ts` says who walks where: `ACTORS`, whose names and numbers must be the
  scene file’s cast. **A print is made where a drawn foot comes down**, so trail and feet agree; the walker behind follows the very same path, `LATE` seconds later, and
  so treads in the first one’s prints. `Walk.to(t)` plays the scene from its start in fixed steps: the same second is always the same picture. The views: a few steps behind, or
  through a walker’s eyes; a drag turns the head; for less motion it stands still and a button steps on. Its two small pictures come from `scripts/doors.cjs` (run it
  after a build). Checks: block `stand`. The blocks that look down on a plan (`scenes`, `lands`) and `populate.mjs` leave these scenes out. x is east, −z is north, in metres.
- **Opening on the ground** (`app/src/places/ground.json`, `grounded()` in `app/src/places/index.ts`; 27 Dec 2026). A site in that list opens among the animals (`Living.tsx`);
  the list names which animals are there. `#/diorama/<id>/above` is the view from above. A link to an animal that is only in that view, or a device without WebGL, goes to it. `scripts/place.mjs`
  fails if the list and the place disagree, and if a close shot (`near` in a cue) leaves a head out of the picture on a phone or a wide screen; `by()` in `engine/director.ts` keeps that room.
  `scripts/doors.cjs` paints its small picture and its card's (`<id>-ground.webp`) from the ground, at the second given in `AT`; `<id>-card.webp` stays the view from above's own.
- **The diorama: a fossil site from above** (`app/src/Diorama.tsx`, `app/src/diorama/scene.ts`, `draw.ts`, `figures.ts`; `#/diorama/<id>[/at/<Ma>]`;
  Evan, 20 Dec 2026: “a bird's eye view of the ages … at different fossil sites first … so then they have an idea of the type of environment” ·
  “It's like a diorama view”; and of a picture he sent, three long-necked dinosaurs on stroke-textured ground cut by deep blue channels: “Something
  about this art style speaks to me” · “A path to a pixel feel but enough accuracy to make it useful”; **on the branch only until he says**): one
  site at its own time, drawn in code (no image service), its animals moving by the clock. **The scene** is `content/dioramas/<id>.json` (first:
  `kemkem`): parts of the ground in metres (x east, y north), each naming the decision of the site's reconstruction brief it rests on (`from`) and
  taking its status from it; the site's own animals at the site's own lengths (`tools/source/data_sites.js`), each with a zone, a `home` (the middle
  of its round), a broad kind of body (`plan`) and, where the first view is composed, a `start` (where on its round it is when the clock starts);
  `open` (the first view: its middle, `across_m` the side of a square of ground that takes as much room as the screen, `wide_m` the most metres a
  narrow screen has across it); `turn_deg` (north that many degrees clockwise from up the page, so a river that runs north crosses the page and
  its walkers are seen from the side); `never` (what its brief rules out: no grass, palms or flowers in the Kem Kem). `export-content.mjs` stops on
  a part with no decision, an animal or size that is not the site's, or a named thing the brief rules out, and adds each standing animal's outline
  credit (`art`). **Where everything is** (`scene.ts`: `lay`, `fit`, `pose`): each animal has a closed round on its own ground (a swimmer in the
  channel, a walker dry on a bank, the wader in the east shallows, fliers in wide circles); a walker walks half its round, stands a while and
  walks on (`WALK`, `rest`); all a function of the clock and `hash`, never chance. **The manner** (`draw.ts`, his reference's): the ground is a
  true plan at one scale filled with short strokes of a fixed size on the screen (made once into 256 px tiles at scales √2 apart, kept); two
  sands, one green and one deep blue carry it; no outlines on the land, only soft shadows; the plants at the water's edge are leafy rosettes seen
  from above, **never blades in a row: there was no grass**; anything tall is drawn standing up the page (`UP` 0.8 of its height) with its shadow
  on the plan, and standing things are drawn in the order of their feet up the screen; **a conifer is made of the ground's own strokes**
  (`tree()`: a tapered trunk with bark strokes, seven tiers, each a ragged dark underside and needle strokes radiating from the trunk in three
  greens, lit from the upper left, with hanging strokes at the branch ends; it had been smooth ovals, which the judge read as another manner). **The animals** (`figures.ts`): the ones that stand (the
  five dinosaurs) are cut-outs of the site's own PhyloPic outlines (`app/public/sil/`; CC0 or CC BY, the artist and licence on each card, and “a
  relative’s” or “one member of the group” where the outline is not the animal's own), laid to the animal's length, turned over when it walks the
  other way, in this picture's own muted tone with stroke texture; **the only bright colour** (`ACCENT`) is a line along head, neck and shoulders,
  and the card says no fossil here keeps a colour; a wader is cut at the waterline, and the part of it under the water is drawn faint
  (`SEEN.a` 0.3, as the fish are seen: without it Spinosaurus, the wader, showed no tail); the swimmers, the turtles and the fliers are broad shapes seen
  from above, drawn in code, and their cards say so. **The page**: a scale bar that follows the zoom with an arrow for north; drag, pinch, wheel,
  + and −, arrow keys; a tap names an animal (its size, what was found, what is imagined, whose outline) or a part of the ground (what the rocks
  show, with its papers); “How sure are we?” sorts every part under found in these rocks, worked out, imagined, and says how it is drawn;
  on a phone an open card stands above the scale bar, never over it, and no two lines of “How sure are we?” say the same thing;
  less motion gives a still picture; Back is the living globe at the moment it came from. **Ways in** from the living globe: “See it from above →”
  on the place's card, “Take me to…”, and a pill when the camera is close over the place (`OVER_DIST`, `OVER_COS`). Hooks `__diorama`: `ready()`,
  `cuts()`, `view()`, `at(x, y)`, `ground(sx, sy)`, `cast(t)` (each animal's place, ground, round and where it is drawn), `set(t)`, `look`, `pan`,
  `zoom`, `hash()`, `trees()`, `pixels(x, y, w, h)`, `seenThrough(a?)`. check.cjs holds it in two blocks (“THE WAY INTO THE DIORAMA FROM THE GLOBE”, “THE DIORAMA”); `tools/eyeroll.mjs` reads the
  scene's words against the guardrails at the scene's own time. A new site needs a brief, a scene file and its outlines checked by eye.
- **No 3D models for now** (Evan, 1 Dec 2026: “just the high quality, emotive and evocative unified art scene of the dig sites,
  and fossil locations identified”): a site is seen as one painting; no button leads to the 3D scene (`SHOW_3D` in `SiteView.tsx`;
  its code is kept at the unlisted `#/site/<id>/3d`). New site paintings come from the brief alone (`paint.py scene-ref`, with an
  earlier painting as the style reference), so their parts for “How sure are we?” must be traced on the painting.
  **Where they were found** (`app/src/Finds.tsx`): every dig site the Paleobiology Database puts in the site's rock group with an
  animal of the painting (`content/sitefinds/<site>.json`, `tools/build_site_finds.py`), on a map of their own in true proportion
  (rough places as dashed rings sized by how roughly they are known) beside this atlas's map of the region; a dig's card gives its
  rock, who dug it and when, what of the painting was found there, how exactly its place is known and the record; each animal's
  card in the painting links to its digs.
- **A painting you can question** (“How sure are we?”, the Evidence view of a site painting; `app/src/Sure.tsx`): a slider from the
  whole painting to only what was found; each part goes to pencil as it passes how sure that part is — first the imagined (the sky,
  the animals as painted, in a moment nobody saw), then the inferred (trees, plants, logs) — and a tap anywhere opens that part's
  decisions. *Where* each part is: `content/regions/<site>.json` and `tools/build_regions.py` (the 3D scene the painting was made from,
  captured kind by kind from the commit that made it, and the moved animals traced on the painting). *How sure*: the brief's
  decisions, through the spots and decisions each part names — never the region file. The pencil drawing is made from the
  painting itself. A new painting needs its regions rebuilt; the export refuses regions traced on another painting.
- Sources (a paper with two authors is cited with both names, “Kutzbach & Gallimore 1989”; three or more, the first and “et al.”: `app/src/cite.ts` in the app,
  the export carrying the second author as `b`): `refs_wanted.txt` (what we want to cite, and which entries each paper supports) →
  `verify_refs.py` → `refs.json` (what Crossref confirmed) → `REFS`/`SRCMAP` in the page.
  Target prefixes: `a:` animal name, `h:` hominin id, `c:` culture id, `d:` drowned site id,
  `p:` period id, `f:` food web, `x:` find id, `t:` family tree id, `j:` journey id, `e:` extinction id, `s:` story id, `k:` empire id, `b:` belief id,
  `r:` trade route id, `w:` great work id, `v:` help or threat id (`data_survival.js`), `i:` inspiration id, `z:` site scene id (`data_sites.js`), `n:` timeline event id (the optional
  sixth element of an `EVENTS` entry; its papers show in the event’s popup, and the build refuses an id with no source), `m:` map layer
  (`plates|seas|terrain|sealevel|ice|rivers|lakes|wetlands|climate|rocks|landcover|history|cities|peoples|time|checks|sound|geoid|sky|fossils`).

## The creature library (22 Dec 2026)

`app/src/creatures/`. Each animal is a sheet of proportions (`sheets.ts`: shares of its length, colours, pattern, mood). A plan turns the sheet into joints and tubes: `theropod.ts` (two legs, with sails and crocodile heads), `beasts.ts` (`quad`, `swimmer`, `serpent`). `draw.ts` holds the hand: ink line, dabs, feathers, fur, the eye. Everything is a function of the sheet and the clock; `still` holds it. `Creature.tsx` is the canvas on a page; with `ppm` it draws at a true scale. `backdrop.ts` is the ground behind the large one.

`content/families/*.json` says who stands with whom, one line about each, and up to three facts with how sure each is and its paper (a key of `refs.json`, matched by `tools/verify_refs.py`). The export stops on an unknown animal or an unverified paper. `own` gives age, size and place to one the atlas has no card for. `FamilyView.tsx` is the page, `#/family/<family>/<animal>`. The ways in: “Animals” beside “Scenes” on the first screen, an animal’s card in a scene, its life card.

They walk (Evan, 22 Dec 2026: “It can’t be like a cardboard cutout floating around”). `gait.ts`: each foot stays planted while the body passes over it, then lifts and swings; two legs half a stride apart, four legs hind-then-front on one side and then the other. Speed follows hip height, set by *T. rex*’s 1.28 m a second (van Bijlert 2021); for the others that is an estimate. A family goes along at one shared speed over passing ground. Snakes slide along their own bends, swimmers beat a tail or row.
**The child who visits** (24 Dec 2026; Evan: “in every scene for Meet the Family, the child has to walk along … and then … touch on the side or … face to face … a friendly interaction”). `Meeting.tsx` paints a family page’s large picture: the animal and a child of today, walking 11.5 seconds, then stopped together 13.5 (`friend.ts`: `ON`, `OFF`). They meet by turns: face to face, a hand on its nose, and at its side. `Friend.think` works the meeting out from the animal’s own body, so a new animal needs nothing added: how far it must bow for its nose to come down to the child, which point of its skin the hand goes to, how low the child must crouch, where to stand. A mammoth holds out its trunk; one on its nest is only met from the front; a person meets palm to palm, and a tall one crouches; at sea the child has a mask and fins and goes under the chin, never across the mouth. The child steers and turns on their own feet (`Mover`), has two small jumps for joy, and is as tall as the reader set on the page (1.0 to 1.5 m, 1.4 if not set). The picture closes in as they meet (`focus`) and draws back. Less motion asked for: a still picture, hand on its side. Animals blink by the clock and shut their eyes as they are stroked (`lidOf` in `paint.ts`, `lid` in a moment); snakes and fish have no eyelids and never do. Each member may name its own country (`land` in `content/families/*.json`: flood, river, lake, swamp, savanna, dry, cold, sea), from what our own scenes and cards say of where it was found. The visit is pretend and the page says so. For checks and films, on the canvas: `visit(t)` goes to a second of the visit, `meets(t)` says how far the hand is from the skin. Check block: `friend`.

**The three children** (24 Dec 2026; `docs/PARTY.md`). `body/clothes.ts` builds each (its measures are in `body/child.ts`) as clothes laid over a body: arms, legs and head; a T-shirt; shorts with two trouser legs; socks, shoes; or a quilted jacket with a collar of fur, long trousers and boots. `body/hair.ts` lays the hair on lock by lock, each lock one ribbon with a mesh of its own that knows how far along it and across it every place lies, so that the painter draws its strokes that way; and makes the three hats, which press the hair under them down (`press`). One set of numbers a child (`SIZE`) makes the outline.
A shape has an id (`kid-big-braids`, `kid-little-curls-wet`, `kid-middle-mop-winter-dino`: `shapeOf`, `CHILDREN` in `cast.ts`), sculpted beside the page when first wanted; colours cost no new shape: `kidSheet(who, look, wet)` in `look.ts` gives the sheet. Freckles and the small dinosaurs on a jacket are paint too: the dinosaurs are the outlines of our own animals (`node app/scripts/prints.mjs` writes `body/prints.ts`). The hand is in `paint.ts`: three flat tones with the edge of a brush, strokes along the form (`fl`, `hs`, `hb`), and a warm line round and inside the shape that swells, thins and is lost in the light (`swell1`). A look is kept as places in the lists of `look.ts`: a new thing goes at the end of its list, and `HOW_MANY` in `walkers.ts` says how many there are. A face has the fewest marks it can: two dark warm ovals with a dab of light, a small soft nose, a short curve of a mouth, a breath of colour on each cheek, two light brows, all painted on the skin itself (`face1` in `paint.ts`; no white of an eye, lash, nostril, lip or tooth: every face that had them was frightening). The head under it is one soft round form with a big brow, low eyes and no jaw (`head` in `clothes.ts`; where each mark lies: `marks` in `child.ts`). `Now.face` moves it: `smile`, `oh`, `brow`, `gaze`.
Hair that hangs free (ponytail, braids, long, straight) swings late: `softNow` in `soft.ts`. See them: `node app/scripts/studio.mjs out.png --face middle:laugh little/girl/4/0/braids/2:oh`. Checked in `bodies.mjs`: whole, fully dressed, two trouser legs, heads that tell their ages, hair that follows and stays out of their backs, hats with no hair through them and hair below, winter clothes with nothing bare, no hat in the sea. A sheet of looks: `studio.mjs out.png --sheet big/girl/6/6/mop/1/1/1/2/3 …` (skin, hair, how it is worn, shirt, freckles, winter, print, hat).

**Who’s coming?** (24 Dec 2026; the design is `docs/PARTY.md`.) `Walkers.tsx`: the button under a family’s picture (beside the line and the dog’s sound, in `.fam-strip`; nothing but the two arrows lies on the picture), its sheet, the walkers at the head of the row (`LineUp`: everybody who comes, at their true height), and the line under the picture (`Happening`), which says whatever the canvas has in `data-caption` and keeps its room when there is nothing. What is chosen is kept by `creatures/walkers.ts` in this device’s own storage (`before-us-walkers`) and goes nowhere else; whatever is found there is made whole first (`whole`, `lookOf`, `cleanName`), so an old or broken one never stops the page. How a child looks is chosen a part at a time (Face, Hair, Outside, Hat), each a few big pictures. The heads are the walkers’ own bodies, seen near (`creatures/heads.ts`, which comes behind the page: `docs/SMOOTH.md`). On a phone the page draws up until the whole picture stands above the sheet. A reader who set their own height stands in the row too, as “You”. A name is only said, never seen: while one is typed nobody is painted again (`Stroll.tsx`, `seenAs`). “Copy a link” copies an address that holds them (`linkOf`; no names), and opening one asks first (`Arriving`). Check blocks: `walkers`, `walkers-looks`, `walkers-kept`, `walkers-link`.

**More kinds, and no empty screens** (22 Dec 2026). A scene's `reach` ([screens wide, high, shifted east, north], 5 × 3 if unsaid; `reachOf` in `scene.ts`) is how
far a reader can pan; the camera stops there. `node app/scripts/populate.mjs` says how many opening-sized screens of that ground hold nothing alive, `--map` draws
which, and `--write <ids>` settles more of the scene's own animals there (`groups`: more places for a kind; never people, hunters rarely). It reads the built
`dioramas.json`, so build first. A new kind needs: a row in `content/places/<id>.json`, a node (and a link, if its food is worked out) in the story's `web`, a cast row
in `content/dioramas/<id>.json` with the same length and zone, a decision in the brief (`newcomers`) with verified papers, a sheet in `cast.ts`, and at Hell Creek and
La Brea a row in `content/behaviours.json`. The notes behind them are in `docs/research/more/`. Sheets can now have a `shell`, a bird's `folded` wing, `earLong` and a
domed skull. Before the hunt that does not fail, the hunter walks up to a place with a clear run (`stalks` in `behave.ts`). Check blocks: `lands`, `behaviour`.

**Kinds of country in one scene** (22 Dec 2026). A `ground` part with an `outline` and a `biome` ({`soil`: two colours, `leaf`, `plants`, `clump_m`, `edge_m`,
`lift_m`, `stone`, `rip`}) lays its own soil and plants, fading into its neighbours over `edge_m`. Keep `rip` at 0.15 or less (more shows a grid) and leaf colours
dull: they come out brighter than given. A `scatter` part with `within: <biome id>` keeps its trees or stones inside one. Tapping bare ground names the country it
is. `__diorama.country(x, y)` says which it is, for checks. Every land scene but the Solnhofen lagoon has four.

**Filling the ground** (23 Dec 2026; Evan: “the maps still don't utilize 95 % of the space”). An empty screen was the wrong thing to count: one lizard filled it.
`populate.mjs` now also says how much of the land has an animal near it that a reader can see (at least 3.5% of the screen long), which was 8 to 30%. `--fill=45 <ids>`
settles herds, pairs and lone animals, quietest screens first, until that share is reached or nobody else fits; it ends at 27 to 49%. Hunters stay few and keep their distance,
fish and specks are capped, and it always gives the same answer. Then `--tidy <ids>` moves in the groups a reader could never reach and thins those that would bump
into each other in five minutes. The `lands` check fails if any land scene falls under a fifth. Run `export-content.mjs` first: it reads `app/public/data`. How many there were is imagined.

**Animals in the round** (`app/src/creatures/body/`, `app/src/diorama/bodies.ts`; 23 Dec 2026; Evan: “It can't be like a cardboard cutout”, “they look bad in movement”).
Every sheet with legs becomes a solid animal: `generate.ts` turns its measurements into a skeleton and soft shapes (`plans.ts` holds *T. rex* and a few by hand), `sculpt.ts`
makes one skin of them in a worker, `pose.ts` bends it, `mover.ts` turns a path into steps, and `paint.ts` paints all the animals of a picture, and their shadows, on
one shared WebGL sheet. A foot that is down stays on its spot of ground. A leg reaching forward leans its ankle back, one left behind lifts its heel, and nobody steps
further than its legs reach. Without WebGL the flat drawings are used. A dead animal is the same body rolled onto its side (`fallen` in `pose.ts`), with the opened flank and ribs drawn over it (`carcass.ts`). Still flat: people, the fliers of the seas seen from the side, and the pictures on cards and in the scene row.
The swimmers of the two seas seen from the side (Khouribga, Pisco) are in the round too: `body/swim.ts` turns the same sheets (whale, swimmer, fish, shark, sea turtle) into rings round a backbone of 13 joints, fins and a jaw.
Fish, sharks and mosasaurs wave from side to side, whales up and down, turtles and plesiosaurs row. The backbone is laid out in steps of one length, so a hard turn bends it and does not stretch it. `side.ts` paints a frame’s swimmers together, with the water’s colour over the far and deep ones (`mist`), ripples of light (`glint`) and an inked edge (`ink`).
An animal that wades stands on the bed the ground is painted with (23 Dec 2026): `bed` and `depth` in `diorama/lands.ts` say how deep the water is at a point, and the painter, the body and the pace all ask them. As much of the animal is under as the water is deep; what is under fades with depth; it goes in no deeper than its hips (`HIPS`) and keeps off drift logs; it slows to under half its pace there (`slowed`: that water drags is physics, how much is our estimate); rings spread from its legs and string out behind as it walks. Rocks and trees do not ask the ground’s height yet. Check: `--only wading`.

The swimmers of the waters seen from above are in the round too (23 Dec 2026). `creatures/swimmers.ts` holds a sheet for each by its name in the scenes, and `body/forms.ts` the shapes no other plan covers: gars, coelacanths, lungfish, armoured fish, sawfish, catfish, early whales, sea cows, crocodiles, a champsosaur, a diving bird. `diorama/bodies.ts` asks for them with the walkers. Colours are imagined. What flies has a body too: `body/fly.ts` makes one from the look of its kind (`FlyLook`, in `diorama/figures.ts`), a bird’s wing feather by feather, a pterosaur’s and a bat’s as skin on their finger bones, beating by `beat()` in `diorama/flight.ts`. In the two seas seen from the side the fliers are still the painted ones. All of these are seen from nearly overhead (`OVER` in `bodies.ts`), so both sides show, and lit in strokes like the ground (`brush` in `paint.ts`): smooth light, an even outline and a side view lost to the old flat paintings in all five pairs a judge saw, and this won all five. Snakes, people and animals without a backbone are still drawn flat; `scripts/bodies.mjs` fails if any other animal in a scene has no body.
How finely an animal is cut goes by its size on the screen (`DETAIL` in `paint.ts`): about one triangle to four pixels. Shadows use the plain cut. More than that is not seen and made every land scene draw two to five times slower without a graphics chip (the `diorama` check counts frames).
The animals without backbones are in the round too (`body/spineless.ts`, 23 Dec 2026): one maker for each kind of build (*Anomalocaris*, trilobites, fronds, sponges, shrimps, millipedes, *Arthropleura*). Each limb is joined at its root and moves in turn with its neighbours; fronds only sway, and what was fixed to the sea floor stays put. A millipede lies along a slowly moving curve (`crawls` in `diorama/bodies.ts`).
**The heroic look** (Evan, 27 Dec 2026: “every animal has a purpose, has a passion”). Principles of heroic oil painting, no painter's picture copied: a dark mass against one blaze of light, a low eye, weather, bone and muscle under the skin, small eyes under a brow. Hell Creek, standing in it, has it first.
- Light: `oil` in a land's air (`land/paint.ts`, `WASH_F`) lays the finished picture down in brush strokes, 0 to 1, and the sky is then painted larger (`700`). Its sky keys are in `places/hellcreek/index.ts`.
- Camera: `near` on a cue (`engine/director.ts`, `by`) comes in low on the first animal it names, 1 for not at all, smaller for nearer; `past` keeps it from being pushed about by animals behind it. `node app/scripts/place.mjs hellcreek` fails if an animal turns right round between two pictures.
- Bodies: `look` in `body/plans.ts` changes one animal's brow, lids and cheek from its kind's (`faces.ts`). Scaly animals over 4 m get folded hide (`packOf`, `body/paint.ts`).
- Armour: `armourOf` (`body/build.ts`) sets an ankylosaur's plates (`scute`, the same file) on the hide itself. Low keeled plates are documented; where each lay is inferred, since none was found in place on *Ankylosaurus*. `bodies.mjs` fails if they sink.

Check: `node app/scripts/bodies.mjs` (all that walk and swim, without a browser, 15 seconds) and the block `bodies`. `CHECK_DIST=<folder> node app/scripts/check.cjs …` checks another build.

**Something to do when they stop** (`busy` in `behave.ts`; 23 Dec 2026; Evan: “the creatures need more animation”). A standing animal's stop is cut into spells of five to
eight seconds, one thing in each: graze (only those the food web feeds on plants, `grazes`, written by `export-content.mjs`), look round, sniff, shake, swish, call, or lie
down on a long stop. Each eases in and out and is put down when something moves near. A harmless neighbour gets a look, not a stare. Which comes when is a fixed scramble of
who it is and which stop it is. Where a scene has a behaviour grid, the grid decides and this only fills the pauses. Block: `bodies`.

**From an animal to its scene** (23 Dec 2026; Evan: “with one more button press from that card view of the animal, go to the scene that it lives in”). `atHome` in `export-content.mjs` finds the scenes an animal lives in, by its name alone, and writes them on its life card (`sc`) and its family member (`scenes`). The button is on both. A relative with no scene says so and offers the scene of the nearest relative that has one, by name. Block: `home`.

**How fast time runs** (`app/src/Speed.tsx`, 23 Dec 2026; Evan: “a speed slider / toggle to speed up time”). In a scene: stopped, usual, 2, 4 and 8 times as fast. The scene is a formula of its clock, so a faster clock is the same day sooner, and changing speed never jumps. On the globe it shows while time plays, from a quarter to four times. Not shown to a reader who asks for less motion. Block: `speed`.

**The great snake's day** (`app/src/diorama/ambush.ts`, 22 Dec 2026). A scene's `ambush` names a snake and what it hunts, and writes their day out by the clock: `way`
is the line the snake lies along, `slides` how far along it its head has come, `comes` the small one's walks to the water, `strikes` a miss and a catch, `under` and
`up` when it goes down and comes back. The pose carries `body`, the place of every part of the snake (kept at its true length) with how far each lies under water and
whether it goes over or under what it holds, and how high a loop is lifted. It is painted as one solid body (23 Dec 2026): `creatures/body/snake.ts` makes one skin on 49
joints, `diorama/serpent.ts` says how high each part lies (belly on the ground, floating low in the water, loops over and under), and `solids()` in `bodies.ts` lays the skin
along it. What is under water shows through it, fainter with depth. Loops are painted a second time, only their raised parts, on top of what they hold. Eoconstrictor at Messel
has no written day: it slides along bends that stay where they are on the ground. `snake()` in `figures.ts` is the old flat drawing, kept for machines with no WebGL. Other walkers keep clear of its line. The `ambush` check
measures all of it. The hunt is `imagined`, and a line on the screen says so.

**Crocodiles from above** (`app/src/diorama/crocs.ts`, 22 Dec 2026). A cast member's `croc` gives the skull's share of the length, the snout's share of the skull, how wide
the snout is (0.2 a needle, 1 a shovel) and `bare` for one without plates. Seven scenes use it.

**What is drawn, and when** (22 Dec 2026). Only animals in or near the picture are worked out and drawn. A new pose may take 5 ms of each picture in all (`hurry` in
`figures.ts`); past that an animal keeps the pose it had. `all: true` lifts the limit, for the same-picture check.

**What flies** (`app/src/diorama/flight.ts`, 22 Dec 2026). A flier's `plan` names a look (`FlyLook`): feathers, stretched skin, a bat's wing or an insect's, with its
beak, neck, crest and tail. The arm beats and the hand follows a moment later; `glide` is how much of the time it only glides. Everything goes by the scene's clock.
Its shadow is the same drawing, dark, on a sheet of its own. Colours are imagined.

**A sea seen from the side** (`app/src/diorama/side.ts`, 22 Dec 2026). A scene with a `side` block is drawn as a cutaway instead of a plan: `line` and `floor` are heights in metres, `cycle` the length of its day in seconds, `sky`, `water` and `sand` its colours from top to bottom, `bones` old skeletons on the floor, `spit` the second at which a hunter brings up worn bones. `y` is height, not north. Each animal has `swims`: a `path` set moment by moment for the leads, or a round (`homes`, `half`, `lap`), with `breath` for what must come up for air, `lane` for how far behind the glass it is, `school` for a shoal, `shy` for what gives way, `dies` for the one fish that is caught. The leads follow their paths. The shoal and the shy ones steer: their day is swum once when the scene opens, a tenth of a second at a time, then looked up, so one moment is always one picture and the day comes round. The scene needs ground parts named `sky`, `surface`, `bright`, `deep`, `floor`, `layers`, `skeleton`, `worn` (`partAt`), or `stone` in place of the last two where the floor is mud.

**The megalodon sea** (`pisco`, 22 Dec 2026; Evan: “Yes from the side Maybe?”) adds to `side`: `mud` (soft banks, ash lines and older beds in place of sand), `stone` (an older whale wrapped in rock: place, length, depth), `sinks` (which whale goes still, and the seconds it dies, lands, is covered, and the next one swims in) and `clouds`. `swims` gains `paths`, one for each of a kind, and `plunge`, for birds that dive at the shoal. Whales, seals and the big sharks have a painter of their own (`creatures/whale.ts`): whales beat their tails up and down, sharks from side to side. A whale’s head picks its shape (`head`: sperm, beaked, baleen, dolphin, seal, shark). Checks: the block `sea`, which runs on every scene with a `side`.

**Solid everywhere, with fur and feathers** (23 Dec 2026). `creatures/Creature.tsx` (family pages, cards, front door, Play's picker) paints the scenes' own solid bodies, through `creatures/crowd.ts`: all that are due in a frame go to `paintAll` together. The first picture is measured (`extent`) so tusks and tails fit the card. `data-solid` says which kind was drawn; flat only without WebGL. A brooding Citipati sits inside `nest`. Hair is drawn in `body/paint.ts`, shader mode 4: the skin is painted again up to 14 times, each a little further out and combed back, keeping only strands; its length is the sheet's `fur` (0.013 for fuzz, 0.03 for shaggy, 0.008 for feathers when none is given). It shows from 180 px long. A slow device draws fewer layers (`keepUp`), then none; a still picture has them all. Wings, tail fronds and leg wings are single feathers (`quills`, made by `feathers` in `generate.ts`, shaped by `feather` in `sculpt.ts`, stuff 18). A cat's cheeks, whisker pads and short lips are `CAT_FACE`. Spinosaurus's sail and tail are one line of spines. A rod marked `fin` is skin over spines: it is painted in the sail's own colours with the spines showing (`info.w`). Every eye has a dark rim, its own light and one bright point, so a face reads when small; ivory stays warm in the shade; a nose is dark only at its tip. A picture that stands still has one foot of each pair a little ahead (`stood`). Blender (as the `bpy` package) does run here; it was not used, because its fur is for still pictures and films, not for an animal drawn live on a phone.

**A river seen from the side** (`app/src/diorama/bank.ts`, `bankplants.ts`, 23 Dec 2026; first at `gadoufaoua`). A `side` block that has a `bank` is a river cut by glass at z = 0, with its bank behind. x runs along the river, z is metres back from the glass, and a thing z metres back is drawn `1/(1 + z/far)` of its size. `shore` is how far back the water’s edge lies, `rise` how the bank climbs, `trod` the drinking place where nothing grows, `gap` where the far trees open, `sunk` drowned trees. Walkers carry `treads`: `[second, x, z, act, turn]` through one day (`cycle`), two entries at one place meaning it stands there doing the act (`drink`, `graze`, `look`, `rest`, `eat`, `strike`, `start`). A path with a z below 0 follows the water’s edge. Swimmers are the seas’ own (`side.ts`); `leaps` lets one leave the water at given seconds and `bursts` paints its splash. Pterosaurs over it are the same solid bodies as elsewhere, seen level (`airBodies` in `bodies.ts`). The `bank` check walks the whole day: nothing jumps, sinks past its hips or stands inside another; the young keep by a grown one; the hunt misses; one fish is caught.

**A cold lake seen from the side** (`jehol`, 23 Dec 2026) is the same view with a `bank` that also has: `lake` (the words say lake, and the ground under it is `pages()`: mud in layers thin as paper, pale beds of ash, and here and there a page lifted to show a fish or a feather), `cones` (volcanoes far behind: `[x, tall, wide, steam]`, in metres on the picture), `cold` (pointed cone trees only) and `snow` (0 to 1, how much lies about), `weeds` (`[x, wide, tall]`, plants of the shallows). `side.flat` levels the floor. `far` sets the size of the whole country: clouds, sky, footprints and undergrowth scale by `far / 20`. An act’s `snow` makes it fall, in the air only. The `bank` check runs on every side view with a bank; what only a river with a bursting crocodile can show is asked only where `bursts` is set, and the lake has three checks of its own.

**A cave seen from the side** (`denisova`, 23 Dec 2026; `app/src/diorama/cave.ts`) is the same view again, dry: `bank.dry` (no water), `cave` (the cliff’s depth, its mouth, its upper edge `top`, a shelf `ledge`, the rock’s four colours, and `fires`: from, to, x, z), `hills`, `steppe` and `winter` (when snow lies). What stands deeper than the cliff is painted before it and seen through the mouth, so whoever walks in goes into the dark. A fire’s light falls on whoever stands near it (`glow` in `bankBodies`), and far animals take the colour of the air. In the cast: `looks` names the body of each one of a kind (a woman, a man, a child), `ledge` keeps a kind on the shelf, `carries` says when one has a bone in its jaws, and a tread `[t, x, z, act, turn]` can turn an animal as it stops. People and hyenas are never home together; the `cave` check asks that all the way round the loop. The scale bar measures at the cave’s depth and says so.

**The human family** (`content/families/humans.json`, 23 Dec 2026): twenty-four kinds, `tall: true` (sizes are heights), each with its own `land`. Bodies are `body/people.ts`, their walk and hands `body/stride.ts` (`busy` with `what`: point, show, work, tend, crouch, carry, shade, ride); at a stop each does what its sheet’s `tool` or `gest` gives (`habit` in `crowd.ts`). On this page nobody crouches: at true sizes, someone down on their heels looks small. `chest` runs from 1 (a funnel over a broad pelvis, the early ones) to -1 (a barrel, with shorter forearms and shins, the Neanderthals). Hair of their own thins on the chest and belly (`bald` in `paint.ts`). Heights nobody knows (`guess`) are shown as “about”. On small tiles a person is a portrait (`bust` in `Creature.tsx`). A scene’s animal finds its card by its name, by `card` in the scene’s file, or by a card that already names that scene.

**Dinosaur Park’s ground and herds** (23 Dec 2026): each dead tree has its own shape from `snagOf(seed)` in `lands.ts`, used by the tree and its shadow; reeds have dark heads only after 60 million years ago (`tr.heads`). In `behave.ts` a herd opens closed up round its first animal, a hunter opens at an old body where there is one (`dine`), and a charge passes to the nearest grown animal with a clear run. Every animal asks about everyone in its way, not only the first it finds, and one running flat out stops short of whoever stands there: `inWay` and the line after it.

In a scene, `cast.ts` says which sheet each animal is drawn from (`DRAWN`; its own sheets start `c-`), and `posed` in `diorama/figures.ts` draws it mid-stride. Finished poses are kept and shared (24 to a stride), because drawing every animal each frame cut the frame rate to a quarter. `strideM` ties steps to ground covered. Only an animal with no sheet falls back to its outline, and only then is an artist credited.

To add one: a sheet, a line in its family’s file, its paper in `refs_wanted.txt`, then `node app/scripts/check.cjs --only family`, which draws every member, looks for a cut edge and compares its length with its card’s.

## Network

This environment reaches GitHub, npm, PyPI, Crossref, `zenodo.org` (allowed 17 Nov 2026),
`api.phylopic.org` and `images.phylopic.org` (24 Nov 2026) and `api.pixellab.ai`. `generativelanguage.googleapis.com` (the
paintings) works once Evan saves the Gemini key as a network secret for it. Cloud sessions do **not** reach `www.earthbyte.org` or `paleobiodb.org`; **Evan’s Mac (local sessions, since 25 Nov) reaches both, and `macrostrat.org`**. Elsewhere, releases in `docs/PLAN.md` that need them say
so, and the host has to be approved by Evan first. Public GitHub repositories can be cloned with
`git clone` even though the GitHub API is scoped to this project — search them with
`gh api -X GET search/repositories` first: that is how the ancient-coast data was found when the
usual hosts were closed. Check each dataset's licence before using it.

## Texture packs (24 Dec 2026)
`tools/textures/bake.py [names]` (numpy and PIL) makes seamless 512-pixel tiles in `app/public/tex`: red and green the surface's slope, blue its tone (half is neutral, so whatever is under it keeps its colour), alpha the shape of a leaf (four sprays to a sheet). `app/src/textures/packs.ts` loads them once and gives each WebGL canvas one texture array on unit 7 (`packsOn`, `packsFor`, `GL_PACKS` with `pk`/`pkg`); `pictureOf` gives one to a plain canvas. Used by: the animals (`creatures/body/paint.ts`, `packOf`), the scene you stand in (`walk/stage.ts`), the ground seen from above (`terrain.ts`, `STROKE`), crowns, ferns, trunks and boulders (`diorama/leaves.ts`, `lands.ts`, `draw.ts`, `bankplants.ts`), and everything that keeps still in a scene seen from the side (`diorama/dress.ts`, which passes over the finished painting once and costs nothing while it moves). Order matters: a new pack goes at the end of `PACKS`. If they do not load, every painter falls back to its strokes. `document.documentElement.dataset.packs` is 1 when they are in, 0 if they failed; `__diorama.ready()` waits for either. Check: `--only packs`.

## The 3D land (24 Dec 2026)
Meet the Family walks through real country. `app/src/land/world.ts` holds each land as numbers (`COUNTRIES`: rock, soil, relief, river, plants, air) and its landmarks (`MARKS`); heights are worked out once in a worker for 1,280 m that join on to themselves. `land/shapes.ts` makes each plant, stone and landmark once; `land/paint.ts` is every shader; `engine/stage.ts` paints it all through one camera, one sun, one air and one wind, and `creatures/Stroll.tsx` says who is where and moves the camera. Families name their land in `content/families/*.json` (`land`). A device that cannot paint it gets the older painted country (`Meeting.tsx`), so a page is never empty.
- Look at a land in seconds, without a build: `node app/scripts/country.mjs out.png dry,swamp citipati 40 side` (`front`, `low`, `wide`).
- A new land: copy the nearest one, change the numbers, give it a landmark in `MARKS`, look. A new landmark: one branch in `shape()`, one unit tall. Pits: `under` is a uniform's name; the place on the path (z 0) stays level, because feet stand there; `MARKS` go first in a land's plants, so never reach for `plants[0]` after them.
- The same moment gives the same picture. `visit(t)` on the canvas goes to a moment; `data-shown` says which moment is on the page; `data-stage` says the 3D land painted it.
- Its checks are in the `friend` block. Not measured yet: speed on a real phone. The picture gets coarser by itself where a device cannot keep up (`keepUp`).

**Tiles** (24 Dec 2026). A small animal in a row (under the globe, under a scene, “be this animal”, a site’s cast) is `creatures/Tile.tsx`: a kept picture, `app/public/doors/beasts/<id>.webp` (`<land>-<id>.webp` for a family’s tile), and the living one over it while a pointer, a finger or the keyboard is on it. `node app/scripts/tiles.mjs` (after a build) paints those that are missing or out of date, a second or two each; `--all`, or names, for more; `--check` only says. `made.json` keeps a hash of each animal’s sheet, body and rough sculpture, and the check `tiles` fails when an animal has changed and its picture has not. Change only what lights or colours every body (`body/paint.ts`) and no hash moves: use `--all`.

## How the app arrives (24 Dec 2026)
Each screen is a piece of script of its own (`app/src/App.tsx`, `pieces.tsx`): `piece(() => import(…), what to show meanwhile)`. Nothing in `App.tsx` may import a screen, a place or an animal by itself, or everybody fetches it; `import type` is free.
- **The short list.** `export-content.mjs` writes `src/content/index.json` (names, times, places, who is there, which body each animal has) and one file for each place (`src/content/site/`) and each scene (`src/content/diorama/`). `src/atlas.ts` gives them: `SITES` at once, `siteOf(id)` and `sceneOf(id)` when asked. Never import `sites.json` or `dioramas.json` in the app: they are for the checks and the tools.
- **Which piece for which address.** `vite.config.ts` writes the list into `index.html`, whose few lines of script ask for this address's pieces together, before the app has started. A new screen: add it to `SCREENS` there and to the routes. The globe has its own copy of three.js, cut down to what it calls (`?globe`).
- **Waiting.** `Coming` is the screen's own dark, and its words show only after a quarter of a second. A piece that will not come loads the page again once in ten minutes, then says so. `publish.mjs` keeps the last release's pieces for one release, for pages still open.
- **Before the tap.** `ahead.ts` fetches what the next tap needs once the page has settled, one file at a time behind everything else, and not for a reader who saves data. The globe's cards (`GlobeCards.ts`) come as soon as it has drawn its first moment.
- **Paintings** have three sizes: `painted/thumbs` (the timeline), `painted/cards` (a card, 880 wide), and the whole one when it is opened. `tools/build_thumbs.py` makes the first two; `src/pictures.ts` names them.
- Its checks are the blocks `smooth` (sizes, a slow piece, a lost piece, what is fetched ahead), `smooth-frames` (the globe) and `smooth-scenes` (a scene, a place, a family: what each brings, what a frame asks for): counts, so a busy machine cannot make them lie. `node app/scripts/smooth.mjs <dist>` times it by hand.
