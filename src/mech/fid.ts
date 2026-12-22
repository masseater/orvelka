import { Builder, MAT, type MechModel, type Palette } from "./build.ts";
import { type Dims, box, chassis, ring, shoes, side } from "./chassis.ts";
import { bell, hollow, merge, piston, rod } from "./kit.ts";
import { type Poly, type V3, keel, lathe, loft, slab, sym, tube } from "./poly.ts";

export const FID_PAINT: Palette = {
  [MAT.main]: { color: 0x8fbdd6, rough: 0.26, metal: 0.04 },
  [MAT.second]: { color: 0x2c3140, rough: 0.52, metal: 0.05 },
  [MAT.accent]: { color: 0xd3223c, rough: 0.28, metal: 0 },
  [MAT.frame]: { color: 0x26282f, rough: 0.48, metal: 0.6 },
  [MAT.steel]: { color: 0x9da3aa, rough: 0.26, metal: 0.95 },
  [MAT.rubber]: { color: 0x191a1e, rough: 0.85, metal: 0 },
  [MAT.eye]: { color: 0xff5a4a, rough: 0.2, metal: 0, glow: 1 },
  [MAT.heat]: { color: 0x2a2320, rough: 0.6, metal: 0.4, glow: 2 },
  [MAT.trim]: { color: 0x4e5a6b, rough: 0.5, metal: 0.25 },
  [MAT.brass]: { color: 0xc8b07a, rough: 0.72, metal: 0 },
  [MAT.mark]: { color: 0xeef2f4, rough: 0.6, metal: 0 },
  [MAT.gun]: { color: 0x3b3f49, rough: 0.4, metal: 0.65 },
  [MAT.edge]: { color: 0xdfe6ea, rough: 0.14, metal: 1 },
  [MAT.deep]: { color: 0x121318, rough: 0.8, metal: 0.2 },
};

const { main, second, accent, steel, eye, trim, brass, gun, deep, edge } = MAT;

const D: Dims = {
  sole: 1.55, shin: [0.05, -4.7, -0.16], thigh: [0.05, -3.85, 0.1], hip: [1.02, -0.35], waist: 0.75, chest: 1.0, neck: [0, 2.35, 0.1], head: [0, 0.5, 0.12],
  pauldron: [1.45, 1.95, -0.05], shoulder: [2.15, 1.65, -0.05], upper: 2.7, fore: 2.95, hand: 0.92, limb: 0.78, toe: [-1.0, 1.0], skirtF: [0.6, 0.4, 0.8], skirtS: [1.2, 0.35, 0], skirtB: [0, 0.35, -0.75], core: 0.8,
};

const spike = (length: number, r: number, mat: number): Poly => lathe([[r * 0.7, 0], [r, 0.12], [r, 0.5], [r * 0.82, length * 0.3], [r * 0.5, length * 0.66], [0.03, length]], 14, mat, "z");

export function fid(): MechModel {
  const b = new Builder("fid", FID_PAINT, 131);
  chassis(b, D);
  b.joint("tailA", "head", [0, 1.55, -0.95]);
  b.joint("tailB", "tailA", [0, -0.6, -2.5]);
  b.joint("tailC", "tailB", [0, -1.9, -1.5]);
  b.joint("blade", "wristR", [0.46, -0.57, 0]);
  body(b);
  head(b);
  arms(b);
  hips(b);
  legs(b);
  weapon(b);
  return b.finish(18.8);
}

