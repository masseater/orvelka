import { Builder, MAT, type MechModel, type Palette } from "./build.ts";
import { bell, bellows, bolts, disc, fingerRow, hollow, hose, merge, palm, piston, plate, rod, thumb } from "./kit.ts";
import { type Poly, type V2, type V3, hull, keel, lathe, loft, slab, sym } from "./poly.ts";

export const CUTWATER_PAINT: Palette = {
  [MAT.main]: { color: 0x74405f, rough: 0.48, metal: 0.05 },
  [MAT.second]: { color: 0x4e443f, rough: 0.55, metal: 0.1 },
  [MAT.accent]: { color: 0xc3954a, rough: 0.34, metal: 0.8 },
  [MAT.frame]: { color: 0x5a5048, rough: 0.5, metal: 0.45 },
  [MAT.steel]: { color: 0x9a9490, rough: 0.32, metal: 0.92 },
  [MAT.rubber]: { color: 0x1a181a, rough: 0.84, metal: 0 },
  [MAT.eye]: { color: 0xff6a3a, rough: 0.2, metal: 0, glow: 1 },
  [MAT.heat]: { color: 0x2a2320, rough: 0.6, metal: 0.4, glow: 2 },
  [MAT.trim]: { color: 0xb8a894, rough: 0.5, metal: 0.1 },
  [MAT.brass]: { color: 0xc3954a, rough: 0.3, metal: 0.95 },
  [MAT.mark]: { color: 0xd9cdb8, rough: 0.6, metal: 0 },
  [MAT.gun]: { color: 0x3a3638, rough: 0.4, metal: 0.7 },
  [MAT.edge]: { color: 0xe2dcd2, rough: 0.34, metal: 0.55 },
  [MAT.deep]: { color: 0x141214, rough: 0.8, metal: 0.2 },
};

const { main, second, accent, frame, steel, eye, trim, brass, mark, gun, deep, rubber, edge } = MAT;
const at = (x: number, pts: V2[]): V3[] => pts.map(([z, y]) => [x, y, z]);

export function cutwater(): MechModel {
  const b = new Builder("cutwater", CUTWATER_PAINT, 23);
  b.joint("root", null, [0, 0, 0]);
  b.joint("pelvis", "root", [0, 9, 0]);
  b.joint("waist", "pelvis", [0, 0.8, 0]);
  b.joint("chest", "waist", [0, 1, 0.05]);
  b.joint("neck", "chest", [0, 3.05, 0.8]);
  b.joint("head", "neck", [0, 0.42, 0.28]);
  b.pair("pauldron", "chest", [2.25, 2.3, -0.1]);
  b.pair("shoulder", "chest", [3.25, 1.95, -0.1]);
  b.pair("elbow", "shoulder", [0.15, -2.45, 0]);
  b.pair("wrist", "elbow", [0, -2.6, 0.02]);
  b.pair("fingers", "wrist", [-0.074, -1.116, 0]);
  b.pair("tips", "fingers", [0, -0.868, 0]);
  b.pair("hip", "pelvis", [1.5, -0.4, 0]);
  b.pair("knee", "hip", [0.1, -3.45, 0.08]);
  b.pair("ankle", "knee", [0.08, -3.75, -0.12]);
  b.pair("toe", "ankle", [0, -0.82, 0.98]);
  b.pair("skirtF", "pelvis", [0.8, 0.4, 1.05]);
  b.pair("skirtS", "pelvis", [1.75, 0.35, 0]);
  b.joint("skirtB", "pelvis", [0, 0.4, -1.05]);
  b.joint("bow", "pauldronL", [1.35, 0.2, 0]);
  b.joint("blade", "wristR", [0.62, -0.769, 0]);
  hips(b);
  body(b);
  face(b);
  engines(b);
  arms(b);
  bow(b);
  legs(b);
  sword(b);
  return b.finish(16.4);
}

