#!/usr/bin/env python3
"""Where the fossils in a site's painting were found: the real dig sites (Evan, 1 Dec 2026: "fossil locations identified").

Source: the Paleobiology Database (paleobiodb.org, CC BY 4.0) — the finds tools/build_fossils.py cached (each with its dig
site's number, where it is today, its age and its name in the database), and each dig site's own record (its name, its rock
formation and group, who dug it and when, how exactly its place is known, the paper it was entered from), asked once with
`--fetch`, by dig-site numbers alone, and kept in the cache.

Which dig sites: those the database puts in the site's own rock group (the Kem Kem Group for the Kem Kem), inside its box
of today's map and of its age, where at least one animal of the painting was found. Which animals: each one's names in the
database (MATCH): a genus; a species filed under another genus (said on the page); a family only for a card that is itself
a group (an abelisaurid; side-necked turtles). A find named only to a bigger group (“Spinosauridae”) is not counted.

Writes content/sitefinds/<site>.json. Then app/scripts/capture-finds-map.cjs draws today's map of the place from this
atlas's own engine and marks the dig sites on it.

    python3 -I tools/build_site_finds.py kemkem [--fetch]
"""
import csv, glob, gzip, json, os, sys, time, urllib.request
from collections import defaultdict

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
CACHE = os.path.expanduser('~/.cache/before-us/pbdb')
SIDE = ['Bothremydidae', 'Podocnemididae', 'Araripemydidae', 'Euraxemydidae', 'Pelomedusidae']   # side-necked turtle families
SITES = {
    'kemkem': {
        'group': 'Kem Kem', 'box': [29.0, -6.5, 33.0, -2.0], 'ma': [106, 90],
        'match': {
            'Siroccopteryx': {'species': ['Coloborhynchus moroccensis', 'Siroccopteryx moroccensis'], 'note': 'filed in the database as Coloborhynchus moroccensis'},
            'Alanqa': {'genus': ['Alanqa']}, 'Carcharodontosaurus': {'genus': ['Carcharodontosaurus']}, 'Deltadromeus': {'genus': ['Deltadromeus']},
            'an abelisaurid': {'family': ['Abelisauridae']}, 'Rebbachisaurus': {'genus': ['Rebbachisaurus']}, 'Spinosaurus': {'genus': ['Spinosaurus']},
            'side-necked turtles': {'family': SIDE}, 'Elosuchus': {'genus': ['Elosuchus']}, 'Onchopristis': {'genus': ['Onchopristis']},
            'Axelrodichthys': {'genus': ['Axelrodichthys']}, 'Neoceratodus': {'genus': ['Neoceratodus']}, 'Obaichthys': {'genus': ['Obaichthys']},
        },
    },
}


def get(url):
    return json.load(urllib.request.urlopen(urllib.request.Request(url, headers={'User-Agent': 'atlas-data-build/1.0'}), timeout=90))


def main():
    sid = next((a for a in sys.argv[1:] if not a.startswith('--')), 'kemkem'); S = SITES[sid]
    la0, lo0, la1, lo1 = S['box']; old, young = S['ma']
    finds, where = defaultdict(list), {}
    for f in sorted(glob.glob(os.path.join(CACHE, 'p*.tsv.gz'))):
        with gzip.open(f, 'rt') as fh:
            for o in csv.DictReader(fh, delimiter='\t'):
                try: la, lo, mx, mn = float(o['lat']), float(o['lng']), float(o['max_ma']), float(o['min_ma'])
                except ValueError: continue
                if la0 <= la <= la1 and lo0 <= lo <= lo1 and not (mn > old or mx < young):
                    finds[o['collection_no']].append(o); where[o['collection_no']] = (la, lo)
    if not finds: sys.exit('PROBLEMS: no finds in the cache for %s (run tools/build_fossils.py --fetch first)' % sid)
    cf = os.path.join(CACHE, sid + '-colls.json')
    if '--fetch' in sys.argv or not os.path.exists(cf):
        recs = get('https://paleobiodb.org/data1.2/colls/list.json?coll_id=%s&show=loc,strat,lith,env,ref,methods,entname,crmod&vocab=pbdb'
                   % ','.join(sorted(finds, key=int)))['records']
        json.dump(recs, open(cf, 'w')); fetched = time.strftime('%Y-%m-%d')
    else:
        recs = json.load(open(cf)); fetched = time.strftime('%Y-%m-%d', time.localtime(os.path.getmtime(cf)))
    R = {str(r['collection_no']): r for r in recs}

    def who(o):
        out = []
        for name, m in S['match'].items():
            if o['genus'] in m.get('genus', []) or o['accepted_name'] in m.get('species', []) or (o['family'] in m.get('family', []) and o['accepted_rank'] != 'order'):
                out.append(name)
        return out

    digs, by = [], defaultdict(list)
    for cid, occs in finds.items():
        r = R.get(cid)
        if not r or r.get('geological_group') != S['group']: continue
        cast = sorted({n for o in occs for n in who(o)}, key=list(S['match']).index)
        if not cast: continue
        others = sorted({o['genus'] for o in occs if o['genus'] and not who(o)})
        la, lo = where[cid]
        d = {'id': int(cid), 'name': r.get('collection_name', '').strip(), 'lat': round(la, 4), 'lng': round(lo, 4),
             'prec': ' '.join(x for x in (r.get('latlng_precision'), r.get('latlng_basis')) if x), 'formation': r.get('formation') or '',
             'member': r.get('member') or '', 'group': r.get('geological_group'), 'by': r.get('collectors') or '', 'when': r.get('collection_dates') or '',
             'ref': r.get('primary_reference') or '', 'n': len(occs), 'cast': cast, 'others': others[:10], 'more': max(0, len(others) - 10)}
        digs.append(d)
        for n in cast: by[n].append(int(cid))
    digs.sort(key=lambda d: (-len(d['cast']), -d['n'], d['name']))
    out = {'site': sid, 'source': 'Paleobiology Database (paleobiodb.org), CC BY 4.0', 'fetched': fetched, 'group': S['group'],
           'notes': {n: m['note'] for n, m in S['match'].items() if m.get('note')},
           'digs': digs, 'cast': {n: by.get(n, []) for n in S['match']}}
    os.makedirs(os.path.join(ROOT, 'content', 'sitefinds'), exist_ok=True)
    json.dump(out, open(os.path.join(ROOT, 'content', 'sitefinds', sid + '.json'), 'w'), ensure_ascii=False, indent=1)
    print('%s: %d dig sites in the %s Group with an animal of the painting; %s' % (sid, len(digs), S['group'],
          ', '.join('%s %d' % (n, len(v)) for n, v in out['cast'].items())))


if __name__ == '__main__':
    main()
