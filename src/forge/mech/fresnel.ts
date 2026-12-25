import {
  burner,
  burners,
  cage,
  core,
  inset,
  jet,
  lit,
  mid,
  nuts,
  plates,
  slit,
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
  seat,
  shave,
  swollen,
  tag,
  through,
  toward,
  type Cage,
} from "#/forge/cage.ts";
import { lie } from "#/forge/joinery.ts";
import { HARD, KIND, M, hand, hose } from "#/forge/kit.ts";
import { handle, skirtPin, triggerGuard } from "#/forge/limbs.ts";
import {
  add,
  around,
  box,
  cyl,
  fine,
  lathe,
  limb,
  move,
  paint,
  poly,
  scale,
  spin,
  sym,
  turn,
  type Solid,
} from "#/forge/sdf.ts";
import { flanks, hinge, skeleton } from "#/forge/skeleton.ts";
import { held } from "#/forge/turnery.ts";
import type { V3 } from "#/vec.ts";

const { main, second, accent, frame, rubber, eye, trim, glass, gun, extra: warm } = M;

export const FRESNEL = {
  ...HARD,
  [main]: { color: 0x1c2f63, rough: 0.28, metal: 0 },
  [second]: { color: 0xc9ced4, rough: 0.4, metal: 0 },
  [accent]: { color: 0xe8821e, rough: 0.36, metal: 0 },
  [eye]: { color: 0xffd98a, rough: 0.1, metal: 0, glow: 1, kind: KIND.prism },
  [glass]: { color: 0xa4e2d3, rough: 0.05, metal: 1, kind: KIND.prism },
  [warm]: { color: 0xffcb7c, rough: 0.06, metal: 1, glow: 0.6, kind: KIND.prism },
};

const wheelwise = (s: Solid, n: number, phase = 0): Solid =>
  around(spin(s, 0, 0, -90), "z", n, phase + Math.PI / 2);

export default function fresnel(): Blueprint {
  const b = new Blueprint("fresnel", 20.4, FRESNEL);
  b.joint("pelvis", "root", [0, 10.92, 0]);
  b.joint("waist", "pelvis", [0, 0.75, 0]);
  b.joint("chest", "waist", [0, 1.04, 0]);
  b.joint("neck", "chest", [0, 2.79, 0]);
  b.joint("head", "neck", [0, 0.42, 0.04]);
  b.pair("pauldron", "chest", [1.62, 2.12, -0.04]);
  b.pair("shoulder", "chest", [2.29, 1.79, -0.04]);
  b.pair("elbow", "shoulder", [0.1, -2.37, 0]);
  b.pair("wrist", "elbow", [0, -2.33, 0.02]);
  b.pair("fingers", "wrist", [-0.05, -0.75, 0]);
  b.pair("tips", "fingers", [0, -0.58, 0]);
  b.pair("hip", "pelvis", [1, -0.33, 0]);
  b.pair("knee", "hip", [0.04, -4.82, 0.04]);
  b.pair("cuff", "hip", [0.04, -4.82, 0.04]);
  b.pair("ankle", "knee", [0.04, -4.78, -0.08]);
  b.pair("toe", "ankle", [0, -0.665, 0.79]);
  b.pair("skirtF", "pelvis", [0.665, 0.416, 0.832]);
  b.pair("skirtS", "pelvis", [1.33, 0.374, 0]);
  b.joint("skirtB", "pelvis", [0, 0.374, -0.79]);
  b.joint("lens", "chest", [0, 2.54, -1.955]);
  b.joint("gun", "wristR", [0.416, -0.516, 0]);
  skeleton(b, 1);
  hips(b);
  skirts(b);
  belly(b);
  chest(b);
  back(b);
  helm(b);
  halo(b);
  shoulders(b);
  arm(b);
  thigh(b);
  shin(b);
  foot(b);
  rifle(b);
  b.muzzles.lens = { bone: "lens", at: [0, 0, 0.5] };
  b.muzzles.packL = { bone: "chest", at: [0.83, 2.16, -1.66] };
  b.muzzles.packR = { bone: "chest", at: [-0.83, 2.16, -1.66] };
  b.muzzles.palm = { bone: "wristL", at: [0, -0.75, 0.25] };
  return b;
}

function hips(b: Blueprint): void {
  const apron = chamfered(
    carve(
      {
        front: twin([
          [0.4, 0.5],
          [0.52, 0.12],
          [0.44, -0.5],
          [0.16, -1.6],
        ]),
        side: [
          [0.4, 0.5],
          [0.78, 0.5],
          [1.08, 0.06, 0.3],
          [1.02, -0.5, 0.34],
          [0.66, -1.6],
          [0.4, -1.6],
        ],
      },
      second,
    ),
    0.05,
  );
  const [low, top] = cleave(apron, through([0, 1, 0.35], [0, -0.42, 1]), 0.05);
  b.armor(
    "pelvis",
    plates(
      0.03,
      dent(low, toward([0, 0, 1], 0.8, 0.14), inset(0.05, 0.035)),
      dye(top, () => true, main),
    ),
    { mat: second, name: "apron" },
  );
  const rump = chamfered(
    carve(
      {
        front: twin([
          [0.62, 0.56],
          [0.86, 0.1],
          [0.6, -0.62],
          [0.26, -0.8],
        ]),
        side: [
          [-0.3, 0.56],
          [-0.92, 0.5],
          [-1.2, 0.02, 0.24],
          [-1.0, -0.6],
          [-0.7, -0.8],
          [-0.3, -0.8],
        ],
      },
      main,
    ),
    0.07,
  );
  b.armor("pelvis", plated(dent(rump, toward([0, 0.2, -1], 0.9, 0.1), inset(0.08, 0.045)), 0.03), {
    mat: main,
    name: "rump",
  });
}

