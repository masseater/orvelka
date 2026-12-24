import { dot } from "../../../src/mech/vec.ts";
import { all, along, burner, core, facing, inset, lit, nuts, rod, steps, tower, twin, vent } from "../armour.ts";
import { Blueprint } from "../blueprint.ts";
import { type Cage, carve, chamfered, cleave, dent, dye, plated, shave, swollen, tag, through } from "../cage.ts";
import { HARD, M, hand } from "../kit.ts";
import { type Solid, type V2, type V3, add, cyl, move, paint, scale, sym, turn } from "../sdf.ts";
import { abdomen, flanks, hinge, skeleton } from "../skeleton.ts";

const { main, second: coal, accent: tyre, frame, eye, trim: silver, dark, gun } = M;

export const FENDER = {
  ...HARD,
  [main]: { color: 0xcf4c10, rough: 0.42, metal: 0 },
  [coal]: { color: 0x2b2d32, rough: 0.58, metal: 0.06 },
  [tyre]: { color: 0x17181b, rough: 0.84, metal: 0 },
  [silver]: { color: 0xaeb2b7, rough: 0.36, metal: 0.8 },
  [eye]: { color: 0x3fd0c0, rough: 0.2, metal: 0, glow: 0.7 },
};

export default function fender(): Blueprint {
  const b = new Blueprint("fender", 15.4, FENDER);
  b.joint("pelvis", "root", [0, 7.774, 0]);
  b.joint("waist", "pelvis", [0, 0.614, 0]);
  b.joint("chest", "waist", [0, 0.745, 0]);
  b.joint("neck", "chest", [0, 3.068, 0.307]);
  b.joint("head", "neck", [0, 0.307, 0.088]);
  b.pair("pauldron", "chest", [2.41, 2.235, 0]);
  b.pair("shoulder", "chest", [3.287, 1.753, 0]);
  b.pair("elbow", "shoulder", [0.105, -2.016, 0]);
  b.pair("wrist", "elbow", [0, -2.191, 0.018]);
  b.pair("fingers", "wrist", [-0.065, -0.978, 0]);
  b.pair("tips", "fingers", [0, -0.761, 0]);
  b.pair("hip", "pelvis", [1.402, -0.263, 0]);
  b.pair("knee", "hip", [0.088, -3.408, 0.053]);
  b.pair("cuff", "hip", [0.088, -3.408, 0.053]);
  b.pair("ankle", "knee", [0.088, -3.051, -0.088]);
  b.pair("toe", "ankle", [0, -0.684, 0.92]);
  b.pair("skirtF", "pelvis", [0.789, 0.307, 1.096]);
  b.pair("skirtS", "pelvis", [1.709, 0.263, 0]);
  b.joint("skirtB", "pelvis", [0, 0.307, -1.052]);
  skeleton(b, 1.02);
  hips(b);
  skirts(b);
  chest(b);
  back(b);
  helm(b);
  shoulders(b);
  arm(b);
  fist(b);
  thigh(b);
  shin(b);
  foot(b);
  b.muzzles.palm = { bone: "wristL", at: [0, -0.876, 0.263] };
  b.muzzles.fistR = { bone: "wristR", at: [0, -1.052, 0] };
  return b;
}

type Cut = ReturnType<typeof through>;
const flat = (y: number, k = 0, x = 0): Cut => through([k, 1, 0], [x, y, 0]);
const rows = (...ys: readonly number[]): Cut[] => ys.map((y) => flat(y));
const pad = (c: Cage, ...cuts: readonly Cut[]): Solid => add(...steps(dye(c, all, tyre), 0.055, ...cuts).map((q) => plated(q, 0.035)), core(c, 0.09, dark));
const fore = (c: Cage): Cage => ({ p: c.p.map(([x, y, z]): V3 => [-z, y, x]), f: c.f });

