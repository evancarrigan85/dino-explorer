// The small programs that draw a body. The first bends the skin over its bones and puts it on the board; the second reads the two baked pictures and hands the paint to the light everybody shares (glsl.ts). Three looks at a picture for a pixel:
// the coat, the way it faces, the sun’s map. An animal is drawn as two halves: every second copy is the mirror of the one before.
import { SOFT } from '../../creatures/body/soft';
import { BONES } from './moves';
/** what is soft is told by the same words as everywhere (creatures/body/soft.ts); only where its numbers lie is different here */
const softer = () => { const head = SOFT.indexOf('swell[13];'), a = SOFT.slice(head + 10), b = a.replace('swell[b/4][b%4]', 'sw(b)').replace(/vec3 blown\([\s\S]*$/, ''); if (head < 0 || a === b || !b.includes('sw(b)')) throw Error('soft.ts is not as it was'); return b.replace(/\/\/[^\n]*\n/g, '\n').replace(/\/\*\*[\s\S]*$/, ''); };
export const BEND = () => `layout(location=0) in vec4 p0; layout(location=1) in vec2 uv0; layout(location=2) in vec4 n0; layout(location=3) in uvec4 b0; layout(location=4) in vec4 W; layout(location=5) in vec4 k0; layout(location=6) in vec4 L;
uniform highp sampler2D tRow; uniform vec3 lo, wide, eyeAt; uniform float thick; uniform ivec2 from;   // from: its first row; how many bones are in the middle
vec3 P,N; vec4 K; ivec4 B; vec4 loosely[8]; int row; float side;
vec4 told(int i){ return texelFetch(tRow,ivec2(i,row),0); }
float sw(int b){ return told(12+(b>>2))[b&3]; }
${softer()}
vec4 at,way; vec3 ax,ay,az;
vec3 set(vec3 v){ return vec3(v.x*way.x-v.z*way.y,(v.x*way.y+v.z*way.x),v.y); }   // turned the way it faces, and from the body’s own directions to the board’s
vec3 bent(){ row=from.x+(gl_InstanceID>>1); side=(gl_InstanceID&1)==1?-1.:1.; P=lo+p0.xyz*wide; N=n0.xyz; K=vec4(lo+k0.xyz*wide,(p0.w*2.-1.)*thick); if(side<0.){ P.z=-P.z; N.z=-N.z; K.z=-K.z; }
  at=told(0); way=told(1); for(int i=0;i<8;i++) loosely[i]=told(4+i); vec4 m0=vec4(0.),m1=vec4(0.),m2=vec4(0.);
  for(int i=0;i<4;i++){ int b=int(b0[i]); if(side<0.&&b>=from.y) b=from.y+((b-from.y)^1); B[i]=b; float w=W[i]; if(w<=0.) continue; int j=${BONES}+b*3; m0+=w*told(j); m1+=w*told(j+1); m2+=w*told(j+2); }
  if(n0.w>.9){ vec3 e=vec3(eyeAt.xy,eyeAt.z*side), d=P-e; float g=gaze.x, h=gaze.y; d=vec3(d.x*cos(g)-d.z*sin(g),d.y,d.z*cos(g)+d.x*sin(g)); d=vec3(d.x*cos(h)-d.y*sin(h),d.y*cos(h)+d.x*sin(h),d.z); P=e+d; }
  vec3 X=normalize(vec3(m0.x,m1.x,m2.x)), Z=normalize(cross(X,vec3(m0.y,m1.y,m2.y))), Y=cross(Z,X), u=supple(P)-K.xyz, m=X*N.x+Y*N.y+Z*N.z; vec4 C=vec4(K.xyz,1.); vec3 q=vec3(dot(m0,C),dot(m1,C),dot(m2,C))+X*u.x+Y*u.y+Z*u.z+loose(m,way.xy);
  vec3 s=vec3(1.,1./way.z,1./way.w); ax=set(X)*s; ay=set(Y)*s; az=set(Z)*s*side; return at.xyz+set(q)*vec3(1.,way.zw)*at.w; }
`;
export const SOLID_VS = () => BEND() + `out vec2 uv; out vec3 vP, vx, vy, vz, r; out vec2 v; flat out vec4 state, mood;
void main(){ vec3 q=bent(); uv=uv0; vP=q; vx=ax; vy=ay; vz=az; r=P; state=told(2); mood=told(3); v=vec2(plan.z==1.&&plan.w==1.?1.:landAt(q.xy+fall.xy*max(0.,q.z-mood.y)).y,n0.w); gl_Position=onPage(q); }`;
export const SOLID_FS = `uniform sampler2D tCoat, tFace; uniform vec4 trunk; uniform vec3 trunk2; in vec2 uv; in vec3 vP, vx, vy, vz, r; in vec2 v; flat in vec4 state, mood;
void main(){ vec4 a=texture(tCoat,uv), b=texture(tFace,uv); vec3 n=b.xyz*2.-1., c=a.rgb*mood.z; vec3 N=normalize(vx*n.x+vy*n.y+vz*n.z); float tooth=a.a-.5, shine=b.a;
  c*=1.+mood.w*vec3(.07,.0,-.07);   // (no two of a kind are quite one colour)
  if(v.y>.9){ float lid=smoothstep(-.07,.07,n.y-(1.04-2.12*state.x)); c=mix(c,vec3(.20,.15,.11),lid); shine*=1.-lid; tooth*=.2; }
  if(state.w>0.){ vec2 h=r.xy-trunk2.xy; float q=h.x*.55+h.y*.83, l=h.x*.83-h.y*.55, g=abs(mod(l+.02,.016)-.008); if(abs(q)<.03&&abs(l)<.024) c=mix(c,vec3(.42,.08,.06),smoothstep(.0045,.002,g)*smoothstep(.03,.018,abs(q))); }
  if(state.y>0.) c=mix(c,vec3(.36,.314,.275)*(.7+.9*dot(c,vec3(.3,.59,.11))),min(.8,state.y*1.15));
  // (one that has been fed on: the hide drawn back, dark red under it, and the ribs)
  if(state.z>.02){ float u=(r.x-trunk.x)/(trunk.y-trunk.x), w=(r.y-mix(trunk.z,trunk.w,clamp(u,0.,1.)))/trunk2.z, k=state.z, u0=mix(.40,.08,k), u1=mix(.56,.92,k), arch=sin(3.1416*clamp((u-u0)/(u1-u0),0.,1.)), e=min(mix(.1,.8,k)*sqrt(arch)-abs(w+.05),arch*2.)+tooth*.34; if(u>u0&&u<u1&&abs(w)<1.2){ float in1=smoothstep(.0,.05,e), rim=smoothstep(-.10,-.04,e)*(1.-in1); c=mix(c,vec3(.62,.46,.36),rim*.8); vec3 red=mix(vec3(.42,.13,.10),vec3(.20,.07,.07),smoothstep(.05,.6,e)); float rib=abs(fract(u*11.+.55*(w-.4)*(w-.4))-.5), show=smoothstep(.25,.8,k)*smoothstep(.04,.14,e); red=mix(red,vec3(.80,.70,.54)*(.85+.5*tooth),show*smoothstep(.17,.10,rib)); red*=mix(1.,.5,show*smoothstep(.10,.17,rib)*smoothstep(.27,.17,rib)); c=mix(c,red,in1); shine*=1.-in1; } }
  float sun; vec3 o1=painted(c,normalize(N-vec3(0.,0.,.34)),vP,v.x,tooth,sun);   // (the shade is let climb a little higher up its side than it would: a big plain shape of it, as one would draw it)
  vec3 hv=normalize(sunV.xyz+EYE); float g=max(0.,dot(N,hv)); if(v.y>.9) g=0.; o1+=sunC.rgb*shine*sun*smoothstep(.93,.965,g+tooth*.05)*.34;   // (a hard small light where it is smooth: horn, beak, a wet nose)
  if(mood.x>0.&&v.y<.9) o1=inked(o1,N,sun,tooth,mood.x*(1.-.5*shine)); o=vec4(airy(drowned(o1,vP,vec3(.20,.33,.31)),vP),1.); }`;
export const DARK_VS = () => BEND() + 'void main(){ gl_Position=inDark(bent()); }';
export const DARK_FS = 'void main(){ o=vec4(1.); }';
/** the tufts of a coat: the same bones, and a card cut to strands. Its colour is the coat’s where it stands, so it can never part from it */
export const TUFT_VS = () => BEND() + `layout(location=7) in vec2 c0; out vec2 uv, c; out vec3 vP, vn; out float v; flat out vec4 state, mood; flat out float which;
void main(){ vec3 q=bent(); uv=uv0; c=c0; vP=q; vn=ax*N.x+ay*N.y+az*N.z*side; state=told(2); mood=told(3); v=plan.z==1.&&plan.w==1.?1.:landAt(q.xy+fall.xy*max(0.,q.z-mood.y)).y; which=float(gl_VertexID>>2); gl_Position=onPage(q); }`;
export const TUFT_FS = `uniform sampler2D tCoat; in vec2 uv, c; in vec3 vP, vn; in float v; flat in vec4 state, mood; flat in float which;
void main(){ float s=c.x*4., i=floor(s), h=fract(sin(which*12.99+i*78.23)*4375.5), x=abs(fract(s+.35*(h-.5)*c.y)-.5)*2.; if(x>1.08-c.y*(.95+.55*h)||c.y>.62+.38*h) discard; vec4 a=textureLod(tCoat,uv,1.); vec3 p=a.rgb*mood.z*(.80+.34*c.y+.16*(h-.5)); p*=1.+mood.w*vec3(.07,.0,-.07); if(state.y>0.) p=mix(p,vec3(.36,.314,.275)*(.7+.9*dot(p,vec3(.3,.59,.11))),min(.8,state.y*1.15));
  float sun; vec3 o1=painted(p,normalize(normalize(vn)-vec3(0.,0.,.34)),vP,v,a.a-.5+.4*(h-.5),sun); o=vec4(airy(drowned(o1,vP,vec3(.20,.33,.31)),vP),1.); }`;
