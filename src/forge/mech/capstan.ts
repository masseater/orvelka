import {
  all,
  along,
  burner,
  carried,
  core,
  facing,
  flat,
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
  dye,
  plated,
  shave,
  swollen,
  tag,
  through,
  type Cage,
} from "#/forge/cage.ts";
import { tracer } from "#/forge/joinery.ts";
import { HARD, M, aim, bell, hand, hose } from "#/forge/kit.ts";
import { sternPlates } from "#/forge/limbs.ts";
import { add, around, cyl, move, paint, scale, sym, type Solid } from "#/forge/sdf.ts";
import { hinge, skeleton } from "#/forge/skeleton.ts";
import { turnZ } from "#/forge/turnery.ts";
import { unit, type V3 } from "#/vec.ts";

const { main: black, second: copper, accent: spark, frame, eye, gun, dark, iron } = M;

export const CAPSTAN = {
  ...HARD,
  [black]: { color: 0x282d38, rough: 0.46, metal: 0.2 },
  [copper]: { color: 0xaa5d38, rough: 0.32, metal: 0.8 },
  [spark]: { color: 0x2fd4ff, rough: 0.5, metal: 0, glow: 0.6 },
  [frame]: { color: 0x5b6069, rough: 0.42, metal: 0.7 },
  [iron]: { color: 0x474b54, rough: 0.46, metal: 0.55 },
  [gun]: { color: 0x71767e, rough: 0.38, metal: 0.7 },
  [eye]: { color: 0x7fe4ff, rough: 0.6, metal: 0, glow: 0.7 },
};

const BARF: V3 = [1.816, 0, 0.389],
  BARB: V3 = [1.199, 0, -1.418];

export default function capstan(): Blueprint {
  const b = new Blueprint("capstan", 17.5, CAPSTAN);
  b.joint("pelvis", "root", [0, 9.789, 0]);
  b.joint("waist", "pelvis", [0, 0.633, 0]);
  b.joint("barrel", "waist", [0, 0, 0]);
  for (const n of [1, 2, 3]) b.joint(`coil${n}`, "barrel", [0, 0, 0]);
  b.joint("bars", "waist", [0, 0, 0]);
  b.pair("barF", "bars", BARF);
  b.pair("barB", "bars", BARB);
  b.joint("chest", "waist", [0, 1.984, 0]);
  b.joint("house", "chest", [0, 0.861, -1.139]);
  b.joint("neck", "chest", [0, 2.195, 0.084]);
  b.joint("head", "neck", [0, 0.338, 0.084]);
  b.pair("pauldron", "chest", [1.941, 1.73, 0]);
  b.pair("shoulder", "chest", [2.49, 1.519, 0]);
  b.chain("shoulder", {
    elbow: [0.127, -2.152, 0],
    wrist: [0, -2.11, 0],
    fingers: [-0.051, -0.743, 0],
    tips: [0, -0.574, 0],
  });
  b.joint("grapple", "elbowL", [1.047, -1.199, 0]);
  b.joint("gun", "wristR", [0.422, -0.574, 0]);
  b.joint("blade", "wristR", [0.422, -0.574, 0]);
  b.chain("pelvis", {
    hip: [1.182, -0.295, 0],
    knee: [0, -4.313, -0.042],
    ankle: [0, -4.083, 0.042],
    toe: [0, -0.633, 0.928],
  });
  b.pair("skirtF", "pelvis", [0.591, 0.211, 0.971]);
  b.joint("skirtB", "pelvis", [0, 0.211, -1.013]);
  b.lone = new Set(["barFL", "barFR", "barBL", "barBR", "gun", "blade", "pauldronL", "pauldronR"]);
  skeleton(b, 0.9);
  rotor(b);
  binders(b);
  chest(b);
  engine(b);
  helm(b);
  shoulders(b);
  arm(b);
  hips(b);
  thigh(b);
  shin(b);
  foot(b);
  cannon(b);
  b.fold("pelvis", [90, 0, 0], [0, -1.646, -3.039]);
  b.fold("barF", [-67, -50.3, -3.5]);
  b.fold("barB", [11.8, -17.3, 24.5]);
  b.fold("house", [-90, 0, 0], [0, 0.76, -0.464]);
  b.fold("neck", [-90, 0, 0], [0, 0.506, 0.253]);
  b.fold("pauldron", [-90, 14, 0], [0, -0.253, 0.169]);
  b.fold("shoulderR", [-82.1, 66.1, 37.5]);
  b.fold("elbowR", [-66.2, 0.9, -1.4]);
  b.fold("wristR", [-29, 43.2, -62.1]);
  b.fold("shoulderL", [-70.5, -34.9, -9.9]);
  b.fold("elbowL", [-67.3, -0.9, 1.3]);
  b.fold("wristL", [-39.8, -19, 29.9]);
  b.fold("fingers", [0, 0, 40]);
  b.fold("tips", [0, 0, 60]);
  b.fold("hip", [0, 0, 0], [-0.38, 0, 0]);
  b.fold("ankle", [74, 0, 0], [0, 0.42, 0.16]);
  return b;
}

const keyed = (
  c: Cage,
  axis: 0 | 1 | 2,
  x: number,
  k: number,
  gap = 0.08,
  o = 0,
): [wedge: Cage, low: Cage, high: Cage] => {
  const l = (Math.hypot(1, k) * gap) / 2,
    to = (u: number, v: number, d: number): Cut =>
      axis === 1 ? [v, 0, u, d] : axis ? [0, v, u, d] : [u, v, 0, d];
  const side = (s: number): Cage =>
    shave(shave(c, to(-s, -k, -x - s * o - l)), to(-s, 0, -s * o - gap / 2));
  return [shave(shave(c, to(1, k, x + o - l)), to(-1, k, x - o - l)), side(-1), side(1)];
};

