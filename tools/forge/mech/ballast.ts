import { Blueprint } from "../blueprint.ts";
import { type Form, type Rib, type Ribbed, pin, plank, ribbed, trail, vane } from "../form.ts";
import { HARD, KIND, M, aim, chain, eyebolt, hand } from "../kit.ts";
import { type Knot, type Slice, type Solid, type V2, type V3, add, apart, around, ball, box, cut2, cyl, extrude, fine, flip, half, lathe, loft, meet, move, paint, poly, rect, ring, scale, sym, tint, tube, turn } from "../sdf.ts";
import { type Dot, TAU, cylm, mix, nut, oct, pare, screw, step, turnX, turned, unit } from "../turnery.ts";

type Wedge = readonly [coat: number, ...sides: (readonly [x: number, y: number, z: number, d: number])[]];

const { main: pink, second: salt, accent: lime, frame, steel, rubber, eye, heat, trim: brass, dark, gun, inner, extra: lead, more: bottom, deck: cover, iron, white: zinc } = M;

export const BALLAST = {
  ...HARD,
  [pink]: { color: 0xad7690, rough: 0.54, metal: 0 },
  [salt]: { color: 0xebe4d9, rough: 0.5, metal: 0 },
  [lime]: { color: 0xd0c62c, rough: 0.44, metal: 0 },
  [frame]: { color: 0x37333e, rough: 0.5, metal: 0.55 },
  [steel]: { color: 0xa3a5ab, rough: 0.32, metal: 0.92 },
  [rubber]: { color: 0x1f1d24, rough: 0.88, metal: 0 },
  [eye]: { color: 0xe2f55a, rough: 0.15, metal: 0, glow: 1 },
  [brass]: { color: 0xbd984e, rough: 0.28, metal: 0.98 },
  [dark]: { color: 0x151219, rough: 0.8, metal: 0.2 },
  [gun]: { color: 0x4a4753, rough: 0.4, metal: 0.65 },
  [inner]: { color: 0x74505f, rough: 0.66, metal: 0.05 },
  [lead]: { color: 0x7b858d, rough: 0.56, metal: 0.45, kind: KIND.cast },
  [bottom]: { color: 0x46304a, rough: 0.6, metal: 0 },
  [cover]: { color: 0x5b4f61, rough: 0.84, metal: 0 },
  [iron]: { color: 0x3d3743, rough: 0.68, metal: 0.42, kind: KIND.cast },
  [zinc]: { color: 0xb9bcc0, rough: 0.6, metal: 0.7, kind: KIND.cast },
};

const HIP: V3 = [1.32, -0.4, 0], KNEE: V3 = [0, -3.45, -0.1], ANKLE: V3 = [0, -3.6, 0.1], TOE: V3 = [0, -0.7, 1.05];
const RAIL = 2.45, SLING = -0.38, KEEL = [-1.8, 0.5, 2.8, 5.1] as const, SCOPE: V3 = [-0.46, 1.3, -0.4];

const dazzle = (s: Solid, paints: readonly Wedge[], at: V3 = [0, 0, 0]): Solid => paints.reduce((q, [coat, ...sides]) => {
  const [first, ...rest] = sides.map(([x, y, z, d]) => {
    const l = Math.hypot(x, y, z);
    return half(x / l, y / l, z / l, d - (x * at[0] + y * at[1] + z * at[2]) / l);
  });
  return tint(q, rest.reduce((a, c) => meet(a, c), first!), coat);
}, s);
const band = (coat: number, x: number, y: number, z: number, from: number, to: number, ...more: (readonly [number, number, number, number])[]): Wedge => [coat, [x, y, z, to], [-x, -y, -z, -from], ...more];
const FORE: readonly (readonly [number, number, number, number])[] = [[0, 0, -1, 0.3]];
const CHEST: readonly Wedge[] = [
  band(bottom, -0.62, 0.78, 0, 0.5, 1.24, ...FORE), band(salt, -0.62, 0.78, 0, 1.36, 1.54, ...FORE), band(bottom, -0.62, 0.78, 0, 1.66, 1.84, ...FORE), band(bottom, 0.9, 0.44, 0, 2.05, 2.36, [-0.62, 0.78, 0, 0.36], ...FORE),
];
const eight = (a: number, f: number, x1: number, z1: number, x2: number, z2: number, x3: number, z3: number): Knot[] => [[-a, f, 1], [a, f, 1], [x1, z1, 1], [x2, z2, 1], [x3, z3, 1], [-x3, z3, 1], [-x2, z2, 1], [-x1, z1, 1]];
const mid2 = (a: V2, c: V2, t: number): V2 => [mix(a[0], c[0], t), mix(a[1], c[1], t)];

export default function ballast(): Blueprint {
  const b = new Blueprint("ballast", 17.5, BALLAST);
  b.ease = [1.75, 1.9];
  b.joint("root", null, [0, 0, 0]);
  b.joint("pelvis", "root", [0, 8.7, 0]);
  b.joint("waist", "pelvis", [0, 0.85, 0]);
  b.joint("chest", "waist", [0, 0.95, 0]);
  b.joint("neck", "chest", [0, 2.7, -0.1]);
  b.joint("head", "neck", [0, 0.4, 0]);
  b.joint("scope", "head", SCOPE);
  b.pair("pauldron", "chest", [2.35, 2.25, -0.05]);
  b.pair("shoulder", "chest", [2.95, 1.9, -0.05]);
  b.pair("elbow", "shoulder", [0.15, -2.4, 0]);
  b.pair("wrist", "elbow", [0, -2.5, 0]);
  b.pair("fingers", "wrist", [-0.06, -0.88, 0]);
  b.pair("tips", "fingers", [0, -0.68, 0]);
  b.pair("hip", "pelvis", HIP);
  b.pair("knee", "hip", KNEE);
  b.pair("ankle", "knee", ANKLE);
  b.pair("toe", "ankle", TOE);
  b.pair("skirtF", "pelvis", [0.6, 0.12, 1.0]);
  b.joint("skirtB", "pelvis", [0, 0.24, -1.02]);
  b.pair("pump", "chest", [1.32, 1.2, -1.95]);
  b.joint("rail", "waist", [0, 0.3, 0]);
  for (const n of "ABCD") {
    b.joint(`weight${n}`, "rail", [0, 0, 0]);
    b.joint(`bob${n}`, `weight${n}`, [0, SLING, RAIL]);
  }
  b.joint("gun", "wristR", [0.5, -0.62, 0]);
  b.joint("gunL", "wristL", [-0.5, -0.62, 0]);
  turret(b);
  roof(b);
  valves(b);
  pumps(b);
  pilothouse(b);
  loop(b);
  weights(b);
  hips(b);
  thighs(b);
  shins(b);
  feet(b);
  stern(b);
  shields(b);
  arms(b);
  guns(b);
  b.fold("pelvis", [0, 0, 0], [0, -4.35, -1.8]);
  b.fold("waist", [0, 0, 0], [0, -0.85, 0]);
  b.fold("chest", [0, 0, 0], [0, -1.05, 0]);
  b.fold("neck", [0, 0, 0], [0, -0.3, 0]);
  b.fold("scope", [0, 0, 0], [0, -1.0, 0]);
  b.fold("hip", [-90, -1.6, 0], [-0.36, 0, 0], [0, 0.75]);
  b.fold("knee", [0, 0, 0]);
  b.fold("ankle", [90, 0, 0], [0, 0.58, 0]);
  b.fold("shoulder", [50, 0, 0], [0.12, 0, 0]);
  b.fold("elbow", [-140, 0, 0]);
  b.fold("pauldron", [28, 0, 0]);
  b.fold("skirtF", [-90, 0, 0]);
  b.fold("skirtB", [90, 0, 0], [0, -0.56, 0.45]);
  b.fold("pump", [45, 0, 0]);
  [...("ABCD")].forEach((n, i) => {
    b.fold(`weight${n}`, [0, 180, 0], [0, 0, 0], [0, 0.5]);
    b.fold(`bob${n}`, [90, 0, 0], [0, 2.35 - 4.65 - SLING, -1.8 - RAIL - (KEEL[i]! - 1.35)], [0.4, 1]);
  });
  return b;
}

const rivets = (f: Form, list: readonly V2[], out: number, r = 0.034): Solid => add(...list.map(([y, a]) => pin(f, nut(r), y, a, out)));
const level = (y: number, a0: number, a1: number, n: number): V2[] => Array.from({ length: n }, (_, i): V2 => [y, mix(a0, a1, (i + 0.5) / n)]);
const upright = (a: number, y0: number, y1: number, n: number): V2[] => Array.from({ length: n }, (_, i): V2 => [mix(y0, y1, (i + 0.5) / n), a]);
const coil = (r: number, wire: number, y0: number, y1: number, turns: number, per = 12): Solid => tube(Array.from({ length: turns * per + 1 }, (_, i): V3 => {
  const a = (i / per) * TAU;
  return [Math.cos(a) * r, mix(y0, y1, i / (turns * per)), Math.sin(a) * r];
}), wire);
const axle = (r: number, w: number, body: number, cap: number = steel, n = 8): Solid => {
  const face = add(
    turned([[0, -0.04], [r * 0.58, -0.04], [r * 0.52, 0.06, 0.02], [r * 0.24, 0.06], [r * 0.2, 0.1, 0.012], [0, 0.1]], cap),
    fine(paint(around(move(cyl(0.02 + r * 0.05, -0.02, 0.04, "y", 0.008), 0, 0, r * 0.74), "y", n), cap), 0),
  );
  return add(turnX(turned([[0, -w], [r * 0.88, -w], [r, -w + r * 0.12, 0.02], [r, w - r * 0.12, 0.02], [r * 0.88, w], [0, w]], body)), aim(face, [1, 0, 0], [w, 0, 0]), aim(face, [-1, 0, 0], [-w, 0, 0]));
};

