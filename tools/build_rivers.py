#!/usr/bin/env python3
"""Today's rivers, lakes, salt pans and marshes, and the names of the land's great regions, for the map of the last 12,000 years
(Evan, 1 Dec 2026: "seems like many major rivers and lakes and marshes and wetlands and forests and plains are missing").

Source: Natural Earth 1:10m (public domain), from github.com/nvkelso/natural-earth-vector/geojson, cached once in
~/.cache/before-us/ne10/ (a generic User-Agent, no personal details):
    ne_10m_rivers_lake_centerlines   rivers, ranked by size (scalerank 0 = greatest)
    ne_10m_lakes                     lakes
    ne_10m_playas                    salt pans and dry lake beds (the Chotts of Tunisia and Algeria, Etosha, Uyuni, Lop Nur ...)
    ne_10m_geography_regions_polys   named physical regions: the deltas and wetlands drawn as marsh, and the names of ranges,
                                     plains, steppes, lowlands, basins, deserts and plateaus. Natural Earth says their edges are
                                     only roughly placed (good to about 1:50m), so the map calls them a sketch.
Natural Earth has only a few wetlands (the Sundarbans, the Pantanal, Entre Ríos; the Sudd, filed as a region). The Okavango, the
Inner Niger Delta, the Everglades and the Mesopotamian marshes need the Global Lakes and Wetlands Database (v2, CC BY 4.0, 925 MB).

Writes
    tools/source/rivers-data.js   RIVERS_PACKED: lines (rank, points), then lakes, salt pans and marshes (rings), packed in the same
                                  varint scheme as the other layers, to about 1 km (tools/build_shelf_rivers.py reads its lines)
    tools/source/regions-data.js  PHYS_NAMES: [[name, lon, lat, kind, rank]] — kind: r range, p plain/steppe/lowland/basin/tundra,
                                  d desert, h plateau, w wetland, a delta, s salt pan; rank 1 (greatest) to 5

    python3 -I tools/build_rivers.py [~/.cache/before-us/ne10] [tools/source]
"""
import json, math, os, sys

HERE = os.path.dirname(os.path.abspath(__file__))
SRC = os.path.expanduser(sys.argv[1]) if len(sys.argv) > 1 else os.path.expanduser('~/.cache/before-us/ne10')
OUT = sys.argv[2] if len(sys.argv) > 2 else os.path.join(HERE, 'source')
A = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_'
load = lambda n: json.load(open(os.path.join(SRC, n + '.geojson')))['features']
buf = []
def u(n):
    while True:
        c = n & 31; n >>= 5
        buf.append(A[c | (32 if n else 0)])
        if not n: break
def sz(n): u(-n * 2 - 1 if n < 0 else n * 2)
def put(coords):
    pts = []
    for x, y in coords:
        q = (round(x * 100), round(y * 100))      # hundredths of a degree, about 1 km
        if not pts or q != pts[-1]: pts.append(q)
    u(len(pts)); px = py = 0
    for x, y in pts: sz(x - px); sz(y - py); px, py = x, y
    return len(pts)


def dp(line, tol):
    """Douglas-Peucker on an open line."""
    if len(line) < 3: return line
    keep, stack = [False] * len(line), [(0, len(line) - 1)]; keep[0] = keep[-1] = True
    while stack:
        a, b = stack.pop(); (x0, y0), (x1, y1) = line[a], line[b]; dx, dy = x1 - x0, y1 - y0; L = math.hypot(dx, dy) or 1e-12; best, bi = -1, -1
        for i in range(a + 1, b):
            d = abs(dy * (line[i][0] - x0) - dx * (line[i][1] - y0)) / L
            if d > best: best, bi = d, i
        if best > tol: keep[bi] = True; stack += [(a, bi), (bi, b)]
    return [p for p, k in zip(line, keep) if k]
