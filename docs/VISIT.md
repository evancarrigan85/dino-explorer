# The visit one plays

Evan, 25 Dec 2026: “it shouldn’t be just a skit”; “we need controls and gameplay implementation too.” **Play**, on the picture of a land animal’s family page, opens the visit over the whole screen. You are one of the children, on the animal’s own ground. The small picture on the page stays as it was, and goes by its script (docs/PARTY.md).

Built so far: the controls, the ground, walking and running, the camera, the others and the dog going by their natures, and an animal that eats, walks on, notices and looks. **Not built: what the animal does about you, trust, and things to find.** Where they hang is at the end.

## The controls (`engine/hands.ts`, `engine/Pad.tsx`)
| | thumb | keys | game pad |
|---|---|---|---|
| walk; further: run | press anywhere on the picture and push: the ring stands where the thumb landed | arrows or WASD; Shift, or held 1.2 s: run | left stick or cross; pushed right out, or B: run |
| go there | tap the ground, the animal, the dog, the trunk | | |
| do what the picture shows | the large button | Space | A |
| call the others | the small button | E | X |
| be another child | tap them | Tab | Y |
| leave | the × | Escape | Start |

The phone’s own way back leaves too. Nothing needs two things at once, and one thumb is enough. What is near is also a list of real buttons for a screen reader, and one quiet line says what came of each press. Away from us is up, always. For less motion nothing moves between taps: a tap is worked out to its end and the picture turns into it once.

The large button does one thing, and its picture says which (`play/acts.ts`): let the hand down, hop down, a hand to the dog, a hand to the animal, climb the trunk, look in the footprint, stand up, get down small. The first that fits is on it, and it does not change under a thumb.

## How it feels (`play/walk.ts`, `play/lens.ts`; the numbers are in `LAW`, `PACE` and `FEEL`)
Measured by `node scripts/visit.mjs`, which fails if they get worse: a foot lifts 0.02 s after the thumb, a turn begins in 0.05, nine tenths of a run is there in 0.25 to 0.37, right round takes 0.42 to 0.48, a run stops in 0.2 to 0.3, and a sole that stands slides under a centimetre. The same notes give the same visit at 12, 30 and 60 pictures a second: the world goes in steps of a sixtieth.
- Whoever must turn right round slows for it first. The faster, the wider the turn.
- Nothing is an unseen wall. The animal, trunk, stones and trees stop you as they are, and you slide along them. At the edge of the ground you slow and turn. Behind the animal and pushed towards us, you go round it.
- The camera leads the way you go and never turns. It draws back when the animal stands between, and comes nearer while you stand still or hold out a hand. A small animal is looked at from nearer, and the others keep out of the line to it. When you are hidden, a small round picture of you shows where you are.

## Everybody has a thumb (`play/ways/`, `creatures/troop.ts`)
The others are moved by the same steps as you. Each has a few rules: how much it is wanted now (0 to 1), and what a thumb would do about it. The one most wanted is kept for most of a second. A rule never moves a body, so whoever you change into goes on in the same step. The little one follows and copies, the middle one goes and tries things, the big one walks beside you and minds the little one; Stuart trots ahead and stands between, Declan keeps just out of reach (docs/PARTY.md). Everybody makes way for you, and nobody stands between you and the camera.

Nothing is begun by chance or by the clock alone. Each thing says what it came of (`log`). No animal’s foot comes within 0.4 m of anybody, and it never charges, roars or bares its teeth.

## What is known and what is not
The body, size, gait and land are the ones the page already uses. How an animal would behave with children beside it is **imagined**, and no line claims it.

## For whoever builds the next part
- **Something new for the button:** one more entry in `ACTS`, before `stand`, with its picture in `play/icons.tsx`.
- **Things to find:** `Glade` lays the ground out and knows what stands where. `set` on a scene paints one more plant or stone where you say. Carrying and picking up have no place yet: put them on `One`.
- **What the animal does about you:** everything anybody does passes through `Visit.stir()`. `Beast.hear` gets each one, and already looks up and grows used to it. Answer with `answer()` in `play/stir.ts`: it is weaker than what it answers, so a chain dies away.
- **Trust:** `Beast.trust` holds a number for each of you and is empty. `Beast.extra` is laid over how it stands, for a lowered head or a flick of the ear. No bar and no number is ever shown.
- **Others joining in:** a new rule in `play/ways/<who>.ts`, reading `v.stirs`.
- **The dogs’ voices** are in `creatures/HearThem.tsx` and are not joined on here.

**The same controls for “Be one of these animals”** (`diorama/live.ts`, `diorama/you.ts`; not changed yet). Make `new Hands(canvas, { onRing, stirred })`, draw `Pad`, and in each step read one note: `move` is `you.push(x, -y, run)`; `to` is a tap at that share of the picture, through `toScene`; `act` is whichever of eat, drink, `stand()` or `rest()` its `told().can` allows, and the button shows that one; `next` is `another()`; `leave` closes it. `call` has no meaning there, so leave that button out.

## Where it does not work yet
Sea animals, snakes, people, whoever sits on a nest, and any device without WebGL: there is no Play button (`play/playable.ts`).

## Checks
`node scripts/visit.mjs [animal …]` plays it without a page, in seconds (`SAY=1` says everything, `LONG=3600` an hour of it, `SEE=1` prints where everybody is). `HERE=1 node scripts/check.cjs --only visit` plays it in one. `.vis-cv` carries `play` for both.

What a picture costs (its own work, a machine with no graphics chip, six steps to a picture): 1.6 to 2.1 ms; with the processor slowed four times 10 ms, where the family’s page itself takes 12. The budget of docs/SMOOTH.md is 8; with one or two steps to a picture, as on a phone that keeps up, some 2 ms of that go. **Not yet measured on a real phone**, and neither is the time from a finger to a changed picture: here only that the very next picture, or the one after it, has the answer in it.
