import {
  all,
  burner,
  core,
  facing,
  facings,
  inset,
  lit,
  nuts,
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
  toward,
  type Cage,
} from "#/forge/cage.ts";
import { hexNut, tracer, wrapped } from "#/forge/joinery.ts";
import { HARD, M, aim, hand, hub, piston } from "#/forge/kit.ts";
import { flatRump, hamstring, skirtPin, upperArm } from "#/forge/limbs.ts";
import { add, around, box, cyl, flip, move, paint, sym, type Solid } from "#/forge/sdf.ts";
import { abdomen, flanks, hinge, skeleton } from "#/forge/skeleton.ts";
import { turnZ, turned } from "#/forge/turnery.ts";
import type { V2, V3 } from "#/vec.ts";

const {
  main,
  second: coal,
  accent: pale,
  frame,
  rubber,
  eye,
  trim,
  gun,
  heat,
  steel,
  iron,
  dark,
} = M;

export const BOLLARD = {
  ...HARD,
  [main]: { color: 0xd3921a, rough: 0.46, metal: 0 },
  [coal]: { color: 0x2c2f34, rough: 0.52, metal: 0.1 },
  [pale]: { color: 0xd8d8d4, rough: 0.5, metal: 0 },
  [eye]: { color: 0x46dcae, rough: 0.2, metal: 0, glow: 0.6 },
};

const slash = (z: number, y = 0): Cut => through([0, -0.5, 0.866], [0, y, z]);
const flare = (x: number, y = 0, k = 1): Cut => through([0.866, -0.5 * k, 0], [x, y, 0]);
const riven = (
  c: Cage,
  at: Cut,
  wide: number,
  dress: (q: Cage, i: number) => Cage,
  deep = 0.13,
): Solid => add(...steps(c, wide, at).map((q, i) => plated(dress(q, i), 0.028)), core(c, deep));

export default function bollard(): Blueprint {
  const b = new Blueprint("bollard", 16.2, BOLLARD);
  b.joint("pelvis", "root", [0, 7.938, 0]);
  b.joint("waist", "pelvis", [0, 0.684, 0]);
  b.joint("chest", "waist", [0, 0.77, 0]);
  b.joint("neck", "chest", [0, 2.309, 1.069]);
  b.joint("head", "neck", [0, 0.53, 0.086]);
  b.pair("pauldron", "chest", [2.736, 2.009, -0.043]);
  b.pair("shoulder", "chest", [3.506, 1.454, -0.043]);
  b.pair("elbow", "shoulder", [0.214, -1.967, 0]);
  b.pair("wrist", "elbow", [0, -2.266, 0.017]);
  b.pair("fingers", "wrist", [-0.067, -1, 0]);
  b.pair("tips", "fingers", [0, -0.778, 0]);
  b.pair("cannon", "chest", [3.078, 5.173, -1.283]);
  b.pair("pack", "chest", [1.154, 2.651, -2.009]);
  b.pair("hip", "pelvis", [1.582, -0.385, 0]);
  b.pair("knee", "hip", [0.128, -3.096, 0.043]);
  b.pair("gaiter", "knee", [0, 0, 0]);
  b.pair("ankle", "knee", [0.086, -3.217, -0.043]);
  b.pair("toe", "ankle", [0, -0.727, 1.154]);
  b.pair("skirtF", "pelvis", [0.855, 0.299, 1.146]);
  b.pair("skirtS", "pelvis", [1.838, 0.257, 0]);
  b.joint("skirtB", "pelvis", [0, 0.299, -1.069]);
  skeleton(b, 1.06);
  hips(b);
  skirts(b);
  chest(b);
  back(b);
  pods(b);
  cannon(b);
  helm(b);
  shoulders(b);
  arm(b);
  thigh(b);
  shin(b);
  foot(b);
  return b;
}

function skirts(b: Blueprint): void {
  const front = chamfered(
    carve(
      {
        front: [
          [-0.52, 0.2],
          [0.66, 0.2],
          [1.02, -0.36],
          [1.06, -1.3],
          [0.86, -1.66],
          [0.36, -1.66],
          [-0.34, -0.96],
        ],
        side: [
          [0, 0.2],
          [0.28, 0.16],
          [0.56, -0.46, 0.14],
          [0.36, -1.66],
          [0.04, -1.66],
          [-0.06, -0.5],
        ],
      },
      main,
      [0.34, 0, 0],
    ),
    0.05,
  );
  const [plate, tip] = steps(front, 0.05, through([-0.5, 0.866, 0], [0.5, -1.08, 0]));
  b.armor(
    "skirtF",
    add(
      plated(facings(plate!, [0.15, 0, 1], 0.1, 0.045, 0.85, 0.16), 0.028),
      plated(dye(tip!, all, coal), 0.026),
      core(front, 0.09),
    ),
    { mat: main, name: "front" },
  );
  hinge(b, "skirtF", 0.42, -0.1, 0.12);
  const wall = chamfered(
    carve(
      {
        side: [
          [-1.4, -1.46],
          [-1.24, -1.74],
          [0.5, -1.74],
          [1.38, -0.1],
          [1.18, 0.34],
          [-0.5, 0.34],
        ],
        front: [
          [0.02, 0.34],
          [0.5, 0.34],
          [0.88, -0.24],
          [1, -1.2],
          [0.84, -1.74],
          [0.56, -1.74],
          [0.08, -0.6],
        ],
      },
      main,
    ),
    0.055,
  );
  b.armor(
    "skirtS",
    riven(wall, slash(0.02, -0.7), 0.26, (q, i) =>
      facing(q, [1, 0, 0], 0.1, 0.045, 0.8, i ? 0.4 : 0.3),
    ),
    { mat: main, name: "side" },
  );
  skirtPin(b, 0.16, 0.5);
  const tail = chamfered(
    carve(
      {
        front: [
          [0.06, 0.2],
          [0.8, 0.2],
          [1.36, -0.5],
          [1.46, -1.3],
          [1.2, -1.62],
          [0.06, -0.5],
        ],
        side: [
          [0.1, 0.2],
          [-0.1, 0.2],
          [-0.62, -0.42],
          [-0.7, -1.1],
          [-0.5, -1.62],
          [0.02, -1.62],
        ],
      },
      main,
    ),
    0.05,
  );
  const [root, end] = steps(tail, 0.05, through([-0.6, 0.8, 0], [0.7, -0.62, 0]));
  b.armor(
    "skirtB",
    sym(
      add(
        plated(facing(dye(root!, all, coal), [0, 0.2, -1], 0.09, 0.045, 0.8, 0.12), 0.026),
        plated(facing(end!, [0.1, 0, -1], 0.09, 0.04, 0.8, 0.12), 0.026),
        core(tail, 0.08),
      ),
    ),
    { mat: main, name: "stern" },
  );
  hinge(b, "skirtB", 0.7, 0.06, 0.12);
  burner(b, "skirtB", [0.52, -1.42, -0.62], [0, -0.85, -0.5], 0.34, "back");
  burner(b, "skirtB", [-0.52, -1.42, -0.62], [0, -0.85, -0.5], 0.34, "back");
}

