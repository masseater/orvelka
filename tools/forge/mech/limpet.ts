import { along, burner, carried, core, inset, lit, nuts, twin, vent } from "../armour.ts";
import { Blueprint } from "../blueprint.ts";
import { type Cage, carve, chamfered, cleave, dent, dye, plated, ribbed3, shave, tag, through, toward } from "../cage.ts";
import { hexNut, tracer } from "../joinery.ts";
import { HARD, M, aim, hand, hose, hub, piston } from "../kit.ts";
import { type Solid, type V2, type V3, add, around, cyl, fine, move, paint, sym, turn } from "../sdf.ts";
import { flanks, hinge, skeleton } from "../skeleton.ts";
import { TAU, alongZ, step, turnZ, turned } from "../turnery.ts";
import { cross, unit } from "../../../src/mech/vec.ts";

const { main, second: coal, accent: pink, frame, steel, rubber, eye, trim, gun, more: sand } = M;

export const LIMPET = {
  ...HARD,
  [main]: { color: 0x59673c, rough: 0.4, metal: 0.08 },
  [coal]: { color: 0x23271f, rough: 0.45, metal: 0.15 },
  [pink]: { color: 0xf0467a, rough: 0.36, metal: 0 },
  [sand]: { color: 0xbdb48f, rough: 0.42, metal: 0.05 },
  [eye]: { color: 0xff5f93, rough: 0.15, metal: 0, glow: 1 },
};

const all = (): boolean => true;
const AXIS = unit([0, 0.77, -0.64]), RISE: V3 = [0, -AXIS[2], AXIS[1]], APEX: V3 = [0, 3.3, -2.1];
interface Tier { dir: V3; face: V3; at: V3 }
const ray = (deg: number): V3 => {
  const a = (deg * Math.PI) / 180;
  return [Math.sin(a), Math.cos(a) * RISE[1], Math.cos(a) * RISE[2]];
};
const tier = (deg: number, fall: number, at: V3): Tier => {
  const r = ray(deg), c = Math.cos((fall * Math.PI) / 180), s = Math.sin((fall * Math.PI) / 180);
  return { dir: [r[0] * c, r[1] * c - AXIS[1] * s, r[2] * c - AXIS[2] * s], face: [r[0] * s, r[1] * s + AXIS[1] * c, r[2] * s + AXIS[2] * c], at };
};
const rootOf = (deg: number): Tier => tier(deg, 22, step(APEX, ray(deg), 1.15));
const wingOf = (deg: number, fall: number): Tier => {
  const t = rootOf(deg);
  return tier(deg, fall, step(t.at, t.dir, 1.97));
};
const onto = (s: Solid, t: Tier): Solid => along(s, t.dir, t.face, t.at);
const hexes = (ink: number, list: readonly (readonly [z: number, r: number])[]): Cage => ribbed3(list.map(([at, r]) => ({ at, p: [0, 1, 2, 3, 4, 5].map((i): V2 => [Math.sin((i * TAU) / 6) * r, Math.cos((i * TAU) / 6) * r]) })), "z", ink);
const mine = (r: number): Solid => add(
  plated(hexes(coal, [[-0.04 * r, 0.96 * r], [0.14 * r, r], [0.24 * r, 0.92 * r]]), 0.02), plated(hexes(main, [[0.24 * r, 0.82 * r], [0.34 * r, 0.82 * r], [0.52 * r, 0.6 * r]]), 0.02),
  plated(hexes(gun, [[0.5 * r, 0.36 * r], [0.6 * r, 0.36 * r]]), 0.01), plated(hexes(eye, [[0.58 * r, 0.24 * r], [0.66 * r, 0.22 * r]]), 0.006),
  around(plated(chamfered(carve({ front: [[-0.12 * r, 0.7 * r], [0.12 * r, 0.7 * r], [0.12 * r, 1.12 * r], [-0.12 * r, 1.12 * r]], side: [[-0.06 * r, 1.12 * r], [0.16 * r, 1.12 * r], [0.42 * r, 0.8 * r], [0.42 * r, 0.7 * r], [-0.06 * r, 0.7 * r]] }, sand), 0.03 * r), 0.012), "z", 3),
);

export default function limpet(): Blueprint {
  const b = new Blueprint("limpet", 14.4, LIMPET);
  b.joint("pelvis", "root", [0, 6.195, 0]);
  b.joint("waist", "pelvis", [0, 0.523, 0]);
  b.joint("chest", "waist", [0, 0.653, 0]);
  b.joint("neck", "chest", [0, 1.829, 0.479]);
  b.joint("head", "neck", [0, 0.218, 0.261]);
  b.pair("pauldron", "chest", [1.437, 1.394, 0.087]);
  b.pair("shoulder", "chest", [2.047, 1.089, 0.131]);
  b.pair("elbow", "shoulder", [0.105, -1.698, 0]);
  b.pair("wrist", "elbow", [0, -1.742, 0.017]);
  b.pair("fingers", "wrist", [-0.053, -0.8, 0]);
  b.pair("tips", "fingers", [0, -0.622, 0]);
  b.pair("hip", "pelvis", [1.089, -0.261, 0]);
  b.pair("knee", "hip", [0.435, -2.689, 0.087]);
  b.pair("cuff", "hip", [0.435, -2.689, 0.087]);
  b.pair("ankle", "knee", [0.296, -2.374, -0.044]);
  b.pair("toe", "ankle", [0, -0.523, 0.784]);
  b.pair("skirtF", "pelvis", [0.61, 0.261, 0.827]);
  b.pair("skirtS", "pelvis", [1.219, 0.218, 0]);
  b.joint("skirtB", "pelvis", [0, 0.261, -0.784]);
  b.joint("shell", "chest", [0, 0.523, -0.697]);
  b.pair("stalk", "head", [0.597, 0.305, 0.244]);
  b.pair("scope", "stalk", [0.195, 1.475, 0.256]);
  skeleton(b, 0.84);
  hips(b);
  skirts(b);
  chest(b);
  back(b);
  mantle(b);
  mortar(b);
  turret(b);
  sights(b);
  shoulders(b);
  arm(b);
  guns(b);
  thigh(b);
  shin(b);
  foot(b);
  return b;
}

