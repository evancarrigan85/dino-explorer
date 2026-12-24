// A scene you stand in (Evan, 23 Dec 2026, sharing a surfing game made in code: “more like a real simulator”, first person or third). A real camera at eye height, on the
// ground, among the same solid bodies that live in the other scenes (creatures/body/). Everything is painted by code in short strokes: the sky, the far hills, the ash, the
// leaves. Nothing here decides what happens: that is the scene's own file (walk/laetoli.ts). The same clock gives the same picture.
import type { Sheet } from '../creatures/draw';
import { BODIES } from '../creatures/body/plans';
import { pose3, type Now } from '../creatures/body/pose';
import { chipOn, detail, dressed, one1, type Chip } from '../creatures/body/paint';
export type V3 = [number, number, number];
/** a mark left in the ground: where, which way it points, how long and wide (metres), what kind of foot, how deep (0 to 1), which side */
export interface Print { x: number; z: number; h: number; l: number; w: number; kind: number; deep: number; side: number; trod?: boolean }
/** one leaf-stroke or blade: where, which way it faces, its colour, how big (metres), how tall for its width, how it leans, and how much the wind moves it. `kind` 0 a leaf-stroke, 1 a blade or a branch from `p` along `n` */
export interface Dab { p: V3; n: V3; c: V3; s: number; tall: number; lean: number; sway: number; kind: number }
/** one animal at this moment: metres on the ground, which way it faces */
export interface Being { hid?: boolean;   /* (hid: whose eyes these are: only the shadow is drawn) */ sheet: Sheet; name: string; x: number; z: number; h: number; N: Now }
export interface Eye { at: V3; yaw: number; pitch: number; fov: number }
export interface Air { sun: [number, number]; ash: number; wet: number; age: number; t: number; dig?: [number, number, number, number] }   // (dig: long after, a trench cleared to the old ground, west and east side, north and south end, with today's country round it)
const GL_NOISE = `float h2(vec2 p){ vec3 q=fract(vec3(p.xyx)*.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }
float ns(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y); }
float fb(vec2 p){ return ns(p)*.5+ns(p*2.03+7.)*.27+ns(p*4.1+3.)*.15+ns(p*8.3)*.08; }
// one layer of brush strokes: each a long dab with ragged ends, lying along x, its own tint (0 to 1); y: how much of a stroke is here
vec2 dabs(vec2 p,float n){ vec2 o=vec2(.5,0.); float top=-1.; vec2 i=floor(p); for(int a=-1;a<2;a++)for(int b=-1;b<2;b++){ vec2 g=i+vec2(a,b); float k=h2(g+n), j=h2(g*1.7+n+31.); vec2 q=p-g-vec2(.5)-(vec2(k,j)-.5)*.9; float r=(h2(g+n+77.)-.5)*.7; q=vec2(q.x*cos(r)-q.y*sin(r),q.x*sin(r)+q.y*cos(r)); float d=length(vec2(q.x*.72,q.y*2.1+.12*sin(q.x*5.+k*9.)))+.09*(ns(p*vec2(3.,17.)+k*50.)-.5); float z=h2(g+n+5.); if(d<.56&&z>top){ top=z; o=vec2(j,smoothstep(.56,.46,d)); } } return o; }
`;
const HEAD = `#version 300 es\nprecision highp float;\n`;
const AIR = `uniform vec3 eye; uniform vec3 sunD; uniform float ash; uniform float T; const vec3 HAZE=vec3(.80,.775,.72);
vec3 far(vec3 c,float d){ float k=1.-exp(-pow(d*(.0055+.016*ash),1.25)); return mix(c,mix(HAZE,vec3(.70,.68,.655),ash*.7),min(k,.97)); }\n`;
const SKY_V = HEAD + `out vec2 q; void main(){ q=vec2(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.); gl_Position=vec4(q,.99999,1.); }`;
const SKY_F = HEAD + GL_NOISE + AIR + `in vec2 q; out vec4 o; uniform mat3 look; uniform vec2 lens;
float ridge(float a,float f,float s){ return fb(vec2(a*f,s))*.7+.3*ns(vec2(a*f*3.7,s+9.)); }
void main(){ vec3 d=normalize(look*vec3(q*lens,-1.)); float a=atan(d.x,-d.z), e=asin(clamp(d.y,-1.,1.)), up=max(e,0.);
  vec3 c=mix(vec3(.86,.80,.70),vec3(.52,.62,.70),smoothstep(0.,.34,up)); c=mix(c,vec3(.33,.45,.58),smoothstep(.28,1.2,up));
  // cloud, in long strokes: heavy grey ones trailing rain far off, lit along their upper edge
  vec2 p=vec2(a*2.2+T*.0022,up*7.5/(1.+up)); float k=fb(p*vec2(1.3,1.5)+3.), k2=fb(p*vec2(1.3,1.5)+vec2(.10,-.16)+3.); float cl=smoothstep(.43,.66,k)*smoothstep(.02,.14,up); vec2 s=dabs(vec2(a*9.,46.*up/(1.+1.6*up)),2.);
  vec3 cc=mix(vec3(.60,.61,.64),vec3(.98,.93,.84),smoothstep(-.03,.09,k-k2)); cc*=.94+.12*s.x; c=mix(c,cc,cl*(.72+.28*s.y)); c*=.975+.05*s.x;
  float rain=smoothstep(.5,.0,abs(a+.72)*2.4+.3*(ns(vec2(a*40.,1.))-.5))*smoothstep(.30,.02,e)*step(0.,e); c=mix(c,vec3(.55,.57,.60),rain*(.38+.2*ns(vec2(a*70.+e*14.,e*5.))));
  float g=max(0.,dot(d,sunD)); c+=vec3(1.,.82,.55)*(.16*pow(g,10.)+.25*pow(g,90.));
  // one old volcano, quiet; then nearer rises, each a little less blue
  float v=a-.62, cone=.128*exp(-pow(abs(v)*3.7,1.18))-.0; cone=min(cone,.094+.007*ns(vec2(a*60.,4.)))+.004*ns(vec2(a*90.,2.));
  vec2 m=dabs(vec2(a*46.,e*150.),7.); vec3 h1=mix(vec3(.55,.58,.61),vec3(.66,.63,.59),m.x*.7); c=mix(c,h1,smoothstep(-.0012,.0012,cone-e));
  float r2=.016+.034*ridge(a,2.1,5.); c=mix(c,mix(vec3(.60,.59,.56),vec3(.68,.64,.56),m.x),smoothstep(-.0012,.0012,r2-e)); float r3=.004+.018*ridge(a,3.4,15.); c=mix(c,mix(vec3(.62,.60,.50),vec3(.74,.68,.55),m.x),smoothstep(-.001,.001,r3-e));
  c=mix(c,mix(HAZE,vec3(.70,.68,.655),ash*.7),ash*.55+(.42*exp(-up*26.))*(1.-ash*.5)); o=vec4(c,1.); }`;
