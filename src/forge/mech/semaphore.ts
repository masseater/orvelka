import {
  along,
  burner,
  burners,
  core,
  inset,
  lit,
  nuts,
  plates,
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
  shave,
  tag,
  through,
  toward,
  type Cage,
} from "#/forge/cage.ts";
import { tracer, wrapped } from "#/forge/joinery.ts";
import { HARD, M, hand } from "#/forge/kit.ts";
import type { Plane } from "#/forge/mesh.ts";
import {
  add,
  around,
  cyl,
  fine,
  flip,
  move,
  paint,
  patch,
  sym,
  tube,
  turn,
  type Solid,
} from "#/forge/sdf.ts";
import { flanks, hinge, skeleton } from "#/forge/skeleton.ts";
import { alongZ, join, mix, run, turnZ, turned } from "#/forge/turnery.ts";
import type { V2, V3 } from "#/vec.ts";

const {
  main,
  second: blue,
  accent: scarlet,
  frame,
  rubber,
  eye,
  trim: brass,
  gun,
  inner: leather,
  lamp: starboard,
  extra: yellow,
  more: navy,
  cloth: canvas,
  red: beacon,
  port: buntR,
  star: buntY,
  deck: buntW,
} = M;

export const SEMAPHORE = {
  ...HARD,
  [main]: { color: 0xdfe1e3, rough: 0.32, metal: 0 },
  [blue]: { color: 0x1c3b83, rough: 0.32, metal: 0 },
  [scarlet]: { color: 0xb8231c, rough: 0.34, metal: 0 },
  [eye]: { color: 0x9fe9ff, rough: 0.15, metal: 0, glow: 1 },
  [starboard]: { color: 0x2dffa0, rough: 0.2, metal: 0, glow: 1 },
  [yellow]: { color: 0x2349a0, rough: 0.36, metal: 0 },
  [navy]: { color: 0x272c39, rough: 0.42, metal: 0.2 },
  [canvas]: { color: 0xe6e7e8, rough: 0.6, metal: 0 },
  [beacon]: { color: 0xff3a24, rough: 0.2, metal: 0, glow: 1 },
  [buntR]: { color: 0xc4281f, rough: 0.6, metal: 0 },
  [buntY]: { color: 0xf0b21c, rough: 0.6, metal: 0 },
  [buntW]: { color: 0xe6e7e8, rough: 0.6, metal: 0 },
};

const LINK = 1.45;
export default function semaphore(): Blueprint {
  const b = new Blueprint("semaphore", 17, SEMAPHORE);
  b.joint("pelvis", "root", [0, 8.817, 0]);
  b.joint("waist", "pelvis", [0, 0.651, 0]);
  b.joint("chest", "waist", [0, 0.837, 0]);
  b.joint("neck", "chest", [0, 2.045, 0.093]);
  b.joint("head", "neck", [0, 0.418, 0.093]);
  b.pair("pauldron", "chest", [1.729, 1.729, -0.046]);
  b.pair("shoulder", "chest", [2.38, 1.395, -0.046]);
  b.pair("elbow", "shoulder", [0.127, -2.138, 0]);
  b.pair("wrist", "elbow", [0, -2.278, 0.021]);
  b.pair("fingers", "wrist", [-0.052, -0.787, 0]);
  b.pair("tips", "fingers", [0, -0.612, 0]);
  b.pair("hip", "pelvis", [0.911, -0.325, 0]);
  b.pair("knee", "hip", [0.052, -3.857, 0.051]);
  b.pair("cuff", "hip", [0.052, -3.857, 0.051]);
  b.pair("ankle", "knee", [0.051, -3.612, -0.082]);
  b.pair("toe", "ankle", [0, -0.669, 0.837]);
  b.pair("skirtF", "pelvis", [0.539, 0.353, 0.744]);
  b.pair("skirtS", "pelvis", [1.153, 0.316, 0]);
  b.joint("skirtB", "pelvis", [0, 0.335, -0.697]);
  b.joint("tailA", "head", [0.181, 0.574, -0.574]);
  b.joint("tailB", "tailA", [0, -0.786, -0.544]);
  b.joint("hoistA", "chest", [2.25, 2.101, -1.506]);
  b.joint("hoistB", "hoistA", [0, -LINK, 0]);
  b.joint("hoistC", "hoistB", [0, -LINK, 0]);
  b.joint("blade", "wristR", [0.437, -0.539, 0]);
  b.joint("flagR", "blade", [0, 0, 3.44]);
  b.joint("pole", "wristL", [-0.437, -0.539, 0]);
  b.joint("flagL", "pole", [0, 0, 3.44]);
  skeleton(b, 0.85);
  hips(b);
  skirts(b);
  belly(b);
  chest(b);
  back(b);
  wings(b);
  mantle(b);
  helm(b);
  plume(b);
  shoulders(b);
  arm(b);
  thigh(b);
  shin(b);
  foot(b);
  for (const [pole, flag, k] of [
    ["blade", "flagR", 1],
    ["pole", "flagL", -1],
  ] as const) {
    staff(b, pole);
    bunting(b, flag, k);
  }
  b.muzzles.blade = { bone: "blade", at: [0, 0, 8.647] };
  b.muzzles.bladeRoot = { bone: "blade", at: [0, 0, 0] };
  b.muzzles.gun = { bone: "blade", at: [0, 0, 8.089] };
  b.muzzles.gunL = { bone: "pole", at: [0, 0, 8.089] };
  b.muzzles.palm = { bone: "wristL", at: [0, -0.837, 0.279] };
  return b;
}

interface Slat {
  l: number;
  w: number;
  t: number;
  inks: readonly [root: number, body: number, edge: number];
}
const slat = ({ l, w, t, inks }: Slat): Solid => {
  const blank = chamfered(
    carve(
      {
        front: [
          [-w * 0.3, 0],
          [w * 0.34, -l * 0.04],
          [w * 0.56, l * 0.24],
          [w * 0.5, l * 0.95],
          [w * 0.36, l],
          [-w * 0.44, l * 0.7],
          [-w * 0.46, l * 0.3],
        ],
        side: [
          [-t * 0.7, -l * 0.04],
          [t * 0.7, -l * 0.04],
          [t, l * 0.24],
          [t * 0.4, l],
          [-t * 0.4, l],
          [-t, l * 0.24],
        ],
      },
      inks[1],
    ),
    Math.min(0.05, t * 0.4),
  );
  const at = (k: number): Plane => through([-0.3 * l, 0.8 * w, 0], [0, l * k, 0]);
  const [rest, edge] = cleave(blank, at(0.7), 0.045),
    [root, long] = cleave(rest, at(0.24), 0.045);
  const faced = (c: Cage): Cage =>
    [1, -1].reduce((q, s) => dent(q, [0, 0, s], inset(w * 0.1, t * 0.2)), c);
  return add(
    plated(faced(dye(root, () => true, inks[0])), 0.02),
    plated(faced(long), 0.025),
    plated(
      dye(edge, () => true, inks[2]),
      0.02,
    ),
    core(blank, t * 0.45),
  );
};

