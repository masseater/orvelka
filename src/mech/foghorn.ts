import { Builder, MAT, type MechModel, type Palette } from "./build.ts";
import { type Dims, box, chassis, ring, shoes, side, toHand } from "./chassis.ts";
import { bell, bolts, disc, grille, hollow, hose, merge, rod } from "./kit.ts";
import { type Poly, type V2, type V3, hull, keel, lathe, loft, slab, sym, tube } from "./poly.ts";

export const FOGHORN_PAINT: Palette = {
  [MAT.main]: { color: 0x8c979d, rough: 0.4, metal: 0.05 },
  [MAT.second]: { color: 0x2f3a40, rough: 0.6, metal: 0.05 },
  [MAT.accent]: { color: 0xe4b51e, rough: 0.4, metal: 0 },
  [MAT.frame]: { color: 0x34363a, rough: 0.5, metal: 0.55 },
  [MAT.steel]: { color: 0xa4a7a8, rough: 0.3, metal: 0.92 },
  [MAT.rubber]: { color: 0x1c1d20, rough: 0.88, metal: 0 },
  [MAT.eye]: { color: 0xffe37a, rough: 0.15, metal: 0, glow: 1 },
  [MAT.heat]: { color: 0x2a2320, rough: 0.6, metal: 0.4, glow: 2 },
  [MAT.trim]: { color: 0x5d676c, rough: 0.5, metal: 0.25 },
  [MAT.brass]: { color: 0xc58f3e, rough: 0.22, metal: 0.98 },
  [MAT.mark]: { color: 0xf0ece0, rough: 0.6, metal: 0 },
  [MAT.gun]: { color: 0x41454a, rough: 0.4, metal: 0.65 },
  [MAT.edge]: { color: 0x7c1d1a, rough: 0.5, metal: 0.1 },
  [MAT.deep]: { color: 0x121416, rough: 0.8, metal: 0.2 },
};

const { main, second, accent, frame, steel, eye, trim, brass, gun, deep, edge } = MAT;

const D: Dims = {
  sole: 1.2, shin: [0.08, -3.55, -0.1], thigh: [0.08, -3.2, 0.05], hip: [1.4, -0.4], waist: 0.8, chest: 0.95, neck: [0.15, 2.95, 0.55], head: [0, 0.4, 0.15],
  pauldron: [2.15, 2.2, -0.05], shoulder: [3.0, 1.8, -0.05], upper: 2.35, fore: 2.4, hand: 1.08, limb: 1.08, toe: [-0.8, 0.98], skirtF: [0.8, 0.42, 1.05], skirtS: [1.72, 0.36, 0], skirtB: [0, 0.4, -1.05], core: 1.15,
};

function horn(r0: number, r1: number, len: number, out: number, inside: number): Poly {
  const prof: V2[] = [];
  const n = 12;
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    prof.push([r0 + (r1 - r0) * t ** 2.6, len * t]);
  }
  prof.push([r1 + 0.1, len + 0.06], [r1 + 0.06, len + 0.18], [r1 - 0.12, len + 0.14]);
  for (let i = n - 1; i >= 2; i--) {
    const t = i / n;
    prof.push([Math.max(0.05, (r0 + (r1 - r0) * t ** 2.6) * 0.92 - 0.06), len * t + 0.02]);
  }
  const p = lathe(prof, 30, out, "z");
  for (const f of p.faces) {
    const k = Number(f.tag.slice(1));
    if (f.tag === "cap1" || k >= n + 3) f.mat = f.tag === "cap1" ? deep : inside;
    if (k >= n && k < n + 3) f.mat = brass;
  }
  return p;
}

export function foghorn(): MechModel {
  const b = new Builder("foghorn", FOGHORN_PAINT, 211);
  chassis(b, D);
  b.joint("bugle", "chest", [-2.7, 4.3, -1.5]);
  b.joint("piper", "chest", [1.75, 3.3, -2.0]);
  b.joint("gun", "wristR", [0.54, -0.67, 0]);
  body(b);
  head(b);
  horns(b);
  arms(b);
  hips(b);
  legs(b);
  megaphone(b);
  b.reshape({ chest: [1.16, 1.08, 1.12], pelvis: [1.12, 1, 1.08], hip: [1.12, 0.84, 1.08], knee: [1.12, 0.84, 1.1], shoulder: [1.08, 1.12, 1.08], elbow: [1.16, 1.08, 1.16] });
  return b.finish(17.6);
}

