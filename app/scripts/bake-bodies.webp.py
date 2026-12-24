# Packs what bake-bodies.mjs painted as WebP. The browser's own way of doing that spoils the colour where the fourth number is small; this one keeps it.  python3 bake-bodies.webp.py in.rgba size out.webp quality alpha_quality
import sys
from PIL import Image
src, size, out, q, aq = sys.argv[1], int(sys.argv[2]), sys.argv[3], int(sys.argv[4]), int(sys.argv[5])
Image.frombytes('RGBA', (size, size), open(src, 'rb').read()).save(out, 'WEBP', quality=q, alpha_quality=aq, method=6, exact=True)
