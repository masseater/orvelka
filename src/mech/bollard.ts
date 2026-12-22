import { Builder, MAT, type MechModel, type Palette } from "./build.ts";
import { bell, bellows, bolts, disc, fingerRow, grille, hollow, hose, merge, palm, piston, rod, thumb } from "./kit.ts";
import { type Poly, type V2, hull, keel, lathe, loft, slab, sym } from "./poly.ts";

export const BOLLARD_PAINT: Palette = {
  [MAT.main]: { color: 0xc98b22, rough: 0.4, metal: 0.02 },
  [MAT.second]: { color: 0x4d4a46, rough: 0.9, metal: 0.05 },
  [MAT.accent]: { color: 0xe6e0d0, rough: 0.55, metal: 0 },
  [MAT.frame]: { color: 0x3c3a39, rough: 0.5, metal: 0.55 },
  [MAT.steel]: { color: 0x97938c, rough: 0.34, metal: 0.9 },
  [MAT.rubber]: { color: 0x1d1b1a, rough: 0.9, metal: 0 },
  [MAT.eye]: { color: 0x9fe8d2, rough: 0.2, metal: 0, glow: 1 },
  [MAT.heat]: { color: 0x2a2320, rough: 0.6, metal: 0.4, glow: 2 },
  [MAT.trim]: { color: 0x8a5a17, rough: 0.6, metal: 0.05 },
  [MAT.brass]: { color: 0xb48a4a, rough: 0.36, metal: 0.85 },
  [MAT.mark]: { color: 0xa52c2a, rough: 0.6, metal: 0 },
  [MAT.gun]: { color: 0x5d5a57, rough: 0.42, metal: 0.72 },
  [MAT.edge]: { color: 0xcfcabf, rough: 0.25, metal: 0.9 },
  [MAT.deep]: { color: 0x151312, rough: 0.85, metal: 0.2 },
};

const { main, second, accent, frame, steel, rubber, eye, trim, brass, mark, gun, deep } = MAT;

export function bollard(): MechModel {
  const b = new Builder("bollard", BOLLARD_PAINT, 41);
  b.joint("root", null, [0, 0, 0]);
  b.joint("pelvis", "root", [0, 7.3, 0]);
  b.joint("waist", "pelvis", [0, 0.8, 0]);
  b.joint("chest", "waist", [0, 0.9, 0]);
  b.joint("neck", "chest", [0, 2.7, 1.25]);
  b.joint("head", "neck", [0, 0.62, 0.1]);
  b.pair("pauldron", "chest", [3.2, 2.35, -0.05]);
  b.pair("shoulder", "chest", [4.1, 1.7, -0.05]);
  b.pair("elbow", "shoulder", [0.25, -2.3, 0]);
  b.pair("wrist", "elbow", [0, -2.65, 0.02]);
  b.pair("fingers", "wrist", [-0.078, -1.17, 0]);
  b.pair("tips", "fingers", [0, -0.91, 0]);
  b.pair("cannon", "chest", [3.6, 6.05, -1.5]);
  b.pair("pack", "chest", [1.35, 3.1, -2.35]);
  b.pair("hip", "pelvis", [1.85, -0.45, 0]);
  b.pair("knee", "hip", [0.15, -2.55, 0.05]);
  b.pair("gaiter", "knee", [0, 0, 0]);
  b.pair("ankle", "knee", [0.1, -2.85, -0.05]);
  b.pair("toe", "ankle", [0, -0.85, 1.35]);
  b.pair("skirtF", "pelvis", [1.0, 0.35, 1.25]);
  b.pair("skirtS", "pelvis", [2.15, 0.3, 0]);
  b.joint("skirtB", "pelvis", [0, 0.35, -1.25]);
  hips(b);
  body(b);
  head(b);
  arms(b);
  battery(b);
  legs(b);
  return b.finish(16.2);
}

function fender(w: number, h: number, n: number): Poly {
  const base = hull([{ y: -h / 2, w: w + 0.24, d: 0.24, c: 0.06 }, { y: h / 2, w: w + 0.24, d: 0.24, c: 0.06 }], frame);
  const bars = Array.from({ length: n }, (_, i) => {
    const x = (i - (n - 1) / 2) * (w / n);
    return hull([{ y: -h / 2 + 0.08, w: (w / n) * 0.8, d: 0.5, x, z: 0.26, c: 0.1 }, { y: h / 2 - 0.08, w: (w / n) * 0.8, d: 0.5, x, z: 0.26, c: 0.1 }], rubber);
  });
  return merge(base, ...bars);
}

