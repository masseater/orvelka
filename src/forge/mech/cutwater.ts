import {
  all,
  burner,
  burners,
  core,
  along,
  flat,
  mid,
  opposite,
  rod,
  steps,
  twin,
  vent,
} from "#/forge/armour.ts";
import { Blueprint } from "#/forge/blueprint.ts";
import {
  carve,
  chamfered,
  cleave,
  dye,
  hull,
  plated,
  ribbed3,
  shave,
  swollen,
  tag,
  through,
} from "#/forge/cage.ts";
import { tracer } from "#/forge/joinery.ts";
import { HARD, M, hand } from "#/forge/kit.ts";
import { calfPlates, flaredHem, upperArm } from "#/forge/limbs.ts";
import { add, box, cyl, flip, move, paint, scale, sym, turn, type Solid } from "#/forge/sdf.ts";
import { abdomen, hinge, skeleton } from "#/forge/skeleton.ts";
import { turnZ } from "#/forge/turnery.ts";
import { sub, unit, type V2, type V3 } from "#/vec.ts";

const { main: wine, second: coal, accent: copper, eye, frame, steel, gun, dark, extra: keen } = M;

export const CUTWATER = {
  ...HARD,
  [wine]: { color: 0x932d86, rough: 0.42, metal: 0 },
  [coal]: { color: 0x25262b, rough: 0.55, metal: 0.08 },
  [copper]: { color: 0xf08a1c, rough: 0.4, metal: 0 },
  [eye]: { color: 0xff7a30, rough: 0.2, metal: 0, glow: 0.65 },
  [keen]: { color: 0xdfe4ea, rough: 0.3, metal: 0.3, glow: 0.07 },
};

export default function cutwater(): Blueprint {
  const b = new Blueprint("cutwater", 16.4, CUTWATER);
  b.joint("pelvis", "root", [0, 9.92, 0]);
  b.joint("waist", "pelvis", [0, 0.666, 0]);
  b.joint("chest", "waist", [0, 0.833, 0.042]);
  b.joint("neck", "chest", [0, 3.02, 0.1]);
  b.joint("head", "neck", [0, 0.88, 0.16]);
  b.pair("pauldron", "chest", [1.873, 1.915, -0.083]);
  b.pair("shoulder", "chest", [2.706, 1.624, -0.083]);
  b.chain("shoulder", {
    elbow: [0.125, -2.04, 0],
    wrist: [0, -2.165, 0.017],
    fingers: [-0.062, -0.929, 0],
    tips: [0, -0.723, 0],
  });
  b.chain("pelvis", {
    hip: [1.249, -0.333, 0],
    knee: [0.083, -4.395, 0.067],
    ankle: [0.067, -4.028, -0.1],
    toe: [0, -0.683, 0.816],
  });
  b.pair("skirtF", "pelvis", [0.666, 0.333, 0.874]);
  b.pair("skirtS", "pelvis", [1.457, 0.291, 0]);
  b.joint("skirtB", "pelvis", [0, 0.333, -0.874]);
  b.joint("bow", "pauldronL", [1.124, 0.167, 0]);
  b.joint("blade", "wristR", [0.516, -0.64, 0]);
  skeleton(b, 0.92);
  hips(b);
  chest(b);
  pack(b);
  helm(b);
  shoulders(b);
  prow(b);
  arm(b);
  thigh(b);
  shin(b);
  foot(b);
  sword(b);
  return b;
}

const honed = (path: readonly V3[], back: V3, half: V3, ink: number = keen): Solid =>
  add(
    ...path.slice(1).map((q, i) => {
      const p = path[i]!,
        d = unit(sub(q, p)),
        on = (o: V3, t: number, k: number, w: number): V3 =>
          [0, 1, 2].map((n) => o[n]! + d[n]! * t + back[n]! * k + half[n]! * w) as unknown as V3;
      const end = (o: V3, t: number, tip: boolean): V3[] =>
        tip
          ? [on(o, 0, 0.5, 0), on(o, 0, 1, 0.3), on(o, 0, 1, -0.3)]
          : [on(o, t, 0, 0), on(o, t, 1, 1), on(o, t, 1, -1)];
      return plated(
        hull([...end(p, 0.03, i === 0), ...end(q, -0.03, i === path.length - 2)], ink),
        0.014,
      );
    }),
  );

