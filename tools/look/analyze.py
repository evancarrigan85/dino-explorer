"""The look eval's measures, from the pictures look.mjs took (see its top). python3 -I tools/look/analyze.py <manifest.json> <baseline.json>
Prints one JSON object: each scene's measures and its score, and the look score (their mean). Every measure is a plain function of the pixels and
the page's own boxes, so the same pictures always give the same numbers."""
import json, sys, math
import numpy as np
from PIL import Image

def lab(rgb):   # sRGB 0-255 -> CIELAB (D65)
    c = rgb.astype(np.float64) / 255.0
    c = np.where(c <= 0.04045, c / 12.92, ((c + 0.055) / 1.055) ** 2.4)
    M = np.array([[0.4124, 0.3576, 0.1805], [0.2126, 0.7152, 0.0722], [0.0193, 0.1192, 0.9505]])
    xyz = c @ M.T / np.array([0.95047, 1.0, 1.08883])
    f = np.where(xyz > 216 / 24389, np.cbrt(xyz), (24389 / 27 * xyz + 16) / 116)
    return np.stack([116 * f[..., 1] - 16, 500 * (f[..., 0] - f[..., 1]), 200 * (f[..., 1] - f[..., 2])], -1)

def lum(rgb):   # relative luminance (WCAG)
    c = np.asarray(rgb, dtype=np.float64) / 255.0
    c = np.where(c <= 0.03928, c / 12.92, ((c + 0.055) / 1.055) ** 2.4)
    return c[..., 0] * 0.2126 + c[..., 1] * 0.7152 + c[..., 2] * 0.0722

def grow(m, r):   # a mask grown by r pixels (a square)
    o = m.copy()
    for dy in range(-r, r + 1):
        for dx in range(-r, r + 1): o |= np.roll(np.roll(m, dy, 0), dx, 1)
    return o

def boxsum(a, k):   # sum over k x k windows (same size, edges clamped)
    p = k // 2; a = np.pad(a, p, mode='edge'); s = a.cumsum(0).cumsum(1); s = np.pad(s, ((1, 0), (1, 0)))
    return s[k:, k:] - s[:-k, k:] - s[k:, :-k] + s[:-k, :-k]

