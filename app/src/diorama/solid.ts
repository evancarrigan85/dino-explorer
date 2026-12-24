// How solid land is drawn (Evan, 24 Dec 2026: “2.75D”). solidland.ts says how high the ground stands and what lies on it; here it becomes one real surface with depth, looked at the way every angled scene is: the
// ground a true plan, heights going up the page (figures.ts UP). So what is in front of what is never a trick of the order things are painted in: every point of the land, the logs, the trunks and the leaves knows how
// near it is to the eye, and an animal's picture is held against that, point by point.
//
// The land is painted once for a view, a little larger than the screen, and kept (a `Sheet`): its colours in open shade, how much sun falls on each point (the shadows of banks, logs, trunks and leaves are in it), its
// heights, and the crowns by themselves so that they can stand aside. After that a frame is cheap: the light of the hour is laid on (weather.ts), the water moves, animals' shadows fall over whatever ground is there,
// and the animals are set in. Everything comes from the scene file, the clock and the fixed scramble.
import { GL_PACKS, layer, onPacks, packsFor, packsOn } from '../textures/packs';
import { sharp } from '../engine/pace';
import { carcass, drawnAs } from '../creatures';
import { canPaint, type Spot } from '../creatures/body/paint';
import { inTheRound, solids, type Lying } from './bodies';
import { ACCENT, figure, planOf, shadow, spot, UP, type Fig } from './figures';
import { palOf } from './lands';
import { rgb } from './heights';
import { hash, pose, type Lay, type Pose, type Walk } from './scene';
import { solidShapes, solidSquare, type Shapes, type SolidSquare } from './solidland';
import { mood, onGround, overAll } from './weather';
import type { Opts, View } from './draw';

const N = 288, TAU = Math.PI * 2, LOW = -2.6, WINS = 8;
// ── The shaders ────────────────────────────────────────────────────────────────────────────────────────────────────────────────
// Places on the plan are turned so that x runs along the page and y down it, in metres. `s` is where a point is seen: y less its height times UP. How near it is to the eye is y itself.
const HEAD = `#version 300 es
precision highp float; precision highp int; precision highp sampler2D;
const float UP=${UP.toFixed(3)}, LOW=${LOW.toFixed(1)};
uniform vec4 sheet, plan; uniform vec3 sq; uniform vec2 rot, sun, deepV;   // (sheet: left, top, wide, high; plan: the same for the map of heights; sq: the square the land was worked out for)
float h1(ivec2 p){ uvec2 q=uvec2(p+ivec2(40000)); uint n=q.x*1597334677u^q.y*3812015801u; n=(n^(n>>15u))*2246822519u; return float((n^(n>>13u))&0xffffffu)/16777215.; }
float vn(vec2 p){ vec2 i=floor(p),f=p-i; ivec2 k=ivec2(i); f=f*f*(3.-2.*f); return mix(mix(h1(k),h1(k+ivec2(1,0)),f.x),mix(h1(k+ivec2(0,1)),h1(k+ivec2(1,1)),f.x),f.y); }
vec2 toScene(vec2 p){ return vec2(p.x*rot.x+p.y*rot.y,p.x*rot.y-p.y*rot.x); } vec2 toPage(vec2 p){ return vec2(p.x*rot.x+p.y*rot.y,p.x*rot.y-p.y*rot.x); }
vec2 inSq(vec2 p){ return (toScene(p)-sq.xy)/sq.z; }
vec2 packZ(float z){ float v=clamp((z+4.)/24.,0.,1.)*255.; return vec2(floor(v)/255.,fract(v)); } float readZ(vec2 c){ return (c.x*255.+c.y*.99609)/255.*24.-4.; }
float near01(float y){ return clamp(1.-(y-deepV.x)/deepV.y,0.,1.); }
`, SCREEN = `#version 300 es
in vec2 a; out vec2 uv; void main(){ uv=a*.5+.5; gl_Position=vec4(a,0.,1.); }`;

// the map of heights, fine enough for ledges: height, how much of a wall it is, how far in from the edge, how high the plain stands there
const HEIGHT = HEAD + `in vec2 uv; out vec4 o; uniform sampler2D tR;
void main(){ vec2 p=plan.xy+vec2(uv.x,1.-uv.y)*plan.zw, w=toScene(p); vec4 r=texture(tR,inSq(p)); float low=r.x,b=r.y,top=r.z,cl=r.w, up=max(0.,top-low);
  float big=vn(w/2.1+7.), mid=vn(w/.8+31.), fine=vn(w/.27+63.);
  float in0=smoothstep(-.5,.7,b)*(1.-smoothstep(3.,6.,b)); b+=cl*in0*(.95*(big-.5)+.42*(mid-.5)+.10*(fine-.5));
  float W=.75+.34*up, s=clamp(b/W,0.,1.5), j=vn(w/1.6+91.)-.5, j2=vn(w/2.7+17.)-.5;   // (a wall in three ledges, of uneven depth along the bank)
  float st=.30*smoothstep(.0,.15,s)+(.36+.2*j2)*smoothstep(.40+.22*j,.53+.22*j,s)+(.34-.2*j2)*smoothstep(.80+.1*j2,.93+.1*j2,s);
  float slope=smoothstep(0.,7.5,b), z=low+up*mix(slope,st,cl);
  float wall=cl*step(.02,s)*(1.-smoothstep(.95,1.1,s))*step(.25,up);
  z+=cl*in0*.07*(1.-smoothstep(1.,1.6,s))*step(.02,s)*(fine-.5)*2.;
  // the crumbled foot of it, and the soft unevenness of open ground
  z+=cl*smoothstep(-1.5,-.1,b)*(1.-smoothstep(-.1,.35,b))*.34*smoothstep(.42,.8,mid*.6+big*.5)*min(1.,up);
  float land=smoothstep(-.02,.12,z); z+=land*(1.-wall)*(.13*(vn(w/1.7+3.)-.5)+.05*(vn(w/.5+5.)-.5))*mix(.45,1.,smoothstep(0.,2.,b));
  o=vec4(z,wall,b,top); }`;

// what the light does, for everything: how much sun reaches a point (banks, solid things, leaves), and how much open sky
const LIGHT = `uniform sampler2D tH, tLs; uniform highp sampler2D tSs; uniform vec4 smap;
float H(vec2 p){ vec2 q=(p-plan.xy)/plan.zw; return textureLod(tH,vec2(q.x,1.-q.y),0.).x; }
vec2 inS(vec2 p,float z){ vec2 q=(p+sun*z-smap.xy)/smap.zw; return vec2(q.x,1.-q.y); }
float bankSun(vec2 p,float z){ float o=0.; for(int k=1;k<=12;k++){ float t=float(k)*float(k)*.026+.05; o=max(o,smoothstep(.0,.05+.05*t,H(p-sun*t)-z-t)); } return 1.-o; }
float solidSun(vec2 p,float z,float bias){ vec2 q=inS(p,z), d=1./vec2(textureSize(tSs,0)); float s=0.; for(int j=0;j<2;j++) for(int i=0;i<2;i++){ float k=1.-texture(tSs,q+(vec2(i,j)-.5)*d*1.3).x; s+=step(k*25.-3.,z+bias); } return s*.25; }
float leafSun(vec2 p,float z){ vec2 q=inS(p,z), d=1.1/vec2(textureSize(tLs,0)); float s=0.; for(int j=0;j<3;j++) for(int i=0;i<3;i++) s+=texture(tLs,q+(vec2(i,j)-1.)*d).x; return 1.-.93*smoothstep(.10,.34,s/9.); }
`;