const claw = (r: number, root: number, tip: number, ink: number, k = 1): Solid => {
  const y = [root, tip].sort((a, z) => a - z) as [number, number],
    bulge = (root * 2 + tip) / 3;
  const c = carve(
    {
      front: twin([
        [0.5 * k, root],
        [0.18 * k, tip],
      ]),
      side: [
        [r - 0.32 * k, y[0]],
        [r - (root < tip ? 0 : 0.05), y[0]],
        [r + 0.06, bulge],
        [r - (root < tip ? 0.05 : 0), y[1]],
        [r - 0.32 * k, y[1]],
      ],
      top: [
        [-0.5 * k, r + 0.1],
        [0.5 * k, r + 0.1],
        [0.38 * k, r - 0.32 * k],
        [-0.38 * k, r - 0.32 * k],
      ],
    },
    ink,
    [0, (root + tip) / 2, r - 0.1],
  );
  return plated(facing(chamfered(c, 0.025), [0, 0, 1], 0.08 * k, 0.035, 0.8, 0.08), 0.018);
};
const poles = (r: number, y0: number, y1: number, k: number, foot: number): Solid =>
  add(
    around(claw(r, y1 - 0.1, y0 + 0.24, black, k), "y", 4, Math.PI / 4),
    around(claw(r, y0 + 0.1, y1 - 0.24, copper, k), "y", 4),
    plated(
      chamfered(
        rod(
          [
            [y1 - 0.14, r + 0.06],
            [y1, r + 0.06],
          ],
          black,
          12,
        ),
        0.03,
      ),
      0.016,
    ),
    plated(
      chamfered(
        rod(
          [
            [y0, r + 0.06],
            [y0 + 0.14, r + 0.06],
          ],
          foot,
          12,
        ),
        0.03,
      ),
      0.016,
    ),
  );
const coil = (r: number, y: number, h: number): Solid =>
  add(
    plated(
      chamfered(
        rod(
          [
            [y - h * 0.36, r],
            [y + h * 0.36, r],
          ],
          copper,
          12,
        ),
        0.05,
      ),
      0.02,
    ),
    plated(
      rod(
        [
          [y - h / 2, r - 0.07],
          [y + h / 2, r - 0.07],
        ],
        spark,
        12,
      ),
      0,
    ),
  );

function rotor(b: Blueprint): void {
  b.armor("barrel", poles(1.2, 0.2, 1.5, 0.8, copper), { mat: black, name: "poles" });
  b.frame(
    "barrel",
    plated(
      rod(
        [
          [0.2, 0.7],
          [1.82, 0.7],
        ],
        dark,
        12,
      ),
      0,
    ),
    { name: "shaft" },
  );
  [0.52, 0.87, 1.22].forEach((y, i) =>
    b.frame(`coil${i + 1}`, coil(1.07, y, 0.34), { name: "winding" }),
  );
  const lug = ([x, , z]: V3): Solid => {
    const l = Math.hypot(x, z),
      arm = chamfered(
        carve(
          {
            front: twin([
              [0.46, 0.7],
              [0.26, l - 0.1],
            ]),
            side: [
              [-0.2, 0.7],
              [0.14, 0.7],
              [0.14, l - 0.1],
              [-0.16, l - 0.1],
            ],
          },
          black,
          [0, 1.4, 0],
        ),
        0.03,
      );
    return add(
      along(
        plated(facing(arm, [0, 0, 1], 0.08, 0.035, 0.8, 0.1), 0.02),
        [x, 0, z],
        [0, 1, 0],
        [0, 0, 0],
      ),
      move(
        aim(
          add(
            paint(cyl(0.2, -0.36, 0.36, "y", 0.03), gun),
            paint(cyl(0.12, -0.42, 0.42, "y", 0.02), copper),
          ),
          [z, 0, -x],
          [0, 0, 0],
        ),
        x,
        0,
        z,
      ),
    );
  };
  b.frame(
    "bars",
    add(
      plated(
        chamfered(
          rod(
            [
              [-0.26, 1.16],
              [0.16, 1.16],
            ],
            black,
            8,
          ),
          0.04,
        ),
        0.02,
      ),
      sym(add(lug(BARF), lug(BARB))),
    ),
    { mat: black, name: "yoke" },
  );
}

