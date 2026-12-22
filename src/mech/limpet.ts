import { Builder, MAT, type MechModel, type Palette } from "./build.ts";
import { type Dims, box, chassis, ring } from "./chassis.ts";
import { bell, bolts, hollow, merge, rod } from "./kit.ts";
import { type Poly, type V2, type V3, keel, lathe, loft, slab, sym, tube } from "./poly.ts";

export const LIMPET_PAINT: Palette = {
  [MAT.main]: { color: 0x59602c, rough: 0.55, metal: 0 },
  [MAT.second]: { color: 0xc9c2a8, rough: 0.82, metal: 0 },
  [MAT.accent]: { color: 0xe07b94, rough: 0.5, metal: 0 },
  [MAT.frame]: { color: 0x3a3833, rough: 0.5, metal: 0.5 },
  [MAT.steel]: { color: 0x98948a, rough: 0.36, metal: 0.9 },
  [MAT.rubber]: { color: 0x1f1e1b, rough: 0.9, metal: 0 },
  [MAT.eye]: { color: 0xffb0c4, rough: 0.15, metal: 0, glow: 1 },
  [MAT.heat]: { color: 0x2a2320, rough: 0.6, metal: 0.4, glow: 2 },
  [MAT.trim]: { color: 0x6b6a4c, rough: 0.6, metal: 0.15 },
  [MAT.brass]: { color: 0xb08f55, rough: 0.34, metal: 0.95 },
  [MAT.mark]: { color: 0xeee6d2, rough: 0.6, metal: 0 },
  [MAT.gun]: { color: 0x454238, rough: 0.42, metal: 0.65 },
  [MAT.edge]: { color: 0x7d8440, rough: 0.6, metal: 0 },
  [MAT.deep]: { color: 0x151510, rough: 0.8, metal: 0.2 },
};

const { main, second, accent, frame, steel, eye, trim, brass, gun, deep, edge, rubber } = MAT;

const D: Dims = {
  sole: 1.0, shin: [0.34, -2.35, -0.05], thigh: [0.5, -2.1, 0.1], hip: [1.25, -0.3], waist: 0.6, chest: 0.75, neck: [0, 2.1, 0.55], head: [0, 0.25, 0.3],
  pauldron: [1.65, 1.6, 0.1], shoulder: [2.35, 1.25, 0.15], upper: 1.95, fore: 2.0, hand: 1.02, limb: 0.96, toe: [-0.6, 0.9], skirtF: [0.7, 0.3, 0.95], skirtS: [1.4, 0.25, 0], skirtB: [0, 0.3, -0.9], core: 1,
};

export function limpet(): MechModel {
  const b = new Builder("limpet", LIMPET_PAINT, 231);
  chassis(b, D);
  b.joint("shell", "chest", [0, 1.95, -2.2]);
  body(b);
  head(b);
  shell(b);
  arms(b);
  hips(b);
  legs(b);
  return b.finish(14.4);
}

function body(b: Builder): void {
  const c = loft([
    sym(-0.2, [[0, 1.0], [0.6, 0.84], [0.86, 0.36], [0.86, -0.46], [0.56, -0.8], [0, -0.9]]), sym(0.5, [[0, 1.36], [0.94, 1.14], [1.36, 0.46], [1.36, -0.66], [0.9, -1.06], [0, -1.14]]), sym(1.3, [[0, 1.4], [1.0, 1.18], [1.5, 0.48], [1.5, -0.76], [0.98, -1.14], [0, -1.24]]), sym(2.0, [[0, 0.98], [0.76, 0.84], [1.16, 0.36], [1.2, -0.7], [0.8, -1.0], [0, -1.08]]),
  ], second);
  for (const i of [2, 7]) c.recess(c.cell(1, i), 0.12, 0.2, deep);
  for (const i of [0, 9]) c.vent(c.cell(1, i), [0, 1, 0], 3, 0.1, trim, deep);
  c.seam([0, 0.34, 0], [0, 1, 0], 0.12, accent);
  b.armor("chest", hollow(c, 0.12, 0.18, ["cap0"]), { bevel: 0.045 });
  b.frame("chest", merge(rod([0, 1.4, -1.2], [0, 2.35, -2.5], 0.5, steel, 18), rod([0.8, 1.7, -1.0], [1.3, 3.2, -1.9], 0.14, steel, 10), rod([-0.8, 1.7, -1.0], [-1.3, 3.2, -1.9], 0.14, steel, 10)));
  const pack = box([[0.0, 1.7, 0.8, -1.3], [0.8, 2.3, 1.1, -1.45], [1.7, 2.0, 0.9, -1.35]], main);
  b.armor("chest", pack);
  b.sides("chest", () => bell(0.42, 0.8).turn(0.5, 0, 0).move(0.7, 0.05, -1.5), {}, false);
  b.nozzle("chest", [0.7, -0.64, -1.88], [0, -0.88, -0.48], 0.4, "back");
  b.nozzle("chest", [-0.7, -0.64, -1.88], [0, -0.88, -0.48], 0.4, "back");
}