function body(b: Builder): void {
  const c = loft([
    sym(-0.15, [[0, 0.7], [0.36, 0.6], [0.56, 0.24], [0.56, -0.34], [0.36, -0.6], [0, -0.66]]),
    sym(0.55, [[0, 1.3], [0.62, 0.92], [0.94, 0.3], [0.94, -0.5], [0.6, -0.82], [0, -0.88]]),
    sym(1.3, [[0, 1.95], [0.8, 1.18], [1.3, 0.36], [1.3, -0.62], [0.82, -0.98], [0, -1.04]]),
    sym(1.95, [[0, 1.4], [0.74, 0.94], [1.3, 0.34], [1.34, -0.62], [0.86, -0.98], [0, -1.04]]),
    sym(2.35, [[0, 0.74], [0.46, 0.6], [0.72, 0.24], [0.76, -0.46], [0.5, -0.72], [0, -0.78]]),
  ], main);
  for (const i of [2, 7]) c.recess(c.cell(2, i), 0.1, 0.2, deep);
  for (const i of [0, 9]) c.cell(1, i).mat = second;
  for (const i of [1, 8]) c.panel(c.cell(2, i), 0.1, 0.06, 0.05, second);
  c.seam([0, 1.3, 0], [0, 1, -0.1], 0.05);
  b.armor("chest", hollow(c, 0.1, 0.16, ["cap0"]), { bevel: 0.045 });
  b.armor("chest", slab([[1.5, 0.75], [2.45, 1.35], [1.75, 1.75], [1.2, 1.3]], 0.34, accent, { inset: 0.12 }), { bevel: 0.03 });
  b.sides("chest", () => slab([[0.4, 0.1], [1.5, 0.5], [2.3, 1.2], [1.1, 0.9], [0.1, 0.65]], 0.16, second, { inset: 0.05 }).turn(0, 0.42, 0.1).move(0.34, -0.1, -0.2), { bevel: 0.02 });
  b.sides("chest", () => {
    const p = loft([side(0.2, [[-0.9, 0.7], [-0.9, 2.2], [-1.5, 2.5], [-1.9, 1.6], [-1.6, 0.6]]), side(0.95, [[-0.8, 0.9], [-0.8, 2.0], [-1.6, 2.4], [-2.2, 1.4], [-1.7, 0.4]]), side(1.3, [[-0.9, 1.1], [-0.9, 1.8], [-1.5, 2.0], [-1.9, 1.3], [-1.5, 0.8]])], second);
    p.vent(p.pick([0, 0.2, -1], "r0"), [0, 1, 0], 4, 0.1, trim, deep);
    return p;
  });
  b.sides("chest", () => bell(0.36, 1.3).turn(0.95, 0, 0).move(0.72, 0.95, -1.75), {}, false);
  b.nozzle("chest", [0.72, 0.2, -2.8], [0, -0.58, -0.81], 0.36, "back");
  b.nozzle("chest", [-0.72, 0.2, -2.8], [0, -0.58, -0.81], 0.36, "back");
  b.sides("chest", () => {
    const p = slab([[-1.4, 2.0], [-1.0, 1.4], [-2.4, 0.3], [-5.0, -1.3], [-3.0, 1.1]], 0.2, main, { inset: 0.07 });
    p.panel(p.pick([1, 0, 0]), 0.14, 0.05, 0.04, second);
    return p.turn(0, -0.5, 0.12).move(0.2, 0.3, -0.35);
  }, { bevel: 0.025 });
}

