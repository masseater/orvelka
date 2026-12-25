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
  nuts,
  steps,
  tower,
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
  tag,
  through,
  type Cage,
} from "#/forge/cage.ts";
import { HARD, M, hand, piston } from "#/forge/kit.ts";
import { calfPlates, flaredHem, footArch } from "#/forge/limbs.ts";
import { add, cyl, move, paint, scale, sym, type Solid } from "#/forge/sdf.ts";
import { abdomen, hinge, skeleton } from "#/forge/skeleton.ts";
import { step } from "#/forge/turnery.ts";
import { unit, type V3 } from "#/vec.ts";

const { main: violet, second: coal, accent: bone, frame, eye, trim: silver, gun, extra: mint } = M;

export const DAVIT = {
  ...HARD,
  [violet]: { color: 0x7345d6, rough: 0.44, metal: 0 },
  [coal]: { color: 0x25262b, rough: 0.56, metal: 0.06 },
  [bone]: { color: 0xded6c6, rough: 0.46, metal: 0 },
  [silver]: { color: 0xa9adb0, rough: 0.36, metal: 0.8 },
  [mint]: { color: 0x4fd8c0, rough: 0.46, metal: 0 },
  [eye]: { color: 0x7dffe4, rough: 0.6, metal: 0, glow: 0.65 },
};

export default function davit(): Blueprint {
  const b = new Blueprint("davit", 16.9, DAVIT);
  b.joint("pelvis", "root", [0, 8.885, 0]);
  b.joint("waist", "pelvis", [0, 0.72, 0]);
  b.joint("chest", "waist", [0, 0.84, 0]);
  b.joint("neck", "chest", [0, 2.62, 0.2]);
  b.joint("head", "neck", [0, 0.3, 0.16]);
  b.pair("pauldron", "chest", [2.36, 1.98, 0.05]);
  b.pair("shoulder", "chest", [2.86, 1.62, 0.05]);
  b.chain("shoulder", {
    elbow: [0.1, -2.3, 0],
    wrist: [0, -2.3, 0.018],
    fingers: [-0.06, -0.88, 0],
    tips: [0, -0.68, 0],
  });
  b.chain("pelvis", {
    hip: [1.34, -0.3, 0],
    knee: [0.08, -3.85, 0],
    ankle: [0.04, -3.68, 0],
    toe: [0, -0.68, 0.94],
  });
  b.pair("skirtF", "pelvis", [0.66, 0.2, 0.92]);
  b.pair("skirtS", "pelvis", [1.7, 0.2, 0]);
  b.joint("skirtB", "pelvis", [0, 0.24, -0.92]);
  b.chain("chest", {
    davit: [1.62, 2.5, -2.1],
    crane: [0.24, -3.3, 0],
    claw: [0, -3.7, 0],
    talon: [0.3, -1.32, 0],
    barb: [0, -1.06, 0],
  });
  b.pair("thumb", "claw", [-0.52, -0.72, 0]);
  b.lone = new Set([
    "davitL",
    "davitR",
    "craneL",
    "craneR",
    "clawL",
    "clawR",
    "talonL",
    "talonR",
    "barbL",
    "barbR",
    "thumbL",
    "thumbR",
  ]);
  skeleton(b, 0.98);
  hips(b);
  skirts(b);
  chest(b);
  back(b);
  helm(b);
  shoulders(b);
  arm(b);
  thigh(b);
  shin(b);
  foot(b);
  jib(b);
  boat(b);
  claw(b);
  b.muzzles.clawL = { bone: "clawL", at: [0, -1.5, 0] };
  b.muzzles.clawR = { bone: "clawR", at: [0, -1.5, 0] };
  b.muzzles.palmL = { bone: "wristL", at: [0, -0.9, 0.2] };
  b.muzzles.palmR = { bone: "wristR", at: [0, -0.9, 0.2] };
  return b;
}

const digits = (
  c: Cage,
  n: V3,
  dir: V3,
  high: number,
  low: number,
  inks: readonly [number, number, number] = [violet, violet, coal],
  by = 0.12,
): Solid => {
  const cuts = [high, low].map((d): Cut => [n[0], n[1], n[2], d]),
    l = Math.hypot(...n);
  return add(
    ...steps(c, 0.1, ...cuts).map((q, i) =>
      plated(facing(dye(q, all, inks[i]!), dir, 0.11, 0.045, 0.7, 0.16), 0.028),
    ),
    core(c, by),
    inlay(c, [n[0] / l, n[1] / l, n[2] / l, low / l], mint, 0.05, 0.05),
  );
};

