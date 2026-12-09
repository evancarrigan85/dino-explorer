#!/usr/bin/env python3
"""Today, for the living globe: the land's colours and the sea floor as satellites and soundings show them, and today's
ridges and valleys sharper than the atlas map's tiles.

Sources (both in the `basemap-data` package on PyPI, which matplotlib's basemap ships; the package is MIT-licensed and the
pictures are public domain):

    pip download basemap-data==2.0.0 --no-deps -d bmd
    python3 -m zipfile -e bmd/basemap_data-2.0.0-py3-none-any.whl bmd/x

  bmng.jpg          NASA's Blue Marble: Next Generation (5400 x 2700, 4 minutes of arc a pixel, about 7 km): the whole Earth from
                    satellite pictures taken in 2004 with the clouds taken out, the land in its own colours (no shading drawn
                    on it) and the ocean floor's shape shaded into the sea. Its snow and sea ice are one month's.
  shadedrelief.jpg  Natural Earth's shaded relief (10800 x 5400, 2 minutes of arc, about 3.7 km), the source of the atlas map's
                    terrain tiles (tools/build_hillshade.py).

Writes into app/public/earth/:

  today-color-5400.jpg, today-color-4096.jpg   the Blue Marble as it is (a phone gets the smaller: some cannot hold a picture
                                               wider than 4,096)
  today-relief-8192.jpg, today-relief-4096.jpg the shading only, as build_hillshade.py makes it (grey 128 is "no change", the sea
                                               plain grey), rows near the poles each made their own average (a sphere's pole is
                                               one point; the globe would otherwise draw a pinwheel there)

Usage: python3 -I tools/build_globe_today.py bmd/x/mpl_toolkits/basemap_data [app/public/earth]
"""
import sys, os
import numpy as np
from PIL import Image

src = sys.argv[1]
out = sys.argv[2] if len(sys.argv) > 2 else os.path.join(os.path.dirname(__file__), '..', 'app', 'public', 'earth')
Image.MAX_IMAGE_PIXELS = None
os.makedirs(out, exist_ok=True)


def even_poles(a):
    """each row within 5 degrees of a pole eased towards its own average (as the globe's evenPoles does for its canvases)"""
    a = a.astype(np.float32); h = a.shape[0]; k = int(np.ceil(h / 36))
    for top in (True, False):
        for r in range(k):
            y = r if top else h - 1 - r
            f = min(1.0, max(0.0, 1.25 - r / k * 1.25))
            a[y] += (a[y].mean(axis=0) - a[y]) * f
    return a


def save(a, name, q):
    p = os.path.join(out, name)
    Image.fromarray(np.clip(a + 0.5, 0, 255).astype(np.uint8)).save(p, quality=q, optimize=True, progressive=True)
    print(f'  {name}: {a.shape[1]} x {a.shape[0]}, {os.path.getsize(p) // 1024} KB', file=sys.stderr)


# the Blue Marble, as it is
bm = Image.open(os.path.join(src, 'bmng.jpg')).convert('RGB')
assert bm.size == (5400, 2700), bm.size
save(even_poles(np.asarray(bm)), 'today-color-5400.jpg', 88)
save(even_poles(np.asarray(bm.resize((4096, 2048), Image.LANCZOS))), 'today-color-4096.jpg', 88)

# the relief: the shading alone, made exactly as build_hillshade.py makes the atlas map's tiles
rgb = np.asarray(Image.open(os.path.join(src, 'shadedrelief.jpg')).convert('RGB')).astype(np.float32)
R, G, B = rgb[..., 0], rgb[..., 1], rgb[..., 2]
land = ~((B > R + 22) & (B >= G))                       # the image's sea is light blue
gray = 0.30 * R + 0.59 * G + 0.11 * B


def box(a, r, axis):
    pad = [(0, 0), (0, 0)]; pad[axis] = (r + 1, r)
    c = np.cumsum(np.pad(a, pad, mode='wrap' if axis == 1 else 'edge'), axis=axis, dtype=np.float64)
    hi = np.take(c, np.arange(2 * r + 1, c.shape[axis]), axis=axis); lo = np.take(c, np.arange(0, c.shape[axis] - 2 * r - 1), axis=axis)
    return ((hi - lo) / (2 * r + 1)).astype(np.float32)


def blur(a, r):
    for _ in range(3): a = box(box(a, r, 0), r, 1)
    return a


m = land.astype(np.float32)
base = blur(gray * m, 10) / np.maximum(blur(m, 10), 1e-3)
detail = np.clip(128 + (gray - base) * 2.4, 0, 255)
near = ~land
for dy in (-2, -1, 0, 1, 2):                             # the source draws a pale line along every coast: keep it out
    for dx in (-2, -1, 0, 1, 2):
        near = near | np.roll(np.roll(~land, dy, 0), dx, 1)
detail[near] = 128
img = Image.fromarray(detail.astype(np.uint8), mode='L')
for w in (8192, 4096):
    save(even_poles(np.asarray(img.resize((w, w // 2), Image.LANCZOS))), f'today-relief-{w}.jpg', 85)
