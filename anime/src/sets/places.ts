import * as THREE from "three";
import { ball, box, cyl, lathe, merge, mesh, pillow, tube, type V3 } from "../geom.ts";
import { dress, material } from "../shade.ts";
import { plump } from "../soft.ts";
import { board, paint, printed, seeded, sheet } from "./prop.ts";

type Bit = Parameters<typeof merge>[0][number];
const X = Math.PI / 2;

export class Street {
  readonly group = new THREE.Group();
  readonly flyers = new THREE.Group();
  readonly lead: THREE.Mesh;
  readonly leadMat: THREE.ShaderMaterial;
  readonly windows: THREE.ShaderMaterial;
  readonly drifts: THREE.Mesh;
  constructor(flyer: THREE.Texture) {
    const g = this.group;
    const road = paint({ 0: { base: 0x8b8a90, shade: 0x565270, extra: [0.5, 0, 1, 0.25] } }, { dry: true, brush: 0.5, paint: `vec2 gp=vWorld.xz;float w=step(abs(gp.y-1.15),.08);base=mix(base,vec3(.95),w*.8*smoothstep(.3,.45,fbm2(gp*2.)));float sw=step(gp.y,.95);base=mix(base,vec3(.74,.71,.68),sw);vec2 tl=abs(fract(gp*vec2(1.6,1.6))-.5);base*=1.-sw*.2*step(.46,max(tl.x,tl.y));
      if(uSnow>0.){
        float sn=1.,dent=0.;
        for(int i=0;i<2;i++){
          float big=float(i);vec2 from=mix(vec2(6.4,5.4),vec2(9.2,4.9),big),to=mix(vec2(.86,1.95),vec2(3.3,2.35),big),dir=normalize(to-from);
          float along=dot(gp-from,dir),step1=mix(.44,1.9,big),n=floor(along/step1),side=(mod(n,2.)*2.-1.)*mix(.085,.62,big);
          vec2 q=vec2(along-(n+.5)*step1,dot(gp-from,vec2(-dir.y,dir.x))-side);
          vec2 r=mix(vec2(.14,.062),vec2(.66,.40),big);q/=r;q.y*=1.+.25*q.x;
          float in1=step(0.,along)*step(along,length(to-from));
          dent=max(dent,smoothstep(1.06,.94,pow(pow(abs(q.x),3.)+pow(abs(q.y),3.),.333))*in1);
        }
        float thin=smoothstep(.60,.72,fbm(vec3(gp*.55,3.)))*step(1.15,gp.y);
        sn-=thin*.55;
        vec3 white=mix(vec3(.93,.95,1.),vec3(.62,.69,.90),dent),cool=mix(vec3(.50,.57,.80),vec3(.38,.44,.70),dent);
        base=mix(base,white,sn);shade=mix(shade,cool,sn);
      }` });
    g.add(mesh(dress(new THREE.PlaneGeometry(200, 200).rotateX(-X), 0), road, false));
    this.windows = paint({
      0: { base: 0xbdb8b0, shade: 0x6f6886 }, 1: { base: 0x8f8a86, shade: 0x55506c }, 2: { base: 0x4a4a56, shade: 0x2a293a }, 3: { base: 0xd9cdb8, shade: 0x83738c }, 4: { base: 0xa9604a, shade: 0x5e3350 }, 5: { base: 0x54728c, shade: 0x323f66 }, 6: { base: 0x8fb0c4, shade: 0x566a90, glow: 0 }, 7: { base: 0x6f8f5c, shade: 0x3c5452 }, 8: { base: 0xc6a77a, shade: 0x745a6c },
    }, { brush: 0.9, paint: `if(vMat<.5){vec2 q=vec2(vLocal.x*2.4,vLocal.y*5.);q.x+=step(.5,fract(q.y*.5))*.5;vec2 f=abs(fract(q)-.5);float j=step(.455,max(f.x,f.y*.98));base*=1.-j*.28;}` });
    const rnd = seeded(11);
    const list: Bit[] = [
      { g: box(120, 1.75, 0.18), m: 0, at: [0, 0.87, -1.0] }, { g: box(120, 0.12, 0.28), m: 1, at: [0, 1.8, -1.0] },
      { g: cyl(0.2, 11, 18, 0.15), m: 1, at: [0, 5.5, 0] },
      { g: cyl(0.215, 0.05, 18), m: 2, at: [0, 2.6, 0] }, { g: cyl(0.215, 0.05, 18), m: 2, at: [0, 0.9, 0] },
      { g: box(2.6, 0.12, 0.12), m: 2, at: [0, 9.6, 0] }, { g: box(2.0, 0.12, 0.12), m: 2, at: [0, 8.8, 0] }, { g: cyl(0.32, 0.95, 16), m: 1, at: [0.45, 7.6, 0.1] },
      { g: tube([[0.15, 6.3, 0], [0.9, 6.7, 0.5], [1.3, 6.65, 0.8]], 0.05), m: 2 }, { g: box(0.5, 0.14, 0.24, 0.04), m: 2, at: [1.45, 6.62, 0.9], rot: [0, -0.7, 0] },
      ...[-1.2, -0.6, 0.6, 1.2].map((x) => ({ g: cyl(0.06, 0.2, 10), m: 3, at: [x, 9.76, 0] as V3 })),
      ...[-1.2, -0.6, 0.6, 1.2].map((x) => ({ g: tube([[-60, 9.7, x * 0.4], [-28, 9.0, x * 0.4], [x, 9.86, 0], [28, 9.0, x * 0.4], [60, 9.7, x * 0.4]], 0.018, 60, 5), m: 2 })),
    ];
    for (let i = 0; i < 15; i++) {
      const x = -44 + i * 6.4 + rnd() * 1.2, h = 4.6 + rnd() * 2.8, w = 4.8 + rnd() * 1.6, d = 6, z = -6 - rnd() * 1.2;
      list.push({ g: box(w, h, d), m: [3, 8, 1, 3][i % 4]!, at: [x, h / 2, z] });
      const roof = new THREE.CylinderGeometry(0.001, (w * 0.5 + 0.5) * Math.SQRT2, 1.7, 4, 1).rotateY(Math.PI / 4).scale(1, 1, (d + 0.8) / (w + 1)).toNonIndexed();
      roof.computeVertexNormals();
      list.push({ g: roof, m: [4, 5, 2, 5][Math.floor(rnd() * 4)]!, at: [x, h + 0.82, z] });
      for (let k = 0; k < 3; k++) list.push({ g: box(1.0, 1.05, 0.08), m: 6, at: [x - w * 0.3 + k * w * 0.3, h - 1.35, z + d / 2 + 0.02] }, { g: box(1.12, 0.07, 0.14), m: 2, at: [x - w * 0.3 + k * w * 0.3, h - 0.8, z + d / 2 + 0.03] });
    }
    for (let i = 0; i < 9; i++) list.push({ g: ball(0.9 + rnd() * 0.6, 12), m: 7, at: [-36 + i * 8.7 + rnd() * 3, 2.1 + rnd() * 0.4, -2.0], scale: [1.4, 0.8, 0.8] });
    for (const x of [-26, 26, 52, -52]) list.push({ g: cyl(0.2, 11, 12, 0.15), m: 1, at: [x, 5.5, 0] }, { g: box(2.6, 0.12, 0.12), m: 2, at: [x, 9.6, 0] });
    g.add(mesh(merge(list), this.windows));
    const drift = (at: V3, wide: number, high: number, from: number, to: number, seed: number): THREE.BufferGeometry => {
      const n = Math.round((to - from) / 0.09), m = 10, pos: number[] = [], idx: number[] = [];
      for (let i = 0; i <= n; i++) {
        const x = from + ((to - from) * i) / n, k = 0.72 + 0.2 * Math.sin(x * 2.3 + seed) + 0.13 * Math.sin(x * 5.9 + seed * 2.7) + 0.06 * Math.sin(x * 13.1 + seed);
        for (let j = 0; j <= m; j++) {
          const a = Math.PI * (j / m);
          pos.push(x, at[1] + Math.sin(a) ** 0.75 * high * k, at[2] + Math.cos(a) * wide * (0.9 + 0.12 * Math.sin(x * 3.7 + seed + j)));
          if (i < n && j < m) idx.push(i * (m + 1) + j, (i + 1) * (m + 1) + j, i * (m + 1) + j + 1, (i + 1) * (m + 1) + j, (i + 1) * (m + 1) + j + 1, i * (m + 1) + j + 1);
        }
      }
      const o = new THREE.BufferGeometry();
      o.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
      o.setIndex(idx);
      o.computeVertexNormals();
      return o;
    };
    this.drifts = mesh(merge([{ g: drift([0, 1.855, -1], 0.17, 0.13, -14, 14, 0.4), m: 0 }, { g: drift([0, -0.02, -0.9], 0.26, 0.2, -14, 14, 2.1), m: 0 }, { g: ball(0.42, 20), m: 0, at: [0.03, -0.02, 0.03], scale: [1.05, 0.3, 0.95] }]), paint({ 0: { base: 0xeef2ff, shade: 0x8092cc } }, { dry: true, brush: 1.2 }));
    this.drifts.visible = false;
    g.add(this.drifts);
    const wrap = new THREE.CylinderGeometry(0.2085, 0.2085, 0.56, 20, 1, true, -0.98, 1.96);
    this.leadMat = printed(flyer, { cel: true, line: 0.6 });
    this.lead = mesh(dress(wrap, 0), this.leadMat, false);
    this.lead.position.set(0, 1.62, 0);
    g.add(this.lead);
    const m = printed(flyer);
    for (let i = 0; i < 26; i++) this.flyers.add(board(0.4, 0.56, m, [-9 + i * 0.72 + (rnd() - 0.5) * 0.12, 1.05 + (rnd() - 0.5) * 0.2 + (i % 2) * 0.12, -0.9], [0, 0, (rnd() - 0.5) * 0.16]));
    this.flyers.children.forEach((c) => {
      if (Math.abs(c.position.x) < 0.3) c.position.x += 0.5;
    });
    g.add(this.flyers);
  }
}

