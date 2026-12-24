import { all, along, burner, core, facing, lit, nuts, rod, steps, twin, vent } from "../armour.ts";
import { Blueprint } from "../blueprint.ts";
import { type Cage, carve, chamfered, cleave, dent, dye, plated, shave, swollen, tag, through } from "../cage.ts";
import { HARD, M, hand } from "../kit.ts";
import { type Solid, type V3, add, around, box, cyl, flip, move, paint, sym, turn } from "../sdf.ts";
import { abdomen, hinge, skeleton } from "../skeleton.ts";
import { turned } from "../turnery.ts";

const { main: plum, second: coal, accent: lime, eye, frame, steel, gun, dark, extra: lead } = M;

export const BALLAST = {
  ...HARD,
  [plum]: { color: 0x5d4a80, rough: 0.42, metal: 0 },
  [coal]: { color: 0x26252b, rough: 0.56, metal: 0.06 },
  [lime]: { color: 0xc4d62a, rough: 0.4, metal: 0 },
  [eye]: { color: 0xbfe01c, rough: 0.2, metal: 0, glow: 0.5 },
  [lead]: { color: 0x55535c, rough: 0.46, metal: 0.4 },
};

export default function ballast(): Blueprint {
  const b = new Blueprint("ballast", 17.5, BALLAST);
  b.joint("pelvis", "root", [0, 9.17, 0]);
  b.joint("waist", "pelvis", [0, 0.761, 0]);
  b.joint("chest", "waist", [0, 0.851, 0]);
  b.joint("neck", "chest", [0, 2.418, -0.09]);
  b.joint("head", "neck", [0, 0.358, 0]);
  b.joint("scope", "head", [-0.292, 0.827, -0.254]);
  b.pair("pauldron", "chest", [2.105, 2.015, -0.045]);
  b.pair("shoulder", "chest", [2.642, 1.702, -0.045]);
  b.chain("shoulder", { elbow: [0.134, -2.149, 0], wrist: [0, -2.239, 0], fingers: [-0.054, -0.788, 0], tips: [0, -0.609, 0] });
  b.chain("pelvis", { hip: [1.182, -0.358, 0], knee: [0, -4.017, -0.09], ankle: [0, -3.675, 0.09], toe: [0, -0.627, 0.94] });
  b.pair("skirtF", "pelvis", [0.537, 0.107, 0.896]);
  b.joint("skirtB", "pelvis", [0, 0.215, -0.913]);
  b.pair("pump", "chest", [1.182, 1.075, -1.746]);
  b.joint("rail", "waist", [0, 0.269, 0]);
  for (const n of "ABCD") {
    b.joint(`weight${n}`, "rail", [0, 0, 0]);
    b.joint(`bob${n}`, `weight${n}`, [0, -0.34, 2.194]);
  }
  b.joint("gun", "wristR", [0.448, -0.555, 0]);
  b.joint("gunL", "wristL", [-0.448, -0.555, 0]);
  b.lone = new Set([...("ABCD")].flatMap((n) => [`weight${n}`, `bob${n}`]));
  skeleton(b, 0.92);
  hips(b);
  turret(b);
  bustle(b);
  helm(b);
  loop(b);
  weights(b);
  shoulders(b);
  arm(b);
  repeaters(b);
  thigh(b);
  shin(b);
  foot(b);
  craft(b);
  return b;
}

function craft(b: Blueprint): void {
  b.fold("pelvis", [0, 0, 0], [0, -3.896, -1.612]);
  b.fold("waist", [0, 0, 0], [0, -0.761, 0]);
  b.fold("chest", [0, 0, 0], [0, -0.94, 0]);
  b.fold("neck", [0, 0, 0], [0, -0.269, 0]);
  b.fold("scope", [0, 0, 0], [0, -0.6, 0]);
  b.fold("hip", [-90, -1.6, 0], [-0.322, 0, 0], [0, 0.75]);
  b.fold("knee", [0, 0, 0]);
  b.fold("ankle", [90, 0, 0], [0, 0.519, 0]);
  b.fold("shoulder", [50, 0, 0], [0.107, 0, 0]);
  b.fold("elbow", [-140, 0, 0]);
  b.fold("pauldron", [28, 0, 0]);
  b.fold("skirtF", [-90, 0, 0]);
  b.fold("skirtB", [90, 0, 0], [0, -0.502, 0.403]);
  b.fold("pump", [45, 0, 0]);
  [...("ABCD")].forEach((n, i) => {
    b.fold(`weight${n}`, [0, 180, 0], [0, 0, 0], [0, 0.5]);
    b.fold(`bob${n}`, [90, 0, 0], [0, -1.72, -0.985 - 2.06 * i], [0.4, 1], true);
  });
}