const LAND_V = HEAD + `uniform mat4 PV; uniform vec3 eye; out vec3 w; void main(){ vec2 c=vec2(gl_VertexID%2,gl_VertexID/2)*2.-1.; w=vec3(eye.x+c.x*620.,0.,eye.z+c.y*620.); gl_Position=PV*vec4(w,1.); }`;
/** the ash: its colour here, before the light. Shared by the ground and the marks pressed into it */
const ASH = `uniform float wet; uniform float age; uniform vec4 dig;
vec3 ground(vec3 w,out float lit){ vec2 p=w.xz; float d=distance(w,eye), L=log2(max(d,1.6)*.075+.05), f=floor(L), u=smoothstep(.25,.75,L-f); float s0=exp2(-f), s1=s0*.5; vec2 k=mat2(.94,.34,-.34,.94)*p; vec2 a=dabs(k*s0*vec2(1.,1.7),3.+f), b=dabs(k*s1*vec2(1.,1.7),4.+f); float tint=mix(mix(.5,a.x,a.y),mix(.5,b.x,b.y),u);
  float big=fb(p*.055+3.), mid=fb(p*.33+11.), thin=smoothstep(.50,.72,fb(p*.17+vec2(40.,3.))+.18*(tint-.5));
  vec3 c=mix(vec3(.665,.65,.625),vec3(.80,.782,.745),smoothstep(.3,.7,mid)); c*=.88+.24*tint; c=mix(c,vec3(.63,.49,.34)*(.86+.3*tint),thin*.6);   // (where the ash lies thin the brown earth shows)
  float damp=smoothstep(.42,.66,fb(p*.23+21.)+.2*(tint-.5))*wet; c*=mix(vec3(1.),vec3(.76,.77,.80),damp*(1.-thin*.5)); c=mix(c,vec3(.75,.735,.71)*(.93+.14*tint),age);
  if(age>.5){ float wob=.05*(ns(p*3.)-.5), l=p.x-dig.x+wob, r=dig.y-p.x+wob, n=p.y-dig.z, s=dig.w-p.y, in0=min(min(l,r),min(n,s));   // (the sun comes from the right: that side of the trench throws its shade in, the other is lit)
    vec3 top=mix(vec3(.66,.55,.38),vec3(.80,.71,.50),smoothstep(.3,.7,mid)); top*=.84+.32*tint; top=mix(top,vec3(.58,.56,.36)*(.85+.3*tint),smoothstep(.5,.72,big)*.6); vec3 wall=vec3(.62,.50,.36)*(.8+.4*ns(vec2(p.y*5.,p.x*60.)));
    if(in0<0.) c=top; else if(l<.17) c=wall*1.22; else if(n<.3) c=wall*1.0; else { c*=mix(vec3(.60,.63,.72),vec3(1.),smoothstep(.42,.50,r+.05*(ns(p*7.)-.5))); if(r<.06) c=wall*.55; } }
  float cloud=smoothstep(.40,.62,fb(p*.012+vec2(T*.011,0.))); lit=mix(.60,1.,cloud); return c; }\n`;
