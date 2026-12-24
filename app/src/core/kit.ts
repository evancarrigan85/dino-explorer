// The graphics chip as the core has it: one canvas, one context, for the land, the bodies, the water and the weather together. Everything that goes to the chip is counted here, at the chip itself, so that what a picture costs is known on any
// machine and a check can hold it (window.__core, docs/CORE.md). Everything made is remembered, so that leaving a scene gives all of it back.
import { program, type Prog } from '../engine/shaders';
import { later } from '../engine/pace';
import { HEAD, LIGHT } from './glsl';
import { bring } from './pack';
import type { Cost, Frame, Kit } from './types';

type GL = WebGL2RenderingContext; type Thing = object;
const none = (): Cost => ({ draws: 0, tris: 0, passes: 0, pixels: 0, sent: 0, copies: 0, reads: 0, programs: 0 });
/** where the pictures everyone shares are kept; a layer's own go on 0 to 4 and 8 to 15 */
export const UNIT = { dark: 5, plan: 6 } as const;
/** the sun's map: so many points in all, laid out as the page is, upright, square or broad */
export const DARK = 1 << 21; const SHAPES = [[1024, 2048], [1448, 1448], [2048, 1024]] as const;
const COUNTS = new WeakMap<GL, { now: Cost; made: Map<Thing, (o: never) => void> }>();
/** every call that costs something, counted on its way */
function counted(gl: GL) { const had = COUNTS.get(gl); if (had) return had; const c = { now: none(), made: new Map<Thing, (o: never) => void>() }, G = gl as unknown as Record<string, unknown>; let W = 0, H = 0;
  const wrap = (name: string, before: (a: unknown[]) => void) => { const f = (G[name] as (...a: unknown[]) => unknown).bind(gl); G[name] = (...a: unknown[]) => { before(a); return f(...a); }; }, tris = (mode: unknown, n: number) => mode === gl.TRIANGLES ? n / 3 : mode === gl.TRIANGLE_STRIP || mode === gl.TRIANGLE_FAN ? Math.max(0, n - 2) : 0;
  const drew = (mode: unknown, n: number, times: number) => { c.now.draws++; c.now.tris += tris(mode, n) * times; };
  wrap('drawArrays', a => drew(a[0], a[2] as number, 1)); wrap('drawElements', a => drew(a[0], a[1] as number, 1)); wrap('drawArraysInstanced', a => drew(a[0], a[2] as number, a[3] as number)); wrap('drawElementsInstanced', a => drew(a[0], a[1] as number, a[4] as number));
  wrap('viewport', a => { W = a[2] as number; H = a[3] as number; }); wrap('clear', () => { c.now.passes++; c.now.pixels += W * H; });
  const size = (v: unknown) => typeof v === 'number' ? v : (v as ArrayBufferView | null)?.byteLength || 0; wrap('bufferData', a => { c.now.sent += typeof a[1] === 'number' ? 0 : size(a[1]); }); wrap('bufferSubData', a => { c.now.sent += size(a[2]); });
  for (const n of ['texImage2D', 'texSubImage2D', 'texSubImage3D']) wrap(n, a => { const p = a.find((v, i) => i > 4 && !!v && typeof v === 'object') as (ArrayBufferView & { width?: number }) | undefined; c.now.sent += p?.byteLength || 0; if (typeof HTMLCanvasElement !== 'undefined' && p instanceof HTMLCanvasElement) c.now.copies++; });
  wrap('compressedTexSubImage2D', a => { c.now.sent += size(a[7]); }); wrap('readPixels', a => { c.now.reads += (a[2] as number) * (a[3] as number); }); wrap('linkProgram', () => { c.now.programs++; });
  for (const k of ['Texture', 'Buffer', 'VertexArray', 'Framebuffer', 'Renderbuffer', 'Program', 'Sampler']) { const make = (G['create' + k] as (...a: unknown[]) => Thing).bind(gl), drop = (G['delete' + k] as (o: never) => void).bind(gl); G['create' + k] = (...a: unknown[]) => { const o = make(...a); if (o) c.made.set(o, drop); return o; }; G['delete' + k] = (o: never) => { c.made.delete(o); drop(o); }; }
  COUNTS.set(gl, c); return c; }

