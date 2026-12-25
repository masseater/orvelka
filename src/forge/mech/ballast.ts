import {
  all,
  along,
  burner,
  core,
  facing,
  flat,
  inlay,
  lit,
  nuts,
  rod,
  steps,
  twin,
  vent,
  type Cut,
} from "#/forge/armour.ts";
import { Blueprint } from "#/forge/blueprint.ts";
import {
  carve,
  chamfered,
  cleave,
  dent,
  dye,
  plated,
  shave,
  swollen,
  tag,
  through,
  type Cage,
} from "#/forge/cage.ts";
import { HARD, M, hand } from "#/forge/kit.ts";
import { upperArm } from "#/forge/limbs.ts";
import { add, around, box, cyl, flip, move, paint, sym, turn, type Solid } from "#/forge/sdf.ts";
import { abdomen, hinge, skeleton } from "#/forge/skeleton.ts";
import { turned } from "#/forge/turnery.ts";
import type { V3 } from "#/vec.ts";

const { main: plum, second: coal, accent: lime, eye, frame, steel, gun, dark, extra: lead } = M;

export const BALLAST = {
  ...HARD,
  [plum]: { color: 0x5d4a80, rough: 0.42, metal: 0 },
  [coal]: { color: 0x26252b, rough: 0.56, metal: 0.06 },
  [lime]: { color: 0xc4d62a, rough: 0.4, metal: 0 },
  [eye]: { color: 0xbfe01c, rough: 0.2, metal: 0, glow: 0.5 },
  [lead]: { color: 0x9a98a6, rough: 0.46, metal: 0.25 },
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
  b.chain("shoulder", {
    elbow: [0.134, -2.149, 0],
    wrist: [0, -2.239, 0],
    fingers: [-0.054, -0.788, 0],
    tips: [0, -0.609, 0],
  });
  b.chain("pelvis", {
    hip: [1.182, -0.358, 0],
    knee: [0, -4.017, -0.09],
    ankle: [0, -3.675, 0.09],
    toe: [0, -0.627, 0.94],
  });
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
  b.lone = new Set(["A", "B", "C", "D"].flatMap((n) => [`weight${n}`, `bob${n}`]));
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
  ["A", "B", "C", "D"].forEach((n, i) => {
    b.fold(`weight${n}`, [0, 180, 0], [0, 0, 0], [0, 0.5]);
    b.fold(`bob${n}`, [90, 0, 0], [0, -1.72, -0.985 - 2.06 * i], [0.4, 1], true);
  });
}

const deck = (z: number): Cut => [0, 0, 1, z];
const seam = (c: Cage, cut: Cut, by?: number): Solid => inlay(c, cut, lime, by);
const chined = (c: Cage, cut: Cut, line = true): [high: Cage, low: Cage, inside: Solid] => {
  const [low, high] = cleave(c, cut, line ? 0.1 : 0.05);
  return [high, dye(low, all, coal), line ? add(seam(c, cut), core(c, 0.1)) : core(c, 0.1)];
};

