import {
  all,
  along,
  burner,
  burners,
  core,
  facing,
  flat,
  inlay,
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
  ribbed3,
  shave,
  swollen,
  tag,
  through,
  type Cage,
} from "#/forge/cage.ts";
import { tracer } from "#/forge/joinery.ts";
import { HARD, M, hand } from "#/forge/kit.ts";
import { add, cyl, paint, sym, type Solid } from "#/forge/sdf.ts";
import { abdomen, hinge, skeleton } from "#/forge/skeleton.ts";
import { turnZ } from "#/forge/turnery.ts";
import type { V3 } from "#/vec.ts";

const { main: ice, second: coal, accent: crimson, eye, steel, gun, dark, extra: keen } = M;

export const FID = {
  ...HARD,
  [ice]: { color: 0x8ac0e2, rough: 0.42, metal: 0.2 },
  [coal]: { color: 0x1f2229, rough: 0.54, metal: 0.08 },
  [crimson]: { color: 0xc81a34, rough: 0.36, metal: 0 },
  [eye]: { color: 0xff1a24, rough: 0.6, metal: 0, glow: 0.6 },
  [keen]: { color: 0xc6cad0, rough: 0.28, metal: 0.92 },
};

export default function fid(): Blueprint {
  const b = new Blueprint("fid", 18.8, FID);
  b.joint("pelvis", "root", [0, 10.682, 0]);
  b.joint("waist", "pelvis", [0, 0.708, 0]);
  b.joint("chest", "waist", [0, 0.943, 0]);
  b.joint("neck", "chest", [0, 2.217, 0.094]);
  b.joint("head", "neck", [0, 0.472, 0.113]);
  b.joint("tailA", "head", [0, 1.126, -0.69]);
  b.joint("tailB", "tailA", [0, -0.436, -1.816]);
  b.joint("tailC", "tailB", [0, -1.38, -1.09]);
  b.pair("pauldron", "chest", [1.368, 1.84, -0.047]);
  b.pair("shoulder", "chest", [2.028, 1.557, -0.047]);
  b.chain("shoulder", {
    elbow: [0.113, -2.547, 0],
    wrist: [0, -2.783, 0.019],
    fingers: [-0.052, -0.781, 0],
    tips: [0, -0.608, 0],
  });
  b.chain("pelvis", {
    hip: [0.962, -0.33, 0],
    knee: [0.047, -4.722, 0.094],
    ankle: [0.047, -4.168, -0.151],
    toe: [0, -0.943, 0.943],
  });
  b.pair("cuff", "hip", [0.047, -4.722, 0.094]);
  b.pair("skirtF", "pelvis", [0.566, 0.377, 0.755]);
  b.pair("skirtS", "pelvis", [1.132, 0.33, 0]);
  b.joint("skirtB", "pelvis", [0, 0.33, -0.708]);
  b.joint("blade", "wristR", [0.434, -0.538, 0]);
  b.lone = new Set(["tailA", "tailB", "tailC"]);
  skeleton(b, 0.8);
  hips(b);
  chest(b);
  quills(b);
  helm(b);
  braid(b);
  shoulders(b);
  arm(b);
  thigh(b);
  shin(b);
  foot(b);
  rapier(b);
  return b;
}

const spindle = (
  list: readonly (readonly [y: number, w: number])[],
  k: number,
  ink: number,
): Cage =>
  ribbed3(
    list.map(([at, w]) => ({
      at,
      p: [
        [0, w * k],
        [w, 0],
        [0, -w * k],
        [-w, 0],
      ],
    })),
    "y",
    ink,
  );
const threaded = (c: Cage, cut: Cut = [1, 0, 0, 0]): Solid =>
  add(...cleave(c, cut, 0.09).map((q) => plated(q, 0.02)), inlay(c, cut, crimson, 0.03, 0.05));

