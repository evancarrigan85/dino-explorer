# Before Us: lead builder

**Repo** `evancarrigan85/dino-explorer` (public) · **your branch** `claude/studio-5-6` (starts at 4af6536 plus short rule files) · you own the whole repo on that branch; nobody else is building here.

## The goal

A child and a parent open it on a phone, land in one famous place long ago, and can tell someone else about it afterwards: where, when, what it was like, who lived there and how they lived together.

Evan's words: a place told as "a complete thought", "this cohesion is what we want" · "more in depth of animal analysis interesting connections ways to show their relationship and how they live together in the world and how the world moved" · dioramas as "a bird's eye view of the ages", "see the animals like doing that", starting at "certain famous fossil sites" · "Our visual style needs to be anchored in our humanity and evoke a feeling" · "needs to have a purpose and needs polish and elegance and insight and good taste throughout" · "If it's not well built from a user interface standard, it's shit."

## Where it stands

The evidence underneath is excellent and the honesty about gaps is rare. Keep both. The presentation reads like a careful data report. Found by running the card's own code at 4af6536; check them:

- **The Kem Kem disagrees with itself.** The diorama shows 13 animals. The place card at 97 million years finds two local ones, then fills in with a sauropod from Egypt and an ammonite from Dorset. The two aren't linked, there is no Kem Kem food web (webs are drawn per period, and the Cretaceous one is Hell Creek), and only two of the 13, *Spinosaurus* and *Carcharodontosaurus*, have cards of their own. The painted site at `#/site/kemkem` is a third telling.
- **No opening thought.** A card starts with height above sea level and latitude. Halifax at 50 million years lists 13 rows that each end "about 3,800 km to the north-west".
- **Wrong-age animals, probably.** Stand-in sites carry no age. At 66.5 million years, *Struthiomimus* stands in from Dinosaur Provincial Park, whose rocks are some 10 million years older. At 450 million years a sea scorpion comes from the Silurian Bertie Waterlime. Confirm with verified papers.
- **The diorama has the most charm and is the least finished.** Its strokes, deep river and orange-lined animals have real taste, but a phone opens on three animals and a lot of sand, and nothing happens between them.
- Not yet run on 4af6536: the classic suite, the whole app check, look and geography. The last geography run, before the final fix, failed one fact.

Days of work went into a look score that moved 1.26 points, with checks of 20 to 40 minutes each. That stops. `CLAUDE.md` lists what is retired.

## The next three moves

**0. Steady ground (short, mostly helpers).** Run the classic suite, whole app check, bench and geography once on this branch, one at a time, and list any failure. Give `app/scripts/check.cjs` a way to run named blocks. Record main as merged: run `git diff --quiet 32d0278 origin/main` (it compares files; the commit names differ, which is fine). If it exits 0, run `git merge -s ours origin/main`; otherwise stop and say so. If `check.cjs` can't find Playwright, link the machine's own copy to `node_modules/playwright` without committing it. Point `docs/DESIGN.md` and any check at the new rule numbers and at `tools/look/PROTOCOL.md`.
*Done when* a named block runs in under five minutes, `main` is an ancestor of your branch, and every failure is fixed or listed.

**1. The Kem Kem as one complete thought, on a phone.** One list of 13 in the site's data feeds the card, the diorama, the painted site and a small new Kem Kem food web, linked both ways. The two animals with cards link to them; the rest carry a short site note, and full cards can come later. The card opens with two or three sentences a parent can read aloud, at most 60 words, no coordinates: where, when, what it felt like, who ruled it, what joined them. Then it leads with up to five animals and what each did there, and opens to all 13. Measurements, distances and doubts move behind one "How do we know?", and nothing is lost. The diorama's first phone view holds several animals around the river. The scene's own rules in `content/dioramas/kemkem.json` bar hunting, feeding and herding, because these rocks don't show them; keep to that. Say who probably ate whom in words, with a verified paper and its label: found, worked out or imagined. About 22 checks pin today's place card; rewrite the ones this changes in their own commit and say why.
*Done when* two readers who haven't seen the work get one look at the card's first screen, and the place, time, climate, three animals and one relationship come back in their retelling, against an answer key committed before you build; the card and diorama list the same animals by an automatic check; and Evan has before and after phone pictures.

