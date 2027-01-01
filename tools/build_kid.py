"""A child’s head, hands and shins, for the app, from an open body.

  ~/.venvs/dino/bin/python tools/build_kid.py <mpfb2 folder> <faceunits folder> [--look <folder>]

Source: the MakeHuman / MPFB2 base mesh, its child shapes and its joint weights, and the face shapes `faceunits01` by Mika Suominen. Both CC0 1.0.
(They are found together in https://github.com/naver/anny under src/anny/data. None of that project’s code is used, nor its non-commercial data.)

What it does: blends the child shapes evenly (girl and boy, three peoples: no one in particular), then sculpts towards a simpler, drawn child: larger eyes, a small nose, soft planes, a round skull that
our own hair fits. It writes only what a dressed child shows: head and neck, forearms and hands, lower legs. Everything that is under clothes is thrown away as the file is read, and is never drawn or kept.
--look draws the head, a hand and a shin to look at while working.
"""
import base64, gzip, json, os, sys
import numpy as np

SRC, UNITS = sys.argv[1], sys.argv[2]
LOOK = sys.argv[sys.argv.index('--look') + 1] if '--look' in sys.argv else None
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'app/src/creatures/body/kid-big.ts')
sm = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))
gs = lambda d, s: np.exp(-(d / s) ** 2)


def read_obj(p):
    V, F, g = [], [], ''
    for l in open(p):
        s = l.split()
        if not s: continue
        if s[0] == 'v': V.append([float(x) for x in s[1:4]])
        elif s[0] == 'g': g = s[1]
        elif s[0] == 'f': F.append((g, [int(x.split('/')[0]) - 1 for x in s[1:]]))
    return np.array(V), F


def target(p, n):
    o = np.zeros((n, 3))
    for l in (gzip.open(p, 'rt') if p.endswith('.gz') else open(p)):
        a = l.split()
        if len(a) == 4 and a[0].isdigit(): o[int(a[0])] = [float(x) for x in a[1:]]
    return o


V, F = read_obj(os.path.join(SRC, '3dobjs/base.obj'))
n = len(V)
T = lambda p: target(os.path.join(SRC, 'targets', p + '.target.gz'), n)
U = lambda p: target(os.path.join(UNITS, p + '.target'), n)
P = V.copy()
for s in ('female', 'male'):
    for e in ('african', 'asian', 'caucasian'): P += T(f'macrodetails/{e}-{s}-child') / 6
    P += T(f'macrodetails/universal-{s}-child-averagemuscle-averageweight') / 2
GROUPS = json.load(open(os.path.join(SRC, 'mesh_metadata/basemesh_vertex_groups.json')))
RIG = json.load(open(os.path.join(SRC, 'rigs/standard/weights.default.json')))['weights']
joint = lambda k: P[GROUPS['joint-' + k][0][0]:GROUPS['joint-' + k][0][1] + 1].mean(0)
turn = lambda p: np.stack([p[..., 2], p[..., 1], -p[..., 0]], -1)   # x forward, y up, z to its right


def weight(names):
    o = np.zeros(n)
    for k, v in RIG.items():
        if any(k == q or k.startswith(q + '.') or q.endswith('*') and k.startswith(q[:-1]) for q in names):
            for i, x in v: o[i] += x
    return o


def pick(ok, groups=('body',)):
    f = [q for g, q in F if g in groups and ok[q].all()]
    u = np.unique(f); m = np.full(n, -1); m[u] = np.arange(len(u))
    return u, m[np.array(f)]


def normals(p, t):
    f = np.cross(p[t[:, 1]] - p[t[:, 0]], p[t[:, 2]] - p[t[:, 0]]); o = np.zeros_like(p)
    for i in range(3): np.add.at(o, t[:, i], f)
    return o / np.maximum(np.linalg.norm(o, axis=1, keepdims=True), 1e-12)


def tris(q): return np.concatenate([q[:, [0, 1, 2]], q[:, [0, 2, 3]]])


def rings(q, m):
    e = np.unique(np.sort(np.concatenate([q[:, [0, 1]], q[:, [1, 2]], q[:, [2, 3]], q[:, [3, 0]]]), 1), axis=0); d = np.zeros(m)
    np.add.at(d, e[:, 0], 1); np.add.at(d, e[:, 1], 1)
    def mean(x):
        o = np.zeros_like(x); np.add.at(o, e[:, 0], x[e[:, 1]]); np.add.at(o, e[:, 1], x[e[:, 0]])
        return o / np.maximum(d, 1).reshape(-1, *[1] * (x.ndim - 1))
    return e, mean

