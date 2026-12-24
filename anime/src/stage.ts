import * as THREE from "three";
import { hex, light } from "./shade.ts";

const FULL = /* glsl */ `out vec2 vUv;void main(){vec2 p=vec2(float((gl_VertexID<<1)&2),float(gl_VertexID&2));vUv=p;gl_Position=vec4(p*2.-1.,0.,1.);}`;
const pre = `precision highp float;precision highp int;in vec2 vUv;`;

type U = Record<string, THREE.IUniform>;
const pass = (frag: string, uniforms: U, outs = 1): THREE.RawShaderMaterial => new THREE.RawShaderMaterial({
  glslVersion: THREE.GLSL3,
  vertexShader: `precision highp float;precision highp int;${FULL}`,
  fragmentShader: `${pre}${Array.from({ length: outs }, (_, i) => `layout(location=${i}) out vec4 o${i};`).join("")}${frag}`,
  uniforms,
  depthTest: false,
  depthWrite: false,
  blending: THREE.NoBlending,
});

const INK = /* glsl */ `
uniform sampler2D uColor,uGeo,uGlow,uBgGeo;
uniform vec2 uSize;
uniform float uPx,uNear,uWide,uThin,uBoil,uSeed;
uniform vec3 uInk;
uniform float uInkMix;
uniform vec2 uSun2;
vec3 unocta(vec2 e){vec3 n=vec3(e,1.-abs(e.x)-abs(e.y));if(n.z<0.)n.xy=(1.-abs(n.yx))*vec2(n.x>=0.?1.:-1.,n.y>=0.?1.:-1.);return normalize(n);}
float h21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float vn(vec2 x){vec2 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);}
void main(){
  vec2 px=gl_FragCoord.xy;
  vec2 jig=(vec2(vn(px/uPx*.045+uSeed*7.3),vn(px/uPx*.045+31.7+uSeed*3.1))-.5)*uBoil*uPx;
  vec2 at=(px+jig)/uSize;
  vec4 g0=texture(uGeo,at);
  vec4 c0=texture(uColor,at);
  float bgz=texture(uBgGeo,at).z;if(bgz<=0.)bgz=1e6;
  float z0=g0.z<=0.?1e6:g0.z;
  vec3 n0=unocta(g0.xy);
  float w0=c0.a;
  float press=.82+.36*vn(px/uPx*.021+uSeed*1.7);
  float best=0.;vec3 ink=c0.rgb;float inkz=z0;
  float reach=clamp(uNear/min(z0,400.),.42,1.25);
  for(int ring=0;ring<2;ring++){
    float r=(ring==0?uWide:uThin)*.5*uPx*press;
    for(int i=0;i<10;i++){
      float a=6.2831853*(float(i)+(ring==0?0.:.5))/10.;
      vec2 d=vec2(cos(a),sin(a));
      float heavy=1.+.35*dot(d,uSun2);
      vec2 q=at+d*r*heavy*reach/uSize;
      vec4 g=texture(uGeo,q);
      if(g.z<=0.&&g0.z<=0.)continue;
      float z=g.z<=0.?1e6:g.z;
      float gap=.012*min(z,z0)+.02;
      vec4 c=texture(uColor,q);
      float reachq=clamp(uNear/min(z,400.),.42,1.25);
      if(ring==0){
        if(z<z0-gap&&floor(g.w/64.)!=floor(g0.w/64.)&&c.a>.01){
          float bz=texture(uBgGeo,q).z;if(bz>0.&&bz<z-.02)continue;
          float k=c.a;if(r*heavy*reachq*k>=0.&&k>best){best=min(1.,k);ink=c.rgb;inkz=z;}
        }
      }else{
        if(z<=1e5&&z0<=1e5){
          bool part=floor(g.w)!=floor(g0.w);
          bool mat=floor(g.w*64.)!=floor(g0.w*64.);
          float bend=dot(n0,unocta(g.xy));
          float k=0.;
          if(abs(z-z0)>gap*(1.6+3.*(1.-n0.z)))k=1.;
          else if(part)k=.95;
          else if(bend<.62)k=.85*smoothstep(.62,.45,bend);
          else if(mat)k=.6;
          k*=min(c.a,w0);
          if(k>best){best=k;ink=z<z0?c.rgb:c0.rgb;inkz=min(z,z0);}
        }
      }
    }
  }
  vec3 line=mix(ink*ink*.32,uInk,uInkMix);
  float cover=z0<bgz&&g0.z>0.?1.:0.;
  float drawn=inkz<bgz+.02?min(1.,best):0.;
  vec3 col=mix(c0.rgb,line,drawn);
  float al=max(cover,drawn);
  vec4 gl=texture(uGlow,at);
  o0=vec4(col*al,al);
  o1=vec4(gl.rgb*cover*(1.-drawn),al>0.?min(z0,inkz):0.);
}
`;

