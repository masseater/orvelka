import { Builder, MAT, type MechModel, type Palette } from "./build.ts";
import { bell, bellows, bolts, disc, fingerRow, hollow, hose, merge, palm, piston, plate, rod, thumb } from "./kit.ts";
import { type Poly, type V2, type V3, hull, keel, lathe, loft, slab, sym, tube } from "./poly.ts";

export const KEDGE_PAINT: Palette = {
  [MAT.main]: { color: 0x3f8278, rough: 0.42, metal: 0.02 },
  [MAT.second]: { color: 0xd2c5a2, rough: 0.76, metal: 0 },
  [MAT.accent]: { color: 0xd9593c, rough: 0.48, metal: 0 },
  [MAT.frame]: { color: 0x474440, rough: 0.5, metal: 0.5 },
  [MAT.steel]: { color: 0x9a958c, rough: 0.34, metal: 0.9 },
  [MAT.rubber]: { color: 0x26221f, rough: 0.85, metal: 0 },
  [MAT.eye]: { color: 0xbff0d2, rough: 0.15, metal: 0, glow: 1 },
  [MAT.heat]: { color: 0x2a2320, rough: 0.6, metal: 0.4, glow: 2 },
  [MAT.trim]: { color: 0x6e675b, rough: 0.55, metal: 0.2 },
  [MAT.brass]: { color: 0xbb9150, rough: 0.3, metal: 0.95 },
  [MAT.mark]: { color: 0xf0e8d2, rough: 0.6, metal: 0 },
  [MAT.gun]: { color: 0x45423f, rough: 0.42, metal: 0.65 },
  [MAT.edge]: { color: 0xcfcac2, rough: 0.2, metal: 1 },
  [MAT.deep]: { color: 0x151615, rough: 0.8, metal: 0.2 },
};

const { main, second, accent, frame, steel, rubber, eye, trim, brass, gun, deep } = MAT;

export function kedge(): MechModel {
  const b = new Builder("kedge", KEDGE_PAINT, 57);
  b.joint("root", null, [0, 0, 0]);
  b.joint("pelvis", "root", [0, 8.7, 0]);
  b.joint("waist", "pelvis", [0, 0.75, 0]);
  b.joint("chest", "waist", [0, 0.95, 0]);
  b.joint("neck", "chest", [0, 2.35, 0.3]);
  b.joint("head", "neck", [0, 0.52, 0.05]);
  b.pair("pauldron", "chest", [1.75, 2.0, -0.05]);
  b.pair("shoulder", "chest", [2.5, 1.7, -0.05]);
  b.pair("elbow", "shoulder", [0.14, -2.35, 0]);
  b.pair("wrist", "elbow", [0, -2.4, 0.02]);
  b.pair("fingers", "wrist", [-0.06, -0.9, 0]);
  b.pair("tips", "fingers", [0, -0.7, 0]);
  b.pair("hip", "pelvis", [1.12, -0.4, 0]);
  b.pair("knee", "hip", [0.05, -3.55, 0.05]);
  b.pair("cuff", "hip", [0.05, -3.55, 0.05]);
  b.pair("ankle", "knee", [0.05, -3.65, -0.08]);
  b.pair("toe", "ankle", [0, -0.72, 1.0]);
  b.pair("skirtF", "pelvis", [0.62, 0.45, 0.9]);
  b.pair("skirtS", "pelvis", [1.5, 0.4, 0]);
  b.joint("skirtB", "pelvis", [0, 0.4, -0.85]);
  b.joint("drum", "chest", [0, 1.55, -2.75]);
  b.joint("boom", "chest", [1.55, 2.4, -1.9]);
  b.joint("gun", "wristR", [0.5, -0.62, 0]);
  b.joint("long", "gun", [0, 0, 0]);
  b.joint("short", "gun", [0, 0, 0]);
  hips(b);
  body(b);
  helmet(b);
  winch(b);
  arms(b);
  legs(b);
  weapon(b);
  return b.finish(17.6);
}

