import { Builder, MAT, type MechModel, type Palette } from "./build.ts";
import { type Dims, box, chassis, ring, shoes, side, toHand } from "./chassis.ts";
import { bell, bolts, hollow, hose, merge, plate, rod } from "./kit.ts";
import { type Poly, keel, lathe, loft, slab, sym } from "./poly.ts";

export const FRESNEL_PAINT: Palette = {
  [MAT.main]: { color: 0x26447a, rough: 0.36, metal: 0.02 },
  [MAT.second]: { color: 0xdcd8cc, rough: 0.6, metal: 0 },
  [MAT.accent]: { color: 0xe08a1c, rough: 0.34, metal: 0 },
  [MAT.frame]: { color: 0x2d3038, rough: 0.5, metal: 0.55 },
  [MAT.steel]: { color: 0x8e9196, rough: 0.32, metal: 0.9 },
  [MAT.rubber]: { color: 0x1b1c20, rough: 0.85, metal: 0 },
  [MAT.eye]: { color: 0xffd98a, rough: 0.15, metal: 0, glow: 1 },
  [MAT.heat]: { color: 0x2a2320, rough: 0.6, metal: 0.4, glow: 2 },
  [MAT.trim]: { color: 0x55606f, rough: 0.5, metal: 0.25 },
  [MAT.brass]: { color: 0xbf9449, rough: 0.28, metal: 0.95 },
  [MAT.mark]: { color: 0xf1ecdf, rough: 0.6, metal: 0 },
  [MAT.gun]: { color: 0x3d4048, rough: 0.4, metal: 0.65 },
  [MAT.edge]: { color: 0xa9d3da, rough: 0.08, metal: 0.25 },
  [MAT.deep]: { color: 0x14151a, rough: 0.8, metal: 0.2 },
};

const { main, second, accent, frame, steel, eye, trim, brass, gun, deep, edge } = MAT;

const D: Dims = {
  sole: 1.2, shin: [0.05, -4.35, -0.1], thigh: [0.05, -4.05, 0.05], hip: [1.2, -0.4], waist: 0.9, chest: 1.25, neck: [0, 3.35, 0], head: [0, 0.5, 0.05],
  pauldron: [1.95, 2.55, -0.05], shoulder: [2.75, 2.15, -0.05], upper: 2.85, fore: 2.8, hand: 1, limb: 0.96, toe: [-0.8, 0.95], skirtF: [0.8, 0.5, 1.0], skirtS: [1.6, 0.45, 0], skirtB: [0, 0.45, -0.95], core: 1,
};

export function fresnel(): MechModel {
  const b = new Builder("fresnel", FRESNEL_PAINT, 101);
  chassis(b, D);
  b.joint("lens", "chest", [0, 3.05, -2.35]);
  b.joint("gun", "wristR", [0.5, -0.62, 0]);
  tower(b);
  lantern(b);
  lens(b);
  arms(b);
  robe(b);
  legs(b);
  lamp(b);
  return b.finish(20.4);
}