function hips(b: Blueprint): void {
  const apron = chamfered(
    carve(
      {
        front: twin([
          [0.3, 0.44],
          [0.42, 0.12],
          [0.36, -0.4],
          [0.1, -1.5],
        ]),
        side: [
          [0.3, 0.44],
          [0.64, 0.44],
          [0.9, 0.04, 0.3],
          [0.84, -0.42, 0.34],
          [0.5, -1.5],
          [0.3, -1.5],
        ],
      },
      main,
    ),
    0.045,
  );
  const [low, top] = cleave(apron, through([0, 1, 0.35], [0, -0.3, 0.8]), 0.05);
  b.armor(
    "pelvis",
    plates(
      0.028,
      dye(low, () => true, navy),
      dent(top, [0, 0, 1], inset(0.07, 0.04)),
    ),
    { mat: main, name: "apron" },
  );
  const rump = chamfered(
    carve(
      {
        front: twin([
          [0.5, 0.48],
          [0.72, 0.1],
          [0.5, -0.52],
          [0.2, -0.68],
        ]),
        side: [
          [-0.24, 0.48],
          [-0.76, 0.42],
          [-1.0, 0.02, 0.24],
          [-0.84, -0.5],
          [-0.6, -0.68],
          [-0.24, -0.68],
        ],
      },
      blue,
    ),
    0.06,
  );
  b.armor("pelvis", plated(dent(rump, toward([0, 0.2, -1], 0.9, 0.08), inset(0.07, 0.04)), 0.03), {
    mat: blue,
    name: "rump",
  });
}

function skirts(b: Blueprint): void {
  const front = chamfered(
    carve(
      {
        front: [
          [-0.28, 0.14],
          [0.42, 0.14],
          [0.74, -0.76],
          [0.5, -2.0],
          [0.32, -2.1],
          [-0.34, -0.8],
        ],
        side: [
          [0, 0.14],
          [0.16, 0.12],
          [0.38, -0.5, 0.3],
          [0.16, -2.1],
          [0.02, -2.1],
          [-0.06, -0.5],
        ],
      },
      main,
      [0.16, 0, 0],
    ),
    0.045,
  );
  const [low, top] = cleave(front, through([-0.5, 1, 0], [0.4, -1.1, 0]), 0.05);
  b.armor(
    "skirtF",
    add(
      plated(dent(top, [-0.3, 0, 1], inset(0.08, 0.04)), 0.028),
      plated(
        dye(low, () => true, blue),
        0.024,
      ),
      core(front, 0.05),
    ),
    { mat: main, name: "front" },
  );
  const fan = (l: number, w: number, tilt: number, out: number, inks: Slat["inks"]): Solid =>
    along(
      slat({ l, w, t: 0.11, inks }),
      [0.22 + out * 0.3, -1, -tilt],
      [1, 0.2, 0],
      [out, 0.1, -tilt * 0.5],
    );
  b.armor(
    "skirtS",
    add(
      fan(3.3, 1.0, -0.06, 0.08, [blue, blue, main]),
      fan(3.6, 0.94, 0.3, 0.26, [blue, blue, main]),
    ),
    { mat: blue, name: "fan" },
  );
  const house = chamfered(
    carve(
      {
        front: [
          [0, 0.3],
          [0.34, 0.3],
          [0.6, -0.1],
          [0.56, -0.62],
          [0, -0.5],
        ],
        side: [
          [0.48, 0.3],
          [0.62, -0.2],
          [0.3, -0.62],
          [-0.62, -0.62],
          [-0.8, -0.1],
          [-0.5, 0.3],
        ],
      },
      blue,
    ),
    0.06,
  );
  b.armor(
    "skirtS",
    add(
      plated(dent(house, [1, 0, 0], inset(0.1, 0.045)), 0.03),
      lit([0.05, 0.24], house, [1, 0.5, 0], 0, 0, -0.02),
      nuts(house, [1, 0, 0], 0.16, 0.04),
    ),
    { mat: blue, name: "mount" },
  );
  const tail = chamfered(
    carve(
      {
        front: [
          [0.06, 0.18],
          [0.52, 0.18],
          [0.8, -0.9],
          [0.64, -2.6],
          [0.46, -2.9],
          [0.1, -1.0],
        ],
        side: [
          [0.12, 0.18],
          [-0.04, 0.18],
          [-0.38, -0.6, 0.2],
          [-0.8, -2.9],
          [-0.66, -2.9],
          [-0.06, -0.8],
        ],
      },
      main,
      [0.44, 0, 0],
    ),
    0.045,
  );
  const [tip, root] = cleave(tail, through([0.4, 1, 0], [0.5, -1.7, 0]), 0.05);
  b.armor(
    "skirtB",
    sym(
      add(
        plated(dent(root, [0.5, 0.2, -0.85], inset(0.08, 0.04)), 0.028),
        plated(tip, 0.024),
        core(tail, 0.05),
      ),
    ),
    { mat: main, name: "tails" },
  );
  hinge(b, "skirtF", 0.34, -0.1, 0.1);
  hinge(b, "skirtB", 0.52, 0.08, 0.1);
}

function belly(b: Blueprint): void {
  const wrap = chamfered(
    carve(
      {
        front: twin([
          [0.56, 0.84],
          [0.6, 0.6],
          [0.42, 0.1],
          [0.24, 0],
        ]),
        side: [
          [-0.16, 0.84],
          [0.56, 0.84],
          [0.74, 0.58, 0.5],
          [0.54, 0],
          [-0.16, 0],
        ],
      },
      main,
    ),
    0.045,
  );
  const middle = shave(shave(wrap, [1, 0, 0, 0.16]), [-1, 0, 0, 0.16]),
    side = shave(shave(wrap, [-1, 0, 0, -0.21]), [0, 0, -1, -0.08]);
  b.armor(
    "waist",
    add(
      plated(
        dye(middle, () => true, blue),
        0.022,
      ),
      sym(plated(dent(side, [0.7, 0, 0.7], inset(0.07, 0.035)), 0.024)),
      core(wrap, 0.07),
    ),
    { mat: main, name: "abdomen" },
  );
}