function hips(b: Builder): void {
  b.frame("pelvis", hull([{ y: -0.8, w: 1.3, d: 1.2, c: 0.28 }, { y: -0.2, w: 2.1, d: 1.6, c: 0.34 }, { y: 0.5, w: 2.2, d: 1.6, c: 0.34 }, { y: 0.8, w: 1.7, d: 1.3, c: 0.34 }], frame));
  b.sides("pelvis", () => disc(0.7, 0.4, frame).move(1.05, -0.4, 0), {}, false);
  b.frame("pelvis", rod([-1.8, -0.4, 0], [1.8, -0.4, 0], 0.4, steel, 18));
  const belt = loft([sym(0.38, [[0, 1.22], [1.05, 0.98], [1.42, 0.46], [1.42, -0.7], [0.9, -1.12], [0, -1.2]]), sym(0.84, [[0, 1.12], [0.95, 0.9], [1.28, 0.42], [1.28, -0.64], [0.84, -1.02], [0, -1.1]])], second);
  belt.seam([0, 0.6, 0], [0, 1, 0], 0.08, accent);
  b.armor("pelvis", hollow(belt, 0.1, 0.12, ["cap1"]));
  const prow = loft([
    sym(-1.5, [[0, 1.18], [0.12, 1.02], [0.16, 0.62], [0, 0.55]]),
    sym(-0.6, [[0, 1.68], [0.32, 1.22], [0.38, 0.6], [0, 0.5]]),
    sym(0.3, [[0, 1.72], [0.46, 1.26], [0.52, 0.6], [0, 0.5]]),
    sym(0.7, [[0, 1.36], [0.6, 1.06], [0.7, 0.6], [0, 0.5]]),
  ], main);
  for (const i of [0, 5]) prow.panel(prow.cell(1, i), 0.09);
  b.armor("pelvis", prow);
  b.armor("pelvis", slab([[1.5, -1.35], [1.92, -0.62], [1.94, 0.34], [1.6, 0.74], [1.55, 0.3], [1.55, -0.62]], 0.2, accent, { inset: 0.06 }), { bevel: 0.03 });
  const fr: V2[] = [[-0.5, 0.25], [0.7, 0.25], [0.95, -0.6], [0.72, -2.0], [0.1, -2.5], [-0.4, -1.7], [-0.55, -0.5]];
  b.sides("skirtF", () => {
    const p = slab(fr, 0.3, main, { inset: 0.1 });
    const f = p.pick([1, 0, 0]);
    const [, low] = p.cut(f, [0, -1.25, 0], [0, 1, 0.5]);
    p.panel(f, 0.12);
    if (low) p.panel(low, 0.1, 0.05, 0.03, second);
    return p.turn(0, -Math.PI / 2 + 0.25, 0).turn(0.12, 0, 0).move(0.2, 0, 0.08);
  });
  b.sides("skirtF", () => rod([-0.35, 0.2, 0], [0.8, 0.2, -0.1], 0.14, steel), {}, false);
  const sd: V2[] = [[-1.05, 0.4], [0.9, 0.4], [1.3, -0.5], [1.05, -1.7], [-0.1, -2.9], [-1.0, -2.0], [-1.35, -0.6]];
  b.sides("skirtS", () => {
    const p = slab(sd, 0.42, main, { inset: 0.14, shoulder: 0.14 });
    const f = p.pick([1, 0, 0]);
    const [, low] = p.cut(f, [0, -0.9, 0], [0, 1, 0.5]);
    p.panel(f, 0.13);
    if (low) p.recess(low, 0.2, 0.08, second);
    p.panel(p.pick([-1, 0, 0]), 0.2, 0.08, 0.03, frame);
    p.seam([0, -2.1, 0], [0, 1, 0.5], 0.12, accent, (n) => Math.abs(n[0]) < 0.9);
    return p.turn(0, 0, 0.16).move(0.24, 0, 0);
  });
  b.sides("skirtS", () => rod([0, 0.1, -0.6], [0, 0.1, 0.6], 0.2, steel), {}, false);
  b.sides("skirtS", () => bolts([[0.52, 0.12, -0.7], [0.52, 0.12, 0.55]], 0.1, "x", brass), { bevel: 0.01 }, false);
  const bk = slab([[-1.2, 0.3], [1.2, 0.3], [1.5, -0.7], [1.0, -1.7], [0.3, -2.2], [-0.3, -2.2], [-1.0, -1.7], [-1.5, -0.7]], 0.4, main, { axis: "z", inset: 0.14, shoulder: 0.14 });
  const bf = bk.pick([0, 0, -1]);
  const [r1, r2] = bk.cut(bf, [0, 0, 0], [1, 0, 0]);
  for (const f of [r1, r2]) if (f) bk.vent(f, [0, 1, 0.0], 4, 0.12, trim, deep);
  b.armor("skirtB", bk.turn(-0.22, 0, 0).move(0, 0, -0.2));
}

