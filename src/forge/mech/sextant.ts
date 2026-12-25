import {
  all,
  along,
  burner,
  burners,
  cage,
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
  ribbed3,
  shave,
  swollen,
  tag,
  through,
  toward,
  type Cage,
} from "#/forge/cage.ts";
import { HARD, M, hand, hose, hub, piston } from "#/forge/kit.ts";
import { skirtPin, triggerGuard } from "#/forge/limbs.ts";
import { add, cyl, fine, move, paint, sym, turn, type Solid } from "#/forge/sdf.ts";
import { abdomen, flanks, hinge, skeleton } from "#/forge/skeleton.ts";
import { alongZ, held, onArc } from "#/forge/turnery.ts";
import { TAU } from "#/math.ts";
import type { V2, V3 } from "#/vec.ts";

const { main, second: coal, accent: gold, frame, steel, rubber, eye, trim, gun } = M;

export const SEXTANT = {
  ...HARD,
  [main]: { color: 0xe4e2dc, rough: 0.3, metal: 0 },
  [coal]: { color: 0x2b2e35, rough: 0.4, metal: 0.2 },
  [gold]: { color: 0xc9973f, rough: 0.28, metal: 1 },
  [eye]: { color: 0xffc02e, rough: 0.15, metal: 0, glow: 2.2 },
};

const rad = (deg: number): number => (deg * Math.PI) / 180;
const swing = (s: Solid, deg: number): Solid => onArc(s, rad(deg));
const needle = (
  l: number,
  w: number,
  t: number,
  tail: number,
  left: number = main,
  right: number = coal,
): Cage => {
  const k = (t - 0.025) / w;
  return dye(
    carve(
      {
        front: twin([
          [0.02, l],
          [w, 0],
          [w * 0.34, -tail],
        ]),
        side: [
          [0.025, l, k],
          [t, 0, k],
          [t * 0.4, -tail],
          [-t * 0.4, -tail, k],
          [-t, 0, k],
          [-0.025, l],
        ],
      },
      left,
    ),
    (n) => n[0] > 0.15,
    right,
  );
};
const drum = (list: readonly (readonly [z: number, r: number])[], n: number, ink: number): Cage =>
  ribbed3(
    list.map(([at, r]) => ({
      at,
      p: Array.from({ length: n }, (_, i): V2 => [
        Math.sin(((i + 0.5) * TAU) / n) * r,
        Math.cos(((i + 0.5) * TAU) / n) * r,
      ]),
    })),
    "z",
    ink,
  );

export default function sextant(): Blueprint {
  const b = new Blueprint("sextant", 20.4, SEXTANT);
  b.joint("pelvis", "root", [0, 10.803, 0]);
  b.joint("waist", "pelvis", [0, 0.698, 0]);
  b.joint("chest", "waist", [0, 0.916, 0]);
  b.joint("neck", "chest", [0, 2.544, 0.04]);
  b.joint("head", "neck", [0, 0.436, 0.087]);
  b.pair("pauldron", "chest", [1.498, 2.035, -0.04]);
  b.pair("shoulder", "chest", [2.112, 1.711, -0.04]);
  b.pair("elbow", "shoulder", [0.088, -2.444, 0]);
  b.pair("wrist", "elbow", [0, -2.4, 0.015]);
  b.pair("fingers", "wrist", [-0.052, -0.785, 0]);
  b.pair("tips", "fingers", [0, -0.611, 0]);
  b.pair("hip", "pelvis", [0.958, -0.349, 0]);
  b.pair("knee", "hip", [0.044, -4.774, 0.038]);
  b.pair("cuff", "hip", [0.044, -4.774, 0.038]);
  b.pair("ankle", "knee", [0.045, -4.677, -0.093]);
  b.pair("toe", "ankle", [0, -0.663, 0.855]);
  b.pair("skirtF", "pelvis", [0.566, 0.393, 0.763]);
  b.pair("skirtS", "pelvis", [1.257, 0.349, 0]);
  b.joint("skirtB", "pelvis", [0, 0.349, -0.723]);
  b.joint("fan", "chest", [0, 1.249, -1.967]);
  b.joint("index", "fan", [0, 0, -0.367]);
  b.joint("gun", "wristR", [0.436, -0.541, 0]);
  b.joint("blade", "wristR", [0.436, -0.541, 0]);
  skeleton(b, 0.84);
  hips(b);
  skirts(b);
  chest(b);
  back(b);
  helm(b);
  fan(b);
  index(b);
  shoulders(b);
  arm(b);
  shield(b);
  thigh(b);
  shin(b);
  foot(b);
  rifle(b);
  saber(b);
  b.muzzles.palm = { bone: "wristL", at: [0, -0.785, 0.262] };
  return b;
}

function hips(b: Blueprint): void {
  const apron = chamfered(
    carve(
      {
        front: twin([
          [0.32, 0.42],
          [0.42, 0.08],
          [0.34, -0.5],
          [0.08, -1.5],
        ]),
        side: [
          [0.34, 0.42],
          [0.68, 0.42],
          [0.94, 0.04, 0.3],
          [0.88, -0.5, 0.34],
          [0.56, -1.5],
          [0.34, -1.5],
        ],
      },
      coal,
    ),
    0.045,
  );
  const [low, top] = cleave(apron, through([0, 1, 0.35], [0, -0.3, 0.88]), 0.045);
  b.armor("pelvis", add(plated(dye(top, all, main), 0.026), plated(low, 0.026)), {
    mat: coal,
    name: "apron",
  });
  const rump = chamfered(
    carve(
      {
        front: twin([
          [0.54, 0.48],
          [0.72, 0.08],
          [0.52, -0.52],
          [0.22, -0.7],
        ]),
        side: [
          [-0.24, 0.48],
          [-0.76, 0.44],
          [-0.98, 0.02, 0.2],
          [-0.82, -0.52],
          [-0.58, -0.7],
          [-0.24, -0.7],
        ],
      },
      coal,
    ),
    0.055,
  );
  b.armor("pelvis", plated(dent(rump, toward([0, 0.2, -1], 0.88, 0.1), inset(0.07, 0.04)), 0.026), {
    mat: coal,
    name: "rump",
  });
  abdomen(
    b,
    chamfered(
      carve(
        {
          front: twin([
            [0.52, 0.9],
            [0.58, 0.7],
            [0.42, 0.08],
            [0.26, -0.02],
          ]),
          side: [
            [-0.2, 0.9],
            [0.56, 0.9],
            [0.74, 0.66, 0.3],
            [0.54, -0.02],
            [-0.2, -0.02],
          ],
        },
        coal,
      ),
      0.045,
    ),
    main,
    0.12,
  );
}

