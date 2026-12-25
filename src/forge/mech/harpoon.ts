import {
  all,
  along,
  burner,
  burners,
  core,
  facing,
  facings,
  lit,
  nuts,
  opposite,
  rod,
  split,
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
  type Cage,
} from "#/forge/cage.ts";
import { HARD, M, hand, hub, piston } from "#/forge/kit.ts";
import { booster, hamstring, ridgedRump, skirtPin, visor } from "#/forge/limbs.ts";
import { add, box, cyl, fine, move, paint, sym, turn, type Solid } from "#/forge/sdf.ts";
import { abdomen, flanks, hinge, skeleton } from "#/forge/skeleton.ts";
import { turnZ, turned } from "#/forge/turnery.ts";
import type { V3 } from "#/vec.ts";

const { main, second: bone, accent: coal, frame, rubber, eye, heat, trim, gun } = M;

export const HARPOON = {
  ...HARD,
  [main]: { color: 0x8c1527, rough: 0.4, metal: 0 },
  [bone]: { color: 0xe6d8b6, rough: 0.42, metal: 0 },
  [coal]: { color: 0x33262a, rough: 0.5, metal: 0.1 },
  [eye]: { color: 0x9be03a, rough: 0.2, metal: 0, glow: 0.7 },
};

const PALM: V3 = [1.107, -2.96, 0];

export default function harpoon(): Blueprint {
  const b = new Blueprint("harpoon", 17.4, HARPOON);
  b.joint("pelvis", "root", [0, 9.508, 0]);
  b.joint("waist", "pelvis", [0, 0.714, 0]);
  b.joint("chest", "waist", [0, 0.892, 0]);
  b.joint("neck", "chest", [0, 2.677, 0.65]);
  b.joint("head", "neck", [0, 0.402, 0.223]);
  b.pair("pauldron", "chest", [2.299, 2.186, -0.093]);
  b.pair("shoulder", "chest", [3.198, 1.785, -0.093]);
  b.pair("elbow", "shoulder", [0.118, -2.276, 0]);
  b.pair("wrist", "elbow", [0, -2.554, 0.022]);
  b.pair("fingers", "wrist", [-0.061, -0.916, 0]);
  b.pair("tips", "fingers", [0, -0.712, 0]);
  b.pair("hip", "pelvis", [1.165, -0.357, 0]);
  b.pair("knee", "hip", [0.066, -4.151, 0.049]);
  b.pair("cuff", "hip", [0.066, -4.151, 0.049]);
  b.pair("ankle", "knee", [0.071, -3.929, -0.107]);
  b.pair("toe", "ankle", [0, -0.714, 0.892]);
  b.pair("skirtF", "pelvis", [0.673, 0.375, 0.881]);
  b.pair("skirtS", "pelvis", [1.445, 0.321, 0]);
  b.joint("skirtB", "pelvis", [0, 0.357, -0.881]);
  b.joint("rack", "chest", [0.9, 1.963, -2.413]);
  b.joint("blade", "wristR", [0.509, -0.634, 0]);
  skeleton(b, 0.94);
  hips(b);
  skirts(b);
  chest(b);
  back(b);
  wing(b);
  helm(b);
  shoulders(b);
  arm(b);
  launcher(b);
  thigh(b);
  shin(b);
  foot(b);
  lance(b);
  return b;
}

const rise = (x: number, y: number, k = 0.577): Cut => through([-k, 1, 0], [x, y, 0]);

const irons = (l: number, w: number, t = w * 0.34, c = 0.014): Solid => {
  const leaf = chamfered(
    carve(
      {
        front: [
          [0.03, l],
          [0.05, l],
          [w * 0.7, l * 0.62],
          [w, l * 0.34],
          [w * 0.8, l * 0.06],
          [w * 0.42, -l * 0.03],
          [0.03, -l * 0.03],
        ],
        top: [
          [0.03, t],
          [w * 0.5, t * 0.66],
          [w, 0.02],
          [w, -0.02],
          [w * 0.5, -t * 0.66],
          [0.03, -t],
        ],
      },
      bone,
    ),
    c,
  );
  const barb = chamfered(
    carve(
      {
        front: [
          [w * 0.86, l * 0.44],
          [w * 1.34, l * 0.3],
          [w * 2.24, -l * 0.17],
          [w * 2.12, -l * 0.21],
          [w * 1.0, l * 0.12],
        ],
        top: [
          [0.03, t * 0.8],
          [w * 1.2, t * 0.6],
          [w * 2.3, 0.03],
          [w * 2.3, -0.03],
          [w * 1.2, -t * 0.6],
          [0.03, -t * 0.8],
        ],
      },
      main,
    ),
    c,
  );
  return add(
    sym(add(plated(leaf, c * 0.6), plated(barb, c * 0.6))),
    move(paint(box(0.05, l * 0.36, t * 0.5, 0.01), eye), 0, l * 0.36, 0),
  );
};