function body(b: Builder): void {
  const c = lathe([[1.0, -0.3], [1.5, 0.1], [1.66, 0.5], ...[0.62, 0.98, 1.34, 1.7, 2.06].flatMap((y): V2[] => [[1.66, y], [1.8, y + 0.06], [1.8, y + 0.2], [1.66, y + 0.26]]), [1.66, 2.42], [1.5, 2.8], [1.0, 3.02]], 36, main, "y").scale(1.1, 1, 0.92).move(0, 0, 0.08);
  c.seam([0, 0.42, 0], [0, 1, 0.05], 0.16, second, (n) => n[2] > -0.8);
  b.armor("chest", hollow(c, 0.14, 0.2, ["cap0"]), { bevel: 0.02 });
  b.armor("chest", merge(...[-0.72, 0, 0.72].map((x) => grille(0.56, 1.44, 0.4, 7, main, steel).move(x, 1.5, 1.68 - Math.abs(x) * 0.12))), { bevel: 0.03 });
  b.sides("chest", () => slab([[0.0, 2.3], [1.3, 2.3], [1.7, 1.9], [1.5, 0.5], [1.2, 0.5], [1.32, 1.76], [1.1, 2.02], [0.0, 2.02]], 0.3, accent, { axis: "z", inset: 0.08 }).turn(-0.05, 0.12, 0).move(0, 0.1, 1.56), { bevel: 0.03 });
  b.sides("chest", () => merge(lathe([[0.3, -1.5], [0.6, -1.36], [0.7, -1.1], [0.7, 1.1], [0.6, 1.36], [0.3, 1.5]], 22, second, "y").seam([0, 0.6, 0], [0, 1, 0], 0.12, accent).seam([0, -0.6, 0], [0, 1, 0], 0.12, accent), lathe([[0.16, 1.45], [0.24, 1.55], [0.24, 1.8], [0.14, 1.86]], 12, brass, "y")).move(0.74, 1.35, -2.0), { bevel: 0.02 });
  b.frame("chest", box([[0.0, 2.2, 0.5, -1.5], [1.4, 2.6, 0.6, -1.6], [2.8, 2.0, 0.5, -1.5]], frame));
  b.frame("chest", merge(hose([[0.74, 2.95, -2.0], [0.3, 3.6, -2.3], [-0.9, 3.7, -2.4], [-1.8, 3.5, -2.2]], 0.16), hose([[-0.74, 2.95, -2.0], [-0.9, 3.3, -2.4], [-1.4, 3.3, -2.5], [-1.9, 3.3, -2.3]], 0.16)), { bevel: 0.01 });
  b.sides("chest", () => bell(0.44, 0.9).turn(0.45, 0, 0).move(0.8, 0.0, -1.7), {}, false);
  b.nozzle("chest", [0.8, -0.8, -2.1], [0, -0.9, -0.43], 0.42, "back");
  b.nozzle("chest", [-0.8, -0.8, -2.1], [0, -0.9, -0.43], 0.42, "back");
}