interface Plate { y1: number; y0: number; w: number; x0: number; x1: number; tip?: number; drop?: number; lean?: number }
const shield = ({ y1, y0, w, x0, x1, tip = 0.56, drop = 0.42, lean = 0.4 }: Plate, ink: number): Cage => carve({
  side: [[-w * 0.66, y1], [w * 0.66, y1], [w, y1 - w * 0.6], [w * 0.94, y0 + w * 0.7], [w * tip, y0], [-w * tip, y0], [-w * 0.94, y0 + w * 0.7], [-w, y1 - w * 0.6]],
  front: [[x0, y1], [x1 - lean, y1], [x1, y1 - w * 0.55], [x1, y0 + w * 0.7], [x1 - lean * 0.85, y0], [x0, y0]],
  top: [[x0, -w], [x0, w], [x1 - drop, w], [x1, 0.14], [x1, -0.14], [x1 - drop, -w]],
}, ink, [x0, (y0 + y1) / 2, 0]);
const bumper = (p: Plate, ribs: number, way = (c: Cage): Cage => c): Solid => {
  const plate = chamfered(way(shield(p, main)), 0.055), g = p.w * 0.32, y1 = p.y1 - g * 1.1, y0 = p.y0 + g * 1.3, out = Math.min(0.2, p.w * 0.16);
  const face = chamfered(way(shield({ y1, y0, w: p.w - g, x0: p.x1 - 0.46, x1: p.x1 + out, tip: 0.6, drop: (p.drop ?? 0.42) * 0.72, lean: 0.16 }, tyre)), 0.045);
  return add(plated(dent(plate, (n, at, size) => size > 0.5 && Math.abs(n[1]) < 0.2 && dot(n, way({ p: [[1, 0, 0]], f: [] }).p[0]!) > 0.8 && Math.abs(at[1] - (p.y1 + p.y0) / 2) < 0.4, inset(g * 0.3, 0.05)), 0.03), pad(face, ...Array.from({ length: ribs - 1 }, (_, i) => flat(y1 - ((y1 - y0) * (i + 1)) / ribs))));
};
const damper = (l: number, r: number): Solid => add(
  plated(chamfered(rod([[0, r * 0.8], [0.1, r], [l * 0.52, r], [l * 0.58, r * 0.84]], coal), 0.02), 0.012), ...[0.12, 0.44].map((k) => plated(rod([[l * k - r * 0.12, r * 1.12], [l * k + r * 0.12, r * 1.12]], gun), 0.01)),
  plated(rod([[l * 0.55, r * 0.6], [l * 0.95, r * 0.6]], silver), 0.01), plated(chamfered(rod([[l * 0.9, r * 0.92], [l, r * 0.92]], coal), 0.02), 0.012),
);

const sector = (R: number, r: number, t: number, i: number, ink: number, g = 0.03): Cage => {
  const a = (i * Math.PI) / 4, s = Math.sin(a), c = Math.cos(a), k = Math.tan(Math.PI / 8), m = Math.SQRT1_2;
  const at = (u: number, v: number): V2 => [c * u + s * v, c * v - s * u];
  const block = carve({ front: [at(-r * k + g, r), at(-R * k + g, R), at(R * k - g, R), at(r * k - g, r)], side: [[-t, 9], [t, 9], [t, -9], [-t, -9]] }, ink);
  return [1, -1].reduce((q, z) => shave(shave(q, [s * m, c * m, z * m, (R + t * 0.3) * m]), [-s * m, -c * m, z * m, (-r + t * 0.5) * m]), block);
};
const hoop = (R: number, r: number, t: number, seam: number, skip: readonly number[] = []): Solid => add(...[0, 1, 2, 3, 4, 5, 6, 7].filter((i) => !skip.includes(i)).flatMap((i) => {
  const c = chamfered(sector(R, r, t, i, main), 0.03), a = (i * Math.PI) / 4, on = (n: V3, _: V3, size: number): boolean => size > 0.1 && (Math.abs(n[2]) > 0.95 || n[0] * Math.sin(a) + n[1] * Math.cos(a) > 0.95);
  return [plated(dent(c, on, inset((R - r) * 0.1, 0.04)), 0.022), plated(sector(R - 0.09, r + 0.07, t - 0.09, i, seam, -0.002), 0)];
}));

