import {
  all,
  along,
  burner,
  burners,
  core,
  facing,
  facings,
  inset,
  lit,
  nuts,
  steps,
  strata,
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
  swollen,
  tag,
  through,
  toward,
  type Cage,
} from "#/forge/cage.ts";
import { HARD, M, aim, hand, hose, hub, piston } from "#/forge/kit.ts";
import {
  booster,
  crownPlates,
  forearm,
  forkedToe,
  handle,
  heelPlates,
  instep,
  ridgedRump,
  scoped,
  shinPlates,
  skirtPin,
  thighPlates,
  triggerGuard,
  upperArm,
  visor,
} from "#/forge/limbs.ts";
import {
  add,
  cyl,
  extrude,
  fine,
  flip,
  move,
  paint,
  poly,
  sym,
  tube,
  turn,
  type Solid,
} from "#/forge/sdf.ts";
import { abdomen, flanks, hinge, skeleton } from "#/forge/skeleton.ts";
import { held, turnX, turned } from "#/forge/turnery.ts";
import { TAU } from "#/math.ts";
import { cross, unit, type V2, type V3 } from "#/vec.ts";

const { main, second: coal, accent: orange, frame, rubber, eye, trim, gun, lamp } = M;

export const KEDGE = {
  ...HARD,
  [main]: { color: 0x1e6a45, rough: 0.36, metal: 0 },
  [coal]: { color: 0x2b3033, rough: 0.4, metal: 0.2 },
  [orange]: { color: 0xee6a1c, rough: 0.4, metal: 0 },
  [eye]: { color: 0x74e6bd, rough: 0.2, metal: 0, glow: 0.6 },
};

const fluke = (l: number, w: number, t: number): Solid => {
  const blade = chamfered(
      carve(
        {
          side: [
            [-w * 0.36, 0],
            [w * 0.36, 0],
            [w, l * 0.24],
            [w * 0.92, l * 0.42],
            [w * 0.1, l],
            [-w * 0.1, l],
            [-w * 0.92, l * 0.42],
            [-w, l * 0.24],
          ],
          front: [
            [0, 0],
            [t * 0.4, 0, 0.3],
            [t, l * 0.24, 0.3],
            [t * 0.94, l * 0.42, 0.3],
            [t * 0.1, l],
            [0, l],
          ],
        },
        orange,
      ),
      0.026,
    ),
    [tip, root] = steps(blade, 0.04, through([0, 1, 0], [0, l * 0.4, 0]));
  return add(
    plated(
      [1, -1].reduce((c, k) => facing(c, [1, 0, 0.3 * k], 0.07, 0.03, 0.8, 0.08), tip!),
      0.018,
    ),
    plated(root!, 0.018),
  );
};
const sided = (c: Cage, w: number, d = 0.035, ink?: number): Cage =>
  dent(dent(c, [1, 0, 0], inset(w, d, ink)), [-1, 0, 0], inset(w, d, ink));

export default function kedge(): Blueprint {
  const b = new Blueprint("kedge", 17.6, KEDGE);
  b.joint("pelvis", "root", [0, 8.93, 0]);
  b.joint("waist", "pelvis", [0, 0.654, 0]);
  b.joint("chest", "waist", [0, 1.118, 0]);
  b.joint("neck", "chest", [0, 2.049, 0.262]);
  b.joint("head", "neck", [0, 0.453, 0.044]);
  b.pair("pauldron", "chest", [1.526, 1.743, -0.044]);
  b.pair("shoulder", "chest", [2.179, 1.482, -0.044]);
  b.pair("elbow", "shoulder", [0.122, -2.049, 0]);
  b.pair("wrist", "elbow", [0, -2.092, 0.017]);
  b.pair("fingers", "wrist", [-0.052, -0.785, 0]);
  b.pair("tips", "fingers", [0, -0.61, 0]);
  b.pair("hip", "pelvis", [0.976, -0.349, 0]);
  b.pair("knee", "hip", [0.044, -3.899, 0.044]);
  b.pair("cuff", "hip", [0.044, -3.899, 0.044]);
  b.pair("ankle", "knee", [0.044, -3.723, -0.07]);
  b.pair("toe", "ankle", [0, -0.628, 0.872]);
  b.pair("skirtF", "pelvis", [0.54, 0.392, 0.785]);
  b.pair("skirtS", "pelvis", [1.308, 0.349, 0]);
  b.joint("skirtB", "pelvis", [0, 0.349, -0.741]);
  b.joint("drum", "chest", [0, 1.351, -2.397]);
  b.joint("boom", "chest", [1.308, 2.484, -0.959]);
  b.joint("gun", "wristR", [0.436, -0.54, 0]);
  b.joint("long", "gun", [0, 0, 0]);
  b.joint("short", "gun", [0, 0, 0]);
  skeleton(b, 0.88);
  hips(b);
  skirts(b);
  chest(b);
  back(b);
  drum(b);
  boom(b);
  helm(b);
  shoulders(b);
  arm(b);
  claw(b);
  thigh(b);
  shin(b);
  foot(b);
  launcher(b);
  b.muzzles.packL = { bone: "chest", at: [1.0461, 0.523, -3.1382] };
  b.muzzles.packR = { bone: "chest", at: [-1.0461, 0.523, -3.1382] };
  b.muzzles.palm = { bone: "wristL", at: [0, -0.7846, 0.2615] };
  return b;
}

function hips(b: Blueprint): void {
  const apron = chamfered(
    carve(
      {
        front: [
          [0.05, 0.46],
          [0.36, 0.46],
          [0.46, 0.06],
          [0.4, -0.6],
          [0.2, -1],
          [0.05, -0.5],
        ],
        side: [
          [0.36, 0.46],
          [0.68, 0.46],
          [0.98, 0.02],
          [0.9, -0.5],
          [0.54, -1],
          [0.36, -1],
        ],
      },
      coal,
    ),
    0.04,
  );
  b.armor("pelvis", sym(plated(facing(apron, [0, 0.1, 1], 0.07, 0.035), 0.024)), {
    mat: coal,
    name: "apron",
  });
  const rump = chamfered(
    carve(
      {
        front: twin([
          [0.55, 0.48],
          [0.74, 0.08],
          [0.52, -0.52],
          [0.24, -0.7],
        ]),
        side: [
          [-0.24, 0.48],
          [-0.78, 0.44],
          [-0.98, 0.02, 0.24],
          [-0.84, -0.52],
          [-0.6, -0.7],
          [-0.24, -0.7],
        ],
      },
      coal,
    ),
    0.05,
  );
  ridgedRump(b, rump, coal);
  abdomen(
    b,
    chamfered(
      carve(
        {
          front: twin([
            [0.66, 1.06],
            [0.72, 0.76],
            [0.52, 0.12],
            [0.34, -0.02],
          ]),
          side: [
            [-0.2, 1.06],
            [0.62, 1.06],
            [0.8, 0.74],
            [0.6, -0.02],
            [-0.2, -0.02],
          ],
        },
        coal,
      ),
      0.045,
    ),
    main,
  );
}