const LAND = HEAD + GL_PACKS + LIGHT + `in vec2 uv; layout(location=0) out vec4 o0; layout(location=1) out vec4 o1; uniform sampler2D tC,tK,tLf,tF; uniform vec3 clayC,sandC,soilC,wetC,mudC,grassA,grassB; uniform float highest;
vec4 hm(vec2 p){ vec2 q=(p-plan.xy)/plan.zw; return textureLod(tH,vec2(q.x,1.-q.y),0.); }
void main(){ vec2 at=sheet.xy+vec2(uv.x,1.-uv.y)*sheet.zw; float a=highest,b=highest; bool hit=false;
  for(int i=1;i<=22;i++){ b=mix(highest,LOW,float(i)/22.); if(H(vec2(at.x,at.y+UP*b))>=b){ hit=true; break; } a=b; } if(hit) for(int i=0;i<6;i++){ float m=(a+b)*.5; if(H(vec2(at.x,at.y+UP*m))>=m) b=m; else a=m; }
  float z=b; vec2 p=vec2(at.x,at.y+UP*z), w=toScene(p); gl_FragDepth=near01(p.y); vec4 h=hm(p); float wall=h.y, bank=h.z;
  float e=max(1.3*plan.z/float(textureSize(tH,0).x),.03); vec2 g=vec2(H(p+vec2(e,0))-H(p-vec2(e,0)),H(p+vec2(0,e))-H(p-vec2(0,e)))/(2.*e); g=clamp(g,-3.5,3.5); float steep=smoothstep(.55,1.3,length(g));
  // the colour of a place is taken a brush dab at a time: each dab has one colour, laid along the way things lie there
  vec4 k0=texture(tK,inSq(p)); float ang=(k0.x-.5)*TAU_; vec2 dir=toPage(vec2(cos(ang),sin(ang))), fl=mat2(dir.x,-dir.y,dir.y,dir.x)*p; vec2 cell=vec2(fl.x/.62,fl.y/.21); ivec2 ci=ivec2(floor(cell)); float best=9.,dab=.5; vec2 pd=p; for(int j=-1;j<=1;j++) for(int i=-1;i<=1;i++){ ivec2 q=ci+ivec2(i,j); vec2 c=vec2(q)+vec2(h1(q),h1(q+77)); float d=length((c-cell)*vec2(1.,.8)); if(d<best){ best=d; dab=h1(q+191); pd=vec2(c.x*.62,c.y*.21); } } pd=vec2(dir.x*pd.x-dir.y*pd.y,dir.y*pd.x+dir.x*pd.y);
  vec2 ps=mix(p,pd,.6*(1.-steep)); vec4 c=texture(tC,inSq(ps)), k=texture(tK,inSq(ps)), lf=texture(tLf,inSq(ps)); float rip=k.y*2.-1., stone=k.z, plants=c.a;
  vec3 col=c.rgb; float dry=smoothstep(.02,.35,z);
  vec4 T; vec2 n2=vec2(0); { vec4 e1=pk(w/3.1,EARTH), s1=pk(vec2(dot(w,vec2(cos(ang),sin(ang))),dot(w,vec2(-sin(ang),cos(ang))))/2.6,SAND), l1=pk(w/2.7,LITTER), g1=pk(w/3.3,GREEN);
    float sandy=clamp(smoothstep(.36,.5,c.r)*(1.-plants)+max(0.,rip)*.6,0.,1.); T=mix(mix(e1*.55,l1,smoothstep(.1,.5,plants+.35*(1.-sandy))),s1,sandy); float green=smoothstep(.38,.72,plants+.35*(vn(w/2.3+40.)-.5)+.12*g1.z); T=mix(T,g1,green*.85); n2=T.xy; float lum=dot(col,vec3(.3,.59,.11)); col=mix(col,mix(col,lum*vec3(1.13,1.02,.80),.45)*1.10,sandy); col=mix(col,mix(lf.rgb,grassB,.25)*.86,green*.62); }
  col*=1.+T.z*.62; col*=.93+.16*dab; col=mix(col,col*vec3(1.05,.98,.86),.6*vn(w/9.+2.));
  // the bank: beds of clay and sand laid one on another, dark soil and roots along the top
  if(wall>.01||steep>.01){ float top=h.w, run=dot(p,normalize(vec2(-g.y,g.x)+1e-4)), q=z+.10*(vn(vec2(run/3.2,z*.7)+9.)-.5)+.03*(vn(vec2(run/.6,z*3.))-.5); float bed=floor(q/.27), f=fract(q/.27), pick=h1(ivec2(int(bed),5)); float cl_=.18+.36*smoothstep(.1,.5,plants); vec3 lay=pick<cl_?clayC:pick<cl_+.18?mix(sandC,clayC,.5):pick<.86?sandC:mix(sandC,soilC,.5); lay*=.9+.22*h1(ivec2(int(bed),9)); lay*=1.-.30*(1.-smoothstep(.0,.16,f))+.14*smoothstep(.72,.95,f);
    vec4 r1=pk(vec2(run/1.7,z/1.25),EARTH), r2=pk(vec2(run/.95,z*2.),SAND); lay*=1.+.5*r1.z+.25*r2.z; lay*=.9+.2*vn(vec2(run/.45,z/.16));
    float soil=smoothstep(top-.42-.16*vn(vec2(run/.5,1.)),top-.24,z); soil*=smoothstep(.15,.5,plants); lay=mix(lay,soilC*(1.+.7*r1.z),soil*.92);
    float rt=vn(vec2(run/.115+1.3*vn(vec2(run*1.7,z*2.6)),z*.55+7.)), hang=smoothstep(top-1.25*vn(vec2(run/.8,3.))-.1,top-.1,z); lay=mix(lay,vec3(.42,.33,.22),.75*smoothstep(.76,.84,rt)*hang*smoothstep(.1,.4,plants));
    lay=mix(lay,wetC,.55*(1.-smoothstep(.02,.40,z))); float m=smoothstep(.12,.5,max(wall*.9,steep)); col=mix(col,lay,m); n2=mix(n2,r1.xy,m); }
  col=mix(col,col*.62+wetC*.10,(1.-smoothstep(.02,.20+.12*vn(w/1.3),z))*step(-.02,z));   // (wet along the water)
  if(z<0.) col=mix(mudC,col,.45)*(1.+.4*T.z);
  // pebbles
  { vec2 q=w/.34; ivec2 i=ivec2(floor(q)); vec2 c2=vec2(i)+.25+.5*vec2(h1(i+9),h1(i+19)); float r=.13+.15*h1(i+29), on=step(1.-.5*stone,h1(i+39)); vec2 d=(q-c2)*vec2(1.,1.25); float m=on*(1.-smoothstep(r*.8,r,length(d))); col=mix(col,mix(vec3(.46,.42,.36),vec3(.62,.56,.46),h1(i+49)),m*.85); n2=mix(n2,toPage(d/r)*vec2(1,1)*.9,m); }
  vec3 n=normalize(vec3(-g,1.)); vec2 t2=toPage(n2)*mix(.55,.35,steep); n=normalize(n+vec3(t2,0.)*(z<0.?.3:1.)); vec3 l=normalize(vec3(-sun,1.)); float ndl=max(0.,dot(n,l));
  float ao=0.; for(int i=0;i<8;i++){ float t=float(i)*.785+.3; vec2 d=vec2(cos(t),sin(t)); ao+=clamp((H(p+d*.35)-z)/.5,0.,1.)*.5+clamp((H(p+d*1.1)-z)/1.4,0.,1.)*.6; } ao=1.-.62*clamp(ao/7.,0.,1.);
  float lit=bankSun(p,z)*solidSun(p,z,.09)*leafSun(p,z), lip=wall*0.+smoothstep(.9,1.25,1.-wall)*0.; vec4 f0=texture(tF,inSq(p));
  float edge=clamp((z-(H(p+vec2(0.,.16))+H(p+vec2(.0,.34)))*.5)*1.6,0.,1.)*(1.-steep);   // (the rim of a bank catches the light)
  o0=vec4(clamp(col*ao*(.94+.10*n.z)*(1.+.22*edge),0.,1.),clamp(lit*smoothstep(.05,.95,ndl*1.12)*(1.+.12*edge),0.,1.)); o1=vec4(packZ(z),f0.w,0.); }`.replace('TAU_', '6.28318');

// solid shapes: trunks, limbs, roots, logs, stumps, blocks of clay
const SHAPEV = HEAD + `layout(location=0) in vec3 at; layout(location=1) in vec3 nor; layout(location=2) in vec3 skin; layout(location=3) in vec3 tint; uniform bool dark; uniform vec4 smap; out vec3 P,Nn,sk,tn;
void main(){ vec2 p=toPage(at.xy); P=vec3(p,at.z); Nn=vec3(toPage(nor.xy),nor.z); sk=skin; tn=tint; if(dark){ vec2 q=(p+sun*at.z-smap.xy)/smap.zw; gl_Position=vec4(q.x*2.-1.,1.-q.y*2.,1.-2.*(at.z+3.)/25.,1.); } else { vec2 q=vec2((p.x-sheet.x)/sheet.z,(p.y-UP*at.z-sheet.y)/sheet.w); gl_Position=vec4(q.x*2.-1.,1.-q.y*2.,near01(p.y)*2.-1.,1.); } }`;
const DARKF = `#version 300 es
precision lowp float; void main(){}`;
const SHAPEF = HEAD + GL_PACKS + LIGHT + `in vec3 P,Nn,sk,tn; layout(location=0) out vec4 o0; layout(location=1) out vec4 o1;
void main(){ vec3 n=normalize(Nn), l=normalize(vec3(-sun,1.)); int m=int(sk.x+.5); vec3 col=tn; vec4 t;
  if(m==2){ float r=length(sk.yz); col=mix(tn*1.45,tn*.62,smoothstep(.82,.98,r)); col*=.86+.22*sin(r*26.+3.*vn(sk.yz*3.+9.)); col*=1.-.35*smoothstep(.7,1.,vn(vec2(atan(sk.y,sk.z)*3.+9.,r*1.4+5.))); t=vec4(0); }
  else if(m==3){ t=pk(sk.yz/1.4,EARTH); col*=1.+.6*t.z; col*=.9+.2*vn(P.xy*4.+P.z*7.); col*=1.-.2*smoothstep(.3,.5,abs(fract(P.z*3.1+.2*vn(P.xy*2.))-.5)); }
  else { t=pk(vec2(sk.z/2.4,sk.y/2.2),BARK); col*=1.+(m==1?.62:.9)*t.z; if(m==1){ col=mix(col,col*vec3(1.16,1.12,1.04),smoothstep(.1,.9,n.z)*.7); col*=.88+.24*vn(vec2(sk.z*1.3,sk.y*9.)+4.); } }
  vec3 tU=normalize(cross(abs(n.z)<.9?vec3(0,0,1):vec3(1,0,0),n)), tV=cross(n,tU); n=normalize(n+(tU*t.y+tV*t.x)*.6); if(n.y<-.2&&false) n=-n; float ndl=max(0.,dot(n,l)), g=H(P.xy), low=clamp((P.z-g)/.7,0.,1.);
  if(m!=3) col=mix(col,mix(col,vec3(.36,.42,.20),.55),smoothstep(.45,.8,vn(P.xy*2.3+P.z)*.7+.5*n.z-.25)*.7*(m==0?1.:.45));   // (moss, where rain lies)
  float lit=bankSun(P.xy,P.z)*solidSun(P.xy,P.z,.16)*(P.z-g>5.?1.:leafSun(P.xy,P.z)); col*=.55+.45*smoothstep(0.,.8,low+.35*max(0.,n.z)); if(P.z<.1) col*=.62;
  o0=vec4(clamp(col*(.80+.26*n.z),0.,1.),clamp(lit*smoothstep(.0,.8,ndl),0.,1.)); o1=vec4(packZ(P.z),0.,0.); }`;