function hips(b: Blueprint): void {
  const block = chamfered(
    carve(
      {
        front: twin([
          [0.5, 0.42],
          [0.64, 0.1],
          [0.5, -0.5],
          [0.22, -0.95],
        ]),
        side: [
          [-0.5, 0.42],
          [0.5, 0.42],
          [0.64, 0.1],
          [0.5, -0.5],
          [0.24, -0.95],
          [-0.36, -0.95],
          [-0.62, -0.3],
        ],
      },
      coal,
    ),
    0.045,
  );
  b.armor(
    "pelvis",
    add(
      plated(block, 0.026),
      along(
        plated(
          spindle(
            [
              [-0.5, 0.06],
              [0.1, 0.3],
              [1.5, 0.02],
            ],
            0.6,
            ice,
          ),
          0.016,
        ),
        [0, -1, -0.16],
        [0, -0.16, 1],
        [0, 0.06, 0.66],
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
            [0.5, 0.86],
            [0.62, 0.4],
            [0.5, -0.06],
          ]),
          side: [
            [-0.4, 0.86],
            [0.42, 0.86],
            [0.62, 0.4],
            [0.5, -0.06],
            [-0.4, -0.06],
          ],
        },
        coal,
      ),
      0.045,
    ),
    coal,
  );
  b.armor(
    "skirtF",
    along(
      threaded(
        chamfered(
          spindle(
            [
              [-0.26, 0.1],
              [0.7, 0.46],
              [2.8, 0.03],
            ],
            0.42,
            ice,
          ),
          0.03,
        ),
      ),
      [0.1, -1, 0.02],
      [0, 0.02, 1],
      [0.04, 0, 0.1],
    ),
    { mat: ice, name: "front quill" },
  );
  hinge(b, "skirtF", 0.26, -0.06, 0.09);
  const side = chamfered(
      spindle(
        [
          [-0.5, 0.1],
          [0.9, 0.58],
          [4, 0.03],
        ],
        0.32,
        ice,
      ),
      0.035,
    ),
    [tip, root] = steps(side, 0.06, flat(1.9, 0.5));
  b.armor(
    "skirtS",
    along(
      add(
        plated(facing(root!, [0, 0, 1], 0.1, 0.04, 0.8, 0.2), 0.022),
        plated(dye(tip!, all, coal), 0.022),
        core(side, 0.07),
      ),
      [0.2, -0.78, -0.6],
      [1, 0.2, 0.08],
      [0.16, 0.04, 0.1],
    ),
    { mat: ice, name: "side quill" },
  );
  hinge(b, "skirtS", 0.16, 0, 0.1);
  const stern = chamfered(
    carve(
      {
        front: twin([
          [0.36, 0.2],
          [0.56, -0.2],
          [0.46, -1.1],
          [0.12, -1.7],
        ]),
        side: [
          [0.12, 0.2],
          [-0.1, 0.2],
          [-0.44, -0.5],
          [-0.4, -1],
          [-0.16, -1.7],
          [0.08, -1.7],
        ],
      },
      coal,
    ),
    0.04,
  );
  b.armor("skirtB", plated(facing(stern, [0, 0, -1], 0.09, 0.04, 0.8, 0.2), 0.024), {
    mat: coal,
    name: "stern",
    marks: [tag(stern, [0, 0.3, -1], "text/w/FID", 0.4)],
  });
  hinge(b, "skirtB", 0.32, 0.06, 0.09);
}