function head(b: Builder): void {
  b.frame("head", box([[-0.3, 0.9, 0.9], [0.1, 1.2, 1.1], [0.6, 1.1, 1.0]], deep));
  b.armor("head", loft([sym(-0.5, [[0, 0.98], [0.4, 0.84], [0.56, 0.1], [0, -0.1]]), sym(-0.1, [[0, 1.2], [0.6, 0.98], [0.78, 0.1], [0, -0.1]]), sym(0.2, [[0, 1.06], [0.62, 0.9], [0.8, 0.1], [0, -0.1]])], second), { bevel: 0.03 });
  b.sides("head", () => merge(tube([[0.4, 0.2, 0.6], [0.6, 0.5, 1.0], [0.98, 1.5, 1.3], [1.12, 2.5, 1.3]], 0.17, main, 10), lathe([[0.22, 0], [0.34, 0.06], [0.38, 0.24], [0.34, 0.4], [0.26, 0.42]], 18, main, "z").scale(1.2).move(1.12, 2.55, 1.1)), { bevel: 0.015 });
  b.sides("head", () => lathe([[0.28, 0.4], [0.2, 0.5], [0.02, 0.54]], 16, eye, "z").scale(1.2).move(1.12, 2.55, 1.1), { bevel: 0.006 }, false);
  b.armor("head", merge(...[-0.2, 0, 0.2].map((x) => box([[-0.44, 0.1, 0.12, 1.02, x], [-0.1, 0.1, 0.14, 1.2, x]], accent))), { bevel: 0.012 });
}

function shell(b: Builder): void {
  const lay = (p: Poly): Poly => p.turn(-0.95, 0, 0);
  const spot = (x: number, y: number, z: number): V3 => [x, y * Math.cos(0.95) + z * Math.sin(0.95), z * Math.cos(0.95) - y * Math.sin(0.95)];
  const ribs = 18;
  const layers: [number, number, number][] = [[4.3, -1.35, 0.3], [4.42, -1.1, 0.34], [3.7, 0.0, 0.26], [2.7, 1.3, 0.2], [1.6, 2.7, 0.14], [0.7, 3.8, 0.06], [0.34, 4.1, 0]];
  const rim = (r: number, y: number, k: number, back: number): V3[] => Array.from({ length: ribs * 2 }, (_, i): V3 => {
    const a = (i / (ribs * 2)) * Math.PI * 2;
    const q = r + (i % 2 ? -k : k * 0.5);
    return [Math.sin(a) * q, y - Math.cos(a) * 0.1 * r * 0.2, Math.cos(a) * q * 0.96 + back];
  });
  const cone = loft(layers.map(([r, y, k], i) => rim(r, y, k, -0.12 * i)), main);
  for (const f of cone.faces) {
    if (f.tag === "r0") f.mat = second;
    if (f.tag === "r3") f.mat = edge;
    if (f.tag === "cap1") f.mat = accent;
  }
  cone.seam([0, 2.05, 0], [0, 1, 0.05], 0.1, second);
  cone.recess(cone.pick([0, -1, 0], "cap0"), 0.4, 0.95, deep);
  b.armor("shell", lay(cone).scale(0.8), { bevel: 0.05 });
  const barnacle = (a: number, y: number, r: number, k: number): Poly => merge(lathe([[k, 0], [k * 0.86, k * 0.5], [k * 0.56, k * 0.9], [k * 0.44, k * 0.88], [k * 0.36, k * 0.6]], 9, second, "y"), lathe([[0.02, k * 0.5], [k * 0.38, k * 0.5]], 9, accent, "y")).turn(0.98, 0, 0).move(0, y, r).turn(0, a, 0);
  b.armor("shell", lay(merge(barnacle(2.4, 0.55, 3.2, 0.62), barnacle(2.75, 0.2, 3.5, 0.42), barnacle(2.15, 1.3, 2.7, 0.36), barnacle(-0.7, 0.3, 3.4, 0.5), barnacle(-1.0, 0.75, 3.0, 0.34))).scale(0.8), { bevel: 0.02 });
  b.armor("shell", lay(merge(...[1, -1].map((s) => slab([[2.6, -0.62], [4.5, -1.0], [4.6, -0.7], [2.8, 0.1]], 0.4, accent, { inset: 0.1 }).turn(0, s * 0.42, 0)))).scale(0.8), { bevel: 0.03 });
  b.armor("shell", lay(merge(lathe([[0.36, 4.0], [0.46, 4.1], [0.46, 4.36], [0.3, 4.46]], 18, brass, "y").move(0, 0, -0.7), lathe([[0.02, 4.7], [0.26, 4.62], [0.26, 4.42]], 14, eye, "y").move(0, 0, -0.7))).scale(0.8), { bevel: 0.012 });
  b.frame("shell", lay(merge(ring(3.5, 0.3, 0.3, steel, "y", 36).move(0, -0.9, 0), ...[0, 1.047, 2.094].map((a) => rod([Math.sin(a) * -3.3, -0.7, Math.cos(a) * -3.3], [Math.sin(a) * 3.3, -0.7, Math.cos(a) * 3.3], 0.13, frame, 8)))).scale(0.8));
  b.muzzles.top = { bone: "shell", at: spot(0, 4.8, -0.7) };
  b.muzzles.packL = { bone: "shell", at: spot(2.6, -0.8, 2.8) };
  b.muzzles.packR = { bone: "shell", at: spot(-2.6, -0.8, 2.8) };
}

