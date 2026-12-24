// The Earth's sphere, made straight into the arrays the graphics chip takes. It is three.js's icosahedron, each of its twenty faces cut into the same small triangles in the same places, but every corner is made once and
// shared by the triangles that meet there. (Made its own way and then searched for the corners that repeat, it had held the page for over a second on a phone.)
import * as THREE from 'three';
const G = (1 + Math.sqrt(5)) / 2, AT = [[-1, G, 0], [1, G, 0], [-1, -G, 0], [1, -G, 0], [0, -1, G], [0, 1, G], [0, -1, -G], [0, 1, -G], [G, 0, -1], [G, 0, 1], [-G, 0, -1], [-G, 0, 1]];
const FACES = [[0, 11, 5], [0, 5, 1], [0, 1, 7], [0, 7, 10], [0, 10, 11], [1, 5, 9], [5, 11, 4], [11, 10, 2], [10, 7, 6], [7, 1, 8], [3, 9, 4], [3, 4, 2], [3, 2, 6], [3, 6, 8], [3, 8, 9], [4, 9, 5], [2, 4, 11], [6, 2, 10], [8, 6, 7], [9, 8, 1]];
/** a ball of radius 1, each face's edge cut into detail + 1 */
export function ball(detail: number): THREE.BufferGeometry { const n = detail + 1, V = 10 * n * n + 2, pos = new Float32Array(V * 3), idx = V > 65535 ? new Uint32Array(60 * n * n) : new Uint16Array(60 * n * n), edge = new Map<number, number>(); let v = 0, k = 0;
  const put = (x: number, y: number, z: number) => { const l = Math.sqrt(x * x + y * y + z * z); pos[v * 3] = x / l; pos[v * 3 + 1] = y / l; pos[v * 3 + 2] = z / l; return v++; };
  for (const c of AT) put(c[0], c[1], c[2]);
  // (the corners along an edge, from its end p to its end q: made by the first face that has it)
  const along = (p: number, q: number, i: number) => { if (!i) return p; if (i === n) return q; const flip = p > q, a = flip ? q : p, b = flip ? p : q, key = a * 12 + b; let e = edge.get(key); if (e === undefined) { edge.set(key, e = v); for (let j = 1; j < n; j++) { const f = j / n, A = AT[a], B = AT[b]; put(A[0] + (B[0] - A[0]) * f, A[1] + (B[1] - A[1]) * f, A[2] + (B[2] - A[2]) * f); } } return e + (flip ? n - i : i) - 1; };
  let was = new Uint32Array(n + 1), row = new Uint32Array(n + 1);
  for (const [a, b, c] of FACES) { const A = AT[a], B = AT[b], C = AT[c];
    for (let i = 0; i <= n; i++) { const m = n - i;   // (row i runs from the edge a–c to the edge b–c, m steps long)
      for (let j = 0; j <= m; j++) row[j] = !i ? along(a, b, j) : !j ? along(a, c, i) : j === m ? along(b, c, i) : put((A[0] * (m - j) + B[0] * j + C[0] * i) / n, (A[1] * (m - j) + B[1] * j + C[1] * i) / n, (A[2] * (m - j) + B[2] * j + C[2] * i) / n);
      if (i) for (let j = 0; j <= m; j++) { idx[k++] = was[j + 1]; idx[k++] = row[j]; idx[k++] = was[j]; if (j < m) { idx[k++] = was[j + 1]; idx[k++] = row[j + 1]; idx[k++] = row[j]; } }
      [was, row] = [row, was]; } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setIndex(new THREE.BufferAttribute(idx, 1)); return g; }
