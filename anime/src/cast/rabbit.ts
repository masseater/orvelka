import * as THREE from "three";
import { Doll, type DollPose, type V3 } from "../doll.ts";
import { box, cyl, merge, mesh } from "../geom.ts";
import { type Sdf, both, capsule, cutBy, egg, halfSpace, net, skinned, union } from "../soft.ts";
import { type Ink, material } from "../shade.ts";

const BONES: [string, string | null, V3][] = [
  ["hips", null, [0, 0.95, 0]],
  ["spine", "hips", [0, 1.2, 0]],
  ["chest", "spine", [0, 1.55, 0]],
  ["neck", "chest", [0, 2.05, 0]],
  ["head", "neck", [0, 2.2, 0]],
  ["earL", "head", [0.36, 3.28, -0.05]],
  ["earR", "head", [-0.36, 3.28, -0.05]],
  ["armL", "chest", [0.68, 1.78, 0]],
  ["foreL", "armL", [1.02, 1.42, 0.03]],
  ["handL", "foreL", [1.24, 1.05, 0.12]],
  ["armR", "chest", [-0.68, 1.78, 0]],
  ["foreR", "armR", [-1.02, 1.42, 0.03]],
  ["handR", "foreR", [-1.24, 1.05, 0.12]],
  ["legL", "hips", [0.36, 0.82, 0]],
  ["shinL", "legL", [0.4, 0.5, 0.03]],
  ["footL", "shinL", [0.42, 0.16, 0]],
  ["legR", "hips", [-0.36, 0.82, 0]],
  ["shinR", "legR", [-0.4, 0.5, 0.03]],
  ["footR", "shinR", [-0.42, 0.16, 0]],
];

const PINK: Ink = { base: 0xf39db4, shade: 0xb8627f, hi: 0xffd3df, gloss: 0.35 };
const CREAM: Ink = { base: 0xf8f1e4, shade: 0xb9a8bd, hi: 0xffffff, gloss: 0.3 };
const FACE = /* glsl */ `
  vec3 fp=vLocal;
  float dir=step(0.,vLocalN.z);
  float mz=1.-smoothstep(.0,.012,length((fp.xy-vec2(0.,2.47))/vec2(.40,.27))-1.);
  base=mix(base,uBase[1],mz*dir);shade=mix(shade,uShade[1],mz*dir);
  for(int s=0;s<2;s++){
    float k=s==0?1.:-1.;
    vec2 e=(fp.xy-vec2(k*.375,2.86));
    float q=length(e/vec2(.125,.185))-1.;
    float a=1.-smoothstep(0.,.06,q);
    base=mix(base,vec3(.12,.10,.15),a*dir);shade=mix(shade,vec3(.07,.06,.10),a*dir);
    float h1=1.-smoothstep(0.,.1,length((e-vec2(.035,.075))/vec2(.045,.055))-1.);
    float h2=1.-smoothstep(0.,.1,length((e-vec2(-.035,-.075))/vec2(.022,.028))-1.);
    base=mix(base,vec3(1.),max(h1,h2)*dir);shade=mix(shade,vec3(.85,.85,.95),max(h1,h2)*dir);
    float ch=1.-smoothstep(0.,.05,length((fp.xy-vec2(k*.60,2.55))/vec2(.13,.085))-1.);
    base=mix(base,vec3(.93,.38,.45),ch*dir*.85);shade=mix(shade,vec3(.68,.24,.38),ch*dir*.85);
    vec2 w=fp.xy-vec2(k*.095,2.42);
    float arc=abs(length(w)-.095)-.011;
    float sm=step(arc,0.)*step(w.y,.015);
    base=mix(base,vec3(.30,.13,.17),sm*dir);shade=mix(shade,vec3(.22,.09,.14),sm*dir);
    float lash=step(abs(e.y-.17-abs(e.x)*.35),.012)*step(abs(e.x+k*-.10),.075)*step(.1,e.y);
    base=mix(base,vec3(.12,.10,.15),lash*dir);
  }
  vec2 tt=abs(fp.xy-vec2(0.,2.345))-vec2(.06,.045);
  float tooth=step(max(tt.x,tt.y),0.);
  base=mix(base,vec3(1.,.99,.95),tooth*dir);shade=mix(shade,vec3(.74,.70,.82),tooth*dir);
  float tl=step(max(tt.x,tt.y),.009)*(1.-tooth)+tooth*step(abs(fp.x),.005);
  base=mix(base,vec3(.30,.13,.17),tl*dir);shade=mix(shade,vec3(.22,.09,.14),tl*dir);
  float seam=step(abs(fp.z+.02),.007);
  base=mix(base,shade*.85,seam);
`;
const CHIP = /* glsl */ `
  float n1=fbm(vLocal*3.1+2.),n2=vnoise(vLocal*17.);
  float chip=smoothstep(.655,.67,n1+n2*.10);
  base=mix(base,vec3(.80,.77,.70),chip);shade=mix(shade,vec3(.50,.46,.52),chip);
  float grime=smoothstep(.55,.8,fbm(vLocal*vec3(2.6,.7,2.6)+7.))*.35;
  base=mix(base,base*vec3(.82,.78,.74),grime);
`;
const BODY = /* glsl */ `
  float bl=1.-smoothstep(0.,.03,length((vLocal.xy-vec2(0.,1.33))/vec2(.58,.66))-1.);
  bl*=step(0.,vLocalN.z);
  base=mix(base,uBase[1],bl);shade=mix(shade,uShade[1],bl);
  float seam=step(abs(vLocal.z+.02),.007);base=mix(base,shade*.85,seam);
`;

