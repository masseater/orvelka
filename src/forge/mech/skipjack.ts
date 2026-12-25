import {
  all,
  along,
  burner,
  core,
  facing,
  flat,
  rod,
  steps,
  tower,
  twin,
  vent,
} from "#/forge/armour.ts";
import { Blueprint } from "#/forge/blueprint.ts";
import {
  carve,
  chamfered,
  cleave,
  dent,
  dye,
  plated,
  ribbed3,
  shave,
  swollen,
  tag,
  through,
  type Cage,
} from "#/forge/cage.ts";
import { HARD, M, aim, bell, hand } from "#/forge/kit.ts";
import { add, around, pose, sym, type Solid } from "#/forge/sdf.ts";
import { abdomen, hinge, skeleton } from "#/forge/skeleton.ts";
import { turnZ } from "#/forge/turnery.ts";
import { mixv } from "#/math.ts";
import { cross, dot, sub, unit, type V3 } from "#/vec.ts";

const {
  main: silver,
  second: navy,
  accent: lemon,
  eye,
  steel,
  gun,
  dark,
  extra: keen,
  lamp,
  heat,
} = M;

export const SKIPJACK = {
  ...HARD,
  [silver]: { color: 0xb7c5d0, rough: 0.4, metal: 0.36 },
  [navy]: { color: 0x1b2138, rough: 0.52, metal: 0.08 },
  [lemon]: { color: 0xdfd01c, rough: 0.46, metal: 0 },
  [eye]: { color: 0xf2ff5c, rough: 0.6, metal: 0, glow: 0.7 },
  [lamp]: { color: 0xffe08a, rough: 0.5, metal: 0, glow: 0.9 },
  [keen]: { color: 0xd3d8dd, rough: 0.3, metal: 0.5 },
};

const CREST = [
  ["crestA", 43, 0.909, 4.07],
  ["crestB", 25, 0.945, 3.74],
  ["crestC", 7, 1.026, 3.34],
  ["crestD", -11, 1.112, 2.86],
] as const;

export default function skipjack(): Blueprint {
  const b = new Blueprint("skipjack", 17.5, SKIPJACK);
  b.joint("pelvis", "root", [0, 9.821, 0]);
  b.joint("waist", "pelvis", [0, 0.793, 0]);
  b.joint("chest", "waist", [0, 0.969, 0]);
  b.joint("neck", "chest", [0, 1.718, -0.044]);
  b.joint("head", "neck", [0, 0.352, 0.044]);
  for (const [name] of CREST) b.joint(name, "head", [0, 1.075, 0.37]);
  b.pair("pauldron", "chest", [1.497, 1.541, 0]);
  b.pair("shoulder", "chest", [1.806, 1.321, 0]);
  b.chain("shoulder", {
    elbow: [0.088, -2.158, 0],
    wrist: [0, -2.07, 0],
    fingers: [-0.044, -0.705, 0],
    tips: [0, -0.546, 0],
  });
  b.chain("pelvis", {
    hip: [0.837, -0.264, 0],
    knee: [0, -4.334, -0.044],
    ankle: [0, -4.298, 0.044],
    toe: [0, -0.634, 0.925],
  });
  b.pair("skirtF", "pelvis", [0.484, 0.088, 0.634]);
  b.joint("skirtB", "pelvis", [0, 0.088, -0.687]);
  b.pair("sail", "chest", [0.546, 1.718, -1.541]);
  b.pair("motor", "sail", [0.412, 0.74, -0.348]);
  b.joint("track", "chest", [0, 1.277, -1.057]);
  b.joint("keel", "chest", [-0.396, 2.51, -2.686]);
  b.joint("blade", "wristR", [0.396, -0.493, 0]);
  b.lone = new Set(CREST.map(([name]) => name));
  skeleton(b, 0.82, 1.7);
  wings(b);
  motors(b);
  sword(b);
  chest(b);
  helm(b);
  hips(b);
  shoulders(b);
  thigh(b);
  arm(b);
  shin(b);
  craft(b);
  foot(b);
  return b;
}

function craft(b: Blueprint): void {
  b.fold("pelvis", [-90, 0, 0], [0, -4.14, -2.114]);
  b.fold("waist", [0, 0, 0], [0, -0.44, 0]);
  b.fold("chest", [0, 0, 0], [0, -0.44, 0]);
  b.fold("neck", [90, 0, 0], [0, -0.308, 0.396]);
  for (const [name, turn] of CREST) b.fold(name, [turn, 0, 0]);
  b.fold("sail", [-6, 0, -11], [-0.194, -1.145, 1.013]);
  b.fold("motor", [126, 0, 0]);
  b.fold("track", [0, 0, 0], [0, -0.37, 1.427], [0, 0.6]);
  b.fold("keel", [0, 90, 0], [0.396, -3.585, 1.392]);
  b.fold("blade", [90, 0, 0]);
  b.fold("pauldron", [86, 0, -56], [0.37, -1.233, 0.247]);
  b.fold("shoulder", [0, 0, -2.5], [-0.132, 0, 0]);
  b.fold("elbow", [0, 0, 0]);
  b.fold("wrist", [0, 0, -5]);
  b.fold("hip", [0, 0, 0], [-0.238, 0, 0]);
  b.fold("knee", [0, 0, 0], [0, 2.026, 0.123]);
  b.fold("ankle", [80, 0, 0], [0, 0.705, 0.211]);
}

