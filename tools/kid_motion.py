"""How the children move: clips from the Universal Animation Library by Quaternius (CC0 1.0), put onto the children's own skeleton (tools/kid_foundation.py), which has the same bones under the same names.

  ~/.venvs/dino/bin/python -I tools/kid_motion.py <UAL1_Standard.glb> <restA.json of kid_foundation.py> <out.json> [<app/src/creatures/body/kid-moves.ts>]

What is taken of a clip is how each bone is turned in the world against how it is at rest, and where the ankles and the hips are, in lengths of a leg. Where our child's rest differs from theirs (our arms hang down from the shoulder, theirs are held straight out) the difference is taken out first.
Nothing about a child is in here: app/src/creatures/body/kidmove.ts puts the feet down on the child's own legs and makes a child's walk of it.
"""
import base64, json, os, struct, sys
import numpy as np

CLIPS = {'idle': ('Idle_Loop', 20), 'walk': ('Walk_Loop', 24), 'jog': ('Jog_Fwd_Loop', 24), 'run': ('Sprint_Loop', 20), 'creep': ('Crouch_Fwd_Loop', 28), 'low': ('Crouch_Idle_Loop', 16), 'kneel': ('Fixing_Kneeling', 40), 'pick': ('PickUp_Table', 16), 'reach': ('Interact', 24), 'dance': ('Dance_Loop', 20), 'talk': ('Idle_Talking_Loop', 24), 'sit': ('Sitting_Idle_Loop', 12), 'swim': ('Swim_Fwd_Loop', 20)}


def quat(M):
    """of a turn, x y z w"""
    K = np.array([[M[0, 0] - M[1, 1] - M[2, 2], 0, 0, 0], [M[0, 1] + M[1, 0], M[1, 1] - M[0, 0] - M[2, 2], 0, 0], [M[0, 2] + M[2, 0], M[1, 2] + M[2, 1], M[2, 2] - M[0, 0] - M[1, 1], 0], [M[2, 1] - M[1, 2], M[0, 2] - M[2, 0], M[1, 0] - M[0, 1], M[0, 0] + M[1, 1] + M[2, 2]]]) / 3
    v = np.linalg.eigh(K)[1][:, -1]; return v if v[3] >= 0 else -v
def turnOf(q): x, y, z, w = q; return np.array([[1 - 2 * (y * y + z * z), 2 * (x * y - z * w), 2 * (x * z + y * w)], [2 * (x * y + z * w), 1 - 2 * (x * x + z * z), 2 * (y * z - x * w)], [2 * (x * z - y * w), 2 * (y * z + x * w), 1 - 2 * (x * x + y * y)]])
def frame(a, b):
    """a turn that lays x along a, and y as near b as it can"""
    x = a / np.linalg.norm(a); y = b - x * (x @ b); y = y / np.linalg.norm(y); return np.stack([x, y, np.cross(x, y)], 1)
OURS = np.array([[0, 0, 1.], [0, 1, 0], [-1, 0, 0]])   # their z forward, x to the left; ours x forward, z to the right


