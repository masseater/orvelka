import { Builder, MAT, type MechModel, type Palette } from "./build.ts";
import { bell, bellows, bolts, disc, fingerRow, hollow, hose, merge, palm, piston, plate, rod, thumb } from "./kit.ts";
import { type Poly, type V2, type V3, hull, keel, lathe, loft, slab, sym, tube } from "./poly.ts";

export const HALYARD_PAINT: Palette = {
  [MAT.main]: { color: 0xe6dfd0, rough: 0.33, metal: 0 },
  [MAT.second]: { color: 0x87837f, rough: 0.86, metal: 0 },
  [MAT.accent]: { color: 0xb9301d, rough: 0.26, metal: 0 },
  [MAT.frame]: { color: 0x2f2e35, rough: 0.5, metal: 0.55 },
  [MAT.steel]: { color: 0x8f8d8a, rough: 0.34, metal: 0.9 },
  [MAT.rubber]: { color: 0x1c1b1e, rough: 0.82, metal: 0 },
  [MAT.eye]: { color: 0xffc34d, rough: 0.2, metal: 0, glow: 1 },
  [MAT.heat]: { color: 0x2a2320, rough: 0.6, metal: 0.4, glow: 2 },
  [MAT.trim]: { color: 0x4a4852, rough: 0.5, metal: 0.2 },
  [MAT.brass]: { color: 0xb58d4a, rough: 0.32, metal: 0.95 },
  [MAT.mark]: { color: 0x2f2b30, rough: 0.6, metal: 0 },
  [MAT.gun]: { color: 0x3b3a41, rough: 0.42, metal: 0.65 },
  [MAT.edge]: { color: 0xc8c6c2, rough: 0.2, metal: 1 },
  [MAT.deep]: { color: 0x17161a, rough: 0.8, metal: 0.2 },
};

const { main, second, accent, frame, steel, eye, trim, brass, gun, deep, rubber } = MAT;

export function halyard(): MechModel {
  const b = new Builder("halyard", HALYARD_PAINT, 11);
  b.joint("root", null, [0, 0, 0]);
  b.joint("pelvis", "root", [0, 9.4, 0]);
  b.joint("waist", "pelvis", [0, 0.9, 0]);
  b.joint("chest", "waist", [0, 1.1, 0]);
  b.joint("neck", "chest", [0, 3, -0.1]);
  b.joint("head", "neck", [0, 0.6, 0.08]);
  b.pair("pauldron", "chest", [2.2, 2.35, -0.1]);
  b.pair("shoulder", "chest", [3.15, 1.95, -0.1]);
  b.pair("elbow", "shoulder", [0.12, -2.65, 0]);
  b.pair("wrist", "elbow", [0, -2.6, 0.02]);
  b.pair("fingers", "wrist", [-0.06, -0.9, 0]);
  b.pair("tips", "fingers", [0, -0.7, 0]);
  b.pair("hip", "pelvis", [1.28, -0.4, 0]);
  b.pair("knee", "hip", [0.06, -3.75, 0.05]);
  b.pair("ankle", "knee", [0.06, -3.95, -0.1]);
  b.pair("toe", "ankle", [0, -0.82, 0.95]);
  b.pair("skirtF", "pelvis", [0.78, 0.5, 0.98]);
  b.pair("skirtS", "pelvis", [1.75, 0.45, 0]);
  b.joint("skirtB", "pelvis", [0, 0.45, -0.95]);
  b.pair("sail", "chest", [1.35, 2.75, -1.95]);
  b.pair("jib", "sail", [0.2, -0.35, -0.35]);
  b.joint("gun", "wristR", [0.5, -0.62, 0]);
  b.joint("blade", "wristR", [0.5, -0.62, 0]);
  b.joint("shield", "elbowL", [0.85, -1.2, 0]);

  pelvis(b);
  torso(b);
  head(b);
  pack(b);
  arm(b);
  leg(b);
  sails(b);
  weapons(b);
  return b.finish(18.6);
}