def scene(sc, out, base):
    d = sc['dom']; img = np.asarray(Image.open(out + '.png').convert('RGB')); clean = np.asarray(Image.open(out + '-clean.png').convert('RGB'))
    nui = np.asarray(Image.open(out + '-nui.png').convert('RGB')).astype(int)   # (the picture without its panels: the globe and its names)
    H, W = clean.shape[:2]; disc = d['disc']; cx, cy, r = disc['cx'] * W / d['w'], disc['cy'] * H / d['h'], disc['r'] * W / d['w']
    yy, xx = np.mgrid[0:H, 0:W]; inner = (xx - cx) ** 2 + (yy - cy) ** 2 <= (0.88 * r) ** 2; ondisc = (xx - cx) ** 2 + (yy - cy) ** 2 <= r ** 2
    # the land, from the globe's own land-and-sea frame (every fourth pixel of the drawing buffer, read from the bottom up)
    mw, mh = d['mw'], d['mh']; m = np.frombuffer(d['mask'].encode(), dtype=np.uint8)[:mw * mh].reshape(mh, mw)[::-1]
    cvx, cvy, cvw, cvh = [v * W / d['w'] for v in d['cv']]
    land = (m == ord('l'))[np.clip(((yy - cvy) * mh / cvh).astype(int), 0, mh - 1), np.clip(((xx - cvx) * mw / cvw).astype(int), 0, mw - 1)] & inner
    L = lab(clean); C = np.hypot(L[..., 1], L[..., 2]); Lc = L[..., 0]
    n = max(1, int(land.sum()))
    vivid = float(C[land].mean()) if land.any() else None
    mu = boxsum(Lc, 7) / 49; var = boxsum(Lc * Lc, 7) / 49 - mu * mu
    contrast = float(np.sqrt(np.clip(var, 0, None))[land].mean()) if land.any() else None
    lap = np.abs(4 * Lc[1:-1, 1:-1] - Lc[:-2, 1:-1] - Lc[2:, 1:-1] - Lc[1:-1, :-2] - Lc[1:-1, 2:])
    sharp = float(lap[land[1:-1, 1:-1]].mean()) if land.any() else None
    # what would make it garish or blown out: the land's pixels clipped to white or black, and its mean lightness (L*)
    clip = float(((clean.max(-1) >= 252) | (clean.max(-1) <= 4))[land].mean()) if land.any() else 0.0
    light = float(Lc[land].mean()) if land.any() else None
    # the names: how many, how dense on the disc, overlaps, off the screen, and how many stand out from the ground behind them
    names = [x for x in d['names'] if x['named']]; disc_area = math.pi * disc['r'] ** 2
    over = 0; B = [x['all'] for x in d['names']]
    for i in range(len(B)):
        for j in range(i + 1, len(B)):
            a, c = B[i], B[j]
            if a[0] < c[2] - 1.5 and a[2] > c[0] + 1.5 and a[1] < c[3] - 1.5 and a[3] > c[1] + 1.5: over += 1
    # (a name cut by the screen's edge; one wholly outside it is never seen)
    off = sum(1 for x in d['names'] if (x['all'][0] < 0 or x['all'][2] > d['w'] or x['all'][1] < 0 or x['all'][3] > d['h'])
              and x['all'][2] > 0 and x['all'][0] < d['w'] and x['all'][3] > 0 and x['all'][1] < d['h'])
    # how a name stands out, as drawn: its letters (the pixels of its own colour, over the dark halo beneath them) against the ring of pixels just
    # round them (2 px out), where the eye reads a small letter's shape, in the picture the reader sees without the panels; WCAG's 4.5 for small text.
    # A name half faded at the rim never reaches its own colour, finds no letters and counts as unreadable
    good = 0; crs = []; nf = nui.astype(np.float64); Y = lum(nf)
    for x in names:
        b = x['box']; x0, y0, x1, y1 = [int(round(v * W / d['w'])) for v in b]; x0, x1 = max(0, x0), min(W, x1); y0, y1 = max(0, y0), min(H, y1)
        if x1 - x0 < 3 or y1 - y0 < 3: continue
        col = np.array(x['color'][:3], float); a = x['color'][3] if len(x['color']) > 3 else 1.0; want = col * a
        core = np.abs(nf[y0:y1, x0:x1] - want).sum(-1) < 70
        if core.sum() < 6: crs.append(1.0); continue
        ring = grow(core, 2) & ~grow(core, 1)   # (2 px out: nearer, the letters' own soft edges are counted as their ground)
        lt, lr = float(lum(want)), float(np.median(Y[y0:y1, x0:x1][ring])) if ring.any() else float(lum(want))
        cr = (max(lt, lr) + 0.05) / (min(lt, lr) + 0.05); crs.append(cr); good += cr >= 4.5
    legible = round(good / len(crs), 3) if crs else 1.0
    # how much of the Earth's disc the title, the tools and the cards hide: where the picture differs from the same picture without them
    cov = np.abs(img.astype(int) - nui).sum(-1) > 12
    cover = float((cov & ondisc).sum() / max(1, ondisc.sum()))
    share = float(min(1.0, ondisc.sum() / (H * W)))
    # drift from the blessed look: a 24 x 16 grid of mean colours, the biggest change (CIELAB delta E)
    gl = lab(img); gh, gw = 16, 24; grid = gl[:H // gh * gh, :W // gw * gw].reshape(gh, H // gh, gw, W // gw, 3).mean((1, 3))
    drift = None
    if base and base.get('grid'):
        g0 = np.array(base['grid']); drift = round(float(np.sqrt(((grid - g0) ** 2).sum(-1)).max()), 2) if g0.shape == grid.shape else None
    # drawn twice, the second time from a fresh page: the globe's own pixels identical, and every name, its place and every panel's box the same
    # (the page's text as a whole is not compared pixel for pixel: the browser's compositor may antialias an icon's edge differently)
    same = why = None
    if sc.get('again'):
        a2 = np.asarray(Image.open(sc['again'] + '-clean.png').convert('RGB')).astype(int); why = []
        nd = int((np.abs(a2 - clean.astype(int)).sum(-1) > 0).sum()) if a2.shape == clean.shape else -1
        if nd: why.append(f'{nd} px of the globe')
        key = lambda dd: sorted((x['text'], x['named'], tuple(round(v) for v in x['all'])) for x in dd['names'])
        d2 = sc['againDom']
        if key(d2) != key(d): why.append('the names: ' + '; '.join(str(k) for k in sorted(set(key(d)) ^ set(key(d2)))[:4]))
        if sorted(tuple(round(v) for v in u) for u in d2['ui']) != sorted(tuple(round(v) for v in u) for u in d['ui']): why.append('the panels')
        same = not why; why = ', '.join(why)
    density = round(len(names) / max(1.0, disc_area / 1e5), 2)
    res = dict(names=len(names), density=density, overlaps=over, off=off, cover=round(cover, 3), share=round(share, 3), legible=legible, minFont=d['minFont'],
               crMin=round(min(crs), 2) if crs else None, vivid=None if vivid is None else round(vivid, 2), contrast=None if contrast is None else round(contrast, 2),
               sharp=None if sharp is None else round(sharp, 3), clip=round(clip, 4), light=None if light is None else round(light, 1), drift=drift, same=same, sameWhy=why, minAt=d.get('minAt'), grid=np.round(grid, 1).tolist())
    # the scene's score out of 100: names readable and uncrowded (35), the Earth uncovered and big (25), the land vivid, textured and sharp (40),
    # each against a fixed target (a guide, said so: taste is still looked at)
    sc_names = 0 if (over or off) else 35 * (0.6 * legible + 0.4 * max(0.0, 1 - max(0.0, density - 5) / 10))
    sc_screen = 25 * (0.6 * (1 - min(1.0, cover / 0.25)) + 0.4 * min(1.0, share / 0.3))
    if vivid is None: sc_land = 40 * 0.5
    # (colour past about 42 is garish, not more beautiful, and falls away; a land with pixels clipped to white or black loses up to half)
    else: sc_land = 40 * (0.4 * max(0.0, min(1.0, vivid / 32) - max(0.0, vivid - 42) / 20) + 0.35 * min(1.0, contrast / 6) + 0.25 * min(1.0, sharp / 1.2)) * (1 - 0.5 * min(1.0, clip / 0.05))
    res['score'] = round(sc_names + sc_screen + sc_land, 1)
    return res

man = json.load(open(sys.argv[1])); base = {}
try: base = json.load(open(sys.argv[2]))
except Exception: pass
out = {}
for sid, sc in man['scenes'].items():
    if sid.startswith('_'): continue
    out[sid] = scene(sc, man['out'] + '/' + sid, base.get('scenes', {}).get(sid))
print(json.dumps({ 'scenes': out, 'score': round(sum(v['score'] for v in out.values()) / max(1, len(out)), 2) }))