# ---- the head, in shares of its own height: u forward, v up from the chin to the crown, w out to its right (as child.ts has it)
Q = turn(P)
hw = weight(['head', 'jaw', 'neck01', 'neck02', 'neck03', 'eye', 'oculi*', 'orbicularis*', 'oris*', 'risorius*', 'levator*', 'special*', 'temporalis*', 'tongue*'])
CHIN, CROWN = 2.985, 4.88
A = 1 / (CROWN - CHIN)
to_head = lambda p: np.stack([(p[..., 0] - 0.462) * A - 0.055, (p[..., 1] - CHIN) * A, p[..., 2] * A], -1)
body = np.arange(n) < 13380
u_, quads = pick((hw > 0.5) & body)
H0 = to_head(Q[u_])
# the two sides alike
mir = np.array([np.argmin(((H0 * [1, 1, -1] - p) ** 2).sum(1)) for p in H0])
H0 = (H0 + H0[mir] * [1, 1, -1]) / 2
edges, mean = rings(quads, len(u_))
at = {k: i for i, k in enumerate(u_)}
E0 = (joint('l-eye') * [0, 1, 0]); E0 = turn(joint('r-eye')); E0 = to_head(E0); E0[2] = abs(E0[2])
BALL = (lambda b: (b[:, 1].max() - b[:, 1].min()) / 2)(to_head(Q[14598:14670])) * 1.0


def round_head(p):
    """how far a place lies outside the plain round head of a drawn child: a skull, a full brow, soft cheeks, a small chin"""
    d = None
    for c, r, k in (((-0.055, 0.585, 0), (0.43, 0.42, 0.39), 0.04), ((0.070, 0.61, 0), (0.298, 0.30, 0.3315), 0.07), ((0.040, 0.385, 0), (0.300, 0.334, 0.3150), 0.08), ((0.125, 0.262, 0.112), (0.145, 0.130, 0.112), 0.13), ((0.172, 0.092, 0), (0.088, 0.072, 0.082), 0.11)):
        q = (np.stack([p[:, 0], p[:, 1], np.abs(p[:, 2]) if c[2] else p[:, 2]], 1) - c) / r; a = np.linalg.norm(q, axis=1); b = np.linalg.norm(q / r, axis=1); e = a * (a - 1) / np.maximum(b, 1e-6)
        if d is None: d = e
        else: h = np.clip(0.5 + 0.5 * (d - e) / k, 0, 1); d = d * (1 - h) + e * h - k * h * (1 - h)
    return d


def about(p):
    """seen from the middle of the head at its own height (above the eyes, from one place): that middle, how far off, which way"""
    c = np.stack([np.zeros(len(p)), np.minimum(p[:, 1], 0.45), np.zeros(len(p))], 1); v = p - c; l = np.linalg.norm(v, axis=1); return c, l, v / np.maximum(l, 1e-9)[:, None]


def reach(c, d):
    """how far the plain round head goes that way"""
    a, b = np.zeros(len(d)), np.full(len(d), 1.2)
    for _ in range(26): m = (a + b) / 2; o = round_head(c + d * m[:, None]) > 0; b = np.where(o, m, b); a = np.where(o, a, m)
    return (a + b) / 2


def poly(c, d, deg=7): h = (c[:, 1] + d[:, 1] * 0.5) * 2 - 1; return np.stack([d[:, 0] ** i * h ** j for i in range(deg + 1) for j in range(deg + 1 - i)], 1)


LIFE = None   # the smooth shape of the living head, found once


def warp(p):
    """from life to a drawn child: its features are put where a drawn face has them; then the smooth shape under them is exchanged for the plain round one, and they stand on it, each as high as we want it; and the lids are laid on larger eyes"""
    global LIFE
    s = np.where(p[:, 2] < 0, -1.0, 1.0); x = p * np.stack([np.ones_like(s), np.ones_like(s), s], 1)
    # the lids, as they lie on the ball of the eye: how far up, how far out, how far off it
    e = (x - E0) / BALL; rho = np.linalg.norm(e, axis=1); pitch = np.arcsin(np.clip(e[:, 1] / np.maximum(rho, 1e-6), -1, 1)); yaw = np.arctan2(e[:, 2], e[:, 0])
    x[:, 1] = np.where(x[:, 1] < 0, x[:, 1], np.interp(x[:, 1], *zip(*HEIGHTS)))
    for c, r, k in PUSH: g = np.exp(-(((x - c) / r) ** 2).sum(1))[:, None]; x = x + (x - c) * (np.array(k) - 1) * g
    for c, r, d in MOVE: g = np.exp(-(((x - c) / r) ** 2).sum(1))[:, None]; x = x + np.array(d) * g
    c, l, d = about(x); ear = EAR(*x.T)
    if LIFE is None:
        ok = (~INSIDE) & (ear < 0.05) & ((x[:, 1] > 0.28) | (x[:, 0] > 0.08) & (x[:, 1] > 0.02)) & (rho > 1.3); LIFE = np.linalg.lstsq(poly(c, d)[ok], l[ok], rcond=None)[0]
    on = np.maximum(sm(0.22, 0.38, x[:, 1]), sm(-0.035, 0.03, x[:, 1]) * sm(0.02, 0.16, x[:, 0]))
    rel = l - poly(c, d) @ LIFE; gain = 0.25 + ear * 0.9
    for m, r, k in KEEP: gain = gain + (k - 0.25) * np.exp(-(((x - m) / r) ** 2).sum(1))
    gain = gain * (1 - sm(0.56, 0.70, x[:, 1])); y = c + d * (reach(c, d) + rel * np.clip(gain, 0, 1.2))[:, None]
    x = x + (y - x) * on[:, None]
    pt = np.sign(pitch) * np.interp(np.abs(pitch), *zip(*LIDS)); q = EYE + RE * rho[:, None] * np.stack([np.cos(pt) * np.cos(yaw), np.sin(pt), np.cos(pt) * np.sin(yaw)], 1); k = (1 - sm(1.06, 1.50, rho)) * sm(-0.2, 0.3, e[:, 0])
    x = x + (q - x) * k[:, None]
    return x * np.stack([np.ones_like(s), np.ones_like(s), s], 1)


