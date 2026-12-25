import {
  all,
  burner,
  burners,
  core,
  facing,
  flat,
  lit,
  nuts,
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
  dent,
  dye,
  hull,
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
import { HARD, M, hand } from "#/forge/kit.ts";
import { calfPlates, flaredHem, upperArm } from "#/forge/limbs.ts";
import { add, box, cyl, flip, move, paint, sym, turn, type Solid } from "#/forge/sdf.ts";
import { abdomen, hinge, skeleton } from "#/forge/skeleton.ts";
import { turnZ } from "#/forge/turnery.ts";
import { sub, unit, type V2, type V3 } from "#/vec.ts";

const { main: wine, second: coal, accent: copper, eye, frame, steel, gun, dark, extra: keen } = M;

export const CUTWATER = {
  ...HARD,
  [wine]: { color: 0x932d86, rough: 0.42, metal: 0 },
  [coal]: { color: 0x25262b, rough: 0.55, metal: 0.08 },
  [copper]: { color: 0xd98a4e, rough: 0.36, metal: 0.5 },
  [eye]: { color: 0xff7a30, rough: 0.2, metal: 0, glow: 0.65 },
  [keen]: { color: 0xdfe4ea, rough: 0.3, metal: 0.3, glow: 0.07 },
};

export default function cutwater(): Blueprint {
  const b = new Blueprint("cutwater", 16.4, CUTWATER);
  b.joint("pelvis", "root", [0, 9.92, 0]);
  b.joint("waist", "pelvis", [0, 0.666, 0]);
  b.joint("chest", "waist", [0, 0.833, 0.042]);
  b.joint("neck", "chest", [0, 3.081, 0.833]);
  b.joint("head", "neck", [0, 0.516, 0.458]);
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
  stacks(b);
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
      plated(facing(upper!, [0.2, 0, 1], 0.08, 0.04, 0.8, 0.12), 0.028),
      plated(dye(lower!, all, coal), 0.028),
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
    add(
      plated(facing(hip!, [1, 0, 0], 0.1, 0.045, 0.75, 0.2), 0.03),
      plated(facing(dye(tail!, all, coal), [1, 0, 0], 0.1, 0.045, 0.75, 0.2), 0.03),
      core(side, 0.09),
    ),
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
    add(
      plated(facing(root!, [0, 0.3, -1], 0.1, 0.045, 0.8, 0.3), 0.03),
      plated(facing(vane!, [0, -0.2, -1], 0.12, 0.045, 0.8, 0.3), 0.03),
      core(stern, 0.09),
    ),
    { mat: coal, name: "stern", marks: [tag(root!, [0, 0.3, -1], "text/w/CUTWATER", 0.8)] },
  );
  hinge(b, "skirtB", 0.44, 0.06, 0.1);
}