function hips(b: Blueprint): void {
  const block = chamfered(
    carve(
      {
        front: twin([
          [0.72, 0.4],
          [0.86, 0],
          [0.62, -0.72],
          [0.3, -1],
        ]),
        side: [
          [-0.72, 0.4],
          [0.72, 0.4],
          [0.86, 0],
          [0.66, -0.72],
          [0.36, -1],
          [-0.5, -1],
          [-0.86, -0.4],
        ],
      },
      coal,
    ),
    0.05,
  );
  b.armor(
    "pelvis",
    add(
      plated(block, 0.028),
      honed(
        [
          [0, 0.32, 1.16],
          [0, -0.5, 1.26],
          [0, -1.3, 0.6],
        ],
        [0, 0.04, -0.5],
        [0.2, 0, 0],
        wine,
      ),
    ),
    { mat: coal, name: "block" },
  );
  abdomen(
    b,
    chamfered(
      carve(
        {
          front: twin([
            [0.7, 0.74],
            [0.86, 0.36],
            [0.66, -0.06],
          ]),
          side: [
            [-0.5, 0.74],
            [0.54, 0.74],
            [0.84, 0.36],
            [0.66, -0.06],
            [-0.5, -0.06],
          ],
        },
        coal,
      ),
      0.05,
    ),
    coal,
  );
  const front = chamfered(
    carve(
      {
        front: [
          [-0.36, 0.16],
          [0.4, 0.16],
          [0.62, -0.4],
          [0.5, -1.5],
          [0.06, -2.3],
          [-0.24, -1.7],
          [-0.42, -0.6],
        ],
        side: [
          [0, 0.16],
          [0.2, 0.14],
          [0.42, -0.4],
          [0.36, -1.4],
          [0.2, -2.3],
          [0.02, -2.3],
          [-0.04, -0.4],
        ],
        top: [
          [-0.42, 0.1],
          [0, 0.44],
          [0.2, 0.44],
          [0.62, 0],
          [0.62, -0.1],
          [-0.42, -0.1],
        ],
      },
      wine,
    ),
    0.045,
  );
  const [upper, lower] = steps(front, 0.05, flat(-0.72, -0.3));
  b.armor(
    "skirtF",
    add(
      plated(dye(upper!, all, coal), 0.028),
      plated(dye(lower!, all, keen), 0.028),
      core(front, 0.08),
    ),
    { mat: wine, name: "front" },
  );
  hinge(b, "skirtF", 0.32, -0.06, 0.1);
  const side = chamfered(
    carve(
      {
        front: [
          [-0.04, 0.24],
          [0.3, 0.2],
          [0.62, -0.5],
          [0.56, -2],
          [0.34, -3],
          [0.12, -3],
          [0, -1.6],
        ],
        side: [
          [-0.6, 0.24],
          [0.6, 0.24],
          [0.86, -0.4],
          [0.4, -1.9],
          [-0.7, -3],
          [-1.06, -2.7],
          [-0.92, -0.5],
        ],
        top: [
          [-0.04, 0.8],
          [0.3, 0.8],
          [0.62, 0.1],
          [0.62, -0.3],
          [0.3, -1.1],
          [-0.04, -1.1],
        ],
      },
      wine,
    ),
    0.05,
  );
  const [hip, tail] = steps(side, 0.055, through([0, 1, -0.45], [0, -1.02, 0]));
  b.armor(
    "skirtS",
    add(plated(hip!, 0.03), plated(dye(tail!, all, coal), 0.03), core(side, 0.09)),
    { mat: wine, name: "side" },
  );
  hinge(b, "skirtS", 0.2, 0, 0.12);
  const stern = chamfered(
    carve(
      {
        front: twin([
          [0.52, 0.2],
          [0.82, -0.3],
          [0.7, -1.7],
          [0.2, -2.5],
        ]),
        side: [
          [0.14, 0.2],
          [-0.12, 0.2],
          [-0.62, -0.7],
          [-0.6, -1.4],
          [-0.3, -2.5],
          [0.08, -2.5],
        ],
      },
      coal,
    ),
    0.05,
  );
  const [root, vane] = steps(stern, 0.055, flat(-0.86));
  b.armor(
    "skirtB",
    add(plated(root!, 0.03), plated(dye(vane!, all, keen), 0.03), core(stern, 0.09)),
    { mat: coal, name: "stern", marks: [tag(root!, [0, 0.3, -1], "text/w/CUTWATER", 0.8)] },
  );
  hinge(b, "skirtB", 0.44, 0.06, 0.1);
}

function chest(b: Blueprint): void {
  const half = chamfered(
    carve(
      {
        side: [
          [-0.7, 2.86],
          [0.42, 2.86],
          [1.3, 2.4],
          [2.02, 1.62],
          [1.9, 1.2],
          [0.7, -0.2],
          [-0.7, -0.2],
        ],
        top: [
          [0.02, 2.02],
          [0.3, 2.02],
          [1.5, 1.34],
          [2.1, 0.42],
          [2.1, -0.7],
          [0.02, -0.7],
        ],
        front: [
          [0.02, 2.86],
          [0.9, 2.86],
          [2.1, 2.36],
          [2.1, 1.5],
          [0.86, -0.2],
          [0.02, -0.2],
        ],
      },
      wine,
      [1, 0, 0],
    ),
    0.05,
  );
  const [pec, rib, bilge] = steps(half, 0.07, flat(1.18, -0.3), flat(0.5, -0.3));
  b.armor(
    "chest",
    sym(
      add(
        plated(pec!, 0.036),
        plated(swollen(dye(rib!, all, gun), -0.14), 0.024),
        vent([0.2, 0.4, 4, frame], swollen(rib!, -0.14), [0.6, 0, 0.8], 0.06, 0),
        plated(swollen(dye(bilge!, all, coal), -0.08), 0.03),
        core(half, 0.18),
      ),
    ),
    { mat: wine, name: "bow plates" },
  );
  const stem = mid(
    keen,
    [
      [0, 2.94, 0.72],
      [0.4, 2.84, 0.66],
      [0.52, 1.9, 1.66],
      [0, 1.8, 2.36],
      [0.24, 0.7, 1.4],
      [0, 0.42, 1.76],
      [0, -0.4, 0.96],
      [0.4, 2.7, 0.3],
      [0.5, 1.9, 1.1],
      [0.22, 0.6, 0.9],
      [0, -0.3, 0.6],
    ],
    0.03,
  );
  const [collar, prowl] = steps(stem, 0.05, through([0, 1, 0.5], [0, 2.3, 1.7]));
  b.armor("chest", add(plated(collar!, 0.022), plated(prowl!, 0.022)), {
    mat: keen,
    name: "stem",
  });
  b.frame(
    "chest",
    plated(
      carve(
        {
          front: twin([
            [1.2, 2.7],
            [1.8, 2.1],
            [1.7, 0.9],
            [0.8, 0],
          ]),
          side: [
            [-1, 2.7],
            [0.4, 2.7],
            [1.3, 1.5],
            [0.6, 0],
            [-1, 0],
          ],
        },
        gun,
      ),
      0.02,
    ),
    { name: "hold" },
  );
  const cowl = chamfered(
    carve(
      {
        front: [
          [0.86, 2.6],
          [1.7, 2.4],
          [1.72, 2.72],
          [1.2, 3.16],
          [0.9, 3.12],
        ],
        side: [
          [-1.4, 2.5],
          [0.7, 2.5],
          [0.86, 2.7],
          [-0.2, 3.16],
          [-1.4, 3.16],
        ],
      },
      coal,
    ),
    0.04,
  );
  b.armor("chest", sym(plated(cowl, 0.026)), { mat: coal, name: "cowl" });
}