LIDS = [(0, 0), (0.36, 0.64), (1.2, 1.25), (1.6, 1.6)]   # how far up (or down) a place on a lid lies in life, and here
EYE = np.array([0.214, 0.430, 0.158])   # where an eye turns, and how big it is
RE = 0.102
HEIGHTS = [(0, 0), (0.09, 0.090), (0.172, 0.200), (0.27, 0.300), (0.375, 0.368), (0.4838, 0.430), (0.60, 0.55), (1, 1)]
# (middle, how far it reaches, how much larger)
PUSH = [((0.40, 0.305, 0), (0.16, 0.075, 0.085), (1, 0.95, 0.70)),        # the nose, narrower at its wings
        ((0.25, 0.408, 0.1344), (0.2, 0.105, 0.100), (1, 1.50, 1.50)),       # the eyes
        ((0.36, 0.200, 0), (0.12, 0.055, 0.12), (1, 0.80, 0.94)),           # the lips
        ((-0.10, 0.38, 0.385), (0.12, 0.13, 0.07), (1.15, 1.30, 1.0))]      # the ears
MOVE = [((0.24, 0.41, 0.140), (0.3, 0.14, 0.13), (0, 0, 0.0256)), ((-0.10, 0.38, 0.385), (0.16, 0.16, 0.10), (0.06, 0.03, 0))]
# how much of its height each feature keeps
KEEP = [((0.40, 0.300, 0), (0.15, 0.085, 0.07), 0.62), ((0.36, 0.2, 0), (0.15, 0.05, 0.11), 0.16), ((0.25, 0.408, 0.16), (0.2, 0.09, 0.12), 0.55)]
EAR = lambda u, v, w: gs(u + 0.07, 0.10) * gs(v - 0.40, 0.14) * sm(0.34, 0.39, w)
INSIDE = np.zeros(len(u_), bool)
# the lining of the mouth, and the sockets: what can be reached from their backs without crossing the line where the lips (or the lids) meet
def reached(seed, stop):
    nb = [[] for _ in range(len(u_))]
    for a, b in edges: nb[a].append(b); nb[b].append(a)
    got = set(seed); todo = list(seed)
    while todo:
        for j in nb[todo.pop()]:
            if j not in got and j not in stop: got.add(j); todo.append(j)
    return got




def loop(a, b):
    """the line of edges that goes on straight from a to b, until it comes back"""
    nb = [set() for _ in range(len(u_))]; of = [set() for _ in range(len(u_))]
    for x, y in edges: nb[x].add(y); nb[y].add(x)
    for i, f in enumerate(quads):
        for x in f: of[x].add(i)
    o = [a, b]
    while len(o) < 200:
        x, y = o[-2:]; side = of[x] & of[y]; go = [z for z in nb[y] if z != x and not (of[y] & of[z] & side)]
        if len(nb[y]) != 4 or len(go) != 1 or go[0] == o[0]: break
        o.append(go[0])
    return o


start = at[520]; LINES = max((loop(start, b) for a, b in [*edges, *edges[:, ::-1]] if a == start and abs(H0[b][2]) > 1e-4), key=len)
MOUTH = reached([at[690]], LINES); print('mouth', len(MOUTH), 'line', len(LINES), H0[LINES][:, 2].max().round(3))


def relax(x, times=14):
    """planes made soft, away from whatever is a feature"""
    a = np.abs(x) * [0, 0, 1] + x * [1, 1, 0]; keep = np.zeros(len(x))
    for m, r in (((0.40, 0.310, 0), (0.14, 0.07, 0.075)), (tuple(EYE + [0.08, 0, 0]), (0.14, 0.125, 0.135))): keep = np.maximum(keep, np.exp(-(((a - m) / r) ** 4).sum(1)))
    keep = np.maximum(keep, np.clip(EAR(*a.T) * 3, 0, 1)); keep[INSIDE] = 1; rim = np.zeros(len(x), bool); rim[RIM] = True; keep[rim] = 1
    k = (1 - keep)[:, None] * 0.5
    for _ in range(times): x = x + (mean(x) - x) * k
    c, l, d = about(x); on = np.maximum(sm(0.25, 0.40, x[:, 1]), sm(-0.01, 0.05, x[:, 1]) * sm(0.02, 0.16, x[:, 0])) * (1 - np.clip(keep * 1.4, 0, 1))
    return x + (c + d * reach(c, d)[:, None] - x) * on[:, None]


def shaped(h0):
    x = relax(warp(h0)); m = INSIDE   # (the lining of the mouth is drawn in, so that it never shows through a cheek)
    x[m] = np.stack([np.minimum(x[m][:, 0] - 0.012, 0.9), 0.200 + (x[m][:, 1] - 0.200) * 0.8, x[m][:, 2] * 0.62], 1); line = np.zeros(len(x), bool); line[LINES] = True
    return x