function chest(b: Blueprint): void {
  const trunk = chamfered(
    carve(
      {
        front: twin([
          [0.5, 2.3],
          [1.16, 2.1],
          [1.3, 1.5],
          [0.96, 0.4],
          [0.5, -0.2],
        ]),
        side: [
          [-0.86, 2.2],
          [0.4, 2.3],
          [0.9, 1.6],
          [0.8, 0.9],
          [0.44, -0.2],
          [-0.5, -0.2],
          [-0.96, 0.6],
          [-1.1, 1.6],
        ],
      },
      coal,
    ),
    0.05,
  );
  b.armor("chest", add(plated(trunk, 0.028), sym(vent([0.22, 0.4, 4, gun], trunk, [1, -0.3, 0]))), {
    mat: coal,
    name: "trunk",
  });
  const jacket = chamfered(
    carve(
      {
        front: twin([
          [0.36, 2.36],
          [1.18, 2.16],
          [1.42, 1.5],
          [1.06, 0.46],
          [0.5, -0.12],
        ]),
        side: [
          [-0.1, 2.36],
          [0.56, 2.36],
          [1.2, 1.64],
          [1.22, 1.36],
          [0.64, -0.12],
          [-0.1, -0.12],
        ],
        top: twin([
          [0.1, 1.28],
          [0.7, 1.06],
          [1.42, 0.4],
          [1.42, -0.1],
        ]),
      },
      ice,
    ),
    0.045,
  );
  const closure = through([0.909, 0.417, 0], [-0.35, 2.3, 0]),
    [over, under] = cleave(jacket, closure, 0.1),
    [plate, tail] = steps(over, 0.05, flat(0.62, -0.42));
  b.armor(
    "chest",
    add(
      plated(facing(plate!, [-0.3, 0.3, 0.9], 0.12, 0.045, 0.75, 0.3), 0.026),
      plated(dye(tail!, all, coal), 0.026),
      plated(facing(swollen(under, -0.05), [0.5, 0.2, 0.8], 0.12, 0.045, 0.75, 0.3), 0.026),
      inlay(jacket, closure, crimson, 0.02, 0.055),
      core(jacket, 0.1),
    ),
    { mat: ice, name: "jacket" },
  );
  b.armor(
    "chest",
    plated(
      chamfered(
        rod(
          [
            [2.1, 0.7],
            [2.34, 0.7],
            [2.62, 0.56],
          ],
          coal,
        ),
        0.03,
      ),
      0.018,
    ),
    { mat: coal, name: "collar" },
  );
}

function quills(b: Blueprint): void {
  const spine = chamfered(
      carve(
        {
          front: twin([
            [0.3, 2.4],
            [0.56, 1.96],
            [0.46, 0.7],
            [0.16, -0.1],
          ]),
          side: [
            [-0.7, 2.4],
            [-1, 2.36],
            [-1.5, 1.6],
            [-1.34, 0.6],
            [-0.9, -0.1],
            [-0.7, -0.1],
          ],
        },
        ice,
      ),
      0.04,
    ),
    [top, low] = steps(spine, 0.05, flat(1.2));
  b.armor(
    "chest",
    add(plated(top!, 0.022), plated(dye(low!, all, coal), 0.022), core(spine, 0.08)),
    { mat: ice, name: "spine" },
  );
  const quill = chamfered(
      spindle(
        [
          [-1, 0.18],
          [1, 0.7],
          [6.6, 0.03],
        ],
        0.5,
        ice,
      ),
      0.035,
    ),
    [tip, mid, root] = steps(quill, 0.06, flat(4.3, 0.4), flat(0.6, -0.4));
  const out: V3 = [0.52, -0.5, -0.69],
    face: V3 = [0.6, 0.79, -0.12];
  b.armor(
    "chest",
    sym(
      along(
        add(
          plated(dye(tip!, all, crimson), 0.018),
          threaded(mid!),
          plated(dye(root!, all, coal), 0.024),
          core(quill, 0.09),
        ),
        out,
        face,
        [0.86, 1.62, -1.22],
      ),
    ),
    { mat: ice, name: "quill" },
  );
  const pod = chamfered(
    carve(
      {
        front: [
          [0.4, 1.2],
          [1.1, 1.3],
          [1.34, 0.9],
          [1.24, 0.5],
          [0.8, 0.3],
          [0.44, 0.5],
        ],
        side: [
          [-0.8, 1.3],
          [-1.4, 1.2],
          [-2, 0.7],
          [-1.7, 0.3],
          [-0.8, 0.4],
        ],
      },
      coal,
    ),
    0.04,
  );
  b.armor("chest", sym(plated(pod, 0.024)), { mat: coal, name: "motor" });
  burners(b, "chest", [0.926, 0.226, -2.133], [0.12, -0.702, -0.702], 0.34, "back");
}