function hips(b: Blueprint): void {
  const block = chamfered(
    carve(
      {
        front: twin([
          [0.7, 0.46],
          [0.92, 0.1],
          [0.66, -0.6],
          [0.3, -1],
        ]),
        side: [
          [-0.7, 0.46],
          [0.6, 0.46],
          [0.84, 0.1],
          [0.6, -0.6],
          [0.3, -1],
          [-0.5, -1],
          [-0.84, -0.2],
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
            [0.26, 0.44],
            [0.36, -0.1],
            [0.24, -0.9],
            [0.1, -1.36],
          ]),
          side: [
            [0.4, 0.44],
            [0.9, 0.44],
            [1.2, -0.1],
            [0.84, -1.36],
            [0.4, -1.3],
          ],
        },
        violet,
      ),
      0.035,
    ),
    [plate, tip] = steps(prow, 0.05, flat(-0.6));
  b.armor(
    "pelvis",
    add(
      plated(block, 0.028),
      plated(facing(plate!, [0, 0.2, 1], 0.07, 0.035, 0.7, 0.1), 0.02),
      plated(dye(tip!, all, coal), 0.02),
      core(prow, 0.08),
    ),
    { mat: coal, name: "block" },
  );
  abdomen(
    b,
    chamfered(
      carve(
        {
          front: twin([
            [0.76, 0.82],
            [0.94, 0.36],
            [0.72, -0.1],
          ]),
          side: [
            [-0.5, 0.82],
            [0.56, 0.82],
            [0.84, 0.36],
            [0.66, -0.1],
            [-0.5, -0.1],
          ],
        },
        coal,
      ),
      0.05,
    ),
    coal,
  );
}

function skirts(b: Blueprint): void {
  const front = chamfered(
    carve(
      {
        front: [
          [-0.3, 0.34],
          [0.72, 0.34],
          [1, -0.3],
          [0.96, -1.3],
          [0.56, -2.3],
          [0.3, -2.3],
          [-0.26, -1.1],
        ],
        side: [
          [-0.06, 0.34],
          [0.2, 0.34],
          [0.58, -0.4],
          [0.5, -1.4],
          [0.24, -2.3],
          [0.06, -2.3],
          [-0.1, -0.5],
        ],
      },
      violet,
      [0.3, 0, 0],
    ),
    0.045,
  );
  b.armor("skirtF", digits(front, [-0.6, 0.8, 0], [0, 0, 1], -0.62, -1.24), {
    mat: violet,
    name: "front plate",
  });
  hinge(b, "skirtF", 0.36, 0, 0.1);
  const side = chamfered(
    carve(
      {
        side: [
          [-0.6, 0.3],
          [0.5, 0.3],
          [0.9, -0.3],
          [0.66, -1.5],
          [0.06, -2.5],
          [-0.3, -2.5],
          [-0.86, -1.3],
          [-0.92, -0.3],
        ],
        front: [
          [0.06, 0.3],
          [0.36, 0.3],
          [0.62, -0.4],
          [0.56, -1.4],
          [0.36, -2.5],
          [0.2, -2.5],
          [0.04, -1.2],
        ],
      },
      violet,
    ),
    0.045,
  );
  b.armor("skirtS", digits(side, [0, 0.86, 0.5], [1, 0, 0], -0.52, -1.24), {
    mat: violet,
    name: "side plate",
  });
  hinge(b, "skirtS", 0.1, 0, 0.13);
  const stern = chamfered(
    carve(
      {
        front: [
          [0.08, 0.24],
          [0.74, 0.24],
          [1.14, -0.4],
          [0.94, -1.5],
          [0.5, -2.3],
          [0.26, -2.3],
          [0.08, -1.5],
        ],
        side: [
          [0.1, 0.24],
          [-0.12, 0.24],
          [-0.62, -0.5],
          [-0.5, -1.5],
          [-0.2, -2.3],
          [-0.02, -2.3],
          [0.08, -0.6],
        ],
      },
      violet,
    ),
    0.045,
  );
  b.armor(
    "skirtB",
    sym(digits(stern, [-0.5, 0.86, 0], [0.1, 0, -1], -0.62, -1.3, [coal, violet, coal])),
    { mat: violet, name: "stern plate" },
  );
  hinge(b, "skirtB", 0.6, 0.04, 0.1);
}

