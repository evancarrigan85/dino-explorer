// The head, the arms and the legs of a child who was shaped from an open body and not built out of balls and rods (tools/build_kid.py makes kid-big.ts, and says where it comes from). Only what shows of a dressed child is kept there.
// Here they are unpacked and hung on the child's own bones. What the face does travels with each of its points, in the places a point that hangs on one bone leaves free: paint.ts, `faced`, takes them up.
// (Only what sculpts needs this: sculptor.ts. Nothing the page itself runs on may import it.)
import type { Skin, V3 } from './sculpt';
import { ARM, EYE, HEAD, LEG, RE } from './kid-big';
import { EYE as WHITE, SKIN } from './people';

const raw = (s: string) => Uint8Array.from(atob(s), c => c.charCodeAt(0)), i16 = (s: string) => new Int16Array(raw(s).buffer), i8 = (s: string) => new Int8Array(raw(s).buffer);
/** which way the skin faces at each point */
const facing = (pos: Float32Array, tri: Uint32Array) => { const n = new Float32Array(pos.length); for (let i = 0; i < tri.length; i += 3) { const [a, b, c] = [tri[i] * 3, tri[i + 1] * 3, tri[i + 2] * 3], u = [0, 1, 2].map(k => pos[b + k] - pos[a + k]), v = [0, 1, 2].map(k => pos[c + k] - pos[a + k]), q = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]; for (const o of [a, b, c]) for (let k = 0; k < 3; k++) n[o + k] += q[k]; } for (let i = 0; i < n.length; i += 3) { const l = Math.hypot(n[i], n[i + 1], n[i + 2]) || 1; n[i] /= l; n[i + 1] /= l; n[i + 2] /= l; } return n; };
/** only the points that are used: a coarse skin keeps few of them */
const lean = (s: Skin): Skin => { const to = new Int32Array(s.pos.length / 3).fill(-1), from: number[] = [], tri = s.tri.map(v => to[v] < 0 ? (from.push(v), to[v] = from.length - 1) : to[v]), take = <T extends Float32Array | Uint8Array>(A: T, n: number): T => { const o = new (A.constructor as new (n: number) => T)(from.length * n); from.forEach((v, i) => { for (let k = 0; k < n; k++) o[i * n + k] = A[v * n + k]; }); return o; }; return { pos: take(s.pos, 3), nor: take(s.nor, 3), info: take(s.info, 4), bone: take(s.bone, 4), wt: take(s.wt, 4), tri }; };
const level = (q: number) => q < 1.4 ? 0 : q < 3.5 ? 1 : 2;
/** the marks a point of such a face carries in `info`: 2 and over, skin of a shaped face (and how near the lashes); from 4, the lining of its mouth */
export const SHAPED = 2, LINING = 5;