function skirts(b: Blueprint): void {
  const front = chamfered(
    carve(
      {
        front: [
          [-0.32, 0.16],
          [0.46, 0.16],
          [0.76, -0.5],
          [0.66, -1.5],
          [0.44, -1.6],
          [-0.2, -0.86],
          [-0.34, -0.4],
        ],
        side: [
          [0, 0.16],
          [0.2, 0.14],
          [0.44, -0.5, 0.2],
          [0.2, -1.6],
          [0.02, -1.6],
          [-0.05, -0.46],
        ],
      },
      main,
      [0.22, 0, 0],
    ),
    0.045,
  );
  const [plate, tip] = steps(front, 0.05, through([-0.42, 0.9, 0], [0.5, -0.92, 0]));
  b.armor(
    "skirtF",
    add(
      plated(facings(plate!, [0.25, 0, 1], 0.08, 0.04, 0.85, 0.1), 0.026),
      plated(dye(tip!, all, orange), 0.024),
      core(front, 0.08),
      nuts(plate!, [0.25, 0, 1], 0.17, 0.04),
    ),
    { mat: main, name: "front" },
  );
  hinge(b, "skirtF", 0.36, -0.1, 0.1);
  const house = chamfered(
    carve(
      {
        front: [
          [0.02, 0.3],
          [0.36, 0.3],
          [0.66, -0.16],
          [0.78, -0.86],
          [0.62, -1.7],
          [0.42, -1.7],
          [0.04, -0.5],
        ],
        side: [
          [0.6, 0.3],
          [0.86, -0.3],
          [0.74, -1],
          [0.44, -1.7],
          [-0.5, -1.7],
          [-0.86, -1],
          [-0.9, -0.3],
          [-0.6, 0.3],
        ],
      },
      main,
    ),
    0.055,
  );
  const [low, box] = cleave(house, through([0, 1, 0], [0, -0.66, 0]), 0.05);
  const prong = (k: 1 | -1): Cage[] =>
    steps(
      shave(low, through([0, 0.34, -k * 0.94], [0, -0.78, 0.05 * k])),
      0.045,
      through([0, 1, -0.5 * k], [0, -1.16, 0.46 * k]),
    );
  b.armor(
    "skirtS",
    add(
      plated(facing(box, [1, 0.2, 0], 0.1, 0.045, 0.8, 0.4), 0.028),
      ...([1, -1] as const).flatMap((k) =>
        prong(k).map((c, i) => plated(dye(c, all, i ? coal : main), 0.024)),
      ),
      core(house, 0.1),
      nuts(box, [1, 0.2, 0], 0.19, 0.042),
    ),
    { mat: main, name: "side" },
  );
  skirtPin(b, 0.14, 0.4);
  const tail = chamfered(
    carve(
      {
        front: [
          [0.05, 0.18],
          [0.6, 0.18],
          [0.98, -0.42],
          [0.98, -1.16],
          [0.78, -1.5],
          [0.05, -0.36],
        ],
        side: [
          [0.12, 0.18],
          [-0.06, 0.18],
          [-0.46, -0.36],
          [-0.56, -1],
          [-0.44, -1.5],
          [0.04, -1.5],
        ],
      },
      main,
    ),
    0.045,
  );
  const [root, end] = strata(tail, [0.864, 0.503, 0], 0.045, [main, coal], 0.1);
  b.armor(
    "skirtB",
    sym(
      add(
        plated(facing(root!, [0, 0.2, -1], 0.08, 0.04, 0.8, 0.1), 0.024),
        plated(end!, 0.022),
        core(tail, 0.07),
      ),
    ),
    { mat: main, name: "stern" },
  );
  hinge(b, "skirtB", 0.56, 0.06, 0.1);
}

function chest(b: Blueprint): void {
  const post = chamfered(
    carve(
      {
        front: [
          [0.17, 2.3],
          [0.5, 2.3],
          [0.62, 2.02],
          [0.62, 1],
          [0.44, 0.06],
          [0.17, 0.06],
        ],
        side: [
          [0.1, 2.3],
          [0.9, 2.3],
          [1.62, 1.76],
          [1.8, 1.2],
          [1.44, 0.44],
          [0.9, 0.06],
          [0.1, 0.06],
        ],
      },
      coal,
    ),
    0.045,
  );
  const rungs = steps(
    post,
    0.05,
    through([0, 1, -0.3], [0, 1.72, 1.7]),
    through([0, 1, -0.1], [0, 1.3, 1.7]),
    through([0, 1, 0.1], [0, 0.88, 1.7]),
  );
  b.armor(
    "chest",
    sym(
      add(
        ...rungs.map((c, i) =>
          plated(
            i === 0 || i === 3
              ? facing(c, i ? [0, -0.5, 0.86] : [0, 0.6, 0.8], 0.07, 0.035, 0.7, 0.08)
              : c,
            0.026,
          ),
        ),
        core(post, 0.08),
      ),
    ),
    { mat: coal, name: "posts" },
  );
  b.frame(
    "chest",
    add(
      plated(
        carve(
          {
            front: twin([
              [0.2, 2.2],
              [0.2, 0.2],
            ]),
            side: [
              [0, 2.2],
              [0.8, 2.2],
              [1.46, 1.7],
              [1.5, 1.2],
              [1, 0.2],
              [0, 0.2],
            ],
          },
          gun,
        ),
        0.02,
      ),
      lit(
        [0.05, 0.3],
        carve(
          {
            front: twin([
              [0.2, 2.2],
              [0.2, 0.2],
            ]),
            side: [
              [0, 2.2],
              [0.8, 2.2],
              [1.46, 1.7],
              [1.5, 1.2],
              [1, 0.2],
              [0, 0.2],
            ],
          },
          gun,
        ),
        [0, 0.8, 0.6],
        0,
        0,
        0.02,
      ),
    ),
    { name: "channel" },
  );
  const shell = chamfered(
    carve(
      {
        front: [
          [0.67, 2.44],
          [1.24, 2.36],
          [1.74, 1.9],
          [1.74, 1.24],
          [1.2, 0.44],
          [0.67, 0.44],
        ],
        side: [
          [-0.15, 2.44],
          [0.5, 2.44],
          [1.56, 1.66],
          [1.62, 1.2],
          [1.1, 0.44],
          [-0.15, 0.44],
        ],
        top: [
          [0.67, 1.66],
          [0.9, 1.66],
          [1.74, 0.6],
          [1.74, -0.15],
          [0.67, -0.15],
        ],
      },
      main,
    ),
    0.05,
  );
  const [low, high] = cleave(shell, through([0.25, 1, 0.1], [1, 1.12, 1.4]), 0.05),
    [flash, breast] = cleave(high, through([0.2, 1, 0], [1, 1.34, 0]), 0.045);
  b.armor(
    "chest",
    sym(
      add(
        plated(facing(breast, [0.35, 0.6, 0.7], 0.1, 0.045, 0.8, 0.14), 0.028),
        plated(dye(flash, all, orange), 0.022),
        plated(facing(dye(low, all, coal), [0.5, -0.4, 0.75], 0.08, 0.05, 0.75, 0.1), 0.026),
        core(shell, 0.12),
        nuts(breast, [0.35, 0.6, 0.7], 0.2),
      ),
    ),
    { mat: main, name: "breast" },
  );
  const collar = chamfered(
    carve(
      {
        front: [
          [0.6, 1.9],
          [1.16, 1.86],
          [1.34, 2.36],
          [1.2, 2.86],
          [0.72, 2.6],
        ],
        side: [
          [0.98, 1.86],
          [0.92, 2.2],
          [0.3, 2.86],
          [-0.6, 2.86],
          [-0.96, 2.4],
          [-0.9, 1.86],
        ],
      },
      main,
    ),
    0.04,
  );
  const [aft, fore] = cleave(collar, through([0, 0.4, 1], [1, 2.6, -0.1]), 0.045);
  b.armor(
    "chest",
    sym(
      add(
        plated(facing(fore, [0.4, 0.6, 0.7], 0.07, 0.035, 0.6, 0.08), 0.022),
        plated(dye(aft, all, coal), 0.022),
        core(collar, 0.07),
      ),
    ),
    { mat: main, name: "collar" },
  );
  flanks(
    b,
    [
      [0.44, 0.2],
      [0.8, 0.2],
      [1.5, 1],
      [1.5, 1.3],
      [0.44, 1.3],
    ],
    [
      [0.4, 0.2],
      [0.56, 1.3],
      [-0.62, 1.3],
      [-0.46, 0.2],
    ],
    [0.24, 0.3, 5],
  );
}

