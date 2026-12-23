import { BufferAttribute, BufferGeometry, Color } from "three/webgpu";
import { hulk, shed, vertebra } from "./hulk.ts";
import { dress } from "./dressing.ts";
import { type Span, hostsOf, spanOf } from "./glass.ts";
import { type AddOptions, Builder, MAT, type Palette, type PartInfo } from "../mech/build.ts";
import { bolts, merge, rod } from "../mech/kit.ts";
import { type Poly, type V2, type V3, hull, lathe, loft, slab, tube } from "../mech/poly.ts";
import { type Solid, type Stage, hillHeight, surfaceAt } from "../sim/stage.ts";

const { main, second, accent, frame, steel, rubber, trim, brass, mark, deep } = MAT;

export interface StageLook {
  sky: import("./sky.ts").SkyLook;
  soil: { kind: import("./loam.ts").Soil; low: number; high: number; patch: number; pool: number; relief: number; slab?: number };
  shade: [number, number, number];
  palette: Palette;
  dust: number;
}

const paint = (c: Record<string, number>): Palette => ({
  [main]: { color: c["main"]!, rough: 0.86, metal: 0 }, [second]: { color: c["second"]!, rough: 0.84, metal: 0 }, [accent]: { color: c["accent"]!, rough: 0.7, metal: 0 },
  [frame]: { color: c["frame"]!, rough: 0.8, metal: 0.2 }, [steel]: { color: 0x7c756c, rough: 0.55, metal: 0.6 }, [rubber]: { color: 0x25211f, rough: 0.9, metal: 0 },
  [trim]: { color: c["trim"]!, rough: 0.8, metal: 0 }, [brass]: { color: 0xa9864a, rough: 0.5, metal: 0.6 }, [mark]: { color: 0xe6dfcd, rough: 0.8, metal: 0 },
  [deep]: { color: 0x5b4c45, rough: 0.95, metal: 0 }, [MAT.gun]: { color: 0x4a4642, rough: 0.7, metal: 0.4 }, [MAT.edge]: { color: 0xbab2a4, rough: 0.6, metal: 0.4 },
  [MAT.eye]: { color: 0xffc060, rough: 0.4, metal: 0, glow: 1 }, [MAT.heat]: { color: 0x2a2320, rough: 0.6, metal: 0.4, glow: 0 },
});

export const LOOKS: Record<string, StageLook> = {
  saltpan: {
    sky: { zenith: 0x2f7f9c, mid: 0x86c0c6, haze: 0xf4e6d0, ground: 0xc9bcad, sun: 0xfff1da, sunPower: 4.6, sunDir: [-0.62, 0.55, 0.5], ambient: 0.4, half: 480, cloud: 0.55 },
    soil: { kind: "crust", low: 0xa59c93, high: 0xd2ccc2, patch: 0xb39a8a, pool: 0xa88590, relief: 0.75 }, shade: [0.34, 0.4, 0.5], dust: 0xe5dfd4,
    palette: paint({ main: 0xb0664a, second: 0x5c8f92, accent: 0xd9a648, frame: 0x6d5a50, trim: 0xe4d8c6 }),
  },
  drydock: {
    sky: { zenith: 0x5b7fae, mid: 0xb7b3c4, haze: 0xf4dcc2, ground: 0x9a9490, sun: 0xffe6c6, sunPower: 5.2, sunDir: [0.72, 0.5, 0.38], ambient: 0.6, half: 480, cloud: 0.7 },
    soil: { kind: "slab", low: 0xa3a5a4, high: 0xc3c4c0, patch: 0xa99e90, pool: 0x68777a, relief: 0.6, slab: 0.06 }, shade: [0.36, 0.4, 0.5], dust: 0xc9bfb0,
    palette: paint({ main: 0xbdb9b0, second: 0x55898a, accent: 0xb0735a, frame: 0x6e6a6b, trim: 0xe0b95a }),
  },
  whalefall: {
    sky: { zenith: 0x3f7480, mid: 0x9cc6c4, haze: 0xf0e7d3, ground: 0x8a8272, sun: 0xfff0d8, sunPower: 5.4, sunDir: [-0.55, 0.48, -0.5], ambient: 0.42, half: 480, cloud: 0.9 },
    soil: { kind: "silt", low: 0x7f8c84, high: 0xa9b0a3, patch: 0x9c8873, pool: 0x4f6f6a, relief: 0.75 }, shade: [0.34, 0.42, 0.46], dust: 0xdcd3bd,
    palette: { ...paint({ main: 0xf6efdf, second: 0xdfd3bd, accent: 0xc08a72, frame: 0x9c8d76, trim: 0xb0826e }), [MAT.heat]: { color: 0xa66048, rough: 0.8, metal: 0.1 } },
  },
};