const TIER: readonly Rib[] = [
  { y: -0.42, p: eight(0.62, 1.5, 1.4, 0.62, 1.36, -0.88, 0.7, -1.32) },
  { y: 0.55, p: eight(1.14, 2.34, 2.12, 1.1, 2.0, -1.1, 0.95, -1.6) },
  { y: 1.72, p: eight(1.32, 2.3, 2.28, 0.94, 2.08, -1.18, 1.02, -1.7) },
  { y: 2.85, p: eight(0.86, 1.14, 1.4, 0.36, 1.3, -0.85, 0.7, -1.2) },
];
const UNDER = ribbed([TIER[0]!, TIER[1]!]), WALL = ribbed([TIER[1]!, TIER[2]!]), GLACIS = ribbed([TIER[2]!, TIER[3]!]);
const slab = (f: Ribbed, y: readonly [number, number], a: readonly [number, number], mat: number, out = 0.1, t = 0.13, c = 0.035): Solid => paint(plank(f, { y, a: [[a[0], 1], [a[1], 1]], out, t, c }), mat);
const both = (f: Ribbed, y: readonly [number, number], [a, c]: readonly [number, number], mat: number, out = 0.1, t = 0.13): Solid => add(slab(f, y, [a, c], mat, out, t), slab(f, y, [9 - c, 9 - a], mat, out, t));
const twinned = (f: Form, list: readonly V2[], out: number, r = 0.034): Solid => add(rivets(f, list, out, r), rivets(f, list.map(([y, a]): V2 => [y, 9 - a]), out, r));
function turret(b: Blueprint): void {
  b.armor("chest", add(paint(UNDER.body({ out: -0.05 }), bottom), paint(WALL.body({ out: -0.05 }), inner), paint(GLACIS.body({ out: -0.05 }), inner)), { mat: inner, h: 0.03, name: "turret core" });
  const Y: V2 = [0.6, 1.66];
  b.armor("chest", dazzle(slab(WALL, Y, [0.025, 0.975], pink, 0.1, 0.13), CHEST), { mat: pink, h: 0.022, name: "face plate" });
  b.armor("chest", dazzle(slab(WALL, [0.72, 1.56], [0.09, 0.91], pink, 0.185, 0.1, 0.03), CHEST), { mat: pink, h: 0.022, name: "face laminate", marks: [{ key: "plimsoll/w", at: WALL.at(1.13, 0.7, 0.185), n: WALL.n(1.13, 0.7), w: 1.02 }] });
  b.armor("chest", dazzle(add(both(WALL, Y, [1.03, 1.97], pink), both(WALL, Y, [2.03, 2.97], inner, 0.05, 0.08), both(WALL, Y, [3.03, 3.97], pink), slab(WALL, Y, [4.03, 4.97], pink)), CHEST), { mat: pink, h: 0.022, name: "turret wall" });
  b.frame("chest", add(
    rivets(WALL, [...[0.055, 0.945].flatMap((a) => upright(a, 0.68, 1.6, 6)), ...level(0.655, 0.09, 0.91, 12), ...level(1.61, 0.09, 0.91, 12)], 0.1, 0.036), rivets(WALL, [...[0.125, 0.875].flatMap((a) => upright(a, 0.78, 1.5, 5)), ...[0.46, 0.5].flatMap((a) => upright(a, 0.78, 1.5, 5))], 0.185, 0.036),
    twinned(WALL, [...level(1.59, 1.06, 1.94, 6), ...level(0.67, 1.06, 1.94, 6), ...level(1.59, 3.04, 3.96, 5), ...level(0.67, 3.04, 3.96, 5)], 0.1), rivets(WALL, [...level(1.59, 4.05, 4.95, 7), ...level(0.67, 4.05, 4.95, 7)], 0.1),
  ), { h: 0.018, name: "wall rivets" });
  const door = add(
    paint(extrude(cut2(rect(0.46, 0.35, 0.13), rect(0.38, 0.27, 0.08)), "y", -0.03, 0.06, 0.018), gun), paint(extrude(rect(0.375, 0.265, 0.08), "y", -0.02, 0.085, 0.03), pink), paint(add(...[-0.16, 0.16].map((z) => move(turnX(cyl(0.05, -0.07, 0.07, "y", 0.012)), -0.45, 0.06, z))), steel),
    ...([[0.42, 0.14], [0.42, -0.14], [0, 0.31], [0, -0.31], [0.22, 0.31], [0.22, -0.31], [-0.22, 0.31], [-0.22, -0.31]] as const).map(([x, z]) => move(turn(add(cylm(0.035, 0.02, 0.1, steel), paint(move(box(0.022, 0.016, 0.075, 0.006), 0, 0.1, -0.05), steel)), 0, Math.atan2(x, z * 1.3), 0), x, 0, z)),
    move(aim(wheelOf(0.15, lime), [0, 1, 0], [0, 0.16, 0]), 0, 0, 0),
  );
  b.frame("chest", pin(WALL, door, 1.13, 0.27, 0.185), { h: 0.018, name: "access door" });
  const lap = (y: readonly [number, number], mat: number, out: number): Solid => add(...[1, 2, 3].map((i) => both(UNDER, y, [i + 0.03, i + 0.97], mat, out, 0.1)), slab(UNDER, y, [4.03, 4.97], mat, out, 0.1), slab(UNDER, y, [0.03, 0.49], mat, out, 0.1), slab(UNDER, y, [0.51, 0.97], mat, out, 0.1));
  b.armor("chest", add(lap([0.13, 0.52], bottom, 0.07), lap([-0.36, 0.1], bottom, 0.04)), { mat: bottom, h: 0.022, name: "overhang plates" });
  b.armor("chest", add(slab(WALL, [1.66, 1.77], [0.0, 1.0], salt, 0.15, 0.12, 0.02), ...[1, 2, 3].map((i) => both(WALL, [1.66, 1.77], [i, i + 1], salt, 0.15, 0.12)), slab(WALL, [1.66, 1.77], [4, 5], salt, 0.15, 0.12), slab(UNDER, [0.5, 0.6], [0, 1], salt, 0.13, 0.12, 0.02), ...[1, 2, 3].map((i) => both(UNDER, [0.5, 0.6], [i, i + 1], salt, 0.13, 0.12)), slab(UNDER, [0.5, 0.6], [4, 5], salt, 0.13, 0.12)), { mat: salt, h: 0.02, name: "sheer lines" });
  b.frame("chest", add(
    rivets(UNDER, [...level(0.2, 0.06, 0.94, 10), ...level(0.2, 4.08, 4.92, 5)], 0.07), ...[1, 2, 3].map((i) => twinned(UNDER, level(0.2, i + 0.12, i + 0.9, 4), 0.07)),
    ...[1.5, 3.5].flatMap((a) => [a, 9 - a]).map((a) => pin(UNDER, add(turned([[0, -0.03], [0.17, -0.03], [0.17, 0.05, 0.015], [0.12, 0.09, 0.015], [0.1, 0.16, 0.01], [0, 0.16]], steel)), -0.1, a, 0.05)),
    ...[1.5, 3.5].flatMap((a) => [a, 9 - a]).map((a) => {
      const p = UNDER.at(-0.1, a, 0.15), n = UNDER.n(-0.1, a), l = Math.hypot(p[0], p[2]);
      return paint(tube([p, step(p, n, 0.16), [p[0] * 1.06, -0.62, p[2] * 1.06], [(p[0] / l) * 1.3, -0.72, (p[2] / l) * 1.3]], 0.085), rubber);
    }),
    sym(add(move(axle(0.5, 0.42, frame), 2.32, 1.9, -0.05), move(turnX(turned([[0, -0.62], [0.72, -0.62], [0.8, -0.5, 0.05], [0.66, -0.4, 0.04], [0.76, -0.28, 0.05], [0.62, -0.18, 0.04], [0.7, -0.06, 0.05], [0.56, 0.04, 0.04], [0, 0.04]], cover)), 2.3, 2.2, -0.05))),
  ), { h: 0.02, name: "slewing hoses and trunnions" });
}

function roof(b: Blueprint): void {
  const Y: V2 = [1.8, 2.8], CROWN = CHEST.slice(0, 3);
  b.armor("chest", dazzle(add(slab(GLACIS, Y, [0.03, 0.97], pink, 0.1, 0.12), both(GLACIS, Y, [1.04, 1.96], pink, 0.1, 0.12), both(GLACIS, Y, [2.04, 2.96], pink, 0.1, 0.12), both(GLACIS, Y, [3.04, 3.96], pink, 0.1, 0.12)), CROWN), { mat: pink, h: 0.022, name: "glacis" });
  b.armor("chest", slab(GLACIS, Y, [4.04, 4.96], pink, 0.1, 0.12), { mat: pink, h: 0.022, name: "rear glacis", marks: [{ key: "num/w/13", at: GLACIS.at(2.33, 4.5, 0.07), n: GLACIS.n(2.33, 4.5), w: 0.78 }] });
  const lift = 0.07;
  const grille = add(paint(extrude(rect(0.52, 0.17, 0.05), "y", -0.02, 0.06, 0.015), gun), ...[-3, -2, -1, 0, 1, 2, 3].map((i) => paint(move(turn(box(0.018, 0.012, 0.13, 0.006), 0, 0, 0.5), i * 0.13, 0.065, 0), steel)));
  const hood = add(
    paint(loft("y", [oct(-0.06, 0.34, 0.34, 0.3, 0.24, 0.1), oct(0.2, 0.3, 0.3, 0.26, 0.22, 0.1), oct(0.32, 0.2, 0.2, 0.16, 0.16, 0.07)], { c: 0.03, linear: true }), pink), paint(move(box(0.2, 0.045, 0.03, 0.01), 0, 0.15, 0.27), dark), paint(move(box(0.24, 0.02, 0.07, 0.01), 0, 0.22, 0.29), steel), paint(extrude(rect(0.4, 0.33, 0.12), "y", -0.03, 0.035, 0.012), gun),
    fine(add(...[-0.36, 0.36].flatMap((x) => [-0.18, 0.06, 0.24].map((z) => move(nut(0.028), x, 0.035, z)))), 0),
  );
  b.frame("chest", add(
    pin(GLACIS, grille, 2.52, 0.5, lift), pin(GLACIS, hood, 2.02, 0.77, lift), ...[1.5, 7.5].map((a) => pin(GLACIS, eyebolt(0.085, steel), 2.3, a, lift)),
    fine(add(rivets(GLACIS, [...level(1.9, 0.06, 0.94, 12), ...level(2.72, 0.1, 0.9, 7), ...[0.055, 0.945].flatMap((a) => upright(a, 1.98, 2.66, 4))], lift), twinned(GLACIS, [...level(1.9, 1.08, 1.92, 4), ...level(1.9, 3.08, 3.92, 4), ...level(2.72, 1.12, 1.88, 3)], lift), rivets(GLACIS, level(1.9, 4.08, 4.92, 6), lift)), 0),
    paint(tube([GLACIS.at(1.95, 0.12, lift - 0.02), GLACIS.at(1.95, 0.12, 0.24), GLACIS.at(1.95, 0.42, 0.24), GLACIS.at(1.95, 0.42, lift - 0.02)], 0.032), lime),
    move(add(
      turned([[0.62, -0.3], [1.04, -0.3], [1.04, -0.02, 0.03], [0.94, 0.12, 0.04], [0.84, 0.14, 0.03], [0.78, 0.06, 0.02], [0.78, -0.3]], steel), cylm(0.8, -0.5, -0.06, dark), fine(paint(around(move(cyl(0.04, -0.03, 0.03, "y", 0.008), 0, 0.02, 0.98), "y", 16), steel), 0),
    ), 0, 2.85, -0.1),
  ), { h: 0.02, name: "roof fittings" });
}

const wheelOf = (r: number, mat = lime): Solid => add(paint(ring(r, r * 0.16), mat), fine(paint(around(move(box(r * 0.5, 0.016, 0.02, 0.006), r * 0.5, 0, 0), "y", 4), mat), 1), cylm(r * 0.24, -0.16, 0.035, steel));
function valves(b: Blueprint): void {
  const X = 0.5, Z = -1.95, at = (i: number): V3 => [[-0.24, 0.24, -0.24, 0.24][i]!, [1.62, 1.62, 1.06, 1.06][i]!, Z - 0.36];
  b.armor("chest", add(
    paint(loft("y", [oct(0.72, X, X, 0.4, 0.18, 0.05, 0, Z), oct(1.96, X, X, 0.4, 0.18, 0.05, 0, Z)], { c: 0.03, linear: true }), gun),
    paint(move(box(X + 0.07, 0.06, 0.24, 0.02), 0, 0.74, Z), steel), paint(move(box(X + 0.07, 0.06, 0.24, 0.02), 0, 1.94, Z), steel),
  ), { mat: gun, h: 0.022, name: "valve chest" });
  b.frame("chest", add(
    apart(add(...[0, 1, 2, 3].map((i) => aim(wheelOf(0.185), [0, 0, -1], at(i)))), add(...[0, 1, 2, 3].map((i) => aim(wheelOf(0.185), [0, 0, -1], at(i)))), paint(move(box(0.4, 0.46, 0.03), 0, 1.34, Z - 0.2), lime)),
    ...[0, 1, 2, 3].map((i) => fine(move(paint(box(0.09, 0.035, 0.012, 0.004), salt), at(i)[0], at(i)[1] - 0.265, Z - 0.185), 1)),
    ...[1, -1].map((k) => add(
      paint(tube([[k * 0.66, 0.92, Z + 0.02], [k * 0.66, 1.98, Z + 0.02]], 0.055), eye), ...[0.9, 1.96].map((y) => add(move(turned([[0, -0.07], [0.09, -0.07, 0.015], [0.09, 0.07, 0.015], [0, 0.07]], brass), k * 0.66, y, Z + 0.02), paint(tube([[k * 0.66, y, Z + 0.02], [k * 0.44, y, Z + 0.04]], 0.04), brass))),
      fine(paint(add(...[0.1, -0.1].map((d) => tube([[k * 0.66 + d * 0.8, 0.95, Z - 0.05], [k * 0.66 + d * 0.8, 1.92, Z - 0.05]], 0.012))), steel), 0),
    )),
  ), { h: 0.018, name: "manifold wheels and gauges" });
}