function helm(b: Blueprint): void {
  const half = chamfered(
    carve(
      {
        side: [
          [-1.6, 1.5],
          [-0.3, 1.36],
          [0.6, 0.9],
          [1.06, 0.04],
          [0.82, -0.62],
          [0.36, -0.6],
          [-0.66, 0.1],
        ],
        front: [
          [0.05, 1.5],
          [0.12, 1.4],
          [0.42, 0.8],
          [0.54, 0.24],
          [0.42, -0.24],
          [0.16, -0.62],
          [0.05, -0.62],
        ],
        top: [
          [0.05, 1.06],
          [0.1, 1.06],
          [0.4, 0.5],
          [0.55, -0.1],
          [0.44, -0.6],
          [0.1, -1.6],
          [0.05, -1.6],
        ],
      },
      ice,
      [0.25, 0.3, 0],
    ),
    0.018,
  );
  const [upper, lower] = steps(half, 0.05, through([-0.5, 1, 0.36], [0, -0.06, 0.6])),
    [crown, nape] = steps(upper!, 0.04, through([0, 0.62, 0.78], [0, 0.62, -0.3])),
    [jaw, throat] = steps(lower!, 0.035, through([0, 0.3, 1], [0, -0.2, 0.36]));
  b.armor(
    "head",
    sym(
      add(
        plated(crown!, 0.016),
        plated(dye(nape!, all, coal), 0.016),
        plated(facing(dye(jaw!, all, coal), [0.6, 0, 0.8], 0.05, 0.03, 0.7, 0.05), 0.014),
        plated(dye(throat!, all, gun), 0.012),
      ),
    ),
    { mat: ice, h: 0.016, name: "mask" },
  );
  const light = carve(
      {
        side: [
          [0.16, 0.96],
          [0.52, 0.84],
          [0.98, 0.06],
          [0.92, -0.14],
          [0.78, -0.14],
        ],
        front: twin([
          [0.045, 1.2],
          [0.045, -0.4],
        ]),
      },
      eye,
    ),
    pit = carve(
      {
        side: [
          [-0.6, 0.8],
          [0.2, 0.8],
          [0.66, 0.1],
          [0.56, -0.42],
          [0.2, -0.42],
          [-0.5, 0.2],
        ],
        front: twin([
          [0.16, 0.9],
          [0.3, 0.3],
          [0.2, -0.5],
        ]),
      },
      gun,
    );
  b.frame("head", add(plated(light, 0), plated(pit, 0)), { h: 0.014, name: "seam of light" });
  b.armor(
    "head",
    sym(
      along(
        plated(
          chamfered(
            spindle(
              [
                [-0.7, 0.06],
                [0.3, 0.24],
                [2.6, 0.02],
              ],
              0.4,
              ice,
            ),
            0.018,
          ),
          0.012,
        ),
        [0.09, 0.2, -0.97],
        [0.99, 0, 0.09],
        [0.55, 0.38, 0.1],
      ),
    ),
    { mat: ice, h: 0.016, name: "ear quill" },
  );
}

function braid(b: Blueprint): void {
  const link = (l: number, w: number, tip?: number): Solid => {
    const c = chamfered(
      spindle(
        [
          [0.04, 0.12],
          [l * 0.34, w],
          [l, 0.05],
        ],
        0.6,
        crimson,
      ),
      0.022,
    );
    return tip === undefined
      ? plated(facing(c, [0, 0, 1], 0.06, 0.03, 0.7, 0.1), 0.016)
      : add(
          ...steps(c, 0.05, flat(l * 0.42, 0.5)).map((q, i) =>
            plated(i ? q : dye(q, all, tip), 0.014),
          ),
        );
  };
  b.armor("tailA", along(link(1.86, 0.3), [0, -0.233, -0.972], [0, 0.972, -0.233], [0, 0, 0]), {
    mat: crimson,
    h: 0.018,
    name: "first link",
  });
  b.armor("tailB", along(link(1.76, 0.3), [0, -0.785, -0.62], [0, 0.62, -0.785], [0, 0, 0]), {
    mat: crimson,
    h: 0.018,
    name: "second link",
  });
  b.armor("tailC", along(link(3.6, 0.32, keen), [0, -0.985, -0.17], [0, 0.17, -0.985], [0, 0, 0]), {
    mat: crimson,
    h: 0.018,
    name: "stinger",
  });
  for (const bone of ["tailA", "tailB", "tailC"])
    b.frame(bone, paint(cyl(0.16, -0.15, 0.15, "x", 0.02), gun), { h: 0.018, name: "knuckle" });
}