es = np.sort(np.concatenate([quads[:, [0, 1]], quads[:, [1, 2]], quads[:, [2, 3]], quads[:, [3, 0]]]), 1); _, where, many = np.unique(es, axis=0, return_index=True, return_counts=True); RIM = np.unique(es[where[many == 1]])   # the open edges
INSIDE[list(MOUTH)] = True


# ---- what a face does: how each place moves for a smile, an open mouth and a shut eye (the shapes are `faceunits01`, and go through the same change as the head)
even = lambda d: (d + d[mir] * [1, 1, -1]) / 2
H = shaped(H0)
H[LINES, 1] = 0.2055; H[LINES, 0] = 0.3065 - 0.9 * np.maximum(0, np.abs(H[LINES, 2]) - 0.03) ** 2   # the lips lie shut, one against the other, for good: what opens is drawn
mouthward = (1 - 0.0) * sm(0.10, 0.24, H[:, 0]); aw = np.abs(H[:, 2]); wide = 0.088   # a smile is one clean curve: its corners go up and out, and the cheek rises over them
curve = np.minimum(aw / wide, 1) ** 2 * np.exp(-(np.maximum(0, aw - wide) / 0.055) ** 2) * gs(H[:, 1] - 0.205, 0.075) * mouthward; cheek = gs(aw - 0.185, 0.075) * gs(H[:, 1] - 0.285, 0.065) * mouthward
SMILE = np.stack([-0.014 * curve + 0.016 * cheek, 0.052 * curve + 0.016 * cheek, np.sign(H[:, 2]) * (0.026 * np.minimum(aw / wide, 1) * gs(H[:, 1] - 0.205, 0.07) * np.exp(-(np.maximum(0, aw - wide) / 0.06) ** 2) * mouthward + 0.010 * cheek)], 1); SMILE[:, 1] -= 0.010 * gs(aw, 0.05) * gs(H[:, 1] - 0.19, 0.05) * mouthward
raw = even(turn(U('jawOpen'))[u_]); jw = np.clip(-raw[:, 1] / -raw[:, 1].min(), 0, 1); lipw = gs(H[:, 1] - 0.20, 0.045) * gs(H[:, 2], 0.13); soft = gs(H[:, 1] - 0.205, 0.075) * gs(H[:, 2], 0.17) * mouthward; JAW = np.clip(jw ** 0.7 * (1 - np.maximum(soft, lipw)) + sm(0.30, 0.10, H[:, 1]) * np.maximum(soft, lipw), 0, 1)   # (how much a place goes with the jaw. The lips are never parted in the shape: an open mouth is painted on a chin that goes down, soft and round, and no mask falls open)


def ringed(i):
    o = max((loop(i, b) for a, b in [*edges, *edges[:, ::-1]] if a == i), key=lambda q: -np.ptp(np.linalg.norm((H0[q] - E0) / BALL, axis=1)) + (len(q) > 18) * 9); return o


eyeward = lambda x: (lambda e: (np.arcsin(np.clip(e[:, 1] / np.maximum(np.linalg.norm(e, axis=1), 1e-9), -1, 1)), np.arctan2(e[:, 2], e[:, 0]), np.linalg.norm(e, axis=1)))((x * [1, 1, 0] + np.abs(x) * [0, 0, 1] - EYE) / RE)
LID = ringed(1040); pt, yw, rr = eyeward(H); up = [i for i in LID if pt[i] > 0]; dn = [i for i in LID if pt[i] <= 0]
edge = lambda q: (lambda o: lambda y: np.interp(y, yw[o], pt[o]))(np.array(q)[np.argsort(yw[q])])
# the upper lid, as it grows, folds over its own edge. Here it is one plain surface that goes up from the edge, and the edge comes down a little over the ball
PU = edge(up)(yw); hump = np.clip((yw - yw[LID].min()) / np.ptp(yw[LID]), 0, 1); hump = 4 * hump * (1 - hump); HOOD = (~INSIDE) & (rr > 1.045) & (rr < 1.9) & (pt > PU - 0.24 * hump) & (pt > 0) & (H[:, 0] > EYE[0]); LOWER = 0.07 * hump
p2 = np.where(HOOD, np.maximum(pt, PU + 0.62 * np.maximum(0, rr - 1.075)) - LOWER * (1 - sm(1.1, 1.7, rr)), pt); s_ = np.where(H[:, 2] < 0, -1, 1)
H = np.where(HOOD[:, None], EYE * [1, 1, 0] + np.stack([np.cos(p2) * np.cos(yw), np.sin(p2), np.cos(p2) * np.sin(yw)], 1) * (RE * rr)[:, None] + [0, 0, EYE[2]], H * [1, 1, 0] + np.abs(H) * [0, 0, 1]); H[:, 2] *= s_
soft_ = HOOD | ((rr < 2.3) & (rr > 1.3) & (pt > PU - 0.3) & (H[:, 0] > EYE[0]) & ~INSIDE); soft_[LID] = False; soft_ &= rr > 1.12
for _ in range(10): H = H + (mean(H) - H) * (0.5 * soft_)[:, None]
pt, yw, rr = eyeward(H); up = [i for i in LID if pt[i] > 0]; dn = [i for i in LID if pt[i] <= 0]
PU, PL = edge(up)(yw), edge(dn)(yw); near = (1 - sm(1.22, 1.60, rr)) * (np.cos(yw) > 0.1) * (H[:, 0] > EYE[0]); ends = [yw[LID].min(), yw[LID].max()]
across = np.clip((yw - ends[0]) / (ends[1] - ends[0]), 0, 1); hill = 4 * across * (1 - across); beyond = sm(0.5, 0, np.maximum(ends[0] - yw, yw - ends[1]))
mid = (PU + PL) / 2; above = pt > mid; w_up = np.where(above, np.clip(1 - (pt - PU) / (0.90 - PU), 0, 1) ** 1.3, 0) * near * beyond; w_dn = np.where(~above, np.clip(1 - (PL - pt) / (PL + 1.1), 0, 1), 0) * near * beyond
LASH = np.where(above & ~INSIDE, np.clip(1.15 - (pt - PU) / 0.17, 0, 1), 0) * (near > 0.4) * sm(0.12, 0.0, np.maximum(ends[0] - yw, yw - ends[1])) * sm(-0.05, 0.25, across)   # how near the lashes
LINING = (near > 0) & (rr < 1.02)
SHUT = (PL + 0.07 + 0.11 * hill - PU) * w_up + 0.08 * hill * w_dn                    # asleep, or a blink: a soft line that hangs
M = PL * 0.6 + PU * 0.4 - 0.16 + 0.42 * hill; GLAD = (M - PU) * w_up + (M - PL + 0.02) * w_dn   # laughing: one that arches
LINE = [round(float(v), 3) for v in np.polyfit(yw[up], pt[up], 4)[::-1]]   # the curve the lashes are drawn along
if __name__ == '__main__': print('lash line', LINE, 'off by', np.abs(np.polyval(LINE[::-1], yw[up]) - pt[up]).max().round(3)); print('lid', len(LID), 'from', np.round(ends, 2), 'open', PU[LID].max().round(2), PL[LID].min().round(2), 'smile', np.abs(SMILE).max(0).round(3))


