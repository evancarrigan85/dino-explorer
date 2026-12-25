// The ground as real land (Evan, 21 Dec 2026: “the land itself is too sterile, it needs to be its own character” · “That need to be even better than
// you've done”). It is the same plan from the same scene file (scene.ts), but worked out as heights: banks that climb from the water, hills, dunes, a
// river bed that falls away. The graphics chip lights those heights with the sun of the moment, throws their shadows, fills them with water to a level
// (so a flood climbs its channel and a pool has a shelf), and then lays the picture down in short strokes, each taking the one colour of the light
// where it falls: the manner of the first ground, with the light now real. Where a device has no WebGL 2 the first ground (draw.ts) is drawn instead.
//
// Two passes. `SHADE` works out the lit land at about two thirds of the page's own pixels. `STROKE` covers the page with strokes that sample it.
// No chance: every number comes from the scene, the clock and a fixed scramble, so the same view at the same moment is the same picture.
import { GL_PACKS, layer, onPacks, packsFor, packsOn, type Pack } from '../textures/packs';
import { sharp } from '../engine/pace';
import type { Lay } from './scene';
import { palOf } from './lands';
import { bodiesAsked, LAND } from '../creatures/body/paint';
import { making, N, rgb, type Land } from './heights';
import type { Mood } from './weather';
import { still, type View } from './draw';
export { groundAt } from './heights';