export class Chip implements Kit { readonly gl: GL; private c: ReturnType<typeof counted>; private programs: Prog[] = []; private ubo: WebGLBuffer; private box = new Float32Array(48); private darkFB: WebGLFramebuffer; private darkTex!: WebGLTexture; dark: readonly [number, number] = [0, 0]; private planTex: WebGLTexture | null = null; private planAt = [0, 0, 1, 1]; held = 0; private aniso: { TEXTURE_MAX_ANISOTROPY_EXT: number } | null;
  /** null where there is no such chip: the scene is then drawn the way it was before */
  static on(cv: HTMLCanvasElement): Chip | null { const gl = cv.getContext('webgl2', { alpha: false, antialias: true, depth: true, stencil: false, preserveDrawingBuffer: false }); return gl ? new Chip(cv, gl) : null; }
  private constructor(readonly cv: HTMLCanvasElement, gl: GL) { this.gl = gl; this.c = counted(gl); this.aniso = gl.getExtension('EXT_texture_filter_anisotropic'); gl.getExtension('KHR_parallel_shader_compile');   // (asked for again after a chip has been taken away and given back)
    this.ubo = gl.createBuffer()!; gl.bindBuffer(gl.UNIFORM_BUFFER, this.ubo); gl.bufferData(gl.UNIFORM_BUFFER, this.box.byteLength, gl.DYNAMIC_DRAW); gl.bindBufferBase(gl.UNIFORM_BUFFER, 0, this.ubo);
    this.darkFB = gl.createFramebuffer()!; this.shape(0.5); }
  /** the sun's map in the page's own shape (wide over high). It is made again only when that changes from upright to broad */
  shape(k: number) { const S = SHAPES[k < 0.75 ? 0 : k < 1.35 ? 1 : 2], { gl } = this, T = gl.TEXTURE_2D; if (S === this.dark) return; if (this.darkTex) gl.deleteTexture(this.darkTex); this.dark = S; this.darkTex = gl.createTexture()!; gl.activeTexture(gl.TEXTURE0); gl.bindTexture(T, this.darkTex); gl.texStorage2D(T, 1, gl.DEPTH_COMPONENT24, S[0], S[1]); gl.texParameteri(T, gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE); gl.texParameteri(T, gl.TEXTURE_COMPARE_FUNC, gl.LEQUAL); for (const q of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(T, q, gl.LINEAR); for (const q of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(T, q, gl.CLAMP_TO_EDGE);
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.darkFB); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, T, this.darkTex, 0); gl.drawBuffers([gl.NONE]); gl.bindFramebuffer(gl.FRAMEBUFFER, null); if (!this.held) this.hold(DARK * 4); }
  get now() { return this.c.now; }
  get lost() { return this.gl.isContextLost(); }
  program(name: string, v: string, f: string): Prog { const p = program(this.gl, HEAD + v, HEAD + LIGHT + 'out vec4 o;\n' + f, p => { const gl = this.gl, b = gl.getUniformBlockIndex(p, 'Frame'); if (b !== gl.INVALID_INDEX) gl.uniformBlockBinding(p, b, 0); gl.useProgram(p); for (const [n, u] of [['tDark', UNIT.dark], ['tPlan', UNIT.plan]] as const) { const l = gl.getUniformLocation(p, n); if (l) gl.uniform1i(l, u); } }), ready = p.ready; p.ready = now => { try { return ready(now); } catch (e) { throw Error('the program “' + name + '”: ' + (e as Error).message); } }; this.programs.push(p); return p; }
  /** are all the programs asked for so far done? Asking costs nothing */
  ready(): boolean { let all = true; for (const p of this.programs) all = p.ready() && all; return all; }
  async picture(url: string, o: { repeat?: boolean; mips?: boolean; aniso?: number } = {}): Promise<WebGLTexture> { const r = await fetch(url); if (!r.ok) throw Error(url + ': ' + r.status); const b = await createImageBitmap(await r.blob(), { premultiplyAlpha: 'none', colorSpaceConversion: 'none' }), { gl } = this, T = gl.TEXTURE_2D, mips = o.mips !== false, n = mips ? 1 + Math.floor(Math.log2(Math.max(b.width, b.height))) : 1;
    return this.soon(() => { const t = gl.createTexture()!; gl.activeTexture(gl.TEXTURE0); gl.bindTexture(T, t); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); gl.texStorage2D(T, n, gl.RGBA8, b.width, b.height); gl.texSubImage2D(T, 0, 0, 0, gl.RGBA, gl.UNSIGNED_BYTE, b); if (mips) gl.generateMipmap(T); gl.texParameteri(T, gl.TEXTURE_MIN_FILTER, mips ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR); gl.texParameteri(T, gl.TEXTURE_MAG_FILTER, gl.LINEAR); for (const q of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(T, q, o.repeat ? gl.REPEAT : gl.CLAMP_TO_EDGE); if (o.aniso && this.aniso) gl.texParameterf(T, this.aniso.TEXTURE_MAX_ANISOTROPY_EXT, o.aniso); this.hold(b.width * b.height * 4 * (mips ? 4 / 3 : 1)); b.close(); return t; }); }
  file(url: string) { return bring(url); }
  soon<T>(f: () => T): Promise<T> { return later(f); }
  plan(tex: WebGLTexture, [x, y, w, h]: [number, number, number, number]) { this.planTex = tex; this.planAt = [x, y, 1 / w, 1 / h]; }
  hold(bytes: number) { this.held += bytes; }
  /** a frame begins: its numbers go over, once, for every program there is */
  begin(f: Frame, smap: [number, number, number, number]) { const { gl, box: b } = this, e = f.eye, h = f.hour; let i = 0; const put = (...v: number[]) => { for (const x of v) b[i++] = x; };
    put(e.x, e.y, 2 / (e.box[2] - e.box[0]), 2 / (e.box[3] - e.box[1])); put(e.deep[0], e.deep[1], e.px, f.t); put(...e.box); put(...h.sun, h.cloud); put(...h.cast, h.level, h.wind); put(...h.sunC, 0); put(...h.skyC, 0); put(...h.airC, h.air); put(h.rain, h.mist, h.dust, h.snow); put(smap[0], smap[1], 1 / smap[2], 1 / smap[3]); put(...(this.planAt as [number, number, number, number])); put(f.q.extras, f.exact ? 1 : 0, e.W / e.w, 1 / e.px);
    gl.bindBuffer(gl.UNIFORM_BUFFER, this.ubo); gl.bufferSubData(gl.UNIFORM_BUFFER, 0, b); gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL); gl.depthMask(true); gl.disable(gl.BLEND); gl.disable(gl.CULL_FACE); if (this.planTex) { gl.activeTexture(gl.TEXTURE0 + UNIT.plan); gl.bindTexture(gl.TEXTURE_2D, this.planTex); } }
  toDark() { const { gl } = this; gl.activeTexture(gl.TEXTURE0 + UNIT.dark); gl.bindTexture(gl.TEXTURE_2D, null); gl.activeTexture(gl.TEXTURE0); gl.bindFramebuffer(gl.FRAMEBUFFER, this.darkFB); gl.viewport(0, 0, this.dark[0], this.dark[1]); gl.clearDepth(1); gl.clear(gl.DEPTH_BUFFER_BIT); }
  toPage(air: [number, number, number]) { const { gl, cv } = this; gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.activeTexture(gl.TEXTURE0 + UNIT.dark); gl.bindTexture(gl.TEXTURE_2D, this.darkTex); gl.activeTexture(gl.TEXTURE0); gl.viewport(0, 0, cv.width, cv.height); gl.clearColor(...air, 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); }
  seeThrough(on: boolean) { const { gl } = this; if (on) { gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false); } else { gl.disable(gl.BLEND); gl.depthMask(true); } }
  /** the frame is done: what it cost, with whatever was sent over since the one before */
  end(to: Cost) { const { gl } = this; gl.bindVertexArray(null); gl.invalidateFramebuffer(gl.FRAMEBUFFER, [gl.DEPTH]); Object.assign(to, this.c.now); Object.assign(this.c.now, none()); }
  /** a mark after everything asked for so far, and whether the chip has come past it. Asking does not wait */
  mark(): WebGLSync | null { const { gl } = this, s = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0); gl.flush(); return s; }
  done(s: WebGLSync): boolean { const { gl } = this; if (gl.getSyncParameter(s, gl.SYNC_STATUS) !== gl.SIGNALED) return false; gl.deleteSync(s); return true; }
  /** all of it goes back; the canvas keeps its (now empty) context, for a page that opens the same scene again at once */
  close() { const all = [...this.c.made]; this.c.made.clear(); if (!this.lost) for (const [o, drop] of all) drop(o as never); this.programs = []; this.held = 0; } }
