import * as THREE from "three";
import { ball, box, lathe, merge, mesh, tube, type V3 } from "../geom.ts";
import { both } from "../acting.ts";
import { cushion, leaf, stick } from "../props.ts";
import { dress, material } from "../shade.ts";
import { printed, seeded, sheet } from "../sets/prop.ts";
import type { World } from "../world.ts";

export const v = (p: V3): THREE.Vector3 => new THREE.Vector3(...p);
export const porthole = (w: World): THREE.Vector3 => w.hero.rig.spot("hatch", [-1.98, 0, 0.56]);
export const belly = (w: World): THREE.Vector3 => {
  const h = w.hero.rig.bones.hatch!;
  h.parent!.updateWorldMatrix(true, false);
  return h.position.clone().add(v([-1.98, 0, 0.56])).applyMatrix4(h.parent!.matrixWorld);
};
export const into = (p: V3 | THREE.Vector3, at: V3, yaw: number): V3 => {
  const q = p instanceof THREE.Vector3 ? p : v(p), a = (yaw * Math.PI) / 180, x = q.x - at[0], z = q.z - at[2];
  return [x * Math.cos(a) - z * Math.sin(a), q.y - at[1], x * Math.sin(a) + z * Math.cos(a)];
};
export const eyesOf = (w: World): THREE.Vector3 => w.hero.rig.spot("head", [0, 0.98, 1.45]);

export const pad = (w: World): THREE.Mesh => w.prop("pad", "cel", cushion);

export const paperAd = (w: World): THREE.Mesh => w.prop("ad", "cel", () => leaf(0.27, 0.378, 0.5, w.flyer, 0.6));

export function dial(w: World, value: number, unit: string, foot = ""): THREE.Mesh {
  const key = "dial";
  const o = w.prop(key, "cel", () => {
    const c = document.createElement("canvas");
    c.width = c.height = 640;
    const t = new THREE.CanvasTexture(c);
    t.anisotropy = 8;
    const m = mesh(dress(new THREE.CircleGeometry(0.5, 48), 0), printed(t, { cel: true, line: 0.6 }), false);
    m.add(mesh(new THREE.TorusGeometry(0.505, 0.05, 14, 48), material({ inks: { 0: { base: 0x565a6a, shade: 0x2c2c3c, hi: 0xc8ccd8, gloss: 1 } } }), true));
    m.userData = { c, t, last: "" };
    return m;
  });
  const { c, t } = o.userData as { c: HTMLCanvasElement; t: THREE.CanvasTexture };
  const now = `${value.toFixed(1)}${unit}${foot}`;
  if (o.userData.last !== now) {
    o.userData.last = now;
    const g = c.getContext("2d")!, R = 320;
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.fillStyle = "#f7efd8";
    g.fillRect(0, 0, 640, 640);
    g.translate(R, R);
    g.fillStyle = "#23222c";
    g.textAlign = "center";
    g.textBaseline = "middle";
    for (let i = 0; i <= 50; i++) {
      const a = (-225 + (i / 50) * 270) * (Math.PI / 180), big = i % 10 === 0;
      g.save();
      g.rotate(a);
      g.fillStyle = i >= 40 ? "#c8281e" : "#23222c";
      g.fillRect(R * (big ? 0.72 : 0.8), big ? -6 : -3, R * (big ? 0.17 : 0.09), big ? 12 : 6);
      g.restore();
      if (big) {
        g.font = "50px ZenK";
        g.fillStyle = "#23222c";
        g.fillText(String(i * 2), Math.cos(a) * R * 0.55, Math.sin(a) * R * 0.55);
      }
    }
    g.font = "88px Dela";
    g.fillText(String(Math.round(value)), 0, R * 0.42);
    g.font = "44px ZenK";
    g.fillText(unit, 0, R * 0.66);
    const a = (-225 + (value / 100) * 270) * (Math.PI / 180);
    g.rotate(a);
    g.fillStyle = "#c8281e";
    g.beginPath();
    g.moveTo(-R * 0.16, -11);
    g.lineTo(R * 0.76, -3);
    g.lineTo(R * 0.76, 3);
    g.lineTo(-R * 0.16, 11);
    g.fill();
    g.fillStyle = "#23222c";
    g.beginPath();
    g.arc(0, 0, 26, 0, 7);
    g.fill();
    t.needsUpdate = true;
  }
  return o;
}

