"""The foundation of a child: an open skeleton, an open skull, and what both can do, in plain matte, before any paint.

  ~/.venvs/dino/bin/python tools/kid_foundation.py <mpfb2 folder> <faceunits folder> <out folder>      then  node app/scripts/kid-stage.mjs <out folder>

Source: the MakeHuman / MPFB2 base mesh, its shapes for a child, its rig `game_engine` (53 bones) with its own weights, and the face shapes `faceunits01` by Mika Suominen. All CC0 1.0.
The skeleton is the model's own, joint by joint, at nine years old. Nothing is fitted to the sizes of our earlier children. The skull is the model's own too: brow, cheekbone, angle of the jaw, chin, and the way the neck goes into it.
What we change on purpose is in STYLE below, each with its reason; docs/looks/kids/FOUNDATION.md holds it against children who were measured.
A child is always dressed: what is under clothes is used for its weights alone, and is never drawn, written out or kept. The clothes are our own, made round the bones and not round a body.
"""
import gzip, json, os, sys
import numpy as np

SRC, UNITS, OUT = sys.argv[1:4]
sm = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((np.asarray(x, float) - a) / (b - a), 0, 1))
unit = lambda v: np.asarray(v, float) / max(np.linalg.norm(v), 1e-12)
V3 = lambda *a: np.array(a, float)

# ---- what is ours, and why. Everything else is as the model has it
STYLE = {'head': 1.17,    # the head a sixth larger: a face has to be read on a phone, and a child's head is what we look at first
         'younger': .35,  # the head alone is taken part of the way to the model's own youngest shape: a higher brow, a shorter face under it, fuller cheeks. The bones of it stay where they are in life
         'face': {'nose/nose-scale-horiz-decr': .15, 'nose/nose-point-up': .25},   # a slightly smaller, lifted nose, with the model's own shapes. (More than this, or thinner lips, creased the face: tried, and taken out)
         'eyes': 1.22,    # the eyes, with their lids, a fifth larger, and only they: the side of the nose and the cheek stay where the bone puts them. (A third larger, and wider about, pinched the nose: tried, and taken out)
         'hands': 1.10, 'feet': 1.06,   # hands and feet a little larger: they tell what somebody is doing
         'planes': 6}     # the skin of the face smoothed so many times away from its features: fewer and simpler planes


def read_obj(p):
    V, F, g = [], [], ''
    for l in open(p):
        s = l.split()
        if not s: continue
        if s[0] == 'v': V.append([float(x) for x in s[1:4]])
        elif s[0] == 'g': g = s[1]
        elif s[0] == 'f': F.append((g, [int(x.split('/')[0]) - 1 for x in s[1:]]))
    return np.array(V), F


turn = lambda p: np.stack([p[..., 2], p[..., 1], -p[..., 0]], -1)   # x forward, y up, z to its right
BASE, FACES = read_obj(os.path.join(SRC, '3dobjs/base.obj')); N = len(BASE); BODY = 13380
def target(p):
    o = np.zeros((N, 3))
    for l in (gzip.open(p, 'rt') if p.endswith('.gz') else open(p)):
        a = l.split()
        if len(a) == 4 and a[0].isdigit(): o[int(a[0])] = [float(x) for x in a[1:]]
    return turn(o)
_t = {}
def T(k): _t[k] = _t[k] if k in _t else target(os.path.join(SRC, 'targets', k + '.target.gz')); return _t[k]
def U(k): _t['u' + k] = _t['u' + k] if 'u' + k in _t else target(os.path.join(UNITS, k + '.target')); return _t['u' + k]
GROUPS = json.load(open(os.path.join(SRC, 'mesh_metadata/basemesh_vertex_groups.json')))
RIG = json.load(open(os.path.join(SRC, 'rigs/standard/rig.game_engine.json'))); WT = json.load(open(os.path.join(SRC, 'rigs/standard/weights.game_engine.json')))['weights']
NAMES = []
def order(b):
    if b in NAMES: return
    if RIG[b]['parent']: order(RIG[b]['parent'])
    NAMES.append(b)
for b in RIG: order(b)
PARENT = [NAMES.index(RIG[b]['parent']) if RIG[b]['parent'] else -1 for b in NAMES]; ix = {b: i for i, b in enumerate(NAMES)}
WEIGHT = np.zeros((N, len(NAMES)))
for b, l in WT.items():
    for i, x in l: WEIGHT[i, ix[b]] += x
# what the face shapes move but the rig leaves out hangs on the head: eyes, lashes, teeth, tongue
WEIGHT[BODY:] = 0; WEIGHT[BODY:, ix['head']] = 1; WEIGHT /= np.maximum(WEIGHT.sum(1, keepdims=True), 1e-9)
PARTS = {'eyeL': 'helper-l-eye', 'eyeR': 'helper-r-eye', 'lash': 'eyelashes', 'teeth': 'teeth', 'tongue': 'helper-tongue'}
quadsOf = lambda ok: np.array([q for g, q in FACES if ok(g)])
SKIN = quadsOf(lambda g: g == 'body')


EDGE = np.unique(np.sort(np.concatenate([SKIN[:, [i, (i + 1) % 4]] for i in range(4)]), 1), axis=0); DEG = np.bincount(EDGE.ravel(), minlength=N)
_e = {}
def eased(n):
    """a face shape with its sharp creases taken out (a child's cheek folds softly); the lids are left exact, since they have to meet"""
    if n not in _e:
        d = U(n).copy()
        if not n.startswith('eye'):
            for _ in range(5): m = np.zeros((N, 3)); np.add.at(m, EDGE[:, 0], d[EDGE[:, 1]]); np.add.at(m, EDGE[:, 1], d[EDGE[:, 0]]); d = np.where(DEG[:, None] > 0, d + (m / np.maximum(DEG, 1)[:, None] - d) * .5, d)
        _e[n] = d
    return _e[n]
def finer(Q, A):
    """every face in four, the whole rounder (Catmull and Clark's way)"""
    n, f = len(A), len(Q); fp = A[Q].mean(1); e = np.sort(np.stack([Q, np.roll(Q, -1, 1)], -1).reshape(-1, 2), 1); E, inv, cnt = np.unique(e, axis=0, return_inverse=True, return_counts=True); inv = inv.reshape(f, 4); mid = A[E].mean(1); fs = np.zeros((len(E), A.shape[1])); np.add.at(fs, inv.ravel(), np.repeat(fp, 4, 0)); rim = cnt != 2; ep = np.where(rim[:, None], mid, (mid * 2 + fs) / 4)
    val = np.bincount(E.ravel(), minlength=n); F = np.zeros_like(A); np.add.at(F, Q.ravel(), np.repeat(fp, 4, 0)); nf = np.bincount(Q.ravel(), minlength=n); R = np.zeros_like(A); [np.add.at(R, E[:, i], mid) for i in (0, 1)]; v = np.maximum(val, 1)[:, None]; vp = (F / np.maximum(nf, 1)[:, None] + 2 * R / v + (v - 3) * A) / v
    B = E[rim]; edge = np.zeros(n, bool); edge[B] = True; S = np.zeros_like(A); [np.add.at(S, B[:, i], A[B[:, 1 - i]]) for i in (0, 1)]; nb = np.bincount(B.ravel(), minlength=n); vp[edge] = A[edge] * .75 + S[edge] / np.maximum(nb[edge], 1)[:, None] * .25
    X = np.concatenate([vp, ep, fp]); i = n + inv; c = n + len(E) + np.arange(f); return np.stack([np.stack([Q[:, k], i[:, k], c, i[:, k - 1]], 1) for k in range(4)], 1).reshape(-1, 4), X