function skirts(b: Blueprint): void {
  const front = chamfered(
    carve(
      {
        front: [
          [-0.32, 0.18],
          [0.52, 0.18],
          [0.94, -0.95],
          [0.72, -2.5],
          [0.5, -2.62],
          [-0.4, -0.95],
        ],
        side: [
          [0.0, 0.18],
          [0.2, 0.14],
          [0.46, -0.62, 0.3],
          [0.2, -2.62],
          [0.04, -2.62],
          [-0.06, -0.6],
        ],
      },
      main,
      [0.22, 0, 0],
    ),
    0.05,
  );
  const [low, top] = cleave(front, through([-0.4, 1, 0], [0.55, -1.62, 0]), 0.06);
  b.armor(
    "skirtF",
    add(
      plated(dent(top, [-0.3, 0, 1], inset(0.09, 0.04)), 0.03),
      plated(
        dye(low, () => true, second),
        0.025,
      ),
      core(front, 0.05),
    ),
    { mat: main, name: "front" },
  );
  hinge(b, "skirtF", 0.36, -0.12);

  const house = chamfered(
    carve(
      {
        front: [
          [0.08, 0.42],
          [0.5, 0.42],
          [0.86, -0.3],
          [1.02, -1.9],
          [0.8, -2.1],
          [0.3, -2.1],
          [0.08, -0.6],
        ],
        side: [
          [0.6, 0.42],
          [0.86, -0.4],
          [0.56, -2.1],
          [-1.36, -2.1],
          [-1.3, -0.7],
          [-0.72, 0.42],
        ],
      },
      main,
    ),
    0.09,
  );
  const [lowBox, topBox] = cleave(house, through([0.1, 1, -0.35], [0.8, -1.22, 0]), 0.06);
  const blade = chamfered(
    carve(
      {
        front: [
          [0.42, -1.5],
          [0.86, -1.5],
          [1.04, -3.0],
          [1.12, -6.3],
          [1.0, -6.3],
          [0.5, -3.0],
        ],
        side: [
          [0.3, -1.5],
          [0.24, -3.2],
          [-1.32, -6.3],
          [-1.7, -5.7],
          [-1.24, -1.5],
        ],
      },
      second,
    ),
    0.05,
  );
  const [edge, main1] = cleave(blade, through([0, 0.4, 1], [0, -3, 0.0]), 0.05),
    [foil, root1] = cleave(edge, through([0, 1, 0.5], [0, -2.9, -0.8]), 0.05);
  b.armor(
    "skirtS",
    add(
      plated(
        dent(dent(topBox, [1, 0, 0], inset(0.12, 0.05)), [0, 0.45, -0.9], {
          w: 0.1,
          deep: 0.12,
          ink: gun,
        }),
        0.035,
      ),
      plated(
        dye(lowBox, () => true, second),
        0.03,
      ),
      core(house, 0.16),
      lit([0.07, 0.4], topBox, [1, 0, 0], 0.1, 0.05, -0.02),
      nuts(lowBox, [1, 0, 0], 0.13),
    ),
    { mat: main, name: "binder", marks: [tag(topBox, [1, 0, 0], "tri/w", 0.2, -0.42, 0.2)] },
  );
  b.frame(
    "skirtS",
    add(jet(topBox, [0, 0.45, -0.9], 0.15, 0, -0.24), jet(topBox, [0, 0.45, -0.9], 0.15, 0, 0.18)),
    { h: 0.018, name: "verniers" },
  );
  b.armor(
    "skirtS",
    add(
      plated(dent(root1, [1, 0.1, 0], inset(0.12, 0.035)), 0.02),
      plated(foil, 0.02),
      plated(
        dye(main1, () => true, main),
        0.02,
      ),
      core(blade, 0.05),
      nuts(foil, [1, 0, 0], 0.22, 0.04),
    ),
    {
      mat: second,
      name: "blade",
      marks: [tag(foil, [1, 0, 0], "text/b/NO STEP", 0.62, -0.1, -0.86)],
    },
  );
  skirtPin(b, 0.16, 0.5, 0.1, 0.06);

  const tail = chamfered(
    carve(
      {
        front: [
          [0.08, 0.22],
          [0.66, 0.22],
          [1.02, -1.4],
          [0.96, -4.0],
          [0.72, -5.0],
          [0.56, -5.0],
          [0.12, -1.4],
        ],
        side: [
          [0.16, 0.22],
          [-0.02, 0.22],
          [-0.42, -0.7, 0.2],
          [-1.0, -3.0, 0.24],
          [-1.5, -5.0],
          [-1.3, -5.0],
          [-0.3, -2.0],
        ],
      },
      main,
      [0.55, 0, 0],
    ),
    0.05,
  );
  const [tip, root] = cleave(tail, through([0.3, 1, 0], [0.6, -3.1, 0]), 0.06);
  b.armor(
    "skirtB",
    sym(
      add(
        plated(dent(root, [0.5, 0.2, -0.85], inset(0.08, 0.04)), 0.03),
        plated(
          dye(tip, () => true, second),
          0.025,
        ),
        core(tail, 0.05),
      ),
    ),
    { mat: main, name: "tails" },
  );
  hinge(b, "skirtB", 0.62, 0.1, 0.12);
}

function belly(b: Blueprint): void {
  const wrap = chamfered(
    carve(
      {
        front: twin([
          [0.7, 1.02],
          [0.74, 0.74],
          [0.5, 0.12],
          [0.3, 0.0],
        ]),
        side: [
          [-0.2, 1.02],
          [0.7, 1.02],
          [0.88, 0.72, 0.5],
          [0.66, 0.0],
          [-0.2, 0.0],
        ],
      },
      main,
    ),
    0.05,
  );
  const middle = shave(shave(wrap, [1, 0, 0, 0.2]), [-1, 0, 0, 0.2]),
    wing = shave(shave(wrap, [-1, 0, 0, -0.25]), [0, 0, -1, -0.1]);
  const [lower, upper] = cleave(wing, through([-0.3, 1, 0.2], [0.5, 0.5, 0.7]), 0.05);
  b.armor(
    "waist",
    add(
      plated(
        dent(
          dye(middle, () => true, second),
          [0, 0.4, 0.9],
          inset(0.06, 0.03),
        ),
        0.025,
      ),
      sym(plates(0.025, lower, upper)),
      core(wrap, 0.07),
    ),
    { mat: main, name: "abdomen" },
  );
}

function chest(b: Blueprint): void {
  const prow = chamfered(
    carve(
      {
        front: twin([
          [1.24, 2.66],
          [1.72, 2.04],
          [1.64, 1.36],
          [0.86, 0.34],
        ]),
        side: [
          [-0.12, 2.72],
          [0.5, 2.66, 0.36],
          [2.06, 1.44, 0.6],
          [1.9, 1.18, 0.62],
          [0.94, 0.34],
          [-0.12, 0.34],
        ],
        top: twin([
          [0.26, 2.2],
          [1.36, 1.02],
          [1.75, 0.3],
          [1.75, -0.12],
        ]),
      },
      main,
    ),
    0.07,
  );
  const half = shave(prow, [-1, 0, 0, -0.2]),
    low = through([0, 1, 0.2], [0, 1.2, 1.9]);
  const [inner, outer] = cleave(half, through([0.86, 0.36, -0.36], [1.12, 1.9, 0.9]), 0.05),
    [chin, brow] = cleave(inner, low, 0.05);
  b.armor(
    "chest",
    sym(
      add(
        plated(dent(brow, [0.3, 0.7, 0.7], inset(0.1, 0.04)), 0.04),
        plated(dent(chin, [0.6, -0.6, 0.6], { w: 0.1, deep: 0.12, ink: gun }), 0.03),
        plated(
          dent(
            dye(outer, () => true, second),
            [0.7, 0, 0.7],
            inset(0.08, 0.05, gun),
          ),
          0.035,
        ),
        nuts(brow, [0.3, 0.7, 0.7], 0.2),
        vent([0.24, 0.26, 5, frame], chin, [0.6, -0.6, 0.6], 0, 0, -0.13),
      ),
    ),
    { mat: main, name: "breast" },
  );
  b.frame("chest", core(prow, 0.16), { name: "cavity" });
  const keel = chamfered(
    carve(
      {
        front: twin([
          [0.15, 2.5],
          [0.15, 0.3],
        ]),
        side: [
          [0.1, 2.5],
          [0.66, 2.5],
          [1.92, 1.5, 0.3],
          [1.76, 1.18, 0.3],
          [1.0, 0.3],
          [0.1, 0.3],
        ],
      },
      second,
    ),
    0.03,
  );
  b.armor("chest", plated(dent(keel, [0, 0.6, 0.78], { w: 0.05, deep: 0.08, ink: eye }), 0.02), {
    mat: second,
    name: "keel",
  });
  const duct = chamfered(
    carve(
      {
        front: [
          [0.66, 2.36],
          [1.36, 2.3],
          [1.42, 2.9],
          [1.22, 3.16],
          [0.78, 3.12],
        ],
        side: [
          [0.94, 2.3],
          [0.72, 3.0],
          [0.4, 3.16],
          [-0.96, 2.86],
          [-1.0, 2.3],
        ],
      },
      main,
    ),
    0.05,
  );
  const [tail, lead] = cleave(duct, through([0, 0.3, 1], [1, 2.8, -0.06]), 0.05);
  b.armor(
    "chest",
    sym(
      add(
        plated(
          dent(
            dent(lead, [0, 0.3, 1], { w: 0.09, deep: 0.16, ink: gun }),
            [0.2, 1, 0],
            inset(0.08, 0.04),
          ),
          0.03,
        ),
        plated(
          dye(tail, () => true, second),
          0.03,
        ),
        ...[-0.16, 0, 0.16].map((v) =>
          lie(paint(box(0.22, 0.02, 0.05, 0.008), frame), seat(lead, [0, 0.3, 1], 0, v, -0.09)),
        ),
      ),
    ),
    { mat: main, name: "ducts" },
  );
  flanks(
    b,
    [
      [0.5, 0.42],
      [0.98, 0.42],
      [1.5, 1.3],
      [1.5, 1.5],
      [0.5, 1.5],
    ],
    [
      [0.44, 0.42],
      [0.62, 1.5],
      [-0.66, 1.5],
      [-0.5, 0.42],
    ],
    [0.3, 0.34, 6],
  );
}

