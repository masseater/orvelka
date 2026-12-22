import { Builder, MAT, type MechModel, type Palette } from "./build.ts";
import { type Dims, box, chassis, ring, shoes, side, toHand } from "./chassis.ts";
import { bell, bolts, disc, hollow, merge, rod } from "./kit.ts";
import { type Poly, type V2, type V3, keel, lathe, loft, slab, sym } from "./poly.ts";

export const SEXTANT_PAINT: Palette = {
  [MAT.main]: { color: 0x8c5632, rough: 0.34, metal: 0.12 },
  [MAT.second]: { color: 0xe3d6bb, rough: 0.66, metal: 0 },
  [MAT.accent]: { color: 0x2a86a6, rough: 0.3, metal: 0 },
  [MAT.frame]: { color: 0x37302c, rough: 0.5, metal: 0.5 },
  [MAT.steel]: { color: 0xa39c92, rough: 0.3, metal: 0.92 },
  [MAT.rubber]: { color: 0x211c1a, rough: 0.85, metal: 0 },
  [MAT.eye]: { color: 0x7fe3ff, rough: 0.12, metal: 0, glow: 1 },
  [MAT.heat]: { color: 0x2a2320, rough: 0.6, metal: 0.4, glow: 2 },
  [MAT.trim]: { color: 0x6b5a48, rough: 0.5, metal: 0.3 },
  [MAT.brass]: { color: 0xd0a254, rough: 0.24, metal: 0.95 },
  [MAT.mark]: { color: 0x3a2a20, rough: 0.6, metal: 0 },
  [MAT.gun]: { color: 0x443d38, rough: 0.4, metal: 0.65 },
  [MAT.edge]: { color: 0xe6e1d6, rough: 0.16, metal: 1 },
  [MAT.deep]: { color: 0x171311, rough: 0.8, metal: 0.2 },
};

const { main, second, accent, frame, steel, eye, trim, brass, gun, deep, edge } = MAT;

const D: Dims = {
  sole: 1.15, shin: [0.06, -3.95, -0.12], thigh: [0.06, -3.7, 0.05], hip: [1.22, -0.4], waist: 0.8, chest: 1.05, neck: [0, 2.75, 0.05], head: [0, 0.5, 0.1],
  pauldron: [1.95, 2.2, -0.05], shoulder: [2.75, 1.85, -0.05], upper: 2.5, fore: 2.5, hand: 1, limb: 0.95, toe: [-0.76, 0.98], skirtF: [0.72, 0.45, 0.95], skirtS: [1.6, 0.4, 0], skirtB: [0, 0.4, -0.9], core: 1,
};

const FAN = 1.18;
const R = 6.1;

export function sextant(): MechModel {
  const b = new Builder("sextant", SEXTANT_PAINT, 151);
  chassis(b, D);
  b.joint("fan", "chest", [0, 1.35, -2.45]);
  b.joint("index", "fan", [0, 0, -0.42]);
  b.joint("gun", "wristR", [0.5, -0.62, 0]);
  b.joint("blade", "wristR", [0.5, -0.62, 0]);
  body(b);
  head(b);
  fan(b);
  arms(b);
  hips(b);
  legs(b);
  weapons(b);
  b.reshape({ chest: [0.88, 1.06, 0.92], pelvis: [0.9, 1, 0.92], hip: [0.84, 1.12, 0.86], knee: [0.86, 1.14, 0.88], shoulder: [0.84, 1.12, 0.84], elbow: [0.86, 1.1, 0.86] });
  return b.finish(20.4);
}

function dial(r: number, z: number): Poly {
  return merge(
    lathe([[r * 0.8, z - 0.14], [r, z - 0.08], [r, z + 0.08], [r * 0.84, z + 0.14]], 28, brass, "z"),
    lathe([[0.02, z + 0.06], [r * 0.82, z + 0.06]], 24, second, "z"),
    rod([0, -r * 0.2, z + 0.12], [r * 0.3, r * 0.6, z + 0.12], r * 0.05, accent, 6),
    lathe([[r * 0.12, z + 0.06], [r * 0.12, z + 0.18], [0.02, z + 0.2]], 12, steel, "z"),
    ...Array.from({ length: 8 }, (_, i) => rod([Math.cos(i * 0.785) * r * 0.62, Math.sin(i * 0.785) * r * 0.62, z + 0.09], [Math.cos(i * 0.785) * r * 0.76, Math.sin(i * 0.785) * r * 0.76, z + 0.09], r * 0.03, deep, 4)),
  );
}

