#!/usr/bin/env python3
"""The great cities of the last 5,700 years, with how many people lived in them (Evan, 1 Dec 2026: "last 5000 years back into
recorded history we should have events, walls, roads, trade routes, major centers").

Source: Reba, Reitsma & Seto (2016), "Spatializing 6,000 years of global urbanization from 3700 BC to AD 2000", Scientific Data 3,
160034 — the city population estimates of Tertius Chandler (1987, Four Thousand Years of Urban Growth) and George Modelski (2003,
World Cities: -3000 to 2000), each city geocoded with a mark of how sure its place is (1 sure, 2 fairly sure, 3 unsure). CC BY 4.0,
figshare 10.6084/m9.figshare.2059494 (chandlerV2.csv) and 2059497 (modelskiAncientV2.csv), cached once in ~/.cache/before-us/cities/.
Modelski's modern table (AD 2000) is left out: some of its figures are plainly wrong (Montevideo at 13 million).

A city found in both tables within 25 km is one city with two series of estimates; the page shows both when they differ. Cities
never among the 400 biggest of their moment (the most the map draws) are left out.

A few names are mended (misspellings in the tables; Xi’an, Ho Chi Minh City) and two entries for one city under one name are
joined. The most famous cities that were called something else then carry their old names with the years of each (THEN), so the
map says Constantinople in 900, not Istanbul; only renamings that are plain history are listed.

Writes tools/source/cities-data.js:
    CITIES_PAST = [[name, lat, lon, sure (1-3), chandler [year, people, ...], modelski [year, people, ...], then [[from, to, name]]?]]
    (years negative BCE; people in thousands; 'then' only where the city had another name)

    python3 -I tools/build_cities.py [~/.cache/before-us/cities]
"""
import csv, io, json, math, os, sys

HERE = os.path.dirname(os.path.abspath(__file__))
SRC = os.path.expanduser(sys.argv[1]) if len(sys.argv) > 1 else os.path.expanduser('~/.cache/before-us/cities')
OUT = os.path.join(HERE, 'source', 'cities-data.js')


def load(f):
    rows = list(csv.reader(io.StringIO(open(os.path.join(SRC, f), 'rb').read().decode('latin-1'))))
    h, out = rows[0], []
    assert h[:6] == ['City', 'OtherName', 'Country', 'Latitude', 'Longitude', 'Certainty'], h[:6]
    years = [(i, (-1 if c.startswith('BC_') else 1) * int(c[3:])) for i, c in enumerate(h) if c[:3] in ('BC_', 'AD_')]
    for r in rows[1:]:
        try: lat, lon = float(r[3]), float(r[4])
        except ValueError: continue
        series = [(y, float(r[i])) for i, y in years if r[i].strip() and float(r[i]) > 0]   # a 0 is a gap in the table (Aleppo 1300, Tbilisi 1100), not an empty city
        if series: out.append({'name': r[0].strip(), 'lat': lat, 'lon': lon, 'sure': int(r[5] or 3), 's': sorted(series)})
    return out


FIX = {'Beruit': 'Beirut', 'Japalpur': 'Jabalpur', 'Perspolis': 'Persepolis', 'Qum': 'Qom', 'Xian': 'Xi’an', 'Ho Chi Minh': 'Ho Chi Minh City',
       'Madras': 'Chennai', 'Calcutta': 'Kolkata', 'Konigsberg': 'Kaliningrad'}
NEVER, NOW = -99999, 99999
THEN = {'Istanbul': [[NEVER, 330, 'Byzantium'], [330, 1453, 'Constantinople']], 'Mexico City': [[NEVER, 1521, 'Tenochtitlan']],
        'Patna': [[NEVER, 600, 'Pataliputra']], 'Xi’an': [[NEVER, 904, 'Chang’an']], 'Tokyo': [[NEVER, 1868, 'Edo']],
        'Beijing': [[1267, 1368, 'Khanbaliq']], 'Jakarta': [[1619, 1942, 'Batavia']], 'Mumbai': [[NEVER, 1995, 'Bombay']],
        'Chennai': [[NEVER, 1996, 'Madras']], 'Kolkata': [[NEVER, 2001, 'Calcutta']], 'Kaliningrad': [[NEVER, 1946, 'Königsberg']],
        'Saint Petersburg': [[1914, 1924, 'Petrograd'], [1924, 1991, 'Leningrad']], 'Volgograd': [[NEVER, 1925, 'Tsaritsyn'], [1925, 1961, 'Stalingrad']],
        'Ho Chi Minh City': [[NEVER, 1976, 'Saigon']], 'Kinshasa': [[1881, 1966, 'Léopoldville']], 'Oslo': [[1624, 1877, 'Christiania'], [1877, 1925, 'Kristiania']]}