const binder = (l: number): [Solid, Cage] => {
  const slab = chamfered(
      carve(
        {
          front: twin([
            [0.34, 0.7],
            [0.72, 1.5],
            [0.8, l * 0.4],
            [0.54, l * 0.7],
            [0.08, l],
          ]),
          side: [
            [-0.1, 0.7],
            [0.24, 0.7],
            [0.5, 1.4],
            [0.42, l * 0.5],
            [0.08, l],
            [-0.04, l],
            [-0.16, l * 0.5],
            [-0.16, 1.1],
          ],
          top: [
            [-0.8, -0.1],
            [-0.36, 0.38],
            [0, 0.5],
            [0.36, 0.38],
            [0.8, -0.1],
            [0.4, -0.2],
            [-0.4, -0.2],
          ],
        },
        black,
        [0, l / 2, 0],
      ),
      0.035,
    ),
    [cap, body] = steps(slab, 0.07, flat(l * 0.68)),
    [wedge, left, right] = keyed(body!, 0, -0.12, -0.09, 0.1);
  return [
    add(
      plated(cap!, 0.022),
      ...[left, right].map((q) =>
        plated(facing(q, [q === left ? -0.4 : 0.4, 0, 1], 0.08, 0.04, 0.6, 0.2), 0.022),
      ),
      plated(dye(wedge, all, copper), 0.018),
      core(slab, 0.1),
      plated(
        chamfered(
          carve(
            {
              front: twin([
                [0.2, -0.16],
                [0.24, 0.9],
              ]),
              side: twin([
                [0.16, -0.16],
                [0.16, 0.9],
              ]),
            },
            gun,
          ),
          0.03,
        ),
        0.02,
      ),
    ),
    right,
  ];
};
function binders(b: Blueprint): void {
  const hang = (bone: string, l: number, dir: V3, face: V3, name: string): void => {
    const [plate, half] = binder(l);
    b.armor(bone, along(plate, dir, face, [0, 0, 0]), {
      mat: black,
      name,
      marks: [
        carried(tag(half, [0.4, 0, 1], "text/w/NO STEP", 0.34, 0, 0.3), dir, face, [0, 0, 0]),
      ],
    });
  };
  hang("barF", 6.2, unit([0.56, -0.64, -0.52]), [0.7, 0.7, 0.1], "side binder");
  hang("barB", 6, unit([0.3, -0.7, -0.65]), [0.3, 0.7, -0.6], "stern binder");
  const grip = add(
    plated(
      rod(
        [
          [-1.4, 0.15],
          [1.4, 0.15],
        ],
        gun,
      ),
      0.02,
    ),
    plated(
      chamfered(
        rod(
          [
            [-1.7, 0.26],
            [-1.2, 0.26],
          ],
          black,
        ),
        0.04,
      ),
      0.02,
    ),
    plated(
      rod(
        [
          [-0.5, 0.18],
          [0.5, 0.18],
        ],
        M.rubber,
      ),
      0.02,
    ),
  );
  b.armor(
    "blade",
    along(add(move(binder(5.3)[0], 0, 0.6, 0), grip), [0, 0, 1], [1, 0, 0], [0, 0, 0]),
    { mat: black, name: "bar" },
  );
}

function chest(b: Blueprint): void {
  const trunk = chamfered(
    carve(
      {
        front: twin([
          [0.62, 2.4],
          [1.46, 2.2],
          [1.6, 1.5],
          [1.2, 0.4],
          [0.86, -0.12],
        ]),
        side: [
          [-1.1, 2.3],
          [0.5, 2.4],
          [1, 1.8],
          [1, 0.7],
          [0.6, -0.12],
          [-0.7, -0.12],
          [-1.1, 0.6],
          [-1.2, 1.7],
        ],
      },
      iron,
    ),
    0.05,
  );
  b.armor("chest", add(plated(trunk, 0.03), sym(vent([0.3, 0.4, 5, gun], trunk, [1, -0.4, 0]))), {
    mat: iron,
    name: "trunk",
  });
  const bow = chamfered(
      carve(
        {
          front: twin([
            [1.5, 2.66],
            [2, 1.96],
            [1.8, 1],
            [0.94, -0.24],
            [0.24, -0.46],
          ]),
          side: [
            [0.15, 2.66],
            [0.7, 2.66],
            [1.6, 2.05],
            [2.34, 1.16],
            [1.72, -0.34],
            [1.54, -0.46],
            [0.15, 0.46],
          ],
          top: twin([
            [0.05, 2.5],
            [1.2, 1.56],
            [2, 0.6],
            [2, 0],
          ]),
        },
        black,
      ),
      0.03,
    ),
    [fang, left, right] = keyed(bow, 0, 0.62, -0.72, 0.1),
    [port, star] = cleave(fang, [1, 0, 0, 0], 0.05);
  const half = (q: Cage, s: number): Solid[] => {
    const [collar, prow] = steps(q, 0.055, through([s * 0.4, 1, 0.3], [0, 1.5, 1.8]));
    return [
      plated(facing(collar!, [s * 0.4, 0.5, 0.8], 0.12, 0.045, 0.6, 0.2), 0.026),
      vent([0.3, 0.2, 4, gun], collar!, [s * 0.75, 0.3, 0.55], 0, 0),
      plated(facing(prow!, [s * 0.5, -0.1, 0.9], 0.11, 0.05, 0.6, 0.2), 0.026),
    ];
  };
  b.armor(
    "chest",
    add(
      ...half(port, -1),
      ...half(star, 1),
      ...[left, right].map((q) =>
        plated(
          facing(dye(q, all, copper), [q === left ? -0.6 : 0.6, -0.2, 0.8], 0.11, 0.045, 0.5, 0.2),
          0.024,
        ),
      ),
      core(bow, 0.1),
    ),
    { mat: black, name: "bow" },
  );
}