function pelvis(b: Builder): void {
  b.frame("pelvis", hull([{ y: -0.75, w: 1.1, d: 1.1, c: 0.25 }, { y: -0.2, w: 1.7, d: 1.4, c: 0.3 }, { y: 0.55, w: 1.9, d: 1.45, c: 0.3 }, { y: 0.9, w: 1.4, d: 1.2, c: 0.3 }], frame));
  b.frame("pelvis", rod([-1.5, -0.4, 0], [1.5, -0.4, 0], 0.34, steel, 18));
  b.sides("pelvis", () => disc(0.6, 0.34, frame).move(0.92, -0.4, 0), {}, false);
  const cod = loft([
    sym(-1.05, [[0, 0.82], [0.3, 0.62], [0.36, 0.1], [0, 0]]),
    sym(-0.35, [[0, 1.3], [0.34, 0.98], [0.38, 0.3], [0, 0.2]]),
    sym(0.35, [[0, 1.4], [0.44, 1.08], [0.48, 0.4], [0, 0.3]]),
    sym(0.72, [[0, 1.12], [0.6, 0.9], [0.66, 0.4], [0, 0.3]]),
  ], main);
  for (const i of [0, 5]) cod.panel(cod.cell(1, i), 0.09, 0.05, 0.05);
  b.armor("pelvis", cod);
  b.armor("pelvis", slab([[1.36, -0.62], [1.66, -0.2], [1.62, 0.3], [1.38, 0.5]], 0.24, accent));
  const belt = loft([sym(0.5, [[0, 1.05], [0.9, 0.85], [1.22, 0.4], [1.22, -0.6], [0.8, -0.98], [0, -1.05]]), sym(0.95, [[0, 0.98], [0.82, 0.8], [1.1, 0.36], [1.1, -0.56], [0.74, -0.9], [0, -0.98]])], second);
  b.armor("pelvis", hollow(belt, 0.1, 0.12, ["cap1"]));

  const fr: V2[] = [[-0.62, 0.2], [0.52, 0.2], [0.62, -0.4], [0.5, -2.1], [0.05, -2.75], [-0.42, -2.25], [-0.66, -0.7]];
  b.sides("skirtF", () => {
    const p = plate(fr, 0.26, { panel: 0.13 });
    const q = p.pick([1, 0, 0]);
    const [, low] = p.cut(q, [0, -1.55, 0], [0, 1, -0.35]);
    if (low) p.panel(low, 0.07, 0.04, 0.04, accent);
    return p.turn(0, -Math.PI / 2, 0).turn(0.1, 0, 0).move(0.02, 0, 0.1);
  });
  b.sides("skirtF", () => rod([-0.45, 0.18, -0.02], [0.45, 0.18, -0.02], 0.13, steel), {}, false);
  b.sides("skirtF", () => hull([{ y: -1.9, w: 0.5, d: 0.12, z: -0.02, c: 0.04 }, { y: -0.2, w: 0.8, d: 0.16, z: -0.06, c: 0.04 }], frame).turn(0.1, 0, 0), {}, false);

  const sd: V2[] = [[-0.85, 0.35], [0.75, 0.35], [1, -0.5], [0.85, -1.9], [0.15, -3.05], [-0.7, -2.5], [-1.05, -0.9]];
  b.sides("skirtS", () => {
    const p = plate(sd, 0.34, { panel: 0.16 });
    const f = p.pick([1, 0, 0]);
    const [up, low] = p.cut(f, [0, -0.72, 0], [0, 1, 0.25]);
    p.panel(up!, 0.08, 0.04, 0.05);
    if (low) p.recess(low, 0.22, 0.09, second);
    p.panel(p.pick([-1, 0, 0]), 0.18, 0.08, 0.06, frame);
    return p.turn(0, 0, 0.1).move(0.24, 0, 0);
  });
  b.sides("skirtS", () => merge(lathe([[0.2, -0.1], [0.24, 0], [0.24, 1.35], [0.19, 1.42], [0.19, 1.62], [0.27, 1.68], [0.27, 1.86], [0.16, 1.9]], 14, gun, "y"), lathe([[0.25, 0.32], [0.29, 0.36], [0.29, 0.5], [0.25, 0.54]], 14, brass, "y")).move(0.62, -1.75, -0.25).turn(0.12, 0, 0.1), {}, false);
  b.sides("skirtS", () => hull([{ y: -1.15, w: 0.3, d: 0.75, x: 0.5, z: -0.25, c: 0.08 }, { y: -0.75, w: 0.3, d: 0.75, x: 0.5, z: -0.25, c: 0.08 }], accent).turn(0, 0, 0.1));
  b.sides("skirtS", () => rod([0, 0.1, -0.5], [0, 0.1, 0.5], 0.18, steel), {}, false);

  const bk = slab([[-1, 0.3], [1, 0.3], [1.15, -0.6], [0.75, -2.1], [0, -2.55], [-0.75, -2.1], [-1.15, -0.6]], 0.34, main, { axis: "z", inset: 0.12, shoulder: 0.12 });
  const bf = bk.pick([0, 0, -1]);
  const [r1, r2] = bk.cut(bf, [0, 0, 0], [1, 0, 0]);
  for (const f of [r1, r2]) if (f) bk.panel(f, 0.12, 0.05, 0.05);
  b.armor("skirtB", bk.turn(-0.16, 0, 0).move(0, 0, -0.2));
  b.armor("skirtB", slab([[-0.2, 0.2], [0.1, 0.2], [0.24, -0.8], [0.1, -1.7], [-0.2, -1.4]], 0.3, accent).turn(0, Math.PI, 0).move(0, -0.1, -0.5).turn(-0.12, 0, 0));
  b.sides("skirtB", () => bell(0.26, 0.5).turn(-0.5, 0, 0).move(0.62, -1.7, 0.02), {}, false);
  b.nozzle("skirtB", [0.62, -2.15, -0.2], [0, -0.88, -0.48], 0.24, "back");
  b.nozzle("skirtB", [-0.62, -2.15, -0.2], [0, -0.88, -0.48], 0.24, "back");
}

