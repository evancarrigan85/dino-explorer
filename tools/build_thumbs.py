#!/usr/bin/env python3
"""Small copies of the paintings, for the living globe's timeline bar.

The bar shows the painting a moment is near while a hand drags or hovers over it. The paintings themselves are about a
megabyte each, too heavy to fetch on a phone as a finger runs past them, so each gets a copy 160 pixels tall (about
10–20 kB): app/public/painted/thumbs/<name>.jpg, from app/public/painted/events/<name>.jpg and the site scenes
(app/public/painted/scene-<site>.jpg). A copy is made again only when its painting is newer. Run after a painting is chosen:

    python3 -I tools/build_thumbs.py
"""
import os
import sys
from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PAINTED = os.path.join(ROOT, 'app', 'public', 'painted')
OUT = os.path.join(PAINTED, 'thumbs')
H = 160


def sources():
    ev = os.path.join(PAINTED, 'events')
    for f in sorted(os.listdir(ev)):
        if f.endswith('.jpg'):
            yield os.path.join(ev, f)
    for f in sorted(os.listdir(PAINTED)):
        if f.startswith('scene-') and f.endswith('.jpg'):
            yield os.path.join(PAINTED, f)


def main():
    os.makedirs(OUT, exist_ok=True)
    made = kept = 0
    for src in sources():
        dst = os.path.join(OUT, os.path.basename(src))
        if os.path.exists(dst) and os.path.getmtime(dst) >= os.path.getmtime(src):
            kept += 1
            continue
        with Image.open(src) as im:
            im = im.convert('RGB')
            w = max(1, round(im.width * H / im.height))
            im.resize((w, H), Image.LANCZOS).save(dst, 'JPEG', quality=78, optimize=True, progressive=True)
        made += 1
    print(f'thumbs: {made} made, {kept} up to date, in {os.path.relpath(OUT, ROOT)}')
    return 0


if __name__ == '__main__':
    sys.exit(main())