const finlet = (h: number): Solid =>
  plated(
    chamfered(
      carve(
        {
          front: [
            [-0.14 * h, 0.52 * h],
            [-0.14 * h, -0.42 * h],
            [0.6 * h, -0.9 * h],
            [0.72 * h, -0.62 * h],
          ],
          top: [
            [-0.14 * h, 0.05 + 0.05 * h],
            [0.72 * h, 0.022],
            [0.72 * h, -0.022],
            [-0.14 * h, -0.05 - 0.05 * h],
          ],
        },
        lemon,
      ),
      0.014,
    ),
    0.01,
  );
const duct = (w: number, h: number, l: number): Solid =>
  plated(
    dent(
      carve(
        {
          front: [
            [-w, -l],
            [w, -l],
            [w * 1.16, 0],
            [-w * 1.16, 0],
          ],
          side: [
            [-h, -l],
            [h, -l],
            [h * 1.1, 0],
            [-h * 1.1, 0],
          ],
        },
        gun,
      ),
      [0, -1, 0],
      { w: 0.07, deep: l * 0.7, ink: heat, wall: dark },
    ),
    0.02,
  );
const flock = (n: number, from: V3, to: V3, out: V3, h: number, k = 0.85): Solid => {
  const up = unit(sub(from, to)),
    right = unit(sub(out, up.map((v) => v * dot(out, up)) as unknown as V3)),
    size = Array.from({ length: n }, (_, i) => h * k ** i),
    whole = size.reduce((a, v) => a + v, 0);
  return add(
    ...size.map((s, i) =>
      pose(
        finlet(s),
        right,
        up,
        cross(right, up),
        mixv(from, to, (size.slice(0, i).reduce((a, v) => a + v, 0) + s / 2) / whole),
      ),
    ),
  );
};
const vane = (long: number): Solid => {
  const fin = chamfered(
    carve(
      {
        side: [
          [0.12, 0],
          [0.18, long * 0.5],
          [0.02, long],
          [-0.07, long],
          [-0.44, long * 0.62],
          [-0.12, 0],
        ],
        top: [
          [0.012, 0.19],
          [0.032, 0.02],
          [0.032, -0.2],
          [0.01, -0.46],
          [-0.01, -0.46],
          [-0.032, -0.2],
          [-0.032, 0.02],
          [-0.012, 0.19],
        ],
      },
      navy,
    ),
    0.008,
  );
  const [edge, blade] = cleave(fin, through([0, 0.12, 1], [0, long * 0.6, -0.17]), 0.03);
  return add(plated(blade, 0.008), plated(dye(edge, all, lemon), 0.008));
};

function wings(b: Blueprint): void {
  const shell = chamfered(
    carve(
      {
        front: [
          [0.3, 0.2],
          [0.95, 0.42],
          [2.1, -2.5],
          [1.64, -5.6],
          [0.98, -9.1],
          [0.34, -5.2],
          [-0.02, -1.9],
        ],
        side: [
          [-0.1, 0.42],
          [-0.5, 0.42],
          [-0.92, -2.2],
          [-0.8, -5.6],
          [-0.34, -9.1],
          [-0.16, -9.1],
          [0.06, -4.6],
        ],
        top: [
          [-0.1, -0.22],
          [0.3, 0.08],
          [2.1, -0.2],
          [2.12, -0.42],
          [0.85, -0.95],
          [-0.1, -0.5],
        ],
      },
      silver,
      [0.9, -3, -0.3],
    ),
    0.04,
  );
  const inside = (c: Cage): Cage =>
      facing(
        dye(c, (n) => n[2] > 0.3, navy),
        [0, 0, 1],
        0.14,
        0.05,
        0.75,
        0.4,
      ),
    [root, plate, tip] = steps(shell, 0.06, flat(-1.7, -0.5, 0.9), flat(-6.3, 0.5, 1.1)).map(
      inside,
    );
  b.armor(
    "sail",
    add(
      plated(facing(dye(root!, all, navy), [0.35, 0, -0.93], 0.12, 0.045, 0.75, 0.3), 0.026),
      plated(
        facing(
          facing(plate!, [0.4, 0, -0.9], 0.14, 0.05, 0.86, 0.4),
          [-0.4, 0, -0.9],
          0.12,
          0.05,
          0.86,
          0.4,
        ),
        0.028,
      ),
      plated(dye(tip!, all, navy), 0.022),
      core(shell, 0.09),
      flock(5, [2.0, -2.7, -0.3], [1.13, -8.3, -0.27], [1, 0, 0], 1.04),
    ),
    { mat: silver, name: "wing", marks: [tag(plate!, [0.4, 0, -0.9], "num/b/14", 0.8, 0, -0.9)] },
  );
}