function head(b: Builder): void {
  b.frame("head", box([[-0.1, 0.6, 0.8], [0.3, 0.78, 0.98], [1.0, 0.7, 0.95, -0.05]], deep));
  b.sides("head", () => slab([[-0.1, 0.0], [0.52, 0.26], [0.5, 0.42], [-0.1, 0.16]], 0.1, eye, { axis: "z", inset: 0.02 }).turn(0, 0.5, 0).move(0.14, 0.46, 0.8), { bevel: 0.01 }, false);
  const mask = loft([
    [[-0.12, -0.42, 0.72], [0.12, -0.42, 0.72], [0.4, -0.3, 0.2], [0.3, -0.3, -0.1], [-0.3, -0.3, -0.1], [-0.4, -0.3, 0.2]],
    [[-0.09, 0.0, 1.34], [0.09, 0.0, 1.34], [0.58, 0.1, 0.36], [0.5, 0.1, -0.2], [-0.5, 0.1, -0.2], [-0.58, 0.1, 0.36]],
    [[-0.06, 0.4, 1.22], [0.06, 0.4, 1.22], [0.6, 0.46, 0.3], [0.52, 0.46, -0.3], [-0.52, 0.46, -0.3], [-0.6, 0.46, 0.3]],
  ], second);
  b.armor("head", mask, { bevel: 0.03 });
  const helm = loft([
    [[0, 0.62, 1.5], [0.5, 0.84, 0.86], [0.72, 0.62, -0.1], [0.5, 0.4, -0.86], [0, 0.36, -1.0], [-0.5, 0.4, -0.86], [-0.72, 0.62, -0.1], [-0.5, 0.84, 0.86]],
    [[0, 0.86, 1.56], [0.5, 1.12, 0.82], [0.74, 1.04, -0.2], [0.56, 0.98, -1.0], [0, 0.98, -1.24], [-0.56, 0.98, -1.0], [-0.74, 1.04, -0.2], [-0.5, 1.12, 0.82]],
    [[0, 1.34, 0.9], [0.3, 1.5, 0.4], [0.42, 1.6, -0.3], [0.34, 1.62, -1.1], [0, 1.66, -1.3], [-0.34, 1.62, -1.1], [-0.42, 1.6, -0.3], [-0.3, 1.5, 0.4]],
    [[0, 1.72, 0.1], [0.12, 1.8, -0.1], [0.16, 1.92, -0.5], [0.14, 2.0, -1.0], [0, 2.02, -1.12], [-0.14, 2.0, -1.0], [-0.16, 1.92, -0.5], [-0.12, 1.8, -0.1]],
  ], main);
  helm.seam([0, 0, -0.3], [0, 0.5, 1], 0.035);
  b.armor("head", helm, { bevel: 0.03 });
  b.sides("head", () => slab([[0.7, 0.72], [0.4, 1.05], [-1.0, 1.7], [-2.6, 2.1], [-1.5, 1.1], [-0.4, 0.5]], 0.14, accent, { inset: 0.05 }).turn(0, -0.2, 0).move(0.78, 0, 0), { bevel: 0.02 });
  b.armor("head", slab([[1.5, 0.76], [1.1, 1.2], [2.9, 2.3]], 0.12, edge, { inset: 0.04 }), { bevel: 0.012 });
  b.frame("tailA", merge(lathe([[0.34, -0.3], [0.44, -0.2], [0.44, 0.2], [0.3, 0.34]], 16, accent, "z"), rod([0, 0, 0], [0, -0.1, -0.6], 0.3, steel, 14)));
  const braid = (from: V3, to: V3, r: number): Poly => {
    const parts: Poly[] = [];
    const n = 5;
    for (let i = 0; i <= n; i++) for (const s of [0, 1, 2]) {
      const t = i / n;
      const a = i * 1.25 + s * 2.094;
      const at: V3 = [from[0] + (to[0] - from[0]) * t + Math.cos(a) * r * 0.55, from[1] + (to[1] - from[1]) * t + Math.sin(a) * r * 0.55, from[2] + (to[2] - from[2]) * t];
      parts.push(lathe([[r * 0.3, -r * 1.1], [r * 0.62, -r * 0.5], [r * 0.62, r * 0.5], [r * 0.3, r * 1.1]], 8, brass, "y").turn(0.9, 0, Math.cos(a) * 0.5).move(...at));
    }
    return merge(...parts);
  };
  b.armor("tailA", braid([0, -0.1, -0.5], [0, -0.55, -2.3], 0.44), { bevel: 0.02 });
  b.armor("tailB", braid([0, 0, -0.1], [0, -1.75, -1.35], 0.4), { bevel: 0.02 });
  b.armor("tailC", merge(braid([0, 0, 0], [0, -1.8, -0.7], 0.34), lathe([[0.3, -0.24], [0.38, -0.16], [0.38, 0.16], [0.3, 0.24]], 14, accent, "y").move(0, -2.1, -0.8), lathe([[0.3, 0], [0.24, -0.6], [0.03, -2.0]], 12, edge, "y").move(0, -2.3, -0.8)), { bevel: 0.02 });
}

function arms(b: Builder): void {
  b.sides("pauldron", () => {
    const p = loft([
      side(0.2, [[0.7, -0.3], [0.8, 0.3], [0.2, 0.72], [-0.7, 0.62], [-0.8, -0.2]]),
      side(1.1, [[0.78, -0.62], [0.86, 0.14], [0.2, 0.74], [-0.8, 0.7], [-1.0, -0.4]]),
      side(1.7, [[0.4, -0.9], [0.5, -0.2], [0.05, 0.4], [-0.8, 0.5], [-0.8, -0.7]]),
      side(2.0, [[0.1, -0.9], [0.1, -0.5], [-0.1, 0.0], [-0.5, 0.05], [-0.5, -0.8]]),
    ], main);
    p.recess(p.pick([0, -1, 0], "r0"), 0.08, 0.2, deep);
    p.seam([1.36, 0, 0], [1, 0.25, 0], 0.1, second);
    return p;
  }, { bevel: 0.04 });
  b.sides("pauldron", () => slab([[0.5, 0.3], [-0.2, 0.9], [-1.4, 1.3], [-3.2, 1.7], [-1.8, 0.6], [-0.7, 0.1]], 0.16, accent, { inset: 0.05 }).turn(0, 0.12, -0.35).move(1.3, 0.1, 0), { bevel: 0.02 });
  b.sides("shoulder", () => {
    const p = keel([{ y: -2.3, w: 0.6, d: 0.68, x: 0.1, c: 0.16, k: 0.05 }, { y: -1.5, w: 0.74, d: 0.86, x: 0.08, c: 0.2, k: 0.08 }, { y: -0.75, w: 0.6, d: 0.66, x: 0.05, c: 0.16, k: 0.05 }], second);
    p.seam([0, -1.9, 0], [0, 1, 0], 0.08, accent);
    return hollow(p, 0.08, 0.12);
  });
  b.sides("elbow", () => {
    const p = keel([
      { y: -2.78, w: 0.72, d: 0.8, x: 0.02, c: 0.18, k: 0.06 }, { y: -2.2, w: 0.9, d: 1.06, x: 0.04, c: 0.22, k: 0.1 }, { y: -1.2, w: 1.02, d: 1.36, x: 0.05, z: -0.1, c: 0.26, k: 0.16 }, { y: -0.4, w: 0.82, d: 1.12, x: 0.04, z: -0.12, c: 0.22, k: 0.08, tilt: 0.3 },
    ], main);
    for (let i = 0; i < 10; i++) p.cell(0, i).mat = second;
    p.panel(p.cell(1, 7), 0.12, 0.06, 0.05, second);
    return hollow(p, 0.1, 0.18);
  });
  b.sides("elbow", () => merge(lathe([[0.2, -0.5], [0.3, -0.4], [0.3, 0.5], [0.24, 0.6]], 14, gun, "z"), spike(4.4, 0.24, edge).turn(0, Math.PI, 0).move(0, 0, -0.3)).turn(-0.55, 0, 0).move(0.74, -0.7, -0.3), { bevel: 0.015 });
  b.muzzles.palm = { bone: "wristL", at: [0, -0.9, 0.3] };
}

