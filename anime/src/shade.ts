import * as THREE from "three";

THREE.ColorManagement.enabled = false;

export const hex = (c: number): THREE.Vector3 => new THREE.Vector3(((c >> 16) & 255) / 255, ((c >> 8) & 255) / 255, (c & 255) / 255);

export const light = {
  uSun: { value: new THREE.Vector3(0.5, 0.75, 0.45).normalize() },
  uKey: { value: hex(0xffffff) },
  uAmb: { value: hex(0xffffff) },
  uDeep: { value: 0.72 },
  uRimDir: { value: new THREE.Vector3(-0.6, 0.3, -0.7).normalize() },
  uRim: { value: new THREE.Vector4(1, 1, 1, 0) },
  uBounce: { value: new THREE.Vector4(1, 0.8, 0.6, 0) },
  uShadowMap: { value: null as THREE.Texture | null },
  uShadowMat: { value: new THREE.Matrix4() },
  uShadowOn: { value: 1 },
  uShadowBias: { value: 0.02 },
  uTime: { value: 0 },
  uSnow: { value: 0 },
  uSnowCel: { value: 0 },
  uFog: { value: new THREE.Vector4(0.8, 0.85, 0.95, 0) },
  uFogRange: { value: new THREE.Vector2(20, 200) },
  uSky: { value: hex(0xbfd4ff) },
  uGround: { value: hex(0x8a8070) },
  uLamps: { value: Array.from({ length: 6 }, () => new THREE.Vector4(0, 0, 0, 0)) },
  uLampColors: { value: Array.from({ length: 6 }, () => new THREE.Vector4(0, 0, 0, 0)) },
};

export const NOISE = /* glsl */ `
float hash1(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float hash3(vec3 p){p=fract(p*0.3183099+.1);p*=17.0;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float vnoise(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.0-2.0*f);
 return mix(mix(mix(hash3(i),hash3(i+vec3(1,0,0)),f.x),mix(hash3(i+vec3(0,1,0)),hash3(i+vec3(1,1,0)),f.x),f.y),
 mix(mix(hash3(i+vec3(0,0,1)),hash3(i+vec3(1,0,1)),f.x),mix(hash3(i+vec3(0,1,1)),hash3(i+vec3(1,1,1)),f.x),f.y),f.z);}
float fbm(vec3 p){float a=.5,s=0.;for(int i=0;i<4;i++){s+=a*vnoise(p);p=p*2.03+17.1;a*=.5;}return s;}
float vnoise2(vec2 x){vec2 i=floor(x),f=fract(x);f=f*f*(3.0-2.0*f);
 return mix(mix(hash1(i),hash1(i+vec2(1,0)),f.x),mix(hash1(i+vec2(0,1)),hash1(i+vec2(1,1)),f.x),f.y);}
float fbm2(vec2 p){float a=.5,s=0.;for(int i=0;i<5;i++){s+=a*vnoise2(p);p=mat2(1.6,1.2,-1.2,1.6)*p+3.7;a*=.5;}return s;}
`;

export const SHADOW = /* glsl */ `
uniform sampler2D uShadowMap; uniform mat4 uShadowMat; uniform float uShadowOn; uniform float uShadowBias;
float shadowAt(vec3 w, vec3 n){
  if(uShadowOn<.5) return 1.;
  float c=dot(n,uSun),r=sqrt(max(0.,1.-c*c)),size=float(textureSize(uShadowMap,0).x);
  vec4 q=uShadowMat*vec4(w+n*uShadowBias*(1.+4.5*r),1.);
  float e=(min(6.,r/max(.1,abs(c)))*2.+.3)/(3.*size);
  vec3 s=q.xyz*.5+.5;
  if(any(lessThan(s.xy,vec2(.002)))||any(greaterThan(s.xy,vec2(.998)))||s.z>1.) return 1.;
  vec2 p=s.xy*size-.5,b=floor(p),f=p-b;
  float a=0.,k=0.;
  for(int i=-2;i<=3;i++)for(int j=-2;j<=3;j++){
    vec2 d=1.-abs(vec2(i,j)-f)/3.;
    float g=d.x*d.y;
    a+=g*clamp((texelFetch(uShadowMap,ivec2(b)+ivec2(i,j),0).r-s.z)/e+.5,0.,1.);
    k+=g;
  }
  return a/k;
}
`;

