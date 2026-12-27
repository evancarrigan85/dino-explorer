// How the lands are painted (engine/stage.ts sets it all out): the sky, the ground, the water, what grows, the stones, what hangs in the air, and the last wash over the whole picture. One light, one
// air and one wind for all of it, taken from the land's own numbers (land/world.ts), so that an animal, a child, a fern and a mountain are in the same place.
import { GL_PACKS, layer, type Pack } from '../textures/packs';
import { ELEMENTS_GLSL } from '../engine/gusts';
import { FAR, LONG, NEAR, NX } from './world';
const L = (p: Pack) => layer(p).toFixed(1), HEAD = '#version 300 es\nprecision highp float;\nprecision highp int;\nprecision highp sampler2D;\n';
// Noise. A phone pays for every sum in every pixel, and these lands are made of noise: so its numbers are worked out once, the first time a land is painted, and read from pictures after that (`BAKE`, `TONES` below; engine/stage.ts keeps them).
const H2 = `float h2(vec2 p){ vec3 q=fract(vec3(p.xyx)*.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }
`, /* (one look, in a loop: each place in its text where a shader sums noise is made ready for the chip by itself, and that is what a reader waits for) */ FB = `const vec3 OCT[4]=vec3[4](vec3(1.,0.,.5),vec3(2.03,7.,.27),vec3(4.1,3.,.15),vec3(8.3,0.,.08));
float fb(vec2 p){ float s=0.; for(int i=0;i<4;i++) s+=ns(p*OCT[i].x+OCT[i].y)*OCT[i].z; return s; }
`, SUMS = H2 + `float ns(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y); }
` + FB;
const ROWS = `const float A0=${Math.asinh(NEAR / 14).toFixed(6)}, B0=${Math.asinh(-FAR / 14).toFixed(6)};\n`;
const NOISE = `uniform sampler2D nzL; uniform sampler2D nzD;
` + H2 + `float ns(vec2 p){ vec2 i=floor(p),f=p-i; f=f*f*(3.-2.*f); return textureLod(nzL,(i+f+.5)/512.,0.).r; }
` + FB + `// one layer of brush strokes, each a long dab with ragged ends: how far its own tint is from the middle (a half: none). gx, gy: how p changes from one pixel to the next
float dab(vec2 p,float n,vec2 gx,vec2 gy){ return textureGrad(nzD,p/16.+n*vec2(.3125,.1875),gx*.04,gy*.04).r; }
`;
/** the pictures the noise is read from. what 0: a number for each place of a grid, 512 each way; 1: sixteen brush strokes each way, that join on to themselves */
export const BAKE = HEAD + SUMS + `out vec4 o; uniform int what;
void main(){ if(what==0){ vec2 i=floor(gl_FragCoord.xy); o=vec4(h2(i-512.*step(256.,i))); return; }
  vec2 p=gl_FragCoord.xy/64.; vec2 q0=vec2(.5,0.); float top=-1.; vec2 i=floor(p); for(int a=-1;a<2;a++)for(int b=-1;b<2;b++){ vec2 g=i+vec2(a,b), G=mod(g,16.); float k=h2(G+3.), j=h2(G*1.7+34.); vec2 q=p-g-vec2(.5)-(vec2(k,j)-.5)*.9; float r=(h2(G+80.)-.5)*.7; q=vec2(q.x*cos(r)-q.y*sin(r),q.x*sin(r)+q.y*cos(r)); float z=h2(G+8.), d=length(vec2(q.x*.72,q.y*2.1+.12*sin(q.x*5.+k*9.))); if(z<=top||d>.61) continue; d+=.09*(ns(q*vec2(3.,17.)+k*50.+20.)-.5); if(d<.56){ top=z; q0=vec2(j,smoothstep(.56,.46,d)); } } o=vec4(mix(.5,q0.x,q0.y)); }`;