function hips(b: Blueprint): void {
  const apron = chamfered(carve({ front: twin([[0.34, 0.36], [0.46, 0.06], [0.4, -0.52], [0.18, -1.0]]), side: [[0.27, 0.36], [0.66, 0.36], [0.9, 0, 0.14], [0.84, -0.55, 0.14], [0.54, -1.0], [0.27, -1.0]] }, coal), 0.05);
  const [low, top] = cleave(apron, through([0, 1, 0.25], [0, -0.28, 0.8]), 0.045);
  b.armor("pelvis", add(plated(low, 0.026), plated(dent(dye(top, all, main), toward([0, 0.1, 1], 0.8, 0.06), inset(0.05, 0.03)), 0.026)), { mat: coal, name: "apron" });
  const rump = chamfered(carve({ front: twin([[0.6, 0.4], [0.78, 0.06], [0.6, -0.46], [0.28, -0.65]]), side: [[-0.23, 0.4], [-0.73, 0.36], [-0.94, 0, 0.12], [-0.78, -0.46], [-0.55, -0.65], [-0.23, -0.65]] }, coal), 0.055);
  b.armor("pelvis", plated(dent(rump, toward([0, 0.2, -1], 0.9, 0.12), inset(0.07, 0.04)), 0.026), { mat: coal, name: "rump" });
  const wrap = chamfered(carve({ front: twin([[0.66, 0.64], [0.7, 0.46], [0.56, 0.04], [0.4, -0.06]]), side: [[-0.2, 0.64], [0.7, 0.64], [0.84, 0.44], [0.66, -0.06], [-0.2, -0.06]] }, coal), 0.045);
  const middle = shave(shave(wrap, [1, 0, 0, 0.2]), [-1, 0, 0, 0.2]), side = shave(shave(wrap, [-1, 0, 0, -0.245]), [0, 0, -1, -0.08]);
  b.armor("waist", add(plated(dye(middle, all, main), 0.02), sym(plated(dent(side, [0.5, 0, 0.8], inset(0.06, 0.03)), 0.022)), core(wrap, 0.07)), { mat: coal, name: "abdomen" });
}

function skirts(b: Blueprint): void {
  const front = chamfered(carve({
    front: [[-0.4, 0.1], [0.5, 0.1], [0.76, -0.5], [0.72, -1.16], [0.4, -1.5], [-0.26, -1.5], [-0.42, -0.9]],
    side: [[0, 0.1], [0.16, 0.1], [0.4, -0.46], [0.3, -1.5], [0.08, -1.5], [-0.05, -0.46]],
  }, main), 0.05);
  const [inner, outer] = cleave(front, through([1, 0.42, 0], [0.1, -0.7, 0]), 0.05);
  b.armor("skirtF", add(plated(dent(outer, toward([0, 0, 1], 0.9, 0.15), inset(0.09, 0.04)), 0.026), plated(dye(inner, all, coal), 0.024), core(front, 0.05), nuts(inner, [0, -0.1, 1], 0.09, 0.036)), { mat: main, name: "front" });
  const house = chamfered(carve({
    front: [[0, 0.27], [0.35, 0.27], [0.66, -0.16], [0.76, -1.0], [0.56, -1.38], [0.1, -1.26], [0, -0.45]],
    side: [[0.63, 0.27], [0.9, -0.3], [0.72, -1.38], [-0.76, -1.38], [-0.98, -0.34], [-0.65, 0.27]],
  }, main), 0.06);
  const fore = cleave(house, through([0, 0.22, 1], [0.4, -0.4, 0.24]), 0.05), rear = cleave(fore[0], through([0, -0.22, 1], [0.4, -0.4, -0.3]), 0.05);
  b.armor("skirtS", add(plated(dent(fore[1], [1, 0, 0], inset(0.07, 0.04)), 0.026), plated(dent(dye(rear[1], all, coal), [1, 0, 0], inset(0.07, 0.05, gun)), 0.024), plated(dent(rear[0], [1, 0, 0], inset(0.07, 0.04)), 0.026), core(house, 0.08)), { mat: main, name: "side" });
  const tail = chamfered(carve({
    front: [[0.04, 0.14], [0.66, 0.14], [0.86, -0.54], [0.78, -1.24], [0.5, -1.6], [0.04, -1.36]],
    side: [[0.1, 0.14], [-0.08, 0.14], [-0.36, -0.46], [-0.58, -1.6], [-0.42, -1.6], [-0.03, -0.46]],
  }, main), 0.05);
  const [tip, root] = cleave(tail, through([0.42, 1, 0], [0.4, -0.96, 0]), 0.045);
  b.armor("skirtB", sym(add(plated(dent(root, toward([0, 0.2, -1], 0.85, 0.2), inset(0.08, 0.04)), 0.026), plated(dye(tip, all, coal), 0.024), core(tail, 0.05))), { mat: main, name: "tails" });
  hinge(b, "skirtF", 0.38, -0.08, 0.1);
  hinge(b, "skirtB", 0.6, 0.06, 0.1);
}

function chest(b: Blueprint): void {
  const prow = chamfered(carve({
    front: twin([[0.9, 1.92], [1.46, 1.5], [1.52, 0.86], [0.92, 0.06]]),
    side: [[-0.1, 1.95], [0.4, 1.92], [1.2, 1.44], [1.5, 0.62], [1.24, 0.28], [0.86, 0.06], [-0.1, 0.06]],
    top: twin([[0.56, 1.6], [1.16, 1.2], [1.54, 0.5], [1.54, -0.1]]),
  }, main), 0.065);
  const root: V3 = [0, -0.5, 1.2], fan = (deg: number, s = 1): ReturnType<typeof through> => through([Math.cos((deg * Math.PI) / 180) * s, -Math.sin((deg * Math.PI) / 180), 0], root);
  const [middle, left] = cleave(prow, fan(13), 0.05), wedge = cleave(middle, fan(13, -1), 0.05)[0], [breast, rib] = cleave(left, fan(43), 0.05);
  const [grille, hatch] = cleave(dye(wedge, all, coal), through([0, 1, 0.6], [0, 1.24, 1.36]), 0.045);
  b.armor("chest", add(
    plated(dent(hatch, toward([0, 0.8, 0.5], 0.7, 0.2), inset(0.06, 0.035)), 0.026), plated(dent(grille, [0, -0.5, 0.8], { w: 0.05, deep: 0.08, ink: gun }), 0.022), lit([0.06, 0.24], grille, [0, 0.4, 1], 0, 0, -0.02),
  ), { mat: coal, name: "hatch" });
  b.armor("chest", sym(add(
    plated(dent(breast, toward([0.2, 0.5, 0.8], 0.8, 0.14), inset(0.08, 0.045)), 0.03), plated(dent(rib, toward([0.4, 0, 0.9], 0.7, 0.12), inset(0.08, 0.045)), 0.028),
  )), { mat: main, name: "breast" });
  b.frame("chest", core(prow, 0.14), { name: "cavity" });
  const collar = chamfered(carve({
    front: [[0.86, 1.5], [1.2, 1.4], [1.44, 1.7], [1.36, 2.2], [1.12, 2.42], [0.92, 2.2]],
    side: [[0.96, 1.4], [1.0, 1.76], [0.36, 2.3], [-0.5, 2.42], [-0.72, 2.1], [-0.64, 1.4]],
  }, main), 0.045);
  b.armor("chest", sym(add(plated(dent(collar, [0.9, 0.3, 0], inset(0.08, 0.04)), 0.026), core(collar, 0.07))), { mat: main, name: "collar" });
  flanks(b, [[0.44, 0.26], [0.92, 0.26], [1.34, 0.82], [1.34, 1.0], [0.44, 1.0]], [[0.38, 0.26], [0.52, 1.0], [-0.56, 1.0], [-0.42, 0.26]], [0.22, 0.26, 4]);
}

