// What the animals are made of, and how light falls on it (paint.ts paints them; this is its light). Until the first day of 2027 all of it was lit alike: one soft light, one highlight of one width, and so a tooth, a hide
// and a coat of fur were the same clay. Here each stuff says how rough it is, and light does what it does on a thing like that.
//   In this painter's units `sunC` is what a white card facing the sun sends back, so a plain surface is colour x sunC x N·L, and a highlight from a paper is multiplied by pi first (that is done here).
//   The formulas are published, the code is ours:
//   `gloss`: the GGX highlight (Walter and others 2007) with Hammon's quick shadowing and Schlick's edge, as Google's Filament document sets them out. `settle`: bumps too small to see become roughness (Olano and Baker 2010).
//   `skyShare`: our own fit to how much of an even sky a surface of that roughness mirrors. `powder`, `powderSky`: Hapke's formula for a dusty surface, as Drumetz and others (arXiv 1903.12089) and Khuller and Emran (arXiv 2509.06224) give it.
//   `fibre`, `strands`: the shine of hair lies across it, in a pale band and a coloured one (Scheuermann 2004; Karis 2016). `through`: light through thin skin (Barré-Brisebois and Bouchard 2011), with the lengths Jensen and others measured in 2001.
// What is a guess: every number in STUFF and PARTS. They were set by eye, from nearest living kin and from scanned leather and cloth; no fossil says how a hide shone. Dust, mud and water on a body are a painter's, and claim nothing.
import type { Sheet } from '../draw';
import type { Body } from './plans';
import type { Swim } from './swim';
import { layer } from '../../textures/packs';

/** rough: how rough it looks, 0 a wet eye, 1 chalk · worn: how much smoother its rubbed tops are, crease: how much duller its creases · fuzz: how deep the small fibres stand on it, comb: how evenly they lie (1 every way, .3 wet or
 *  groomed), under: how dark the skin is beneath them · thin: how thick an ear, a web or a wing of it is, in millimetres (0: no light comes through) · dust: how much of its ground it carries · folds: how much loose skin it has · tile: how
 *  many metres one tile of its texture pack is (0: as the pack says) · bump: how uneven that pack is, its mean square slope */
