# The kids’ bodies, from the skeleton up

Three invented children, about 9, 6 and 3 years old, on an open skeleton with real joints, in clothes cut to fit them, moving. No real child is described or measured here by us, and no child is ever drawn or kept undressed: what is under the clothes is cut away before anything is written out.

Not in the app yet. Today’s children are untouched.

## Make it

```
python tools/kid_foundation.py <mpfb2 data> <faceunits01 targets> <out> rest A,big,middle,little     # bodies, clothes, hand-made poses (about 3 minutes)
python -I tools/kid_motion.py <UAL1_Standard.glb> <out>/restA.json <clips.json> app/src/creatures/body/kid-moves.ts
node app/scripts/kidmove.mjs                                                                         # every moment of every movement (a second; TELL=1 for the numbers)
node app/scripts/kid-film.mjs <out> <clips.json> <picture.png or film.mp4> <layout.json>
```

| File | What it holds |
| --- | --- |
| `tools/kid_foundation.py` | the body from the open model, its bones and weights, the hand-made poses, a stand-in head |
| `tools/kid_clothes.py` | T-shirt, shorts, socks, boots: our own cut, no make and no mark on them |
| `tools/kid_motion.py` | the open library’s movements, turned into ours |
| `app/src/creatures/body/kidmove.ts` | moves the skeleton: blends, feet that stay where they are put, hands that reach, fingers |
| `app/src/creatures/body/kidacts.ts` | what they do, and each child’s own way of doing it |
| `app/src/creatures/body/kid-moves.ts` | made by `kid_motion.py`; never edited by hand |

## Whose work it stands on

| What | From | Licence, read at the source |
| --- | --- | --- |
| Body, skeleton (`game_engine`, 53 bones), weights | MakeHuman / MPFB2 | CC0 1.0 |
| Face shapes | `faceunits01`, Mika Suominen | CC0 1.0 |
| Walk, sprint, idle, crouch, kneel, dance | Universal Animation Library, Quaternius (https://quaternius.com/packs/universalanimationlibrary.html) | CC0 1.0, on both its pages and in its `License.txt` |

## Measured against real children

AnthroKids (NIST, from Snyder and others 1977), the individual records: https://math.nist.gov/~SRessler/anthrokids/. 715 children: 220 aged 36 to 47 months, 219 aged 72 to 83, 276 aged 108 to 119. Every number is a share of the child’s height. The range is from the 5th to the 95th in a hundred.

| | about 3 | about 6 | about 9 |
| --- | --- | --- | --- |
| Head height | .163–.195, ours .189 | .145–.170, ours .164 | .132–.154, ours .145 |
| Head length | .169–.196, **ours .168** | .144–.171, ours .145 | .126–.147, ours .131 |
| Head breadth | .128–.149, ours .133 | .109–.129, ours .116 | .098–.114, ours .103 |
| Forearm | .129–.157, ours .149 | .129–.161, ours .146 | .134–.159, ours .141 |
| Hand | .105–.121, ours .116 | .103–.118, ours .111 | .102–.116, ours .109 |
| Top of the breastbone | .753–.784, ours .767 | .772–.807, ours .787 | .789–.820, ours .794 |
| Hip | .428–.486, ours .470 | .469–.517, ours .499 | .488–.541, ours .512 |
| Knee | .214–.256, ours .249 | .233–.270, **ours .276** | .247–.278, ours .273 |
| Foot | .149–.169, ours .150 | .148–.166, ours .153 | .148–.166, **ours .142** |

In bold, just outside: the little one’s head by less than 1%, the middle one’s knee by 2%, the big one’s foot by 4% (put right by the change below). The hip and knee are our joints against the nearest place a tape can reach, so they are close and not the same. The upper arm and the width of the shoulders are left out: theirs is measured from the point of the shoulder, ours from the joint inside it.

**Changed on purpose, after that check:** hands 10% larger and feet 6%, so that they read on a phone. The head is larger too (to .210, .188 and .166), and that now belongs to whoever makes the head.

## The seam for the head

The head is everything that hangs on `head`, and half of what hangs on `neck_01`. Same units (the child is 1 high, feet at 0, x forward, y up, z to its right), same resting place. `head()` makes one, `below()` makes the rest, and `figure(top=…)` puts any head on the body. The one in the pictures is a stand-in.

## What the light is given

- **A material for each part:** skin, shirt, shorts, sock, boot, sole, lace.
- **`mark`:** how far each point is from the nearest seam, up to .02 of the height. The surface is cut along every seam, so a line there is one clean stroke.
- **`edge`:** how far it is from the garment’s own edge. On skin: how far it has come out from under the cloth, for the shade a hem throws.
- **A fold at every hem**, with a thickness and points of its own, so the light turns there sharply.
- Folds at a bent knee or elbow are *not* in the shape. They are for the light to gather.

## How they move

A clip is a grown person, calm. Ours step quicker, bounce more, hold their backs straighter and point with the whole body; that is invented, not measured. A foot on the ground travels exactly with the ground. In the jump for joy the time in the air and the height agree, for gravity and a child that tall.

`kidmove.mjs` checks all three children through every moment of everything they do: nothing slides, sinks, floats, stretches or jumps, the same moment always gives the same pose, and there is no chance or clock in it. A new act fails until the check is told how long it is.

## To get it into the app

1. The bodies packed as `kid-big.ts` is now, for all three ages. They must be thinned first: each is 210,000 to 231,000 triangles and about 8 MB as made, stand-in head and hair included, which is studio weight and not phone weight.
2. `kidmove` behind the same door as `posePerson` in `stride.ts`. The shader holds 52 bones and this has 53: join the last two joints of each finger and leave out the root, and it is 42.
3. The chosen head, by the seam above.
4. The other clothes: winter, best clothes, knitwear, and a T-shirt, shorts and mask for the sea. And the satchel.
5. Today’s children kept behind a switch, to compare.
