import * as THREE from "three";
import { ball, box, cyl, lathe, merge, mesh, tube, type V3 } from "../geom.ts";
import { type Ink, dress } from "../shade.ts";
import { board, paint, printed, seeded, sheet } from "./prop.ts";

type Bit = Parameters<typeof merge>[0][number];
const X = Math.PI / 2;

export class Garage {
  readonly group = new THREE.Group();
  readonly shutter: THREE.Group = new THREE.Group();
  readonly bulbs: THREE.ShaderMaterial;
  readonly glass: THREE.ShaderMaterial;
  readonly wall: THREE.ShaderMaterial;
  readonly notice = new THREE.Group();
  readonly fanBlade = new THREE.Group();
  readonly dates: THREE.Mesh;
  readonly chair = new THREE.Group();

  constructor(flyer: THREE.Texture) {
    const g = this.group;
    const floor = paint({ 0: { base: 0x9a948c, shade: 0x5c5470, extra: [0.5, 0, 1, 0.3] } }, {
      dry: true, brush: 0.6,
      paint: `vec2 gp=vWorld.xz;float st=smoothstep(.52,.72,fbm2(gp*.5+3.));base*=1.-st*.45;shade*=1.-st*.35;
        float ln=step(abs(abs(gp.x)-3.6),.07)*step(abs(gp.y),6.);base=mix(base,vec3(.92,.74,.25),ln*smoothstep(.36,.5,fbm2(gp*2.)+.08)*.8);
        vec2 sl=abs(fract(gp/3.)-.5);float jt=step(.493,max(sl.x,sl.y));base*=1.-jt*.3;`,
    });
    g.add(mesh(dress(new THREE.PlaneGeometry(60, 60).rotateX(-X), 0), floor, false));
    this.wall = paint({
      0: { base: 0x8d9a98, shade: 0x4d5670 }, 1: { base: 0x59606e, shade: 0x33354f }, 2: { base: 0x6e8f7c, shade: 0x3d5662 }, 3: { base: 0xc9b48c, shade: 0x7e6470 }, 4: { base: 0x35343f, shade: 0x1f1d2b }, 5: { base: 0xc2452f, shade: 0x70263f }, 6: { base: 0xe0a92f, shade: 0x8c5836 }, 7: { base: 0x4a78a0, shade: 0x2c416c }, 8: { base: 0xb9bcc4, shade: 0x686a86 }, 9: { base: 0x8a5a3c, shade: 0x4e3044 }, 10: { base: 0xe8e2d2, shade: 0x9a92a8 },
    }, { dry: true, brush: 0.8, paint: `if(vMat<.5){float rb=abs(fract((vLocal.x+vLocal.z)*1.9)-.5);float r1=smoothstep(.08,.2,rb);base*=.84+.16*r1;shade*=.84+.16*r1;float ru=smoothstep(.55,.75,fbm(vLocal*vec3(.9,.3,.9)+3.));base=mix(base,vec3(.50,.34,.27),ru*.5);
      float lo=step(vLocal.y,1.25);base=mix(base,vec3(.33,.45,.42)*(.84+.16*r1),lo);shade=mix(shade,vec3(.18,.24,.32),lo);}` });
    const W = 9, H = 7.4, Z = 7;
    const rnd = seeded(3);
    const list: Bit[] = [
      { g: box(W * 2, H, 0.2), m: 0, at: [0, H / 2, -Z] },
      { g: box(0.2, H, Z * 2), m: 0, at: [-W, H / 2, 0] },
      { g: box(0.2, H, Z * 2), m: 0, at: [W, H / 2, 0] },
      { g: box(W * 2, 0.2, Z * 2), m: 1, at: [0, H, 0] },
      { g: box(W - 4.5, H, 0.24), m: 0, at: [-(W + 4.5) / 2, H / 2, Z] },
      { g: box(W - 4.5, H, 0.24), m: 0, at: [(W + 4.5) / 2, H / 2, Z] },
      { g: box(9, H - 5.4, 0.24), m: 0, at: [0, 5.4 + (H - 5.4) / 2, Z] },
      { g: box(0.25, 5.4, 0.4), m: 6, at: [-4.55, 2.7, Z] }, { g: box(0.25, 5.4, 0.4), m: 6, at: [4.55, 2.7, Z] }, { g: box(9.3, 0.3, 0.44), m: 6, at: [0, 5.45, Z] },
      ...[-6, -2, 2, 6].map((x) => ({ g: box(0.22, 0.42, Z * 2), m: 1, at: [x, H - 0.3, 0] as V3 })),
      ...[-4.6, 0, 4.6].map((z) => ({ g: box(W * 2, 0.32, 0.2), m: 1, at: [0, H - 0.62, z] as V3 })),
      { g: box(4.6, 0.12, 1.1), m: 9, at: [-5.6, 1.05, -6.2] }, { g: box(0.14, 1.0, 0.9), m: 1, at: [-7.7, 0.5, -6.2] }, { g: box(0.14, 1.0, 0.9), m: 1, at: [-3.5, 0.5, -6.2] }, { g: box(4.2, 0.08, 0.9), m: 1, at: [-5.6, 0.35, -6.2] },
      { g: box(0.5, 0.28, 0.3, 0.04), m: 7, at: [-4.2, 1.26, -5.95] }, { g: box(0.18, 0.4, 0.18), m: 7, at: [-4.2, 1.5, -5.95] },
      { g: box(4.2, 2.1, 0.08), m: 3, at: [-5.6, 2.75, -6.86] },
      ...Array.from({ length: 13 }, (_, i) => ({ g: box(0.09 + (i % 3) * 0.05, 0.55 + (i % 4) * 0.24, 0.07), m: i % 5 === 0 ? 5 : i % 3 === 0 ? 4 : 8, at: [-7.4 + i * 0.3, 2.95 - (i % 4) * 0.1, -6.78] as V3, rot: [0, 0, (i % 2 ? 1 : -1) * 0.04] as V3 })),
      ...Array.from({ length: 6 }, (_, i) => ({ g: new THREE.TorusGeometry(0.1 + (i % 3) * 0.035, 0.025, 8, 16), m: 8, at: [-7.3 + i * 0.34, 2.05, -6.78] as V3 })),
      { g: box(4.4, 0.08, 0.8), m: 1, at: [4.9, 1.0, -6.5] }, { g: box(4.4, 0.08, 0.8), m: 1, at: [4.9, 2.1, -6.5] }, { g: box(4.4, 0.08, 0.8), m: 1, at: [4.9, 3.2, -6.5] }, { g: box(4.4, 0.08, 0.8), m: 1, at: [4.9, 4.3, -6.5] },
      ...[2.75, 7.05].map((x) => ({ g: box(0.09, 4.4, 0.8), m: 1, at: [x, 2.2, -6.5] as V3 })),
      ...Array.from({ length: 22 }, (_, i) => {
        const y = [1.04, 2.14, 3.24, 4.34][i % 4]!, h = 0.35 + rnd() * 0.5, w = 0.3 + rnd() * 0.5;
        return { g: i % 5 === 2 ? cyl(w * 0.42, h, 14) : box(w, h, 0.5, 0.03), m: [3, 5, 7, 6, 4, 10, 2][Math.floor(rnd() * 7)]!, at: [3.1 + Math.floor(i / 4) * 0.68 + rnd() * 0.15, y + h / 2, -6.5 + rnd() * 0.1] as V3, rot: [0, (rnd() - 0.5) * 0.3, 0] as V3 };
      }),
      ...[[7.9, -4.6, 5], [8.0, -3.5, 7], [7.2, -4.0, 7], [-8.1, 3.8, 5], [-8.1, 4.9, 6]].flatMap(([x, z, m]) => [{ g: cyl(0.48, 1.35, 20), m: m!, at: [x!, 0.68, z!] as V3 }, { g: cyl(0.5, 0.06, 20), m: 8, at: [x!, 0.5, z!] as V3 }, { g: cyl(0.5, 0.06, 20), m: 8, at: [x!, 0.92, z!] as V3 }, { g: cyl(0.49, 0.05, 20), m: 8, at: [x!, 1.36, z!] as V3 }]),
      ...[0, 1, 2, 3].map((i) => ({ g: new THREE.TorusGeometry(0.62, 0.25, 12, 26), m: 4, at: [7.7, 0.25 + i * 0.46, 1.6 + Math.sin(i * 3) * 0.1] as V3, rot: [X, 0, 0] as V3 })),
      { g: new THREE.TorusGeometry(0.62, 0.25, 12, 26), m: 4, at: [8.5, 0.85, 3.2], rot: [0, X, 0.0] },
      { g: tube([[-1.2, H, -3], [-1.2, 5.6, -3]], 0.05), m: 8 }, { g: box(0.34, 0.5, 0.3, 0.05), m: 6, at: [-1.2, 5.5, -3] }, { g: new THREE.TorusGeometry(0.16, 0.05, 8, 16, 4.6), m: 8, at: [-1.2, 5.05, -3] },
      { g: box(0.9, 1.25, 0.14, 0.03), m: 10, at: [2.0, 3.0, -6.86] }, { g: box(0.72, 0.5, 0.05), m: 7, at: [2.0, 3.32, -6.77] },
      { g: cyl(0.42, 0.1, 28), m: 10, at: [0.5, 4.75, -6.84], rot: [X, 0, 0] }, { g: new THREE.TorusGeometry(0.43, 0.045, 8, 32), m: 4, at: [0.5, 4.75, -6.8] }, { g: box(0.04, 0.3, 0.03), m: 4, at: [0.5, 4.88, -6.77] }, { g: box(0.22, 0.04, 0.03), m: 4, at: [0.6, 4.75, -6.77] },
      { g: box(2.2, 0.16, 0.6), m: 9, at: [-7.6, 0.55, 0.2] }, { g: box(0.1, 0.5, 0.5), m: 1, at: [-8.5, 0.28, 0.2] }, { g: box(0.1, 0.5, 0.5), m: 1, at: [-6.7, 0.28, 0.2] },
      { g: tube([[-8.85, 5.6, -5], [-8.85, 5.6, 5], [-8.85, 1.2, 5]], 0.07), m: 8 }, { g: tube([[8.85, 6.0, -5], [8.85, 6.0, 5.6]], 0.09), m: 5 },
      { g: box(0.7, 1.0, 0.24, 0.04), m: 8, at: [-3.0, 1.9, -6.84] }, { g: box(0.3, 0.2, 0.08), m: 5, at: [-3.0, 2.1, -6.7] },
    ];
    g.add(mesh(merge(list), this.wall));
    const safe = sheet(1024, 200, (c, w, h) => {
      c.fillStyle = "#f4f1e6";
      c.fillRect(0, 0, w, h);
      c.fillStyle = "#2f8a4e";
      c.fillRect(0, 0, w, 14);
      c.fillRect(0, h - 14, w, 14);
      c.fillRect(w / 2 - 62, h / 2 - 20, 124, 40);
      c.fillRect(w / 2 - 20, h / 2 - 62, 40, 124);
      c.font = "118px ZenK";
      c.textAlign = "center";
      c.textBaseline = "middle";
      c.fillText("安全", w * 0.25, h * 0.52);
      c.fillText("第一", w * 0.75, h * 0.52);
    });
    g.add(board(5.2, 1.0, printed(safe), [0.4, 5.95, -6.86]));
    const cal = sheet(256, 300, (c, w, h) => {
      c.fillStyle = "#fffdf5";
      c.fillRect(0, 0, w, h);
      c.fillStyle = "#c23a2e";
      c.font = "60px ZenK";
      c.textAlign = "center";
      c.fillText("出 番", w / 2, 60);
      c.fillStyle = "#33303c";
      c.font = "24px ZenB";
      for (let i = 0; i < 30; i++) c.fillText(String(i + 1), 28 + (i % 7) * 33, 110 + Math.floor(i / 7) * 40);
      c.strokeStyle = "#c23a2e";
      c.lineWidth = 5;
      for (const i of [5, 9, 16, 19, 23]) {
        c.beginPath();
        c.arc(28 + (i % 7) * 33, 102 + Math.floor(i / 7) * 40, 17, 0, 7);
        c.stroke();
      }
    });
    this.dates = board(0.75, 0.88, printed(cal), [-1.6, 2.6, -6.86]);
    g.add(this.dates);
    g.add(board(0.6, 0.84, printed(flyer), [3.0, 2.5, -5.98 - 0.88], [0, 0, -0.05]));

    const slat = paint({ 0: { base: 0xa9b2ae, shade: 0x5c6680 } }, { dry: true, paint: `float sl=fract(vLocal.y*3.4);float e=smoothstep(.0,.12,sl)*smoothstep(1.,.8,sl);base*=.72+.28*e;shade*=.72+.28*e;` });
    this.shutter.add(mesh(box(9, 5.4, 0.1), slat));
    this.shutter.add(mesh(merge([{ g: box(9, 0.16, 0.2), m: 0, at: [0, -2.7, 0] }]), slat));
    this.shutter.position.set(0, 2.7, Z);
    g.add(this.shutter);

    this.glass = paint({ 0: { base: 0xfff2d0, glow: 0.8 }, 1: { base: 0x4a5060, shade: 0x2c2e44 } });
    g.add(mesh(merge([
      ...[0, 1, 2].map((i) => ({ g: box(0.06, 1.3, 2.2), m: 0, at: [-8.88, 4.5, -3.4 + i * 3.4] as V3 })),
      ...[0, 1, 2].flatMap((i) => [{ g: box(0.1, 1.4, 0.08), m: 1, at: [-8.84, 4.5, -3.4 + i * 3.4] as V3 }, { g: box(0.1, 0.08, 2.3), m: 1, at: [-8.84, 4.5, -3.4 + i * 3.4] as V3 }, { g: box(0.1, 0.1, 2.4), m: 1, at: [-8.84, 5.2, -3.4 + i * 3.4] as V3 }, { g: box(0.1, 0.1, 2.4), m: 1, at: [-8.84, 3.8, -3.4 + i * 3.4] as V3 }]),
    ]), this.glass, false));
    this.bulbs = paint({ 0: { base: 0xffe6b0, glow: 1 }, 1: { base: 0x3f6a5a, shade: 0x243a44 }, 2: { base: 0x2c2c36, shade: 0x1a1924 } });
    for (const [x, z] of [[-4.2, -2.6], [3.6, -1.6]] as [number, number][]) {
      const l = new THREE.Group();
      l.add(mesh(merge([
        { g: lathe([[0.1, 0.32], [0.16, 0.26], [0.72, -0.12], [0.75, -0.16]], 28), m: 1 },
        { g: ball(0.17, 14), m: 0, at: [0, -0.12, 0] },
        { g: cyl(0.02, 1.7, 6), m: 2, at: [0, 1.15, 0] },
      ]), this.bulbs, false));
      l.position.set(x, 5.4, z);
      g.add(l);
    }
    this.chair.add(mesh(merge([{ g: box(0.46, 0.05, 0.44, 0.02), m: 7, at: [0, 0.45, 0] }, { g: box(0.44, 0.4, 0.04, 0.02), m: 7, at: [0, 0.82, -0.2], rot: [-0.12, 0, 0] }, ...[[-0.2, 0.18], [0.2, 0.18], [-0.2, -0.2], [0.2, -0.2]].map(([x, z]) => ({ g: cyl(0.018, 0.46, 8), m: 8, at: [x!, 0.23, z!] as V3 }))]), this.wall));
    g.add(this.chair);
    this.chair.position.set(2.6, 0, 1.2);
    void ({} as Ink);
  }

  open(k: number): void {
    this.shutter.position.y = 2.7 + 5.4 * k;
    this.shutter.visible = k < 0.98;
  }

  lit(bulb: number, day: number): void {
    this.bulbs.uniforms.uKind!.value[0].y = Math.max(0.02, bulb);
    this.glass.uniforms.uKind!.value[0].y = Math.max(0.02, day);
  }
}
