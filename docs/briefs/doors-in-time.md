# Doors in time: “The Same Spot”

**The idea.** A dog finds a footprint, it fills with water that holds the wrong sky, and the children jump in: the old land spreads out round them on the very same spot. The footprint is not there yet, and then the animal that made it comes and puts its foot down.

**The owner, 24 Dec 2026.** “the kids going through portals in time” · “Take some of the ideas” · “I don’t need adults in the game for now”. So: three children and two dogs, no grown-ups on either side. Nothing is built or timed yet. It comes after the release, on its own branch.

## The first door: Laetoli, second by second
About 38 s the first time, 15 s after that. A tap brings the next beat; without one, each comes by itself.

| s | What is seen | The line |
|---|---|---|
| 0–4 | Today: dry ground, low sun. The children are walking out of the picture. The pointing dog has stopped, one foot up, and will not come. | Wait. What has the dog found? |
| 4–8 | The small dog scratches loose dust from **beside** the mark, never in it. The children come back and squat. The camera sinks once to a child’s height and stays there. | |
| 8–12 | One small print. A touch on or near it lets in clear water. | Small and round. Whose foot? |
| 12–16 | A puddle no deeper than a shoe. A green-blue glimmer turns once inside it. Its sky is grey and gold; something huge walks there, upside down. Only the dogs’ ears turn. | This puddle is a make-believe door. Footprints like this were really found here. |
| 16 | A tap: they jump, beside the print, never on it. No tap for 6 s: the dogs step in first. | |
| 16–19 | One ripple runs to the skyline. Behind it the land is soft grey ash and thorn trees. | |
| 19–23 | They stand on a small patch of today’s earth. The huge one is far off, the right way up. The dog sniffs the empty place. The little one turns up two empty hands. | 3.66 million years ago. No footprint. Not yet. |
| 23–31 | Three horses hurry through on the slippery ash. The foal, close by a grown one, turns its head to the dog **as it goes** and one foot comes down exactly there. | It was you! A little three-toed horse. |
| 31–38 | More ash falls, soft as snow, and fills the print. When it thins it is today, and the print is at their feet. The small dog sneezes. | More ash covered it. That is how it was kept. |

Then it rests. On each visit its number decides who jumps first. One large button, a dog’s nose: **Again** (it starts at the water). One quiet one: **How do we know?**

## The doors and their evidence
All papers named are in `tools/source/refs.json`. Our briefs were written from abstracts and extracts, not whole papers.

**1. Laetoli, Tanzania, 3.66 million years ago. HOLDS. Build it.** `content/briefs/laetoli.json`
- *Certain (documented):* two grown three-toed horses and a young one left trails in this ash, in a quick, careful run (`horses`, renders1984, 10.1038/308179a0). The age (`age`, deino2010, masao2016). More ash covered the prints (`covered`, leakey1979, zaitsev2019). A relative of elephants left a trail at another spot in the same ash (`elephants`, mcnutt2021).
- *Worked out:* the ash was damp; thorn trees. *Best match:* the name Hipparion (our notes write “?Hipparion”).
- *Imagined:* this one print and its spot, the foal’s glance, the giant passing just then, its call, all colours.
- *Not known to us:* whether the side toes show in the prints, and how big they are. The app draws two side marks and a 7.5 cm foal’s print with no source. **Until somebody reads the paper, no line counts toes or gives a size.** If the side toes do show, the riddle may become “One big toe. Two tiny ones.” Vincelette, Renders and others 2023 (10.1098/rsos.230358, seen in Crossref) also discusses these prints; it is not in our files, so run `tools/verify_refs.py` first.