function hips(b: Builder): void {
  b.armor("pelvis", hollow(loft([sym(0.2, [[0, 0.86], [0.62, 0.66], [0.86, 0.24], [0.86, -0.4], [0.54, -0.72], [0, -0.78]]), sym(0.66, [[0, 0.8], [0.58, 0.6], [0.78, 0.22], [0.78, -0.36], [0.5, -0.66], [0, -0.72]])], second), 0.1, 0.1, ["cap1"]));
  b.armor("pelvis", loft([sym(-1.9, [[0, 0.7], [0.08, 0.66], [0.1, 0.5], [0, 0.46]]), sym(-0.6, [[0, 1.0], [0.26, 0.82], [0.3, 0.4], [0, 0.3]]), sym(0.4, [[0, 1.12], [0.36, 0.86], [0.4, 0.4], [0, 0.3]])], accent), { bevel: 0.035 });
  b.sides("skirtF", () => {
    const p = slab([[-0.34, 0.14], [0.44, 0.14], [0.62, -0.7], [0.3, -2.5], [-0.24, -1.7], [-0.42, -0.7]], 0.2, main, { inset: 0.07 });
    p.panel(p.pick([1, 0, 0]), 0.12, 0.05, 0.04, second);
    return p.turn(0, -Math.PI / 2 + 0.24, 0).turn(0.08, 0, 0).move(0.12, 0, 0.1);
  }, { bevel: 0.03 });
  b.sides("skirtS", () => {
    const p = slab([[0.62, 0.2], [0.72, -0.6], [0.1, -2.2], [-1.6, -4.9], [-1.0, -2.0], [-0.72, 0.2]], 0.26, main, { inset: 0.09 });
    p.seam([0, -1.2, 0], [0, 1, 0.5], 0.1, accent);
    p.panel(p.pick([1, 0.2, 0]), 0.14, 0.05, 0.05);
    return p.turn(0, 0, 0.18).move(0.34, 0.05, 0);
  }, { bevel: 0.035 });
  b.sides("skirtB", () => slab([[-0.1, 0.2], [0.7, 0.2], [0.9, -0.8], [0.7, -3.8], [0.2, -1.8]], 0.18, second, { axis: "z", inset: 0.06 }).turn(-0.3, 0, 0).move(0.04, 0, -0.14), { bevel: 0.025 });
}

