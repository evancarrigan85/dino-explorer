#!/usr/bin/env python3
"""Fossils found in the ground, tile by tile and time by time, for the hex map.

Source: the Paleobiology Database (paleobiodb.org), CC BY 4.0 — every fossil occurrence it holds
(about two million), each with where it was found today, the age range of the rock it came from,
its accepted name and group, and the setting the rock records (reef, river, lake…).

Two steps:

    python3 -I tools/build_fossils.py --fetch [CACHE]
        downloads the records in pieces of 200,000 (about 350 MB in all, tab-separated) into CACHE
        (default $PBDB_CACHE or ~/.cache/before-us/pbdb), keeping only the columns used below.
        Pieces already there are not fetched again. The server is slow: allow half an hour.

    python3 -I tools/build_fossils.py [CACHE]
        counts the records into the page's tiles (today's 1° cells, the cells of the seas maps)
        and 5-million-year slices from 540 Ma to today, and writes tiles/fossils/f.bin + an index.

Requests carry a generic User-Agent and no personal details.
"""
import sys, os, csv, time, urllib.request, urllib.error, gzip, io, json, struct, zlib, math

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.join(HERE, '..')
API = 'https://paleobiodb.org/data1.2/occs/list.tsv'
QUERY = 'all_records&order=id&show=acconly,coords,class,env'
PAGE = 200000
KEEP = ['occurrence_no', 'collection_no', 'accepted_name', 'accepted_rank', 'max_ma', 'min_ma',
        'lng', 'lat', 'phylum', 'class', 'order', 'family', 'genus', 'environment', 'reference_no']
UA = 'atlas-data-build/1.0'


def cache_dir(args):
    d = args[0] if args else (os.environ.get('PBDB_CACHE') or os.path.expanduser('~/.cache/before-us/pbdb'))
    os.makedirs(d, exist_ok=True)
    return d


def get(url, tries=4):
    for k in range(tries):
        try:
            req = urllib.request.Request(url, headers={'User-Agent': UA})
            with urllib.request.urlopen(req, timeout=1800) as r:
                return r.read().decode('utf-8')
        except (urllib.error.URLError, TimeoutError, ConnectionError) as e:
            print('  retry', k + 1, e, flush=True)
            time.sleep(20 * (k + 1))
    raise SystemExit('PROBLEMS: could not reach ' + url)


