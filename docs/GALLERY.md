# The pocket gallery

Wrong on the left, right on the right, one sentence saying why. Each wrong one is a right one broken on purpose, in one way only.

Hold your own work beside the right-hand picture, at the same size. If yours looks more like the left, stop and fix that before anything below it: the pairs run in the order of section 3 of the brand book. `node tools/taste.mjs <id>` will tell you which one it is.

This page and its pictures are drawn by `node tools/taste.mjs --gallery`; change the pairs there (`PLATES`, `LINES`), never here.

## Silhouette

![Left: one dog, twice. Right: a coyote, and another dog.](gallery/cousins.webp)

Filled in black beside its nearest cousin, a coyote has to be a coyote: a light body, long legs and big ears, each pushed about a tenth.

*The gauge says: left, NO, at 70 pixels 0% of its outline is its own beside c-delotrochanter; right, ok, at 70 pixels 11% of its outline is its own beside c-steppe-wolf.*

![Left: legs stacked: a table. Right: daylight between the legs.](gallery/daylight.webp)

Same horse, same black: when sky shows between the legs you can read which way it is going.

## Line of action

![Left: a ruler. Right: one long curve.](gallery/ruler.webp)

One line runs from nose to tail tip, and it should bend like a drawn bow: the tail’s tip lifts, the neck stands up, and no part of it is straight.

*The gauge says: left, near, nose to tail tip bends 11% of its length off straight; right, ok, nose to tail tip bends 19% of its length off straight.*

![Left: a bridge. Right: high over the shoulder, low at the hips.](gallery/bridge.webp)

A back that is highest in the very middle is a bridge; put the high point over the shoulder or the hips and the animal has a front and a back.

*The gauge says: left, ok, the back bends 33% between hip and neck, highest over the shoulder; right, near, the back bends 7% between hip and neck, highest over the shoulder.*

## Weight

![Left: a pipe with legs. Right: chest, waist, hips.](gallery/tube.webp)

Back and belly must not run side by side: a deep chest, a waist, then the hips.

*The gauge says: left, NO, back and belly run side by side for 0.5 body depths, and for 26% of the trunk its depth does not change at all; right, ok, back and belly run side by side for 0.6 body depths, and for 8% of the trunk its depth does not change at all.*

## Limbs

![Left: a balloon on a balloon. Right: wide, narrow, wide.](gallery/balloon.webp)

A leg is thick where the muscle is, thin where it is bone, and wide again at the foot.

*The gauge says: left, NO, a balloon: the calf is 125% as wide as the thigh; right, ok, thigh 53% of the body’s depth, calf 53% and shin 27% of the thigh: wide, narrow, foot.*

![Left: two pegs. Right: a thigh that carries it.](gallery/stick.webp)

A heavy animal needs a thigh about half as wide as its body is deep, melting into the hip; pegs hold up a toy.

*The gauge says: left, NO, a stick: below the knee it is only 10% as wide as it is long; right, ok, thigh 52% of the body’s depth, calf 64% and shin 43% of the thigh: wide, narrow, foot.*

## Face

![Left: a sock with teeth. Right: brow, eye, cheek, corner, nostril.](gallery/face.webp)

Five things make a face: brow, eye, cheek, the corner of the mouth and the nostril, all to be seen when the head is as wide as your thumb.

*The gauge says: left, NO, 2 of 5 read at 400 pixels; missing: cheek, nostril; faint: brow; right, near, 3 of 5 read at 400 pixels; missing: nostril; faint: corner of the mouth.*

![Left: a pin. Right: an eye that looks back.](gallery/eye.webp)

The eye is a little larger than life, sits in a dark socket and holds one bright point: that point is what makes it alive.

*The gauge says: left, NO, 1 of 5 read at 400 pixels; missing: eye, cheek, nostril; faint: brow; right, near, 3 of 5 read at 400 pixels; missing: cheek, nostril.*

## Value

![Left: the same grey as the earth. Right: one clear step off it.](gallery/ground.webp)

Drain the colour out (the small picture) and the animal must still be there: one clear step darker or lighter than the ground behind it.

*The gauge says: left, NO, 61% of its edge stands clear of a mid ground; right, ok, 83% of its edge stands clear of a mid ground.*

![Left: shaded with black. Right: shaded with the sky.](gallery/shade.webp)

Shade is the colour of the sky, only darker; black paint in the shadows makes an animal look burnt.

![Left: all on one shelf. Right: five steps back.](gallery/ladder.webp)

Each step away is paler, bluer and softer, so the eye walks into the picture instead of stopping at the glass.

## Colour

![Left: two voices shouting. Right: earth, and one bright thing.](gallery/brights.webp)

Two earth colours and a pale belly, then one bright patch near the head, smaller than a twentieth of the animal.

*The gauge says: left, NO, two strong colours, green on 16% and orange on 15% of the skin, the second about the middle; right, ok, one voice: orange.*

![Left: loud all over. Right: quiet, with detail where you look.](gallery/rest.webp)

Seven tenths of the skin is quiet, so that the face, the hands and the back can speak.

*The gauge says: left, near, 44% of the skin is quiet; right, ok, 70% of the skin is quiet.*

## Pose

![Left: hung on the page. Right: standing on the ground.](gallery/contact.webp)

A soft dark patch under each foot that is down, and one long shadow away from the sun, or it floats.

![Left: a museum model. Right: it has smelt something.](gallery/alive.webp)

Give it one thought and let the whole body think it: nose down, shoulders after it, weight on one leg, tail answering.

## Walk

![Left: the foot skates. Right: the foot stays where it was put.](gallery/slide.webp)

While a foot is down it does not move over the ground: the body travels past it.

## Wording

| Wrong | Right | Why |
|---|---|---|
| Tyrannosaurus rex was a very large carnivorous dinosaur that possessed an extremely powerful bite. | It bit hard enough to break and swallow bone. (`gignac2017`) | The bone lets you feel the bite; “extremely powerful” does not. |
| Microraptor was a beautiful glossy black. | Tiny colour grains in the feathers show glossy black, like a crow. (`li2012`) | A colour needs its evidence in the same breath, and something the reader has seen. |
| Citipati was a caring parent that loved its babies. | Several adults were fossilised sitting on ring-shaped nests of eggs. (`norell2018b`) | Say what was found and let the reader do the loving. |
| There is ongoing debate regarding the identity of the hominins responsible for tool manufacture in the vicinity. | Stone tools of about the same age lie nearby. Nobody knows who made them. (`harmand2015`) | Not knowing is worth saying, and it takes four words. |

The word in brackets is the paper the right-hand line stands on, in `tools/source/refs.json`. A line without one does not go on a page.