const RESOLVE = /* glsl */ `
uniform sampler2D uA,uB;uniform vec2 uTexel;uniform float uSs;
void main(){
  o0=texture(uA,vUv);
  vec4 b=texture(uB,vUv);
  float z=1e6;
  ivec2 at=ivec2(floor(vUv/uTexel-.5*(uSs-1.)));
  for(int i=0;i<4;i++){if(uSs<1.5&&i>0)break;float q=texelFetch(uB,at+ivec2(i&1,i>>1),0).a;if(q>0.)z=min(z,q);}
  o1=vec4(b.rgb,z>1e5?0.:z);
}
`;

const KUWA = /* glsl */ `
uniform sampler2D uA,uGeo;uniform vec2 uTexel;uniform float uRadius,uSharp;
bool crisp(vec2 o){return fract(textureLod(uGeo,clamp(vUv+o*uTexel,uTexel,1.-uTexel),0.).w)>.98;}
void main(){
  vec4 me=texture(uA,vUv);
  if(uRadius<.5||crisp(vec2(0.))&&crisp(vec2(2.,0.))&&crisp(vec2(-2.,0.))&&crisp(vec2(0.,2.))&&crisp(vec2(0.,-2.))){o0=me;return;}
  vec4 m[8];vec3 s[8];
  for(int k=0;k<8;k++){m[k]=vec4(0.);s[k]=vec3(0.);}
  float r=fract(textureLod(uGeo,vUv,0.).w)>.92?max(1.5,uRadius*.45):uRadius;int R=int(ceil(r));
  float zeta=2./r;float zc=.58;float sz=sin(zc);float eta=(zeta+cos(zc))/(sz*sz);
  for(int y=-R;y<=R;y++)for(int x=-R;x<=R;x++){
    vec2 v=vec2(x,y)/r;
    if(dot(v,v)>1.)continue;
    vec3 c=clamp(texture(uA,vUv+vec2(x,y)*uTexel).rgb,0.,1.);
    float sum=0.;float w[8];float z,vxx,vyy;
    vxx=zeta-eta*v.x*v.x;vyy=zeta-eta*v.y*v.y;
    z=max(0.,v.y+vxx);w[0]=z*z;sum+=w[0];
    z=max(0.,-v.x+vyy);w[2]=z*z;sum+=w[2];
    z=max(0.,-v.y+vxx);w[4]=z*z;sum+=w[4];
    z=max(0.,v.x+vyy);w[6]=z*z;sum+=w[6];
    v=.70710678*vec2(v.x-v.y,v.x+v.y);
    vxx=zeta-eta*v.x*v.x;vyy=zeta-eta*v.y*v.y;
    z=max(0.,v.y+vxx);w[1]=z*z;sum+=w[1];
    z=max(0.,-v.x+vyy);w[3]=z*z;sum+=w[3];
    z=max(0.,-v.y+vxx);w[5]=z*z;sum+=w[5];
    z=max(0.,v.x+vyy);w[7]=z*z;sum+=w[7];
    float g=exp(-3.125*dot(v,v))/max(sum,1e-5);
    for(int k=0;k<8;k++){float wk=w[k]*g;m[k]+=vec4(c*wk,wk);s[k]+=c*c*wk;}
  }
  vec4 o=vec4(0.);
  for(int k=0;k<8;k++){
    m[k].rgb/=max(m[k].w,1e-5);
    s[k]=abs(s[k]/max(m[k].w,1e-5)-m[k].rgb*m[k].rgb);
    float e=s[k].r+s[k].g+s[k].b;
    float w=1./(1.+pow(1000.*uSharp*e,4.));
    o+=vec4(m[k].rgb*w,w);
  }
  o0=vec4(o.rgb/max(o.w,1e-5),me.a);
}
`;

const STREAK = /* glsl */ `
uniform sampler2D uA;uniform vec2 uDir;uniform vec3 uRadial;uniform float uSeed;
float h21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
void main(){
  vec4 me=texture(uA,vUv);
  vec2 d=uDir+(vUv-uRadial.xy)*uRadial.z;
  if(dot(d,d)<1e-9){o0=me;return;}
  vec4 s=vec4(0.);float w=0.;
  float j=h21(gl_FragCoord.xy*.37+uSeed)-.5;
  for(int i=0;i<24;i++){float t=(float(i)+.5+j)/24.-.5;s+=texture(uA,vUv+d*t);w+=1.;}
  o0=s/w;
}
`;

