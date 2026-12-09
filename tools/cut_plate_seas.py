#!/usr/bin/env python3
"""Stage 2b of the map-data pipeline: give today's land back the great enclosed seas that the cut between plates lost.

build_plates.py cuts Natural Earth's land along the plate model's boundaries. Where several blocks meet across a great lake,
their pieces overlap, and a hole in one piece cannot show through the others: the Caspian came out as land, because three
blocks meet across it (found on the living globe, 9 Dec 2026). This step reads the packed plate data and finds every hole in
Natural Earth's land larger than the page's BIG_HOLE (0.004 steradians, about 160,000 km²; in the 1:50m land that is only the
Caspian). It cuts each one out of every piece of today's land (a piece drawn today) that overlaps it. Each piece keeps its plate
and its dates; a piece the cut splits in two becomes two pieces. Deep-time outlines are not touched.

The cut is made in an equal-area view centred on the sea. The sea's outline is simplified as today's coasts are
(SIMPLIFY_DEG, as in build_plates.py) and snapped to the data's own 1/50-degree grid first, so the shore it leaves is exactly
the sea's. Running it again changes nothing. The plate families are not changed, so the seas and terrain built on them
(build_seas.py, build_dem.py) stay valid.

Usage:
  python3 -I tools/cut_plate_seas.py <ne_50m_land.geojson | ne_land_50m.json> tools/source/plates-data.js

The land file is Natural Earth 1:50m land (public domain): the GeoJSON from naturalearthdata.com or
github.com/nvkelso/natural-earth-vector, or the list of polygons that tools/README.md makes from world-atlas.

Requires: shapely, numpy.
"""
import sys, re, json, math
import numpy as np
from shapely.geometry import Polygon, MultiPolygon
from shapely.geometry.polygon import orient

NE_FILE, JS = sys.argv[1], sys.argv[2]
BIG_HOLE = 0.004                        # steradians, as BIG_HOLE in engine.js
SIMPLIFY_DEG = 0.07                     # as today's coasts in build_plates.py
MIN_AREA = 0.10 * (math.pi / 180) ** 2  # pieces smaller than this are dropped, as in build_plates.py
EPS_AREA = 2e-6                         # an overlap smaller than this (about 80 km²) is the shore rounded to the grid, not sea under land
D2R = math.pi / 180
A = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_'
LUT = {c: i for i, c in enumerate(A)}

# ── read the packed data (the format is in encode_plates.mjs) ──────────
txt = open(JS, encoding='utf-8').read()
m = re.search(r'd:"([^"]*)"', txt)
P = json.loads(re.sub(r'(\w+):', r'"\1":', re.sub(r',d:"[^"]*"', '', txt[txt.index('{', txt.index('PLATE_DATA')):txt.rindex('}') + 1])))
CS = P['cs']
d, pos = m.group(1), 0
def u():
    global pos
    r = sh = 0
    while True:
        c = LUT[d[pos]]; pos += 1
        r += (c & 31) << sh; sh += 5
        if not c & 32: return r
def s_():
    v = u(); return -(v + 1) // 2 if v % 2 else v // 2
for f in range(u()):
    for k in range(u()):
        u(); [s_() for _ in range(4)]
head = d[:pos]                                  # the families, kept as they are
polys = []
for p in range(u()):
    f, hi, lo, nr = u(), u(), u(), u()
    rings = []
    for r in range(nr):
        n = u(); x = y = 0; pts = []
        for i in range(n):
            x += s_(); y += s_(); pts.append((x, y))
        rings.append(pts)
    polys.append(dict(f=f, hi=hi, lo=lo, rings=rings))
assert pos == len(d), 'plates-data.js did not decode cleanly'

out = []
def put(n):
    while True:
        c = n & 31; n >>= 5
        if n: c |= 32
        out.append(A[c])
        if not n: break
