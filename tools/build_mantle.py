#!/usr/bin/env python3
"""The mantle as earthquakes see it today: S40RTS, for the living globe's "Beneath the ground".

Source:
  S40RTS (Ritsema, Deuss, van Heijst & Woodhouse 2011, Geophysical Journal International 184, 1223-1236): a model of how
  fast shear waves travel through the whole mantle, worked out from Rayleigh-wave dispersion, the travel times of body waves
  and the Earth's free oscillations. It is given as spherical harmonics to degree 40 (about 1,000 km across at the surface)
  on 21 depth splines from the Moho to the core. Each number is the speed's difference from the average at that depth
  (dVs / Vs). Faster rock is usually colder (old sinking ocean floor, the roots of old continents); slower rock is usually
  warmer, or different rock (the ridges, the two great masses at the bottom of the mantle under Africa and the Pacific).

  The coefficients and the depths of the splines are the ones the ASPECT mantle-convection code ships
  (github.com/geodynamics/aspect, data/initial-temperature/S40RTS/: S40RTS.sph and Spline_knots.txt, downloaded there from
  Jeroen Ritsema's research page, www.earth.lsa.umich.edu/~jritsema/research.html, which offers the model to anyone for
  research and teaching). They are evaluated here exactly as ASPECT's reader does (source/initial_temperature/
  S40RTS_perturbation.cc): orthonormal complex spherical harmonics with the Condon-Shortley phase, the real coefficients
  scaled as Ritsema's normalisation needs (1/sqrt 2 for m > 0 against the sqrt 2 of the real harmonic, so a_lm Re Y + b_lm Im Y),
  degree 0 left out (the speed against the average of its own depth), and through the 21 spline depths a natural cubic
  spline in radius between the Moho (6,346 km from the centre) and the core (3,480 km). ASPECT is free software (GPL 2+);
  only its data files are used, and the model is credited to its authors wherever it is shown.

Writes tiles/inside/mantle.bin: a little-endian header, then the grid.
  bytes 0-3   'S40R'
  bytes 4-7   nlat, nlon, ndep, version (uint8 each)
  bytes 8-11  step of the stored numbers, in hundredths of a per cent (float32)
  then ndep float32: the depth (km) of each level, top first
  then, deflated (zlib), ndep x nlat x nlon int8 (level, then rows from the south, then columns from 180 W eastwards; cell
       centres), each the difference from the cell west of it (the first of a row from 0), so it packs smaller:
       dVs / Vs in per cent = value x step (the browser inflates it with DecompressionStream('deflate'))
  The levels are evenly spaced in the splines' own index (two to each gap between neighbouring spline depths, so they are
  closer together near the top, where the model has more detail).

Usage: python3 -I tools/build_mantle.py [<S40RTS directory>] [--fetch] [--check]
  With no directory, ~/.cache/before-us/s40rts; --fetch puts a sparse copy of the ASPECT data folder there first.
  --check prints the tests below and exits 1 if one fails.
Requires numpy.
"""
import sys, os, struct, subprocess, math, zlib
import numpy as np

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
args = [a for a in sys.argv[1:] if not a.startswith('--')]
SRC = args[0] if args else os.path.expanduser('~/.cache/before-us/s40rts')
log = lambda *a: print(*a, file=sys.stderr, flush=True)

if '--fetch' in sys.argv:
    os.makedirs(os.path.dirname(SRC), exist_ok=True)
    tmp = SRC + '.repo'
    if not os.path.isdir(tmp):
        subprocess.check_call(['git', 'clone', '-q', '--depth', '1', '--filter=blob:none', '--sparse', 'https://github.com/geodynamics/aspect', tmp])
    subprocess.check_call(['git', '-C', tmp, 'sparse-checkout', 'set', 'data/initial-temperature/S40RTS'])
    os.makedirs(SRC, exist_ok=True)
    for f in ('S40RTS.sph', 'Spline_knots.txt'):
        with open(os.path.join(tmp, 'data/initial-temperature/S40RTS', f), 'rb') as a, open(os.path.join(SRC, f), 'wb') as b: b.write(a.read())

# --- the coefficients: 21 splines (the surface first), each degree l = 0..40 as a_l0, then a_lm, b_lm for m = 1..l
with open(os.path.join(SRC, 'S40RTS.sph')) as f:
    head = f.readline().split(); nums = np.array(f.read().split(), dtype=float)
