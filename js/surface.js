// What things are made of. The game draws its own tiling textures once at start (nothing to download) and keeps them in one stack.
// Each layer: red and green = slope of the bumps, blue = light and dark, alpha = shine and wear.
import * as T from '../lib/three.min.js';

export const MAT = { paint: 0, wood: 1, stone: 2, metal: 3, cloth: 4, feather: 5, bark: 6, leaf: 7, turf: 8, dirt: 9, rock: 10, snow: 11, skin: 12, gloss: 13, hair: 14, eye: 15 }; // from skin on there is no texture: gfx.js paints them
// a colour says what it is made of, unless a model says otherwise with { m: 'wood' }
const c = new T.Color(), hsl = {};
export function guess(col) {
  c.set(col).getHSL(hsl, T.SRGBColorSpace); const h = hsl.h * 360, s = hsl.s, l = hsl.l;
  if (s < .2 && l > .24 && l < .8) return h > 190 || h === 0 ? MAT.metal : MAT.stone;
  if (h > 18 && h < 42 && s > .22 && s < .62 && l > .22 && l < .72) return MAT.wood;
  if (h > 38 && h < 50 && s > .55 && l < .62) return MAT.metal; // brass and gold
  if (s < .25 && l <= .24) return MAT.metal;
  return MAT.paint;
}