function skirts(b: Blueprint): void {
  const front = chamfered(
    carve(
      {
        front: [
          [-0.3, 0.14],
          [0.36, 0.14],
          [0.72, -0.6],
          [0.7, -1.3],
          [0.36, -2.3],
          [0.24, -2.3],
          [-0.32, -0.8],
        ],
        side: [
          [0, 0.14],
          [0.17, 0.12],
          [0.38, -0.56, 0.24],
          [0.14, -2.3],
          [0.02, -2.3],
          [-0.05, -0.56],
        ],
      },
      main,
      [0.2, 0, 0],
    ),
    0.045,
  );
  const [tip, plate] = cleave(front, through([0.5, 1, 0], [0.3, -1.1, 0]), 0.045);
  b.armor(
    "skirtF",
    add(
      plated(dent(plate, toward([0.2, 0, 1], 0.85, 0.12), inset(0.08, 0.035)), 0.026),
      plated(dye(tip, all, coal), 0.024),
      core(front, 0.05),
    ),
    { mat: main, name: "front" },
  );
  hinge(b, "skirtF", 0.32, -0.08, 0.09);
  const house = chamfered(
    carve(
      {
        front: [
          [0.04, 0.34],
          [0.4, 0.34],
          [0.72, -0.36],
          [0.74, -1.0],
          [0.46, -1.5],
          [0.06, -1.1],
        ],
        side: [
          [0.48, 0.34],
          [0.7, -0.4],
          [0.4, -1.5],
          [-0.86, -1.5],
          [-1.04, -0.5],
          [-0.56, 0.34],
        ],
      },
      main,
    ),
    0.06,
  );
  const [rear, fore] = cleave(house, through([0, 0.3, 1], [0.5, -0.5, -0.1]), 0.05);
  b.armor(
    "skirtS",
    add(
      plated(dent(fore, [1, 0, 0], inset(0.09, 0.04)), 0.028),
      plated(dent(dye(rear, all, coal), [1, 0, 0], inset(0.08, 0.04)), 0.026),
      core(house, 0.08),
      nuts(fore, [1, 0, 0], 0.17, 0.04),
    ),
    { mat: main, name: "binder" },
  );
  const long = along(
      plated(needle(3.5, 0.4, 0.13, 1.1), 0.014),
      [0.1, -0.86, -0.5],
      [1, 0, 0],
      [0.62, -1.7, -0.75],
    ),
    brief = along(
      plated(needle(2.4, 0.34, 0.12, 0.9), 0.014),
      [0.1, -0.97, -0.2],
      [1, 0, 0],
      [0.7, -1.5, 0.05],
    );
  b.armor("skirtS", add(long, brief), { mat: main, name: "blades" });
  skirtPin(b, 0.14, 0.44, 0.08, 0.04);
  const tail = (x: number): Solid =>
    along(
      plated(needle(4.2, 0.44, 0.15, 1.2), 0.014),
      [0.2 * x, -0.95, -0.24],
      [0, -0.24, 0.95],
      [0.4 * x, -1.0, -0.28],
    );
  const cap = chamfered(
    carve(
      {
        front: twin([
          [0.4, 0.2],
          [0.62, -0.1],
          [0.5, -0.9],
          [0.16, -1.3],
        ]),
        side: [
          [0.12, 0.2],
          [-0.06, 0.2],
          [-0.42, -0.4, 0.2],
          [-0.52, -1.3],
          [-0.3, -1.3],
          [0.06, -0.4],
        ],
      },
      main,
    ),
    0.045,
  );
  b.armor(
    "skirtB",
    add(
      tail(1),
      tail(-1),
      plated(dent(cap, toward([0, 0.2, -1], 0.85, 0.12), inset(0.08, 0.04)), 0.026),
    ),
    { mat: main, name: "tails" },
  );
  hinge(b, "skirtB", 0.5, 0.04, 0.1);
}

function chest(b: Blueprint): void {
  const prow = chamfered(
    carve(
      {
        front: twin([
          [0.96, 2.5],
          [1.6, 2.06],
          [1.5, 1.3],
          [0.54, 0.2],
        ]),
        side: [
          [-0.12, 2.56],
          [0.42, 2.5, 0.2],
          [1.62, 1.72, 0.5],
          [1.56, 1.36, 0.55],
          [0.7, 0.2],
          [-0.12, 0.2],
        ],
        top: twin([
          [0.2, 1.76],
          [1.16, 0.92],
          [1.62, 0.2],
          [1.62, -0.12],
        ]),
      },
      main,
    ),
    0.06,
  );
  const root: V3 = [0, -0.4, 1],
    ray = (deg: number, s = 1): ReturnType<typeof through> =>
      through([Math.cos(rad(deg)) * s, -Math.sin(rad(deg)), 0], root);
  const [inner, rest] = cleave(prow, ray(7), 0.045),
    keel = cleave(inner, ray(7, -1), 0.045)[0],
    [first, wide] = cleave(rest, ray(25), 0.05),
    [second, last] = cleave(wide, ray(44), 0.05);
  b.frame("chest", core(prow, 0.14), { name: "cavity" });
  b.armor(
    "chest",
    add(plated(dye(keel, all, coal), 0.022), lit([0.05, 0.34], keel, [0, 0.55, 0.8], 0, 0, -0.02)),
    { mat: coal, name: "keel" },
  );
  b.armor(
    "chest",
    sym(
      add(
        move(
          plated(dent(first, toward([0.3, 0.6, 0.7], 0.8, 0.12), inset(0.07, 0.04)), 0.03),
          0,
          0.03,
          0.06,
        ),
        plated(dent(second, toward([0.4, 0.5, 0.7], 0.75, 0.12), inset(0.08, 0.045)), 0.03),
        plated(
          dent(dye(last, all, coal), toward([0.7, -0.2, 0.7], 0.6, 0.12), inset(0.08, 0.045)),
          0.028,
        ),
      ),
    ),
    { mat: main, name: "breast" },
  );
  const collar = chamfered(
    carve(
      {
        front: [
          [0.56, 1.9],
          [1.1, 1.9],
          [1.24, 2.4],
          [1.06, 2.86],
          [0.72, 2.6],
        ],
        side: [
          [0.94, 1.9],
          [0.8, 2.4],
          [0.36, 2.86],
          [-0.4, 2.86],
          [-0.66, 2.4],
          [-0.62, 1.9],
        ],
      },
      coal,
    ),
    0.045,
  );
  b.armor(
    "chest",
    sym(
      add(
        plated(dent(collar, [0.9, 0.3, 0.1], inset(0.08, 0.04)), 0.024),
        along(
          plated(needle(1.5, 0.28, 0.12, 0.6), 0.012),
          [0.4, 0.9, -0.16],
          [-0.5, 0.1, 0.86],
          [1.14, 2.5, 0.1],
        ),
      ),
    ),
    { mat: coal, name: "collar" },
  );
  flanks(
    b,
    [
      [0.36, 0.3],
      [0.66, 0.3],
      [1.3, 1.3],
      [1.3, 1.5],
      [0.36, 1.5],
    ],
    [
      [0.4, 0.3],
      [0.55, 1.5],
      [-0.6, 1.5],
      [-0.45, 0.3],
    ],
    [0.2, 0.3, 5],
  );
}

