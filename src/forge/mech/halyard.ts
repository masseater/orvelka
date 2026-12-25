import {
  all,
  along,
  burner,
  burners,
  carried,
  core,
  facing,
  facings,
  inset,
  lit,
  nuts,
  opposite,
  rod,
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
  ribbed3,
  shave,
  tag,
  through,
  toward,
  type Cage,
} from "#/forge/cage.ts";
import { HARD, M, hand, hose, hub, piston } from "#/forge/kit.ts";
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
import { add, cyl, fine, flip, move, paint, sym, tube, type Solid } from "#/forge/sdf.ts";
import { abdomen, flanks, hinge, skeleton } from "#/forge/skeleton.ts";
import { alongZ, held, turnX } from "#/forge/turnery.ts";
import { TAU } from "#/math.ts";
import type { V2, V3 } from "#/vec.ts";

const { main, second: coal, accent: red, frame, steel, rubber, eye, trim, gun } = M;

export const HALYARD = {
  ...HARD,
  [main]: { color: 0xe6e7e8, rough: 0.3, metal: 0 },
  [coal]: { color: 0x2a2d34, rough: 0.38, metal: 0.2 },
  [red]: { color: 0xc4281f, rough: 0.32, metal: 0 },
  [eye]: { color: 0xffb84a, rough: 0.2, metal: 0, glow: 1 },
};

const REACH: V3 = [0.883, 0, -0.469],
  ABEAM: V3 = [0.469, 0, 0.883],
  ROOT: V3 = [0.12, 0, 0.06];
const rig = (c: number, y: number, z: number): V3 => [
  ROOT[0] + REACH[0] * c + ABEAM[0] * z,
  y,
  ROOT[2] + REACH[2] * c + ABEAM[2] * z,
];
const rigged = (s: Solid): Solid => along(s, [0, 1, 0], ABEAM, ROOT);

export default function halyard(): Blueprint {
  const b = new Blueprint("halyard", 18.6, HALYARD);
  b.joint("pelvis", "root", [0, 10.232, 0]);
  b.joint("waist", "pelvis", [0, 0.75, 0]);
  b.joint("chest", "waist", [0, 0.917, 0]);
  b.joint("neck", "chest", [0, 2.501, -0.083]);
  b.joint("head", "neck", [0, 0.5, 0.067]);
  b.pair("pauldron", "chest", [1.834, 1.959, -0.083]);
  b.pair("shoulder", "chest", [2.626, 1.626, -0.083]);
  b.pair("elbow", "shoulder", [0.1, -2.209, 0]);
  b.pair("wrist", "elbow", [0, -2.167, 0.017]);
  b.pair("fingers", "wrist", [-0.05, -0.75, 0]);
  b.pair("tips", "fingers", [0, -0.584, 0]);
  b.pair("hip", "pelvis", [1.067, -0.333, 0]);
  b.pair("knee", "hip", [0.05, -4.501, 0.042]);
  b.pair("ankle", "knee", [0.05, -4.313, -0.083]);
  b.pair("toe", "ankle", [0, -0.684, 0.792]);
  b.pair("skirtF", "pelvis", [0.65, 0.417, 0.817]);
  b.pair("skirtS", "pelvis", [1.459, 0.375, 0]);
  b.joint("skirtB", "pelvis", [0, 0.375, -0.792]);
  b.pair("sail", "chest", [1.125, 2.292, -1.626]);
  b.pair("jib", "sail", [0.167, -0.292, -0.292]);
  b.joint("gun", "wristR", [0.417, -0.517, 0]);
  b.joint("blade", "wristR", [0.417, -0.517, 0]);
  b.joint("shield", "elbowL", [0.709, -1, 0]);
  skeleton(b, 0.96);
  hips(b);
  skirts(b);
  chest(b);
  back(b);
  helm(b);
  mainsail(b);
  jib(b);
  shoulders(b);
  arm(b);
  shield(b);
  thigh(b);
  shin(b);
  foot(b);
  rifle(b);
  sabre(b);
  return b;
}

function hips(b: Blueprint): void {
  const apron = chamfered(
    carve(
      {
        front: twin([
          [0.34, 0.5],
          [0.46, 0.12],
          [0.36, -0.5],
          [0.1, -1.36],
        ]),
        side: [
          [0.4, 0.5],
          [0.76, 0.5],
          [1.08, 0.06, 0.4],
          [1, -0.5, 0.4],
          [0.62, -1.36],
          [0.4, -1.36],
        ],
      },
      coal,
    ),
    0.04,
  );
  const [top, tip] = steps(apron, 0.045, through([0, 1, 0.35], [0, -0.44, 1]));
  b.armor(
    "pelvis",
    add(
      plated(facings(top!, [0.4, 0.1, 0.9], 0.06, 0.035), 0.024),
      plated(dye(tip!, all, red), 0.02),
      lit([0.045, 0.13], top!, [0, 0.8, 0.6], 0, 0, -0.03),
    ),
    { mat: coal, name: "apron" },
  );
  const rump = chamfered(
    carve(
      {
        front: twin([
          [0.62, 0.54],
          [0.84, 0.1],
          [0.6, -0.58],
          [0.26, -0.76],
        ]),
        side: [
          [-0.28, 0.54],
          [-0.88, 0.48],
          [-1.14, 0.02, 0.24],
          [-0.96, -0.58],
          [-0.68, -0.76],
          [-0.28, -0.76],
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
            [0.68, 0.92],
            [0.72, 0.68],
            [0.5, 0.08],
            [0.3, -0.04],
          ]),
          side: [
            [-0.2, 0.92],
            [0.68, 0.92],
            [0.86, 0.66, 0.4],
            [0.64, -0.04],
            [-0.2, -0.04],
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
          [-0.34, 0.16],
          [0.52, 0.16],
          [0.98, -0.7],
          [0.92, -1.7],
          [0.66, -2.05],
          [-0.22, -0.8],
        ],
        side: [
          [0, 0.16],
          [0.2, 0.14],
          [0.46, -0.56, 0.24],
          [0.22, -2.05],
          [0.04, -2.05],
          [-0.06, -0.56],
        ],
      },
      main,
      [0.24, 0, 0],
    ),
    0.04,
  );
  const [plate, hem] = strata(front, [0.818, 0.576, 0], 0.045, [main, red], -0.4),
    [upper, lower] = steps(plate!, 0.045, through([-0.3, 0.95, 0], [0.4, -0.5, 0]));
  b.armor(
    "skirtF",
    add(
      plated(facing(upper!, [0.2, 0, 1], 0.07, 0.035, 0.8, 0.1), 0.024),
      plated(facing(lower!, [0.2, 0, 1], 0.08, 0.035, 0.8, 0.1), 0.024),
      plated(hem!, 0.02),
      core(front, 0.09),
    ),
    { mat: main, name: "front" },
  );
  hinge(b, "skirtF", 0.36, -0.1, 0.1);
  const house = chamfered(
    carve(
      {
        front: [
          [0.04, 0.38],
          [0.42, 0.38],
          [0.84, -0.5],
          [0.96, -1.7],
          [0.74, -2.7],
          [0.46, -2.7],
          [0.1, -0.9],
        ],
        side: [
          [0.72, 0.38],
          [0.86, 0.1],
          [0.1, -2.3],
          [-0.3, -2.7],
          [-0.62, -2.5],
          [-1.12, -0.5],
          [-0.86, 0.38],
        ],
      },
      main,
    ),
    0.055,
  );
  const [panel, spar] = cleave(house, [0, -0.302, 0.953, 0.54], 0.045),
    leaves = strata(panel, [0, 0.953, 0.302], 0.05, [main, main, red, coal], -0.5, -1.5, -1.86);
  b.armor(
    "skirtS",
    add(
      plated(dye(spar, all, coal), 0.026),
      ...leaves.map((c, i) => plated(i < 2 ? facing(c, [1, 0, 0], 0.1, 0.045) : c, 0.028)),
      core(house, 0.1),
      nuts(leaves[0]!, [1, 0, 0], 0.18, 0.042),
    ),
    { mat: main, name: "side" },
  );
  skirtPin(b, 0.15, 0.46);
  const tail = chamfered(
    carve(
      {
        front: [
          [0.05, 0.2],
          [0.66, 0.2],
          [0.98, -0.44],
          [0.92, -1.3],
          [0.76, -1.62],
          [0.05, -0.4],
        ],
        side: [
          [0.12, 0.2],
          [-0.06, 0.2],
          [-0.5, -0.4],
          [-0.62, -1.1],
          [-0.5, -1.62],
          [0.06, -1.62],
        ],
      },
      coal,
    ),
    0.045,
  );
  b.armor(
    "skirtB",
    sym(
      add(
        ...strata(tail, [0.864, 0.503, 0], 0.045, [coal, red], -0.03).map((c, i) =>
          plated(i ? c : facing(c, [0, 0.2, -1], 0.09, 0.045), 0.024),
        ),
        core(tail, 0.08),
      ),
    ),
    { mat: coal, name: "stern" },
  );
  burners(b, "skirtB", [0.55, -1.767, -0.23], [0, -0.88, -0.48], 0.2, "back");
  hinge(b, "skirtB", 0.6, 0.06, 0.11);
}

