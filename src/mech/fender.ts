import { Builder, MAT, type MechModel, type Palette } from "./build.ts";
import { type Dims, box, chassis, shoes } from "./chassis.ts";
import { bell, bolts, disc, hollow, merge, piston, rod } from "./kit.ts";
import { type Poly, type V2, type V3, hull, keel, lathe, loft, slab, sym, tube } from "./poly.ts";

export const FENDER_PAINT: Palette = {
  [MAT.main]: { color: 0xe25a18, rough: 0.42, metal: 0 },
  [MAT.second]: { color: 0xeee9de, rough: 0.6, metal: 0 },
  [MAT.accent]: { color: 0x24262b, rough: 0.92, metal: 0 },
  [MAT.frame]: { color: 0x3b3a3d, rough: 0.5, metal: 0.5 },
  [MAT.steel]: { color: 0x9b9893, rough: 0.34, metal: 0.92 },
  [MAT.rubber]: { color: 0x1a1b1e, rough: 0.94, metal: 0 },
  [MAT.eye]: { color: 0x9dfff0, rough: 0.15, metal: 0, glow: 1 },
  [MAT.heat]: { color: 0x2a2320, rough: 0.6, metal: 0.4, glow: 2 },
  [MAT.trim]: { color: 0x6a6660, rough: 0.55, metal: 0.25 },
  [MAT.brass]: { color: 0xcdbb95, rough: 0.8, metal: 0 },
  [MAT.mark]: { color: 0x24262b, rough: 0.6, metal: 0 },
  [MAT.gun]: { color: 0x46464a, rough: 0.42, metal: 0.65 },
  [MAT.edge]: { color: 0xd6d3cc, rough: 0.2, metal: 1 },
  [MAT.deep]: { color: 0x121316, rough: 0.8, metal: 0.2 },
};

const { main, second, accent, steel, eye, trim, brass, gun, deep, rubber } = MAT;

const D: Dims = {
  sole: 1.2, shin: [0.1, -2.95, -0.1], thigh: [0.1, -2.7, 0.06], hip: [1.6, -0.3], waist: 0.7, chest: 0.85, neck: [0, 3.5, 0.35], head: [0, 0.35, 0.1],
  pauldron: [2.75, 2.55, 0], shoulder: [3.75, 2.0, 0], upper: 2.3, fore: 2.5, hand: 1.24, limb: 1.24, toe: [-0.78, 1.05], skirtF: [0.9, 0.35, 1.25], skirtS: [1.95, 0.3, 0], skirtB: [0, 0.35, -1.2], core: 1.3,
};

const torus = (R: number, r: number, mat: number, axis: "x" | "y" | "z", n = 32, m = 12): Poly => {
  const prof: V2[] = Array.from({ length: m + 1 }, (_, i) => {
    const a = (i / m) * Math.PI * 2;
    return [R + Math.cos(a) * r, Math.sin(a) * r];
  });
  return lathe(prof, n, mat, axis, [false, false]);
};

const buoy = (R: number, r: number, axis: "x" | "y" | "z"): Poly => {
  const p = torus(R, r, main, axis, 32, 12);
  p.faces.forEach((f, i) => {
    if (Math.floor(((i % 32) + 2) / 4) % 2) f.mat = second;
  });
  return p;
};

const tire = (R: number, r: number, axis: "x" | "y" | "z", flat = 1): Poly => {
  const p = torus(R, r, accent, axis, 30, 10);
  const lug = merge(...Array.from({ length: 15 }, (_, i) => {
    const a = (i / 15) * Math.PI * 2;
    const c: V3 = [Math.cos(a) * (R + r * 0.96), 0, Math.sin(a) * (R + r * 0.96)];
    return hull([{ y: -r * 0.6, w: 0.2, d: 0.34, c: 0.05 }, { y: r * 0.6, w: 0.2, d: 0.34, c: 0.05 }], accent).turn(0, -a, 0).move(...c);
  }));
  if (axis === "x") lug.turn(0, 0, -Math.PI / 2);
  if (axis === "z") lug.turn(Math.PI / 2, 0, 0);
  const q = merge(p, lug);
  return axis === "y" ? q.scale(1, flat, 1) : q;
};