function engine(b: Blueprint): void {
  const pack = chamfered(
    carve(
      {
        front: twin([
          [0.66, 1.9],
          [1.3, 1.4],
          [1.4, 0.5],
          [1, -0.6],
          [0.6, -0.9],
        ]),
        side: [
          [0.2, 1.6],
          [-0.2, 1.9],
          [-0.8, 1.6],
          [-1, 0.6],
          [-0.7, -0.9],
          [0.2, -0.9],
        ],
      },
      black,
    ),
    0.05,
  );
  b.armor(
    "house",
    add(
      plated(
        facing(facing(pack, [1, 0.2, 0], 0.12, 0.05, 0.7, 0.3), [0, 0, 1], 0.2, 0.1, 0.9, 0.3),
        0.028,
      ),
      vent([0.7, 0.5, 7, gun], pack, [0, 0, 1], 0, 0, -0.1),
    ),
    { mat: black, name: "engine" },
  );
  const d = unit([0, -0.1, -1]),
    at: V3 = [0, 0.56, -0.8],
    to = (l: number): V3 => [at[0] + d[0] * l, at[1] + d[1] * l, at[2] + d[2] * l],
    lay = (s: Solid): Solid => along(s, d, [0, 1, -0.1], at);
  const petal = (l: number, w: number, ink: number): Solid =>
    plated(
      facing(
        chamfered(
          carve(
            {
              front: twin([
                [w, -0.1],
                [w * 0.94, 0.7],
                [w * 0.3, l],
              ]),
              side: [
                [1.06, -0.1],
                [1.5, -0.1],
                [1.72, 0.8],
                [1.5, l],
                [1.38, l],
              ],
            },
            ink,
            [0, 0.5, 1.3],
          ),
          0.03,
        ),
        [0, 0.2, 1],
        0.1,
        0.04,
        0.7,
        0.1,
      ),
      0.02,
    );
  b.armor(
    "house",
    lay(
      add(
        around(petal(2.1, 0.68, black), "y", 4, Math.PI / 4),
        around(petal(1.2, 0.46, copper), "y", 4),
        plated(
          chamfered(
            rod(
              [
                [-0.5, 1.1],
                [-0.1, 1.64],
                [0.1, 1.64],
              ],
              black,
              8,
            ),
            0.05,
          ),
          0.024,
        ),
      ),
    ),
    { mat: black, name: "petals" },
  );
  const spoke = plated(
    carve(
      {
        front: twin([
          [0.08, 0.5],
          [0.08, 1],
        ]),
        side: [
          [0.2, 0.5],
          [0.84, 0.6],
          [0.84, 1],
          [0.2, 0.94],
        ],
      },
      gun,
      [0, 0.7, 0.5],
    ),
    0.01,
  );
  b.frame(
    "house",
    add(
      aim(bell(1.08, 1.2, { petals: 12, hoops: 1 }), [-d[0], -d[1], -d[2]], to(0)),
      lay(
        add(
          plated(
            chamfered(
              rod(
                [
                  [0, 0.6],
                  [0.7, 0.5],
                  [1.7, 0.06],
                ],
                gun,
                8,
              ),
              0.03,
            ),
            0.02,
          ),
          plated(
            rod(
              [
                [0.5, 0.66],
                [0.66, 0.64],
              ],
              spark,
              8,
            ),
            0,
          ),
          around(spoke, "y", 4),
        ),
      ),
    ),
    { h: 0.02, name: "throat" },
  );
  b.nozzle("house", to(1.2), d, 1, "back");
  b.nozzle("house", to(1.2), [0, 0, -1], 1, "back", true);
}

function helm(b: Blueprint): void {
  const shell = chamfered(
      carve(
        {
          front: twin([
            [0.2, 1.06],
            [0.5, 0.86],
            [0.64, 0.3],
            [0.56, -0.3],
            [0.2, -0.62],
          ]),
          side: [
            [-1.04, 0.7],
            [-0.5, 1.06],
            [0.3, 1.06],
            [0.86, 0.6],
            [1.02, 0.06],
            [0.78, -0.62],
            [-0.2, -0.5],
            [-0.96, 0],
          ],
          top: twin([
            [0.12, 1.06],
            [0.5, 0.7],
            [0.64, 0.1],
            [0.56, -0.7],
            [0.24, -1.04],
          ]),
        },
        black,
      ),
      0.026,
    ),
    [crown, jaw] = steps(shell, 0.1, through([0, 1, -0.2], [0, 0.34, 0.9])),
    [left, right] = cleave(jaw!, [1, 0, 0, 0], 0.08);
  const glow = shave(shave(swollen(shell, -0.05), [0, 0, -1, -0.34]), [0, 1, 0, 0.5]);
  b.armor("head", add(plated(crown!, 0.02), plated(left, 0.018), plated(right, 0.018)), {
    mat: black,
    h: 0.018,
    name: "helm",
  });
  b.frame(
    "head",
    add(core(shell, 0.08, dark), plated(dye(shave(glow, [0, 1, -0.2, 0.24]), all, eye), 0)),
    { h: 0.014, name: "face" },
  );
  const blade = chamfered(
    carve(
      {
        side: [
          [0.16, 0.5],
          [0.3, 0.3],
          [0.1, 0.1],
          [-1.5, 0.66],
          [-2, 0.98],
          [-1.3, 0.96],
        ],
        front: [
          [0.58, 0.04],
          [0.76, 0.2],
          [0.8, 0.6],
          [0.7, 1],
          [0.58, 1],
        ],
      },
      black,
      [0.68, 0.5, -0.6],
    ),
    0.016,
  );
  b.armor("head", sym(plated(blade, 0.014)), { mat: black, h: 0.018, name: "vanes" });
  const ridge = chamfered(
    carve(
      {
        side: [
          [0.98, 0.5],
          [0.5, 1.2],
          [-0.4, 1.36],
          [-1.7, 1.3],
          [-0.9, 0.86],
        ],
        front: twin([
          [0.06, 1.36],
          [0.14, 0.5],
        ]),
      },
      black,
      [0, 1, 0],
    ),
    0.018,
  );
  b.armor("head", plated(ridge, 0.014), { mat: black, h: 0.018, name: "ridge" });
}