export const PACKN = /* glsl */ `
vec2 octa(vec3 n){n/=(abs(n.x)+abs(n.y)+abs(n.z));vec2 e=n.z>=0.?n.xy:(1.-abs(n.yx))*vec2(n.x>=0.?1.:-1.,n.y>=0.?1.:-1.);return e;}
`;

const VERT = /* glsl */ `
#include <common>
#include <skinning_pars_vertex>
#ifdef DRESSED
attribute float aMat;
attribute vec4 aLook;
attribute vec3 aDecal;
#endif
#ifdef TINTED
attribute vec3 aTint;
flat varying vec3 vTint;
#endif
varying vec3 vWorld;
varying vec3 vNorm;
varying vec3 vLocal;
varying vec3 vLocalN;
varying vec4 vLook;
varying vec3 vDecal;
varying vec2 vUv2;
varying float vDepth;
flat varying float vMat;
flat varying float vBone;
uniform float uPart;
uniform float uTime;
VERTEX_HEAD
void main(){
  vec3 transformed=position;
  vec3 objectNormal=normal;
  vLocal=position;
  vLocalN=normal;
  #ifdef DRESSED
    vMat=aMat;vLook=aLook;vDecal=aDecal;
  #else
    vMat=uPart;vLook=vec4(1.,.5,0.,0.);vDecal=vec3(0.);
  #endif
  vUv2=uv;
  VERTEX_BODY
  #include <skinbase_vertex>
  #include <skinnormal_vertex>
  #include <skinning_vertex>
  #ifdef USE_SKINNING
    vBone=skinIndex.x;
  #else
    vBone=0.;
  #endif
  mat4 world=modelMatrix;
  #ifdef USE_INSTANCING
    world=modelMatrix*instanceMatrix;
  #endif
  #ifdef TINTED
    vTint=aTint;
  #endif
  vec4 w=world*vec4(transformed,1.);
  vWorld=w.xyz;
  vNorm=normalize(mat3(world)*objectNormal);
  vec4 v=viewMatrix*w;
  vDepth=-v.z;
  gl_Position=projectionMatrix*v;
}
`;

const HEAD = /* glsl */ `
precision highp float;
precision highp int;
layout(location=0) out vec4 oColor;
layout(location=1) out vec4 oGeo;
layout(location=2) out vec4 oGlow;
varying vec3 vWorld;
varying vec3 vNorm;
varying vec3 vLocal;
varying vec3 vLocalN;
varying vec4 vLook;
varying vec3 vDecal;
varying vec2 vUv2;
varying float vDepth;
flat varying float vMat;
flat varying float vBone;
#ifdef TINTED
flat varying vec3 vTint;
#endif
uniform vec3 uSun,uKey,uAmb,uRimDir,uSky,uGround;
uniform vec4 uRim,uBounce,uFog;
uniform vec2 uFogRange;
uniform float uDeep,uTime,uObj,uSnow,uSnowCel;
uniform vec4 uLamps[6];
uniform vec4 uLampColors[6];
${NOISE}${SHADOW}${PACKN}
`;