function chest(b: Blueprint): void {
  const half = chamfered(
    carve(
      {
        side: [
          [-0.7, 2.95],
          [0.96, 2.95],
          [2.06, 1.74],
          [2.06, 1.42],
          [0.8, -0.2],
          [-0.7, -0.2],
        ],
        top: [
          [0.02, 2.06],
          [0.2, 2.06],
          [1.34, 1.3],
          [2.02, 0.4],
          [2.02, -0.7],
          [0.02, -0.7],
        ],
        front: [
          [0.02, 2.95],
          [1.2, 2.95],
          [2.02, 2.1],
          [2, 1.3],
          [0.96, -0.2],
          [0.02, -0.2],
        ],
      },
      wine,
      [1, 0, 0],
    ),
    0.05,
  );
  const [yoke, strake, bilge] = steps(half, 0.055, flat(1.62, -0.34), flat(0.58, -0.34));
  b.armor(
    "chest",
    sym(
      add(
        plated(
          facing(
            facing(yoke!, [0.4, 0.8, 0.4], 0.12, 0.05, 0.8, 0.3),
            [0.5, 0, 0.8],
            0.1,
            0.045,
            0.85,
            0.3,
          ),
          0.032,
        ),
        plated(facing(swollen(strake!, -0.05), [0.5, -0.5, 0.7], 0.09, 0.045, 0.75, 0.2), 0.03),
        plated(swollen(dye(bilge!, all, coal), -0.09), 0.03),
        core(half, 0.14),
      ),
    ),
    { mat: wine, name: "bow plates" },
  );
  b.armor(
    "chest",
    honed(
      [
        [0, 3.02, 1.3],
        [0, 1.6, 2.5],
        [0, -0.34, 1.12],
      ],
      [0, 0, -0.5],
      [0.24, 0, 0],
    ),
    { mat: keen, name: "stem" },
  );
  b.frame(
    "chest",
    plated(
      carve(
        {
          front: twin([
            [1.3, 2.7],
            [1.8, 1.9],
            [1.7, 0.9],
            [0.8, 0],
          ]),
          side: [
            [-1, 2.7],
            [0.6, 2.7],
            [1.5, 1.5],
            [0.7, 0],
            [-1, 0],
          ],
        },
        gun,
      ),
      0.02,
    ),
    { name: "hold" },
  );
  const scoop = chamfered(
    carve(
      {
        front: [
          [0.62, 2.7],
          [1.3, 2.7],
          [1.44, 3.1],
          [1.16, 3.46],
          [0.84, 3.46],
        ],
        side: [
          [-1, 2.7],
          [0.98, 2.7],
          [0.74, 3.46],
          [-0.6, 3.46],
          [-1.3, 3],
        ],
      },
      wine,
    ),
    0.04,
  );
  const [lid, duct] = steps(scoop, 0.045, flat(3.16));
  b.armor(
    "chest",
    sym(
      add(
        plated(lid!, 0.024),
        plated(dye(duct!, all, coal), 0.024),
        vent([0.24, 0.13, 3, frame], duct!, [0, 0.3, 1], 0, 0),
        core(scoop, 0.07),
      ),
    ),
    { mat: wine, name: "scoop" },
  );
}

function stacks(b: Blueprint): void {
  const rear = chamfered(
    carve(
      {
        front: twin([
          [0.9, 3],
          [1.72, 2.3],
          [1.72, 0.7],
          [0.9, -0.2],
        ]),
        side: [
          [-0.6, 3],
          [-1.2, 2.9],
          [-1.6, 2],
          [-1.56, 0.4],
          [-0.96, -0.2],
          [-0.6, -0.2],
        ],
      },
      coal,
    ),
    0.06,
  );
  b.armor("chest", plated(rear, 0.03), { mat: coal, name: "after plates" });
  const keel = chamfered(
    carve(
      {
        front: twin([
          [0.3, 3.2],
          [0.46, 2.6],
          [0.46, 0.9],
          [0.26, 0],
        ]),
        side: [
          [-1, 3.2],
          [-1.5, 3.1],
          [-2.06, 2.2],
          [-2, 0.7],
          [-1.4, 0],
          [-1, 0],
        ],
      },
      wine,
    ),
    0.045,
  );
  const [top, low] = steps(keel, 0.055, flat(1.5));
  b.armor(
    "chest",
    add(
      plated(facing(top!, [0, 0.4, -1], 0.09, 0.045, 0.8, 0.2), 0.026),
      plated(dye(low!, all, coal), 0.026),
      core(keel, 0.09),
      vent([0.2, 0.3, 5, frame], low!, [0, 0, -1], 0, 0),
    ),
    { mat: wine, name: "spine", marks: [tag(top!, [0, 0.5, -0.86], "num/w/02", 0.44)] },
  );
  const rib = (y: number, x: number, z: number, k: number): { at: number; p: V2[] } => ({
    at: y,
    p: (
      [
        [-0.44, 0.5],
        [0.44, 0.5],
        [0.56, 0.1],
        [0.26, -0.5],
        [-0.26, -0.5],
        [-0.56, 0.1],
      ] as V2[]
    ).map(([u, v]): V2 => [x + u * k, z + v * k]),
  });
  const mouth: V3 = [0.2, 0.78, -0.6],
    stack = chamfered(
      shave(
        ribbed3([rib(-0.62, 1.08, -1.94, 0.92), rib(4.4, 1.74, -2.98, 1.02)], "y", coal),
        through(mouth, [1.62, 3.3, -2.8]),
      ),
      0.05,
    );
  const [cap, barrel, base] = steps(stack, 0.07, flat(2.5, 0, 0), flat(0.7, 0, 0));
  b.armor(
    "chest",
    sym(
      add(
        plated(
          dent(dye(cap!, all, wine), toward(mouth, 0.98, 0.3), { w: 0.12, deep: 0.26, ink: dark }),
          0.03,
        ),
        lit([0.06, 0.24], cap!, mouth, 0, 0, -0.24),
        plated(
          facing(
            facing(barrel!, [1, 0, 0.3], 0.1, 0.045, 0.8, 0.2),
            [1, 0, -0.8],
            0.1,
            0.045,
            0.8,
            0.2,
          ),
          0.03,
        ),
        plated(base!, 0.03),
        core(stack, 0.12),
        honed(
          [
            [1.04, -0.36, -2.76],
            [1.24, 1.2, -3.1],
            [1.48, 2.9, -3.46],
          ],
          [0, 0, 0.42],
          [0.2, 0, 0],
        ),
      ),
    ),
    { mat: coal, name: "stack" },
  );
  burners(b, "chest", [1.082, -0.916, -2.081], [0, -0.96, -0.28], 0.458, "back");
}