function hips(b: Builder): void {
  b.frame("pelvis", hull([{ y: -0.7, w: 0.95, d: 1.0, c: 0.22 }, { y: -0.2, w: 1.5, d: 1.25, c: 0.28 }, { y: 0.5, w: 1.6, d: 1.25, c: 0.28 }, { y: 0.8, w: 1.2, d: 1.0, c: 0.26 }], frame));
  b.frame("pelvis", rod([-1.35, -0.4, 0], [1.35, -0.4, 0], 0.32, steel, 18));
  b.sides("pelvis", () => disc(0.54, 0.3, frame).move(0.82, -0.4, 0), {}, false);
  const belt = loft([sym(0.36, [[0, 1.0], [0.85, 0.78], [1.12, 0.3], [1.12, -0.5], [0.72, -0.9], [0, -0.98]]), sym(0.84, [[0, 0.92], [0.78, 0.72], [1.02, 0.28], [1.02, -0.46], [0.66, -0.82], [0, -0.9]])], second);
  b.armor("pelvis", hollow(belt, 0.1, 0.12, ["cap1"]));
  b.armor("pelvis", loft([
    sym(-0.95, [[0, 0.78], [0.22, 0.66], [0.28, 0.2], [0, 0.1]]),
    sym(-0.2, [[0, 1.2], [0.3, 0.96], [0.33, 0.3], [0, 0.2]]),
    sym(0.5, [[0, 1.24], [0.4, 1.02], [0.44, 0.4], [0, 0.3]]),
  ], main));
  b.armor("pelvis", merge(lathe([[0.3, 1.18], [0.38, 1.2], [0.38, 1.38], [0.26, 1.44]], 18, brass, "z"), lathe([[0.02, 1.4], [0.24, 1.46]], 14, accent, "z")).move(0, 0.12, 0), { bevel: 0.015 });
  b.sides("skirtF", () => {
    const p = slab([[-0.42, 0.18], [0.62, 0.18], [0.8, -0.7], [0.55, -1.75], [-0.2, -1.75], [-0.5, -0.7]], 0.24, main, { inset: 0.09 });
    p.seam([0, -1.4, 0], [0, 1, 0], 0.16, second);
    return p.turn(0, -Math.PI / 2 + 0.2, 0).turn(0.1, 0, 0).move(0.12, 0, 0.08);
  });
  b.sides("skirtF", () => rod([-0.3, 0.14, 0], [0.6, 0.14, -0.08], 0.11, steel), {}, false);
  b.sides("skirtS", () => {
    const p = hull([{ y: -1.9, w: 0.62, d: 1.1, x: 0.36, c: 0.16 }, { y: -1.6, w: 0.8, d: 1.36, x: 0.34, c: 0.2 }, { y: 0.0, w: 0.8, d: 1.36, x: 0.24, c: 0.2 }, { y: 0.3, w: 0.6, d: 1.1, x: 0.22, c: 0.16 }], second);
    p.seam([0, -0.45, 0], [0, 1, 0], 0.05);
    p.panel(p.pick([1, 0, 0], "r1"), 0.2, 0.07, 0.06, main);
    return p;
  }, { bevel: 0.05 });
  b.sides("skirtS", () => merge(rod([0.7, -0.4, -0.3], [0.78, -0.4, -0.3], 0.14, brass, 10), rod([0.7, -0.4, 0.3], [0.78, -0.4, 0.3], 0.14, brass, 10), rod([0, 0.1, -0.45], [0, 0.1, 0.45], 0.16, steel)), { bevel: 0.01 }, false);
  const bk = slab([[-0.85, 0.25], [0.85, 0.25], [1.05, -0.6], [0.6, -1.8], [-0.6, -1.8], [-1.05, -0.6]], 0.28, main, { axis: "z", inset: 0.1 });
  bk.seam([0, -1.35, 0], [0, 1, 0], 0.16, second);
  b.armor("skirtB", bk.turn(-0.16, 0, 0).move(0, 0, -0.18));
}