function back(b: Blueprint): void {
  const pack = chamfered(
    carve(
      {
        front: twin([
          [0.54, 2.5],
          [0.98, 2.06],
          [0.94, 1.0],
          [0.5, 0.2],
        ]),
        side: [
          [-0.4, 2.5],
          [-0.84, 2.5],
          [-1.2, 1.8, 0.14],
          [-1.16, 0.8],
          [-0.8, 0.2],
          [-0.4, 0.2],
        ],
      },
      coal,
    ),
    0.06,
  );
  b.armor("chest", plated(dent(pack, toward([0, 0, -1], 0.9, 0.3), inset(0.1, 0.05)), 0.03), {
    mat: coal,
    name: "pack",
  });
  const pod = chamfered(
    carve(
      {
        front: [
          [0.52, 1.7],
          [0.94, 1.7],
          [1.34, 0.9],
          [1.14, -0.52],
          [0.4, -0.52],
          [0.36, 0.7],
        ],
        side: [
          [-0.7, 1.6],
          [-1.1, 1.7],
          [-1.62, 0.9],
          [-2.16, -0.2],
          [-2.16, -0.52],
          [-1.2, -0.52],
          [-0.8, 0.3],
        ],
      },
      main,
    ),
    0.055,
  );
  const [skirt, cowl] = cleave(pod, through([0.3, 1, -0.4], [0.8, 0.06, -1.9]), 0.05);
  b.armor(
    "chest",
    sym(
      add(
        plated(dent(cowl, [0, 0.5, -0.85], inset(0.1, 0.05)), 0.03),
        plated(dye(skirt, all, coal), 0.028),
        core(pod, 0.09),
        vent([0.2, 0.34, 5, frame], cowl, [1, 0, 0], 0, 0, -0.02),
        lit([0.045, 0.3], cowl, [0, 0.5, -0.85], 0, 0, -0.03),
      ),
    ),
    { mat: main, name: "pods" },
  );
  b.frame(
    "chest",
    add(
      plated(
        chamfered(
          carve(
            {
              front: twin([
                [0.3, 1.74],
                [0.42, 1.25],
                [0.3, 0.76],
              ]),
              side: [
                [-0.9, 1.86],
                [-1.76, 1.5],
                [-1.76, 1.0],
                [-0.9, 0.64],
              ],
            },
            frame,
          ),
          0.05,
        ),
        0.024,
      ),
      sym(
        hose(
          [
            [0.36, 2.1, -1.0],
            [0.5, 2.0, -1.4],
            [0.42, 1.6, -1.66],
          ],
          0.07,
        ),
      ),
    ),
    { name: "mount" },
  );
  burners(b, "chest", [0.7506, -0.923, -2.0541], [0, -0.9404, -0.3401], 0.349, "back");
}

function helm(b: Blueprint): void {
  const shell = chamfered(
    carve(
      {
        front: twin([
          [0.14, 1.34],
          [0.46, 1.0],
          [0.55, 0.52],
          [0.47, 0],
          [0.18, -0.42],
        ]),
        side: [
          [-1.35, 0.95],
          [-1.1, 1.2],
          [0.05, 1.34],
          [0.82, 0.96],
          [1.04, 0.5, 0.6],
          [1.0, 0.1, 0.6],
          [0.74, -0.42],
          [0.04, -0.42],
          [-0.7, 0.1],
        ],
        top: twin([
          [0.1, 1.1],
          [0.46, 0.62],
          [0.55, 0],
          [0.42, -0.8],
          [0.08, -1.35],
        ]),
      },
      main,
    ),
    0.03,
  );
  const brow = (by: number): ReturnType<typeof through> =>
    through([0, 1, 0.4], [0, 0.56 - by, 0.8]);
  const crown = cleave(shell, brow(0), 0)[1],
    lower = cleave(shell, brow(0.3), 0)[0];
  const [ridge, side] = cleave(crown, through([1, 0, 0], [0.12, 0, 0]), 0.03),
    spine = shave(ridge, [-1, 0, 0, 0.105]);
  b.armor(
    "head",
    add(
      plated(dye(spine, all, coal), 0.014),
      sym(plated(dent(side, toward([0.4, 0.8, 0.2], 0.75, 0.12), inset(0.055, 0.025)), 0.018)),
    ),
    { mat: main, name: "crown" },
  );
  const half = shave(lower, through([-1, -0.34, 0], [0.05, 0.36, 0])),
    [nape, cheek] = cleave(half, through([0, 0.5, 1], [0.4, 0.1, 0.1]), 0.035);
  b.armor("head", sym(add(plated(cheek, 0.016), plated(dye(nape, all, coal), 0.016))), {
    mat: main,
    name: "cheeks",
  });
  const inside = swollen(shell, -0.07),
    glow = shave(
      shave(shave(inside, brow(0.03)), through([0, -1, -0.4], [0, 0.3, 0.8])),
      [0, 0, -1, -0.5],
    );
  b.frame(
    "head",
    add(plated(dye(inside, all, gun), 0), plated(dye(swollen(glow, 0.012), all, eye), 0)),
    { name: "visor" },
  );
  const box = chamfered(
    carve(
      {
        front: [
          [0.28, 0.74],
          [0.62, 0.74],
          [0.7, 0.54],
          [0.62, 0.32],
          [0.32, 0.32],
          [0.24, 0.54],
        ],
        side: [
          [0, 0.74],
          [1.06, 0.74],
          [1.18, 0.54],
          [1.06, 0.32],
          [0, 0.32],
        ],
      },
      coal,
    ),
    0.022,
  );
  b.armor("head", plated(dent(box, [0, 0, 1], { w: 0.045, deep: 0.05, ink: eye }), 0.012), {
    mat: coal,
    h: 0.016,
    name: "rangefinder",
  });
  for (const [bone, k, l, w] of [
    ["left", 1, 0.9, 0.18],
    ["right", -1, 0.6, 0.16],
  ] as const)
    b.armor(
      "head",
      along(
        plated(needle(l, w, 0.065, 0.5), 0.01),
        [0.12 * k, 0.72, -0.68],
        [k, 0, 0],
        [0.6 * k, 0.62, -0.16],
      ),
      { mat: main, h: 0.016, name: `${bone} vane` },
    );
  b.frame("head", sym(move(hub(0.19, 0.16, { mat: frame, cap: trim, n: 6 }), 0.56, 0.4, -0.12)), {
    h: 0.016,
    name: "ears",
  });
}