const RUN: V3 = unit([0, -1, -1]);
function pumps(b: Blueprint): void {
  const W = 0.27, polar = (deg: number, r: number): V2 => [Math.cos((deg * Math.PI) / 180) * r, Math.sin((deg * Math.PI) / 180) * r];
  const along = (n: number, d: number): V2 => [-Math.SQRT1_2 * (n + d), Math.SQRT1_2 * (n - d)];
  const far = 1.02, spiral = Array.from({ length: 25 }, (_, i): V2 => polar(190 + (305 * i) / 24, 0.44 + (0.24 * i) / 24));
  const outline = [...spiral, along(0.7, far * 0.55), along(0.7, far), along(0.2, far), along(0.2, 0.34)];
  const mouth: V3 = [0, along(0.45, far)[1], along(0.45, far)[0]];
  const flange = (h0: number, h1: number, grow: number, mat: number): Solid => paint(aim(extrude(cut2(rect(W + grow, 0.25 + grow, 0.03), rect(W - 0.05, 0.2, 0.02)), "y", h0, h1, 0.012), RUN, mouth), mat);
  b.armor("pump", paint(extrude(poly(outline), "x", -W, W, 0.05), iron), { mat: iron, h: 0.022, name: "volute" });
  b.armor("pump", add(
    flange(-0.02, 0.09, 0.07, salt), flange(-0.14, -0.04, 0.05, steel),
    move(turnX(turned([[0, W - 0.03], [0.4, W - 0.03], [0.4, W + 0.05, 0.015], [0.26, W + 0.09, 0.02], [0.2, W + 0.26, 0.02], [0, W + 0.26]], gun)), 0, 0, 0), flip(turnX(turned([[0, W - 0.03], [0.4, W - 0.03], [0.4, W + 0.05, 0.015], [0.3, W + 0.09, 0.02], [0.3, W + 0.3], [0, W + 0.3]], gun))),
  ), { mat: gun, h: 0.02, name: "pump covers" });
  b.frame("pump", add(
    aim(add(paint(box(W - 0.05, 0.02, 0.2), dark), paint(add(...[-0.13, 0, 0.13].map((z) => move(box(W - 0.05, 0.05, 0.018, 0.006), 0, 0.03, z))), heat)), RUN, step(mouth, RUN, -0.03)),
    fine(paint(around(move(turnX(cyl(0.035, W + 0.04, W + 0.085, "y", 0.008)), 0, 0.33, 0), "x", 10), steel), 0), fine(paint(add(...[1, -1].flatMap((x) => [1, -1].map((z) => aim(move(cyl(0.032, 0.08, 0.12, "y", 0.008), x * (W + 0.02), 0, z * 0.27), RUN, mouth)))), steel), 0),
    aim(paint(extrude(poly([[-0.1, 0.1], [0.12, 0.1], [0.12, 0.17], [0.24, 0.05], [0.12, -0.07], [0.12, 0], [-0.1, 0]]), "y", 0, 0.012), lime), [1, 0, 0], [W + 0.0, 0.42, -0.34], [0, 1, 1]),
    paint(tube([[W + 0.2, 0, 0], [W + 0.32, 0, 0.04], [W + 0.38, 0, 0.16], [W + 0.34, 0, 0.44], [W, 0, 0.84]], 0.13), gun),
  ), { h: 0.02, name: "pump fittings" });
  const at = step(mouth, RUN, 0.05);
  b.nozzle("pump", at, RUN, 0.36, "back");
  b.nozzle("pump", at, RUN, 0.36, "back", true);
}

function pilothouse(b: Blueprint): void {
  b.frame("neck", add(cylm(0.62, -0.6, 0.45, dark), turned([[0.5, 0.18], [0.78, 0.18, 0.02], [0.78, 0.28, 0.02], [0.5, 0.28]], steel)), { name: "trunk" });
  const W = 0.72, T = 0.168, OVER = 0.19, F = W + T;
  const beam = (l: number, t: number): Solid => loft("x", [oct(-l, t, t, T, T, 0.045), oct(l, t, t, T, T, 0.045)].map((q) => ({ at: q.at, p: q.p.map(([u, v, h]): Knot => [v, u, h]) })), { c: 0.03, linear: true });
  const across = (y: number, t = T): Solid => add(...[1, -1].map((k) => move(beam(F + OVER, t), 0, y, k * W))), along = (y: number, t = T): Solid => add(...[1, -1].map((k) => move(turn(beam(F + OVER, t), 0, Math.PI / 2, 0), k * W, y, 0)));
  b.armor("head", add(across(0.1), along(0.27), across(0.44), along(0.53, 0.082), across(0.94), along(0.951)), { mat: iron, h: 0.022, name: "logs" });
  b.armor("head", add(
    paint(move(box(W - 0.05, 0.55, W - 0.05), 0, 0.5, 0), dark), paint(move(box(W + 0.04, 0.075, W + 0.04, 0.01), 0, 0.69, 0.02), eye), paint(move(box(W + 0.07, 0.085, 0.04, 0.01), 0, 0.69, -W - 0.03), gun),
  ), { mat: dark, h: 0.02, name: "conning slit" });
  const MASK = [-0.14, 0.22, 0.57] as const, ridge = [0.36, 0.3, 0.2], half = [0.46, 0.56, 0.62];
  b.armor("head", paint(loft("y", MASK.map((y, i): Slice => ({ at: y, p: [[0, F + ridge[i]!, 1], [half[i]!, F + 0.05, 1], [half[i]!, F - 0.08, 1], [-half[i]!, F - 0.08, 1], [-half[i]!, F + 0.05, 1]] })), { c: 0.03 }), pink), { mat: pink, h: 0.02, name: "wedge mask" });
  const cap = (y: number, w: number, f: number, k: number, c: number): Slice => oct(y, w, w, f, k, c);
  b.armor("head", turn(add(
    paint(loft("y", [cap(1.1, 0.94, 1.16, 0.96, 0.3), cap(1.16, 0.97, 1.21, 0.99, 0.31), cap(1.23, 0.94, 1.16, 0.96, 0.3)], { c: 0.015, linear: true }), salt),
    paint(loft("y", [cap(1.21, 0.84, 1.0, 0.86, 0.26), cap(1.4, 0.56, 0.64, 0.6, 0.18)], { c: 0.03, linear: true }), pink),
  ), 0.06, 0, 0), { mat: pink, h: 0.02, name: "roof plate" });
  b.frame("head", add(
    ...[1, -1].flatMap((k) => [1, -1].map((z) => fine(add(...[0.1, 0.44].map((y) => aim(nut(0.05), [0, 0, z], [k * (W + 0.02), y, z * F]))), 0))),
    ...[1, -1].map((k) => fine(add(...[0.04, 0.4].map((y) => aim(nut(0.036), [k * 0.3, 0.1, 1], [k * 0.4, y, F + mix(0.15, 0.11, y)]))), 0)),
    move(add(turned([[0, -0.05], [0.1, -0.05], [0.1, 0.03, 0.01], [0.075, 0.05], [0.09, 0.1, 0.01], [0.06, 0.13], [0.07, 0.18, 0.01], [0.03, 0.24], [0, 0.24]], salt), paint(tube([[0, 0.2, 0], [0, 0.9, -0.05], [0, 1.35, -0.16]], 0.022, { taper: 0.012 }), steel)), 0.5, 1.26, -0.44),
    move(add(turned([[0, -0.03], [0.24, -0.03], [0.24, 0.05, 0.02], [0.2, 0.09, 0.02], [0, 0.11]], salt), paint(ring(0.24, 0.02), steel), paint(tube([[-0.09, 0.08, 0], [-0.07, 0.15, 0], [0.07, 0.15, 0], [0.09, 0.08, 0]], 0.018), lime)), 0.2, 1.37, 0.02),
    fine(move(add(paint(extrude(rect(0.26, 0.24, 0.07), "z", 0, 0.05, 0.015), gun), ...[0.13, -0.13].map((y) => paint(move(box(0.07, 0.03, 0.03, 0.01), -0.24, y, 0.05), steel)), paint(ring(0.08, 0.02, "z"), lime)), 0, 0.27, -F - 0.05), 1),
  ), { h: 0.016, name: "head fittings" });
  b.frame("scope", add(
    turned([[0, -0.12], [0.22, -0.12], [0.22, 0.06, 0.02], [0.16, 0.1, 0.02], [0.16, 0.2, 0.01], [0, 0.2]], steel), turned([[0, -0.9], [0.1, -0.9], [0.1, 0.62, 0.01], [0.075, 0.66], [0.06, 1.12], [0, 1.12]], gun), turned([[0.05, 0.36], [0.135, 0.36, 0.015], [0.135, 0.5, 0.015], [0.05, 0.5]], lime),
    paint(loft("y", [oct(1.0, 0.08, 0.08, 0.1, 0.1, 0.03), oct(1.1, 0.13, 0.13, 0.17, 0.14, 0.04), oct(1.34, 0.13, 0.13, 0.15, 0.14, 0.04), oct(1.42, 0.08, 0.08, 0.09, 0.09, 0.03)], { c: 0.018, linear: true }), pink), paint(move(box(0.08, 0.075, 0.02, 0.01), 0, 1.23, 0.15), eye), paint(move(box(0.12, 0.018, 0.09, 0.008), 0, 1.34, 0.18), dark),
    paint(tube([[0, 0.14, 0], [-0.1, 0.16, 0.03], [-0.24, 0.14, 0.06]], 0.03), steel), paint(move(cyl(0.03, -0.09, 0.09, "z", 0.01), -0.24, 0.14, 0.06), rubber),
  ), { h: 0.016, name: "periscope" });
}

const HI = 0.2, FL = 0.19;
function loop(b: Blueprint): void {
  const flange = (k: number): Solid => turned([[RAIL - FL, k * (HI - 0.08)], [RAIL - FL, k * HI, 0.015], [RAIL + FL, k * HI, 0.015], [RAIL + FL, k * (HI - 0.08), 0.01], [RAIL + 0.05, k * (HI - 0.12)], [RAIL - 0.05, k * (HI - 0.12)]], lime);
  b.armor("rail", add(flange(1), flange(-1), turned([[RAIL - 0.045, -HI + 0.05], [RAIL + 0.045, -HI + 0.05], [RAIL + 0.045, HI - 0.05], [RAIL - 0.045, HI - 0.05]], gun)), { mat: lime, h: 0.022, name: "rail" });
  const arm = extrude(cut2(poly([[1.45, 0.14], [RAIL - 0.06, 0.14], [RAIL - 0.06, -0.1], [2.1, -0.14], [1.62, -0.42], [1.45, -0.42]]), poly([[1.66, 0.02, 0.04], [2.08, 0.02, 0.04], [2.02, -0.06, 0.04], [1.66, -0.26, 0.04]])), "x", -0.05, 0.05, 0.012);
  b.armor("rail", add(
    paint(around(add(arm, move(box(0.13, 0.03, 0.44, 0.01), 0, 0.16, 1.95)), "y", 6, Math.PI / 6), gun),
    turned([[1.2, -0.46], [1.56, -0.46, 0.02], [1.56, -0.38], [1.49, -0.32], [1.49, -0.02], [1.58, 0.02], [1.58, 0.1, 0.02], [1.2, 0.1]], steel),
  ), { mat: gun, h: 0.022, name: "spokes" });
  b.frame("rail", add(
    fine(paint(around(move(box(0.018, HI - 0.09, 0.062, 0.006), 0, 0, RAIL + 0.1), "y", 24, Math.PI / 24), gun), 1),
    fine(paint(around(move(box(0.012, 0.012, 0.055, 0.003), 0, HI + 0.004, RAIL + 0.12), "y", 72), dark), 0), fine(paint(around(move(box(0.02, 0.014, 0.12, 0.004), 0, HI + 0.004, RAIL + 0.05), "y", 12), dark), 1),
    fine(paint(around(add(move(box(0.24, 0.02, 0.17, 0.008), 0, -HI - 0.012, RAIL), ...[-0.16, 0.16].flatMap((x) => [-0.1, 0.1].map((z) => move(cyl(0.028, -0.06, 0.02, "y", 0.006), x, -HI - 0.01, RAIL + z)))), "y", 6, Math.PI / 6), steel), 0),
  ), { h: 0.016, name: "scale and splices" });
  b.frame("waist", add(cylm(1.22, -0.4, 0.9, gun), turned([[1.1, 0.44], [1.42, 0.47], [1.34, 0.53], [1.44, 0.59], [1.35, 0.65], [1.44, 0.71], [1.34, 0.77], [1.1, 0.8]], cover)), { name: "race and gaiter" });
}