function body(b: Builder): void {
  b.frame("waist", bellows(0.72, 1.05, 6, 0.64).move(0, -0.05, 0));
  b.sides("waist", () => piston([0.55, -0.05, 0.4], [0.72, 1.0, 0.46], 0.1), {}, false);
  b.sides("waist", () => piston([0.5, -0.05, -0.42], [0.66, 1.0, -0.5], 0.1), {}, false);
  const c = loft([
    sym(-0.2, [[0, 0.95], [0.5, 0.82], [0.82, 0.4], [0.84, -0.48], [0.5, -0.8], [0, -0.86]]),
    sym(0.5, [[0, 1.5], [0.86, 1.2], [1.34, 0.5], [1.36, -0.68], [0.86, -1.0], [0, -1.06]]),
    sym(1.3, [[0, 1.66], [1.0, 1.32], [1.6, 0.56], [1.62, -0.78], [1.02, -1.12], [0, -1.18]]),
    sym(2.0, [[0, 1.3], [0.96, 1.06], [1.56, 0.48], [1.6, -0.78], [1.02, -1.12], [0, -1.18]]),
    sym(2.38, [[0, 0.95], [0.7, 0.8], [1.1, 0.34], [1.14, -0.66], [0.74, -0.92], [0, -0.98]]),
  ], main);
  for (const i of [2, 7]) c.recess(c.cell(2, i), 0.12, 0.2, deep);
  for (const i of [1, 8]) c.vent(c.cell(1, i), [0, 1, 0], 4, 0.12, trim, deep);
  for (const i of [0, 9]) c.clad(c.cell(2, i), 0.12, 0.08, deep);
  c.seam([0, 0.32, 0], [0, 1, 0.08], 0.16, second, (n) => n[2] > -0.8);
  b.armor("chest", hollow(c, 0.14, 0.18, ["cap0"]), { bevel: 0.05 });
  b.armor("chest", loft([
    sym(0.55, [[0, 1.72], [0.4, 1.6], [0.5, 1.2], [0, 1.1]]),
    sym(1.0, [[0, 1.95], [0.62, 1.74], [0.72, 1.2], [0, 1.1]]),
    sym(1.7, [[0, 1.8], [0.62, 1.6], [0.72, 1.1], [0, 1.0]]),
    sym(1.95, [[0, 1.55], [0.46, 1.4], [0.56, 1.0], [0, 0.9]]),
  ], second));
  b.armor("chest", merge(lathe([[0.36, 1.86], [0.46, 1.9], [0.46, 2.06], [0.34, 2.12]], 20, brass, "z"), lathe([[0.02, 2.02], [0.33, 2.06]], 16, deep, "z"), ...[0.5, 2.594, 4.688].map((u) => rod([0, 0, 2.12], [Math.cos(u) * 0.4, Math.sin(u) * 0.4, 2.12], 0.06, brass, 6))).turn(-0.06, 0, 0).move(0, 1.26, -0.06), { bevel: 0.015 });
  const collar = lathe([[0.84, 2.2], [1.18, 2.22], [1.26, 2.34], [1.26, 2.52], [1.14, 2.64], [0.86, 2.66]], 26, brass, "y").scale(1, 1, 0.94).move(0, 0, 0.18);
  b.armor("chest", collar, { bevel: 0.025 });
  b.frame("chest", bolts(Array.from({ length: 10 }, (_, i): V3 => [Math.sin((i / 10) * 6.283) * 1.12, 2.66, 0.18 + Math.cos((i / 10) * 6.283) * 1.05]), 0.09, "y", steel), { bevel: 0.01 });
  b.sides("chest", () => disc(0.56, 0.6, frame).move(1.62, 1.7, -0.05), {}, false);
  b.sides("chest", () => rod([1.1, 1.7, -0.05], [2.4, 1.7, -0.05], 0.3, steel, 16), {}, false);
  b.sides("chest", () => hose([[0.95, 1.9, 0.98], [1.25, 2.6, 0.9], [1.0, 3.2, 0.5], [0.72, 3.3, 0.1]], 0.13, 14, rubber), { bevel: 0.01 }, false);
}

function helmet(b: Builder): void {
  b.frame("neck", lathe([[0.72, -0.3], [0.72, 0], [0.6, 0.05], [0.6, 0.35]], 22, frame, "y"));
  b.frame("head", lathe([[0.62, -0.05], [0.8, 0.1], [0.92, 0.6], [0.8, 1.2], [0.4, 1.5]], 26, deep, "y"));
  const dome = lathe([[0.86, 0.0], [1.04, 0.12], [1.14, 0.5], [1.14, 0.9], [1.0, 1.32], [0.68, 1.62], [0.24, 1.74], [0.02, 1.75]], 26, second, "y");
  for (const f of dome.faces) f.soft = true;
  dome.seam([0, 0.2, 0], [0, 1, 0], 0.08, brass);
  dome.seam([0, 1.3, 0], [0, 1, -0.35], 0.045, undefined, (n) => n[2] < 0.5);
  b.armor("head", dome, { bevel: 0.03 });
  b.armor("head", merge(
    lathe([[0.62, 0.86], [0.78, 0.9], [0.8, 1.16], [0.7, 1.32], [0.56, 1.32], [0.54, 1.1]], 26, accent, "z"),
    ...Array.from({ length: 8 }, (_, i) => lathe([[0.07, 1.26], [0.07, 1.36], [0.04, 1.39]], 8, steel, "z").move(Math.cos((i / 8) * 6.283 + 0.39) * 0.68, Math.sin((i / 8) * 6.283 + 0.39) * 0.68, 0)),
  ).turn(-0.04, 0, 0).move(0, 0.72, 0), { bevel: 0.015 });
  b.frame("head", merge(lathe([[0.02, 1.21], [0.57, 1.19]], 22, deep, "z"), slab([[-0.42, -0.1], [0.42, -0.1], [0.42, 0.1], [-0.42, 0.1]], 0.08, eye, { axis: "z", inset: 0.02 }).move(0, 0.04, 1.25)).move(0, 0.72, 0), { bevel: 0.012 });
  b.armor("head", merge(...[-0.24, 0.24].map((x) => tube([[x, 0.12, 1.2], [x * 1.05, 0.4, 1.4], [x * 1.05, 1.04, 1.4], [x, 1.32, 1.2]], 0.055, brass, 8))), { bevel: 0.008 });
  b.sides("head", () => merge(lathe([[0.3, 0.98], [0.42, 1.02], [0.42, 1.22], [0.3, 1.3]], 18, brass, "x"), lathe([[0.02, 1.2], [0.28, 1.24]], 14, deep, "x")).move(0, 0.72, -0.05), { bevel: 0.015 }, false);
  b.armor("head", merge(rod([0, 1.7, -0.1], [0, 2.02, -0.16], 0.16, brass, 12), slab([[-1.35, 0.85], [-0.95, 1.62], [0.1, 2.0], [0.55, 1.82], [0.0, 1.66], [-0.85, 1.3], [-1.12, 0.75]], 0.24, accent, { inset: 0.07 })), { bevel: 0.025 });
  b.frame("head", hose([[0, 1.95, -0.2], [0, 2.3, -0.8], [0, 1.7, -1.7], [0, 0.6, -2.0], [0, -0.4, -1.8]], 0.14, 18, rubber), { bevel: 0.01 });
}

