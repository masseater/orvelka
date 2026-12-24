import { Matrix4, Vector3 } from "three/webgpu";
import type { Baked } from "./bake.ts";
import { cross, dot, mixv, sub } from "./vec.ts";

export type V2 = readonly [number, number];
export type V3 = readonly [number, number, number];

export interface Face {
  v: number[];
  mat: number;
  cav: number;
  rnd: number;
  tag: string;
  soft?: boolean;
}

const add = (a: V3, b: V3): V3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const mul = (a: V3, k: number): V3 => [a[0] * k, a[1] * k, a[2] * k];
const len = (a: V3): number => Math.hypot(a[0], a[1], a[2]);
const norm = (a: V3): V3 => {
  const l = len(a);
  return l > 1e-12 ? mul(a, 1 / l) : [0, 1, 0];
};

let seed = 7;
export const reseed = (n: number): void => {
  seed = n;
};
const rnd = (): number => {
  seed = (Math.imul(seed, 1664525) + 1013904223) | 0;
  return (seed >>> 0) / 4294967296;
};

export class Poly {
  pos: V3[] = [];
  faces: Face[] = [];
  sides = 0;

  vert(p: V3): number {
    this.pos.push(p);
    return this.pos.length - 1;
  }

  face(v: number[], mat: number, tag = "", cav = 0): number {
    this.faces.push({ v, mat, cav, rnd: rnd(), tag });
    return this.faces.length - 1;
  }

  cell(ring: number, side: number): Face {
    return this.faces[ring * this.sides + ((side % this.sides) + this.sides) % this.sides]!;
  }

  normal(f: Face): V3 {
    let n: V3 = [0, 0, 0];
    const p0 = this.pos[f.v[0]!]!;
    for (let i = 1; i + 1 < f.v.length; i++) n = add(n, cross(sub(this.pos[f.v[i]!]!, p0), sub(this.pos[f.v[i + 1]!]!, p0)));
    return norm(n);
  }

  center(f: Face): V3 {
    let c: V3 = [0, 0, 0];
    for (const i of f.v) c = add(c, this.pos[i]!);
    return mul(c, 1 / f.v.length);
  }

  pick(dir: V3, tag?: string): Face {
    const d = norm(dir);
    let best = this.faces[0]!;
    let score = -9;
    for (const f of this.faces) {
      if (tag !== undefined && f.tag !== tag) continue;
      const s = dot(this.normal(f), d) + dot(this.center(f), d) * 1e-4;
      if (s > score) {
        score = s;
        best = f;
      }
    }
    return best;
  }

  pickAll(dir: V3, min = 0.8): Face[] {
    const d = norm(dir);
    return this.faces.filter((f) => dot(this.normal(f), d) >= min);
  }

  near(p: V3): Face {
    let best = this.faces[0]!;
    let score = 1e9;
    for (const f of this.faces) {
      const s = len(sub(this.center(f), p));
      if (s < score) {
        score = s;
        best = f;
      }
    }
    return best;
  }

  inset(f: Face, amount: number, push = 0): Face {
    const n = this.normal(f);
    const c = f.v.length;
    const src = f.v.map((i) => this.pos[i]!);
    const inner: number[] = [];
    for (let i = 0; i < c; i++) {
      const p = src[i]!;
      const a = norm(sub(p, src[(i + c - 1) % c]!));
      const b = norm(sub(src[(i + 1) % c]!, p));
      const ia = cross(n, a);
      const ib = cross(n, b);
      const k = 1 + dot(ia, ib);
      const u = k > 0.15 ? mul(add(ia, ib), amount / k) : mul(ia, amount);
      inner.push(this.vert(add(add(p, u), mul(n, push))));
    }
    const outer = f.v.slice();
    for (let i = 0; i < c; i++) {
      const j = (i + 1) % c;
      this.face([outer[i]!, outer[j]!, inner[j]!, inner[i]!], f.mat, "side", push < 0 ? 0.6 : 0);
    }
    f.v = inner;
    return f;
  }

  extrude(f: Face, h: number, scale = 0): Face {
    return this.inset(f, scale, h);
  }