type Cut = ReturnType<typeof through>;
const flat = (y: number, k = 0, x = 0): Cut => through([k, 1, 0], [x, y, 0]);
const deck = (z: number): Cut => [0, 0, 1, z];
const seam = (c: Cage, [a, k, n, d]: Cut, by = 0.045): Solid => {
  const l = Math.hypot(a, k, n);
  return plated(dye(shave(shave(swollen(c, -by), [a / l, k / l, n / l, d / l + 0.07]), [-a / l, -k / l, -n / l, 0.07 - d / l]), all, lime), 0);
};
const chined = (c: Cage, cut: Cut, line = true): [high: Cage, low: Cage, inside: Solid] => {
  const [low, high] = cleave(c, cut, line ? 0.1 : 0.05);
  return [high, dye(low, all, coal), line ? add(seam(c, cut), core(c, 0.1)) : core(c, 0.1)];
};

function hips(b: Blueprint): void {
  const block = chamfered(carve({ front: twin([[0.7, 0.36], [0.82, 0], [0.6, -0.7], [0.36, -1.02]]), side: [[-0.7, 0.36], [0.76, 0.36], [0.96, 0], [0.7, -0.7], [0.4, -1.02], [-0.5, -1.02], [-0.86, -0.4]] }, coal), 0.05);
  b.armor("pelvis", plated(facing(block, [0, -0.2, 1], 0.1, 0.045, 0.85, 0.3), 0.028), { mat: coal, name: "block" });
  abdomen(b, chamfered(carve({ front: twin([[0.72, 0.8], [0.92, 0.36], [0.7, -0.06]]), side: [[-0.5, 0.8], [0.6, 0.8], [0.9, 0.36], [0.7, -0.06], [-0.5, -0.06]] }, coal), 0.05), coal);
  const front = chamfered(carve({ front: [[-0.38, 0.14], [0.34, 0.14], [0.62, -0.3], [0.5, -1.2], [0.2, -1.56], [-0.1, -1.4], [-0.44, -0.6]], side: [[0, 0.14], [0.24, 0.12], [0.42, -0.3], [0.38, -1.1], [0.2, -1.56], [0.02, -1.56], [-0.04, -0.3]] }, coal, [0.1, 0, 0]), 0.045);
  b.armor("skirtF", plated(facing(front, [0, 0, 1], 0.1, 0.045, 0.85, 0.3), 0.028), { mat: coal, name: "front" });
  hinge(b, "skirtF", 0.34, -0.06, 0.1);
  const stern = chamfered(carve({ front: twin([[0.5, 0.16], [0.86, -0.2], [0.92, -1.1], [0.66, -1.92]]), side: [[0.16, 0.16], [-0.1, 0.16], [-0.7, -0.6], [-0.66, -1.1], [-0.4, -1.92], [0.1, -1.92]] }, coal), 0.055);
  const [root, tail] = steps(stern, 0.06, flat(-0.98));
  b.armor("skirtB", add(plated(facing(root!, [0, 0.4, -1], 0.11, 0.05, 0.8, 0.3), 0.03), plated(facing(tail!, [0, -0.3, -1], 0.1, 0.045, 0.8, 0.3), 0.028), core(stern, 0.1), nuts(root!, [0, 0.4, -1], 0.21, 0.045)), { mat: coal, name: "stern", marks: [tag(root!, [0, 0.4, -1], "text/w/BALLAST", 0.86)] });
  hinge(b, "skirtB", 0.46, 0.06, 0.1);
  for (const k of [1, -1]) {
    burner(b, "skirtB", [0.304 * k, -2.167, -0.197], [0, -1, 0], 0.224, "back");
    b.nozzle("skirtB", [0.304 * k, -2.167, -0.197], [0, -1, 0], 0.224, "back", true);
  }
}

