#!/usr/bin/env python3
"""What the fossil record holds for each animal card: how many fossils of it the Paleobiology Database records, from how many
dig sites, and who named it and when — for "How do we know?" on the ~570 cards that had nothing there (1 Dec 2026: the atlas's
biggest content gap; 148 of 721 cards had a written answer).

Source: the Paleobiology Database (paleobiodb.org, CC BY 4.0). Finds and dig sites are counted from the occurrences
tools/build_fossils.py cached (every find whose accepted genus is the card's genus in the database, content/pbdb_ages.json);
who named it comes from taxa/list (show=attr), asked once with `--fetch` by taxon names alone and cached. The page says these
are the database's counts — what has been entered, not every bone in every museum.

Writes content/pbdb_record.json: {"cards": {card name: [fossils, dig sites, "Author year" or "", oldest, youngest]}}: the age is
of the rocks most of its fossils come from (with five or more finds, the 90th percentile of their oldest bounds to the 10th of
their youngest), because the database's own first and last appearance can be stretched by one stray record (Triceratops: 84 Ma).
The build puts it on the card (c.rec).

    python3 -I tools/build_record.py [--fetch]
"""
import csv, glob, gzip, json, os, sys, time, urllib.parse, urllib.request
from collections import defaultdict

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
CACHE = os.path.expanduser('~/.cache/before-us/pbdb')
UA = {'User-Agent': 'atlas-data-build/1.0'}


def main():
    A = json.load(open(os.path.join(ROOT, 'content', 'pbdb_ages.json')))['cards']
    genus = {name: r[1].split(' ')[0] for name, r in A.items() if not r[0].startswith('!')}
    want = set(genus.values())
    finds, digs, ages = defaultdict(int), defaultdict(set), defaultdict(list)
    pages = sorted(glob.glob(os.path.join(CACHE, 'p*.tsv.gz')))
    if not pages: sys.exit('PROBLEMS: no fossil cache in %s (run tools/build_fossils.py --fetch first)' % CACHE)
    for f in pages:
        with gzip.open(f, 'rt') as fh:
            for o in csv.DictReader(fh, delimiter='\t'):
                g = o['genus'] or (o['accepted_name'].split(' ')[0] if o['accepted_rank'] in ('genus', 'species', 'subspecies') else '')
                if g in want:
                    finds[g] += 1; digs[g].add(o['collection_no'])
                    try: ages[g].append((float(o['max_ma']), float(o['min_ma'])))
                    except ValueError: pass
    af = os.path.join(CACHE, 'attr.json')
    attr = json.load(open(af)) if os.path.exists(af) else {}
    if '--fetch' in sys.argv:
        names = sorted(want)
        for i in range(0, len(names), 80):
            q = urllib.parse.urlencode({'name': ','.join(names[i:i + 80]), 'show': 'attr', 'vocab': 'pbdb'})
            r = json.load(urllib.request.urlopen(urllib.request.Request('https://paleobiodb.org/data1.2/taxa/list.json?' + q, headers=UA), timeout=90))
            for t in r.get('records', []):
                if t.get('taxon_rank') == 'genus' and t.get('taxon_name') in want: attr[t['taxon_name']] = t.get('taxon_attr', '')
            time.sleep(0.5)
        json.dump(attr, open(af, 'w'), indent=0)
    def span(a):
        # the age of the rocks most of its fossils come from: with five or more, the 90th percentile of their oldest bounds to the
        # 10th of their youngest (a stray record — a misdated or misnamed find — does not stretch it); with fewer, all of them
        if not a: return [None, None]
        old, young = sorted(x[0] for x in a), sorted(x[1] for x in a)
        if len(a) < 5: return [round(old[-1], 2), round(young[0], 3)]
        return [round(old[int(0.9 * (len(a) - 1))], 2), round(young[int(0.1 * (len(a) - 1))], 3)]
    out = {name: [finds[g], len(digs[g]), attr.get(g, '').strip('()'), *span(ages[g])] for name, g in sorted(genus.items())}
    json.dump({'source': 'Paleobiology Database (paleobiodb.org), CC BY 4.0: occurrences cached ' + json.load(open(os.path.join(CACHE, 'meta.json')))['fetched']
               + ', taxa/list show=attr' + (' fetched ' + time.strftime('%Y-%m-%d') if '--fetch' in sys.argv else ''),
               'fields': ['fossils (finds) recorded', 'dig sites (collections)', 'named by (author year)', 'rocks most of them come from: oldest (Ma)', 'youngest (Ma)'], 'cards': out},
              open(os.path.join(ROOT, 'content', 'pbdb_record.json'), 'w'), ensure_ascii=False, indent=0)
    n = len(out); w = sum(1 for v in out.values() if v[0]); a = sum(1 for v in out.values() if v[2])
    print('record: %d cards, %d with finds in the cache, %d with who named them; one dig site only: %d' % (n, w, a, sum(1 for v in out.values() if v[1] == 1)))


if __name__ == '__main__':
    main()
