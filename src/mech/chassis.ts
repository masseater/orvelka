import { type Builder, MAT } from "./build.ts";
import { bellows, disc, fingerRow, merge, palm, piston, rod, thumb } from "./kit.ts";
import { type Poly, type V2, type V3, hull, lathe, loft, slab } from "./poly.ts";

const { main, second, frame, steel, rubber } = MAT;

export interface Dims {
  sole: number;
  shin: V3;
  thigh: V3;
  hip: V2;
  waist: number;
  chest: number;
  neck: V3;
  head: V3;
  pauldron: V3;
  shoulder: V3;
  upper: number;
  fore: number;
  hand: number;
  limb: number;
  toe: V2;
  skirtF: V3;
  skirtS: V3;
  skirtB: V3;
  core: number;
  wide?: number;
  knuckle?: number;
}

export function chassis(b: Builder, d: Dims): void {
  const h = d.hand;
  b.joint("root", null, [0, 0, 0]);
  b.joint("pelvis", "root", [0, d.sole - d.shin[1] - d.thigh[1] - d.hip[1], 0]);
  b.joint("waist", "pelvis", [0, d.waist, 0]);
  b.joint("chest", "waist", [0, d.chest, 0]);
  b.joint("neck", "chest", d.neck);
  b.joint("head", "neck", d.head);
  b.pair("pauldron", "chest", d.pauldron);
  b.pair("shoulder", "chest", d.shoulder);
  b.pair("elbow", "shoulder", [0.12, -d.upper, 0]);
  b.pair("wrist", "elbow", [0, -d.fore, 0.02]);
  b.pair("fingers", "wrist", [-0.06 * h, -0.9 * h, 0]);
  b.pair("tips", "fingers", [0, -0.7 * h, 0]);
  b.pair("hip", "pelvis", [d.hip[0], d.hip[1], 0]);
  b.pair("knee", "hip", d.thigh);
  b.pair("cuff", "hip", d.thigh);
  b.pair("ankle", "knee", d.shin);
  b.pair("toe", "ankle", [0, d.toe[0], d.toe[1]]);
  b.pair("skirtF", "pelvis", d.skirtF);
  b.pair("skirtS", "pelvis", d.skirtS);
  b.joint("skirtB", "pelvis", d.skirtB);

  const k = d.core;
  const w = d.wide ?? 1;
  b.frame("pelvis", hull([{ y: -0.7, w: 0.95 * k * w, d: 1.0 * k, c: 0.22 }, { y: -0.2, w: 1.5 * k * w, d: 1.25 * k, c: 0.28 }, { y: d.waist - 0.25, w: 1.6 * k * w, d: 1.25 * k, c: 0.28 }, { y: d.waist + 0.05, w: 1.2 * k * w, d: 1.0 * k, c: 0.26 }], frame));
  b.frame("pelvis", rod([-d.hip[0] - 0.25, d.hip[1], 0], [d.hip[0] + 0.25, d.hip[1], 0], 0.32 * d.limb, steel, 18));
  b.frame("waist", bellows(0.72 * k * w, d.chest + 0.1, 6, 0.64 * k).move(0, -0.05, 0));
  b.sides("waist", () => piston([0.55 * k * w, -0.05, 0.4 * k], [0.72 * k * w, d.chest + 0.05, 0.46 * k], 0.1), {}, false);
  b.frame("neck", merge(lathe([[0.5, -0.3], [0.5, 0], [0.4, 0.05], [0.4, d.head[1] * 0.5], [0.46, d.head[1] * 0.55], [0.46, d.head[1]], [0.36, d.head[1] + 0.1]], 20, frame, "y"), piston([0.34, -0.25, 0.32], [0.3, d.head[1], 0.34], 0.07), piston([-0.34, -0.25, 0.32], [-0.3, d.head[1], 0.34], 0.07)));
  b.sides("chest", () => rod([d.shoulder[0] - 1.5 * d.limb, d.shoulder[1], d.shoulder[2]], [d.shoulder[0] - 0.1, d.shoulder[1], d.shoulder[2]], 0.32 * d.limb, steel, 16), {}, false);
  arm(b, d);
  leg(b, d);
}

