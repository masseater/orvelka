import { Builder, MAT, type MechModel, type Palette } from "./build.ts";
import { type Dims, box, chassis, ring, shoes, side } from "./chassis.ts";
import { bell, bolts, disc, hollow, merge } from "./kit.ts";
import { type Poly, type V2, keel, lathe, loft, slab, sym, tube } from "./poly.ts";

export const HARPOON_PAINT: Palette = {
  [MAT.main]: { color: 0x6f1626, rough: 0.34, metal: 0.02 },
  [MAT.second]: { color: 0x3c3f45, rough: 0.7, metal: 0.05 },
  [MAT.accent]: { color: 0xe9e2d0, rough: 0.5, metal: 0 },
  [MAT.frame]: { color: 0x33302f, rough: 0.5, metal: 0.5 },
  [MAT.steel]: { color: 0x96918b, rough: 0.34, metal: 0.92 },
  [MAT.rubber]: { color: 0x1f1b1a, rough: 0.85, metal: 0 },
  [MAT.eye]: { color: 0xc8ff7a, rough: 0.15, metal: 0, glow: 1 },
  [MAT.heat]: { color: 0x2a2320, rough: 0.6, metal: 0.4, glow: 2 },
  [MAT.trim]: { color: 0x5f5650, rough: 0.55, metal: 0.25 },
  [MAT.brass]: { color: 0xc9b083, rough: 0.8, metal: 0 },
  [MAT.mark]: { color: 0xefe6d0, rough: 0.6, metal: 0 },
  [MAT.gun]: { color: 0x403c3a, rough: 0.42, metal: 0.65 },
  [MAT.edge]: { color: 0xd9d5ce, rough: 0.2, metal: 1 },
  [MAT.deep]: { color: 0x161211, rough: 0.8, metal: 0.2 },
};

const { main, second, accent, frame, steel, eye, trim, brass, gun, deep, edge } = MAT;

const D: Dims = {
  sole: 1.2, shin: [0.08, -3.7, -0.12], thigh: [0.08, -3.55, 0.06], hip: [1.42, -0.4], waist: 0.8, chest: 1.0, neck: [0, 3.0, 0.7], head: [0, 0.45, 0.25],
  pauldron: [2.3, 2.45, -0.1], shoulder: [3.2, 2.0, -0.1], upper: 2.5, fore: 2.65, hand: 1.14, limb: 1.1, toe: [-0.8, 1.0], skirtF: [0.82, 0.42, 1.05], skirtS: [1.76, 0.36, 0], skirtB: [0, 0.4, -1.05], core: 1.12,
};

const rope = (r: number, w: number, turns: number): Poly => {
  const prof: V2[] = [];
  for (let i = 0; i <= turns * 2; i++) prof.push([i % 2 ? r : r - 0.16, -w / 2 + (w * i) / (turns * 2)]);
  const p = lathe([...prof, [r - 0.6, w / 2], [r - 0.6, -w / 2], prof[0]!], 30, brass, "z", [false, false]);
  for (const f of p.faces) f.soft = true;
  return p;
};

const barb = (z: number, k: number): Poly => merge(
  loft([[[-0.34 * k, 0, z], [0, -0.2 * k, z], [0.34 * k, 0, z], [0, 0.2 * k, z]], [[-0.62 * k, 0, z + 0.5 * k], [0, -0.26 * k, z + 0.5 * k], [0.62 * k, 0, z + 0.5 * k], [0, 0.26 * k, z + 0.5 * k]], [[-0.3 * k, 0, z + 2.0 * k], [0, -0.16 * k, z + 2.0 * k], [0.3 * k, 0, z + 2.0 * k], [0, 0.16 * k, z + 2.0 * k]], [[-0.02, 0, z + 3.1 * k], [0, -0.02, z + 3.1 * k], [0.02, 0, z + 3.1 * k], [0, 0.02, z + 3.1 * k]]], edge),
  ...[1, -1].map((s) => slab([[s * 0.3 * k, z + 0.4 * k], [s * 0.56 * k, z + 1.0 * k], [s * 1.24 * k, z - 0.3 * k], [s * 1.5 * k, z - 0.9 * k], [s * 0.84 * k, z - 0.3 * k]], 0.2 * k, edge, { axis: "y", inset: 0.06 })),
);