function torso(b: Builder): void {
  b.frame("waist", bellows(0.78, 1.15, 5, 0.7).move(0, -0.05, -0.05));
  b.frame("waist", hull([{ y: -0.1, w: 0.5, d: 0.4, z: -0.72, c: 0.1 }, { y: 1.2, w: 0.55, d: 0.42, z: -0.74, c: 0.1 }], frame));
  b.sides("waist", () => piston([0.62, -0.05, 0.42], [0.8, 1.15, 0.5], 0.11), {}, false);
  const band = (y: number, w: number, z: number): Poly => {
    const p = loft([
      sym(y, [[0, z], [w * 0.62, z * 0.82], [w, z * 0.3], [w * 0.92, z * 0.2], [w * 0.55, z * 0.55], [0, z * 0.7]]),
      sym(y + 0.36, [[0, z * 1.05], [w * 0.65, z * 0.88], [w * 1.05, z * 0.34], [w * 0.97, z * 0.22], [w * 0.58, z * 0.58], [0, z * 0.72]]),
    ], second);
    return p;
  };
  b.armor("waist", band(0.02, 0.92, 1.06), { bevel: 0.03 });
  b.armor("waist", band(0.44, 0.96, 1.14), { bevel: 0.03 });

  const core = loft([
    sym(-0.15, [[0, 1.0], [0.5, 0.82], [0.85, 0.45], [0.88, -0.5], [0.55, -0.85], [0, -0.9]]),
    sym(0.6, [[0, 1.5], [0.85, 1.12], [1.32, 0.6], [1.36, -0.7], [0.9, -1.05], [0, -1.1]]),
    sym(1.4, [[0, 1.72], [1.15, 1.22], [1.72, 0.72], [1.76, -0.82], [1.15, -1.15], [0, -1.2]]),
    sym(2.25, [[0, 1.5], [1.2, 1.12], [1.8, 0.66], [1.86, -0.86], [1.25, -1.2], [0, -1.25]]),
    sym(2.8, [[0, 1.02], [1, 0.86], [1.5, 0.5], [1.6, -0.84], [1.1, -1.12], [0, -1.18]]),
    sym(3.02, [[0, 0.72], [0.72, 0.6], [1.12, 0.36], [1.2, -0.76], [0.8, -0.98], [0, -1.02]]),
  ], main);
  for (const i of [2, 7]) {
    core.recess(core.cell(2, i), 0.12, 0.2, deep);
    core.panel(core.cell(0, i), 0.12, 0.05, 0.05);
    core.panel(core.cell(1, i), 0.12, 0.05, 0.05);
  }
  for (const i of [3, 6]) core.panel(core.cell(2, i), 0.12, 0.05, 0.05);
  for (const i of [0, 9]) core.clad(core.cell(3, i), 0.09, 0.07, deep);
  for (const i of [1, 8]) core.panel(core.cell(3, i), 0.09, 0.05, 0.05);
  for (const i of [0, 9]) core.panel(core.cell(0, i), 0.09, 0.05, 0.05, second);
  core.seam([0, 0.98, 0], [0, 1, 0.12]);
  core.seam([0, 2.52, 0], [0, 1, 0.1], 0.03);
  hollow(core, 0.16, 0.2);
  b.armor("chest", core);

  const hatch = loft([
    sym(0.2, [[0, 1.52], [0.24, 1.36], [0.3, 0.9], [0, 0.8]]),
    sym(0.75, [[0, 1.98], [0.42, 1.66], [0.5, 1.1], [0, 1]]),
    sym(1.5, [[0, 2.12], [0.56, 1.72], [0.62, 1.1], [0, 1]]),
    sym(2.0, [[0, 1.86], [0.46, 1.58], [0.52, 1.05], [0, 1]]),
  ], main);
  for (const i of [0, 5]) hatch.panel(hatch.cell(1, i), 0.07, 0.05, 0.045);
  b.armor("chest", hatch);
  b.armor("chest", merge(slab([[2.02, 0.95], [2.26, 1.12], [2.26, 1.5], [2.06, 1.62]], 0.16, accent), slab([[1.52, 0.1], [1.72, 0.2], [2.04, 0.66], [1.9, 0.72]], 0.13, accent)), { bevel: 0.03 });

  b.sides("chest", () => {
    const p = loft([
      [[0.74, 0.62, 1.4], [1.22, 0.7, 1.14], [1.3, 0.7, 0.4], [0.74, 0.62, 0.4]],
      [[0.8, 1.16, 1.86], [1.6, 1.3, 1.4], [1.72, 1.3, 0.4], [0.8, 1.16, 0.4]],
      [[0.98, 2.2, 1.84], [1.86, 2.3, 1.3], [1.96, 2.3, 0.4], [0.98, 2.2, 0.4]],
      [[1.26, 2.86, 1.22], [1.88, 2.92, 0.88], [1.96, 2.92, 0.4], [1.26, 2.86, 0.4]],
    ], main);
    for (const f of p.faces) if (f.tag === "r0") f.mat = accent;
    p.vent(p.pick([0.35, 0, 1], "r1"), [0.12, 1, 0], 6, 0.2, trim, deep);
    p.seam([0, 1.75, 0], [0, 1, 0.2], 0.03);
    p.panel(p.pick([0.3, 0.6, 1], "r2"), 0.1, 0.045, 0.03, accent);
    return p;
  }, { bevel: 0.035 });
  b.sides("chest", () => {
    const p = slab([[-1.05, 2.75], [0.45, 2.5], [1.42, 2.2], [1.22, 2.56], [0.42, 3.18], [-0.7, 3.42], [-1.15, 3.1]], 0.2, main, { inset: 0.07 });
    p.seam([0, 0, 0.35], [0, 0.25, 1]);
    p.seam([0, 0, -0.55], [0, 0, 1]);
    return p.turn(0, -0.3, -0.3).move(0.12, 0.28, 0.02);
  }, { bevel: 0.035 });
  b.sides("chest", () => hull([{ y: 2.6, w: 0.5, d: 0.6, x: 0.3, z: 0.62, c: 0.1 }, { y: 3.0, w: 0.4, d: 0.4, x: 0.26, z: 0.5, c: 0.1 }], trim), {}, false);
  b.sides("chest", () => disc(0.62, 0.7, frame).move(2.05, 1.95, -0.1), {}, false);
  b.sides("chest", () => rod([1.5, 1.95, -0.1], [3, 1.95, -0.1], 0.34, steel, 16), {}, false);
  b.sides("chest", () => bolts([[1.0, 2.86, 0.2], [1.12, 2.86, -0.5]], 0.09, "y", steel), {}, false);
}