/** the air, the wind and the shape of the land, for everything that is drawn */
const GUSTS = 'uniform vec4 gW, gG[4], gR[6];'; if (!ELEMENTS_GLSL.startsWith(GUSTS)) throw Error('the wind has other names now: see AIR in land/paint.ts');
/** what every painter of the land reads, handed over once a picture (engine/stage.ts lays the numbers out in this order: AIRS). feetR: the way each of the six faces, as a cosine and a sine; lapse: the middle of the sun's shadows, where they fade out round it */
const AIR = NOISE + `layout(std140) uniform Air { vec3 eye; float T; vec3 sunD; float under; vec3 fogC; float pour; vec3 glowC; float air0; vec3 lightC; float air1; vec3 shadeC; float air2; vec3 sky0; float air3; vec3 sky1; float air4; vec4 fogK; vec4 wind; vec4 feet[6]; vec4 feetR[6]; vec4 gW; vec4 gG[4]; vec4 lapse; };
uniform vec4 gR[6];` + ELEMENTS_GLSL.slice(GUSTS.length) + `
uniform sampler2D hgt; uniform sampler2D pic;
${ROWS}vec2 uvOf(vec2 p){ return vec2(p.x/${LONG}.+${(0.5 / NX).toFixed(7)},p.y>=0.?(A0-asinh(p.y/14.))/(A0+B0):(A0+asinh(-p.y/14.))/(A0+B0)); }
float high(vec2 p){ return textureLod(hgt,uvOf(p),0.).r; }
// where drops fall into standing water: small rings, each its own size and hour. (How the face of the water leans there)
vec2 drops(vec2 p){ vec2 o=vec2(0.); for(int k=0;k<2;k++){ vec2 g=p*(k==0?2.6:4.3)+float(k)*17.3, i=floor(g); float h=h2(i+float(k)*9.), u=T*(1.1+.5*h)+h*7.; vec2 c=.5+.36*(vec2(h2(i+floor(u)*3.1),h2(i+floor(u)*5.7+4.))-.5); u=fract(u); vec2 v=g-i-c; float r=length(v), x=(r-.46*u)/.055; o+=v/max(r,.02)*exp(-x*x)*(1.-u)*smoothstep(.0,.08,u)*step(h,.85); } return o; }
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
vec3 airF(vec3 c,vec3 w,float f){ return mix(c,airC(normalize(w-eye)),1.-exp(-f)); }   // (where its thickness was worked out for each corner, not each pixel)
`;
export const AIRS = 4 * (10 + 12 + 5 + 1);
const SKY = `// round heads of cloud in rings of n about the sky, none above top: how deep in one we look (radians), and which way its face is turned there
vec3 puffs(float a,float up,float n,float top){ float z=n/6.28318, all=0.; vec2 g=vec2(a*n,up*z), f=vec2(0.); vec2 i=floor(g); for(int x=-1;x<2;x++)for(int y=-1;y<2;y++){ vec2 c=i+vec2(x,y), id=vec2(mod(c.x,n),c.y); float k=h2(id+n), j=h2(id*1.7+n+31.); vec2 at=c+.5+.6*(vec2(k,j)-.5); float R=.78+.38*h2(id+77.); vec2 q=(g-at)/R; float w=max(0.,1.-dot(q,q)); w*=w*smoothstep(-.35,.55,top*z-at.y); all+=w; f+=w*q; } return vec3(all,f/max(all,.001)); }
vec3 sky(vec3 d,float fine){ if(under>.5){ vec2 p=d.xz/max(d.y,.06); float w=ns(p*2.2+T*.3)*.6+ns(p*5.1-T*.4)*.4; return mix(mix(fogC,sky1,.75),sky0,smoothstep(.35,.95,d.y+.35*(w-.5)))+glowC*.35*pow(w,4.); } float up=max(d.y,0.); vec3 c=mix(sky1,sky0,smoothstep(.0,.50,up)); c=mix(c,sky0*.86,smoothstep(.4,1.,up)); float s=max(0.,dot(d,sunD)), sunny=smoothstep(.95,1.25,max(lightC.r,lightC.b));   // (behind thick cloud there is no sun to see)
  // Clouds have weight: a few great heaps that stand up from the skyline, lit on the side of the sun and blue beneath, and over them a broken roof that the wind takes along. The less sun there is the more they close, until they are one low ceiling
  float shut=1.-smoothstep(1.02,1.40,max(lightC.r,lightC.b)); vec2 to=normalize(sunD.xz+1e-4), ring=d.xz/max(length(d.xz),1e-3), go=wind.xy*T*.0008;
  vec2 p=d.xz/(up+.20)-wind.xy*T*.006, e=vec2(0.); for(int i=0;i<2;i++){ float v=fb(p*.8+(i==0?7.:19.))-.5; if(i==0) e.x=v; else e.y=v; } vec2 q=p*.42+.62*e; float k=0., k2=0.; for(int i=0;i<3;i++){ if(i==2&&fine<=.5) break; float v=fb(i==0?q+3.:i==1?q+3.+to*.14:p*2.3+e*2.); if(i==0) k=v; else if(i==1) k2=v; else k+=.16*(v-.5); } float roof=smoothstep(mix(.53,.30,shut),mix(.70,.60,shut),k)*smoothstep(.02,.22,up);
  vec3 dim=mix(mix(sky0,shadeC*1.25,.45),sky0*.80,.55*shut), glad=mix(mix(vec3(1.),glowC,.6),mix(sky1,sky0,.25),shut); float thick=smoothstep(.45,.85,k); vec3 lit=mix(dim,glad,clamp(smoothstep(-.06,.09,k-k2)*.75+.30*s-.35*thick*(1.-.5*s)+.18,0.,1.)); c=mix(c,lit,roof*mix(.80,.92,shut)); float gone=roof*mix(.75,1.,shut);
  if(up<.62&&shut<.98){ float ang=atan(d.x,-d.z)/6.28318+.5, top=.03+.42*smoothstep(.40,.74,ns(ring*1.9-go+11.)*.7+ns(ring*4.7-go*2.+5.)*.3); if(up<top+.11){ vec2 wob=.018*(vec2(ns(vec2(ang*90.,up*14.)),ns(vec2(ang*90.+40.,up*14.)))-.5), sd=normalize(vec2(dot(ring,vec2(-to.y,to.x))*-1.,sunD.y+.35));
    vec3 A,B,D=vec3(.4,0.,0.); for(int i=0;i<3;i++){ if(i==2&&fine<=.5) break; vec2 z=i==0?wob:i==1?wob.yx:-wob; vec3 v=puffs(ang+z.x-T*wind.x*5e-5,up+z.y,i==0?22.:i==1?58.:150.,top+(i==0?0.:i==1?.03:.05)); if(i==0) A=v; else if(i==1) B=v; else D=v; } float m=A.x*.62+B.x*.40+D.x*.16+.10*(fb(vec2(ang*260.,up*42.))-.5), heap=smoothstep(.30,.40,m)*(1.-smoothstep(.55,.95,shut)); float side=dot(ring,to), face=.50+.62*dot(A.yz,sd)+.42*dot(B.yz,sd)+.22*dot(D.yz,sd)-.7*max(0.,top*.5-up)-.22*max(0.,side)*smoothstep(.4,.9,m);
    c=mix(c,mix(mix(dim,sky1,.30),glad*1.03,smoothstep(.10,.80,face)),heap*.94); c+=glad*.26*smoothstep(.52,.32,m)*heap*smoothstep(.3,1.,side); gone=max(gone,heap); } }
  if(pour>.02){ float sl=ns(vec2(dot(ring,vec2(-to.y,to.x))*7.+up*1.6-T*.02,3.))*.6+ns(vec2(dot(ring,vec2(-to.y,to.x))*23.+up*4.-T*.05,9.))*.4; c=mix(c,mix(fogC,dim,.55)*.86,pour*.75*smoothstep(.38,.66,sl)*smoothstep(.52,.05,up)); }   // (rain a long way off hangs from the cloud in curtains)
  c+=glowC*(.20*pow(s,8.)+.45*pow(s,120.)*sunny+1.2*sunny*(1.-gone)*smoothstep(.9994,.9998,s)); return c; }
vec3 hazed(vec3 c,vec3 d){ if(under>.5) return mix(airC(d),c,smoothstep(.10,.62,d.y)); float u=max(d.y,.004); float f=fogK.x*exp(-eye.y*fogK.y)/(fogK.y*max(u,.02))*.9+fogK.z*min(900.,60./u); return mix(c,airC(d),1.-exp(-f)); }
vec3 skyAir(vec3 d,float fine){ return hazed(sky(d,fine),d); }
`;
/** the sun's own view: the middle of the picture on the left (SUN square), and beside it a small one for each of the largest animals (engine/stage.ts) */
export const SUN = 1280, SUNW = SUN + 1024;
const SHADE = `uniform mat4 LP; uniform highp sampler2DShadow sh;
float sunAt(vec3 q){ return texture(sh,vec3(q.x*${(SUN / SUNW).toFixed(7)},q.y,q.z)); }
float edge0(vec3 q){ vec3 r=abs(q*2.-1.-lapse.xyz)*lapse.w; return smoothstep(.72,.99,max(max(r.x,r.y),r.z)); }
// one look at it, for what is small; and a softer one
float sunHere(vec3 w){ vec3 q=(LP*vec4(w,1.)).xyz*.5+.5; if(any(lessThan(q,vec3(.004)))||any(greaterThan(q,vec3(.996)))) return 1.; return mix(sunAt(q),1.,edge0(q)); }
const vec2 ROUND[5]=vec2[5](vec2(0.),vec2(1.,.3),vec2(-.3,1.),vec2(-1.,-.3),vec2(.3,-1.));
float sunOn(vec3 w,bool soft){ vec3 q=(LP*vec4(w,1.)).xyz*.5+.5; if(any(lessThan(q,vec3(.004)))||any(greaterThan(q,vec3(.996)))) return 1.; float s=0.; for(int i=0;i<5;i++){ s+=sunAt(q+vec3(ROUND[i]*(1.1/1024.),0.)); if(!soft) break; } return mix(soft?s*.2:s,1.,edge0(q)); }
float shade(vec3 w){ return sunOn(w,true); }
`;
/** the sky as still water shows it: read from a small picture of all of it (SKY_F), painted again every second or two */
const SKYLOW = `uniform sampler2D dome; vec3 skyLow(vec3 d){ float u=max(d.y,.004), f=fogK.x*exp(-eye.y*fogK.y)/(fogK.y*max(u,.02))*.9+fogK.z*min(900.,60./u); return mix(textureLod(dome,vec2(atan(d.x,-d.z)/6.28318+.5,sqrt(clamp(d.y,0.,1.))),0.).rgb,airC(d),1.-exp(-f)); }
`;
/** for a layer of a place's own (engine/stage.ts): what every painter of the land is handed */
export const LAYER = { HEAD, AIR, SKY, SHADE };
export const SKY_V = HEAD + `out vec2 q; void main(){ q=vec2(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.); gl_Position=vec4(q,.99999,1.); }`;
/** the sky itself. `round`: all of it, in a small picture (SKYLOW reads it); else a piece of it as a camera sees it */
export const SKY_F = HEAD + AIR + SKY + `in vec2 q; out vec4 o; uniform mat3 look; uniform vec2 lens; uniform float round0; void main(){ bool all=round0>.5; float a=q.x*3.14159265, v=q.y*.5+.5, u=v*v, c=sqrt(max(0.,1.-u*u)); vec3 d=all?vec3(sin(a)*c,u,-cos(a)*c):normalize(look*vec3(q*lens,-1.)), s=sky(d,all?0.:1.); o=vec4(all?s:hazed(s,d),1.); }`;
/** the sky while things move: two pictures of it, a little wider than the view, painted every now and then by the painter above, and the one turning slowly into the other; the small round one where neither reaches.
 *  In each: which way it looked, and how wide. turn: is the first there, and how far it has turned into the second */
