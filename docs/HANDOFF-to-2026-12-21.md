# Handoff: where the work on the living globe stands

A short note for whoever picks this up next (a person or a session), kept on the branch so a stop loses nothing.
It is updated at every milestone. **Branch only: nothing goes to `main` or the live site without Evan's yes.**

Branch: `claude/latest-before-us-d5vsif`. Last update: 21 Dec 2026, the evals on the final build (see the first section).

## 21 Dec, evening: the checks and evals on the final build (read this first)

- **Checked, on the place card's build** (647dd1f): the whole `node scripts/check.cjs`, 590 passed, 1 failed, the one a check's own timing
  (it read a phone's time panel at the instant its 0.2 s fade ends; it waits past it now); `node tools/test.js`, **435 passed, 0 failed**.
- **The look eval, run alone**: 85.45 against the baseline's 84.57. It found one real fault, a name standing faint at the Earth's rim
  (“Siberian Traps” at 252 Ma). Fixed in the commit after 647dd1f: at rest a mark is whole or not there, and an eruption's name lies wholly
  on the Earth. The other measures that read worse are changes made on purpose (more names find room; a bigger Earth on a phone; the eased
  wash and plant map); `docs/PLAN.md` › 21 Dec 2026, later lists each.
- **Replies sent** to Evan's other chat about the place card (what it says, its checks, the leads and what Crossref lists).
- **Run evals alone, one at a time.** Nothing else on the machine while one runs.

## 21 Dec, later: a place, told whole; and the judge's climb

- **Built, on the branch** (commit af779d1 and the one after it): the place card on the living globe tells a place as one thought — what the
  rocks there hold, which fossil sites stand in, who lived there grouped by how each lived, how they lived together — and keeps every
  measurement it had. `CLAUDE.md` › A place, told whole says how each sentence and number is made; `docs/PLAN.md` › 21 Dec 2026: a place, told
  whole says why, what it found wrong on two cards, and what it does not do.
- **Evan's words for it** (relayed from his other chat, of a write-up of Eocene eastern Canada he pasted): “this cohesion is what we want” ·
  “A complete thought”. The write-up's own animals are leads, not cards: nothing from it was typed onto a card. New cards (the hyaenodonts,
  *Machaeroides*, *Borealosuchus*, more brontotheres) need papers matched in Crossref and the fossil database's date check, which needs Evan's
  Mac or the host allowed.
- **The judge's climb** is in `docs/PLAN.md` › 21 Dec 2026: the design-book judge, climbed. The counts so far: before (the live site) 60 of 84
  checks; after the first round 118 of 152 on 20 screens. The second round's fixes (a name finds room; three faults of the drawing) have not
  been before a judge yet.
- **Evals: run them alone.** The look eval read low once because another build was running beside it and its own bench call left names
  half placed; the hook is fixed, but nothing else should run beside an eval.