function head(b: Builder): void {
  b.frame("neck", lathe([[0.46, -0.25], [0.46, 0.0], [0.36, 0.05], [0.36, 0.2], [0.42, 0.24], [0.42, 0.4], [0.34, 0.45], [0.34, 0.75]], 20, frame, "y"));
  b.sides("neck", () => piston([0.34, -0.2, 0.34], [0.3, 0.6, 0.36], 0.07), {}, false);
  b.frame("head", hull([{ y: -0.12, w: 0.72, d: 0.9, z: -0.05, c: 0.2 }, { y: 0.3, w: 0.92, d: 1.1, z: 0, c: 0.22 }, { y: 1.1, w: 0.88, d: 1.05, z: -0.05, c: 0.22 }], deep));
  b.frame("head", slab([[0.72, -0.12], [1.12, -0.08], [1.3, 0.12], [1.28, 0.5], [0.8, 0.6]], 0.17, deep, { inset: 0.02 }), { bevel: 0.01 });
  b.frame("head", hull([{ y: 0.42, w: 1.0, d: 0.5, z: 0.72, c: 0.2 }, { y: 1.1, w: 0.98, d: 0.5, z: 0.7, c: 0.2 }], deep));
  b.sides("head", () => slab([[-0.27, 0.0], [0.3, 0.12], [0.33, 0.34], [-0.25, 0.17]], 0.1, eye, { axis: "z", inset: 0.02 }).turn(0, 0.5, 0).move(0.36, 0.62, 0.98), { bevel: 0.01 }, false);
  b.sides("head", () => {
    const p = loft([
      [[0.1, -0.5, 1.02], [0.26, -0.44, 0.86], [0.4, -0.3, 0.3], [0.3, -0.3, 0.1], [0.1, -0.36, 0.5]],
      [[0.09, -0.14, 1.36], [0.42, -0.1, 0.98], [0.64, 0.02, 0.2], [0.48, 0.02, 0.0], [0.09, -0.12, 0.8]],
      [[0.085, 0.3, 1.46], [0.5, 0.34, 1.02], [0.74, 0.4, 0.12], [0.56, 0.4, -0.1], [0.085, 0.3, 0.86]],
      [[0.085, 0.5, 1.4], [0.5, 0.66, 0.98], [0.7, 0.98, 0.06], [0.52, 0.98, -0.14], [0.085, 0.5, 0.8]],
    ], main);
    for (const f of p.faces) if (f.tag === "r0" && f.mat === main) f.mat = second;
    p.vent(p.cell(1, 1), [0, 1, 0.1], 4, 0.12, trim, deep);
    p.panel(p.cell(2, 1), 0.08, 0.035);
    return p;
  }, { bevel: 0.024 });
  b.sides("head", () => {
    const at = (x: number, y: number, z: number, h: number, d: number): V3[] => [[x, y - h * 0.5, z + d * 0.3], [x, y, z + d * 0.62], [x, y + h * 0.5, z + d * 0.24], [x, y + h * 0.56, z - d * 0.34], [x, y, z - d * 0.6], [x, y - h * 0.46, z - d * 0.3]];
    const p = loft([at(0, 1.28, 1.06, 0.62, 1.02), at(0.62, 1.3, 0.86, 0.6, 0.98), at(1.24, 1.38, 0.42, 0.46, 0.74), at(1.86, 1.5, -0.12, 0.3, 0.48)], main);
    p.panel(p.cell(0, 1), 0.08, 0.035);
    p.seam([0.98, 0, 0], [1, 0, -0.4], 0.12, accent);
    return p;
  }, { bevel: 0.028 });
  b.sides("head", () => merge(lathe([[0.13, 0], [0.19, 0.05], [0.19, 0.2], [0.12, 0.26]], 14, brass, "x").move(1.82, 1.5, -0.12), lathe([[0.2, 0], [0.25, 0.04], [0.25, 0.14], [0.16, 0.18]], 20, brass, "x").move(0.66, 0.44, -0.3)), { bevel: 0.012 }, false);
  const dome = loft([
    sym(0.94, [[0, 0.8], [0.5, 0.66], [0.78, 0.0], [0.76, -0.66], [0.42, -1.16], [0, -1.3]]),
    sym(1.42, [[0, 0.86], [0.5, 0.66], [0.74, -0.06], [0.72, -0.76], [0.42, -1.28], [0, -1.5]]),
    sym(1.8, [[0, 0.4], [0.32, 0.26], [0.48, -0.14], [0.5, -0.78], [0.3, -1.24], [0, -1.44]]),
    sym(1.96, [[0, -0.02], [0.16, -0.1], [0.24, -0.34], [0.25, -0.76], [0.16, -1.02], [0, -1.12]]),
  ], main);
  for (const i of [2, 7]) dome.panel(dome.cell(1, i), 0.08, 0.035);
  dome.seam([0, 0, -0.5], [0, 0.25, 1], 0.028);
  b.armor("head", hollow(dome, 0.1, 0.05, ["cap0"]), { bevel: 0.03 });
  const nape = loft([
    sym(-0.02, [[0, -0.72], [0.4, -0.55], [0.46, -0.72], [0, -1.02]]),
    sym(0.5, [[0, -0.6], [0.56, -0.3], [0.7, -0.62], [0, -1.12]]),
    sym(0.98, [[0, -0.6], [0.56, -0.2], [0.72, -0.6], [0, -1.12]]),
  ], second);
  b.armor("head", nape, { bevel: 0.03 });
  const crest = slab([[-0.1, 1.72], [-0.42, 2.12], [-1.5, 2.72], [-3.7, 3.5], [-2.7, 2.42], [-1.7, 1.66], [-1.2, 1.3]], 0.2, accent, { inset: 0.07, shoulder: 0.07 });
  for (const d of [1, -1]) crest.panel(crest.pick([d, 0, 0]), 0.12, 0.03, 0.035);
  b.armor("head", crest, { bevel: 0.025 });
  b.sides("head", () => tube([[1.84, 1.62, -0.14], [0.9, 2.4, -1.3], [0.05, 3.2, -2.9]], 0.026, steel, 6), { bevel: 0.004 }, false);
}

function pack(b: Builder): void {
  const p = loft([
    sym(0.1, [[0, -1.0], [0.55, -1.0], [0.7, -1.3], [0.55, -1.62], [0, -1.74]]),
    sym(0.7, [[0, -1.0], [0.8, -1.0], [1.0, -1.5], [0.8, -1.96], [0, -2.1]]),
    sym(2.1, [[0, -1.0], [0.95, -1.0], [1.15, -1.6], [0.9, -2.2], [0, -2.36]]),
    sym(2.9, [[0, -1.0], [0.8, -1.0], [0.95, -1.5], [0.74, -1.98], [0, -2.12]]),
    sym(3.25, [[0, -1.0], [0.55, -1.0], [0.64, -1.35], [0.5, -1.7], [0, -1.8]]),
  ], second);
  for (const i of [3, 4]) {
    p.panel(p.cell(2, i), 0.12, 0.05, 0.05);
    p.panel(p.cell(1, i), 0.12, 0.05, 0.05);
  }
  for (const i of [2, 5]) p.vent(p.cell(1, i), [0, 1, 0], 5, 0.14, trim, deep);
  b.armor("chest", p);
  b.armor("chest", slab([[-2.1, 0.9], [-2.3, 1.2], [-2.62, 2.2], [-2.32, 3.15], [-1.9, 3.3], [-1.9, 1]], 0.34, accent));
  b.sides("chest", () => bell(0.46, 0.95).turn(0.62, 0, 0).move(0.52, 0.4, -1.55), {}, false);
  b.nozzle("chest", [0.52, -0.35, -2.1], [0, -0.81, -0.58], 0.44, "back");
  b.nozzle("chest", [-0.52, -0.35, -2.1], [0, -0.81, -0.58], 0.44, "back");
  b.sides("chest", () => merge(rod([0.6, 2.75, -1.75], [1.55, 2.75, -1.95], 0.26, frame, 16), disc(0.4, 0.42, frame).move(1.35, 2.75, -1.95)), {}, false);
  b.sides("chest", () => hose([[0.85, 1.0, -1.7], [1.35, 0.6, -1.55], [1.4, 0.3, -1.0], [1.15, 0.2, -0.6]], 0.1), {}, false);
}