function hips(b: Blueprint): void {
  const apron = chamfered(
    carve(
      {
        front: twin([
          [0.7, 0.5],
          [0.98, 0.16],
          [0.9, -0.36],
          [0.42, -1],
        ]),
        side: [
          [0.4, 0.5],
          [0.84, 0.5],
          [1.2, 0.06],
          [1.1, -0.42],
          [0.66, -1],
          [0.4, -1],
        ],
      },
      coal,
    ),
    0.05,
  );
  b.armor("pelvis", plated(facings(apron, [0.3, 0.1, 1], 0.09, 0.04, 0.9, 0.2), 0.028), {
    mat: coal,
    name: "apron",
  });
  const rump = chamfered(
    carve(
      {
        front: twin([
          [0.7, 0.5],
          [0.98, 0.1],
          [0.8, -0.56],
          [0.4, -0.8],
        ]),
        side: [
          [-0.4, 0.5],
          [-0.86, 0.46],
          [-1.12, 0.04],
          [-0.98, -0.52],
          [-0.66, -0.8],
          [-0.4, -0.8],
        ],
      },
      coal,
    ),
    0.05,
  );
  flatRump(b, rump, coal);
  abdomen(
    b,
    chamfered(
      carve(
        {
          front: twin([
            [1.02, 0.84],
            [1.12, 0.56],
            [0.9, 0.06],
            [0.72, -0.08],
          ]),
          side: [
            [-0.3, 0.84],
            [0.94, 0.84],
            [1.14, 0.56],
            [0.88, -0.08],
            [-0.3, -0.08],
          ],
        },
        coal,
      ),
      0.05,
    ),
    frame,
  );
}

function chest(b: Blueprint): void {
  const keel = chamfered(
    carve(
      {
        front: twin([
          [0.3, 2.6],
          [0.46, 2.1],
          [0.5, 1.1],
          [0.3, 0.02],
        ]),
        side: [
          [0.2, 2.6],
          [1.2, 2.6],
          [2.5, 1.7],
          [2.86, 1.14],
          [2, 0.02],
          [0.2, 0.02],
        ],
      },
      coal,
    ),
    0.05,
  );
  const [prow, belly] = steps(keel, 0.05, through([0, 1, -0.2], [0, 1.02, 2.7]));
  b.armor(
    "chest",
    add(
      plated(facings(prow!, [0.1, 0.6, 0.8], 0.09, 0.04, 0.8, 0.2), 0.028),
      plated(belly!, 0.028),
      core(keel, 0.09),
    ),
    { mat: coal, name: "keel" },
  );
  const glacis = chamfered(
    carve(
      {
        front: [
          [0.56, 2.72],
          [1.5, 2.72],
          [2.4, 2.16],
          [2.56, 1.3],
          [2.05, 0.32],
          [0.56, 0.06],
        ],
        side: [
          [-0.5, 2.72],
          [0.7, 2.72],
          [2.2, 1.8],
          [2.46, 1.24],
          [1.5, 0.06],
          [-0.5, 0.06],
        ],
        top: [
          [0.56, 2.5],
          [0.96, 2.5],
          [2.56, 1.1],
          [2.56, -0.5],
          [0.56, -0.5],
        ],
      },
      main,
    ),
    0.06,
  );
  const [low, high] = cleave(glacis, through([0.08, 1, 0.14], [1.4, 1.14, 2.2]), 0.055);
  const [outer, inner] = steps(high, 0.28, flare(1.72, 1.6));
  b.armor(
    "chest",
    sym(
      add(
        plated(facing(outer!, [0.4, 0.6, 0.7], 0.09, 0.045, 0.7, 0.3), 0.03),
        plated(facing(inner!, [0.2, 0.7, 0.7], 0.11, 0.045, 0.8, 0.2), 0.03),
        plated(facing(dye(low, all, coal), [0.4, -0.5, 0.75], 0.1, 0.05, 0.75, 0.2), 0.028),
        core(glacis, 0.14),
      ),
    ),
    { mat: main, name: "glacis" },
  );
  const collar = chamfered(
    carve(
      {
        front: [
          [0.8, 2.2],
          [1.52, 2.2],
          [1.9, 2.72],
          [1.74, 3.3],
          [1, 3.06],
        ],
        side: [
          [1.86, 2.2],
          [1.7, 2.74],
          [0.4, 3.3],
          [-0.8, 3.3],
          [-1.24, 2.8],
          [-1.1, 2.2],
        ],
      },
      main,
    ),
    0.045,
  );
  const [aft, fore] = cleave(collar, slash(0.1, 2.8), 0.05);
  b.armor(
    "chest",
    sym(
      add(
        plated(facing(fore, [0.3, 0.8, 0.6], 0.08, 0.035, 0.6, 0.1), 0.024),
        plated(dye(aft, all, coal), 0.024),
        core(collar, 0.08),
      ),
    ),
    { mat: main, name: "collar" },
  );
  flanks(
    b,
    [
      [0.6, 0.1],
      [1, 0.1],
      [2.1, 1],
      [2.3, 1.7],
      [0.6, 1.7],
    ],
    [
      [0.5, 0.1],
      [0.7, 1.7],
      [-0.9, 1.7],
      [-0.6, 0.1],
    ],
    [0.3, 0.4, 5],
  );
}