function hips(b: Blueprint): void {
  const apron = chamfered(carve({ front: twin([[0.6, 0.5], [0.84, 0.14], [0.76, -0.4], [0.3, -0.95]]), side: [[0.4, 0.5], [0.84, 0.5], [1.18, 0.06], [1.06, -0.42], [0.64, -0.95], [0.4, -0.95]] }, coal), 0.05);
  b.armor("pelvis", plated(facing(apron, [0, 0.1, 1], 0.1, 0.045, 0.95, 0.3), 0.028), { mat: coal, name: "apron" });
  abdomen(b, chamfered(carve({ front: twin([[0.84, 0.72], [1, 0.42], [0.84, 0.06], [0.66, -0.08]]), side: [[-0.3, 0.72], [0.66, 0.72], [0.98, 0.42], [0.82, -0.08], [-0.3, -0.08]] }, coal), 0.05), coal);
  const rump = chamfered(carve({ front: twin([[0.7, 0.5], [1, 0.1], [0.8, -0.6], [0.4, -0.86]]), side: [[-0.4, 0.5], [-0.9, 0.46], [-1.16, 0.04], [-1, -0.6], [-0.66, -0.86], [-0.4, -0.86]] }, coal), 0.05);
  b.armor("pelvis", plated(facing(rump, [0, 0.2, -1], 0.1, 0.04, 0.9, 0.4), 0.028), { mat: coal, name: "rump" });
}

function skirts(b: Blueprint): void {
  const front = chamfered(carve({
    front: [[-0.46, 0.2], [0.5, 0.2], [0.86, -0.24], [0.82, -0.86], [0.4, -1.42], [0.1, -1.42], [-0.62, -0.76], [-0.62, -0.24]],
    side: [[0, 0.2], [0.3, 0.18], [0.54, -0.3], [0.5, -0.96], [0.26, -1.42], [0.04, -1.42], [-0.02, -0.3]],
  }, coal, [0.14, 0, 0]), 0.055);
  const [upper, low] = steps(front, 0.05, flat(-0.52, -0.4, 0.14));
  b.armor("skirtF", add(plated(facing(upper!, [0, 0, 1], 0.1, 0.045, 0.85, 0.2), 0.03), pad(low!, flat(-0.86, -0.4, 0.14)), core(front, 0.1)), { mat: coal, name: "front" });
  hinge(b, "skirtF", 0.42, -0.1, 0.12);
  b.armor("skirtS", bumper({ y1: 0.34, y0: -1.78, w: 1.02, x0: 0.12, x1: 0.92 }, 3), { mat: main, name: "side" });
  b.frame("skirtS", paint(move(cyl(0.16, -0.5, 0.5, "z", 0.02), 0.06, 0.05, 0), gun), { name: "hinge" });
  const tail = chamfered(carve({ front: [[0.05, 0.2], [0.8, 0.2], [1.24, -0.36], [1.14, -1.1], [0.7, -1.6], [0.05, -1.3]], side: [[0.1, 0.2], [-0.1, 0.2], [-0.6, -0.4], [-0.64, -1.1], [-0.4, -1.6], [0.02, -1.6]] }, coal), 0.05);
  const [root, end] = steps(tail, 0.05, flat(-0.62, 0.3, 0.5));
  b.armor("skirtB", sym(add(plated(facing(root!, [0.1, 0.2, -1], 0.1, 0.045, 0.7, 0.2), 0.028), pad(end!, flat(-0.98, 0.3, 0.5)), core(tail, 0.09))), { mat: coal, name: "stern" });
  hinge(b, "skirtB", 0.7, 0.06, 0.12);
}