function shoulders(b: Blueprint): void {
  const roof = chamfered(
      carve(
        {
          front: [
            [-0.62, 0.3],
            [-0.5, 0.72],
            [2.5, 1.7],
            [3.4, 1.72],
            [3.3, 1.3],
            [2.4, 0.5],
            [-0.4, 0.12],
          ],
          side: [
            [-1.7, 0.5],
            [-1.36, 1.1],
            [-0.5, 1.74],
            [0.5, 1.74],
            [1.3, 1.1],
            [1.64, 0.5],
            [1.3, 0.1],
            [-1.36, 0.1],
          ],
          top: [
            [-0.62, -1],
            [-0.62, 1],
            [0.8, 1.6],
            [2.1, 1.42],
            [3.4, 0],
            [3.2, -0.9],
            [1.7, -1.7],
            [0.2, -1.6],
          ],
        },
        black,
      ),
      0.045,
    ),
    [rim, slab] = steps(roof, 0.06, through([1, 0.1, 0.35], [2.86, 1.6, 0])),
    [wedge, rear, fore] = keyed(slab!, 1, 0.16, -0.24, 0.09, -0.1);
  b.armor(
    "pauldron",
    add(
      plated(rim!, 0.026),
      ...[rear, fore].map((q) =>
        plated(facing(q, [-0.3, 1, q === rear ? -0.3 : 0.3], 0.12, 0.045, 0.8, 0.3), 0.028),
      ),
      plated(facing(dye(wedge, all, copper), [-0.3, 1, 0], 0.1, 0.045, 0.8, 0.2), 0.024),
      core(roof, 0.09),
    ),
    { mat: black, name: "roof" },
  );
  const fang = chamfered(
      carve(
        {
          front: [
            [1.7, 0.7],
            [2.7, 0.7],
            [3, 0],
            [2.86, -0.9],
            [2.3, -3],
            [2.2, -3],
            [1.7, -0.8],
          ],
          side: [
            [-1.26, 0.7],
            [1.36, 0.7],
            [1.5, 0],
            [1.06, -1.2],
            [0.1, -3],
            [-0.02, -3],
            [-0.96, -1.2],
            [-1.42, 0],
          ],
          top: [
            [1.6, -1.5],
            [1.6, 1.54],
            [2.3, 1.5],
            [3.04, 0.04],
            [2.3, -1.42],
          ],
        },
        black,
        [2.2, -0.8, 0],
      ),
      0.035,
    ),
    low = shave(fang, [0, 1, 0, 0.36]),
    [mid, back, front] = keyed(low, 2, 1.36, -0.62, 0.09);
  b.armor(
    "pauldron",
    add(
      plated(
        facing(
          facing(mid, [0.9, 0, 0.45], 0.13, 0.05, 0.9, 0.3),
          [0.9, 0, -0.45],
          0.13,
          0.05,
          0.9,
          0.3,
        ),
        0.028,
      ),
      ...[back, front].map((q) =>
        plated(
          facing(dye(q, all, copper), [0.1, 0, q === back ? -1 : 1], 0.1, 0.045, 0.8, 0.2),
          0.024,
        ),
      ),
      core(fang, 0.1),
    ),
    { mat: black, name: "fang", marks: [tag(mid, [0.9, 0, 0.45], "num/w/16", 0.46, 0, 0)] },
  );
}

function arm(b: Blueprint): void {
  const upper = chamfered(
    carve(
      {
        front: [
          [-0.36, -0.5],
          [0.44, -0.5],
          [0.52, -1],
          [0.4, -1.7],
          [-0.3, -1.7],
          [-0.42, -1],
        ],
        side: twin([
          [0.42, -0.5],
          [0.52, -1],
          [0.38, -1.7],
        ]),
      },
      iron,
    ),
    0.045,
  );
  const cap = chamfered(
    carve(
      {
        front: [
          [-0.1, 0.36],
          [0.4, 0.42],
          [0.8, 0],
          [0.7, -0.8],
          [0.3, -1.24],
          [-0.1, -1.1],
          [-0.32, -0.3],
        ],
        side: twin([
          [0.3, 0.42],
          [0.6, 0.04],
          [0.54, -0.8],
          [0.16, -1.24],
        ]),
      },
      black,
    ),
    0.045,
  );
  b.armor(
    "shoulder",
    add(plated(upper, 0.026), plated(facing(cap, [1, 0, 0], 0.11, 0.045, 0.7, 0.2), 0.026)),
    { mat: black, name: "upper arm" },
  );
  const fore = chamfered(
      carve(
        {
          front: [
            [-0.36, 0.2],
            [0.46, 0.24],
            [0.68, -0.6],
            [0.44, -1.9],
            [-0.26, -1.9],
            [-0.46, -0.7],
          ],
          side: twin([
            [0.42, 0.24],
            [0.62, -0.6],
            [0.36, -1.9],
          ]),
        },
        black,
      ),
      0.04,
    ),
    body = shave(fore, [0, 1, 0, -0.26]),
    [wedge, left, right] = keyed(body, 2, 0.72, -0.24, 0.08);
  b.armor(
    "elbow",
    add(
      plated(facing(wedge, [1, 0, 0], 0.1, 0.045, 0.7, 0.2), 0.024),
      ...[left, right].map((q) =>
        plated(
          facing(dye(q, all, copper), [0.2, 0, q === left ? -1 : 1], 0.09, 0.04, 0.6, 0.12),
          0.022,
        ),
      ),
      core(body, 0.08),
    ),
    { mat: black, name: "forearm" },
  );
  const spur = chamfered(
    carve(
      {
        side: [
          [-0.36, -1.5],
          [-0.66, -0.7],
          [-1.16, 0.96],
          [-0.7, 0.4],
          [-0.36, -0.4],
        ],
        front: [
          [0.02, -1.5],
          [0.4, -1.5],
          [0.5, -0.5],
          [0.34, 0.96],
          [0.22, 0.96],
          [0.02, -0.4],
        ],
      },
      black,
      [0.26, -0.5, -0.6],
    ),
    0.025,
  );
  b.armor("elbow", plated(facing(spur, [1, 0, 0], 0.07, 0.035, 0.7, 0.12), 0.018), {
    mat: black,
    name: "spur",
  });
  const box = chamfered(
    carve(
      {
        front: [
          [0.5, -0.3],
          [1.06, -0.4],
          [1.36, -0.8],
          [1.3, -1.6],
          [0.5, -1.7],
        ],
        side: twin([
          [0.34, -0.3],
          [0.46, -0.8],
          [0.42, -1.7],
        ]),
      },
      black,
      [1, -1, 0],
    ),
    0.035,
  );
  b.armor("elbowL", plated(facing(box, [1, 0, 0], 0.09, 0.04, 0.7, 0.14), 0.022), {
    mat: black,
    name: "launcher",
  });
  b.frame("grapple", along(grapnel(0.6, 0), [0, -1, 0], [0, 0, 1], [-0.1, -0.24, 0]), {
    name: "grapnel",
  });
  hand(b, { k: 0.834, back: black, knuckle: gun });
}

