# Runs on Evan's Mac mini (M4)

## 26 December 2026, step 3: the kids alone (`3fd5e77`) against live (afe0c31)

The one meant to go live first: the redrawn children and dogs on the family pages, no game. Live's source is the same as b972a93 outside the built `atlas/`, so its
figures are the runs of 25 December below. On the graphics chip, alone, one at a time. No code, check, limit or baseline was changed.

**Whole app check:** 1,326 passed, 11 failed (31 min). Live: 1,188 passed, 8 failed. **New: two blocks.** Every failing block was run once more alone, and each failed again
with the same lines, but for small differences in the figures.

| Block | Run again alone | In short |
|---|---|---|
| `friend` (its line on the child's clothes was rewritten here; live passes the old one) | **fails again** | **the picture is right, the check reads it a frame or two too soon (below)**. Walking (t 2.2 s) the striped shirt and the shorts are found; at the meeting (t 11.1 s) no shirt or shorts are found where the check looks, and a little blue where the legs should be. 8330343 fails the same line; 86a5f53 passed the block |
| `solid` (new check) | **fails again**, the same figures as 86a5f53 | animals in front of a trunk or log do not hide enough of it. Only the land asked for with `?solid=1`. 8330343 passes it |

The exact lines, first run:

```
FAIL the child is painted whole, in a striped shirt and blue shorts, walking and meeting [{"all":{"red":0.035,"blue":0.016},"shirt":{"red":0.079,"blue":0},"shorts":{"red":0.045,"blue":0.089},"legs":{"red":0,"blue":0},"x":0.573,"top":0.523,"foot":0.864,"t":2.27},{"all":{"red":0,"blue":0.005},"shirt":{"red":0,"blue":0},"shorts":{"red":0,"blue":0},"legs":{"red":0,"blue":0.023},"x":0.723,"top":0.243,"foot":0.853,"t":11.11},{"all":{"red":0,"blue":0},"shirt":{"red":0,"blue":0},"shorts":{"red":0,"blue":0},"legs":{"red":0,"blue":0},"x":0.573,"top":0.523,"foot":0.864}]
FAIL and one that goes in front of it hides it [[0.33,"Tyrannosaurus rex in front of a trunk at 70 s"],[0.5,"Tyrannosaurus rex in front of a log at 313 s"],[0.78,"Thescelosaurus in front of a trunk at 361 s"]]
```

**Failures live has too (9 lines):**
- `tiles`, three lines: the same animals and scenes as live, so the freshly painted family pictures are none of them old. Still old, as on live: Guanlong, Suchomimus, Irritator and Hell Creek's standing picture.
- `globe`, the 2,000 Ma card. `place`, the Morrison's paragraph. `family`, flat drawings left on the family pages. `smooth-scenes`, canvas calls per frame.
- `place`, Kansas 85 Ma called “grassland”, and the eyeroll line that catches it. Not among live's eight, but live failed both three times of three with `--only place`. They come and go.

Live's eighth, `steady`, passed here.

**`friend`, looked at closely on the chip: the picture is right, the check reads it too soon.** Pictures and figures in `docs/mac/friend/` (`a-visitor` is the page's screenshot, `b-check` the canvas).
- Is the girl in the red striped shirt in (a)? Yes, in all 12 screenshots at t = 11 (three runs; at once, 100, 300 and 1,000 ms), and in the three at t = 2.
- Is (b) ever older than (a)? Yes. When the check's own reads are made first, in its own order, its first read at t = 11 found no shirt in 5 runs of 6. In a further three runs the canvas
  itself was saved at that instant: in two, `dataset.shown` said 11.10 and the canvas still held the picture of t = 2 (`run1-` and `run2-t11-first-read-1`). It held it for one or two frames,
  and was right by 20 and 49 ms after the first read; from then on it stayed right. The third was right from its first read, 33 ms in.
- At t = 2 too: in two of the three first runs the canvas had the girl and not yet the boy, while the screenshot after it had both.

**The rest:** classic suite 436 passed, 0 failed. Bench passes, every score the same as 86a5f53. Eyeroll 0 hits; `together.mjs`, after `export-content`, all rules hold.
Geography as live: only `factsAgree` 0.9333 against 1, the Isotelus sea. (It was stopped once, for the pictures above, and run again whole.)
`node tools/source/assemble.mjs dino-explorer.html`: git sees no change afterwards.

## 26 December 2026, step 2: the kids and the game together (`8330343`) against live (afe0c31)

An early check, on the graphics chip except geography, alone, one at a time. No code, check, limit or baseline was changed.

**Whole app check:** 1,383 passed, 15 failed (37 min). Live: 1,188 passed, 8 failed. New, each block run once more alone:

| Block | Run again alone | In short |
|---|---|---|
| `feet`, three lines (live passes) | **fails again**, same figures | 360 x 740: the buttons under the picture, for T. rex, Titanoboa and Microraptor |
| `visit` (new), the bow | **fails again**, same figures | the Velociraptor is bowed to by name, but it does not bow once more |
| `visit` (new), the mark over your head | **fails again**, nearly the same figures | when you become another, `new` is `false` |
| `walkers-kept` (new) | **fails again**, for other kept settings | the page opens each time with somebody coming; the choices ticked in the chooser are counted as 0 where 6 are looked for. Which kept settings do it changes from run to run, so it looks like a count made too soon |
| `friend` (rewritten line) | **fails again** | as in step 3: the check reads the canvas a frame or two too soon. Not looked at closely on this commit. In both runs here the legs have some red too (0.018) at t 2.4, which the kids alone do not |
| `family`, an error on the page | **passes** | seen once in two: “Cannot read properties of null (reading 'carve')” |

The exact lines, first run (`walkers-kept` shortened):

```
FAIL 360 x 740, tyrannosaurus-rex: who comes and the sound stand under the picture and not on it, every button can be touched (44 px), and they are clear of each other and of the line that says what is happening [-2,4,44,true,7]
FAIL 360 x 740, titanoboa: (the same) [-2,4,44,true,7]
FAIL 360 x 740, microraptor: (the same) [-2,4,44,true,7]
FAIL visit: a mark over your head says which one you are, and again when you are another [{"on":"true","new":"true","says":"This is you","off":7.9689034572169435},{"on":"true","new":"false","says":"This is you","off":7.993439836207332}]
FAIL visit: when it bows and waits, the button bows back, by name and by a picture of its own; and it bows once more ["Bow back to the Velociraptor",839,["animal snorts","big taps her foot","animal stands easy again","little goes to see for himself","big goes to the little one","big stands and looks"]]
FAIL something broken or from an older version, kept on the device, never breaks the page: 7 {"on":"big,middle","row":"big,middle",…,"kept":null}0 | null {…}0 | [] {…}0 | {"kids":["boy","girl",null],"dog":"rex","looks":7} {"on":"big","row":"big",…}0 | {"kids":["middle","little"],"dog":"stuart",…} {"on":"middle,little,stuart",…}0
FAIL the child is painted whole, in a striped shirt and blue shorts, walking and meeting [{"all":{"red":0.058,"blue":0.021},"shirt":{"red":0.119,"blue":0},"shorts":{"red":0.081,"blue":0.118},"legs":{"red":0.018,"blue":0},"x":0.572,"top":0.523,"foot":0.864,"t":2.39},{"all":{"red":0.003,"blue":0.005},"shirt":{"red":0,"blue":0},"shorts":{"red":0.007,"blue":0},"legs":{"red":0.004,"blue":0.023},"x":0.723,"top":0.244,"foot":0.853,"t":11.07},…]
FAIL the family pages raise no errors Cannot read properties of null (reading 'carve')
```

**Failures live has too:** `tiles` (three lines), the 2,000 Ma card, the Morrison's paragraph, flat drawings left on the family pages, canvas calls per frame. Kansas 85 Ma and its eyeroll line passed in the
whole run and failed alone: they come and go. `tiles` here also calls old, as expected: the kept pictures of the T. rex family and *Sahelanthropus*, White Sands and one of its animals. `solid` and `steady` passed.

**The rest:** classic suite 436 passed, 0 failed. Bench, every score as 86a5f53. Eyeroll 0 hits; `together.mjs` all rules hold. Geography as live: only `factsAgree` 0.9333 against 1.

**The game's speed at phone size** (390 x 844, three pixels to a point, three children and a dog, a thumb walking and running in circles for a minute):

| | Frames a second | Worst frame | Work in a frame, middle / worst | Play opens in |
|---|---|---|---|---|
| Triceratops | 60 | 16.8 ms | 2.4 / 7.7 ms | 0.11 s |
| T. rex | 60 | 16.8 ms | 2.4 / 5.5 ms | 0.11 s |
| Patagotitan | 60 | 16.8 ms | 2.5 / 7.5 ms | 0.11 s |
| Triceratops, processor slowed 4 times | 60 | 16.8 ms | 1.2 / 7.9 ms | 0.20 s |
| T. rex, slowed 4 times | 60 | 16.8 ms | 1.3 / 9.4 ms | 0.20 s |
| Patagotitan, slowed 4 times | 60 | 16.8 ms | 1.4 / 7.3 ms | 0.20 s |

- No frame over 25 ms in any of the six minutes. It stayed at its sharpest all the while (1.5 pixels to a point, 585 x 1266), so it did not go softer to keep up.
- The work was timed in a second set of six minutes; frames and worst frame are from the first (the second had one long gap each, from the screenshot taken at the end).
- The slowing was real: the same sum in the page took 4.4 times as long. The work in a frame does not grow with it, probably because an idle M4 runs at a low speed; do not read those figures against each other.
- T. rex further, 20 s each: slowed 8 times still 60, none over 25 ms; 16 times 59.7, worst 50 ms, five frames over 25.
- This slows the processor and not the graphics chip, and an M4's chip is far stronger than a phone's. It says the game's own thinking is light. It does not say how it runs on a phone.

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