function body(b: Builder): void {
  b.frame("waist", bellows(0.95, 1.1, 5, 0.82).move(0, -0.05, 0));
  b.sides("waist", () => piston([0.75, -0.1, 0.45], [1.0, 1.1, 0.55], 0.13), {}, false);
  b.sides("waist", () => piston([0.7, -0.1, -0.55], [0.9, 1.1, -0.65], 0.13), {}, false);
  const band = (y: number, w: number, z: number): Poly => loft([
    sym(y, [[0, z], [w * 0.62, z * 0.8], [w, z * 0.3], [w * 0.9, z * 0.18], [w * 0.55, z * 0.55], [0, z * 0.68]]),
    sym(y + 0.42, [[0, z * 1.14], [w * 0.68, z * 0.88], [w * 1.08, z * 0.34], [w * 0.98, z * 0.22], [w * 0.58, z * 0.58], [0, z * 0.7]]),
  ], second);
  b.armor("waist", band(0, 1.12, 1.24), { bevel: 0.03 });
  b.armor("waist", band(0.42, 1.12, 1.24), { bevel: 0.03 });
  const c = loft([
    sym(-0.2, [[0, 1.5], [0.6, 1.05], [1.05, 0.5], [1.05, -0.6], [0.6, -0.95], [0, -1]]),
    sym(0.6, [[0, 2.5], [1.05, 1.4], [1.72, 0.7], [1.75, -0.85], [1.05, -1.25], [0, -1.3]]),
    sym(1.35, [[0, 3.0], [1.35, 1.6], [2.1, 0.78], [2.1, -0.95], [1.3, -1.4], [0, -1.46]]),
    sym(2.25, [[0, 2.55], [1.45, 1.42], [2.1, 0.7], [2.15, -1.0], [1.4, -1.5], [0, -1.56]]),
    sym(2.72, [[0, 1.7], [1.2, 1.05], [1.75, 0.5], [1.85, -1.0], [1.25, -1.42], [0, -1.5]]),
    sym(2.95, [[0, 1.2], [0.8, 0.75], [1.3, 0.32], [1.45, -0.95], [0.95, -1.28], [0, -1.34]]),
  ], main);
  for (const i of [2, 7]) {
    c.recess(c.cell(2, i), 0.14, 0.22, deep);
    c.panel(c.cell(1, i), 0.13);
  }
  for (const i of [0, 9]) {
    c.panel(c.cell(2, i), 0.17, 0.06);
    c.vent(c.cell(1, i), [0, 1, 0], 4, 0.12, trim, deep);
    c.cell(4, i).mat = second;
  }
  for (const i of [1, 8]) {
    c.panel(c.cell(3, i), 0.1);
    c.plateau(c.cell(1, i), 0.12, 0.05);
  }
  for (const i of [3, 6]) c.panel(c.cell(2, i), 0.12);
  c.seam([0, 2.44, 0], [0, 1, 0.16]);
  c.seam([0, 0.42, 0], [0, 1, 0.1], 0.1, accent, (n) => n[2] > -0.6);
  b.armor("chest", hollow(c, 0.18, 0.22));
  b.armor("chest", slab([[1.42, -0.2], [2.42, 0.56], [3.0, 1.35], [2.55, 2.28], [1.66, 2.78], [1.9, 2.98], [2.98, 2.42], [3.4, 1.36], [2.72, 0.36], [1.62, -0.42]], 0.3, accent, { inset: 0.09, shoulder: 0.09 }), { bevel: 0.03 });
  b.sides("chest", () => {
    const p = slab([[-1.35, 2.5], [0.6, 2.35], [1.5, 2.62], [1.2, 3.1], [0.3, 3.5], [-1.1, 3.45], [-1.55, 3.0]], 0.28, main, { inset: 0.09 });
    p.seam([0, 2.92, 0], [0, 1, 0.05], 0.09, accent);
    p.seam([0, 0, -0.3], [0, 0.2, 1]);
    return p.turn(0, -0.3, -0.34).move(0.1, 0.42, 0);
  });
  b.sides("chest", () => disc(0.72, 0.66, frame).move(2.2, 1.95, -0.1), {}, false);
  b.sides("chest", () => rod([1.5, 1.95, -0.1], [3.1, 1.95, -0.1], 0.4, steel, 18), {}, false);
  b.sides("chest", () => hose([[0.5, 2.75, 1.0], [0.72, 3.2, 0.7], [0.72, 3.2, 0.0], [0.5, 2.9, -0.6]], 0.09, 14, rubber), { bevel: 0.01 }, false);
}

function face(b: Builder): void {
  b.frame("neck", lathe([[0.5, -0.4], [0.5, -0.05], [0.4, 0], [0.4, 0.2], [0.46, 0.25], [0.46, 0.5]], 20, frame, "y").turn(0.35, 0, 0));
  b.frame("head", hull([{ y: -0.2, w: 0.8, d: 0.9, c: 0.2 }, { y: 0.4, w: 1.05, d: 1.15, c: 0.24 }, { y: 0.8, w: 0.95, d: 1.05, c: 0.24 }], deep));
  b.sides("head", () => slab([[-0.36, -0.05], [0.38, -0.05], [0.42, 0.1], [-0.36, 0.19]], 0.12, eye, { inset: 0.02 }).turn(0, 0.95 - Math.PI / 2, 0).move(0.42, 0.02, 0.6), { bevel: 0.01 }, false);
  const mask = loft([
    sym(-0.62, [[0, 1.0], [0.14, 0.8], [0.2, 0.2], [0, 0.1]]),
    sym(-0.36, [[0, 1.34], [0.34, 0.82], [0.48, 0.1], [0, 0]]),
    sym(-0.06, [[0, 1.2], [0.4, 0.72], [0.58, 0.05], [0, 0]]),
  ], second);
  mask.seam([0, -0.26, 0], [0, 1, 0.15], 0.028);
  b.armor("head", mask, { bevel: 0.03 });
  const helm = loft([
    sym(0.38, [[0, 1.42], [0.42, 0.84], [0.66, 0.1], [0.68, -0.55], [0.4, -0.9], [0, -0.96]], -0.16),
    sym(0.6, [[0, 1.72], [0.5, 0.9], [0.76, 0.1], [0.8, -0.64], [0.48, -1.1], [0, -1.2]], -0.18),
    sym(0.95, [[0, 1.0], [0.4, 0.62], [0.62, 0], [0.68, -0.7], [0.42, -1.14], [0, -1.28]], -0.1),
    sym(1.18, [[0, 0.4], [0.2, 0.24], [0.34, -0.1], [0.4, -0.68], [0.26, -0.98], [0, -1.08]]),
  ], main);
  helm.seam([0, 0, -0.3], [0, 0.2, 1], 0.028);
  helm.seam([0, 0.62, 0], [0, 1, 0.18], 0.06, accent, (n) => n[2] > -0.4);
  b.armor("head", hollow(helm, 0.1, 0.05, ["cap0"]), { bevel: 0.03 });
  b.sides("head", () => {
    const p = slab([[0.75, 0.1], [0.6, 0.6], [-0.3, 1.1], [-2.4, 1.7], [-3.7, 1.95], [-2.1, 1.0], [-0.7, 0.16], [0.1, -0.14]], 0.24, accent, { inset: 0.07 });
    p.seam([0, 0, -0.8], [0, 0.4, 1], 0.03);
    p.seam([0, 0, -1.5], [0, 0.4, 1], 0.03);
    return p.turn(0, -0.22, 0).turn(0, 0, -0.1).move(0.72, 0.12, 0.05);
  }, { bevel: 0.025 });
  b.sides("head", () => slab([[-0.7, -0.35], [0.1, -0.55], [0.62, -0.3], [0.4, 0.3], [-0.72, 0.4]], 0.16, main, { inset: 0.05 }).turn(0, 0.1, 0.14).move(0.6, 0, 0), { bevel: 0.025 });
  b.armor("head", slab([[1.3, 0.62], [0.7, 1.1], [-0.4, 1.34], [-1.5, 1.2], [-1.3, 0.8]], 0.2, second, { inset: 0.07 }), { bevel: 0.025 });
}

