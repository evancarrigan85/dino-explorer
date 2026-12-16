# The geography eval's measures (geo.mjs writes the pictures and the probes; this reads them). Prints one JSON object.
# Colours are measured in CIELAB (D65), as the look eval does; ΔE is CIE76.
import json, sys
import numpy as np
from PIL import Image

def lab(img):
    a = np.asarray(img.convert('RGB'), dtype=np.float64) / 255.0
    a = np.where(a <= 0.04045, a / 12.92, ((a + 0.055) / 1.055) ** 2.4)
    M = np.array([[0.4124, 0.3576, 0.1805], [0.2126, 0.7152, 0.0722], [0.0193, 0.1192, 0.9505]])
    xyz = a @ M.T / np.array([0.95047, 1.0, 1.08883])
    f = np.where(xyz > 0.008856, np.cbrt(xyz), 7.787 * xyz + 16 / 116)
    return np.stack([116 * f[..., 1] - 16, 500 * (f[..., 0] - f[..., 1]), 200 * (f[..., 1] - f[..., 2])], -1)

_cache = {}
def L(path):
    if path not in _cache: _cache[path] = lab(Image.open(path))
    return _cache[path]

def at(img, x, y, r=2):
    """the mean colour (L*, a*, b*) of a (2r+1)² window round a point of the page"""
    h, w = img.shape[:2]; x, y = int(round(x)), int(round(y))
    if x < r or y < r or x >= w - r or y >= h - r: return None
    return img[y - r:y + r + 1, x - r:x + r + 1].reshape(-1, 3).mean(0)

def texture(img, x, y, r=4):
    """local contrast: the spread of L* in a (2r+1)² window"""
    h, w = img.shape[:2]; x, y = int(round(x)), int(round(y))
    if x < r or y < r or x >= w - r or y >= h - r: return None
    return float(img[y - r:y + r + 1, x - r:x + r + 1, 0].std())

WORD = {'s': 'sea', 'l': 'land', 'r': 'reached'}
man = json.load(open(sys.argv[1])); C = man['cases']; R = {'facts': [], 'coast': [], 'relief': [], 'layers': [], 'lakes': [], 'ice': [], 'names': []}

# facts: what the globe draws at each of the fact's places (only places facing the reader count)
for c in C.values():
    if c['kind'] != 'fact': continue
    f, pts = c['fact'], [p for p in c['pts'] if p.get('on')]
    drawn = [p['drawn'] for p in pts]; eng = [p['sea'] for p in pts]
    R['facts'].append({'id': f['id'], 'what': f['what'], 'expect': f['expect'], 'n': len(pts), 'drawn': drawn, 'engine': eng,
        # (drawn: 's' sea, 'l' land, 'r' the land the sea covered at times, the atlas map's ripples)
        'drawnOk': len(pts) > 0 and all(WORD.get(d) in f['expect'] for d in drawn),
        'agree': len(pts) > 0 and all(WORD.get(d) == e for d, e in zip(drawn, eng)),
        'engineOk': len(pts) > 0 and all(e in f['expect'] for e in eng),
        'reached': sum(e == 'reached' for e in eng)})