**2. Dinosaur Provincial Park, Alberta, about 75.5 million years ago. HOLDS, NOT READY.** `content/briefs/dinopark.json`
- *Certain:* footprints found there in July 2024 (`tracks-2024`, bell2025, 10.1371/journal.pone.0324913). *Worked out:* two were tyrannosaurs’, side by side (`two-hunters`); the age. *A guess:* Gorgosaurus; that the two walked together.
- *Imagined:* water by the print. Ponds are inferred for the plain (`wet-ground`, mayo2023), not for this spot.
- *Missing:* toes, length and depth. Read bell2025 before a line is drawn. Its turn: *just now*. The print is fresh, and its maker is still in sight.

**3. The Karoo burrow. STRUCK.** The burrows are real, and skeletons of Diictodon lay in three of them (`content/briefs/karoo.json`, `burrows`, `corkscrews-1987`, smith1987). But the same file says they are “from older Karoo rock than this scene”. This door would open on the wrong time, so it is not the same spot. It may return if it opens on the burrow’s own time and place, from the paper.

## Touch, sound, sight
- A small picture of a dog looking at you, on the globe’s first screen and on Laetoli’s card, always beside the ordinary scene button and never in its place. One tap opens it; the second tap is the jump.
- Nobody needs to read: the pointing dog looks at the next thing to touch.
- Sound, off until asked for and called imagined: scratching, water, a second of silence, another wind.
- **Less motion:** four still pictures and one button: dog and print; puddle; foal’s foot; home. Same words.

## How do we know? (behind its button)
- **Found:** Two grown horses and a young one left footprints in this ash. More ash covered them.
- **Worked out:** The ash was damp. The horses were probably the kind called Hipparion.
- **Imagined:** The puddle, the jump, this very spot, and the foal looking round.
- **Be a tracker:** What shape is it? How big? How far to the next one? The last tells you how it moved.
- The famous footprints here were covered again to keep them safe. If you find one, look, and leave it there. (agnew1998)

## Drawn cheaply
- One canvas, and a camera that moves once. `app/src/walk/stage.ts` already draws the ash, its fall, the prints and the dry ground long after; `walk/laetoli.ts` has the horses.
- Today is one kept picture, painted beforehand by the app. The old land is made ready while the dog digs. If it is late, he digs once more. Never a spinner.
- The ripple is today’s picture with a growing hole, over the old land and under the children. Both lands are drawn for those 3 s only. No blur, nothing read back.
- The foal is not steered. Run its path once, take where a foot really lands, and put today’s print there.
- **New work:** digging (no dog does it yet), two dogs at once (the party takes one), the children in Laetoli’s stage (untried), the water, the ripple, the script of beats.
- **Order:** read the paper → one dog, print, water, ripple and empty ash on a real phone (if that is not wonderful, stop and mend it) → the foot → home → the children → the way in and the stills.

## What the checks must ask
- No print on that spot before the foot lands; then the foot lands on it.
- All who go come home, both dogs too; nobody leaves the patch; no animal crosses it; no water over a shoe.
- No grown-up and no upright walker in any frame.
- The make-believe line is on screen while the water shines, and the glimmer stays inside the water.
- Each door names a trace and a paper in its own place’s brief, of that scene’s own time. No line gives toes or size without a source.
- The ordinary button still opens the scene in one tap. The same visit number gives the same door. Less motion gives four stills.
- `docs/SMOOTH.md`, phone slowed four times: a picture at once, a living one within 4 s, 10 ms of own work a frame, no stop over 100 ms.

## Left out, and why
- Grown-ups: the owner’s word. Danger, anyone lost, ghosts, deep water: it is for small children. Names: the line says “the dog”.
- A button into the full scene: that scene has grown upright walkers. Its own button stays on the card.
- Ash falling in the puddle’s sky: the prints were made on damp ash between falls, so it falls only at the end.
- The foal stopping: the trails show hurrying. The grown ones passing “well out”: our notes say the young one’s trail and a grown one’s cross.
- White Sands (bennett2021): many prints there look like children’s. They were real people, and its scene has a grown-up. Ask the owner first.
- Scores, notebook pages, a trail of doors: not until one door makes somebody say “again”.
