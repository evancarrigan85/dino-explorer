"""The periods, painted, on the live site (Evan, 3 Dec 2026: "make it part of the live site"): periods/ beside dino-explorer.html,
written from the new app's own content (app/src/content/events.json, made by app/scripts/export-content.mjs), so it shows
exactly the period plates that passed review, their keys, beats, papers and where each differs. The page is
tools/source/periods.html. Run after the app's export, whenever a period plate, its key or its brief changes:

    ~/.venvs/dino/bin/python -I tools/build_periods_page.py
"""
import json, os, shutil
from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); OUT = os.path.join(ROOT, 'periods'); W = 4200
PER = {x['id']: x for x in json.load(open(os.path.join(ROOT, 'content', 'periods.json')))}   # the atlas's own dates and colours for the time scale
ev = sorted((e for e in json.load(open(os.path.join(ROOT, 'app', 'src', 'content', 'events.json'))) if e['kind'] == 'period'), key=lambda e: -e['t'])
os.makedirs(os.path.join(OUT, 'img'), exist_ok=True); out = []
for e in ev:
    im = Image.open(os.path.join(ROOT, 'app', 'public', e['f'])).convert('RGB'); w = min(W, im.width)
    im = im.resize((w, round(w * im.height / im.width)), Image.LANCZOS); im.save(os.path.join(OUT, 'img', e['id'] + '.jpg'), quality=80, optimize=True)
    out.append(dict(id=e['id'], title=e['title'], t=e['t'], place=e.get('place', ''), sentence=e.get('sentence', ''), essence=e.get('essence', ''),
                    text=e['text'], beats=[dict(x=b['x'], y=b['y'], label=b['label'], text=b['text']) for b in e.get('beats', [])],
                    key=e.get('key', []), differs=e['differs'], core=(e.get('pano') or {}).get('core', [0, 1]), w=w, h=im.height,
                    start=PER[e['id'][7:]]['start'], end=0 if e['id'] == 'period-quaternary' else PER[e['id'][7:]]['end'], color=PER[e['id'][7:]]['color'], name=PER[e['id'][7:]]['name'],
                    papers=[dict(a=(p['authors'] or [''])[0], n=len(p['authors']), y=p['year'], t=p['title'], j=p['journal'], d=p['doi']) for p in e['papers']]))
json.dump(out, open(os.path.join(OUT, 'periods.json'), 'w'), ensure_ascii=False)
REFS = json.load(open(os.path.join(ROOT, 'tools', 'source', 'refs.json')))   # the guardrails, with their papers, for “Already here, and not yet”
def paper(k):
    r = REFS[k]; a = r.get('authors') or ['']
    return dict(a=a[0] if isinstance(a[0], str) else a[0].get('family', ''), n=len(a), y=r.get('year'), t=r.get('title'), j=r.get('journal'), d=r.get('doi'))
json.dump([dict(id=t['id'], name=t['name'], first=t.get('first'), last=t.get('last'), how=t['how'], paper=paper(t['src'])) for t in json.load(open(os.path.join(ROOT, 'content', 'eras.json')))['things']],
          open(os.path.join(OUT, 'eras.json'), 'w'), ensure_ascii=False)
shutil.copy(os.path.join(ROOT, 'tools', 'source', 'periods.html'), os.path.join(OUT, 'index.html'))
print('  periods/: %d plates' % len(out))