function pack(b: Blueprint): void {
  const rear = chamfered(
    carve(
      {
        front: twin([
          [1, 2.9],
          [1.8, 2.3],
          [1.7, 0.9],
          [0.8, -0.2],
        ]),
        side: [
          [-0.6, 2.9],
          [-1.1, 2.8],
          [-1.5, 2],
          [-1.42, 0.6],
          [-0.9, -0.2],
          [-0.6, -0.2],
        ],
      },
      coal,
    ),
    0.06,
  );
  b.armor("chest", plated(rear, 0.03), { mat: coal, name: "after plates" });
  const chevron = (y: number, k: number, ink: number): Solid =>
    plated(
      mid(
        ink,
        [
          [0, y + 0.5, -2.02],
          [0, y - 0.42, -2.42],
          [0.62 * k, y + 0.62, -1.42],
          [0.66 * k, y + 0.1, -1.6],
          [0, y - 0.3, -1.5],
          [0, y + 0.5, -1.4],
        ],
        0.03,
      ),
      0.022,
    );
  b.armor(
    "chest",
    add(
      ...[2.5, 1.66, 0.86, 0.1].map((y, i) => chevron(y, 1 - i * 0.16, i ? keen : wine)),
      honed(
        [
          [0, 2.7, -2.36],
          [0, 3.9, -2.9],
          [0, 4.5, -3.7],
        ],
        [0, -0.1, 0.62],
        [0.1, 0, 0],
        wine,
      ),
    ),
    { mat: keen, name: "spine" },
  );
  b.frame("chest", paint(move(box(0.2, 1.5, 0.3, 0.05), 0, 1.3, -1.5), copper), {
    name: "keelson",
  });
  const down = unit([0.3, -1, -0.24]),
    up: V3 = [-down[0], -down[1], -down[2]],
    face = unit([0.62, 0, -0.78]),
    root: V3 = [1.5, 1.5, -2.36];
  const boat = (y: number, w: number, f: number, r: number): { at: number; p: V2[] } => ({
    at: y,
    p: [
      [0, f],
      [w * 0.7, f * 0.62],
      [w, 0],
      [w * 0.62, -r],
      [-w * 0.62, -r],
      [-w, 0],
      [-w * 0.7, f * 0.62],
    ],
  });
  const pod = chamfered(
    ribbed3(
      [
        boat(2.9, 0.14, 0.2, 0.2),
        boat(1.5, 0.66, 0.9, 0.5),
        boat(-0.9, 0.86, 1.12, 0.62),
        boat(-2, 0.72, 0.86, 0.6),
      ],
      "y",
      keen,
    ),
    0.05,
  );
  const [nose, shell, skirt] = steps(pod, 0.08, through([0, 1, 0.5], [0, 1.5, 0]), flat(-1.16));
  const bay = (s: Solid): Solid => along(s, up, face, root);
  const vane = plated(
    chamfered(
      hull(
        [
          [0, 1.4, 0.8],
          [0, -1.3, 1.1],
          [0, -3.9, 2.9],
          [0, -1.9, 2.5],
          [0, 1.1, 1.8],
        ].flatMap(([x, y, z]): V3[] => [
          [x! + 0.09, y!, z!],
          [x! - 0.09, y!, z!],
        ]),
        wine,
      ),
      0.03,
    ),
    0.02,
  );
  b.armor(
    "chest",
    sym(
      bay(
        add(
          plated(dye(nose!, all, wine), 0.03),
          plated(shell!, 0.034),
          plated(swollen(dye(skirt!, all, coal), -0.05), 0.03),
          core(pod, 0.16),
          vane,
        ),
      ),
    ),
    { mat: keen, name: "nacelle" },
  );
  b.frame("chest", sym(paint(move(cyl(0.34, -0.3, 0.7, "x", 0.04), 0.9, 1.6, -1.6), gun)), {
    name: "outrigger",
  });
  const at = (t: number): V3 => [
    root[0] + down[0] * t,
    root[1] + down[1] * t,
    root[2] + down[2] * t,
  ];
  burners(b, "chest", at(3.1), down, 0.8, "back", copper);
}