function hips(b: Blueprint): void {
  abdomen(
    b,
    chamfered(
      carve(
        {
          front: twin([
            [0.7, 0.82],
            [0.78, 0.58],
            [0.6, 0.06],
            [0.42, -0.06],
          ]),
          side: [
            [-0.2, 0.82],
            [0.64, 0.82],
            [0.84, 0.56, 0.3],
            [0.68, -0.06],
            [-0.2, -0.06],
          ],
        },
        coal,
      ),
      0.045,
    ),
    bone,
  );
  const rump = chamfered(
    carve(
      {
        front: twin([
          [0.66, 0.5],
          [0.9, 0.1],
          [0.7, -0.6],
          [0.3, -0.85],
        ]),
        side: [
          [-0.3, 0.5],
          [-0.86, 0.46],
          [-1.14, 0, 0.24],
          [-0.98, -0.6],
          [-0.7, -0.85],
          [-0.3, -0.85],
        ],
      },
      coal,
    ),
    0.05,
  );
  ridgedRump(b, rump, coal);
  const apron = chamfered(
    carve(
      {
        front: twin([
          [0.42, 0.5],
          [0.56, 0.12],
          [0.42, -0.5],
          [0.12, -1.3],
        ]),
        side: [
          [0.4, 0.5],
          [0.8, 0.5],
          [1.12, 0.05, 0.4],
          [1.02, -0.5, 0.4],
          [0.62, -1.3],
          [0.4, -1.3],
        ],
      },
      coal,
    ),
    0.045,
  );
  b.armor("pelvis", plated(facings(apron, [0.4, 0.1, 0.9], 0.07, 0.035), 0.024), {
    mat: coal,
    name: "apron",
  });
}

function skirts(b: Blueprint): void {
  const front = chamfered(
    carve(
      {
        front: [
          [-0.5, 0.2],
          [0.42, 0.2],
          [0.8, -0.5],
          [0.64, -1.24],
          [0.12, -2.5],
          [-0.02, -2.5],
          [-0.46, -1.1],
          [-0.58, -0.4],
        ],
        side: [
          [0, 0.2],
          [0.24, 0.18],
          [0.52, -0.55, 0.3],
          [0.2, -2.5],
          [0.06, -2.5],
          [-0.06, -0.55],
        ],
      },
      bone,
      [0.06, 0, 0],
    ),
    0.045,
  );
  const [inner, outer] = split(front, 0.06),
    [low, high] = [
      steps(outer!, 0.05, rise(0.06, -1.5)),
      steps(inner!, 0.05, rise(0.06, -1.5, -0.577)),
    ]
      .map((c) => c)
      .reduce<Cage[][]>(
        (out, c) => [
          [...out[0]!, c[1]!],
          [...out[1]!, c[0]!],
        ],
        [[], []],
      );
  b.armor(
    "skirtF",
    add(
      ...high!.map((c, i) =>
        plated(facing(c, [i ? -0.3 : 0.3, 0, 1], 0.08, 0.035, 0.8, 0.12), 0.024),
      ),
      ...low!.map((c) => plated(dye(c, all, coal), 0.022)),
      core(front, 0.08),
    ),
    { mat: bone, name: "front" },
  );
  hinge(b, "skirtF", 0.36, -0.1, 0.1);
  const house = chamfered(
    carve(
      {
        front: [
          [0.04, 0.42],
          [0.44, 0.42],
          [0.92, -0.5],
          [0.98, -1.5],
          [0.7, -3.1],
          [0.44, -3.1],
          [0.1, -0.9],
        ],
        side: [
          [0.66, 0.42],
          [0.98, -0.2],
          [0.62, -1.6],
          [-0.42, -3.1],
          [-0.64, -3.1],
          [-1.06, -1.7],
          [-1.16, -0.3],
          [-0.8, 0.42],
        ],
      },
      bone,
    ),
    0.055,
  );
  const cut = (z: number, y: number): Cut => through([0, 0.87, 0.5], [0, y, z]),
    [top, band, tail] = steps(house, 0.05, cut(0, -0.9), cut(0, -1.75));
  b.armor(
    "skirtS",
    add(
      plated(facing(top!, [1, 0, 0], 0.1, 0.045, 0.85, 0.4), 0.028),
      plated(dye(band!, all, coal), 0.026),
      plated(facing(tail!, [1, 0, 0], 0.1, 0.04, 0.8, 0.3), 0.026),
      core(house, 0.1),
      nuts(top!, [1, 0, 0], 0.18, 0.042),
    ),
    { mat: bone, name: "side" },
  );
  skirtPin(b, 0.15, 0.46);
  const stern = chamfered(
    carve(
      {
        front: [
          [0.04, 0.2],
          [0.62, 0.2],
          [1.0, -0.5],
          [0.86, -1.3],
          [0.3, -2.7],
          [0.18, -2.7],
          [0.04, -1.2],
        ],
        side: [
          [0.12, 0.2],
          [-0.08, 0.2],
          [-0.54, -0.5, 0.2],
          [-0.5, -1.4],
          [-0.2, -2.7],
          [0, -2.7],
        ],
      },
      bone,
    ),
    0.045,
  );
  const [root, tip] = steps(stern, 0.05, rise(0.04, -1.2));
  b.armor(
    "skirtB",
    sym(
      add(
        plated(facing(root!, [0.2, 0.1, -1], 0.09, 0.04), 0.026),
        plated(dye(tip!, all, coal), 0.024),
        core(stern, 0.08),
      ),
    ),
    { mat: bone, name: "stern" },
  );
  hinge(b, "skirtB", 0.6, 0.06, 0.11);
}

