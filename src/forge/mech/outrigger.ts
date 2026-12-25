import {
  all,
  along,
  burner,
  burners,
  core,
  facing,
  flat,
  inlay,
  lit,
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
  tag,
  through,
  toward,
  type Cage,
} from "#/forge/cage.ts";
import { tracer } from "#/forge/joinery.ts";
import { HARD, M, aim, bell, hand, piston } from "#/forge/kit.ts";
import { calfPlates, footArch, sternPlates } from "#/forge/limbs.ts";
import { add, around, box, cyl, move, paint, sym, type Solid } from "#/forge/sdf.ts";
import { abdomen, hinge, skeleton } from "#/forge/skeleton.ts";
import { step, turnZ } from "#/forge/turnery.ts";
import { sub, unit, type V3 } from "#/vec.ts";

const { main: teal, second: coal, accent: coral, eye, steel, gun, dark, extra: salt } = M;

export const OUTRIGGER = {
  ...HARD,
  [teal]: { color: 0x0f8f8b, rough: 0.42, metal: 0 },
  [coal]: { color: 0x24272b, rough: 0.56, metal: 0.06 },
  [coral]: { color: 0xf0523a, rough: 0.4, metal: 0 },
  [salt]: { color: 0xdde3e1, rough: 0.46, metal: 0 },
  [eye]: { color: 0xff5a28, rough: 0.6, metal: 0, glow: 0.6 },
};

const SHAFT: V3 = [1.8, -3.6, -3.915];

export default function outrigger(): Blueprint {
  const b = new Blueprint("outrigger", 17.5, OUTRIGGER);
  b.joint("pelvis", "root", [0, 9.205, 0]);
  b.joint("waist", "pelvis", [0, 0.765, 0]);
  b.joint("chest", "waist", [0, 0.855, 0]);
  b.joint("neck", "chest", [0, 2.475, -0.045]);
  b.joint("head", "neck", [0, 0.36, 0.045]);
  b.pair("pauldron", "chest", [1.98, 1.98, 0]);
  b.pair("shoulder", "chest", [2.43, 1.755, 0]);
  b.chain("shoulder", {
    elbow: [0.108, -2.25, 0],
    wrist: [0, -2.25, 0],
    fingers: [-0.054, -0.792, 0],
    tips: [0, -0.612, 0],
  });
  b.pair("float", "elbow", [0.9, -1.08, 0]);
  b.chain("pelvis", {
    hip: [1.17, -0.315, 0],
    knee: [0, -4.026, -0.045],
    ankle: [0, -3.829, 0.045],
    toe: [0, -0.648, 0.945],
  });
  b.pair("skirtF", "pelvis", [0.558, 0.09, 0.855]);
  b.joint("skirtB", "pelvis", [0, 0.18, -0.9]);
  b.pair("boom", "chest", [0.288, 2.115, -1.89]);
  b.pair("tail", "chest", [0.648, -0.45, -1.755]);
  b.pair("screw", "tail", SHAFT);
  b.lone = new Set(["floatL", "floatR", "kneeL", "kneeR"]);
  skeleton(b, 0.94);
  floats(b);
  booms(b);
  tails(b);
  boosters(b);
  chest(b);
  helm(b);
  shoulders(b);
  arm(b);
  hips(b);
  thigh(b);
  shin(b);
  craft(b);
  foot(b);
  return b;
}

function craft(b: Blueprint): void {
  b.fold("float", [90, 0, 0], [0, 0, 2.61]);
  b.fold("boom", [-48.1, 11.7, -48.2]);
  b.fold("tail", [-76.8, -29.6, -20.3]);
  b.fold("pelvis", [90, 0, 0], [0, -3.375, -1.08]);
  b.fold("waist", [0, 0, 0], [0, -0.36, 0]);
  b.fold("chest", [0, 0, 0], [0, -0.36, 0]);
  b.fold("neck", [-90, 0, 0], [0, 0.36, 1.08]);
  b.fold("pauldron", [-50, 0, 0]);
  b.fold("shoulder", [90, 0, 90]);
  b.fold("elbow", [0, 0, 0]);
  b.fold("wrist", [0, 0, 90], [0, 0.27, 0]);
  b.fold("hip", [-90, 0, 0], [-0.36, 0, 0]);
  b.fold("knee", [90, 0, 0], [0, 1.89, 0]);
  b.fold("ankle", [-35, 172, 0], [0, 0.09, 0.558]);
  b.fold("fingers", [0, 0, 20]);
  b.fold("tips", [0, 0, 46]);
  b.fold("skirtF", [-90, 0, 0]);
}

const duo = (
  c: Cage,
  cut: Cut,
  gap: number,
  a: V3,
  z: V3,
  r: number,
  by = 0.26,
): [low: Cage, high: Cage, works: Solid] => {
  const [low, high] = cleave(c, cut, gap);
  return [low, high, add(core(c, by), piston(a, z, r, { k: 0.5, sleeve: gun, rod: steel }))];
};
const hulls = (
  c: Cage,
  [a, k, n, d]: Cut,
  gap = 0.16,
  line = 0.08,
): [low: Cage, high: Cage, lines: Solid] => {
  const l = Math.hypot(a, k, n),
    at = (s: number, by: number, way = 1): Cut => [
      (a / l) * s * way,
      (k / l) * s * way,
      (n / l) * s * way,
      ((d / l) * s - by) * way,
    ];
  const side = (s: number): Cage => shave(c, at(s, gap / 2 + line)),
    rail = (s: number): Solid =>
      plated(dye(shave(shave(c, at(s, gap / 2)), at(s, gap / 2 + line, -1)), all, salt), 0.012);
  return [side(1), side(-1), add(rail(1), rail(-1), core(c, 0.1))];
};

