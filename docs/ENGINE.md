# The light engine

“A light game engine over top.” “It’s a comfy game.” “Every animal has a personality, behaviors, loops, and a purpose.” (Evan, 24 Dec 2026.) One small engine under every living picture: the family pages first, then the scenes, then play. Code: `app/src/engine/`. The agreement between its parts: `engine/types.ts`.

```
 characters.json ─► mind ─► mover ─► pose ─► stage ─► the page
 touch, visits  ─►   │                          ▲
                     └──► director (camera) ────┤
 world.ts (a land and its air) ─────────────────┘        clock: under all of it
```

| Part | File | Does one thing |
|---|---|---|
| Clock | the page’s own | Seconds. Paused, still or sped up, everything follows it. |
| Character | `content/characters/*.json` | Who each animal is: pair, wants, tell, loop, temper, job. |
| Mind | `engine/mind.ts` | Character + clock + what has happened → what it is doing and thinking. |
| Mover | `creatures/body/mover.ts` | A path → a walk with weight: lean, sink, sway, planted feet. |
| Pose | `creatures/body/pose.ts` | What it does → every bone. |
| Springs | `engine/spring.ts` | The one feel everything shares. |
| Elements | `engine/elements.ts` | Earth, wind, water, fire: one of each to a land, asked by everything (`Elements` in `types.ts`). |
| Stage | `engine/stage.ts` | Draws the land, its air and the bodies through one camera and one sun. |
| Director | `engine/director.ts` | Where the camera is, always gently. |
| Touch | `engine/touch.ts` | What lies under a finger, and its small reply. |
| Troupe | `engine/troupe.ts` | Everybody in a place: bands, their rounds, who notices whom. |
| Show | `engine/show.ts` | A place put on: all of the above for one moment, handed to the stage. |
| Voice | `engine/voice.ts` | Wind, water, footfalls and calls, made in code; off until asked for. The visit builds its own on it (`play/sounds.ts`, docs/VISIT.md). |

## Laws

1. **A moment is worked out, not remembered.** `mind.at(t, events)` gives the same answer every time. What truly needs a history (a spring, a planted foot) lives its last few seconds again from a known start when the clock jumps. That is what lets us film it, test it and hold it still.
2. **No chance.** Variety comes from `hash(seed, n)` and from loops whose lengths do not divide each other, so the whole rarely repeats.
3. **Events are a list.** A touch is written down with its second; it is never a flag that someone must clear.
4. **Each part is small, and works alone.** None knows how another is made; a check can run mind, mover, pose and director without a browser.
5. **Slow phones get fewer strokes, never fewer frames.** Thirty a second on a phone. The stage drops plants, then fur, then its picture’s size; never the animal.
6. **Less motion** asked for: one still, well-chosen moment.

## An animal’s day in small

A `loop` is four to eight beats, 60 to 150 seconds at child size, stretched by *k* for the big ones. A herd’s animals share a loop, each shifted, so that they drift in and out of step. Between beats comes a transition: it looks where it is going first. Over the loop runs the idle ladder (brand book, 5) and, every 25 to 40 seconds × *k*, its tell. A tell never hides the whole of a short beat (a look, a shake): it waits until that beat is over. With somebody beside it, no mouth opens wide: a yawn is a small one until they have gone.

An event cuts in by a ladder and hands back: **notice** (eyes, then ears) → **consider** (stops, half a beat) → **decide** by temper → **do** → **afterthought** → back to the loop where it would have been by now.

## Purpose

`job` is what the animal did for the place it lived in: kept the forest open, spread seeds in its dung, turned the mud, cleared the dead, fed half the coast. It is a fact with a paper, marked documented or inferred, and the page can say it. If no paper can be matched, leave it out. `wants` and the rest are imagined, and the page says so.

## Meetings

“Every animal needs an interaction - friendly, interest, caution, aggression etc. And action moves context aware.” (Evan, 24 Dec) `engine/regard.ts` holds it, and every place gets it for nothing:

- **How it feels** (`regard`): friendly, curious, not bothered, careful, cross, frightened, hunting. It is worked out, never set by hand: who eats whom, how big each is, whose young are near, whose food this is, how many friends stand behind it, how near the other one is. It always comes with its reason, in words.
- **What it does about it** (`ACTS`): moves that this body can make, here. Only one with a club swings it; nobody stamps in deep water; a small one tags along behind a big one; a mother steps in between.
- **It is a talk.** Both look, one acts, the other answers, and if the answer was no, the first gives way. Nobody is hurt in a meeting. A hunt or a kill belongs to a scene’s own story, with its evidence.
- **A reader joins in.** Whoever is touched has a voice, and one or two moves that fit the moment. Everybody in earshot takes a call in their own way: its own kind answer, those it hunts close up, the smallest lie flat.
- **The notebook** (`notes.ts`) keeps what the reader has seen, mood by mood. It has no score, clock or prize.

What you write for a place is `eats: [[hunter, eaten]]`, and only pairs that `content/behaviours.json` or a food web holds with evidence. `ways` on a band says what it fended with, if its body does not show it. Bring two rounds near each other at an hour when both have time, and look: `TALKS=1 node app/scripts/place.mjs <id>` writes out every meeting.

A new move is one entry in `ACTS`: the poses, how far it steps, which way it faces, whose bodies can do it, and one sentence. Give it an odd beat: a pause, a second look. A move that could belong to anybody belongs to nobody.

## A place

A scene you stand in: `app/src/places/<id>/`, shown by `Living.tsx`. Hell Creek is the model; read it first. One folder to a place, so that builders never meet:

- `land.ts`: a `Country` (`land/world.ts`), pure, because the worker that lays the ground reads it. Begin from the family land that is nearest and change it by hand: `shape` (hills, a terrace, a hollow), `bed` and `wide` (where its water goes; `lake` for water that has cut no bed), `plants` (`spots` for the few you place yourself), `open` (where nothing tall grows).
- `index.ts`: a `Place`: `bands`, `cues`, `sky`, `elements`, `notice`, `layers`. A cue may look at the land itself: `{ at, kind: 'wide', who: [], look: [x, z, metres across, metres high] }`. So build and pass the land with `bands: []`, then let the animals in; and keep a cue or two for the land when they are there.
- `flora.ts`, `layers.ts`, if it needs them: plants of its own (`grow(kind, make)`, `land/shapes.ts`; import the file from `land.ts` only if it is pure, else from `index.ts`), and things painted by programs of its own (`Layer`, `engine/stage.ts`): steam, a far fire, breakers, prints in the mud.
- One line each in `places/lands.ts` and `places/index.ts`. The scene file, `content/dioramas/<id>.json`, says `"land": "country"`; its `acts` (the words) run once while the round goes round once, whatever `acts_s` says.

```
node app/scripts/place.mjs <id>                       who does what when, and everything that is wrong
node app/scripts/place.mjs <id> out.png 8,42,150      those seconds, phone shaped (add `wide`, or a camera: x,y,z,tx,ty,tz)
```

**x** runs along, **−z** away from us, metres. Keep the life between z 25 and −60, and x ±60. The camera stands on the near side.

What we learned making the first:

1. **The land first, with nobody in it.** If the empty place would not hold you for ten seconds, animals will not save it. Three depths, always: something by the lens, the stage in the middle, a far line that the haze has half taken.
2. **Begin from a rise** (`arrive`, `up: 9`): the whole land once, its water and its edge, and then down to a child’s eye. After that stay low. One more look from above in a round is enough.
3. **A round is places, not a path.** Each stop has a reason: food, water, shade, company. Give the walk between two stops time to be a walk. The tool says when it is too far.
4. **Different hours for different bands.** When one lies down another gets up. In any five seconds somebody in the picture is doing something, and somebody is doing nothing.
5. **Small in front, large behind.** The quick little ones by the lens and the giants in the mist make each other. On a phone one or two large bodies fill the width: a herd walks through the picture, it does not fit into it.
6. **The land has the best lines.** The words under the picture say what the land does, so the `sky` must do it at that second. Rain is dark, wet and close; what follows is clear, with steam. Let the light change more than you dare.
7. **The big hunter is a visitor.** It comes once a round, late, half hidden, and everybody looks. Then it lies down for a sleep like anyone else.
8. **A place where the camera is stuck in a tree is a place with a tree too many.** Give `open` a circle.
9. Nothing is faster than it would be. If it looks slow, look at what is behind it.
10. **Look at the ground by your feet, from 2 m up, at every hour.** A line, a crease or a repeated blotch there is what people see first. `x,y,z,tx,ty,tz` puts the camera where you want it, and an animal’s id puts it beside that animal and whoever it is busy with.