function back(b: Blueprint): void {
  const trunk = chamfered(
    carve(
      {
        front: twin([
          [0.7, 2.5],
          [1.02, 2.1],
          [1.02, 0.5],
          [0.6, -0.5],
        ]),
        side: [
          [-0.4, 2.5],
          [-0.86, 2.5],
          [-1.06, 2.1],
          [-1.06, 0.3],
          [-1.4, -0.24],
          [-1.3, -0.5],
          [-0.4, -0.5],
        ]
          .slice(0, 4)
          .concat([
            [-1, -0.5],
            [-0.4, -0.5],
          ]) as [number, number][],
      },
      coal,
    ),
    0.06,
  );
  b.armor("chest", plated(trunk, 0.03), { mat: coal, name: "trunk" });
  const cheek = chamfered(
    carve(
      {
        side: [
          [-0.7, 2],
          [-1.3, 2.9],
          [-2.5, 3.1],
          [-3.9, 2.3],
          [-3.95, 1.9],
          [-3, 0.1],
          [-1.9, -1],
          [-1.3, -1.1],
          [-0.8, -0.2],
        ],
        front: [
          [1.02, 3.1],
          [1.34, 3.1],
          [1.74, 1.9],
          [1.72, 0.5],
          [1.36, -1.1],
          [1.02, -1.1],
        ],
        top: [
          [1.02, -0.7],
          [1.5, -0.7],
          [1.76, -1.4],
          [1.74, -2.3],
          [1.4, -3.95],
          [1.02, -3.95],
        ],
      },
      main,
    ),
    0.055,
  );
  const [rest, prow] = cleave(cheek, through([0, 0.3, 0.95], [0, 1, -1.32]), 0.05),
    [stern, plate] = cleave(rest, through([0, 0.467, 0.884], [0, 1, -2.98]), 0.05),
    [crest, flat] = steps(plate, 0.05, through([0, 0.94, 0.34], [0, 2.36, -2]));
  const cells = steps(
    dye(stern, all, coal),
    0.045,
    through([0, 0.884, -0.467], [0, 1.52, -3.4]),
    through([0, 0.884, -0.467], [0, 0.94, -3.1]),
    through([0, 0.884, -0.467], [0, 0.36, -2.8]),
  );
  const mouth = { w: 0.075, deep: 0.16, ink: gun, next: { w: 0.05, deep: -0.1, ink: orange } };
  b.armor(
    "chest",
    sym(
      add(
        plated(facing(flat!, [1, 0, 0], 0.13, 0.05, 0.8, 0.5), 0.03),
        plated(facing(crest!, [0.6, 0.8, 0], 0.08, 0.04, 0.7, 0.2), 0.028),
        plated(dye(prow, all, coal), 0.028),
        ...cells.map((c, i) =>
          plated(i ? dent(c, toward([0, -0.467, -0.884], 0.9, 0.06), mouth) : c, 0.02),
        ),
        core(cheek, 0.09),
        nuts(flat!, [1, 0, 0], 0.24, 0.045),
      ),
    ),
    { mat: main, name: "cheeks" },
  );
  burners(b, "chest", [0.6538, -0.6276, -1.9178], [0, -0.85, -0.52], 0.3487, "back");
  b.frame(
    "chest",
    add(
      sym(move(hub(0.44, 0.24, { mat: frame, cap: trim, n: 8 }), 1.66, 1.351, -2.397)),
      paint(move(cyl(0.16, -1.1, 1.1, "x", 0.02), 0, -0.24, -1.5), frame),
    ),
    { name: "axle" },
  );
}

function drum(b: Blueprint): void {
  const n = 7,
    wide = 1.24,
    coil = Array.from({ length: n }, (_, i): [number, number, number][] => {
      const at = (i - (n - 1) / 2) * (wide / n);
      return [
        [1.02, at - (wide / n) * 0.5, 0],
        [1.2, at - (wide / n) * 0.24, 0.06],
        [1.2, at + (wide / n) * 0.24, 0.06],
      ];
    }).flat();
  const teeth = 20,
    cog = Array.from({ length: teeth * 4 }, (_, i): V2 => {
      const a = ((i + 0.5) / (teeth * 4)) * TAU,
        r = i % 4 < 2 ? 1.42 : 1.3;
      return [Math.cos(a) * r, Math.sin(a) * r];
    });
  const flange = add(
    paint(extrude(poly(cog), "x", 0.72, 0.9, 0.02), coal),
    paint(cyl(1.1, 0.68, 0.94, "x", 0.02), coal),
  );
  b.frame(
    "drum",
    add(
      turnX(turned([[0, -wide / 2], ...coil, [1.02, wide / 2], [0, wide / 2]], orange)),
      sym(flange),
      sym(paint(cyl(0.4, 0.9, 1, "x"), trim)),
    ),
    { h: 0.022, name: "winch" },
  );
}

const LEAN = 0.42;
const leant = ([x, y, z]: V3): V3 => [x + LEAN * y, y, z];
const ELBOW = leant([-0.1, 2.7, -1.4]),
  WRIST = leant([-0.16, 4.1, 0.6]),
  DROP: V3 = unit([0, -0.94, 0.34]),
  INWARD: V3 = [-Math.cos(0.6), 0, -Math.sin(0.6)];