function back(b: Blueprint): void {
  const pack = chamfered(carve({ front: [[0.38, 1.56], [0.72, 1.62], [1.02, 1.2], [1.02, 0.3], [0.76, -0.2], [0.38, -0.2]], side: [[-0.5, 1.62], [-0.98, 1.5], [-1.34, 0.96], [-1.3, 0.2], [-1.0, -0.2], [-0.5, -0.2]] }, main), 0.06);
  const [low, high] = cleave(pack, through([-0.42, 1, 0], [0.7, 0.74, -1.3]), 0.045);
  const pod = chamfered(carve({ front: [[0.28, 0.5], [0.72, 0.58], [1.06, 0.2], [0.96, -0.4], [0.24, -0.4], [0.16, 0.1]], side: [[-0.6, 0.58], [-1.0, 0.58], [-1.66, 0.06], [-1.72, -0.4], [-0.8, -0.4]] }, coal), 0.055);
  const [skirt, cowl] = cleave(pod, through([0, 1, -0.5], [0.6, -0.12, -1.5]), 0.045);
  b.armor("chest", sym(add(
    plated(dent(high, toward([0, 0.1, -1], 0.8, 0.1), inset(0.08, 0.04)), 0.028), plated(dent(dye(low, all, coal), [0, 0, -1], inset(0.07, 0.04)), 0.026), core(pack, 0.09),
    plated(dent(cowl, [0, 0.66, -0.74], { w: 0.09, deep: 0.08, ink: gun }), 0.026), plated(dye(skirt, all, main), 0.026), core(pod, 0.1), vent([0.2, 0.3, 4, frame], cowl, [0, 0.66, -0.74], 0, 0, -0.08),
  )), { mat: main, name: "pack" });
  b.frame("chest", add(sym(lit([0.05, 0.22], high, [0, 0.1, -1], 0, 0, -0.03)), sym(move(hub(0.34, 0.2, { mat: frame, cap: trim, n: 6 }), 0.42, 0.523, -0.697)), paint(move(cyl(0.2, -0.5, 0.5, "x", 0.02), 0, 0.523, -0.697), gun)), { name: "trunnion" });
  for (const k of [1, -1]) burner(b, "chest", [0.6 * k, -0.76, -1.6], [0, -0.878, -0.479], 0.34, "back");
}

const WINGS = [[27, 48, 2.3, 1], [77, 56, 3.0, -1], [127, 64, 3.0, 1]] as const;
function shield(l: number, long: number): { body: Cage; band: Cage; tip: Cage } {
  const w0 = 1.26, w1 = 1.42;
  const c = chamfered(carve({
    front: ([[-w0, 0], [w0, 0], [w1, 0.6], [w1, l - 0.3], [w1 - 0.35, l], [-w1 + 0.3, l - 0.7], [-w1, l - 1.1], [-w1, 0.6]] as const).map(([x, y]): [number, number] => [x * long, y]),
    side: [[-0.2, 0], [0.1, 0], [0.2, 0.4], [0.2, l - 0.7], [0.04, l], [-0.2, l]],
  }, main), 0.07);
  const n: V3 = [-0.7 * long, 2 * w1 - 0.65, 0], d = unit(n), edge: V3 = [(w1 - 0.35) * long, l, 0], cut = (by: number): ReturnType<typeof through> => through(n, step(edge, d, -by));
  const [body, rest] = cleave(c, cut(0.62), 0.045), [band, tip] = cleave(rest, cut(0.5), 0.04);
  return { body, band, tip };
}
function mantle(b: Blueprint): void {
  for (const [deg, fall, l, long] of WINGS) {
    const root = rootOf(deg), wing = wingOf(deg, fall), { body, band, tip } = shield(l, long);
    const base = chamfered(carve({ front: [[-0.47, 0], [0.47, 0], [1.25, 1.85], [-1.25, 1.85]], side: [[-0.24, 0], [0.04, 0], [0.16, 0.3], [0.16, 1.85], [-0.24, 1.85]] }, coal), 0.05);
    const under = { w: 0.14, deep: 0.08, ink: gun };
    b.armor("shell", sym(onto(add(plated(dent(dent(base, [0, 0, 1], inset(0.12, 0.05)), [0, 0, -1], under), 0.03), nuts(base, [0, 0, 1], 0.2, 0.05)), root)), { mat: coal, h: 0.022, name: `root ${deg}` });
    const rib = l < 3 ? [] : [plated(chamfered(carve({ front: [[-0.17, 0.02], [0.17, 0.02], [0.1, 1.86], [-0.1, 1.86]], side: [[0.06, 0.02], [0.22, 0.02], [0.33, 0.4], [0.33, 1.5], [0.1, 1.86]] }, coal), 0.03), 0.02), fine(add(...[0.55, 0.95, 1.35].map((y) => move(turn(hexNut(0.05), Math.PI / 2, 0, 0), 0, y, 0.33))), 0)];
    b.armor("shell", sym(onto(add(
      plated(dent(dent(body, [0, 0, 1], { w: 0.17, deep: 0.06, next: { w: 0.1, deep: -0.045 } }), [0, 0, -1], under), 0.036), plated(dye(band, all, pink), 0.018), plated(dent(dye(tip, all, coal), [0, 0, -1], { w: 0.08, deep: 0.05, ink: gun }), 0.03),
      ...rib.map((q) => move(q, -0.66 * long, 0, 0)),
    ), wing)), { mat: main, h: 0.022, name: `shield ${deg}`, ...(deg === 127 ? { marks: [carried(tag(body, [0, 0, 1], "num/w/11", 0.95, 0, 0), wing.dir, wing.face, wing.at, -1)] } : {}) });
    b.frame("shell", sym(add(
      onto(plated(carve({ front: [[-0.6, -0.05], [0.6, -0.05], [1.5, 1.96], [-1.5, 1.96]], side: [[-0.42, -0.05], [-0.32, -0.05], [-0.32, 1.96], [-0.42, 1.96]] }, gun), 0), root),
      onto(add(
        plated(carve({ front: [[-1.5, -0.12], [1.5, -0.12], [1.72, 0.8], [-1.72, 0.8]], side: [[-0.42, -0.12], [-0.32, -0.12], [-0.32, 0.8], [-0.42, 0.8]] }, gun), 0),
        ...[-0.7, 0.7].map((x) => paint(move(cyl(0.14, -0.3, 0.3, "x", 0.03), x, -0.05, -0.04), frame)), ...[-0.7, 0.7].map((x) => paint(move(cyl(0.07, -0.36, 0.36, "x", 0.01), x, -0.05, -0.04), steel)),
      ), wing),
    )), { h: 0.022, name: `web ${deg}` });
    const beam = (w: number, y1: number, z: number): Solid => plated(chamfered(carve({ front: [[-w, -0.1], [w, -0.1], [w, y1], [-w, y1]], side: [[z, -0.1], [z - 0.2, 0.1], [z - 0.2, y1 - 0.1], [z, y1]] }, frame), 0.03), 0.014);
    b.frame("shell", sym(add(onto(add(beam(0.12, 1.9, -0.42), lit([0.06, 0.5], base, [0, 0, -1], 0, 0, -0.2)), root), onto(beam(0.1, l < 3 ? 0.8 : 1.5, -0.24), wing))), { h: 0.022, name: `beam ${deg}` });
  }
  for (const [deg, r] of [[27, 0.6], [77, 0.6]] as const) b.armor("shell", sym(onto(move(mine(r), 0, 1.06, 0.12), rootOf(deg))), { mat: main, h: 0.02, name: `mine ${deg}` });
  const spot = rootOf(27), at = step(step(spot.at, spot.dir, 1.06), spot.face, 0.6);
  b.muzzles.packL = { bone: "shell", at };
  b.muzzles.packR = { bone: "shell", at: [-at[0], at[1], at[2]] };
}