function legs(b: Builder): void {
  b.sides("hip", () => {
    const p = keel([
      { y: -3.2, w: 0.8, d: 0.9, x: 0.04, z: 0.1, c: 0.2, k: 0.08, tilt: -0.24 }, { y: -2.4, w: 1.0, d: 1.2, x: 0.06, z: 0.12, c: 0.24, k: 0.14 }, { y: -1.2, w: 1.24, d: 1.6, x: 0.08, z: 0.12, c: 0.32, k: 0.2 }, { y: -0.4, w: 0.98, d: 1.2, x: 0.06, z: 0.06, c: 0.26, k: 0.1, tilt: 0.1 },
    ], main);
    p.panel(p.cell(1, 7), 0.14, 0.06, 0.05, second);
    p.seam([0, -2.5, 0], [0, 1, 0.3], 0.08, deep);
    p.wedge(-3.85, -1, 0.5, 0.12).wedge(0, 1, 1, 0.4);
    return hollow(p, 0.1, 0.18);
  });
  b.sides("knee", () => loft([sym(-1.6, [[0, 0.8], [0.14, 0.72], [0.2, 0.5], [0, 0.44]]), sym(-0.3, [[0, 1.16], [0.36, 0.86], [0.54, 0.3], [0, 0.2]]), sym(0.5, [[0, 1.12], [0.32, 0.84], [0.48, 0.4], [0, 0.34]]), sym(1.5, [[0, 1.05], [0.05, 1.0], [0.08, 0.86], [0, 0.82]])], accent), { bevel: 0.035 });
  b.sides("knee", () => {
    const p = keel([
      { y: -4.4, w: 0.66, d: 0.74, x: 0.04, z: -0.08, c: 0.16, k: 0.06 }, { y: -3.4, w: 0.78, d: 0.94, x: 0.04, z: -0.14, c: 0.2, k: 0.1 }, { y: -2.0, w: 1.1, d: 1.5, x: 0.06, z: -0.3, c: 0.26, cb: 0.36, k: 0.16 }, { y: -1.0, w: 1.2, d: 1.66, x: 0.06, z: -0.34, c: 0.28, cb: 0.42, k: 0.14 }, { y: -0.35, w: 0.92, d: 1.16, x: 0.04, z: -0.28, c: 0.24, cb: 0.32, k: 0.06, tilt: 0.2 },
    ], main);
    for (let i = 0; i < 10; i++) p.cell(0, i).mat = second;
    p.panel(p.cell(2, 7), 0.13, 0.06, 0.05);
    p.seam([0, -2.9, 0], [0, 1, 0.2], 0.1, accent);
    p.wedge(0, -1, 0.62, 0.2);
    return hollow(p, 0.1, 0.2);
  });
  b.sides("knee", () => slab([[-0.7, -2.0], [-1.0, -1.7], [-2.1, -2.3], [-1.5, -2.8], [-0.9, -3.6]], 0.2, second, { inset: 0.07 }).move(0.04, 0, 0), { bevel: 0.025 });
  b.sides("knee", () => merge(bell(0.24, 0.5).turn(0.5, 0, 0).move(0.05, -1.9, -1.0), piston([0.36, -2.4, -0.4], [0.3, -4.0, -0.3], 0.07)), {}, false);
  b.nozzle("knee", [0.05, -2.35, -1.25], [0, -0.88, -0.48], 0.24, "leg");
  shoes(b, D, { w: 0.86, heel: 0.52, front: 0.9, top: -0.2, toe: 1.9, tip: 0.18, high: 0.42, mat: main, cap: main });
  b.sides("ankle", () => merge(spike(2.3, 0.2, edge).turn(Math.PI - 0.5, 0, 0).move(0, -0.55, -0.55), ring(0.34, 0.4, 0.12, accent, "z", 18).turn(-0.5, 0, 0).move(0, -0.62, -0.66)), { bevel: 0.012 });
}

function weapon(b: Builder): void {
  const grip = merge(lathe([[0.16, -1.1], [0.22, -1.0], [0.22, 0.9], [0.18, 1.0]], 12, gun, "z"), tube([[0, 0, -1.0], [0, 0.42, -1.3], [0, 0.5, -1.8], [0, 0, -2.15], [0, -0.5, -1.8], [0, -0.42, -1.3], [0, 0, -1.0]], 0.13, steel, 8), lathe([[0.24, 0.9], [0.46, 0.98], [0.46, 1.16], [0.3, 1.26]], 16, accent, "z"));
  b.armor("blade", grip, { bevel: 0.012 });
  const rod9 = lathe([[0.3, 1.2], [0.4, 1.5], [0.44, 3.2], [0.36, 6.0], [0.22, 8.6], [0.03, 11]], 10, edge, "z").scale(0.8, 1.1, 1);
  rod9.seam([0, 0, 3.1], [0, 0.2, 1], 0.12, second).seam([0, 0, 3.6], [0, 0.2, 1], 0.06, accent);
  b.armor("blade", rod9, { bevel: 0.01 });
  b.muzzles.blade = { bone: "blade", at: [0, 0, 10.8] };
  b.muzzles.bladeRoot = { bone: "blade", at: [0, 0, -1.5] };
  b.muzzles.packL = { bone: "elbowL", at: [0.74, -1.6, 0.4] };
  b.muzzles.packR = { bone: "elbowR", at: [-0.74, -1.6, 0.4] };
}