function hips(b: Blueprint): void {
  const block = chamfered(
    carve(
      {
        front: twin([
          [0.62, 0.46],
          [0.8, 0.1],
          [0.6, -0.6],
          [0.3, -1],
        ]),
        side: [
          [-0.6, 0.46],
          [0.6, 0.46],
          [0.78, 0.1],
          [0.6, -0.6],
          [0.3, -1],
          [-0.44, -1],
          [-0.72, -0.3],
        ],
      },
      coal,
    ),
    0.05,
  );
  const prow = chamfered(
    carve(
      {
        front: twin([
          [0.3, 0.42],
          [0.42, -0.1],
          [0.3, -0.9],
          [0.14, -1.3],
        ]),
        side: [
          [0.4, 0.42],
          [0.86, 0.42],
          [1.16, -0.1],
          [0.8, -1.3],
          [0.4, -1.3],
        ],
      },
      coal,
    ),
    0.035,
  );
  b.armor(
    "pelvis",
    add(
      plated(block, 0.028),
      ...cleave(prow, [1, 0, 0, 0], 0.12).map((q) =>
        plated(facing(q, [0, 0.2, 1], 0.06, 0.035, 0.7, 0.1), 0.02),
      ),
      core(prow, 0.09),
    ),
    { mat: coal, name: "block" },
  );
  abdomen(
    b,
    chamfered(
      carve(
        {
          front: twin([
            [0.66, 0.82],
            [0.84, 0.36],
            [0.66, -0.1],
          ]),
          side: [
            [-0.5, 0.82],
            [0.54, 0.82],
            [0.8, 0.36],
            [0.64, -0.1],
            [-0.5, -0.1],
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
            [-0.14, 0.36],
            [0.78, 0.36],
            [0.98, -0.3],
            [0.76, -1.5],
            [0.46, -2],
            [0.02, -2],
            [-0.2, -1],
          ],
          side: [
            [-0.1, 0.36],
            [0.2, 0.36],
            [0.56, -0.4],
            [0.4, -2],
            [0.1, -2],
            [-0.1, -0.5],
          ],
        },
        teal,
      ),
      0.045,
    ),
    [plate, hem] = steps(front, 0.055, flat(-1.3, 0.7, 0.4));
  b.armor(
    "skirtF",
    add(
      plated(facing(plate!, [0.2, 0, 1], 0.12, 0.045, 0.8, 0.2), 0.026),
      plated(dye(hem!, all, coal), 0.026),
      core(front, 0.08),
    ),
    { mat: teal, name: "front plate" },
  );
  hinge(b, "skirtF", 0.36, 0, 0.1);
  const stern = chamfered(
    carve(
      {
        front: twin([
          [0.5, 0.24],
          [0.84, -0.3],
          [0.66, -1.6],
          [0.36, -2.1],
        ]),
        side: [
          [0.12, 0.24],
          [-0.14, 0.24],
          [-0.6, -0.6],
          [-0.46, -2.1],
          [-0.16, -2.1],
          [0.1, -0.6],
        ],
      },
      coal,
    ),
    0.045,
  );
  sternPlates(b, stern, 0.16, coal);
}

function chest(b: Blueprint): void {
  const trunk = chamfered(
    carve(
      {
        front: twin([
          [0.6, 2.5],
          [1.5, 2.3],
          [1.62, 1.5],
          [1.24, 0.3],
          [0.7, -0.3],
        ]),
        side: [
          [-1.1, 2.4],
          [0.5, 2.5],
          [1, 1.8],
          [1, 0.7],
          [0.5, -0.3],
          [-0.7, -0.3],
          [-1.2, 0.6],
          [-1.3, 1.7],
        ],
      },
      coal,
    ),
    0.05,
  );
  b.armor("chest", add(plated(trunk, 0.03), sym(vent([0.3, 0.46, 5, gun], trunk, [1, -0.3, 0]))), {
    mat: coal,
    name: "trunk",
  });
  const bow = chamfered(
    carve(
      {
        front: [
          [0.24, 2.62],
          [1.2, 2.5],
          [1.78, 1.86],
          [1.62, 0.9],
          [0.8, -0.42],
          [0.24, -0.56],
        ],
        side: [
          [0.1, 2.62],
          [0.86, 2.62],
          [1.9, 1.74],
          [2.12, 1.1],
          [1.1, -0.56],
          [0.1, -0.56],
        ],
        top: [
          [0.24, 0],
          [0.24, 2.12],
          [0.5, 2.12],
          [1.24, 1.5],
          [1.78, 0.7],
          [1.78, 0],
        ],
      },
      teal,
      [0.9, 1.1, 0.9],
    ),
    0.045,
  );
  const inner = through([1, 0, 0], [0.33, 0, 0]),
    [liner, slab] = cleave(bow, inner, 0),
    [over, hem] = steps(slab, 0.055, flat(0.36, -0.75, 0.8));
  b.armor(
    "chest",
    sym(
      add(
        plated(
          facing(
            facing(over!, [0.6, 0.1, 0.8], 0.13, 0.05, 0.75, 0.3),
            [0.3, 0.75, 0.6],
            0.11,
            0.045,
            0.75,
            0.2,
          ),
          0.028,
        ),
        plated(dye(hem!, all, coal), 0.026),
        vent([0.3, 0.2, 3, gun], hem!, [0.3, -0.2, 1], 0, 0),
        plated(dye(liner, all, salt), 0.014),
        core(bow, 0.1),
      ),
    ),
    { mat: teal, name: "twin bows" },
  );
  const breech = chamfered(
    carve(
      {
        front: twin([
          [0.16, 2.1],
          [0.2, 1.6],
          [0.2, 0.4],
          [0.14, 0],
        ]),
        side: [
          [0.4, 2.1],
          [1, 2.1],
          [1.78, 1.4],
          [1.78, 0.6],
          [1.1, 0],
          [0.4, 0],
        ],
      },
      gun,
    ),
    0.03,
  );
  b.armor(
    "chest",
    add(
      plated(breech, 0.02),
      lit([0.06, 0.26], breech, [0, 0, 1]),
      move(
        plated(
          chamfered(
            rod(
              [
                [2.2, 0.86],
                [2.46, 0.86],
                [2.78, 0.68],
              ],
              coal,
            ),
            0.03,
          ),
          0.02,
        ),
        0,
        0,
        -0.06,
      ),
    ),
    { mat: gun, name: "breast cannon" },
  );
  b.muzzles.chest = { bone: "chest", at: [0, 0.99, 2.14] };
}

const DOWN: V3 = [0.2, -0.9, -0.39],
  ABAFT: V3 = [0.14, 0.42, -0.9];
function boosters(b: Blueprint): void {
  const spine = chamfered(
    carve(
      {
        front: twin([
          [0.66, 2.5],
          [0.9, 1.9],
          [0.74, 0.4],
          [0.5, -0.8],
        ]),
        side: [
          [-0.9, 2.5],
          [-1.5, 2.5],
          [-1.76, 1.8],
          [-1.64, 0.2],
          [-1.3, -0.8],
          [-0.7, -0.8],
        ],
      },
      coal,
    ),
    0.05,
  );
  b.armor(
    "chest",
    add(plated(spine, 0.028), vent([0.34, 0.5, 6, gun], spine, [0, 0, -1], 0, 0.1)),
    { mat: coal, name: "spine" },
  );
  const yoke = chamfered(
      carve(
        {
          front: twin([
            [0.64, 3.16],
            [1.02, 2.86],
            [1.08, 2.2],
            [0.86, 1.7],
          ]),
          side: [
            [-0.86, 2.3],
            [-1, 3],
            [-1.36, 3.16],
            [-2.2, 3.02],
            [-2.66, 2.3],
            [-2.3, 1.7],
            [-1, 1.7],
          ],
        },
        teal,
      ),
      0.05,
    ),
    [port, star, lines] = hulls(yoke, [1, 0, 0, 0], 0.5, 0.08);
  b.armor(
    "chest",
    add(
      ...[port, star].map((q) =>
        plated(
          facing(facing(q, [0, 1, -0.4], 0.09, 0.045, 0.8, 0.2), [0, 0, -1], 0.09, 0.045, 0.6, 0.2),
          0.028,
        ),
      ),
      lines,
    ),
    { mat: teal, name: "yoke" },
  );
  const engine = chamfered(
    carve(
      {
        front: [
          [0, -1.7],
          [0.36, -0.9],
          [0.62, 0.3],
          [0.6, 1.9],
          [0.42, 2.6],
          [-0.42, 2.6],
          [-0.6, 1.9],
          [-0.62, 0.3],
          [-0.36, -0.9],
        ],
        side: [
          [0.04, -1.7],
          [0.48, -0.6],
          [0.68, 0.6],
          [0.62, 1.9],
          [0.44, 2.6],
          [-0.3, 2.6],
          [-0.4, 0.4],
          [-0.1, -1.7],
        ],
      },
      teal,
    ),
    0.04,
  );
  const [aft, fore] = steps(engine, 0.06, flat(1.2, 0.5)),
    [left, right] = cleave(fore!, [1, 0, 0, 0], 0.16),
    at: V3 = [1.16, 1.24, -1.46];
  b.armor(
    "chest",
    sym(
      along(
        add(
          ...[left, right].map((q) => plated(facing(q, [0, 0, 1], 0.09, 0.04, 0.7, 0.14), 0.024)),
          plated(facing(dye(aft!, all, coal), [0, 0, 1], 0.09, 0.04, 0.8, 0.14), 0.024),
          core(engine, 0.14),
        ),
        DOWN,
        ABAFT,
        at,
      ),
    ),
    { mat: teal, name: "booster hulls" },
  );
  burners(b, "chest", step(at, unit(DOWN), 3.02), unit(DOWN), 0.38, "back", coral);
}

function helm(b: Blueprint): void {
  const prong = carve(
    {
      side: [
        [-1.7, 1.02],
        [-1.5, 1.2],
        [0.2, 1.16],
        [1.02, 0.72],
        [1.3, 0.4],
        [1.02, 0.3],
        [-1.2, 0.5],
      ],
      front: [
        [0.13, 1.2],
        [0.36, 1.18],
        [0.66, 0.74],
        [0.6, 0.3],
        [0.13, 0.3],
      ],
      top: [
        [0.13, 1.3],
        [0.24, 1.3],
        [0.66, 0.5],
        [0.66, -0.5],
        [0.34, -1.7],
        [0.13, -1.7],
      ],
    },
    teal,
    [0.35, 0.7, 0],
  );
  const [tail, crown] = cleave(
    chamfered(prong, 0.022),
    through([0, 0.34, 1], [0, 0.8, -0.66]),
    0.045,
  );
  b.armor(
    "head",
    sym(
      add(
        plated(facing(crown, [0.7, 0.7, 0], 0.07, 0.035, 0.7, 0.1), 0.018),
        plated(dye(tail, all, coal), 0.018),
      ),
    ),
    { mat: teal, h: 0.018, name: "twin crown" },
  );
  const skull = chamfered(
    carve(
      {
        front: twin([
          [0.42, 0.98],
          [0.58, 0.5],
          [0.56, 0],
          [0.34, -0.5],
        ]),
        side: [
          [-0.9, 0.98],
          [0.5, 0.94],
          [0.86, 0.4],
          [0.84, 0],
          [0.5, -0.5],
          [-0.5, -0.4],
          [-1, 0.2],
        ],
      },
      gun,
    ),
    0.03,
  );
  const cheek = chamfered(
    carve(
      {
        side: [
          [-0.86, 0.3],
          [0.5, 0.2],
          [0.96, -0.06],
          [0.72, -0.56],
          [0.1, -0.6],
          [-0.7, -0.16],
        ],
        front: [
          [0.2, 0.3],
          [0.68, 0.3],
          [0.72, 0],
          [0.42, -0.6],
          [0.2, -0.6],
        ],
        top: [
          [0.2, 1],
          [0.32, 1],
          [0.72, 0.3],
          [0.72, -0.5],
          [0.5, -0.9],
          [0.2, -0.9],
        ],
      },
      teal,
      [0.45, -0.1, 0],
    ),
    0.022,
  );
  const chin = carve(
    {
      front: twin([
        [0.24, 0.06],
        [0.28, -0.2],
        [0.16, -0.62],
      ]),
      side: [
        [0.4, 0.06],
        [0.96, 0.06],
        [1.12, -0.24],
        [0.94, -0.62],
        [0.4, -0.5],
      ],
    },
    coal,
  );
  b.armor("head", add(sym(plated(cheek, 0.018)), plated(chin, 0.02)), {
    mat: teal,
    h: 0.018,
    name: "jaw",
  });
  const beam = (y: number, w: number, z: number): Solid =>
    plated(
      carve(
        {
          front: twin([
            [w, y + 0.022],
            [w - 0.03, y - 0.022],
          ]),
          side: [
            [0.3, y + 0.022],
            [z, y + 0.022],
            [z, y - 0.022],
            [0.3, y - 0.022],
          ],
          top: twin([
            [0.16, z],
            [0.5, z - 0.3],
            [0.5, 0.3],
          ]),
        },
        eye,
      ),
      0,
    );
  b.frame("head", add(plated(skull, 0.02), beam(0.25, 0.46, 0.885), beam(0.15, 0.38, 0.88)), {
    h: 0.014,
    name: "face",
  });
}

function shoulders(b: Blueprint): void {
  const deck = chamfered(
    carve(
      {
        front: [
          [-0.34, 0.3],
          [-0.1, 0.62],
          [1.2, 0.62],
          [1.56, 0.2],
          [1.6, -0.2],
          [-0.3, -0.2],
        ],
        side: [
          [-1.1, 0.62],
          [1, 0.62],
          [1.66, 0.1],
          [1.5, -0.2],
          [-1.2, -0.2],
          [-1.36, 0.14],
        ],
      },
      coal,
    ),
    0.05,
  );
  const flank = chamfered(
      carve(
        {
          front: [
            [0.96, 0.4],
            [1.44, 0.4],
            [1.62, -0.3],
            [1.5, -1],
            [1.3, -1.56],
            [1.12, -1.56],
            [0.96, -0.9],
          ],
          side: [
            [-1, 0.4],
            [1.04, 0.4],
            [1.36, -0.3],
            [1, -1],
            [0.2, -1.56],
            [-0.4, -1.56],
            [-1.04, -0.8],
            [-1.2, -0.1],
          ],
        },
        teal,
        [1.24, -0.6, 0],
      ),
      0.045,
    ),
    [upper, hem] = steps(flank, 0.055, through([0, 1, 0.45], [0, -1.05, 0]));
  b.armor(
    "pauldron",
    add(
      plated(facing(deck, [0, 0.1, 1], 0.08, 0.04, 0.8, 0.14), 0.028),
      plated(facing(upper!, [1, -0.2, 0], 0.13, 0.05, 0.8, 0.3), 0.028),
      plated(dye(hem!, all, coal), 0.026),
      core(flank, 0.1),
    ),
    { mat: teal, name: "shoulder" },
  );
  const tube = (x: number): Solid => {
    const box8 = chamfered(
        carve(
          {
            front: [
              [x - 0.4, 0.56],
              [x + 0.4, 0.56],
              [x + 0.4, 1.2],
              [x + 0.24, 1.42],
              [x - 0.24, 1.42],
              [x - 0.4, 1.2],
            ],
            side: [
              [-1.3, 0.56],
              [1.36, 0.56],
              [1.5, 0.86],
              [1.2, 1.42],
              [-0.9, 1.42],
              [-1.42, 1.1],
            ],
          },
          teal,
          [x, 1, 0],
        ),
        0.035,
      ),
      [stern, bow] = steps(box8, 0.05, through([0, 0.3, -1], [0, 1, -0.6]));
    return add(
      plated(
        facing(
          dent(bow!, toward([0, 0.45, 1], 0.6, 0.3), { w: 0.1, deep: 0.34, ink: dark, wall: dark }),
          [0, 1, 0],
          0.09,
          0.04,
          0.9,
          0.3,
        ),
        0.022,
      ),
      plated(facing(dye(stern!, all, coal), [0, 0.2, -1], 0.08, 0.05, 0.6, 0.2), 0.022),
      core(box8, 0.18),
      move(
        aim(
          add(
            plated(
              rod(
                [
                  [-0.3, 0.27],
                  [0, 0.27],
                  [0.03, 0.24],
                ],
                gun,
              ),
              0.01,
            ),
            plated(
              rod(
                [
                  [0, 0.22],
                  [0.045, 0.2],
                ],
                coral,
              ),
              0,
            ),
            plated(
              rod(
                [
                  [0, 0.17],
                  [0.055, 0.17],
                ],
                dark,
              ),
              0,
            ),
          ),
          [0, 0.45, 0.9],
          [0, 0, 0],
        ),
        x,
        0.96,
        1.16,
      ),
    );
  };
  b.armor("pauldron", add(tube(0.24), tube(1.12)), { mat: teal, name: "twin launchers" });
  b.muzzles.tubeL = { bone: "pauldronL", at: [0.68, 1, 1.5] };
  b.muzzles.tubeR = { bone: "pauldronR", at: [-0.68, 1, 1.5] };
}

function arm(b: Blueprint): void {
  const upper = chamfered(
    carve(
      {
        front: [
          [-0.36, -0.5],
          [0.48, -0.5],
          [0.56, -1.05],
          [0.4, -1.76],
          [-0.3, -1.76],
          [-0.42, -1.05],
        ],
        side: twin([
          [0.42, -0.5],
          [0.52, -1.05],
          [0.38, -1.76],
        ]),
      },
      coal,
    ),
    0.045,
  );
  b.armor("shoulder", plated(facing(upper, [0, 0, 1], 0.1), 0.026), {
    mat: coal,
    name: "upper arm",
  });
  const fore = chamfered(
      carve(
        {
          front: [
            [-0.42, -0.28],
            [0.34, -0.28],
            [0.44, -0.9],
            [0.34, -1.96],
            [-0.3, -1.96],
            [-0.5, -0.9],
          ],
          side: twin([
            [0.44, -0.28],
            [0.58, -0.9],
            [0.42, -1.96],
          ]),
        },
        teal,
      ),
      0.04,
    ),
    [hem, plate] = cleave(fore, through([1, 0, 0], [0.04, 0, 0]), 0.09);
  b.armor(
    "elbow",
    add(
      plated(facing(hem, [-1, 0, 0], 0.1, 0.04, 0.8, 0.2), 0.024),
      plated(dye(plate, all, coal), 0.024),
      core(fore, 0.08),
      move(paint(cyl(0.36, 0.2, 0.86, "x", 0.02), gun), 0, -1.08, 0),
    ),
    { mat: teal, name: "forearm" },
  );
  hand(b, { k: 0.889, back: coal, knuckle: steel });
}

const OUT = 0.54,
  out = (s: Solid): Solid => move(s, OUT, 0, 0);
function floats(b: Blueprint): void {
  const hull = chamfered(
    carve(
      {
        front: [
          [-0.08, 3.4],
          [0.9, 3.7],
          [1.56, 2.3],
          [1.8, 0.3],
          [1.7, -1.9],
          [1.3, -3.7],
          [0.1, -3.7],
          [-0.1, -1.8],
        ],
        side: twin([
          [0.5, 3.7],
          [0.92, 2.4],
          [1.1, 0.3],
          [1.02, -1.9],
          [0.8, -3.7],
        ]),
        top: [
          [-0.1, 0.55],
          [0.36, 1.1],
          [1.04, 0.92],
          [1.8, 0.34],
          [1.8, -0.34],
          [1.04, -0.92],
          [0.36, -1.1],
          [-0.1, -0.55],
        ],
      },
      teal,
      [0.7, 0, 0],
    ),
    0.045,
  );
  const [deck, body] = cleave(hull, through([1, 0, 0], [0.24, 0, 0]), 0.06),
    [port, star, lines] = hulls(body, [0, 0, 1, 0], 0.32, 0.08);
  const cut = (q: Cage, s: number): Solid[] => {
    const [stern, waist, bow] = steps(q, 0.06, flat(1.9, -0.7, 0.8), flat(-2.3, -0.7, 0.8)),
      aft = facing(dye(stern!, all, coal), [0.4, 0, s], 0.1, 0.045, 0.8, 0.2);
    return [
      plated(aft, 0.026),
      plated(facing(waist!, [0.5, 0, s], 0.12, 0.05, 0.96, 0.4), 0.028),
      plated(bow!, 0.026),
      vent([0.24, 0.4, 5, gun], aft, [0.4, 0, s], 0, 0.1),
    ];
  };
  b.armor(
    "float",
    out(
      add(
        ...cut(port, -1),
        ...cut(star, 1),
        lines,
        inlay(hull, flat(-2.33, -0.7, 0.8), coral, 0.035, 0.05),
        plated(dye(facing(deck, [-1, 0, 0], 0.14, 0.05, 0.8, 0.3), all, coal), 0.026),
        core(hull, 0.12),
      ),
    ),
    {
      mat: teal,
      name: "hull",
      marks: [port, star]
        .map((q) => tag(q, [0.3, 0, q === port ? -1 : 1], "num/w/15", 0.8, 0, 0))
        .map((m) => ({ ...m, at: [m.at[0] + OUT, m.at[1], m.at[2]] as V3, up: [1, 0, 0] as V3 })),
    },
  );
  const prong = (s: number): Solid => {
    const c = chamfered(
      carve(
        {
          front: [
            [0.2, -3.76],
            [1.28, -3.76],
            [1.16, -5.4],
            [0.74, -7.2],
            [0.44, -7.2],
            [0.2, -6],
          ],
          side: [
            [0.36 * s, -3.76],
            [0.8 * s, -3.76],
            [0.76 * s, -5.4],
            [0.5 * s, -7.2],
            [0.36 * s, -7.2],
          ],
        },
        teal,
        [0.6, -5, 0.5 * s],
      ),
      0.03,
    );
    const [far, near] = cleave(c, [0, 0, -s, -0.44], 0),
      [root, tip] = steps(far, 0.05, flat(-5.9, -0.6, 0.7));
    return add(
      plated(facing(root!, [0.4, 0, s], 0.09, 0.04, 0.75, 0.2), 0.022),
      plated(dye(tip!, all, coal), 0.018),
      plated(dye(near, all, salt), 0.012),
    );
  };
  b.armor("float", out(add(prong(1), prong(-1))), { mat: teal, name: "prongs" });
  b.armor(
    "float",
    move(
      add(
        plated(
          rod(
            [
              [-3, 0.29],
              [-6.6, 0.25],
            ],
            gun,
          ),
          0.02,
        ),
        ...[-4, -4.7, -5.4].map((y) =>
          plated(
            rod(
              [
                [y, 0.35],
                [y - 0.28, 0.35],
              ],
              coal,
            ),
            0.02,
          ),
        ),
        plated(
          rod(
            [
              [-6.3, 0.35],
              [-7.1, 0.35],
            ],
            coal,
          ),
          0.024,
        ),
        plated(
          rod(
            [
              [-6.2, 0.36],
              [-6.3, 0.36],
            ],
            coral,
          ),
          0,
        ),
        plated(
          rod(
            [
              [-7.08, 0.24],
              [-7.11, 0.24],
            ],
            dark,
          ),
          0,
        ),
      ),
      0.56 + OUT,
      0,
      0,
    ),
    { mat: gun, name: "rail gun" },
  );
  const fin = (s: number): Solid =>
    plated(
      carve(
        {
          front: [
            [0.6, 2.5],
            [1.44, 2.3],
            [2.3, 4.1],
            [2.16, 4.6],
            [0.7, 4.2],
          ],
          side: [
            [0.62 * s, 2.3],
            [0.84 * s, 2.3],
            [0.8 * s, 4.6],
            [0.66 * s, 4.6],
          ],
        },
        coal,
        [1.2, 3.4, 0.73 * s],
      ),
      0.022,
    );
  b.armor("float", out(add(fin(1), fin(-1))), { mat: coal, name: "stern fins" });
  const strut = (y: number): Solid =>
    plated(
      chamfered(
        carve(
          {
            front: [
              [-0.34, y - 0.14],
              [0.62, y - 0.24],
              [0.62, y + 0.24],
              [-0.34, y + 0.14],
            ],
            side: twin([
              [0.24, y - 0.3],
              [0.24, y + 0.3],
            ]),
          },
          coal,
          [0.1, y, 0],
        ),
        0.03,
      ),
      0.018,
    );
  b.frame(
    "float",
    add(
      out(aim(bell(0.36, 0.5, { petals: 8, hoops: 1, lip: coral }), [0, -1, 0], [0.46, 3.6, 0])),
      paint(cyl(0.4, -0.3, 0.5, "x", 0.03), gun),
      strut(0.62),
      strut(-0.62),
    ),
    { name: "stern jet" },
  );
  b.nozzle("float", [0.46 + OUT, 4.1, 0], [0, 1, 0], 0.32, "back", true);
  b.muzzles.gunL = { bone: "floatL", at: [0.56 + OUT, -7.2, 0] };
  b.muzzles.gunR = { bone: "floatR", at: [-0.56 - OUT, -7.2, 0] };
}

const ELBOW: V3 = [2.9, 1.7, -0.6],
  TIP: V3 = [6.9, 1, 1.2];
function booms(b: Blueprint): void {
  const l = Math.hypot(...ELBOW),
    spar = chamfered(
      carve(
        {
          front: twin([
            [0.5, 0.86],
            [0.58, 1.3],
            [0.4, l],
          ]),
          side: twin([
            [0.26, 0.86],
            [0.32, 1.3],
            [0.22, l],
          ]),
        },
        teal,
        [0, 2, 0],
      ),
      0.035,
    ),
    [low, high] = cleave(spar, [1, 0, 0, 0], 0.32),
    beam = (q: Cage): Solid[] =>
      steps(q, 0.05, flat(l * 0.7, 0.5)).map((c, i) =>
        plated(i ? facing(c, [0, 0, 1], 0.07, 0.035, 0.8, 0.12) : dye(c, all, coal), 0.022),
      );
  b.armor("boom", along(add(...beam(low), ...beam(high)), ELBOW, [0, 0.33, -0.94], [0, 0, 0]), {
    mat: teal,
    name: "twin beams",
  });
  b.frame(
    "boom",
    add(
      along(
        add(
          piston([0, 0.8, 0], [0, l - 0.3, 0], 0.13, { k: 0.5, sleeve: gun, rod: steel }),
          plated(
            chamfered(
              carve(
                {
                  front: twin([
                    [0.36, -0.2],
                    [0.44, 0.92],
                  ]),
                  side: twin([
                    [0.24, -0.2],
                    [0.27, 0.92],
                  ]),
                },
                coal,
              ),
              0.035,
            ),
            0.022,
          ),
        ),
        ELBOW,
        [0, 0.33, -0.94],
        [0, 0, 0],
      ),
      paint(cyl(0.44, -0.4, 0.4, "z", 0.03), gun),
      move(
        add(
          turnZ(
            plated(
              rod(
                [
                  [-0.42, 0.56],
                  [0.42, 0.56],
                ],
                coal,
              ),
              0.035,
            ),
          ),
          turnZ(
            plated(
              rod(
                [
                  [-0.47, 0.34],
                  [0.47, 0.34],
                ],
                gun,
                8,
              ),
              0.02,
            ),
          ),
          turnZ(
            plated(
              rod(
                [
                  [-0.51, 0.14],
                  [0.51, 0.14],
                ],
                coral,
                6,
              ),
              0.02,
            ),
          ),
        ),
        ...ELBOW,
      ),
    ),
    { name: "boom hubs" },
  );
  const way = sub(TIP, ELBOW),
    r = Math.hypot(...way),
    blade = chamfered(
      carve(
        {
          front: [
            [-0.5, 0],
            [0.46, 0],
            [0.74, 0.9],
            [0.62, 2.4],
            [0.2, r],
            [-0.1, r],
            [-0.62, 2.3],
            [-0.72, 0.9],
          ],
          side: twin([
            [0.16, 0],
            [0.24, 0.9],
            [0.18, 2.4],
            [0.05, r],
          ]),
        },
        teal,
      ),
      0.025,
    ),
    [edge, back] = cleave(blade, through([1, 0.06, 0], [-0.2, 0, 0]), 0.055),
    [tip, root] = steps(back, 0.05, flat(r * 0.6, 0.6));
  b.armor(
    "boom",
    along(
      add(
        plated(dye(edge, all, steel), 0.012),
        plated(facing(root!, [0, 0, 1], 0.09, 0.04, 0.8, 0.2), 0.02),
        plated(dye(tip!, all, coal), 0.018),
        inlay(back, flat(r * 0.6 - 0.02, 0.6), coral, 0.03, 0.05),
      ),
      way,
      [0, 0.4, -0.92],
      ELBOW,
    ),
    { mat: steel, h: 0.02, name: "beam blade" },
  );
  b.muzzles.blade = { bone: "boomR", at: [-TIP[0], TIP[1], TIP[2]] };
}

function tails(b: Blueprint): void {
  const way = unit(SHAFT),
    l = Math.hypot(...SHAFT),
    face: V3 = [0, 0.74, -0.68],
    lay = (s: Solid): Solid => along(s, way, face, [0, 0, 0]);
  const pod = chamfered(
      carve(
        {
          front: twin([
            [0.2, 0.5],
            [0.52, 1.8],
            [0.74, 3.4],
            [0.7, 4.7],
          ]),
          side: [
            [-0.16, 0.5],
            [0.24, 0.5],
            [0.62, 1.8],
            [0.76, 3.2],
            [0.7, 4.7],
            [-0.66, 4.7],
            [-0.7, 3.4],
            [-0.52, 1.8],
          ],
          top: [
            [-0.74, 0.3],
            [-0.44, 0.76],
            [0.44, 0.76],
            [0.74, 0.3],
            [0.74, -0.3],
            [0.44, -0.7],
            [-0.44, -0.7],
            [-0.74, -0.3],
          ],
        },
        teal,
      ),
      0.04,
    ),
    [port, star, lines] = hulls(pod, [1, 0, 0, 0], 0.26, 0.07);
  const shell = (q: Cage, s: number): Solid[] =>
    steps(q, 0.05, flat(3.5, 0.5 * s)).map((c, i) =>
      plated(facing(i ? c : dye(c, all, coal), [s * 0.6, 0, 1], 0.1, 0.04, 0.8, 0.2), 0.024),
    );
  b.armor("tail", lay(add(...shell(port, -1), ...shell(star, 1), lines)), {
    mat: teal,
    name: "engine pod",
  });
  const stave = chamfered(
    carve(
      {
        front: [
          [-0.4, -0.8],
          [0.4, -0.8],
          [0.44, 0],
          [0.38, 0.5],
          [-0.38, 0.5],
          [-0.44, 0],
        ],
        side: [
          [0.6, -0.8],
          [0.72, -0.8],
          [0.84, -0.1],
          [0.74, 0.5],
          [0.62, 0.5],
        ],
      },
      coal,
      [0, 0, 0.7],
    ),
    0.02,
  );
  b.armor(
    "tail",
    lay(
      move(
        around(add(plated(stave, 0.016), inlay(stave, flat(0.44), coral, -0.012, 0.07)), "y", 8),
        0,
        l,
        0,
      ),
    ),
    { mat: coal, name: "duct" },
  );
  b.frame(
    "tail",
    add(
      paint(cyl(0.34, -0.34, 0.34, "x", 0.03), gun),
      lay(
        move(
          add(
            around(move(paint(box(0.05, 0.12, 0.34, 0.01), gun), 0, -0.4, 0.42), "y", 4),
            plated(
              rod(
                [
                  [-0.9, 0.3],
                  [-0.14, 0.24],
                ],
                gun,
              ),
              0.014,
            ),
          ),
          0,
          l,
          0,
        ),
      ),
    ),
    { name: "hub" },
  );
  const leaf = plated(
    carve(
      {
        front: [
          [-0.05, 0.1],
          [0.16, 0.1],
          [0.24, 0.58],
          [-0.2, 0.58],
        ],
        side: [
          [-0.03, 0.1],
          [0.04, 0.1],
          [0.02, 0.58],
          [-0.02, 0.58],
        ],
      },
      steel,
      [0, 0.3, 0],
    ),
    0.008,
  );
  b.armor(
    "screw",
    lay(
      add(
        around(along(leaf, [0, 0, 1], [0, 0.8, 0], [0, 0, 0]), "y", 5),
        plated(
          rod(
            [
              [-0.1, 0.2],
              [0.1, 0.18],
              [0.36, 0.04],
            ],
            coral,
            6,
          ),
          0.012,
        ),
      ),
    ),
    { mat: steel, h: 0.018, name: "screw" },
  );
  const mouth = [0, 1, 2].map((k) => way[k]! * (l + 0.5)) as unknown as V3;
  b.nozzle("tail", mouth, way, 0.5, "back");
  b.nozzle("tail", mouth, way, 0.5, "back", true);
}

function thigh(b: Blueprint): void {
  const blank = chamfered(
    carve(
      {
        top: [
          [-0.6, 0.34],
          [-0.34, 0.86],
          [0.36, 1],
          [0.86, 0.6],
          [1.04, 0],
          [0.7, -0.84],
          [-0.5, -0.84],
          [-0.66, -0.3],
        ],
        side: [
          [-0.6, -0.3],
          [0.6, -0.3],
          [1, -1],
          [0.92, -2.4],
          [0.6, -3.4],
          [-0.5, -3.4],
          [-0.86, -2.2],
          [-0.86, -1],
        ],
        front: [
          [-0.5, -0.3],
          [0.66, -0.3],
          [1.04, -1.1],
          [0.96, -2.5],
          [0.7, -3.4],
          [-0.46, -3.4],
          [-0.64, -2.4],
          [-0.66, -1.1],
        ],
      },
      teal,
    ),
    0.05,
  );
  const [inner, outer, works] = duo(
      blank,
      [1, 0, 0, 0.12],
      0.2,
      [0.12, -0.7, 0.62],
      [0.12, -3, 0.52],
      0.09,
    ),
    [plate, hem] = steps(outer, 0.055, flat(-2.4, 0.7, 0.5));
  b.armor(
    "hip",
    add(
      plated(facing(plate!, [1, 0, 0.3], 0.14, 0.05, 0.75, 0.3), 0.028),
      plated(dye(hem!, all, coal), 0.028),
      plated(facing(dye(inner, all, coal), [-0.4, 0, 0.9], 0.1, 0.045, 0.75, 0.3), 0.028),
      works,
    ),
    { mat: teal, name: "thigh" },
  );
}

function shin(b: Blueprint): void {
  const guard = shave(
    chamfered(
      carve(
        {
          front: [
            [-0.46, 0.74],
            [0.54, 0.74],
            [0.98, 0],
            [1.08, -1.2],
            [0.94, -2.7],
            [0.6, -3.4],
            [-0.48, -3.4],
            [-0.76, -2.7],
            [-0.88, -1.2],
            [-0.78, 0],
          ],
          side: [
            [0.3, 0.74],
            [0.7, 0.74],
            [1.2, -0.1],
            [1.26, -1.1],
            [0.98, -2.7],
            [0.6, -3.4],
            [-0.1, -3.4],
            [-0.1, -0.6],
          ],
          top: [
            [-0.88, -0.1],
            [-0.88, 0.46],
            [-0.42, 1.26],
            [0.5, 1.26],
            [1.08, 0.46],
            [1.08, -0.1],
          ],
        },
        teal,
      ),
      0.05,
    ),
    [0, 0, -1, -0.02],
  );
  const slant = (s: number): Cut => flat(-1.9, 0.9 * s, 0.9 * s),
    [left, right, works] = duo(
      shave(guard, [0, 1, 0, -0.42]),
      [1, 0, 0, 0.05],
      0.26,
      [0.05, -0.62, 0.9],
      [0.05, -3.1, 0.52],
      0.1,
    ),
    [capL, capR] = cleave(guard, [1, 0, 0, 0.05], 0.26).map((q) =>
      shave(shave(q, [0, -1, 0, 0.36]), [0, 0, -1, -0.38]),
    );
  const half = (q: Cage, s: number): Solid[] => {
    const [plate, hem] = steps(q, 0.07, slant(s));
    return [
      plated(facing(plate!, [s, 0, 0.6], 0.13, 0.05, 0.7, 0.3), 0.028),
      plated(facing(dye(hem!, all, coal), [s, 0, 0.6], 0.1, 0.045, 0.7, 0.2), 0.026),
      inlay(q, slant(s), coral, 0.03, 0.045),
    ];
  };
  b.armor(
    "knee",
    add(
      ...half(left, -1),
      ...half(right, 1),
      ...[capL, capR].map((q) => plated(q!, 0.026)),
      works,
      core(shave(guard, [0, 0, -1, -0.38]), 0.2),
    ),
    { mat: teal, name: "twin greave" },
  );
  const calf = chamfered(
    carve(
      {
        top: [
          [-0.72, -0.08],
          [0.92, -0.08],
          [0.86, -0.56],
          [0.44, -1.06],
          [-0.36, -1.06],
          [-0.66, -0.56],
        ],
        side: [
          [-0.56, -0.4],
          [-0.08, -0.5],
          [-0.08, -3.2],
          [-0.42, -3.3],
          [-0.96, -2.2],
          [-1.06, -1.2],
        ],
        front: [
          [-0.5, -0.4],
          [0.64, -0.4],
          [0.94, -1.2],
          [0.76, -2.5],
          [0.4, -3.3],
          [-0.34, -3.3],
          [-0.58, -2.5],
          [-0.74, -1.2],
        ],
      },
      coal,
    ),
    0.05,
  );
  calfPlates(b, calf, coal);
  b.armor(
    "knee",
    plated(
      facing(
        chamfered(
          carve(
            {
              front: twin([
                [0.3, -1.2],
                [0.48, -1.7],
                [0.42, -2.6],
              ]),
              side: [
                [-0.6, -1.2],
                [-1.1, -1.26],
                [-1.36, -1.8],
                [-1.26, -2.6],
                [-0.6, -2.7],
              ],
            },
            teal,
          ),
          0.035,
        ),
        [0, 0.3, -1],
        0.08,
        0.04,
        0.7,
        0.14,
      ),
      0.024,
    ),
    { mat: teal, name: "calf jet" },
  );
  burner(b, "knee", [0.044, -3, -1.28], [0, -0.741, -0.671], 0.32, "leg", coral);
}

function foot(b: Blueprint): void {
  const arch = footArch(0.4, 0.58, coal),
    [near, far] = cleave(arch, [1, 0, 0, 0], 0.18);
  const heel = (s: number): Solid =>
    plated(
      facing(
        chamfered(
          carve(
            {
              side: [
                [0.7, -0.5],
                [-0.9, -0.5],
                [-1.5, -0.66],
                [-1.72, -0.88],
                [-1.6, -1.02],
                [0.7, -1.02],
              ],
              top: [
                [0.16 * s, 0.7],
                [0.8 * s, 0.7],
                [0.84 * s, -0.6],
                [0.6 * s, -1.72],
                [0.32 * s, -1.72],
                [0.16 * s, -1],
              ],
            },
            coal,
            [0.48 * s, -0.8, -0.6],
          ),
          0.03,
        ),
        [s, 0, 0],
        0.08,
        0.035,
        0.7,
        0.12,
      ),
      0.02,
    );
  b.armor(
    "ankle",
    add(...[near, far].map((q) => plated(q, 0.024)), core(arch, 0.12), heel(1), heel(-1)),
    { mat: coal, name: "arch" },
  );
  const runner = (s: number): Solid => {
    const c = chamfered(
        carve(
          {
            side: [
              [-0.5, 0.3],
              [0.4, 0.3],
              [1.5, 0.06],
              [1.98, -0.16],
              [1.84, -0.32],
              [1.5, -0.38],
              [-0.5, -0.38],
            ],
            top: [
              [0.14 * s, -0.5],
              [0.8 * s, -0.5],
              [0.86 * s, 0.7],
              [0.72 * s, 1.98],
              [0.36 * s, 1.98],
              [0.14 * s, 1],
            ],
          },
          teal,
          [0.5 * s, 0, 0.4],
        ),
        0.03,
      ),
      [over, sole] = steps(c, 0.045, flat(-0.1));
    return add(
      plated(facing(over!, [0, 1, 0.2], 0.09, 0.04, 0.7, 0.14), 0.022),
      plated(dye(sole!, all, coal), 0.02),
      core(c, 0.07),
    );
  };
  b.armor("toe", add(runner(1), runner(-1)), { mat: teal, name: "runners" });
}

const pairedSlug = (r: number, back: number, waist: number, nose: number): Solid => {
  const c = chamfered(
      rod(
        [
          [back, r * 0.62],
          [back + 0.34, r],
          [waist, r],
          [nose - 0.12, r * 0.34],
          [nose, r * 0.2],
        ],
        teal,
      ),
      0.03,
    ),
    cut = flat(waist - 0.1),
    [tip, body] = steps(c, 0.06, cut),
    [port, star, lines] = hulls(body!, [1, 0, 0, 0], r * 0.4, 0.08);
  return add(
    plated(dye(tip!, all, coal), 0.02),
    inlay(c, cut, coral, 0.02, 0.06),
    plated(port, 0.02),
    plated(star, 0.02),
    lines,
  );
};
export function caneShot(b: Blueprint): void {
  b.frame("cane", turnZ(add(pairedSlug(0.6, -1.7, 1, 2.4), tracer(0.15, -1.84))), {
    h: 0.03,
    name: "twin slug",
  });
}
export function dropMine(b: Blueprint): void {
  const shell = chamfered(
      rod(
        [
          [-1.2, 0.6],
          [-0.44, 1.44],
          [0.44, 1.44],
          [1.2, 0.6],
        ],
        teal,
      ),
      0.05,
    ),
    [upper, lower] = steps(shell, 0.3, flat(0));
  const horn = plated(
    chamfered(
      carve(
        {
          front: twin([
            [0.3, -0.26],
            [0.36, 0],
            [0.2, 0.3],
          ]),
          side: [
            [0.9, -0.3],
            [1.62, -0.18],
            [1.96, 0],
            [1.62, 0.2],
            [0.9, 0.34],
          ],
        },
        gun,
        [0, 0, 1.3],
      ),
      0.03,
    ),
    0.018,
  );
  b.frame(
    "trap",
    add(
      plated(facing(upper!, [0, 0.6, 1], 0.12, 0.05, 0.6, 0.3), 0.03),
      plated(facing(dye(lower!, all, coal), [0, -0.6, 1], 0.12, 0.05, 0.6, 0.3), 0.03),
      core(shell, 0.2, dark),
      plated(
        rod(
          [
            [-0.09, 1.34],
            [0.09, 1.34],
          ],
          coral,
        ),
        0,
      ),
      around(horn, "y", 4),
      plated(
        rod(
          [
            [1.1, 0.46],
            [1.36, 0.4],
          ],
          coal,
        ),
        0.03,
      ),
      plated(
        rod(
          [
            [1.3, 0.16],
            [1.46, 0.14],
          ],
          eye,
        ),
        0,
      ),
      plated(
        rod(
          [
            [-1.5, 0.3],
            [-1.1, 0.42],
          ],
          gun,
        ),
        0.02,
      ),
    ),
    { h: 0.03, name: "drop mine" },
  );
}
export function swimmer(b: Blueprint): void {
  const vane = plated(
    carve(
      {
        front: twin([
          [0.035, -1.46],
          [0.035, -0.7],
        ]),
        side: [
          [0.2, -1.46],
          [0.66, -1.46],
          [0.66, -1.16],
          [0.4, -0.7],
          [0.2, -0.7],
        ],
      },
      coal,
      [0, -1.1, 0.4],
    ),
    0.012,
  );
  b.frame(
    "torpedo",
    turnZ(
      add(
        pairedSlug(0.5, -1, 0.8, 1.6),
        plated(
          rod(
            [
              [-1.5, 0.1],
              [-0.96, 0.32],
            ],
            gun,
          ),
          0.012,
        ),
        around(vane, "y", 4),
        plated(
          rod(
            [
              [-1.52, 0.2],
              [-1.4, 0.24],
            ],
            coral,
          ),
          0,
        ),
      ),
    ),
    { h: 0.03, name: "short torpedo" },
  );
}