function mortar(b: Blueprint): void {
  const seatOf: Tier = { dir: RISE, face: AXIS, at: APEX }, put = (s: Solid): Solid => onto(s, seatOf);
  const drum = (list: readonly (readonly [z: number, r: number])[], ink: number, bevel: number): Solid => plated(ribbed3(list.map(([at, r]) => ({ at, p: Array.from({ length: 12 }, (_, i): V2 => [Math.sin(((i + 0.5) * TAU) / 12) * r, Math.cos(((i + 0.5) * TAU) / 12) * r]) })), "z", ink), bevel);
  const block = chamfered(carve({ front: twin([[0.52, 0.86], [0.86, 0.52], [0.86, -0.52], [0.52, -0.86]]), side: [[0.1, -0.86], [0.1, 0.86], [0.56, 0.8], [0.7, 0.64], [0.7, -0.64], [0.56, -0.8]] }, main), 0.05);
  b.armor("shell", put(add(plated(dent(block, [0, 0, 1], { w: 0.09, deep: 0.16, ink: gun }), 0.028), drum([[-0.34, 1.02], [-0.2, 1.14], [0.02, 1.14], [0.14, 1.0]], coal, 0.03))), { mat: main, h: 0.022, name: "mortar block" });
  const tube = add(alongZ([[0.17, 0.3], [0.26, 0.3], [0.26, 0.94, 0.02], [0.31, 0.97, 0.02], [0.31, 1.12, 0.02], [0.17, 1.14, 0.01]], gun), alongZ([[0, 0.66], [0.18, 0.66], [0.18, 0.72], [0, 0.72]], eye), alongZ([[0.25, 0.72], [0.285, 0.72, 0.01], [0.285, 0.8, 0.01], [0.25, 0.8]], steel));
  b.frame("shell", put(add(
    ...[1, -1].flatMap((x) => [1, -1].map((y) => move(tube, 0.35 * x, 0.35 * y, 0))), around(move(turn(cyl(0.06, 0, 0.05, "y", 0.01), Math.PI / 2, 0, 0), 0, 1.02, 0.09), "z", 12, 0),
    hose([[0.6, -0.7, 0.3], [0.9, -1.1, 0.2], [0.8, -1.5, -0.4], [0.4, -1.4, -1.0]], 0.1), hose([[-0.6, -0.7, 0.3], [-0.9, -1.05, 0.24], [-0.8, -1.5, -0.3], [-0.4, -1.5, -1.0]], 0.1),
  )), { h: 0.02, name: "tubes" });
  const spine = along(plated(chamfered(carve({ front: twin([[0.24, 0.1], [0.3, 1.2], [0.36, 3.7]]), side: [[-0.3, 0.1], [0.3, 0.1], [0.42, 1.4], [0.36, 3.7], [-0.36, 3.7]] }, frame), 0.06), 0.03), APEX, [0, 0.54, 0.84], [0, 0, 0]);
  b.frame("shell", add(spine, sym(piston([0.42, 0.3, -0.5], [0.86, 2.9, -2.1], 0.12)), paint(cyl(0.26, -0.34, 0.34, "x", 0.03), frame)), { name: "mast" });
  b.muzzles.top = { bone: "shell", at: step(APEX, AXIS, 1.2) };
}

