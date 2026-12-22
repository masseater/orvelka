import { MAT } from "./build.ts";
import { type V2, type V3, Poly, curve, hull, lathe, slab, tube } from "./poly.ts";

export function merge(...list: Poly[]): Poly {
  const out = new Poly();
  for (const p of list) {
    const base = out.pos.length;
    out.pos.push(...p.pos);
    out.faces.push(...p.faces.map((f) => ({ ...f, v: f.v.map((i) => i + base) })));
  }
  return out;
}

export function disc(r: number, w: number, mat: number = MAT.frame, n = 20): Poly {
  const h = w / 2;
  const p = lathe([[r * 0.93, -h], [r, -h + w * 0.1], [r, -w * 0.12], [r * 0.9, -w * 0.08], [r * 0.9, w * 0.08], [r, w * 0.12], [r, h - w * 0.1], [r * 0.93, h]], n, mat, "x");
  for (const d of [1, -1]) {
    const f = p.pick([d, 0, 0]);
    p.recess(f, r * 0.24, w * 0.08, MAT.steel);
    p.plateau(f, r * 0.12, w * 0.1, 0.4, MAT.frame);
  }
  return p;
}

export function rod(a: V3, b: V3, r: number, mat: number = MAT.steel, n = 12): Poly {
  return tube([a, b], r, mat, n);
}

export function piston(a: V3, b: V3, r: number, split = 0.55): Poly {
  const m: V3 = [a[0] + (b[0] - a[0]) * split, a[1] + (b[1] - a[1]) * split, a[2] + (b[2] - a[2]) * split];
  return merge(rod(a, m, r, MAT.frame), rod(m, b, r * 0.62, MAT.steel));
}

export function bell(r: number, l: number, mat: number = MAT.frame, n = 20): Poly {
  const outer: V2[] = [[r * 0.45, 0], [r * 0.62, -l * 0.1], [r * 0.62, -l * 0.2], [r * 0.7, -l * 0.24], [r * 0.82, -l * 0.5], [r * 0.93, -l * 0.78], [r, -l * 0.84], [r, -l]];
  const inner: V2[] = [[r * 0.88, -l], [r * 0.78, -l * 0.7], [r * 0.58, -l * 0.34], [r * 0.3, -l * 0.26]];
  const p = lathe([...outer, ...inner], n, mat, "y");
  for (const f of p.faces) {
    if (f.tag === "cap1") {
      f.mat = MAT.heat;
      continue;
    }
    const k = Number(f.tag.slice(1));
    if (k >= outer.length) {
      f.mat = k >= outer.length + 1 ? MAT.heat : MAT.deep;
      f.cav = 0.5;
    }
    if (k === outer.length - 2) f.mat = MAT.steel;
  }
  return p;
}

export function bolts(at: V3[], r: number, dir: "x" | "y" | "z", mat: number = MAT.steel): Poly {
  return merge(...at.map((p) => lathe([[r, -r * 0.4], [r, r * 0.35], [r * 0.7, r * 0.6]], 6, mat, dir).move(...p)));
}

export function bellows(r: number, h: number, n: number, d = r): Poly {
  const prof: V2[] = [];
  for (let i = 0; i <= n * 2; i++) prof.push([i % 2 ? r * 0.86 : r, (i / (n * 2)) * h]);
  const p = lathe(prof, 18, MAT.rubber, "y");
  p.scale(1, 1, d / r);
  return p;
}

export interface HandSpec {
  size?: number;
  mat?: number;
  knuckle?: number;
}

export function palm(o: HandSpec = {}): Poly {
  const s = o.size ?? 1;
  const p = hull([
    { y: 0.05, w: 0.56, d: 0.66, c: 0.12 }, { y: -0.16, w: 0.58, d: 0.88, c: 0.12 }, { y: -0.74, w: 0.52, d: 1.04, c: 0.12 }, { y: -0.92, w: 0.4, d: 0.98, c: 0.1 },
  ], o.mat ?? MAT.frame);
  const back = slab([[-0.38, -0.1], [0.38, -0.1], [0.47, -0.62], [0.34, -0.86], [-0.34, -0.86], [-0.47, -0.62]], 0.2, o.knuckle ?? MAT.main, { inset: 0.07 });
  back.panel(back.pick([1, 0, 0]), 0.09, 0.03, 0.03);
  back.move(0.33, 0, 0);
  return merge(p, back).scale(s);
}

export function fingerRow(len: number, first: boolean, o: HandSpec = {}): Poly {
  const s = o.size ?? 1;
  const list: Poly[] = [];
  for (let i = 0; i < 4; i++) {
    const z = 0.375 - i * 0.25;
    const l = len * (i === 0 ? 0.96 : i === 3 ? 0.88 : 1);
    const f = hull([
      { y: 0.08, w: 0.2, d: 0.18, z, c: 0.05 }, { y: -l * 0.12, w: 0.27, d: 0.225, z, c: 0.05 }, { y: -l * 0.86, w: 0.25, d: 0.215, z, c: 0.05 }, { y: -l, w: first ? 0.2 : 0.16, d: 0.18, z, c: 0.05 },
    ], o.mat ?? MAT.frame);
    if (first) f.plateau(f.pick([1, 0, 0]), 0.03, 0.05, 0.4, o.knuckle ?? MAT.main);
    list.push(f);
  }
  return merge(...list).scale(s);
}

export const GRIP: V3 = [-0.52, -0.62, 0];

export function thumb(o: HandSpec = {}): Poly {
  const s = o.size ?? 1;
  const link = (a: V3, b: V3, r: number): Poly => {
    const p = tube([a, b], r, o.mat ?? MAT.frame, 6);
    return p;
  };
  return merge(
    link([-0.08, -0.12, 0.36], [-0.34, -0.2, 0.52], 0.16),
    link([-0.32, -0.19, 0.51], [-0.78, -0.3, 0.44], 0.14),
    link([-0.76, -0.28, 0.45], [-0.94, -0.62, 0.36], 0.12),
  ).scale(s);
}

export function hollow(p: Poly, wall = 0.12, depth = 0.3, ends: ("cap0" | "cap1")[] = ["cap0", "cap1"]): Poly {
  for (const f of p.faces.slice()) if (ends.includes(f.tag as "cap0")) p.recess(f, wall, depth, MAT.deep);
  return p;
}

export interface PlateOptions {
  panel?: number;
  both?: boolean;
  mat?: number;
  field?: number;
  inset?: number;
  depth?: number;
}

export function plate(profile: readonly V2[], thick: number, o: PlateOptions = {}): Poly {
  const p = slab(profile, thick, o.mat ?? MAT.main, { inset: o.inset ?? thick * 0.32, shoulder: thick * 0.32 });
  if (o.panel) {
    p.panel(p.pick([1, 0, 0]), o.panel, o.depth ?? 0.05, 0.05, o.field);
    if (o.both) p.panel(p.pick([-1, 0, 0]), o.panel, o.depth ?? 0.05, 0.05, o.field);
  }
  return p;
}

export function hose(points: V3[], r: number, n = 14, mat: number = MAT.rubber): Poly {
  return tube(curve(points, n), r, mat, 10);
}

export function grille(w: number, h: number, d: number, n: number, mat: number = MAT.frame, slat: number = MAT.steel): Poly {
  const p = hull([{ y: -h / 2, w, d, c: Math.min(w, d) * 0.12 }, { y: h / 2, w, d, c: Math.min(w, d) * 0.12 }], mat);
  p.vent(p.pick([0, 0, 1]), [0, 1, 0], n, 0.14, slat, MAT.deep);
  return p;
}
