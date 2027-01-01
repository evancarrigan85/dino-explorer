# The visit one plays

Evan, 25 Dec 2026: “it shouldn’t be just a skit”; “we need controls and gameplay implementation too.” **Play**, on the picture of a land animal’s family page, opens it over the whole screen. You are one of the children, on the animal’s own ground, and the others are whoever the page says under “Who’s coming?”. There is no goal, score, clock or way to lose. How you come decides how it answers. The small picture on the page still goes by its script (docs/PARTY.md).

## The controls (`engine/hands.ts`, `engine/Pad.tsx`)
| | thumb | keys | game pad |
|---|---|---|---|
| walk; further: run | press anywhere and push | arrows or WASD; Shift, or held 1.2 s: run | left stick or cross; right out, or B: run |
| go there | tap the ground, the animal, the dog, the trunk, a fern (and it is pulled up next) | | |
| do what the picture shows | the large button | Space | A |
| call | the small button | E | X |
| be another child | tap them | Tab | Y |
| the notebook | the round button with the open book | | |
| leave | the ×, or the phone’s way back | Escape | Start |

A tap is a tap however slowly it is done. A child is only meant when the finger is really on them; the animal, its nose and what grows come first beside them.

A thumb that is already on its way when the picture on the large button changes gets what it was after: for a quarter of a second the old one still counts.

**Who you are:** a small white mark over your head, and “This is you” when it begins; when you change, “You are the little one now”. **Where it is:** when its head is out of the picture for a while, a round arrow at the edge points to it, and takes you there. It comes for no blink, and stays for a second and a half after the head is back, so that a finger on its way finds it (`Visit.arrow`).

Until the living picture is there, a line says “Getting everybody ready”.

One thumb is enough. What is near is also a list of real buttons for a screen reader, and a quiet line says what came of each press. Away from us is always up. For less motion a tap is worked out to its end and the picture turns into it once.

The large button does one thing (`play/acts.ts`, the first that fits): put the fern down, let the hand down, hop down, jump (at a run), hold out the fern, bow back (while the animal waits for that: the picture shows the two of you bowing), knock (while that game goes on), a hand to the dog, a hand to the animal, knock on the trunk (where the animal knocks too), climb it, pull up a fern, stand up, get down small. Pushing at the trunk climbs it anywhere. When its nose is at your face the button is always a hand. Each picture stays on the button for half a second at least, and a press does what was shown. “Go to the fallen trunk” brings you to its middle.

## How the animal answers (`play/answers.ts`, `play/beast.ts`, `content/visits/<id>.json`)
| you | Triceratops, shy | Pachyrhinosaurus, playful | T. rex, very big | Velociraptor, small and quick |
|---|---|---|---|---|
| come running | draws back, looks a long time | bows, trots round you, waits | stands still, smells the air | bows, trots round you, waits |
| stand still | eats its way nearer | knocks on the trunk for you | stoops to look at you | bows, and waits for you to do it too |
| hold out a fern | comes and eats it | smells it and leaves it | smells it and leaves it | smells it and leaves it |
| come from behind | turns round to see | looks over its shoulder | looks over its shoulder | looks over its shoulder |
| go away, once it knows you | follows, eating | goes past and waits | comes along beside you | goes past and waits |

Every animal with a Play button has its own sheet: what it wants of you (`wants`: a fern, 25 of them; to smell you; the knocking game; the bowing game), how it answers, and what you can find out. One without would go by its temper (`usualSheet`). What it is given is what grows there: ferns, a bush in dry lands, grass in cold ones. It takes it only when its mouth is really there (`eats`), and only then does it chew and trust you more; one that cannot come to you lowers its head and waits, and you go the last steps by yourself. What a meat-eater has smelled and left falls from your hand when you walk on. Between times it has a few habits of its own (`OWN`: listens, shakes itself, scrapes), which give way to anything you do. An answer is a few bits, each a wish for its legs and neck, and is different the second and third time. A weightier one breaks off a lighter (`WEIGHT`).

**Trust** (0 to 3, for each child) is never shown as a number or a bar. It is seen: at 0 it stops eating when you stir, and a hand on its side is too much; then it eats on with one eye on you; at 2 it comes to smell your hair; later it shuts its eyes beside you. Standing still and giving it what it wants raise it. Running at it again and again lowers it.