const anchor = (): Solid => {
  const shank = chamfered(
      carve(
        {
          front: twin([
            [0.22, 0.7],
            [0.36, 1.1],
            [0.36, 3.1],
          ]),
          side: [
            [-0.2, 0.7],
            [0.2, 0.7],
            [0.34, 1.1],
            [0.34, 3.1],
            [-0.34, 3.1],
            [-0.34, 1.1],
          ],
        },
        orange,
      ),
      0.05,
    ),
    crown = chamfered(
      carve(
        {
          front: twin([
            [0.98, 2.44],
            [1.16, 2.98],
            [0.4, 3.36],
          ]),
          side: [
            [-0.3, 2.44],
            [0.3, 2.44],
            [0.42, 2.9],
            [0.24, 3.36],
            [-0.24, 3.36],
            [-0.42, 2.9],
          ],
        },
        orange,
      ),
      0.05,
    ),
    arm = chamfered(
      carve(
        {
          front: [
            [0.92, 2.46],
            [1.1, 3.02],
            [1.96, 2.24],
            [1.5, 1.86],
          ],
          side: [
            [-0.28, 1.86],
            [0.28, 1.86],
            [0.38, 2.5],
            [0.28, 3.02],
            [-0.28, 3.02],
            [-0.38, 2.5],
          ],
        },
        orange,
      ),
      0.045,
    ),
    bill = chamfered(
      carve(
        {
          front: [
            [1.02, 1.6],
            [1.66, 2.24],
            [2.4, 1.86],
            [1.98, 0.3],
            [1.86, 0.34],
          ],
          side: [
            [-0.42, 2.2],
            [0.42, 2.2],
            [0.6, 1.76],
            [0.08, 0.3],
            [-0.08, 0.3],
            [-0.6, 1.76],
          ],
        },
        orange,
      ),
      0.04,
    ),
    stock = chamfered(
      carve(
        {
          front: twin([
            [0.26, 0.86],
            [0.26, 1.4],
          ]),
          side: [
            [-1.36, 0.94],
            [0, 0.86],
            [1.36, 0.94],
            [1.36, 1.32],
            [0, 1.4],
            [-1.36, 1.32],
          ],
        },
        coal,
      ),
      0.05,
    ),
    knob = chamfered(
      carve(
        {
          front: twin([
            [0.34, 0.84],
            [0.34, 1.42],
          ]),
          side: [
            [1.28, 0.84],
            [1.7, 0.96],
            [1.7, 1.3],
            [1.28, 1.42],
          ],
        },
        orange,
      ),
      0.06,
    );
  const [edge, root] = steps(bill, 0.045, through([0.5, 1, 0], [1.7, 1.42, 0]));
  return add(
    plated(shank, 0.024),
    plated(crown, 0.026),
    plated(stock, 0.024),
    sym(
      add(
        plated(arm, 0.024),
        plated(root!, 0.022),
        plated(facings(edge!, [0.35, -0.3, 1], 0.08, 0.035, 0.8, 0.1), 0.022),
      ),
    ),
    plated(knob, 0.024),
    turn(plated(knob, 0.024), 0, Math.PI, 0),
    paint(
      tube(
        Array.from({ length: 13 }, (_, i): V3 => {
          const a = (i / 12) * TAU;
          return [Math.sin(a) * 0.36, 0.52 - Math.cos(a) * 0.36, 0];
        }),
        0.1,
      ),
      trim,
    ),
  );
};
function boom(b: Blueprint): void {
  const low = unit(ELBOW),
    l1 = Math.hypot(...ELBOW),
    span: V3 = [WRIST[0] - ELBOW[0], WRIST[1] - ELBOW[1], WRIST[2] - ELBOW[2]],
    high = unit(span),
    l2 = Math.hypot(...span);
  const front = unit(cross([1, 0, 0], low)),
    over = unit(cross([-1, 0, 0], high)),
    face = unit(cross(INWARD, DROP));
  const rail = chamfered(
    carve(
      {
        front: [
          [0.17, l1 + 0.1],
          [0.36, l1],
          [0.5, l1 * 0.62],
          [0.52, 0.3],
          [0.38, -0.36],
          [0.17, -0.36],
        ],
        side: [
          [-0.26, l1 + 0.1],
          [0.24, l1 + 0.1],
          [0.5, l1 * 0.6],
          [0.52, 0.2],
          [0.24, -0.36],
          [-0.3, -0.36],
          [-0.44, 0.3],
          [-0.42, l1 * 0.6],
        ],
      },
      main,
    ),
    0.045,
  );
  const [cap, body, root] = steps(
    rail,
    0.05,
    through([0, 1, 0.5], [0, l1 * 0.76, 0]),
    through([0, 1, 0.5], [0, 0.36, 0]),
  );
  b.armor(
    "boom",
    along(
      sym(
        add(
          plated(dye(cap!, all, coal), 0.024),
          plated(facing(body!, [1, 0, 0], 0.1, 0.045, 0.8, 0.2), 0.026),
          plated(dye(root!, all, coal), 0.024),
          core(rail, 0.08),
        ),
      ),
      low,
      [-front[0], -front[1], -front[2]],
      [-0.1, 0, 0],
    ),
    { mat: main, h: 0.022, name: "lower boom" },
  );
  const shell = chamfered(
    carve(
      {
        front: twin([
          [0.24, l2 + 0.1],
          [0.36, l2 * 0.62],
          [0.46, 0.3],
          [0.34, -0.4],
        ]),
        side: [
          [-0.2, l2 + 0.1],
          [0.22, l2 + 0.1],
          [0.44, l2 * 0.56],
          [0.54, 0.16],
          [0.3, -0.4],
          [-0.3, -0.4],
          [-0.42, 0.3],
          [-0.36, l2 * 0.6],
        ],
      },
      main,
    ),
    0.05,
  );
  const [nose, plate, heel] = steps(
    shell,
    0.05,
    through([0, 1, -0.5], [0, l2 * 0.78, 0]),
    through([0, 1, -0.5], [0, 0.3, 0]),
  );
  b.armor(
    "boom",
    along(
      add(
        plated(dye(nose!, all, coal), 0.024),
        plated(
          [
            [1, 0, 0],
            [-1, 0, 0],
            [0, 0, 1],
          ].reduce((c, n) => facing(c, n as unknown as V3, 0.1, 0.045), plate!),
          0.028,
        ),
        plated(dye(heel!, all, coal), 0.024),
        core(shell, 0.09),
      ),
      high,
      over,
      ELBOW,
    ),
    { mat: main, h: 0.022, name: "upper boom" },
  );
  const palm = chamfered(
    carve(
      {
        front: twin([
          [0.16, 0.74],
          [0.4, 0.5],
          [0.5, 0.1],
          [0.34, -0.42],
        ]),
        side: [
          [-0.14, 0.74],
          [0.14, 0.74],
          [0.42, 0.24],
          [0.34, -0.42],
          [-0.34, -0.42],
          [-0.42, 0.24],
        ],
      },
      coal,
    ),
    0.045,
  );
  b.armor(
    "boom",
    along(
      add(
        ...steps(palm, 0.045, through([0, 1, 0], [0, 0.3, 0])).map((c) => plated(c, 0.024)),
        anchor(),
      ),
      DROP,
      face,
      WRIST,
    ),
    { mat: orange, h: 0.02, name: "anchor" },
  );
  b.frame(
    "boom",
    add(
      move(hub(0.5, 1.16, { mat: frame, cap: trim, n: 8 }), -0.1, 0, 0),
      move(hub(0.4, 1.1, { mat: frame, cap: trim, n: 8 }), ...ELBOW),
      move(hub(0.32, 0.9, { mat: frame, cap: trim, n: 6 }), ...WRIST),
      along(paint(cyl(0.16, 0, l1, "y", 0.01), frame), low, front, [-0.1, 0, 0]),
      piston(leant([-0.1, 0.5, 0.3]), leant([-0.12, 2.3, -0.7]), 0.1),
      paint(
        tube(
          (
            [
              [-0.1, 0.2, -0.86],
              [-0.1, 2.0, -1.66],
              [-0.12, 2.96, -2.0],
              [-0.12, 3.36, -1.6],
              [-0.14, 4.0, -0.4],
              [-0.16, 4.62, 0.46],
              [-0.16, 4.5, 0.96],
              [-0.16, 3.86, 1.04],
            ] satisfies V3[]
          ).map(leant),
          0.13,
        ),
        orange,
      ),
    ),
    { h: 0.02, name: "boom joints" },
  );
}