function tower(b: Builder): void {
  const c = loft([
    sym(-0.3, [[0, 1.05], [0.6, 0.86], [0.9, 0.36], [0.9, -0.46], [0.6, -0.86], [0, -0.96]]),
    sym(0.6, [[0, 1.42], [0.88, 1.16], [1.32, 0.46], [1.32, -0.6], [0.86, -1.06], [0, -1.16]]),
    sym(1.7, [[0, 1.62], [1.02, 1.3], [1.62, 0.5], [1.62, -0.72], [1.0, -1.2], [0, -1.3]]),
    sym(2.7, [[0, 1.42], [0.96, 1.14], [1.6, 0.46], [1.6, -0.72], [0.98, -1.16], [0, -1.26]]),
    sym(3.25, [[0, 1.02], [0.72, 0.84], [1.12, 0.34], [1.12, -0.58], [0.74, -0.92], [0, -1.0]]),
  ], main);
  for (let i = 0; i < 10; i++) c.cell(1, i).mat = second;
  for (const i of [1, 8]) c.vent(c.cell(2, i), [0, 1, 0], 5, 0.12, trim, deep);
  for (const i of [2, 7]) c.recess(c.cell(2, i), 0.12, 0.2, deep);
  for (const i of [0, 9]) c.panel(c.cell(3, i), 0.12, 0.05);
  b.armor("chest", hollow(c, 0.14, 0.18, ["cap0"]), { bevel: 0.05 });
  const door = slab([[-0.34, 0.75], [0.34, 0.75], [0.34, 1.75], [0.2, 2.05], [-0.2, 2.05], [-0.34, 1.75]], 0.3, brass, { axis: "z", inset: 0.08 });
  door.panel(door.pick([0, 0, 1]), 0.1, 0.05, 0.04, deep);
  b.armor("chest", door.turn(-0.12, 0, 0).move(0, 0.02, 1.62), { bevel: 0.02 });
  b.armor("chest", lathe([[1.0, 3.12], [1.36, 3.16], [1.42, 3.26], [1.42, 3.4], [1.3, 3.46], [0.9, 3.46]], 28, brass, "y").scale(1, 1, 0.92).move(0, 0, -0.04), { bevel: 0.02 });
  b.sides("chest", () => bell(0.44, 1.0).turn(0.5, 0, 0).move(0.72, 0.2, -1.4), {}, false);
  b.nozzle("chest", [0.72, -0.65, -1.86], [0, -0.87, -0.48], 0.42, "back");
  b.nozzle("chest", [-0.72, -0.65, -1.86], [0, -0.87, -0.48], 0.42, "back");
  const pack = box([[0.5, 1.7, 0.7, -1.4], [1.5, 2.3, 1.0, -1.55], [2.7, 2.1, 0.9, -1.5], [3.2, 1.3, 0.6, -1.4]], second);
  pack.vent(pack.pick([0, 0, -1], "r0"), [0, 1, 0], 4, 0.12, trim, deep);
  pack.seam([0, 2.0, 0], [0, 1, 0], 0.14, main);
  b.armor("chest", pack);
  b.sides("chest", () => hose([[0.9, 1.0, -1.6], [1.6, 0.7, -1.5], [1.75, 1.2, -0.6]], 0.11), {}, false);
}

