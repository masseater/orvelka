import * as THREE from "three";
import { ball, box, cyl, lathe, merge, mesh, tube, type V3 } from "../geom.ts";
import { dress, material } from "../shade.ts";
import { cushion } from "../props.ts";
import { plump } from "../soft.ts";
import { board, paint, printed, sheet } from "./prop.ts";

const X = Math.PI / 2;
export const KNOB: V3 = [0.53, 0.93, 0.32];

export class Cabin {
  readonly group = new THREE.Group();
  readonly room = new THREE.Group();
  readonly front = new THREE.Group();
  readonly cushion = new THREE.Group();
  readonly button: THREE.ShaderMaterial;
  readonly knob: THREE.Mesh;
  readonly lamp: THREE.ShaderMaterial;
  readonly bag = new THREE.Group();
  readonly wall: THREE.ShaderMaterial;

  constructor() {
    const inks = {
      0: { base: 0xe9ae3a, shade: 0x8e5a34 }, 1: { base: 0x50525f, shade: 0x2c2b3b }, 2: { base: 0x9a5f42, shade: 0x553049 }, 3: { base: 0xc7402f, shade: 0x74233c }, 4: { base: 0xb7bac4, shade: 0x66677f }, 5: { base: 0x26252f, shade: 0x15141d }, 6: { base: 0xe9e2cf, shade: 0x988da2 }, 7: { base: 0x5e8f7a, shade: 0x355060 },
    };
    this.wall = paint(inks, {
      dry: true, brush: 3.2,
      paint: `if(vMat<.5){float ru=smoothstep(.56,.74,fbm(vLocal*vec3(5.,2.5,5.)));base=mix(base,base*vec3(.72,.62,.55),ru*.8);vec2 rv=abs(fract(vec2(vLocal.x+vLocal.z,vLocal.y)*3.2)-.5);float bolt=step(length(rv),.05);base=mix(base,base*.55,bolt);}
      if(vMat>1.5&&vMat<2.5){float sq=smoothstep(.44,.5,abs(fract(vLocal.x*5.)-.5));base*=1.-sq*.3;float tp=step(abs(vLocal.x-.13),.075)*step(abs(vLocal.y-.98+vLocal.x*.3),.03);base=mix(base,vec3(.72,.74,.76),tp);}`,
    });
    const w = this.wall;
    const S = (list: Parameters<typeof merge>[0]): THREE.Mesh => mesh(merge(list), w);
    this.room.add(S([
      { g: box(1.7, 1.7, 0.08), m: 0, at: [0, 0.95, -0.56] },
      { g: box(0.08, 1.7, 1.5), m: 0, at: [-0.74, 0.95, 0.05], rot: [0, 0.12, 0] },
      { g: box(0.08, 1.7, 1.5), m: 0, at: [0.74, 0.95, 0.05], rot: [0, -0.12, 0] },
      { g: box(1.8, 0.08, 1.6), m: 1, at: [0, 1.62, 0] },
      { g: box(1.8, 0.08, 1.6), m: 1, at: [0, 0.06, 0] },
      { g: plump(0.62, 0.86, 0.13, 0.055, 0.018), m: 2, at: [0, 0.98, -0.34], rot: [-0.12, 0, 0] },
      { g: plump(0.36, 0.24, 0.11, 0.05, 0.012), m: 2, at: [0, 1.46, -0.41], rot: [-0.12, 0, 0] },
      { g: plump(0.7, 0.16, 0.62, 0.06), m: 2, at: [0, 0.4, -0.02] },
      { g: box(0.72, 0.3, 0.6), m: 1, at: [0, 0.2, -0.04] },
      ...[-0.42, 0.42].map((x) => ({ g: plump(0.105, 0.1, 0.5, 0.045), m: 5, at: [x, 0.68, 0] as V3 })),
      { g: tube([[-0.17, 1.3, -0.3], [-0.16, 1.02, -0.22], [-0.2, 0.62, -0.1]], 0.02), m: 3 }, { g: tube([[0.17, 1.3, -0.3], [0.2, 1.0, -0.22], [0.26, 0.62, -0.12]], 0.02), m: 3 },
      { g: tube([[-0.62, 0.2, -0.45], [-0.62, 1.5, -0.45], [-0.3, 1.56, -0.45], [0.55, 1.56, -0.45]], 0.028), m: 3 },
      { g: tube([[-0.54, 0.2, -0.47], [-0.54, 1.42, -0.47], [0.62, 1.42, -0.47], [0.62, 0.2, -0.47]], 0.022), m: 4 },
      { g: box(0.18, 0.42, 0.3, 0.02), m: 1, at: [0.64, 0.98, 0.18] }, { g: box(0.18, 0.36, 0.3, 0.02), m: 1, at: [-0.64, 0.95, 0.18] },
      ...[0, 1, 2].map((i) => ({ g: cyl(0.045, 0.03, 18), m: 6, at: [0.545, 1.12 - i * 0.12, 0.12 + (i % 2) * 0.1] as V3, rot: [0, 0, X] as V3 })),
      ...[0, 1, 2, 3].map((i) => ({ g: cyl(0.012, 0.14, 8), m: 4, at: [-0.5, 1.06, 0.06 + i * 0.07] as V3, rot: [0, 0, 0.6 - (i % 2) * 0.5] as V3 })),
      ...[0, 1, 2, 3].map((i) => ({ g: ball(0.022, 10), m: [3, 7, 6, 3][i]!, at: [-0.54 + (i % 2) * 0.045, 1.12, 0.06 + i * 0.07] as V3 })),
      { g: cyl(0.2, 0.05, 24), m: 1, at: [0.0, 1.59, 0.12] },
      { g: tube([[-0.3, 1.58, 0.42], [-0.3, 1.46, 0.42], [-0.1, 1.46, 0.42], [-0.1, 1.58, 0.42]], 0.016), m: 4 }, { g: tube([[0.3, 1.58, 0.42], [0.3, 1.46, 0.42], [0.1, 1.46, 0.42], [0.1, 1.58, 0.42]], 0.016), m: 4 },
      { g: box(0.3, 0.3, 0.05, 0.02), m: 1, at: [-0.5, 1.28, -0.5] },
    ]));
    this.lamp = material({ kind: "paint", dry: true, inks: { 0: { base: 0xfff0c8, glow: 1 } } });
    const l = mesh(cyl(0.155, 0.03, 24), this.lamp, false);
    l.position.set(0, 1.56, 0.12);
    this.room.add(l);
    this.button = material({ kind: "cel", inks: { 0: { base: 0xe3362c, shade: 0x96203a, hi: 0xffb0a0, gloss: 1 }, 1: { base: 0xf0c22e, shade: 0xa4702c } }, paint: "" });
    const base = mesh(dress(box(0.02, 0.17, 0.17, 0.006), 1), this.button);
    this.knob = mesh(merge([{ g: cyl(0.058, 0.05, 24, 0.052), m: 0, at: [-0.025, 0, 0], rot: [0, 0, X] }]), this.button);
    for (const b of [base, this.knob]) {
      b.position.set(...KNOB);
      this.room.add(b);
    }
    const label = sheet(512, 200, (c, W, H) => {
      c.fillStyle = "#fff8e6";
      c.fillRect(0, 0, W, H);
      c.strokeStyle = "#c4281f";
      c.lineWidth = 14;
      c.strokeRect(10, 10, W - 20, H - 20);
      c.fillStyle = "#c4281f";
      c.font = "118px Yusei";
      c.textAlign = "center";
      c.textBaseline = "middle";
      c.fillText("さわるな", W / 2, H * 0.54);
    });
    this.room.add(board(0.26, 0.1, printed(label, { cel: true, line: 0.4 }), [0.525, 1.07, 0.33], [0, -X, 0.03]));
    const pad = cushion();
    pad.position.y = -0.0065;
    this.cushion.add(pad);
    this.cushion.position.set(0, 0.52, 0.02);
    this.room.add(this.cushion);
    this.bag.add(mesh(merge([{ g: lathe(new THREE.SplineCurve([[0, -0.165], [0.05, -0.16], [0.081, -0.125], [0.087, -0.055], [0.077, 0.005], [0.048, 0.05], [0.023, 0.077], [0.025, 0.092], [0.046, 0.124]].map(([x, y]) => new THREE.Vector2(x, y))).getPoints(40).map((q) => [q.x, q.y]), 30), m: 6 }]), w));
    this.bag.position.set(-0.42, 1.3, 0.3);
    this.room.add(this.bag);
    this.group.add(this.room);

    const ring = new THREE.Shape();
    ring.moveTo(-1.6, -1.6);
    ring.lineTo(1.6, -1.6);
    ring.lineTo(1.6, 1.6);
    ring.lineTo(-1.6, 1.6);
    ring.closePath();
    const hole = new THREE.Path();
    hole.absarc(0, 0, 0.36, 0, Math.PI * 2, true);
    ring.holes.push(hole);
    const plate = new THREE.ExtrudeGeometry(ring, { depth: 0.06, bevelEnabled: false, curveSegments: 40 });
    this.front.add(S([
      { g: plate, m: 0, at: [0, 0.94, 0.7] },
      { g: new THREE.TorusGeometry(0.375, 0.032, 12, 44), m: 1, at: [0, 0.94, 0.7] },
      { g: new THREE.TorusGeometry(0.44, 0.018, 8, 44), m: 5, at: [0, 0.94, 0.695] },
      ...Array.from({ length: 12 }, (_, i) => ({ g: cyl(0.016, 0.03, 8), m: 4, at: [Math.cos((i / 12) * 6.283) * 0.41, 0.94 + Math.sin((i / 12) * 6.283) * 0.41, 0.69] as V3, rot: [X, 0, 0] as V3 })),
      { g: tube([[-0.5, 0.6, 0.66], [-0.55, 0.6, 0.58], [-0.55, 1.25, 0.58], [-0.5, 1.25, 0.66]], 0.02), m: 4 },
      { g: tube([[0.5, 0.6, 0.66], [0.55, 0.6, 0.58], [0.55, 1.25, 0.58], [0.5, 1.25, 0.66]], 0.02), m: 4 },
    ]));
    this.group.add(this.front);
  }
}