function shoulders(b: Blueprint): void {
  const cap = chamfered(
    carve(
      {
        front: [
          [-0.28, 0.04],
          [-0.02, 0.5],
          [0.62, 0.6],
          [1.06, 0.24],
          [1.12, -0.12],
          [0.6, -0.1],
        ],
        side: twin([
          [0.26, 0.62],
          [0.62, 0.24],
          [0.6, -0.12],
        ]),
      },
      coal,
    ),
    0.04,
  );
  b.armor(
    "pauldron",
    add(
      plated(cap, 0.024),
      along(
        threaded(
          chamfered(
            spindle(
              [
                [-0.3, 0.16],
                [0.6, 0.6],
                [2.7, 0.04],
              ],
              0.4,
              ice,
            ),
            0.035,
          ),
        ),
        [0.2, -0.98, 0],
        [0.98, 0.2, 0],
        [0.98, 0.32, 0],
      ),
    ),
    { mat: ice, name: "guard" },
  );
  const wing = chamfered(
      spindle(
        [
          [-0.9, 0.08],
          [0.9, 0.56],
          [5, 0.03],
        ],
        0.34,
        ice,
      ),
      0.035,
    ),
    [tip, root] = steps(wing, 0.06, flat(2.4, -0.5));
  b.armor(
    "pauldron",
    along(
      add(
        plated(facing(root!, [0, 0, 1], 0.1, 0.04, 0.8, 0.2), 0.022),
        plated(dye(tip!, all, coal), 0.022),
        core(wing, 0.07),
      ),
      [0.36, 0.44, -0.82],
      [0.8, 0.3, 0.52],
      [0.5, 0.56, 0.4],
    ),
    { mat: ice, name: "swept quill" },
  );
}

function arm(b: Blueprint): void {
  const upper = chamfered(
    carve(
      {
        front: [
          [-0.28, -0.46],
          [0.34, -0.46],
          [0.4, -1],
          [0.3, -2],
          [-0.24, -2],
          [-0.32, -1],
        ],
        side: [
          [-0.34, -0.46],
          [0.34, -0.46],
          [0.42, -1],
          [0.3, -2],
          [-0.3, -2],
          [-0.42, -1],
        ],
      },
      coal,
    ),
    0.04,
  );
  b.armor("shoulder", plated(facing(upper, [0, 0, 1], 0.08), 0.024), {
    mat: coal,
    name: "upper arm",
  });
  const fore = chamfered(
    carve(
      {
        front: [
          [-0.3, -0.24],
          [0.36, -0.24],
          [0.56, -0.9],
          [0.38, -2.5],
          [-0.26, -2.5],
          [-0.38, -0.9],
        ],
        side: [
          [-0.42, -0.24],
          [0.32, -0.34],
          [0.5, -0.9],
          [0.34, -2.5],
          [-0.34, -2.5],
          [-0.52, -0.9],
        ],
        top: [
          [-0.38, 0.32],
          [0, 0.5],
          [0.56, 0.12],
          [0.56, -0.12],
          [0, -0.52],
          [-0.38, -0.34],
        ],
      },
      ice,
    ),
    0.035,
  );
  const fold = through([1, 0, -0.4], [0.08, 0, 0.3]),
    [inner, outer] = cleave(fore, fold, 0.08);
  b.armor(
    "elbow",
    add(
      plated(facing(outer, [0.6, 0, 0.8], 0.07, 0.035, 0.75, 0.16), 0.022),
      plated(dye(inner, all, coal), 0.022),
      core(fore, 0.08),
      along(
        plated(
          spindle(
            [
              [-0.8, 0.08],
              [0.5, 0.26],
              [2.7, 0.02],
            ],
            0.6,
            keen,
          ),
          0.014,
        ),
        [0.14, 0.94, -0.32],
        [0.98, -0.1, 0.17],
        [0.16, -0.7, -0.52],
      ),
    ),
    { mat: ice, name: "bracer" },
  );
  const pack = chamfered(
    carve(
      {
        front: [
          [0.4, -0.9],
          [0.62, -0.9],
          [0.86, -1.2],
          [0.86, -1.9],
          [0.7, -2.1],
          [0.34, -2.1],
        ],
        side: twin([
          [0.3, -0.9],
          [0.42, -1.2],
          [0.42, -1.9],
          [0.32, -2.1],
        ]),
      },
      coal,
    ),
    0.03,
  );
  b.armor(
    "elbow",
    add(
      plated(pack, 0.018),
      ...[-0.24, 0, 0.24].map((z) =>
        along(
          plated(
            spindle(
              [
                [-0.3, 0.09],
                [0.5, 0.02],
              ],
              0.9,
              keen,
            ),
            0.008,
          ),
          [0, -1, 0],
          [0, 0, 1],
          [0.7, -2.06, z],
        ),
      ),
    ),
    { mat: coal, name: "needle pack" },
  );
  hand(b, { k: 0.877, back: coal, knuckle: steel });
  b.muzzles.palm = { bone: "wristL", at: [0, -0.849, 0.283] };
  b.muzzles.packL = { bone: "elbowL", at: [0.736, -2.358, 0.094] };
  b.muzzles.packR = { bone: "elbowR", at: [-0.736, -2.358, 0.094] };
}