// a spray of leaves: a small card that always faces the eye, lit as the part of the crown it stands for
const LEAFV = HEAD + `layout(location=0) in vec2 a; layout(location=1) in vec3 at; layout(location=2) in vec3 nor; layout(location=3) in vec4 how; layout(location=4) in vec2 more; uniform bool dark; uniform vec4 smap; out vec2 q; flat out vec4 hw; flat out vec3 nn; flat out vec2 mo; out vec3 P; flat out vec2 ps; flat out float fo;
void main(){ vec2 p=toPage(at.xy), d=vec2(cos(how.x),-sin(how.x)), s=vec2(-d.y,d.x); vec2 o=(d*(a.y)+s*(a.x-.5)*(dark?1.2:1.))*how.y; q=vec2(a.x,a.y); hw=how; nn=vec3(toPage(nor.xy),nor.z); mo=more; ps=p; fo=atan(d.y,d.x);
  if(dark){ vec2 c=(p+sun*at.z+o*vec2(.9,.7)-smap.xy)/smap.zw; gl_Position=vec4(c.x*2.-1.,1.-c.y*2.,0.,1.); P=vec3(0); return; }
  float y=p.y+.10*how.y; vec2 c=vec2(p.x,p.y-UP*at.z)+o; P=vec3(c.x,y,(y-c.y)/UP); c=(c-sheet.xy)/sheet.zw; gl_Position=vec4(c.x*2.-1.,1.-c.y*2.,near01(y)*2.-1.,1.); }`;
const SPRAY = `vec4 spray(){ int k=int(hw.z+.5); int id=k&3, kind=k>>2; vec2 c=vec2(id&1,id>>1); vec2 u=(c+vec2(clamp(q.x,.01,.99),1.-clamp(q.y*.97+.02,.01,.99)))*.5; return pk(u,kind==0?BROAD:kind==1?NEEDLE:FROND); }
`;
const LEAFDARK = HEAD + GL_PACKS + `in vec2 q; flat in vec4 hw; out vec4 o; ` + SPRAY + `void main(){ if(spray().a<.4) discard; o=vec4(.5); }`;
const LEAFF = HEAD + GL_PACKS + LIGHT + `in vec2 q; flat in vec4 hw; flat in vec3 nn; flat in vec2 mo; in vec3 P; flat in vec2 ps; flat in float fo; layout(location=0) out vec4 o0; layout(location=1) out vec4 o1; uniform sampler2D tLf; uniform vec3 tones[24]; uniform bool crown; ` + SPRAY + `
void main(){ vec4 t=spray(); if(t.a<.45) discard; gl_FragDepth=gl_FragCoord.z; vec3 a,b,c; if(mo.x<-.5){ vec3 l=texture(tLf,inSq(ps)).rgb; a=l*.50; b=l*.92; c=min(vec3(1.),l*1.28+vec3(.05,.05,0.)); } else { int i=int(mo.x+.5)*3; a=tones[i]; b=tones[i+1]; c=tones[i+2]; }
  float cs=cos(fo),sn=sin(fo); vec2 s2=vec2(cs*t.x-sn*t.y,sn*t.x+cs*t.y); vec3 n=normalize(normalize(nn)+vec3(-s2*.75,.15)), l=normalize(vec3(-sun,1.)); float ndl=dot(n,l), in_=hw.w;
  float g=clamp(.42+.9*t.z+.42*(mo.y-.5)+.30*n.z-.25*in_,0.,1.); vec3 col=g<.5?mix(a,b,g*2.):mix(b,c,g*2.-1.); col*=1.-.52*in_; col*=mix(vec3(.88,.95,.92),vec3(1.10,1.02,.84),vn(ps/7.+3.));
  float z=(P.y-(P.y-UP*P.z))/UP, lit=smoothstep(-.12,.62,ndl)*(1.-.85*in_); if(!crown) lit*=bankSun(ps,P.z)*solidSun(ps,P.z,.25)*leafSun(ps,max(0.,P.z)); col*=crown?1.:.62+.38*smoothstep(.0,.55,q.y);
  o0=vec4(clamp(col,0.,1.),crown?1.:clamp(lit,0.,1.)); o1=vec4(packZ(P.z),clamp(lit,0.,1.),crown?.25+.75*smoothstep(1.,9.,P.z):.22*q.y); }`;

// where still water shows something standing above it: how far up the page that is
const MIRROR = HEAD + `in vec2 uv; out vec4 o; uniform sampler2D t1,c0,c1; float zAt(vec2 q){ vec4 c=texture(c1,q); if(texture(c0,q).a>.5) return readZ(c.xy); return readZ(texture(t1,q).xy); }
void main(){ o=vec4(0); if(readZ(texture(t1,uv).xy)>.04) return; float a=0.; for(int i=1;i<=34;i++){ float k=float(i)*float(i)*.0125; vec2 q=uv+vec2(0.,k/sheet.w); if(q.y>1.) break; float z=zAt(q); if(z>.10&&2.*UP*z>=k&&2.*UP*z<k+.5+.12*k){ float b=k; for(int j=0;j<4;j++){ float m=(a+b)*.5; float zz=zAt(uv+vec2(0.,m/sheet.w)); if(zz>.10&&2.*UP*zz>=m) b=m; else a=m; } o=vec4(b/16.,1.,0.,1.); return; } a=k; } }`;

// the picture of the moment: the kept land under the light of the hour, the water, the wind in the leaves
const LOOK = `uniform sampler2D t0,t1,c0,c1; uniform vec4 view; uniform vec4 air; uniform float time, level; uniform vec4 win[${WINS}]; uniform vec2 winY[${WINS}]; uniform int wins;   // (air: sun, cloud, wind, rain)
vec2 inSheet(vec2 p){ vec2 q=(p-sheet.xy)/sheet.zw; return vec2(q.x,1.-q.y); }
vec3 skyC(){ return mix(vec3(.60,.655,.75),vec3(.62,.67,.72),air.y)*(1.-.10*air.y)*mix(.93,1.,air.x); } vec3 sunC(){ return mix(vec3(.62,.36,.10),vec3(.54,.45,.27),smoothstep(.2,.9,air.x))*(1.-.86*smoothstep(.0,.8,air.y)); }
float cloudy(vec2 p){ return 1.-.75*smoothstep(.0,.35,air.y)*smoothstep(.62-.3*air.y,.72-.2*air.y,vn(p/19.-vec2(time*.12,time*.04))); }
float aside(vec2 at,float y){ float k=1.; for(int i=0;i<wins;i++){ if(y<winY[i].x) continue; float d=length((at-win[i].xy)/win[i].zw)+.34*(vn(at*2.3+float(i)*9.)-.5); k=min(k,1.-winY[i].y*(1.-smoothstep(.72,1.05,d))); } return k; }
vec2 blow(vec2 at,float s){ return s<.02?vec2(0.):s*air.z*vec2(.16*sin(time*1.5+at.x*.35+at.y*.2)+.05*sin(time*4.1+at.x*2.1+at.y),.05*sin(time*2.3+at.x*1.3)); }
`;
const BASE = HEAD + LOOK + `in vec2 uv; out vec4 o; uniform sampler2D tm,tF,tN; float tn(vec2 p){ return texture(tN,p/64.).x; } float streak(vec2 q,vec2 d){ return (tn(q-d*2.)+tn(q-d)+tn(q)+tn(q+d)+tn(q+d*2.))*.2; } uniform vec3 deepC,shalC,fleckC;
void main(){ vec2 at=view.xy+vec2(uv.x,1.-uv.y)*view.zw, q=inSheet(at); vec4 k1=texture(c1,q); vec2 b=blow(at,k1.w); vec2 qc=q+b/sheet.zw; vec4 lc=texture(c0,qc); k1=texture(c1,qc);
  vec4 g1=texture(t1,q); if(g1.w>.02){ vec2 q2=q+blow(at,g1.w)/sheet.zw; vec4 g2=texture(t1,q2); if(g2.w>.02){ q=q2; g1=g2; } } vec4 g=texture(t0,q); float z=readZ(g1.xy); vec3 sk=skyC(), su=sunC();
  float cl=cloudy(at); vec3 col=g.rgb*(sk+su*g.a*cl);
  if(z<level+.22&&level>.01) col*=mix(.7,1.,smoothstep(level,level+.22,z));
  if(z<level){ float d=level-z; vec2 p=vec2(at.x,at.y+UP*level), w=toScene(p); vec4 f=texture(tF,inSq(p)); vec2 fl=toPage(f.xy); if(z>-.02||f.z>.3) fl=vec2(.5,.3); float v=clamp(length(fl),0.,1.); vec2 dr=v>.01?fl/max(length(fl),1e-3):vec2(1.,0.);
    float ph=time*.22, f1=fract(ph), f2=fract(ph+.5), mxw=abs(1.-2.*f1); vec2 m1=dr*v*2.4*(f1-.5), m2=dr*v*2.4*(f2-.5); vec2 ds=dr*.85;
    float n2=mix(streak((p-m1)*4.2,ds),streak((p-m2)*4.2+17.3,ds),mxw); n2=clamp((n2-.5)*1.7+.5,0.,1.); float n1=tn((p-dr*time*.3*v)*vec2(.8,1.5)+9.), n3=tn(p*vec2(1.1,2.9)+vec2(time*.35,-time*.22)+40.);
    vec2 rip=vec2(n2-.5,n1+n3-1.)*(.35+.65*v+.5*air.z);
    vec4 bed=texture(t0,inSheet(at+rip*.10*min(1.,d))); vec3 bc=bed.rgb*(sk+su*bed.a*cl); float th=1.-exp(-d*2.1); vec3 wc=mix(shalC,deepC,smoothstep(.25,1.7,d)); wc*=(sk+su*(.35+.65*g.a)*cl)*1.02; col=mix(bc*mix(vec3(1.),shalC*1.9,.45),wc,.30+.66*th);
    // the sky on it, broken by the ripples; the bank and the trees upside down in it
    float sky=.10+.26*smoothstep(.45,.95,n1*.6+n3*.5); vec4 m=texture(tm,inSheet(at)); vec3 rf=vec3(.80,.88,.93)*(sk+su*.35); if(m.y>.3){ vec2 qr=inSheet(vec2(at.x+rip.x*.30,at.y-m.x/m.y*16.*.98+rip.y*.22)); vec4 r0=texture(t0,qr), rl=texture(c0,qr), r1=texture(c1,qr); vec3 rr=r0.rgb*(sk+su*r0.a); rr=mix(rr,rl.rgb/max(rl.a,.01)*(sk+su*r1.z),step(.5,rl.a)); rf=mix(rf,rr*.80,smoothstep(.3,.9,m.y)); sky=mix(sky,.52+.18*(n3-.5),smoothstep(.3,.9,m.y)); }
    col=mix(col,rf,sky*smoothstep(.0,.25,d));
    float gl=smoothstep(.66,.76,n2*.72+n1*.36)*(1.-air.y); col+=gl*fleckC*.34*(.3+.7*g.a)*smoothstep(.05,.3,d); col*=1.-.16*smoothstep(.62,.80,1.-n2)*th;
    float fo=tn(p*3.1+vec2(time*.25,0.)), lap=d+.05*sin(time*.9+p.x*.8+p.y*.5)+.05*(fo-.5); col=mix(col,vec3(.93,.95,.90)*(sk+su*g.a*cl),.80*smoothstep(.0,.02,d)*(1.-smoothstep(.055,.10,lap))*(.55+.45*fo));   // (a bright line where water meets land)
    if(g1.z>.3){ vec2 c=p/.62; ivec2 i=ivec2(floor(c)); vec2 e=c-vec2(i)-.5-.62*(vec2(h1(i),h1(i+7))-.5); float r=length(e)*(1.+.8*h1(i+31)), an=atan(e.y,e.x)*5.+h1(i+3)*6.; float on=step(h1(i+13),.92*smoothstep(.3,.8,g1.z))*(1.-smoothstep(.36,.40,r+.03*sin(an))); col=mix(col,mix(vec3(.34,.50,.24),vec3(.62,.76,.42),smoothstep(.05,.36,r)*.6+.4*h1(i+23))*(.86+.14*sin(an))*(sk+su*g.a*cl),on); }
    if(air.w>.05) col+=.05*air.w*(vn(p*7.+time*9.)-.5); }
  float cov=lc.a; if(cov>.003){ float y=at.y+UP*readZ(k1.xy); float k=wins>0?aside(at,y):1.; vec3 lv=lc.rgb/cov*(sk+su*k1.z*cl*1.06); col=mix(col,lv,cov*k); }
  if(air.w>.02) col*=1.-.06*air.w; vec2 vv=uv-.5; col*=1.-.20*dot(vv,vv); o=vec4(col,1.); }`;