class Theirs:
    def __init__(s, path):
        b = open(path, 'rb').read(); n = struct.unpack('<I', b[12:16])[0]; s.j = json.loads(b[20:20 + n]); s.B = b[28 + n:]; s.N = s.j['nodes']; s.par = {c: i for i, n in enumerate(s.N) for c in n.get('children', [])}; s.at = {n.get('name'): i for i, n in enumerate(s.N)}
        s.order = []; [s.seen(i) for i in range(len(s.N))]; s.rest = s.world({})
    def seen(s, i):
        if i in s.order: return
        if i in s.par: s.seen(s.par[i])
        s.order.append(i)
    def acc(s, i): a = s.j['accessors'][i]; v = s.j['bufferViews'][a['bufferView']]; c = {'SCALAR': 1, 'VEC3': 3, 'VEC4': 4}[a['type']]; assert a['componentType'] == 5126; return np.frombuffer(s.B, '<f4', a['count'] * c, v.get('byteOffset', 0) + a.get('byteOffset', 0)).reshape(-1, c).astype(float)
    def world(s, over):
        """where each bone is, and how it is turned, in our axes"""
        R, P = {}, {}
        for i in s.order:
            n = s.N[i]; r = turnOf(over.get((i, 'rotation'), n.get('rotation', [0, 0, 0, 1]))); t = np.array(over.get((i, 'translation'), n.get('translation', [0, 0, 0])), float); p = s.par.get(i)
            R[i], P[i] = (R[p] @ r, P[p] + R[p] @ t) if p is not None else (r, t)
        return {n: (OURS @ R[i], OURS @ P[i]) for n, i in s.at.items()}
    def clip(s, name, n, loops):
        a = next(a for a in s.j['animations'] if a['name'] == name); tr = []; end = 0
        for c in a['channels']:
            if c['target']['path'] == 'scale': continue
            q = a['samplers'][c['sampler']]; t = s.acc(q['input'])[:, 0]; end = max(end, t[-1]); tr.append((c['target']['node'], c['target']['path'], t, s.acc(q['output'])))
        out = []
        for k in range(n):
            T = end * k / (n if loops else n - 1); o = {}
            for node, path, t, v in tr:
                i = min(len(t) - 2, max(0, np.searchsorted(t, T) - 1)) if len(t) > 1 else 0; u = (T - t[i]) / (t[i + 1] - t[i]) if len(t) > 1 else 0; x, y = v[i], v[min(i + 1, len(v) - 1)]
                if path == 'rotation' and x @ y < 0: y = -y
                x = x + (y - x) * u; o[(node, path)] = x / np.linalg.norm(x) if path == 'rotation' else x
            out.append(s.world(o))
        return out, end


