# Runs on Evan's Mac mini (M4)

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