function hips(b: Blueprint): void {
  const block = chamfered(
    carve(
      {
        front: twin([
          [0.66, 0.36],
          [0.84, 0.06],
          [0.62, -0.6],
          [0.3, -0.98],
        ]),
        side: [
          [-0.64, 0.36],
          [0.64, 0.36],
          [0.82, 0.06],
          [0.62, -0.6],
          [0.3, -0.98],
          [-0.44, -0.98],
          [-0.76, -0.3],
        ],
      },
      iron,
    ),
    0.05,
  );
  const prow = chamfered(
    carve(
      {
        front: twin([
          [0.4, 0.42],
          [0.46, 0],
          [0.2, -1.2],
        ]),
        side: [
          [0.4, 0.42],
          [0.9, 0.42],
          [1.2, -0.06],
          [0.84, -1.2],
          [0.4, -1.2],
        ],
      },
      black,
    ),
    0.035,
  );
  b.armor(
    "pelvis",
    add(plated(block, 0.028), plated(facing(prow, [0, 0, 1], 0.09, 0.04, 0.6, 0.14), 0.022)),
    { mat: iron, name: "block" },
  );
  const front = chamfered(
    carve(
      {
        front: [
          [-0.14, 0.34],
          [0.76, 0.34],
          [0.94, -0.3],
          [0.6, -1.7],
          [0.3, -1.7],
          [-0.16, -0.7],
        ],
        side: [
          [-0.1, 0.34],
          [0.2, 0.34],
          [0.54, -0.4],
          [0.36, -1.7],
          [0.08, -1.7],
          [-0.1, -0.5],
        ],
      },
      black,
    ),
    0.045,
  );
  b.armor("skirtF", add(plated(facing(front, [0.2, 0, 1], 0.12, 0.045, 0.8, 0.2), 0.026)), {
    mat: black,
    name: "front plate",
  });
  hinge(b, "skirtF", 0.36, 0, 0.1);
  const stern = chamfered(
    carve(
      {
        front: twin([
          [0.5, 0.2],
          [0.78, -0.3],
          [0.5, -1.7],
          [0.24, -2],
        ]),
        side: [
          [0.12, 0.2],
          [-0.12, 0.2],
          [-0.52, -0.6],
          [-0.4, -2],
          [-0.14, -2],
          [0.1, -0.6],
        ],
      },
      black,
    ),
    0.045,
  );
  sternPlates(b, stern, 0.12, black);
}

function thigh(b: Blueprint): void {
  const blank = chamfered(
      carve(
        {
          top: [
            [-0.56, 0.4],
            [-0.34, 0.86],
            [0.36, 0.98],
            [0.8, 0.6],
            [0.98, 0],
            [0.66, -0.8],
            [-0.46, -0.8],
            [-0.6, -0.3],
          ],
          side: [
            [-0.6, -0.36],
            [0.6, -0.36],
            [0.96, -1.1],
            [0.88, -2.5],
            [0.58, -3.6],
            [-0.44, -3.6],
            [-0.8, -2.2],
            [-0.8, -1],
          ],
          front: [
            [-0.48, -0.36],
            [0.62, -0.36],
            [0.98, -1.2],
            [0.88, -2.6],
            [0.62, -3.6],
            [-0.42, -3.6],
            [-0.58, -2.4],
            [-0.6, -1.1],
          ],
        },
        black,
      ),
      0.05,
    ),
    [aft, fore] = cleave(blank, through([0.3, 0, 1], [0, 0, -0.1]), 0.1),
    [wedge, left, right] = keyed(fore, 0, 0.84, -0.14 * -1, 0.08, 0.1);
  b.armor(
    "hip",
    add(
      plated(facing(wedge, [0, 0, 1], 0.12, 0.05, 0.7, 0.3), 0.028),
      ...[left, right].map((q) => plated(q, 0.024)),
      plated(facing(dye(aft, all, iron), [0.4, 0, -1], 0.12, 0.05, 0.6, 0.3), 0.028),
      core(blank, 0.1),
    ),
    { mat: black, name: "thigh" },
  );
}