function thigh(b: Blueprint): void {
  const blank = chamfered(
    carve(
      {
        top: [
          [-0.5, 0.3],
          [-0.28, 0.62],
          [0.16, 0.76],
          [0.56, 0.5],
          [0.74, 0],
          [0.46, -0.66],
          [-0.4, -0.66],
          [-0.54, -0.24],
        ],
        side: [
          [-0.46, -0.3],
          [0.46, -0.3],
          [0.76, -1],
          [0.64, -2.9],
          [0.4, -4],
          [-0.4, -4],
          [-0.66, -2.7],
          [-0.66, -1],
        ],
        front: [
          [-0.42, -0.3],
          [0.46, -0.3],
          [0.74, -1.1],
          [0.6, -2.9],
          [0.4, -4],
          [-0.38, -4],
          [-0.52, -2.7],
          [-0.54, -1],
        ],
      },
      ice,
    ),
    0.045,
  );
  const ridge = through([1, 0, 0.26], [0.04, 0, 0.6]),
    [inner, outer] = cleave(blank, ridge, 0.1),
    [plate, hem] = steps(outer, 0.05, flat(-2.7, 0.7));
  b.armor(
    "hip",
    add(
      plated(facing(plate!, [0.9, 0, 0.4], 0.1, 0.045, 0.75, 0.3), 0.026),
      plated(dye(hem!, all, coal), 0.026),
      inlay(blank, ridge, crimson, 0.03, 0.055),
      core(blank, 0.1),
    ),
    { mat: ice, name: "cuisse", marks: [tag(plate!, [0.9, 0, 0.4], "num/k/06", 0.52, 0, -0.1)] },
  );
  b.armor("hip", plated(facing(dye(inner, all, coal), [0, 0, -1], 0.09, 0.04, 0.8, 0.3), 0.026), {
    mat: coal,
    name: "inner thigh",
  });
  b.frame("cuff", paint(cyl(0.2, -0.42, 0.42, "x", 0.02), gun), { name: "knee pin" });
}