LMAX, NS = int(head[0]), 21
per = (LMAX + 1) ** 2
assert nums.size == NS * per, (nums.size, NS * per)
A = np.zeros((NS, LMAX + 1, LMAX + 1)); B = np.zeros((NS, LMAX + 1, LMAX + 1))
for s in range(NS):
    c = nums[s * per:(s + 1) * per]; i = 0
    for l in range(LMAX + 1):
        A[s, l, 0] = c[i]; i += 1
        for m in range(1, l + 1):
            A[s, l, m] = c[i]; B[s, l, m] = c[i + 1]; i += 2
A[:, 0, 0] = 0.0   # (degree 0 left out: each depth against its own average, as ASPECT does by default)

with open(os.path.join(SRC, 'Spline_knots.txt')) as f:
    f.readline(); f.readline(); kn = np.array(f.read().split(), dtype=float)
assert kn.size == NS
RMOHO, RCMB = 6346.0, 3480.0
KR = RCMB + (RMOHO - RCMB) * 0.5 * (kn + 1.0)   # the splines' radii, km, from the core up (the coefficients run from the surface down)

# --- orthonormal associated Legendre functions with the Condon-Shortley phase, P̄_lm(cos θ) = sqrt((2l+1)/4π (l-m)!/(l+m)!) P_l^m
def legendre(x):
    n = x.size; P = np.zeros((LMAX + 1, LMAX + 1, n)); s = np.sqrt(np.maximum(0.0, 1 - x * x))
    P[0, 0] = math.sqrt(1 / (4 * math.pi))
    for m in range(1, LMAX + 1): P[m, m] = -math.sqrt((2 * m + 1) / (2 * m)) * s * P[m - 1, m - 1]
    for m in range(0, LMAX):
        P[m + 1, m] = math.sqrt(2 * m + 3) * x * P[m, m]
        for l in range(m + 2, LMAX + 1):
            a = math.sqrt((4 * l * l - 1) / (l * l - m * m)); b = math.sqrt(((l - 1) ** 2 - m * m) / (4 * (l - 1) ** 2 - 1))
            P[l, m] = a * (x * P[l - 1, m] - b * P[l - 2, m])
    return P

# (a check of the recursion against closed forms: Y_10, Y_11, Y_22)
_x = np.array([0.3, -0.7]); _P = legendre(_x); _s = np.sqrt(1 - _x ** 2)
assert np.allclose(_P[1, 0], math.sqrt(3 / (4 * math.pi)) * _x)
assert np.allclose(_P[1, 1], -math.sqrt(3 / (8 * math.pi)) * _s)
assert np.allclose(_P[2, 2], 0.25 * math.sqrt(15 / (2 * math.pi)) * _s ** 2)

# --- a natural cubic spline through the 21 radii is linear in its values: its weights for any radius, once
def spline_weights(r):
    n = NS; h = np.diff(KR)
    M = np.zeros((n, n)); R = np.zeros((n, n))   # second derivatives m = M^-1 R y
    M[0, 0] = M[-1, -1] = 1.0
    for i in range(1, n - 1):
        M[i, i - 1] = h[i - 1] / 6; M[i, i] = (h[i - 1] + h[i]) / 3; M[i, i + 1] = h[i] / 6
        R[i, i - 1] = 1 / h[i - 1]; R[i, i] = -1 / h[i - 1] - 1 / h[i]; R[i, i + 1] = 1 / h[i]
    S = np.linalg.solve(M, R)   # (y'' at the knots = S @ y)
    W = np.zeros((r.size, n))
    for j, x in enumerate(r):
        i = int(np.clip(np.searchsorted(KR, x) - 1, 0, n - 2)); a, b = KR[i], KR[i + 1]; hh = b - a
        t = (x - a) / hh; e = np.zeros(n); e[i] = 1 - t; e[i + 1] = t
        W[j] = e + (hh * hh / 6) * (((1 - t) ** 3 - (1 - t)) * S[i] + (t ** 3 - t) * S[i + 1])
    return W