const BOB = ((): { face(y: number): number; bob: Solid; eyes: Solid } => {
  const cast = (y: number, w: number, k: number, c = 0.15): Slice => oct(y, w, w, k, k, c);
  const BODY = [[-0.36, 0.24, 0.2, 0.08], [-0.5, 0.34, 0.27, 0.1], [-0.72, 0.42, 0.33, 0.12], [-2.12, 0.6, 0.46, 0.17], [-2.3, 0.53, 0.39, 0.15]] as const;
  const face = (y: number): number => mix(0.33, 0.46, (-0.72 - y) / 1.4), side = (y: number): number => mix(0.42, 0.6, (-0.72 - y) / 1.4);
  const wrap = (y0: number, y1: number, out: number, mat: number, c = 0.01): Solid => paint(loft("y", [cast(y0, side(y0) + out, face(y0) + out, mix(0.12, 0.17, (-0.72 - y0) / 1.4)), cast(y1, side(y1) + out, face(y1) + out, mix(0.12, 0.17, (-0.72 - y1) / 1.4))], { c, linear: true }), mat);
  const body = add(
    paint(loft("y", BODY.map(([y, w, k, c]) => cast(y, w, k, c)), { c: 0.035, linear: true }), lead), wrap(-1.72, -1.98, 0.014, lime), wrap(-1.0, -1.06, 0.03, lead, 0.02),
    paint(loft("y", [cast(-0.42, 0.16, 0.13, 0.05), cast(-0.16, 0.13, 0.1, 0.04), cast(-0.02, 0.09, 0.08, 0.03)], { c: 0.02, linear: true }), lead),
  );
  const bail = (k: number): Solid => paint(tube([[k * side(-1.2) - k * 0.04, -1.16, 0], [k * (side(-1.2) + 0.12), -1.2, 0], [k * (side(-1.5) + 0.12), -1.5, 0], [k * side(-1.5) - k * 0.04, -1.56, 0]], 0.04), steel);
  return { face, bob: body, eyes: add(paint(tube([[-0.07, -0.02, 0], [-0.1, 0.06, 0], [-0.07, 0.15, 0], [0, 0.18, 0], [0.07, 0.15, 0], [0.1, 0.06, 0], [0.07, -0.02, 0]], 0.035), steel), bail(1), bail(-1)) };
})();

export function castLead(b: Blueprint): void {
  b.frame("weight", turn(move(add(BOB.bob, BOB.eyes, turned([[0, -2.34], [0.2, -2.34, 0.02], [0.2, -2.26], [0, -2.26]], brass)), 0, 1.18, 0), -Math.PI / 2, 0, 0), { h: 0.03, name: "cast lead" });
}

function weights(b: Blueprint): void {
  const { face, bob, eyes } = BOB;
  [...("ABCD")].forEach((n, i) => {
    b.frame(`weight${n}`, move(add(
      ...[1, -1].map((z) => add(paint(loft("y", [{ at: -0.42, p: [[-0.13, z * 0.24 - 0.025, 1], [0.13, z * 0.24 - 0.025, 1], [0.13, z * 0.24 + 0.025, 1], [-0.13, z * 0.24 + 0.025, 1]] }, { at: 0.02, p: [[-0.27, z * 0.24 - 0.025, 1], [0.27, z * 0.24 - 0.025, 1], [0.27, z * 0.24 + 0.025, 1], [-0.27, z * 0.24 + 0.025, 1]] }], { c: 0.01, linear: true }), steel), ...[-0.17, 0.17].map((x) => add(move(paint(cyl(0.095, 0, 0.12, "z", 0.02), gun), x, -0.02, z > 0 ? 0.08 : -0.2), fine(move(paint(cyl(0.04, -0.03, 0.03, "z", 0.008), brass), x, -0.02, z * 0.27), 0))))),
      paint(cyl(0.055, -0.3, 0.3, "z", 0.012), gun),
    ), 0, -HI + 0.02, RAIL), { h: 0.018, name: "trolley" });
    b.armor(`bob${n}`, bob, { mat: lead, h: 0.022, name: "bob", marks: [{ key: `num/w/${i + 1}`, at: [0, -1.36, face(-1.36)], n: [0, 0.09, 1], w: 0.36 }, { key: `num/w/${i + 1}`, at: [0, -1.36, -face(-1.36)], n: [0, 0.09, -1], w: 0.36 }, { key: "text/w/25T", at: [0, -0.86, face(-0.86)], n: [0, 0.09, 1], w: 0.46 }] });
    b.frame(`bob${n}`, add(
      eyes,
      fine(add(...[1, -1].flatMap((k) => [1, -1].map((x) => aim(screw(0.045), [0, 0.09, k], [x * 0.24, -0.86, k * face(-0.86)])))), 0), turned([[0, -2.34], [0.2, -2.34, 0.02], [0.2, -2.26], [0, -2.26]], brass),
    ), { h: 0.018, name: "bail" });
  });
}

function hips(b: Blueprint): void {
  const round = (y: number, r: number): Slice => ({ at: y, p: Array.from({ length: 12 }, (_, i): Knot => [Math.sin(((i + 0.5) / 12) * TAU) * r, Math.cos(((i + 0.5) / 12) * TAU) * r, 1]) });
  const facet = (i: number): number => (i / 12) * TAU, R = 1.8 * Math.cos(Math.PI / 12);
  b.armor("pelvis", add(
    paint(loft("y", [oct(-1.08, 0.3, 0.3, 0.34, 0.3, 0.1), oct(-0.72, 0.5, 0.5, 0.62, 0.56, 0.16), oct(-0.05, 0.57, 0.57, 0.9, 0.8, 0.2), oct(0.2, 1.2, 1.2, 1.1, 1.0, 0.3)], { c: 0.03, linear: true }), bottom),
    paint(loft("y", [round(0.04, 1.62), round(0.12, 1.8), round(0.42, 1.8)], { c: 0.02, linear: true }), pink), paint(loft("y", [round(0.4, 1.74), round(0.58, 1.54)], { c: 0.02, linear: true }), salt),
  ), { mat: pink, h: 0.025, name: "barbette" });
  b.frame("pelvis", add(
    sym(move(axle(0.52, 0.22, frame), 0.7, -0.4, 0)), cylm(1.36, 0.5, 0.66, steel),
    fine(add(...Array.from({ length: 12 }, (_, i) => [-0.3, 0, 0.3].map((u) => aim(nut(0.034), [Math.sin(facet(i)), 0, Math.cos(facet(i))], [Math.sin(facet(i)) * R + Math.cos(facet(i)) * u, 0.33, Math.cos(facet(i)) * R - Math.sin(facet(i)) * u]))).flat()), 0),
    paint(add(...Array.from({ length: 12 }, (_, i) => { const a = ((i + 0.5) / 12) * TAU; return tube([[Math.sin(a) * 1.8, 0.12, Math.cos(a) * 1.8], [Math.sin(a) * 1.8, 0.42, Math.cos(a) * 1.8]], 0.04); })), steel),
    paint(loft("y", [{ at: -1.04, p: [[-0.07, 0.2, 1], [0, 0.46, 1], [0.07, 0.2, 1]] }, { at: -0.7, p: [[-0.08, 0.4, 1], [0, 0.75, 1], [0.08, 0.4, 1]] }, { at: -0.04, p: [[-0.09, 0.7, 1], [0, 1.03, 1], [0.09, 0.7, 1]] }, { at: 0.1, p: [[-0.09, 0.8, 1], [0, 1.12, 1], [0.09, 0.8, 1]] }], { c: 0.01 }), salt),
  ), { h: 0.02, name: "pelvis fittings" });
  const FLAP = ribbed([{ y: -1.36, p: [[-0.36, 0.16, 1], [0.36, 0.08, 1], [0.46, -0.1, 1], [0.46, -0.26, 1], [-0.36, -0.26, 1]] }, { y: 0.1, p: [[-0.46, 0.16, 1], [0.46, 0.06, 1], [0.64, -0.16, 1], [0.64, -0.34, 1], [-0.46, -0.26, 1]] }]);
  b.armor("skirtF", add(
    paint(plank(FLAP, { y: [-1.36, -0.6, 0.06], a: [[0.02, 1], [1, 1], [1.98, 1]], t: 0.09, c: 0.025 }), pink), paint(plank(FLAP, { y: [-1.24, -0.7, -0.14], a: [[0.14, 1], [0.86, 1]], out: 0.05, t: 0.07, c: 0.025 }), salt),
  ), { mat: pink, h: 0.02, name: "apron" });
  b.frame("skirtF", add(...[0.24, 0.76].map((a) => pin(FLAP, turnX(cylm(0.055, -0.1, 0.1, steel)), 0.02, a, 0.02)), rivets(FLAP, [...level(-0.22, 0.2, 0.8, 4), ...level(-1.16, 0.2, 0.8, 4)], 0.05)), { h: 0.018, name: "apron hinges" });
}

const IN = 0.7, WATER = -0.36, BOOT = -0.54;
const section = (y: number, f: number, k: number, wide: number, crown = 0): Rib => {
  const at = (t: number): number => -IN + wide * t;
  return { y, p: [[-IN, f + crown, 1], [at(0.86), f, 1], [at(0.985), mix(f, WATER, 0.36)], [at(1), WATER], [at(0.99), BOOT], [at(0.95), BOOT - (k + BOOT) * 0.5, 1], [at(0.76), -k, 1], [at(0.09), -k, 1], [-IN, -k * 0.84, 1], [-IN, -k * 0.4, 1]] };
};
const local = (r: Rib, y: number, z: number): Rib => ({ y: r.y + y, p: r.p.map(([u, v, h]): Knot => [u, v + z, h]) });
const THIGH = ribbed([section(0.34, 0.16, 0.62, 1.05), section(0.12, 0.42, 0.7, 1.28), section(-0.5, 0.54, 0.86, 1.44), section(-1.5, 0.6, 1.0, 1.54), section(-2.9, 0.62, 1.06, 1.6)]);
const SHIN = ribbed([
  section(-2.9, 0.86, 0.88, 1.5), section(-3.45, 1.0, 1.02, 1.66), section(-4.15, 1.0, 1.2, 1.82), section(-4.95, 0.92, 1.34, 1.9), section(-5.85, 0.8, 1.34, 1.84), section(-6.7, 0.68, 1.24, 1.7),
].map((r) => local(r, -KNEE[1], -KNEE[2])));
const SHEET = [cover, pink, pink, salt, bottom, bottom, bottom, bottom, frame, frame];
type Edge = readonly [number, number?];
const EDGE: readonly Edge[] = [[0.76, 1], [1, 1], [1.5], [1.96, 1]], LOW: readonly Edge[] = [[2.03, 1], [2.5], [2.96, 1]], LIP: readonly Edge[] = [[9.6, 1], [10, 1], [10.15, 1]], BILGE: readonly Edge[] = [[4.1, 1], [4.96, 1]], CHINE: readonly Edge[] = [[5.05, 1], [5.95, 1]], FLAT: readonly Edge[] = [[6.05, 1], [6.95, 1]];
const strake = (f: Ribbed, y: readonly number[], a: readonly Edge[], mat: number, out = 0.06, t = 0.09, c = 0.022): Solid => paint(plank(f, { y, a, out, t, c }), mat);
const frames = (f: Ribbed, ys: readonly number[]): Solid => add(...ys.map((y) => strake(f, [y - 0.05, y + 0.05], [[8.1, 1], [9, 1], [9.56, 1]], inner, 0.07, 0.1, 0.012)));
const pipe = (f: Ribbed, list: readonly V2[], out: number, r: number, mat: number): Solid => paint(tube(trail(f, list, out, 3), r), mat);
const vent = (w: number, h: number, n: number): Solid => add(
  paint(extrude(cut2(rect(w, h, 0.05), rect(w - 0.07, h - 0.07, 0.02)), "y", -0.03, 0.06, 0.014), gun), paint(box(w - 0.06, 0.012, h - 0.06), dark),
  ...Array.from({ length: n }, (_, i) => paint(move(turn(box(w - 0.07, 0.014, (h / n) * 0.62, 0.005), 0.55, 0, 0), 0, 0.03, mix(-h + 0.07, h - 0.07, (i + 0.5) / n)), steel)),
);

const LEG: readonly Wedge[] = [band(bottom, 0, 0.62, -0.78, -4.6, -3.42), band(salt, 0, 0.62, -0.78, -3.32, -3.16)];
const WAKE: readonly Wedge[] = [[salt, [0, 1, -0.26, -0.36], [0, 0, -1, 0.1], [0, -1, 0, 0.4]]];