function winch(b: Builder): void {
  b.frame("chest", hull([{ y: 0.2, w: 1.7, d: 0.7, z: -1.3, c: 0.14 }, { y: 1.6, w: 2.1, d: 0.9, z: -1.4, c: 0.16 }, { y: 2.6, w: 1.7, d: 0.7, z: -1.35, c: 0.14 }], frame));
  b.sides("chest", () => {
    const p = slab([[-1.2, 0.4], [-1.0, 2.5], [-1.9, 2.9], [-3.1, 2.5], [-3.5, 1.5], [-3.0, 0.5], [-2.0, 0.1]], 0.3, main, { inset: 0.11 });
    p.panel(p.pick([1, 0, 0]), 0.3, 0.08, 0.07, second);
    return p.move(1.86, 0, 0.1);
  });
  b.sides("chest", () => merge(lathe([[0.3, 1.95], [0.52, 1.98], [0.52, 2.16], [0.36, 2.26]], 18, brass, "x"), ...[0, 1, 2, 3, 4].map((i) => rod([2.18, Math.cos(i * 1.257) * 0.42, Math.sin(i * 1.257) * 0.42], [2.24, Math.cos(i * 1.257) * 0.42, Math.sin(i * 1.257) * 0.42], 0.07, steel, 6))).move(0, 1.55, -2.65), { bevel: 0.012 }, false);
  const rope: V2[] = [];
  for (let i = 0; i <= 16; i++) rope.push([i % 2 ? 1.5 : 1.36, -1.5 + (3 * i) / 16]);
  const coil = lathe(rope, 22, second, "x");
  for (const f of coil.faces) f.soft = true;
  b.frame("drum", merge(coil, lathe([[0.4, -1.62], [0.4, 1.62]], 14, steel, "x")), { bevel: 0.01 });
  b.sides("drum", () => {
    const p = lathe([[0.5, 1.46], [1.92, 1.48], [2.0, 1.56], [2.0, 1.66], [1.92, 1.72], [0.5, 1.72]], 28, accent, "x");
    return p;
  }, { bevel: 0.025 });
  b.sides("drum", () => merge(...[0, 1, 2, 3, 4].map((i) => lathe([[0.26, 1.72], [0.26, 1.76], [0.2, 1.77]], 10, deep, "x").move(0, Math.cos(i * 1.257) * 1.16, Math.sin(i * 1.257) * 1.16))), { bevel: 0.008 }, false);
  b.sides("chest", () => bell(0.42, 0.85).turn(0.55, 0, 0).move(0.75, 0.0, -1.75), {}, false);
  b.nozzle("chest", [0.75, -0.72, -2.2], [0, -0.85, -0.52], 0.4, "back");
  b.nozzle("chest", [-0.75, -0.72, -2.2], [0, -0.85, -0.52], 0.4, "back");
  const tip: V3 = [0.35, 5.6, 3.2];
  const rails: Poly[] = [];
  const root: V3[] = [[-0.28, 0, 0.3], [0.28, 0, 0.3], [-0.28, -0.25, -0.35], [0.28, -0.25, -0.35]];
  for (const r of root) rails.push(rod(r, [tip[0] + r[0] * 0.35, tip[1] + r[1] * 0.3, tip[2] + r[2] * 0.3], 0.085, second, 8));
  for (let i = 1; i < 7; i++) {
    const t = i / 7;
    const u = (i - 1) / 7;
    const at = (r: V3, k: number): V3 => [r[0] + (tip[0] + r[0] * 0.35 - r[0]) * k, r[1] + (tip[1] + r[1] * 0.3 - r[1]) * k, r[2] + (tip[2] + r[2] * 0.3 - r[2]) * k];
    rails.push(rod(at(root[0]!, t), at(root[2]!, u), 0.045, second, 6), rod(at(root[1]!, t), at(root[3]!, u), 0.045, second, 6), rod(at(root[0]!, t), at(root[1]!, t), 0.045, second, 6), rod(at(root[2]!, t), at(root[3]!, t), 0.045, second, 6));
  }
  b.armor("boom", merge(...rails), { bevel: 0.012 });
  b.armor("boom", merge(lathe([[0.34, -0.16], [0.4, -0.1], [0.28, 0], [0.4, 0.1], [0.34, 0.16]], 18, accent, "x").move(...tip), plate([[-0.45, -0.4], [0.35, -0.3], [0.4, 0.3], [-0.2, 0.4]], 0.08, { mat: main }).move(tip[0] + 0.22, tip[1], tip[2]), plate([[-0.45, -0.4], [0.35, -0.3], [0.4, 0.3], [-0.2, 0.4]], 0.08, { mat: main }).move(tip[0] - 0.22, tip[1], tip[2])), { bevel: 0.012 });
  b.frame("boom", merge(rod([-0.9, 0, -0.1], [0.45, 0, -0.1], 0.3, frame, 14), rod([-0.9, 0.55, -1.2], [tip[0], tip[1] + 0.35, tip[2]], 0.045, rubber, 6), rod([tip[0], tip[1], tip[2] + 0.36], [tip[0], tip[1] - 1.7, tip[2] + 0.36], 0.04, rubber, 6), tube([[0.35, 3.95, 3.56], [0.35, 3.5, 3.56], [0.35, 3.25, 3.35], [0.35, 3.4, 3.1], [0.35, 3.6, 3.14]], 0.09, steel, 8), lathe([[0.1, 3.8], [0.2, 3.86], [0.2, 4.1], [0.08, 4.2]], 10, accent, "y").move(0.35, 0, 3.56)), { bevel: 0.01 });
  b.sides("chest", (s) => (s < 0 ? anchor() : merge(rod([1.7, 2.6, -2.2], [1.7, 2.61, -2.2], 0.02, frame, 4))), { bevel: 0.035 });
  b.muzzles.packL = { bone: "chest", at: [1.2, 0.6, -3.6] };
  b.muzzles.packR = { bone: "chest", at: [-1.2, 0.6, -3.6] };
}

