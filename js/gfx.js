// The look: renderer, light, sky with the black hole, shared material, glow and colour finish, and the speed governor.
// One shared set of uniforms (U) feeds every material, so the whole world can bend toward the hole at once.
import * as T from '../lib/three.min.js';
import { clamp, damp, fbm, noise } from './math.js';
import { bakeTex, FEEL, FROM, TEX } from './tex.js';

export const U = {
  uTime: { value: 0 }, uHole: { value: new T.Vector4(0, 60, 0, 0) }, // xyz place, w pull
  uSun: { value: new T.Vector3(.4, .5, .3).normalize() }, uSunCol: { value: new T.Color('#ffd9a0') },
  uFog: { value: new T.Color('#a8c4d8') }, uFogSun: { value: new T.Color('#ffd9a0') }, uFogK: { value: new T.Vector3(.008, .06, 0) }, // density, height falloff, base height
  uNoise: { value: null }, uRim: { value: new T.Color('#88aaff') }, uEcho: { value: new T.Color('#a03cff') }, uWind: { value: 1 },
  uTex: { value: null }, uCS: { value: .5 }, uShM: { value: null }, uShX: { value: new T.Matrix4() }, // surfaces, how dark cloud shadows are, the sun's shadow map and the way into it
};
const F1 = v => Number(v).toFixed(3), n1 = FEEL.length;
const FEELS = `const vec4 FEEL[${n1}]=vec4[${n1}](${FEEL.map(f => `vec4(${f.map(F1).join()})`).join()}); const float FROM[${n1}]=float[${n1}](${FEEL.map((_, i) => F1(FROM(i))).join()});`;
// drifting cloud shade, the same everywhere it is asked for
export const CLOUDS = `uniform float uCS; float shade(vec3 p){ vec2 u=(p.xz-uSun.xz/max(.25,uSun.y)*p.y)*.0062+uTime*vec2(.0042,.0021); float n=texture2D(uNoise,u).r*.72+texture2D(uNoise,u*2.7).g*.28; return 1.-uCS*smoothstep(.44,.6,n); }`;
const NOISE = `
uniform sampler2D uNoise; uniform float uTime; uniform vec4 uHole;
vec3 warp(vec3 p){ if(uHole.w<=0.) return p; vec3 d=uHole.xyz-p; float l=length(d.xz); float k=uHole.w*exp(-l*.028); float s=sin(p.x*.35+uTime*1.3)*cos(p.z*.31-uTime); p.y+=k*(9.*k+s*1.1); float a=k*.22; vec2 q=p.xz-uHole.xz; p.xz=uHole.xz+mat2(cos(a),-sin(a),sin(a),cos(a))*q*(1.-k*.12); return p; }`;
const RIG = [`void rig(inout vec3 p, inout vec3 n){}`,
  `attribute vec4 iA; attribute vec4 iB; attribute float aPart; attribute vec3 aPiv;
  void rX(inout vec3 v,float a){ float c=cos(a),s=sin(a); v.yz=vec2(c*v.y-s*v.z,s*v.y+c*v.z);} void rY(inout vec3 v,float a){ float c=cos(a),s=sin(a); v.xz=vec2(c*v.x+s*v.z,-s*v.x+c*v.z);} void rZ(inout vec3 v,float a){ float c=cos(a),s=sin(a); v.xy=vec2(c*v.x-s*v.y,s*v.x+c*v.y);}
  #if RIG==1
  void rig(inout vec3 p, inout vec3 n){ float w=sin(iA.x), st=iB.y;
    if(aPart>.5){ p-=aPiv; if(aPart<1.5){ float a=iA.z-iA.w*.35+st*.25; rX(p,a); rX(n,a); float t=st*sin(uTime*9.+iA.x)*.35; rZ(p,t); rZ(n,t);} else if(aPart<3.5){ float a=(aPart<2.5?1.:-1.)*w*iA.y*.95; rX(p,a); rX(n,a); } else { float g=aPart<4.5?1.:-1.; float a=g*(iA.w*.9+iB.w*(.35+.75*sin(uTime*22.+iA.x))); rZ(p,a); rZ(n,a); } p+=aPiv; }
    if(aPart<1.5||aPart>3.5){ float r=w*.13*iA.y+st*sin(uTime*7.+iA.x)*.08; rZ(p,r); rZ(n,r); p.y+=abs(cos(iA.x))*.07*iA.y; }
    p.y*=1.-.3*st; p.xz*=1.+.12*st; }
  #elif RIG==2
  void rig(inout vec3 p, inout vec3 n){ float w=sin(iA.x);
    if(aPart>.5){ p-=aPiv; float a=0.; if(aPart<1.5) a=iA.z*.6; else if(aPart<3.5) a=(aPart<2.5?1.:-1.)*w*iA.y*.85; else if(aPart<4.5) a=iB.w>.01?-2.7*iB.w:(-.9+iA.z+w*.12*iA.y); else if(aPart<5.5) a=iB.w>.01?-2.7*iB.w:(iA.z-iA.w*.18); else a=0.; 
      if(aPart>5.5){ float f=(aPart<6.5?1.:-1.)*(.5+.5*sin(uTime*13.)); rY(p,f); rY(n,f);} else { rX(p,a); rX(n,a);} p+=aPiv; }
    if(aPart<1.5||aPart>3.5) p.y+=abs(cos(iA.x))*.05*iA.y; }
  #else
  void rig(inout vec3 p, inout vec3 n){ if(aPart>.5){ if(aPart>2.5&&aPart<3.5){ p-=aPiv; rZ(p,iA.z); rZ(n,iA.z); p+=aPiv; } if(aPart>3.5){ p-=aPiv; float a=uTime*(iB.z>.5?0.:2.4); rZ(p,a); rZ(n,a); p+=aPiv; } else if(aPart>1.5){ p-=aPiv; p.z-=iA.w*.16; rX(p,iA.y); rX(n,iA.y); p+=aPiv; } rY(p,iA.x); rY(n,iA.x); if(iB.z>.5){ rX(p,.5); rX(n,.5); p.y-=.12; } } }
  #endif`];