function helm(b: Blueprint): void {
  const whole = chamfered(
    carve(
      {
        front: twin([
          [0.26, 1.06],
          [0.56, 0.86],
          [0.66, 0.44],
          [0.56, -0.06],
          [0.28, -0.36],
        ]),
        side: [
          [-0.9, 0.44],
          [-0.76, 0.9],
          [-0.2, 1.08],
          [0.44, 1],
          [1.2, 0.62],
          [1.14, 0.24],
          [0.7, -0.36],
          [-0.3, -0.36],
          [-0.8, 0],
        ],
        top: twin([
          [0.16, 1.24],
          [0.54, 0.66],
          [0.66, 0],
          [0.5, -0.7],
          [0.2, -0.92],
        ]),
      },
      main,
    ),
    0.026,
  );
  const crown = shave(whole, [0.1, -0.98, -0.16, -0.62]),
    under = shave(whole, [-0.06, 0.98, 0.16, 0.5]);
  const [behind, before] = cleave(crown, through([0, 0.5, 1], [0, 0.9, -0.3]), 0.035),
    [chin, jaw] = cleave(under, through([0, 0.94, -0.34], [0, -0.14, 0.8]), 0.03);
  crownPlates(b, [behind, before], [0.4, 0.8, 0.45], 0.08, [main, coal]);
  visor(b, whole, [0, 0, -1, -0.42], [-0.06, 0.98, 0.16, 0.58], [0.1, -0.98, -0.16, -0.52]);
  b.armor(
    "head",
    add(
      plated(
        [1, -1].reduce(
          (c, k) =>
            dent(c, toward([0.7 * k, -0.3, 0.62], 0.8, 0.05), { w: 0.06, deep: 0.06, ink: gun }),
          dye(jaw, all, coal),
        ),
        0.012,
      ),
      plated(dye(chin, all, coal), 0.012),
      sym(vent([0.1, 0.18, 4, frame], jaw, [0.7, -0.3, 0.62], 0, 0, -0.045)),
    ),
    { mat: coal, h: 0.015, name: "jaw" },
  );
  const pod = chamfered(
    carve(
      {
        front: [
          [-0.62, 1.02],
          [-0.96, 0.96],
          [-1.0, 0.5],
          [-0.62, 0.42],
        ],
        side: [
          [0.62, 0.96],
          [0.7, 0.72],
          [0.56, 0.46],
          [-0.4, 0.42],
          [-0.66, 0.74],
          [-0.44, 1.02],
        ],
      },
      orange,
    ),
    0.024,
  );
  b.armor("head", plated(dent(pod, [0, 0, 1], { w: 0.045, deep: 0.06, ink: lamp }), 0.012), {
    mat: orange,
    h: 0.016,
    name: "search lamp",
  });
  b.armor(
    "head",
    add(
      move(hub(0.2, 0.14, { mat: frame, cap: trim, n: 6 }), 0.64, 0.4, -0.24),
      tube(
        [
          [0.72, 0.5, -0.34],
          [0.78, 0.8, -0.56],
          [0.82, 1.9, -1.1],
        ],
        0.032,
        { taper: 0.016 },
      ),
    ),
    { mat: frame, h: 0.014, name: "aerial" },
  );
}

