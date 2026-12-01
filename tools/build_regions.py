#!/usr/bin/env python3
"""What each part of a site's painting is, and the painting drawn in pencil: for "How sure are we?" in the painting's
Evidence view (app/src/PaintingView.tsx). The reader slides from the whole painting to only what was found at the site, and
each part that rests on a guess goes back to pencil: first what the artist imagined, then what scientists reason from clues.

How sure each part is comes from the site's reconstruction brief (content/briefs/), through the spots and decisions each part
names in content/regions/<site>.json; this script only says *where* each part is:
- the river, the ground, the trees, the low plants, the drift logs and the sky: from the 3D scene the painting was made from
  (app/scripts/scene-regions.cjs takes the scene whole and with one kind hidden at a time; the pixels that change are that
  kind; a tree's shadow goes with its tree). It must be the scene *as it was* when the painting was made: the scene has been
  re-planted since. For the Kem Kem that is commit 77a9ce2: check it out in a scratch folder (git worktree add), give its
  meshes the names app/src/scene gives them today (terrain, water, trees, ferns, shrubs, logs, animal:<name>) and the
  window.__three hook in SiteView, build it and run the capture there, then copy the pictures here. The capture of the whole
  scene must match the painter's guide (tools/paint/guides/<site>-scene.png) pixel for pixel, or this script stops;
- the animals: their outlines traced on the painting (the painter moved and enlarged them), in content/regions/<site>.json.

Writes app/public/painted/<site>-regions.png (one byte per pixel: 0 = nothing, then each region in the order of the JSON),
<site>-regions.json (size, which painting it was made from) and <site>-pencil.jpg (the painting in pencil and paper, worked
out from the painting itself so every line is where the paint is).

    node app/scripts/scene-regions.cjs kemkem        (after npm run build in app/)
    ~/.venvs/dino/bin/python -I tools/build_regions.py kemkem
"""
import json, os, sys
import numpy as np
from PIL import Image, ImageDraw

HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.dirname(HERE)
PUB = os.path.join(ROOT, 'app', 'public', 'painted')
SCALE = 2                       # the region map is half the painting's size: enough for a tap and a soft edge
DIFF = 30                       # summed RGB change that counts as "this pixel changed"


def load(p): return np.asarray(Image.open(p).convert('RGB')).astype(np.int16)


def changed(a, b): return np.abs(a - b).sum(2) > DIFF


def grow(m, r):
    """every pixel within r (a square) of a set one"""
    out = m.copy()
    for dy in range(-r, r + 1):
        for dx in range(-r, r + 1):
            if dx or dy: out |= np.roll(np.roll(m, dy, 0), dx, 1)
    return out


def box(a, r):
    """mean over a (2r+1)-square, by summed areas"""
    n = 2 * r + 1; p = np.pad(a, r, mode='edge'); c = np.pad(p.cumsum(0).cumsum(1), ((1, 0), (1, 0)))
    return (c[n:, n:] - c[:-n, n:] - c[n:, :-n] + c[:-n, :-n]) / (n * n)


def blur(a, r, passes=3):
    for _ in range(passes): a = box(a, r)
    return a


def pencil(painting):
    """The painting as a pencil drawing on warm paper: its edges as graphite lines (a difference of two blurs, XDoG), over a
    light wash of its own shading, so a part in pencil keeps its shape and nothing else."""
    rgb = np.asarray(painting.convert('RGB')).astype(np.float32) / 255
    L = 0.299 * rgb[..., 0] + 0.587 * rgb[..., 1] + 0.114 * rgb[..., 2]
    L = blur(L, 1, 2)                                                            # paint texture is not a line
    g1, g2 = blur(L, 1), blur(L, 3)
    D = g1 - 0.99 * g2
    line = np.where(D >= -0.008, 1.0, 1 + np.tanh(90 * (D + 0.008)))            # 1 = paper, toward 0 = a pencil stroke
    shade = blur(L, 4) / max(1e-3, float(np.percentile(L, 90)))                  # its light and dark, as a soft graphite wash
    wash = np.clip(0.50 + 0.55 * shade, 0.58, 1.0)
    v = np.clip(np.minimum(line, 1) * wash, 0, 1)
    h, w = L.shape
    yy, xx = np.mgrid[0:h, 0:w]                                                  # a fine paper grain, the same every build
    grain = ((np.sin(xx * 12.9898 + yy * 78.233) * 43758.5453) % 1.0 - 0.5) * 0.035
    v = np.clip(v + grain * v, 0, 1)
    paper, lead = np.array([0.925, 0.895, 0.83]), np.array([0.29, 0.27, 0.25])   # warm sketching paper, soft graphite
    out = lead + (paper - lead) * v[..., None]
    return Image.fromarray((out * 255).astype(np.uint8))