km = lambda a, b: 6371 * math.acos(max(-1, min(1, math.sin(math.radians(a['lat'])) * math.sin(math.radians(b['lat'])) + math.cos(math.radians(a['lat'])) * math.cos(math.radians(b['lat'])) * math.cos(math.radians(a['lon'] - b['lon'])))))
C, M = load('chandlerV2.csv'), load('modelskiAncientV2.csv')
cities = [{**c, 'c': c['s'], 'm': []} for c in C]
joined = 0
for m in M:
    near = min(cities, key=lambda c: km(c, m))
    if km(near, m) < 25: near['m'] = m['s']; joined += 1
    else: cities.append({**m, 'c': [], 'm': m['s']})
extra = len(cities) - len(C)
for c in cities: c['name'] = FIX.get(c['name'], c['name'])
merged = []
for c in cities:                                  # one city twice under one name (Qom, Brasov, Gwalior): one entry, the first one's figures first
    twin = next((d for d in merged if d['name'] == c['name'] and km(c, d) < 25), None)
    if not twin: merged.append(c); continue
    for k in 'cm': twin[k] = sorted(dict(c[k] + twin[k]).items())
cities = merged
num = lambda x: int(x) if x == int(x) else x                       # (43, not 43.0)
flat = lambda s: [v for y, p in s for v in (y, num(round(p / 1000, 1)))]
out = [[c['name'], round(c['lat'], 3), round(c['lon'], 3), c['sure'], flat(c['c']), flat(c['m'])] + ([THEN[c['name']]] if c['name'] in THEN else [])
       for c in cities if max(p for _, p in c['c'] + c['m']) >= 20000]
# The map draws at most the 400 biggest cities of a moment (tools/source/engine.js, the great cities: K), each with the people cityAt()
# gives it there — a straight line between two of its counts no more than 500 years apart, or one count within 50 years (10 from
# 1800), the two tables' figures joined by their geometric mean. A city never among the 400 at any count's year or any tenth year
# would never be drawn: it is left out. (Change both together.)
def at(ser, Y):
    for i in range(0, len(ser) - 2, 2):
        if ser[i] <= Y <= ser[i + 2] and ser[i + 2] - ser[i] <= 500: return (ser[i + 1] + (ser[i + 3] - ser[i + 1]) * (Y - ser[i]) / ((ser[i + 2] - ser[i]) or 1)) * 1000
    for i in range(0, len(ser), 2):
        if abs(ser[i] - Y) <= (50 if Y < 1800 else 10): return ser[i + 1] * 1000
    return None
best = [10 ** 9] * len(out)
for Y in sorted({y for o in out for ser in (o[4], o[5]) for y in ser[0::2]} | set(range(-3700, 1976, 10))):
    now = []
    for i, o in enumerate(out):
        v = [x for x in (at(o[4], Y), at(o[5], Y)) if x and x > 0]
        if v:
            pop = math.exp(sum(math.log(x) for x in v) / len(v))
            if pop >= 20000: now.append((pop, i))
    now.sort(reverse=True)
    for r, (pop, i) in enumerate(now[:400]): best[i] = min(best[i], r)
never = len(out) - sum(1 for b in best if b < 400)
out = [o for o, b in zip(out, best) if b < 400]
missing = set(THEN) - {c[0] for c in out}
if missing: sys.exit('PROBLEMS: old names for cities not in the tables: ' + ', '.join(sorted(missing)))
open(OUT, 'w').write('/* The great cities of the last 5,700 years — GENERATED by tools/build_cities.py from Reba, Reitsma & Seto (2016), Scientific Data:\n'
                     '   the estimates of Chandler (1987) and Modelski (2003), geocoded; CC BY 4.0. [name, lat, lon, how sure its place is (1-3),\n'
                     '   Chandler [year, thousands of people, ...], Modelski [...], its old names [[from year, to year, name]] where it had them]. */\n'
                     'const CITIES_PAST = ' + json.dumps(out, ensure_ascii=False, separators=(',', ':')) + ';\n')
print('%d cities drawn at some moment (of %d in Chandler, %d more in Modelski, %d in both; %d joined as one; %d never among the 400 biggest of their moment, left out), %d KB'
      % (len(out), len(C), extra, joined, len(C) + extra - len(cities), never, os.path.getsize(OUT) // 1024))