function shin(b: Blueprint): void {
  const shield = chamfered(
      carve(
        {
          front: twin([
            [0.36, 0.86],
            [0.62, 0.5],
            [0.76, -0.5],
            [0.7, -2.2],
            [0.5, -3.7],
          ]),
          side: [
            [0.12, 0.86],
            [0.56, 0.86],
            [1.06, 0.2],
            [1.06, -1],
            [0.78, -2.8],
            [0.5, -3.7],
            [0.04, -3.7],
          ],
          top: twin([
            [0.3, 1.12],
            [0.76, 0.5],
            [0.76, 0],
          ]),
        },
        black,
      ),
      0.045,
    ),
    [fang, left, right] = keyed(shield, 0, 0.88, -0.25, 0.09),
    [cap, plate] = steps(fang, 0.055, through([0, 1, 0.4], [0, -0.28, 0.9]));
  b.armor(
    "knee",
    add(
      plated(facing(cap!, [0, 0.1, 1], 0.1, 0.045, 0.7, 0.14), 0.026),
      plated(facing(plate!, [0, 0, 1], 0.1, 0.05, 0.7, 0.14), 0.028),
      ...[left, right].map((q) =>
        plated(
          facing(dye(q, all, copper), [q === left ? -0.8 : 0.8, 0, 0.5], 0.09, 0.045, 0.6, 0.14),
          0.026,
        ),
      ),
      core(shield, 0.09),
    ),
    { mat: black, name: "greave" },
  );
  const calf = chamfered(
      carve(
        {
          front: twin([
            [0.42, 0.1],
            [0.62, -0.8],
            [0.56, -2.2],
            [0.34, -3.5],
          ]),
          side: [
            [0.06, 0.1],
            [-0.6, 0],
            [-1.06, -0.8],
            [-0.96, -2.1],
            [-0.4, -3.5],
            [0.06, -3.5],
          ],
        },
        black,
      ),
      0.05,
    ),
    [upper, lower] = steps(calf, 0.06, through([0, 1, -0.5], [0, -1.9, -0.9]));
  b.armor(
    "knee",
    add(
      plated(facing(upper!, [0, 0.1, -1], 0.12, 0.05, 0.7, 0.2), 0.028),
      plated(dye(lower!, all, iron), 0.026),
      core(calf, 0.1),
    ),
    { mat: black, name: "calf" },
  );
  burner(b, "knee", [0, -2.96, -0.98], [0, -0.9, -0.44], 0.32, "leg", copper);
  b.nozzle("knee", [0, -2.96, -0.98], [0, -1, 0], 0.32, "back", true);
}

function foot(b: Blueprint): void {
  const arch = chamfered(
    carve(
      {
        side: [
          [-0.6, -0.2],
          [-0.4, 0.26],
          [0.34, 0.3],
          [0.94, -0.3],
          [1.3, -0.72],
          [1.2, -0.94],
          [-0.6, -0.94],
        ],
        front: twin([
          [0.36, 0.34],
          [0.54, -0.2],
          [0.54, -0.94],
        ]),
      },
      black,
    ),
    0.045,
  );
  const heel = plated(
    facing(
      chamfered(
        carve(
          {
            side: [
              [0.4, -0.5],
              [-0.8, -0.46],
              [-1.4, -0.7],
              [-1.56, -0.92],
              [-1.44, -1.06],
              [0.4, -1.06],
            ],
            top: twin([
              [0.4, 0.4],
              [0.46, -0.6],
              [0.2, -1.56],
            ]),
          },
          black,
        ),
        0.03,
      ),
      [0, 1, -0.4],
      0.08,
      0.035,
      0.7,
      0.12,
    ),
    0.02,
  );
  b.armor("ankle", add(plated(facing(arch, [0, 0.7, 0.7], 0.1, 0.04, 0.7, 0.14), 0.024), heel), {
    mat: black,
    name: "arch",
  });
  const toe = (s: number): Solid => {
    const c = chamfered(
        carve(
          {
            side: [
              [-0.4, 0.3],
              [0.4, 0.3],
              [1.4, 0.04],
              [1.96, -0.2],
              [1.84, -0.36],
              [1.5, -0.42],
              [-0.4, -0.42],
            ],
            top: [
              [0.07 * s, -0.4],
              [0.66 * s, -0.4],
              [0.96 * s, 0.6],
              [0.8 * s, 1.96],
              [0.6 * s, 1.96],
              [0.07 * s, 0.6],
            ],
          },
          black,
          [0.5 * s, 0, 0.4],
        ),
        0.03,
      ),
      [tip, root] = steps(c, 0.05, through([0, 0, 1], [0, 0, 1.06]));
    return add(
      plated(facing(root!, [0, 1, 0.2], 0.09, 0.04, 0.7, 0.14), 0.022),
      plated(dye(tip!, all, gun), 0.02),
      core(c, 0.07),
    );
  };
  b.armor("toe", add(toe(1), toe(-1)), { mat: black, name: "claws" });
}