export const KEPT_F = HEAD + AIR + SKYLOW + `in vec2 q; out vec4 o; uniform sampler2D skyA, skyB; uniform mat3 look, lookA, lookB; uniform vec2 lens; uniform vec4 lensAB; uniform vec2 turn;
vec4 at(sampler2D s,mat3 L,vec2 l,vec3 d){ vec3 v=d*L; if(v.z>-.05) return vec4(0.); vec2 u=v.xy/(-v.z*l), m=abs(u); return vec4(textureLod(s,.5+.5*u,0.).rgb,smoothstep(.995,.90,max(m.x,m.y))); }
void main(){ vec3 d=look*vec3(q*lens,-1.); vec4 a=vec4(0.), b=a; if(turn.x>.5&&turn.y<1.) a=at(skyA,lookA,lensAB.xy,d); if(turn.y>0.) b=at(skyB,lookB,lensAB.zw,d); float kb=b.a*turn.y; vec3 c=b.rgb; if(kb<1.){ c=a.rgb; if(a.a<1.){ vec3 e=normalize(d); c=mix(under>.5?mix(airC(e),textureLod(dome,vec2(atan(e.x,-e.z)/6.28318+.5,sqrt(clamp(e.y,0.,1.))),0.).rgb,smoothstep(.10,.62,e.y)):skyLow(e),c,a.a); } c=mix(c,b.rgb,kb); } o=vec4(c,1.); }`;
/** what is slow to change along a land, painted once when it comes (`tone`, 2048 by 400, two of them). 0: how the ground lies in large patches, in smaller ones, its hue, its green; 1: where the grass has dried, how near worn ground is, how near bare sand, how thick the far woods are. It joins on to itself half way round, where nobody is */
export const TONES = HEAD + SUMS + ROWS + `out vec4 o; uniform int which; uniform vec4 bare[12];
vec4 tones(vec2 p){ bool a=which==0; vec4 t=vec4(0.); for(int i=0;i<3;i++){ if(i>0&&!a) break; float v=fb(i==0?a?p*.045+3.:p*.012+70.:i==1?p*.055+63.:p*.13+31.); if(i==1) t.z=v; else if(i==2||!a) t.w=v; else t.x=v; } if(a){ vec2 q=p*.31+11.; t.y=(ns(q)*.5+ns(q*2.03+7.)*.27)/.77; } else t.x=ns(p*.09+50.); return t; }
void main(){ float x=gl_FragCoord.x/2048.*${LONG}., q=A0-gl_FragCoord.y/400.*(A0+B0); vec2 p=vec2(x,sinh(q)*14.); float m=smoothstep(600.,680.,x); o=vec4(0.); for(int e=0;e<2;e++){ float k=e==0?1.-m:m; if(k>0.) o+=k*tones(p-vec2(${LONG}.*float(e),0.)); } if(which==1){ float a=2.,b=2.; for(int i=0;i<12;i++){ if(bare[i].w<.5) break; vec2 v=p-bare[i].xy; v.x=mod(v.x+${LONG / 2}.,${LONG}.)-${LONG / 2}.; float r=length(v)/bare[i].z; a=min(a,r); if(bare[i].w>1.5) b=min(b,r); } o.yz=vec2(a,b)*.5; } }`;
/** `grid`: how many places along it, metres between them, the first row and how many rows are left out; `sinks`: the coarse sheet lies a little lower where the fine one is */
export const LAND_V = HEAD + AIR + `uniform mat4 PV; uniform vec4 grid; uniform float sinks; out vec3 w; out vec2 slow; void main(){ int n=int(grid.x)+1; float i=float(gl_VertexID%n), j=float(gl_VertexID/n); float x=(floor(eye.x/5.)*5./grid.y-grid.x*.5+i)*grid.y, v=(grid.z+j*grid.w+.5)/400.; float q=A0-v*(A0+B0), z=sinh(q)*14.; float y=textureLod(hgt,vec2(x/${LONG}.+${(0.5 / NX).toFixed(7)},v),0.).r; if(sinks>.5&&abs(x-eye.x)<62.&&z<30.&&z>-54.) y-=.8; w=vec3(x,y,z); gl_Position=PV*vec4(w,1.); slow=vec2(thickOf(w),fb(w.xz*.0085-wind.xy*T*.016+2.)); }`;   // (slow: how thick the air is, and the cloud overhead: they change so slowly from place to place that the corners are enough)
export const LAND_F = HEAD + GL_PACKS + AIR + SKYLOW + SHADE + `in vec3 w; in vec2 slow; out vec4 o; uniform sampler2D toneA, toneB; uniform vec3 rock0,rock1,soil0,soil1,green; uniform vec4 K; uniform vec4 K2; uniform vec3 woods; uniform vec4 lie; uniform vec4 tread; uniform vec4 tread2;   // (lie: do dry stream beds cross it, how dusty, no trodden path; tread: how far its feet have come, how long a stride, how wide apart, how big a foot; tread2: how many toes)
// (K: cover, worn steps, the river's height, wood; K2: soil picture, green picture, moss, packs in)
vec3 lay(vec2 p,float l,float m){ return pk(p/m,l).xyz; }
// one surface at two sizes, u of the way from the one to the other: over half the ground only one of them is seen, and only that one is read
uniform float lite;   // (on a device that is hard put to it: one surface at a time)
vec3 two(vec2 p,float l,float m,float u){ if(lite>.5) u=step(.5,u); vec2 a=p/m, b=a*.5; vec3 o=vec3(0.); for(int i=0;i<2;i++){ float k=i==0?1.-u:u; if(k>0.) o+=k*pk(i==0?a:b,l).xyz; } return o; }
void main(){ vec2 p=w.xz; float d=distance(w,eye); vec4 g=texture(pic,uvOf(p)); vec3 N; N.xz=(g.xy*2.-1.); N.y=sqrt(max(.02,1.-dot(N.xz,N.xz))); float steep=1.-N.y, off=abs(p.y+.35*sin(p.x*.19)+.2*sin(p.x*.53))+99.*lie.z;
  vec2 tq=vec2(p.x/${LONG}.,uvOf(p).y), mq=p*.31+11.; vec4 ta=texture(toneA,tq), tb=texture(toneB,tq); float big=ta.x, mid=ta.y*.77+ns(mq*4.1+3.)*.15+ns(mq*8.3)*.08, fine=ns(p*2.3+5.);
  float wa=9.; if(lie.x>.5){ float q=p.x+p.y*.95-5.*sin(p.y*.16)+2.*sin(p.y*.47+1.); wa=abs(mod(q+40.,80.)-40.); }
  // strokes of paint, as large on the page near by as far off
  float Lg=log2(max(d,1.6)*.075+.05), f=floor(Lg), u=smoothstep(.25,.75,Lg-f), s0=exp2(-f), s1=s0*.5; vec2 k=mat2(.94,.34,-.34,.94)*vec2(p.x,p.y+w.y*.8)*vec2(1.5,1.05), kx=dFdx(k), ky=dFdy(k); float tint=0.; for(int i=0;i<2;i++){ float a=i==0?1.-u:u, z=i==0?s0:s1; if(a>0.) tint+=a*dab(k*z,3.+f+float(i),kx*z,ky*z); }
  float bank=K.z>-50.?w.y-K.z:9., rk=smoothstep(.16,.34,steep+.16*(tint-.5)+.22*(big-.5)), n=big*.55+mid*.45, thr=mix(.27,.73,K.x), gr=smoothstep(-.055,.055,thr-n+.10*(tint-.5)+.05*(fine-.5));
  float path=smoothstep(1.25,.35,off+.9*(mid-.5)+.3*(fine-.5)); gr*=1.-.88*path; gr*=smoothstep(.10,.45,bank+.3*(mid-.5)); float mud=smoothstep(.75,.05,bank+.25*(mid-.5));
  float wn=1.0*(mid-.5)+.5*(fine-.5), worn=smoothstep(1.12,.72,tb.y*2.+wn), pale=smoothstep(1.12,.72,tb.z*2.+wn); gr*=1.-.95*worn; mud*=1.-.8*pale;
  // rock, in beds; soil; what covers it
  vec3 cr=rock0; if(rk>0.){ float bed=K.y>0.?ns(vec2(w.y*1.7+.6*ns(p*.05),3.))*.6+ns(vec2(w.y*5.3,9.))*.4:ns(vec2(w.y*.16+3.*ns(p*.03),dot(p,vec2(.05)))); cr=mix(rock0,rock1,smoothstep(.22,.78,bed*.7+.3*tint)); }
  vec3 cs=mix(soil0,soil1,smoothstep(.28,.72,mid+.35*(tint-.5))); cs=mix(cs,soil1*.94,path*.35); cs=mix(cs,soil0*.72,mud); cs=mix(cs,mix(cs,soil1*.92,.5),worn*(1.-pale)); if(pale>0.){ float rip=.5+.5*sin(p.x*1.1+p.y*5.2+3.*ns(p*.35)*3.); cs=mix(cs,(soil1*.55+vec3(.42,.38,.30)*.62)*(.93+.12*rip*exp(-d*.035)+.10*(big-.5)),pale); } if(lie.x>.5){ float s=smoothstep(3.4,1.6,wa+.9*(mid-.5)); vec2 r=vec2(p.x+p.y*.95,p.y); float rip=.5+.5*sin(r.x*5.+2.*ns(p*1.1)*3.); cs=mix(cs,soil1*vec3(1.16,1.14,1.08)*(.92+.12*rip*exp(-d*.06)),s); cs=mix(cs,soil0*.62,smoothstep(.5,.0,abs(wa-3.3+.9*(mid-.5)))*.5); } cr=mix(cr,cs,.35*(1.-smoothstep(.2,.5,steep)));
  vec3 cg=mix(green*.52,green*.98,smoothstep(.3,.7,ta.w+.35*(tint-.5))); cg=mix(cg,soil1*vec3(1.,.98,.7),.26*smoothstep(.45,.7,tb.x));
  { float hue=ta.z; cg*=mix(vec3(1.26,1.06,.66),vec3(.74,.96,1.16),smoothstep(.32,.68,hue)); }   // (never one green: warm where it is dry, cool where it is damp)
  cr=mix(cr,cg*.8,K2.z*(1.-smoothstep(.10,.55,steep))*smoothstep(.35,.6,mid+.2));
  // close by, the real surfaces, at two sizes so that no repeat shows
  float fd=exp(-d*.03), tone=0.; vec2 rel=vec2(0.); if(K2.w>.5){ float m=max(1.,exp2(max(0.,f))), hand=lite>.5?0.:smoothstep(9.,2.5,d); vec2 e=normalize(N.xz+1e-4); vec2 rp=mix(p,vec2(dot(p,vec2(-e.y,e.x)),w.y*1.05),smoothstep(.15,.4,steep));
    if(K.y<=0.&&(rk>.01||hand>.01)){ float z=.55+.9*(ns(p*.011+4.)-.5); rp=mat2(cos(z),sin(z),-sin(z),cos(z))*rp+1.4*vec2(ns(p*.11),ns(p*.11+7.))*m; }
    vec3 R=vec3(0.),S=vec3(0.),G=vec3(0.); for(int i=0;i<3;i++){ if(i==0?rk<=.01:rk>=.99||(i==1?gr>=.99:gr<=.01)) continue; vec3 v=two(i==0?rp:p,i==0?${L('rock')}:i==1?K2.x:K2.y,(i==0?3.4:i==1?1.1:1.25)*m,u); if(i==0) R=v; else if(i==1) S=v*vec3(.8,.8,.55); else G=v; } S=mix(S,S*.45+vec3(0.,0.,-.02),path*step(gr,.99)*step(rk,.99)); vec3 q=mix(mix(S,G,gr),R,rk); tone=q.z; rel=q.xy; float edge=smoothstep(.0,.5,gr)*smoothstep(1.,.5,gr); tone-=.10*edge*fd; tone*=1.-.65*pale;
    if(hand>.01){ vec3 h0=lay(rp*mat2(.8,.6,-.6,.8),mix(K2.x,K2.y,step(.5,gr)),.42); tone+=h0.z*.75*hand; rel+=h0.xy*.6*hand; } }   // (and what lies at your feet, at its own size)
  vec3 c=mix(mix(cs,cg,gr),cr,rk); c*=max(.25,1.+tone*mix(.85,1.25,max(fd,rk))); c*=mix(.93+.14*tint,.975+.05*tint,step(.5,lie.x));
  // the way it came: a print for every step, pressed in, with a lip pushed up round it, and water standing in it where the land is wet
  float hole=0.; if(tread.y>.01&&p.x<tread.x+.4&&p.x>tread.x-70.&&off<tread.z+tread.w*2.){ for(int e=0;e<2;e++){ float s=e==0?1.:-1., g0=(p.x/tread.y)+(e==0?0.:.5), i=floor(g0+.5), X=(i-(e==0?0.:.5))*tread.y; if(X>tread.x) continue; vec2 v=vec2(p.x-X,p.y-s*tread.z-.12*tread.w*sin(i*7.))/tread.w; float r=length(v*vec2(.82,1.)), a0=atan(v.y,v.x), R=tread2.x>.5?mix(.62,1.12,pow(max(0.,cos(a0)),.7)*(.42+.58*pow(abs(cos(a0*tread2.x*.62)),.8))):.98; float in0=smoothstep(R,R-.24,r), lip=smoothstep(R+.34,R+.04,r)*(1.-in0); hole=max(hole,in0); c*=1.-.40*in0; c*=1.+.07*lip; N=normalize(N+vec3(v.x,0.,v.y)*(lip*.32-.75*in0*smoothstep(.45,.95,r/R))); } gr*=1.-.8*hole; }
  // sand on the move: where a gust goes by, thin streams of it run along the ground
  if(lie.y>.4){ float a=dot(p,wind.xy), b=dot(p,vec2(-wind.y,wind.x)), g=smoothstep(.55,1.05,gust(p)); float s=ns(vec2(a*.55-T*4.6,b*3.1+2.*ns(vec2(a*.2-T*1.2,b*.3)))); c=mix(c,mix(soil1*1.18,glowC,.35),lie.y*.46*g*smoothstep(.48,.86,s)*(1.-rk)*(1.-.6*gr)); }
  // forest far off on the hills, crown by crown
  float wd=K.w*smoothstep(-120.,-190.,p.y)*(1.-smoothstep(.35,.62,steep))*smoothstep(1.,.55,w.y/max(40.,woods.x)+.5*(big-.5)); if(wd>.01){ vec2 q=p/vec2(9.,11.); float c0=0., c1=0.; for(int i=0;i<2;i++){ float v=fb(i==0?q+4.:q+4.+normalize(sunD.xz)*.22); if(i==0) c0=v; else c1=v; } float c2=ns(q*3.1); wd*=smoothstep(.30,.46,tb.w+.12); vec3 F=mix(green*vec3(.34,.44,.42),green*vec3(.86,1.,.72),smoothstep(-.10,.13,c0-c1)*.8+.2*c2); c=mix(c,F,wd); N=normalize(mix(N,vec3(N.x*.6,1.,N.z*.6),wd*.6)); }
  // light: the sun through moving cloud, the sky's own light, what stands between
  N=normalize(N+vec3(rel.x,0.,rel.y)*.55*mix(.35,1.,max(fd,rk*.8))); float cloud=mix(.42,1.,smoothstep(.36,.56,slow.y)); if(under>.5) cloud=.55+1.5*net(p+sunD.xz*w.y*-.6)*exp(-d*.03); float day=g.w*cloud*sunOn(w,d<24.&&lite<.5); float l=clamp(dot(N,sunD)/mix(1.,sunD.y,.72),0.,1.35); float open=g.z*(1.-.25*mud); vec3 lit=shadeC*(.40+.66*open)*(.86+.14*N.y)+lightC*.66*l*day; float sit=1.; for(int i=0;i<6;i++){ if(feet[i].w==0.) continue; vec2 v=p-feet[i].xy; float c0=feetR[i].x, s0=feetR[i].y; v=vec2(v.x*c0+v.y*s0,-v.x*s0+v.y*c0)/abs(feet[i].w); sit*=1.-.50*exp(-(v.x*v.x*9.+v.y*v.y*70.)); } lit*=mix(vec3(sit),vec3(1.),.12); vec3 col=c*lit*1.0;   // (under a body the sky is hidden)
  col+=c*glowC*.05*max(0.,N.y)*day;
  // wet: darker, and where it has gathered the sky lies in it
  float wet=fogK.w; vec3 V=normalize(w-eye); float pool=wet*smoothstep(.50-.06*wet,.60-.06*wet,1.-n+.05*path+.14*(fine-.5)-.07)*(1.-gr)*(1.-rk)*smoothstep(.10,.03,steep); pool=max(pool,mud*.55*step(-50.,K.z)); pool=max(pool,hole*smoothstep(.35,.7,wet)*.8); col*=1.-.24*wet*(1.-gr)*(1.-path*.3); if(pool>.01){ vec2 dr=pour>.02&&d<26.?drops(p)*pour*.30*smoothstep(26.,12.,d):vec2(0.); vec3 r=reflect(V,normalize(vec3(rel.x*.08*(1.-pool)-dr.x,1.,rel.y*.08*(1.-pool)-dr.y))); float fr=.10+.90*pow(1.-max(0.,-V.y),4.); col=mix(col,skyLow(r)*.92,pool*fr); }
  if(wet>.3){ vec3 h=normalize(sunD-V); float gl=pow(max(0.,dot(N,h)),38.), fr=pow(1.-max(0.,-dot(V,N)),3.); col+=(wet-.3)*(1.-pool)*(glowC*gl*.55*day+mix(fogC,sky0,.4)*fr*.16*open*(.5+tint)); }
  o=vec4(airF(col,w,slow.x),1.); }`;