function shin(b: Blueprint): void {
  const shield = chamfered(
    carve(
      {
        front: [
          [-0.05, 1.5],
          [0.13, 1.5],
          [0.6, -0.1],
          [0.72, -1.1],
          [0.52, -2.5],
          [0.2, -3.9],
          [-0.14, -3.9],
          [-0.42, -2.5],
          [-0.56, -1.1],
          [-0.48, -0.1],
        ],
        side: [
          [0.5, 1.5],
          [0.62, 1.5],
          [1.06, -0.1],
          [1.06, -1],
          [0.76, -2.5],
          [0.26, -3.9],
          [-0.06, -3.9],
          [-0.06, -0.6],
        ],
        top: [
          [-0.56, -0.06],
          [-0.56, 0.2],
          [0.02, 1.08],
          [0.14, 1.08],
          [0.72, 0.2],
          [0.72, -0.06],
        ],
      },
      ice,
    ),
    0.04,
  );
  const [plate, hem] = steps(shield, 0.055, flat(-2.55, 0.5)),
    [knee, body] = steps(plate!, 0.05, flat(-0.42, -0.5)),
    crest = shave(knee!, [0, 0, -1, -0.36]),
    ridge: Cut = through([1, 0, 0], [0.08, 0, 0]);
  b.armor(
    "knee",
    add(
      ...cleave(crest, ridge, 0.09).map((q) => plated(q, 0.022)),
      ...cleave(body!, ridge, 0.09).map((q, i) =>
        plated(facing(q, [i ? 0.8 : -0.8, 0, 0.6], 0.1, 0.045, 0.75, 0.3), 0.024),
      ),
      inlay(shave(shield, [0, 0, -1, -0.4]), ridge, crimson, 0.04, 0.05),
      plated(dye(hem!, all, coal), 0.024),
      core(shave(shield, [0, 1, 0, -0.5]), 0.1),
    ),
    { mat: ice, name: "greave" },
  );
  const calf = chamfered(
    carve(
      {
        top: [
          [-0.5, -0.08],
          [0.68, -0.08],
          [0.66, -0.36],
          [0.34, -0.82],
          [-0.28, -0.82],
          [-0.5, -0.4],
        ],
        side: [
          [-0.5, -0.4],
          [-0.08, -0.5],
          [-0.08, -3.7],
          [-0.34, -3.8],
          [-0.72, -2.3],
          [-0.84, -1.2],
        ],
        front: [
          [-0.4, -0.4],
          [0.48, -0.4],
          [0.7, -1.2],
          [0.56, -2.5],
          [0.28, -3.8],
          [-0.24, -3.8],
          [-0.44, -2.5],
          [-0.5, -1.2],
        ],
      },
      coal,
    ),
    0.045,
  );
  b.armor(
    "knee",
    plated(
      facing(
        facing(calf, [0.8, 0, -0.6], 0.09, 0.04, 0.85, 0.3),
        [0, 0, -1],
        0.1,
        0.045,
        0.85,
        0.3,
      ),
      0.026,
    ),
    { mat: coal, name: "calf" },
  );
  const fin = chamfered(
      carve(
        {
          front: twin([
            [0.16, -0.4],
            [0.34, -1.4],
            [0.28, -2.1],
            [0.14, -2.2],
          ]),
          side: [
            [-0.5, -0.4],
            [-0.78, -0.4],
            [-1.24, -1.5],
            [-1.2, -2.05],
            [-0.9, -2.2],
            [-0.5, -2.2],
          ],
        },
        ice,
      ),
      0.03,
    ),
    [cowl, sole] = steps(fin, 0.045, flat(-1.7, 0));
  b.armor(
    "knee",
    add(
      plated(facing(cowl!, [0, 0.4, -0.9], 0.07, 0.035, 0.8, 0.12), 0.018),
      plated(dye(sole!, all, coal), 0.018),
    ),
    { mat: ice, name: "calf jet" },
  );
  burner(b, "knee", [0.047, -2.275, -1.15], [0, -0.878, -0.479], 0.236, "leg");
}

function foot(b: Blueprint): void {
  const arch = chamfered(
    carve(
      {
        side: [
          [-0.5, -0.3],
          [-0.34, 0.14],
          [0.2, 0.3],
          [0.6, -0.02],
          [1.24, -0.76],
          [1.16, -1.18],
          [0.7, -1.2],
          [-0.1, -0.76],
        ],
        front: twin([
          [0.16, 0.3],
          [0.36, -0.2],
          [0.42, -0.8],
          [0.34, -1.2],
        ]),
      },
      coal,
    ),
    0.04,
  );
  b.armor(
    "ankle",
    add(
      ...steps(arch, 0.05, through([0, 0.6, -0.8], [0, -0.5, 0.2])).map((q) =>
        plated(facing(q, [1, 0, 0], 0.07, 0.035, 0.85, 0.14), 0.022),
      ),
      core(arch, 0.07),
      along(
        plated(
          chamfered(
            spindle(
              [
                [-0.7, 0.08],
                [0.3, 0.3],
                [1.5, 0.03],
              ],
              0.7,
              keen,
            ),
            0.02,
          ),
          0.014,
        ),
        [0, -0.9, -0.44],
        [0, 0.44, -0.9],
        [0, -0.02, -0.36],
      ),
      along(
        threaded(
          chamfered(
            spindle(
              [
                [-0.5, 0.06],
                [0.9, 0.46],
                [2.2, 0.06],
              ],
              0.42,
              ice,
            ),
            0.025,
          ),
        ),
        [0, -0.66, 0.75],
        [0, 0.75, 0.66],
        [0, 0.36, 0.4],
      ),
    ),
    { mat: coal, name: "arch" },
  );
  b.armor(
    "toe",
    sym(
      along(
        add(
          ...steps(
            chamfered(
              spindle(
                [
                  [-0.5, 0.14],
                  [0.5, 0.36],
                  [2.15, 0.03],
                ],
                0.7,
                coal,
              ),
              0.025,
            ),
            0.05,
            flat(0.9, 0.5),
          ).map((q, i) => plated(i ? q : dye(q, all, keen), 0.016)),
        ),
        [0.2, -0.1, 0.98],
        [0, 1, 0.1],
        [0.24, -0.24, -0.3],
      ),
    ),
    { mat: coal, name: "claws" },
  );
}