# coast: every grid point that faces the reader, away from the coast (its four neighbours 3° away agree), drawn as the engine has it
for c in C.values():
    if c['kind'] != 'coast': continue
    truth, kind = {}, {}
    for p in c['pts']:
        if p['drawn'] == '-': continue
        if p.get('sea') == 'none': continue                                                          # (no map there then: today's ocean floor, not yet made)
        if p.get('sea') is not None: truth[(p['lat'], p['lon'])] = p['sea'] in ('land', 'reached'); kind[(p['lat'], p['lon'])] = p['sea']   # (the maps of the time, as the atlas map draws them)
        elif p.get('given') is not None: truth[(p['lat'], p['lon'])] = p['given'] >= 0.5          # (the coast the globe was given)
    n = ok = landAsSea = seaAsLand = 0; img = L(c['png']); tex = {'high': [], 'low': []}; rq = {'reached': [0, 0], 'land': [0, 0]}
    for p in c['pts']:
        k = (p['lat'], p['lon'])
        if k not in truth or p['drawn'] == '-': continue
        nb = [truth.get((p['lat'] + a, ((p['lon'] + b + 180) % 360) - 180)) for a, b in ((3, 0), (-3, 0), (0, 3), (0, -3))]
        if any(v is None or v != truth[k] for v in nb): continue
        n += 1; d = p['drawn'] in ('l', 'r')
        if d == truth[k]: ok += 1
        # (the sea at times, where the engine and its four neighbours agree: drawn with the ripples where the engine says reached, and not on its dry land)
        if kind.get(k) in rq and all(kind.get((p['lat'] + a, ((p['lon'] + b + 180) % 360) - 180)) == kind[k] for a, b in ((3, 0), (-3, 0), (0, 3), (0, -3))):
            rq[kind[k]][0] += 1; rq[kind[k]][1] += (p['drawn'] == 'r') == (kind[k] == 'reached')
        elif truth[k]: landAsSea += 1
        else: seaAsLand += 1
        # relief: the picture's texture over the maps' mountains against over their plains, on land, away from the poles
        # (ground drawn as itself: the ripples of the sea at times are a map symbol, not relief, so they count on neither side)
        if truth[k] and p['drawn'] == 'l' and p.get('h') is not None and abs(p['plat']) <= 60:
            v = texture(img, p['x'], p['y'])
            if v is not None:
                if p['h'] > 1500: tex['high'].append(v)
                elif 0 <= p['h'] <= 400: tex['low'].append(v)
    R['coast'].append({'id': c['id'], 't': c['t'], 'n': n, 'ok': ok, 'share': round(ok / n, 4) if n else None, 'landAsSea': landAsSea, 'seaAsLand': seaAsLand, 'reach': rq,
        'by': 'the maps of the time' if any(p.get('sea') is not None for p in c['pts']) else 'the coast the globe was given'})
    if len(tex['high']) >= 5 and len(tex['low']) >= 5:
        R['relief'].append({'id': c['id'], 't': c['t'], 'high': len(tex['high']), 'low': len(tex['low']),
            'ratio': round(float(np.median(tex['high']) / max(0.3, np.median(tex['low']))), 3)})
    for m in c.get('names', []):
        # (a continent's name over its own flooded shelf, less than 200 m down, is over its continent: Laurentia in the Ordovician)
        ok = m['drawn'] == 's' if m['sea'] else (m['drawn'] in ('l', 'r') or (m.get('h') is not None and m['h'] > -200))
        R['names'].append({'case': c['id'], 'text': m['text'], 'sea': m['sea'], 'drawn': m['drawn'], 'h': m.get('h'), 'ok': ok})

# layers: a layer switched off and on again changes the Earth, visibly
for c in C.values():
    if c['kind'] != 'layer': continue
    a, b = L(c['on']), L(c['off']); d = c['disc']; h, w = a.shape[:2]
    yy, xx = np.mgrid[0:h, 0:w]; disc = (xx - d['cx']) ** 2 + (yy - d['cy']) ** 2 <= (d['r'] * 0.98) ** 2
    de = np.sqrt(((a - b) ** 2).sum(-1))[disc]; ch = de > 3
    R['layers'].append({'id': c['id'], 'layer': c['layer'], 'what': c['what'], 'changed': round(float(ch.mean()), 4),
        'dE': round(float(de[ch].mean()), 2) if ch.any() else 0.0, 'visible': bool(ch.mean() >= 0.003 and (de[ch].mean() if ch.any() else 0) >= 5)})