function hips(b: Builder): void {
  b.frame("pelvis", hull([{ y: -1.0, w: 1.7, d: 1.5, c: 0.32 }, { y: -0.3, w: 2.7, d: 2.0, c: 0.4 }, { y: 0.5, w: 2.9, d: 2.0, c: 0.4 }, { y: 0.85, w: 2.2, d: 1.6, c: 0.4 }], frame));
  b.sides("pelvis", () => disc(0.86, 0.5, frame).move(1.35, -0.45, 0), {}, false);
  b.frame("pelvis", rod([-2.2, -0.45, 0], [2.2, -0.45, 0], 0.48, steel, 18));
  const belt = loft([sym(0.3, [[0, 1.5], [1.0, 1.2], [1.5, 0.5], [1.6, -0.8], [1.2, -1.35], [0, -1.45]]), sym(0.78, [[0, 1.36], [0.95, 1.08], [1.4, 0.48], [1.5, -0.72], [1.05, -1.2], [0, -1.3]])], second);
  belt.seam([0, 0.62, 0], [0, 1, 0], 0.09, brass);
  b.armor("pelvis", hollow(belt, 0.1, 0.12, ["cap1"]));
  const prow = loft([
    sym(-1.5, [[0, 1.3], [0.34, 1.2], [0.4, 0.7], [0, 0.6]]),
    sym(-0.5, [[0, 1.85], [0.46, 1.5], [0.54, 0.7], [0, 0.6]]),
    sym(0.35, [[0, 1.95], [0.58, 1.6], [0.66, 0.7], [0, 0.6]]),
    sym(0.72, [[0, 1.65], [0.66, 1.4], [0.76, 0.7], [0, 0.6]]),
  ], main);
  for (const i of [0, 5]) prow.panel(prow.cell(1, i), 0.1);
  prow.seam([0, -0.85, 0], [0, 1, 0.1], 0.2, accent);
  b.armor("pelvis", prow);
  const fr: V2[] = [[-0.75, 0.25], [0.8, 0.25], [1.0, -0.5], [0.85, -1.7], [-0.6, -1.7], [-0.85, -0.5]];
  b.sides("skirtF", () => {
    const p = slab(fr, 0.42, main, { inset: 0.14, shoulder: 0.14 });
    const f = p.pick([1, 0, 0]);
    const [up, low] = p.cut(f, [0, -1.12, 0], [0, 1, 0]);
    p.panel(up!, 0.13);
    if (low) p.panel(low, 0.1, 0.05, 0.03, accent);
    return p.turn(0, -Math.PI / 2 + 0.22, 0).turn(0.14, 0, 0).move(0.15, 0, 0.12);
  });
  b.sides("skirtF", () => rod([-0.55, 0.2, 0], [0.75, 0.2, -0.1], 0.16, steel), {}, false);
  b.sides("skirtS", () => {
    const p = slab([[-1.35, 0.45], [1.25, 0.45], [1.6, -0.45], [1.25, -1.85], [-1.15, -1.95], [-1.65, -0.6]], 0.55, main, { inset: 0.18, shoulder: 0.18 });
    const f = p.pick([1, 0, 0]);
    const [up, low] = p.cut(f, [0, -1.15, 0], [0, 1, 0]);
    p.vent(up!, [0, 0, 1], 5, 0.12, trim, deep);
    if (low) p.panel(low, 0.1, 0.05, 0.03, accent);
    p.panel(p.pick([-1, 0, 0]), 0.22, 0.08, 0.03, frame);
    return p.turn(0, 0, 0.2).move(0.34, 0, 0);
  });
  b.sides("skirtS", () => rod([0, 0.1, -0.75], [0, 0.1, 0.75], 0.24, steel), {}, false);
  const bk = slab([[-1.5, 0.3], [1.5, 0.3], [1.85, -0.6], [1.3, -1.7], [-1.3, -1.7], [-1.85, -0.6]], 0.5, main, { axis: "z", inset: 0.16, shoulder: 0.16 });
  const cells = bk.cut(bk.pick([0, 0, -1]), [0, 0, 0], [1, 0, 0]);
  for (const f of cells) bk.panel(f, 0.13);
  b.armor("skirtB", bk.turn(-0.26, 0, 0).move(0, 0, -0.26));
  b.frame("skirtB", merge(bell(0.42, 0.6, frame, 18).move(-0.72, 0, 0), bell(0.42, 0.6, frame, 18).move(0.72, 0, 0)).turn(0.45, 0, 0).move(0, -1.2, -0.6), {});
  b.nozzle("skirtB", [0.72, -1.7, -0.95], [0, -0.85, -0.5], 0.42, "back");
  b.nozzle("skirtB", [-0.72, -1.7, -0.95], [0, -0.85, -0.5], 0.42, "back");
}