const BLIT = `#version 300 es
precision mediump float; in vec2 uv; out vec4 o; uniform sampler2D tb; void main(){ o=vec4(texture(tb,uv).rgb,1.); }`;

// an animal's picture set into the land, and its shadow, which bends over whatever it falls on. box: where on the page (metres) and how large; cut: the piece of the sheet of pictures; me: its foot (across, down, height) and how the ground tips under it
const SPRITEV = HEAD + `in vec2 a; uniform vec4 view, box, cut, pad; uniform vec2 foot; uniform float tip; out vec2 at; out vec2 q; void main(){ vec2 b=a*.5+.5, d=mix(box.xy-pad.xy,box.xy+box.zw+pad.zw,b); q=cut.xy+b*cut.zw; vec2 p=foot+d; p.y-=tip*d.x; gl_Position=vec4((p.x-view.x)/view.z*2.-1.,1.-(p.y-view.y)/view.w*2.,0.,1.); at=p; }`;
const SPRITE = HEAD + LOOK + LIGHT.replace('uniform sampler2D tH, tLs;', 'uniform sampler2D tH, tLs, ta;') + `in vec2 at,q; out vec4 o; uniform vec4 me; uniform vec3 axis;   // (me: foot x, y, height, tip; axis: which way it stands, and its length)
void main(){ vec4 c=texture(ta,q); if(c.a<.004) discard; float hip=me.z+axis.z*.16; vec2 d=vec2(at.x-me.x,at.y-me.y+UP*hip); float u=clamp((d.x*axis.x+.35*d.y*axis.y)/(axis.x*axis.x+.35*axis.y*axis.y),-.5*axis.z,.5*axis.z); float gz=me.z+me.w*u*axis.x, y=max(me.y+u*axis.y,at.y+UP*gz)+.22+.045*axis.z;
  vec2 s=inSheet(at); float z=max(readZ(texture(t1,s).xy),level), front=at.y+UP*z-y; float k=1.-smoothstep(0.,.10,front); vec4 lf=texture(c0,s+blow(at,texture(c1,s).w)/sheet.zw), l1=texture(c1,s); float ly=at.y+UP*readZ(l1.xy); if(lf.a>.01&&ly>y) k*=1.-lf.a*(wins>0?aside(at,ly):1.);
  if(k<.01) discard; float h=(y-at.y)/UP; float sh=solidSun(vec2(at.x,y),h,.3)*bankSun(vec2(at.x,y),h)*leafSun(vec2(at.x,y),h)*cloudy(at); vec3 full=vec3(1.14,1.105,1.02), now=skyC()+sunC()*sh; c.rgb*=now/full; o=c*k; }`;
const SHADE = HEAD + LOOK + `in vec2 at,q; out vec4 o; uniform sampler2D ta; uniform vec4 me, box, cut; uniform float dark;
void main(){ vec2 s=inSheet(at); vec4 g1=texture(t1,s); float z=max(readZ(g1.xy),level), y=at.y+UP*z; if(z>me.z+me.w) discard; vec2 p=vec2(at.x,y)+sun*(z-me.z); vec2 b=(p-me.xy-box.xy)/box.zw; if(b.x<0.||b.y<0.||b.x>1.||b.y>1.) discard; float c=texture(ta,cut.xy+b*cut.zw).a; if(c<.004) discard;
  vec4 g=texture(t0,s); float lit=g.a*cloudy(at), wet=step(readZ(g1.xy),level-.03); vec3 su=sunC()*lit, f=su/(skyC()+su); o=vec4(f*min(1.,c*dark)*(1.-.45*wet)*(1.-texture(c0,s).a),1.); }`;

// ── The chip ───────────────────────────────────────────────────────────────────────────────────────────────────────────────────
type Prog = WebGLProgram; const READY = 0x91B1;
interface Kit { cv: HTMLCanvasElement; gl: WebGL2RenderingContext; p: Record<string, Prog>; ready: boolean; asked: number; quad: WebGLVertexArrayObject; corner: WebGLBuffer; fb: WebGLFramebuffer; at: Map<string, WebGLUniformLocation | null>; dressed: boolean; pics: Map<HTMLCanvasElement, { T: WebGLTexture; w: number; h: number }>; noise: Tex; base: Tex | null; bfb: WebGLFramebuffer }
interface Tex { T: WebGLTexture; w: number; h: number }
/** the land of a square, handed over */
interface Ground { L: Lay; x: number; y: number; span: number; ppm: number; n: number; tex: WebGLTexture[]; shapes?: Shapes; vao?: WebGLVertexArrayObject; lvao?: WebGLVertexArrayObject; inst?: WebGLBuffer; bufs: WebGLBuffer[]; made: number }
/** the land painted for a view */
interface Sheet { G: Ground; made: number; r: [number, number, number, number]; plan: number[]; smap: number[]; deep: number[]; ppm: number; q: number; W: number; H: number; t0: Tex; t1: Tex; c0: Tex; c1: Tex; m: Tex; h: Tex; ls: Tex; ss: Tex; all: WebGLTexture[]; packs: boolean }
let kit: Kit | null | undefined;
const SHADERS: [string, string, string][] = [['height', SCREEN, HEIGHT], ['land', SCREEN, LAND], ['shape', SHAPEV, SHAPEF], ['dark', SHAPEV, DARKF], ['leaf', LEAFV, LEAFF], ['leafdark', LEAFV, LEAFDARK], ['mirror', SCREEN, MIRROR], ['base', SCREEN, BASE], ['blit', SCREEN, BLIT], ['sprite', SPRITEV, SPRITE], ['shade', SPRITEV, SHADE]];
const named = (s: string) => s.replace(/\b(EARTH|SAND|LITTER|GREEN|BARK|BROAD|NEEDLE|FROND)\b/g, m => layer(m.toLowerCase() as Parameters<typeof layer>[0]).toFixed(1));
function start(): Kit | null { if (kit !== undefined) return kit; kit = null; try { const cv = document.createElement('canvas'), gl = cv.getContext('webgl2', { alpha: false, antialias: false, depth: false, powerPreference: 'high-performance' }); if (!gl || !gl.getExtension('EXT_color_buffer_float') && !gl.getExtension('EXT_color_buffer_half_float')) return null; gl.getExtension('KHR_parallel_shader_compile');
    const p: Record<string, Prog> = {}; for (const [k, vs, fs] of SHADERS) { const q = p[k] = gl.createProgram()!; for (const [kind, src] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]] as [number, string][]) { const s = gl.createShader(kind)!; gl.shaderSource(s, named(src)); gl.compileShader(s); gl.attachShader(q, s); } if (!/layout\(location=0\) in/.test(vs)) gl.bindAttribLocation(q, 0, 'a'); gl.linkProgram(q); }
    cv.className = 'dio-earth'; cv.addEventListener('webglcontextlost', () => { kit = null; sheets.length = 0; grounds.length = 0; });
    const corner = gl.createBuffer()!, quad = gl.createVertexArray()!; gl.bindVertexArray(quad); gl.bindBuffer(gl.ARRAY_BUFFER, corner); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1, 0, 0, 1, 0, 0, 1, 1, 1]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0); gl.bindVertexArray(null);
    kit = { cv, gl, p, ready: false, asked: performance.now(), quad, corner, fb: gl.createFramebuffer()!, bfb: gl.createFramebuffer()!, at: new Map(), dressed: false, pics: new Map(), noise: null as unknown as Tex, base: null };
    { const n = 256, k = 64, D = new Uint8Array(n * n * 4), at = (i: number, j: number) => hash(i % k, j % k, 797); for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const X = i * k / n, Y = j * k / n, a = Math.floor(X), b = Math.floor(Y), u = X - a, w = Y - b, U2 = u * u * (3 - 2 * u), V2 = w * w * (3 - 2 * w); D.fill(Math.round(255 * ((at(a, b) * (1 - U2) + at(a + 1, b) * U2) * (1 - V2) + (at(a, b + 1) * (1 - U2) + at(a + 1, b + 1) * U2) * V2)), (j * n + i) * 4, (j * n + i) * 4 + 4); } kit.noise = tex(kit, n, n, 'c', true, D); for (const w of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, w, gl.REPEAT); } } catch (e) { console.warn('solid land could not start; the scene is drawn the plain way', e); kit = null; } return kit; }