function head(b: Builder): void {
  b.frame("head", box([[-0.1, 0.84, 1.0], [0.3, 1.06, 1.2], [1.2, 0.98, 1.1]], deep));
  b.armor("head", loft([sym(-0.3, [[0, 1.0], [0.46, 0.86], [0.6, 0.2], [0, 0.1]]), sym(0.1, [[0, 1.24], [0.62, 1.0], [0.78, 0.2], [0, 0.1]]), sym(0.5, [[0, 1.16], [0.62, 0.94], [0.78, 0.2], [0, 0.1]])], second), { bevel: 0.03 });
  b.armor("head", merge(...[-0.3, -0.1, 0.1, 0.3].map((x) => box([[-0.12, 0.09, 0.12, 1.2 - Math.abs(x) * 0.4, x], [0.36, 0.09, 0.12, 1.24 - Math.abs(x) * 0.4, x]], steel))), { bevel: 0.01 });
  b.sides("head", () => slab([[0.08, 0.6], [0.66, 0.66], [0.62, 0.9], [0.08, 0.8]], 0.12, eye, { axis: "z", inset: 0.025 }).turn(0, 0.42, 0).move(0.03, 0, 0.88), { bevel: 0.01 }, false);
  const cap = loft([sym(0.9, [[0, 1.2], [0.68, 0.96], [0.92, 0.06], [0.68, -0.86], [0, -1.0]]), sym(1.24, [[0, 1.16], [0.66, 0.92], [0.9, 0.04], [0.66, -0.88], [0, -1.04]]), sym(1.66, [[0, 0.66], [0.42, 0.52], [0.6, -0.06], [0.44, -0.66], [0, -0.8]])], main);
  cap.panel(cap.pick([0, 1, 0]), 0.14, 0.05, 0.05, accent);
  b.armor("head", cap, { bevel: 0.03 });
  b.sides("head", () => merge(disc(0.52, 0.36, main), ring(0.62, 0.3, 0.14, accent, "x", 24)).move(0.98, 0.6, -0.05), { bevel: 0.012 });
}

function horns(b: Builder): void {
  b.frame("bugle", merge(disc(0.7, 1.0, frame), rod([0, -0.1, 0], [0.7, -2.1, 0.0], 0.34, steel, 14)));
  const big = horn(0.55, 2.5, 5.2, main, edge);
  for (const z of [0.7, 1.5, 2.3]) big.seam([0, 0, z], [0, 0, 1], 0.12, brass, (n) => Math.abs(n[2]) < 0.6);
  b.armor("bugle", merge(big, lathe([[0.4, -2.5], [0.66, -2.3], [0.66, -0.6], [0.58, 0.1]], 22, second, "z").seam([0, 0, -1.4], [0, 0, 1], 0.5, accent)).scale(0.9, 0.9, 0.94).turn(-0.32, -0.08, 0).move(0, 0.75, 0.2), { bevel: 0.02 });
  b.armor("bugle", merge(...[0, 1.571, 3.14, 4.712].map((a) => rod([Math.cos(a) * 0.62, Math.sin(a) * 0.62, 0.4], [Math.cos(a) * 1.75, Math.sin(a) * 1.75, 4.6], 0.07, steel, 6))).scale(0.9, 0.9, 0.94).turn(-0.32, -0.08, 0).move(0, 0.75, 0.2), { bevel: 0.01 });
  b.frame("piper", merge(disc(0.46, 0.7, frame), rod([0, 0, 0], [-0.3, -0.9, 0], 0.2, steel, 12)));
  for (const [y, z, k] of [[0.5, 0, 1], [1.35, -0.2, 0.76]] as const) b.armor("piper", horn(0.3 * k, 1.05 * k, 2.6 * k, second, accent).turn(-0.2, 0.2, 0).move(0, y, z), { bevel: 0.015 });
  b.muzzles.bugle = { bone: "bugle", at: [-0.4, 2.35, 4.9] };
  b.muzzles.packL = { bone: "piper", at: [0.5, 1.0, 2.6] };
  b.muzzles.packR = { bone: "piper", at: [0.4, 1.7, 1.8] };
}

