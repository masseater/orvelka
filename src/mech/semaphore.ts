import { Builder, MAT, type MechModel, type Palette } from "./build.ts";
import { type Dims, box, chassis, ring, shoes, side } from "./chassis.ts";
import { bell, disc, hollow, merge, piston, rod } from "./kit.ts";
import { type Poly, type V2, type V3, keel, lathe, loft, slab, sym } from "./poly.ts";

export const SEMAPHORE_PAINT: Palette = {
  [MAT.main]: { color: 0x2b3a68, rough: 0.4, metal: 0 },
  [MAT.second]: { color: 0xf0ece6, rough: 0.56, metal: 0 },
  [MAT.accent]: { color: 0xd92b2b, rough: 0.5, metal: 0 },
  [MAT.frame]: { color: 0x3a3440, rough: 0.5, metal: 0.5 },
  [MAT.steel]: { color: 0xa19da3, rough: 0.32, metal: 0.92 },
  [MAT.rubber]: { color: 0x221d26, rough: 0.88, metal: 0 },
  [MAT.eye]: { color: 0x8ff5ff, rough: 0.15, metal: 0, glow: 1 },
  [MAT.heat]: { color: 0x2a2320, rough: 0.6, metal: 0.4, glow: 2 },
  [MAT.trim]: { color: 0xe0566f, rough: 0.46, metal: 0 },
  [MAT.brass]: { color: 0xf0c02a, rough: 0.52, metal: 0 },
  [MAT.mark]: { color: 0x3a3440, rough: 0.6, metal: 0 },
  [MAT.gun]: { color: 0x48424e, rough: 0.42, metal: 0.65 },
  [MAT.edge]: { color: 0xdcd9de, rough: 0.2, metal: 1 },
  [MAT.deep]: { color: 0x18141b, rough: 0.8, metal: 0.2 },
};

const { main, second, accent, steel, eye, brass, gun, deep, trim } = MAT;

const D: Dims = {
  sole: 1.1, shin: [0.05, -3.7, -0.08], thigh: [0.05, -3.4, 0.05], hip: [0.98, -0.35], waist: 0.7, chest: 0.9, neck: [0, 2.2, 0.1], head: [0, 0.45, 0.1],
  pauldron: [1.86, 1.86, -0.05], shoulder: [2.56, 1.5, -0.05], upper: 2.3, fore: 2.45, hand: 0.94, limb: 0.82, toe: [-0.72, 0.9], skirtF: [0.58, 0.38, 0.8], skirtS: [1.24, 0.34, 0], skirtB: [0, 0.36, -0.75], core: 0.84, knuckle: second,
};

export function semaphore(): MechModel {
  const b = new Builder("semaphore", SEMAPHORE_PAINT, 251);
  chassis(b, D);
  b.joint("tailA", "head", [0.3, 0.95, -0.95]);
  b.joint("tailB", "tailA", [0, -1.3, -0.9]);
  b.joint("blade", "wristR", [0.47, -0.58, 0]);
  b.joint("flagR", "blade", [0, 0, 4.3]);
  b.joint("pole", "wristL", [-0.47, -0.58, 0]);
  b.joint("flagL", "pole", [0, 0, 4.3]);
  body(b);
  head(b);
  arms(b);
  hips(b);
  legs(b);
  for (const [bone, cloth] of [["blade", "flagR"], ["pole", "flagL"]] as const) flag(b, bone, cloth);
  b.muzzles.blade = { bone: "blade", at: [0, 0, 8.8] };
  b.muzzles.bladeRoot = { bone: "blade", at: [0, 0, 0] };
  b.muzzles.gun = { bone: "blade", at: [0, 0, 9.2] };
  b.muzzles.gunL = { bone: "pole", at: [0, 0, 9.2] };
  b.reshape({ shoulder: [1.14, 1, 1.14], elbow: [1.16, 1, 1.16], hip: [1.12, 1, 1.1], knee: [1.1, 1, 1.1], pauldron: [1.16, 1.1, 1.16] });
  return b.finish(17.0);
}

