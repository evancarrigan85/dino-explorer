// Boxes that stand in for what is not made yet: one for an animal, one for a trunk. They are put, lit and shaded exactly as the real things will be, so whoever builds those can see at once whether theirs stand where they should. When both the
// bodies and the land are done nobody uses this file, and it goes.
import type { Prog } from '../engine/shaders';
import type { Kit } from './types';

const VS = `layout(location=0) in vec3 at; layout(location=1) in vec3 nor; layout(location=2) in vec4 put; layout(location=3) in vec4 size; layout(location=4) in vec4 tint; out vec3 P,N; flat out vec3 C;
void main(){ vec3 q=at*size.xyz; float c=cos(put.w), s=sin(put.w); P=vec3(put.x+q.x*c-q.y*s,put.y+(q.x*s+q.y*c)*size.w,put.z+q.z*tint.w); N=vec3(nor.x*c-nor.y*s,(nor.x*s+nor.y*c)/size.w,nor.z/tint.w); C=tint.rgb; gl_Position=PUT(P); }`;
const FS = `in vec3 P,N; flat in vec3 C; void main(){ vec3 n=normalize(N); float sun; vec3 c=painted(C,n,P,1.,0.,sun); o=vec4(airy(drowned(c,P,vec3(.20,.33,.31)),P),1.); }`;
const cube = () => { const o: number[] = []; for (const [n, a, b] of [[[1, 0, 0], [0, 1, 0], [0, 0, 1]], [[-1, 0, 0], [0, 0, 1], [0, 1, 0]], [[0, 1, 0], [0, 0, 1], [1, 0, 0]], [[0, -1, 0], [1, 0, 0], [0, 0, 1]], [[0, 0, 1], [1, 0, 0], [0, 1, 0]], [[0, 0, -1], [0, 1, 0], [1, 0, 0]]]) for (const [u, v] of [[-1, -1], [1, -1], [1, 1], [-1, -1], [1, 1], [-1, 1]]) o.push(...[0, 1, 2].map(i => (n[i] + a[i] * u + b[i] * v) / 2 + (i === 2 ? 0.5 : 0)), ...n); return new Float32Array(o); };
const N = 12;
export class Boxes { private a: Float32Array; private n = 0; private vao: WebGLVertexArrayObject | null = null; private buf: WebGLBuffer | null = null; private see: Prog; private shade: Prog;
  constructor(private k: Kit, private most: number) { const { gl } = k; this.a = new Float32Array(most * N); this.see = k.program('a box', VS.replace('PUT', 'onPage'), FS); this.shade = k.program('a box’s shade', VS.replace('PUT', 'inDark'), 'void main(){ o=vec4(0.); }'); this.vao = gl.createVertexArray(); gl.bindVertexArray(this.vao); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, cube(), gl.STATIC_DRAW); for (const [i, o] of [[0, 0], [1, 12]]) { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, 3, gl.FLOAT, false, 24, o); }
    gl.bindBuffer(gl.ARRAY_BUFFER, this.buf = gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, this.a.byteLength, gl.DYNAMIC_DRAW); k.hold(this.a.byteLength); for (const i of [0, 1, 2]) { gl.enableVertexAttribArray(2 + i); gl.vertexAttribPointer(2 + i, 4, gl.FLOAT, false, N * 4, i * 16); gl.vertexAttribDivisor(2 + i, 1); } gl.bindVertexArray(null); }
  clear() { this.n = 0; }
  /** a box standing on (x, y, z), turned by `a`; its size; how much its depth and height are squeezed as it is put down (camera.ts) */
  put(x: number, y: number, z: number, a: number, long: number, wide: number, tall: number, c: number[], flat = 1, up = 1) { if (this.n < this.most) this.a.set([x, y, z, a, long, wide, tall, flat, c[0], c[1], c[2], up], this.n++ * N); }
  send() { const { gl } = this.k; gl.bindBuffer(gl.ARRAY_BUFFER, this.buf); gl.bufferSubData(gl.ARRAY_BUFFER, 0, this.a, 0, this.n * N); }
  draw(dark = false) { if (!this.n) return; const { gl } = this.k; gl.useProgram((dark ? this.shade : this.see).p); gl.bindVertexArray(this.vao); gl.drawArraysInstanced(gl.TRIANGLES, 0, 36, this.n); } }
export const rgb = (h: string): number[] => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255);