function chest(b: Blueprint): void {
  const yoke = chamfered(
    carve(
      {
        front: twin([
          [1.1, 2.5],
          [1.96, 2.06],
          [2, 1.5],
          [0.26, 0.84],
        ]),
        side: [
          [-0.15, 2.56],
          [0.5, 2.5, 0.25],
          [1.96, 1.72, 0.5],
          [1.86, 0.84, 0.5],
          [-0.15, 0.84],
        ],
        top: twin([
          [0.2, 2.1],
          [1.42, 1.2],
          [1.98, 0.4],
          [1.98, -0.15],
        ]),
      },
      main,
    ),
    0.05,
  );
  const [middle, plate] = cleave(yoke, through([1, 0.1, 0], [0.24, 1.4, 1.6]), 0.05),
    keel = shave(middle, through([-1, 0.1, 0], [-0.215, 1.4, 1.6]));
  const [outer, inner] = cleave(plate, through([-0.75, 0.3, 0.4], [1.3, 1.9, 0.9]), 0.05);
  b.frame("chest", core(yoke, 0.15), { name: "cavity" });
  b.armor(
    "chest",
    add(plated(dye(keel, all, coal), 0.022), lit([0.055, 0.26], keel, [0, 0.55, 0.8], 0, 0, -0.02)),
    { mat: coal, name: "keel" },
  );
  b.armor(
    "chest",
    sym(
      add(
        plated(facing(inner, [0.3, 0.6, 0.7], 0.09, 0.045, 0.8, 0.14), 0.028),
        plated(facing(outer, [0.7, 0, 0.7], 0.08, 0.04, 0.6), 0.026),
        nuts(inner, [0.3, 0.6, 0.7], 0.19),
      ),
    ),
    { mat: main, name: "breast" },
  );
  const rib = chamfered(
    carve(
      {
        front: twin([
          [1.7, 1.6],
          [1.66, 1.06],
          [0.2, 0.34],
        ]),
        side: [
          [-0.1, 1.6],
          [1.5, 1.6, 0.4],
          [1.44, 0.34, 0.42],
          [-0.1, 0.34],
        ],
        top: twin([
          [0.24, 1.6],
          [1.2, 1],
          [1.7, 0.3],
          [1.7, -0.1],
        ]),
      },
      coal,
    ),
    0.045,
  );
  const intake = shave(rib, [-1, 0, 0, -0.12]);
  b.armor(
    "chest",
    sym(
      add(
        plated(dent(intake, toward([0.4, -0.1, 0.9], 0.8, 0.12), inset(0.07, 0.07, gun)), 0.024),
        vent([0.16, 0.42, 5, frame], intake, [0.4, 0, 0.9], 0.2, 0.06, -0.07),
      ),
    ),
    { mat: coal, name: "intakes" },
  );
  const low = chamfered(
    carve(
      {
        front: twin([
          [1.34, 1.1],
          [1.26, 0.56],
          [0.14, -0.06],
        ]),
        side: [
          [-0.1, 1.1],
          [1.24, 1.1, 0.4],
          [1.16, -0.06, 0.44],
          [-0.1, -0.06],
        ],
      },
      red,
    ),
    0.04,
  );
  b.armor("chest", plated(low, 0.024), { mat: red, name: "chevron" });
  const collar = chamfered(
    carve(
      {
        front: [
          [0.5, 1.95],
          [1.22, 1.86],
          [1.4, 2.5],
          [1.3, 2.74],
          [0.62, 2.42],
        ],
        side: [
          [1.12, 1.86],
          [1.06, 2.2],
          [0.5, 2.74],
          [-0.5, 2.74],
          [-0.96, 2.3],
          [-0.96, 1.86],
        ],
      },
      main,
    ),
    0.035,
  );
  const [aft, fore] = cleave(collar, through([0, 0.5, 1], [1, 2.6, -0.1]), 0.045);
  b.armor(
    "chest",
    sym(
      add(
        plated(facing(fore, [-0.1, 0.6, 0.8], 0.07, 0.035, 0.7, 0.08), 0.02),
        plated(dye(aft, all, coal), 0.02),
        core(collar, 0.06),
      ),
    ),
    { mat: main, name: "collar" },
  );
  flanks(
    b,
    [
      [0.46, 0.3],
      [0.86, 0.3],
      [1.66, 1.2],
      [1.66, 1.5],
      [0.46, 1.5],
    ],
    [
      [0.44, 0.3],
      [0.6, 1.5],
      [-0.7, 1.5],
      [-0.5, 0.3],
    ],
    [0.26, 0.32, 5],
  );
}