# --- the grid
NLAT, NLON = 90, 180
lat = -90 + (np.arange(NLAT) + 0.5) * 180 / NLAT; lon = -180 + (np.arange(NLON) + 0.5) * 360 / NLON
# levels: two to each gap between spline depths, from the Moho down to the core (u = spline index from the top)
U = np.linspace(0, NS - 1, 2 * (NS - 1) + 1)
KRtop = KR[::-1]   # (from the surface down)
RAD = np.interp(U, np.arange(NS), KRtop); DEP = 6371.0 - RAD
W = spline_weights(RAD)   # (levels x splines, splines from the core up)

def field(latv, lonv):
    """dVs/Vs (%) at every level for the given latitudes x longitudes (degrees): levels x lat x lon"""
    P = legendre(np.sin(np.radians(latv)))   # (cos of the colatitude)
    ph = np.radians(lonv); m = np.arange(LMAX + 1)
    cm, sm = np.cos(np.outer(m, ph)), np.sin(np.outer(m, ph))
    out = np.zeros((NS, latv.size, lonv.size))
    for s in range(NS):
        C = np.einsum('lm,lmk->mk', A[s], P); S_ = np.einsum('lm,lmk->mk', B[s], P)   # (each order's sum over degrees, at each latitude)
        out[s] = C.T @ cm + S_.T @ sm
    knots = out[::-1]   # (the coefficients run from the surface down; the spline from the core up)
    return np.einsum('ds,sab->dab', W, knots) * 100.0

if __name__ == '__main__':
    F = field(lat, lon)   # levels x lat x lon, per cent
    log('levels (km):', ' '.join(f'{d:.0f}' for d in DEP))
    log('range by depth: ' + '  '.join(f'{d:.0f}:{F[i].min():+.1f}/{F[i].max():+.1f}' for i, d in enumerate(DEP) if i % 4 == 0))
    # tests: places the papers name. (lat, lon, depth km, sign or bound)
    def at(la, lo, d):
        f = field(np.array([la]), np.array([lo]))[:, 0, 0]; return float(np.interp(d, DEP, f))
    tests = [
        ('the great slow mass at the base of the mantle under Africa', -20, 20, 2750, lambda v: v < -1.0),
        ('the great slow mass at the base of the mantle under the Pacific', -10, -160, 2750, lambda v: v < -1.0),
        ('the old root of the Canadian Shield, fast', 60, -95, 150, lambda v: v > 3.0),
        ('the root of West Africa, fast', 15, 0, 150, lambda v: v > 2.0),
        ('the East Pacific Rise, slow near the top', -10, -110, 75, lambda v: v < -2.0),
        ('the Mid-Atlantic Ridge, slow near the top', 0, -25, 75, lambda v: v < -1.0),
        ('old sinking ocean floor under the Americas (the Farallon slab, under the Caribbean and the eastern US), fast', 20, -80, 1400, lambda v: v > 0.5),
        ('old sinking ocean floor under southern Asia (the Tethys slabs), fast', 25, 80, 1300, lambda v: v > 0.2),
        ('Iceland, slow near the top', 65, -18, 150, lambda v: v < -2.0),
    ]
    bad = 0
    for name, la, lo, d, ok in tests:
        v = at(la, lo, d); good = ok(v); bad += not good
        log(('ok   ' if good else 'FAIL ') + f'{name}: {v:+.2f}% at {d} km')
    if bad and '--check' in sys.argv: sys.exit(1)
    STEP = 0.06   # per cent a step: ±7.6 % (the strongest roots and ridges, near the top, are clipped a little)
    q = np.clip(np.round(F / STEP), -127, 127).astype(np.int8)
    clip = float((np.abs(F) > 127 * STEP).mean()) * 100
    log(f'clipped: {clip:.3f}% of the cells')
    os.makedirs(os.path.join(ROOT, 'tiles', 'inside'), exist_ok=True)
    out = os.path.join(ROOT, 'tiles', 'inside', 'mantle.bin')
    with open(out, 'wb') as f:
        f.write(b'S40R' + bytes([NLAT, NLON, DEP.size, 1]) + struct.pack('<f', STEP))
        f.write(struct.pack('<%df' % DEP.size, *DEP.astype(np.float32)))
        d = np.diff(q.astype(np.int16), axis=2, prepend=0).astype(np.int8)   # (wraps as int8; summed back as int8 in the page)
        f.write(zlib.compress(d.tobytes(), 9))
    log(f'wrote {out}: {os.path.getsize(out):,} bytes')
    if bad: log(f'{bad} test(s) failed'); sys.exit(1)
