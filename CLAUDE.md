# Before Us

An evidence-led atlas of deep time: a living globe that moves through Earth's history, with the places, animals and people that were here before us. Built for Evan's kids, held to a museum's standard. Evan owns it; Claude runs the build. The repo and `dino-explorer.html` keep the old name so the live address holds.

Read your brief in `docs/briefs/`, then `docs/PLAN.md` (one page). Search `docs/HOW-IT-WORKS.md` (how each feature is made) and `docs/HISTORY.md` when the work touches them; never load either whole. Old notes and other agents' warnings are claims to check.

## What it should leave behind (Evan)

- "Users should feel empowered, capable and leave feeling like they have an understanding of what came before us." (1 Dec)
- A place told as "a complete thought"; "this cohesion is what we want." (21 Dec)
- "How they live together in the world and how the world moved." (21 Dec)
- "Needs to have a purpose and needs polish and elegance and insight and good taste throughout." (16 Dec)
- "If it's not well built from a user interface standard, it's shit." (21 Dec)

Tie deep time back to the reader: where they stand, who lived there, who found it.

## Hard limits

- **Branch only.** Never push or merge to `main`, publish or deploy without Evan's word in this conversation. `main` is the live site. Don't ask him to ship.
- No secrets in files or chat. Outside requests carry no personal details. The repo is public: nothing private about Evan or his family goes in it.

## Rules that have already cost time

(Older files cite the old numbers, listed in `docs/HOW-IT-WORKS.md`.)

1. Generated, never hand-edited: `dino-explorer.html` (edit `content/` or `tools/source/`, then `node tools/source/assemble.mjs dino-explorer.html`), `atlas/` (from `app/scripts/publish.mjs`, only on a release), `app/src/content` and `app/public/data`.
2. Every claim traces to published research. A paper appears only after `tools/verify_refs.py` matches it in Crossref; never type a DOI or cite from memory.
3. Mark things documented, inferred or imagined, and never promote one to the next. Say on the page what is uncertain.
4. Animals share a scene only if evidence puts them in the same place and time.
5. What's on screen comes from the data, the timeline and the clock, never chance. Motion decorates; it claims nothing, and stops for people who ask for less motion.
6. Every glow, ring or burst on the map is named on the map.
7. Words for a curious ten-year-old with an adult reading over their shoulder. Use ’ inside single-quoted JS strings.
8. `tools/bench` only goes up; never lower a baseline to pass. `tools/eyeroll.mjs` catches the classic deep-time mistakes; fix the sentence, not the rule; a deliberate exception goes in `content/eyeroll_ok.json` with why. `content/eras.json` says when each thing first and last lived, and nothing is named outside its time.
9. Add a check for every new behaviour, in the same change.
10. Original work only. A living scene is seen from above at an angle, cut open and seen from the side (a sea, a water’s edge, a cave), or from the ground, standing in it (a trail of footprints), painted as `docs/ART.md` says. Animals and people are solid bodies in code, never flat cutouts, and the land is a character too. A hunt or a kill may be shown where evidence allows it. Wonder, never gore.

## How to work

Models: 5.6 only. `claude-opus-5-6` leads and does everything that needs taste (design, pictures, words, judging). `claude-sonnet-5-6` helpers (`.claude/agents/`) do work with a clear pass or fail. Aim at the outcome in the brief and decide reversible things yourself. Commit and push your branch as you go: cloud disks are wiped.

## Commands

```
cd app && npm ci && npm run dev                      # the app at localhost:5173 (#/globe3d/97, #/site/kemkem, #/diorama/kemkem, #/family/humans)
cd app && npm run build && node scripts/check.cjs    # the whole app check, about 40 minutes
node app/scripts/doors.cjs <id>                      # the scene's small picture, after a build, whenever its animals change
node app/scripts/meet.cjs <family or animal>         # the family pages' kept pictures, after a build, when a body, a coat or a land changes
node app/scripts/roam.mjs hellcreek                  # playing in a whole place, without a page, ten seconds
node tools/source/assemble.mjs dino-explorer.html    # rebuild the classic page, whenever content/ or its papers change
node tools/test.js                                   # the classic page's checks
node tools/eyeroll.mjs                               # every sentence a reader sees
node app/scripts/export-content.mjs && node tools/together.mjs   # who lived with whom
node tools/bench/bench.js                            # the map against independent evidence
node tools/look/geo.mjs                              # the globe draws what its evidence holds, about 25 minutes
```

Playwright and Chromium come with Claude Code cloud sessions. More commands, for rebuilding data: `docs/HOW-IT-WORKS.md`, Commands.

## Checks in two speeds

- **Every change, under five minutes:** build, type check, eyeroll, `together.mjs`, the check block you touched, and two phone screenshots you look at.
- **Once per finished piece Evan will see:** whole app check, classic suite, bench, geography, then the walk and the side-by-side in `tools/look/PROTOCOL.md`. Run these alone, one at a time; they misread when something else is running.
- **Retired:** `climb.mjs`, chasing the look score, the share eval, the old design judge.

## Where things are

`app/src/` the app (`Globe3D`, `GlobePlace` the place card, `GlobeTogether` food webs, `diorama/`) · `content/` animals, periods, briefs, sites · `tools/source/` the classic page and map data · `docs/DESIGN.md` the look · `docs/ART.md` scenes · `docs/GAMES.md` the small games · `tools/README.md` data tools.

## Network

Cloud sessions reach GitHub, npm, PyPI, Crossref, Zenodo and PhyloPic. They don't reach the Paleobiology Database, EarthByte or Macrostrat; that work needs Evan's Mac. Don't look for a way round a closed host.
