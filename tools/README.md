# Tools

See `../CLAUDE.md` for the working rules and `../docs/PLAN.md` for what is next.

`dino-explorer.html` is a single self-contained page — open it in a browser; no build step is needed to use or edit it. Animals, periods, the human family and the time scale are plain data near the top of the main `<script>`; edit them in place.

The page is built from `tools/source/` with one command:

```
node tools/source/assemble.mjs dino-explorer.html
```

It checks every animal (fields known and present, dates inside its period, valid fossil sites) and prints a count. Until 25 Nov 2026 the animals and periods were spread over the original page (`original.html`) and six files of additions and corrections; they were merged once into `content/` (the page built from it was byte-for-byte the same) and those files removed — `git log -- tools/source/data_fix.js` has the history. Where to edit:

| File | Holds |
|---|---|
| **`content/animals/<period id>.json`** | **Every animal, one file per period** (the period it is listed under): name, emoji, diet, size, habitat, lived, `t` [first, last] Ma, `g` kind, `c` lineage path, means, fact, know, debate, taxonomy, discovery, keyResearchers, citation, `weird`, `sites` [[lat, lon, label]]. An unknown or empty field stops the build. To add an animal, add an object to its period’s file |
| **`content/periods.json`** | **The periods**, oldest first: name, dates (`start`, `end`, ICS December 2024, rounded), descriptions, map title, `lifeNote` for a span with no named fossil, and the Insights panel (`insight`, with `ext` for a mass extinction) |
| **`content/briefs/<site>.json`** | **The reconstruction brief of each site scene**, written before any painting: five layers (place, landscape, life, moment, discovery) of decisions, each with its words for the reader, its status (documented / inferred / imagined), its reason, its verified papers, the alternatives, and how it is painted (`picture`, `not`, `spots`); life decisions say whether the evidence puts the animals `together`. The build refuses one that breaks the rules (`tools/briefs.mjs`); the painter's prompt and the art reviewer's checklist are built from it; `node tools/briefs.mjs --ref <paper>` lists what rests on a paper |
| **`content/geology.json`** | The geology cards (Geology tab) and where each is pinned (`at`, or null) |
| `data_class.js` | The lineage path shown for each group of the human family |
| `data_hominins.js` | The human family and its turning points |
| `data_periods.js` | Famous fossil sites (Insights tab pins), map labels, oceans, Ice Age notes |
| `data_time.js` | Epochs, ages and timeline events (an event with an id, its sixth element, cites its papers under `n:<id>`) |
| `data_cultures.js`, `data_drowned.js`, `data_foodweb.js` | Ways of life, drowned sites, food webs |
| `data_finds.js` | The Finds tab: the history of fossil discovery |
| `data_you.js` | The reader's own line through time, eruptions and impacts on the map (`SPARKS`; each names, as its ninth element, the timeline event that carries its sources), the drift journey |
| `data_stories.js` | “Watch the Earth being made” stories in the Geology tab (the Great Lakes so far) |
| `data_mammals.js` | The Age of Mammals, epoch by epoch: a chapter (title, map title, Insights) for each epoch from the Paleocene to the Pliocene; sources under `p:<epoch>` |
| `data_history.js` | Empires, kingdoms and beliefs of the last 5,500 years (Humans tab) |
| `data_sites.js` | Life at the site: one fossil site at its own time, every animal from the site’s paper, drawn as a silhouette (`sil`, a key in `SIL`), known lengths to scale and as bars; sources under `z:<id>` |
| `data_mapfauna.js` | Life on the map: the animals that walk, swim and fly round their own fossil sites when the map is zoomed in (`LIFE_ON_MAP`: card name, body plan, length, land/sea/air/shore, and a group only with the card’s reason); the build refuses a name with no card, an unknown plan, or a group without words |
| `creatures.js` | How those animals are drawn from above (`CREATURES.PLANS`: one body plan per kind — theropod, ceratopsian, sauropod, mosasaur, pterosaur, mammoth …); preview any plan by drawing it on a canvas with `CREATURES.draw` |
| `data_survival.js` | What helped people and what threatened them, by time (Humans tab, “At this time”); sources under `v:` |
| `data_extinctions.js` | The Extinctions view: one entry per event, with its scene and its steps |
| `data_trees.js` | The family trees: branches, the feature each one added, and which lineage paths hang on it |
| `data_climate.js` | Global temperature, one value per million years (Scotese et al. 2021) |
| `refs_wanted.txt` → `refs.json` | References we want to cite → what `verify_refs.py` confirmed in Crossref |
| `engine.js` / `app.js` / `style.css` / `body.html` | Map renderer, page logic, styles, markup |