export function harpoon(): MechModel {
  const b = new Builder("harpoon", HARPOON_PAINT, 171);
  chassis(b, D);
  b.joint("rack", "chest", [0.9, 2.2, -2.6]);
  b.joint("blade", "wristR", [0.57, -0.71, 0]);
  body(b);
  head(b);
  rack(b);
  arms(b);
  hips(b);
  legs(b);
  for (const p of spear()) b.armor("blade", p, { bevel: 0.02 });
  b.muzzles.blade = { bone: "blade", at: [0, 0, 11.4] };
  b.muzzles.bladeRoot = { bone: "blade", at: [0, 0, 3.5] };
  b.reshape({ chest: [1.12, 1, 1.04], pelvis: [0.92, 1, 0.94], hip: [0.92, 1.04, 0.92], shoulder: [1.1, 1.02, 1.1], elbow: [1.24, 1.08, 1.24], pauldron: [1.12, 1.12, 1.12] });
  return b.finish(17.4);
}

export function spear(): Poly[] {
  const shaft = lathe([[0.16, -5.2], [0.24, -5.0], [0.24, -1.4], [0.2, -1.3], [0.2, 1.2], [0.26, 1.3], [0.26, 6.6], [0.18, 7.2]], 14, gun, "z");
  for (const z of [-3.6, -2.4, 2.4, 3.6]) shaft.seam([0, 0, z], [0, 0, 1], 0.22, z > 0 ? main : steel);
  const butt = merge(lathe([[0.3, -5.9], [0.42, -5.7], [0.42, -5.1], [0.28, -4.9]], 16, main, "z"), lathe([[0.03, -6.9], [0.24, -5.9]], 12, steel, "z"));
  const socket = lathe([[0.28, 6.0], [0.44, 6.2], [0.44, 7.0], [0.3, 7.6], [0.24, 8.4]], 16, main, "z").seam([0, 0, 6.6], [0, 0, 1], 0.16, accent);
  const wrapOf = merge(...Array.from({ length: 6 }, (_, i) => lathe([[0.22, 4.6 + i * 0.2], [0.36, 4.66 + i * 0.2], [0.36, 4.74 + i * 0.2], [0.22, 4.8 + i * 0.2]], 14, brass, "z")));
  return [shaft, butt, socket, wrapOf, barb(8.2, 1.05)];
}

function body(b: Builder): void {
  const c = loft([
    sym(-0.3, [[0, 1.0], [0.66, 0.84], [1.0, 0.36], [1.0, -0.6], [0.66, -1.0], [0, -1.08]]), sym(0.6, [[0, 1.76], [1.16, 1.4], [1.7, 0.5], [1.7, -0.86], [1.1, -1.3], [0, -1.4]]), sym(1.7, [[0, 2.04], [1.44, 1.62], [2.1, 0.6], [2.1, -0.96], [1.34, -1.44], [0, -1.54]]), sym(2.6, [[0, 1.6], [1.3, 1.26], [1.96, 0.5], [2.0, -0.96], [1.3, -1.42], [0, -1.52]]), sym(3.05, [[0, 0.94], [0.84, 0.76], [1.26, 0.3], [1.3, -0.8], [0.86, -1.1], [0, -1.2]]),
  ], main);
  for (const i of [2, 7]) c.recess(c.cell(2, i), 0.13, 0.24, deep);
  for (const i of [1, 8]) c.vent(c.cell(1, i), [0, 1, 0], 4, 0.14, trim, deep);
  for (const i of [0, 9]) c.panel(c.cell(2, i), 0.14, 0.06, 0.05);
  b.armor("chest", hollow(c, 0.14, 0.2, ["cap0"]), { bevel: 0.055 });
  const strap = tube([[1.6, 2.86, 0.7], [1.15, 2.4, 1.72], [0.1, 1.2, 2.2], [-1.05, 0.25, 1.66], [-1.6, -0.1, 0.7]], 0.2, brass, 10);
  b.armor("chest", merge(strap, strap.clone().move(0.34, 0.26, -0.02)), { bevel: 0.015 });
  b.armor("chest", merge(lathe([[0.28, 0], [0.42, 0.06], [0.42, 0.24], [0.3, 0.3]], 18, accent, "z"), lathe([[0.02, 0.32], [0.26, 0.3]], 14, second, "z")).turn(-0.2, 0, 0).move(0.12, 1.24, 2.2), { bevel: 0.015 });
  const pack = box([[0.3, 2.2, 0.9, -1.7], [1.2, 3.0, 1.3, -1.9], [2.3, 2.8, 1.2, -1.85], [2.9, 1.9, 0.8, -1.6]], second);
  for (const s of [0]) pack.vent(pack.pick([s, 0.1, -1], "r1"), [0, 1, 0], 5, 0.14, trim, deep);
  b.armor("chest", pack);
  b.sides("chest", () => bell(0.5, 1.0).turn(0.5, 0, 0).move(1.0, 0.2, -2.0), {}, false);
  b.nozzle("chest", [1.0, -0.66, -2.46], [0, -0.88, -0.48], 0.48, "back");
  b.nozzle("chest", [-1.0, -0.66, -2.46], [0, -0.88, -0.48], 0.48, "back");
}