function anchor(): Poly {
  const shank = hull([{ y: -2.6, w: 0.5, d: 0.62, c: 0.12 }, { y: 2.6, w: 0.34, d: 0.42, c: 0.1 }], accent);
  const arm: V2[] = [[0, -3.3], [1.2, -2.7], [2.0, -1.5], [2.5, -0.5], [1.4, -1.0], [1.6, -1.6], [0.9, -2.25], [0, -2.5], [-0.9, -2.25], [-1.6, -1.6], [-1.4, -1.0], [-2.5, -0.5], [-2.0, -1.5], [-1.2, -2.7]];
  const flukes = slab(arm, 0.6, accent, { inset: 0.14, shoulder: 0.16 });
  const stock = merge(rod([-0.0, 2.0, -1.5], [0.0, 2.0, 1.5], 0.16, steel, 12), lathe([[0.1, 1.4], [0.26, 1.45], [0.26, 1.65], [0.1, 1.72]], 12, steel, "z").move(0, 2, 0), lathe([[0.1, -1.72], [0.26, -1.65], [0.26, -1.45], [0.1, -1.4]], 12, steel, "z").move(0, 2, 0));
  const ring = lathe([[0.32, -0.08], [0.48, -0.08], [0.48, 0.08], [0.32, 0.08], [0.32, -0.08]], 16, steel, "x", [false, false]).move(0, 2.95, 0);
  return merge(shank, flukes, stock, ring).turn(0.24, 0, 0).move(2.55, 1.9, -2.9);
}