function hips(b: Blueprint): void {
  const girdle = chamfered(
    carve(
      {
        front: twin([
          [0.7, 0.36],
          [0.82, 0],
          [0.5, -0.8],
          [0.14, -1.5],
        ]),
        side: [
          [-0.7, 0.36],
          [0.76, 0.36],
          [0.98, 0],
          [0.86, -0.7],
          [0.56, -1.5],
          [0.1, -1.5],
          [-0.86, -0.4],
        ],
      },
      coal,
    ),
    0.05,
  );
  b.armor("pelvis", plated(facing(girdle, [0, -0.2, 1], 0.1, 0.045, 0.85, 0.3), 0.028), {
    mat: coal,
    name: "block",
  });
  abdomen(
    b,
    chamfered(
      carve(
        {
          front: twin([
            [0.72, 0.8],
            [0.92, 0.36],
            [0.7, -0.06],
          ]),
          side: [
            [-0.5, 0.8],
            [0.6, 0.8],
            [0.9, 0.36],
            [0.7, -0.06],
            [-0.5, -0.06],
          ],
        },
        coal,
      ),
      0.05,
    ),
    coal,
  );
  const front = chamfered(
    carve(
      {
        front: [
          [-0.38, 0.14],
          [0.34, 0.14],
          [0.6, -0.36],
          [0.44, -1],
          [0.05, -1.5],
          [-0.06, -1.5],
          [-0.42, -0.6],
        ],
        side: [
          [0, 0.14],
          [0.2, 0.12],
          [0.34, -0.36],
          [0.28, -1],
          [0.1, -1.5],
          [0.02, -1.5],
          [-0.04, -0.3],
        ],
      },
      plum,
      [0.1, 0, 0],
    ),
    0.045,
  );
  const [cloth, point, line] = chined(front, flat(-0.82));
  b.armor(
    "skirtF",
    add(plated(facing(cloth, [0, 0, 1], 0.1, 0.045, 0.85, 0.2), 0.028), plated(point, 0.026), line),
    { mat: plum, name: "front" },
  );
  hinge(b, "skirtF", 0.34, -0.06, 0.1);
  const rudder = chamfered(
    carve(
      {
        front: twin([
          [0.36, 0.34],
          [0.86, -0.4],
          [0.78, -1.1],
          [0.1, -2.7],
        ]),
        side: [
          [0.1, 0.3],
          [-0.2, 0.34],
          [-0.96, -0.5],
          [-1.06, -1.1],
          [-0.84, -2.7],
          [-0.7, -2.7],
          [0.1, -0.6],
        ],
        top: twin([
          [0.5, 0.1],
          [0.86, -0.3],
          [0.08, -1.08],
        ]),
      },
      plum,
    ),
    0.045,
  );
  const cut = through([0, 1, 0.3], [0, -1.32, -1]),
    [low, high] = cleave(rudder, cut, 0.1);
  b.armor(
    "skirtB",
    add(
      plated(
        facing(
          facing(high, [0.8, 0, -0.5], 0.1, 0.045, 0.8, 0.2),
          [-0.8, 0, -0.5],
          0.1,
          0.045,
          0.8,
          0.2,
        ),
        0.03,
      ),
      plated(dye(low, all, coal), 0.028),
      seam(rudder, cut),
      core(rudder, 0.09),
    ),
    { mat: plum, name: "rudder" },
  );
  const block = chamfered(
    carve(
      {
        front: [
          [0.2, 0.16],
          [0.7, 0.16],
          [1, -0.4],
          [0.94, -1.1],
          [0.7, -1.4],
          [0.2, -1.4],
        ],
        side: [
          [0.12, 0.16],
          [-0.3, 0.1],
          [-0.76, -0.5],
          [-0.72, -1.1],
          [-0.5, -1.4],
          [0, -1.4],
        ],
      },
      coal,
      [0.5, -0.6, -0.2],
    ),
    0.045,
  );
  b.armor(
    "skirtB",
    sym(
      add(
        plated(
          facing(
            facing(block, [0.2, 0.3, -1], 0.09, 0.045, 0.8, 0.2),
            [1, 0, 0],
            0.09,
            0.045,
            0.8,
            0.2,
          ),
          0.028,
        ),
        core(block, 0.09),
      ),
    ),
    { mat: coal, name: "stern" },
  );
  hinge(b, "skirtB", 0.46, 0.06, 0.1);
  for (const k of [1, -1]) {
    burner(b, "skirtB", [0.64 * k, -1.74, -0.4], [0, -1, -0.14], 0.28, "back");
    b.nozzle("skirtB", [0.64 * k, -1.74, -0.4], [0, -1, -0.14], 0.28, "back", true);
  }
}

function turret(b: Blueprint): void {
  const prow = chamfered(
    carve(
      {
        front: twin([
          [1.1, 2.62],
          [2.12, 2.3],
          [2.2, 1.72],
          [0.94, -0.1],
        ]),
        side: [
          [-0.7, 2.62],
          [0.5, 2.62],
          [2.86, 1.86],
          [2.92, 1.62],
          [0.72, -0.1],
          [-0.7, -0.1],
        ],
        top: twin([
          [0.12, 2.92],
          [1.1, 2.16],
          [2.2, 0.9],
          [2.2, -0.7],
        ]),
      },
      plum,
    ),
    0.05,
  );
  const [high, low, line] = chined(prow, through([0, 1, -0.12], [0, 1.14, 1])),
    spine = shave(shave(high, [1, 0, 0.12, 0.62]), [-1, 0, 0.12, 0.62]),
    wing = shave(high, [-1, 0, -0.12, -0.7]);
  b.armor(
    "chest",
    sym(
      add(
        plated(
          facing(
            facing(wing, [0.3, 0.9, 0.4], 0.14, 0.05, 0.85, 0.4),
            [0.7, 0, 0.7],
            0.1,
            0.045,
            0.8,
            0.2,
          ),
          0.032,
        ),
        nuts(wing, [0.3, 0.9, 0.4], 0.26, 0.05),
      ),
    ),
    { mat: plum, name: "glacis" },
  );
  b.armor("chest", add(plated(facing(spine, [0, 0.9, 0.3], 0.1, 0.045, 0.8, 0.2), 0.03), line), {
    mat: plum,
    name: "stem",
  });
  b.armor(
    "chest",
    add(
      plated(
        facing(
          facing(low, [0.6, -0.4, 0.7], 0.12, 0.05, 0.8, 0.3),
          [-0.6, -0.4, 0.7],
          0.12,
          0.05,
          0.8,
          0.3,
        ),
        0.03,
      ),
      sym(vent([0.5, 0.5, 5, frame], low, [0.6, -0.4, 0.7], 0, 0.1)),
    ),
    { mat: coal, name: "bow" },
  );
  const collar = chamfered(
    carve(
      {
        front: [
          [0.84, 2.3],
          [0.92, 3.2],
          [1.12, 3.3],
          [2.02, 2.6],
          [2.02, 2.3],
        ],
        side: [
          [-1.1, 2.3],
          [-1.1, 2.9],
          [-0.7, 3.3],
          [-0.1, 3.3],
          [0.86, 2.62],
          [0.86, 2.3],
        ],
        top: [
          [0.84, 0.3],
          [1.3, 0.86],
          [2.02, 0.3],
          [2.02, -0.8],
          [1.5, -1.1],
          [0.84, -1.1],
        ],
      },
      plum,
      [1.3, 2.6, 0],
    ),
    0.045,
  );
  b.armor(
    "chest",
    sym(
      plated(
        facing(
          facing(collar, [0.6, 0.8, 0], 0.1, 0.045, 0.8, 0.2),
          [0, 0.6, 0.8],
          0.08,
          0.04,
          0.8,
          0.12,
        ),
        0.028,
      ),
    ),
    { mat: plum, name: "collar" },
  );
  b.frame(
    "chest",
    plated(
      carve(
        {
          front: twin([
            [1.5, 2.3],
            [1.9, 1.6],
            [1.7, 0.9],
            [0.8, 0.1],
          ]),
          side: [
            [-1.2, 2.3],
            [0.6, 2.3],
            [2.2, 1.6],
            [0.8, 0.1],
            [-1.2, 0.1],
          ],
          top: twin([
            [0.1, 2.4],
            [0.9, 1.7],
            [1.9, 0.5],
            [1.9, -1.2],
          ]),
        },
        gun,
      ),
      0.02,
    ),
    { name: "turret core" },
  );
}

