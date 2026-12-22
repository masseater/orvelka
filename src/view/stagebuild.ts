import { BufferAttribute, BufferGeometry, Color } from "three/webgpu";
import { type AddOptions, Builder, MAT, type Palette } from "../mech/build.ts";
import { bolts, merge, rod } from "../mech/kit.ts";
import { type Poly, type V2, type V3, hull, lathe, loft, slab, tube } from "../mech/poly.ts";
import { type Solid, type Stage, surfaceAt } from "../sim/stage.ts";

const { main, second, accent, frame, steel, rubber, trim, brass, mark, deep } = MAT;

export interface StageLook {
  sky: import("./sky.ts").SkyLook;
  soil: [number, number, number];
  crack: number;
  crackScale: number;
  ripple: number;
  pool: number;
  poolTint: number;
  palette: Palette;
  dust: number;
}

const paint = (c: Record<string, number>): Palette => ({
  [main]: { color: c["main"]!, rough: 0.86, metal: 0 }, [second]: { color: c["second"]!, rough: 0.84, metal: 0 }, [accent]: { color: c["accent"]!, rough: 0.7, metal: 0 },
  [frame]: { color: c["frame"]!, rough: 0.8, metal: 0.2 }, [steel]: { color: 0x7c756c, rough: 0.55, metal: 0.6 }, [rubber]: { color: 0x25211f, rough: 0.9, metal: 0 },
  [trim]: { color: c["trim"]!, rough: 0.8, metal: 0 }, [brass]: { color: 0xa9864a, rough: 0.5, metal: 0.6 }, [mark]: { color: 0xe6dfcd, rough: 0.8, metal: 0 },
  [deep]: { color: 0x2b2420, rough: 0.95, metal: 0 }, [MAT.gun]: { color: 0x4a4642, rough: 0.7, metal: 0.4 }, [MAT.edge]: { color: 0xbab2a4, rough: 0.6, metal: 0.4 },
  [MAT.eye]: { color: 0xffc060, rough: 0.4, metal: 0, glow: 1 }, [MAT.heat]: { color: 0x2a2320, rough: 0.6, metal: 0.4, glow: 0 },
});

export const LOOKS: Record<string, StageLook> = {
  saltpan: {
    sky: { zenith: 0x2f7f9c, mid: 0x86c0c6, haze: 0xf6e3c4, ground: 0xcbb8a4, sun: 0xffefd2, sunPower: 4.6, sunDir: [-0.62, 0.55, 0.5], ambient: 0.4, fogNear: 180, fogFar: 1250, cloud: 0.55 },
    soil: [0xe9e1d3, 0xd3a795, 0xf6f1e6], crack: 0.55, crackScale: 0.055, ripple: 0.25, pool: 0.75, poolTint: 0xb4596a, dust: 0xe6dccb,
    palette: paint({ main: 0x9c4a30, second: 0x3f7f86, accent: 0xe0a02c, frame: 0x4a3a34, trim: 0xe4d8c6 }),
  },
  drydock: {
    sky: { zenith: 0x4b6c9c, mid: 0xd0a8a0, haze: 0xffcf96, ground: 0x8f8078, sun: 0xffd9a8, sunPower: 5.6, sunDir: [0.72, 0.5, 0.38], ambient: 0.75, fogNear: 200, fogFar: 1300, cloud: 0.7 },
    soil: [0xb9b8b2, 0x8c9092, 0xd2cbbd], crack: 0.16, crackScale: 0.03, ripple: 0.05, pool: 0.5, poolTint: 0x39514f, dust: 0xc4b6a2,
    palette: paint({ main: 0xb4b0a6, second: 0x2f7272, accent: 0xd8552a, frame: 0x545054, trim: 0xe6b23a }),
  },
  whalefall: {
    sky: { zenith: 0x6f97a0, mid: 0xb4ccbe, haze: 0xeceacb, ground: 0x86877a, sun: 0xfff4da, sunPower: 5.0, sunDir: [-0.35, 0.7, -0.55], ambient: 0.5, fogNear: 120, fogFar: 950, cloud: 0.9 },
    soil: [0x97a08d, 0x66736d, 0xc8c5a8], crack: 0, crackScale: 0.05, ripple: 1, pool: 0.4, poolTint: 0x3e5c55, dust: 0xaeb09a,
    palette: paint({ main: 0xe2d8bf, second: 0xc4b596, accent: 0x7fa58c, frame: 0x8b7a62, trim: 0x9db39a }),
  },
};

class StageBuilder extends Builder {
  place(p: Poly, at: V3, yaw = 0, o: AddOptions = {}): void {
    this.armor("root", yaw ? p.turn(0, yaw, 0) : p, { ...o, at });
  }
}

let salt = 1;
const rnd = (): number => {
  salt = (Math.imul(salt, 1664525) + 1013904223) | 0;
  return (salt >>> 0) / 4294967296;
};
const span = (a: number, b: number): number => a + (b - a) * rnd();