const BODY = 0.05;

export class StageBuilder extends Builder {
  readonly spans: Span[] = [];
  private host = "root";
  private readonly fine = new Set<PartInfo>();

  constructor(id: string, palette: Palette, seed: number, hosts = 0) {
    super(id, palette, seed);
    this.joint("root", null, [0, 0, 0]);
    for (let i = 1; i <= hosts; i++) this.joint(`${i}`, null, [0, 0, 0]);
  }

  under(host: number, build: () => void): void {
    this.host = host ? `${host}` : "root";
    build();
    this.host = "root";
  }

  place(p: Poly, at: V3, yaw = 0, o: AddOptions = {}): void {
    const from = this.parts.length;
    this.armor(this.host, yaw ? p.turn(0, yaw, 0) : p, { ...o, at });
    for (const x of this.parts.slice(from)) if (!x.armor || (o.bevel ?? 0) < BODY) this.fine.add(x);
  }

  override geometry(): BufferGeometry {
    const g = super.geometry();
    const of = g.getAttribute("skinIndex");
    g.setAttribute("aHost", new BufferAttribute(Float32Array.from({ length: of.count }, (_, i) => of.getX(i)), 1));
    for (const name of ["skinIndex", "skinWeight", "aLook"]) g.deleteAttribute(name);
    this.group(g);
    g.computeBoundingSphere();
    return g;
  }