function body(b: Builder): void {
  const c = loft([
    sym(-0.2, [[0, 0.9], [0.5, 0.78], [0.8, 0.34], [0.8, -0.44], [0.5, -0.78], [0, -0.86]]),
    sym(0.6, [[0, 1.3], [0.9, 1.16], [1.4, 0.44], [1.4, -0.62], [0.9, -1.0], [0, -1.08]]),
    sym(1.6, [[0, 1.52], [1.1, 1.34], [1.72, 0.5], [1.72, -0.74], [1.1, -1.12], [0, -1.2]]),
    sym(2.35, [[0, 1.26], [1.0, 1.08], [1.6, 0.44], [1.64, -0.74], [1.06, -1.1], [0, -1.18]]),
    sym(2.75, [[0, 0.8], [0.66, 0.68], [1.0, 0.3], [1.04, -0.6], [0.7, -0.86], [0, -0.94]]),
  ], main);
  for (const i of [2, 7]) c.recess(c.cell(2, i), 0.12, 0.2, deep);
  for (const i of [1, 8]) c.panel(c.cell(2, i), 0.12, 0.05, 0.05);
  for (const i of [0, 9]) c.vent(c.cell(0, i), [0, 1, 0], 3, 0.1, trim, deep);
  b.armor("chest", hollow(c, 0.12, 0.18, ["cap0"]), { bevel: 0.05 });
  b.armor("chest", dial(0.86, 0).turn(-0.1, 0, 0).move(0, 1.5, 1.56), { bevel: 0.012 });
  b.sides("chest", () => {
    const p = slab([[0.0, 0.1], [0.75, 0.5], [1.5, 1.6], [1.3, 2.75], [0.86, 2.8], [0.95, 1.9], [0.5, 0.95]], 0.26, second, { axis: "z", inset: 0.09 });
    return p.turn(-0.04, 0.32, 0).move(0.2, 0, 1.35);
  }, { bevel: 0.03 });
  b.armor("chest", loft([sym(2.55, [[0, 0.86], [0.9, 0.62], [1.2, 0], [0.9, -0.66], [0, -0.86]]), sym(3.2, [[0, 1.02], [1.06, 0.76], [1.42, -0.1], [1.06, -0.9], [0, -1.1]]), sym(3.3, [[0, 0.9], [0.92, 0.64], [1.26, -0.1], [0.92, -0.8], [0, -0.98]])].map((r) => r.map(([x, y, z]): V3 => [x, y + (z < 0 ? 0.28 : -0.12), z])), second), { bevel: 0.03 });
  const pack = box([[0.2, 1.7, 0.8, -1.4], [1.0, 2.5, 1.2, -1.55], [2.0, 2.4, 1.1, -1.5], [2.6, 1.6, 0.7, -1.35]], second);
  pack.panel(pack.pick([0, 0.2, -1], "r2"), 0.16, 0.06);
  b.armor("chest", pack);
  b.sides("chest", () => bell(0.4, 0.95).turn(0.6, 0, 0).move(0.8, 0.1, -1.7), {}, false);
  b.nozzle("chest", [0.8, -0.68, -2.24], [0, -0.82, -0.57], 0.4, "back");
  b.nozzle("chest", [-0.8, -0.68, -2.24], [0, -0.82, -0.57], 0.4, "back");
}

