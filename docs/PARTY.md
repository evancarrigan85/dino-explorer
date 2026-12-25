# Who walks along

Evan, 24 Dec 2026: “the child has to walk along very convincingly natural movement … charming, beautiful movement”; “they all like the kid or are playful/indifferent”; “The kid should be able to be a boy or a girl too”; a dog can come along, and a little one, “so all three can walk and interact … really polished and unique and natural interactions with the kids interacting and seeing the dinosaurs”.

On a family page a small party walks beside the animal: a big one, a middle one and a little one, and one dog or none. Each child can be a girl or a boy; unless the reader says otherwise, the big one is a girl and the other two are boys. The reader picks who comes and how they look. It is make-believe, to show how big things were, and the page says so.

## The one feeling
A family out on the best walk of their lives. Nobody poses. Each one is busy with something of their own, and every so often they all look at the same thing. If a still from it could be a greeting card, it is too sweet; if it could be a mannequin in a museum, it is too stiff. Aim at a home film.

## Never
- Nothing about a real child in the code, the notes or a commit: no real names, ages or looks. Names and looks are typed in by the reader and stay on their device (`walkers.ts`).
- Every child is fully dressed at all times: T-shirt, shorts, shoes; or a winter jacket, long trousers and boots. In the sea, the T-shirt and shorts and a mask, never a jacket or a hat; the little one in the boat leaves both on the shore too.
- Nothing on their clothes is a brand, a slogan or somebody’s character. The small dinosaurs on the jacket are the outlines of our own animals (`app/scripts/prints.mjs`).
- No animal frightens them, and none is in danger. The little one is always within an arm’s reach of a bigger one when an animal taller than a child is near.
- No chance: what happens comes from the animal, the number of the stop and the clock. It holds still for people who ask for less motion.

## Who they are (it must show in the outline and the walk, with the colours switched off)
| | size | outline | walk | what they are like |
|---|---|---|---|---|
| the big one (a girl unless chosen) | 1.30 m | tall and leggy, thin arms, head a sixth and a bit of the height; hair by choice, and it swings late | light and quick on long legs; stops dead to look, then three running steps to catch up; slows down for the little one without thinking about it | in charge, and kind about it. Sees things first and points them out, quietly. Holds the little hand; crouches to say something at the little one’s height; stands a moment by herself, just looking up |
| the middle one (a boy unless chosen) | 1.09 m: his crown comes to the big one’s chin | small and wiry, a big head on a thin neck, knees and elbows, a gap in the smile | never just walks: hops, stamps, walks along the edge of things, runs ahead and is waited for | wants to try it. First to hold out a hand; copies whatever the animal does; measures himself against everything, on tiptoe; looks round to see whether his sister saw |
| the little one | 0.91 m | head over a quarter of the height, round tummy, short arms and legs, full cheeks | feet wide apart, short quick steps, arms a little out, a wobble at each stop, sits down with a bump | looks, hides behind a leg, comes out again; squats flat-footed to look at small things; lifts both arms to be picked up; follows the middle one everywhere, two steps late |
| Stuart, a red miniature pinscher, an old gentleman | 0.305 m at the shoulder and exactly as long | square, light in the bone, not a big guard dog made small: a short wedge of a head, broad at the brow, with a soft step to a tapering muzzle; large dark round eyes set wide apart; big broad ears on the corners of his skull, in a wide V, each of which may go out sideways on its own; a clean neck carried high, a deep narrow chest, a tucked waist, a stub of a tail. Red fawn, with a dark sable saddle, dark ears, a dark streak down his forehead and silver round his face | lifts his front feet like a small horse; never strolls | proud and brave, and startled by almost everything. The children are his. Mad for anything small that moves; it has always got away |
| Declan, a Brittany | 0.49 m at the shoulder | slim and leggy, a soft rounded head, chestnut over each eye and silken hanging ear with a broad white blaze between, freckled muzzle, pinkish-brown nose; the body nearly all white with a few small brush marks; soft long hair on legs and belly, and a long white plume of a tail that is never quite still | never still: a long easy trot in wide loops round the outside, or up and down the same few metres | the most aloof dog there is: he barks, he paces, and no hand ever rests on him; he hops away just out of reach, and is never far. He is “just tired” |

Dogs have a dog’s manners: they sniff the ground, look back at their people, shake after a fright, wag from the hips, bow on their elbows to ask for play. Stuart sits bolt upright with his front feet planted wide, and dozes like a small sphinx with his eyes half shut; Declan has a green ball (`dogs.ts`: sit, lie, tilt, wait, carry, give). `app/scripts/dogs.mjs` measures Stuart on his finished skin: square, within three in a hundred, with the shape of his head, the lean of his ears and the colours of his coat.