function engines(b: Builder): void {
  b.armor("chest", hull([{ y: 0.4, w: 1.3, d: 0.8, z: -1.6, c: 0.16 }, { y: 1.4, w: 1.6, d: 1.0, z: -1.7, c: 0.18 }, { y: 2.7, w: 1.4, d: 0.9, z: -1.65, c: 0.18 }], second));
  b.sides("chest", () => {
    const p = keel([
      { y: -0.35, w: 1.15, d: 1.25, x: 1.3, z: -2.2, c: 0.26, b: 0.05 },
      { y: 0.5, w: 1.6, d: 1.65, x: 1.36, z: -2.3, c: 0.34, b: 0.12 },
      { y: 2.1, w: 1.7, d: 1.8, x: 1.42, z: -2.3, c: 0.36, b: 0.16 },
      { y: 3.0, w: 1.3, d: 1.35, x: 1.42, z: -2.1, c: 0.3, b: 0.1, tilt: 0.15 },
    ], main);
    for (const i of [4, 5]) p.panel(p.cell(1, i), 0.13);
    p.vent(p.cell(1, 7), [0, 1, 0], 6, 0.14, trim, deep);
    p.panel(p.pick([0, 1, 0], "cap1"), 0.18, 0.05, 0.03, second);
    p.seam([0, 0.42, 0], [0, 1, 0], 0.1, accent);
    p.seam([0, 2.2, 0], [0, 1, 0.15]);
    return hollow(p, 0.14, 0.2, ["cap0"]);
  });
  b.sides("chest", () => bell(0.58, 1.05, frame, 24).turn(0.28, 0, 0.0).move(1.3, -0.15, -2.2), {}, false);
  b.nozzle("chest", [1.3, -1.1, -2.5], [0, -0.96, -0.28], 0.55, "back");
  b.nozzle("chest", [-1.3, -1.1, -2.5], [0, -0.96, -0.28], 0.55, "back");
  const stern = loft([
    sym(-0.9, [[0, -2.9], [0.3, -2.86], [0.42, -2.5], [0, -2.4]]),
    sym(0.2, [[0, -3.45], [0.62, -3.32], [0.86, -2.6], [0, -2.4]]),
    sym(1.6, [[0, -3.86], [1.1, -3.62], [1.5, -2.7], [0, -2.4]]),
    sym(2.9, [[0, -3.9], [1.5, -3.6], [2.0, -2.6], [0, -2.3]]),
    sym(3.7, [[0, -3.6], [1.62, -3.3], [2.16, -2.3], [0, -2.0]]),
    sym(4.0, [[0, -3.2], [1.3, -3.0], [1.7, -2.3], [0, -2.1]]),
  ], main);
  for (const i of [0, 5]) {
    stern.panel(stern.cell(2, i), 0.2, 0.07, 0.06, second);
    stern.panel(stern.cell(1, i), 0.16, 0.06, 0.06);
  }
  stern.seam([0, 3.1, 0], [0, 1, 0], 0.2, accent);
  stern.seam([0, 2.6, 0], [0, 1, 0], 0.07, mark);
  b.armor("chest", stern, { bevel: 0.05 });
  b.armor("chest", slab([[-1.9, 3.9], [-2.5, 4.7], [-3.7, 4.5], [-4.25, 3.4], [-4.25, 1.4], [-3.7, -0.4], [-3.2, -2.4], [-2.7, -2.6], [-2.6, -0.6], [-3.3, 1.2], [-3.5, 3.2]], 0.42, accent, { inset: 0.13, shoulder: 0.12 }), { bevel: 0.035 });
  b.sides("chest", () => {
    const p = slab([[-3.1, 2.7], [-2.6, 3.1], [-3.4, 4.0], [-4.5, 4.35], [-4.1, 3.3]], 0.2, accent, { inset: 0.06 });
    return p.turn(0, 0.25, 0).move(2.1, 0.2, 1.1);
  }, { bevel: 0.025 });
}

