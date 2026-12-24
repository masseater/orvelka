import * as THREE from "three";
import type { V3 } from "./kit.ts";
import { dress, material } from "./shade.ts";
import { mesh, pillow } from "./geom.ts";
import { printed } from "./sets/prop.ts";
import type { World } from "./world.ts";

export function leaf(w: number, h: number, bend: number, tex: THREE.Texture, line = 0.7): THREE.Mesh {
  const g = new THREE.PlaneGeometry(w, h, 14, 14);
  const P = g.getAttribute("position");
  for (let i = 0; i < P.count; i++) {
    const x = P.getX(i), y = P.getY(i);
    P.setZ(i, -bend * x * x - bend * 0.25 * y * y + Math.sin(x * 9 + y * 5) * 0.004);
  }
  g.computeVertexNormals();
  const m = mesh(dress(g, 0), printed(tex, { cel: true, line, blank: true }), true);
  return m;
}

export function stick(o: THREE.Object3D, bone: THREE.Object3D, at: V3, rot: V3 = [0, 0, 0], unit = 1): void {
  bone.updateWorldMatrix(true, false);
  const p = new THREE.Vector3(...at).applyMatrix4(bone.matrixWorld);
  const q = new THREE.Quaternion();
  bone.getWorldQuaternion(q);
  o.position.copy(p);
  o.quaternion.copy(q).multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(...rot)));
  o.scale.setScalar(unit);
}

const DOWN = new THREE.Vector3(0, -1, 0);
export function fistTo(w: World, tip: THREE.Vector3, dir: V3, spin = 0, grip = 0.3): void {
  const f = w.hero.fist;
  f.pose({ R: { a: [0, 0, 0], b: [0, 0, 0], grip } });
  f.root.visible = true;
  const d = new THREE.Vector3(...dir).normalize();
  f.root.quaternion.setFromUnitVectors(DOWN, d).premultiply(new THREE.Quaternion().setFromAxisAngle(d, spin));
  const p = f.spot("tipsR", [0, -1.1, 0]);
  f.root.position.add(tip.clone().sub(p));
}
export function fistGo(w: World, at: THREE.Vector3, dir: V3, spin = 0, grip = 1): void {
  const f = w.hero.fist;
  f.pose({ R: { a: [0, 0, 0], b: [0, 0, 0], grip } });
  f.root.visible = true;
  const d = new THREE.Vector3(...dir).normalize();
  f.root.quaternion.setFromUnitVectors(DOWN, d).premultiply(new THREE.Quaternion().setFromAxisAngle(d, spin));
  const p = f.spot("wristR", [0, 0, 0]);
  f.root.position.add(at.clone().sub(p));
}

export function trail(w: World, pos: (t: number) => V3, t: number, o: { rate?: number; r?: number; dur?: number; seed?: number; up?: number; from?: number; till?: number; spread?: number } = {}): void {
  const rate = o.rate ?? 14, dur = o.dur ?? 1.0, sp = o.spread ?? 0.5;
  const last = Math.min(t, o.till ?? 1e9);
  for (let i = Math.max(Math.ceil((o.from ?? 0) * rate), Math.ceil((t - dur) * rate)); i / rate <= last; i++) {
    const t0 = i / rate, age = t - t0;
    if (age < 0) continue;
    const a = Math.abs(Math.sin(i * 12.99 + (o.seed ?? 0)) * 43758.5) % 1, b = Math.abs(Math.sin(i * 78.2 + (o.seed ?? 0)) * 24634.6) % 1;
    const p = pos(t0), k = 1 - Math.exp(-age * 3), r = (o.r ?? 0.5) * (0.45 + 1.1 * k) * (0.7 + 0.6 * a);
    w.fx.puff([p[0] + (a - 0.5) * sp * (1 + age * 2), p[1] + r * 0.5 + (o.up ?? 0.4) * k, p[2] + (b - 0.5) * sp * (1 + age * 2)], r, i + (o.seed ?? 0) * 13, age / (dur * (0.7 + 0.5 * b)), a > 0.7 ? 1 : 0);
  }
}

export function jets(w: World, k: number, t: number, o: { feet?: number; back?: number; color?: number; color2?: number } = {}): void {
  if (k <= 0.02) return;
  const { hero, fx } = w;
  const at = (b: string, a: V3, c: V3): [THREE.Vector3, THREE.Vector3] => {
    const p = hero.rig.spot(b, a), q = hero.rig.spot(b, c);
    return [p, q.sub(p)];
  };
  const back = o.back ?? 1, feet = o.feet ?? 0;
  if (back > 0) for (const s of [1, -1]) {
    const [p, d] = at("chest", [1.2 * s, -1.0, -3.75], [1.2 * s, -1.85, -4.25]);
    fx.flame(p, d, 2.1 * k * back, 0.34, t + s, k, o.color, o.color2);
  }
  if (feet > 0) for (const s of ["L", "R"]) {
    const [p, d] = at(`ankle${s}`, [0, -0.75, 0], [0, -1.75, 0]);
    fx.flame(p, d, 1.3 * k * feet, 0.3, t + (s === "L" ? 3 : 5), k, o.color, o.color2);
  }
}

export function boom(w: World, at: V3, t: number, o: { size?: number; seed?: number; dark?: boolean } = {}): void {
  if (t < 0) return;
  const { fx } = w, s = o.size ?? 1, sd = o.seed ?? 1;
  if (t < 0.13) fx.burst(at, 5.5 * s * (0.6 + t * 6), 0xffd070, 1, sd + Math.floor(t * 24), 13);
  else if (t < 0.3) fx.burst(at, 4.4 * s, 0xff8a3a, 1 - (t - 0.13) / 0.17, sd + 3, 9);
  fx.sparksOut(at, t, { n: 34, speed: 16 * s, dur: 0.9, color: 0xffb85a, seed: sd * 7, w: 0.09 * s });
  const n = 26;
  for (let i = 0; i < n; i++) {
    const h = (q: number): number => Math.abs(Math.sin(i * 12.9 + q * 78.2 + sd * 3.7) * 43758.5) % 1;
    const a = h(1) * 6.283, e = h(2) * 1.4 - 0.15, v = (2.2 + 3.4 * h(3)) * s, k = 1 - Math.exp(-t * 3.4);
    const p: V3 = [at[0] + Math.cos(a) * Math.cos(e) * v * k, at[1] + Math.sin(e) * v * k + t * 0.9 * s, at[2] + Math.sin(a) * Math.cos(e) * v * k];
    fx.puff(p, s * (0.7 + 1.1 * h(4)) * (0.35 + 0.95 * k), i + sd * 11, t / (1.5 + 1.2 * h(5)), o.dark && h(6) < 0.7 ? 2 : h(6) > 0.6 ? 1 : 0);
  }
}

export const cushion = (): THREE.Mesh => mesh(pillow(0.23, 0.205, 0.056, 0.036), material({
  inks: { 0: { base: 0xe86a6a, shade: 0xa83f5c }, 1: { base: 0xf6e4c8, shade: 0xb08c98 }, 2: { base: 0xc9474f, shade: 0x86304c } },
  paint: "if(vMat<.5&&vLocalN.y>.1){float dq=min(length(vLocal.xz),length(abs(vLocal.xz)-vec2(.122,.104)));float dk=1.-smoothstep(.0445,.0445+fwidth(dq)*1.4,dq);base=mix(base,uBase[1],dk);shade=mix(shade,uShade[1],dk);}",
}));