## The two dogs, each true to himself
`app/src/creatures/dogways.ts` says why a dog does what he does; `dogs.ts` how it looks; `barks.ts` how it sounds.

**Declan** is always on business of his own, noisy, and never far. A child holds out a hand: he stops, looks as if he might, lets it come within a hand’s breadth, and hops away sideways, front end down, rear up, and barks. When they give up and turn away he is right behind them. He finds a ball, puts it down before them, and hops off with it when somebody reaches; then he puts it where nobody will ever find it. Once in a long while, when nobody looks, he lies down a metre off with his back to them. He is aloof, not unkind and not afraid: he never growls. **He is just tired**: up and down he goes, a bark at each turn, a little faster each time, and the line under the picture says quite calmly that he is tired; the longer the reader stays, the more tired it says he is. He never lies down because of it, and the words never wink. The only time he is still and silent is when he points, one front foot up, at what is about to happen: so that it means something.

**Stuart** is a very small dog who is sure that he is a very big one. He wears a plain blue collar, so that nobody takes him for a fawn. First in line beside his children; leans on a leg, lies down against the little one, lets himself be petted for ever with his eyes shut. A sigh, a leaf, a shadow, a drop (where the words name a leaf, one really falls before him: `falls`): all four feet leave the ground, he is behind a leg, looks out once, remembers who he is, comes out in front of them, shakes, and tells the giant off with one paw lifted and trembling a little. At anything small that rustles he is another dog: he freezes, stalks, pounces, shakes his head over nothing, digs, sneezes, and comes back proud. It has always got away. A small feathered or furry member of a family he only stares at, shaking, with a child’s hand on his chest.

The middle one tries again and again to pet Declan, slyly, from behind; the big one knows better and lets her hand hang; the little one holds out a whole arm to him.

No animal is hurt, caught or harried by a dog. Their barks are made in code, two voices, off until the reader asks for sound; two are heard in a scene, and six each time the reader asks for sound (what nobody listens to is not counted: `EARS` in `barks.ts`), each is seen as well, and they are half as loud as an animal’s call. `app/scripts/party.mjs` holds them to it: no hand rests on Declan, and where one is held out he has come to it; he is within 4 m of a child for nine tenths of the time; Stuart is within 1 m for seven tenths, and in front of them after every fright; what he hunts gets away; no paw slides.

## Walking together
They are not a row. The big one walks with the little one by the hand (a real joined hand: both arms meet), at the little one’s pace; the middle one is ahead, or behind, or on the other side, and out of step; now and then the little one lets go and trots after the middle one; the dog goes round the outside. Someone looks at someone at least every four seconds. When the animal stops, they stop one after another: the big one first, the little one last, with a wobble. When it goes, somebody is late.

## At a stop
Notice, consider, decide, do, afterthought (`docs/BRAND-BOOK.md`), about eight seconds, one little scene each time, chosen from those that suit the animal, never the same twice running. A line under the picture says what it is, short and plain (“The little one sits down in the footprint.”; with names, if the reader gave some). Every scene uses everybody who came. If the little one or a dog is not there, their part is simply not played.

| scene | for | what happens |
|---|---|---|
| Hello | anyone who can lower a head | the middle one holds out a hand to its nose (as before), arm quite straight; the big one has a hand on the little one’s shoulder; the little one hides behind a leg, looks round it, and holds out a hand too |
| How big? | taller than a child | the middle one stands against its leg, on tiptoe, a hand flat on his own head to mark the place; the big one steps back to look, head tipping further and further; the little one looks straight up and sits down with a bump |
| Up you go | nose or side higher than the little one can reach | arms up; the big one is not much bigger, so it is a real heave: both arms round the middle, leaning well back, small feet hanging; the little hand goes flat on the skin; then down again, and a breath. The middle one has a hand under a foot, helping |
| Copycat | playful ones | it tips its head; the middle one tips his; the big one laughs, then does it too; the little one tips so far that they have to take a step; it does it again |
| Footprint | heavy ones | the little one squats, then stands in the print with both feet; the others look from the print to the foot that made it |
| Get down small | lower than a child’s waist | everybody crouches, one flat hand on the ground; it comes and smells it; the little one holds their breath, and looks at the others |
| A word with it (`nose`) | with Stuart | he plants himself, looks up and tells it who is in charge; the great head comes down to see who that is; he has something to see to behind the big one’s legs; and he comes out again |
| Something small (`hunt`) | with Stuart | a leaf stirs, or whatever it was; stalk, pounce, dig, sneeze |
| Held (`held`) | with Stuart, and an animal as small as he is | he stares and shakes; the middle one kneels with a hand on his chest |
| Not to be petted (`aloof`) | with Declan | a hand, a hop; a sly hand from behind, a hop; they give up, and there he is |
| Just tired (`tired`) | with Declan | they sit and watch him go up and down; it is the little one who falls asleep |
| The ball (`ball`) | with Declan | he brings it; it is not for them |
| The shadow (`copy`) | the middle and the little one | the middle one does something; the little one does it after him, two thirds of a second late and not quite right, and looks: did you see? He is asked to do it again |
| The chase (`chase`) | the same two, with open ground beside them | the middle one runs, looks back, and slows down so as to be caught; then the other way round, or the big one is in it too |
| Teasing (`tease`) | the big and the middle one | one tease, his or hers in turn: her walk with his nose in the air; held off at arm’s length; a tug at her sleeve; a tap on his far shoulder |
| Just looking | the easy ones, and the giants | they sit down in a row, the little one in between, and watch it eat. One points. Nobody touches anything |

