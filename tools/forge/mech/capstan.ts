import { Blueprint } from "../blueprint.ts";
import { type Ribbed, form, glide, hull, pin, plank, ribbed } from "../form.ts";
import { type Lap, type Rail, type Spot3, bellowsOf, both, clad, cross, facing, hexa, lames, less, level, lie, nut, octa, panel, rail3, ribs, spread, sweep, whip } from "../joinery.ts";
import { HARD, KIND, M, aim, hand } from "../kit.ts";
import { type Knot, type Slice, type Solid, type Stop, type V2, type V3, add, apart, around, ball, box, cut2, extrude, fine, loft, move, ngon, paint, patch, poly, rect, ring, scale, tube, turn } from "../sdf.ts";
import { type Dot, TAU, cylm, join, mix, run, step, turnX, turnZ, turned, unit } from "../turnery.ts";

const { main: lacquer, second: scarlet, accent: marigold, frame, steel, rubber, heat, trim: brass, dark, gun, inner, lamp: amber, extra: gold, more: nashiji, wood: oak, cloth, rope: cord, iron, white: chalk, port: coal, star: ember, glass } = M;

export const CAPSTAN = {
  ...HARD,
  [lacquer]: { color: 0x3a1a44, rough: 0.3, metal: 0, kind: KIND.urushi },
  [scarlet]: { color: 0xb2243f, rough: 0.34, metal: 0, kind: KIND.urushi },
  [marigold]: { color: 0xf2a413, rough: 0.34, metal: 0 },
  [frame]: { color: 0x2f2a35, rough: 0.5, metal: 0.55 },
  [steel]: { color: 0xa3a4aa, rough: 0.3, metal: 0.92 },
  [rubber]: { color: 0x1c181f, rough: 0.88, metal: 0 },
  [brass]: { color: 0xcfa04a, rough: 0.26, metal: 0.98 },
  [dark]: { color: 0x120d15, rough: 0.8, metal: 0.2 },
  [gun]: { color: 0x4b4653, rough: 0.4, metal: 0.65 },
  [inner]: { color: 0x6a1f33, rough: 0.6, metal: 0.1 },
  [glass]: { color: 0x170d14, rough: 0.14, metal: 0 },
  [amber]: { color: 0xff9417, rough: 0.3, metal: 0, glow: 0.6 },
  [gold]: { color: 0xe2b659, rough: 0.34, metal: 0.95 },
  [nashiji]: { color: 0x3a1a44, rough: 0.3, metal: 0, kind: KIND.nashiji },
  [oak]: { color: 0xa87a48, rough: 0.6, metal: 0, kind: KIND.wood },
  [cloth]: { color: 0x2a1430, rough: 0.86, metal: 0, kind: KIND.cloth },
  [cord]: { color: 0xdcc695, rough: 0.92, metal: 0 },
  [iron]: { color: 0x3a363e, rough: 0.7, metal: 0.5, kind: KIND.cast },
  [coal]: { color: 0x7d1d12, rough: 0.6, metal: 0, glow: 0.16 },
  [ember]: { color: 0xc8501c, rough: 0.6, metal: 0, glow: 0.4 },
  [chalk]: { color: 0xf1eadb, rough: 0.6, metal: 0 },
};

const HIP: V3 = [1.4, -0.35, 0], KNEE: V3 = [0, -3.5, -0.05], ANKLE: V3 = [0, -3.75, 0.05], TOE: V3 = [0, -0.75, 1.1];
const RIM = 2.2;
const BARF: V3 = [RIM * Math.sin(1.36), 0, RIM * Math.cos(1.36)], BARB: V3 = [RIM * Math.sin(2.44), 0, RIM * Math.cos(2.44)];
const FLOOR = 6.95;

export default function capstan(): Blueprint {
  const b = new Blueprint("capstan", 17.5, CAPSTAN);
  b.ease = [1.35, 1.8];
  b.joint("root", null, [0, 0, 0]);
  b.joint("pelvis", "root", [0, 8.9, 0]);
  b.joint("waist", "pelvis", [0, 0.75, 0]);
  b.joint("barrel", "waist", [0, 0, 0]);
  for (const n of [1, 2, 3]) b.joint(`coil${n}`, "barrel", [0, 0, 0]);
  b.joint("bars", "waist", [0, 0, 0]);
  b.pair("barF", "bars", BARF);
  b.pair("barB", "bars", BARB);
  b.joint("chest", "waist", [0, 2.35, 0]);
  b.joint("house", "chest", [0, 1.02, -1.35]);
  b.joint("neck", "chest", [0, 2.6, 0.1]);
  b.joint("head", "neck", [0, 0.4, 0.1]);
  b.pair("pauldron", "chest", [2.3, 2.05, 0]);
  b.pair("shoulder", "chest", [2.95, 1.8, 0]);
  b.pair("elbow", "shoulder", [0.15, -2.55, 0]);
  b.pair("wrist", "elbow", [0, -2.5, 0]);
  b.pair("fingers", "wrist", [-0.06, -0.88, 0]);
  b.pair("tips", "fingers", [0, -0.68, 0]);
  b.joint("grapple", "elbowL", [1.24, -1.42, 0]);
  b.joint("gun", "wristR", [0.5, -0.68, 0]);
  b.joint("blade", "wristR", [0.5, -0.68, 0]);
  b.pair("hip", "pelvis", HIP);
  b.pair("knee", "hip", KNEE);
  b.pair("ankle", "knee", ANKLE);
  b.pair("toe", "ankle", TOE);
  b.pair("skirtF", "pelvis", [0.7, 0.25, 1.15]);
  b.joint("skirtB", "pelvis", [0, 0.25, -1.2]);
  b.lone = new Set(["barFL", "barFR", "barBL", "barBR", "gun", "blade"]);
  drum(b);
  bars(b);
  roofs(b);
  torso(b);
  house(b);
  head(b);
  arms(b);
  pelvis(b);
  legs(b);
  feet(b);
  cannon(b);
  b.fold("pelvis", [90, 0, 0], [0, FLOOR - 8.9, -3.6]);
  b.fold("barF", [-67, -50.3, -3.5]);
  b.fold("barB", [11.8, -17.3, 24.5]);
  b.fold("house", [-90, 0, 0], [0, 0.9, -0.55]);
  b.fold("neck", [-90, 0, 0], [0, 0.6, 0.3]);
  b.fold("pauldron", [-90, 14, 0], [0, -0.3, 0.2]);
  b.fold("shoulderR", [-82.1, 66.1, 37.5]);
  b.fold("elbowR", [-66.2, 0.9, -1.4]);
  b.fold("wristR", [-29, 43.2, -62.1]);
  b.fold("shoulderL", [-70.5, -34.9, -9.9]);
  b.fold("elbowL", [-67.3, -0.9, 1.3]);
  b.fold("wristL", [-39.8, -19, 29.9]);
  b.fold("fingers", [0, 0, 40]);
  b.fold("tips", [0, 0, 60]);
  b.fold("hip", [0, 0, 0], [-0.45, 0, 0]);
  b.muzzles["gun"] = { bone: "gun", at: [GX, -11.6, GY] };
  b.muzzles["blade"] = { bone: "blade", at: [0, 0, 7] };
  for (const craft of [false, true]) for (const x of [0.5, -0.5]) b.nozzle("house", [x, 0.5, -1.5], craft ? [0, 0, -1] : unit([0, -0.4, -1]), 0.44, "back", craft);
  b.nozzle("knee", [0, -2.42, -1.08], unit([0, -0.5, -1]), 0.36, "leg");
  b.nozzle("ankle", [0, -1.22, -0.24], [0, -1, 0], 0.36, "back", true);
  return b;
}

const COIL = 0.2, STEP = 0.36, TIER1 = 1.62, TIER2 = 1.95, LOW = 0.44;
const lay3 = (path: (s: number) => V3, turns: number, r: number, tracer = -1, per = 64): Solid => {
  const k = Math.round((path3(path) / (r * 7.2)) * 3) / 3 || 1;
  const make = (dense: number, round: 3 | 6 | 9): Solid => patch((u, v) => {
    const e = 0.002, p = path(v), d = unit(less(path(v + e), path(v - e))), side = unit(cross([0, 1, 0], d)), top = cross(d, side);
    const w = u * 3, i = w - Math.floor(w), a = u * TAU + v * TAU * k, q = r * (0.86 + 0.17 * Math.sin(Math.PI * i) ** 0.7), c = Math.cos(a) * q, s = Math.sin(a) * q;
    return [p[0] + side[0] * c + top[0] * s, p[1] + side[1] * c + top[1] * s, p[2] + side[2] * c + top[2] * s];
  }, { u: run(0, 1, round), v: run(0, 1, Math.ceil(dense * turns)), ring: true, ink: (u) => (Math.floor(u * 3) === tracer ? marigold : cord) });
  const plain = patch((u, v) => {
    const e = 0.002, p = path(v), d = unit(less(path(v + e), path(v - e))), side = unit(cross([0, 1, 0], d)), top = cross(d, side), a = u * TAU, c = Math.cos(a) * r * 0.96, s = Math.sin(a) * r * 0.96;
    return [p[0] + side[0] * c + top[0] * s, p[1] + side[1] * c + top[1] * s, p[2] + side[2] * c + top[2] * s];
  }, { u: run(0, 1, 5), v: run(0, 1, Math.max(3, Math.ceil(per * 0.25 * turns))), ring: true, ink: () => cord });
  return apart(make(per, 9), make(per * 0.62, 6), plain);
};
const path3 = (path: (s: number) => V3): number => {
  let l = 0;
  for (let i = 0; i < 64; i++) l += Math.hypot(...less(path((i + 1) / 64), path(i / 64)));
  return l;
};
const helix = (r: number, y0: number, pitch: number, turns: number, start: number) => (s: number): V3 => {
  const a = start + s * turns * TAU;
  return [Math.sin(a) * r, y0 + pitch * turns * s, Math.cos(a) * r];
};
function drum(b: Blueprint): void {
  b.frame("waist", add(cylm(0.9, -0.6, 2.9, frame), turned([[1.0, 2.3], [1.42, 2.3, 0.02], [1.5, 2.36, 0.02], [1.5, 2.44, 0.02], [1.0, 2.44]], gun)), { mat: frame, h: 0.03, name: "spindle" });
  const whelp = move(loft("y", [[0.14, 1.78, 0.17], [0.34, 1.62, 0.16], [0.6, 1.4, 0.13], [1.25, 1.34, 0.12], [1.9, 1.4, 0.13], [2.16, 1.52, 0.15], [2.26, 1.52, 0.15]].map(([y, r, w]): Slice => ({ at: y!, p: [[-w!, 0.9, 1], [-w!, r! - 0.05, 1], [-w! + 0.05, r!, 1], [w! - 0.05, r!, 1], [w!, r! - 0.05, 1], [w!, 0.9, 1]] })), { c: 0.02, linear: true, ink: [lacquer, lacquer, brass, lacquer, lacquer, lacquer] }), 0, 0, 0);
  b.frame("barrel", add(
    turned([[0, 0.1], [1.7, 0.1, 0.02], [1.74, 0.14, 0.02], [1.6, 0.26], [1.3, 0.4], [1.14, 0.8], [1.12, 1.25], [1.16, 1.75], [1.3, 2.12], [1.42, 2.22, 0.02], [1.42, 2.27, 0.02], [0, 2.27]], scarlet), around(whelp, "y", 8),
    fine(around(move(turn(nut(0.05), Math.PI / 2, 0, 0), 0, 1.25, 1.345), "y", 8), 1), fine(around(move(turn(nut(0.045), Math.PI / 2, 0, 0), 0, 0.72, 1.385), "y", 8), 1), fine(around(move(turn(nut(0.045), Math.PI / 2, 0, 0), 0, 1.78, 1.385), "y", 8), 1),
  ), { mat: scarlet, h: 0.02, name: "whelps" });
  const y = (i: number): number => LOW + STEP * i;
  const mark = (path: (s: number) => V3, s: number, r: number): Solid => {
    const p = path(s), d = unit(less(path(s + 0.002), path(s - 0.002)));
    return aim(turned([[0, -0.16], [r + 0.02, -0.16, 0.012], [r + 0.035, -0.12], [r + 0.035, 0.12], [r + 0.02, 0.16, 0.012], [0, 0.16]], marigold), d, p, [0, 1, 0]);
  };
  const one = helix(TIER1, y(0), STEP, 2, 0.5), two = helix(TIER1, y(2), STEP, 2, 0.5), three = helix(TIER1, y(4), STEP, 1.02, 0.5);
  const TURNS = 3.36, wide = glide([0, 0.12, 1], [TIER1, TIER2, TIER2]), high = glide([0, 0.12, 0.2, 1], [y(4) + STEP * 1.02, y(4) + 0.16, y(4) - 0.04, y(4) - 0.04 - STEP * TURNS * 0.8]);
  const over = (s: number): V3 => {
    const a = 0.5 + 1.02 * TAU + s * TURNS * TAU;
    return [Math.sin(a) * wide(s), high(s), Math.cos(a) * wide(s)];
  };
  const end = (path: (s: number) => V3, s: number): Solid => move(paint(ball(COIL * 0.9), cord), ...path(s));
  const socket = (p: V3, d: V3): Solid => aim(turned([[0, -0.42], [COIL + 0.02, -0.42, 0.02], [COIL + 0.045, -0.36], [COIL + 0.045, 0.04], [0.11, 0.2, 0.03], [0.11, 0.34, 0.03], [0, 0.34]], brass), d, p, [0, 1, 0]);
  b.armor("coil1", add(lay3(one, 2, COIL), mark(one, 0.02, COIL), mark(one, 0.94, COIL), end(one, 0), end(one, 1)), { mat: cord, name: "first turns" });
  b.armor("coil2", add(lay3(two, 2, COIL), mark(two, 0.94, COIL), end(two, 1)), { mat: cord, name: "second turns" });
  b.armor("coil3", add(lay3(three, 1, COIL), lay3(over, TURNS, COIL, 1), socket(over(1), unit(less(over(1), over(0.99))))), { mat: cord, name: "third turns" });
}

