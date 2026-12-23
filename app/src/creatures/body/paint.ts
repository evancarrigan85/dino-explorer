// The painter of bodies in the round (WebGL): each animal is lit by the scene's own sun, shades itself, and is laid on the page as a picture with nothing round it.
// Colours are dabbed by code from the animal's own sheet. One small canvas serves every animal; without WebGL the flat drawings (rig.ts) stand in.
import type { Sheet } from '../draw';
import type { Skin } from './sculpt';
import { BODIES, bonesOf, build, type Body } from './plans';
import { pose3, type Now } from './pose';
const VS = `#version 300 es
precision highp float; layout(location=0) in vec3 P; layout(location=1) in vec3 N; layout(location=2) in vec4 I; layout(location=3) in uvec4 B; layout(location=4) in vec4 W;
uniform vec4 M[156]; uniform vec4 V; uniform vec4 O; uniform vec4 Q; uniform vec2 S; uniform highp int mode; uniform mat3 LM; uniform vec3 LO;
out vec3 n; out vec3 r; out vec3 rn; out vec4 info; flat out float mat; out vec3 lp; out vec3 wp;
void main(){ vec4 p=vec4(P,1.); vec3 q=vec3(0.), m=vec3(0.); for(int i=0;i<4;i++){ int b=int(B[i])*3; float w=W[i]; if(w<=0.) continue; q+=w*vec3(dot(M[b],p),dot(M[b+1],p),dot(M[b+2],p)); m+=w*vec3(dot(M[b].xyz,N),dot(M[b+1].xyz,N),dot(M[b+2].xyz,N)); }
  float c=V.x,s=V.y; vec3 w=vec3(q.x*c-q.z*s,q.y,q.x*s+q.z*c); n=vec3(m.x*c-m.z*s,m.y,m.x*s+m.z*c); r=P; rn=N; info=I; mat=I.z; wp=w; vec3 l=LM*w+LO; lp=l*.5+.5;
  if(mode==1){ gl_Position=vec4(l,1.); return; }
  vec2 sc; float d; if(mode==2){ float h=max(w.y,0.); sc=vec2(w.x+h*S.x,-(w.z+h*S.y)*V.w); d=0.; } else { sc=vec2(w.x,w.y*V.z-w.z*V.w); d=-(w.y*V.w+w.z*V.z)*.4; }
  gl_Position=vec4((sc.x*O.x+O.y)*Q.x+Q.z,(sc.y*O.x+O.z)*Q.y+Q.w,d,1.); }`;