function back(b: Blueprint): void {
  const trunk = chamfered(
    carve(
      {
        front: twin([
          [1.5, 2.9],
          [2.2, 2.3],
          [2.1, 1],
          [1.2, -0.1],
        ]),
        side: [
          [-0.5, 2.9],
          [-1.2, 2.9],
          [-1.56, 2.4],
          [-1.12, 0.6],
          [-0.9, -0.1],
          [-0.5, -0.1],
        ],
      },
      coal,
    ),
    0.06,
  );
  b.armor("chest", plated(facing(trunk, [0, -0.2, -1], 0.16, 0.05, 0.9, 0.8), 0.03), {
    mat: coal,
    name: "trunk",
  });
  const pylon = chamfered(
    carve(
      {
        front: [
          [1.2, 1.5],
          [2, 1.5],
          [3.3, 3.5],
          [3.36, 4.1],
          [2.6, 4.24],
          [2.2, 3.7],
        ],
        side: [
          [-0.7, 1.5],
          [-0.74, 3.7],
          [-0.96, 4.24],
          [-1.6, 4.24],
          [-1.84, 3.7],
          [-1.7, 1.5],
        ],
      },
      frame,
    ),
    0.06,
  );
  b.frame(
    "chest",
    sym(
      add(
        ...steps(pylon, 0.05, through([0.5, 0.86, 0], [2.7, 3.3, 0])).map((c) =>
          plated(facing(c, [0, 0, -1], 0.12, 0.05, 0.8, 0.2), 0.026),
        ),
        piston([1.7, 1.8, -1.9], [2.7, 3.7, -1.86], 0.1),
      ),
    ),
    { name: "pylon" },
  );
  const lean = (s: Solid): Solid => aim(s, [0, 0.9, -0.436], [0, 0.5, -1.3]);
  b.armor(
    "chest",
    lean(
      add(
        turned(
          [
            [0, 0],
            [0.36, 0],
            [0.42, 0.3, 0.03],
            [0.42, 1],
            [0.33, 1.04],
            [0.33, 1.9],
            [0.42, 1.96],
            [0.42, 2.46, 0.03],
            [0.27, 2.46],
            [0.27, 1.8],
            [0, 1.8],
          ],
          gun,
        ),
        turned(
          [
            [0.32, 1.3],
            [0.37, 1.32],
            [0.37, 1.5],
            [0.32, 1.52],
          ],
          main,
        ),
      ),
    ),
    { mat: gun, name: "mortar" },
  );
  b.muzzles.mortar = { bone: "chest", at: [0, 2.71, -2.37] };
}

function pods(b: Blueprint): void {
  const pod = chamfered(
    carve(
      {
        front: [
          [-0.72, -1.7],
          [0.34, -1.7],
          [0.6, -1.3],
          [0.98, 1.9],
          [0.74, 2.5],
          [0.6, 2.8],
          [-0.4, 2.8],
          [-0.72, -0.9],
        ],
        side: [
          [0.34, 2.4],
          [0.2, 2.8],
          [-0.1, 2.8],
          [-1.44, 1.96],
          [-1.56, 1.6],
          [-1.02, -1.2],
          [-0.76, -1.7],
          [0, -1.7],
          [0.34, -1],
        ],
      },
      coal,
    ),
    0.055,
  );
  const [head, body] = steps(pod, 0.05, through([0, 0.845, -0.535], [0, 1.72, -1.1]));
  const [band, lower] = steps(body!, 0.05, through([-0.5, 0.866, 0], [0, -0.5, 0]));
  const [upper, mark] = steps(band!, 0.05, through([-0.5, 0.866, 0], [0, 0.36, 0]));
  const rows = steps(
    head!,
    0.06,
    through([0, -0.535, -0.845], [0, 2.1, -0.9]),
    through([0, -0.535, -0.845], [0, 2.45, -0.38]),
  );
  const mouth = { w: 0.08, deep: 0.18, ink: dark, next: { w: 0.06, deep: -0.12, ink: main } };
  b.armor(
    "pack",
    add(
      plated(
        [
          [0, -0.2, -1],
          [1, 0, 0],
          [0, 0, 1],
        ].reduce((c, n) => facing(c, n as unknown as V3, 0.11, 0.045, 0.85, 0.2), upper!),
        0.028,
      ),
      plated(dye(mark!, all, main), 0.028),
      plated(facing(lower!, [0, -0.3, -1], 0.1, 0.045, 0.85, 0.2), 0.028),
      core(pod, 0.1),
      ...rows
        .flatMap((c) => steps(c, 0.06, through([1, -0.1, 0], [0.18, 2.2, 0])))
        .map((c) => plated(dent(c, toward([0, 0.845, -0.535], 0.95, 0.06), mouth), 0.018)),
    ),
    {
      mat: coal,
      name: "launcher",
      marks: [{ ...tag(mark!, [0, -0.2, -1], "text/k/BOLLARD", 0.86), up: [-0.5, 0.866, 0] }],
    },
  );
  burner(b, "pack", [-0.12, -2.36, -0.74], [0, -0.94, -0.34], 0.46, "back");
  b.frame("pack", move(hub(0.34, 1.1, { mat: frame, cap: trim, n: 6 }), 0.1, 0, 0.1), {
    name: "trunnion",
  });
  b.muzzles.podL = { bone: "packL", at: [0.12, 2.5, -0.75] };
  b.muzzles.podR = { bone: "packR", at: [-0.12, 2.5, -0.75] };
}