function helm(b: Blueprint): void {
  const k = 1.3;
  const big = (...list: readonly Solid[]): Solid => scale(add(...list), k);
  const skull = mid(
    gun,
    [
      [0.36, 0.86, -0.7],
      [0.36, 0.86, 0.3],
      [0.54, 0.3, -0.74],
      [0.54, 0.3, 0.4],
      [0.46, -0.24, -0.5],
      [0.46, -0.24, 0.4],
      [0.26, -0.5, -0.3],
      [0.26, -0.5, 0.36],
    ],
    0.03,
  );
  const socket = mid(
    dark,
    [
      [0, -0.02, 0.94],
      [0, 0.52, 0.92],
      [0.58, 0, 0.5],
      [0.58, 0.54, 0.48],
      [0.58, 0, 0.1],
      [0.58, 0.54, 0.1],
    ],
    0,
  );
  const lens = hull(
    [
      [0.13, 0.1, 0.84],
      [0.15, 0.2, 0.83],
      [0.54, 0.42, 0.55],
      [0.55, 0.25, 0.53],
    ].flatMap(([x, y, z]): V3[] => [
      [x! + 0.03, y!, z! + 0.04],
      [x! - 0.09, y!, z! - 0.12],
    ]),
    eye,
  );
  b.frame("head", big(plated(skull, 0.012), plated(socket, 0), sym(plated(lens, 0))), {
    h: 0.016,
    name: "visor",
  });
  const face = mid(
    keen,
    [
      [0, 0.06, 1.02],
      [0, -0.22, 1.12],
      [0, -0.6, 1.02],
      [0, -0.86, 0.8],
      [0.48, 0.1, 0.62],
      [0.46, -0.3, 0.6],
      [0.24, -0.76, 0.66],
      [0.48, 0.1, 0.3],
      [0.46, -0.3, 0.24],
      [0.2, -0.76, 0.36],
    ],
    0.016,
  );
  const [cheeks, chin] = steps(face, 0.05, through([0, 1, 0.5], [0, -0.42, 1.08]));
  b.armor("head", big(plated(cheeks!, 0.012), plated(dye(chin!, all, gun), 0.012)), {
    mat: keen,
    h: 0.016,
    name: "face",
  });
  const crown = chamfered(
    hull(
      [
        [0.02, 0.2, 1.14],
        [0.7, 0.5, 0.5],
        [0.74, 0.4, -0.24],
        [0.5, 0, -0.96],
        [0.02, 0, -1.06],
        [0.02, 0.58, 1.06],
        [0.02, 1.06, 0.36],
        [0.02, 1.12, -0.5],
        [0.02, 0.82, -1.34],
        [0.34, 1.02, -0.2],
        [0.62, 0.76, 0.24],
        [0.64, 0.76, -0.4],
        [0.3, 0.76, -1.16],
      ],
      wine,
    ),
    0.022,
  );
  const [brow, back] = cleave(crown, through([0, 0.35, -1], [0, 0.6, -0.42]), 0.045);
  const guard = chamfered(
    hull(
      [
        [0.6, 0.36, 0.42],
        [0.76, 0.34, -0.3],
        [0.76, -0.08, -0.42],
        [0.72, -0.14, 0.36],
        [0.5, -0.76, 0.62],
        [0.54, -0.6, 0.2],
        [0.56, 0.3, -0.3],
        [0.52, -0.1, 0.5],
        [0.44, -0.7, 0.52],
      ],
      wine,
    ),
    0.018,
  );
  b.armor(
    "head",
    sym(
      scale(add(plated(brow, 0.016), plated(dye(back, all, coal), 0.016), plated(guard, 0.014)), k),
    ),
    { mat: wine, h: 0.018, name: "casque" },
  );
  const sail = mid(
    wine,
    [
      [0, 0.8, 1.1],
      [0, 1.24, 0.68],
      [0, 2.02, -1.26],
      [0, 0.8, -1.2],
      [0.16, 0.9, 0.3],
      [0.14, 0.9, -0.9],
    ],
    0.014,
  );
  const fin = (ink: number, w: number, list: readonly V3[]): Solid =>
    plated(
      chamfered(
        hull(
          list.flatMap(([x, y, z], i): V3[] => {
            const t = i === list.length - 1 ? w * 0.3 : w;
            return [
              [x + t, y - t * 0.6, z],
              [x - t, y + t * 0.6, z],
            ];
          }),
          ink,
        ),
        0.012,
      ),
      0.012,
    );
  b.armor(
    "head",
    big(
      sym(
        add(
          fin(keen, 0.06, [
            [0.62, -0.02, 0.78],
            [0.78, 0.36, 0.3],
            [0.8, -0.3, 0.1],
            [1.02, 0.42, -0.7],
            [1.42, 0.62, -2.1],
          ]),
        ),
      ),
      plated(sail, 0.014),
      honed(
        [
          [0, -0.72, 1.06],
          [0, -0.16, 1.26],
          [0, 0.62, 1.3],
          [0, 1.3, 0.72],
          [0, 2.12, -1.3],
        ],
        [0, -0.26, -0.26],
        [0.1, 0, 0],
      ),
    ),
    { mat: keen, h: 0.016, name: "crest" },
  );
}