function rail(b: StageBuilder, a: V3, c: V3, at: V3, yaw: number): void {
  const n = Math.max(1, Math.round(Math.hypot(c[0] - a[0], c[2] - a[2]) / 2.4));
  const parts: Poly[] = [];
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    if (rnd() < 0.14) continue;
    const x = a[0] + (c[0] - a[0]) * t;
    const z = a[2] + (c[2] - a[2]) * t;
    parts.push(tube([[x, a[1], z], [x, a[1] + 1.15, z]], 0.05, steel, 5));
  }
  parts.push(tube([[a[0], a[1] + 1.15, a[2]], [c[0], c[1] + 1.15, c[2]]], 0.05, steel, 5), tube([[a[0], a[1] + 0.6, a[2]], [c[0], c[1] + 0.6, c[2]]], 0.035, steel, 5));
  b.place(merge(...parts), at, yaw, { bevel: 0.005 });
}

function wreck(b: StageBuilder, s: Extract<Solid, { t: "box" }>): void {
  const { hx, hz } = s;
  const h = s.y1;
  const at: V3 = [s.x, 0, s.z];
  const n = 9;
  const sec = (z: number, k: number): V3[] => [
    [hx * 0.5 * k, 0, z], [hx * 0.93 * k, h * 0.16, z], [hx * k, h * 0.4, z], [hx * k, h, z], [-hx * k, h, z], [-hx * k, h * 0.4, z], [-hx * 0.93 * k, h * 0.16, z], [-hx * 0.5 * k, 0, z],
  ];
  const rings: V3[][] = [];
  for (let i = 0; i <= n; i++) rings.push(sec(-hz + (2 * hz * i) / n, i === n ? 0.94 : 1));
  const p = loft(rings, main);
  for (let k = 0; k < n; k++) {
    for (const i of [2, 4]) {
      const f = p.cell(k, i);
      if (rnd() < 0.3) p.recess(f, 0.5, 0.7, deep);
      else p.panel(f, 0.28, 0.14, 0.03);
    }
    for (const i of [1, 5]) p.panel(p.cell(k, i), 0.24, 0.1, 0.03);
    if (rnd() < 0.6) p.panel(p.cell(k, 3), 0.6, 0.12, 0.03, k % 3 ? frame : second);
  }
  p.seam([0, h * 0.44, 0], [0, 1, 0], h * 0.045, mark, (q) => Math.abs(q[0]) > 0.7);
  p.seam([0, h * 0.33, 0], [0, 1, 0], h * 0.17, second, (q) => Math.abs(q[0]) > 0.7);
  for (const f of p.faces.slice()) {
    if (f.tag !== "cap0" && f.tag !== "cap1") continue;
    p.recess(f, 0.9, 5.5, deep);
  }
  b.place(p, at, s.yaw, { bevel: 0.09 });
  for (const e of [-1, 1]) {
    const inner: Poly[] = [];
    for (const y of [h * 0.3, h * 0.62]) inner.push(slab([[-4.6, y - 0.25], [0, y - 0.25], [0.6, y + 0.1], [-4.6, y + 0.25]], hx * 1.8, frame, { inset: 0.1 }).turn(0, e > 0 ? 0 : Math.PI, 0).move(0, 0, e * (hz - 0.9)));
    for (const x of [-hx * 0.55, 0, hx * 0.5]) inner.push(hull([{ y: h * 0.06, w: 0.6, d: 0.9, x, z: e * (hz - 2), c: 0.1 }, { y: h - 0.8, w: 0.6, d: 0.9, x, z: e * (hz - 2), c: 0.1 }], steel));
    for (let i = 0; i < 5; i++) {
      const x = span(-hx * 0.8, hx * 0.8);
      const y = span(h * 0.3, h * 0.95);
      inner.push(tube([[x, y, e * (hz - 3)], [x + span(-0.4, 0.4), y - span(0.2, 1), e * (hz - 0.4)], [x + span(-1, 1), y - span(1, 3.4), e * (hz - 0.2)]], 0.09, rubber, 6));
    }
    b.place(merge(...inner), at, s.yaw, { bevel: 0.03 });
  }
  const ribs: Poly[] = [];
  for (let k = 1; k < n * 2; k++) {
    const z = -hz + (hz * k) / n;
    if (rnd() < 0.2) continue;
    for (const e of [-1, 1]) ribs.push(tube([[e * hx * 0.94, h * 0.18, z], [e * hx * 1.005, h * 0.4, z], [e * hx * 1.005, h * 0.98, z]], 0.12, frame, 6));
  }
  b.place(merge(...ribs), at, s.yaw, { bevel: 0.02 });
  for (const e of [-1, 1]) rail(b, [e * (hx - 0.4), h, -hz + 1], [e * (hx - 0.4), h, hz - 2], at, s.yaw);
  const top: Poly[] = [];
  for (let i = 0; i < 5; i++) {
    const w = span(1.6, 3.4);
    const y = span(0.7, 1.5);
    top.push(hull([{ y: h, w, d: span(2, 4), x: span(-hx * 0.5, hx * 0.5), z: -hz * 0.8 + (hz * 1.6 * i) / 4, c: 0.2 }, { y: h + y, w: w * 0.9, d: 2, x: 0, z: -hz * 0.8 + (hz * 1.6 * i) / 4, c: 0.2 }], i % 2 ? second : trim));
  }
  b.place(merge(...top.map((q) => q)), at, s.yaw, { bevel: 0.05 });
}

