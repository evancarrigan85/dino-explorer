// The texture packs (Evan, 24 Dec 2026: “We need strategic texture packs”): one shared set of close-up surfaces, laid by the painters on the ground, the plants and the
// animals. Every one is worked out by tools/textures/bake.py and kept in public/tex. Red and green hold the slope of the surface (so the sun of the scene lights it), blue how
// light it is there (half is neutral, so an animal keeps its own colours), and the leaves have a shape cut out. Until they have come, everything is drawn without them.
export const PACKS = ['ash', 'earth', 'litter', 'rock', 'bark', 'fur', 'shag', 'hide', 'scale', 'feather', 'skin', 'acacia', 'broad', 'sand', 'green', 'needle', 'frond', 'horned'] as const;
export type Pack = (typeof PACKS)[number];
export const layer = (p: Pack) => PACKS.indexOf(p);
const SIZE = 512, UNIT = 7; let got: ImageBitmap[] | null = null, asked: Promise<boolean> | null = null; const told = new Set<() => void>(), SET = new WeakMap<WebGL2RenderingContext, { tex: WebGLTexture; full: boolean; next: WebGLTexture | null; n: number; at: number }>(), ANISO = 8, MOST = new WeakMap<WebGL2RenderingContext, [k: number, most: number] | null>();
/** how carefully this chip can read a surface that runs away from us. It is asked once, at the start: later the chip may be busy, and the page would have to stand and wait for the answer */
const careful = (gl: WebGL2RenderingContext) => { let q = MOST.get(gl); if (q === undefined) { const e = gl.getExtension('EXT_texture_filter_anisotropic'); MOST.set(gl, q = e && [e.TEXTURE_MAX_ANISOTROPY_EXT, gl.getParameter(e.MAX_TEXTURE_MAX_ANISOTROPY_EXT)]); } return q; };
export const packsIn = () => !!got;
/** will they never come? (then nothing need wait for them) */
let lost = false; export const packsNever = () => lost;
/** a pack as a picture, for what is painted on a plain page (diorama/leaves.ts); null until they have come */
export const pictureOf = (p: Pack) => got ? got[PACKS.indexOf(p)] : null;
/** told once, when they have come */
export const onPacks = (f: () => void) => { if (!got) told.add(f); };
const BY_SIZE: readonly Pack[] = ['feather', 'broad', 'fur', 'horned', 'skin', 'needle', 'shag', 'ash', 'sand', 'frond', 'scale', 'acacia', 'earth', 'green', 'rock', 'hide', 'bark', 'litter'];
/** they come behind everything the picture itself needs, the smallest first and four at a time, and are unpacked off the page's own thread */
export function loadPacks(): Promise<boolean> { if (asked) return asked; const b: ImageBitmap[] = [], left = BY_SIZE.slice(), lane = async (): Promise<void> => { for (let p = left.shift(); p; p = left.shift()) { const r = await fetch(import.meta.env.BASE_URL + 'tex/' + p + '.webp', { priority: 'low' }); if (!r.ok) throw Error('tex ' + p + ' ' + r.status); b[layer(p)] = await createImageBitmap(await r.blob(), { premultiplyAlpha: 'none', colorSpaceConversion: 'none' }); } };
  return asked = Promise.all([lane(), lane(), lane(), lane()]).then(() => { got = b; document.documentElement.dataset.packs = '1'; for (const f of told) f(); told.clear(); return true; }, e => { console.warn('the texture packs did not come; surfaces are drawn plain', e); document.documentElement.dataset.packs = '0'; lost = true; return false; }); }