const RAYS = [
  [12, 7.4, 0.42],
  [33, 5.9, 0.34],
  [54, 6.8, 0.4],
  [74, 5.3, 0.32],
] as const;
const SPANS = [
  [-90, -77.5],
  [-70.5, -57.5],
  [-50.5, -36.5],
  [-29.5, -15.5],
  [-8.5, 8.5],
  [15.5, 29.5],
  [36.5, 50.5],
  [57.5, 70.5],
  [77.5, 90],
] as const;
function fan(b: Blueprint): void {
  const both = (f: (a: number, l: number, w: number) => Solid): Solid =>
    add(...RAYS.flatMap(([a, l, w]) => [a, -a].map((d) => swing(f(d, l, w), d))));
  b.armor(
    "fan",
    both((a, l, w) =>
      move(plated(needle(l - 4.3, w, 0.2, Math.abs(a) < 40 ? 0.3 : 0.95), 0.014), 0, 4.3, 0),
    ),
    { mat: main, h: 0.02, name: "stars" },
  );
  const at = (a: number, r: number, z: number): V3 => [
    Math.sin(rad(a)) * r,
    Math.cos(rad(a)) * r,
    z,
  ];
  b.armor(
    "fan",
    add(
      ...SPANS.map(([a0, a1]) =>
        plated(
          cage(
            gold,
            [1, -1].flatMap((s) => [
              at(a0, 2.96, 0.12 * s),
              at(a1, 2.96, 0.12 * s),
              at(a0 + 0.8, 3.52, 0.12 * s),
              at(a1 - 0.8, 3.52, 0.12 * s),
            ]),
            0.045,
          ),
          0.02,
        ),
      ),
    ),
    { mat: gold, h: 0.02, name: "limb" },
  );
  const clamp = chamfered(
    carve(
      {
        front: twin([
          [0.13, 4.0],
          [0.28, 3.74],
          [0.28, 2.84],
          [0.13, 2.56],
        ]),
        side: [
          [0.1, 4.0],
          [0.24, 3.74],
          [0.24, 2.84],
          [0.1, 2.56],
          [-0.1, 2.56],
          [-0.24, 2.84],
          [-0.24, 3.74],
          [-0.1, 4.0],
        ],
      },
      coal,
    ),
    0.035,
  );
  const strut = carve(
    {
      front: twin([
        [0.09, 2.8],
        [0.16, 0.6],
      ]),
      side: [
        [0.07, 2.8],
        [0.12, 0.6],
        [-0.12, 0.6],
        [-0.07, 2.8],
      ],
    },
    frame,
  );
  b.armor(
    "fan",
    both(() =>
      add(
        plated(clamp, 0.018),
        nuts(clamp, [0, 0, 1], 0.12, 0.036),
        nuts(clamp, [0, 0, -1], 0.12, 0.036),
      ),
    ),
    { mat: coal, h: 0.02, name: "clamps" },
  );
  b.frame(
    "fan",
    add(
      both(() => plated(strut, 0.016)),
      plated(
        drum(
          [
            [-0.2, 0.74],
            [-0.08, 0.9],
            [0.18, 0.9],
            [0.46, 0.56],
          ],
          8,
          frame,
        ),
        0.03,
      ),
    ),
    { h: 0.02, name: "struts" },
  );
  for (const [bone, k] of [
    ["packL", 1],
    ["packR", -1],
  ] as const)
    b.muzzles[bone] = { bone: "fan", at: at(33 * k, 5.6, 0) };
}

function index(b: Blueprint): void {
  const arm = chamfered(
    carve(
      {
        front: twin([
          [0.1, 3.0],
          [0.17, 0.3],
        ]),
        side: [
          [0.05, 3.0],
          [0.08, 0.3],
          [-0.1, 0.3],
          [-0.06, 3.0],
        ],
      },
      coal,
    ),
    0.02,
  );
  const pane = chamfered(
    carve(
      {
        front: twin([
          [0.26, 3.8],
          [0.38, 3.5],
          [0.38, 3.0],
          [0.26, 2.7],
        ]),
        side: [
          [0.05, 3.8],
          [0.05, 2.7],
          [-0.11, 2.78],
          [-0.11, 3.72],
        ],
      },
      main,
    ),
    0.03,
  );
  const bob = chamfered(
    carve(
      {
        front: twin([
          [0.14, -0.5],
          [0.34, -1.0],
          [0.2, -1.5],
        ]),
        side: [
          [0.06, -0.5],
          [0.08, -1.0],
          [0.04, -1.5],
          [-0.06, -1.5],
          [-0.12, -1.0],
          [-0.1, -0.5],
        ],
      },
      gold,
    ),
    0.03,
  );
  b.armor(
    "index",
    add(
      plated(arm, 0.014),
      plated(
        dent(
          dent(pane, [0, 0, -1], { w: 0.1, deep: 0.05, ink: gun }),
          [0, 0, 1],
          inset(0.1, 0.04, gun),
        ),
        0.018,
      ),
      lit([0.05, 0.24], pane, [0, 0, -1], 0, 0, -0.05),
      move(plated(needle(2.2, 0.2, 0.09, 0.5, gold, coal), 0.012), 0, 4.1, -0.02),
      plated(bob, 0.018),
    ),
    { mat: coal, h: 0.018, name: "pointer" },
  );
  const cap = drum(
    [
      [-0.28, 0.44],
      [-0.2, 0.62],
      [-0.02, 0.66],
      [0.08, 0.6],
    ],
    8,
    main,
  );
  b.armor(
    "index",
    add(
      plated(dent(cap, [0, 0, -1], { w: 0.1, deep: 0.05, ink: gun }), 0.022),
      lit([0.05, 0.2], cap, [0, 0, -1], 0, 0, -0.06),
    ),
    { mat: main, h: 0.018, name: "pivot" },
  );
}