const flipped = ([x, y, z]: V3): V3 => [-x, y, z];
const LONG = 6.2;
const barOf = (long = LONG, grip = 1.9): Solid => {
  const s = long - LONG, w = glide([3.3, 3.8, 4.5, 5.5, 6.2], [0.15, 0.27, 0.45, 0.5, 0.36]), t = glide([3.3, 3.8, 4.5, 5.5, 6.2], [0.15, 0.13, 0.105, 0.09, 0.06]);
  const eight = (y: number, r: number): Slice => ({ at: y, p: Array.from({ length: 8 }, (_, i): Knot => [Math.cos((i + 0.5) * TAU / 8) * r, Math.sin((i + 0.5) * TAU / 8) * r, 1]) });
  const six = (y: number): Slice => ({ at: y + s, p: [[w(y), 0, 1], [w(y) * 0.34, t(y), 1], [-w(y) * 0.34, t(y), 1], [-w(y), 0, 1], [-w(y) * 0.34, -t(y), 1], [w(y) * 0.34, -t(y), 1]] });
  const blade = (ys: readonly number[], coat: number, c = 0): Solid => paint(loft("y", ys.map(six), { c }), coat);
  return add(
    paint(loft("y", [eight(0.5, 0.2), eight(1.6, 0.215 + s * 0.004), eight(3.35 + s, 0.155)]), marigold),
    paint(loft("y", [eight(-0.16, 0.2), eight(0.0, 0.25), eight(0.62, 0.25), eight(0.7, 0.225)], { c: 0.01, linear: true }), brass), turned([[0.2, 0.14], [0.268, 0.14, 0.01], [0.268, 0.2, 0.01], [0.2, 0.2]], dark), turned([[0.2, 0.44], [0.268, 0.44, 0.01], [0.268, 0.5, 0.01], [0.2, 0.5]], dark),
    turnX(turned([[0, -0.3], [0.09, -0.3, 0.02], [0.09, 0.3, 0.02], [0, 0.3]], steel)),
    move(whip(0.2, 1.0, 9, cloth), 0, grip + 0.5, 0), ...[grip - 0.05, grip + 1.05].map((y) => turned([[0.12, y - 0.05], [0.245, y - 0.05, 0.015], [0.245, y + 0.05, 0.015], [0.12, y + 0.05]], brass)),
    turned([[0.1, 3.12 + s], [0.2, 3.12 + s, 0.02], [0.2, 3.42 + s, 0.02], [0.1, 3.42 + s]], brass),
    blade([3.3, 3.8, 4.5, 5.2, 5.42], marigold), blade([5.42, 5.5], chalk), blade([5.5, 5.8, 6.08], nashiji), blade([6.08, 6.2], iron, 0.02),
  );
};
const HANGF = unit([0.3, -0.74, -0.6]), HANGB = unit([0.16, -0.72, -0.68]);
function bars(b: Blueprint): void {
  const lug = (at: V3): Solid => {
    const a = Math.atan2(at[0], at[2]);
    return turn(add(...[1, -1].map((s) => paint(move(box(0.055, 0.2, 0.3, 0.03), s * 0.33, 0, RIM - 0.02), brass)), paint(move(box(0.38, 0.13, 0.12, 0.02), 0, 0, RIM - 0.3), brass)), 0, a, 0);
  };
  const spots = [BARF, BARB, flipped(BARF), flipped(BARB)];
  b.frame("bars", add(turned([[1.6, -0.12], [1.98, -0.12, 0.02], [2.04, -0.06, 0.02], [2.04, 0.1, 0.02], [1.98, 0.16, 0.02], [1.6, 0.16]], lacquer), turned([[1.9, -0.03], [2.065, -0.03, 0.01], [2.065, 0.07, 0.01], [1.9, 0.07]], brass), ...spots.map(lug), fine(around(move(nut(0.045), 0, 0.165, 1.8), "y", 12, 0.13), 0)), { mat: lacquer, h: 0.02, name: "bar ring" });
  const teeth = Array.from({ length: 24 }, (_, i): V2[] => {
    const a = (i / 24) * TAU, c = ((i + 0.94) / 24) * TAU;
    return [[Math.cos(a) * 2.0, Math.sin(a) * 2.0], [Math.cos(c) * 1.82, Math.sin(c) * 1.82]];
  }).flat();
  b.frame("waist", add(paint(extrude(poly(teeth), "y", -0.34, -0.16, 0.012), iron), turned([[1.0, -0.46], [1.74, -0.46, 0.03], [1.8, -0.4, 0.02], [1.8, -0.3], [1.0, -0.3]], gun)), { mat: iron, h: 0.025, name: "pawl rim" });
  b.armor("barF", aim(barOf(), HANGF, [0, 0, 0], [0, 0, 1]), { mat: marigold, name: "front bar" });
  b.armor("barB", aim(barOf(), HANGB, [0, 0, 0], [1, 0, 0]), { mat: marigold, name: "back bar" });
  b.armor("blade", aim(move(barOf(8.6, 1.1), 0, -1.6, 0), [0, 0, 1], [0, 0, 0], [0, 1, 0]), { mat: marigold, name: "capstan bar" });
}

interface Roof {
  x0: number;
  x1: number;
  at(x: number, w: number, out?: number): V3;
  spot(x: number, w: number, out?: number): Spot3;
}
const roofOf = (xs: readonly number[], ys: readonly number[], zs: readonly number[], lift: number): Roof => {
  const y = glide(xs, ys), z = glide(xs, zs), x0 = xs[0]!, x1 = xs.at(-1)!, e = 0.01;
  const raw = (x: number, w: number): V3 => [x, y(x) + lift * Math.abs(w) ** 3 * (0.3 + (0.7 * (x - x0)) / (x1 - x0)), w * z(x)];
  const n = (x: number, w: number): V3 => unit(cross(less(raw(x, w + e), raw(x, w - e)), less(raw(x + e, w), raw(x - e, w))));
  const at = (x: number, w: number, out = 0): V3 => (out ? step(raw(x, w), n(x, w), out) : raw(x, w));
  return { x0, x1, at, spot: (x, w, out = 0) => {
    const fore = unit(less(raw(x + e, w), raw(x - e, w))), up = n(x, w);
    return { at: at(x, w, out), n: up, fore, down: fore };
  } };
};
const lineOf = (at: (t: number) => V3): Rail => ({ at, dir: (t) => unit(less(at(t + 0.01), at(t - 0.01))) });
const beamOf = (r: Rail, up: V3, p: readonly (readonly [number, number, number])[], ts: readonly number[], s = 1): Solid => {
  const list = s > 0 ? p : p.map(([x, y], i): readonly [number, number, number] => [-x, y, p[(i + p.length - 1) % p.length]![2]]).reverse();
  return sweep(r, up, () => list.map(([x, y]): V2 => [x, y]), ts, list.map((q) => q[2]));
};
const clasp = (at: (u: number, v: number, out: number) => V3, tall: number, coat: number, n = 12, lift = 0.028): Solid => {
  const h = (u: number): number => {
    const t = Math.min(u, 1 - u) * 2;
    return tall * (t < 0.24 ? 0.5 * Math.sin((t / 0.24) * Math.PI * 0.5) ** 0.7 : t < 0.42 ? mix(0.42, 0.9, Math.sin(((t - 0.24) / 0.18) * Math.PI * 0.5)) : mix(0.9, 1, (t - 0.42) / 0.58));
  };
  return paint(patch((u, v) => at(u, (v * 2 - 1) * h(Math.min(1, Math.max(0, u))), lift), { u: run(0, 1, n), v: run(0, 1, 2), t: 0.03 }), coat);
};
const UPPER = roofOf([-0.95, -0.3, 0.35, 1.0, 1.6, 2.2, 2.8], [0.56, 0.98, 1.12, 0.8, 0.31, 0.06, 0.2], [1.3, 1.62, 1.86, 1.98, 2.06, 2.18, 2.36], 0.24);
const LOWER = roofOf([0.5, 1.0, 1.6, 2.1, 2.62], [0.2, -0.06, -0.55, -0.82, -0.72], [1.5, 1.6, 1.7, 1.78, 1.92], 0.18);
const eaves = (f: Roof, n: number, m: number, from: number, tall: number): Solid[] => {
  const { x0, x1 } = f, ribsAt = spread(-0.9, 0.9, n - 1);
  const shell = patch((u, v) => f.at(mix(x0, x1, u), v * 2 - 1), { u: join(run(0, 0.9, 13, 1), run(0.9, 1, 1, 1)), v: run(0, 1, 10), t: 0.13, flip: true, back: scarlet, ink: (u) => (u > 0.9 ? nashiji : lacquer) });
  const batten = (w: number): Solid => add(
    beamOf(lineOf((t) => f.at(mix(x0 + 0.02, x1 + 0.02, t), w, -0.01)), [0, 1, 0], [[-0.075, 0, lacquer], [-0.05, 0.095, lacquer], [0.05, 0.095, lacquer], [0.075, 0, lacquer]], spread(0, 1, 13)),
    lie(add(paint(extrude(rect(0.082, 0.15, 0.03), "y", 0.02, 0.122, 0.015), brass), fine(paint(extrude(ngon(6, 0.045), "y", 0.1, 0.15, 0.01), gold), 1)), f.spot(x1 - 0.1, w)),
    fine(lie(paint(box(0.078, 0.052, 0.035, 0.01), brass), f.spot(mix(x0, x1, 0.36), w, 0.052)), 1),
  );
  const verge = (s: number): Solid => {
    const r = lineOf((t) => f.at(mix(x0 - 0.02, x1 + 0.05, t), s));
    const face = (u0: number, u1: number, y0: number) => (u: number, v: number, out: number): V3 => {
      const t = mix(u0, u1, u), p = r.at(t), d = r.dir(t);
      return [p[0] - d[1] * (y0 + v), p[1] + d[0] * (y0 + v), p[2] + s * (0.075 + out)];
    };
    const flat = (a: number, c: number, y0: number, k: number, coat: number): Solid => (s > 0 ? clasp(face(a, c, y0), k, coat) : clasp((u, v, o) => face(a, c, y0)(1 - u, v, o), k, coat));
    return add(
      beamOf(r, [0, 1, 0], [[0.03, 0.08, lacquer], [0.03, -tall, lacquer], [-0.075, -tall, scarlet], [-0.075, -tall + 0.07, brass], [-0.075, -tall + 0.1, lacquer], [-0.075, 0.08, lacquer]], spread(0, 1, 16), s),
      flat(0.21, 0.47, -tall * 0.36, tall * 0.4, brass), flat(0.86, 0.985, -tall * 0.36, tall * 0.4, brass), flat(0.02, 0.1, -tall * 0.36, tall * 0.4, brass),
      ...[0.27, 0.34, 0.41, 0.9, 0.95].map((t) => aim(nut(0.034), [0, 0, s], face(t, t, -tall * 0.36)(0, 0, 0.03))),
    );
  };
  const eave = beamOf(lineOf((t) => f.at(x1, t * 2 - 1)), [0, 1, 0], [[0.0, 0.05, brass], [0.0, -0.2, scarlet], [0.09, -0.18, brass], [0.09, -0.06, lacquer], [0.075, 0.05, lacquer]], spread(0, 1, 12));
  const rafter = (w: number): Solid => {
    const r = lineOf((t) => f.at(mix(from, x1 + 0.03, t), w, -0.24)), q = f.spot(x1 + 0.03, w, -0.24);
    return add(beamOf(r, [0, 1, 0], [[-0.065, 0.07, lacquer], [-0.065, -0.07, lacquer], [0.065, -0.07, lacquer], [0.065, 0.07, lacquer]], spread(0, 1, 5)), lie(paint(box(0.074, 0.08, 0.02, 0.006), gold), q));
  };
  return [shell, add(...ribsAt.map(batten), verge(1), verge(-1)), add(eave, ...spread(-0.93, 0.93, m - 1).map(rafter))];
};
function roofs(b: Blueprint): void {
  for (const [f, n, m, from, tall, name] of [[UPPER, 7, 12, 1.0, 0.36, "upper"], [LOWER, 6, 10, 1.1, 0.28, "lower"]] as const) {
    const [shell, top, under] = eaves(f, n, m, from, tall);
    b.armor("pauldron", shell!, { mat: lacquer, h: 0.025, name: `${name} roof` });
    b.frame("pauldron", top!, { mat: lacquer, h: 0.02, name: `${name} battens and verges` });
    b.frame("pauldron", under!, { mat: scarlet, h: 0.02, name: `${name} eaves` });
  }
}