function shoulders(b: Blueprint): void {
  const cap = chamfered(
    carve(
      {
        front: [
          [-0.4, 0.3],
          [-0.2, 1],
          [0.7, 1.3],
          [1.66, 0.74],
          [1.7, -0.1],
          [1.2, -0.2],
          [0, 0.04],
        ],
        side: [
          [-0.72, 1.3],
          [0.4, 1.3],
          [1.16, 0.62],
          [1.2, -0.02],
          [1, -0.2],
          [-1, -0.2],
          [-1.16, 0.3],
        ],
        top: [
          [-0.4, 0.7],
          [0.3, 1.2],
          [1, 1.02],
          [1.7, 0.2],
          [1.7, -0.3],
          [0.9, -1.12],
          [0.3, -1.16],
          [-0.4, -0.7],
        ],
      },
      wine,
    ),
    0.05,
  );
  const [outer, inner] = steps(cap, 0.055, through([1, -0.3, 0], [0.16, 0.9, 0]));
  b.armor(
    "pauldron",
    add(plated(outer!, 0.034), plated(dye(inner!, all, coal), 0.03), core(cap, 0.1)),
    { mat: wine, name: "cap" },
  );
  const wing = chamfered(
    hull(
      [
        [0.9, 1.5, 0.9],
        [0.9, 1.5, -0.8],
        [1.9, 0.9, 0.5],
        [1.9, 0.9, -0.7],
        [2.06, -0.5, 0.3],
        [2.06, -0.5, -0.6],
        [1.5, -2.5, -0.5],
        [1.5, -0.4, 0.96],
        [1.5, -0.4, -1],
        [1.3, 0.3, 1.02],
        [1.3, 0.3, -0.98],
      ],
      keen,
    ),
    0.05,
  );
  const [crest, blade] = steps(wing, 0.06, flat(0.34, -0.2, 1.4));
  b.armor(
    "pauldronR",
    flip(add(plated(crest!, 0.03), plated(dye(blade!, all, wine), 0.032), core(wing, 0.1))),
    {
      mat: keen,
      name: "right wing",
      marks: [{ ...opposite(tag(blade!, [1, 0, 0.3], "num/w/02", 0.7)), up: [0, 1, 0] }],
    },
  );
  b.frame("pauldron", paint(move(cyl(0.42, -0.3, 1.1, "x", 0.04), 0, -0.2, 0), frame), {
    name: "trunnion",
  });
}

function prow(b: Blueprint): void {
  const body = chamfered(
    carve(
      {
        front: [
          [0.62, 2.5],
          [1.5, 3.9],
          [2.2, 1.05],
          [2.05, -1.6],
          [0.8, -4.3],
          [0.62, -4.2],
        ],
        side: twin([
          [0.3, 4.1],
          [1.3, 3.1],
          [1.95, 1.3],
          [1.95, -0.7],
          [0.3, -4.5],
        ]),
        top: [
          [0.62, 1.95],
          [1.1, 1.75],
          [2.24, 0.26],
          [2.24, -0.26],
          [1.1, -1.75],
          [0.62, -1.95],
        ],
      },
      wine,
      [1.2, 0, 0],
    ),
    0.06,
  );
  const [top, middle, low] = steps(body, 0.07, flat(1.9, 0.5, 2.2), flat(-1.5, 0.5, 2.1));
  b.armor(
    "bow",
    add(
      plated(dye(top!, all, keen), 0.034),
      plated(swollen(middle!, -0.05), 0.036),
      plated(swollen(dye(low!, all, coal), -0.09), 0.034),
      core(body, 0.14),
    ),
    {
      mat: wine,
      name: "prow",
      marks: [
        tag(middle!, [0.8, 0, 0.6], "num/w/02", 1.7),
        tag(middle!, [0.8, 0, -0.6], "num/w/02", 1.7),
      ],
    },
  );
  b.armor(
    "bow",
    honed(
      [
        [2.08, 4.16, 0],
        [2.68, 1.06, 0],
        [2.52, -1.64, 0],
        [1.2, -4.5, 0],
      ],
      [-0.7, 0, 0],
      [0, 0, 0.5],
    ),
    { mat: keen, name: "cutting edge" },
  );
  b.frame(
    "bow",
    add(
      ...[0.9, -0.9].map((z) => paint(move(cyl(0.16, -0.5, 0.8, "x", 0.02), 0, 0.5, z), steel)),
      paint(move(box(0.12, 0.7, 1.2, 0.05), 0.56, 0.3, 0), frame),
    ),
    { name: "bracket" },
  );
}