function head(b: Builder): void {
  b.frame("head", box([[-0.12, 0.8, 0.95], [0.3, 1.0, 1.15], [1.15, 0.94, 1.1]], deep));
  const face = loft([
    sym(-0.2, [[0, 0.82], [0.34, 0.66], [0.48, 0.1], [0, -0.1]]), sym(0.16, [[0, 1.12], [0.5, 0.82], [0.66, 0.1], [0, -0.1]]), sym(0.52, [[0, 0.98], [0.52, 0.74], [0.68, 0.1], [0, -0.1]]),
  ], second);
  b.armor("head", face, { bevel: 0.03 });
  b.sides("head", () => slab([[0.02, 0.6], [0.56, 0.7], [0.54, 0.9], [0.02, 0.82]], 0.1, eye, { axis: "z", inset: 0.02 }).turn(0, 0.42, 0).move(0.04, 0, 0.78), { bevel: 0.01 }, false);
  const cap = loft([
    sym(0.84, [[0, 1.16], [0.56, 0.92], [0.84, 0.1], [0.6, -0.86], [0, -1.02]]), sym(1.18, [[0, 1.2], [0.6, 0.94], [0.88, 0.08], [0.64, -0.92], [0, -1.1]]), sym(1.66, [[0, 0.8], [0.44, 0.62], [0.62, 0.0], [0.46, -0.72], [0, -0.86]]), sym(1.86, [[0, 0.4], [0.22, 0.3], [0.32, -0.05], [0.24, -0.42], [0, -0.5]]),
  ], main);
  cap.seam([0, 1.02, 0], [0, 1, 0], 0.09, brass);
  b.armor("head", cap, { bevel: 0.03 });
  const scope = merge(
    lathe([[0.3, -0.3], [0.36, -0.2], [0.36, 0.5], [0.3, 0.56], [0.3, 1.1], [0.42, 1.16], [0.46, 1.26], [0.46, 1.5], [0.36, 1.52], [0.34, 1.4]], 20, brass, "z").seam([0, 0, 0.2], [0, 0, 1], 0.14, deep),
  );
  b.armor("head", scope.move(0.62, 0.78, 0.36), { bevel: 0.012 });
  b.frame("head", lathe([[0.02, 1.44], [0.34, 1.4]], 20, eye, "z").move(0.62, 0.78, 0.36), { bevel: 0.006 });
  b.armor("head", merge(disc(0.4, 0.3, second), rod([0, 0, 0], [0.3, 0, 0], 0.12, brass, 12)).move(-0.86, 0.72, 0), { bevel: 0.012 });
  b.armor("head", slab([[0.1, 1.7], [-0.3, 2.1], [-2.2, 2.7], [-1.3, 1.9], [-0.9, 1.5]], 0.16, accent, { inset: 0.05 }), { bevel: 0.02 });
}

function fan(b: Builder): void {
  b.frame("fan", merge(disc(0.74, 0.7, frame).turn(0, Math.PI / 2, 0), rod([0, 0, 1.1], [0, 0, -0.5], 0.36, steel, 16)));
  const arc = (r0: number, r1: number, from: number, to: number, n: number, t: number, mat: number): Poly => {
    const rings: V3[][] = [];
    for (let i = 0; i <= n; i++) {
      const a = from + ((to - from) * i) / n;
      const at = (r: number, z: number): V3 => [Math.sin(a) * r, Math.cos(a) * r, z];
      rings.push([at(r0, -t), at(r1, -t), at(r1, t), at(r0, t)]);
    }
    return loft(rings, mat);
  };
  const limb = arc(R - 0.75, R, -FAN, FAN, 28, 0.2, main);
  b.armor("fan", limb, { bevel: 0.03 });
  b.armor("fan", arc(R - 0.98, R - 0.72, -FAN * 0.98, FAN * 0.98, 28, 0.3, brass), { bevel: 0.015 });
  b.armor("fan", merge(...Array.from({ length: 25 }, (_, i) => {
    const a = -FAN * 0.94 + (FAN * 1.88 * i) / 24;
    const long = i % 4 === 0 ? 0.5 : 0.28;
    return rod([Math.sin(a) * (R - 0.06), Math.cos(a) * (R - 0.06), 0.22], [Math.sin(a) * (R - 0.06 - long), Math.cos(a) * (R - 0.06 - long), 0.22], 0.035, second, 4);
  })), { bevel: 0.004 });
  const strut = (a: number, w: number, mat: number): Poly => slab([[-w, 0.5], [w, 0.5], [w * 0.6, R - 0.8], [-w * 0.6, R - 0.8]], 0.26, mat, { axis: "z", inset: 0.07 }).turn(0, 0, -a);
  b.armor("fan", merge(strut(-FAN * 0.93, 0.34, main), strut(FAN * 0.93, 0.34, main)), { bevel: 0.03 });
  b.armor("fan", arc(2.7, 2.95, -FAN * 0.95, FAN * 0.95, 16, 0.12, second), { bevel: 0.02 });
  b.armor("index", merge(strut(0, 0.26, second).move(0, 0, 0.02), box([[R - 0.95, 1.1, 0.36], [R - 0.3, 1.3, 0.42], [R + 0.5, 0.7, 0.3]], accent), lathe([[0.4, -0.2], [0.5, -0.12], [0.5, 0.12], [0.3, 0.2]], 20, brass, "z")), { bevel: 0.025 });
  b.sides("fan", () => merge(...[0.36, 0.72, 1.08].map((a) => dart().turn(-Math.PI / 2, 0, 0).move(0, R + 0.7, 0).turn(0, 0, -a * 0.98))).move(0, 0, 0), { bevel: 0.025 });
}

