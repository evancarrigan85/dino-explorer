// The land's own shaders (index.ts). They work nothing out that could be baked: the ground's colour, its strokes and its shade are looked up; what is left is the hour's light, the water, and the wind.
// Looks into pictures for one pixel: dry land 4 (the square, the strokes twice, the shade of what moves), land under water 5 (the strokes twice for the ripples, the map of the water, the square, the shade), a leaf 2. While a square comes in, one more.
import { BASE, CARD, FINE, LOWEST, RANGE, TILE, WET, WINDOW } from './tiles';
const F = (n: number) => { const s = String(n); return /[.e]/.test(s) ? s : s + '.'; }, [NX, NY] = WINDOW, num = (s: string) => s.replace(/@(\w+)@/g, (_, k: string) => F(({ TILE, FINE, WET, BASE, NX, NY, LOWEST, RANGE, SLOTS: NX * NY } as Record<string, number>)[k]));

export const GROUNDV = `layout(location=0) in vec3 at; layout(location=1) in vec4 how; layout(location=2) in vec4 run; out vec3 P; out vec4 K,R; out vec2 S;
void main(){ P=at*vec3(1./64.,1./64.,.001); S=vec2(P.x,P.y-UP*P.z); K=how; R=run; gl_Position=onPage(P); }`;
const SQUARES = num(`uniform sampler2D tFine,tWet,tBase,tHand; uniform vec4 squares, whole; uniform float have[${NX * NY}];
/* the painted land where something is seen (X, Y-UP*Z). The whole page has one size, so which of its copies to look into is one number */
vec4 painting(vec2 s){ vec2 t=(s-squares.xy)/@TILE@, i=floor(t), q=mod(i,vec2(@NX@,@NY@)); float h=have[int(q.x+.5)+int(q.y+.5)*${NX}]; float l=clamp(log2(@FINE@*most.w)-.35,0.,3.); vec4 c=vec4(.5);
  if(h>0.){ vec2 e=vec2(.5*exp2(ceil(l))/(@TILE@*@FINE@)); c=textureLod(tFine,(q+clamp(t-i,e,1.-e))/vec2(@NX@,@NY@),l); } if(h<1.) c=mix(textureLod(tBase,(s-whole.xy)*whole.zw,max(0.,log2(@BASE@*most.w))),c,h); return c; }
/* the map of the water: what it shows upside down, and how high the ground is under it. w below 0 where it has not come */
vec4 glass(vec2 s,out float there){ vec2 t=(s-squares.xy)/@TILE@, i=floor(t), q=mod(i,vec2(@NX@,@NY@)); there=have[int(q.x+.5)+int(q.y+.5)*${NX}]; if(there<=0.) return vec4(.62,.68,.66,0.); vec2 e=vec2(.5/(@TILE@*@WET@)); return textureLod(tWet,(q+clamp(t-i,e,1.-e))/vec2(@NX@,@NY@),0.); }
/* the hand: strokes that lie the way things lie here. There are eight ways; between two of them, a little of each */
vec2 hand(vec2 s,vec4 k){ float a=.5*atan(k.y,k.x)/.3926991, i=floor(a), f=smoothstep(.2,.8,a-i), l=max(0.,log2(128.*most.w)); vec2 o=vec2(0.); float a0=i*.3926991, a1=a0+.3926991; vec2 d=vec2(cos(a0),sin(a0)); o=textureLod(tHand,vec2(dot(s,d),dot(s,vec2(-d.y,d.x)))*.25+i*.37,l).rg*(1.-f); d=vec2(cos(a1),sin(a1)); return o+textureLod(tHand,vec2(dot(s,d),dot(s,vec2(-d.y,d.x)))*.25+(i+1.)*.37,l).rg*f-.5; }
float h2(vec2 p){ vec3 q=fract(p.xyx*vec3(.1031,.1030,.0973)); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }
/* rain where it lands: one ring to a place, that opens and goes */
float rings(vec2 s,float rain){ float o=0.; for(int k=0;k<2;k++){ vec2 g=s*vec2(1.,1.7)/(k==0?1.05:.74)+float(k)*17., i=floor(g), f=g-i; float n=deep.w*(1.1+.5*h2(i+3.))+h2(i)*9., j=floor(n), u=n-j; vec2 c=.3+.4*vec2(h2(i+j*1.7),h2(i+j*2.3+5.)); float r=length(f-c), w=max(.035,1.6*most.w); o+=step(h2(i+j*3.1),rain*.8)*smoothstep(w,0.,abs(r-.30*u))*(1.-u)*(1.-u); } return o; }
`);
export const GROUNDF = SQUARES + `in vec3 P; in vec4 K,R; in vec2 S; uniform vec3 deepC,shalC,fleckC;
void main(){ float lv=fall.z, near=smoothstep(7.,22.,deep.z), sun; vec3 c;
  if(P.z<lv+.32){   // it may be under water, or wet
    // water lies in strokes along the page and is carried by its own run: two of them, taken in turn, so that they never stretch
    float v=clamp(length(R.xy),0.,1.), ph=deep.w*.16, f1=fract(ph), f2=fract(ph+.5), m=abs(1.-2.*f1), l=max(0.,log2(70.*most.w)); vec2 go=R.xy*4.2, wd=vec2(deep.w*(.10+.35*fall.w),0.); vec3 a=textureLod(tHand,(S-go*(f1-.5)-wd)*vec2(.115,.30),l).rgb, b=textureLod(tHand,(S-go*(f2-.5)-wd)*vec2(.115,.30)+.43,l).rgb, r=mix(a,b,m)-.5; r.xy*=1./(1.-.42*(1.-abs(1.-2.*m)));
    vec2 rip=vec2(r.y*.5+r.x*.5,r.x)*(.55+.45*v+.8*fall.w); float there; vec4 w=glass(S+rip*vec2(.10,.07),there); float z=there>0.?mix(P.z,w.a*${F(RANGE)}+(${F(LOWEST)}),there):P.z, d=lv-z; vec4 g=painting(S+rip*.16*clamp(d,0.,1.)); float tooth=r.x*.8;
    if(d>0.){ vec3 Q=vec3(S.x,S.y+UP*lv,lv); float th=1.-exp(-d*1.9); vec3 wc=mix(shalC,deepC,smoothstep(.15,1.6,d+.35*r.x)); wc=mix(wc,wc*.45+vec3(.21,.18,.12),smoothstep(.02,.30,lv)*.55);   // (a flood is brown)
      vec3 bed=g.rgb*mix(vec3(1.),shalC*1.75,.5); vec3 body=mix(bed,wc,.22+.74*th); float open=mix(g.a,max(g.a,.72),.55*th); c=painted(body,vec3(0.,0.,1.),Q,open,tooth*.6,sun);
      // what stands over it, upside down, and the pale sky, both in broken strokes
      float sk=(.10+.26*smoothstep(-.06,.28,r.x))*smoothstep(.0,.30,d); c=mix(c,w.rgb*mix(airC.rgb,skyC.rgb*1.35,.35)*(.72+.28*sun),there>0.?clamp(sk+.30*(1.-smoothstep(.62,.80,dot(w.rgb,vec3(.33)))),0.,.62)*smoothstep(.0,.35,d):sk*.6);
      float gl=smoothstep(.20,.30,r.x+.22*r.y+.16*(r.z))*sun*(1.-sky.x); c+=fleckC*sunC.rgb*gl*.85*smoothstep(.05,.3,d);
      c=mix(c,airC.rgb*.96,smoothstep(.0,.010,d)*(1.-smoothstep(.014,.034+.03*r.x,d))*step(-.10,r.y+.5*r.x)*.70);   // (a bright broken line where water meets land)
      if(sky.x>.03) c+=(airC.rgb*.42)*rings(vec2(S.x,S.y),sky.x);
      c=airy(c,Q); }
    else { vec3 paint=g.rgb*mix(.62,1.,smoothstep(0.,.16+.10*r.x,-d))*(1.+.30*tooth*near); c=painted(paint,vec3(0.,0.,1.),P,g.a,tooth*.7,sun); if(sky.x>.03) c+=airC.rgb*.12*rings(S,sky.x*.7); c=airy(c,P); } }
  else { vec4 g=painting(S); vec2 t=near>0.?hand(S,K)*near:vec2(0.); float far=1.-smoothstep(14.,40.,deep.z); vec3 paint=g.rgb*(1.+(t.x*(.42-.22*far)+t.y*(.34-.24*far))*K.z); paint*=1.-.10*sky.x; c=painted(paint,vec3(0.,0.,1.),P,g.a,t.x,sun); c*=1.+(1.-sun)*t.y*.36*(1.-far); if(sky.x>.03) c+=airC.rgb*.10*rings(S,sky.x*.6); c=airy(c,P); }
  o=vec4(c,1.); }`;