function chest(b: Blueprint): void {
  const prow = chamfered(
    carve(
      {
        front: twin([
          [1.04, 2.1],
          [1.44, 1.62],
          [1.34, 1.02],
          [0.66, 0.18],
        ]),
        side: [
          [-0.1, 2.16],
          [0.4, 2.1, 0.36],
          [1.78, 1.1, 0.62],
          [1.62, 0.86, 0.62],
          [0.76, 0.18],
          [-0.1, 0.18],
        ],
        top: twin([
          [0.2, 1.9],
          [1.14, 0.86],
          [1.48, 0.26],
          [1.48, -0.1],
        ]),
      },
      main,
    ),
    0.06,
  );
  const half = shave(prow, [-1, 0, 0, -0.17]);
  const [inner, outer] = cleave(half, through([0.8, 0.5, -0.36], [0.98, 1.5, 0.7]), 0.05),
    [chin, brow] = cleave(inner, through([0, 1, 0.2], [0, 0.92, 1.6]), 0.05);
  b.armor(
    "chest",
    sym(
      add(
        plated(dent(brow, [0.3, 0.7, 0.7], inset(0.1, 0.04)), 0.036),
        plated(dent(chin, [0.6, -0.6, 0.6], { w: 0.09, deep: 0.11, ink: gun }), 0.028),
        plated(
          dye(outer, () => true, blue),
          0.032,
        ),
        nuts(brow, [0.3, 0.7, 0.7], 0.19, 0.04),
        vent([0.2, 0.22, 4, frame], chin, [0.6, -0.6, 0.6], 0, 0, -0.12),
      ),
    ),
    { mat: main, name: "breast" },
  );
  b.frame("chest", core(prow, 0.15), { name: "cavity" });
  const keel = chamfered(
    carve(
      {
        front: twin([
          [0.12, 2.0],
          [0.12, 0.14],
        ]),
        side: [
          [0.1, 2.0],
          [0.56, 2.0],
          [1.66, 1.16, 0.3],
          [1.52, 0.86, 0.3],
          [0.82, 0.14],
          [0.1, 0.14],
        ],
      },
      scarlet,
    ),
    0.028,
  );
  b.armor("chest", plated(dent(keel, [0, 0.6, 0.78], { w: 0.045, deep: 0.07, ink: eye }), 0.018), {
    mat: scarlet,
    name: "keel",
  });
  const collar = chamfered(
    carve(
      {
        front: [
          [0.46, 1.6],
          [0.98, 1.44],
          [1.3, 1.96],
          [1.26, 3.0],
          [1.02, 3.24],
          [0.62, 2.3],
        ],
        side: [
          [1.42, 1.44],
          [1.46, 1.78],
          [-0.7, 3.24],
          [-1.16, 3.1],
          [-1.1, 2.2],
          [0.5, 1.44],
        ],
      },
      blue,
    ),
    0.05,
  );
  b.armor(
    "chest",
    sym(
      add(
        plated(
          dent(dent(collar, [0.9, 0.2, 0], inset(0.12, 0.045)), [0, 0.8, 0.5], inset(0.07, 0.03)),
          0.03,
        ),
        core(collar, 0.08),
      ),
    ),
    { mat: blue, name: "collar" },
  );
  flanks(
    b,
    [
      [0.42, 0.3],
      [0.84, 0.3],
      [1.28, 1.0],
      [1.28, 1.2],
      [0.42, 1.2],
    ],
    [
      [0.38, 0.3],
      [0.54, 1.2],
      [-0.56, 1.2],
      [-0.42, 0.3],
    ],
    [0.24, 0.28, 5],
  );
}

function back(b: Blueprint): void {
  const pack = chamfered(
    carve(
      {
        front: twin([
          [0.5, 2.24],
          [0.84, 1.9],
          [0.84, 0.96],
          [0.46, 0.2],
        ]),
        side: [
          [-0.3, 2.24],
          [-0.92, 2.24],
          [-1.34, 1.6],
          [-1.24, 0.6],
          [-0.8, 0.2],
          [-0.3, 0.2],
        ],
      },
      main,
    ),
    0.07,
  );
  const column = shave(shave(pack, [1, 0, 0, 0.17]), [-1, 0, 0, 0.17]);
  b.armor(
    "chest",
    add(
      plated(
        dent(
          dye(column, () => true, navy),
          [0, 0.1, -1],
          { w: 0.05, deep: 0.05, ink: gun },
        ),
        0.022,
      ),
      sym(plated(dent(shave(pack, [-1, 0, 0, -0.215]), [0, 0.1, -1], inset(0.08, 0.04)), 0.03)),
      core(pack, 0.07),
      lit([0.045, 0.3], column, [0, 0.1, -1], 0, 0, -0.05),
    ),
    { mat: main, name: "pack" },
  );
  const pod = chamfered(
    carve(
      {
        front: [
          [0.34, 1.16],
          [0.66, 1.24],
          [1.16, 0.7],
          [1.02, -0.26],
          [0.28, -0.26],
          [0.16, 0.5],
        ],
        side: [
          [-0.6, 1.24],
          [-0.86, 1.24],
          [-1.66, 0.34],
          [-1.74, -0.26],
          [-0.66, -0.26],
        ],
      },
      blue,
      [0.62, 0, 0],
    ),
    0.055,
  );
  const [skirt, cowl] = cleave(pod, through([0, 1, -0.5], [0.6, 0.1, -1.4]), 0.05);
  b.armor(
    "chest",
    sym(
      add(
        plated(dent(cowl, [0, 0.66, -0.74], { w: 0.1, deep: 0.1, ink: gun }), 0.028),
        plated(
          dye(skirt, () => true, main),
          0.026,
        ),
        core(pod, 0.13),
        vent([0.2, 0.34, 4, frame], cowl, [0, 0.66, -0.74], 0, 0, -0.1),
      ),
    ),
    { mat: blue, name: "pods" },
  );
  burners(b, "chest", [0.576, -0.558, -1.841], [0, -0.765, -0.644], 0.344, "back", scarlet);
}