const VS = `#version 300 es
in vec2 a; out vec2 v; void main(){ v = a*.5+.5; gl_Position = vec4(a,0.,1.); }`;
const NOISE = `
uint hs(uvec2 q){ q *= uvec2(1597334673u,3812015801u); uint n = (q.x^q.y)*1597334673u; n ^= n>>15; return n*2246822519u; }
float h1(vec2 p){ return float(hs(uvec2(ivec2(p)+ivec2(1<<20)))>>8)/16777216.; }
float ns(vec2 p){ vec2 i = floor(p), f = p-i; f = f*f*(3.-2.*f); return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x),f.y); }
float fb(vec2 p){ return .55*ns(p)+.3*ns(p*2.13+7.3)+.15*ns(p*4.41+3.1); }`;
const SHADE = `#version 300 es
precision highp float; precision highp int; in vec2 v; out vec4 o;
uniform sampler2D tH, tC, tK, tT, tG; uniform vec2 size, mid, rot, org; uniform float tall, under, open, span, ppm, t, level, sunUp, cloud, wind, rain, mist, tuft, still, sea; uniform vec2 sun; uniform vec3 g0, g1, deep, shoal;
${NOISE}
vec2 uvOf(vec2 p){ return (p-org)/span; }
float fade(float m){ return smoothstep(1.6, 5., m*ppm); }                // a feature this many metres wide, once it is wide enough on the page to be seen
float leaf(vec2 p, float k){ if (k < .02) return 0.; float c = ns(p/tuft), e = ns(p/(tuft*.36)+5.); return smoothstep(1.-k, 1.18-k, c*.72+e*.42)*(.45+.75*e); }
float hi(vec2 p, vec4 h, vec4 k, float pl){ float a = (floor(k.x*8.+.5)/8.-.5)*6.2831853, al = dot(p, vec2(cos(a), sin(a))), ac = dot(p, vec2(-sin(a), cos(a))), z = h.x, r = (k.y-.5)*2.;
  if (r > .02) z += r*.02*sin(al*11.+7.*ns(vec2(al*.5, ac*.4)))*fade(.5)*step(-.02, h.y) + r*.05*sin(al*2.1+4.*ns(p*.21))*fade(2.);
  if (k.w > .02) { float b = dot(p, vec2(.8,-.6))+2.2*ns(p*.11), u = fract(b/2.2); z += k.w*(.75*smoothstep(0.,.13,u)-.75*u+.2*ns(p*1.7)); }
  if (k.z > .02) { float q = ns(p*3.1); z += k.z*.16*smoothstep(.62,.86,q)*fade(.4); }
  z += .1*(fb(p*.9)-.5)*fade(1.) + (sea > .5 ? .16 : .035)*(fb(p*5.)-.5)*fade(.22); return z + pl*tuft*.42; }
vec4 H(vec2 p){ return texture(tH, uvOf(p)); }
float water(vec2 p, vec2 f, float s){ float l = length(f); vec2 e = l > .01 ? f/l : vec2(.94,.34); vec2 q = vec2(dot(p,e), dot(p,vec2(-e.y,e.x))); float a = fract(t*.11), b = fract(t*.11+.5), sp = l > .01 ? 9. : 2.2;
  vec2 k = vec2(.55,1.7)*s; float x = fb((q-vec2(sp*(a-.5),0.))*k+17.), y = fb((q-vec2(sp*(b-.5),0.))*k+41.); return mix(x, y, abs(a*2.-1.)); }
void main(){ vec2 s = (v-.5)*size/ppm; s.y = -s.y; vec2 p = mid + vec2(s.x*rot.x+s.y*rot.y, s.x*rot.y-s.y*rot.x);
  vec4 h = H(p), k = texture(tK, uvOf(p)), c = texture(tC, uvOf(p)); vec3 alb = c.rgb*c.rgb; float e = max(.05, 1.3/ppm);
  float lap = .035*sin(t*.9+p.x*.21+p.y*.13)*(1.-still), lv = level+lap, w0 = h.y;
  float pl = leaf(p, c.a), z = hi(p,h,k,pl); vec2 px = p+vec2(e,0.), py = p+vec2(0.,e); float zx = hi(px,H(px),k,leaf(px,c.a)), zy = hi(py,H(py),k,leaf(py,c.a));
  vec3 n = normalize(vec3(-(zx-z)/e, -(zy-z)/e, .8));
  float m = length(sun), lowz = mix(2.1,.72,sunUp)*m; vec2 to = -sun/max(m,.001); vec3 L = normalize(vec3(to*lowz, 1.));      // lowz: metres of shadow to a metre of height
  float dif = max(0., dot(n,L))/max(.35,L.z), sh = 1.; for (int i=1;i<=13;i++){ float q = float(i)/13.; q = .15+q*q*22.; vec4 g = H(p+to*q); float up = g.x-h.x-pl*tuft*.42-q/lowz; sh = min(sh, 1.-smoothstep(-.05,.35,up)); }
  for (int i=1;i<=4;i++){ float q = tuft*.3*float(i); vec2 r = p+to*q; float up = leaf(r, texture(tC,uvOf(r)).a)*tuft*.42-pl*tuft*.42-q/lowz; sh = min(sh, 1.-.75*smoothstep(0.,.12,up)); }
  sh = min(sh, 1.-.86*smoothstep(.16,.7,texture(tT, uvOf(p+(vec2(ns(p*1.1),ns(p*1.1+9.))-.5)*1.1)).r));
  float ao = clamp(1.+.32*(h.x-textureLod(tH,uvOf(p),4.).x)-.35*max(0.,.5-pl)*step(.05,c.a), .62, 1.16);
  float cs = cloud > .02 ? smoothstep(.62-.3*cloud,.8-.2*cloud, fb((p-vec2(t*2.6*rot.x,t*2.6*rot.y))*.028)) : 0., lit = sh*(1.-.62*cs*min(1.,cloud*2.));
  vec3 warm = mix(vec3(1.42,.98,.58), vec3(1.16,1.1,.98), sunUp)*(1.-.5*cloud), sky = mix(vec3(.3,.31,.46), vec3(.36,.43,.53), sunUp)*(1.+.25*cloud);
  // the land's own colour, varied: big soft changes, then grain, then leaves over it
  float big = fb(p*.06+3.), mid2 = ns(p*.8), gr = ns(p*ppm*.23); alb *= mix(vec3(.84,.88,.96), vec3(1.16,1.08,.95), big)*(.86+.2*mid2+.12*gr);
  if (k.w > .02) { float b = dot(p, vec2(.8,-.6))+2.2*ns(p*.11), u = fract(b/2.2); alb *= mix(1., mix(.62,1.22,smoothstep(.02,.2,u)), k.w); }
  if (k.z > .02) { float q = smoothstep(.62,.8,ns(p*3.1)); alb = mix(alb, mix(vec3(.2,.17,.14),vec3(.55,.5,.42),h1(floor(p*3.1))), q*k.z*.7*fade(.4)); }
  if (k.y < .47) { vec2 q = p*.62, i = floor(q); float a = 9., b = 9.; for (int x=-1;x<2;x++) for (int y=-1;y<2;y++){ vec2 g = i+vec2(x,y); float d = length(g+vec2(h1(g),h1(g+31.))-q); if (d<a){b=a;a=d;} else if (d<b) b=d; } alb *= mix(1., .5, (1.-smoothstep(.03,.1,b-a))*(.5-k.y)*2.*fade(.6)); }
  if (sea > .5) { float kn = ns(p*3.6), k2 = ns(p*9.); alb = pow(alb, vec3(1.35))*mix(.5, 1.5, smoothstep(.25,.75,kn*.65+k2*.35)); }
  float damp = 1.-smoothstep(.02,.24,w0-lv); alb *= mix(1.,.62,max(damp,rain*.6));
  float gn = ns(p/(tuft*.9)+11.); vec3 gc = mix(g0*g0, g1*g1, clamp(gn*.55+pl*.55+.35*(gr-.5),0.,1.)); { vec4 lf = texture(tG, uvOf(p)); gc = mix(gc, lf.rgb*lf.rgb*mix(.5,1.5,clamp(gn*.55+pl*.5+.35*(gr-.5),0.,1.)), lf.a); } alb = mix(alb, gc, smoothstep(.04,.3,pl));
  vec3 col = alb*(warm*dif*lit*1.28 + sky*(.62+.5*n.z)*ao);
  if (damp > 0. && w0 > lv) { vec3 r = reflect(vec3(0,0,-1), n); col += warm*lit*.18*damp*pow(max(0.,dot(r,L)),12.); }
  // water: the bed seen through it, darker and bluer with depth; ripples that go the way the current goes; the sun on them; a pale edge where it laps
  float dep = lv-w0, ang = k.x, W = smoothstep(-.012,.03,dep);
  if (W > 0. ) { float sc = clamp(ppm/7., .35, 2.6), wv = water(p,h.zw,sc), wx = water(p+vec2(e*2.,0),h.zw,sc)-wv, wy = water(p+vec2(0,e*2.),h.zw,sc)-wv; vec2 g = vec2(wx,wy)*(.55+.9*wind)*(1.-.5*smoothstep(0.,.35,.35-dep)); vec3 wn = normalize(vec3(-g*1.5/(e*2.*sc), 1.));
    vec3 K = sea > .5 ? vec3(.62,.16,.1) : vec3(1.5,.92,.72); vec3 tr = exp(-dep*K*(sea > .5 ? 2.3 : 1.25)), dc = deep*deep;
    float ca = 0.; if (sunUp > .3 && dep < 5.) { vec2 q = p*(sea > .5 ? 1.5 : .9)+wn.xy*.8; float a = abs(ns(q+t*.22)-ns(q*1.31-t*.19+9.)); ca = pow(1.-min(1.,a*2.6),7.)*exp(-dep*.55)*lit*(sunUp-.2)*(1.-cloud); }
    vec3 bed = col*(1.+(sea > .5 ? 1.7 : .6)*ca), body = mix(dc, shoal*shoal*.5, .22+.3*wv)*(warm*.55*mix(.55,1.,lit)+sky*.9);
    vec3 wc = bed*tr + body*(1.-tr); wc += sky*vec3(.8,.95,1.1)*.16*smoothstep(-.1,.5,dot(wn.xy,vec2(-.6,.8)))*(1.-exp(-dep*3.));
    float gl = pow(max(0.,dot(normalize(vec3(wn.xy*2.2,1.)), normalize(L+vec3(0,0,1)))), 90.); wc += warm*gl*lit*(.75-.55*cloud)*(sea > .5 ? .35 : .8);
    float foam = (1.-sea)*smoothstep(.62,.8, ns(p*vec2(2.1)+vec2(t*.3,0.))+.28*sin(dep*26.-t*1.1)) * (1.-smoothstep(.02,.16+.1*wind,dep)); wc = mix(wc, vec3(.72,.76,.72)*(sky+warm*.5*lit), foam*(h.z*h.z+h.w*h.w > .01 ? .75 : .35));
    if (sea > .5) { float rm = (tuft > .5 ? 0. : 1.)*smoothstep(-.72,-.5,w0)*smoothstep(.5,.8,ns(p*.55+vec2(t*.05,0))+.35*sin(t*.42+p.y*.35)*(.2+wind)); wc = mix(wc, vec3(.93)*(sky+warm*.6), rm*.62*smoothstep(.09,.0,abs(ns(p*2.1-vec2(t*.4,0))+.35*ns(p*5.3)-.62))); }
    if (c.a > .5 && sea < .5 && pl > .05) wc = mix(wc, gc*(warm*lit+sky), smoothstep(.05,.2,pl)*.92);
    col = mix(col, wc, W); float l = length(h.zw); ang = W > .5 && l < .01 ? .5+(ns(p*.13)-.5)*.16 : ang; }
  // the open sea: the swell is real height here, so each long wave has a lit face and a dark back; small waves ride on it, some break, and light goes down
  // into the water in soft moving shafts
  if (open > .5) { float A = .32+1.15*wind, th = .5; vec2 d1 = vec2(cos(th),sin(th)), d2 = vec2(cos(th+.7),sin(th+.7));
#define SW(P) (A*(.55*sin(dot(P,d1)*.42-t*.95+2.2*ns(P*.05))+.3*sin(dot(P,d2)*.71-t*1.2+2.*ns(P*.09+4.))) + (.1+.22*wind)*(fb(P*.75-d1*t*.55)-.5)*2.2 + .05*(fb(P*2.6-d2*t*.8)-.5)*fade(.4))
    float s0 = SW(p), sx = SW((p+vec2(e*2.,0.))), sy = SW((p+vec2(0.,e*2.))); vec3 wn = normalize(vec3(-(sx-s0)/(e*2.), -(sy-s0)/(e*2.), 1.)); float face = dot(wn, L)/L.z;
    vec3 body = mix(deep*deep*1.15, shoal*shoal*.62, smoothstep(.0,1.,length(alb)*1.05)*.8+.16*smoothstep(-.4,.9,s0)); float shaft = smoothstep(.35,.85, ns(vec2(dot(p,vec2(-to.y,to.x))*.55, dot(p,to)*.07-t*.03)))*sunUp*(1.-cloud);
    col = body*(warm*.6*lit*clamp(face,.2,1.9) + sky*.95) * (1.+.45*shaft); col += sky*vec3(.6,.9,1.1)*.1*smoothstep(.02,.5,dot(wn.xy,-to));
    float sp = pow(max(0.,dot(normalize(vec3(wn.xy*1.3,1.)), normalize(L+vec3(0,0,1)))), 420.)*smoothstep(.0,.55,s0/A+.5*(ns(p*.13+t*.03)-.35)); col += warm*sp*lit*(.8-.6*cloud);
    float cap = smoothstep(.66,.8, fb(p*vec2(1.,1.)*1.5-d1*t*.5)+.26*(s0/A)*wind-.1*(1.-wind))*smoothstep(.2,.8,wind); col = mix(col, vec3(.86,.9,.88)*(sky+warm*.6*lit), cap*.8); ang = .5+(th+1.57+.5*(ns(p*.2)-.5))/6.2831853; }
  // low mist: it lies in the hollows and on the water and thins as the ground climbs
  float mi = mist*smoothstep(.34,.72, fb((p-vec2(t*.4,t*.1))*.075))*exp(-max(0.,w0-lv)*.75); col = mix(col, vec3(.6,.64,.68)*mix(vec3(1.2,.98,.8),vec3(1.),sunUp), mi*.72);
  // at the bottom of a deep sea: blue dark, and one pool of light that is ours, not the sea's; bits drift down through it
  if (under > .5) { vec2 z = (v-.5)*size/tall; z.y = z.y*.8-.02; float la = exp(-dot(z,z)*mix(13.,6.5,sunUp)); col = col*mix(vec3(.05,.12,.2), vec3(.92,1.12,1.14), la)*1.35; col += vec3(.004,.02,.035);
    for (int i=0;i<3;i++) { float k0 = float(i), s1 = 2.6+k0*1.7; vec2 q = p/s1+vec2(t*.05*(1.+k0*.4), t*.03)+k0*7.7, c0 = floor(q); vec2 m0 = vec2(h1(c0+k0*13.), h1(c0+17.+k0)); float dd = length(q-c0-.2-.6*m0)*s1*ppm; col += vec3(.5,.62,.62)*la*(1.-smoothstep(.6,1.9,dd))*step(.45,h1(c0+5.)); } }
  col = col/(col*.42+.72); o = vec4(sqrt(clamp(col,0.,1.)), fract(ang)); }`;