function chest(b: Blueprint): void {
  const bow = chamfered(
    carve(
      {
        front: twin([
          [0.6, 2.66],
          [1.86, 2.5],
          [2.14, 1.98],
          [1.9, 1.42],
          [0.06, 0.8],
        ]),
        side: [
          [-0.2, 2.66],
          [0.62, 2.66],
          [2.24, 1.62],
          [2.28, 1.3],
          [1.86, 0.8],
          [-0.2, 0.8],
        ],
        top: twin([
          [0.05, 2.36],
          [1.2, 1.36],
          [2.14, 0.42],
          [2.14, -0.2],
        ]),
      },
      bone,
    ),
    0.055,
  );
  const [, right] = split(bow, 0, 0.06),
    wedge = through([-0.42, 0.9, 0.12], [1.12, 1.76, 1.3]);
  const [low, high] = cleave(right!, wedge, 0.05);
  b.frame("chest", core(bow, 0.15), { name: "cavity" });
  b.armor(
    "chest",
    sym(
      add(
        plated(facing(high, [0.4, 0.6, 0.6], 0.1, 0.045, 0.7, 0.2), 0.028),
        plated(facing(low, [0.6, -0.1, 0.8], 0.09, 0.045, 0.7, 0.2), 0.028),
        nuts(high, [0.4, 0.6, 0.6], 0.2),
      ),
    ),
    { mat: bone, name: "bow" },
  );
  b.frame("chest", paint(move(turn(box(0.024, 0.42, 0.05, 0.008), -1, 0, 0), 0, 1.97, 1.62), eye), {
    name: "seam light",
  });
  const rib = chamfered(
    carve(
      {
        front: twin([
          [1.74, 1.7],
          [1.62, 1.02],
          [0.06, 0.3],
        ]),
        side: [
          [-0.1, 1.7],
          [1.66, 1.7],
          [1.76, 0.86],
          [1.4, 0.3],
          [-0.1, 0.3],
        ],
        top: twin([
          [0.05, 1.92],
          [1, 1.06],
          [1.74, 0.3],
          [1.74, -0.1],
        ]),
      },
      coal,
    ),
    0.045,
  );
  const cheek = shave(rib, [-1, 0, 0, -0.03]);
  b.armor(
    "chest",
    sym(
      add(
        plated(facing(cheek, [0.6, -0.1, 0.8], 0.08, 0.07, 0.7, 0.2), 0.026),
        vent([0.4, 0.16, 4, frame], cheek, [0.6, -0.1, 0.8], 0, 0, -0.06),
      ),
    ),
    { mat: coal, name: "ribs" },
  );
  const belly = chamfered(
    carve(
      {
        front: twin([
          [1.36, 1.1],
          [1.22, 0.5],
          [0.06, -0.12],
        ]),
        side: [
          [-0.1, 1.1],
          [1.3, 1.1],
          [1.4, 0.4],
          [1.04, -0.12],
          [-0.1, -0.12],
        ],
        top: twin([
          [0.05, 1.54],
          [0.8, 0.86],
          [1.36, 0.2],
          [1.36, -0.1],
        ]),
      },
      bone,
    ),
    0.04,
  );
  b.armor("chest", plated(belly, 0.024), { mat: bone, name: "forefoot" });
  const collar = chamfered(
    carve(
      {
        front: [
          [0.56, 2],
          [1.3, 1.9],
          [1.56, 2.6],
          [1.4, 2.86],
          [0.72, 2.6],
        ],
        side: [
          [1.1, 1.9],
          [1.0, 2.3],
          [0.4, 2.86],
          [-0.6, 2.86],
          [-1.0, 2.4],
          [-1.0, 1.9],
        ],
      },
      coal,
    ),
    0.04,
  );
  b.armor("chest", sym(plated(facing(collar, [0, 0.8, 0.5], 0.07, 0.035, 0.7, 0.08), 0.022)), {
    mat: coal,
    name: "collar",
  });
  flanks(
    b,
    [
      [0.5, 0.3],
      [0.9, 0.3],
      [1.7, 1.2],
      [1.76, 1.7],
      [0.5, 1.7],
    ],
    [
      [0.44, 0.3],
      [0.6, 1.7],
      [-0.7, 1.7],
      [-0.5, 0.3],
    ],
    [0.26, 0.32, 5],
  );
}

function back(b: Blueprint): void {
  const trunk = chamfered(
    carve(
      {
        front: twin([
          [0.7, 2.7],
          [1.5, 2.3],
          [1.5, 1.2],
          [0.6, 0.1],
        ]),
        side: [
          [-0.4, 2.7],
          [-1.1, 2.7],
          [-1.5, 2],
          [-1.42, 0.8],
          [-0.96, 0.1],
          [-0.4, 0.1],
        ],
      },
      coal,
    ),
    0.06,
  );
  b.armor("chest", plated(trunk, 0.03), { mat: coal, name: "trunk" });
  const spine = chamfered(
    carve(
      {
        front: [
          [0.04, 2.3],
          [0.9, 3.0],
          [1.14, 2.84],
          [0.98, 1.7],
          [0.24, -0.5],
          [0.04, -0.5],
        ],
        side: [
          [-1.2, 3],
          [-1.44, 3],
          [-1.9, 2, 0.1],
          [-1.86, 1],
          [-1.4, -0.5],
          [-1.2, -0.5],
        ],
      },
      bone,
    ),
    0.05,
  );
  const [upper, lower] = steps(spine, 0.05, rise(0.04, 0.72));
  b.armor(
    "chest",
    sym(
      add(
        plated(facing(upper!, [0.1, 0.1, -1], 0.11, 0.045), 0.028),
        plated(dye(lower!, all, coal), 0.024),
        core(spine, 0.08),
      ),
    ),
    { mat: bone, name: "spine", marks: [opposite(tag(upper!, [0.1, 0.1, -1], "num/k/08", 0.56))] },
  );
  const pod = chamfered(
    carve(
      {
        front: [
          [0.52, 1],
          [1.4, 1.2],
          [1.72, 0.6],
          [1.52, -0.2],
          [0.52, -0.2],
        ],
        side: [
          [-0.9, 1.2],
          [-1.4, 1.2],
          [-2.4, 0.36],
          [-2.5, -0.02],
          [-1.2, -0.5],
        ],
      },
      coal,
    ),
    0.055,
  );
  b.armor(
    "chest",
    sym(
      add(
        plated(facing(pod, [0, 0.7, -0.7], 0.1, 0.05, 0.8, 0.2), 0.028),
        vent([0.24, 0.24, 4, frame], pod, [0, 0.7, -0.7], 0, 0, -0.05),
      ),
    ),
    { mat: coal, name: "pods" },
  );
  burners(b, "chest", [1.0, -0.6, -2.3], [0, -0.878, -0.479], 0.43, "back");
}