function arms(b: Builder): void {
  b.sides("pauldron", () => lathe([[0.5, -0.4], [0.9, -0.3], [1.0, 0], [0.86, 0.42], [0.5, 0.66], [0.02, 0.72]], 20, main, "x").move(0.55, -0.35, 0.05), { bevel: 0.025 });
  b.sides("shoulder", () => {
    const p = keel([{ y: -1.55, w: 0.84, d: 0.92, x: 0.12, c: 0.2, k: 0.05 }, { y: -1.1, w: 0.96, d: 1.06, x: 0.1, c: 0.24, k: 0.06 }, { y: -0.65, w: 0.82, d: 0.88, x: 0.06, c: 0.2, k: 0.04 }], second);
    return hollow(p, 0.1, 0.14);
  });
  b.sides("elbow", () => {
    const p = keel([
      { y: -1.84, w: 1.5, d: 1.7, x: 0.1, c: 0.36, k: 0.1 }, { y: -1.4, w: 1.6, d: 1.84, x: 0.12, c: 0.4, k: 0.14 }, { y: -0.7, w: 1.3, d: 1.5, x: 0.08, z: -0.05, c: 0.32, k: 0.1 }, { y: -0.2, w: 1.0, d: 1.14, x: 0.05, z: -0.08, c: 0.26, k: 0.05, tilt: 0.2 },
    ], main);
    p.panel(p.cell(1, 7), 0.16, 0.07, 0.06, edge);
    p.seam([0, -1.52, 0], [0, 1, 0], 0.1, second);
    return hollow(p, 0.14, 0.24);
  });
  b.sides("elbow", () => merge(lathe([[0.3, 0], [0.42, 0.1], [0.42, 1.9], [0.5, 1.96], [0.5, 2.3], [0.36, 2.34], [0.34, 2.1]], 18, gun, "y").seam([0, 1.2, 0], [0, 1, 0], 0.4, accent), bolts([[0, 0.5, 0.42]], 0.1, "z", steel)).turn(Math.PI, 0, 0).move(1.2, 0.1, 0.1), { bevel: 0.015 });
  b.muzzles.palm = { bone: "elbowL", at: [1.2, -2.3, 0.1] };
  b.muzzles.gunL = { bone: "elbowL", at: [1.2, -2.3, 0.1] };
  b.muzzles.gunR = { bone: "elbowR", at: [-1.2, -2.3, 0.1] };
}

