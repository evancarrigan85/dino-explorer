#!/usr/bin/env python3
"""The nations of the first peoples of the Americas and Australia, named by their languages, for the map of the last 300 years
(Evan, 1 Dec 2026: "aboriginal sites of native Americans and their tribes and ruins").

Source: Glottolog (Hammarström, Forkel, Haspelmath & Bank; Max Planck Institute for Evolutionary Anthropology, Leipzig), the
catalogue of the world's languages, in its CLDF edition (languages.csv, CC BY 4.0), cached once in ~/.cache/before-us/glottolog/.
Glottolog gives each language one point: usually the heart of where it was spoken when it was written down — mostly in the 1700s,
1800s and 1900s — and, for some nations moved from their lands by force, where they live now (the Osage and the Pawnee are placed
in Oklahoma). So the page shows these names only from about 1700, and every card says what the point is and is not: a language is
not the whole of a nation, a name is not a border, and many more nations lived than any map can name.

Every language of Glottolog's North America, South America and Australia areas is listed, except sign languages, pidgins, mixed
and made-up languages, the unattested and the unclassifiable, and those it gives no place. About a hundred are named first, at the
scale of a continent (NAMES below), by the nation's own name where that is also the common English one (Diné, Anishinaabe,
Muscogee, Lenape, Wendat, Inuit, Mapuche, Muisca, Yolŋu), with the older English name beside it; the rest only as you come close,
by Glottolog's name for the language.

Writes tools/source/peoples-data.js:
    PEOPLES = { fams: [family name, ...], list: [[name, lat, lon, family (index; -1 a language related to no other), named first 0/1,
                glottocode, the language's own name where the nation's differs ('' otherwise)]] }

    python3 -I tools/build_peoples.py [~/.cache/before-us/glottolog/languages.csv]
"""
import csv, json, os, sys

HERE = os.path.dirname(os.path.abspath(__file__))
SRC = os.path.expanduser(sys.argv[1]) if len(sys.argv) > 1 else os.path.expanduser('~/.cache/before-us/glottolog/languages.csv')
OUT = os.path.join(HERE, 'source', 'peoples-data.js')
AREAS = {'North America', 'South America', 'Australia'}
NOT_PEOPLES = {'Sign Language', 'Bookkeeping', 'Pidgin', 'Mixed Language', 'Artificial Language', 'Unattested', 'Unclassifiable',
               'Speech Register', 'Indo-European', 'Creole'}