function arms(b: Builder): void {
  const guard = loft([
    at(0.1, [[-1.0, -0.6], [0.9, -0.55], [1.2, 0.15], [0.7, 0.9], [-0.8, 0.95], [-1.25, 0.2]]),
    at(1.05, [[-1.12, -1.05], [1.0, -1.0], [1.42, 0.05], [0.86, 1.06], [-0.95, 1.12], [-1.5, 0.15]]),
    at(1.85, [[-0.95, -1.15], [0.82, -1.1], [1.16, -0.05], [0.66, 0.9], [-0.86, 0.95], [-1.3, 0.05]]),
    at(2.2, [[-0.6, -0.9], [0.5, -0.85], [0.72, -0.1], [0.36, 0.62], [-0.6, 0.66], [-0.85, 0]]),
  ], main);
  for (const k of [0, 1]) guard.recess(guard.cell(k, 0), 0.1, 0.5, deep);
  guard.panel(guard.pick([1, 0, 0], "cap1"), 0.14, 0.05, 0.03, accent);
  guard.seam([1.45, 0, 0], [1, 0, 0]);
  guard.seam([0.55, 0, 0], [1, 0, 0]);
  guard.seam([0, -0.62, 0], [0.1, 1, 0], 0.12, accent, (n) => Math.abs(n[2]) > 0.4 || n[0] > 0.8);
  guard.panel(guard.cell(1, 1), 0.14);
  b.armor("pauldronR", guard.mirror(), { bevel: 0.04 });
  b.frame("pauldronL", lathe([[0.5, 0.0], [0.86, 0.08], [0.92, 0.2], [0.92, 0.52], [0.8, 0.62], [0.66, 0.66], [0.66, 1.0], [0.46, 1.08]], 24, frame, "x"));
  b.frame("pauldronL", lathe([[0.68, 0.7], [0.76, 0.74], [0.76, 0.9], [0.68, 0.94]], 24, brass, "x"), { bevel: 0.012 });
  for (const z of [-1.02, 1.02]) {
    const fork = loft([
      at(0.16, [[z - 0.17, -0.42], [z + 0.17, -0.42], [z + 0.17, 0.42], [z - 0.17, 0.42]]),
      at(0.8, [[z - 0.19, -0.5], [z + 0.19, -0.5], [z + 0.19, 0.66], [z - 0.19, 0.66]]),
      at(1.42, [[z - 0.15, 0.1], [z + 0.15, 0.1], [z + 0.15, 0.86], [z - 0.15, 0.86]]),
    ], main);
    fork.panel(fork.pick([0, 0, Math.sign(z)]), 0.1, 0.04, 0.03, trim);
    b.armor("pauldronL", fork, { bevel: 0.035 });
    b.frame("pauldronL", merge(rod([0.42, 0.05, z * 1.2], [0.42, 0.05, z * 0.74], 0.2, steel, 14), rod([1.24, 0.5, z * 1.22], [1.24, 0.5, z * 0.74], 0.17, brass, 14)), { bevel: 0.012 });
    b.frame("pauldronL", piston([0.5, -0.78, z * 0.46], [1.5, -1.5, z * 0.7], 0.15));
  }
  b.armor("pauldronL", plate([[-0.95, 0], [0.95, 0], [0.72, 0.72], [-0.72, 0.72]], 0.2, { mat: main, panel: 0.12 }).turn(0, 0, 0.9).move(0.42, 0.86, 0), { bevel: 0.035 });
  b.armor("pauldronR", plate([[-0.85, 0], [0.75, 0], [0.95, -0.5], [0.4, -1.25], [-0.55, -1.25], [-1.0, -0.5]], 0.2, { panel: 0.12 }).turn(0, 0, 0.14).move(1.95, -0.95, -0.1).mirror());
  const ball = (): Poly => lathe([[0.2, -0.62], [0.58, -0.5], [0.74, -0.2], [0.76, 0.1], [0.6, 0.46], [0.3, 0.64]], 22, frame, "x");
  b.sides("shoulder", ball, {}, false);
  b.sides("shoulder", () => hull([{ y: -2.4, w: 0.8, d: 0.9, x: 0.12, c: 0.2 }, { y: -1.4, w: 0.92, d: 1.0, x: 0.08, c: 0.22 }, { y: -0.3, w: 1.0, d: 1.0, c: 0.24 }], frame), {}, false);
  b.sides("shoulder", () => {
    const p = keel([
      { y: -1.85, w: 1.24, d: 1.26, x: 0.12, c: 0.26, k: 0.05 }, { y: -1.4, w: 1.42, d: 1.46, x: 0.11, c: 0.3, k: 0.08 }, { y: -0.98, w: 1.2, d: 1.24, x: 0.06, c: 0.28, k: 0.05 },
    ], trim);
    p.panel(p.cell(0, 7), 0.12);
    p.seam([0, -1.1, 0], [0, 1, 0], 0.08, accent);
    return hollow(p, 0.12, 0.16);
  });
  b.sides("shoulder", () => piston([0.1, -0.7, -0.62], [0.15, -2.2, -0.6], 0.11), {}, false);
  b.sides("elbow", () => disc(0.62, 1.2, frame), {}, false);
  b.sides("elbow", () => hull([{ y: -2.5, w: 0.7, d: 0.8, c: 0.16 }, { y: -0.4, w: 0.8, d: 0.95, c: 0.18 }, { y: 0.1, w: 0.6, d: 0.7, c: 0.16 }], frame), {}, false);
  b.sides("elbow", () => {
    const p = keel([
      { y: -2.45, w: 1.42, d: 1.5, c: 0.3, k: 0.08 }, { y: -2.05, w: 1.6, d: 1.7, x: 0.05, c: 0.34, k: 0.1 }, { y: -1.2, w: 2.0, d: 2.2, x: 0.12, z: -0.08, c: 0.44, k: 0.14 }, { y: -0.62, w: 1.75, d: 1.95, x: 0.1, z: -0.08, c: 0.4, k: 0.1, tilt: 0.14 },
    ], main);
    p.panel(p.cell(1, 7), 0.15);
    p.panel(p.cell(1, 2), 0.15);
    for (const i of [4, 5]) p.vent(p.cell(1, i), [0, 1, 0], 4, 0.12, trim, deep);
    p.seam([0, -2.02, 0], [0, 1, 0], 0.13, accent);
    p.seam([0, -0.95, 0], [0, 1, 0.15]);
    return hollow(p, 0.13, 0.22);
  });
  const plateR = slab([[-1.0, 0.5], [-0.1, 0.72], [0.62, 0.4], [0.95, -0.7], [0.5, -2.1], [0, -2.5], [-0.7, -1.9], [-1.2, -0.6]], 0.3, second, { inset: 0.12 });
  plateR.panel(plateR.pick([1, 0, 0]), 0.18, 0.05, 0.03, main);
  b.armor("elbowR", plateR.turn(0, 0, -0.04).move(1.12, -0.2, -0.05).mirror());
  b.frame("elbowR", bolts([[-1.3, 0.1, -0.1], [-1.3, -2.0, -0.1]], 0.12, "x", brass), { bevel: 0.01 });
  b.sides("wrist", () => lathe([[0.36, -0.14], [0.42, -0.06], [0.42, 0.14], [0.34, 0.2]], 18, steel, "y"), {}, false);
  b.sides("wrist", () => palm({ size: 1.24, knuckle: main }), { bevel: 0.028 }, false);
  b.sides("wrist", () => thumb({ size: 1.24 }), { bevel: 0.022 }, false);
  b.sides("wrist", () => merge(lathe([[0.3, 0], [0.34, 0.05], [0.34, 0.16], [0.24, 0.18], [0.2, 0.06]], 20, brass, "x"), lathe([[0.02, 0.08], [0.2, 0.09]], 16, eye, "x")).mirror().move(-0.34, -0.6, 0), { bevel: 0.01 }, false);
  b.sides("fingers", () => fingerRow(0.7, true, { size: 1.24, knuckle: second }), { bevel: 0.02 }, false);
  b.sides("tips", () => fingerRow(0.56, false, { size: 1.24 }), { bevel: 0.02 }, false);
  b.muzzles.palm = { bone: "wristL", at: [-0.75, -0.75, 0] };
  b.muzzles.palmR = { bone: "wristR", at: [0.75, -0.75, 0] };
}