function wings(b: Blueprint): void {
  b.armor(
    "chest",
    sym(
      add(
        along(
          slat({ l: 5.8, w: 1.3, t: 0.15, inks: [blue, scarlet, main] }),
          [0.5, 1, -0.32],
          [0.24, 0.1, 1],
          [0.86, 1.72, -1.6],
        ),
        along(
          slat({ l: 4.4, w: 1.06, t: 0.13, inks: [blue, main, blue] }),
          [1.1, 0.86, -0.46],
          [0.3, 0.1, 1],
          [0.94, 1.5, -1.84],
        ),
      ),
    ),
    { mat: scarlet, name: "signal arms" },
  );
  const root = chamfered(
    carve(
      {
        front: [
          [0.5, 1.2],
          [1.0, 1.16],
          [1.3, 1.7],
          [1.16, 2.2],
          [0.7, 2.24],
          [0.44, 1.8],
        ],
        side: [
          [-1.1, 1.16],
          [-1.1, 2.24],
          [-1.7, 2.2],
          [-2.02, 1.7, 0.2],
          [-1.76, 1.16],
        ],
      },
      blue,
      [0.86, 0, 0],
    ),
    0.06,
  );
  b.armor("chest", sym(plated(dent(root, [0, 0.2, -1], inset(0.08, 0.04, gun)), 0.03)), {
    mat: blue,
    name: "arm roots",
  });
  const lamp = (ink: number): Solid => lit([0.055, 0.15, ink], root, [0, -0.2, -1], 0.2, 0, -0.03);
  b.frame("chest", add(lamp(beacon), flip(lamp(starboard))), { name: "side lights" });
}

function mantle(b: Blueprint): void {
  const lame = (
    bone: string,
    front: V2[],
    z: number,
    tip: number,
    marks: readonly string[] = [],
  ): void => {
    const y0 = Math.min(...front.map((q) => q[1])),
      c = chamfered(
        carve(
          {
            front,
            side: [
              [z - 0.1, 0.24],
              [z + 0.1, 0.24],
              [z + 0.13, y0 * 0.4],
              [z + 0.05, y0],
              [z - 0.05, y0],
              [z - 0.16, y0 * 0.4],
            ],
          },
          blue,
        ),
        0.045,
      );
    const [leaf, hem] = cleave(c, through([1, -0.25, 0], [0.56, -0.7, 0]), 0.05),
      [low, high] = cleave(leaf, through([0.5, 1, 0], [0, y0 * 0.72, 0]), 0.05);
    b.armor(
      bone,
      add(
        plated(dent(high, [0, 0, -1], inset(0.1, 0.035)), 0.028),
        plated(
          dye(low, () => true, tip),
          0.024,
        ),
        plated(
          dye(hem, () => true, main),
          0.024,
        ),
        core(c, 0.06),
      ),
      { mat: blue, name: "mantle", marks: marks.map((key) => tag(high, [0, 0, -1], key, 0.5)) },
    );
  };
  lame(
    "hoistA",
    [
      [-0.62, 0.16],
      [0.6, 0.24],
      [0.9, -0.5],
      [0.8, -1.5],
      [-0.44, -1.86],
      [-0.76, -0.6],
    ],
    -0.06,
    blue,
    ["num/w/12"],
  );
  lame(
    "hoistB",
    [
      [-0.6, 0],
      [0.62, 0.06],
      [0.9, -0.6],
      [0.74, -1.6],
      [-0.36, -1.96],
      [-0.72, -0.7],
    ],
    0.05,
    blue,
  );
  lame(
    "hoistC",
    [
      [-0.54, 0],
      [0.62, 0],
      [0.8, -0.7],
      [0.5, -1.9],
      [0.1, -2.4],
      [-0.62, -0.9],
    ],
    0.16,
    scarlet,
  );
}

function helm(b: Blueprint): void {
  const crown = chamfered(
    carve(
      {
        front: twin([
          [0.24, 1.26],
          [0.52, 1.0],
          [0.62, 0.56],
        ]),
        side: [
          [-0.9, 0.62],
          [-0.66, 0.94, 0.12],
          [0.5, 1.26, 0.2],
          [0.94, 0.7, 0.36],
          [0.94, 0.54],
          [-0.84, 0.52],
        ],
        top: twin([
          [0.14, 1.0],
          [0.52, 0.5],
          [0.62, 0],
          [0.44, -0.9],
        ]),
      },
      main,
    ),
    0.04,
  );
  const bill = chamfered(
    carve(
      {
        front: twin([
          [0.3, 0.78],
          [0.62, 0.62],
          [0.56, 0.5],
        ]),
        side: [
          [0.0, 0.78],
          [0.8, 0.78],
          [1.34, 0.56, 0.44],
          [1.3, 0.48, 0.44],
          [0.0, 0.5],
        ],
      },
      blue,
    ),
    0.03,
  );
  const crest = chamfered(
    carve(
      {
        front: twin([
          [0.05, 1.54],
          [0.09, 0.8],
        ]),
        side: [
          [-1.0, 0.7],
          [-1.16, 1.06],
          [0.46, 1.54],
          [0.74, 1.3],
          [0.92, 0.8],
          [0, 0.7],
        ],
      },
      scarlet,
    ),
    0.02,
  );
  b.armor(
    "head",
    add(
      plated(dent(crown, [0.6, 0.6, 0], inset(0.07, 0.03)), 0.02),
      plated(bill, 0.016),
      plated(crest, 0.014),
    ),
    { mat: main, name: "crown" },
  );
  b.frame(
    "head",
    add(
      plated(
        carve(
          {
            front: twin([
              [0.5, 0.62],
              [0.46, 0.26],
            ]),
            side: [
              [-0.5, 0.62],
              [0.8, 0.62],
              [0.86, 0.26, 0.4],
              [-0.5, 0.26],
            ],
            top: twin([
              [0.1, 0.92],
              [0.5, 0.54],
              [0.5, -0.5],
            ]),
          },
          gun,
        ),
        0.01,
      ),
      plated(
        carve(
          {
            front: twin([
              [0.45, 0.47],
              [0.4, 0.34],
            ]),
            side: [
              [-0.2, 0.47],
              [0.87, 0.47],
              [0.9, 0.34, 0.4],
              [-0.2, 0.34],
            ],
            top: twin([
              [0.1, 0.96],
              [0.48, 0.62],
              [0.48, 0.1],
            ]),
          },
          eye,
        ),
        0.01,
      ),
    ),
    { name: "visor" },
  );
  const jaw = chamfered(
    carve(
      {
        front: twin([
          [0.45, 0.34],
          [0.38, 0],
          [0.12, -0.26],
        ]),
        side: [
          [-0.34, 0.34],
          [0.86, 0.34, 0.5],
          [1.0, 0.04, 0.62],
          [0.64, -0.26],
          [0, -0.26],
          [-0.34, -0.04],
        ],
      },
      main,
    ),
    0.03,
  );
  b.armor("head", plated(jaw, 0.016), { mat: main, name: "jaw" });
  const cheek = chamfered(
    carve(
      {
        front: [
          [0.46, 0.7],
          [0.76, 0.68],
          [0.76, 0.06],
          [0.54, -0.14],
          [0.4, 0.06],
        ],
        side: [
          [0.44, 0.7],
          [0.66, 0.28],
          [0.4, -0.14],
          [-0.3, 0],
          [-1.1, 0.52],
          [-1.02, 0.7],
        ],
      },
      blue,
    ),
    0.03,
  );
  b.armor("head", sym(plated(dent(cheek, [1, 0, 0], inset(0.07, 0.03)), 0.016)), {
    mat: blue,
    name: "cheeks",
  });
}