const CEL = /* glsl */ `
uniform vec3 uBase[32],uShade[32],uHi[32];
uniform vec4 uKind[32];
uniform vec4 uExtra[32];
uniform sampler2D uDecals;
uniform float uDecalOn,uFlash,uLineW,uOpacity,uPartLines,uWear;
uniform vec3 uFlashColor,uTintAll;
FRAGMENT_HEAD
void main(){
  int m=int(vMat+.5);
  vec3 base=uBase[m],shade=uShade[m],hi=uHi[m];
  vec4 kind=uKind[m],extra=uExtra[m];
  float glow=kind.y;
  float line=kind.w*uLineW;
  float ao=vLook.x,ridge=vLook.z;
  vec3 N=normalize(gl_FrontFacing?vNorm:-vNorm);
  vec3 V=normalize(cameraPosition-vWorld);
  #ifdef TINTED
    base*=vTint;shade*=vTint;
  #endif
  if(kind.z>.5&&kind.z<1.5){
    float q=fract((vLocal.x+vLocal.y)*extra.x);
    if(q>.5){base=vec3(.13,.13,.15);shade=vec3(.07,.07,.1);hi=base*1.6;}
  }
  if(uDecalOn>.5&&vDecal.z>.5){
    vec4 d=texture(uDecals,vDecal.xy);
    if(vDecal.x<0.||vDecal.x>1.||vDecal.y<0.||vDecal.y>1.)d.a=0.;
    base=mix(base,d.rgb,d.a);shade=mix(shade,d.rgb*vec3(.62,.56,.68),d.a);hi=mix(hi,d.rgb,d.a*.92);
  }
  if(uWear>0.&&m<3||uWear>0.&&m==14){
    float n1=fbm(vLocal*1.7),n2=vnoise(vLocal*7.);
    float chip=smoothstep(.60,.64,ridge*.55+n1*.62+n2*.16-(1.-uWear)*.4);
    base=mix(base,vec3(.42,.38,.38),chip);shade=mix(shade,vec3(.24,.2,.24),chip);
    float rust=smoothstep(.63,.7,fbm(vLocal*vec3(1.3,.35,1.3)+4.))*(1.-smoothstep(-.2,.9,ao*.5));
    base=mix(base,base*vec3(.82,.72,.62),rust*uWear*.6);
  }
  FRAGMENT_PAINT
  if(uSnowCel>0.){float sn=smoothstep(.62,.70,N.y+(vnoise(vWorld*5.)-.5)*.5-(1.-uSnowCel)*.5);base=mix(base,vec3(.96,.98,1.),sn);shade=mix(shade,vec3(.55,.62,.84),sn);}
  float nl=dot(N,uSun);
  float th=(.62-ao)*1.15+extra.y;
  float w=max(fwidth(nl)*.8,.006);
  float dropped=shadowAt(vWorld,N);
  dropped=smoothstep(.42,.58,dropped);
  float lit=smoothstep(th-w,th+w,nl)*dropped;
  vec3 dark=shade*uAmb;
  vec3 c=mix(dark,base*uKey,lit);
  float pit=smoothstep(.30,.22,ao);
  c=mix(c,dark*uDeep,pit*(1.-lit*.4));
  c+=(1.-lit)*uBounce.rgb*uBounce.a*smoothstep(.15,.65,-N.y)*base;
  vec3 H=normalize(uSun+V);
  float sp=dot(N,H);
  float hs=kind.x;
  if(hs>0.){
    float t=1.-hs*.12;
    float hw=max(fwidth(sp)*.8,.002);
    c=mix(c,hi*uKey,smoothstep(t-hw,t+hw,sp)*lit);
  }
  c=mix(c,hi*uKey,smoothstep(.55,.62,ridge)*lit*step(.001,hs));
  for(int i=0;i<6;i++){
    vec4 l=uLamps[i];if(l.w<=0.)continue;
    vec3 d=l.xyz-vWorld;float r=length(d);
    float f=max(0.,1.-r/l.w);
    float e=dot(N,d/max(r,1e-4));
    float k=smoothstep(.12,.17,e*f+(f-.5)*.15)*smoothstep(0.,.2,f);
    c+=base*uLampColors[i].rgb*uLampColors[i].a*k;
  }
  float fr=1.-max(0.,dot(N,V));
  float rl=smoothstep(.52,.60,fr*.8+.35*dot(N,uRimDir))*step(.0,dot(N,uRimDir)+.35);
  c=mix(c,uRim.rgb*(.55+.45*base),rl*uRim.a);
  c=mix(c,base*(1.+.0*glow),step(.001,glow));
  c*=uTintAll;
  FRAGMENT_LATE
  float fog=uFog.a*smoothstep(uFogRange.x,uFogRange.y,vDepth);
  c=mix(c,uFog.rgb,fog);
  c=mix(c,uFlashColor,uFlash);
  vec3 nv=normalize((viewMatrix*vec4(N,0.)).xyz);
  oColor=vec4(c,line);
  oGeo=vec4(octa(nv),vDepth,uObj*64.+floor(vBone+.5)*uPartLines+(vMat+.5)/64.);
  oGlow=vec4(base*glow,1.);
}
`;

