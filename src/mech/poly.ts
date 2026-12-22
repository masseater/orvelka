import { Matrix4, Shape, ShapeUtils, Vector2, Vector3 } from "three/webgpu";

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

const sub = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const add = (a: V3, b: V3): V3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const mul = (a: V3, k: number): V3 => [a[0] * k, a[1] * k, a[2] * k];
const dot = (a: V3, b: V3): number => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const len = (a: V3): number => Math.hypot(a[0], a[1], a[2]);
const norm = (a: V3): V3 => {
  const l = len(a);
  return l > 1e-12 ? mul(a, 1 / l) : [0, 1, 0];
};
const mixv = (a: V3, b: V3, t: number): V3 => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];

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

export interface Keel {
  y: number;
  w: number;
  d: number;
  x?: number;
  z?: number;
  c?: number;
  cb?: number;
  k?: number;
  b?: number;
  fw?: number;
  tilt?: number;
}

export function keel(rows: Keel[], mat: number): Poly {
  return loft(rows.map((r) => {
    const w = r.w / 2;
    const f = w * (r.fw ?? 1);
    const d = r.d / 2;
    const c = r.c ?? 0.22;
    const cb = r.cb ?? c;
    const at = (x: number, z: number): V3 => [(r.x ?? 0) + x, r.y + (r.tilt ?? 0) * z, (r.z ?? 0) + z];
    return [
      at(0, d + (r.k ?? 0)), at(-f + c, d), at(-w, d - c), at(-w, -d + cb), at(-w + cb, -d), at(0, -d - (r.b ?? 0)), at(w - cb, -d), at(w, -d + cb), at(w, d - c), at(f - c, d),
    ];
  }), mat);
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

export function curve(points: V3[], n: number): V3[] {
  const out: V3[] = [];
  const g = (i: number): V3 => points[Math.max(0, Math.min(points.length - 1, i))]!;
  for (let k = 0; k <= n; k++) {
    const u = (k / n) * (points.length - 1);
    const i = Math.min(points.length - 2, Math.floor(u));
    const t = u - i;
    const [a, b, c, d] = [g(i - 1), g(i), g(i + 1), g(i + 2)];
    const f = (q: number): number =>
      0.5 * (2 * b[q]! + (c[q]! - a[q]!) * t + (2 * a[q]! - 5 * b[q]! + 4 * c[q]! - d[q]!) * t * t + (3 * b[q]! - a[q]! - 3 * c[q]! + d[q]!) * t * t * t);
    out.push([f(0), f(1), f(2)]);
  }
  return out;
}

export interface Baked {
  pos: number[];
  nor: number[];
  info: number[];
  idx: number[];
}

const HARD = Math.cos((24 * Math.PI) / 180);
const ROUND = Math.cos((50 * Math.PI) / 180);

export function bake(p: Poly, bevel: number): Baked {
  const out: Baked = { pos: [], nor: [], info: [], idx: [] };
  const faces = p.faces;
  const normals = faces.map((f) => p.normal(f));
  const areas = faces.map((f) => area(p, f));
  const edges = new Map<string, { f: number; i: number }[]>();
  const key = (a: number, b: number): string => (a < b ? `${a}_${b}` : `${b}_${a}`);
  faces.forEach((f, fi) => {
    f.v.forEach((a, i) => {
      const k = key(a, f.v[(i + 1) % f.v.length]!);
      const e = edges.get(k);
      if (e) e.push({ f: fi, i });
      else edges.set(k, [{ f: fi, i }]);
    });
  });
  const hard = (fi: number, i: number): boolean => {
    const f = faces[fi]!;
    const e = edges.get(key(f.v[i]!, f.v[(i + 1) % f.v.length]!))!;
    if (e.length !== 2) return true;
    const [x, y] = [e[0]!.f, e[1]!.f];
    return dot(normals[x]!, normals[y]!) < (faces[x]!.soft && faces[y]!.soft ? ROUND : HARD);
  };
  const width = (fi: number, i: number): number => {
    if (!hard(fi, i)) return 0;
    const o = other(fi, i);
    const deep = faces[fi]!.cav >= 1 || (o !== null && faces[o.f]!.cav >= 1);
    return deep ? Math.min(bevel, 0.012) : bevel;
  };
  const other = (fi: number, i: number): { f: number; i: number } | null => {
    const f = faces[fi]!;
    const e = edges.get(key(f.v[i]!, f.v[(i + 1) % f.v.length]!))!;
    if (e.length !== 2) return null;
    return e[0]!.f === fi && e[0]!.i === i ? e[1]! : e[0]!;
  };

  const corner: V3[][] = [];
  const cnor: V3[][] = [];
  faces.forEach((f, fi) => {
    const n = normals[fi]!;
    const c = f.v.length;
    const cp: V3[] = [];
    const cn: V3[] = [];
    for (let i = 0; i < c; i++) {
      const pi = (i + c - 1) % c;
      const at = p.pos[f.v[i]!]!;
      const ea = sub(at, p.pos[f.v[pi]!]!);
      const eb = sub(p.pos[f.v[(i + 1) % c]!]!, at);
      const la = len(ea);
      const lb = len(eb);
      const ia = cross(n, norm(ea));
      const ib = cross(n, norm(eb));
      const wa = width(fi, pi);
      const wb = width(fi, i);
      const k = dot(ia, ib);
      const det = 1 - k * k;
      let u: V3;
      if (det < 0.02) u = mul(ia, Math.max(wa, wb));
      else u = add(mul(ia, (wa - k * wb) / det), mul(ib, (wb - k * wa) / det));
      const l = len(u);
      const lim = 0.36 * Math.min(la, lb);
      if (l > lim) u = mul(u, lim / l);
      cp.push(add(at, u));

      let sum = mul(n, areas[fi]! + 1e-6);
      const seen = new Set([fi]);
      for (const dirn of [0, 1]) {
        let cf = fi;
        let ci = i;
        for (let guard = 0; guard < 24; guard++) {
          const cl = faces[cf]!.v.length;
          const ei = dirn ? ci : (ci + cl - 1) % cl;
          if (hard(cf, ei)) break;
          const o = other(cf, ei);
          if (!o || seen.has(o.f)) break;
          seen.add(o.f);
          cf = o.f;
          ci = faces[cf]!.v.indexOf(f.v[i]!);
          sum = add(sum, mul(normals[cf]!, areas[cf]!));
        }
      }
      cn.push(norm(sum));
    }
    corner.push(cp);
    cnor.push(cn);
  });

  const weld = new Map<string, number>();
  const push = (q: V3, n: V3, mat: number, edge: number, cav: number, r: number): number => {
    const k = `${Math.round(q[0] * 5e3)},${Math.round(q[1] * 5e3)},${Math.round(q[2] * 5e3)},${Math.round(n[0] * 200)},${Math.round(n[1] * 200)},${Math.round(n[2] * 200)},${mat},${edge},${cav}`;
    const seen = weld.get(k);
    if (seen !== undefined) return seen;
    weld.set(k, out.pos.length / 3);
    out.pos.push(q[0], q[1], q[2]);
    out.nor.push(n[0], n[1], n[2]);
    out.info.push(mat, edge, cav, r);
    return out.pos.length / 3 - 1;
  };

  faces.forEach((f, fi) => {
    const n = normals[fi]!;
    const ids = corner[fi]!.map((q, i) => push(q, cnor[fi]![i]!, f.mat, 0, f.cav, f.rnd));
    if (ids.length === 3) out.idx.push(ids[0]!, ids[1]!, ids[2]!);
    else if (ids.length === 4 && planarConvex(corner[fi]!, n)) out.idx.push(ids[0]!, ids[1]!, ids[2]!, ids[0]!, ids[2]!, ids[3]!);
    else {
      const ax: V3 = norm(cross(Math.abs(n[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0], n));
      const ay = cross(n, ax);
      const flat = corner[fi]!.map((q) => new Vector2(dot(q, ax), dot(q, ay)));
      for (const t of ShapeUtils.triangulateShape(flat, [])) {
        const [a, b, c] = t as [number, number, number];
        const w = (flat[b]!.x - flat[a]!.x) * (flat[c]!.y - flat[a]!.y) - (flat[c]!.x - flat[a]!.x) * (flat[b]!.y - flat[a]!.y);
        if (w >= 0) out.idx.push(ids[a]!, ids[b]!, ids[c]!);
        else out.idx.push(ids[a]!, ids[c]!, ids[b]!);
      }
    }
  });

  const tri = (a: [V3, V3], b: [V3, V3], c: [V3, V3], mat: number, cav: number, r: number, want: V3, worn = 1): void => {
    const g = cross(sub(b[0], a[0]), sub(c[0], a[0]));
    if (len(g) < 1e-9) return;
    const ids = [a, b, c].map((q) => push(q[0], q[1], mat, worn, cav, r));
    if (dot(g, want) >= 0) out.idx.push(ids[0]!, ids[1]!, ids[2]!);
    else out.idx.push(ids[0]!, ids[2]!, ids[1]!);
  };

  for (const e of edges.values()) {
    if (e.length !== 2) continue;
    const [A, B] = e as [{ f: number; i: number }, { f: number; i: number }];
    const fa = faces[A.f]!;
    const fb = faces[B.f]!;
    const a0: [V3, V3] = [corner[A.f]![A.i]!, cnor[A.f]![A.i]!];
    const aj = (A.i + 1) % fa.v.length;
    const a1: [V3, V3] = [corner[A.f]![aj]!, cnor[A.f]![aj]!];
    const same = fb.v[B.i] === fa.v[A.i];
    const bj = (B.i + 1) % fb.v.length;
    const b0i = same ? B.i : bj;
    const b1i = same ? bj : B.i;
    const b0: [V3, V3] = [corner[B.f]![b0i]!, cnor[B.f]![b0i]!];
    const b1: [V3, V3] = [corner[B.f]![b1i]!, cnor[B.f]![b1i]!];
    const want = add(normals[A.f]!, normals[B.f]!);
    const cav = Math.min(fa.cav, fb.cav);
    const worn = fa.cav >= 0.5 || fb.cav >= 0.5 ? 0 : 1;
    const src = fa.cav <= fb.cav ? fa : fb;
    tri(a0, a1, b1, src.mat, cav, src.rnd, want, worn);
    tri(a0, b1, b0, src.mat, cav, src.rnd, want, worn);
  }

  const fans = new Map<number, { f: number; i: number }[]>();
  faces.forEach((f, fi) => f.v.forEach((v, i) => {
    const l = fans.get(v);
    if (l) l.push({ f: fi, i });
    else fans.set(v, [{ f: fi, i }]);
  }));
  for (const list of fans.values()) {
    if (list.length < 3) continue;
    const start = list[0]!;
    const ring = [start];
    let cur = start;
    for (let guard = 0; guard < list.length; guard++) {
      const f = faces[cur.f]!;
      const o = other(cur.f, (cur.i + f.v.length - 1) % f.v.length);
      if (!o || o.f === start.f) break;
      cur = { f: o.f, i: faces[o.f]!.v.indexOf(f.v[cur.i]!) };
      ring.push(cur);
    }
    if (ring.length < 3) continue;
    let want: V3 = [0, 0, 0];
    for (const q of ring) want = add(want, normals[q.f]!);
    const cs = ring.map((q): [V3, V3] => [corner[q.f]![q.i]!, cnor[q.f]![q.i]!]);
    const src = faces[ring[0]!.f]!;
    for (let i = 1; i + 1 < cs.length; i++) tri(cs[0]!, cs[i]!, cs[i + 1]!, src.mat, src.cav, src.rnd, want, ring.some((q) => faces[q.f]!.cav >= 0.5) ? 0 : 1);
  }
  return out;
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

function planarConvex(c: V3[], n: V3): boolean {
  for (let i = 0; i < 4; i++) {
    const a = sub(c[(i + 1) % 4]!, c[i]!);
    const b = sub(c[(i + 2) % 4]!, c[(i + 1) % 4]!);
    if (dot(cross(a, b), n) < 0) return false;
  }
  return true;
}

export const shapeOf = (pts: readonly V2[]): Shape => new Shape(pts.map(([x, y]) => new Vector2(x, y)));