export const WATER_V = HEAD + AIR + `uniform mat4 PV; uniform float level; uniform vec2 reachZ; out vec3 w; void main(){ vec2 c=vec2(gl_VertexID%2,gl_VertexID/2); w=vec3(eye.x+(c.x*2.-1.)*640.,level,mix(reachZ.x,reachZ.y,c.y)); gl_Position=PV*vec4(w,1.); }`;
/** the river: the sky and the banks lie in it, broken by the wind and by the current; the bed shows where it is shallow; a thread of foam at the edge */
export const WATER_F = HEAD + AIR + SKYLOW + SHADE + `in vec3 w; out vec4 o; uniform vec3 deep, soil0, green; uniform float bankT; uniform vec4 ring[6];
void main(){ vec2 p=w.xz; float dep=w.y-high(p); if(dep<.0) discard; float d=distance(w,eye), g=gust(p); vec2 q=p*vec2(.55,1.3)-vec2(T*.42,0.); float e=.12; float h0=0., hx=0., hz=0.; for(int i=0;i<6;i++){ bool b=i>2; int j=b?i-3:i; vec2 z=q+(j==0?vec2(0.):j==1?vec2(e,0.):vec2(0.,e)); float v=b?.5*ns(z*2.7+T*.3):ns(z); if(j==0) h0+=v; else if(j==1) hx+=v; else hz+=v; } vec2 s=vec2(hx-h0,hz-h0)/e*(.020+.05*g); vec2 q2=p*vec2(3.1,6.5)-vec2(T*1.1,0.); s+=(vec2(ns(q2),ns(q2+40.))-.5)*(.015+.09*g)*exp(-d*.02);
  if(pour>.02&&d<44.) s+=drops(p)*pour*.42*smoothstep(44.,14.,d);
  float foam=0.; for(int i=0;i<6;i++){ if(ring[i].w<=0.) continue; vec2 v=p-ring[i].xy; float r=length(v), R=ring[i].z, x=(r-R)/.22, z=exp(-x*x)*ring[i].w; s+=v/max(r,.1)*z*.35*sin(x*3.); foam+=z*.25; }
  vec3 V=normalize(w-eye), N=normalize(vec3(-s.x,1.,-s.y)), r=reflect(V,N); r.y=abs(r.y)+.004; float fr=.05+.95*pow(1.-max(0.,dot(-V,N)),4.5);
  // what is reflected: the sky, or the far bank and the hills if the ray meets them
  vec3 R=skyLow(r), X=w; float t=1.5, hit=0.; for(int i=0;i<14;i++){ vec3 x=w+r*t; if(x.z<-880.||x.y>260.) break; float y=high(x.xz)+bankT*smoothstep(-13.,-20.,x.z)*smoothstep(.42,.62,ns(x.xz*.07+4.)); if(y>x.y){ hit=1.; X=x; break; } t*=1.42; }
  float t0=0., t1=0.; for(int i=0;i<2;i++){ if(i==0&&hit<.5) continue; float v=thickOf(i==0?X:w); if(i==0) t0=v; else t1=v; } if(hit>.5) R=mix(R,airF(mix(soil0,green,.7)*.42*shadeC*1.5,X,t0),.88);
  vec3 bed=mix(soil0*1.05,deep,smoothstep(.05,1.1,dep)); float day=shade(w)*texture(pic,uvOf(p)).w; vec3 c=bed*(shadeC*.9+lightC*.42*day); c=mix(c,R,clamp(fr*1.05,0.,1.)); c+=glowC*pow(max(0.,dot(r,sunD)),260.)*1.2*day;
  float edge=smoothstep(.13+.05*ns(p*2.+T*.3),.02,dep)*(.35+.65*ns(p*vec2(5.,9.)+T*.6)); c=mix(c,mix(fogC,vec3(1.),.35)*(.7+.3*day),clamp(edge*.55+foam,0.,.7)); o=vec4(airF(c,w,t1),smoothstep(.0,.07,dep)); }`;