function flag(b: Builder, bone: string, cloth: string): void {
  const s = bone === "blade" ? 1 : -1;
  const pole = merge(lathe([[0.12, -1.3], [0.2, -1.2], [0.2, 0.9], [0.15, 1.0], [0.14, 8.6], [0.24, 8.7], [0.24, 8.86], [0.03, 9.3]], 12, gun, "z").seam([0, 0, 1.8], [0, 0, 1], 0.5, second).seam([0, 0, 2.9], [0, 0, 1], 0.5, second), lathe([[0.2, 0.9], [0.4, 0.98], [0.4, 1.1], [0.2, 1.18]], 14, brass, "z"));
  b.armor(bone, pole, { bevel: 0.012 });
  const w = 1.5;
  const rows = 4;
  for (const half of [0, 1]) {
    const tri: V3[][] = [];
    for (let i = 0; i <= rows; i++) {
      const y = 0.16 + (i / rows) * (w * 2.5);
      const bow = Math.sin((i / rows) * 4.2) * 0.34;
      const [z0, z1] = half ? [-0.25 + (i / rows) * 4.0 + 0.02, 4.0] : [-0.25, -0.25 + (i / rows) * 4.0 - 0.02 + (i === rows ? 0.23 : 0.02)];
      const a = half ? Math.min(z0, 3.94) : z0;
      const c = half ? 4.0 : Math.max(z1, -0.18);
      tri.push([[bow - 0.07, s * y, a], [bow + 0.07, s * y, a], [bow + 0.07, s * y, c], [bow - 0.07, s * y, c]]);
    }
    b.armor(cloth, loft(tri, half ? accent : brass), { bevel: 0.015 });
  }
  b.armor(cloth, merge(...[-0.1, 1.9, 3.9].map((z) => ring(0.26, 0.24, 0.1, steel, "z", 14).move(0, 0, z))), { bevel: 0.008 });
}

function body(b: Builder): void {
  const c = loft([
    sym(-0.2, [[0, 0.86], [0.5, 0.74], [0.8, 0.34], [0.8, -0.44], [0.5, -0.74], [0, -0.82]]), sym(0.5, [[0, 1.36], [0.96, 1.2], [1.4, 0.5], [1.4, -0.66], [0.9, -1.0], [0, -1.08]]), sym(1.3, [[0, 1.5], [1.1, 1.34], [1.7, 0.56], [1.7, -0.74], [1.1, -1.1], [0, -1.18]]), sym(2.0, [[0, 1.2], [1.0, 1.06], [1.62, 0.46], [1.64, -0.74], [1.06, -1.06], [0, -1.14]]), sym(2.4, [[0, 0.72], [0.6, 0.6], [0.92, 0.26], [0.94, -0.5], [0.64, -0.74], [0, -0.8]]),
  ], main);
  for (const i of [2, 7]) c.recess(c.cell(2, i), 0.12, 0.2, deep);
  for (const i of [1, 8]) c.vent(c.cell(1, i), [0, 1, 0], 4, 0.12, second, deep);
  b.armor("chest", hollow(c, 0.12, 0.18, ["cap0"]), { bevel: 0.05 });
  const lamp = (p: Poly): Poly => p.turn(-0.06, 0, 0).move(0, 1.16, 1.34);
  b.armor("chest", lamp(merge(lathe([[0.72, -0.1], [1.0, -0.06], [1.04, 0.34], [0.94, 0.48], [0.76, 0.46], [0.72, 0.3]], 28, second, "z"), ...[0, 1, 2, 3].map((i) => lathe([[0.02, 0], [0.1, 0.02], [0.1, 0.1], [0.02, 0.12]], 8, brass, "z").move(Math.cos(i * 1.571 + 0.785) * 0.88, Math.sin(i * 1.571 + 0.785) * 0.88, 0.44)))), { bevel: 0.02 });
  b.frame("chest", lamp(lathe([[0.02, 0.1], [0.72, 0.08], [0.72, 0.0], [0.02, -0.02]], 24, eye, "z")), { bevel: 0.01 });
  b.armor("chest", lamp(merge(...[-0.48, -0.16, 0.16, 0.48].map((y) => slab([[-Math.sqrt(0.54 - y * y), -0.1], [Math.sqrt(0.54 - y * y), -0.1], [Math.sqrt(0.54 - y * y), 0.1], [-Math.sqrt(0.54 - y * y), 0.1]], 0.06, steel, { axis: "z", inset: 0.01 }).turn(-0.5, 0, 0).move(0, y, 0.28)))), { bevel: 0.008 });
  const collar = slab([[-1.72, 0.5], [1.72, 0.5], [1.94, -0.3], [1.66, -2.0], [-1.66, -2.0], [-1.94, -0.3]], 0.38, second, { axis: "z", inset: 0.1 });
  collar.seam([0, -1.66, 0], [0, 1, 0], 0.16, main).seam([0, -1.36, 0], [0, 1, 0], 0.08, trim);
  b.armor("chest", collar.turn(0.3, 0, 0).move(0, 2.24, -1.5), { bevel: 0.035 });
  b.armor("chest", slab([[-1.36, 0.42], [1.36, 0.42], [1.5, -0.3], [1.26, -1.2], [-1.26, -1.2], [-1.5, -0.3]], 0.26, main, { axis: "z", inset: 0.08 }).turn(0.3, 0, 0).move(0, 2.3, -1.8), { bevel: 0.03 });
  b.sides("chest", () => slab([[1.74, 2.36], [0.72, 2.5], [0.1, 2.0], [0.5, 1.98], [1.12, 1.5], [1.24, 0.7], [1.6, 1.2]], 0.36, second, { axis: "z", inset: 0.09 }).turn(-0.2, 0.16, 0).move(0, 0.05, 1.18), { bevel: 0.035 });
  b.armor("chest", box([[0.2, 1.7, 0.8, -1.2], [0.9, 2.2, 1.0, -1.3], [1.5, 1.9, 0.8, -1.24]], main));
  b.sides("chest", () => bell(0.38, 0.9).turn(0.7, 0, 0).move(0.62, 0.2, -1.5), {}, false);
  b.nozzle("chest", [0.62, -0.51, -2.08], [0, -0.76, -0.64], 0.37, "back");
  b.nozzle("chest", [-0.62, -0.51, -2.08], [0, -0.76, -0.64], 0.37, "back");
}