**The ground remembers** (`play/floor.ts`): what is trodden lies down, what is eaten or pulled up is gone. The prints it came by are painted there and nothing is offered about them: no animal’s page has a line on its footprints, and a button that leads to nothing is a promise broken.

## Your hand and its nose (`visit.ts` hands, `beast.ts` meet)
Wherever you stand when you hold it out, the two of you meet: your palm is on its nose (a fern: at its mouth), you look at it, and we see both. You walk to where its head can come down, up to 24 m under the longest neck, come round to its face on our side if you were behind it, and kneel for a nose close to the ground. A head never comes down on anybody: while somebody stands under it, it waits, and you step out (`over`, `room4`, `behind1`). That its nose came to your hand is said at that moment, not when an earlier card has gone. Beside an animal as high as a house the button offers your hand, not a rest on the grass.

## How far you can go (`play/glade.ts`)
The animal keeps to some twenty-four metres (`its`). You can go much further: back to the top of the river’s bank or in among the trees, forty metres to either side, and some way towards us; trunks and rocks are solid, the roots of a forest giant as wide as they are drawn (`Stone.foot`), and nothing stops you that is not painted (`CLEAR`, `inWay`). Where it does end, a line says so for as long as you push on, and you look back at the animal. Behind the animal, any push goes round it and out.

## The others (`play/ways/`)
Each is moved by the same steps as you and has a few rules: how much it is wanted now, and what a thumb would do about it. The little one copies you a little late, pulls up a fern too and holds it out to the dog. The middle one, copied too often, rolls his eyes and then always plays along. The big one looks on until the fun takes her too, and then remembers that she is the big one. Stuart is startled, hides behind a leg, and comes out in front to say so. Declan comes to a hand’s breadth and is off; nobody’s hand is ever on him.

Nothing is begun by chance or by the clock. Every line of `Visit.log` says what it came of (`of`) or that it is a need of their own (`need`), and leads back to you in four steps at the most. The same thumb gives the same visit. No animal’s foot comes within 0.4 m of anybody, and it never charges or bares its teeth.

## What you find out
Things found by doing, not by reading: a hand on its side, its nose at your hand, walking on with it next to you, a fern eaten out of your hand; and where no hand reaches, standing close for a moment and looking. One line comes up, first what you did, always as something that has happened (`WHY`: “You put your hand on its side.”), so that it is still true when you have gone on; and goes when there has been time to read it (8 to 20 s); it is word for word from the animal’s own page with its mark; `export-content.mjs` stops the build if it is not there. The notebook keeps it on this device (`engine/book.ts`), and the page says “You found this” beside it. How an animal would behave with children is **imagined**, and no line claims it.

Only what happened is said. “It walked beside you” needs the two of you going the same way, no more than some three metres apart, for nearly two metres (`strolls`); its nose “again” needs it to have been away; “It ate out of your hand” needs it to have eaten. A thumb among ferns is always offered one: every green thing that is drawn there and can be pulled up (`glade.greens`), up to a step away for an animal that wants ferns; right at your feet where nobody wants one, and only half a step off beside one as high as a house, where your hand comes first.

When all of it is found, a line says so, and that you may stay as long as you like. The notebook then leads on to the others of its family (`leaf-kin`).

**Read it to me** (`play/aloud.ts`, `play/Reads.tsx`): on the card and beside every line of the notebook, for whoever does not read yet. The voice is the device’s own and speaks the written words; one that would send them elsewhere is not used, and where there is none, there is no button. The card stays till it has been read. Once asked for, the next cards are read too, until one says stop.

The card has a × (a tap on it), and while it stands there the camera keeps the animal’s head below it. What you found is also in the notebook of any scene where that animal lives (`Notebook.tsx`, `foundOf`). Some things one would not know from the picture are said on it for four seconds (`tellIt`): that it has smelled the fern and leaves it, the end of the ground.