function turret(b: Blueprint): void {
  const wedge = chamfered(carve({
    side: [[-0.7, 2.36], [0.72, 2.36], [2.5, 1.28], [2.52, 1.12], [0.96, -0.16], [-0.7, -0.16]],
    top: [[0.3, 2.62], [0.8, 2.5], [1.9, 1.44], [2.1, 0.86], [2.1, -0.7], [0.3, -0.7]],
    front: [[0.3, 2.36], [1.36, 2.36], [2.1, 1.7], [2.1, 0.9], [1.24, -0.16], [0.3, -0.16]],
  }, plum, [1, 0, 0]), 0.055);
  const [high, low, line] = chined(wedge, flat(1.18));
  const [brow, wall] = steps(high, 0.05, through([-0.62, 0, 1], [1.28, 0, 1.02])), [lip, belly] = steps(low, 0.05, flat(0.42, -0.2, 1));
  b.armor("chest", sym(add(plated(facing(brow!, [0.1, 0.8, 0.5], 0.13, 0.05, 0.85, 0.4), 0.032), plated(facing(wall!, [0.7, 0.7, 0], 0.11, 0.05, 0.7, 0.2), 0.03), nuts(brow!, [0.1, 0.8, 0.5], 0.24, 0.05), line)), { mat: plum, name: "glacis" });
  b.armor("chest", sym(add(plated(facing(lip!, [0.2, -0.6, 0.8], 0.1, 0.05, 0.8, 0.3), 0.028), plated(belly!, 0.028))), { mat: coal, name: "chin" });
  const mantlet = chamfered(carve({ front: twin([[0.22, 2.4], [0.25, 1.9], [0.25, 0.2], [0.14, -0.1]]), side: [[-0.4, 2.4], [0.6, 2.4], [2.2, 1.4], [2.2, 0.9], [1.1, -0.1], [-0.4, -0.1]] }, gun), 0.03);
  b.armor("chest", add(plated(mantlet, 0.02), vent([0.15, 0.36, 6, frame], mantlet, [0, 0.8, 0.5], 0, 0.1), lit([0.045, 0.16], mantlet, [0, 0, 1], 0, 0, 0)), { mat: gun, name: "mantlet" });
  b.frame("chest", plated(carve({ front: twin([[1.5, 2.2], [1.9, 1.6], [1.9, 0.9], [1.1, 0]]), side: [[-1.2, 2.2], [0.6, 2.2], [1.9, 1.2], [1, 0], [-1.2, 0]] }, gun), 0.02), { name: "turret core" });
}

function bustle(b: Blueprint): void {
  const rear = chamfered(carve({ front: twin([[1.2, 2.3], [1.84, 1.8], [1.84, 0.9], [1.2, -0.1]]), side: [[-0.6, 2.36], [-1.2, 2.3], [-1.86, 1.5], [-1.84, 0.6], [-1.5, 0.02], [-0.6, -0.1]] }, plum), 0.06);
  const [deckhouse, hull, belt] = chined(rear, flat(1.64)), [wall, skid] = steps(hull, 0.05, flat(0.62));
  b.armor("chest", add(plated(facing(deckhouse, [0, 0.6, -0.8], 0.09, 0.045, 0.93, 0.3), 0.028), plated(facing(facing(wall!, [0, 0, -1], 0.1, 0.045, 0.98, 0.3), [0.9, 0, -0.3], 0.1, 0.045, 0.8, 0.2), 0.03), plated(skid!, 0.03), belt), { mat: plum, name: "bustle" });
  const rack = chamfered(carve({ front: twin([[0.42, 2.5], [0.62, 2.1], [0.62, 0.7], [0.36, 0.1]]), side: [[-1, 2.5], [-1.5, 2.5], [-2.3, 1.72], [-2.34, 1.56], [-1.6, 0.1], [-1, 0.1]] }, plum), 0.05);
  const [high, low, line] = chined(rack, flat(1.64));
  b.armor("chest", add(plated(facing(high, [0, 0.6, -0.8], 0.1, 0.05, 0.8, 0.2), 0.028), plated(facing(low, [0, -0.5, -0.8], 0.1, 0.05, 0.8, 0.2), 0.028), line), { mat: plum, name: "rack", marks: [tag(high, [0, 0.6, -0.8], "num/w/13", 0.6)] });
  const pod = chamfered(carve({
    front: [[-0.42, 0.5], [0.34, 0.6], [0.62, 0.2], [0.56, -0.36], [0.3, -0.62], [-0.42, -0.62]], side: [[0.36, 0.56], [-0.3, 0.6], [-1, 0], [-1.06, -0.3], [-0.5, -0.76], [0.36, -0.3]],
  }, coal), 0.05);
  const fin = chamfered(carve({ front: [[0.62, -0.2], [0.54, 0.3], [-0.1, 1.86], [-0.32, 2], [-0.9, 2], [-0.66, -0.2]], side: [[-0.13, -0.2], [0.13, -0.2], [0.07, 2], [-0.07, 2]] }, plum), 0.035);
  const cut = flat(1.52), [blade, tip] = cleave(fin, cut, 0.1), out: V3 = [0.55, 0.66, -0.51], face: V3 = [-0.8, 0.26, -0.54];
  b.armor("pump", add(
    plated(facing(pod, [0, 0.7, -0.7], 0.1, 0.05, 0.8, 0.2), 0.028),
    along(add(plated(facing(facing(blade, [0, 0, 1], 0.1, 0.045, 0.8, 0.2), [0, 0, -1], 0.1, 0.045, 0.8, 0.2), 0.022), plated(dye(tip, all, coal), 0.02), seam(fin, cut, 0.03), core(fin, 0.05)), out, face, [0.26, 0.2, -0.42]),
  ), { mat: plum, name: "pump" });
  burner(b, "pump", [0, -0.393, -0.963], [0, -0.7071, -0.7071], 0.36, "back");
  b.nozzle("pump", [0, -0.393, -0.963], [0, -0.7071, -0.7071], 0.36, "back", true);
}