export function leaves(w: World, t: number, c: V3, o: { n?: number; box?: V3; stir?: number; since?: number; lie?: number } = {}): void {
  const n = 150, box = o.box ?? [15, 7, 11];
  const inks = [0xd9622b, 0xe9a53a, 0xb4472c];
  const g = w.prop("leaves", "cel", () => {
    const all = new THREE.Group();
    const shape = new THREE.Shape();
    shape.moveTo(0, -0.13);
    shape.quadraticCurveTo(0.1, -0.05, 0.075, 0.04);
    shape.quadraticCurveTo(0.05, 0.1, 0, 0.14);
    shape.quadraticCurveTo(-0.05, 0.1, -0.075, 0.04);
    shape.quadraticCurveTo(-0.1, -0.05, 0, -0.13);
    for (const base of inks) {
      const m = material({ side: THREE.DoubleSide, inks: { 0: { base, shade: new THREE.Color(base).multiplyScalar(0.62).getHex(), line: 0.4 } } });
      const im = new THREE.InstancedMesh(dress(new THREE.ShapeGeometry(shape, 3), 0), m, n / 3);
      im.frustumCulled = false;
      all.add(im);
    }
    return all;
  });
  const r = seeded(11), M = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler();
  for (let i = 0; i < n; i++) {
    const a = r(), b = r(), d = r(), k = r(), v0 = 0.55 + 0.5 * k, lie = i < n * (o.lie ?? 0.35);
    const life = ((t * v0) / box[1] + b) % 1;
    let x = c[0] + (a - 0.5) * box[0] + (lie ? 0 : Math.sin(t * 1.3 + i) * 0.5 - t * 0.5), y = lie ? 0.03 : box[1] * (1 - life), z = c[2] + (d - 0.5) * box[2];
    let tumble = lie ? 0 : 1;
    const s = o.since ?? -1, dx = x - c[0], dz = z - c[2], rr = Math.hypot(dx, dz) + 0.01;
    if (s >= 0 && o.stir) {
      const push = o.stir * Math.exp(-rr * 0.32) * (1 - Math.exp(-s * 3));
      x += (dx / rr) * push * 1.6;
      z += (dz / rr) * push * 1.6;
      y += push * Math.max(0, Math.sin(Math.min(1, s / 1.3) * Math.PI)) * (0.4 + k);
      tumble += push;
    }
    e.set(-Math.PI / 2 + tumble * Math.sin(t * 2.6 + i * 1.7) * 1.1, i, tumble * Math.cos(t * 2.1 + i) * 1.0);
    q.setFromEuler(e);
    M.compose(new THREE.Vector3(x, Math.max(0.03, y), z), q, new THREE.Vector3(1, 1, 1).multiplyScalar(0.8 + 0.7 * k));
    (g.children[i % 3] as THREE.InstancedMesh).setMatrixAt(Math.floor(i / 3), M);
  }
  for (const m of g.children) (m as THREE.InstancedMesh).instanceMatrix.needsUpdate = true;
}

export const roll = (w: World, name = "roll"): THREE.Mesh => w.prop(name, "cel", () => mesh(merge([{ g: ball(0.062, 20), m: 0, scale: [1, 0.62, 1] }, ...Array.from({ length: 9 }, (_, i) => ({ g: ball(0.005, 6), m: 1, at: [Math.cos(i * 2.4) * 0.007 * i ** 0.8, 0.0375 - i * 0.0009, Math.sin(i * 2.4) * 0.007 * i ** 0.8] as V3 }))]), material({ inks: { 0: { base: 0xd98a3e, shade: 0x9a5030, hi: 0xffdca0, gloss: 0.8 }, 1: { base: 0x3a2a24 } } })));