function arms(b: Builder): void {
  b.sides("pauldron", () => {
    const at = (x: number, k: number, lo: number, hi: number): V3[] => [[x, lo, 0.9 * k], [x, (lo + hi) / 2, 1.2 * k], [x, hi, 0.75 * k], [x, hi, -0.85 * k], [x, (lo + hi) / 2, -1.3 * k], [x, lo, -1.0 * k]];
    const p = loft([at(0.15, 0.7, -0.3, 0.7), at(0.85, 0.95, -0.7, 0.85), at(1.5, 0.92, -1.0, 0.6), at(1.85, 0.66, -0.85, 0.2)], main);
    for (const k of [0, 1]) p.recess(p.cell(k, 5), 0.1, 0.3, deep);
    p.clad(p.cell(1, 0), 0.13, 0.08, deep);
    p.seam([1.42, 0, 0], [1, 0.35, 0], 0.16, second);
    return p;
  }, { bevel: 0.05 });
  b.sides("pauldron", () => bolts([[1.86, -0.3, 0.35], [1.86, -0.3, -0.45]], 0.11, "x", brass), { bevel: 0.01 }, false);
  b.sides("shoulder", () => lathe([[0.18, -0.54], [0.46, -0.44], [0.58, -0.16], [0.6, 0.1], [0.48, 0.38], [0.24, 0.54]], 20, frame, "x"), {}, false);
  b.sides("shoulder", () => hull([{ y: -2.3, w: 0.5, d: 0.58, x: 0.12, c: 0.12 }, { y: -1.2, w: 0.56, d: 0.62, x: 0.06, c: 0.14 }, { y: -0.2, w: 0.72, d: 0.72, c: 0.16 }], frame), {}, false);
  b.sides("shoulder", () => {
    const p = keel([{ y: -1.95, w: 0.86, d: 0.92, x: 0.12, c: 0.2, k: 0.04 }, { y: -1.5, w: 0.98, d: 1.06, x: 0.11, c: 0.24, k: 0.06 }, { y: -0.75, w: 0.8, d: 0.86, x: 0.06, c: 0.2, k: 0.05 }], second);
    p.seam([0, -1.72, 0], [0, 1, 0], 0.1, accent);
    return hollow(p, 0.1, 0.14);
  });
  b.sides("shoulder", () => piston([-0.2, -0.5, -0.4], [-0.04, -2.1, -0.42], 0.085), {}, false);
  b.sides("elbow", () => disc(0.46, 0.86, frame), {}, false);
  b.sides("elbow", () => hull([{ y: -2.3, w: 0.52, d: 0.58, c: 0.12 }, { y: -0.4, w: 0.6, d: 0.7, c: 0.14 }, { y: 0.1, w: 0.46, d: 0.54, c: 0.12 }], frame), {}, false);
  b.sides("elbow", () => {
    const p = keel([
      { y: -2.2, w: 1.16, d: 1.22, c: 0.28, k: 0.04 }, { y: -1.95, w: 1.28, d: 1.36, x: 0.03, c: 0.3, k: 0.05 }, { y: -1.2, w: 1.16, d: 1.3, x: 0.05, z: -0.04, c: 0.28, k: 0.08 }, { y: -0.35, w: 0.98, d: 1.12, x: 0.04, z: -0.08, c: 0.24, k: 0.06, tilt: 0.26 },
    ], main);
    p.seam([0, -1.78, 0], [0, 1, 0], 0.16, second);
    p.panel(p.cell(1, 7), 0.12, 0.05, 0.05);
    return hollow(p, 0.1, 0.2);
  });
  b.sides("elbow", () => plate([[-0.4, 0.42], [0.35, 0.42], [0.55, -0.1], [0.2, -0.75], [-0.35, -0.75], [-0.6, -0.1]], 0.18, { mat: second }).move(0.58, 0, -0.05), { bevel: 0.03 });
  b.sides("wrist", () => lathe([[0.28, -0.12], [0.33, -0.06], [0.33, 0.12], [0.26, 0.2]], 16, steel, "y"), {}, false);
  b.sides("wrist", () => palm({ knuckle: second }), { bevel: 0.024 }, false);
  b.sides("wrist", () => thumb(), { bevel: 0.02 }, false);
  b.sides("fingers", () => fingerRow(0.7, true, { knuckle: second }), { bevel: 0.018 }, false);
  b.sides("tips", () => fingerRow(0.56, false), { bevel: 0.018 }, false);
  b.muzzles.palm = { bone: "wristL", at: [0, -0.9, 0.3] };
}