def ring_dp(r, tol):
    if len(r) > 1 and r[0] == r[-1]: r = r[:-1]
    if len(r) < 8: return r
    far = max(range(len(r)), key=lambda i: (r[i][0] - r[0][0]) ** 2 + (r[i][1] - r[0][1]) ** 2)
    return dp(r[:far + 1], tol)[:-1] + dp(r[far:] + [r[0]], tol)[:-1]
area = lambda r: sum(r[i][0] * r[i - 1][1] - r[i - 1][0] * r[i][1] for i in range(len(r))) / 2   # lon/lat, signed
length = lambda l: sum(math.hypot(l[i][0] - l[i - 1][0], l[i][1] - l[i - 1][1]) for i in range(1, len(l)))
def outers(geom):
    """The outer rings of a Polygon or MultiPolygon (islands in lakes are left out: the lake is drawn whole)."""
    polys = [geom['coordinates']] if geom['type'] == 'Polygon' else geom['coordinates'] if geom['type'] == 'MultiPolygon' else []
    return [p[0] for p in polys if p]
def lines_of(geom):
    return [geom['coordinates']] if geom['type'] == 'LineString' else geom['coordinates'] if geom['type'] == 'MultiLineString' else []
def ccw(r):                                       # the winding the engine's decoder expects before it checks with d3 (outline: clockwise)
    return r if area(r) < 0 else r[::-1]


lines = []
for f in load('ne_10m_rivers_lake_centerlines'):
    p = f['properties']; rank = p.get('scalerank'); rank = 99 if rank is None else int(rank)
    if p.get('featurecla') != 'River' or rank > 8: continue           # lake centrelines run through lakes: the lakes are drawn
    for part in lines_of(f['geometry']):
        g = dp([tuple(c[:2]) for c in part], 0.01 if rank <= 4 else 0.015)
        if length(g) > (0.25 if rank <= 6 else 0.5): lines.append((rank, g))
lakes = []
for f in load('ne_10m_lakes'):
    p = f['properties']; rank = p.get('scalerank'); rank = 99 if rank is None else int(rank)
    if rank > 7: continue
    for r in outers(f['geometry']):
        g = ring_dp([tuple(c[:2]) for c in r], 0.01)
        if len(g) >= 4 and abs(area(g)) > 0.01: lakes.append(ccw(g))
playas, pnames = [], {}
for f in load('ne_10m_playas'):
    p = f['properties']; rings = [[tuple(c[:2]) for c in r] for r in outers(f['geometry'])]
    for r in rings:
        g = ring_dp(r, 0.01)
        if len(g) >= 4 and abs(area(g)) > 0.005: playas.append(ccw(g))
    n = (p.get('name') or '').strip()
    if n and rings:                                     # one name per salt pan, at its biggest part
        big = max(rings, key=lambda r: abs(area(r))); rank = int(p.get('scalerank') or 9)
        if n not in pnames or abs(area(big)) > pnames[n][0]: pnames[n] = (abs(area(big)), big, 2 if rank <= 1 else 3 if rank <= 3 else 4 if rank <= 5 else 5)

# the named regions: marsh for wetlands and deltas; names for the rest
KIND = {'Range/mtn': 'r', 'Plain': 'p', 'Lowland': 'p', 'Basin': 'p', 'Tundra': 'p', 'Depression': 'p', 'Desert': 'd', 'Geoarea': 'd',
        'Plateau': 'h', 'Wetlands': 'w', 'Delta': 'a'}
MAXRANK = {'r': 3, 'p': 4, 'd': 4, 'h': 3, 'w': 5, 'a': 4}
WET = {'Sudd'}                                    # a wetland Natural Earth files as a region
SKIP = {'Alaska', 'Siberia', 'Punjab', 'Anatolia', 'Mesopotamia', 'Patagonia', 'Canadian Shield'}   # countries of the mind, not landscapes
FIX = {'Niger Delta': 'Niger Delta', 'Ahag': 'Ahaggar Mountains', 'Knud Ramussen Land': 'Knud Rasmussen Land', 'Nullabor Plain': 'Nullarbor Plain', 'Desierto De Atacama': 'Atacama Desert', 'Chaîne Annamitique': 'Annamite Range', 'Karakoram Ra.': 'Karakoram Range',
       'Caucasus Mts.': 'Caucasus Mountains', 'Appalachian Mts.': 'Appalachian Mountains', 'Les Laurentides': 'Laurentian Highlands'}