function bustle(b: Blueprint): void {
  const rear = chamfered(
    carve(
      {
        front: twin([
          [1.2, 2.5],
          [1.9, 2],
          [1.84, 1.2],
          [1, -0.1],
        ]),
        side: [
          [-0.6, 2.5],
          [-1.2, 2.4],
          [-1.9, 1.6],
          [-1.84, 0.9],
          [-1.24, -0.1],
          [-0.6, -0.1],
        ],
      },
      plum,
    ),
    0.06,
  );
  const [deckhouse, hull, belt] = chined(rear, flat(1.1));
  b.armor(
    "chest",
    add(
      plated(facing(deckhouse, [0, 0.6, -0.8], 0.09, 0.045, 0.93, 0.3), 0.028),
      plated(facing(hull, [0, -0.4, -1], 0.1, 0.045, 0.9, 0.3), 0.03),
      belt,
    ),
    { mat: plum, name: "bustle" },
  );
  const rack = chamfered(
    carve(
      {
        front: twin([
          [0.36, 2.9],
          [0.6, 2.4],
          [0.6, 1.2],
          [0.24, -0.16],
        ]),
        side: [
          [-1, 2.9],
          [-1.5, 2.9],
          [-2.4, 2.1],
          [-2.46, 1.8],
          [-1.6, -0.16],
          [-1, -0.16],
        ],
      },
      plum,
    ),
    0.05,
  );
  const [high, low, line] = chined(rack, flat(1.1));
  b.armor(
    "chest",
    add(
      plated(
        facing(
          facing(high, [0, 0.6, -0.8], 0.1, 0.05, 0.8, 0.2),
          [0, -0.2, -1],
          0.1,
          0.05,
          0.8,
          0.2,
        ),
        0.028,
      ),
      plated(facing(low, [0, -0.5, -0.8], 0.1, 0.05, 0.8, 0.2), 0.028),
      line,
    ),
    { mat: plum, name: "rack", marks: [tag(high, [0, 0.6, -0.8], "num/w/13", 0.56)] },
  );
  const pod = chamfered(
    carve(
      {
        front: [
          [-0.42, 0.66],
          [0.3, 0.8],
          [0.84, 0.3],
          [0.78, -0.3],
          [0.44, -1.06],
          [-0.3, -1.06],
          [-0.46, -0.6],
        ],
        side: [
          [0.12, 0.7],
          [-0.2, 0.8],
          [-1.06, 0.16],
          [-1.2, -0.2],
          [-0.86, -1.06],
          [0.02, -1.06],
          [0.12, -0.4],
        ],
      },
      plum,
    ),
    0.05,
  );
  const [cowl, sump, belt2] = chined(pod, through([0, 1, 0.2], [0, -0.1, -0.5]));
  const fin = chamfered(
    carve(
      {
        front: [
          [0.86, -0.3],
          [0.8, 0.5],
          [0.1, 3.3],
          [-0.06, 3.3],
          [-0.6, 1.6],
          [-0.76, -0.3],
        ],
        side: [
          [-0.15, -0.3],
          [0.15, -0.3],
          [0.05, 3.3],
          [-0.05, 3.3],
        ],
      },
      plum,
    ),
    0.035,
  );
  const cut = through([0.2, 1, 0], [0, 2.1, 0]),
    [blade, tip] = cleave(fin, cut, 0.1),
    out: V3 = [0.72, 0.52, -0.46],
    face: V3 = [-0.6, 0.2, -0.77];
  b.armor(
    "pump",
    add(
      plated(
        facing(
          facing(cowl, [0.3, 0.6, -0.7], 0.1, 0.05, 0.8, 0.2),
          [0.9, 0.4, 0],
          0.1,
          0.05,
          0.8,
          0.2,
        ),
        0.028,
      ),
      plated(sump, 0.028),
      belt2,
      along(
        add(
          plated(
            facing(
              facing(blade, [0, 0, 1], 0.12, 0.045, 0.8, 0.2),
              [0, 0, -1],
              0.12,
              0.045,
              0.8,
              0.2,
            ),
            0.022,
          ),
          plated(dye(tip, all, coal), 0.02),
          seam(fin, cut, 0.03),
          core(fin, 0.05),
        ),
        out,
        face,
        [0.3, 0.2, -0.3],
      ),
    ),
    { mat: plum, name: "pump" },
  );
  burner(b, "pump", [0.1, -0.62, -1.24], [0, -0.6, -0.8], 0.46, "back");
  b.nozzle("pump", [0.1, -0.62, -1.24], [0, -0.6, -0.8], 0.46, "back", true);
}