const FAN = [0, 1, 2, 3, 4].map((i) => {
  const a = ((4 + 10 * i) * Math.PI) / 180,
    k = 0.16;
  return {
    a,
    at: [0.16 + 0.64 * i, 0.1 - 0.13 * i, -0.36] as V3,
    dir: [Math.sin(a), Math.cos(a) * Math.cos(k), -Math.cos(a) * Math.sin(k)] as V3,
    high: 5.3 - 0.4 * i,
    low: 1.25 - 0.1 * i,
  };
});
function wing(b: Blueprint): void {
  const quiver = chamfered(
    carve(
      {
        front: [
          [-0.62, -0.7],
          [-0.42, 0.5],
          [0.3, 0.84],
          [2.9, 0.42],
          [3.3, 0],
          [2.9, -0.86],
          [0.5, -1.36],
          [-0.1, -1.36],
        ],
        side: [
          [-0.02, 0.84],
          [-0.5, 0.84],
          [-0.76, 0.3],
          [-0.72, -0.8],
          [-0.46, -1.36],
          [-0.02, -1.36],
        ],
      },
      bone,
    ),
    0.05,
  );
  const cells = steps(
    quiver,
    0.05,
    ...FAN.slice(0, 4)
      .map(({ a, at }) =>
        through([Math.cos(a + 0.09), -Math.sin(a + 0.09), 0], [at[0] + 0.32, at[1], 0]),
      )
      .reverse(),
  ).reverse();
  const floor = through([0.12, 1, 0], [0, -0.74, 0]);
  b.armor(
    "rack",
    add(
      ...cells.flatMap((c) => {
        const [low, high] = cleave(c, floor, 0.045);
        return [
          plated(facing(high, [0, 0, -1], 0.08, 0.045, 0.8, 0.1), 0.022),
          plated(dye(low, all, coal), 0.02),
          lit([0.03, 0.11], high, [0, 0, -1], 0, 0.3, -0.03),
        ];
      }),
      core(quiver, 0.09),
    ),
    { mat: bone, h: 0.022, name: "quiver" },
  );
  const dart = (high: number, low: number): Solid =>
    add(
      plated(
        chamfered(
          rod(
            [
              [-low - 0.24, 0.15],
              [-low, 0.2],
              [-low + 0.24, 0.13],
            ],
            coal,
          ),
          0.02,
        ),
        0.012,
      ),
      plated(
        rod(
          [
            [-low, 0.13],
            [high - 2.3, 0.13],
          ],
          coal,
        ),
        0.012,
      ),
      plated(
        chamfered(
          rod(
            [
              [high - 2.96, 0.15],
              [high - 2.84, 0.22],
              [high - 2.44, 0.22],
              [high - 2.2, 0.13],
            ],
            coal,
          ),
          0.02,
        ),
        0.012,
      ),
      move(irons(2.4, 0.4), 0, high - 2.4, 0),
    );
  FAN.forEach(({ at, dir, high, low }, i) => {
    b.armor("rack", along(dart(high, low), dir, [0, 0, 1], at), {
      mat: coal,
      h: 0.02,
      name: `iron ${i + 1}`,
    });
    b.muzzles[`lance${i + 1}`] = {
      bone: "rack",
      at: [at[0] + dir[0] * high, at[1] + dir[1] * high, at[2] + dir[2] * high],
    };
  });
  b.frame(
    "rack",
    add(
      paint(move(cyl(0.26, -0.5, 0.4, "z", 0.03), 0, 0, 0.5), frame),
      move(hub(0.42, 0.3, { mat: frame, cap: trim, n: 6 }), -0.7, -0.1, 0.1),
    ),
    { name: "arm" },
  );
}

function helm(b: Blueprint): void {
  const whole = chamfered(
    carve(
      {
        front: twin([
          [0.1, 1.24],
          [0.44, 1.06],
          [0.7, 0.62],
          [0.62, 0.1],
          [0.24, -0.46],
        ]),
        side: [
          [-1.24, 0.8],
          [-1.0, 1.14],
          [-0.3, 1.26],
          [1.7, 0.42],
          [1.72, 0.26],
          [0.9, -0.46],
          [-0.3, -0.46],
        ],
        top: twin([
          [0.04, 1.76],
          [0.5, 0.86],
          [0.7, 0.1],
          [0.62, -0.8],
          [0.2, -1.26],
        ]),
      },
      bone,
    ),
    0.026,
  );
  const n: V3 = [0, 0.94, 0.34],
    crown = shave(whole, [0, -n[1], -n[2], -0.72]),
    under = shave(whole, [0, n[1], n[2], 0.62]);
  const [chin, jaw] = cleave(
    shave(under, [0, 0, 1, 1.24]),
    through([0, 0.94, -0.34], [0, -0.16, 0.9]),
    0.03,
  );
  b.armor("head", plated(facings(crown, [0.45, 0.8, 0.35], 0.06, 0.022, 0.8, 0.1), 0.014), {
    mat: bone,
    h: 0.016,
    name: "crown",
  });
  visor(b, whole, [0, 0, -1, -0.3], [0, n[1], n[2], 0.74], [0, -n[1], -n[2], -0.6]);
  b.armor(
    "head",
    add(
      plated(dye(jaw, all, coal), 0.012),
      plated(dye(chin, all, coal), 0.012),
      sym(vent([0.11, 0.2, 4, frame], jaw, [0.75, -0.2, 0.62], 0.02, 0, 0)),
    ),
    { mat: coal, h: 0.015, name: "jaw" },
  );
  const gill = chamfered(
    carve(
      {
        side: [
          [0.62, 0.24],
          [0.5, 0.5],
          [-1.5, 1.22],
          [-1.72, 1.14],
          [-0.8, 0.34],
          [0.1, 0.12],
        ],
        front: [
          [0.62, 0.1],
          [0.72, 0.1],
          [1.02, 1.14],
          [0.9, 1.22],
          [0.62, 0.6],
        ],
      },
      bone,
    ),
    0.022,
  );
  b.armor("head", sym(plated(gill, 0.012)), { mat: bone, h: 0.016, name: "gills" });
  const ridge = chamfered(
    carve(
      {
        side: [
          [1.3, 0.52],
          [0.7, 0.92],
          [-1.2, 1.62],
          [-1.42, 1.5],
          [-0.8, 1.0],
          [0.6, 0.6],
        ],
        front: twin([
          [0.03, 1.62],
          [0.1, 0.6],
        ]),
      },
      coal,
    ),
    0.016,
  );
  b.armor("head", plated(ridge, 0.01), { mat: coal, h: 0.016, name: "ridge" });
}