const HOLD: [dir: V3, face: V3, at: V3] = [
  [0, -1, 0],
  [0, 0, 1],
  [-0.38, 0, -1.308],
];
const held = (s: Solid): Solid => along(s, ...HOLD);
function cannon(b: Blueprint): void {
  const breech = chamfered(
      carve(
        {
          side: [
            [-0.6, -1.2],
            [0.3, -1.2],
            [0.6, -0.7],
            [0.62, 1.4],
            [0.3, 2.6],
            [-0.5, 2.6],
            [-0.74, 1.7],
            [-0.78, -0.4],
          ],
          front: twin([
            [0.36, -1.2],
            [0.5, -0.7],
            [0.5, 1.6],
            [0.36, 2.6],
          ]),
        },
        black,
        [0, 0.6, 0],
      ),
      0.05,
    ),
    [nose, body] = steps(breech, 0.06, through([0, 1, -0.7], [0, 1.2, 0]));
  const upper = chamfered(
      carve(
        {
          side: [
            [0.18, 2],
            [0.7, 2],
            [0.76, 3.2],
            [0.52, 9],
            [0.3, 9.79],
            [0.16, 9.79],
          ],
          front: twin([
            [0.44, 2],
            [0.44, 3.2],
            [0.24, 9.2],
            [0.18, 9.79],
          ]),
        },
        black,
        [0, 5, 0.4],
      ),
      0.03,
    ),
    [tip, root] = steps(upper, 0.05, through([0, 1, -1], [0, 6.2, 0.4]));
  const lower = chamfered(
    carve(
      {
        side: [
          [-0.3, 2.2],
          [-0.78, 2.2],
          [-0.8, 3],
          [-0.34, 7.2],
          [-0.24, 7.2],
        ],
        front: twin([
          [0.4, 2.2],
          [0.4, 3],
          [0.1, 7.2],
        ]),
      },
      copper,
      [0, 4, -0.5],
    ),
    0.03,
  );
  b.armor(
    "gun",
    held(
      add(
        plated(
          facing(facing(body!, [1, 0, 0], 0.12, 0.05, 0.8, 0.3), [-1, 0, 0], 0.12, 0.05, 0.8, 0.3),
          0.03,
        ),
        plated(dye(nose!, all, iron), 0.028),
        ...[tip!, root!].map((q) => plated(facing(q, [0, 0, 1], 0.09, 0.04, 0.8, 0.3), 0.022)),
        plated(lower, 0.022),
        core(breech, 0.1),
      ),
    ),
    {
      mat: black,
      name: "long gun",
      marks: [carried(tag(body!, [1, 0, 0], "text/w/CAPSTAN", 0.9, 0.1, 0.2, 90), ...HOLD)],
    },
  );
  b.frame(
    "gun",
    held(
      add(
        plated(
          rod(
            [
              [2, 0.26],
              [9.72, 0.22],
            ],
            gun,
            8,
          ),
          0.02,
        ),
        ...[3, 3.62, 4.24, 4.86, 5.48, 6.1, 6.72].map((y) => coil(0.42 - y * 0.012, y, 0.62)),
        plated(
          rod(
            [
              [9.7, 0.15],
              [9.74, 0.15],
            ],
            dark,
            8,
          ),
          0,
        ),
        ...[
          [0.3, 0.2],
          [-0.3, 0.2],
          [0, -0.36],
        ].map(([x, z]) =>
          move(
            plated(
              rod(
                [
                  [-2.6, 0.12],
                  [-1, 0.12],
                ],
                gun,
              ),
              0.01,
            ),
            x!,
            0,
            z!,
          ),
        ),
        aim(paint(cyl(0.15, 0, 1.7, "y", 0.03), M.rubber), [0, 0, 1], [-0.38, 0, 0.3]),
        hose(
          [
            [-0.38, 0.06, 1.86],
            [-0.36, 0.7, 1.86],
            [-0.2, 1.3, 1.3],
            [-0.1, 1.5, 0.5],
          ],
          0.12,
          { mat: gun },
        ),
      ),
    ),
    { mat: gun, name: "works" },
  );
  b.armor("gun", held(move(poles(0.72, 0, 2.5, 0.56, black), 0, -4.9, 0)), {
    mat: black,
    name: "breech rotor",
  });
  b.frame(
    "gun",
    held(
      move(
        add(
          ...[0.5, 1, 1.5, 2].map((y) => coil(0.6, y, 0.5)),
          plated(
            rod(
              [
                [-0.06, 0.54],
                [0.1, 0.54],
              ],
              spark,
              12,
            ),
            0,
          ),
          plated(
            chamfered(
              rod(
                [
                  [-0.2, 0.34],
                  [0.1, 0.44],
                ],
                gun,
                8,
              ),
              0.03,
            ),
            0.02,
          ),
          around(
            plated(
              chamfered(
                carve(
                  {
                    front: twin([
                      [0.11, -0.12],
                      [0.11, 0.1],
                    ]),
                    side: [
                      [0.3, -0.12],
                      [0.7, -0.06],
                      [0.7, 0.1],
                      [0.3, 0.1],
                    ],
                  },
                  black,
                  [0, 0, 0.5],
                ),
                0.02,
              ),
              0.012,
            ),
            "y",
            4,
          ),
        ),
        0,
        -4.9,
        0,
      ),
    ),
    { mat: gun, name: "breech core" },
  );
  b.muzzles.gun = { bone: "gun", at: [-0.38, -9.791, -1.308] };
  b.muzzles.blade = { bone: "blade", at: [0, 0, 5.908] };
}

const grapnel = (k: number, open: number): Solid => {
  const fluke = chamfered(
    carve(
      {
        side: [
          [0.1, 0.5],
          [0.34, 0.4],
          [0.62, 0.9],
          [0.56, 1.6],
          [0.2, 2.3],
          [0.12, 2.3],
        ],
        front: twin([
          [0.2, 0.4],
          [0.22, 1],
          [0.05, 2.3],
        ]),
      },
      gun,
      [0, 1.2, 0.36],
    ),
    0.02,
  );
  return scale(
    add(
      plated(
        chamfered(
          rod(
            [
              [-1, 0.2],
              [-0.6, 0.3],
              [0.5, 0.3],
              [0.8, 0.2],
            ],
            black,
          ),
          0.03,
        ),
        0.02,
      ),
      plated(
        rod(
          [
            [-0.3, 0.33],
            [0.1, 0.33],
          ],
          spark,
        ),
        0.02,
      ),
      plated(
        chamfered(
          rod(
            [
              [0.4, 0.26 + open],
              [0.72, 0.26 + open],
            ],
            black,
          ),
          0.04,
        ),
        0.02,
      ),
      around(move(plated(fluke, 0.018), 0, 0, open), "y", 4),
    ),
    k,
  );
};
export function throwGrapnel(b: Blueprint): void {
  b.frame("grapnel", turnZ(add(grapnel(1, 0.3), tracer(0.12, -1))), {
    h: 0.03,
    name: "thrown grapnel",
  });
}
