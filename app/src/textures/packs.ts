// The texture packs (Evan, 24 Dec 2026: “We need strategic texture packs”): one shared set of close-up surfaces, laid by the painters on the ground, the plants and the
// animals. Every one is worked out by tools/textures/bake.py and kept in public/tex. Red and green hold the slope of the surface (so the sun of the scene lights it), blue how
// light it is there (half is neutral, so an animal keeps its own colours), and the leaves have a shape cut out. Until they have come, everything is drawn without them.
export const PACKS = ['ash', 'earth', 'litter', 'rock', 'bark', 'fur', 'shag', 'hide', 'scale', 'feather', 'skin', 'acacia', 'broad', 'sand', 'green', 'needle', 'frond'] as const;
export type Pack = (typeof PACKS)[number];
export const layer = (p: Pack) => PACKS.indexOf(p);
const SIZE = 512, UNIT = 7; let got: ImageBitmap[] | null = null, asked: Promise<boolean> | null = null; const told = new Set<() => void>(), SET = new WeakMap<WebGL2RenderingContext, { tex: WebGLTexture; full: boolean }>();
export const packsIn = () => !!got;
/** a pack as a picture, for what is painted on a plain page (diorama/leaves.ts); null until they have come */
export const pictureOf = (p: Pack) => got ? got[PACKS.indexOf(p)] : null;
/** told once, when they have come */
export const onPacks = (f: () => void) => { if (!got) told.add(f); };
const BY_SIZE: readonly Pack[] = ['feather', 'broad', 'fur', 'skin', 'needle', 'shag', 'ash', 'sand', 'frond', 'scale', 'acacia', 'earth', 'green', 'rock', 'hide', 'bark', 'litter'];
/** they come behind everything the picture itself needs, the smallest first and four at a time, and are unpacked off the page's own thread */
export function loadPacks(): Promise<boolean> { if (asked) return asked; const b: ImageBitmap[] = [], left = BY_SIZE.slice(), lane = async (): Promise<void> => { for (let p = left.shift(); p; p = left.shift()) { const r = await fetch(import.meta.env.BASE_URL + 'tex/' + p + '.webp', { priority: 'low' }); if (!r.ok) throw Error('tex ' + p + ' ' + r.status); b[layer(p)] = await createImageBitmap(await r.blob(), { premultiplyAlpha: 'none', colorSpaceConversion: 'none' }); } };
  return asked = Promise.all([lane(), lane(), lane(), lane()]).then(() => { got = b; document.documentElement.dataset.packs = '1'; for (const f of told) f(); told.clear(); return true; }, e => { console.warn('the texture packs did not come; surfaces are drawn plain', e); document.documentElement.dataset.packs = '0'; return false; }); }
/** the packs, ready for one canvas to draw with (on a texture unit of their own); true once they are really there */
export function packsOn(gl: WebGL2RenderingContext): boolean { let s = SET.get(gl); if (s?.full) return true; if (s && !got) return false; loadPacks(); gl.activeTexture(gl.TEXTURE0 + UNIT); const T = gl.TEXTURE_2D_ARRAY; if (s) gl.deleteTexture(s.tex); const tex = gl.createTexture()!; gl.bindTexture(T, tex); const S = got ? SIZE : 1; gl.texStorage3D(T, got ? 10 : 1, gl.RGBA8, S, S, PACKS.length); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
  if (got) { got.forEach((b, i) => gl.texSubImage3D(T, 0, 0, 0, i, SIZE, SIZE, 1, gl.RGBA, gl.UNSIGNED_BYTE, b)); gl.generateMipmap(T); const e = gl.getExtension('EXT_texture_filter_anisotropic'); if (e) gl.texParameterf(T, e.TEXTURE_MAX_ANISOTROPY_EXT, Math.min(8, gl.getParameter(e.MAX_TEXTURE_MAX_ANISOTROPY_EXT))); } else gl.texSubImage3D(T, 0, 0, 0, 0, 1, 1, PACKS.length, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(PACKS.length * 4).map((_, i) => i % 4 === 3 ? 255 : 128));
  gl.texParameteri(T, gl.TEXTURE_MIN_FILTER, got ? gl.LINEAR_MIPMAP_LINEAR : gl.NEAREST); gl.texParameteri(T, gl.TEXTURE_MAG_FILTER, gl.LINEAR); gl.activeTexture(gl.TEXTURE0); s = { tex, full: !!got }; SET.set(gl, s); return s.full; }
/** tell a painter where they are, once, when it is made */
export const packsFor = (gl: WebGL2RenderingContext, p: WebGLProgram) => { const u = gl.getUniformLocation(p, 'packs'); if (u) { gl.useProgram(p); gl.uniform1i(u, UNIT); } };
/** for a shader: `pk(where, layer)` gives the slope (x, y: about −1 to 1) and the tone (z: −½ to ½), `pkg` the same with its own sense of scale (inside a branch) */
export const GL_PACKS = `uniform lowp sampler2DArray packs;
vec4 pkq(vec4 t){ return vec4((t.xy-.502)*2.,t.z-.502,t.w); }
vec4 pk(vec2 p,float l){ return pkq(texture(packs,vec3(p,l))); }
vec4 pkg(vec2 p,float l,vec2 dx,vec2 dy){ return pkq(textureGrad(packs,vec3(p,l),dx,dy)); }
`;