function helm(b: Blueprint): void {
  const whole = chamfered(carve({
    side: [[-0.86, 0.86], [-0.5, 1.06], [0.3, 1], [1.24, 0.5], [1.24, 0.4], [0.7, -0.2], [-0.5, -0.2], [-0.9, 0.3]], front: twin([[0.42, 1.06], [0.72, 0.7], [0.74, 0.3], [0.42, -0.2]]), top: twin([[0.16, 1.3], [0.62, 0.72], [0.74, 0.1], [0.5, -0.9]]),
  }, plum), 0.03);
  const cut = through([0, 1, 0.1], [0, 0.44, 1]), [low, high] = cleave(whole, cut, 0.13), band = shave(shave(shave(swollen(whole, -0.07), [0, 1, 0.1, 0.62]), [0, -1, -0.1, -0.46]), [0, 0, -1, -0.45]);
  const cells = [-0.36, 0, 0.36].map((x) => plated(dye(shave(shave(band, [1, 0, 0, x + 0.13]), [-1, 0, 0, 0.13 - x]), all, eye), 0)), [jaw, chin] = steps(low, 0.035, through([0, 1, 0], [0, 0.12, 0]));
  b.frame("head", add(plated(dye(swollen(whole, -0.11), all, gun), 0), ...cells), { h: 0.016, name: "vision blocks" });
  b.armor("head", add(plated(facing(high, [0, 1, 0.5], 0.08, 0.035, 0.85, 0.2), 0.02), plated(dye(jaw!, all, coal), 0.02), plated(dye(chin!, all, coal), 0.018)), { mat: plum, h: 0.018, name: "casque" });
  const sight = chamfered(carve({ front: twin([[0.13, 0.5], [0.19, 0.4], [0.19, -0.2]]), side: [[-0.4, 0.4], [0.3, 0.5], [0.5, 0.4], [0.5, 0.12], [0.3, -0.2], [-0.4, -0.2]] }, coal), 0.025);
  b.frame("scope", add(plated(sight, 0.016), lit([0.08, 0.07], sight, [0, 0, 1], 0, 0, 0)), { mat: coal, h: 0.016, name: "sight" });
}

function loop(b: Blueprint): void {
  b.armor("rail", turned([[0.96, -0.18], [1.34, -0.18], [1.42, -0.1], [1.42, 0.1], [1.34, 0.18], [0.96, 0.18]], gun), { mat: gun, h: 0.022, name: "rail" });
  b.frame("rail", add(
    turned([[0.5, -0.62], [0.86, -0.62], [1.3, -0.24], [1.3, -0.14], [0.5, -0.14]], dark),
    around(paint(move(box(0.06, 0.08, 0.03, 0.012), 0, 0, 1.42), dark), "y", 30),
  ), { h: 0.018, name: "race" });
}