type Lay = (a: number, c: number, out?: number) => Spot3;
const stroke = (lay: Lay, list: readonly V2[], w: number, out = 0.012): Solid => {
  const n = list.length - 1, d = list.slice(1).map((q, i): V2 => {
    const l = Math.hypot(q[0] - list[i]![0], q[1] - list[i]![1]);
    return [(q[0] - list[i]![0]) / l, (q[1] - list[i]![1]) / l];
  });
  const side = list.map((_, i): V2 => {
    const a = d[Math.max(0, i - 1)]!, c = d[Math.min(n - 1, i)]!, u = -a[1] - c[1], v = a[0] + c[0], k = 2 / (u * u + v * v);
    return [u * k, v * k];
  });
  return patch((u, v) => {
    const t = Math.min(n, Math.max(0, u * n)), i = Math.min(n - 1, Math.floor(t)), p = list[i]!, q = list[i + 1]!, a = side[i]!, c = side[i + 1]!, k = t - i, o = (v - 0.5) * w;
    return lay(mix(p[0] + a[0] * o, q[0] + c[0] * o, k), mix(p[1] + a[1] * o, q[1] + c[1] * o, k), out).at;
  }, { u: list.map((_, i): Stop => [i / n, 1]), v: run(0, 1, 1) });
};
const number = (lay: Lay, x: number, y: number, h: number, coat: number): Solid => {
  const at = (list: readonly V2[]): V2[] => list.map(([u, v]): V2 => [x + u * h, y + (v - 0.5) * h]), w = h * 0.19;
  return paint(add(stroke(lay, at([[-0.5, 0.66], [-0.3, 0.87], [-0.3, 0.45], [-0.3, 0]]), w), stroke(lay, at([[0.52, 0.905], [0.22, 0.905], [0.095, 0.78], [0.095, 0.5], [0.095, 0.22], [0.22, 0.095], [0.4, 0.095], [0.525, 0.22], [0.525, 0.42], [0.4, 0.545], [0.095, 0.545]]), w)), coat);
};
const WAVE = [[1, 0.513], [0.7, 0.614], [0.4, 0.632]] as const;
const waves = (lay: Lay, r: number, box2: readonly [number, number, number, number], keep: (a: number, c: number) => boolean, coat: number = gold, w = 0.036): Solid => {
  const [a0, a1, c0, c1] = box2;
  const make = (rings: number, most: number, wide: number): Solid => {
    const list: Solid[] = [];
    for (let j = 0, c = c0; c <= c1; j++, c += r / 2) for (let a = a0 + (j % 2 ? r : 0); a <= a1; a += r * 2) for (const [k, cut] of WAVE.slice(0, rings)) {
      const on = (t: number, q: number): V2 => [a + Math.cos(mix(cut, Math.PI - cut, t)) * q, c + Math.sin(mix(cut, Math.PI - cut, t)) * q];
      if ([0, 0.5, 1].every((t) => keep(...on(t, r * k)))) list.push(patch((u, v) => lay(...on(u, r * k + (v - 0.5) * wide), 0.012).at, { u: run(0, 1, Math.max(3, Math.round(most * k))), v: run(0, 1, 1), flip: true }));
    }
    return add(...list);
  };
  const far = make(1, 4, w * 1.8);
  return fine(paint(apart(make(3, 8, w), far, far), coat), 1);
};

const RING = form([{ y: 0, w: 2.32, f: 1.72, k: 1.66, e: 0.8 }, { y: 0.14, w: 2.4, f: 1.8, k: 1.74, e: 0.8 }, { y: 0.86, w: 2.46, f: 1.86, k: 1.8, e: 0.8 }, { y: 1.0, w: 2.4, f: 1.8, k: 1.74, e: 0.8 }]);
const PORTS = 16, BACK = [6, 7, 8, 9];
const portAt = (i: number): number => ((i + 0.5) / PORTS) * TAU;
const portWide = (a: number): number => {
  const p = RING.flat(0.5, a - 0.01), q = RING.flat(0.5, a + 0.01);
  return 0.02 / Math.hypot(q[0] - p[0], q[1] - p[1]);
};
const ten = (f: number, fx: number, fz: number, sx: number, sf: number, sb: number, bx: number, bz: number, k: number): Knot[] => [[0, f, 1], [fx, fz, 1], [sx, sf, 1], [sx, -sb, 1], [bx, -bz, 1], [0, -k, 1], [-bx, -bz, 1], [-sx, -sb, 1], [-sx, sf, 1], [-fx, fz, 1]];
const CORE = ribbed([
  { y: 0.92, p: ten(1.5, 1.1, 1.4, 2.2, 0.72, 0.75, 1.3, 1.46, 1.52) }, { y: 1.55, p: ten(1.55, 1.15, 1.45, 2.36, 0.74, 0.8, 1.35, 1.58, 1.64) }, { y: 2.1, p: ten(1.35, 1.0, 1.24, 2.02, 0.62, 0.7, 1.15, 1.34, 1.4) }, { y: 2.52, p: ten(0.98, 0.7, 0.92, 1.26, 0.46, 0.5, 0.8, 0.98, 1.02) },
]);
const BOWY = [0.9, 1.3, 1.75, 2.15, 2.46];
const BOW = ribs(BOWY, [
  [[0.1, 0.1, 0.1, 0.1, 0.1], [2.34, 2.34, 2.16, 1.82, 1.42]], [[1.12, 1.36, 1.5, 1.42, 1.1], [1.9, 1.84, 1.66, 1.38, 1.1]], [[1.86, 2.18, 2.34, 2.12, 1.52], [1.32, 1.14, 0.98, 0.86, 0.78]],
]);
const bell4 = (r0: number, r1: number, l: number, coat: number = gun): Solid => {
  const skin4 = (r: (t: number) => number, coat4: number, inside: boolean): Solid => patch((u, v) => {
    const k = (u * 4) % 4, i = Math.floor(k), t = (k - i) * 2 - 1, q = r(v), p: V2 = ([[q, t * q], [-t * q, q], [-q, -t * q], [t * q, -q]] as V2[])[i]!;
    return [p[0], v * l, p[1]];
  }, { u: run(0, 1, 4, 3).map(([x]): Stop => [x, 3]), v: run(0, 1, 3), ring: true, flip: inside, ink: () => coat4 });
  const out = (v: number): number => mix(r0, r1, v ** 1.5);
  return add(
    skin4(out, coat, false), skin4((v) => out(v) - 0.035, inner, true), paint(extrude(cut2(rect(r1 + 0.02, r1 + 0.02, 0.02), rect(r1 - 0.036, r1 - 0.036, 0.01)), "y", l - 0.03, l + 0.02, 0.008), brass),
    paint(move(box(r0 - 0.03, 0.012, r0 - 0.03), 0, 0.03, 0), heat), paint(loft("y", [[0.02, r0 * 0.62], [l * 0.55, r0 * 0.5], [l * 0.8, r0 * 0.12]].map(([y, r]): Slice => ({ at: y!, p: [[r!, r!, 1], [-r!, r!, 1], [-r!, -r!, 1], [r!, -r!, 1]] })), { linear: true }), gun),
  );
};
function torso(b: Blueprint): void {
  b.frame("chest", add(paint(hull(RING, [0.04, 0.96], -0.34, 24, 0), scarlet), paint(hull(RING, [-0.02, 0.05], -0.1, 32, 0.02), gun)), { mat: scarlet, h: 0.025, name: "socket well" });
  const hoop = (y0: number, y1: number, out: number, coat: number): Solid => paint(hull(RING, [y0, y1], out, 36, 0.02), coat);
  const blocks = Array.from({ length: PORTS }, (_, i) => {
    const a = (i / PORTS) * TAU, half = (TAU / PORTS) / 2, w = 0.25 * portWide(a + half), v = 0.25 * portWide(a - half);
    return plank(RING, { y: [0.18, 0.5, 0.82], a: [[a - half + v, 1], [a, 0], [a + half - w, 1]], out: 0, t: 0.36, c: 0.015 });
  });
  b.armor("chest", add(paint(add(...blocks), lacquer), hoop(0.02, 0.19, 0, lacquer), hoop(0.81, 0.98, 0, lacquer)), { mat: lacquer, h: 0.025, name: "drumhead" });
  const frameOf4 = (i: number): Solid => {
    const wide = 0.25, tall = 0.33, k = BACK.includes(i) ? 0.07 : 0.05, a = portAt(i);
    return add(
      pin(RING, paint(extrude(cut2(rect(wide + k, tall + k, 0.03), rect(wide - 0.02, tall - 0.02, 0.02)), "y", -0.05, 0.045, 0.014), brass), 0.5, a),
      BACK.includes(i) ? pin(RING, bell4(0.2, 0.3, 0.3), 0.5, a, 0.02) : fine(pin(RING, paint(extrude(rect(wide * 0.62, tall * 0.62, 0.03), "y", -0.1, 0.06, 0.03), dark), 0.5, a, -0.34), 1),
    );
  };
  b.frame("chest", add(
    ...Array.from({ length: PORTS }, (_, i) => frameOf4(i)), hoop(0.985, 1.035, 0.03, brass), hoop(-0.02, 0.025, 0.02, brass),
    ...Array.from({ length: PORTS }, (_, i) => [0.1, 0.9].map((y) => pin(RING, nut(0.034), y, (i / PORTS) * TAU, 0.005))).flat(),
  ), { mat: brass, h: 0.02, name: "socket frames" });
  b.armor("chest", add(paint(CORE.body({ out: -0.03, c: 0.03 }), lacquer), panel(CORE, [1.0, 1.55, 2.02], 2.08, 2.94, lacquer, 0.05), panel(CORE, [1.0, 1.55, 2.02], 7.06, 7.92, lacquer, 0.05), panel(CORE, [1.0, 1.55, 2.06, 2.44], 4.08, 4.8, lacquer, 0.06), panel(CORE, [1.0, 1.55, 2.06, 2.44], 5.2, 5.92, lacquer, 0.06), lames(CORE, 1.0, 2.1, 3, 3.07, 3.94, () => lacquer, -0.08, 0.13), lames(CORE, 1.0, 2.1, 3, 6.06, 6.93, () => lacquer, -0.08, 0.13)), { mat: lacquer, h: 0.025, name: "torso core" });
  const laps: readonly Lap[] = [[0, 0, 0, scarlet], [0, 0.05, 0.045, lacquer], [0, 1, 0.05, lacquer], [1, 0.9, 0.05, brass], [1, 1, 0.045, scarlet]];
  const bow = clad(BOW, laps, [[(y) => [BOW[2]!(y)[0] - 0.05, BOW[2]!(y)[1] - 0.16], scarlet], [(y) => [BOW[1]!(y)[0] - 0.05, BOW[1]!(y)[1] - 0.2], scarlet], [(y) => [0.1, BOW[0]!(y)[1] - 0.22], scarlet]], [0.98, 1.3, 1.75, 2.15, 2.42], scarlet, 0.03);
  b.armor("chest", both(paint(bow, lacquer)), { mat: lacquer, h: 0.025, name: "bow plates" });
  const front = facing(BOW, 0), flank = facing(BOW, 1);
  const span = (y: number): number => Math.hypot(BOW[1]!(y)[0] - BOW[0]!(y)[0], BOW[1]!(y)[1] - BOW[0]!(y)[1]);
  const lay: Lay = (a, c, out = 0) => front(Math.max(0.95, Math.min(2.44, c)), a / span(Math.max(0.95, Math.min(2.44, c))), 0.05 + out);
  b.frame("chest", both(add(
    waves(lay, 0.23, [0, 1.5, 0.98, 2.3], (a, c) => a > 0.08 && a < span(c) - 0.05 && c > 1.0 && c < 1.12 + a * 0.75),
    fine(paint(beamOf(lineOf((t) => front(1.0, mix(0.03, 1, t), 0.06).at), [0, 1, 0], [[0, 0.02, brass], [0, -0.05, brass], [0.03, -0.05, brass], [0.03, 0.02, brass]], spread(0, 1, 3), -1), brass), 1),
    ...spread(1.06, 2.36, 7).map((y) => lie(nut(0.028), flank(y, 0.95, 0.05))), ...[1.22, 1.5, 1.78].map((y) => lie(paint(extrude(rect(0.2, 0.05, 0.02), "y", -0.02, 0.012), dark), flank(y, 0.5, 0.05))),
  )), { mat: gold, h: 0.016, name: "bow inlay" });
  b.frame("chest", number(lay, 0.78, 2.06, 0.44, chalk), { mat: chalk, h: 0.016, name: "breast number" });
  const stem = rail3([[0, 0.12, 1.98], [0, 0.6, 2.28], [0, 1.25, 2.46], [0, 1.8, 2.24], [0, 2.3, 1.72], [0, 2.66, 1.34]]);
  b.armor("chest", beamOf(stem, [0, 0, 1], [[-0.12, -0.26, scarlet], [-0.12, 0.02, brass], [-0.075, 0.1, brass], [0.075, 0.1, brass], [0.12, 0.02, scarlet], [0.12, -0.26, scarlet]], spread(0, 1, 16)), { mat: brass, h: 0.02, name: "stem" });
  b.frame("chest", add(
    turned([[0.7, 2.6], [0.98, 2.6], [0.98, 2.86, 0.02], [0.92, 2.94, 0.02], [0.8, 2.94, 0.02], [0.72, 2.8]], scarlet), turned([[0.8, 2.42], [1.12, 2.42], [1.2, 2.5, 0.02], [1.2, 2.58, 0.02], [1.1, 2.64], [1.1, 2.72, 0.02], [1.0, 2.78, 0.02], [0.8, 2.78]], brass), fine(paint(add(...[2.52, 2.56].map((y) => move(ring(1.2, 0.01, "y"), 0, y, 0))), dark), 0),
  ), { mat: brass, h: 0.02, name: "collar" });
  for (const i of [6, 7]) b.nozzle("chest", RING.at(0.5, portAt(i), 0.06), unit([RING.n(0.5, portAt(i))[0] * 0.5, -0.5, RING.n(0.5, portAt(i))[2]]), 0.24, "back");
  for (const i of [8, 9]) b.nozzle("chest", RING.at(0.5, portAt(i), 0.06), unit([RING.n(0.5, portAt(i))[0] * 0.5, -0.5, RING.n(0.5, portAt(i))[2]]), 0.24, "back");
}