function plume(b: Blueprint): void {
  const feather = (l: number, w: number, end: number): Solid => {
    const c = chamfered(
      carve(
        {
          front: twin([
            [w * 0.6, 0.06],
            [w, -l * 0.3],
            [end, -l],
          ]),
          side: [
            [-0.07, 0.06],
            [0.07, 0.06],
            [0.1, -l * 0.3],
            [0.03, -l],
            [-0.03, -l],
            [-0.12, -l * 0.3, 0.3],
          ],
        },
        scarlet,
      ),
      0.025,
    );
    return move(turn(plated(c, 0.018), 0.605, 0, 0), -0.181, 0, 0);
  };
  b.armor("tailA", feather(1.12, 0.26, 0.2), { mat: scarlet, name: "plume root" });
  b.armor("tailB", feather(2.3, 0.22, 0.03), { mat: scarlet, name: "plume" });
}

function shoulders(b: Blueprint): void {
  const blank = carve(
    {
      front: [
        [-0.16, 0.06],
        [0.04, 0.5],
        [1.62, 1.26],
        [1.96, 1.1],
        [1.64, 0.06],
      ],
      side: [
        [-1.02, 0.06],
        [-1.5, 0.9],
        [-1.3, 1.26],
        [-0.6, 1.24],
        [0.92, 0.5],
        [0.94, 0.06],
      ],
    },
    main,
  );
  const roof = chamfered(
    [1, -1].reduce(
      (c, s) => shave(c, through([0.62, 0.05, 0.78 * s], [1.6, 0, s > 0 ? 0.72 : -1.12])),
      blank,
    ),
    0.06,
  );
  const [inner, outer] = cleave(roof, through([0.9, -0.42, 0], [0.7, 0.5, 0]), 0.05),
    under = { w: 0.1, deep: 0.26, ink: gun };
  const [top, flare] = cleave(outer, through([0.9, 0.55, -0.2], [1.56, 0.94, -0.3]), 0.045);
  b.armor(
    "pauldron",
    add(
      ...[top, inner].map((c) =>
        plated(dent(dent(c, [-0.3, 1, 0.3], inset(0.1, 0.04)), [0, -1, 0], under), 0.032),
      ),
      plated(
        dye(flare, () => true, blue),
        0.028,
      ),
    ),
    { mat: main, name: "roof" },
  );
  const wall = chamfered(
    carve(
      {
        front: [
          [1.02, 0.14],
          [1.6, 0.14],
          [1.78, -0.3],
          [1.5, -1.34],
          [1.28, -1.6],
          [1.04, -0.8],
        ],
        side: [
          [-0.9, 0.14],
          [-0.96, -0.3],
          [-0.5, -1.2],
          [-0.2, -1.6],
          [0.1, -1.6],
          [0.5, -1.0],
          [0.84, -0.3],
          [0.78, 0.14],
        ],
      },
      blue,
    ),
    0.055,
  );
  const [point, face] = cleave(wall, through([0, 1, 0.35], [1.4, -0.86, 0]), 0.05);
  b.armor(
    "pauldron",
    add(
      plated(dent(face, [1, -0.2, 0], inset(0.1, 0.045)), 0.03),
      plated(point, 0.026),
      core(wall, 0.09),
      lit([0.06, 0.22], face, [1, 0.35, 0], 0, 0, -0.02),
    ),
    {
      mat: blue,
      name: "wall",
      marks: [tag(face, [1, -0.2, 0], "text/w/SEMAPHORE", 0.66, -0.14, -0.08)],
    },
  );
  b.frame(
    "pauldron",
    add(
      paint(move(cyl(0.3, -0.1, 0.8, "x", 0.04), 0, -0.28, 0), frame),
      plated(
        chamfered(
          carve(
            {
              front: [
                [0, 0.24],
                [1.3, 0.24],
                [1.3, -0.12],
                [0, -0.12],
              ],
              side: [
                [-0.68, 0.24],
                [0.6, 0.24],
                [0.5, -0.12],
                [-0.58, -0.12],
              ],
            },
            gun,
          ),
          0.05,
        ),
        0.02,
      ),
    ),
    { name: "boss" },
  );
}

function arm(b: Blueprint): void {
  const upper = chamfered(
    carve(
      {
        front: [
          [-0.24, -0.46],
          [0.32, -0.46],
          [0.46, -0.96],
          [0.4, -1.72],
          [-0.16, -1.72],
          [-0.28, -0.96],
        ],
        side: [
          [-0.32, -0.46],
          [0.32, -0.46],
          [0.4, -0.96],
          [0.3, -1.72],
          [-0.3, -1.72],
          [-0.4, -0.96],
        ],
      },
      navy,
    ),
    0.06,
  );
  b.armor("shoulder", plated(dent(upper, [1, 0, 0], inset(0.08, 0.04)), 0.028), {
    mat: navy,
    name: "upper arm",
  });
  const fore = chamfered(
    carve(
      {
        front: twin([
          [0.34, -0.3],
          [0.54, -0.8],
          [0.38, -2.0],
        ]),
        side: [
          [-0.38, -0.3],
          [0.36, -0.3],
          [0.56, -0.86, 0.2],
          [0.38, -2.0],
          [-0.38, -2.0],
          [-0.6, -0.86],
        ],
      },
      main,
    ),
    0.07,
  );
  const [cuff, bulk] = cleave(fore, through([0, 1, 0.3], [0, -1.6, 0]), 0.05);
  b.armor(
    "elbow",
    add(
      plated(dent(bulk, toward([0, 0.1, 1], 0.86, 0.08), inset(0.06, 0.035)), 0.032),
      plated(
        dye(cuff, () => true, blue),
        0.028,
      ),
      core(fore),
      vent([0.12, 0.2, 4], bulk, [0, 0, -1], 0, -0.1),
    ),
    { mat: main, name: "forearm" },
  );
  b.armor(
    "elbow",
    add(
      along(
        slat({ l: 3.2, w: 0.66, t: 0.08, inks: [blue, main, scarlet] }),
        [0.2, 1, -0.42],
        [1, -0.1, 0],
        [0.56, -1.9, 0.12],
      ),
      along(
        slat({ l: 2.3, w: 0.56, t: 0.07, inks: [blue, blue, main] }),
        [0.26, 1, -1.0],
        [1, -0.1, 0],
        [0.62, -1.84, -0.06],
      ),
    ),
    { mat: main, name: "signal blades" },
  );
  hand(b, { k: 0.78, back: main });
}