const INGOT = ((): Solid => {
  const mass = chamfered(carve({ front: twin([[0.28, -0.2], [0.42, -0.5], [0.6, -1.84], [0.54, -2.3]]), side: [[-0.2, -0.2], [0.2, -0.2], [0.34, -0.5], [0.5, -1.84], [0.4, -2.3], [-0.16, -2.3], [-0.28, -1.84], [-0.24, -0.5]], top: twin([[0.5, 0.52], [0.6, 0], [0.48, -0.42]]) }, lead), 0.045);
  const [high, low] = steps(mass, 0.1, flat(-1.72));
  return add(plated(facing(facing(high!, [0, 0.1, 1], 0.09, 0.045, 0.8, 0.3), [0, 0.1, -1], 0.09, 0.045, 0.8, 0.3), 0.03), plated(dye(low!, all, coal), 0.03), seam(mass, flat(-1.72)), core(mass, 0.1), plated(chamfered(carve({ front: twin([[0.13, 0.12], [0.2, -0.24]]), side: [[-0.1, 0.12], [0.1, 0.12], [0.13, -0.24], [-0.13, -0.24]] }, gun), 0.02), 0.014));
})();

export const castLead = (b: Blueprint): void => b.frame("weight", turn(move(INGOT, 0, 1.18, 0), -Math.PI / 2, 0, 0), { h: 0.03, name: "cast lead" });

function weights(b: Blueprint): void {
  [...("ABCD")].forEach((n, i) => {
    const boom = chamfered(carve({ side: [[1.3, 0.24], [1.7, 0.26], [2.34, 0.08], [2.46, -0.06], [2.4, -0.34], [2, -0.34], [1.3, -0.2]], top: twin([[0.2, 1.3], [0.34, 1.9], [0.3, 2.46]]) }, coal), 0.035);
    b.frame(`weight${n}`, plated(facing(boom, [0, 1, 0.2], 0.07, 0.03), 0.02), { mat: coal, h: 0.018, name: "boom" });
    b.armor(`bob${n}`, INGOT, { mat: lead, h: 0.022, name: "ingot", marks: [{ key: `num/w/${i + 1}`, at: [0, -1.1, 0.4], n: [0, 0.12, 1], w: 0.34 }, { key: `num/w/${i + 1}`, at: [0, -1.1, -0.27], n: [0, 0.03, -1], w: 0.34 }] });
  });
}

function shoulders(b: Blueprint): void {
  const roof = chamfered(carve({
    front: [[-0.3, 0.24], [-0.1, 0.82], [0.56, 0.9], [1.82, 0.1], [1.82, -0.04], [0.9, -0.06], [0.1, 0.02]], side: [[-1.02, -0.06], [-1.02, 0.26], [-0.6, 0.9], [0.6, 0.9], [1.02, 0.26], [1.02, -0.06]],
    top: [[-0.3, 0.7], [0.3, 1.02], [1.3, 1.02], [1.86, 0.56], [1.86, -0.56], [1.3, -1.02], [0.3, -1.02], [-0.3, -0.7]],
  }, plum), 0.055);
  const [cap, slope] = steps(roof, 0.05, through([-1, 0.3, 0], [0.7, 0.8, 0]));
  const skirt = chamfered(carve({ front: [[1.06, -0.14], [1.8, -0.14], [1.7, -0.5], [1.36, -1.42], [1.1, -1.42]], side: [[-0.94, -0.14], [0.94, -0.14], [0.86, -0.7], [0.4, -1.42], [-0.4, -1.42], [-0.86, -0.7]] }, coal), 0.05);
  b.armor("pauldron", add(plated(facing(cap!, [0, 1, 0], 0.11, 0.05, 0.8, 0.3), 0.03), plated(facing(slope!, [0.5, 0.86, 0], 0.13, 0.05, 0.85, 0.4), 0.032), nuts(slope!, [0.5, 0.86, 0], 0.24, 0.05), core(roof, 0.1)), { mat: plum, name: "eave", marks: [{ ...tag(slope!, [0.5, 0.86, 0], "num/w/13", 0.62), up: [0, 0, 1] }] });
  b.armor("pauldron", add(plated(facing(skirt, [0.9, -0.4, 0], 0.12, 0.05, 0.8, 0.3), 0.03), plated(dye(carve({ front: [[1, -0.02], [1.76, -0.02], [1.74, -0.18], [1, -0.18]], side: [[-0.94, -0.02], [0.94, -0.02], [0.9, -0.18], [-0.9, -0.18]] }, lime), all, lime), 0)), { mat: coal, name: "curtain" });
  b.frame("pauldron", paint(move(cyl(0.44, -0.3, 1.14, "x", 0.04), 0, -0.18, 0), frame), { name: "trunnion" });
}