function back(b: Blueprint): void {
  const pack = chamfered(
    carve(
      {
        front: twin([
          [0.5, 2.56],
          [0.8, 2.1],
          [0.8, 0.9],
          [0.46, 0.2],
        ]),
        side: [
          [-0.4, 2.56],
          [-1.16, 2.5],
          [-1.56, 1.8, 0.16],
          [-1.5, 0.8],
          [-1, 0.2],
          [-0.4, 0.2],
        ],
      },
      coal,
    ),
    0.065,
  );
  const [low, high] = cleave(pack, through([0, 1, 0.2], [0, 1.34, -1.5]), 0.05);
  b.armor(
    "chest",
    add(
      plated(dent(high, toward([0, 0.1, -1], 0.86, 0.2), inset(0.09, 0.045)), 0.03),
      plated(dent(dye(low, all, main), toward([0, -0.1, -1], 0.86, 0.2), inset(0.09, 0.045)), 0.03),
      core(pack, 0.09),
      lit([0.05, 0.24], high, [0, 0.1, -1], 0, 0, -0.03),
    ),
    { mat: coal, name: "pack" },
  );
  const pod = chamfered(
    carve(
      {
        front: [
          [0.14, 0.9],
          [0.86, 0.9],
          [1.02, 0.4],
          [0.92, 0],
          [0.08, 0],
        ],
        side: [
          [-0.9, 0.9],
          [-1.3, 0.9],
          [-1.86, 0.36],
          [-1.88, 0],
          [-1, 0],
        ],
      },
      coal,
    ),
    0.05,
  );
  b.armor(
    "chest",
    sym(
      add(
        plated(dent(pod, [0, 0.6, -0.8], inset(0.09, 0.05)), 0.028),
        vent([0.2, 0.22, 4, frame], pod, [0, 0.6, -0.8], 0, 0, -0.05),
      ),
    ),
    { mat: coal, name: "pods" },
  );
  burners(b, "chest", [0.483, -0.292, -1.75], [0, -0.81, -0.58], 0.367, "back");
  b.frame(
    "chest",
    add(
      paint(move(cyl(0.24, -1.1, 1.1, "x", 0.03), 0, 2.292, -1.5), frame),
      sym(
        add(
          move(hub(0.4, 0.4, { mat: frame, cap: trim, n: 8 }), 1.02, 2.292, -1.56),
          hose(
            [
              [0.5, 1.9, -1.4],
              [0.8, 1.5, -1.6],
              [1, 1.9, -1.6],
            ],
            0.08,
          ),
        ),
      ),
    ),
    { name: "yard" },
  );
}

function helm(b: Blueprint): void {
  const whole = chamfered(
    carve(
      {
        front: twin([
          [0.1, 1.26],
          [0.42, 1.12],
          [0.64, 0.72],
          [0.58, 0.1],
          [0.26, -0.36],
        ]),
        side: [
          [-1.08, 0.62],
          [-1, 1],
          [-0.5, 1.26],
          [0.1, 1.24],
          [1.46, 0.66],
          [1.4, 0.42],
          [0.72, -0.36],
          [-0.2, -0.36],
        ],
        top: twin([
          [0.04, 1.48],
          [0.52, 0.7],
          [0.64, 0.1],
          [0.5, -0.76],
          [0.18, -1.1],
        ]),
      },
      main,
    ),
    0.026,
  );
  const crown = shave(whole, [0, -0.96, -0.28, -0.885]),
    under = shave(whole, [0, 0.96, 0.28, 0.79]);
  const [behind, before] = cleave(crown, through([0, 0.5, 1], [0, 1, -0.24]), 0.035),
    [chin, jaw] = cleave(under, through([0, 0.94, -0.34], [0, -0.1, 0.9]), 0.03);
  crownPlates(b, [behind, before], [0.45, 0.75, 0.45], 0.1, [main, coal]);
  visor(b, whole, [0, 0, -1, -0.42], [0, 0.96, 0.28, 0.9], [0, -0.96, -0.28, -0.775]);
  const grille = [1, -1].reduce(
    (c, k) => dent(c, toward([0.75 * k, -0.2, 0.62], 0.8, 0.05), { w: 0.06, deep: 0.06, ink: gun }),
    jaw,
  );
  b.armor(
    "head",
    add(
      plated(grille, 0.012),
      plated(dye(chin, all, coal), 0.012),
      sym(add(vent([0.11, 0.2, 4, frame], jaw, [0.75, -0.2, 0.62], 0.02, 0, -0.045))),
    ),
    { mat: main, h: 0.015, name: "jaw" },
  );
  b.armor("head", sym(move(hub(0.19, 0.14, { mat: frame, cap: trim, n: 6 }), 0.62, 0.42, -0.3)), {
    mat: frame,
    h: 0.016,
    name: "ears",
  });
  const pod = chamfered(
    carve(
      {
        front: [
          [0.6, 1.02],
          [0.84, 0.98],
          [0.88, 0.68],
          [0.6, 0.64],
        ],
        side: [
          [0.3, 0.98],
          [0.42, 0.78],
          [0.28, 0.66],
          [-0.6, 0.66],
          [-0.78, 0.92],
          [-0.56, 1.04],
        ],
      },
      coal,
    ),
    0.022,
  );
  b.armor("head", plated(dent(pod, [0, 0, 1], { w: 0.04, deep: 0.05, ink: eye }), 0.012), {
    mat: coal,
    h: 0.016,
    name: "finder",
  });
  b.armor(
    "head",
    add(
      tube(
        [
          [-0.74, 0.5, -0.3],
          [-0.8, 0.8, -0.56],
          [-0.84, 2.4, -1.5],
        ],
        0.034,
        { taper: 0.016 },
      ),
      plated(
        chamfered(
          carve(
            {
              front: [
                [-0.86, 0.9],
                [-0.64, 0.9],
                [-0.64, 0.4],
                [-0.86, 0.4],
              ],
              side: [
                [-0.06, 0.4],
                [-0.04, 0.64],
                [-0.54, 0.94],
                [-0.7, 0.86],
                [-0.54, 0.4],
              ],
            },
            coal,
          ),
          0.02,
        ),
        0.01,
      ),
    ),
    { mat: coal, h: 0.014, name: "aerial" },
  );
  const crest = chamfered(
    carve(
      {
        front: twin([
          [0.02, 1.96],
          [0.085, 0.7],
        ]),
        side: [
          [1.34, 0.7],
          [1.2, 0.86],
          [-1.6, 1.96],
          [-1.78, 1.88],
          [-0.96, 0.98],
          [0.6, 0.7],
        ],
      },
      red,
    ),
    0.014,
  );
  const [plume, root] = cleave(crest, through([0, 0.4, 1], [0, 1.4, -0.5]), 0.03);
  b.armor("head", add(plated(root, 0.01), plated(plume, 0.01)), {
    mat: red,
    h: 0.016,
    name: "crest",
  });
}