function shoulders(b: Blueprint): void {
  const cap = chamfered(
    carve(
      {
        front: [
          [-0.5, 0.34],
          [-0.1, 0.96],
          [1.24, 1.22],
          [1.7, 0.94],
          [1.8, 0.1],
          [1.5, -0.24],
          [-0.4, -0.12],
        ],
        side: [
          [-1.2, -0.24],
          [-1.36, 0.3],
          [-0.8, 1.22],
          [0.8, 1.22],
          [1.36, 0.3],
          [1.2, -0.24],
        ],
      },
      main,
    ),
    0.055,
  );
  const [outer, inner] = steps(cap, 0.05, through([0.9, -0.42, 0], [0.24, 0.4, 0]));
  b.armor(
    "pauldron",
    add(
      plated(
        dent(facing(outer!, [0.1, 1, 0], 0.11, 0.045, 0.8, 0.3), [0, -1, 0], {
          w: 0.1,
          deep: 0.16,
          ink: gun,
        }),
        0.028,
      ),
      plated(dye(inner!, all, coal), 0.026),
      nuts(outer!, [0.1, 1, 0], 0.2),
    ),
    { mat: main, name: "cap" },
  );
  const wall = chamfered(
    carve(
      {
        side: [
          [0.03, 0.62],
          [1.3, 1.42],
          [1.52, 1.26],
          [1.34, 0.2],
          [0.94, -0.8],
          [0.12, -2.2],
          [0.03, -2.2],
        ],
        front: [
          [1.44, 1.42],
          [1.64, 1.42],
          [2.3, 0.4],
          [2.2, -0.6],
          [1.76, -2.2],
          [1.54, -2.2],
        ],
      },
      main,
    ),
    0.05,
  );
  const [plate, tip] = steps(wall, 0.05, through([0, 1, -0.577], [0, -0.9, 0]));
  const other = (c: Cage): Cage => ({
    p: c.p.map(([x, y, z]): V3 => [x, y, -z]),
    f: c.f.map((f) => ({ ...f, loop: [...f.loop].reverse() })),
  });
  b.armor(
    "pauldron",
    add(
      ...[plate!, other(plate!)].map((c) =>
        plated(facing(c, [1, 0.1, 0], 0.1, 0.045, 0.7, 0.2), 0.026),
      ),
      ...[tip!, other(tip!)].map((c) => plated(dye(c, all, bone), 0.024)),
      core(wall, 0.07),
      core(other(wall), 0.07),
    ),
    { mat: main, name: "wall" },
  );
  b.frame("pauldron", paint(move(cyl(0.3, -0.1, 1.5, "x", 0.04), 0, -0.1, 0), frame), {
    name: "boss",
  });
}

function arm(b: Blueprint): void {
  const upper = chamfered(
    carve(
      {
        front: [
          [-0.32, -0.46],
          [0.38, -0.46],
          [0.5, -1.02],
          [0.42, -1.84],
          [-0.24, -1.84],
          [-0.36, -1.02],
        ],
        side: [
          [-0.38, -0.46],
          [0.38, -0.46],
          [0.48, -1.02],
          [0.38, -1.84],
          [-0.38, -1.84],
          [-0.48, -1.02],
        ],
      },
      coal,
    ),
    0.055,
  );
  b.armor(
    "shoulder",
    plated(
      facing(facing(facing(upper, [1, 0, 0], 0.08), [0, 0, 1], 0.08), [0, 0, -1], 0.08),
      0.026,
    ),
    { mat: coal, name: "upper arm" },
  );
  const fore = chamfered(
    carve(
      {
        front: twin([
          [0.38, -0.32],
          [0.52, -0.86],
          [0.58, -1.7],
          [0.46, -2.3],
        ]),
        side: [
          [-0.44, -0.32],
          [0.44, -0.32],
          [0.58, -0.9, 0.2],
          [0.6, -1.7, 0.2],
          [0.44, -2.3],
          [-0.44, -2.3],
          [-0.6, -1.6],
          [-0.54, -0.8],
        ],
      },
      coal,
    ),
    0.055,
  );
  const [sleeve, cuff] = steps(fore, 0.05, through([0, 1, 0.3], [0, -1.86, 0]));
  b.armor(
    "elbow",
    add(
      plated(
        [
          [0, 0, 1],
          [0, 0, -1],
          [-1, 0, 0],
        ].reduce((c, n) => facing(c, n as unknown as V3, 0.08), sleeve!),
        0.026,
      ),
      plated(dye(cuff!, all, bone), 0.024),
      core(fore, 0.09),
    ),
    { mat: coal, name: "forearm" },
  );
  const spur = chamfered(
    carve(
      {
        side: [
          [0.36, -2.3],
          [0.72, -1.7],
          [0.5, -0.6],
          [-1.1, 1.0],
          [-1.34, 0.94],
          [-0.9, -0.8],
          [-0.2, -2.3],
        ],
        front: [
          [-0.5, 1.0],
          [-0.62, 1.0],
          [-0.92, -0.6],
          [-0.84, -1.8],
          [-0.66, -2.3],
          [-0.5, -2.3],
        ],
      },
      bone,
    ),
    0.045,
  );
  const [point, plate] = steps(spur, 0.05, through([0, 0.7, -0.71], [0, 0.1, -0.5]));
  b.armor(
    "elbowR",
    add(
      plated(dye(point!, all, coal), 0.02),
      plated(facing(plate!, [-1, 0, 0], 0.09, 0.045, 0.9, 0.3), 0.026),
      core(spur, 0.06),
      nuts(plate!, [-1, 0, 0], 0.17, 0.042),
    ),
    { mat: bone, name: "spur" },
  );
  hand(b, { k: 1.03, back: bone });
}