In the sea the big one and the middle one swim with masks. The little one and the dog stay up in a small boat: its hull and two dangling feet, or a dog’s nose, at the surface.

## How they are with each other
A layer over every other scene and three scenes of their own, all in `shadow.ts`. Which it is comes from the number of the stop and from the clock, never from chance; where one of the two is not there it is not played.

- **The little one is the middle one’s shadow.** He looks at him first, and at the animal after; near him his head goes right back. On the walk he does what the middle one does, 0.4 to 1.2 seconds later: both knees bent hard and the feet hardly off the ground, where the middle one hops.
- **The middle one plays along, after a little roll of the eyes** (`body`, and `gaze` in `pose.ts`): he is still, his eyes go up and round and his head hardly moves, one small breath in the shoulders, and one corner of the mouth has given him away already. Then he does it again, bigger and sillier. Two times in three; the little one never notices; it is never left without the playing along.
- **The big one minds them first, and then the fun takes over** (`FUN`: when each thing happens). A glance for each and a hand behind the little one’s back; her hands on her hips; a foot taps, the shoulders bounce, a look round to see who is watching; and she is in it, sillier than either, till the two of them catch her, hang on, and all three sit down in a heap. Then she remembers: up, a brush at her knees, a look for each of them and one for the animal, and a hand held out. Three times in five.
- **She and the middle one tease each other**, he as often as she. It is always answered, and ends with the two looking at each other and laughing. Nobody is hit, shoved, left out or made to cry. The little one tries it too, and is laughing before he gets there.
- **All of it happens on open ground**, a metre and more from the animal’s feet, while it stands still (`yard`). The place is found by stepping back from the animal until there is room for the game.
- **A dog has no part in a game of theirs**, and is himself beside it: Stuart sits at the edge and sees to it that they play properly, Declan goes up and down outside it, just tired.
- **For people who ask for less motion** none of it is played. There is one picture, and no other comes after it, so it is always a scene with the animal, seen from the children on to its nose and up to the top of its head (`faced` in `outing.ts`): how big it is, a hand on its side. (With the games in it, some animals were not in their own picture.)

- **In the copying, too, she is in it at the end**, on the visits where the fun gets to her and he has rolled his eyes: she watches with her hands on her hips, and then does it as well (`joins`), so that for a moment all three are at it at once. They do it a little ahead of the animal’s nose, so that nobody stands before its face: it lifts its head from the leaves to look, and tips it.

## Where we see them from
`outing.ts`. The camera goes with them as one more friend would. On the first way, and on every other one, we see all of the animal and its country. On the ways between it walks along with them (`beside`): just ahead, at their own height, looking back, so near that they fill half the picture and we see who is who. At a stop it comes close to those who meet; and nearer still for the few seconds that tell it (`lean`): the roll of the eyes, and the hand held out to Declan. It steps back just as far as it must for every shoe and paw to stand in the picture, and tilts so that the tallest head has air above it (`whole`). `party.mjs` holds it to that: their heads and their feet in the picture, their faces towards us, no jerk. For less motion it stands where the animal’s head and the children are both in the one picture.
A film of it: `node app/scripts/party.mjs --clip` (party-film.mjs says how).

## Who owns what
`walkers.ts` who comes, kept on the device · `look.ts` how a child can look · `body/child.ts` their measures, `body/clothes.ts` their bodies and clothes, `body/hair.ts` their hair, lock by lock, and their hats, `body/prints.ts` the dinosaurs on a jacket, `body/paint.ts` (`face1`, `child`) their faces and clothes, `body/soft.ts` their hair as it swings · `kin/dogs.ts` the dogs, `body/dogcoat.ts` their heads, ears and long hair, `dogs.ts` what they do, `dogways.ts` why, `barks.ts` how it sounds, `HearThem.tsx` the button for it · `party.ts` who stands where and does what · `habits.ts` the one habit of each animal · `outing.ts` where we see them from · `shadow.ts` how the three are with each other · `friend.ts` where a hand goes on an animal · `Walkers.tsx` the chooser, `heads.ts` the heads in it.
