import * as THREE from "three";
import { mesh } from "../geom.ts";
import { dress, hex, light, material } from "../shade.ts";

export interface Heaven {
  top: number;
  mid: number;
  low: number;
  haze: number;
  lit: number;
  dark: number;
  cover: number;
  tower: number;
  drift: number;
  glow: number;
  glowK: number;
  stars: number;
  sun: number;
}

export const HEAVENS: Record<string, Heaven> = {
  noon: { top: 0x2f79d6, mid: 0x6cb2ee, low: 0xcfe9f6, haze: 0xeaf4f2, lit: 0xffffff, dark: 0xa8bfe0, cover: 0.46, tower: 0.75, drift: 0, glow: 0xffffff, glowK: 0.25, stars: 0, sun: 0 },
  dusk: { top: 0x3f5fae, mid: 0xc98ab0, low: 0xffb56a, haze: 0xffd79a, lit: 0xffc48a, dark: 0x8a6aa6, cover: 0.44, tower: 1, drift: 0, glow: 0xffe0a0, glowK: 0.9, stars: 0, sun: 1 },
  autumn: { top: 0x5f8fc6, mid: 0xa8c8dc, low: 0xf3e6cc, haze: 0xf6ead4, lit: 0xfffaf0, dark: 0xb4b8cc, cover: 0.4, tower: 0, drift: 0, glow: 0xfff0d0, glowK: 0.3, stars: 0, sun: 0 },
  rain: { top: 0x5c6878, mid: 0x7f8b98, low: 0xa8b2b8, haze: 0xb4bcc0, lit: 0x9aa4b0, dark: 0x6a7484, cover: 0.7, tower: 0, drift: 0, glow: 0xffffff, glowK: 0, stars: 0, sun: 0 },
  night: { top: 0x0b1030, mid: 0x18224e, low: 0x34406e, haze: 0x4a5684, lit: 0x4c5a90, dark: 0x1c2450, cover: 0.34, tower: 0, drift: 0, glow: 0xffffff, glowK: 0, stars: 1, sun: 0 },
  snow: { top: 0x10183a, mid: 0x26325e, low: 0x55638e, haze: 0x7482a8, lit: 0x66749e, dark: 0x2a3560, cover: 0.62, tower: 0, drift: 0, glow: 0xdfe8ff, glowK: 0.25, stars: 0, sun: 0 },
  dawn: { top: 0x6a8cc4, mid: 0xb4c6dc, low: 0xffe4c0, haze: 0xfff0d8, lit: 0xfffaf0, dark: 0xb0b0cc, cover: 0.4, tower: 0, drift: 0, glow: 0xfff0d0, glowK: 0.6, stars: 0, sun: 0 },
};