function helm(b: Blueprint): void {
  const half = chamfered(
    carve(
      {
        side: [
          [-0.86, 0.96],
          [0, 1.16],
          [0.78, 0.68],
          [0.96, 0.16],
          [0.74, -0.5],
          [-0.3, -0.56],
          [-0.88, -0.1],
        ],
        front: [
          [0.02, 1.16],
          [0.3, 1.1],
          [0.6, 0.7],
          [0.64, 0.2],
          [0.46, -0.4],
          [0.2, -0.56],
          [0.02, -0.56],
        ],
        top: [
          [0.02, 1],
          [0.1, 1],
          [0.5, 0.5],
          [0.66, -0.1],
          [0.46, -0.9],
          [0.02, -0.9],
        ],
      },
      wine,
      [0.3, 0.2, 0],
    ),
    0.025,
  );
  const brow = through([-0.42, 1, -0.1], [0, 0.24, 0.9]),
    [mask, crown] = cleave(half, brow, 0.13);
  const [cheek, jaw] = steps(mask, 0.035, through([1, 0, -0.4], [0.3, 0, 0.6])),
    inner = swollen(half, -0.06);
  const l = Math.hypot(0.42, 1, 0.1),
    band = shave(
      shave(
        shave(shave(inner, [-0.42 / l, 1 / l, -0.1 / l, brow[3] / l + 0.07]), [
          0.42 / l,
          -1 / l,
          0.1 / l,
          0.07 - brow[3] / l,
        ]),
        [0, 0, -1, -0.3],
      ),
      [1, 0, 0, 0.46],
    );
  b.frame(
    "head",
    sym(add(plated(dye(band, all, eye), 0), plated(dye(swollen(half, -0.1), all, gun), 0))),
    { h: 0.016, name: "visor" },
  );
  b.armor(
    "head",
    sym(
      add(
        plated(facing(crown, [0.6, 0.7, 0], 0.07, 0.035, 0.8, 0.16), 0.018),
        plated(dye(cheek!, all, coal), 0.018),
        plated(dye(jaw!, all, gun), 0.016),
      ),
    ),
    { mat: wine, h: 0.018, name: "casque" },
  );
  b.armor(
    "head",
    honed(
      [
        [0, -0.06, 1.12],
        [0, 0.6, 1.08],
        [0, 1.28, 0.36],
        [0, 1.62, -1],
      ],
      [0, -0.24, -0.26],
      [0.1, 0, 0],
    ),
    { mat: keen, h: 0.016, name: "crest" },
  );
}