const BLUR = /* glsl */ `
uniform sampler2D uA;uniform vec2 uStep;uniform float uSigma;
void main(){
  vec4 s=vec4(0.);float w=0.;
  float n=ceil(uSigma*2.4);
  float k=max(1.,n/14.);
  for(float i=-14.;i<=14.;i++){float x=i*k;if(abs(x)>n)continue;float g=exp(-x*x/(2.*uSigma*uSigma));s+=texture(uA,vUv+uStep*x)*g;w+=g;}
  o0=s/w;
}
`;

const COMP = /* glsl */ `
uniform sampler2D uBg,uBgSoft,uBgGeo,uBgGlow,uCel,uCelB,uFx,uCelSoft;
uniform vec3 uCast;uniform vec3 uFocus;uniform float uCelBlur,uCastOn;
uniform vec2 uTexel;uniform float uBgLine;uniform vec3 uInk;
void main(){
  vec4 g=texture(uBgGeo,vUv);
  float z=g.z<=0.?1e5:g.z;
  float coc=clamp(uFocus.z*smoothstep(uFocus.x,uFocus.y,z),0.,1.);
  vec4 a=texture(uBg,vUv),s=texture(uBgSoft,vUv);
  vec4 b=mix(a,s,coc);
  vec3 c=b.rgb*mix(uCast,vec3(1.),mix(1.,b.a,uCastOn));
  if(uBgLine>0.){
    float e=0.;
    for(int i=0;i<4;i++){vec2 o=(i<2?vec2(i*2-1,0):vec2(0,i*2-5))*uTexel*.75;vec4 q=texture(uBgGeo,vUv+o);
      if(q.z<=0.&&g.z<=0.)continue;
      float zq=q.z<=0.?1e5:q.z;
      float w=texture(uBgGlow,vUv+o).a;
      if(abs(zq-z)>.02*min(z,zq)+.05||floor(q.w)!=floor(g.w))e=max(e,w);
      else if(dot(q.xy-g.xy,q.xy-g.xy)>.18)e=max(e,w*.7);}
    c=mix(c,mix(c*c*.5,uInk,.4),e*uBgLine*(1.-coc));
  }
  vec4 k=mix(texture(uCel,vUv),texture(uCelSoft,vUv),step(.01,uCelBlur));
  vec4 kb=texture(uCelB,vUv);
  c=c*(1.-k.a)+k.rgb;
  vec4 f=texture(uFx,vUv);
  c=c*(1.-clamp(f.a,0.,1.))+f.rgb;
  vec3 gl=texture(uBgGlow,vUv).rgb*(1.-k.a)*(1.-.0*coc)+kb.rgb;
  gl=gl*(1.-clamp(f.a,0.,1.))+max(f.rgb-vec3(f.a),0.);
  o0=vec4(c,1.);
  o1=vec4(gl,1.);
}
`;

const DOWN = /* glsl */ `
uniform sampler2D uA;uniform vec2 uTexel;
void main(){
  vec4 s=texture(uA,vUv)*4.;
  s+=texture(uA,vUv+uTexel*vec2(-1,-1));s+=texture(uA,vUv+uTexel*vec2(1,-1));
  s+=texture(uA,vUv+uTexel*vec2(-1,1));s+=texture(uA,vUv+uTexel*vec2(1,1));
  o0=s/8.;
}
`;
const UP = /* glsl */ `
uniform sampler2D uA,uB;uniform vec2 uTexel;uniform float uK;
void main(){
  vec4 s=vec4(0.);
  s+=texture(uA,vUv+uTexel*vec2(-2,0));s+=texture(uA,vUv+uTexel*vec2(2,0));
  s+=texture(uA,vUv+uTexel*vec2(0,2));s+=texture(uA,vUv+uTexel*vec2(0,-2));
  s+=2.*texture(uA,vUv+uTexel*vec2(-1,1));s+=2.*texture(uA,vUv+uTexel*vec2(1,1));
  s+=2.*texture(uA,vUv+uTexel*vec2(-1,-1));s+=2.*texture(uA,vUv+uTexel*vec2(1,-1));
  o0=texture(uB,vUv)+s/12.*uK;
}
`;