function helm(b: Blueprint): void {
  const whole = chamfered(
    carve(
      {
        side: [
          [-0.9, 0.5],
          [-0.5, 0.8],
          [0.3, 0.72],
          [1.44, 0.3],
          [1.46, 0.18],
          [0.7, -0.2],
          [-0.5, -0.2],
          [-0.9, 0.1],
        ],
        front: twin([
          [0.24, 0.8],
          [0.68, 0.46],
          [0.74, 0.2],
          [0.38, -0.2],
        ]),
        top: twin([
          [0.07, 1.46],
          [0.5, 0.8],
          [0.74, -0.1],
          [0.46, -0.9],
        ]),
      },
      plum,
    ),
    0.03,
  );
  const cut = through([0, 1, 0.06], [0, 0.24, 1.2]),
    [low, high] = cleave(whole, cut, 0.13),
    band = shave(shave(swollen(whole, -0.06), [0, 1, 0.06, 0.4]), [0, -1, -0.06, -0.24]);
  b.frame(
    "head",
    add(
      plated(dye(swollen(whole, -0.1), all, gun), 0),
      sym(plated(dye(shave(shave(band, [-1, 0, 0, -0.05]), [0, 0, -1, -0.5]), all, eye), 0)),
    ),
    { h: 0.016, name: "visor" },
  );
  b.armor(
    "head",
    add(
      plated(
        facing(
          facing(high, [0.4, 0.9, 0.3], 0.07, 0.035, 0.85, 0.12),
          [-0.4, 0.9, 0.3],
          0.07,
          0.035,
          0.85,
          0.12,
        ),
        0.02,
      ),
      plated(dye(low, all, coal), 0.02),
    ),
    { mat: plum, h: 0.018, name: "casque" },
  );
  const sight = chamfered(
    carve(
      {
        front: twin([
          [0.05, 0.62],
          [0.12, 0.3],
          [0.13, -0.5],
        ]),
        side: [
          [-0.7, 0.62],
          [-0.4, 0.62],
          [0.3, 0.1],
          [0.42, -0.2],
          [0.42, -0.5],
          [-0.5, -0.5],
        ],
      },
      coal,
    ),
    0.02,
  );
  b.frame("scope", add(plated(sight, 0.014), lit([0.08, 0.1], sight, [0, 0.4, 1], 0, 0, 0)), {
    mat: coal,
    h: 0.016,
    name: "sight",
  });
}

function loop(b: Blueprint): void {
  b.armor(
    "rail",
    turned(
      [
        [0.96, -0.18],
        [1.34, -0.18],
        [1.42, -0.1],
        [1.42, 0.1],
        [1.34, 0.18],
        [0.96, 0.18],
      ],
      gun,
    ),
    { mat: gun, h: 0.022, name: "rail" },
  );
  b.frame(
    "rail",
    add(
      turned(
        [
          [0.5, -0.62],
          [0.86, -0.62],
          [1.3, -0.24],
          [1.3, -0.14],
          [0.5, -0.14],
        ],
        dark,
      ),
      around(paint(move(box(0.06, 0.08, 0.03, 0.012), 0, 0, 1.42), dark), "y", 30),
    ),
    { h: 0.018, name: "race" },
  );
}

const INGOT = ((): Solid => {
  const mass = chamfered(
    carve(
      {
        front: twin([
          [0.26, 0],
          [0.62, -0.5],
          [0.66, -0.7],
          [0.52, -1.46],
          [0.05, -2.6],
        ]),
        side: [
          [-0.16, 0],
          [0.2, 0],
          [0.52, -0.62],
          [0.54, -0.8],
          [0.38, -1.5],
          [0, -2.6],
          [-0.1, -2.6],
          [-0.24, -1.5],
          [-0.26, -0.6],
        ],
        top: twin([
          [0.05, 0.54],
          [0.66, 0.02],
          [0.52, -0.26],
        ]),
      },
      lead,
    ),
    0.035,
  );
  const cut = through([0, 1, -0.2], [0, -1.4, 0]),
    [low, high] = cleave(mass, cut, 0.1);
  return add(
    plated(
      facing(
        facing(
          facing(high, [0.6, 0.1, 0.8], 0.1, 0.045, 0.9, 0.2),
          [-0.6, 0.1, 0.8],
          0.1,
          0.045,
          0.9,
          0.2,
        ),
        [0, 0.1, -1],
        0.1,
        0.045,
        0.8,
        0.2,
      ),
      0.03,
    ),
    plated(dye(low, all, coal), 0.03),
    seam(mass, cut),
    core(mass, 0.1),
    plated(
      chamfered(
        carve(
          {
            front: twin([
              [0.13, 0.22],
              [0.2, -0.14],
            ]),
            side: [
              [-0.1, 0.22],
              [0.1, 0.22],
              [0.13, -0.14],
              [-0.13, -0.14],
            ],
          },
          gun,
        ),
        0.02,
      ),
      0.014,
    ),
  );
})();