**The thread** (`play/Part.tsx`, `play/Leaf.tsx`, `creatures/parts.ts`). So that a child can tell there is something to find out, in pictures first and with nothing counted:
- A slip at the beginning, for some seven seconds and only while something is still to be found: “There are things to find out here.”, and a round window onto each part of the animal where there is something, painted from its own body. On the rim is what one does there: a hand, something to eat, somebody walking along. What is not found is a shadow, as in the notebook of a scene.
- The card of a find shows its window in colour. When the card goes, the window flies into the notebook button, under the sound button (not for less motion).
- That button opens the notebook at this animal’s page: what you found first, in the words of its own page with their mark; and what is left as a shadow, with what one would do. The visit waits. Escape, the phone’s way back and the × shut the notebook and not the visit.
- The same page opens from a small button beside Play, once there is something in it.

## The bowing game
A small quick animal comes round to where you can see it, a step or two before you, half turned to us and in no bush (`before`), goes down in front to the ground with its tail in the air, and stays there for more than a second (`bowing`). Then it waits. You bow too, with both arms swept out behind (`troop.ts`, 'bow'), and it answers within half a second. All of it is in the picture, on an upright phone too. The bow is **imagined**, like all it does with the children.

## Sound (`play/heard.ts`, `play/sounds.ts`)
Off until one asks, and then after a touch: the round button under the ×. The choice is kept on this device; nothing sounds before a touch all the same. It is the same choice as the sound button on the page (`EARS` in `creatures/barks.ts`); none for less motion. When it begins, and when the animal first calls back, the page says for some seconds, marked Imagined: “We made up all these sounds, and its voice too.”

`Heard` makes no noise: after each step it writes down what has just been seen to sound, where and how heavy it was. A foot when it comes down (earth, sand, litter, a fern, the wood of the trunk), knuckles or a nose on the trunk, a fern that comes up, a jaw when it closes, a breath when its nose is close by you, your call, its answer, a dog’s bark. So the same thumb hears the same. `Sounds` makes them, by the engine of the living scenes (`engine/voice.ts`): lower for the heavier, softer and duller far off, left and right as one sees it. An animal’s voice is the one it has everywhere here, by its length.

## How it feels (`play/walk.ts`, `play/lens.ts`)
A foot lifts 0.02 s after the thumb, nine tenths of a run is there in 0.4 s, right round takes 0.6 at the most, and no sole slides. The camera never turns more than 12 degrees. It comes right up to the two of you when its nose is at your hand, draws back when the animal hides you, and makes room for its head while you stand or it answers you, as far as 15 m, or for the longest necks 17 on an upright phone and 23 on its side. The first picture has the whole neck and head in it. On an upright phone you stand in the lower third, just over the buttons, and the animal has the rest. With your hand on its side the picture steps back till its eye is in it too, under the line that says what you found out (up to 10 m: not for a neck as long as a bus); “Go to” brings you to its shoulder, where a hand reaches, and the others stand behind you, not large in front. While it knocks on the trunk its whole face is in the picture. You begin beside a small animal, not before it, and a little more light falls on it. What stands between you and us never stays there: “Go to” brings you to its near side. Where a big animal stands before you, the camera goes where one sees you, nearer, wider or over its back (`sees1`); and where that does not help, there is a round place in its skin that one looks through (`open`, `port` in `body/paint.ts`).

## A whole place (`play/roam.ts`, `content/play/<scene>.json`)
Evan, 27 Dec 2026: “the kids being controllable and simple actions like collect and feed”; “make it the same for all scenes”. A scene with a file in `content/play` has a Play button, and one walks a child about in it, among everybody who lives there. Hell Creek was the first; Laetoli and White Sands followed. All 27 scenes, and what each needs: `docs/SCENES-PLAY.md`.