const ball = (r: number, l: number): Poly => lathe([[r * 0.3, -l], [r * 0.78, -l * 0.82], [r, -l * 0.28], [r, l * 0.24], [r * 0.8, l * 0.76], [r * 0.4, l]], 20, frame, "x");

function arm(b: Builder, d: Dims): void {
  const g = d.limb;
  const [u, f, h] = [d.upper, d.fore, d.hand];
  b.sides("shoulder", () => ball(0.6 * g, 0.54 * g), {}, false);
  b.sides("shoulder", () => hull([{ y: -u + 0.05, w: 0.5 * g, d: 0.58 * g, x: 0.12, c: 0.12 }, { y: -u * 0.5, w: 0.58 * g, d: 0.66 * g, x: 0.06, c: 0.14 }, { y: -0.2, w: 0.72 * g, d: 0.72 * g, c: 0.16 }], frame), {}, false);
  b.sides("shoulder", () => piston([-0.2 * g, -0.5, -0.4 * g], [-0.04, -u + 0.25, -0.42 * g], 0.085 * g), {}, false);
  b.sides("elbow", () => disc(0.46 * g, 0.86 * g, frame), {}, false);
  b.sides("elbow", () => hull([{ y: -f + 0.1, w: 0.52 * g, d: 0.58 * g, c: 0.12 }, { y: -0.4, w: 0.6 * g, d: 0.7 * g, c: 0.14 }, { y: 0.1, w: 0.46 * g, d: 0.54 * g, c: 0.12 }], frame), {}, false);
  const knuckle = d.knuckle ?? second;
  b.sides("wrist", () => lathe([[0.28 * h, -0.12], [0.33 * h, -0.06], [0.33 * h, 0.12], [0.26 * h, 0.2]], 16, steel, "y"), {}, false);
  b.sides("wrist", () => palm({ knuckle, size: h }), { bevel: 0.024 }, false);
  b.sides("wrist", () => thumb({ size: h }), { bevel: 0.02 }, false);
  b.sides("fingers", () => fingerRow(0.7, true, { knuckle, size: h }), { bevel: 0.018 }, false);
  b.sides("tips", () => fingerRow(0.56, false, { size: h }), { bevel: 0.018 }, false);
}

function leg(b: Builder, d: Dims): void {
  const g = d.limb;
  const t = -d.thigh[1];
  const s = -d.shin[1];
  b.sides("hip", () => ball(0.58 * g, 0.46 * g), {}, false);
  b.sides("hip", () => hull([{ y: -t + 0.12, w: 0.76 * g, d: 0.88 * g, x: d.thigh[0] * 0.8, z: 0.03, c: 0.18 }, { y: -t * 0.56, w: 0.9 * g, d: 1.0 * g, z: 0.03, c: 0.18 }, { y: -0.25, w: 0.8 * g, d: 0.86 * g, c: 0.18 }], frame), {}, false);
  b.sides("hip", () => merge(piston([0.42 * g, -t * 0.6, 0.02], [0.34 * g, -t + 0.24, 0.02], 0.09 * g), piston([-0.32 * g, -t * 0.6, 0.02], [-0.26 * g, -t + 0.24, 0.02], 0.09 * g)), {}, false);
  b.sides("knee", () => disc(0.52 * g, 0.96 * g, frame), {}, false);
  b.sides("knee", () => hull([{ y: -s + 0.3, w: 0.6 * g, d: 0.68 * g, x: d.shin[0] * 0.8, z: d.shin[2] * 0.8, c: 0.14 }, { y: -s * 0.34, w: 0.74 * g, d: 0.86 * g, z: -0.06, c: 0.18 }, { y: 0.1, w: 0.56 * g, d: 0.64 * g, c: 0.14 }], frame), {}, false);
  b.sides("ankle", () => ball(0.38 * g, 0.5 * g), {}, false);
  b.sides("ankle", () => hull([{ y: -d.sole * 0.62, w: 0.74 * g, d: 1.24 * g, c: 0.16 }, { y: 0.1, w: 0.58 * g, d: 0.68 * g, c: 0.14 }], frame), {}, false);
}