def held(f, balls, speed, n, high):
    """a foot that is down goes back exactly as fast as the ground does, from when it lands until it leaves; what that moves it by is let go of through the air. high: lifted this much on the way, where the clip only shuffles"""
    f = f.copy()
    for a in (0, 3):   # (by the ball of the foot, which is what it turns over)
        down = (f[:, a + 1] < .035) & (np.roll(f[:, a], -1) < f[:, a]); i0 = next(i for i in range(n) if down[i] and not down[i - 1]); order = [(i0 + k) % n for k in range(n)]; runs, k = [], 0
        while k < n:
            if not down[order[k]]: k += 1; continue
            e = k
            while e + 1 < n and down[order[e + 1]]: e += 1
            runs.append((k, e)); k = e + 1
        off = np.full(n + 1, np.nan)
        for s, e in runs: k = np.arange(s, e + 1); x = balls[[order[j] for j in k], a // 3]; off[s:e + 1] = (x.mean() - speed / n * (k - k.mean())) - x
        off[n] = off[0]; ok = ~np.isnan(off); off = np.interp(np.arange(n + 1), np.where(ok)[0], off[ok])
        for k in range(n): f[order[k], a] += off[k]
        if high:   # (up quickly, and let down slowly)
            for (s0, e0), (s1, _) in zip(runs, runs[1:] + [(runs[0][0] + n, 0)]):
                for k in range(e0 + 1, s1): u = (k - e0) / (s1 - e0); f[order[k % n], a + 1] += high * np.sin(np.pi * u ** .8) ** 1.2
        for s, e in runs:
            for k in range(s, e + 1): f[order[k], a + 1] = min(f[order[k], a + 1], .0 if s < k < e else .035)
    return [[round(float(v), 4) for v in r] for r in f]


def main(glb, rest, to):
    T = Theirs(glb); ours = json.load(open(rest)); J = {b: np.array(p) for b, p in zip(ours['bones'], ours['joints'])}; name = lambda b: 'Head' if b == 'head' else b; t0 = {b: T.rest[name(b)][1] for b in J if b != 'Root'}; A = {}
    nxt = {'upperarm': 'lowerarm', 'lowerarm': 'hand', 'hand': 'middle_01', 'thigh': 'calf', 'calf': 'foot'}
    for b in t0:
        base, sd = (b[:-2], b[-2:]) if b[-2:] in ('_r', '_l') else (b, ''); knuckles = lambda P: P['index_01' + sd] - P['pinky_01' + sd]; fwd = np.array([1., 0, 0]); out = np.array([0, 0, 1.])
        if base in ('upperarm', 'lowerarm', 'hand'): f = lambda P: frame(P[nxt[base] + sd] - P[b], knuckles(P) if base != 'upperarm' else fwd)
        elif base in ('thigh', 'calf'): f = lambda P: frame(P[nxt[base] + sd] - P[b], out)
        elif base in ('foot', 'ball'): f = lambda P: frame((P['ball' + sd] - P['foot' + sd]) * [1, 0, 1], np.array([0, 1., 0]))
        elif base[:-3] in ('index', 'middle', 'ring', 'pinky', 'thumb'):
            i = int(base[-1]); g, h = (f'{base[:-1]}{i}', f'{base[:-1]}{i + 1}') if i < 3 else (f'{base[:-1]}2', f'{base[:-1]}3'); f = lambda P, g=g, h=h: frame(P[h + sd] - P[g + sd], knuckles(P) if base[:5] != 'thumb' else np.cross(knuckles(P), P['middle_01' + sd] - P['hand' + sd]))
        else: f = lambda P: np.eye(3)
        A[b] = f(t0) @ f(J).T
    bones = [b for b in ours['bones'] if b != 'Root' and not b[-4:-2] == '03']; leg0 = np.linalg.norm(t0['thigh_r'] - t0['calf_r']) + np.linalg.norm(t0['calf_r'] - t0['foot_r']); o = {'from': 'Universal Animation Library by Quaternius, CC0 1.0', 'bones': bones, 'clips': {}}
    sole = lambda P: [(P['foot_r'] * [1, 0, 1] - [.065, 0, 0] * np.ones(3)) , P['ball_r'] * [1, 0, 1], T.rest['ball_leaf_r'][1] * [1, 0, 1]]; S = sole(t0)
    for key, (nm, n) in CLIPS.items():
        loops = nm.endswith('_Loop') or nm == 'Fixing_Kneeling'; F, secs = T.clip(nm, n, loops); q = []; hip = []; foot = []; balls = []
        for W in F:
            D = {b: W[name(b)][0] @ T.rest[name(b)][0].T for b in t0}; q.append([np.round(quat(D[b] @ A[b]) * 10000).astype(int).tolist() for b in bones]); hip.append(((W['thigh_r'][1] + W['thigh_l'][1]) / 2 / leg0).round(4).tolist()); row = []
            for sd in 'rl':
                m = np.array([1, 1, 1 if sd == 'r' else -1]); a = W['foot_' + sd][1]; clear = min(*[(a + D['foot_' + sd] @ (p * m - t0['foot_' + sd]))[1] for p in S[:2]], (W['ball_' + sd][1] + D['ball_' + sd] @ (S[2] * m - t0['ball_' + sd]))[1]); row += [a[0] / leg0, clear / leg0, a[2] / leg0]   # (where the ankle is over the ground, and how far the sole is off it)
            foot.append([round(float(v), 4) for v in row]); balls.append([W['ball_r'][1][0] / leg0, W['ball_l'][1][0] / leg0])
        f = np.array(foot); speed = 0
        if key in ('walk', 'jog', 'run', 'creep'):   # how far the ground goes by in one round: what a foot on the ground does
            g = np.diff(np.concatenate([f, f[:1]]), axis=0); on = (f[:, [1, 4]] < .03) & (np.roll(f, -1, 0)[:, [1, 4]] < .03) & (g[:, [0, 3]] < 0); speed = float(-np.median(g[:, [0, 3]][on]) * n); foot = held(f, np.array(balls), speed, n, .20 if key == 'creep' else 0)
        o['clips'][key] = {'of': nm, 'secs': round(float(secs), 3), 'loop': loops, 'n': n, 'stride': round(speed, 3), 'hip': hip, 'foot': foot, 'q': q}; print(key.ljust(6), nm.ljust(18), f'{secs:.2f} s', n, 'kept; one round', round(speed, 2), 'legs; sole at lowest', f[:, [1, 4]].min().round(3), 'hips', np.array(hip)[:, 1].min(), np.array(hip)[:, 1].max())
    # the poses made for these children by hand (POSE in kid_foundation.py), as clips of a single moment
    leg = np.linalg.norm(J['thigh_r'] - J['calf_r']) + np.linalg.norm(J['calf_r'] - J['foot_r'])
    for key, p in json.load(open(os.path.join(os.path.dirname(rest), 'poses.json'))).items():
        G = {b: np.array(m) for b, m in p['turn'].items()}; at = {b: np.array(m) for b, m in p['at'].items()}; row = []
        for sd in 'rl':
            m = np.array([1, 1, 1 if sd == 'r' else -1]); f = lambda q, b: (at[b] + G[b] @ (np.array(ours['sole'][q]) * m - J[b]))[1]; row += [[at['foot_' + sd][0], min(f('heel', 'foot_' + sd), f('ball', 'foot_' + sd), f('toe', 'ball_' + sd)), at['foot_' + sd][2]]]
        low = min(r_[1] for r_ in row); mid = (at['thigh_r'] + at['thigh_l']) / 2; c = (row[0][0] + row[1][0]) / 2 if key in ('stand', 'standB', 'standC', 'standL', 'found') else mid[0]; row = [v for sd, r_ in zip('rl', row) for v in ((r_[0] - c) / leg, 0 if sd in p['down'] else max(0, r_[1] - low) / leg, r_[2] / leg)]
        o['clips'][key if key not in o['clips'] else key + 'P'] = {'of': 'ours', 'secs': 1, 'loop': False, 'n': 1, 'stride': 0, 'hip': [[round(float(v), 4) for v in ((mid[0] - c) / leg, (mid[1] - low) / leg, mid[2] / leg)]], 'foot': [[round(float(v), 4) for v in row]], 'q': [[np.round(quat(G[b]) * 10000).astype(int).tolist() for b in bones]]}
    json.dump(o, open(to, 'w'), separators=(',', ':')); print('our own:', [k for k, c in o['clips'].items() if c['of'] == 'ours'])


USED = 'idle walk run creep low kneel dance sit swim stand standB standC standL point creepP crouch offer found'.split()
def packed(clips, folder, to):
    """for the app: the clips the acts use, and the bones of the three who walk along"""
    C = json.load(open(clips)); b64 = lambda a, t: base64.b64encode(np.round(a).astype(t).tobytes()).decode(); o = {}
    for k in USED: c = C['clips'][k]; o[k] = {'of': c['of'], 'secs': c['secs'], 'loop': c['loop'], 'n': c['n'], 'stride': c['stride'], 'hip': b64(np.array(c['hip']) * 1e4, '<i2'), 'foot': b64(np.array(c['foot']) * 1e4, '<i2'), 'q': b64(np.array(c['q']), '<i2')}
    R = {}
    for k in ('big', 'middle', 'little'): j = json.load(open(os.path.join(folder, f'rest{k}.json'))); r = lambda v: [round(float(x), 5) for x in v]; R[k] = {'joints': [r(v) for v in j['joints']], 'sole': {n: r(v) for n, v in j['sole'].items()}, 'measure': j['measure']}
    j = json.load(open(os.path.join(folder, 'restbig.json')))
    open(to, 'w').write('// Made by tools/kid_motion.py; never edited by hand. How the children on the open skeleton move: clips of the Universal Animation Library by Quaternius (CC0 1.0), and poses of our own (`of`: ours), on the bones of the MakeHuman / MPFB2 rig `game_engine` (CC0 1.0). kidmove.ts reads them.\n// The bones of the three are at 9.5, 6.5 and 3.5 years; `measure` is before anything of ours was changed (docs/looks/kids/FOUNDATION.md holds it against children who were measured).\n'
        + f"export const BONES = {json.dumps(j['bones'])};\nexport const PARENT = {json.dumps(j['parent'])};\nexport const MOVED = {json.dumps(C['bones'])};\nexport const RIGS = {json.dumps(R)};\nexport const CLIPS = {json.dumps(o)};\n"); print(to, os.path.getsize(to) // 1000, 'kB')


if __name__ == '__main__':
    main(*sys.argv[1:4])
    if len(sys.argv) > 4: packed(sys.argv[3], os.path.dirname(sys.argv[2]), sys.argv[4])