const LAY = `#version 300 es
precision mediump float; in vec2 v; out vec4 o; uniform sampler2D tP; void main(){ o = vec4(texture(tP, v).rgb, 1.); }`;
const LY = (p: Pack) => layer(p).toFixed(1);
const STROKE = `#version 300 es
precision highp float; precision highp int; in vec2 v; out vec4 o; uniform sampler2D tS; uniform vec2 size, off, rot; uniform float sc, seed, fine; uniform sampler2D tH, tC, tK; uniform vec2 mid, org, sun; uniform float ppm, span, level, sunUp, packed, tile, sea, cloud;
${NOISE}
${GL_PACKS}
// one surface at two sizes, the second turned, so that no repeat shows: its slope on the ground in x and y, its tone in z
vec3 lay(vec2 p, float l){ vec4 a = pk(p/tile, l); mat2 R = mat2(.80,.60,-.60,.80); vec4 b = pk(R*p/(tile*2.9)+.37, l); return vec3(a.xy+.6*b.xy*R, a.z+.6*b.z); }
// one coat: strokes on a square lattice fixed to the ground; where two cross, the one whose number is higher lies on top
void coat(inout vec3 col, vec2 X, float G, float len, float wid, float keep, float jit, float sd){ vec2 i = floor(X/G); float top = -1.; vec3 best = col; float ba = 0.;
  for (int a=-1;a<=1;a++) for (int b=-1;b<=1;b++){ vec2 g = i+vec2(a,b), q = g+sd*37.; float r = h1(q); if (r > keep) continue; vec2 m = (g+vec2(h1(q+11.),h1(q+23.)))*G, uv = (m-off)*sc/size; uv.y = 1.-uv.y;
    if (uv.x < -.02 || uv.y < -.02 || uv.x > 1.02 || uv.y > 1.02) continue; vec4 s = texture(tS, clamp(uv,.001,.999)); float an = (s.a-.5)*6.2831853+(h1(q+5.)-.5)*.55; vec2 d = X-m, e = vec2(cos(an),sin(an)); e = vec2(e.x*rot.x+e.y*rot.y, e.x*rot.y-e.y*rot.x);
    float l = len*(.65+.7*h1(q+7.)), x = clamp(dot(d,e),-l*.5,l*.5), D = length(d-e*x)-wid*.5*(1.-.35*abs(x)/l); float A = 1.-smoothstep(-.45,.45,D*sc); if (A < .01) continue; float pr = h1(q+3.); if (pr > top) { top = pr; best = s.rgb*(1.+(h1(q+13.)-.5)*jit); ba = A; } }
  col = mix(col, best, ba); }
void main(){ vec2 X = vec2(v.x,1.-v.y)*size/sc+off; vec3 col = texture(tS, v).rgb; coat(col, X, 8.*fine, 13.*fine, 4.2*fine, .86, .1, 1.+seed); coat(col, X, 5.5*fine, 8.*fine, max(1.5,2.1*fine), .5, .22, 2.+seed);
  // the close surfaces of the ground (textures/packs.ts), lit by the scene's own sun: sand and its ripples, cracked mud, dry litter, low green cover, bedded stone. Under water they fade with depth
  if (packed > .5) { vec2 s = (v-.5)*size/ppm; s.y = -s.y; vec2 p = mid+vec2(s.x*rot.x+s.y*rot.y, s.x*rot.y-s.y*rot.x), u = (p-org)/span; vec4 h = texture(tH,u), c = texture(tC,u), k = texture(tK,u); float dep = level-h.y, land = 1.-smoothstep(-.02,.05,dep), see = mix(land, 1., sea)*1. + (1.-sea)*(1.-land)*.45*exp(-max(dep,0.)*1.6);
    float n = fb(p*.35+9.), grn = smoothstep(.30,.62,c.a+(n-.5)*.35), lit = smoothstep(.02,.20,c.a+(n-.5)*.16)*(1.-grn), rk = smoothstep(.25,.7,k.w), cr = smoothstep(.49,.36,k.y)*(1.-rk), rip = smoothstep(.56,.80,k.y)*(1.-smoothstep(.04,.16,c.a))*smoothstep(.35,.6,fb(p*.16+31.))*.75;
    float a = (floor(k.x*8.+.5)/8.-.5)*6.2831853+1.5707963; mat2 R = mat2(cos(a),-sin(a),sin(a),cos(a)); vec3 g = lay(p, ${LY('ash')})*vec3(.8,.8,.7); if (rip > .01) { vec4 q = pk(R*p/tile, ${LY('sand')}); g = mix(g, vec3(q.xy*R, q.z), rip); } if (cr > .01) g = mix(g, lay(p, ${LY('earth')})*vec3(.8,.8,.75), cr);
    if (lit > .01) g = mix(g, lay(p, ${LY('litter')}), lit*(1.-rk)*.85); if (rk > .01) g = mix(g, lay(p, ${LY('rock')})*1.2, rk); if (grn > .01) g = mix(g, lay(p, ${LY('green')})*vec3(1.1,1.1,1.35), grn);
    vec3 lf = lay(p, ${LY('green')}); vec2 bend = (lf.xy*9.+(vec2(ns(p*ppm*.045),ns(p*ppm*.045+9.))-.5)*9.)*mix(.5,1.,smoothstep(0.,.05,c.a))*(packed>1.5?.6:1.); float gloss = land*(1.-smoothstep(.10,.17,max(c.r,max(c.g,c.b)))*(1.-smoothstep(-.01,.04,c.b-c.r))); if (packed<1.5) bend *= 1.-.8*gloss; bend = vec2(bend.x*rot.x+bend.y*rot.y, -(bend.x*rot.y-bend.y*rot.x)*-1.)/size; vec2 e1 = 1.1/size; vec3 was = (texture(tS, v+bend).rgb*2.+texture(tS, v+bend+e1).rgb+texture(tS, v+bend-e1).rgb+texture(tS, v+bend+vec2(e1.x,-e1.y)).rgb+texture(tS, v+bend+vec2(-e1.x,e1.y)).rgb)/6.; { float wl = dot(was,vec3(.3,.55,.15)), lime = smoothstep(.04,.30,was.g-was.b)*smoothstep(0.,.05,was.g-was.r)*land; was = mix(was, wl*vec3(.86,1.0,.62), .62*lime)*(1.-.10*lime); float yel = smoothstep(.24,.44,min(was.r,was.g)-was.b)*smoothstep(-.06,0.,was.g-was.r)*land; was = mix(was, wl*vec3(.98,1.0,.66), .7*yel)*(1.-.12*yel); } see *= smoothstep(.10,.34,dot(was,vec3(.33)))*(packed<1.5?1.-gloss:1.); col = mix(col, was, .74*land*(1.-.35*sea)*1.2); col = mix(col, was, packed>1.5 ? .78 : .5*(1.-land)*(1.-sea)); if (packed>1.5) see = .6;   // (the strokes stay where one ground meets another: they soften the edge)
    vec2 to = -normalize(sun+1e-4); float lam = dot(g.xy, to)*mix(.80,.55,sunUp)*(1.-.5*cloud); col *= max(vec3(.25), 1.+see*(g.z*vec3(.66,.64,.60)+lam*vec3(1.05,1.,.9))); }
  o = vec4(col,1.); }`;