export const castLead = (b: Blueprint): void =>
  b.frame("weight", turn(move(INGOT, 0, 1.18, 0), -Math.PI / 2, 0, 0), {
    h: 0.03,
    name: "cast lead",
  });

function weights(b: Blueprint): void {
  ["A", "B", "C", "D"].forEach((n, i) => {
    const boom = chamfered(
      carve(
        {
          side: [
            [1.3, 0.24],
            [1.7, 0.26],
            [2.34, 0.08],
            [2.46, -0.06],
            [2.4, -0.34],
            [2, -0.34],
            [1.3, -0.2],
          ],
          top: twin([
            [0.2, 1.3],
            [0.34, 1.9],
            [0.3, 2.46],
          ]),
        },
        coal,
      ),
      0.035,
    );
    b.frame(`weight${n}`, plated(facing(boom, [0, 1, 0.2], 0.07, 0.03), 0.02), {
      mat: coal,
      h: 0.018,
      name: "boom",
    });
    b.armor(`bob${n}`, INGOT, {
      mat: lead,
      h: 0.022,
      name: "ingot",
      marks: [{ key: `num/k/${i + 1}`, at: [0.3, -0.96, 0.32], n: [0.62, 0.1, 0.78], w: 0.26 }],
    });
  });
}

function shoulders(b: Blueprint): void {
  const flare = chamfered(
    carve(
      {
        front: [
          [-0.36, 0.04],
          [-0.36, 0.34],
          [-0.1, 0.94],
          [0.8, 1.14],
          [2.52, 1.04],
          [2.6, 0.88],
          [1.4, -1.5],
          [1.06, -1.5],
        ],
        side: [
          [-0.6, 1.14],
          [0.6, 1.14],
          [1.26, 0.56],
          [1.2, 0.2],
          [0.3, -1.5],
          [-0.3, -1.5],
          [-1.2, 0.2],
          [-1.26, 0.56],
        ],
        top: [
          [-0.36, 0.7],
          [0.5, 1.26],
          [1.2, 1.2],
          [2.6, 0.2],
          [2.6, -0.2],
          [1.2, -1.2],
          [0.5, -1.26],
          [-0.36, -0.7],
        ],
      },
      plum,
      [0.8, 0.4, 0],
    ),
    0.05,
  );
  const cut = flat(0.2, -0.17),
    [low, high] = cleave(flare, cut, 0.1),
    wall = shave(low, [-1, 0, 0, -1.06]);
  b.armor(
    "pauldron",
    add(
      plated(
        facing(
          facing(
            facing(high, [0, 1, 0], 0.13, 0.05, 0.85, 0.3),
            [0.5, 0, 0.8],
            0.1,
            0.045,
            0.8,
            0.2,
          ),
          [0.5, 0, -0.8],
          0.1,
          0.045,
          0.8,
          0.2,
        ),
        0.032,
      ),
      nuts(high, [0, 1, 0], 0.25, 0.05),
      core(high, 0.1),
    ),
    { mat: plum, name: "flare", marks: [tag(high, [0.5, 0, 0.8], "num/w/13", 0.44)] },
  );
  b.armor(
    "pauldron",
    add(
      plated(
        facing(
          facing(
            facing(dye(wall, all, coal), [1, -0.4, 0], 0.11, 0.05, 0.8, 0.2),
            [0.5, -0.2, 0.8],
            0.08,
            0.045,
            0.8,
            0.2,
          ),
          [0.5, -0.2, -0.8],
          0.08,
          0.045,
          0.8,
          0.2,
        ),
        0.03,
      ),
      seam(shave(flare, [-1, 0, 0, -1.06]), cut),
    ),
    { mat: coal, name: "curtain" },
  );
  b.frame("pauldron", paint(move(cyl(0.44, -0.3, 1.14, "x", 0.04), 0, -0.18, 0), frame), {
    name: "trunnion",
  });
}

function arm(b: Blueprint): void {
  const upper = chamfered(
    carve(
      {
        front: [
          [-0.34, -0.5],
          [0.42, -0.5],
          [0.5, -0.96],
          [0.42, -1.7],
          [-0.3, -1.7],
          [-0.4, -0.96],
        ],
        side: [
          [-0.42, -0.5],
          [0.42, -0.5],
          [0.54, -0.96],
          [0.42, -1.7],
          [-0.42, -1.7],
          [-0.54, -0.96],
        ],
      },
      coal,
    ),
    0.05,
  );
  upperArm(b, upper, coal, 0.09);
  const fore = chamfered(
    carve(
      {
        side: [
          [-1.16, 0.84],
          [-1.02, 0.84],
          [0.36, -0.3],
          [0.7, -0.84],
          [0.52, -1.96],
          [-0.4, -1.96],
          [-0.76, -1.2],
          [-1.24, 0.6],
        ],
        top: [
          [-0.4, 0.7],
          [0.3, 0.7],
          [0.7, 0.06],
          [0.4, -1.24],
          [-0.36, -1.24],
          [-0.58, 0],
        ],
        front: [
          [-0.36, 0.84],
          [0.3, 0.84],
          [0.72, -0.5],
          [0.6, -1.5],
          [0.44, -1.96],
          [-0.42, -1.96],
          [-0.58, -1.5],
          [-0.58, -0.2],
        ],
      },
      plum,
    ),
    0.045,
  );
  const [high, low, line] = chined(fore, through([0, -0.24, 1], [0, -0.8, -0.1]));
  b.armor(
    "elbow",
    add(
      plated(
        facing(
          facing(high, [0.5, 0, 0.86], 0.1, 0.045, 0.8, 0.2),
          [-0.5, 0, 0.86],
          0.1,
          0.045,
          0.8,
          0.2,
        ),
        0.028,
      ),
      plated(facing(low, [0.9, 0, -0.3], 0.1, 0.045, 0.8, 0.2), 0.028),
      line,
    ),
    { mat: plum, name: "forearm" },
  );
  hand(b, { k: 0.885, back: coal, knuckle: steel });
}