function body(b: Builder): void {
  b.frame("waist", bellows(1.45, 1.05, 4, 1.2).move(0, -0.08, 0));
  b.sides("waist", () => piston([1.15, -0.1, 0.8], [1.45, 0.95, 0.9], 0.17), {}, false);
  b.sides("waist", () => piston([1.1, -0.1, -0.8], [1.35, 0.95, -0.95], 0.17), {}, false);
  const c = loft([
    sym(-0.35, [[0, 1.75], [1.15, 1.45], [1.7, 0.7], [1.75, -0.9], [1.1, -1.4], [0, -1.5]]),
    sym(0.35, [[0, 2.35], [1.45, 2.05], [2.35, 0.95], [2.45, -1.1], [1.5, -1.7], [0, -1.8]]),
    sym(1.35, [[0, 2.75], [1.6, 2.45], [2.95, 1.15], [3.05, -1.25], [1.9, -1.95], [0, -2.05]]),
    sym(2.35, [[0, 2.05], [1.5, 1.85], [2.95, 0.95], [3.1, -1.25], [1.9, -1.95], [0, -2.05]]),
    sym(3.0, [[0, 0.95], [1.3, 0.85], [2.45, 0.4], [2.6, -1.15], [1.6, -1.75], [0, -1.85]]),
    sym(3.3, [[0, 0.4], [1.0, 0.34], [1.95, 0.05], [2.1, -1.0], [1.3, -1.5], [0, -1.6]]),
  ], main);
  for (const i of [0, 9]) {
    c.panel(c.cell(2, i), 0.16, 0.06);
    c.panel(c.cell(1, i), 0.14, 0.06, 0.03, second);
    c.cell(3, i).mat = second;
  }
  for (const i of [1, 8]) {
    c.vent(c.cell(2, i), [0, 1, 0], 5, 0.16, trim, deep);
    c.panel(c.cell(1, i), 0.15);
  }
  for (const i of [2, 7]) {
    c.recess(c.cell(2, i), 0.14, 0.24, deep);
    c.panel(c.cell(1, i), 0.14);
  }
  for (const i of [3, 6]) c.panel(c.cell(2, i), 0.15);
  c.seam([0, 0.12, 0], [0, 1, 0.06], 0.22, accent, (n) => n[2] > -0.8);
  c.seam([0, 1.3, 0], [0, 1, 0]);
  b.armor("chest", hollow(c, 0.2, 0.22, ["cap0"]), { bevel: 0.06 });
  b.armor("chest", slab([[-0.62, 0.55], [0.62, 0.55], [0.8, 1.2], [0.62, 1.95], [-0.62, 1.95], [-0.8, 1.2]], 0.6, second, { axis: "z", inset: 0.14, shoulder: 0.2 }).turn(-0.14, 0, 0).move(0, 0.12, 2.62));
  b.armor("chest", merge(lathe([[0.3, 2.4], [0.44, 2.46], [0.44, 3.0], [0.34, 3.08]], 20, brass, "z"), lathe([[0.02, 3.02], [0.32, 3.03]], 20, eye, "z")).turn(-0.14, 0, 0).move(0, 0.95, 0.12), { bevel: 0.02 });
  b.sides("chest", () => merge(
    hull([{ y: -0.3, w: 0.36, d: 0.5, c: 0.08 }, { y: 0.3, w: 0.36, d: 0.5, c: 0.08 }], second),
    lathe([[0.2, 0], [0.2, 0.5], [0.4, 0.62], [0.4, 0.86], [0.26, 0.96]], 16, steel, "z"),
  ).turn(-0.1, 0.36, 0).move(1.9, 0.72, 1.62), { bevel: 0.02 }, false);
  b.sides("chest", () => slab([[-1.35, 3.0], [1.35, 2.55], [1.75, 2.9], [1.45, 3.6], [0.2, 3.95], [-1.3, 3.85]], 0.42, main, { inset: 0.14 }).seam([0, 0, 0.45], [0, 0.1, 1]).turn(0, 0.1, -0.12).move(1.5, 0.12, 0.05));
  b.sides("chest", () => disc(0.98, 0.9, frame).move(2.95, 1.7, -0.05), {}, false);
  b.sides("chest", () => rod([1.8, 1.7, -0.05], [4.0, 1.7, -0.05], 0.55, steel, 20), {}, false);
  b.sides("chest", () => hose([[0.95, 3.0, 0.9], [1.3, 3.9, 0.5], [1.3, 3.8, -0.8], [1.0, 3.0, -1.6]], 0.13, 16, rubber), { bevel: 0.01 }, false);
}