const BORE: V2 = [0.0855, 0.342];
function cannon(b: Blueprint): void {
  const house = (floor: number): Cage =>
    chamfered(
      carve(
        {
          front: [
            [-0.62, floor],
            [0.76, floor],
            [1.2, Math.max(-0.24, floor + 0.1)],
            [1.46, 1.5],
            [1.14, 1.64],
            [-0.5, 1.02],
            [-0.78, 0.1],
          ],
          side: [
            [-2.96, -0.4],
            [-2.5, -0.92],
            [0.1, -0.92],
            [2, 0.14],
            [2.2, 0.7],
            [1.7, 1.3],
            [-1.6, 1.64],
            [-2.04, 1.4],
          ],
        },
        main,
      ),
      0.06,
    );
  const wall = through([1, -0.14, 0], [0.76, 0, 0]),
    [cheek] = steps(house(-0.9), 0.05, wall),
    [middle, inner] = steps(
      steps(house(-0.4), 0.05, wall)[1]!,
      0.05,
      through([1, 0.08, 0], [-0.38, 0, 0]),
    );
  const [front, rear] = steps(cheek!, 0.3, slash(-0.5)),
    side = [front!, rear!].map((q, i) =>
      facing(facing(q, [1, 0, 0], 0.13, 0.05, 0.8, 0.5), [0, 1, 0], 0.08, 0.04, 0.8, i ? 9 : 0.2),
    );
  const { key: _, ...spot } = tag(rear!, [1, -0.1, 0], "", 0.8, 0, 0);
  const slab = add(...side.map((q) => plated(q, 0.03)), core(cheek!, 0.13));
  b.armor("cannonL", slab, {
    mat: main,
    h: 0.022,
    name: "cheek",
    marks: [{ ...spot, key: "num/k/03" }],
  });
  b.armor("cannonR", flip(slab), { mat: main, h: 0.022, name: "cheek" });
  const breech = shave(shave(dye(middle!, all, coal), [0, 0.5, -0.866, 2.1]), [0, 1, 0, 1.1]),
    [bolt, sleeve] = steps(breech, 0.05, slash(-1.1)).reverse();
  b.armor(
    "cannon",
    add(
      plated(facing(inner!, [-1, 0, 0], 0.12, 0.05, 0.95, 1), 0.028),
      plated(bolt!, 0.026),
      plated(facing(sleeve!, [0, 1, 0], 0.12, 0.05, 0.96, 0.6), 0.026),
      core(breech, 0.1),
    ),
    { mat: main, h: 0.022, name: "breech" },
  );
  b.frame(
    "cannon",
    add(
      vent([0.3, 0.6, 7, frame], breech, [0, 0.5, -0.866], -0.12, 0, 0),
      lit([0.035, 0.6], breech, [0, 0.5, -0.866], 0.36, 0, 0),
    ),
    { h: 0.02, name: "breech grille" },
  );
  const jacket = chamfered(
    carve(
      {
        front: [
          [-0.64, 0.1],
          [-0.42, -0.14],
          [0.6, -0.14],
          [0.82, 0.1],
          [0.82, 0.6],
          [0.6, 0.84],
          [-0.42, 0.84],
          [-0.64, 0.6],
        ],
        side: [
          [1.5, -0.14],
          [3.3, -0.02],
          [3.86, 0.74],
          [3.7, 0.84],
          [1.5, 0.84],
        ],
      },
      coal,
    ),
    0.05,
  );
  b.armor(
    "cannon",
    add(
      ...steps(jacket, 0.05, slash(2.74, 0.342)).map((q) =>
        plated(
          facing(facing(q, [1, 0, 0], 0.09, 0.05, 0.9, 0.3), [0, 1, 0], 0.12, 0.05, 0.8, 0.3),
          0.026,
        ),
      ),
      core(jacket, 0.09),
    ),
    { mat: coal, h: 0.022, name: "jacket" },
  );
  const brake = chamfered(
    carve(
      {
        side: [
          [5.6, 0.06],
          [6.6, 0],
          [6.84, 0.7],
          [5.96, 0.7],
          [5.6, 0.58],
        ],
        front: twin([
          [0.18, 0.7],
          [0.33, 0.52],
          [0.33, 0.16],
          [0.18, 0],
        ]),
      },
      coal,
    ),
    0.028,
  );
  b.armor(
    "cannon",
    add(
      ...[-0.38, 0.38].map((x) =>
        move(
          add(
            paint(cyl(0.24, 3.3, 5.8, "z", 0.02), gun),
            paint(cyl(0.29, 4.5, 4.7, "z", 0.02), trim),
          ),
          BORE[0] + x,
          BORE[1],
          0,
        ),
      ),
      ...[-0.38, 0.38].map((x) =>
        move(
          plated(
            [1, -1].reduce(
              (c, k) => dent(c, [k, 0, 0], { w: 0.07, deep: 0.09, ink: dark }),
              dent(brake, [0, -0.2, 1], { w: 0.09, deep: 0.3, ink: dark }),
            ),
            0.016,
          ),
          BORE[0] + x,
          0,
          0,
        ),
      ),
    ),
    { mat: gun, h: 0.018, name: "barrels" },
  );
  b.frame(
    "cannon",
    add(
      paint(cyl(0.98, -0.34, 0.7, "x", 0.05), gun),
      move(hub(0.5, 0.3, { mat: frame, cap: trim, n: 8 }), -0.84, 0, 0),
      ...[-0.2, 0.38].map((x) => paint(move(cyl(0.13, 0.6, 3.3, "z", 0.02), x, -0.34, 0), frame)),
    ),
    { h: 0.022, name: "cradle" },
  );
  b.muzzles.cannonL = { bone: "cannonL", at: [BORE[0], BORE[1], 6.8] };
  b.muzzles.cannonR = { bone: "cannonR", at: [-BORE[0], BORE[1], 6.8] };
}