interface Baked { L: Lay; x: number; y: number; span: number; tex: WebGLTexture[]; rough?: boolean }
interface Chip { dressed?: boolean; cv: HTMLCanvasElement; gl: WebGL2RenderingContext; shade: WebGLProgram; stroke: WebGLProgram; ready: boolean; asked: number; fb: WebGLFramebuffer; ft: WebGLTexture; fs: [number, number]; /** the same for a land painted in strips: its light, its strokes, how large each is, and the program that lays it down */ pf: WebGLTexture; ps: [number, number]; wt: WebGLTexture; ws: [number, number]; lay: WebGLProgram; soft: boolean; kept: Baked[]; at: Map<string, WebGLUniformLocation | null> }
let chip: Chip | null | undefined;
// (the two programs are asked for as early as may be, and nobody waits for them: `ready` looks whether they are there)
function start(): Chip | null { if (chip !== undefined) return chip; chip = null; try { if (/[?&]ground=plain/.test(location.hash)) return null; const cv = document.createElement('canvas'), gl = cv.getContext('webgl2', { alpha: false, antialias: false, depth: false, powerPreference: 'high-performance' }); if (!gl) return null; const soft = !!(gl.getExtension('EXT_color_buffer_float') || gl.getExtension('EXT_color_buffer_half_float'));   // (needed to make the smaller copies of the heights)
    const make = (fs: string) => { const p = gl.createProgram()!; for (const [k, src] of [[gl.VERTEX_SHADER, VS], [gl.FRAGMENT_SHADER, fs]] as [number, string][]) { const s = gl.createShader(k)!; gl.shaderSource(s, src); gl.compileShader(s); gl.attachShader(p, s); } gl.bindAttribLocation(p, 0, 'a'); gl.linkProgram(p); return p; };
    cv.className = 'dio-earth'; cv.addEventListener('webglcontextlost', () => { if (chip?.cv !== cv) return; chip = undefined; cv.remove(); laid = cook = fence = null; was = ''; LAND.wants = false; });   // (the next picture begins on a new one)
    chip = { cv, gl, shade: make(SHADE), stroke: make(STROKE), ready: false, asked: performance.now(), fb: gl.createFramebuffer()!, ft: gl.createTexture()!, fs: [0, 0], pf: gl.createTexture()!, ps: [0, 0], wt: gl.createTexture()!, ws: [0, 0], lay: make(LAY), soft, kept: [], at: new Map() }; } catch (e) { console.warn('the lit ground could not start; the plain one is drawn', e); chip = null; } return chip; }