function head(b: Builder): void {
  b.frame("head", box([[-0.1, 0.86, 1.0], [0.3, 1.06, 1.2], [1.0, 1.0, 1.15]], deep));
  b.armor("head", loft([sym(-0.36, [[0, 1.02], [0.3, 0.86], [0.42, 0.2], [0, 0]]), sym(0.1, [[0, 1.3], [0.52, 0.94], [0.7, 0.2], [0, 0]]), sym(0.42, [[0, 1.14], [0.54, 0.84], [0.72, 0.2], [0, 0]])], accent), { bevel: 0.03 });
  b.frame("head", slab([[-0.62, 0.46], [-0.2, 0.36], [0.2, 0.36], [0.62, 0.46], [0.58, 0.74], [-0.58, 0.74]], 0.14, eye, { axis: "z", inset: 0.03 }).move(0, 0, 0.9), { bevel: 0.01 });
  const crown = loft([sym(0.78, [[0, 1.0], [0.6, 0.76], [0.86, 0.0], [0.62, -0.8], [0, -1.0]]), sym(1.3, [[0, 0.94], [0.58, 0.7], [0.82, -0.04], [0.6, -0.82], [0, -1.02]]), sym(1.74, [[0, 0.58], [0.38, 0.42], [0.54, -0.1], [0.4, -0.62], [0, -0.76]]), sym(1.88, [[0, 0.2], [0.14, 0.14], [0.2, -0.1], [0.14, -0.34], [0, -0.4]])], main);
  crown.seam([0, 0, 0], [1, 0, 0], 0.1, second);
  b.armor("head", crown, { bevel: 0.03 });
  const brim = loft([
    [[0, 0.84, 1.6], [0.86, 0.8, 1.16], [1.34, 0.6, 0.1], [1.3, 0.16, -1.1], [0.74, -0.36, -2.0], [0, -0.5, -2.3], [-0.74, -0.36, -2.0], [-1.3, 0.16, -1.1], [-1.34, 0.6, 0.1], [-0.86, 0.8, 1.16]],
    [[0, 1.02, 1.56], [0.84, 0.98, 1.12], [1.3, 0.78, 0.1], [1.26, 0.36, -1.08], [0.72, -0.14, -1.96], [0, -0.28, -2.26], [-0.72, -0.14, -1.96], [-1.26, 0.36, -1.08], [-1.3, 0.78, 0.1], [-0.84, 0.98, 1.12]],
    [[0, 1.12, 0.98], [0.6, 1.1, 0.76], [0.88, 1.0, 0.0], [0.7, 0.86, -0.84], [0.4, 0.66, -1.2], [0, 0.6, -1.3], [-0.4, 0.66, -1.2], [-0.7, 0.86, -0.84], [-0.88, 1.0, 0.0], [-0.6, 1.1, 0.76]],
  ], main);
  b.armor("head", brim, { bevel: 0.03 });
  b.sides("head", () => disc(0.3, 0.24, steel).move(0.92, 0.5, 0.0), { bevel: 0.01 }, false);
}

function rack(b: Builder): void {
  b.frame("rack", box([[-1.2, 1.4, 0.7], [0.6, 1.6, 0.8], [1.2, 1.1, 0.6]], frame));
  b.armor("rack", merge(ring(0.62, 0.5, 0.16, main, "y", 20).move(0.45, 1.0, -0.2), ring(0.62, 0.5, 0.16, main, "y", 20).move(-0.55, 0.8, -0.2)), { bevel: 0.02 });
  const spare = (h: number): Poly => merge(lathe([[0.18, -4.4], [0.22, -4.2], [0.22, h], [0.3, h + 0.1], [0.3, h + 0.8], [0.2, h + 1.0]], 12, gun, "z").seam([0, 0, h - 0.6], [0, 0, 1], 0.3, accent), barb(h + 0.9, 0.86)).turn(-Math.PI / 2, 0, 0);
  b.armor("rack", spare(3.6).turn(0, 0.5, 0).move(0.45, 0, -0.2), { bevel: 0.02 });
  b.armor("rack", spare(2.4).turn(0, -0.4, 0).move(-0.55, 0, -0.2), { bevel: 0.02 });
}