- **Next, in order** (one stream at a time): the whole `node scripts/check.cjs` and `node tools/test.js` on this tree; the look eval
  (`node tools/look/look.mjs`, then `--update`), the geography eval, the judge again on the branch's build (`node tools/look/judge.mjs --dist
  app/dist`, a judge who did not build it, `--again --tag after --update`); the share eval; then the before/after report to Evan and his yes
  before anything goes to `main`.


## 21 Dec, 04:15 UTC: animals together

- **Built, on the branch**: an animal's card on the living globe says who it was found alongside, what it ate and what ate it, and how far
  the plates have carried its sites; a food web opens as a picture with the same in words (`app/src/GlobeTogether.tsx`; `CLAUDE.md` ›
  Animals together says how each number is made). `docs/PLAN.md` › 21 Dec 2026: animals together says what was found wrong in the classic food
  webs on the way, and what this does not do yet.
- **The eval**: `node tools/together.mjs` (needs `node app/scripts/export-content.mjs` first; `--update` keeps a better baseline, `--list`
  names the food-web pairs no dig or site joins). Now: famous pairs 8 of 8, food-web pairs also joined by digs or sites 31 of 52, food webs
  with a verified paper 20 of 20.
- **Checked** (05:20 UTC, on the build of the commit after 0211c7f): the whole `node scripts/check.cjs`, **522 passed, 0 failed**; the classic
  page's `node tools/test.js`, **435 passed, 0 failed**; the references audit, 765 checked, 0 not published; the eyeroll test, 0 hits. (The
  whole app check first stopped on a clash: the food web's links had the family tree's class, `lf-treego`, which an older check addresses as
  one element. They are `lf-webgo` now.)
- **Next, in order** (one stream at a time): the design-book judge's first before and after (`node tools/look/judge.mjs`, then
  `--dist app/dist`; see the section below); the look, geography and share evals on the final build; then the before/after report to Evan
  and his yes before anything goes to `main`.


## 21 Dec, 03:30 UTC: the design book's Before Us section, and its judge

- Evan's design book (the Claude Doc “Evan's design book”) has a new last section, **Before Us: the atlas of deep time**.
  Its copy for build agents is `docs/DESIGN.md`; its pass/fail checks are `tools/look/rubric.json` (each marked as
  Evan's own words, a project rule, or inferred: an inferred check never blocks).
- `node tools/look/judge.mjs` photographs ten fixed screens on a desktop and a phone (the live build `atlas/` by
  default, tag `before`; `--dist app/dist` for the branch, tag `after`) and writes `judge-todo.json` beside them in
  `~/.cache/before-us/look/judge-<tag>/`. A judge who did not build the screens writes `judge.json` there;
  `--again` counts it, `--update` keeps the counts in `tools/look/judge-baseline.json`. No model key is in a cloud
  session, so the judge is a session or a person, one at a time.
- Not yet run when this note was written: the first before and after.

## 21 Dec, 03:20 UTC: the diorama is drawn in the manner of Evan's picture (read this first)

**The direction now** (Evan, relayed 21 Dec 02:34 UTC from his other chat; his words: “the performance of the globe the way it's shown we should
be doing the same process, but also more in depth of animal analysis interesting connections ways to show their relationship and how they live
together in the world and how the world moved”): Before Us gets the same design-book process Groundwork got. In order, one stream at a time
(he asked to use usage wisely), branch only, nothing live until he says:

1. **Done here: the diorama in his picture's manner** (his design book's Style E). `app/src/diorama/draw.ts` is no longer a placeholder:
   stroke-textured ground in cached tiles, a turned plan with an arrow for north, standing cut-outs of the site's PhyloPic outlines for the five
   dinosaurs (`app/src/diorama/figures.ts`: tone, strokes, one bright line, a sheared shadow, the waterline for the wader), rests in the walkers'
   rounds, a close first view (`open`), artists credited on each card. `CLAUDE.md` › The diorama says how it all fits. Checks: 33 in the two
   diorama blocks of `app/scripts/check.cjs`, both devices, pass alone; `tools/eyeroll.mjs` passes and now reads a scene's words against the
   guardrails. Pictures are taken with scratch scripts, not kept in the repo: open `#/diorama/kemkem` in `npm run dev`.
2. **Next: a Before Us section of his design book** (the Claude Doc “Evan's design book”; a copy for agents on this branch as `docs/DESIGN.md`
   with the rubric as `tools/look/rubric.json`): the bar for the globe, the atlas's styles, the dos and don'ts from his dated reactions, and
   which judge checks apply.