export function dart(): Poly {
  const p = slab([[-1.1, -0.3], [-0.8, 0.36], [0.4, 0.4], [1.9, 0.05], [0.6, -0.36]], 0.6, second, { inset: 0.18 });
  p.panel(p.pick([0, 1, 0]), 0.14, 0.05, 0.03, accent);
  return merge(p, ...[1, -1].map((s) => slab([[-1.2, 0], [0.2, 0], [-0.7, 1.0], [-1.4, 1.05]], 0.12, main).turn(0, 0, -s * 1.45).move(s * 0.24, 0, 0)));
}

function arms(b: Builder): void {
  b.sides("pauldron", () => {
    const p = loft([
      side(0.1, [[0.9, -0.3], [1.0, 0.4], [0.5, 0.85], [-0.7, 0.85], [-1.05, 0.4], [-0.95, -0.35]]), side(0.9, [[1.0, -0.8], [1.2, 0.2], [0.6, 0.92], [-0.8, 0.92], [-1.25, 0.2], [-1.05, -0.8]]), side(1.6, [[0.9, -1.1], [1.1, -0.1], [0.55, 0.6], [-0.75, 0.6], [-1.15, -0.1], [-0.95, -1.1]]), side(1.9, [[0.6, -0.9], [0.75, -0.2], [0.4, 0.3], [-0.55, 0.3], [-0.8, -0.2], [-0.65, -0.9]]),
    ], main);
    for (const k of [0, 1]) p.recess(p.cell(k, 5), 0.1, 0.3, deep);
    p.seam([1.36, 0, 0], [1, 0.1, 0], 0.12, brass);
    return p;
  }, { bevel: 0.045 });
  b.sides("pauldron", () => dial(0.62, 0).turn(0, Math.PI / 2, 0).turn(0, 0, 0.06).move(1.96, -0.28, 0), { bevel: 0.01 });
  b.sides("shoulder", () => {
    const p = keel([{ y: -2.08, w: 0.84, d: 0.9, x: 0.12, c: 0.2, k: 0.05 }, { y: -1.5, w: 0.98, d: 1.06, x: 0.1, c: 0.24, k: 0.07 }, { y: -0.8, w: 0.82, d: 0.88, x: 0.06, c: 0.2, k: 0.05 }], second);
    return hollow(p, 0.1, 0.14);
  });
  b.sides("elbow", () => {
    const p = keel([
      { y: -2.34, w: 0.9, d: 0.98, c: 0.22, k: 0.06 }, { y: -1.9, w: 1.04, d: 1.16, x: 0.03, c: 0.25, k: 0.08 }, { y: -1.0, w: 1.3, d: 1.54, x: 0.06, z: -0.08, c: 0.32, k: 0.12 }, { y: -0.3, w: 1.06, d: 1.2, x: 0.05, z: -0.1, c: 0.26, k: 0.06, tilt: 0.26 },
    ], main);
    p.seam([0, -1.62, 0], [0, 1, 0], 0.12, brass);
    p.panel(p.cell(1, 7), 0.12, 0.06, 0.05, second);
    return hollow(p, 0.1, 0.2);
  });
  b.armor("elbowL", merge(lathe([[0.9, -0.1], [1.24, -0.06], [1.24, 0.06], [1.0, 0.12], [0.02, 0.2]], 28, main, "x"), ring(1.3, 0.24, 0.14, brass, "x", 28), bolts([0, 1.257, 2.513, 3.77, 5.027].map((a): V3 => [0.12, Math.cos(a) * 0.95, Math.sin(a) * 0.95]), 0.09, "x", steel)).move(0.98, -1.2, 0), { bevel: 0.015 });
  b.muzzles.palm = { bone: "wristL", at: [0, -0.9, 0.3] };
}