const READY = 0x91B1;   // (COMPLETION_STATUS_KHR)
/** are its programs there? `wait`: a picture asked for at an exact moment waits for them */
function ready(K: Chip, wait: boolean): boolean { if (K.ready) return true; const { gl } = K; if (!wait) { if (gl.getExtension('KHR_parallel_shader_compile')) { if (![K.shade, K.stroke, K.lay].every(p => gl.getProgramParameter(p, READY))) return false; } else if (performance.now() - K.asked < 300) return false; }
  for (const p of [K.shade, K.stroke, K.lay]) if (!gl.getProgramParameter(p, gl.LINK_STATUS)) { console.warn('the lit ground could not start; the plain one is drawn', gl.getProgramInfoLog(p), ...(gl.getAttachedShaders(p) || []).map(s => gl.getShaderInfoLog(s))); chip = null; return false; }
  packsFor(gl, K.stroke); const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0); return K.ready = true; }

// The land of a window, once worked out (heights.ts), goes to the graphics chip as four small pictures and a fifth with the shadows of the trees and logs, drawn once with the land and softened by a second, smaller drawing
function hand(K: Chip, L: Lay, x: number, y: number, span: number, { n, h, c, k, lf }: Land): Baked { const { gl } = K, rough = K.kept.find(b => b.rough && b.L === L && b.x === x && b.y === y && b.span === span && b.tex.length > 4); gl.activeTexture(gl.TEXTURE0);
  const tex = [h, c, k, lf].map((d, q) => { const T = gl.createTexture()!; gl.bindTexture(gl.TEXTURE_2D, T); if (q) gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, n, n, 0, gl.RGBA, gl.UNSIGNED_BYTE, d as Uint8Array); else gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, n, n, 0, gl.RGBA, gl.FLOAT, d as Float32Array);
    for (const w of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, w, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, q || !K.soft ? gl.LINEAR : gl.LINEAR_MIPMAP_LINEAR); if (!q && K.soft) gl.generateMipmap(gl.TEXTURE_2D); return T; });
  if (rough) tex.push(rough.tex.pop()!);   // (the rough land had its shadows already)
  else { const m = N * 4, a = document.createElement('canvas'), b = document.createElement('canvas'); a.width = a.height = m; b.width = b.height = m / 2; const q = a.getContext('2d')!, z = b.getContext('2d')!, pp = m / span; q.fillStyle = '#000'; q.fillRect(0, 0, m, m); q.fillStyle = q.strokeStyle = '#fff'; still(q, L, p => [(p[0] - x) * pp, (p[1] - y) * pp], pp, [0, 0, m, m]); z.imageSmoothingQuality = 'high'; z.drawImage(a, 0, 0, m / 2, m / 2);
    const T = gl.createTexture()!; gl.bindTexture(gl.TEXTURE_2D, T); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, b); for (const w of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, w, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR); tex.push(T); a.width = b.width = 0; }
  return { L, x, y, span, tex, rough: n < N }; }
const keep = (K: Chip, b: Baked) => { K.kept = K.kept.filter(o => { const same = o.L === b.L && o.x === b.x && o.y === b.y && o.span === b.span; if (same) o.tex.forEach(T => K.gl.deleteTexture(T)); return !same; }); K.kept.unshift(b); for (const o of K.kept.splice(4)) o.tex.forEach(T => K.gl.deleteTexture(T)); return b; };
// (a view has one window, always the same one, so the same view is the same picture)
const windowOf = (v: View) => { const r = Math.hypot(v.w, v.h) / 2 / v.ppm, step = 2 ** (Math.ceil(Math.log2(r * 2.6) * 3) / 3), nib = step / 10; return { r, span: step, x: Math.round((v.cx - step / 2) / nib) * nib, y: Math.round((v.cy - step / 2) / nib) * nib }; };
type Win = { L: Lay; x: number; y: number; span: number };
const holds = (b: Win, L: Lay, v: View, r: number, m: number) => b.L === L && b.span <= r * 7 && v.cx - r * m >= b.x && v.cx + r * m <= b.x + b.span && v.cy - r * m >= b.y && v.cy + r * m <= b.y + b.span;