function hips(b: Builder): void {
  b.armor("pelvis", hollow(loft([sym(0.1, [[0, 1.06], [0.86, 0.84], [1.16, 0.3], [1.16, -0.52], [0.74, -0.94], [0, -1.02]]), sym(0.62, [[0, 0.98], [0.8, 0.78], [1.06, 0.28], [1.06, -0.48], [0.68, -0.86], [0, -0.94]])], main), 0.1, 0.1, ["cap1"]));
  b.armor("pelvis", loft([sym(-0.9, [[0, 0.8], [0.2, 0.7], [0.26, 0.4], [0, 0.3]]), sym(-0.2, [[0, 1.24], [0.42, 1.0], [0.46, 0.4], [0, 0.3]]), sym(0.34, [[0, 1.28], [0.46, 1.02], [0.5, 0.5], [0, 0.4]])], accent));
  const scallop = (w: number, l: number, mat: number): Poly => {
    const pts: V2[] = [[-w * 0.6, 0.15], [w * 0.6, 0.15], [w, -l * 0.55], [w * 0.66, -l * 0.9], [0, -l], [-w * 0.66, -l * 0.9], [-w, -l * 0.55]];
    const p = slab(pts, 0.3, mat, { inset: 0.11 });
    p.seam([0, -l * 0.62, 0], [0, 1, 0], 0.1, second);
    return p;
  };
  b.sides("skirtF", () => scallop(0.7, 1.5, main).turn(0, -Math.PI / 2 + 0.2, 0).turn(0.16, 0, 0).move(0.1, 0, 0.12));
  b.sides("skirtS", () => scallop(0.95, 1.6, main).turn(0, 0, 0.3).move(0.34, 0, 0));
  b.armor("skirtB", scallop(1.2, 1.7, main).turn(0, Math.PI / 2, 0).turn(-0.24, 0, 0).move(0, 0, -0.16));
}

function legs(b: Builder): void {
  b.sides("hip", () => {
    const p = keel([
      { y: -1.6, w: 1.1, d: 1.2, x: 0.34, z: 0.1, c: 0.28, k: 0.05 }, { y: -1.1, w: 1.3, d: 1.5, x: 0.26, z: 0.1, c: 0.34, k: 0.1 }, { y: -0.35, w: 1.2, d: 1.3, x: 0.1, z: 0.06, c: 0.3, k: 0.06, tilt: 0.1 },
    ], second);
    p.wedge(-2.1, -1, 0.5, 0.12).wedge(0, 1, 1, 0.4);
    return hollow(p, 0.12, 0.18);
  });
  b.sides("knee", () => merge(lathe([[0.3, 0.6], [0.66, 0.66], [0.72, 0.84], [0.5, 1.14], [0.02, 1.34]], 12, main, "z"), ring(0.78, 0.24, 0.12, second, "z", 24).move(0, 0, 0.7)).move(0.02, 0.05, 0.05), { bevel: 0.02 });
  b.sides("knee", () => {
    const p = keel([
      { y: -2.15, w: 1.86, d: 2.0, x: 0.3, z: 0, c: 0.46, k: 0.1 }, { y: -1.8, w: 1.8, d: 1.96, x: 0.28, z: -0.02, c: 0.46, k: 0.12 }, { y: -0.9, w: 1.4, d: 1.66, x: 0.16, z: -0.12, c: 0.36, k: 0.1 }, { y: -0.35, w: 1.14, d: 1.3, x: 0.08, z: -0.16, c: 0.3, k: 0.05, tilt: 0.16 },
    ], main);
    for (let i = 0; i < 10; i++) p.cell(0, i).mat = second;
    p.panel(p.cell(1, 7), 0.16, 0.06, 0.05, edge);
    p.wedge(0, -1, 0.5, 0.2);
    return hollow(p, 0.16, 0.26);
  });
  b.sides("knee", () => bell(0.3, 0.44).turn(0.5, 0, 0).move(0.14, -1.1, -1.0), {}, false);
  b.nozzle("knee", [0.14, -1.5, -1.24], [0, -0.88, -0.48], 0.28, "leg");
  b.sides("ankle", () => {
    const p = lathe([[1.0, -0.86], [1.4, -0.8], [1.5, -0.66], [1.3, -0.42], [0.86, -0.16], [0.6, -0.1]], 20, main, "y").scale(0.92, 1, 1);
    p.seam([0, -0.6, 0], [0, 1, 0], 0.08, second);
    return p;
  }, { bevel: 0.025 });
  b.sides("ankle", () => lathe([[0.9, -1.0], [1.36, -1.0], [1.44, -0.92], [1.36, -0.8], [0.9, -0.8]], 24, rubber, "y").scale(0.92, 1, 1), { bevel: 0.01 }, false);
  b.sides("toe", () => slab([[0.1, -0.36], [1.0, -0.36], [1.06, -0.2], [0.5, 0.1], [0.1, 0.12]], 0.8, accent, { inset: 0.12 }), { bevel: 0.03 });
}