function bow(b: Builder): void {
  b.frame("bow", merge(rod([-0.5, 0, 0.3], [0.5, 0, 0.3], 0.26, steel, 16), rod([-0.5, -0.5, -0.5], [0.5, -0.5, -0.5], 0.2, steel, 16), hull([{ y: -1.0, w: 0.4, d: 1.5, x: 0.35, c: 0.1 }, { y: 0.5, w: 0.4, d: 1.6, x: 0.35, c: 0.1 }], frame)));
  const s = loft([
    at(0.78, [[-1.5, -2.6], [-0.2, -5.6], [0.9, -3.0], [2.4, -0.4], [2.2, 1.6], [0.6, 3.0], [-1.0, 3.1], [-1.9, 1.0]]),
    at(1.2, [[-1.7, -2.6], [-0.3, -5.9], [1.2, -3.1], [3.1, -0.4], [2.8, 1.8], [0.8, 3.5], [-1.2, 3.5], [-2.2, 1.1]]),
    at(1.55, [[-1.35, -2.2], [-0.15, -4.9], [0.95, -2.6], [2.5, -0.3], [2.2, 1.5], [0.6, 2.85], [-0.95, 2.85], [-1.75, 0.9]]),
    at(2.05, [[-0.6, -1.3], [0.05, -2.9], [0.5, -1.5], [1.35, -0.15], [1.2, 0.9], [0.3, 1.7], [-0.45, 1.7], [-0.85, 0.5]]),
  ], main);
  s.panel(s.pick([1, 0, 0], "cap1"), 0.18, 0.06, 0.03, second);
  s.panel(s.pick([-1, 0, 0], "cap0"), 0.24, 0.12, 0.03, frame);
  for (const i of [2, 4]) s.panel(s.cell(2, i), 0.18, 0.06);
  s.panel(s.cell(2, 6), 0.18, 0.06);
  s.seam([1.24, 0, 0], [1, 0, 0], 0.035);
  s.seam([0, -1.5, 0], [0, 1, 0.45], 0.16, accent, (n) => n[0] > -0.5);
  s.seam([0, -1.95, 0], [0, 1, 0.45], 0.07, mark, (n) => n[0] > -0.5);
  s.seam([0, 1.55, 0], [0, 1, -0.2], 0.035);
  b.armor("bow", s, { bevel: 0.055 });
  const rim: V2[] = [[2.45, -0.5], [3.2, -0.42], [2.95, 1.9], [0.95, 3.75], [0.55, 3.45], [2.4, 1.6]];
  b.armor("bow", slab(rim, 0.34, accent, { inset: 0.1 }).move(0.98, 0, 0.18), { bevel: 0.03 });
  b.armor("bow", slab([[1.25, -3.3], [3.35, -0.55], [3.0, -0.45], [0.95, -3.2]], 0.3, accent, { inset: 0.09 }).move(0.98, 0, 0.12), { bevel: 0.03 });
  b.frame("bow", bolts([[2.02, 1.3, 0.2], [2.02, -0.9, 0.35], [2.02, 0.2, -0.55]], 0.14, "x", brass), { bevel: 0.012 });
}