# lakes: the middle of the lake, drawn as water: darker or bluer than the shore round it, by a clear step
for c in C.values():
    if c['kind'] != 'lake': continue
    img, m, Lk = L(c['png']), c['mid'], c['lake']
    mid = at(img, m['x'], m['y']) if m.get('on') else None
    ring = [at(img, p['x'], p['y']) for p in c['ring'] if not (Lk.get('past') and p.get('lake'))]; ring = [v for v in ring if v is not None]
    o = {'id': c['id'], 'name': Lk['name'], 't': c['t'], 'past': bool(Lk.get('past')), 'engine': m.get('lake'), 'ok': False}
    if mid is None or len(ring) < 4: o['why'] = 'not in view'
    else:
        sh = np.median(np.array(ring), 0); de = float(np.sqrt(((mid - sh) ** 2).sum()))
        o.update({'mid': [round(float(v), 1) for v in mid], 'shore': [round(float(v), 1) for v in sh], 'dE': round(de, 1),
                  'darker': round(float(sh[0] - mid[0]), 1), 'bluer': round(float(sh[2] - mid[2]), 1)})
        o['ok'] = de >= 10 and (o['darker'] >= 4 or o['bluer'] >= 4)
        if not o['ok']: o['why'] = f'drawn like its shore (ΔE {o["dE"]}, {o["darker"]} darker, {o["bluer"]} bluer)'
        if o['past'] and not m.get('lake'): o['why'] = (o.get('why', '') + '; the engine has no lake there then').lstrip('; ')
    R['lakes'].append(o)

# ice: at the last glacial peak, places under the ice records drawn pale as ice; places they leave free drawn as ground
for c in C.values():
    if c['kind'] != 'ice': continue
    img = L(c['png'])
    for p in c['pts']:
        if not p.get('on'): R['ice'].append({'name': p['extra'], 'case': c['id'], 'ok': None, 'why': 'not in view'}); continue
        v = at(img, p['x'], p['y'], 3); chroma = float(np.hypot(v[1], v[2]))
        # (drawn as ice: white, L* over 85 and C* under 8; the ice sheets' middles measure L* 93–96, C* under 2)
        pale = bool(v[0] > 85 and chroma < 8); under = p['ice'] >= 0.5
        R['ice'].append({'name': p['extra'], 'case': c['id'], 'under': under, 'pale': bool(pale), 'L': round(float(v[0]), 1), 'C': round(chroma, 1), 'ok': under == pale})

def share(xs, k='ok'):
    xs = [x for x in xs if x.get(k) is not None]; return round(sum(bool(x[k]) for x in xs) / len(xs), 4) if xs else None
co = [c for c in R['coast'] if c['n']]
S = {
  'factsDrawn': {'value': share(R['facts'], 'drawnOk'), 'say': 'of the named sea facts, the share the globe draws as the papers have it'},
  'factsAgree': {'value': share(R['facts'], 'agree'), 'say': 'of them, the share where the drawing agrees with its own engine'},
  'coast': {'value': round(sum(c['ok'] for c in co) / sum(c['n'] for c in co), 4) if co else None, 'say': 'grid points away from any coast drawn land or sea as the engine has them'},
  'coastWorst': {'value': min((c['share'] for c in co), default=None), 'say': 'the worst moment of those'},
  'reach': {'value': round(sum(c['reach']['reached'][1] for c in co) / sum(c['reach']['reached'][0] for c in co), 4) if co and sum(c['reach']['reached'][0] for c in co) else None, 'say': 'of the land the sea covered at times (away from its edges), the share drawn with its ripples'},
  'reachDry': {'value': round(sum(c['reach']['land'][1] for c in co) / sum(c['reach']['land'][0] for c in co), 4) if co and sum(c['reach']['land'][0] for c in co) else None, 'say': 'of the dry land beside it, the share drawn without them'},
  'relief': {'value': round(float(np.mean([r['ratio'] for r in R['relief']])), 3) if R['relief'] else None, 'say': 'texture over mountains against over plains (1 = no difference)'},
  'layers': {'value': share(R['layers'], 'visible'), 'say': 'of the feature layers, the share that visibly change the Earth when switched'},
  'lakes': {'value': share(R['lakes']), 'say': 'of the great lakes of today and the past, the share drawn as water at their middles'},
  'ice': {'value': share(R['ice']), 'say': 'of the places at the last glacial peak, the share drawn ice or free as the ice records have them'},
  'names': {'value': share(R['names']), 'say': 'of the land’s and seas’ names, the share that sit over their own kind of ground'},
}
S = {k: v for k, v in S.items() if v['value'] is not None}
R['summary'] = S
print(json.dumps(R, default=lambda o: o.item() if hasattr(o, 'item') else str(o)))   # (numpy's numbers and truths as JSON's)