function ready(K: Kit, wait: boolean): boolean { if (K.ready) return true; const { gl } = K, all = Object.entries(K.p); if (!wait) { if (gl.getExtension('KHR_parallel_shader_compile')) { if (!all.every(([, p]) => gl.getProgramParameter(p, READY))) return false; } else if (performance.now() - K.asked < 400) return false; }
  for (const [k, p] of all) { if (!gl.getProgramParameter(p, gl.LINK_STATUS)) { console.warn('solid land could not start (' + k + '); the scene is drawn the plain way', gl.getProgramInfoLog(p), ...(gl.getAttachedShaders(p) || []).map(s => gl.getShaderInfoLog(s))); kit = null; return false; } packsFor(gl, p); } return K.ready = true; }
const U = (K: Kit, k: string, n: string) => { const key = k + ' ' + n; let u = K.at.get(key); if (u === undefined) K.at.set(key, u = K.gl.getUniformLocation(K.p[k], n)); return u; };
const f = (K: Kit, k: string, n: string, ...v: number[]) => { const u = U(K, k, n); if (u) (K.gl as unknown as Record<string, (u: WebGLUniformLocation, ...v: number[]) => void>)['uniform' + v.length + 'f'](u, ...v); };
const tie = (K: Kit, k: string, list: [string, WebGLTexture][]) => list.forEach(([n, T], i) => { const { gl } = K, u = U(K, k, n), w = i < 7 ? i : i + 1; if (!u) return; gl.activeTexture(gl.TEXTURE0 + w); gl.bindTexture(gl.TEXTURE_2D, T); gl.uniform1i(u, w); });   // (unit 7 is the packs')
function tex(K: Kit, w: number, h: number, kind: 'c' | 'f' | 'r' | 'd', soft = true, data?: ArrayBufferView): Tex { const { gl } = K, T = gl.createTexture()!; gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, T); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
  const [a, b, c] = kind === 'c' ? [gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE] : kind === 'f' ? [gl.RGBA16F, gl.RGBA, gl.FLOAT] : kind === 'r' ? [gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE] : [gl.DEPTH_COMPONENT24, gl.DEPTH_COMPONENT, gl.UNSIGNED_INT]; gl.texImage2D(gl.TEXTURE_2D, 0, a, w, h, 0, b, c, (data || null) as ArrayBufferView | null);
  for (const q of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, q, gl.CLAMP_TO_EDGE); for (const q of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, q, soft && kind !== 'd' ? gl.LINEAR : gl.NEAREST); return { T, w, h }; }

// ── The land of a square: from the helper beside the page, or worked out on the spot for a picture that must be whole ──────────
const grounds: Ground[] = [], sheets: Sheet[] = []; let helper: Worker | null | undefined, told: unknown = null, asked: { id: number; L: Lay; x: number; y: number; span: number; ppm: number } | null = null, came: { id: number; land?: SolidSquare; shapes?: Shapes }[] = [], serial = 0;
function give(K: Kit, G: Ground, land?: SolidSquare, shapes?: Shapes) { const { gl } = K; G.made++;
  if (land) { G.tex.forEach(T => gl.deleteTexture(T)); G.n = land.n; G.tex = [tex(K, land.n, land.n, 'f', true, land.r).T, tex(K, land.n, land.n, 'f', true, land.f).T, tex(K, land.n, land.n, 'c', true, land.c).T, tex(K, land.n, land.n, 'c', true, land.k).T, tex(K, land.n, land.n, 'c', true, land.lf).T]; }
  if (shapes) { G.shapes = shapes; const vao = G.vao = gl.createVertexArray()!; gl.bindVertexArray(vao); const vb = gl.createBuffer()!, ib = gl.createBuffer()!, lb = G.inst = gl.createBuffer()!; G.bufs.push(vb, ib, lb); gl.bindBuffer(gl.ARRAY_BUFFER, vb); gl.bufferData(gl.ARRAY_BUFFER, shapes.v, gl.STATIC_DRAW); for (let i = 0; i < 4; i++) { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, 3, gl.FLOAT, false, 48, i * 12); } gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, shapes.i, gl.STATIC_DRAW);
    const l = G.lvao = gl.createVertexArray()!; gl.bindVertexArray(l); gl.bindBuffer(gl.ARRAY_BUFFER, K.corner); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 32); gl.bindBuffer(gl.ARRAY_BUFFER, lb); gl.bufferData(gl.ARRAY_BUFFER, shapes.leaves, gl.STATIC_DRAW); for (let i = 1; i < 5; i++) { gl.enableVertexAttribArray(i); gl.vertexAttribDivisor(i, 1); } gl.bindVertexArray(null); shapes.v = new Float32Array(0); shapes.leaves = new Float32Array(0); shapes.i = new Uint32Array([shapes.i.length]); } }
const dropG = (K: Kit, G: Ground) => { const { gl } = K; G.tex.forEach(T => gl.deleteTexture(T)); G.bufs.forEach(b => gl.deleteBuffer(b)); if (G.vao) gl.deleteVertexArray(G.vao); if (G.lvao) gl.deleteVertexArray(G.lvao); }, dropS = (K: Kit, S: Sheet) => S.all.forEach(T => K.gl.deleteTexture(T));
/** the middle of a view on the turned plan, and the square of the scene it needs: what stands below the picture may still reach up into it */
const midOf = (v: View): [number, number] => { const c = Math.cos(v.rot), s = Math.sin(v.rot); return [v.cx * c + v.cy * s, v.cx * s - v.cy * c]; };
const DOWN = 16, need = (v: View) => { const w = v.w / v.ppm, h = v.h / v.ppm, [mu, mv] = midOf(v), c = Math.cos(v.rot), s = Math.sin(v.rot), V = mv + DOWN / 2; return { x: mu * c + V * s, y: mu * s - V * c, r: Math.max(w, h + DOWN) / 2 * (Math.abs(c) + Math.abs(s)) + 3 }; };
const holds = (G: { L: Lay; x: number; y: number; span: number; ppm: number }, L: Lay, v: View, k = 1) => { const q = need(v), r = Math.max(v.w, v.h) / v.ppm / 2 * k; void r; return G.L === L && q.x - q.r >= G.x - 1e-6 - (k > 1 ? 0 : 6) && q.y - q.r >= G.y - (k > 1 ? 0 : 6) && q.x + q.r <= G.x + G.span + (k > 1 ? 0 : 6) && q.y + q.r <= G.y + G.span + (k > 1 ? 0 : 6) && v.ppm / G.ppm < 1.9 && v.ppm / G.ppm > 0.5; };
const squareFor = (v: View, k: number) => { const q = need(v), span = q.r * 2 * k; return { x: q.x - span / 2, y: q.y - span / 2, span }; };
/** begin before the picture is asked for: its painters are made ready and its helper woken */
export function solidSoon() { start(); if (helper === undefined && kit) try { helper = new Worker(new URL('./solid.worker.ts', import.meta.url), { type: 'module' }); helper.onmessage = (e: MessageEvent) => { came.push(e.data); }; helper.onerror = () => { helper?.terminate(); helper = null; asked = null; }; } catch { helper = null; } }
function groundFor(K: Kit, L: Lay, v: View, now: boolean): Ground | null { const best = (l: Ground[]) => l.sort((a, b) => b.made - a.made)[0]; const has = grounds.filter(G => holds(G, L, v)), whole = has.find(G => G.shapes && G.n === N);
  if (now) { if (whole) return whole; const q = squareFor(v, 1.02), G: Ground = { L, ...q, ppm: v.ppm, n: 0, tex: [], bufs: [], made: 0 }; give(K, G, solidSquare(L, q.x, q.y, q.span, N), solidShapes(L, [q.x, q.y, q.span], v.ppm)); keepG(K, G); return G; }
  for (const c of came.splice(0)) if (asked?.id === c.id) { let G = grounds.find(q => q.L === asked!.L && q.x === asked!.x && q.y === asked!.y && q.span === asked!.span); if (!G) keepG(K, G = { L: asked.L, x: asked.x, y: asked.y, span: asked.span, ppm: asked.ppm, n: 0, tex: [], bufs: [], made: 0 }); give(K, G, c.land, c.shapes); if (c.shapes) asked = null; }
  if (!grounds.some(G => G.shapes && holds(G, L, v, 1.01)) && !(asked && holds(asked, L, v, 1.01))) { solidSoon(); const q = squareFor(v, 1.3); asked = { id: ++serial, L, ...q, ppm: v.ppm }; if (helper) { if (told !== L.scene) { helper.postMessage({ scene: L.scene }); told = L.scene; } helper.postMessage({ id: asked.id, ...q, n: N, ppm: v.ppm }); } else { came.push({ id: asked.id, land: solidSquare(L, q.x, q.y, q.span, N) }, { id: asked.id, shapes: solidShapes(L, [q.x, q.y, q.span], v.ppm) }); } }
  return whole || best(has) || grounds.find(G => G.L === L) || null; }