function thighs(b: Blueprint): void {
  const kneeCut = (s: Solid): Solid => pare(s, [-2.98, 0.2], [-1.5, -1.2], [-1, 0], bottom);
  b.armor("hip", kneeCut(THIGH.body({ ys: [0.34, 0.12, -0.5, -1.5, -2.9], ink: SHEET, ends: frame, c: 0.05 })), { mat: inner, h: 0.025, name: "thigh hull" });
  b.armor("hip", add(
    strake(THIGH, [-0.42, -0.9, -1.54], EDGE, pink, 0.075), strake(THIGH, [-1.6, -2.2, -2.86], EDGE, pink, 0.075), strake(THIGH, [-0.42, -1.2, -2.0], LOW, pink, 0.035), strake(THIGH, [-2.06, -2.5, -2.86], LOW, pink, 0.035),
    strake(THIGH, [-0.42, -1.5, -2.86], LIP, pink, 0.075), strake(THIGH, [-0.3, -0.36, -0.42], [[0.15, 1], [0.76, 1]], pink, 0.075),
  ), { mat: pink, h: 0.022, name: "thigh plating" });
  b.armor("hip", kneeCut(add(...[BILGE, CHINE, FLAT].flatMap((a, i) => [strake(THIGH, [-0.46, -1.0, i > 1 ? -1.42 : -1.7], a, bottom, 0.045), ...(i > 1 ? [] : [strake(THIGH, [-1.76, -2.2, -2.8], a, bottom, 0.045)])]))), { mat: bottom, h: 0.022, name: "thigh bottom plates" });
  b.armor("hip", kneeCut(frames(THIGH, [-0.4, -0.86, -1.32, -1.78, -2.24, -2.7])), { mat: inner, h: 0.022, name: "thigh frames" });
  const PIT: V3 = unit([0, -1.4, -1.48]), TX = -IN + 1.6 * 0.5;
  b.armor("hip", aim(add(paint(extrude(poly([[-0.66, -0.3, 0.05], [0.66, -0.3, 0.05], [0.7, 0.34, 0.05], [-0.7, 0.34, 0.05]]), "y", -0.03, 0.07, 0.022), pink), paint(extrude(rect(0.4, 0.13, 0.04), "y", 0.05, 0.1, 0.012), frame), fine(add(...[0.56, -0.56].flatMap((x) => [-0.19, 0.23].map((z) => move(nut(0.034), x, 0.07, z)))), 0)), PIT, [TX, -2.98 + 0.7266 * 1.42, 0.2 - 0.6873 * 1.42], [0, 1, 0]), { mat: pink, h: 0.02, name: "knee pit plate" });
  const hatch = add(
    paint(extrude(rect(0.3, 0.38, 0.09), "y", -0.03, 0.09, 0.02), gun), paint(extrude(rect(0.25, 0.33, 0.07), "y", 0.05, 0.135, 0.025), salt),
    fine(paint(add(...[-0.18, 0.18].map((z) => move(turnX(cyl(0.035, -0.055, 0.055, "y", 0.01)), -0.28, 0.1, z))), steel), 1), paint(tube([[0.12, 0.11, -0.09], [0.12, 0.19, -0.07], [0.12, 0.19, 0.07], [0.12, 0.11, 0.09]], 0.022), lime),
  );
  const bitts = (h = 0.2): Solid => add(paint(box(0.26, 0.03, 0.1, 0.02), gun), ...[-0.14, 0.14].map((x) => move(turned([[0, 0], [0.07, 0], [0.065, h - 0.05], [0.09, h - 0.04, 0.012], [0.09, h, 0.012], [0, h + 0.01]], steel), x, 0, 0)));
  const sea = add(
    paint(extrude(cut2(rect(0.36, 0.3, 0.06), rect(0.27, 0.21, 0.03)), "y", -0.03, 0.05, 0.014), steel), paint(box(0.28, 0.012, 0.22), dark), ...[-2, -1, 0, 1, 2].map((i) => fine(paint(move(box(0.016, 0.022, 0.22, 0.005), i * 0.1, 0.012, 0), brass), 1)),
    fine(add(...[1, -1].flatMap((x) => [1, -1].map((z) => move(nut(0.026), x * 0.315, 0.05, z * 0.255)))), 0),
  );
  b.frame("hip", add(
    pin(THIGH, hatch, -1.1, 0.42), pin(THIGH, bitts(), -1.88, 0.42), pin(THIGH, vent(0.34, 0.19, 4), -2.42, 0.42), pin(THIGH, sea, -0.92, 6.5, 0.045),
    pipe(THIGH, [[-0.2, 9.3], [-1.4, 9.3], [-2.84, 9.3]], 0.09, 0.055, steel), pipe(THIGH, [[-0.2, 9.46], [-1.4, 9.46], [-2.84, 9.46]], 0.08, 0.035, lime),
    aim(add(turned([[0, -0.1], [0.4, -0.1], [0.4, 0.05, 0.02], [0.32, 0.09, 0.02], [0.15, 0.09], [0.13, 0.15, 0.012], [0, 0.15]], steel), fine(paint(around(move(cyl(0.034, 0, 0.09, "y", 0.008), 0, 0, 0.36), "y", 8), gun), 0)), [1, 0.05, 0], [0.57, 0, -0.08]),
  ), { h: 0.018, name: "thigh deck fittings" });
  b.frame("hip", add(
    rivets(THIGH, [...upright(1.1, -0.5, -1.5, 7), ...upright(1.86, -0.5, -1.5, 7), ...upright(1.1, -1.64, -2.82, 8), ...upright(1.86, -1.64, -2.82, 8), ...level(-1.5, 1.2, 1.8, 3), ...level(-1.64, 1.2, 1.8, 3)], 0.075, 0.028),
    rivets(THIGH, [...upright(2.12, -0.5, -1.95, 8), ...upright(2.86, -0.5, -1.95, 8)], 0.035, 0.026), rivets(THIGH, [...upright(5.16, -0.54, -1.62, 6), ...upright(5.84, -0.54, -1.36, 5), ...level(-0.52, 6.12, 6.88, 5)], 0.045, 0.026),
  ), { h: 0.016, name: "thigh rivets" });
}

function shins(b: Blueprint): void {
  const kneeCut = (s: Solid): Solid => pare(s, [0.55, 0.56], [-1.2, -1.36], [-2, 0], bottom), heelCut = (s: Solid): Solid => pare(s, [-3.3, 0.1], [-2.62, -0.62], [-1, 0], bottom), toeCut = (s: Solid): Solid => pare(s, [-3.25, 0.08], [-2.52, 0.92], [-1, 0], pink);
  b.armor("knee", toeCut(heelCut(kneeCut(SHIN.body({ ys: [0.55, 0, -0.7, -1.5, -2.4, -3.2], ink: SHEET, ends: frame, c: 0.04 })))), { mat: inner, h: 0.025, name: "calf hull" });
  const R = 0.7, groove = (x: number): Dot[] => [[R, x - 0.05, 0.01], [R - 0.06, x - 0.03], [R - 0.06, x + 0.03], [R, x + 0.05, 0.01]];
  const cuff = (x: number): Solid => turned([[R - 0.08, x - 0.07], [R + 0.035, x - 0.07, 0.012], [R + 0.035, x + 0.07, 0.012], [R - 0.08, x + 0.07]], steel);
  b.frame("knee", add(
    turnX(add(turned([[0, -0.62], [0.58, -0.62, 0.03], [R, -0.52, 0.03], ...groove(-0.12), ...groove(0.28), [R, 0.68, 0.03], [0.58, 0.78, 0.03], [0, 0.78]], frame), cuff(-0.4), cuff(0.56))), move(axle(0.46, 0.8, frame), 0.1, 0, 0),
    move(aim(add(turned([[0, -0.04], [0.5, -0.04], [0.5, 0.05, 0.02], [0.42, 0.1, 0.02], [0.24, 0.1], [0.22, 0.16, 0.012], [0, 0.16]], pink), turned([[0.26, 0.08], [0.34, 0.08], [0.34, 0.115], [0.26, 0.115]], lime), fine(paint(around(move(cyl(0.034, 0.06, 0.12, "y", 0.008), 0, 0, 0.42), "y", 8), steel), 0)), [1, 0, 0], [0, 0, 0]), 0.93, 0, 0),
  ), { h: 0.02, name: "knee barrel" });
  const HAM: V3 = unit([0, 1.92, -1.75]), cxs = -IN + 1.7 * 0.5;
  b.armor("knee", aim(add(paint(extrude(poly([[-0.76, -0.38, 0.05], [0.76, -0.38, 0.05], [0.7, 0.36, 0.05], [-0.7, 0.36, 0.05]]), "y", -0.03, 0.08, 0.025), pink), move(vent(0.42, 0.15, 3), 0, 0.08, -0.02), fine(add(...[0.62, -0.62].flatMap((x) => [-0.27, 0.25].map((z) => move(nut(0.036), x, 0.08, z)))), 0)), HAM, [cxs, 0.55 - 0.6736 * 1.9, 0.56 - 0.739 * 1.9], [0, 1, 0]), { mat: pink, h: 0.02, name: "calf transom" });
  const wide = (y: number): number => mix(0.9, 0.78, Math.max(0, -0.2 - y) / 0.5), slim = (y: number): number => mix(0.08, 0.2, Math.max(0, -0.2 - y) / 0.5);
  b.armor("knee", add(
    paint(plank(SHIN, { y: [-0.68, -0.44, -0.2, 0.2, 0.5], a: [[slim, 1], [0.5], [wide, 1]], out: 0.16, t: 0.21, c: 0.05 }), pink)
  ), { mat: pink, h: 0.022, name: "kneecap" });
  b.armor("knee", dazzle(toeCut(add(
    strake(SHIN, [0.46, 0, -0.66], [[1.02, 1], [1.5], [1.96, 1]], pink, 0.075), strake(SHIN, [-0.72, -1.3, -1.9], [[0.76, 1], [1, 1], [1.09, 1]], pink, 0.08), strake(SHIN, [-1.96, -2.4, -3.1], EDGE, pink, 0.08), strake(SHIN, [-0.72, -1.7, -3.1], LIP, pink, 0.08),
    strake(SHIN, [0.3, 0, -0.66], LOW, pink, 0.035), strake(SHIN, [-1.96, -2.3, -2.6], LOW, pink, 0.035),
  )), LEG, KNEE), { mat: pink, h: 0.022, name: "calf plating" });
  b.armor("knee", strake(SHIN, [-0.72, -1.3, -1.9], [[1.11, 1], [1.5], [2], [2.5], [2.96, 1]], pink, 0.08), { mat: pink, h: 0.022, name: "number strake", marks: [{ key: "num/w/13", at: SHIN.at(-1.31, 2.02, 0.08), n: SHIN.n(-1.31, 2.02), up: [0, 0, 1], w: 0.84 }] });
  b.armor("knee", heelCut(kneeCut(add(
    ...[BILGE, CHINE, FLAT].flatMap((a) => [strake(SHIN, [-0.5, -1.0, -1.62], a, bottom, 0.045), strake(SHIN, [-1.68, -2.2, -2.9], a, bottom, 0.045)]),
    ...[5.5, 7.5].map((a) => paint(vane(SHIN, [-0.95, -1.3, -1.9, -2.5, -2.74], a, 0.035, -0.02, (y) => 0.05 + 0.24 * Math.sin(Math.PI * Math.min(1, Math.max(0, (-0.86 - y) / 1.95))) ** 0.7, 0.01), steel)),
  ))), { mat: bottom, h: 0.022, name: "bottom plates and bilge keels" });
  b.armor("knee", heelCut(kneeCut(frames(SHIN, [-0.5, -0.96, -1.42, -1.88, -2.34, -2.8]))), { mat: inner, h: 0.022, name: "calf frames" });
  const drumlet = add(
    ...[-0.3, 0.3].map((x) => paint(extrude(poly([[-0.17, 0], [0.17, 0], [0.09, 0.27, 0.05], [-0.09, 0.27, 0.05]]), "x", x - 0.03, x + 0.03, 0.01), gun)),
    move(turnX(turned([[0, -0.25], [0.2, -0.25, 0.012], [0.2, -0.2, 0.012], [0.11, -0.16], [0.11, 0.16], [0.2, 0.2, 0.012], [0.2, 0.25, 0.012], [0, 0.25]], steel)), 0, 0.2, 0), move(turnX(cylm(0.07, 0.29, 0.43, brass)), 0, 0.2, 0),
  );
  const RUNNER = trail(SHIN, [[-1.06, 0.4], [-1.5, 0.4], [-1.98, 0.4]], 0.05);
  const cowl = turned([[0, 0], [0.065, 0], [0.06, 0.12], [0.14, 0.13, 0.015], [0.14, 0.18, 0.02], [0, 0.24]], steel);
  b.frame("knee", add(
    pin(SHIN, drumlet, -0.98, 0.4), chain([step(RUNNER[0]!, SHIN.n(-1.06, 0.4), 0.3), step(RUNNER[1]!, SHIN.n(-1.06, 0.4), 0.12), ...RUNNER.slice(3).filter((_, i) => i % 3 === 0)], 0.78, { mat: iron, steps: 6 }),
    paint(plank(SHIN, { y: [-1.98, -1.6, -1.2], a: [[0.31, 1], [0.49, 1]], out: 0.012, t: 0.03, c: 0.004 }), steel), pin(SHIN, turned([[0.1, -0.02], [0.21, -0.02], [0.21, 0.05, 0.02], [0.14, 0.09, 0.02], [0.1, 0.07]], steel), -2.02, 0.4), pin(SHIN, cylm(0.11, -0.02, 0.015, dark), -2.02, 0.4),
    pin(SHIN, add(paint(box(0.1, 0.03, 0.24, 0.02), gun), ...[-0.13, 0.13].map((z) => move(turned([[0, 0], [0.06, 0], [0.055, 0.13], [0.08, 0.14, 0.01], [0.08, 0.18, 0.01], [0, 0.19]], steel), 0, 0, z))), -1.6, 0.67),
    pin(SHIN, cowl, -1.5, 0.19), pin(SHIN, cowl, -1.88, 0.19),
  ), { h: 0.018, name: "ground tackle" });
  const P = SHIN.at(-2.42, 0.85), Q = SHIN.at(-2.42, 0.06), len = P[0] - Q[0];
  b.armor("knee", aim(paint(extrude(poly([[0.2, -0.05], [0.04, 0.2, 0.012], [-0.05, 0.2, 0.012], [-0.1, -0.05]]), "x", -len / 2, len / 2, 0.02), salt), SHIN.n(-2.42, 0.4), [(P[0] + Q[0]) / 2, P[1], (P[2] + Q[2]) / 2], [0, 1, 0]), { mat: salt, h: 0.02, name: "breakwater" });
  const cx = -IN + 1.88 * 0.425, w = 0.5, floor = (y: number): number => SHIN.flat(y, 6.5)[1] + 0.06;
  const pod = (y: number, d: number): Slice => ({ at: y, p: [[cx + w, floor(y), 1], [cx + w, floor(y) - d * 0.62, 1], [cx + w * 0.76, floor(y) - d, 1], [cx - w * 0.76, floor(y) - d, 1], [cx - w, floor(y) - d * 0.62, 1], [cx - w, floor(y), 1]] });
  const collar = (y: number, d: number, g: number): Slice => {
    const z = floor(-2.3), q = 0.075, W = w + g;
    return { at: y, p: [[cx + W, z, 1], [cx + W, z - d * 0.62, 1], [cx + W * 0.76, z - d, 1], [cx - W * 0.76, z - d, 1], [cx - W, z - d * 0.62, 1], [cx - W, z, 1], [cx - W + q, z, 1], [cx - W + q, z - d * 0.62 + q * 0.3, 1], [cx - W * 0.76 + q * 0.3, z - d + q, 1], [cx + W * 0.76 - q * 0.3, z - d + q, 1], [cx + W - q, z - d * 0.62 + q * 0.3, 1], [cx + W - q, z, 1]] };
  };
  b.armor("knee", add(
    paint(loft("y", [pod(-1.1, 0.09), pod(-1.5, 0.36), pod(-2.28, 0.52)], { c: 0.02, linear: true, ends: dark }), bottom), paint(loft("y", [collar(-2.46, 0.56, 0.03), collar(-2.22, 0.56, 0.03)], { c: 0.014, linear: true }), salt),
    paint(loft("y", [pod(-1.66, 0.45), pod(-1.78, 0.48)], { c: 0.01, linear: true }), pink),
  ), { mat: bottom, h: 0.02, name: "calf jet" });
  b.frame("knee", add(
    ...[0.1, 0.24, 0.38].map((d) => paint(move(turn(box(w - 0.06, 0.016, 0.06, 0.006), -0.7, 0, 0), cx, -2.36, floor(-2.3) - d), steel)), paint(move(box(w - 0.08, 0.02, 0.05), cx, -2.29, floor(-2.3) - 0.28), heat),
    fine(add(...[-0.36, -0.12, 0.12, 0.36].map((x) => move(aim(nut(0.028), [0, 0, -1], [0, 0, 0]), cx + x, -2.34, floor(-2.3) - 0.56))), 0), ...[-1, 1].map((k) => fine(add(...[-1.34, -2.08].map((y) => move(aim(nut(0.03), [k, 0, 0], [0, 0, 0]), cx + k * w, y, floor(y) - 0.12))), 0)),
    paint(cyl(0.32, -3.5, -2.3, "y"), frame), move(turned([[0.28, -3.42], [0.48, -3.36, 0.03], [0.39, -3.24], [0.49, -3.14, 0.03], [0.4, -3.02], [0.5, -2.92, 0.03], [0.41, -2.8], [0.5, -2.7, 0.03], [0.28, -2.6]], rubber), 0, 0, 0.02),
    ...[0.24, -0.24].map((x) => add(paint(tube([[x, -2.2, -0.72], [x * 0.96, -2.86, -0.52]], 0.095), gun), paint(tube([[x * 0.96, -2.8, -0.54], [x * 0.9, -3.42, -0.36]], 0.055), steel))),
  ), { h: 0.02, name: "jet vanes and ankle rams" });
  b.frame("knee", add(
    rivets(SHIN, [...level(-0.79, 1.24, 2.86, 6), ...level(-1.83, 1.24, 2.86, 6), ...upright(1.1, -2.02, -2.62, 4), ...upright(1.86, -2.02, -2.92, 6), ...level(-2.0, 1.2, 1.8, 3)], 0.08, 0.028),
    rivets(SHIN, [...upright(2.12, 0.2, -0.6, 4), ...upright(2.86, 0.2, -0.6, 4), ...upright(2.12, -2.02, -2.54, 4), ...upright(2.86, -2.02, -2.54, 4)], 0.035, 0.026), rivets(SHIN, [[-0.5, 0.26], [-0.5, 0.74], [0.42, 0.14], [0.42, 0.85]], 0.16, 0.04),
    rivets(SHIN, [...upright(5.14, -1.1, -2.6, 8), ...upright(5.86, -1.1, -2.6, 8)], 0.045, 0.026), pipe(SHIN, [[-0.3, 9.3], [-1.6, 9.3], [-3.1, 9.3]], 0.09, 0.055, steel), pipe(SHIN, [[-0.3, 9.46], [-1.6, 9.46], [-3.1, 9.46]], 0.08, 0.035, lime),
  ), { h: 0.016, name: "calf rivets" });
  b.nozzle("knee", [cx, -2.44, floor(-2.3) - 0.28], [0, -1, -0.12], 0.4, "leg");
}