function lantern(b: Builder): void {
  b.frame("head", lathe([[0.55, -0.05], [0.72, 0.1], [0.72, 1.7], [0.4, 1.9]], 24, deep, "y"));
  b.armor("head", merge(lathe([[0.6, -0.12], [1.18, 0.02], [1.24, 0.12], [1.24, 0.28], [1.1, 0.34], [0.7, 0.36]], 28, second, "y"), lathe([[0.95, 0.34], [1.02, 0.4], [1.02, 0.52], [0.9, 0.56]], 28, brass, "y")), { bevel: 0.025 });
  b.frame("head", lathe([[0.8, 0.52], [0.86, 0.6], [0.9, 1.0], [0.86, 1.4], [0.8, 1.48]], 28, edge, "y"), { bevel: 0.01 });
  b.frame("head", slab([[-0.62, 0.82], [0.62, 0.82], [0.56, 1.2], [-0.56, 1.2]], 0.16, eye, { axis: "z", inset: 0.03 }).move(0, 0, 0.88), { bevel: 0.01 });
  const brow = slab([[-1.0, 1.24], [-0.52, 1.16], [0, 1.02], [0.52, 1.16], [1.0, 1.24], [0.9, 1.6], [-0.9, 1.6]], 0.26, main, { axis: "z", inset: 0.08 });
  b.armor("head", brow.turn(-0.1, 0, 0).move(0, 0.05, 1.02), { bevel: 0.03 });
  b.sides("head", () => slab([[0.36, 0.4], [0.86, 0.52], [0.98, 1.0], [0.72, 0.84], [0.32, 0.66]], 0.22, second, { axis: "z", inset: 0.07 }).move(0.02, 0, 1.0), { bevel: 0.025 });
  b.armor("head", merge(...[0.95, 1.7, 2.45, 3.14, 3.83, 4.58, 5.33].map((a) => rod([Math.sin(a) * 1.0, 0.46, Math.cos(a) * 1.0], [Math.sin(a) * 1.0, 1.54, Math.cos(a) * 1.0], 0.055, brass, 8))), { bevel: 0.006 });
  const dome = lathe([[0.84, 1.46], [1.3, 1.5], [1.34, 1.6], [1.16, 1.78], [0.82, 2.1], [0.42, 2.34], [0.3, 2.4], [0.3, 2.62], [0.38, 2.66], [0.38, 2.78], [0.16, 2.94], [0.05, 3.5]], 28, main, "y");
  for (const a of [0, 1.05, 2.09]) dome.seam([0, 1.7, 0], [Math.cos(a), 0, Math.sin(a)], 0.05, undefined, (n) => n[1] > 0.3);
  b.armor("head", dome, { bevel: 0.025 });
  b.sides("head", () => merge(lathe([[0.26, 0.92], [0.36, 0.96], [0.36, 1.2], [0.26, 1.28]], 18, accent, "x").move(0, 1.0, -0.1), slab([[-0.5, 0.86], [-0.2, 1.24], [-1.4, 2.7], [-1.62, 2.6]], 0.1, accent, { inset: 0.03 }).move(1.2, 0, 0)), { bevel: 0.015 });
}

function lens(b: Builder): void {
  b.frame("lens", merge(rod([0, -0.9, 0.9], [0, 0, 0.2], 0.3, frame, 14), rod([-0.5, 0, 0.1], [0.5, 0, 0.1], 0.26, steel, 14)).scale(0.78));
  const hoop = ring(3.5, 0.6, 0.42, main, "z", 48);
  b.armor("lens", hoop.scale(0.78), { bevel: 0.03 });
  b.armor("lens", ring(3.1, 0.34, 0.16, brass, "z", 48).scale(0.78), { bevel: 0.015 });
  b.frame("lens", merge(...[2.94, 2.36, 1.78].map((r) => lathe([[r, -0.08], [r, 0.08], [r - 0.5, 0.3], [r - 0.52, 0.02], [r - 0.52, -0.08], [r, -0.08]], 40, edge, "z", [false, false]))).scale(0.78), { bevel: 0.008 });
  b.frame("lens", lathe([[1.2, -0.12], [1.2, 0.1], [0.9, 0.36], [0.5, 0.52], [0.02, 0.58]], 32, eye, "z").scale(0.78), { bevel: 0.008 });
  b.armor("lens", ring(1.32, 0.42, 0.14, brass, "z", 36).scale(0.78), { bevel: 0.012 });
  b.armor("lens", merge(...[0, 1, 2, 3, 4, 5].map((i) => rod([Math.cos(i * 1.047 + 0.52) * 1.26, Math.sin(i * 1.047 + 0.52) * 1.26, -0.16], [Math.cos(i * 1.047 + 0.52) * 3.2, Math.sin(i * 1.047 + 0.52) * 3.2, -0.16], 0.08, brass, 8))).scale(0.78), { bevel: 0.01 });
  b.armor("lens", merge(...[1.571, 3.665, 5.76].map((a) => box([[3.3, 0.7, 0.8], [3.75, 1.0, 0.9], [4.3, 0.5, 0.5]], accent).turn(0, 0, a - Math.PI / 2))).scale(0.78), { bevel: 0.03 });
}