export function shapedHead(q: number, names: string[], at: (u: number, v: number, w: number) => V3, K: number, spine: number[][], room: (p: V3, n: V3) => number): Skin[] {
  const P = i16(HEAD.at), n = P.length / 3, tri = new Uint32Array(new Uint16Array(raw(HEAD.tri[level(q)]).buffer)), full = new Uint32Array(new Uint16Array(raw(HEAD.tri[0]).buffer)), pos = new Float32Array(n * 3), info = new Float32Array(n * 4), bone = new Uint8Array(n * 4), wt = new Float32Array(n * 4), N = (k: string) => names.indexOf(k), hd = N('head'), m = spine.length - 1;
  for (let i = 0; i < n; i++) pos.set(at(P[i * 3] / 16000, P[i * 3 + 1] / 16000, P[i * 3 + 2] / 16000), i * 3);
  const nor = facing(pos, full), open = raw(HEAD.open), neck = raw(HEAD.neck), smile = i8(HEAD.smile), jaw = raw(HEAD.jaw), shut = i8(HEAD.shut), glad = i8(HEAD.glad), lash = raw(HEAD.lash), lining = raw(HEAD.inside);
  for (let i = 0; i < n; i++) { const p = [pos[i * 3], pos[i * 3 + 1], pos[i * 3 + 2]] as V3, k = neck[i] / 255, y = p[1];
    info[i * 4] = (0.25 + 0.75 * open[i] / 255) * room(p, [nor[i * 3], nor[i * 3 + 1], nor[i * 3 + 2]]); info[i * 4 + 2] = SKIN; info[i * 4 + 3] = lining[i] ? LINING : SHAPED + lash[i] / 255;
    if (k < 0.02) { bone.set([hd, smile[i * 3] + 128, smile[i * 3 + 1] + 128, smile[i * 3 + 2] + 128], i * 4); wt[i * 4] = 1; info[i * 4 + 1] = jaw[i] + 256 * (shut[i] + 128) + 65536 * (glad[i] + 128); continue; }
    // (the neck hangs on the last joints of the back, each by how near it is, and goes over into the head)
    let j = m; while (j > m - 3 && spine[j - 1][1] > y) j--; const a = spine[j - 1], b = spine[j], f = Math.max(0, Math.min(1, (y - a[1]) / (b[1] - a[1]))); bone.set([hd, N('s' + j), N('s' + (j - 1)), 0], i * 4); wt.set([1 - k, k * f, k * (1 - f), 0], i * 4); info[i * 4 + 1] = 256 * 128 + 65536 * 128; }
  const out = [lean({ pos, nor, info, bone, wt, tri })];
  // the eyes: the front of a ball each
  const rows = q < 1.4 ? 12 : q < 3.5 ? 8 : 5, round = q < 1.4 ? 28 : q < 3.5 ? 18 : 10; for (const s of [1, -1]) { const E: Skin = { pos: new Float32Array(rows * round * 3 + 3), nor: new Float32Array(rows * round * 3 + 3), info: new Float32Array(rows * round * 4 + 4), bone: new Uint8Array(rows * round * 4 + 4), wt: new Float32Array(rows * round * 4 + 4), tri: new Uint32Array(0) }, T: number[] = [], put = (i: number, d: V3) => { E.pos.set(at(EYE[0] + d[0] * RE, EYE[1] + d[1] * RE, (EYE[2] + d[2] * RE * 1) * 1).map((v, k) => k === 2 ? v * s : v), i * 3); E.nor.set([d[0], d[1], d[2] * s], i * 3); E.info.set([1, 0, WHITE, 1], i * 4); E.bone[i * 4] = hd; E.wt[i * 4] = 1; };
    put(0, [1, 0, 0]); for (let r = 0; r < rows; r++) for (let c = 0; c < round; c++) { const a = (r + 1) / rows * 1.35, g = c / round * 2 * Math.PI; put(1 + r * round + c, [Math.cos(a), Math.sin(a) * Math.cos(g), Math.sin(a) * Math.sin(g)]); const d = (c + 1) % round, o = 1 + r * round, u = o - round; if (!r) T.push(0, 1 + c, 1 + d); else T.push(u + c, o + c, o + d, u + c, o + d, u + d); }
    if (s > 0) for (let i = 0; i < T.length; i += 3) [T[i + 1], T[i + 2]] = [T[i + 2], T[i + 1]]; E.tri = new Uint32Array(T); out.push(E); }
  void K; return out; }

/** an arm and a leg, each with its mirror */
export function shapedLimbs(q: number, names: string[], which: 'arm' | 'leg', room: (p: V3, n: V3) => number): Skin[] {
  const A = which === 'arm' ? ARM : LEG, P = i16(A.at), n = P.length / 3, W = raw(A.wt), m = W.length / n, tri = new Uint32Array(new Uint16Array(raw(A.tri[level(q)]).buffer)), full = new Uint32Array(new Uint16Array(raw(A.tri[0]).buffer)), open = which === 'arm' ? raw(ARM.open) : null, on = which === 'arm' ? ['arm', 'fore', 'palm'] : ['thigh', 'shin'];
  return [1, -1].map(s => { const pos = Float32Array.from(P, (v, i) => v / 32000 * (i % 3 === 2 ? s : 1)), turn = (t: Uint32Array) => s > 0 ? t.slice() : t.map((_, i) => t[i % 3 === 0 ? i : i % 3 === 1 ? i + 1 : i - 1]), nor = facing(pos, turn(full)), info = new Float32Array(n * 4), bone = new Uint8Array(n * 4), wt = new Float32Array(n * 4);
    for (let i = 0; i < n; i++) { const p = [pos[i * 3], pos[i * 3 + 1], pos[i * 3 + 2]] as V3; info.set([(open ? 0.35 + 0.65 * open[i] / 255 : 1) * room(p, [nor[i * 3], nor[i * 3 + 1], nor[i * 3 + 2]]), p[1], SKIN, 0], i * 4); let all = 0; for (let j = 0; j < m; j++) all += W[i * m + j]; for (let j = 0; j < m; j++) { bone[i * 4 + j] = names.indexOf(on[j] + (s > 0 ? 'R' : 'L')); wt[i * 4 + j] = W[i * m + j] / (all || 1); } }
    return lean({ pos, nor, info, bone, wt, tri: turn(tri) }); }); }