function helm(b: Blueprint): void {
  const whole = chamfered(
      carve(
        {
          front: twin([
            [0.36, 0.92],
            [0.74, 0.68],
            [0.86, 0.26],
            [0.6, -0.3],
          ]),
          side: [
            [-1, 0.28],
            [-0.84, 0.74],
            [-0.2, 0.94],
            [0.5, 0.86],
            [1.36, 0.42],
            [1.3, 0.04],
            [0.82, -0.3],
            [-0.7, -0.3],
          ],
          top: twin([
            [0.2, 1.38],
            [0.7, 0.86],
            [0.86, -0.1],
            [0.6, -1],
          ]),
        },
        main,
      ),
      0.03,
    ),
    brow = (k: number, d: number): Cut => [0.2 * k, -0.96, -0.2, d],
    lid = (k: number, d: number): Cut => [-0.2 * k, 0.96, 0.2, d];
  const crown = shave(shave(swollen(whole, 0.05), brow(1, -0.6)), brow(-1, -0.6)),
    half = (c: Cage, k: number, x: number): Cage => shave(c, [-k, 0, 0, -x]);
  const [nape, face] = steps(crown, 0.045, through([0, -0.5, -1], [0, 0.9, -0.2]));
  b.armor(
    "head",
    add(
      ...[1, -1].map((k) =>
        plated(facing(half(face!, k, 0.13), [0.4 * k, 0.8, 0.45], 0.06, 0.025, 0.8, 0.12), 0.016),
      ),
      plated(
        dye(shave(shave(swollen(crown, 0.02), [1, 0, 0, 0.1]), [-1, 0, 0, 0.1]), all, coal),
        0.014,
      ),
      plated(dye(nape!, all, coal), 0.016),
    ),
    { mat: main, h: 0.018, name: "crown" },
  );
  b.frame(
    "head",
    add(
      plated(dye(swollen(whole, -0.12), all, gun), 0),
      ...[1, -1].map((k) =>
        plated(
          dye(
            shave(
              shave(shave(half(swollen(whole, -0.05), k, 0), brow(k, -0.5)), lid(k, 0.64)),
              [0, 0, -1, -0.45],
            ),
            all,
            eye,
          ),
          0,
        ),
      ),
    ),
    { h: 0.018, name: "visor" },
  );
  b.armor(
    "head",
    add(
      ...[1, -1].map((k) =>
        plated(
          facing(
            dye(shave(half(whole, k, 0.12), lid(k, 0.5)), all, coal),
            [0.6 * k, -0.3, 0.7],
            0.06,
            0.04,
            0.8,
            0.05,
          ),
          0.014,
        ),
      ),
      plated(
        dye(
          shave(
            shave(shave(swollen(whole, 0.03), [1, 0, 0, 0.09]), [-1, 0, 0, 0.09]),
            lid(0, 0.46),
          ),
          all,
          frame,
        ),
        0.014,
      ),
    ),
    { mat: coal, h: 0.018, name: "jaw" },
  );
  const scope = chamfered(
    carve(
      {
        front: [
          [-0.8, 0.92],
          [-1.34, 0.92],
          [-1.46, 0.78],
          [-1.46, 0.32],
          [-1.28, 0.16],
          [-0.8, 0.16],
        ],
        side: [
          [0.84, 0.92],
          [1.06, 0.3],
          [0.9, 0.16],
          [-0.6, 0.16],
          [-0.84, 0.5],
          [-0.64, 0.92],
        ],
      },
      coal,
    ),
    0.03,
  );
  b.armor(
    "head",
    add(
      plated(dent(scope, [0, 0.2, 1], { w: 0.08, deep: 0.1, ink: gun }), 0.014),
      lit([0.05, 0.16], scope, [0, 0.2, 1], 0, 0, -0.1),
    ),
    { mat: coal, h: 0.018, name: "rangefinder" },
  );
}

function shoulders(b: Blueprint): void {
  const wall = chamfered(
    carve(
      {
        side: [
          [-1.74, -0.96],
          [-1.5, -1.3],
          [0.9, -1.3],
          [1.72, 0.26],
          [1.4, 0.9],
          [-0.8, 0.9],
        ],
        front: [
          [-0.24, 0.3],
          [0.3, 0.86],
          [1.66, 0.88],
          [2.24, 0.4],
          [2.4, -0.5],
          [2.12, -1.3],
          [1.6, -1.3],
          [-0.16, -0.3],
        ],
      },
      main,
    ),
    0.065,
  );
  const [outer, root] = steps(wall, 0.05, through([0.9, 0.44, 0], [0.62, 0.4, 0]));
  b.armor(
    "pauldron",
    add(
      riven(outer!, slash(0.1, -0.2), 0.3, (q) =>
        dent(
          facing(facing(q, [1, 0, 0], 0.13, 0.05, 0.9, 0.5), [0, 1, 0], 0.11, 0.045, 0.9, 0.4),
          [0, -1, 0],
          inset(0.1, 0.12, gun),
        ),
      ),
      plated(dye(root!, all, coal), 0.03),
      nuts(steps(outer!, 0.3, slash(0.1, -0.2))[0]!, [1, 0, 0], 0.24, 0.05),
    ),
    { mat: main, name: "wall" },
  );
  b.frame("pauldron", paint(move(cyl(0.34, -0.1, 0.9, "x", 0.04), 0, -0.24, 0), frame), {
    name: "boss",
  });
}

function arm(b: Blueprint): void {
  const upper = chamfered(
    carve(
      {
        front: [
          [-0.42, -0.3],
          [0.5, -0.3],
          [0.62, -0.8],
          [0.54, -1.56],
          [-0.28, -1.56],
          [-0.44, -0.8],
        ],
        side: [
          [-0.5, -0.3],
          [0.5, -0.3],
          [0.6, -0.8],
          [0.5, -1.56],
          [-0.5, -1.56],
          [-0.6, -0.8],
        ],
      },
      coal,
    ),
    0.055,
  );
  upperArm(b, upper, coal, 0.1, 0.028);
  const fore = chamfered(
    carve(
      {
        front: [
          [-0.48, -0.24],
          [0.56, -0.24],
          [0.62, -0.9],
          [0.6, -1.7],
          [0.42, -2.12],
          [-0.42, -2.12],
          [-0.62, -1.6],
          [-0.6, -0.8],
        ],
        side: [
          [-0.56, -0.24],
          [0.5, -0.24],
          [0.8, -0.74],
          [0.84, -1.6],
          [0.62, -2.12],
          [-0.6, -2.12],
          [-0.82, -1.6],
          [-0.8, -0.7],
        ],
      },
      coal,
    ),
    0.055,
  );
  b.armor(
    "elbow",
    add(
      ...steps(fore, 0.05, through([0, 1, -0.4], [0, -1.7, 0])).map((c, i) =>
        plated(
          i
            ? c
            : facing(
                facing(c, [0, 0, 1], 0.12, 0.045, 0.8, 0.2),
                [-1, 0, 0],
                0.12,
                0.045,
                0.8,
                0.2,
              ),
          0.028,
        ),
      ),
      core(fore, 0.09),
    ),
    { mat: coal, name: "forearm" },
  );
  const guard = chamfered(
    carve(
      {
        side: [
          [-0.7, 0],
          [0.3, 0.34],
          [0.86, -0.2],
          [1.02, -1.5],
          [0.66, -2.84],
          [-0.5, -2.84],
          [-0.98, -2],
          [-1, -0.7],
        ],
        front: [
          [0.5, 0.34],
          [0.78, 0.34],
          [1.18, -0.6],
          [1.22, -1.8],
          [1.02, -2.84],
          [0.74, -2.84],
          [0.56, -1.8],
        ],
      },
      main,
    ),
    0.055,
  );
  b.armor(
    "elbow",
    add(
      riven(
        guard,
        slash(0.05, -1.2),
        0.26,
        (q) => facing(q, [1, 0, 0], 0.12, 0.05, 0.9, 0.4),
        0.14,
      ),
      nuts(steps(guard, 0.26, slash(0.05, -1.2))[1]!, [1, 0, 0], 0.22, 0.045),
    ),
    { mat: main, name: "guard" },
  );
  hand(b, { k: 1.12, back: coal });
}