function shoulders(b: Blueprint): void {
  const wing = chamfered(
      carve(
        {
          front: [
            [-0.3, 0.2],
            [0.05, 0.78],
            [2.7, 1.42],
            [2.25, 0.6],
            [1.55, -0.1],
            [-0.1, -0.1],
          ],
          side: [
            [-1.2, -0.1],
            [-1.2, 0.35],
            [-0.5, 1.42],
            [0.35, 1.42],
            [1.05, 0.35],
            [1.05, -0.1],
          ],
          top: [
            [-0.3, 0.82],
            [1.3, 1.05],
            [2.7, 0.1],
            [2.7, -0.28],
            [1.3, -1.2],
            [-0.3, -0.92],
          ],
        },
        main,
      ),
      0.06,
    ),
    under = { w: 0.1, deep: 0.16, ink: gun };
  const [body, tip] = cleave(wing, through([1, -0.35, 0], [1.72, 0.9, 0]), 0.05),
    [root, plate] = cleave(body, through([1, -0.35, 0], [0.42, 0.6, 0]), 0.05);
  b.armor(
    "pauldron",
    add(
      plated(
        dent(dent(plate, toward([0, 1, 0], 0.8, 0.3), inset(0.1, 0.045)), [0.3, -1, 0], under),
        0.03,
      ),
      plated(dent(dye(root, all, coal), toward([0, 1, 0], 0.7, 0.2), inset(0.08, 0.04)), 0.028),
      plated(dye(tip, all, coal), 0.026),
      core(wing, 0.1),
      nuts(plate, [0, 1, 0], 0.18, 0.042),
    ),
    { mat: main, name: "wing", marks: [tag(plate, [0, 1, 0], "num/k/07", 0.46, 0, 0)] },
  );
  const petal = chamfered(
    carve(
      {
        front: [
          [0.86, 0],
          [1.5, 0],
          [1.95, -0.6],
          [1.64, -2.1],
          [1.46, -2.1],
        ],
        side: [
          [-0.72, 0],
          [0.68, 0],
          [0.94, -0.6],
          [0.12, -2.1],
          [-0.2, -2.1],
          [-1.02, -0.6],
        ],
      },
      main,
    ),
    0.05,
  );
  const [low, high] = cleave(petal, through([0, 1, 0.4], [1.6, -1.1, 0]), 0.045),
    [point, band] = cleave(low, through([0, 1, 0.4], [1.6, -1.24, 0]), 0.04);
  b.armor(
    "pauldron",
    add(
      plated(dent(high, [1, 0, 0], inset(0.09, 0.04)), 0.028),
      plated(dye(band, all, gold), 0.014),
      plated(dye(point, all, coal), 0.024),
      core(petal, 0.06),
    ),
    { mat: main, name: "petal" },
  );
  b.frame(
    "pauldron",
    add(
      paint(move(cyl(0.28, -0.1, 0.8, "x", 0.03), 0, -0.3, 0), frame),
      plated(
        chamfered(
          carve(
            {
              front: [
                [0, 0.2],
                [1.4, 0.2],
                [1.4, -0.1],
                [0, -0.1],
              ],
              side: [
                [-0.66, 0.2],
                [0.6, 0.2],
                [0.5, -0.1],
                [-0.56, -0.1],
              ],
            },
            gun,
          ),
          0.04,
        ),
        0.018,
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
          [-0.26, -0.42],
          [0.32, -0.42],
          [0.42, -1.0],
          [0.34, -1.96],
          [-0.2, -1.96],
          [-0.3, -1.0],
        ],
        side: [
          [-0.32, -0.42],
          [0.32, -0.42],
          [0.4, -1.0],
          [0.32, -1.96],
          [-0.32, -1.96],
          [-0.4, -1.0],
        ],
      },
      coal,
    ),
    0.055,
  );
  b.armor("shoulder", plated(dent(upper, [1, 0, 0], inset(0.08, 0.04)), 0.026), {
    mat: coal,
    name: "upper arm",
  });
  const fore = chamfered(
    carve(
      {
        front: twin([
          [0.34, -0.34],
          [0.5, -0.95],
          [0.36, -2.1],
        ]),
        side: [
          [-0.38, -0.34],
          [0.38, -0.34],
          [0.54, -1.0, 0.2],
          [0.36, -2.1],
          [-0.36, -2.1],
          [-0.58, -1.0],
        ],
      },
      main,
    ),
    0.06,
  );
  const [cuff, bulk] = cleave(fore, through([0, 1, 0.3], [0, -1.66, 0]), 0.045);
  b.armor(
    "elbow",
    add(
      plated(dent(bulk, toward([0, 0.1, 1], 0.8, 0.1), inset(0.07, 0.035)), 0.028),
      plated(dye(cuff, all, coal), 0.026),
      core(fore, 0.08),
      vent([0.14, 0.24, 5, frame], bulk, [0, 0, -1], 0, -0.1, 0),
    ),
    { mat: main, name: "forearm" },
  );
  b.armor(
    "elbow",
    along(
      plated(needle(1.9, 0.24, 0.09, 1.3), 0.012),
      [0.05, 0.94, -0.34],
      [1, 0, 0],
      [0.5, -0.55, -0.4],
    ),
    { mat: main, name: "spur" },
  );
  hand(b, { k: 0.88, back: main });
}

function shield(b: Blueprint): void {
  const board = chamfered(
    carve(
      {
        front: [
          [0.66, 0.9],
          [0.78, 0.9],
          [0.98, -0.6],
          [0.92, -2.1],
          [0.76, -3.4],
          [0.66, -3.4],
        ],
        side: [
          [-0.16, 0.9],
          [0.16, 0.9],
          [0.66, -0.7],
          [0.56, -2.0],
          [0.06, -3.4],
          [-0.12, -3.4],
          [-0.62, -2.0],
          [-0.7, -0.7],
        ],
      },
      main,
    ),
    0.045,
  );
  const cutAt = (y: number): ReturnType<typeof through> => through([0, 1, 0.55], [0.8, y, 0]);
  const [rest, head] = cleave(board, cutAt(-0.3), 0.045),
    [low, body] = cleave(rest, cutAt(-2.2), 0.045),
    [tip, band] = cleave(low, cutAt(-2.36), 0.04);
  b.armor(
    "elbowL",
    add(
      plated(dent(body, [1, 0, 0], inset(0.1, 0.04)), 0.026),
      plated(dye(head, all, coal), 0.024),
      plated(dye(band, all, gold), 0.014),
      plated(dye(tip, all, coal), 0.024),
      core(board, 0.05),
      lit([0.045, 0.5], body, [1, 0, 0], 0.18, 0, -0.03),
    ),
    {
      mat: main,
      name: "shield",
      marks: [tag(body, [1, 0, 0], "text/k/SEXTANT", 0.7, -0.16, 0, 90)],
    },
  );
  b.frame(
    "elbowL",
    add(...[-0.7, -1.6].map((y) => paint(move(cyl(0.12, 0.36, 0.76, "x", 0.02), 0, y, 0), frame))),
    { name: "shield arm" },
  );
}

function thigh(b: Blueprint): void {
  const blank = chamfered(
    carve(
      {
        front: [
          [-0.4, -0.42],
          [0.42, -0.36],
          [0.68, -1.3],
          [0.52, -3.2],
          [0.34, -4.1],
          [-0.24, -4.1],
          [-0.38, -3.2],
          [-0.46, -1.2],
        ],
        side: [
          [-0.42, -0.42],
          [0.46, -0.36],
          [0.78, -1.4, 0.3],
          [0.6, -3.4, 0.3],
          [0.36, -4.1],
          [-0.28, -4.1],
          [-0.42, -3.2],
          [-0.52, -1.4],
        ],
      },
      coal,
      [0.06, 0, 0],
    ),
    0.07,
  );
  const [low, top] = cleave(blank, through([-0.55, 1, -0.3], [0.1, -2.6, 0]), 0.05);
  b.armor(
    "hip",
    add(
      plated(dent(top, [1, 0, 0], inset(0.1, 0.04)), 0.03),
      plated(dent(low, toward([0.3, 0, 1], 0.8, 0.14), inset(0.08, 0.035)), 0.03),
      core(blank, 0.08),
    ),
    { mat: coal, name: "thigh" },
  );
  const stripe = chamfered(
    carve(
      {
        front: [
          [0.4, -0.7],
          [0.6, -0.8],
          [0.8, -1.4],
          [0.64, -3.2],
          [0.48, -3.8],
          [0.36, -3.4],
        ],
        side: [
          [-0.16, -0.7],
          [0.2, -0.7],
          [0.42, -1.5],
          [0.12, -3.8],
          [-0.06, -3.8],
          [-0.34, -1.5],
        ],
      },
      main,
    ),
    0.035,
  );
  b.armor("hip", plated(dent(stripe, [1, 0, 0], inset(0.08, 0.035)), 0.022), {
    mat: main,
    name: "stripe",
  });
}