const FINAL = /* glsl */ `
uniform sampler2D uA,uBloom,uSoft,uOver,uFilm;
uniform float uBloomK,uDiff,uSat,uGamma,uVig,uGrain,uImpact,uFade,uOverOn,uAspect,uCa,uContrast;
uniform vec2 uFrame;
uniform vec3 uGain,uLift,uFadeColor,uImpactA,uImpactB;
uniform vec4 uPara1,uPara2;
uniform vec4 uParaDir;
uniform vec2 uShift;uniform float uZoom,uRoll;
vec3 scr(vec3 a,vec3 b){return 1.-(1.-min(a,1.))*(1.-min(b,1.));}
void main(){
  vec2 p=vUv-.5;
  float cr=cos(uRoll),sr=sin(uRoll);
  p.x*=uAspect;p=mat2(cr,-sr,sr,cr)*p;p.x/=uAspect;
  vec2 uv=p/uZoom+.5+uShift;
  vec3 c;
  if(uCa>0.){vec2 d=(uv-.5)*uCa;c=vec3(texture(uA,uv+d).r,texture(uA,uv).g,texture(uA,uv-d).b);}
  else c=texture(uA,uv).rgb;
  vec3 bl=texture(uBloom,uv).rgb,so=texture(uSoft,uv).rgb;
  if(uImpact>0.){
    float l=dot(c,vec3(.299,.587,.114));
    float e=smoothstep(.42,.46,l);
    c=mix(uImpactB,uImpactA,e);
    c=mix(texture(uA,uv).rgb,c,uImpact);
    bl*=1.-uImpact;so=mix(so,c,uImpact);
  }
  c=mix(c,scr(c,so*so),uDiff);
  c+=bl*uBloomK;
  vec2 q=vUv-.5;
  float t=dot(q,uParaDir.xy);
  c=scr(c,uPara1.rgb*uPara1.a*smoothstep(uParaDir.z,uParaDir.z+.7,t));
  c*=mix(vec3(1.),uPara2.rgb,uPara2.a*smoothstep(uParaDir.w,uParaDir.w+.7,-t));
  c=c*uGain+uLift*(1.-c);
  float l=dot(c,vec3(.299,.587,.114));
  c=mix(vec3(l),c,uSat);
  c=pow(max(c,0.),vec3(uGamma));
  c=mix(c,c*c*(3.-2.*c),uContrast);
  float v=dot(q*vec2(1.05,1.),q*vec2(1.05,1.));
  c*=1.-uVig*smoothstep(.12,.52,v);
  float g=texelFetch(uFilm,(ivec2(gl_FragCoord.xy)+ivec2(uFrame))&511,0).r-.5;
  float m=clamp(dot(c,vec3(.299,.587,.114)),0.,1.);
  c+=g*uGrain*(.45+2.2*m*(1.-m));
  c=mix(c,uFadeColor,uFade);
  if(uOverOn>.5){vec4 o=texture(uOver,vec2(vUv.x,vUv.y));c=c*(1.-o.a)+o.rgb;}
  o0=vec4(c,1.);
}
`;

const COPY = `uniform sampler2D uA;void main(){o0=texture(uA,vUv);}`;

export interface Look {
  bloom: number;
  diff: number;
  sat: number;
  gamma: number;
  contrast: number;
  vig: number;
  grain: number;
  gain: number;
  lift: number;
  para1: [number, number];
  para2: [number, number];
  paraDir: [number, number, number, number];
  cast: number;
  castOn: number;
  ink: number;
  inkMix: number;
  wide: number;
  thin: number;
  near: number;
  boil: number;
  kuwa: number;
  bgLine: number;
  bgBlur: number;
  focus: [number, number, number];
  celBlur: number;
  streak: [number, number];
  radial: [number, number, number];
  impact: number;
  impactA: number;
  impactB: number;
  fade: number;
  fadeColor: number;
  ca: number;
  shake: [number, number];
  zoom: number;
  roll: number;
}

export const LOOK: Look = {
  bloom: 0.55, diff: 0.28, sat: 1.06, gamma: 1, contrast: 0.12, vig: 0.32, grain: 0.04, gain: 0xffffff, lift: 0x000000,
  para1: [0xffd9a0, 0.0], para2: [0x8090c0, 0.0], paraDir: [0.6, 0.8, -0.1, -0.1],
  cast: 0x6f6a92, castOn: 1, ink: 0x1c1424, inkMix: 0.55, wide: 3.1, thin: 1.7, near: 9, boil: 0.55, kuwa: 4, bgLine: 0.0,
  bgBlur: 0, focus: [0, 0.01, 1], celBlur: 0, streak: [0, 0], radial: [0.5, 0.5, 0], impact: 0, impactA: 0xffffff, impactB: 0x000000,
  fade: 0, fadeColor: 0x000000, ca: 0, shake: [0, 0], zoom: 1, roll: 0,
};