- **It is the same visit.** `Roam` is a `Visit`, shown by the same `Play.tsx` with the same thumb, buttons, cards and voice. Only the ground (`meadow.ts`, the whole place instead of twenty-four metres) and the company differ.
- **The animals keep their own rounds** (`engine/show.ts`) till you come near one, touch it, or choose it from the list. Then it is *lent* to you (`Show.guests`) and has a mind for you, as in the visit to one animal. When you go to another, the last one walks back to where its round has it: round whoever stands in the way, never faster than it walks, and falls in without a jump.
- **What lies about** (`things`): up to six small things, each a shape of its own in `land/things.ts`; its picture on the card is painted from that shape (`play/thing.ts`). The nearest within nine metres is marked, with its name; outside the picture, an arrow waits at the edge. Touch it and you go and pick it up. The card and the notebook have its line.
- **Draw what you see** (`play/draw.ts`, `play/sketch.ts`). Sit down small, and when an animal in plain view does something, the big button is a pencil. The picture is taken from the page itself, painted once with the animal and once without, and drawn as pencil and wash; it goes to the notebook (`play/Drawings.tsx`), one page for each thing each of them does (`draw` in the file). `shows` reads what it does off its body, so nothing is offered that one does not see. Drawings stay in this browser and are sent nowhere.
- **Creep up** (`play/creep.ts`; `shy` in the file, only for plant-eaters that draw back). It begins when you walk towards a shy one from three metres or more. The sign over its head says *eating*, *listening…* or *looking!*: walk while it eats, stand still from *listening*. There is most of a second between the two. If it sees you move it goes a few steps off, and you may go on from there, a little easier each time. While you creep the camera stands further back and keeps the animal in the picture (`lens.creeps`); the game does not begin before its head or its body is in it. Close to it, it lets you be, and eats out of your hand. Whoever tapped it stands still by themselves. It is over once and for all when it has smelled you or eaten from your hand, not because time has passed.
- **Step in its tracks** (`play/tracks.ts`; `tracks` in the file). A trail of footprints lies in the ground. Its prints are put down by the steps of the body that made them (`creatures/body/mover.ts`) and painted as hollows, pressed in and never glowing (`land/prints.ts`, `land/hollow.ts`). Come to where it begins, or choose it from the list, and a mark named *next step* goes from print to print at the pace they went at; so your own legs find out whether they strolled or ran. Fall behind and it waits; walk off and it stays there for another time; at the end there is a card. People’s trails are gone along *beside*, at least 0.6 m off (the exporter insists), and the people themselves are not met. A pace that no paper gives is called a guess on the card.
- **What is true.** Every line in the file names a line of the scene’s brief (`from`) and is as sure as that line, never surer; an imagined line cannot be used. Where a thing lies, and you being there, are imagined, and the slip and the notebook say so. A `hint` is held against the land by `roam.mjs`.
- **The clock.** The scene stops while you play, you walk in at its moment, and it goes on from where you leave.

To add a scene: it needs a land one can stand in and a place in `src/places`; then a file in `content/play` (how far one can walk, who takes to you and how, what lies there), and shapes for new things. `node app/scripts/roam.mjs <scene>` says whether it holds.

## To add
- **An animal’s own answers and finds:** a file in `content/visits`. A new kind of answer: one more entry in `ANSWERS`.
- **Something for the button:** an entry in `ACTS`, before `stand`, and its picture in `play/icons.tsx`.
- **Something the others do:** a rule in `play/ways/<who>.ts`, reading `v.stirs`.

No Play button for sea animals, snakes, people, whoever sits on a nest, or without WebGL (`play/playable.ts`). There one short line at the foot of the picture says that one can walk or swim with them and not play yet. “Be one of these animals” could take the same `Hands` and `Pad`.

## Checks
`node app/scripts/roam.mjs [scene]` walks about in a whole place without a page, in ten seconds: its parts run side by side, and one that never ends is stopped and called wrong. `ONLY=draw`, `ONLY=creep`, `ONLY=tracks` or `ONLY=ways` (no way across the place may hold the picture up) is one part. `--only roam` is the same place on the page, `--only draws` and `--only creeps` its two games.

`node app/scripts/visit.mjs [animal …]` plays it without a page (`SAY=1` says everything, `LONG=3600` an hour); `node app/scripts/visit-seen.mjs [animal …]` looks for what two people found who had never played it: something said that had not happened, something unseen in the way, you behind the animal. `HERE=1 node scripts/check.cjs --only visit` plays it in one. `.vis-cv` carries `play` for both. `node app/scripts/visit-film.cjs <out.mp4>` films it, played by a thumb, as sharp as on a good telephone, but without sound. A slow device leaves out the outer layers of fur and feather, and there a Velociraptor looks smoother than it is drawn (`body/paint.ts`: under 180 pixels long). Its own work in a picture: 2.5 ms on a machine with no graphics chip. **Not measured on a real phone.**