function thigh(b: Blueprint): void {
  const blank = chamfered(
    carve(
      {
        front: [
          [-0.52, -0.4],
          [0.78, -0.3],
          [1.1, -0.8],
          [0.9, -2.5],
          [0.7, -2.72],
          [-0.42, -2.72],
          [-0.6, -2.3],
          [-0.66, -0.9],
        ],
        side: [
          [-0.6, -0.4],
          [0.76, -0.34],
          [1.16, -0.86],
          [0.92, -2.6],
          [0.62, -2.72],
          [-0.48, -2.72],
          [-0.72, -2.2],
          [-0.78, -0.9],
        ],
      },
      main,
    ),
    0.055,
  );
  const [rear, front] = cleave(blank, through([0.3, 0, 1], [0.1, 0, -0.16]), 0.05),
    [inner, outer] = cleave(front, through([1, 0.08, 0], [-0.2, -1.4, 0]), 0.05),
    [long, foot] = steps(outer, 0.05, through([-0.5, 0.866, 0], [0.4, -2.3, 0]));
  b.armor(
    "hip",
    add(
      hamstring(rear, coal),
      plated(dye(inner, all, coal), 0.028),
      plated(
        facing(facing(long!, [0, 0, 1], 0.13, 0.045, 0.8, 0.3), [1, 0, 0], 0.12, 0.045, 0.8, 0.3),
        0.03,
      ),
      plated(dye(foot!, all, coal), 0.026),
      core(blank, 0.1),
    ),
    { mat: main, name: "thigh" },
  );
}

function shin(b: Blueprint): void {
  const blade = chamfered(
      carve(
        {
          front: [
            [-0.54, -2.2],
            [-0.68, -0.5],
            [-0.52, 0.72],
            [0.6, 1.08],
            [0.86, 0.66],
            [0.94, -0.6],
            [0.8, -2.36],
            [0.3, -2.76],
          ],
          side: [
            [0.46, 1.08],
            [0.82, 1.08],
            [1.46, 0.4],
            [1.42, -0.7],
            [0.92, -2.4],
            [0.66, -2.76],
            [0.4, -2.76],
            [0.4, -0.2],
          ],
        },
        main,
      ),
      0.05,
    ),
    rise = (y: number): Cut => through([-0.5, 0.866, 0], [0.1, y, 0]);
  const [knee, low] = steps(blade, 0.24, rise(-0.4)),
    [plate, tip] = steps(low!, 0.055, rise(-2.02));
  b.armor(
    "knee",
    add(
      plated(facing(knee!, [0, 0, 1], 0.12, 0.05, 0.9, 0.3), 0.028),
      plated(facing(plate!, [0, -0.2, 1], 0.13, 0.05, 0.85, 0.3), 0.028),
      plated(dye(tip!, all, coal), 0.026),
      core(blade, 0.13),
      nuts(knee!, [0, 0, 1], 0.22, 0.045),
    ),
    { mat: main, name: "shield" },
  );
  const calf = chamfered(
    carve(
      {
        front: [
          [-0.5, -0.4],
          [0.66, -0.4],
          [0.8, -2.2],
          [0.6, -2.84],
          [-0.56, -2.84],
          [-0.84, -2.2],
          [-0.8, -1],
        ],
        side: [
          [-0.5, -0.4],
          [0.36, -0.4],
          [0.36, -2.84],
          [-0.62, -2.84],
          [-1.36, -2.2],
          [-1.24, -1],
        ],
      },
      coal,
    ),
    0.06,
  );
  b.armor(
    "knee",
    add(
      plated(
        facing(facing(calf, [-1, 0, 0], 0.14, 0.05, 0.9, 0.5), [0, 0.1, -1], 0.13, 0.08, 0.85, 0.4),
        0.03,
      ),
      vent([0.3, 0.3, 4, coal], calf, [0, 0.1, -1], 0, 0.1, -0.08),
    ),
    { mat: coal, name: "calf" },
  );
  const wing = chamfered(
    carve(
      {
        front: [
          [0.7, -0.1],
          [0.96, -0.1],
          [1.24, -0.8],
          [1.56, -2.3],
          [1.42, -2.86],
          [0.8, -2.86],
          [0.7, -1.4],
        ],
        side: [
          [-0.36, -0.1],
          [0.5, -0.1],
          [0.98, -0.7],
          [1.04, -2.1],
          [0.6, -2.86],
          [-0.84, -2.86],
          [-1.46, -2.2],
          [-1.2, -0.9],
        ],
      },
      main,
    ),
    0.055,
  );
  b.armor(
    "knee",
    riven(wing, slash(-0.12, -1.5), 0.3, (q) => facing(q, [1, 0.2, 0], 0.13, 0.05, 0.9, 0.4), 0.14),
    { mat: main, name: "wing" },
  );
  b.frame(
    "gaiter",
    plated(
      chamfered(
        carve(
          {
            front: [
              [-0.56, -2.7],
              [0.9, -2.7],
              [0.8, -3.1],
              [-0.5, -3.1],
            ],
            side: [
              [-0.6, -2.7],
              [0.6, -2.7],
              [0.5, -3.1],
              [-0.5, -3.1],
            ],
          },
          gun,
        ),
        0.05,
      ),
      0.026,
    ),
    { name: "collar" },
  );
  for (const z of [0.3, -0.62])
    burner(b, "knee", [1.14, -3.3, z], [0.2, -0.96, z > 0 ? -0.1 : 0.115], 0.27, "leg");
}