function launcher(b: Blueprint): void {
  const x = PALM[0];
  const house = chamfered(
    carve(
      {
        front: [
          [0.5, -0.1],
          [0.84, 0.44],
          [1.44, 0.44],
          [1.76, -0.1],
          [1.74, -1.7],
          [1.5, -2.14],
          [0.5, -2.14],
        ],
        side: [
          [-0.74, 0.08],
          [-0.4, 0.44],
          [0.4, 0.44],
          [0.8, 0],
          [0.84, -1.5],
          [0.52, -2.14],
          [-0.52, -2.14],
          [-0.8, -1.5],
        ],
      },
      bone,
    ),
    0.055,
  );
  const cut = (y: number): Cut => through([0, 0.87, 0.5], [0, y, 0]),
    [breech, body, muzzle] = steps(house, 0.05, cut(-0.16), cut(-1.5));
  b.armor(
    "elbowL",
    add(
      plated(dye(breech!, all, coal), 0.026),
      plated(
        [
          [1, 0, 0],
          [0, 0, 1],
          [0, 0, -1],
        ].reduce((c, n) => facing(c, n as unknown as V3, 0.1, 0.045, 0.8, 0.2), body!),
        0.028,
      ),
      plated(dye(muzzle!, all, coal), 0.026),
      core(house, 0.1),
    ),
    { mat: bone, name: "launcher", marks: [{ ...tag(body!, [1, 0, 0], "num/k/08", 0.62) }] },
  );
  b.armor(
    "elbowL",
    move(
      add(
        plated(
          chamfered(
            rod(
              [
                [-2.66, 0.36],
                [-2.56, 0.42],
                [-2.1, 0.42],
              ],
              gun,
            ),
            0.03,
          ),
          0.016,
        ),
        plated(
          rod(
            [
              [-3, 0.13],
              [-2.6, 0.13],
            ],
            coal,
          ),
          0.01,
        ),
        along(irons(1.3, 0.27), [0, -1, 0], [1, 0, 0], [0, -2.9, 0]),
      ),
      x,
      0,
      0,
    ),
    { mat: gun, h: 0.02, name: "loaded iron" },
  );
  b.frame(
    "elbowL",
    add(
      move(hub(0.3, 0.5, { mat: frame, cap: trim, n: 6 }), 1.62, -0.3, 0),
      piston([0.6, -0.2, 0.5], [0.7, -1.8, 0.56], 0.07),
    ),
    { name: "winch" },
  );
  b.muzzles.palm = { bone: "elbowL", at: PALM };
}

function thigh(b: Blueprint): void {
  const blank = chamfered(
    carve(
      {
        front: [
          [-0.48, -0.42],
          [0.54, -0.36],
          [0.9, -1.14],
          [0.76, -2.74],
          [0.5, -3.52],
          [-0.3, -3.52],
          [-0.48, -2.7],
          [-0.58, -1.1],
        ],
        side: [
          [-0.52, -0.42],
          [0.56, -0.36],
          [1.0, -1.24, 0.34],
          [0.82, -2.9, 0.34],
          [0.5, -3.52],
          [-0.36, -3.52],
          [-0.54, -2.7],
          [-0.62, -1.24],
        ],
      },
      bone,
      [0.06, 0, 0],
    ),
    0.055,
  );
  const [rear, front] = cleave(blank, through([0.4, 0, 1], [0.1, 0, -0.08]), 0.05),
    [inner, outer] = split(front, 0.06),
    [top, long] = steps(outer!, 0.05, rise(0.06, -1.36)),
    [brow, dark] = steps(inner!, 0.05, rise(0.06, -1.36, -0.577));
  b.armor(
    "hip",
    add(
      hamstring(rear, coal),
      plated(dye(top!, all, coal), 0.028),
      plated(dye(brow!, all, coal), 0.026),
      plated(facing(long!, [0.4, 0, 1], 0.09, 0.045, 0.7, 0.3), 0.028),
      plated(facing(dark!, [-0.4, 0, 1], 0.09, 0.04, 0.7, 0.3), 0.026),
      core(blank, 0.09),
    ),
    { mat: bone, name: "thigh" },
  );
}