// a crown, or a low plant, or a rosette on the water: a card with a leaf's edge, laid over the front of the round thing it stands for, so that what walks under it is under it
export const LEAFV = `layout(location=0) in vec2 a; layout(location=1) in vec4 at; layout(location=2) in vec4 how; layout(location=3) in vec4 tint; out vec3 P; out vec2 q; flat out vec4 T; flat out float kind; out float lit0;
void main(){ int c=int(how.x+.5); kind=how.y; T=vec4(mix(vec3(dot(tint.rgb,vec3(.3,.59,.11)))*vec3(1.04,1.,.84),tint.rgb,.66)*2.05,0.); float r=at.w, ph=dot(at.xy,vec2(.045,.02))-deep.w*1.5, g=fall.w*(.35+.65*sin(ph)*sin(ph))*(.8+.2*sin(deep.w*2.3+at.x)); lit0=1.;
  if(kind<1.5){ bool cone=kind>.5; float E=r*(cone?${F(CARD[1])}:${F(CARD[0])}); vec2 d=(a-.5)*2.*E; q=(vec2(float(c&3),float(c>>2))+vec2(a.x,a.y))*vec2(.25,256./float(textureSize(tLeaf,0).y));
    vec2 s=vec2(at.x+d.x,at.y-UP*at.z+d.y); float B=r*.92, C=.64*(cone?r*r*3.4:r*r*.42), k=1./(B*B)+1./C, b=d.y/C, e=d.y*d.y/C-(1.-d.x*d.x/(r*r*1.1)), y=(b+sqrt(max(0.,b*b-k*e)))/k; P.y=at.y+y*.82; P.z=(P.y-s.y)/UP; float up=clamp((at.z+(P.y-s.y)/UP-at.z)/12.,0.,1.); s.x+=g*(.10+.34*(1.-a.y))*(cone?.6:1.)+.04*fall.w*sin(deep.w*3.7+a.x*9.+at.y); P.x=s.x; gl_Position=onPage(vec3(P.x,P.y,P.z)); }
  else if(kind<2.5){ float n=float(c), u=(n<8.?0.:1.); q=vec2((mod(n,8.)+(how.z>.5?1.-a.x:a.x))*.125,(float(textureSize(tLeaf,0).y)-256.+(floor(n/8.)+1.-a.y)*128.)/float(textureSize(tLeaf,0).y)); vec2 s=vec2(at.x+(a.x-.5)*2.*r+g*.30*a.y*r+.03*fall.w*a.y*sin(deep.w*5.+at.x*3.),at.y-UP*at.z+r*.55-a.y*2.*r); P.x=s.x; P.y=max(at.y,s.y+UP*at.z)+.06; P.z=(P.y-s.y)/UP; lit0=landAt(at.xy).y; if(at.z<fall.z-.1) P.z=-9.; gl_Position=at.z<fall.z-.1?vec4(2.,2.,2.,1.):onPage(P); }
  else { float n=float(c); q=vec2((mod(n,8.)+a.x)*.125,(float(textureSize(tLeaf,0).y)-256.+(floor(n/8.)+a.y)*128.)/float(textureSize(tLeaf,0).y)); float z=fall.z+.02+.012*sin(deep.w*1.1+at.x*2.); vec2 d=(a-.5)*2.*r; P=vec3(at.x+d.x+.03*sin(deep.w*.7+at.y),at.y+d.y,z); gl_Position=onPage(P); P.y+=.03; } }`.replace('layout(location=0)', 'uniform sampler2D tLeaf; layout(location=0)');