const LAND_F = HEAD + GL_NOISE + AIR + ASH + `in vec3 w; out vec4 o;
void main(){ float lit; vec3 c=ground(w,lit); float d=distance(w,eye); vec2 p=w.xz;
  // close by: the pits of raindrops, and grain
  float nr=smoothstep(7.,1.5,d)*(1.-age); if(nr>0.){ for(int z=0;z<2;z++){ vec2 q=p*(z==0?23.:41.)+fb(p*3.)*2.5, i=floor(q), g=fract(q)-.5; float r=h2(i+float(z)*7.); vec2 v=g-(vec2(h2(i+3.),h2(i+8.))-.5)*.55; float R=.12+.26*r*r, m=length(v); if(r>.25+.6*smoothstep(.35,.62,fb(p*.9+4.))){ float n=dot(normalize(v+1e-4),normalize(sunD.xz)); c*=1.+nr*(smoothstep(R,R*.4,m)*(-.10)+.17*n*smoothstep(R,R*.7,m)*smoothstep(R*.25,R*.7,m)); } } c*=1.+nr*.10*(ns(p*160.)-.5); }
  vec3 warm=vec3(1.10,1.02,.88), cool=vec3(.80,.86,.98); c*=mix(cool*.92,warm,lit)*mix(.78,1.03,lit); vec3 r=reflect(normalize(w-eye),vec3(0.,1.,0.)); float sh=wet*(1.-age)*pow(max(0.,1.-abs(normalize(w-eye).y)),4.)*.16*smoothstep(.45,.7,fb(p*.23+21.)); c=mix(c,vec3(.80,.81,.80),sh); o=vec4(far(c,d),1.); }`;
