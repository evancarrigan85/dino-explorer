// How the lands are painted (engine/stage.ts sets it all out): the sky, the ground, the water, what grows, the stones, what hangs in the air, and the last wash over the whole picture. One light, one
// air and one wind for all of it, taken from the land's own numbers (land/world.ts), so that an animal, a child, a fern and a mountain are in the same place.
import { GL_PACKS, layer, type Pack } from '../textures/packs';
import { ELEMENTS_GLSL } from '../engine/elements';
import { FAR, LONG, NEAR, NX } from './world';
const L = (p: Pack) => layer(p).toFixed(1), HEAD = '#version 300 es\nprecision highp float;\nprecision highp int;\n';
const NOISE = `float h2(vec2 p){ vec3 q=fract(vec3(p.xyx)*.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }
float ns(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y); }
float fb(vec2 p){ return ns(p)*.5+ns(p*2.03+7.)*.27+ns(p*4.1+3.)*.15+ns(p*8.3)*.08; }
// one layer of brush strokes, each a long dab with ragged ends: x its own tint (0 to 1), y how much of a stroke is here
vec2 dabs(vec2 p,float n){ vec2 o=vec2(.5,0.); float top=-1.; vec2 i=floor(p); for(int a=-1;a<2;a++)for(int b=-1;b<2;b++){ vec2 g=i+vec2(a,b); float k=h2(g+n), j=h2(g*1.7+n+31.); vec2 q=p-g-vec2(.5)-(vec2(k,j)-.5)*.9; float r=(h2(g+n+77.)-.5)*.7; q=vec2(q.x*cos(r)-q.y*sin(r),q.x*sin(r)+q.y*cos(r)); float d=length(vec2(q.x*.72,q.y*2.1+.12*sin(q.x*5.+k*9.)))+.09*(ns(p*vec2(3.,17.)+k*50.)-.5); float z=h2(g+n+5.); if(d<.56&&z>top){ top=z; o=vec2(j,smoothstep(.56,.46,d)); } } return o; }
`;
/** the air, the wind and the shape of the land, for everything that is drawn */
const AIR = NOISE + ELEMENTS_GLSL + `
uniform vec3 eye,sunD,fogC,glowC,lightC,shadeC,sky0,sky1; uniform vec4 fogK; uniform vec4 wind; uniform float under; uniform float T; uniform vec4 feet[6]; uniform sampler2D hgt; uniform sampler2D pic;
const float A0=${Math.asinh(NEAR / 14).toFixed(6)}, B0=${Math.asinh(-FAR / 14).toFixed(6)};
vec2 uvOf(vec2 p){ return vec2(p.x/${LONG}.+${(0.5 / NX).toFixed(7)},p.y>=0.?(A0-asinh(p.y/14.))/(A0+B0):(A0+asinh(-p.y/14.))/(A0+B0)); }
float high(vec2 p){ return textureLod(hgt,uvOf(p),0.).r; }
// a gust is a front that crosses the land, with a lull behind it
float gust(vec2 p){ if(gW.w>0.) return windAt(p).z; float a=dot(p,wind.xy), b=dot(p,vec2(-wind.y,wind.x)); return wind.z*(.22+.95*smoothstep(.38,.80,ns(vec2(a*.05-T*.42,b*.028+3.)))); }
float drift(vec2 p){ return ns(p*.021-wind.xy*T*.05)*.62+ns(p*.055-wind.xy*T*.09+9.)*.38; }
// mist lies low and thins with height; haze grows with distance. Towards the sun it glows
float thickOf(vec3 w){ vec3 d=w-eye; float l=length(d), k=fogK.y, y=d.y*k; float f=fogK.x*exp(-eye.y*k)*l*(abs(y)>1e-3?(1.-exp(-clamp(y,-30.,30.)))/y:1.); return f*mix(1.,.35+1.35*drift(mix(eye.xz,w.xz,.8)),.85*smoothstep(8.,60.,l))+l*fogK.z; }
// under the sea: the light comes down in bars that sway, and the blue is deeper the further down one looks; on the floor it gathers in a moving net
float bars(vec3 d){ vec2 q=d.xz/max(.18,1.05-d.y*.6)+eye.xz*.03; return pow(ns(vec2(dot(q,vec2(.8,.6))*7.+T*.10,T*.05+dot(q,vec2(-.6,.8))*1.2)),3.)*smoothstep(-.25,.7,d.y); }
float net(vec2 p){ p*=.62; vec2 a=p+vec2(T*.10,T*.06), b=p*1.27-vec2(T*.08,-T*.09); float u=abs(ns(a*1.6)-.5)+abs(ns(b*1.6+7.)-.5); return pow(max(0.,1.-u*2.1),4.); }
vec3 airC(vec3 d){ if(under>.5) return mix(fogC*.62,mix(fogC,sky1,.7),smoothstep(-.45,.75,d.y))+glowC*.42*bars(d); float s=max(0.,dot(d,sunD)); return mix(fogC,glowC,.62*pow(s,5.)+.10*(d.x*sunD.x>0.?1.:0.)*abs(d.x)); }
vec3 air(vec3 c,vec3 w){ return mix(c,airC(normalize(w-eye)),1.-exp(-thickOf(w))); }
`;
const SKY = `vec3 sky(vec3 d,float fine){ if(under>.5){ vec2 p=d.xz/max(d.y,.06); float w=ns(p*2.2+T*.3)*.6+ns(p*5.1-T*.4)*.4; return mix(mix(fogC,sky1,.75),sky0,smoothstep(.35,.95,d.y+.35*(w-.5)))+glowC*.35*pow(w,4.); } float up=max(d.y,0.); vec3 c=mix(sky1,sky0,smoothstep(.0,.50,up)); c=mix(c,sky0*.86,smoothstep(.4,1.,up)); float s=max(0.,dot(d,sunD)), sunny=smoothstep(.95,1.25,max(lightC.r,lightC.b));   // (behind thick cloud there is no sun to see)
  vec2 p=d.xz/(up+.16); p-=wind.xy*T*.006; float k=fb(p*.62+3.), k2=fb(p*.62+3.+normalize(sunD.xz+1e-4)*.16), cl=smoothstep(.46,.70,k)*smoothstep(.0,.10,up); vec2 st=fine>.5?dabs(p*vec2(3.4,5.),2.):vec2(.5,0.);
  vec3 lit=mix(mix(sky0,shadeC*1.35,.5),mix(vec3(1.),glowC,.7),smoothstep(-.07,.10,k-k2)+.25*s); lit*=.95+.10*st.x; c=mix(c,lit,cl*(.70+.22*st.y)); c*=.985+.03*st.x;
  c+=glowC*(.20*pow(s,8.)+.45*pow(s,120.)*sunny+1.2*sunny*smoothstep(.9994,.9998,s)); return c; }
vec3 skyAir(vec3 d,float fine){ if(under>.5) return mix(airC(d),sky(d,fine),smoothstep(.10,.62,d.y)); float u=max(d.y,.004); float f=fogK.x*exp(-eye.y*fogK.y)/(fogK.y*max(u,.02))*.9+fogK.z*min(900.,60./u); return mix(sky(d,fine),airC(d),1.-exp(-f)); }
`;
const SHADE = `uniform mat4 LP; uniform highp sampler2DShadow sh;
float shade(vec3 w){ vec3 q=(LP*vec4(w,1.)).xyz*.5+.5; if(any(lessThan(q,vec3(.004)))||any(greaterThan(q,vec3(.996)))) return 1.; float s=0.; const float e=1.3/1024.; s+=texture(sh,q); s+=texture(sh,q+vec3(e,e*.3,0.)); s+=texture(sh,q+vec3(-e*.3,e,0.)); s+=texture(sh,q+vec3(-e,-e*.3,0.)); s+=texture(sh,q+vec3(e*.3,-e,0.)); vec3 r=abs(q-.5)*2.; return mix(s*.2,1.,smoothstep(.72,.99,max(max(r.x,r.y),r.z))); }
`;
/** for a layer of a place's own (engine/stage.ts): what every painter of the land is handed */
export const LAYER = { HEAD, AIR, SKY, SHADE };
export const SKY_V = HEAD + `out vec2 q; void main(){ q=vec2(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.); gl_Position=vec4(q,.99999,1.); }`;
export const SKY_F = HEAD + AIR + SKY + `in vec2 q; out vec4 o; uniform mat3 look; uniform vec2 lens; void main(){ o=vec4(skyAir(normalize(look*vec3(q*lens,-1.)),1.),1.); }`;
/** `grid`: how many places along it, metres between them, the first row and how many rows are left out; `sinks`: the coarse sheet lies a little lower where the fine one is */
export const LAND_V = HEAD + AIR + `uniform mat4 PV; uniform vec4 grid; uniform float sinks; out vec3 w; void main(){ int n=int(grid.x)+1; float i=float(gl_VertexID%n), j=float(gl_VertexID/n); float x=(floor(eye.x/5.)*5./grid.y-grid.x*.5+i)*grid.y, v=(grid.z+j*grid.w+.5)/400.; float q=A0-v*(A0+B0), z=sinh(q)*14.; float y=textureLod(hgt,vec2(x/${LONG}.+${(0.5 / NX).toFixed(7)},v),0.).r; if(sinks>.5&&abs(x-eye.x)<62.&&z<30.&&z>-54.) y-=.8; w=vec3(x,y,z); gl_Position=PV*vec4(w,1.); }`;
export const LAND_F = HEAD + GL_PACKS + AIR + SKY + SHADE + `in vec3 w; out vec4 o; uniform vec3 rock0,rock1,soil0,soil1,green; uniform vec4 K; uniform vec4 K2; uniform vec3 woods; uniform vec4 lie; uniform vec4 tread; uniform vec4 tread2; uniform vec4 bare[12];   // (lie: do dry stream beds cross it, how dusty, no trodden path; tread: how far its feet have come, how long a stride, how wide apart, how big a foot; tread2: how many toes)
// (K: cover, worn steps, the river's height, wood; K2: soil picture, green picture, moss, packs in)
vec3 lay(vec2 p,float l,float m){ return pk(p/m,l).xyz; }
void main(){ vec2 p=w.xz; float d=distance(w,eye); vec4 g=texture(pic,uvOf(p)); vec3 N; N.xz=(g.xy*2.-1.); N.y=sqrt(max(.02,1.-dot(N.xz,N.xz))); float steep=1.-N.y, off=abs(p.y+.35*sin(p.x*.19)+.2*sin(p.x*.53))+99.*lie.z;
  float big=fb(p*.045+3.), mid=fb(p*.31+11.), fine=ns(p*2.3+5.);
  float wa=9.; if(lie.x>.5){ float q=p.x+p.y*.95-5.*sin(p.y*.16)+2.*sin(p.y*.47+1.); wa=abs(mod(q+40.,80.)-40.); }
  // strokes of paint, as large on the page near by as far off
  float Lg=log2(max(d,1.6)*.075+.05), f=floor(Lg), u=smoothstep(.25,.75,Lg-f), s0=exp2(-f), s1=s0*.5; vec2 k=mat2(.94,.34,-.34,.94)*vec2(p.x,p.y+w.y*.8); vec2 a=dabs(k*s0*vec2(1.5,1.05),3.+f), b=dabs(k*s1*vec2(1.5,1.05),4.+f); float tint=mix(mix(.5,a.x,a.y),mix(.5,b.x,b.y),u);
  float bank=K.z>-50.?w.y-K.z:9., rk=smoothstep(.16,.34,steep+.16*(tint-.5)+.22*(big-.5)), n=big*.55+mid*.45, thr=mix(.27,.73,K.x), gr=smoothstep(-.055,.055,thr-n+.10*(tint-.5)+.05*(fine-.5));
  float path=smoothstep(1.25,.35,off+.9*(mid-.5)+.3*(fine-.5)); gr*=1.-.88*path; gr*=smoothstep(.10,.45,bank+.3*(mid-.5)); float mud=smoothstep(.75,.05,bank+.25*(mid-.5));
  float worn=0., pale=0.; for(int i=0;i<12;i++){ if(bare[i].w<.5) break; float q=distance(p,bare[i].xy)/bare[i].z+1.0*(mid-.5)+.5*(fine-.5), b=smoothstep(1.12,.72,q); worn=max(worn,b); pale=max(pale,b*(bare[i].w-1.)); } gr*=1.-.95*worn; mud*=1.-.8*pale;
  // rock, in beds; soil; what covers it
  float bed=K.y>0.?ns(vec2(w.y*1.7+.6*ns(p*.05),3.))*.6+ns(vec2(w.y*5.3,9.))*.4:ns(vec2(w.y*.16+3.*ns(p*.03),dot(p,vec2(.05)))); vec3 cr=mix(rock0,rock1,smoothstep(.22,.78,bed*.7+.3*tint)); vec3 cs=mix(soil0,soil1,smoothstep(.28,.72,mid+.35*(tint-.5))); cs=mix(cs,soil1*.94,path*.35); cs=mix(cs,soil0*.72,mud); cs=mix(cs,mix(cs,soil1*.92,.5),worn*(1.-pale)); { float rip=.5+.5*sin(p.x*1.1+p.y*5.2+3.*ns(p*.35)*3.); cs=mix(cs,(soil1*.55+vec3(.42,.38,.30)*.62)*(.93+.12*rip*exp(-d*.035)+.10*(big-.5)),pale); } if(lie.x>.5){ float s=smoothstep(3.4,1.6,wa+.9*(mid-.5)); vec2 r=vec2(p.x+p.y*.95,p.y); float rip=.5+.5*sin(r.x*5.+2.*ns(p*1.1)*3.); cs=mix(cs,soil1*vec3(1.16,1.14,1.08)*(.92+.12*rip*exp(-d*.06)),s); cs=mix(cs,soil0*.62,smoothstep(.5,.0,abs(wa-3.3+.9*(mid-.5)))*.5); } cr=mix(cr,cs,.35*(1.-smoothstep(.2,.5,steep)));
  vec3 cg=mix(green*.52,green*.98,smoothstep(.3,.7,fb(p*.13+31.)+.35*(tint-.5))); cg=mix(cg,soil1*vec3(1.,.98,.7),.26*smoothstep(.45,.7,ns(p*.09+50.)));
  { float hue=fb(p*.055+63.); cg*=mix(vec3(1.26,1.06,.66),vec3(.74,.96,1.16),smoothstep(.32,.68,hue)); }   // (never one green: warm where it is dry, cool where it is damp)
  cr=mix(cr,cg*.8,K2.z*(1.-smoothstep(.10,.55,steep))*smoothstep(.35,.6,mid+.2));
  // close by, the real surfaces, at two sizes so that no repeat shows
  float fd=exp(-d*.03), tone=0.; vec2 rel=vec2(0.); if(K2.w>.5){ float m=max(1.,s0*0.+exp2(max(0.,f))); vec2 e=normalize(N.xz+1e-4); vec2 rp=mix(p,vec2(dot(p,vec2(-e.y,e.x)),w.y*1.05),smoothstep(.15,.4,steep));
    if(K.y<=0.){ float z=.55+.9*(ns(p*.011+4.)-.5); rp=mat2(cos(z),sin(z),-sin(z),cos(z))*rp+1.4*vec2(ns(p*.11),ns(p*.11+7.))*m; }
    vec3 R=vec3(0.),S=vec3(0.),G=vec3(0.); if(rk>.01){ vec3 r0=lay(rp,${L('rock')},3.4*m), r1=lay(rp,${L('rock')},6.8*m); R=mix(r0,r1,u); } if(rk<.99&&gr<.99){ S=mix(lay(p,K2.x,1.1*m),lay(p,K2.x,2.2*m),u)*vec3(.8,.8,.55); S=mix(S,S*.45+vec3(0.,0.,-.02),path); } if(rk<.99&&gr>.01) G=mix(lay(p,K2.y,1.25*m),lay(p,K2.y,2.5*m),u); vec3 q=mix(mix(S,G,gr),R,rk); tone=q.z; rel=q.xy; float edge=smoothstep(.0,.5,gr)*smoothstep(1.,.5,gr); tone-=.10*edge*fd; tone*=1.-.65*pale;
    float hand=smoothstep(9.,2.5,d); if(hand>.01){ vec3 h0=lay(rp*mat2(.8,.6,-.6,.8),mix(K2.x,K2.y,step(.5,gr)),.42); tone+=h0.z*.75*hand; rel+=h0.xy*.6*hand; } }   // (and what lies at your feet, at its own size)
  vec3 c=mix(mix(cs,cg,gr),cr,rk); c*=max(.25,1.+tone*mix(.85,1.25,max(fd,rk))); c*=mix(.93+.14*tint,.975+.05*tint,step(.5,lie.x));
  // the way it came: a print for every step, pressed in, with a lip pushed up round it, and water standing in it where the land is wet
  float hole=0.; if(tread.y>.01&&p.x<tread.x+.4&&p.x>tread.x-70.&&off<tread.z+tread.w*2.){ for(int e=0;e<2;e++){ float s=e==0?1.:-1., g0=(p.x/tread.y)+(e==0?0.:.5), i=floor(g0+.5), X=(i-(e==0?0.:.5))*tread.y; if(X>tread.x) continue; vec2 v=vec2(p.x-X,p.y-s*tread.z-.12*tread.w*sin(i*7.))/tread.w; float r=length(v*vec2(.82,1.)), a0=atan(v.y,v.x), R=tread2.x>.5?mix(.62,1.12,pow(max(0.,cos(a0)),.7)*(.42+.58*pow(abs(cos(a0*tread2.x*.62)),.8))):.98; float in0=smoothstep(R,R-.24,r), lip=smoothstep(R+.34,R+.04,r)*(1.-in0); hole=max(hole,in0); c*=1.-.40*in0; c*=1.+.07*lip; N=normalize(N+vec3(v.x,0.,v.y)*(lip*.32-.75*in0*smoothstep(.45,.95,r/R))); } gr*=1.-.8*hole; }
  // sand on the move: where a gust goes by, thin streams of it run along the ground
  if(lie.y>.4){ float a=dot(p,wind.xy), b=dot(p,vec2(-wind.y,wind.x)), g=smoothstep(.55,1.05,gust(p)); float s=ns(vec2(a*.55-T*4.6,b*3.1+2.*ns(vec2(a*.2-T*1.2,b*.3)))); c=mix(c,mix(soil1*1.18,glowC,.35),lie.y*.46*g*smoothstep(.48,.86,s)*(1.-rk)*(1.-.6*gr)); }
  // forest far off on the hills, crown by crown
  float wd=K.w*smoothstep(-120.,-190.,p.y)*(1.-smoothstep(.35,.62,steep))*smoothstep(1.,.55,w.y/max(40.,woods.x)+.5*(big-.5)); if(wd>.01){ vec2 q=p/vec2(9.,11.); float c0=fb(q+4.), c1=fb(q+4.+normalize(sunD.xz)*.22), c2=ns(q*3.1); wd*=smoothstep(.30,.46,fb(p*.012+70.)+.12); vec3 F=mix(green*vec3(.34,.44,.42),green*vec3(.86,1.,.72),smoothstep(-.10,.13,c0-c1)*.8+.2*c2); c=mix(c,F,wd); N=normalize(mix(N,vec3(N.x*.6,1.,N.z*.6),wd*.6)); }
  // light: the sun through moving cloud, the sky's own light, what stands between
  N=normalize(N+vec3(rel.x,0.,rel.y)*.55*mix(.35,1.,max(fd,rk*.8))); float cloud=mix(.42,1.,smoothstep(.36,.56,fb(p*.0085-wind.xy*T*.016+2.))); if(under>.5) cloud=.55+1.5*net(p+sunD.xz*w.y*-.6)*exp(-d*.03); float day=g.w*cloud*shade(w); float l=clamp(dot(N,sunD)/mix(1.,sunD.y,.72),0.,1.35); float open=g.z*(1.-.25*mud); vec3 lit=shadeC*(.40+.66*open)*(.86+.14*N.y)+lightC*.66*l*day; float sit=1.; for(int i=0;i<6;i++){ if(feet[i].w==0.) continue; vec2 v=p-feet[i].xy; float c0=cos(feet[i].z), s0=sin(feet[i].z); v=vec2(v.x*c0+v.y*s0,-v.x*s0+v.y*c0)/abs(feet[i].w); sit*=1.-.50*exp(-(v.x*v.x*9.+v.y*v.y*70.)); } lit*=mix(vec3(sit),vec3(1.),.12); vec3 col=c*lit*1.0;   // (under a body the sky is hidden)
  col+=c*glowC*.05*max(0.,N.y)*day;
  // wet: darker, and where it has gathered the sky lies in it
  float wet=fogK.w; vec3 V=normalize(w-eye); float pool=wet*smoothstep(.50,.60,1.-n+.05*path+.14*(fine-.5)-.07)*(1.-gr)*(1.-rk)*smoothstep(.10,.03,steep); pool=max(pool,mud*.55*step(-50.,K.z)); pool=max(pool,hole*smoothstep(.35,.7,wet)*.8); col*=1.-.24*wet*(1.-gr)*(1.-path*.3); if(pool>.01){ vec3 r=reflect(V,normalize(vec3(rel.x*.08*(1.-pool),1.,rel.y*.08*(1.-pool)))); float fr=.10+.90*pow(1.-max(0.,-V.y),4.); col=mix(col,skyAir(r,0.)*.92,pool*fr); }
  o=vec4(air(col,w),1.); }`;