function turret(b: Blueprint): void {
  const roof = chamfered(carve({
    front: twin([[0.28, 0.62], [0.62, 0.44], [0.78, 0.12]]),
    side: [[-0.7, 0.12], [-0.6, 0.46], [0.1, 0.62], [0.84, 0.4], [1.04, 0.14], [-0.6, 0.06]],
    top: twin([[0.3, 1.06], [0.62, 0.66], [0.78, 0], [0.58, -0.72]]),
  }, main), 0.04);
  const ridge = shave(shave(roof, [1, 0, 0, 0.19]), [-1, 0, 0, 0.19]), wing = shave(roof, [-1, 0, 0, -0.225]);
  b.armor("head", add(plated(dent(dye(ridge, all, sand), [0, 0.9, 0.4], inset(0.05, 0.025)), 0.018), sym(plated(dent(wing, toward([0.3, 0.8, 0.3], 0.7, 0.16), inset(0.06, 0.03)), 0.02)), core(roof, 0.05)), { mat: main, name: "roof" });
  const face = carve({ front: twin([[0.62, 0.2], [0.58, -0.12]]), side: [[-0.5, 0.2], [0.8, 0.2], [0.84, -0.12], [-0.5, -0.12]], top: twin([[0.5, 0.86], [0.62, 0.68], [0.64, -0.5]]) }, gun);
  b.frame("head", add(plated(face, 0.01), lit([0.17, 0.05], face, [0, -0.1, 1], 0.22, -0.01, -0.01), lit([0.045, 0.05], face, [0, -0.1, 1], -0.06, -0.01, -0.01)), { name: "visor" });
  const plough = chamfered(carve({ front: twin([[0.6, -0.12], [0.68, -0.26], [0.34, -0.52]]), side: [[-0.4, -0.12], [0.9, -0.12], [1.0, -0.26], [0.66, -0.52], [0, -0.52], [-0.4, -0.3]], top: twin([[0.2, 1.02], [0.56, 0.7], [0.68, 0.1], [0.6, -0.4]]) }, coal), 0.03);
  b.armor("head", plated(dent(plough, [0.5, -0.4, 0.7], inset(0.05, 0.03)), 0.016), { mat: coal, name: "plough" });
  const mantlet = chamfered(carve({ front: [[-0.44, -0.12], [-0.12, -0.12], [-0.08, -0.26], [-0.16, -0.42], [-0.4, -0.42], [-0.48, -0.26]], side: [[0.6, -0.12], [1.02, -0.14], [1.12, -0.26], [0.98, -0.42], [0.5, -0.42]] }, main), 0.025);
  b.armor("head", add(plated(mantlet, 0.014), move(add(alongZ([[0.05, 0.9], [0.09, 0.9], [0.09, 1.34, 0.01], [0.13, 1.36, 0.01], [0.13, 1.54, 0.01], [0.05, 1.54]], gun), alongZ([[0, 1.3], [0.06, 1.3], [0.06, 1.34], [0, 1.34]], eye)), -0.28, -0.26, 0)), { mat: gun, h: 0.016, name: "coaxial gun" });
  const cheek = chamfered(carve({ front: [[0.6, 0.34], [0.8, 0.3], [0.9, 0.02], [0.82, -0.32], [0.58, -0.34]], side: [[0.5, 0.34], [0.72, 0], [0.5, -0.34], [-0.3, -0.34], [-0.74, 0], [-0.62, 0.34]] }, main), 0.03);
  b.armor("head", sym(add(plated(dent(cheek, [1, 0, 0], inset(0.07, 0.035, coal)), 0.016), nuts(cheek, [1, 0, 0], 0.12, 0.03))), { mat: main, name: "cheeks" });
  b.muzzles.mouth = { bone: "head", at: [-0.28, -0.26, 1.56] };
}

function sights(b: Blueprint): void {
  const stem = chamfered(carve({ front: [[-0.02, -0.12], [0.14, -0.12], [0.28, 1.42], [0.24, 1.56], [0.12, 1.5]], side: [[-0.16, -0.12], [0.16, -0.12], [0.36, 1.3], [0.36, 1.56], [0.16, 1.56], [0, 1.1]] }, coal), 0.02);
  const [shaft, sleeve] = cleave(stem, through([0, 1, 0.3], [0, 0.72, 0.1]), 0.03);
  b.armor("stalkL", add(plated(dye(shaft, all, main), 0.012), plated(sleeve, 0.012), move(hub(0.17, 0.3, { mat: frame, cap: steel, n: 6 }), 0.06, 0, 0)), { mat: coal, h: 0.016, name: "periscope arm" });
  const pod = chamfered(carve({ front: [[-0.2, -0.16], [0.16, -0.16], [0.2, 0.02], [0.16, 0.36], [-0.12, 0.36], [-0.2, 0.2]], side: [[-0.3, -0.16], [0.36, -0.16], [0.5, 0.36], [-0.14, 0.36], [-0.34, 0.12]] }, main), 0.03);
  const [box, visor] = cleave(pod, through([0, 0.3, 1], [0, 0.1, 0.16]), 0.03);
  b.armor("scopeL", add(plated(dent(box, [1, 0, 0], inset(0.05, 0.025)), 0.014), plated(dent(dye(visor, all, coal), [0, -0.2, 1], { w: 0.035, deep: 0.09, ink: gun }), 0.012), lit([0.06, 0.13], visor, [0, -0.2, 1], 0, 0, -0.08)), { mat: main, h: 0.016, name: "periscope head" });
  const blade = chamfered(carve({ front: [[-0.12, -0.1], [0.02, -0.1], [-0.12, 1.5], [-0.2, 1.5]], side: [[-0.14, -0.1], [0.14, -0.1], [0.3, 1.5], [0.16, 1.5]] }, coal), 0.015);
  b.armor("stalkR", add(plated(blade, 0.01), move(hub(0.17, 0.3, { mat: frame, cap: steel, n: 6 }), -0.06, 0, 0)), { mat: coal, h: 0.016, name: "antenna" });
  const whip = chamfered(carve({ front: [[-0.02, -0.06], [0.06, -0.06], [-0.04, 1.1], [-0.08, 1.1]], side: [[-0.1, -0.06], [0.06, -0.06], [0.1, 1.1], [0.04, 1.1]] }, sand), 0.01), [low, tip] = cleave(whip, through([0, 1, 0], [0, 0.8, 0]), 0.03);
  b.armor("scopeR", add(plated(low, 0.006), plated(dye(tip, all, pink), 0.006)), { mat: sand, h: 0.016, name: "antenna tip" });
}

function shoulders(b: Blueprint): void {
  const roof = chamfered(carve({
    front: [[-0.2, -0.06], [-0.06, 0.4], [0.86, 0.68], [1.42, 0.52], [1.62, 0.06], [1.58, -0.06]],
    side: [[-0.96, -0.06], [-1.04, 0.24], [-0.7, 0.68], [0.68, 0.68], [1.06, 0.26], [1.0, -0.06]],
  }, main), 0.07), under = { w: 0.1, deep: 0.22, ink: gun };
  const [inner, outer] = cleave(roof, through([0.92, -0.4, 0], [0.62, 0.36, 0]), 0.05);
  b.armor("pauldron", add(plated(dent(dent(dye(inner, all, coal), [0, 1, 0], inset(0.08, 0.04)), [0, -1, 0], under), 0.028), plated(dent(dent(outer, [0, 1, 0], inset(0.1, 0.045)), [0, -1, 0], under), 0.03), nuts(outer, [0, 1, 0], 0.17, 0.045)), { mat: main, name: "roof" });
  const wall = chamfered(carve({
    front: [[0.96, 0], [1.6, 0], [1.84, -0.4], [1.8, -1.1], [1.5, -1.46], [1.06, -1.24]],
    side: [[-0.76, 0], [-1.2, -0.62], [-1.06, -1.2], [-0.62, -1.46], [0.62, -1.46], [1.06, -1.2], [1.2, -0.62], [0.8, 0]],
  }, main), 0.06), hang: V3 = [1.6, 0.9, 0];
  const fan = (s: number): ReturnType<typeof through> => through([0, 0.3, s], hang), [centre, front] = cleave(wall, fan(1), 0.05), [mid, rear] = cleave(centre, fan(-1), 0.05);
  const [lower, face] = cleave(mid, through([0, 1, 0], [0, -0.98, 0]), 0.045), [toe, band] = cleave(lower, through([0, 1, 0], [0, -1.12, 0]), 0.04);
  b.armor("pauldron", add(
    plated(dent(front, [1, 0, 0], inset(0.08, 0.045)), 0.03), plated(dent(rear, [1, 0, 0], inset(0.08, 0.045)), 0.03), plated(dent(dye(face, all, coal), [1, 0, 0], inset(0.06, 0.04)), 0.026), plated(dye(band, all, pink), 0.016), plated(dye(toe, all, coal), 0.024), core(wall, 0.09), lit([0.055, 0.26], face, [1, 0, 0], 0, 0, -0.04),
  ), { mat: main, name: "wall" });
  b.frame("pauldron", add(paint(move(cyl(0.28, -0.14, 0.76, "x", 0.03), 0, -0.28, 0.04), frame), plated(chamfered(carve({ front: [[0, 0.14], [1.26, 0.14], [1.26, -0.16], [0, -0.16]], side: [[-0.62, 0.14], [0.62, 0.14], [0.52, -0.16], [-0.52, -0.16]] }, gun), 0.04), 0.018)), { name: "boss" });
}