/** what grows, and the stones: one shape set out many times. A leaf and a blade are lit at their corners and not in every pixel: there are thousands of them, each a few pixels large (`lit`: what its colour is multiplied by; `glow`: what is added; `mist`: the air before it) */
export const PLANT_V = HEAD + AIR + SHADE + `layout(location=0) in vec3 P; layout(location=1) in vec3 Nn; layout(location=2) in vec2 U; layout(location=3) in vec4 I; layout(location=4) in vec4 At; layout(location=5) in vec4 Q; uniform mat4 PV; uniform float flat0; out vec3 w; out vec3 n; out vec2 uv; flat out vec4 inf; out vec4 q; out vec2 ground; out float fy; out vec3 lit; out vec3 glow; out vec4 mist;
void main(){ float c=cos(Q.x), s=sin(Q.x), S=At.w; vec3 p=P; if(I.x>2.5&&I.x<4.5){ p*=vec3(1.+.45*Q.y,1.-.30*Q.w,1.-.25*Q.y); } vec3 o=vec3(p.x*c-p.z*s,p.y,p.x*s+p.z*c)*S; n=vec3(Nn.x*c-Nn.z*s,Nn.y,Nn.x*s+Nn.z*c); vec2 b=At.xz; float y=max(P.y,0.); if(S>3.&&I.x<1.5) o.xz+=vec2(sin(Q.x*7.),cos(Q.x*5.))*S*y*(.03+.11*Q.w*Q.w);   // (no two trunks stand alike: each leans a little its own way)
  if(flat0<.5){ float g=gust(b+o.xz);   // (for the sun's map they stand still: it is kept)
  // the wind: the whole of it leans, a tree a little and late, grass all the way; each leaf shivers
  float bend=(S>3.?.05:.42)*g*y*y*S*(I.x>2.5?0.:1.); if(under>.5&&I.x<2.5) bend=S*y*y*(.16+.26*sin(T*.75+b.x*.35+b.y*.2)+.07*sin(T*1.9+b.x+y*4.)); o.xz+=wind.xy*bend; o.y-=bend*bend/max(S,.2)*.5; float fl=I.z*g*(S>3.?.10:.05)*(S>3.?1.:S*2.); o+=vec3(sin(T*3.1+Q.y*9.+P.x*17.),.6*sin(T*3.9+P.z*21.+Q.y*5.),cos(T*2.7+P.y*13.+Q.w*7.))*fl;
  // (what stands where somebody walks is pressed aside and down)
  if(S<2.6&&I.x>.5&&I.x<2.5) for(int i=0;i<6;i++){ float l=feet[i].w; if(l<=0.) continue; vec2 v=b-feet[i].xy; float k0=feetR[i].x, s0=feetR[i].y; vec2 z=vec2(v.x*k0+v.y*s0,-v.x*s0+v.y*k0)/(l*vec2(.42,.15)+.12); float k1=smoothstep(1.15,.45,length(z))*y; vec2 out0=normalize(vec2(z.x*.3-.4,z.y)+1e-4); out0=vec2(out0.x*k0-out0.y*s0,out0.x*s0+out0.y*k0); o.xz+=out0*k1*S*.6; o.y*=1.-.72*k1; }
  }
  if(I.x>4.5){ float z0=sin(T*(9.+3.*Q.w)+Q.y*20.+P.x*4.)*(.5-P.x)*.10*S; o+=vec3(-s,0.,c)*z0; }
  w=At.xyz+o; uv=U; inf=I; q=vec4(Q.yzw,I.w); vec4 k=textureLod(pic,uvOf(b),0.); ground=k.zw; fy=P.y; gl_Position=PV*vec4(w,1.); lit=vec3(1.); glow=vec3(0.); mist=vec4(0.); if(flat0>.5) return;
  vec3 V=normalize(w-eye); mist=vec4(airC(V),1.-exp(-thickOf(w))); if(I.x<.5||I.x>2.5) return;
  vec3 N=normalize(n); float trans=I.x<1.5?.75:.6, open=I.w, day=ground.y*(abs(b.x-eye.x)>70.?1.:sunHere(w+N*.03))*mix(1.,smoothstep(.15,.75,open),.75), l=dot(N,sunD), lw=clamp(l*.62+.38,0.,1.); lit=(shadeC*(.34+.70*open*mix(.6,1.,ground.x))*(.82+.18*N.y)+lightC*.74*lw*day)*1.1+vec3(1.05,1.12,.45)*lightC*trans*pow(max(0.,dot(V,sunD)),3.)*.45*day*open; glow=glowC*.05*pow(1.-max(0.,dot(N,-V)),3.)*day*(1.-trans); }`;