// one painting of a view, W by H pixels, its light worked out at fw by fh; `tall`: how high the screen is (the canvas may be larger, so that it can be slid). `part`: only the light (0) or only the strokes (1), from one share
// of the height to another, and the strokes onto a page kept beside it: so a land that is slow to paint is painted a strip at a time, and shown when it is whole
function painted(K: Chip, B: Baked, L: Lay, v: View, M: Mood | null, t: number, W: number, H: number, fw: number, fh: number, tall: number, part?: [pass: 0 | 1, from: number, to: number]) { const { gl, cv } = K; if (!part && (cv.width !== W || cv.height !== H)) { cv.width = W; cv.height = H; }
  const lay = part ? K.pf : K.ft, strip = (h: number) => { if (part) { const a = Math.floor(part[1] * h), b = part[2] >= 1 ? h : Math.floor(part[2] * h); gl.enable(gl.SCISSOR_TEST); gl.scissor(0, a, 1e5, b - a); } };
  const page = (T: WebGLTexture, w: number, h: number, size: [number, number]) => { gl.activeTexture(gl.TEXTURE3); gl.bindTexture(gl.TEXTURE_2D, T); if (size[0] === w && size[1] === h) return; size[0] = w; size[1] = h; gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null); for (const q of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, q, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR); };
  const u = (p: WebGLProgram, n: string) => { const key = (p === K.shade ? 'a' : 'b') + n; if (!K.at.has(key)) K.at.set(key, gl.getUniformLocation(p, n)); return K.at.get(key)!; }, P = palOf(L), v3 = (h: string) => rgb(h).map(z => z / 255) as [number, number, number], land = L.scene.land || 'sand'; page(lay, fw, fh, part ? K.ps : K.fs);
  B.tex.forEach((T, i) => { gl.activeTexture(gl.TEXTURE0 + [0, 1, 2, 5, 4][i]); gl.bindTexture(gl.TEXTURE_2D, T); });
  if (part?.[0] !== 1) { gl.bindFramebuffer(gl.FRAMEBUFFER, K.fb); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, lay, 0);
  gl.viewport(0, 0, fw, fh); gl.useProgram(K.shade); const s = K.shade; B.tex.forEach((_, i) => gl.uniform1i(u(s, ['tH', 'tC', 'tK', 'tG', 'tT'][i]), [0, 1, 2, 5, 4][i]));
  const f1 = (n: string, x: number) => gl.uniform1f(u(s, n), x), f2 = (n: string, x: number, y: number) => gl.uniform2f(u(s, n), x, y);
  f2('size', v.w, v.h); f2('mid', v.cx, v.cy); f2('rot', Math.cos(v.rot), Math.sin(v.rot)); f2('org', B.x, B.y); f1('span', B.span); f1('ppm', v.ppm); f1('t', t % 3600); f1('level', (M ? M.flood : 0) * 0.36); f1('sunUp', M ? M.sun : 0.6); f1('cloud', M ? M.cloud : 0); f1('wind', M ? M.wind : 0.2); f1('rain', M ? M.rain : 0); f1('mist', M ? M.mist : 0);
  f1('tuft', land === 'reef' ? 0.42 : land === 'shoals' ? 0.9 : land === 'platform' ? 0.6 : land === 'dunes' ? 0.55 : land === 'plain' ? 0.7 : land === 'swamp' ? 0.8 : land === 'sand' ? 2 : 1.7); f1('still', 0); f1('sea', land === 'reef' || land === 'shoals' ? 1 : 0); f1('tall', tall); f1('open', land === 'sea' ? 1 : 0); f1('under', land === 'floor' ? 1 : 0); f2('sun', L.sun[0], L.sun[1]); for (const [n, h] of [['g0', P.green], ['g1', P.green2], ['deep', P.deep], ['shoal', P.shoal]] as [string, string][]) gl.uniform3f(u(s, n), ...v3(h));
  strip(fh); gl.drawArrays(gl.TRIANGLES, 0, 3); } if (part?.[0] === 0) { gl.disable(gl.SCISSOR_TEST); return; }
  // the strokes: fixed to the ground at a few set scales, √2 apart, so they stay put as the picture is dragged
  const lv = Math.round(Math.log2(v.ppm) * 2), lp = 2 ** (lv / 2), sc = v.ppm / lp, cr = Math.cos(v.rot), sr = Math.sin(v.rot), ox = (v.cx * cr + v.cy * sr) * lp - v.w / 2 / sc, oy = (v.cx * sr - v.cy * cr) * lp - v.h / 2 / sc, wrap = 5.5 * 8 * 4096, m = (z: number) => z - Math.floor(z / wrap) * wrap;
  if (part) { page(K.wt, W, H, K.ws); gl.bindFramebuffer(gl.FRAMEBUFFER, K.fb); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, K.wt, 0); gl.activeTexture(gl.TEXTURE3); gl.bindTexture(gl.TEXTURE_2D, lay); } else gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  gl.viewport(0, 0, W, H); gl.useProgram(K.stroke); const z = K.stroke; gl.uniform1i(u(z, 'tS'), 3); { const on = packsOn(gl); if (on) K.dressed = true; gl.uniform1f(u(z, 'packed'), on && land !== 'sea' && land !== 'floor' ? land === 'reef' || land === 'shoals' ? 2 : 1 : 0); ['tH', 'tC', 'tK'].forEach((n, i) => gl.uniform1i(u(z, n), i)); gl.uniform2f(u(z, 'mid'), v.cx, v.cy); gl.uniform2f(u(z, 'org'), B.x, B.y); gl.uniform2f(u(z, 'sun'), L.sun[0], L.sun[1]); for (const [n, x] of [['ppm', v.ppm], ['span', B.span], ['level', (M ? M.flood : 0) * 0.36], ['sunUp', M ? M.sun : 0.6], ['cloud', M ? M.cloud : 0], ['sea', land === 'reef' || land === 'shoals' ? 1 : 0], ['tile', 190 / lp]] as [string, number][]) gl.uniform1f(u(z, n), x); } gl.uniform2f(u(z, 'size'), v.w, v.h); gl.uniform2f(u(z, 'off'), m(ox), m(oy)); gl.uniform2f(u(z, 'rot'), cr, sr); gl.uniform1f(u(z, 'sc'), sc); gl.uniform1f(u(z, 'fine'), land === 'reef' ? 0.62 : land === 'floor' || land === 'platform' || land === 'shoals' ? 0.72 : 0.88); gl.uniform1f(u(z, 'seed'), ((lv % 7) + 7) % 7 * 3); strip(H); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.disable(gl.SCISSOR_TEST);
}