function chest(b: Blueprint): void {
  const hull = chamfered([1, -1].reduce((c, k) => shave(c, through([0.66 * k, -0.36, 0.66], [1.22 * k, 0.5, 1.28])), carve({
    front: twin([[0.96, 3], [1.9, 2.76], [2.44, 2], [2.16, 1.16], [0.96, 0.02]]), side: [[-0.4, 3], [0.66, 3], [1.66, 2.56], [2.2, 1.9], [1.9, 0.96], [1.1, 0.02], [-0.4, 0.02]],
    top: twin([[0.1, 2.3], [1.2, 1.96], [2.44, 0.7], [2.44, -0.4]]),
  }, main)), 0.06);
  const vee = (y: number): Cut => through([-0.5, 1, 0], [0, y, 0]), half = shave(hull, [-1, 0, 0, -0.025]);
  const [yoke, under] = steps(half, 0.05, vee(1.86)), [band, low] = steps(under!, 0.05, vee(0.96)), [rib, keel] = steps(low!, 0.05, through([1, 0.34, 0], [0.56, 0.6, 0]));
  b.frame("chest", core(hull, 0.17), { name: "cavity" });
  b.armor("chest", sym(add(plated(facing(facing(yoke!, [0.3, 0.7, 0.7], 0.11, 0.05, 0.8, 0.2), [0.35, 0, 0.93], 0.1, 0.05, 0.9, 0.2), 0.03), nuts(yoke!, [0.3, 0.7, 0.7], 0.22, 0.05))), { mat: main, name: "yoke" });
  b.armor("chest", sym(pad(swollen(band!, 0.08), vee(1.62), vee(1.4), vee(1.18))), { mat: tyre, name: "chevron" });
  b.armor("chest", sym(add(plated(facing(facing(rib!, [0.4, -0.2, 0.9], 0.11, 0.05, 0.85, 0.2), [0.9, -0.2, 0.4], 0.11, 0.05, 0.85, 0.2), 0.03), plated(dye(keel!, all, coal), 0.028))), { mat: main, name: "ribs" });
  const face = (s: Solid): Solid => along(s, [0, 0, 1], [0, 1, 0], [0, 1.34, 2.12]);
  b.armor("chest", face(add(plated(dent(chamfered(rod([[-0.3, 0.62], [0.1, 0.62], [0.22, 0.5]], main), 0.02), (n) => n[1] > 0.99, { w: 0.12, deep: 0.12, ink: gun }), 0.018), plated(rod([[0, 0.24], [0.16, 0.24], [0.2, 0.18]], eye), 0.01))), { mat: main, h: 0.02, name: "hub" });
  flanks(b, [[0.6, 0.1], [1, 0.1], [1.96, 1], [2.1, 1.7], [0.6, 1.7]], [[0.5, 0.1], [0.7, 1.7], [-0.9, 1.7], [-0.6, 0.1]], [0.3, 0.36, 5]);
}