function arm(b: Blueprint): void {
  const upper = chamfered(carve({ front: [[-0.27, -0.32], [0.33, -0.32], [0.48, -0.7], [0.42, -1.3], [-0.2, -1.3], [-0.31, -0.7]], side: [[-0.34, -0.32], [0.34, -0.32], [0.44, -0.7], [0.34, -1.3], [-0.34, -1.3], [-0.44, -0.7]] }, coal), 0.055);
  b.armor("shoulder", plated(dent(upper, [1, 0, 0], inset(0.07, 0.04)), 0.026), { mat: coal, name: "upper arm" });
  const fore = chamfered(carve({ front: twin([[0.38, -0.2], [0.58, -0.56], [0.6, -1.12], [0.42, -1.52]]), side: [[-0.4, -0.2], [0.4, -0.2], [0.6, -0.56], [0.56, -1.12], [0.4, -1.52], [-0.42, -1.52], [-0.66, -1.12], [-0.66, -0.56]] }, main), 0.06);
  const [cuff, bulk] = cleave(fore, through([0, 1, 0.3], [0, -1.18, 0]), 0.045);
  b.armor("elbow", add(plated(dent(dent(bulk, [0, 0, 1], inset(0.08, 0.04)), [0, 0, -1], { w: 0.08, deep: 0.06, ink: gun }), 0.028), plated(dye(cuff, all, coal), 0.026), core(fore, 0.08), vent([0.18, 0.18, 4, frame], bulk, [0, 0, -1], 0, 0, -0.06)), { mat: main, name: "forearm" });
  hand(b, { k: 0.9, back: main });
}

function guns(b: Blueprint): void {
  const body = chamfered(carve({ front: [[0.62, 0.34], [0.86, 0.5], [1.22, 0.42], [1.38, 0], [1.34, -1.04], [1.2, -1.32], [0.72, -1.32], [0.62, -0.8]], side: [[-0.46, 0.2], [-0.2, 0.5], [0.3, 0.48], [0.56, 0.1], [0.52, -1.32], [-0.4, -1.32], [-0.52, -0.6]] }, main), 0.06);
  const [nose, stock] = cleave(body, through([0, 1, -0.36], [1, -0.72, 0]), 0.045);
  b.armor("elbow", add(plated(dent(dent(stock, [1, 0, 0], inset(0.1, 0.045)), [0, 0, 1], inset(0.08, 0.04)), 0.03), plated(dent(dye(nose, all, coal), [1, 0, 0], { w: 0.09, deep: 0.07, ink: gun }), 0.026), core(body, 0.08), vent([0.2, 0.22, 4, frame], nose, [1, 0, 0], 0, 0, -0.07), nuts(stock, [1, 0, 0], 0.17, 0.042)), { mat: main, h: 0.02, name: "twin gun", marks: [tag(stock, [1, 0, 0], "text/w/LIMPET", 0.5, 0, 0, 90)] });
  const brake = chamfered(carve({ front: [[0.76, -2.0], [1.24, -2.0], [1.28, -2.24], [1.24, -2.56], [0.76, -2.56], [0.72, -2.24]], side: [[-0.4, -2.0], [0.46, -2.0], [0.54, -2.24], [0.48, -2.56], [-0.42, -2.56], [-0.48, -2.24]] }, coal), 0.035);
  b.armor("elbow", add(
    plated(dent(dent(brake, [1, 0, 0], { w: 0.09, deep: 0.08, ink: gun }), [0, -1, 0], { w: 0.07, deep: 0.16, ink: gun }), 0.02),
    ...[0.25, -0.19].map((z) => move(turned([[0, -1.2], [0.17, -1.2], [0.17, -1.44, 0.02], [0.13, -1.48], [0.13, -2.54], [0, -2.54]], gun), 1, 0, z)),
    plated(chamfered(carve({ front: [[0.92, -1.2], [1.08, -1.2], [1.08, -2.1], [0.92, -2.1]], side: [[-0.34, -1.2], [0.4, -1.2], [0.3, -2.1], [-0.24, -2.1]] }, frame), 0.02), 0.012),
  ), { mat: coal, h: 0.018, name: "barrels" });
  b.frame("elbow", add(...[0.25, -0.19].map((z) => move(turned([[0, -2.55], [0.08, -2.55], [0.08, -2.5], [0, -2.5]], M.dark), 1, 0, z)), paint(move(cyl(0.2, 0.36, 0.7, "x", 0.02), 0, -0.1, 0), frame)), { h: 0.018, name: "bores" });
  const drum = chamfered(carve({ front: [[1.3, 0.12], [1.62, 0.02], [1.7, -0.3], [1.62, -0.66], [1.3, -0.72]], side: [[-0.36, 0.12], [0.36, 0.12], [0.46, -0.3], [0.36, -0.72], [-0.36, -0.72], [-0.46, -0.3]] }, coal), 0.04);
  b.armor("elbow", add(plated(dent(drum, [1, 0, 0], inset(0.07, 0.04, sand)), 0.022)), { mat: coal, h: 0.02, name: "magazine" });
  b.muzzles.palm = { bone: "elbowL", at: [1, -2.62, 0.03] };
  b.muzzles.gunL = { bone: "elbowL", at: [1, -2.62, 0.03] };
  b.muzzles.gunR = { bone: "elbowR", at: [-1, -2.62, 0.03] };
}

