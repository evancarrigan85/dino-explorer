#!/usr/bin/env python3
"""The great lakes of the past, traced from the height of the land (Evan, 1 Dec 2026: "Was there African inland seas in last
million years?" — not seas, but lakes as big as seas, and the map had none).

Lake Mega-Chad first. Between about 11,500 and 5,000 years ago the African monsoon reached far into the Sahara and Lake Chad
rose until it overflowed, at 325 m above sea level, through the Mayo Kebbi into the Benue and on to the Atlantic (Armitage,
Bristow & Drake 2015, PNAS, from beach ridges and valley fills dated by OSL and radiocarbon; its shorelines stand at 325-330 m
across the basin). Its outline here is the land that lies below that level and is joined to Lake Chad: the method of Leblanc
et al. (2006), who traced it from the Space Shuttle's radar survey of the Earth's height (SRTM). The check: the traced area must
come out near the published ~340,000-361,000 km2, and the basin must spill over just above 325 m (it does, between 326 and 328 m).

Source of heights: Terrain Tiles on the AWS Registry of Open Data (s3://elevation-tiles-prod, 'terrarium' PNG tiles, zoom 7,
about 1.2 km a pixel): SRTM and other public-domain elevation models, by Mapzen and contributors. Fetched once with --fetch
into ~/.cache/before-us/terrain/ (a generic User-Agent, no personal details).

Writes tools/source/lakes-past-data.js:
    LAKES_PAST = [{ id, name, levels: { "<m>": { area (km2, the lake's), drawn (km2, as drawn: arms under ~5 km left out), depth,
                                                 geo (GeoJSON Polygon, rings in lon/lat, d3 winding) } },
                    stages: [[from Ma, to Ma, level m], ...] }]
The page cuts the lake of the moment out of the land (engine.js pastLakes), so its shore gets the coast's ink and waterlines.

    python3 tools/build_lakes.py [--fetch]          (needs numpy and Pillow; not -I: they are in the user's site-packages)
"""
import json, math, os, sys, urllib.request
from collections import deque, defaultdict
import numpy as np
from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
CACHE = os.path.expanduser('~/.cache/before-us/terrain')
OUT = os.path.join(ROOT, 'tools', 'source', 'lakes-past-data.js')
Z = 7
URL = 'https://s3.amazonaws.com/elevation-tiles-prod/terrarium/%d/%d/%d.png'