function arms(b: Builder): void {
  b.sides("pauldron", () => {
    const at = (x: number, k: number, lo: number, hi: number) => side(x, [[0.95 * k, lo], [1.2 * k, (lo + hi) / 2], [0.8 * k, hi], [-0.85 * k, hi], [-1.25 * k, (lo + hi) / 2], [-1.0 * k, lo]]);
    const p = loft([at(0.1, 0.75, -0.2, 0.75), at(0.8, 0.98, -0.8, 0.72), at(1.4, 0.94, -1.7, 0.28), at(1.72, 0.72, -2.0, -0.4)], main);
    for (const k of [0, 1]) p.recess(p.cell(k, 5), 0.1, 0.3, deep);
    p.seam([1.1, -0.2, 0], [1, -0.9, 0], 0.22, second);
    p.panel(p.pick([1, 0.2, 0], "cap1"), 0.14, 0.06, 0.05, accent);
    return p;
  }, { bevel: 0.045 });
  b.sides("shoulder", () => {
    const p = keel([{ y: -2.35, w: 0.8, d: 0.88, x: 0.12, c: 0.2, k: 0.05 }, { y: -1.7, w: 0.98, d: 1.06, x: 0.1, c: 0.24, k: 0.08 }, { y: -0.85, w: 0.82, d: 0.88, x: 0.06, c: 0.22, k: 0.05 }], second);
    p.seam([0, -2.0, 0], [0, 1, 0], 0.12, main);
    return hollow(p, 0.1, 0.14);
  });
  b.sides("elbow", () => {
    const p = keel([
      { y: -2.62, w: 1.5, d: 1.62, x: 0.06, c: 0.36, k: 0.08 }, { y: -2.3, w: 1.44, d: 1.56, x: 0.06, c: 0.34, k: 0.1 }, { y: -1.2, w: 1.12, d: 1.24, x: 0.05, c: 0.28, k: 0.1 }, { y: -0.4, w: 0.94, d: 1.04, x: 0.04, z: -0.06, c: 0.24, k: 0.06, tilt: 0.24 },
    ], main);
    for (let i = 0; i < 10; i++) p.cell(0, i).mat = second;
    p.panel(p.cell(1, 7), 0.12, 0.06, 0.05);
    p.seam([0, -1.5, 0], [0, 1, 0], 0.1, brass);
    return hollow(p, 0.12, 0.26);
  });
  b.sides("elbow", () => plate([[-0.42, 0.5], [0.36, 0.5], [0.5, -0.1], [0.1, -0.9], [-0.4, -0.7], [-0.6, -0.1]], 0.18, { mat: second }).move(0.6, 0, -0.05), { bevel: 0.03 });
  b.muzzles.palm = { bone: "wristL", at: [0, -0.9, 0.3] };
}