export function fender(): MechModel {
  const b = new Builder("fender", FENDER_PAINT, 191);
  chassis(b, D);
  body(b);
  head(b);
  arms(b);
  hips(b);
  legs(b);
  return b.finish(15.4);
}

function body(b: Builder): void {
  const c = loft([
    sym(-0.35, [[0, 1.4], [0.9, 1.2], [1.4, 0.5], [1.4, -0.6], [0.9, -1.2], [0, -1.36]]), sym(0.5, [[0, 2.1], [1.4, 1.74], [2.1, 0.66], [2.1, -0.8], [1.36, -1.6], [0, -1.8]]), sym(1.7, [[0, 2.36], [1.64, 1.94], [2.46, 0.72], [2.46, -0.9], [1.54, -1.76], [0, -1.96]]), sym(2.8, [[0, 2.0], [1.42, 1.66], [2.2, 0.62], [2.2, -0.86], [1.4, -1.6], [0, -1.8]]), sym(3.4, [[0, 1.3], [0.94, 1.1], [1.44, 0.42], [1.44, -0.66], [0.94, -1.16], [0, -1.3]]),
  ], main);
  for (const i of [2, 7]) c.recess(c.cell(2, i), 0.14, 0.24, deep);
  for (const i of [0, 9]) c.cell(1, i).mat = second;
  for (const i of [1, 8]) c.vent(c.cell(2, i), [0, 1, 0], 4, 0.14, trim, deep);
  b.armor("chest", hollow(c, 0.16, 0.24, ["cap0"]), { bevel: 0.06 });
  b.armor("chest", buoy(1.02, 0.36, "z").turn(-0.06, 0, 0).move(0, 1.6, 2.26), { bevel: 0.01 });
  b.armor("chest", merge(lathe([[0.2, 0], [0.62, 0.04], [0.62, 0.2], [0.44, 0.28], [0.02, 0.3]], 22, steel, "z"), bolts([0, 1.047, 2.094, 3.14, 4.19, 5.236].map((a): V3 => [Math.cos(a) * 0.5, Math.sin(a) * 0.5, 0.24]), 0.07, "z", gun)).turn(-0.06, 0, 0).move(0, 1.6, 2.16), { bevel: 0.012 });
  b.armor("chest", merge(...[0.42, 1.99, 3.56, 5.13].map((a) => {
    const at = (r: number, w: number): V3 => [Math.cos(a + w) * r, 1.6 + Math.sin(a + w) * r, 2.3];
    return tube([at(1.42, 0), [at(1.5, 0.4)[0], at(1.5, 0.4)[1], 2.62], [at(1.5, 1.1)[0], at(1.5, 1.1)[1], 2.62], at(1.42, 1.5)], 0.07, brass, 6);
  })), { bevel: 0.008 });
  b.armor("chest", tire(1.44, 0.42, "y", 0.9).scale(1, 1, 0.92).move(0, 3.32, 0.12), { bevel: 0.02 });
  const pack = box([[0.4, 2.6, 0.9, -1.9], [1.3, 3.4, 1.3, -2.1], [2.4, 3.2, 1.2, -2.05], [3.0, 2.2, 0.8, -1.8]], second);
  pack.vent(pack.pick([0, 0.1, -1], "r1"), [0, 1, 0], 4, 0.14, trim, deep);
  b.armor("chest", pack);
  b.sides("chest", () => bell(0.56, 1.0).turn(0.5, 0, 0).move(1.15, 0.3, -2.2), {}, false);
  b.nozzle("chest", [1.15, -0.58, -2.68], [0, -0.88, -0.48], 0.54, "back");
  b.nozzle("chest", [-1.15, -0.58, -2.68], [0, -0.88, -0.48], 0.54, "back");
}

