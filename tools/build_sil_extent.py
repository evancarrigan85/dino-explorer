#!/usr/bin/env python3
"""How long is each card outline, in its own pixels?  →  content/sil_extent.json

    python3 tools/build_sil_extent.py            (numpy and Pillow; not -I where they are installed for the user)

The living globe's animal card draws an animal to scale beside the reader ("You beside them", app/src/GlobeLife.tsx). A card gives a
length in metres; an outline (tiles/sil/p/<key>.png, PhyloPic, from tools/build_silhouettes.py) is a picture some pixels wide. To lay
one on the other we need the outline's own length in pixels, and the picture's width is not it:

  * many pictures have an empty margin (168 of 427), so the ink is narrower than the picture;
  * some animals are drawn on a slant, or from above with the head up (trilobites, sea scorpions), or standing (birds, apes): laid
    out by the picture's width, a 2 m sea scorpion drawn head-up came out 2 m wide and over 3 m long.

So for each outline this measures the ink along **the line of its own body**: the principal axis of its filled pixels (the direction
in which the shape is longest, by its second moments) and the extent of the ink along that axis. A long thin shape (its spread along
the axis at least LONG times its spread across) is measured that way, and never as less than the side of its box it lies nearer; a
stocky one (a bear, a horse, a spider seen from above) has no line to speak of, so it is measured by the longer side of its box. A
card that gives a height at the shoulder needs the height of the outline's back, not of its head or antlers: the middle of the
heights of the ink's columns, counting only columns over half the outline's height (so a tail or a trunk does not pull it down),
averaged with their 70th percentile (a bison's hump is its shoulder). For each key the file holds

    [m, upright, x0, y0, w, h, back]   m        the outline's length in its own pixels (0: cannot be laid to a length, see PIN)
                                       upright  1 when the body's line is nearer upright than level (the measured line is drawn upright)
                                       x0…h     the ink's box inside the picture (the outline stands on y0 + h, not on the picture's edge)
                                       back     the height of its back above its feet, in pixels (for "at the shoulder")

What it cannot know, and the card says so in its "?": a curled animal, or one bent in an S, is longer along its body than along any
straight line, so it is drawn a little big; an outline of a relative has the relative's proportions.

PIN holds the outlines checked by eye that cannot be laid to a length at all: a coiled snake, an animal seen from the front at an
angle. Those cards show the outline as a picture, not to scale, and a measured line for the length.
"""
import json, math, os, sys
import numpy as np
from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC = os.path.join(ROOT, 'tiles', 'sil', 'p')
OUT = os.path.join(ROOT, 'content', 'sil_extent.json')

# outlines that cannot be laid to a length, each with why (checked by eye, 17 Dec 2026, on contact sheets of all 427)
PIN = {
    'e4727152': 'the narwhal: the tusk is part of the outline and not of the length',
    '9d68bece': 'Ottoia: curled in a U',
    'beca4a24': 'Titanoboa: coiled',
    'f21cdb39': 'a coiled snake (Sanajeh, Vasuki)',
    '5ebc3cb4': 'a conodont animal bent in an S',
    '5bdc480d': 'Torosaurus: seen at an angle from the front',
    '4b1f7a58': 'the pygmy giant panda: sitting up',
    '33165df7': 'Prototaxites: pieces of the fossil as they were found, lying down, not a standing trunk',
}
LONG = 5.0   # a shape this many times more spread along its axis than across it has a line of its own


def measure(path):
    a = np.asarray(Image.open(path).convert('LA'))[:, :, 1] > 127
    ys, xs = np.nonzero(a)
    x0, x1, y0, y1 = int(xs.min()), int(xs.max()), int(ys.min()), int(ys.max())
    w, h = x1 - x0 + 1, y1 - y0 + 1
    x = xs - xs.mean(); y = ys - ys.mean()
    ev, evec = np.linalg.eigh(np.cov(np.vstack([x, y])))
    v = evec[:, 1]                                              # the direction the ink is longest in
    tilt = abs((math.degrees(math.atan2(v[1], v[0])) + 90) % 180 - 90)
    if ev[1] >= LONG * max(ev[0], 1e-9):
        p = x * v[0] + y * v[1]
        up = 1 if tilt > 45 else 0
        m = max(float(p.max() - p.min()) + 1.0, float(h if up else w))
    else:
        up = 1 if h > w else 0
        m = float(max(w, h)); tilt = 90.0 if up else 0.0
    box = a[:, x0:x1 + 1]; inked = box.any(axis=0)
    cols = (y1 - np.argmax(box, axis=0) + 1).astype(float)[inked]   # each inked column's height, from the outline's feet to its first ink
    body = cols[cols > 0.5 * h]
    back = 0.5 * (float(np.median(body)) + float(np.percentile(body, 70)))
    return [round(m, 1), up, x0, y0, w, h, round(back, 1)], round(tilt, 1)


def main():
    out, tilts = {}, {}
    for f in sorted(os.listdir(SRC)):
        if not f.endswith('.png'): continue
        k = f[:-4]; r, tilt = measure(os.path.join(SRC, f)); tilts[k] = tilt
        if k in PIN: r[0] = 0
        out[k] = r
    missing = [k for k in PIN if k not in out]
    if missing: sys.exit('PROBLEMS: pinned outlines that are not in tiles/sil/p: ' + ', '.join(missing))
    with open(OUT, 'w') as fh:
        fh.write('{\n' + ',\n'.join(' "%s": %s' % (k, json.dumps(v, separators=(',', ':'))) for k, v in out.items()) + '\n}\n')
    n = len(out); up = sum(v[1] for v in out.values()); slant = sum(1 for k in out if 12 <= tilts[k] <= 45)
    print('%d outlines: %d with the body level, %d on a slant, %d upright, %d pinned as not to scale → %s'
          % (n, n - up - slant, slant, up, len(PIN), os.path.relpath(OUT, ROOT)))
    if '--tilts' in sys.argv: json.dump(tilts, sys.stdout)


if __name__ == '__main__':
    main()