export const PLANT_F = HEAD + GL_PACKS + AIR + SHADE + `in vec3 w; in vec3 n; in vec2 uv; flat in vec4 inf; in vec4 q; in vec2 ground; in float fy; in vec3 lit; in vec3 glow; in vec4 mist; out vec4 o; uniform vec3 col, alt, bark, moss; uniform vec4 G; uniform float flat0;   // (G: packs in, how mossy, the river's height, wet; flat0: only its shape, for the sun's map)
// a trunk that lies on the ground, so that it is never one dark bar: how much of the sun a side gets that faces it by l, turning softly round; and what the sunlit ground gives back to the side in the shade
float lain(float l){ return clamp(l*.78+.22,0.,1.); }
vec3 given(float up){ return vec3(.20,.155,.09)*(.75-.45*up); }
void main(){ float A=1., tn=0.; if(inf.x>.5&&inf.x<1.5){ if(G.x>.5){ vec4 l=pk(uv,inf.y); float f=max(fwidth(l.w),.05); A=clamp((l.w-.34)/f+.5,0.,1.); tn=l.z; } else { vec2 c=fract(uv*2.)-.5; A=step(length(c*vec2(1.6,1.)),.48); } if(A<.04) discard; } if(flat0>.5){ if(A<.5) discard; o=vec4(1.); return; }
  if(inf.x>.5&&inf.x<2.5){ vec3 c=mix(col,alt,q.y); if(inf.x<1.5) c*=(1.+.16*q.x)*(1.+1.35*tn); else c*=(1.+.2*q.x)*mix(.55,1.18,fy); o=vec4(mix(c*lit+glow,mist.rgb,mist.a),A); return; }
  vec3 N=normalize(n), V=normalize(w-eye); vec3 c; float open=q.w; bool down=inf.x<.5&&inf.y>.5; float day=ground.y*sunOn(down?w+N*.06+sunD*.8:w+N*.03,distance(w,eye)<24.);
  if(down&&uv.x>3.){ float k=ns(w.zy*5.+w.x)*.6+ns(w.zy*17.+w.x*3.)*.4; c=col*vec3(.66,.58,.52)*mix(.45,1.35,k); c=mix(c,moss*(.9+.4*k),G.y*smoothstep(.55,.9,N.y+.4*k)*.7); }   // (the earth that came up with its roots)
  else if(down){ float up=N.y, k=ns(vec2(uv.x*22.,uv.y*5.)); c=col*mix(.80,1.30,k)*(1.+.2*q.x); if(G.x>.5){ vec4 l=pk(vec2(uv.x*4.,uv.y*3.2),${L('bark')}); tn=l.z; N=normalize(N+vec3(l.x,0.,-l.x)*.45); } c*=1.+tn*1.1; c=mix(c,moss*(1.05+.45*k+.5*tn),G.y*smoothstep(.30,.62,up*.55+.22*tn+.55*(ns(w.xz*2.3+w.y)-.35))); }   // (a trunk that lies on the ground: its own bark, the long way of it, and moss where the rain falls on it)
  else if(inf.x<.5){ c=bark*(.85+.3*q.x*.5); if(G.x>.5){ vec4 l=pk(vec2(uv.x*2.,uv.y*6.),${L('bark')}); tn=l.z; N=normalize(N+vec3(l.x,0.,-l.x)*.6); } c*=1.+tn*1.3; c=mix(c,moss*.8,G.y*smoothstep(.45,.7,ns(w.xz*3.+w.y)+.3*N.y)*.7); }
  else if(inf.x>4.5){ c=mix(vec3(.62,.72,.70),vec3(.16,.30,.34),smoothstep(.05,.8,N.y))*(1.+.25*q.x)*1.15; open=.95; }
  else if(inf.x>3.5) c=mix(vec3(.76,.80,.72),vec3(.50,.60,.57),uv.x)*(.92+.16*ns(w.xz*60.));
  else { float t=ns(w.xz*1.3+w.y*2.); c=col*(.72+.4*t+.2*q.x); if(inf.y>1.5) c=mix(alt,alt.brg*vec3(1.1,.9,.9),step(.55,q.y+.3*q.x))*(.7+.5*t); else if(inf.y>.5){ float b0=ns(vec2(w.y*2.3+.7*ns(w.xz*.8),3.)); c*=mix(.66,1.22,smoothstep(.25,.75,b0)); } if(G.x>.5){ vec3 a=abs(N); vec4 l=a.y>.6?pk(w.xz/1.7,${L('rock')}):a.x>a.z?pk(vec2(w.z,w.y)/1.7,${L('rock')}):pk(vec2(w.x,w.y)/1.7,${L('rock')}); c*=1.+l.z*1.1; N=normalize(N+vec3(l.x,l.y,0.)*.35); } c=mix(c,moss*(.75+.5*t),G.y*smoothstep(.30,.75,N.y+.5*(ns(w.xz*4.)-.5))); if(G.z>-50.) c*=mix(.55,1.,smoothstep(.0,.25,w.y-G.z)); open=mix(.45,1.,open); }
  float l=dot(N,sunD), lw=down?lain(l):max(0.,l); vec3 li=shadeC*(.34+.70*open*mix(.6,1.,ground.x))*(.82+.18*N.y)+lightC*.74*lw*day; if(down) li+=lightC*given(N.y)*ground.y*(.5+.5*day); vec3 a=c*li*1.1; a+=glowC*.05*pow(1.-max(0.,dot(N,-V)),3.)*day;
  o=vec4(mix(a,mist.rgb,mist.a),1.); }`;