def main():
    sid = sys.argv[1] if len(sys.argv) > 1 else 'kemkem'
    R = json.load(open(os.path.join(ROOT, 'content', 'regions', sid + '.json')))
    scene = json.load(open(os.path.join(PUB, 'scene-%s.json' % sid)))
    P = Image.open(os.path.join(ROOT, 'app', 'public', scene['f']))
    W, H = P.size[0] // SCALE, P.size[1] // SCALE
    cap = os.path.join(ROOT, 'tools', 'paint', 'guides', sid + '-regions')
    allp, guide = load(os.path.join(cap, 'all.png')), load(os.path.join(ROOT, 'tools', 'paint', 'guides', sid + '-scene.png'))
    if allp.shape != guide.shape or changed(allp, guide).mean() > 0.001:
        sys.exit('PROBLEMS: the scene capture is not the scene the painting was made from (it differs from the painter’s guide): '
                 'capture the scene as it was then (see the top of this file)')
    hid = {k: load(os.path.join(cap, k + '.png')) for k in ('water', 'trees', 'plants', 'logs', 'land', 'animals')}
    kinds = {k: changed(allp, v) for k, v in hid.items()}
    # the sky: what no part of the board covers (the ground, the water, and everything standing on them)
    kinds['sky'] = ~(kinds['land'] | kinds['water'] | kinds['trees'] | kinds['plants'] | kinds['logs'] | kinds['animals'])
    order = [r['id'] for r in R['regions']]
    lab = np.zeros(allp.shape[:2], np.uint8)
    # lowest first: the sky, the ground, the water, then what stands on them
    for kind in ('sky', 'land', 'water', 'logs', 'plants', 'trees'):
        for i, r in enumerate(R['regions']):
            if r.get('kind') == kind: lab[kinds[kind]] = i + 1
    # where the scene's own animal cut-outs stood (the painter moved the animals), the ground or water around them goes on
    for _ in range(40):
        if not (lab == 0).any(): break
        for dy, dx in ((0, 1), (0, -1), (1, 0), (-1, 0)):
            nb = np.roll(np.roll(lab, dy, 0), dx, 1); lab = np.where((lab == 0) & (nb > 0), nb, lab)
    # tidy: each pixel takes the region most of its neighbours have (no specks)
    votes = np.stack([box((lab == i).astype(np.float32), 1) for i in range(len(order) + 1)])
    lab = votes.argmax(0).astype(np.uint8)
    img = Image.fromarray(lab).resize((W, H), Image.NEAREST)
    d = ImageDraw.Draw(img)
    for i, r in enumerate(R['regions']):
        if r.get('outline'): d.polygon([(x * W, y * H) for x, y in r['outline']], fill=i + 1)
    missing = [r['id'] for i, r in enumerate(R['regions']) if not (np.asarray(img) == i + 1).any()]
    if missing: sys.exit('PROBLEMS: no pixels for ' + ', '.join(missing))
    os.makedirs(PUB, exist_ok=True)
    img.save(os.path.join(PUB, sid + '-regions.png'), optimize=True)
    pencil(P).save(os.path.join(PUB, sid + '-pencil.jpg'), quality=82, optimize=True, progressive=True)
    share = {r['id']: round(float((np.asarray(img) == i + 1).mean()), 4) for i, r in enumerate(R['regions'])}
    json.dump({'regions': 'painted/%s-regions.png' % sid, 'pencil': 'painted/%s-pencil.jpg' % sid, 'w': W, 'h': H,
               'painting': scene['f'], 'candidate': scene.get('candidate'), 'order': order, 'share': share},
              open(os.path.join(PUB, sid + '-regions.json'), 'w'), indent=1)
    print('regions %s: %dx%d, %s' % (sid, W, H, ', '.join('%s %.1f%%' % (k, v * 100) for k, v in share.items())))


if __name__ == '__main__':
    main()
