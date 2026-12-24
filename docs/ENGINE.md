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
| Voice | `engine/voice.ts` | Wind, water, footfalls and calls, made in code; off until asked for. |

## Laws

1. **A moment is worked out, not remembered.** `mind.at(t, events)` gives the same answer every time. What truly needs a history (a spring, a planted foot) lives its last few seconds again from a known start when the clock jumps. That is what lets us film it, test it and hold it still.
2. **No chance.** Variety comes from `hash(seed, n)` and from loops whose lengths do not divide each other, so the whole rarely repeats.
3. **Events are a list.** A touch is written down with its second; it is never a flag that someone must clear.
4. **Each part is small, and works alone.** None knows how another is made; a check can run mind, mover, pose and director without a browser.
5. **Slow phones get fewer strokes, never fewer frames.** Thirty a second on a phone. The stage drops plants, then fur, then its picture’s size; never the animal.
6. **Less motion** asked for: one still, well-chosen moment.

## An animal’s day in small

A `loop` is four to eight beats, 60 to 150 seconds at child size, stretched by *k* for the big ones. A herd’s animals share a loop, each shifted, so that they drift in and out of step. Between beats comes a transition: it looks where it is going first. Over the loop runs the idle ladder (brand book, 5) and, every 25 to 40 seconds × *k*, its tell.

An event cuts in by a ladder and hands back: **notice** (eyes, then ears) → **consider** (stops, half a beat) → **decide** by temper → **do** → **afterthought** → back to the loop where it would have been by now.

## Purpose

`job` is what the animal did for the place it lived in: kept the forest open, spread seeds in its dung, turned the mud, cleared the dead, fed half the coast. It is a fact with a paper, marked documented or inferred, and the page can say it. If no paper can be matched, leave it out. `wants` and the rest are imagined, and the page says so.
