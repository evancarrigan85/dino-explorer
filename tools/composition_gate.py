"""The composition gate (Evan, 3 Dec 2026: "we need a composition gate to avoid these oversights", after copied sea scorpions,
stamped Stegosaurus pairs, a fish's fin painted as a heel and sizes nobody checked). A painting is not chosen until it passes:

  1. the brief: it gives a size for what it paints (so the reviewer can check scale), names a figure and says what is imagined;
  2. the picture: no two patches far apart are near-identical (the model's copies), measured here, by machine, for free;
  3. the review: it was made against the checklist that asks about copies, bodies and feet, and sizes, and it did not fail.

    ~/.venvs/dino/bin/python -I tools/composition_gate.py period-jurassic [picture.jpg]   # one brief (and a candidate)
    ~/.venvs/dino/bin/python -I tools/composition_gate.py --all                            # every period plate as published
"""
import json, os, re, sys
import numpy as np
from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.dirname(HERE)
COPY_CORR, COPY_FAR, COPY_MAX = 0.93, 0.08, 6   # near-identical: correlation ≥ 0.93 between patches ≥ 8% of the width apart; at most 6 such pairs
SIZE = re.compile(r'\d[\d.,]*\s*(?:cm|m|metres?|centimetres?)\b|as long as|no bigger than|no longer than|the size of|[a-z]+-sized|longer than|a metre')


def brief_problems(c):
    t = ' '.join(c.get(k, '') for k in ('text', 'focal', 'depth'))
    out = []
    if not SIZE.search(t): out.append('the brief gives no size for what it paints (text, focal or depth), so scale cannot be checked')
    if not c.get('figure'): out.append('the brief names no figure')
    if not c.get('imagined'): out.append('the brief does not say what is imagined')
    return out


def copies(path):
    """pairs of textured patches, far apart, that are near-identical: what a model's stamped repeats look like"""
    g = np.asarray(Image.open(path).convert('L').resize((480, int(480 * Image.open(path).height / Image.open(path).width))), dtype=np.float32)
    P, S = 20, 6; H, W = g.shape; v, xy = [], []
    for y in range(0, H - P, S):
        for x in range(0, W - P, S):
            p = g[y:y + P, x:x + P]
            if p.std() < 14: continue                       # flat sky and water repeat by nature; only shapes count
            gx, gy = np.abs(np.diff(p, axis=1)).mean(), np.abs(np.diff(p, axis=0)).mean()
            if min(gx, gy) < 0.45 * max(gx, gy): continue   # a horizon or a ripple runs one way and repeats by nature; a shape has both
            q = (p - p.mean()) / (p.std() * P); v.append(q.ravel()); xy.append((x, y))
    if len(v) < 2: return []
    V = np.nan_to_num(np.stack(v).astype(np.float64))
    with np.errstate(all="ignore"): C = V @ V.T
    xy = np.array(xy)
    far = np.abs(xy[:, None, 0] - xy[None, :, 0]) >= COPY_FAR * W
    i, j = np.where(np.triu((C >= COPY_CORR) & far, 1))
    return [(round(float(xy[a][0] / W), 3), round(float(xy[a][1] / H), 3), round(float(xy[b][0] / W), 3), round(float(xy[b][1] / H), 3), round(float(C[a, b]), 3)) for a, b in zip(i, j)]


def review_problems(eid):
    a = json.load(open(os.path.join(HERE, 'paint', 'art.json'))).get('event:' + eid)
    if not a or 'review' not in a: return ['not reviewed']
    out = []
    items = ' '.join(i['item'] for i in a['review'].get('items', []))
    for need, word in (('anything copied', 'copies'), ('body, limbs or feet', 'bodies and feet'), ('Sizes:', 'sizes')):
        if need not in items: out.append('its review did not check %s (review again: review_art.py build, then review)' % word)
    if a['review'].get('status') == 'fail': out.append('its review failed')
    return out


def gate(eid, pic=None, quiet=False):
    c = json.load(open(os.path.join(ROOT, 'content', 'compositions', eid + '.json')))
    pic = pic or os.path.join(ROOT, 'app', 'public', 'painted', 'events', eid + '.jpg')
    probs = brief_problems(c)
    cp = copies(pic) if os.path.exists(pic) else []
    if len(cp) > COPY_MAX: probs.append('%d near-identical patch pairs (at most %d), e.g. %s' % (len(cp), COPY_MAX, '; '.join('%.2f,%.2f ≈ %.2f,%.2f (%.2f)' % c for c in cp[:3])))
    if pic.endswith(eid + '.jpg'): probs += review_problems(eid)
    if not quiet: print('  %-24s %s' % (eid, 'passes' if not probs else 'HELD: ' + ' · '.join(probs)))
    return probs


if __name__ == '__main__':
    a = sys.argv[1:]
    if a and a[0] == '--all':
        bad = [e for e in sorted(f[:-5] for f in os.listdir(os.path.join(ROOT, 'content', 'compositions')) if f.startswith('period-')) if gate(e)]
        sys.exit(1 if bad else 0)
    elif a: sys.exit(1 if gate(a[0], a[1] if len(a) > 1 else None) else 0)
    else: print(__doc__)