  panel(f: Face, margin: number, depth = 0.05, gap = 0.03, mat?: number): Face {
    const base = f.mat;
    this.inset(f, margin);
    const rim = this.faces.length;
    this.inset(f, 0.004, -depth);
    this.inset(f, Math.min(gap, 0.034));
    this.inset(f, 0.004, depth);
    for (let i = rim; i < this.faces.length; i++) {
      const g = this.faces[i]!;
      g.cav = 1;
      g.mat = base;
    }
    if (mat !== undefined) f.mat = mat;
    f.tag = "panel";
    f.cav = 0;
    f.rnd = rnd();
    return f;
  }

  recess(f: Face, margin: number, depth: number, mat?: number): Face {
    this.inset(f, margin);
    const wall = this.faces.length;
    this.inset(f, depth * 0.12, -depth);
    if (mat !== undefined && depth > 0.09) for (let i = wall; i < this.faces.length; i++) this.faces[i]!.mat = mat;
    f.cav = 0.55;
    if (mat !== undefined) f.mat = mat;
    f.tag = "recess";
    return f;
  }

  clad(f: Face, margin: number, height: number, dark: number): Face {
    const base = f.mat;
    this.inset(f, margin);
    const wall = this.faces.length;
    this.inset(f, 0.006, -0.12);
    this.inset(f, 0.05);
    this.inset(f, 0.006, 0.12 + height);
    for (let i = wall; i < this.faces.length; i++) {
      const g = this.faces[i]!;
      g.cav = i < this.faces.length - f.v.length ? 1 : 0;
      g.mat = i < this.faces.length - f.v.length ? dark : base;
    }
    this.inset(f, height * 0.7, height * 0.55);
    f.mat = base;
    f.rnd = rnd();
    return f;
  }

  plateau(f: Face, margin: number, height: number, slope = 0.5, mat?: number): Face {
    this.inset(f, margin);
    this.inset(f, height * slope, height);
    if (mat !== undefined) f.mat = mat;
    return f;
  }

  private insertOnEdge(a: number, b: number, at: number, skip: Face): void {
    for (const g of this.faces) {
      if (g === skip) continue;
      for (let i = 0; i < g.v.length; i++) {
        const p = g.v[i]!;
        const q = g.v[(i + 1) % g.v.length]!;
        if ((p === a && q === b) || (p === b && q === a)) {
          g.v.splice(i + 1, 0, at);
          return;
        }
      }
    }
  }

  cut(f: Face, point: V3, planeNormal: V3): Face[] {
    const d = norm(planeNormal);
    const flat = (k: number): number => (Math.abs(k) < 1e-5 ? 0 : k);
    const side = f.v.map((i) => flat(dot(sub(this.pos[i]!, point), d)));
    const loop: { id: number; s: number }[] = [];
    const c = f.v.length;
    if (!side.some((k) => k > 0) || !side.some((k) => k < 0)) return [f];
    const on: number[] = [];
    for (let i = 0; i < c; i++) {
      const j = (i + 1) % c;
      if (side[i] === 0) on.push(i);
      loop.push({ id: f.v[i]!, s: side[i]! });
      if (side[i]! * side[j]! < 0) on.push(i);
    }
    if (on.length !== 2) return [f];
    const next: { id: number; s: number }[] = [];
    for (let i = 0; i < c; i++) {
      const j = (i + 1) % c;
      next.push(loop[i]!);
      if (side[i]! * side[j]! < 0) {
        const t = side[i]! / (side[i]! - side[j]!);
        const m = this.vert(mixv(this.pos[f.v[i]!]!, this.pos[f.v[j]!]!, t));
        this.insertOnEdge(f.v[i]!, f.v[j]!, m, f);
        next.push({ id: m, s: 0 });
      }
    }
    f.v = next.filter((q) => q.s >= 0).map((q) => q.id);
    const g: Face = { v: next.filter((q) => q.s <= 0).map((q) => q.id), mat: f.mat, cav: f.cav, rnd: f.rnd, tag: f.tag, soft: f.soft };
    this.faces.push(g);
    return [f, g];
  }

