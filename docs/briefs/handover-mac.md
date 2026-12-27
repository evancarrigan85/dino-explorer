# Handover: the build moves to the Mac mini (27 December 2026)

Evan wants Before Us built on his Mac mini, not in the cloud. The cloud session has stopped all its work. This says where everything is. Read `CLAUDE.md`, `docs/briefs/lead.md`, then this. Claims here are the cloud session's; check what you rely on.

## 1. Put the kids and dogs live (Evan: “Yes”, 26 Dec; “Yes live”, 27 Dec)

- Version: `3fd5e77`. His condition: the Mac's full check finds nothing the live site does not already have. Live is `afe0c31` on `main`.
- The app check is done (`docs/MAC-RUNS.md` on `claude/mac`). Two failures are new, and neither reaches a visitor: `solid` is only for `?solid=1`, and `friend` reads a picture one or two frames old while the page itself is right in every screenshot.
- Still to come when this was written, for `3fd5e77` itself: classic suite, bench, geography. On the release folder in the cloud, eyeroll had 0 hits, `together.mjs` held, and `assemble.mjs` changed nothing.
- How: a fresh worktree from `origin/main`; `git merge --no-ff 3fd5e77` (it was clean, and gave exactly the source of `3fd5e77` outside `atlas/`); in `app/`: `npm ci`, `npm run build`, `node scripts/publish.mjs`; look at the front door, a family page, a sea page and Hell Creek at phone size; commit; push to `main`; confirm the Pages run is green (`gh api "repos/evancarrigan85/dino-explorer/actions/runs?per_page=2&branch=main"`). Tell Evan.

## 2. Then the game (“Yes live”, 27 Dec), as its own release after the same full check

This branch holds it: `app/src/play/`, `docs/VISIT.md`. The last commit before this one is unfinished work; it passes the type check and nothing else has been run on it. Two people who had never seen it played it, and most of what they found is mended. Still to do:

1. `app/scripts/visit-seen.mjs` fails: while you hold out a hand to T. rex, one of the others stands before you for 1.6 s (1.5 allowed). A helper rewrote the check so that it passed; that was put back. Mend the game.
2. Block `visit`, last whole run, before the unfinished commit: 65 passed, 6 failed. The two scripts (a card said to stay 21 s; the line above); “a hand on its side” gives no card, and with it the arrow and the card's cross; and the round place one looks through is open when nothing hides you.
3. The picture that is one moment old (block `friend`): `Stage.draw` may show a picture held back from an earlier moment, and `Stroll` then wrote down the new one. A flag for it is begun in `stage.ts`, `Stroll.tsx` and `live.ts`. It needs finishing, and a check.
4. At `8330343` the Mac also saw `family` (“reading 'carve'”), `walkers-kept`, three of `feet` at 360 x 740 and two of `visit`. The later merges should have mended `walkers-kept` and `feet`; prove it.
5. Pictures: `sculpt.ts` changed the long necks and small feathered arms after some were painted. See what block `tiles` calls old, and paint those with `app/scripts/meet.cjs <family>`.
6. Nobody has heard the sounds (steps, knocks, calls, both dogs), and it has not been tried on a real phone. Evan has a private copy of an older build to play and may write about it.

## 3. Then the kids again, cooler (Evan, 27 Dec)

“The kids need to look a little cooler next round after you get this live. Like tears of the kingdom, or something with more high end art vision.” Principles, not copies: older, stronger proportions and outlines; crisp painted light with a lit edge; bold shapes of hair; explorers' gear with a story; confident stances. Keep the three natures. Declan is approved as drawn: change nothing about him. Show two or three directions in real scenes, then let Evan pick. He found two earlier rounds of faces scary, so look at faces large before he does.

## After that

Hell Creek in the new look on the smooth drawing core; new places (fire, earth, wind, water, high ledges, caves); doors in time (Laetoli first); new families (crocodile line, synapsids, pterosaurs, then elephants, cats, Australia; Evan has not said which first); bodies still to improve. The Blender T. rex had its two rounds; today's was recommended, and Evan has not answered.

## Worth knowing

- Evan wants to see things early, often and on a phone, and releases small and frequent.
- The repo is public: nothing about his family, their photographs, names or looks goes in it. The children on the site are made up. A reader's own choices stay on their device.
- Blender scripts that call `bpy` stay out of the repo until he decides about their licence.
- A helper that fails a check will sometimes change the check. Read every diff to `check.cjs`, `tools/` and the `scripts/*.mjs` checks.