const RISE: V3 = [-0.482, 0.876, 0];
const board = (
  outline: readonly (readonly [number, number])[],
  ink: number,
  z = 0,
  t = 0.1,
): Cage => {
  const y = outline.map((q) => q[1]),
    top = Math.max(...y),
    low = Math.min(...y);
  return chamfered(
    carve(
      {
        front: outline,
        side: [
          [z - t, top],
          [z + t, top],
          [z + t, low],
          [z - t, low],
        ],
      },
      ink,
    ),
    0.04,
  );
};
function mainsail(b: Blueprint): void {
  const kite = board(
    [
      [0.12, 0.3],
      [2, 2.7],
      [4.1, -4.2],
      [3.1, -7.6],
      [0.36, -2.3],
    ],
    main,
  );
  const both = (c: Cage, w: number): Cage =>
    dent(dent(c, [0, 0, -1], inset(w, 0.045)), [0, 0, 1], inset(w, 0.045));
  const notch: ReturnType<typeof through>[] = [
    [0, 0, 0, 1],
    [0, 0, 0, 1],
    [-0.844, -0.537, 0, 0.26],
    [-0.96, -0.281, 0, -0.616],
  ];
  const [head, band, belly, foot] = strata(
    kite,
    RISE,
    0.06,
    [main, red, main, coal],
    -1,
    -2.1,
    -4.7,
  ).map((c, i) => both(i > 1 ? shave(c, notch[i]!) : c, 0.15));
  b.armor(
    "sail",
    rigged(
      add(
        plated(head!, 0.028),
        plated(band!, 0.028),
        plated(foot!, 0.028),
        nuts(head!, [0, 0, -1], 0.26, 0.045),
        ...[head!, band!, foot!].map((c) => core(c, 0.05)),
      ),
    ),
    { mat: main, h: 0.022, name: "panels" },
  );
  const no = carried(
      tag(belly!, [0, 0, -1], "num/k/01", 1.05, -0.24, -0.06),
      [0, 1, 0],
      ABEAM,
      ROOT,
    ),
    sign = carried(tag(belly!, [0, 0, -1], "anchor/k", 1.05, -0.24, -0.06), [0, 1, 0], ABEAM, ROOT);
  b.armor("sailL", rigged(add(plated(belly!, 0.028), core(belly!, 0.05))), {
    mat: main,
    h: 0.022,
    name: "belly",
    marks: [no],
  });
  b.armor("sailR", flip(rigged(add(plated(belly!, 0.028), core(belly!, 0.05)))), {
    mat: main,
    h: 0.022,
    name: "belly",
    marks: [opposite(sign)],
  });
  const yard = chamfered(
    carve(
      {
        front: [
          [-0.41, -0.05],
          [2.17, 3.02],
          [2.29, 2.93],
          [-0.09, -0.3],
        ],
        side: [
          [-0.26, -0.3],
          [0.24, -0.3],
          [0.1, 3.02],
          [-0.1, 3.02],
        ],
      },
      coal,
    ),
    0.035,
  );
  const mast = chamfered(
    carve(
      {
        front: [
          [-0.26, 0.4],
          [0.1, 0.4],
          [0.38, -2.4],
          [0.3, -3.3],
          [0.16, -3.3],
          [-0.04, -2.2],
        ],
        side: [
          [-0.24, 0.4],
          [0.22, 0.4],
          [0.16, -3.3],
          [-0.12, -3.3],
          [-0.24, -2],
        ],
      },
      coal,
    ),
    0.035,
  );
  const batten = (s: number, l: number, from = -0.1): Solid =>
    plated(
      chamfered(
        carve(
          {
            front: [
              [from, s + 0.55 * from - 0.1],
              [from, s + 0.55 * from + 0.09],
              [l, s + 0.55 * l + 0.05],
              [l + 0.1, s + 0.55 * l + 0.02],
              [l * 0.6, s + 0.33 * l - 0.1],
            ],
            side: [
              [-0.2, 9],
              [0.17, 9],
              [0.17, -9],
              [-0.2, -9],
            ],
          },
          coal,
        ),
        0.02,
      ),
      0.012,
    );
  b.armor(
    "sail",
    rigged(
      add(
        ...steps(yard, 0.05, through([0.62, 0.784, 0], [1.2, 1.6, 0])).map((c) => plated(c, 0.02)),
        plated(mast, 0.02),
        batten(-1.14, 2.76),
        batten(-2.4, 3.1),
        batten(-5.37, 3.78, 2),
      ),
    ),
    { mat: coal, h: 0.022, name: "spars" },
  );
  const pod = chamfered(
    carve(
      {
        front: [
          [2.1, -4.36],
          [3.74, -3.52],
          [3.94, -4.2],
          [3.1, -7.2],
          [2.9, -7.1],
        ],
        side: [
          [-0.06, -3.5],
          [-0.24, -3.5],
          [-0.86, -5.3],
          [-0.86, -5.5],
          [-0.06, -6.8],
        ],
      },
      coal,
    ),
    0.045,
  );
  b.armor(
    "sail",
    rigged(
      add(
        plated(dent(pod, [0, 0.4, -0.9], inset(0.12, 0.05)), 0.028),
        vent([0.5, 0.42, 6, frame], pod, [0, 0.4, -0.9], -0.1, 0.1, -0.05),
      ),
    ),
    { mat: coal, h: 0.022, name: "thruster pod" },
  );
  const jet: V3 = [REACH[0] * 0.3 - ABEAM[0] * 0.75, -0.55, REACH[2] * 0.3 - ABEAM[2] * 0.75];
  for (const c of [2.74, 3.36]) burner(b, "sail", rig(c, -5.94, -0.8), jet, 0.267, "sail");
  b.frame(
    "sail",
    add(
      move(hub(0.34, 0.5, { mat: frame, cap: trim, n: 6 }), 0.02, 0, 0.1),
      piston([0, -0.2, 0.1], rig(0.9, -2.4, -0.2), 0.09),
    ),
    { h: 0.022, name: "yard" },
  );
}

function jib(b: Blueprint): void {
  const blade = board(
      [
        [-0.3, 0.6],
        [-0.05, 0.75],
        [0.62, -1.8],
        [0.7, -4.2],
        [0.36, -5.9],
        [0.04, -5],
        [-0.34, -1.8],
      ],
      coal,
      -0.22,
    ),
    [high, low] = strata(blade, RISE, 0.05, [coal, red], -3.9);
  b.armor(
    "jib",
    rigged(
      add(
        plated(dent(high!, [0, 0, -1], inset(0.12, 0.04)), 0.024),
        plated(low!, 0.022),
        core(blade, 0.05),
      ),
    ),
    { mat: coal, h: 0.022, name: "feather" },
  );
  b.frame(
    "jib",
    add(
      rigged(lit([0.05, 0.6], high!, [0, 0, -1], 0.02, 0.1, -0.03)),
      paint(move(cyl(0.12, -0.2, 0.2, "x", 0.02), 0, 0.1, 0.1), frame),
    ),
    { h: 0.02, name: "light" },
  );
}