function motors(b: Blueprint): void {
  const d: V3 = [-0.191, -0.491, -0.85],
    up: V3 = [0.191, 0.491, 0.85],
    mouth: V3 = [-0.185, -0.476, -0.824];
  const pod = chamfered(
    carve(
      {
        side: [
          [-0.4, -0.6],
          [0.4, -0.6],
          [0.56, 0],
          [0.46, 1.1],
          [0.26, 1.66],
          [-0.42, 0.98],
          [-0.48, 0.2],
        ],
        front: twin([
          [0.22, -0.6],
          [0.34, -0.05],
          [0.3, 0.9],
          [0.18, 1.66],
        ]),
      },
      silver,
    ),
    0.03,
  );
  const [belly, hood] = cleave(pod, through([0, -0.42, 1], [0, 0.3, 0.02]), 0.05),
    [nose, back] = steps(hood, 0.045, flat(0.86, 0, 0)),
    scoop = (c: Cage): Solid =>
      plated(
        dent(dye(c, all, navy), [0, 0.73, -0.685], { w: 0.06, deep: 0.24, ink: dark, wall: dark }),
        0.02,
      );
  b.armor(
    "motor",
    along(
      add(
        scoop(belly),
        scoop(nose!),
        plated(facing(back!, [1, 0, 0], 0.07, 0.035, 0.8, 0.1), 0.02),
        core(pod, 0.09),
      ),
      up,
      [0, 0.86, -0.5],
      [0, 0, 0],
    ),
    { mat: navy, name: "pod" },
  );
  b.frame("motor", along(duct(0.19, 0.34, 0.42), up, [0, 0.86, -0.5], [-0.103, -0.265, -0.459]), {
    h: 0.02,
    name: "exhaust",
  });
  for (const boat of [false, true]) b.nozzle("motor", mouth, d, 0.3, "back", boat);
}

function sword(b: Blueprint): void {
  const slope = 0.27,
    bevel = (c: Cage, dy: number, dz: number, at: V3): Cage =>
      [1, -1].reduce(
        (q, s) =>
          shave(q, through([s, -slope, (slope * dy) / dz], [s * at[0], at[1], at[2]]), keen),
        c,
      );
  const blank = carve(
    {
      side: [
        [1.16, 0.3],
        [3.2, 0.66],
        [5.9, 0.92],
        [7.27, 0.99],
        [5.7, -0.28],
        [2.3, -0.8],
        [1.16, -0.58],
      ],
      top: [
        [0.15, 1.1],
        [0.15, 4.4],
        [0.05, 7.3],
        [-0.05, 7.3],
        [-0.15, 4.4],
        [-0.15, 1.1],
      ],
    },
    navy,
  );
  const ground = bevel(
      bevel(blank, 0.52, 3.4, [0.015, -0.8, 2.3]),
      1.27,
      1.57,
      [0.015, -0.28, 5.7],
    ),
    parts = steps(
      ground,
      0.045,
      through([0, -0.55, 1], [0, 0, 5.1]),
      through([0, -0.55, 1], [0, 0, 2.7]),
    );
  const guard = chamfered(
    carve(
      {
        side: [
          [1.0, 0.94],
          [1.3, 1],
          [1.24, -0.3],
          [0.94, -1.12],
          [0.72, -1.06],
          [0.76, -0.3],
        ],
        front: twin([
          [0.08, 1],
          [0.24, 0.3],
          [0.24, -0.3],
          [0.08, -1.12],
        ]),
      },
      gun,
    ),
    0.03,
  );
  const steelwork = add(
    ...parts.map((q, i) =>
      plated(
        i === 1
          ? q
          : facing(facing(q, [1, 0, 0], 0.09, 0.04, 0.95, 0.2), [-1, 0, 0], 0.09, 0.04, 0.95, 0.2),
        0.012,
      ),
    ),
    flock(4, [0, 0.93, 6.3], [0, 0.6, 2.9], [0, 1, 0], 0.4, 1.17),
    plated(guard, 0.02),
  );
  const grip = add(
    turnZ(
      plated(
        rod(
          [
            [-0.92, 0.13],
            [0.96, 0.14],
          ],
          dark,
        ),
        0.014,
      ),
    ),
    turnZ(
      plated(
        rod(
          [
            [-1.08, 0.12],
            [-1.02, 0.2],
            [-0.86, 0.2],
            [-0.8, 0.14],
          ],
          keen,
        ),
        0.014,
      ),
    ),
  );
  const word = {
    ...tag(parts[1]!, [-1, 0, 0], "text/w/SKIPJACK", 1.5, 0.14, 0.06),
    up: [0, 1, 0] as V3,
  };
  b.armor("blade", steelwork, { mat: navy, h: 0.02, name: "keel blade", marks: [word] });
  b.armor("keel", along(steelwork, [-1, 0, 0], [0, -1, 0], [0, 0, 0]), {
    mat: navy,
    h: 0.02,
    name: "keel blade",
    marks: [
      {
        ...word,
        at: [-word.at[1], -word.at[2], word.at[0]],
        n: [-word.n[1], -word.n[2], word.n[0]],
        up: [-1, 0, 0],
      },
    ],
  });
  b.frame("blade", grip, { h: 0.02, name: "grip" });
  b.frame("keel", along(grip, [-1, 0, 0], [0, -1, 0], [0, 0, 0]), { h: 0.02, name: "grip" });
  b.muzzles.blade = { bone: "blade", at: [0, 0.987, 7.267] };
  const pylon = chamfered(
    carve(
      {
        front: twin([
          [0.24, 0.46],
          [0.4, 0.2],
          [0.34, -0.2],
        ]),
        side: [
          [0.12, 0.46],
          [-1.3, 0.4],
          [-1.5, 0.1],
          [-1.4, -0.2],
          [0.12, -0.2],
        ],
      },
      navy,
    ),
    0.035,
  );
  b.armor(
    "track",
    add(
      plated(pylon, 0.02),
      ...[0.3, -0.1].map((y) =>
        along(
          plated(
            chamfered(
              carve(
                {
                  front: [
                    [-1.1, -0.09],
                    [0.36, -0.09],
                    [0.36, 0.09],
                    [-1.1, 0.09],
                  ],
                  side: [
                    [-0.12, 0.1],
                    [0.12, 0.1],
                    [0.12, -0.1],
                    [-0.12, -0.1],
                  ],
                },
                steel,
              ),
              0.02,
            ),
            0.012,
          ),
          [0, 1, 0],
          [0, 0, 1],
          [0, y, -1.42],
        ),
      ),
    ),
    { mat: navy, name: "pylon" },
  );
}