function arms(b: Builder): void {
  b.sides("pauldron", () => {
    const p = loft([
      side(0.1, [[0.95, -0.4], [1.05, 0.5], [0.8, 0.8], [-0.8, 0.8], [-1.1, 0.5], [-1.0, -0.4]]), side(0.9, [[1.1, -1.0], [1.2, 0.5], [0.9, 0.84], [-0.96, 0.84], [-1.26, 0.5], [-1.15, -1.0]]), side(1.7, [[1.0, -1.3], [1.1, 0.0], [0.8, 0.42], [-0.86, 0.42], [-1.16, 0.0], [-1.05, -1.3]]), side(1.9, [[0.8, -1.2], [0.9, -0.1], [0.62, 0.2], [-0.68, 0.2], [-0.96, -0.1], [-0.85, -1.2]]),
    ], main);
    for (const k of [0, 1]) p.recess(p.cell(k, 5), 0.12, 0.3, deep);
    for (const [i, q] of p.strips(p.pick([1, 0, 0], "cap1"), [0, 1, 0], 4).entries()) if (i % 2) q.mat = accent;
    p.seam([0.6, 0, 0], [1, 0, 0], 0.1, second);
    return p;
  }, { bevel: 0.05 });
  b.sides("shoulder", () => {
    const p = keel([{ y: -1.92, w: 1.0, d: 1.06, x: 0.12, c: 0.24, k: 0.04 }, { y: -1.4, w: 1.12, d: 1.2, x: 0.1, c: 0.28, k: 0.06 }, { y: -0.75, w: 0.94, d: 1.0, x: 0.06, c: 0.24, k: 0.04 }], second);
    return hollow(p, 0.12, 0.16);
  });
  b.sides("elbow", () => {
    const p = hull([{ y: -2.24, w: 1.24, d: 1.36, x: 0.04, c: 0.24 }, { y: -1.9, w: 1.44, d: 1.6, x: 0.05, c: 0.28 }, { y: -0.7, w: 1.5, d: 1.7, x: 0.07, z: -0.06, c: 0.3 }, { y: -0.3, w: 1.22, d: 1.36, x: 0.06, z: -0.1, c: 0.26, tilt: 0.2 }], main);
    p.vent(p.pick([1, 0, 0], "r1"), [0, 1, 0], 5, 0.12, trim, deep);
    p.seam([0, -1.76, 0], [0, 1, 0], 0.12, accent);
    return hollow(p, 0.12, 0.2);
  });
  b.muzzles.palm = { bone: "wristL", at: [0, -1.0, 0.3] };
}

function hips(b: Builder): void {
  b.armor("pelvis", hollow(loft([sym(0.3, [[0, 1.18], [0.98, 0.98], [1.3, 0.36], [1.3, -0.6], [0.86, -1.06], [0, -1.14]]), sym(0.84, [[0, 1.08], [0.9, 0.9], [1.2, 0.34], [1.2, -0.56], [0.8, -0.98], [0, -1.06]])], second), 0.1, 0.12, ["cap1"]));
  b.armor("pelvis", box([[-1.0, 0.5, 0.5, 0.86], [-0.2, 0.9, 0.7, 1.1], [0.5, 1.0, 0.7, 1.16]], accent));
  b.sides("skirtF", () => {
    const p = box([[-2.2, 0.9, 0.26, 0.36, 0.2], [-1.9, 1.2, 0.32, 0.34, 0.2], [-0.5, 1.2, 0.34, 0.16, 0.14], [0.2, 1.0, 0.28, 0, 0.1]], main);
    p.panel(p.pick([0, 0, 1], "r1"), 0.16, 0.06, 0.05);
    p.seam([0, -1.7, 0], [0, 1, 0], 0.14, accent);
    return p;
  });
  b.sides("skirtS", () => {
    const p = box([[-2.5, 0.3, 1.3, 0, 0.6], [-2.2, 0.4, 1.7, 0, 0.56], [-0.6, 0.44, 1.8, 0, 0.36], [0.2, 0.36, 1.5, 0, 0.26]], main);
    p.vent(p.pick([1, 0, 0], "r1"), [0, 1, 0], 4, 0.1, trim, deep);
    return p;
  });
  const bk = box([[-2.6, 1.5, 0.28, -0.6], [-2.2, 2.0, 0.34, -0.52], [-0.5, 1.8, 0.36, -0.2], [0.2, 1.5, 0.28, -0.08]], main);
  bk.panel(bk.pick([0, 0, -1], "r1"), 0.2, 0.06, 0.05, second);
  b.armor("skirtB", bk);
}

