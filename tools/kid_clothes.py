"""The clothes of the children on the open skeleton: cut for the bones they hang on, and ours, with no make and no mark on them. kid_foundation.py asks for them (`dressed`).

A garment is a shape round the bones, cut off clean where it ends, its edge turned in, so that it has a thickness; then the folds cloth has wherever it hangs or is drawn in. Each point says how far it is from the nearest seam or hem (`mark`, in shares of the height, never more than FAR),
so that whoever lights it can lay a stitch there, and how far it is from its own edge (`edge`; on skin: how far it has come out from under the cloth), for the shade a hem throws; and each garment is its own material: shirt, shorts, sock, shoe (the upper), sole, lace.
Nothing of the body under it is kept: it is asked for its weights and no more.
"""
import numpy as np

FAR = .02
def both_(mark, *cuts): return np.stack([mark, np.minimum.reduce([np.minimum(np.abs(c), FAR) for c in cuts]) if cuts else mark * 0 + FAR], 1)


def clip(X, T, g, *more):
    """what of a surface has g <= 0, cut exactly along the line where g is 0"""
    V = [X, *more]; ok = g <= 0; T = T[ok[T].any(1)]; whole = T[ok[T].all(1)]; part = T[~ok[T].all(1)]; new = {}; add = []
    def at(a, b):
        k = (min(a, b), max(a, b))
        if k not in new: u = g[a] / (g[a] - g[b]); new[k] = len(X) + len(add); add.append([v[a] + (v[b] - v[a]) * u for v in V])
        return new[k]
    o = []
    for t in part:
        i = [k for k in range(3) if ok[t[k]]]
        if len(i) == 1: a, b, c = t[i[0]], t[(i[0] + 1) % 3], t[(i[0] + 2) % 3]; o.append((a, at(a, b), at(a, c)))
        else: k = [j for j in range(3) if j not in i][0]; c, a, b = t[k], t[(k + 1) % 3], t[(k + 2) % 3]; p, q = at(c, a), at(c, b); o += [(p, a, b), (p, b, q)]
    V = [np.concatenate([v, np.array([r[j] for r in add])]) if add else v for j, v in enumerate(V)]; T = np.concatenate([whole, np.array(o, int).reshape(-1, 3)]); u, inv = np.unique(T, return_inverse=True); return [V[0][u], inv.reshape(-1, 3), *[v[u] for v in V[1:]]]
def split(X, T, *lines):
    """the same surface, with points exactly along each line where its g is 0, so that a seam drawn there is one clean stroke"""
    for line in lines:
        g = line(X); g = np.where(np.abs(g) < 1e-6, 0, g); s = np.sign(g).astype(int); cut = (s[T].min(1) < 0) & (s[T].max(1) > 0); new = {}; add = []; o = []
        def at(a, b):
            k = (min(a, b), max(a, b))
            if k not in new: new[k] = len(X) + len(add); add.append(X[a] + (X[b] - X[a]) * (g[a] / (g[a] - g[b])))
            return new[k]
        for t in T[cut]:
            z = [k for k in range(3) if s[t[k]] == 0]
            if z: a, b, c = t[z[0]], t[(z[0] + 1) % 3], t[(z[0] + 2) % 3]; m = at(b, c); o += [(a, b, m), (a, m, c)]; continue
            k = [j for j in range(3) if (s[t] == s[t[j]]).sum() == 1][0]; a, b, c = t[k], t[(k + 1) % 3], t[(k + 2) % 3]; p, q = at(a, b), at(a, c); o += [(a, p, q), (p, b, c), (p, c, q)]
        if add: X = np.concatenate([X, np.array(add)]); T = np.concatenate([T[~cut], np.array(o, int)])
    return X, T
def normals(X, T):
    n = np.cross(X[T[:, 1]] - X[T[:, 0]], X[T[:, 2]] - X[T[:, 0]]); N = np.zeros_like(X); [np.add.at(N, T[:, i], n) for i in range(3)]; return N / np.maximum(np.linalg.norm(N, axis=1, keepdims=True), 1e-12)