function head(b: Builder): void {
  b.frame("neck", lathe([[0.95, -0.55], [0.95, -0.1], [0.8, 0], [0.8, 0.3]], 24, frame, "y"));
  b.frame("head", lathe([[0.72, 0], [0.82, 0.06], [0.82, 0.92], [0.7, 1]], 28, deep, "y"));
  b.frame("head", slab([[-0.56, 0.44], [0.56, 0.44], [0.5, 0.57], [-0.5, 0.57]], 0.12, eye, { axis: "z", inset: 0.03 }).move(0, 0, 0.8), { bevel: 0.01 });
  b.sides("head", () => slab([[-0.2, 0.46], [0.2, 0.44], [0.2, 0.56], [-0.2, 0.55]], 0.1, eye, { axis: "z", inset: 0.03 }).turn(0, 0.95, 0).move(0.72, 0, 0.42), { bevel: 0.01 }, false);
  const jaw = loft([
    sym(-0.2, [[0, 0.9], [0.54, 0.76], [0.8, 0.26], [0.8, -0.3], [0.44, -0.66], [0, -0.72]]),
    sym(0.16, [[0, 1.26], [0.78, 1.04], [1.12, 0.36], [1.12, -0.5], [0.62, -1.0], [0, -1.06]]),
    sym(0.36, [[0, 1.16], [0.72, 0.96], [1.04, 0.32], [1.04, -0.46], [0.58, -0.94], [0, -1.0]]),
  ], accent);
  for (const i of [0, 9]) jaw.vent(jaw.cell(0, i), [0, 0.2, 1], 2, 0.08, accent, deep);
  b.armor("head", jaw, { bevel: 0.035 });
  const cap = loft([
    sym(0.7, [[0, 1.0], [0.6, 0.86], [0.98, 0.3], [1.0, -0.6], [0.56, -1.06], [0, -1.12]]),
    sym(0.86, [[0, 1.86], [0.86, 1.42], [1.42, 0.4], [1.42, -0.72], [0.8, -1.32], [0, -1.4]]),
    sym(1.12, [[0, 1.72], [0.84, 1.34], [1.36, 0.36], [1.36, -0.76], [0.78, -1.34], [0, -1.42]]),
    sym(1.5, [[0, 0.72], [0.4, 0.6], [0.72, 0.1], [0.76, -0.7], [0.46, -1.04], [0, -1.1]]),
  ], main);
  cap.seam([0, 1.0, 0], [0, 1, 0], 0.1, accent, (n) => n[2] > -0.6);
  cap.seam([0, 0, -0.2], [0, 0.1, 1], 0.04);
  b.armor("head", cap, { bevel: 0.05 });
  b.armor("head", slab([[1.1, 1.22], [0.6, 1.62], [-1.0, 1.72], [-1.3, 1.36], [0.2, 1.4]], 0.5, mark, { inset: 0.14 }), { bevel: 0.03 });
  b.sides("head", () => merge(rod([1.1, 1.2, -0.62], [1.1, 2.7, -0.8], 0.05, steel, 8), lathe([[0.1, 1.1], [0.14, 1.14], [0.14, 1.5], [0.08, 1.56]], 10, frame, "y").move(1.1, 0, -0.62)), { bevel: 0.01 }, false);
}