function chest(b: Blueprint): void {
  const trunk = dent(
    chamfered(
      carve(
        {
          front: twin([
            [0.5, 1.78],
            [1.06, 1.66],
            [1.28, 1.2],
            [0.96, 0.3],
            [0.5, -0.2],
          ]),
          side: [
            [-0.8, 1.72],
            [0.4, 1.78],
            [0.86, 1.2],
            [0.76, 0.6],
            [0.42, -0.2],
            [-0.5, -0.2],
            [-0.94, 0.5],
            [-1.02, 1.3],
          ],
        },
        navy,
      ),
      0.05,
    ),
    [0, 1, 0],
    { w: 0.12, deep: 0.5, ink: gun, wall: dark },
  );
  b.armor("chest", add(plated(trunk, 0.026), sym(vent([0.2, 0.34, 4, gun], trunk, [1, -0.3, 0]))), {
    mat: navy,
    name: "trunk",
  });
  const prow = chamfered(
    carve(
      {
        front: [
          [0.03, 1.92],
          [0.34, 1.9],
          [1.06, 1.74],
          [1.4, 1.22],
          [1.06, 0.36],
          [0.4, -0.2],
          [0.03, -0.24],
        ],
        side: [
          [-0.1, 1.92],
          [0.5, 1.92],
          [1.36, 1.1],
          [1.36, 0.86],
          [0.62, -0.24],
          [-0.1, -0.24],
        ],
        top: [
          [0.03, 1.4],
          [0.12, 1.4],
          [0.56, 1.12],
          [1.4, 0.3],
          [1.4, -0.1],
          [0.03, -0.1],
        ],
      },
      silver,
      [0.5, 0.8, 0.3],
    ),
    0.035,
  );
  const [yoke, ...ribs] = steps(prow, 0.085, flat(0.52, -0.5), flat(0.2, -0.5), flat(-0.06, -0.5));
  b.armor(
    "chest",
    sym(
      add(
        plated(facing(yoke!, [0.35, 0.3, 0.88], 0.11, 0.045, 0.75, 0.3), 0.024),
        ...ribs.map((q) => plated(q, 0.018)),
        core(prow, 0.08, dark),
      ),
    ),
    { mat: silver, name: "prow" },
  );
  const scoop = chamfered(
    carve(
      {
        front: [
          [0.46, 1.5],
          [1.2, 1.4],
          [1.26, 1.72],
          [1.02, 2.12],
          [0.56, 2.2],
        ],
        side: [
          [-0.86, 1.4],
          [-0.9, 1.9],
          [0.24, 2.2],
          [0.78, 1.96],
          [0.62, 1.4],
        ],
      },
      navy,
      [0.85, 1.7, 0],
    ),
    0.035,
  );
  b.armor("chest", sym(add(plated(facing(scoop, [0, 0.1, 1], 0.08, 0.2, 0.7, 0.1), 0.02))), {
    mat: navy,
    name: "intake",
  });
  const spine = chamfered(
    carve(
      {
        front: twin([
          [0.24, 1.74],
          [0.4, 1.3],
          [0.34, 0.2],
          [0.14, -0.3],
        ]),
        side: [
          [-0.7, 1.74],
          [-0.96, 1.7],
          [-1.26, 1.1],
          [-1.16, 0.2],
          [-0.8, -0.3],
          [-0.6, -0.3],
        ],
      },
      silver,
    ),
    0.035,
  );
  b.armor(
    "chest",
    add(...steps(spine, 0.05, flat(0.9), flat(0.3)).map((q) => plated(q, 0.02)), core(spine, 0.07)),
    { mat: silver, name: "spine" },
  );
  b.frame("chest", aim(bell(0.52, 0.56, { petals: 10, hoops: 1 }), [0, -1, 0], [0, 1.3, -0.26]), {
    h: 0.02,
    name: "throat",
  });
  b.nozzle("chest", [0, 1.86, -0.26], [0, 1, 0], 0.44, "back", true);
}