function keepG(K: Kit, G: Ground) { grounds.unshift(G); while (grounds.length > 2) { const q = grounds.pop()!; for (let i = sheets.length - 1; i >= 0; i--) if (sheets[i].G === q) dropS(K, sheets.splice(i, 1)[0]); dropG(K, q); } }

// ── The land painted for a view, once ──────────────────────────────────────────────────────────────────────────────────────────
const v3 = (h: string): [number, number, number] => { const c = rgb(h); return [c[0] / 255, c[1] / 255, c[2] / 255]; };
function sheetOf(K: Kit, G: Ground, v: View, q: number, out: number): Sheet { const { gl } = K, L = G.L, P = palOf(L), [mu, mv] = midOf(v), wide = v.w / v.ppm + 2 * out / v.ppm, high = v.h / v.ppm + 2 * out / v.ppm, r: Sheet['r'] = [mu - wide / 2, mv - high / 2, wide, high], W = Math.round(wide * v.ppm * q), H = Math.round(high * v.ppm * q), cr = Math.cos(v.rot), sr = Math.sin(v.rot), sun = [L.sun[0] * cr + L.sun[1] * sr, L.sun[0] * sr - L.sun[1] * cr], tall = L.scene.solid_land!.plain_m + 2.6;
  const plan = [r[0] - 1.5, r[1] + UP * LOW - 1, wide + 3, high + UP * (tall - LOW) + 2], smap = [r[0] - 5, r[1] - 6, wide + 10, high + 14], deep = [r[1] - 6, high + UP * 22 + 14], hk = Math.min(0.85 * q, 1400 / (plan[2] * v.ppm), 2200 / (plan[3] * v.ppm)), sk = Math.min(0.9 * Math.min(q, 1.5), 1500 / (smap[3] * v.ppm));
  const h = tex(K, Math.ceil(plan[2] * v.ppm * hk), Math.ceil(plan[3] * v.ppm * hk), 'f'), t0 = tex(K, W, H, 'c'), t1 = tex(K, W, H, 'c', false), c0 = tex(K, W, H, 'c'), c1 = tex(K, W, H, 'c', false), m = tex(K, W >> 1, H >> 1, 'c'), d = tex(K, W, H, 'd'), ss = tex(K, Math.ceil(smap[2] * v.ppm * sk), Math.ceil(smap[3] * v.ppm * sk), 'd'), ls = tex(K, Math.ceil(ss.w / 1.6), Math.ceil(ss.h / 1.6), 'c');
  const S: Sheet = { G, made: G.made, r, plan, smap, deep, ppm: v.ppm, q, W, H, t0, t1, c0, c1, m, h, ls, ss, all: [h, t0, t1, c0, c1, m, d, ss, ls].map(x => x.T), packs: K.dressed };
  const use = (k: string) => { gl.useProgram(K.p[k]); f(K, k, 'sheet', ...r); f(K, k, 'plan', ...plan); f(K, k, 'smap', ...smap); f(K, k, 'sq', G.x, G.y, G.span); f(K, k, 'rot', cr, sr); f(K, k, 'sun', sun[0], sun[1]); f(K, k, 'deepV', deep[0], deep[1]); }, full = () => { gl.bindVertexArray(K.quad); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); };
  const on = (cs: Tex[], z: Tex | null) => { gl.bindFramebuffer(gl.FRAMEBUFFER, K.fb); for (let i = 0; i < 2; i++) gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0 + i, gl.TEXTURE_2D, cs[i]?.T || null, 0); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, z?.T || null, 0); gl.drawBuffers(cs.length ? cs.map((_, i) => gl.COLOR_ATTACHMENT0 + i) : [gl.NONE]); const s = cs[0] || z!; gl.viewport(0, 0, s.w, s.h); };
  // (every texture is let go of before anything is painted into it)
  for (let i = 0; i < 16; i++) if (i !== 7) { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, null); } gl.disable(gl.BLEND); gl.disable(gl.CULL_FACE); gl.disable(gl.DEPTH_TEST); gl.colorMask(true, true, true, true);
  use('height'); on([h], null); tie(K, 'height', [['tR', G.tex[0]]]); full();
  const list = (low: boolean, k: string) => { const Q = G.shapes!; gl.bindVertexArray(G.lvao!); gl.bindBuffer(gl.ARRAY_BUFFER, G.inst!); let a = -1, n = 0; const draw = () => { if (!n) return; for (const [i, s, o] of [[1, 3, 0], [2, 3, 12], [3, 4, 24], [4, 2, 40]]) gl.vertexAttribPointer(i, s, gl.FLOAT, false, 48, a * 48 + o); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, n); }; for (const c of Q.crowns) { if (c[2] < 1.2 !== low) continue; if (a >= 0 && a + n === c[4]) n += c[5]; else { draw(); a = c[4]; n = c[5]; } } draw(); void k; };
  const setLeaf = (k: string) => { const u = U(K, k, 'tones'); if (u) { const T = new Float32Array(72); G.shapes!.tones.slice(0, 8).forEach((q, i) => T.set(q, i * 9)); gl.uniform3fv(u, T); } };
  // the shadows: of what is solid, and of leaves
  gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL); gl.depthMask(true); on([], ss); gl.clearDepth(1); gl.clear(gl.DEPTH_BUFFER_BIT); if (G.shapes) { use('dark'); gl.uniform1i(U(K, 'dark', 'dark'), 1); gl.bindVertexArray(G.vao!); gl.drawElements(gl.TRIANGLES, G.shapes.i[0], gl.UNSIGNED_INT, 0); }
  gl.disable(gl.DEPTH_TEST); on([ls], null); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); if (G.shapes) { gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); use('leafdark'); gl.uniform1i(U(K, 'leafdark', 'dark'), 1); list(false, 'leafdark'); gl.disable(gl.BLEND); }
  // the ground, what is solid, what grows low; then the crowns by themselves
  gl.enable(gl.DEPTH_TEST); on([t0, t1], d); gl.clear(gl.DEPTH_BUFFER_BIT | gl.COLOR_BUFFER_BIT); const light: [string, WebGLTexture][] = [['tH', h.T], ['tSs', ss.T], ['tLs', ls.T]];
  use('land'); tie(K, 'land', [...light, ['tF', G.tex[1]], ['tC', G.tex[2]], ['tK', G.tex[3]], ['tLf', G.tex[4]]]); f(K, 'land', 'highest', tall); const own = L.scene.solid_land as unknown as { colours?: Record<string, string> }, C = { clay: '#7b8069', sand: '#a98c60', soil: '#4a3b2a', wet: '#4d4737', mud: '#5b6148', ...(own.colours || {}) }; for (const [k, n] of [['clay', 'clayC'], ['sand', 'sandC'], ['soil', 'soilC'], ['wet', 'wetC'], ['mud', 'mudC']] as const) f(K, 'land', n, ...v3(C[k])); f(K, 'land', 'grassB', ...v3(P.green2)); full();
  if (G.shapes) { use('shape'); gl.uniform1i(U(K, 'shape', 'dark'), 0); tie(K, 'shape', light); gl.bindVertexArray(G.vao!); gl.drawElements(gl.TRIANGLES, G.shapes.i[0], gl.UNSIGNED_INT, 0);
    use('leaf'); gl.uniform1i(U(K, 'leaf', 'dark'), 0); gl.uniform1i(U(K, 'leaf', 'crown'), 0); setLeaf('leaf'); tie(K, 'leaf', [...light, ['tLf', G.tex[4]]]); list(true, 'leaf'); }
  on([c0, c1], d); gl.clear(gl.COLOR_BUFFER_BIT); if (G.shapes) { gl.uniform1i(U(K, 'leaf', 'crown'), 1); list(false, 'leaf'); }
  gl.disable(gl.DEPTH_TEST); for (let i = 0; i < 16; i++) if (i !== 7) { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, null); } on([m], null); use('mirror'); tie(K, 'mirror', [['t1', t1.T], ['c0', c0.T], ['c1', c1.T]]); full(); gl.bindVertexArray(null); gl.bindFramebuffer(gl.FRAMEBUFFER, null); return S; }