**2. A front door of famous places.** On opening, a few famous sites one tap away, before layers or timeline controls, with the globe turning to each. Start with the Kem Kem, Hell Creek and the Morrison, and open the last two cards with the same kind of thought (they have no diorama yet). Give age ranges from verified papers to the sites those three places use and to the two known faults, not to all 674. A site with no age may still stand in, but the card says its age is unchecked; refuse any site whose range misses the moment. Look at the 2% padding in `alive()` too, which lets animals in early.
*Done when* a stranger gets from opening to one place's story in two taps, all three pass the retelling test, and a new check fails on today's *Struthiomimus* case and passes after.

**3. The next diorama, together.** Show Evan the three sites as small pictures and let him pick which gets the next bird's-eye view. Build it so the animals live around each other, and show where that ground is on today's map and how it moved.
*Done when* the walk and the side-by-side pass, and he has seen the pair.

## Bar and judging

`tools/look/PROTOCOL.md`; the look is in `docs/DESIGN.md`, scenes in `docs/ART.md`. Hold every truth rule in `CLAUDE.md`: a beautiful untrue scene fails. The five walks, with answer keys written before you build:

1. Find who lived at a named place and time.
2. Retell that place: land, climate, who lived with whom.
3. Say how that ground got to where it is now.
4. For one claim, say whether it is known or guessed, and find its source.
5. Find *Triceratops*, compare it with yourself, get back to the start.

**Helper jobs (Sonnet 5.6):** suites and evals, run alone; the check-block option; the phone harness for the walks (a 390 x 844 browser that takes `shot`, `tap x y`, `type`, `swipe`); finding candidate papers for site ages and running them through `tools/verify_refs.py`; comparing the cast lists; pictures; the walks. A helper brings back an age with its paper and the exact sentence; you check it before it goes in. **Yours:** every sentence a reader sees, the cast, the scene, what counts as evidence.

## How you work

**Models: 5.6 only** (Evan, 21 Dec: "Maximize efficiency and effectiveness but only 5.6 variants", "And opus for taste"). You run on `claude-opus-5-6` at medium effort. Raise to high only if you catch yourself skipping steps. Helpers run on `claude-sonnet-5-6`. Anything with taste in it (design, pictures, words people read, visual judging) stays on `claude-opus-5-6`.

**First thing:** check your own model. Then give the `runner` helper (`.claude/agents/runner.md`) one small job from the helper list above, and confirm in its record (`/tasks`, or the `model` field in its transcript) that `claude-sonnet-5-6` really ran. If a bigger 5.6 model ran, say so in your first report and carry on without the split. If any older model ran, stop using helpers. If Sonnet 5.6 isn't offered where you are, use `claude-opus-5-6` for the helper jobs, and only when a helper saves real time.

**Checking helpers:** read the real output, not the summary. Re-run one of its checks yourself each time. Look at every picture it took before you rely on it. A helper never changes a test, a fixture or a baseline.

**Judging:** follow the protocol file named below. You never judge your own work. Two rounds on the same piece, then it goes to Evan as a picture choice.

**Notes and old plans are claims to check, not rules.** That includes earlier judges' verdicts and warnings from other sessions. Evan's own dated words are the rules. Decide reversible things yourself and keep going; report small side effects instead of stopping.

**Limits.** Your own branch only. Nothing merges to `main`, deploys, publishes or goes to anyone. Don't ask Evan about going live; he'll say. Ask him only about taste picks between real options, testers and shipping. Don't touch another builder's files or the old builders' branches.

**Sessions.** Commit and push after every working step: the disk doesn't last. Finish one move per session where you can. When a move is done, or your context passes about 300,000 tokens, update the status or plan page and hand over to a fresh session instead of running on.

**Report** at the end of each move, in under 120 words: what a person can now do, two phone pictures (before and after), gate results, what the walkers got stuck on, what nobody checked, and one taste pick if there is one.