function back(b: Blueprint): void {
  const trunk = chamfered(carve({ front: twin([[1, 2.8], [1.86, 2.2], [1.8, 1], [1, 0]]), side: [[-0.4, 2.8], [-1.1, 2.8], [-1.5, 2.2], [-1.4, 0.8], [-0.96, 0], [-0.4, 0]] }, coal), 0.065);
  b.armor("chest", plated(facing(trunk, [0, 0, -1], 0.14, 0.05, 0.9, 0.6), 0.03), { mat: coal, name: "trunk" });
  const spine = chamfered(carve({ front: twin([[0.6, 2.8], [0.8, 2.34], [0.36, 0.7], [0.24, 0.5]]), side: [[-1.2, 2.8], [-1.6, 2.8], [-2.04, 2.2], [-1.86, 0.9], [-1.5, 0.5], [-1.2, 0.5]] }, main), 0.05);
  const [upper, lower] = steps(spine, 0.05, flat(1.24));
  b.armor("chest", add(plated(facing(upper!, [0, 0, -1], 0.1, 0.05, 0.9, 0.5), 0.028), plated(dye(lower!, all, coal), 0.026), lit([0.055, 0.24], lower!, [0, -0.1, -1], 0, 0, -0.03), core(spine, 0.08)), { mat: main, name: "spine", marks: [tag(upper!, [0, 0.1, -1], "num/k/09", 0.62)] });
  b.armor("chest", sym(along(damper(2.7, 0.42), [0.42, 0.9, 0.02], [0, 0, -1], [0.74, 0.36, -1.72])), { mat: silver, name: "rams" });
  const pod = chamfered(carve({ front: [[0.4, 0.66], [1.3, 0.66], [1.66, 0.2], [1.56, -0.2], [0.4, -0.2]], side: [[-0.9, 0.66], [-1.5, 0.66], [-2.3, 0.16], [-2.42, -0.06], [-1.3, -0.5]] }, coal), 0.055);
  b.armor("chest", sym(plated(facing(pod, [0, 0.7, -0.7], 0.1, 0.05, 0.8, 0.2), 0.028)), { mat: coal, name: "pods" });
  for (const k of [1, -1]) burner(b, "chest", [1 * k, -0.58, -2.22], [0, -0.878, -0.479], 0.44, "back");
  const clamp = (i: number): Solid => plated(chamfered(sector(2.24, 1.26, 0.52, i, coal, 0.42), 0.04), 0.024);
  b.armor("chest", along(add(hoop(2.16, 1.34, 0.44, gun, [3, 4, 5]), clamp(2.36), clamp(5.64)), [0, 0.42, -0.907], [0, 0.907, 0.42], [0, 3.02, -0.2]), { mat: main, h: 0.024, name: "guard ring" });
}

function helm(b: Blueprint): void {
  const whole = chamfered(carve({
    front: twin([[0.36, 1.36], [0.72, 1.14], [0.9, 0.66], [0.8, 0.08], [0.36, -0.3]]), side: [[-0.9, 0.9], [-0.64, 1.3], [0.16, 1.36], [0.92, 1.04], [1.14, 0.6], [1, 0.02], [0.5, -0.3], [-0.6, -0.3]],
    top: twin([[0.1, 1.2], [0.7, 0.86], [0.9, 0.1], [0.62, -0.72], [0.3, -0.94]]),
  }, main), 0.03);
  const vee = (y: number, lean = 0): Cut => through([-0.34, 1, lean], [0, y, 1]), half = shave(whole, [-1, 0, 0, -0.01]);
  const [cap, under] = steps(half, 0.04, vee(0.86, -0.1)), [brow, low] = steps(under!, 0.17, vee(0.38, 0.1)), [ahead, behind] = cleave(brow!, through([0, 0, -1], [0, 0, 0.1]), 0.04), [cheek, chin] = steps(low!, 0.035, through([1, 0.3, 0], [0.34, 0, 0]));
  const band = shave(shave(shave(swollen(half, -0.05), [0, 0, -1, -0.4]), vee(0.48)), [0.34, -1, 0, -0.28]);
  b.frame("head", add(plated(dye(swollen(whole, -0.1), all, gun), 0), sym(plated(dye(band, all, eye), 0))), { h: 0.016, name: "visor" });
  b.armor("head", sym(add(plated(facing(cap!, [0.1, 1, 0.2], 0.08, 0.03, 0.8, 0.12), 0.018), plated(behind, 0.016), pad(swollen(ahead, 0.06), vee(0.64)))), { mat: main, h: 0.018, name: "crown" });
  b.armor("head", sym(add(plated(cheek!, 0.018), plated(dye(chin!, all, coal), 0.016))), { mat: main, h: 0.018, name: "jaw" });
}