# the nations named first, at a continent's scale: glottocode -> the name on the map
NAMES = {
    # North America
    'nava1243': 'Diné (Navajo)', 'lako1247': 'Lakota', 'dako1258': 'Dakota', 'cher1273': 'Cherokee', 'moha1258': 'Mohawk', 'sene1264': 'Seneca',
    'hopi1249': 'Hopi', 'zuni1245': 'Zuni', 'coma1245': 'Comanche', 'chey1247': 'Cheyenne', 'swam1239': 'Cree', 'siks1238': 'Blackfoot (Siksika)',
    'tlin1245': 'Tlingit', 'nort2938': 'Haida', 'mikm1235': 'Mi’kmaq', 'choc1276': 'Choctaw', 'chic1270': 'Chickasaw', 'cree1270': 'Muscogee (Creek)',
    'shos1248': 'Shoshone', 'arap1274': 'Arapaho', 'crow1244': 'Crow', 'west2615': 'Apache', 'utes1238': 'Ute', 'kiow1266': 'Kiowa',
    'cadd1256': 'Caddo', 'shaw1249': 'Shawnee', 'pota1247': 'Potawatomi', 'wyan1247': 'Wendat (Huron)', 'kwak1269': 'Kwakwaka’wakw',
    'nuuc1236': 'Nuu-chah-nulth', 'unam1242': 'Lenape (Delaware)', 'cent2136': 'Anishinaabe (Ojibwe)', 'east2534': 'Inuit',
    'nort2943': 'Iñupiat', 'cent2127': 'Yup’ik', 'kala1399': 'Kalaallit', 'toho1245': 'Tohono O’odham', 'nezp1238': 'Nez Perce',
    'wamp1249': 'Wampanoag', 'powh1243': 'Powhatan', 'hoch1243': 'Ho-Chunk', 'meno1252': 'Menominee', 'timu1245': 'Timucua',
    'natc1249': 'Natchez', 'mont1268': 'Innu', 'chip1261': 'Chipewyan', 'gwic1235': 'Gwich’in', 'aleu1260': 'Unangan (Aleut)',
    'yaqu1251': 'Yaqui', 'huic1243': 'Wixárika (Huichol)', 'seri1257': 'Seri', 'yuca1254': 'Maya (Yucatec)', 'kich1262': 'K’iche’ Maya',
    'kekc1242': 'Q’eqchi’ Maya', 'pure1242': 'Purépecha', 'cent2133': 'Nahua', 'huas1242': 'Huastec', 'misk1235': 'Miskitu',
    'tain1254': 'Taíno', 'isla1278': 'Kalinago', 'gari1256': 'Garifuna', 'lenc1242': 'Lenca', 'brib1243': 'Bribri', 'ngab1239': 'Ngäbe',
    'sanb1242': 'Guna',
    # South America
    'cusc1236': 'Quechua', 'cent2142': 'Aymara', 'mapu1245': 'Mapuche', 'wayu1243': 'Wayuu', 'yano1261': 'Yanomami', 'shua1257': 'Shuar',
    'agua1253': 'Awajún', 'onaa1245': 'Selk’nam', 'qawa1238': 'Kawésqar', 'tehu1242': 'Tehuelche', 'moch1259': 'Mochica', 'chib1270': 'Muisca',
    'para1311': 'Guaraní', 'tupi1273': 'Tupinambá', 'kaya1330': 'Kayapó', 'kuik1246': 'Kuikúro', 'xava1240': 'Xavante', 'ticu1245': 'Tikuna',
    'asha1243': 'Asháninka', 'ship1254': 'Shipibo-Conibo', 'kain1272': 'Kaingang', 'toba1269': 'Qom (Toba)', 'cogu1240': 'Kogi',
    'arhu1242': 'Arhuaco', 'embe1260': 'Emberá', 'mach1267': 'Matsigenka',
    # Australia
    'pitj1243': 'Pitjantjatjara', 'warl1254': 'Warlpiri', 'east2379': 'Arrernte', 'gami1243': 'Gamilaraay', 'wira1262': 'Wiradjuri',
    'yort1237': 'Yorta Yorta', 'kaur1267': 'Kaurna', 'nyun1247': 'Noongar', 'woiw1237': 'Wurundjeri', 'gugu1255': 'Guugu Yimithirr',
    'tiwi1244': 'Tiwi', 'djam1256': 'Yolŋu', 'gunw1252': 'Bininj', 'mart1256': 'Martu', 'wikm1247': 'Wik', 'dyir1250': 'Dyirbal',
    'pint1250': 'Pintupi', 'ngaa1240': 'Ngaanyatjarra', 'waja1257': 'Wajarri', 'yind1247': 'Yindjibarndi', 'darl1243': 'Paakantyi',
    'dier1241': 'Dieri', 'adny1235': 'Adnyamathanha', 'anin1240': 'Anindilyakwa', 'jaru1254': 'Jaru', 'awab1243': 'Awabakal',
    'neta1235': 'Palawa',
}