export const WATER_V = HEAD + AIR + `uniform mat4 PV; uniform float level; uniform vec2 reachZ; out vec3 w; void main(){ vec2 c=vec2(gl_VertexID%2,gl_VertexID/2); w=vec3(eye.x+(c.x*2.-1.)*640.,level,mix(reachZ.x,reachZ.y,c.y)); gl_Position=PV*vec4(w,1.); }`;
/** the river: the sky and the banks lie in it, broken by the wind and by the current; the bed shows where it is shallow; a thread of foam at the edge */
export const WATER_F = HEAD + AIR + SKY + SHADE + `in vec3 w; out vec4 o; uniform vec3 deep, soil0, green; uniform float bankT; uniform vec4 ring[6];
void main(){ vec2 p=w.xz; float dep=w.y-high(p); if(dep<.0) discard; float d=distance(w,eye), g=gust(p); vec2 q=p*vec2(.55,1.3)-vec2(T*.42,0.); float e=.12; float h0=ns(q)+.5*ns(q*2.7+T*.3), hx=ns(q+vec2(e,0.))+.5*ns((q+vec2(e,0.))*2.7+T*.3), hz=ns(q+vec2(0.,e))+.5*ns((q+vec2(0.,e))*2.7+T*.3); vec2 s=vec2(hx-h0,hz-h0)/e*(.020+.05*g); vec2 q2=p*vec2(3.1,6.5)-vec2(T*1.1,0.); s+=(vec2(ns(q2),ns(q2+40.))-.5)*(.015+.09*g)*exp(-d*.02);
  float foam=0.; for(int i=0;i<6;i++){ if(ring[i].w<=0.) continue; vec2 v=p-ring[i].xy; float r=length(v), R=ring[i].z, x=(r-R)/.22, z=exp(-x*x)*ring[i].w; s+=v/max(r,.1)*z*.35*sin(x*3.); foam+=z*.25; }
  vec3 V=normalize(w-eye), N=normalize(vec3(-s.x,1.,-s.y)), r=reflect(V,N); r.y=abs(r.y)+.004; float fr=.05+.95*pow(1.-max(0.,dot(-V,N)),4.5);
  // what is reflected: the sky, or the far bank and the hills if the ray meets them
  vec3 R=skyAir(r,0.); float t=1.5, hit=0.; for(int i=0;i<14;i++){ vec3 x=w+r*t; if(x.z<-880.||x.y>260.) break; float y=high(x.xz)+bankT*smoothstep(-13.,-20.,x.z)*smoothstep(.42,.62,ns(x.xz*.07+4.)); if(y>x.y){ hit=1.; vec3 c=mix(soil0,green,.7)*.42*shadeC*1.5; R=mix(R,air(c,x),.88); break; } t*=1.42; }
  vec3 bed=mix(soil0*1.05,deep,smoothstep(.05,1.1,dep)); float day=shade(w)*texture(pic,uvOf(p)).w; vec3 c=bed*(shadeC*.9+lightC*.42*day); c=mix(c,R,clamp(fr*1.05,0.,1.)); c+=glowC*pow(max(0.,dot(r,sunD)),260.)*1.2*day;
  float edge=smoothstep(.13+.05*ns(p*2.+T*.3),.02,dep)*(.35+.65*ns(p*vec2(5.,9.)+T*.6)); c=mix(c,mix(fogC,vec3(1.),.35)*(.7+.3*day),clamp(edge*.55+foam,0.,.7)); o=vec4(air(c,w),smoothstep(.0,.07,dep)); }`;
