// Extra looks at the scene that go into the final picture: the mirror (still water really shows what stands over it)
// and the mist (light that hangs in the air, cut by the real shadows of trees, towers and ducks).
// Both are the first things js/pace.js drops on a slow phone.
import * as T from '../lib/three.min.js';

// Water that moves the light: thin bright lines that slide over each other. Shared by the ground, props, people and water
export const CAUS = `float caus(vec2 p,float t){ vec2 w=(texture2D(uNoise,p*.045+t*.006).rg-.5)*1.3; p+=w; float a=texture2D(uNoise,p*.105+vec2(t*.014,t*.009)).g,b=texture2D(uNoise,p.yx*.12-vec2(t*.011,-t*.013)+.37).g,c=texture2D(uNoise,p*.21+vec2(-t*.02,t*.012)).r; float l=pow(1.-min(1.,abs(a-b)*4.2),5.),m=pow(1.-min(1.,abs(b-c)*4.2),6.); return l*.95+m*.6+l*m*1.5; }`;

export class Mirror {
  constructor(U, blank) { this.U = U; this.blank = blank; U.uMir.value = blank; this.cam = new T.PerspectiveCamera(); this.cam.rotation.order = 'YXZ'; this.rt = null; this.n = 0; this.m = new T.Matrix4(); this.pl = new T.Vector4(); this.q = new T.Vector4(); this.v = new T.Vector3(); }
  size(w, h) { const a = Math.max(2, w | 0), b = Math.max(2, h | 0); if (this.rt && this.rt.width === a && this.rt.height === b) return; if (this.rt) this.rt.dispose(); this.rt = new T.WebGLRenderTarget(a, b, { type: T.HalfFloatType, minFilter: T.LinearFilter, magFilter: T.LinearFilter, generateMipmaps: false }); this.n = 0; this.U.uMir.value = this.blank; }
  // draw the world as seen from under the water line y. Things on layer 1 (grass, dust, your own gun) stay out of it
  draw(r, scene, eye, y) {
    const c = this.cam, U = this.U, e = eye.position; if (e.y < y + .3) { U.uMirK.value = 0; return; }
    c.fov = eye.fov; c.aspect = eye.aspect; c.near = eye.near; c.far = 160; c.position.set(e.x, 2 * y - e.y, e.z); c.rotation.set(-eye.rotation.x, eye.rotation.y, -eye.rotation.z); c.updateProjectionMatrix(); c.updateMatrixWorld();
    // bend the near plane onto the water, so nothing below it gets in the way
    const V = c.matrixWorldInverse, p = this.pl.set(0, 1, 0, -(y + .02)); const n = this.v.set(0, 1, 0).transformDirection(V), o = new T.Vector3(0, y + .02, 0).applyMatrix4(V); p.set(n.x, n.y, n.z, -o.dot(n));
    const P = c.projectionMatrix, E = P.elements, q = this.q; q.set((Math.sign(p.x) + E[8]) / E[0], (Math.sign(p.y) + E[9]) / E[5], -1, (1 + E[10]) / E[14]); p.multiplyScalar(2 / p.dot(q)); E[2] = p.x; E[6] = p.y; E[10] = p.z + 1; E[14] = p.w; c.projectionMatrixInverse.copy(P).invert();
    const s = r.shadowMap.autoUpdate, k = r.shadowMap.needsUpdate; r.shadowMap.autoUpdate = false; r.shadowMap.needsUpdate = false; U.uMirK.value = 0; U.uMir.value = this.blank; r.setRenderTarget(this.rt); // never read the picture while it is being drawn: phones refuse
    r.clear(); r.render(scene, c); r.shadowMap.autoUpdate = s; r.shadowMap.needsUpdate = k;
    U.uMirT.value.multiplyMatrices(P, V); U.uMir.value = this.rt.texture; U.uMirK.value = 1;
  }
}

