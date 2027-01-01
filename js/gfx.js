// The look: renderer, light, sky with the black hole, shared material, glow and colour finish, and the speed governor.
// One shared set of uniforms (U) feeds every material, so the whole world can bend toward the hole at once.
import { Pace, GEARS } from './pace.js';
import * as T from '../lib/three.min.js';
import { clamp, damp, fbm, noise } from './math.js';
import { surfaces } from './surface.js';
import { Guard } from './guard.js';
import { Mirror, MIST, SOFTEN, SHADOW, CAUS } from './passes.js';

export const U = {
  uTime: { value: 0 }, uHole: { value: new T.Vector4(0, 60, 0, 0) }, // xyz place, w pull
  uSun: { value: new T.Vector3(.4, .5, .3).normalize() }, uSunCol: { value: new T.Color('#ffd9a0') },
  uFog: { value: new T.Color('#a8c4d8') }, uFogSun: { value: new T.Color('#ffd9a0') }, uFogK: { value: new T.Vector3(.008, .06, 0) }, // density, height falloff, base height
  uNoise: { value: null }, uRim: { value: new T.Color('#88aaff') }, uEcho: { value: new T.Color('#a03cff') }, uWind: { value: 1 },
  uMat: { value: null }, uAO: { value: null }, uAOr: { value: new T.Vector4(0, 0, 0, 0) }, // what things are made of (surface.js); shade that props throw on the ground (world.js)
  uCap: { value: new T.Vector4(1, 1, 1, 0) }, uRust: { value: 0 }, uCS: { value: 0 }, uWet: { value: 0 }, // what settles on top of things (colour, how much), rust, cloud shadows, puddles
  uGP: { value: Array.from({ length: 6 }, () => new T.Vector4(0, -999, 0, 1)) }, uGC: { value: Array.from({ length: 6 }, () => new T.Color(0, 0, 0)) }, uGN: { value: 0 }, // light from lamps, fires and shots (glow.js): place and 1 / reach squared (below 0: the ground has it baked in), colour, how many
  uMir: { value: null }, uMirT: { value: new T.Matrix4() }, uMirY: { value: 0 }, uMirK: { value: 0 }, uPool: { value: new T.Vector4(-99, 0, 0, 0) }, // the mirror picture, how to look it up, its water line, on or off; pool: height of the lake, how strong its moving light is, the same for puddles
  uDA: { value: 1 }, uShM: { value: null }, uShT: { value: new T.Matrix4() }, uShK: { value: 0 }, // depth kept in alpha; the sun's shadow map, for the grass
};
// what is a cloud's width of shade doing at p
export const CLOUDS = `uniform float uCS; float cloudy(vec3 p){ if(uCS<=0.) return 1.; vec2 q=p.xz-uSun.xz/max(.2,uSun.y)*p.y; float a=texture2D(uNoise,q*.0052+uTime*.0032).r*.7+texture2D(uNoise,q*.017-uTime*.002).g*.3; return 1.-uCS*smoothstep(.46,.6,a); }`;
// the light of nearby lamps, fires and shots on a spot p facing n, seen along r (the mirror way); sp gets the glint
export const GLOWS = `uniform vec4 uGP[6]; uniform vec3 uGC[6]; uniform int uGN; vec3 glows(vec3 p,vec3 n,vec3 r,float ro,float gr,out vec3 sp){ vec3 c=vec3(0.); sp=vec3(0.); float e=mix(160.,5.,ro),se=(1.-ro)*(1.-ro)*2.4; for(int i=0;i<6;i++){ if(i>=uGN) break; vec3 d=uGP[i].xyz-p; float D=dot(d,d),q=D*abs(uGP[i].w); if(q>=1.) continue; d/=sqrt(D+1e-4); float a=(1.-q)*(1.-q); float k=a/(1.+q*12.); if(gr<.5||uGP[i].w>0.) c+=uGC[i]*k*(max(0.,dot(n,d))*.85+.15); sp+=uGC[i]*a*pow(max(0.,dot(r,d)),e)*se; } return c; }`;
// bumps, wear and shine from the stack of textures, laid on from the three sides
const SURF = `uniform highp sampler2DArray uMat; uniform sampler2D uAO; uniform vec4 uAOr,uCap; uniform float uRust,uWet,uDA; varying float vMt; varying float vAx;
  const float SC[12]=float[12](.8,.62,.45,.8,2.6,1.5,.7,.8,.5,.36,.17,.22); const float BM[12]=float[12](.5,1.,1.1,.6,.5,.9,1.4,1.2,1.,1.2,1.5,.8);
  vec3 sG; float sMet,sRgh,sShn; int sM;
  vec4 surf(vec3 p,vec3 n,int m,float ax,float k,out vec3 G){ float L=float(m); p*=SC[m]*k; vec3 dx=dFdx(p),dy=dFdy(p),w=n*n; w*=w; w*=w; w/=w.x+w.y+w.z+1e-5; G=vec3(0.); vec4 a=vec4(0.); float u=0.;
    if(w.x>.08){ vec4 t; vec2 g; if(ax==1.){ t=textureGrad(uMat,vec3(p.yz,L),dx.yz,dy.yz); g=t.rg-.5; G.yz+=g*w.x; } else { t=textureGrad(uMat,vec3(p.zy,L),dx.zy,dy.zy); g=t.rg-.5; G.zy+=g*w.x; } a+=t*w.x; u+=w.x; }
    if(w.y>.08){ vec4 t; vec2 g; if(ax==2.){ t=textureGrad(uMat,vec3(p.zx,L),dx.zx,dy.zx); g=t.rg-.5; G.zx+=g*w.y; } else { t=textureGrad(uMat,vec3(p.xz,L),dx.xz,dy.xz); g=t.rg-.5; G.xz+=g*w.y; } a+=t*w.y; u+=w.y; }
    if(w.z>.08){ vec4 t; vec2 g; if(ax==1.){ t=textureGrad(uMat,vec3(p.yx,L),dx.yx,dy.yx); g=t.rg-.5; G.yx+=g*w.z; } else { t=textureGrad(uMat,vec3(p.xy,L),dx.xy,dy.xy); g=t.rg-.5; G.xy+=g*w.z; } a+=t*w.z; u+=w.z; }
    G*=BM[m]*2.4/u; return a/u; }
  vec3 bump(vec3 N,vec3 G,vec3 P){ vec3 sx=dFdx(-vViewPosition),sy=dFdy(-vViewPosition),a=cross(sy,N),b=cross(N,sx); float d=dot(sx,a); vec2 h=vec2(dot(G,dFdx(P)),dot(G,dFdy(P))); vec3 g=sign(d)*(h.x*a+h.y*b); vec3 r=abs(d)*N-g; return dot(r,r)>1e-24?normalize(r):N; }`;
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
  // 0 body, 1 head, 2 3 legs (knees bend), 4 free arm, 5 gun arms, 6 7 wings, 8 cloth that hangs, 9 throwing arm, 10 tail
  void rig(inout vec3 p, inout vec3 n){ float w=sin(iA.x),am=iA.y,q=uTime*1.7+instanceMatrix[3].x*.7+instanceMatrix[3].z; float br=sin(q)*(1.-am*.8);
    if(aPart>.5){ p-=aPiv; float a=0.;
      if(aPart<1.5){ a=iA.z*.6+br*.02+am*.1; float t=sin(q*.37)*.16*(1.-am)-w*am*.1; rY(p,t); rY(n,t); }
      else if(aPart<3.5){ float g=aPart<2.5?1.:-1.; float f=smoothstep(-.27,-.41,p.y)*-(.12+1.15*max(0.,g*cos(iA.x)))*am; p.y+=.34; rX(p,f); p.y-=.34; rX(n,f); a=g*w*am*.82+.05*am; }
      else if(aPart<4.5) a=iB.w>.01?2.5*iB.w:iA.z*.4+w*am*.7+br*.03;
      else if(aPart<5.5){ a=(iB.w>.01?1.15*iB.w:0.)+iA.z+iA.w*.05+am*.1+br*.012; p.z+=iA.w*.035; }
      else if(aPart<7.5){ float f=(aPart<6.5?1.:-1.)*(.1+.5*(.5+.5*sin(uTime*11.))); rY(p,f); rY(n,f); }
      else if(aPart<8.5){ float d=clamp(-p.y,0.,1.2); a=-(am*.55+.05*sin(uTime*3.1-d*5.+iA.x)*(1.+am*2.))*(.35+d); float t=sin(q*1.3-d*4.)*.07*d; rZ(p,t); }
      else if(aPart<9.5){ a=(iB.w>.01?1.15*iB.w:0.)+iA.z+iA.w*.16+am*.1-w*am*.12+br*.02; p.z-=iA.w*.075; }
      else { float d=length(p); float t=sin(uTime*2.3-d*3.+q*.2)*.3*d; rY(p,t); rZ(p,sin(uTime*1.7-d*2.)*.1*d); }
      rX(p,a); rX(n,a); p+=aPiv; }
    if(aPart<1.5||aPart>3.5){ float h=clamp((p.y-.8)*2.,0.,1.),t=w*am*.2*h; rY(p,t); rY(n,t); float l=-.13*am; p.y-=.78; rX(p,l); rX(n,l); p.y+=.78; p.x+=w*am*.025; p.y+=br*.008*h; p.y+=abs(cos(iA.x))*.05*am-.015*am; }
  }
  #else
  void rig(inout vec3 p, inout vec3 n){ if(aPart>.5){ if(aPart>2.5&&aPart<3.5){ p-=aPiv; rZ(p,iA.z); rZ(n,iA.z); p+=aPiv; } if(aPart>3.5){ p-=aPiv; float a=uTime*(iB.z>.5?0.:2.4); rZ(p,a); rZ(n,a); p+=aPiv; } else if(aPart>1.5){ p-=aPiv; p.z-=iA.w*.16; rX(p,iA.y); rX(n,iA.y); p+=aPiv; } rY(p,iA.x); rY(n,iA.x); if(iB.z>.5){ rX(p,.5); rX(n,.5); p.y-=.12; } } }
  #endif`];