Two blocks inside the page are **generated** and marked `GENERATED … do not edit`:

| Block | Made by |
|---|---|
| d3-geo (map projections, ISC licence) | `npx esbuild tools/d3entry.js --bundle --minify --format=iife --global-name=d3` (after `npm i d3-geo@3 esbuild`); written to `tools/source/d3-geo-bundle.min.js`. `geoProjection` was added for the gravity shape (d3-geo 3.1.2; the rest of the bundle is byte-identical) |
| `PLATE_DATA` (moving continents) | `build_plates.py` → `encode_plates.mjs` → `cut_plate_seas.py` |
| `SHELF_PACKED` (Ice Age shorelines) | `build_shelf.py` |
| `RELIEF_PACKED` (today's high ground) | `build_relief.py` |
| `LANDCOVER_PACKED` (today's landscapes, from measured climate) | `build_landcover.py` |
| `ROCKS` (deep-time climate from dated rocks) | `build_rocks.py` |
| `SEAS_PACKED` (seas over the continents, 540 Ma → today, one map every 5 Myr) | `build_seas.py` (rebuild it whenever `PLATE_DATA` changes) |
| `DEM_HAVE` + `tiles/dem/` (ancient heights and depths: a mesh and 109 maps, about 1.2 MB) | `build_dem.py` (rebuild after `build_seas.py`) |
| `FOSSIL_HAVE` + `tiles/fossils/` (fossil finds per hex tile and 5-Myr slice, from the Paleobiology Database, CC BY 4.0; 109 files, under 1 MB) | `build_fossils.py --fetch` (downloads ~350 MB of records in pieces into `~/.cache/before-us/pbdb`, or `$PBDB_CACHE`; half an hour; needs `paleobiodb.org`, which Evan's Mac reaches) then `build_fossils.py` (counts them; seconds). It prints which settings it calls sea, shore and land and the biggest groups left as “other” — read them after a fresh download |
| `FINDS_HAVE` + `tiles/finds/` (real dig sites for the pin card's “nearest real dig”: every Paleobiology Database collection dated within 20 Myr, by 10° square of today's map, raw-deflated JSON; 401 files, 3.7 MB) | `build_finds.py` (reads the same cache as `build_fossils.py`; 15 s; fetches nothing) |
| `APWP` in `apwp-data.js` (where the magnetism of rocks puts the south pole every 10 Myr, 0–320 Ma, in southern African coordinates, with its 95% circle: Vaes et al. 2023's global polar wander path; the pin card's latitude range and the bench's `apwp` score; and `APWP.c`, the authors' plate circuit — each plate's rotation beside southern Africa every 10 Myr — for the authors'-way latitude and the bench's `apwpOwn`) | `build_apwp.py <V23_gapwap.xlsx> <Euler_poles_plate_circuit.csv>` (the authors' table and circuit, Zenodo 10727855, CC BY 4.0, 16 KB and 231 KB, downloaded once by hand into `~/.cache/before-us/vaes2023/` with Evan's OK; standard library only) |
| Each card's fossil record, for “How do we know?” (`content/pbdb_record.json`: fossils and dig sites in the Paleobiology Database, who named it, the age of the rocks most of them come from) | `build_record.py [--fetch]`: counts from the fossil cache of `build_fossils.py`; who named it from `taxa/list` (show=attr; ~9 requests, names only; cached as `~/.cache/before-us/pbdb/attr.json`) |
| The real dig sites of a site painting's animals (`content/sitefinds/<site>.json`: name, place and how exactly it is known, rock formation and group, who dug it and when, the database's reference, what of the painting and what else was found) | `build_site_finds.py <site> [--fetch]`: the fossil cache of `build_fossils.py` filtered to the site's box, age and rock group, and the digs' own records from the Paleobiology Database (one request, dig numbers only; cached as `~/.cache/before-us/pbdb/<site>-colls.json`) |
| Where on Earth those digs are (`app/public/painted/<site>-finds-map.jpg` and `.json`) | `node app/scripts/capture-finds-map.cjs <site>`: this atlas's own map of today around them, with the dig map's area marked |
| A site painting's parts and pencil drawing (`app/public/painted/<site>-regions.png`, `-regions.json`, `-pencil.jpg`), for “How sure are we?” in the new app | `node app/scripts/scene-regions.cjs <site>` run on the app **as it was when the painting was made** (a worktree of that commit, its meshes named), then `~/.venvs/dino/bin/python -I tools/build_regions.py <site>` with the animal outlines in `content/regions/<site>.json`; it stops if the capture is not the painter's guide pixel for pixel |
| `content/pbdb_ages.json` (each one-genus card's first and last appearance and family in the Paleobiology Database; the build checks every card's dates and family line against it, with reasons for differences in `content/ages_reviewed.json`) | `build_ages.py --fetch` (about a dozen API requests; needs `paleobiodb.org`). After it, run the build: a new difference stops it until the card is fixed or a reason is written down |
| `RIVERS_PACKED` (today's rivers, lakes and salt pans; Natural Earth 1:10m) and `PHYS_NAMES` (`regions-data.js`: names of ranges, plains, deserts, wetlands, deltas, salt pans) | `build_rivers.py` (`~/.cache/before-us/ne10`) |
| `WETLANDS_PACKED` (`wetlands-data.js`: the world's great marshes, swamps, floodplains and deltas, with their dry islands as holes; GLWD v2) | `~/.venvs/dino/bin/python -I tools/build_wetlands.py` (`~/.cache/before-us/glwd2/…/GLWD_v2_0_main_class.tif`; needs numpy, tifffile) |
| `CITIES_PAST` (`cities-data.js`: the great cities of the last 5,700 years with Chandler's and Modelski's counts, and the old names of the most famous) | `build_cities.py` (`~/.cache/before-us/cities`: Reba, Reitsma & Seto 2016, figshare) |
| `PEOPLES` (`peoples-data.js`: the nations of the first peoples of the Americas and Australia by their languages; about a hundred named first) | `build_peoples.py` (`~/.cache/before-us/glottolog/languages.csv`, Glottolog CLDF) |
| `GREEN_SAHARA` (`greensahara-data.js`: northern Africa and Arabia 6,000 years ago, Hoelzmann et al. 1998) | `build_green_sahara.py` (`~/.cache/before-us/hoelzmann1998/sah_6k.txt`) |
| `ICE_VEG` (`icevegetation-data.js`: the world's vegetation at the last glacial peak, Ray & Adams 2001) | `build_ice_age_veg.py` (`~/.cache/before-us/ray2001/world_cont_shp.zip`) |
| `QUAT_SL`, `ICE_SLICES`, `ICE_PACKED` (sea level and ice sheets of the last 3.6 Ma) | `build_quaternary.py` |
| `SHELF_RIVERS` (rivers across the dry sea floor, per ice outline) | `build_shelf_rivers.py` (after `build_quaternary.py` and `build_rivers.py`) |
| `GEOID` (today’s gravity shape, 2° grid, smoothed; the globe’s “real shape” view) | `build_geoid.py EGM2008_2p5arcmin.nc4 tools/source/geoid-data.js` — the file is in Zenodo 10.5281/zenodo.14537811 (CC BY 4.0); needs `pip install netCDF4` |
| `HILL_HAVE` + `tiles/relief/` (terrain light and shadow, 3 levels) | `build_hillshade.py` |
| `app/public/earth/today-*.jpg` (the living globe today: NASA’s Blue Marble land and sea floor; Natural Earth’s shaded relief, 8,192 and 4,096 wide) | `build_globe_today.py` (from the PyPI package basemap-data 2.0.0, MIT; the pictures NASA, public domain, and Natural Earth, public domain) |
| `COAST_HAVE` + `tiles/coast/` (detailed modern land and coastline) | `build_coast.py` |
| `SIL` + `tiles/sil/` (animal silhouettes for the site scenes, from PhyloPic, with artist and licence; CC0, public domain or CC BY only) | `build_silhouettes.py` (all of `WANT`), `--only k1,k2` (just those); needs Pillow and the two PhyloPic hosts |
| `ICONS` (`icons-data.js`: the line icons the page uses) | `node tools/build_icons.mjs <lucide-static 1.70.0>/icon-nodes.json` after changing `icon_map.js` (install the package in any scratch folder with `npm i --ignore-scripts lucide-static@1.70.0`) |
| `tools/paint/art.json` (every AI picture: what it shows, the science it follows, its review and sign-off) | `python3 -I tools/review_art.py build`, then `review`, `repair` (paints failures again with the reviewer’s objections), `report`, `hold`, and Evan’s `approve` / `reject`; the app shows only pictures that passed. See `docs/ART.md` › Every picture is checked |
| `PAINT` (`paintings-data.js`) + `tiles/scenes/` (AI-painted landscapes behind the site scenes; no animals) | `python3 -I tools/paint.py site <id> [--n 3] [--pro] [--dry-run]`, look at every candidate, then `tools/paint.py choose <id> <n>`; needs the Gemini key as a network secret |
| `SILA`, `SILI` + `tiles/sil/p/` (a silhouette for every animal card that has one: own, one member of the group, or a relative) | `build_silhouettes.py --animals cards.json picks.json [--resume]` (choose; `cards.json` is `[{n: name, path: [...]}]` from the page’s `ALL`, without the human family), look at every pick on contact sheets, correct `NAMES`/`GROUPS`/`BAD`, then `--fetch picks.json` (download once per drawing, 320 px, and write the data) |

**Tiles beside the page.** `tiles/relief/` (about 3.3 MB of grey JPEGs) and `tiles/coast/` (about 1 MB of
packed text) are the only files the page loads besides itself, and only when you zoom in. They are
served by GitHub Pages next to the page. Opened straight from disk the page still works: the terrain
images load, but the detailed coast does not (browsers will not `fetch` local files), so the plate
coastline is used.

## Rebuilding the seas over the continents

```
pip install numpy netCDF4 pygplates pyshp
git clone --depth 1 https://github.com/js-arias/gml-kocsis                         # only its equal-area pixel grid is used
# PaleoDEMs (1°, CC BY 4.0): Scotese_Wright_2018_Maps_1-88_1degX1deg_PaleoDEMS_nc.zip from https://zenodo.org/records/5460860
# PaleoCoastlines v7.1 (CC BY 4.0) and the PALEOMAP v19o_r1c model: in
#   https://github.com/adamkocsis/2019-07-04_paleoCoastlines → data/PaleoMAP/2020-08-10_v7 (CS/, CM/, PaleoCoastlines_v7.1.zip)
python3 -I tools/build_seas.py gml-kocsis <netCDF dir> <paleomap_model_v19o_r1c dir> <2020-08-10_v7 dir>
python3 -I tools/build_dem.py  gml-kocsis <netCDF dir> <paleomap_model_v19o_r1c dir>     # always after build_seas.py
```

Every pixel of the grid gets its PALEOMAP plate, is carried to each 5-Myr age with the PALEOMAP v19o_r1c
rotations (the model both sources were made on), and is read there: the **elevation map** gives the
coast (0 m) and the continent's edge (−1,400 m); the **coast map** of Kocsis & Scotese (2021), nearest
in age, gives the sea at its highest (pushed out to every sea creature's fossil). Classes: 0 deep ocean
or no ground, 1 sea over the continent, 2 land, 3 land the sea reached at its highest (drawn as blue ripples).
`build_seas.py` then ties each pixel to one of *our* plate families with the same rule as `attach()` in
`engine.js` — so rebuild the seas after the plates, and `build_dem.py` after the seas (it takes the
pixels, their order and families from `seas-data.js`).

Two things that cost time in the review of 18 Nov 2026:
- **pygplates silently reads nothing** from eight of the 162 PaleoCoastlines shapefiles (CS 155, 160,
  165, 170, 185, 195, 250, 325 Ma). `build_seas.py` reads them with pyshp instead (it agrees with
  pygplates exactly on the files pygplates can read) and stops if any file yields no outlines.
- **The ready-made pixel version** in `gml-kocsis` (`kocsis-landscape-unrot-*.tab`) behaves like the
  elevation maps' coast, not like Kocsis & Scotese's sea-at-its-highest coast, and disagrees with their
  original polygons for about a fifth of pixels (badly in the Triassic). Its values are no longer used.

In the page, `engine.js` unpacks the block with the browser's `DecompressionStream`, traces each map
into smooth outlines plate by plate (marching squares on a softened grid; the close-up copy gets one round of
corner-cutting, `seaSmooth`, so the 1° steps read as a shore), and draws the sea over the continents under the land, the maps' land into
the land layer, and blue ripples over class 3 (as sea charts draw ground the tide covers). The land's
shape switches at the middle of a fade (545→540 and 5→3 Ma) so it is never half see-through; the coast
ink there is the edge of whatever land is drawn; the dotted line is today's coast. **Waterlines** (fine
lines following every coast out to sea, as on the engraved atlases of the 1800s) are drawn once per view
and moment (`waterlines()`: the coast stroked wide, less the coast stroked a little narrower, outermost first,
the land cut out), at the page's own scale, only once the view has rested 0.4 s (`WL_WAIT`).

### Lakes of the past

```
python3 tools/build_lakes.py [--fetch]      # numpy + Pillow (user site-packages, so not -I); --fetch gets missing height tiles once
```

Heights: Terrain Tiles on the AWS Registry of Open Data ('terrarium' PNGs, zoom 7, ~1.2 km a pixel; SRTM and other public-domain
elevation models), cached in `~/.cache/before-us/terrain/7/x/y.png`. For each lake (`LAKES`), the land joined to a seed (today's Lake
Chad) and lying below each level is flood-filled (4-connected), its area summed pixel by pixel, arms narrower than ~5 km removed for
the drawing (an opening of 2 pixels, then only the water joined to the seed), traced (marching squares), thinned to 0.012° and wound
for d3. The build checks the lake against its papers: Mega-Chad at 325 m must cover 300,000–380,000 km² (traced: 341,698; Leblanc et al.
2006: ~340,000; Armitage et al. 2015: 361,000) and the basin must spill over between 325 and 330 m (it does above 326: the Mayo Kebbi
overflow). `assemble.mjs` checks every outline with d3's own area (a ring wound the wrong way would hold the whole globe). Stages map
time to a level: 325 m 11.5–5.0 ka, the fall in steps (310, 300, 290 m) to 4.7 ka, and 290 m about 3.0 ka. A level of `'spill'` is
found by halving between two heights until the basin just holds: Lake Bonneville spills above 1,513 m on these heights (42,467 km²; the
area check is 25,000–52,000), Lake Lahontan is drawn at 1,338 m (21,253 km² against the published 22,300; `'open': 0` keeps its narrow
straits). Lake Carpentaria is left out: the tiles' sea floor in the Gulf is 20–30 m too shallow.

### Rivers, lakes, salt pans, marshes, names; the Green Sahara; the ice-age vegetation; cities and nations

```
python3 -I tools/build_rivers.py            # Natural Earth 1:10m from ~/.cache/before-us/ne10 → rivers-data.js, regions-data.js
~/.venvs/dino/bin/python -I tools/build_wetlands.py   # GLWD v2 (~/.cache/before-us/glwd2) → wetlands-data.js (~15 s, 17 GB machine: the 2.9 GB grid in memory)
python3 -I tools/build_green_sahara.py      # Hoelzmann et al. 1998 (NOAA NCEI) → greensahara-data.js
python3 -I tools/build_ice_age_veg.py       # Ray & Adams 2001 (NOAA NCEI) → icevegetation-data.js
python3 -I tools/build_cities.py            # Reba, Reitsma & Seto 2016 (~/.cache/before-us/cities) → cities-data.js
python3 -I tools/build_peoples.py           # Glottolog CLDF languages.csv (~/.cache/before-us/glottolog) → peoples-data.js
```

`build_wetlands.py` scores each 0.05° cell by the share of its land GLWD v2 calls flooded (lake-edge, riverine flooded, palustrine
flooded, open tropical peat, mangrove, salt marsh, delta, other coastal wetland) plus half the share only seasonally wet or open northern
peat — and half the open floodplains GLWD calls regularly flooded, which in its map cover old floodplains under cities (38% of central
Paris; a few percent of the great wetlands) — smooths it, keeps cells of 0.4 with 15% truly flooded, opens away threads, drops pieces
under 16 cells and traces the rest with their holes. Its checks: the Sudd, the Inner Niger Delta, southern Iraq, the Everglades, the
Danube Delta, the Camargue, the Pantanal and the Amazon's floodplain in; Paris, London, Moscow, Chicago out (`WorldMap.wetAt`).
`build_cities.py` joins Chandler's and Modelski's tables (one city within 25 km), leaves out a 0 in a table (a gap, not an empty city),
mends misspellings, joins two entries of one name, and gives the most famous renamed cities their old names with the years of each.
`build_peoples.py` takes every language of Glottolog's three areas but the sign languages, pidgins, mixed, made-up, unattested and
unclassifiable, names about a hundred nations first (`NAMES`, lettered in the order `FIRST`), and leaves the rest by Glottolog's names.

`build_rivers.py` keeps rivers to scalerank 8 (four sizes: the smallest drawn only close up, each size traced only when drawn), lakes to
scalerank 7, every salt pan, and from the physical regions the deltas and wetlands (drawn as marsh; the Sudd is filed there as a region)
plus the names of ranges, plains, lowlands, basins, tundra, deserts and plateaus (the engine names them in spaced capitals after the
animals, so they step around them; wetlands, deltas and salt pans in italic). `tools/build_shelf_rivers.py` reads only the river lines at
the front of `RIVERS_PACKED`; it was traced from the 1:50m mouths and needs no rebuild. The marshes themselves come from GLWD v2
(`build_wetlands.py`): Natural Earth's own few are no longer drawn, but their names are.
The Green Sahara is laid over the land from 11,500 to 5,500 years ago as soft round patches per 1° cell (`gsSprite`), fading toward the
reconstruction's own edges; the ice-age vegetation is washed over the land from 25,000 to 15,000 years ago, one fill per class.

### The sea its own animals show

```
python3 -I tools/build_fossil_seas.py          # needs the fossil cache of tools/build_fossils.py --fetch
```

The coast maps still leave some seas dry — over Niger and Mali they keep the Trans-Saharan Seaway (Late
Cretaceous–early Paleogene; O'Leary et al. 2019) almost entirely land. `build_fossil_seas.py` reads every dig in
the Paleobiology Database cache: one with an animal that lives only in the sea (echinoderms, brachiopods,
cephalopods, corals, trilobites, graptolites, conodonts, reef sponges — not oysters, sharks, rays or sea reptiles,
some of which lived in fresh water) and a rock not laid down on land counts for a 5-Myr map when at least half
of its possible age falls inside that map's 5 Myr. Where the maps call its pixel dry land then, the pixel is
listed in `seas-fossil-data.js` (`SEAS_FOSSIL`) with its digs and kinds. The page turns those pixels into
class 3 (`seaAt` says `'reached'`; `seaAt(lat, lon, t, 'maps')` gives the coast maps alone, which `tools/bench`
uses: a layer built from fossils is not scored against fossils), answers `WorldMap.seaFossils(lat, lon, t)` for
the pin card, and draws each as a soft spot of ripples fading out over ~200 km (one pixel alone would trace to a
speck) with a shell at its middle when close (`fossilSpots`, `fossilMarks`). About 1,500 pixel-maps in 540 Myr.

## Rebuilding the ancient heights and depths

```
pip install numpy scipy netCDF4 pygplates
# 1° PaleoDEMs, CC BY 4.0: Scotese_Wright_2018_Maps_1-88_1degX1deg_PaleoDEMS_nc.zip from
#   https://zenodo.org/records/5460860 (the environment allows zenodo.org)
# PALEOMAP v19o_r1c rotations and plate polygons: Data/paleomap_model_v19o_r1c inside
#   PaleoCoastlines_v7.1.zip in https://github.com/adamkocsis/2019-07-04_paleoCoastlines (data/PaleoMAP/2020-08-10_v7)
python3 -I tools/build_dem.py gml-kocsis <netCDF dir> <paleomap_model_v19o_r1c dir>
```

The PaleoDEMs are in ancient (PALEOMAP) positions. `build_dem.py` gives every seas pixel its PALEOMAP
plate, carries it to each map's age with the rotations Kocsis & Scotese used, and reads the height
there — so heights ride the same pixels, families and plates as the seas. It agrees with their coast
and shelf-edge maps for 92–98% of pixels. In the page, `engine.js` (the `TER` block) draws the mesh
with WebGL2: each vertex is rotated by its plate's matrix (a small float texture updated every frame)
and projected with the same Equal Earth / orthographic formulas d3 uses; two maps are blended by
time. Two passes: sea depth (clipped to the traced sea, so the coast stays the traced one) and land
light-and-shadow (laid on the land layer with `overlay`). Data loads with `fetch`, so it needs http —
from `file:` and without WebGL the map is drawn as before. `WorldMap.setTerrain(false)` turns it off.

## Rebuilding the plate data

```
pip install pygplates shapely numpy
npm i d3-geo@3 world-atlas@2 topojson-client@3
git clone --depth 1 https://github.com/GPlates/gplates-web-service   # Merdith et al. 2021 model files
node -e "const t=require('topojson-client'),w=require('world-atlas/land-50m.json');const out=[];const add=g=>g.type==='Polygon'?out.push(g.coordinates):g.type==='MultiPolygon'?g.coordinates.forEach(c=>out.push(c)):(g.geometries||[]).forEach(add);(t.feature(w,w.objects.land).features||[]).forEach(f=>add(f.geometry));require('fs').writeFileSync('ne_land_50m.json',JSON.stringify(out))"
python3 tools/build_plates.py gplates-web-service/django/GWS/data/deprecated/MODELS/MERDITH2021 ne_land_50m.json plates_stage1.json 1.8Ga_model_GSF
# 1.8Ga_model_GSF: Cao et al. 2024, unzipped from https://zenodo.org/records/13628813 (CC BY 4.0). Without it the map stops at 1000 Ma.
node tools/encode_plates.mjs plates_stage1.json plates-data.js       # MAXT = 1000 in build_plates.py: the model's full reach
python3 tools/cut_plate_seas.py ne_50m_land.geojson plates-data.js   # the great enclosed seas the cut between plates lost (the Caspian: three
                                                                    # blocks overlap across it, so no one block's hole shows); idempotent
# then rebuild the seas and the terrain (build_seas.py, build_dem.py): they are tied to the plate families
```

Paste `plates-data.js` into the plate-data block of the page.

## The benchmark (`tools/bench`)

`bench.js` scores the map against evidence it was not built from, and `tools/test.js` refuses any
change that makes a score worse or breaks a fact that held:

| Score | What it checks | Source |
|---|---|---|
| poles | 367 paleomagnetic poles, carried by our plates to their age, land within their error + 10° of a pole | Torsvik et al. 2012 (`vgp.json`, from `build_vgp.py`) |
| ice / salt / tropics | glacial deposits poleward of 40°, salt within 45°, tropical clays within 40° at their age | Boucot et al. 2013 (the rocks layer); method of Cao et al. 2019 |
| seaLife / landLife | fossil sites of sea creatures in sea or rippled land; dinosaurs and synapsids on land or ripples — on the coast maps alone (`seaAt(…, 'maps')`) | the page's own animals |
| facts | named facts in `facts.js`, each with verified sources | events, stories, fossil sites |

`node tools/bench/bench.js` prints every score and fact; `--update` raises `baseline.json` after an
improvement and appends the run to `history.jsonl`. The page shows the current scores in "How this map
is made" (`BENCH`, inlined by `assemble.mjs`). To climb: pick a miss, find why (data, resolution or
model), fix it, add a fact for what you learned.

## Checks

```
npm i -D playwright && npx playwright install chromium
node tools/test.js
```

## Sources

- Plate motions and deep-time continental blocks: Merdith, A.S. et al. (2021), *Extending full-plate tectonic models into deep time*, Earth-Science Reviews 214, 103477.
- Present-day coastlines: Natural Earth (public domain), via the `world-atlas` package.
- Period boundaries: International Chronostratigraphic Chart, ICS 2024/12 (rounded).
- Hominin sizes and dates follow the Smithsonian Human Origins Program where it gives them.

## Rebuilding the last 3.6 million years (sea level, ice, rivers on the sea floor)

```
pip install numpy shapely pillow
git clone --depth 1 https://github.com/benmarwick/gsloid          # data-raw/spratt2016.txt: Spratt & Lisiecki 2016 (NOAA, public domain)
git clone --depth 1 https://github.com/evangowan/icesheet         # global/<region>/margins/*.gmt: PaleoMIST 1.0 (Gowan et al. 2021; CC BY 4.0 on PANGAEA)
# Berends et al. 2021 (CC BY 4.0): Berends_etal_2020_CP_supplement.dat from https://zenodo.org/records/3793592
# Batchelor et al. 2019 outlines (CC BY 4.0): ice_outlines.geojson from https://zenodo.org/records/24136563
python3 -I tools/build_quaternary.py gsloid/data-raw/spratt2016.txt Berends_etal_2020_CP_supplement.dat ice_outlines.geojson icesheet tools/source/quaternary-data.js
# ETOPO 20' (public domain): etopo20data.gz, etopo20lats.gz, etopo20lons.gz from github.com/matplotlib/basemap at v1.2.2rel/examples
python3 -I tools/build_shelf_rivers.py etopo20data.gz etopo20lats.gz etopo20lons.gz tools/source/rivers-data.js tools/source/quaternary-data.js tools/source/shelf-rivers-data.js
```

The shelf rivers take about a minute and a half: one priority-flood routing of the 20' grid per ice outline,
with the ice as a wall and, for outlines older than 450 ka, a chalk ridge across the Strait of Dover.