const KW = 1.5;
const KARA = glide([0, 0.36, 0.74, 1.1, 1.32, KW], [1.92, 1.78, 1.46, 1.24, 1.24, 1.34]);
const GABLE = -1.72;
const kara = (x: number, z: number, out = 0): V3 => {
  const s = Math.abs(x), g = (KARA(s + 0.01) - KARA(s - 0.01)) / 0.02, l = Math.hypot(1, g);
  return [x - (Math.sign(x) * g * out) / l, KARA(s) + out / l, z];
};
const emblem = (r: number, t = 0.05): Solid => add(
  paint(extrude(ngon(16, r), "y", -t, t * 0.4, 0.015), brass), paint(extrude(ngon(16, r * 0.8), "y", 0, t * 0.7, 0.01), lacquer),
  paint(around(move(box(r * 0.1, t * 1.1, r * 0.1), 0, 0, r * 0.56), "y", 8), gold), paint(extrude(ngon(12, r * 0.28), "y", 0, t * 1.4, 0.015), gold),
);
const karahafu = (lines: readonly number[]): [Solid, Solid] => {
  const xs = join(run(-KW, -0.36, 7), run(-0.36, 0, 3, 2), run(0, 0.36, 3), run(0.36, KW, 7));
  const shell = patch((u, v) => kara(mix(-KW, KW, u), mix(0.08, GABLE, v)), { u: xs.map(([x, k]): Stop => [(x + KW) / (KW * 2), k ?? 0]), v: run(0, 1, 2), t: 0.1, back: scarlet, ink: () => lacquer });
  const across = (z: number, x0: number, x1: number, y = 0): Rail => lineOf((t) => kara(mix(x0, x1, t), z, y));
  const board = (z: number, s: number, o: number): Solid => beamOf(across(z, 0, s * (KW + 0.04)), [0, 1, 0], [[-0.07, 0.09, lacquer], [0.1, 0.09, lacquer], [0.1, -0.15, brass], [0.1, -0.19, lacquer], [0.1, -0.24, scarlet], [0.1, -0.31, scarlet], [-0.07, -0.31, lacquer]], spread(0, 1, 13), s * o);
  const line = (z: number, s: number): Solid => beamOf(across(z, s * 0.06, s * (KW + 0.02), -0.01), [0, 1, 0], [[-0.075, 0, lacquer], [-0.05, 0.095, lacquer], [0.05, 0.095, lacquer], [0.075, 0, lacquer]], spread(0, 1, 10));
  const tip = (z: number, s: number): Solid => {
    const p = kara(s * (KW - 0.08), z, 0.03);
    return paint(move(turn(box(0.13, 0.085, 0.083, 0.02), 0, 0, s * 0.42), ...p), brass);
  };
  const hook = (s: number, x0: number, x1: number, y0: number, k: number): Solid => {
    const at = (u: number, v: number, out: number): V3 => {
      const q = kara(s * mix(x0, x1, s > 0 ? 1 - u : u), GABLE, y0 + v);
      return [q[0], q[1], GABLE - 0.1 - out];
    };
    return add(clasp(at, k, brass), ...[0.25, 0.5, 0.75].map((t) => aim(nut(0.034), [0, 0, -1], at(t, 0, 0.03))));
  };
  const crown = beamOf(lineOf((t) => [0, 1.92, mix(0.14, GABLE - 0.16, t)]), [0, 1, 0], [[-0.17, -0.03, lacquer], [-0.15, 0.13, brass], [-0.1, 0.18, nashiji], [0.1, 0.18, brass], [0.15, 0.13, lacquer], [0.17, -0.03, lacquer]], [0, 1]);
  return [shell, add(...[1, -1].flatMap((s) => [...lines.flatMap((z) => [line(z, s), tip(z, s)]), board(GABLE, s, 1), board(0.08, s, -1), hook(s, 0.98, 1.46, -0.03, 0.085)]), crown, move(turn(emblem(0.27, 0.07), -Math.PI / 2, 0, 0), 0, 1.72, GABLE - 0.13))];
};
function house(b: Blueprint): void {
  const [shell, trim] = karahafu([-0.12, -0.52, -0.92, -1.32]);
  b.armor("house", shell, { mat: lacquer, h: 0.025, name: "cowl roof" });
  b.frame("house", trim, { mat: lacquer, h: 0.02, name: "cowl trim" });
  const side = poly([[0.05, -0.1, 0.02], [0.05, 1.2], [-1.56, 1.2], [-1.62, 0.5, 0.03], [-1.5, -0.1, 0.02]]);
  b.armor("house", add(...[1, -1].map((s) => paint(extrude(side, "x", s * 1.06, s * 1.17, 0.02), lacquer)), paint(extrude(poly([[0.05, -0.12], [-1.5, -0.12, 0.02], [-1.56, 0.04, 0.02], [0.05, 0.04]]), "x", -1.12, 1.12, 0.01), lacquer)), { mat: lacquer, h: 0.02, name: "cowl walls" });
  const vane = (x: number): Solid => {
    const top = KARA(Math.abs(x)) - 0.2;
    return paint(extrude(poly([[-1.22, 0.02], [-1.22, top], [-1.52, top], [-1.55, 0.5], [-1.5, 0.02]]), "x", x - 0.032, x + 0.032, 0.012), scarlet);
  };
  const slats = (s: number): Solid => add(paint(move(box(0.012, 0.4, 0.5, 0.02), s * 1.172, 0.6, -0.76), dark), ...spread(0.28, 0.92, 5).map((y) => paint(move(turn(box(0.06, 0.012, 0.48, 0.004), 0, 0, s * -0.7), s * 1.195, y, -0.76), brass)));
  b.armor("house", add(paint(extrude(poly([[-1.08, 0.02], [1.08, 0.02], ...spread(1.08, -1.08, 12).map((x): V2 => [x, KARA(Math.abs(x)) - 0.1])]), "z", -0.08, 0.0), lacquer)), { mat: lacquer, h: 0.025, name: "bridge front" });
  b.frame("house", add(
    move(add(paint(extrude(cut2(rect(0.92, 0.27, 0.05), rect(0.84, 0.19, 0.02)), "z", -0.02, 0.07, 0.012), brass), paint(box(0.85, 0.2, 0.012), glass), paint(move(box(0.8, 0.035, 0.012), 0, 0.02, 0.014), amber), ...spread(-0.7, 0.7, 7).map((x) => paint(move(box(0.026, 0.2, 0.03), x, 0, 0.035), scarlet))), 0, 0.8, 0.0),
    ...spread(-0.9, 0.9, 8).map(vane), paint(extrude(poly([[-1.06, 0.02], [1.06, 0.02], ...spread(1.06, -1.06, 12).map((x): V2 => [x, KARA(Math.abs(x)) - 0.1])]), "z", -1.0, -0.97), inner),
    patch((u, v) => [mix(-1.03, 1.03, u), mix(0.05, 1.2, v), -1.05 - 0.06 * Math.sin(Math.PI * v)], { u: run(0, 1, 1), flip: true, v: [0, 0.1, 0.42, 0.6, 0.8, 1].map((v): Stop => [v, 1]), ink: (_, v) => (v < 0.1 ? ember : v < 0.42 ? heat : v < 0.6 ? ember : v < 0.8 ? coal : inner) }),
    paint(move(box(1.06, 0.03, 0.05, 0.01), 0, 0.98, -1.49), brass), paint(move(box(1.1, 0.045, 0.05, 0.012), 0, 0.06, -1.52), brass), ...[1, -1].map(slats),
    both(turnX(turned([[0, 1.0], [0.22, 1.0], [0.22, 1.3, 0.03], [0.12, 1.36, 0.02], [0, 1.36]], steel))),
  ), { mat: scarlet, h: 0.018, name: "cowl vanes" });
}