function shoulders(b: Blueprint): void {
  const house = chamfered(carve({
    front: [[-0.5, 0.36], [-0.14, 0.94], [0.8, 1.2], [1.2, 1.08], [1.26, -0.1], [0.96, -0.6], [-0.4, -0.2]], side: [[-1, -0.6], [-1.24, 0], [-1.14, 0.62], [-0.66, 1.2], [0.66, 1.2], [1.14, 0.62], [1.24, 0], [1, -0.6]],
  }, main), 0.06);
  const [roof, under] = steps(house, 0.05, through([-0.24, 1, 0], [0.4, 0.42, 0]));
  b.armor("pauldron", add(plated(facing(roof!, [-0.2, 1, 0], 0.12, 0.05, 0.85, 0.3), 0.03), plated(dent(facing(facing(dye(under!, all, coal), [0.1, -0.1, 1], 0.1, 0.05, 0.85, 0.3), [0.1, -0.1, -1], 0.1, 0.05, 0.85, 0.3), (n) => n[1] < -0.95, { w: 0.12, deep: 0.16, ink: gun }), 0.028), nuts(roof!, [-0.2, 1, 0], 0.22, 0.05)), { mat: main, name: "house" });
  b.armor("pauldron", bumper({ y1: 1.52, y0: -1.7, w: 1.48, x0: 1.5, x1: 2.46, tip: 0.44 }, 4), { mat: main, name: "bumper" });
  b.frame("pauldron", add(paint(move(cyl(0.5, -0.2, 1.3, "x", 0.04), 0.3, -0.1, 0), frame), ...[[0.5, 0.6], [0.5, -0.6], [-0.3, 0.7], [-0.3, -0.7]].map(([y, z]) => paint(move(cyl(0.14, 1, 1.7, "x", 0.02), 0, y!, z!), silver))), { name: "dampers" });
}

function arm(b: Blueprint): void {
  const upper = chamfered(carve({ front: [[-0.4, -0.5], [0.44, -0.5], [0.56, -0.96], [0.5, -1.6], [-0.34, -1.6], [-0.46, -0.96]], side: [[-0.46, -0.5], [0.46, -0.5], [0.58, -0.96], [0.46, -1.6], [-0.46, -1.6], [-0.58, -0.96]] }, coal), 0.055);
  b.armor("shoulder", plated(facing(facing(facing(upper, [1, 0, 0], 0.09), [0, 0, 1], 0.09), [0, 0, -1], 0.09), 0.028), { mat: coal, name: "upper arm" });
  const drum = chamfered(tower(coal, [[-2.04, 0.62, 0.62, 0.68, 0.24], [-1.68, 0.74, 0.8, 0.86, 0.3], [-0.8, 0.72, 0.76, 0.94, 0.3], [-0.24, 0.5, 0.42, 0.88, 0.24]]), 0.03);
  const [knob, body] = steps(drum, 0.05, through([0, 1, 0.24], [0, -0.68, 0]));
  b.armor("elbow", add(plated(knob!, 0.028), plated(dent(body!, (n, _, size) => Math.abs(n[1]) < 0.4 && n[0] < 0.5 && size > 0.4, inset(0.09, 0.045)), 0.03), core(drum, 0.1)), { mat: coal, name: "gauntlet" });
  b.armor("elbow", bumper({ y1: 0.56, y0: -2.3, w: 1.08, x0: 0.62, x1: 1.46, tip: 0.6 }, 4), { mat: main, h: 0.022, name: "guard" });
  b.armor("elbow", along(damper(1.86, 0.44), [0, 0.98, -0.2], [0, 0, 1], [0, -0.3, -0.66]), { mat: silver, h: 0.02, name: "elbow ram" });
}