function arm(b: Blueprint): void {
  const upper = chamfered(
    carve(
      {
        front: [
          [-0.34, -0.5],
          [0.42, -0.5],
          [0.48, -0.9],
          [0.4, -1.56],
          [-0.3, -1.56],
          [-0.4, -0.9],
        ],
        side: [
          [-0.42, -0.5],
          [0.42, -0.5],
          [0.52, -0.9],
          [0.4, -1.56],
          [-0.4, -1.56],
          [-0.52, -0.9],
        ],
      },
      coal,
    ),
    0.05,
  );
  upperArm(b, upper, coal, 0.09);
  const fore = chamfered(
    carve(
      {
        front: [
          [-0.42, -0.24],
          [0.5, -0.24],
          [0.74, -0.7],
          [0.56, -1.92],
          [-0.36, -1.92],
          [-0.52, -0.9],
        ],
        side: [
          [-0.6, -0.2],
          [0.36, -0.34],
          [0.62, -0.8],
          [0.46, -1.92],
          [-0.46, -1.92],
          [-0.7, -0.8],
        ],
        top: [
          [-0.52, 0.4],
          [0.06, 0.64],
          [0.76, 0.16],
          [0.76, -0.16],
          [0.06, -0.72],
          [-0.52, -0.44],
        ],
      },
      keen,
    ),
    0.045,
  );
  const [outer, inner] = steps(fore, 0.05, through([1, 0, 0], [0.02, 0, 0])),
    [cuff, bracer] = steps(outer!, 0.05, flat(-0.82, -0.3));
  b.armor(
    "elbow",
    add(
      plated(dye(cuff!, all, gun), 0.026),
      plated(bracer!, 0.03),
      plated(dye(inner!, all, coal), 0.026),
      core(fore, 0.09),
      honed(
        [
          [0.62, 0.5, 0],
          [1.08, -0.6, 0],
          [0.82, -2.16, 0],
        ],
        [-0.38, 0, 0],
        [0, 0, 0.22],
        wine,
      ),
    ),
    { mat: keen, name: "forearm" },
  );
  hand(b, { k: 1.043, back: coal, knuckle: steel });
  b.frame(
    "wrist",
    move(
      turn(
        add(
          paint(cyl(0.24, -0.04, 0.08, "y", 0.02), gun),
          paint(cyl(0.16, 0, 0.1, "y", 0.01), eye),
        ),
        0,
        0,
        Math.PI / 2,
      ),
      -0.24,
      -0.56,
      0,
    ),
    { h: 0.018, name: "palm gun" },
  );
  b.muzzles.palm = { bone: "wristL", at: [-0.624, -0.624, 0] };
  b.muzzles.palmR = { bone: "wristR", at: [0.624, -0.624, 0] };
}

function thigh(b: Blueprint): void {
  const blank = chamfered(
    carve(
      {
        top: [
          [-0.66, 0.36],
          [-0.4, 0.74],
          [0.12, 0.94],
          [0.66, 0.7],
          [0.92, 0],
          [0.6, -0.8],
          [-0.5, -0.8],
          [-0.7, -0.3],
        ],
        side: [
          [-0.55, -0.34],
          [0.56, -0.34],
          [0.94, -1],
          [0.84, -2.7],
          [0.5, -3.7],
          [-0.5, -3.7],
          [-0.8, -2.6],
          [-0.8, -1],
        ],
        front: [
          [-0.5, -0.34],
          [0.56, -0.34],
          [0.92, -1.1],
          [0.8, -2.7],
          [0.5, -3.7],
          [-0.46, -3.7],
          [-0.66, -2.6],
          [-0.68, -1],
        ],
      },
      keen,
    ),
    0.05,
  );
  const [outer, inner] = steps(blank, 0.05, through([1, 0, 0.2], [0.02, 0, 0.6])),
    [plate, hem] = steps(outer!, 0.05, flat(-2.5, 0.5));
  b.armor("hip", add(plated(plate!, 0.034), plated(dye(hem!, all, coal), 0.03), core(blank, 0.1)), {
    mat: keen,
    name: "cuisse",
  });
  b.armor("hip", plated(dye(inner!, all, coal), 0.03), { mat: coal, name: "inner thigh" });
}

const KEELED: readonly V2[] = [
  [0, 1.26],
  [0.84, 0.44],
  [0.94, -0.4],
  [0.6, -1],
  [-0.6, -1],
  [-0.94, -0.4],
  [-0.84, 0.44],
];