# ---- one child: its shape at rest, one unit high
class Child:
    def __init__(s, look):
        s.look = look; age = look.get('age', 9); k0 = max(0, (10 - age) / 9); girl = look.get('girl', 0.5); folk = look.get('folk', (1 / 3, 1 / 3, 1 / 3))
        def mixed(b):
            P = turn(BASE)
            for sex, a in (('female', girl), ('male', 1 - girl)):
                for stage, k in (('child', 1 - b), ('baby', b)):
                    if a * k == 0: continue
                    for e, c in zip(('african', 'asian', 'caucasian'), folk):
                        if c: P = P + a * k * c * T(f'macrodetails/{e}-{sex}-{stage}')
                    P = P + a * k * T(f'macrodetails/universal-{sex}-{stage}-averagemuscle-averageweight')
            return P
        P = mixed(k0); h = np.ptp(P[:BODY, 1]); s.h0 = h; s.P = P / h; s.P[:, 1] -= s.P[:BODY, 1].min(); s.measure = s.table(); s.plain = look.get('plain')
        if not s.plain:
            g = GROUPS['joint-head'][0]; c = lambda X: X - X[g[0]:g[1] + 1].mean(0); size = s.measure['head, chin to crown']; s.P = s.P + (c(mixed(1.) / h) - c(mixed(0.) / h)) * (s.headw() * STYLE['younger'])[:, None]
            for k, v in [*STYLE['face'].items(), *look.get('shape', {}).items()]: s.P = s.P + v / h * (T(k) if '*' not in k else T(k.replace('*', 'l')) + T(k.replace('*', 'r')))
            s.grow(s.at('head').copy(), size / s.table()['head, chin to crown'], s.headw()); s.style()
        s.J = s.joints(s.P)
    def headw(s):
        """what goes with the head: its skin, half of the neck's, and the joints in it"""
        w = np.clip(WEIGHT[:, ix['head']] + 0.5 * WEIGHT[:, ix['neck_01']], 0, 1)
        for k, g in GROUPS.items():
            if k.startswith('joint-'): name = k[6:]; w[g[0][0]:g[0][1] + 1] = 1 if name in ('head-2', 'l-eye', 'r-eye', 'l-eye-target', 'r-eye-target', 'jaw', 'mouth') or name.startswith('tongue') else 0
        return w
    def at(s, k): g = GROUPS['joint-' + k][0]; return s.P[g[0]:g[1] + 1].mean(0)
    def joints(s, P):
        def q(e): c = GROUPS[e['cube_name']][0] if 'cube_name' in e else None; return P[c[0]:c[1] + 1].mean(0) if c else P[e['vertex_index']] if 'vertex_index' in e else np.zeros(3)
        return {b: (q(RIG[b]['head']), q(RIG[b]['tail'])) for b in NAMES}
    def table(s):
        B = s.P[:BODY]; w = WEIGHT[:BODY]; hd = B[w[:, ix['head']] > .6]; mid = hd[(abs(hd[:, 2]) < .004) & (hd[:, 0] > s.at('head')[0] + .04)]; chin = mid[:, 1].min(); top = B[:, 1].max(); up = hd[hd[:, 1] > chin + .68 * (top - chin)]; d = lambda a, c: np.linalg.norm(s.at(a) - s.at(c))
        face = hd[(hd[:, 1] > chin + .30 * (top - chin)) & (hd[:, 1] < chin + .48 * (top - chin)) & (hd[:, 0] > s.at('head')[0] + .02)]; foot = B[w[:, ix['foot_r']] + w[:, ix['ball_r']] > .6]; s.chin = chin
        return {'head, chin to crown': top - chin, 'head, front to back': np.ptp(up[:, 0]), 'head, side to side': np.ptp(up[:, 2]), 'between the shoulder joints': 2 * abs(s.at('r-shoulder')[2]), 'shoulder to elbow': d('r-shoulder', 'r-elbow'), 'elbow to wrist': d('r-elbow', 'r-hand'), 'wrist to fingertip': d('r-hand', 'r-finger-3-4'), 'top of the breastbone, from the ground': s.at('r-clavicle')[1], 'hip joint, from the ground': s.at('r-upper-leg')[1], 'knee, from the ground': s.at('r-knee')[1], 'ankle, from the ground': s.at('r-ankle')[1], 'foot, heel to toe': np.ptp(foot[:, 0])}
    def grow(s, c, k, w): s.P = s.P + (s.P - c) * ((k - 1) * w)[:, None]
    def style(s):
        # the joints of a part grow with it
        w = s.headw(); c = s.at('head').copy()
        s.grow(c, STYLE['head'], w); s.headc = c
        for sd in 'rl':
            for part, bones, mid, k in (('hands', ('hand', 'thumb', 'index', 'middle', 'ring', 'pinky'), f'{sd}-hand', STYLE['hands']), ('feet', ('foot', 'ball'), f'{sd}-ankle', STYLE['feet'])):
                w = sum(WEIGHT[:, i] for b, i in ix.items() if b.split('_')[0] in bones and b.endswith('_' + sd)); c = s.at(mid).copy()
                for g0, g in GROUPS.items():
                    if g0.startswith(f'joint-{sd}-finger') and part == 'hands' or g0.startswith((f'joint-{sd}-toe', f'joint-{sd}-foot')) and part == 'feet': w[g[0][0]:g[0][1] + 1] = 1
                s.grow(c, k, w)
        s.P[:, 1] -= s.P[:BODY, 1].min()
        s.eye = {sd: (lambda e: ((e.min(0) + e.max(0)) / 2, np.ptp(e[:, 1]) / 2))(s.P[slice(*{'L': (14598, 14670), 'R': (14670, 14742)}[sd])]) for sd in 'LR'}
        # fewer, simpler planes, away from eyes, nose, mouth and ears
        hb = np.where(WEIGHT[:BODY, ix['head']] > .5)[0]; on = np.zeros(N, bool); on[hb] = True; top = s.P[:BODY, 1].max(); hh = top - s.P[hb][:, 1].min(); e = s.eye['R'][0]; a = s.P * [1, 1, 0] + np.abs(s.P) * [0, 0, 1]
        mouth = (s.P[13380:13606].max(0) + [0, 0, 0]); q = lambda c, r: np.exp(-((((a - c) / r) ** 2).sum(1)) ** 2)
        keep = np.maximum.reduce([q(e, (.06, .022, .030)), q(V3(mouth[0] + .01, e[1] - .030, 0), (.05, .026, .022)), q(V3(mouth[0], mouth[1] - .004, 0), (.05, .018, .034)), sm(.055, .066, a[:, 2]) * sm(.05, .03, abs(a[:, 1] - e[1] + .01))]); k = (1 - keep) * on * .5
        E = np.unique(np.sort(np.concatenate([SKIN[:, [i, (i + 1) % 4]] for i in range(4)]), 1), axis=0); deg = np.bincount(E.ravel(), minlength=N)
        for _ in range(STYLE['planes']):
            m = np.zeros((N, 3)); np.add.at(m, E[:, 0], s.P[E[:, 1]]); np.add.at(m, E[:, 1], s.P[E[:, 0]]); s.P = s.P + np.where(deg[:, None] > 0, m / np.maximum(deg, 1)[:, None] - s.P, 0) * k[:, None]
    def face(s, units):
        """the head as it looks: face shapes added, then the larger eyes laid over whatever the lids do"""
        P = s.P.copy(); k = STYLE['head'] / s.h0
        for u, v in units.items():
            for n in ([u] if os.path.exists(os.path.join(UNITS, u + '.target')) else [u + 'Left', u + 'Right']): P = P + eased(n) * v * k * (1.9 if n.startswith('brow') else 1)
        for sd in 'LR':
            c, r = s.eye[sd]; d = np.linalg.norm((P - c) * (.55, 1, .92), axis=1) / r; w = (1 - sm(1.3, 2.3, d)) * np.where(WEIGHT[:, ix['head']] > .5, 1, 0) * sm(.30, .62, (P[:, 2] * np.sign(c[2])) / abs(c[2])); f = c + V3(r * .93, 0, 0); P = P + (P - f) * ((STYLE['eyes'] - 1) * w)[:, None]
        return P