function back(b: Blueprint): void {
  const pack = chamfered(
    carve(
      {
        front: twin([
          [0.7, 2.62],
          [1.16, 2.2],
          [1.16, 1.3],
          [0.66, 0.36],
        ]),
        side: [
          [-0.4, 2.62],
          [-1.06, 2.62],
          [-1.5, 1.7, 0.16],
          [-1.3, 0.6],
          [-0.9, 0.36],
          [-0.4, 0.36],
        ],
      },
      main,
    ),
    0.08,
  );
  b.armor("chest", plated(dent(pack, [0, -0.2, -1], inset(0.14, 0.08, gun)), 0.04), {
    mat: main,
    name: "pack",
  });
  const pod = chamfered(
    carve(
      {
        front: [
          [0.46, 1.9],
          [1.04, 1.9],
          [1.42, 1.0],
          [1.3, 0.02],
          [0.5, 0.02],
          [0.34, 1.0],
        ],
        side: [
          [-0.8, 1.9],
          [-1.1, 1.9],
          [-1.6, 0.8, 0.2],
          [-1.6, 0.02],
          [-0.8, 0.02],
        ],
      },
      main,
      [0.84, 0, 0],
    ),
    0.07,
  );
  const [skirt, cowl] = cleave(pod, through([0, 1, -0.2], [0.8, 0.5, -1.3]), 0.05);
  b.armor(
    "chest",
    sym(
      add(
        plated(dent(cowl, [0, 0.5, -0.8], inset(0.1, 0.05)), 0.035),
        plated(
          dye(skirt, () => true, second),
          0.03,
        ),
        core(pod),
      ),
    ),
    {
      mat: main,
      name: "pods",
      marks: [1, -1].map((k) => ({
        ...tag(skirt, [0, 0, -1], "hazard/y/5", 0.46),
        at: [0.86 * k, 0.24, -1.6] as V3,
      })),
    },
  );
  burners(b, "chest", [0.93, -0.42, -1.56], [0.12, -0.86, -0.5], 0.42, "back", second);
  b.frame(
    "chest",
    add(
      plated(
        mid(
          frame,
          [
            [0.22, 2.75, -1.0],
            [0.26, 2.2, -1.1],
            [0.2, 2.7, -1.75],
            [0.24, 2.3, -1.75],
          ],
          0.04,
        ),
        0.03,
      ),
      sym(
        hose(
          [
            [0.5, 2.2, -1.2],
            [0.72, 2.5, -1.5],
            [0.5, 2.62, -1.72],
          ],
          0.08,
        ),
      ),
    ),
    { name: "mount" },
  );
}

function helm(b: Blueprint): void {
  const crown = chamfered(
    carve(
      {
        front: twin([
          [0.36, 1.24],
          [0.66, 0.96],
          [0.72, 0.6],
        ]),
        side: [
          [-0.98, 0.72],
          [-0.72, 1.12, 0.14],
          [0.06, 1.24, 0.24],
          [1.2, 0.76, 0.3],
          [1.14, 0.62],
          [-0.9, 0.6],
        ],
        top: twin([
          [0.16, 1.28],
          [0.62, 0.7],
          [0.72, 0],
          [0.56, -1.0],
        ]),
      },
      main,
    ),
    0.045,
  );
  const [behind, before] = cleave(crown, through([0, 0.35, 1], [0, 1.1, -0.34]), 0.04);
  b.armor("head", plates(0.022, before, behind), { mat: main, name: "crown" });
  const comb = chamfered(
    carve(
      {
        front: twin([
          [0.09, 1.4],
          [0.13, 0.7],
        ]),
        side: [
          [-0.86, 0.9],
          [-0.7, 1.24],
          [0.0, 1.38],
          [1.14, 0.88],
          [1.24, 0.72],
          [0.6, 0.7],
          [-0.8, 0.7],
        ],
      },
      second,
    ),
    0.025,
  );
  b.armor("head", plated(comb, 0.015), { mat: second, name: "comb" });
  b.frame(
    "head",
    add(
      plated(
        carve(
          {
            front: twin([
              [0.56, 0.68],
              [0.52, 0.34],
            ]),
            side: [
              [-0.6, 0.68],
              [0.9, 0.68],
              [0.96, 0.34, 0.4],
              [-0.6, 0.34],
            ],
            top: twin([
              [0.1, 1.0],
              [0.56, 0.6],
              [0.56, -0.6],
            ]),
          },
          gun,
        ),
        0.01,
      ),
      plated(
        carve(
          {
            front: twin([
              [0.5, 0.6],
              [0.44, 0.44],
            ]),
            side: [
              [-0.2, 0.6],
              [0.96, 0.6],
              [1.0, 0.44, 0.4],
              [-0.2, 0.44],
            ],
            top: twin([
              [0.1, 1.04],
              [0.53, 0.68],
              [0.53, 0.1],
            ]),
          },
          eye,
        ),
        0.01,
      ),
      paint(move(turn(box(0.045, 0.02, 0.09, 0.008), 0.42, 0, 0), 0, 1.13, 0.68), eye),
      paint(
        limb([
          { y: -0.2, w: 0.4, f: 0.4, b: -0.42, c: 0.1 },
          { y: 0.4, w: 0.44, f: 0.46, b: -0.6, c: 0.1 },
        ]),
        gun,
      ),
    ),
    { name: "visor" },
  );
  const jaw = chamfered(
    carve(
      {
        front: twin([
          [0.5, 0.44],
          [0.44, 0.06],
          [0.2, -0.2],
        ]),
        side: [
          [-0.4, 0.44],
          [0.94, 0.44, 0.44],
          [1.06, 0.14, 0.56],
          [0.74, -0.2],
          [0.1, -0.2],
          [-0.4, 0],
        ],
      },
      second,
    ),
    0.035,
  );
  b.armor("head", plated(jaw, 0.018), { mat: second, name: "jaw" });
  const cheek = chamfered(
    carve(
      {
        front: [
          [0.52, 0.66],
          [0.84, 0.66],
          [0.8, 0.02],
          [0.6, -0.1],
          [0.46, 0.1],
        ],
        side: [
          [0.46, 0.66],
          [0.7, 0.3],
          [0.44, -0.1],
          [-0.3, 0.1],
          [-0.72, 0.66],
        ],
      },
      main,
    ),
    0.035,
  );
  const ear = chamfered(
    carve(
      {
        front: [
          [0.72, 0.86],
          [0.92, 0.8],
          [0.94, 0.34],
          [0.72, 0.24],
        ],
        side: [
          [0.02, 0.8],
          [0.1, 0.5],
          [-0.1, 0.24],
          [-0.56, 0.36],
          [-0.66, 0.86],
        ],
      },
      second,
    ),
    0.035,
  );
  const fin = chamfered(
    carve(
      {
        front: [
          [0.78, 0.6],
          [0.9, 0.62],
          [0.95, 1.5],
          [0.88, 1.5],
        ],
        side: [
          [-0.12, 0.6],
          [-0.1, 0.86],
          [-1.16, 1.56],
          [-1.26, 1.46],
          [-0.56, 0.6],
        ],
      },
      main,
    ),
    0.02,
  );
  b.armor(
    "head",
    sym(
      add(plates(0.018, cheek, fin), plated(dent(ear, [1, 0, 0], inset(0.06, 0.03, gun)), 0.018)),
    ),
    { mat: main, name: "cheeks" },
  );
}