function thigh(b: Blueprint): void {
  const blank = chamfered(
    carve(
      {
        front: [
          [-0.4, -0.36],
          [0.44, -0.32],
          [0.72, -1.06],
          [0.56, -2.6],
          [0.38, -3.24],
          [-0.24, -3.24],
          [-0.4, -2.6],
          [-0.5, -0.96],
        ],
        side: [
          [-0.44, -0.36],
          [0.46, -0.32],
          [0.8, -1.14, 0.3],
          [0.62, -2.8, 0.3],
          [0.38, -3.24],
          [-0.3, -3.24],
          [-0.46, -2.56],
          [-0.54, -1.1],
        ],
      },
      main,
      [0.08, 0, 0],
    ),
    0.07,
  );
  const [low, top] = cleave(blank, through([0.55, 1, -0.3], [0.1, -1.4, 0]), 0.055);
  b.armor(
    "hip",
    add(
      plated(
        dye(top, () => true, navy),
        0.032,
      ),
      plated(dent(dent(low, [0.3, 0, 1], inset(0.09, 0.04)), [1, 0, 0], inset(0.1, 0.04)), 0.032),
      nuts(low, [1, 0, 0], 0.17, 0.04),
      core(blank),
    ),
    { mat: main, name: "thigh", marks: [tag(low, [1, 0, 0], "arrow/b", 0.3, 0, 0.2)] },
  );
}

function shin(b: Blueprint): void {
  const cap = chamfered(
    carve(
      {
        front: twin([
          [0.16, 1.24],
          [0.48, 0.36],
          [0.42, -0.36],
          [0.08, -1.1],
        ]),
        side: [
          [0.3, 1.24],
          [0.5, 1.24],
          [1.18, 0.16, 0.44],
          [0.92, -1.1],
          [0.54, -1.1],
          [0.34, 0],
        ],
      },
      blue,
    ),
    0.05,
  );
  const [spur, shield] = cleave(cap, through([0, 1, 0.4], [0, -0.2, 0.9]), 0.05);
  b.armor(
    "knee",
    add(
      plated(
        [1, -1].reduce((c, s) => dent(c, [0.3 * s, 0.4, 0.8], inset(0.07, 0.035)), shield),
        0.028,
      ),
      plated(
        dye(spur, () => true, main),
        0.026,
      ),
      core(cap),
    ),
    { mat: blue, name: "knee" },
  );
  const shell = chamfered(
    carve(
      {
        front: twin([
          [0.38, -0.56],
          [0.66, -1.26],
          [0.6, -1.9],
          [0.34, -3.2],
        ]),
        side: [
          [-0.36, -0.56],
          [0.46, -0.62],
          [0.88, -1.36, 0.36],
          [0.76, -2.0, 0.36],
          [0.36, -3.2],
          [-0.28, -3.2],
          [-0.64, -2.6],
          [-0.92, -1.8],
          [-0.84, -1.16],
        ],
      },
      main,
      [0.03, 0, 0],
    ),
    0.075,
  );
  const strip = shave(shave(shave(shell, [1, 0.03, 0, 0.13]), [-1, 0.03, 0, 0.09]), [0, 0, -1, 0]);
  const sides = [1, -1].map((k) =>
    cleave(
      shave(shell, k > 0 ? [-1, 0.03, 0, -0.18] : [1, 0.03, 0, -0.14]),
      through([0, 1, -0.5], [0, -2.3, 0]),
      0.05,
    ),
  );
  b.armor(
    "knee",
    add(
      plated(
        dye(strip, () => true, blue),
        0.022,
      ),
      core(shell, 0.11),
      ...sides.flatMap(([low, high], i) => [
        plated(dent(high, [i ? -1 : 1, 0, 0], inset(0.1, 0.045)), 0.028),
        plated(low, 0.028),
      ]),
      vent([0.16, 0.28, 4], sides[0]![1], [1, 0, 0], 0.12, 0.06, -0.045),
    ),
    {
      mat: main,
      name: "shin",
      marks: [tag(sides[0]![0], [1, 0, 0], "chev/b/2", 0.22, 0, -0.2, -90)],
    },
  );
  const boost = chamfered(
    carve(
      {
        front: twin([
          [0.22, -1.2],
          [0.36, -1.6],
          [0.36, -2.4],
        ]),
        side: [
          [-0.6, -1.16],
          [-0.86, -1.2],
          [-1.24, -1.7],
          [-1.2, -2.42],
          [-0.56, -2.42],
        ],
      },
      blue,
      [0.028, 0, 0],
    ),
    0.05,
  );
  b.armor(
    "knee",
    add(
      plated(dent(boost, [0, 0, -1], { w: 0.08, deep: 0.06, ink: gun }), 0.028),
      core(boost, 0.08),
    ),
    { mat: blue, name: "booster" },
  );
  burner(b, "knee", [0.028, -2.754, -1.153], [0, -0.94, -0.34], 0.288, "leg");
  b.armor(
    "knee",
    add(
      along(
        slat({ l: 2.5, w: 0.62, t: 0.08, inks: [blue, main, scarlet] }),
        [0.2, 1, -0.9],
        [1, -0.1, 0.1],
        [0.7, -2.4, -0.16],
      ),
      along(
        slat({ l: 1.8, w: 0.5, t: 0.07, inks: [blue, blue, main] }),
        [0.26, 0.5, -1],
        [1, -0.1, 0.1],
        [0.74, -2.5, -0.3],
      ),
    ),
    { mat: main, name: "heel wings" },
  );
}