function repeaters(b: Blueprint): void {
  const Z = 0.98,
    at = (s: Solid): Solid => move(s, 0, 0, Z);
  const cowl = chamfered(
    carve(
      {
        side: [
          [-0.4, 0.9],
          [0.2, 1.7],
          [0.44, 1.8],
          [0.66, 1.1],
          [0.62, -1.2],
          [0.2, -3.3],
          [-0.06, -3.3],
          [-0.52, -1.5],
          [-0.52, 0.5],
        ],
        top: twin([
          [0.14, 0.66],
          [0.42, 0.34],
          [0.46, 0],
          [0.24, -0.52],
        ]),
        front: twin([
          [0.14, 1.8],
          [0.46, 0.8],
          [0.46, -1.4],
          [0.16, -3.3],
        ]),
      },
      plum,
    ),
    0.04,
  );
  const [high, low, line] = chined(cowl, deck(0.12)),
    side: V3 = [1, 0, 0.1];
  const brake = chamfered(
    carve(
      {
        front: twin([
          [0.2, -4.16],
          [0.34, -4.36],
          [0.34, -4.96],
          [0.26, -5.08],
        ]),
        side: [
          [-0.26, -4.16],
          [0.26, -4.16],
          [0.4, -4.36],
          [0.34, -5.08],
          [-0.34, -5.08],
          [-0.4, -4.36],
        ],
        top: twin([
          [0.16, 0.4],
          [0.34, 0.2],
          [0.34, -0.2],
          [0.16, -0.4],
        ]),
      },
      coal,
    ),
    0.03,
  );
  const keel = chamfered(
    carve(
      {
        side: [
          [-0.4, -1],
          [-0.2, -1],
          [-0.2, -4],
          [-0.3, -4.06],
          [-0.74, -2.4],
          [-0.7, -1.4],
        ],
        front: twin([
          [0.16, -1],
          [0.18, -2.4],
          [0.04, -4.06],
        ]),
        top: twin([
          [0.2, -0.2],
          [0.18, -0.5],
          [0.03, -0.74],
        ]),
      },
      coal,
    ),
    0.025,
  );
  const box8 = chamfered(
    carve(
      {
        front: [
          [-0.36, 0.7],
          [-0.7, 0.6],
          [-0.98, 0.2],
          [-0.96, -0.9],
          [-0.7, -1.5],
          [-0.36, -1.6],
        ],
        side: [
          [-0.44, 0.5],
          [0.3, 0.7],
          [0.42, 0.3],
          [0.36, -1.2],
          [0.1, -1.6],
          [-0.2, -1.5],
          [-0.5, -0.8],
        ],
      },
      coal,
      [-0.6, -0.4, 0],
    ),
    0.045,
  );
  const heavy = add(
    at(
      add(
        plated(
          facing(
            facing(facing(high, [0, 0.2, 1], 0.08, 0.04, 0.8, 0.12), side, 0.09, 0.045, 0.8, 0.2),
            [-1, 0, 0.1],
            0.09,
            0.045,
            0.8,
            0.2,
          ),
          0.024,
        ),
        plated(low, 0.022),
        line,
        vent([0.3, 0.7, 6, frame], high, side, 0, 0.5),
      ),
    ),
    at(
      add(
        plated(
          rod(
            [
              [-4.4, 0.19],
              [-2.6, 0.22],
            ],
            gun,
          ),
          0.014,
        ),
        plated(
          rod(
            [
              [-3.66, 0.28],
              [-3.4, 0.3],
            ],
            coal,
          ),
          0.016,
        ),
        plated(
          dent(brake, (n, _, size) => Math.abs(n[1]) < 0.3 && size > 0.12, {
            w: 0.08,
            deep: 0.08,
            ink: dark,
          }),
          0.02,
        ),
        paint(cyl(0.17, -5.1, -5, "y"), dark),
        plated(keel, 0.016),
      ),
    ),
    at(add(plated(facing(box8, [-1, 0, 0], 0.1, 0.05, 0.8, 0.2), 0.024), core(box8, 0.08))),
    plated(
      chamfered(
        carve(
          {
            front: twin([
              [0.12, 0.3],
              [0.12, -0.3],
            ]),
            side: [
              [-0.2, 0.26],
              [Z - 0.3, 0.3],
              [Z - 0.3, -0.3],
              [-0.2, -0.2],
            ],
          },
          frame,
        ),
        0.02,
      ),
      0.014,
    ),
  );
  for (const [bone, k] of [
    ["gun", false],
    ["gunL", true],
  ] as const)
    b.armor(bone, k ? flip(heavy) : heavy, { mat: gun, h: 0.02, name: "repeater" });
  for (const [name, bone] of [
    ["gunR", "gun"],
    ["gunL", "gunL"],
    ["gun", "gun"],
  ] as const)
    b.muzzles[name] = { bone, at: [0, -5.08, Z] };
  b.muzzles.fore = { bone: "gun", at: [0, -2.4, 0.54] };
  b.muzzles.palm = { bone: "wristL", at: [0, -0.806, 0.269] };
}