def face(smile=0., jaw=0., lid=0., glad=0.):
    x = H + SMILE * smile + JAW[:, None] * jaw * np.array([-0.030, -0.105, 0]); s = np.where(x[:, 2] < 0, -1, 1); t = SHUT * lid + GLAD * glad; on = np.abs(t) > 1e-5
    e = np.stack([x[:, 0], x[:, 1], np.abs(x[:, 2])], 1) - EYE; r = np.linalg.norm(e, axis=1); p2 = np.arcsin(np.clip(e[:, 1] / r, -1, 1)) + t; y2 = np.arctan2(e[:, 2], e[:, 0]); r = r + (np.where(t < 0, RE * 1.24, np.minimum(r, RE * 1.12)) - r) * np.clip(np.abs(t) * 1.6, 0, 1); q = EYE + r[:, None] * np.stack([np.cos(p2) * np.cos(y2), np.sin(p2), np.cos(p2) * np.sin(y2)], 1); q[:, 2] *= s
    return np.where(on[:, None], q, x)

# ---- an arm from the sleeve to the fingertips, and a leg from the hem of the shorts to inside the sock, laid along the bones our child already has (child.ts, SIZE.big and childOf)
K_, HIP, SHO, ARM, OUT_, HZ, FZ = 0.196, 0.508, 0.770, 0.428, 0.0715, 0.044, 0.048
DOWN = np.array([0, -0.77, 0.638]); DOWN = DOWN / np.linalg.norm(DOWN) * np.linalg.norm([0, -0.77, 0.638])
sho = np.array([-0.006, SHO - 0.031, OUT_]); elb = sho + DOWN * ARM * 0.42; wri = elb + DOWN * ARM * 0.366
bone = (HIP - 0.045) * 0.5; hipj = np.array([0, HIP - 0.004, HZ]); kne = np.array([0.006, HIP - 0.004 - bone, (HZ + FZ) / 2]); ank = np.array([-0.004, 0.042, FZ])
unit = lambda v: v / np.linalg.norm(v)
frame = lambda ax, fr: (lambda a: (lambda f: np.stack([a, f, np.cross(a, f)]))(unit(fr - a * (fr @ a))))(unit(ax))
j = lambda k: turn(joint(k))


def about_axis(ax, t): ax = unit(ax); c, s = np.cos(t), np.sin(t); X = np.array([[0, -ax[2], ax[1]], [ax[2], 0, -ax[0]], [-ax[1], ax[0], 0]]); return np.eye(3) + s * X + (1 - c) * X @ X


def girth(x, a, b, prof):
    """as thick as we want it at each place along a bone: prof gives (how far along, half as wide)"""
    d = unit(b - a); l = np.linalg.norm(b - a); t = ((x - a) @ d) / l; c = a + np.outer(t * l, d); r = np.linalg.norm(x - c, axis=1); have = []
    for u, want in prof: k = np.abs(t - u) < 0.07; have.append((u, want / np.median(r[k])))
    return c, t, np.interp(t, *zip(*have))