export interface Stuff { rough: number; worn: number; crease: number; fuzz: number; comb: number; under: number; thin: number; dust: number; folds: number; bump: number }
export const STUFF = {
  hide: { rough: 0.55, worn: 0.16, crease: 0.22, fuzz: 0, comb: 1, under: 1, thin: 0, dust: 0.5, folds: 1, bump: 0.125 },          // a great animal's bare hide
  horned: { rough: 0.60, worn: 0.17, crease: 0.20, fuzz: 0, comb: 1, under: 1, thin: 0, dust: 0.6, folds: 0.7, bump: 0.152 },      // large scales with a boss, small ones between
  scale: { rough: 0.50, worn: 0.14, crease: 0.20, fuzz: 0, comb: 1, under: 1, thin: 2, dust: 0.2, folds: 0.35, bump: 0.093 },       // small scales
  wrinkled: { rough: 0.64, worn: 0.12, crease: 0.20, fuzz: 0.1, comb: 1, under: 0.9, thin: 6, dust: 0.8, folds: 1, bump: 0.125 },  // a rhinoceros, the bare skin of an elephant
  coat: { rough: 0.62, worn: 0.05, crease: 0.05, fuzz: 1.2, comb: 0.5, under: 0.62, thin: 1.4, dust: 0.10, folds: 0, bump: 0.033 }, // short hair
  shag: { rough: 0.74, worn: 0, crease: 0, fuzz: 2.2, comb: 0.62, under: 0.45, thin: 0, dust: 0.08, folds: 0, bump: 0.053 },        // long hair
  plume: { rough: 0.56, worn: 0.08, crease: 0.10, fuzz: 1, comb: 0.45, under: 0.45, thin: 1, dust: 0.08, folds: 0, bump: 0.010 },   // small feathers over a body
  slick: { rough: 0.38, worn: 0.10, crease: 0.14, fuzz: 0, comb: 1, under: 1, thin: 3, dust: 0, folds: 0, bump: 0.034 },            // smooth skin that lives in water
  skin: { rough: 0.50, worn: 0.03, crease: 0.10, fuzz: 0.12, comb: 1, under: 0.95, thin: 4, dust: 0.25, folds: 0, bump: 0.034 },   // a person's
} satisfies Record<string, Stuff>;
export type Kind = keyof typeof STUFF;
/** the other things a body has on it, by the number the sculptor gives them (`mat`): how rough, what it sends back head on, its fuzz, how evenly that lies */
export const PARTS: Record<number, [rough: number, f0: number, fuzz: number, comb: number]> = {
  2: [0.44, 0.045, 0, 1],      // horn, a claw, a beak (its tip is worn smoother)
  3: [0.32, 0.030, 0, 1],      // the inside of a mouth, a lip: wet
  4: [0.30, 0.050, 0, 1],      // a tooth, a tusk
  5: [0.60, 0.040, 1, 0.45],   // a plume, a tuft
  6: [0.50, 0.045, 0, 1], 7: [0.50, 0.040, 0, 1], 8: [0.60, 0.040, 0, 1],   // bone in the skin; a plate; what is dark and small
  9: [0.55, 0.040, 0.3, 0.6], 10: [0.56, 0.040, 1, 0.45], 11: [0.42, 0.040, 0, 1],   // a wing's skin; the small feathers over its root; a crest
  12: [0.34, 0.045, 0, 1], 13: [0.16, 0.040, 0, 1], 14: [0.28, 0.035, 0, 1], 17: [0.85, 0.040, 0.8, 1],   // a shell; an eye of many lenses; soft wet skin; a sponge
  18: [0.50, 0.045, 0.8, 0.35],   // a flight feather
  19: [0.72, 0.040, 0.5, 1], 20: [0.60, 0.040, 1.3, 0.5], 23: [0.42, 0.030, 0, 1], 24: [0.60, 0.040, 0, 1],   // a wrap of hide; the hair of a head; lips; wood
};
/** who lives in and out of the water: they are painted as if they had just come out of it */
const WET = /^(spinosaurus|suchomimus|baryonyx|irritator|halszkaraptor|c-embolomere|c-dendrerpeton|c-proterochampsa|c-anatosuchus|c-cerrejonisuchus|c-gavialimimus)/;
const HORNED = /^(triceratops|torosaurus|styracosaurus|pachyrhinosaurus|kosmoceratops|nasutoceratops)$/;
/** the horned dinosaurs, whose large scales a phone can show, and how many metres one tile of their skin is: smaller scales in Styracosaurus and its near kin. Of a kind with no skin of its own found it is inferred from its relatives */
export const hornedTile = (s: Sheet): number => HORNED.test(s.id) ? /^(styraco|pachyrhino|nasuto)/.test(s.id) ? 0.65 : 1.2 : 0;
export const kindOf = (s: Sheet, swims: boolean, scaled: boolean): Kind => s.pattern === ('person' as Sheet['pattern']) ? 'skin' : swims ? s.coat === 'feathers' ? 'plume' : s.coat !== 'scales' ? 'coat' : scaled ? 'scale' : 'slick'
  : s.coat === 'feathers' ? 'plume' : s.coat === 'shaggy' ? 'shag' : s.coat === 'fuzz' ? 'coat' : s.head === 'rhino' || s.head === 'mammoth' ? 'wrinkled' : hornedTile(s) ? 'horned' : (s.len ?? 0) > 4 ? 'hide' : 'scale';