/** what grows, and the stones: one shape set out many times */
export const PLANT_V = HEAD + AIR + `layout(location=0) in vec3 P; layout(location=1) in vec3 Nn; layout(location=2) in vec2 U; layout(location=3) in vec4 I; layout(location=4) in vec4 At; layout(location=5) in vec4 Q; uniform mat4 PV; uniform float flat0; uniform float limber; out vec3 w; out vec3 n; out vec2 uv; flat out vec4 inf; out vec4 q; out vec2 ground; out float fy;
void main(){ float c=cos(Q.x), s=sin(Q.x), S=At.w; vec3 p=P; if(I.x>2.5&&I.x<4.5){ p*=vec3(1.+.45*Q.y,1.-.30*Q.w,1.-.25*Q.y); } vec3 o=vec3(p.x*c-p.z*s,p.y,p.x*s+p.z*c)*S; n=vec3(Nn.x*c-Nn.z*s,Nn.y,Nn.x*s+Nn.z*c); vec2 b=At.xz; float g=gust(b+o.xz), y=max(P.y,0.);
  // the wind: the whole of it leans, a tree a little and late, grass all the way; each leaf shivers
  float bend=(S>3.?.05+limber:.42)*g*y*y*S*(I.x>2.5?0.:1.); if(under>.5&&I.x<2.5) bend=S*y*y*(.16+.26*sin(T*.75+b.x*.35+b.y*.2)+.07*sin(T*1.9+b.x+y*4.)); o.xz+=wind.xy*bend; o.y-=bend*bend/max(S,.2)*.5; float fl=I.z*g*(S>3.?.10:.05)*(S>3.?1.:S*2.); o+=vec3(sin(T*3.1+Q.y*9.+P.x*17.),.6*sin(T*3.9+P.z*21.+Q.y*5.),cos(T*2.7+P.y*13.+Q.w*7.))*fl;
  // (no two trunks stand alike: each leans a little its own way)
  if(S>3.&&I.x<1.5) o.xz+=vec2(sin(Q.x*7.),cos(Q.x*5.))*S*y*(.03+.11*Q.w*Q.w);
  // (what stands where somebody walks is pressed aside and down)
  if(S<2.6&&I.x>.5&&I.x<2.5) for(int i=0;i<6;i++){ float l=feet[i].w; if(l<=0.) continue; vec2 v=b-feet[i].xy; float k0=cos(feet[i].z), s0=sin(feet[i].z); vec2 z=vec2(v.x*k0+v.y*s0,-v.x*s0+v.y*k0)/(l*vec2(.42,.15)+.12); float k1=smoothstep(1.15,.45,length(z))*y; vec2 out0=normalize(vec2(z.x*.3-.4,z.y)+1e-4); out0=vec2(out0.x*k0-out0.y*s0,out0.x*s0+out0.y*k0); o.xz+=out0*k1*S*.6; o.y*=1.-.72*k1; }
  if(I.x>4.5){ float z0=sin(T*(9.+3.*Q.w)+Q.y*20.+P.x*4.)*(.5-P.x)*.10*S; o+=vec3(-s,0.,c)*z0; }
  w=At.xyz+o; uv=U; inf=I; q=vec4(Q.yzw,I.w); vec4 k=textureLod(pic,uvOf(b),0.); ground=k.zw; fy=P.y; gl_Position=PV*vec4(w,1.); }`;