function paperBag(): THREE.BufferGeometry {
  const A = 0.1, B = 0.064, H = 0.236, nu = 144, nv = 16, pos: number[] = [], idx: number[] = [];
  for (let j = 0; j <= nv; j++) for (let i = 0; i < nu; i++) {
    const v = j / nv, a = (i / nu) * Math.PI * 2, c = Math.cos(a), s = Math.sin(a), r = (Math.abs(c) ** 7 + Math.abs(s) ** 7) ** (-1 / 7);
    const tooth = v === 1 ? Math.abs((((i / nu) * 48) % 1) - 0.5) * 0.013 : 0, flare = 1 + 0.07 * v * v + 0.012 * Math.sin(v * 9 + a * 3) * v;
    const tuck = 0.016 * v * Math.exp(-((s / 0.45) ** 2)) * Math.sign(c), crease = 0.0035 * Math.sin(v * 17 + c * 5) * Math.sin(a * 2) * v;
    pos.push(A * r * c * flare - tuck, H * v - tooth + 0.004 * Math.sin(a * 2 + 0.7) * v, B * r * s * flare + crease);
    if (j < nv) {
      const p = j * nu + i, q = j * nu + ((i + 1) % nu);
      idx.push(p, p + nu, q, q, p + nu, q + nu);
    }
  }
  const o = pos.length / 3;
  pos.push(0, 0, 0);
  for (let i = 0; i < nu; i++) idx.push(o, i, (i + 1) % nu);
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}
export const breadBag = (w: World): THREE.Mesh => w.prop("breadbag", "cel", () => {
  const bun = (x: number, y: number, z: number, r: number): Parameters<typeof merge>[0][number] => ({ g: ball(r, 20), m: 1, at: [x, y, z], scale: [1, 0.78, 1] });
  return mesh(merge([{ g: paperBag(), m: 0 }, bun(0.047, 0.212, 0.006, 0.041), bun(-0.043, 0.206, -0.008, 0.044), bun(0.002, 0.222, -0.014, 0.036)]), material({
    side: THREE.DoubleSide,
    inks: { 0: { base: 0xe0c08c, shade: 0x977260 }, 1: { base: 0xd98a3e, shade: 0x9a5030, hi: 0xffdca0, gloss: 0.8 }, 2: { base: 0xa8402c, shade: 0x6c2a3c } },
    paint: `if(vMat<.5&&vLocal.z>.03){vec2 q=vLocal.xy-vec2(0.,.112);float e=fwidth(q.x)*1.2,d=length(q),k=smoothstep(.0022+e,.0022,abs(d-.0345));
      vec2 l=q-vec2(0.,-.006);float loaf=max(length(l*vec2(1.,1.55))-.0235,-(l.y+.006)),cut=abs(abs(l.x*.9-l.y*.55)-.0075)-.0013;k=max(k,smoothstep(e,0.,max(loaf,-cut)));base=mix(base,uBase[2],k);shade=mix(shade,uShade[2],k);}`,
  }));
});

type Carry = "chest" | "hips";
const BAG: Record<Carry, V3> = { chest: [0, -0.25, 0.2], hips: [0, 0.045, 0.2] };
export const hold = (on: Carry = "chest"): ReturnType<typeof both> => both({ palm: [0.104, BAG[on][1] + 0.1, BAG[on][2] - 0.015], face: [-1, 0, -0.1], toward: [-0.15, -0.12, 1], hint: [1, -0.5, -0.5], on });
export const bagged = (w: World, on: Carry = "chest"): void => stick(breadBag(w), w.ina.doll.bones[on]!, BAG[on], [0.05, 0, 0]);

export function cup(w: World, tilt: number, ripple: number, t: number): THREE.Group {
  const o = w.prop("cup", "cel", () => {
    const g = new THREE.Group();
    g.add(mesh(lathe([[0, 0], [0.034, 0], [0.036, 0.006], [0.043, 0.03], [0.045, 0.085], [0.041, 0.085], [0.039, 0.03], [0.0, 0.02]], 32), material({ side: THREE.DoubleSide, inks: { 0: { base: 0x4a86a8, shade: 0x2a4a78, hi: 0xd8f0ff, gloss: 1 } }, paint: "float bd=step(.055,vLocal.y)*step(vLocal.y,.066);base=mix(base,vec3(.94,.95,.96),bd);shade=mix(shade,vec3(.6,.62,.78),bd);" })));
    const wm = material({ side: THREE.DoubleSide, inks: { 0: { base: 0xbfe6f4, shade: 0x6aa0c8, hi: 0xffffff, gloss: 1, line: 0.7 } }, head: "uniform float uRip,uRipT;", paint: "float rr=length(vLocal.xz)*420.;float wv=sin(rr-uRipT*9.);float rg=smoothstep(.45,.75,wv)*uRip,rd=smoothstep(.45,.75,-wv)*uRip*.7;base=mix(mix(base,vec3(1.),rg),vec3(.36,.62,.82),rd);shade=mix(mix(shade,vec3(.85,.93,1.),rg),vec3(.25,.45,.7),rd);", uniforms: { uRip: { value: 0 }, uRipT: { value: 0 } } });
    const s = mesh(dress(new THREE.CircleGeometry(0.0415, 32).rotateX(-Math.PI / 2), 0), wm, false);
    s.position.y = 0.074;
    g.add(s);
    g.userData = { s, wm };
    return g;
  });
  const { s, wm } = o.userData as { s: THREE.Mesh; wm: THREE.ShaderMaterial };
  s.rotation.set(tilt * 0.6, 0, tilt);
  wm.uniforms.uRip!.value = ripple;
  wm.uniforms.uRipT!.value = t;
  return o;
}

