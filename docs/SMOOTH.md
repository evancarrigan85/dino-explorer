# Smooth

Evan, 24 Dec 2026: “Needs to run smoothly in browser it's so slow and [chugging].” This outranks every new feature. A beautiful picture that stutters is not beautiful.

## What was measured that day (a phone-sized page, a processor slowed four times, which is about a middling phone; nothing else running)
| | the page's work before the first picture | the work in each frame after it | longest stop |
|---|---|---|---|
| a scene seen from above | 13 to 27 s | 290 to 1550 ms, some of it this machine's lack of a graphics chip | 7.3 s |
| the globe | 7 s | small when still; 3.4 s stops as it settles | 3.4 s |
| a family | 10 s | 16 ms | 5 s |

Why. One frame of Hell Creek from above: 665 shapes filled, 404 lines stroked, 150 pictures copied, the bodies copied off the graphics chip twice, and `readPixels`, which makes the page stand and wait for the chip. Hardly any of those shapes had moved since the frame before. Up to 27 door pictures, unseen or barely seen, were being painted too. Everything the app can show arrives as one 3.2 MB script. Shaders are waited for one by one.

## The budget (app/scripts/smooth.mjs, alone on the machine, `--slow 4`)
| | first picture | the page's own work before it | own work a frame | stops after the first picture |
|---|---|---|---|---|
| scene from above | 3 s | 2 s | 10 ms | none over 100 ms |
| a place stood in | 4 s, its sky at once | 2.5 s | 10 ms | none over 100 ms |
| a family | 3 s | 2 s | 8 ms | none over 100 ms |
| the globe | 3 s | 2 s | 10 ms while turning, 0 when still | none over 100 ms |

“Own work” is JavaScript; painting that a real graphics chip would do does not count, but it is kept small by counting calls (app/scripts/smooth-count.cjs): in a frame with a still camera at most 60 canvas 2D calls, one picture copied from a WebGL canvas, and never a `readPixels`, `getImageData`, `getError`, `finish` or a status asked of a shader that is not known to be ready.

## The rules
1. **Paint only what changed.** What does not move is painted once and kept (a sprite, a layer a little larger than the screen, a texture). A camera that slides moves the kept layer; it is made again in spare moments, not in the frame.
2. **One clock** (`engine/pace.ts`). No other `requestAnimationFrame` loop runs. One main picture at a time; side pictures take turns and hold still while a scene is open. Thirty steady beats sixty uneven.
3. **Never wait for the graphics chip.** Nothing is read back while things move. How fast it goes is judged by the time between frames.
4. **Nothing long on the page's own thread.** Over 8 ms of work goes to a worker, or is cut up with `later` and `breathe`. Building a land, sculpting a body and laying out a scene are long.
5. **Shaders are asked for early and looked at late**: compile all, link all, then ask `COMPLETION_STATUS_KHR` (KHR_parallel_shader_compile) each frame; no LINK_STATUS before it says yes, no info logs unless linking failed.
6. **Bring only what this page needs.** Each screen is its own piece of script; the first screen's own is under 400 KB before compression. Pictures decode off the thread (`createImageBitmap`, `img.decode`).
7. **Softer before slower, slower before jerky.** The pacer lowers sharpness by steps, then the rate. A picture on a phone never needs more than two pixels to a point, and a moving land no more than 1.5.
8. **Let go.** Leaving a screen frees its canvases, textures and workers; phones close pages that keep too much.
9. **It must look the same.** Compare a picture from before and after, at the same moment. What a reader would miss is not cut; what nobody would notice, is.