function arms(b: Builder): void {
  b.sides("pauldron", (s) => {
    const p = loft([
      [[0.2, -0.95, -1.35], [0.2, -0.95, 1.3], [0.2, 0.3, 1.6], [0.2, 1.15, 1.0], [0.2, 1.15, -1.1], [0.2, 0.3, -1.65]],
      [[1.2, -1.5, -1.45], [1.2, -1.5, 1.4], [1.2, 0.2, 1.8], [1.2, 1.22, 1.1], [1.2, 1.22, -1.2], [1.2, 0.2, -1.85]],
      [[2.05, -1.65, -1.3], [2.05, -1.65, 1.25], [2.05, -0.1, 1.62], [2.05, 0.85, 1.0], [2.05, 0.85, -1.05], [2.05, -0.1, -1.68]],
      [[2.4, -1.35, -1.0], [2.4, -1.35, 0.95], [2.4, -0.2, 1.25], [2.4, 0.45, 0.75], [2.4, 0.45, -0.8], [2.4, -0.2, -1.3]],
    ], main);
    for (const k of [0, 1]) p.recess(p.cell(k, 0), 0.12, 0.6, deep);
    for (const i of [1, 5]) {
      p.panel(p.cell(1, i), 0.15);
      p.panel(p.cell(0, i), 0.13);
    }
    p.panel(p.cell(1, 3), 0.16);
    p.seam([0, -1.05, 0], [0, 1, 0], 0.26, accent, (n) => Math.abs(n[2]) > 0.5 || n[0] > 0.8);
    if (s > 0) p.seam([0, -0.62, 0], [0, 1, 0], 0.09, mark, (n) => n[0] > 0.8);
    return p;
  }, { bevel: 0.055 });
  b.sides("pauldron", () => bolts([[2.42, 0.1, 0.62], [2.42, 0.1, -0.7]], 0.15, "x", brass), { bevel: 0.012 }, false);
  b.sides("shoulder", () => lathe([[0.3, -0.75], [0.74, -0.6], [0.94, -0.2], [0.96, 0.15], [0.76, 0.56], [0.34, 0.78]], 22, frame, "x"), {}, false);
  b.sides("shoulder", () => hull([{ y: -2.2, w: 1.0, d: 1.15, x: 0.22, c: 0.24 }, { y: -1.2, w: 1.15, d: 1.25, x: 0.14, c: 0.26 }, { y: -0.2, w: 1.2, d: 1.2, c: 0.28 }], frame), {}, false);
  b.sides("shoulder", () => {
    const p = keel([{ y: -1.75, w: 1.55, d: 1.7, x: 0.2, c: 0.34, k: 0.06 }, { y: -1.2, w: 1.72, d: 1.9, x: 0.18, c: 0.38, k: 0.08 }, { y: -0.7, w: 1.5, d: 1.7, x: 0.12, c: 0.34, k: 0.06 }], second);
    p.panel(p.cell(0, 7), 0.13);
    return hollow(p, 0.14, 0.18);
  });
  b.sides("elbow", () => disc(0.8, 1.5, frame), {}, false);
  b.sides("elbow", () => hull([{ y: -2.55, w: 0.95, d: 1.05, c: 0.2 }, { y: -0.4, w: 1.1, d: 1.25, c: 0.22 }, { y: 0.1, w: 0.8, d: 0.95, c: 0.2 }], frame), {}, false);
  b.sides("elbow", () => {
    const p = keel([
      { y: -2.5, w: 1.8, d: 2.0, c: 0.38, k: 0.06 }, { y: -2.0, w: 2.15, d: 2.4, x: 0.06, c: 0.46, k: 0.1 }, { y: -1.1, w: 2.4, d: 2.7, x: 0.12, z: -0.05, c: 0.52, k: 0.12 }, { y: -0.55, w: 2.0, d: 2.25, x: 0.1, z: -0.05, c: 0.46, k: 0.08, tilt: 0.12 },
    ], main);
    p.panel(p.cell(1, 2), 0.16);
    for (const i of [0, 9]) p.panel(p.cell(1, i), 0.14);
    for (const i of [4, 5]) p.vent(p.cell(1, i), [0, 1, 0], 4, 0.14, trim, deep);
    p.seam([0, -2.18, 0], [0, 1, 0], 0.24, accent);
    p.seam([0, -0.86, 0], [0, 1, 0.12]);
    return hollow(p, 0.16, 0.24);
  }, { bevel: 0.055 });
  b.sides("elbow", () => fender(1.7, 1.8, 4).turn(0, Math.PI / 2, 0).turn(0, 0, 0.12).move(1.28, -1.42, -0.04));
  b.sides("wrist", () => lathe([[0.48, -0.16], [0.56, -0.06], [0.56, 0.16], [0.46, 0.24]], 18, steel, "y"), {}, false);
  b.sides("wrist", () => palm({ size: 1.3, knuckle: second }), { bevel: 0.03 }, false);
  b.sides("wrist", () => thumb({ size: 1.3 }), { bevel: 0.025 }, false);
  b.sides("fingers", () => fingerRow(0.7, true, { size: 1.3, knuckle: second }), { bevel: 0.022 }, false);
  b.sides("tips", () => fingerRow(0.56, false, { size: 1.3 }), { bevel: 0.022 }, false);
}