const FS = `#version 300 es
precision highp float; precision highp sampler2DShadow; in vec3 n; in vec3 r; in vec3 rn; in vec4 info; flat in float mat; in vec3 lp; in vec3 wp; out vec4 o; uniform highp int mode; uniform vec3 sun; uniform vec3 eyeV; uniform vec3 tone, belly, mark, face, iris; uniform vec4 pat; uniform float px; uniform float seed; uniform vec3 skyC, sunC; uniform sampler2DShadow sm; uniform vec4 head;
float h3(vec3 p){ p=fract(p*vec3(.1031,.1030,.0973)); p+=dot(p,p.yxz+33.33); return fract((p.x+p.y)*p.z); }
float ns(vec3 p){ vec3 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z); }
float fb(vec3 p){ return ns(p)*.5+ns(p*2.03+7.)*.27+ns(p*4.1+3.)*.15+ns(p*8.3)*.08; }
vec2 cell(vec3 p){ vec3 i=floor(p),f=fract(p); float a=9.,b=9.; for(int x=-1;x<2;x++)for(int y=-1;y<2;y++)for(int z=-1;z<2;z++){ vec3 g=vec3(x,y,z),q=g+vec3(h3(i+g),h3(i+g+19.),h3(i+g+47.))*.8-f; float d=dot(q,q); if(d<a){b=a;a=d;}else if(d<b)b=d; } return vec2(sqrt(a),sqrt(b)); }
float lit(vec3 N){ float k=0.; vec3 p=lp; p.z-=.004+.012*(1.-max(0.,dot(N,sun))); for(int i=-1;i<2;i++)for(int j=-1;j<2;j++) k+=texture(sm,p+vec3(float(i),float(j),0.)*vec3(.0032,.0032,0.)); return k/9.; }
void main(){ if(mode==1){ o=vec4(1); return; } if(mode==2){ o=vec4(0,0,0,1); return; }
  vec3 N=normalize(n); int k=int(mat+.5); float s=info.y, ao=info.x, up=rn.y; vec3 c; float shine=.0, rough=1.;
  float back=smoothstep(-.25,.9,up), under=smoothstep(.15,-.75,up), big=fb(r*18.+seed), fine=ns(r*90.);
  if(k==0){ c=mix(tone*.92,tone*1.1,big); float m=0.;
    if(pat.x<1.5){ float w=s*pat.y+fb(vec3(r.x*9.,r.y*5.,r.z*7.)+seed)*1.5; m=smoothstep(.25,.75,sin(w*6.2832)*.5+.5)*smoothstep(-.55,.35,up+ (big-.5)*.8); }
    else if(pat.x<2.5) m=smoothstep(.52,.64,fb(r*26.+seed))*smoothstep(-.5,.3,up); else if(pat.x<3.5){ float w=s*74.+fb(vec3(r.x*13.,r.y*8.,r.z*9.)+seed)*7.5, bar=pow(.5+.5*sin(w),1.6)*smoothstep(.02,.12,s)*(1.-smoothstep(.76,.86,s)); m=max(smoothstep(.62,.95,up+(big-.5)*.7)*.8,smoothstep(.0,.28,up+.62*bar-.18-(1.-bar)*.75+(big-.5)*.3)); }
    c=mix(c,mark,m*pat.z); c=mix(c,face,(1.-m)*smoothstep(.35,-.1,abs(up+.05))*.35); c=mix(c,belly,smoothstep(.05,.6,under)*.95); c*=mix(1.12,.72,back*(.5+.5*big)); float hd=smoothstep(head.x-.03,head.x+.05,s); c=mix(c,mix(face,c,.35+.3*big),hd*.75);
    // hide: small scales where they can be seen, folds where the skin bends
    float f=pat.w, vis=smoothstep(1.2,3.5,px/f); if(vis>0.){ vec2 e=cell(r*f); float b=smoothstep(.0,.35,e.y-e.x); c*=mix(1.,.86+.17*b,vis*.6); N=normalize(N+vis*.13*(vec3(h3(floor(r*f)),h3(floor(r*f)+3.),h3(floor(r*f)+9.))-.5)); }
    float fold=ns(vec3(r.x*150.,r.y*38.,r.z*30.)+big*4.); c*=mix(1.,.86+.2*fold,smoothstep(90.,260.,px)*.7); c*=.93+.14*fine; shine=.10; }
  else if(k==1){ vec3 e=normalize(rn); float a=acos(clamp(dot(e,normalize(vec3(.5,.05,sign(e.z)*.85))),-1.,1.)); c=mix(iris*1.05,iris*.5,smoothstep(.3,.85,a)); c=mix(vec3(.02),c,smoothstep(.26,.33,a)); c=mix(c,vec3(.05,.035,.03),smoothstep(.8,.95,a)); ao=.55; shine=.8; }
  else if(k==2){ c=mix(vec3(.13,.10,.085),vec3(.36,.3,.23),fb(r*60.)); shine=.35; }
  else if(k==3){ c=mix(vec3(.30,.08,.085),vec3(.52,.21,.19),big); shine=.4; ao=min(ao,.5); }
  else c=vec3(.86,.79,.62)*(.85+.2*fine), shine=.4;
  c*=c; float d=dot(N,sun), sh=lit(N), L=max(0.,d)*sh, hemi=.5+.5*N.y; vec3 amb=mix(vec3(.30,.25,.19),skyC,hemi)*mix(.38,1.,ao);
  vec3 col=c*(sunC*(L*1.0+.10*max(0.,d+.4)*sh)+amb); vec3 hv=normalize(sun+eyeV); col+=sunC*shine*pow(max(0.,dot(N,hv)),k==1?220.:k==0?14.:40.)*sh*(k==1?1.6:.5);
  float rim=pow(1.-max(0.,dot(N,eyeV)),3.); col+=skyC*rim*.16*hemi; col*=mix(1.,.55,smoothstep(.55,1.,1.-max(0.,dot(N,eyeV)))*.75);   // (a dark edge, like the scenes' own line)
  col=col/(col*.35+.86); o=vec4(sqrt(max(col,0.)),1.); }`;
