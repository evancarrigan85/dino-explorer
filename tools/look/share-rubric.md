# The ready-to-share rubric

`tools/look/share.mjs` walks a **first visit, cold** — a fresh browser with nothing remembered — on a phone (390 × 844, touch) and a laptop
(1440 × 900), and photographs every screen a newcomer meets: the landing as it settles behind the front door, dragging the timeline (and
letting go in the Jurassic), a tap on the globe, “Take me to…” (Triceratops), a painting (the Kem Kem: its card, then stepping into it), the
Life list and its first animal, the first “?”, the Layers panel, Beneath the ground, How sure are we? (opened, then at “only what was found”),
the classic view and the periods page.

The bar (Evan, 16 Dec 2026): **a clear purpose, polish, elegance, insight and good taste throughout.** The reader is the one CLAUDE.md names:
a curious 10-year-old, and the adult reading over their shoulder, opening a link a friend sent, with no one to explain it. The standard is a
museum's: a good natural-history gallery, a great atlas, a well-made explorable. Judge as that stranger, harshly: a 7 is genuinely good, a 10
is the best of its kind you have seen anywhere.

## The five, and what 1, 4, 7 and 10 look like on one screen

**Purpose** — does this screen make clear what it is, what I am looking at, and what I can do next?
- 1 — I cannot tell what this is or why I would stay; the screen assumes I already know.
- 4 — I can guess (“a globe … of the past?”) but nothing says it; controls are there without a reason to touch them.
- 7 — One glance says what this is and where (when) I am; there is an obvious next thing to do.
- 10 — It draws me in: what it is, why it matters to me, and an invitation to the first step, in a line a child can read.

**Polish** — is everything finished? Alignment, spacing, nothing cut off or overlapping, nothing broken, no loading debris, controls a finger
can hit, type big enough to read.
- 1 — Broken: errors, blank areas, overlapping panels, text cut off or unreadable.
- 4 — Works, but rough: crowded edges, inconsistent spacing, small targets, a panel sits on something it should not.
- 7 — Clean and consistent; one or two small things a designer would fix.
- 10 — Nothing to fix; every edge and margin deliberate, on both devices.

**Elegance** — is it calm and simple? Is the globe (or painting) the hero, with the fewest controls and words needed, arranged with a clear
hierarchy?
- 1 — Cluttered: words and buttons everywhere, the picture buried.
- 4 — Busy: too many things compete; the eye does not know where to go.
- 7 — Calm, a clear hierarchy, the picture first; a little that could go.
- 10 — Nothing could be taken away; every element earns its place.

**Insight** — do I learn something true and worth knowing, and can I see how we know it (the people, the evidence, where it runs out)?
- 1 — Decoration only; nothing learned, or claims with no sign of where they come from.
- 4 — Facts, but flat or unexplained; how we know is missing or buried.
- 7 — I learn something real and see the evidence behind it, in plain words.
- 10 — A genuine “oh!” moment, and the trail back to the evidence is right there, honest about what is not known.

**Taste** — does it feel crafted and coherent: type, colour, imagery and words of one voice; nothing gaudy, kitsch, generic or
machine-flavoured; the tone warm and exact (CLAUDE.md: “wonder and belonging, never spectacle for its own sake”)?
- 1 — Gaudy, clip-art, emoji soup, mismatched styles, jargon or marketing voice.
- 4 — Inoffensive but generic, or a few clashes (a style from another site, a jarring colour, a stiff phrase).
- 7 — Coherent and handsome; a voice of its own.
- 10 — Beautiful and unmistakably itself; it would hang in a museum.

A screen a newcomer could not reach (the control was missing or failed) is not judged; it costs **polish** in the measures instead.

## The measures (deterministic; `measured()` in share.mjs)

Every number comes from the page and its pictures, never from chance:

- **purpose** — 50 if the first screen shows a plain sentence (6 words or more) saying what this is (the Earth, life, its history, years ago…);
  25 for the first screen's word count near 50 (lost linearly beyond ±40, all of it by ±120); 25 × the share of screens with a heading.
- **polish** — 100, less: 15 a page error (≤ 45), 5 a failed request (≤ 20), 10 a screen that scrolls sideways, 10 a broken image (≤ 20),
  6 a screen a newcomer could not reach (≤ 30), 5 a pair of panels lying on each other (≤ 20); on the phone 30 × the share of targets under
  24 px and 15 × the share under 44 px (on the laptop 20 × the share under 24 px); 20 × the share of text under 12 px; up to 10 for the globe
  taking over 30 s to be ready (in headless software drawing; a real device is far faster, so only a large delay counts).
- **elegance** — 100, less: up to 30 for words on a globe screen (from 70 to 260), up to 30 for the share of the screen under panels
  (phone 35% → 80%, laptop 25% → 60%), up to 25 for controls on the first screen (phone 14 → 34, laptop 18 → 44), up to 15 for sizes of type
  a screen (6 → 12).
- **insight** — 50 × the share of screens that say how we know (a paper, a source, “how we know”, “how sure”, found, measured, fossils);
  25 × the share of cards with a measured number (km, million years, °, m, %); 25 if the first screen says when you are.
- **taste** — 60 × the share of pieces of text that stand out from their ground as drawn (contrast 4.5:1, 3:1 for large type, read from the
  picture: the letters' colour against the median of the ground between them); 40, less 5 a jargon word shown (≤ 25: Ma, MYA, Myr, PaleoDEM,
  lithosphere, bathymetry, geoid, APWP, LLSVP, PREM…), less 3 an emoji in the text (≤ 15; CLAUDE.md: icons, not emoji).

## How the score is made

For each device and each of the five: the judge's mean over the screens, from 1–10 to 0–100 ((j − 1) / 9 × 100), weighed **0.6**, with the
measure weighed **0.4** (a dimension no screen has been judged on yet is its measure alone, and the run says it is not fully judged). A
device's score is the mean of its five; **the ready-to-share score is the mean of the phone's and the laptop's**, out of 100.

The judge writes `judge.json` in the run's folder (`~/.cache/before-us/look/<date>-share/`), one entry a screen:
`{ "phone/landing": { "hash": "<from judge-todo.json>", "purpose": 4, "polish": 6, "elegance": 6, "insight": 3, "taste": 6, "why": "…" } }`,
then `node tools/look/share.mjs --again` scores the run. A judgment is kept, in the baseline, while the screen's picture stays within 12 bits
(of 256) of the one judged; a screen that changes more must be judged again (`judge-todo.json` lists it). `--update` keeps a fully judged run
as the baseline if no dimension fell by more than half a point and no error, failed request, unreachable screen, overlap or sideways scroll
was added; `--bless` keeps it on purpose. Every run is appended to `share-history.jsonl`.

The pictures are taken with motion reduced (the globe's slow first turn would make every picture different). How the movement feels — a
hand turning the globe, the timeline under a thumb — is not in this eval: a picture cannot show it.