/** the lit ground for a view at an exact moment, for a picture that keeps still: whatever is lacking is waited for. null where it cannot be drawn */
export function litGround(L: Lay, v: View, M: Mood | null, t: number): HTMLCanvasElement | null { const K = start(); if (!K || K.gl.isContextLost() || !ready(K, true)) return null; const w = windowOf(v), B = K.kept.find(b => b.L === L && !b.rough && b.span === w.span && b.x === w.x && b.y === w.y) || keep(K, hand(K, L, w.x, w.y, w.span, making(L, w.x, w.y, w.span, N).run(1e9)!)), q = Math.min(1.5, v.dpr);
  cook = null; painted(K, B, L, v, M, t, Math.round(v.w * q), Math.round(v.h * q), ...lightOf(v, 1), v.h); laid = { B, v, on: packsOn(K.gl), coarse: false, mood: moodOf(M) }; lastAt = performance.now(); K.cv.style.width = v.w + 'px'; K.cv.style.height = v.h + 'px'; return K.cv; }   // (a picture that moves on from here goes on with this land)

// Under a moving picture the land is a canvas of its own on the page, below the clear one the animals are on: nothing is copied from one to the other. It is painted twelve times a second (the
// animals move at thirty); between two paintings a view that is dragged or pinched only slides and stretches it. While a hand is at it, it is painted a little larger than the screen.
// Its heights are worked out beside the page (land.worker.ts): a rough one first, then the whole.
interface Cook { B: Baked; L: Lay; v: View; M: Mood | null; t: number; on: boolean; W: number; H: number; pass: 0 | 1; at: number; mood: string; tall: number }
let cook: Cook | null = null, laid: { B: Baked; v: View; /** with the texture packs */ on: boolean; coarse: boolean; mood: string } | null = null, lastAt = 0, movedAt = -1e9, was = '';
let helper: Worker | null | undefined, helped: Lay | null = null, wanted: (Win & { id: number; run?: (ms: number) => Land | null }) | null = null, came: { id: number; land: Land }[] = [], ids = 0;
/** begin, before the scene is even here: its programs and its helper take a moment to come */
export function landSoon() { start(); if (helper === undefined && chip) try { helper = new Worker(new URL('./land.worker.ts', import.meta.url), { type: 'module' }); helper.onmessage = (e: MessageEvent<{ id: number; land: Land }>) => { came.push(e.data); }; helper.onerror = () => { helper = null; if (wanted) wanted = null; }; } catch { helper = null; } }
function want(L: Lay, w: { x: number; y: number; span: number }) { wanted = { L, ...w, id: ++ids }; if (helper) { if (helped !== L) { helped = L; helper.postMessage({ scene: L.scene }); } helper.postMessage({ id: ids, x: w.x, y: w.y, span: w.span }); } else wanted.run = making(L, w.x, w.y, w.span, N).run; }
/** lay the land under a moving picture, in `host`. none: this device cannot (the plain ground is drawn instead). wait: it is on its way. rough: it is there, its detail still coming */
export function landUnder(host: HTMLElement, L: Lay, v: View, M: Mood | null, t: number): 'none' | 'wait' | 'rough' | 'whole' { landSoon(); const K = start(); if (!K || K.gl.isContextLost()) return 'none'; if (!ready(K, false)) return chip ? 'wait' : 'none'; const { cv } = K, now = performance.now(), w = windowOf(v), key = [v.w, v.h, v.ppm, v.cx, v.cy].join();
  if (key !== was) { if (was && laid) movedAt = now; was = key; }
  // what has come from the helper; and what to ask for next: the land round the view, before the hand that drags it gets there
  let given = false; for (const c of came.splice(0)) if (wanted?.id === c.id) { keep(K, hand(K, wanted.L, wanted.x, wanted.y, wanted.span, c.land)); given = true; if (c.land.n === N) wanted = null; }
  if (wanted?.run) { const d = wanted.run(K.kept.some(b => b.L === L) ? 6 : 24); if (d) { keep(K, hand(K, wanted.L, wanted.x, wanted.y, wanted.span, d)); wanted = null; } }
  if (!K.kept.some(b => !b.rough && holds(b, L, v, w.r, 1.12)) && (!wanted || wanted.L !== L || !holds(wanted, L, v, w.r, 1))) want(L, w);
  const B = K.kept.find(b => !b.rough && holds(b, L, v, w.r, 1)) || K.kept.find(b => holds(b, L, v, w.r, 1)) || K.kept.find(b => b.L === L); if (!B || given && !laid) return 'wait';   /* (the first land of all is handed over in one frame and painted in the next: together with the animals’ first picture they were the longest stop of the opening) */
  // is it time to paint, or will it do to slide what is there?
  const floor = L.scene.land === 'floor', still = now - movedAt > 260, s = laid ? v.ppm / laid.v.ppm : 1, [dx, dy] = laid ? shiftOf(v, laid.v) : [0, 0], fits = !!laid && laid.B.L === L && s > 0.8 && s < 1.3 && Math.abs(dx) <= (laid.v.w * s - v.w) / 2 + 0.5 && Math.abs(dy) <= (laid.v.h * s - v.h) / 2 + 0.5, same = fits && !dx && !dy && s === 1;
  const on = packsOn(K.gl, false), set = on || document.documentElement.dataset.packs === '0' || now - K.asked > 6000, fresh = !!laid && laid.B === B && laid.on === on && !laid.coarse; timed(K, now);
  if (cook && (cook.B !== B || cook.on !== on || cook.v.ppm !== v.ppm || !within(v, cook.v))) cook = null;
  // `quick`: the chip does a whole land in the time of a frame. It is painted straight onto the page, twelve times a second
  LAND.wants = false; if (quick() && (fits || B.rough || set)) { cook = null; if (!fits || !fresh || now - lastAt >= Math.max(78 / sharp(), 3 * took) || floor && !same) { const out = !still && !floor ? 56 : 0; lay(K, B, L, v, M, t, out, 1, sharp(), on); lastAt = now; } }
  // or it does not. Then a coarse one stands at once wherever there is none, the fine one is made behind it a strip in each frame, and the water lies calm: it is painted again when the light has changed or the hand has moved the view
  else { if (!fits || floor && !same) { lay(K, B, L, v, M, t, floor ? 0 : 56, 0.4, 1, on); lastAt = now; }
    const mood = moodOf(M); if (!cook && !B.rough && set && still && (!fresh || laid!.mood !== mood && now - lastAt > Math.max(2500, 4 * took) || floor && !same)) { const big = { ...v, w: v.w + 2 * OUT, h: v.h + 2 * OUT }, q = Math.min(1.5, v.fine ?? v.dpr); cook = { B, L, v: floor ? v : big, M, t, on, W: Math.round((floor ? v.w : big.w) * q), H: Math.round((floor ? v.h : big.h) * q), pass: 0, at: 0, mood, tall: v.h }; took = 0; }
    LAND.wants = !!cook; if (cook && !fence && !bodiesAsked() && (LAND.last !== 'land' || ++idle > 1)) { idle = 0; LAND.last = 'land'; const c = cook, to = Math.min(1, c.at + share); painted(K, c.B, c.L, c.v, c.M, c.t, c.W, c.H, ...lightOf(c.v, 1), c.tall, [c.pass, c.at, to]); c.at = to; if (to >= 1) { if (c.pass) serve(K, c, now); else { c.pass = 1; c.at = 0; } } mark(K, now); } }
  if (cv.parentNode !== host) host.prepend(cv); const [X, Y] = shiftOf(v, laid!.v), z = v.ppm / laid!.v.ppm; cv.style.transform = `translate(${(X + (v.w - laid!.v.w) / 2).toFixed(2)}px,${(Y + (v.h - laid!.v.h) / 2).toFixed(2)}px)` + (z === 1 ? '' : ` scale(${z.toFixed(5)})`); return laid!.B.rough || laid!.coarse || laid!.on !== on || !set ? 'rough' : 'whole'; }