def fetch(d):
    head = get('https://paleobiodb.org/data1.2/occs/list.json?all_records&limit=0&rowcount')
    total = json.loads(head)['records_found']
    print('records in the database:', total, flush=True)
    meta = {'total': total, 'query': API + '?' + QUERY, 'fetched': time.strftime('%Y-%m-%d'), 'pages': []}
    for p in range((total + PAGE - 1) // PAGE + 1):
        path = os.path.join(d, 'p%02d.tsv.gz' % p)
        if os.path.exists(path):
            meta['pages'].append(path); continue
        t0 = time.time()
        txt = get('%s?%s&limit=%d&offset=%d' % (API, QUERY, PAGE, p * PAGE))
        rows = list(csv.DictReader(io.StringIO(txt), delimiter='\t'))
        if not rows:
            break
        out = io.StringIO(); w = csv.writer(out, delimiter='\t', lineterminator='\n')
        w.writerow(KEEP)
        for r in rows:
            w.writerow([r.get(k, '') for k in KEEP])
        with gzip.open(path + '.part', 'wt', encoding='utf-8') as f:
            f.write(out.getvalue())
        os.replace(path + '.part', path)
        meta['pages'].append(path)
        print('page %d: %d records, %.0f s, %.1f MB of text' % (p, len(rows), time.time() - t0, len(txt) / 1e6), flush=True)
        if len(rows) < PAGE:
            break
    json.dump(meta, open(os.path.join(d, 'meta.json'), 'w'), indent=1)
    print('done:', d)


def rows(d):
    for p in sorted(f for f in os.listdir(d) if f.endswith('.tsv.gz')):
        with gzip.open(os.path.join(d, p), 'rt', encoding='utf-8') as f:
            yield from csv.DictReader(f, delimiter='\t')


# ── what a reader is told: the groups, in plain words (the order is the code in the files; add at the end only) ──
GROUPS = ['other living things', 'trilobites and their kin', 'lamp shells (brachiopods)', 'clams and their kin', 'snails',
          'ammonites, nautiluses and squid kin', 'corals', 'sea lilies, sea urchins and starfish', 'moss animals (bryozoans)',
          'sponges', 'tiny shells (forams and radiolarians)', 'graptolites', 'fish', 'dinosaurs', 'birds',
          'crocodiles, turtles and other reptiles', 'mammals', 'mammal ancestors', 'amphibians', 'insects, spiders and their kin',
          'crabs, shrimps and other crustaceans', 'land plants', 'algae and microbes', 'early tiny shelly animals', 'worms']
G = {w: i for i, w in enumerate(GROUPS)}
BY_CLASS = {
    'Trilobita': 'trilobites and their kin', 'Artiopoda': 'trilobites and their kin', 'Bivalvia': 'clams and their kin', 'Rostroconchia': 'clams and their kin', 'Scaphopoda': 'clams and their kin',
    'Gastropoda': 'snails', 'Cephalopoda': 'ammonites, nautiluses and squid kin', 'Anthozoa': 'corals',
    'Graptolithina': 'graptolites', 'Pterobranchia': 'graptolites', 'Graptolithoidea': 'graptolites',
    'Osteichthyes': 'fish', 'Actinopterygii': 'fish', 'Sarcopterygii': 'fish', 'Chondrichthyes': 'fish', 'Placodermi': 'fish',
    'Acanthodii': 'fish', 'Agnatha': 'fish', 'Conodonta': 'fish', 'Pteraspidomorphi': 'fish', 'Cephalaspidomorphi': 'fish',
    'Thelodonti': 'fish', 'Myxini': 'fish', 'Petromyzontida': 'fish', 'Actinistia': 'fish', 'Dipnoi': 'fish', 'Galeaspida': 'fish',
    'Osteostraci': 'fish', 'Heterostraci': 'fish', 'Anaspida': 'fish', 'Pteraspidomorpha': 'fish', 'Cyclostomi': 'fish',
    'Rhizopodea': 'tiny shells (forams and radiolarians)', 'Algae': 'algae and microbes', 'Chrysophyceae': 'algae and microbes', 'Nektaspidida': 'trilobites and their kin', 'Dinophyceae': 'algae and microbes',
    'Ornithischia': 'dinosaurs', 'Saurischia': 'dinosaurs', 'Dinosauria': 'dinosaurs', 'Aves': 'birds',
    'Reptilia': 'crocodiles, turtles and other reptiles', 'Ichthyosauria': 'crocodiles, turtles and other reptiles', 'Sauropterygia': 'crocodiles, turtles and other reptiles', 'Pterosauria': 'crocodiles, turtles and other reptiles',
    'Testudines': 'crocodiles, turtles and other reptiles', 'Crocodylomorpha': 'crocodiles, turtles and other reptiles', 'Squamata': 'crocodiles, turtles and other reptiles', 'Lepidosauria': 'crocodiles, turtles and other reptiles',
    'Archosauria': 'crocodiles, turtles and other reptiles', 'Parareptilia': 'crocodiles, turtles and other reptiles', 'Diapsida': 'crocodiles, turtles and other reptiles', 'Sauropsida': 'crocodiles, turtles and other reptiles',
    'Mammalia': 'mammals', 'Synapsida': 'mammal ancestors', 'Therapsida': 'mammal ancestors', 'Pelycosauria': 'mammal ancestors',
    'Amphibia': 'amphibians', 'Lissamphibia': 'amphibians', 'Temnospondyli': 'amphibians', 'Lepospondyli': 'amphibians',
    'Insecta': 'insects, spiders and their kin', 'Arachnida': 'insects, spiders and their kin', 'Chilopoda': 'insects, spiders and their kin',
    'Diplopoda': 'insects, spiders and their kin', 'Myriapoda': 'insects, spiders and their kin', 'Merostomata': 'insects, spiders and their kin',
    'Eurypterida': 'insects, spiders and their kin', 'Scorpionida': 'insects, spiders and their kin', 'Xiphosura': 'insects, spiders and their kin',
    'Pycnogonida': 'insects, spiders and their kin', 'Hyalospongea': 'sponges', 'Stromatoporoidea': 'sponges', 'Demospongiae': 'sponges', 'Hexapoda': 'insects, spiders and their kin', 'Collembola': 'insects, spiders and their kin',
    'Malacostraca': 'crabs, shrimps and other crustaceans', 'Ostracoda': 'crabs, shrimps and other crustaceans',
    'Maxillopoda': 'crabs, shrimps and other crustaceans', 'Branchiopoda': 'crabs, shrimps and other crustaceans',
    'Thecostraca': 'crabs, shrimps and other crustaceans', 'Hexanauplia': 'crabs, shrimps and other crustaceans', 'Copepoda': 'crabs, shrimps and other crustaceans',
    'Polycystinea': 'tiny shells (forams and radiolarians)', 'Acantharia': 'tiny shells (forams and radiolarians)',
    'Hyolitha': 'early tiny shelly animals', 'Helcionelloida': 'early tiny shelly animals', 'Coeloscleritophora': 'early tiny shelly animals',
    'Cambroclavida': 'early tiny shelly animals', 'Tommotiida': 'early tiny shelly animals',
    'Polychaeta': 'worms', 'Clitellata': 'worms', 'Palaeoscolecida': 'worms',
}
BY_PHYLUM = {
    'Brachiopoda': 'lamp shells (brachiopods)', 'Echinodermata': 'sea lilies, sea urchins and starfish', 'Bryozoa': 'moss animals (bryozoans)',
    'Porifera': 'sponges', 'Archaeocyatha': 'sponges', 'Silicispongea': 'sponges', 'Foraminifera': 'tiny shells (forams and radiolarians)',
    'Radiozoa': 'tiny shells (forams and radiolarians)', 'Radiolaria': 'tiny shells (forams and radiolarians)', 'Retaria': 'tiny shells (forams and radiolarians)',
    'Hemichordata': 'graptolites', 'Hyolitha': 'early tiny shelly animals', 'Annelida': 'worms', 'Priapulida': 'worms',
    'Cyanobacteria': 'algae and microbes', 'Chlorophyta': 'algae and microbes', 'Rhodophyta': 'algae and microbes', 'Charophyta': 'algae and microbes',
    'Haptophyta': 'algae and microbes', 'Bacillariophyta': 'algae and microbes', 'Ochrophyta': 'algae and microbes', 'Dinoflagellata': 'algae and microbes',
    'Myzozoa': 'algae and microbes', 'Dinozoa': 'algae and microbes', 'Cyanophyta': 'algae and microbes', 'Phaeophyta': 'algae and microbes', 'Heterokontophyta': 'algae and microbes', 'Chromista': 'algae and microbes', 'Cercozoa': 'algae and microbes',
    'Tracheophyta': 'land plants', 'Spermatophyta': 'land plants', 'Pteridophyta': 'land plants', 'Bryophyta': 'land plants',
    'Lycopodiophyta': 'land plants', 'Coniferophyta': 'land plants', 'Pinophyta': 'land plants', 'Magnoliophyta': 'land plants',
    'Ginkgophyta': 'land plants', 'Cycadophyta': 'land plants', 'Sphenophyta': 'land plants', 'Pteridospermophyta': 'land plants',
    'Marchantiophyta': 'land plants', 'Anthocerotophyta': 'land plants', 'Rhyniophyta': 'land plants', 'Zosterophyllophyta': 'land plants',
    'Trimerophytophyta': 'land plants', 'Progymnospermophyta': 'land plants', 'Gnetophyta': 'land plants', 'Embryophyta': 'land plants',
}


def group(phylum, cls):
    w = BY_CLASS.get(cls) or BY_PHYLUM.get(phylum)
    if not w and (phylum.endswith('phyta') or phylum in ('Angiospermae', 'Gymnospermae', 'Plantae')):
        w = 'land plants'                    # the database's many plant divisions (algae are named above)
    return G[w] if w else G['other living things']


# the setting the rock records, as the database names it: sea, coast (either side of the shore) or land
LAND_W = ('terrestrial', 'fluvial', 'lacustrine', 'channel', 'floodplain', 'levee', 'crevasse', 'pond', 'mire', 'swamp', 'alluvial',
          'eolian', 'dune', 'loess', 'cave', 'fissure', 'sinkhole', 'karst', 'spring', 'glacial', 'outwash', 'crater lake', 'lake')
COAST_W = ('coastal', 'marginal', 'paralic', 'estuar', 'peritidal', 'intertidal', 'tidal flat', 'foreshore', 'lagoon', 'delta', 'interdistributary', 'bay')


def setting(env):
    e = env.lower()
    if not e: return None
    if 'lacustrine delta' in e or 'lacustrine prodelta' in e or 'lacustrine interdistributary' in e: return 'land'
    if any(w in e for w in COAST_W): return 'coast'
    if 'subtidal' in e: return 'sea'          # below the lowest tide (checked before "tidal" words could catch it)
    if any(w in e for w in LAND_W) or e == 'tar' or e.startswith('tar '): return 'land'
    return 'sea'


STEP, TOP, MAXW = 5, 540, 20      # 5-million-year slices centred on 0, 5, … 540 Ma; finds dated more loosely than 20 Myr are left out
NS = TOP // STEP + 1


def build(d):

    from collections import Counter, defaultdict
    if not any(f.endswith('.tsv.gz') for f in os.listdir(d)):
        raise SystemExit('PROBLEMS: no records in %s — run with --fetch first' % d)
    meta = json.load(open(os.path.join(d, 'meta.json'))) if os.path.exists(os.path.join(d, 'meta.json')) else {}
    agg = defaultdict(lambda: [0, set(), set(), Counter(), set(), set(), set()])   # (slice, grid point) → n, sites, kinds, groups, sea, coast, land sites
    skip = Counter(); seen = 0; unmapped = Counter(); envs = Counter()
    for r in rows(d):
        seen += 1
        try:
            lat, lng, mx, mn = float(r['lat']), float(r['lng']), float(r['max_ma']), float(r['min_ma'])
        except ValueError:
            skip['no place or age'] += 1; continue
        if mx - mn > MAXW: skip['dated more loosely than %d million years' % MAXW] += 1; continue
        if mn > TOP + STEP / 2: skip['older than %d million years' % TOP] += 1; continue
        gy = max(0, min(180, int(math.floor(90 - lat + 0.5)))); gx = int(math.floor(lng + 180)) % 360; gp = gy * 360 + gx   # as hxCellOf in the page (Math.round, not Python's round-half-to-even)
        k0 = int(math.floor((mn + STEP / 2) / STEP)); k1 = int(math.floor((mx + STEP / 2 - (1e-9 if mx > mn else 0)) / STEP))
        k1 = min(k1, NS - 1)
        gi = group(r['phylum'], r['class'])
        if gi == 0: unmapped[(r['phylum'], r['class'])] += 1
        st = setting(r['environment']); envs[(r['environment'], st)] += 1
        col = r['collection_no']
        gen = r['genus'] or (r['accepted_name'].split(' ')[0] if r['accepted_rank'] in ('genus', 'subgenus', 'species', 'subspecies') else '')
        for k in range(max(0, k0), k1 + 1):
            a = agg[(k, gp)]
            a[0] += 1; a[1].add(col)
            if gen: a[2].add(gen)
            a[3][gi] += 1
            if st == 'sea': a[4].add(col)
            elif st == 'coast': a[5].add(col)
            elif st == 'land': a[6].add(col)
    out = os.path.join(ROOT, 'tiles', 'fossils'); os.makedirs(out, exist_ok=True)
    total_bytes = 0; per = []
    u16 = lambda v: min(65535, v)
    by_k = defaultdict(list)
    for (k, gp), a in agg.items(): by_k[k].append((gp, a))
    for k in range(NS):
        L = sorted(by_k.get(k, []))
        m = len(L)
        cols16 = [[] for _ in range(10)]; cols8 = [[], [], []]
        for gp, a in L:
            top = a[3].most_common(3) + [(0, 0)] * 3
            for j, v in enumerate([gp, a[0], len(a[1]), len(a[2]), len(a[4]), len(a[5]), len(a[6]), top[0][1], top[1][1], top[2][1]]):
                cols16[j].append(u16(v))
            for j in range(3): cols8[j].append(top[j][0])

        buf = struct.pack('<I', m) + b''.join(struct.pack('<%dH' % m, *c) for c in cols16) + b''.join(bytes(c) for c in cols8)
        co = zlib.compressobj(9, zlib.DEFLATED, -15); z = co.compress(buf) + co.flush()
        open(os.path.join(out, 'f%03d.bin' % (k * STEP)), 'wb').write(z)
        total_bytes += len(z); per.append(m)
    n_used = seen - sum(skip.values())
    sites = len({c for a in agg.values() for c in a[1]})
    idx = {'step': STEP, 'slices': NS, 'maxw': MAXW, 'records': seen, 'used': n_used, 'sites': sites,
           'skipped': dict(skip), 'fetched': meta.get('fetched', ''), 'groups': GROUPS}
    with open(os.path.join(HERE, 'source', 'fossils-index.js'), 'w') as f:
        f.write('/* Fossil finds per tile and per 5-million-year slice: which files exist in tiles/fossils and what the codes mean —\n'
                '   GENERATED by tools/build_fossils.py from the Paleobiology Database (paleobiodb.org), CC BY 4.0. */\n'
                'const FOSSIL_HAVE = ' + json.dumps(idx, separators=(',', ':')) + ';\n')
    print('records %d, used %d, sites %d; skipped %s' % (seen, n_used, sites, dict(skip)))
    print('tiles/fossils: %d files, %.0f KB in all; tiles with finds per slice: max %d, median %d' % (NS, total_bytes / 1024, max(per), sorted(per)[NS // 2]))
    print('settings:', Counter(st for (e, st), v in envs.items() for _ in range(1)).most_common())
    print('settings counted as sea (top):', [e for (e, st), v in sorted(envs.items(), key=lambda x: -x[1]) if st == 'sea'][:40])
    print('settings counted as land:', [e for (e, st), v in envs.items() if st == 'land'])
    print('settings counted as coast:', [e for (e, st), v in envs.items() if st == 'coast'])
    print('group "other" — largest:', unmapped.most_common(40))


if __name__ == '__main__':
    a = sys.argv[1:]
    if a and a[0] == '--fetch':
        fetch(cache_dir(a[1:]))
    else:
        build(cache_dir(a))