function thigh(b: Blueprint): void {
  const blank = chamfered(
    carve(
      {
        top: [
          [-0.78, 0.66],
          [-0.4, 0.88],
          [0.36, 0.82],
          [0.92, 0],
          [0.6, -0.84],
          [-0.6, -0.84],
          [-0.78, -0.6],
        ],
        side: [
          [-0.6, -0.4],
          [0.42, -0.4],
          [0.86, -1.16],
          [0.86, -2.4],
          [0.5, -3.4],
          [-0.56, -3.4],
          [-0.86, -2.4],
          [-0.86, -0.96],
        ],
        front: [
          [-0.6, -0.4],
          [0.5, -0.4],
          [0.94, -1.16],
          [0.92, -2.4],
          [0.5, -3.4],
          [-0.56, -3.4],
          [-0.78, -2.8],
          [-0.78, -0.9],
        ],
      },
      plum,
    ),
    0.05,
  );
  const [high, low, line] = chined(blank, deck(0)),
    [plate, hem] = steps(high, 0.06, flat(-2.5, -0.5, 0.1));
  b.armor(
    "hip",
    add(
      plated(
        facing(
          facing(plate!, [0.1, 0, 1], 0.13, 0.05, 0.85, 0.4),
          [0.9, 0, 0.5],
          0.1,
          0.045,
          0.9,
          0.2,
        ),
        0.032,
      ),
      nuts(plate!, [0.1, 0, 1], 0.24, 0.045),
      plated(dye(hem!, all, coal), 0.028),
      line,
    ),
    { mat: plum, name: "cuisse" },
  );
  b.armor(
    "hip",
    plated(
      facing(facing(low, [0.6, 0, -0.8], 0.11, 0.05, 0.85, 0.3), [0, 0, -1], 0.1, 0.045, 0.9, 0.3),
      0.03,
    ),
    { mat: coal, name: "under thigh" },
  );
}

function shin(b: Blueprint): void {
  const spike = chamfered(
    carve(
      {
        front: [
          [-0.12, 1.3],
          [0.1, 1.3],
          [0.62, 0.2],
          [0.5, -0.5],
          [0.02, -1.1],
          [-0.5, -0.5],
          [-0.62, 0.2],
        ],
        side: [
          [1, 1.3],
          [1.12, 1.3],
          [1.62, 0.1],
          [1.56, -0.3],
          [1.2, -1.1],
          [0.6, -1.1],
          [0.6, 0.2],
        ],
        top: [
          [-0.62, 0.9],
          [-0.1, 1.62],
          [0.1, 1.62],
          [0.62, 0.9],
          [0.62, 0.6],
          [-0.62, 0.6],
        ],
      },
      plum,
      [0, 0, 1],
    ),
    0.045,
  );
  const cut = flat(0.62),
    [tip, cap] = steps(spike, 0.08, cut);
  b.armor(
    "knee",
    add(
      plated(dye(tip!, all, coal), 0.024),
      plated(
        facing(
          facing(cap!, [0.7, 0, 0.7], 0.08, 0.045, 0.8, 0.16),
          [-0.7, 0, 0.7],
          0.08,
          0.045,
          0.8,
          0.16,
        ),
        0.03,
      ),
      seam(spike, cut, 0.03),
      core(spike, 0.08),
    ),
    { mat: plum, name: "knee" },
  );
  const shield = chamfered(
    carve(
      {
        front: [
          [-0.5, 0.1],
          [0.5, 0.1],
          [0.96, -0.5],
          [1.16, -1.3],
          [0.96, -2.2],
          [0.1, -3.5],
          [-0.14, -3.5],
          [-0.78, -2.5],
          [-0.78, -0.4],
        ],
        side: [
          [-0.1, 0.1],
          [0.62, 0.1],
          [1.14, -0.5],
          [1.2, -1.2],
          [1.08, -2.2],
          [0.8, -3.5],
          [0.66, -3.5],
          [-0.1, -2.7],
        ],
        top: [
          [-0.78, 0.8],
          [-0.1, 1.22],
          [0.16, 1.22],
          [1.16, 0.16],
          [1.16, -0.1],
          [-0.78, -0.1],
        ],
      },
      plum,
    ),
    0.055,
  );
  const hem = flat(-2.36, -0.4, 0),
    [plate, foot] = steps(shield, 0.1, hem),
    front = shave(plate!, [0, 0, -1, -0.05]);
  b.armor(
    "knee",
    add(
      plated(
        facing(
          facing(front, [0.5, 0, 0.86], 0.13, 0.05, 0.9, 0.3),
          [-0.4, 0, 0.9],
          0.1,
          0.045,
          0.8,
          0.2,
        ),
        0.032,
      ),
      nuts(front, [0.5, 0, 0.86], 0.24, 0.045),
      plated(
        facing(dye(shave(foot!, [0, 0, -1, -0.05]), all, coal), [0.3, 0, 1], 0.09, 0.045, 0.8, 0.2),
        0.03,
      ),
      seam(shave(shield, [0, 0, -1, -0.05]), hem, 0.04),
      core(shave(shield, [0, 0, -1, -0.05]), 0.1),
    ),
    { mat: plum, name: "greave", marks: [tag(front, [0.5, 0, 0.86], "num/w/13", 0.42, 0, 0.3)] },
  );
  const calf = chamfered(
    carve(
      {
        top: [
          [-0.78, 0.3],
          [1, 0.3],
          [1, -0.3],
          [0.62, -0.96],
          [-0.56, -0.96],
          [-0.78, -0.7],
        ],
        side: [
          [-0.6, -0.5],
          [0.1, -0.7],
          [0.1, -3.02],
          [-0.4, -3.1],
          [-0.86, -2.2],
          [-1, -1.2],
        ],
        front: [
          [-0.6, -0.5],
          [0.6, -0.5],
          [1, -1.16],
          [0.94, -2.1],
          [0.5, -3.1],
          [-0.48, -3.1],
          [-0.78, -2.4],
          [-0.78, -0.9],
        ],
      },
      coal,
    ),
    0.05,
  );
  b.armor(
    "knee",
    add(
      plated(facing(shave(calf, [0, 0, 1, -0.05]), [0.7, 0, -0.7], 0.1, 0.045, 0.85, 0.3), 0.03),
      seam(calf, deck(0)),
      core(calf, 0.1),
    ),
    { mat: coal, name: "calf" },
  );
  const pod = chamfered(
    carve(
      {
        front: [
          [-0.36, -0.7],
          [0.4, -0.7],
          [0.62, -1.3],
          [0.56, -2.3],
          [-0.42, -2.3],
          [-0.5, -1.3],
        ],
        side: [
          [-0.6, -0.7],
          [-0.96, -0.7],
          [-1.5, -1.5],
          [-1.62, -2.3],
          [-0.6, -2.3],
        ],
      },
      plum,
    ),
    0.045,
  );
  const [lid, base, line] = chined(pod, flat(-1.7));
  b.armor(
    "knee",
    add(
      plated(facing(lid, [0, 0.5, -0.8], 0.09, 0.045, 0.8, 0.2), 0.028),
      plated(base, 0.026),
      line,
    ),
    { mat: plum, name: "calf jet" },
  );
  burner(b, "knee", [0.089, -2.66, -1.3], [0, -1, -0.12], 0.358, "leg");
}