interface Made { vao: WebGLVertexArrayObject; n: number; body: Body; names: number }
interface Chip { gl: WebGL2RenderingContext; cv: HTMLCanvasElement; pr: WebGLProgram; u: (n: string) => WebGLUniformLocation | null; sm: WebGLTexture; fb: WebGLFramebuffer }
let chip: Chip | null | undefined; const MADE = new Map<string, Made>(), SM = 512, SKINS = new Map<string, Skin>();
export const hasBody = (id: string) => !!BODIES[id];
export const skinOf = (id: string) => { let s = SKINS.get(id); if (!s) SKINS.set(id, s = build(BODIES[id])); return s; };
function start(): Chip | null { if (chip !== undefined) return chip; chip = null; const cv = document.createElement('canvas'), gl = cv.getContext('webgl2', { alpha: true, antialias: true, premultipliedAlpha: true, preserveDrawingBuffer: true }); if (!gl) return null;
  const sh = (t: number, s: string) => { const q = gl.createShader(t)!; gl.shaderSource(q, s); gl.compileShader(q); if (!gl.getShaderParameter(q, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(q) || 'shader'); return q; }, pr = gl.createProgram()!; gl.attachShader(pr, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(pr); if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(pr) || 'link');
  const sm = gl.createTexture()!; gl.bindTexture(gl.TEXTURE_2D, sm); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.DEPTH_COMPONENT24, SM, SM); for (const [a, b] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE], [gl.TEXTURE_COMPARE_FUNC, gl.LEQUAL], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, a, b); const fb = gl.createFramebuffer()!; gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, sm, 0); gl.drawBuffers([gl.NONE]); gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  const U = new Map<string, WebGLUniformLocation | null>(); cv.addEventListener('webglcontextlost', () => { chip = null; MADE.clear(); }); return chip = { gl, cv, pr, sm, fb, u: n => { if (!U.has(n)) U.set(n, gl.getUniformLocation(pr, n)); return U.get(n)!; } }; }
function made(C: Chip, id: string): Made { let m = MADE.get(id); if (m) return m; const { gl } = C, s = skinOf(id), vao = gl.createVertexArray()!; gl.bindVertexArray(vao); const buf = (d: ArrayBufferView, i: number, n: number, type: number) => { gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, d, gl.STATIC_DRAW); gl.enableVertexAttribArray(i); if (type === gl.UNSIGNED_BYTE) gl.vertexAttribIPointer(i, n, type, 0, 0); else gl.vertexAttribPointer(i, n, type, false, 0, 0); };
  buf(s.pos, 0, 3, gl.FLOAT); buf(s.nor, 1, 3, gl.FLOAT); buf(s.info, 2, 4, gl.FLOAT); buf(s.bone, 3, 4, gl.UNSIGNED_BYTE); buf(s.wt, 4, 4, gl.FLOAT); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, s.tri, gl.STATIC_DRAW); gl.bindVertexArray(null); m = { vao, n: s.tri.length, body: BODIES[id], names: bonesOf(BODIES[id]).length }; MADE.set(id, m); return m; }
