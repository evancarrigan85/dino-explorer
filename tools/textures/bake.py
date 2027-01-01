"""The texture packs: what the surfaces of the living scenes are made of (Evan, 24 Dec 2026: "We need strategic texture packs").
Each is worked out here from nothing but arithmetic (no photograph, nothing of anyone else's), at 1024 pixels, tiles without a seam, and is kept at 512 as
app/public/tex/<name>.webp: red and green the slope of the surface, blue how light it is there (half is neutral), so an animal keeps its own colours.
The leaves are a sheet of cut-out sprays, colour and shape.   python3 tools/textures/bake.py [names]   (about a minute for all of them)
The same seed gives the same picture. What they are for, and how big one tile is in the world: app/src/textures/packs.ts."""
import sys, os
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
N = 1024; OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../app/public/tex'); os.makedirs(OUT, exist_ok=True)
Y, X = np.mgrid[0:N, 0:N] / N
def rng(k): return np.random.default_rng(k)
def noise(k, f, p=2.0, ax=1.0, ay=1.0, lo=0):          # seamless noise with most of its strength near f waves a tile; ax, ay stretch it
    r = rng(k).normal(size=(N, N)); F = np.fft.fft2(r); u = np.fft.fftfreq(N) * N; fx, fy = np.meshgrid(u * ax, u * ay); m = np.hypot(fx, fy); w = np.where(m > lo, 1 / (1 + (m / f) ** p), 0); w[0, 0] = 0
    o = np.fft.ifft2(F * w).real; return (o - o.mean()) / o.std()
def blur(a, s):
    u = np.fft.fftfreq(N); fx, fy = np.meshgrid(u, u); return np.fft.ifft2(np.fft.fft2(a) * np.exp(-2 * (np.pi * s) ** 2 * (fx * fx + fy * fy))).real
def warp(a, dx, dy):
    x = (X * N + dx) % N; y = (Y * N + dy) % N; x0 = np.floor(x).astype(int); y0 = np.floor(y).astype(int); u = x - x0; v = y - y0; x1 = (x0 + 1) % N; y1 = (y0 + 1) % N; x0 %= N; y0 %= N
    return (a[y0, x0] * (1 - u) + a[y0, x1] * u) * (1 - v) + (a[y1, x0] * (1 - u) + a[y1, x1] * u) * v