// The shared material. o: { rig: 1 duck | 2 person | 3 turret, wind, ground, gun, rough, metal, soft }
export function skin(o = {}) {
  const m = new T.MeshStandardMaterial({ vertexColors: true, roughness: o.rough === undefined ? .72 : o.rough, metalness: o.metal || 0, envMapIntensity: o.env || .75, side: o.side || T.FrontSide });
  m.defines = { ...m.defines, RIG: o.rig || 0 }; if (o.gun) m.defines.GUN = 1; if (o.ground) m.defines.GROUND = 1; if (o.wind) m.defines.WIND = 1; if (o.top) m.defines.TOP = 1;
  m.customProgramCacheKey = () => JSON.stringify([o.rig, o.gun, o.ground, o.wind, o.top]);
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, U, o.uniforms || {});
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>
      ${NOISE} attribute float aEm; varying float vEm; varying float vMt; varying float vAx; varying vec3 vTn; varying vec3 vW; varying vec3 vL; varying vec3 vLN; varying vec4 vFx;
      ${o.rig ? RIG[1] : RIG[0]}
      #ifdef WIND
      attribute float aPart; attribute vec3 aPiv; varying vec3 vCard;
      #endif
      #ifdef GROUND
      attribute vec2 aGr; varying vec2 vGr;
      #endif`)
      .replace('#include <beginnormal_vertex>', `vec3 objectNormal=vec3(normal); vec3 rigP=vec3(position); rig(rigP,objectNormal); { float q=floor(aEm*.25+.001); vEm=aEm-q*4.; vAx=floor(q*.0625); vMt=q-vAx*16.; } vFx=vec4(0.); vTn=vec3(1.);
      #if RIG>0
        vFx=vec4(iB.x,iB.z,iB.y,iB.w);
      #endif
      #ifdef GROUND
        vGr=aGr;
      #endif`)
      .replace('#include <begin_vertex>', `vec3 transformed=rigP;`)
      .replace('#include <project_vertex>', `vec4 mvPosition=vec4(transformed,1.);
      #ifdef USE_INSTANCING
        mvPosition=instanceMatrix*mvPosition;
      #endif
      mvPosition=modelMatrix*mvPosition;
      #if defined(USE_INSTANCING) && RIG==0
        { vec2 q=instanceMatrix[3].xz; float r=fract(sin(dot(q,vec2(12.7,41.3)))*917.3),t=fract(r*37.7); vTn=vec3(1.)+vec3(.09,.02,-.09)*(t-.5)+(r-.5)*.2; }
      #endif
      #ifdef WIND
        vCard=vec3(aPart>18.?aPiv.xy:vec2(9.),aPiv.z);
        if(aPart>18.){ float f=sin(uTime*(2.1+aPiv.z)+aPiv.z*40.+mvPosition.x)*.05; mvPosition.xyz+=vec3(f,f*.6,-f); }
      #endif
      #ifdef WIND
        float wd=sin(uTime*1.4+mvPosition.x*.35+mvPosition.z*.27)*.5+sin(uTime*3.1+mvPosition.x*.9)*.2; mvPosition.xz+=wd*.05*max(0.,transformed.y-1.);
      #endif
      vL=position; vLN=normal; 
      #ifndef GUN
        mvPosition.xyz=warp(mvPosition.xyz);
      #endif
      vW=mvPosition.xyz; mvPosition=viewMatrix*mvPosition; gl_Position=projectionMatrix*mvPosition;
      #ifdef GUN
        gl_Position.z=-gl_Position.w+(gl_Position.z+gl_Position.w)*.06; // drawn close, so it never pokes into a wall
      #endif`);
    s.fragmentShader = s.fragmentShader.replace('#include <shadowmap_pars_fragment>', T.ShaderChunk.shadowmap_pars_fragment.replace(/float getShadow\( sampler2DShadow[\s\S]*?\n\t\t\}\n/, SHADOW + '\n'));
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      uniform sampler2D uNoise; uniform float uTime; uniform vec3 uSun,uSunCol,uFog,uFogSun,uFogK,uRim,uEcho; ${CLOUDS} ${GLOWS} ${SURF} uniform vec4 uPool; uniform sampler2D uMir; uniform mat4 uMirT; uniform float uMirY,uMirK; ${CAUS} varying vec3 vTn; varying float vEm; varying vec3 vW; varying vec3 vL; varying vec3 vLN; varying vec4 vFx; float gN;
      vec3 haze(vec3 c){ vec3 d=vW-cameraPosition; float l=length(d); vec3 v=d/l; float h=exp(-max(0.,(vW.y+cameraPosition.y)*.5-uFogK.z)*uFogK.y); float f=1.-exp(-max(0.,l-9.)*uFogK.x*(.3+h)); float s=pow(max(0.,dot(v,uSun)),9.)*.85; return mix(c,mix(uFog,uFogSun,s),clamp(f,0.,1.)); }
      #ifdef WIND
      varying vec3 vCard;
      #endif
      #ifdef GROUND
      varying vec2 vGr; uniform vec3 gA,gB,gC,gD,gL; uniform vec4 uZone[3]; uniform vec3 uCapC[3];
      float hexd(vec2 p){ p=abs(p); return max(dot(p,vec2(.5,.8660254)),p.x); }
      vec4 hexc(vec2 uv){ vec2 r=vec2(1.,1.7320508),h=r*.5; vec2 a=mod(uv,r)-h,b=mod(uv-h,r)-h; vec2 g=dot(a,a)<dot(b,b)?a:b; return vec4(g,.5-hexd(g),0.); }
      #endif`)
      .replace('#include <color_fragment>', `#include <color_fragment>
      sMet=metalness; sRgh=roughness; sShn=0.; sG=vec3(0.); vec3 nn=normalize(vLN); sM=int(vMt+.5);
      #ifdef GROUND
        gN=texture2D(uNoise,vW.xz*.021).r; float n2=texture2D(uNoise,vW.xz*.14).g, n4=texture2D(uNoise,vW.zx*.047+.3).r; float slope=1.-nn.y;
        vec4 tT=texture(uMat,vec3(vW.xz*.46,gL.x)),tD=texture(uMat,vec3(vW.xz*.31,gL.y)),tF=texture(uMat,vec3(vW.zx*.083+.4,gL.x));
        float pth=smoothstep(.95,.35,vGr.y+(n2-.5)*.9); pth=smoothstep(.3,.7,pth+(tD.b-tT.b)*.9*(1.-abs(pth*2.-1.)));
        vec3 g=mix(gA,gB,smoothstep(.3,.7,gN+(n2-.5)*.4)); g*=(.35+1.35*tT.b)*(.62+.76*tF.b); g=mix(g,g*vec3(1.12,.98,.72),smoothstep(.5,.75,n4)*.6); vec3 dirt=gC*(.3+1.4*tD.b)*(.75+.5*n4);
        g=mix(g,dirt,pth*.94); sG.xz=mix(tT.rg*1.1,tD.rg*1.5,pth)-mix(.55,.75,pth); sG.xz*=1.7; sRgh=mix(tT.a,tD.a,pth)+.12;
        float rk=smoothstep(.16,.34,slope+(n2-.5)*.16); if(rk>.01){ vec3 G; vec4 t=surf(vW,nn,int(gL.z),0.,1.,G); g=mix(g,gD*(.3+1.5*t.b)*(.8+.4*n4),rk); sG=mix(sG,G*1.7,rk); sRgh=mix(sRgh,.95,rk); }
        #if 1
        { float pd=texture2D(uNoise,vW.xz*.036+.17).g+pth*.12-slope*3.-tD.b*.16; float wt=smoothstep(.5,.56,pd)*uWet; float ed=smoothstep(.42,.56,pd)*uWet; g*=1.-.45*ed; sRgh=mix(sRgh,.05,wt); sG=mix(sG,vec3(texture2D(uNoise,vW.xz*.7+uTime*.03).r-.5,0.,texture2D(uNoise,vW.zx*.7-uTime*.027).g-.5)*.06,wt); g=mix(g,g*.35,wt); sShn=wt; }
        #endif
        float oc=texture2D(uAO,(vW.xz-uAOr.xy)*uAOr.zw).r; g*=mix(.3,1.,oc); diffuseColor.rgb=g;
        vec4 hx=hexc(vW.xz/11.); float crease=smoothstep(.022,.0,hx.z); diffuseColor.rgb*=1.-.22*crease*(1.-smoothstep(4.,16.,vGr.x));
      #else
        vec3 sp=vL;
        #if RIG==0 && defined(USE_INSTANCING)
          sp+=floor(vW.xzx*.11)*.37;
        #endif
        #ifdef GUN
          float sk=5.;
        #else
          float sk=1.;
        #endif
        #ifdef WIND
          if(vCard.x<2.){ float t=texture(uMat,vec3(vCard.xy*.42+vCard.z,7.)).b; float l=length(vCard.xy); if(t*1.5-l*l*.95<.02) discard; diffuseColor.rgb*=.5+1.1*t; sRgh=.7; sShn=0.; gN=.5; } else
        #endif
        if(sM>11){ // people: skin, glossy plates, hair, eyes. No scratches on a face
          gN=.5; if(sM==12) sRgh=.5; else if(sM==13){ sRgh=.24; sMet=.12; } else if(sM==14){ float st=texture2D(uNoise,vec2(atan(vL.x,vL.z)*1.9+vL.x*2.,vL.y*.22)).g; diffuseColor.rgb*=.5+st; sRgh=.42; } else sRgh=.08; }
        else { vec4 t=surf(sp,nn,sM,vAx,sM==5?2.7:sk,sG); if(sM==5){ sG*=.3; t.b=mix(.52,t.b,.34); } gN=t.b; vec3 c0=diffuseColor.rgb; diffuseColor.rgb*=vEm>0.?vec3(1.):vec3(.12+1.76*t.b);
          if(sM==0) sRgh+=(t.a-.5)*.35;
          else if(sM==1) sRgh=.5+t.a*.4;
          else if(sM==3){ float st=max(c0.r,max(c0.g,c0.b))-min(c0.r,min(c0.g,c0.b)); float ru=t.a*uRust*step(st,.16)*smoothstep(.012,.05,max(c0.r,max(c0.g,c0.b)))*smoothstep(.6,.45,min(c0.r,min(c0.g,c0.b)));
            #ifdef GUN
              ru=0.;
            #endif
            sMet=mix(max(metalness,.82),.05,ru); sRgh=mix(.3+(t.b-.5)*.5+gN*.12,.95,ru); diffuseColor.rgb=mix(diffuseColor.rgb*1.25+.015,vec3(.26,.095,.03)*(.4+1.3*t.b),ru); }
          else if(sM==5){ sRgh=.62; sShn=1.; }
          else sRgh=.62+t.a*.34; }
        diffuseColor.rgb*=vTn;
        #ifdef TOP
          float up=smoothstep(.45,.8,nn.y+(texture2D(uNoise,vW.xz*.45).g-.5)*.7+(gN-.5)*.3)*uCap.w*step(vEm,0.); vec4 tc=texture(uMat,vec3(vW.xz*.3,11.)); diffuseColor.rgb=mix(diffuseColor.rgb,uCap.rgb*(.3+1.4*tc.b),up); sG*=1.-up*.8; sMet*=1.-up; sRgh=mix(sRgh,.9,up);
        #endif
      #endif`)
      .replace('#include <roughnessmap_fragment>', `float roughnessFactor=clamp(sRgh,.05,1.);`)
      .replace('#include <metalnessmap_fragment>', `float metalnessFactor=sMet;`)
      .replace('#include <normal_fragment_maps>', `{ vec3 n0=normal,sd=normalize((viewMatrix*vec4(uSun,0.)).xyz); normal=bump(normal,sG,vL); float ex=dot(normal,sd)-max(dot(n0,sd),0.)*1.25-.015; if(ex>0.) normal=normalize(normal-sd*ex); }`)
      .replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
        { float cl=cloudy(vW); vec3 V1=normalize(vW-cameraPosition); float bk=pow(max(0.,dot(V1,uSun)),3.); reflectedLight.directDiffuse*=cl; reflectedLight.directSpecular*=cl;
        #ifdef GROUND
          { vec3 sp=reflectedLight.directSpecular; float m=max(sp.r,max(sp.g,sp.b)); reflectedLight.directSpecular=sp/(1.+m*.55); } // the sun in a puddle glints, it does not blind
        #endif
        #ifdef WIND
          if(sM==7||vCard.x<2.) reflectedLight.directDiffuse+=diffuseColor.rgb*(uSunCol+vec3(.1,.16,0.)*uSunCol.r)*(bk*1.7+.14)*cl;
        #endif
        #ifndef GUN
          vec3 Ls=normalize((viewMatrix*vec4(uSun,0.)).xyz); float nb=dot(normal,Ls),thn=pow(1.-clamp(dot(normalize(vViewPosition),normal),0.,1.),1.6); // light that soaks in and comes out the far side
        #if RIG==1
          reflectedLight.directDiffuse+=diffuseColor.rgb*uSunCol*cl*(bk*(.35+.9*thn)+smoothstep(-.6,.1,nb)*smoothstep(.5,-.05,nb)*vec3(.3,.16,.05));
        #endif
        #ifdef TOP
          { float sn=uCap.w*step(1.9,uCap.r+uCap.g+uCap.b)*smoothstep(.4,.8,inverseTransformDirection(normal,viewMatrix).y); reflectedLight.directDiffuse+=diffuseColor.rgb*vec3(.1,.22,.5)*uSunCol*sn*(smoothstep(-.7,.1,nb)*.5+bk*.6)*cl; }
        #endif
        #ifdef GROUND
          if(uCap.w>.9){ float sn=smoothstep(.35,.8,diffuseColor.b); reflectedLight.directDiffuse+=diffuseColor.rgb*vec3(.1,.22,.5)*uSunCol*sn*(smoothstep(-.7,.15,nb)*smoothstep(.7,.1,nb)*.6+bk*.5)*cl; }
        #endif
          float rimB=thn*thn*bk*smoothstep(-.9,.2,nb); reflectedLight.directSpecular+=uSunCol*rimB*.55*cl; // a bright edge on anything between you and the sun
        #endif
        #if RIG==2
          if(sM==12){ float nl=dot(normal,normalize((viewMatrix*vec4(uSun,0.)).xyz)); reflectedLight.directDiffuse+=diffuseColor.rgb*uSunCol*vec3(1.,.32,.16)*smoothstep(-.45,.1,nl)*smoothstep(.55,.0,nl)*.3*cl; reflectedLight.indirectDiffuse+=diffuseColor.rgb*vec3(.1,.06,.045); }
        #endif
        }
        { vec3 gn=inverseTransformDirection(normal,viewMatrix),gs,gv=normalize(vW-cameraPosition);
        #ifdef GROUND
          vec3 gl=glows(vW,gn,reflect(gv,gn),sRgh,1.,gs); vec3 bk0=texture2D(uAO,(vW.xz-uAOr.xy)*uAOr.zw).gba; gl+=bk0*bk0*4.*(.45+.55*clamp(gn.y*1.6-.6,0.,1.));
        #else
          vec3 gl=glows(vW,gn,reflect(gv,gn),sRgh,0.,gs);
        #endif
        #ifndef GUN
        { float ca=0.; // under the lake, on what stands by it, and thrown up from puddles
          if(vW.y<uPool.x+3.&&uPool.y>0.){ float dp=uPool.x-vW.y; float k=dp>0.?smoothstep(0.,.12,dp)*exp(-dp*.5)*max(0.,gn.y)*1.5:exp(dp*1.1)*(1.-gn.y*.92)*.8; if(k>.01) ca+=caus(vW.xz*1.25+vec2(0.,vW.y*1.3),uTime*1.6)*k*uPool.y; }
          #ifndef GROUND
          if(uPool.z>0.&&vViewPosition.z<30.){ float hh=vW.y-uMirY; if(hh<3.2&&hh>-1.){ float pd=smoothstep(.42,.6,texture2D(uNoise,vW.xz*.036+.17,2.).g+.05); float k=pd*exp(-max(0.,hh)*.75)*(1.-abs(gn.y)*.75)*smoothstep(30.,18.,vViewPosition.z); if(k>.01) ca+=caus(vec2(vW.x+vW.z,vW.y*1.6)*1.5,uTime*2.)*k*uPool.z; } }
          #endif
          if(ca>0.) reflectedLight.directDiffuse+=diffuseColor.rgb*(uSunCol*.8+.2)*ca; }
        #endif
        #ifdef GROUND
          gs/=1.+max(gs.r,max(gs.g,gs.b))*.8;
        #endif
        reflectedLight.directDiffuse+=diffuseColor.rgb*gl*(1.-sMet*.6); reflectedLight.directSpecular+=gs*mix(vec3(1.),diffuseColor.rgb*2.,sMet); }`)
      .replace('#include <dithering_fragment>', `gl_FragColor.a=mix(gl_FragColor.a,vViewPosition.z,uDA);`)
      .replace('#include <emissivemap_fragment>', `vec3 V0=normalize(cameraPosition-vW); float fr=pow(1.-clamp(dot(normalize(vViewPosition),normal),0.,1.),3.);
        totalEmissiveRadiance+=diffuseColor.rgb*vEm*2.2; totalEmissiveRadiance+=uRim*fr*(.05+.12*clamp(inverseTransformDirection(normal,viewMatrix).y+.25,0.,1.));
      #ifdef GROUND
        for(int i=0;i<3;i++){ vec2 q=vW.xz-uZone[i].xy; float d=length(q),w=uZone[i].w; float ring=smoothstep(.22,.0,abs(d-uZone[i].z)-.05); totalEmissiveRadiance+=uCapC[i]*(ring*(.16+.42*smoothstep(1.5,16.,vViewPosition.z))+step(d,uZone[i].z)*step(fract(atan(q.x,q.y)/6.2831853+.5),w)*.16);
          float wave=w*30.; totalEmissiveRadiance+=uCapC[i]*crease*smoothstep(wave,wave-6.,d)*step(.99,w)*.55; }
      #endif
      #if RIG==1
        float bd=.5+.5*sin(vW.y*22.-uTime*7.); totalEmissiveRadiance+=uEcho*(fr*.38+bd*bd*.02)*(1.-vFx.y); totalEmissiveRadiance+=vec3(1.,.6,.15)*fr*.5*vFx.y;
        if(vFx.x>=0.) totalEmissiveRadiance+=vec3(1.)*vFx.x; else { float ds=texture2D(uNoise,vL.xy*.6+vL.z*.3).g; float e=ds+vFx.x*1.05; if(e<0.) discard; totalEmissiveRadiance+=uEcho*smoothstep(.16,0.,e)*4.; }
      #elif RIG==2
        { float nd=length(vViewPosition); if(nd<2.3&&fract(52.9829*fract(dot(gl_FragCoord.xy,vec2(.06711,.00584))))>smoothstep(.9,2.3,nd)) discard; } // never fill the screen with a shoulder
        totalEmissiveRadiance+=vec3(1.)*max(0.,vFx.x)*.8; { float up=.45+.55*clamp(inverseTransformDirection(normal,viewMatrix).y+.4,0.,1.); totalEmissiveRadiance+=vec3(.3,.8,1.)*fr*fr*up*.55+(diffuseColor.rgb+.04)*fr*.4; } // your side has a cool bright edge
      #elif RIG==3
        vec3 sc=vFx.w>.5?vec3(.25,1.,.55):vec3(1.,.12,.3); totalEmissiveRadiance+=vec3(1.)*max(0.,vFx.x)*.8+sc*vEm*(vFx.y<.5?.7+vFx.z*5.:0.)+(vFx.w>.5?vec3(.1,.5,.3):uEcho)*fr*.4; if(vFx.y>.5) diffuseColor.rgb*=.22;
      #endif`)
      .replace('#include <opaque_fragment>', `
      #ifdef GROUND
        if(sShn>.01&&uMirK>0.){ vec4 q=uMirT*vec4(vW.x,uMirY,vW.z,1.); vec3 wn=inverseTransformDirection(normal,viewMatrix); vec2 m=q.xy/q.w*.5+.5+wn.xz*vec2(.35,.6)/(1.+vViewPosition.z*.12); float nv=clamp(normalize(cameraPosition-vW).y,0.,1.); float f=(.16+.84*pow(1.-nv,2.6))*smoothstep(1.3,.4,abs(vW.y-uMirY))*sShn*uMirK; outgoingLight=mix(outgoingLight,min(texture2D(uMir,clamp(m,.002,.998)).rgb,vec3(6.))*vec3(.9,.95,1.),f*.92); }
      #endif
      ${o.gun ? '' : 'outgoingLight=haze(outgoingLight);'}\n#include <opaque_fragment>`);
  };
  return m;
}
export function instanced(geo, mat, n, shadow = true, rig = false) {
  const m = new T.InstancedMesh(geo, mat, n); m.count = 0; m.frustumCulled = false; m.castShadow = shadow; m.receiveShadow = true; m.instanceMatrix.setUsage(T.DynamicDrawUsage);
  if (rig) for (const k of ['iA', 'iB']) { const a = new T.InstancedBufferAttribute(new Float32Array(n * 4), 4); a.setUsage(T.DynamicDrawUsage); geo.setAttribute(k, a); }
  return m;
}