function robe(b: Builder): void {
  const belt = lathe([[1.02, 0.42], [1.42, 0.46], [1.5, 0.56], [1.5, 0.82], [1.38, 0.9], [0.98, 0.92]], 28, brass, "y").scale(1, 1, 0.86);
  b.armor("pelvis", belt, { bevel: 0.025 });
  b.armor("pelvis", loft([sym(-1.7, [[0, 0.95], [0.16, 0.86], [0.2, 0.5], [0, 0.45]]), sym(-0.4, [[0, 1.28], [0.34, 1.06], [0.38, 0.5], [0, 0.4]]), sym(0.5, [[0, 1.42], [0.46, 1.16], [0.5, 0.6], [0, 0.5]])], accent));
  const fall = (rows: Parameters<typeof box>[0], mat: number): Poly => {
    const p = box(rows, mat, 0.3);
    p.seam([0, rows[2]![0] + 0.35, 0], [0, 1, 0], 0.7, second);
    p.seam([0, rows[1]![0] + 0.25, 0], [0, 1, 0], 0.08, brass);
    return p;
  };
  b.sides("skirtF", () => {
    const p = fall([[-3.7, 1.3, 0.34, 0.44, 0.26], [-3.4, 1.46, 0.44, 0.42, 0.24], [-2.1, 1.32, 0.46, 0.24, 0.14], [-0.7, 1.12, 0.4, 0.06, 0.05], [0.16, 0.94, 0.28, -0.06, 0]], main);
    p.panel(p.pick([0, 0, 1], "r3"), 0.14, 0.05, 0.05);
    p.panel(p.pick([0, 0, 1], "r1"), 0.2, 0.05, 0.05);
    return p;
  }, { bevel: 0.045 });
  b.sides("skirtS", () => {
    const p = fall([[-6.0, 0.3, 1.9, 0, 1.12], [-5.6, 0.36, 2.06, 0, 1.06], [-3.2, 0.4, 1.76, 0, 0.7], [-0.9, 0.4, 1.4, 0, 0.32], [0.2, 0.32, 1.16, 0, 0.16]], main);
    p.panel(p.pick([1, 0, 0], "r3"), 0.18, 0.06, 0.05);
    p.panel(p.pick([1, 0, 0], "r1"), 0.24, 0.06, 0.05);
    return p;
  }, { bevel: 0.045 });
  const tail = fall([[-6.4, 2.5, 0.3, -1.3], [-6.0, 2.7, 0.36, -1.24], [-3.4, 2.2, 0.4, -0.7], [-0.9, 1.7, 0.4, -0.26], [0.2, 1.4, 0.3, -0.08]], main);
  tail.seam([0, 0, 0], [1, 0, 0], 0.07, brass);
  b.armor("skirtB", tail, { bevel: 0.045 });
  b.sides("skirtS", () => rod([0.2, 0.05, -0.4], [0.2, 0.05, 0.4], 0.14, steel), {}, false);
}

function legs(b: Builder): void {
  b.sides("hip", () => {
    const p = keel([
      { y: -3.3, w: 1.0, d: 1.06, x: 0.04, z: 0.06, c: 0.24, k: 0.06, tilt: -0.2 }, { y: -2.6, w: 1.14, d: 1.28, x: 0.05, z: 0.08, c: 0.28, k: 0.1 }, { y: -1.2, w: 1.26, d: 1.4, x: 0.05, z: 0.06, c: 0.3, k: 0.1 }, { y: -0.5, w: 1.08, d: 1.18, x: 0.04, c: 0.26, k: 0.06 },
    ], second);
    p.seam([0, -1.9, 0], [0, 1, 0.1], 0.06);
    p.wedge(-4.05, -1, 0.5, 0.12).wedge(0, 1, 1, 0.4);
    return hollow(p, 0.12, 0.2);
  });
  b.sides("knee", () => loft([sym(-1.0, [[0, 0.98], [0.28, 0.86], [0.4, 0.5], [0, 0.4]]), sym(-0.2, [[0, 1.26], [0.46, 1.0], [0.64, 0.36], [0, 0.26]]), sym(0.7, [[0, 0.98], [0.26, 0.84], [0.4, 0.56], [0, 0.5]])], accent), { bevel: 0.04 });
  b.sides("knee", () => {
    const p = keel([
      { y: -4.1, w: 1.46, d: 1.66, x: 0.05, z: -0.04, c: 0.34, k: 0.12 }, { y: -3.6, w: 1.36, d: 1.56, x: 0.05, z: -0.06, c: 0.32, k: 0.14 }, { y: -2.4, w: 1.28, d: 1.6, x: 0.05, z: -0.16, c: 0.32, cb: 0.4, k: 0.16 }, { y: -1.2, w: 1.34, d: 1.7, x: 0.05, z: -0.26, c: 0.32, cb: 0.42, k: 0.12 }, { y: -0.4, w: 1.12, d: 1.3, x: 0.04, z: -0.24, c: 0.28, cb: 0.34, k: 0.06, tilt: 0.2 },
    ], main);
    for (let i = 0; i < 10; i++) p.cell(1, i).mat = second;
    p.panel(p.cell(2, 7), 0.14, 0.06, 0.05);
    for (const i of [0, 9]) p.panel(p.cell(2, i), 0.12, 0.05);
    p.wedge(0, -1, 0.62, 0.2);
    return hollow(p, 0.14, 0.24);
  });
  b.sides("knee", () => bell(0.3, 0.6).turn(0.3, 0, 0).move(0, -2.7, -1.0), {}, false);
  b.nozzle("knee", [0, -3.3, -1.18], [0, -0.95, -0.3], 0.28, "leg");
  shoes(b, D, { w: 1.24, heel: 1.36, front: 0.98, top: -0.3, toe: 1.7, tip: 0.36, mat: main, cap: brass });
}

