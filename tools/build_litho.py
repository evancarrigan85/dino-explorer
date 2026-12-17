#!/usr/bin/env python3
"""The crust's own layers and the plates' depth today: LITHO1.0, for the living globe's "Beneath the ground".

Source:
  LITHO1.0 (Pasyanos, Masters, Laske & Ma 2014, Journal of Geophysical Research: Solid Earth 119, 2153-2173): a model of the
  crust and the stiff mantle under it (the lid of the plates), on 40,962 points about 1° apart, fitted to surface waves of
  many periods, starting from the CRUST1.0 crust. At each point it gives the depth of each layer's top and bottom: ice,
  water, three layers of sediment, the upper, middle and lower crust, and the lid down to the softer mantle below it.
  The model is free to use for research and teaching (as its authors distribute it); the numbers here are the copy in the
  litho1pt0 Python package (Louis Moresi, PyPI litho1pt0 1.5.0, data/litho_data.npz; the package's code is LGPL 3, its
  data LITHO1.0's, unchanged: litho1_all_data[layer, quantity, point] and litho1_mesh_coords[point] = lat, lat, lon).

Writes tiles/inside/litho.bin: 'LIT1', then nlat, nlon, version, 0 (uint16 each, little-endian; 180 and 360: the cells are 1°), then,
deflated (zlib), five planes of nlat x nlon uint8 (rows from the south, columns from 180 W eastwards, cell centres):
  0  the bottom of the sediments (the top of the crust's rock), km below sea level = v / 8 - 6
  1  the bottom of the upper crust                                                 = v / 2 - 8
  2  the bottom of the middle crust                                                = v / 2 - 8
  3  the bottom of the crust, the Moho                                             = v / 2 - 8
  4  the bottom of the lid, the stiff mantle that is part of the plates           = v * 2
Each cell from the three nearest of LITHO1.0's points, weighted by nearness (their spacing is about the cells' size).

Usage: python3 -I tools/build_litho.py [<litho_data.npz>] [--fetch]
  With no file, ~/.cache/before-us/litho1/litho_data.npz; --fetch puts it there from the litho1pt0 package on PyPI first.
Requires numpy.
"""
import sys, os, struct, subprocess, zipfile, zlib, glob
import numpy as np

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
args = [a for a in sys.argv[1:] if not a.startswith('--')]
SRC = args[0] if args else os.path.expanduser('~/.cache/before-us/litho1/litho_data.npz')
log = lambda *a: print(*a, file=sys.stderr, flush=True)

if '--fetch' in sys.argv:
    d = os.path.dirname(SRC); os.makedirs(d, exist_ok=True)
    subprocess.check_call([sys.executable, '-m', 'pip', 'download', '-q', 'litho1pt0==1.5.0', '--no-deps', '-d', d])
    whl = sorted(glob.glob(os.path.join(d, 'litho1pt0-*.whl')))[-1]
    with zipfile.ZipFile(whl) as z, open(SRC, 'wb') as f: f.write(z.read('litho1pt0/data/litho_data.npz'))

D = np.load(SRC, allow_pickle=False)
XY, ALL = D['litho1_mesh_coords'], D['litho1_all_data']
assert ALL.shape[0] == 19 and ALL.shape[2] == XY.shape[0]
L = {n: i for i, n in enumerate(['ASTHENO-TOP', 'LID-BOTTOM', 'LID-TOP', 'CRUST3-BOTTOM', 'CRUST3-TOP', 'CRUST2-BOTTOM', 'CRUST2-TOP', 'CRUST1-BOTTOM',
    'CRUST1-TOP', 'SEDS3-BOTTOM', 'SEDS3-TOP', 'SEDS2-BOTTOM', 'SEDS2-TOP', 'SEDS1-BOTTOM', 'SEDS1-TOP', 'WATER-BOTTOM', 'WATER-TOP', 'ICE-BOTTOM', 'ICE-TOP'])}
km = lambda n: ALL[L[n], 0] / 1000.0   # (depth, positive down, below sea level)

def unit(la, lo):
    la, lo = np.radians(la), np.radians(lo)
    return np.stack([np.cos(la) * np.cos(lo), np.cos(la) * np.sin(lo), np.sin(la)], -1)
P = unit(XY[:, 0], XY[:, 2])

NLAT, NLON = 180, 360
lat = -90 + (np.arange(NLAT) + 0.5) * 180 / NLAT; lon = -180 + (np.arange(NLON) + 0.5) * 360 / NLON
G = unit(*[a.ravel() for a in np.meshgrid(lat, lon, indexing='ij')])
idx = np.zeros((G.shape[0], 3), int); wt = np.zeros((G.shape[0], 3))
for s in range(0, G.shape[0], 4096):   # (the three nearest points of the model, by the angle between)
    c = G[s:s + 4096] @ P.T; k = np.argpartition(-c, 3, axis=1)[:, :3]
    ang = np.arccos(np.clip(np.take_along_axis(c, k, 1), -1, 1)); w = 1 / np.maximum(ang, 1e-6) ** 2
    idx[s:s + 4096] = k; wt[s:s + 4096] = w / w.sum(1, keepdims=True)
grid = lambda v: (v[idx] * wt).sum(1).reshape(NLAT, NLON)

planes = [(grid(km('CRUST1-TOP')), lambda z: (z + 6) * 8), (grid(km('CRUST1-BOTTOM')), lambda z: (z + 8) * 2),
          (grid(km('CRUST2-BOTTOM')), lambda z: (z + 8) * 2), (grid(km('CRUST3-BOTTOM')), lambda z: (z + 8) * 2), (grid(km('LID-BOTTOM')), lambda z: z / 2)]
out = np.zeros((5, NLAT, NLON), np.uint8)
for i, (z, enc) in enumerate(planes):
    v = np.round(enc(z)); clip = float(((v < 0) | (v > 255)).mean()) * 100
    out[i] = np.clip(v, 0, 255).astype(np.uint8); log(f'plane {i}: {z.min():.1f} to {z.max():.1f} km, clipped {clip:.2f}%')

# tests: places whose crust is well known (lat, lon, plane, test)
def at(la, lo, i): return float(planes[i][0][int((la + 90)), int((lo + 180))])
tests = [('Tibet: the crust about 70 km thick', 32, 88, 3, lambda z: 60 < z < 80),
         ('the open Pacific: the crust’s floor about 7 km under the sea floor, about 11–13 km below sea level', -10, -150, 3, lambda z: 9 < z < 16),
         ('the Canadian Shield: the plate over 200 km thick', 60, -95, 4, lambda z: z > 200),
         ('the young Pacific near the East Pacific Rise: the plate thin', -10, -110, 4, lambda z: z < 60),
         ('the Gulf of Mexico: sediments many km thick', 25, -92, 0, lambda z: z > 8)]
bad = 0
for name, la, lo, i, ok in tests:
    v = at(la, lo, i); good = ok(v); bad += not good; log(('ok   ' if good else 'FAIL ') + f'{name}: {v:.1f} km')
os.makedirs(os.path.join(ROOT, 'tiles', 'inside'), exist_ok=True)
fn = os.path.join(ROOT, 'tiles', 'inside', 'litho.bin')
with open(fn, 'wb') as f:
    f.write(b'LIT1' + struct.pack('<4H', NLAT, NLON, 1, 0))
    f.write(zlib.compress(out.tobytes(), 9))
log(f'wrote {fn}: {os.path.getsize(fn):,} bytes')
if bad: log(f'{bad} test(s) failed'); sys.exit(1)