  private group(g: BufferGeometry): void {
    const index = g.getIndex()!.array as Uint32Array;
    let from = 0;
    const runs = this.parts.map((part) => {
      let end = from;
      while (end < index.length && index[end]! < part.to) end += 3;
      const run = { part, tris: index.subarray(from, end) };
      from = end;
      return run;
    });
    const out = new Uint32Array(index.length);
    g.setIndex(new BufferAttribute(out, 1));
    let at = 0;
    this.bones.forEach(({ name }, host) => {
      const own = runs.filter((r) => r.part.bone === name).toReversed();
      const lay = (list: typeof own): number => {
        const start = at;
        for (const { tris } of list) {
          out.set(tris, at);
          at += tris.length;
        }
        return start;
      };
      lay(own.filter((r) => this.fine.has(r.part)));
      const start = lay(own.filter((r) => !this.fine.has(r.part)));
      if (host && at > start) this.spans.push(spanOf(g, host, start, at - start));
    });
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
  const own = Math.abs(Math.sin(s.x * 3.1 + s.z * 1.7)) * 40;
  const rag = (k: number): number => Math.sin(k * 5.3 + own) * 1.5 + Math.sin(k * 11.9 + own) * 0.9;
  const rings: V3[][] = [];
  for (let i = 0; i <= n; i++) {
    const z = -hz + (2 * hz * i) / n;
    const end = i === 0 ? -1 : i === n ? 1 : 0;
    rings.push(sec(z, end ? 1.02 : 1 + 0.012 * Math.sin(i * 2.7 + own)).map((v, k): V3 => [v[0], v[1], v[2] + end * rag(k + (end + 1) * 9)]));
  }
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
  const torn: Poly[] = [];
  const m = Math.round(hz / 2.6);
  for (const e of [-1, 1]) for (let k = 0; k < m; k++) {
    const z0 = -hz + (2 * hz * k) / m;
    const z1 = z0 + (2 * hz) / m;
    const sheer = (q: number): number => Math.min(4.6, 0.7 + (Math.sin(q * 0.55 + own + e) + 0.6 * Math.sin(q * 1.7 + own * 2 + e)) * 1.9);
    const u = sheer(k);
    const v = sheer(k + 1);
    if (u < 0.3 && v < 0.3) continue;
    const lean = e * 0.35;
    torn.push(loft([
      [[e * (hx - 0.32), h - 0.6, z0], [e * (hx + 0.02), h - 0.6, z0], [e * (hx + 0.02), h - 0.6, z1], [e * (hx - 0.32), h - 0.6, z1]],
      [[e * (hx - 0.3) + lean, h + Math.max(-0.2, u), z0], [e * hx + lean, h + Math.max(-0.2, u), z0], [e * hx + lean, h + Math.max(-0.2, v), z1], [e * (hx - 0.3) + lean, h + Math.max(-0.2, v), z1]],
    ].map((r) => (e > 0 ? r : r.slice().reverse()) as unknown as V3[]), k % 5 === 2 ? second : main));
    if (k % 2) torn.push(tube([[e * (hx - 0.5), h - 0.4, z0], [e * (hx - 0.5) + lean * 0.8, h + u + 0.7, z0 + 0.3]], 0.17, frame, 6));
  }
  for (const e of [-1, 1]) for (let k = 0; k < 9; k++) {
    const side = k % 3 === 2 ? 0 : k % 3 ? 1 : -1;
    const y = side ? h * (0.3 + 0.075 * k) : h - 0.15;
    const x = side ? side * hx : -hx * 0.8 + (k / 9) * hx * 1.6;
    const l = 1.8 + Math.abs(rag(k * 3 + e)) * 1.5;
    const curl = 0.6 + Math.abs(rag(k + 4)) * 0.7;
    const w = 1.5;
    const pt = (t: number, o: number): V3 => (side ? [x + side * curl * t * t, y + o * w * (1 - t * 0.7), e * (hz - 0.4 + l * t)] : [x + o * w * (1 - t * 0.7), y + curl * t * t, e * (hz - 0.4 + l * t)]);
    const strip = [0, 0.4, 0.75, 1].map((t): V3[] => {
      const p0 = pt(t, -1);
      const p1 = pt(t, 1);
      const d: V3 = side ? [side * 0.22, 0, 0] : [0, 0.22, 0];
      const r: V3[] = [p0, p1, [p1[0] - d[0], p1[1] - d[1], p1[2]], [p0[0] - d[0], p0[1] - d[1], p0[2]]];
      return (side ? side * e : -e) > 0 ? r.slice().reverse() : r;
    });
    torn.push(loft(strip, side ? main : frame));
  }
  b.place(merge(...torn), at, s.yaw, { bevel: 0.03 });
  const ribs: Poly[] = [];
  for (let k = 1; k < n * 2; k++) {
    const z = -hz + (hz * k) / n;
    if (rnd() < 0.2) continue;
    for (const e of [-1, 1]) ribs.push(tube([[e * hx * 0.94, h * 0.18, z], [e * hx * 1.005, h * 0.4, z], [e * hx * 1.005, h * 0.98, z]], 0.12, frame, 6));
  }
  b.place(merge(...ribs), at, s.yaw, { bevel: 0.02 });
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

function crib(b: StageBuilder, s: Extract<Solid, { t: "box" }>): void {
  const cap = 1.5;
  const rows = Math.max(3, Math.round((s.y1 - cap) / 1.5));
  const h = (s.y1 - cap) / rows;
  const logs: Poly[] = [];
  for (let i = 0; i < rows; i++) {
    const along = i % 2 === 0;
    const len = along ? s.hz : s.hx;
    const wide = along ? s.hx : s.hz;
    const n = Math.max(3, Math.round(wide / 1.9));
    for (let k = 0; k < n; k++) {
      const o = -wide + 0.85 + (k * (wide * 2 - 1.7)) / (n - 1);
      const w = 1.62 + rnd() * 0.1;
      const l = len * 2 - rnd() * 0.5;
      const ring = (y: number) => ({ y, w: along ? w : l, d: along ? l : w, x: along ? o : 0, z: along ? 0 : o, c: 0.16 });
      logs.push(hull([ring(i * h + 0.02), ring((i + 1) * h - 0.04)], rnd() < 0.22 ? second : main));
    }
  }
  b.place(merge(...logs), [s.x, 0, s.z], s.yaw, { bevel: 0.06 });
  const top = hull([{ y: s.y1 - cap, w: s.hx * 2, d: s.hz * 2, c: 0.4 }, { y: s.y1, w: s.hx * 2, d: s.hz * 2, c: 0.4 }], accent);
  for (const q of top.strips(top.pick([0, 1, 0]), [0, 0, 1], 5)) top.panel(q, 0.3, 0.12, 0.05);
  for (const d of [[0, 0, 1], [0, 0, -1], [1, 0, 0], [-1, 0, 0]] as V3[]) top.strips(top.pick(d), d[2] ? [1, 0, 0] : [0, 0, 1], 6).forEach((q) => top.recess(q, 0.2, 0.4));
  b.place(top, [s.x, 0, s.z], s.yaw, { bevel: 0.07 });
  const ties: Poly[] = [];
  for (const x of [-1, 1]) for (const z of [-1, 1]) ties.push(tube([[x * s.hx * 0.62, s.y1 - cap, z * (s.hz + 0.12)], [x * s.hx * 0.62, 0, z * (s.hz + 0.12)]], 0.16, steel, 6), tube([[x * (s.hx + 0.12), s.y1 - cap, z * s.hz * 0.6], [x * (s.hx + 0.12), 0, z * s.hz * 0.6]], 0.16, steel, 6));
  b.place(merge(...ties), [s.x, 0, s.z], s.yaw, { bevel: 0.01 });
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

function rib(b: StageBuilder, s: Extract<Solid, { t: "cyl" }>, side: number, yaw = 0): void {
  const n = 18;
  const h = s.y1;
  const own = Math.abs(Math.sin(s.x * 12.7 + s.z * 4.31));
  const top = h + 4 + own * 13;
  const rows = 26;
  const rings: V3[][] = [];
  for (let k = 0; k <= rows; k++) {
    const t = k / rows;
    const y = t * top - (k === 0 ? 1.5 : 0);
    const over = Math.max(0, y - h * 0.5) / (h * 0.5 + 14);
    const cx = side * (over ** 1.8 * 27 - 1.4 * Math.sin(t * 3)) + Math.sin(t * 5 + own * 6) * 0.35;
    const cz = Math.sin(t * 2.2 + own * 4) * 1.5 * t;
    const knob = 0.42 * Math.exp(-(((t - 0.03) / 0.05) ** 2));
    const r = s.r * (1 - 0.68 * t ** 1.35 + knob - 0.1 * Math.exp(-(((t - 0.16) / 0.07) ** 2)));
    const tip = Math.max(0, (t - 0.9) / 0.1);
    rings.push(Array.from({ length: n }, (_, i): V3 => {
      const u = (i / n) * Math.PI * 2;
      const c = Math.cos(u);
      const groove = 1 - 0.3 * Math.exp(-(((c * side + 1) / 0.22) ** 2)) * Math.min(1, t * 5);
      const rough = 1 + 0.05 * Math.sin(u * 3 + k * 0.9 + own * 9) + 0.03 * Math.sin(u * 7 - k * 1.7);
      const split = tip * (Math.sin(u * 2.5 + own * 20) * 0.8 + Math.sin(u * 5 + own * 7) * 0.5);
      return [cx + c * r * 0.62 * groove * rough, y - c * r * over * side + split, cz + Math.sin(u) * r * rough];
    }));
  }
  const p = loft(rings, main);
  for (const f of p.faces) {
    f.soft = true;
    const k = Number(f.tag.slice(1));
    if (k < 2 || k > rows - 2) f.mat = second;
  }
  b.place(p, [s.x, 0, s.z], yaw, { bevel: 0.1 });
}

function drift(b: StageBuilder, stage: Stage, s: Solid, tall: number): void {
  if (s.t === "hill" || s.t === "ramp") return;
  const n = 44;
  const own = s.x * 0.37 + s.z * 0.71;
  const edge = (u: number, grow: number): V2 => {
    const c = Math.cos(u);
    const q = Math.sin(u);
    if (s.t === "cyl") return [c * (s.r + grow), q * (s.r + grow)];
    const k = 1 / Math.max(Math.abs(c) / s.hx, Math.abs(q) / s.hz);
    const l = Math.hypot(c * k, q * k);
    return [c * k * (1 + grow / l), q * k * (1 + grow / l)];
  };
  const yaw = s.t === "box" ? s.yaw : 0;
  const ring = (grow: (i: number) => number, lift: (i: number) => number): V3[] => Array.from({ length: n }, (_, i): V3 => {
    const [x, z] = edge((-i / n) * Math.PI * 2, grow(i));
    const wx = s.x + x * Math.cos(yaw) + z * Math.sin(yaw);
    const wz = s.z - x * Math.sin(yaw) + z * Math.cos(yaw);
    return [x, surfaceAt(stage, wx, wz) + lift(i), z];
  });
  const heap = (i: number): number => {
    const u = (i / n) * Math.PI * 2;
    return Math.max(0.12, 0.42 + 0.4 * Math.sin(u * 2 + own) + 0.28 * Math.sin(u * 5 + own * 2.3) + 0.12 * Math.sin(u * 11 + own));
  };
  const p = loft([
    ring((i) => 1.6 + heap(i) * tall * 2.6, () => -0.35),
    ring((i) => 0.8 + heap(i) * tall * 1.2, (i) => heap(i) * tall * 0.34),
    ring((i) => 0.2 + heap(i) * tall * 0.4, (i) => heap(i) * tall * 0.78),
    ring(() => -0.7, (i) => heap(i) * tall),
  ], stage.id === "saltpan" ? mark : stage.id === "drydock" ? main : second, [false, false]);
  for (const f of p.faces) f.soft = true;
  b.place(p, [s.x, 0, s.z], yaw, { bevel: 0.02 });
}

function skull(b: StageBuilder, s: Extract<Solid, { t: "box" }>): void {
  const { hx, hz } = s;
  const h = s.y1;
  const at: V3 = [s.x, 0, s.z];
  const soft = (p: Poly): Poly => {
    for (const f of p.faces) f.soft = true;
    return p;
  };
  const round = (n: number, f: (u: number) => V3): V3[] => Array.from({ length: n }, (_, i) => f((i / n) * Math.PI * 2));
  const dome = loft(Array.from({ length: 19 }, (_, k): V3[] => {
    const t = k / 18;
    const z = -hz * 1.15 + t * hz * 2.2;
    const w = hx * (0.16 + 0.86 * Math.sin(Math.min(1, t * 1.3) * Math.PI * 0.6)) * (t > 0.9 ? 0.86 : 1);
    const top = h * (0.24 + 0.76 * Math.sin(Math.min(1, t * 1.2) * Math.PI * 0.6)) * (t > 0.9 ? 0.9 : 1);
    return round(28, (u) => {
      const c = Math.cos(u);
      const q = Math.sin(u);
      const socket = Math.exp(-(((Math.abs(c) - 0.92) / 0.2) ** 2) - (((t - 0.42) / 0.13) ** 2) - (((q - 0.05) / 0.42) ** 2));
      const brow = Math.exp(-(((Math.abs(c) - 0.75) / 0.25) ** 2) - (((t - 0.56) / 0.12) ** 2)) * Math.max(0, q);
      const ridge = 0.1 * Math.exp(-((c / 0.12) ** 2)) * Math.max(0, q) * Math.sin(t * Math.PI);
      const k0 = 1 - socket * 0.6 + brow * 0.12 + ridge + 0.012 * Math.sin(u * 6 + k);
      return [c * w * k0, top * 0.46 + q * top * 0.54 * k0, z];
    });
  }), main);
  b.place(soft(dome), at, s.yaw, { bevel: 0.14 });
  const beam = (path: V3[], r: (t: number) => V2, mat: number): Poly => soft(loft(path.map((v, k): V3[] => {
    const [rx, ry] = r(k / (path.length - 1));
    return round(14, (u) => [v[0] + Math.cos(u) * rx, v[1] + Math.sin(u) * ry, v[2] + Math.sin(u) * ry * 0.2]);
  }), mat));
  const list: Poly[] = [];
  for (const e of [-1, 1]) {
    list.push(beam(Array.from({ length: 12 }, (_, k): V3 => [e * (hx * 0.42 - k * 0.42), h * 0.52 - k * k * 0.075, -hz * 0.9 - k * 3.1]).reverse(), (t) => [0.5 + 2.4 * t, 0.5 + 2.2 * t], main));
    list.push(beam(Array.from({ length: 14 }, (_, k): V3 => [e * (hx * 1.02 + Math.sin((k / 13) * Math.PI) * 5.5 - k * 0.72), 1.4 + (k < 2 ? (2 - k) * 1.6 : 0), hz * 0.3 - k * 3.6]).reverse(), (t) => [0.6 + 1.0 * t, 0.8 + 1.5 * t], second));
  }
  for (const p of list) b.place(p, at, s.yaw, { bevel: 0.08 });
}

function litter(b: StageBuilder, stage: Stage): void {
  const free = (x: number, z: number, r: number): boolean => stage.solids.every((s) => (s.t === "hill" ? true : Math.hypot(x - s.x, z - s.z) > r + ("r" in s ? s.r : Math.hypot(s.hx, s.hz) * 0.9)));
  const bone = stage.id === "whalefall";
  const list: Poly[] = [];
  for (let i = 0; i < 420; i++) {
    const x = span(-stage.half, stage.half);
    const z = span(-stage.half, stage.half);
    if (!free(x, z, 4)) continue;
    const y = surfaceAt(stage, x, z);
    const k = 0.2 + 1.3 * rnd() ** 2.4;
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
  const k = far / 225;
  if (stage.id === "drydock") {
    hulk(b, [-60 * k, -10, 430 * k], 1.75, 0.1, 5);
    for (let i = 0; i < 18; i++) {
      const a = (i / 18) * 6.283 + 0.2;
      const r = far * span(1.45, 1.9);
      if (Math.abs(a - 6.15) < 0.55 || a < 0.5) continue;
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
      } else shed(b, at, a, i % 6 === 1 ? 0 : i % 6 === 4 ? 2 : i % 6 === 2 ? 1 : 0, i);
    }
    for (const [x, z] of [[-420 * k, -260 * k], [380 * k, -390 * k], [90 * k, 470 * k]] as V2[]) {
      const p = merge(rod([-9, 0, 0], [-3, 90, 0], 1.6, accent, 7), rod([9, 0, 0], [3, 90, 0], 1.6, accent, 7), rod([-34, 84, 0], [74, 104, 0], 2.2, accent, 7), rod([0, 90, 0], [0, 122, 0], 1.3, accent, 7), rod([0, 122, 0], [70, 103, 0], 0.4, frame, 6), rod([0, 122, 0], [-32, 85, 0], 0.4, frame, 6));
      b.place(p, [x, rim(stage, x, z) - 3, z], span(0, 6), { bevel: 0.1 });
    }
    return;
  }
  if (stage.id === "saltpan") {
    hulk(b, [-90 * k, -12, 440 * k], 1.2, 0.2, 2);
    hulk(b, [330 * k, -14, -400 * k], 2.3, -0.24, 9);
    hulk(b, [-520 * k, -14, 60 * k], 2.9, 0.16, 17);
  } else {
    hulk(b, [-520 * k, -18, -250 * k], 0.5, 0.26, 21, MAT.heat);
    hulk(b, [120 * k, -16, 470 * k], 1.9, -0.3, 4, MAT.heat);
    for (let i = 0; i < 6; i++) vertebra(b, [-150 + i * 52, rim(stage, -150 + i * 52, -far - 110 - i * 9) - 3, -far - 110 - i * 9], 1.4 + i * 0.05, 12, 12, 26);
    for (let i = 0; i < 11; i++) {
      const t = i / 10;
      for (const e of [-1, 1]) {
        rib(b, { t: "cyl", x: far + 130 + e * (30 + 16 * Math.sin(t * 3.1)), z: -260 + t * 330, r: 6, y0: 0, y1: 62 + 34 * Math.sin(t * 3.1), tag: "rib" }, -e);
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

export function buildStage(stage: Stage): { near: BufferGeometry; far: BufferGeometry; hosts: Span[] } {
  salt = 97 + stage.id.length * 13;
  const look = LOOKS[stage.id]!;
  const b = new StageBuilder(stage.id, look.palette, 5, stage.solids.length);
  const gantries = stage.solids.filter((s): s is Extract<Solid, { t: "box" }> => s.tag === "gantry" && s.t === "box");
  const host = hostsOf(stage);
  stage.solids.forEach((s, i) => b.under(host[i]!, () => {
    if (s.t === "ramp") wedge(b, s);
    if (s.t === "cyl") {
      if (s.tag === "rib") rib(b, s, 1, s.z < 0 ? -Math.PI / 2 : Math.PI / 2);
      else if (s.tag === "bollard") b.place(lathe([[s.r * 1.1, s.y0], [s.r * 1.1, s.y0 + 0.8], [s.r * 0.74, s.y0 + 1.2], [s.r * 0.66, s.y0 + 3.4], [s.r, s.y0 + 4.2], [s.r, s.y1 - 0.5], [s.r * 0.86, s.y1]], 24, second, "y"), [s.x, 0, s.z], 0, { bevel: 0.1 });
      else rock(b, s, trim, mark);
    }
    if (s.t === "box") {
      if (s.tag === "beam" || (s.tag.startsWith("ship") && s.tag !== "ship.stern")) return;
      if (s.tag === "ship.stern") hulk(b, [s.x, -1, s.z + 84], s.yaw, 0, 9, main, true);
      else if (s.tag === "hull") wreck(b, s);
      else if (s.tag === "quay") quay(b, s);
      else if (s.tag === "gantry") gantry(b, s, gantries.find((g) => g !== s)!);
      else if (s.tag === "container") crate(b, s, rnd() < 0.5 ? second : accent);
      else if (s.tag === "block") crib(b, s);
      else if (s.tag === "skull") skull(b, s);
      else if (s.tag === "vertebra") vertebra(b, [s.x, 0, s.z], s.yaw, s.hx, s.hz, s.y1);
      else {
        const p = hull([{ y: s.y0, w: s.hx * 2, d: s.hz * 2, c: 0.5 }, { y: s.y1 - 0.7, w: s.hx * 2, d: s.hz * 2, c: 0.5 }, { y: s.y1, w: s.hx * 2 - 1, d: s.hz * 2 - 1, c: 0.5 }], s.tag === "deck" ? main : trim);
        for (const i of [0, 2, 4, 6]) for (const q of p.strips(p.cell(0, i), i % 4 ? [0, 0, 1] : [1, 0, 0], 4)) p.panel(q, 0.18, 0.14);
        for (const q of p.strips(p.pick([0, 1, 0]), [1, 0, 0], 5)) p.panel(q, 0.14, 0.1, 0.03, s.tag === "deck" ? frame : second);
        b.place(p, [s.x, 0, s.z], s.yaw, { bevel: 0.08 });
        b.place(bolts([[-s.hx + 1.4, s.y1, -s.hz + 1.4], [s.hx - 1.4, s.y1, -s.hz + 1.4], [-s.hx + 1.4, s.y1, s.hz - 1.4], [s.hx - 1.4, s.y1, s.hz - 1.4]], 0.5, "y", steel), [s.x, 0, s.z], s.yaw, { bevel: 0.05 });
      }
    }
  }));
  for (const s of stage.solids) if (s.tag !== "beam" && s.tag !== "ship.house") drift(b, stage, s, s.tag === "hull" ? 3.4 : s.tag === "quay" || s.tag === "container" || s.tag === "gantry" ? 1.3 : 2.4);
  dress(b, stage);
  litter(b, stage);
  const distant = new StageBuilder(`${stage.id}-far`, look.palette, 6);
  horizon(distant, stage);
  return { near: b.geometry(), far: distant.geometry(), hosts: b.spans };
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
  const hills = stage.solids.filter((s) => s.t === "hill");
  coords.forEach((z, j) => coords.forEach((x, i) => {
    const k = j * n + i;
    pos[k * 3] = x;
    const hill = hills.reduce((h, s) => Math.max(h, hillHeight(s, x, z)), 0);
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