const hoof = (y: number, f: number, k: number, wide: number, crown = 0): Rib => {
  const r = section(y, f, k, wide, crown);
  return { y, p: [...r.p.slice(0, 9), [-IN, BOOT, 1], [-IN, WATER, 1]] };
};
const FOOT = ribbed([
  hoof(0.98, -0.14, 1.04, 1.36), hoof(0.72, -0.02, 1.17, 1.62), hoof(0.2, 0.08, 1.19, 1.86), hoof(-0.5, 0.12, 1.19, 1.92), hoof(-1.1, 0.16, 1.19, 1.82, 0.03), hoof(-1.7, 0.22, 1.18, 1.5, 0.05), hoof(-2.15, 0.29, 1.12, 1.02, 0.05), hoof(-2.45, 0.34, 1.0, 0.56, 0.03), hoof(-2.62, 0.36, 0.86, 0.2),
]);
const pin2 = (s: Solid, at: V3, n: V3): Solid => aim(s, unit(n), at, [0, 1, 0]);
const flat = (s: Solid): Solid => turn(s, -Math.PI / 2, 0, 0);
const bow = (s: Solid): Solid => move(flat(s), -TOE[0], -TOE[1], -TOE[2]);
function feet(b: Blueprint): void {
  const PAINT = [cover, pink, pink, bottom, bottom, bottom, bottom, bottom, bottom, bottom, pink], NOSE = [pink, ...PAINT.slice(1)];
  b.armor("ankle", flat(FOOT.body({ ys: [0.98, 0.72, 0.2, -0.5, -1.02], ink: PAINT, ends: bottom, c: 0.04 })), { mat: inner, h: 0.025, name: "foot hull" });
  b.armor("toe", bow(FOOT.body({ ys: [-1.06, -1.7, -2.15, -2.45, -2.62], ink: NOSE, ends: bottom, c: 0.03 })), { mat: inner, h: 0.025, name: "bow hull" });
  const shoe = (y: readonly number[]): Solid => strake(FOOT, y, [[6.08, 1], [6.92, 1]], rubber, 0.07, 0.11, 0.03);
  b.armor("ankle", dazzle(flat(add(
    shoe([0.24, 0.5, 0.86]), shoe([-0.36, -0.1, 0.14]), shoe([-0.98, -0.7, -0.46]), strake(FOOT, [0.66, 0.2, -0.4, -1.0], [[0.78, 1], [1, 1], [1.6], [2.4, 1]], pink, 0.05, 0.08), strake(FOOT, [0.92, 0.8, 0.66], [[0.06, 1], [0.94, 1]], pink, 0.07, 0.1),
    strake(FOOT, [0.88, 0.2, -0.4, -1.0], CHINE, bottom, 0.05, 0.08), strake(FOOT, [0.88, 0.2, -0.4, -1.0], [[10.12, 1], [11, 1], [11.05, 1]], pink, 0.05, 0.08),
  )), WAKE), { mat: pink, h: 0.022, name: "foot plating" });
  b.armor("toe", dazzle(bow(add(
    shoe([-1.62, -1.36, -1.1]), shoe([-2.1, -1.9, -1.72]), strake(FOOT, [-1.09, -1.5, -1.98], [[0.05, 1], [0.92, 1]], pink, 0.055, 0.08), strake(FOOT, [-1.09, -1.7, -2.15, -2.42], [[1.06, 1], [1.6], [2.4, 1]], pink, 0.05, 0.08), strake(FOOT, [-1.09, -1.7, -2.15, -2.42], CHINE, bottom, 0.05, 0.08), strake(FOOT, [-1.09, -1.7, -2.15, -2.42], [[10.12, 1], [10.94, 1]], pink, 0.05, 0.08),
  )), WAKE, TOE), { mat: pink, h: 0.022, name: "bow plating" });
  const anchor = add(
    paint(move(box(0.055, 0.05, 0.27, 0.015), 0, 0.05, -0.12), iron), paint(move(box(0.25, 0.07, 0.08, 0.025), 0, 0.06, 0.17), iron), ...[1, -1].map((k) => move(paint(extrude(poly([[-0.075, -0.02], [0.075, -0.02], [0.06, -0.3], [0, -0.42], [-0.06, -0.3]]), "y", 0.02, 0.09, 0.015), iron), k * 0.18, 0, 0.17)),
    move(add(turned([[0.1, -0.03], [0.21, -0.03], [0.21, 0.05, 0.02], [0.14, 0.09, 0.02], [0.1, 0.06]], steel), cylm(0.11, -0.03, 0.02, dark)), 0, 0, -0.42),
  );
  b.armor("ankle", flat(add(
    paint(extrude(poly([[0.02, -0.08], [0.5, -0.24, 0.03], [0.47, -0.5, 0.03], [0.1, -0.97], [0.02, -0.97]]), "x", -0.54, 0.7, 0.05), pink), paint(extrude(poly([[0.02, 0.42], [0.34, 0.5, 0.03], [0.32, 0.66, 0.03], [-0.02, 0.9]]), "x", -0.46, 0.56, 0.045), pink),
    pin2(vent(0.3, 0.11, 2), [0.08, -0.72, 0.3], [0, -0.62, 0.78]),
  )), { mat: pink, h: 0.022, name: "instep" });
  b.frame("ankle", flat(add(
    fine(add(...[0.55, 0.3, 0.05, -0.2, -0.45, -0.7, -0.92].map((y) => pin(FOOT, nut(0.028), y, 1.12, 0.05))), 0),
    move(paint(extrude(rect(0.5, 0.17, 0.07), "y", 0.94, 1.12, 0.035), rubber), -0.04, 0, -0.74), move(paint(extrude(rect(0.42, 0.05, 0.02), "y", 1.08, 1.15, 0.015), gun), -0.04, 0, -0.74),
    move(paint(ring(0.1, 0.034, "z"), steel), -0.04, 1.07, -0.36), paint(move(box(0.12, 0.05, 0.05, 0.015), -0.04, 0.98, -0.36), gun), fine(rivets(FOOT, upright(5.5, 0.7, -0.9, 6), 0.05, 0.03), 0),
  )), { h: 0.018, name: "foot fittings" });
  b.frame("ankle", add(ball(0.46), turnX(cylm(0.36, -0.5, 0.62, gun))), { mat: frame, name: "ankle joint" });
  b.frame("toe", bow(add(
    aim(scale(anchor, 0.66), FOOT.n(-1.52, 1.45), FOOT.at(-1.52, 1.45, 0.055), [0, 0, 1]),
    fine(add(...[-1.18, -1.4, -1.62, -1.84].map((y) => pin(FOOT, nut(0.028), y, 1.12, 0.05)), ...[-1.16, -1.43, -1.7, -1.93].flatMap((y) => [0.12, 0.85].map((a) => pin(FOOT, nut(0.028), y, a, 0.055)))), 0),
    pin(FOOT, add(turned([[0.07, -0.02], [0.15, -0.02], [0.15, 0.05, 0.02], [0.1, 0.07, 0.02], [0.07, 0.05]], steel), cylm(0.08, -0.02, 0.012, dark)), -1.36, 0.46, 0.055), pin(FOOT, turned([[0, 0], [0.05, 0], [0.045, 0.1], [0.08, 0.11, 0.01], [0.08, 0.15, 0.01], [0, 0.16]], steel), -1.78, 0.36, 0.055),
    paint(tube(trail(FOOT, [[-2.02, 0.98], [-2.25, 1], [-2.45, 1], [-2.62, 1]], 0.03), 0.035), lime),
  )), { h: 0.018, name: "anchor and bow fittings" });
}