function fist(b: Blueprint): void {
  const guard = chamfered(carve({
    side: [[-0.6, -0.36], [0.6, -0.36], [0.86, -0.76], [0.84, -1.42], [0.62, -1.78], [-0.62, -1.78], [-0.84, -1.42], [-0.86, -0.76]], front: [[0.3, -0.36], [0.62, -0.36], [0.98, -0.76], [0.98, -1.42], [0.82, -1.78], [0.3, -1.78]],
  }, main), 0.05);
  const [plate, face] = steps(guard, 0.05, flat(-1.18));
  const stud = (z: number): Solid => plated(chamfered(carve({ front: [[0.42, -1.7], [0.8, -1.7], [0.72, -1.98], [0.5, -1.98]], side: [[z - 0.17, -1.7], [z + 0.17, -1.7], [z + 0.12, -1.98], [z - 0.12, -1.98]] }, silver), 0.02), 0.014);
  b.armor("wrist", add(plated(facing(plate!, [1, 0.2, 0], 0.1, 0.045, 0.8, 0.2), 0.026), pad(face!, flat(-1.48)), ...[-0.42, 0, 0.42].map(stud)), { mat: main, h: 0.02, name: "knuckle" });
  hand(b, { k: 1.1, back: coal, knuckle: silver });
}

function thigh(b: Blueprint): void {
  const blank = chamfered(carve({
    front: [[-0.6, -0.4], [0.68, -0.34], [1.02, -0.96], [0.92, -2.1], [0.62, -2.76], [-0.42, -2.76], [-0.66, -2.1], [-0.72, -0.96]], side: [[-0.66, -0.4], [0.72, -0.34], [1.1, -1.04], [0.98, -2.2], [0.68, -2.76], [-0.5, -2.76], [-0.76, -2.1], [-0.82, -1.04]],
  }, coal, [0.06, 0, 0]), 0.06);
  const [top, body, hem] = steps(blank, 0.05, flat(-0.96, 0.3), flat(-2.06, 0.3));
  b.armor("hip", add(plated(top!, 0.028), plated(([[1, 0, 0], [-1, 0, 0], [0, 0, 1], [0, 0, -1]] as V3[]).reduce((c, n) => facing(c, n, 0.11, 0.05, 0.8, 0.5), body!), 0.03), pad(hem!, flat(-2.4, 0.3)), core(blank, 0.1), nuts(body!, [1, 0, 0], 0.2, 0.05)), { mat: coal, name: "thigh" });
}

function shin(b: Blueprint): void {
  const cap = chamfered(carve({ front: twin([[0.44, 0.8], [0.72, 0.4], [0.7, -0.36], [0.4, -0.62]]), side: [[0.36, 0.8], [0.76, 0.8], [1.1, 0.34], [1.1, -0.3], [0.84, -0.62], [0.36, -0.62]], top: twin([[0.12, 1.12], [0.72, 0.78], [0.72, 0.3]]) }, tyre), 0.05);
  b.armor("cuff", pad(cap, ...rows(0.42, 0.06, -0.3)), { mat: tyre, name: "knee guard" });
  const calf = chamfered(carve({ front: twin([[0.5, -0.6], [0.88, -1.06], [0.9, -1.7], [0.56, -2.74]]).map(([x, y, k]): [number, number, number] => [x + 0.044, y, k ?? 0]), side: [[-0.5, -0.6], [0.3, -0.6], [0.3, -2.74], [-0.36, -2.74], [-0.78, -1.9], [-0.78, -1]] }, coal, [0.044, 0, 0]), 0.06);
  b.armor("knee", add(plated(facing(facing(calf, [1, 0, 0], 0.11, 0.045, 0.8, 0.5), [-1, 0, 0], 0.11, 0.045, 0.8, 0.5), 0.03), move(bumper({ y1: -0.48, y0: -2.52, w: 1.04, x0: 0.32, x1: 1.2, tip: 0.56, drop: 0.46, lean: 0.4 }, 4, fore), 0.044, 0, 0)), { mat: main, name: "shin" });
  const boost = chamfered(carve({ front: twin([[0.24, -1], [0.36, -1.3], [0.34, -2.36]]).map(([x, y]): [number, number] => [x + 0.044, y]), side: [[-0.5, -1], [-0.86, -1], [-1.24, -1.4], [-1.36, -2.36], [-0.5, -2.36]] }, coal), 0.045);
  b.armor("knee", add(plated(boost, 0.024), vent([0.18, 0.3, 4, frame], boost, [0, 0, -1], 0, 0, -0.05)), { mat: coal, name: "booster" });
  burner(b, "knee", [0.044, -2.74, -1.2], [0, -0.94, -0.34], 0.272, "leg");
  b.frame("knee", add(...[0.68, -0.6].map((x) => along(damper(1.9, 0.2), [0, -1, 0.06], [0, 0, -1], [x, -0.86, -0.74]))), { name: "shock absorbers" });
}