def rims(T):
    """the open edges, each the way its triangle goes round"""
    E = np.concatenate([T[:, [0, 1]], T[:, [1, 2]], T[:, [2, 0]]]); k = np.sort(E, 1); _, inv, n = np.unique(k, axis=0, return_inverse=True, return_counts=True); return E[n[inv.ravel()] == 1]
def evened(X, T, times, k=.5, keep=None):
    E = np.unique(np.sort(np.concatenate([T[:, [0, 1]], T[:, [1, 2]], T[:, [2, 0]]]), 1), axis=0); deg = np.bincount(E.ravel(), minlength=len(X))[:, None]
    for _ in range(times): m = np.zeros_like(X); np.add.at(m, E[:, 0], X[E[:, 1]]); np.add.at(m, E[:, 1], X[E[:, 0]]); Y = X + (m / np.maximum(deg, 1) - X) * k; X = Y if keep is None else np.where(keep[:, None], X, Y)
    return X
def turned(X, T, W, mark, thick, deep):
    """the edge turned in: over it, and back up inside. Returns the whole, and how every edge was made"""
    E = rims(T); b = np.unique(E); N = normals(X, T); at = np.full(len(X), -1); at[b] = np.arange(len(b)); inn = np.zeros((len(b), 3)); cnt = np.zeros(len(b))   # (which way is into the garment from its edge: along the cloth, away from the hole)
    tri = T[np.isin(T, b).any(1)]; c = X[tri].mean(1)
    for i in range(3): m = at[tri[:, i]] >= 0; np.add.at(inn, at[tri[m, i]], c[m] - X[tri[m, i]]); np.add.at(cnt, at[tri[m, i]], 1)
    def along(v, times):   # evened out along the edge, and not across it
        d = np.bincount(at[E].ravel(), minlength=len(b))[:, None]
        for _ in range(times): m = np.zeros_like(v); np.add.at(m, at[E[:, 0]], v[at[E[:, 1]]]); np.add.at(m, at[E[:, 1]], v[at[E[:, 0]]]); v = v * .5 + m / np.maximum(d, 1) * .5
        return v
    X = X.copy(); Y = along(X[b], 2); X[b] = Y; N = normals(X, T); N[b] = along(N[b], 10); N[b] /= np.maximum(np.linalg.norm(N[b], axis=1, keepdims=True), 1e-9); inn = along(inn / np.maximum(np.linalg.norm(inn, axis=1, keepdims=True), 1e-9), 14)
    inn -= N[b] * (inn * N[b]).sum(1, keepdims=True); inn /= np.maximum(np.linalg.norm(inn, axis=1, keepdims=True), 1e-9); n = len(X) + len(b); R1 = X[b] - N[b] * thick - inn * .0004; R2 = X[b] - N[b] * thick * 1.15 + inn * deep; L = len(b); e = at[E]; i, j = E[:, 0], E[:, 1]; p, q = e[:, 0], e[:, 1]
    i, j = len(X) + p, len(X) + q   # (the fold has points of its own, so that the light turns there sharply and does not smear)
    S = np.concatenate([np.stack([j, i, n + p], 1), np.stack([j, n + p, n + q], 1), np.stack([n + q, n + p, n + L + p], 1), np.stack([n + q, n + L + p, n + L + q], 1)])
    return np.concatenate([X, X[b], R1, R2]), np.concatenate([T, S]), np.concatenate([W, W[b], W[b], W[b]]), np.concatenate([mark, mark[b], mark[b], np.stack([mark[b][:, 0] * 0 + FAR, mark[b][:, 0] * 0], 1)])