export function penDays(w: World, name: string, month: number, marks: number[], next: number, k: number): THREE.Mesh {
  const o = w.prop(name, "cel", () => {
    const c = document.createElement("canvas");
    c.width = 1024;
    c.height = 1100;
    const t = new THREE.CanvasTexture(c);
    t.anisotropy = 8;
    t.generateMipmaps = true;
    t.minFilter = THREE.LinearMipmapLinearFilter;
    const flat = new THREE.PlaneGeometry(1.24, 1.332, 1, 12);
    flat.translate(0, -0.666, 0);
    const m = mesh(dress(flat, 0), printed(t, { cel: true, line: 0.6 }), true);
    m.userData = { c, t, key: "" };
    return m;
  });
  const { c, t } = o.userData as { c: HTMLCanvasElement; t: THREE.CanvasTexture };
  const key = `${month}:${marks.join()}:${next}:${k.toFixed(2)}`;
  if (o.userData.key !== key) {
    o.userData.key = key;
    const g = c.getContext("2d")!;
    g.fillStyle = "#fffdf4";
    g.fillRect(0, 0, 1024, 1100);
    g.fillStyle = "#c8321e";
    g.fillRect(0, 0, 1024, 40);
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.font = "190px Dela";
    g.fillText(`${month}月`, 250, 170);
    g.fillStyle = "#23222c";
    g.font = "76px ZenK";
    g.fillText("出番表", 780, 180);
    g.fillRect(50, 292, 924, 6);
    const first = [0, 2, 5, 0][month - 9] ?? 0, days = [30, 31, 30, 31][month - 9] ?? 30;
    const spot = (d: number): [number, number] => [115 + ((d - 1 + first) % 7) * 132, 372 + Math.floor((d - 1 + first) / 7) * 132];
    g.font = "78px ZenB";
    for (let d = 1; d <= days; d++) {
      const [x, y] = spot(d);
      g.fillStyle = (d - 1 + first) % 7 === 0 ? "#c8321e" : "#3a3844";
      g.fillText(String(d), x, y);
    }
    g.strokeStyle = "#e02a1c";
    g.lineCap = "round";
    g.lineWidth = 15;
    for (const d of [...marks, next]) {
      const q = d === next ? k : 1;
      if (!d || q <= 0) continue;
      const [x, y] = spot(d);
      g.beginPath();
      for (let i = 0; i <= 40 * q; i++) {
        const a = -1.9 + (i / 40) * 6.9, r = 58 + 5 * Math.sin(a * 1.7 + d);
        g.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r * 0.92);
      }
      g.stroke();
    }
    t.needsUpdate = true;
    o.userData.spot = spot;
  }
  return o;
}
export const dayAt = (o: THREE.Mesh, d: number, a: number): THREE.Vector3 => {
  const [x, y] = (o.userData.spot as (d: number) => [number, number])(d);
  o.updateWorldMatrix(true, false);
  return new THREE.Vector3(((x + Math.cos(a) * 60) / 1024 - 0.5) * 1.24, (-(y + Math.sin(a) * 55) / 1100) * 1.332, 0).applyMatrix4(o.matrixWorld);
};
void [tube, sheet];

export const pile = (w: World): THREE.Group => w.prop("pile", "cel", () => {
  const g = new THREE.Group();
  g.add(mesh(box(0.42, 0.075, 0.585), material({ inks: { 0: { base: 0xf4e9c4, shade: 0xa9907e, line: 0.6 } }, paint: "float pl=step(.55,fract(vLocal.y*110.));base*=1.-pl*.16;" })));
  const top = mesh(dress(new THREE.PlaneGeometry(0.42, 0.588).rotateX(-Math.PI / 2), 0), printed(w.flyer, { cel: true, line: 0.5 }), false);
  top.position.y = 0.0385;
  g.add(top);
  return g;
});