function rock(b: StageBuilder, s: Extract<Solid, { t: "cyl" }>, a: number, c: number): void {
  const n = 30;
  const rows = 26;
  const phase = span(0, 9);
  const ledge = Array.from({ length: rows + 1 }, () => span(-0.05, 0.05));
  const rings: V3[][] = [];
  for (let k = 0; k <= rows; k++) {
    const t = k / rows;
    const waist = 1.06 - 0.36 * Math.exp(-(((t - 0.4) / 0.24) ** 2)) + 0.1 * Math.exp(-(((t - 0.8) / 0.12) ** 2)) - (t > 0.86 ? ((t - 0.86) / 0.14) ** 2 * 0.55 : 0);
    rings.push(Array.from({ length: n }, (_, i): V3 => {
      const u = (i / n) * Math.PI * 2;
      const lobes = 0.07 * Math.sin(u * 2 + phase + t * 1.6) + 0.045 * Math.sin(u * 5 + phase * 2 - t * 3) + 0.03 * Math.sin(u * 11 + k * 0.7);
      const r = s.r * (waist + ledge[k]! + lobes);
      return [Math.cos(u) * r + Math.sin(phase + t * 2) * s.r * 0.06, t * s.y1 + Math.sin(u * 2 + phase) * 0.5 * Math.sin(t * Math.PI), Math.sin(u) * r + Math.cos(phase + t * 2) * s.r * 0.06];
    }));
  }
  const p = loft(rings, a);
  for (const f of p.faces) {
    if (f.tag[0] !== "r") continue;
    f.soft = true;
    const k = Number(f.tag.slice(1));
    if (Math.sin(k * 1.9 + phase) > 0.55) f.mat = c;
  }
  b.place(p, [s.x, 0, s.z], 0, { bevel: 0.12 });
  const crust: Poly[] = [];
  for (let i = 0; i < 9; i++) {
    const u = span(0, 6.28);
    const r = s.r * span(0.98, 1.16);
    const k = span(0.6, 1.8);
    crust.push(lathe([[k, -0.4], [k * 0.85, k * 0.35], [k * 0.3, k * 0.75]], 7, a, "y").move(Math.cos(u) * r, 0, Math.sin(u) * r));
  }
  b.place(merge(...crust), [s.x, 0, s.z], 0, { bevel: 0.08 });
}

function crate(b: StageBuilder, s: Extract<Solid, { t: "box" }>, mat: number): void {
  const p = hull([{ y: s.y0, w: s.hx * 2, d: s.hz * 2, c: 0.3 }, { y: s.y1, w: s.hx * 2, d: s.hz * 2, c: 0.3 }], mat);
  for (const [d, n] of [[[0, 0, 1], 12], [[0, 0, -1], 12], [[1, 0, 0], 5], [[-1, 0, 0], 5]] as [V3, number][]) {
    const f = p.pick(d);
    p.inset(f, 0.5);
    p.strips(f, d[2] ? [1, 0, 0] : [0, 0, 1], n).forEach((q, i) => i % 2 && p.recess(q, 0.12, 0.28));
  }
  p.panel(p.pick([0, 1, 0]), 0.6, 0.1);
  b.place(p, [s.x, 0, s.z], s.yaw, { bevel: 0.07 });
  const f: Poly[] = [];
  for (const x of [-1, 1]) for (const z of [-1, 1]) for (const y of [s.y0, s.y1]) f.push(hull([{ y: y === s.y0 ? y : y - 1, w: 1, d: 1, x: x * (s.hx - 0.4), z: z * (s.hz - 0.4), c: 0.1 }, { y: y === s.y0 ? y + 1 : y + 0.05, w: 1, d: 1, x: x * (s.hx - 0.4), z: z * (s.hz - 0.4), c: 0.1 }], frame));
  b.place(merge(...f), [s.x, 0, s.z], s.yaw, { bevel: 0.05 });
}