def cells(k, n, sx=1.0, sy=1.0, relax=0, pts=None):     # distance to the nearest point and the next, and which it is; the points wrap round the tile
    r = rng(k); g = int(np.ceil(np.sqrt(n * sx / sy))); h = int(np.ceil(n / g)); P = pts if pts is not None else np.stack([((np.arange(g * h) % g) + r.random(g * h) * .92 + .04) / g, ((np.arange(g * h) // g) + r.random(g * h) * .92 + .04) / h], 1)
    def near(P):
        d1 = np.full((N, N), 9.); d2 = np.full((N, N), 9.); w = np.zeros((N, N), int); R = 2.6 * max(1 / g, 1 / h * sy / sx if 0 else 1 / h); rx = int(2.2 / g * N) + 2; ry = int(2.2 / h * N) + 2
        for i, (a, b) in enumerate(P):
            cx = int(a * N); cy = int(b * N); xs = np.arange(cx - rx, cx + rx + 1); ys = np.arange(cy - ry, cy + ry + 1); D = np.hypot((xs / N - a)[None, :] * g, (ys / N - b)[:, None] * h); I = np.ix_(ys % N, xs % N)
            A = d1[I]; B = d2[I]; c = D < A; d2[I] = np.where(c, A, np.minimum(B, D)); d1[I] = np.where(c, D, A); t = w[I]; t[c] = i; w[I] = t
        return d1, d2, w
    q = near(P)
    for _ in range(relax):
        a = np.zeros(len(P)); b = np.zeros(len(P)); c = np.bincount(q[2].ravel(), minlength=len(P)); i = q[2].ravel(); dx = (X.ravel() - P[i, 0] + .5) % 1 - .5; dy = (Y.ravel() - P[i, 1] + .5) % 1 - .5
        P = np.stack([(P[:, 0] + np.bincount(i, dx, len(P)) / np.maximum(c, 1)) % 1, (P[:, 1] + np.bincount(i, dy, len(P)) / np.maximum(c, 1)) % 1], 1); q = near(P)
    return q
def st(a, b, x): u = np.clip((x - a) / (b - a), 0, 1); return u * u * (3 - 2 * u)
def one(a): return (a - a.min()) / (a.max() - a.min())
def strands(k, n, L, width, swirl, clump, taper=1.0, spread=.10, along=0.0, bend=.25, step=1.0):
    """many hairs, each laid over the ones before: how high each spot is, and how light. They lie down the page (+y); `swirl` turns them a little together, `clump` draws them into locks"""
    r = rng(k); x = r.random(n) * N; y = r.random(n) * N; flow = swirl * noise(k + 1, 3, 3); a0 = flow[y.astype(int) % N, x.astype(int) % N] + r.normal(0, spread, n); l = L * r.uniform(.6, 1.3, n); tone = r.normal(0, 1, n); lay = np.sort(r.random(n)); cx = noise(k + 2, 14, 3) * clump
    H = np.zeros((N, N)); T = np.zeros((N, N)); m = int(L * 1.3 / step) + 1; cv = r.normal(0, bend, n); gx = np.gradient(cx, axis=1); W = int(np.ceil(width)) + 1
    for s in range(m):
        u = s * step / l; live = u < 1; 
        if not live.any(): break
        xi = x[live]; yi = y[live]; ui = u[live]; w = width * np.clip(1.15 - ui ** 2 * taper, .15, 1); hgt = lay[live] * .55 + .45 * np.sin(np.pi * np.clip(ui * .85 + .12, 0, 1)); tn = tone[live] * .5 + (ui - .45) * 1.1
        for d in range(-W, W + 1):
            px = np.floor(xi).astype(int) + d; e = np.abs(px + .5 - xi) / w; ok = e < 1; prof = np.sqrt(1 - e[ok] ** 2); I = (np.floor(yi[ok]).astype(int) % N, px[ok] % N); v = hgt[ok] * .8 + .2 * prof; cur = H[I]; up = v > cur
            II = (I[0][up], I[1][up]); H[II] = v[up]; T[II] = tn[ok][up] + (prof[up] - .7) * .9
        a = a0 + cv * u; pull = gx[y.astype(int) % N, x.astype(int) % N]; x = x + np.sin(a) * step + pull * step; y = y + np.cos(a) * step
    return H, T
def save(name, h, tone, deep, soft=.6, size=512, q=88):
    """height and tone to the picture that is kept: `deep` how strong its relief is"""
    h = blur(h, soft); gx = (np.roll(h, -1, 1) - np.roll(h, 1, 1)) * .5 * deep; gy = (np.roll(h, -1, 0) - np.roll(h, 1, 0)) * .5 * deep; z = 1 / np.sqrt(1 + gx * gx + gy * gy); t = tone - tone.mean(); t = .5 + .5 * np.tanh(t / (2.2 * t.std()))
    im = np.stack([(-gx * z) * .5 + .5, (-gy * z) * .5 + .5, t], 2); im = Image.fromarray((np.clip(im, 0, 1) * 255 + .5).astype(np.uint8)).resize((size, size), Image.BOX); p = os.path.join(OUT, name + '.webp'); im.save(p, quality=q, method=6); print(f'{name:10s} {os.path.getsize(p) / 1024:.0f} KB')
def grit(k, n, a, b):                                     # small stones of many sizes, half sunk
    r = rng(k); H = np.zeros((N, N)); T = np.zeros((N, N))
    for i in range(n):
        R = a + (b - a) * r.random() ** 4; cx, cy = r.random(2) * N; e = r.uniform(.6, 1); th = r.random() * 6.28; w = int(R + 2); g = np.arange(-w, w + 1); xx, yy = np.meshgrid(g, g); p = (xx * np.cos(th) + yy * np.sin(th)) / R; q = (-xx * np.sin(th) + yy * np.cos(th)) / (R * e); d = p * p + q * q + .12 * np.sin(5 * np.arctan2(q, p) + th * 7); I = np.ix_((yy[:, 0] + int(cy)) % N, (xx[0] + int(cx)) % N); v = np.sqrt(np.clip(1 - d, 0, 1)) * R; up = v > H[I]; t = T[I]; h = H[I]; t[up] = r.normal(0, 1); h[up] = v[up]; H[I] = h; T[I] = t
    return H, T
# ---- the ground
def ash():   # fresh fall of ash, damp: fine grain, soft drifts, a skin that has cracked a little, the pits of drops
    big = noise(1, 5, 2.4); fine = noise(2, 170, 2); mid = noise(3, 40, 2.2); d1, d2, w = cells(4, 90); d1w, d2w = [warp(q, 16 * noise(5, 12, 3), 16 * noise(6, 12, 3)) for q in (d1, d2)]; crack = st(.055, .0, d2w - d1w) * st(.35, 1.2, noise(7, 4, 3)); r = rng(8); P = np.zeros((N, N)); S = np.zeros((N, N))
    for i in range(420):
        R = 3 + 8 * r.random() ** 2; cx, cy = (r.random(2) * N).astype(int); k = int(R * 2); g = np.arange(-k, k + 1); xx, yy = np.meshgrid(g, g); d = np.hypot(xx, yy) / R; I = np.ix_((yy[:, 0] + cy) % N, (xx[0] + cx) % N); P[I] += (-np.exp(-(d * 1.35) ** 4) + .42 * np.exp(-((d - 1.12) * 4.2) ** 2)) * R * .30
    h = big * 5 + mid * 1.1 + fine * .42 + P - crack * 4.5; g, t = grit(9, 900, 1.4, 6); h = np.maximum(h, h * .6 + g * .8 * (g > 0) + 1 * (g > 0)); save('ash', h - big * 3.4, big * .10 + mid * .26 + fine * .42 + P * .30 - crack * 2.6 + t * .7 * (g > 0), .62, .5)
def earth():   # dry clay that has cracked into plates, with grit
    w1, w2 = 22 * noise(11, 9, 3), 22 * noise(12, 9, 3); d1, d2, w = cells(13, 46, relax=1); a = warp(d2 - d1, w1, w2); wi = warp(w.astype(float), w1 * 0, w2 * 0); e1, e2, _ = cells(14, 330); b = warp(e2 - e1, w1 * .6, w2 * .6); tilt = rng(15).normal(size=46 * 4)[w % 184]
    crack = st(.13, .015, a); hair = st(.06, .0, b) * st(-.2, .9, noise(16, 5, 3)); curl = st(.5, .1, a) * 3.2; g, t = grit(17, 1500, 1.5, 9); fine = noise(18, 150, 2); mid = noise(19, 30, 2.4); h = curl - crack * 15 - hair * 3 + mid * 1.1 + fine * .4; h = np.where(g > 0, np.maximum(h, g + mid), h); save('earth', h, -crack * 5.5 - hair * 1.6 + mid * .5 + fine * .35 + tilt * .35 + t * .8 * (g > 0), .6, .55)
def litter():   # dry grass, stems and small leaves lying every way on soil
    big = noise(21, 5, 2.4); fine = noise(22, 140, 2); g, t = grit(23, 700, 1.5, 7); H = big * 1.2 + fine * .5 + g * .6; T = fine * .35 - .9 + t * .4 * (g > 0); r = rng(24)
    for i in range(5200):
        L = r.uniform(16, 120) * (1 if i > 600 else 1.4); th = r.random() * 6.28; w = r.uniform(1.0, 2.7); x, y = r.random(2) * N; m = int(L); s = np.arange(m); c = r.normal(0, .006); a = th + c * s; px = x + np.cumsum(np.cos(a)); py = y + np.cumsum(np.sin(a)); lift = 2 + 9 * i / 5200; tn = r.normal(.55, .75)
        for d in np.arange(-w, w + .5, .7): I = ((py + np.cos(a) * d).astype(int) % N, (px - np.sin(a) * d).astype(int) % N); v = lift + np.sqrt(max(0, 1 - (d / (w + .6)) ** 2)) * w * 1.5 + 2 * np.sin(np.pi * s / m); up = v > H[I]; J = (I[0][up], I[1][up]); H[J] = v[up]; T[J] = tn + (1 - abs(d) / w) * .5 - .25
    sh = blur(H, 7) - H; save('litter', H, T - np.clip(sh, 0, 4) * .22, .5, .55)
def sand():   # sand the wind or the water has combed: ripples that fork, with a sharp side, and grain
    ph = Y * 17 * 2 * np.pi + noise(101, 2.6, 3.4) * 2.3 + noise(102, 9, 3, 1.4, .8) * .55; u = (ph / (2 * np.pi)) % 1; prof = np.where(u < .68, u / .68, (1 - u) / .32); prof = blur(prof, 2.2); amp = .45 + .55 * st(-1.2, .9, noise(103, 4, 3)); g, t = grit(104, 1100, 1.2, 4.5); fine = noise(105, 190, 2); h = prof * 15 * amp + noise(106, 30, 2.4) * .7 + fine * .55 + g * .8; save('sand', h, prof * amp * .8 + fine * .5 + t * .6 * (g > 0), .55, .5)
def green():   # low cover from above: small ferns and leaves lying over one another, dark between
    r = rng(111); H = np.zeros((N, N)); T = np.full((N, N), -1.6) + noise(112, 60, 2) * .15
    def leaf(x, y, th, L, W, tone, z):
        q = int(L + 2); g = np.arange(-q, q + 1); xx, yy = np.meshgrid(g, g); u = (xx * np.cos(th) + yy * np.sin(th)) / L; v = -xx * np.sin(th) + yy * np.cos(th); w = W * np.sin(np.pi * np.clip(u, 0, 1) ** .8) ** .8; ok = (np.abs(v) < w) & (u > 0) & (u < 1); i = ((yy + int(y)) % N)[ok]; j = ((xx + int(x)) % N)[ok]; e = (v[ok] / np.maximum(w[ok], .5)); H[i, j] = z + 2.4 * np.sqrt(1 - e * e); T[i, j] = tone + e * .28 + .3 * np.exp(-(v[ok] / 1.2) ** 2) - .3 * (u[ok] < .2)
    n = 560
    for k in range(n):
        x, y = r.random(2) * N; z = 14 * k / n; tone = -.7 + 1.5 * k / n + r.normal(0, .28); a0 = r.random() * 6.28; 
        if r.random() < .62:
            m = r.integers(4, 8)
            for f in range(m):
                th = a0 + f / m * 6.28 + r.normal(0, .15); L = r.uniform(46, 86); px, py = x, y; b = r.normal(0, .5)
                for s in range(1, 15): th += b / 15; px += np.cos(th) * L / 15; py += np.sin(th) * L / 15; l = 17 * np.sin(np.pi * (s + 1.2) / 17) + 2; leaf(px, py, th + 1.15, l, 2.9, tone + s * .02, z + s * .1); leaf(px, py, th - 1.15, l, 2.9, tone + s * .02, z + s * .1)
        else:
            m = r.integers(4, 9)
            for f in range(m): leaf(x, y, a0 + f / m * 6.28 + r.normal(0, .2), r.uniform(22, 44), r.uniform(6, 10), tone + r.normal(0, .15), z + f * .3)
    sh = blur(H, 6) - H; save('green', H, T - np.clip(sh, 0, 5) * .16, .5, .5)
def rock():   # bedded stone, broken along its beds and across them
    v = Y * 1.0 + .018 * noise(31, 4, 3); bed = np.zeros((N, N)); r = rng(32); e = np.sort(r.random(17)); 
    for q in e: d = (v - q + .5) % 1 - .5; bed += -np.exp(-(d / .0045) ** 2) * r.uniform(.5, 1.2) + st(-.06, 0, d) * (d < 0) * .5
    d1, d2, w = cells(33, 60, 1, 1.6); a = warp(d2 - d1, 34 * noise(34, 8, 3), 14 * noise(35, 8, 3)); cr = st(.07, 0, a); ru = np.abs(noise(36, 22, 2.0, .55, 1.6)); fine = noise(37, 130, 2); h = bed * 9 - cr * 8 - ru * 2.6 + fine * .5 + noise(38, 9, 2.4) * 3.4; save('rock', h, bed * 1.6 - cr * 2.2 - ru * .55 + fine * .32 + rng(39).normal(size=400)[w % 400] * .28, .55, .55)
# ---- plants
def bark():   # an old thorn tree's bark: long furrows that split and join, plates between them, fine cracks across
    w1 = 17 * noise(41, 5, 3.4, .8, 2.2); d1, d2, w = cells(42, 150, 2.6, 1); a = warp(d2 - d1, w1, 0 * w1); d3, d4, _ = cells(43, 900, 2.2, 1); b = warp(d4 - d3, w1 * .8, 0 * w1); fur = st(.36, .02, a); fib = noise(44, 60, 2.0, 1, .1); fine = noise(45, 160, 2); cr = st(.10, .0, b)
    h = -fur * 21 - cr * 3.4 + fib * 1.9 + fine * .35; save('bark', h, -fur * 3.6 - cr * .8 + fib * .7 + fine * .25 + rng(46).normal(size=2000)[w % 2000] * .35, .5, .6)
# ---- skins
def fur(): H, T = strands(51, 52000, 62, 1.9, .16, 3.2, spread=.10, bend=.22); save('fur', H * 16, T * .75 + (H - H.mean()) * 5.5 + noise(52, 7, 3) * .12, .5, .5)
def shag(): H, T = strands(53, 26000, 210, 2.3, .22, 4.5, spread=.12, bend=.42); save('shag', H * 26, T * .7 + (H - H.mean()) * 6 + noise(54, 5, 3) * .3, .5, .55)
def hide():   # thick bare hide: folds that cross, and between them a fine net of cracks
    w1, w2 = 20 * noise(61, 8, 3), 20 * noise(62, 8, 3); d1, d2, w = cells(63, 330, 1, 1.5, relax=1); a = warp(d2 - d1, w1, w2); e1, e2, v = cells(64, 2600, 1, 1.2); b = warp(e2 - e1, w1 * .7, w2 * .7); f = np.abs(noise(65, 13, 2.6, .45, 1.5)); fold = st(.32, .0, f); cr = st(.26, .0, a); c2 = st(.34, .0, b)
    h = -cr * 7.5 - c2 * 2.6 - fold * 7 + noise(66, 9, 3) * 3; save('hide', h, -cr * 1.5 - c2 * .85 - fold * 1.1 + noise(67, 120, 2) * .2 + rng(68).normal(size=2600)[v % 2600] * .22, .55, .6)
def horned():   # a horned dinosaur's hide: one tile is 1.2 m of skin. Large many-sided scales with a low boss in the middle, 15 to 20 cm apart, each in its own groove, and between them smaller many-sided ones of 3 to 9 cm
    r=rng(301); big=[]                                    # the large ones: thrown down one by one, none nearer than .125 of a tile
    for _ in range(9000):
        p=r.random(2); 
        if all(np.hypot(*((p-q+.5)%1-.5))>.125 for q in big): big.append(p)
    big=np.array(big); small=[]
    for _ in range(60000):                                # the small ones fill what is left, larger near the large
        p=r.random(2); d=np.min(np.hypot(*(((p-big+.5)%1)-.5).T)); 
        if d<.058: continue
        if not small or np.min(np.hypot(*(((p-np.array(small)+.5)%1)-.5).T))>.030+.016*r.random(): small.append(p)
    P=np.vstack([big,np.array(small)]); R=np.r_[np.full(len(big),.030),np.zeros(len(small))]; d1=np.full((N,N),9.); d2=d1.copy(); w=np.zeros((N,N),int); wx,wy=.004*noise(302,9,3),.004*noise(303,9,3)
    for i,(a,b) in enumerate(P):                          # the distance to each, the large ones counted from further out, so that they take more room
        D=np.hypot((X+wx-a+.5)%1-.5,(Y+wy-b+.5)%1-.5)-R[i]; c=D<d1; d2=np.where(c,d1,np.minimum(d2,D)); d1=np.where(c,D,d1); w=np.where(c,i,w)
    e=d2-d1; isb=w<len(big); gr=st(.011,.0,e)*(1+.5*isb); pad=np.sqrt(np.clip(st(.0,.028,e),0,1)); boss=np.where(isb,np.exp(-((d1+.030)/.017)**2),0); pit=noise(304,120,2)
    h=pad*6*(1+.8*isb)+boss*11-gr*7+pit*.5+noise(305,7,3)*1.5; tone=pad*.8-gr*2.2+isb*.35+boss*.7+rng(306).normal(size=len(P))[w]*.35+noise(307,5,3)*.25
    save('horned', h, tone, .55, .9)
def scale():   # a reptile's skin: many-sided bumps of uneven size, a bigger one here and there
    r = rng(71); d1, d2, w = cells(72, 1050, relax=2); a = d2 - d1; big = r.random(3000) < .06; dome = np.sqrt(np.clip(1 - (d1 / .78) ** 2, 0, 1)); gr = st(.20, .02, a); h = dome * 7.5 * (1 + .9 * big[w]) - gr * 5 + noise(73, 110, 2) * .35; save('scale', h, dome * .9 - gr * 2.1 + r.normal(size=3000)[w] * .42 + big[w] * .5 + noise(74, 6, 3) * .2, .55, .55)
def feather():   # small feathers in rows, each row lying over the roots of the row below it, with a shaft and barbs
    H = np.zeros((N, N)); T = np.zeros((N, N)); rows, cols = 18, 13
    for j in range(rows - 1, -4, -1):
        r = rng(8100 + j % rows)
        for i in range(cols):
            cx = (i + .5 * (j % 2) + r.normal(0, .08)) / cols * N; cy = j / rows * N + r.normal(0, 5); L = N / rows * 2.6; W = N / cols * .60 * r.uniform(.92, 1.12); th = r.normal(0, .10); ph = r.random() * 6; tn = r.normal(0, .42); g = np.arange(-int(W) - 14, int(W) + 15); k = np.arange(0, int(L) + 6); xx, yy = np.meshgrid(g, k); p = xx * np.cos(th) + yy * np.sin(th); q = (-xx * np.sin(th) + yy * np.cos(th)) / L; u = np.clip(q, 0, 1); w = W * np.sqrt(np.clip(1 - (np.clip(u - .50, 0, 1) / .5) ** 2, 0, 1)) * (.5 + .5 * st(0, .35, u)); w = w * (1 + .035 * np.sin(q * L * .9 + ph)); e = np.abs(p) / np.maximum(w, 1e-3)
            ok = (e < 1) & (q > 0) & (q < 1) & (yy + int(cy) >= 0) & (yy + int(cy) < N); barb = np.sin((q * L - np.abs(p) * 1.15) * .95 + ph) * .5; I0 = (yy + int(cy))[ok]; I1 = ((xx + int(cx)) % N)[ok]
            H[I0, I1] = ((rows - j) * 0 + 6 * np.sqrt(np.clip(1 - e * e, 0, 1)) + 7 * u + barb * .5 + 1.4 * np.exp(-(p / 1.6) ** 2))[ok]; T[I0, I1] = (tn + barb * .32 + .8 * np.exp(-(p / 1.7) ** 2) + 1.1 * st(.3, .85, u) - 1.6 * st(.72, 1, e))[ok]
    save('feather', H, T - .0, .42, .6)
def skin():   # bare skin close to: a fine net of lines, pores, soft folds
    w1, w2 = 9 * noise(91, 12, 3), 9 * noise(92, 12, 3); d1, d2, w = cells(93, 3600, relax=0); a = warp(d2 - d1, w1, w2); gr = st(.36, .0, a); f = st(.25, 0, np.abs(noise(94, 9, 2.8, .5, 1.6))); h = -gr * 2.4 - f * 3 + noise(95, 20, 2.6) * 1.2; save('skin', h, -gr * .8 - f * .5 + noise(96, 11, 2.6) * .8 + noise(97, 90, 2) * .3, .5, .6)
# ---- leaves, cut out: four sprays to a sheet, colour and shape
def cut(name, spray, size=512):
    M = 512; im = np.zeros((2 * M, 2 * M, 4)); im[..., :2] = .5; im[..., 2] = .5
    for q in range(4): h, t, a = spray(q, M); h = np.pad(h, 1); gx = (h[1:-1, 2:] - h[1:-1, :-2]) * .5; gy = (h[2:, 1:-1] - h[:-2, 1:-1]) * .5; z = 1 / np.sqrt(1 + gx * gx + gy * gy); im[(q // 2) * M:(q // 2 + 1) * M, (q % 2) * M:(q % 2 + 1) * M] = np.stack([-gx * z * .5 + .5, -gy * z * .5 + .5, np.clip(t, 0, 1), a], 2)
    a = im[..., 3:]; k = im * np.concatenate([a, a, a, np.ones_like(a)], 2); k = k.reshape(size, 2 * M // size, size, 2 * M // size, 4).mean((1, 3)); w = np.maximum(k[..., 3:], 1e-6); k[..., :3] = np.where(k[..., 3:] > .004, k[..., :3] / w, [.5, .5, .5]); p = os.path.join(OUT, name + '.webp'); Image.fromarray((np.clip(k, 0, 1) * 255 + .5).astype(np.uint8), 'RGBA').save(p, quality=90, method=6, exact=True); print(f'{name:10s} {os.path.getsize(p) / 1024:.0f} KB')
class Spray:                                              # one spray being laid down, leaf by leaf, the nearer over the farther
    def __init__(s, M): s.M = M; s.h = np.zeros((M, M)); s.t = np.zeros((M, M)); s.a = np.zeros((M, M)); s.g = np.mgrid[0:M, 0:M]
    def leaf(s, x, y, th, L, W, tone, tip=1.0, vein=0.0):
        r = int(L + 3); x0, x1, y0, y1 = max(0, int(x) - r), min(s.M, int(x) + r), max(0, int(y) - r), min(s.M, int(y) + r)
        if x1 <= x0 or y1 <= y0: return
        yy, xx = s.g[:, y0:y1, x0:x1]; dx = xx - x; dy = yy - y; u = (dx * np.cos(th) + dy * np.sin(th)) / L; v = (-dx * np.sin(th) + dy * np.cos(th)); w = W * np.sin(np.pi * np.clip(u, 0, 1) ** (.75 * tip)) ** .8; e = np.abs(v) / np.maximum(w, .01); al = np.clip((w - np.abs(v)) + .5, 0, 1) * (u > 0) * (u < 1); ok = al > .02
        sh = tone + .16 * (v / np.maximum(w, .5)) - .12 * (u < .15) + vein * (np.exp(-(v / 1.3) ** 2) * .22 + .05 * np.sin((u * L - np.abs(v) * .9) * .55)); H = 2.2 * np.sqrt(np.clip(1 - e * e, 0, 1)) - vein * 1.6 * np.exp(-(v / 2.2) ** 2)
        for A, B in ((s.h, H), (s.t, sh)): c = A[y0:y1, x0:x1]; c[ok] = (c * (1 - al) + B * al)[ok]
        c = s.a[y0:y1, x0:x1]; c[:] = np.maximum(c, al)
    def twig(s, P, w0, w1, tone=.16):
        P = np.array(P, float); n = max(2, int(np.hypot(*(P[-1] - P[0])) * 1.6)); 
        for i, u in enumerate(np.linspace(0, 1, n)):
            q = u * (len(P) - 1); a = min(int(q), len(P) - 2); x, y = P[a] + (P[a + 1] - P[a]) * (q - a); w = w0 + (w1 - w0) * u; r = int(w + 2); y0, y1, x0, x1 = max(0, int(y) - r), min(s.M, int(y) + r + 1), max(0, int(x) - r), min(s.M, int(x) + r + 1)
            if x1 <= x0 or y1 <= y0: continue
            yy, xx = s.g[:, y0:y1, x0:x1]; al = np.clip(w - np.hypot(xx - x, yy - y) + .5, 0, 1); ok = al > .3; s.t[y0:y1, x0:x1][ok] = tone; s.h[y0:y1, x0:x1][ok] = 1; c = s.a[y0:y1, x0:x1]; c[:] = np.maximum(c, al)
def curve(x, y, th, L, bend, n=14): 
    P = [(x, y)]; 
    for i in range(n): th += bend / n; x += np.cos(th) * L / n; y += np.sin(th) * L / n; P.append((x, y))
    return P
def acacia():   # feather leaves: many tiny leaflets in two rows along each rib, ribs in tufts along a thorny twig
    def spray(q, M):
        r = rng(300 + q); s = Spray(M)
        for k in range(3): 
            tw = curve(M * (.5 + r.normal(0, .08)), M * .95, -np.pi / 2 + (k - 1) * .75 + r.normal(0, .12), M * .78, r.normal(0, .5)); s.twig(tw, 3.4, 1.2)
            for i in range(3, 15):
                x, y = tw[i]
                for _ in range(3):
                    th = -np.pi / 2 + r.normal(0, 1.15) + (k - 1) * .35; L = r.uniform(52, 100); rib = curve(x, y, th, L, r.normal(0, .8), 16); tone = np.clip(.30 + .5 * r.random() + .012 * i, .1, .95); s.twig(rib, .9, .5, .3)
                    for m in range(2, 17):
                        a, b = rib[m]; d = np.arctan2(rib[m][1] - rib[m - 1][1], rib[m][0] - rib[m - 1][0]); l = 13 * np.sin(np.pi * (m + .5) / 18.5) ** .5 + 4
                        for sd in (1, -1): s.leaf(a, b, d + sd * 1.12, l, 2.5, tone + r.normal(0, .05))
        return s.h, s.t, s.a
    cut('acacia', spray)
def broad():   # a bush's leaves: small ovals up and down a forked twig
    def spray(q, M):
        r = rng(330 + q); s = Spray(M); L = []
        for k in range(5):
            tw = curve(M * .5, M * .96, -np.pi / 2 + (k - 2) * .42 + r.normal(0, .1), M * r.uniform(.6, .85), r.normal(0, .5)); s.twig(tw, 3.8, 1.2)
            for i in range(3, 15):
                for sd in (1, -1, 0): L.append((tw[i], np.arctan2(tw[i][1] - tw[i - 1][1], tw[i][0] - tw[i - 1][0]) + sd * r.uniform(.5, 1.2) + r.normal(0, .2), r.uniform(38, 62) * (1.1 - i * .025), i))
        r.shuffle(L)
        for (x, y), th, l, i in L: s.leaf(x, y, th, l, l * .24, np.clip(.28 + .46 * r.random() + .012 * i, .08, .95), .9, 1.0)
        return s.h, s.t, s.a
    cut('broad', spray)
def needle():   # a cone tree's twig: short stiff needles all along it, side twigs hanging a little
    def spray(q, M):
        r = rng(360 + q); s = Spray(M); main = curve(M * .5, M * .97, -np.pi / 2 + r.normal(0, .06), M * .88, r.normal(0, .25), 20); T = []
        for i in range(2, 20):
            for sd in (1, -1):
                d = np.arctan2(main[i][1] - main[i - 1][1], main[i][0] - main[i - 1][0]); L = M * .44 * (1 - i / 22) ** .8 * r.uniform(.75, 1.1) + 14; T.append((curve(*main[i], d + sd * r.uniform(.8, 1.1), L, -sd * r.uniform(.1, .55), 16), .25 + .02 * i))
        r.shuffle(T); T.append((main, .5)); s.twig(main, 3.2, 1.2, .2)
        for P, tn in T:
            tn = tn + r.normal(0, .10); s.twig(P, 1.7, .8, .22)
            for j in range(1, len(P)):
                d = np.arctan2(P[j][1] - P[j - 1][1], P[j][0] - P[j - 1][0])
                for e in range(3):
                    f = r.random(); x = P[j - 1][0] + (P[j][0] - P[j - 1][0]) * f; y = P[j - 1][1] + (P[j][1] - P[j - 1][1]) * f
                    for sd in (1, -1): s.leaf(x, y, d + sd * r.uniform(.45, .85), r.uniform(17, 27), 1.9, np.clip(tn + r.normal(0, .08) + .14 * (sd > 0), .05, .97))
        return s.h, s.t, s.a
    cut('needle', spray)
def frond():   # one fern frond to each quarter: a rib, side fingers that shorten to the tip, each with its row of leaflets
    def spray(q, M):
        r = rng(390 + q); s = Spray(M); rib = curve(M * .5, M * .985, -np.pi / 2, M * .95, r.normal(0, .22), 30); s.twig(rib, 2.6, 1, .25)
        for i in range(3, 30):
            d = np.arctan2(rib[i][1] - rib[i - 1][1], rib[i][0] - rib[i - 1][0]); L = M * .40 * np.sin(np.pi * (i + 2) / 33) ** .75 * (1.12 - i / 36)
            for sd in (1, -1):
                P = curve(*rib[i], d + sd * 1.12, L, -sd * .35, 14); tn = .38 + .28 * r.random() + .1 * (sd > 0); s.twig(P, 1, .6, .3)
                for j in range(1, 15):
                    e = np.arctan2(P[j][1] - P[j - 1][1], P[j][0] - P[j - 1][0]); l = 15 * np.sin(np.pi * (j + 1.5) / 17.5) * min(1, L / 90) + 2.5
                    for k in (1, -1): s.leaf(*P[j], e + k * 1.1, l, 2.8, np.clip(tn + r.normal(0, .05) + .08 * k, .05, .97))
        return s.h, s.t, s.a
    cut('frond', spray)
ALL = dict(needle=needle, frond=frond, sand=sand, green=green, acacia=acacia, broad=broad, ash=ash, earth=earth, litter=litter, rock=rock, bark=bark, fur=fur, shag=shag, hide=hide, horned=horned, scale=scale, feather=feather, skin=skin)
if __name__ == '__main__':
    for n in (sys.argv[1:] or ALL): ALL[n]()