const SK = ribbed([
  { y: -0.14, p: ten(0.7, 0.36, 0.54, 0.6, 0.14, 0.26, 0.42, 0.62, 0.66) }, { y: 0.24, p: ten(1.0, 0.5, 0.78, 0.84, 0.2, 0.34, 0.56, 0.86, 0.92) }, { y: 0.6, p: ten(1.04, 0.56, 0.84, 0.92, 0.22, 0.36, 0.6, 0.96, 1.02) },
  { y: 1.06, p: ten(0.98, 0.54, 0.82, 0.9, 0.22, 0.36, 0.6, 0.96, 1.02) }, { y: 1.66, p: ten(0.9, 0.5, 0.76, 0.84, 0.2, 0.34, 0.56, 0.9, 0.96) },
]);
const NAPE = [form([{ y: 0.42, w: 1.3, f: 1.3, k: 1.46 }, { y: 0.7, w: 1.12, f: 1.12, k: 1.24 }, { y: 1.02, w: 1.02, f: 1.02, k: 1.1 }]), form([{ y: -0.06, w: 1.42, f: 1.42, k: 1.62 }, { y: 0.24, w: 1.2, f: 1.2, k: 1.36 }, { y: 0.56, w: 1.1, f: 1.1, k: 1.22 }])] as const;
const HAT = glide([0, 0.4, 0.8, 1.2, 1.5], [0.86, 0.76, 0.5, 0.17, 0.02]);
const HATY = 1.66;
function head(b: Blueprint): void {
  b.frame("neck", add(bellowsOf(0.46, -0.42, 0.42, 4), turned([[0, 0.3], [0.56, 0.3, 0.02], [0.56, 0.42, 0.02], [0, 0.42]], gun)), { mat: rubber, h: 0.025, name: "neck" });
  const chin = (a0: number, a1: number, coat: number, out: number): Solid => panel(SK, [-0.1, 0.24, 0.56], a0, a1, coat, out, 0.1, 0.02);
  b.armor("head", add(
    paint(SK.body({ ys: [-0.14, 0.24, 0.6], c: 0.02, out: -0.03 }), scarlet), paint(SK.body({ ys: [0.56, 1.06, 1.08], c: 0, out: -0.17 }), dark), paint(SK.body({ ys: [1.04, 1.06, 1.66], c: 0.02 }), lacquer),
    chin(0.12, 2.1, lacquer, 0.05), chin(7.9, 9.88, lacquer, 0.05), chin(2.22, 7.78, lacquer, 0.03),
  ), { mat: lacquer, h: 0.02, name: "mask" });
  const bars9 = spread(-2.1, 2.1, 10).map((a) => pin(SK, paint(box(0.036, 0.07, 0.26, 0.01), gun), 0.81, a, -0.04));
  b.frame("head", add(
    panel(SK, [0.62, 0.8, 1.0], -2.4, 2.4, glass, -0.13, 0.04, 0), panel(SK, [0.775, 0.855], -2.05, 2.05, amber, -0.1, 0.05, 0), ...bars9,
    ...[0.6, 1.03].map((y) => panel(SK, [y - 0.03, y + 0.03], -2.5, 2.5, brass, 0.045, 0.14, 0.012)),
    ...[2.5, 7.5].map((a) => pin(SK, paint(box(0.05, 0.09, 0.25, 0.015), brass), 0.815, a, 0)),
    pin(SK, paint(box(0.05, 0.06, 0.36, 0.02), brass), 0.22, 0, 0.02), both(add(...[[0.42, 1.8], [0.1, 1.7], [0.42, 0.5]].map(([y, a]) => pin(SK, nut(0.03), y!, a!, 0.05)))),
  ), { mat: amber, h: 0.016, name: "loophole" });
  NAPE.forEach((f, i) => {
    const [y0, y1] = [[0.42, 1.0], [-0.06, 0.54]][i]!, a0 = [1.62, 1.86][i]!;
    b.armor("head", patch((u, v) => f.at(mix(y1!, y0!, v), mix(a0, TAU - a0, u)), { u: run(0, 1, 12), v: [[0], [0.3], [0.62], [0.84, 1], [0.92, 1], [1]] as Stop[], t: 0.06, flip: true, back: scarlet, ink: (_, v) => (v > 0.92 ? brass : v > 0.84 ? scarlet : lacquer) }), { mat: lacquer, h: 0.022, name: `nape ${i + 1}` });
    b.frame("head", add(...spread(a0 + 0.2, TAU - a0 - 0.2, 6).map((a) => pin(f, nut(0.034), mix(y1!, y0!, 0.45), a, 0.002))), { mat: steel, h: 0.02, name: `nape rivets ${i + 1}` });
  });
  const wound = (r: number, w: number, f: number, k: number, y0: number, pitch: number, turns: number, start: number) => (s: number): V3 => {
    const a = start + s * turns * TAU, c = Math.cos(a);
    return [Math.sin(a) * (w + r), y0 + pitch * turns * s, c * ((c > 0 ? f : k) + r)];
  };
  const band = wound(0.09, 0.9, 0.96, 1.0, 1.12, 0.25, 2, 1.36);
  const knot = (points: readonly V3[], turns: number, tracer = -1): Solid => {
    const r = rail3(points);
    return add(lay3((s) => r.at(s), turns, 0.115, tracer, 64), move(paint(ball(0.105), cord), ...points[0]!), move(paint(ball(0.105), cord), ...points.at(-1)!));
  };
  b.armor("head", add(
    lay3(band, 2, 0.145, 1, 40), knot([[0.96, 1.06, 0.36], [1.17, 1.2, 0.3], [1.2, 1.38, 0.18], [1.1, 1.56, 0.06], [0.92, 1.62, 0.0]], 0.3), knot([[0.94, 1.1, 0.02], [1.2, 1.24, 0.08], [1.26, 1.36, 0.2], [1.12, 1.5, 0.34], [0.9, 1.56, 0.42]], 0.3),
    knot([[1.12, 1.34, 0.1], [1.32, 1.4, -0.1], [1.42, 1.3, -0.42], [1.5, 1.06, -0.72]], 0.3), knot([[1.12, 1.3, 0.14], [1.34, 1.18, 0.06], [1.4, 0.92, -0.1], [1.46, 0.62, -0.3]], 0.3),
    aim(turned([[0, -0.1], [0.13, -0.1, 0.01], [0.13, 0.1, 0.01], [0, 0.1]], marigold), unit([0.08, -0.24, -0.3]), [1.5, 1.06, -0.72]), aim(turned([[0, -0.1], [0.13, -0.1, 0.01], [0.13, 0.1, 0.01], [0, 0.1]], marigold), unit([0.06, -0.3, -0.2]), [1.46, 0.62, -0.3]),
  ), { mat: cord, h: 0.02, name: "headband" });
  const tilt = (s: Solid): Solid => move(turn(s, 0.09, 0, 0), 0, HATY, -0.03);
  const rim = (r: number): V2 => [r, HAT(r)];
  b.armor("head", tilt(add(
    turned([[0, HAT(0) + 0.0], ...[0.4, 0.8, 1.2, 1.46].map(rim), [1.5, 0.0, 0.01], [1.5, -0.05, 0.01], [1.44, -0.06]], lacquer),
    turned([[1.45, -0.06], [1.2, 0.09], [0.8, 0.4], [0.4, 0.64], [0, 0.72]].map(([r, y]): V2 => [r!, y!]).reverse(), scarlet),
  )), { mat: lacquer, h: 0.02, name: "drumhead hat" });
  const meridian: Rail = { at: (t) => { const r = mix(0.36, 1.5, t); return [0, HAT(r) - 0.01, r]; }, dir: (t) => { const r = mix(0.36, 1.5, t); return unit([0, HAT(r + 0.01) - HAT(r - 0.01), 0.02]); } };
  const batten = add(
    beamOf(meridian, [0, 1, 0], [[-0.05, 0, lacquer], [-0.032, 0.065, lacquer], [0.032, 0.065, lacquer], [0.05, 0, lacquer]], spread(0, 1, 7)),
    paint(move(turn(box(0.062, 0.05, 0.1, 0.012), 0.46, 0, 0), 0, HAT(1.42) + 0.02, 1.42), brass),
  );
  b.frame("head", tilt(add(around(batten, "y", 12), turned([[0, 0.8], [0.4, 0.74, 0.01], [0.42, 0.82, 0.02], [0.34, 0.9, 0.02], [0.2, 0.93], [0.18, 1.02, 0.03], [0, 1.02]], brass), fine(paint(around(move(box(0.03, 0.03, 0.045), 0, 0.89, 0.27), "y", 8), dark), 1), turned([[1.46, -0.075], [1.52, -0.075, 0.012], [1.52, -0.02, 0.012], [1.46, -0.02]], brass))), { mat: lacquer, h: 0.018, name: "hat battens" });
}

const UPARM = ribbed([octa(-0.42, 0.54, 0.56, 0.54, 0.54), octa(-0.9, 0.68, 0.72, 0.64, 0.66), octa(-1.5, 0.68, 0.73, 0.64, 0.66), octa(-2.02, 0.54, 0.58, 0.52, 0.52)]);
const FORE = ribbed([octa(-0.42, 0.48, 0.52, 0.48, 0.48), octa(-0.8, 0.7, 0.78, 0.66, 0.68), octa(-1.62, 0.7, 0.8, 0.66, 0.7), octa(-2.22, 0.5, 0.56, 0.48, 0.5)]);
const bound = (f: Ribbed, y0: number, y1: number, n: number, high = 0.06): Solid => {
  const row = spread(y0, y1, n * 2), flat = f.body({ ys: [y0, y1], out: high * 0.7, c: 0 });
  return paint(apart(f.body({ ys: row, out: (y) => (row.findIndex((v) => Math.abs(v - y) < 1e-6) % 2 ? high : 0.014), c: 0 }), flat, flat), cord);
};
const boss = (r: number, deep: number): Solid => add(turned([[0, -deep], [r, -deep], [r, 0, 0.03], [r * 0.82, 0.06, 0.02], [r * 0.7, 0.06, 0.01], [r * 0.64, 0.02], [0, 0.02]], brass), turned([[0, 0], [r * 0.4, 0, 0.01], [r * 0.4, 0.07, 0.02], [r * 0.22, 0.1, 0.02], [0, 0.1]], steel), fine(paint(around(move(box(r * 0.09, 0.03, r * 0.09), 0, 0.035, r * 0.53), "y", 8), dark), 0));
function arms(b: Blueprint): void {
  b.armor("shoulder", add(turnX(turned([[0, -0.62], [0.5, -0.62, 0.05], [0.66, -0.36], [0.7, 0], [0.66, 0.36], [0.5, 0.62, 0.05], [0, 0.62]], frame)), paint(UPARM.body({ c: 0.03 }), lacquer)), { mat: lacquer, h: 0.03, name: "upper arm" });
  b.armor("shoulder", add(lames(UPARM, -1.9, -0.5, 2, 0.12, 3.86, () => lacquer, -0.07, 0.11), lames(UPARM, -1.9, -0.5, 2, 4.14, 7.88, () => lacquer, -0.07, 0.11)), { mat: lacquer, h: 0.025, name: "arm lames" });
  b.frame("shoulder", add(
    aim(boss(0.46, 0.1), [1, 0, 0], [0.66, 0, 0]), ...[-1.17, -1.87].flatMap((y) => [panel(UPARM, [y - 0.03, y + 0.03], 0.1, 3.88, brass, 0.125, 0.1, 0.01), panel(UPARM, [y - 0.03, y + 0.03], 4.12, 7.9, brass, 0.125, 0.1, 0.01)]),
    ...[-0.7, -1.4].flatMap((y) => [1, 3, 5, 7].map((a) => pin(UPARM, nut(0.036), y, a - 0.35, 0.092))), turned([[0.3, -2.14], [0.6, -2.14, 0.02], [0.62, -2.04, 0.02], [0.3, -2.04]], brass),
  ), { mat: brass, h: 0.02, name: "arm trim" });
  b.frame("elbow", add(aim(whip(0.46, 0.86, 6, cord), [1, 0, 0], [0, 0, 0]), both(aim(boss(0.54, 0.12), [1, 0, 0], [0.5, 0, 0])), cylm(0.3, -0.7, -0.2, frame)), { mat: cord, h: 0.025, name: "elbow winding" });
  const plate = (a0: number, a1: number): Solid => panel(FORE, [-2.12, -1.62, -0.8, -0.54], a0, a1, lacquer, 0.08, 0.1, 0.025);
  b.armor("elbow", add(paint(FORE.body({ c: 0.03 }), lacquer), plate(0.1, 3.9), plate(4.16, 7.84)), { mat: lacquer, h: 0.025, name: "forearm" });
  const outer = (a: number, c: number, out = 0): Spot3 => {
    const p = FORE.at(c, 2 + a * 1.15, 0.08 + out), n = FORE.n(c, 2 + a * 1.15);
    return { at: p, n, fore: [0, -1, 0], down: [0, -1, 0] };
  };
  b.frame("elbow", add(
    waves(outer, 0.2, [-0.8, 0.8, -2.0, -0.7], (a, c) => Math.abs(a) < 0.78 && c > -2.04 && c < -1.42 + Math.abs(a - 0.2) * -0.5), ...[0.1, 3.72, 4.16, 7.66].map((a) => panel(FORE, [-2.12, -1.62, -0.8, -0.54], a, a + 0.18, scarlet, 0.1, 0.1, 0.01)),
    turned([[0.3, -2.4], [0.5, -2.4, 0.02], [0.58, -2.32, 0.02], [0.58, -2.22, 0.02], [0.3, -2.22]], brass), turned([[0.3, -0.5], [0.6, -0.5, 0.02], [0.62, -0.4, 0.02], [0.3, -0.36]], brass), ...[1, 3, 5, 7].map((a) => pin(FORE, nut(0.036), -0.7, a, 0.082)),
  ), { mat: gold, h: 0.018, name: "forearm trim" });
  hand(b, { k: 1.1, mat: frame, back: lacquer, pad: rubber, knuckle: brass });
  const flange = (y: number): Solid => turned([[0.1, y - 0.04], [0.5, y - 0.04, 0.015], [0.5, y + 0.04, 0.015], [0.1, y + 0.04]], brass);
  const reel = move(turnZ(add(whip(0.34, 0.44, 4, cord), flange(0.26), flange(-0.26), turned([[0, -0.42], [0.1, -0.42, 0.01], [0.1, 0.42, 0.01], [0, 0.42]], steel))), 1.24, -1.0, 0);
  b.frame("elbowL", add(reel, ...[1, -1].map((s) => paint(extrude(poly([[0.72, -0.66], [1.16, -0.78, 0.08], [1.4, -1.02, 0.12], [1.16, -1.2, 0.08], [0.72, -1.42]]), "z", s * 0.38 - 0.04, s * 0.38 + 0.04, 0.012), gun))), { mat: brass, h: 0.02, name: "line reel" });
  const fluke = tube([[0, 0.02, 0.06], [0, -0.16, 0.12], [0, -0.22, 0.3], [0, -0.08, 0.46], [0, 0.14, 0.5]], 0.062, { taper: 0.02 });
  b.armor("grapple", add(turned([[0, -0.98], [0.1, -0.98, 0.03], [0.1, 0.1, 0.02], [0.07, 0.16, 0.02], [0, 0.16]], steel), move(paint(around(fluke, "y", 4, 0.785), steel), 0, -0.86, 0), turned([[0, -0.6], [0.14, -0.6, 0.02], [0.14, -0.4, 0.02], [0, -0.4]], marigold), paint(move(turnX(ring(0.12, 0.036, "y")), 0, 0.24, 0), brass)), { mat: steel, h: 0.02, name: "grapnel" });
}