SPREAD = 1.0
X0 = turn(P + 0.7 * T('hands/r-hand-fingers-diameter-incr') + 0.5 * T('hands/r-hand-fingers-length-decr') + 0.9 * T('hands/r-hand-fingers-distance-decr'))
up_w, fore_w, hand_w = weight(['upperarm*']), weight(['lowerarm*']), weight(['wrist', 'metacarpal*', 'finger*'])
right = P[:, 0] < 0
S_, E_, W_ = j('r-shoulder'), j('r-elbow'), j('r-hand'); k3, k2, k5 = j('r-finger-3-1'), j('r-finger-2-1'), j('r-finger-5-1')
tu = (X0 - S_) @ unit(E_ - S_) / np.linalg.norm(E_ - S_)
a_, aq = pick((up_w * (tu > 0.44) + fore_w + hand_w > 0.5) & body & right)
x = X0[a_]; wh = np.clip(hand_w[a_], 0, 1)
# the fingers, at rest: each a little more curled than the one before
across = unit(k2 - k5); back = unit(np.cross(k3 - W_, across))
for f, (b1, b2, b3) in {2: (0.34, 0.52, 0.30), 3: (0.50, 0.62, 0.36), 4: (0.60, 0.68, 0.40), 5: (0.66, 0.70, 0.40)}.items():
    for seg, ang in ((3, b3), (2, b2), (1, b1)):
        o = j(f'r-finger-{f}-{seg}'); w = np.clip(weight([f'finger{f}-{s}' for s in range(seg, 4)])[a_] * right[a_], 0, 1); x = x + ((x - o) @ about_axis(across, ang).T + o - x) * w[:, None]
# the fingers closer together, and the thumb nearer the hand
fdir = unit(k3 - W_)
for f, sp in {2: -0.06, 4: 0.07, 5: 0.17}.items(): o = j(f'r-finger-{f}-1'); w = np.clip(weight([f'finger{f}-'+'*'])[a_], 0, 1) * right[a_]; x = x + ((x - o) @ about_axis(back, SPREAD * sp).T + o - x) * w[:, None]
o = j('r-finger-1-1'); w = np.clip(weight(['finger1-*'])[a_], 0, 1); x = x + ((x - o) @ (about_axis(fdir, 0.35) @ about_axis(back, SPREAD * -0.22)).T + o - x) * w[:, None]
# the whole arm, straightened along our bones: the upper arm, then the forearm with the turn of the wrist spread along it, then the hand
ua, fa = unit(E_ - S_), unit(W_ - E_); Mu = frame(ua, fa); Mf = frame(fa, -ua); D1 = unit(DOWN); ours = frame(D1, np.array([1.0, 0, 0])); HAND = 0.0920
ku = np.linalg.norm(elb - sho) / np.linalg.norm(E_ - S_); kf = np.linalg.norm(wri - elb) / np.linalg.norm(W_ - E_); kh = HAND / np.linalg.norm(j('r-finger-3-4') - W_)
Ru, Rf = ours.T @ Mu, ours.T @ Mf
out = np.array([0, 0.638, 0.77]); out = unit(out - D1 * (out @ D1)); Mh = np.stack([fdir, unit(across - fdir * (across @ fdir)), np.cross(fdir, unit(across - fdir * (across @ fdir)))]); To = np.stack([D1, unit(np.array([1.0, 0, 0]) * 0.80 - out * 0.60), np.cross(D1, unit(np.array([1.0, 0, 0]) * 0.80 - out * 0.60))]); Rh = To.T @ Mh
a0 = Rf @ across; a1 = Rh @ across; roll = np.arctan2(np.cross(a0, a1) @ D1, a0 @ a1)
t = np.clip((x - E_) @ fa / np.linalg.norm(W_ - E_), 0, 1); xf = (x - E_) @ Rf.T * kf; c1, s1 = np.cos(roll * sm(0.1, 1, t)), np.sin(roll * sm(0.1, 1, t)); ax = np.outer(xf @ D1, D1); pr = xf - ax; xf = elb + ax + pr * c1[:, None] + np.cross(D1, pr) * s1[:, None]
xu = sho + (x - S_) @ Ru.T * ku; xh = wri + (x - W_) @ Rh.T * kh
wu = np.clip(up_w[a_], 0, 1); wu = wu * (1 - 0.0); wm = np.clip(1 - wu - wh, 0, 1)
Uc, tq, g = girth(xu, sho, elb, [(0.5, 0.0215), (0.75, 0.0200), (0.95, 0.0185)]); xu = Uc + (xu - Uc) * g[:, None]
Uc, tq, g = girth(xf, elb, wri, [(0.05, 0.0178), (0.25, 0.0180), (0.6, 0.0150), (0.92, 0.0118)]); xf = Uc + (xf - Uc) * g[:, None]
ARMX = xu * wu[:, None] + xf * wm[:, None] + xh * wh[:, None]; ARMW = np.stack([wu, wm, wh], 1)
# the leg
H_, N_, L_ = j('r-upper-leg'), j('r-knee'), j('r-ankle'); tw, sw, fw = weight(['upperleg*']), weight(['lowerleg*']), weight(['foot*', 'toe*'])
tu = (X0 - H_) @ unit(N_ - H_) / np.linalg.norm(N_ - H_); td = (X0 - N_) @ unit(L_ - N_) / np.linalg.norm(L_ - N_)
l_, lq = pick((((tw > 0.5) & (tu > 0.52)) | ((sw > 0.5) & (td < 0.86))) & body & right)
y = X0[l_]; fwd = np.array([1.0, 0, 0]); Ma, Mb = frame(N_ - H_, fwd), frame(L_ - N_, fwd); Oa, Ob = frame(kne - hipj, fwd), frame(ank - kne, fwd)
yu = hipj + (y - H_) @ (Oa.T @ Ma).T * np.linalg.norm(kne - hipj) / np.linalg.norm(N_ - H_); yd = kne + (y - N_) @ (Ob.T @ Mb).T * np.linalg.norm(ank - kne) / np.linalg.norm(L_ - N_)
Uc, tq, g = girth(yu, hipj, kne, [(0.58, 0.0315), (0.75, 0.0290), (0.97, 0.0262)]); yu = Uc + (yu - Uc) * g[:, None]
Uc, tq, g = girth(yd, kne, ank, [(0.03, 0.0268), (0.30, 0.0270), (0.60, 0.0205), (0.82, 0.0165)]); yd = Uc + (yd - Uc) * g[:, None]
ws = np.clip(sw[l_] / np.maximum(sw[l_] + tw[l_], 1e-6), 0, 1); LEGX = yu * (1 - ws)[:, None] + yd * ws[:, None]; LEGW = np.stack([1 - ws, ws], 1)