export const LEAFF = `uniform sampler2D tLeaf; uniform vec4 win[8]; uniform vec2 winY[8]; uniform int wins; in vec3 P; in vec2 q; flat in vec4 T; flat in float kind; in float lit0;
void main(){ vec4 t=texture(tLeaf,q); float w=max(fwidth(t.a),.02), a=clamp((t.a-.26)/w+.5,0.,1.); if(a<.08) discard; vec2 s=vec2(P.x,P.y-UP*P.z);
  // a crown steps aside for an animal behind it, point by point, never as a veil
  if(kind<1.5){ float k=1.; for(int i=0;i<wins;i++) if(P.y>winY[i].x){ float d=length((s-win[i].xy)/win[i].zw); k=min(k,1.-winY[i].y*(1.-smoothstep(.55,1.15,d+.5*(t.g-.35)))); } if(k<.99&&fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))>k) discard; }
  float lit=clamp((t.a-.4)/.6,0.,1.), sun; vec3 c=painted(t.rgb*T.rgb,vec3(0.,0.,1.),P,min(lit,kind>1.5&&kind<2.5?lit0:1.),0.,sun); if(kind>2.5) c*=.96; o=vec4(airy(c,P),a); }`;

// rain, and blown sand: short lines, each where the clock says. They fall in the scene and not on the glass: what stands in front of them hides them
export const FALLV = `layout(location=0) in vec2 a; uniform vec2 kind; out float al; float h1(float n){ return fract(sin(n*12.9898)*43758.5453); }
void main(){ float n=float(gl_InstanceID)+1.; vec2 w=vec2(box.z-box.x,box.w-box.y)*1.08, h=vec2(h1(n),h1(n+.37)); vec2 c=vec2(box.x+box.z,box.y+box.w)*.5; bool rain=kind.x<.5; float sp=rain?1.9+.5*h1(n+.71):.10+.08*h1(n+.71), u=deep.w*sp+h1(n+.13), k=floor(u), f=u-k; h=fract(h+vec2(.618,.414)*k); vec2 g=h*w; g+=w*floor((c-g)/w+.5); vec3 P; vec2 d; float len;
  if(rain){ float top=7.*(1.-f); len=max(.75,11.*most.w*most.z)*(.7+.6*h1(n+.9)); float land=max(landAt(vec2(g.x,g.y)).x,fall.z); P=vec3(g.x-(top)*.22*fall.w,g.y,land+top); d=normalize(vec2(.18+.30*fall.w,1.)); al=sky.x*.34*smoothstep(0.,.1,f)*(.5+.5*h1(n+.5)); }
  else { len=(1.4+3.*h1(n+.9)); float land=landAt(g).x; P=vec3(g.x+(f-.5)*w.x*.35,g.y+.6*sin(f*7.+n),land+.12+.5*h1(n+.4)); d=normalize(vec2(1.,.10*sin(f*9.+n))); al=sky.z*.5*sin(3.14159*f); }
  float wide=max(.9*most.z*most.w,.012); vec2 s=d*(a.y-.5)*len+vec2(-d.y,d.x)*(a.x-.5)*wide*2.; vec4 q=onPage(P); q.xy+=vec2(s.x*cam.z,-s.y*cam.w); al*=step(float(gl_InstanceID),kind.y); gl_Position=al<.01?vec4(2.,2.,2.,1.):q; }`;