const PELV = ribbed([hexa(-1.08, 0.2, 0.42, 0.34, 0.34, 0.16, 0.46, 0.2), hexa(-0.62, 0.32, 0.86, 0.52, 0.52, 0.3, 0.9, 0.32), hexa(-0.12, 0.4, 1.1, 0.72, 0.72, 0.4, 1.12, 0.42), hexa(0.1, 0.5, 1.14, 1.12, 1.12, 0.42, 1.16, 0.56), hexa(0.34, 0.54, 1.16, 1.2, 1.2, 0.44, 1.18, 0.6)]);
interface Drop {
  at(x: number, y: number, out?: number): V3;
  spot(x: number, y: number, out?: number): Spot3;
}
const dropOf = (z: readonly number[], ys: readonly number[], bend: number, s: number): Drop => {
  const g = glide(ys.slice().reverse(), z.slice().reverse()), raw = (x: number, y: number): V3 => [x, y, s * (g(y) - bend * x * x)];
  const n = (x: number, y: number): V3 => {
    const v = unit(cross(less(raw(x + 0.01, y), raw(x - 0.01, y)), less(raw(x, y + 0.01), raw(x, y - 0.01))));
    return s > 0 ? v : [-v[0], -v[1], -v[2]];
  };
  const at = (x: number, y: number, out = 0): V3 => step(raw(x, y), n(x, y), out);
  return { at, spot: (x, y, out = 0) => ({ at: at(x, y, out), n: n(x, y), fore: unit(less(raw(x, y - 0.01), raw(x, y + 0.01))), down: [0, -1, 0] }) };
};
const flap = (d: Drop, left: (y: number) => number, right: (y: number) => number, y0: number, y1: number, n: number, s: number): Solid[] => {
  const x = (u: number, y: number): number => mix(left(y), right(y), u);
  const plate = patch((u, v) => d.at(x(u, mix(y0, y1, v)), mix(y0, y1, v)), { u: run(0, 1, 6), v: [[0], [0.25], [0.5], [0.72], [0.86, 1], [0.9, 1], [0.96, 1], [1]] as Stop[], t: 0.09, flip: s > 0, back: scarlet, ink: (_, v) => (v > 0.96 ? brass : v > 0.9 ? scarlet : v > 0.86 ? brass : lacquer) });
  const ribAt = (u: number): Solid => {
    const r = lineOf((t) => d.at(x(u, mix(y0 - 0.03, y1 - 0.02, t)), mix(y0 - 0.03, y1 - 0.02, t), -0.01)), q = d.spot(x(u, y1 + 0.08), y1 + 0.08);
    return add(beamOf(r, [0, 0, s], [[-0.055, 0, lacquer], [-0.036, 0.075, lacquer], [0.036, 0.075, lacquer], [0.055, 0, lacquer]], spread(0, 1, 7)), lie(paint(extrude(rect(0.064, 0.12, 0.02), "y", 0.01, 0.1, 0.012), brass), q));
  };
  return [plate, add(...spread(0.06, 0.94, n - 1).map(ribAt))];
};
function pelvis(b: Blueprint): void {
  b.armor("pelvis", add(paint(PELV.body({ c: 0.03 }), lacquer), panel(PELV, [-0.56, -0.14], 4.15, 4.85, scarlet, 0.04)), { mat: lacquer, h: 0.03, name: "hull seat" });
  b.frame("pelvis", add(both(aim(turned([[0, -0.5], [0.46, -0.5], [0.46, 0.04, 0.03], [0.36, 0.1, 0.02], [0, 0.1]], gun), [1, 0, 0], [0.92, -0.35, 0])), panel(PELV, [0.24, 0.34], 0, 7.999, brass, 0.05, 0.12, 0.015), ...level(0.16, 0, 8, 16).map(([y, a]) => pin(PELV, nut(0.036), y, a, 0.002)), both(add(...[0, 1].map((i) => paint(tube([[0.24 + i * 0.86, 0.16, 1.12], [0.24 + i * 0.86, 0.3, 1.22], [0.24 + i * 0.86, 0.32, 1.32]], 0.06), brass))))), { mat: brass, h: 0.02, name: "seat trim" });
  const front = dropOf([0.02, 0.1, 0.26, 0.56], [0.12, -0.7, -1.5, -2.15], 0.05, 1);
  const [plateF, ribsF] = flap(front, (y) => -0.56 + 0.03 * y, (y) => 0.74 - 0.13 * y, 0.12, -2.1, 4, 1);
  b.armor("skirtF", plateF!, { mat: lacquer, h: 0.022, name: "front apron" });
  b.frame("skirtF", add(ribsF!, turnX(turned([[0, -0.5], [0.08, -0.5, 0.01], [0.08, 0.68, 0.01], [0, 0.68]], steel))), { mat: lacquer, h: 0.02, name: "front apron ribs" });
  const back = dropOf([0.02, 0.14, 0.36, 0.72], [0.12, -0.7, -1.5, -2.2], 0.05, -1);
  const [plateB, ribsB] = flap(back, (y) => -0.98 + 0.12 * y, (y) => 0.98 - 0.12 * y, 0.12, -2.15, 6, -1);
  b.armor("skirtB", plateB!, { mat: lacquer, h: 0.022, name: "rear apron" });
  b.frame("skirtB", add(ribsB!, turnX(turned([[0, -0.9], [0.08, -0.9, 0.01], [0.08, 0.9, 0.01], [0, 0.9]], steel))), { mat: lacquer, h: 0.02, name: "rear apron ribs" });
}

const THIGH = ribbed([octa(0.34, 0.5, 0.56, 0.48, 0.5), octa(-0.36, 0.94, 1.04, 0.78, 0.88), octa(-1.5, 0.98, 1.06, 0.82, 0.92), octa(-2.5, 0.8, 0.84, 0.72, 0.66), octa(-2.92, 0.62, 0.66, 0.6, 0.5)]);
const SHIN = ribbed([hexa(-3.24, 0.12, 0.8, 0.62, 0.62, 0.4, 0.3, 0.5), hexa(-2.6, 0.12, 1.06, 0.62, 0.62, 0.5, 0.3, 0.5), hexa(-1.2, 0.12, 1.08, 0.62, 0.62, 0.5, 0.2, 0.5), hexa(-0.1, 0.12, 0.92, 0.6, 0.6, 0.4, 0.2, 0.5), hexa(0.3, 0.12, 0.66, 0.56, 0.56, 0.3, 0.2, 0.46)]);
const CHEEK: Dot[] = [[0.5, 0.36, 0.12], [0.78, -0.2, 0.1], [0.86, -1.2, 0.1], [0.82, -2.7, 0.06], [0.64, -3.42, 0.04], [-1.66, -3.42, 0.04], [-1.66, -2.66, 0.03], [-1.36, -2.66, 0.03], [-1.36, -1.96, 0.03], [-1.08, -1.96, 0.03], [-1.08, -1.26, 0.03], [-0.8, -1.26, 0.03], [-0.8, -0.6, 0.06], [-0.44, 0.1, 0.1], [-0.2, 0.36, 0.12]];
function legs(b: Blueprint): void {
  b.armor("hip", add(paint(THIGH.body({ c: 0.03 }), lacquer), panel(THIGH, [-2.42, -1.5, -0.5], -1.86, -0.05, lacquer, 0.1, 0.1, 0.025), panel(THIGH, [-2.42, -1.5, -0.5], 0.05, 1.9, lacquer, 0.1, 0.1, 0.025), lames(THIGH, -2.42, -0.5, 3, 2.1, 3.86, () => lacquer, -0.08, 0.13)), { mat: lacquer, h: 0.03, name: "thigh" });
  b.frame("hip", add(
    ...[-1.86, -0.05 - 0.14, 0.05, 1.76].map((a) => panel(THIGH, [-2.42, -1.5, -0.5], a, a + 0.14, scarlet, 0.115, 0.1, 0.012)), panel(THIGH, [-2.52, -2.42], -1.9, 1.94, brass, 0.13, 0.12, 0.015), ...[-1.11, -1.75, -2.385].map((y) => panel(THIGH, [y - 0.035, y + 0.035], 2.1, 3.86, brass, 0.145, 0.1, 0.012)),
    bound(THIGH, -2.87, -2.54, 3), turned([[0.4, -2.98], [0.66, -2.98, 0.02], [0.7, -2.88, 0.02], [0.4, -2.88]], brass),
    paint(tube([[-0.3, -0.72, -0.94], [-0.3, -1.62, -0.98]], 0.13), gun), paint(tube([[-0.3, -1.5, -0.98], [-0.3, -2.4, -0.76]], 0.075), steel), ...[[-0.66, -0.86], [-2.44, -0.68]].map(([y, q]) => paint(move(box(0.17, 0.13, 0.17, 0.03), -0.3, y!, q!), brass)), ...[-0.98, -1.5].map((y) => move(turned([[0.08, y - 0.045], [0.16, y - 0.045, 0.012], [0.16, y + 0.045, 0.012], [0.08, y + 0.045]], brass), -0.3, 0, mix(-0.94, -0.98, (-0.72 - y) / 0.9))),
    ...[-0.62, -1.4, -2.2].flatMap((y) => [-1.6, 1.62].map((a) => pin(THIGH, nut(0.036), y, a, 0.102))),
  ), { mat: brass, h: 0.02, name: "thigh trim" });
  b.frame("knee", add(aim(whip(0.5, 1.0, 7, cord), [1, 0, 0], [0, 0, 0]), both(aim(boss(0.6, 0.12), [1, 0, 0], [0.92, 0, 0])), turnX(turned([[0, -0.86], [0.3, -0.86], [0.3, 0.86], [0, 0.86]], frame))), { mat: cord, h: 0.025, name: "knee winding" });
  b.armor("knee", add(...[1, -1].map((s) => paint(extrude(poly(CHEEK), "x", s * 0.74 - 0.1, s * 0.74 + 0.1, 0.025), lacquer))), { mat: lacquer, h: 0.025, name: "carriage cheeks" });
  b.armor("knee", add(paint(SHIN.body({ c: 0.02 }), scarlet), panel(SHIN, [-3.1, -2.6, -1.2, -0.1, 0.16], -0.0, 1.4, lacquer, 0.07, 0.1, 0.025), panel(SHIN, [-3.1, -2.6, -1.2, -0.1, 0.16], 5.6, 7.0, lacquer, 0.07, 0.1, 0.025)), { mat: lacquer, h: 0.025, name: "shin bow" });
  const edge = (list: readonly V2[]): Solid => add(...[1, -1].map((s) => paint(tube(list.map(([z, y]): V3 => [s * 0.85, y, z]), 0.03), brass)));
  const onX = (s: Solid, y: number, z: number): Solid => move(turnX(s), 0, y, z);
  const roller = add(turned([[0, -0.4], [0.36, -0.4, 0.02], [0.34, 0], [0.36, 0.4, 0.02], [0, 0.4]], oak), ...[1, -1].map((s) => move(whip(0.33, 0.2, 2, cord), 0, s * 0.51, 0)), turned([[0, -0.66], [0.1, -0.66], [0.1, 0.66], [0, 0.66]], steel));
  const fall = (x: number): Solid => add(paint(tube([[x, -1.0, -1.08], [x, -2.8, -1.52], [x, -3.0, -1.54], [x, -3.16, -1.46], [x, -3.18, -1.34]], 0.065), cord), onX(move(whip(0.13, 0.2, 2, cord), 0, x < 0 ? 0.24 : -0.24, 0), -3.0, -1.36));
  b.frame("knee", add(
    edge([[-0.8, -0.62], [-0.8, -1.22], [-1.04, -1.22], [-1.08, -1.3], [-1.08, -1.92], [-1.32, -1.92], [-1.36, -2.0], [-1.36, -2.62], [-1.62, -2.62], [-1.66, -2.7], [-1.66, -3.38]]),
    ...[1, -1].flatMap((s) => [[0.42, -0.9], [0.42, -2.5], [-0.5, -1.1], [-0.8, -1.72], [-1.06, -2.4], [-1.3, -3.06], [0.36, -3.1]].map(([z, y]) => aim(add(turned([[0, -0.02], [0.1, -0.02], [0.1, 0.03, 0.015], [0, 0.03]], brass), move(nut(0.05), 0, 0.03, 0)), [s, 0, 0], [s * 0.84, y!, z!]))),
    onX(roller, -1.0, -0.7), fall(0.51), fall(-0.51), onX(turned([[0, -0.66], [0.13, -0.66], [0.13, 0.66], [0, 0.66]], brass), -3.0, -1.36),
    aim(bell4(0.27, 0.38, 0.5), unit([0, -0.5, -1]), [0.0, -2.2, -0.62], [1, 0, 0]),
  ), { mat: brass, h: 0.02, name: "carriage fittings" });
  const [cap, trim] = karahafu([-0.3, -0.8, -1.3]).map((q) => move(scale(turn(q, 0, Math.PI, 0), 0.54), 0, -0.52, 0.42)) as [Solid, Solid];
  b.armor("knee", cap, { mat: lacquer, h: 0.022, name: "knee gable" });
  b.frame("knee", trim, { mat: lacquer, h: 0.018, name: "knee gable trim" });
  const board = (k: number): Lay => (a, c, out = 0) => ({ at: [k * (0.84 + out), c, -a * k], n: [k, 0, 0], fore: [0, -1, 0], down: [0, -1, 0] });
  b.frame("knee", add(...[1, -1].map((k) => waves(board(k), 0.27, [-1.9, 1.9, -3.38, -1.2], (a, c) => {
    const z = -a * k;
    return z < 0.6 && z > -1.5 && c > -3.34 && c < -2.92 + (z + 1.5) * 0.62 && !(z < -1.3 && c > -2.75);
  }))), { mat: gold, h: 0.016, name: "cheek inlay" });
  const stem = rail3([[0, -3.16, 0.86], [0, -2.6, 1.12], [0, -1.8, 1.16], [0, -1.2, 1.14]]);
  b.frame("knee", beamOf(stem, [0, 0, 1], [[-0.1, -0.1, scarlet], [-0.1, 0.04, brass], [-0.06, 0.1, brass], [0.06, 0.1, brass], [0.1, 0.04, scarlet], [0.1, -0.1, scarlet]], spread(0, 1, 9)), { mat: brass, h: 0.02, name: "shin stem" });
}

