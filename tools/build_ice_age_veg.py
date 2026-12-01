#!/usr/bin/env python3
"""The vegetation of the world at the peak of the last ice age, from Ray & Adams (2001) (Evan, 1 Dec 2026: forests and plains missing
from the map's past).

Source: N. Ray and J. M. Adams (2001), "A GIS-based vegetation map of the world at the Last Glacial Maximum (25,000-15,000 BP)",
Internet Archaeology 11; the GIS files as archived by the World Data Center for Paleoclimatology (NOAA NCEI, free to use with the
citation): https://www.ncei.noaa.gov/pub/data/paleo/contributions_by_author/ray2001/shapezip/world_cont_shp.zip, cached once in
~/.cache/before-us/ray2001/. Its authors call it a preliminary, broad-scale map, drawn from the literature on each region. Classes as
its legend (lgm_veg.txt): 25 open water and 26 ice are left out (the map draws its own lakes and ice sheets).

Writes tools/source/icevegetation-data.js:
    ICE_VEG = { classes: [[code, name, "rrggbb"]], packed: "<varint rings: class, then points to 0.01 deg>" }
The page washes the land with it from 25,000 to 15,000 years ago (engine.js iceVeg), fading in and out over a thousand years.

    python3 -I tools/build_ice_age_veg.py [path to world_cont_shp.zip]
"""
import io, json, math, os, struct, sys, zipfile

HERE = os.path.dirname(os.path.abspath(__file__))
SRC = os.path.expanduser(sys.argv[1]) if len(sys.argv) > 1 else os.path.expanduser('~/.cache/before-us/ray2001/world_cont_shp.zip')
OUT = os.path.join(HERE, 'source', 'icevegetation-data.js')
# colours in the atlas's landscape family (engine.js COVER): forests green, woodland olive, grass and steppe straw, deserts sand, tundra grey-green
COL = {1: '3d7a45', 2: '6c9a4e', 3: '8fae5a', 4: 'b4b46a', 5: 'd6c58a', 6: 'bdbc6c', 7: 'ead9a6', 8: 'b0b35e', 9: '4f8a57', 10: '3f7350',
       11: '7f9c72', 12: 'a9aa72', 13: 'b9bfa4', 14: 'c8c497', 15: 'd9d8cf', 16: 'e2d3a3', 17: 'd6c993', 18: 'a3ad74', 19: '8c9a6c',
       20: 'c2c4ad', 21: '9fae84', 22: 'cfc58c', 23: 'bfbf80', 24: '5f7f5c'}


def read_dbf(b):
    n, hl, rl = struct.unpack('<IHH', b[4:12]); fields, pos = [], 32
    while b[pos] != 0x0D:
        name = b[pos:pos + 11].split(b'\0')[0].decode('latin-1'); ln = b[pos + 16]; fields.append((name, ln)); pos += 32
    rows = []
    for i in range(n):
        r = b[hl + i * rl + 1: hl + (i + 1) * rl]; o = 0; d = {}
        for name, ln in fields: d[name] = r[o:o + ln].decode('latin-1').strip(); o += ln
        rows.append(d)
    return fields, rows


def read_shp(b):
    pos, out = 100, []
    while pos < len(b):
        num, clen = struct.unpack('>ii', b[pos:pos + 8]); rec = b[pos + 8: pos + 8 + clen * 2]; pos += 8 + clen * 2
        st = struct.unpack('<i', rec[:4])[0]
        if st not in (5, 15, 25): out.append([]); continue
        np_, npt = struct.unpack('<ii', rec[36:44]); parts = list(struct.unpack('<%di' % np_, rec[44:44 + 4 * np_])) + [npt]
        pts = struct.unpack('<%dd' % (2 * npt), rec[44 + 4 * np_: 44 + 4 * np_ + 16 * npt])
        out.append([[(pts[2 * k], pts[2 * k + 1]) for k in range(parts[j], parts[j + 1])] for j in range(np_)])
    return out


def dp(line, tol):
    if len(line) < 3: return line
    keep, stack = [False] * len(line), [(0, len(line) - 1)]; keep[0] = keep[-1] = True
    while stack:
        a, b = stack.pop(); (x0, y0), (x1, y1) = line[a], line[b]; dx, dy = x1 - x0, y1 - y0; L = math.hypot(dx, dy) or 1e-12; best, bi = -1, -1
        for i in range(a + 1, b):
            d = abs(dy * (line[i][0] - x0) - dx * (line[i][1] - y0)) / L
            if d > best: best, bi = d, i
        if best > tol: keep[bi] = True; stack += [(a, bi), (bi, b)]
    return [p for p, k in zip(line, keep) if k]
area = lambda r: sum(r[i][0] * r[i - 1][1] - r[i - 1][0] * r[i][1] for i in range(len(r))) / 2


A = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_'
buf = []
def u(n):
    while True:
        c = n & 31; n >>= 5
        buf.append(A[c | (32 if n else 0)])
        if not n: break
def sz(n): u(-n * 2 - 1 if n < 0 else n * 2)


z = zipfile.ZipFile(SRC); names = {os.path.basename(n): n for n in z.namelist()}
fields, rows = read_dbf(z.read(names['world_cont.dbf'])); shapes = read_shp(z.read(names['world_cont.shp']))
legend = {}
for line in z.read(names['lgm_veg.txt']).decode('latin-1').splitlines():
    p = line.strip().split(None, 1)
    if len(p) == 2 and p[0].isdigit(): legend[int(p[0])] = p[1].strip()
key = next(f for f, _ in fields if f.upper() in ('VEG_ID', 'VEG', 'VEGETATION', 'CODE', 'LGM_VEG', 'GRIDCODE', 'VALUE'))
rings, used, npts = [], {}, 0
for d, parts in zip(rows, shapes):
    try: code = int(float(d[key]))
    except ValueError: continue
    if code not in COL: continue
    for r in parts:
        g = dp(r[:-1] if r and r[0] == r[-1] else r, 0.04)
        if len(g) >= 4 and abs(area(g)) > 0.05: rings.append((code, g)); used[code] = used.get(code, 0) + 1
u(len(rings))
for code, g in rings:
    u(code); pts = []
    for x, y in g:
        q = (round((x - 360 if x > 180 else x) * 100), round(y * 100))    # (the file runs the Americas on past 180°)
        if not pts or q != pts[-1]: pts.append(q)
    u(len(pts)); px = py = 0; npts += len(pts)
    for x, y in pts: sz(x - px); sz(y - py); px, py = x, y
classes = [[c, legend.get(c, str(c)), COL[c]] for c in sorted(used)]
if len(rings) < 200 or len(used) < 15: sys.exit('PROBLEMS: only %d rings in %d classes (field %s)' % (len(rings), len(used), key))
open(OUT, 'w').write('/* The world\'s vegetation at the peak of the last ice age — GENERATED by tools/build_ice_age_veg.py from Ray & Adams (2001), as\n'
                     '   archived by the World Data Center for Paleoclimatology (NOAA NCEI). %d rings, %d points, %d classes; packed. */\n' % (len(rings), npts, len(used)) +
                     'const ICE_VEG = ' + json.dumps({'classes': classes, 'packed': ''.join(buf)}, ensure_ascii=False, separators=(',', ':')) + ';\n')
print('field %s: %d rings, %d points, %d classes; %d KB' % (key, len(rings), npts, len(used), os.path.getsize(OUT) // 1024))
