# Runs on Evan's Mac mini (M4)

## 26 December 2026, step 1: the joined kids and dogs (`claude/studio-5-6`, 86a5f53) against live (afe0c31)

Live's source is the same as b972a93, outside the built `atlas/`, so its app check and geography are the runs of 25 December below. All on the graphics chip
except geography, alone, one at a time. No code, limit or baseline was changed.

**Whole app check:** 1,315 passed, 12 failed (28 min). Live: 1,188 passed, 8 failed. Five of the twelve live does not have. Each was run once more alone:

| Block | Run again alone | In short |
|---|---|---|
| `solid` (new check) | **fails again**, same figures | animals in front of a trunk or log do not hide enough of it |
| `walkers-kept` (new check) | **fails again**, same figures | on both phone sizes the longest line is not whole beside the two buttons (`whole: false`); on a wide screen it is |
| `natures` (live passes) | **fails again**, same figure | Kosmoceratops: its family is not on a phone's first screen (850) |
| `walkers-looks` (new check) | **fails again**, but the other way round | one of the two changes paints the large picture before the head: the jacket's was right the first time, the freckles' the second. An unsteady order |
| `site` (live passes) | **passes** (133 of 133) | seen once in two: the Kem Kem's pin had not left in time |

The exact lines, first run:

```
FAIL and one that goes in front of it hides it [[0.33,"Tyrannosaurus rex in front of a trunk at 70 s"],[0.5,"Tyrannosaurus rex in front of a log at 313 s"],[0.78,"Thescelosaurus in front of a trunk at 361 s"]]
FAIL who comes and the sound stand under the picture, not on it, beside the longest line there is, and are 44 pixels or more {"phone":{"over":false,"on":0,"each":false,"inside":true,"size":[[102,48],[70,48]],"stays":true,"whole":false},"small phone":{"over":false,"on":0,"each":false,"inside":true,"size":[[102,48],[70,48]],"stays":true,"whole":false},"wide":{"over":false,"on":0,"each":false,"inside":true,"size":[[218,48],[124,48]],"stays":true,"whole":true}}
FAIL under the name of every one of them: what it is like, what it wants and its habit, marked imagined; its job, marked, with its papers, or nothing; its family still on a phone’s first screen; and said to a screen reader 1: kosmoceratops not under its name with its family still on the first screen (850)
FAIL and at once: with a new colour the head comes first, then the large picture, painted once and not again and again while they get ready {"freckles":"picture,head","jacket":"head,picture"}
FAIL desktop: and the Kem Kem’s pin leaves: it is 30 million years older
```

`solid` is about the land asked for with `?solid=1` only; without it readers see no difference. The second run of `walkers-looks`: `{"freckles":"head,picture","jacket":"picture,head"}`. (The check wants the head first both times.)

**Failures live has too (7):** three lines of `tiles`, the 2,000 Ma card, the Morrison's paragraph, flat drawings left on the family pages, and Hell Creek's
canvas calls per frame. **Live's eighth is gone here:** `steady` passed. It ran once only.

**Declan's paws (block `feet`), five times on the chip: failed 0 of 5**, 57 of 57 each time. It passed in the whole run as well.

**The rest:** classic suite 436 passed, 0 failed (7.5 min; not run on live here). Bench passes, every score the same as live (sea life 84.4% against a baseline of 84.6%, on both). Eyeroll 0 hits; `together.mjs`, after
`export-content`, all rules hold. Geography the same as live (7 min): only `factsAgree` 0.9333 against 1, the Isotelus sea, as before.

## 25 December 2026: the speed update (`claude/speed-update`, b972a93) against live (`main`, aa24db6)

**Family pages, on the graphics chip** (T. rex, Velociraptor, Triceratops, Titanoboa; phone and desktop size; twice each). Both versions: 60 frames a
second, worst frame 17 ms, open in 0.83 to 0.95 s. The animal is redrawn 30 times a second at phone size (meant) and 60 on a desktop. A Mac playing a
phone, not a phone. With the processor slowed six times (four runs each, the middle): T. rex alive after 1,096 ms live and 1,069 updated, Titanoboa
1,010 and 995; the words after about 0.24 s on both. Too close to call a gain on this machine.

**Whole app check, alone:** live 1,163 passed, 14 failed (24 min); updated 1,188 passed, 8 failed (25 min). No failure is new.
- Mended: the four script sizes (`scene`, `stand`, `walk`, `family`). The heavy part now comes behind the words and the kept picture; it is still fetched.
- Not mended, though the long run passed them once: Kansas 85 Ma called “grassland”, and the eyeroll line that catches it. `--only place` failed both,
  on both versions, three times of three. They come and go; do not count them as fixed.
- On both: `steady` (the ground's heights worked out twice while a finger turns the globe), `tiles` (three lines: pictures older than their animals),
  the 2,000 Ma card, the Morrison's paragraph, flat drawings left on the family pages, and Hell Creek's canvas calls per frame (`smooth-scenes`).

**Geography, alone:** the same on both, to the last figure (7 min each). `factsAgree` 0.9333 against 1, the Isotelus sea, as before.