function helm(b: Blueprint): void {
  const half = chamfered(
      carve(
        {
          side: [
            [-1.36, 0.92],
            [-0.2, 1.16],
            [0.5, 1],
            [1.16, 0.34],
            [0.86, -0.36],
            [0.24, -0.48],
            [-0.9, 0.16],
          ],
          front: [
            [0.03, 1.16],
            [0.14, 1.14],
            [0.42, 0.78],
            [0.5, 0.36],
            [0.4, -0.1],
            [0.16, -0.48],
            [0.03, -0.48],
          ],
          top: [
            [0.03, 1.16],
            [0.09, 1.14],
            [0.42, 0.44],
            [0.52, -0.1],
            [0.4, -0.76],
            [0.1, -1.36],
            [0.03, -1.36],
          ],
        },
        silver,
        [0.25, 0.4, 0],
      ),
      0.016,
    ),
    rise = 0.26;
  const [low, crown] = cleave(half, through([0, 1, rise], [0, 0.46, 1]), 0.13),
    [cheek, chin] = steps(low, 0.035, through([0, 1, 0.5], [0, -0.06, 0.86])),
    gills = steps(
      cheek!,
      0.05,
      through([0, 0.45, 1], [0, 0.3, 0.34]),
      through([0, 0.45, 1], [0, 0.3, 0.04]),
    );
  const slot = shave(shave(swollen(half, -0.04), [0, 1, rise, 0.72 + 0.04]), [
      0,
      -1,
      -rise,
      0.04 - 0.72,
    ]),
    light = shave(shave(slot, [0, 0.5, -1, -0.02]), [0.4, 0, 1, 1.08]);
  b.armor(
    "head",
    sym(
      add(
        plated(facing(crown, [0.7, 0.6, 0.3], 0.06, 0.03, 0.75, 0.08), 0.014),
        ...gills.map((q) => plated(q, 0.012)),
        plated(dye(chin!, all, navy), 0.012),
      ),
    ),
    { mat: silver, h: 0.016, name: "mask" },
  );
  b.frame(
    "head",
    sym(add(plated(dye(swollen(half, -0.09), all, dark), 0), plated(dye(light, all, eye), 0))),
    { h: 0.014, name: "light" },
  );
  b.armor(
    "head",
    plated(
      chamfered(
        carve(
          {
            side: [
              [-0.5, 1],
              [-0.24, 1.2],
              [0.4, 1.2],
              [0.74, 0.86],
            ],
            front: twin([
              [0.16, 1.2],
              [0.21, 0.86],
            ]),
          },
          navy,
        ),
        0.02,
      ),
      0.012,
    ),
    { mat: navy, h: 0.018, name: "crest mount" },
  );
  CREST.forEach(([name, , lean, long], i) => {
    b.armor(
      name,
      along(
        vane(long),
        [0, Math.cos(lean), -Math.sin(lean)],
        [0, Math.sin(lean), Math.cos(lean)],
        [0.105 - i * 0.07, 0, 0],
      ),
      { mat: navy, h: 0.018, name: "crest" },
    );
  });
}

function shoulders(b: Blueprint): void {
  const cap = chamfered(
    carve(
      {
        front: [
          [-0.24, -0.1],
          [-0.1, 0.36],
          [0.6, 0.4],
          [1, 0.1],
          [1.04, -0.3],
          [0.6, -0.34],
        ],
        side: twin([
          [0.3, 0.42],
          [0.62, 0.1],
          [0.58, -0.34],
        ]),
      },
      navy,
    ),
    0.04,
  );
  const roof = chamfered(
    carve(
      {
        front: [
          [-0.2, 0.28],
          [0.06, 0.66],
          [0.5, 0.68],
          [1.24, 0.16],
          [1.16, -0.02],
        ],
        top: [
          [-0.2, 0.62],
          [0.3, 0.95],
          [0.9, 0.7],
          [1.3, -0.4],
          [1.42, -1.6],
          [0.85, -1.3],
          [-0.2, -0.66],
        ],
      },
      silver,
      [0.5, 0.3, 0],
    ),
    0.04,
  );
  const [front, rear] = steps(roof, 0.05, through([0.3, 0, 1], [0.5, 0, -0.42]));
  const drop = chamfered(
    carve(
      {
        front: [
          [0.86, 0.04],
          [1.2, 0.04],
          [1.32, -0.34],
          [1.14, -1.3],
          [1.02, -1.3],
          [0.86, -0.4],
        ],
        side: [
          [0.6, 0.04],
          [-0.66, 0.04],
          [-1, -0.46],
          [-0.46, -1.3],
          [-0.26, -1.3],
          [0.5, -0.5],
        ],
      },
      silver,
      [1.05, -0.5, 0],
    ),
    0.035,
  );
  b.armor(
    "pauldron",
    add(
      plated(cap, 0.022),
      plated(facing(front!, [0.4, 0.9, 0], 0.1, 0.045, 0.8, 0.25), 0.024),
      plated(dye(rear!, all, navy), 0.024),
      core(roof, 0.08),
      plated(facing(drop, [1, 0.2, 0], 0.09, 0.04, 0.8, 0.2), 0.022),
    ),
    { mat: silver, name: "guard" },
  );
}