function shin(b: Blueprint): void {
  const cap = chamfered(
    carve(
      {
        front: twin([
          [0.1, 1.3],
          [0.46, 0.46],
          [0.42, -0.3],
          [0.08, -1.2],
        ]),
        side: [
          [0.32, 1.3],
          [0.5, 1.3],
          [1.14, 0.26, 0.6],
          [0.9, -1.2],
          [0.52, -1.2],
          [0.34, 0],
        ],
      },
      main,
    ),
    0.05,
  );
  const [capIn, capOut] = cleave(cap, [1, 0, 0, 0], 0.035);
  b.armor(
    "knee",
    add(
      plated(capOut, 0.026),
      plated(dye(capIn, all, coal), 0.026),
      core(cap, 0.07),
      nuts(capOut, [1, 0.2, 0.2], 0.12, 0.036),
    ),
    { mat: main, name: "knee" },
  );
  const shell = chamfered(
    carve(
      {
        front: twin([
          [0.4, -0.6],
          [0.64, -1.5],
          [0.6, -2.4],
          [0.32, -4.2],
        ]),
        side: [
          [-0.36, -0.6],
          [0.48, -0.66],
          [0.88, -1.6, 0.5],
          [0.78, -2.5, 0.5],
          [0.38, -4.2],
          [-0.28, -4.2],
          [-0.6, -3.3],
          [-0.94, -2.3],
          [-0.9, -1.4],
        ],
      },
      main,
      [0.03, 0, 0],
    ),
    0.075,
  );
  const [calf, front] = cleave(shell, through([0, 0.22, 1], [0, -2.2, -0.12]), 0.05),
    [near, far] = cleave(front, [1, 0, 0, 0.03], 0.035),
    [hem, plate] = cleave(far, through([0, 1, -0.5], [0, -3.3, 0.3]), 0.045);
  b.armor(
    "knee",
    add(
      plated(dent(plate, toward([0.5, 0, 0.8], 0.8, 0.2), inset(0.08, 0.035)), 0.03),
      plated(hem, 0.026),
      plated(
        dent(dye(near, all, coal), toward([-0.5, 0, 0.8], 0.8, 0.2), inset(0.08, 0.035)),
        0.03,
      ),
      plated(dent(dye(calf, all, coal), toward([1, 0, -0.2], 0.8, 0.2), inset(0.09, 0.045)), 0.03),
      core(shell, 0.1),
    ),
    { mat: main, name: "shin" },
  );
  const boost = chamfered(
    carve(
      {
        front: twin([
          [0.24, -0.9],
          [0.4, -1.5],
          [0.36, -2.86],
        ]).map(([x, y]): [number, number] => [x + 0.026, y]),
        side: [
          [-0.6, -0.9],
          [-0.9, -0.9],
          [-1.44, -1.7],
          [-1.4, -2.9],
          [-0.6, -2.9],
        ],
      },
      main,
    ),
    0.05,
  );
  const [skirt, box] = cleave(boost, through([0, 1, -0.4], [0, -2.36, -1.2]), 0.045);
  b.armor(
    "knee",
    add(
      plated(dent(box, [0, 0.2, -1], { w: 0.08, deep: 0.06, ink: gun }), 0.026),
      plated(dye(skirt, all, coal), 0.024),
      core(boost, 0.08),
      vent([0.2, 0.3, 5, frame], box, [0, 0.2, -1], 0, 0, -0.06),
    ),
    { mat: main, name: "booster" },
  );
  burner(b, "knee", [0.026, -3.3638, -1.1163], [0, -0.9207, -0.3903], 0.262, "leg");
  b.armor(
    "knee",
    along(
      plated(needle(2.0, 0.3, 0.1, 1.4), 0.012),
      [0.14, -0.97, -0.2],
      [1, 0, 0],
      [0.66, -2.1, -0.5],
    ),
    { mat: main, name: "fin" },
  );
}

function foot(b: Blueprint): void {
  const guard = chamfered(
    carve(
      {
        front: twin([
          [0.16, 0.7],
          [0.44, 0.1],
          [0.4, -0.3],
          [0.12, -0.62],
        ]),
        side: [
          [0.44, 0.7],
          [0.58, 0.7],
          [0.98, -0.06, 0.6],
          [1.06, -0.62],
          [0.42, -0.62],
        ],
      },
      main,
    ),
    0.04,
  );
  const [inner, outer] = cleave(guard, [1, 0, 0, 0], 0.03);
  b.armor(
    "ankle",
    add(plated(outer, 0.024), plated(dye(inner, all, coal), 0.024), core(guard, 0.06)),
    { mat: main, name: "shield" },
  );
  const heel = chamfered(
    carve(
      {
        front: twin([
          [0.26, -0.1],
          [0.4, -0.5],
          [0.34, -0.94],
        ]),
        side: [
          [-0.2, -0.1],
          [-0.56, -0.22],
          [-1.5, -0.94],
          [0.1, -0.94],
          [0.14, -0.44],
        ],
      },
      coal,
    ),
    0.045,
  );
  const pad = carve(
    {
      front: twin([
        [0.32, -0.9],
        [0.3, -1.07],
      ]),
      side: [
        [-1.42, -0.9],
        [-1.32, -1.07],
        [0.06, -1.07],
        [0.08, -0.9],
      ],
      top: twin([
        [0.32, 0.08],
        [0.32, -0.6],
        [0.1, -1.44],
      ]),
    },
    rubber,
  );
  b.armor(
    "ankle",
    add(plated(dent(heel, [0, 0.6, -0.8], inset(0.07, 0.035)), 0.024), plated(pad, 0.016)),
    { mat: coal, name: "heel" },
  );
  const claw = chamfered(
    carve(
      {
        front: [
          [0.05, 0.4],
          [0.26, 0.4],
          [0.62, 0.02],
          [0.72, -0.24],
          [0.05, -0.24],
        ],
        side: [
          [-0.42, 0.32],
          [-0.14, 0.4],
          [0.7, 0.17],
          [1.72, -0.2],
          [1.7, -0.24],
          [-0.42, -0.24],
        ],
        top: [
          [0.05, 0.26],
          [0.42, 1.72],
          [0.5, 1.7],
          [0.72, 0.8],
          [0.73, 0.1],
          [0.62, -0.42],
          [0.05, -0.42],
        ],
      },
      main,
    ),
    0.035,
  );
  const [rear, tip] = cleave(claw, through([0.3, -0.3, 1], [0.4, 0, 0.66]), 0.04);
  const sole = carve(
    {
      front: [
        [0.06, -0.21],
        [0.7, -0.21],
        [0.66, -0.41],
        [0.06, -0.41],
      ],
      side: [
        [-0.4, -0.21],
        [-0.36, -0.41],
        [1.5, -0.41],
        [1.68, -0.21],
      ],
      top: [
        [0.06, 0.28],
        [0.42, 1.68],
        [0.49, 1.66],
        [0.7, 0.78],
        [0.71, 0.1],
        [0.6, -0.4],
        [0.06, -0.4],
      ],
    },
    rubber,
  );
  b.armor(
    "toe",
    sym(
      add(
        plated(dent(rear, [0.4, 1, 0.1], inset(0.07, 0.03)), 0.022),
        plated(dye(tip, all, coal), 0.02),
        plated(sole, 0.014),
      ),
    ),
    { mat: main, name: "toe" },
  );
}