const rt = (w: number, h: number, o: { count?: number; types?: THREE.TextureDataType[]; depth?: boolean; linear?: boolean } = {}): THREE.WebGLRenderTarget => {
  const t = new THREE.WebGLRenderTarget(w, h, { count: o.count ?? 1, type: THREE.HalfFloatType, format: THREE.RGBAFormat, depthBuffer: o.depth ?? false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, generateMipmaps: false });
  t.textures.forEach((x, i) => {
    x.type = o.types?.[i] ?? THREE.HalfFloatType;
    x.colorSpace = THREE.NoColorSpace;
    const f = x.type === THREE.FloatType || o.linear === false ? THREE.NearestFilter : THREE.LinearFilter;
    x.minFilter = f;
    x.magFilter = f;
  });
  return t;
};

const filmGrain = (n = 512): THREE.DataTexture => {
  let a = 90210;
  const next = (): number => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  const raw = Float32Array.from({ length: n * n }, () => Math.sqrt(-2 * Math.log(1 - next())) * Math.cos(2 * Math.PI * next()));
  const at = (x: number, y: number): number => raw[((y + n) % n) * n + ((x + n) % n)]!;
  const out = new Uint8Array(n * n);
  for (let y = 0; y < n; y++)
    for (let x = 0; x < n; x++) {
      const near = at(x - 1, y) + at(x + 1, y) + at(x, y - 1) + at(x, y + 1);
      const far = at(x - 1, y - 1) + at(x + 1, y - 1) + at(x - 1, y + 1) + at(x + 1, y + 1);
      out[y * n + x] = Math.max(0, Math.min(255, Math.round(127.5 + 32 * ((at(x, y) + near * 0.45 + far * 0.2) / Math.sqrt(1 + 4 * 0.45 ** 2 + 4 * 0.2 ** 2)))));
    }
  const t = new THREE.DataTexture(out, n, n, THREE.RedFormat, THREE.UnsignedByteType);
  t.colorSpace = THREE.NoColorSpace;
  t.needsUpdate = true;
  return t;
};