function quay(b: StageBuilder, s: Extract<Solid, { t: "box" }>): void {
  const at: V3 = [s.x, 0, s.z];
  const p = hull([{ y: 0, w: s.hx * 2, d: s.hz * 2, c: 1.2 }, { y: s.y1 * 0.33, w: s.hx * 2, d: s.hz * 2, c: 1.2 }, { y: s.y1 * 0.66, w: s.hx * 2, d: s.hz * 2, c: 1.2 }, { y: s.y1, w: s.hx * 2, d: s.hz * 2, c: 1.2 }], main);
  p.sides = 8;
  for (let k = 0; k < 3; k++) for (const i of [0, 2, 4, 6]) {
    const f = p.cell(k, i);
    const wide = i === 0 || i === 4;
    p.strips(f, wide ? [1, 0, 0] : [0, 0, 1], wide ? 9 : 11).forEach((q, j) => (k === 1 && j % 4 === 2 ? p.recess(q, 0.9, 1.1, deep) : p.panel(q, 0.12, 0.12, 0.03)));
  }
  const top = p.pick([0, 1, 0]);
  p.inset(top, 2.2);
  top.mat = second;
  p.inset(top, 0.5);
  top.mat = main;
  for (const q of p.strips(top, [0, 0, 1], 7)) for (const r of p.strips(q, [1, 0, 0], 6)) p.panel(r, 0.1, 0.1, 0.03);
  p.seam([0, s.y1 - 1.2, 0], [0, 1, 0], 0.7, trim, (n) => Math.abs(n[1]) < 0.3);
  b.place(p, at, s.yaw, { bevel: 0.1 });
  const inner = s.x < 0 ? 1 : -1;
  rail(b, [-inner * (s.hx - 1), s.y1, -s.hz + 2], [-inner * (s.hx - 1), s.y1, s.hz - 2], at, s.yaw);
  const lad: Poly[] = [];
  for (const z of [-s.hz * 0.5, s.hz * 0.35]) {
    for (const o of [-0.5, 0.5]) lad.push(tube([[inner * (s.hx + 0.35), 0, z + o], [inner * (s.hx + 0.35), s.y1 + 1, z + o]], 0.07, steel, 5));
    for (let y = 0.5; y < s.y1; y += 0.7) lad.push(tube([[inner * (s.hx + 0.35), y, z - 0.5], [inner * (s.hx + 0.35), y, z + 0.5]], 0.045, steel, 5));
  }
  b.place(merge(...lad), at, s.yaw, { bevel: 0.005 });
}

function gantry(b: StageBuilder, s: Extract<Solid, { t: "box" }>, other: Extract<Solid, { t: "box" }>): void {
  const h = s.y1;
  const list: Poly[] = [];
  for (const x of [-1, 1]) for (const z of [-1, 1]) list.push(hull([{ y: 0, w: 1.7, d: 1.7, x: x * 3.4, z: z * 3.4, c: 0.25 }, { y: h, w: 1.3, d: 1.3, x: x * 3.0, z: z * 3.0, c: 0.25 }], accent));
  for (let y = 3; y < h - 4; y += 7) {
    for (const e of [-1, 1]) {
      list.push(rod([e * 3.3, y, -3.2], [e * 3.2, y + 7, 3.1], 0.28, frame, 7), rod([-3.2, y, e * 3.3], [3.1, y + 7, e * 3.2], 0.28, frame, 7));
      list.push(rod([e * 3.3, y, -3.2], [e * 3.3, y, 3.2], 0.32, accent, 7), rod([-3.2, y, e * 3.3], [3.2, y, e * 3.3], 0.32, accent, 7));
    }
  }
  const foot = hull([{ y: 0, w: 9, d: 9, c: 1 }, { y: 2.4, w: 9, d: 9, c: 1 }, { y: 3.2, w: 7.6, d: 7.6, c: 1 }], main);
  foot.panel(foot.pick([0, 0, 1]), 0.4);
  b.place(merge(...list), [s.x, 0, s.z], s.yaw, { bevel: 0.06 });
  b.place(foot, [s.x, 0, s.z], s.yaw, { bevel: 0.1 });
  if (s.x > other.x) return;
  const dx = other.x - s.x;
  const dz = other.z - s.z;
  const len = Math.hypot(dx, dz) + 60;
  const yaw = Math.atan2(dx, dz);
  const at: V3 = [(s.x + other.x) / 2, h, (s.z + other.z) / 2];
  const g = slab([[-len / 2, 0], [len / 2, 0], [len / 2, 5], [len / 2 - 6, 7], [-len / 2 + 6, 7], [-len / 2, 5]], 6, accent, { inset: 0.7 });
  for (const d of [1, -1]) for (const q of g.strips(g.pick([d, 0, 0]), [0, 0, 1], 15)) g.recess(q, 0.6, 1.6, deep);
  g.seam([0, 0.8, 0], [0, 1, 0], 0.7, trim, (n) => Math.abs(n[0]) > 0.7);
  b.place(g, at, yaw, { bevel: 0.1 });
  const cab = hull([{ y: -6, w: 5, d: 6, c: 0.7 }, { y: -4, w: 5.6, d: 7, c: 0.7 }, { y: 0, w: 5.6, d: 7, c: 0.7 }], second);
  for (const f of cab.pickAll([0, 0, 1], 0.6)) cab.recess(f, 0.4, 0.3, deep);
  b.place(cab, [at[0] + Math.sin(yaw) * 14, h, at[2] + Math.cos(yaw) * 14], yaw, { bevel: 0.08 });
  const hook = merge(rod([0, -18, 0], [0, 0, 0], 0.12, rubber, 6), rod([0.9, -18, 0], [0.9, 0, 0], 0.12, rubber, 6), hull([{ y: -21, w: 2.4, d: 1, x: 0.4, c: 0.2 }, { y: -18, w: 2.4, d: 1, x: 0.4, c: 0.2 }], trim), tube([[0.4, -21, 0], [0.4, -23.5, 0], [-0.8, -24.6, 0], [-1.8, -23.6, 0], [-1.7, -22.8, 0]], 0.32, frame, 8));
  b.place(hook, [at[0] - Math.sin(yaw) * 8, h, at[2] - Math.cos(yaw) * 8], yaw, { bevel: 0.03 });
}