# ---- turning: a bone is turned from how it is at rest, about the axes of the world it stands in at rest
def rot(ax, t): x, y, z = unit(ax); c, s_ = np.cos(t), np.sin(t); X = np.array([[0, -z, y], [z, 0, -x], [-y, x, 0]]); return np.eye(3) + s_ * X + (1 - c) * X @ X
bendF, turnR, tiltR = lambda t: rot((0, 0, 1), -t), lambda t: rot((0, 1, 0), -t), lambda t: rot((1, 0, 0), t)   # the top goes forward; the front goes to its right; the top goes to its right
def toward(a, b):
    a, b = unit(a), unit(b); c = np.cross(a, b); l = np.linalg.norm(c)
    return np.eye(3) if l < 1e-8 else rot(c, np.arctan2(l, a @ b))
xyz = lambda t: bendF(t[0]) @ turnR(t[1]) @ tiltR(t[2])


def pose(ch, p):
    """p: pelvis, spine, neck, head = (forward, to its right, over to its right); clav_r, clav_l = (forward, up); arm_r, fore_r, hand_r, leg_r, shin_r, foot_r = the way they point; roll_* turns one about itself; curl_r, curl_l = how far the fingers are bent, spread; toe_r; plant_r, plant_l = (toes out, heel up), for a foot that stands on the ground"""
    J = ch.J; G = {}; O = {}; head = lambda b: J[b][0]; sp = V3(*p.get('spine', (0, 0, 0))) / 3
    for i, b in enumerate(NAMES):
        pa = NAMES[PARENT[i]] if PARENT[i] >= 0 else None; Gp = G[pa] if pa else np.eye(3); base, sd = (b[:-2], b[-1]) if b[-2:] in ('_r', '_l') else (b, ''); side = 1 if sd == 'r' else -1; L = np.eye(3); aim = None
        if b == 'pelvis': L = xyz(p.get('pelvis', (0, 0, 0)))
        elif b.startswith('spine'): L = xyz(sp)
        elif b == 'neck_01': L = xyz(p.get('neck', (0, 0, 0)))
        elif b == 'head': L = xyz(p.get('head', (0, 0, 0)))
        elif base == 'clavicle': f, u = p.get('clav_' + sd, (0, 0)); L = rot((0, 1, 0), side * f) @ rot((1, 0, 0), -side * u)
        else:
            key = {'upperarm': 'arm', 'lowerarm': 'fore', 'hand': 'hand', 'thigh': 'leg', 'calf': 'shin', 'foot': 'foot'}.get(base)
            if key: aim = p.get(f'{key}_{sd}')
            kn, tp = ch.J[f'index_01_{sd}'][0] - ch.J[f'pinky_01_{sd}'][0] if sd else 0, 0
            if base[-3:] in ('_01', '_02', '_03') and sd:
                f, n = base.split('_'); c, spread = p.get('curl_' + sd, (.35, 0)); fd = unit(ch.J[f'middle_01_{sd}'][0] - ch.J[f'hand_{sd}'][0]); ac = unit(kn - fd * (kn @ fd)); nrm = np.cross(ac, fd) * side   # (out of the back of the hand)
                if f == 'thumb': L = rot(fd, -side * p.get('thumb_' + sd, .25) * (.9 if n == '01' else 0)) @ rot(nrm, side * (.15 * spread if n == '01' else -p.get('thumb_' + sd, .25) * .6))
                else: j = ('index', 'middle', 'ring', 'pinky').index(f); cc = c * p.get('point_' + sd, 1) if f == 'index' else c; L = rot(ac, side * cc * (.75, 1.1, .75)[int(n[1]) - 1] * (1 + .10 * j)) @ (rot(nrm, side * spread * (.16, .04, -.08, -.2)[j]) if n == '01' else np.eye(3))
            if base == 'ball': L = bendF(-p.get('toe_' + sd, 0))
            if base == 'ball' and 'plant_' + sd in p: L = bendF(-p['plant_' + sd][1])
        G[b] = Gp @ L
        if base == 'foot' and 'plant_' + sd in p: out_, heel = p['plant_' + sd]; G[b] = turnR(side * out_) @ bendF(heel)   # (toes out, heel up; the toes stay flat)
        if aim is not None:
            tail = {'upperarm': 'lowerarm', 'lowerarm': 'hand', 'hand': 'middle_01', 'thigh': 'calf', 'calf': 'foot', 'foot': 'ball'}[base] + '_' + sd; d = head(tail) - head(b); G[b] = toward(G[b] @ d, V3(*aim) * (1, 1, side)) @ G[b]
        if f'roll_{b}' in p: tail = {'hand': 'middle_01', 'lowerarm': 'hand', 'upperarm': 'lowerarm', 'thigh': 'calf', 'calf': 'foot'}.get(base, None); d = G[b] @ (head(tail + '_' + sd) - head(b)); G[b] = rot(d, side * p[f'roll_{b}']) @ G[b]
        O[b] = (O[pa] + G[pa] @ (head(b) - head(pa))) if pa else head(b).copy()
    return G, O


def skin(ch, X, W, G, O):
    out = np.zeros_like(X)
    for i, b in enumerate(NAMES):
        w = W[:, i]; k = w > 1e-5
        if k.any(): out[k] += ((X[k] - ch.J[b][0]) @ G[b].T + O[b]) * w[k, None]
    return out


# ---- clothes: cut round the bones, with the breadths of a dressed child, and hung on the same bones as what is under them
def surface(f, lo, hi, cell):
    """the skin of everything for which f < 0 (a net of points, one in each cell the surface goes through)"""
    n = np.ceil((np.array(hi) - lo) / cell).astype(int) + 1; ax = [lo[i] + np.arange(n[i]) * cell for i in range(3)]; g = np.stack(np.meshgrid(*ax, indexing='ij'), -1); d = f(g.reshape(-1, 3)).reshape(n); s_ = d < 0; c8 = [(i, j, k) for i in (0, 1) for j in (0, 1) for k in (0, 1)]; cut = lambda a, o: a[o[0]:n[0] - 1 + o[0], o[1]:n[1] - 1 + o[1], o[2]:n[2] - 1 + o[2]]
    cnt = sum(cut(s_, o).astype(int) for o in c8); act = (cnt > 0) & (cnt < 8); id_ = np.full(act.shape, -1); id_[act] = np.arange(act.sum()); I = np.argwhere(act); pt = np.zeros((len(I), 3)); m = np.zeros(len(I))
    for a in c8:
        for t in range(3):
            if a[t]: continue
            b = tuple(a[i] + (i == t) for i in range(3)); da, db = d[tuple((I + a).T)], d[tuple((I + b).T)]; on = (da < 0) != (db < 0); u = np.where(on, da / np.where(on, da - db, 1), 0); q = I + a + np.eye(3)[t] * u[:, None]; pt += q * on[:, None]; m += on
    pt = np.array(lo) + pt / m[:, None] * cell; Q = []
    for t in range(3):
        u, v = (t + 1) % 3, (t + 2) % 3; e = np.eye(3, dtype=int); A = s_; B = np.roll(s_, -1, t); E = np.argwhere(A != B); E = E[(E[:, t] < n[t] - 1) & (E[:, u] > 0) & (E[:, v] > 0) & (E[:, u] < n[u] - 1) & (E[:, v] < n[v] - 1)]
        q = np.stack([id_[tuple((E - e[u] - e[v]).T)], id_[tuple((E - e[v]).T)], id_[tuple(E.T)], id_[tuple((E - e[u]).T)]], 1); fl = ~A[tuple(E.T)]; q[fl] = q[fl][:, ::-1]; Q.append(q)
    Q = np.concatenate(Q); return pt, Q