function head(b: Builder): void {
  b.frame("head", lathe([[0.7, -0.1], [0.94, 0.1], [0.98, 0.7], [0.7, 1.2]], 24, deep, "y"));
  b.frame("head", slab([[-0.8, 0.4], [0.8, 0.4], [0.8, 0.66], [-0.8, 0.66]], 0.14, eye, { axis: "z", inset: 0.03 }).move(0, 0, 0.94), { bevel: 0.012 });
  const dome = lathe([[1.0, 0.7], [1.18, 0.74], [1.2, 0.9], [1.1, 1.3], [0.82, 1.62], [0.4, 1.8], [0.02, 1.84]], 26, main, "y");
  dome.seam([0, 0, 0], [1, 0, 0], 0.5, second);
  b.armor("head", dome, { bevel: 0.025 });
  b.armor("head", loft([sym(-0.16, [[0, 1.1], [0.62, 0.92], [0.9, 0.2], [0, 0.1]]), sym(0.12, [[0, 1.3], [0.76, 1.02], [1.06, 0.2], [0, 0.1]]), sym(0.36, [[0, 1.22], [0.74, 0.98], [1.04, 0.2], [0, 0.1]])], second), { bevel: 0.03 });
  b.sides("head", () => merge(disc(0.4, 0.34, accent), rod([0.1, 0, 0], [0.34, 0, 0], 0.16, steel, 12)).move(1.12, 0.66, 0), { bevel: 0.012 });
  b.armor("head", merge(lathe([[0.2, 1.8], [0.28, 1.86], [0.28, 2.02], [0.16, 2.1]], 14, steel, "y"), tube([[-0.34, 1.7, 0], [-0.3, 2.3, 0], [0.3, 2.3, 0], [0.34, 1.7, 0]], 0.07, steel, 8)), { bevel: 0.01 });
}

function arms(b: Builder): void {
  b.sides("pauldron", () => merge(tire(1.38, 0.58, "x"), lathe([[1.0, -0.44], [1.14, -0.3], [1.14, 0.4], [0.94, 0.6], [0.5, 0.74], [0.02, 0.78]], 24, main, "x"), lathe([[0.5, 0.74], [0.56, 0.8], [0.4, 0.92], [0.02, 0.94]], 18, second, "x")).turn(0, 0, 0.1).move(1.05, 0.5, 0), { bevel: 0.02 });
  b.sides("pauldron", () => bolts([0.4, 1.66, 2.92, 4.17, 5.43].map((a): V3 => [1.78, Math.cos(a) * 0.76 + 0.57, Math.sin(a) * 0.76]), 0.12, "x", steel), { bevel: 0.01 }, false);
  b.sides("shoulder", () => {
    const p = lathe([[0.64, -1.62], [0.78, -1.56], [0.78, -1.4], [0.7, -1.34], [0.78, -1.28], [0.76, -1.08], [0.64, -1.02]], 20, accent, "y");
    return hollow(p, 0.12, 0.14).move(0.1, 0, 0);
  });
  b.sides("elbow", () => {
    const p = lathe([[1.0, -2.36], [1.26, -2.28], [1.36, -2.06], [1.36, -0.84], [1.2, -0.5], [0.9, -0.34]], 26, main, "y");
    for (const f of p.faces) f.soft = true;
    p.seam([0, -1.3, 0], [0, 1, 0], 0.62, second);
    return hollow(p, 0.24, 0.34).move(0.1, 0, 0);
  }, { bevel: 0.03 });
  b.sides("elbow", () => merge(tire(1.2, 0.36, "y").move(0.1, -2.08, 0), tire(1.14, 0.32, "y").move(0.1, -0.84, 0)), { bevel: 0.015 });
  b.sides("elbow", () => merge(rod([1.5, -0.6, 0], [1.5, -2.05, 0], 0.1, brass, 8), tube([[1.5, -0.6, 0], [1.3, -0.2, 0], [0.9, 0.0, 0]], 0.1, brass, 8)), { bevel: 0.01 }, false);
  b.muzzles.palm = { bone: "wristL", at: [0, -1.0, 0.3] };
  b.muzzles.fistR = { bone: "wristR", at: [0, -1.2, 0] };
}