function legs(b: Builder): void {
  b.sides("hip", () => {
    const p = hull([{ y: -2.6, w: 1.16, d: 1.24, x: 0.06, z: 0.08, c: 0.22 }, { y: -2.2, w: 1.44, d: 1.56, x: 0.08, z: 0.1, c: 0.28 }, { y: -0.7, w: 1.56, d: 1.74, x: 0.09, z: 0.1, c: 0.32 }, { y: -0.3, w: 1.3, d: 1.42, x: 0.06, z: 0.06, c: 0.28, tilt: 0.1 }], main);
    p.panel(p.pick([1, 0, 0], "r1"), 0.2, 0.07, 0.06);
    p.panel(p.pick([0, 0, 1], "r1"), 0.2, 0.07, 0.06, second);
    p.wedge(-3.2, -1, 0.5, 0.12).wedge(0, 1, 1, 0.4);
    return hollow(p, 0.14, 0.2);
  }, { bevel: 0.05 });
  b.sides("knee", () => box([[-1.0, 0.8, 0.5, 0.86, 0.04], [-0.3, 1.1, 0.7, 1.0, 0.04], [0.5, 1.0, 0.6, 1.04, 0.04], [0.8, 0.7, 0.4, 0.98, 0.04]], accent), { bevel: 0.045 });
  b.sides("knee", () => {
    const p = hull([{ y: -1.4, w: 1.62, d: 1.9, x: 0.07, z: -0.18, c: 0.4 }, { y: -1.1, w: 1.72, d: 2.0, x: 0.07, z: -0.2, c: 0.44 }, { y: -0.4, w: 1.3, d: 1.46, x: 0.05, z: -0.24, c: 0.3, tilt: 0.2 }], main);
    p.wedge(0, -1, 0.6, 0.22);
    return hollow(p, 0.16, 0.1);
  }, { bevel: 0.05 });
  b.sides("knee", () => merge(...([[0.5, 0.34, -3.05], [-0.38, 0.34, -2.75], [0.06, -0.66, -3.3]] as const).map(([x, z, y]) =>
    lathe([[0.4, y], [0.56, y + 0.05], [0.56, y + 0.24], [0.42, y + 0.36], [0.42, -1.34]], 18, main, "y").seam([0, y + 0.7, 0], [0, 1, 0], 0.12, accent).move(x, 0, z))), { bevel: 0.015 });
  b.sides("knee", () => merge(...([[0.5, 0.74], [-0.38, 0.74]] as const).map(([x, z]) => box([[-1.95, 0.24, 0.14, z], [-1.6, 0.34, 0.14, z]], deep).move(x, 0, 0))), { bevel: 0.01 });
  b.sides("knee", () => box([[-2.5, 1.5, 1.7, -0.12, 0.06], [-2.3, 1.5, 1.7, -0.12, 0.06]], second, 0.3), { bevel: 0.03 });
  b.sides("knee", () => bell(0.34, 0.6).turn(0.4, 0, 0).move(0, -1.9, -1.24), {}, false);
  b.nozzle("knee", [0, -2.5, -1.5], [0, -0.92, -0.39], 0.32, "leg");
  shoes(b, D, { w: 1.6, heel: 1.4, front: 1.0, top: -0.22, toe: 1.4, tip: 0.62, mat: second, cap: main });
}

function megaphone(b: Builder): void {
  const m = horn(0.42, 1.18, 2.7, accent, edge).move(0, 0, 2.6);
  const drum = hull([{ y: -0.5, w: 0.9, d: 3.4, z: 0.7, c: 0.18 }, { y: 0.6, w: 0.9, d: 3.4, z: 0.7, c: 0.18 }], main);
  for (const d of [1, -1]) drum.vent(drum.pick([d, 0, 0]), [0, 0, 1], 6, 0.1, trim, deep);
  const grip = slab([[-0.2, -0.4], [0.2, -0.4], [0.1, -1.2], [-0.32, -1.2]], 0.32, MAT.rubber, { inset: 0.05 });
  const tank = merge(lathe([[0.24, -0.9], [0.4, -0.8], [0.4, 0.8], [0.24, 0.9]], 16, second, "z").move(0, -0.95, 1.4), tube([[0, -0.95, 2.2], [0, -0.9, 2.6], [0, -0.4, 2.7]], 0.08, brass, 8), bolts([[0, 0.62, 0.2], [0, 0.62, 1.4]] as V3[], 0.1, "y", steel));
  for (const p of [m, drum, grip, tank]) b.armor("gun", toHand(p), { bevel: 0.02 });
  b.frame("gun", toHand(lathe([[0.02, 2.5], [0.4, 2.7]], 16, gun, "z")));
  b.muzzles.gun = { bone: "gun", at: [0, -5.4, 0.55] };
  b.muzzles.fore = { bone: "gun", at: [-0.1, -2.3, 0] };
}