def capsule(p, a, b, ra, rb, sq=(1, 1, 1)): a, b = np.asarray(a), np.asarray(b); d = b - a; t = np.clip((p - a) @ d / (d @ d), 0, 1); return np.linalg.norm((p - a - t[:, None] * d) * sq, axis=1) - (ra + (rb - ra) * t)
def blend(a, b, k): h = np.clip(.5 + .5 * (b - a) / k, 0, 1); return b * (1 - h) + a * h - k * h * (1 - h)
def both(a, b, k=.007): return -blend(-a, -b, k)   # inside the one and the other, with a soft edge
def loft(p, rows, pw=2.35):
    """rows: height, middle, half as deep in front, behind, half as wide"""
    R = np.array(sorted(rows)); y = np.clip(p[:, 1], R[0, 0], R[-1, 0]); c, f, b, w = (np.interp(y, R[:, 0], R[:, i]) for i in (1, 2, 3, 4)); x = p[:, 0] - c; dp = np.where(x > 0, f, b); q = (np.abs(x / dp) ** pw + np.abs(p[:, 2] / w) ** pw) ** (1 / pw); d = (q - 1) * np.minimum(dp, w); e = np.abs(p[:, 1] - y); return np.where(e > 0, np.maximum(d, e), d)
def soften(X, Q, times, k=.5):
    n = Q.shape[1]; E = np.unique(np.sort(np.concatenate([Q[:, [i, (i + 1) % n]] for i in range(n)]), 1), axis=0); deg = np.bincount(E.ravel(), minlength=len(X))[:, None]
    for _ in range(times): m = np.zeros_like(X); np.add.at(m, E[:, 0], X[E[:, 1]]); np.add.at(m, E[:, 1], X[E[:, 0]]); X = X + (m / np.maximum(deg, 1) - X) * k
    return X
def hung(ch, X, Q, bones, one=False, times=10):
    """the weights of the nearest places under it, evened out: cloth goes with what it lies on, a little behind"""
    ok = np.where(WEIGHT[:BODY, [ix[b] for b in bones]].sum(1) > .5)[0]; B = ch.P[ok]; W = np.zeros((len(X), len(NAMES)))
    for i in range(0, len(X), 800):
        x = X[i:i + 800]; d = ((x[:, None] - B[None]) ** 2).sum(-1)
        if one: d = d + 9 * ((x[:, None, 2] * B[None, :, 2] < -1e-5) & (np.abs(x[:, None, 2]) > .004))
        j = np.argpartition(d, 10, 1)[:, :10]; e = np.take_along_axis(d, j, 1); w = np.exp(-e / (e.min(1, keepdims=True) * 1.5 + 1e-5)); w /= w.sum(1, keepdims=True); W[i:i + 800] = np.einsum('ij,ijk->ik', w, WEIGHT[ok[j]])
    W = soften(W, Q, times); return W / W.sum(1, keepdims=True)
S_, L_ = 'pelvis spine_01 spine_02 spine_03 clavicle_r clavicle_l upperarm_r upperarm_l'.split(), 'pelvis thigh_r thigh_l spine_01'.split()


SLEEVE, LEG = .66, .74   # how far down the arm, and down the thigh, the cloth goes
def dressed(ch): sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); import kid_clothes; return kid_clothes.dressed(ch, globals(), SLEEVE, LEG)


# ---- hair, as a plain mass: it stands on the real skull, as thick as we say at each place
def scalp(ch, P):
    """how far inside the hairline each place of the head lies"""
    e = (ch.eye['R'][0] + ch.eye['L'][0]) / 2; top = ch.P[:BODY, 1].max(); H = top - e[1]; u = (P[:, 0] - e[0]) / H; v = (P[:, 1] - e[1]) / H; w = np.abs(P[:, 2]) / H; ear = ch.ear
    back = -u; line = .62 - .40 * sm(.34, .72, w); front = v - line; side = (back - .52 - .25 * np.maximum(0, -v)) * .9   # over the brow, falling at the temple to a point before the ear; then everything behind the ear
    d = blend(-front, -side, .10); d = both(d, -(v + .62 + .22 * sm(.7, 1.3, back)), .08)   # down to the nape
    q = np.linalg.norm((np.abs(P) * [0, 0, 1] + P * [1, 1, 0] - ear) / (.031, .036, .05), axis=1); return -both(d, (1.0 - q) * .30, .03) * H
def hair(ch, kind, head):
    hb = (WEIGHT[:BODY, ix['head']] + WEIGHT[:BODY, ix['neck_01']] > .5); F = SKIN[hb[SKIN].all(1)]; u, inv = np.unique(F, return_inverse=True); e = ch.eye['R'][0]; Q, X = finer(*finer(inv.reshape(F.shape), ch.P[u])); top = X[:, 1].max(); c = np.array([ch.headc[0] + .01, top - .085, 0]); az = np.abs(X[:, 2]); far = X[(az > np.quantile(az, .995)) & (np.abs(X[:, 1] - e[1]) < .04)]; ch.ear = far.mean(0) * [1, 1, 0] + V3(-.002, .002, az.max())
    s_ = scalp(ch, X); on = s_ > -.012; pts = X[on]; sv = s_[on]; h = top - e[1]; pick = np.unique(np.round(pts / .0042).astype(int), axis=0, return_index=True)[1]; pts, sv = pts[pick], sv[pick]
    thick = {'tail': .006, 'crop': .010, 'curls': .016, 'bob': .010}[kind]; r0 = .016; rng = lambda i: (np.sin(i * 127.1) * 43758.5453) % 1
    def f(p):
        d = np.full(len(p), 9.); rad = .009 + thick * sm(-.004, .030, sv)
        for i in range(0, len(p), 1500): d[i:i + 1500] = (np.sqrt(((p[i:i + 1500, None] - pts[None]) ** 2).sum(-1)) - rad).min(1)
        az = np.abs(p[:, 2]); d = both(d, -scalp(ch, p), .004)
        if kind == 'tail':   # one smooth rope of hair through six points
            t = V3(c[0] - .088, c[1] + .050, 0); path = [t + V3(.02, -.01, 0), t + V3(-.030, .018, 0), t + V3(-.062, -.010, 0), t + V3(-.074, -.070, 0), t + V3(-.060, -.130, 0), t + V3(-.040, -.168, 0)]
            A = np.array([[*a_, b_] for a_, b_ in zip(path, [.015, .026, .032, .030, .022, .003])]); A = np.concatenate([2 * A[:1] - A[1:2], A, 2 * A[-1:] - A[-2:-1]]); L = []
            for i in range(1, 6):
                a0, a1, a2, a3 = A[i - 1:i + 3]
                L += [.5 * (2 * a1 + (a2 - a0) * t + (2 * a0 - 5 * a1 + 4 * a2 - a3) * t * t + (3 * a1 - a0 - 3 * a2 + a3) * t ** 3) for t in np.arange(5) / 5]
            L.append(A[6]); q = np.min([capsule(p, L[i][:3], L[i + 1][:3], max(L[i][3], .002), max(L[i + 1][3], .002), (1, 1, .85)) for i in range(len(L) - 1)], axis=0); d = blend(d, q, .010)
        if kind == 'bob': # straight, to the jaw, and a fringe
            a = p * [1, 1, 0] + np.abs(p) * [0, 0, 1]; side = loft(p, [(e[1] - .070, c[0] - .012, .060, .082, .094), (e[1] + .01, c[0] - .012, .066, .090, .094), (c[1] + .02, c[0] - .012, .070, .088, .082)], 2.1); inner = loft(p, [(e[1] - .075, c[0] + .030, .2, .088, .073), (c[1] + .02, c[0] + .03, .2, .09, .060)], 2.1); d = blend(d, np.maximum(side, np.maximum(-inner, e[1] - .062 - p[:, 1])), .008); fr = np.maximum(np.maximum(loft(p, [(e[1], c[0], .096, .08, .080), (c[1] + .04, c[0], .088, .08, .070)], 2.2), e[1] + .034 - p[:, 1]), c[0] + .03 - p[:, 0]); d = blend(d, fr, .012)
        if kind == 'crop': fr = np.stack([capsule(p, V3(c[0] + .050, top - .004, z0), V3(e[0] + .002, e[1] + .050 + .010 * rng(i), z0 * 1.5 + .016), .016, .004) for i, z0 in enumerate((-.042, -.022, 0, .022, .040))]).min(0); d = blend(d, fr, .010)
        if kind == 'curls':
            n = 190; k = (np.arange(n) + .5) / n; y = 1 - 1.55 * k; a = np.arange(n) * 2.39996; dirs = np.stack([np.cos(a) * np.sqrt(np.maximum(0, 1 - y * y)), y, np.sin(a) * np.sqrt(np.maximum(0, 1 - y * y))], 1); far = ((pts - c) @ dirs.T); j = (far - 2.2 * np.linalg.norm(np.cross((pts - c)[:, None], dirs[None]), axis=2)).argmax(0); good = np.linalg.norm(unit_rows(pts[j] - c) - dirs, axis=1) < .2; C = pts[j][good] + dirs[good] * .016; q = np.full(len(p), 9.); R = .0165 + .005 * np.array([rng(i) for i in range(good.sum())])
            for i in range(0, len(p), 4000): q[i:i + 4000] = (np.sqrt(((p[i:i + 4000, None] - C[None]) ** 2).sum(-1)) - R).min(1)
            d = blend(d, q, .004)
        return d
    X, Q = surface(f, V3(c[0] - .19, e[1] - .16, -.13), V3(e[0] + .05, top + .06, .13), .0042 if kind != 'curls' else .0038); X = soften(X, Q, 2); W = np.zeros((len(X), len(NAMES))); W[:, ix['head']] = 1; return X, Q, W