/** the packs, ready for one canvas to draw with (on a texture unit of their own); true once they are really there. They are eighteen large pictures: unless they are wanted `all` at once, a few go over to the graphics chip at each asking, so that no one picture waits for them */
export function packsOn(gl: WebGL2RenderingContext, all = true): boolean { const s = SET.get(gl); if (s?.full) return true; if (s && !got) return false; if (!s) careful(gl); loadPacks(); const T = gl.TEXTURE_2D_ARRAY, made = (S: number, levels: number, min: number) => { const tex = gl.createTexture()!; gl.bindTexture(T, tex); gl.texStorage3D(T, levels, gl.RGBA8, S, S, PACKS.length); gl.texParameteri(T, gl.TEXTURE_MIN_FILTER, min); gl.texParameteri(T, gl.TEXTURE_MAG_FILTER, gl.LINEAR); return tex; }; gl.activeTexture(gl.TEXTURE0 + UNIT); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
  if (!got) { const tex = made(1, 1, gl.NEAREST); gl.texSubImage3D(T, 0, 0, 0, 0, 1, 1, PACKS.length, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(PACKS.length * 4).map((_, i) => i % 4 === 3 ? 255 : 128)); gl.activeTexture(gl.TEXTURE0); SET.set(gl, { tex, full: false, next: null, n: 0, at: 0 }); return false; }
  const o = s ?? { tex: made(1, 1, gl.NEAREST), full: false, next: null, n: 0, at: 0 }; if (!s) { gl.texSubImage3D(T, 0, 0, 0, 0, 1, 1, PACKS.length, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(PACKS.length * 4).fill(128)); SET.set(gl, o); } if (o.next) gl.bindTexture(T, o.next); else o.next = made(SIZE, 10, gl.LINEAR_MIPMAP_LINEAR);
  if (!all && performance.now() - o.at < 9) { gl.bindTexture(T, o.tex); gl.activeTexture(gl.TEXTURE0); return false; } o.at = performance.now();   /* (many animals ask in one picture: two for all of them) */
  for (const to = all ? got.length : Math.min(got.length, o.n + 2); o.n < to; o.n++) gl.texSubImage3D(T, 0, 0, 0, o.n, SIZE, SIZE, 1, gl.RGBA, gl.UNSIGNED_BYTE, got[o.n]);
  if (o.n < got.length) { gl.bindTexture(T, o.tex); gl.activeTexture(gl.TEXTURE0); return false; }
  gl.generateMipmap(T); const e = careful(gl); if (e) gl.texParameterf(T, e[0], Math.min(ANISO, e[1])); gl.deleteTexture(o.tex); o.tex = o.next; o.next = null; gl.activeTexture(gl.TEXTURE0); return o.full = true; }
/** how carefully ground that runs away from us is read: all of it for a picture that stays, half for one that is gone in a moment */
const READ = new WeakMap<WebGL2RenderingContext, number>();
export function care(gl: WebGL2RenderingContext, n: number) { const s = SET.get(gl), e = s?.full && careful(gl); if (!e || READ.get(gl) === n) return; READ.set(gl, n); gl.activeTexture(gl.TEXTURE0 + UNIT); gl.texParameterf(gl.TEXTURE_2D_ARRAY, e[0], Math.min(n, e[1])); gl.activeTexture(gl.TEXTURE0); }
/** tell a painter where they are, once, when it is made */
export const packsFor = (gl: WebGL2RenderingContext, p: WebGLProgram) => { const u = gl.getUniformLocation(p, 'packs'); if (u) { gl.useProgram(p); gl.uniform1i(u, UNIT); } };
/** for a shader: `pk(where, layer)` gives the slope (x, y: about −1 to 1) and the tone (z: −½ to ½), `pkg` the same with its own sense of scale (inside a branch) */
export const GL_PACKS = `uniform lowp sampler2DArray packs;
vec4 pkq(vec4 t){ return vec4((t.xy-.502)*2.,t.z-.502,t.w); }
vec4 pk(vec2 p,float l){ return pkq(texture(packs,vec3(p,l))); }
vec4 pkg(vec2 p,float l,vec2 dx,vec2 dy){ return pkq(textureGrad(packs,vec3(p,l),dx,dy)); }
`;