function wedge(b: StageBuilder, s: Extract<Solid, { t: "ramp" }>): void {
  const hi = Math.max(s.h0, s.h1);
  const p = loft([
    [[-s.hx, 0, -s.hz], [s.hx, 0, -s.hz], [s.hx, 0, s.hz], [-s.hx, 0, s.hz]],
    [[-s.hx, s.h0 + 0.04, -s.hz], [s.hx, s.h0 + 0.04, -s.hz], [s.hx, s.h1 + 0.04, s.hz], [-s.hx, s.h1 + 0.04, s.hz]],
  ], main);
  const top = p.pick([0, 1, 0]);
  p.inset(top, 0.8);
  for (const q of p.strips(top, [0, 0, 1], 9)) p.panel(q, 0.1, 0.08);
  for (const d of [1, -1]) p.panel(p.pick([d, 0, 0]), hi * 0.06, 0.12);
  b.place(p, [s.x, 0, s.z], s.yaw, { bevel: 0.08 });
}

function rib(b: StageBuilder, s: Extract<Solid, { t: "cyl" }>): void {
  const side = s.x < 0 ? 1 : -1;
  const n = 14;
  const h = s.y1;
  const rings: V3[][] = [];
  for (let k = 0; k <= 22; k++) {
    const t = k / 22;
    const y = t * (h + 14);
    const over = Math.max(0, y - h * 0.62) / (h * 0.38 + 14);
    const cx = side * (over * over * 25 - 0.6 * Math.sin(t * 3));
    const r = (s.r * 0.94) * (1 - 0.72 * Math.pow(t, 2.2)) * (k === 0 ? 1.15 : 1);
    rings.push(Array.from({ length: n }, (_, i): V3 => {
      const u = (i / n) * Math.PI * 2;
      return [cx + Math.cos(u) * r * 0.86, y - Math.cos(u) * r * over * side, Math.sin(u) * r * (1 + 0.06 * Math.sin(u * 3 + k))];
    }));
  }
  const p = loft(rings, main);
  for (const f of p.faces) {
    f.soft = true;
    const k = Number(f.tag.slice(1));
    if (k < 3) f.mat = second;
  }
  p.seam([0, h * 0.24, 0], [0.1, 1, 0.1], 0.28);
  p.seam([0, h * 0.55, 0], [-0.1, 1, 0.14], 0.2);
  b.place(p, [s.x, 0, s.z], 0, { bevel: 0.1 });
}