def nice(p):
    n = p.get('NAME_EN') or p.get('NAME') or ''
    if p.get('NAME') == 'Niger Delta': n = 'Niger Delta'           # (its English name in the file is a town's)
    if n.isupper(): n = ' '.join(w.capitalize() if not w.startswith('(') else w for w in n.lower().split())
    return FIX.get(n, n).replace('’', '’')
def centroid(r):
    a = cx = cy = 0
    for i in range(len(r)):
        x0, y0 = r[i - 1]; x1, y1 = r[i]; k = x0 * y1 - x1 * y0; a += k; cx += (x0 + x1) * k; cy += (y0 + y1) * k
    return (cx / (3 * a), cy / (3 * a)) if a else r[0]
marsh, names = [], []
for f in load('ne_10m_geography_regions_polys'):
    p = f['properties']; k = KIND.get(p.get('FEATURECLA')); rank = int(p.get('SCALERANK') or 9); n = nice(p)
    if n in WET: k = 'w'
    if not k or n in SKIP or rank > MAXRANK[k] or p.get('REGION') == 'Antarctica': continue
    rings = [[tuple(c[:2]) for c in r] for r in outers(f['geometry'])]
    if not rings: continue
    big = max(rings, key=lambda r: abs(area(r)))
    if k in 'wa':
        for r in rings:
            g = ring_dp(r, 0.01)
            if len(g) >= 4 and abs(area(g)) > 0.01: marsh.append(ccw(g))
    x, y = centroid(big[:-1] if big[0] == big[-1] else big)
    names.append([n, round(x, 2), round(y, 2), k, max(1, rank - (1 if k in 'wa' else 0))])

for n, (_, big, rank) in pnames.items():
    x, y = centroid(big[:-1] if big[0] == big[-1] else big)
    names.append([n, round(x, 2), round(y, 2), 's', rank])
lines.sort(key=lambda r: r[0])
u(len(lines)); npts = 0
for rank, cs in lines: u(rank); npts += put(cs)
for group in (lakes, playas, marsh):
    u(len(group))
    for ring in group: npts += put(ring)
js = ('/* Today\'s rivers, lakes, salt pans and marshes — GENERATED by tools/build_rivers.py from Natural Earth 1:10m (public domain). '
      f'{len(lines)} river lines, {len(lakes)} lakes, {len(playas)} salt pans, {len(marsh)} marshes, {npts} points; packed, decoded by the map engine. */\n'
      'const RIVERS_PACKED = "' + ''.join(buf) + '";\n')
open(os.path.join(OUT, 'rivers-data.js'), 'w').write(js)
names.sort(key=lambda n: (n[4], n[0]))
open(os.path.join(OUT, 'regions-data.js'), 'w').write(
    '/* The names of the land\'s great regions — GENERATED by tools/build_rivers.py from Natural Earth 1:10m physical regions (public domain).\n'
    '   [name, lon, lat, kind (r range, p plain, d desert, h plateau, w wetland, a delta, s salt pan), rank 1 greatest]; places roughly as Natural Earth gives them. */\n'
    'const PHYS_NAMES = ' + json.dumps(names, ensure_ascii=False, separators=(',', ':')) + ';\n')
print(f'{len(lines)} rivers, {len(lakes)} lakes, {len(playas)} salt pans, {len(marsh)} marshes, {npts} points, {len(js) // 1024} KB; {len(names)} names', file=sys.stderr)