function head(b: Builder): void {
  b.frame("head", box([[-0.1, 0.72, 0.86], [0.3, 0.92, 1.06], [1.0, 0.86, 1.0]], deep));
  b.armor("head", loft([sym(-0.26, [[0, 0.8], [0.26, 0.68], [0.36, 0.2], [0, 0.0]]), sym(0.06, [[0, 1.06], [0.44, 0.84], [0.6, 0.16], [0, 0.0]]), sym(0.34, [[0, 0.98], [0.46, 0.78], [0.62, 0.16], [0, 0.0]])], second), { bevel: 0.028 });
  b.frame("head", slab([[-0.56, 0.44], [0.56, 0.44], [0.6, 0.62], [0.5, 0.78], [-0.5, 0.78], [-0.6, 0.62]], 0.14, eye, { axis: "z", inset: 0.03 }).move(0, 0, 0.82), { bevel: 0.01 });
  b.armor("head", merge(lathe([[0.76, 0.76], [0.94, 0.8], [0.96, 0.92], [0.94, 1.12], [0.76, 1.16]], 26, main, "y"), lathe([[0.78, 1.12], [1.46, 1.3], [1.54, 1.42], [1.42, 1.58], [0.8, 1.72], [0.02, 1.76]], 28, second, "y").turn(-0.1, 0, 0.12)), { bevel: 0.025 });
  b.armor("head", merge(lathe([[0.02, 0.2], [0.18, 0.16], [0.18, 0]], 12, accent, "z").move(0, 0.96, 0.92), lathe([[0.02, 0], [0.3, 0.06], [0.3, 0.3], [0.02, 0.44]], 14, accent, "y").move(-0.18, 1.72, 0)), { bevel: 0.012 });
  b.sides("head", () => merge(disc(0.3, 0.3, main), rod([0.1, 0, 0], [0.26, 0, 0], 0.13, brass, 10)).move(0.86, 0.5, 0), { bevel: 0.01 });
  const ribbon = (pts: V2[], mat: number): Poly => slab(pts, 0.12, mat, { inset: 0.03 });
  b.armor("tailA", merge(ribbon([[0.1, 0.2], [0.1, -0.2], [-1.05, -1.5], [-1.3, -1.15]], accent), ribbon([[0.1, 0.2], [0.1, -0.2], [-1.5, -0.95], [-1.5, -0.55]], accent).move(-0.5, 0, 0)), { bevel: 0.015 });
  b.armor("tailB", merge(ribbon([[0.1, 0.16], [-0.2, -0.24], [-0.9, -2.0], [-1.1, -1.6], [-1.5, -1.9]], accent), ribbon([[-0.3, 0.7], [-0.3, 0.3], [-2.0, -0.5], [-1.9, 0.0], [-2.3, 0.2]], accent).move(-0.5, 0, 0)), { bevel: 0.015 });
}

