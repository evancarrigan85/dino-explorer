// A function of the painter's shader, run here without a graphics card, so that a check can ask what colour a place is. It knows only the small part of the shading language that such a function is written in:
// float, int, bool and vec2 to vec4, their swizzles, if, else and return. No loops, no textures.
//   const hairAt = shade(source, 'hairAt', { tone: [r, g, b], hs: 0.5, ... }); hairAt([u, v, z], 1, ...)   the uniforms by name, a vector as a list; another function of the shader that it calls is given in the same way
const each = (f, ...A) => { const n = Math.max(...A.map(a => Array.isArray(a) ? a.length : 0)); return n ? Array.from({ length: n }, (_, i) => f(...A.map(a => Array.isArray(a) ? a[i] : a))) : f(...A); };
const flat = (n, A) => { const q = A.flat(); return q.length === 1 ? Array(n).fill(q[0]) : q.slice(0, n); }, clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const LIB = {
  add: (a, b) => each((x, y) => x + y, a, b), sub: (a, b) => each((x, y) => x - y, a, b), mul: (a, b) => each((x, y) => x * y, a, b), div: (a, b) => each((x, y) => x / y, a, b), neg: a => each(x => -x, a),
  dot: (a, b) => a.reduce((s, x, i) => s + x * b[i], 0), length: a => Math.hypot(...[a].flat()), normalize: a => { const l = Math.hypot(...a); return a.map(x => x / l); },
  mix: (a, b, t) => each((x, y, u) => x + (y - x) * u, a, b, t), smoothstep: (a, b, x) => each((p, q, r) => { const t = clamp((r - p) / (q - p), 0, 1); return t * t * (3 - 2 * t); }, a, b, x), step: (a, x) => each((p, q) => q < p ? 0 : 1, a, x), clamp: (x, a, b) => each(clamp, x, a, b),
  vec2: (...A) => flat(2, A), vec3: (...A) => flat(3, A), vec4: (...A) => flat(4, A), float: x => +x, atan: (y, x = 1) => Math.atan2(y, x),
  at: (v, s) => s.length === 1 ? v['xyzwrgba'.indexOf(s) % 4] : [...s].map(c => v['xyzwrgba'.indexOf(c) % 4]),
};
for (const k of ['abs', 'min', 'max', 'sqrt', 'pow', 'sin', 'cos', 'floor', 'sign', 'exp', 'acos']) LIB[k] = (...A) => each(Math[k], ...A);
const RANK = { '||': 1, '&&': 2, '==': 3, '!=': 3, '<': 4, '>': 4, '<=': 4, '>=': 4, '+': 5, '-': 5, '*': 6, '/': 6 }, OP = { '+': 'add', '-': 'sub', '*': 'mul', '/': 'div' }, TYPE = /^(float|int|bool|vec[234])$/;

export function shade(source, name, uniforms) {
  const code = source.replace(/\/\*[^]*?\*\//g, ' ').replace(/\/\/[^\n]*/g, ' '), from = code.search(new RegExp('\\b(float|vec[234])\\s+' + name + '\\s*\\('));
  if (from < 0) throw Error('no ' + name + ' in the shader');
  const T = code.slice(from).match(/\d*\.\d+|\d+\.?|[A-Za-z_]\w*|[<>=!+\-*/]=|&&|\|\||\S/g), own = new Set(); let i = 2;
  const eat = t => { if (T[i] !== t) throw Error(name + ': "' + t + '" was looked for, and "' + T.slice(i, i + 6).join(' ') + '" found'); i++; };
  const args = () => { const A = []; eat('('); while (T[i] !== ')') { A.push(choose()); if (T[i] === ',') i++; } i++; return A.join(','); };
  const one = () => {
    const t = T[i++]; let e;
    if (t === '(') { e = choose(); eat(')'); } else if (t === '-') return 'L.neg(' + one() + ')'; else if (t === '!') return '!' + one(); else if (/^[\d.]/.test(t)) e = String(+t);
    else if (T[i] === '(') { const by = LIB[t] ? 'L.' : typeof uniforms[t] === 'function' ? 'U.' : ''; if (!by) throw Error(name + ' calls ' + t); e = by + t + '(' + args() + ')'; }
    else { if (!own.has(t) && !(t in uniforms)) throw Error(name + ' needs ' + t); e = own.has(t) ? '$' + t : 'U.' + t; }
    while (T[i] === '.') { e = 'L.at(' + e + ',"' + T[i + 1] + '")'; i += 2; }
    return e; };
  const chain = low => { let a = one(); while (RANK[T[i]] >= low) { const o = T[i++], b = chain(RANK[o] + 1); a = OP[o] ? 'L.' + OP[o] + '(' + a + ',' + b + ')' : '(' + a + o + b + ')'; } return a; };
  const choose = () => { const q = chain(1); if (T[i] !== '?') return q; i++; const a = choose(); eat(':'); return '(' + q + '?' + a + ':' + choose() + ')'; };
  const say = () => {
    if (T[i] === '{') { i++; let s = '{'; while (T[i] !== '}') s += say(); i++; return s + '}'; }
    if (T[i] === 'if') { i++; eat('('); const q = choose(); eat(')'); let s = 'if(' + q + ')' + say(); if (T[i] === 'else') { i++; s += 'else ' + say(); } return s; }
    if (T[i] === 'return') { i++; const e = choose(); eat(';'); return 'return ' + e + ';'; }
    if (TYPE.test(T[i]) && T[i + 1] !== '(') { i++; const L = []; do { if (T[i] === ',') i++; const v = T[i++]; let e = '0'; if (T[i] === '=') { i++; e = choose(); } own.add(v); L.push('$' + v + '=' + e); } while (T[i] === ','); eat(';'); return 'var ' + L.join(',') + ';'; }
    const v = T[i++], o = T[i++], e = choose(); eat(';'); if (!own.has(v)) throw Error(name + ' writes to ' + v);
    return o === '=' ? '$' + v + '=' + e + ';' : '$' + v + '=L.' + OP[o[0]] + '($' + v + ',' + e + ');'; };
  const P = []; eat('('); while (T[i] !== ')') { if (T[i] === ',') i++; if (T[i] === 'in') i++; i++; P.push(T[i]); own.add(T[i++]); } i++; eat('{');
  let body = ''; while (T[i] !== '}') body += say();
  const f = new Function('L', 'U', ...P.map(p => '$' + p), body); return (...A) => f(LIB, uniforms, ...A); }