function shoulders(b: Blueprint): void {
  const cap = chamfered(
    carve(
      {
        front: [
          [-0.46, 0.5],
          [1.44, 1.62],
          [1.6, 1.56],
          [1.66, 0.8],
          [1.3, 0.24],
          [-0.4, 0.18],
        ],
        side: [
          [1.12, 0.18],
          [1.3, 0.5],
          [0.9, 0.98],
          [-0.5, 1.62],
          [-1, 1.56],
          [-1.28, 0.9],
          [-1, 0.18],
        ],
      },
      main,
    ),
    0.05,
  );
  const [outer, inner] = cleave(cap, through([-0.9, -0.4, 0], [0.16, 0.5, 0]), 0.05),
    [roof, brow] = steps(outer, 0.045, through([0, 0.9, -0.44], [0, 0.72, 1.1]));
  b.armor(
    "pauldron",
    add(
      plated(
        dent(facing(roof!, [-0.4, 0.8, 0.44], 0.1, 0.045, 0.8, 0.2), [0, -1, 0], {
          w: 0.1,
          deep: 0.16,
          ink: gun,
        }),
        0.028,
      ),
      plated(dye(inner, all, coal), 0.026),
      plated(dye(brow!, all, coal), 0.024),
      nuts(roof!, [-0.4, 0.8, 0.44], 0.2),
    ),
    { mat: main, name: "cap" },
  );
  const wall = chamfered(
    carve(
      {
        side: [
          [-0.95, 1.86],
          [-0.68, 1.88],
          [1.2, 0.78],
          [1.28, 0.44],
          [0.1, -1.5],
          [-0.2, -1.56],
          [-1.14, 0.3],
        ],
        front: [
          [1.6, 1.88],
          [1.9, 1.88],
          [2.12, 0.7],
          [1.96, -1.56],
          [1.74, -1.56],
          [1.62, 0.3],
        ],
      },
      main,
    ),
    0.045,
  );
  const layers = strata(wall, [0, 0.865, 0.502], 0.05, [coal, main, red, main], 1, -0.26, -0.62);
  b.armor(
    "pauldron",
    add(
      ...layers.map((c, i) => plated(i === 1 ? facing(c, [1, 0, 0], 0.11, 0.045) : c, 0.026)),
      core(wall, 0.07),
      nuts(layers[1]!, [1, 0, 0], 0.2),
    ),
    { mat: main, name: "wall" },
  );
  b.frame(
    "pauldron",
    add(
      paint(move(cyl(0.32, -0.1, 0.94, "x", 0.04), 0, -0.3, 0), frame),
      lit([0.05, 0.2], brow!, [0.1, 0, 1], 0, 0, -0.02),
      plated(
        chamfered(
          carve(
            {
              front: [
                [0, 0.3],
                [1.66, 0.3],
                [1.72, -0.2],
                [1.5, -0.4],
                [0.2, -0.1],
              ],
              side: [
                [-0.8, 0.3],
                [0.74, 0.3],
                [0.64, -0.4],
                [-0.7, -0.4],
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
          [-0.3, -0.46],
          [0.36, -0.46],
          [0.48, -1],
          [0.4, -1.78],
          [-0.22, -1.78],
          [-0.34, -1],
        ],
        side: [
          [-0.36, -0.46],
          [0.36, -0.46],
          [0.46, -1],
          [0.36, -1.78],
          [-0.36, -1.78],
          [-0.46, -1],
        ],
      },
      coal,
    ),
    0.055,
  );
  upperArm(b, upper, coal, 0.08);
  const fore = chamfered(
    carve(
      {
        front: twin([
          [0.36, -0.3],
          [0.47, -0.76],
          [0.56, -1.46],
          [0.45, -1.96],
        ]),
        side: [
          [-0.42, -0.3],
          [0.42, -0.3],
          [0.54, -0.8, 0.2],
          [0.57, -1.46, 0.2],
          [0.43, -1.96],
          [-0.43, -1.96],
          [-0.59, -1.4],
          [-0.53, -0.7],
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
    through([0, 1, -0.34], [0, -0.74, 0]),
    through([0, 1, -0.34], [0, -1.62, 0]),
  );
  const fin = chamfered(
    carve(
      {
        side: [
          [0.42, -1.5],
          [0.3, -0.9],
          [-1.3, 0.34],
          [-1.44, 0.24],
          [-1.1, -0.7],
          [-0.4, -1.7],
        ],
        front: [
          [-0.5, 0.34],
          [-0.62, 0.34],
          [-0.82, -1],
          [-0.74, -1.7],
          [-0.5, -1.7],
        ],
      },
      main,
    ),
    0.03,
  );
  b.armor(
    "elbowR",
    add(
      ...strata(fin, [0, 0.79, 0.613], 0.045, [coal, main, red], -0.72, -1.24).map((c) =>
        plated(c, 0.02),
      ),
    ),
    { mat: main, h: 0.02, name: "fin" },
  );
  hand(b, { k: 0.84, back: main });
}

function shield(b: Blueprint): void {
  const kite = chamfered(
    carve(
      {
        side: [
          [0.95, 1.5],
          [0.7, 1.9],
          [-0.9, 1],
          [-1.15, 0.5],
          [-0.35, -3.1],
          [0, -3.4],
          [0.25, -3.1],
          [1.02, 0.9],
        ],
        front: [
          [0.06, 1.9],
          [0.3, 1.9, 0.16],
          [0.46, 0.4, 0.16],
          [0.3, -3.4],
          [0.06, -3.4],
        ],
      },
      main,
    ),
    0.045,
  );
  const [spar, body, band, low, tip] = strata(
    kite,
    [0, 0.871, -0.49],
    0.05,
    [coal, main, red, main, coal],
    1.02,
    -0.42,
    -0.84,
    -2.02,
  );
  const face = (c: Cage): Cage => facing(c, [1, 0, 0], 0.1, 0.04);
  b.armor(
    "shield",
    add(
      plated(spar!, 0.024),
      plated(face(body!), 0.026),
      plated(band!, 0.024),
      plated(face(low!), 0.026),
      plated(tip!, 0.022),
      core(kite, 0.07),
      nuts(body!, [1, 0, 0.2], 0.2, 0.042),
    ),
    { mat: main, h: 0.022, name: "shield" },
  );
  b.frame(
    "shield",
    add(
      paint(add(...[0.3, -0.7].map((y) => move(cyl(0.12, -0.36, 0.1, "x", 0.02), 0, y, 0))), frame),
      lit([0.045, 0.3], body!, [1, 0, 0.2], 0, 0, -0.03),
    ),
    { name: "bracket" },
  );
}

function thigh(b: Blueprint): void {
  const blank = chamfered(
    carve(
      {
        front: [
          [-0.46, -0.42],
          [0.5, -0.36],
          [0.86, -1.2],
          [0.72, -3],
          [0.46, -3.82],
          [-0.28, -3.82],
          [-0.46, -3],
          [-0.56, -1.1],
        ],
        side: [
          [-0.5, -0.42],
          [0.54, -0.36],
          [0.94, -1.3, 0.34],
          [0.76, -3.2, 0.34],
          [0.46, -3.82],
          [-0.34, -3.82],
          [-0.52, -3],
          [-0.6, -1.3],
        ],
      },
      main,
      [0.06, 0, 0],
    ),
    0.055,
  );
  thighPlates(b, blank, [main, coal], 0.09, through([0.42, 0.91, 0], [0.3, -1.16, 0]));
}

const sheave = (r: number, w: number): Solid => {
  const disc = (y0: number, y1: number, r0: number, r1: number, ink: number): Solid =>
    plated(
      rod(
        [
          [y0, r0],
          [y1, r1],
        ],
        ink,
        12,
      ),
      0.022,
    );
  return turnX(
    add(
      disc(-w / 2, -w / 2 + 0.12, r, r, coal),
      disc(-w / 2 + 0.12, w / 2 - 0.12, r * 0.84, r * 0.84, red),
      disc(w / 2 - 0.12, w / 2, r, r * 0.94, coal),
      disc(w / 2, w / 2 + 0.05, r * 0.72, r * 0.68, main),
      disc(w / 2 + 0.05, w / 2 + 0.16, r * 0.36, r * 0.28, red),
    ),
  );
};
function shin(b: Blueprint): void {
  const cap = chamfered(
    carve(
      {
        front: twin([
          [0.1, 1.24],
          [0.54, 0.34],
          [0.46, -0.36],
          [0.12, -0.94],
        ]),
        side: [
          [0.42, 1.24],
          [0.62, 1.24],
          [1.28, 0.16, 0.5],
          [1.02, -0.94, 0.5],
          [0.6, -0.94],
          [0.4, 0],
        ],
      },
      main,
    ),
    0.04,
  );
  const [chin, spear] = cleave(cap, through([0, 1, 0.4], [0, -0.1, 1]), 0.045);
  b.armor(
    "knee",
    add(
      plated(facings(spear, [0.45, 0.3, 0.85], 0.07, 0.035, 0.85, 0.1), 0.024),
      plated(dye(chin, all, coal), 0.022),
      core(cap, 0.08),
      nuts(spear, [1, 0.2, 0.2], 0.12, 0.04),
    ),
    { mat: main, name: "knee" },
  );
  const shell = chamfered(
    carve(
      {
        front: twin([
          [0.44, -0.56],
          [0.76, -1.42],
          [0.7, -2.24],
          [0.38, -3.88],
        ]),
        side: [
          [-0.4, -0.56],
          [0.54, -0.6],
          [1, -1.5, 0.5],
          [0.9, -2.3, 0.5],
          [0.42, -3.88],
          [-0.32, -3.88],
          [-0.68, -3],
          [-1.02, -2.1],
          [-0.98, -1.3],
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
    [main, coal, main],
    through([0, 0.22, 1], [0, -2, -0.2]),
    through([0.42, 0.91, 0], [0.03, -2.86, 0]),
  );
  const boost = chamfered(
    carve(
      {
        front: twin([
          [0.22, -1.2],
          [0.36, -1.6],
          [0.34, -2.9],
        ]).map(([x, y]): [number, number] => [x + 0.033, y]),
        side: [
          [-0.6, -1.2],
          [-0.94, -1.2],
          [-1.28, -1.8],
          [-1.26, -2.9],
          [-0.6, -2.9],
        ],
      },
      coal,
    ),
    0.04,
  );
  booster(b, boost, coal, [0.18, 0.36]);
  burner(b, "knee", [0.033, -3.3015, -0.984], [0, -0.94, -0.34], 0.233, "leg");
  const knee: V3 = [0.92, 0, 0],
    foot: V3 = [0.86, -4.2, -0.08],
    line = (k: number): Solid =>
      paint(
        tube(
          [
            [knee[0], -0.1, 0.78 * k],
            [foot[0], foot[1] + 0.05, foot[2] + 0.56 * k],
          ],
          0.11,
        ),
        red,
      );
  b.armor(
    "knee",
    add(move(sheave(0.94, 0.5), ...knee), move(sheave(0.7, 0.44), ...foot), line(1), line(-1)),
    { mat: coal, name: "sheaves" },
  );
}

function foot(b: Blueprint): void {
  const guard = chamfered(
    carve(
      {
        front: twin([
          [0.16, 0.74],
          [0.5, 0.12],
          [0.46, -0.34],
          [0.2, -0.58],
        ]),
        side: [
          [0.5, 0.7],
          [0.66, 0.7],
          [1.12, -0.08, 0.44],
          [1.1, -0.58],
          [0.46, -0.58],
        ],
      },
      main,
    ),
    0.04,
  );
  instep(b, guard, [main, coal], through([0, 1, 0.5], [0, -0.14, 1.06]));
  const heel = chamfered(
    carve(
      {
        front: twin([
          [0.26, 0],
          [0.44, -0.44],
          [0.32, -0.92],
        ]),
        side: [
          [-0.24, 0],
          [-0.62, -0.1],
          [-1.36, -0.92],
          [-0.8, -0.92],
          [-0.04, -0.52],
        ],
      },
      coal,
    ),
    0.045,
  );
  const pad = carve(
    {
      front: twin([
        [0.29, -0.86],
        [0.27, -1.08],
      ]),
      side: [
        [-1.3, -0.86],
        [-1.22, -1.08],
        [-0.76, -1.08],
        [-0.74, -0.86],
      ],
    },
    rubber,
  );
  heelPlates(b, heel, pad, coal);
  const plan: V2[] = [
    [0.06, -0.4],
    [0.5, -0.42],
    [0.76, 0.2],
    [0.64, 1.3],
    [0.42, 1.74],
    [0.3, 1.72],
    [0.06, 0.62],
  ];
  const prong = chamfered(
    carve(
      {
        front: [
          [0.06, 0.44],
          [0.28, 0.44],
          [0.72, 0.02],
          [0.76, -0.2],
          [0.06, -0.2],
        ],
        side: [
          [-0.42, 0.36],
          [-0.14, 0.44],
          [0.9, 0.16],
          [1.76, -0.12],
          [1.74, -0.2],
          [-0.42, -0.2],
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
        [0.08, -0.16],
        [0.72, -0.16],
        [0.68, -0.4],
        [0.08, -0.4],
      ],
      side: [
        [-0.38, -0.16],
        [-0.34, -0.4],
        [1.5, -0.4],
        [1.7, -0.16],
      ],
      top: plan.map(([x, z]): V2 => [x, z - 0.05]),
    },
    rubber,
  );
  forkedToe(b, prong, sole, [main, coal], 0.74);
}

function sabre(b: Blueprint): void {
  const six = (list: readonly (readonly [z: number, r: number])[], ink: number): Cage =>
    ribbed3(
      list.map(([at, r]) => ({
        at,
        p: Array.from({ length: 8 }, (_, i): V2 => [
          Math.sin(((i + 0.5) * TAU) / 8) * r,
          Math.cos(((i + 0.5) * TAU) / 8) * r,
        ]),
      })),
      "z",
      ink,
    );
  const guard = chamfered(
    carve(
      {
        side: [
          [0.3, 0.5],
          [0.5, 0.56],
          [0.62, 0.3],
          [0.62, -0.3],
          [0.5, -0.56],
          [0.3, -0.5],
        ],
        front: twin([
          [0.1, 0.56],
          [0.2, 0.3],
          [0.2, -0.3],
          [0.1, -0.56],
        ]),
      },
      main,
    ),
    0.03,
  );
  b.armor(
    "blade",
    add(
      plated(guard, 0.016),
      plated(
        six(
          [
            [0.56, 0.22],
            [0.8, 0.2],
            [0.85, 0.14],
          ],
          coal,
        ),
        0.014,
      ),
      plated(
        six(
          [
            [-1.3, 0.12],
            [-1.2, 0.19],
            [-1.02, 0.17],
          ],
          red,
        ),
        0.014,
      ),
    ),
    { mat: main, h: 0.018, name: "hilt" },
  );
  b.frame(
    "blade",
    add(
      alongZ(
        [
          [0, -1.04],
          [0.14, -1.04],
          [0.15, -0.3, 0, 0.015],
          [0.14, 0.34],
          [0, 0.34],
        ],
        rubber,
      ),
      alongZ(
        [
          [0, 0.82],
          [0.1, 0.82],
          [0.1, 0.88],
          [0, 0.88],
        ],
        eye,
      ),
      alongZ(
        [
          [0.13, 0.1],
          [0.18, 0.1, 0.01],
          [0.18, 0.18, 0.01],
          [0.13, 0.18],
        ],
        steel,
      ),
    ),
    { h: 0.018, name: "grip" },
  );
  b.muzzles.blade = { bone: "blade", at: [0, 0, 0.8503] };
}

function rifle(b: Blueprint): void {
  const grip = (s: Solid): Solid => held(s, 0.46);
  const scope = chamfered(
    carve(
      {
        side: [
          [-0.6, 0.66],
          [-0.46, 0.98],
          [0.5, 1.04],
          [0.76, 0.8],
          [0.6, 0.62],
          [-0.46, 0.6],
        ],
        front: twin([
          [0.1, 1.04],
          [0.2, 0.9],
          [0.2, 0.72],
          [0.1, 0.6],
        ]),
      },
      coal,
    ),
    0.025,
  );
  b.frame(
    "gun",
    grip(
      add(
        ...scoped(scope),
        handle(
          [
            [-0.26, -0.34],
            [0.18, -0.34],
            [0.06, -1],
            [-0.3, -1],
          ],
          0.13,
        ),
        triggerGuard([
          [0, -0.38, 0.5],
          [0, -0.66, 0.46],
          [0, -0.7, 0.2],
          [0, -0.62, 0.06],
        ]),
        handle(
          [
            [0.72, -0.44],
            [1.36, -0.44],
            [1.2, -1.12],
            [0.62, -1.2],
          ],
          0.17,
          gun,
        ),
      ),
    ),
    { h: 0.018, name: "grip and scope" },
  );
  const body = chamfered(
    carve(
      {
        side: [
          [-1.3, 0.04],
          [-1.1, 0.42],
          [1.5, 0.52],
          [2.4, 0.32],
          [2.4, -0.26],
          [1.3, -0.5],
          [-0.8, -0.4],
        ],
        front: twin([
          [0.14, 0.52],
          [0.3, 0.32],
          [0.3, -0.3],
          [0.16, -0.5],
        ]),
      },
      main,
    ),
    0.04,
  );
  const lean = (z: number): ReturnType<typeof through> => through([0, -0.42, -0.91], [0, 0, z]),
    [heel, middle, nose] = steps(body, 0.04, lean(-0.56), lean(1.36));
  b.armor(
    "gun",
    grip(
      add(
        plated(dye(heel!, all, coal), 0.02),
        plated(
          dent(dent(middle!, [1, 0, 0], inset(0.07, 0.035)), [-1, 0, 0], inset(0.07, 0.035)),
          0.024,
        ),
        plated(dye(nose!, all, red), 0.022),
        core(body, 0.06),
      ),
    ),
    {
      mat: main,
      h: 0.02,
      name: "receiver",
      marks: [1, -1].map((s) => ({
        key: "text/k/HALYARD",
        at: [0.3 * s, -0.4, 0.5] as V3,
        n: [s, 0, 0] as V3,
        w: 0.9,
        turn: 90 * s,
      })),
    },
  );
  const jacket = chamfered(
    carve(
      {
        side: [
          [2.2, -0.2],
          [2.2, 0.26],
          [4.96, 0.2],
          [4.96, -0.18],
        ],
        front: twin([
          [0.1, 0.26],
          [0.2, 0.14],
          [0.2, -0.12],
          [0.1, -0.2],
        ]),
      },
      coal,
    ),
    0.025,
  );
  b.armor(
    "gun",
    grip(
      add(
        ...steps(jacket, 0.05, lean(3.04), lean(3.94)).map((c) =>
          plated(
            dent(dent(c, [1, 0, 0], { w: 0.05, deep: 0.05, ink: gun }), [-1, 0, 0], {
              w: 0.05,
              deep: 0.05,
              ink: gun,
            }),
            0.014,
          ),
        ),
        core(jacket, 0.05),
      ),
    ),
    { mat: coal, h: 0.018, name: "jacket" },
  );
  const fin = chamfered(
    carve(
      {
        side: [
          [0.9, 0.46],
          [2, 0.98],
          [2.24, 0.98],
          [4.3, 0.24],
          [4.1, 0.16],
          [1, 0.4],
        ],
        front: twin([
          [0.02, 0.98],
          [0.06, 0.2],
        ]),
      },
      main,
    ),
    0.014,
  );
  const [tail, lead] = cleave(fin, lean(2.3), 0.04);
  b.armor("gun", grip(add(plated(dye(tail, all, red), 0.01), plated(lead, 0.01))), {
    mat: main,
    h: 0.016,
    name: "lateen",
  });
  const lamp = chamfered(
    carve(
      {
        side: [
          [4.86, -0.22],
          [4.86, 0.26],
          [5.5, 0.4],
          [5.96, 0.3],
          [5.96, -0.26],
          [5.5, -0.36],
        ],
        front: twin([
          [0.14, 0.4],
          [0.36, 0.2],
          [0.36, -0.16],
          [0.14, -0.36],
        ]),
      },
      main,
    ),
    0.03,
  );
  const [cowl, hood] = steps(lamp, 0.04, lean(5.36));
  b.armor(
    "gun",
    grip(
      add(
        plated(dye(cowl!, all, coal), 0.018),
        plated(
          dent(hood!, [0, 0, 1], {
            w: 0.06,
            deep: 0.14,
            ink: gun,
            next: { w: 0.05, deep: -0.06, ink: eye },
          }),
          0.018,
        ),
        core(lamp, 0.07),
      ),
    ),
    { mat: main, h: 0.018, name: "lamp" },
  );
  const butt = chamfered(
    carve(
      {
        side: [
          [-2.47, 0.38],
          [-1.5, 0.36],
          [-1.06, 0.12],
          [-1.1, -0.1],
          [-2.16, -0.72],
          [-2.47, -0.64],
        ],
        front: twin([
          [0.1, 0.38],
          [0.18, 0.1],
          [0.18, -0.46],
          [0.1, -0.72],
        ]),
      },
      main,
    ),
    0.035,
  );
  const [plate, stock] = cleave(butt, through([0, 0.2, 1], [0, 0, -2.2]), 0.04);
  b.armor(
    "gun",
    grip(
      add(
        plated(
          dent(dent(stock, [1, 0, 0], { w: 0.09, deep: 0.05, ink: gun }), [-1, 0, 0], {
            w: 0.09,
            deep: 0.05,
            ink: gun,
          }),
          0.02,
        ),
        plated(dye(plate, all, coal), 0.02),
      ),
    ),
    { mat: main, h: 0.02, name: "stock" },
  );
  b.muzzles.gun = { bone: "gun", at: [0, -5.96, 0.4585] };
}

export function wingSail(b: Blueprint): void {
  const wing = chamfered(
    carve(
      {
        top: [
          [0.12, 1.6],
          [0.26, 1.6],
          [1.3, -0.7],
          [1.22, -1.36],
          [0.12, -0.72],
        ],
        front: [
          [0.12, 0.09],
          [1.3, 0.12],
          [1.3, 0.04],
          [0.12, -0.09],
        ],
      },
      main,
    ),
    0.02,
  );
  const cut = (x: number): ReturnType<typeof through> => through([-0.91, 0, 0.42], [x, 0, 0]),
    [root, middle, tip] = steps(wing, 0.05, cut(0.46), cut(0.84));
  b.frame(
    "fin",
    add(
      sym(
        add(
          plated(root!, 0.014),
          move(plated(dye(middle!, all, red), 0.014), 0.02, 0, -0.08),
          move(plated(tip!, 0.014), 0.04, 0, -0.16),
          core(wing, 0.02),
          plated(
            chamfered(
              carve(
                {
                  front: [
                    [0.02, 0.1],
                    [0.08, 0.1],
                    [0.44, 0.62],
                    [0.38, 0.62],
                  ],
                  side: [
                    [-0.4, 0.1],
                    [-0.96, 0.62],
                    [-1.2, 0.62],
                    [-1.04, 0.1],
                  ],
                },
                red,
              ),
              0.012,
            ),
            0.008,
          ),
        ),
      ),
      plated(
        chamfered(
          carve(
            {
              side: [
                [2.12, 0],
                [0.8, 0.22],
                [-0.9, 0.2],
                [-1.12, 0.1],
                [-1.12, -0.12],
                [-0.7, -0.24],
                [0.8, -0.2],
              ],
              front: twin([
                [0.08, 0.22],
                [0.2, 0.04],
                [0.1, -0.24],
              ]),
            },
            coal,
          ),
          0.03,
        ),
        0.016,
      ),
      fine(
        alongZ(
          [
            [0, -1.18],
            [0.09, -1.18],
            [0.09, -1.08],
            [0, -1.08],
          ],
          eye,
        ),
        1,
      ),
    ),
    { h: 0.03, name: "wing sail" },
  );
}

export function fireship(b: Blueprint): void {
  const hull = chamfered(
    carve(
      {
        side: [
          [-4, 1.1],
          [3.9, 1.1],
          [4.7, 0.8],
          [2.6, -1],
          [-3.2, -1],
          [-4.2, 0.1],
        ],
        front: twin([
          [1.5, 1.1],
          [1.75, 0.5],
          [1.35, -0.5],
          [0.5, -1],
        ]),
        top: twin([
          [0.14, 4.7],
          [1.2, 2.9],
          [1.75, 0.6],
          [1.75, -2.4],
          [1.3, -4.2],
        ]),
      },
      main,
    ),
    0.06,
  );
  const [keel, strake, wale] = strata(hull, [0, 1, 0], 0.07, [coal, red, main], -0.32, 0.28);
  const prow = chamfered(
    carve(
      {
        side: [
          [1.7, 1.16],
          [4, 1.16],
          [5.2, 2.5],
          [4.7, 2.6],
          [2.1, 1.75],
        ],
        front: twin([
          [0.5, 2.6],
          [1.4, 1.16],
        ]),
        top: twin([
          [0.12, 5.2],
          [1.1, 3.1],
          [1.45, 1.7],
        ]),
      },
      main,
    ),
    0.06,
  );
  const poop = chamfered(
    carve(
      {
        side: [
          [-4.1, 1.16],
          [-1.9, 1.16],
          [-2.2, 2.2],
          [-4.6, 2.6],
        ],
        front: twin([
          [1.1, 2.6],
          [1.45, 1.16],
        ]),
      },
      coal,
    ),
    0.06,
  );
  b.armor(
    "boat",
    add(
      plated(keel!, 0.03),
      plated(strake!, 0.03),
      plated(facing(wale!, [0, 1, 0], 0.22, 0.08, 0.9, 1), 0.03),
      plated(prow, 0.03),
      plated(facing(poop, [0, 0, -1], 0.16, 0.06, 0.7, 0.4), 0.03),
      core(hull, 0.12),
    ),
    { mat: main, h: 0.04, name: "fire ship hull" },
  );
  const keg = (x: number, z: number): Solid =>
    move(
      add(
        paint(cyl(0.5, 0, 1.25, "y", 0.08), red),
        ...[0.24, 0.94].map((y) => paint(cyl(0.54, y, y + 0.12, "y", 0.02), coal)),
      ),
      x,
      1.05,
      z,
    );
  const spar = (y: number, w: number): Solid =>
    move(paint(cyl(0.13, -w, w, "x", 0.04), coal), 0, y, 0.24);
  b.frame(
    "boat",
    add(
      paint(cyl(0.2, 1, 9.1, "y", 0.05), coal),
      spar(8.1, 3.3),
      spar(3.1, 2.7),
      alongZ(
        [
          [0, 7.2],
          [0.1, 6.9],
          [0.24, 4.9],
          [0.24, 3.9],
          [0, 3.9],
        ],
        steel,
      ),
      keg(0.62, 1.5),
      keg(-0.62, 1.4),
      keg(0.05, 0.5),
      keg(0.6, -1.1),
    ),
    { h: 0.04, name: "fire ship rig" },
  );
  const cloth = Array.from({ length: 5 }, (_, i): Solid => {
    const edge = (k: number, wide: number): number => ((k / 5) * 2 - 1) * wide,
      belly = (k: number): number => 0.4 + 1.1 * (1 - ((k / 5) * 2 - 1) ** 2);
    const [a, c] = [edge(i, 3), edge(i + 1, 3)],
      [za, zc] = [belly(i), belly(i + 1)];
    return plated(
      carve(
        {
          front: [
            [a, 8],
            [c, 8],
            [edge(i + 1, 2.5), 3.2],
            [edge(i, 2.5), 3.2],
          ],
          top: [
            [a, za + 0.05],
            [c, zc + 0.05],
            [c, zc - 0.05],
            [a, za - 0.05],
          ],
        },
        i === 2 ? red : main,
      ),
      0.015,
    );
  });
  b.frame("boat", add(...cloth), { h: 0.05, name: "fire ship sail" });
}