function rifle(b: Blueprint): void {
  const grip = (s: Solid): Solid => held(s, 0.46);
  const body = chamfered(
    carve(
      {
        side: [
          [-1.2, 0.02],
          [-1.0, 0.34],
          [1.4, 0.4],
          [2.2, 0.24],
          [2.2, -0.2],
          [1.0, -0.38],
          [-0.8, -0.32],
        ],
        front: twin([
          [0.1, 0.4],
          [0.24, 0.24],
          [0.24, -0.22],
          [0.12, -0.38],
        ]),
      },
      main,
    ),
    0.035,
  );
  const [nose, rest] = cleave(body, through([0, 0.4, -1], [0, 0, 1.3]), 0.04),
    [heel, main0] = cleave(rest, through([0, 0.4, 1], [0, 0, -0.5]), 0.04);
  b.armor(
    "gun",
    grip(
      add(
        plated(
          dent(dent(main0, [1, 0, 0], inset(0.06, 0.03)), [-1, 0, 0], inset(0.06, 0.03)),
          0.02,
        ),
        plated(dye(nose, all, coal), 0.02),
        plated(dye(heel, all, coal), 0.02),
        core(body, 0.05),
      ),
    ),
    {
      mat: main,
      h: 0.02,
      name: "receiver",
      marks: [1, -1].map((s) => ({
        key: "text/k/SEXTANT",
        at: [0.24 * s, -0.4, 0.48] as V3,
        n: [s, 0, 0] as V3,
        w: 0.8,
        turn: 90 * s,
      })),
    },
  );
  const shroud = chamfered(
    carve(
      {
        side: [
          [2.0, -0.18],
          [2.0, 0.22],
          [4.2, 0.17],
          [4.46, 0.06],
          [4.2, -0.14],
        ],
        front: twin([
          [0.08, 0.22],
          [0.17, 0.12],
          [0.17, -0.1],
          [0.08, -0.18],
        ]),
      },
      coal,
    ),
    0.025,
  );
  const [fore, aft] = cleave(shroud, through([0, 0.4, -1], [0, 0, 3.4]), 0.04);
  const slot = (c: Cage): Cage =>
    [1, -1].reduce((q, s) => dent(q, [s, 0, 0], { w: 0.05, deep: 0.05, ink: gun }), c);
  b.armor("gun", grip(add(plated(slot(aft), 0.014), plated(slot(dye(fore, all, main)), 0.014))), {
    mat: coal,
    h: 0.018,
    name: "shroud",
  });
  const brake = chamfered(
    carve(
      {
        side: [
          [4.98, -0.15],
          [4.98, 0.15],
          [5.4, 0.22],
          [5.673, 0.13],
          [5.673, -0.13],
          [5.4, -0.22],
        ],
        front: twin([
          [0.08, 0.22],
          [0.2, 0.08],
          [0.2, -0.08],
          [0.08, -0.22],
        ]),
      },
      coal,
    ),
    0.02,
  );
  const [port, lip] = cleave(brake, through([0, 0, 1], [0, 0, 5.46]), 0.035);
  b.armor(
    "gun",
    grip(
      add(
        plated(
          [1, -1].reduce((q, s) => dent(q, [s, 0, 0], { w: 0.045, deep: 0.07, ink: gun }), port),
          0.012,
        ),
        plated(dent(dye(lip, all, gold), [0, 0, 1], { w: 0.05, deep: 0.1, ink: gun }), 0.012),
        alongZ(
          [
            [0, 4.2],
            [0.09, 4.2],
            [0.09, 5.1],
            [0, 5.1],
          ],
          steel,
        ),
      ),
    ),
    { mat: coal, h: 0.016, name: "muzzle" },
  );
  const vane = chamfered(
    carve(
      {
        top: [
          [0.16, 2.0],
          [1.2, 1.06],
          [1.2, 0.72],
          [0.16, 1.0],
        ],
        front: [
          [0.16, 0.16],
          [1.2, 0.09],
          [1.2, 0.01],
          [0.16, -0.08],
        ],
      },
      main,
    ),
    0.02,
  );
  const pod = chamfered(
    carve(
      {
        front: [
          [1.1, 0.16],
          [1.26, 0.2],
          [1.38, 0.05],
          [1.26, -0.1],
          [1.1, -0.06],
        ],
        side: [
          [0.3, 0.05],
          [0.7, 0.2],
          [1.36, 0.2],
          [1.46, 0.05],
          [1.36, -0.1],
          [0.7, -0.1],
        ],
      },
      coal,
    ),
    0.018,
  );
  b.armor(
    "gun",
    grip(
      sym(
        add(
          plated(dent(vane, [0, 1, 0], inset(0.06, 0.025)), 0.012),
          plated(dent(pod, [0, 0, 1], { w: 0.035, deep: 0.04, ink: eye }), 0.01),
        ),
      ),
    ),
    { mat: main, h: 0.016, name: "base line" },
  );
  const scope = chamfered(
    carve(
      {
        side: [
          [-0.62, 0.56],
          [-0.5, 0.86],
          [0.86, 0.94],
          [1.1, 0.66],
          [0.9, 0.48],
          [-0.5, 0.48],
        ],
        front: twin([
          [0.1, 0.94],
          [0.19, 0.8],
          [0.19, 0.58],
          [0.1, 0.48],
        ]),
      },
      coal,
    ),
    0.024,
  );
  b.frame(
    "gun",
    grip(
      add(
        plated(
          dent(
            dent(scope, [0, 0.2, 1], { w: 0.03, deep: 0.05, ink: eye }),
            [1, 0, 0],
            inset(0.05, 0.02),
          ),
          0.012,
        ),
        ...[-0.2, 0.56].map((z) => paint(move(cyl(0.09, 0.3, 0.52, "y", 0.01), 0, 0, z), frame)),
        plated(
          chamfered(
            carve(
              {
                side: [
                  [-0.24, -0.26],
                  [0.18, -0.26],
                  [0.06, -0.94],
                  [-0.3, -0.94],
                ],
                front: twin([
                  [0.12, -0.26],
                  [0.12, -0.94],
                ]),
              },
              rubber,
            ),
            0.035,
          ),
          0.018,
        ),
        triggerGuard([
          [0, -0.3, 0.5],
          [0, -0.58, 0.46],
          [0, -0.62, 0.2],
          [0, -0.56, 0.06],
        ]),
        plated(
          chamfered(
            carve(
              {
                side: [
                  [0.62, -0.32],
                  [1.2, -0.32],
                  [1.06, -0.92],
                  [0.56, -0.98],
                ],
                front: twin([
                  [0.13, -0.32],
                  [0.13, -0.98],
                ]),
              },
              gun,
            ),
            0.03,
          ),
          0.016,
        ),
        sym(piston([0.1, -0.3, 2.0], [0.14, -0.26, 3.9], 0.045)),
      ),
    ),
    { h: 0.016, name: "fittings" },
  );
  const butt = chamfered(
    carve(
      {
        side: [
          [-2.86, 0.32],
          [-1.5, 0.28],
          [-1.1, 0.1],
          [-1.14, -0.1],
          [-2.5, -0.64],
          [-2.86, -0.56],
        ],
        front: twin([
          [0.08, 0.32],
          [0.15, 0.1],
          [0.15, -0.4],
          [0.08, -0.64],
        ]),
      },
      main,
    ),
    0.03,
  );
  const [plate, stock] = cleave(butt, through([0, 0.2, 1], [0, 0, -2.56]), 0.04);
  b.armor(
    "gun",
    grip(
      add(
        plated(
          [1, -1].reduce((q, s) => dent(q, [s, 0, 0], { w: 0.09, deep: 0.05, ink: gun }), stock),
          0.018,
        ),
        plated(dye(plate, all, coal), 0.018),
      ),
    ),
    { mat: main, h: 0.02, name: "stock" },
  );
  b.muzzles.gun = { bone: "gun", at: [0, -5.673, 0.48] };
  b.muzzles.fore = { bone: "gun", at: [-0.087, -2.182, 0.087] };
}