export interface Shoe {
  w: number;
  heel: number;
  front: number;
  top: number;
  toe: number;
  tip: number;
  mat?: number;
  cap?: number;
  high?: number;
}

export function shoes(b: Builder, d: Dims, o: Shoe): void {
  const lo = -d.sole;
  const mat = o.mat ?? main;
  const y = lo - d.toe[0];
  const lift = o.high ?? 0;
  b.sides("ankle", () => slab([[-o.heel, lo + 0.12], [o.front, lo + 0.12 + lift], [o.front + 0.04, lo + 0.55 + lift], [o.front * 0.6, o.top], [-o.heel * 0.5, o.top], [-o.heel * 0.96, lo + 0.68]], o.w, mat, { inset: o.w * 0.17, shoulder: o.w * 0.14 }), { bevel: 0.045 });
  b.sides("ankle", () => slab([[-o.heel - 0.04, lo], [-o.heel * 0.35, lo], ...(lift ? [[-o.heel * 0.2, lo + 0.1 + lift] as V2] : []), [o.front - 0.04, lo + lift], [o.front - 0.04, lo + 0.14 + lift], [-o.heel - 0.04, lo + 0.14]], o.w * 1.04, rubber, { inset: 0.03, shoulder: 0.05 }), {}, false);
  const wide = o.w / 2;
  const n = wide * o.tip;
  b.sides("toe", () => loft([
    [[-wide, y + 0.12, -0.1], [wide, y + 0.12, -0.1], [wide, y + 0.12, o.toe * 0.5], [n, y + 0.12, o.toe], [-n, y + 0.12, o.toe], [-wide, y + 0.12, o.toe * 0.5]],
    [[-wide, y + 0.42, -0.1], [wide, y + 0.42, -0.1], [wide, y + 0.38, o.toe * 0.5], [n * 1.06, y + 0.32, o.toe * 1.03], [-n * 1.06, y + 0.32, o.toe * 1.03], [-wide, y + 0.38, o.toe * 0.5]],
    [[-wide * 0.7, y + 0.86 + lift, -0.1], [wide * 0.7, y + 0.86 + lift, -0.1], [wide * 0.62, y + 0.68 + lift * 0.4, o.toe * 0.45], [n * 0.6, y + 0.46, o.toe * 0.82], [-n * 0.6, y + 0.46, o.toe * 0.82], [-wide * 0.62, y + 0.68 + lift * 0.4, o.toe * 0.45]],
  ], o.cap ?? mat), { bevel: 0.05 });
  b.sides("toe", () => slab([[-0.08, y], [o.toe * 0.94, y], [o.toe * 0.94, y + 0.14], [-0.08, y + 0.14]], o.w * 0.94, rubber, { inset: 0.03, shoulder: 0.05 }), { bevel: 0.01 }, false);
}

export const toHand = (p: Poly): Poly => p.move(0, 0.55, 0).turn(Math.PI / 2, 0, 0);

export const ring = (r: number, w: number, t: number, mat: number, axis: "x" | "y" | "z" = "z", n = 40): Poly =>
  lathe([[r - t, -w / 2], [r - t * 0.25, -w / 2], [r, -w * 0.28], [r, w * 0.28], [r - t * 0.25, w / 2], [r - t, w / 2], [r - t, -w / 2]], n, mat, axis, [false, false]);

export const wrapY = (n: number, r: number, make: (i: number) => Poly): Poly =>
  merge(...Array.from({ length: n }, (_, i) => make(i).move(0, 0, r).turn(0, (i / n) * Math.PI * 2, 0)));

export type Row = [y: number, w: number, d: number, z?: number, x?: number];
export const box = (rows: Row[], mat: number, c = 0.22): Poly => hull(rows.map(([y, w, d, z, x]) => ({ y, w, d, z: z ?? 0, x: x ?? 0, c: Math.min(w, d) * c })), mat);

export const side = (x: number, pts: V2[]): V3[] => pts.map(([z, y]) => [x, y, z]);