/** how many numbers of it there are for each animal, and what they are called in the shader */
export const STUFF_LONG = 5 * 4, STUFF_GL = 'vec4 stf0; vec4 stf1; vec4 stf2; vec4 stf3; vec4 stf4;';
/** an animal's own: its stuff, how long it is, how wet, and where its skin folds (the base of the neck and which way that runs, the root of the tail, behind the shoulder; and for a tyrannosaur's face, which bore large flat scales, how many tiles of them there are to its length) */
export function stuffOf(s: Sheet, b: Body | Swim, pack: { deep: number }): number[] { const walks = 'spine' in b, t = STUFF[kindOf(s, !walks, !walks && (b as Swim).skin > 0)], sp = walks ? b.spine : null, n = sp && walks ? sp[b.neck] : null, e = sp ? sp[sp.length - 1] : null, h = sp && walks ? sp[b.hip] : null, l = n && e ? Math.hypot(e[0] - n[0], e[1] - n[1]) || 1 : 1;
  const at = walks ? (b.fore?.at ?? b.arm?.at) : null, folds = t.folds * Math.min(1, (s.len ?? 1) / 2);
  return [t.rough, t.worn, t.crease, t.bump * pack.deep * pack.deep, t.fuzz, t.comb, t.under, t.thin, s.len || 1, WET.test(s.id) ? 1 : 0, t.dust, walks ? folds : 0,
    ...(n && e ? [n[0], n[1], (e[0] - n[0]) / l, (e[1] - n[1]) / l] : [9, 9, 1, 0]), h ? h[0] - 0.09 : -9, at ? at[0] - 0.045 : -9, walks && s.head === 'tyrant' && s.coat === 'scales' ? (s.len || 1) / 0.62 : 0, l]; }