const ARC = [
  [0.62, 0.04],
  [2.9, -0.34],
  [5.2, -0.36],
  [7.68, 0.239],
] as const;
function saber(b: Blueprint): void {
  const seg = (i: number): Solid => {
    const [z0, y0] = ARC[i]!,
      [z1, y1] = ARC[i + 1]!,
      l = Math.hypot(z1 - z0, y1 - y0),
      last = i === 2;
    const blank = carve(
      {
        side: last
          ? [
              [0.02, 0.2],
              [l - 0.5, 0.2],
              [l, 0.02],
              [0.14, -0.4],
            ]
          : [
              [0.02, 0.2],
              [l - 0.1, 0.2],
              [l + 0.04, -0.4],
              [0.16, -0.4],
            ],
        front: twin([
          [0.07, 0.2],
          [0.1, 0.02],
          [0.012, -0.4],
        ]),
      },
      coal,
    );
    const [edge, spine] = cleave(blank, [0, 1, 0, 0], 0.02);
    return move(
      turn(
        add(
          plated(
            dent(dent(spine, [1, 0, 0], { w: 0.05, deep: 0.03, ink: eye }), [-1, 0, 0], {
              w: 0.05,
              deep: 0.03,
              ink: eye,
            }),
            0.01,
          ),
          plated(dye(edge, all, steel), 0.006),
          core(blank, 0.03),
        ),
        -Math.atan2(y1 - y0, z1 - z0),
        0,
        0,
      ),
      0,
      y0,
      z0,
    );
  };
  b.armor("blade", add(seg(0), seg(1), seg(2)), { mat: steel, h: 0.02, name: "arc blade" });
  const guard = chamfered(
    carve(
      {
        side: [
          [0.3, 0.44],
          [0.72, 0.3],
          [0.86, 0.0],
          [0.66, -0.62],
          [0.34, -0.8],
          [0.3, -0.3],
        ],
        front: twin([
          [0.1, 0.44],
          [0.2, 0.2],
          [0.2, -0.3],
          [0.08, -0.8],
        ]),
      },
      main,
    ),
    0.03,
  );
  b.armor(
    "blade",
    add(
      plated(dent(dent(guard, [1, 0, 0], inset(0.06, 0.03)), [-1, 0, 0], inset(0.06, 0.03)), 0.016),
      alongZ(
        [
          [0, -1.047],
          [0.12, -1.047, 0.02],
          [0.17, -0.9, 0.02],
          [0.13, -0.76],
          [0, -0.76],
        ],
        gold,
      ),
    ),
    { mat: main, h: 0.018, name: "guard" },
  );
  b.frame(
    "blade",
    alongZ(
      [
        [0, -0.8],
        [0.13, -0.8],
        [0.15, -0.3, 0, 0.02],
        [0.13, 0.36],
        [0, 0.36],
      ],
      rubber,
    ),
    { h: 0.018, name: "grip" },
  );
  b.muzzles.blade = { bone: "blade", at: [0, 0.239, 7.68] };
  b.muzzles.bladeRoot = { bone: "blade", at: [0, 0, -1.047] };
}

export function wander(b: Blueprint): void {
  const lay = (s: Solid): Solid => turn(s, Math.PI / 2, 0, 0);
  const cross = (l: number, w: number): Solid => plated(needle(l, w, 0.12, 0.2), 0.014);
  b.frame(
    "dart",
    lay(
      add(
        plated(needle(2.9, 0.42, 0.24, 1.0), 0.016),
        ...[1, -1].map((k) => turn(cross(1.15, 0.24), 0, 0, (-k * Math.PI) / 2)),
        ...[1, -1].map((k) => turn(cross(0.9, 0.2), (k * Math.PI) / 2, 0, 0)),
      ),
    ),
    { h: 0.03, name: "dart" },
  );
  b.frame(
    "dart",
    add(
      plated(
        drum(
          [
            [-1.24, 0.12],
            [-1.1, 0.2],
            [-0.8, 0.22],
            [-0.6, 0.14],
          ],
          6,
          gold,
        ),
        0.014,
      ),
      fine(
        plates(
          0.004,
          drum(
            [
              [-1.28, 0.08],
              [-1.2, 0.1],
            ],
            6,
            eye,
          ),
        ),
        0,
      ),
    ),
    { h: 0.03, name: "tail" },
  );
}
