# Handoff: where the work on the living globe stands

A short note for whoever picks this up next (a person or a session), kept on the branch so a stop loses nothing.
It is updated at every milestone. **Branch only: nothing goes to `main` or the live site without Evan's yes.**

Branch: `claude/latest-before-us-d5vsif`. Last update: 18 Dec 2026.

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

## Checks on the branch (at `b946246`)

`node scripts/check.cjs` 334 passed, 0 failed · `node tools/test.js` 434 passed, 0 failed · `node tools/eyeroll.mjs` 0 hits ·
`python3 -I tools/verify_refs.py --audit` 760 checked, all published papers.

## Next, in order

1. (Done 19 Dec: the geography eval holds its baseline.) Run the look eval again after the merges.
2. Finish and merge `feat-beside`, then `feat-then`, then `smooth-1`: one at a time, each merged, checked (both suites,
   eyeroll, a desktop and a phone screenshot looked at) and pushed before the next.
3. Fix the weakest screens above; run the evals again; a blind judge on the before and after pictures.
4. Smooth motion, part 2: the carried preview while a hand moves through time (the judge's steps 4–8).
5. Report to Evan with scores before and after, and ask before anything goes to `main`.