/** what hangs or falls in the air near us: motes, seeds and dust, or rain */
export const FLY_V = HEAD + AIR + `uniform mat4 PV; uniform vec3 right; uniform vec3 upv; uniform vec4 F; out vec2 q; out float a; float h1(float n){ return fract(sin(n*91.7)*4375.5); }
void main(){ float i=float(gl_InstanceID); q=vec2(gl_VertexID%2,gl_VertexID/2)*2.-1.; bool rain=i<F.x; if(under>.5) rain=false; vec3 b=rain?vec3(16.,9.,16.):vec3(15.,6.,15.), p=vec3(h1(i),h1(i+.31),h1(i+.77))*b; float g=wind.z; if(rain) p+=vec3(wind.x*1.4*g,-8.5-1.5*h1(i+.5),wind.y*1.4*g)*T; else p+=vec3(wind.x*(.25+1.2*g*F.z),-.05+.05*h1(i+.5),wind.y*(.25+1.2*g*F.z))*T+vec3(sin(T*.7+i),.6*sin(T*.5+i*1.7),cos(T*.6+i))*.22; vec3 o=eye-b*.5; p=o+mod(p-o,b); float d=distance(p,eye); a=smoothstep(.8,2.4,d)*smoothstep(8.,5.,d)*(rain?.34:.55*(.4+.6*h1(i+.2))); if(!rain) a*=.35+.65*max(0.,dot(normalize(p-eye),sunD)); float s=.004+.009*h1(i+.9)*h1(i+.9); vec3 u=rain?vec3(wind.x*.1*g,1.,wind.y*.1*g)*.17:upv*s; gl_Position=PV*vec4(p+right*q.x*(rain?.0035:s)+u*q.y,1.); }`;
export const FLY_F = HEAD + AIR + `in vec2 q; in float a; out vec4 o; void main(){ float d=length(q*vec2(1.,1.)); if(d>1.) discard; o=vec4(mix(glowC,vec3(1.),.3),a*smoothstep(1.,.2,d)); }`;
/** the last wash: the bright parts spread a little, light streams from the sun if it is before us, the darks are kept, the corners fall away */
export const WASH_V = HEAD + `out vec2 q; void main(){ q=vec2(gl_VertexID==1?2.:0.,gl_VertexID==2?2.:0.); gl_Position=vec4(q*2.-1.,0.,1.); }`;
export const SMALL_F = HEAD + `in vec2 q; out vec4 o; uniform sampler2D pic; uniform vec2 px; uniform vec4 go; void main(){ vec3 c=vec3(0.); if(go.z>1.5){ vec3 b=texture(pic,q).rgb, r=vec3(0.); vec2 s=(go.xy-q)*.07, p=q; float w=1.; for(int i=0;i<12;i++){ p+=s; r+=w*texture(pic,clamp(p,.002,.998)).rgb; w*=.90; } o=vec4(b+r*.14*go.w,1.); return; } if(go.z<.5){ for(int i=0;i<4;i++) c+=texture(pic,q+px*(vec2(i%2,i/2)*2.-1.)).rgb; c*=.25; float l=max(c.r,max(c.g,c.b)); o=vec4(c*smoothstep(.62,1.,l),1.); return; } float t=0.; for(int i=-5;i<=5;i++){ float w=exp(-float(i*i)*.09); c+=w*texture(pic,q+go.xy*float(i)).rgb; t+=w; } o=vec4(c/t,1.); }`;
export const WASH_F = HEAD + `in vec2 q; out vec4 o; uniform sampler2D pic; uniform sampler2D glow; uniform vec4 G; uniform vec3 tintD;   // (G: colour, darks, bloom, how much the corners fall away)
void main(){ vec3 c=texture(pic,q).rgb; vec3 b=texture(glow,q).rgb; c=1.-(1.-c)*(1.-min(b*G.z*.55,.9)); float l=dot(c,vec3(.3,.59,.11)); c=mix(vec3(l),c,G.x); c=mix(c,c*c*(3.-2.*c),(G.y-.9)*1.1); c+=tintD*.035*smoothstep(.35,.0,l); vec2 v=q-.5; c*=1.-G.w*dot(v,v)*1.1; o=vec4(c,1.); }`;
/** what a country has or has not, as far as its painters' texts go: dry stream beds, rock in steps, forest far off, sand on the move */
export interface Lie { wash: boolean; step: boolean; wood: boolean; dusty: boolean }
/** The same painter, for one kind of country and no other: under the sea or not, with the ground's own `lie`. What is only for the others is left out of its text, and so is not made ready for nothing. `lite`, for a device that is hard put to
 *  it: the ground with one surface at a time and one look at the sun */
export const only = (t: string, under: boolean, lite?: boolean, L?: Lie) => { let q = t.replaceAll('under>.5', String(under)); if (lite !== undefined) q = q.replace('uniform float lite;', `const float lite=${lite ? '1.' : '0.'};`); if (lite) q = q.replace('if(hand>.01){', 'if(false){').replace('(rk>.01||hand>.01)', 'rk>.01'); if (L) q = q.replaceAll('lie.x>.5', String(L.wash)).replaceAll('K.y>0.', String(L.step)).replaceAll('K.y<=0.', String(!L.step)); if (L && !L.wood) q = q.replace('if(wd>.01){', 'if(false){'); if (L && !L.dusty) q = q.replace('if(lie.y>.4){', 'if(false){'); return q; };
