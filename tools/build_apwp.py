#!/usr/bin/env python3
"""The global apparent polar wander path of Vaes et al. 2023, for the pin card's latitude range and the benchmark.

Source: Vaes, van Hinsbergen, van de Lagemaat et al. (2023), A global apparent polar wander path for the last 320 Ma
calculated from site-level paleomagnetic data, Earth-Science Reviews, doi:10.1016/j.earscirev.2023.104547 (verified: vaes2023
in tools/source/refs.json). The table itself is the authors' data record, Zenodo 10727855 (CC BY 4.0), file V23_gapwap.xlsx:
one pole every 10 million years from today to 320 Ma, in the coordinates of southern Africa as it is today, with V95, the
radius of its 95% confidence circle in degrees. (The poles are south poles: the latitudes are negative.)

The same record holds the authors' plate circuit, Euler_poles_plate_circuit.csv (Evan's OK of 1 Dec 2026, 231 KB): for each of
24 plates, every million years from today to 330 Ma, the rotation (pole latitude, longitude, angle) that turns the plate from where
it is today to where it was then beside southern Africa (plate 701, which never turns). With it a place's latitude can be read
off the poles the authors' way, with none of this map's plates in it (`c` below; the pin card and the bench's `apwpOwn`). Checked
against the authors' own website (paleolatitude.org, Denver): 15.1° at 203.8 Ma there, 15.5° at 200 Ma here; 7.5° at 297.8 Ma,
7.3° at 300 Ma; −3.9° at 320.2 Ma, −3.8° at 320 Ma.

The workbook is read with the standard library only (it is data: parsed, never run). Download it once by hand (Evan's OK of
1 Dec 2026) and pass its path:

    python3 -I tools/build_apwp.py ~/.cache/before-us/vaes2023/V23_gapwap.xlsx ~/.cache/before-us/vaes2023/Euler_poles_plate_circuit.csv

Writes tools/source/apwp-data.js (APWP).
"""
import csv, json, os, sys, zipfile
import xml.etree.ElementTree as ET

HERE = os.path.dirname(os.path.abspath(__file__))
APWP_STEP = 10
NS = '{http://schemas.openxmlformats.org/spreadsheetml/2006/main}'


def rows(path):
    z = zipfile.ZipFile(path)
    shared = []
    if 'xl/sharedStrings.xml' in z.namelist():
        for si in ET.fromstring(z.read('xl/sharedStrings.xml')).iter(NS + 'si'):
            shared.append(''.join(t.text or '' for t in si.iter(NS + 't')))
    for row in ET.fromstring(z.read('xl/worksheets/sheet1.xml')).iter(NS + 'row'):
        out = []
        for c in row.findall(NS + 'c'):
            v = c.find(NS + 'v')
            out.append('' if v is None else shared[int(v.text)] if c.get('t') == 's' else v.text)
        yield out


def main():
    path = sys.argv[1] if len(sys.argv) > 1 else os.path.expanduser('~/.cache/before-us/vaes2023/V23_gapwap.xlsx')
    it = rows(path)
    head = next(it)
    col = {k: head.index(k) for k in ('age', 'V95', 'plon', 'plat')}
    poles = []
    for r in it:
        if not r or not r[col['age']]: continue
        age, v95, plon, plat = (float(r[col[k]]) for k in ('age', 'V95', 'plon', 'plat'))
        if not (0 <= age <= 400 and 0 < v95 < 20 and -90 <= plat <= 0): raise SystemExit('PROBLEMS: unexpected row %r' % r)
        poles.append([int(age), round(plat, 3), round(((plon + 180) % 360) - 180, 3), round(v95, 3)])
    ages = [p[0] for p in poles]
    if ages != list(range(0, ages[-1] + 1, APWP_STEP)): raise SystemExit('PROBLEMS: ages are not every 10 Myr from 0: %r' % ages)
    cpath = sys.argv[2] if len(sys.argv) > 2 else os.path.expanduser('~/.cache/before-us/vaes2023/Euler_poles_plate_circuit.csv')
    circ = {}
    for r in csv.DictReader(open(cpath, newline='')):
        age = float(r['age'])
        if age % APWP_STEP or age > ages[-1]: continue
        e = [round(float(r['EP_lat']), 3), round(float(r['EP_lon']), 3), round(float(r['EP_ang']), 3)]
        if not (-90 <= e[0] <= 90 and -360 <= e[1] <= 360 and abs(e[2]) < 180): raise SystemExit('PROBLEMS: unexpected rotation %r' % r)
        circ.setdefault(r["plate_ID"], {})[int(age)] = e
    for pid, byage in circ.items():
        if sorted(byage) != list(range(0, max(byage) + 1, APWP_STEP)): raise SystemExit('PROBLEMS: plate %s is not every %d Myr from 0' % (pid, APWP_STEP))
    if any(e[2] for e in circ.get('701', {0: [0, 0, 1]}).values()): raise SystemExit('PROBLEMS: plate 701 (southern Africa) should never turn')
    circ = {pid: [byage[a] for a in sorted(byage)] for pid, byage in sorted(circ.items())}
    out = os.path.join(HERE, 'source', 'apwp-data.js')
    open(out, 'w').write(
        '/* Where the magnetism of rocks puts the south pole, every 10 million years from today to %d Ma: the global apparent polar\n'
        '   wander path of Vaes et al. 2023 (Earth-Science Reviews, doi:10.1016/j.earscirev.2023.104547; data: Zenodo 10727855, CC BY 4.0), in the coordinates\n'
        '   of southern Africa as it is today. p: [age Ma, pole latitude, pole longitude, V95 = radius of its 95%% circle, degrees].\n'
        '   c: the authors\' plate circuit (same record, Euler_poles_plate_circuit.csv): per plate, every 10 Myr from today, the rotation\n'
        '   [pole latitude, longitude, angle] that turns the plate from today to its place beside southern Africa (701) then.\n'
        '   GENERATED by tools/build_apwp.py. */\n'
        'const APWP = %s;\n' % (ages[-1], json.dumps({'step': APWP_STEP, 'p': poles, 'c': circ}, separators=(',', ':'))))
    print('wrote %s: %d poles, 0–%d Ma, V95 %.1f–%.1f°; circuit: %d plates' % (out, len(poles), ages[-1], min(p[3] for p in poles), max(p[3] for p in poles), len(circ)))


if __name__ == '__main__':
    main()