function arm(b: Blueprint): void {
  const upper = chamfered(
    carve(
      {
        front: [
          [-0.28, -0.42],
          [0.34, -0.42],
          [0.4, -0.9],
          [0.28, -1.76],
          [-0.22, -1.76],
          [-0.32, -0.9],
        ],
        side: [
          [-0.34, -0.42],
          [0.34, -0.42],
          [0.42, -0.9],
          [0.3, -1.76],
          [-0.3, -1.76],
          [-0.42, -0.9],
        ],
      },
      navy,
    ),
    0.04,
  );
  b.armor("shoulder", plated(facing(upper, [0, 0, 1], 0.08), 0.022), {
    mat: navy,
    name: "upper arm",
  });
  const fore = chamfered(
    carve(
      {
        front: [
          [-0.28, -0.2],
          [0.34, -0.2],
          [0.52, -0.8],
          [0.38, -1.98],
          [-0.24, -1.98],
          [-0.36, -0.8],
        ],
        side: [
          [-0.62, 0.36],
          [-0.36, 0.36],
          [0.36, -0.36],
          [0.46, -0.8],
          [0.32, -1.98],
          [-0.32, -1.98],
          [-0.66, -0.7],
        ],
        top: [
          [-0.36, 0.3],
          [0, 0.46],
          [0.52, 0.1],
          [0.52, -0.2],
          [0.1, -0.66],
          [-0.36, -0.4],
        ],
      },
      silver,
    ),
    0.035,
  );
  const [inner, outer] = cleave(fore, through([1, 0, -0.3], [0.04, 0, 0.2]), 0.07),
    [shell, cuff] = steps(outer, 0.045, flat(-1.5, 0, 0));
  b.armor(
    "elbow",
    add(
      plated(facing(shell!, [0.8, 0, 0.4], 0.09, 0.04, 0.75, 0.2), 0.022),
      plated(dye(cuff!, all, navy), 0.02),
      plated(dye(inner, all, navy), 0.02),
      core(fore, 0.08),
      flock(3, [0.24, -0.2, -0.54], [0.2, -1.7, -0.42], [0.4, 0, -0.92], 0.56),
    ),
    { mat: silver, name: "bracer" },
  );
  const box = chamfered(
      tower(navy, [
        [-2.55, 0.2, 0.26, 0.26, 0.08, 0.705],
        [-2.1, 0.26, 0.34, 0.34, 0.1, 0.705],
        [-0.9, 0.24, 0.3, 0.3, 0.1, 0.68],
        [-0.4, 0.08, 0.14, 0.14, 0.04, 0.6],
      ]),
      0.025,
    ),
    [stock, rim] = steps(box, 0.04, flat(-2.2));
  b.armor(
    "elbowL",
    add(
      plated(facing(stock!, [1, 0, 0], 0.07, 0.035, 0.8, 0.12), 0.018),
      plated(dye(rim!, all, lemon), 0.018),
    ),
    { mat: navy, name: "searchlight" },
  );
  b.frame(
    "elbowL",
    along(
      plated(
        rod(
          [
            [0, 0.17],
            [0.1, 0.13],
          ],
          lamp,
        ),
        0.01,
      ),
      [0, -1, 0],
      [0, 0, 1],
      [0.705, -2.5, 0],
    ),
    { h: 0.02, name: "lens" },
  );
  hand(b, { k: 0.791, back: navy, knuckle: steel });
  b.muzzles.lamp = { bone: "elbowL", at: [0.705, -2.598, 0] };
}

function hips(b: Blueprint): void {
  const block = chamfered(
    carve(
      {
        front: twin([
          [0.44, 0.36],
          [0.58, 0.06],
          [0.44, -0.5],
          [0.16, -1],
        ]),
        side: [
          [-0.5, 0.36],
          [0.5, 0.36],
          [0.62, 0.06],
          [0.48, -0.5],
          [0.16, -1],
          [-0.3, -1],
          [-0.6, -0.3],
        ],
      },
      navy,
    ),
    0.04,
  );
  const wedge = chamfered(
    carve(
      {
        front: twin([
          [0.24, 0.34],
          [0.32, 0],
          [0.12, -0.9],
          [0.04, -1.24],
        ]),
        side: [
          [0.3, 0.34],
          [0.6, 0.34],
          [0.84, 0.02],
          [0.52, -0.84],
          [0.28, -1.24],
          [0.2, -1.24],
        ],
      },
      silver,
    ),
    0.025,
  );
  b.armor("pelvis", add(plated(block, 0.024), plated(dye(wedge, all, gun), 0.018)), {
    mat: navy,
    name: "block",
  });
  abdomen(
    b,
    chamfered(
      carve(
        {
          front: twin([
            [0.48, 0.88],
            [0.58, 0.42],
            [0.46, -0.06],
          ]),
          side: [
            [-0.4, 0.88],
            [0.42, 0.88],
            [0.6, 0.42],
            [0.48, -0.06],
            [-0.4, -0.06],
          ],
        },
        navy,
      ),
      0.04,
    ),
    navy,
  );
  const lappet = chamfered(
    carve(
      {
        front: [
          [-0.3, 0.06],
          [0.4, 0.06],
          [0.54, -0.5],
          [0.42, -1.5],
          [-0.18, -0.8],
        ],
        side: [
          [-0.06, 0.06],
          [0.1, 0.06],
          [0.28, -0.4],
          [0.2, -1.5],
          [0.08, -1.5],
          [-0.03, -0.8],
        ],
      },
      silver,
    ),
    0.03,
  );
  b.armor("skirtF", plated(facing(lappet, [0, 0.2, 1], 0.09, 0.04, 0.8, 0.2), 0.02), {
    mat: silver,
    name: "front lappet",
  });
  hinge(b, "skirtF", 0.24, -0.04, 0.08);
  const stern = chamfered(
    carve(
      {
        front: twin([
          [0.32, 0.14],
          [0.5, -0.2],
          [0.4, -0.9],
          [0.1, -1.5],
        ]),
        side: [
          [0.08, 0.14],
          [-0.1, 0.14],
          [-0.36, -0.4],
          [-0.3, -0.9],
          [-0.12, -1.5],
          [0.06, -1.5],
        ],
      },
      navy,
    ),
    0.035,
  );
  b.armor("skirtB", plated(facing(stern, [0, 0, -1], 0.08, 0.04, 0.8, 0.2), 0.022), {
    mat: navy,
    name: "stern",
  });
  hinge(b, "skirtB", 0.28, 0.02, 0.08);
}