function hips(b: Builder): void {
  b.armor("pelvis", hollow(loft([sym(0.3, [[0, 1.06], [0.86, 0.84], [1.16, 0.3], [1.16, -0.52], [0.74, -0.94], [0, -1.02]]), sym(0.8, [[0, 0.98], [0.8, 0.78], [1.06, 0.28], [1.06, -0.48], [0.68, -0.86], [0, -0.94]])], second), 0.1, 0.12, ["cap1"]));
  b.armor("pelvis", loft([sym(-1.3, [[0, 0.8], [0.14, 0.72], [0.18, 0.4], [0, 0.34]]), sym(-0.3, [[0, 1.2], [0.34, 0.98], [0.38, 0.4], [0, 0.3]]), sym(0.46, [[0, 1.28], [0.42, 1.04], [0.46, 0.5], [0, 0.4]])], main));
  const coat = (o: V2[], thick: number): Poly => {
    const p = slab(o, thick, main, { inset: 0.08 });
    p.seam([0, o[3]![1] + 0.42, 0], [0, 1, 0], 0.12, brass);
    p.panel(p.pick([1, 0, 0]), 0.16, 0.05, 0.05);
    return p;
  };
  b.sides("skirtF", () => coat([[-0.44, 0.2], [0.62, 0.2], [0.94, -1.8], [0.9, -3.0], [-0.1, -2.5], [-0.5, -1.2]], 0.24).turn(0, -Math.PI / 2 + 0.22, 0).turn(0.1, 0, 0).move(0.1, 0, 0.08), { bevel: 0.035 });
  b.sides("skirtS", () => coat([[0.72, 0.2], [0.9, -1.4], [0.8, -3.4], [-0.9, -4.0], [-1.0, -1.4], [-0.72, 0.2]], 0.26).turn(0, 0, 0.12).move(0.36, 0, 0), { bevel: 0.035 });
  b.sides("skirtB", () => {
    const p = slab([[0.06, 0.2], [0.95, 0.2], [1.3, -1.8], [1.5, -5.4], [0.7, -4.7], [0.12, -2.2]], 0.24, main, { axis: "z", inset: 0.08 });
    p.seam([0, -4.3, 0], [-0.25, 1, 0], 0.12, brass);
    p.panel(p.pick([0, 0, -1]), 0.18, 0.05, 0.05);
    return p.turn(-0.3, 0, 0).move(0, 0, -0.2);
  }, { bevel: 0.035 });
}

function legs(b: Builder): void {
  b.sides("hip", () => {
    const p = keel([
      { y: -3.05, w: 0.96, d: 1.04, x: 0.04, z: 0.08, c: 0.24, k: 0.06, tilt: -0.2 }, { y: -2.4, w: 1.16, d: 1.3, x: 0.06, z: 0.1, c: 0.28, k: 0.1 }, { y: -1.2, w: 1.44, d: 1.66, x: 0.08, z: 0.12, c: 0.36, k: 0.14 }, { y: -0.4, w: 1.2, d: 1.34, x: 0.06, z: 0.06, c: 0.3, k: 0.08, tilt: 0.1 },
    ], second);
    p.seam([0, -2.0, 0], [0, 1, 0.1], 0.1, brass);
    p.wedge(-3.7, -1, 0.5, 0.12).wedge(0, 1, 1, 0.4);
    return hollow(p, 0.12, 0.2);
  });
  b.sides("knee", () => merge(lathe([[0.4, 0.62], [0.62, 0.7], [0.68, 0.84], [0.62, 1.0], [0.44, 1.06], [0.02, 1.1]], 24, accent, "z"), ring(0.76, 0.3, 0.12, brass, "z", 24).move(0, 0, 0.86)).move(0, 0.1, 0.05), { bevel: 0.015 });
  b.sides("knee", () => {
    const p = lathe([[0.62, -0.3], [0.84, -0.44], [0.9, -0.8], [0.88, -1.7], [0.7, -1.78], [0.7, -2.62], [0.55, -2.7], [0.55, -3.7]], 24, main, "y").scale(1, 1, 1.12).move(0.05, 0, -0.16);
    p.seam([0, -1.0, 0], [0, 1, 0], 0.1, second);
    p.wedge(0, -1, 0.62, 0.2);
    return hollow(p, 0.12, 0.2);
  }, { bevel: 0.02 });
  b.sides("knee", () => merge(...([[0.98, -1.62], [0.8, -2.54], [0.68, -3.56]] as const).map(([r, y]) => ring(r, 0.24, 0.16, brass, "y", 28).move(0, y, 0))).scale(1, 1, 1.1).move(0.05, 0, -0.16), { bevel: 0.012 });
  b.sides("knee", () => merge(rod([0.94, -0.7, -0.1], [0.72, -2.5, -0.1], 0.08, brass, 8), rod([0.86, -1.9, -0.1], [0.62, -3.4, -0.1], 0.06, steel, 8)), { bevel: 0.01 });
  b.sides("knee", () => bell(0.28, 0.5).turn(0.4, 0, 0).move(0, -2.2, -1.2), {}, false);
  b.nozzle("knee", [0, -2.72, -1.42], [0, -0.92, -0.39], 0.27, "leg");
  shoes(b, D, { w: 1.14, heel: 1.2, front: 0.96, top: -0.26, toe: 1.5, tip: 0.42, mat: main, cap: second });
  b.sides("ankle", () => merge(disc(0.46, 0.24, brass), rod([0, 0, 0], [0.2, 0, 0], 0.14, accent, 12)).move(0.62, -0.1, 0), { bevel: 0.012 });
}