function shin(b: Blueprint): void {
  const shield = chamfered(
    carve(
      {
        front: [
          [-0.26, 0.9],
          [0.32, 0.9],
          [0.68, -0.1],
          [0.86, -1],
          [0.74, -2.2],
          [0.44, -3.36],
          [-0.34, -3.36],
          [-0.56, -2.2],
          [-0.62, -0.9],
          [-0.5, -0.1],
        ],
        side: [
          [-0.1, 0.9],
          [0.42, 0.9],
          [1.1, -0.1],
          [1.1, -0.5],
          [0.92, -1.7],
          [0.42, -3.36],
          [-0.1, -3.36],
        ],
        top: [
          [-0.62, -0.1],
          [-0.62, 0.3],
          [-0.2, 1.14],
          [0.26, 1.14],
          [0.86, 0.22],
          [0.86, -0.1],
        ],
      },
      wine,
    ),
    0.05,
  );
  const [cap, plate] = steps(shave(shield, [0, -1, 0, 2.1]), 0.055, flat(-0.42, -0.4)),
    crest = shave(cap!, [0, 0, -1, -0.34]),
    face = shave(plate!, [0, 0, -1, -0.04]);
  b.armor("knee", add(plated(crest, 0.03), plated(face, 0.032), core(crest, 0.08)), {
    mat: wine,
    name: "greave",
  });
  const bell = ribbed3(
    [
      { at: -1.9, k: 1.02, x: 0.06 },
      { at: -3.7, k: 1.56, x: 0.34 },
    ].map(({ at, k, x }) => ({ at, p: KEELED.map(([u, v]): V2 => [u * k + x, v * k]) })),
    "y",
    wine,
  );
  flaredHem(b, bell, { arch: [0.2, -2.76, 0, 0.76], foot: -3.7, band: 0.5, inks: [keen, coal] });
  b.armor(
    "knee",
    honed(
      [
        [0.02, 1.16, 0.62],
        [0.02, -0.24, 1.5],
        [0.06, -1.86, 1.46],
        [0.2, -2.84, 1.9],
      ],
      [0, 0, -0.44],
      [0.24, 0, 0],
    ),
    { mat: keen, name: "shin edge" },
  );
  const calf = chamfered(
    carve(
      {
        top: [
          [-0.6, 0],
          [0.82, 0],
          [0.8, -0.4],
          [0.44, -0.94],
          [-0.36, -0.94],
          [-0.6, -0.5],
        ],
        side: [
          [-0.6, -0.5],
          [0, -0.7],
          [0, -3.3],
          [-0.36, -3.36],
          [-0.84, -2.2],
          [-0.96, -1.2],
        ],
        front: [
          [-0.5, -0.5],
          [0.6, -0.5],
          [0.82, -1.1],
          [0.72, -2.2],
          [0.42, -3.36],
          [-0.34, -3.36],
          [-0.54, -2.2],
          [-0.6, -0.9],
        ],
      },
      coal,
    ),
    0.05,
  );
  calfPlates(b, calf, coal, 0.03);
  const pod = chamfered(
    carve(
      {
        front: twin([
          [0.3, -1.3],
          [0.42, -1.8],
          [0.36, -2.8],
        ]),
        side: [
          [-0.5, -1.3],
          [-0.86, -1.3],
          [-1.3, -1.9],
          [-1.34, -2.6],
          [-1.16, -2.9],
          [-0.5, -2.7],
        ],
      },
      wine,
    ),
    0.04,
  );
  b.armor("knee", plated(pod, 0.026), {
    mat: wine,
    name: "calf jet",
  });
  burner(b, "knee", [0.042, -3.213, -1.124], [0, -0.88, -0.48], 0.36, "leg", copper);
}

function foot(b: Blueprint): void {
  const body = chamfered(
    carve(
      {
        top: [
          [-0.5, 0.86],
          [0.5, 0.86],
          [0.66, 0.2],
          [0.54, -0.5],
          [0.16, -1.6],
          [-0.16, -1.6],
          [-0.54, -0.5],
          [-0.66, 0.2],
        ],
        side: [
          [-1.62, -0.96],
          [-1.2, -0.52],
          [-0.36, 0.22],
          [0.3, 0.3],
          [0.88, -0.2],
          [0.88, -1.16],
          [-1.3, -1.16],
          [-1.62, -1.08],
        ],
        front: twin([
          [0.3, 0.32],
          [0.66, -0.6],
          [0.66, -0.9],
          [0.54, -1.16],
        ]),
      },
      coal,
    ),
    0.045,
  );
  const [rest, instep] = cleave(body, through([0, 0.62, 0.78], [0, -0.1, 0.42]), 0.05),
    [midships, spur] = steps(rest, 0.08, through([0, 0.5, 0.87], [0, -0.7, -0.46]));
  b.armor(
    "ankle",
    add(
      plated(dye(instep, all, wine), 0.026),
      plated(midships!, 0.028),
      plated(spur!, 0.028),
      core(body, 0.1),
    ),
    { mat: coal, name: "midships" },
  );
  const toe = chamfered(
    carve(
      {
        top: twin([
          [0.16, 2],
          [0.62, 1.1],
          [0.84, 0.06],
          [0.84, -0.06],
        ]),
        side: [
          [-0.06, 0.42],
          [0.3, 0.32],
          [1.86, -0.2],
          [2, -0.36],
          [1.88, -0.487],
          [-0.06, -0.487],
        ],
        front: twin([
          [0.24, 0.42],
          [0.84, -0.2],
          [0.84, -0.38],
          [0.72, -0.487],
        ]),
      },
      coal,
    ),
    0.04,
  );
  b.armor(
    "toe",
    add(
      ...[1, -1].map((k) => plated(shave(toe, [-k, 0, 0, -0.12]), 0.028)),
      core(toe, 0.1),
      honed(
        [
          [0, 0.72, 0.06],
          [0, 0.48, 0.96],
          [0, -0.3, 2.4],
        ],
        [0, -0.38, -0.18],
        [0.3, 0, 0],
      ),
    ),
    { mat: coal, name: "ram" },
  );
}