  seam(point: V3, planeNormal: V3, width = 0.035, mat?: number, filter?: (n: V3, f: Face) => boolean): this {
    const d = norm(planeNormal);
    for (const f of this.faces.slice()) {
      if (f.cav > 0 || (filter && !filter(this.normal(f), f))) continue;
      this.cut(f, add(point, mul(d, -width / 2)), d);
      const r = this.cut(f, add(point, mul(d, width / 2)), d);
      if (r.length < 2) continue;
      const band = r[1]!;
      if (this.reach(band, point, d) > width * 0.51) continue;
      if (mat === undefined) {
        band.cav = 0.9;
        band.tag = "seam";
      } else band.mat = mat;
    }
    return this;
  }

  private reach(f: Face, point: V3, d: V3): number {
    return Math.max(...f.v.map((i) => Math.abs(dot(sub(this.pos[i]!, point), d))));
  }

  strips(f: Face, dir: V3, n: number): Face[] {
    const d = norm(dir);
    const ds = f.v.map((i) => dot(this.pos[i]!, d));
    const lo = Math.min(...ds);
    const hi = Math.max(...ds);
    const out: Face[] = [];
    let rest = f;
    for (let i = 1; i < n; i++) {
      const r = this.cut(rest, mul(d, lo + ((hi - lo) * i) / n), d);
      if (r.length < 2) break;
      out.push(r[1]!);
      rest = r[0]!;
    }
    out.push(rest);
    return out;
  }

  vent(f: Face, dir: V3, n: number, depth: number, matSlat: number, matDark: number): void {
    this.recess(f, 0.06, depth, matDark);
    for (const s of this.strips(f, dir, n)) {
      this.inset(s, 0.035);
      this.inset(s, 0.03, depth * 0.62);
      s.mat = matSlat;
      s.cav = 0.2;
    }
  }

  move(x: number, y: number, z: number): this {
    this.pos = this.pos.map((p) => [p[0] + x, p[1] + y, p[2] + z]);
    return this;
  }

  wedge(y: number, side: 1 | -1, slope: number, gap: number): this {
    this.pos = this.pos.map((v) => {
      const far = Math.abs(v[1] - y) * slope + gap;
      return v[2] * side > far ? [v[0], v[1], far * side] : v;
    });
    return this;
  }

  scale(x: number, y = x, z = x): this {
    this.pos = this.pos.map((p) => [p[0] * x, p[1] * y, p[2] * z]);
    if (x * y * z < 0) for (const f of this.faces) f.v.reverse();
    return this;
  }

  turn(x: number, y = 0, z = 0): this {
    const m = new Matrix4().makeRotationZ(z).multiply(new Matrix4().makeRotationY(y)).multiply(new Matrix4().makeRotationX(x));
    const v = new Vector3();
    this.pos = this.pos.map((p) => {
      v.set(p[0], p[1], p[2]).applyMatrix4(m);
      return [v.x, v.y, v.z];
    });
    return this;
  }

  clone(): Poly {
    const p = new Poly();
    p.pos = this.pos.slice();
    p.sides = this.sides;
    p.faces = this.faces.map((f) => ({ ...f, v: f.v.slice() }));
    return p;
  }

  mirror(): Poly {
    return this.clone().scale(-1, 1, 1);
  }

  paint(mat: number, filter: (n: V3, f: Face) => boolean): this {
    for (const f of this.faces) if (filter(this.normal(f), f)) f.mat = mat;
    return this;
  }
}

export function loft(rings: V3[][], mat: number, caps: [boolean, boolean] = [true, true]): Poly {
  const p = new Poly();
  const n = rings[0]!.length;
  p.sides = n;
  const ids = rings.map((r) => r.map((v) => p.vert(v)));
  for (let k = 0; k + 1 < rings.length; k++) {
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n;
      p.face([ids[k]![i]!, ids[k]![j]!, ids[k + 1]![j]!, ids[k + 1]![i]!], mat, `r${k}`);
    }
  }
  if (caps[0]) p.face(ids[0]!.slice().reverse(), mat, "cap0");
  if (caps[1]) p.face(ids[ids.length - 1]!.slice(), mat, "cap1");
  let volume = 0;
  for (const f of p.faces) volume += dot(p.normal(f), p.center(f)) * area(p, f);
  if (volume < 0) for (const f of p.faces) f.v.reverse();
  return p;
}

function area(p: Poly, f: Face): number {
  let a: V3 = [0, 0, 0];
  const o = p.pos[f.v[0]!]!;
  for (let i = 1; i + 1 < f.v.length; i++) a = add(a, cross(sub(p.pos[f.v[i]!]!, o), sub(p.pos[f.v[i + 1]!]!, o)));
  return len(a) / 2;
}