function battery(b: Builder): void {
  b.sides("chest", () => merge(
    hull([{ y: 2.6, w: 1.0, d: 1.3, x: 3.0, z: -0.7, c: 0.2 }, { y: 4.4, w: 1.0, d: 1.2, x: 3.4, z: -1.2, c: 0.22 }, { y: 5.8, w: 0.66, d: 1.0, x: 3.55, z: -1.5, c: 0.18 }], frame),
    piston([2.5, 2.9, -1.5], [3.3, 5.5, -2.0], 0.2),
  ), {}, false);
  b.sides("cannon", () => lathe([[0.4, -0.95], [0.66, -0.85], [0.66, 0.85], [0.4, 0.95]], 20, frame, "x"), {}, false);
  b.sides("cannon", () => {
    const p = loft([
      [-2.5, 0.62, 0.6], [-1.9, 0.98, 0.92], [0.4, 1.16, 1.06], [1.5, 1.02, 0.94], [2.1, 0.7, 0.66],
    ].map(([z, w, h]) => [[w! * 0.6, -h!, z!], [w!, -h! * 0.5, z!], [w!, h! * 0.6, z!], [w! * 0.62, h!, z!], [-w! * 0.62, h!, z!], [-w!, h! * 0.6, z!], [-w!, -h! * 0.5, z!], [-w! * 0.6, -h!, z!]]), main);
    p.panel(p.pick([1, 0, 0]), 0.16);
    p.panel(p.cell(1, 3), 0.16, 0.05, 0.03, second);
    p.panel(p.cell(2, 3), 0.12);
    p.vent(p.pick([0, 0, -1]), [0, 1, 0], 4, 0.14, trim, deep);
    p.seam([0, 0, 1.18], [0, 0, 1], 0.3, accent);
    p.seam([0, 0, -1.5], [0, 0, 1]);
    p.seam([0, 0, -0.1], [0, 0, 1]);
    return p.move(0.1, 0.42, -0.2);
  }, { bevel: 0.05 });
  const barrel = (): Poly => {
    const p = lathe([[0.42, 1.4], [0.42, 2.7], [0.5, 2.8], [0.5, 3.4], [0.31, 3.5], [0.29, 5.9], [0.44, 6.0], [0.48, 6.15], [0.48, 7.1], [0.42, 7.2], [0.25, 7.2], [0.25, 6.2]], 20, gun, "z");
    p.seam([0, 0, 6.4], [0, 0, 1], 0.12, deep);
    p.seam([0, 0, 6.8], [0, 0, 1], 0.12, deep);
    p.seam([0, 0, 3.1], [0, 0, 1], 0.2, accent);
    return p;
  };
  b.sides("cannon", () => merge(barrel().move(-0.36, 0.2, 0), barrel().move(0.56, 0.62, -0.5)), { bevel: 0.02 });
  b.sides("cannon", () => merge(rod([0.1, -0.2, 1.5], [0.1, -0.2, 4.4], 0.13, steel), hull([{ y: -0.2, w: 0.5, d: 0.5, x: 0.1, z: 4.3, c: 0.1 }, { y: 0.9, w: 1.2, d: 0.42, x: 0.1, z: 4.3, c: 0.1 }], frame)), {}, false);
  b.sides("cannon", () => hose([[-0.7, 0.2, -1.6], [-1.3, -0.4, -2.0], [-1.6, -1.6, -1.6]], 0.14, 14, rubber), { bevel: 0.01 }, false);
  b.muzzles.cannonL = { bone: "cannonL", at: [0.1, 0.4, 7.3] };
  b.muzzles.cannonR = { bone: "cannonR", at: [-0.1, 0.4, 7.3] };

  b.frame("chest", hull([{ y: 0.3, w: 3.4, d: 1.0, z: -2.1, c: 0.2 }, { y: 2.7, w: 3.7, d: 1.1, z: -2.2, c: 0.2 }], frame));
  b.sides("pack", () => {
    const p = keel([
      { y: -2.2, w: 1.7, d: 1.6, x: 0.12, c: 0.34, b: 0.05 }, { y: -1.2, w: 2.1, d: 2.1, x: 0.16, c: 0.4, b: 0.1 }, { y: 1.5, w: 2.1, d: 2.1, x: 0.16, c: 0.4, b: 0.1 }, { y: 2.3, w: 1.8, d: 1.75, x: 0.16, c: 0.36, b: 0.05 },
    ], main);
    p.panel(p.cell(1, 7), 0.18);
    for (const i of [4, 5]) p.panel(p.cell(1, i), 0.15);
    p.seam([0, 1.1, 0], [0, 1, 0], 0.26, accent);
    p.seam([0, -0.8, 0], [0, 1, 0]);
    p.recess(p.pick([0, 1, 0], "cap1"), 0.14, 0.3, deep);
    return hollow(p, 0.16, 0.24, ["cap0"]).move(0.1, 0.4, -0.5);
  }, { bevel: 0.05 });
  b.sides("pack", () => merge(...[[-0.4, -0.4], [0.4, -0.4], [-0.4, 0.4], [0.4, 0.4]].map(([x, z]) => lathe([[0.3, 2.0], [0.34, 2.05], [0.34, 2.75], [0.27, 2.8], [0.27, 2.3], [0.02, 2.62]], 16, second, "y").move(0.26 + x!, 0.36, -0.5 + z!))), { bevel: 0.015 });
  b.sides("pack", () => bell(0.62, 1.0, frame, 22).turn(0.35, 0, 0).move(0.24, -1.9, -0.6), {}, false);
  b.nozzle("pack", [0.24, -2.85, -0.95], [0, -0.94, -0.34], 0.58, "back");
  b.muzzles.podL = { bone: "packL", at: [0.26, 3.2, -0.5] };
  b.muzzles.podR = { bone: "packR", at: [-0.26, 3.2, -0.5] };
  const tube3 = [-0.0].map(() => lathe([[0.6, -1.9], [0.7, -1.8], [0.7, 0.3], [0.86, 0.4], [0.86, 0.9], [0.74, 1.0], [0.52, 1.0], [0.52, -0.4]], 22, gun, "y"));
  b.armor("chest", merge(...tube3).turn(-0.18, 0, 0).move(0, 4.3, -2.1).seam([0, 4.0, 0], [0, 1, -0.18], 0.2, accent), { bevel: 0.025 });
  b.frame("chest", merge(grille(1.2, 1.0, 0.4, 4).turn(0, Math.PI, 0).move(0, 1.4, -2.9), rod([-1.2, 3.6, -2.2], [1.2, 3.6, -2.2], 0.2, steel)));
  b.muzzles.mortar = { bone: "chest", at: [0, 5.4, -2.3] };
}