function hips(b: Builder): void {
  b.armor("pelvis", hollow(loft([sym(0.1, [[0, 1.4], [1.1, 1.1], [1.5, 0.4], [1.5, -0.7], [0.98, -1.26], [0, -1.4]]), sym(0.7, [[0, 1.3], [1.02, 1.02], [1.4, 0.38], [1.4, -0.64], [0.9, -1.16], [0, -1.3]])], main), 0.12, 0.12, ["cap1"]));
  b.armor("pelvis", loft([sym(-1.1, [[0, 1.0], [0.26, 0.9], [0.34, 0.5], [0, 0.4]]), sym(-0.2, [[0, 1.6], [0.5, 1.32], [0.56, 0.6], [0, 0.5]]), sym(0.4, [[0, 1.66], [0.58, 1.36], [0.64, 0.7], [0, 0.6]])], second));
  const pad = (r: number, l: number, mat: number): Poly => {
    const p = lathe([[r * 0.4, -l], [r * 0.84, -l + 0.12], [r, -l + 0.4], [r, -0.36], [r * 0.84, -0.08], [r * 0.4, 0.04]], 18, mat, "y");
    p.seam([0, -l * 0.5, 0], [0, 1, 0], l * 0.24, mat === accent ? trim : second);
    return p;
  };
  b.sides("skirtF", () => merge(pad(0.56, 2.2, main).scale(1, 1, 0.8), rod([0, 0, 0], [0, 0.3, -0.1], 0.1, brass, 8)).turn(0.06, 0, 0).move(0.14, 0.08, 0.34), { bevel: 0.02 });
  b.sides("skirtS", () => merge(pad(0.62, 2.4, accent), rod([0, 0, 0], [-0.1, 0.34, 0], 0.1, brass, 8)).move(0.62, 0.1, 0.5), { bevel: 0.02 });
  b.sides("skirtS", () => merge(pad(0.62, 2.4, main), rod([0, 0, 0], [-0.1, 0.34, 0], 0.1, brass, 8)).move(0.62, 0.1, -0.72), { bevel: 0.02 });
  b.armor("skirtB", merge(buoy(0.9, 0.34, "z").move(0, -0.8, -0.5), rod([0, 0.3, -0.2], [0, 0.0, -0.5], 0.1, brass, 8)), { bevel: 0.01 });
}

function legs(b: Builder): void {
  b.sides("hip", () => {
    const p = keel([
      { y: -2.1, w: 1.36, d: 1.44, x: 0.06, z: 0.08, c: 0.34, k: 0.06, tilt: -0.16 }, { y: -1.5, w: 1.66, d: 1.8, x: 0.08, z: 0.1, c: 0.4, k: 0.1 }, { y: -0.8, w: 1.76, d: 1.94, x: 0.1, z: 0.1, c: 0.44, k: 0.1 }, { y: -0.3, w: 1.5, d: 1.62, x: 0.08, z: 0.06, c: 0.38, k: 0.06, tilt: 0.1 },
    ], second);
    p.seam([0, -1.7, 0], [0, 1, 0.1], 0.14, main);
    p.wedge(-2.7, -1, 0.5, 0.12).wedge(0, 1, 1, 0.4);
    return hollow(p, 0.14, 0.2);
  }, { bevel: 0.05 });
  b.sides("knee", () => merge(torus(0.72, 0.28, accent, "z", 24, 10), lathe([[0.02, 0.24], [0.5, 0.2], [0.56, 0.0], [0.5, -0.2]], 20, main, "z")).move(0.04, 0.05, 1.05), { bevel: 0.015 });
  b.sides("knee", () => {
    const p = lathe([[1.0, -2.36], [1.24, -2.3], [1.38, -2.1], [1.42, -1.6], [1.28, -0.9], [1.0, -0.5]], 24, main, "y").scale(1, 1, 1.06);
    p.seam([0, -1.9, 0], [0, 1, 0], 0.4, second);
    p.wedge(0, -1, 0.5, 0.24);
    return hollow(p, 0.2, 0.3).move(0.06, 0, -0.24);
  }, { bevel: 0.03 });
  b.sides("knee", () => tire(1.24, 0.32, "y").move(0.06, -1.95, -0.3), { bevel: 0.015 });
  b.sides("knee", () => piston([0.5, -0.5, -0.9], [0.4, -1.4, -1.2], 0.1), {}, false);
  b.sides("knee", () => bell(0.36, 0.5).turn(0.5, 0, 0).move(0, -1.4, -1.36), {}, false);
  b.nozzle("knee", [0, -1.86, -1.6], [0, -0.88, -0.48], 0.34, "leg");
  shoes(b, D, { w: 1.96, heel: 1.5, front: 1.05, top: -0.24, toe: 1.36, tip: 0.72, mat: second, cap: main });
  b.sides("toe", () => slab([[0.7, -0.4], [1.5, -0.4], [1.52, -0.08], [0.98, 0.04]], 1.5, rubber, { inset: 0.12 }), { bevel: 0.03 });
}