## The land one stands in and the family pages (24 Dec 2026)
- **A page opens with files, and comes alive behind them.** `public/meet/<id>.webp` is the first moment of each animal's visit, `<id>-small.webp` each of the small ones in the rows, `<id>-bust-small.webp` those of “More families”. They are painted by the app itself (`node app/scripts/meet.cjs`, after a build, when a body, a coat or a land has changed). `data-still` says the kept one is showing, `data-drawn` that the living one is.
- **A row rests.** A small one has a clock of its own, that goes only for a few seconds after it is touched. Until then the second graphics canvas is not even begun.
- **A shader is made ready the first time it paints, all of it.** On a chip-less machine that was twelve seconds of the first thirteen. So the body's painter is three (`turn` in `creatures/body/paint.ts`): its shape alone, for the sun's map; the body; and hair, begun only where there is hair to paint. Every look at a picture stands once in the text, inside a loop, not ten times.
- **Lit at the corners.** Leaves and blades take their light and their air at their corners (`PLANT_V`), not in every pixel.
- **The sky is kept** in two pictures of 460 or so on a side and turned slowly from one to the next; each is painted a strip a frame, never whole.
- **It begins small** (`engine/ease.ts`): 0.62 of a pixel to a point, and a step sharper for every seven pictures that came in time. At the lowest step the land also leaves out the far small plants, the hair, and the second size of each surface.
- **No more triangles than pixels** (25 Dec 2026). A family's picture on the lowest step is 49,000 pixels, and 230,000 triangles went into it: 120,000 of ground, much of it behind the camera or beside the view. On the two lowest steps (`lean` in `engine/ease.ts`) the near ground is laid with every second corner, of each strip only the rows in view are painted, whoever stands under sixty pixels has the coarsest body, and shadows are thrown by coarse ones: 12,000 of ground. The far ground keeps every corner, for it is the skyline. A picture asked for at an exact moment uses none of this. On a machine with no graphics chip that is about a quarter less work for each picture; the rest is the painting of the pixels themselves.

## Words and a picture first, what makes it live behind them (25 Dec 2026)
A scene from above, a place stood in, a walk and a family are each two pieces. The first is the page: its name, its words, its cards and the picture kept of it (`Diorama.tsx`, `Living.tsx`, `Walk.tsx`, `FamilyView.tsx`; 72 to 151 kB before compression, where they were 598 to 983). The second lays the ground, sculpts the animals and paints (`diorama/live.ts`, `engine/live.ts`, `walk/live.ts`, `creatures/Meeting.tsx` with `creatures/alive.ts`). `index.html` asks for both and for the picture in the same moment, the second last (`BEHIND` in `vite.config.ts`), so nothing is found out late. A page begins it with `useBehind` (`pieces.tsx`); if it will not come, the page keeps its words and picture, says so, and leaves out the buttons that would do nothing.
- The kept picture stays in the page, under the living one. With WebGL the stage's canvas lies over both; without it, or when the chip gives out, the plain canvas must be raised itself (`.fam-big[data-drawn]` in `styles.css`), or the picture hides a living animal for good. The block `no-webgl` looks at what a reader sees, not only at what says it was painted.
- **A scene from above comes in three frames, not one.** The land is handed to the chip in the first, painted in the second, and what stands on it follows from the third; how the animals choose what to do, and the soft shape of the mist, are worked out a little at a time while the land is on its way (`landUnder` in `diorama/terrain.ts`, `landed` in `diorama/draw.ts`). All of it in one frame was the longest stop of the opening: 650 to 850 ms of the page's own work on a slowed processor with no graphics chip, now 60 to 170. The block `layers` looks at that frame. What is left there is the wait for the first land to be painted.
- For the first three the whole weighs about what it did: what is gained is the order. A family is truly lighter, by some 130 kB: it brings its own members (`content/family/<id>.json`), not all eleven families.
- Who an animal is and how much room it takes (`creatures/who.ts`, `reach.ts`) come apart from what paints it. A page that only needs those must not import `creatures/index.ts`, or it brings every painter with it.

## How a moving scene is put together
From the back: the place's own small card, soft, until there is a picture; the land on a canvas of its own (`diorama/terrain.ts`), painted a strip at a time, coarse first where the chip is slow; low weather; the clear canvas where animals, trees and shadows stand, painted again only in the rectangles where something changed (`patch` in `diorama/draw.ts`); high weather and mist; the light, one plain wash. A scene seen from the side keeps its water, bank or cliff behind the clear canvas (`behind` in `diorama/steady.ts`). `diorama/room.ts` measures the time between frames: fewer pixels at first, more when a dozen frames in a row came in good time. Where frames come late, bodies are painted a sheet at a time, and each frame shows the newest there is rather than waiting (`paintSoon` in `creatures/body/paint.ts`). A picture asked for at an exact moment, or by someone who wants less motion, uses none of this: it is painted whole, on one canvas.