function legs(b: Builder): void {
  b.sides("hip", () => lathe([[0.2, -0.56], [0.58, -0.46], [0.76, -0.14], [0.76, 0.18], [0.58, 0.46], [0.2, 0.56]], 20, frame, "x"), {}, false);
  b.sides("hip", () => hull([{ y: -3.3, w: 0.9, d: 1.0, x: 0.08, z: 0.06, c: 0.2 }, { y: -2.0, w: 1.15, d: 1.25, x: 0.05, z: 0.05, c: 0.26 }, { y: -0.3, w: 1.15, d: 1.2, c: 0.26 }], frame), {}, false);
  b.sides("hip", () => {
    const p = keel([
      { y: -2.7, w: 1.46, d: 1.5, x: 0.1, z: 0.12, c: 0.32, k: 0.1, tilt: -0.24 },
      { y: -2.15, w: 1.74, d: 1.85, x: 0.12, z: 0.14, c: 0.38, k: 0.14, tilt: -0.1 },
      { y: -1.15, w: 2.0, d: 2.15, x: 0.12, z: 0.16, c: 0.45, k: 0.18 },
      { y: -0.5, w: 1.75, d: 1.9, x: 0.08, z: 0.1, c: 0.4, k: 0.12, tilt: 0.14 },
    ], trim);
    p.panel(p.cell(1, 7), 0.17);
    for (const i of [4, 5]) p.panel(p.cell(1, i), 0.12, 0.05, 0.05, second);
    p.seam([0, -2.2, 0], [0, 1, 0.1], 0.12, accent, (n) => n[2] > -0.7);
    p.seam([0, -0.9, 0], [0, 1, 0.2]);
    p.wedge(-3.45, -1, 0.5, 0.12).wedge(0, 1, 1, 0.4);
    return hollow(p, 0.15, 0.24);
  });
  b.sides("knee", () => disc(0.68, 1.3, frame), {}, false);
  b.sides("knee", () => hull([{ y: -3.4, w: 0.85, d: 0.95, z: -0.1, c: 0.2 }, { y: -1.4, w: 1.1, d: 1.3, z: -0.1, c: 0.26 }, { y: 0.1, w: 0.85, d: 0.9, c: 0.2 }], frame), {}, false);
  b.sides("knee", () => {
    const p = loft([
      sym(-0.8, [[0, 1.4], [0.24, 1.22], [0.34, 0.8], [0, 0.7]]),
      sym(-0.05, [[0, 1.86], [0.58, 1.26], [0.72, 0.78], [0, 0.7]]),
      sym(0.5, [[0, 1.66], [0.56, 1.18], [0.7, 0.8], [0, 0.7]]),
      sym(1.0, [[0, 1.16], [0.34, 1.0], [0.42, 0.84], [0, 0.8]]),
    ], accent);
    for (const i of [0, 5]) p.panel(p.cell(1, i), 0.11, 0.05, 0.03, second);
    return p;
  });
  b.sides("knee", () => {
    const p = keel([
      { y: -3.4, w: 1.42, d: 1.5, c: 0.3, k: 0.12, tilt: 0.1 },
      { y: -2.9, w: 1.46, d: 1.6, c: 0.32, k: 0.16 },
      { y: -2.0, w: 1.72, d: 2.1, x: 0.05, z: -0.18, c: 0.4, cb: 0.46, k: 0.24 },
      { y: -1.2, w: 1.96, d: 2.5, x: 0.08, z: -0.34, c: 0.46, cb: 0.56, k: 0.26 },
      { y: -0.55, w: 1.84, d: 2.2, x: 0.08, z: -0.34, c: 0.44, cb: 0.52, k: 0.14 },
      { y: -0.3, w: 1.5, d: 1.7, x: 0.06, z: -0.3, c: 0.38, cb: 0.44, k: 0.08, tilt: 0.2 },
    ], main);
    p.panel(p.cell(2, 7), 0.17, 0.06);
    p.panel(p.cell(2, 2), 0.17, 0.06);
    for (const i of [4, 5]) p.vent(p.cell(2, i), [0, 1, 0], 4, 0.14, trim, deep);
    for (let i = 0; i < 10; i++) p.cell(0, i).mat = second;
    p.seam([0, -2.62, 0], [0, 1, 0.24], 0.13, accent, (n) => n[2] > -0.7);
    p.seam([0, 0, -0.62], [0, 0.1, 1], 0.03, undefined, (n) => Math.abs(n[0]) > 0.8);
    p.wedge(0, -1, 0.62, 0.2);
    return hollow(p, 0.14, 0.22);
  });
  b.sides("knee", () => merge(bell(0.3, 0.5, frame, 16).move(-0.32, 0, 0), bell(0.3, 0.5, frame, 16).move(0.36, 0, 0)).turn(0.5, 0, 0).move(0, -2.3, -1.05), {}, false);
  b.nozzle("knee", [0, -2.8, -1.35], [0, -0.88, -0.48], 0.34, "leg");
  b.sides("ankle", () => lathe([[0.2, -0.66], [0.44, -0.6], [0.5, -0.1], [0.5, 0.1], [0.44, 0.6], [0.2, 0.66]], 18, frame, "x"), {}, false);
  b.sides("ankle", () => hull([{ y: -0.8, w: 0.95, d: 1.5, c: 0.2 }, { y: -0.1, w: 0.8, d: 0.9, c: 0.2 }], frame), {}, false);
  b.sides("ankle", () => {
    const p = slab([[-0.8, -0.2], [-0.35, 0.42], [0.55, 0.5], [1.05, 0.05], [1.12, -0.5], [-0.8, -0.5]], 1.72, main, { inset: 0.34, shoulder: 0.3 });
    p.panel(p.pick([0, 1, 0]), 0.1, 0.05, 0.05, deep);
    for (const d of [1, -1]) p.panel(p.pick([d, 0, 0]), 0.1);
    return p;
  });
  b.sides("ankle", () => {
    const p = slab([[-1.5, -1.42], [1.02, -1.42], [1.06, -0.8], [0.95, -0.42], [-0.8, -0.42], [-1.35, -0.7], [-1.6, -1.1]], 1.6, second, { inset: 0.26, shoulder: 0.22 });
    for (const d of [1, -1]) p.panel(p.pick([d, 0, 0]), 0.14);
    p.seam([0, -1.16, 0], [0, 1, 0], 0.09, accent);
    return p;
  });
  b.sides("ankle", () => slab([[-1.9, -1.46], [-0.9, -1.46], [-1.05, -0.8], [-1.55, -0.45], [-1.85, -0.9]], 0.6, accent, { inset: 0.16 }));
  b.sides("ankle", () => slab([[-1.4, -1.5], [0.98, -1.5], [0.98, -1.36], [-1.4, -1.36]], 1.36, rubber, { inset: 0.02, shoulder: 0.05 }), {}, false);
  for (const sx of [-1, 0, 1]) {
    b.sides("toe", () => {
      const l = sx === 0 ? 1.62 : 1.3;
      const p = loft([
        [[-0.27, -0.62, -0.1], [0.27, -0.62, -0.1], [0.24, -0.62, 0.7], [0.08, -0.62, l], [-0.08, -0.62, l], [-0.24, -0.62, 0.7]],
        [[-0.27, -0.2, -0.1], [0.27, -0.2, -0.1], [0.25, -0.26, 0.7], [0.08, -0.46, l + 0.06], [-0.08, -0.46, l + 0.06], [-0.25, -0.26, 0.7]],
        [[-0.18, 0.4, -0.1], [0.18, 0.4, -0.1], [0.14, 0.16, 0.6], [0.04, -0.3, l - 0.12], [-0.04, -0.3, l - 0.12], [-0.14, 0.16, 0.6]],
      ], sx === 0 ? main : second);
      p.seam([0, 0, 0.86], [0, 0.3, 1], 0.1, accent);
      return p.turn(0, sx * 0.1, 0).move(sx * 0.54, 0, 0);
    }, { bevel: 0.035 });
  }
}