function chest(b: Blueprint): void {
  const trunk = chamfered(
    carve(
      {
        front: twin([
          [0.7, 2.56],
          [1.76, 2.3],
          [1.9, 1.5],
          [1.3, 0.3],
          [0.8, -0.26],
        ]),
        side: [
          [-1.1, 2.5],
          [0.6, 2.56],
          [1, 1.8],
          [1, 0.7],
          [0.5, -0.26],
          [-0.7, -0.26],
          [-1.16, 0.6],
          [-1.24, 1.7],
        ],
      },
      coal,
    ),
    0.05,
  );
  b.armor("chest", add(plated(trunk, 0.03), sym(vent([0.3, 0.5, 5, gun], trunk, [1, -0.3, 0]))), {
    mat: coal,
    name: "trunk",
  });
  const wing = chamfered(
    carve(
      {
        front: [
          [0.3, 2.5],
          [1.3, 2.7],
          [2.2, 2.2],
          [2.14, 1.2],
          [1.4, 0.3],
          [0.44, -0.3],
          [0.3, 0.2],
        ],
        side: [
          [0.1, 2.7],
          [0.76, 2.7],
          [1.84, 1.9],
          [2.16, 1.1],
          [1.36, -0.3],
          [0.1, -0.3],
        ],
        top: [
          [0.3, 0],
          [0.3, 2.16],
          [0.6, 2.16],
          [1.5, 1.5],
          [2.2, 0.6],
          [2.2, 0],
        ],
      },
      violet,
      [1.1, 1.2, 0.9],
    ),
    0.05,
  );
  const bars = steps(wing, 0.11, [-0.5, 0.866, 0, 1.12], [-0.5, 0.866, 0, 0.36]);
  b.armor(
    "chest",
    sym(
      add(
        ...bars.map((q, i) =>
          plated(
            facing(
              facing(dye(q, all, i === 2 ? coal : violet), [0.4, 0.1, 0.9], 0.12, 0.05, 0.7, 0.2),
              [0.3, 0.7, 0.6],
              0.11,
              0.045,
              0.75,
              0.2,
            ),
            0.03,
          ),
        ),
        core(wing, 0.13),
        inlay(wing, [-0.5, 0.866, 0, 0.36], mint, 0.05, 0.05),
      ),
    ),
    { mat: violet, name: "clasped bars" },
  );
  const keel = chamfered(
      carve(
        {
          front: twin([
            [0.2, 2.3],
            [0.24, 1.4],
            [0.24, 0.3],
            [0.12, -0.4],
          ]),
          side: [
            [0.4, 2.3],
            [0.9, 2.3],
            [2, 1.5],
            [2.3, 0.96],
            [1.4, -0.4],
            [0.4, -0.4],
          ],
        },
        bone,
      ),
      0.035,
    ),
    [over, under] = steps(keel, 0.05, flat(0.94));
  b.armor(
    "chest",
    add(
      plated(over!, 0.022),
      plated(dye(under!, all, coal), 0.022),
      core(keel, 0.06),
      lit([0.07, 0.34], under!, [0, -0.4, 1]),
    ),
    { mat: bone, name: "keel" },
  );
}

const DOWN: V3 = [0.34, -0.86, -0.38],
  ABAFT: V3 = [0.2, 0.34, -0.92];
