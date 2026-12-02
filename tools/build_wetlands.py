#!/usr/bin/env python3
"""The world's great marshes, swamps, floodplains and deltas, for the map of recorded history (Evan, 1 Dec 2026: "many major rivers
and lakes and marshes and wetlands ... are missing"; "Get the databases too").

Source: the Global Lakes and Wetlands Database, version 2 (Lehner, Anand, Fluet-Chouinard and others 2025, Earth System Science
Data; CC BY 4.0), its combined classes at 15 arc-seconds (about 500 m): GLWD_v2_0_main_class.tif, the main class of each pixel,
from GLWD_v2_0_combined_classes_tif.zip (figshare), cached once in ~/.cache/before-us/glwd2/.

GLWD v2 shows "maximum extents of wetland ecosystems as a static map over the broad contemporary period of 1984–2020" (Lehner et al.
2025, sect. 1), from satellite images of flooding and a flood model among many other sources.

What is drawn as marsh, as printed atlases mark marsh and swamp: ground that is flooded — rivers' floodplains flooded for a season,
forested or open, and flooded forests; the wetlands at the edges of lakes; marshes that are regularly flooded; open tropical peat
swamps (the Everglades' sawgrass); mangroves, salt marsh, the great river deltas and the other wetlands of the coast. Ground that is
only waterlogged for a season (the Pantanal's grass, the Okavango's edges, the Llanos), short-lived wetlands of dry lands and the open
bogs of the north count half, and only where flooded ground is near. So do the open floodplains GLWD calls regularly flooded: they
cover the old floodplains of cities behind their embankments (38% of central Paris, a fifth of London, Moscow and Chicago), where no
marsh is left, and only a few percent of the great wetlands (the Sudd, the Inner Niger Delta, the Okavango, southern Iraq). Left out: open water (the map draws lakes and rivers itself),
the forested peat of the north and the tropics (most of the boreal forest; most of Borneo), salt pans (drawn from Natural Earth)
and rice paddies (made by people).

Each 0.05° cell (12 x 12 pixels) gets a score — the share of its land that is flooded, plus half the share that is only
seasonally wet — smoothed over its neighbours; cells of 0.4 or more, with at least 15% truly flooded ground, are marsh. Specks and
threads a cell wide are opened away, pieces under 16 cells (about 400 km² at the equator) dropped, and the rest traced (marching
squares) and simplified to about 3 km.

Writes tools/source/wetlands-data.js:
    WETLANDS_PACKED = "<varint: number of pieces; each: number of rings (outline, then its holes), each ring its points to 0.01°>"

    ~/.venvs/dino/bin/python -I tools/build_wetlands.py [path to GLWD_v2_0_main_class.tif]      (needs numpy and tifffile)
"""
import math, os, sys
from collections import deque
import numpy as np
import tifffile

HERE = os.path.dirname(os.path.abspath(__file__))
SRC = os.path.expanduser(sys.argv[1]) if len(sys.argv) > 1 else os.path.expanduser('~/.cache/before-us/glwd2/GLWD_v2_0_combined_classes/GLWD_v2_0_main_class.tif')
OUT = os.path.join(HERE, 'source', 'wetlands-data.js')
FULL = [8, 9, 10, 12, 13, 16, 17, 27, 28, 29, 30, 31]         # flooded: lacustrine, riverine flooded, palustrine flooded, open tropical peat, coast
HALF = [11, 14, 15, 18, 19, 21, 23]                           # open floodplain 'regularly flooded' (cities' too); only seasonally saturated; ephemeral; open northern peat
K, CELL, TOP = 12, 0.05, 84.0                                 # 12 pixels of 15" = 0.05°; the grid starts at 84° N, 180° W
SCORE, FLOODED, MIN_CELLS, TOL = 0.4, 0.15, 16, 0.03