function foot(b: Blueprint): void {
  const guard = chamfered(
    carve(
      {
        front: twin([
          [0.16, 0.7],
          [0.46, 0.1],
          [0.42, -0.36],
          [0.2, -0.56],
        ]),
        side: [
          [0.46, 0.66],
          [0.62, 0.66],
          [1.04, -0.08, 0.42],
          [1.02, -0.56],
          [0.42, -0.56],
        ],
      },
      blue,
    ),
    0.045,
  );
  b.armor(
    "ankle",
    add(
      plated(
        [1, -1].reduce((c, s) => dent(c, [0.4 * s, 0.5, 0.7], inset(0.07, 0.035)), guard),
        0.024,
      ),
      core(guard, 0.07),
    ),
    { mat: blue, name: "shield" },
  );
  const heel = chamfered(
    carve(
      {
        front: twin([
          [0.24, 0],
          [0.4, -0.4],
          [0.3, -0.86],
        ]),
        side: [
          [-0.2, 0],
          [-0.6, -0.1],
          [-1.2, -0.86],
          [-0.78, -0.86],
          [-0.06, -0.5],
        ],
      },
      navy,
    ),
    0.045,
  );
  const pad = carve(
    {
      front: twin([
        [0.27, -0.8],
        [0.25, -1.02],
      ]),
      side: [
        [-1.18, -0.8],
        [-1.12, -1.02],
        [-0.74, -1.02],
        [-0.72, -0.8],
      ],
    },
    rubber,
  );
  b.armor(
    "ankle",
    add(plated(dent(heel, [0, 0.6, -0.8], inset(0.08, 0.035)), 0.026), plated(pad, 0.02)),
    { mat: navy, name: "heel" },
  );
  const plan: V2[] = [
    [0.06, -0.5],
    [0.5, -0.5],
    [0.66, 0.1],
    [0.52, 1.66],
    [0.36, 1.86],
    [0.24, 1.74],
    [0.06, 0.5],
  ];
  const prong = chamfered(
    carve(
      {
        front: [
          [0.06, 0.42],
          [0.24, 0.42],
          [0.62, 0.02],
          [0.66, -0.2],
          [0.06, -0.2],
        ],
        side: [
          [-0.5, 0.34],
          [-0.2, 0.42],
          [0.9, 0.16],
          [1.86, -0.14],
          [1.84, -0.2],
          [-0.5, -0.2],
        ],
        top: plan,
      },
      main,
    ),
    0.04,
  );
  const [claw, rear] = cleave(prong, through([0, 0.4, -1], [0.3, 0, 0.72]), 0.05);
  const sole = carve(
    {
      front: [
        [0.08, -0.16],
        [0.62, -0.16],
        [0.58, -0.351],
        [0.08, -0.351],
      ],
      side: [
        [-0.46, -0.16],
        [-0.4, -0.351],
        [1.64, -0.351],
        [1.8, -0.16],
      ],
      top: plan.map(([x, z]): V2 => [x, z - 0.05]),
    },
    rubber,
  );
  b.armor(
    "toe",
    sym(
      add(
        plated(dent(rear, [0.4, 1, 0], inset(0.07, 0.035)), 0.026),
        plated(
          dye(claw, () => true, navy),
          0.024,
        ),
        plated(sole, 0.02),
      ),
    ),
    { mat: main, name: "toe" },
  );
}

function staff(b: Blueprint, bone: string): void {
  b.armor(
    bone,
    add(
      alongZ(
        [
          [0, -1.7],
          [0.05, -1.66, 0.02],
          [0.2, -1.2, 0.04],
          [0.2, -1.06, 0.03],
          [0, -1.02],
        ],
        gun,
      ),
      alongZ(
        [
          [0, -1.06],
          [0.13, -1.06],
          [0.145, -0.1],
          [0.13, 0.9],
          [0, 0.9],
        ],
        leather,
      ),
      alongZ(
        [
          [0, 0.86],
          [0.19, 0.86, 0.02],
          [0.24, 1.0, 0.03],
          [0.2, 1.3, 0.03],
          [0, 1.3],
        ],
        gun,
      ),
      alongZ(
        [
          [0, 1.26],
          [0.13, 1.26],
          [0.12, 7.3],
          [0, 7.3],
        ],
        main,
      ),
      alongZ(
        [
          [0.05, 3.0],
          [0.19, 3.0, 0.02],
          [0.19, 3.2, 0.02],
          [0.05, 3.2],
        ],
        gun,
      ),
      alongZ(
        [
          [0.05, 1.5],
          [0.142, 1.5, 0.01],
          [0.142, 2.9, 0.01],
          [0.05, 2.9],
        ],
        blue,
      ),
    ),
    { mat: main, h: 0.018, name: `${bone} staff` },
  );
  const blade = chamfered(
    carve(
      {
        top: twin([
          [0.05, 7.2],
          [0.09, 7.6],
          [0.03, 8.9],
        ]),
        side: [
          [7.1, 0.16],
          [7.5, 0.44],
          [8.0, 0.32],
          [8.95, 0.02],
          [8.95, -0.02],
          [8.0, -0.2],
          [7.5, -0.26],
          [7.1, -0.16],
        ],
      },
      main,
    ),
    0.02,
  );
  const [spine, edge] = cleave(blade, through([0, 1, 0.12], [0, 0.96, 0]), 0.03);
  b.armor(
    bone,
    add(
      plated(edge, 0.012),
      plated(
        dye(spine, () => true, gun),
        0.014,
      ),
      alongZ(
        [
          [0, 6.8],
          [0.16, 6.8, 0.02],
          [0.24, 7.0, 0.03],
          [0.22, 7.34, 0.03],
          [0, 7.34],
        ],
        gun,
      ),
    ),
    { mat: main, h: 0.016, name: `${bone} head` },
  );
}

