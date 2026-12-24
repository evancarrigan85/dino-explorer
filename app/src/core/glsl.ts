// What every shader of the core begins with (kit.ts puts it there): where a point is seen, how the light falls, how far things are bleached, and the line. One light for the land and the bodies, so that they stand in the same air.
// The look (docs/DESIGN.md) is made here and in what is baked, never over the finished picture. `tooth` is the hand in it: a baked value, −½ to ½, that follows the strokes of the coat or the ground. It breaks the edge between sun
// and shade, and the line, so that they are drawn and not computed; and because it lies in the surface it moves with it and never swims.
export const HEAD = `#version 300 es
precision highp float; precision highp int; precision highp sampler2DShadow; precision highp sampler2DArray;
#define UP 0.8
layout(std140) uniform Frame {
  vec4 cam;    // the middle of the page as it is seen (X, Y-UP*Z); 2/wide, 2/high
  vec4 deep;   // the furthest row that counts, how many rows; pixels to a metre; the clock in seconds
  vec4 box;    // the edges of the page as things are seen: left, top, right, bottom
  vec4 sunV;   // toward the sun; how much cloud
  vec4 fall;   // how far a shadow is thrown for a metre of height (x, y); the height of the water; the wind
  vec4 sunC; vec4 skyC; vec4 airC;   // light, not paint. airC.w: how much air lies over what is far
  vec4 sky;    // rain, mist, dust, snow
  vec4 smap;   // the sun's map: left, top, 1/wide, 1/high
  vec4 plan;   // the map of the land: left, top, 1/wide, 1/high
  vec4 most;   // extras (0, 1, 2); 1 when it is a still picture; pixels to a point; 1/pixels to a metre
};
uniform sampler2DShadow tDark; uniform sampler2D tPlan;
const vec3 EYE=vec3(0.,.6246950,.7808688);   // toward us: along a line of sight Y and Z grow together (0, UP, 1)
/* where a point of the board is seen, and how near it is: of all that is seen at one place, the largest Y */
vec4 onPage(vec3 P){ return vec4((P.x-cam.x)*cam.z,(cam.y-P.y+UP*P.z)*cam.w,1.-2.*clamp((P.y-deep.x)/deep.y,0.,1.),1.); }
/* the same for the sun's map: a point is laid where its shadow falls, the highest on top */
vec4 inDark(vec3 P){ vec2 q=(P.xy+fall.xy*P.z-smap.xy)*smap.zw; return vec4(q*2.-1.,1.-2.*clamp((P.z+4.)/40.,0.,1.),1.); }
/* the land as a map: its height, and whether the sun reaches the ground there past everything that stands still */
vec2 landAt(vec2 p){ return textureLod(tPlan,(p-plan.xy)*plan.zw,0.).xy; }
`;
export const LIGHT = `
/* the shade of what moves: 1 in the sun. One look, four neighbours weighed by the chip itself; its edge is drawn (tooth moves it by a hand's breadth) and stays a line close up, where a point of the map covers several of the page */
float moving(vec3 P,vec3 n,float tooth){ vec3 q=P+n*.05; q.xy+=vec2(.16,-.11)*tooth; vec2 m=(q.xy+fall.xy*q.z-smap.xy)*smap.zw; vec2 i=step(vec2(0.),m)*step(m,vec2(1.)); float k=texture(tDark,vec3(m,1.-clamp((q.z+4.10)/40.,0.,1.))); return mix(1.,smoothstep(.22,.78,k),i.x*i.y); }
float moving(vec3 P,vec3 n){ return moving(P,n,0.); }
/* the shade of clouds, that goes over the land with the wind: large, and lying on things, not over the page. sunV.w: how much of the sky they take */
float cloudy(vec3 P){ vec2 s=P.xy-vec2(P.z*fall.x,P.z*fall.y)-vec2(deep.w*2.1,deep.w*.7); float k=sin(s.x*.047+1.7*sin(s.y*.021))+sin(s.y*.063+1.3*sin(s.x*.031+2.))+.6*sin((s.x+s.y)*.11+3.); return smoothstep(-.12,.12,k+3.3*sunV.w-2.35)*smoothstep(.04,.2,sunV.w); }
/* a hard edge, one pixel soft at any distance, broken by the hand */
float edge(float k,float tooth){ float w=max(fwidth(k)*.75,.012); return smoothstep(-w,w,k+tooth); }
/* paint in the light of the hour. n: which way it faces; open: how much the sun reaches it past what stands still (baked); sun (out): is this point in the sun? */
vec3 painted(vec3 paint,vec3 n,vec3 P,float open,float tooth,out float sun){ float d=dot(n,sunV.xyz); sun=min(edge(d-.08,tooth*.34),edge(open-.5,tooth*.5))*moving(P,n,tooth)*(1.-.80*cloudy(P));
  vec3 c=paint*(skyC.rgb*(.78+.22*n.z)+sunC.rgb*sun*(.70+.30*max(d,0.))); float g=dot(c,vec3(.30,.59,.11)); return max(vec3(0.),mix(c,vec3(g)+(c-g)*1.22,1.-sun)); }   // (deep shade keeps its colour)
/* a line of dark warm paint where a form turns away from us: it swells and thins with the strokes, and is lost in the light. thick: 0 none, 1 a good line */
vec3 inked(vec3 c,vec3 n,float sun,float tooth,float thick){ float r=1.-abs(dot(n,EYE)), k=smoothstep(.70,.94,r+tooth*.30-.16*sun)*thick; return mix(c,c*.22+vec3(.030,.018,.012),clamp(k,0.,.92)); }
/* what stands in water, or lies under it, seen through it */
vec3 drowned(vec3 c,vec3 P,vec3 water){ float d=(fall.z-P.z)*1.28; return d<=0.?c:mix(c*mix(vec3(1.),vec3(.62,.80,.78),min(d*1.6,1.)),water,1.-exp(-d*1.9)); }
/* the air: what is far up the page is bleached toward the sky's own colour; mist lies low */
vec3 airy(vec3 c,vec3 P){ float f=clamp((box.w-P.y+UP*P.z)/(box.w-box.y),0.,1.), a=airC.w*f*f*f+sky.y*.30*exp(-max(P.z-fall.z,0.)*1.5)*(.35+.65*f); return mix(c,airC.rgb,min(a,.8)); }
`;