3. **Then: judge checks in the look eval** (the book's V1–V3, W1, B1, and V8 and X3 for the diorama), run before (the 16 Dec live build) and
   after (the branch), one judge at a time, then climb what fails.
4. **Then: animals together** — who ate whom, who shared a place and time, how the world moved under them. Research what the atlas already
   holds first (food webs, family trees, site lists, the fossil database's digs), keep it on the evidence, label anything guessed, add evals.
5. Still owed from before: the look, geography and share evals on the final build with a before/after report; `node tools/test.js` on the
   final tree; the smooth-time work (`smooth-1`); the adversarial review of “The Earth, then”. More diorama sites (the Morrison, White Sands)
   each need a brief and a scene file.

## 20 Dec, 13:50 UTC: the diorama view's frame is on the branch

On the branch since `5c40f1b` (pushed), all of it additive and not on the live site:

- **The scene** `content/dioramas/kemkem.json`: the Kem Kem rivers as nine parts of the ground, each naming the decision of
  the site's brief it rests on (`from`), and the site's own thirteen animals at their own lengths, each with a home and a
  zone. `app/scripts/export-content.mjs` refuses a scene that rests on no decision, differs from the site's list or names
  something its brief rules out, and writes `app/public/data/dioramas.json`; a site with one gets `dio: true` in `sites.json`.
- **Where everything is** `app/src/diorama/scene.ts`: the river's middle line and banks, the bars, trees and logs, and each
  animal's closed loop on its own ground (`lay`, `fit`, `pose`); a function of the clock, no chance.
- **The page** `app/src/Diorama.tsx`, `#/diorama/<id>[/at/<Ma>]`: one scale, north up, a scale bar that follows the zoom,
  drag, pinch, wheel, + and −, a tap names an animal or a part of the ground and says how sure it is (found in these rocks,
  worked out, imagined), “How sure are we?”, Escape and Back to the globe at the moment it came from. Hooks `window.__diorama`.
- **Three ways in from the living globe** (`Globe3D.tsx`): “See it from above →” on the place's card; “Take me to…” (“from
  above”); and, close over the place (`OVER_DIST`, `OVER_COS`), a pill above the time panel, “You are over the Kem Kem
  rivers. See it from above →”. Hooks `over()`, `dios()`.
- **Checks** in `app/scripts/check.cjs`: THE DIORAMA (21, both devices; pass alone) and THE WAY INTO THE DIORAMA FROM THE
  GLOBE (being proved as this is written).
- **Not chosen yet: the manner of drawing.** `app/src/diorama/draw.ts` is a plain placeholder (flat grounds, ellipses) that
  keeps the exports the page needs (`paint`, `toScreen`, `toScene`, `FPS`, `View`). Three candidates are being drawn as
  standalone pages by a workflow (scratch `diorama/c1` a pixel plate, `c2` a stroke print, `c3` a tilted block; run
  `wf_f1c94025-3c2`), then judged blind; Evan picks; the pick replaces `draw.ts`. Evan's own picture was never seen by this
  session: ask him for it or for its colours and stroke.
- **Then:** docs (`CLAUDE.md`, `docs/PLAN.md`), a second and third site (the Morrison and White Sands have briefs under
  `content/compositions/period-*.json`), each with its own scene file.

Also in `5c40f1b`'s history: a check-order fix (`0adbbb7`). The whole app run on `7359f09` failed one check on a desktop,
“the first screen says what this is…”, because the check before it opened About, and a click is a first touch that sends the
opener's pill away. The header's links are now read first and About is opened after the pill's check.

## 20 Dec, 13:35 UTC: where it stood

Branch tip `7359f09`, pushed. On it: everything below, and **the blind judges' phone list P1–P10, all landed**
(`CLAUDE.md` › The blind judges' phone list; `docs/PLAN.md` › 20 Dec 2026).

Whole runs: on `fa0e921` (one commit back) **app 455 passed, 0 failed; classic 434 passed, 0 failed**. A whole app run on
`7359f09` started 13:22 UTC (the session's scratch folder, `merged/check-all5.log`); its two new blocks pass alone on both
devices. `tools/eyeroll.mjs` 0 hits, tsc clean.

**New direction from Evan (20 Dec, relayed from another chat, his words):** “for the view of the globe, where you're like
zooming in, and then you can like look to see a bird's eye view of the ages. And you could see the animals like doing that.
Like maybe just at different fossil sites first, for certain famous fossil sites, so then they have an idea of the type of
environment.” · “It's like a diorama view.” · “A path to a pixel feel but enough accuracy to make it useful for certain view
options.” He shared a picture this session cannot see (described to it as: an aerial view, few colours, ground built from many
short strokes, small animals in big space, one bright accent). **Under way:** three style candidates of the Kem Kem rivers,
each a standalone page drawn in code from one evidence brief (the session's scratch folder, `diorama/shared/brief.md` and
`scene.json`; candidates `diorama/c1` a pixel plate, `c2` a stroke print, `c3` a tilted diorama block), then three blind
judges. Next: show Evan the pictures, take his pick, then build it into the living globe (offered when close over a famous
site), with a scene file per site made from its brief (`content/briefs/`, `content/compositions/period-*.json`), each part
marked documented, inferred or imagined. Nothing of it is in the repository yet.

**Not done, in order:** (1) the diorama view, above; (2) smooth motion 1's remainder: the moving-sharpness controller and the
time-scrub plumbing (worktree `wf_ceaeceae-5af-1`, local branch `smooth-1`; its four agents were stopped by the usage limit
on 20 Dec about 02:00 UTC; relaunch its workflow script with `resumeFromRunId: 'wf_8554474c-a32'`, or do it by hand from its
note, scratch `move/turnB/HANDOFF.md`); (3) the adversarial review of “The Earth, then” (never ran: the limit, three times);
(4) the look, geography and share evals on the final build (the look eval has three scenes with no baseline: `p-66-animal`,
`p-252-then`, `l-today`; bless only after looking at the pictures) and a blind judge of the 16 Dec pictures against the final
ones; (5) the report to Evan with before and after scores. Scores so far: blind phone judges 6.05 → 7.07 of 10 (16 Dec live
site → the branch at `b946246`, before the phone list); look 84.57 (blessed) → 85.32; geography holds; share 65.7 → 74.3.

Earlier notes follow, newest first.

## Where it stopped

Everything since `fa4a899` (on `main`) is on this branch only: the hand that holds the Earth, the knob turn and the compass,
“ready to share” (the opener, the hint, the grouped layers, the plain-words place card), the richer cut of the Earth
(S40RTS, LITHO1.0), the bar's zoom by name. The suites pass on it (see below).

Three builds were under way in worktrees when the usage limit stopped the builders, twice. Their work is kept as local
commits on local branches (this session may push only the branch above, so they are not on GitHub until merged):

| local branch | worktree (`.claude/worktrees/…`) | what | state |
| --- | --- | --- | --- |
| `feat-beside` | `wf_4e60e25f-11d-2` | “You beside them”: an animal to scale beside a child of the reader's height | built, polishing; unchecked by me |
| `feat-then` | `wf_4e60e25f-11d-1` | “The Earth, then” (a lede and card in place of the climate line) and “Your ancestor, then” | mid-build |
| `smooth-1` | `wf_ceaeceae-5af-1` | smooth motion, release 1: turning fixes, the time-scrub plumbing, engine exports | turning fixes begun |

The designs they follow: `docs/PLAN.md`, and in the session's scratch folder the judges' verdicts (features and smooth time).

## 20 Dec, 01:25 UTC: everything built so far is merged here (read this first)

The usage limit stopped the builders twice more on 19 Dec (about 14:35 and 20:45 UTC), each time within minutes of a restart:
other sessions on the account spend the same window. So the lead now **lands first and spends on builders second, one
builder at a time**.

Merged into this branch and pushed (tip `30fe7ee`), each resolved by hand where two features added at the same place:

- `864acac` **You beside them** (whole suite on it: 366 passed, 0 failed).
- `edc0d3b` **The Earth, then · Your ancestor, then** (`feat-then` at `2bb4ce4`; its blocks proven alone by its builder: 72 passed, 0 failed).
  It has **not** had its adversarial review yet: the reviewer was stopped by the limit twice.
- `735c30d` **Smooth motion 1, turning** (`smooth-1` at `e7e2793`: a press on a name is a grab; a turn writes only what changed; 21 passed alone).
- `30fe7ee` **Phone fixes from the blind judges** (`phone-fixes`): Layers as a sheet with the whole Earth above it (P2), the gold
  named on an animal's card (P3), the evidence lens keys its marks in its own bar (P9). Each checked alone on both devices.

On the merge: tsc clean, the app builds, `node tools/eyeroll.mjs` 0 hits, the classic page regenerated with no difference.
**Running now** (started 01:16 UTC, logs in the session's scratch folder `merged/check-all3.log` and `merged/test-all3.log`):
`node scripts/check.cjs` and `node tools/test.js` on `30fe7ee`. Until they end, the merge is unproven as a whole.

One builder is running: `smooth-1` (worktree `wf_ceaeceae-5af-1`, this branch merged in at `04f57dc`): the moving-sharpness
controller (its first edit saved as WIP `e630b9a`), then the time-scrub plumbing, then two reviewers and a fixer. Its notes:
scratch `move/turnB/HANDOFF.md`.

Still to do, in order: read the two runs and fix what fails; look at a desktop and a phone screenshot of the merge; the
review of “The Earth, then”; the fix list's P1, P4, P5, P6, P7; the look, geography and share evals again (the look eval has
three scenes with no baseline: `p-66-animal`, `p-252-then`, `l-today`); a blind judge; the report to Evan.

## 19 Dec, afternoon: restarted after the third stop

The usage limit stopped the builders a third time at about 00:35 UTC. Nothing was lost: each had committed and left its note.
Restarted at 14:05 UTC with **two builders at a time, not three plus judges** (that is what spent the window before):

- **“You beside them” is merged** into this branch (`864acac`). The lead finished it: its own checks proven alone on a laptop
  and a phone (28 passed, 0 failed), eyeroll 0 hits, pictures read. The whole suite is running on the merge now
  (log: the session's scratch folder, `merged/check-beside.log`); until it ends, the last whole-suite result is the one below.
- `feat-then` (worktree `wf_4e60e25f-11d-1`) and `smooth-1` (worktree `wf_ceaeceae-5af-1`) each have this branch merged in
  (tsc passes) and a builder running from its note. They merge next, one at a time, each followed by the whole suite.
- The judges' phone fixes have begun on a local branch `phone-fixes` (worktree `phone-fixes`): the Layers panel on a phone is
  now a sheet in the time panel's place with the whole Earth above it (checked alone on both devices). Found on the way: a
  fully opaque sheet makes headless Chromium leave the top half of the Earth undrawn; the sheet's ground is a hair short of
  opaque and the check reads the page's own picture. Still to do there: P1, P3–P7, P9 of the fix list.

## Since the note was first written (19 Dec, early)

- Builders relaunched on the three local branches with a new rule: commit after every step and keep a ten-line note
  (`HANDOFF.md` in each builder's scratch folder), so a stop strands nothing. Each branch has the session branch merged in.
- Fixed here, from the blind judges' notes, checked and pushed: the compass's N; a painting on a phone (header on three
  whole lines, the four buttons two by two, metres or feet beside the lengths); search results (light outlines, a tree
  not called an animal, no cut lines); plainer words in the time bubble and the lens.
- The fix list for the rest (the life list's cut dates, the layers panel as a sheet, names off the rim, the landing's
  stack of words…) is written as ten phone items; it starts once the features are merged, since it shares their files.
- New checks added to `app/scripts/check.cjs` for each fix were proven alone; the whole suite has not been re-run since
  `b946246`. Run it after the next merge.

## Scores

| eval | before (16 Dec live site) | now (branch) | note |
| --- | --- | --- | --- |
| share, blind judges, phone (0–10) | 6.05 | 7.07 | two independent judges, pictures unlabelled: 6.05 → 7.03 and 6.04 → 7.10 |
| share, self-scored (0–100) | 65.7 | 74.3 | 23 of 36 screens still to judge; the laptop's blind judges have not run |
| look (0–100) | 84.57 (blessed) | 85.32 | worse on some measures, by design or small: see below |
| geography | its own baseline | holds on every measure | named sea facts drawn 0.87 (the two misses are the maps' own, the drawing agrees with its engine 1.0); coast 0.990; the sea at times 1.0; lakes 1.0; ice 0.94 (Chicago at the ice's edge drawn as ground); names over their own ground 0.94 |

Weakest screens now, by the blind phone judges: the layers panel (6.3), the life list (6.4), the evidence lens at “found”
(6.6), the classic view and a painting (6.6), a “?” (6.7), search (6.8), the timeline mid-drag (6.8).

The look eval's “worse” lines: a phone's card now takes the lower half and touches the Earth's lower edge (cover 0 → 0.07,
meant by the share work); the phone's sharpness a few per cent lower; the compass's N was under 7 px (fixed here: 11 px).
Bless only after looking at the pictures in `~/.cache/before-us/look/`.

## Checks on the branch

`node scripts/check.cjs` 340 passed, 0 failed at `3364e8a` (334 at `b946246`); 366 at `864acac`; the run on `30fe7ee` (all three merged) is under way · `node tools/test.js` 434 passed, 0 failed · `node tools/eyeroll.mjs` 0 hits ·
`python3 -I tools/verify_refs.py --audit` 760 checked, all published papers.

## Next, in order

1. (Done 19 Dec: the geography eval holds its baseline.) Run the look eval again after the merges.
2. Finish and merge `feat-beside`, then `feat-then`, then `smooth-1`: one at a time, each merged, checked (both suites,
   eyeroll, a desktop and a phone screenshot looked at) and pushed before the next.
3. Fix the weakest screens above; run the evals again; a blind judge on the before and after pictures.
4. Smooth motion, part 2: the carried preview while a hand moves through time (the judge's steps 4–8).
5. Report to Evan with scores before and after, and ask before anything goes to `main`.