function arms(b: Builder): void {
  b.sides("pauldron", () => {
    const p = loft([
      side(0.1, [[0.95, -0.5], [1.2, 0.2], [0.7, 0.96], [-0.8, 1.0], [-1.25, 0.2], [-1.0, -0.5]]), side(1.0, [[1.05, -1.0], [1.45, 0.0], [0.86, 1.1], [-1.0, 1.16], [-1.5, 0.0], [-1.1, -1.0]]), side(1.8, [[0.9, -1.3], [1.25, -0.3], [0.7, 0.7], [-0.9, 0.76], [-1.3, -0.3], [-0.95, -1.3]]), side(2.15, [[0.5, -1.1], [0.8, -0.4], [0.4, 0.2], [-0.6, 0.24], [-0.85, -0.4], [-0.55, -1.1]]),
    ], main);
    for (const k of [0, 1]) p.recess(p.cell(k, 5), 0.12, 0.34, deep);
    p.seam([1.5, 0, 0], [1, 0.3, 0], 0.14, second);
    p.panel(p.pick([0.3, 1, 0], "r1"), 0.16, 0.06, 0.05);
    return p;
  }, { bevel: 0.055 });
  b.armor("pauldronL", rope(1.36, 0.9, 5).turn(0, 1.57, 0).turn(0, 0, 0.3).move(2.5, 0.0, 0), { bevel: 0.015 });
  b.sides("shoulder", () => {
    const p = keel([{ y: -1.75, w: 0.98, d: 1.06, x: 0.12, c: 0.24, k: 0.05 }, { y: -1.25, w: 1.2, d: 1.3, x: 0.1, c: 0.28, k: 0.08 }, { y: -0.75, w: 0.98, d: 1.04, x: 0.06, c: 0.24, k: 0.05 }], second);
    return hollow(p, 0.12, 0.16);
  });
  b.sides("elbow", () => {
    const p = keel([
      { y: -2.45, w: 1.16, d: 1.24, x: 0.02, c: 0.28, k: 0.06 }, { y: -1.9, w: 1.34, d: 1.5, x: 0.04, c: 0.32, k: 0.1 }, { y: -0.95, w: 1.6, d: 1.9, x: 0.08, z: -0.1, c: 0.38, k: 0.14 }, { y: -0.3, w: 1.3, d: 1.46, x: 0.06, z: -0.12, c: 0.32, k: 0.08, tilt: 0.28 },
    ], main);
    for (let i = 0; i < 10; i++) p.cell(0, i).mat = second;
    p.panel(p.cell(1, 7), 0.14, 0.07, 0.06, second);
    p.seam([0, -1.7, 0], [0, 1, 0], 0.09, accent);
    return hollow(p, 0.12, 0.2);
  });
  b.sides("elbow", () => bolts([[0.78, -0.6, 0.4], [0.78, -0.6, -0.5]], 0.12, "x", steel), { bevel: 0.01 }, false);
  b.muzzles.hand = { bone: "wristR", at: [0, -1.0, 0.3] };
  b.muzzles.palm = { bone: "wristL", at: [0, -1.0, 0.3] };
}

function hips(b: Builder): void {
  b.armor("pelvis", hollow(loft([sym(0.3, [[0, 1.18], [0.96, 0.92], [1.3, 0.34], [1.3, -0.6], [0.84, -1.06], [0, -1.16]]), sym(0.84, [[0, 1.08], [0.9, 0.86], [1.2, 0.32], [1.2, -0.56], [0.78, -0.98], [0, -1.08]])], second), 0.1, 0.12, ["cap1"]));
  b.armor("pelvis", loft([sym(-1.5, [[0, 0.8], [0.2, 0.7], [0.26, 0.4], [0, 0.34]]), sym(-0.3, [[0, 1.36], [0.42, 1.12], [0.48, 0.5], [0, 0.4]]), sym(0.5, [[0, 1.44], [0.5, 1.16], [0.54, 0.6], [0, 0.5]])], main));
  b.sides("skirtF", () => {
    const p = slab([[-0.5, 0.2], [0.72, 0.2], [0.94, -0.9], [0.5, -2.7], [-0.4, -2.3], [-0.6, -0.9]], 0.28, main, { inset: 0.1 });
    p.seam([0, -1.7, 0], [0, 1, 0], 0.12, accent);
    p.panel(p.pick([1, 0, 0]), 0.16, 0.06, 0.05);
    return p.turn(0, -Math.PI / 2 + 0.22, 0).turn(0.1, 0, 0).move(0.12, 0, 0.1);
  });
  b.sides("skirtS", () => {
    const p = slab([[0.86, 0.2], [1.05, -1.0], [0.6, -2.5], [-0.7, -2.7], [-1.1, -1.0], [-0.86, 0.2]], 0.32, main, { inset: 0.11 });
    p.panel(p.pick([1, 0, 0]), 0.2, 0.07, 0.06, second);
    return p.turn(0, 0, 0.14).move(0.4, 0, 0);
  });
  b.armor("skirtSR", rope(1.0, 0.7, 4).turn(0, 1.57, 0).move(-0.98, -1.2, 0), { bevel: 0.015 });
  b.armor("skirtB", slab([[-1.0, 0.2], [1.0, 0.2], [1.3, -1.0], [0.8, -3.2], [0, -2.6], [-0.8, -3.2], [-1.3, -1.0]], 0.3, main, { axis: "z", inset: 0.1 }).turn(-0.2, 0, 0).move(0, 0, -0.18));
}