LAKES = [{
    'id': 'megachad', 'name': 'Lake Mega-Chad',
    'tiles': (66, 72, 55, 61),                     # x0, x1, y0, y1 at zoom 7: 5.6-25.3 E, 5.6-24.5 N
    'seed': (13.3, 14.1),                          # today's Lake Chad
    # 325 m: the overflow (Armitage et al. 2015). 310 and 300: the fall after 5,000 years ago, drawn in steps (how fast each step
    # went is not known: "rapidly ... over a few centuries"). 290 m: the Chad basin after the fall, and its brief stand ~3,000 years ago.
    'levels': [325, 310, 300, 290],
    'stages': [[0.0115, 0.0050, 325], [0.0050, 0.00493, 310], [0.00493, 0.00485, 300], [0.00485, 0.0047, 290], [0.0031, 0.0029, 290]],
    'area': (300000, 380000),                      # the check: published 340,000 (Leblanc et al. 2006) to 361,000 km2 (Armitage et al. 2015)
    'spills': (325, 330),                          # ...and the basin must overflow somewhere in this range
    'say': 'a freshwater lake about as big as the Caspian Sea, up to 160 m deep, fed by monsoon rains that reached far into what is now the Sahara.',
    'falling': 'falling fast as the rains failed: by about 4,700 years ago it was a fraction of its size.',
}, {
    # Lake Bonneville at its overflow: from about 18,000 to 15,500 years ago it spilled through Red Rock Pass into the Snake River
    # (Oviatt 2015). Today's heights hold the pass as the great flood of about 18,000 years ago cut it down, so the basin spills at the
    # Provo level, the stand of those overflowing millennia; the higher Bonneville shoreline before the flood is not drawn.
    'id': 'bonneville', 'name': 'Lake Bonneville',
    'tiles': (20, 24, 46, 49),                     # the Great Basin: 123.8-109.7 W, 36-45 N
    'seed': (41.0, -112.5),                        # today's Great Salt Lake
    'levels': ['spill'], 'spill_range': (1300, 1700),
    'stages': [[0.018, 0.0155, 'spill']],
    'area': (25000, 52000),                        # the check: below its greatest, >50,000 km2 (Oviatt 2015 and the papers he cites)
    'say': 'a freshwater lake in the Great Basin of Utah, overflowing to the Pacific through the Snake River. The Great Salt Lake is what is left of it.',
}, {
    # Lake Lahontan at its brief high stand, about 15,500 years ago, at 1,338 m (Adams & Rhodes 2019): its basins in western Nevada joined
    'id': 'lahontan', 'name': 'Lake Lahontan',
    'tiles': (20, 24, 46, 49),
    'seed': (40.0, -119.55),                       # today's Pyramid Lake
    'levels': [1338], 'open': 0,                   # (its basins were joined by straits a few km wide: none is trimmed)
    'stages': [[0.0159, 0.0151, 1338]],
    'area': (18000, 27000),                        # the check: 22,300 km2 (Benson & Mifflin)
    'say': 'a lake of many arms across western Nevada at its highest, for only a few centuries. Pyramid Lake and Walker Lake are what is left of it.',
    # Lake Carpentaria (the Gulf of Carpentaria as a lake behind the Arafura Sill, about 14,000-12,200 years ago; Reeves et al. 2008) is
    # left out: these tiles' sea floor there is 20-30 m too shallow (the Gulf reads 30-40 m deep, where charts give 50-70 m)
}, {
    # The great lake of the Chotts, southern Tunisia (Evan, 2 Dec 2026, on the Chott el Djerid and Atlantis). Shells of lake animals
    # mark its shores around Chott el Djerid and Chott el Fejej; dated by uranium-thorium, they give flood episodes at about 90-105,
    # 130-150 and 180-220 thousand years ago (Causse et al. 1989, 2003, their Fig. 2), with water "never linked to the Mediterranean
    # Sea, from 200 ka to the present" (Causse et al. 2003). How high its shores rose is not settled: the shell beds are not one
    # continuous shoreline, and wind has since lowered the basins' floors, so today's heights cannot trace it. So it is not traced from
    # the heights: drawn is the least the shells show, the floors of the two chotts under water (Natural Earth's salt pans, 1:10m).
    # The younger shells, about 30,000 years ago, came from small ponds, not a great lake (Causse et al. 2003): not drawn.
    'id': 'chotts', 'name': 'The great lake of the Chotts',
    'playas': ['Chott el Djerid', 'Chott el Fejaj'],
    'stages': [[0.22, 0.18, 'floor'], [0.15, 0.13, 'floor'], [0.105, 0.09, 'floor']],
    'say': 'a lake that filled the floors of the Chotts in wet times long before people farmed. Its shells show its water came from rain and springs, never from the sea. How far its shores reached is not known, so only the chott floors are drawn: the least it covered.',
}]


def tile(x, y, fetch):
    f = os.path.join(CACHE, str(Z), str(x), '%d.png' % y)
    if not os.path.exists(f):
        if not fetch: sys.exit('PROBLEMS: missing height tile %s (run with --fetch)' % f)
        os.makedirs(os.path.dirname(f), exist_ok=True)
        req = urllib.request.Request(URL % (Z, x, y), headers={'User-Agent': 'atlas-data-build/1.0'})
        open(f, 'wb').write(urllib.request.urlopen(req, timeout=60).read())
    a = np.asarray(Image.open(f).convert('RGB')).astype(np.float32)
    return a[..., 0] * 256 + a[..., 1] + a[..., 2] / 256 - 32768      # terrarium: metres