def dressed(ch, K, SLEEVE, LEG):
    """K: kid_foundation.py itself (its names for the bones, its weights, and how a surface is found round a shape)"""
    V3, sm, unit, both, blend, loft, capsule, ix, NAMES = K['V3'], K['sm'], K['unit'], K['both'], K['blend'], K['loft'], K['capsule'], K['ix'], K['NAMES']; at = lambda b: ch.J[b][0]; out = {}; side = lambda p: p * [1, 1, 0] + np.abs(p) * [0, 0, 1]; tris = lambda Q: np.concatenate([Q[:, [0, 1, 2]], Q[:, [0, 2, 3]]])
    sh, el, hip, kn, an, ball, nk, s3 = (at(b) for b in ('upperarm_r', 'lowerarm_r', 'thigh_r', 'calf_r', 'foot_r', 'ball_r', 'neck_01', 'spine_03')); D, Dl = unit(el - sh), unit(kn - hip); cut_s, cut_l = np.linalg.norm(el - sh) * SLEEVE, np.linalg.norm(kn - hip) * LEG
    def made(f, lo, hi, cell, even): X, Q = K['surface'](f, lo, hi, cell); T = tris(Q); return evened(X, T, even), T
    def puffed(X, T, f): return X + normals(X, T) * f(X)[:, None]
    # how big the child is, so that it fits: how far forward, back and out the trunk is at each height, and how thick an arm and a thigh are. (Cloth hangs from the furthest thing above it)
    R, W0 = ch.P[:K['BODY']], K['WEIGHT'][:K['BODY']]; of = lambda *k: W0[:, [i for b, i in ix.items() if b.split('_')[0] in k]].sum(1); trunk = R[(of('pelvis', 'spine', 'clavicle', 'neck', 'thigh') > .6)]
    def girth(y): q = trunk[np.abs(trunk[:, 1] - y) < .014]; return np.array([q[:, 0].max(), -q[:, 0].min(), np.abs(q[:, 2]).max()])
    def round_of(a, d, ok, t0): q = side(R[ok]); t = (q - a) @ d; q = q[np.abs(t - t0) < .012]; v = q - a; return np.quantile(np.linalg.norm(v - (v @ d)[:, None] * d, axis=1), .9)
    arm_r, arm_e = (round_of(sh, D, of('upperarm') > .5, cut_s * u) for u in (.55, 1.)); leg_r, leg_e = (round_of(hip, Dl, of('thigh') > .5, cut_l * u) for u in (.45, 1.))
    # ---- a T-shirt: off the shoulders and the chest it falls straight, and does not come in at the waist
    cx = .018; hem = hip[1] - .016; top = nk[1]; slack = .97 if ch.look.get('girl', .5) > .5 else 1.
    ys = [sh[1] - .020, s3[1] + .05, s3[1], s3[1] - .05, hip[1] + .03]; fall = np.maximum.accumulate(np.array([girth(y) * [1, 1, 1] for y in ys]), 0) + [.010, .009, .010]; fall[1:, 2] = np.maximum(fall[1:, 2], sh[2] + .002); rows = [(y, cx, a - cx, b + cx, c) for y, (a, b, c) in zip(ys, fall)]; a, b, c = fall[-1]
    rows += [(hem - .03, cx, a - cx + .001, b + cx + .003, c + .004), (sh[1] + .012, cx - .003, rows[0][2] * .76, rows[0][3] * .90, sh[2] * .86), (top + .010, nk[0] + .004, .036, .044, .046)]
    def shirt(p): q = side(p); d = loft(p, rows, 2.5); d = blend(d, capsule(q, nk + V3(.002, -.012, .022), sh + V3(-.001, -.004, -.004), .030, .031), .030); return blend(d, capsule(q, sh + V3(0, -.006, -.002), sh + D * (cut_s + .03) + V3(0, -.005, 0), arm_r + .0050, arm_e + .0135, (1, .96, 1)), .020)
    X, T = made(shirt, V3(-.14, hem - .035, -.27), V3(.16, top + .03, .27), .0056, 4)
    neck = lambda p: .0455 - np.linalg.norm((p - (nk + V3(.011, .017, 0))) / (1.02, .80, 1.06), axis=1); along = lambda p: (side(p) - sh) @ D; on_arm = lambda p: np.linalg.norm(side(p) - sh - along(p)[:, None] * D, axis=1) < .064; cuff = lambda p: np.where((side(p)[:, 2] > sh[2] - .01) & on_arm(p), along(p) - cut_s, -1.); low = lambda p: hem + .0035 * np.cos(2 * np.arctan2(p[:, 2], p[:, 0] - cx)) - p[:, 1]
    def folds(p):   # drawn from under the arm, hanging from the chest, pushed together a little over the hips
        q = side(p); a = np.arctan2(p[:, 2], p[:, 0] - cx); s = np.sign(p[:, 2]); arm = sm(sh[2] - .02, sh[2] + .03, q[:, 2]); hang = sm(s3[1] + .06, hem, p[:, 1]) * (1 - arm); f = .0052 * hang * np.sin(4.6 * a + .7 * np.sin(2 * a + .6) + 1.1 + 6 * (p[:, 1] - hem)) * (.55 + .45 * np.sin(1.7 * a + 2.))
        pit = V3(.016, sh[1] - .052, sh[2] - .004); v = q - pit; far = np.linalg.norm(v, axis=1); w = np.arctan2(v[:, 1], -v[:, 2]); f += .0021 * np.exp(-((far - .040) / .026) ** 2) * sm(.012, .030, far) * np.sin(4.2 * w + .8 * s + 1.)
        t = (q - sh) @ D; f += .0022 * arm * np.sin(t * 210 + 5 * (q[:, 1] - sh[1]) * 30 + s) * sm(-.01, .03, t) * sm(cut_s, cut_s - .03, t); band = np.sin((p[:, 1] - hip[1]) * 95 + 1.3 * np.sin(2 * a)) * np.exp(-((p[:, 1] - hip[1] - .050) / .030) ** 2); return f + .0026 * band * (1 - arm) * (.6 + .4 * np.cos(a + .5))
    X = puffed(X, T, folds)
    for g in (neck, cuff, low): X, T = clip(X, T, g(X))
    set_in = lambda p: np.where((p[:, 1] > sh[1] - .046) & (p[:, 1] < sh[1] + .06), side(p)[:, 2] - sh[2] + .002 - .10 * (sh[1] - p[:, 1]) - 3 * np.maximum(0, sh[1] - .02 - p[:, 1]) ** 2, 1.); lines = [lambda p: neck(p) + .0085, lambda p: cuff(p) + .011, lambda p: low(p) + .013, set_in]; X, T = split(X, T, *lines); d = lambda p: np.minimum.reduce([*(np.abs(g(p)) for g in lines), np.full(len(p), FAR)])   # (neckband, sleeve hem, lower hem, and where the sleeve is set in)
    X = X + normals(X, T) * (.0011 * sm(.0095, .0080, np.abs(neck(X))) + .0006 * (sm(.0122, .0110, np.abs(cuff(X))) + sm(.0142, .0130, np.abs(low(X)))))[:, None]   # (a band and a hem are two cloths thick)
    out['shirt'] = (*turned(X, T, K['hung'](ch, X, T, K['S_'] + ['thigh_r', 'thigh_l'], True, times=16), both_(d(X), neck(X), cuff(X), low(X)), .0022, .012),)
    # ---- shorts
    wst = at('spine_01')[1] + .018; leg = lambda p: np.where(p[:, 1] < hip[1] - .012, (side(p) - hip) @ Dl - cut_l, -1.)
    def shorts(p): q = side(p); d = loft(p, [(hip[1] - .040, cx - .004, a - cx - .012, b + cx - .008, c - .022), (hip[1] + .02, cx, a - cx - .009, b + cx - .007, c - .0150), (wst + .02, cx, a - cx - .009, b + cx - .010, c - .0170)], 2.4); return blend(d, capsule(q, hip + V3(-.002, -.004, .002), hip + Dl * (cut_l + .035) + V3(.004, 0, .003), min(leg_r - .004, c - .010 - hip[2]), leg_e + .0085, (1, 1, 1.02)), .014)
    X, T = made(shorts, V3(-.14, hip[1] - cut_l - .06, -.20), V3(.16, wst + .03, .20), .0056, 3)
    def creased(p): q = side(p); t = (q - hip) @ Dl; r = q - hip - t[:, None] * Dl; a = np.arctan2(r[:, 2], r[:, 0]); s = np.sign(p[:, 2]); return .0032 * sm(.0, .09, t) * np.sin(3 * a + .9 * s + 9 * t) + .0026 * np.exp(-((t - .030) / .022) ** 2) * np.sin(t * 190 + 2.2 * a)
    X = puffed(X, T, creased)
    for g in (leg, lambda p: p[:, 1] - wst): X, T = clip(X, T, g(X))
    def round_(p): q = side(p); t = (q - hip) @ Dl; c = q - hip - t[:, None] * Dl; return t, np.arctan2(c[:, 2], c[:, 0]), np.linalg.norm(c, axis=1)
    def outer(p): t, a, l = round_(p); return np.where(t > -.01, (a - 1.45) * l, 1.)
    def pocket(p): q = side(p); return np.where((np.abs(q[:, 1] - hip[1] + .002) < .026) & (q[:, 0] > .03) & (q[:, 2] > .045), (q - (hip + V3(.030, .010, .038))) @ unit(V3(.55, .55, -.62)), 1.)
    lines = [lambda p: leg(p) + .015, outer, pocket, lambda p: np.where(p[:, 1] > hip[1] - .05, p[:, 2], 1.)]; X, T = split(X, T, *lines); seams = lambda p: np.minimum.reduce([*(np.abs(g(p)) for g in lines), np.full(len(p), FAR)])
    X = X + normals(X, T) * (.0009 * sm(.0160, .0148, np.abs(leg(X))))[:, None]
    out['shorts'] = (*turned(X, T, K['hung'](ch, X, T, K['L_'], True), both_(seams(X), leg(X)), .0024, .014),)
    # ---- below the knee everything is made once, for the right, and the left is its mirror
    def pair(name, X, T, W, mark):
        Wl = np.zeros_like(W)
        for b, i in ix.items(): Wl[:, ix[b[:-1] + 'l' if b.endswith('_r') else b]] += W[:, i]
        out[name + '_r'] = (X, T, W, mark); out[name + '_l'] = (X * [1, 1, -1] + (at('foot_l') - an * [1, 1, -1]), T[:, ::-1], Wl, mark)
    f = unit((ball - an) * [1, 0, 1]); w = np.cross(f, [0, 1., 0]); on = lambda a, b, y: an * [1, 0, 1] + f * a + w * b + V3(0, y, 0); local = lambda p: np.stack([(p - an * [1, 0, 1]) @ f, (p - an * [1, 0, 1]) @ w, p[:, 1]], 1); L = (ball - an) @ f; k = L / .0666; H = an[1]; sk = unit(kn - an)
    # a boot for walking in: a padded collar over the ankle, a tongue, laces, a rim of rubber, and a sole with a heel to it
    SH, TO = .0150, L + .046 * k   # how thick the sole is; where the toe ends
    wide = lambda a: np.interp(a, [-.036 * k, -.020, .010, .5 * L, L, L + .025, TO], [.0185, .0245, .0235, .0245, .0300, .0285, .0190]) * k; bend_ = lambda a: np.interp(a, [-.03, .3 * L, L, TO], [0, .001, -.001, -.0045])   # (the inner side of a foot is straighter than the outer)
    def upper(p):
        q = local(p); a, b, y = q.T; h = np.interp(a, [-.05, -.02, .012, .030, .5 * L + .02, L, L + .025, TO + .01], [.1, .1, .1, .066, .052, .042, .034, .020]) * np.array(1.); wd = np.maximum(wide(a), 1e-4); c = bend_(a); y0 = np.clip((y - .006) / np.maximum(h - .006, 1e-3), 0, None); r = np.abs((b - c) / (wd * .97)) ** 2.3 + np.where(y > .006, y0, 0) ** 2.6; d = (r ** (1 / 2.3) - 1) * np.minimum(wd, .03); d = np.maximum(d, np.maximum(-.034 * k - a, a - TO)); d = np.maximum(d, a - .034)   # the back half, as high as the ankle
        toe = [(on(.020, .001, .030), .0215, .030), (on(.55 * L, .0005, .0235), .0215, .0235), (on(L, bend_(L), .0215), .0265, .0205), (on(TO - .0225, bend_(TO), .0190), .0228, .0175)]; e = np.full(len(p), 9.)
        for (A, ra, ha), (B, rb, hb) in zip(toe[:-1], toe[1:]): u = B - A; t = np.clip((p - A) @ u / (u @ u), 0, 1); v = p - A - t[:, None] * u; rr = ra + (rb - ra) * t; hh = ha + (hb - ha) * t; e = np.minimum(e, (np.linalg.norm(np.stack([v @ f / rr, v @ w / rr, v[:, 1] / hh], 1), axis=1) - 1) * np.minimum(rr, hh))
        shaft = capsule(p, an + V3(-.002, -.012, 0), an + sk * .050 + V3(-.001, 0, 0), .0272 * k, .0278 * k); heel = capsule(p, on(-.0105, 0, .020), on(-.008, 0, .040), .0245 * k, .0245 * k); d = blend(blend(e, heel, .016), shaft, .014); return d
    X, T = made(upper, on(-.06, -.05, -.01) - V3(.02, 0, .02), on(TO, .05, H + .065) + V3(.03, 0, .03), .0033, 5); collar = lambda p: (p - an) @ sk - (.0235 + .22 * ((p - an) @ f)); X, T = clip(X, T, collar(X)); X, T = clip(X, T, .0060 - X[:, 1])
    q = local(X); pad = np.exp(-((collar(X) + .006) / .0055) ** 2) * sm(.030, .012, q[:, 0]); X = X + normals(X, T) * (.0024 * pad)[:, None]; front = lambda q: (q[:, 0] > .014) & (q[:, 0] < L - .002) & (q[:, 2] > .020); lines = [lambda p, e=e: (lambda q: np.where(front(q), q[:, 1] - e * (.0125 + .10 * np.maximum(0, .05 - q[:, 0])), 1.))(local(p)) for e in (1, -1)] + [lambda p: (lambda q: np.where(q[:, 2] > .010, q[:, 0] - (L + .010) + 9 * q[:, 1] ** 2, 1.))(local(p)), lambda p: (lambda q: np.where(q[:, 2] < H + .016, q[:, 0] + .004 + .35 * (q[:, 2] - .03), 1.))(local(p)), lambda p: collar(p) + .0125]; X, T = split(X, T, *lines)
    mark = np.minimum.reduce([*(np.abs(g(X)) for g in lines), np.full(len(X), FAR)]); WB = lambda X, T: K['hung'](ch, X, T, ['foot_r', 'ball_r', 'calf_r'], times=8); pair('shoe', *turned(X, T, WB(X, T), both_(mark, collar(X)), .003, .012))
    # the sole: one outline, straight up, a heel set apart from it, and a toe that is curled up a little
    def sole(p):
        q = local(p); a, b, y = q.T; c = bend_(a); u = np.clip(a, -.0115 * k, L + .0205 * k); e0 = np.hypot(a - np.clip(a, -.0115 * k, L + .0205 * k), b - c) - (np.interp(u, [-.0115 * k, .02, .5 * L, L, L + .0205 * k], [.0268, .0258, .0266, .0322, .0274]) * k); spring = .0035 * sm(L, TO, a); arch = .0045 * sm(.012, .020, a) * sm(.60 * L, .50 * L, a); d = both(e0, np.abs(y - spring - (SH + arch) / 2) - (SH - arch) / 2, .0025); groove = np.maximum(np.abs(y - spring - .0062) - .0009, -e0 - .0012); tread = np.maximum(np.abs(((a + .002) / .0098) % 1 - .5) * .0098 - .0017, y - spring - arch - .0022); return np.maximum(np.maximum(d, -groove), -tread)
    X, T = made(sole, on(-.05, -.045, -.004) - V3(.01, 0, .01), on(TO + .01, .045, .024) + V3(.01, 0, .01), .0026, 1); W = np.zeros((len(X), len(NAMES))); a = local(X)[:, 0]; u = sm(L - .012, L + .012, a); W[:, ix['ball_r']] = u; W[:, ix['foot_r']] = 1 - u; X[:, 1] = np.maximum(X[:, 1], 0); pair('sole', X, T, W, both_(np.full(len(X), FAR)))
    # laces: across, and a bow
    def skin_(t, b):   # where the boot is, out from inside the instep: t is how steeply
        y = np.linspace(.070, .010, 181); g = on(.004, 0, .014) + w * b + y[:, None] * (f * np.cos(t) + V3(0, np.sin(t), 0)); d = upper(g); i = np.argmax(d < 0); return g[i] + (f * np.cos(t) + V3(0, np.sin(t), 0)) * .0012
    ends = [(skin_(t, -.0125), skin_(t, .0125)) for t in np.linspace(1.02, .42, 5)]; path = []
    for i, (l, r) in enumerate(ends):
        path.append((l, r))
        if i: path += [(ends[i - 1][0], r), (ends[i - 1][1], l)]
    c0 = (ends[0][0] + ends[0][1]) / 2 + V3(0, .0015, 0); bow = [(c0, c0 + w * s * .013 + f * .004 + V3(0, .0035, 0)) for s in (1, -1)] + [(c0 + w * s * .013 + f * .004 + V3(0, .0035, 0), c0 + w * s * .006 + f * .011 + V3(0, -.0025, 0)) for s in (1, -1)]
    def lace(p): return np.minimum.reduce([np.minimum(capsule(p, a, (a + b) / 2 + V3(.0008, .0014, 0), .0014, .0014), capsule(p, (a + b) / 2 + V3(.0008, .0014, 0), b, .0014, .0014)) for a, b in path + bow])
    X, T = made(lace, c0 - V3(.03, .035, .025), c0 + V3(.06, .02, .025), .0011, 1); pair('lace', X, T, WB(X, T), both_(np.full(len(X), FAR)))
    # a sock, ribbed, turned over once
    up = np.linspace(.004, .058, 28); th = np.arange(40) / 40 * 2 * np.pi; fo = unit(np.cross(w, sk)) * np.sign(np.cross(w, sk) @ f); G = []
    cf = K['WEIGHT'][:K['BODY'], ix['calf_r']] + K['WEIGHT'][:K['BODY'], ix['foot_r']] > .6; B = ch.P[:K['BODY']][cf]; t = (B - an) @ sk; r0 = B - an - t[:, None] * sk; ang = np.arctan2(r0 @ w, r0 @ fo); R0 = np.linalg.norm(r0, axis=1)
    for i, h in enumerate(up):
        over = sm(.034, .036, h); row = []
        for a in th: z = np.exp(-((t - min(h, .058)) / .006) ** 2 - ((np.angle(np.exp(1j * (ang - a)))) / .35) ** 2); row.append((z @ R0) / max(z.sum(), 1e-9) + (.0022 + .0022 * over + .0005 * np.cos(a * 20)) * sm(.014, .026, h) - .006 * sm(.022, .012, h))
        row = np.array(row); row = (np.roll(row, 1) + 2 * row + np.roll(row, -1)) / 4; G.append(an + sk * h + np.outer(np.cos(th) * row, fo) + np.outer(np.sin(th) * row, w))
    X = np.array(G).reshape(-1, 3); i = np.arange(27 * 40).reshape(27, 40); j = np.roll(i, -1, 1); Q = np.stack([i, j, j + 40, i + 40], -1).reshape(-1, 4); T = tris(Q); N_ = normals(X, T); T = T if (N_ * (X - an - ((X - an) @ sk)[:, None] * sk)).sum() > 0 else T[:, ::-1]; X, T = clip(X, T, -.019 - collar(X)); h = (X - an) @ sk   # (and none of it lower in the boot than it takes to go in)
    pair('sock', *turned(X, T, K['hung'](ch, X, T, ['foot_r', 'calf_r'], times=6), both_(np.minimum(np.abs(h - .035), FAR), up[-1] - h), .0024, .010))
    return out
