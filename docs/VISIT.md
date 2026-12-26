# The visit one plays

Evan, 25 Dec 2026: “it shouldn’t be just a skit”; “we need controls and gameplay implementation too.” **Play**, on the picture of a land animal’s family page, opens it over the whole screen. You are one of the children, on the animal’s own ground. There is no goal, score, clock or way to lose. How you come decides how it answers. The small picture on the page still goes by its script (docs/PARTY.md).

## The controls (`engine/hands.ts`, `engine/Pad.tsx`)
| | thumb | keys | game pad |
|---|---|---|---|
| walk; further: run | press anywhere and push | arrows or WASD; Shift, or held 1.2 s: run | left stick or cross; right out, or B: run |
| go there | tap the ground, the animal, the dog, the trunk | | |
| do what the picture shows | the large button | Space | A |
| call | the small button | E | X |
| be another child | tap them | Tab | Y |
| leave | the ×, or the phone’s way back | Escape | Start |

One thumb is enough. What is near is also a list of real buttons for a screen reader, and a quiet line says what came of each press. Away from us is always up. For less motion a tap is worked out to its end and the picture turns into it once.

The large button does one thing (`play/acts.ts`, the first that fits): put the fern down, let the hand down, hop down, jump (at a run), hold out the fern, a hand to the dog, a hand to the animal, knock on the trunk (where the animal knocks too), climb it, look in the footprint, pull up a fern, stand up, get down small. Pushing at the trunk climbs it anywhere.

## How the animal answers (`play/answers.ts`, `play/beast.ts`, `content/visits/<id>.json`)
| you | Triceratops, shy | Pachyrhinosaurus, playful | T. rex, very big |
|---|---|---|---|
| come running | draws back, looks a long time | bows, trots round you, waits | stands still, smells the air |
| stand still | eats its way nearer | knocks on the trunk for you | stoops to look at you |
| hold out a fern | comes and eats it | smells it and leaves it | smells it and leaves it |
| come from behind | turns round to see | looks over its shoulder | looks over its shoulder |
| go away, once it knows you | follows, eating | goes past and waits | comes along beside you |

Every other animal goes by its temper (`usualSheet`). An answer is a few bits, each a wish for its legs and neck, and is different the second and third time. A weightier one breaks off a lighter (`WEIGHT`).

**Trust** (0 to 3, for each child) is never shown as a number or a bar. It is seen: at 0 it stops eating when you stir, and a hand on its side is too much; then it eats on with one eye on you; at 2 it comes to smell your hair; later it shuts its eyes beside you. Standing still and giving it what it wants raise it. Running at it again and again lowers it.

**The ground remembers** (`play/floor.ts`): what is trodden lies down, what is eaten or pulled up is gone.

## The others (`play/ways/`)
Each is moved by the same steps as you and has a few rules: how much it is wanted now, and what a thumb would do about it. The little one copies you a little late, pulls up a fern too and holds it out to the dog. The middle one, copied too often, rolls his eyes and then always plays along. The big one looks on until the fun takes her too, and then remembers that she is the big one. Stuart is startled, hides behind a leg, and comes out in front to say so. Declan comes to a hand’s breadth and is off; nobody’s hand is ever on him.

Nothing is begun by chance or by the clock. Every line of `Visit.log` says what it came of (`of`) or that it is a need of their own (`need`), and leads back to you in four steps at the most. The same thumb gives the same visit. No animal’s foot comes within 0.4 m of anybody, and it never charges or bares its teeth.

## What you find out
Things found by doing, not by reading: a hand on its side, its nose at your hand, walking beside it, letting it follow you. One line comes up, word for word from the animal’s own page with its mark; `export-content.mjs` stops the build if it is not there. The notebook keeps it on this device (`engine/book.ts`), and the page says “You found this” beside it. How an animal would behave with children is **imagined**, and no line claims it.

## How it feels (`play/walk.ts`, `play/lens.ts`)
A foot lifts 0.02 s after the thumb, nine tenths of a run is there in 0.4 s, right round takes 0.6 at the most, and no sole slides. The camera never turns more than 12 degrees. It comes right up to the two of you when its nose is at your hand, draws back when the animal hides you, and makes room for its head while it answers you.

## To add
- **An animal’s own answers and finds:** a file in `content/visits`. A new kind of answer: one more entry in `ANSWERS`.
- **Something for the button:** an entry in `ACTS`, before `stand`, and its picture in `play/icons.tsx`.
- **Something the others do:** a rule in `play/ways/<who>.ts`, reading `v.stirs`.

Not joined on: the dogs’ voices and the sound of a knock (`creatures/HearThem.tsx`). No Play button for sea animals, snakes, people, whoever sits on a nest, or without WebGL (`play/playable.ts`). “Be one of these animals” could take the same `Hands` and `Pad`.

## Checks
`node app/scripts/visit.mjs [animal …]` plays it without a page (`SAY=1` says everything, `LONG=3600` an hour). `HERE=1 node scripts/check.cjs --only visit` plays it in one. `.vis-cv` carries `play` for both. `node app/scripts/visit-film.cjs <out.mp4>` films it, played by a thumb. Its own work in a picture: 2.5 ms on a machine with no graphics chip. **Not measured on a real phone.**