def fill(E, seed, level):
    H, W = E.shape; m = np.zeros((H, W), bool); q = deque([seed]); m[seed] = True; edge = False
    while q:
        r, c = q.popleft()
        for rr, cc in ((r + 1, c), (r - 1, c), (r, c + 1), (r, c - 1)):    # 4-connected: water does not pass between two corners
            if 0 <= rr < H and 0 <= cc < W:
                if not m[rr, cc] and E[rr, cc] <= level: m[rr, cc] = True; q.append((rr, cc))
            else: edge = True
    return m, edge


def open_(m, r):
    """Morphological opening: shrink the mask by r pixels, then grow it back (inside the original); thin arms vanish."""
    a = m.copy()
    for _ in range(r):
        b = a.copy(); b[1:] &= a[:-1]; b[:-1] &= a[1:]; b[:, 1:] &= a[:, :-1]; b[:, :-1] &= a[:, 1:]; a = b
    for _ in range(r):
        b = a.copy(); b[1:] |= a[:-1]; b[:-1] |= a[1:]; b[:, 1:] |= a[:, :-1]; b[:, :-1] |= a[:, 1:]; a = b & m
    return a


def trace(m):
    """Outlines of a pixel mask as closed rings of (col, row) points (marching squares on pixel centres, threshold ½; diagonal
    neighbours are not joined, as in the fill). Each ring keeps the inside on its right in pixel space (rows go down)."""
    H, W = m.shape; P = np.pad(m, 1).astype(np.uint8)
    nxt = {}
    def seg(a, b): nxt[a] = b
    for r in range(H + 1):
        for c in range(W + 1):
            tl, tr, br, bl = P[r, c], P[r, c + 1], P[r + 1, c + 1], P[r + 1, c]
            k = tl * 8 + tr * 4 + br * 2 + bl
            if k == 0 or k == 15: continue
            # edge midpoints (doubled coordinates, so they are integers): top, right, bottom, left of the square between 4 pixels
            T, R, B, L = (2 * c + 1, 2 * r), (2 * c + 2, 2 * r + 1), (2 * c + 1, 2 * r + 2), (2 * c, 2 * r + 1)
            S = {1: [(B, L)], 2: [(R, B)], 3: [(R, L)], 4: [(T, R)], 5: [(T, L), (B, R)], 6: [(T, B)], 7: [(T, L)],
                 8: [(L, T)], 9: [(B, T)], 10: [(L, B), (R, T)], 11: [(R, T)], 12: [(L, R)], 13: [(B, R)], 14: [(L, B)]}[k]
            for a, b in S: seg(a, b)
    rings, seen = [], set()
    for s in list(nxt):
        if s in seen: continue
        ring, p = [], s
        while p not in seen:
            seen.add(p); ring.append(p); p = nxt[p]
        if p == s and len(ring) >= 4: rings.append([((x - 2) / 2 + 0.5, (y - 2) / 2 + 0.5) for x, y in ring])   # back to pixel centres
    return rings


def simplify(pts, tol):
    """Douglas-Peucker on a closed ring (tolerance in the points' units): split at the point farthest from the first, thin each half."""
    if len(pts) < 8: return pts
    def dp(line):
        keep, stack = [False] * len(line), [(0, len(line) - 1)]; keep[0] = keep[-1] = True
        while stack:
            a, b = stack.pop(); (x0, y0), (x1, y1) = line[a], line[b]; dx, dy = x1 - x0, y1 - y0; L = math.hypot(dx, dy) or 1e-12; best, bi = -1, -1
            for i in range(a + 1, b):
                d = abs(dy * (line[i][0] - x0) - dx * (line[i][1] - y0)) / L
                if d > best: best, bi = d, i
            if best > tol: keep[bi] = True; stack += [(a, bi), (bi, b)]
        return [p for p, k in zip(line, keep) if k]
    far = max(range(len(pts)), key=lambda i: (pts[i][0] - pts[0][0]) ** 2 + (pts[i][1] - pts[0][1]) ** 2)
    return dp(pts[:far + 1])[:-1] + dp(pts[far:] + [pts[0]])[:-1]