export interface Ring {
  y: number;
  w: number;
  d: number;
  x?: number;
  z?: number;
  c?: number | [number, number, number, number];
  tilt?: number;
  front?: number;
}

export function octagon(r: Ring): V3[] {
  const c = r.c ?? 0.25;
  const [fr, fl, bl, br] = typeof c === "number" ? [c, c, c, c] : c;
  const w = r.w / 2;
  const d = r.d / 2;
  const x = r.x ?? 0;
  const z = r.z ?? 0;
  const fw = w * (r.front ?? 1);
  const at = (px: number, pz: number): V3 => [x + px, r.y + (r.tilt ?? 0) * pz, z + pz];
  return [
    at(fw - fr, d), at(-fw + fl, d), at(-w, d - fl), at(-w, -d + bl), at(-w + bl, -d), at(w - br, -d), at(w, -d + br), at(w, d - fr),
  ];
}

export const hull = (rings: Ring[], mat: number): Poly => loft(rings.map(octagon), mat);

export function sym(y: number, half: readonly V2[], tilt = 0): V3[] {
  const at = (x: number, z: number): V3 => [x, y + tilt * z, z];
  const right = half.map(([x, z]) => at(x, z));
  const left = half.filter(([x]) => x > 1e-6).map(([x, z]) => at(-x, z)).reverse();
  return [...right, ...left];
}

export function offset2(poly: readonly V2[], amount: number): V2[] {
  let a = 0;
  poly.forEach((p, i) => {
    const q = poly[(i + 1) % poly.length]!;
    a += p[0] * q[1] - q[0] * p[1];
  });
  const s = a > 0 ? 1 : -1;
  return poly.map((p, i) => {
    const o = poly[(i + poly.length - 1) % poly.length]!;
    const q = poly[(i + 1) % poly.length]!;
    const la = Math.hypot(p[0] - o[0], p[1] - o[1]) || 1;
    const lb = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1;
    const ax = (-(p[1] - o[1]) / la) * s;
    const ay = ((p[0] - o[0]) / la) * s;
    const bx = (-(q[1] - p[1]) / lb) * s;
    const by = ((q[0] - p[0]) / lb) * s;
    const k = Math.max(0.35, 1 + ax * bx + ay * by);
    return [p[0] + ((ax + bx) * amount) / k, p[1] + ((ay + by) * amount) / k];
  });
}

export interface SlabOptions {
  inset?: number;
  shoulder?: number;
  back?: number;
  backShoulder?: number;
  axis?: "x" | "y" | "z";
}

export function slab(profile: readonly V2[], thick: number, mat: number, o: SlabOptions = {}): Poly {
  const inset = o.inset ?? thick * 0.3;
  const sh = o.shoulder ?? thick * 0.3;
  const back = o.back ?? inset;
  const bs = o.backShoulder ?? sh;
  const h = thick / 2;
  const axis = o.axis ?? "x";
  const place = (p: V2, k: number): V3 => (axis === "x" ? [k, p[1], p[0]] : axis === "z" ? [p[0], p[1], k] : [p[0], k, p[1]]);
  const layers: [readonly V2[], number][] = [];
  if (back > 0) layers.push([offset2(profile, back), -h]);
  layers.push([profile, back > 0 ? -h + bs : -h]);
  layers.push([profile, inset > 0 ? h - sh : h]);
  if (inset > 0) layers.push([offset2(profile, inset), h]);
  return loft(layers.map(([p, k]) => p.map((q) => place(q, k))), mat);
}

export function lathe(profile: readonly V2[], n: number, mat: number, axis: "x" | "y" | "z" = "y", caps: [boolean, boolean] = [true, true]): Poly {
  const rings = profile.map(([r, h]) =>
    Array.from({ length: n }, (_, i): V3 => {
      const a = (i / n) * Math.PI * 2;
      const u = Math.cos(a) * Math.max(r, 0.0005);
      const v = Math.sin(a) * Math.max(r, 0.0005);
      return axis === "y" ? [u, h, v] : axis === "x" ? [h, u, v] : [u, v, h];
    }),
  );
  return soften(loft(rings, mat, caps));
}