function skull(b: StageBuilder, s: Extract<Solid, { t: "box" }>, big: boolean): void {
  const { hx, hz } = s;
  const h = s.y1;
  const at: V3 = [s.x, 0, s.z];
  const ring = (z: number, w: number, lo: number, hi: number): V3[] => [
    [w * 0.6, lo, z], [w, lo + (hi - lo) * 0.3, z], [w * 0.96, lo + (hi - lo) * 0.7, z], [w * 0.5, hi, z], [-w * 0.5, hi, z], [-w * 0.96, lo + (hi - lo) * 0.7, z], [-w, lo + (hi - lo) * 0.3, z], [-w * 0.6, lo, z],
  ];
  const p = big
    ? loft([ring(-hz * 1.9, hx * 0.24, 0, h * 0.3), ring(-hz * 1.2, hx * 0.5, 0, h * 0.5), ring(-hz * 0.6, hx * 0.95, 0, h * 0.94), ring(0, hx, 0, h), ring(hz * 0.6, hx, 0, h), ring(hz, hx * 0.8, 0, h * 0.86)], main)
    : loft([ring(-hz, hx * 0.86, 0, h * 0.94), ring(-hz * 0.5, hx, 0, h), ring(hz * 0.5, hx, 0, h), ring(hz, hx * 0.86, 0, h * 0.94)], main);
  if (big) {
    for (const i of [1, 5]) p.recess(p.cell(2, i), 1.4, 3.2, deep);
    for (const i of [3]) p.recess(p.cell(1, i), 0.9, 2, deep);
    p.seam([0, 0, 1], [0, 0.1, 1], 0.24);
    p.seam([0.4, 0, 0], [1, 0, 0.05], 0.16, undefined, (n) => n[1] > 0.4);
  } else {
    for (const f of p.faces.slice()) if (f.tag === "cap0" || f.tag === "cap1") {
      p.recess(f, hx * 0.24, 0.7, second);
      p.plateau(f, hx * 0.14, 0.5, 0.6, main);
    }
  }
  b.place(p, at, s.yaw, { bevel: 0.35 });
  if (!big) {
    const fins = merge(...[-1, 1].map((e) => slab([[-2.6, h * 0.5], [2.6, h * 0.5], [1.6, h * 0.5 + 9], [-1.2, h * 0.5 + 10]], 1.8, second, { inset: 0.6 }).turn(0, 0, -e * 1.15).move(e * hx * 0.5, h * 0.24, 0)), slab([[-hz * 0.6, h - 1], [hz * 0.6, h - 1], [hz * 0.2, h + 8], [-hz * 0.5, h + 9.5]], 2, second, { inset: 0.6 }));
    b.place(fins, at, s.yaw, { bevel: 0.2 });
  }
}

function edgeline(b: StageBuilder, stage: Stage): void {
  const posts: Poly[] = [];
  const step = 34;
  const e = stage.half + 3;
  for (let i = -e; i < e - 1; i += step) {
    for (const [x, z] of [[i, -e], [i, e], [-e, i], [e, i]] as V2[]) {
      const y = surfaceAt(stage, x, z);
      posts.push(lathe([[0.9, 0], [0.9, 0.8], [0.5, 1], [0.42, 5.4], [1.5, 6], [1.7, 7.2], [1.5, 8.4], [0.5, 9], [0.12, 9.1], [0.12, 11]], 10, accent, "y").move(x, y, z));
    }
  }
  b.place(merge(...posts), [0, 0, 0], 0, { bevel: 0.03 });
}

function litter(b: StageBuilder, stage: Stage): void {
  const free = (x: number, z: number, r: number): boolean => stage.solids.every((s) => (s.t === "hill" ? true : Math.hypot(x - s.x, z - s.z) > r + ("r" in s ? s.r : Math.hypot(s.hx, s.hz) * 0.9)));
  const bone = stage.id === "whalefall";
  const list: Poly[] = [];
  for (let i = 0; i < 130; i++) {
    const x = span(-stage.half, stage.half);
    const z = span(-stage.half, stage.half);
    if (!free(x, z, 4)) continue;
    const y = surfaceAt(stage, x, z);
    const k = span(0.5, 1.5);
    const t = rnd();
    let p: Poly;
    if (t < 0.5) p = lathe([[k, -0.5], [k * 0.9, k * 0.3], [k * 0.4, k * 0.62]], 7, bone ? second : main, "y").scale(1, 0.8, span(0.7, 1.6));
    else if (t < 0.7) p = slab([[-k * 2, 0], [k * 2, 0], [k * 1.4, k * 1.3], [-k * 1.1, k * 1.7]], 0.25, bone ? main : frame, { inset: 0.08 }).turn(span(-0.6, 0.6), 0, span(0.7, 1.4));
    else if (t < 0.88) p = tube([[-k * 2, 0.1, 0], [0, k * 0.7, 0.3], [k * 2, 0.1, 0.8]], 0.16 * k, bone ? main : steel, 7);
    else p = hull([{ y: -0.3, w: 1.6 * k, d: 1.1 * k, c: 0.12 }, { y: 0.9 * k, w: 1.6 * k, d: 1.1 * k, c: 0.12 }], accent);
    list.push(p.turn(0, span(0, 6.28), 0).move(x, y, z));
  }
  b.place(merge(...list), [0, 0, 0], 0, { bevel: 0.04 });
}