function thigh(b: Blueprint): void {
  const blank = chamfered(carve({
    front: [[-0.38, -0.32], [0.56, -0.28], [0.9, -0.85], [0.95, -1.7], [0.82, -2.2], [0.04, -2.2], [-0.22, -1.7], [-0.42, -0.78]],
    side: [[-0.52, -0.32], [0.54, -0.28], [0.82, -0.85], [0.74, -1.76], [0.5, -2.2], [-0.32, -2.2], [-0.48, -1.62], [-0.58, -0.85]],
  }, main), 0.07);
  const [low, top] = cleave(blank, through([-0.6, 1, -0.3], [0.2, -1.0, 0]), 0.05);
  b.armor("hip", add(plated(dye(top, all, coal), 0.03), plated(dent(dent(low, [0, 0, 1], inset(0.09, 0.04)), [1, 0, 0], inset(0.1, 0.04)), 0.03), core(blank, 0.08)), { mat: main, name: "thigh" });
}

function shin(b: Blueprint): void {
  const cap = chamfered(carve({ front: twin([[0.36, 0.78], [0.64, 0.34], [0.62, -0.22], [0.3, -0.68]]), side: [[0.34, 0.78], [0.64, 0.78], [1.1, 0.28], [1.06, -0.16], [0.86, -0.68], [0.54, -0.68], [0.38, 0]] }, main), 0.055);
  const [spur, shield] = cleave(cap, through([0, 1, 0.42], [0, -0.1, 1.0]), 0.045);
  b.armor("knee", add(plated(dent(dent(dye(shield, all, sand), [0, 0.5, 0.8], inset(0.08, 0.04)), [0, -0.1, 1], inset(0.06, 0.035)), 0.026), plated(dye(spur, all, coal), 0.024), core(cap, 0.08), nuts(shield, [0, 0.5, 0.8], 0.14, 0.042)), { mat: sand, name: "knee" });
  const shell = chamfered(carve({
    front: [[0.52, -0.32], [0.94, -0.94], [1.2, -1.5], [1.16, -1.84], [-0.68, -1.84], [-0.8, -1.5], [-0.68, -0.94], [-0.44, -0.32]],
    side: [[-0.46, -0.32], [0.54, -0.34], [0.86, -0.86], [0.92, -1.36], [0.7, -1.84], [-0.36, -1.84], [-0.86, -1.5], [-0.88, -1.0], [-0.72, -0.55]],
  }, main, [0.18, 0, 0]), 0.075);
  const root: V3 = [0.02, 0.5, 0], ribs = (s: number, k: number): ReturnType<typeof through> => through([s, k, 0], root);
  const [middle, outer] = cleave(shell, ribs(1, 0.3), 0.05), [strip, inner] = cleave(middle, ribs(-1, 0.1), 0.05);
  const [hemA, wallA] = cleave(outer, through([0, 1, -0.4], [1, -1.38, 0]), 0.05), [hemB, wallB] = cleave(inner, through([0, 1, -0.4], [-0.6, -1.38, 0]), 0.05);
  b.armor("knee", add(
    plated(dent(dye(strip, all, coal), toward([0, 0, 1], 0.8, 0.1), inset(0.07, 0.04)), 0.024), core(shell, 0.1),
    plated(dent(wallA, [1, 0.2, 0], inset(0.1, 0.045)), 0.03), plated(dent(wallB, [-1, 0.2, 0], inset(0.09, 0.045)), 0.03), plated(dye(hemA, all, coal), 0.026), plated(dye(hemB, all, coal), 0.026), lit([0.055, 0.3], strip, [0, 0, 1], 0, -0.1, -0.03),
  ), { mat: main, name: "shin" });
  const boost = chamfered(carve({ front: twin([[0.32, -0.72], [0.48, -1.0], [0.46, -1.56]]).map(([x, y]): [number, number] => [x + 0.13, y]), side: [[-0.6, -0.7], [-0.86, -0.74], [-1.24, -1.14], [-1.24, -1.56], [-0.52, -1.56]] }, coal), 0.05);
  b.armor("knee", add(plated(dent(boost, [0, 0, -1], { w: 0.08, deep: 0.06, ink: gun }), 0.026), core(boost, 0.08), vent([0.22, 0.16, 3, frame], boost, [0, 0, -1], 0, 0, -0.06)), { mat: coal, name: "booster" });
  burner(b, "knee", [0.135, -1.88, -1.12], [0, -0.92, -0.39], 0.24, "leg");
}

function foot(b: Blueprint): void {
  const guard = chamfered(carve({ front: twin([[0.28, 0.34], [0.54, 0], [0.52, -0.26], [0.34, -0.42]]), side: [[0.4, 0.34], [0.56, 0.34], [0.9, -0.06], [0.88, -0.42], [0.36, -0.42]] }, main), 0.05);
  b.armor("ankle", add(plated(dent(guard, [0, 0.6, 0.7], inset(0.07, 0.035)), 0.024), core(guard, 0.06)), { mat: main, name: "shield" });
  const hock = chamfered(carve({ front: twin([[0.34, -0.04], [0.66, -0.36], [0.76, -0.68]]), side: [[-0.2, -0.04], [-0.44, -0.16], [-0.66, -0.5], [-0.66, -0.68], [0.14, -0.68], [0.16, -0.32]] }, main), 0.05);
  const pad = carve({ front: twin([[0.7, -0.66], [0.66, -0.871]]), side: [[-0.62, -0.66], [-0.56, -0.871], [0.06, -0.871], [0.1, -0.66]] }, rubber);
  b.armor("ankle", add(plated(dent(hock, [1, 0.2, 0], inset(0.05, 0.03)), 0.024), plated(pad, 0.016)), { mat: main, name: "heel" });
  tread(b);
  const prong = chamfered(carve({
    front: [[0.07, 0.4], [0.5, 0.4], [1.0, 0.04], [1.12, -0.18], [0.07, -0.18]],
    side: [[-0.4, 0.34], [-0.06, 0.4], [0.64, 0.26], [1.2, -0.03], [1.2, -0.18], [-0.4, -0.18]],
    top: [[0.07, 0.6], [0.52, 1.22], [0.94, 1.16], [1.12, 0.46], [1.02, -0.4], [0.07, -0.4]],
  }, main), 0.045);
  const [claw, rear] = cleave(prong, through([0, 0.4, -1], [0.3, 0, 0.62]), 0.045);
  const sole = carve({ front: [[0.09, -0.15], [1.08, -0.15], [1.02, -0.348], [0.09, -0.348]], side: [[-0.36, -0.15], [-0.32, -0.348], [1.08, -0.348], [1.16, -0.15]], top: [[0.09, 0.58], [0.52, 1.16], [0.9, 1.1], [1.08, 0.42], [0.98, -0.36], [0.09, -0.36]] }, rubber);
  b.armor("toe", sym(add(plated(dent(rear, [0.4, 1, 0.1], inset(0.08, 0.035)), 0.026), plated(dye(claw, all, coal), 0.024), plated(sole, 0.018))), { mat: main, name: "toe" });
}

