// What drifts past in each place: pollen, dust, snow, fireflies, embers, void motes. One draw, and the graphics chip moves all of it.
// The flecks live in a box that follows you and wraps round, so it costs the same everywhere.
import { T, U, CLOUDS } from './gfx.js';
import { rng } from './math.js';
// n how many, box [wide, high], s size, v the way they drift, sway, glow (its own light), c colours, look 0 soft 1 flake 2 spark 3 blinking 4 shard
const KIND = {
  pollen: { n: 420, box: [26, 9], s: .03, v: [.35, .05, .15], sway: .5, glow: 0, c: ['#fff0c0', '#ffffff'], look: 0 },
  dust: { n: 620, box: [30, 8], s: .035, v: [2.6, .1, .7], sway: .5, glow: 0, c: ['#ffc890', '#d89a60'], look: 0 },
  snow: { n: 1700, box: [30, 13], s: .042, v: [.5, -1.15, .3], sway: .6, glow: .25, c: ['#ffffff', '#cfe0ff'], look: 1 },
  firefly: { n: 260, box: [34, 4.5], s: .055, v: [.12, .02, .1], sway: 1.3, glow: 3.2, c: ['#d8ff5a', '#ffd860'], look: 3 },
  ember: { n: 420, box: [30, 11], s: .04, v: [.7, .85, .25], sway: .9, glow: 3, c: ['#ff7a2a', '#ffc04a'], look: 2 },
  mote: { n: 520, box: [34, 12], s: .06, v: [.1, .28, .06], sway: .5, glow: 1.7, c: ['#8a6aff', '#5ae0ff'], look: 4 },
};
export class Air {
  constructor(W, kind, q) {
    const k = KIND[kind], n = Math.round(k.n * [.4, .7, 1][q]), g = W.keep(new T.InstancedBufferGeometry()), b = new T.PlaneGeometry(1, 1), O = new Float32Array(n * 4), R = rng(77); g.index = b.index; g.setAttribute('position', b.attributes.position); g.setAttribute('uv', b.attributes.uv); for (let i = 0; i < n * 4; i++) O[i] = R(); g.setAttribute('iO', new T.InstancedBufferAttribute(O, 4)); g.instanceCount = n;
    const m = W.keep(new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.CustomBlending, blendSrc: 201, blendDst: 205, defines: { LOOK: k.look }, uniforms: { ...U, uB: { value: new T.Vector3(k.box[0], k.box[1], k.box[0]) }, uV: { value: new T.Vector3(...k.v) }, uS: { value: k.s }, uSw: { value: k.sway }, uG: { value: k.glow }, c0: { value: new T.Color(k.c[0]) }, c1: { value: new T.Color(k.c[1]) } },
      vertexShader: `attribute vec4 iO; uniform vec3 uB,uV,c0,c1,uSun,uSunCol; uniform float uS,uSw,uG,uTime; uniform sampler2D uNoise; uniform mat4 uShX; precision highp sampler2DShadow; uniform sampler2DShadow uShM; uniform vec4 uHole; varying vec2 v; varying vec4 k; varying float sp; ${CLOUDS}
        void main(){ v=uv*2.-1.; float r=iO.w; vec3 p=iO.xyz*uB+uV*uTime*(.6+.8*r); p+=uSw*vec3(sin(uTime*.7+r*40.),.35*sin(uTime*.9+r*70.),cos(uTime*.6+r*55.)); p.y+=uHole.w*uTime*2.5; vec3 c=cameraPosition+vec3(0.,uB.y*.2,0.); p=c+mod(p-c,uB)-uB*.5;
          vec3 d=p-c; float edge=smoothstep(.5,.4,max(max(abs(d.x)/uB.x,abs(d.y)/uB.y),abs(d.z)/uB.z)); vec4 q=viewMatrix*vec4(p,1.); float z=-q.z; edge*=smoothstep(.35,1.4,z);
          vec4 sc=uShX*vec4(p,1.); float sh=1.; if(sc.x>0.&&sc.x<1.&&sc.y>0.&&sc.y<1.&&sc.z<1.) sh=texture(uShM,vec3(sc.xy,sc.z-.001)); sh*=shade(p);
          float mu=max(0.,dot(normalize(p-cameraPosition),uSun)); vec3 l=uSunCol*sh*(.25+1.1*pow(mu,4.)+2.*pow(mu,20.))+.12; vec3 col=mix(c0,c1,fract(r*17.)); sp=r; float a=1.;
          #if LOOK==3
            a=pow(max(0.,sin(uTime*(.8+r)+r*90.)),3.);
          #elif LOOK==2
            a=.5+.5*sin(uTime*(5.+r*6.)+r*60.);
          #endif
          k=vec4(col*(l+uG*a),edge*a); float s=uS*(.5+r); s=max(s,z*.0016); k.a*=min(1.,uS*(.5+r)/s); float an=uTime*(r-.5)*2.+r*9.; vec2 o=position.xy*s*2.;
          #if LOOK==2
            o*=vec2(.6,1.5);
          #endif
          o=mat2(cos(an),-sin(an),sin(an),cos(an))*o; q.xy+=o; gl_Position=k.a<.01?vec4(2.,2.,2.,1.):projectionMatrix*q; }`,
      fragmentShader: `varying vec2 v; varying vec4 k; varying float sp; void main(){ float l=length(v),a;
          #if LOOK==4
            float f=abs(v.x)*1.6+abs(v.y); a=smoothstep(1.,.86,f)*(.35+.65*smoothstep(.5,1.,f)); 
          #elif LOOK==1
            a=smoothstep(1.,.25,l)*.85;
          #elif LOOK==3
            a=exp(-l*l*22.)*1.6+exp(-l*3.2)*.35*smoothstep(1.,.6,l);
          #else
            a=smoothstep(1.,.1,l);
          #endif
          a*=k.a; if(a<.004) discard; gl_FragColor=vec4(k.rgb*a,${k.glow > 1 ? '0.' : 'a*.8'}); }` }));
    const mesh = this.m = new T.Mesh(g, m); mesh.frustumCulled = false; mesh.renderOrder = 4; W.g.add(mesh);
  }
}