function arm(b: Builder): void {
  b.sides("pauldron", () => {
    const at = (x: number, pts: V2[]): V3[] => pts.map(([z, y]) => [x, y, z]);
    const p = loft([
      at(0.12, [[-0.95, -0.55], [0.85, -0.5], [1.1, 0.1], [0.62, 0.88], [-0.75, 0.98], [-1.2, 0.2]]),
      at(0.95, [[-1.02, -1.0], [0.86, -0.92], [1.24, -0.02], [0.76, 1.02], [-0.92, 1.14], [-1.38, 0.1]]),
      at(1.72, [[-0.92, -1.18], [0.7, -1.1], [1.04, -0.16], [0.6, 1.08], [-1.0, 1.26], [-1.36, 0.0]]),
      at(2.16, [[-0.66, -0.98], [0.44, -0.9], [0.66, -0.22], [0.3, 0.86], [-0.92, 1.1], [-1.06, 0.0]]),
    ], main);
    for (const k of [0, 1]) p.recess(p.cell(k, 0), 0.1, 0.5, deep);
    p.panel(p.clad(p.pick([1, 0, 0], "cap1"), 0.14, 0.1, deep), 0.12, 0.05);
    p.seam([0, -0.5, 0], [0.12, 1, 0], 0.16, accent, (n) => Math.abs(n[2]) > 0.5 || n[0] > 0.8);
    return p;
  }, { bevel: 0.04 });
  b.sides("pauldron", () => {
    const at = (x: number, pts: V2[]): V3[] => pts.map(([z, y]) => [x, y, z]);
    const p = loft([
      at(0.62, [[-1.42, 0.02], [1.2, 0.0], [1.28, 0.24], [0.8, 1.16], [-0.98, 1.28], [-1.56, 0.3]]),
      at(1.5, [[-1.46, 0.1], [1.14, 0.02], [1.24, 0.24], [0.8, 1.3], [-1.06, 1.46], [-1.6, 0.34]]),
      at(2.02, [[-1.24, 0.24], [0.86, 0.16], [0.94, 0.34], [0.56, 1.18], [-0.98, 1.38], [-1.36, 0.42]]),
    ], main);
    p.seam([1.2, 0, 0], [1, 0.1, 0], 0.05);
    return p;
  }, { bevel: 0.05 });
  b.sides("pauldron", () => {
    const at = (x: number, y: number, k: number): V3[] => [[x, y, 0.82 * k], [x + 0.52 * k, y, 0.62 * k], [x + 0.62 * k, y, -0.66 * k], [x, y, -0.95 * k], [x - 0.2, y, -0.7 * k], [x - 0.2, y, 0.6 * k]];
    return loft([at(1.62, -1.78, 0.8), at(1.76, -1.46, 0.94), at(1.62, -0.8, 0.94)], second);
  }, { bevel: 0.05 });
  b.sides("pauldron", () => {
    const p = slab([[0.72, 0.62], [0.52, 1.02], [-0.7, 1.72], [-2.1, 2.34], [-1.5, 1.42], [-1.1, 0.72]], 0.15, accent, { inset: 0.05 });
    p.seam([0, 0, -0.55], [0, 0.55, 1], 0.03);
    return p.turn(0, 0.06, -0.2).move(1.86, 0.22, 0);
  }, { bevel: 0.025 });
  b.frame("shoulderL", lathe([[0.2, -0.62], [0.52, -0.5], [0.66, -0.2], [0.68, 0.1], [0.55, 0.42], [0.3, 0.6]], 22, frame, "x"));
  b.frame("shoulderR", lathe([[0.2, -0.62], [0.52, -0.5], [0.66, -0.2], [0.68, 0.1], [0.55, 0.42], [0.3, 0.6]], 22, frame, "x").mirror());
  b.sides("shoulder", () => hull([{ y: -2.6, w: 0.62, d: 0.72, x: 0.1, c: 0.16 }, { y: -1.5, w: 0.7, d: 0.78, x: 0.06, c: 0.18 }, { y: -0.3, w: 0.86, d: 0.86, c: 0.2 }], frame), {}, false);
  b.sides("shoulder", () => {
    const p = keel([
      { y: -2.12, w: 0.92, d: 0.98, x: 0.1, c: 0.2, k: 0.05, tilt: 0.16 }, { y: -1.6, w: 1.02, d: 1.12, x: 0.09, c: 0.24, k: 0.08 }, { y: -0.75, w: 0.86, d: 0.92, x: 0.05, c: 0.22, k: 0.06 },
    ], main);
    return hollow(p, 0.1, 0.16);
  });
  b.sides("shoulder", () => piston([-0.3, -0.6, -0.42], [-0.14, -2.4, -0.45], 0.09), {}, false);

  b.sides("elbow", () => disc(0.5, 0.94, frame), {}, false);
  b.sides("elbow", () => hull([{ y: -2.5, w: 0.56, d: 0.62, c: 0.14 }, { y: -0.4, w: 0.66, d: 0.78, c: 0.16 }, { y: 0.1, w: 0.5, d: 0.6, c: 0.14 }], frame), {}, false);
  b.sides("elbow", () => {
    const p = keel([
      { y: -2.46, w: 0.74, d: 0.8, c: 0.18, k: 0.05 }, { y: -2.12, w: 0.84, d: 0.94, c: 0.2, k: 0.08 }, { y: -1.3, w: 1.24, d: 1.52, x: 0.06, z: -0.08, c: 0.3, k: 0.14 }, { y: -0.6, w: 1.56, d: 1.92, x: 0.1, z: -0.14, c: 0.36, k: 0.16, tilt: 0.12 }, { y: -0.2, w: 1.42, d: 1.7, x: 0.1, z: -0.2, c: 0.34, k: 0.12, tilt: 0.34 },
    ], main);
    p.panel(p.clad(p.cell(2, 7), 0.13, 0.06, deep), 0.1, 0.05);
    for (let i = 0; i < 10; i++) p.cell(0, i).mat = second;
    return hollow(p, 0.1, 0.18);
  });
  b.armor("elbowR", slab([[0.72, -0.62], [1.02, -0.9], [0.86, -1.6], [0.5, -2.3], [0.36, -2.2], [0.5, -1.3], [0.6, -0.7]], 0.34, accent));
  b.sides("elbow", () => {
    const p = plate([[-0.45, 0.32], [0.3, 0.32], [0.5, -0.05], [0.3, -0.62], [-0.4, -0.62], [-0.62, -0.1]], 0.2, { panel: 0.1, mat: main });
    return p.scale(1, 1.25, 1.25).move(0.72, 0.02, -0.06);
  }, { bevel: 0.03 });

  b.sides("wrist", () => lathe([[0.3, -0.12], [0.34, -0.06], [0.34, 0.12], [0.28, 0.2]], 16, steel, "y"), {}, false);
  b.sides("wrist", () => palm({ knuckle: main }), { bevel: 0.025 }, false);
  b.sides("wrist", () => thumb(), { bevel: 0.02 }, false);
  b.sides("fingers", () => fingerRow(0.7, true, { knuckle: second }), { bevel: 0.018 }, false);
  b.sides("tips", () => fingerRow(0.56, false), { bevel: 0.018 }, false);
}