export class Site {
  readonly group = new THREE.Group();
  readonly blocks: THREE.InstancedMesh;
  private readonly home: { p: THREE.Vector3; s: number; r: V3; t: number }[] = [];
  constructor() {
    const g = this.group;
    const ground = paint({ 0: { base: 0xb99a78, shade: 0x725a72, extra: [0.5, 0, 1, 0.35] } }, { dry: true, brush: 0.4, paint: `float st=smoothstep(.5,.7,fbm2(vWorld.xz*.25));base*=1.-st*.2;` });
    g.add(mesh(dress(new THREE.PlaneGeometry(400, 400).rotateX(-X), 0), ground, false));
    const rnd = seeded(21);
    const m = paint({ 0: { base: 0xcfcac2, shade: 0x79708e }, 1: { base: 0x9a949a, shade: 0x57506e }, 2: { base: 0xa8583e, shade: 0x5e2f4c }, 3: { base: 0xf0b428, shade: 0xa0622a }, 4: { base: 0x6b8fae, shade: 0x3d5078 }, 5: { base: 0xe9e6de, shade: 0x8a84a4 } }, { brush: 0.7 });
    const rub: Bit[] = [];
    for (let i = 0; i < 70; i++) {
      const a = rnd() * 6.283, r = 7 + rnd() * 26, s = 0.4 + rnd() * 1.5;
      const near = Math.sin(a) * r * 0.6 - 16;
      if (near > -12.5 && Math.abs(Math.cos(a) * r) < 11) continue;
      rub.push({ g: box(s * 1.6, s * 0.8, s), m: rnd() < 0.7 ? 0 : rnd() < 0.5 ? 2 : 1, at: [Math.cos(a) * r, s * 0.25, Math.sin(a) * r * 0.6 - 16], rot: [rnd() * 1.2, rnd() * 6, rnd() * 1.2] });
    }
    for (let i = 0; i < 22; i++) rub.push({ g: box(2.0, 2.4, 0.1), m: 5, at: [-26 + i * 2.5, 1.2, -34] }, { g: box(2.0, 0.3, 0.12), m: 3, at: [-26 + i * 2.5, 2.2, -33.95] });
    for (let i = 0; i < 12; i++) {
      const h = 7 + rnd() * 16;
      rub.push({ g: box(6 + rnd() * 4, h, 6), m: i % 3 === 0 ? 4 : i % 2 ? 5 : 0, at: [-62 + i * 11, h / 2, -62 - rnd() * 14] });
    }
    g.add(mesh(merge(rub), m));
    const cell = merge([{ g: box(2.3, 0.3, 2.3), m: 0, at: [0, 1.0, 0] }, { g: box(2.3, 2.0, 0.18), m: 0, at: [0, 0, 1.05] }, { g: box(0.24, 2.0, 0.24), m: 1, at: [1.0, 0, -0.9] }, { g: box(0.24, 2.0, 0.24), m: 1, at: [-1.0, 0, -0.9] }, { g: box(1.1, 0.95, 0.06), m: 4, at: [0, 0.1, 1.16] }, { g: box(1.25, 0.08, 0.14), m: 1, at: [0, -0.42, 1.18] }]);
    const nx = 6, ny = 8, nz = 3;
    this.blocks = new THREE.InstancedMesh(cell, m, nx * ny * nz);
    for (let k = 0; k < nz; k++) for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) this.home.push({ p: new THREE.Vector3((i - nx / 2 + 0.5) * 2.3, 1.15 + j * 2.3, -14 - k * 2.3), s: 1, r: [rnd() * 4 - 2, rnd() * 4 - 2, rnd() * 4 - 2], t: 0.1 + (nx - i) * 0.05 + (ny - j) * 0.075 + rnd() * 0.22 + k * 0.1 });
    this.blocks.frustumCulled = false;
    this.blocks.layers.enable(1);
    g.add(this.blocks);
    this.fall(-1);
  }
  fall(t: number): void {
    const M = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), p = new THREE.Vector3(), s = new THREE.Vector3(1, 1, 1);
    this.home.forEach((h, i) => {
      const u = Math.max(0, t - h.t);
      p.copy(h.p);
      const drop = 0.5 * 9 * u * u;
      p.y = Math.max(0.5 + (i % 5) * 0.35 * Math.min(1, u), h.p.y - drop);
      const land = p.y > h.p.y - drop + 0.001 ? Math.sqrt((2 * (h.p.y - 0.6)) / 9) : u;
      p.x += (h.p.x * 0.18 + h.r[0] * 0.5) * land;
      p.z += (1.2 + h.r[1] * 0.6) * land;
      e.set(h.r[0] * land * 0.9, h.r[1] * land * 0.6, h.r[2] * land * 0.9);
      this.blocks.setMatrixAt(i, M.compose(p, q.setFromEuler(e), s));
    });
    this.blocks.instanceMatrix.needsUpdate = true;
  }
}