function rapier(b: Blueprint): void {
  const blade = chamfered(
      spindle(
        [
          [1, 0.16],
          [2.3, 0.44],
          [10.6, 0.02],
        ],
        0.42,
        keen,
      ),
      0.02,
    ),
    slant = flat(4, 0.7),
    [point, forte] = steps(blade, 0.05, slant);
  b.armor(
    "blade",
    turnZ(
      add(
        plated(point!, 0.012),
        threaded(dye(forte!, all, coal)),
        inlay(blade, slant, crimson, 0.03, 0.05),
      ),
    ),
    { mat: keen, h: 0.018, name: "needle" },
  );
  b.armor(
    "blade",
    add(
      along(
        threaded(
          chamfered(
            spindle(
              [
                [-0.4, 0.12],
                [0.9, 0.6],
                [3.7, 0.04],
              ],
              0.3,
              ice,
            ),
            0.025,
          ),
        ),
        [0, -0.26, -0.97],
        [0, -0.97, 0.26],
        [0, -0.5, 1.5],
      ),
      along(
        plated(
          chamfered(
            spindle(
              [
                [-0.3, 0.1],
                [0.5, 0.34],
                [2.4, 0.02],
              ],
              0.5,
              coal,
            ),
            0.02,
          ),
          0.014,
        ),
        [0, 0.8, 0.6],
        [0, -0.6, 0.8],
        [0, 0.14, 1],
      ),
    ),
    { mat: ice, h: 0.02, name: "guard" },
  );
  b.frame(
    "blade",
    add(
      turnZ(
        plated(
          rod(
            [
              [-1.2, 0.15],
              [1.2, 0.16],
            ],
            dark,
          ),
          0.014,
        ),
      ),
      turnZ(
        plated(
          spindle(
            [
              [-2, 0.03],
              [-1.3, 0.26],
              [-1.1, 0.16],
            ],
            0.9,
            crimson,
          ),
          0.012,
        ),
      ),
      turnZ(
        plated(
          rod(
            [
              [0.92, 0.26],
              [1.16, 0.26],
            ],
            gun,
          ),
          0.012,
        ),
      ),
    ),
    { h: 0.018, name: "grip" },
  );
  b.muzzles.blade = { bone: "blade", at: [0, 0, 10.189] };
  b.muzzles.bladeRoot = { bone: "blade", at: [0, 0, -1.415] };
}

export function stitch(b: Blueprint): void {
  b.frame(
    "needle",
    turnZ(
      add(
        plated(
          chamfered(
            spindle(
              [
                [-1, 0.05],
                [0.1, 0.24],
                [2.6, 0.02],
              ],
              0.8,
              keen,
            ),
            0.02,
          ),
          0.012,
        ),
        plated(
          spindle(
            [
              [-2.3, 0.02],
              [-1.3, 0.17],
              [-0.7, 0.08],
            ],
            0.8,
            crimson,
          ),
          0.012,
        ),
        tracer(0.07, -2.2),
      ),
    ),
    { h: 0.03, name: "needle" },
  );
}