function shin(b: Blueprint): void {
  const calf = chamfered(
    carve(
      {
        front: twin([
          [0.5, -0.5],
          [0.8, -1.3],
          [0.74, -2.1],
          [0.42, -3.36],
        ]),
        side: [
          [-0.44, -0.5],
          [0.5, -0.5],
          [0.84, -1.3],
          [0.74, -2.1],
          [0.2, -3.36],
          [-0.34, -3.36],
          [-0.74, -2.8],
          [-1.1, -1.9],
          [-1.0, -1.1],
        ],
      },
      coal,
      [0.035, 0, 0],
    ),
    0.055,
  );
  b.armor(
    "knee",
    plated(
      facing(
        facing(calf, [1, 0, -0.2], 0.12, 0.045, 0.8, 0.3),
        [-1, 0, -0.2],
        0.12,
        0.045,
        0.8,
        0.3,
      ),
      0.028,
    ),
    { mat: coal, name: "calf" },
  );
  const pike = chamfered(
    carve(
      {
        front: twin([
          [0.24, 1.0],
          [0.76, 0.3],
          [0.74, -0.7],
          [0.48, -2.1],
          [0.05, -3.62],
        ]),
        side: [
          [0.36, 1.0],
          [0.66, 0.96],
          [1.3, 0.06, 0.4],
          [1.24, -0.9, 0.4],
          [0.98, -2.2, 0.4],
          [0.58, -3.62],
          [0.4, -3.62],
          [0.33, 0],
        ],
      },
      main,
      [0.035, 0, 0],
    ),
    0.045,
  );
  const halves = split(pike, 0.035).map((c, i) =>
    steps(c, 0.05, rise(0.035, -0.7, i ? 0.577 : -0.577), rise(0.035, -2.3, i ? 0.577 : -0.577)),
  );
  b.armor(
    "knee",
    add(
      ...halves.flatMap(([head, long, tip], i) => [
        plated(facing(head!, [i ? 0.4 : -0.4, 0.4, 0.8], 0.07, 0.035, 0.7, 0.1), 0.024),
        plated(
          facing(dye(long!, all, bone), [i ? 0.4 : -0.4, 0, 0.9], 0.08, 0.04, 0.7, 0.2),
          0.026,
        ),
        plated(dye(tip!, all, coal), 0.022),
      ]),
      core(pike, 0.07),
    ),
    { mat: main, name: "pike" },
  );
  const hook = chamfered(
    carve(
      {
        front: [
          [0.6, -0.94],
          [0.82, -0.94],
          [1.08, 0.5],
          [1.0, 0.74],
          [0.7, 0.2],
        ],
        side: [
          [-1.24, 0.66],
          [-1.08, 0.74],
          [0.86, -0.12],
          [1.0, -0.46],
          [0.7, -0.94],
          [0.2, -0.94],
        ],
      },
      main,
    ),
    0.035,
  );
  b.armor("knee", sym(plated(facing(hook, [1, 0, 0], 0.07, 0.03, 0.8, 0.2), 0.02)), {
    mat: main,
    h: 0.02,
    name: "barbs",
  });
  const boost = chamfered(
    carve(
      {
        front: twin([
          [0.24, -1.2],
          [0.42, -1.7],
          [0.38, -2.96],
        ]).map(([x, y]): [number, number] => [x + 0.045, y]),
        side: [
          [-0.7, -1.2],
          [-1.0, -1.2],
          [-1.4, -1.8],
          [-1.3, -2.96],
          [-0.6, -2.96],
        ],
      },
      bone,
    ),
    0.045,
  );
  booster(b, boost, bone, [0.2, 0.36], 0.09);
  burner(b, "knee", [0.045, -3.36, -0.94], [0, -0.985, -0.17], 0.268, "leg");
}

function foot(b: Blueprint): void {
  const guard = chamfered(
    carve(
      {
        front: twin([
          [0.22, 0.62],
          [0.56, 0.12],
          [0.46, -0.3],
          [0.1, -0.68],
        ]),
        side: [
          [0.52, 0.62],
          [0.72, 0.62],
          [1.16, -0.08, 0.44],
          [1.12, -0.68],
          [0.52, -0.68],
        ],
      },
      bone,
    ),
    0.04,
  );
  b.armor(
    "ankle",
    add(
      ...split(guard, 0, 0.045).map((c, i) =>
        plated(facing(c, [i ? 0.4 : -0.4, 0.5, 0.7], 0.07, 0.035, 0.7, 0.1), 0.024),
      ),
      core(guard, 0.07),
    ),
    { mat: bone, name: "shield" },
  );
  const heel = chamfered(
    carve(
      {
        front: twin([
          [0.28, 0],
          [0.46, -0.44],
          [0.34, -0.95],
        ]),
        side: [
          [-0.24, 0],
          [-0.64, -0.1],
          [-1.46, -0.95],
          [-0.85, -0.95],
          [-0.04, -0.54],
        ],
      },
      coal,
    ),
    0.045,
  );
  b.armor(
    "ankle",
    add(
      plated(facing(heel, [0, 0.6, -0.8], 0.08), 0.026),
      plated(
        carve(
          {
            front: twin([
              [0.3, -0.88],
              [0.28, -1.07],
            ]),
            side: [
              [-1.36, -0.88],
              [-1.28, -1.07],
              [-0.8, -1.07],
              [-0.78, -0.88],
            ],
          },
          rubber,
        ),
        0.018,
      ),
    ),
    { mat: coal, name: "heel" },
  );
  const claw = chamfered(
    carve(
      {
        front: twin([
          [0.16, 0.4],
          [0.48, 0.06],
          [0.46, -0.24],
        ]),
        side: [
          [-0.4, 0.34],
          [0, 0.42],
          [0.9, 0.14],
          [1.72, -0.14],
          [1.7, -0.24],
          [-0.4, -0.24],
        ],
        top: twin([
          [0.03, 1.8],
          [0.42, 0.7],
          [0.48, 0],
          [0.4, -0.4],
        ]),
      },
      bone,
    ),
    0.04,
  );
  const [nail, instep] = steps(claw, 0.045, through([0, -0.4, 1], [0, 0, 0.66]));
  const barb = chamfered(
    carve(
      {
        top: [
          [0.44, 1.02],
          [0.6, 0.94],
          [1.16, -0.42],
          [1.06, -0.56],
          [0.5, 0.1],
        ],
        front: [
          [0.4, 0.1],
          [0.64, 0.1],
          [1.16, -0.12],
          [1.16, -0.24],
          [0.4, -0.24],
        ],
      },
      coal,
    ),
    0.035,
  );
  b.armor(
    "toe",
    add(
      plated(dye(nail!, all, coal), 0.022),
      plated(facings(instep!, [0.5, 0.8, 0.2], 0.07, 0.035, 0.7, 0.1), 0.024),
      sym(plated(barb, 0.02)),
    ),
    { mat: bone, name: "toe" },
  );
  b.frame(
    "toe",
    plated(
      carve(
        {
          side: [
            [-0.36, -0.2],
            [1.5, -0.2],
            [1.3, -0.357],
            [-0.3, -0.357],
          ],
          top: twin([
            [0.05, 1.6],
            [0.4, 0.62],
            [0.44, -0.36],
          ]),
        },
        rubber,
      ),
      0.018,
    ),
    { name: "sole" },
  );
}