const FRAG = `precision highp float; varying vec2 v; uniform float L; uniform float S;
float h1(vec2 p){ p=fract(p*vec2(.1031,.1030)+.013); p+=dot(p,p.yx+33.33); return fract((p.x+p.y)*p.x); }
vec2 h2(vec2 p){ return vec2(h1(p),h1(p+47.3)); }
float n1(vec2 p,vec2 w){ vec2 i=floor(p),f=p-i; f=f*f*f*(f*(f*6.-15.)+10.); return mix(mix(h1(mod(i,w)),h1(mod(i+vec2(1.,0.),w)),f.x),mix(h1(mod(i+vec2(0.,1.),w)),h1(mod(i+1.,w)),f.x),f.y); }
float fb(vec2 u,vec2 w){ float a=.5,s=0.,t=0.; for(int i=0;i<5;i++){ s+=a*n1(u*w+float(i)*3.,w); t+=a; w*=2.; a*=.5; } return s/t; }
// nearest and second nearest point, and which cell
vec4 vo(vec2 u,vec2 w,float j){ vec2 p=u*w,i=floor(p),f=p-i; float a=9.,b=9.; vec2 id=vec2(0.); for(int y=-1;y<2;y++) for(int x=-1;x<2;x++){ vec2 g=vec2(float(x),float(y)),k=mod(i+g,w); vec2 d=g+.5+(h2(k)-.5)*j-f; float q=dot(d,d); if(q<a){ b=a; a=q; id=k; } else if(q<b) b=q; } return vec4(sqrt(a),sqrt(b),h1(id+3.),h1(id+91.)); }
float sc(vec2 u,float w,float n){ float r=0.; for(int k=0;k<3;k++){ float a=float(k)*2.1+.4; vec2 q=vec2(floor(cos(a)*3.+.5),floor(sin(a)*3.+.5)); float t=n1(vec2(u.x*q.x+u.y*q.y,u.x*q.y-u.y*q.x)*vec2(n,3.),vec2(n,3.)); r=max(r,smoothstep(.93,1.,t)*step(.4,n1(u*w,vec2(w)))); } return r; }
// height, shade, shine
vec3 mt(vec2 u){
  if(L<.5){ float n=fb(u,vec2(4.)),f=fb(u+.3,vec2(24.)); float s=sc(u,6.,60.); float chip=smoothstep(.66,.7,fb(u+.7,vec2(9.))); return vec3(f*.25-s*.35-chip*.5,.5+(n-.5)*.22-chip*.16+s*.12,.5+(n-.5)*.5+s*.3+chip*.2); }
  if(L<1.5){ float row=floor(u.y*4.),r=h1(vec2(row,5.)); vec2 q=vec2(u.x+r,u.y); float wv=fb(q,vec2(3.,4.)); float g=n1(vec2(q.x*4.,(q.y+wv*.05)*96.),vec2(4.,96.)); float g2=n1(vec2(q.x*9.,(q.y+wv*.03)*200.),vec2(9.,200.)); float ed=abs(fract(u.y*4.)-.5)*2.; float gap=smoothstep(.93,.985,ed); vec4 k=vo(q,vec2(3.,4.),.9); float kn=smoothstep(.17,.05,k.x)*step(.72,k.z); float ring=sin(k.x*90.)*.5+.5; float kz=smoothstep(.34,.1,k.x)*step(.72,k.z); g=mix(g,ring,kz*.7); return vec3(g*.55+g2*.3-gap*1.6-kn*.5,.5+(r-.5)*.24+(g-.5)*.34+(g2-.5)*.16-gap*.42-kn*.3,.45+g*.3+gap*.4); }
  if(L<2.5){ float n=fb(u,vec2(5.)),p=fb(u+.4,vec2(36.)); vec4 k=vo(u+(fb(u,vec2(8.))-.5)*.08,vec2(4.),1.); float cr=smoothstep(.05,.0,k.y-k.x)*smoothstep(.45,.6,fb(u+.1,vec2(4.))); float pit=smoothstep(.66,.8,p); return vec3(n*.9+p*.6-cr*1.2-pit*.6,.5+(n-.5)*.5+(p-.5)*.3-cr*.3-pit*.12,.6+n*.3); }
  if(L<3.5){ float br=n1(u*vec2(7.,150.),vec2(7.,150.)),n=fb(u,vec2(4.)),f=fb(u+.21,vec2(14.)); float rust=smoothstep(.56,.72,n*.6+f*.5); float s=sc(u+.13,5.,80.); return vec3(br*.1-s*.3+rust*f*.7,.5+(br-.5)*.1+(n-.5)*.16+s*.22,rust); }
  if(L<4.5){ vec2 q=u*40.; float a=abs(sin(q.x*3.14159)),b=abs(sin(q.y*3.14159)); float ch=mod(floor(q.x)+floor(q.y),2.); float w=mix(a*.9+b*.2,b*.9+a*.2,ch); float n=fb(u,vec2(3.)); return vec3(w*.5+n*1.4,.5+(w-.6)*.3+(n-.5)*.3,.8); }
  if(L<5.5){ float h=0.,sh=.5; vec2 w=vec2(7.,9.); float best=-1.; for(int k=0;k<3;k++){ float r=floor(u.y*w.y)+float(k); float y=(r+.62)/w.y-u.y; float ox=mod(r,2.)*.5; float cx=floor(u.x*w.x-ox)+.5+ox; vec2 d=vec2((u.x*w.x-cx),y*w.y/1.75); float l=length(d*vec2(1.25,1.)); if(l<.95&&d.y>-.15&&best<0.){ best=1.; float id=h1(vec2(mod(cx,w.x),mod(r,w.y))); float barb=sin((d.y*2.+abs(d.x)*3.)*26.)*.5+.5; h=(1.-l)*.8+barb*.1+(1.-smoothstep(.0,.05,abs(d.x)))*.18; sh=.44+(id-.5)*.14+(1.-l)*.26+barb*.05-smoothstep(.78,.95,l)*.2; } } return vec3(h,sh,.8); }
  if(L<6.5){ float n=fb(u,vec2(3.,2.)); vec2 q=vec2(u.x+n*.1,u.y); float r=abs(n1(q*vec2(16.,3.),vec2(16.,3.))-.5)*2.; float r2=abs(n1(q*vec2(34.,9.),vec2(34.,9.))-.5)*2.; float h=pow(r,.6)*.9+r2*.4; return vec3(h*1.5,.28+h*.32+(n-.5)*.2,.85); }
  if(L<7.5){ float h=0.,s=.35; for(int k=0;k<3;k++){ vec4 q=vo(u+float(k)*.137,vec2(9.+float(k)*4.),1.); float t=1.-q.x*1.25; if(t+q.z*.4>h){ h=t+q.z*.4; s=.24+t*.42+(q.w-.5)*.26; } } return vec3(h*1.5,s,.6); }
  if(L<8.5){ float n=fb(u,vec2(5.)); vec2 q=u+vec2(n*.05); float a=n1(q*vec2(60.,18.),vec2(60.,18.)),b=n1(q.yx*vec2(52.,16.),vec2(52.,16.)); float m=fb(u+.6,vec2(9.)); float h=mix(a,b,smoothstep(.4,.6,m)); return vec3(h*.9+n*.8,.32+h*.3+(n-.5)*.4+(m-.5)*.2,.8); }
  if(L<9.5){ float n=fb(u,vec2(5.)),f=fb(u+.2,vec2(30.)),c1=fb(u+.6,vec2(3.)); vec2 wu=u+(vec2(fb(u+.1,vec2(20.)),fb(u+.5,vec2(20.)))-.5)*.05; vec4 p=vo(wu,vec2(12.),1.),p2=vo(wu+.37,vec2(30.),1.); float a=smoothstep(.3,.16,p.x)*step(.86,p.z),b=smoothstep(.34,.14,p2.x)*step(.72,p2.z); float h=n*1.1+f*.6+a*.5+b*.28; return vec3(h,.44+(n-.5)*.55+(f-.5)*.35+(c1-.5)*.3+a*(p.w-.4)*.3+b*(p2.w-.5)*.3,.85-a*.2); }
  if(L<10.5){ float w=fb(u,vec2(3.)),w2=fb(u+.31,vec2(7.)); float y=u.y+(w-.5)*.22+(w2-.5)*.05; float st=n1(vec2(u.x*2.,y*9.),vec2(2.,9.)),st2=n1(vec2(u.x*5.,y*30.),vec2(5.,30.)); st=mix(st,smoothstep(.3,.7,st),.7); float bl=n1(vec2(u.x*7.+floor(y*9.)*3.,y*4.5),vec2(7.,4.)); float g=fb(u+.5,vec2(26.)),v2=fb(u+.8,vec2(5.)); float rg=1.-abs(fb(u+.13,vec2(4.))-.5)*7.; rg=max(0.,rg); rg*=rg*smoothstep(.45,.65,v2); return vec3(st*1.7+st2*.45+bl*.9+g*.55-rg*.55,.45+(st-.5)*.34+(st2-.5)*.2+(bl-.5)*.2+(g-.5)*.3+(v2-.5)*.3-rg*.14,.85); }
  float n=fb(u,vec2(3.)),f=fb(u+.3,vec2(40.)),r=n1(u*vec2(6.,26.)+vec2(0.,n*2.),vec2(6.,26.)); float g=step(.972,h1(floor(u*170.))); return vec3(n*1.3+r*.35+f*.3,.5+(n-.5)*.2+(f-.5)*.1,.62-g*.6);
}
void main(){ float e=1./S; vec3 a=mt(v),x=mt(v+vec2(e,0.)),y=mt(v+vec2(0.,e)); vec2 g=vec2(x.x-a.x,y.x-a.x)*S/64.; gl_FragColor=vec4(clamp(g*.5+.5,0.,1.),clamp(a.y,0.,1.),clamp(a.z,0.,1.)); }`;