function leg(b: Builder): void {
  b.sides("hip", () => lathe([[0.2, -0.5], [0.5, -0.42], [0.66, -0.12], [0.66, 0.16], [0.5, 0.42], [0.2, 0.5]], 20, frame, "x"), {}, false);
  b.sides("hip", () => hull([{ y: -3.6, w: 0.72, d: 0.86, z: 0.03, c: 0.18 }, { y: -2.2, w: 0.92, d: 1.05, z: 0.04, c: 0.22 }, { y: -0.3, w: 0.95, d: 1.0, c: 0.22 }], frame), {}, false);
  b.sides("hip", () => {
    const p = keel([
      { y: -3.24, w: 1.04, d: 1.1, x: 0.04, z: 0.1, c: 0.24, k: 0.08, tilt: -0.24 },
      { y: -2.7, w: 1.2, d: 1.36, x: 0.05, z: 0.12, c: 0.28, k: 0.12, tilt: -0.12 },
      { y: -1.5, w: 1.72, d: 2.06, x: 0.08, z: 0.18, c: 0.42, k: 0.2 },
      { y: -0.8, w: 1.72, d: 2.0, x: 0.08, z: 0.12, c: 0.42, k: 0.16, tilt: 0.06 },
      { y: -0.35, w: 1.4, d: 1.56, x: 0.06, z: 0.08, c: 0.34, k: 0.1, tilt: 0.12 },
    ], main);
    p.panel(p.cell(1, 4), 0.14, 0.06, 0.06, second);
    p.panel(p.cell(1, 5), 0.14, 0.06, 0.06, second);
    for (const i of [0, 9]) p.panel(p.cell(1, i), 0.16, 0.07, 0.06);
    p.seam([0, -1.15, 0], [0, 1, 0.12], 0.13, deep);
    for (let i = 0; i < 10; i++) p.cell(0, i).mat = second;
    p.wedge(-3.75, -1, 0.5, 0.12).wedge(0, 1, 1, 0.4);
    return hollow(p, 0.13, 0.22);
  });
  b.sides("hip", () => {
    const p = plate([[-0.42, 0.55], [0.4, 0.62], [0.55, 0.1], [0.3, -0.95], [-0.2, -1.1], [-0.5, -0.4]], 0.18, { panel: 0.1, mat: main });
    return p.turn(0, 0, 0.02).scale(1, 1.15, 1.3).move(0.96, -1.72, 0.14);
  }, { bevel: 0.03 });

  b.sides("knee", () => disc(0.56, 1.02, frame), {}, false);
  b.sides("knee", () => hull([{ y: -3.6, w: 0.62, d: 0.72, z: -0.08, c: 0.15 }, { y: -1.5, w: 0.8, d: 1.0, z: -0.1, c: 0.2 }, { y: 0.1, w: 0.62, d: 0.72, c: 0.15 }], frame), {}, false);
  b.sides("knee", () => {
    const p = loft([
      sym(-1.05, [[0, 1.16], [0.3, 0.98], [0.42, 0.5], [0, 0.4]]),
      sym(-0.3, [[0, 1.52], [0.58, 1.12], [0.86, 0.3], [0, 0.2]]),
      sym(0.36, [[0, 1.44], [0.56, 1.08], [0.84, 0.36], [0, 0.3]]),
      sym(1.2, [[0, 1.12], [0.24, 1.0], [0.36, 0.84], [0, 0.8]]),
    ], accent);
    p.seam([0, -0.62, 0], [0, 1, 0.3], 0.05);
    return p;
  }, { bevel: 0.05 });
  b.sides("knee", () => {
    const p = keel([
      { y: -3.72, w: 0.92, d: 1.0, z: 0.02, c: 0.2, k: 0.1, tilt: 0.1 },
      { y: -3.25, w: 0.9, d: 0.98, z: 0.0, c: 0.22, k: 0.12 },
      { y: -2.35, w: 1.26, d: 1.62, x: 0.04, z: -0.22, c: 0.28, cb: 0.36, k: 0.2 },
      { y: -1.4, w: 1.74, d: 2.3, x: 0.08, z: -0.46, c: 0.36, cb: 0.5, k: 0.24 },
      { y: -0.75, w: 1.7, d: 2.12, x: 0.08, z: -0.44, c: 0.36, cb: 0.5, k: 0.16 },
      { y: -0.3, w: 1.36, d: 1.6, x: 0.05, z: -0.4, c: 0.3, cb: 0.42, k: 0.08, tilt: 0.2 },
    ], main);
    p.panel(p.clad(p.cell(2, 2), 0.13, 0.08, deep), 0.12, 0.05);
    p.panel(p.cell(3, 2), 0.16, 0.06);
    for (const i of [0, 9]) p.panel(p.cell(2, i), 0.13, 0.06, 0.05);
    for (const i of [0, 9]) p.cell(0, i).mat = second;
    p.seam([0, -2.8, 0], [0, 1, 0.3], 0.16, accent, (n) => n[2] > -0.6);
    p.wedge(0, -1, 0.62, 0.2);
    return hollow(p, 0.12, 0.2);
  });
  b.sides("knee", () => {
    const p = hull([{ y: -2.6, w: 0.6, d: 0.5, z: -0.92, c: 0.12 }, { y: -1.9, w: 0.96, d: 0.8, z: -1.28, c: 0.18 }, { y: -1.2, w: 0.8, d: 0.5, z: -0.98, c: 0.16 }], second);
    p.vent(p.pick([0, 0.2, -1], "r1"), [0, 1, 0], 4, 0.12, trim, deep);
    return p;
  });
  b.sides("knee", () => bell(0.3, 0.55).turn(0.35, 0, 0).move(0, -2.3, -1.15), {}, false);
  b.nozzle("knee", [0, -2.85, -1.35], [0, -0.94, -0.34], 0.28, "leg");
  b.sides("knee", () => {
    const p = slab([[-0.7, 0.5], [0.2, 0.62], [0.42, 0.1], [0.2, -1.3], [-0.2, -2.05], [-0.62, -1.2]], 0.2, main, { inset: 0.07 });
    p.panel(p.pick([1, 0, 0]), 0.12, 0.04, 0.04, accent);
    return p.turn(0, 0, 0.03).scale(1, 1, 1.35).move(0.94, -1.3, -0.4);
  }, { bevel: 0.03 });

  b.sides("ankle", () => lathe([[0.16, -0.52], [0.36, -0.46], [0.4, -0.1], [0.4, 0.1], [0.36, 0.46], [0.16, 0.52]], 18, frame, "x"), {}, false);
  b.sides("ankle", () => hull([{ y: -0.75, w: 0.7, d: 1.2, c: 0.16 }, { y: -0.1, w: 0.6, d: 0.7, c: 0.16 }], frame), {}, false);
  b.sides("ankle", () => {
    const p = slab([[0.24, -0.42], [0.34, 0.2], [0.56, 0.32], [0.92, -0.08], [0.98, -0.42]], 1.12, main, { inset: 0.1, shoulder: 0.08 });
    return p;
  }, { bevel: 0.035 });
  b.sides("ankle", () => {
    const p = slab([[-1.3, -1.32], [0.98, -1.32], [1.0, -0.72], [0.9, -0.36], [-0.7, -0.36], [-1.16, -0.62], [-1.4, -1.0]], 1.16, main, { inset: 0.2, shoulder: 0.16 });
    for (const d of [1, -1]) p.panel(p.pick([d, 0, 0]), 0.12, 0.05, 0.05);
    p.panel(p.pick([0, 0.3, -1]), 0.12, 0.04, 0.04);
    return p;
  });
  b.sides("ankle", () => slab([[-1.62, -1.35], [-0.7, -1.35], [-0.86, -0.78], [-1.36, -0.5], [-1.6, -0.86]], 0.5, accent, { inset: 0.14 }), {});
  b.sides("ankle", () => slab([[-1.24, -1.42], [0.92, -1.42], [0.92, -1.28], [-1.24, -1.28]], 0.98, rubber, { inset: 0.02, shoulder: 0.05 }), {}, false);
  b.sides("toe", () => {
    const p = loft([
      [[-0.56, -0.5, -0.1], [0.56, -0.5, -0.1], [0.56, -0.5, 0.6], [0.24, -0.5, 1.46], [-0.24, -0.5, 1.46], [-0.56, -0.5, 0.6]],
      [[-0.6, -0.26, -0.1], [0.6, -0.26, -0.1], [0.6, -0.26, 0.6], [0.26, -0.3, 1.52], [-0.26, -0.3, 1.52], [-0.6, -0.26, 0.6]],
      [[-0.46, 0.36, -0.1], [0.46, 0.36, -0.1], [0.42, 0.14, 0.5], [0.14, -0.16, 1.3], [-0.14, -0.16, 1.3], [-0.42, 0.14, 0.5]],
    ], main);
    p.panel(p.pick([0, 1, 0.4], "cap1"), 0.12, 0.045, 0.045);
    return p;
  });
  b.sides("toe", () => slab([[0.62, 0.16], [0.74, 0.24], [1.62, -0.2], [1.66, -0.5], [1.4, -0.5]], 0.24, accent), { bevel: 0.03 });
  b.sides("toe", () => hull([{ y: -0.6, w: 0.96, d: 1.3, z: 0.5, c: 0.2 }, { y: -0.46, w: 0.96, d: 1.3, z: 0.5, c: 0.2 }], rubber), { bevel: 0.02 }, false);
}

