import {
  all,
  along,
  burner,
  burners,
  core,
  facing,
  flat,
  inlay,
  inset,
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
  dent,
  dye,
  plated,
  ribbed3,
  shave,
  swollen,
  tag,
  through,
  toward,
  type Cage,
} from "#/forge/cage.ts";
import { HARD, M, hand } from "#/forge/kit.ts";
import { flatRump, skirtPin } from "#/forge/limbs.ts";
import { add, cyl, move, paint, scale, sym, turn, type Solid } from "#/forge/sdf.ts";
import { abdomen, flanks, hinge, skeleton } from "#/forge/skeleton.ts";
import type { V2, V3 } from "#/vec.ts";

const { main, second: coal, accent: tyre, frame, eye, trim: silver, white } = M;

export const FENDER = {
  ...HARD,
  [main]: { color: 0xdc620c, rough: 0.42, metal: 0 },
  [coal]: { color: 0x2b2d32, rough: 0.58, metal: 0.06 },
  [tyre]: { color: 0x17181b, rough: 0.84, metal: 0 },
  [silver]: { color: 0xaeb2b7, rough: 0.36, metal: 0.8 },
  [white]: { color: 0xe9e4d8, rough: 0.5, metal: 0 },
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
  collar(b);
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

interface Mount {
  dir: V3;
  face: V3;
  at: V3;
}
interface Slab {
  rows: readonly (readonly [y: number, w: number])[];
  pitch: number;
  cuts: readonly (readonly [y: number, k: number, line?: boolean])[];
  inks: readonly number[];
  rim?: number;
  crown?: readonly [slope: number, y: number];
}
const blank = ({ rows, pitch, crown }: Slab): Cage => {
  const c = ribbed3(
    rows.map(([at, w]) => ({
      at,
      p: [
        [-w, 0],
        [-w * 0.12, w * pitch],
        [w * 0.12, w * pitch],
        [w, 0],
        [w * 0.84, -w * 0.2],
        [-w * 0.84, -w * 0.2],
      ],
    })),
    "y",
    main,
  );
  return chamfered(
    crown ? shave(c, [0, crown[0] < 0 ? -1 : 1, -Math.abs(crown[0]), crown[1]]) : c,
    0.05,
  );
};
const slat = (c: Cage, ink: number, rim: number): Solid =>
  ink === tyre
    ? plated(swollen(dye(c, all, tyre), 0.045), 0.035)
    : plated(
        facing(
          dent(dye(c, all, ink), toward([0, 0, 1], 0.55, 0.4), inset(rim, 0.045)),
          [0, 0, -1],
          rim,
          0.05,
          0.9,
          0.3,
        ),
        0.03,
      );
const slab = (o: Slab): Solid =>
  add(
    core(blank(o), 0.1),
    ...[1, -1].flatMap((s) => {
      const half = shave(blank(o), [-s, 0, 0, -0.012]),
        cuts = o.cuts.map(([y, k]) => through([s * k, 1, 0], [0, y, 0]));
      return [
        ...steps(half, 0.08, ...cuts).map((c, i) => slat(c, o.inks[i]!, o.rim ?? 0.13)),
        ...o.cuts.flatMap(([, , line], i) =>
          line ? [inlay(half, cuts[i]!, white, 0.02, 0.09)] : [],
        ),
      ];
    }),
  );
const mount = (
  b: Blueprint,
  bone: string,
  name: string,
  o: Slab,
  { dir, face, at }: Mount,
  more: Parameters<Blueprint["armor"]>[2] = {},
): void => b.armor(bone, along(slab(o), dir, face, at), { mat: main, h: 0.022, name, ...more });
const vee = (y: number, k = 0.55): Cut => through([-k, 1, 0], [0, y, 0]);
const halved = (c: Cage, gap = 0.012): Cage => shave(c, [-1, 0, 0, -gap]);

const sector = (R: number, r: number, t: number, i: number, ink: number, g = 0.03): Cage => {
  const a = (i * Math.PI) / 4,
    s = Math.sin(a),
    c = Math.cos(a),
    k = Math.tan(Math.PI / 8),
    m = Math.SQRT1_2;
  const at = (u: number, v: number): V2 => [c * u + s * v, c * v - s * u];
  const block = carve(
    {
      front: [at(-r * k + g, r), at(-R * k + g, R), at(R * k - g, R), at(r * k - g, r)],
      side: [
        [-t, 9],
        [t, 9],
        [t, -9],
        [-t, -9],
      ],
    },
    ink,
  );
  return [1, -1].reduce(
    (q, z) =>
      shave(shave(q, [s * m, c * m, z * m, (R + t * 0.3) * m]), [
        -s * m,
        -c * m,
        z * m,
        (-r + t * 0.5) * m,
      ]),
    block,
  );
};
const hoop = (R: number, r: number, t: number): Solid =>
  add(
    ...[0, 1, 2, 3, 4, 5, 6, 7].flatMap((i) => {
      const c = chamfered(sector(R, r, t, i, main), 0.03),
        a = (i * Math.PI) / 4,
        on = (n: V3, _: V3, size: number): boolean =>
          size > 0.1 && (Math.abs(n[2]) > 0.95 || n[0] * Math.sin(a) + n[1] * Math.cos(a) > 0.95);
      return [
        plated(dent(c, on, inset((R - r) * 0.1, 0.04)), 0.022),
        plated(sector(R - 0.09, r + 0.07, t - 0.09, i, eye, -0.002), 0),
      ];
    }),
  );

function hips(b: Blueprint): void {
  const apron = chamfered(
    carve(
      {
        front: twin([
          [0.62, 0.5],
          [0.86, 0.1],
          [0.62, -0.6],
          [0.16, -1.3],
        ]),
        side: [
          [0.3, 0.5],
          [0.84, 0.5],
          [1.18, 0.06],
          [1.02, -0.6],
          [0.6, -1.3],
          [0.3, -1.1],
        ],
      },
      coal,
    ),
    0.045,
  );
  b.armor("pelvis", sym(plated(facing(halved(apron), [0.3, 0, 1], 0.1, 0.045, 0.85, 0.2), 0.028)), {
    mat: coal,
    name: "apron",
  });
  abdomen(
    b,
    chamfered(
      carve(
        {
          front: twin([
            [0.84, 0.72],
            [1, 0.42],
            [0.84, 0.06],
            [0.66, -0.08],
          ]),
          side: [
            [-0.3, 0.72],
            [0.66, 0.72],
            [0.98, 0.42],
            [0.82, -0.08],
            [-0.3, -0.08],
          ],
        },
        coal,
      ),
      0.05,
    ),
    coal,
  );
  const rump = chamfered(
    carve(
      {
        front: twin([
          [0.7, 0.5],
          [1, 0.1],
          [0.8, -0.6],
          [0.4, -0.86],
        ]),
        side: [
          [-0.4, 0.5],
          [-0.9, 0.46],
          [-1.16, 0.04],
          [-1, -0.6],
          [-0.66, -0.86],
          [-0.4, -0.86],
        ],
      },
      coal,
    ),
    0.05,
  );
  flatRump(b, rump, coal);
}

function skirts(b: Blueprint): void {
  mount(
    b,
    "skirtF",
    "front",
    {
      rows: [
        [-0.24, 0.46],
        [0.5, 0.64],
        [1.5, 0.24],
      ],
      pitch: 0.46,
      cuts: [[0.92, 0.6]],
      inks: [tyre, main],
      rim: 0.09,
    },
    { dir: [0.16, -0.98, 0.1], face: [0.16, 0.1, 1], at: [0.08, 0.02, 0.16] },
  );
  hinge(b, "skirtF", 0.36, -0.1, 0.12);
  mount(
    b,
    "skirtS",
    "side",
    {
      rows: [
        [-0.4, 0.66],
        [0.5, 1.04],
        [1.9, 0.34],
      ],
      pitch: 0.56,
      cuts: [[1.2, 0.6, true]],
      inks: [coal, main],
    },
    { dir: [0.14, -0.99, 0], face: [0.99, 0.14, 0], at: [0.32, 0.12, 0] },
  );
  skirtPin(b, 0.16, 0.5);
  mount(
    b,
    "skirtB",
    "stern",
    {
      rows: [
        [-0.3, 0.8],
        [0.6, 1.1],
        [1.9, 0.34],
      ],
      pitch: 0.42,
      cuts: [[1.16, 0.5, true]],
      inks: [coal, main],
    },
    { dir: [0, -0.95, -0.3], face: [0, 0.3, -0.95], at: [0, 0.1, -0.16] },
  );
  hinge(b, "skirtB", 0.7, 0.06, 0.12);
}

function chest(b: Blueprint): void {
  const yoke = chamfered(
    carve(
      {
        front: [
          [0.3, 2.9],
          [1.5, 2.96],
          [2.32, 2.6],
          [2.5, 2.1],
          [2.34, 1.84],
          [0.3, 1.9],
        ],
        side: [
          [-0.6, 2.96],
          [0.9, 2.9],
          [2.04, 2.36],
          [2.24, 2.06],
          [1.9, 1.84],
          [-0.6, 1.84],
        ],
        top: [
          [0.3, 2.3],
          [1.4, 2.0],
          [2.5, 0.8],
          [2.5, -0.6],
          [0.3, -0.6],
        ],
      },
      main,
      [1.2, 2.3, 0.2],
    ),
    0.055,
  );
  const duct = chamfered(
    shave(
      carve(
        {
          front: [
            [0.4, 1.9],
            [2.24, 1.9],
            [2.34, 1.6],
            [1.9, 0.98],
            [0.4, 0.6],
          ],
          side: [
            [-0.6, 1.9],
            [1.7, 1.9],
            [2.02, 1.7],
            [1.3, 0.6],
            [-0.6, 0.6],
          ],
          top: [
            [0.4, 2.04],
            [1.3, 1.76],
            [2.34, 0.6],
            [2.34, -0.6],
            [0.4, -0.6],
          ],
        },
        coal,
        [1.2, 1.3, 0.2],
      ),
      through([0.5, -0.5, 0.6], [1.5, 1, 1.42]),
    ),
    0.05,
  );
  const belly = chamfered(
    carve(
      {
        front: twin([
          [1.9, 1.4],
          [1.76, 0.9],
          [0.8, -0.04],
        ]),
        side: [
          [-0.6, 1.4],
          [1.4, 1.4],
          [1.74, 0.9],
          [0.9, -0.04],
          [-0.6, -0.04],
        ],
        top: twin([
          [0.4, 1.74],
          [1.4, 1.1],
          [1.9, 0.2],
          [1.9, -0.6],
        ]),
      },
      coal,
    ),
    0.05,
  );
  b.frame("chest", core(belly, 0.13), { name: "cavity" });
  b.armor(
    "chest",
    sym(
      add(
        plated(
          facing(
            facing(yoke, [0.2, 0.86, 0.5], 0.13, 0.05, 0.85, 0.25),
            [0.4, 0, 0.9],
            0.08,
            0.045,
            0.85,
            0.2,
          ),
          0.032,
        ),
        nuts(yoke, [0.2, 0.86, 0.5], 0.21, 0.036),
      ),
    ),
    { mat: main, name: "yoke", marks: [tag(yoke, [0.2, 0.86, 0.5], "num/w/09", 0.42)] },
  );
  b.armor(
    "chest",
    sym(add(plated(duct, 0.03), vent([0.86, 0.7, 6, frame], duct, [0.45, -0.1, 0.9], 0, 0.02))),
    { mat: coal, name: "duct" },
  );
  mount(
    b,
    "chest",
    "prow",
    {
      rows: [
        [-1.1, 0.5],
        [-0.3, 0.82],
        [0.7, 0.62],
        [1.9, 0.16],
      ],
      pitch: 0.72,
      cuts: [
        [1, 0.55],
        [0.74, 0.55, true],
      ],
      inks: [coal, tyre, main],
      rim: 0.12,
    },
    { dir: [0, -0.995, -0.1], face: [0, -0.1, 0.995], at: [0, 1.76, 1.92] },
  );
  b.armor(
    "chest",
    sym(
      add(
        ...steps(halved(belly), 0.06, vee(0.8, 0.5), vee(0.44, 0.5)).map((q) =>
          plated(facing(q, [0.4, -0.3, 0.86], 0.08, 0.04, 0.8, 0.3), 0.028),
        ),
      ),
    ),
    { mat: coal, name: "belly" },
  );
  flanks(
    b,
    [
      [0.6, 0.1],
      [1, 0.1],
      [1.96, 1],
      [2.1, 1.7],
      [0.6, 1.7],
    ],
    [
      [0.5, 0.1],
      [0.7, 1.7],
      [-0.9, 1.7],
      [-0.6, 0.1],
    ],
    [0.3, 0.36, 5],
  );
}

function collar(b: Blueprint): void {
  const wall = chamfered(
    carve(
      {
        front: [
          [0.86, 2.5],
          [0.96, 3.4],
          [1.2, 3.56],
          [2.1, 2.9],
          [2.1, 2.5],
        ],
        side: [
          [-1.3, 2.5],
          [-1.4, 3.3],
          [-0.9, 3.56],
          [-0.2, 3.4],
          [0.96, 2.8],
          [0.96, 2.5],
        ],
        top: [
          [0.86, 0.5],
          [1.3, 0.96],
          [2.1, 0.2],
          [2.1, -1],
          [1.5, -1.4],
          [0.86, -1.4],
        ],
      },
      main,
      [1.4, 2.8, 0],
    ),
    0.045,
  );
  b.armor(
    "chest",
    sym(
      plated(
        facing(
          facing(dye(wall, toward([-1, 0, 0], 0.8), coal), [0.6, 0.8, 0], 0.1, 0.045, 0.8, 0.2),
          [0, 0.6, 0.8],
          0.08,
          0.04,
          0.8,
          0.12,
        ),
        0.028,
      ),
    ),
    { mat: main, name: "collar" },
  );
}

function back(b: Blueprint): void {
  const trunk = chamfered(
    carve(
      {
        front: twin([
          [1, 2.8],
          [1.86, 2.2],
          [1.8, 1],
          [1, 0],
        ]),
        side: [
          [-0.4, 2.8],
          [-1.1, 2.8],
          [-1.6, 2.2],
          [-1.5, 0.8],
          [-0.96, 0],
          [-0.4, 0],
        ],
      },
      coal,
    ),
    0.065,
  );
  b.armor("chest", plated(facing(trunk, [0, 0, -1], 0.14, 0.05, 0.9, 0.6), 0.03), {
    mat: coal,
    name: "trunk",
  });
  const spine = chamfered(
    carve(
      {
        front: twin([
          [0.3, 3],
          [0.46, 2.6],
          [0.4, 1],
          [0.16, 0.2],
        ]),
        side: [
          [-1, 3],
          [-1.6, 3],
          [-2.1, 2.4],
          [-2.06, 1.4],
          [-1.4, 0.2],
          [-1, 0.2],
        ],
      },
      main,
    ),
    0.045,
  );
  const [lid, rest] = steps(spine, 0.06, flat(1.5));
  b.armor(
    "chest",
    add(
      plated(
        facing(
          facing(lid!, [0, 0.2, -1], 0.09, 0.045, 0.8, 0.2),
          [0, 0.8, -0.5],
          0.08,
          0.04,
          0.8,
          0.16,
        ),
        0.028,
      ),
      plated(dye(rest!, all, coal), 0.028),
      core(spine, 0.09),
    ),
    { mat: main, name: "spine", marks: [tag(lid!, [0, 0.1, -1], "num/k/09", 0.44)] },
  );
  for (const k of [1, -1])
    mount(
      b,
      "chest",
      "thrust slab",
      {
        rows: [
          [-1.5, 0.46],
          [-0.8, 0.8],
          [1, 0.9],
          [2.1, 0.64],
        ],
        pitch: 0.72,
        cuts: [
          [1.24, -0.5, true],
          [0.9, -0.5],
        ],
        inks: [coal, tyre, main],
      },
      { dir: [0.28 * k, -0.94, -0.14], face: [0.3 * k, 0.02, -0.95], at: [1.16 * k, 1.5, -1.74] },
    );
  burners(b, "chest", [1.8, -0.86, -2.36], [0.2, -0.86, -0.46], 0.46, "back");
}

function helm(b: Blueprint): void {
  const shell = chamfered(
    carve(
      {
        side: [
          [-1.02, 0.2],
          [-0.9, 0.66],
          [-0.3, 0.94],
          [0.5, 0.84],
          [1.26, 0.46],
          [1.3, 0.3],
          [0.6, 0.2],
          [-0.9, 0.04],
        ],
        front: twin([
          [0.2, 0.94],
          [0.58, 0.74],
          [0.76, 0.4],
          [0.72, 0.04],
        ]),
        top: twin([
          [0.1, 1.3],
          [0.56, 0.86],
          [0.76, 0.1],
          [0.6, -0.76],
          [0.28, -1.02],
        ]),
      },
      main,
    ),
    0.03,
  );
  const face = chamfered(
    carve(
      {
        side: [
          [-0.6, 0.4],
          [1.02, 0.4],
          [1.12, 0.1],
          [0.9, -0.36],
          [-0.5, -0.36],
        ],
        front: twin([
          [0.6, 0.4],
          [0.6, 0],
          [0.3, -0.36],
        ]),
        top: twin([
          [0.14, 1.12],
          [0.54, 0.72],
          [0.6, 0],
          [0.4, -0.6],
        ]),
      },
      coal,
    ),
    0.03,
  );
  const cheek = chamfered(
    carve(
      {
        side: [
          [-0.7, 0.24],
          [0.42, 0.24],
          [0.8, 0.1],
          [0.5, -0.34],
          [-0.3, -0.34],
        ],
        front: [
          [0.46, 0.24],
          [0.76, 0.24],
          [0.74, -0.04],
          [0.52, -0.34],
          [0.42, -0.34],
        ],
        top: [
          [0.42, 0.9],
          [0.5, 0.86],
          [0.76, 0.4],
          [0.76, -0.7],
          [0.42, -0.7],
        ],
      },
      main,
      [0.6, 0, 0],
    ),
    0.025,
  );
  const eyeLine = shave(
      shave(shave(swollen(face, 0.014), [0, 1, 0, 0.235]), [0, -1, 0, -0.17]),
      [0, 0, -1, -0.5],
    ),
    keel = chamfered(
      carve(
        {
          front: twin([
            [0.05, 1.04],
            [0.12, 0.8],
            [0.12, 0.3],
          ]),
          side: [
            [-1, 0.6],
            [-0.4, 1.04],
            [0.4, 0.98],
            [1.4, 0.5],
            [1.4, 0.36],
            [-0.9, 0.3],
          ],
        },
        coal,
      ),
      0.02,
    );
  b.frame("head", add(plated(face, 0.02), plated(dye(eyeLine, all, eye), 0)), {
    mat: coal,
    h: 0.016,
    name: "face",
  });
  b.armor(
    "head",
    add(
      plated(
        facing(
          facing(shell, [0.5, 0.86, 0.1], 0.08, 0.035, 0.8, 0.12),
          [-0.5, 0.86, 0.1],
          0.08,
          0.035,
          0.8,
          0.12,
        ),
        0.02,
      ),
      plated(keel, 0.016),
      sym(plated(cheek, 0.018)),
    ),
    { mat: main, h: 0.018, name: "helm" },
  );
}

const hooped = (c: Cage, at: readonly number[], inks: readonly number[]): Solid =>
  add(
    ...steps(c, 0.05, ...at.map((y) => flat(y))).map((q, i) =>
      inks[i] === tyre
        ? plated(swollen(dye(q, all, tyre), 0.07), 0.05)
        : plated(dye(q, all, inks[i]!), 0.035),
    ),
    core(c, 0.1),
  );
const HALF_ROUND: readonly V2[] = [
  [0, 1],
  [0.38, 0.93],
  [0.71, 0.71],
  [0.93, 0.38],
  [1, 0],
  [0.93, -0.38],
  [0.71, -0.71],
  [0.38, -0.93],
  [0, -1],
];

function shoulders(b: Blueprint): void {
  const dome = chamfered(
    carve(
      {
        front: [
          [-0.5, 0.1],
          [-0.46, 0.6],
          [-0.1, 1.02],
          [0.4, 1.16],
          [1, 1.06],
          [1.56, 0.78],
          [1.56, -0.2],
          [1.24, -0.46],
          [-0.1, -0.16],
        ],
        side: twin([
          [0.4, 1.16],
          [0.9, 0.94],
          [1.2, 0.5],
          [1.2, 0],
          [0.7, -0.46],
        ]),
      },
      main,
      [0.5, 0.4, 0],
    ),
    0.055,
  );
  const [roof, under] = steps(dome, 0.06, flat(0.34));
  b.armor(
    "pauldron",
    add(plated(roof!, 0.035), plated(dye(under!, all, coal), 0.03), core(dome, 0.1)),
    { mat: main, name: "dome" },
  );
  const bumper = chamfered(
    carve(
      {
        front: [
          [1.58, 0.94],
          [1.96, 0.84],
          [2.46, 0.46],
          [2.84, -0.06],
          [2.98, -0.6],
          [2.8, -1.16],
          [2.42, -1.56],
          [1.96, -1.78],
          [1.58, -1.78],
        ],
        side: twin([
          [0.44, 0.94],
          [1.02, 0.7],
          [1.42, 0.2],
          [1.56, -0.46],
          [1.42, -1.06],
          [1.02, -1.54],
          [0.44, -1.78],
        ]),
        top: HALF_ROUND.map(([x, z]): V2 => [1.58 + x * 1.38, z * 1.56]),
      },
      main,
      [2.1, -0.4, 0],
    ),
    0.05,
  );
  b.armor(
    "pauldron",
    hooped(bumper, [0.24, -0.12, -0.82, -1.18], [main, tyre, white, tyre, main]),
    {
      mat: main,
      name: "bumper",
    },
  );
  b.frame(
    "pauldron",
    add(
      paint(move(cyl(0.5, -0.2, 1.3, "x", 0.04), 0.3, -0.1, 0), frame),
      ...[
        [0.5, 0.6],
        [0.5, -0.6],
        [-0.3, 0.7],
        [-0.3, -0.7],
      ].map(([y, z]) => paint(move(cyl(0.14, 1, 1.72, "x", 0.02), 0, y!, z!), silver)),
    ),
    { name: "dampers" },
  );
}

function arm(b: Blueprint): void {
  const upper = chamfered(
    carve(
      {
        front: [
          [-0.4, -0.5],
          [0.44, -0.5],
          [0.56, -0.96],
          [0.5, -1.6],
          [-0.34, -1.6],
          [-0.46, -0.96],
        ],
        side: [
          [-0.46, -0.5],
          [0.46, -0.5],
          [0.58, -0.96],
          [0.46, -1.6],
          [-0.46, -1.6],
          [-0.58, -0.96],
        ],
      },
      coal,
    ),
    0.055,
  );
  b.armor(
    "shoulder",
    plated(
      facing(facing(facing(upper, [1, 0, 0], 0.09), [0, 0, 1], 0.09), [0, 0, -1], 0.09),
      0.028,
    ),
    { mat: coal, name: "upper arm" },
  );
  const drum = chamfered(
    carve(
      {
        side: [
          [-0.7, 0.3],
          [0.3, 0.3],
          [0.76, -0.4],
          [0.72, -1.4],
          [0.5, -2],
          [-0.5, -2],
          [-0.8, -1.4],
          [-0.94, -0.3],
        ],
        front: [
          [-0.44, 0.3],
          [0.5, 0.3],
          [0.74, -0.4],
          [0.74, -1.4],
          [0.5, -2],
          [-0.44, -2],
          [-0.62, -1.4],
          [-0.62, -0.4],
        ],
      },
      coal,
    ),
    0.05,
  );
  const [top, low] = steps(drum, 0.05, through([0, 1, 0.5], [0, -0.7, 0]));
  b.armor(
    "elbow",
    add(
      plated(facing(top!, [0, 0.4, 1], 0.09, 0.045, 0.7, 0.2), 0.028),
      plated(
        facing(facing(low!, [0, 0, 1], 0.1, 0.045, 0.8, 0.2), [0, 0, -1], 0.1, 0.045, 0.8, 0.2),
        0.03,
      ),
      core(drum, 0.1),
    ),
    { mat: coal, name: "gauntlet" },
  );
  mount(
    b,
    "elbow",
    "ram",
    {
      rows: [
        [-0.7, 0.5],
        [0.1, 0.96],
        [1.7, 1.06],
        [3, 0.7],
        [3.9, 0.3],
      ],
      pitch: 0.68,
      cuts: [
        [3.02, 0.66],
        [2.72, 0.66],
        [2.4, 0.66, true],
      ],
      inks: [coal, main, tyre, main],
      rim: 0.13,
    },
    { dir: [0.02, -1, 0], face: [0.93, 0, 0.36], at: [0.8, 0, 0.1] },
  );
}

function fist(b: Blueprint): void {
  hand(b, { k: 1.1, back: coal, knuckle: silver });
}

function thigh(b: Blueprint): void {
  const blankLeg = chamfered(
    carve(
      {
        front: [
          [-0.56, -0.4],
          [0.6, -0.34],
          [0.94, -0.76],
          [1, -1.7],
          [0.64, -2.76],
          [-0.42, -2.76],
          [-0.64, -2.2],
          [-0.68, -0.76],
        ],
        side: [
          [-0.6, -0.4],
          [0.56, -0.34],
          [0.94, -0.72],
          [1, -1.8],
          [0.5, -2.76],
          [-0.5, -2.76],
          [-0.78, -2],
          [-0.78, -0.8],
        ],
        top: [
          [-0.68, 0.56],
          [-0.34, 1],
          [0.5, 1],
          [1, 0.46],
          [1, -0.46],
          [0.6, -0.78],
          [-0.4, -0.78],
          [-0.68, -0.5],
        ],
      },
      coal,
      [0.06, 0, 0],
    ),
    0.055,
  );
  const [body, hem] = steps(blankLeg, 0.06, flat(-1.9, 0.5));
  b.armor(
    "hip",
    add(
      plated(
        (
          [
            [1, 0, 0],
            [-1, 0, 0],
            [0, 0, 1],
            [0, 0, -1],
          ] as V3[]
        ).reduce((c, n) => facing(c, n, 0.12, 0.05, 0.8, 0.5), body!),
        0.03,
      ),
      plated(dye(hem!, all, tyre), 0.03),
      core(blankLeg, 0.1),
      nuts(body!, [1, 0, 0], 0.22, 0.05),
    ),
    { mat: coal, name: "thigh" },
  );
}

function shin(b: Blueprint): void {
  const cap = chamfered(
    carve(
      {
        front: twin([
          [0.4, 0.62],
          [0.62, 0.2],
          [0.56, -0.4],
        ]),
        side: [
          [0.3, 0.62],
          [0.56, 0.62],
          [0.84, 0.2],
          [0.8, -0.4],
          [0.3, -0.4],
        ],
      },
      coal,
    ),
    0.045,
  );
  b.armor("cuff", plated(facing(cap, [0, 0, 1], 0.08), 0.026), { mat: coal, name: "knee" });
  const calf = chamfered(
    carve(
      {
        front: twin([
          [0.5, -0.5],
          [0.86, -1.06],
          [0.86, -1.7],
          [0.5, -2.74],
        ]).map(([x, y, k]): [number, number, number] => [x + 0.044, y, k ?? 0]),
        side: [
          [-0.5, -0.5],
          [0.46, -0.5],
          [0.46, -2.74],
          [-0.36, -2.74],
          [-0.86, -1.9],
          [-0.86, -1],
        ],
      },
      coal,
      [0.044, 0, 0],
    ),
    0.055,
  );
  b.armor(
    "knee",
    plated(
      facing(facing(calf, [1, 0, 0], 0.11, 0.045, 0.8, 0.5), [-1, 0, 0], 0.11, 0.045, 0.8, 0.5),
      0.03,
    ),
    { mat: coal, name: "calf" },
  );
  const pad = chamfered(
    carve(
      {
        front: twin([
          [0.46, 1.06],
          [0.86, 0.78],
          [1.12, 0.3],
          [1.2, -0.26],
          [1.08, -0.82],
          [0.76, -1.26],
        ]),
        side: [
          [0.42, 1.06],
          [0.86, 0.96],
          [1.3, 0.6],
          [1.56, 0.1],
          [1.6, -0.36],
          [1.42, -0.86],
          [1.02, -1.26],
          [0.42, -1.26],
        ],
        top: HALF_ROUND.map(([z, x]): V2 => [x * 1.22, 0.42 + z * 1.2]),
      },
      main,
    ),
    0.05,
  );
  b.armor(
    "knee",
    move(hooped(pad, [0.36, 0.02, -0.5, -0.8], [main, tyre, white, tyre, main]), 0.044, 0, 0),
    {
      mat: main,
      name: "knee bumper",
    },
  );
  const greave = chamfered(
    carve(
      {
        front: twin([
          [0.8, -1.2],
          [0.84, -1.7],
          [0.44, -2.74],
        ]),
        side: [
          [0.3, -1.2],
          [1.24, -1.2],
          [1.2, -1.7],
          [0.86, -2.74],
          [0.3, -2.74],
        ],
      },
      main,
    ),
    0.05,
  );
  const [plate, hem] = steps(greave, 0.06, flat(-2.3));
  b.armor(
    "knee",
    move(
      add(
        plated(facing(plate!, [0, 0, 1], 0.12, 0.045), 0.03),
        plated(dye(hem!, all, coal), 0.028),
        core(greave, 0.1),
      ),
      0.044,
      0,
      0,
    ),
    { mat: main, name: "greave" },
  );
  const boost = chamfered(
    carve(
      {
        front: twin([
          [0.3, -0.8],
          [0.44, -1.3],
          [0.36, -2.3],
        ]).map(([x, y]): [number, number] => [x + 0.044, y]),
        side: [
          [-0.5, -0.8],
          [-0.9, -0.8],
          [-1.36, -1.5],
          [-1.46, -2.3],
          [-0.5, -2.3],
        ],
      },
      main,
    ),
    0.045,
  );
  const [lid, base] = steps(boost, 0.05, flat(-1.72));
  b.armor(
    "knee",
    add(
      plated(facing(lid!, [0, 0.4, -0.9], 0.09, 0.045, 0.8, 0.2), 0.028),
      plated(dye(base!, all, coal), 0.026),
      core(boost, 0.09),
    ),
    { mat: main, name: "booster" },
  );
  burner(b, "knee", [0.044, -2.7, -1.2], [0, -0.96, -0.28], 0.3, "leg");
}

function foot(b: Blueprint): void {
  const mid = chamfered(
    carve(
      {
        side: [
          [-1.3, -0.8],
          [-1.1, -0.4],
          [-0.5, 0.2],
          [0.36, 0.26],
          [0.96, -0.3],
          [1.06, -1.05],
          [-1, -1.05],
        ],
        front: twin([
          [0.4, 0.26],
          [0.66, -0.3],
          [0.76, -0.8],
          [0.66, -1.05],
        ]),
        top: twin([
          [0.5, 1.06],
          [0.76, 0.3],
          [0.7, -0.7],
          [0.36, -1.3],
        ]),
      },
      coal,
    ),
    0.05,
  );
  const [instep, rest] = steps(mid, 0.06, through([0, 0.62, 0.78], [0, -0.06, 0.5]));
  b.armor(
    "ankle",
    add(
      plated(facing(dye(instep!, all, main), [0, 0.6, 0.78], 0.1, 0.045, 0.8, 0.2), 0.028),
      plated(
        facing(
          facing(rest!, [0.9, 0.3, 0], 0.1, 0.045, 0.7, 0.2),
          [-0.9, 0.3, 0],
          0.1,
          0.045,
          0.7,
          0.2,
        ),
        0.03,
      ),
      core(mid, 0.1),
    ),
    { mat: coal, name: "midfoot" },
  );
  mount(
    b,
    "ankle",
    "heel guard",
    {
      rows: [
        [-0.12, 0.42],
        [0.36, 0.6],
        [1.16, 0.3],
      ],
      pitch: 0.5,
      cuts: [[0.68, 0.5, true]],
      inks: [coal, main],
      rim: 0.09,
    },
    { dir: [0, -0.8, -0.6], face: [0, 0.6, -0.8], at: [0, -0.02, -0.74] },
  );
  const claw = chamfered(
    carve(
      {
        top: [
          [0.08, -0.2],
          [0.12, 0.5],
          [0.42, 1.66],
          [0.66, 1.66],
          [1.1, 0.7],
          [0.94, -0.2],
        ],
        side: [
          [-0.2, 0.36],
          [0.4, 0.42],
          [1.2, 0.16],
          [1.66, -0.08],
          [1.62, -0.22],
          [1.1, -0.367],
          [-0.2, -0.367],
        ],
        front: [
          [0.08, 0.42],
          [0.62, 0.42],
          [1.1, 0],
          [1.1, -0.367],
          [0.08, -0.367],
        ],
      },
      main,
      [0.5, 0, 0.4],
    ),
    0.045,
  );
  const cut = through([0.4, 0, 1], [0.5, 0, 0.98]),
    [tip, root] = steps(claw, 0.08, cut),
    [top, side] = steps(root!, 0.05, through([0.3, 1, 0.1], [0.5, 0.02, 0.6]));
  b.armor(
    "toe",
    sym(
      add(
        plated(dye(tip!, all, coal), 0.026),
        plated(facing(top!, [0.1, 1, 0.2], 0.09, 0.045, 0.7, 0.14), 0.028),
        plated(dye(side!, all, coal), 0.028),
        inlay(claw, cut, white, 0.02, 0.09),
        core(claw, 0.1),
      ),
    ),
    { mat: main, name: "claws" },
  );
}

export const thrown = (b: Blueprint): void =>
  b.frame("buoy", turn(scale(hoop(1.68, 0.92, 0.36), 1.16), Math.PI / 2, 0, 0), {
    h: 0.03,
    name: "ring",
  });