function legs(b: Builder): void {
  b.sides("hip", () => lathe([[0.18, -0.46], [0.46, -0.38], [0.58, -0.12], [0.58, 0.14], [0.46, 0.38], [0.18, 0.46]], 20, frame, "x"), {}, false);
  b.sides("hip", () => hull([{ y: -3.4, w: 0.86, d: 0.98, z: 0.03, c: 0.2 }, { y: -2.0, w: 0.96, d: 1.06, z: 0.03, c: 0.18 }, { y: -0.25, w: 0.8, d: 0.86, c: 0.18 }], frame), {}, false);
  b.sides("hip", () => {
    const p = keel([
      { y: -2.35, w: 1.1, d: 1.16, x: 0.05, z: 0.06, c: 0.26, k: 0.06, tilt: -0.2 },
      { y: -1.9, w: 1.3, d: 1.44, x: 0.07, z: 0.08, c: 0.3, k: 0.1, tilt: -0.08 },
      { y: -1.0, w: 1.44, d: 1.6, x: 0.08, z: 0.1, c: 0.34, k: 0.12 },
      { y: -0.4, w: 1.22, d: 1.34, x: 0.06, z: 0.06, c: 0.3, k: 0.08, tilt: 0.1 },
    ], main);
    p.seam([0, -1.62, 0], [0, 1, 0.12], 0.05);
    p.panel(p.cell(1, 7), 0.16, 0.06, 0.06, second);
    p.wedge(-3.55, -1, 0.5, 0.12).wedge(0, 1, 1, 0.4);
    return hollow(p, 0.12, 0.2);
  }, { bevel: 0.05 });
  b.sides("hip", () => merge(piston([0.42, -2.2, 0.02], [0.34, -3.3, 0.02], 0.09), piston([-0.32, -2.2, 0.02], [-0.26, -3.3, 0.02], 0.09)), {}, false);
  b.sides("knee", () => disc(0.52, 0.96, frame), {}, false);
  b.sides("knee", () => hull([{ y: -3.3, w: 0.62, d: 0.7, z: -0.06, c: 0.14 }, { y: -1.2, w: 0.74, d: 0.86, z: -0.06, c: 0.18 }, { y: 0.1, w: 0.56, d: 0.64, c: 0.14 }], frame), {}, false);
  const fold = (y: number, r0: number): Poly => lathe([[r0 * 0.7, -0.17], [r0 * 0.94, -0.13], [r0, -0.04], [r0, 0.04], [r0 * 0.94, 0.13], [r0 * 0.7, 0.17]], 24, rubber, "y").scale(1, 1, 1.08).move(0.02, y, 0.04);
  b.sides("hip", () => merge(fold(-2.62, 0.74), fold(-2.92, 0.8), fold(-3.2, 0.84)).move(0.03, 0, 0.02), { bevel: 0.02 }, false);
  b.sides("cuff", () => merge(fold(0.12, 0.87), fold(-0.12, 0.87)), { bevel: 0.02 }, false);
  b.sides("knee", () => merge(fold(-0.33, 0.86), fold(-0.58, 0.82)), { bevel: 0.02 }, false);
  b.sides("knee", () => merge(
    lathe([[0.36, 0.62], [0.58, 0.68], [0.66, 0.8], [0.66, 0.96], [0.54, 1.06], [0.42, 1.04]], 24, brass, "z"),
    lathe([[0.02, 0.98], [0.3, 0.96], [0.44, 0.86], [0.44, 0.7]], 20, second, "z"),
    ...[0, 1, 2, 3, 4, 5].map((i) => rod([Math.cos((i * Math.PI) / 3) * 0.57, Math.sin((i * Math.PI) / 3) * 0.57, 0.9], [Math.cos((i * Math.PI) / 3) * 0.57, Math.sin((i * Math.PI) / 3) * 0.57, 1.1], 0.06, steel, 6)),
  ).move(0.03, 0.08, 0.02), { bevel: 0.015 });
  b.sides("knee", () => {
    const p = keel([
      { y: -3.35, w: 1.86, d: 2.1, x: 0.06, z: -0.08, c: 0.44, k: 0.08 },
      { y: -3.0, w: 1.96, d: 2.24, x: 0.07, z: -0.08, c: 0.46, k: 0.1 },
      { y: -2.1, w: 1.5, d: 1.8, x: 0.06, z: -0.14, c: 0.36, k: 0.14 },
      { y: -1.1, w: 1.32, d: 1.72, x: 0.06, z: -0.24, c: 0.32, cb: 0.4, k: 0.12 },
      { y: -0.35, w: 1.12, d: 1.32, x: 0.04, z: -0.22, c: 0.28, cb: 0.34, k: 0.06, tilt: 0.2 },
    ], main);
    for (let i = 0; i < 10; i++) p.cell(0, i).mat = second;
    p.seam([0, -2.72, 0], [0, 1, 0], 0.14, second);
    p.seam([0, -1.5, 0], [0, 1, -0.2], 0.04);
    for (const i of [2, 7]) p.clad(p.cell(3, i), 0.13, 0.08, deep);
    p.wedge(0, -1, 0.62, 0.2);
    return hollow(p, 0.16, 0.34);
  }, { bevel: 0.05 });
  b.sides("knee", () => {
    const p = hull([{ y: -2.2, w: 0.6, d: 0.42, z: -1.0, c: 0.1 }, { y: -1.5, w: 0.76, d: 0.6, z: -1.14, c: 0.14 }, { y: -0.6, w: 0.68, d: 0.46, z: -1.04, c: 0.12 }], second);
    p.vent(p.pick([0, 0.2, -1], "r1"), [0, 1, 0], 4, 0.1, trim, deep);
    return p;
  });
  b.sides("knee", () => bell(0.28, 0.5).turn(0.4, 0, 0).move(0, -2.15, -1.08), {}, false);
  b.nozzle("knee", [0, -2.65, -1.3], [0, -0.92, -0.39], 0.26, "leg");
  b.sides("knee", () => merge(rod([0.86, -2.2, -0.1], [0.92, -2.2, -0.1], 0.26, brass, 16), rod([0.92, -2.2, -0.1], [0.96, -2.2, -0.1], 0.12, frame, 10)), { bevel: 0.01 }, false);
  b.sides("ankle", () => lathe([[0.16, -0.5], [0.34, -0.44], [0.38, -0.1], [0.38, 0.1], [0.34, 0.44], [0.16, 0.5]], 18, frame, "x"), {}, false);
  b.sides("ankle", () => hull([{ y: -0.7, w: 0.8, d: 1.3, c: 0.18 }, { y: 0.1, w: 0.6, d: 0.7, c: 0.16 }], frame), {}, false);
  b.sides("ankle", () => {
    const p = slab([[-1.35, -0.98], [1.0, -0.98], [1.04, -0.5], [0.66, -0.12], [-0.7, -0.12], [-1.3, -0.45]], 1.42, second, { inset: 0.24, shoulder: 0.2 });
    p.recess(p.pick([0, 1, 0]), 0.14, 0.16, deep);
    p.seam([0, -0.74, 0], [0, 1, 0], 0.08, trim);
    return p;
  }, { bevel: 0.045 });
  b.sides("ankle", () => slab([[-1.4, -1.1], [0.98, -1.1], [0.98, -0.94], [-1.4, -0.94]], 1.5, rubber, { inset: 0.03, shoulder: 0.05 }), {}, false);
  b.sides("ankle", () => merge(rod([-0.6, -0.34, 0.86], [0.6, -0.34, 0.86], 0.1, brass, 8), rod([-0.62, -0.3, 0.3], [0.62, -0.3, 0.3], 0.1, brass, 8)), { bevel: 0.01 }, false);
  b.sides("toe", () => {
    const p = loft([
      [[-0.72, -0.26, -0.1], [0.72, -0.26, -0.1], [0.74, -0.26, 0.7], [0.4, -0.26, 1.22], [-0.4, -0.26, 1.22], [-0.74, -0.26, 0.7]],
      [[-0.72, 0.05, -0.1], [0.72, 0.05, -0.1], [0.74, 0.0, 0.7], [0.42, -0.04, 1.26], [-0.42, -0.04, 1.26], [-0.74, 0.0, 0.7]],
      [[-0.5, 0.42, -0.1], [0.5, 0.42, -0.1], [0.46, 0.3, 0.6], [0.26, 0.16, 0.98], [-0.26, 0.16, 0.98], [-0.46, 0.3, 0.6]],
    ], steel);
    return p;
  }, { bevel: 0.05 });
  b.sides("toe", () => slab([[-0.1, -0.38], [1.16, -0.38], [1.16, -0.24], [-0.1, -0.24]], 1.4, rubber, { inset: 0.03, shoulder: 0.05 }), { bevel: 0.01 }, false);
}