def sput(n): put(-n * 2 - 1 if n < 0 else n * 2)
def encode(polys):
    out.clear(); put(len(polys)); npts = 0
    for p in polys:
        put(p['f']); put(p['hi']); put(p['lo']); put(len(p['rings']))
        for ring in p['rings']:
            put(len(ring)); px = py = 0; W = 360 * CS
            for x, y in ring:
                dx = ((x - px) % W + W + W // 2) % W - W // 2
                sput(dx); sput(y - py); px, py = x, y; npts += 1
    return ''.join(out), npts
assert head + encode(polys)[0] == d, 'the encoder does not give back the data it read'

# ── geometry: an equal-area view centred on c ──────────────────────────
def xyz(lon, lat):
    lon, lat = np.asarray(lon) * D2R, np.asarray(lat) * D2R
    return np.stack([np.cos(lat) * np.cos(lon), np.cos(lat) * np.sin(lon), np.sin(lat)], -1)
class View:
    def __init__(self, c):
        self.c = c / np.linalg.norm(c)
        e = np.cross([0, 0, 1], self.c); self.e = e / np.linalg.norm(e); self.n = np.cross(self.c, self.e)
    def fwd(self, v):                         # Lambert azimuthal equal-area
        k = np.sqrt(2 / np.maximum(1 + v @ self.c, 1e-9))
        return np.stack([k * (v @ self.e), k * (v @ self.n)], -1)
    def inv(self, xy):
        xy = np.asarray(xy); r2 = (xy ** 2).sum(-1, keepdims=True)
        z = 1 - r2 / 2; s = np.sqrt(np.maximum(1 - r2 / 4, 0))
        return z * self.c + s * (xy[..., :1] * self.e + xy[..., 1:] * self.n)
def lonlat(v): return np.degrees(np.arctan2(v[..., 1], v[..., 0])), np.degrees(np.arcsin(np.clip(v[..., 2], -1, 1)))
def grid(ring_ll):                               # onto the data's own grid, without repeated points
    q = [(int(round(lo * CS)), int(round(la * CS))) for lo, la in ring_ll]
    q = [p for i, p in enumerate(q) if i == 0 or p != q[i - 1]]
    while len(q) > 1 and q[0] == q[-1]: q.pop()
    return q
def ring_ll(q):
    a = np.array(q, float) / CS; return a[:, 0], a[:, 1]

# ── Natural Earth's great holes ────────────────────────────────────────
ne = json.load(open(NE_FILE, encoding='utf-8'))
polys_ne = []
if isinstance(ne, dict):
    for ft in ne['features']:
        g = ft['geometry']
        polys_ne += [g['coordinates']] if g['type'] == 'Polygon' else g['coordinates']
else:
    polys_ne = ne
holes = []
for pg in polys_ne:
    for h in pg[1:]:
        h = np.array(h, float)[:-1] if h[0] == h[-1] else np.array(h, float)
        V = View(xyz(h[:, 0], h[:, 1]).mean(0))
        hp = Polygon(V.fwd(xyz(h[:, 0], h[:, 1])))
        if hp.area > BIG_HOLE: holes.append((V, hp))
print(f'{len(holes)} great holes in the land file:', ', '.join(f'{lonlat(V.c)[1]:.1f}N {lonlat(V.c)[0]:.1f}E, {hp.area:.4f} sr' for V, hp in holes), file=sys.stderr)

# ── cut each from the pieces of today's land it lies under ─────────────
cut = 0
for V, hp in holes:
    h = hp.simplify(SIMPLIFY_DEG * D2R)
    lo_, la_ = lonlat(V.inv(np.array(h.exterior.coords)[:-1]))
    hq = grid(zip(lo_, la_))                     # the sea's shore on the data's grid
    h = Polygon(V.fwd(xyz(*ring_ll(hq)))).buffer(0)
    reach = math.cos(math.sqrt(h.area / math.pi) * 3 + 2 * D2R)
    nxt = []
    for p in polys:
        if p['lo'] != 0: nxt.append(p); continue     # a piece not drawn today (lo was stored as round(lo × 10) + 1)
        ext = xyz(*ring_ll(p['rings'][0]))
        if (ext @ V.c).max() < reach or (ext @ V.c).min() < -0.5: nxt.append(p); continue
        pg = Polygon(V.fwd(ext), [V.fwd(xyz(*ring_ll(r))) for r in p['rings'][1:]]).buffer(0)
        if pg.intersection(h).area < EPS_AREA: nxt.append(p); continue
        rest = pg.difference(h)
        parts = [g for g in (rest.geoms if isinstance(rest, MultiPolygon) else [rest]) if g.area >= MIN_AREA]
        cut += 1
        print(f'  piece on family {p["f"]} ({len(p["rings"][0])} points): {len(parts)} part(s) left', file=sys.stderr)
        for g in parts:
            g = orient(g, sign=-1.0)                 # outline clockwise, holes anticlockwise: d3-geo's way (checked below)
            rings = [grid(zip(*lonlat(V.inv(np.array(g.exterior.coords)[:-1]))))]
            rings += [grid(zip(*lonlat(V.inv(np.array(i.coords)[:-1])))) for i in g.interiors]
            nxt.append(dict(f=p['f'], hi=p['hi'], lo=p['lo'], rings=[r for r in rings if len(r) >= 3], new=True))
    polys = nxt

# every outline must be the small side of its ring, as d3-geo reads it, and every hole the large side (encode_plates.mjs's rule)
def sph_area_small(q):                           # True when the ring, as wound, encloses less than a hemisphere
    lo, la = ring_ll(q); v = xyz(lo, la); c = v.mean(0)
    VV = View(c); a = VV.fwd(v); x, y = a[:, 0], a[:, 1]
    return 0.5 * (np.dot(x, np.roll(y, -1)) - np.dot(y, np.roll(x, -1))) < 0   # clockwise in the view = small, for d3-geo
def wound(p): return all((i == 0) == sph_area_small(r) for i, r in enumerate(p['rings']))
for p in polys:
    if p.get('new'):
        p['rings'] = [r if (i == 0) == sph_area_small(r) else r[::-1] for i, r in enumerate(p['rings'])]
bad = sum(1 for p in polys if p['lo'] == 0 and not wound(p))
assert bad == 0, f'{bad} pieces of today are wound against the rule: the winding test is wrong, nothing written'

body, npts = encode(polys)
new = txt[:m.start(1)] + head + body + txt[m.end(1):]
new = re.sub(r'\d+ polygons,\n   \d+ points', f'{len(polys)} polygons,\n   {npts} points', new)
open(JS, 'w', encoding='utf-8').write(new)
print(f'{cut} pieces cut; {len(polys)} polygons, {npts} points', file=sys.stderr)