# ---- the neck, drawn in to the slender one our child has, and long enough to end inside the collar
nk = np.clip(weight(['neck01', 'neck02', 'neck03'])[u_] / np.maximum(hw[u_], 1e-6), 0, 1)
for _ in range(6): nk = nk + (mean(nk) - nk) * 0.5
thin = np.clip(nk * sm(0.27, 0.07, H[:, 1]), 0, 1); mid_u = np.interp(H[:, 1], [-0.1, 0.2], [-0.115, -0.085])
H[:, 0] = H[:, 0] + (mid_u + (H[:, 0] + 0.085) * 0.50 - H[:, 0]) * thin; H[:, 2] *= 1 - 0.43 * thin
low = H[:, 1] < 0; H[low, 1] = H[low, 1] * (1 + 1.3 * thin[low])


def flip(t, x, c):
    """every face turned outwards"""
    f = np.cross(x[t[:, 1]] - x[t[:, 0]], x[t[:, 2]] - x[t[:, 0]]); g = x[t].mean(1) - c(x[t].mean(1)); return t if (np.einsum('ij,ij->i', f, g) > 0).mean() > 0.5 else t[:, ::-1]


def shade(x, t, dirs=48, px=170):
    """how open each place is to the sky all round: seen from many sides, is it hidden?"""
    N = normals(x, t); got = np.zeros(len(x)); all_ = np.zeros(len(x)); c = (x.min(0) + x.max(0)) / 2; span = np.linalg.norm(x.max(0) - x.min(0)) * 1.02
    for i in range(dirs):
        y = 1 - 2 * (i + 0.5) / dirs; r = np.sqrt(1 - y * y); g = i * 2.39996; d = np.array([r * np.cos(g), y, r * np.sin(g)]); a = unit(np.cross(d, [0.3, 0.9, 0.2])); b = np.cross(d, a); q = np.stack([(x - c) @ a, (x - c) @ b], 1) / span * px + px / 2; z = (x - c) @ d; Z = np.full((px + 2, px + 2), -9.0)
        m = 5
        for u in range(m + 1):
            for v in range(m + 1 - u):
                w = np.array([u, v, m - u - v]) / m; Q = (q[t] * w[None, :, None]).sum(1); zz = (z[t] * w).sum(1); np.maximum.at(Z, (np.round(Q[:, 0]).astype(int), np.round(Q[:, 1]).astype(int)), zz)
        k = np.maximum(0, N @ d); I = np.round(q).astype(int); got += k * (z > Z[I[:, 0], I[:, 1]] - span * 0.022); all_ += k
    return np.clip(got / np.maximum(all_, 1e-6), 0, 1)