function tread(b: Blueprint): void {
  const line: V2[] = [[-0.5, -0.8], [-1.16, -0.8], [-1.4, -0.56], [-1.0, -0.2], [-0.72, -0.2]], span = line.map((p, i) => Math.hypot(line[(i + 1) % line.length]![0] - p[0], line[(i + 1) % line.length]![1] - p[1])), total = span.reduce((a, v) => a + v, 0);
  const links = 15, at = (s: number): { p: V2; n: V2 } => {
    let d = ((s % total) + total) % total, i = 0;
    while (d > span[i]!) d -= span[i++]!;
    const a = line[i]!, c = line[(i + 1) % line.length]!, k = d / span[i]!, l = span[i]!;
    return { p: [a[0] + (c[0] - a[0]) * k, a[1] + (c[1] - a[1]) * k], n: [(a[1] - c[1]) / l, (c[0] - a[0]) / l] };
  };
  const link = plated(carve({ front: twin([[0.3, 0.07], [0.34, 0.02], [0.34, -0.06]]), side: [[-0.1, -0.06], [-0.07, 0.07], [0.07, 0.07], [0.1, -0.06]] }, rubber), 0.012);
  b.frame("ankle", add(
    ...Array.from({ length: links }, (_, i) => {
      const { p, n } = at(((i + 0.5) / links) * total), up: V3 = [0, -n[1], -n[0]];
      return along(link, up, cross([1, 0, 0], up), [0, p[1], p[0]]);
    }),
    plated(carve({ front: twin([[0.22, -0.26], [0.22, -0.74]]), side: line.map(([z, y]): [number, number] => [z * 0.9 - 0.1, y * 0.9 - 0.06]) }, gun), 0.02),
    ...[[-0.62, -0.6, 0.16], [-1.14, -0.56, 0.17], [-0.88, -0.36, 0.12]].map(([z, y, r]) => move(paint(cyl(r!, -0.3, 0.3, "x", 0.03), steel), 0, y!, z!)),
  ), { h: 0.02, name: "tread" });
  const side = chamfered(carve({ front: [[0.34, -0.12], [0.44, -0.12], [0.5, -0.4], [0.46, -0.7], [0.34, -0.7]], side: [[-0.5, -0.4], [-0.72, -0.12], [-1.0, -0.14], [-1.3, -0.5], [-1.2, -0.68], [-0.56, -0.7]] }, main), 0.03);
  b.armor("ankle", sym(add(plated(dent(side, [1, 0, 0], inset(0.07, 0.035, coal)), 0.018), nuts(side, [1, 0, 0], 0.12, 0.034))), { mat: main, h: 0.02, name: "tread guard" });
}

export function limpetRound(b: Blueprint): void {
  const lay = (s: Solid): Solid => turn(s, -Math.PI / 2, 0, 0);
  const leg = chamfered(carve({ front: [[-0.2, 1.3], [0.2, 1.3], [0.14, 2.9], [-0.14, 2.9]], side: [[0.1, 1.3], [0.7, 1.3], [0.8, 1.9], [-0.2, 2.9], [-0.32, 2.84]] }, coal), 0.05);
  const [calf, claw] = cleave(leg, through([0, 1, 0], [0, 2.4, 0]), 0.05);
  b.armor("barnacle", lay(add(
    plated(dent(hexes(main, [[0.1, 1.66], [0.5, 1.7], [1.2, 1.1]]), [0, 0.6, 0.6], inset(0.14, 0.05)), 0.05), plated(hexes(coal, [[-0.1, 1.4], [0.12, 1.5]]), 0.03), plated(hexes(gun, [[1.16, 0.74], [1.34, 0.7]]), 0.03),
  )), { mat: main, h: 0.03, name: "crawler" });
  b.frame("barnacle", lay(add(around(add(plated(calf, 0.03), plated(dye(claw, all, pink), 0.026)), "z", 6, 0.5), plated(hexes(eye, [[1.3, 0.5], [1.5, 0.42]]), 0.02))), { h: 0.03, name: "crawler legs" });
}

export function whelk(b: Blueprint): void {
  b.frame("whelk", turnZ(add(
    turned([[0, 1.62], [0.1, 1.5], [0.42, 0.7, 0.04], [0.54, 0.16, 0.03], [0.54, -0.3], [0, -0.3]], main), turned([[0.5, -0.3], [0.6, -0.3, 0.02], [0.6, -0.12, 0.02], [0.5, -0.1]], pink), turned([[0, -0.3], [0.5, -0.3], [0.44, -0.8, 0.03], [0.5, -1.06, 0.02], [0.5, -1.16, 0.02], [0, -1.16]], coal),
    turned([[0, 1.72, 0.02], [0.08, 1.62], [0.16, 1.36], [0, 1.36]], steel), tracer(0.16, -1.16),
  )), { h: 0.03, name: "whelk" });
}

export function urchin(b: Blueprint): void {
  const n = 12, horn = add(turned([[0, 0.7], [0.24, 0.7], [0.24, 0.96, 0.02], [0.14, 1.02], [0.12, 1.36, 0.03], [0, 1.4]], pink), turned([[0.2, 0.8], [0.3, 0.8, 0.01], [0.3, 0.88, 0.01], [0.2, 0.88]], steel));
  b.frame("urchin", add(
    plated(dent(ribbed3([{ at: -0.86, p: ring8(0.46) }, { at: -0.36, p: ring8(0.94) }, { at: 0.36, p: ring8(0.94) }, { at: 0.86, p: ring8(0.46) }], "y", main), toward([0, 0, 1], -2, 0.1), inset(0.07, 0.035)), 0.04),
    ...Array.from({ length: n }, (_, i): Solid => {
      const y = 1 - (2 * (i + 0.5)) / n, q = Math.sqrt(1 - y * y), a = i * 2.39996;
      return aim(horn, [Math.sin(a) * q, y, Math.cos(a) * q], [0, 0, 0]);
    }),
  ), { h: 0.03, name: "urchin" });
}
const ring8 = (r: number): V2[] => Array.from({ length: 8 }, (_, i): V2 => [Math.sin(((i + 0.5) * TAU) / 8) * r, Math.cos(((i + 0.5) * TAU) / 8) * r]);