function foot(b: Blueprint): void {
  const shoe = chamfered(
    carve(
      {
        front: twin([
          [0.44, 0],
          [0.86, -0.5],
          [0.98, -1.08],
        ]),
        side: [
          [-1.36, -0.72],
          [-0.6, -0.1],
          [0.3, 0],
          [0.96, -0.5],
          [1.06, -1.08],
          [-1.5, -1.08],
        ],
      },
      coal,
    ),
    0.055,
  );
  b.armor(
    "ankle",
    plated(
      facing(facing(shoe, [1, 0.3, 0], 0.14, 0.045, 0.8, 0.4), [-1, 0.3, 0], 0.14, 0.045, 0.8, 0.4),
      0.028,
    ),
    { mat: coal, name: "shoe" },
  );
  const tongue = chamfered(
    carve(
      {
        front: twin([
          [0.28, 0.24],
          [0.52, -0.16],
          [0.5, -0.52],
        ]),
        side: [
          [0.4, 0.24],
          [0.56, 0.24],
          [1.14, -0.32],
          [1.18, -0.52],
          [0.7, -0.52],
        ],
      },
      main,
    ),
    0.045,
  );
  b.armor("ankle", plated(facing(tongue, [0, 0.7, 0.72], 0.09, 0.04), 0.024), {
    mat: main,
    name: "tongue",
  });
  const spade = chamfered(
    carve(
      {
        side: [
          [-1.1, -0.42],
          [-1.5, -0.5],
          [-2.16, -1.12],
          [-1.9, -1.26],
          [-1.1, -1.2],
        ],
        front: twin([
          [0.36, -0.42],
          [0.6, -0.8],
          [0.7, -1.26],
        ]),
      },
      coal,
    ),
    0.045,
  );
  b.armor("ankle", plated(facing(spade, [0, 0.7, -0.7], 0.1, 0.04), 0.024), {
    mat: coal,
    name: "spade",
  });
  const pad = carve(
    {
      side: [
        [-1.4, -1.04],
        [1, -1.04],
        [0.94, -1.3],
        [-1.3, -1.3],
      ],
      front: twin([
        [0.9, -1.04],
        [0.84, -1.3],
      ]),
    },
    rubber,
  );
  b.frame("ankle", plated(pad, 0.02), { name: "sole" });
  const ski = (x0: number, x1: number, z1: number): Cage =>
    chamfered(
      carve(
        {
          side: [
            [-0.24, 0.42],
            [0.5, 0.36],
            [z1 - 0.14, 0.12],
            [z1, -0.1],
            [z1 - 0.5, -0.42],
            [-0.24, -0.42],
          ],
          front:
            x1 > 0
              ? [
                  [x0, 0.42],
                  [x1 - 0.36, 0.42],
                  [x1, -0.06],
                  [x1, -0.42],
                  [x0, -0.42],
                ]
              : [
                  [x0, -0.42],
                  [x0, -0.06],
                  [x0 + 0.36, 0.42],
                  [x1, 0.42],
                  [x1, -0.42],
                ],
        },
        main,
      ),
      0.05,
    );
  const runner = (c: Cage, z: number): Solid => {
    const [tip, heel] = steps(c, 0.05, slash(z));
    return add(
      plated(dye(tip!, all, coal), 0.024),
      plated(facing(heel!, [0, 1, 0.1], 0.1, 0.04, 0.8, 0.2), 0.026),
      core(c, 0.09),
    );
  };
  const outer = shave(ski(0.1, 1.2, 1.72), through([-0.95, 0, -0.3], [0.1, 0, 0.7])),
    inner = shave(ski(-1.06, -0.1, 1.52), through([0.95, 0, -0.3], [-0.1, 0, 0.7]));
  b.armor("toe", add(runner(outer, 0.92), runner(inner, 0.76)), { mat: main, name: "runners" });
  const sole = (x0: number, x1: number, z1: number): Solid =>
    plated(
      carve(
        {
          side: [
            [-0.2, -0.38],
            [z1 - 0.5, -0.38],
            [z1 - 0.7, -0.57],
            [-0.14, -0.57],
          ],
          front: [
            [x0, -0.38],
            [x1, -0.38],
            [x1 - 0.06, -0.57],
            [x0 + 0.06, -0.57],
          ],
        },
        rubber,
      ),
      0.018,
    );
  b.frame("toe", add(sole(0.24, 1.14, 1.72), sole(-1, -0.24, 1.52)), { name: "sole" });
}

const strapped = (r: number, y: number, n = 6): Solid =>
  add(
    turned(
      [
        [r - 0.16, y - 0.09],
        [r + 0.03, y - 0.09, 0.015],
        [r + 0.03, y + 0.09, 0.015],
        [r - 0.16, y + 0.09],
      ],
      trim,
    ),
    around(aim(hexNut(0.055), [0, 0, 1], [0, y, r + 0.03]), "y", n),
  );

export function breaker(b: Blueprint): void {
  b.frame(
    "bolt",
    turnZ(
      add(
        turned(
          [
            [0, -1.9],
            [0.44, -1.9, 0.02],
            [0.66, -1.7, 0.03],
            [0.66, -1.42],
            [0, -1.42],
          ],
          steel,
        ),
        tracer(0.17, -1.9),
        wrapped(0.68, -1.44, 0.66, {
          cols: 8,
          turns: 0.42,
          n: 3,
          ink: (c) => (c % 2 ? iron : main),
        }),
        strapped(0.68, -1.32),
        strapped(0.68, 0.56),
        turned(
          [
            [0, 0.62],
            [0.68, 0.62],
            [0.68, 1.16, 0.14],
            [0.36, 2.2, 0.03],
            [0, 2.2],
          ],
          coal,
        ),
        turned(
          [
            [0, 2.12],
            [0.27, 2.12],
            [0.27, 2.3, 0.02],
            [0.14, 2.48, 0.03],
            [0, 2.48],
          ],
          trim,
        ),
      ),
    ),
    { h: 0.03, name: "breaker shell" },
  );
}

export function roamer(b: Blueprint): void {
  const body = chamfered(
    carve(
      {
        side: [
          [-1.5, 0.3],
          [-1.2, 0.42],
          [0.9, 0.42],
          [1.8, 0.1],
          [1.8, -0.1],
          [0.9, -0.42],
          [-1.2, -0.42],
          [-1.5, -0.3],
        ],
        front: twin([
          [0.24, 0.42],
          [0.42, 0.24],
          [0.42, -0.24],
          [0.24, -0.42],
        ]),
        top: twin([
          [0.1, 1.8],
          [0.42, 0.9],
          [0.42, -1.2],
          [0.3, -1.5],
        ]),
      },
      main,
    ),
    0.03,
  );
  const [nose, front, rear, tail] = steps(body, 0.045, slash(0.9), slash(0.1), slash(-0.9));
  const fin = chamfered(
    carve(
      {
        side: [
          [-0.5, 0.3],
          [-1.1, 0.84],
          [-1.6, 0.84],
          [-1.44, 0.3],
        ],
        front: twin([
          [0.045, 0.84],
          [0.06, 0.3],
        ]),
      },
      coal,
    ),
    0.016,
  );
  b.frame(
    "missile",
    add(
      plated(dye(nose!, all, coal), 0.018),
      plated(front!, 0.02),
      plated(rear!, 0.02),
      plated(dye(tail!, all, coal), 0.018),
      core(body, 0.05),
      around(plated(fin, 0.01), "z", 4, Math.PI / 4),
      move(paint(box(0.1, 0.1, 0.03, 0.01), eye), 0, 0, 1.8),
      turnZ(
        add(
          turned(
            [
              [0.12, -1.7],
              [0.24, -1.72, 0.01],
              [0.28, -1.42],
              [0.12, -1.42],
            ],
            gun,
          ),
          turned(
            [
              [0, -1.6],
              [0.2, -1.6],
              [0.2, -1.46],
              [0, -1.46],
            ],
            heat,
          ),
        ),
      ),
    ),
    { h: 0.03, name: "roaming missile" },
  );
}