const instep = (u: number, v: number, out = 0): V3 => {
  const raw = (p: number, q: number): V3 => {
    const x = mix(-0.84, 0.84, p), z = mix(0.42, 1.42, q);
    return [x, INSTEP(z) - 0.17 * Math.abs(x / 0.84) ** 1.6 + 0.1 * Math.abs(x / 0.84) ** 4 * q, z];
  };
  if (!out) return raw(u, v);
  const n = unit(cross(less(raw(u, v + 0.01), raw(u, v - 0.01)), less(raw(u + 0.01, v), raw(u - 0.01, v))));
  return step(raw(u, v), n, out);
};
const INSTEP = glide([0.42, 0.8, 1.15, 1.42], [-0.04, -0.27, -0.44, -0.46]);
function feet(b: Blueprint): void {
  const beam = (x: number, y0: number, y1: number, w: number, z0: number, z1: number, coat: number, c = 0.03): Solid => paint(move(box(w, (y1 - y0) / 2, (z1 - z0) / 2, c), x, (y0 + y1) / 2, (z0 + z1) / 2), coat);
  const runner = (x: number): Solid => paint(extrude(poly([[1.08, -1.18], [1.08, -0.7, 0.03], [-1.7, -0.7, 0.05], [-1.96, -0.86, 0.05], [-1.96, -1.18]]), "x", x - 0.25, x + 0.25, 0.035), oak);
  b.armor("ankle", add(runner(0.53), runner(-0.53), beam(0, -0.72, -0.44, 0.94, -1.42, -1.04, oak, 0.04), beam(0, -0.72, -0.44, 0.94, 0.3, 0.66, oak, 0.04)), { mat: oak, h: 0.03, name: "sled runners" });
  b.armor("ankle", add(paint(extrude(poly([[0.44, -0.98], [0.44, -0.5, 0.06], [0.2, -0.3, 0.08], [-0.6, -0.3, 0.08], [-0.92, -0.5, 0.06], [-0.92, -0.98]]), "x", -0.44, 0.44, 0.04), lacquer), paint(ball(0.46), frame)), { mat: lacquer, h: 0.03, name: "pedestal" });
  const cap = (x: number, y: number, z: number, w: number, h: number, d: number): Solid => paint(move(box(w, h, d, 0.02), x, y, z), brass);
  const lash = (x: number, z: number): Solid => add(...[1, -1].map((s) => paint(tube([[x - s * 0.3, -0.78, z - 0.27], [x - s * 0.18, -0.42, z - 0.14], [x + s * 0.18, -0.42, z + 0.14], [x + s * 0.3, -0.78, z + 0.27]], 0.055), cord)));
  const iron2 = (x: number): Solid => paint(extrude(poly([[1.06, -1.3], [1.06, -1.16], [-1.94, -1.16], [-2.0, -0.9], [-2.05, -0.92, 0.02], [-2.03, -1.3, 0.04]]), "x", x - 0.19, x + 0.19, 0.015), iron);
  b.frame("ankle", add(
    ...[0.53, -0.53].flatMap((x) => [iron2(x), cap(x, -0.94, -1.8, 0.265, 0.25, 0.07), cap(x, -0.94, 0.98, 0.265, 0.25, 0.07), lash(x, -1.23), lash(x, 0.48), ...[-1.5, -0.4, 0.8].map((z) => aim(nut(0.05), [Math.sign(x), 0, 0], [x + Math.sign(x) * 0.25, -0.94, z]))]),
    ...[-1.23, 0.48].flatMap((z) => [1, -1].map((s) => cap(s * 0.94, -0.58, z, 0.05, 0.155, 0.2))), move(whip(0.42, 0.26, 3, cord), 0, 0.36, 0),
    beam(0, -1.02, -0.98, 0.4, -0.86, 0.38, inner, 0), paint(move(box(0.3, 0.012, 0.44), 0, -1.03, -0.24), ember), paint(move(box(0.2, 0.012, 0.3), 0, -1.04, -0.24), heat), ...spread(-0.74, 0.26, 5).map((z) => beam(0, -1.17, -1.04, 0.29, z - 0.03, z + 0.03, scarlet, 0.008)), ...[1, -1].map((s) => beam(s * 0.28, -1.19, -0.98, 0.03, -0.84, 0.36, brass, 0.008)),
    both(aim(turned([[0.0, 0.0], [0.3, 0, 0.02], [0.3, 0.06, 0.02], [0.16, 0.1, 0.02], [0, 0.1]], brass), [1, 0, 0], [0.44, -0.06, 0])),
  ), { mat: iron, h: 0.02, name: "sled irons" });
  const shell = patch((u, v) => instep(u, v), { u: run(0, 1, 8), v: [[0], [0.33], [0.66], [0.88, 1], [0.94, 1], [1]] as Stop[], t: 0.08, flip: true, back: scarlet, ink: (_, v) => (v > 0.94 ? brass : v > 0.88 ? scarlet : lacquer) });
  const rib = (u: number): Solid => {
    const r = lineOf((t) => instep(u, mix(0.0, 1.02, t), -0.01)), p = instep(u, 0.95, 0.045), d = r.dir(0.93);
    return add(beamOf(r, [0, 1, 0], [[-0.05, 0, lacquer], [-0.034, 0.07, lacquer], [0.034, 0.07, lacquer], [0.05, 0, lacquer]], spread(0, 1, 6)), aim(paint(box(0.058, 0.1, 0.045, 0.01), brass), d, p, [0, 1, 0]));
  };
  b.armor("ankle", shell, { mat: lacquer, h: 0.022, name: "instep eave" });
  b.frame("ankle", add(...spread(0.06, 0.94, 4).map(rib)), { mat: lacquer, h: 0.02, name: "instep ribs" });
  const nose = cut2(poly([[-0.78, -0.02], [0.78, -0.02], [0.7, 0.3, 0.1], [0.27, 1.16, 0.1], [0.24, 1.52, 0.12], [-0.24, 1.52, 0.12], [-0.27, 1.16, 0.1], [-0.7, 0.3, 0.1]]), poly([[-0.26, 0.1], [0.26, 0.1], [0.24, 0.26, 0.05], [0, 0.78, 0.04], [-0.24, 0.26, 0.05]]));
  b.armor("toe", paint(extrude(nose, "y", -0.42, 0.04, 0.045), oak), { mat: oak, h: 0.03, name: "sled nose" });
  const strap = rail3([[0, -0.5, 0.0], [0, -0.5, 0.7], [0, -0.48, 1.2], [0, -0.36, 1.52], [0, -0.16, 1.62], [0, 0.04, 1.56], [0, 0.08, 1.2], [0, 0.08, 0.86]]);
  b.frame("toe", add(
    beamOf(strap, [1, 0, 0], [[-0.05, -0.17, iron], [-0.05, 0.17, iron], [0.03, 0.17, iron], [0.03, -0.17, iron]], spread(0, 1, 14)), ...[0.95, 1.12].map((z) => move(nut(0.05), 0, 0.12, z)), both(paint(extrude(poly([[0.3, -0.5], [0.72, -0.5], [0.72, -0.4], [0.3, -0.4]]), "z", -0.02, 0.36, 0.01), iron)),
    ...[1, -1].map((s) => paint(move(turn(box(0.05, 0.25, 0.26, 0.015), 0, -s * 0.46, 0), s * 0.5, -0.19, 0.7), brass)), paint(move(ring(0.19, 0.05, "x"), 0, 0.04, 1.68), brass),
  ), { mat: iron, h: 0.02, name: "nose strap" });
}