function arms(b: Builder): void {
  b.sides("pauldron", () => {
    const p = loft([
      side(0.15, [[0.62, -0.3], [0.8, 0.1], [0.5, 0.62], [-0.55, 0.62], [-0.85, 0.1], [-0.7, -0.3]]), side(0.8, [[0.74, -0.6], [0.92, 0.0], [0.58, 0.66], [-0.65, 0.66], [-1.0, 0.0], [-0.8, -0.6]]), side(1.3, [[0.56, -0.86], [0.7, -0.2], [0.4, 0.3], [-0.5, 0.3], [-0.78, -0.2], [-0.62, -0.86]]),
    ], second);
    p.recess(p.cell(0, 5), 0.1, 0.2, deep);
    p.seam([1.0, 0, 0], [1, 0.4, 0], 0.12, main);
    return p;
  }, { bevel: 0.04 });
  b.sides("shoulder", () => {
    const p = keel([{ y: -1.95, w: 0.64, d: 0.72, x: 0.11, c: 0.17, k: 0.04 }, { y: -1.4, w: 0.76, d: 0.84, x: 0.09, c: 0.2, k: 0.06 }, { y: -0.7, w: 0.64, d: 0.7, x: 0.05, c: 0.17, k: 0.04 }], main);
    return hollow(p, 0.08, 0.12);
  });
  b.sides("elbow", () => {
    const p = keel([
      { y: -2.28, w: 1.16, d: 1.26, x: 0.04, c: 0.3, k: 0.06 }, { y: -1.96, w: 1.14, d: 1.24, x: 0.04, c: 0.3, k: 0.08 }, { y: -1.0, w: 0.9, d: 1.02, x: 0.03, c: 0.23, k: 0.08 }, { y: -0.35, w: 0.78, d: 0.88, x: 0.03, z: -0.05, c: 0.2, k: 0.05, tilt: 0.24 },
    ], main);
    for (let i = 0; i < 10; i++) p.cell(0, i).mat = second;
    p.seam([0, -1.7, 0], [0, 1, 0], 0.07, second);
    return hollow(p, 0.12, 0.24);
  });
  b.muzzles.palm = { bone: "wristL", at: [0, -0.9, 0.3] };
}

function hips(b: Builder): void {
  b.armor("pelvis", hollow(loft([sym(0.2, [[0, 0.88], [0.68, 0.7], [0.94, 0.26], [0.94, -0.42], [0.6, -0.76], [0, -0.82]]), sym(0.66, [[0, 0.8], [0.62, 0.64], [0.84, 0.24], [0.84, -0.38], [0.54, -0.68], [0, -0.74]])], second), 0.1, 0.1, ["cap1"]));
  b.armor("pelvis", loft([sym(-1.1, [[0, 0.66], [0.14, 0.58], [0.18, 0.36], [0, 0.3]]), sym(-0.3, [[0, 1.0], [0.3, 0.82], [0.34, 0.4], [0, 0.3]]), sym(0.34, [[0, 1.08], [0.36, 0.86], [0.4, 0.4], [0, 0.3]])], main));
  const plank = (top: number, foot: number, l: number, skew = 0): Poly => {
    const p = slab([[-top, 0.16], [top, 0.16], [foot + skew, -l], [foot * 0.6 + skew, -l - 0.28], [-foot * 0.6 + skew, -l - 0.28], [-foot + skew, -l]], 0.36, second, { axis: "z", inset: 0.1 });
    p.seam([0, 0.3 - l, 0], [0, 1, 0], 0.36, main).seam([0, 0.66 - l, 0], [0, 1, 0], 0.08, trim);
    return p;
  };
  b.sides("skirtF", () => plank(0.42, 0.58, 1.7, 0.1).turn(-0.18, 0.16, 0).move(0.12, 0, 0.18), { bevel: 0.035 });
  b.sides("skirtS", () => plank(0.6, 0.86, 1.95).turn(-0.2, Math.PI / 2, 0).move(0.3, 0, 0), { bevel: 0.035 });
  for (const x of [-0.46, 0.46]) b.armor("skirtB", plank(0.42, 0.52, 1.9).turn(-0.18, Math.PI - x * 0.3, 0).move(x, 0, -0.2), { bevel: 0.035 });
}

