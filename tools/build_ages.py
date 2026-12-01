#!/usr/bin/env python3
"""Each animal card's dates against the fossil record, from the Paleobiology Database (PBDB, CC BY 4.0).

The Denver test of 30 Nov 2026 found card dates and family lines that nothing checked. This fetches, for every card
that is about one genus, the PBDB's first and last appearance of that genus and its classification, and writes them to
content/pbdb_ages.json. The build (tools/source/assemble.mjs) then compares each card's dates with them: a card that
lies outside the PBDB range by more than a small margin stops the build, unless content/ages_reviewed.json says why
(a name the PBDB uses for a different animal, a formation the PBDB dates differently, a card still to be checked).

Which name: the card's own scientific name — its title when that is one, else the first own name in the silhouette
tool's NAMES table (tools/build_silhouettes.py, read as text). Cards about a whole group ("=Porifera") are left out:
a group's range says little about the card's moment.

Usage:  python3 -I tools/build_ages.py --fetch     (asks the PBDB API; ~10 requests)
        python3 -I tools/build_ages.py             (reports from the saved file only)
"""
import ast, glob, json, os, re, sys, time, urllib.parse, urllib.request

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
OUT = os.path.join(ROOT, 'content', 'pbdb_ages.json')
UA = {'User-Agent': 'atlas-data-build/1.0'}          # generic on purpose: no personal details in outside requests


def names_table():
    """NAMES from build_silhouettes.py, read as literals (importing it would need PIL)."""
    tree = ast.parse(open(os.path.join(ROOT, 'tools', 'build_silhouettes.py')).read())
    out = {}
    for node in ast.walk(tree):
        if isinstance(node, ast.Assign) and any(isinstance(t, ast.Name) and t.id == 'NAMES' for t in node.targets):
            out.update(ast.literal_eval(node.value))
        elif isinstance(node, ast.Call) and isinstance(node.func, ast.Attribute) and node.func.attr == 'update' \
                and isinstance(node.func.value, ast.Name) and node.func.value.id == 'NAMES':
            out.update(ast.literal_eval(node.args[0]))
    return out


def own_genus(name, NAMES):
    """The genus a card is about, or None (a group, a trace, a name that is not scientific)."""
    if name in NAMES:
        own = [q for q in NAMES[name] if not q.startswith('img=')]
        if not own or own[0][0] in '=!': return None
        q = own[0].lstrip('~')
    elif re.fullmatch(r'[A-Z][a-z]+( [a-z]+)?', name): q = name
    else: return None
    g = q.split(' ')[0]
    return g if re.fullmatch(r'[A-Z][a-z]+', g) else None


def cards():
    for f in sorted(glob.glob(os.path.join(ROOT, 'content', 'animals', '*.json'))):
        for c in json.load(open(f)): yield c


def fetch(genera):
    """Every taxon of each name (match_name returns homonyms too: the PBDB's Acanthostega is also a bryozoan)."""
    got = {}
    gs = sorted(genera)
    for i in range(0, len(gs), 60):
        url = 'https://paleobiodb.org/data1.2/taxa/list.json?' + urllib.parse.urlencode(
            {'match_name': ','.join(gs[i:i + 60]), 'show': 'app,class,size', 'vocab': 'pbdb'})
        r = json.load(urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=90))
        for t in r.get('records', []): got.setdefault(t.get('taxon_name'), []).append(t)
        for w in r.get('warnings', []): print('  PBDB:', w)
        time.sleep(0.6)
    return got


VERT = {'dino', 'bird', 'ptero', 'marine', 'croc', 'reptile', 'synapsid', 'mammal', 'hominin', 'amphib', 'fish'}
ANIMAL_PHYLA = {'Chordata', 'Arthropoda', 'Mollusca', 'Brachiopoda', 'Cnidaria', 'Echinodermata', 'Bryozoa', 'Porifera', 'Annelida',
                'Hemichordata', 'Priapulida', 'Lobopodia', 'Onychophora', 'Ctenophora', 'Nematoda', 'Tardigrada'}


def kind_ok(g, phylum):
    """Is a PBDB record the right kind of organism for a card of type g?"""
    if not phylum or phylum.startswith('NO_'): return True   # the database does not say: no reason to doubt it
    if g in VERT: return phylum == 'Chordata'
    if g == 'invert': return phylum != 'Chordata'
    return phylum not in ANIMAL_PHYLA                    # plants and microbes


def pick(recs, g):
    """Of the taxa with this name: the right kind of organism first, then the name in its own right (not a synonym
    of another), then the one with most finds. The second value says whether the pick is the right kind."""
    if not recs: return None, False
    best = sorted(recs, key=lambda t: (not kind_ok(g, t.get('phylum') or ''), bool(t.get('difference')), -int(t.get('n_occs') or 0)))[0]
    return best, kind_ok(g, best.get('phylum') or '')


def main():
    NAMES = names_table()
    want, kind = {}, {}
    for c in cards():
        g = own_genus(c['name'], NAMES)
        if g: want[c['name']] = g; kind[c['name']] = c['g']
    print(len(want), 'cards are about one genus;', len(set(want.values())), 'genera')
    if '--fetch' in sys.argv:
        rec = fetch(set(want.values()))
        out = {'source': 'Paleobiology Database, taxa/list (show=app,class,size), CC BY 4.0, fetched ' + time.strftime('%Y-%m-%d'),
               'fields': ['name asked for (when the PBDB has only another organism by that name, it is listed with a ! in front)', 'PBDB name (its accepted name for it)', 'rank', 'first appearance (oldest bound, Ma)', 'last appearance (youngest bound, Ma)',
                          'phylum', 'class', 'order', 'family', 'occurrences'],
               'cards': {}}
        for name, g in sorted(want.items()):
            t, ok = pick(rec.get(g, []), kind[name])
            if not t or t.get('firstapp_max_ma') is None: continue
            out['cards'][name] = [g if ok else '!' + g, t.get('accepted_name') or t.get('taxon_name'), t.get('taxon_rank'),
                                  round(float(t['firstapp_max_ma']), 1), round(float(t['lastapp_min_ma']), 1),
                                  t.get('phylum') or '', t.get('class') or '', t.get('order') or '', t.get('family') or '',
                                  int(t.get('n_occs') or 0)]
        json.dump(out, open(OUT, 'w'), ensure_ascii=False, indent=0, sort_keys=False)
        print('wrote', OUT, '—', len(out['cards']), 'cards with a PBDB range;', len(want) - len(out['cards']), 'not found')
    else:
        d = json.load(open(OUT))
        print(len(d['cards']), 'cards with a PBDB range in', OUT)


if __name__ == '__main__':
    main()