export function surfaces(r, size) {
  const n = 12, S = size, data = new Uint8Array(S * S * 4 * n), rt = new T.WebGLRenderTarget(S, S, { depthBuffer: false, minFilter: T.NearestFilter, magFilter: T.NearestFilter });
  const m = new T.ShaderMaterial({ vertexShader: 'varying vec2 v; void main(){ v=uv; gl_Position=vec4(position.xy,0.,1.); }', fragmentShader: FRAG, uniforms: { L: { value: 0 }, S: { value: S } }, depthTest: false, depthWrite: false, blending: 0 });
  const q = new T.Mesh(new T.PlaneGeometry(2, 2), m), s = new T.Scene(), cam = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1); q.frustumCulled = false; s.add(q);
  const old = r.getRenderTarget(); for (let i = 0; i < n; i++) { m.uniforms.L.value = i; r.setRenderTarget(rt); r.render(s, cam); r.readRenderTargetPixels(rt, 0, 0, S, S, data.subarray(i * S * S * 4, (i + 1) * S * S * 4)); }
  r.setRenderTarget(old); rt.dispose(); m.dispose(); q.geometry.dispose();
  const t = new T.DataTexture(data, S, S); t.isDataTexture = false; t.isDataArrayTexture = true; t.image = { data, width: S, height: S, depth: n }; t.layerUpdates = new Set(); t.wrapS = t.wrapT = t.wrapR = T.RepeatWrapping; t.minFilter = T.LinearMipmapLinearFilter; t.magFilter = T.LinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.unpackAlignment = 1; t.needsUpdate = true;
  t.onUpdate = () => { t.image.data = null; }; return t;
}