def grid():
    a = tifffile.imread(SRC)
    if a.shape != (33600, 86400) or a.dtype != np.uint8: sys.exit('PROBLEMS: %s is %s %s, not GLWD v2\'s 15" class grid' % (SRC, a.shape, a.dtype))
    full, half = np.zeros(256, bool), np.zeros(256, bool); full[FULL] = True; half[HALF] = True
    H, W = a.shape[0] // K, a.shape[1] // K
    f, h, n = (np.zeros((H, W), np.float32) for _ in range(3))
    for i in range(0, H, 100):
        s = a[i * K:(i + 100) * K]
        f[i:i + 100] = full[s].reshape(-1, K, W, K).sum(axis=(1, 3), dtype=np.uint32)
        h[i:i + 100] = half[s].reshape(-1, K, W, K).sum(axis=(1, 3), dtype=np.uint32)
        n[i:i + 100] = (s != 255).reshape(-1, K, W, K).sum(axis=(1, 3), dtype=np.uint32)    # 255: the sea
    ok = n >= 0.2 * K * K
    f, h = np.where(ok, f / np.maximum(n, 1), 0), np.where(ok, h / np.maximum(n, 1), 0)
    blur = lambda x: sum(np.pad(x, 1, mode='edge')[1 + dy:H + 1 + dy, 1 + dx:W + 1 + dx] for dy in (-1, 0, 1) for dx in (-1, 0, 1)) / 9
    f, h = blur(f), blur(h)
    return (f + 0.5 * h >= SCORE) & (f >= FLOODED)


def open_(m, r):
    a = m.copy()
    for _ in range(r):
        b = a.copy(); b[1:] &= a[:-1]; b[:-1] &= a[1:]; b[:, 1:] &= a[:, :-1]; b[:, :-1] &= a[:, 1:]; a = b
    for _ in range(r):
        b = a.copy(); b[1:] |= a[:-1]; b[:-1] |= a[1:]; b[:, 1:] |= a[:, :-1]; b[:, :-1] |= a[:, 1:]; a = b & m
    return a


def big_pieces(m, minc):
    H, W = m.shape; seen = np.zeros_like(m); keep = np.zeros_like(m)
    for r0, c0 in zip(*np.nonzero(m)):
        if seen[r0, c0]: continue
        q = deque([(r0, c0)]); seen[r0, c0] = True; comp = []
        while q:
            r, c = q.popleft(); comp.append((r, c))
            for rr, cc in ((r + 1, c), (r - 1, c), (r, c + 1), (r, c - 1)):
                if 0 <= rr < H and 0 <= cc < W and m[rr, cc] and not seen[rr, cc]: seen[rr, cc] = True; q.append((rr, cc))
        if len(comp) >= minc:
            rr, cc = zip(*comp); keep[rr, cc] = True
    return keep


def trace(m):
    """Marching squares on cell centres (as tools/build_lakes.py), only where the mask changes: closed rings of (col, row)."""
    P = np.pad(m, 1).astype(np.uint8)
    k = 8 * P[:-1, :-1] + 4 * P[:-1, 1:] + 2 * P[1:, 1:] + P[1:, :-1]
    S = {1: [('B', 'L')], 2: [('R', 'B')], 3: [('R', 'L')], 4: [('T', 'R')], 5: [('T', 'L'), ('B', 'R')], 6: [('T', 'B')], 7: [('T', 'L')],
         8: [('L', 'T')], 9: [('B', 'T')], 10: [('L', 'B'), ('R', 'T')], 11: [('R', 'T')], 12: [('L', 'R')], 13: [('B', 'R')], 14: [('L', 'B')]}
    nxt = {}
    for r, c in zip(*np.nonzero((k != 0) & (k != 15))):
        E = {'T': (2 * c + 1, 2 * r), 'R': (2 * c + 2, 2 * r + 1), 'B': (2 * c + 1, 2 * r + 2), 'L': (2 * c, 2 * r + 1)}
        for a, b in S[int(k[r, c])]: nxt[E[a]] = E[b]
    rings, seen = [], set()
    for s in list(nxt):
        if s in seen: continue
        ring, p = [], s
        while p not in seen: seen.add(p); ring.append(p); p = nxt[p]
        if p == s and len(ring) >= 4: rings.append([((x - 2) / 2 + 0.5, (y - 2) / 2 + 0.5) for x, y in ring])
    return rings