def main():
    fetch = '--fetch' in sys.argv; out, problems = [], []
    for K in LAKES:
        if 'playas' in K:                              # drawn from today's salt pans, not traced from the heights (see the lake above)
            ne = json.load(open(os.path.expanduser('~/.cache/before-us/ne10/ne_10m_playas.geojson'), encoding='utf-8'))['features']
            polys, area = [], 0.0
            for f in ne:
                if f['properties'].get('name') not in K['playas']: continue
                g = f['geometry']; rings = g['coordinates'] if g['type'] == 'Polygon' else [q for P in g['coordinates'] for q in P[:1]]
                for r in (rings[:1] if g['type'] == 'Polygon' else rings):
                    r = [[round(x, 3), round(y, 3)] for x, y in r]
                    if r[0] != r[-1]: r.append(r[0])
                    a = sum(r[i][0] * r[i + 1][1] - r[i + 1][0] * r[i][1] for i in range(len(r) - 1)) / 2     # lon/lat, counter-clockwise > 0
                    if a > 0: r = r[::-1]                       # d3-geo: an outline winds clockwise
                    la = sum(y for _, y in r) / len(r)
                    area += abs(a) * 111.195 ** 2 * math.cos(math.radians(la)); polys.append([r])
            found = {f['properties'].get('name') for f in ne} & set(K['playas'])
            if found != set(K['playas']): problems.append('%s: Natural Earth has no salt pan named %s' % (K['id'], ', '.join(set(K['playas']) - found))); continue
            out.append({'id': K['id'], 'name': K['name'], 'stages': K['stages'], 'say': K['say'],
                        'levels': {'floor': {'area': round(area), 'drawn': round(area), 'geo': {'type': 'MultiPolygon', 'coordinates': polys}}}})
            print('%s: the floors of %s, %d km2' % (K['id'], ' and '.join(K['playas']), area))
            continue
        x0, x1, y0, y1 = K['tiles']
        E = np.vstack([np.hstack([tile(x, y, fetch) for x in range(x0, x1 + 1)]) for y in range(y0, y1 + 1)])
        H, W = E.shape; n = 256 * 2 ** Z
        lon = lambda px: (x0 * 256 + px) / n * 360 - 180
        lat = lambda py: math.degrees(math.atan(math.sinh(math.pi * (1 - 2 * (y0 * 256 + py) / n))))
        row = lambda la: int((1 - math.asinh(math.tan(math.radians(la))) / math.pi) / 2 * n - y0 * 256)
        col = lambda lo: int((lo + 180) / 360 * n - x0 * 256)
        pxa = (40075.016686 / n) ** 2 * np.cos(np.radians([lat(r + 0.5) for r in range(H)])) ** 2     # km2 of a pixel, by row
        seed = (row(K['seed'][0]), col(K['seed'][1]))
        if 'spill' in K['levels']:                      # the highest level that stays in the basin, to the metre
            lo, hi = K['spill_range']; _, e_lo = fill(E, seed, lo); _, e_hi = fill(E, seed, hi)
            if e_lo or not e_hi: problems.append('%s: the basin should spill between %d and %d m (at %d: %s, at %d: %s)' % (K['id'], lo, hi, lo, e_lo, hi, e_hi)); continue
            while hi - lo > 1:
                mid = (lo + hi) // 2
                if fill(E, seed, mid)[1]: hi = mid
                else: lo = mid
            K['levels'] = [lo if v == 'spill' else v for v in K['levels']]; K['stages'] = [[a, b, lo if v == 'spill' else v] for a, b, v in K['stages']]
            print('%s spills above %d m' % (K['id'], lo))
        levels = {}
        for lv in K['levels']:
            m, edge = fill(E, seed, lv)
            if edge: problems.append('%s at %d m spills out of the tiles' % (K['id'], lv)); continue
            area = float((m * pxa[:, None]).sum())          # the area is the lake's own, before the drawing is simplified below
            # what is drawn: arms narrower than about 5 km (flooded river valleys a pixel or two wide) are left out, as a map at this
            # scale would (unless the lake's own basins were joined by straits that narrow: 'open' 0), then only the water joined to the seed
            m = open_(m, K.get('open', 2)); m, _ = fill(np.where(m, -1e9, 1e9).astype(np.float32), seed, 0); drawn = float((m * pxa[:, None]).sum())
            rs, cs = np.nonzero(m); r0, r1, c0, c1 = rs.min(), rs.max(), cs.min(), cs.max()
            rings = []
            for ring in trace(m[r0:r1 + 1, c0:c1 + 1]):
                g = [(round(lon(c0 + x + 0.5), 3), round(lat(r0 + y + 0.5), 3)) for x, y in ring]
                g = simplify(g, 0.012)
                a2 = sum(g[i][0] * g[i - 1][1] - g[i - 1][0] * g[i][1] for i in range(len(g))) / 2   # signed, lon/lat with lat up
                if abs(a2) * 111 * 111 < 25: continue                                                   # islands and pools under ~25 km2
                rings.append((a2, g))
            big = max(rings, key=lambda r: abs(r[0]))[0]
            # d3-geo winds an outline the other way from a hole; checked with d3.geoArea (tools/source/assemble.mjs): an outline that
            # winds the wrong way holds the whole globe but the lake
            geo = [[list(p) for p in g] for a2, g in rings]
            if big < 0: geo = [r[::-1] for r in geo]
            for r in geo: r.append(r[0])
            levels[str(lv)] = {'area': round(area), 'drawn': round(drawn), 'depth': round(lv - float(E[m].min())), 'geo': {'type': 'Polygon', 'coordinates': geo}}
            print('%s at %d m: %d km2, deepest %d m below it, %d rings, %d points' % (K['id'], lv, area, lv - E[m].min(), len(geo), sum(len(r) for r in geo)))
        full = levels.get(str(K['levels'][0]))      # (the first level is the lake at its fullest)
        if full and not (K['area'][0] <= full['area'] <= K['area'][1]): problems.append('%s: %d km2 at %d m, outside the published %s' % (K['id'], full['area'], K['levels'][0], K['area']))
        if 'spills' in K:
            lo, hi = K['spills']; _, e1 = fill(E, seed, lo); _, e2 = fill(E, seed, hi)
            if e1 or not e2: problems.append('%s: the basin should overflow between %d and %d m (at %d: %s, at %d: %s)' % (K['id'], lo, hi, lo, e1, hi, e2))
        out.append({'id': K['id'], 'name': K['name'], 'stages': K['stages'], 'levels': levels, 'say': K['say'], **({'falling': K['falling']} if K.get('falling') else {})})
    if problems: sys.exit('PROBLEMS:\n  ' + '\n  '.join(problems))
    body = json.dumps(out, separators=(',', ':'))
    with open(OUT, 'w') as fo:
        fo.write('/* The great lakes of the past — GENERATED by tools/build_lakes.py, do not edit.\n'
                 '   Heights: Terrain Tiles (AWS Registry of Open Data; SRTM and other public-domain elevation models), zoom 7.\n'
                 '   Lake Mega-Chad: the land below its 325 m overflow joined to Lake Chad (Armitage et al. 2015; the method of Leblanc et al. 2006).\n'
                 '   The great lake of the Chotts: only the chott floors (Natural Earth salt pans), in the flood episodes Causse et al. 1989 and 2003 dated. */\n'
                 'const LAKES_PAST = ' + body + ';\n')
    print('wrote %s: %d KB' % (OUT, os.path.getsize(OUT) // 1024))


if __name__ == '__main__':
    main()