function weapon(b: Builder): void {
  const toHand = (p: Poly): Poly => p.move(0, 0.55, 0).turn(Math.PI / 2, 0, 0);
  const bodyGun = slab([[-1.5, -0.3], [-1.6, 0.26], [-0.7, 0.46], [1.5, 0.46], [1.9, 0.2], [1.9, -0.24], [0.9, -0.42], [-0.8, -0.36]], 0.56, gun, { inset: 0.12, shoulder: 0.12 });
  for (const d of [1, -1]) bodyGun.panel(bodyGun.pick([d, 0, 0]), 0.14, 0.05, 0.05, main);
  const grip = slab([[-0.2, -0.3], [0.2, -0.3], [0.1, -1.15], [-0.32, -1.15]], 0.3, rubber, { inset: 0.05 });
  const drumMag = merge(lathe([[0.62, -0.34], [0.72, -0.26], [0.72, 0.26], [0.62, 0.34]], 20, second, "x"), lathe([[0.02, 0.34], [0.24, 0.4]], 12, accent, "x")).move(0, -0.75, 1.0);
  const stock = slab([[-3.0, -0.6], [-2.8, 0.2], [-1.5, 0.2], [-1.5, -0.16], [-2.4, -0.3], [-2.6, -0.7]], 0.32, frame, { inset: 0.08 });
  const sight = merge(rod([0, 0.7, -0.3], [0, 0.7, 0.9], 0.13, frame, 12), lathe([[0.02, 0], [0.12, 0.02]], 12, eye, "z").move(0, 0.7, 0.9), hull([{ y: 0.42, w: 0.14, d: 0.6, z: 0.3, c: 0.03 }, { y: 0.62, w: 0.14, d: 0.5, z: 0.3, c: 0.03 }], frame));
  for (const p of [bodyGun, grip, drumMag, stock, sight]) b.armor("gun", toHand(p), { bevel: 0.02 });
  const short = merge(lathe([[0.3, 1.7], [0.34, 1.8], [0.34, 3.3], [0.26, 3.4]], 16, frame, "z"), lathe([[0.16, 3.3], [0.16, 4.1], [0.22, 4.12], [0.22, 4.5], [0.12, 4.5], [0.12, 4.0]], 14, steel, "z"));
  for (let i = 0; i < 4; i++) short.seam([0, 0, 2.0 + i * 0.36], [0, 0, 1], 0.1, deep);
  b.armor("short", toHand(short), { bevel: 0.015 });
  const long = merge(lathe([[0.36, 1.7], [0.42, 1.8], [0.42, 2.8], [0.3, 2.95], [0.26, 6.8], [0.4, 6.9], [0.44, 7.05], [0.44, 7.8], [0.36, 7.9], [0.22, 7.9], [0.22, 7.0]], 18, gun, "z").seam([0, 0, 2.3], [0, 0, 1], 0.3, accent).seam([0, 0, 7.4], [0, 0, 1], 0.12, deep), rod([0, -0.5, 1.8], [0, -0.44, 5.0], 0.14, steel, 10), hull([{ y: -0.6, w: 0.34, d: 0.3, z: 4.9, c: 0.06 }, { y: 0.3, w: 0.5, d: 0.3, z: 4.9, c: 0.06 }], frame));
  b.armor("long", toHand(long), { bevel: 0.015 });
  b.muzzles.gun = { bone: "gun", at: [0, -4.6, 0.55] };
  b.muzzles.fore = { bone: "gun", at: [-0.1, -2.5, -0.1] };
  b.muzzles.gunLong = { bone: "gun", at: [0, -8.0, 0.55] };
}