export function keg(b: Blueprint): void {
  const hex = (r: number): V2[] =>
    [0, 1, 2, 3, 4, 5].map((i): V2 => [
      Math.cos((i * Math.PI) / 3) * r,
      Math.sin((i * Math.PI) / 3) * r,
    ]);
  const drum = chamfered(
    carve(
      {
        front: hex(1.12),
        side: [
          [-1.46, 0.6],
          [-1.2, 0.97],
          [1.2, 0.97],
          [1.46, 0.6],
          [1.46, -0.6],
          [1.2, -0.97],
          [-1.2, -0.97],
          [-1.46, -0.6],
        ],
      },
      main,
    ),
    0.05,
  );
  const [cap, front, rear, base] = steps(
      drum,
      0.07,
      through([0, 0, 1], [0, 0, 0.92]),
      slash(0),
      through([0, 0, 1], [0, 0, -0.92]),
    ),
    side = (c: Cage): Cage =>
      dent(c, (n, _, size) => Math.abs(n[2]) < 0.3 && size > 0.3, inset(0.11, 0.045));
  b.frame(
    "lob",
    add(
      plated(facing(dye(cap!, all, coal), [0, 0, 1], 0.2, 0.05, 0.98, 0.5), 0.026),
      plated(side(front!), 0.028),
      plated(side(rear!), 0.028),
      plated(facing(dye(base!, all, coal), [0, 0, -1], 0.2, 0.05, 0.98, 0.5), 0.026),
      core(drum, 0.09),
      turnZ(
        add(
          turned(
            [
              [0, 1.36],
              [0.3, 1.36],
              [0.3, 1.52, 0.02],
              [0.2, 1.62],
              [0, 1.62],
            ],
            frame,
          ),
          turned(
            [
              [0, 1.6],
              [0.12, 1.6],
              [0.12, 1.68],
              [0, 1.68],
            ],
            eye,
          ),
        ),
      ),
    ),
    { h: 0.03, name: "depth charge" },
  );
}

export function boom(b: Blueprint): void {
  const lean = (y: number): Cut => through([-0.5, 0.866, 0], [0, y, 0]);
  const bay = (x: number, w: number, top: number): Solid => {
    const slab = chamfered(
        carve(
          {
            front: [
              [-w, 0.9],
              [-w + 0.5, 0.2],
              [w - 0.5, 0.2],
              [w, 0.9],
              [w, top - 1.7],
              [w - 1.2, top],
              [-w + 1.2, top],
              [-w, top - 1.7],
            ],
            side: [
              [-0.62, 0.2],
              [0.5, 0.2],
              [0.98, 1.4],
              [0.98, top - 1.4],
              [0.4, top],
              [-0.62, top],
            ],
          },
          main,
        ),
        0.12,
      ),
      parts = steps(slab, 0.34, lean(top * 0.76), lean(top * 0.5), lean(top * 0.24));
    return move(
      add(
        ...parts.map((c, i) =>
          plated(
            facing(
              facing(i % 2 ? dye(c, all, coal) : c, [0, 0, 1], 0.28, 0.12, 0.9, 1.2),
              [0, 0, -1],
              0.4,
              0.12,
              0.9,
              1.2,
            ),
            0.06,
          ),
        ),
        core(slab, 0.3, frame),
      ),
      x,
      0,
      0,
    );
  };
  const post = (x: number, top: number): Solid => {
    const c = chamfered(
      carve(
        {
          front: twin([
            [0.24, top],
            [0.44, top - 0.7],
            [0.44, 0.4],
            [0.3, 0],
          ]),
          side: [
            [-1, 0],
            [0.8, 0],
            [1.1, 0.7],
            [1.1, top - 0.9],
            [0.5, top],
            [-0.7, top],
            [-1, top - 0.6],
          ],
        },
        coal,
      ),
      0.08,
    );
    return move(add(plated(c, 0.05), lit([0.12, 1.1], c, [0, 0, 1], 0, -top * 0.3)), x, 0, 0);
  };
  const shore = add(
    ...[
      [12.6, -6, 0.44],
      [6, -3.4, 0.34],
    ].map(([y, z, w]) =>
      plated(
        chamfered(
          carve(
            {
              side: [
                [-0.7, y! + 0.5],
                [-0.7, y! - 0.5],
                [z! + 0.4, 0.1],
                [z! - 0.5, 0.1],
              ],
              front: twin([
                [w! * 0.7, y! + 0.5],
                [w!, 0.1],
              ]),
            },
            coal,
          ),
          0.07,
        ),
        0.04,
      ),
    ),
    plated(
      chamfered(
        carve(
          {
            side: [
              [-0.6, 0.5],
              [-0.6, 0],
              [-6.7, 0],
              [-6.4, 0.5],
            ],
            front: twin([
              [0.7, 0.5],
              [0.9, 0],
            ]),
          },
          frame,
        ),
        0.06,
      ),
      0.04,
    ),
  );
  b.frame(
    "wall",
    add(
      bay(0, 2.5, 19.4),
      bay(5.78, 2.5, 17.8),
      bay(-5.78, 2.5, 17.8),
      ...[2.89, -2.89].map((x) => post(x, 18.4)),
      ...[8.72, -8.72].map((x) => post(x, 16.6)),
      ...[5.78, -5.78].map((x) => move(shore, x, 0, 0)),
    ),
    { h: 0.05, name: "boom" },
  );
}