// a print: a hollow the shape of the foot, the ash pushed up round it, lit from the sun's side
const MARK_V = HEAD + `layout(location=0) in vec4 A; layout(location=1) in vec4 B; uniform mat4 PV; out vec2 q; out vec3 w; flat out vec4 b; flat out vec2 cs; void main(){ vec2 c=vec2(gl_VertexID%2,gl_VertexID/2)*2.-1.; q=c*vec2(.78,.95); cs=vec2(cos(A.z),sin(A.z)); vec2 l=q*vec2(A.w,B.x); b=B; w=vec3(A.x+l.x*cs.x-l.y*cs.y,.0,A.y+l.x*cs.y+l.y*cs.x); gl_Position=PV*vec4(w,1.); gl_Position.z-=.0009*gl_Position.w; }`;
const MARK_F = HEAD + GL_NOISE + AIR + ASH + `in vec2 q; in vec3 w; flat in vec4 b; flat in vec2 cs; out vec4 o;
float el(vec2 p,vec2 c,vec2 r){ return (length((p-c)/r)-1.)*min(r.x,r.y); }
float sm(float a,float b,float k){ float h=clamp(.5+.5*(b-a)/k,0.,1.); return mix(b,a,h)-k*h*(1.-h); }
// how far outside the foot a point is (shares of its length); x forward, y to the outer side
float foot(vec2 p,int k){ if(k==0){ p.y*=.42; float d=el(p,vec2(-.335,.0),vec2(.15,.118)); d=sm(d,el(p,vec2(-.06,.052),vec2(.29,.078)),.09); d=sm(d,el(p,vec2(.17,.004),vec2(.14,.158)),.09); d=min(d,el(p,vec2(.385,-.108),vec2(.108,.066))); for(int i=0;i<4;i++){ float f=float(i); d=min(d,el(p,vec2(.372-.018*f*f-.014*f,-.012+.053*f),vec2(.062-.007*f,.031))); } return d; }
  if(k==1){ p.y*=.8; float d=el(p,vec2(.02,0.),vec2(.36,.30)); d=max(d,-el(p,vec2(-.34,0.),vec2(.20,.10))); return min(d,min(el(p,vec2(-.30,.33),vec2(.07,.045)),el(p,vec2(-.30,-.33),vec2(.07,.045)))); }
  if(k==2) return el(p,vec2(0.),vec2(.45,.42))+.02*(ns(p*9.)-.5);
  if(k==3){ float d=9.; for(int i=-1;i<2;i++){ float a=float(i)*.62; vec2 r=vec2(p.x*cos(a)+p.y*sin(a),-p.x*sin(a)+p.y*cos(a)); d=min(d,max(abs(r.y)-.055*(1.2-r.x*1.3),abs(r.x-.2)-.27)); } return min(d,max(abs(p.y)-.03,abs(p.x+.2)-.16)); }
  if(k==4) return min(el(p,vec2(0.,0.),vec2(.42,.20)),el(p,vec2(.3,0.),vec2(.16,.13)));
  if(k==6){ float d=el(p,vec2(-.14,0.),vec2(.24,.27)); for(int i=0;i<4;i++){ float a=(float(i)-1.5)*.52; d=min(d,el(p,vec2(-.12+.44*cos(a),.46*sin(a)),vec2(.12,.10))); } return d; }
  p.y*=.7; return min(el(p,vec2(0.,.155),vec2(.43-.1*p.x,.125)),el(p,vec2(0.,-.155),vec2(.43-.1*p.x,.125))); }
void main(){ int k=int(b.y+.5); vec2 p=vec2(q.x,q.y*b.w); float n=.018*(ns(w.xz*70.)-.5), d=foot(p,k)+n; float e=.02; vec2 g=vec2(foot(p+vec2(e,0.),k)-foot(p-vec2(e,0.),k),foot(p+vec2(0.,e),k)-foot(p-vec2(0.,e),k)); g=length(g)>0.?normalize(g):vec2(0.); vec2 G=vec2(g.x*cs.x-g.y*b.w*cs.y,g.x*cs.y+g.y*b.w*cs.x);
  float in0=smoothstep(.012,-.05,d), wall=smoothstep(-.10,-.02,d)*smoothstep(.02,-.01,d), lip=smoothstep(-.005,.03,d)*smoothstep(.12,.035,d); float s=dot(G,normalize(sunD.xz)); float a=max(in0,lip)*b.z; if(a<.02) discard; float lit; vec3 c=ground(w,lit);
  c*=1.-in0*.30; c*=1.-wall*(.15+.55*max(0.,s))+wall*.34*max(0.,-s); c*=1.+lip*(.26*s+.03); vec3 warm=vec3(1.10,1.02,.88), cool=vec3(.80,.86,.98); c*=mix(cool*.92,warm,lit)*mix(.78,1.03,lit); o=vec4(far(c,distance(w,eye)),a); }`;