function horizon(b: StageBuilder, stage: Stage): void {
  const far = stage.half;
  if (stage.id === "drydock") {
    for (let i = 0; i < 18; i++) {
      const a = (i / 18) * 6.283 + 0.2;
      const r = far * span(1.7, 2.3);
      const at: V3 = [Math.sin(a) * r, rim(stage, Math.sin(a) * r, Math.cos(a) * r) - 6, Math.cos(a) * r];
      const kind = i % 3;
      if (kind === 0) {
        const silo: Poly[] = [];
        for (let k = 0; k < 4; k++) {
          const h = 46 + (k % 2) * 7;
          const c = lathe([[11, 0], [11, h], [9.6, h + 3.4], [3, h + 6.4], [2.6, h + 9]], 20, k % 2 ? second : main, "y");
          for (let q = 1; q < 6; q++) c.seam([0, (h * q) / 6, 0], [0, 1, 0], 0.5);
          silo.push(c.move(-36 + k * 24, 0, 0));
        }
        silo.push(hull([{ y: 58, w: 92, d: 5, c: 0.6 }, { y: 64, w: 92, d: 5, c: 0.6 }], accent), rod([-46, 0, 0], [-46, 74, 0], 2.4, trim, 10));
        b.place(merge(...silo), at, a, { bevel: 0.2 });
      } else {
        const bays = 4 + (i % 3);
        const w = 21;
        const wall = 17 + (i % 4) * 4;
        const prof: V2[] = [[(-bays * w) / 2, 0]];
        for (let k = 0; k < bays; k++) prof.push([(-bays * w) / 2 + k * w, wall], [(-bays * w) / 2 + k * w + 2.5, wall + 10]);
        prof.push([(bays * w) / 2, wall], [(bays * w) / 2, 0]);
        const shed = slab(prof.reverse(), 54, kind === 1 ? main : second, { axis: "z", inset: 0 });
        const body = hull([{ y: 0, w: bays * w - 1, d: 56, c: 1 }, { y: wall - 3, w: bays * w - 1, d: 56, c: 1 }], kind === 1 ? main : second);
        for (const d of [1, -1]) body.strips(body.pick([0, 0, d]), [1, 0, 0], bays * 2).forEach((q, k) => (k % 2 ? body.recess(q, 1.6, 1.4, deep) : body.panel(q, 0.8, 0.4)));
        b.place(merge(shed, body), at, a, { bevel: 0.15 });
      }
    }
    for (const [x, z] of [[-420, -260], [380, -390], [90, 470]] as V2[]) {
      const p = merge(rod([-9, 0, 0], [-3, 90, 0], 1.6, accent, 7), rod([9, 0, 0], [3, 90, 0], 1.6, accent, 7), rod([-34, 84, 0], [74, 104, 0], 2.2, accent, 7), rod([0, 90, 0], [0, 122, 0], 1.3, accent, 7), rod([0, 122, 0], [70, 103, 0], 0.4, frame, 6), rod([0, 122, 0], [-32, 85, 0], 0.4, frame, 6));
      b.place(p, [x, rim(stage, x, z) - 3, z], span(0, 6), { bevel: 0.1 });
    }
    return;
  }
  const ship = (x: number, z: number, yaw: number, k: number, roll: number): void => {
    const sec = (q: number, w: number, lo: number, hi: number): V3[] => [[w * 0.4, lo, q], [w, lo + 9, q], [w * 1.06, hi, q], [-w * 1.06, hi, q], [-w, lo + 9, q], [-w * 0.4, lo, q]];
    const p = loft([sec(-90, 13, 4, 34), sec(-60, 17, 0, 30), sec(30, 17, 0, 30), sec(66, 11, 0, 35), sec(92, 1.4, 5, 42)], main);
    p.seam([0, 13, 0], [0, 1, 0], 8, second, (n) => Math.abs(n[1]) < 0.7);
    const house = hull([{ y: 28, w: 27, d: 22, z: -58, c: 1 }, { y: 58, w: 25, d: 19, z: -58, c: 1 }], mark);
    for (const f of [house.pick([0, 0, 1]), house.pick([1, 0, 0]), house.pick([-1, 0, 0])]) for (const q of house.strips(f, [0, 1, 0], 6)) house.recess(q, 1.1, 0.5, deep);
    const mast = merge(rod([0, 30, 0], [0, 70, 0], 0.9, frame, 7), rod([0, 34, 0], [0, 62, 30], 0.6, frame, 7), rod([0, 30, 36], [0, 62, 36], 0.8, frame, 7), rod([0, 56, -62], [0, 82, -62], 1.6, accent, 9));
    b.place(merge(p, house, mast).scale(k).turn(0, 0, roll), [x, rim(stage, x, z) - 20 * k, z], yaw, { bevel: 0.25 });
  };
  if (stage.id === "saltpan") {
    ship(-430, 200, 0.7, 1.2, 0.16);
    ship(470, -260, 2.4, 1.4, -0.12);
    ship(120, 560, 1.4, 1.1, 0.24);
    ship(-190, -620, 4.4, 1.5, -0.2);
  } else {
    ship(-560, -220, 0.5, 1.3, 0.3);
    for (let i = 0; i < 11; i++) {
      const t = i / 10;
      for (const e of [-1, 1]) {
        const s = { t: "cyl" as const, x: 330 + e * (30 + 16 * Math.sin(t * 3.1)), z: -260 + t * 330, r: 6, y0: 0, y1: 62 + 34 * Math.sin(t * 3.1), tag: "rib" };
        rib(b, { ...s, x: e < 0 ? s.x - 1000 : s.x });
      }
    }
  }
}