function thigh(b: Blueprint): void {
  const blank = chamfered(
    carve(
      {
        top: [
          [-0.44, 0.28],
          [-0.2, 0.58],
          [0.2, 0.66],
          [0.54, 0.4],
          [0.64, -0.06],
          [0.42, -0.58],
          [-0.34, -0.58],
          [-0.46, -0.2],
        ],
        side: [
          [-0.4, -0.26],
          [0.42, -0.26],
          [0.68, -0.94],
          [0.58, -2.6],
          [0.36, -3.68],
          [-0.36, -3.68],
          [-0.58, -2.5],
          [-0.6, -0.9],
        ],
        front: [
          [-0.36, -0.26],
          [0.42, -0.26],
          [0.64, -1],
          [0.52, -2.6],
          [0.36, -3.68],
          [-0.34, -3.68],
          [-0.44, -2.5],
          [-0.46, -0.9],
        ],
      },
      silver,
    ),
    0.04,
  );
  const [inner, outer] = cleave(blank, through([0.7, 0.24, 1], [0, -1.9, 0.1]), 0.06),
    [plate, hem] = steps(outer, 0.05, flat(-2.4, 0.7));
  b.armor(
    "hip",
    add(
      plated(facing(plate!, [0.5, 0, 0.86], 0.1, 0.045, 0.7, 0.3), 0.024),
      plated(dye(hem!, all, navy), 0.022),
      plated(facing(dye(inner, all, navy), [0, 0, -1], 0.09, 0.04, 0.8, 0.3), 0.024),
      core(blank, 0.09),
    ),
    { mat: silver, name: "cuisse" },
  );
}

function shin(b: Blueprint): void {
  const shield = chamfered(
    carve(
      {
        front: [
          [-0.05, 1],
          [0.15, 1],
          [0.54, -0.1],
          [0.64, -1.05],
          [0.44, -2.5],
          [0.17, -3.88],
          [-0.12, -3.88],
          [-0.36, -2.5],
          [-0.5, -1.05],
          [-0.42, -0.1],
        ],
        side: [
          [0.42, 1],
          [0.56, 1],
          [0.98, -0.1],
          [0.96, -1],
          [0.64, -2.5],
          [0.24, -3.88],
          [-0.06, -3.88],
          [-0.06, -0.6],
        ],
        top: [
          [-0.5, -0.06],
          [-0.5, 0.18],
          [0.02, 1],
          [0.12, 1],
          [0.64, 0.18],
          [0.64, -0.06],
        ],
      },
      silver,
    ),
    0.04,
  );
  const slant = (y: number): ReturnType<typeof through> => through([0, 1, -0.7], [0, y, 0.6]),
    [knee, plate, hem] = steps(shield, 0.055, slant(-0.36), slant(-2.5)),
    crest = shave(knee!, [0, 0, -1, -0.34]);
  b.armor(
    "knee",
    add(
      plated(crest, 0.022),
      plated(
        facing(
          facing(plate!, [0.8, 0, 0.6], 0.09, 0.045, 0.75, 0.25),
          [-0.8, 0, 0.6],
          0.09,
          0.045,
          0.75,
          0.25,
        ),
        0.024,
      ),
      plated(dye(hem!, all, navy), 0.022),
      core(shave(shield, [0, 1, 0, -0.5]), 0.09),
    ),
    { mat: silver, name: "greave" },
  );
  const calf = chamfered(
    carve(
      {
        top: [
          [-0.46, -0.08],
          [0.6, -0.08],
          [0.58, -0.34],
          [0.3, -0.78],
          [-0.24, -0.78],
          [-0.46, -0.4],
        ],
        side: [
          [-0.48, -0.4],
          [-0.08, -0.5],
          [-0.08, -3.7],
          [-0.32, -3.78],
          [-0.66, -2.3],
          [-0.8, -1.2],
        ],
        front: [
          [-0.36, -0.4],
          [0.42, -0.4],
          [0.6, -1.2],
          [0.48, -2.5],
          [0.24, -3.78],
          [-0.2, -3.78],
          [-0.38, -2.5],
          [-0.46, -1.2],
        ],
      },
      navy,
    ),
    0.04,
  );
  b.armor(
    "knee",
    add(
      plated(facing(calf, [0.8, 0, -0.6], 0.09, 0.04, 0.85, 0.3), 0.024),
      flock(3, [0.42, -0.5, -0.5], [0.34, -2.3, -0.5], [0.6, 0, -0.8], 0.66),
    ),
    { mat: navy, name: "calf" },
  );
  const fin = chamfered(
    carve(
      {
        front: twin([
          [0.14, -1.2],
          [0.28, -2],
          [0.26, -2.6],
          [0.14, -2.8],
        ]),
        side: [
          [-0.46, -1.2],
          [-0.72, -1.2],
          [-1.04, -2.1],
          [-0.98, -2.66],
          [-0.72, -2.84],
          [-0.4, -2.84],
        ],
      },
      silver,
    ),
    0.025,
  );
  b.armor("knee", plated(facing(fin, [0, 0.4, -0.9], 0.07, 0.035, 0.8, 0.12), 0.018), {
    mat: silver,
    name: "calf jet",
  });
  burner(b, "knee", [0, -2.949, -0.9], [0, -0.7, -0.714], 0.229, "leg");
}