// Mist: walk along each line of sight, and at each step ask how thick the air is and whether the sun reaches it
export const MIST = `uniform sampler2D t,uNoise; uniform vec2 uTan; uniform mat4 uCam,uShT; uniform highp sampler2DShadow uShM; uniform float uTime; uniform vec3 uSun,uSunCol,uC,uAmb; uniform vec4 uMist; // thick, how fast it thins with height, floor height, light
  float dens(vec3 p){ float h=max(0.,p.y-uMist.z); float n=texture2D(uNoise,p.xz*.017+vec2(uTime*.006,uTime*.0035)).r*.65+texture2D(uNoise,p.zx*.046-uTime*.008+p.y*.05).g*.35; return uMist.x*(exp(-h*uMist.y)*(.1+1.9*smoothstep(.38,.72,n))+.16); }
  void main(){ float z=min(texture2D(t,v).a,46.); vec3 d=vec3((v*2.-1.)*uTan,-1.); float L=length(d); vec3 rd=(uCam*vec4(d/L,0.)).xyz,ro=uCam[3].xyz; float far=z*L; float jt=fract(52.9829189*fract(dot(floor(gl_FragCoord.xy),vec2(.06711056,.00583715))));
    float mu=dot(rd,uSun); float ph=.22+1.1*pow(max(0.,mu),6.)+2.2*pow(max(0.,mu),40.); vec3 s=vec3(0.); float T=1.,a=0.;
    for(int i=0;i<STEPS;i++){ float b=(float(i)+jt)/float(STEPS); b=far*b*(.45+.55*b); float dt=max(0.,b-a); a=b; vec3 p=ro+rd*b; float k=dens(p)*dt; vec4 c=uShT*vec4(p,1.); float l=1.; if(c.x>0.&&c.x<1.&&c.y>0.&&c.y<1.&&c.z<1.) l=texture(uShM,vec3(c.xy,c.z-.001)); float e=exp(-k); s+=T*(1.-e)*(uAmb+uSunCol*uMist.w*ph*l); T*=e; }
    gl_FragColor=vec4(s*uC,T); }`;
export const SOFTEN = `uniform sampler2D t; uniform vec2 px; void main(){ vec4 a=vec4(0.); for(int j=0;j<3;j++) for(int i=0;i<3;i++) a+=texture2D(t,v+(vec2(float(i),float(j))-1.)*px*1.33); gl_FragColor=a/9.; }`;

// Shadows that are crisp where a thing stands and soft far from it. Four looks ask if anything is in the way, three more how far off it is, eight draw the edge that wide
export const SHADOW = `float getShadow( sampler2DShadow shadowMap, vec2 shadowMapSize, float shadowIntensity, float shadowBias, float shadowRadius, vec4 shadowCoord ) {
  shadowCoord.xyz /= shadowCoord.w; shadowCoord.z += shadowBias; vec3 q=shadowCoord.xyz; if(q.x<0.||q.x>1.||q.y<0.||q.y>1.||q.z>1.) return 1.;
  vec2 px=1./shadowMapSize; float w=shadowMapSize.x/2048.; float phi=interleavedGradientNoise(gl_FragCoord.xy)*PI2; float n=0.; for(int i=0;i<4;i++) n+=1.-texture(shadowMap,vec3(q.xy+vogelDiskSample(i,4,phi)*px*9.*w,q.z-.0015)); if(n<=.001) return 1.; // nothing near: done after four looks
  float f=0.; for(int i=0;i<3;i++) f+=1.-texture(shadowMap,vec3(q.xy+vogelDiskSample(i,3,phi+1.)*px*7.*w,q.z-.02)); float r=mix(1.2,1.2+7.*w,f/3.); float s=0.; for(int i=0;i<8;i++) s+=texture(shadowMap,vec3(q.xy+vogelDiskSample(i,8,phi)*px*r,q.z-r*.00004)); s*=.125; vec2 e=min(q.xy,1.-q.xy); return mix(1.,s,shadowIntensity*smoothstep(0.,.04,min(e.x,e.y))); }`;