unit_rows = lambda a: a / np.maximum(np.linalg.norm(a, axis=1, keepdims=True), 1e-9)


# ---- what is drawn of somebody: head and neck to the collar, arms from the sleeve, legs from the hem. Nothing else is ever taken out of here
tri = lambda q: np.concatenate([q[:, [0, 1, 2]], q[:, [0, 2, 3]]]) if q.shape[1] == 4 else q
def cut(ch, P, ok, inside=None, more=0, under=None):
    """a part of the model's skin, made rounder, with its weights. under: what lies under cloth is drawn in towards the bone, so that it never comes through"""
    F = SKIN[ok[SKIN].all(1)]; u, inv = np.unique(F, return_inverse=True); X0 = P[u] if under is None else under(P[u]); Q, A = finer(inv.reshape(F.shape), np.concatenate([X0, WEIGHT[u]], 1))
    for _ in range(more): Q, A = finer(Q, A)
    return A[:, :3], Q, A[:, 3:] / np.maximum(A[:, 3:].sum(1, keepdims=True), 1e-9), np.repeat(inside[F].any(1), len(Q) // len(F)) if inside is not None else np.zeros(len(Q), bool)


def head(ch, units={}, look=(0, 0), hair_=None, bald=False, fine=1):
    """THE SEAM. Everything above the collar: all that hangs on `head`, and the neck with half of `neck_01`, as it is at rest, one child high, x forward, y up, z to its right, feet at 0. Another head can take its place: a function with the same answer,
    a list of (name, points, faces, weights by NAMES, tone[, how far round the eye from where it looks])."""
    P = ch.face(units); J = ch.J; w = WEIGHT; out = []; R = ch.P; body = np.arange(N) < BODY; nk = J['neck_01'][0]; one = lambda X: np.eye(len(NAMES))[np.full(len(X), ix['head'])]
    inner = np.linalg.norm((R - (nk + V3(.010, .020, 0))) / (1., .9, 1.02), axis=1) < .066; neck = body & ((w[:, ix['head']] > .5) | (w[:, [ix['head'], ix['neck_01']]].sum(1) > .5) & (R[:, 1] > nk[1] - .005) | inner & (w[:, [ix['upperarm_r'], ix['upperarm_l']]].sum(1) < .2))
    X, Q, W, dark = cut(ch, P, neck, within(ch), fine); out.append(('head', X, Q[~dark], W, 'skin')); out.append(('mouth', X, Q[dark], W, 'mouth'))
    for k, key in (('teeth', lambda g: 'teeth' in g), ('tongue', lambda g: g == 'helper-tongue'), ('lash', lambda g: 'eyelashes' in g)):
        F = quadsOf(key)
        if k == 'lash': F = F[R[F].mean(1)[:, 1] > ch.eye['R'][0][1]]   # (the upper lid's alone: lashes below make a face older)
        u, inv = np.unique(F, return_inverse=True); X = P[u]
        if k == 'lash': B = P[:BODY][w[:BODY, ix['head']] > .9]; X = X + (B[((X[:, None] - B[None]) ** 2).sum(-1).argmin(1)] - X) * .50
        if k == 'teeth': c = X.mean(0); X = c + (X - c) * (.86, .80, .90) - V3(.004, 0, 0)
        out.append((k, X, inv.reshape(F.shape), one(X), k))
    # the eyes: a ball each, with an iris that looks where it is told (to its right, up)
    for sd in 'RL':
        c, r = ch.eye[sd]; c = c - V3(r * .93 * (STYLE['eyes'] - 1), 0, 0); r = r * STYLE['eyes']; a, b = np.meshgrid(np.linspace(0, np.pi, 91), np.arange(56) / 56 * 2 * np.pi, indexing='ij'); d = np.stack([np.cos(a), np.sin(a) * np.cos(b), np.sin(a) * np.sin(b)], -1).reshape(-1, 3); M = turnR(look[0] + (.03 if sd == 'L' else -.03)) @ bendF(-look[1]); i = np.arange(90 * 56).reshape(90, 56); X = c + d @ M.T * r
        out.append(('eye', X, np.stack([i, i + 56, np.roll(i, -1, 1) + 56, np.roll(i, -1, 1)], -1).reshape(-1, 4), one(X), 'eye', a.ravel()))
    for X, Q in brows(ch, P): out.append(('brow', X, Q, one(X), 'brow'))
    if hair_ is not None and not bald: out.append(('hair', *hair_, 'hair'))
    return out


def below(ch):
    """from the collar down: the arms from inside the sleeve, the legs from inside the shorts, and the clothes"""
    J = ch.J; w = WEIGHT; R = ch.P; out = []; body = np.arange(N) < BODY; sh, el, hip, kn = J['upperarm_r'][0], J['lowerarm_r'][0], J['thigh_r'][0], J['calf_r'][0]; D, Dl = unit(el - sh), unit(kn - hip); side = lambda P: P * [1, 1, 0] + np.abs(P) * [0, 0, 1]
    hands = [i for b, i in ix.items() if b.split('_')[0] in ('thumb', 'index', 'middle', 'ring', 'pinky')] + [ix[f'{a}_{s}'] for s in 'rl' for a in ('upperarm', 'lowerarm', 'hand')]; legs = [ix[f'{a}_{s}'] for s in 'rl' for a in ('thigh', 'calf', 'foot')]
    out_of = lambda t: np.stack([t * 0 + .02, np.clip(t, -.02, .02)], 1)   # (how far out from under the cloth)
    def drawn_in(a, d, edge, by=.30):   # towards the bone, from a little above the edge of the cloth
        def f(P): q = side(P); t = (q - a) @ d; k = by * sm(edge - .004, edge - .026, t); c = a + t[:, None] * d; o = q + (c - q) * k[:, None]; o[:, 2] = np.where(P[:, 2] < 0, -o[:, 2], o[:, 2]); return o
        return f
    al, ll = (side(R) - sh) @ D, (side(R) - hip) @ Dl; slv, leg = np.linalg.norm(el - sh) * SLEEVE, np.linalg.norm(kn - hip) * LEG
    X, Q, W, _ = cut(ch, R, body & (w[:, hands].sum(1) > .6) & (al > slv - .045), under=drawn_in(sh, D, slv)); bare = (side(X) - sh) @ D - slv; assert bare.min() > -.07, 'skin from under the shirt'; out.append(('arms', X, Q, W, 'skin', None, out_of(bare)))
    X, Q, W, _ = cut(ch, R, body & (w[:, legs].sum(1) > .6) & ((side(R) - J['foot_r'][0]) @ unit(J['calf_r'][0] - J['foot_r'][0]) > .038) & (ll > leg - .050), under=drawn_in(hip, Dl, leg)); bare = (side(X) - hip) @ Dl - leg; assert bare.min() > -.075, 'skin from under the shorts'; out.append(('legs', X, Q, W, 'skin', None, out_of(bare)))
    return out + [(k, X, Q, W, k.split('_')[0], None, mark) for k, (X, Q, W, mark) in ch.clothes.items()]


def figure(ch, p=None, units={}, look=(0, 0), hair_=None, bald=False, head_only=False, top=head):
    """a list of (name, points, triangles, tone[, how far round the eye]), posed"""
    G, O = pose(ch, p or {}); P = top(ch, units, look, hair_, bald) + [q for q in below(ch) if not head_only or q[0] == 'shirt']; out = [(q[0], skin(ch, q[1], q[3], G, O), tri(q[2]), q[4], *([q[5]] if len(q) > 5 and q[5] is not None else [])) for q in P]
    if not head_only:   # it stands on the ground
        low = min(o[1][:, 1].min() for o in out if 'sole' in o[0]) - (p or {}).get('air', 0); out = [(o[0], o[1] - [0, low, 0], *o[2:]) for o in out]
    return out


def at_rest(ch, to, units={'mouthSmile': .35, 'browOuterUp': .1}, top=head):
    """the whole child as it is before anything moves it, each point with the four bones that hold it best: what the app's own poser (app/src/creatures/body/kidmove.ts) is given"""
    blob = bytearray(); ms = []
    def put(a): o = len(blob); blob.extend(a.tobytes()); return o
    for q in top(ch, units, (0, 0), ch.hair, fine=0) + below(ch):
        name, X, Q, W, tone = q[:5]; u, inv = np.unique(tri(Q), return_inverse=True); X, W = X[u], W[u]; b = np.argsort(-W, 1)[:, :4]; k = np.take_along_axis(W, b, 1); k = k / k.sum(1, keepdims=True); e = {'name': name, 'tone': tone, 'n': len(X), 'm': inv.size, 'at': put(X.astype('<f4')), 'tri': put(inv.astype('<u4').ravel()), 'wt': put(k.astype('<f4')), 'bone': put(b.astype('<u4'))}
        if len(q) > 5 and q[5] is not None: e['ang'] = put(q[5][u].astype('<f4'))
        if len(q) > 6: e['mark'] = put(q[6][u][:, 0].astype('<f4')); e['edge'] = put(q[6][u][:, 1].astype('<f4'))
        ms.append(e)
    shoe = ch.clothes['sole_r'][0]; an, bl = ch.J['foot_r'][0], ch.J['ball_r'][0]; f = unit((bl - an) * [1, 0, 1]); lo = shoe[shoe[:, 1] < .004]; tl = (lo - an) @ f; on = lambda d: (an * [1, 0, 1] + f * d).tolist()
    open(to + '.bin', 'wb').write(bytes(blob)); json.dump({'measure': {k: round(float(v), 4) for k, v in ch.measure.items()}, 'bones': NAMES, 'parent': PARENT, 'joints': [ch.J[b][0].tolist() for b in NAMES], 'tips': {f'{f_}_{s}': ch.J[f'{f_}_03_{s}'][1].tolist() for f_ in ('thumb', 'index', 'middle', 'ring', 'pinky') for s in 'rl'}, 'sole': {'heel': on(tl.min()), 'ball': on((bl - an) @ f), 'toe': on(tl.max())}, 'eye': ((ch.eye['R'][0] + ch.eye['L'][0]) / 2).tolist(), 'parts': ms}, open(to + '.json', 'w')); print(to, len(blob) // 1000, 'kB', sum(e['m'] for e in ms) // 3, 'triangles')


_in = None
def within(ch):
    """the lining of the mouth: what hides behind the line of the lips"""
    global _in
    if _in is None:
        nb = [[] for _ in range(BODY)]
        for f in SKIN:
            for i in range(4): nb[f[i]].append(f[i - 1]); nb[f[i - 1]].append(f[i])
        P = turn(BASE); t = P[13380:13606]; c = V3(t[:, 0].mean(), t[:, 1].mean(), 0); got = set(); hb = np.where(WEIGHT[:BODY, ix['head']] > .5)[0]; o = P[:BODY]; lips = set(LIPS(nb)); todo = [690]; got = {690}
        while todo:
            for j in nb[todo.pop()]:
                if j not in got and j not in lips: got.add(j); todo.append(j)
        _in = np.zeros(N, bool); _in[list(got)] = True; print('inside the mouth', len(got))
    return _in
def near(m): F = SKIN[m[SKIN].any(1)]; o = np.zeros(N, bool); o[F] = True; return o
def LIPS(nb):
    """the ring of edges where the lips meet, followed straight on from the middle of the upper lip"""
    of = {}
    for i, f in enumerate(SKIN):
        for v in f: of.setdefault(v, set()).add(i)
    best = []
    for b in set(nb[520]):
        o = [520, b]
        while len(o) < 200:
            x, y = o[-2:]; side = of[x] & of[y]; go = [z for z in set(nb[y]) if z != x and not (of[y] & of[z] & side)]
            if len(set(nb[y])) != 4 or len(go) != 1 or go[0] == o[0]: break
            o.append(go[0])
        if len(o) > len(best) and abs(turn(BASE)[b][2]) > 1e-3: best = o
    return best


def brows(ch, P):
    """a brow is a soft bar that lies on the ridge over the eye, and goes wherever the skin under it goes"""
    if not hasattr(ch, 'brow'):
        ch.brow = []; A = ch.P[:BODY]; F = SKIN[(WEIGHT[:BODY, ix['head']] > .9)[SKIN].all(1)]; T_ = np.concatenate([F[:, [0, 1, 2]], F[:, [0, 2, 3]]]); k = ch.look.get('brow', 1)
        for sd, s in (('R', 1), ('L', -1)):
            c, r = ch.eye[sd]; rows = []
            for i in range(15):
                t = i / 14; z = c[2] + s * r * (-1.05 + 2.45 * t); y = c[1] + r * (1.50 + .34 * np.sin(np.pi * t ** 1.1 * .86) - .22 * t); hw = r * .21 * k * (1 - .60 * sm(.5, 1, t)) * sm(-.16, .22, t)
                for j in range(5):   # where a line from in front meets the skin
                    q = V3(0, y + hw * (j / 2 - 1), z); a, b, e = A[T_[:, 0]], A[T_[:, 1]], A[T_[:, 2]]; ar = lambda u, v, w_: (v[..., 1] - u[..., 1]) * (w_[..., 2] - u[..., 2]) - (v[..., 2] - u[..., 2]) * (w_[..., 1] - u[..., 1]); d = ar(a, b, e); d = np.where(np.abs(d) < 1e-14, 1e-14, d); l0, l1, l2 = ar(q, b, e) / d, ar(a, q, e) / d, ar(a, b, q) / d; x = np.where((l0 >= -1e-6) & (l1 >= -1e-6) & (l2 >= -1e-6), l0 * a[:, 0] + l1 * b[:, 0] + l2 * e[:, 0], -9); m = x.argmax(); rows.append((T_[m], (l0[m], l1[m], l2[m]), (1 - (j / 2 - 1) ** 2) ** .5 * r * .10))
            ch.brow.append(rows)
    out = []
    for rows in ch.brow:
        X = np.array([sum(P[v] * l for v, l in zip(t, b)) + V3(h + .0006, 0, 0) for t, b, h in rows]); i = np.arange(70).reshape(14, 5)[:, :4]; Q = np.stack([i, i + 1, i + 6, i + 5], -1).reshape(-1, 4); out.append((X, Q))
    return out


# ---- what a face says: brows, lids, cheeks, corners of the mouth and jaw move together. And where the eyes look, and how the head is held
FACE = {
    'rest': ({'mouthSmile': .35, 'browOuterUp': .1}, (0, 0), (0, 0, 0)),
    'delight': ({'mouthSmile': 1.35, 'cheekSquint': .8, 'browInnerUp': .7, 'browOuterUp': .9, 'eyeWide': .7, 'jawOpen': .24, 'mouthUpperUp': .35, 'mouthLowerDown': .15}, (.1, .05), (-.10, .10, .10)),
    'laugh': ({'mouthSmile': 1.6, 'cheekSquint': 1.3, 'eyeBlink': .58, 'eyeSquint': 1.5, 'noseSneer': .20, 'browInnerUp': .5, 'browOuterUp': .8, 'jawOpen': .66, 'mouthUpperUp': .35, 'mouthLowerDown': .25}, (0, -.1), (-.24, .05, -.14)),
    'awe': ({'eyeWide': 1.9, 'browInnerUp': 1.5, 'browOuterUp': 1.35, 'jawOpen': .40, 'mouthFunnel': .30, 'mouthPucker': .30, 'mouthSmile': .15}, (.05, .36), (-.34, .0, .05)),
    'worry': ({'browInnerUp': 2.6, 'browDown': .5, 'browOuterUp': -.9, 'mouthFrown': 1.0, 'mouthStretch': .6, 'mouthPress': .4, 'mouthShrugLower': .7, 'eyeWide': .7}, (-.34, .06), (.10, .22, .12)),
    'mischief': ({'mouthSmileRight': 1.35, 'mouthSmileLeft': .45, 'mouthRight': .1, 'cheekSquintRight': 1., 'eyeSquintRight': .9, 'eyeSquintLeft': .4, 'browDownRight': 1.0, 'browOuterUpLeft': 1.6, 'mouthDimpleRight': .6}, (.42, .02), (.12, -.16, -.16)),
    'concentration': ({'browDown': 1.15, 'eyeSquint': .6, 'noseSneer': .3, 'jawOpen': .07, 'mouthPressLeft': .5, 'mouthLeft': .45, 'mouthPucker': .15, 'tongueOut': .75}, (-.08, -.28), (.22, .06, .08)),
}
# ---- what a whole body says: one line through all of it, shoulders against hips, and the weight over a foot
POSE = {
    'stand': dict(pelvis=(.02, -.10, .11), spine=(-.05, .16, -.20), neck=(.06, 0, .05), head=(-.03, .14, .10), clav_r=(0, -.06), clav_l=(0, .06), leg_r=(.02, -1, -.07), shin_r=(-.07, -1, -.03), plant_r=(.18, 0), leg_l=(.20, -1, .26), shin_l=(-.10, -1, .10), plant_l=(.55, 0), arm_r=(-.045, -.070, .118), fore_r=(.062, -.118, -.036), hand_r=(.75, -.62, -.10), roll_hand_r=.9, arm_l=(.10, -1, .20), fore_l=(.34, -1, .02), hand_l=(.22, -1, -.05), curl_r=(.7, 0), curl_l=(.45, .2)),
    'walk': dict(pelvis=(.04, .16, .03), spine=(.05, -.34, -.05), neck=(0, .10, 0), head=(-.05, .06, 0), leg_r=(-.34, -1, .01), shin_r=(-.62, -1, .0), foot_r=(.55, -.95, .08), toe_r=.5, leg_l=(.46, -1, .0), shin_l=(.20, -1, .0), foot_l=(1, -.12, .10), arm_r=(.42, -1, .16), fore_r=(.95, -.55, -.12), hand_r=(.95, -.45, -.25), arm_l=(-.50, -1, .22), fore_l=(-.10, -1, .05), hand_l=(-.05, -1, 0), curl_r=(.75, 0), curl_l=(.6, 0)),
    'point': dict(pelvis=(.20, .10, .06), spine=(.12, .46, -.16), neck=(.0, -.16, 0), head=(-.24, -.26, .06), clav_r=(.25, .30), leg_r=(.44, -1, .12), shin_r=(-.14, -1, .03), plant_r=(.10, 0), leg_l=(-.52, -1, .10), shin_l=(-.66, -1, .04), plant_l=(.18, .72), arm_r=(1, .30, .12), fore_r=(1, .36, .04), hand_r=(1, .30, .02), roll_hand_r=.5, curl_r=(1.15, 0), point_r=.04, thumb_r=.7, arm_l=(-.62, -.75, .50), fore_l=(-.10, -.55, .62), hand_l=(-.2, -.5, .8), curl_l=(.25, .9)),
    'creep': dict(pelvis=(.52, -.06, 0), spine=(.40, -.22, .06), neck=(-.22, .10, 0), head=(-.52, .16, .08), clav_r=(.15, .42), clav_l=(.15, .42), leg_r=(.55, -.85, .14), shin_r=(-.62, -.80, .02), plant_r=(.10, .42), leg_l=(1, -.16, .16), shin_l=(.10, -1, .04), foot_l=(.80, -.66, .10), toe_l=.1, arm_r=(.35, -.80, .55), fore_r=(.88, .30, .05), hand_r=(.90, -.45, .10), arm_l=(.60, -.62, .50), fore_l=(.84, .46, .05), hand_l=(.95, -.40, .05), curl_r=(.42, 1), curl_l=(.42, 1)),
    'crouch': dict(pelvis=(.16, .0, .05), spine=(.78, .22, -.10), neck=(.10, 0, 0), head=(-.18, .10, .18), leg_r=(.92, .22, .40), shin_r=(-.42, -1, -.04), plant_r=(.24, 0), leg_l=(.62, -.62, .34), shin_l=(-.88, -.42, .02), plant_l=(.16, .95), arm_r=(.60, -.70, .22), fore_r=(.70, -.72, -.10), hand_r=(.75, -.66, -.10), curl_r=(.30, .5), point_r=.3, arm_l=(.46, -.90, .40), fore_l=(.80, -.10, -.35), hand_l=(.60, -.55, -.60), curl_l=(.5, .2)),
    'run': dict(pelvis=(.26, .26, .05), spine=(.10, -.60, -.06), neck=(-.05, .18, 0), head=(-.22, .14, 0), clav_r=(.3, .1), clav_l=(-.3, .15), leg_r=(-.80, -.72, .04), shin_r=(-.95, .05, .0), foot_r=(-.35, -1, .04), toe_r=.2, leg_l=(.98, -.30, .03), shin_l=(.10, -1, .0), foot_l=(.95, -.05, .06), arm_r=(.60, -.72, .26), fore_r=(.66, .76, -.20), hand_r=(.55, .85, -.15), arm_l=(-.92, -.36, .36), fore_l=(-.05, -1, .10), hand_l=(.25, -1, .05), curl_r=(.9, 0), curl_l=(.9, 0), air=.055),
}
# ---- and poses the clips have not got: how each of them stands, a hand held out, something found and looked at
POSE |= {
    'standB': dict(pelvis=(.10, .05, -.05), spine=(-.02, -.10, .09), neck=(-.04, 0, 0), head=(-.08, -.10, -.13), clav_r=(-.12, .10), clav_l=(-.12, .10), leg_r=(.10, -1, .16), shin_r=(-.10, -1, .04), plant_r=(.05, .0), leg_l=(-.12, -1, .20), shin_l=(-.30, -1, .03), plant_l=(.10, .30), arm_r=(-.52, -.85, .28), fore_r=(.10, -.62, -.52), hand_r=(.05, -.55, -.75), arm_l=(-.52, -.85, .28), fore_l=(.06, -.66, -.50), hand_l=(.05, -.60, -.70), curl_r=(.6, 0), curl_l=(.6, 0)),
    'standC': dict(pelvis=(-.03, .14, -.13), spine=(.04, -.20, .20), neck=(.05, -.05, -.02), head=(.02, -.10, -.10), clav_r=(.05, .05), clav_l=(.10, .12), leg_l=(.02, -1, -.05), shin_l=(-.06, -1, .0), plant_l=(.10, 0), leg_r=(.16, -1, .10), shin_r=(-.26, -1, -.16), plant_r=(-.05, .40), arm_l=(.14, -1, .20), fore_l=(.46, -.62, -.62), hand_l=(.35, -.30, -.85), arm_r=(-.10, -1, .16), fore_r=(.06, -1, .03), hand_r=(.10, -1, .0), curl_l=(.8, 0), curl_r=(.5, .1)),
    'standL': dict(pelvis=(-.10, .0, .02), spine=(-.10, .05, -.02), neck=(.08, 0, 0), head=(-.10, .0, .10), clav_r=(.05, .10), clav_l=(.05, .10), leg_r=(.14, -1, .10), shin_r=(-.16, -1, .06), plant_r=(.34, 0), leg_l=(.06, -1, .10), shin_l=(-.10, -1, .06), plant_l=(.34, 0), arm_r=(.02, -.92, .40), fore_r=(.85, -.05, .05), hand_r=(.90, .05, -.30), arm_l=(.10, -.92, .40), fore_l=(.80, -.30, -.05), hand_l=(.90, -.10, -.35), curl_r=(.45, .4), curl_l=(.45, .4)),
    'offer': dict(pelvis=(.14, .22, .04), spine=(.20, .22, -.08), neck=(-.06, -.16, 0), head=(-.14, -.20, .10), clav_r=(.28, .10), leg_r=(.42, -1, .08), shin_r=(-.22, -1, .02), plant_r=(.10, 0), leg_l=(-.36, -1, .12), shin_l=(-.50, -1, .03), plant_l=(.28, .48), arm_r=(.90, -.55, .10), fore_r=(1, -.06, -.02), hand_r=(1, -.10, .0), roll_hand_r=2.6, curl_r=(.30, .2), thumb_r=-.1, arm_l=(-.30, -1, .40), fore_l=(.10, -1, .28), hand_l=(.35, -.9, .30), curl_l=(.3, .7)),
    'found': dict(pelvis=(.0, -.08, -.08), spine=(.10, .06, .10), neck=(.14, .05, 0), head=(.22, .10, -.10), clav_r=(.10, .06), clav_l=(.10, .06), leg_r=(.06, -1, .10), shin_r=(-.16, -1, .0), plant_r=(.16, 0), leg_l=(.02, -1, .06), shin_l=(-.04, -1, .0), plant_l=(.25, 0), arm_r=(.16, -1, .22), fore_r=(.80, .28, -.42), hand_r=(.75, .30, -.50), roll_hand_r=1.5, curl_r=(.55, .2), arm_l=(.14, -1, .24), fore_l=(.82, .18, -.46), hand_l=(.78, .22, -.55), roll_hand_l=1.9, curl_l=(.45, .2)),
}
# ---- three children. Invented, and as unlike one another as the same foundation allows
LOOKS = {
    'A': {'girl': .9, 'folk': (.15, .25, .6), 'hair': 'tail', 'brow': .95, 'shape': {'head/head-oval': .35, 'cheek/*-cheek-bones-incr': .35, 'nose/nose-point-up': .3, 'chin/chin-prominent-incr': .25}},
    'B': {'girl': .1, 'folk': (1, 0, 0), 'hair': 'curls', 'brow': 1.25, 'shape': {'head/head-rectangular': .35, 'chin/chin-width-incr': .35, 'eyes/*-eye-trans-out': .2}},
    'C': {'girl': .6, 'folk': (0, 1, 0), 'hair': 'bob', 'brow': .8, 'shape': {'head/head-round': .55, 'cheek/*-cheek-volume-incr': .45, 'nose/nose-scale-horiz-incr': .2, 'chin/chin-height-decr': .3}},
    # and the three who walk along in the app (docs/PARTY.md): a big one, a middle one and a little one
    'big': {'age': 9.5, 'girl': .9, 'folk': (.15, .25, .6), 'hair': 'tail', 'brow': .95, 'shape': {'head/head-oval': .35, 'cheek/*-cheek-bones-incr': .35, 'chin/chin-prominent-incr': .25}},
    'middle': {'age': 6.5, 'girl': .1, 'folk': (.5, 0, .5), 'hair': 'curls', 'brow': 1.1, 'shape': {'head/head-rectangular': .2}},
    'little': {'age': 3.5, 'girl': .5, 'folk': (.1, .6, .3), 'hair': 'bob', 'brow': .8, 'shape': {'head/head-round': .3}},
}


def cast(who='A,B,C'):
    o = {}
    for k, l in LOOKS.items():
        if k not in who.split(','): continue
        miss = [t for t in l['shape'] if not os.path.exists(os.path.join(SRC, 'targets', t.replace('*', 'l') + '.target.gz'))]
        if miss: print('no such shape', miss); [l['shape'].pop(t) for t in miss]
        c = Child(l); c.clothes = dressed(c); c.hair = hair(c, l['hair'], None); o[k] = c
    return o


if __name__ == '__main__' and sys.argv[4:5] == ['rest']:
    os.makedirs(OUT, exist_ok=True)
    C = cast(sys.argv[5] if len(sys.argv) > 5 else 'A,B,C')
    for k, c in C.items(): at_rest(c, os.path.join(OUT, 'rest' + k))
    json.dump({k: dict(zip(('turn', 'at'), ({b: m.round(5).tolist() for b, m in q.items()} for q in pose(C['A'], p)))) | {'down': [sd for sd in 'rl' if 'plant_' + sd in p]} for k, p in POSE.items()}, open(os.path.join(OUT, 'poses.json'), 'w')) if 'A' in C else 0   # (for kid_motion.py, which makes clips of one moment of them)
elif __name__ == '__main__':
    os.makedirs(OUT, exist_ok=True); plain = Child({'plain': True}); print('at nine, before any change of ours:'); print(json.dumps({k: round(float(v), 4) for k, v in plain.measure.items()}, indent=1)); C = cast(); shots = {}; blob = bytearray(); held = lambda e: dict(head=FACE[e][2])
    def put(name, fig):
        ms = []
        for m in fig:
            X = m[1].astype('<f4'); T_ = m[2].astype('<u4'); e = {'name': m[0], 'tone': m[3], 'at': len(blob), 'n': len(X)}; blob.extend(X.tobytes()); e['tri'] = len(blob); e['m'] = T_.size; blob.extend(T_.tobytes())
            if len(m) > 4: e['ang'] = len(blob); blob.extend(m[4].astype('<f4').tobytes())
            ms.append(e)
        shots[name] = ms
    for k, c in C.items():
        put(f'{k}/stand', figure(c, POSE['stand'], *FACE['rest'][:2], c.hair)); put(f'{k}/head', figure(c, {}, *FACE['rest'][:2], c.hair, head_only=True))
        for e in (FACE if k == 'A' else ('laugh', 'awe')): put(f'{k}/face/{e}', figure(c, held(e), *FACE[e][:2], c.hair, head_only=True))
    a = C['A']; put('A/plain', figure(a, {}, *FACE['rest'][:2], a.hair)); put('A/skull', figure(a, {}, *FACE['rest'][:2], a.hair, bald=True, head_only=True))
    for p, e in (('walk', 'rest'), ('point', 'delight'), ('creep', 'mischief'), ('crouch', 'concentration'), ('run', 'laugh')): put(f'A/{p}', figure(a, POSE[p], *FACE[e][:2], a.hair))
    info = {k: {'eye': [float(x) for x in (c.eye['R'][0] + c.eye['L'][0]) / 2], 'top': float(c.P[:BODY, 1].max()), 'chin': float(c.chin)} for k, c in C.items()}
    open(os.path.join(OUT, 'found.bin'), 'wb').write(bytes(blob)); json.dump({'shots': shots, 'info': info, 'measure': plain.measure}, open(os.path.join(OUT, 'found.json'), 'w')); print(len(blob) // 1000, 'kB', len(shots), 'figures')