const ray = (a: number, r: number, z = 0): V3 => [Math.cos(a) * r, Math.sin(a) * r, z];
function crescent(
  n: number,
  span: number,
  [low, high]: readonly [number, number],
  t: number,
): { shell: Solid; rim: Solid; glow: Solid } {
  const shell: Solid[] = [],
    rim: Solid[] = [],
    glow: Solid[] = [],
    w = span / n,
    half = high - low;
  const block = carve(
    {
      front: [
        [-half, -half],
        [half, -half],
        [half, half],
        [-half, half],
      ],
      side: [
        [-t, -half],
        [t, -half],
        [t, half],
        [-t, half],
      ],
    },
    main,
  );
  for (let i = 0; i < n; i++) {
    const a = (i + 0.5 - n / 2) * w,
      bend = Math.abs(a / (span / 2)) ** 3,
      r0 = low + half * 0.42 * bend,
      r1 = high - half * 0.12 * bend,
      end = i === 0 || i === n - 1;
    const d = ray(a, 1),
      to = ray(a, (r0 + r1) / 2),
      tall = (r1 - r0) / 2;
    const flat = [1, -1].reduce(
      (k, s) => {
        const side = ray(a + (s * (w + Math.PI)) / 2, 1);
        return shave(
          shave(k, through(side, [-to[0] - side[0] * 0.022, -to[1] - side[1] * 0.022, 0])),
          through([d[0] * 0.5, d[1] * 0.5, s], [d[0] * 0.02, d[1] * 0.02, s * t]),
        );
      },
      shave(shave(block, through(d, ray(a, tall))), through([-d[0], -d[1], 0], ray(a, -tall))),
    );
    const slant = ray(a + Math.sign(a), 1),
      seg = end ? shave(flat, through(slant, [slant[0] * 0.12, slant[1] * 0.12, 0])) : flat;
    const [inner, outer] = cleave(chamfered(seg, 0.04), through(d, ray(a, (r1 - r0) * 0.14)), 0.05);
    shell.push(
      move(
        plated(end ? inner : dent(inner, (v) => Math.abs(v[2]) > 0.99, inset(0.07, 0.04)), 0.02),
        ...to,
      ),
    );
    rim.push(
      move(
        plated(
          dye(outer, () => true, end ? accent : second),
          0.02,
        ),
        ...to,
      ),
    );
    glow.push(
      move(
        plated(
          dye(
            [1, -1].reduce((k, s) => shave(k, [0, 0, s, 0.07]), swollen(seg, -0.07)),
            () => true,
            gun,
          ),
          0,
        ),
        ...to,
      ),
    );
    if (!end)
      glow.push(
        move(turn(paint(box(0.04, r0 * w * 0.4, 0.055, 0.012), eye), 0, 0, a), ...ray(a, r0)),
      );
  }
  return { shell: add(...shell), rim: add(...rim), glow: add(...glow) };
}
const octagon = (r0: number, r1: number, t: number, inks: readonly number[]): Solid =>
  add(
    ...Array.from({ length: 8 }, (_, i) => {
      const at = [i, i + 1].map((k) => ((k + 0.5) * Math.PI) / 4);
      return plated(
        cage(
          inks[i % inks.length]!,
          at.flatMap((a): V3[] =>
            [t, -t].flatMap((z) => [ray(a, r0, z), ray(a, (r0 + r1) / 2, z), ray(a, r1, z * 0.5)]),
          ),
          0.03,
        ),
        0.02,
      );
    }),
  );

function halo(b: Blueprint): void {
  const { shell, rim, glow } = crescent(7, 2.5, [2.08, 2.9], 0.3),
    lifted = (q: Solid): Solid => sym(turn(q, 0, 0, 0.14));
  b.armor("lens", lifted(shell), { mat: main, name: "arcs" });
  b.armor("lens", lifted(rim), { mat: second, name: "rims" });
  b.frame("lens", lifted(glow), { name: "emitters" });
  b.frame("lens", scale(optic(1.3), 0.84), { h: 0.02, name: "optic" });
  b.armor("lens", octagon(1.06, 1.36, 0.2, [gun, main]), { mat: main, name: "bezel" });
  const strut = carve(
    {
      front: [
        [1.2, -0.26],
        [2.3, -0.12],
        [2.3, 0.12],
        [1.2, 0.26],
      ],
      side: [
        [-0.14, -0.3],
        [0.14, -0.3],
        [0.14, 0.3],
        [-0.14, 0.3],
      ],
    },
    gun,
  );
  b.frame(
    "lens",
    sym(add(...[0.1, 0.96, -0.76].map((a) => turn(plated(chamfered(strut, 0.05), 0.02), 0, 0, a)))),
    { name: "arms" },
  );
}