export function keelSword(): Poly[] {
  const back: V2[] = [[1.3, 1.05], [2.4, 1.2], [9.8, 0.72], [12.6, -0.85], [12.0, -1.1], [10.2, -1.18], [2.6, -1.3], [1.7, -0.95], [1.2, -0.4]];
  const body = slab(back, 0.5, gun, { inset: 0.22, shoulder: 0.16 });
  for (const d of [1, -1]) {
    const f = body.pick([d, 0, 0]);
    const parts = body.strips(f, [0, 0.12, 1], 5);
    parts.forEach((q, i) => {
      if (i === 0) body.panel(q, 0.12, 0.05, 0.03, main);
      else if (i < 4) body.recess(q, 0.26, 0.12, second);
      else body.panel(q, 0.14, 0.04);
    });
  }
  const lip = loft([
    [[-0.3, -0.42, 2.2], [0.3, -0.42, 2.2], [0.03, -1.8, 2.5], [-0.03, -1.8, 2.5]],
    [[-0.31, -0.44, 6], [0.31, -0.44, 6], [0.03, -1.86, 6], [-0.03, -1.86, 6]],
    [[-0.3, -0.42, 9.8], [0.3, -0.42, 9.8], [0.03, -1.78, 10.2], [-0.03, -1.78, 10.2]],
    [[-0.16, -0.62, 12.1], [0.16, -0.62, 12.1], [0.02, -1.0, 13.0], [-0.02, -1.0, 13.0]],
  ], edge);
  const spine = slab([[1.1, 0.95], [2.4, 1.05], [7.2, 0.82], [7.4, 1.0], [2.6, 1.42], [1.4, 1.4]], 0.62, accent, { inset: 0.16, shoulder: 0.14 });
  const guard = slab([[0.72, -1.25], [1.15, -1.5], [1.6, -0.9], [1.55, 1.1], [1.2, 1.75], [0.82, 1.3], [0.9, 0.2]], 0.8, main, { inset: 0.24, shoulder: 0.22 });
  for (const d of [1, -1]) guard.panel(guard.pick([d, 0, 0]), 0.12, 0.05, 0.03, accent);
  const grip = merge(
    lathe([[0.2, -1.7], [0.25, -1.64], [0.25, 0.8]], 16, rubber, "z"),
    ...[-2.2, -1.6, -1.0, -0.4, 0.2].map((z) => lathe([[0.25, z - 0.08], [0.29, z - 0.04], [0.29, z + 0.04], [0.25, z + 0.08]], 16, brass, "z")),
  );
  const pommel = slab([[-2.3, -0.2], [-1.65, -0.38], [-1.5, 0], [-1.65, 0.38], [-2.2, 0.28]], 0.46, accent, { inset: 0.14 });
  return [body, lip, spine, guard, grip, pommel];
}

function sword(b: Builder): void {
  for (const p of keelSword()) b.armor("blade", p, { bevel: 0.03 });
  b.muzzles.blade = { bone: "blade", at: [0, -0.4, 13] };
  b.muzzles.bladeRoot = { bone: "blade", at: [0, -0.4, 2] };
}