# the order they are lettered in, so on a crowded sheet the best-known nations find their places first
FIRST = '''nava1243 lako1247 cher1273 cent2136 swam1239 east2534 west2615 hopi1249 cree1270 choc1276 coma1245 chey1247 moha1258 sene1264
    unam1242 shos1248 siks1238 crow1244 nezp1238 utes1238 tlin1245 nort2938 kwak1269 mikm1235 wyan1247 shaw1249 dako1258 arap1274
    kiow1266 cadd1256 chic1270 pota1247 toho1245 zuni1245 cent2127 nort2943 kala1399 aleu1260 gwic1235 chip1261 mont1268 wamp1249
    powh1243 hoch1243 meno1252 timu1245 natc1249 nuuc1236 tain1254 isla1278 gari1256 yuca1254 kich1262 kekc1242 cent2133 pure1242
    huic1243 yaqu1251 seri1257 huas1242 misk1235 lenc1242 brib1243 ngab1239 sanb1242
    cusc1236 cent2142 mapu1245 para1311 yano1261 kaya1330 wayu1243 shua1257 chib1270 tupi1273 asha1243 ticu1245 xava1240 kuik1246
    onaa1245 qawa1238 tehu1242 toba1269 cogu1240 arhu1242 embe1260 agua1253 ship1254 kain1272 mach1267 moch1259
    djam1256 pitj1243 east2379 warl1254 nyun1247 wira1262 gami1243 kaur1267 woiw1237 yort1237 neta1235 tiwi1244 gugu1255 gunw1252
    mart1256 pint1250 wikm1247 dyir1250 ngaa1240 waja1257 yind1247 darl1243 dier1241 adny1235 anin1240 jaru1254 awab1243'''.split()

rows = list(csv.DictReader(open(SRC, encoding='utf-8')))
need = {'ID', 'Name', 'Macroarea', 'Latitude', 'Longitude', 'Level', 'Family_ID', 'Is_Isolate'}
if not rows or not need <= set(rows[0]): sys.exit('PROBLEMS: %s is not Glottolog\'s CLDF languages table (columns %s)' % (SRC, sorted(set(rows[0]) if rows else [])))
famname = {r['ID']: r['Name'] for r in rows if r['Level'] == 'family'}
fams, fam_ix, out, problems = [], {}, [], []
for r in rows:
    if r['Level'] != 'language' or r['Macroarea'] not in AREAS or not r['Latitude'] or not r['Longitude']: continue
    f = famname.get(r['Family_ID']) if r['Family_ID'] else None
    if f in NOT_PEOPLES or (not f and r['Is_Isolate'] != 'true'): continue
    if f and f not in fam_ix: fam_ix[f] = len(fams); fams.append(f)
    nm = NAMES.get(r['ID']); r['Name'] = r['Name'].replace("'", '’')
    out.append([nm or r['Name'], round(float(r['Latitude']), 2), round(float(r['Longitude']), 2), fam_ix[f] if f else -1, 1 if nm else 0, r['ID'],
                r['Name'] if nm and nm.split(' (')[0] != r['Name'] else ''])
if set(FIRST) != set(NAMES): problems.append('the lettering order and the names differ: ' + ', '.join(sorted(set(FIRST) ^ set(NAMES))))
missing = set(NAMES) - {o[5] for o in out}
if missing: problems.append('named nations Glottolog does not list here (or lists without a place): ' + ', '.join(sorted(missing)))
if len(out) < 1200: problems.append('only %d languages' % len(out))
if problems: sys.exit('PROBLEMS:\n  ' + '\n  '.join(problems))
out.sort(key=lambda o: (FIRST.index(o[5]) if o[4] else 999, o[0]))
open(OUT, 'w', encoding='utf-8').write(
    '/* The nations of the first peoples of the Americas and Australia, by their languages — GENERATED by tools/build_peoples.py from\n'
    '   Glottolog (Hammarström, Forkel, Haspelmath & Bank, MPI-EVA; CLDF edition, CC BY 4.0). [name, lat, lon, family, named first,\n'
    '   glottocode, the language’s name where the nation’s differs]; one point per language, as Glottolog places it. */\n'
    'const PEOPLES = ' + json.dumps({'fams': fams, 'list': out}, ensure_ascii=False, separators=(',', ':')) + ';\n')
print('%d languages (%d named first) in %d families; %d KB' % (len(out), sum(o[4] for o in out), len(fams), os.path.getsize(OUT) // 1024))