function arm(b: Blueprint): void {
  const upper = chamfered(carve({ front: [[-0.34, -0.5], [0.42, -0.5], [0.5, -0.96], [0.42, -1.7], [-0.3, -1.7], [-0.4, -0.96]], side: [[-0.42, -0.5], [0.42, -0.5], [0.54, -0.96], [0.42, -1.7], [-0.42, -1.7], [-0.54, -0.96]] }, coal), 0.05);
  b.armor("shoulder", plated(facing(facing(upper, [1, 0, 0], 0.09), [0, 0, 1], 0.09), 0.026), { mat: coal, name: "upper arm" });
  const fore = chamfered(carve({ side: [[-0.6, -0.1], [0.3, -0.34], [0.6, -0.7], [0.56, -1.6], [0.44, -1.96], [-0.44, -1.96], [-0.62, -1.5], [-0.72, -0.6]], top: [[-0.44, 0.62], [0.4, 0.62], [0.68, 0.02], [0.44, -0.74], [-0.44, -0.74], [-0.58, 0]], front: [[-0.4, -0.1], [0.44, -0.1], [0.7, -0.6], [0.66, -1.5], [0.46, -1.96], [-0.42, -1.96], [-0.58, -1.5], [-0.58, -0.6]] }, plum), 0.05);
  const [high, low, line] = chined(fore, deck(0.02));
  b.armor("elbow", add(plated(facing(high, [0.4, 0, 0.9], 0.1, 0.045, 0.7, 0.3), 0.028), plated(low, 0.028), line), { mat: plum, name: "forearm" });
  hand(b, { k: 0.885, back: coal, knuckle: steel });
}

function repeaters(b: Blueprint): void {
  const Z = 0.98, at = (s: Solid): Solid => move(s, 0, 0, Z);
  const body = chamfered(carve({ side: [[-0.36, 0.7], [0.3, 0.86], [0.42, 0.4], [0.42, -1.1], [0.24, -1.5], [-0.3, -1.5], [-0.42, -1.1], [-0.42, 0.3]], top: twin([[0.2, 0.42], [0.36, 0.06], [0.22, -0.42]]) }, plum), 0.04);
  const [high, low, line] = chined(body, deck(0.06), false);
  const stock = chamfered(carve({ front: twin([[0.16, 1.5], [0.2, 0.6]]), side: [[-0.3, 1.5], [0.12, 1.56], [0.24, 1], [0.24, 0.6], [-0.3, 0.6]] }, coal), 0.03);
  const jacket = chamfered(rod([[-3.6, 0.24], [-3.46, 0.3], [-1.4, 0.32]], coal), 0.025), brake = chamfered(rod([[-5.08, 0.23], [-5, 0.26], [-4.34, 0.26], [-4.2, 0.18]], gun), 0.02), drum = chamfered(rod([[-0.92, 0.5], [-0.82, 0.6], [-0.04, 0.6], [0.06, 0.5]], lead), 0.02);
  const heavy = add(
    at(add(plated(high, 0.022), plated(low, 0.022), line, plated(stock, 0.02), plated(dent(jacket, (n, _, size) => Math.abs(n[1]) < 0.2 && size > 0.3, { w: 0.07, deep: 0.05, ink: dark }), 0.016))),
    at(add(plated(rod([[-4.4, 0.15], [-3.4, 0.16]], gun), 0.012), plated(dent(brake, (n, _, size) => Math.abs(n[1]) < 0.2 && size > 0.1, { w: 0.05, deep: 0.05, ink: dark }), 0.014), paint(cyl(0.13, -5.1, -5, "y"), dark), plated(rod([[-2.5, 0.35], [-2.36, 0.35]], lime), 0.01))),
    move(add(plated(dent(drum, (n) => n[1] > 0.99 || n[1] < -0.99, { w: 0.12, deep: 0.06, ink: dark, next: { w: 0.1, deep: -0.05, ink: lead } }), 0.018), plated(rod([[-0.5, 0.63], [-0.38, 0.63]], lime), 0.01)), 0, 0, Z + 0.82),
    plated(chamfered(carve({ front: twin([[0.12, 0.3], [0.12, -0.3]]), side: [[-0.2, 0.26], [Z - 0.3, 0.3], [Z - 0.3, -0.3], [-0.2, -0.2]] }, frame), 0.02), 0.014),
  );
  for (const [bone, k] of [["gun", false], ["gunL", true]] as const) b.armor(bone, k ? flip(heavy) : heavy, { mat: gun, h: 0.02, name: "repeater" });
  for (const [name, bone] of [["gunR", "gun"], ["gunL", "gunL"], ["gun", "gun"]] as const) b.muzzles[name] = { bone, at: [0, -5.08, Z] };
  b.muzzles.fore = { bone: "gun", at: [0, -2.4, 0.54] };
  b.muzzles.palm = { bone: "wristL", at: [0, -0.806, 0.269] };
}