def simplify(pts, tol):
    if len(pts) < 8: return pts
    def dp(line):
        keep, stack = [False] * len(line), [(0, len(line) - 1)]; keep[0] = keep[-1] = True
        while stack:
            a, b = stack.pop(); (x0, y0), (x1, y1) = line[a], line[b]; dx, dy = x1 - x0, y1 - y0; L = math.hypot(dx, dy) or 1e-12; best, bi = -1, -1
            for i in range(a + 1, b):
                d = abs(dy * (line[i][0] - x0) - dx * (line[i][1] - y0)) / L
                if d > best: best, bi = d, i
            if best > tol: keep[bi] = True; stack += [(a, bi), (bi, b)]
        return [p for p, kk in zip(line, keep) if kk]
    far = max(range(len(pts)), key=lambda i: (pts[i][0] - pts[0][0]) ** 2 + (pts[i][1] - pts[0][1]) ** 2)
    return dp(pts[:far + 1])[:-1] + dp(pts[far:] + [pts[0]])[:-1]


area = lambda r: sum(r[i][0] * r[i - 1][1] - r[i - 1][0] * r[i][1] for i in range(len(r))) / 2
def inside(pt, ring):
    x, y = pt; c = False
    for i in range(len(ring)):
        (x0, y0), (x1, y1) = ring[i - 1], ring[i]
        if (y0 > y) != (y1 > y) and x < x0 + (y - y0) * (x1 - x0) / (y1 - y0): c = not c
    return c


A64 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_'
buf = []
def u(n):
    while True:
        c = n & 31; n >>= 5
        buf.append(A64[c | (32 if n else 0)])
        if not n: break
def sz(n): u(-n * 2 - 1 if n < 0 else n * 2)
def put(ring):
    pts = []
    for x, y in ring:
        q = (round(x * 100), round(y * 100))
        if not pts or q != pts[-1]: pts.append(q)
    if len(pts) > 1 and pts[0] == pts[-1]: pts.pop()
    u(len(pts)); px = py = 0
    for x, y in pts: sz(x - px); sz(y - py); px, py = x, y
    return len(pts)


def main():
    m = big_pieces(open_(grid(), 1), MIN_CELLS)
    cells = int(m.sum())
    lonlat = lambda x, y: (max(-179.99, min(179.99, -180 + (x + 0.5) * CELL)), TOP - (y + 0.5) * CELL)
    rings = []
    for ring in trace(m):
        g = simplify([lonlat(x, y) for x, y in ring], TOL)
        if len(g) >= 4: rings.append((area(g), g))
    outer_sign = 1 if max(rings, key=lambda r: abs(r[0]))[0] > 0 else -1          # the biggest ring is an outline, not a hole
    outers = [g for a, g in rings if a * outer_sign > 0 and abs(a) >= 0.01]        # (~120 km² and more, near the equator)
    holes = [g for a, g in rings if a * outer_sign < 0 and abs(a) >= 0.006]
    box = lambda g: (min(p[0] for p in g), min(p[1] for p in g), max(p[0] for p in g), max(p[1] for p in g))
    ob = [box(g) for g in outers]; polys = [[g] for g in outers]; lost = 0
    for h in holes:
        x, y = h[0]
        home = next((i for i, (b, g) in enumerate(zip(ob, outers)) if b[0] <= x <= b[2] and b[1] <= y <= b[3] and inside((x, y), g)), None)
        if home is None: lost += 1; continue
        polys[home].append(h)
    u(len(polys)); npts = 0
    for p in polys:
        u(len(p))
        for r in p: npts += put(r)
    if len(polys) < 800 or cells < 100000: sys.exit('PROBLEMS: only %d pieces from %d cells' % (len(polys), cells))
    open(OUT, 'w').write('/* The world\'s great marshes, swamps, floodplains and deltas — GENERATED by tools/build_wetlands.py from the Global Lakes\n'
                         '   and Wetlands Database v2 (Lehner et al. 2025, ESSD; CC BY 4.0). %d pieces (%d holes), %d points; packed, decoded by the map engine. */\n'
                         % (len(polys), sum(len(p) - 1 for p in polys), npts) + 'const WETLANDS_PACKED = "' + ''.join(buf) + '";\n')
    print('%d marsh cells of 0.05° -> %d pieces, %d holes (%d without an outline, left out), %d points, %d KB' % (cells, len(polys), sum(len(p) - 1 for p in polys), lost, npts, os.path.getsize(OUT) // 1024))


if __name__ == '__main__':
    main()