// ---- sky: two-tone air, sun, clouds, stars, and the hole ----
export const SKY = { uTop: { value: new T.Color() }, uMid: { value: new T.Color() }, uLow: { value: new T.Color() }, uCloud: { value: new T.Color() }, uCl: { value: .5 }, uStars: { value: 0 }, uHd: { value: new T.Vector3(0, .6, -.8).normalize() }, uHs: { value: 0 }, uCrack: { value: 0 }, uSunK: { value: 1 }, uSunR: { value: 0 }, uAur: { value: new T.Vector4(0, 0, 0, 0) }, uAur2: { value: new T.Color() }, uMoon: { value: 0 }, uClock: { value: 0 }, uFlk: { value: 0 }, uRidge: { value: new T.Vector3() }, uRc: { value: new T.Color() }, uLite: { value: 0 } }; // uAur: northern lights (w 0 to 1) or, below 0, a cloud of coloured gas. uRidge: far mountains (how high, how jagged, snow). uFlk: far lightning
const skyMat = () => new T.ShaderMaterial({ side: T.BackSide, depthWrite: false, uniforms: { ...U, ...SKY },
  vertexShader: `varying vec3 vD; void main(){ vD=position; vec4 p=projectionMatrix*mat4(mat3(viewMatrix))*vec4(position,1.); gl_Position=p.xyww; }`,
  fragmentShader: `varying vec3 vD; uniform sampler2D uNoise; uniform vec4 uAur; uniform vec3 uAur2; uniform float uTime,uCl,uStars,uHs,uCrack,uSunK,uSunR; uniform float uMoon,uClock,uFlk,uLite; uniform vec3 uRidge,uRc,uFogSun; uniform vec3 uTop,uMid,uLow,uCloud,uSun,uSunCol,uHd,uFog;
  float h1(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }
  vec3 stars(vec3 d){ vec3 o3=vec3(0.),a=abs(d); vec2 b=a.y>a.x&&a.y>a.z?d.xz/a.y:a.x>a.z?d.zy/a.x+3.7:d.xy/a.z+7.1; for(int k=0;k<2;k++){ vec2 u=b*(k<1?14.:33.); vec2 c=floor(u),f=fract(u)-.5; float r=h1(c+float(k)*9.); vec2 o=(vec2(h1(c+7.),h1(c+13.))-.5)*.7; float l=length(f-o),t=.65+.35*sin(uTime*(.7+r*2.)+r*40.); float s=k<1?.035+.05*r*r:.05; o3+=mix(vec3(.62,.76,1.),vec3(1.,.8,.6),h1(c+3.))*(smoothstep(s,0.,l)+(k<1?.12*exp(-l*11.):0.))*step(k<1?.76:.5,r)*t*(k<1?2.6:.8); } return o3; }
  // a clock face as wide as the sky, very faint, and a long way off
  vec3 clock(vec3 d){ vec3 n=normalize(vec3(.12,.52,-1.)); float f=dot(d,n); if(f<.2) return vec3(0.); vec3 r=normalize(cross(n,vec3(0.,1.,0.))),u=cross(r,n); vec2 p=vec2(dot(d,r),dot(d,u))/f; float l=length(p),a=atan(p.x,p.y); float g=smoothstep(.006,.0,abs(l-.56))+.6*smoothstep(.004,.0,abs(l-.52))+.5*smoothstep(.003,.0,abs(l-.2)); float t=abs(fract(a/6.2832*12.+.5)-.5)*l; g+=smoothstep(.014,.006,t)*step(.43,l)*step(l,.5); float t2=abs(fract(a/6.2832*60.+.5)-.5)*l; g+=.5*smoothstep(.01,.0,t2)*step(.475,l)*step(l,.5); for(int i=0;i<2;i++){ float h=i<1?uTime*.02:-uTime*.004+2.; vec2 e=vec2(sin(h),cos(h)); float al=dot(p,e),ac=abs(dot(p,vec2(e.y,-e.x))); float L=i<1?.42:.29; g+=smoothstep(.012,.004,ac+al*.012)*step(-.05,al)*step(al,L); } return vec3(.55,.36,1.)*g*(.55+.6*texture2D(uNoise,p*.7+uTime*.004).r); }
  vec3 air(vec3 d){ float y=max(0.,d.y); vec3 c=mix(uMid,uTop,pow(min(1.,y*1.35),.62)); c=mix(uLow,c,smoothstep(0.,.22,y)); float s=max(0.,dot(d,uSun)); c+=uSunCol*(pow(s,8.)*.13+pow(s,64.)*.4+smoothstep(.9994-uSunR*.008,.9997-uSunR*.0075,s)*mix(14.,.55,uSunR)*(1.-uMoon))*uSunK;
    if(uStars>0.) c+=stars(d)*uStars*smoothstep(-.02,.3,d.y);
    if(uClock>0.) c+=clock(d)*uClock*(1.-uSunK);
    if(uAur.w>0.&&d.y>.02){ vec3 g=vec3(0.); float jt=fract(52.98*fract(dot(floor(gl_FragCoord.xy),vec2(.06711,.00584)))); for(int i=0;i<14;i++){ float h=1.+(float(i)+jt)*.11; vec2 q=d.xz/(d.y+.12)*h*.16; float n=texture2D(uNoise,q*vec2(.55,.8)+vec2(uTime*.0035,0.)).r+texture2D(uNoise,q*1.7-uTime*.004).g*.35; float r=pow(max(0.,1.-abs(n-.62)*7.5),2.); r*=.55+.45*texture2D(uNoise,q*6.+uTime*.01).b; g+=mix(uAur.rgb,uAur2,float(i)/13.)*r*exp(-float(i)*.13); } c+=g*uAur.w*.3*smoothstep(.03,.28,d.y); }
    if(uAur.w<0.){ vec2 q=vec2(atan(d.z,d.x)*.159155,d.y*.6);
      #define NB(u) textureLod(uNoise,u,0.)
      vec2 w2=vec2(NB(vec2(q.x*2.,q.y*.7)).r,NB(vec2(q.x*3.,q.y*.7+.4)).r)-.5; float n=NB(vec2(q.x*2.,q.y)+w2*.35).r*.6+NB(vec2(q.x*5.,q.y*2.6)+w2*.6).g*.4,m=NB(vec2(q.x*2.,q.y*.8)+.37+w2*.2).r; float g=smoothstep(.45,.85,n); c+=(mix(uAur.rgb,uAur2,smoothstep(.35,.65,m))*g*g*1.5+vec3(1.,.8,.9)*pow(g,5.)*.4)*-uAur.w*smoothstep(-.1,.2,d.y)*(1.-.6*smoothstep(.35,.8,d.y)); }
    if(uMoon>0.){ vec3 r=normalize(cross(uSun,vec3(0.,1.,0.))),u=cross(r,uSun); vec2 p=vec2(dot(d,r),dot(d,u))/.075; float l=length(p); if(dot(d,uSun)>0.&&l<1.){ float z=sqrt(1.-l*l); float cr=texture2D(uNoise,p*.16+.3).r*.6+texture2D(uNoise,p*.5).g*.4; float lit=clamp(dot(vec3(p,z),normalize(vec3(-.5,.35,.75))),0.,1.); c=mix(c,vec3(.92,.96,1.)*(.13+.62*smoothstep(.34,.6,cr))*(.03+.8*lit),smoothstep(1.,.96,l)*uMoon); } c+=vec3(.5,.66,1.)*(exp(-l*.5)*.2+exp(-l*.12)*.09)*uMoon; }
    float k=d.y+.09; if(k>.0&&uCl>0.){ vec2 u=d.xz/k*.055; vec2 wv=vec2(texture2D(uNoise,u*.8+uTime*.0009).g,texture2D(uNoise,u.yx*.8+.3).g)-.5; u+=wv*.05;
      #define CD(q) (texture2D(uNoise,(q)+uTime*.0012).r*.58+texture2D(uNoise,(q)*2.7-uTime*.002).g*.27+texture2D(uNoise,(q)*7.).b*.15)
      float a=CD(u); float lo=1.-uCl,m=smoothstep(lo,lo+.2,a)*smoothstep(.0,.16,d.y); if(m>.003){ vec2 sd=uSun.xz*.013+normalize(uSun.xz+.001)*.006; float o=0.; o+=max(0.,CD(u+sd)-lo)*1.2; o+=max(0.,CD(u+sd*2.6)-lo)*.9; float th=max(0.,a-lo); float li=exp(-o*6.5); vec3 sh=mix(uCloud*uMid,uCloud*.62,.55),lt=uCloud*1.12+uSunCol*.16*uSunK; vec3 cc=mix(sh,lt,li); float sv=exp(-th*13.); cc+=uSunCol*uSunK*(pow(s,6.)*1.5+pow(s,40.)*3.)*sv; cc+=vec3(.7,.6,1.)*uFlk*(.25+1.5*smoothstep(0.,.3,th))*smoothstep(.75,.3,length(u-vec2(.1,-.3))); c=mix(c,cc,m*.93); } }
    if(uRidge.y>0.&&d.y<.5){ float az=atan(d.z,d.x)*.15915; for(int i=2;i>=0;i--){ if(i==1&&uLite>.5) continue; float f=float(i); vec2 q=vec2(az*(2.+f)+f*.37,.13+f*.29); float h=uRidge.x*(.5+f*.42)+uRidge.y*(.55*(textureLod(uNoise,q,0.).r-.38)+.2*(1.-abs(textureLod(uNoise,q*vec2(1.,.6)+.21,0.).r*2.-1.)*1.5)+.022*(1.-abs(textureLod(uNoise,q*vec2(3.,1.)+.5,0.).g*2.-1.)*2.))*(.65+f*.4); float m=smoothstep(.0015,-.0015,d.y-h); float sl=texture2D(uNoise,vec2(q.x*3.+.006,d.y*1.7+f)).g-texture2D(uNoise,vec2(q.x*3.-.006,d.y*1.7+f)).g; vec3 rc=uRc*(.7+sl*2.4); float sn=uRidge.z*smoothstep(-.02,.05,d.y-h*.62+sl*.12); rc=mix(rc,vec3(.62,.72,.95)*(.78+sl*.9)*(1.-.72*uMoon),sn); vec3 hz=mix(uFog,uFogSun,pow(s,5.)*.8*(1.-.6*uMoon)); c=mix(c,mix(rc,hz,.2+f*.24+.25*smoothstep(h,0.,d.y)),m); } }
    return c; }
  void main(){ vec3 d=normalize(vD); vec3 c; float glow=0.;
    if(uHs>.001||uCrack>.001){ vec3 r=normalize(cross(uHd,vec3(0.,1.,.01))),u=cross(r,uHd); float f=dot(d,uHd); vec2 p=vec2(dot(d,r),dot(d,u))/max(.05,f); float l=length(p);
      if(uHs>.001&&f>.05){ float R=uHs; float b=R*R*1.5/max(l,.0001); vec3 dd=normalize(uHd+(r*p.x+u*p.y)*(1.-b/max(l,.0001))); c=air(mix(d,dd,smoothstep(R*5.,R*2.,l)));
        float hole=smoothstep(R*1.0,R*.95,l); float gulf=exp(-max(0.,l-R)/R*.85); c*=1.-.86*gulf*smoothstep(0.,.05,R); // the sky goes dark around it, so the fire has something to burn against
        // the disk: tilted, faster and brighter on the side that comes toward you, and its far side bent up over the top
        vec2 q=vec2(p.x,p.y*3.4+p.x*.5); float dl=length(q); float an=atan(q.y,q.x)*.15915; float sp=uTime*.035/(.35+dl/R*.22); float s1=texture2D(uNoise,vec2(an*2.+sp,dl/R*.42)).r,s2=texture2D(uNoise,vec2(an*3.+sp*1.7,dl/R*1.3)).g,s3=texture2D(uNoise,vec2(an*5.+sp*2.4,dl/R*3.6)).b; float sw=smoothstep(.22,.9,s1*.45+s2*.35+s3*.3); float disk=smoothstep(R*1.28,R*1.42,dl)*smoothstep(R*4.6,R*1.5,dl); float dop=pow(1.+.62*(-p.x/max(dl,.001)),2.2); float tmp=smoothstep(R*4.4,R*1.3,dl); vec3 hot=mix(vec3(.32,.05,.85),mix(vec3(1.,.26,.1),vec3(1.,.86,.6),smoothstep(.55,1.,tmp)),smoothstep(.12,.55,tmp)); float side=p.y+p.x*.147; float front=step(side,0.);
        float arc=exp(-pow((l-R*1.3)/(R*.13),2.))*(.5+.5*smoothstep(-R,R*.6,p.y)); float ring=exp(-pow((l-R*1.035)/(R*.022),2.)); float aw=.35+1.1*texture2D(uNoise,vec2(atan(p.y,p.x)*.31831+uTime*.03,l/R*.8)).r;
        c*=1.-hole; vec3 dc=.55*hot*disk*(.12+sw*sw*2.6)*dop*(.5+1.6*tmp*tmp); float bh=smoothstep(R*.96,R*1.02,l); c=mix(c,c*.35,disk*front); c+=dc*mix(bh,1.,front); c+=mix(hot,vec3(1.,.7,.4),.6)*arc*aw*.8*mix(1.,.35,front*step(l,R*1.7)); c+=vec3(1.,.9,.78)*ring*1.5*(.7+.5*dop*.4); c+=vec3(.36,.08,.75)*exp(-l/R*.62)*.6*(1.-hole);
        // two thin jets, up and down its axis
        vec2 jx=normalize(vec2(-.147,1.)); float jl=abs(dot(p,jx)),jw=abs(dot(p,vec2(jx.y,-jx.x))); c+=vec3(.42,.5,1.)*exp(-pow(jw/(R*(.05+jl/R*.05)),2.))*smoothstep(R*.9,R*1.5,jl)*exp(-jl/R*.42)*.9*(.7+.5*texture2D(uNoise,vec2(jl/R*.5-uTime*.12,.3)).r);
      } else c=air(d);
      if(uCrack>.001&&f>.0){ float a=atan(p.y,p.x); float n=texture2D(uNoise,p*.7).r-.5; float w=abs(fract(a*1.1141+n*.55+.08*sin(l*24.))-.5); float len=uCrack*.95; float cr=smoothstep(.03*(1.-l/len)/(l*3.+.15),0.,w)*smoothstep(len,len*.4,l); c=mix(c,vec3(.75,.35,1.)*3.4,clamp(cr,0.,1.)); c+=vec3(.4,.1,.8)*exp(-l*4./len)*.5*uCrack; }
    } else c=air(d);
    c=mix(c,uFog,smoothstep(.07,-.04,d.y)); gl_FragColor=vec4(max(c,0.),500.);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}` });