const rgb = (h: string): [number, number, number] => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255) as [number, number, number];
/** how it is seen: which way it faces on the page (0 right, a quarter turn down the page), how much height and how much ground shows, and the way shadows fall */
export interface Seen { h: number; up: number; flat: number; sun: [number, number]; warm?: number }
/** one animal in a picture `w` by `h`, its middle over the ground at (x, y), `S` pixels to its length. `shade`: its shadow on the ground instead */
export function picture3(s: Sheet, N: Now, V: Seen, w: number, h: number, x: number, y: number, S: number, shade = false): HTMLCanvasElement | null { const C = start(); if (!C || !BODIES[s.id]) return null; const { gl, cv, u } = C, m = made(C, s.id); if (cv.width < w || cv.height < h) { cv.width = Math.max(cv.width, w); cv.height = Math.max(cv.height, h); }
  const M = pose3(m.body, N), sl = Math.hypot(V.sun[0], 1, V.sun[1]), sun: [number, number, number] = [-V.sun[0] / sl, 1 / sl, -V.sun[1] / sl]; gl.useProgram(C.pr); gl.bindVertexArray(m.vao); gl.enable(gl.DEPTH_TEST); gl.disable(gl.BLEND); gl.uniform4fv(u('M'), M);
  gl.uniform4f(u('V'), Math.cos(V.h), Math.sin(V.h), V.up, V.flat); gl.uniform2f(u('S'), V.sun[0], V.sun[1]);
  // the sun's own view of it, for the shadows it throws on itself
  const f = sun, a: [number, number, number] = Math.abs(f[1]) > 0.95 ? [1, 0, 0] : [0, 1, 0], r = norm(cr3(a, f)), q = cr3(f, r), z = 1.55; gl.uniformMatrix3fv(u('LM'), false, [r[0] * z, q[0] * z, -f[0] * z * 0.6, r[1] * z, q[1] * z, -f[1] * z * 0.6, r[2] * z, q[2] * z, -f[2] * z * 0.6]); const mid = 0.2; gl.uniform3f(u('LO'), -r[1] * z * mid, -q[1] * z * mid, f[1] * z * 0.6 * mid);
  if (!shade) { gl.bindTexture(gl.TEXTURE_2D, null); gl.bindFramebuffer(gl.FRAMEBUFFER, C.fb); gl.viewport(0, 0, SM, SM); gl.clear(gl.DEPTH_BUFFER_BIT); gl.uniform1i(u('mode'), 1); gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(1.5, 3); gl.drawElements(gl.TRIANGLES, m.n, gl.UNSIGNED_INT, 0); gl.disable(gl.POLYGON_OFFSET_FILL); gl.bindFramebuffer(gl.FRAMEBUFFER, null); }
  gl.viewport(0, cv.height - h, w, h); gl.enable(gl.SCISSOR_TEST); gl.scissor(0, cv.height - h, w, h); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); gl.disable(gl.SCISSOR_TEST); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, C.sm); gl.uniform1i(u('sm'), 0);
  gl.uniform1i(u('mode'), shade ? 2 : 0); gl.uniform4f(u('O'), S, x, h - y, 0); gl.uniform4f(u('Q'), 2 / w, 2 / h, -1, -1); gl.uniform3f(u('sun'), ...sun); gl.uniform3f(u('eyeV'), ...norm([0, V.flat, V.up])); for (const [k, v] of [['tone', s.tone], ['belly', s.belly], ['mark', s.mark], ['face', s.face || s.tone], ['iris', s.eye || '#c98a34']]) gl.uniform3f(u(k), ...rgb(v));
  gl.uniform4f(u('pat'), s.pattern === 'bands' || s.pattern === 'fanbands' ? 1 : s.pattern === 'spots' || s.pattern === 'dapple' ? 2 : 3, 15, s.pattern === 'plain' ? 0.25 : 0.72, 235); gl.uniform1f(u('px'), S); gl.uniform1f(u('seed'), [...s.id].reduce((p, c) => p * 31 + c.charCodeAt(0) & 1023, 7) / 40); gl.uniform4f(u('head'), 0.86, 0, 0, 0); gl.uniform3f(u('skyC'), 0.42, 0.5, 0.62); gl.uniform3f(u('sunC'), 1.75, 1.5, 1.15); gl.drawElements(gl.TRIANGLES, m.n, gl.UNSIGNED_INT, 0); gl.bindVertexArray(null); return cv; }
const cr3 = (a: number[], b: number[]): [number, number, number] => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], norm = (a: number[]): [number, number, number] => { const l = Math.hypot(...a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