function foot(b: Blueprint): void {
  const guard = chamfered(carve({ front: twin([[0.46, 0.02], [0.76, -0.18], [0.88, -0.52]]), side: [[0.2, 0.02], [0.44, 0.02], [1, -0.24], [1.22, -0.52], [0.2, -0.52]] }, coal), 0.05);
  b.armor("ankle", plated(facing(guard, [0, 0.6, 0.8], 0.1, 0.045, 0.7, 0.2), 0.028), { mat: coal, name: "shield" });
  const heel = chamfered(carve({ front: twin([[0.5, 0], [0.86, -0.44], [0.86, -0.62]]), side: [[0.2, 0], [-0.7, 0], [-1.2, -0.42], [-1.2, -0.62], [0.2, -0.62]] }, coal), 0.05);
  const block = (x: number, z0: number, z1: number, y0: number, y1: number): Cage => chamfered(carve({ front: twin([[x, y1], [x + 0.06, (y0 + y1) / 2], [x, y0]]), side: [[z0, y1], [z0 - 0.06, (y0 + y1) / 2], [z0, y0], [z1, y0], [z1 + 0.06, (y0 + y1) / 2], [z1, y1]] }, tyre), 0.03);
  b.armor("ankle", add(plated(facing(heel, [0, 0.6, -0.8], 0.09, 0.04, 0.6, 0.2), 0.026), plated(block(0.84, -1.16, 0.24, -0.86, -0.66), 0.02), plated(block(0.8, -1.1, 0.24, -1.051, -0.88), 0.02)), { mat: coal, name: "heel" });
  const instep = chamfered(carve({ front: twin([[0.5, 0.36], [0.98, 0], [1, -0.04]]), side: [[-0.44, 0.24], [0.1, 0.36], [0.76, 0.18], [0.92, -0.04], [-0.44, -0.04]] }, main), 0.045);
  const nose = chamfered(carve({ front: twin([[0.9, 0.12], [1.08, -0.02], [1.08, -0.2], [0.98, -0.34]]), side: [[0.5, 0.12], [1.02, 0.12], [1.34, -0.04], [1.36, -0.2], [1.2, -0.34], [0.5, -0.34]], top: twin([[0.5, 1.36], [1.08, 0.86], [1.08, 0.5]]) }, tyre), 0.045);
  b.armor("toe", add(plated(facing(instep, [0, 1, 0.1], 0.1, 0.04, 0.8, 0.2), 0.026), pad(nose, flat(-0.1)), plated(block(0.98, -0.44, 0.6, -0.2, -0.06), 0.02), plated(block(0.92, -0.44, 1.02, -0.367, -0.22), 0.02)), { mat: main, name: "toe" });
}

export const thrown = (b: Blueprint): void => b.frame("buoy", turn(scale(hoop(1.68, 0.92, 0.36, eye), 1.16), Math.PI / 2, 0, 0), { h: 0.03, name: "ring" });