function thigh(b: Blueprint): void {
  const blank = chamfered(carve({
    top: [[-0.78, 0.66], [-0.5, 0.84], [0.44, 0.76], [0.94, 0], [0.6, -0.84], [-0.6, -0.84], [-0.78, -0.6]], side: [[-0.6, -0.36], [0.6, -0.36], [0.86, -0.96], [0.8, -2.6], [0.5, -3.3], [-0.56, -3.3], [-0.86, -2.4], [-0.86, -0.96]],
    front: [[-0.6, -0.36], [0.56, -0.36], [0.96, -1], [0.9, -2.5], [0.56, -3.3], [-0.56, -3.3], [-0.78, -2.8], [-0.78, -0.9]],
  }, plum), 0.05);
  const [high, low, line] = chined(blank, deck(0)), [top, plate, hem] = steps(high, 0.05, flat(-0.98, 0.35), flat(-2.6, 0.35)), [a, c] = steps(low, 0.05, flat(-1.8, -0.35));
  b.armor("hip", add(plated(dye(top!, all, coal), 0.028), plated(facing(plate!, [0.1, 0, 1], 0.12, 0.05, 0.85, 0.4), 0.032), nuts(plate!, [0.1, 0, 1], 0.22, 0.045), plated(dye(hem!, all, coal), 0.028), line), { mat: plum, name: "cuisse" });
  b.armor("hip", add(...[a!, c!].map((q) => plated(facing(facing(q, [0.5, 0, -0.86], 0.1, 0.045, 0.85, 0.3), [0, 0, -1], 0.1, 0.045, 0.9, 0.3), 0.028))), { mat: coal, name: "under thigh" });
}