function back(b: Blueprint): void {
  const spine = chamfered(
    carve(
      {
        front: twin([
          [0.7, 2.7],
          [0.96, 1.9],
          [0.8, 0.4],
          [0.46, -0.8],
        ]),
        side: [
          [-0.9, 2.7],
          [-1.6, 2.7],
          [-1.9, 1.8],
          [-1.7, 0.2],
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
    add(plated(spine, 0.028), vent([0.36, 0.5, 6, gun], spine, [0, 0, -1], 0, 0.1)),
    { mat: coal, name: "spine", marks: [tag(spine, [0, 0.4, -1], "num/w/17", 0.46)] },
  );
  const yoke = chamfered(
    carve(
      {
        front: [
          [0.24, 2.9],
          [0.9, 3.16],
          [1.06, 2.5],
          [0.96, 1.7],
          [0.24, 1.3],
        ],
        side: [
          [-1, 2.4],
          [-1.1, 3],
          [-1.6, 3.16],
          [-2.5, 2.9],
          [-2.96, 2.3],
          [-2.5, 1.5],
          [-1, 1.3],
        ],
      },
      violet,
    ),
    0.045,
  );
  b.armor(
    "chest",
    sym(digits(yoke, [0, 0.86, -0.5], [0.1, 0.5, -1], 3.5, 2.78, [violet, violet, coal])),
    { mat: violet, name: "yoke" },
  );
  const engine = chamfered(
      carve(
        {
          front: [
            [0, -1.8],
            [0.4, -0.9],
            [0.62, 0.3],
            [0.56, 1.7],
            [-0.56, 1.7],
            [-0.62, 0.3],
            [-0.4, -0.9],
          ],
          side: [
            [0.04, -1.8],
            [0.5, -0.6],
            [0.66, 0.6],
            [0.5, 1.7],
            [-0.3, 1.7],
            [-0.4, 0.4],
            [-0.1, -1.8],
          ],
        },
        violet,
      ),
      0.04,
    ),
    at: V3 = [0.98, 0.5, -1.62];
  b.armor(
    "chest",
    sym(
      along(
        digits(engine, [0.3, 0.95, 0], [0, 0, 1], 0.74, -0.3, [coal, violet, violet]),
        DOWN,
        ABAFT,
        at,
      ),
    ),
    { mat: violet, name: "boosters" },
  );
  burners(b, "chest", step(at, unit(DOWN), 2.1), unit(DOWN), 0.42, "back", mint);
}

function helm(b: Blueprint): void {
  const shell = carve(
    {
      side: [
        [-1.4, 0.76],
        [-1.2, 1.04],
        [0.1, 1.24],
        [0.94, 0.86],
        [1.3, 0.42],
        [1, 0.32],
        [-1.1, 0.3],
      ],
      front: twin([
        [0.24, 1.24],
        [0.62, 0.9],
        [0.72, 0.3],
      ]),
      top: twin([
        [0.16, 1.3],
        [0.66, 0.6],
        [0.72, -0.4],
        [0.36, -1.4],
      ]),
    },
    violet,
    [0, 0.7, 0],
  );
  const [ridge, side] = [
      shave(shave(shell, [1, 0, 0, 0.17]), [-1, 0, 0, 0.17]),
      shave(shell, [-1, 0, 0, -0.24]),
    ],
    [root, crown] = cleave(chamfered(side, 0.022), through([0, 0.3, 1], [0, 0.8, -0.5]), 0.05);
  b.armor(
    "head",
    add(
      sym(
        add(
          plated(facing(crown, [0.6, 0.8, 0], 0.08, 0.035, 0.7, 0.1), 0.018),
          plated(dye(root, all, coal), 0.018),
        ),
      ),
      plated(dye(ridge, all, bone), 0.018),
      core(shell, 0.07),
    ),
    { mat: violet, h: 0.018, name: "crown" },
  );
  const skull = chamfered(
    carve(
      {
        front: twin([
          [0.5, 0.9],
          [0.62, 0.4],
          [0.58, 0],
          [0.34, -0.5],
        ]),
        side: [
          [-0.94, 0.9],
          [0.5, 0.9],
          [0.9, 0.4],
          [0.86, 0],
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
          [-0.9, 0.24],
          [0.4, 0.16],
          [0.98, -0.1],
          [0.84, -0.5],
          [0.2, -0.66],
          [-0.7, -0.2],
        ],
        front: [
          [0.24, 0.24],
          [0.68, 0.24],
          [0.72, -0.04],
          [0.44, -0.66],
          [0.24, -0.66],
        ],
      },
      coal,
      [0.45, -0.1, 0],
    ),
    0.022,
  );
  const chin = carve(
    {
      front: twin([
        [0.2, 0.06],
        [0.26, -0.24],
        [0.12, -0.72],
      ]),
      side: [
        [0.4, 0.06],
        [1, 0.06],
        [1.2, -0.24],
        [1, -0.72],
        [0.4, -0.5],
      ],
    },
    violet,
  );
  b.armor("head", add(sym(plated(cheek, 0.018)), plated(chin, 0.02)), {
    mat: coal,
    h: 0.018,
    name: "jaw",
  });
  const visor = plated(
    carve(
      {
        front: twin([
          [0.52, 0.29],
          [0.46, 0.18],
        ]),
        side: [
          [0.3, 0.29],
          [0.96, 0.29],
          [0.96, 0.18],
          [0.3, 0.18],
        ],
        top: twin([
          [0.1, 0.96],
          [0.54, 0.62],
          [0.54, 0.3],
        ]),
      },
      eye,
    ),
    0,
  );
  b.frame("head", add(plated(skull, 0.02), visor), { h: 0.014, name: "face" });
}

function shoulders(b: Blueprint): void {
  const roof = chamfered(
    carve(
      {
        front: [
          [-0.4, 0.3],
          [0.2, 0.96],
          [1.24, 0.96],
          [1.86, 0.3],
          [1.8, -0.3],
          [1.3, -0.56],
          [-0.3, -0.2],
        ],
        side: [
          [-1.2, 0.3],
          [-0.84, 0.96],
          [0.84, 0.96],
          [1.4, 0.2],
          [1.2, -0.56],
          [-1.2, -0.56],
          [-1.34, -0.1],
        ],
      },
      violet,
      [0.7, 0.2, 0],
    ),
    0.05,
  );
  const [cap, brim] = steps(roof, 0.1, [0.35, 0.937, 0, 0.42]),
    sides = [
      [0, 0.2, 1],
      [0, 0.2, -1],
      [0, 1, 0],
      [0.7, 0.7, 0],
    ] as const;
  const framed = (q: Cage): Solid =>
    plated(
      sides.reduce<Cage>((c, [x, y, z]) => facing(c, [x, y, z], 0.12, 0.05, 0.75, 0.2), q),
      0.03,
    );
  b.armor("pauldron", add(framed(cap!), framed(dye(brim!, all, coal)), core(roof, 0.12)), {
    mat: violet,
    name: "shoulder",
  });
  const flank = chamfered(
    carve(
      {
        front: [
          [1.1, 0],
          [1.7, 0],
          [1.9, -0.6],
          [1.7, -1.5],
          [1.4, -2.1],
          [1.2, -2.1],
          [1.06, -1],
        ],
        side: [
          [-0.9, 0],
          [0.9, 0],
          [1.16, -0.6],
          [0.8, -1.4],
          [-0.1, -2.1],
          [-0.4, -2.1],
          [-1.06, -1.2],
          [-1.16, -0.5],
        ],
      },
      violet,
      [1.4, -0.8, 0],
    ),
    0.045,
  );
  b.armor(
    "pauldron",
    digits(flank, [0, 0.88, 0.47], [1, -0.1, 0], -0.5, -1.2, [violet, violet, coal], 0.08),
    { mat: violet, name: "shoulder bars" },
  );
}

function arm(b: Blueprint): void {
  const upper = chamfered(
    carve(
      {
        front: [
          [-0.4, -0.5],
          [0.52, -0.5],
          [0.6, -1.05],
          [0.44, -1.82],
          [-0.34, -1.82],
          [-0.46, -1.05],
        ],
        side: twin([
          [0.44, -0.5],
          [0.56, -1.05],
          [0.4, -1.82],
        ]),
      },
      coal,
    ),
    0.045,
  );
  b.armor("shoulder", plated(facing(facing(upper, [0, 0, 1], 0.1), [0, 0, -1], 0.1), 0.026), {
    mat: coal,
    name: "upper arm",
  });
  const fore = chamfered(
      carve(
        {
          front: [
            [-0.44, -0.3],
            [0.3, -0.3],
            [0.8, -0.8],
            [0.84, -1.7],
            [0.6, -2.02],
            [-0.4, -2.02],
            [-0.54, -1.4],
          ],
          side: twin([
            [0.44, -0.3],
            [0.72, -1],
            [0.64, -2.02],
          ]),
        },
        violet,
      ),
      0.045,
    ),
    [plate, sleeve] = cleave(fore, through([-1, 0, 0], [0.12, 0, 0]), 0.09);
  b.armor(
    "elbow",
    add(
      plated(dye(sleeve, all, coal), 0.026),
      digits(plate, [0, 0.94, 0.34], [1, 0, 0], -0.84, -1.36, [violet, violet, bone], 0.08),
      core(fore, 0.08),
    ),
    { mat: violet, name: "gauntlet" },
  );
  const plate2 = chamfered(
    carve(
      {
        side: [
          [-0.44, -0.3],
          [0.44, -0.3],
          [0.62, -0.8],
          [0.36, -1.5],
          [-0.36, -1.5],
          [-0.62, -0.8],
        ],
        front: [
          [0.3, -0.3],
          [0.54, -0.3],
          [0.72, -0.8],
          [0.52, -1.5],
          [0.3, -1.5],
        ],
      },
      violet,
    ),
    0.04,
  );
  b.armor("wrist", plated(facing(plate2, [1, 0, 0], 0.09, 0.04, 0.7, 0.2), 0.024), {
    mat: violet,
    h: 0.02,
    name: "knuckle",
  });
  hand(b, { k: 1, back: coal, knuckle: silver });
}

function thigh(b: Blueprint): void {
  const blank = chamfered(
      carve(
        {
          top: [
            [-0.6, 0.4],
            [-0.3, 0.9],
            [0.4, 1.04],
            [0.94, 0.6],
            [1.08, 0],
            [0.7, -0.9],
            [-0.5, -0.9],
            [-0.66, -0.3],
          ],
          side: [
            [-0.6, -0.3],
            [0.6, -0.3],
            [1.04, -1],
            [0.94, -2.3],
            [0.62, -3.24],
            [-0.5, -3.24],
            [-0.88, -2.2],
            [-0.9, -1],
          ],
          front: [
            [-0.5, -0.3],
            [0.66, -0.3],
            [1.08, -1.1],
            [1, -2.4],
            [0.7, -3.24],
            [-0.46, -3.24],
            [-0.64, -2.4],
            [-0.68, -1.1],
          ],
        },
        coal,
      ),
      0.05,
    ),
    [inner, outer] = cleave(blank, [1, 0, 0.3, 0.44], 0.1);
  b.armor(
    "hip",
    add(
      plated(
        facing(
          facing(inner, [-0.3, 0, 0.9], 0.11, 0.045, 0.75, 0.3),
          [0, 0, -1],
          0.11,
          0.045,
          0.75,
          0.3,
        ),
        0.028,
      ),
      digits(outer, [0, 0.8, -0.6], [0.9, 0, 0.4], -0.96, -1.96, [violet, violet, coal]),
      core(blank, 0.1),
    ),
    { mat: coal, name: "thigh" },
  );
}

function shin(b: Blueprint): void {
  const guard = chamfered(
      carve(
        {
          front: [
            [-0.4, 1],
            [0.5, 1],
            [0.94, 0.1],
            [1.04, -1.2],
            [0.84, -2.5],
            [0.4, -3.3],
            [-0.32, -3.3],
            [-0.74, -2.5],
            [-0.9, -1.2],
            [-0.8, 0.1],
          ],
          side: [
            [0.36, 1],
            [0.7, 1],
            [1.24, 0],
            [1.3, -1],
            [1, -2.5],
            [0.62, -3.3],
            [-0.1, -3.3],
            [-0.1, -0.6],
          ],
          top: [
            [-0.9, -0.1],
            [-0.9, 0.5],
            [-0.2, 1.34],
            [0.3, 1.34],
            [1.04, 0.5],
            [1.04, -0.1],
          ],
        },
        violet,
      ),
      0.05,
    ),
    lower = shave(guard, [0, 1, 0, -0.46]),
    knee = shave(shave(guard, [0, -1, 0, 0.36]), [0, 0, -1, -0.42]);
  b.armor(
    "knee",
    add(
      plated(facing(knee, [0, 0.2, 1], 0.1, 0.045, 0.7, 0.2), 0.028),
      plated(
        [
          [0.7, 0, 0.7],
          [-0.7, 0, 0.7],
          [0, 0, 1],
        ].reduce<Cage>(
          (c, n) => facing(c, n as unknown as V3, 0.11, 0.05, 0.8, 0.2),
          shave(shave(lower, [0, 0, -1, 0]), [0, -1, 0, 1.96]),
        ),
        0.028,
      ),
      core(shave(shave(guard, [0, 0, -1, -0.38]), [0, -1, 0, 2.2]), 0.16),
    ),
    { mat: violet, name: "greave" },
  );
  const bell = tower(violet, [
    [-1.92, 0.98, 1.12, 1, 0.42, 0.06],
    [-3.6, 1.5, 1.72, 1.74, 0.72, 0.3],
  ]);
  flaredHem(b, bell, {
    arch: [0.3, -2.6, 0.72, 0.94],
    foot: -3.6,
    band: 0.44,
    inks: [violet, bone],
  });
  const calf = chamfered(
    carve(
      {
        top: [
          [-0.74, -0.08],
          [0.9, -0.08],
          [0.86, -0.56],
          [0.44, -1.1],
          [-0.36, -1.1],
          [-0.68, -0.56],
        ],
        side: [
          [-0.56, -0.44],
          [-0.08, -0.54],
          [-0.08, -3.1],
          [-0.42, -3.2],
          [-1, -2.2],
          [-1.1, -1.2],
        ],
        front: [
          [-0.5, -0.44],
          [0.64, -0.44],
          [0.92, -1.2],
          [0.76, -2.4],
          [0.4, -3.2],
          [-0.34, -3.2],
          [-0.6, -2.4],
          [-0.76, -1.2],
        ],
      },
      coal,
    ),
    0.05,
  );
  calfPlates(b, calf, coal);
  burner(b, "knee", [0.03, -2.86, -1.3], [0, -0.8, -0.6], 0.32, "leg", mint);
  const pod = chamfered(
    carve(
      {
        front: twin([
          [0.24, -0.9],
          [0.46, -1.4],
          [0.4, -2.5],
        ]),
        side: [
          [-0.6, -0.9],
          [-1.1, -0.9],
          [-1.5, -1.6],
          [-1.34, -2.5],
          [-0.6, -2.6],
        ],
      },
      violet,
    ),
    0.035,
  );
  b.armor("knee", plated(facing(pod, [0, 0.2, -1], 0.09, 0.04, 0.7, 0.14), 0.024), {
    mat: violet,
    name: "calf jet",
  });
}

function foot(b: Blueprint): void {
  const heel = chamfered(
    carve(
      {
        side: [
          [0.7, -0.5],
          [-0.8, -0.46],
          [-1.5, -0.7],
          [-1.7, -0.9],
          [-1.6, -1.055],
          [0.7, -1.055],
        ],
        top: twin([
          [0.76, 0.7],
          [0.8, -0.5],
          [0.3, -1.7],
        ]),
      },
      coal,
      [0, -0.8, -0.6],
    ),
    0.03,
  );
  const arch = footArch(0.42, 0.64, coal);
  b.armor(
    "ankle",
    add(plated(facing(arch, [0, 0.6, 0.8], 0.1, 0.04, 0.7, 0.16), 0.024), plated(heel, 0.022)),
    { mat: coal, name: "arch" },
  );
  const nail = (x0: number, x1: number, tip: number, z1: number): Solid => {
    const m = (x0 + x1) / 2,
      w = (x1 - x0) / 2,
      c = chamfered(
        carve(
          {
            side: [
              [-0.24, 0.24],
              [0.4, 0.24],
              [z1 - 0.5, 0.02],
              [z1, -0.2],
              [z1 - 0.1, -0.375],
              [-0.24, -0.375],
            ],
            top: [
              [m - w, -0.5],
              [m + w, -0.5],
              [m + w * 1.05 + tip * 0.3, 0.5],
              [m + tip + w * 0.4, z1],
              [m + tip - w * 0.4, z1],
              [m - w * 1.05 + tip * 0.3, 0.5],
            ],
          },
          violet,
          [m, 0, 0.3],
        ),
        0.03,
      ),
      [near, end] = cleave(c, through([0, 0, 1], [0, 0, z1 - 0.62]), 0.05);
    return add(
      plated(facing(near, [0, 1, 0.2], 0.08, 0.04, 0.7, 0.12), 0.022),
      plated(dye(end, all, coal), 0.02),
      core(c, 0.07),
    );
  };
  b.armor(
    "toe",
    add(nail(-0.32, 0.32, 0, 1.96), nail(0.4, 0.92, 0.22, 1.6), nail(-0.92, -0.4, -0.22, 1.6)),
    { mat: violet, name: "talons" },
  );
}

function jib(b: Blueprint): void {
  b.frame(
    "davit",
    add(
      ...(
        [
          [0.62, 0.7, gun],
          [0.42, 0.75, coal],
          [0.2, 0.8, mint],
        ] as const
      ).map(([r, x, ink]) => paint(cyl(r, -x, x, "x", 0.03), ink)),
      plated(
        chamfered(
          carve(
            {
              side: twin([
                [0.42, 0.86],
                [0.86, 0.42],
                [0.86, -0.42],
                [0.42, -0.86],
              ]),
              front: twin([
                [0.42, 0.9],
                [0.42, -0.9],
              ]),
            },
            coal,
          ),
          0.05,
        ),
        0.03,
      ),
    ),
    { name: "pivot" },
  );
  const spar = chamfered(
      carve(
        {
          front: twin([
            [0.4, 0.2],
            [0.56, -0.8],
            [0.54, -1.9],
            [0.36, -2.9],
          ]),
          side: [
            [-0.34, 0.2],
            [0.36, 0.2],
            [0.8, -0.9],
            [0.64, -1.9],
            [0.3, -2.9],
            [-0.3, -2.9],
            [-0.5, -1.9],
            [-0.5, -0.8],
          ],
        },
        violet,
      ),
      0.045,
    ),
    [near, far] = cleave(spar, [1, 0, 0, 0], 0.36);
  const half = (q: Cage, s: number): Solid[] =>
    steps(q, 0.09, flat(-2.1, 0, 0)).map((c, i) =>
      plated(facing(dye(c, all, i ? coal : violet), [s, 0, 0], 0.12, 0.05, 0.8, 0.2), 0.026),
    );
  b.armor(
    "davit",
    move(
      add(
        ...half(near, -1),
        ...half(far, 1),
        core(shave(shave(spar, [1, 0, 0, 0.4]), [-1, 0, 0, 0.4]), 0.16),
      ),
      0.12,
      0,
      0,
    ),
    { mat: violet, name: "jib" },
  );
  b.frame(
    "davit",
    add(
      piston([0.12, -0.4, -0.66], [0.2, -3, -0.7], 0.16),
      paint(move(cyl(0.5, -0.8, 0.8, "x", 0.05), 0.24, -3.3, 0), frame),
      ...(
        [
          [0.36, 0.86, coal],
          [0.17, 0.9, mint],
        ] as const
      ).map(([r, x, ink]) => move(paint(cyl(r, -x, x, "x", 0.03), ink), 0.24, -3.3, 0)),
    ),
    { name: "ram" },
  );
}

const hullOf = (): Cage =>
  chamfered(
    carve(
      {
        front: [
          [-0.62, 0.1],
          [0.6, 0.2],
          [1.16, -0.7],
          [1.36, -1.7],
          [1.1, -2.9],
          [0.76, -3.36],
          [-0.7, -3.36],
          [-0.96, -2.4],
          [-0.94, -0.6],
        ],
        side: [
          [-0.5, 0.2],
          [0.5, 0.2],
          [1, -0.7],
          [1.4, -1.7],
          [1.2, -2.7],
          [0.84, -3.36],
          [-0.84, -3.36],
          [-1.2, -2.7],
          [-1.4, -1.7],
          [-1, -0.7],
        ],
        top: [
          [-0.96, 0.7],
          [-0.5, 1.4],
          [0.5, 1.4],
          [1.36, 0.5],
          [1.36, -0.5],
          [0.5, -1.4],
          [-0.5, -1.4],
          [-0.96, -0.7],
        ],
      },
      violet,
    ),
    0.06,
  );
const shellOf = (): Solid => {
  const hull = hullOf(),
    [outer, inner] = cleave(hull, through([-1, 0, 0], [0.1, 0, 0]), 0.12),
    bars = steps(
      outer,
      0.13,
      [0.3, 0.954, 0, -0.86],
      [0.3, 0.954, 0, -1.72],
      [0.3, 0.954, 0, -2.5],
    );
  return add(
    ...bars.map((q, i) =>
      plated(
        [
          [1, 0, 0],
          [0.7, 0, 0.7],
          [0.7, 0, -0.7],
          [0, 0, 1],
          [0, 0, -1],
        ].reduce<Cage>(
          (c, d) => facing(c, d as unknown as V3, 0.13, 0.055, 0.86, 0.24),
          dye(q, all, [coal, violet, violet, bone][i]!),
        ),
        0.034,
      ),
    ),
    ...steps(inner, 0.13, flat(-0.7, -0.3), flat(-2.2, -0.3)).map((q, i) =>
      plated(
        [
          [-1, 0, 0],
          [-0.6, 0, 0.7],
          [-0.6, 0, -0.7],
        ].reduce<Cage>(
          (c, d) => facing(c, d as unknown as V3, 0.13, 0.055, 0.8, 0.24),
          dye(q, all, i === 1 ? violet : coal),
        ),
        0.03,
      ),
    ),
    core(hull, 0.16),
    inlay(hull, [0.3, 0.954, 0, -1.72], mint, 0.06, 0.07),
  );
};
const FIN = [1, -1] as const;

function boat(b: Blueprint): void {
  b.armor("crane", shellOf(), {
    mat: violet,
    name: "hull",
    marks: [tag(steps(hullOf(), 0.13, flat(-1.2), flat(-2.1))[1]!, [1, 0, 0], "num/w/17", 0.86)],
  });
  const spur = (k: 1 | -1): Solid =>
    plated(
      chamfered(
        carve(
          {
            side: [
              [0.7 * k, -0.5],
              [0.86 * k, 0.4],
              [1.2 * k, 1.1],
              [1.46 * k, 0.9],
              [1.52 * k, -0.2],
              [1.16 * k, -1.4],
            ],
            front: [
              [-0.12, 1.1],
              [0.12, 1.1],
              [0.24, -0.4],
              [0.1, -1.4],
              [-0.1, -1.4],
              [-0.24, -0.4],
            ],
          },
          coal,
          [0, 0, 1.15 * k],
        ),
        0.03,
      ),
      0.022,
    );
  b.armor("crane", add(...FIN.map(spur)), { mat: coal, name: "elbow spurs" });
  for (const z of [0.42, -0.42]) burner(b, "crane", [0, 1.02, z], [0, 1, 0], 0.36, "side", mint);
}

const PITCH = [0.66, 0, -0.66] as const;
const finger = (long: number, r: number, ink: number, hook = 0): Solid => {
  const c = chamfered(
    carve(
      {
        front: [
          [-r, 0.06],
          [r * 0.9, 0.06],
          [r * 1.25, -long * 0.3],
          [r, -long * 0.86],
          [r * 0.4 - hook, -long],
          [-r * 0.6 - hook, -long * 0.98],
          [-r - hook * 0.4, -long * 0.5],
        ],
        side: [
          [-r * 0.86, 0.06],
          [r * 0.86, 0.06],
          [r, -long * 0.3],
          [r * 0.76, -long],
          [-r * 0.76, -long],
          [-r, -long * 0.3],
        ],
      },
      ink,
    ),
    0.045,
  );
  return plated(facing(c, [1, 0, 0], 0.08, 0.04, 0.8, 0.12), 0.024);
};
const palm = (): Solid => {
  const block = chamfered(
    carve(
      {
        front: [
          [-0.44, 0.24],
          [0.5, 0.24],
          [0.78, -0.3],
          [0.66, -1.24],
          [0.3, -1.44],
          [-0.3, -1.3],
          [-0.5, -0.5],
        ],
        side: [
          [-0.7, 0.24],
          [0.7, 0.24],
          [1.08, -0.4],
          [1.04, -1.2],
          [0.86, -1.44],
          [-0.86, -1.44],
          [-1.04, -1.2],
          [-1.08, -0.4],
        ],
      },
      coal,
    ),
    0.055,
  );
  const guard = chamfered(
    carve(
      {
        front: [
          [0.46, 0],
          [0.8, 0],
          [1.04, -0.4],
          [0.96, -1.2],
          [0.7, -1.5],
          [0.4, -1.4],
        ],
        side: [
          [-0.62, 0],
          [0.62, 0],
          [0.98, -0.44],
          [0.92, -1.3],
          [0.7, -1.5],
          [-0.7, -1.5],
          [-0.92, -1.3],
          [-0.98, -0.44],
        ],
      },
      bone,
    ),
    0.05,
  );
  const lens = along(
    add(paint(cyl(0.42, 0, 0.12, "y", 0.03), silver), paint(cyl(0.3, 0.02, 0.15, "y", 0.02), eye)),
    [-1, -0.1, 0],
    [0, 0, 1],
    [-0.4, -0.72, 0],
  );
  return add(
    plated(block, 0.028),
    plated(facing(guard, [1, 0, 0], 0.11, 0.05, 0.8, 0.3), 0.028),
    nuts(guard, [1, 0, 0], 0.24, 0.055),
    paint(cyl(0.56, -0.02, 0.46, "y", 0.04), frame),
    lens,
  );
};
const row = (make: (z: number) => Solid): Solid => add(...PITCH.map((z) => move(make(z), 0, 0, z)));
const knuckles = (): Solid =>
  add(
    row(() => finger(1.04, 0.27, coal)),
    row(() => paint(cyl(0.3, -0.25, 0.25, "z", 0.04), silver)),
  );
const tips = (): Solid =>
  add(
    row(() => finger(0.98, 0.25, bone, 0.14)),
    row(() => paint(cyl(0.24, -0.23, 0.23, "z", 0.03), silver)),
  );
const thumb = (): Solid =>
  along(
    add(finger(1.24, 0.27, bone, -0.12), paint(cyl(0.32, -0.27, 0.27, "z", 0.04), silver)),
    [0.42, 0.9, 0],
    [0, 0, 1],
    [0, 0, 0],
  );

function claw(b: Blueprint): void {
  b.armor("claw", palm(), { mat: coal, name: "palm" });
  b.armor("talon", knuckles(), { mat: coal, h: 0.022, name: "fingers" });
  b.armor("barb", tips(), { mat: bone, h: 0.022, name: "tips" });
  b.armor("thumb", thumb(), { mat: bone, h: 0.022, name: "thumb" });
}

export function flyingFist(b: Blueprint): void {
  const closed = (s: Solid, x: number, y: number, up: V3): Solid =>
    along(s, up, [0, 0, 1], [x, y, 0]);
  const fist = move(
    add(
      palm(),
      closed(knuckles(), 0.3, -1.32, [0.86, 0.5, 0]),
      closed(tips(), -0.56, -1.8, [0.3, -0.95, 0]),
      closed(thumb(), -0.5, -0.8, [-0.2, 1, 0]),
    ),
    0,
    -3.7,
    0,
  );
  b.frame(
    "claw",
    scale(
      along(
        move(add(shellOf(), fist, paint(cyl(0.44, 0.5, 1.1, "y", 0.04, 0.6), gun)), 0, 2.4, 0),
        [0, 0, -1],
        [0, 1, 0],
        [0, 0, 0],
      ),
      0.86,
    ),
    { h: 0.04, name: "fist" },
  );
}