const held = (s: Solid): Solid => turn(s, Math.PI / 2, 0, 0);
const GX = -0.45, GY = -1.55;
function cannon(b: Blueprint): void {
  const eight = (z: number, r: number, k = 1): Slice => ({ at: z, p: Array.from({ length: 8 }, (_, i): Knot => [GX + Math.cos((i + 0.5) * TAU / 8) * r * 1.082, GY + Math.sin((i + 0.5) * TAU / 8) * r * 1.082 * k, 1]) });
  const z = (points: readonly (Dot | V2)[], coat: number): Solid => move(aim(turned(points, coat), [0, 0, 1], [0, 0, 0], [0, 1, 0]), GX, GY, 0);
  const along = (s: Solid, at: number): Solid => move(aim(s, [0, 0, 1], [0, 0, 0], [0, 1, 0]), GX, GY, at);
  const bore = glide([2.3, 4.4, 7.6, 10.1], [0.6, 0.53, 0.47, 0.46]);
  const tubeZ = (rows: readonly V2[], inks: readonly number[]): Solid => {
    const k = rows.length - 1, n = 8;
    return patch((u, v) => {
      const w = Math.min(k, Math.max(0, v * k)), i = Math.min(k - 1, Math.floor(w)), a = rows[i]!, c = rows[i + 1]!, r = mix(a[0], c[0], w - i) * 1.082, t = u * n, j = Math.floor(t);
      const p = ((j + 0.5) / n) * TAU, q = ((j + 1.5) / n) * TAU;
      return [GX + mix(Math.cos(p), Math.cos(q), t - j) * r, GY + mix(Math.sin(p), Math.sin(q), t - j) * r, mix(a[1], c[1], w - i)];
    }, { u: Array.from({ length: n + 1 }, (_, i): Stop => [i / n, 2]), v: rows.map((_, i): Stop => [i / k, 3]), ring: true, ink: (_, v) => inks[Math.min(k - 1, Math.floor(v * k))]! });
  };
  const barrel = add(
    paint(loft("z", [2.3, 4.4, 7.6, 10.1].map((q) => eight(q, bore(q))), { c: 0.01 }), gun),
    tubeZ([[0.44, 10.02], [0.47, 10.05], [0.6, 10.3], [0.86, 10.62], [0.9, 11.1], [0.84, 11.26], [0.88, 11.28], [0.74, 11.52], [0.5, 11.52]], [gun, gun, gun, gun, gun, brass, brass, brass]),
    z([[0.42, 10.9], [0.42, 11.5], [0.52, 11.5], [0.52, 10.9]], dark), z([[0.38, 10.0], [0.38, 10.9], [0.42, 10.94], [0.5, 10.94], [0.44, 10.0]], inner), z([[0, 9.96], [0.4, 9.96], [0.4, 10.08], [0, 10.08]], heat),
  );
  const bands = add(
    ...[2.55, 5.05, 9.86].map((q) => paint(loft("z", [eight(q - 0.09, bore(q) + 0.05), eight(q + 0.09, bore(q) + 0.05)], { c: 0.02 }), brass)),
    paint(loft("z", [eight(10.55, 0.87), eight(10.72, 0.93)], { c: 0.015 }), gold),
    z([[0.41, 11.44], [0.62, 11.44], [0.62, 11.54, 0.02], [0.54, 11.62, 0.02], [0.46, 11.62, 0.02], [0.41, 11.55]], brass),
    ...[3.55, 6.55, 8.7].flatMap((q) => [along(whip(bore(q) * 1.09, 0.7, 7, cord), q), ...[-0.42, 0.42].map((d) => along(turned([[bore(q), d - 0.045], [bore(q) * 1.09 + 0.09, d - 0.045, 0.015], [bore(q) * 1.09 + 0.09, d + 0.045, 0.015], [bore(q), d + 0.045]], brass), q))]),
    paint(extrude(poly([[9.55, 0.5], [9.6, 0.72, 0.02], [9.8, 0.78, 0.02], [9.86, 0.5]].map(([q, v]): V2 => [q!, GY + v!])), "x", GX - 0.035, GX + 0.035, 0.008), brass),
    ...[1, -1].map((s) => paint(extrude(poly([[2.9, 0.55], [2.92, 0.8, 0.02], [3.1, 0.8, 0.02], [3.12, 0.55]].map(([q, v]): V2 => [q!, GY + v!])), "x", GX + s * 0.1 - 0.035, GX + s * 0.1 + 0.035, 0.008), brass)),
  );
  const fore = (q: number, w: number, d: number): Slice => ({ at: q, p: ([[w, 0.12], [w * 1.02, -w * 0.5], [w * 0.62, -d], [-w * 0.62, -d], [-w * 1.02, -w * 0.5], [-w, 0.12]] as V2[]).map(([x, y]): Knot => [GX + x, GY + y, 1]) });
  const stock = add(
    paint(loft("z", [fore(1.9, 0.72, 0.95), fore(3.2, 0.66, 0.86), fore(5.0, 0.62, 0.74), fore(7.7, 0.58, 0.64)], { c: 0.03 }), oak), paint(loft("z", [fore(7.62, 0.61, 0.68), fore(8.0, 0.59, 0.64)], { c: 0.03 }), brass),
    ...[1, -1].map((s) => fine(paint(tube([[GX + s * 0.7, GY - 0.2, 2.3], [GX + s * 0.66, GY - 0.2, 5.0], [GX + s * 0.6, GY - 0.2, 7.5]], 0.03), brass), 1)),
  );
  const box8 = (q: number, w: number, up: number, down: number): Slice => ({ at: q, p: ([[w * 0.62, up], [w, up - 0.2], [w, -down + 0.24], [w * 0.62, -down], [-w * 0.62, -down], [-w, -down + 0.24], [-w, up - 0.2], [-w * 0.62, up]] as V2[]).map(([x, y]): Knot => [GX + x, GY + y, 1]) });
  const receiver = add(
    paint(loft("z", [box8(-0.7, 0.66, 0.56, 0.74), box8(0.1, 0.76, 0.68, 0.96), box8(1.5, 0.78, 0.7, 1.02), box8(2.2, 0.7, 0.62, 0.98)], { c: 0.04 }), lacquer),
    paint(loft("z", [box8(-0.86, 0.62, 0.52, 0.7), box8(-0.7, 0.7, 0.6, 0.78)], { c: 0.02 }), brass), paint(loft("z", [box8(2.1, 0.75, 0.67, 1.03), box8(2.26, 0.73, 0.65, 1.01)], { c: 0.02 }), brass),
  );
  const lock = [[-0.4, 0.04, 0.1], [0.1, 0.24, 0.1], [1.2, 0.22, 0.06], [1.7, 0.1, 0.06], [1.92, -0.12, 0.05], [1.6, -0.3, 0.06], [0.3, -0.34, 0.1], [-0.3, -0.2, 0.1]] as Dot[];
  const mech = add(...[1, -1].map((s) => {
    const x = (o: number): number => GX + s * (0.76 + o);
    return add(
      paint(extrude(poly(lock.map(([q, y, r]): Dot => [q, GY + y, r!])), "x", x(-0.05), x(0.045), 0.012), brass),
      paint(tube([[x(0.1), GY - 0.02, 0.5], [x(0.12), GY + 0.34, 0.42], [x(0.1), GY + 0.62, 0.66], [x(0.06), GY + 0.66, 0.98], [x(0.04), GY + 0.46, 1.12]], 0.06, { taper: 0.045 }), steel), aim(turned([[0, 0], [0.13, 0, 0.01], [0.13, 0.1, 0.02], [0, 0.1]], steel), [s, 0, 0], [x(0.03), GY - 0.02, 0.5]),
      ...[[-0.1, 0.0], [1.0, -0.08], [1.55, -0.1], [0.75, -0.18]].map(([q, y]) => aim(nut(0.042), [s, 0, 0], [x(0.045), GY + y!, q!])),
    );
  }));
  const grip = add(
    paint(tube([[GX + 0.3, GY + 0.68, 1.32], [-0.05, -0.42, 1.34], [0, 0.42, 1.28], [0, 0.72, 1.0], [0, 0.74, 0.2], [0, 0.52, 0]], 0.085), gun), paint(tube([[0, 0.54, 0], [0, -0.58, 0], [GX + 0.3, GY + 0.68, -0.02]], 0.17), frame), move(whip(0.17, 0.8, 8, cloth), 0, -0.02, 0), ...[0.42, -0.46].map((y) => turned([[0, y - 0.05], [0.215, y - 0.05, 0.015], [0.215, y + 0.05, 0.015], [0, y + 0.05]], brass)),
    ...[0, 1.32].map((q) => paint(move(box(0.24, 0.1, 0.22, 0.02), GX + 0.26, GY + 0.7, q), brass)),
  );
  const slide = add(
    z([[0, -3.75], [0.36, -3.75], [0.36, -0.7], [0, -0.7]], steel), ...[[0.44, 0.24], [-0.44, 0.24], [0, -0.52]].map(([x, y]) => move(z([[0, -3.7], [0.075, -3.7], [0.075, -0.8], [0, -0.8]], brass), x!, y!, 0)),
    z([[0.3, -2.4], [0.56, -2.4, 0.02], [0.56, -2.2, 0.02], [0.3, -2.2]], gun), z([[0.3, -1.3], [0.56, -1.3, 0.02], [0.56, -1.1, 0.02], [0.3, -1.1]], gun),
  );
  const cask = (q: number, r: number): Slice => ({ at: q, p: Array.from({ length: 12 }, (_, i): Knot => [GX + Math.cos((i + 0.5) * TAU / 12) * r * 1.035, GY + Math.sin((i + 0.5) * TAU / 12) * r * 1.035, 1]) });
  const tun = glide([-6.3, -5.7, -5.0, -4.2, -3.66], [0.68, 0.86, 0.92, 0.84, 0.66]);
  const breech = add(paint(loft("z", [-6.3, -5.7, -5.0, -4.2, -3.66].map((q) => cask(q, tun(q))), { c: 0.02 }), nashiji));
  const hoops = add(
    ...[-6.12, -5.62, -4.38, -3.86].map((q) => z([[tun(q) - 0.05, q - 0.09], [tun(q - 0.09) + 0.06, q - 0.09, 0.015], [tun(q + 0.09) + 0.06, q + 0.09, 0.015], [tun(q) - 0.05, q + 0.09]], brass)),
    paint(apart(loft("z", spread(-5.32, -4.68, 10).map((q, i) => cask(q, tun(q) + (i % 2 ? 0.06 : 0.012)))), loft("z", [-5.32, -5.0, -4.68].map((q) => cask(q, tun(q) + 0.045))), loft("z", [-5.32, -4.68].map((q) => cask(q, tun(-5) + 0.045)))), cord),
    move(aim(add(
      turned([[0, -0.04], [0.72, -0.04, 0.02], [0.76, 0.04, 0.02], [0.74, 0.12, 0.02], [0.61, 0.14, 0.01], [0.57, 0.05], [0, 0.05]], brass), turned([[0, 0.02], [0.57, 0.02], [0.57, 0.09], [0, 0.09]], lacquer),
      paint(around(move(box(0.075, 0.03, 0.075, 0.01), 0, 0.11, 0.4), "y", 8), gold), turned([[0, 0.05], [0.26, 0.05], [0.26, 0.16, 0.02], [0.17, 0.2, 0.02], [0.17, 0.28, 0.03], [0, 0.28]], gold),
    ), [0, 0, -1], [0, 0, 0], [0, 1, 0]), GX, GY, -6.3),
  );
  b.armor("gun", held(add(barrel, receiver, breech)), { mat: gun, h: 0.03, name: "long gun" });
  b.armor("gun", held(stock), { mat: oak, h: 0.03, name: "gun stock" });
  b.frame("gun", held(add(bands, mech, grip, slide, hoops)), { mat: brass, h: 0.02, name: "gun fittings" });
}

export function throwGrapnel(b: Blueprint): void {
  const fluke = add(tube([[0, 0.96, 0.1], [0, 1.34, 0.16], [0, 1.5, 0.42], [0, 1.24, 0.72], [0, 0.84, 0.8]], 0.105, { taper: 0.05 }), move(turn(extrude(poly([[0, -0.3], [0.13, 0.02, 0.02], [0.07, 0.2, 0.02], [-0.07, 0.2, 0.02], [-0.13, 0.02, 0.02]]), "z", -0.035, 0.035, 0.015), 0.1, 0, 0), 0, 0.82, 0.79));
  b.frame("grapnel", turnZ(add(
    turned([[0, -0.9], [0.13, -0.9, 0.02], [0.13, 0.96, 0.03], [0.2, 1.06, 0.02], [0.2, 1.3, 0.05], [0, 1.4]], steel), paint(around(fluke, "y", 4, Math.PI / 4), steel),
    turned([[0, -0.36], [0.24, -0.36, 0.03], [0.42, -0.16, 0.08], [0.42, 0.3, 0.08], [0.24, 0.5, 0.03], [0, 0.5]], marigold), turned([[0.3, 0.0], [0.45, 0.02, 0.015], [0.45, 0.12, 0.015], [0.3, 0.14]], brass), move(whip(0.13, 0.42, 5), 0, -0.6, 0),
    turned([[0.08, 0.6], [0.24, 0.6, 0.02], [0.24, 0.84, 0.02], [0.08, 0.84]], brass), paint(move(ring(0.17, 0.05, "x"), 0, -1.04, 0), brass),
    ...[0, 1].map((i) => paint(tube([[0.02, -1.08, i ? 0.1 : -0.1], [i ? 0.16 : -0.14, -1.42, 0.05], [i ? -0.1 : 0.12, -1.86, -0.1], [i ? 0.08 : -0.06, -2.3, 0.08]], 0.062, { taper: 0.045 }), cord)),
  )), { h: 0.03, name: "thrown grapnel" });
}