const DAB_V = HEAD + `layout(location=0) in vec4 P; layout(location=1) in vec4 N; layout(location=2) in vec4 C; layout(location=3) in vec3 K; uniform mat4 PV; uniform vec3 eye; uniform vec3 right; uniform vec3 upv; uniform float T; uniform float shade; uniform vec2 S; out vec2 q; out vec3 w; out vec3 n; out vec4 c; flat out float seed; flat out float kd;
void main(){ vec2 k=vec2(gl_VertexID%2,gl_VertexID/2); q=k*2.-1.; seed=fract(dot(P.xyz,vec3(3.7,9.1,5.3))); kd=K.z; float gust=sin(T*1.1+P.x*.35+P.z*.2)*.6+sin(T*2.7+P.x*1.3+seed*6.)*.4; vec3 p=P.xyz; n=N.xyz;
  if(K.z<.5){ float a=N.w+gust*.10*K.y; vec2 r=vec2(q.x*cos(a)-q.y*K.x*sin(a),q.x*sin(a)+q.y*K.x*cos(a))*P.w; p.x+=gust*K.y*.05; w=p+right*r.x+upv*r.y; }
  else { vec3 top=p+N.xyz*K.x; top.xz+=vec2(.8,.3)*gust*K.y; vec3 m=mix(p,top,k.y); m.xz+=vec2(cos(seed*6.28),sin(seed*6.28))*N.w*k.y*k.y; vec3 ax=normalize(cross(top-p,eye-p)); w=m+ax*q.x*P.w*(K.z>1.5?mix(1.,.72,k.y):(1.-.86*k.y)); n=normalize(eye-p); n.y=.7; }
  c=C; if(shade>.5){ float h=max(w.y,0.); w=vec3(w.x+h*S.x,.002,w.z+h*S.y); } gl_Position=PV*vec4(w,1.); }`;
const DAB_F = HEAD + GL_NOISE + AIR + `in vec2 q; in vec3 w; in vec3 n; in vec4 c; flat in float seed; flat in float kd; out vec4 o; uniform float shade; uniform float dust;
void main(){ float A=1.; if(kd<.5){ float d=length(vec2(q.x,q.y+.10*sin(q.x*4.+seed*20.)))+.22*(ns(vec2(q.x*3.,q.y*11.)+seed*70.)-.5); A=clamp(.5+(.86-d)/max(fwidth(d),1e-4),0.,1.); if(A<.02) discard; } if(shade>.5){ o=vec4(0.,0.,0.,A); return; }   // (the edge of a dab covers part of a pixel: SAMPLE_ALPHA_TO_COVERAGE below)
  vec3 N=normalize(n); float l=dot(N,sunD), t=l+.35*(ns(vec2(q.x*2.,q.y*9.)+seed*40.)-.5)+.25*(seed-.5); vec3 a=c.rgb*mix(vec3(.46,.55,.66),vec3(1.,.97,.90),smoothstep(-.15,.28,t)); a=mix(a,c.rgb*vec3(1.42,1.30,1.0)+.03,smoothstep(.55,.85,t)*.75); if(kd<1.5&&kd>.5) a*=.66+.5*(q.y*.5+.5); a=mix(a,vec3(.66,.645,.615)*(.8+.35*max(0.,N.y)),dust*c.a*smoothstep(.0,.8,N.y+.3*seed)); o=vec4(far(a,distance(w,eye)),A); }`;