function shoulders(b: Blueprint): void {
  const roof0 = carve(
    {
      front: [
        [-0.12, 0.44],
        [0.24, 1.0],
        [1.1, 1.04],
        [2.06, 0.44],
        [2.0, 0.02],
        [-0.12, 0.02],
      ],
      side: [
        [-1.32, 0.02],
        [-1.36, 0.34],
        [-0.8, 1.06],
        [0.5, 1.06],
        [1.16, 0.34],
        [1.12, 0.02],
      ],
    },
    main,
  );
  const roof = chamfered(
    [1, -1].reduce(
      (c, s) => shave(c, through([0.62, 0.12, 0.78 * s], [1.7, 0, s > 0 ? 0.92 : -1.12])),
      roof0,
    ),
    0.07,
  );
  const [out, inner] = cleave(roof, through([-0.94, -0.34, 0], [1.28, 0.5, 0]), 0.05);
  const under = { w: 0.12, deep: 0.3, ink: gun };
  b.armor(
    "pauldron",
    add(
      plated(dent(dent(out, [0.5, 1, 0], inset(0.1, 0.04)), [0, -1, 0], under), 0.035),
      plated(dent(dent(inner, [0, 1, 0], inset(0.12, 0.04)), [0, -1, 0], under), 0.035),
      nuts(out, [0.5, 1, 0], 0.2),
    ),
    { mat: main, name: "roof", marks: [tag(out, [0.5, 1, 0], "num/w/05", 0.52, 0, 0)] },
  );
  const wall = chamfered(
    carve(
      {
        front: [
          [1.3, 0.12],
          [1.92, 0.12],
          [2.2, -0.36],
          [2.06, -0.84],
          [1.42, -0.84],
        ],
        side: [
          [-1.16, 0.12],
          [-1.22, -0.3],
          [-0.84, -0.84],
          [0.68, -0.84],
          [1.04, -0.3],
          [1.0, 0.12],
        ],
      },
      main,
    ),
    0.06,
  );
  b.armor(
    "pauldron",
    add(
      plated(dent(wall, [1, -0.2, 0], inset(0.1, 0.045)), 0.03),
      lit([0.07, 0.27], wall, [1, 0.35, 0], 0, 0, -0.02),
      vent([0.24, 0.2, 5], wall, [0, 0, -1], 0, 0, 0),
    ),
    { mat: main, name: "wall", marks: [tag(wall, [1, -0.2, 0], "text/w/FRESNEL", 0.56, 0, 0.03)] },
  );
  const point = chamfered(
    carve(
      {
        front: [
          [1.36, -0.6],
          [1.92, -0.6],
          [1.92, -1.1],
          [1.62, -2.0],
          [1.46, -2.0],
        ],
        side: [
          [-0.98, -0.6],
          [0.78, -0.6],
          [0.56, -1.2],
          [-0.1, -2.0],
          [-0.36, -2.0],
          [-1.0, -1.1],
        ],
      },
      second,
    ),
    0.05,
  );
  const [tip, body] = cleave(point, through([0, 1, 0.4], [1.7, -1.42, 0]), 0.05);
  b.armor(
    "pauldron",
    add(plated(tip, 0.025), plated(dent(body, [1, 0, 0], inset(0.1, 0.04)), 0.03)),
    { mat: second, name: "point" },
  );
  const face = (z: number, s: number): Solid =>
    plated(
      chamfered(
        carve(
          {
            front: [
              [0.12, 0.1],
              [1.46, 0.1],
              [1.5, -0.42],
              [1.1, -0.74],
              [0.2, -0.5],
            ],
            side: [
              [z * 0.74, 0.1],
              [z, 0.1],
              [z * 0.96, -0.6],
              [z * 0.74, -0.74],
            ],
          },
          second,
        ),
        0.04,
      ),
      0.025 * s,
    );
  b.armor("pauldron", add(face(1.02, 1), face(-1.16, 1)), { mat: second, name: "aprons" });
  b.frame(
    "pauldron",
    add(
      paint(move(cyl(0.34, -0.1, 0.9, "x", 0.04), 0, -0.32, 0), frame),
      plated(
        chamfered(
          carve(
            {
              front: [
                [0.0, 0.3],
                [1.5, 0.3],
                [1.5, -0.1],
                [0, -0.1],
              ],
              side: [
                [-0.8, 0.3],
                [0.7, 0.3],
                [0.6, -0.1],
                [-0.7, -0.1],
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

function arm(b: Blueprint): void {
  const upper = chamfered(
    carve(
      {
        front: [
          [-0.28, -0.5],
          [0.36, -0.5],
          [0.52, -1.1],
          [0.42, -1.9],
          [-0.22, -1.9],
          [-0.34, -1.1],
        ],
        side: [
          [-0.36, -0.5],
          [0.36, -0.5],
          [0.46, -1.1],
          [0.36, -1.9],
          [-0.36, -1.9],
          [-0.46, -1.1],
        ],
      },
      second,
    ),
    0.07,
  );
  b.armor("shoulder", plated(dent(upper, [1, 0, 0], inset(0.08, 0.04)), 0.03), {
    mat: second,
    name: "upper arm",
  });
  const fore = chamfered(
    carve(
      {
        front: twin([
          [0.4, -0.36],
          [0.56, -0.96],
          [0.42, -2.06],
        ]),
        side: [
          [-0.44, -0.36],
          [0.42, -0.36],
          [0.6, -1.0, 0.2],
          [0.42, -2.06],
          [-0.42, -2.06],
          [-0.66, -1.0],
        ],
      },
      main,
    ),
    0.08,
  );
  const [cuff, bulk] = cleave(fore, through([0, 1, 0.3], [0, -1.66, 0]), 0.05);
  b.armor(
    "elbow",
    add(
      plated(dent(bulk, toward([0, 0.1, 1], 0.86, 0.1), inset(0.07, 0.035)), 0.035),
      plated(
        dye(cuff, () => true, second),
        0.03,
      ),
      core(fore),
      vent([0.14, 0.24, 5], bulk, [0, 0, -1], 0, -0.1, 0),
    ),
    { mat: main, name: "forearm" },
  );
  const guard = chamfered(
    carve(
      {
        front: [
          [0.46, 1.1],
          [0.58, 1.1],
          [0.8, -0.3],
          [0.76, -1.6],
          [0.6, -2.4],
          [0.5, -2.4],
          [0.44, -0.4],
        ],
        side: [
          [-1.06, 1.1],
          [-0.84, 1.1],
          [0.46, -0.4],
          [0.36, -1.9],
          [0.0, -2.4],
          [-0.3, -2.4],
          [-0.74, -0.8],
        ],
      },
      second,
    ),
    0.05,
  );
  const [vane, plate1] = cleave(guard, through([0, 0.5, -1], [0.6, 0.1, -0.42]), 0.05);
  b.armor(
    "elbow",
    add(
      plated(dent(plate1, [1, 0, 0], inset(0.1, 0.035)), 0.025),
      plated(
        dye(vane, () => true, main),
        0.02,
      ),
      core(guard, 0.05),
      lit([0.05, 0.36], plate1, [1, 0, 0], 0, 0.1, -0.03),
    ),
    { mat: second, name: "guard" },
  );
  hand(b, { k: 0.84, back: main, knuckle: trim });
}

function thigh(b: Blueprint): void {
  const hull1 = chamfered(
    carve(
      {
        front: [
          [-0.46, -0.46],
          [0.5, -0.4],
          [0.82, -1.3],
          [0.66, -3.3],
          [0.42, -4.05],
          [-0.28, -4.05],
          [-0.46, -3.3],
          [-0.56, -1.2],
        ],
        side: [
          [-0.5, -0.46],
          [0.52, -0.4],
          [0.92, -1.4, 0.3],
          [0.72, -3.5, 0.3],
          [0.44, -4.05],
          [-0.34, -4.05],
          [-0.52, -3.2],
          [-0.62, -1.4],
        ],
      },
      second,
      [0.08, 0, 0],
    ),
    0.08,
  );
  const [low, top] = cleave(hull1, through([-0.55, 1, -0.3], [0.1, -2.0, 0]), 0.06);
  b.armor(
    "hip",
    add(
      plated(
        dye(top, () => true, main),
        0.035,
      ),
      plated(dent(dent(low, [0.3, 0, 1], inset(0.1, 0.04)), [1, 0, 0], inset(0.12, 0.04)), 0.035),
      nuts(low, [1, 0, 0], 0.2),
      core(hull1),
    ),
    { mat: second, name: "thigh", marks: [tag(low, [1, 0, 0], "text/b/JACK HERE", 0.5, 0, 0.36)] },
  );
}

function shin(b: Blueprint): void {
  const cap = chamfered(
    carve(
      {
        front: twin([
          [0.24, 1.14],
          [0.56, 0.4],
          [0.48, -0.4],
          [0.1, -1.2],
        ]),
        side: [
          [0.36, 1.14],
          [0.64, 1.14],
          [1.36, 0.2, 0.44],
          [1.06, -1.2],
          [0.62, -1.2],
          [0.4, 0],
        ],
      },
      main,
    ),
    0.06,
  );
  const [capLow, capTop] = cleave(cap, through([0, 1, 0.4], [0, -0.2, 1]), 0.05);
  b.armor(
    "knee",
    add(
      plated(
        dent(dent(capTop, [0.3, 0.4, 0.8], inset(0.08, 0.04)), [-0.3, 0.4, 0.8], inset(0.08, 0.04)),
        0.03,
      ),
      plated(
        dye(capLow, () => true, second),
        0.03,
      ),
      core(cap),
      nuts(capTop, [1, 0.2, 0.2], 0.12, 0.04),
    ),
    { mat: main, name: "knee" },
  );
  const shell = chamfered(
    carve(
      {
        front: twin([
          [0.46, -0.7],
          [0.78, -1.6],
          [0.74, -2.5],
          [0.42, -4.3],
        ]),
        side: [
          [-0.42, -0.7],
          [0.56, -0.76],
          [1.0, -1.7, 0.36],
          [0.9, -2.5, 0.36],
          [0.44, -4.3],
          [-0.34, -4.3],
          [-0.72, -3.4],
          [-1.08, -2.4],
          [-1.02, -1.5],
        ],
      },
      main,
      [0.03, 0, 0],
    ),
    0.09,
  );
  const strip = shave(shave(shell, [1, 0.03, 0, 0.18]), [-1, 0.03, 0, 0.14]),
    front = shave(strip, [0, 0, -1, 0]);
  const wing = (k: number): Cage => {
    const c = shave(shell, k > 0 ? [-1, 0.03, 0, -0.24] : [1, 0.03, 0, -0.18]);
    return c;
  };
  const rear = shave(shave(shell, [0, 0, 1, -0.3]), [1, 0, 0, 0.3]),
    spine = shave(rear, [-1, 0, 0, 0.24]);
  const cutAt = through([0, 1, -0.5], [0, -3.1, 0]);
  const sides = [1, -1].map((k) => cleave(wing(k), cutAt, 0.05));
  b.armor(
    "knee",
    add(
      plated(
        dye(front, () => true, second),
        0.025,
      ),
      plated(
        dent(dent(spine, [0, 0.5, -1], { w: 0.1, deep: 0.05 }), [0, -0.4, -1], {
          w: 0.1,
          deep: 0.05,
        }),
        0.025,
      ),
      ...sides.flatMap(([low, high], i) => [
        plated(dent(high, i ? [-1, 0, 0] : [1, 0, 0], inset(0.12, 0.05)), 0.03),
        plated(low, 0.03),
        nuts(low, i ? [-1, 0, 0] : [1, 0, 0], 0.16),
      ]),
      core(shell, 0.12),
      vent([0.2, 0.36, 5], sides[0]![1], [1, 0, 0], 0.16, 0.1, -0.05),
    ),
    {
      mat: main,
      name: "shin",
      marks: [
        tag(sides[0]![1], [1, 0, 0], "text/w/VENT", 0.3, 0.16, -0.36),
        tag(sides[0]![0], [1, 0, 0], "chev/w/3", 0.26, 0, -0.3, -90),
      ],
    },
  );
  const boost = chamfered(
    carve(
      {
        front: twin([
          [0.24, -1.5],
          [0.4, -2.0],
          [0.4, -2.9],
        ]),
        side: [
          [-0.8, -1.46],
          [-1.1, -1.5],
          [-1.5, -2.1],
          [-1.42, -2.94],
          [-0.7, -2.94],
        ],
      },
      main,
      [0.03, 0, 0],
    ),
    0.06,
  );
  const [collar, box1] = cleave(boost, through([0, 1, 0], [0, -2.6, 0]), 0.05);
  b.armor(
    "knee",
    add(
      plated(dent(box1, [0, 0, -1], { w: 0.08, deep: 0.07, ink: gun }), 0.03),
      plated(
        dye(collar, () => true, second),
        0.025,
      ),
      core(boost, 0.06),
    ),
    { mat: main, name: "booster" },
  );
  burner(b, "knee", [0.03, -3.33, -1.19], [0, -0.97, -0.26], 0.33, "leg");
}

function foot(b: Blueprint): void {
  const guard = chamfered(
    carve(
      {
        front: twin([
          [0.24, 0.72],
          [0.56, 0.1],
          [0.5, -0.4],
          [0.24, -0.62],
        ]),
        side: [
          [0.56, 0.66],
          [0.74, 0.66],
          [1.2, -0.1, 0.42],
          [1.18, -0.62],
          [0.52, -0.62],
        ],
      },
      second,
    ),
    0.05,
  );
  const [toeward, upward] = cleave(guard, through([0, 1, 0.5], [0, -0.12, 1.1]), 0.05);
  b.armor(
    "ankle",
    add(
      plated(dent(upward, [0.4, 0.5, 0.7], inset(0.08, 0.04)), 0.025),
      plated(
        dye(toeward, () => true, main),
        0.025,
      ),
      core(guard, 0.07),
    ),
    { mat: second, name: "shield" },
  );
  const heel = chamfered(
    carve(
      {
        front: twin([
          [0.34, -0.04],
          [0.6, -0.46],
          [0.64, -0.88],
        ]),
        side: [
          [-0.28, -0.04],
          [-0.74, -0.14],
          [-1.72, -0.88],
          [0.1, -0.88],
          [0.14, -0.4],
        ],
      },
      main,
    ),
    0.06,
  );
  const [spur, hock] = cleave(heel, through([0, 0.3, 1], [0, -0.6, -0.98]), 0.05);
  const pad = carve(
    {
      front: twin([
        [0.56, -0.82],
        [0.54, -1.0],
      ]),
      side: [
        [-1.56, -0.82],
        [-1.46, -1.0],
        [0.1, -1.0],
        [0.1, -0.82],
      ],
      top: twin([
        [0.56, 0.1],
        [0.56, -0.6],
        [0.28, -1.6],
      ]),
    },
    rubber,
  );
  b.armor(
    "ankle",
    add(
      plated(dent(hock, [0, 0.6, -0.8], inset(0.09, 0.04)), 0.03),
      plated(
        dye(spur, () => true, second),
        0.025,
      ),
      plated(pad, 0.02),
    ),
    { mat: main, name: "heel" },
  );
  const prong = chamfered(
    carve(
      {
        front: [
          [0.05, 0.46],
          [0.34, 0.46],
          [0.78, 0],
          [0.84, -0.2],
          [0.05, -0.2],
        ],
        side: [
          [-0.42, 0.4],
          [-0.1, 0.46],
          [1.4, 0.14],
          [2.02, -0.15],
          [2.0, -0.2],
          [-0.42, -0.2],
        ],
        top: [
          [0.05, 2.02],
          [0.26, 2.06],
          [0.72, 1.2],
          [0.84, 0.3],
          [0.76, -0.42],
          [0.05, -0.42],
        ],
      },
      main,
    ),
    0.05,
  );
  const [rear, front] = cleave(prong, through([0, 0.35, -1], [0.3, 0, 1.0]), 0.05);
  const sole = carve(
    {
      front: [
        [0.07, -0.16],
        [0.8, -0.16],
        [0.76, -0.335],
        [0.07, -0.335],
      ],
      side: [
        [-0.38, -0.16],
        [-0.36, -0.335],
        [1.8, -0.335],
        [1.98, -0.16],
      ],
      top: [
        [0.07, 1.96],
        [0.24, 2.0],
        [0.68, 1.18],
        [0.8, 0.3],
        [0.72, -0.38],
        [0.07, -0.38],
      ],
    },
    rubber,
  );
  b.armor(
    "toe",
    sym(
      add(
        plated(dent(rear, [0.4, 1, 0], inset(0.08, 0.04)), 0.03),
        plated(
          dye(front, () => true, second),
          0.03,
        ),
        plated(sole, 0.02),
      ),
    ),
    { mat: main, name: "toe" },
  );
}

export function relay(b: Blueprint): void {
  b.frame("lens", optic(2.1), { h: 0.024, name: "optic" });
  b.armor("lens", octagon(2.08, 2.56, 0.32, [gun, main]), { mat: main, name: "bezel" });
  const { shell, rim, glow } = crescent(4, 1.24, [2.72, 3.3], 0.28);
  const four = (q: Solid): Solid =>
    add(...[0, 1, 2, 3].map((i) => turn(q, 0, 0, ((i + 0.5) * Math.PI) / 2)));
  b.armor("lens", four(shell), { mat: main, name: "arcs" });
  b.armor("lens", four(rim), { mat: second, name: "rims" });
  b.frame(
    "lens",
    add(
      four(glow),
      four(
        plated(
          chamfered(
            carve(
              {
                front: [
                  [2.4, -0.3],
                  [2.9, -0.18],
                  [2.9, 0.18],
                  [2.4, 0.3],
                ],
                side: [
                  [-0.16, -0.3],
                  [0.16, -0.3],
                  [0.16, 0.3],
                  [-0.16, 0.3],
                ],
              },
              gun,
            ),
            0.04,
          ),
          0.02,
        ),
      ),
    ),
    { name: "emitters" },
  );
}

function rifle(b: Blueprint): void {
  const grip = (s: Solid): Solid => held(s, 0.46);
  const body0 = chamfered(
    carve(
      {
        side: [
          [-1.5, 0.06],
          [-1.2, 0.4],
          [1.5, 0.46],
          [2.3, 0.3],
          [2.3, -0.24],
          [1.3, -0.42],
          [-0.9, -0.36],
        ],
        front: twin([
          [0.16, 0.46],
          [0.3, 0.3],
          [0.3, -0.26],
          [0.18, -0.42],
        ]),
      },
      main,
    ),
    0.04,
  );
  const [nose, mid0] = cleave(body0, through([0, 0.3, -1], [0, 0, 1.52]), 0.04);
  const [heel, main0] = cleave(mid0, through([0, 0.5, 1], [0, 0, -0.86]), 0.04);
  b.armor(
    "gun",
    grip(
      add(
        plated(dent(nose, [0, 1, 0], inset(0.06, 0.04, gun)), 0.02),
        plated(
          dye(heel, () => true, second),
          0.02,
        ),
        plated(
          dent(
            dent(main0, [1, 0, 0], inset(0.07, 0.035, second)),
            [-1, 0, 0],
            inset(0.07, 0.035, second),
          ),
          0.025,
        ),
        core(body0, 0.05),
      ),
    ),
    {
      mat: main,
      h: 0.02,
      name: "receiver",
      marks: [1, -1].map((s) => ({
        key: "text/b/FRESNEL",
        at: [0.3 * s, -0.86, 0.46] as V3,
        n: [s, 0, 0] as V3,
        w: 0.98,
        turn: 90 * s,
      })),
    },
  );
  const rail = chamfered(
    carve(
      {
        side: [
          [-0.5, 0.44],
          [-0.36, 0.64],
          [2.6, 0.76],
          [6.2, 0.76],
          [6.2, 0.6],
          [2.5, 0.44],
        ],
        front: twin([
          [0.1, 0.76],
          [0.19, 0.64],
          [0.19, 0.44],
        ]),
      },
      second,
    ),
    0.03,
  );
  const [fore, aft] = cleave(rail, through([0, 0.6, -1], [0, 0.6, 2.62]), 0.05);
  b.armor(
    "gun",
    grip(
      add(
        plated(
          dye(fore, () => true, main),
          0.02,
        ),
        plated(dent(aft, [0, 1, 0], inset(0.05, 0.03, gun)), 0.02),
      ),
    ),
    { mat: second, h: 0.02, name: "rail" },
  );
  const low = chamfered(
    carve(
      {
        side: [
          [1.7, -0.3],
          [6.2, -0.56],
          [6.2, -0.74],
          [2.3, -0.62],
          [1.7, -0.46],
        ],
        front: twin([
          [0.13, -0.3],
          [0.17, -0.6],
          [0.09, -0.74],
        ]),
      },
      gun,
    ),
    0.03,
  );
  b.frame(
    "gun",
    grip(
      add(
        plated(low, 0.02),
        ...[2.36, 3.42, 4.5, 5.6].map((z) =>
          plated(
            chamfered(
              carve(
                {
                  side: [
                    [z, 0.5],
                    [z + 0.2, 0.6],
                    [z + 0.38, -0.5],
                    [z + 0.18, -0.6],
                  ],
                  front: twin([
                    [0.05, 0.6],
                    [0.05, -0.6],
                  ]),
                },
                frame,
              ),
              0.02,
            ),
            0.01,
          ),
        ),
        paint(cyl(0.085, 2.2, 6.4, "z"), eye),
      ),
    ),
    { h: 0.018, name: "truss" },
  );
  const lensAt = (z: number, r: number): Solid =>
    move(
      add(
        paint(
          lathe(
            poly([
              [0.06, -0.03],
              [r, -0.03],
              [r, 0.03],
              [r * 0.72, 0.09],
              [r * 0.7, 0.04],
              [r * 0.42, 0.1],
              [r * 0.4, 0.04],
              [0.06, 0.09],
            ]),
            "z",
          ),
          glass,
        ),
        paint(
          lathe(
            poly([
              [r - 0.02, -0.1],
              [r + 0.07, -0.08, 0.015],
              [r + 0.07, 0.08, 0.015],
              [r - 0.02, 0.1],
            ]),
            "z",
          ),
          trim,
        ),
      ),
      0,
      0,
      z,
    );
  b.frame("gun", grip(add(lensAt(3.0, 0.32), lensAt(4.08, 0.36), lensAt(5.16, 0.4))), {
    h: 0.016,
    name: "panes",
  });
  const jaw = (s: number): Cage =>
    chamfered(
      carve(
        {
          side: [
            [5.7, 0.5 * s],
            [6.1, 0.44 * s],
            [7.3, 0.62 * s],
            [7.5, 0.72 * s],
            [6.9, 0.98 * s],
            [6.0, 0.94 * s],
          ],
          front: twin([
            [0.3, 1.0 * s],
            [0.62, 0.64 * s],
            [0.5, 0.4 * s],
          ]),
        },
        main,
      ),
      0.05,
    );
  const side1 = chamfered(
    carve(
      {
        side: [
          [5.86, 0.42],
          [6.84, 0.5],
          [7.0, 0],
          [6.84, -0.5],
          [5.86, -0.42],
        ],
        top: [
          [0.5, 5.86],
          [0.6, 6.84],
          [0.76, 6.9],
          [0.78, 6.3],
          [0.66, 5.86],
        ],
      },
      second,
    ),
    0.04,
  );
  const [lipTop, jawTop] = cleave(jaw(1), through([0, 0.2, -1], [0, 0.7, 7.02]), 0.04),
    [lipLow, jawLow] = cleave(jaw(-1), through([0, -0.2, -1], [0, -0.7, 7.02]), 0.04);
  b.armor(
    "gun",
    grip(
      add(
        plated(dent(jawTop, [0, 1, -0.2], inset(0.08, 0.04)), 0.025),
        plated(jawLow, 0.025),
        plated(
          dye(lipTop, () => true, accent),
          0.02,
        ),
        plated(
          dye(lipLow, () => true, accent),
          0.02,
        ),
        sym(plated(dent(side1, [1, 0, 0], inset(0.07, 0.04, gun)), 0.025)),
      ),
    ),
    { mat: main, h: 0.02, name: "muzzle" },
  );
  b.frame(
    "gun",
    grip(
      add(
        paint(
          lathe(
            poly([
              [0, 5.8],
              [0.4, 5.8, 0.03],
              [0.5, 6.1],
              [0.5, 7.0, 0.02],
              [0.44, 7.0],
              [0.42, 6.5],
              [0, 6.4],
            ]),
            "z",
          ),
          gun,
        ),
        move(optic(0.5, { deep: 1.2, ribs: 6 }), 0, 0, 6.72),
      ),
    ),
    { h: 0.016, name: "bullseye" },
  );
  const scope = chamfered(
    carve(
      {
        side: [
          [-0.3, 0.66],
          [-0.24, 0.94],
          [0.6, 1.0],
          [0.74, 0.7],
          [0.6, 0.62],
        ],
        front: [
          [-0.02, 1.0],
          [0.2, 0.96],
          [0.26, 0.8],
          [0.2, 0.62],
          [-0.06, 0.62],
          [-0.1, 0.82],
        ],
      },
      gun,
    ),
    0.03,
  );
  b.frame(
    "gun",
    grip(
      add(
        plated(scope, 0.02),
        paint(move(cyl(0.1, 0.62, 0.72, "z", 0.01), 0.08, 0.82, 0), eye),
        handle(
          [
            [-0.26, -0.3],
            [0.18, -0.3],
            [0.06, -0.98],
            [-0.3, -0.98],
          ],
          0.13,
        ),
        triggerGuard([
          [0, -0.34, 0.5],
          [0, -0.62, 0.46],
          [0, -0.66, 0.2],
          [0, -0.6, 0.06],
        ]),
        plated(
          chamfered(
            carve(
              {
                side: [
                  [0.66, -0.38],
                  [1.4, -0.38],
                  [1.24, -1.0],
                  [0.62, -1.08],
                ],
                front: twin([
                  [0.16, -0.38],
                  [0.16, -1.08],
                ]),
              },
              gun,
            ),
            0.04,
          ),
          0.02,
        ),
      ),
    ),
    { h: 0.018, name: "grip and scope" },
  );
  const butt = chamfered(
    carve(
      {
        side: [
          [-2.9, 0.34],
          [-1.7, 0.3],
          [-1.3, 0.1],
          [-1.34, -0.1],
          [-2.74, -0.72],
          [-3.0, -0.62],
        ],
        front: twin([
          [0.12, 0.34],
          [0.2, 0.1],
          [0.2, -0.5],
          [0.1, -0.72],
        ]),
      },
      main,
    ),
    0.04,
  );
  const [pad, stock] = cleave(butt, through([0, 0.16, 1], [0, 0, -2.74]), 0.04);
  b.armor(
    "gun",
    grip(
      add(
        plated(
          dent(dent(stock, [1, 0, 0], inset(0.08, 0.05, gun)), [-1, 0, 0], inset(0.08, 0.05, gun)),
          0.025,
        ),
        plated(
          dye(pad, () => true, rubber),
          0.025,
        ),
      ),
    ),
    { mat: main, h: 0.02, name: "stock" },
  );
  b.frame(
    "gun",
    grip(
      sym(
        lie(slit(0.05, 0.3), {
          at: [0.13, -0.02, -2.1],
          n: [1, 0, 0],
          fore: [0, 0, 1],
          down: [0, -1, 0],
        }),
      ),
    ),
    { name: "charge" },
  );
  b.muzzles.gun = { bone: "gun", at: [0, -7.24, 0.46] };
  b.muzzles.fore = { bone: "gun", at: [-0.08, -2.16, 0] };
}

export function optic(r: number, o: { deep?: number; ribs?: number } = {}): Solid {
  const k = r / 2.74,
    z = (o.deep ?? 1) * k;
  const tooth = (a: number, c: number, high: number): Solid =>
    lathe(
      poly([
        [a, -high * z, 0, 0.022 * k],
        [c, -0.07 * z],
        [c, 0.07 * z, 0, 0.022 * k],
        [a, high * z],
      ]),
      "z",
    );
  const band = (from: number, to: number, n: number, high: number): Solid =>
    add(
      ...Array.from({ length: n }, (_, i) =>
        tooth(
          (from + ((to - from) * i) / n) * k,
          (from + ((to - from) * (i + 1)) / n) * k,
          high + i * 0.02,
        ),
      ),
    );
  return add(
    fine(paint(add(band(1.78, 2.44, 4, 0.25), band(1.04, 1.72, 4, 0.17)), glass), 1),
    paint(
      lathe(
        poly([
          [1.0 * k, -0.07 * z],
          [2.44 * k, -0.07 * z],
          [2.44 * k, 0.07 * z],
          [1.0 * k, 0.07 * z],
        ]),
        "z",
      ),
      glass,
    ),
    paint(
      lathe(
        poly([
          [0, -0.46 * z],
          [0.24 * k, -0.45 * z, 0, 0.01],
          [0.42 * k, -0.4 * z],
          [0.44 * k, -0.33 * z],
          [0.7 * k, -0.24 * z, 0, 0.012],
          [0.95 * k, -0.08 * z],
          [0.95 * k, 0.08 * z],
          [0.7 * k, 0.24 * z, 0, 0.012],
          [0.44 * k, 0.33 * z],
          [0.42 * k, 0.4 * z],
          [0.24 * k, 0.45 * z, 0, 0.01],
          [0, 0.46 * z],
        ]),
        "z",
      ),
      warm,
    ),
    paint(
      lathe(
        poly([
          [0.92 * k, -0.28 * z],
          [1.05 * k, -0.28 * z, 0.02],
          [1.05 * k, 0.28 * z, 0.02],
          [0.92 * k, 0.28 * z],
        ]),
        "z",
      ),
      trim,
    ),
    paint(
      lathe(
        poly([
          [1.7 * k, -0.27 * z],
          [1.8 * k, -0.27 * z, 0.02],
          [1.8 * k, 0.27 * z, 0.02],
          [1.7 * k, 0.27 * z],
        ]),
        "z",
      ),
      trim,
    ),
    paint(
      wheelwise(
        move(box(0.04 * k + 0.008, 0.72 * k, 0.31 * z, 0.012), 0, 1.74 * k, 0),
        o.ribs ?? 8,
      ),
      trim,
    ),
  );
}