function legs(b: Builder): void {
  b.sides("hip", () => {
    const p = keel([
      { y: -2.9, w: 1.16, d: 1.24, x: 0.06, z: 0.08, c: 0.28, k: 0.06, tilt: -0.2 }, { y: -2.2, w: 1.44, d: 1.62, x: 0.08, z: 0.12, c: 0.34, k: 0.12 }, { y: -1.1, w: 1.78, d: 2.04, x: 0.1, z: 0.14, c: 0.42, k: 0.16 }, { y: -0.4, w: 1.42, d: 1.6, x: 0.08, z: 0.06, c: 0.34, k: 0.1, tilt: 0.1 },
    ], main);
    p.panel(p.cell(1, 7), 0.18, 0.07, 0.06);
    p.seam([0, -2.3, 0], [0, 1, 0.12], 0.14, second);
    p.wedge(-3.55, -1, 0.5, 0.12).wedge(0, 1, 1, 0.4);
    return hollow(p, 0.14, 0.22);
  }, { bevel: 0.05 });
  b.sides("knee", () => loft([sym(-1.2, [[0, 1.1], [0.34, 0.94], [0.46, 0.5], [0, 0.4]]), sym(-0.3, [[0, 1.5], [0.62, 1.14], [0.88, 0.36], [0, 0.26]]), sym(0.5, [[0, 1.34], [0.52, 1.04], [0.76, 0.44], [0, 0.36]]), sym(0.95, [[0, 1.1], [0.3, 0.96], [0.42, 0.7], [0, 0.64]])], accent), { bevel: 0.05 });
  b.sides("knee", () => {
    const p = lathe([[0.62, -0.5], [0.86, -0.85], [0.96, -1.2], [0.94, -2.0], [0.8, -2.8], [0.78, -3.4]], 22, second, "y").scale(0.98, 1, 1.14).move(0.07, 0, -0.18);
    p.seam([0, -3.1, 0], [0, 1, 0], 0.12, accent);
    p.wedge(0, -1, 0.62, 0.2);
    return hollow(p, 0.14, 0.24);
  }, { bevel: 0.02 });
  b.sides("knee", () => merge(
    lathe([[0.98, -1.04], [1.14, -0.98], [1.26, -1.12], [1.3, -1.86], [1.18, -1.96], [1.06, -1.84], [0.96, -1.2]], 22, main, "y", [false, false]),
    lathe([[0.96, -0.92], [1.14, -0.92], [1.16, -1.04], [0.98, -1.08]], 22, accent, "y", [false, false]),
  ).scale(0.88, 1, 0.98).move(0.07, 0, -0.2), { bevel: 0.03 });
  b.sides("knee", () => merge(slab([[-0.3, -2.12], [0.3, -2.12], [0.3, -2.34], [-0.3, -2.34]], 0.16, main, { axis: "x", inset: 0.03 }).move(1.02, 0, -0.18), slab([[-0.3, -2.54], [0.3, -2.54], [0.3, -2.76], [-0.3, -2.76]], 0.16, main, { axis: "x", inset: 0.03 }).move(0.94, 0, -0.18)), { bevel: 0.015 });
  b.sides("knee", () => bell(0.34, 0.6).turn(0.4, 0, 0).move(0, -2.1, -1.3), {}, false);
  b.nozzle("knee", [0, -2.7, -1.55], [0, -0.92, -0.39], 0.32, "leg");
  shoes(b, D, { w: 1.5, heel: 1.4, front: 1.0, top: -0.22, toe: 1.6, tip: 0.5, mat: main, cap: second });
}