// The shared material. o: { rig: 1 duck | 2 person | 3 turret, wind, leaf, ground, gun, gold, rough }. What a surface is comes from aTx on the model.
export function skin(o = {}) {
  const m = new T.MeshStandardMaterial({ vertexColors: true, roughness: o.rough === undefined ? .72 : o.rough, metalness: 0, envMapIntensity: o.env || 1, side: o.leaf ? T.DoubleSide : o.side || T.FrontSide, alphaToCoverage: !!o.leaf });
  m.defines = { ...m.defines, RIG: o.rig || 0 }; for (const k of ['gun', 'ground', 'wind', 'leaf', 'gold']) if (o[k]) m.defines[k.toUpperCase()] = 1;
  m.customProgramCacheKey = () => JSON.stringify([o.rig, o.gun, o.ground, o.wind, o.leaf, o.gold]);
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, U, o.uniforms || {});
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>
      ${NOISE} attribute float aEm; varying float vEm; varying vec3 vW; varying vec3 vL; varying vec3 vLN; varying vec4 vFx;
      ${o.rig ? RIG[1] : RIG[0]}
      #ifdef GROUND
      attribute vec2 aGr; varying vec2 vGr;
      #else
      attribute vec4 aTx; varying vec4 vTx;
      #endif`)
      .replace('#include <beginnormal_vertex>', `vec3 objectNormal=vec3(normal); vec3 rigP=vec3(position); rig(rigP,objectNormal); vEm=aEm; vFx=vec4(0.);
      #if RIG>0
        vFx=vec4(iB.x,iB.z,iB.y,iB.w);
      #endif
      #ifdef GROUND
        vGr=aGr;
      #else
        vTx=aTx;
      #endif`)
      .replace('#include <begin_vertex>', `vec3 transformed=rigP;`)
      .replace('#include <project_vertex>', `vec4 mvPosition=vec4(transformed,1.);
      #ifdef USE_INSTANCING
        mvPosition=instanceMatrix*mvPosition;
      #endif
      mvPosition=modelMatrix*mvPosition;
      #ifdef WIND
        float wd=sin(uTime*1.4+mvPosition.x*.35+mvPosition.z*.27)*.5+sin(uTime*3.1+mvPosition.x*.9)*.2; mvPosition.xz+=wd*.05*max(0.,transformed.y-1.);
        mvPosition.xyz+=.045*sin(uTime*vec3(2.3,2.9,2.1)+position.zxy*3.+mvPosition.x)*step(1.6,transformed.y);
      #endif
      vL=position; vLN=normal; 
      #ifndef GUN
        mvPosition.xyz=warp(mvPosition.xyz);
      #endif
      vW=mvPosition.xyz; mvPosition=viewMatrix*mvPosition; gl_Position=projectionMatrix*mvPosition;
      #ifdef GUN
        gl_Position.z=-gl_Position.w+(gl_Position.z+gl_Position.w)*.06; // drawn close, so it never pokes into a wall
      #endif`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      precision highp sampler2DArray; uniform sampler2DArray uTex; ${FEELS}
      uniform sampler2D uNoise; uniform float uTime; uniform vec3 uSun,uSunCol,uFog,uFogSun,uFogK,uRim,uEcho; varying float vEm; varying vec3 vW; varying vec3 vL; varying vec3 vLN; varying vec4 vFx; ${CLOUDS}
      float gR,gM,gCav; vec3 gNw;
      vec3 haze(vec3 c){ vec3 d=vW-cameraPosition; float l=length(d); vec3 v=d/l; float h=exp(-max(0.,(vW.y+cameraPosition.y)*.5-uFogK.z)*uFogK.y); float f=1.-exp(-max(0.,l-9.)*uFogK.x*(.3+h)); float s=pow(max(0.,dot(v,uSun)),9.)*.85; return mix(c,mix(uFog,uFogSun,s),clamp(f,0.,1.)); }
      #ifdef GROUND
      varying vec2 vGr; uniform vec3 gA,gB,gC,gD,gLay; uniform float gWet; uniform vec4 uCap[3]; uniform vec3 uCapC[3]; float gPud,gTop;
      float hexd(vec2 p){ p=abs(p); return max(dot(p,vec2(.5,.8660254)),p.x); }
      vec4 hexc(vec2 uv){ vec2 r=vec2(1.,1.7320508),h=r*.5; vec2 a=mod(uv,r)-h,b=mod(uv-h,r)-h; vec2 g=dot(a,a)<dot(b,b)?a:b; return vec4(g,.5-hexd(g),0.); }
      #else
      varying vec4 vTx; vec4 gTx,gF; float gWear;
      #endif`)
      .replace('#include <color_fragment>', `#include <color_fragment>
      #ifdef GROUND
        // turf (or snow, or dust) over trodden gravel over cliff, and the taller of two layers wins at the border
        vec2 gu=vL.xz; vec3 gn=normalize(vLN); vec4 big=texture2D(uNoise,gu*.021); float n2=texture2D(uNoise,gu*.14).g;
        vec4 t1=texture(uTex,vec3(gu*.4545,gLay.x)), t1b=texture(uTex,vec3(mat2(.8,.6,-.6,.8)*gu*.131+.4,gLay.x)), t2=texture(uTex,vec3(gu*.3846,gLay.y));
        float sideK=smoothstep(-.12,.12,abs(gn.x)-abs(gn.z)); vec4 t3=mix(texture(uTex,vec3(vL.xy*.17,gLay.z)),texture(uTex,vec3(vL.zy*.17+.3,gLay.z)),sideK), t4=texture(uTex,vec3((abs(gn.x)>abs(gn.z)?vL.zy:vL.xy)*.62,3.));
        float slope=1.-gn.y, pth=smoothstep(.95,.35,vGr.y+(n2-.5)*.9); 
        float kP=smoothstep(-.12,.12,pth-.5+(t2.g-t1.g)*.38), kC=smoothstep(-.09,.09,slope-.24+(t3.g-.5)*.2+(n2-.5)*.12);
        vec3 g=mix(gA,gB,smoothstep(.3,.7,big.r+(n2-.5)*.4))*(.35+1.3*t1.r)*(.62+.76*t1b.r);
        vec3 dirt=gC*(.3+1.4*t2.r)*(.75+.5*big.g); vec3 rock=gD*(.2+1.6*t3.r)*(.6+.8*t4.r)*(.8+.4*n2);
        // moss and drifts sit on top of the cliff's ledges
        diffuseColor.rgb=mix(mix(g,dirt,kP),rock,kC);
        vec2 b1=(t1.ba-.5)*1.5+(t1b.ba-.5)*.9,b2=(t2.ba-.5)*1.9; vec2 bf=mix(b1,b2,kP)*(1.-kC); vec2 b3=(t3.ba-.5)*3.4+(t4.ba-.5)*1.; vec3 bump=vec3(bf.x,0.,bf.y)+mix(vec3(b3.x,b3.y,0.),vec3(0.,b3.y,b3.x),sideK)*kC;
        gTop=(1.-kP)*(1.-kC); float hgt=mix(mix(t1.g,t2.g,kP),t3.g,kC); gCav=mix(.45,1.,smoothstep(.05,.5,hgt)); gR=mix(mix(FEEL[int(gLay.x)].y,.93,kP),.84,kC);
        gPud=gWet>0.?gWet*smoothstep(.62,.7,texture2D(uNoise,gu*.047+.31).r*.8+texture2D(uNoise,gu*.19).g*.2-hgt*.07+pth*.06)*smoothstep(.05,.01,slope):0.;
        diffuseColor.rgb*=mix(1.,.45,smoothstep(0.,.4,gPud)); gR=mix(gR,.09,smoothstep(.3,.9,gPud)); bump*=1.-.96*smoothstep(.3,.8,gPud); if(gPud>.3){ vec2 rp=vec2(texture2D(uNoise,gu*.35+uTime*.03).r,texture2D(uNoise,gu.yx*.35-uTime*.027).r)-.5; bump.xz+=rp*.06; gCav=1.; }
        gM=0.; gNw=normalize(gn+bump);
        vec4 hx=hexc(vW.xz/11.); float crease=smoothstep(.022,.0,hx.z); diffuseColor.rgb*=1.-.3*crease*(1.-smoothstep(4.,16.,vGr.x));
      #else
        int ly=int(vTx.z); float sd=fract(vTx.z); gF=FEEL[ly]; gTx=texture(uTex,vec3(vTx.xy,FROM[ly])); float grime=texture2D(uNoise,vTx.xy*.17+sd).r; gWear=0.; gCav=1.;
        #ifdef LEAF
        if(ly==14||ly==15){ float w=max(fwidth(gTx.g),.02); float a=clamp((gTx.g-.45)/w+.5,0.,1.); if(a<.08) discard; diffuseColor.a=a; } 
        #endif
        diffuseColor.rgb*=mix(1.,gTx.r*2.,gF.w)*(.86+.28*sd)*(.84+.32*grime);
        gM=gF.x; gR=clamp(gF.y+(.5-gTx.r)*.45+(grime-.5)*.2,.05,1.); gCav=ly<14?mix(.5,1.,smoothstep(.05,.45,gTx.g)):1.;
        if(vEm<.01){ gWear=smoothstep(.5,.92,vTx.w+(gTx.g-.5)*.5+(grime-.5)*1.5-.12);
          if(ly==0||ly==2||ly==20){ diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.42,.41,.4)+diffuseColor.rgb*.35,gWear*.75); gM=mix(gM,.75,gWear); gR=mix(gR,.32,gWear); } else if(ly==1||ly==3) diffuseColor.rgb*=1.+gWear*.75; }
        #ifdef GOLD
          gM=.95; gR=.16+(.5-gTx.r)*.3+grime*.12; gF.z*=.5;
        #endif
      #endif`)
      .replace('#include <roughnessmap_fragment>', `float roughnessFactor=gR;`).replace('#include <metalnessmap_fragment>', `float metalnessFactor=gM;`)
      .replace('#include <normal_fragment_maps>', `
      #ifdef GROUND
        normal=normalize((viewMatrix*vec4(gNw,0.)).xyz);
      #else
        #ifdef LEAF
        normal=normalize(vNormal);
        #endif
        { vec3 q0=dFdx(-vViewPosition),q1=dFdy(-vViewPosition); vec2 s0=dFdx(vTx.xy),s1=dFdy(vTx.xy); vec3 a1=cross(q1,normal),a0=cross(normal,q0); vec3 Tn=a1*s0.x+a0*s1.x,Bn=a1*s0.y+a0*s1.y; float dt=max(dot(Tn,Tn),dot(Bn,Bn)); float k=dt==0.?0.:inversesqrt(dt); vec2 b=(gTx.ba-.5)*gF.z*2.4; normal=normalize(normal+(Tn*b.x+Bn*b.y)*k); }
      #endif`)
      .replace('#include <emissivemap_fragment>', `vec3 V0=normalize(cameraPosition-vW); float fr=pow(1.-clamp(dot(normalize(vViewPosition),normal),0.,1.),3.);
        totalEmissiveRadiance+=diffuseColor.rgb*vEm*2.2; totalEmissiveRadiance+=uRim*fr*.05;
      #ifdef GROUND
        for(int i=0;i<3;i++){ vec2 q=vW.xz-uCap[i].xy; float d=length(q),w=uCap[i].w; float ring=smoothstep(.22,.0,abs(d-uCap[i].z)-.05); totalEmissiveRadiance+=uCapC[i]*(ring*1.3+step(d,uCap[i].z)*step(fract(atan(q.x,q.y)/6.2831853+.5),w)*.16);
          float wave=w*30.; totalEmissiveRadiance+=uCapC[i]*crease*smoothstep(wave,wave-6.,d)*step(.99,w)*.55; }
        if(gLay.x<8.5&&gLay.x>7.5){ vec2 gp=vL.xz*34.; vec2 gi=floor(gp); float gh=fract(sin(dot(gi,vec2(12.9898,78.233)))*43758.5453); float gl=smoothstep(.985,1.,fract(gh*7.+dot(V0,vec3(3.1,1.7,2.3))*1.6))*smoothstep(.35,.0,length(fract(gp)-.5)); totalEmissiveRadiance+=vec3(.75,.88,1.)*gl*gTop*1.6*smoothstep(26.,4.,length(cameraPosition-vW)); }
      #endif
      #ifdef LEAF
        if(vTx.z>14.) totalEmissiveRadiance+=diffuseColor.rgb*uSunCol*pow(max(0.,dot(-V0,uSun)),3.)*.85*shade(vW);
      #endif
      #if RIG==1
        float bd=.5+.5*sin(vW.y*22.-uTime*7.); totalEmissiveRadiance+=uEcho*(fr*.3+bd*bd*.015)*(1.-vFx.y); totalEmissiveRadiance+=vec3(1.,.6,.15)*fr*.5*vFx.y;
        if(vFx.x>=0.) totalEmissiveRadiance+=vec3(1.)*vFx.x; else { float ds=texture2D(uNoise,vL.xy*.6+vL.z*.3).g; float e=ds+vFx.x*1.05; if(e<0.) discard; totalEmissiveRadiance+=uEcho*smoothstep(.16,0.,e)*4.; }
      #elif RIG==2
        totalEmissiveRadiance+=vec3(1.)*max(0.,vFx.x)*.8;
      #elif RIG==3
        vec3 sc=vFx.w>.5?vec3(.25,1.,.55):vec3(1.,.12,.3); totalEmissiveRadiance+=vec3(1.)*max(0.,vFx.x)*.8+sc*vEm*(vFx.y<.5?.7+vFx.z*5.:0.)+(vFx.w>.5?vec3(.1,.5,.3):uEcho)*fr*.4; if(vFx.y>.5) diffuseColor.rgb*=.22;
      #endif`)
      .replace('#include <aomap_fragment>', `{ float sh=shade(vW); reflectedLight.directDiffuse*=sh*mix(1.,gCav,.35); reflectedLight.directSpecular=min(reflectedLight.directSpecular*sh*gCav,vec3(6.)); reflectedLight.indirectDiffuse*=gCav; reflectedLight.indirectSpecular*=gCav*mix(.55,1.,clamp(vLN.y*.5+.5,0.,1.)); }`)
      .replace('#include <opaque_fragment>', `${o.gun ? '' : 'outgoingLight=haze(outgoingLight);'}\n#include <opaque_fragment>`);
  };
  return m;
}
// what a moving or leafy thing looks like to the sun, so its shadow walks too
const shadows = {}; function caster(o) {
  const k = o.rig || (o.leaf ? 'leaf' : 0); if (!k) return null; if (shadows[k]) return shadows[k]; const m = new T.MeshDepthMaterial({ side: o.leaf ? T.DoubleSide : T.FrontSide }); m.defines = { RIG: o.rig || 0 }; if (o.leaf) m.defines.LEAF = 1; m.customProgramCacheKey = () => 'cast' + k;
  m.onBeforeCompile = s => { Object.assign(s.uniforms, U); s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\nuniform float uTime; ${o.rig ? RIG[1] : RIG[0]}\nattribute vec4 aTx; varying vec4 vTx;`).replace('#include <begin_vertex>', 'vec3 transformed=vec3(position),rn=vec3(normal); rig(transformed,rn); vTx=aTx;');
    if (o.leaf) s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nprecision highp sampler2DArray; uniform sampler2DArray uTex; varying vec4 vTx;').replace('#include <map_fragment>', 'if(vTx.z>14.&&texture(uTex,vec3(vTx.xy,floor(vTx.z))).g<.4) discard;'); };
  return shadows[k] = m;
}
export function instanced(geo, mat, n, shadow = true, rig = false) {
  const m = new T.InstancedMesh(geo, mat, n); m.count = 0; m.frustumCulled = false; m.castShadow = shadow; m.receiveShadow = true; m.instanceMatrix.setUsage(T.DynamicDrawUsage); const d = mat.defines || {}, c = caster({ rig: d.RIG, leaf: d.LEAF }); if (c) m.customDepthMaterial = c;
  if (rig) for (const k of ['iA', 'iB']) { const a = new T.InstancedBufferAttribute(new Float32Array(n * 4), 4); a.setUsage(T.DynamicDrawUsage); geo.setAttribute(k, a); }
  return m;
}

// ---- sky: air, lit clouds, far ridges, sun or moon, stars, nebula, aurora, and the hole ----
const V = (...a) => ({ value: a.length > 1 ? new T.Vector3(...a) : a[0] });
export const SKY = { uTop: V(new T.Color()), uMid: V(new T.Color()), uLow: V(new T.Color()), uCloud: V(new T.Color()), uCl: V(.5), uStars: V(0), uHd: { value: new T.Vector3(0, .6, -.8).normalize() }, uHs: V(0), uCrack: V(0), uSunK: V(1), uSunR: V(0), uMoon: V(0), uNeb: V(0), uAur: V(0), uFl: V(0), uRidge: V(0, 0, 0), uRc: V(new T.Color()), uGr: V(new T.Color()), uClock: V(0), uBake: V(0) };
const skyMat = q => new T.ShaderMaterial({ side: T.BackSide, depthWrite: false, defines: { Q: q }, uniforms: { ...U, ...SKY },
  vertexShader: `varying vec3 vD; void main(){ vD=position; vec4 p=projectionMatrix*mat4(mat3(viewMatrix))*vec4(position,1.); gl_Position=p.xyww; }`,
  fragmentShader: `varying vec3 vD; uniform sampler2D uNoise; uniform float uTime,uCl,uStars,uHs,uCrack,uSunK,uSunR,uMoon,uNeb,uAur,uFl,uClock,uBake; uniform vec3 uTop,uMid,uLow,uCloud,uSun,uSunCol,uHd,uFog,uFogSun,uRidge,uRc,uGr;
  float h1(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }
  vec3 stars(vec3 d){ vec3 o3=vec3(0.),a=abs(d); vec2 b=a.y>a.x&&a.y>a.z?d.xz/a.y:a.x>a.z?d.zy/a.x+3.7:d.xy/a.z+7.1; for(int k=0;k<2;k++){ vec2 u=b*(k<1?14.:33.); vec2 c=floor(u),f=fract(u)-.5; float r=h1(c+float(k)*9.); vec2 o=(vec2(h1(c+7.),h1(c+13.))-.5)*.7; float l=length(f-o),t=.65+.35*sin(uTime*(.7+r*2.)+r*40.); float s=k<1?.035+.05*r*r:.05; o3+=mix(vec3(.62,.76,1.),vec3(1.,.8,.6),h1(c+3.))*(smoothstep(s,0.,l)+(k<1?.12*exp(-l*11.):0.))*step(k<1?.76:.5,r)*t*(k<1?2.6:.8); } return o3; }
  float cn(vec2 u){ return texture2D(uNoise,u+uTime*.0011).r*.62+texture2D(uNoise,u*2.7-uTime*.0017).g*.26+texture2D(uNoise,u*7.1).b*.12; }
  vec3 nebula(vec3 d){ vec2 u=vec2(atan(d.z,d.x)*.318,d.y*.5); float w=texture2D(uNoise,u*1.3+.2).r; float a=texture2D(uNoise,u*2.+w*.35).r,b=texture2D(uNoise,u*5.+w*.6).g,c=texture2D(uNoise,u*13.+w).b; float band=exp(-pow((d.y-.34-.25*sin(u.x*6.3+1.))*2.3,2.)); float m=smoothstep(.42,1.15,a*.62+b*.3+c*.14+band*.25); vec3 k=mix(vec3(.26,.08,.72),vec3(.05,.5,.8),smoothstep(.35,.7,b)); k=mix(k,vec3(1.,.28,.55),smoothstep(.55,.85,a)*band); return (k*m*m*(.12+band*.6)+vec3(.9,.75,1.)*pow(m,6.)*band*.25)*(.3+.9*c); }
  vec3 aurora(vec3 d){ vec3 o=vec3(0.); if(d.y<.04) return o; for(int i=0;i<AN;i++){ float f=float(i)/float(AN); vec2 q=d.xz/d.y*(1.+f*.75)*.09; float n=texture2D(uNoise,q*vec2(.7,1.2)+vec2(uTime*.0035,.1)+.05*texture2D(uNoise,q*2.+uTime*.005).g).r; float r=smoothstep(.085,.0,abs(n-.5)); r*=.45+.8*texture2D(uNoise,q*5.+uTime*.01).g; o+=mix(vec3(.12,1.,.5),vec3(.55,.2,1.),f*1.15)*r*exp(-f*2.1); } return o*(3.4/float(AN))*smoothstep(.04,.3,d.y)*smoothstep(1.,.55,d.y); }
  // a clock face as wide as the sky, very faint, and a long way off
  vec3 clock(vec3 d){ vec3 n=normalize(vec3(.12,.52,-1.)); float f=dot(d,n); if(f<.2) return vec3(0.); vec3 r=normalize(cross(n,vec3(0.,1.,0.))),u=cross(r,n); vec2 p=vec2(dot(d,r),dot(d,u))/f; float l=length(p),a=atan(p.x,p.y); float g=smoothstep(.006,.0,abs(l-.56))+.6*smoothstep(.004,.0,abs(l-.52))+.5*smoothstep(.003,.0,abs(l-.2)); float t=abs(fract(a/6.2832*12.+.5)-.5)*l; g+=smoothstep(.014,.006,t)*step(.43,l)*step(l,.5); float t2=abs(fract(a/6.2832*60.+.5)-.5)*l; g+=.5*smoothstep(.01,.0,t2)*step(.475,l)*step(l,.5); for(int i=0;i<2;i++){ float h=i<1?uTime*.02:-uTime*.004+2.; vec2 e=vec2(sin(h),cos(h)); float al=dot(p,e),ac=abs(dot(p,vec2(e.y,-e.x))); float L=i<1?.42:.29; g+=smoothstep(.012,.004,ac+al*.012)*step(-.05,al)*step(al,L); } return vec3(.55,.36,1.)*g*(.55+.6*texture2D(uNoise,p*.7+uTime*.004).r); }
  vec3 air(vec3 d){ float y=max(0.,d.y); vec3 c=mix(uMid,uTop,pow(min(1.,y*1.35),.62)); c=mix(uLow,c,smoothstep(0.,.24,y)); float s=max(0.,dot(d,uSun));
    if(uBake>.5&&d.y<0.) return mix(uLow,uGr,smoothstep(0.,-.25,d.y));
    float ab=0.; vec3 far=vec3(0.); if(uNeb>0.) far+=nebula(d)*uNeb; if(uStars>0.) far+=stars(d)*uStars*smoothstep(-.02,.3,d.y); if(uAur>0.) far+=aurora(d)*uAur; if(uClock>0.) far+=clock(d)*uClock;
    if(uMoon>0.){ vec3 r=normalize(cross(uSun,vec3(0.,1.,0.))),u=cross(r,uSun); vec2 p=vec2(dot(d,r),dot(d,u))/.075; float l=length(p); if(dot(d,uSun)>0.&&l<1.){ float z=sqrt(1.-l*l); float cr=texture2D(uNoise,p*.16+.3).r*.6+texture2D(uNoise,p*.5).g*.4; float lit=clamp(dot(vec3(p,z),normalize(vec3(-.5,.35,.75))),0.,1.); far=mix(far,vec3(.92,.96,1.)*(.3+.6*smoothstep(.3,.62,cr))*(.04+1.25*lit),smoothstep(1.,.96,l)*uMoon); } c+=vec3(.5,.66,1.)*(exp(-l*.5)*.2+exp(-l*.12)*.09)*uMoon; }
    else c+=uSunCol*(pow(s,8.)*.13+pow(s,64.)*.4+smoothstep(.9994-uSunR*.008,.9997-uSunR*.0075,s)*mix(14.,.55,uSunR))*uSunK;
    c+=far;
    float k=d.y+.09; if(k>.0&&uCl>0.){ vec2 u=d.xz/k*.055; float a=cn(u); float m=smoothstep(1.-uCl,1.22-uCl,a)*smoothstep(.0,.16,d.y); vec2 sd=normalize(uSun.xz+.001)*(uSun.y>.3?.018:.03); float b=cn(u+sd),b2=cn(u+sd*2.4); float thick=smoothstep(1.-uCl,1.5-uCl,a); float lit=exp(-(max(0.,b-(1.-uCl))*4.2+max(0.,b2-(1.-uCl))*3.)); vec3 dark=mix(uCloud,uTop,.5)*.62,lt=mix(uCloud,uSunCol,.35)*1.22; vec3 cc=mix(dark,lt,lit); cc+=uSunCol*(pow(s,7.)*.9*(1.-thick*.8)+pow(s,40.)*1.6*(1.-thick))*max(uSunK,uMoon*.35); cc+=vec3(.7,.6,1.)*uFl*(.3+1.7*thick)*smoothstep(.75,.35,length(u-vec2(.1,-.3))); c=mix(c,cc,m*.93); }
    // hills far away, each row paler than the one before it
    if(uRidge.y>0.&&d.y<.5){ float az=atan(d.z,d.x)*.15915; for(int i=2;i>=0;i--){ float f=float(i); vec2 q=vec2(az*(2.+f)+f*.37,.13+f*.29); float h=uRidge.x*(.55+f*.42)+uRidge.y*(texture2D(uNoise,q).r-.32)*(.65+f*.4)+uRidge.y*.13*(texture2D(uNoise,q*vec2(4.,1.)+.5).g-.5)+uRidge.y*.028*(texture2D(uNoise,q*vec2(11.,1.)).b-.5); float m=smoothstep(.0015,-.0015,d.y-h); float sl=texture2D(uNoise,vec2(q.x*3.+.006,d.y*1.7+f)).g-texture2D(uNoise,vec2(q.x*3.-.006,d.y*1.7+f)).g; vec3 rc=uRc*(.75+sl*1.7); float sn=uRidge.z*smoothstep(-.02,.05,d.y-h*.62+sl*.12); rc=mix(rc,vec3(.62,.72,.95)*(.75+sl*2.),sn); vec3 hz=mix(uFog,uFogSun,pow(s,5.)*.8); c=mix(c,mix(rc,hz,.34+f*.2+.25*smoothstep(h,0.,d.y)),m); } }
    return c; }
  void main(){ vec3 d=normalize(vD); vec3 c; 
    if(uHs>.001||uCrack>.001){ vec3 r=normalize(cross(uHd,vec3(0.,1.,.01))),u=cross(r,uHd); float f=dot(d,uHd); vec2 p=vec2(dot(d,r),dot(d,u))/max(.05,f); float l=length(p);
      if(uHs>.001&&f>.05){ float R=uHs; float b=R*R*1.5/max(l,.0001); vec3 dd=normalize(uHd+(r*p.x+u*p.y)*(1.-b/max(l,.0001))); if(l<R*5.) c=air(mix(d,dd,smoothstep(R*5.,R*2.,l))); else c=air(d);
        float hole=smoothstep(R*1.0,R*.95,l); float gulf=exp(-max(0.,l-R)/R*.85); c*=1.-.86*gulf*smoothstep(0.,.05,R); // the sky goes dark around it, so the fire has something to burn against
        // the disk: tilted, faster and brighter on the side that comes toward you, and its far side bent up over the top
        vec2 q=vec2(p.x,p.y*3.4+p.x*.5); float dl=length(q); float an=atan(q.y,q.x)*.15915; float sp=uTime*.035/(.35+dl/R*.22); float s1=texture2D(uNoise,vec2(an*2.+sp,dl/R*.42)).r,s2=texture2D(uNoise,vec2(an*3.+sp*1.7,dl/R*1.3)).g,s3=texture2D(uNoise,vec2(an*5.+sp*2.4,dl/R*3.6)).b; float sw=smoothstep(.22,.9,s1*.45+s2*.35+s3*.3); float disk=smoothstep(R*1.28,R*1.42,dl)*smoothstep(R*4.6,R*1.5,dl); float dop=pow(1.+.62*(-p.x/max(dl,.001)),2.2); float tmp=smoothstep(R*4.4,R*1.3,dl); vec3 hot=mix(vec3(.32,.05,.85),mix(vec3(1.,.26,.1),vec3(1.,.86,.6),smoothstep(.55,1.,tmp)),smoothstep(.12,.55,tmp)); float side=p.y+p.x*.147; float front=step(side,0.);
        float arc=exp(-pow((l-R*1.3)/(R*.13),2.))*(.5+.5*smoothstep(-R,R*.6,p.y)); float ring=exp(-pow((l-R*1.035)/(R*.022),2.)); float aw=.35+1.1*texture2D(uNoise,vec2(atan(p.y,p.x)*.31831+uTime*.03,l/R*.8)).r;
        c*=1.-hole; vec3 dc=hot*disk*(.12+sw*sw*2.6)*dop*(.5+1.6*tmp*tmp); float bh=smoothstep(R*.96,R*1.02,l); c=mix(c,c*.35,disk*front); c+=dc*mix(bh,1.,front); c+=mix(hot,vec3(1.,.7,.4),.6)*arc*aw*1.5*mix(1.,.35,front*step(l,R*1.7)); c+=vec3(1.,.9,.78)*ring*2.6*(.7+.5*dop*.4); c+=vec3(.36,.08,.75)*exp(-l/R*.62)*.6*(1.-hole);
        // two thin jets, up and down its axis
        vec2 jx=normalize(vec2(-.147,1.)); float jl=abs(dot(p,jx)),jw=abs(dot(p,vec2(jx.y,-jx.x))); c+=vec3(.42,.5,1.)*exp(-pow(jw/(R*(.05+jl/R*.05)),2.))*smoothstep(R*.9,R*1.5,jl)*exp(-jl/R*.42)*.9*(.7+.5*texture2D(uNoise,vec2(jl/R*.5-uTime*.12,.3)).r);
      } else c=air(d);
      if(uCrack>.001&&f>.0){ float a=atan(p.y,p.x); float n=texture2D(uNoise,p*.7).r-.5; float w=abs(fract(a*1.1141+n*.55+.08*sin(l*24.))-.5); float len=uCrack*.95; float cr=smoothstep(.03*(1.-l/len)/(l*3.+.15),0.,w)*smoothstep(len,len*.4,l); c=mix(c,vec3(.75,.35,1.)*3.4,clamp(cr,0.,1.)); c+=vec3(.4,.1,.8)*exp(-l*4./len)*.5*uCrack; }
    } else c=air(d);
    if(uBake<.5) c=mix(c,uFog,smoothstep(.05,-.05,d.y)); gl_FragColor=vec4(max(c,0.),1.); }`.replace(/AN(?=[;)])/g, q ? '7' : '4') });

// ---- finish: glow, sun shafts, tone, colour ----
const FS = `varying vec2 v; void main(){ v=uv; gl_Position=vec4(position.xy,0.,1.); }`;
const pass = (f, u) => new T.ShaderMaterial({ vertexShader: FS, fragmentShader: `varying vec2 v; ${f}`, uniforms: u, depthTest: false, depthWrite: false });

export class Gfx {
  constructor(canvas, q = 2) {
    const r = this.r = new T.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance', stencil: false, alpha: false });
    r.toneMapping = T.NoToneMapping; r.shadowMap.enabled = true; r.shadowMap.type = T.PCFShadowMap; r.info.autoReset = false; r.autoClear = false;
    this.scene = new T.Scene(); this.cam = new T.PerspectiveCamera(72, 1, .05, 420); this.cam.rotation.order = 'YXZ'; this.scene.add(this.cam);
    this.sun = new T.DirectionalLight('#fff', 3); this.sun.castShadow = true; this.scene.add(this.sun, this.sun.target);
    this.hemi = new T.HemisphereLight('#bcd4ff', '#6a5a40', .5); this.scene.add(this.hemi);
    this.flash = new T.PointLight('#ffb060', 0, 16, 1.8); this.scene.add(this.flash); this.blast = new T.PointLight('#ff9a3a', 0, 26, 1.5); this.scene.add(this.blast);
    U.uNoise.value = noiseTex(r); U.uTex.value = bakeTex(r); U.uShX.value = this.sun.shadow.matrix; this.skyScene = new T.Scene(); this.sky = new T.Mesh(new T.SphereGeometry(10, 32, 20), skyMat(q)); this.sky.frustumCulled = false; this.sky.renderOrder = -10; this.scene.add(this.sky);
    this.pm = new T.PMREMGenerator(r);
    this.quad = new T.Mesh(new T.PlaneGeometry(2, 2)); this.quad.frustumCulled = false; this.qs = new T.Scene(); this.qs.add(this.quad); this.qc = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    this.mBright = pass(`uniform sampler2D t; uniform vec2 px; void main(){ vec3 a=vec3(0.); float w=0.; for(int i=0;i<4;i++){ vec2 o=vec2(float(i&1)*2.-1.,float(i>>1)*2.-1.); vec3 c=min(texture2D(t,v+o*px).rgb,vec3(24.)); float k=1./(1.+max(c.r,max(c.g,c.b))); a+=c*k; w+=k; } a/=w; float l=max(a.r,max(a.g,a.b)); a*=smoothstep(.85,1.7,l); gl_FragColor=vec4(a,1.); }`, { t: { value: null }, px: { value: new T.Vector2() } });
    this.mDown = pass(`uniform sampler2D t; uniform vec2 px; void main(){ vec3 a=texture2D(t,v).rgb*4.; a+=texture2D(t,v+px).rgb+texture2D(t,v-px).rgb+texture2D(t,v+vec2(px.x,-px.y)).rgb+texture2D(t,v+vec2(-px.x,px.y)).rgb; gl_FragColor=vec4(a/8.,1.); }`, { t: { value: null }, px: { value: new T.Vector2() } });
    this.mUp = pass(`uniform sampler2D t,b; uniform vec2 px; void main(){ vec3 a=(texture2D(t,v+vec2(px.x,0.)).rgb+texture2D(t,v-vec2(px.x,0.)).rgb+texture2D(t,v+vec2(0.,px.y)).rgb+texture2D(t,v-vec2(0.,px.y)).rgb)*.125+(texture2D(t,v+px*.7).rgb+texture2D(t,v-px*.7).rgb+texture2D(t,v+vec2(px.x,-px.y)*.7).rgb+texture2D(t,v+vec2(-px.x,px.y)*.7).rgb)*.125; gl_FragColor=vec4(a*.95+texture2D(b,v).rgb,1.); }`, { t: { value: null }, b: { value: null }, px: { value: new T.Vector2() } });
    this.F = { t: { value: null }, b: { value: null }, uE: { value: 1 }, uBl: { value: .5 }, uSp: { value: new T.Vector3() }, uHurt: { value: 0 }, uRage: { value: 0 }, uRC: { value: new T.Color('#ff5a1a') }, uSat: { value: 1.08 }, uLift: { value: new T.Color(0, 0, 0) }, uGain: { value: new T.Color(1, 1, 1) }, uCA: { value: 0 }, uLens: { value: new T.Vector4(0, 0, 0, 0) }, uAsp: { value: 1.7 }, uFade: { value: 0 }, uFC: { value: new T.Color('#000') }, uT: U.uTime, tA: { value: null }, tD: { value: null }, uAir: { value: 0 }, uVol: { value: 1 }, uSC: U.uSunCol, uSd: { value: new T.Vector3() }, uPj: { value: new T.Vector3() }, uSh: { value: 0 }, uPx: { value: new T.Vector2() }, uW: { value: [0, 1, 2].map(() => new T.Vector4()) } };
    this.mFin = pass(`uniform sampler2D t,b; uniform float uE,uBl,uHurt,uRage,uSat,uCA,uAsp,uFade,uT; uniform vec3 uSp,uRC,uLift,uGain,uFC; uniform vec4 uLens,uW[3]; uniform sampler2D tA,tD; uniform float uAir,uVol,uSh; uniform vec3 uSC,uSd,uPj; uniform vec2 uPx;
      vec3 aces(vec3 x){ return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.); }
      void main(){ vec2 u=v,c=v-.5; if(uLens.w>0.){ vec2 q=(u-uLens.xy)*vec2(uAsp,1.); float l=length(q)+.001; u-=q/vec2(uAsp,1.)/l*uLens.w*uLens.z*uLens.z/(l+uLens.z)*.6; }
        for(int i=0;i<3;i++) if(uW[i].w>0.){ vec2 q=(u-uW[i].xy)*vec2(uAsp,1.); float l=length(q)+.0001,k=(l-uW[i].z)/(.035+uW[i].z*.16); u-=q/l/vec2(uAsp,1.)*exp(-k*k)*k*uW[i].w; } // a bang bends the air
        float r2=dot(c,c); float ca=uCA*.03+uHurt*.004; vec3 x; if(ca>.0002){ vec2 o=c*r2*ca*6.; x=vec3(texture2D(t,u+o).r,texture2D(t,u).g,texture2D(t,u-o).b); } else x=texture2D(t,u).rgb;
        if(uSh>0.){ vec3 a=texture2D(t,u+vec2(uPx.x,0.)).rgb,b2=texture2D(t,u-vec2(uPx.x,0.)).rgb,d2=texture2D(t,u+vec2(0.,uPx.y)).rgb,e2=texture2D(t,u-vec2(0.,uPx.y)).rgb; vec3 lo=min(x,min(min(a,b2),min(d2,e2))),hi=max(x,max(max(a,b2),max(d2,e2))); x=clamp(x+(x*4.-a-b2-d2-e2)*uSh,lo,hi); }
        if(uAir>0.){ vec4 A=texture2D(tA,u); float ao=mix(1.,A.r,smoothstep(3.,.8,max(x.r,max(x.g,x.b)))); x*=mix(vec3(1.),mix(vec3(ao),pow(vec3(ao),vec3(1.12,1.04,.92)),.6),.92); vec3 vd=normalize(vec3((u*2.-1.)*uPj.xy,-1.)); float mu=dot(vd,uSd); float ph=.05+.42*pow(max(0.,mu),4.)+.9*pow(max(0.,mu),28.); x+=uSC*A.g*ph*uVol*.24; }
        vec3 bl=texture2D(b,u).rgb; x+=bl*uBl;
        if(uSp.z>0.){ vec2 s=(uSp.xy-u)*.11; vec3 g=vec3(0.); vec2 p=u; float w=1.; for(int i=0;i<8;i++){ p+=s; g+=texture2D(b,p).rgb*w; w*=.86; } x+=g*.016*uSp.z;
          // glare, only when the sun itself is in view
          float vis=0.; if(uAir>0.){ for(int i=0;i<4;i++) vis+=step(.99999,texture2D(tD,uSp.xy+vec2(float(i&1)-.5,float(i>>1)-.5)*.012).r)*.25; vis*=step(0.,uSp.x)*step(uSp.x,1.)*step(0.,uSp.y)*step(uSp.y,1.); }
          if(vis>0.){ vec2 ax=(vec2(.5)-uSp.xy); vec3 fl=vec3(0.); vec2 a1=vec2(uAsp,1.); for(int i=0;i<4;i++){ float k=i==0?.55:i==1?1.25:i==2?1.62:2.1, r=i==0?.03:i==1?.075:i==2?.045:.13; float q=length((u-uSp.xy-ax*k)*a1); fl+=(i==1?vec3(.2,.7,.5):i==2?vec3(.9,.45,.2):i==3?vec3(.35,.3,.8):vec3(.8,.6,.3))*(smoothstep(r,r*.7,q)*.35+smoothstep(.006,.0,abs(q-r*.92))*.5); } vec2 sq=(u-uSp.xy)*a1; fl+=uSC*exp(-abs(sq.y)*160.)*exp(-abs(sq.x)*3.2)*1.1; float an=atan(sq.y,sq.x),sl=length(sq); fl+=uSC*pow(.5+.5*sin(an*6.+.7),24.)*exp(-sl*9.)*.8; x+=fl*vis*uSp.z*.17; } }
        x*=uE; float vg=1.-r2*.62; x*=vg; float e=smoothstep(.1,.52,r2); x=mix(x,uRC*(.5+.9*texture2D(b,u).g)+x*.6,e*uRage*.62); x=mix(x,vec3(.75,.05,.2),e*uHurt*.75);
        x=max(x-.004,0.); x=aces(x*.92); float l=dot(x,vec3(.2126,.7152,.0722)); x=mix(vec3(l),x,uSat); x=x*uGain+uLift*(1.-l); x=mix(x,uFC,uFade);
        x=mix(x*12.92,1.055*pow(max(x,0.),vec3(1./2.4))-.055,step(.0031308,x)); x+=(fract(sin(dot(v*917.+uT,vec2(12.9898,78.233)))*43758.5453)-.5)/200.; gl_FragColor=vec4(x,1.); }`, this.F);
    // half size: how closed-in each spot is (r), and how much sunlit air is in front of it (g). Needs depth, so not on the light setting
    this.A = { tD: { value: null }, uP: { value: new T.Vector4() }, uCam: { value: new T.Matrix4() }, uCp: { value: new T.Vector3() }, uRes: { value: new T.Vector2() }, uTime: U.uTime, uNoise: U.uNoise, uSun: U.uSun, uCS: U.uCS, uShM: U.uShM, uShX: U.uShX };
    this.mAir = pass(`precision highp sampler2DShadow; uniform sampler2D tD,uNoise; uniform sampler2DShadow uShM; uniform vec4 uP; uniform mat4 uCam,uShX; uniform vec3 uCp,uSun; uniform vec2 uRes; uniform float uTime; ${CLOUDS}
      float lz(float d){ return uP.x*uP.y/(uP.y-d*(uP.y-uP.x)); }
      vec3 at(vec2 u){ float z=lz(texture2D(tD,u).r); return vec3((u*2.-1.)*uP.zw*z,-z); }
      void main(){ float d=texture2D(tD,v).r,z=lz(d); vec3 P=vec3((v*2.-1.)*uP.zw*z,-z); vec2 px=1./uRes; float ig=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715)))); float ao=1.;
        if(d>.08&&z<70.){ vec3 a=at(v+vec2(px.x,0.))-P,b=P-at(v-vec2(px.x,0.)),c=at(v+vec2(0.,px.y))-P,e=P-at(v-vec2(0.,px.y)); vec3 n=normalize(cross(abs(a.z)<abs(b.z)?a:b,abs(c.z)<abs(e.z)?c:e)); float R=min(.95,.25+z*.12); float sr=min(.24,R/(z*uP.w*2.)); float s=0.; for(int i=0;i<AOS;i++){ float f=(float(i)+.5+ig*.6)/float(AOS); float t=float(i)*2.39996+ig*6.2832; vec2 o=vec2(cos(t),sin(t))*f*sr; o.x*=uP.w/uP.z; vec3 q=at(v+o)-P; float l=dot(q,q); float h=dot(q,n)-.012*z*.35-.015; s+=max(0.,h)/(l+.02)*sqrt(l+.0001)*smoothstep(R*R*1.6,R*R*.2,l); } ao=clamp(1.-s/float(AOS)*2.3,0.,1.); ao=mix(ao*ao*.55+ao*.45,1.,smoothstep(40.,70.,z)); }
        float g=0.; { vec3 w=(uCam*vec4(P,1.)).xyz-uCp; float l=length(w); vec3 dir=w/l; float m=min(l,48.); for(int i=0;i<STP;i++){ float f=(float(i)+ig)/float(STP); vec3 p=uCp+dir*m*f; vec4 c=uShX*vec4(p,1.); float s=1.; if(c.x>0.&&c.x<1.&&c.y>0.&&c.y<1.&&c.z<1.) s=texture(uShM,vec3(c.xy,c.z-.0008)); s*=shade(p); g+=s*(.7+.6*texture2D(uNoise,p.xz*.03+p.y*.05+uTime*.01).r); } g*=m/float(STP)/48.; }
        gl_FragColor=vec4(ao,g,z,1.); }`, this.A); this.mAir.defines = { AOS: 10, STP: 14 };
    this.mBlur = pass(`uniform sampler2D t; uniform vec2 px; void main(){ vec4 c=texture2D(t,v); vec2 s=c.rg*.3; float w=.3; for(int i=1;i<4;i++) for(int k=-1;k<2;k+=2){ vec4 q=texture2D(t,v+px*float(i*k)); float e=(i==1?.22:i==2?.12:.06)/(1.+abs(q.b-c.b)*14./(1.+c.b*.3)); s+=q.rg*e; w+=e; } gl_FragColor=vec4(s/w,c.b,1.); }`, { t: { value: null }, px: { value: new T.Vector2() } });
    this.scale = 1; this.ms = 16; this.t = 0; this.hold = 3; this.fail = 9; this.setQ(q);
    canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); this.lost = true; }); canvas.addEventListener('webglcontextrestored', () => location.reload());
  }
  // q: 0 light, 1 middle, 2 full
  setQ(q) { this.q = q; const s = [768, 1024, 2048][q]; this.sun.shadow.mapSize.set(s, s); if (this.sun.shadow.map) { this.sun.shadow.map.dispose(); this.sun.shadow.map = null; } this.maxPR = Math.min(window.devicePixelRatio || 1, [1, 1.6, 2][q]); this.samples = [0, 2, 4][q]; this.air = q > 0; this.mAir.defines = { AOS: [0, 7, 11][q], STP: [0, 8, 14][q] }; this.mAir.needsUpdate = true; if (this.sky) { this.sky.material.dispose(); this.sky.material = skyMat(q); } this.scale = 1; this.fail = 9; this.size(); }
  size() {
    const w = window.innerWidth, h = window.innerHeight; this.w = w; this.h = h; this.r.setPixelRatio(this.maxPR); this.r.setSize(w, h, false); this.cam.aspect = w / h; this.cam.updateProjectionMatrix(); this.F.uAsp.value = w / h; this.targets();
  }
  targets() {
    const W = Math.max(2, Math.round(this.w * this.maxPR * this.scale)), H = Math.max(2, Math.round(this.h * this.maxPR * this.scale)), o = { type: T.HalfFloatType, minFilter: T.LinearFilter, magFilter: T.LinearFilter, generateMipmaps: false };
    if (this.rt) { this.rt.depthTexture && this.rt.depthTexture.dispose(); this.rt.dispose(); this.a1.dispose(); this.a2.dispose(); this.dn.forEach(x => x.dispose()); this.up.forEach(x => x.dispose()); }
    this.rt = new T.WebGLRenderTarget(W, H, { ...o, samples: this.samples }); if (this.air) { const d = this.rt.depthTexture = new T.DepthTexture(W, H, T.UnsignedIntType); d.minFilter = d.magFilter = T.NearestFilter; }
    { const w = this.air ? W >> 1 : 1, h = this.air ? H >> 1 : 1; this.a1 = new T.WebGLRenderTarget(w, h, { ...o, depthBuffer: false }); this.a2 = new T.WebGLRenderTarget(w, h, { ...o, depthBuffer: false }); }
    this.dn = []; this.up = [];
    let a = W >> 2, b = H >> 2; for (let i = 0; i < 5 && Math.min(a, b) > 3; i++) { this.dn.push(new T.WebGLRenderTarget(a, b, { ...o, depthBuffer: false })); if (i) this.up.push(new T.WebGLRenderTarget(this.dn[i - 1].width, this.dn[i - 1].height, { ...o, depthBuffer: false })); a >>= 1; b >>= 1; }
  }
  // keep the frame rate: drop resolution when frames run long, try one step up when there has been room for a while
  govern(dt) {
    if (dt > .2) return; this.ms = damp(this.ms, dt * 1000, 2, dt); this.hold -= dt; if (this.hold > 0) return;
    const lo = [.6, .55, .5][this.q];
    if (this.ms > 20.5 && this.scale > lo) { this.fail = this.scale; this.scale = Math.max(lo, this.scale - .12); this.targets(); this.hold = 2; this.ms = 16; } else if (this.ms < 17.4 && this.scale < 1 && this.scale + .08 < this.fail) { this.scale = Math.min(1, this.scale + .06); this.targets(); this.hold = 6; }
  }
  draw(m, dst) { this.quad.material = m; this.r.setRenderTarget(dst); this.r.render(this.qs, this.qc); }
  // the light for a place. L: see LOOKS in world.js
  light(L) {
    U.uSun.value.set(...L.sun).normalize(); U.uSunCol.value.set(L.sunCol); this.sun.color.set(L.sunCol); this.sunI = this.sun.intensity = L.sunI; this.hemi.color.set(L.hemi[0]); this.hemi.groundColor.set(L.hemi[1]); this.hemi.intensity = L.hemi[2];
    U.uFog.value.set(L.fog[0]); U.uFogSun.value.set(L.fog[1]); U.uFogK.value.set(L.fog[2], L.fog[3], L.fog[4] || 0); U.uRim.value.set(L.rim);
    SKY.uTop.value.set(L.sky[0]); SKY.uMid.value.set(L.sky[1]); SKY.uLow.value.set(L.sky[2]); SKY.uCloud.value.set(L.cloud[0]); SKY.uCl.value = L.cloud[1]; SKY.uStars.value = L.stars; SKY.uSunK.value = L.sunK === undefined ? 1 : L.sunK; SKY.uSunR.value = 0;
    SKY.uMoon.value = L.moon || 0; SKY.uNeb.value = L.neb || 0; SKY.uAur.value = L.aurora || 0; SKY.uClock.value = L.clock || 0; SKY.uFl.value = 0; SKY.uRidge.value.set(...(L.ridge || [0, 0, 0])); SKY.uRc.value.set(L.ridgeCol || L.fog[0]); SKY.uGr.value.set(L.ground[0]).multiplyScalar(.55); U.uCS.value = L.shade === undefined ? .5 : L.shade; this.F.uVol.value = L.shafts === undefined ? 1 : L.shafts;
    this.F.uE.value = L.exp || 1; this.F.uSat.value = L.sat || 1.08; this.F.uGain.value.set(L.gain || '#ffffff'); this.F.uLift.value.set(L.lift || '#000000'); this.F.uBl.value = L.bloom || .5;
    this.bake();
  }
  bake() { const hs = SKY.uHs.value, k = SKY.uSunK.value; SKY.uHs.value = 0; SKY.uSunK.value = Math.min(k, .5); SKY.uBake.value = 1; this.skyScene.add(this.sky); const e = this.pm.fromScene(this.skyScene, .03, .1, 50); this.scene.add(this.sky); if (this.env) this.env.dispose(); this.env = e; this.scene.environment = e.texture; SKY.uHs.value = hs; SKY.uSunK.value = k; SKY.uBake.value = 0; }
  // ripples in the air after a bang: a place in the world, how far it spreads
  bang(x, y, z, r) { const l = this.wl || (this.wl = []); if (l.length > 2) l.shift(); l.push({ p: new T.Vector3(x, y, z), r, t: U.uTime.value }); }
  waves() { const l = this.wl || [], v = this._v || (this._v = new T.Vector3()); for (let i = 0; i < 3; i++) { const w = this.F.uW.value[i], b = l[i]; w.w = 0; if (!b) continue; const k = (U.uTime.value - b.t) / .42; if (k >= 1 || k < 0) { b.dead = 1; continue; } const d = b.p.distanceTo(this.cam.position); v.copy(b.p).project(this.cam); if (v.z > 1) continue; const f = 1 / Math.tan(this.cam.fov * Math.PI / 360) / Math.max(1.5, d) / 2; w.set(v.x * .5 + .5, v.y * .5 + .5, b.r * 2.2 * Math.sqrt(k) * f, .045 * (1 - k) * Math.min(1, b.r * 4 / d)); } if (l.some(b => b.dead)) this.wl = l.filter(b => !b.dead); }
  render(focus) {
    if (this.lost) return; const r = this.r, s = this.sun, sh = s.shadow, R = 42; r.info.reset();
    // the shadow map follows you, one whole texel at a time so edges do not crawl
    const st = R * 2 / sh.mapSize.x * 4, fx = Math.round(focus.x / st) * st, fz = Math.round(focus.z / st) * st; s.target.position.set(fx, focus.y, fz); s.position.copy(U.uSun.value).multiplyScalar(90).add(s.target.position); s.target.updateMatrixWorld();
    const c = sh.camera; if (c.right !== R) { c.left = c.bottom = -R; c.right = c.top = R; c.near = 10; c.far = 190; c.updateProjectionMatrix(); sh.bias = -.0006; sh.normalBias = .05; sh.radius = 2.2; }
    if (sh.map) U.uShM.value = sh.map.depthTexture; r.setRenderTarget(this.rt); r.clear(); r.render(this.scene, this.cam); if (!U.uShM.value && sh.map) U.uShM.value = sh.map.depthTexture;
    this.F.uAir.value = this.air ? 1 : 0; this.F.uSh.value = this.q ? .16 : 0; this.F.uPx.value.set(1 / this.rt.width, 1 / this.rt.height); { const t = Math.tan(this.cam.fov * Math.PI / 360); this.F.uPj.value.set(t * this.cam.aspect, t, 0); (this._d || (this._d = new T.Vector3())).copy(U.uSun.value).transformDirection(this.cam.matrixWorldInverse); this.F.uSd.value.copy(this._d);
      if (this.air) { const A = this.A; A.tD.value = this.F.tD.value = this.rt.depthTexture; A.uP.value.set(this.cam.near, this.cam.far, t * this.cam.aspect, t); A.uCam.value.copy(this.cam.matrixWorld); A.uCp.value.setFromMatrixPosition(this.cam.matrixWorld); A.uRes.value.set(this.a1.width, this.a1.height); this.draw(this.mAir, this.a1);
        const b = this.mBlur.uniforms; b.t.value = this.a1.texture; b.px.value.set(1 / this.a1.width, 0); this.draw(this.mBlur, this.a2); b.t.value = this.a2.texture; b.px.value.set(0, 1 / this.a1.height); this.draw(this.mBlur, this.a1); this.F.tA.value = this.a1.texture; } }
    this.waves();
    this.mBright.uniforms.t.value = this.rt.texture; this.mBright.uniforms.px.value.set(1 / this.rt.width, 1 / this.rt.height); this.draw(this.mBright, this.dn[0]);
    for (let i = 1; i < this.dn.length; i++) { this.mDown.uniforms.t.value = this.dn[i - 1].texture; this.mDown.uniforms.px.value.set(1 / this.dn[i - 1].width, 1 / this.dn[i - 1].height); this.draw(this.mDown, this.dn[i]); }
    let last = this.dn[this.dn.length - 1]; for (let i = this.dn.length - 2; i >= 0; i--) { const u = this.mUp.uniforms; u.t.value = last.texture; u.b.value = this.dn[i].texture; u.px.value.set(1 / last.width, 1 / last.height); this.draw(this.mUp, this.up[i]); last = this.up[i]; }
    const p = this._v || (this._v = new T.Vector3()); p.copy(this.cam.position).addScaledVector(U.uSun.value, 100).project(this.cam); const on = p.z < 1 && SKY.uSunK.value > .2 ? clamp(1.35 - Math.max(Math.abs(p.x), Math.abs(p.y))) : 0; this.F.uSp.value.set(p.x * .5 + .5, p.y * .5 + .5, on * (this.q ? 1 : 0));
    this.F.t.value = this.rt.texture; this.F.b.value = last.texture; this.draw(this.mFin, null);
  }
}
function noiseTex() {
  // tiling cloud noise at three scales, one per channel
  const n = 256, d = new Uint8Array(n * n * 4), per = (x, y, f, s) => { let v = 0, a = .5, t = 0; for (let o = 0; o < 4; o++) { const X = x * f, Y = y * f, wrap = (i, j) => noise(((i % f) + f) % f, ((j % f) + f) % f, s + o), xi = Math.floor(X), yi = Math.floor(Y), p = X - xi, q = Y - yi, u = p * p * (3 - 2 * p), w = q * q * (3 - 2 * q); v += a * ((wrap(xi, yi) * (1 - u) + wrap(xi + 1, yi) * u) * (1 - w) + (wrap(xi, yi + 1) * (1 - u) + wrap(xi + 1, yi + 1) * u) * w); t += a; a *= .55; f *= 2; } return v / t; };
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const k = (j * n + i) * 4, x = i / n, y = j / n, c = v => clamp((v - .5) * 1.7 + .5) * 255; d[k] = c(per(x, y, 4, 1)); d[k + 1] = c(per(x, y, 8, 21)); d[k + 2] = c(per(x, y, 24, 41)); d[k + 3] = 255; }
  const t = new T.DataTexture(d, n, n); t.wrapS = t.wrapT = T.RepeatWrapping; t.minFilter = T.LinearMipmapLinearFilter; t.magFilter = T.LinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; return t;
}
export { T, fbm };