const parts = () => Object.entries(PARTS).map(([k, v]) => `if(k==${k}) return vec4(${v.map(q => q.toFixed(3)).join(',')});`).join(' ');
/** for paint.ts, after its noise: it reads what stands there already (the body's place `r`, its normal `n`, the sun, the sky, the Coat) */
export const LIGHT = `
// ---- what it is made of, and the light on it (body/light.ts)
float sq(float x){ return x*x; }
float top1=0., lea1=0., pit1=0., turn1=0., texels1=0.;   // (how worn or how deep in a crease this place is, from its pack; and the same of its loose skin; how deep in a fold; how far the skin turns in one pixel; how many points of its pack one pixel covers)
vec4 partOf(int k){ ${parts()} return vec4(.6,.04,0.,1.); }
// the one highlight. rr: roughness to the fourth (alpha squared); already times N·L
float gloss(vec3 N,vec3 V,vec3 L,float rr,float f0){ float a2=max(rr,1.6e-5), a=sqrt(a2), nl=max(dot(N,L),0.), nv=abs(dot(N,V))+1e-4; vec3 H=normalize(V+L), x=cross(N,H); float q=dot(N,H)*a, k=a/(dot(x,x)+q*q); return k*k*.5/mix(2.*nl*nv,nl+nv,a)*(f0+(1.-f0)*pow(1.-max(dot(L,H),0.),5.))*nl; }
float skyShare(float nv,float r,float f0){ return f0*(1.-.51*r*r)+.71*pow(1.-r,1.66)*pow(1.-nv,3.45); }
// anything made of many small things. x: what lies under it, lit already; c: its colour all together; d: how deep; p: 1, or fibre() for a coat that is combed one way
vec3 powder(vec3 x,vec3 c,float nl,float nv,float d,float p){ nl=max(nl,1e-3); nv=max(nv,.05); c=min(c,.96); vec3 g=(1.-c)/(1.+c), h=(1.+2.*nl)/(1.+2.*nl*g)*(1.+2.*nv)/(1.+2.*nv*g); return mix(.25*(1.-g*g)*nl/(nl+nv)*(p+h-1.),x,exp(-d*(nl+nv)/(nl*nv))); }
vec3 powderSky(vec3 x,vec3 c,float nv,float d){ nv=max(nv,.05); c=min(c,.96); vec3 g=(1.-c)/(1.+c); return mix((1.-g)/(1.+2.*g*nv),x,exp(-d*(1./nv+1.5))); }
float fibre(vec3 T,vec3 V,vec3 L,float a){ float b=1.-a*a, q=sq(dot(normalize(V+L),T))*b+a*a; return a*a*a/(q*q*sqrt(1.-sq(dot(V,T))*b)); }
// the shine that lies across hair: a pale band a little towards the tips, a coloured one towards the roots. j: -.5 to .5, a number of each lock's own
float band(vec3 T,vec3 H,float n){ float x=dot(T,H); return smoothstep(-1.,0.,x)*pow(max(1.-x*x,0.),.5*n); }
vec3 strands(vec3 N,vec3 T,vec3 V,vec3 L,vec3 c,float n,float j){ vec3 H=normalize(V+L); return vec3(.045)*band(normalize(T+N*(.07+.16*j)),H,n)+c*.55*band(normalize(T-N*(.12-.16*j)),H,n*.45)*(.75+.5*j); }
// how much sun gets down between the hairs. u: 0 at the skin, 1 at the tips; d: how thick the coat is
float downTo(float u,float nl,float d){ return exp(-d*(1.-u)*(.35+.65/max(nl,.25))); }
// light through an ear, a web, a wing: pale, then orange, then red, then none
vec3 through(vec3 N,vec3 V,vec3 L,vec3 c,float mm){ float back=max(-dot(N,L),0.), toward=pow(clamp(dot(V,-normalize(L+N*.2)),0.,1.),3.); return exp(-mm/vec3(3.7,1.4,.7))*mix(vec3(1.),c*2.2,.5)*(.55*back+.5*toward*(.35+.65*back)); }
// what the land has put on it. h: its height against the hip's; up: how far it faces the sky; n: a slow noise
float dustAt(float h,float up,float top,float n,float much){ return much*(.10+.90*smoothstep(.85,.05,h))*(.35+.65*smoothstep(-.2,.8,up))*(1.+.8*top)*(.4+1.2*n); }
// which way the hair lies here: back along the body, and down the legs
vec3 combed(vec3 N,float leg){ vec2 g=mix(vec2(-1.,-.4),vec2(-.25,-1.),leg); vec3 D=axx*g.x+axy*g.y; return normalize(D-N*dot(D,N)+N*.35); }
// Skin that has more than it needs hangs in rolls, each with a narrow crease under it that comes and goes along its length. al: across the creases; many: how many to its length; much: 0 to 1
float roll(inout vec3 N,vec3 X,vec3 Y,vec2 al,float many,float much,float off){ if(much<.02) return 0.; vec3 p=r+off; float f=dot(p.xy,al)*many+2.6*ns(p*5.+3.)+.7*ns(p*17.), x=2.*fract(f)-1., w=many*1.5*max(abs(dot(dX.xy,al)),abs(dot(dY.xy,al)))+.02*length(dX), e=abs(x), k=much*smoothstep(.44,.74,ns(vec3(floor(f+.5)*3.7,p.y*13.,(p.z+p.x*.4)*13.)))*smoothstep(.42,.12,w);
  vec3 A=X*al.x+Y*al.y; N=normalize(N+(A-N*dot(A,N))*x*x*x*(1.-smoothstep(1.-3.*w,1.,e))*k*1.15); return k*smoothstep(.62,1.,e); }
// loose skin: first the leather of it, a net of wrinkles that runs down the side and not along it; then the few great folds, where the body bends: the neck, behind the arm, low on the belly, and the inside of a joint
void creases(inout vec3 N,inout vec3 c,inout float ao,float s,float lw,float joint){ float much=stf2.w; if(much<=0.||px<70.) return; vec3 X=normalize(axx), Y=normalize(axy), Z=cross(X,Y); vec2 nk=stf3.zw, q=r.xy-stf3.xy; float hd=smoothstep(head.x-.03,head.x+.02,s), neck=smoothstep(-.06,.03,dot(q,nk))*(1.-hd), low=smoothstep(.20,.42,lw), leg=smoothstep(.75,.55,r.y/max(head.y,.001))*(1.-hd);
  { vec3 b=abs(rn); float u=smoothstep(.35,.65,b.y/(b.y+max(b.z,b.x)+1e-4)); vec2 m=vec2(4.6,1.9)*(px>1400.?2.:1.)*mix(1.,1.6,hd); vec4 t=vec4(0.); vec3 g=vec3(0.); if(u<1.){ vec4 a=pkg(vec2(r.x*m.x,-r.y*m.y),${layer('hide').toFixed(1)},vec2(dX.x*m.x,-dX.y*m.y),vec2(dY.x*m.x,-dY.y*m.y)); t+=a*(1.-u); g+=(1.-u)*(X*a.x-Y*a.y*.45); } if(u>0.){ vec4 a=pkg(vec2(r.x*m.x,r.z*m.y),${layer('hide').toFixed(1)},vec2(dX.x*m.x,dX.z*m.y),vec2(dY.x*m.x,dY.z*m.y)); t+=a*u; g+=u*(X*a.x+Z*a.y*.45); }
    float k=much*mix(.95,.35,hd); N=normalize(N+g*k*1.05); c*=1.+.62*k*t.z; ao*=clamp(1.+.9*k*min(0.,t.z+.1),.5,1.); lea1=t.z; }
  float arm=exp(-sq((r.x-stf4.y)/.035))*smoothstep(.04,.2,lw), tail=exp(-sq((r.x-stf4.x)/.04)), body=clamp(.95*neck+.75*arm+.25*tail+.45*low*(1.-leg),0.,1.)*(1.-.8*leg)*(1.-hd)*much;
  float a=roll(N,X,Y,normalize(mix(vec2(1.,-.3),nk,neck)),24.,body,0.); a=max(a,.6*roll(N,X,Y,normalize(mix(vec2(1.,.25),vec2(nk.x-nk.y*.5,nk.y+nk.x*.5),neck)),61.,body*.6,.3)); if(joint>.05) a=max(a,roll(N,X,Y,vec2(.25,.97),62.,joint*much*.8,.6));
  pit1=a; ao*=1.-.42*a; c*=mix(vec3(1.),vec3(.78,.68,.62),a); }
`;
/** the last of it, where everything else is known: the eye, and the light on whatever a body is made of. Children and dogs of today have a hand of their own (paint.ts) and do not come here */
export const LIVING = `
// An eye is a wet ball with a clear bulge over a coloured ring that lies a little way behind it. In the order they matter: the shadow of the lid, one catchlight on the sun's side (never less than a pixel, or it would wink as the head turns),
// the dark rim of the ring, and the light that gathers in it across from the sun
// (man: a person's, with white round a smaller ring; lidC: the lid, for when it comes down)
vec3 eyeOf(bool man,vec3 lidC,float sh,vec3 N){ vec3 e=normalize(rn), X=normalize(axx), Y=normalize(axy), Z=cross(X,Y), V=vec3(dot(eyeV,X),dot(eyeV,Y),dot(eyeV,Z)), S=vec3(dot(sun,X),dot(sun,Y),dot(sun,Z)), G=normalize(man?vec3(.8,-.02,sign(r.z)*.42):vec3(.5,.05,sign(e.z)*.85)), R=normalize(cross(vec3(0.,1.,0.),G)), U=cross(G,R);
  vec2 q=vec2(dot(e,R),dot(e,U)), v=vec2(dot(V,R),dot(V,U))/max(dot(V,G),.4), sl=vec2(dot(S,R),dot(S,U)); float a=length(q), rp=max(eyeP.w*px,.5), w=1.1/rp; vec2 p=q-v*.17*max(0.,1.-a*a*1.8); float b=length(p), pu=mix(b,length(p*vec2(.62,1.7)),look.x), in1=man?.28:sin(look.y), rim1=man?.54:.73;
  float glow=clamp(.50-.95*dot(p,normalize(sl+vec2(0.,.35))),0.,1.); vec3 ic=iris*iris*mix(.30,1.55,glow)*(.74+.52*ns(vec3(atan(p.y,p.x)*7.,b*4.,2.)))*(1.-.80*smoothstep(rim1*.68,rim1,b)); ic=mix(vec3(.006,.005,.005),ic,smoothstep(in1-w*.5-.03,in1+w*.5+.03,pu)); ic=mix(ic,man?mix(iris*iris*.5,vec3(.58,.49,.42),step(.5,pat.z)):vec3(.040,.020,.011),smoothstep(rim1-.01-w*.5,rim1+.05+w*.5,b));
  float shade=mix(.22,1.,smoothstep(.56,.10,e.y)); vec3 light=(skyC*.85+sunC*.40*mix(.45,1.,sh))*shade, col=ic*light;
  vec3 nc=a<.66&&dot(e,G)>0.?normalize(q.x*R+q.y*U+G*sqrt(.52-a*a)):e; float nv=max(dot(nc,V),0.); col+=skyC*1.2*skyShare(nv,.14,.035)*smoothstep(-.1,.6,reflect(-V,nc).y)*mix(.35,1.,shade);
  vec3 h=normalize(V*2.4+normalize(S-V*dot(S,V)+1e-4)+G*.5); float c1=dot(h,G); if(c1<.88) h=G*.88+normalize(h-G*c1)*.475; float wi=max(.145,.85/(rp*.72)); col+=vec3(1.5,1.44,1.32)*mix(.62,1.,sh)*smoothstep(wi*1.3,wi*.6,acos(clamp(dot(nc,h),-1.,1.)));
  return lid>0.?mix(col,lidC*((.4+.6*(.5+.5*N.y))*skyC+sunC*max(0.,dot(N,sun))*sh),smoothstep(-.05,.05,e.y-(1.04-2.12*lid))):col; }
vec3 living(int k,vec3 c,vec3 N,float ao,float sh,float s,float lp0,float big,bool told,float tuft){
  vec3 V=eyeV, L=sun, n0=normalize(n), side=L-V*dot(L,V), W=normalize(V*.55+side), gnd=underC.g>0.?mix(vec3(.24,.20,.15),underC*.42,.7):vec3(.30,.25,.19);   // (W: the open sky in front of it, on the sun's side. Most of what we see of an animal is turned from the sun, and it is this that shows what its skin is made of)
  bool per=pat.x>7.5, bare=per&&(k==21||k==0&&pat.y<.5); float h=r.y/max(head.y,.001), hd=smoothstep(head.x-.05,head.x+.03,s), leg=legOf(), d=dot(N,L), nl=max(d,0.), nv=max(dot(N,V),.02), hemi=.5+.5*N.y, fill=.5+.5*dot(N,normalize(V+side)), t=clamp(top1*1.3,-.5,.5), len=stf2.x;
  vec4 P=k==0?vec4(stf0.x,.04,stf1.xy):partOf(k); float un=k==0?stf1.z:.42; if(per&&k==0&&pat.y>.5) P=vec4(.70,.04,pat.y>1.5?.6:1.,.6); if(per&&k!=0&&k!=20) P.zw=k==19?P.zw:vec2(0.,1.); if(bare) P=vec4(.50,.028,0.,1.);
  if(k==0&&pkK.z>=0.&&h<.24) P=vec4(.48,.04,0.,1.);   // (bare toes, scaly)
  t=clamp(t+.8*lea1,-.6,.6); float rough=P.x+.30*(big-.5)+.14*pit1; if(k==0||k==6) rough+=stf0.z*max(-t,0.)-stf0.y*max(t,0.)*mix(.5,1.2,max(hd,smoothstep(.55,1.,h)*.8)); else if(k==2) rough-=.15*clamp(info.w,0.,1.)+.10*t; if(k==0&&lp0<4.) rough=mix(rough,.36,smoothstep(3.6,1.5,lp0)*.8); if(k==0&&noseP.w!=0.) rough=mix(rough,.34,smoothstep(abs(noseP.w)*1.1,abs(noseP.w)*.5,length(vec3(r.xy-noseP.xy,r.z*.6))));
  float wet=k==0||k==6||k==2?stf2.y*(1.-.30*smoothstep(.7,1.15,h)):0.; if(wet>0.){ float runs=ns(vec3(r.x*64.,r.y*9.,r.z*64.)); wet*=.72+.56*runs; c*=mix(1.,.66,wet*.8); rough=mix(rough,.27+.16*(1.-runs),min(wet,1.)*.85); N=normalize(mix(N,n0,.30*wet)); nv=max(dot(N,V),.02); }
  rough=clamp(rough,.14,.95); float rr=rough*rough; rr=min(rr*rr+.5*stf0.w*texels1*texels1/(texels1*texels1+9.2)+min(turn1,.18),1.);   // (what is too small to see becomes roughness)
  vec3 amb=mix(gnd,skyC,hemi)*pow(vec3(mix(.25,1.,min(ao,1.))),vec3(.9,1.05,1.12))*mix(.50,1.34,fill*fill); if(mode==4||told&&pat.w<0.) amb*=vec3(1.13,1.,.80);   // (where parts meet the dark is warm, and so is light that has come through hair)
  vec3 sunL=sunC*sh, sk=mix(skyC,vec3(dot(skyC,vec3(.33))),.6), col; float fz=P.z;
  if(mode==4){ float u=fur.y, see=smoothstep(90.,300.,px), j=(tuft-.5)*see; float shag=smoothstep(1.3,2.,stf1.x); vec3 T=combed(N,max(leg,head.z)), c2=c*mix(mix(vec3(.96,.90,.85),vec3(.80,.68,.60),shag),vec3(1.04,1.01,.96),u); float dn=mix(.72,downTo(u,nl,mix(.7,1.5,shag)),mix(.5,1.,see)); col=sunL*dn*(powder(vec3(0.),c2*1.5,nl,nv,2.,fibre(T,V,L,P.w))*1.35+strands(N,T,V,L,c2,18.,j)*smoothstep(-.05,.25,d))+powderSky(vec3(0.),c2*1.35,nv,2.)*amb*mix(.5,1.08,u)+sk*strands(N,T,V,W,c2,11.,j)*(.5+.5*u)*1.2*smoothstep(-.1,.5,dot(N,W))*min(ao,1.); }
  else { float wrap=.30*smoothstep(2.,.2,len)+(bare?.25:0.); vec3 x=c*(wrap>0.?max((vec3(d)+wrap*vec3(1.,.42,.28))/(1.+wrap*vec3(1.,.42,.28)),0.):vec3(nl)), a=c; vec3 T=N;   // (light creeps a few millimetres into skin: it shows on what is small, never on what is great)
    if(fz>0.){ T=combed(N,max(leg,head.z)); float p=fibre(T,V,L,P.w); x=powder(x*un,c*1.12,nl,nv,fz,p); a=powderSky(a*un,c*1.12,nv,fz); }
    vec3 du=underC.g>0.?clamp(underC/(sunC*1.74+.01),vec3(.05,.04,.03),vec3(.5,.42,.32)):vec3(.36,.27,.155); float dd=head.y>0.&&(k==0||k==2||k==6||k==7)&&!per?dustAt(h,N.y,t,big*1.2-.1,stf1.w*stf2.z)*(1.-.9*stf2.y):0.;   // (dust is the colour of the ground it stands on)
    if(dd>.01){ x=powder(x,du,nl,nv,dd,1.); a=powderSky(a,du,nv,dd); }
    col=sunL*x+a*amb; if(k==4) col=max(col,c*vec3(1.1,.98,.76)*(.5+.5*hemi));
    float mm=stf1.w; if(k==9) mm=.6; if(mm>0.&&(k==9||k==0&&told&&info.w>.03&&!per)) col+=sunC*through(n0,V,L,c,mm)*(k==9?1.:smoothstep(.05,.18,info.w)*(1.-smoothstep(.3,.45,info.w)));
    float open1=clamp(pow(nv+ao,exp2(-16.*sqrt(rr)-1.))-1.+ao,0.,1.)*exp(-2.*dd)*mix(1.,.35,min(fz,1.)), r4=sqrt(sqrt(rr));   // (a crease does not mirror the sky, nor does dust)
    col+=(sunL*gloss(N,V,L,rr,P.y)+sk*mix(.45,1.35,smoothstep(.35,.65,big))*gloss(N,V,W,min(rr+.03,1.),P.y)+mix(gnd*.7,sk,clamp(.5+.5*reflect(-V,N).y/max(r4,.12),0.,1.))*skyShare(nv,r4,P.y))*open1;
    if(fz>0.&&k!=0) col+=(sunL*strands(N,T,V,L,c,30.,big-.5)*smoothstep(-.05,.25,d)+sk*strands(N,T,V,W,c,18.,big-.5))*min(ao,1.)*.7; }
  // the painter's hand: darkest at the feet, and an edge that is found here and lost there, where it goes into what is behind it
  float edge1=smoothstep(.55,1.,1.-max(0.,dot(n0,V))), sunny=smoothstep(-.05,.5,d)*sh, lose=smoothstep(.35,.65,ns(r*6.+11.)); if(head.y>0.) col*=mix(.84,1.05,clamp(h,0.,1.));
  col*=mix(1.,.60,edge1*(1.-sunny)*(1.-lose)); return mix(col,(c+.06)*mix(gnd,skyC,hemi)*1.25,.35*edge1*(1.-sunny)*lose); }
`;