function sails(b: Builder): void {
  const slat = (pts: V2[], off: number, mat: number, fin: number): Poly => {
    const p = slab(pts, 0.2, mat, { inset: 0.08, shoulder: 0.07 });
    const f = p.pick([-1, 0, 0]);
    const parts = p.strips(f, [0, 1, 0.12], fin);
    for (const q of parts) p.panel(q, 0.08, 0.035, 0.04);
    p.panel(p.pick([1, 0, 0]), 0.14, 0.05, 0.05, trim);
    return p.move(off, 0, 0);
  };
  b.sides("sail", () => merge(rod([0, 0, 0.34], [0, 0, -0.34], 0.34, steel, 16), hull([{ y: -0.4, w: 0.42, d: 0.7, c: 0.1 }, { y: 0.4, w: 0.42, d: 0.6, c: 0.1 }], frame)), {}, false);
  b.sides("sail", () => merge(
    lathe([[0.3, -0.62], [0.56, -0.56], [0.6, -0.36], [0.6, 0.36], [0.56, 0.56], [0.3, 0.62]], 20, frame, "z"),
    lathe([[0.2, -0.7], [0.32, -0.68], [0.32, 0.68], [0.2, 0.7]], 6, brass, "z"),
    tube([[0.1, 0, 0], [0.75, 0.18, -0.18], [1.5, 0.1, -0.62]], 0.34, frame, 12),
    piston([0.1, -0.62, -0.3], [1.55, -2.1, -0.85], 0.17),
    piston([0.1, -0.5, 0.2], [1.75, -1.2, -0.5], 0.12),
  ), { bevel: 0.02 }, false);
  const place = (p: Poly): Poly => p.scale(1, 1.03, 1.3).turn(0, -1.05, 0.2).move(1.25, 0.3, -0.5);
  b.sides("sail", () => place(merge(
    slat([[-0.55, 2.0], [0.25, 1.75], [0.72, 0.5], [0.95, -2.0], [-1.5, -1.7], [-1.25, 0.3]], 0, main, 2),
    slat([[0.92, -1.5], [1.18, -3.2], [1.0, -5.0], [-1.72, -4.6], [-1.72, -3.0], [-1.45, -1.2]], -0.2, main, 3),
    slat([[0.98, -4.5], [0.78, -6.7], [0.42, -8.7], [-1.0, -7.8], [-1.56, -5.8], [-1.66, -4.1]], -0.4, main, 3),
  )), { bevel: 0.03 });
  b.sides("sail", () => place(merge(
    slab([[0.62, 1.7], [0.82, 1.7], [1.42, -1.5], [1.42, -4.4], [0.72, -8.9], [0.52, -8.6], [1.0, -4.4], [0.98, -1.5]], 0.34, accent, { inset: 0.1 }),
  ).move(-0.16, 0, 0)), { bevel: 0.03 });
  b.sides("sail", () => place(merge(
    tube([[0.22, 1.2, -0.1], [0.24, -2, -0.2], [0.12, -5, -0.2], [-0.1, -7.6, -0.1]], 0.13, frame, 10),
    ...[0.3, -1.9, -4.5, -6.6].map((y) => hull([{ y: y - 0.14, w: 0.26, d: 1.7, z: -0.25, c: 0.08 }, { y: y + 0.14, w: 0.26, d: 1.7, z: -0.25, c: 0.08 }], steel)),
    piston([0.3, 0.2, -0.7], [0.2, -1.8, -0.8], 0.1),
  )), {}, false);
  b.sides("sail", () => place(merge(...[-5.4, -6.3, -7.2].map((y, i) => bell(0.24, 0.42, frame, 14).turn(0.7, 0, 0).move(-0.15, y, -1.3 + i * 0.12)))), {}, false);
  for (const y of [-5.4, -7.0]) b.nozzle("sail", [2.6 + (y + 5.4) * -0.18, y + 0.1, -1.4], [0.35, -0.6, -0.7], 0.32, "sail");

  b.sides("jib", () => {
    const p = slab([[-0.55, 0.4], [0.25, 0.25], [0.75, -3.0], [0.1, -7.1], [-1.1, -6.0], [-1.45, -2.4]], 0.16, accent, { inset: 0.06, shoulder: 0.05 });
    for (const q of p.strips(p.pick([-1, 0, 0]), [0, 1, 0.1], 5)) p.panel(q, 0.08, 0.03, 0.035);
    for (const q of p.strips(p.pick([1, 0, 0]), [0, 1, 0.1], 3)) p.panel(q, 0.1, 0.03, 0.035, trim);
    return p.scale(1, 1.04, 1.24).turn(0, -1.2, 0.08).move(0.75, 0.1, -0.7);
  }, { bevel: 0.025 });
}