export const PLANT_F = HEAD + GL_PACKS + AIR + SHADE + `in vec3 w; in vec3 n; in vec2 uv; flat in vec4 inf; in vec4 q; in vec2 ground; in float fy; out vec4 o; uniform vec3 col, alt, bark, moss; uniform vec4 G; uniform float flat0;   // (G: packs in, how mossy, the river's height, wet; flat0: only its shape, for the sun's map)
void main(){ float A=1., tn=0.; vec2 sl=vec2(0.); if(inf.x>.5&&inf.x<1.5){ if(G.x>.5){ vec4 l=pk(uv,inf.y); float f=max(fwidth(l.w),.05); A=clamp((l.w-.34)/f+.5,0.,1.); tn=l.z; sl=l.xy; } else { vec2 c=fract(uv*2.)-.5; A=step(length(c*vec2(1.6,1.)),.48); } if(A<.04) discard; } if(flat0>.5){ if(A<.5) discard; o=vec4(1.); return; }
  vec3 N=normalize(n), V=normalize(w-eye); float d=distance(w,eye); vec3 c; float trans=0., open=q.w; float day=ground.y*shade(w+N*.03);
  if(inf.x<.5){ c=bark*(.85+.3*q.x*.5); if(G.x>.5){ vec4 l=pk(vec2(uv.x*2.,uv.y*6.),${L('bark')}); tn=l.z; N=normalize(N+vec3(l.x,0.,-l.x)*.6); } c*=1.+tn*1.3; c=mix(c,moss*.8,G.y*smoothstep(.45,.7,ns(w.xz*3.+w.y)+.3*N.y)*.7); }
  else if(inf.x<1.5){ c=mix(col,alt,q.y)*(1.+.16*q.x); c*=1.+1.35*tn; trans=.75; N=normalize(N+vec3(sl.x,0.,0.)*.3); }
  else if(inf.x<2.5){ c=mix(col,alt,q.y)*(1.+.2*q.x); c*=mix(.55,1.18,fy); trans=.6; }
  else if(inf.x>4.5){ c=mix(vec3(.62,.72,.70),vec3(.16,.30,.34),smoothstep(.05,.8,N.y))*(1.+.25*q.x)*1.15; open=.95; }
  else if(inf.x>3.5) c=mix(vec3(.76,.80,.72),vec3(.50,.60,.57),uv.x)*(.92+.16*ns(w.xz*60.));
  else { float t=ns(w.xz*1.3+w.y*2.); c=col*(.72+.4*t+.2*q.x); if(inf.y>1.5) c=mix(alt,alt.brg*vec3(1.1,.9,.9),step(.55,q.y+.3*q.x))*(.7+.5*t); else if(inf.y>.5){ float b0=ns(vec2(w.y*2.3+.7*ns(w.xz*.8),3.)); c*=mix(.66,1.22,smoothstep(.25,.75,b0)); } if(G.x>.5){ vec3 a=abs(N); vec4 l=a.y>.6?pk(w.xz/1.7,${L('rock')}):a.x>a.z?pk(vec2(w.z,w.y)/1.7,${L('rock')}):pk(vec2(w.x,w.y)/1.7,${L('rock')}); c*=1.+l.z*1.1; N=normalize(N+vec3(l.x,l.y,0.)*.35); } c=mix(c,moss*(.75+.5*t),G.y*smoothstep(.30,.75,N.y+.5*(ns(w.xz*4.)-.5))); if(G.z>-50.) c*=mix(.55,1.,smoothstep(.0,.25,w.y-G.z)); open=mix(.45,1.,open); }
  float l=dot(N,sunD), lw=trans>0.?clamp(l*.62+.38,0.,1.):max(0.,l); day*=mix(1.,smoothstep(.15,.75,open),trans>0.?.75:0.); vec3 lit=shadeC*(.34+.70*open*mix(.6,1.,ground.x))*(.82+.18*N.y)+lightC*.74*lw*day; vec3 a=c*lit*1.1; float back=pow(max(0.,dot(V,sunD)),3.); a+=c*vec3(1.05,1.12,.45)*lightC*trans*back*.45*day*open; a+=glowC*.05*pow(1.-max(0.,dot(N,-V)),3.)*day*(1.-trans);
  o=vec4(air(a,w),A); }`;