const counter = (y: number, w: number, d: number, W: number): Rib => ({ y, p: [[0.5 * w, 0.14, 1], [0.96 * w, 0.1, 1], [W, 0.26, 1], [W + 0.07, 0.14], [W, 0.02, 1], [1.02 * w, -0.18, 1], [0.92 * w, -d, 1], [-0.92 * w, -d, 1], [-1.02 * w, -0.18, 1], [-W, 0.02, 1], [-W - 0.07, 0.14], [-W, 0.26, 1], [-0.96 * w, 0.1, 1], [-0.5 * w, 0.14, 1]] });
const STERN = ribbed([counter(0.2, 0.9, 0.46, 1.66), counter(-0.5, 0.95, 0.54, 1.7), counter(-1.3, 0.92, 0.58, 1.3), counter(-1.7, 0.84, 0.58, 0.94), counter(-2.05, 0.74, 0.54, 0.79)]);
function stern(b: Blueprint): void {
  b.armor("skirtB", STERN.body({ ys: [0.2, -0.5, -1.3, -1.7, -2.05], ink: [bottom, bottom, salt, salt, cover, pink, cover, pink, cover, salt, salt, bottom, bottom, bottom], ends: gun, c: 0.03 }), { mat: pink, h: 0.022, name: "counter" });
  b.armor("skirtB", aim(paint(extrude(rect(0.69, 0.17, 0.05), "y", -0.05, 0.03, 0.012), pink), STERN.n(-0.7, 6.5), STERN.at(-0.7, 6.5, 0.012), [0, 1, 0]), { mat: pink, h: 0.02, name: "name board", marks: [{ key: "text/w/BALLAST", at: STERN.at(-0.7, 6.5, 0.042), n: STERN.n(-0.7, 6.5), w: 1.2 }] });
  b.armor("skirtB", add(
    ...[(a: number, c: number): Edge[] => [[a, 1], [c, 1]], (a: number, c: number): Edge[] => [[13 - c, 1], [13 - a, 1]]].flatMap((q) => [
      strake(STERN, [0.16, -0.5, -1.0], q(4.08, 4.9), pink, 0.06, 0.09), strake(STERN, [0.16, -0.5, -1.0], q(5.06, 5.94), pink, 0.05, 0.08), strake(STERN, [-1.06, -1.5, -2.0], q(5.06, 5.94), pink, 0.05, 0.08),
    ]),
    strake(STERN, [0.16, -0.5, -1.3, -2.0], [[6.02, 1], [6.13, 1]], pink, 0.06, 0.09), strake(STERN, [0.16, -0.5, -1.3, -2.0], [[6.87, 1], [6.98, 1]], pink, 0.06, 0.09), strake(STERN, [0.16, 0.04], [[6.15, 1], [6.85, 1]], pink, 0.06, 0.09), strake(STERN, [-1.72, -2.0], [[6.15, 1], [6.85, 1]], pink, 0.06, 0.09),
  ), { mat: pink, h: 0.022, name: "counter plating" });
  const Z = -0.58;
  b.frame("skirtB", add(
    paint(tube([[-0.4, -0.24, Z + 0.04], [-0.4, -0.24, Z - 0.13], [0.4, -0.24, Z - 0.13], [0.4, -0.24, Z + 0.04]], 0.03), steel), move(turnX(cylm(0.075, -0.3, 0.3, steel)), 0, -1.86, Z - 0.1), sym(paint(move(box(0.03, 0.1, 0.1, 0.02), 0.34, -1.86, Z - 0.07), gun)),
    sym(move(aim(add(turned([[0, -0.02], [0.1, -0.02], [0.1, 0.02, 0.01], [0, 0.03]], gun), turned([[0, 0], [0.06, 0], [0.055, 0.12], [0.085, 0.13, 0.01], [0.085, 0.18, 0.01], [0, 0.19]], steel)), [0, 0, -1], [0, 0, 0]), 0.55, -1.36, Z)),
    move(aim(add(paint(extrude(rect(0.24, 0.2, 0.05), "y", -0.02, 0.05, 0.015), salt), paint(tube([[-0.08, 0.05, 0], [-0.07, 0.11, 0], [0.07, 0.11, 0], [0.08, 0.05, 0]], 0.018), lime)), [0, 0, -1], [0, 0, 0]), 0, -1.3, Z + 0.01),
    fine(add(...[4.2, 4.78, 5.2, 5.8].flatMap((a) => [a, 13 - a]).map((a) => rivets(STERN, upright(a, 0.1, -0.92, 5), a < 5 || a > 8 ? 0.06 : 0.05, 0.028))), 0),
  ), { h: 0.018, name: "quarterdeck" });
  const jet = add(
    paint(lathe(poly([[0.24, 0.12, 0.02], [0.29, 0.14, 0.02], [0.31, -0.1, 0.03], [0.28, -0.3, 0.015], [0.24, -0.3, 0.015], [0.25, -0.1]])), steel), cylm(0.24, -0.02, 0.05, heat), turned([[0, 0.02], [0.07, 0.02], [0.07, -0.16, 0.02], [0, -0.26]], brass), fine(paint(around(move(turn(box(0.075, 0.012, 0.075, 0.004), 0, 0, 0.6), 0.15, -0.12, 0), "y", 4), brass), 1),
  );
  b.armor("skirtB", sym(move(jet, 0.34, -2.12, -0.22)), { mat: steel, h: 0.02, name: "stern jets" });
  for (const k of [1, -1]) for (const craft of [false, true]) b.nozzle("skirtB", [k * 0.34, -2.42, -0.22], [0, -1, 0], 0.25, "back", craft);
}

const ARCH: V3 = [0.6, -0.35, 0];
function shields(b: Blueprint): void {
  const OUT: readonly V2[] = [[-0.3, 0.84], [0.5, 1.02], [1.24, 0.68], [1.7, -0.14], [1.78, -1.36]], thick = 0.13, J: V3 = [2.35, 2.25, -0.05];
  const inward = (list: readonly V2[], t: number): V2[] => list.map(([x, y], i): V2 => {
    const p = list[Math.max(0, i - 1)]!, q = list[Math.min(list.length - 1, i + 1)]!, l = Math.hypot(q[0] - p[0], q[1] - p[1]);
    return [x + ((q[1] - p[1]) / l) * t, y - ((q[0] - p[0]) / l) * t];
  });
  const INNER = inward(OUT, thick), shrink = (p: readonly V2[], k: number): V2[] => p.map(([x, y]): V2 => [ARCH[0] + (x - ARCH[0]) * k, ARCH[1] + (y - ARCH[1]) * k]);
  const shell = (list: readonly V2[], ins: readonly V2[]) => (at: number, k: number): Slice => ({ at, p: [...shrink(list, k), ...shrink(ins, k).reverse()].map(([x, y]): Knot => [x, y, 1]) });
  const base = shell(OUT, INNER), PAINT: readonly Wedge[] = [
    band(bottom, 0.2, 0.62, 0.76, 1.55, 2.2), band(salt, 0.2, 0.62, 0.76, 2.32, 2.48), band(bottom, 0.2, 0.62, 0.76, 2.6, 2.74), band(bottom, 0.1, 0.66, -0.74, 2.4, 2.74, [0.2, 0.62, 0.76, 1.4]),
  ];
  b.armor("pauldron", dazzle(paint(loft("z", [base(-1.26, 0.86), base(-0.96, 1), base(0.86, 1), base(1.16, 0.86)], { c: 0.02, linear: true }), pink), PAINT, J), { mat: pink, h: 0.022, name: "gun shield", marks: [{ key: "text/w/DW 1500", at: [1.76, -0.98, -0.05], n: [1, 0.06, 0], w: 1.2 }] });
  const lay = inward(OUT.slice(1), -0.07), over = shell([mid2(lay[0]!, lay[1]!, 0.12), lay[1]!, lay[2]!, mid2(lay[2]!, lay[3]!, 0.52)], inward([mid2(OUT[1]!, OUT[2]!, 0.12), OUT[2]!, OUT[3]!, mid2(OUT[3]!, OUT[4]!, 0.52)], 0.02));
  b.armor("pauldron", dazzle(paint(loft("z", [over(-0.72, 1), over(0.62, 1)], { c: 0.022, linear: true }), pink), PAINT, J), { mat: pink, h: 0.022, name: "applique plate" });
  const arc = Array.from({ length: 9 }, (_, i): V2 => {
    const a = -0.12 + (i / 8) * (Math.PI + 0.12);
    return [ARCH[0] + Math.cos(a) * 0.72, ARCH[1] + Math.sin(a) * 0.72];
  });
  const rimmed = shrink(OUT, 0.88), face = poly([...rimmed.slice().reverse(), ...arc.slice().reverse()].map(([x, y]): Dot => [x, y]));
  b.armor("pauldron", dazzle(add(paint(extrude(face, "z", 1.06, 1.15, 0.02), pink), paint(extrude(face, "z", -1.25, -1.16, 0.02), pink)), PAINT, J), { mat: pink, h: 0.022, name: "shield cheeks" });
  const edge = (z: number, k: number): V3[] => shrink(OUT.map(([x, y], i): V2 => [mix(x, INNER[i]![0], 0.5), mix(y, INNER[i]![1], 0.5)]), k).map(([x, y]): V3 => [x, y, z]);
  const LOWER = [edge(-1.26, 0.86)[4]!, edge(-0.96, 1)[4]!, edge(0.86, 1)[4]!, edge(1.16, 0.86)[4]!];
  const slope = unit([0.94, 0.53, 0]), mid: V3 = [1.53, 0.31, -0.05], out = (y: number, z: number, d = 0): V3 => [mix(1.7, 1.78, (-0.14 - y) / 1.22) + d, y, z];
  const lip = extrude(poly([...arc.map(([x, y]): V2 => [x, y]), ...arc.map(([x, y]): V2 => [ARCH[0] + (x - ARCH[0]) * 0.9, ARCH[1] + (y - ARCH[1]) * 0.9]).reverse()]), "z", 1.04, 1.21, 0.012);
  b.frame("pauldron", add(
    paint(tube(LOWER, 0.085), lime), paint(lip, salt), paint(move(lip, 0, 0, -2.36), salt),
    aim(add(paint(extrude(rect(0.26, 0.13, 0.04), "y", -0.03, 0.05, 0.015), gun), paint(move(turn(box(0.27, 0.022, 0.15, 0.012), -0.4, 0, 0), 0, 0.12, -0.04), pink), paint(add(...[-0.2, 0.2].map((x) => move(turnX(cyl(0.03, -0.04, 0.04, "y", 0.008)), x, 0.075, -0.17))), steel)), slope, mid, [0, 1, 0]),
    paint(tube([[0.3, 0.96, 0.5], [0.3, 1.13, 0.46], [0.3, 1.13, -0.56], [0.3, 0.96, -0.6]], 0.035), steel),
    fine(add(...[-0.86, 0.74].flatMap((z) => [-0.26, -0.58, -0.9, -1.2].map((y) => aim(nut(0.036), [1, 0.06, 0], out(y, z)))), ...[-0.42, 0, 0.36].map((z) => aim(nut(0.036), [1, 0.06, 0], out(-1.2, z))), ...[-0.62, 0.52].flatMap((z) => [-0.2, -0.44].map((y) => aim(nut(0.036), [1, 0.06, 0], out(y, z, 0.07)))), ...[-0.62, 0.52].flatMap((z) => [0.25, 0.8].map((t) => aim(nut(0.036), slope, step([mix(1.24, 1.7, t), mix(0.68, -0.14, t), z], slope, 0.07))))), 0),
    ...[0.5, -0.6].map((z) => paint(tube([[1.6, -0.9, z], [1.15, -0.5, z * 0.8], [0.72, -0.1, z * 0.5]], 0.05), gun)),
  ), { h: 0.018, name: "shield fittings" });
}