function foot(b: Blueprint): void {
  const mid = chamfered(
    carve(
      {
        top: [
          [-0.78, 1],
          [0.6, 1],
          [0.94, 0.3],
          [0.86, -0.4],
          [0.34, -1.36],
          [-0.34, -1.36],
          [-0.78, -0.6],
        ],
        side: [
          [-1.36, -0.92],
          [-1.06, -0.5],
          [-0.36, 0.28],
          [0.36, 0.3],
          [1, -0.24],
          [1, -1.12],
          [-1.2, -1.12],
          [-1.36, -1.02],
        ],
        front: [
          [-0.78, 0.34],
          [0.4, 0.34],
          [0.94, -0.5],
          [0.94, -0.8],
          [0.8, -1.12],
          [-0.78, -1.12],
        ],
      },
      coal,
    ),
    0.05,
  );
  const [instep, rest] = steps(mid, 0.06, through([0.2, 0.62, 0.78], [0, -0.06, 0.5])),
    [body, spur] = steps(rest!, 0.08, through([0, 0.5, 0.87], [0, -0.7, -0.42]));
  b.armor(
    "ankle",
    add(
      plated(facing(dye(instep!, all, plum), [0.1, 0.6, 0.78], 0.1, 0.045, 0.8, 0.2), 0.028),
      plated(facing(body!, [0.9, 0.3, 0], 0.1, 0.045, 0.7, 0.2), 0.03),
      plated(spur!, 0.03),
      core(mid, 0.1),
    ),
    { mat: coal, name: "midships" },
  );
  const bow = chamfered(
    carve(
      {
        top: [
          [-0.78, 1.96],
          [-0.56, 1.96],
          [0.44, 1.1],
          [0.98, 0.2],
          [0.98, 0.06],
          [-0.78, 0.06],
        ],
        side: [
          [0.06, 0.34],
          [0.4, 0.28],
          [1.8, -0.22],
          [1.96, -0.36],
          [1.8, -0.49],
          [0.06, -0.49],
        ],
        front: [
          [-0.78, 0.36],
          [0.4, 0.36],
          [0.98, -0.1],
          [0.98, -0.24],
          [0.84, -0.49],
          [-0.78, -0.49],
        ],
      },
      coal,
    ),
    0.045,
  );
  const [inner, outer] = steps(bow, 0.13, through([-1, 0, 0.14], [-0.2, 0, 0.6]));
  b.armor(
    "toe",
    add(
      ...[inner!, outer!].map((q) =>
        plated(facing(q, [0.1, 1, 0.3], 0.09, 0.04, 0.7, 0.14), 0.028),
      ),
      core(bow, 0.14),
    ),
    { mat: coal, name: "bow" },
  );
}