/** what hangs or falls in the air near us: motes, seeds and dust, or rain */
export const FLY_V = HEAD + AIR + `uniform mat4 PV; uniform vec3 right; uniform vec3 upv; uniform vec4 F; out vec2 q; out float a; float h1(float n){ return fract(sin(n*91.7)*4375.5); }
void main(){ float i=float(gl_InstanceID); q=vec2(gl_VertexID%2,gl_VertexID/2)*2.-1.; bool rain=i<F.x; if(under>.5) rain=false; vec3 b=rain?vec3(16.,9.,16.):vec3(15.,6.,15.), p=vec3(h1(i),h1(i+.31),h1(i+.77))*b; float g=wind.z; if(rain) p+=vec3(wind.x*1.4*g,-8.5-1.5*h1(i+.5),wind.y*1.4*g)*T; else p+=vec3(wind.x*(.25+1.2*g*F.z),-.05+.05*h1(i+.5),wind.y*(.25+1.2*g*F.z))*T+vec3(sin(T*.7+i),.6*sin(T*.5+i*1.7),cos(T*.6+i))*.22; vec3 o=eye-b*.5; p=o+mod(p-o,b); float d=distance(p,eye); a=smoothstep(.8,2.4,d)*smoothstep(8.,5.,d)*(rain?.34:.55*(.4+.6*h1(i+.2))); if(!rain) a*=.35+.65*max(0.,dot(normalize(p-eye),sunD)); float s=.004+.009*h1(i+.9)*h1(i+.9); vec3 u=rain?vec3(wind.x*.1*g,1.,wind.y*.1*g)*.17:upv*s; gl_Position=PV*vec4(p+right*q.x*(rain?.0035:s)+u*q.y,1.); }`;
export const FLY_F = HEAD + AIR + `in vec2 q; in float a; out vec4 o; void main(){ float d=length(q*vec2(1.,1.)); if(d>1.) discard; o=vec4(mix(glowC,vec3(1.),.3),a*smoothstep(1.,.2,d)); }`;
/** the last wash: the bright parts spread a little, light streams from the sun if it is before us, the darks are kept, the corners fall away */
export const WASH_V = HEAD + `out vec2 q; void main(){ q=vec2(gl_VertexID==1?2.:0.,gl_VertexID==2?2.:0.); gl_Position=vec4(q*2.-1.,0.,1.); }`;
export const SMALL_F = HEAD + `in vec2 q; out vec4 o; uniform sampler2D pic; uniform vec2 px; uniform vec4 go; void main(){ vec3 c=vec3(0.); if(go.z<.5){ for(int i=0;i<4;i++) c+=texture(pic,q+px*(vec2(i%2,i/2)*2.-1.)).rgb; c*=.25; float l=max(c.r,max(c.g,c.b)); o=vec4(c*smoothstep(.62,1.,l),1.); return; } float t=0.; for(int i=-5;i<=5;i++){ float w=exp(-float(i*i)*.09); c+=w*texture(pic,q+go.xy*float(i)).rgb; t+=w; } o=vec4(c/t,1.); }`;
export const WASH_F = HEAD + `in vec2 q; out vec4 o; uniform sampler2D pic; uniform sampler2D glow; uniform vec4 G; uniform vec4 sunAt; uniform vec3 tintD;   // (G: colour, darks, bloom, how much the corners fall away; sunAt: where the sun is on the page, and how much it streams)
void main(){ vec3 c=texture(pic,q).rgb; vec3 b=texture(glow,q).rgb; if(sunAt.z>.01){ vec3 r=vec3(0.); vec2 s=(sunAt.xy-q)*.07, p=q; float w=1.; for(int i=0;i<12;i++){ p+=s; r+=w*texture(glow,clamp(p,.002,.998)).rgb; w*=.90; } b+=r*.14*sunAt.z; } c=1.-(1.-c)*(1.-min(b*G.z*.55,.9)); float l=dot(c,vec3(.3,.59,.11)); c=mix(vec3(l),c,G.x); c=mix(c,c*c*(3.-2.*c),(G.y-.9)*1.1); c+=tintD*.035*smoothstep(.35,.0,l); vec2 v=q-.5; c*=1.-G.w*dot(v,v)*1.1; o=vec4(c,1.); }`;
