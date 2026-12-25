import {
  all,
  along,
  burner,
  burners,
  carried,
  core,
  inset,
  lit,
  nuts,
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
import { tracer } from "#/forge/joinery.ts";
import { HARD, M, aim, hand, hose, hub, piston } from "#/forge/kit.ts";
import { add, around, cyl, move, paint, sym, turn, type Solid } from "#/forge/sdf.ts";
import { abdomen, flanks, hinge, skeleton } from "#/forge/skeleton.ts";
import { alongZ, step, turnZ, turned } from "#/forge/turnery.ts";
import { TAU } from "#/math.ts";
import { cross, unit, type V2, type V3 } from "#/vec.ts";

const { main, second: coal, accent: pink, frame, steel, rubber, eye, trim, gun, more: sand } = M;

export const LIMPET = {
  ...HARD,
  [main]: { color: 0x5c5f3a, rough: 0.4, metal: 0.08 },
  [coal]: { color: 0x23271f, rough: 0.45, metal: 0.15 },
  [pink]: { color: 0xff9ad8, rough: 0.4, metal: 0 },
  [sand]: { color: 0xbdb48f, rough: 0.42, metal: 0.05 },
  [eye]: { color: 0xff8fd4, rough: 0.15, metal: 0, glow: 1 },
};

const AXIS = unit([0, 0.77, -0.64]),
  RISE: V3 = [0, -AXIS[2], AXIS[1]],
  APEX: V3 = [0, 2.1, -1.4];
interface Tier {
  dir: V3;
  face: V3;
  at: V3;
}
const frameAt = (dir: V3, out: V3, at: V3): Tier => {
  const d = unit(dir),
    k = d[0] * out[0] + d[1] * out[1] + d[2] * out[2];
  return { dir: d, face: unit([out[0] - d[0] * k, out[1] - d[1] * k, out[2] - d[2] * k]), at };
};
interface Scute {
  key: string;
  at: V3;
  open: [V3, V3];
  shut: [V3, V3];
  l: number;
  w: number;
  lean: number;
  neck: number;
  tip: number;
}
const SCUTES: readonly Scute[] = [
  {
    key: "scuteA",
    at: [1.0, 2.7, -1.0],
    open: [
      [0.74, 0.58, -0.36],
      [-0.3, 0.1, -0.9],
    ],
    shut: [
      [0.25, 0.1, 0.96],
      [0.2, 1, 0],
    ],
    l: 4.6,
    w: 0.86,
    lean: -0.36,
    neck: 0.62,
    tip: 0.05,
  },
  {
    key: "scuteB",
    at: [1.5, 2.0, -1.5],
    open: [
      [0.62, -0.68, -0.4],
      [0.55, 0.7, -0.5],
    ],
    shut: [
      [0.4, -0.1, 0.9],
      [0.4, 1, 0],
    ],
    l: 6.0,
    w: 1.3,
    lean: 0.4,
    neck: 0.8,
    tip: 0.1,
  },
  {
    key: "scuteC",
    at: [0.95, 1.1, -2.2],
    open: [
      [0.2, -0.93, -0.3],
      [0.3, 0.2, -1],
    ],
    shut: [
      [0.1, -1, 0],
      [0.2, 0, -1],
    ],
    l: 5.4,
    w: 1.06,
    lean: 0.3,
    neck: 0.8,
    tip: 0.1,
  },
];
const onto = (s: Solid, t: Tier): Solid => along(s, t.dir, t.face, t.at);
const hexes = (ink: number, list: readonly (readonly [z: number, r: number])[]): Cage =>
  ribbed3(
    list.map(([at, r]) => ({
      at,
      p: [0, 1, 2, 3, 4, 5].map((i): V2 => [
        Math.sin((i * TAU) / 6) * r,
        Math.cos((i * TAU) / 6) * r,
      ]),
    })),
    "z",
    ink,
  );
const mine = (r: number): Solid =>
  add(
    plated(
      hexes(coal, [
        [-0.04 * r, 0.96 * r],
        [0.14 * r, r],
        [0.24 * r, 0.92 * r],
      ]),
      0.02,
    ),
    plated(
      hexes(main, [
        [0.24 * r, 0.82 * r],
        [0.34 * r, 0.82 * r],
        [0.52 * r, 0.6 * r],
      ]),
      0.02,
    ),
    plated(
      hexes(gun, [
        [0.5 * r, 0.36 * r],
        [0.6 * r, 0.36 * r],
      ]),
      0.01,
    ),
    plated(
      hexes(eye, [
        [0.58 * r, 0.24 * r],
        [0.66 * r, 0.22 * r],
      ]),
      0.006,
    ),
    around(
      plated(
        chamfered(
          carve(
            {
              front: [
                [-0.12 * r, 0.7 * r],
                [0.12 * r, 0.7 * r],
                [0.12 * r, 1.12 * r],
                [-0.12 * r, 1.12 * r],
              ],
              side: [
                [-0.06 * r, 1.12 * r],
                [0.16 * r, 1.12 * r],
                [0.42 * r, 0.8 * r],
                [0.42 * r, 0.7 * r],
                [-0.06 * r, 0.7 * r],
              ],
            },
            sand,
          ),
          0.03 * r,
        ),
        0.012,
      ),
      "z",
      3,
    ),
  );

export default function limpet(): Blueprint {
  const b = new Blueprint("limpet", 14.4, LIMPET);
  b.joint("pelvis", "root", [0, 6.195, 0]);
  b.joint("waist", "pelvis", [0, 0.523, 0]);
  b.joint("chest", "waist", [0, 0.653, 0]);
  b.joint("neck", "chest", [0, 1.829, 0.479]);
  b.joint("head", "neck", [0, 0.218, 0.261]);
  b.pair("pauldron", "chest", [1.437, 1.394, 0.087]);
  b.pair("shoulder", "chest", [2.047, 1.089, 0.131]);
  b.pair("elbow", "shoulder", [0.105, -1.698, 0]);
  b.pair("wrist", "elbow", [0, -1.742, 0.017]);
  b.pair("fingers", "wrist", [-0.053, -0.8, 0]);
  b.pair("tips", "fingers", [0, -0.622, 0]);
  b.pair("hip", "pelvis", [1.089, -0.261, 0]);
  b.pair("knee", "hip", [0.435, -2.689, 0.087]);
  b.pair("cuff", "hip", [0.435, -2.689, 0.087]);
  b.pair("ankle", "knee", [0.296, -2.374, -0.044]);
  b.pair("toe", "ankle", [0, -0.523, 0.784]);
  b.pair("skirtF", "pelvis", [0.61, 0.261, 0.827]);
  b.pair("skirtS", "pelvis", [1.219, 0.218, 0]);
  b.joint("skirtB", "pelvis", [0, 0.261, -0.784]);
  b.joint("shell", "chest", [0, 0.523, -0.697]);
  for (const s of SCUTES) {
    b.pair(s.key, "shell", s.at);
    b.close(s.key, s.open, s.shut);
  }
  b.lone = new Set(SCUTES.flatMap((s) => [`${s.key}L`, `${s.key}R`]));
  b.pair("stalk", "head", [0.597, 0.305, 0.244]);
  b.pair("scope", "stalk", [0.195, 1.475, 0.256]);
  skeleton(b, 0.84);
  hips(b);
  skirts(b);
  chest(b);
  back(b);
  mantle(b);
  mortar(b);
  turret(b);
  sights(b);
  shoulders(b);
  arm(b);
  guns(b);
  thigh(b);
  shin(b);
  foot(b);
  return b;
}

function hips(b: Blueprint): void {
  const apron = chamfered(
    carve(
      {
        front: twin([
          [0.34, 0.36],
          [0.46, 0.06],
          [0.4, -0.52],
          [0.18, -1.0],
        ]),
        side: [
          [0.27, 0.36],
          [0.66, 0.36],
          [0.9, 0, 0.14],
          [0.84, -0.55, 0.14],
          [0.54, -1.0],
          [0.27, -1.0],
        ],
      },
      coal,
    ),
    0.05,
  );
  const [low, top] = cleave(apron, through([0, 1, 0.25], [0, -0.28, 0.8]), 0.045);
  b.armor(
    "pelvis",
    add(
      plated(low, 0.026),
      plated(dent(dye(top, all, main), toward([0, 0.1, 1], 0.8, 0.06), inset(0.05, 0.03)), 0.026),
    ),
    { mat: coal, name: "apron" },
  );
  const rump = chamfered(
    carve(
      {
        front: twin([
          [0.6, 0.4],
          [0.78, 0.06],
          [0.6, -0.46],
          [0.28, -0.65],
        ]),
        side: [
          [-0.23, 0.4],
          [-0.73, 0.36],
          [-0.94, 0, 0.12],
          [-0.78, -0.46],
          [-0.55, -0.65],
          [-0.23, -0.65],
        ],
      },
      coal,
    ),
    0.055,
  );
  b.armor("pelvis", plated(dent(rump, toward([0, 0.2, -1], 0.9, 0.12), inset(0.07, 0.04)), 0.026), {
    mat: coal,
    name: "rump",
  });
  abdomen(
    b,
    chamfered(
      carve(
        {
          front: twin([
            [0.66, 0.64],
            [0.7, 0.46],
            [0.56, 0.04],
            [0.4, -0.06],
          ]),
          side: [
            [-0.2, 0.64],
            [0.7, 0.64],
            [0.84, 0.44],
            [0.66, -0.06],
            [-0.2, -0.06],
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
          [-0.4, 0.1],
          [0.5, 0.1],
          [0.76, -0.5],
          [0.72, -1.16],
          [0.4, -1.5],
          [-0.26, -1.5],
          [-0.42, -0.9],
        ],
        side: [
          [0, 0.1],
          [0.16, 0.1],
          [0.4, -0.46],
          [0.3, -1.5],
          [0.08, -1.5],
          [-0.05, -0.46],
        ],
      },
      main,
    ),
    0.05,
  );
  const [inner, outer] = cleave(front, through([1, 0.42, 0], [0.1, -0.7, 0]), 0.05);
  b.armor(
    "skirtF",
    add(
      plated(dent(outer, toward([0, 0, 1], 0.9, 0.15), inset(0.09, 0.04)), 0.026),
      plated(dye(inner, all, coal), 0.024),
      core(front, 0.05),
      nuts(inner, [0, -0.1, 1], 0.09, 0.036),
    ),
    { mat: main, name: "front" },
  );
  const house = chamfered(
    carve(
      {
        front: [
          [0, 0.27],
          [0.35, 0.27],
          [0.66, -0.16],
          [0.76, -1.0],
          [0.56, -1.38],
          [0.1, -1.26],
          [0, -0.45],
        ],
        side: [
          [0.63, 0.27],
          [0.9, -0.3],
          [0.72, -1.38],
          [-0.76, -1.38],
          [-0.98, -0.34],
          [-0.65, 0.27],
        ],
      },
      main,
    ),
    0.06,
  );
  const fore = cleave(house, through([0, 0.22, 1], [0.4, -0.4, 0.24]), 0.05),
    rear = cleave(fore[0], through([0, -0.22, 1], [0.4, -0.4, -0.3]), 0.05);
  b.armor(
    "skirtS",
    add(
      plated(dent(fore[1], [1, 0, 0], inset(0.07, 0.04)), 0.026),
      plated(dent(dye(rear[1], all, coal), [1, 0, 0], inset(0.07, 0.05, gun)), 0.024),
      plated(dent(rear[0], [1, 0, 0], inset(0.07, 0.04)), 0.026),
      core(house, 0.08),
    ),
    { mat: main, name: "side" },
  );
  const tail = chamfered(
    carve(
      {
        front: [
          [0.04, 0.14],
          [0.66, 0.14],
          [0.86, -0.54],
          [0.78, -1.24],
          [0.5, -1.6],
          [0.04, -1.36],
        ],
        side: [
          [0.1, 0.14],
          [-0.08, 0.14],
          [-0.36, -0.46],
          [-0.58, -1.6],
          [-0.42, -1.6],
          [-0.03, -0.46],
        ],
      },
      main,
    ),
    0.05,
  );
  const [tip, root] = cleave(tail, through([0.42, 1, 0], [0.4, -0.96, 0]), 0.045);
  b.armor(
    "skirtB",
    sym(
      add(
        plated(dent(root, toward([0, 0.2, -1], 0.85, 0.2), inset(0.08, 0.04)), 0.026),
        plated(dye(tip, all, coal), 0.024),
        core(tail, 0.05),
      ),
    ),
    { mat: main, name: "tails" },
  );
  hinge(b, "skirtF", 0.38, -0.08, 0.1);
  hinge(b, "skirtB", 0.6, 0.06, 0.1);
}

function chest(b: Blueprint): void {
  const prow = chamfered(
    carve(
      {
        front: twin([
          [0.9, 1.92],
          [1.46, 1.5],
          [1.52, 0.86],
          [0.92, 0.06],
        ]),
        side: [
          [-0.1, 1.95],
          [0.4, 1.92],
          [1.2, 1.44],
          [1.5, 0.62],
          [1.24, 0.28],
          [0.86, 0.06],
          [-0.1, 0.06],
        ],
        top: twin([
          [0.56, 1.6],
          [1.16, 1.2],
          [1.54, 0.5],
          [1.54, -0.1],
        ]),
      },
      main,
    ),
    0.065,
  );
  const root: V3 = [0, -0.5, 1.2],
    fan = (deg: number, s = 1): ReturnType<typeof through> =>
      through([Math.cos((deg * Math.PI) / 180) * s, -Math.sin((deg * Math.PI) / 180), 0], root);
  const [middle, left] = cleave(prow, fan(13), 0.05),
    wedge = cleave(middle, fan(13, -1), 0.05)[0],
    [breast, rib] = cleave(left, fan(43), 0.05);
  const [grille, hatch] = cleave(
    dye(wedge, all, coal),
    through([0, 1, 0.6], [0, 1.24, 1.36]),
    0.045,
  );
  b.armor(
    "chest",
    add(
      plated(dent(hatch, toward([0, 0.8, 0.5], 0.7, 0.2), inset(0.06, 0.035)), 0.026),
      plated(dent(grille, [0, -0.5, 0.8], { w: 0.05, deep: 0.08, ink: gun }), 0.022),
    ),
    { mat: coal, name: "hatch" },
  );
  b.armor(
    "chest",
    sym(
      add(
        plated(dent(breast, toward([0.2, 0.5, 0.8], 0.8, 0.14), inset(0.08, 0.045)), 0.03),
        plated(dent(rib, toward([0.4, 0, 0.9], 0.7, 0.12), inset(0.08, 0.045)), 0.028),
      ),
    ),
    { mat: main, name: "breast" },
  );
  b.frame("chest", core(prow, 0.14), { name: "cavity" });
  const collar = chamfered(
    carve(
      {
        front: [
          [0.86, 1.5],
          [1.2, 1.4],
          [1.44, 1.7],
          [1.36, 2.2],
          [1.12, 2.42],
          [0.92, 2.2],
        ],
        side: [
          [0.96, 1.4],
          [1.0, 1.76],
          [0.36, 2.3],
          [-0.5, 2.42],
          [-0.72, 2.1],
          [-0.64, 1.4],
        ],
      },
      main,
    ),
    0.045,
  );
  b.armor(
    "chest",
    sym(add(plated(dent(collar, [0.9, 0.3, 0], inset(0.08, 0.04)), 0.026), core(collar, 0.07))),
    { mat: main, name: "collar" },
  );
  flanks(
    b,
    [
      [0.44, 0.26],
      [0.92, 0.26],
      [1.34, 0.82],
      [1.34, 1.0],
      [0.44, 1.0],
    ],
    [
      [0.38, 0.26],
      [0.52, 1.0],
      [-0.56, 1.0],
      [-0.42, 0.26],
    ],
    [0.22, 0.26, 4],
  );
}

function back(b: Blueprint): void {
  const pack = chamfered(
    carve(
      {
        front: [
          [0.38, 1.56],
          [0.72, 1.62],
          [1.02, 1.2],
          [1.02, 0.3],
          [0.76, -0.2],
          [0.38, -0.2],
        ],
        side: [
          [-0.5, 1.62],
          [-0.98, 1.5],
          [-1.34, 0.96],
          [-1.3, 0.2],
          [-1.0, -0.2],
          [-0.5, -0.2],
        ],
      },
      main,
    ),
    0.06,
  );
  const [low, high] = cleave(pack, through([-0.42, 1, 0], [0.7, 0.74, -1.3]), 0.045);
  const pod = chamfered(
    carve(
      {
        front: [
          [0.28, 0.5],
          [0.72, 0.58],
          [1.06, 0.2],
          [0.96, -0.4],
          [0.24, -0.4],
          [0.16, 0.1],
        ],
        side: [
          [-0.6, 0.58],
          [-1.0, 0.58],
          [-1.66, 0.06],
          [-1.72, -0.4],
          [-0.8, -0.4],
        ],
      },
      coal,
    ),
    0.055,
  );
  const [skirt, cowl] = cleave(pod, through([0, 1, -0.5], [0.6, -0.12, -1.5]), 0.045);
  b.armor(
    "chest",
    sym(
      add(
        plated(dent(high, toward([0, 0.1, -1], 0.8, 0.1), inset(0.08, 0.04)), 0.028),
        plated(dent(dye(low, all, coal), [0, 0, -1], inset(0.07, 0.04)), 0.026),
        core(pack, 0.09),
        plated(dent(cowl, [0, 0.66, -0.74], { w: 0.09, deep: 0.08, ink: gun }), 0.026),
        plated(dye(skirt, all, main), 0.026),
        core(pod, 0.1),
        vent([0.2, 0.3, 4, frame], cowl, [0, 0.66, -0.74], 0, 0, -0.08),
      ),
    ),
    { mat: main, name: "pack" },
  );
  b.frame(
    "chest",
    add(
      sym(lit([0.05, 0.22], high, [0, 0.1, -1], 0, 0, -0.03)),
      sym(move(hub(0.34, 0.2, { mat: frame, cap: trim, n: 6 }), 0.42, 0.523, -0.697)),
      paint(move(cyl(0.2, -0.5, 0.5, "x", 0.02), 0, 0.523, -0.697), gun),
    ),
    { name: "trunnion" },
  );
  burners(b, "chest", [0.6, -0.76, -1.6], [0, -0.878, -0.479], 0.34, "back");
}

const ringOf = (at: number, k: number, x: number, t: number): { at: number; p: V2[] } => ({
  at,
  p: [
    [x - k, -0.02],
    [x - k * 0.58, t],
    [x + k * 0.58, t],
    [x + k, -0.02],
    [x + k * 0.84, -t * 0.7],
    [x - k * 0.84, -t * 0.7],
  ],
});
function shield(b: Blueprint, s: Scute): void {
  const { l, w, lean, neck, tip: end0 } = s,
    t = frameAt(...s.open, [0, 0, 0]),
    dark = { w: 0.13, deep: 0.05, ink: gun };
  const blank = ribbed3(
      [
        ringOf(-0.1, w * 0.52, 0, 0.2),
        ringOf(1.2, w, 0, 0.36),
        ringOf(l * 0.7, w * neck, lean * 0.7, 0.28),
        ringOf(l, end0, lean * 2.1, 0.06),
      ],
      "y",
      main,
    ),
    c = chamfered(blank, 0.055),
    lip = [
      [0, 0, 1, 0.12],
      [0, 0, -1, 0.06],
      [0, -1, 0, -0.9],
    ].reduce((q, [x, y, z, d]) => shave(q, [x!, y!, z!, d!]), dye(swollen(blank, 0.3), all, pink));
  const cut = (y: number): ReturnType<typeof through> =>
    through([lean < 0 ? 0.7 : -0.7, 1, 0], [lean, y, 0]);
  const [low, rest] = cleave(c, through([0.3, 1, 0], [0, 0.7, 0]), 0.05),
    [body, end] = cleave(rest, cut(l * 0.66), 0.045),
    [band, tip] = cleave(end, cut(l * 0.66 + 0.42), 0.04);
  const plate = (q: Cage, k: number): Solid =>
    plated(dent(dent(q, [0, 0, 1], inset(k, 0.045)), [0, 0, -1], dark), 0.032);
  b.armor(
    s.key,
    onto(
      add(
        plate(body, 0.17),
        plate(dye(low, all, coal), 0.1),
        plated(dye(band, all, pink), 0.016),
        plate(dye(tip, all, coal), 0.1),
        plated(lip, 0.03),
        move(mine(0.6), 0, 1.42, 0.3),
      ),
      t,
    ),
    {
      mat: main,
      h: 0.022,
      name: "shield",
      ...(s.key === "scuteB"
        ? {
            marks: [
              carried(tag(body, [0, 0, 1], "num/w/11", 0.72, 0, -0.9), t.dir, t.face, t.at, -1),
            ],
          }
        : {}),
    },
  );
  b.frame(
    s.key,
    onto(
      add(
        plated(
          chamfered(
            carve(
              {
                front: [
                  [-0.24, -0.2],
                  [0.24, -0.2],
                  [0.14 + lean, l * 0.74],
                  [-0.14 + lean, l * 0.74],
                ],
                side: [
                  [-0.1, -0.2],
                  [-0.52, -0.1],
                  [-0.6, 1.0],
                  [-0.26, l * 0.74],
                  [-0.1, l * 0.74],
                ],
              },
              frame,
            ),
            0.04,
          ),
          0.018,
        ),
        paint(cyl(0.19, -0.6, 0.6, "x", 0.03), frame),
        paint(cyl(0.1, -0.68, 0.68, "x", 0.01), steel),
      ),
      t,
    ),
    { h: 0.022, name: "strut" },
  );
}
function mantle(b: Blueprint): void {
  for (const s of SCUTES) shield(b, s);
  const spot = SCUTES[1]!.at;
  b.muzzles.packL = { bone: "shell", at: spot };
  b.muzzles.packR = { bone: "shell", at: [-spot[0], spot[1], spot[2]] };
}

function mortar(b: Blueprint): void {
  const seatOf: Tier = { dir: RISE, face: AXIS, at: APEX },
    put = (s: Solid): Solid => onto(s, seatOf);
  const drum = (
    list: readonly (readonly [z: number, r: number])[],
    ink: number,
    bevel: number,
  ): Solid =>
    plated(
      ribbed3(
        list.map(([at, r]) => ({
          at,
          p: Array.from({ length: 12 }, (_, i): V2 => [
            Math.sin(((i + 0.5) * TAU) / 12) * r,
            Math.cos(((i + 0.5) * TAU) / 12) * r,
          ]),
        })),
        "z",
        ink,
      ),
      bevel,
    );
  const block = chamfered(
    carve(
      {
        front: twin([
          [0.52, 0.86],
          [0.86, 0.52],
          [0.86, -0.52],
          [0.52, -0.86],
        ]),
        side: [
          [0.1, -0.86],
          [0.1, 0.86],
          [0.56, 0.8],
          [0.7, 0.64],
          [0.7, -0.64],
          [0.56, -0.8],
        ],
      },
      main,
    ),
    0.05,
  );
  b.armor(
    "shell",
    put(
      add(
        plated(dent(block, [0, 0, 1], { w: 0.09, deep: 0.16, ink: gun }), 0.028),
        drum(
          [
            [-0.34, 1.02],
            [-0.2, 1.14],
            [0.02, 1.14],
            [0.14, 1.0],
          ],
          coal,
          0.03,
        ),
      ),
    ),
    { mat: main, h: 0.022, name: "mortar block" },
  );
  const tube = add(
    alongZ(
      [
        [0.17, 0.3],
        [0.26, 0.3],
        [0.26, 0.94, 0.02],
        [0.31, 0.97, 0.02],
        [0.31, 1.12, 0.02],
        [0.17, 1.14, 0.01],
      ],
      gun,
    ),
    alongZ(
      [
        [0, 0.66],
        [0.18, 0.66],
        [0.18, 0.72],
        [0, 0.72],
      ],
      eye,
    ),
    alongZ(
      [
        [0.25, 0.72],
        [0.285, 0.72, 0.01],
        [0.285, 0.8, 0.01],
        [0.25, 0.8],
      ],
      steel,
    ),
  );
  b.frame(
    "shell",
    put(
      add(
        ...[1, -1].flatMap((x) => [1, -1].map((y) => move(tube, 0.35 * x, 0.35 * y, 0))),
        around(
          move(turn(cyl(0.06, 0, 0.05, "y", 0.01), Math.PI / 2, 0, 0), 0, 1.02, 0.09),
          "z",
          12,
          0,
        ),
        hose(
          [
            [0.6, -0.7, 0.3],
            [0.9, -1.1, 0.2],
            [0.8, -1.5, -0.4],
            [0.4, -1.4, -1.0],
          ],
          0.1,
        ),
        hose(
          [
            [-0.6, -0.7, 0.3],
            [-0.9, -1.05, 0.24],
            [-0.8, -1.5, -0.3],
            [-0.4, -1.5, -1.0],
          ],
          0.1,
        ),
      ),
    ),
    { h: 0.02, name: "tubes" },
  );
  const hub = chamfered(
    ribbed3(
      [
        [-0.72, 0.8],
        [-0.3, 1.24],
        [0.0, 1.24],
        [0.12, 1.06],
      ].map(([at, r]) => ({
        at: at!,
        p: Array.from({ length: 14 }, (_, i): V2 => [
          Math.sin(((i + 0.5) * TAU) / 14) * r!,
          Math.cos(((i + 0.5) * TAU) / 14) * r!,
        ]),
      })),
      "z",
      coal,
    ),
    0.04,
  );
  b.armor("shell", put(plated(shave(hub, [0, 1, 0, 0.94]), 0.03)), {
    mat: coal,
    h: 0.022,
    name: "hub",
  });
  const cowl = chamfered(
    carve(
      {
        front: twin([
          [0.5, 3.02],
          [1.1, 2.5],
          [0.98, 1.5],
          [0.36, 0.9],
        ]),
        side: [
          [-0.9, 3.02],
          [-0.62, 2.98],
          [-0.26, 2.3],
          [-0.46, 1.2],
          [-0.76, 0.9],
          [-1.0, 1.0],
        ],
      },
      main,
    ),
    0.05,
  );
  const [grille, crown] = cleave(cowl, through([0, 1, 0.3], [0, 2.36, -0.3]), 0.05);
  b.armor(
    "shell",
    add(
      plated(dent(crown, [0, 0.6, 0.8], inset(0.09, 0.045)), 0.028),
      plated(dent(dye(grille, all, coal), [0, 0, 1], { w: 0.1, deep: 0.1, ink: gun }), 0.026),
      vent([0.5, 0.42, 6, frame], grille, [0, 0, 1], 0, 0, -0.1),
      core(cowl, 0.12),
    ),
    { mat: main, h: 0.022, name: "cowl" },
  );
  const spine = along(
    plated(
      chamfered(
        carve(
          {
            front: twin([
              [0.44, 2.3],
              [0.3, 0.1],
            ]),
            side: [
              [-0.3, 0.1],
              [0.3, 0.1],
              [0.42, 1.0],
              [0.4, 2.3],
              [-0.4, 2.3],
            ],
          },
          frame,
        ),
        0.06,
      ),
      0.03,
    ),
    APEX,
    [0, 0.54, 0.84],
    [0, 0, 0],
  );
  b.frame(
    "shell",
    add(
      spine,
      sym(piston([0.42, 0.3, -0.5], [0.8, 1.7, -1.7], 0.12)),
      paint(cyl(0.26, -0.34, 0.34, "x", 0.03), frame),
    ),
    { name: "mast" },
  );
  b.muzzles.top = { bone: "shell", at: step(APEX, AXIS, 1.2) };
  const nacelle = chamfered(
    carve(
      {
        front: twin([
          [0.3, 1.5],
          [0.6, 1.0],
          [0.62, 0.3],
          [0.36, -0.12],
        ]),
        side: [
          [-1.5, 1.4],
          [-2.3, 1.5],
          [-2.86, 0.76],
          [-2.66, 0.3],
          [-1.6, -0.12],
        ],
      },
      coal,
    ),
    0.05,
  );
  const [jaw, brow] = cleave(nacelle, through([0, 1, -0.55], [0, 0.72, -2.7]), 0.05);
  b.armor(
    "shell",
    add(
      plated(dent(brow, [0, 0.6, -0.8], inset(0.1, 0.045)), 0.026),
      plated(jaw, 0.024),
      core(nacelle, 0.09),
    ),
    { mat: coal, h: 0.022, name: "engine" },
  );
  burner(b, "shell", [0, 0.14, -3.02], [0, -0.42, -0.9], 0.46, "back");
}

function turret(b: Blueprint): void {
  const roof = chamfered(
    carve(
      {
        front: twin([
          [0.26, 0.62],
          [0.62, 0.42],
          [0.76, 0.1],
        ]),
        side: [
          [-1.02, 0.12],
          [-0.8, 0.44],
          [0.0, 0.62],
          [0.9, 0.36],
          [1.24, 0.1],
          [-0.8, 0.06],
        ],
        top: twin([
          [0.1, 1.3],
          [0.6, 0.66],
          [0.76, 0],
          [0.5, -1.02],
        ]),
      },
      main,
    ),
    0.035,
  );
  const ridge = shave(shave(roof, [1, 0, 0, 0.15]), [-1, 0, 0, 0.15]),
    wing = shave(roof, [-1, 0, 0, -0.185]);
  b.armor(
    "head",
    add(
      plated(dye(ridge, all, coal), 0.018),
      sym(plated(dent(wing, toward([0.3, 0.8, 0.3], 0.7, 0.16), inset(0.07, 0.03)), 0.02)),
      core(roof, 0.05),
    ),
    { mat: main, name: "roof" },
  );
  const face = carve(
    {
      front: twin([
        [0.6, 0.16],
        [0.56, -0.1],
      ]),
      side: [
        [-0.5, 0.16],
        [0.94, 0.16],
        [0.98, -0.1],
        [-0.5, -0.1],
      ],
      top: twin([
        [0.34, 0.98],
        [0.6, 0.62],
        [0.62, -0.5],
      ]),
    },
    gun,
  );
  b.frame("head", add(plated(face, 0.01), lit([0.27, 0.035], face, [0, -0.1, 1], 0, 0.02, -0.01)), {
    name: "visor",
  });
  const plough = chamfered(
    carve(
      {
        front: twin([
          [0.62, -0.1],
          [0.66, -0.24],
          [0.26, -0.56],
        ]),
        side: [
          [-0.5, -0.1],
          [1.12, -0.1],
          [1.2, -0.22],
          [0.66, -0.56],
          [0, -0.56],
          [-0.5, -0.3],
        ],
        top: twin([
          [0.1, 1.26],
          [0.54, 0.7],
          [0.66, 0.1],
          [0.56, -0.5],
        ]),
      },
      coal,
    ),
    0.03,
  );
  b.armor("head", plated(dent(plough, [0.5, -0.4, 0.7], inset(0.05, 0.03)), 0.016), {
    mat: coal,
    name: "plough",
  });
  const mantlet = chamfered(
    carve(
      {
        front: [
          [-0.62, -0.1],
          [-0.3, -0.1],
          [-0.24, -0.26],
          [-0.32, -0.44],
          [-0.58, -0.44],
          [-0.66, -0.26],
        ],
        side: [
          [0.3, -0.1],
          [0.8, -0.12],
          [0.94, -0.26],
          [0.8, -0.44],
          [0.2, -0.44],
        ],
      },
      main,
    ),
    0.025,
  );
  b.armor(
    "head",
    add(
      plated(mantlet, 0.014),
      move(
        alongZ(
          [
            [0.05, 0.7],
            [0.09, 0.7],
            [0.09, 1.3, 0.01],
            [0.13, 1.32, 0.01],
            [0.13, 1.54, 0.01],
            [0.05, 1.54],
          ],
          gun,
        ),
        -0.45,
        -0.27,
        0,
      ),
    ),
    { mat: gun, h: 0.016, name: "coaxial gun" },
  );
  const cheek = chamfered(
    carve(
      {
        front: [
          [0.6, 0.32],
          [0.8, 0.28],
          [0.9, 0.02],
          [0.8, -0.32],
          [0.58, -0.34],
        ],
        side: [
          [0.4, 0.32],
          [0.7, 0],
          [0.4, -0.34],
          [-0.5, -0.34],
          [-1.16, 0.06],
          [-0.9, 0.32],
        ],
      },
      main,
    ),
    0.03,
  );
  b.armor(
    "head",
    sym(
      add(
        plated(dent(cheek, [1, 0, 0], inset(0.07, 0.035, coal)), 0.016),
        nuts(cheek, [1, 0, 0], 0.12, 0.03),
      ),
    ),
    { mat: main, name: "cheeks" },
  );
  b.muzzles.mouth = { bone: "head", at: [-0.45, -0.27, 1.56] };
}

function sights(b: Blueprint): void {
  const stem = chamfered(
    carve(
      {
        front: [
          [-0.02, -0.12],
          [0.14, -0.12],
          [0.28, 1.42],
          [0.24, 1.56],
          [0.12, 1.5],
        ],
        side: [
          [-0.16, -0.12],
          [0.16, -0.12],
          [0.36, 1.3],
          [0.36, 1.56],
          [0.16, 1.56],
          [0, 1.1],
        ],
      },
      coal,
    ),
    0.02,
  );
  const [shaft, sleeve] = cleave(stem, through([0, 1, 0.3], [0, 0.72, 0.1]), 0.03);
  b.armor(
    "stalkL",
    add(
      plated(dye(shaft, all, main), 0.012),
      plated(sleeve, 0.012),
      move(hub(0.17, 0.3, { mat: frame, cap: steel, n: 6 }), 0.06, 0, 0),
    ),
    { mat: coal, h: 0.016, name: "periscope arm" },
  );
  const pod = chamfered(
    carve(
      {
        front: [
          [-0.2, -0.16],
          [0.16, -0.16],
          [0.2, 0.02],
          [0.16, 0.36],
          [-0.12, 0.36],
          [-0.2, 0.2],
        ],
        side: [
          [-0.3, -0.16],
          [0.36, -0.16],
          [0.5, 0.36],
          [-0.14, 0.36],
          [-0.34, 0.12],
        ],
      },
      main,
    ),
    0.03,
  );
  const [box, visor] = cleave(pod, through([0, 0.3, 1], [0, 0.1, 0.16]), 0.03);
  b.armor(
    "scopeL",
    add(
      plated(dent(box, [1, 0, 0], inset(0.05, 0.025)), 0.014),
      plated(dent(dye(visor, all, coal), [0, -0.2, 1], { w: 0.035, deep: 0.09, ink: gun }), 0.012),
      lit([0.06, 0.13], visor, [0, -0.2, 1], 0, 0, -0.08),
    ),
    { mat: main, h: 0.016, name: "periscope head" },
  );
  const blade = chamfered(
    carve(
      {
        front: [
          [-0.12, -0.1],
          [0.02, -0.1],
          [-0.12, 1.5],
          [-0.2, 1.5],
        ],
        side: [
          [-0.14, -0.1],
          [0.14, -0.1],
          [0.3, 1.5],
          [0.16, 1.5],
        ],
      },
      coal,
    ),
    0.015,
  );
  b.armor(
    "stalkR",
    add(plated(blade, 0.01), move(hub(0.17, 0.3, { mat: frame, cap: steel, n: 6 }), -0.06, 0, 0)),
    { mat: coal, h: 0.016, name: "antenna" },
  );
  const whip = chamfered(
      carve(
        {
          front: [
            [-0.02, -0.06],
            [0.06, -0.06],
            [-0.04, 1.1],
            [-0.08, 1.1],
          ],
          side: [
            [-0.1, -0.06],
            [0.06, -0.06],
            [0.1, 1.1],
            [0.04, 1.1],
          ],
        },
        sand,
      ),
      0.01,
    ),
    [low, tip] = cleave(whip, through([0, 1, 0], [0, 0.8, 0]), 0.03);
  b.armor("scopeR", add(plated(low, 0.006), plated(dye(tip, all, pink), 0.006)), {
    mat: sand,
    h: 0.016,
    name: "antenna tip",
  });
}

function shoulders(b: Blueprint): void {
  const roof = chamfered(
      carve(
        {
          front: [
            [-0.2, -0.06],
            [-0.06, 0.4],
            [0.86, 0.7],
            [1.6, 0.66],
            [2.0, 0.28],
            [1.62, -0.06],
          ],
          side: [
            [-0.96, -0.06],
            [-1.16, 0.24],
            [-0.6, 0.7],
            [0.5, 0.7],
            [1.18, 0.26],
            [1.0, -0.06],
          ],
        },
        main,
      ),
      0.07,
    ),
    under = { w: 0.1, deep: 0.22, ink: gun };
  const [inner, outer] = cleave(roof, through([0.92, -0.4, 0], [0.62, 0.36, 0]), 0.05);
  b.armor(
    "pauldron",
    add(
      plated(
        dent(dent(dye(inner, all, coal), [0, 1, 0], inset(0.08, 0.04)), [0, -1, 0], under),
        0.028,
      ),
      plated(dent(dent(outer, [0, 1, 0], inset(0.1, 0.045)), [0, -1, 0], under), 0.03),
      nuts(outer, [0, 1, 0], 0.17, 0.045),
    ),
    { mat: main, name: "roof" },
  );
  const wall = chamfered(
    carve(
      {
        front: [
          [0.96, 0],
          [1.62, 0],
          [1.9, -0.44],
          [1.86, -0.9],
          [1.56, -1.56],
          [1.06, -1.1],
        ],
        side: [
          [-0.94, 0],
          [-1.18, -0.42],
          [-0.3, -1.56],
          [0.24, -1.56],
          [1.18, -0.42],
          [0.98, 0],
        ],
      },
      main,
    ),
    0.055,
  );
  const cut = (y: number): ReturnType<typeof through> => through([0, 1, 0.55], [1.7, y, 0]),
    [end, face] = cleave(wall, cut(-0.86), 0.045),
    [toe, band] = cleave(end, cut(-1), 0.035);
  b.armor(
    "pauldron",
    add(
      plated(dent(face, [1, 0, 0], inset(0.12, 0.045)), 0.03),
      plated(dye(band, all, pink), 0.014),
      plated(dent(dye(toe, all, coal), [1, -0.3, 0], inset(0.08, 0.04)), 0.026),
      core(wall, 0.09),
    ),
    { mat: main, name: "wall" },
  );
  b.frame(
    "pauldron",
    add(
      paint(move(cyl(0.28, -0.14, 0.76, "x", 0.03), 0, -0.28, 0.04), frame),
      plated(
        chamfered(
          carve(
            {
              front: [
                [0, 0.14],
                [1.26, 0.14],
                [1.26, -0.16],
                [0, -0.16],
              ],
              side: [
                [-0.62, 0.14],
                [0.62, 0.14],
                [0.52, -0.16],
                [-0.52, -0.16],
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
          [-0.27, -0.32],
          [0.33, -0.32],
          [0.48, -0.7],
          [0.42, -1.3],
          [-0.2, -1.3],
          [-0.31, -0.7],
        ],
        side: [
          [-0.34, -0.32],
          [0.34, -0.32],
          [0.44, -0.7],
          [0.34, -1.3],
          [-0.34, -1.3],
          [-0.44, -0.7],
        ],
      },
      coal,
    ),
    0.055,
  );
  b.armor("shoulder", plated(dent(upper, [1, 0, 0], inset(0.07, 0.04)), 0.026), {
    mat: coal,
    name: "upper arm",
  });
  const fore = chamfered(
    carve(
      {
        front: twin([
          [0.38, -0.2],
          [0.58, -0.56],
          [0.6, -1.12],
          [0.42, -1.52],
        ]),
        side: [
          [-0.4, -0.2],
          [0.4, -0.2],
          [0.6, -0.56],
          [0.56, -1.12],
          [0.4, -1.52],
          [-0.42, -1.52],
          [-0.66, -1.12],
          [-0.66, -0.56],
        ],
      },
      main,
    ),
    0.06,
  );
  const [cuff, bulk] = cleave(fore, through([0, 1, 0.3], [0, -1.18, 0]), 0.045);
  b.armor(
    "elbow",
    add(
      plated(
        dent(dent(bulk, [0, 0, 1], inset(0.08, 0.04)), [0, 0, -1], {
          w: 0.08,
          deep: 0.06,
          ink: gun,
        }),
        0.028,
      ),
      plated(dye(cuff, all, coal), 0.026),
      core(fore, 0.08),
      vent([0.18, 0.18, 4, frame], bulk, [0, 0, -1], 0, 0, -0.06),
    ),
    { mat: main, name: "forearm" },
  );
  hand(b, { k: 0.9, back: main });
}

function guns(b: Blueprint): void {
  const body = chamfered(
    carve(
      {
        front: [
          [0.62, 0.34],
          [0.86, 0.5],
          [1.22, 0.42],
          [1.38, 0],
          [1.34, -1.04],
          [1.2, -1.32],
          [0.72, -1.32],
          [0.62, -0.8],
        ],
        side: [
          [-0.46, 0.2],
          [-0.2, 0.5],
          [0.3, 0.48],
          [0.56, 0.1],
          [0.52, -1.32],
          [-0.4, -1.32],
          [-0.52, -0.6],
        ],
      },
      main,
    ),
    0.06,
  );
  const [nose, stock] = cleave(body, through([0, 1, -0.36], [1, -0.72, 0]), 0.045);
  b.armor(
    "elbow",
    add(
      plated(dent(dent(stock, [1, 0, 0], inset(0.1, 0.045)), [0, 0, 1], inset(0.08, 0.04)), 0.03),
      plated(dent(dye(nose, all, coal), [1, 0, 0], { w: 0.09, deep: 0.07, ink: gun }), 0.026),
      core(body, 0.08),
      vent([0.2, 0.22, 4, frame], nose, [1, 0, 0], 0, 0, -0.07),
      nuts(stock, [1, 0, 0], 0.17, 0.042),
    ),
    {
      mat: main,
      h: 0.02,
      name: "twin gun",
      marks: [tag(stock, [1, 0, 0], "text/w/LIMPET", 0.5, 0, 0, 90)],
    },
  );
  const brake = chamfered(
    carve(
      {
        front: [
          [0.76, -2.0],
          [1.24, -2.0],
          [1.28, -2.24],
          [1.24, -2.56],
          [0.76, -2.56],
          [0.72, -2.24],
        ],
        side: [
          [-0.4, -2.0],
          [0.46, -2.0],
          [0.54, -2.24],
          [0.48, -2.56],
          [-0.42, -2.56],
          [-0.48, -2.24],
        ],
      },
      coal,
    ),
    0.035,
  );
  b.armor(
    "elbow",
    add(
      plated(
        dent(dent(brake, [1, 0, 0], { w: 0.09, deep: 0.08, ink: gun }), [0, -1, 0], {
          w: 0.07,
          deep: 0.16,
          ink: gun,
        }),
        0.02,
      ),
      ...[0.25, -0.19].map((z) =>
        move(
          turned(
            [
              [0, -1.2],
              [0.17, -1.2],
              [0.17, -1.44, 0.02],
              [0.13, -1.48],
              [0.13, -2.54],
              [0, -2.54],
            ],
            gun,
          ),
          1,
          0,
          z,
        ),
      ),
      plated(
        chamfered(
          carve(
            {
              front: [
                [0.92, -1.2],
                [1.08, -1.2],
                [1.08, -2.1],
                [0.92, -2.1],
              ],
              side: [
                [-0.34, -1.2],
                [0.4, -1.2],
                [0.3, -2.1],
                [-0.24, -2.1],
              ],
            },
            frame,
          ),
          0.02,
        ),
        0.012,
      ),
    ),
    { mat: coal, h: 0.018, name: "barrels" },
  );
  b.frame(
    "elbow",
    add(
      ...[0.25, -0.19].map((z) =>
        move(
          turned(
            [
              [0, -2.55],
              [0.08, -2.55],
              [0.08, -2.5],
              [0, -2.5],
            ],
            M.dark,
          ),
          1,
          0,
          z,
        ),
      ),
      paint(move(cyl(0.2, 0.36, 0.7, "x", 0.02), 0, -0.1, 0), frame),
    ),
    { h: 0.018, name: "bores" },
  );
  const drum = chamfered(
    carve(
      {
        front: [
          [1.3, 0.12],
          [1.62, 0.02],
          [1.7, -0.3],
          [1.62, -0.66],
          [1.3, -0.72],
        ],
        side: [
          [-0.36, 0.12],
          [0.36, 0.12],
          [0.46, -0.3],
          [0.36, -0.72],
          [-0.36, -0.72],
          [-0.46, -0.3],
        ],
      },
      coal,
    ),
    0.04,
  );
  b.armor("elbow", add(plated(dent(drum, [1, 0, 0], inset(0.07, 0.04, sand)), 0.022)), {
    mat: coal,
    h: 0.02,
    name: "magazine",
  });
  b.muzzles.palm = { bone: "elbowL", at: [1, -2.62, 0.03] };
  b.muzzles.gunL = { bone: "elbowL", at: [1, -2.62, 0.03] };
  b.muzzles.gunR = { bone: "elbowR", at: [-1, -2.62, 0.03] };
}

function thigh(b: Blueprint): void {
  const blank = chamfered(
    carve(
      {
        front: [
          [-0.38, -0.32],
          [0.56, -0.28],
          [0.9, -0.85],
          [0.95, -1.7],
          [0.82, -2.2],
          [0.04, -2.2],
          [-0.22, -1.7],
          [-0.42, -0.78],
        ],
        side: [
          [-0.52, -0.32],
          [0.54, -0.28],
          [0.82, -0.85],
          [0.74, -1.76],
          [0.5, -2.2],
          [-0.32, -2.2],
          [-0.48, -1.62],
          [-0.58, -0.85],
        ],
      },
      main,
    ),
    0.07,
  );
  const [low, top] = cleave(blank, through([-0.6, 1, -0.3], [0.2, -1.0, 0]), 0.05);
  b.armor(
    "hip",
    add(
      plated(dye(top, all, coal), 0.03),
      plated(dent(dent(low, [0, 0, 1], inset(0.09, 0.04)), [1, 0, 0], inset(0.1, 0.04)), 0.03),
      core(blank, 0.08),
    ),
    { mat: main, name: "thigh" },
  );
}

function shin(b: Blueprint): void {
  const shield = chamfered(
    carve(
      {
        front: twin([
          [0.16, 1.12],
          [0.56, 0.62],
          [0.72, -0.1],
          [0.58, -1.02],
          [0.14, -1.86],
        ]),
        side: [
          [0.62, 1.12],
          [0.8, 1.12],
          [1.2, 0.34],
          [1.24, -0.2],
          [0.96, -1.2],
          [0.72, -1.86],
          [0.5, -1.86],
          [0.42, -0.6],
          [0.4, 0.2],
        ],
      },
      main,
    ),
    0.055,
  );
  const cut = (y: number): ReturnType<typeof through> => through([-0.55, 1, 0], [0, y, 0]),
    [end, upper] = cleave(shield, cut(-0.82), 0.045),
    [tip, band] = cleave(end, cut(-0.95), 0.035),
    [plate, brow] = cleave(upper, through([0, 1, 0.5], [0, 0.42, 1.1]), 0.05);
  b.armor(
    "knee",
    add(
      plated(dent(plate, [0, 0, 1], inset(0.13, 0.045)), 0.028),
      plated(dent(dye(brow, all, coal), [0, 0.6, 0.8], inset(0.08, 0.04)), 0.026),
      plated(dye(band, all, pink), 0.014),
      plated(dent(dye(tip, all, coal), [0, -0.2, 1], inset(0.07, 0.035)), 0.024),
      core(shield, 0.09),
    ),
    { mat: main, name: "greave" },
  );
  const shell = chamfered(
    carve(
      {
        front: [
          [0.5, -0.32],
          [0.98, -0.9],
          [1.18, -1.4],
          [1.0, -1.84],
          [-0.56, -1.84],
          [-0.78, -1.4],
          [-0.68, -0.9],
          [-0.44, -0.32],
        ],
        side: [
          [-0.46, -0.32],
          [0.34, -0.34],
          [0.52, -0.86],
          [0.5, -1.36],
          [0.36, -1.84],
          [-0.36, -1.84],
          [-0.86, -1.5],
          [-0.88, -1.0],
          [-0.72, -0.55],
        ],
      },
      main,
      [0.18, 0, 0],
    ),
    0.06,
  );
  const [hem, wall] = cleave(shell, through([0, 1, -0.5], [0, -1.32, 0]), 0.05);
  b.armor(
    "knee",
    add(
      plated(
        dent(dent(wall, [1, 0.2, 0], inset(0.1, 0.045)), [-1, 0.2, 0], inset(0.09, 0.045)),
        0.03,
      ),
      plated(dye(hem, all, coal), 0.026),
      core(shell, 0.1),
    ),
    { mat: main, name: "shin" },
  );
  const boost = chamfered(
    carve(
      {
        front: twin([
          [0.32, -0.72],
          [0.48, -1.0],
          [0.46, -1.56],
        ]).map(([x, y]): [number, number] => [x + 0.13, y]),
        side: [
          [-0.6, -0.7],
          [-0.86, -0.74],
          [-1.24, -1.14],
          [-1.24, -1.56],
          [-0.52, -1.56],
        ],
      },
      coal,
    ),
    0.05,
  );
  b.armor(
    "knee",
    add(
      plated(dent(boost, [0, 0, -1], { w: 0.08, deep: 0.06, ink: gun }), 0.026),
      core(boost, 0.08),
      vent([0.22, 0.16, 3, frame], boost, [0, 0, -1], 0, 0, -0.06),
    ),
    { mat: coal, name: "booster" },
  );
  burner(b, "knee", [0.135, -1.88, -1.12], [0, -0.92, -0.39], 0.24, "leg");
}

function foot(b: Blueprint): void {
  const guard = chamfered(
    carve(
      {
        front: twin([
          [0.28, 0.34],
          [0.54, 0],
          [0.52, -0.26],
          [0.34, -0.42],
        ]),
        side: [
          [0.4, 0.34],
          [0.56, 0.34],
          [0.9, -0.06],
          [0.88, -0.42],
          [0.36, -0.42],
        ],
      },
      main,
    ),
    0.05,
  );
  b.armor(
    "ankle",
    add(plated(dent(guard, [0, 0.6, 0.7], inset(0.07, 0.035)), 0.024), core(guard, 0.06)),
    { mat: main, name: "shield" },
  );
  const hock = chamfered(
    carve(
      {
        front: twin([
          [0.34, -0.04],
          [0.66, -0.36],
          [0.76, -0.68],
        ]),
        side: [
          [-0.2, -0.04],
          [-0.44, -0.16],
          [-0.66, -0.5],
          [-0.66, -0.68],
          [0.14, -0.68],
          [0.16, -0.32],
        ],
      },
      main,
    ),
    0.05,
  );
  const pad = carve(
    {
      front: twin([
        [0.7, -0.66],
        [0.66, -0.871],
      ]),
      side: [
        [-0.62, -0.66],
        [-0.56, -0.871],
        [0.06, -0.871],
        [0.1, -0.66],
      ],
    },
    rubber,
  );
  b.armor(
    "ankle",
    add(plated(dent(hock, [1, 0.2, 0], inset(0.05, 0.03)), 0.024), plated(pad, 0.016)),
    { mat: main, name: "heel" },
  );
  tread(b);
  const claw = (s: number): Solid => {
    const c = chamfered(
        carve(
          {
            side: [
              [-0.42, 0.36],
              [0.1, 0.4],
              [0.86, 0.06],
              [1.3, -0.2],
              [1.22, -0.36],
              [-0.42, -0.36],
            ],
            top: [
              [0.1 * s, -0.42],
              [0.78 * s, -0.42],
              [0.96 * s, 0.3],
              [0.84 * s, 1.3],
              [0.56 * s, 1.3],
              [0.1 * s, 0.5],
            ],
            front: [
              [0.1 * s, 0.4],
              [0.5 * s, 0.4],
              [0.96 * s, -0.08],
              [0.96 * s, -0.36],
              [0.1 * s, -0.36],
            ],
          },
          main,
          [0.5 * s, 0, 0],
        ),
        0.04,
      ),
      [nail, rear] = cleave(c, through([0.3 * s, 0.5, -1], [0.5 * s, 0, 0.6]), 0.045);
    return add(
      plated(dent(rear, [0.4 * s, 1, 0.1], inset(0.08, 0.035)), 0.024),
      plated(dye(nail, all, coal), 0.022),
      core(c, 0.07),
    );
  };
  b.armor("toe", add(claw(1), claw(-1)), { mat: main, name: "claws" });
}

function tread(b: Blueprint): void {
  const line: V2[] = [
      [-0.5, -0.8],
      [-1.16, -0.8],
      [-1.4, -0.56],
      [-1.0, -0.2],
      [-0.72, -0.2],
    ],
    span = line.map((p, i) =>
      Math.hypot(line[(i + 1) % line.length]![0] - p[0], line[(i + 1) % line.length]![1] - p[1]),
    ),
    total = span.reduce((a, v) => a + v, 0);
  const links = 15,
    at = (s: number): { p: V2; n: V2 } => {
      let d = ((s % total) + total) % total,
        i = 0;
      while (d > span[i]!) d -= span[i++]!;
      const a = line[i]!,
        c = line[(i + 1) % line.length]!,
        k = d / span[i]!,
        l = span[i]!;
      return {
        p: [a[0] + (c[0] - a[0]) * k, a[1] + (c[1] - a[1]) * k],
        n: [(a[1] - c[1]) / l, (c[0] - a[0]) / l],
      };
    };
  const link = plated(
    carve(
      {
        front: twin([
          [0.3, 0.07],
          [0.34, 0.02],
          [0.34, -0.06],
        ]),
        side: [
          [-0.1, -0.06],
          [-0.07, 0.07],
          [0.07, 0.07],
          [0.1, -0.06],
        ],
      },
      rubber,
    ),
    0.012,
  );
  b.frame(
    "ankle",
    add(
      ...Array.from({ length: links }, (_, i) => {
        const { p, n } = at(((i + 0.5) / links) * total),
          up: V3 = [0, -n[1], -n[0]];
        return along(link, up, cross([1, 0, 0], up), [0, p[1], p[0]]);
      }),
      plated(
        carve(
          {
            front: twin([
              [0.22, -0.26],
              [0.22, -0.74],
            ]),
            side: line.map(([z, y]): [number, number] => [z * 0.9 - 0.1, y * 0.9 - 0.06]),
          },
          gun,
        ),
        0.02,
      ),
      ...[
        [-0.62, -0.6, 0.16],
        [-1.14, -0.56, 0.17],
        [-0.88, -0.36, 0.12],
      ].map(([z, y, r]) => move(paint(cyl(r!, -0.3, 0.3, "x", 0.03), steel), 0, y!, z!)),
    ),
    { h: 0.02, name: "tread" },
  );
  const side = chamfered(
    carve(
      {
        front: [
          [0.34, -0.12],
          [0.44, -0.12],
          [0.5, -0.4],
          [0.46, -0.7],
          [0.34, -0.7],
        ],
        side: [
          [-0.5, -0.4],
          [-0.72, -0.12],
          [-1.0, -0.14],
          [-1.3, -0.5],
          [-1.2, -0.68],
          [-0.56, -0.7],
        ],
      },
      main,
    ),
    0.03,
  );
  b.armor(
    "ankle",
    sym(
      add(
        plated(dent(side, [1, 0, 0], inset(0.07, 0.035, coal)), 0.018),
        nuts(side, [1, 0, 0], 0.12, 0.034),
      ),
    ),
    { mat: main, h: 0.02, name: "tread guard" },
  );
}

export function limpetRound(b: Blueprint): void {
  const lay = (s: Solid): Solid => turn(s, -Math.PI / 2, 0, 0);
  const leg = chamfered(
    carve(
      {
        front: [
          [-0.2, 1.3],
          [0.2, 1.3],
          [0.14, 2.9],
          [-0.14, 2.9],
        ],
        side: [
          [0.1, 1.3],
          [0.7, 1.3],
          [0.8, 1.9],
          [-0.2, 2.9],
          [-0.32, 2.84],
        ],
      },
      coal,
    ),
    0.05,
  );
  const [calf, claw] = cleave(leg, through([0, 1, 0], [0, 2.4, 0]), 0.05);
  b.armor(
    "barnacle",
    lay(
      add(
        plated(
          dent(
            hexes(main, [
              [0.1, 1.66],
              [0.5, 1.7],
              [1.2, 1.1],
            ]),
            [0, 0.6, 0.6],
            inset(0.14, 0.05),
          ),
          0.05,
        ),
        plated(
          hexes(coal, [
            [-0.1, 1.4],
            [0.12, 1.5],
          ]),
          0.03,
        ),
        plated(
          hexes(gun, [
            [1.16, 0.74],
            [1.34, 0.7],
          ]),
          0.03,
        ),
      ),
    ),
    { mat: main, h: 0.03, name: "crawler" },
  );
  b.frame(
    "barnacle",
    lay(
      add(
        around(add(plated(calf, 0.03), plated(dye(claw, all, pink), 0.026)), "z", 6, 0.5),
        plated(
          hexes(eye, [
            [1.3, 0.5],
            [1.5, 0.42],
          ]),
          0.02,
        ),
      ),
    ),
    { h: 0.03, name: "crawler legs" },
  );
}

export function whelk(b: Blueprint): void {
  b.frame(
    "whelk",
    turnZ(
      add(
        turned(
          [
            [0, 1.62],
            [0.1, 1.5],
            [0.42, 0.7, 0.04],
            [0.54, 0.16, 0.03],
            [0.54, -0.3],
            [0, -0.3],
          ],
          main,
        ),
        turned(
          [
            [0.5, -0.3],
            [0.6, -0.3, 0.02],
            [0.6, -0.12, 0.02],
            [0.5, -0.1],
          ],
          pink,
        ),
        turned(
          [
            [0, -0.3],
            [0.5, -0.3],
            [0.44, -0.8, 0.03],
            [0.5, -1.06, 0.02],
            [0.5, -1.16, 0.02],
            [0, -1.16],
          ],
          coal,
        ),
        turned(
          [
            [0, 1.72, 0.02],
            [0.08, 1.62],
            [0.16, 1.36],
            [0, 1.36],
          ],
          steel,
        ),
        tracer(0.16, -1.16),
      ),
    ),
    { h: 0.03, name: "whelk" },
  );
}

export function urchin(b: Blueprint): void {
  const n = 12,
    horn = add(
      turned(
        [
          [0, 0.7],
          [0.24, 0.7],
          [0.24, 0.96, 0.02],
          [0.14, 1.02],
          [0.12, 1.36, 0.03],
          [0, 1.4],
        ],
        pink,
      ),
      turned(
        [
          [0.2, 0.8],
          [0.3, 0.8, 0.01],
          [0.3, 0.88, 0.01],
          [0.2, 0.88],
        ],
        steel,
      ),
    );
  b.frame(
    "urchin",
    add(
      plated(
        dent(
          ribbed3(
            [
              { at: -0.86, p: ring8(0.46) },
              { at: -0.36, p: ring8(0.94) },
              { at: 0.36, p: ring8(0.94) },
              { at: 0.86, p: ring8(0.46) },
            ],
            "y",
            main,
          ),
          toward([0, 0, 1], -2, 0.1),
          inset(0.07, 0.035),
        ),
        0.04,
      ),
      ...Array.from({ length: n }, (_, i): Solid => {
        const y = 1 - (2 * (i + 0.5)) / n,
          q = Math.sqrt(1 - y * y),
          a = i * 2.39996;
        return aim(horn, [Math.sin(a) * q, y, Math.cos(a) * q], [0, 0, 0]);
      }),
    ),
    { h: 0.03, name: "urchin" },
  );
}
const ring8 = (r: number): V2[] =>
  Array.from({ length: 8 }, (_, i): V2 => [
    Math.sin(((i + 0.5) * TAU) / 8) * r,
    Math.cos(((i + 0.5) * TAU) / 8) * r,
  ]);