const FLY_V = HEAD + `uniform mat4 PV; uniform vec3 eye; uniform float T; uniform float ash; uniform vec3 right; uniform vec3 upv; out vec2 q; out float a; float h1(float n){ return fract(sin(n*91.7)*4375.5); }
void main(){ float i=float(gl_InstanceID); q=vec2(gl_VertexID%2,gl_VertexID/2)*2.-1.; vec3 b=vec3(9.,5.,9.), p=vec3(h1(i),h1(i+.31),h1(i+.77))*b; p+=vec3(.25,-.42-.2*h1(i+.5),.1)*T+vec3(sin(T*.9+i),0.,cos(T*.7+i))*.12; vec3 o=eye-b*.5; p=o+mod(p-o,b); p.y=mod(p.y,5.); a=smoothstep(.5,1.4,distance(p,eye))*ash; float s=.006+.010*h1(i+.9); gl_Position=PV*vec4(p+(right*q.x+upv*q.y)*s,1.); }`;
const FLY_F = HEAD + `in vec2 q; in float a; out vec4 o; void main(){ float d=length(q); if(d>1.) discard; o=vec4(vec3(.82,.80,.77),a*.8*smoothstep(1.,.5,d)); }`;

export const rgbOf = (h: string): V3 => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255) as V3;
const dot = (a: V3, b: V3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
function viewOf(E: Eye, aspect: number) { const cy = Math.cos(E.yaw), sy = Math.sin(E.yaw), cp = Math.cos(E.pitch), sp = Math.sin(E.pitch), f: V3 = [sy * cp, sp, -cy * cp], r: V3 = [cy, 0, sy], u: V3 = [-sy * sp, cp, cy * sp], b: V3 = [-f[0], -f[1], -f[2]], ty = Math.tan(E.fov / 2), tx = ty * aspect, n = 0.12, F = 900, A = (F + n) / (n - F), B = 2 * F * n / (n - F), e = E.at;
  const V = [r[0], u[0], b[0], 0, r[1], u[1], b[1], 0, r[2], u[2], b[2], 0, -dot(r, e), -dot(u, e), -dot(b, e), 1], M = new Float32Array(16); for (let c = 0; c < 4; c++) { const x = V[c * 4], y = V[c * 4 + 1], z = V[c * 4 + 2], w = V[c * 4 + 3]; M[c * 4] = x / tx; M[c * 4 + 1] = y / ty; M[c * 4 + 2] = A * z + B * w; M[c * 4 + 3] = -z; } return { M, r, u, b, f, tx, ty }; }

export class Stage {
  private C: Chip; private P: Record<'sky' | 'land' | 'mark' | 'dab' | 'fly', { p: WebGLProgram; u: (n: string) => WebGLUniformLocation | null }>; private none: WebGLVertexArrayObject; private dv: { vao: WebGLVertexArrayObject; n: number } | null = null; private dl: { vao: WebGLVertexArrayObject; n: number } | null = null; private mk: { vao: WebGLVertexArrayObject; buf: WebGLBuffer; n: number; room: number };
  constructor(public cv: HTMLCanvasElement) { const C = chipOn(cv, false); if (!C) throw Error('no webgl'); this.C = C; const { gl } = C, mk = (v: string, f: string) => { const p = gl.createProgram()!; for (const [t, s] of [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]] as const) { const q = gl.createShader(t)!; gl.shaderSource(q, s); gl.compileShader(q); if (!gl.getShaderParameter(q, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(q) || 'shader'); gl.attachShader(p, q); } gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(p) || 'link'); const U = new Map<string, WebGLUniformLocation | null>(); return { p, u: (n: string) => { if (!U.has(n)) U.set(n, gl.getUniformLocation(p, n)); return U.get(n)!; } }; };
    this.P = { sky: mk(SKY_V, SKY_F), land: mk(LAND_V, LAND_F), mark: mk(MARK_V, MARK_F), dab: mk(DAB_V, DAB_F), fly: mk(FLY_V, FLY_F) }; this.none = gl.createVertexArray()!; const vao = gl.createVertexArray()!, buf = gl.createBuffer()!; this.mk = { vao, buf, n: 0, room: 0 }; }
  /** the plants, set once */
  plant(D: Dab[], late = false) { const { gl } = this.C, a = new Float32Array(D.length * 15); D.forEach((d, i) => a.set([...d.p, d.s, ...d.n, d.lean, ...d.c, d.p[1] > 0.02 || d.kind === 0 ? 1 : 0.4, d.tall, d.sway, d.kind], i * 15)); const vao = gl.createVertexArray()!; gl.bindVertexArray(vao); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, a, gl.STATIC_DRAW); [[4, 0], [4, 16], [4, 32], [3, 48]].forEach(([n, o], i) => { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, n, gl.FLOAT, false, 60, o); gl.vertexAttribDivisor(i, 1); }); gl.bindVertexArray(null); const set = { vao, n: D.length }; if (late) this.dl = set; else this.dv = set; }
  private marks(L: Print[]) { const { gl } = this.C, m = this.mk, a = new Float32Array(L.length * 8); L.forEach((p, i) => a.set([p.x, p.z, p.h, p.l, p.w, p.kind, p.deep, p.side], i * 8)); gl.bindVertexArray(m.vao); gl.bindBuffer(gl.ARRAY_BUFFER, m.buf); gl.bufferData(gl.ARRAY_BUFFER, a, gl.DYNAMIC_DRAW); for (let i = 0; i < 2; i++) { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, 4, gl.FLOAT, false, 32, i * 16); gl.vertexAttribDivisor(i, 1); } gl.bindVertexArray(null); m.n = L.length; }
  /** where a place in the world is on the picture (shares of its width and height), and how far off; null behind the camera */
  static at(E: Eye, aspect: number, p: V3): [number, number, number] | null { const { M } = viewOf(E, aspect), w = M[3] * p[0] + M[7] * p[1] + M[11] * p[2] + M[15]; if (w < 0.1) return null; const x = M[0] * p[0] + M[4] * p[1] + M[8] * p[2] + M[12], y = M[1] * p[0] + M[5] * p[1] + M[9] * p[2] + M[13]; return [x / w * 0.5 + 0.5, 0.5 - y / w * 0.5, w]; }
  draw(E: Eye, A: Air, L: Being[], prints: Print[], now = false) {
    const { gl, u, pr } = this.C, W = this.cv.width, H = this.cv.height, v = viewOf(E, W / H), sl = Math.hypot(A.sun[0], 1, A.sun[1]), sun: V3 = [-A.sun[0] / sl, 1 / sl, -A.sun[1] / sl], page = () => { gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, W, H); };
    const use = (k: keyof Stage['P']) => { const q = this.P[k]; gl.useProgram(q.p); gl.uniformMatrix4fv(q.u('PV'), false, v.M); gl.uniform3f(q.u('eye'), ...E.at); gl.uniform3f(q.u('sunD'), ...sun); gl.uniform1f(q.u('ash'), A.ash); gl.uniform1f(q.u('T'), A.t); gl.uniform1f(q.u('wet'), A.wet); gl.uniform1f(q.u('age'), A.age); gl.uniform4f(q.u('dig'), ...(A.dig || [0, 0, 0, 0])); gl.uniform3f(q.u('right'), ...v.r); gl.uniform3f(q.u('upv'), ...v.u); gl.uniform2f(q.u('S'), ...A.sun); return q; };
    const dv = A.dig ? this.dl : this.dv; page(); gl.disable(gl.SCISSOR_TEST); gl.clearColor(0, 0, 0, 1); gl.clearStencil(0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT | gl.STENCIL_BUFFER_BIT); gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL); gl.disable(gl.BLEND); gl.bindVertexArray(this.none);
    let q = use('sky'); gl.uniformMatrix3fv(q.u('look'), false, [...v.r, ...v.u, ...v.b]); gl.uniform2f(q.u('lens'), v.tx, v.ty); gl.drawArrays(gl.TRIANGLES, 0, 3); use('land'); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    if (prints.length) { this.marks(prints); use('mark'); gl.bindVertexArray(this.mk.vao); gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, this.mk.n); gl.depthMask(true); gl.disable(gl.BLEND); }
    // who is in front of the camera, how large on the page, and how finely it needs drawing
    const on = L.map(b => { const len = b.sheet.len, d = Math.hypot(b.x - E.at[0], b.z - E.at[2]), front = (b.x - E.at[0]) * v.f[0] + (b.z - E.at[2]) * v.f[2] > -len, px = len * H / (2 * v.ty) / Math.max(d, 0.6); if (!front || px < 3) return null; const D = detail(this.C, b.sheet.id, px, now); return D && BODIES[b.sheet.id] ? { b, d, px, D, M: pose3(BODIES[b.sheet.id], b.N) as Float32Array, s: dressed(b.sheet) } : null; }).filter(x => !!x).sort((a, b) => a!.d - b!.d) as { b: Being; d: number; px: number; D: { d: number; rough: number }; M: Float32Array; s: Sheet }[];
    const put = (o: (typeof on)[number], dark: boolean) => { const { b, px, D, M, s } = o, dx = E.at[0] - b.x, dy = E.at[1] - s.len * 0.4, dz = E.at[2] - b.z, dl = Math.hypot(dx, dy, dz) || 1, haze = Math.min(0.94, 1 - Math.exp(-Math.pow(o.d * (0.0055 + 0.016 * A.ash), 1.25))); gl.useProgram(pr); one1(this.C, { a: { s, N: b.N, V: { h: b.h, up: 1, flat: 0.3, sun: A.sun }, S: px, brush: 0.42, lit: 1.22, mist: ['#cbc5b7', haze], ink: 0.0016 * Math.min(1, 160 / px + 0.3) }, b: BODIES[b.sheet.id], M }, { px, d: D.d, rough: D.rough, dark, self: !dark && px > 90, now, dpr: 1, k: 1, eye: [dx / dl, dy / dl, dz / dl], page, place: () => { gl.uniform1f(u('real'), 1); gl.uniformMatrix4fv(u('PV'), false, v.M); gl.uniform4f(u('at'), b.x, 0, b.z, s.len); } }); };
    // shadows on the ash: each spot is darkened once, however many things stand between it and the sun
    gl.enable(gl.STENCIL_TEST); gl.stencilFunc(gl.EQUAL, 0, 255); gl.stencilOp(gl.KEEP, gl.KEEP, gl.INCR); gl.enable(gl.BLEND); gl.blendColor(0.60, 0.63, 0.74, 1); gl.blendFunc(gl.ZERO, gl.CONSTANT_COLOR); gl.depthMask(false); gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(-2, -4);
    if (dv) { q = use('dab'); gl.uniform1f(q.u('shade'), 1); gl.bindVertexArray(dv.vao); gl.enable(gl.SAMPLE_ALPHA_TO_COVERAGE); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, dv.n); gl.disable(gl.SAMPLE_ALPHA_TO_COVERAGE); } for (const o of on) if (o.d < 90) put(o, true);
    gl.disable(gl.POLYGON_OFFSET_FILL); gl.depthMask(true); gl.disable(gl.BLEND); gl.disable(gl.STENCIL_TEST);
    for (const o of on) if (!o.b.hid) put(o, false);
    page(); if (dv) { q = use('dab'); gl.uniform1f(q.u('shade'), 0); gl.uniform1f(q.u('dust'), A.dig ? 0 : 0.35); gl.bindVertexArray(dv.vao); gl.enable(gl.SAMPLE_ALPHA_TO_COVERAGE); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, dv.n); gl.disable(gl.SAMPLE_ALPHA_TO_COVERAGE); }
    if (A.ash > 0.02) { use('fly'); gl.bindVertexArray(this.none); gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, 700); gl.depthMask(true); gl.disable(gl.BLEND); }
    gl.bindVertexArray(null); }
  end() { this.C.gl.getExtension('WEBGL_lose_context')?.loseContext(); }
}