function shin(b: Blueprint): void {
  const shield = chamfered(carve({
    front: [[-0.42, 0.66], [0.42, 0.66], [0.82, -0.1], [1.08, -1.06], [1.02, -2.1], [0.58, -3.1], [-0.5, -3.1], [-0.78, -2.4], [-0.78, -0.4]],
    side: [[-0.1, 0.66], [0.62, 0.66], [1.3, -0.16], [1.3, -0.5], [1.04, -2.1], [0.62, -3.1], [-0.1, -3.1]],
    top: [[-0.78, 0.9], [-0.42, 1.34], [0.3, 1.34], [1.08, 0.2], [1.08, -0.1], [-0.78, -0.1]],
  }, plum), 0.055);
  const [cap, plate, hem] = steps(shield, 0.06, flat(-0.5, -0.4), flat(-2.4, 0.4));
  const crest = shave(cap!, [0, 0, -1, -0.34]), front = shave(plate!, [0, 0, -1, -0.05]);
  b.armor("knee", add(plated(facing(crest, [0, 0.66, 0.75], 0.1, 0.045, 0.8, 0.2), 0.03), core(crest, 0.08)), { mat: plum, name: "knee" });
  b.armor("knee", add(plated(facing(facing(front, [0.3, 0, 1], 0.12, 0.05, 0.9, 0.3), [0.86, 0, 0.5], 0.09, 0.045, 0.9, 0.2), 0.032), nuts(front, [0.3, 0, 1], 0.22, 0.045), plated(dye(shave(hem!, [0, 0, -1, -0.05]), all, coal), 0.03)), { mat: plum, name: "greave", marks: [tag(front, [0.3, 0, 1], "num/w/13", 0.46, 0, 0.3)] });
  const calf = chamfered(carve({
    top: [[-0.78, 0.3], [1, 0.3], [1, -0.3], [0.62, -0.96], [-0.56, -0.96], [-0.78, -0.7]], side: [[-0.6, -0.5], [0.1, -0.7], [0.1, -3.02], [-0.4, -3.1], [-0.86, -2.2], [-1, -1.2]],
    front: [[-0.6, -0.5], [0.6, -0.5], [1, -1.16], [0.94, -2.1], [0.54, -3.1], [-0.48, -3.1], [-0.78, -2.4], [-0.78, -0.9]],
  }, coal), 0.05);
  b.armor("knee", add(plated(facing(shave(calf, [0, 0, 1, -0.05]), [0.7, 0, -0.7], 0.1, 0.045, 0.85, 0.3), 0.03), seam(calf, deck(0)), core(calf, 0.1)), { mat: coal, name: "calf" });
  const pod = chamfered(carve({ front: [[-0.36, -0.9], [0.5, -0.9], [0.62, -1.3], [0.56, -2.3], [-0.42, -2.3], [-0.5, -1.3]], side: [[-0.6, -0.9], [-0.96, -0.9], [-1.4, -1.4], [-1.56, -2.3], [-0.6, -2.3]] }, coal), 0.045);
  b.armor("knee", add(plated(pod, 0.026), vent([0.24, 0.26, 4, frame], pod, [0, 0, -1], 0, -0.1)), { mat: coal, name: "calf jet" });
  burner(b, "knee", [0.089, -2.66, -1.3], [0, -1, -0.12], 0.358, "leg");
}

function foot(b: Blueprint): void {
  const mid = chamfered(carve({
    top: [[-0.78, 1], [0.6, 1], [0.94, 0.3], [0.86, -0.4], [0.34, -1.36], [-0.34, -1.36], [-0.78, -0.6]], side: [[-1.36, -0.92], [-1.06, -0.5], [-0.36, 0.28], [0.36, 0.3], [1, -0.24], [1, -1.12], [-1.2, -1.12], [-1.36, -1.02]], front: [[-0.78, 0.34], [0.4, 0.34], [0.94, -0.5], [0.94, -0.8], [0.8, -1.12], [-0.78, -1.12]],
  }, coal), 0.05);
  const [instep, rest] = steps(mid, 0.06, through([0.2, 0.62, 0.78], [0, -0.06, 0.5])), [body, spur] = steps(rest!, 0.08, through([0, 0.5, 0.87], [0, -0.7, -0.42]));
  b.armor("ankle", add(plated(facing(dye(instep!, all, plum), [0.1, 0.6, 0.78], 0.1, 0.045, 0.8, 0.2), 0.028), plated(facing(body!, [0.9, 0.3, 0], 0.1, 0.045, 0.7, 0.2), 0.03), plated(spur!, 0.03), core(mid, 0.1)), { mat: coal, name: "midships" });
  const bow = chamfered(carve({
    top: [[-0.78, 1.96], [-0.56, 1.96], [0.44, 1.1], [0.98, 0.2], [0.98, 0.06], [-0.78, 0.06]], side: [[0.06, 0.34], [0.4, 0.28], [1.8, -0.22], [1.96, -0.36], [1.8, -0.49], [0.06, -0.49]], front: [[-0.78, 0.36], [0.4, 0.36], [0.98, -0.1], [0.98, -0.24], [0.84, -0.49], [-0.78, -0.49]],
  }, coal), 0.045);
  const [inner, outer] = steps(bow, 0.13, through([-1, 0, 0.14], [-0.2, 0, 0.6]));
  b.armor("toe", add(...[inner!, outer!].map((q) => plated(facing(q, [0.1, 1, 0.3], 0.09, 0.04, 0.7, 0.14), 0.028)), core(bow, 0.14)), { mat: coal, name: "bow" });
}