export function rifle(): Poly[] {
  const body = slab([[-1.7, -0.32], [-1.72, 0.22], [-0.9, 0.42], [1.4, 0.46], [2.0, 0.2], [2.0, -0.26], [1.1, -0.42], [-0.9, -0.36]], 0.52, gun, { inset: 0.13, shoulder: 0.13 });
  for (const d of [1, -1]) {
    const f = body.pick([d, 0, 0]);
    const parts = body.strips(f, [0, 0, 1], 3);
    for (const q of parts) body.panel(q, 0.07, 0.04, 0.04);
  }
  const shroud = slab([[1.0, -0.2], [1.0, 0.36], [3.9, 0.3], [4.4, 0.12], [4.4, -0.12], [3.7, -0.24]], 0.44, main, { inset: 0.13, shoulder: 0.13 });
  for (const d of [1, -1]) {
    const parts = shroud.strips(shroud.pick([d, 0, 0]), [0, 0, 1], 5);
    parts.forEach((q, i) => (i % 2 ? shroud.recess(q, 0.06, 0.1, deep) : shroud.panel(q, 0.06, 0.03, 0.03)));
  }
  const barrel = lathe([[0.16, 3.5], [0.16, 5.6], [0.21, 5.66], [0.21, 5.9], [0.15, 5.96], [0.15, 6.3], [0.25, 6.36], [0.27, 6.5], [0.27, 7.05], [0.22, 7.12], [0.14, 7.12], [0.14, 6.7]], 18, steel, "z");
  const under = rod([0, -0.24, 2.4], [0, -0.24, 5.4], 0.08, frame, 10);
  const scope = merge(lathe([[0.18, -0.55], [0.21, -0.5], [0.21, 0.5], [0.26, 0.56], [0.26, 0.8], [0.18, 0.8], [0.17, 0.72]], 16, frame, "z").move(0, 0.82, 0.2), lathe([[0.01, 0.73], [0.17, 0.74]], 16, eye, "z").move(0, 0.82, 0.2), hull([{ y: 0.38, w: 0.18, d: 0.7, z: 0.1, c: 0.04 }, { y: 0.68, w: 0.18, d: 0.5, z: 0.1, c: 0.04 }], gun));
  const grip = hull([{ y: -1.0, w: 0.24, d: 0.36, z: -0.1, c: 0.07 }, { y: -0.3, w: 0.26, d: 0.4, z: 0, c: 0.07 }], rubber);
  const mag = slab([[0.55, -0.3], [1.15, -0.3], [1.35, -1.12], [0.8, -1.2]], 0.34, accent, { inset: 0.08 });
  mag.panel(mag.pick([1, 0, 0]), 0.08, 0.03, 0.03);
  mag.panel(mag.pick([-1, 0, 0]), 0.08, 0.03, 0.03);
  const stock = slab([[-1.6, -0.3], [-1.6, 0.18], [-2.7, 0.16], [-2.9, -0.62], [-2.6, -0.72], [-2.2, -0.36]], 0.36, main, { inset: 0.1 });
  const guard = tube([[0, -0.36, 0.5], [0, -0.74, 0.42], [0, -0.82, 0.1], [0, -0.7, -0.06]], 0.045, frame, 8);
  return [body, shroud, barrel, under, scope, grip, mag, stock, guard];
}

function weapons(b: Builder): void {
  const toHand = (p: Poly): Poly => p.move(0, 0.55, 0).turn(Math.PI / 2, 0, 0);
  for (const p of rifle()) b.armor("gun", toHand(p), { bevel: 0.025 });
  b.muzzles.gun = { bone: "gun", at: [0, -7.15, 0.55] };
  const hilt = merge(lathe([[0.12, -0.85], [0.19, -0.8], [0.19, 0.62], [0.27, 0.7], [0.27, 0.95], [0.18, 1.02]], 14, gun, "z"), lathe([[0.2, -0.42], [0.23, -0.4], [0.23, -0.2], [0.2, -0.18]], 14, brass, "z"));
  b.armor("blade", hilt, { bevel: 0.015 });
  b.muzzles.blade = { bone: "blade", at: [0, 0, 1.02] };
  const sh = slab([[-0.95, 2.1], [0.75, 2.5], [1.25, 1.2], [0.95, -2.2], [0.05, -3.9], [-0.85, -2.5], [-1.2, 0.3]], 0.34, main, { inset: 0.16, shoulder: 0.14, back: 0.1, backShoulder: 0.08 });
  const f = sh.pick([1, 0, 0]);
  const [up, low] = sh.cut(f, [0, 0.5, 0], [0, 1, 0.3]);
  sh.panel(up!, 0.12, 0.05, 0.05);
  const [a, c] = sh.cut(low!, [0, -1.6, 0], [0, 1, -0.4]);
  sh.panel(a!, 0.12, 0.05, 0.05);
  if (c) sh.panel(c, 0.1, 0.05, 0.05, accent);
  sh.panel(sh.pick([-1, 0, 0]), 0.2, 0.08, 0.06, frame);
  b.armor("shield", sh.move(0.4, 0, 0));
  b.armor("shield", slab([[-0.14, 1.9], [0.18, 1.9], [0.24, 0.2], [0.05, -3.2], [-0.1, 0.2]], 0.26, accent).move(0.56, 0, 0), { bevel: 0.03 });
  b.frame("shield", merge(rod([-0.35, 0.3, 0], [0.3, 0.3, 0], 0.18, steel), rod([-0.35, -0.4, 0], [0.3, -0.4, 0], 0.18, steel), hull([{ y: -0.7, w: 0.24, d: 0.6, x: -0.08, c: 0.06 }, { y: 0.6, w: 0.24, d: 0.6, x: -0.08, c: 0.06 }], frame)));
}