const OUT = 20, lightOf = (v: View, k: number): [number, number] => [Math.max(8, Math.round(v.w * 0.8 * k)), Math.max(8, Math.round(v.h * 0.8 * k))], within = (v: View, o: View) => { const [x, y] = shiftOf(v, o); return Math.abs(x) <= (o.w - v.w) / 2 + 0.5 && Math.abs(y) <= (o.h - v.h) / 2 + 0.5; };
/** the light of a moment, in steps small enough that nobody sees one follow another */
const moodOf = (m: Mood | null) => m ? [m.sun * 25, m.cloud * 14, m.wind * 5, m.rain * 8, m.mist * 14, m.flood * 25].map(Math.round).join() : '';
/** a whole land straight onto the page, `coarse` as fine (1: as fine as it gets) */
function lay(K: Chip, B: Baked, L: Lay, v: View, M: Mood | null, t: number, out: number, coarse: number, k: number, on: boolean) { const big = { ...v, w: v.w + 2 * out, h: v.h + 2 * out }, q = Math.min(1.5, v.fine ?? v.dpr) * k * coarse; painted(K, B, L, big, M, t, Math.round(big.w * q), Math.round(big.h * q), ...lightOf(big, k * coarse), v.h); laid = { B, v: big, on, coarse: coarse < 1, mood: moodOf(M) }; K.cv.style.width = big.w + 'px'; K.cv.style.height = big.h + 'px'; if (coarse === 1) mark(K, performance.now()); }
/** the land that was made a strip at a time is whole: it is put on the page */
function serve(K: Chip, c: Cook, now: number) { const { gl, cv } = K; if (cv.width !== c.W || cv.height !== c.H) { cv.width = c.W; cv.height = c.H; } gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, c.W, c.H); gl.useProgram(K.lay); gl.activeTexture(gl.TEXTURE3); gl.bindTexture(gl.TEXTURE_2D, K.wt); if (!K.at.has('lay')) K.at.set('lay', gl.getUniformLocation(K.lay, 'tP')); gl.uniform1i(K.at.get('lay')!, 3); gl.drawArrays(gl.TRIANGLES, 0, 3);
  laid = { B: c.B, v: c.v, on: c.on, coarse: false, mood: c.mood }; cv.style.width = c.v.w + 'px'; cv.style.height = c.v.h + 'px'; lastAt = now; cook = null; }
// How fast this chip is. A fence is set behind each piece of the land and looked at once a frame, never waited for; how much longer that frame was than the ones with no land in them is what the piece cost.
// What costs little is asked for in larger pieces, up to the whole land in one; what costs much, in smaller ones.
let idle = 0; LAND.busy = () => !!fence && performance.now() - fence.at < 1500; let share = 0.25, took = 0, usual = 33, before = 0, dear = 0, fence: { s: WebGLSync; at: number; all: boolean; share: number } | null = null; const quick = () => share >= 1;
function mark(K: Chip, now: number) { const { gl } = K; if (fence) { gl.deleteSync(fence.s); fence = null; } const s = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0); gl.flush(); if (s) fence = { s, at: now, all: quick(), share }; }
function timed(K: Chip, now: number) { const gap = now - before; before = now; if (!fence) { if (gap < 1000) usual += (Math.max(16, Math.min(50, gap)) - usual) * 0.2; return; }   /* (never more than 50: a place that opens with a few long frames would take those for its own pace, find the land cheap beside them, and paint it whole in every frame, with no turn left for the animals) */ if (K.gl.getSyncParameter(fence.s, K.gl.SYNC_STATUS) !== K.gl.SIGNALED && now - fence.at < 4000) return;
  const cost = Math.max(0, now - fence.at - usual); K.gl.deleteSync(fence.s); if (fence.all) took = cost; else took += cost; const slack = laid?.coarse ? 3 : 1;   /* (the first one, with nothing fine to look at yet, may take larger bites) */
  if (cost < 24 * slack) { share = Math.min(1, share * 2); dear = 0; } else if (cost > 60 * slack && (!quick() || ++dear > 2)) { share = Math.max(1 / 32, share / 2); dear = 0; } fence = null; }
/** how far on the screen the middle of an earlier view now stands from the middle */
const shiftOf = (v: View, o: View): [number, number] => { const dx = (o.cx - v.cx) * v.ppm, dy = (o.cy - v.cy) * v.ppm, c = Math.cos(v.rot), s = Math.sin(v.rot); return [dx * c + dy * s, dx * s - dy * c]; };
/** the reader has left the scene: its land is let go of, and the helper with it */
export function landGone() { LAND.wants = false; helper?.terminate(); helper = undefined; helped = wanted = laid = cook = null; fence = null; came = []; was = ''; movedAt = -1e9; if (chip) { chip.kept.splice(0).forEach(b => b.tex.forEach(T => chip!.gl.deleteTexture(T))); chip.cv.remove(); chip.cv.width = chip.cv.height = 1; } }
onPacks(() => { lastAt = 0; });