const pole = (s: Solid): Solid => along(s, [0, 0, 1], [1, 0, 0], [0, 0, 0]);
const spearhead = (): Solid =>
  pole(
    add(
      move(irons(4.1, 0.56, 0.2, 0.022), 0, 6.1, 0),
      plated(
        chamfered(
          rod(
            [
              [4.4, 0.2],
              [4.6, 0.32],
              [5.5, 0.36],
              [6.1, 0.27],
              [6.5, 0.16],
            ],
            coal,
          ),
          0.03,
        ),
        0.016,
      ),
      plated(
        chamfered(
          rod(
            [
              [4.9, 0.3],
              [4.96, 0.41],
              [5.26, 0.41],
              [5.32, 0.3],
            ],
            main,
          ),
          0.02,
        ),
        0.012,
      ),
    ),
  );
function lance(b: Blueprint): void {
  b.armor(
    "blade",
    add(
      spearhead(),
      pole(
        add(
          plated(
            rod(
              [
                [-4.9, 0.17],
                [4.5, 0.17],
              ],
              coal,
            ),
            0.012,
          ),
          ...[-3.6, -1.4, 1.4, 3.6].map((y) =>
            plated(
              chamfered(
                rod(
                  [
                    [y - 0.26, 0.18],
                    [y - 0.2, 0.23],
                    [y + 0.2, 0.23],
                    [y + 0.26, 0.18],
                  ],
                  y > 3 ? main : gun,
                ),
                0.02,
              ),
              0.012,
            ),
          ),
          plated(
            chamfered(
              rod(
                [
                  [-6.15, 0.03],
                  [-5.2, 0.24],
                  [-4.8, 0.24],
                  [-4.66, 0.17],
                ],
                bone,
              ),
              0.02,
            ),
            0.014,
          ),
        ),
      ),
    ),
    { mat: coal, h: 0.02, name: "great iron" },
  );
  b.muzzles.hand = { bone: "wristR", at: [0, -0.892, 0.268] };
  b.muzzles.blade = { bone: "blade", at: [0, 0, 10.17] };
  b.muzzles.bladeRoot = { bone: "blade", at: [0, 0, 3.12] };
}

export function dartHead(b: Blueprint): void {
  b.frame(
    "spear",
    move(
      add(
        spearhead(),
        pole(
          add(
            plated(
              rod(
                [
                  [-2.4, 0.03],
                  [-1.6, 0.24],
                  [-1.2, 0.17],
                ],
                bone,
              ),
              0.012,
            ),
            plated(
              rod(
                [
                  [-1.4, 0.17],
                  [4.5, 0.17],
                ],
                coal,
              ),
              0.012,
            ),
          ),
        ),
      ),
      0,
      0,
      -4,
    ),
    { h: 0.03, name: "spear" },
  );
}

export function skyIron(b: Blueprint): void {
  b.frame(
    "rocket",
    turnZ(
      add(
        move(irons(1.7, 0.32), 0, 0.5, 0),
        plated(
          chamfered(
            rod(
              [
                [-1.3, 0.28],
                [-1.2, 0.36],
                [0.2, 0.36],
                [0.62, 0.16],
              ],
              main,
            ),
            0.03,
          ),
          0.016,
        ),
        plated(
          rod(
            [
              [-1.5, 0.2],
              [0.7, 0.14],
            ],
            coal,
          ),
          0.01,
        ),
        turned(
          [
            [0.2, -1.66],
            [0.31, -1.68, 0.01],
            [0.25, -1.44],
            [0.33, -1.28],
            [0.2, -1.28],
          ],
          gun,
        ),
        turned(
          [
            [0, -1.5],
            [0.23, -1.5],
            [0.23, -1.38],
            [0, -1.38],
          ],
          heat,
        ),
        fine(
          sym(
            plated(
              chamfered(
                carve(
                  {
                    front: [
                      [0.3, -0.5],
                      [0.72, -1.3],
                      [0.72, -1.7],
                      [0.3, -1.24],
                    ],
                    side: [
                      [-0.03, 9],
                      [0.03, 9],
                      [0.03, -9],
                      [-0.03, -9],
                    ],
                  },
                  coal,
                ),
                0.01,
              ),
              0.008,
            ),
          ),
          1,
        ),
      ),
    ),
    { h: 0.03, name: "sky iron" },
  );
}