function shoulders(b: Blueprint): void {
  const cap = chamfered(
    carve(
      {
        front: [
          [-0.36, 0.5],
          [0.1, 0.94],
          [1.16, 0.86],
          [1.74, 0.34],
          [1.72, -0.06],
          [-0.3, 0.04],
        ],
        side: [
          [1.16, -0.06],
          [1.24, 0.3],
          [0.7, 0.94],
          [-0.7, 0.94],
          [-1.24, 0.3],
          [-1.16, -0.06],
        ],
      },
      main,
    ),
    0.055,
  );
  const [outer, inner] = cleave(cap, through([-0.94, -0.34, 0], [0.24, 0.6, 0]), 0.05);
  const roof: V3 = [0.13, 0.99, 0],
    shell = plated(
      dent(facing(outer, roof, 0.12, 0.05, 0.9, 0.3), [0, -1, 0], { w: 0.1, deep: 0.12, ink: gun }),
      0.03,
    ),
    { key: _, ...spot } = { ...tag(outer, roof, "", 0.7, 0, 0), up: [0, 0, 1] as V3 };
  b.armor("pauldronL", shell, { mat: main, name: "cap", marks: [{ ...spot, key: "num/w/04" }] });
  b.armor("pauldronR", flip(shell), {
    mat: main,
    name: "cap",
    marks: [
      {
        ...spot,
        key: "anchor/w",
        at: [-spot.at[0], spot.at[1], spot.at[2]],
        n: [-spot.n[0], spot.n[1], spot.n[2]],
      },
    ],
  });
  b.armor("pauldron", add(plated(dye(inner, all, coal), 0.028), nuts(outer, roof, 0.22)), {
    mat: main,
    name: "root",
  });
  const wall = chamfered(
    carve(
      {
        side: [
          [1.18, 0.16],
          [1.3, -0.24],
          [0.62, -1.26],
          [-0.62, -1.26],
          [-1.3, -0.24],
          [-1.18, 0.16],
        ],
        front: [
          [1.3, 0.16],
          [1.78, 0.16],
          [1.96, -0.3],
          [1.82, -1.26],
          [1.6, -1.26],
          [1.34, -0.4],
        ],
      },
      main,
    ),
    0.045,
  );
  const prong = (k: 1 | -1): Cage[] =>
    steps(
      shave(wall, through([0, 0.3, -k * 0.95], [0, -0.2, 0.05 * k])),
      0.045,
      through([0, 1, -0.6 * k], [0, -0.38, 0.66 * k]),
    );
  b.armor(
    "pauldron",
    add(
      ...([1, -1] as const).flatMap((k) =>
        prong(k).map((c, i) =>
          plated(i ? dye(c, all, orange) : facing(c, [1, 0, 0], 0.09, 0.04), 0.026),
        ),
      ),
    ),
    { mat: main, name: "prongs" },
  );
  b.frame(
    "pauldron",
    add(
      paint(move(cyl(0.3, -0.1, 0.8, "x", 0.04), 0, -0.24, 0), frame),
      plated(
        chamfered(
          carve(
            {
              front: [
                [0.1, 0.1],
                [1.5, 0.1],
                [1.56, -0.9],
                [1.4, -0.9],
                [0.3, -0.1],
              ],
              side: [
                [-0.7, 0.1],
                [0.7, 0.1],
                [0.4, -0.9],
                [-0.4, -0.9],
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

function claw(b: Blueprint): void {
  const base = chamfered(
    carve(
      {
        side: [
          [-0.62, 0.3],
          [0.5, 0.5],
          [0.86, -0.2],
          [0.72, -1.5],
          [-0.72, -1.5],
          [-0.9, -0.5],
        ],
        front: [
          [0.6, 0.5],
          [0.86, 0.4],
          [1.14, -0.5],
          [1.08, -1.5],
          [0.6, -1.5],
        ],
      },
      main,
    ),
    0.045,
  );
  const [heel, plate] = cleave(base, through([0, -0.94, 0.34], [0, -0.16, 0]), 0.045);
  b.armor(
    "elbowL",
    add(
      plated(dye(heel, all, coal), 0.024),
      plated(facing(plate, [1, 0, 0], 0.11, 0.045), 0.026),
      core(base, 0.08),
      nuts(plate, [1, 0, 0], 0.2),
    ),
    { mat: main, h: 0.022, name: "claw base" },
  );
  b.armor(
    "elbowL",
    add(
      ...[1, -1].map((k) =>
        along(fluke(2.3, 0.4, 0.26), [-0.05, -0.99, -0.1 * k], [0, 0, k], [0.74, -1.24, 0.5 * k]),
      ),
    ),
    { mat: orange, h: 0.02, name: "prongs" },
  );
  b.frame(
    "elbowL",
    hose(
      [
        [0.7, 0.1, -0.5],
        [0.5, 0.5, -0.66],
        [0.3, 0.2, -0.6],
      ],
      0.07,
    ),
    { h: 0.02, name: "claw hose" },
  );
}

function arm(b: Blueprint): void {
  const upper = chamfered(
    carve(
      {
        front: [
          [-0.28, -0.42],
          [0.34, -0.42],
          [0.46, -0.92],
          [0.38, -1.66],
          [-0.2, -1.66],
          [-0.32, -0.92],
        ],
        side: [
          [-0.34, -0.42],
          [0.34, -0.42],
          [0.44, -0.92],
          [0.34, -1.66],
          [-0.34, -1.66],
          [-0.44, -0.92],
        ],
      },
      coal,
    ),
    0.05,
  );
  upperArm(b, upper, coal, 0.08);
  const fore = chamfered(
    carve(
      {
        front: twin([
          [0.38, -0.28],
          [0.52, -0.74],
          [0.56, -1.36],
          [0.44, -1.88],
        ]),
        side: [
          [-0.44, -0.28],
          [0.44, -0.28],
          [0.58, -0.78, 0.2],
          [0.6, -1.36, 0.2],
          [0.44, -1.88],
          [-0.44, -1.88],
          [-0.62, -1.3],
          [-0.58, -0.66],
        ],
      },
      main,
    ),
    0.055,
  );
  forearm(
    b,
    fore,
    [main, coal],
    through([0, 1, -0.34], [0, -0.72, 0]),
    through([0, 1, -0.34], [0, -1.54, 0]),
  );
  hand(b, { k: 0.88, back: main });
}

function thigh(b: Blueprint): void {
  const blank = chamfered(
    carve(
      {
        front: [
          [-0.42, -0.36],
          [0.48, -0.3],
          [0.84, -1.04],
          [0.72, -2.6],
          [0.46, -3.3],
          [-0.28, -3.3],
          [-0.44, -2.6],
          [-0.52, -0.96],
        ],
        side: [
          [-0.46, -0.36],
          [0.52, -0.3],
          [0.92, -1.14, 0.34],
          [0.76, -2.76, 0.34],
          [0.46, -3.3],
          [-0.34, -3.3],
          [-0.5, -2.6],
          [-0.58, -1.12],
        ],
      },
      main,
      [0.06, 0, 0],
    ),
    0.055,
  );
  thighPlates(
    b,
    blank,
    [main, coal],
    0.1,
    through([-0.42, 0.91, 0], [0.4, -0.98, 0]),
    through([-0.42, 0.91, 0], [0.4, -2.66, 0]),
  );
}

function shin(b: Blueprint): void {
  const prong = chamfered(
    carve(
      {
        front: [
          [0.03, -0.8],
          [0.03, 0.34],
          [0.5, 0.84],
          [0.66, 0.72],
          [0.64, 0.06],
          [0.46, -0.5],
          [0.2, -0.8],
        ],
        side: [
          [0.36, 0.84],
          [0.56, 0.84],
          [1.18, 0.12],
          [1, -0.8],
          [0.5, -0.8],
          [0.34, 0],
        ],
      },
      main,
    ),
    0.04,
  );
  const [chin, spear] = cleave(prong, through([0, 1, 0.4], [0, -0.06, 0.9]), 0.045);
  b.armor(
    "knee",
    sym(
      add(
        plated(facing(dye(spear, all, orange), [0.1, 0.4, 0.9], 0.07, 0.035, 0.8, 0.1), 0.024),
        plated(dye(chin, all, coal), 0.022),
        core(prong, 0.06),
      ),
    ),
    { mat: main, name: "knee" },
  );
  const shell = chamfered(
    carve(
      {
        front: twin([
          [0.46, -0.46],
          [0.78, -1.24],
          [0.82, -2.1],
          [0.62, -3],
          [0.42, -3.34],
        ]),
        side: [
          [-0.4, -0.46],
          [0.54, -0.5],
          [0.98, -1.3, 0.4],
          [0.96, -2.1, 0.4],
          [0.5, -3.34],
          [-0.36, -3.34],
          [-0.7, -2.7],
          [-1.02, -1.9],
          [-0.96, -1.1],
        ],
      },
      main,
      [0.03, 0, 0],
    ),
    0.055,
  );
  shinPlates(
    b,
    shell,
    [main, coal, coal],
    through([0, 0.22, 1], [0, -1.8, -0.16]),
    through([-0.42, 0.91, 0], [0.4, -2.5, 0]),
  );
  const boost = chamfered(
    carve(
      {
        front: twin([
          [0.22, -1],
          [0.36, -1.36],
          [0.34, -2.5],
        ]),
        side: [
          [-0.6, -1],
          [-0.92, -1],
          [-1.28, -1.6],
          [-1.28, -2.5],
          [-0.6, -2.5],
        ],
      },
      coal,
    ),
    0.04,
  );
  booster(b, boost, coal, [0.18, 0.32]);
  burner(b, "knee", [0, -2.8157, -1.1507], [0, -0.92, -0.39], 0.2267, "leg");
  const spade = chamfered(
    carve(
      {
        side: [
          [0.3, -1.1],
          [-0.5, -0.9],
          [-0.9, -1.3],
          [-0.76, -2.5],
          [-0.4, -3.5],
          [-0.24, -3.5],
          [0.3, -2.2],
        ],
        front: [
          [0.8, -0.9],
          [0.98, -0.9],
          [1.1, -1.5],
          [1.02, -2.6],
          [0.92, -3.5],
          [0.8, -3.5],
        ],
      },
      main,
    ),
    0.04,
  );
  b.armor(
    "knee",
    add(
      ...strata(spade, [0, 0.95, -0.31], 0.045, [coal, main, orange], -1.2, -1.9).map((c, i) =>
        plated(i === 1 ? facing(c, [1, 0, 0], 0.08, 0.04) : c, 0.022),
      ),
    ),
    { mat: main, h: 0.022, name: "spade" },
  );
}

function foot(b: Blueprint): void {
  const guard = chamfered(
    carve(
      {
        front: twin([
          [0.2, 0.62],
          [0.5, 0.1],
          [0.46, -0.32],
          [0.2, -0.52],
        ]),
        side: [
          [0.42, 0.58],
          [0.58, 0.6],
          [1.0, -0.06, 0.4],
          [0.98, -0.52],
          [0.42, -0.52],
        ],
      },
      main,
    ),
    0.04,
  );
  instep(b, guard, [main, coal], through([0, 1, 0.5], [0, -0.12, 0.96]));
  const heel = chamfered(
    carve(
      {
        front: twin([
          [0.26, 0],
          [0.44, -0.4],
          [0.34, -0.8],
        ]),
        side: [
          [-0.24, 0],
          [-0.6, -0.1],
          [-1.26, -0.8],
          [-0.74, -0.8],
          [-0.04, -0.46],
        ],
      },
      coal,
    ),
    0.045,
  );
  const pad = carve(
    {
      front: twin([
        [0.3, -0.74],
        [0.28, -0.96],
      ]),
      side: [
        [-1.2, -0.74],
        [-1.12, -0.96],
        [-0.7, -0.96],
        [-0.68, -0.74],
      ],
    },
    rubber,
  );
  heelPlates(b, heel, pad, coal);
  const plan: V2[] = [
    [0.06, -0.44],
    [0.52, -0.46],
    [0.84, 0.1],
    [0.74, 1.02],
    [0.5, 1.4],
    [0.34, 1.38],
    [0.06, 0.5],
  ];
  const prong = chamfered(
    carve(
      {
        front: [
          [0.06, 0.42],
          [0.3, 0.42],
          [0.8, 0.02],
          [0.84, -0.14],
          [0.06, -0.14],
        ],
        side: [
          [-0.46, 0.3],
          [-0.16, 0.42],
          [0.7, 0.18],
          [1.42, -0.06],
          [1.42, -0.14],
          [-0.46, -0.14],
        ],
        top: plan,
      },
      main,
    ),
    0.04,
  );
  const sole = carve(
    {
      front: [
        [0.08, -0.1],
        [0.8, -0.1],
        [0.74, -0.33],
        [0.08, -0.33],
      ],
      side: [
        [-0.42, -0.1],
        [-0.38, -0.33],
        [1.2, -0.33],
        [1.36, -0.1],
      ],
      top: plan.map(([x, z]): V2 => [x, z - 0.05]),
    },
    rubber,
  );
  forkedToe(b, prong, sole, [main, coal], 0.56);
}

function launcher(b: Blueprint): void {
  const grip = (s: Solid): Solid => held(s, 0.48);
  const lean = (z: number): ReturnType<typeof through> => through([0, -0.42, -0.91], [0, 0, z]);
  const body = chamfered(
    carve(
      {
        side: [
          [-1.24, 0.1],
          [-1, 0.52],
          [1.1, 0.56],
          [1.9, 0.34],
          [1.9, -0.3],
          [1.1, -0.5],
          [-0.8, -0.42],
        ],
        front: twin([
          [0.16, 0.56],
          [0.36, 0.34],
          [0.36, -0.28],
          [0.2, -0.5],
        ]),
      },
      main,
    ),
    0.045,
  );
  const [heel, middle, nose] = steps(body, 0.045, lean(-0.5), lean(1.16));
  b.armor(
    "gun",
    grip(
      add(
        plated(dye(heel!, all, coal), 0.022),
        plated(sided(middle!, 0.08), 0.026),
        plated(dye(nose!, all, coal), 0.022),
        core(body, 0.06),
      ),
    ),
    {
      mat: main,
      h: 0.02,
      name: "receiver",
      marks: [1, -1].map((s) => ({
        key: "text/w/KEDGE",
        at: [0.36 * s, -0.4, 0.5] as V3,
        n: [s, 0, 0] as V3,
        w: 0.7,
        turn: 90 * s,
      })),
    },
  );
  b.frame(
    "gun",
    grip(
      add(
        handle(
          [
            [-0.26, -0.36],
            [0.2, -0.36],
            [0.06, -1],
            [-0.32, -1],
          ],
          0.14,
        ),
        triggerGuard([
          [0, -0.4, 0.52],
          [0, -0.68, 0.46],
          [0, -0.72, 0.2],
          [0, -0.62, 0.06],
        ]),
        handle(
          [
            [1.96, -0.2],
            [2.5, -0.2],
            [2.4, -0.86],
            [2.1, -0.9],
          ],
          0.13,
        ),
        paint(cyl(0.2, 1.6, 2.6, "z", 0.02), frame),
      ),
    ),
    { h: 0.018, name: "grip" },
  );
  const magazine = chamfered(
    carve(
      {
        side: [
          [0.5, -0.42],
          [1.4, -0.42],
          [1.24, -1.2],
          [0.92, -1.36],
          [0.44, -1.2],
        ],
        front: twin([
          [0.28, -0.42],
          [0.34, -0.7],
          [0.3, -1.2],
          [0.18, -1.36],
        ]),
      },
      orange,
    ),
    0.04,
  );
  b.armor("gun", grip(plated(sided(magazine, 0.09), 0.022)), {
    mat: orange,
    h: 0.02,
    name: "magazine",
  });
  const scope = chamfered(
    carve(
      {
        side: [
          [-0.5, 0.7],
          [-0.36, 0.98],
          [0.5, 1.04],
          [0.72, 0.84],
          [0.58, 0.64],
          [-0.4, 0.62],
        ],
        front: twin([
          [0.1, 1.04],
          [0.2, 0.92],
          [0.2, 0.74],
          [0.1, 0.62],
        ]),
      },
      coal,
    ),
    0.025,
  );
  b.frame("gun", grip(add(...scoped(scope, 0.1))), { h: 0.018, name: "scope" });
  const butt = chamfered(
    carve(
      {
        side: [
          [-2.4, 0.4],
          [-1.5, 0.4],
          [-1.04, 0.16],
          [-1.08, -0.1],
          [-2.1, -0.66],
          [-2.4, -0.6],
        ],
        front: twin([
          [0.11, 0.4],
          [0.2, 0.12],
          [0.2, -0.4],
          [0.11, -0.66],
        ]),
      },
      main,
    ),
    0.035,
  );
  const [plate, stock] = cleave(butt, through([0, 0.2, 1], [0, 0, -2.12]), 0.04);
  b.armor(
    "gun",
    grip(add(plated(sided(stock, 0.09, 0.05, gun), 0.02), plated(dye(plate, all, coal), 0.02))),
    { mat: main, h: 0.02, name: "stock" },
  );
  const barrel = (from: number, to: number, w: number, cuts: readonly number[]): Solid => {
    const c = chamfered(
      carve(
        {
          side: [
            [from, -w],
            [from, w],
            [to, w * 0.86],
            [to, -w * 0.86],
          ],
          front: twin([
            [w * 0.5, w],
            [w, w * 0.5],
            [w, -w * 0.5],
            [w * 0.5, -w],
          ]),
        },
        coal,
      ),
      0.02,
    );
    return add(
      ...steps(c, 0.05, ...cuts.map(lean)).map((q) => plated(sided(q, 0.05, 0.05, gun), 0.016)),
      core(c, 0.05),
    );
  };
  const jaws = (z0: number, z1: number, w: number): Solid =>
    sym(
      plated(
        chamfered(
          carve(
            {
              side: [
                [z0, -w],
                [z0, w],
                [z0 + 0.3, w * 1.3],
                [z1, w * 0.7],
                [z1, -w * 0.7],
                [z0 + 0.3, -w * 1.3],
              ],
              top: [
                [w * 0.76, z0],
                [w * 1.1, z0],
                [w * 1.7, z0 + 0.34],
                [w * 1.3, z1],
                [w * 0.96, z1],
              ],
            },
            orange,
          ),
          0.02,
        ),
        0.014,
      ),
    );
  b.armor(
    "short",
    grip(add(barrel(1.92, 3.5, 0.28, [2.86, 2.5]), paint(cyl(0.15, 3.4, 3.98, "z", 0.02), gun))),
    { mat: coal, h: 0.018, name: "short barrel" },
  );
  b.armor("short", grip(jaws(3.3, 4, 0.22)), { mat: orange, h: 0.018, name: "short jaws" });
  b.armor(
    "long",
    grip(
      add(
        barrel(1.92, 4.3, 0.26, [3.6, 2.9]),
        paint(cyl(0.13, 4.2, 6.9, "z", 0.02), gun),
        fine(paint(cyl(0.17, 5.1, 5.24, "z", 0.02), trim), 1),
      ),
    ),
    { mat: coal, h: 0.018, name: "long barrel" },
  );
  b.armor("long", grip(jaws(6.1, 6.95, 0.2)), { mat: orange, h: 0.018, name: "long jaws" });
  b.muzzles.gun = { bone: "gun", at: [0, -4.01, 0.4795] };
  b.muzzles.fore = { bone: "gun", at: [-0.0872, -2.1793, -0.0872] };
  b.muzzles.gunLong = { bone: "gun", at: [0, -6.9739, 0.4795] };
}

export function barge(b: Blueprint): void {
  const hull = chamfered(
    carve(
      {
        side: [
          [-2.6, 0.44],
          [2.3, 0.44],
          [2.9, 0.16],
          [2.2, -0.5],
          [-2, -0.52],
          [-2.8, 0.06],
        ],
        front: twin([
          [1.16, 0.44],
          [1.5, 0.16],
          [1.4, -0.12],
          [0.9, -0.52],
        ]),
        top: twin([
          [0.6, 2.9],
          [1.5, 1.8],
          [1.5, -2.1],
          [1.1, -2.8],
        ]),
      },
      main,
    ),
    0.05,
  );
  const [bow, middle, stern] = steps(
      hull,
      0.06,
      through([0, 0.4, 1], [0, 0.1, 1.5]),
      through([0, -0.4, 1], [0, 0.1, -1.6]),
    ),
    deck = facing(middle!, [0, 1, 0], 0.16, 0.05, 0.8, 1);
  b.armor(
    "drone",
    add(
      plated(dye(bow!, all, orange), 0.026),
      plated(deck, 0.028),
      plated(dye(stern!, all, coal), 0.026),
      core(hull, 0.09),
      sym(vent([0.6, 0.1, 3, frame], middle!, [1, 0.5, 0], 0, 0, -0.03)),
    ),
    { mat: main, h: 0.022, name: "hull" },
  );
  const skid = chamfered(
    carve(
      {
        side: [
          [1.9, -0.1],
          [2.2, -0.4],
          [1.2, -0.86],
          [-1.7, -0.86],
          [-2.3, -0.5],
          [-2, -0.1],
        ],
        front: [
          [1.0, -0.1],
          [1.72, -0.1],
          [1.78, -0.4],
          [1.5, -0.86],
          [1.2, -0.86],
        ],
      },
      coal,
    ),
    0.05,
  );
  b.frame(
    "drone",
    add(
      sym(
        add(
          plated(facing(skid, [1, 0.12, 0], 0.09, 0.05, 0.96, 0.6), 0.022),
          lit([0.6, 0.045], skid, [1, 0.12, 0], 0, 0, -0.03),
        ),
      ),
      move(
        paint(add(cyl(0.74, 0.4, 0.5, "y", 0.02), cyl(0.6, 0.4, 0.56, "y", 0.02)), frame),
        0,
        0,
        -0.1,
      ),
    ),
    { h: 0.022, name: "skids" },
  );
  const house = chamfered(
    carve(
      {
        side: [
          [-0.94, 0.52],
          [0.8, 0.52],
          [1.06, 0.76],
          [0.4, 1.36],
          [-0.6, 1.36],
          [-1.1, 0.94],
        ],
        front: twin([
          [0.62, 0.52],
          [0.74, 0.8],
          [0.44, 1.36],
        ]),
      },
      main,
    ),
    0.05,
  );
  const [nose, rear] = cleave(house, through([0, 0.3, -1], [0, 0.9, 0.3]), 0.045);
  b.armor(
    "drone",
    add(plated(dye(nose, all, coal), 0.022), plated(sided(rear, 0.09), 0.024), core(house, 0.08)),
    { mat: main, h: 0.02, name: "gunhouse" },
  );
  b.frame(
    "drone",
    move(
      add(
        paint(cyl(0.15, 0.6, 2.1, "z", 0.02), gun),
        paint(cyl(0.21, 0.9, 1.2, "z", 0.02), frame),
        sym(
          plated(
            chamfered(
              carve(
                {
                  side: [
                    [1.9, -0.18],
                    [1.9, 0.18],
                    [2.2, 0.24],
                    [2.56, 0.12],
                    [2.56, -0.12],
                    [2.2, -0.24],
                  ],
                  top: [
                    [0.08, 1.9],
                    [0.22, 1.9],
                    [0.34, 2.2],
                    [0.24, 2.56],
                    [0.17, 2.56],
                    [0.08, 2.2],
                  ],
                },
                orange,
              ),
              0.02,
            ),
            0.012,
          ),
        ),
      ),
      0,
      0.94,
      0,
    ),
    { h: 0.02, name: "gun" },
  );
  b.frame("drone", lit([0.16, 0.05], rear, [0, 0.4, 1], 0, 0, 0), { h: 0.02, name: "sight" });
}

export function buoyMine(b: Blueprint): void {
  const ring8 = (r: number, k: number): V2[] => [
      [k, r],
      [r, k],
      [r, -k],
      [k, -r],
      [-k, -r],
      [-r, -k],
      [-r, k],
      [-k, r],
    ],
    eight = [0, 1, 2, 3, 4, 5, 6, 7].map((i): V3 => [
      i & 1 ? 1 : -1,
      i & 2 ? 1 : -1,
      i & 4 ? 1 : -1,
    ]);
  const gem = eight.reduce(
      (c, [x, y, z]) => shave(c, [x, y, z, 2.62]),
      carve({ front: ring8(1.58, 0.66), side: ring8(1.58, 0.66), top: ring8(1.58, 0.66) }, orange),
    ),
    body = chamfered(gem, 0.05);
  const [low, high] = cleave(body, [0, 1, 0, 0], 0.22),
    face = (c: Cage, y: number): Cage =>
      [0, 1, 2, 3].reduce(
        (q, i) =>
          facing(
            q,
            [Math.sin((i * TAU) / 4) * 0.7, y, Math.cos((i * TAU) / 4) * 0.7],
            0.14,
            0.05,
            0.96,
            0.2,
          ),
        c,
      );
  const horn = add(
    turned(
      [
        [0, 1.3],
        [0.28, 1.3],
        [0.28, 1.62],
        [0.2, 1.72],
        [0, 1.72],
      ],
      coal,
    ),
    turned(
      [
        [0, 1.7],
        [0.12, 1.7],
        [0.08, 2.12],
        [0, 2.16],
      ],
      trim,
    ),
  );
  b.frame(
    "mine",
    add(
      plated(face(high, 0.7), 0.03),
      plated(face(dye(low, all, main), -0.7), 0.03),
      core(body, 0.09),
      plated(
        dye(shave(shave(swollen(body, -0.06), [0, 1, 0, 0.055]), [0, -1, 0, 0.055]), all, eye),
        0,
      ),
      ...[0, 1, 2, 3].map((i) =>
        aim(
          horn,
          [Math.sin(((i + 0.5) * TAU) / 4), 0.5, Math.cos(((i + 0.5) * TAU) / 4)],
          [0, 0, 0],
        ),
      ),
      aim(horn, [0, -1, 0], [0, 0, 0]),
      turned(
        [
          [0, 1.5],
          [0.5, 1.5],
          [0.4, 1.8],
          [0, 1.8],
        ],
        coal,
      ),
      turned(
        [
          [0, 1.78],
          [0.12, 1.78],
          [0.12, 2.2],
          [0, 2.2],
        ],
        frame,
      ),
      turned(
        [
          [0, 2.18],
          [0.22, 2.18],
          [0.22, 2.42],
          [0, 2.42],
        ],
        eye,
      ),
      turned(
        [
          [0, 2.42],
          [0.27, 2.42],
          [0.2, 2.56],
          [0, 2.56],
        ],
        coal,
      ),
    ),
    { h: 0.03, name: "buoy mine" },
  );
}

export function flukeShot(b: Blueprint): void {
  const arm = chamfered(
    carve(
      {
        top: [
          [0.05, 0.9],
          [0.05, 1.2],
          [0.3, 1],
          [0.94, 0.06],
          [0.86, -0.14],
          [0.66, -0.08],
          [0.05, 0.5],
        ],
        front: [
          [0.05, 0.17],
          [0.4, 0.17],
          [0.94, 0.05],
          [0.94, -0.05],
          [0.4, -0.17],
          [0.05, -0.17],
        ],
      },
      orange,
    ),
    0.03,
  );
  const shank = chamfered(
    carve(
      {
        side: [
          [1.06, 0.13],
          [1.06, -0.13],
          [-1, -0.2],
          [-1.24, 0],
          [-1, 0.2],
        ],
        top: twin([
          [0.13, 1.06],
          [0.16, -1],
          [0.06, -1.24],
        ]),
      },
      coal,
    ),
    0.03,
  );
  b.frame(
    "fluke",
    add(
      sym(plated(arm, 0.018)),
      ...steps(shank, 0.05, through([0, 0, 1], [0, 0, -0.5])).map((c) => plated(c, 0.016)),
      fine(paint(cyl(0.09, -1.3, -1.2, "z"), eye), 1),
    ),
    { h: 0.03, name: "fluke shot" },
  );
}