const drumOf = (r: number, h: number): Solid => {
  const face = add(
    turned([[0, h - 0.02], [r * 0.6, h - 0.02], [r * 0.56, h + 0.05, 0.02], [r * 0.3, h + 0.05], [r * 0.26, h + 0.1, 0.015], [0, h + 0.1]], gun), turned([[r * 0.66, h - 0.02], [r * 0.82, h - 0.02], [r * 0.82, h + 0.018], [r * 0.66, h + 0.018]], lime),
    fine(paint(around(move(box(0.03, 0.03, r * 0.13, 0.01), 0, h + 0.05, r * 0.42), "y", 6), steel), 1),
  );
  const back = add(
    turned([[r * 0.7, -h + 0.02], [r * 0.7, -h - 0.03, 0.012], [r * 0.84, -h - 0.03, 0.012], [r * 0.84, -h + 0.02]], salt), turned([[0, -h + 0.02], [r * 0.34, -h + 0.02], [r * 0.3, -h - 0.05, 0.02], [0, -h - 0.05]], gun),
    paint(around(move(box(0.05, 0.022, r * 0.19, 0.01), 0, -h - 0.004, r * 0.52), "y", 8, TAU / 16), pink), fine(paint(around(move(cyl(0.024, -h - 0.075, -h, "y", 0.006), 0, 0, r * 0.18), "y", 4), steel), 0),
  );
  return add(
    turned([[0, -h], [r * 0.9, -h], [r, -h + 0.05, 0.015], [r, -h + 0.13, 0.01], [r * 0.955, -h + 0.16], [r * 0.955, h - 0.16], [r, h - 0.13, 0.01], [r, h - 0.05, 0.015], [r * 0.9, h], [0, h]], salt),
    face, back, fine(paint(around(move(box(0.04, h - 0.17, 0.02, 0.006), 0, 0, r * 0.96), "y", 14), gun), 0),
  );
};
function arms(b: Blueprint): void {
  b.frame("shoulder", add(turned([[0, -0.66], [0.5, -0.66, 0.02], [0.66, -0.57, 0.05], [0.55, -0.47, 0.04], [0.71, -0.36, 0.05], [0.59, -0.25, 0.04], [0.74, -0.12, 0.05], [0.62, 0, 0.04], [0.72, 0.13, 0.05], [0.5, 0.28, 0.05], [0, 0.34]], cover), cylm(0.3, -2.3, -0.2, steel), turnX(cylm(0.3, -0.62, 0.62, gun)), fine(coil(0.38, 0.045, -1.86, -1.42, 3), 1)), { h: 0.02, name: "upper rod" });
  b.armor("shoulder", add(
    paint(loft("y", [oct(-0.5, 0.42, 0.42, 0.44, 0.44, 0.14), oct(-0.86, 0.5, 0.48, 0.52, 0.52, 0.16), oct(-1.42, 0.43, 0.42, 0.45, 0.45, 0.14)], { c: 0.03, linear: true }), pink), paint(loft("y", [oct(-1.06, 0.49, 0.47, 0.51, 0.51, 0.155), oct(-1.22, 0.475, 0.455, 0.495, 0.495, 0.15)], { c: 0.01, linear: true }), salt),
  ), { mat: pink, h: 0.022, name: "upper sleeve" });
  b.frame("elbow", add(axle(0.42, 0.4, gun), fine(paint(add(...[0.24, -0.24].map((z) => tube([[-0.1, -0.2, z * 1.4], [-0.12, -0.5, z * 1.9], [-0.1, -0.9, z * 1.7]], 0.05))), rubber), 1)), { h: 0.02, name: "elbow hub" });
  const F = (y: number, o: number, i: number, f: number, k: number, c: number): Slice => oct(y, o, i, f, k, c);
  b.armor("elbow", add(
    paint(loft("y", [F(-0.34, 0.4, 0.36, 0.42, 0.46, 0.13), F(-0.6, 0.5, 0.44, 0.54, 0.6, 0.17), F(-1.5, 0.49, 0.43, 0.52, 0.56, 0.17), F(-1.98, 0.42, 0.38, 0.46, 0.46, 0.15)], { c: 0.035, linear: true }), pink),
    paint(move(box(0.24, 0.62, 0.06, 0.025), 0, -1.16, 0.55), salt), paint(loft("y", [F(-1.96, 0.36, 0.33, 0.4, 0.4, 0.13), F(-2.12, 0.36, 0.33, 0.4, 0.4, 0.13)], { c: 0.01, linear: true }), lime), move(turned([[0, -2.32], [0.36, -2.32, 0.02], [0.38, -2.12], [0, -2.12]], steel), 0, 0, 0),
  ), { mat: pink, h: 0.022, name: "forearm" });
  b.armor("elbow", move(turnX(drumOf(0.56, 0.17)), 0.76, -1.12, -0.04), { mat: salt, h: 0.02, name: "spare drum" });
  b.frame("elbow", add(
    paint(add(...[0.4, -0.4].map((z) => move(box(0.1, 0.06, 0.08, 0.02), 0.54, -1.12, z - 0.04))), steel), fine(paint(tube([[0.5, -0.44, -0.04], [0.98, -0.5, -0.04], [0.99, -1.74, -0.04], [0.5, -1.78, -0.04]], 0.035), rubber), 1),
    fine(add(...[-0.64, -0.99, -1.33, -1.68].flatMap((y) => [-0.17, 0.17].map((x) => aim(nut(0.03), [0, 0, 1], [x, y, 0.61])))), 0), ...[-0.2, 0.2].map((x) => paint(tube([[x, -0.7, -0.58], [x, -1.3, -0.64], [x * 0.9, -1.9, -0.52]], 0.055), gun)),
  ), { h: 0.018, name: "drum rack" });
  hand(b, { k: 1.03, mat: frame, back: pink, pad: rubber, knuckle: steel });
}

function guns(b: Blueprint): void {
  const Z = 0.98, at = (s: Solid): Solid => move(s, 0, 0, Z), body = (y: number, w: number, up: number, low: number, c: number): Slice => oct(y, w, w, up, low, c);
  const heavy = add(
    at(paint(loft("y", [body(1.02, 0.2, 0.2, 0.24, 0.07), body(0.86, 0.27, 0.3, 0.32, 0.09), body(-0.86, 0.27, 0.32, 0.34, 0.09), body(-1.06, 0.22, 0.26, 0.28, 0.08), body(-1.3, 0.22, 0.24, 0.24, 0.08)], { c: 0.02, linear: true }), gun)),
    at(add(...[1, -1].map((k) => paint(move(box(0.03, 0.62, 0.17, 0.02), k * 0.27, 0.02, -0.02), pink)))), at(turned([[0, 0.98], [0.2, 0.98], [0.22, 1.1, 0.03], [0.22, 1.22, 0.04], [0, 1.26]], rubber)),
    at(turned([[0, -4.42], [0.105, -4.42], [0.15, -1.3], [0, -1.3]], gun)), at(paint(lathe(poly([[0.1, -4.3, 0.01], [0.17, -4.3, 0.015], [0.18, -4.44], [0.33, -5.02, 0.015], [0.27, -5.02, 0.01], [0.1, -4.5]])), gun)), at(turned([[0.14, -2.96], [0.3, -2.96, 0.02], [0.3, -2.8, 0.02], [0.14, -2.8]], lime)),
  );
  const trim2 = add(
    at(apart(add(paint(coil(0.235, 0.046, -2.8, -1.32, 9, 14), brass), turned([[0, -2.8], [0.17, -2.8], [0.17, -1.32], [0, -1.32]], steel)), paint(cyl(0.255, -2.8, -1.32, "y"), brass), paint(cyl(0.255, -2.8, -1.32, "y"), brass))), at(turned([[0.12, -1.4], [0.3, -1.4, 0.02], [0.3, -1.26, 0.02], [0.12, -1.26]], steel)),
    at(fine(add(...[-3.12, -3.26, -3.4, -3.54, -3.68].map((y) => turned([[0.1, y], [0.2, y + 0.02, 0.01], [0.2, y + 0.05, 0.01], [0.1, y + 0.07]], steel))), 1)), at(cylm(0.085, -4.9, -4.5, dark)),
    at(paint(add(...[1, -1].map((k) => tube([[k * 0.2, -1.2, -0.2], [k * 0.2, -3.0, -0.2]], 0.045))), steel)), at(paint(tube([[0, -1.2, -0.42], [0, -3.02, -0.42], [0, -3.02, -0.12]], 0.05), steel)),
    move(add(turned([[0, -2.52], [0.17, -2.52, 0.03], [0.19, -2.42, 0.02], [0.19, -1.92, 0.02], [0.17, -1.82, 0.03], [0, -1.82]], lead), turned([[0.1, -2.24], [0.2, -2.24], [0.2, -2.1], [0.1, -2.1]], lime)), 0, 0, Z - 0.44),
    paint(move(loft("z", [{ at: -0.62, p: [[-0.12, 0.2, 1], [0.12, 0.2, 1], [0.12, -0.12, 1], [-0.12, -0.12, 1]] }, { at: -0.2, p: [[-0.13, 0.16, 1], [0.13, 0.16, 1], [0.13, -0.16, 1], [-0.13, -0.16, 1]] }, { at: 0.7, p: [[-0.14, 0.24, 1], [0.14, 0.24, 1], [0.14, -0.2, 1], [-0.14, -0.2, 1]] }], { c: 0.05 }), 0, 0, 0), rubber), paint(tube([[0, -0.16, 0.6], [0, -0.52, 0.56], [0, -0.58, 0.3], [0, -0.44, 0.06], [0, -0.14, 0.02]], 0.035), steel),
    at(paint(add(move(box(0.03, 0.05, 0.16, 0.012), 0, 0.62, 0.42), move(aim(add(ring(0.2, 0.02), ring(0.09, 0.014), box(0.2, 0.012, 0.012), box(0.012, 0.012, 0.2)), [0, 1, 0], [0, 0, 0]), 0, 0.62, 0.74)), steel)), at(paint(move(add(box(0.016, 0.016, 0.14, 0.004), move(ball(0.035), 0, 0, 0.16)), 0, -1.2, 0.4), lime)),
    at(fine(add(...[-0.5, -0.15, 0.2, 0.55].flatMap((y) => [1, -1].flatMap((k) => [-0.13, 0.09].map((z) => aim(nut(0.024), [k, 0, 0], [k * 0.3, y, z]))))), 0)), at(paint(move(turnX(cyl(0.05, 0.2, 0.5, "y", 0.012)), 0, 0.5, 0.16), steel)), at(paint(move(ball(0.075), 0.52, 0.5, 0.16), rubber)),
  );
  const mag = add(move(turn(drumOf(0.58, 0.24), 0, 0, 0), 0, -0.3, Z + 0.76), paint(move(box(0.16, 0.26, 0.14, 0.03), 0, -0.3, Z + 0.34), steel));
  for (const [bone, k] of [["gun", false], ["gunL", true]] as const) {
    const s = (q: Solid): Solid => (k ? flip(q) : q);
    b.armor(bone, s(heavy), { mat: gun, h: 0.02, name: "repeater" });
    b.armor(bone, s(mag), { mat: salt, h: 0.02, name: "drum magazine" });
    b.frame(bone, s(trim2), { mat: steel, h: 0.018, name: "gun fittings" });
  }
  b.muzzles.gunR = { bone: "gun", at: [0, -5.08, Z] };
  b.muzzles.gunL = { bone: "gunL", at: [0, -5.08, Z] };
  b.muzzles.gun = { bone: "gun", at: [0, -5.08, Z] };
  b.muzzles.fore = { bone: "gun", at: [0, -2.4, Z - 0.44] };
  b.muzzles.palm = { bone: "wristL", at: [0, -0.9, 0.3] };
}
