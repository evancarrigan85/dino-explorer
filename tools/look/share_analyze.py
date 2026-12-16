"""The ready-to-share eval's pictures (see tools/look/share.mjs): python3 -I tools/look/share_analyze.py <manifest.json>
For each screen: a fingerprint of the picture (a 256-bit difference hash, so the judge's score can follow a screen that has not changed), and how
each piece of text stands out from the ground it is drawn on, read from the picture itself (WCAG contrast: 4.5:1, or 3:1 for large type).
Also one contact sheet a device, every screen side by side with its name. Prints one JSON object; the same pictures always give the same numbers."""
import json, sys, os, hashlib
import numpy as np
from PIL import Image, ImageDraw, ImageFont

def lum(c):
    c = np.asarray(c, dtype=np.float64) / 255.0
    c = np.where(c <= 0.03928, c / 12.92, ((c + 0.055) / 1.055) ** 2.4)
    return c[..., 0] * 0.2126 + c[..., 1] * 0.7152 + c[..., 2] * 0.0722

def dhash(im):   # 16 x 16 differences of a 17 x 16 grey thumbnail: 256 bits, as hex
    g = np.asarray(im.convert('L').resize((17, 16), Image.LANCZOS), dtype=np.int16)
    bits = (g[:, 1:] > g[:, :-1]).flatten()
    return ''.join('%02x' % int(''.join('1' if b else '0' for b in bits[i:i + 8]), 2) for i in range(0, 256, 8))

def contrast(px, texts, dsf):
    H, W = px.shape[:2]; n = good = 0; worst = []
    for t in texts:
        x0, y0, x1, y1 = [int(round(v * dsf)) for v in t['box']]
        x0, y0, x1, y1 = max(0, x0), max(0, y0), min(W, x1), min(H, y1)
        if x1 - x0 < 4 or y1 - y0 < 6 * dsf or t['color'][3] < 0.3: continue
        box = px[y0:y1, x0:x1, :3].astype(np.float64); col = np.array(t['color'][:3], dtype=np.float64)
        far = np.sqrt(((box - col) ** 2).sum(-1)) > 80   # the ground between the letters (and not their soft edges)
        if far.mean() < 0.15:   # the letters fill the box: the ring 2-3 px outside it is their ground
            ya, yb, xa, xb = max(0, y0 - 3 * dsf), min(H, y1 + 3 * dsf), max(0, x0 - 3 * dsf), min(W, x1 + 3 * dsf)
            ring = px[ya:yb, xa:xb, :3].astype(np.float64); m = np.ones(ring.shape[:2], bool); m[y0 - ya:y1 - ya, x0 - xa:x1 - xa] = False
            g = ring[m]
        else: g = box[far]
        if not len(g): continue
        lt, lg = float(lum(col)), float(np.median(lum(g)))
        cr = (max(lt, lg) + 0.05) / (min(lt, lg) + 0.05)
        large = t['size'] >= 24 or (t['size'] >= 18.66 and t['weight'] >= 700)
        ok = cr >= (3.0 if large else 4.5); n += 1; good += ok
        if not ok: worst.append([t['text'][:50], round(cr, 2), t['size'], t['el']])
    worst.sort(key=lambda w: w[1])
    return n, good, worst[:8]

def font(sz):
    for f in ('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf', '/usr/share/fonts/dejavu/DejaVuSans.ttf'):
        if os.path.exists(f): return ImageFont.truetype(f, sz)
    return ImageFont.load_default()

def sheet(out, dev, items):
    if not items: return None
    tw = 300 if dev == 'phone' else 560; cols = 6 if dev == 'phone' else 3
    ims = []
    for id_, f in items:
        im = Image.open(f).convert('RGB'); h = int(im.height * tw / im.width); ims.append((id_, im.resize((tw, h), Image.LANCZOS)))
    th = max(im.height for _, im in ims) + 30; rows = (len(ims) + cols - 1) // cols
    S = Image.new('RGB', (cols * (tw + 12) + 12, rows * (th + 12) + 12), (24, 24, 28)); d = ImageDraw.Draw(S); F = font(18)
    for i, (id_, im) in enumerate(ims):
        x, y = 12 + (i % cols) * (tw + 12), 12 + (i // cols) * (th + 12)
        d.text((x, y), id_, fill=(240, 228, 200), font=F); S.paste(im, (x, y + 28))
    p = os.path.join(out, 'sheet-' + dev + '.jpg'); S.save(p, quality=86); return p

def main():
    man = json.load(open(sys.argv[1])); out, dsf = man['out'], man['dsf']; res = {}
    for dev, shots in man['devices'].items():
        r = res[dev] = {}; items = []
        for id_, s in shots.items():
            if 'missing' in s: continue
            im = Image.open(s['file']); px = np.asarray(im.convert('RGB'))
            n, good, worst = contrast(px, s['texts'], dsf)
            r[id_] = dict(hash=dhash(im), sha1=hashlib.sha1(open(s['file'], 'rb').read()).hexdigest()[:16], n=n, good=good, worst=worst)
            items.append((id_, s['file']))
        r['_sheet'] = sheet(out, dev, items)
    print(json.dumps(res))

main()