export class Stage {
  readonly renderer: THREE.WebGLRenderer;
  readonly cel = new THREE.Scene();
  readonly bg = new THREE.Scene();
  readonly fx = new THREE.Scene();
  readonly camera = new THREE.PerspectiveCamera(35, 16 / 9, 0.05, 2000);
  readonly sunCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 400);
  look: Look = { ...LOOK };
  shadow = { center: new THREE.Vector3(), radius: 12 };
  readonly over: THREE.CanvasTexture;
  readonly overCanvas: HTMLCanvasElement;
  overOn = false;
  private readonly tri = new THREE.Mesh(new THREE.BufferGeometry());
  private readonly flat = new THREE.Scene();
  private readonly eye = new THREE.Camera();
  private readonly t: Record<string, THREE.WebGLRenderTarget> = {};
  private readonly p: Record<string, THREE.RawShaderMaterial> = {};
  private readonly chain: THREE.WebGLRenderTarget[] = [];
  private readonly soft: THREE.WebGLRenderTarget[] = [];
  private readonly depth: THREE.ShaderMaterial;
  seed = 0;

  readonly w: number;
  readonly h: number;
  readonly ss: number;

  constructor(canvas: HTMLCanvasElement, w: number, h: number, ss: number) {
    this.w = w;
    this.h = h;
    this.ss = ss;
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: false, alpha: false, preserveDrawingBuffer: true, powerPreference: "high-performance" });
    this.renderer.setPixelRatio(1);
    this.renderer.setSize(w, h, false);
    this.renderer.outputColorSpace = THREE.LinearSRGBColorSpace;
    this.renderer.toneMapping = THREE.NoToneMapping;
    this.renderer.autoClear = false;
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(new Float32Array(9), 3));
    this.tri.geometry = g;
    this.tri.frustumCulled = false;
    this.flat.add(this.tri);
    const F = THREE.FloatType, H = THREE.HalfFloatType, B = THREE.UnsignedByteType;
    const W = w * ss, Q = h * ss;
    const t = this.t;
    t.cel = rt(W, Q, { count: 3, types: [B, F, H], depth: true });
    t.ink = rt(W, Q, { count: 2, types: [B, H] });
    t.bg = rt(w, h, { count: 3, types: [H, F, H], depth: true });
    t.cel1 = rt(w, h, { count: 2, types: [B, H] });
    t.celSoft = rt(w, h, { types: [B] });
    t.celTmp = rt(w, h, { types: [B] });
    t.paint = rt(w, h);
    t.streak = rt(w, h);
    t.softA = rt(w >> 1, h >> 1);
    t.softB = rt(w >> 1, h >> 1);
    t.fx = rt(w, h);
    t.comp = rt(w, h, { count: 2 });
    const fine = ss > 1 ? 4096 : 2048;
    t.shadow = new THREE.WebGLRenderTarget(fine, fine, { type: F, format: THREE.RedFormat, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, depthBuffer: true });
    t.shadow.texture.generateMipmaps = false;
    for (let i = 1; i <= 6; i++) {
      this.chain.push(rt(Math.max(2, w >> i), Math.max(2, h >> i)));
      this.soft.push(rt(Math.max(2, w >> i), Math.max(2, h >> i)));
    }
    light.uShadowMap.value = t.shadow.texture;
    this.overCanvas = document.createElement("canvas");
    this.overCanvas.width = w;
    this.overCanvas.height = h;
    this.over = new THREE.CanvasTexture(this.overCanvas);
    this.over.premultiplyAlpha = true;
    this.over.minFilter = this.over.magFilter = THREE.LinearFilter;
    this.over.generateMipmaps = false;
    const v = (x: unknown): THREE.IUniform => ({ value: x });
    const p = this.p;
    p.ink = pass(INK, { uColor: v(t.cel.textures[0]), uGeo: v(t.cel.textures[1]), uGlow: v(t.cel.textures[2]), uBgGeo: v(t.bg.textures[1]), uSize: v(new THREE.Vector2(W, Q)), uPx: v(Q / 1080), uNear: v(9), uWide: v(3), uThin: v(1.6), uBoil: v(0.5), uSeed: v(0), uInk: v(hex(0x1a1420)), uInkMix: v(0.5), uSun2: v(new THREE.Vector2()) }, 2);
    p.resolve = pass(RESOLVE, { uA: v(t.ink.textures[0]), uB: v(t.ink.textures[1]), uTexel: v(new THREE.Vector2(1 / W, 1 / Q)), uSs: v(ss) }, 2);
    p.kuwa = pass(KUWA, { uA: v(t.bg.textures[0]), uGeo: v(t.bg.textures[1]), uTexel: v(new THREE.Vector2(1 / w, 1 / h)), uRadius: v(4), uSharp: v(1) });
    p.streak = pass(STREAK, { uA: v(t.paint.texture), uDir: v(new THREE.Vector2()), uRadial: v(new THREE.Vector3(0.5, 0.5, 0)), uSeed: v(0) });
    p.blur = pass(BLUR, { uA: v(null), uStep: v(new THREE.Vector2()), uSigma: v(3) });
    p.comp = pass(COMP, { uBg: v(null), uBgSoft: v(t.softA.texture), uBgGeo: v(t.bg.textures[1]), uBgGlow: v(t.bg.textures[2]), uCel: v(t.cel1.textures[0]), uCelB: v(t.cel1.textures[1]), uCelSoft: v(t.celSoft.texture), uFx: v(t.fx.texture), uCast: v(hex(0x707090)), uCastOn: v(1), uFocus: v(new THREE.Vector3()), uCelBlur: v(0), uTexel: v(new THREE.Vector2(1 / w, 1 / h)), uBgLine: v(0), uInk: v(hex(0x1a1420)) }, 2);
    p.down = pass(DOWN, { uA: v(null), uTexel: v(new THREE.Vector2()) });
    p.up = pass(UP, { uA: v(null), uB: v(null), uTexel: v(new THREE.Vector2()), uK: v(1) });
    p.copy = pass(COPY, { uA: v(null) });
    p.final = pass(FINAL, {
      uA: v(t.comp.textures[0]), uBloom: v(this.chain[0]!.texture), uSoft: v(this.soft[2]!.texture), uOver: v(this.over), uFilm: v(filmGrain()), uFrame: v(new THREE.Vector2()), uBloomK: v(0.5), uDiff: v(0.2), uSat: v(1), uGamma: v(1), uContrast: v(0), uVig: v(0.2), uGrain: v(0.02), uImpact: v(0), uImpactA: v(hex(0xffffff)), uImpactB: v(hex(0)), uFade: v(0), uFadeColor: v(hex(0)), uOverOn: v(0), uAspect: v(w / h), uCa: v(0), uGain: v(hex(0xffffff)), uLift: v(hex(0)), uPara1: v(new THREE.Vector4()), uPara2: v(new THREE.Vector4()), uParaDir: v(new THREE.Vector4()), uShift: v(new THREE.Vector2()), uZoom: v(1), uRoll: v(0),
    });
    this.depth = new THREE.ShaderMaterial({
      vertexShader: `#include <common>\n#include <skinning_pars_vertex>\nvarying float vZ;void main(){vec3 transformed=position;vec3 objectNormal=normal;\n#include <skinbase_vertex>\n#include <skinning_vertex>\nmat4 world=modelMatrix;\n#ifdef USE_INSTANCING\nworld=modelMatrix*instanceMatrix;\n#endif\ngl_Position=projectionMatrix*viewMatrix*world*vec4(transformed,1.);vZ=gl_Position.z/gl_Position.w*.5+.5;}`,
      fragmentShader: `varying float vZ;void main(){gl_FragColor=vec4(vZ,0.,0.,1.);}`,
      side: THREE.DoubleSide,
    });
    this.camera.layers.enable(1);
  }

  private run(m: THREE.RawShaderMaterial, to: THREE.WebGLRenderTarget | null): void {
    this.tri.material = m;
    this.renderer.setRenderTarget(to);
    this.renderer.render(this.flat, this.eye);
  }

  private blur(from: THREE.Texture, a: THREE.WebGLRenderTarget, b: THREE.WebGLRenderTarget, sigma: number): void {
    const u = this.p.blur!.uniforms;
    u.uSigma!.value = sigma;
    u.uA!.value = from;
    u.uStep!.value.set(1 / a.width, 0);
    this.run(this.p.blur!, b);
    u.uA!.value = b.texture;
    u.uStep!.value.set(0, 1 / a.height);
    this.run(this.p.blur!, a);
  }

  render(): void {
    const { renderer: r, t, p, look: k, camera: cam } = this;
    const sun = light.uSun.value;
    const s = this.sunCam, c = this.shadow.center, R = this.shadow.radius;
    s.left = s.bottom = -R;
    s.right = s.top = R;
    s.near = 0.1;
    s.far = R * 6;
    s.position.copy(c).addScaledVector(sun, R * 3);
    s.up.set(0, 1, 0);
    if (Math.abs(sun.y) > 0.98) s.up.set(0, 0, 1);
    s.lookAt(c);
    s.updateProjectionMatrix();
    s.updateMatrixWorld(true);
    light.uShadowMat.value.multiplyMatrices(s.projectionMatrix, s.matrixWorldInverse);
    light.uShadowBias.value = (R * 2) / t.shadow!.width;
    cam.updateMatrixWorld(true);
    this.cel.updateMatrixWorld(true);
    this.bg.updateMatrixWorld(true);
    this.fx.updateMatrixWorld(true);

    r.setClearColor(0xffffff, 1);
    r.setRenderTarget(t.shadow!);
    r.clear();
    if (light.uShadowOn.value > 0.5) {
      this.cel.overrideMaterial = this.depth;
      this.bg.overrideMaterial = this.depth;
      s.layers.set(1);
      r.render(this.cel, s);
      r.render(this.bg, s);
      this.cel.overrideMaterial = null;
      this.bg.overrideMaterial = null;
    }
    r.setClearColor(0x000000, 0);
    r.setRenderTarget(t.bg!);
    r.clear();
    r.render(this.bg, cam);
    r.setRenderTarget(t.cel!);
    r.clear();
    r.render(this.cel, cam);

    const v3 = (u: THREE.IUniform, h: number): void => void (u.value as THREE.Vector3).copy(hex(h));
    const seed = this.seed;
    const sv = sun.clone().transformDirection(cam.matrixWorldInverse);
    p.ink!.uniforms.uSun2!.value.set(-sv.x, -sv.y);
    p.ink!.uniforms.uNear!.value = k.near;
    p.ink!.uniforms.uWide!.value = k.wide;
    p.ink!.uniforms.uThin!.value = k.thin;
    p.ink!.uniforms.uBoil!.value = k.boil;
    p.ink!.uniforms.uSeed!.value = Math.floor(seed / 3) % 97;
    p.ink!.uniforms.uInkMix!.value = k.inkMix;
    v3(p.ink!.uniforms.uInk!, k.ink);
    this.run(p.ink!, t.ink!);
    this.run(p.resolve!, t.cel1!);

    p.kuwa!.uniforms.uRadius!.value = (k.kuwa * this.h) / 1080;
    this.run(p.kuwa!, t.paint!);
    let bg = t.paint!;
    if (k.streak[0] || k.streak[1] || k.radial[2]) {
      p.streak!.uniforms.uDir!.value.set(...k.streak);
      p.streak!.uniforms.uRadial!.value.set(...k.radial);
      p.streak!.uniforms.uSeed!.value = seed;
      this.run(p.streak!, t.streak!);
      bg = t.streak!;
    }
    if (k.bgBlur > 0) this.blur(bg.texture, t.softA!, t.softB!, (k.bgBlur * this.h) / 2160);
    if (k.celBlur > 0) this.blur(t.cel1!.textures[0]!, t.celSoft!, t.celTmp!, (k.celBlur * this.h) / 1080);

    r.setRenderTarget(t.fx!);
    r.clear();
    fxDepth.uCelB.value = t.cel1!.textures[1]!;
    fxDepth.uBgGeo.value = t.bg!.textures[1]!;
    fxDepth.uRes.value.set(this.w, this.h);
    r.render(this.fx, cam);

    const q = p.comp!.uniforms;
    q.uBg!.value = bg.texture;
    v3(q.uCast!, k.cast);
    v3(q.uInk!, k.ink);
    q.uCastOn!.value = k.castOn;
    q.uFocus!.value.set(k.focus[0], k.focus[1], k.bgBlur > 0 ? k.focus[2] : 0);
    q.uCelBlur!.value = k.celBlur;
    q.uBgLine!.value = k.bgLine;
    this.run(p.comp!, t.comp!);

    const lower = (from: THREE.Texture, to: THREE.WebGLRenderTarget[]): void => {
      let src = from, sw = this.w, sh = this.h;
      for (const l of to) {
        p.down!.uniforms.uA!.value = src;
        p.down!.uniforms.uTexel!.value.set(1 / sw, 1 / sh);
        this.run(p.down!, l);
        src = l.texture;
        sw = l.width;
        sh = l.height;
      }
    };
    lower(t.comp!.textures[1]!, this.chain);
    lower(t.comp!.textures[0]!, this.soft);
    this.lift(this.chain, 0.9);
    this.lift(this.soft, 0.0);

    const f = p.final!.uniforms;
    f.uBloomK!.value = k.bloom * 0.34;
    f.uDiff!.value = k.diff;
    f.uSat!.value = k.sat;
    f.uGamma!.value = k.gamma;
    f.uContrast!.value = k.contrast;
    f.uVig!.value = k.vig;
    f.uGrain!.value = k.grain;
    f.uFrame!.value.set((seed * 193) % 512, (seed * 331) % 512);
    f.uImpact!.value = k.impact;
    v3(f.uImpactA!, k.impactA);
    v3(f.uImpactB!, k.impactB);
    f.uFade!.value = k.fade;
    v3(f.uFadeColor!, k.fadeColor);
    f.uOverOn!.value = this.overOn ? 1 : 0;
    f.uCa!.value = k.ca;
    v3(f.uGain!, k.gain);
    v3(f.uLift!, k.lift);
    f.uPara1!.value.set(...hex(k.para1[0]).toArray(), k.para1[1]);
    f.uPara2!.value.set(...hex(k.para2[0]).toArray(), k.para2[1]);
    f.uParaDir!.value.set(...k.paraDir);
    f.uShift!.value.set(...k.shake);
    f.uZoom!.value = k.zoom;
    f.uRoll!.value = k.roll;
    this.run(p.final!, null);
  }

  private lift(list: THREE.WebGLRenderTarget[], k: number): void {
    const { p, renderer: r } = this;
    if (!k) return;
    for (let i = list.length - 2; i >= 0; i--) {
      const small = list[i + 1]!, big = list[i]!;
      const tmp = (this.t[`tmp${i}`] ??= rt(big.width, big.height));
      p.copy!.uniforms.uA!.value = big.texture;
      this.run(p.copy!, tmp);
      p.up!.uniforms.uA!.value = small.texture;
      p.up!.uniforms.uB!.value = tmp.texture;
      p.up!.uniforms.uTexel!.value.set(0.5 / small.width, 0.5 / small.height);
      p.up!.uniforms.uK!.value = k;
      this.run(p.up!, big);
    }
    r.setRenderTarget(null);
  }
}

export const fxDepth = {
  uCelB: { value: null as THREE.Texture | null },
  uBgGeo: { value: null as THREE.Texture | null },
  uRes: { value: new THREE.Vector2(1, 1) },
};