function bunting(b: Blueprint, bone: string, k: number): void {
  const Y0 = 0.17,
    Y1 = 3.9,
    Z0 = -0.24,
    Z1 = 4.0;
  const wave = (y: number, z: number): number =>
    Math.max(0, (y - Y0) / (Y1 - Y0)) ** 0.75 *
    (0.44 * Math.sin(1.5 * y + 0.36 * z + 0.5) + 0.13 * Math.sin(3.1 * y - 0.9 * z + 1.1));
  const at = (y: number, z: number, out = 0): V3 => {
    const e = 0.01,
      dy = (wave(y + e, z) - wave(y - e, z)) / (2 * e),
      dz = (wave(y, z + e) - wave(y, z - e)) / (2 * e),
      l = Math.hypot(1, dy, dz);
    return [k * wave(y, z) + out / l, k * y - (k * k * dy * out * k) / l, z - (k * dz * out) / l];
  };
  const lay = (p: number, s: number): V2 => {
    const wide = s * Math.max(0.012, Math.min(p, 2 - p)),
      a = (p + wide) / 2,
      c = (p - wide) / 2;
    return [mix(Y0, Y1, a), mix(Z1, Z0, c)];
  };
  const u = join(run(0, 1, 18, 1), run(1, 2, 18, 1)),
    v = run(-1, 1, 30),
    ink = (p: number): number => (p < 1 ? buntY : buntR);
  const edge = (a: V2, c: V2, n: number): V3[] =>
    Array.from({ length: n + 1 }, (_, i) => at(mix(a[0], c[0], i / n), mix(a[1], c[1], i / n)));
  const line = (a: V2, c: V2, r: number, mat: number, n = 22): Solid =>
    paint(tube(edge(a, c, n), r), mat);
  const I = 0.2;
  b.armor(
    bone,
    add(
      patch((p, s) => at(...lay(p, s), k * 0.025), {
        u,
        v,
        ink,
        flip: k < 0,
        t: 0.05,
        twin: true,
        edge: buntR,
      }),
      line([Y0, Z0], [Y0, Z1], 0.035, buntY, 4),
      line([Y0, Z1], [Y1, Z1], 0.035, buntY),
      line([Y1, Z1], [Y1, Z0], 0.035, buntR, 6),
      line([Y1, Z0], [Y0, Z0], 0.035, buntR),
    ),
    { mat: buntY, h: 0.024, name: `${bone} bunting` },
  );
  b.frame(
    bone,
    add(
      alongZ(
        [
          [0, Z0],
          [0.19, Z0, 0.02],
          [0.2, Z0 + 0.3],
          [0.2, Z1 - 0.3],
          [0.19, Z1, 0.02],
          [0, Z1],
        ],
        canvas,
      ),
      ...[Z0 + 0.06, (Z0 + Z1) / 2 - 0.05, Z1 - 0.16].map((z) =>
        alongZ(
          [
            [0.1, z],
            [0.235, z, 0.02],
            [0.235, z + 0.1, 0.02],
            [0.1, z + 0.1],
          ],
          brass,
        ),
      ),
      fine(
        add(
          line([Y0 + I, Z1 - I], [Y1 - I, Z1 - I], 0.052, buntY),
          line([Y0, Z0], [Y1, Z1], 0.05, buntR),
          line([Y0 + I, Z0 + I], [Y1 - I, Z0 + I], 0.052, buntR),
          line([Y1 - I, Z0 + I], [Y1 - I, Z1 - I], 0.052, buntR, 6),
        ),
        1,
      ),
    ),
    { h: 0.018, name: `${bone} sleeve` },
  );
}

export function broadside(b: Blueprint): void {
  b.frame(
    "salvo",
    turnZ(
      add(
        turned(
          [
            [0, -2.2],
            [0.54, -2.2, 0.02],
            [0.84, -1.84, 0.12],
            [0.89, -1.5],
            [0, -1.5],
          ],
          brass,
        ),
        tracer(0.2, -2.2),
        turned(
          [
            [0, -1.54],
            [0.92, -1.54, 0.01],
            [0.92, -0.84],
            [0, -0.84],
          ],
          navy,
        ),
        ...[-1.34, -1.06].map((y) =>
          turned(
            [
              [0.84, y - 0.1],
              [0.985, y - 0.07, 0.02],
              [0.985, y + 0.07, 0.02],
              [0.84, y + 0.1],
            ],
            brass,
          ),
        ),
        wrapped(0.92, -0.86, 0.16, {
          cols: 8,
          rows: 2,
          n: 2,
          ink: (c, r) => ((c + r) % 2 ? blue : main),
        }),
        turned(
          [
            [0, 0.14],
            [0.92, 0.14],
            [0.92, 0.5],
            [0, 0.5],
          ],
          yellow,
        ),
        turned(
          [
            [0, 0.48],
            [0.92, 0.48, 0, 0.16],
            [0.33, 2.36],
            [0, 2.36],
          ],
          scarlet,
        ),
        turned(
          [
            [0, 2.3],
            [0.38, 2.3, 0.02],
            [0.34, 2.5, 0.02],
            [0.24, 2.54],
            [0.16, 2.86, 0.05],
            [0, 2.9],
          ],
          brass,
        ),
      ),
    ),
    { h: 0.03, name: "broadside shell" },
  );
}

export function signal(b: Blueprint): void {
  const ribbon = (a: number, mat: number, l: number): Solid =>
    patch(
      (u, v) => {
        const w = (u - 0.5) * 0.3,
          q = 0.2 + 0.2 * v,
          y = -1.2 - l * v,
          k = a + Math.sin(v * 5 + a) * 0.22;
        return [Math.sin(k) * q + Math.cos(k) * w, y, Math.cos(k) * q - Math.sin(k) * w];
      },
      { u: run(0, 1, 1), v: run(0, 1, 6), t: 0.05, twin: true, lip: 0, ink: () => mat },
    );
  b.frame(
    "flare",
    turnZ(
      add(
        turned(
          [
            [0, -1.3],
            [0.3, -1.3, 0.02],
            [0.4, -1.22, 0.02],
            [0.4, -1.08, 0.02],
            [0.33, -1.02],
            [0, -1.02],
          ],
          brass,
        ),
        turned(
          [
            [0, -1.04],
            [0.35, -1.04],
            [0.35, 0.56],
            [0, 0.56],
          ],
          scarlet,
        ),
        ...[-0.78, 0.26].map((y) =>
          turned(
            [
              [0.3, y - 0.12],
              [0.362, y - 0.12],
              [0.362, y + 0.12],
              [0.3, y + 0.12],
            ],
            main,
          ),
        ),
        turned(
          [
            [0.3, -0.5],
            [0.362, -0.5],
            [0.362, -0.02],
            [0.3, -0.02],
          ],
          yellow,
        ),
        turned(
          [
            [0.24, 0.5],
            [0.4, 0.52, 0.02],
            [0.46, 0.74, 0.02],
            [0.4, 0.78, 0.01],
            [0.24, 0.7],
          ],
          brass,
        ),
        turned(
          [
            [0, 0.6],
            [0.3, 0.6],
            [0.4, 0.96, 0.16],
            [0.26, 1.44, 0.1],
            [0, 1.66],
          ],
          beacon,
        ),
        paint(
          around(
            tube(
              [
                [0, 0.72, 0.42],
                [0, 1.02, 0.47],
                [0, 1.4, 0.33],
              ],
              0.028,
            ),
            "y",
            4,
          ),
          brass,
        ),
        ribbon(0, buntR, 1.5),
        ribbon(2.09, buntY, 1.2),
        ribbon(4.19, buntW, 1.7),
      ),
    ),
    { h: 0.03, name: "signal flare" },
  );
}