export function scatter(w: World, t: number, from: V3, wind: V3, n = 30, over = 0.9): void {
  const o = w.prop("scatter", "cel", () => {
    const l = leaf(0.42, 0.588, 0.55, w.flyer, 0.6);
    const im = new THREE.InstancedMesh(l.geometry, l.material as THREE.Material, 60);
    im.frustumCulled = false;
    im.layers.enable(1);
    return im;
  });
  const r = seeded(5), M = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler();
  let c = 0;
  for (let i = 0; i < n; i++) {
    const a = r(), b = r(), d = r(), k = r(), s = t - (i / n) * over - a * 0.08;
    if (s <= 0) continue;
    const u = 1 - Math.exp(-s * 1.1), side = 0.55 * Math.sin(s * (2.2 + b) + i * 1.9);
    const x = from[0] + (wind[0] * (0.5 + 0.9 * k) + (b - 0.5) * 1.6) * (s - 0.5 * u) + side * u;
    const z = from[2] + (wind[2] + (d - 0.5) * 2.4) * (s - 0.4 * u) + side * 0.5 * u;
    let y = from[1] - 0.62 * (0.6 + 0.8 * a) * s + 0.75 * u * (k - 0.25) + 0.16 * Math.cos(s * (4.4 + 2 * b) + i);
    const lie = y < 0.03;
    if (lie) y = 0.03 + 0.012 * (i % 5);
    const w1 = lie ? 0 : Math.min(1, s * 2.4);
    e.set(-Math.PI / 2 + w1 * (0.7 * Math.sin(s * 3.1 + i) + 0.5), i * 2.1, w1 * 0.9 * Math.cos(s * 2.6 + i * 1.3));
    q.setFromEuler(e);
    o.setMatrixAt(c++, M.compose(new THREE.Vector3(x, y, z), q, new THREE.Vector3(1, 1, 1)));
  }
  o.count = c;
  o.instanceMatrix.needsUpdate = true;
}

export function upright(o: THREE.Object3D): void {
  const n = new THREE.Vector3(0, 0, 1).applyQuaternion(o.quaternion), x = new THREE.Vector3(0, 1, 0).cross(n).normalize(), y = n.clone().cross(x);
  o.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, n));
}

const mound = (a: number, b: number, h: number, sag: number, seed: number): THREE.BufferGeometry => {
  const R = 8, S = 36, pos: number[] = [], idx: number[] = [];
  for (let i = 0; i <= R; i++) for (let j = 0; j < S; j++) {
    const u = i / R, q = (j / S) * Math.PI * 2, c = Math.cos(q), s = Math.sin(q);
    const rim = (Math.abs(c / a) ** 3.4 + Math.abs(s / b) ** 3.4) ** (-1 / 3.4) * (0.93 + 0.05 * Math.sin(q * 3 + seed) + 0.03 * Math.sin(q * 7 + seed * 3));
    pos.push(c * rim * u, h * (1 - u ** 3.4) * (1 + 0.08 * Math.sin(q * 2 + seed) * u) - sag * u * u - (i === R ? 0.08 : 0), s * rim * u);
    if (i < R) {
      const k = i * S + j, n = i * S + ((j + 1) % S);
      idx.push(k, n, k + S, n, n + S, k + S);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
};

export function snowed(w: World): void {
  const { bones, size } = w.hero.rig;
  ([["head", [0.1, 2.14, 0.05], 1.95, 1.8, 0.46, 0, 0.6], ["pauldronL", [1.12, 1.44, 0], 1.2, 1.5, 0.4, 0.42, 2.2], ["pauldronR", [-1.12, 1.44, 0], 1.2, 1.5, 0.4, 0.42, 4.1]] as [string, V3, number, number, number, number, number][]).forEach(([bone, at, a, b, h, sag, seed], i) => {
    stick(w.prop(`mound${i}`, "cel", () => mesh(mound(a, b, h, sag, seed), material({ inks: { 0: { base: 0xf4f7ff, shade: 0x95a6de, line: 0.8 } } }))), bones[bone]!, at, [0, 0, 0], size);
  });
}