function legs(b: Builder): void {
  b.sides("hip", () => lathe([[0.24, -0.7], [0.72, -0.56], [0.92, -0.18], [0.92, 0.2], [0.72, 0.56], [0.24, 0.7]], 20, frame, "x"), {}, false);
  b.sides("hip", () => hull([{ y: -2.45, w: 1.1, d: 1.2, x: 0.12, c: 0.24 }, { y: -1.4, w: 1.35, d: 1.45, x: 0.06, c: 0.3 }, { y: -0.2, w: 1.35, d: 1.4, c: 0.3 }], frame), {}, false);
  b.sides("hip", () => {
    const p = keel([
      { y: -1.95, w: 1.9, d: 1.95, x: 0.14, z: 0.1, c: 0.4, k: 0.08, tilt: -0.16 }, { y: -1.45, w: 2.2, d: 2.35, x: 0.16, z: 0.12, c: 0.48, k: 0.12 }, { y: -0.5, w: 2.1, d: 2.2, x: 0.12, z: 0.1, c: 0.46, k: 0.1, tilt: 0.12 },
    ], main);
    p.panel(p.cell(0, 7), 0.14);
    for (const i of [0, 9]) p.panel(p.cell(0, i), 0.12);
    p.seam([0, -0.95, 0], [0, 1, 0.1]);
    p.wedge(-2.55, -1, 0.5, 0.12).wedge(0, 1, 1, 0.4);
    return hollow(p, 0.16, 0.24);
  }, { bevel: 0.05 });
  b.sides("knee", () => disc(0.86, 1.7, frame), {}, false);
  b.sides("knee", () => hull([{ y: -2.6, w: 1.2, d: 1.3, c: 0.26 }, { y: -1.0, w: 1.5, d: 1.7, c: 0.32 }, { y: 0.1, w: 1.0, d: 1.1, c: 0.24 }], frame), {}, false);
  b.sides("knee", () => {
    const p = loft([
      sym(-0.75, [[0, 1.75], [0.62, 1.62], [0.78, 1.0], [0, 0.9]]),
      sym(0.1, [[0, 2.05], [0.8, 1.86], [0.98, 1.0], [0, 0.9]]),
      sym(0.72, [[0, 1.6], [0.7, 1.46], [0.86, 0.95], [0, 0.88]]),
    ], second);
    for (const i of [0, 5]) p.panel(p.cell(0, i), 0.12, 0.05, 0.03);
    return p;
  }, { bevel: 0.05 });
  b.sides("gaiter", () => {
    const p = keel([
      { y: -2.52, w: 2.86, d: 3.2, x: 0.16, z: -0.16, c: 0.72, k: 0.12 },
      { y: -2.22, w: 3.1, d: 3.5, x: 0.18, z: -0.16, c: 0.78, k: 0.16 },
      { y: -1.72, w: 2.8, d: 3.1, x: 0.16, z: -0.2, c: 0.68, k: 0.16 },
      { y: -1.36, w: 2.5, d: 2.5, x: 0.12, z: -0.34, c: 0.54, k: 0.1 },
      { y: -1.06, w: 1.9, d: 1.8, x: 0.1, z: -0.36, c: 0.44, k: 0.06, tilt: 0.14 },
    ], main);
    p.panel(p.cell(2, 7), 0.18, 0.06);
    p.panel(p.cell(2, 2), 0.18, 0.06);
    for (const i of [4, 5]) p.vent(p.cell(2, i), [0, 1, 0], 5, 0.16, trim, deep);
    for (const i of [1, 8]) p.panel(p.cell(2, i), 0.13);
    p.seam([0, -2.06, 0], [0, 1, 0], 0.24, accent);
    p.seam([0, -2.38, 0], [0, 1, 0], 0.08, deep);
    p.wedge(0, -1, 0.62, 0.2);
    return hollow(p, 0.22, 0.4);
  }, { bevel: 0.06 });
  b.sides("gaiter", () => fender(1.5, 0.84, 3).turn(-0.18, 0, 0).move(0.14, -1.66, 1.5));
  b.sides("gaiter", () => {
    const p = slab([[-0.8, -0.6], [0.9, -0.6], [1.25, -1.6], [0.9, -2.5], [-0.9, -2.5], [-1.3, -1.6]], 0.4, second, { inset: 0.14 });
    p.vent(p.pick([1, 0, 0]), [0, 1, 0], 5, 0.12, second, deep);
    return p.turn(0, 0, 0.24).move(1.6, 0.1, -0.1);
  });
  b.sides("knee", () => merge(...[0, 1, 2, 3].map((i) => bell(0.36, 0.36, frame, 14).move(i < 2 ? 0.95 : -0.65, -2.6, i % 2 ? 1.0 : -1.15))), {}, false);
  for (const z of [1.0, -1.15]) b.nozzle("knee", [0.95, -3.0, z], [0.2, -0.96, z * -0.1], 0.32, "leg");
  b.sides("ankle", () => lathe([[0.4, -0.95], [0.74, -0.86], [0.8, -0.14], [0.8, 0.14], [0.74, 0.86], [0.4, 0.95]], 22, frame, "x"), {}, false);
  b.sides("ankle", () => hull([{ y: -0.95, w: 1.7, d: 2.3, c: 0.36 }, { y: -0.1, w: 1.3, d: 1.5, c: 0.32 }], frame), {}, false);
  b.sides("ankle", () => merge(...[-1, 1].map((s) => merge(piston([s * 1.02, -0.62, 1.0], [s * 0.86, 0.85, 0.34], 0.24), piston([s * 1.02, -0.62, -1.15], [s * 0.86, 0.85, -0.5], 0.24)))), {}, false);
  b.sides("ankle", () => {
    const p = hull([
      { y: -1.46, w: 3.1, d: 3.3, z: -0.5, c: 0.5 }, { y: -1.2, w: 3.36, d: 3.44, z: -0.56, c: 0.56 }, { y: -0.72, w: 3.2, d: 3.3, z: -0.54, c: 0.56 }, { y: -0.42, w: 2.3, d: 2.4, z: -0.45, c: 0.46 },
    ], main);
    p.seam([0, -1.02, 0], [0, 1, 0], 0.16, accent);
    p.recess(p.pick([0, 1, 0], "cap1"), 0.2, 0.18, deep);
    for (const d of [1, -1]) p.panel(p.pick([d, 0.3, 0], "r1"), 0.12, 0.05, 0.05, trim);
    return p;
  }, { bevel: 0.07 });
  b.sides("ankle", () => merge(...[-1.7, -1.05, -0.4, 0.25, 0.85].map((z) => hull([{ y: -1.62, w: 3.0, d: 0.5, z, c: 0.08 }, { y: -1.38, w: 3.0, d: 0.56, z, c: 0.08 }], rubber))), { bevel: 0.03 }, false);
  b.sides("toe", () => {
    const p = slab([[-0.1, -0.72], [1.3, -0.72], [1.62, -0.36], [1.2, -0.04], [0.3, 0.2], [-0.1, 0.2]], 3.0, second, { inset: 0.44, shoulder: 0.34 });
    p.seam([0, 0, 0.72], [0, 0.4, 1], 0.2, accent);
    return p;
  }, { bevel: 0.06 });
}