function weapons(b: Builder): void {
  const tubeOf = (r: number, z0: number, z1: number, mat: number): Poly => lathe([[r * 0.86, z0], [r, z0 + 0.08], [r, z1 - 0.08], [r * 0.86, z1]], 20, mat, "z");
  const gunParts = [
    merge(tubeOf(0.42, -1.6, 1.6, main).seam([0, 0, 0.9], [0, 0, 1], 0.16, brass), tubeOf(0.34, 1.5, 3.8, second), tubeOf(0.26, 3.7, 5.8, main), lathe([[0.26, 5.7], [0.42, 5.8], [0.46, 5.94], [0.46, 6.4], [0.34, 6.42], [0.3, 6.2]], 20, brass, "z")),
    slab([[-0.2, -0.3], [0.2, -0.3], [0.1, -1.15], [-0.32, -1.15]], 0.3, MAT.rubber, { inset: 0.05 }),
    slab([[-1.5, -0.3], [-1.5, 0.2], [-2.9, 0.1], [-3.0, -0.7], [-2.6, -0.7]], 0.32, main, { inset: 0.1 }),
    dial(0.42, 0).turn(0, -Math.PI / 2, 0).move(-0.44, 0.1, 0.1),
    merge(rod([0, 0.4, 0.4], [0, 0.86, 0.4], 0.09, steel, 8), tubeOf(0.2, -0.4, 1.4, brass).move(0, 0.95, 0)),
  ];
  for (const p of gunParts) b.armor("gun", toHand(p), { bevel: 0.015 });
  b.frame("gun", toHand(lathe([[0.32, 6.3], [0.02, 6.44]], 18, eye, "z")), { bevel: 0.006 });
  b.muzzles.gun = { bone: "gun", at: [0, -6.5, 0.55] };
  b.muzzles.fore = { bone: "gun", at: [-0.1, -2.5, 0.1] };
  b.armor("blade", merge(lathe([[0.16, -0.9], [0.22, -0.8], [0.22, 0.7], [0.18, 0.8]], 14, gun, "z"), slab([[-0.9, -0.9], [-0.7, -1.0], [0.9, -0.62], [1.1, 0], [0.86, 0.1], [0.6, -0.4], [-0.6, -0.74]], 0.18, brass, { inset: 0.05 }), lathe([[0.3, 0.76], [0.56, 0.82], [0.56, 0.92], [0.3, 0.98]], 20, brass, "z")), { bevel: 0.012 });
  b.armor("blade", slab([[0.9, -0.24], [0.9, 0.16], [6.0, 0.02], [8.9, -0.5], [6.2, -0.4]], 0.16, edge, { inset: 0.06, shoulder: 0.07 }), { bevel: 0.01 });
  b.muzzles.blade = { bone: "blade", at: [0, -0.4, 8.8] };
  b.muzzles.bladeRoot = { bone: "blade", at: [0, 0, -2.4] };
  b.muzzles.packL = { bone: "fan", at: [3.6, 4.6, 0] };
  b.muzzles.packR = { bone: "fan", at: [-3.6, 4.6, 0] };
}
