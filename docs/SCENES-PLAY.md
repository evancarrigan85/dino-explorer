# Which scenes one can walk about in, and in what order

Evan, 27 Dec 2026: “make it the same for all scenes”. Counted on 1 Jan 2027. How walking about works is in `docs/VISIT.md` (“A whole place”); the games are in `docs/GAMES.md`.

**Three of 27 can be walked about in: Hell Creek, Laetoli, White Sands.** The controls are one and the same kit (`app/src/play/roam.ts`). A scene joins by data alone:
1. a land, `app/src/places/<id>/land.ts` (named in `places/lands.ts`);
2. who lives there and their rounds, `app/src/places/<id>/index.ts` (named in `places/index.ts`). `node app/scripts/place.mjs <id>` must say “nothing wrong”;
3. `content/play/<id>.json`: how far one walks, who is met and what each tells, what lies about, what can be drawn, and footprint trails (`tracks`);
4. a shape in `app/src/land/things.ts` for each new thing, and the first picture: `node app/scripts/meet.cjs <id>` (add the id to its list).

The Play button, notebook, cards, voice and games then come by themselves, and `--only roam`, `creeps` and `draws` check the scene without being told.

**Bodies** is how many of the scene’s cast have a solid body that stands or walks on land. **Needs** is what is missing for walking about. A game stands in the table only where a line of the scene’s brief holds it up (named in brackets); nothing here is built unless it says so.

## Land, in the order to do them
| | Scene | View now | Walk? | Bodies | Needs | Games that suit it |
|---|---|---|---|---|---|---|
| ✓ | Hell Creek | ground, above | **yes** | 11 of 15 | nothing | Draw, Creep up (built). Then Whose teeth? (`tooth-2026`), High ground (`floods`) |
| ✓ | Laetoli | ground | **yes** | 9 of 9 | nothing | Draw, Creep up, **Step in its tracks** (built). Then Brush it clear |
| ✓ | White Sands | above, ground | **yes** | 8 of 8 | the drag marks as a trail (`drag-marks`) | Draw, **Step in its tracks** (built). Then Brush it clear |
| 1 | Karoo | above | no | 11 of 11 | a land | Who is at home? (`burrows`: spiral burrows, skeletons still inside), High ground (`event-flood`), Creep up |
| 2 | Agate | above | no | 13 of 13 | a land | Who is at home? (`dens`, `den-food`), Creep up, High ground (`flood`) |
| 3 | Dinosaur Park | above | no | 8 of 11 | a land with a river | Step in its tracks (`tracks-2024`), Out of sight, Whose teeth? (`meal-2023`) |
| 4 | Ischigualasto | above | no | 13 of 13 | a land | High ground (`event-flood`), Who is at home? (`burrows`: nobody knows whose) |
| 5 | Pampas | above | no | 11 of 11 | a land | Who is at home? (`burrows`, inferred), Draw |
| 6 | Djadokhta | above | no | 12 of 13 | a land of dunes that one can climb | Creep up, Draw; brushing sand away |
| 7 | La Brea | above | no | 11 of 13 | a land; two big birds | Brush it clear. Nobody is stuck in this scene, in a game either |
| 8 | Morrison | above | no | 8 of 11 | a land; room for the longest necks | Step in its tracks (`side-by-side`: that was at another site, and the card must say so), High ground |
| 9 | Solnhofen | above | no | 2 of 10 | a lagoon’s edge; flying and mud animals | Step in its tracks (`long-walk`: a horseshoe crab’s 9.7 m), its end told gently |
| 10 | Joggins | above | no | 6 of 13 | a swamp wood; the many-legged ones | Step in its tracks (`arthropleura`), High ground |
| 11 | Jehol | side | no | 7 of 11 | a lake shore, seen from the ground | Draw (`fan-tail`), Creep up |
| 12 | Kem Kem | above | no | 5 of 13 | a river land; fish, flyers, crocodiles | Out of sight, Draw |
| 13 | Gadoufaoua | side | no | 5 of 11 | a river bank; its great crocodile on land | Out of sight, Draw |
| 14 | Denisova | side | no | 11 of 11 | the slope before the cave. People live here: met with care, or not at all | Who is at home?, Brush it clear |
| 15 | Messel | above | no | 3 of 9 | a lake wood; most of its animals swim or fly | Draw |
| 16 | Cerrejón | above | no | 1 of 8 | a flooded wood; its great snake is not one to walk up to | Out of sight, Draw |

## Sea and sea floor: not walking but swimming
None of these can be joined by data yet. They need a new way to move (up and down as well as along), water to do it in, and a rule about the big hunters. That is one piece of work for all of them. Their animals swim in the scenes already, in bodies of their own.

| | Scene | View now | Needs besides swimming | Games that suit it |
|---|---|---|---|---|
| 17 | Wadi Al-Hitan | above | nothing; the best one to begin with: warm shallows, whales that must breathe | Up for air, Whose teeth? (`bites-2012`) |
| 18 | Pisco | side | nothing | Up for air, Draw |
| 19 | Smoky Hill | above | nothing | Up for air, Draw |
| 20 | Khouribga | side | nothing | Up for air, Draw |
| 21 | Gogo | above | a reef to swim round | Creep up, Draw |
| 22 | Burgess | above | you would have to be very small: a child of 1 m does not fit beside animals as long as a finger | Draw |
| 23 | Mistaken Point | above | as Burgess, and dark: too deep for light | Draw, Brush it clear |
| 24 | Strelley Pool | above | no animals to meet: only mounds built by microbes | Brush it clear: layer under layer |

## Why this order
Land before sea, because the kit walks and does not swim. Among the land scenes, first those whose animals all have bodies and whose brief holds a game that none of the three has yet. Karoo is next: everybody is ready, and its spiral burrows are documented. A land and its rounds are most of the work; the finds and the games are the smaller part.

## What the three still lack
- Laetoli’s three walkers and White Sands’ people are not met in the play, only their footprints. That is on purpose: nobody knows how they looked or what they said.
- White Sands’ first page is still the view from above, where the people are; the ground is behind “Stand among them”. The dire wolves are looked at and drawn, never walked up to.
- Where the mammoth’s trail crosses people’s footprints, somebody who follows the mammoth steps over them.