// ── A picture ──────────────────────────────────────────────────────────────────────────────────────────────────────────────────
export const solidRan = { on: false, sheets: 0, hidden: 0 };   // (for the checks: whether the last picture was solid, how many times land was painted, how many animals crowns stand aside for)
let restless = 0, lastPpm = 0, baseAt = -1e9, baseKey = '', bodies = new Map<string, { cv: HTMLCanvasElement; ppm: number; dpr: number; whole: boolean }>();
const sm = (a: number, b: number, x: number) => { const u = Math.max(0, Math.min(1, (x - a) / (b - a))); return u * u * (3 - 2 * u); };
/** the whole picture of a solid scene, in place of draw.ts paint; null when this device cannot, and the plain way is taken */
export function paintSolid(c2: HTMLCanvasElement, L: Lay, W: Walk[], v: View, t: number, o: Opts): boolean | null { const K = start(), A = L.solid!; if (!K || K.gl.isContextLost()) return null; const live = !o.all && o.under, c = c2.getContext('2d')!; c.setTransform(v.dpr, 0, 0, v.dpr, 0, 0); c.globalAlpha = 1; if (live) c.clearRect(0, 0, v.w, v.h);
  if (live) solidSoon(); if (!ready(K, !live)) return kit ? false : null; const { gl, cv } = K, M = mood(L, t), cr = Math.cos(v.rot), sr = Math.sin(v.rot), now = performance.now(), sun: [number, number] = [L.sun[0] * cr + L.sun[1] * sr, L.sun[0] * sr - L.sun[1] * cr], page = (x: number, y: number): [number, number] => [x * cr + y * sr, x * sr - y * cr], [mu, mv] = midOf(v), left = mu - v.w / 2 / v.ppm, top = mv - v.h / 2 / v.ppm;
  const packs = packsOn(gl, !live); if (packs && !K.dressed) K.dressed = true; if (v.ppm !== lastPpm) { lastPpm = v.ppm; restless = now; }
  const flood = (M?.flood || 0) * 0.36, G = groundFor(K, L, v, !live); let done = !!G && !!G.shapes && G.n === N && K.dressed;
  // the animals: posed, and painted by their own painter (bodies.ts)
  const figs = W.flatMap(w => { const p = pose(w, t); if ((p.deep || 0) > 0.98) return []; const [x, y] = page(p.x, p.y), flier = w.c.zone === 'air', z = flier ? 0 : Math.max(flood, A.z(p.x, p.y)), sx = (x - left) * v.ppm, sy = (y - UP * z - top) * v.ppm, room = (1.6 * w.c.len_m + 1.6 * (p.alt || 0)) * v.ppm + 40; if (sx < -room || sx > v.w + room || sy < -room || sy > v.h + room) return []; const plan = planOf(w.c as { plan?: string; zone: string }), wet = L.at(p.x, p.y).k === 'water', walks = plan.kind === 'walk' || plan.kind === 'wade' && inTheRound(w.c.name), wade = walks && !p.dead ? Math.max(0, z - A.z(p.x, p.y)) : 0;
    const F: Fig = { c, ppm: v.ppm, sx, sy, len: w.c.len_m, h: p.h - v.rot, phase: p.phase, gait: p.gait || 0, alt: p.alt, wet, seed: w.i * 7 + w.k, t, sun, dpr: v.dpr, tone: w.c.tone, load: w.c.load, child: w.c.child, hurt: p.hurt, hit: p.hit, jolt: p.jolt, deep: p.deep ?? w.c.deep, gape: p.gape, croc: w.c.croc, stir: p.stir, body: p.body?.map(q => { const [a, b] = page(q[0], q[1]); return [(a - left) * v.ppm, (b - top) * v.ppm, q[2] || 0, q[3] ?? 1, q[4] || 0]; }), wade, ford: Math.min(1.2, wade / (0.075 * w.c.len_m)) }; return [{ w, p, plan, f: F, x, y, z }]; });
  const lying: (Lying & { k: unknown; u: number; w: number; z: number })[] = []; for (const a of figs) if (a.p.dead) lying.push({ k: a, u: a.x, w: a.y, z: a.z, name: a.w.c.name, S: a.f.len * a.f.ppm, x: a.f.sx, y: a.f.sy, dir: Math.cos(a.f.h) < 0 ? -1 : 1, old: a.p.dead.old, fall: a.p.dead.fall, h: Math.atan2(-Math.sin(a.f.h) / 0.75, Math.cos(a.f.h)), sun });
  for (const b of L.carcasses) { const [x, y] = page(b.at[0], b.at[1]), z = Math.max(0, A.z(b.at[0], b.at[1])), S = b.len_m * v.ppm, sx = (x - left) * v.ppm, sy = (y - UP * z - top) * v.ppm; if (sx > -S && sx < v.w + S && sy > -S && sy < v.h + S) lying.push({ k: b, u: x, w: y, z, name: b.of, S, x: sx, y: sy, dir: b.dir === -1 ? -1 : 1, old: b.old, fall: 1, sun }); }
  const lain = (d: (typeof lying)[number]) => { const q = bodies.get(d.name + (d.k as { at?: number[] }).at); return !!live && !!q && q.whole && q.ppm === v.ppm && q.dpr === v.dpr; };
  if (!solids(figs, t, v.rot, v, !live, false, lying.filter(d => !lain(d)))) done = false;
  if (!G || !G.tex.length) { solidRan.on = true; return false; }
  // the land for this view: the one there is, or a new one when the view has left it, the zoom has come to rest, or more of the land has come
  const q = Math.min(2, v.dpr) * (live ? sharp() : 1), out = live ? 72 : 0, w = v.w / v.ppm, h = v.h / v.ppm, covers = (S: Sheet) => S.G.L === L && S.r[0] <= left + 1e-3 && S.r[1] <= top + 1e-3 && S.r[0] + S.r[2] >= left + w - 1e-3 && S.r[1] + S.r[3] >= top + h - 1e-3, right = (S: Sheet) => S.G === G && S.made === G.made && Math.abs(S.ppm / v.ppm - 1) < 0.004 && Math.abs(S.q - q) < 0.01 && S.packs === K.dressed && covers(S);
  let S = sheets.find(right) || null; if (!S) { const near = live && sheets.find(s => covers(s) && s.ppm / v.ppm < 1.7 && s.ppm / v.ppm > 0.6), wait = near && (now - restless < 240); if (wait) { S = near; done = false; } else { S = sheetOf(K, G, v, q, out); solidRan.sheets++; sheets.unshift(S); while (sheets.length > 2) dropS(K, sheets.pop()!); baseAt = -1e9; } } S = S!;
  // crowns stand aside for an animal that walks behind them
  const wins: number[][] = []; if (G.shapes) for (const a of figs) { if (a.plan.kind === 'fly' || a.f.len < 3 && o.picked !== a.w.c.name) continue; const by = a.y - UP * (a.z + 0.17 * a.f.len); let k = 0; for (const [x, y, tall, wide] of G.shapes.crowns) { if (tall < 1.8) continue; const [tx, ty] = page(x, y); if (ty < a.y || Math.abs(tx - a.x) > wide + a.f.len || ty - a.y > tall + wide) continue; const r = wide / 2, d = Math.hypot(tx - a.x, (ty - UP * (Math.max(0, A.z(x, y)) + tall - r * 0.8) - by)); k = Math.max(k, 1 - sm(r * 0.75, r + 0.3 * a.f.len, d)); } if (k > 0.02) wins.push([a.x, by, 0.34 * a.f.len + 1, 0.27 * a.f.len + 1, a.y, 0.9 * k]); } wins.sort((a, b) => b[2] * b[5] - a[2] * a[5]); wins.length = Math.min(WINS, wins.length); solidRan.hidden = wins.length;
  const air = [M ? M.sun : 1, M ? Math.min(1, M.cloud + 0.4 * M.rain) : 0, M ? 0.25 + M.wind : 0.3, M ? M.rain : 0], bw = Math.round(v.w * q), bh = Math.round(v.h * q), view = [left, top, w, h];
  const use = (k: string) => { gl.useProgram(K.p[k]); f(K, k, 'sheet', ...S!.r); f(K, k, 'plan', ...S!.plan); f(K, k, 'smap', ...S!.smap); f(K, k, 'sq', S!.G.x, S!.G.y, S!.G.span); f(K, k, 'rot', cr, sr); f(K, k, 'sun', sun[0], sun[1]); f(K, k, 'deepV', S!.deep[0], S!.deep[1]); f(K, k, 'view', ...view); f(K, k, 'air', ...air); f(K, k, 'time', t); f(K, k, 'level', flood); gl.uniform1i(U(K, k, 'wins'), wins.length); wins.forEach((n, i) => { f(K, k, `win[${i}]`, n[0], n[1], n[2], n[3]); f(K, k, `winY[${i}]`, n[4], n[5]); }); };
  const kept: [string, WebGLTexture][] = [['t0', S.t0.T], ['t1', S.t1.T], ['c0', S.c0.T], ['c1', S.c1.T]]; gl.disable(gl.DEPTH_TEST); gl.disable(gl.BLEND);
  // land, water, leaves: a dozen times a second is enough for them, unless the view moves
  const key = view.join() + bw + bh; if (!live || key !== baseKey || now - baseAt >= 78 / sharp()) { if (!K.base || K.base.w !== bw || K.base.h !== bh) { if (K.base) gl.deleteTexture(K.base.T); K.base = tex(K, bw, bh, 'c'); } gl.bindFramebuffer(gl.FRAMEBUFFER, K.bfb); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, K.base.T, 0); gl.viewport(0, 0, bw, bh); use('base'); tie(K, 'base', [...kept, ['tm', S.m.T], ['tF', S.G.tex[1]], ['tN', K.noise.T]]); const P = palOf(L), own = (L.scene.solid_land as unknown as { colours?: Record<string, string> }).colours || {}; f(K, 'base', 'deepC', ...v3(own.deep || P.deep)); f(K, 'base', 'shalC', ...v3(own.shallow || P.shallow)); f(K, 'base', 'fleckC', ...v3(P.fleck)); gl.bindVertexArray(K.quad); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); baseAt = now; baseKey = key; }
  if (cv.width !== bw || cv.height !== bh) { cv.width = bw; cv.height = bh; } gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, bw, bh); gl.useProgram(K.p.blit); tie(K, 'blit', [['tb', K.base!.T]]); gl.bindVertexArray(K.quad); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  // the animals' pictures go over to the chip, each sheet of them once
  const sent = new Set<HTMLCanvasElement>(), send = (cv: HTMLCanvasElement) => { let T = K.pics.get(cv); gl.activeTexture(gl.TEXTURE0 + 8); if (sent.has(cv)) { gl.bindTexture(gl.TEXTURE_2D, T!.T); return T!.T; } sent.add(cv); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true); if (T && T.w === cv.width && T.h === cv.height) { gl.bindTexture(gl.TEXTURE_2D, T.T); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, gl.RGBA, gl.UNSIGNED_BYTE, cv); } else { if (T) gl.deleteTexture(T.T); T = tex(K, 1, 1, 'c'); T.w = cv.width; T.h = cv.height; gl.activeTexture(gl.TEXTURE0 + 8); gl.bindTexture(gl.TEXTURE_2D, T.T); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, cv); K.pics.set(cv, T); } gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); return T.T; };
  interface Put { q: Spot; x: number; y: number; z: number; h: number; len: number; tip: number; dark: number; high: number; flat?: boolean } const puts: Put[] = [];
  for (const a of figs) if (a.f.solid && !a.p.dead && a.plan.kind !== 'fly') { const dx = Math.cos(a.p.h), dy = Math.sin(a.p.h), e = 0.3 * a.f.len, near = Math.abs(Math.cos(a.f.h)), tip = a.f.wade ? 0 : (Math.max(flood, A.z(a.p.x + dx * e, a.p.y + dy * e)) - Math.max(flood, A.z(a.p.x - dx * e, a.p.y - dy * e))) / (2 * e); puts.push({ q: a.f.solid, x: a.x, y: a.y, z: a.z, h: a.f.h, len: a.f.len, tip: Math.max(-0.5, Math.min(0.5, tip)) * sm(0.25, 0.7, near), dark: a.f.ford ? 0.35 : 0.98, high: 0.1 * a.f.len }); }
  for (const d of lying) { const own = (d.k as { at?: number[] }).at, id = d.name + own, s = drawnAs(d.name); if (!s) continue; const r = Math.ceil(d.S * 0.95), hi = Math.ceil(d.S * 0.8); let B = own && bodies.get(id); if (!B || !lain(d)) { if (inTheRound(d.name) && canPaint() && !d.spot) { done = false; continue; } B = B || { cv: document.createElement('canvas'), ppm: 0, dpr: 0, whole: false }; B.cv.width = Math.ceil(2 * r * v.dpr); B.cv.height = Math.ceil(2 * hi * v.dpr); const g = B.cv.getContext('2d')!; g.setTransform(v.dpr, 0, 0, v.dpr, 0, 0); carcass(g, s, r, hi, d.S, { k: own ? 1 : (d.k as { p: Pose }).p.dead!.k, old: d.old, fall: own ? undefined : d.fall, dir: d.dir, solid: d.spot }); B.ppm = v.ppm; B.dpr = v.dpr; B.whole = K.dressed; if (own) bodies.set(id, B); }
    puts.push({ q: { cv: B.cv, body: [0, 0, B.cv.width, B.cv.height, -r, -hi, 2 * r, 2 * hi], shade: d.spot?.shade || [0, 0, 0, 0, 0, 0, 0, 0], k: 1 }, x: d.u, y: d.w, z: d.z, h: 0, len: d.S / v.ppm, tip: 0, dark: 0.98, high: 0.4, flat: true }); if (d.spot && d.spot.shade[2]) puts.push({ q: { ...d.spot, body: [0, 0, 0, 0, 0, 0, 0, 0] }, x: d.u, y: d.w, z: d.z, h: 0, len: d.S / v.ppm, tip: 0, dark: 0.98, high: 0.4 }); }
  for (const a of puts) send(a.q.cv);   // (all of them first: a new one is made on the first texture unit, which the land needs after this)
  gl.enable(gl.BLEND); use('shade'); tie(K, 'shade', kept); gl.uniform1i(U(K, 'shade', 'ta'), 8); gl.blendFunc(gl.ZERO, gl.ONE_MINUS_SRC_COLOR); const M2 = 1 / v.ppm;
  for (const a of puts) { const [x, y, w2, h2, X, Y, WW, HH] = a.q.shade; if (!w2 || a.flat) continue; send(a.q.cv); const T = a.q.cv; f(K, 'shade', 'me', a.x, a.y, a.z, a.high); f(K, 'shade', 'dark', a.dark); f(K, 'shade', 'cut', x / T.width, y / T.height, w2 / T.width, h2 / T.height); f(K, 'shade', 'tip', 0); f(K, 'shade', 'box', X * M2, Y * M2, WW * M2, HH * M2); f(K, 'shade', 'foot', a.x, a.y - UP * a.z);
    // (the paper it is drawn on is larger than the shadow: ground that lies lower takes it further off, down the page; higher ground, up it)
    f(K, 'shade', 'pad', 2.5, 2, 2.5, 3.5); gl.bindVertexArray(K.quad); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); }
  gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); use('sprite'); tie(K, 'sprite', [...kept, ['tH', S.h.T], ['tSs', S.ss.T], ['tLs', S.ls.T]]); gl.uniform1i(U(K, 'sprite', 'ta'), 8); puts.sort((a, b) => a.y - b.y);
  for (const a of puts) { const [x, y, w2, h2, X, Y, WW, HH] = a.q.body; if (!w2) continue; send(a.q.cv); const T = a.q.cv; f(K, 'sprite', 'me', a.x, a.y, a.z, a.tip / Math.max(0.3, Math.abs(Math.cos(a.h)))); f(K, 'sprite', 'axis', Math.cos(a.h), Math.sin(a.h) || 1e-3, a.len); f(K, 'sprite', 'cut', x / T.width, y / T.height, w2 / T.width, h2 / T.height); f(K, 'sprite', 'box', X * M2, Y * M2, WW * M2, HH * M2); f(K, 'sprite', 'foot', a.x, a.y - UP * a.z); f(K, 'sprite', 'tip', UP * a.tip * Math.sign(Math.cos(a.h) || 1)); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); }
  gl.disable(gl.BLEND); gl.bindVertexArray(null); for (const [cv, T] of K.pics) if (!sent.has(cv) && !cv.isConnected) { gl.deleteTexture(T.T); K.pics.delete(cv); }
  if (live) { const host = live.land; if (cv.parentNode !== host) host.prepend(cv); cv.style.width = v.w + 'px'; cv.style.height = v.h + 'px'; cv.style.transform = ''; for (const e of [live.gold, live.grey]) if (e.style.opacity !== '0') e.style.opacity = '0'; } else c.drawImage(cv, 0, 0, v.w, v.h);
  // over it all, on the clear page: rings where legs stand in water, small things with no body of their own, dust, fliers, rain and mist, the ring round the chosen one, names
  const P = (x: number, y: number): [number, number] => { const [a, b] = page(x, y); return [(a - left) * v.ppm, (b - UP * Math.max(flood, A.z(x, y)) - top) * v.ppm]; }, PAL = palOf(L); if ((M?.rain || 0) > 0.05) onGround(c, L, v, (x, y) => { const [a, b] = page(x, y); return [(a - left) * v.ppm, (b - top) * v.ppm]; }, { ...M!, wind: 0, flood: 0 }, t, true); void P;
  for (const a of figs) if (a.plan.kind !== 'fly' && !a.f.solid && !a.p.dead && !(live && inTheRound(a.w.c.name) && canPaint())) { shadow(a.plan, a.f); figure(a.plan, a.f); }
  for (const a of figs) { const p = a.p, B = a.f.len * v.ppm, k = Math.max(p.hit || 0, (p.jolt || 0) * 0.8, p.gait ? (p.run || 0) * 0.7 : 0); if (k < 0.05 || B < 14 || a.f.wade || a.plan.kind !== 'walk') continue; const dir = Math.cos(a.f.h) < 0 ? -1 : 1; for (let i = 0; i < 9; i++) { const u = (t * 1.7 + hash(a.f.seed, i, 351)) % 1; c.fillStyle = i % 2 ? PAL.sand2 : PAL.sand1; c.globalAlpha = 0.5 * Math.min(1, k * 1.3) * (1 - u) * Math.min(1, u * 6); c.beginPath(); c.ellipse(a.f.sx + dir * B * (-0.12 - 0.5 * u - 0.2 * hash(a.f.seed, i, 353)), a.f.sy - B * (0.015 + 0.09 * u * (0.5 + hash(a.f.seed, i, 355))), B * (0.035 + 0.085 * u), B * (0.025 + 0.055 * u), 0, 0, TAU); c.fill(); } c.globalAlpha = 1; }
  for (const a of figs) if (a.plan.kind === 'fly') { shadow(a.plan, a.f); figure(a.plan, a.f); }
  overAll(c, L, v, (x, y) => { const [a, b] = page(x, y); return [(a - left) * v.ppm, (b - top) * v.ppm]; }, M, t, true, true);
  for (const a of figs) { const [x, y, r] = spot(a.plan, a.w.c.len_m, v.ppm, a.f.sx, a.f.sy, a.p.alt, a.f.cut); if (o.picked === a.w.c.name) { c.strokeStyle = ACCENT; c.lineWidth = 2; c.beginPath(); c.ellipse(x, y, r + 7, Math.max(14, r * 0.62 + 7), 0, 0, TAU); c.stroke(); }
    if (o.names && a.w.k === 0) { c.font = 'italic 13px Georgia, "Times New Roman", serif'; c.textBaseline = 'middle'; c.lineJoin = 'round'; c.lineWidth = 3.5; c.strokeStyle = 'rgba(244,236,214,.9)'; c.strokeText(a.w.c.name, x + r + 8, y); c.fillStyle = '#2a2622'; c.fillText(a.w.c.name, x + r + 8, y); } }
  solidRan.on = true; return done && !(live && S.made !== G.made); }
/** the scene is left: its land is let go of */
export function solidGone() { helper?.terminate(); helper = undefined; told = asked = null; came = []; bodies = new Map(); solidRan.on = false; if (!kit) return; const K = kit, { gl } = K; sheets.splice(0).forEach(S => dropS(K, S)); grounds.splice(0).forEach(G => dropG(K, G)); for (const T of K.pics.values()) gl.deleteTexture(T.T); K.pics.clear(); if (K.base) gl.deleteTexture(K.base.T); K.base = null; K.cv.remove(); K.cv.width = K.cv.height = 1; }
onPacks(() => { baseAt = -1e9; });