export class Rabbit {
  readonly doll = new Doll(BONES);
  readonly group = this.doll.root;
  readonly lamp: THREE.ShaderMaterial;
  readonly hammer = new THREE.Group();

  constructor() {
    const id = Object.fromEntries(BONES.map(([n], i) => [n, i])) as Record<string, number>;
    const inks: Record<number, Ink> = { 0: PINK, 1: CREAM, 2: { base: 0xd96a86, shade: 0x96405f }, 3: { base: 0xa9b0ba, shade: 0x666c84, hi: 0xffffff, gloss: 1 }, 4: { base: 0xd23b35, shade: 0x8c2038, gloss: 0.6 }, 5: { base: 0x33323e, shade: 0x1c1b26 }, 6: { base: 0xf6c945, shade: 0xb97c2c, gloss: 0.7 } };
    const shell = (extra: string): THREE.ShaderMaterial => {
      const m = material({ inks, paint: extra + CHIP });
      m.uniforms.uPartLines!.value = 0;
      return m;
    };
    const only = (n: string) => (): [number, number][] => [[id[n]!, 1]];
    const put = (f: Sdf, lo: V3, hi: V3, h: number, mat: number, m: THREE.Material, w: (x: number, y: number, z: number) => [number, number][]): void => void this.doll.skin(skinned(net(f, lo, hi, h), mat, w), m);
    const skull = union(0.22, egg([0, 2.76, 0], [0.9, 0.7, 0.76]), egg([0, 2.5, 0.12], [0.76, 0.46, 0.66]));
    const muzzle = egg([0, 2.47, 0.62], [0.36, 0.24, 0.24]);
    const head = cutBy(union(0.1, skull, muzzle), both(capsule([0, 2.1, 0], [0, 2.0, 0], 0.4), halfSpace(0, 1, 0, 2.12)), 0.02);
    put(head, [-1.0, 2.0, -0.9], [1.0, 3.55, 1.0], 0.032, 0, shell(FACE), only("head"));
    put(egg([0, 2.6, 0.86], [0.095, 0.062, 0.06]), [-0.12, 2.5, 0.75], [0.12, 2.7, 0.95], 0.013, 2, shell(""), only("head"));
    const ear = both(union(0.05, egg([0.44, 3.9, -0.05], [0.2, 0.72, 0.13])), halfSpace(0, 0, 1, 0.045), 0.03);
    put(ear, [0.2, 3.1, -0.25], [0.7, 4.7, 0.12], 0.024, 0, shell(`
      float ie=1.-smoothstep(0.,.05,length((vLocal.xy-vec2(.44,3.88))/vec2(.11,.54))-1.);ie*=step(.3,vLocalN.z);
      base=mix(base,uBase[2],ie);shade=mix(shade,uShade[2],ie);`), only("earL"));
    const blend = (x: number, y: number): [number, number][] => {
      const list: [number, number][] = [];
      const a = Math.max(0, Math.min(1, (y - 1.0) / 0.35)), b = Math.max(0, Math.min(1, (y - 1.4) / 0.35));
      list.push([id.hips!, 1 - a], [id.spine!, a * (1 - b)], [id.chest!, a * b]);
      void x;
      return list.filter((q) => q[1] > 0);
    };
    const body = union(0.2, egg([0, 1.32, 0], [0.82, 0.8, 0.68]), egg([0, 1.75, 0], [0.62, 0.42, 0.5]));
    put(body, [-0.95, 0.45, -0.8], [0.95, 2.3, 0.8], 0.034, 0, shell(BODY), blend);
    put(egg([0, 1.05, -0.72], [0.22, 0.22, 0.2]), [-0.3, 0.75, -1.0], [0.3, 1.35, -0.45], 0.024, 1, shell(""), only("hips"));
    for (const s of [1, -1]) {
      const S = s > 0 ? "L" : "R";
      const cap = (a: V3, b: V3, r: number, q: number): Sdf => capsule([a[0] * s, a[1], a[2]], [b[0] * s, b[1], b[2]], r, q);
      const range = (lo: V3, hi: V3): [V3, V3] => (s > 0 ? [lo, hi] : [[-hi[0], lo[1], lo[2]], [-lo[0], hi[1], hi[2]]]);
      const joint = (a: string, b: string, at: V3, r: number) => (x: number, y: number, z: number): [number, number][] => {
        const u = this.doll.spot0[a]!, v = this.doll.spot0[b]!;
        void at;
        const t = ((x - u.x) * (v.x - u.x) + (y - u.y) * (v.y - u.y) + (z - u.z) * (v.z - u.z)) / u.distanceToSquared(v);
        const k = Math.max(0, Math.min(1, (t - 1) / r + 0.5));
        return ([[id[a]!, 1 - k], [id[b]!, k]] as [number, number][]).filter((q) => q[1] > 0);
      };
      put(union(0.06, cap([0.66, 1.8, 0], [1.02, 1.42, 0.03], 0.2, 0.18), cap([1.02, 1.42, 0.03], [1.2, 1.12, 0.1], 0.18, 0.165)), ...range([0.35, 0.85, -0.3], [1.45, 2.1, 0.4]), 0.028, 0, shell(""), joint(`arm${S}`, `fore${S}`, [0, 0, 0], 0.4));
      put(union(0.05, egg([s * 1.27, 0.98, 0.13], [0.215, 0.23, 0.2]), cap([1.2, 1.02, 0.28], [1.14, 0.95, 0.38], 0.085, 0.075)), ...range([0.95, 0.65, -0.15], [1.6, 1.3, 0.55]), 0.026, 1, shell(""), only(`hand${S}`));
      put(cap([0.36, 0.85, 0], [0.4, 0.5, 0.03], 0.3, 0.25), ...range([0.0, 0.15, -0.4], [0.8, 1.25, 0.4]), 0.03, 0, shell(""), only(`leg${S}`));
      put(cap([0.4, 0.5, 0.03], [0.42, 0.2, 0.0], 0.245, 0.24), ...range([0.05, -0.1, -0.35], [0.75, 0.82, 0.35]), 0.03, 0, shell(""), only(`shin${S}`));
      put(both(union(0.08, egg([s * 0.43, 0.14, 0.16], [0.3, 0.24, 0.5])), halfSpace(0, -1, 0, 0), 0.03), ...range([0.05, -0.05, -0.45], [0.82, 0.45, 0.8]), 0.028, 1, shell(""), only(`foot${S}`));
    }
    const flat = material({ inks, paint: `
      if(vMat>6.5){vec2 q=vUv2;}
    ` });
    const metal = merge([
      { g: box(0.36, 1.34, 0.05, 0.02), m: 3, at: [0, 0.62, 0], rot: [0, 0, 0.05] },
      { g: box(0.36, 0.5, 0.05, 0.02), m: 3, at: [-0.07, 1.36, 0.06], rot: [0.5, 0, 0.1] },
      { g: box(0.42, 0.18, 0.09, 0.02), m: 5, at: [0.01, 0.08, 0] },
      ...[[-0.12, 0.2], [0.12, 0.2], [-0.13, 0.62], [0.13, 0.62], [-0.17, 1.05], [0.1, 1.08]].map(([x, y]) => ({ g: cyl(0.026, 0.04, 8), m: 5, at: [x!, y!, 0.03] as V3, rot: [Math.PI / 2, 0, 0] as V3 })),
    ]);
    const er = mesh(metal, flat);
    er.position.set(-0.06, 0.05, 0);
    this.doll.bones.earR!.add(er);
    const sign = document.createElement("canvas");
    sign.width = 512;
    sign.height = 512;
    const c = sign.getContext("2d")!;
    c.fillStyle = "#d23b35";
    c.fillRect(0, 0, 512, 512);
    c.fillStyle = "#fff4dc";
    c.textAlign = "center";
    c.font = "150px Dela";
    c.fillText("1回", 256, 185);
    c.font = "168px Dela";
    c.fillText("100円", 256, 375, 470);
    c.font = "56px ZenK";
    c.fillText("のりものです", 256, 470);
    const st = new THREE.CanvasTexture(sign);
    st.anisotropy = 8;
    const board = material({ inks: { 0: inks[4]! }, head: "uniform sampler2D uSign;", paint: "vec4 sg=texture(uSign,vUv2);base=sg.rgb;shade=sg.rgb*vec3(.62,.56,.68);", uniforms: { uSign: { value: st } } });
    const coin = new THREE.Group();
    coin.add(mesh(merge([
      { g: box(0.62, 0.66, 0.34, 0.04), m: 3 },
      { g: box(0.26, 0.05, 0.03), m: 5, at: [0.12, -0.24, 0.18] },
      { g: cyl(0.05, 0.05, 14), m: 5, at: [-0.18, -0.24, 0.18], rot: [Math.PI / 2, 0, 0] },
      { g: box(0.7, 0.08, 0.4, 0.02), m: 5, at: [0, -0.36, 0] },
    ]), flat));
    const face = mesh(new THREE.PlaneGeometry(0.5, 0.42), board, false);
    face.position.set(0, 0.08, 0.176);
    coin.add(face);
    this.lamp = material({ inks: { 0: { base: 0xffe08a, shade: 0xd89a3c, glow: 0.4 } } });
    const l = mesh(new THREE.SphereGeometry(0.075, 14, 10), this.lamp, false);
    l.position.set(0, 0.38, 0.05);
    coin.add(l);
    coin.position.set(0, -0.32, 0.62);
    coin.rotation.x = 0.06;
    this.doll.bones.chest!.add(coin);
    const bars = mesh(merge([
      ...[1, -1].map((s) => ({ g: new THREE.TorusGeometry(0.2, 0.045, 10, 26, Math.PI * 1.15), m: 6, at: [s * 0.9, 0.42, -0.05] as V3, rot: [0, s * 0.1, s > 0 ? -Math.PI * 0.58 : Math.PI * 0.43] as V3 })),
    ]), flat);
    this.doll.bones.head!.add(bars);
    this.hammer.add(mesh(merge([
      { g: cyl(0.055, 1.7, 12), m: 6, at: [0, 0.35, 0] },
      { g: cyl(0.38, 0.62, 22), m: 4, at: [0, 1.3, 0], rot: [0, 0, Math.PI / 2] },
      ...[-1, 1].flatMap((s) => [0, 1, 2].map((i) => ({ g: cyl(0.37 - 0.03 * i, 0.055, 22), m: i % 2 ? 4 : 6, at: [s * (0.35 + i * 0.075), 1.3, 0] as V3, rot: [0, 0, Math.PI / 2] as V3 }))),
    ]), flat));
    this.hammer.position.set(-0.03, -0.08, 0.05);
    this.doll.bones.handR!.add(this.hammer);
    void mesh;
  }

  pose(p: DollPose & { hammer?: V3 }): void {
    this.doll.pose(p);
    const h = p.hammer ?? [80, 0, 0];
    this.hammer.rotation.set((h[0] * Math.PI) / 180, (h[1] * Math.PI) / 180, (h[2] * Math.PI) / 180, "YXZ");
  }
}
