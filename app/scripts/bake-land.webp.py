# One picture of numbers (red, green, blue, and a fourth that is not transparency) kept as a webp file: python3 bake-land.webp.py <raw file> <wide> <high> <to> {"q": how good, "a": how good the fourth, "flat": 1 for no fourth}
import json, sys
from PIL import Image
src, w, h, to, o = sys.argv[1], int(sys.argv[2]), int(sys.argv[3]), sys.argv[4], json.loads(sys.argv[5])
im = Image.frombytes('RGBA', (w, h), open(src, 'rb').read())
if o.get('flat'): im = im.convert('RGB')
im.save(to, 'WEBP', quality=o['q'], alpha_quality=o.get('a', 100), method=6, exact=True)