export class Sky {
  readonly mesh: THREE.Mesh;
  private readonly m: THREE.ShaderMaterial;
  constructor() {
    const u = { uTop: { value: hex(0) }, uMid: { value: hex(0) }, uLow: { value: hex(0) }, uHaze: { value: hex(0) }, uLit: { value: hex(0) }, uDark: { value: hex(0) }, uGlowC: { value: hex(0) }, uK: { value: new THREE.Vector4() }, uK2: { value: new THREE.Vector4() } };
    this.m = material({
      kind: "paint", inks: { 0: { base: 0xffffff } }, side: THREE.BackSide, depthWrite: false,
      head: `uniform vec3 uTop,uMid,uLow,uHaze,uLit,uDark,uGlowC;uniform vec4 uK,uK2;
      float dens(vec2 p){float n=fbm2(p*1.0+vec2(uK.z,0.));float w=fbm2(p*2.3+n*1.6+4.1);return n*.62+w*.38;}`,
      late: `
      vec3 d=normalize(vLocal);
      float h=max(d.y,0.);
      c=mix(uLow,uMid,smoothstep(.02,.26,h));c=mix(c,uTop,smoothstep(.2,.78,h));
      c=mix(uHaze,c,smoothstep(-.02,.11,d.y));
      vec3 sd=normalize(uSun);
      float sg=max(0.,dot(d,sd));
      c+=uGlowC*uK.w*(pow(sg,24.)*.55+pow(sg,5.)*.22);
      if(uK2.x>0.){vec3 sp=d*180.;vec3 ip=floor(sp);float st=hash3(ip);vec3 fp=fract(sp)-.5;c+=vec3(.9,.95,1.)*step(.9965,st)*smoothstep(.34,.1,length(fp))*uK2.x*smoothstep(.05,.3,d.y);}
      float az=atan(d.x,d.z);
      if(uK.x>0.){
        vec2 q=d.xz/(max(d.y,.0)+.22)*1.15;
        float n=dens(q);float n2=dens(q+normalize(sd.xz+1e-4)*.09);
        float cv=1.-uK.x*.74;
        float a=smoothstep(cv,cv+.055,n)*smoothstep(.03,.17,d.y);
        float li=smoothstep(-.03,.07,n-n2+.02);
        vec3 cc=mix(uDark,uLit,li);
        cc=mix(cc,uHaze,.45*(1.-smoothstep(.05,.4,d.y)));
        c=mix(c,cc,a*.9);
      }
      if(uK.y>0.){
        float th=0.;float shadeT=0.;
        for(int i=0;i<3;i++){
          float fi=float(i);
          float base=.10+.05*fi;
          float ridge=0.;
          ridge=fbm2(vec2(az*(2.2-fi*.35)+fi*7.3,1.7+fi))*.62-.13;
          ridge+=(vnoise2(vec2(az*9.+fi*3.,3.))-.5)*.05+(vnoise2(vec2(az*23.+fi*9.,8.))-.5)*.022;
          ridge*=1.-fi*.27;
          float top=ridge*uK.y;
          float lump=(fbm2(vec2(az*13.+fi*5.,d.y*17.))-.5)*.05;
          float e=top+lump-d.y;
          float a=smoothstep(0.,.008,e);
          float bill=fbm2(vec2(az*8.+fi*11.,d.y*12.+fi*4.))-.5;
          float side=clamp(.5+.9*sin(az-atan(sd.x,sd.z)+bill*2.4)*-.0+bill*1.6+(1.-smoothstep(0.,.11,e))*.65-.18,0.,1.);
          vec3 cc=mix(uDark,uLit,smoothstep(.42,.60,side));
          cc=mix(uHaze,cc,smoothstep(.0,.16,d.y)*(.55+.2*fi)+.2);
          c=mix(c,cc,a);
        }
        th=shadeT;
      }
      if(uK2.y>0.){float s=smoothstep(.99935,.9995,sg);c=mix(c,vec3(1.,.97,.86),s*uK2.y);glow=s*uK2.y;base=vec3(1.,.9,.7);}
      `,
      uniforms: u,
    });
    const g = new THREE.SphereGeometry(900, 48, 32);
    this.mesh = mesh(dress(g, 0), this.m, false);
    this.m.uniforms.uLineW!.value = 0;
    this.mesh.renderOrder = -10;
    this.mesh.layers.set(0);
    this.set(HEAVENS.noon!);
  }
  set(h: Heaven): void {
    const u = this.m.uniforms;
    u.uTop!.value.copy(hex(h.top));
    u.uMid!.value.copy(hex(h.mid));
    u.uLow!.value.copy(hex(h.low));
    u.uHaze!.value.copy(hex(h.haze));
    u.uLit!.value.copy(hex(h.lit));
    u.uDark!.value.copy(hex(h.dark));
    u.uGlowC!.value.copy(hex(h.glow));
    u.uK!.value.set(h.cover, h.tower, h.drift, h.glowK);
    u.uK2!.value.set(h.stars, h.sun, 0, 0);
  }
  drift(k: number): void {
    this.m.uniforms.uK!.value.z = k;
  }
  follow(c: THREE.Camera): void {
    this.mesh.position.copy(c.position);
  }
}
void light;
