// The wind and the rings on water as the graphics card has them. elements.ts works out the same on the page, for the animals; a land that is only painted needs no more than this (docs/SMOOTH.md, rule 6).
// (metres a second a gust crosses the land; how far behind its front it dies down, metres; how fast a ring spreads, and how high it stands)
export const SPEED = 7, TRAIL = 28, SPREAD = 0.55, HIGH = 0.03;
/** the same for the graphics card: `windAt(place)` gives which way it blows and how hard, `ringsAt(place)` how high the rings stand there. Set gW and gG from E.gusts, gR from E.rings */
export const ELEMENTS_GLSL = `uniform vec4 gW, gG[4], gR[6];
float gShape(float b,float s,float p){ float q=b+3.*sin(s/7.+p*1.7)+5.*sin(s/19.+p); if(q<-1.||q>120.) return 0.; return smoothstep(-1.,5.,q)*exp(-max(0.,q-5.)/${TRAIL}.)*(1.-smoothstep(80.,120.,q))*(.62+.38*sin(s/31.+p*2.3))*(1.+.14*sin(q*.75+s/5.)+.1*sin(q*1.9+p)); }
vec3 windAt(vec2 p){ float a=dot(p,gW.xy),s=dot(p,vec2(-gW.y,gW.x)),l=0.,u=gW.w-a/${SPEED}.; vec2 v=vec2(0.); for(int i=0;i<4;i++){ vec4 g=gG[i]; float b=g.x-a,k=cos(g.w),n=sin(g.w); v+=g.y*gShape(b,s,g.z)*vec2(gW.x*k-gW.y*n,gW.y*k+gW.x*n); l=max(l,min(1.,4.*g.y)*smoothstep(22.,46.,b)*(1.-smoothstep(64.,96.,b))); }
  v+=gW.xy*gW.z*(1.+.4*sin(u*.37+1.3)+.25*sin(u*.83))*(1.-.6*l); float g=length(v); return vec3(v/max(g,1e-4),min(g,1.5)); }
float ringsAt(vec2 p){ float y=0.; for(int i=0;i<6;i++){ vec4 r=gR[i]; if(r.w<=0.) continue; float q=distance(p,r.xy)-r.z, w=.12+.14*r.z; y+=${HIGH}*r.w*exp(-q*q/(w*w))*cos(6.2832*q/(.2+.12*r.z)); } return y; }`;