function shoulders(b: Blueprint): void {
  const cap = chamfered(
    carve(
      {
        front: [
          [-0.36, 0.2],
          [-0.12, 0.86],
          [0.7, 1.08],
          [1.42, 0.62],
          [1.62, 0.02],
          [1.2, -0.06],
          [0, 0.04],
        ],
        side: twin([
          [0.4, 1.1],
          [0.98, 0.5],
          [1.02, -0.06],
        ]),
        top: [
          [-0.36, 0.7],
          [0.3, 1.02],
          [0.9, 0.98],
          [1.66, 0.22],
          [1.66, -0.22],
          [0.9, -0.98],
          [0.3, -1.02],
          [-0.36, -0.7],
        ],
      },
      wine,
    ),
    0.05,
  );
  const [outer, inner] = steps(cap, 0.055, through([1, -0.3, 0], [0.42, 0.9, 0]));
  b.armor(
    "pauldron",
    add(
      plated(facing(outer!, [0.5, 0.8, 0], 0.1, 0.045, 0.8, 0.2), 0.03),
      plated(dye(inner!, all, coal), 0.03),
      core(cap, 0.1),
    ),
    { mat: wine, name: "cap" },
  );
  const drop = chamfered(
    carve(
      {
        front: [
          [1.02, -0.14],
          [1.66, -0.14],
          [1.6, -0.8],
          [1.26, -1.76],
          [1.06, -1.76],
        ],
        side: twin([
          [0.94, -0.14],
          [0.86, -0.7],
          [0.2, -1.76],
        ]),
        top: [
          [1, 0.96],
          [1.12, 0.9],
          [1.7, 0.2],
          [1.7, -0.2],
          [1.12, -0.9],
          [1, -0.96],
        ],
      },
      wine,
    ),
    0.045,
  );
  const [skirt, hem] = steps(drop, 0.05, flat(-0.86, 0.3, 1.3)),
    number = tag(outer!, [0.4, 0.86, 0], "num/w/02", 0.56);
  b.armor(
    "pauldronR",
    flip(
      add(
        plated(skirt!, 0.028),
        plated(dye(hem!, all, coal), 0.028),
        core(drop, 0.09),
        honed(
          [
            [0.86, 1.3, 0],
            [1.9, 0.56, 0],
            [2.02, -0.5, 0],
            [1.36, -2.1, 0],
          ],
          [-0.4, -0.12, 0],
          [0, 0, 0.24],
        ),
      ),
    ),
    { mat: wine, name: "right wing", marks: [{ ...opposite(number), up: [0, 0, 1] }] },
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
  const [top, middle, low] = steps(body, 0.06, flat(1.5, 0.5, 2.2), flat(-1.1, 0.5, 2.1));
  const both = (c: Cage, w: number): Cage =>
    facing(facing(c, [0.8, 0, 0.6], w, 0.05, 0.86, 0.4), [0.8, 0, -0.6], w, 0.05, 0.86, 0.4);
  b.armor(
    "bow",
    add(
      plated(both(top!, 0.14), 0.034),
      plated(both(swollen(middle!, -0.05), 0.14), 0.034),
      plated(both(swollen(dye(low!, all, coal), -0.09), 0.14), 0.034),
      core(body, 0.14),
      nuts(top!, [0.8, 0, 0.6], 0.26, 0.055),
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
      [-0.56, 0, 0],
      [0, 0, 0.36],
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
      wine,
    ),
    0.045,
  );
  const [outer, inner] = steps(fore, 0.05, through([1, 0, 0], [0.02, 0, 0])),
    [cuff, bracer] = steps(outer!, 0.05, flat(-0.82, -0.3));
  b.armor(
    "elbow",
    add(
      plated(cuff!, 0.026),
      plated(
        facing(
          facing(bracer!, [0.6, 0, 0.8], 0.08, 0.04, 0.8, 0.16),
          [0.6, 0, -0.8],
          0.08,
          0.04,
          0.8,
          0.16,
        ),
        0.026,
      ),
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
      ),
    ),
    { mat: wine, name: "forearm" },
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
      wine,
    ),
    0.05,
  );
  const [outer, inner] = steps(blank, 0.05, through([1, 0, 0.2], [0.02, 0, 0.6])),
    [plate, hem] = steps(outer!, 0.05, flat(-2.5, 0.5));
  b.armor(
    "hip",
    add(
      plated(
        facing(
          facing(plate!, [0.5, 0, 1], 0.11, 0.05, 0.8, 0.3),
          [1, 0, -0.3],
          0.11,
          0.05,
          0.8,
          0.3,
        ),
        0.032,
      ),
      plated(dye(hem!, all, coal), 0.03),
      core(blank, 0.1),
    ),
    { mat: wine, name: "cuisse" },
  );
  b.armor(
    "hip",
    plated(
      facing(
        facing(dye(inner!, all, coal), [-0.5, 0, 1], 0.1, 0.045, 0.7, 0.3),
        [0, 0, -1],
        0.1,
        0.045,
        0.8,
        0.3,
      ),
      0.03,
    ),
    { mat: coal, name: "inner thigh" },
  );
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
  b.armor(
    "knee",
    add(
      plated(
        facing(
          facing(crest, [0.5, 0.4, 0.75], 0.07, 0.04, 0.8, 0.12),
          [-0.5, 0.4, 0.75],
          0.07,
          0.04,
          0.8,
          0.12,
        ),
        0.028,
      ),
      plated(
        facing(
          facing(face, [0.6, 0, 0.8], 0.1, 0.045, 0.85, 0.3),
          [-0.6, 0, 0.8],
          0.09,
          0.045,
          0.85,
          0.25,
        ),
        0.03,
      ),
      core(crest, 0.08),
    ),
    { mat: wine, name: "greave" },
  );
  const bell = ribbed3(
    [
      { at: -1.9, k: 1.02, x: 0.06 },
      { at: -3.7, k: 1.56, x: 0.34 },
    ].map(({ at, k, x }) => ({ at, p: KEELED.map(([u, v]): V2 => [u * k + x, v * k]) })),
    "y",
    wine,
  );
  flaredHem(b, bell, { arch: [0.2, -2.76, 0, 0.76], foot: -3.7, band: 0.4, inks: [wine, keen] });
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
  b.armor("knee", plated(facing(pod, [0, 0.1, -1], 0.08, 0.04, 0.8, 0.12), 0.024), {
    mat: wine,
    name: "calf jet",
  });
  burner(b, "knee", [0.042, -3.213, -1.124], [0, -0.88, -0.48], 0.283, "leg");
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
    [mid, spur] = steps(rest, 0.08, through([0, 0.5, 0.87], [0, -0.7, -0.46]));
  b.armor(
    "ankle",
    add(
      plated(dye(instep, all, wine), 0.026),
      plated(facing(mid!, [1, 0.2, 0], 0.08, 0.04, 0.7, 0.14), 0.028),
      plated(spur!, 0.028),
      core(body, 0.1),
    ),
    { mat: coal, name: "midships" },
  );
  const toe = chamfered(
    carve(
      {
        top: twin([
          [0.1, 1.72],
          [0.42, 0.9],
          [0.68, 0.06],
          [0.68, -0.06],
        ]),
        side: [
          [-0.06, 0.42],
          [0.3, 0.32],
          [1.6, -0.26],
          [1.72, -0.4],
          [1.6, -0.487],
          [-0.06, -0.487],
        ],
        front: twin([
          [0.2, 0.42],
          [0.68, -0.24],
          [0.68, -0.38],
          [0.58, -0.487],
        ]),
      },
      coal,
    ),
    0.04,
  );
  b.armor(
    "toe",
    add(
      ...[1, -1].map((k) =>
        plated(
          facing(shave(toe, [-k, 0, 0, -0.12]), [0.6 * k, 0.8, 0.2], 0.07, 0.035, 0.8, 0.12),
          0.026,
        ),
      ),
      core(toe, 0.1),
      honed(
        [
          [0, 0.66, 0.06],
          [0, 0.4, 0.86],
          [0, -0.32, 2.02],
        ],
        [0, -0.34, -0.16],
        [0.17, 0, 0],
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
  const cheeks = (c: Cage): Cage =>
    facing(facing(c, [1, 0, 0], 0.12, 0.05, 0.9, 0.3), [-1, 0, 0], 0.12, 0.05, 0.9, 0.3);
  b.armor(
    "blade",
    move(
      add(
        plated(dye(spine!, all, wine), 0.024),
        ...blocks.map((q) => plated(cheeks(q), 0.024)),
        core(body, 0.07),
        honed(
          [
            [0, -1.3, 1.6],
            [0, -1.55, 4.2],
            [0, -1.62, 6.8],
            [0, -1.36, 9.1],
            [0, 0.55, 10.95],
          ],
          [0, 0.6, -0.14],
          [0.2, 0, 0],
        ),
      ),
      0,
      0,
      away,
    ),
    {
      mat: coal,
      name: "keel blade",
      marks: away
        ? []
        : [
            tag(blocks[1]!, [1, 0, 0], "num/w/02", 0.5),
            tag(blocks[1]!, [-1, 0, 0], "num/w/02", 0.5),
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
  b.armor(
    "blade",
    move(plated(facing(facing(guard, [1, 0, 0], 0.09), [-1, 0, 0], 0.09), 0.024), 0, 0, away),
    { mat: wine, name: "guard" },
  );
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