def fewer(x, t, want, keep):
    """the same skin in fewer faces, for far off: an edge at a time is closed where that changes the shape least (each point that stays is one of the old ones)"""
    import heapq
    t = [list(map(int, f)) for f in t]; of = [set() for _ in x]
    for i, f in enumerate(t):
        for a in f: of[a].add(i)
    Qs = np.zeros((len(x), 4, 4))
    for f in t:
        m = np.cross(x[f[1]] - x[f[0]], x[f[2]] - x[f[0]]); l = np.linalg.norm(m)
        if l < 1e-14: continue
        m = m / l; p = np.append(m, -m @ x[f[0]]); K = np.outer(p, p) * l
        for a in f: Qs[a] += K
    alive = len(t); dead = [False] * len(t); ver = [0] * len(x); gone = [False] * len(x); hp = []
    def put(a, b):   # a goes into b
        v = np.append(x[b], 1); c = v @ (Qs[a] + Qs[b]) @ v + 1e-9 * np.sum((x[a] - x[b]) ** 2); heapq.heappush(hp, (c * keep[a], a, b, ver[a], ver[b]))
    for f in t:
        for i in range(3): put(f[i], f[i - 1]); put(f[i - 1], f[i])
    while alive > want and hp:
        c, a, b, va, vb = heapq.heappop(hp)
        if gone[a] or gone[b] or ver[a] != va or ver[b] != vb: continue
        na = {v for i in of[a] for v in t[i]} - {a}; nb = {v for i in of[b] for v in t[i]} - {b}; both_ = [i for i in of[a] if b in t[i]]
        if len(na & nb) != 2 or len(both_) != 2: continue
        ok = True
        for i in of[a]:
            if i in both_: continue
            f = t[i]; g = [b if v == a else v for v in f]; n0 = np.cross(x[f[1]] - x[f[0]], x[f[2]] - x[f[0]]); n1 = np.cross(x[g[1]] - x[g[0]], x[g[2]] - x[g[0]])
            if n0 @ n1 <= 0.25 * np.linalg.norm(n0) * np.linalg.norm(n1): ok = False; break
        if not ok: continue
        for i in both_:
            dead[i] = True; alive -= 1
            for v in t[i]: of[v].discard(i)
        for i in list(of[a]): t[i] = [b if v == a else v for v in t[i]]; of[b].add(i)
        of[a] = set(); gone[a] = True; Qs[b] += Qs[a]; ver[b] += 1
        for v in {v for i in of[b] for v in t[i]} - {b}: put(v, b); put(b, v)
    return np.array([f for i, f in enumerate(t) if not dead[i]])


if __name__ == '__main__':
    b64 = lambda a: base64.b64encode(a.tobytes()).decode(); i16 = lambda a, s: b64(np.round(a * s).astype('<i2')); u8 = lambda a: b64(np.clip(np.round(a), 0, 255).astype('u1'))
    shown = quads[~np.isin(quads, list(MOUTH)).any(1)]; th = flip(tris(shown), H, lambda m: np.array([0, 0.45, 0])); ta = flip(tris(aq), ARMX, lambda m: sho + np.outer((m - sho) @ D1, D1)); axis = lambda m: np.stack([np.interp(-m[:, 1], [-hipj[1], -kne[1], -ank[1]], [hipj[i], kne[i], ank[i]]) for i in range(3)], 1); tl = flip(tris(lq), LEGX, axis)
    keep = np.ones(len(H)); keep[LID] = 30; keep[LINES] = 1e6; keep[np.linalg.norm(np.abs(H) * [0, 0, 1] + H * [1, 1, 0] - EYE, axis=1) < RE * 1.5] *= 6; keep[RIM] = 1e6
    face_ = {'open': shade(H, th), 'lash': LASH}; print('head', len(H), len(th), 'arm', len(ARMX), len(ta), 'leg', len(LEGX), len(tl))
    def part(x, t, sizes, keep): L = [t] + [fewer(x, t, s, keep) for s in sizes]; print([len(q) for q in L]); return [b64(q.astype('<u2')) for q in L]
    def rimmed(x, q):
        e = np.sort(np.concatenate([q[:, [0, 1]], q[:, [1, 2]], q[:, [2, 3]], q[:, [3, 0]]]), 1); u, c = np.unique(e, axis=0, return_counts=True); k = np.ones(len(x)); k[u[c == 1].ravel()] = 1e6; return k
    out = {'head': {'at': i16(H, 16000), 'open': u8(face_['open'] * 255), 'neck': u8(nk * 255), 'smile': b64(np.clip(np.round(SMILE * 1500), -127, 127).astype('i1')), 'jaw': u8(JAW * 255), 'shut': b64(np.clip(np.round(SHUT * 100), -127, 127).astype('i1')), 'glad': b64(np.clip(np.round(GLAD * 100), -127, 127).astype('i1')), 'lash': u8(LASH * 255), 'inside': u8(INSIDE * 1.0 + 2 * (LINING & ~INSIDE)), 'tri': part(H, th, (3000, 1100), keep)},
           'arm': {'at': i16(ARMX, 32000), 'open': u8(shade(ARMX, ta) * 255), 'wt': u8(ARMW.ravel() * 255), 'tri': part(ARMX, ta, (1500, 420), rimmed(ARMX, aq))},
           'leg': {'at': i16(LEGX, 32000), 'wt': u8(LEGW.ravel() * 255), 'tri': part(LEGX, tl, (500, 160), rimmed(LEGX, lq))}}
    t = '// Made by tools/build_kid.py; never edited by hand. The head, an arm and a leg of the biggest child, shaped from the MakeHuman / MPFB2 base mesh (CC0 1.0) and the face shapes faceunits01 by Mika Suominen (CC0 1.0).\n// Only what a dressed child shows is here. Numbers are packed small (kid.ts reads them): places in heads or in heights, then how open to the light, what bones it hangs on, and how it moves as the face does.\n'
    t += f'export const EYE: [number, number, number] = [{", ".join(str(round(float(v), 4)) for v in EYE)}], RE = {RE}, LINE = {LINE};\nexport const HEAD = {json.dumps(out["head"])};\nexport const ARM = {json.dumps(out["arm"])};\nexport const LEG = {json.dumps(out["leg"])};\n'
    open(OUT, 'w').write(t); print(round(len(t) / 1000), 'kB')