function lamp(b: Builder): void {
  const body = slab([[-1.9, -0.34], [-2.0, 0.24], [-1.0, 0.5], [1.7, 0.5], [2.2, 0.26], [2.2, -0.3], [-0.9, -0.42]], 0.62, main, { inset: 0.14, shoulder: 0.14 });
  for (const d of [1, -1]) for (const [i, q] of body.strips(body.pick([d, 0, 0]), [0, 0, 1], 3).entries()) body.panel(q, 0.08, 0.04, 0.04, i === 1 ? second : undefined);
  const barrel = lathe([[0.34, 2.0], [0.4, 2.1], [0.4, 2.7], [0.26, 2.84], [0.22, 4.2], [0.22, 7.4], [0.34, 7.6]], 18, gun, "z").seam([0, 0, 5.2], [0, 0, 1], 0.4, second);
  const drum = lathe([[0.4, 7.5], [0.92, 7.62], [1.02, 7.74], [1.02, 8.5], [0.92, 8.62], [0.84, 8.62], [0.8, 8.4], [0.02, 8.4]], 28, brass, "z").seam([0, 0, 8.1], [0, 0, 1], 0.2, main);
  const rings = merge(...[4.6, 5.9, 6.8].map((z, i) => lathe([[0.2, z - 0.1], [0.52 + i * 0.07, z - 0.06], [0.52 + i * 0.07, z + 0.06], [0.2, z + 0.1]], 24, i % 2 ? edge : steel, "z")));
  const core = lathe([[0.7, 8.42], [0.5, 8.58], [0.02, 8.66]], 24, eye, "z");
  const stay = merge(rod([0, 0.52, 1.6], [0, 0.86, 7.6], 0.06, steel, 8), rod([0, -0.4, 1.6], [0, -0.86, 7.6], 0.06, steel, 8));
  const grip = slab([[-0.2, -0.3], [0.2, -0.3], [0.1, -1.15], [-0.32, -1.15]], 0.3, MAT.rubber, { inset: 0.05 });
  const cell = merge(lathe([[0.42, -0.6], [0.52, -0.52], [0.52, 0.52], [0.42, 0.6]], 18, accent, "z").move(0, -0.8, 1.2), bolts([[0, -0.8, -0.0]], 0.1, "z", steel));
  const stock = slab([[-3.4, -0.5], [-3.3, 0.2], [-1.9, 0.2], [-1.9, -0.2]], 0.36, frame, { inset: 0.1 });
  for (const p of [body, barrel, drum, rings, stay, grip, cell, stock]) b.armor("gun", toHand(p), { bevel: 0.02 });
  b.frame("gun", toHand(core), { bevel: 0.01 });
  b.muzzles.gun = { bone: "gun", at: [0, -8.7, 0.55] };
  b.muzzles.fore = { bone: "gun", at: [-0.1, -2.6, 0] };
  b.muzzles.lens = { bone: "lens", at: [0, 0, 0.6] };
  b.muzzles.packL = { bone: "chest", at: [1.0, 2.6, -2.0] };
  b.muzzles.packR = { bone: "chest", at: [-1.0, 2.6, -2.0] };
}