const PAINT = /* glsl */ `
uniform vec3 uBase[32],uShade[32],uHi[32];
uniform vec4 uKind[32];
uniform vec4 uExtra[32];
uniform float uBrush,uFlash,uLineW,uPartLines,uOpacity,uDecalOn,uNoSnow;
uniform vec3 uFlashColor,uTintAll;
uniform sampler2D uDecals;
FRAGMENT_HEAD
void main(){
  int m=int(vMat+.5);
  vec3 base=uBase[m],shade=uShade[m];
  vec4 kind=uKind[m],extra=uExtra[m];
  vec3 N=normalize(gl_FrontFacing?vNorm:-vNorm);
  vec3 V=normalize(cameraPosition-vWorld);
  #ifdef TINTED
    base*=vTint;shade*=vTint;
  #endif
  float glow=kind.y;
  vec3 P=vWorld;
  if(uDecalOn>.5){
    vec4 d=texture(uDecals,vUv2);
    base=mix(base,d.rgb,d.a);shade=mix(shade,d.rgb*.6,d.a);
  }
  FRAGMENT_PAINT
  if(uSnow>0.){float sn=smoothstep(.5,.62,N.y+(fbm(vWorld*2.1)-.5)*.6-(1.-uSnow)*.7)*step(0.,.5-uNoSnow);base=mix(base,vec3(.93,.95,1.),sn);shade=mix(shade,vec3(.50,.57,.80),sn);}
  float g=fbm(P*uBrush)+.35*fbm(P*uBrush*4.3+9.)-.65;
  float nl=dot(N,uSun);
  float day=smoothstep(-.25+g*.35,.75+g*.35,nl+(vLook.x-.6)*.5);
  float up=N.y*.5+.5;
  vec3 amb=mix(uGround,uSky,smoothstep(.1,.95,up));
  vec3 c=mix(shade*amb,base*uKey,day*extra.z);
  c*=1.+g*extra.w;
  float dropped=shadowAt(vWorld,N);
  for(int i=0;i<6;i++){
    vec4 l=uLamps[i];if(l.w<=0.)continue;
    vec3 d=l.xyz-vWorld;float r=length(d);
    float f=max(0.,1.-r/l.w);
    float e=max(0.,dot(N,d/max(r,1e-4)))*.8+.2;
    c+=base*uLampColors[i].rgb*uLampColors[i].a*f*f*e;
  }
  c=mix(c,base,step(.001,glow));
  c*=uTintAll;
  FRAGMENT_LATE
  float fog=uFog.a*smoothstep(uFogRange.x,uFogRange.y,vDepth);
  c=mix(c,uFog.rgb,fog);
  dropped=mix(dropped,1.,fog);
  if(glow>0.)dropped=1.;
  c=mix(c,uFlashColor,uFlash);
  vec3 nv=normalize((viewMatrix*vec4(N,0.)).xyz);
  oColor=vec4(c,mix(1.,dropped,kind.w));
  #ifdef CRISP
    oGeo=vec4(octa(nv),vDepth,uObj*64.+CRISP);
  #else
    oGeo=vec4(octa(nv),vDepth,uObj*64.+(vMat+.5)/64.);
  #endif
  oGlow=vec4(base*glow,uLineW);
}
`;

export interface Ink {
  base: number;
  shade?: number;
  hi?: number;
  gloss?: number;
  glow?: number;
  kind?: number;
  line?: number;
  extra?: [number, number, number, number];
}

const hsl = new THREE.Color();
export function shadeOf(c: number): number {
  hsl.setHex(c);
  const o = { h: 0, s: 0, l: 0 };
  hsl.getHSL(o);
  const cool = 0.7;
  let dh = cool - o.h;
  if (dh > 0.5) dh -= 1;
  if (dh < -0.5) dh += 1;
  const warm = o.h < 0.2 || o.h > 0.92;
  const h = (o.h + (warm ? -0.035 : dh * 0.12) + 1) % 1;
  const s = o.s < 0.06 ? 0.16 : Math.min(1, o.s * (o.l > 0.7 ? 0.8 : 1.05));
  const l = o.l > 0.8 ? o.l * 0.78 : o.l * 0.64;
  return hsl.setHSL(o.s < 0.06 ? 0.68 : h, s, l).getHex();
}
export function hiOf(c: number): number {
  hsl.setHex(c);
  const o = { h: 0, s: 0, l: 0 };
  hsl.getHSL(o);
  return hsl.setHSL((o.h + 0.015) % 1, o.s * 0.9, Math.min(0.97, o.l + (1 - o.l) * 0.6)).getHex();
}