function legs(b: Builder): void {
  b.sides("hip", () => {
    const p = keel([
      { y: -2.85, w: 0.84, d: 0.9, x: 0.04, z: 0.06, c: 0.21, k: 0.05, tilt: -0.2 }, { y: -2.2, w: 0.98, d: 1.1, x: 0.05, z: 0.08, c: 0.25, k: 0.08 }, { y: -1.1, w: 1.12, d: 1.32, x: 0.06, z: 0.08, c: 0.29, k: 0.1 }, { y: -0.4, w: 0.92, d: 1.06, x: 0.05, z: 0.04, c: 0.24, k: 0.06, tilt: 0.1 },
    ], second);
    p.seam([0, -2.4, 0], [0, 1, 0.1], 0.12, trim);
    p.panel(p.cell(1, 7), 0.12, 0.06, 0.05);
    p.wedge(-3.4, -1, 0.5, 0.12).wedge(0, 1, 1, 0.4);
    return hollow(p, 0.1, 0.18);
  });
  b.sides("knee", () => loft([sym(-0.6, [[0, 0.8], [0.22, 0.7], [0.3, 0.4], [0, 0.3]]), sym(0, [[0, 1.02], [0.36, 0.82], [0.5, 0.3], [0, 0.2]]), sym(0.6, [[0, 0.84], [0.24, 0.72], [0.34, 0.46], [0, 0.4]])], accent), { bevel: 0.035 });
  b.sides("knee", () => {
    const p = keel([
      { y: -3.75, w: 2.3, d: 2.7, x: 0.12, z: -0.05, c: 0.54, k: 0.14 }, { y: -3.35, w: 2.1, d: 2.44, x: 0.11, z: -0.06, c: 0.5, k: 0.14 }, { y: -2.1, w: 1.26, d: 1.54, x: 0.06, z: -0.14, c: 0.32, k: 0.12 }, { y: -1.1, w: 1.06, d: 1.34, x: 0.05, z: -0.2, c: 0.27, cb: 0.34, k: 0.08 }, { y: -0.35, w: 0.88, d: 1.02, x: 0.03, z: -0.18, c: 0.22, cb: 0.26, k: 0.05, tilt: 0.2 },
    ], second);
    for (let i = 0; i < 10; i++) p.cell(0, i).mat = main;
    p.seam([0, -2.9, 0], [0, 1, 0], 0.12, main);
    for (const i of [2, 7]) p.panel(p.cell(1, i), 0.18, 0.05, 0.05);
    p.wedge(0, -1, 0.62, 0.2);
    for (const x of [-0.42, 0.42]) p.seam([x, 0, 0], [1, -0.12 * Math.sign(x), 0], 0.07, MAT.deep, (n) => Math.abs(n[2]) > 0.5);
    return hollow(p, 0.22, 0.6);
  });
  b.sides("hip", () => {
    const p = slab([[-0.42, -0.9], [0.42, -0.9], [0.5, -1.7], [0.3, -2.5], [-0.3, -2.5], [-0.5, -1.7]], 0.26, main, { axis: "x", inset: 0.08 });
    p.seam([0, -2.15, 0], [0, 1, 0], 0.09, accent);
    return p.turn(0, 0, 0.03).move(0.66, 0, 0.1);
  }, { bevel: 0.03 });
  b.sides("knee", () => merge(piston([0.62, -0.7, -0.1], [0.92, -2.6, -0.06], 0.1), piston([-0.5, -0.7, -0.1], [-0.72, -2.6, -0.06], 0.1)), { bevel: 0.01 }, false);
  b.sides("knee", () => bell(0.24, 0.44).turn(0.4, 0, 0).move(0.04, -1.6, -0.86), {}, false);
  b.nozzle("knee", [0.04, -2.05, -1.05], [0, -0.92, -0.39], 0.22, "leg");
  shoes(b, D, { w: 0.98, heel: 1.05, front: 0.9, top: -0.24, toe: 1.36, tip: 0.5, mat: second, cap: accent });
}