export class Room {
  readonly group = new THREE.Group();
  readonly hand = new THREE.Group();
  readonly second = new THREE.Group();
  readonly quilt: THREE.Mesh;
  readonly pane: THREE.ShaderMaterial;
  constructor() {
    const g = this.group;
    const m = paint({
      0: { base: 0xc9bd8a, shade: 0x5f6484 }, 1: { base: 0xe4dcc6, shade: 0x6e7198 }, 2: { base: 0x8a6446, shade: 0x463a5a }, 3: { base: 0xf2efe6, shade: 0x8088b4 }, 4: { base: 0x5b7fae, shade: 0x344678 }, 5: { base: 0xc7564a, shade: 0x6a3058 }, 6: { base: 0x3a3846, shade: 0x22213a }, 7: { base: 0xe2b464, shade: 0x86604e }, 8: { base: 0x6a9a72, shade: 0x36536a }, 9: { base: 0xd9d3c8, shade: 0x6c6f96 },
    }, { dry: true, brush: 1.4, paint: `if(vMat<.5&&N.y>.5){vec2 q=vWorld.xz;float s=step(.49,abs(fract(q.x/1.8)-.5));float st=.94+.06*step(.5,fract(q.y*60.));base*=st;base=mix(base,vec3(.22,.33,.27),step(.482,abs(fract(q.x/1.82+.25)-.5)));}` });
    const list: Bit[] = [
      { g: box(9, 0.1, 6), m: 0, at: [0, -0.05, 0] },
      { g: box(9, 3, 0.1), m: 1, at: [0, 1.5, -2.6] },
      { g: box(0.1, 3, 6), m: 1, at: [-3.6, 1.5, 0] }, { g: box(0.1, 3, 6), m: 1, at: [4.1, 1.5, 0] },
      { g: box(9, 0.1, 0.14), m: 2, at: [0, 2.1, -2.54] }, { g: box(9, 0.12, 0.12), m: 2, at: [0, 0.06, -2.54] }, { g: box(9, 0.1, 6), m: 2, at: [0, 2.95, 0] },
      ...[-1.2, 1.35].map((x) => ({ g: box(0.13, 3, 0.16), m: 2, at: [x, 1.5, -2.54] as V3 })),
      { g: box(1.9, 1.5, 0.06), m: 9, at: [2.45, 0.95, -2.52] }, { g: box(0.05, 1.5, 0.1), m: 2, at: [2.4, 0.95, -2.49] },
      { g: box(1.2, 0.66, 0.55), m: 2, at: [-2.6, 0.33, -2.15] }, { g: box(1.22, 0.05, 0.6), m: 2, at: [-2.6, 0.68, -2.15] }, { g: box(0.42, 0.34, 0.32, 0.03), m: 6, at: [-2.75, 0.87, -2.15] }, { g: box(0.2, 0.26, 0.03), m: 3, at: [-2.2, 0.83, -2.2], rot: [-0.2, 0.2, 0] }, { g: box(0.15, 0.2, 0.034), m: 4, at: [-2.2, 0.835, -2.195], rot: [-0.2, 0.2, 0] },
      { g: plump(1.05, 0.13, 2.0, 0.06, 0.012), m: 3, at: [0.2, 0.07, 0.1] }, { g: pillow(0.27, 0.17, 0.075, 0.055), m: 9, at: [0.2, 0.19, -0.72] },
      { g: cyl(0.42, 0.04, 28), m: 2, at: [-1.7, 0.3, 0.6] }, { g: cyl(0.04, 0.28, 10), m: 2, at: [-1.95, 0.14, 0.6] }, { g: cyl(0.04, 0.28, 10), m: 2, at: [-1.45, 0.14, 0.6] }, { g: cyl(0.045, 0.09, 14), m: 8, at: [-1.62, 0.365, 0.68] },
      { g: cyl(0.2, 0.05, 28), m: 3, at: [0.35, 2.42, -2.52], rot: [X, 0, 0] }, { g: new THREE.TorusGeometry(0.205, 0.022, 8, 32), m: 2, at: [0.35, 2.42, -2.5] },
      ...Array.from({ length: 12 }, (_, i) => ({ g: box(0.012, i % 3 ? 0.02 : 0.04, 0.01), m: 6, at: [0.35 + Math.sin((i / 12) * 6.283) * 0.165, 2.42 + Math.cos((i / 12) * 6.283) * 0.165, -2.49] as V3, rot: [0, 0, (-i / 12) * 6.283] as V3 })),
      { g: box(0.016, 0.1, 0.01), m: 6, at: [0.318, 2.455, -2.487], rot: [0, 0, 0.75] }, { g: box(0.012, 0.145, 0.01), m: 6, at: [0.35, 2.49, -2.487] },
    ];
    g.add(mesh(merge(list), m));
    this.hand.add(mesh(merge([{ g: box(0.007, 0.16, 0.008), m: 5, at: [0, 0.06, 0] }]), m));
    this.hand.position.set(0.35, 2.42, -2.48);
    g.add(this.hand);
    this.pane = paint({ 0: { base: 0x6d86c8, glow: 0.5 }, 1: { base: 0x4a3a40, shade: 0x2a2440 } }, { dry: true });
    g.add(mesh(merge([{ g: box(1.7, 1.15, 0.03), m: 0, at: [0.1, 1.5, -2.55] }, { g: box(0.05, 1.2, 0.07), m: 1, at: [0.1, 1.5, -2.53] }, { g: box(1.8, 0.06, 0.08), m: 1, at: [0.1, 0.91, -2.53] }, { g: box(1.8, 0.06, 0.08), m: 1, at: [0.1, 2.08, -2.53] }, { g: box(0.05, 1.2, 0.07), m: 1, at: [-0.78, 1.5, -2.53] }, { g: box(0.05, 1.2, 0.07), m: 1, at: [0.98, 1.5, -2.53] }]), this.pane, false));
    this.second.add(mesh(merge([
      { g: box(1.1, 0.05, 0.55), m: 2, at: [0, 0.68, 0] }, { g: box(0.05, 0.68, 0.5), m: 2, at: [-0.5, 0.34, 0] }, { g: box(0.32, 0.66, 0.5), m: 2, at: [0.36, 0.33, 0] },
      { g: box(1.1, 0.03, 0.26), m: 2, at: [0, 1.05, -0.14] },
      ...Array.from({ length: 9 }, (_, i) => ({ g: box(0.045, 0.2 + (i % 3) * 0.03, 0.17), m: [4, 5, 7, 8, 6][i % 5]!, at: [-0.42 + i * 0.06, 1.18, -0.14] as V3 })),
      { g: ball(0.036, 10), m: 3, at: [0.32, 1.1, -0.1] }, { g: ball(0.09, 12), m: 2, at: [0.1, 0.76, 0.05], scale: [1.3, 0.8, 1] },
      { g: box(0.5, 0.05, 0.42, 0.02), m: 4, at: [0.0, 0.42, 0.62] }, { g: cyl(0.03, 0.4, 8), m: 6, at: [0, 0.2, 0.62] },
    ]), m));
    this.second.position.set(2.5, 0, -2.0);
    g.add(this.second);
    const q = new THREE.PlaneGeometry(1.35, 1.45, 28, 28).rotateX(-X);
    const P = q.getAttribute("position");
    for (let i = 0; i < P.count; i++) {
      const x = P.getX(i), z = P.getZ(i);
      const body = Math.exp(-(x * x) / 0.06) * 0.13 * Math.min(1, Math.max(0, (0.72 - z) / 0.3));
      P.setY(i, 0.17 + body + Math.sin(x * 9 + z * 4) * 0.008 - Math.max(0, Math.abs(x) - 0.5) * 0.7);
    }
    q.computeVertexNormals();
    this.quilt = mesh(dress(q, 0), material({ kind: "cel", side: THREE.DoubleSide, inks: { 0: { base: 0xe9a9a0, shade: 0x8a5c94 }, 1: { base: 0xfdf3e4, shade: 0x9a90bc } }, paint: "float dt=step(length(fract(vLocal.xz*5.)-.5),.2);base=mix(base,uBase[1],dt);shade=mix(shade,uShade[1],dt);" }));
    this.quilt.position.set(0.2, 0, 0.42);
    g.add(this.quilt);
    void [lathe, tube, sheet];
  }
}