// ---- finish: glow, sun shafts, tone, colour ----
const FS = `varying vec2 v; void main(){ v=uv; gl_Position=vec4(position.xy,0.,1.); }`;
const pass = (f, u) => new T.ShaderMaterial({ vertexShader: FS, fragmentShader: `varying vec2 v;\n${f}`, uniforms: u, depthTest: false, depthWrite: false });

const BLANK = new T.DataTexture(new Uint8Array([255, 0, 0, 0]), 1, 1); BLANK.needsUpdate = true;
export class Gfx {
  constructor(canvas, q = 2, compatible = false) {
    this.fall = 26; this.q = q; this.compatible = compatible;
    const r = this.r = new T.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance', stencil: false, alpha: false });
    this.hdr = r.extensions.has("EXT_color_buffer_float"); this.safe = compatible || !this.hdr ? 2 : 0; r.toneMapping = this.safe > 1 ? T.ACESFilmicToneMapping : T.NoToneMapping; r.shadowMap.enabled = true; r.shadowMap.type = T.PCFShadowMap; r.info.autoReset = false; r.autoClear = false;
    this.scene = new T.Scene(); this.cam = new T.PerspectiveCamera(72, 1, .05, 420); this.cam.rotation.order = 'YXZ'; this.scene.add(this.cam); this.cam.layers.enable(1); // layer 1: seen by you but not by the water
    this.mirror = new Mirror(U, BLANK); this.waterY = null;
    this.sun = new T.DirectionalLight('#fff', 3); this.sun.castShadow = true; this.scene.add(this.sun, this.sun.target);
    this.hemi = new T.HemisphereLight('#bcd4ff', '#6a5a40', .5); this.scene.add(this.hemi);
    this.flash = new T.PointLight('#ffb060', 0, 16, 1.8); this.scene.add(this.flash);
    U.uNoise.value = noiseTex(r); U.uMat.value = surfaces(r, q ? 512 : 256); U.uAO.value = BLANK; this.skyScene = new T.Scene(); this.sky = new T.Mesh(new T.SphereGeometry(10, 32, 20), skyMat()); this.sky.frustumCulled = false; this.sky.renderOrder = -10; this.scene.add(this.sky);
    this.pm = new T.PMREMGenerator(r);
    this.quad = new T.Mesh(new T.PlaneGeometry(2, 2)); this.quad.frustumCulled = false; this.qs = new T.Scene(); this.qs.add(this.quad); this.qc = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    this.mBright = pass(`uniform sampler2D t; uniform vec2 px; void main(){ vec3 a=vec3(0.); float w=0.; for(int i=0;i<4;i++){ vec2 o=vec2(float(i&1)*2.-1.,float(i>>1)*2.-1.); vec3 c=min(texture2D(t,v+o*px).rgb,vec3(24.)); float k=1./(1.+max(c.r,max(c.g,c.b))); a+=c*k; w+=k; } a/=w; float l=max(a.r,max(a.g,a.b)); a*=smoothstep(.85,1.7,l); gl_FragColor=vec4(a,1.); }`, { t: { value: null }, px: { value: new T.Vector2() } });
    this.mDown = pass(`uniform sampler2D t; uniform vec2 px; void main(){ vec3 a=texture2D(t,v).rgb*4.; a+=texture2D(t,v+px).rgb+texture2D(t,v-px).rgb+texture2D(t,v+vec2(px.x,-px.y)).rgb+texture2D(t,v+vec2(-px.x,px.y)).rgb; gl_FragColor=vec4(a/8.,1.); }`, { t: { value: null }, px: { value: new T.Vector2() } });
    this.mUp = pass(`uniform sampler2D t,b; uniform vec2 px; void main(){ vec3 a=(texture2D(t,v+vec2(px.x,0.)).rgb+texture2D(t,v-vec2(px.x,0.)).rgb+texture2D(t,v+vec2(0.,px.y)).rgb+texture2D(t,v-vec2(0.,px.y)).rgb)*.125+(texture2D(t,v+px*.7).rgb+texture2D(t,v-px*.7).rgb+texture2D(t,v+vec2(px.x,-px.y)*.7).rgb+texture2D(t,v+vec2(-px.x,px.y)*.7).rgb)*.125; gl_FragColor=vec4(a*.95+texture2D(b,v).rgb,1.); }`, { t: { value: null }, b: { value: null }, px: { value: new T.Vector2() } });
    // shade where things meet: depth lives in the picture's alpha, eight looks around each spot.
    this.mAO = pass(`uniform sampler2D t; uniform vec2 px,uTan; uniform float uK; float D(vec2 u){ return textureLod(t,u,0.).a; } vec3 P(vec2 u,float z){ return vec3((u*2.-1.)*uTan*z,-z); }
void main(){ float z=D(v); if(z<.9||z>58.){ gl_FragColor=vec4(1.,z,0.,1.); return; } vec3 p=P(v,z); vec2 a=vec2(px.x,0.),b=vec2(0.,px.y); vec3 r=P(v+a,D(v+a))-p,l=p-P(v-a,D(v-a)),u=P(v+b,D(v+b))-p,d=p-P(v-b,D(v-b)); vec3 n=normalize(cross(abs(r.z)<abs(l.z)?r:l,abs(u.z)<abs(d.z)?u:d));
        float ang=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))*6.2831853,o=0.; float R=min(.85/z,.16); for(int i=0;i<8;i++){ float f=(float(i)+.6)/8.; float t=ang+float(i)*2.39996; vec2 q=v+vec2(cos(t),sin(t)*uTan.x/uTan.y)*R*f/uTan.x*.5; vec3 w=P(q,D(q))-p; float dd=dot(w,w); o+=max(0.,dot(w,n)-.012*z)/(dd+.03)*smoothstep(1.4,.2,dd); }
        float k=clamp(1.-o*uK/8.,0.,1.); gl_FragColor=vec4(mix(k,1.,smoothstep(30.,58.,z)),z,0.,1.); }`, { t: { value: null }, px: { value: new T.Vector2() }, uTan: { value: new T.Vector2() }, uK: { value: .95 } });
    this.mAB = pass(`uniform sampler2D t; uniform vec2 px; void main(){ vec2 c=texture2D(t,v).rg; float a=c.r,w=1.; for(int j=-1;j<2;j++) for(int i=-1;i<2;i++){ if(i==0&&j==0) continue; vec2 s=texture2D(t,v+vec2(float(i),float(j))*px*1.35).rg; float k=max(0.,1.-abs(s.g-c.g)/(c.g*.06+.05)); a+=s.r*k; w+=k; } gl_FragColor=vec4(a/w,0.,0.,1.); }`, { t: { value: null }, px: { value: new T.Vector2() } });
    const mi = this.M = { t: { value: null }, uNoise: U.uNoise, uTan: { value: new T.Vector2() }, uCam: { value: null }, uShT: U.uShT, uShM: U.uShM, uTime: U.uTime, uSun: U.uSun, uSunCol: U.uSunCol, uC: { value: new T.Color(1, 1, 1) }, uAmb: { value: new T.Color(0, 0, 0) }, uMist: { value: new T.Vector4(0, .5, 0, 1) } };
    this.mMist = pass('#define STEPS ' + (q > 1 ? 12 : 8) + '\n' + MIST, mi); this.mSoft = pass(SOFTEN, { t: { value: null }, px: { value: new T.Vector2() } });
    this.F = { uW: { value: [0, 1, 2].map(() => new T.Vector4()) }, fog: { value: null }, uFogOn: { value: 0 }, ao: { value: BLANK }, uPx: { value: new T.Vector2() }, uShp: { value: .35 }, uFl: { value: .8 }, t: { value: null }, b: { value: null }, uE: { value: 1 }, uBl: { value: .5 }, uSp: { value: new T.Vector3() }, uHurt: { value: 0 }, uRage: { value: 0 }, uRC: { value: new T.Color('#ff5a1a') }, uSat: { value: 1.08 }, uLift: { value: new T.Color(0, 0, 0) }, uGain: { value: new T.Color(1, 1, 1) }, uCA: { value: 0 }, uLens: { value: new T.Vector4(0, 0, 0, 0) }, uAsp: { value: 1.7 }, uFade: { value: 0 }, uFC: { value: new T.Color('#000') }, uT: U.uTime, uPb: { value: 0 } };
    this.mFin = pass(`uniform vec4 uW[3]; uniform sampler2D ao,fog; uniform float uFogOn,uPb; uniform vec2 uPx; uniform float uShp,uFl; uniform sampler2D t,b; uniform float uE,uBl,uHurt,uRage,uSat,uCA,uAsp,uFade,uT; uniform vec3 uSp,uRC,uLift,uGain,uFC; uniform vec4 uLens;
      vec3 aces(vec3 x){ x=mat3(.59719,.076,.0284,.35458,.90834,.13383,.04823,.01566,.83777)*x*1.86; vec3 a=x*(x+.0245786)-.000090537,b=x*(.983729*x+.432951)+.238081; return clamp(mat3(1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602)*(a/b),0.,1.); } // the film curve cinemas use (ACES), in full: bright colours roll off to white instead of clipping
      void main(){ vec2 u=v,c=v-.5; if(uLens.w>0.){ vec2 q=(u-uLens.xy)*vec2(uAsp,1.); float l=length(q)+.001; u-=q/vec2(uAsp,1.)/l*uLens.w*uLens.z*uLens.z/(l+uLens.z)*.6; }
        for(int i=0;i<3;i++) if(uW[i].w>0.){ vec2 q=(u-uW[i].xy)*vec2(uAsp,1.); float l=length(q)+.0001,k=(l-uW[i].z)/(.035+uW[i].z*.16); u-=q/l/vec2(uAsp,1.)*exp(-k*k)*k*uW[i].w; } // a blast bends the air
        float r2=dot(c,c); float ca=uCA*.03+uHurt*.004; vec3 x; if(ca>.0002){ vec2 o=c*r2*ca*6.; x=vec3(texture2D(t,u+o).r,texture2D(t,u).g,texture2D(t,u-o).b); } else x=texture2D(t,u).rgb;
        if(uShp>0.){ vec3 q=(texture2D(t,u+vec2(uPx.x,0.)).rgb+texture2D(t,u-vec2(uPx.x,0.)).rgb+texture2D(t,u+vec2(0.,uPx.y)).rgb+texture2D(t,u-vec2(0.,uPx.y)).rgb)*.25; vec3 d=x/(1.+x)-q/(1.+q); x=max(vec3(0.),x+clamp(d,-.12,.12)*uShp*2.4*(1.+x)); }
        x=min(max(x,0.),vec3(400.)); float A=texture2D(ao,u).r; x*=mix(A>.02?A:1.,1.,smoothstep(1.2,3.,max(x.r,max(x.g,x.b))));
        if(uFogOn>0.){ vec4 m=texture2D(fog,u); if(m.a>.03&&m.a<1.01) x=x*m.a+m.rgb; }
        vec3 bl=texture2D(b,u).rgb; x+=bl*uBl;
        if(uSp.z>0.){ vec2 s=(uSp.xy-u)*.11; vec3 g=vec3(0.); vec2 p=u; float w=1.; for(int i=0;i<8;i++){ p+=s; g+=texture2D(b,p).rgb*w; w*=.86; } x+=g*.016*uSp.z;
          if(uFl>0.){ vec3 sb=min(texture2D(b,uSp.xy).rgb,vec3(6.)); float vis=smoothstep(1.2,4.,max(sb.r,sb.g))*uSp.z*uFl; if(vis>.01){ vec2 A=vec2(uAsp,1.),L=.5-uSp.xy; vec3 f=vec3(0.); vec2 q; float d; q=(v-(uSp.xy+L*.62))*A; d=length(q); f+=vec3(.25,.5,.9)*smoothstep(.055,.045,d)*.10; q=(v-(uSp.xy+L*1.35))*A; d=length(q); f+=vec3(.9,.45,.2)*smoothstep(.09,.075,d)*.07; q=(v-(uSp.xy+L*1.75))*A; d=length(q); f+=vec3(.3,.9,.5)*smoothstep(.035,.02,d)*.12; q=(v-(uSp.xy+L*2.3))*A; d=length(q); f+=vec3(.6,.35,.95)*(smoothstep(.2,.17,d)*.05+smoothstep(.02,.0,abs(d-.185))*.06); q=(v-uSp.xy)*A; d=length(q); float an=atan(q.y,q.x); f+=vec3(1.,.75,.45)*(pow(max(0.,1.-d*1.7),5.)*(.35+.65*pow(abs(cos(an*6.+.4)),18.))*.5+exp(-abs(q.y)*90.)*exp(-abs(q.x)*3.2)*.22); x+=f*vis; } } }
        x*=uE; float vg=1.-r2*.62; x*=vg; float e=smoothstep(.1,.52,r2); x=mix(x,uRC*(.5+.9*texture2D(b,u).g)+x*.6,e*uRage*.62); x=mix(x,vec3(.75,.05,.2),e*uHurt*.75);
        x=max(x-.004,0.); x=aces(x*.92); float l=dot(x,vec3(.2126,.7152,.0722)); x=mix(vec3(l),x,uSat); x=x*uGain+uLift*(1.-l); x=mix(x,uFC,uFade);
        x=mix(x*12.92,1.055*pow(max(x,0.),vec3(1./2.4))-.055,step(.0031308,x)); x+=(fract(sin(dot(v*917.+uT,vec2(12.9898,78.233)))*43758.5453)-.5)/200.; gl_FragColor=vec4(x,1.); if(uPb>0.){ vec4 k=texture2D(t,v); float n=max(k.r,max(k.g,k.b)); gl_FragColor=vec4(max(x.r,max(x.g,x.b)),sqrt(clamp(n,0.,1.)),k.a>.02?1.:0.,1.); } }`, this.F);
    this.t = 0; this.setQ(q); this.guard = new Guard(this);
    canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); this.lost = true; this.onLost?.(); });
    // two pictures lived only on the graphics chip: the surface patterns and the light from the sky
    canvas.addEventListener('webglcontextrestored', () => { this.lost = false; U.uMat.value = surfaces(r, U.uMat.value.image.width); if (this.env) this.bake(); this.onRestore?.(); });
  }
  // q: 0 light, 1 middle, 2 full
  setQ(q) { q = Math.max(0, Math.min(2, q | 0)); this.q = q; SKY.uLite.value = q ? 0 : 1; const s = [768, 1024, 2048][q]; this.sun.shadow.mapSize.set(s, s); if (this.sun.shadow.map) { this.sun.shadow.map.dispose(); this.sun.shadow.map = null; } this.maxPR = Math.min(window.devicePixelRatio || 1, this.compatible ? [1, 1.35, 1.6][q] : [1, 1.6, 2][q]); this.samples = this.safe ? 0 : [0, 2, 4][q]; this.pace = new Pace(); [this.scale, this.ease] = GEARS[0]; this.r.shadowMap.autoUpdate = true; this.size(true); }
  // WebKit can report the old innerWidth/innerHeight while the fixed canvas
  // has already rotated or the address bar has moved. Use the displayed box
  // as the single source of truth and resize before drawing the next frame.
  size(force = false) {
    const box = this.r.domElement.getBoundingClientRect(), w = Math.round(box.width), h = Math.round(box.height);
    if (w < 16 || h < 16 || !Number.isFinite(w / h)) return false;
    const pr = this.safe > 1 ? Math.max(.65, this.maxPR * this.scale) : this.maxPR;
    if (!force && this.w === w && this.h === h && this.r.getPixelRatio() === pr) return true;
    this.w = w; this.h = h; this.r.setPixelRatio(pr); this.r.setSize(w, h, false);
    this.cam.aspect = w / h; this.cam.updateProjectionMatrix(); this.F.uAsp.value = w / h; this.targets();
    return true;
  }
  targets() {
    const W = Math.max(16, Math.round(this.w * this.maxPR * this.scale)), H = Math.max(16, Math.round(this.h * this.maxPR * this.scale)), o = { type: T.HalfFloatType, minFilter: T.LinearFilter, magFilter: T.LinearFilter, generateMipmaps: false };
    // Direct mode must not allocate float or multisample buffers on a GPU
    // where those are the reason the scene was black in the first place.
    if (this.rt) { this.rt.dispose(); this.rt = null; this.dn.forEach(x => x.dispose()); this.up.forEach(x => x.dispose()); }
    if (this.ao) { this.ao.forEach(x => x.dispose()); this.ao = null; }
    if (this.fg) { this.fg.forEach(x => x.dispose()); this.fg = null; }
    this.dn = []; this.up = [];
    if (this.safe > 1) { if (this.mirror.rt) { this.mirror.rt.dispose(); this.mirror.rt = null; } U.uMir.value = BLANK; U.uMirK.value = 0; this.guard?.soon(); return; }
    this.rt = new T.WebGLRenderTarget(W, H, { ...o, samples: this.samples }); this.dn = []; this.up = []; if (this.ao) this.ao.forEach(x => x.dispose()); this.ao = [0, 1].map(() => new T.WebGLRenderTarget(Math.max(2, W >> 1), Math.max(2, H >> 1), { ...o, depthBuffer: false })); this.F.uPx.value.set(1 / W, 1 / H);
    if (this.fg) this.fg.forEach(x => x.dispose()); const fd = this.q > 1 ? 2 : 3; this.fg = [0, 1].map(() => new T.WebGLRenderTarget(Math.max(2, W / fd | 0), Math.max(2, H / fd | 0), { ...o, depthBuffer: false })); this.mirror.size(W * (this.q > 1 ? .5 : .4), H * (this.q > 1 ? .5 : .4));
    if (this.guard) this.guard.soon(); let a = W >> 2, b = H >> 2; for (let i = 0; i < 5 && Math.min(a, b) > 3; i++) { this.dn.push(new T.WebGLRenderTarget(a, b, { ...o, depthBuffer: false })); if (i) this.up.push(new T.WebGLRenderTarget(this.dn[i - 1].width, this.dn[i - 1].height, { ...o, depthBuffer: false })); a >>= 1; b >>= 1; }
  }
  // keep the frame rate: js/pace.js picks a gear, this makes the picture match it. True when it changed
  govern(dt) { if (!this.pace.tick(dt)) return false; this.gear(this.pace.gear); return true; }
  gear(n) { this.pace.gear = n; [this.scale, this.ease] = GEARS[this.pace.gear]; this.samples = this.ease > 1 || this.safe ? 0 : [0, 2, 4][this.q]; this.F.uShp.value = this.ease > 1 ? .5 : .35; this.r.shadowMap.autoUpdate = this.ease < 2; if (this.safe > 1) this.size(true); else this.targets(); }
  // a plainer way to draw, for a screen that loses the full one (js/guard.js decides)
  safeTo(k) { this.safe = Math.max(this.compatible || !this.hdr ? 2 : 0, Math.min(3, k | 0)); k = this.safe; this.samples = 0; const r = this.r; r.toneMapping = k > 1 ? T.ACESFilmicToneMapping : T.NoToneMapping; this.size(true); if (k > 2) this.guard?.paint(); }
  skyMid() { return SKY.uMid.value; }
  // a burst of real light. The nearest or strongest one wins the lamp
  pop(x, y, z, c, power, range, fall) { const f = this.flash, d = this.cam.position; const near = Math.hypot(x - d.x, z - d.z), k = power * Math.min(1, .25 + near * .1) / (1 + ((x - d.x) ** 2 + (z - d.z) ** 2) * .004); if (!(k < 1e4) || f.intensity > k * 1.2) return; f.position.set(x, y, z); f.color.set(c); f.intensity = k; f.distance = range; this.fall = fall; }
  // ripples in the air after a blast: a place in the world, how far it spreads
  bang(x, y, z, r) { const l = this.wl || (this.wl = []); if (l.length > 2) l.shift(); l.push({ p: new T.Vector3(x, y, z), r, t: U.uTime.value }); }
  waves() { const l = this.wl || [], v = this._v || (this._v = new T.Vector3()); for (let i = 0; i < 3; i++) { const w = this.F.uW.value[i], b = l[i]; w.w = 0; if (!b) continue; const k = (U.uTime.value - b.t) / .42; if (k >= 1 || k < 0) { b.dead = 1; continue; } const d = b.p.distanceTo(this.cam.position); v.copy(b.p).project(this.cam); if (v.z > 1) continue; const f = 1 / Math.tan(this.cam.fov * Math.PI / 360) / Math.max(1.5, d) / 2; w.set(v.x * .5 + .5, v.y * .5 + .5, b.r * 2.2 * Math.sqrt(k) * f, .045 * (1 - k) * Math.min(1, b.r * 4 / d)); } if (l.some(b => b.dead)) this.wl = l.filter(b => !b.dead); }
  occlude() {
    if (!this.q || this.safe || this.ease >= 1) { this.F.ao.value = BLANK; return; } const t = Math.tan(this.cam.fov * Math.PI / 360), u = this.mAO.uniforms; u.t.value = this.rt.texture; u.px.value.set(1 / this.rt.width, 1 / this.rt.height); u.uTan.value.set(t * this.cam.aspect, t); this.draw(this.mAO, this.ao[0]);
    this.mAB.uniforms.t.value = this.ao[0].texture; this.mAB.uniforms.px.value.set(1 / this.ao[0].width, 1 / this.ao[0].height); this.draw(this.mAB, this.ao[1]); this.F.ao.value = this.ao[1].texture;
  }
  // light that hangs in the air
  mist() {
    const M = this.M, on = this.q && !this.safe && this.ease < 2 && M.uMist.value.x > 0 && U.uShK.value; this.F.uFogOn.value = on ? 1 : 0; if (!on) { this.F.fog.value = BLANK; return; } const t = Math.tan(this.cam.fov * Math.PI / 360);
    M.t.value = this.rt.texture; M.uTan.value.set(t * this.cam.aspect, t); M.uCam.value = this.cam.matrixWorld; this.draw(this.mMist, this.fg[0]); const u = this.mSoft.uniforms; u.t.value = this.fg[0].texture; u.px.value.set(1 / this.fg[0].width, 1 / this.fg[0].height); this.draw(this.mSoft, this.fg[1]); this.F.fog.value = this.fg[1].texture;
  }
  // what still water shows. The water line is the lake, or the ground you stand on for puddles
  reflect(focus) {
    if (!this.q || this.safe || this.ease || !(U.uWet.value || this.waterY !== null)) { U.uMirK.value = 0; U.uMir.value = BLANK; return; }
    const y = this.waterY !== null ? this.waterY : focus.y; U.uMirY.value = this.waterY !== null || Math.abs(y - U.uMirY.value) > 1.2 ? y : U.uMirY.value + (y - U.uMirY.value) * .08;
    const m = this.mirror; if (this.q > 1 || !(m.n++ % 2) || U.uMir.value === BLANK) m.draw(this.r, this.scene, this.cam, U.uMirY.value); else U.uMirK.value = 1;
  }
  draw(m, dst) { this.quad.material = m; this.r.setRenderTarget(dst); this.r.render(this.qs, this.qc); }
  // the light for a place. L: see LOOKS in world.js
  light(L) {
    U.uSun.value.set(...L.sun).normalize(); U.uSunCol.value.set(L.sunCol); this.sun.color.set(L.sunCol); this.sunI = this.sun.intensity = L.sunI; this.hemi.color.set(L.hemi[0]); this.hemi.groundColor.set(L.hemi[1]); this.hemi.intensity = L.hemi[2];
    U.uFog.value.set(L.fog[0]); U.uFogSun.value.set(L.fog[1]); U.uFogK.value.set(L.fog[2], L.fog[3], L.fog[4] || 0); U.uRim.value.set(L.rim);
    SKY.uTop.value.set(L.sky[0]); SKY.uMid.value.set(L.sky[1]); SKY.uLow.value.set(L.sky[2]); SKY.uCloud.value.set(L.cloud[0]); SKY.uCl.value = L.cloud[1]; SKY.uStars.value = L.stars; SKY.uSunK.value = L.sunK === undefined ? 1 : L.sunK; SKY.uSunR.value = 0; { const a = L.aurora; SKY.uAur.value.set(0, 0, 0, 0); if (a) { const k = new T.Color(a[0]); SKY.uAur.value.set(k.r, k.g, k.b, a[2]); SKY.uAur2.value.set(a[1]); } }
    this.F.uE.value = L.exp || 1; this.F.uSat.value = L.sat || 1.08; this.F.uGain.value.set(L.gain || '#ffffff'); this.F.uLift.value.set(L.lift || '#000000'); this.F.uBl.value = L.bloom || .5; const q = L.cap || ['#ffffff', 0], k = new T.Color(q[0]); U.uCap.value.set(k.r, k.g, k.b, q[1]); U.uRust.value = L.rust || 0; U.uCS.value = L.shade || 0; U.uWet.value = L.wet || 0; { const m = L.mist || [.02, .5, 0, .5, '#ffffff'], c = new T.Color(L.fog[0]).multiplyScalar(.35 * (m[5] === undefined ? 1 : m[5])); this.M.uMist.value.set(m[0], m[1], m[2], m[3]); this.M.uC.value.set(m[4]); this.M.uAmb.value.copy(c); }
    SKY.uMoon.value = L.moon || 0; SKY.uClock.value = L.clock || 0; SKY.uFlk.value = 0; SKY.uRidge.value.set(...(L.ridge || [0, 0, 0])); SKY.uRc.value.set(L.ridgeCol || L.fog[0]);
    if (this.hdr && this.safe < 3) this.bake(); else this.scene.environment = null;
  }
  bake() { const hs = SKY.uHs.value, k = SKY.uSunK.value; SKY.uHs.value = 0; SKY.uSunK.value = Math.min(k, .5); this.skyScene.add(this.sky); const e = this.pm.fromScene(this.skyScene, .03, .1, 50); this.scene.add(this.sky); if (this.env) this.env.dispose(); this.env = e; this.scene.environment = e.texture; SKY.uHs.value = hs; SKY.uSunK.value = k; }
  render(focus) {
    if (this.lost || !this.size()) return false; if (this.safe > 2) this.guard?.paint(); const r = this.r, s = this.sun, sh = s.shadow, R = 34; r.info.reset(); if (this.ease > 1) r.shadowMap.needsUpdate = this.odd = !this.odd;
    // the shadow map follows you, one whole texel at a time so edges do not crawl
    const st = R * 2 / sh.mapSize.x * 4, fx = Math.round(focus.x / st) * st, fz = Math.round(focus.z / st) * st; s.target.position.set(fx, focus.y, fz); s.position.copy(U.uSun.value).multiplyScalar(90).add(s.target.position); s.target.updateMatrixWorld();
    const c = sh.camera; if (c.right !== R) { c.left = c.bottom = -R; c.right = c.top = R; c.near = 10; c.far = 190; c.updateProjectionMatrix(); sh.bias = -.0006; sh.normalBias = .05; sh.radius = 2.2; }
    U.uShM.value = sh.map && sh.map.depthTexture || null; U.uShK.value = U.uShM.value ? 1 : 0; U.uShT.value = sh.matrix;
    this.cam.updateMatrixWorld(); this.reflect(focus); U.uDA.value = this.safe > 1 ? 0 : 1; r.setClearColor(0, 0); if (this.safe > 1) { r.setRenderTarget(null); r.clear(); r.render(this.scene, this.cam); return true; } r.setRenderTarget(this.rt); r.clear(); r.render(this.scene, this.cam); this.occlude(); this.mist();
    this.mBright.uniforms.t.value = this.rt.texture; this.mBright.uniforms.px.value.set(1 / this.rt.width, 1 / this.rt.height); this.draw(this.mBright, this.dn[0]);
    for (let i = 1; i < this.dn.length; i++) { this.mDown.uniforms.t.value = this.dn[i - 1].texture; this.mDown.uniforms.px.value.set(1 / this.dn[i - 1].width, 1 / this.dn[i - 1].height); this.draw(this.mDown, this.dn[i]); }
    let last = this.dn[this.dn.length - 1]; for (let i = this.dn.length - 2; i >= 0; i--) { const u = this.mUp.uniforms; u.t.value = last.texture; u.b.value = this.dn[i].texture; u.px.value.set(1 / last.width, 1 / last.height); this.draw(this.mUp, this.up[i]); last = this.up[i]; }
    const p = this._v || (this._v = new T.Vector3()); p.copy(this.cam.position).addScaledVector(U.uSun.value, 100).project(this.cam); const on = p.z < 1 && SKY.uSunK.value > .2 ? clamp(1.35 - Math.max(Math.abs(p.x), Math.abs(p.y))) : 0; this.F.uSp.value.set(p.x * .5 + .5, p.y * .5 + .5, on * (this.q ? 1 : 0));
    this.waves(); this.F.t.value = this.rt.texture; this.F.b.value = last.texture; this.draw(this.mFin, null); return true;
  }
}
function noiseTex() {
  // tiling cloud noise at three scales, one per channel
  const n = 256, d = new Uint8Array(n * n * 4), per = (x, y, f, s) => { let v = 0, a = .5, t = 0; for (let o = 0; o < 4; o++) { const X = x * f, Y = y * f, wrap = (i, j) => noise(((i % f) + f) % f, ((j % f) + f) % f, s + o), xi = Math.floor(X), yi = Math.floor(Y), p = X - xi, q = Y - yi, u = p * p * (3 - 2 * p), w = q * q * (3 - 2 * q); v += a * ((wrap(xi, yi) * (1 - u) + wrap(xi + 1, yi) * u) * (1 - w) + (wrap(xi, yi + 1) * (1 - u) + wrap(xi + 1, yi + 1) * u) * w); t += a; a *= .55; f *= 2; } return v / t; };
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const k = (j * n + i) * 4, x = i / n, y = j / n, c = v => clamp((v - .5) * 1.7 + .5) * 255; d[k] = c(per(x, y, 4, 1)); d[k + 1] = c(per(x, y, 8, 21)); d[k + 2] = c(per(x, y, 24, 41)); d[k + 3] = 255; }
  const t = new T.DataTexture(d, n, n); t.wrapS = t.wrapT = T.RepeatWrapping; t.minFilter = T.LinearMipmapLinearFilter; t.magFilter = T.LinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; return t;
}
export { T, fbm };