export function sword(b: Blueprint, away = 0): void {
  const body = chamfered(
    carve(
      {
        side: [
          [1.35, -0.78],
          [4.1, -1.06],
          [6.7, -1.13],
          [9, -0.87],
          [10.3, 0.4],
          [10, 0.72],
          [2, 0.98],
          [1.35, 0.8],
        ],
        front: twin([
          [0.08, 1],
          [0.3, 0.7],
          [0.32, -0.3],
          [0.14, -1.2],
        ]),
      },
      coal,
    ),
    0.03,
  );
  const [spine, slab] = steps(body, 0.05, through([0, 1, 0.03], [0, 0.3, 1.3])),
    blocks = steps(
      slab!,
      0.05,
      through([0, 0.5, 1], [0, 0, 7.2]),
      through([0, 0.5, 1], [0, 0, 4.2]),
    );
  b.armor(
    "blade",
    move(
      add(
        plated(dye(spine!, all, coal), 0.024),
        ...blocks.map((q) => plated(dye(q, all, keen), 0.026)),
        plated(dye(swollen(body, -0.07), all, copper), 0),
        honed(
          [
            [0, -1.3, 1.6],
            [0, -1.66, 4.2],
            [0, -1.78, 6.8],
            [0, -1.5, 9.1],
            [0, 0.55, 10.95],
          ],
          [0, 0.66, -0.14],
          [0.2, 0, 0],
        ),
      ),
      0,
      0,
      away,
    ),
    {
      mat: keen,
      name: "keel blade",
      marks: away
        ? []
        : [
            tag(blocks[2]!, [1, 0, 0], "num/k/02", 0.8),
            tag(blocks[2]!, [-1, 0, 0], "num/k/02", 0.8),
          ],
    },
  );
  const guard = chamfered(
    carve(
      {
        side: [
          [0.56, -0.6],
          [0.96, -1.24],
          [1.38, -0.9],
          [1.38, 0.9],
          [0.96, 1.24],
          [0.56, 0.6],
        ],
        front: twin([
          [0.12, 1.24],
          [0.4, 0.5],
          [0.4, -0.6],
          [0.12, -1.24],
        ]),
      },
      wine,
    ),
    0.035,
  );
  b.armor("blade", move(plated(guard, 0.028), 0, 0, away), { mat: wine, name: "guard" });
  b.frame(
    "blade",
    move(
      add(
        turnZ(
          plated(
            rod(
              [
                [-1.8, 0.17],
                [0.6, 0.18],
              ],
              dark,
            ),
            0.02,
          ),
        ),
        ...[-1.5, -0.9, -0.3, 0.3].map((z) =>
          turnZ(
            plated(
              rod(
                [
                  [z - 0.05, 0.21],
                  [z + 0.05, 0.21],
                ],
                gun,
              ),
              0.01,
            ),
          ),
        ),
        turnZ(
          plated(
            chamfered(
              rod(
                [
                  [-2.1, 0.12],
                  [-1.96, 0.27],
                  [-1.76, 0.27],
                ],
                keen,
              ),
              0.02,
            ),
            0.012,
          ),
        ),
      ),
      0,
      0,
      away,
    ),
    { h: 0.02, name: "grip" },
  );
  b.muzzles.blade = { bone: "blade", at: [0, -0.333, 10.82] };
  b.muzzles.bladeRoot = { bone: "blade", at: [0, -0.333, 1.665] };
}

export function ramShot(b: Blueprint): void {
  b.frame(
    "shell",
    turnZ(
      add(
        plated(
          chamfered(
            rod(
              [
                [-1.05, 0.34],
                [-0.9, 0.46],
                [0.5, 0.46],
                [0.62, 0.36],
              ],
              coal,
            ),
            0.03,
          ),
          0.02,
        ),
        plated(
          rod(
            [
              [-0.5, 0.49],
              [-0.3, 0.49],
            ],
            copper,
          ),
          0.01,
        ),
        tracer(0.13, -1.1),
        ...[0, Math.PI / 2].map((a) =>
          turn(
            honed(
              [
                [0.42, 0.5, 0],
                [0, 1.8, 0],
                [-0.42, 0.5, 0],
              ],
              [0, -0.1, 0],
              [0, 0, 0.24],
            ),
            0,
            a,
            0,
          ),
        ),
        plated(
          rod(
            [
              [0.5, 0.4],
              [1.3, 0.12],
            ],
            keen,
          ),
          0.01,
        ),
      ),
    ),
    { h: 0.03, name: "ram shot" },
  );
}

export function dragAnchor(b: Blueprint): void {
  const shank = chamfered(
    carve(
      {
        front: twin([
          [0.14, 1.5],
          [0.24, 1.1],
          [0.16, -1.8],
        ]),
        side: twin([
          [0.12, 1.5],
          [0.18, 1.1],
          [0.12, -1.8],
        ]),
      },
      wine,
    ),
    0.03,
  );
  const crown = chamfered(
    carve(
      {
        front: twin([
          [0.1, 1.9],
          [0.62, 1.42],
          [0.56, 1],
          [0.2, 0.86],
        ]),
        side: twin([
          [0.1, 1.9],
          [0.26, 1.42],
          [0.24, 0.86],
        ]),
      },
      coal,
    ),
    0.03,
  );
  b.frame(
    "hook",
    turnZ(
      add(
        plated(shank, 0.02),
        plated(crown, 0.02),
        sym(
          honed(
            [
              [0, 2.06, 0],
              [1.02, 1.36, 0],
              [1.42, 0.2, 0],
              [1.2, -0.5, 0],
            ],
            [-0.24, -0.34, 0],
            [0, 0, 0.18],
          ),
        ),
        plated(
          chamfered(
            carve(
              {
                front: twin([
                  [0.2, -1.2],
                  [0.2, -1.5],
                ]),
                side: twin([
                  [0.9, -1.24],
                  [0.9, -1.46],
                ]),
              },
              coal,
            ),
            0.03,
          ),
          0.02,
        ),
        paint(move(cyl(0.2, -0.08, 0.08, "z", 0.02), 0, -2, 0), steel),
      ),
    ),
    { h: 0.03, name: "drag anchor" },
  );
}