function rim(stage: Stage, x: number, z: number): number {
  const d = Math.max(Math.abs(x), Math.abs(z)) - (stage.half + 12);
  if (d <= 0) return 0;
  const k = Math.min(1, d / 260);
  return k * k * (12 * Math.sin(x * 0.007 + 1.3) * Math.cos(z * 0.006) + 7 * Math.sin(x * 0.013 + z * 0.011)) + (d > 700 ? (d - 700) * 0.045 * (1 + 0.7 * Math.sin(x * 0.0021 + z * 0.0033)) : 0);
}

export function buildStage(stage: Stage): BufferGeometry {
  salt = 97 + stage.id.length * 13;
  const look = LOOKS[stage.id]!;
  const b = new StageBuilder(stage.id, look.palette, 5);
  b.joint("root", null, [0, 0, 0]);
  const gantries = stage.solids.filter((s): s is Extract<Solid, { t: "box" }> => s.tag === "gantry" && s.t === "box");
  for (const s of stage.solids) {
    if (s.t === "ramp") wedge(b, s);
    if (s.t === "cyl") {
      if (s.tag === "rib") rib(b, s);
      else if (s.tag === "bollard") b.place(lathe([[s.r * 1.1, s.y0], [s.r * 1.1, s.y0 + 0.8], [s.r * 0.74, s.y0 + 1.2], [s.r * 0.66, s.y0 + 3.4], [s.r, s.y0 + 4.2], [s.r, s.y1 - 0.5], [s.r * 0.86, s.y1]], 24, second, "y"), [s.x, 0, s.z], 0, { bevel: 0.1 });
      else rock(b, s, trim, mark);
    }
    if (s.t === "box") {
      if (s.tag === "hull") wreck(b, s);
      else if (s.tag === "quay") quay(b, s);
      else if (s.tag === "gantry") gantry(b, s, gantries.find((g) => g !== s)!);
      else if (s.tag === "container") crate(b, s, rnd() < 0.5 ? second : accent);
      else if (s.tag === "skull") skull(b, s, true);
      else if (s.tag === "vertebra") skull(b, s, false);
      else {
        const p = hull([{ y: s.y0, w: s.hx * 2, d: s.hz * 2, c: 0.5 }, { y: s.y1 - 0.7, w: s.hx * 2, d: s.hz * 2, c: 0.5 }, { y: s.y1, w: s.hx * 2 - 1, d: s.hz * 2 - 1, c: 0.5 }], s.tag === "deck" ? main : trim);
        for (const i of [0, 2, 4, 6]) for (const q of p.strips(p.cell(0, i), i % 4 ? [0, 0, 1] : [1, 0, 0], 4)) p.panel(q, 0.18, 0.14);
        for (const q of p.strips(p.pick([0, 1, 0]), [1, 0, 0], 5)) p.panel(q, 0.14, 0.1, 0.03, s.tag === "deck" ? frame : second);
        b.place(p, [s.x, 0, s.z], s.yaw, { bevel: 0.08 });
        b.place(bolts([[-s.hx + 1.4, s.y1, -s.hz + 1.4], [s.hx - 1.4, s.y1, -s.hz + 1.4], [-s.hx + 1.4, s.y1, s.hz - 1.4], [s.hx - 1.4, s.y1, s.hz - 1.4]], 0.5, "y", steel), [s.x, 0, s.z], s.yaw, { bevel: 0.05 });
      }
    }
  }
  edgeline(b, stage);
  litter(b, stage);
  horizon(b, stage);
  const g = b.geometry();
  g.deleteAttribute("skinIndex");
  g.deleteAttribute("skinWeight");
  g.computeBoundingSphere();
  return g;
}

export function buildGround(stage: Stage): BufferGeometry {
  const inner = 150;
  const e = stage.half + 12;
  const coords: number[] = [];
  const outer: number[] = [];
  for (let r = e + 14; r < 2700; r *= 1.075) outer.push(r);
  for (const r of outer.slice().reverse()) coords.push(-r);
  for (let i = 0; i <= inner; i++) coords.push(-e + (2 * e * i) / inner);
  coords.push(...outer);
  const n = coords.length;
  const pos = new Float32Array(n * n * 3);
  const idx: number[] = [];
  coords.forEach((z, j) => coords.forEach((x, i) => {
    const k = j * n + i;
    pos[k * 3] = x;
    const hill = stage.solids.reduce((h, s) => (s.t === "hill" ? Math.max(h, surfaceAt({ ...stage, solids: [s] }, x, z)) : h), 0);
    pos[k * 3 + 1] = hill + rim(stage, x, z);
    pos[k * 3 + 2] = z;
    if (i && j) idx.push(k - n - 1, k - 1, k, k - n - 1, k, k - n);
  }));
  const g = new BufferGeometry();
  g.setAttribute("position", new BufferAttribute(pos, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

export const linear = (hex: number): [number, number, number] => {
  const c = new Color(hex);
  return [c.r, c.g, c.b];
};