function soften(p: Poly): Poly {
  for (const f of p.faces) if (f.tag[0] === "r") f.soft = true;
  return p;
}

export function tube(path: V3[], r: number, mat: number, n = 8): Poly {
  const rings: V3[][] = [];
  let side: V3 = [1, 0, 0];
  path.forEach((p, i) => {
    const t = norm(sub(path[Math.min(path.length - 1, i + 1)]!, path[Math.max(0, i - 1)]!));
    if (Math.abs(dot(side, t)) > 0.95) side = Math.abs(t[1]) < 0.9 ? [0, 1, 0] : [0, 0, 1];
    side = norm(sub(side, mul(t, dot(side, t))));
    const up = cross(t, side);
    rings.push(
      Array.from({ length: n }, (_, k): V3 => {
        const a = (k / n) * Math.PI * 2;
        return add(p, add(mul(side, Math.cos(a) * r), mul(up, Math.sin(a) * r)));
      }),
    );
  });
  return soften(loft(rings, mat));
}

export function fittings(p: Poly, mat: { stud: number; print: number }): Baked {
  const out: Baked = { pos: [], nor: [], info: [], idx: [] };
  const put = (loop: V3[], n: V3, m: number, edge: number): void => {
    const at = out.pos.length / 3;
    for (const v of loop) {
      out.pos.push(...v);
      out.nor.push(...n);
      out.info.push(m, edge, 0, 0.6);
    }
    for (let i = 1; i + 1 < loop.length; i++) out.idx.push(at, at + i, at + i + 1);
  };
  p.faces.forEach((f, fi) => {
    if (f.tag !== "panel" || f.v.length < 4 || f.v.length > 8) return;
    const size = area(p, f);
    if (size < 0.55) return;
    const n = p.normal(f);
    const c = p.center(f);
    const ring = f.v.map((i) => p.pos[i]!);
    if (ring.some((v) => Math.abs(dot(sub(v, c), n)) > 0.02)) return;
    const sides = ring.map((v, i) => ({ v, i, l: len(sub(ring[(i + 1) % ring.length]!, v)) }));
    const long = sides.reduce((a, b) => (b.l > a.l ? b : a));
    const u = norm(sub(ring[(long.i + 1) % ring.length]!, long.v));
    const w = cross(n, u);
    const r = size > 2.4 ? 0.075 : 0.05;
    const seat = r + 0.08;
    ring.forEach((v, i) => {
      const a = norm(sub(ring[(i + 1) % ring.length]!, v));
      const b = norm(sub(ring[(i + ring.length - 1) % ring.length]!, v));
      const open = Math.sqrt(Math.max(0.05, (1 - dot(a, b)) / 2));
      const spot = add(v, mul(norm(add(a, b)), seat / open));
      if (len(sub(spot, v)) > len(sub(c, v)) * 0.6) return;
      const hex = Array.from({ length: 6 }, (_, k) => add(mul(u, Math.cos((k * Math.PI) / 3)), mul(w, Math.sin((k * Math.PI) / 3))));
      const top = hex.map((h) => add(add(spot, mul(h, r * 0.8)), mul(n, 0.035)));
      const foot = hex.map((h) => add(spot, mul(h, r)));
      put(top, n, mat.stud, 0);
      for (let k = 0; k < 6; k++) {
        const j = (k + 1) % 6;
        put([foot[k]!, foot[j]!, top[j]!, top[k]!], norm(add(hex[k]!, hex[j]!)), mat.stud, 1);
      }
    });
    if (size < 1.5) return;
    const start = add(add(long.v, mul(u, long.l * 0.5 - 0.3)), add(mul(w, 0.17), mul(n, 0.008)));
    const word = (fi * 7 + f.v.length) % 4;
    let x = 0;
    for (let k = 0; k < 5 + word; k++) {
      const wide = k === 0 ? 0.16 : 0.05 + ((k * 5 + word) % 3) * 0.025;
      const high = k === 0 ? 0.16 : 0.075;
      const o = add(start, mul(u, x));
      put([o, add(o, mul(u, wide)), add(add(o, mul(u, wide)), mul(w, high)), add(o, mul(w, high))], n, mat.print, 0);
      x += wide + 0.035;
    }
  });
  return out;
}
