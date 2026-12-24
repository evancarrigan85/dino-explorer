# The core: one canvas, one picture

How a scene is drawn from now on. `docs/DESIGN.md`, “The look”, says how it should look; this page says how that can run without a stutter on a phone that is not fast. What the animals do, what is known and what is said stay as they were: only the drawing is new. Code: `app/src/core/`. Try it: `#/diorama/hellcreek?core=1`.

## The shape

- **One canvas on the graphics chip, one context, one depth buffer.** Raw WebGL2. Not three.js: we need a dozen small programs of our own, bent bodies and our own files, and would be paying 150 KB and a second way of doing things for very little of it. The globe keeps three.js.
- **The board.** Everything is in metres on one board: X to the right along the page, Y down the page along the ground, Z up. A point is seen at (X, Y − 0.8·Z); of two points seen in one place, the larger Y is nearer. A turned scene is turned when it is baked. So an animal walks behind a trunk, a log or a bank by itself, and nobody sorts anything.
- **Baked beforehand, by a script, into small files:** everything that does not change. Bodies: real solid meshes at three levels of detail, coats with their strokes, bones. Land: heights, colour, the shade of all that stands still, the strokes. The page works out nothing it could have been given.
- **Bent on the chip.** Each animal’s bones go over once a frame, as one row of a small picture of numbers. All animals of one kind and level are one draw.
- **Beside the page:** what the animals decide, ten times a second, in a worker, about 1.5 seconds ahead (`crowd.ts`). A frame is read between two steps. If the worker is late the clock waits; nobody jumps.

One frame, always in this order (`show.ts`): where we look from, the hour, who is near · every layer works out its numbers and sends them once (`step`) · the sun’s map, of what moves only (`dark`) · the page: what is solid, bodies first and land last (`solid`), what is cut out, leaves and fringes of hair (`cut`), what one sees through, water’s sheen, rain, dust, mist (`clear`). Then nothing: no veil, no wash, no filter over the whole.

## The budget (one frame, phone, opening view)

| | at most |
|---|---|
| draws · passes | 60 · 2 (the sun’s map and the page) |
| triangles | 250 000 on the page, 80 000 in the sun’s map |
| pixels of the page | 430 000 (one to a point, 390 × 844, and a little); up to twice as sharp where there is room |
| looks into pictures per pixel | 4 for a body, 6 for land under water |
| sent over | 160 KB |
| copied from another canvas · read back · programs made after opening · stops over 50 ms | 0 · 0 · 0 · 0 |
| script | 4 ms on a phone of the middle sort |
| held on the chip · fetched before the first picture · in all | 120 MB · 1.5 MB · 8 MB |

`window.__core.told()` counts these at the chip itself, so they are the same on every machine. Frames a second measured where there is no graphics chip say only how bad it could be; say so next to them.

## The rules

1. Nothing goes from one canvas to another, and nothing is read back, while anything moves.
2. All programs are asked for in `open` and are ready before the first moving picture. Until then the kept still picture is there, and every button answers.
3. Nothing holds the page for more than 8 ms: files are opened beside it, and go to the chip in turns (`kit.soon`).
4. The governor (`governor.ts`) is the only judge. Softer first (the canvas itself gets smaller; nothing is made again), then plainer (`extras` 2, 1, 0), then a steady thirty. It dares to go up again, and waits longer after each time that failed. An animal is never left out.
5. Leaves and hair are cut out, never blended. Blending is for water, rain, dust and mist, and those stay thin.
6. A lost chip: the still picture comes back, everything is made again, the clock goes on.
7. Less motion asked for: one exact picture, and it stays. No such chip, or a file that does not come: the scene as it was before.
8. No chance. The same moment gives the same picture.

## The look, for next to nothing

- **The hand is in the paint.** Strokes are baked into the coat and the ground, along the form: along the fur, round the belly, down the bank. A second baked value, the *tooth*, follows the same strokes; it breaks the edge between sun and shade, and the line. It lies in the surface, so it never swims.
- **One hard edge between sun and shade** (`painted` in `glsl.ts`), the same for land and bodies. Deep shade keeps its colour.
- **A dark warm line** where a near form turns away (`inked`). It swells and thins with the tooth and is lost in the light. On figures and near things only, never on the far land.
- **Bleached air** (`airy`): what is far up the page goes toward the sky’s colour. Low sun, long shade, mist that lies low.
- **Few colours, and one that sings.** The scene’s palette is narrow and weathered; the one bright thing is chosen, and it is an animal’s.

## The land (`core/land/`, baked by `app/scripts/bake-land.mjs`)

- **It never turns under the eye, so its picture is kept as it is seen**, at (X, Y − 0.8·Z): ground, banks, trunks, logs and small plants painted together by a script, at twice the size it is kept in, 16 pixels to a metre. The fourth channel is the sun that reaches each point past all that stands still, a soft ramp whose middle is cut into a line on the chip, so it is crisp at any distance.
- **Squares of 32 m** (`tiles.ts`, `squares.ts`): the opening needs three, the rest come nearest first into one picture on the chip that is a window of 5 × 7 squares. Until one has come, a coarse picture of the whole land shows, and the square is laid over it softly. A picture that stays waits for all of them (`Layer.whole`).
- **One mesh** for ground and wood says only where things are: what hides what, and where water stands. Close where a bank bends, wide on the flat, no cracks.
- **Water has no sheet of its own.** Where the ground lies under the water’s height at this moment, its own shader paints water there: depth, a map of what stands over it upside down, two carried layers of strokes for ripples, a broken bright line at the edge, rings where rain lands. A flood is only a larger number.
- **Leaves** are cards from one sheet, laid over the front of the round thing they stand for, so that what walks under a crown is under it. A crown steps aside for an animal behind it, point by point, never as a veil.
- **The sun stands lower than the scene’s file says** (`LONG` in `tiles.ts`); which way shadows fall stays. The old way’s light is imagined too.
- **The first ten seconds of the animals** are worked out beforehand (`first.ts`, `steps.pack`), so a scene opens while their worker finds its feet.
- **When the scene’s file changes, bake it again:** `node app/scripts/bake-land.mjs <id>` (two or three minutes, needs Chromium and Python’s Pillow). `core-land.mjs` says when it is stale. A page whose scene and steps do not match does without the steps.

## How a scene moves over

1. It has solid land (`solid_land` in its file). 2. Run the two baking scripts for it; the files go to `app/public/core/`. 3. Look at it with `?core=1` beside the old way, at the same moments of its clock: opening, rain, flood, dusk; near and far; then “be this animal”. 4. `node app/scripts/core.mjs`, `core` in `check.cjs`, and the budget. 5. Then `wants.ts` lets it in without the switch. The old way stays for those without such a chip until every scene from above has moved; then it goes, with everything only it used.

## Two builders

They meet only in `types.ts` (`Layer`, `Frame`, `Kit`), `glsl.ts` and `pack.ts`, and change none of the three alone. **Bodies:** `core/bodies/`, `app/scripts/bake-bodies.*`, `app/scripts/core-bodies.mjs` (its check), `app/public/core/bodies/`. **Land:** `core/land/`, `app/scripts/bake-land.*`, `app/scripts/core-land.mjs`, `app/public/core/land/`, and everything else in `core/`: light, hour, camera, governor, show, crowd. The block `core` in `check.cjs` runs both checks by themselves. Until both are done, boxes stand in (`stand.ts`).