let count = 1;

export interface MatOptions {
  inks: Record<number, Ink>;
  kind?: "cel" | "paint";
  dressed?: boolean;
  part?: number;
  brush?: number;
  decals?: THREE.Texture | null;
  side?: THREE.Side;
  head?: string;
  paint?: string;
  late?: string;
  vhead?: string;
  vbody?: string;
  uniforms?: Record<string, THREE.IUniform>;
  depthWrite?: boolean;
  wear?: number;
  dry?: boolean;
  tinted?: boolean;
  crisp?: "sharp" | "fine";
}

export function material(o: MatOptions): THREE.ShaderMaterial {
  const arr = (f: (i: Ink) => THREE.Vector3): THREE.Vector3[] => Array.from({ length: 32 }, (_, k) => (o.inks[k] ? f(o.inks[k]!) : new THREE.Vector3(1, 0, 1)));
  const arr4 = (f: (i: Ink) => THREE.Vector4): THREE.Vector4[] => Array.from({ length: 32 }, (_, k) => (o.inks[k] ? f(o.inks[k]!) : new THREE.Vector4(0, 0, 0, 1)));
  const body = (o.kind === "paint" ? PAINT : CEL).replace("FRAGMENT_HEAD", o.head ?? "").replace("FRAGMENT_PAINT", o.paint ?? "").replace("FRAGMENT_LATE", o.late ?? "");
  return new THREE.ShaderMaterial({
    glslVersion: THREE.GLSL3,
    vertexShader: VERT.replace("VERTEX_HEAD", o.vhead ?? "").replace("VERTEX_BODY", o.vbody ?? ""),
    fragmentShader: HEAD + body,
    defines: { ...(o.dressed === false ? {} : { DRESSED: 1 }), ...(o.tinted ? { TINTED: 1 } : {}), ...(o.crisp ? { CRISP: o.crisp === "sharp" ? "0.99" : "0.95" } : {}) },
    side: o.side ?? THREE.FrontSide,
    depthWrite: o.depthWrite ?? true,
    uniforms: {
      ...light,
      uBase: { value: arr((i) => hex(i.base)) },
      uShade: { value: arr((i) => hex(i.shade ?? shadeOf(i.base))) },
      uHi: { value: arr((i) => hex(i.hi ?? hiOf(i.base))) },
      uKind: { value: arr4((i) => new THREE.Vector4(i.gloss ?? 0, i.glow ?? 0, i.kind ?? 0, i.line ?? 1)) },
      uExtra: { value: arr4((i) => new THREE.Vector4(...(i.extra ?? [0.5, 0, 1, 0.35]))) },
      uDecals: { value: o.decals ?? null },
      uDecalOn: { value: o.decals ? 1 : 0 },
      uFlash: { value: 0 },
      uFlashColor: { value: hex(0xffffff) },
      uTintAll: { value: hex(0xffffff) },
      uLineW: { value: 1 },
      uOpacity: { value: 1 },
      uWear: { value: o.wear ?? 0 },
      uPartLines: { value: 1 },
      uPart: { value: o.part ?? 0 },
      uObj: { value: count++ },
      uBrush: { value: o.brush ?? 0.5 },
      uNoSnow: { value: o.dry ? 1 : 0 },
      ...(o.uniforms ?? {}),
    },
  });
}

export function dress(g: THREE.BufferGeometry, mat: number, ao = 1): THREE.BufferGeometry {
  const n = g.getAttribute("position").count;
  const m = new Float32Array(n).fill(mat), look = new Float32Array(n * 4), decal = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) {
    look[i * 4] = ao;
    look[i * 4 + 1] = 0.5;
  }
  g.setAttribute("aMat", new THREE.BufferAttribute(m, 1));
  g.setAttribute("aLook", new THREE.BufferAttribute(look, 4));
  g.setAttribute("aDecal", new THREE.BufferAttribute(decal, 3));
  if (!g.getAttribute("uv")) g.setAttribute("uv", new THREE.BufferAttribute(new Float32Array(n * 2), 2));
  return g;
}