function foot(b: Blueprint): void {
  const arch = chamfered(
    carve(
      {
        side: [
          [-0.48, -0.28],
          [-0.3, 0.14],
          [0.2, 0.28],
          [0.58, 0],
          [1.16, -0.6],
          [1.08, -0.88],
          [0.5, -0.9],
          [-0.12, -0.6],
        ],
        front: twin([
          [0.15, 0.28],
          [0.34, -0.16],
          [0.4, -0.62],
          [0.32, -0.9],
        ]),
      },
      navy,
    ),
    0.035,
  );
  const step = chamfered(
    carve(
      {
        side: [
          [0.24, 0.42],
          [0.4, 0.4],
          [0.92, -0.1],
          [1.34, -0.62],
          [1.2, -0.72],
          [0.4, -0.1],
        ],
        front: twin([
          [0.1, 0.42],
          [0.24, 0.1],
          [0.36, -0.5],
          [0.2, -0.72],
        ]),
      },
      silver,
    ),
    0.025,
  );
  const spur = chamfered(
    carve(
      {
        side: [
          [-0.2, 0.1],
          [-0.5, 0.2],
          [-0.94, -0.5],
          [-1, -0.88],
          [-0.72, -0.9],
          [-0.14, -0.5],
        ],
        front: twin([
          [0.1, 0.2],
          [0.17, -0.4],
          [0.08, -0.9],
        ]),
      },
      keen,
    ),
    0.02,
  );
  b.armor(
    "ankle",
    add(
      plated(facing(arch, [1, 0, 0], 0.07, 0.035, 0.85, 0.14), 0.02),
      plated(step, 0.018),
      plated(spur, 0.014),
    ),
    { mat: navy, name: "arch" },
  );
  const claw = chamfered(
      carve(
        {
          front: [
            [-0.2, 0.14],
            [0.14, 0.14],
            [0.24, -0.1],
            [0.2, -0.27],
            [-0.2, -0.27],
          ],
          side: [
            [-0.24, 0.16],
            [0.5, 0.12],
            [1.72, -0.2],
            [1.72, -0.27],
            [-0.24, -0.27],
          ],
          top: [
            [-0.2, -0.24],
            [0.24, -0.24],
            [0.24, 0.6],
            [0.02, 1.72],
            [-0.08, 1.72],
            [-0.2, 0.6],
          ],
        },
        navy,
      ),
      0.022,
    ),
    [point, root] = cleave(claw, through([0, -0.5, -1], [0, 0, 0.86]), 0.045);
  b.armor(
    "toe",
    sym(
      along(
        add(plated(dye(point, all, keen), 0.014), plated(root, 0.018)),
        [0, 1, 0],
        [0.2, 0, 0.98],
        [0.25, 0, 0],
      ),
    ),
    { mat: navy, name: "claws" },
  );
}

export function skimmer(b: Blueprint): void {
  const rim = Array.from({ length: 7 }, (_, i): [number, number] => [
      Math.sin((i * 2 * Math.PI) / 7),
      Math.cos((i * 2 * Math.PI) / 7),
    ]),
    slab = (r: number, k: number, top: number, low: number, ink: number): Cage =>
      chamfered(
        ribbed3(
          [
            [low, k],
            [(low + top) / 2 - 0.04, 1],
            [(low + top) / 2 + 0.04, 1],
            [top, k],
          ].map(([at, w]) => ({
            at: at!,
            p: rim.map(([x, z]): [number, number] => [x * r * w!, z * r * w!]),
          })),
          "y",
          ink,
        ),
        0.02,
      );
  const disc = slab(1.34, 0.72, 0.26, -0.2, navy),
    crown = slab(0.78, 0.8, 0.4, 0.2, silver);
  b.frame(
    "stone",
    add(
      plated(disc, 0.02),
      plated(facing(crown, [0, 1, 0], 0.12, 0.05, 0.9, 0.2), 0.018),
      ...rim.map((_, i) => {
        const a = ((i + 0.5) * 2 * Math.PI) / 7,
          out: V3 = [Math.sin(a), 0, Math.cos(a)];
        return pose(
          finlet(0.5),
          out,
          [-out[2], 0, out[0]],
          [0, 1, 0],
          [out[0] * 1.16, 0.03, out[2] * 1.16],
        );
      }),
    ),
    { h: 0.03, name: "skimming stone" },
  );
}

export function drifter(b: Blueprint): void {
  const heart = chamfered(
      rod(
        [
          [-1.02, 0.14],
          [-0.24, 0.74],
          [0.34, 0.74],
          [1.02, 0.2],
        ],
        lamp,
        6,
      ),
      0.03,
    ),
    cap = chamfered(
      rod(
        [
          [0.94, 0.46],
          [1.2, 0.54],
          [1.74, 0.14],
        ],
        navy,
        6,
      ),
      0.03,
    ),
    keel = chamfered(
      rod(
        [
          [-2.4, 0.05],
          [-1.5, 0.3],
          [-0.92, 0.22],
        ],
        navy,
        6,
      ),
      0.02,
    );
  const bar = (l: number, w: number): Solid =>
    plated(
      chamfered(
        carve(
          {
            side: [
              [0.12, -0.08],
              [0.2, l * 0.5],
              [0.1, l + 0.06],
              [-0.1, l + 0.06],
              [-0.06, -0.08],
            ],
            front: twin([
              [w, l + 0.06],
              [w, -0.08],
            ]),
          },
          navy,
        ),
        0.02,
      ),
      0.012,
    );
  const rib = add(
    along(bar(1.44, 0.07), [0, 0.86, -0.51], [0, 0.51, 0.86], [0, 0.1, 1.16]),
    along(bar(1.9, 0.07), [0, -0.88, -0.48], [0, -0.48, 0.88], [0, 0.14, 1.16]),
    flock(2, [0, -0.1, 1.2], [0, -1.2, 0.62], [0, -0.4, 0.92], 0.46),
  );
  b.frame(
    "lamp",
    add(plated(heart, 0.02), plated(cap, 0.018), plated(keel, 0.014), around(rib, "y", 4)),
    { h: 0.03, name: "drifting lamp" },
  );
}