export const FALLF = `in float al; void main(){ o=vec4(airC.rgb,1.)*al; }`;
// mist: long low banks of it over the water and the low ground, that hardly move. Thin, and never over the whole page
export const MISTV = `layout(location=0) in vec2 a; out vec2 q; out vec2 m; flat out float al; float h1(float n){ return fract(sin(n*12.9898)*43758.5453); }
void main(){ float n=float(gl_InstanceID)+1.; const vec2 W=vec2(96.,150.); vec2 g=vec2(h1(n),h1(n+.37))*W+vec2(deep.w*(.35+.5*fall.w),0.), c=vec2(box.x+box.z,box.y+box.w)*.5; g+=W*floor((c-g)/W+.5); float r=8.+9.*h1(n+.7), z=0.; for(int i=-1;i<2;i++) z+=max(0.,landAt(g+vec2(float(i)*r*.5,0.)).x); z/=3.; vec2 far=abs(g-c)/W; al=sky.y*.62*(1.-smoothstep(.35,1.9,z))*smoothstep(.5,.42,max(far.x,far.y))*(.7+.3*sin(deep.w*.21+n)); m=(a-.5)*2.; q=(vec2(g.x,g.y)+m*vec2(r,r*.3))*vec2(.022,.06)+n*.31; vec3 P=vec3(g.x+m.x*r,g.y+max(0.,m.y)*r*.10,.25); vec4 s=onPage(vec3(g.x,g.y+.5,.25)); s.x+=m.x*r*cam.z; s.y-=(m.y*r*.17-.9)*cam.w; gl_Position=al<.01?vec4(2.,2.,2.,1.):s; }`;
export const MISTF = `uniform sampler2D tHand; in vec2 q; in vec2 m; flat in float al; void main(){ float k=1.-dot(m,m); if(k<=0.) discard; float n=texture(tHand,q-vec2(deep.w*.004,0.)).b; float a=al*k*smoothstep(.22,.75,n+.35*k)*.62; o=vec4(airC.rgb,1.)*a; }`;
// the land as a map (types.ts Kit.plan): its own triangles laid flat, once, when the scene opens. Height, and whether the sun comes there
export const PLANV = `layout(location=0) in vec3 at; uniform vec4 to; out vec3 P; void main(){ P=at*vec3(1./64.,1./64.,.001); gl_Position=vec4((P.xy-to.xy)*to.zw*2.-1.,0.,1.); }`;
export const PLANF = `uniform sampler2D tBase; uniform vec4 whole; in vec3 P; void main(){ o=vec4(P.z,smoothstep(.3,.6,textureLod(tBase,(vec2(P.x,P.y-UP*P.z)-whole.xy)*whole.zw,0.).a),0.,1.); }`;
