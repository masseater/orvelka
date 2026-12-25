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
  seat,
  shave,
  tag,
  through,
  toward,
  type Cage,
} from "#/forge/cage.ts";
import { lie } from "#/forge/joinery.ts";
import { HARD, M, aim, hand, hose, hub, piston } from "#/forge/kit.ts";
import { handle } from "#/forge/limbs.ts";
import { add, cyl, move, paint, sym, tube, turn, type Solid } from "#/forge/sdf.ts";
import { flanks, hinge, skeleton } from "#/forge/skeleton.ts";
import { unit, type V3 } from "#/vec.ts";

const { main, second: coal, accent: signal, frame, steel, rubber, eye, trim, gun, lamp } = M;

export const FOGHORN = {
  ...HARD,
  [main]: { color: 0x64798a, rough: 0.34, metal: 0.1 },
  [coal]: { color: 0x262d33, rough: 0.42, metal: 0.15 },
  [signal]: { color: 0xe5a71a, rough: 0.36, metal: 0 },
  [eye]: { color: 0xffa23c, rough: 0.15, metal: 0, glow: 1 },
  [lamp]: { color: 0xffd890, rough: 0.2, metal: 0, glow: 1 },
};

const OUT = unit([-0.14, 0.31, 0.94]),
  FAN = unit([0.26, 0.16, 0.95]);
const level = (s: Solid, to: V3, at: V3): Solid => along(s, [0, to[2], -to[1]], to, at);
const slats = (n: number, h: number, step: number, z0: number, z1: number, ink: number): Solid =>
  add(
    ...Array.from({ length: n }, (_, i) =>
      move(
        plated(
          carve(
            {
              front: [
                [-0.04, -h],
                [0.04, -h],
                [0.04, h],
                [-0.04, h],
              ],
              side: [
                [z0, -h],
                [z0, h],
                [z1, h * 0.9],
                [z1, -h * 0.9],
              ],
            },
            ink,
          ),
          0.012,
        ),
        (i - (n - 1) / 2) * step,
        0,
        0,
      ),
    ),
  );

export default function foghorn(): Blueprint {
  const b = new Blueprint("foghorn", 17.6, FOGHORN);
  b.joint("pelvis", "root", [0, 7.999, 0]);
  b.joint("waist", "pelvis", [0, 0.682, 0]);
  b.joint("chest", "waist", [0, 0.81, 0]);
  b.joint("neck", "chest", [0.148, 2.716, 0.525]);
  b.joint("head", "neck", [0, 0.341, 0.128]);
  b.pair("pauldron", "chest", [2.126, 2.025, -0.048]);
  b.pair("shoulder", "chest", [2.966, 1.657, -0.048]);
  b.pair("elbow", "shoulder", [0.111, -2.244, 0]);
  b.pair("wrist", "elbow", [0, -2.209, 0.02]);
  b.pair("fingers", "wrist", [-0.055, -0.829, 0]);
  b.pair("tips", "fingers", [0, -0.644, 0]);
  b.pair("hip", "pelvis", [1.337, -0.341, 0]);
  b.pair("knee", "hip", [0.077, -3.483, 0.046]);
  b.pair("cuff", "hip", [0.077, -3.483, 0.046]);
  b.pair("ankle", "knee", [0.077, -3.152, -0.094]);
  b.pair("toe", "ankle", [0, -0.682, 0.835]);
  b.pair("skirtF", "pelvis", [0.764, 0.358, 0.967]);
  b.pair("skirtS", "pelvis", [1.642, 0.307, 0]);
  b.joint("skirtB", "pelvis", [0, 0.341, -0.967]);
  b.joint("bugle", "chest", [-2.67, 3.959, -1.432]);
  b.joint("piper", "chest", [1.73, 3.038, -1.909]);
  b.joint("gun", "wristR", [0.46, -0.571, 0]);
  skeleton(b, 1.08);
  hips(b);
  skirts(b);
  belly(b);
  chest(b);
  back(b);
  helm(b);
  cannon(b);
  array(b);
  shoulders(b);
  arm(b);
  thigh(b);
  shin(b);
  foot(b);
  blaster(b);
  b.muzzles.palm = { bone: "wristL", at: [0, -0.852, 0.256] };
  return b;
}

function hips(b: Blueprint): void {
  const apron = chamfered(
    carve(
      {
        front: twin([
          [0.42, 0.46],
          [0.56, 0.1],
          [0.5, -0.66],
          [0.24, -1.3],
        ]),
        side: [
          [0.35, 0.46],
          [0.84, 0.46],
          [1.14, 0, 0.14],
          [1.06, -0.7, 0.14],
          [0.68, -1.3],
          [0.35, -1.3],
        ],
      },
      coal,
    ),
    0.06,
  );
  const [low, top] = cleave(apron, through([0, 1, 0.25], [0, -0.36, 1]), 0.05);
  b.armor(
    "pelvis",
    add(
      plated(low, 0.03),
      plated(dent(dye(top, all, main), toward([0, 0.1, 1], 0.8, 0.1), inset(0.06, 0.035)), 0.03),
    ),
    { mat: coal, name: "apron" },
  );
  const rump = chamfered(
    carve(
      {
        front: twin([
          [0.78, 0.5],
          [1.0, 0.08],
          [0.76, -0.6],
          [0.36, -0.84],
        ]),
        side: [
          [-0.3, 0.5],
          [-0.94, 0.46],
          [-1.2, 0, 0.12],
          [-1.0, -0.6],
          [-0.7, -0.84],
          [-0.3, -0.84],
        ],
      },
      coal,
    ),
    0.07,
  );
  b.armor("pelvis", plated(dent(rump, toward([0, 0.2, -1], 0.9, 0.2), inset(0.08, 0.045)), 0.03), {
    mat: coal,
    name: "rump",
  });
}

function skirts(b: Blueprint): void {
  const front = chamfered(
    carve(
      {
        front: [
          [-0.5, 0.14],
          [0.66, 0.14],
          [0.92, -0.7],
          [0.82, -1.8],
          [0.5, -2.1],
          [-0.34, -2.1],
          [-0.52, -1.2],
        ],
        side: [
          [0, 0.14],
          [0.2, 0.14],
          [0.5, -0.6],
          [0.36, -2.1],
          [0.1, -2.1],
          [-0.06, -0.6],
        ],
      },
      main,
    ),
    0.06,
  );
  const [low, top] = cleave(front, through([-0.42, 1, 0], [0.2, -1.36, 0]), 0.055);
  b.armor(
    "skirtF",
    add(
      plated(dent(top, toward([0, 0, 1], 0.9, 0.3), inset(0.1, 0.045)), 0.03),
      plated(dye(low, all, coal), 0.028),
      core(front, 0.06),
      nuts(top, [0, 0.4, 1], 0.12, 0.045),
    ),
    { mat: main, name: "front", marks: [tag(low, [0, -0.1, 1], "hazard/y/5", 0.62, 0, 0)] },
  );
  const house = chamfered(
    carve(
      {
        front: [
          [0, 0.36],
          [0.46, 0.36],
          [0.86, -0.2],
          [0.98, -1.4],
          [0.72, -1.86],
          [0.14, -1.7],
          [0, -0.6],
        ],
        side: [
          [0.84, 0.36],
          [1.12, -0.3],
          [0.84, -1.86],
          [-0.94, -1.86],
          [-1.24, -0.4],
          [-0.86, 0.36],
        ],
      },
      main,
    ),
    0.08,
  );
  const [hem, box] = cleave(house, through([-0.1, 1, 0.42], [0.8, -1.1, 0]), 0.055);
  b.armor(
    "skirtS",
    add(
      plated(dent(box, [1, 0, 0], inset(0.12, 0.05)), 0.035),
      plated(dye(hem, all, coal), 0.03),
      core(house, 0.1),
      nuts(hem, [1, -0.2, 0], 0.13, 0.045),
    ),
    { mat: main, name: "side", marks: [tag(box, [1, 0, 0], "tri/y", 0.24, -0.5, 0.2)] },
  );
  b.frame(
    "skirtS",
    add(
      ...[-0.42, 0, 0.42].map((z) =>
        aim(
          add(
            paint(cyl(0.17, -0.3, 0.42, "y", 0.03), coal),
            paint(cyl(0.12, 0.3, 0.435, "y", 0.01), gun),
            paint(move(cyl(0.185, 0.16, 0.24, "y", 0.01), 0, 0, 0), signal),
          ),
          [0.86, 0.42, 0.2],
          [0.92, -0.36, z + 0.05],
        ),
      ),
    ),
    { h: 0.018, name: "smoke dischargers" },
  );
  const tail = chamfered(
    carve(
      {
        front: [
          [0.05, 0.18],
          [0.86, 0.18],
          [1.12, -0.7],
          [1.0, -1.7],
          [0.66, -2.2],
          [0.05, -1.9],
        ],
        side: [
          [0.12, 0.18],
          [-0.1, 0.18],
          [-0.46, -0.6],
          [-0.78, -2.2],
          [-0.56, -2.2],
          [-0.04, -0.6],
        ],
      },
      main,
    ),
    0.06,
  );
  const [tip, root] = cleave(tail, through([0.42, 1, 0], [0.5, -1.3, 0]), 0.055);
  b.armor(
    "skirtB",
    sym(
      add(
        plated(dent(root, toward([0, 0.2, -1], 0.85, 0.3), inset(0.1, 0.045)), 0.03),
        plated(dye(tip, all, coal), 0.028),
        core(tail, 0.06),
      ),
    ),
    { mat: main, name: "tails" },
  );
  hinge(b, "skirtF", 0.5, -0.1, 0.12);
  hinge(b, "skirtB", 0.8, 0.08, 0.12);
}

function belly(b: Blueprint): void {
  const wrap = chamfered(
    carve(
      {
        front: twin([
          [0.84, 0.8],
          [0.9, 0.56],
          [0.7, 0.06],
          [0.5, -0.06],
        ]),
        side: [
          [-0.2, 0.8],
          [0.86, 0.8],
          [1.04, 0.54],
          [0.82, -0.06],
          [-0.2, -0.06],
        ],
      },
      main,
    ),
    0.055,
  );
  const middle = shave(shave(wrap, [1, 0, 0, 0.28]), [-1, 0, 0, 0.28]),
    side = shave(shave(wrap, [-1, 0, 0, -0.33]), [0, 0, -1, -0.1]);
  b.armor(
    "waist",
    add(
      plated(dye(middle, all, coal), 0.024),
      sym(plated(dent(side, [0.5, 0, 0.8], inset(0.07, 0.035)), 0.026)),
      core(wrap, 0.08),
    ),
    { mat: main, name: "abdomen" },
  );
}

function chest(b: Blueprint): void {
  const prow = chamfered(
    carve(
      {
        front: twin([
          [1.3, 2.66],
          [1.96, 2.16],
          [2.06, 1.2],
          [1.24, 0.2],
        ]),
        side: [
          [-0.1, 2.7],
          [0.66, 2.66],
          [1.8, 2.0],
          [2.06, 1.3],
          [1.86, 0.9],
          [1.2, 0.2],
          [-0.1, 0.2],
        ],
        top: twin([
          [0.8, 2.2],
          [1.6, 1.66],
          [2.1, 0.7],
          [2.1, -0.1],
        ]),
      },
      main,
    ),
    0.08,
  );
  const spine = shave(shave(prow, [1, 0, 0, 0.46]), [-1, 0, 0, 0.46]),
    half = shave(prow, [-1, 0, 0, -0.52]);
  const [grille, hatch] = cleave(dye(spine, all, coal), through([0, 1, 0.5], [0, 1.9, 1.8]), 0.05);
  const pit = { w: 0.08, deep: 0.14, ink: gun };
  b.armor(
    "chest",
    add(
      plated(dent(dye(hatch, all, signal), [0, 0.8, 0.5], inset(0.09, 0.04)), 0.03),
      nuts(hatch, [0, 0.8, 0.5], 0.17, 0.045),
      plated(dent(dent(grille, [0, 0.3, 1], pit), [0, -0.6, 0.8], pit), 0.028),
      vent([0.28, 0.16, 3, frame], grille, [0, 0.3, 1], 0, 0, -0.14),
      vent([0.28, 0.24, 4, frame], grille, [0, -0.6, 0.8], 0, 0, -0.14),
    ),
    { mat: coal, name: "hatch" },
  );
  const [low, high] = cleave(half, through([0.3, 1, -0.2], [1.2, 1.24, 1.9]), 0.055),
    [outer, inner] = cleave(high, through([-0.9, 0.3, -0.4], [1.42, 2.0, 1.6]), 0.055);
  b.armor(
    "chest",
    sym(
      add(
        plated(dent(inner, [0.1, 0.7, 0.6], inset(0.1, 0.045)), 0.035),
        plated(dent(outer, [0.7, 0.3, 0.6], inset(0.08, 0.04)), 0.035),
        plated(dent(dye(low, all, coal), [0.3, -0.5, 0.8], { w: 0.1, deep: 0.1, ink: gun }), 0.03),
        nuts(inner, [0.1, 0.7, 0.6], 0.2, 0.05),
        vent([0.26, 0.26, 5, frame], low, [0.3, -0.5, 0.8], 0, 0, -0.11),
      ),
    ),
    {
      mat: main,
      name: "breast",
      marks: [tag(inner, [0.1, 0.7, 0.6], "text/w/FOGHORN", 0.5, 0, 0.02)],
    },
  );
  b.frame("chest", core(prow, 0.17), { name: "cavity" });
  const collar = chamfered(
    carve(
      {
        front: [
          [0.66, 2.1],
          [1.3, 1.96],
          [1.66, 2.4],
          [1.56, 3.06],
          [1.2, 3.3],
          [0.84, 2.96],
        ],
        side: [
          [1.36, 1.96],
          [1.42, 2.46],
          [0.5, 3.14],
          [-1.1, 3.3],
          [-1.36, 2.9],
          [-1.2, 2.0],
        ],
      },
      main,
    ),
    0.06,
  );
  const [guard, gorget] = cleave(collar, through([0, 0.3, -1], [1.2, 2.7, 0.3]), 0.05);
  b.armor(
    "chest",
    sym(
      add(
        plated(dent(guard, [0.9, 0.3, 0], inset(0.1, 0.045)), 0.03),
        plated(dye(gorget, all, coal), 0.028),
        core(collar, 0.09),
      ),
    ),
    { mat: main, name: "collar" },
  );
  flanks(
    b,
    [
      [0.6, 0.36],
      [1.24, 0.36],
      [1.8, 1.1],
      [1.8, 1.36],
      [0.6, 1.36],
    ],
    [
      [0.5, 0.36],
      [0.7, 1.36],
      [-0.76, 1.36],
      [-0.56, 0.36],
    ],
    [0.3, 0.36, 5],
  );
}

function back(b: Blueprint): void {
  const pack = chamfered(
    carve(
      {
        front: twin([
          [0.9, 2.66],
          [1.46, 2.2],
          [1.46, 1.0],
          [0.84, 0.2],
        ]),
        side: [
          [-0.5, 2.66],
          [-1.4, 2.66],
          [-1.96, 1.9],
          [-1.86, 0.8],
          [-1.2, 0.2],
          [-0.5, 0.2],
        ],
      },
      main,
    ),
    0.08,
  );
  const column = shave(shave(pack, [1, 0, 0, 0.34]), [-1, 0, 0, 0.34]),
    half = shave(pack, [-1, 0, 0, -0.39]);
  const [low, high] = cleave(half, through([-0.4, 1, 0], [0.9, 1.24, -1.9]), 0.055);
  b.armor(
    "chest",
    add(
      plated(dent(dye(column, all, coal), [0, 0, -1], { w: 0.09, deep: 0.1, ink: gun }), 0.03),
      vent([0.18, 0.4, 6, frame], column, [0, 0, -1], 0, 0, -0.1),
      sym(
        add(
          plated(dent(high, [0, 0, -1], inset(0.1, 0.05)), 0.035),
          plated(dent(low, [0, 0, -1], inset(0.09, 0.045)), 0.03),
        ),
      ),
      core(pack, 0.12),
    ),
    { mat: main, name: "pack" },
  );
  b.frame("chest", sym(lit([0.06, 0.2, lamp], high, [0, 0, -1], 0.06, 0.02, -0.05)), {
    name: "tail lights",
  });
  const pod = chamfered(
    carve(
      {
        front: [
          [0.36, 0.86],
          [1.0, 0.94],
          [1.5, 0.4],
          [1.34, -0.5],
          [0.3, -0.5],
          [0.16, 0.3],
        ],
        side: [
          [-0.8, 0.94],
          [-1.16, 0.94],
          [-2.1, 0.2],
          [-2.2, -0.5],
          [-1.0, -0.5],
        ],
      },
      coal,
    ),
    0.07,
  );
  const [skirt, cowl] = cleave(pod, through([0, 1, -0.5], [0.8, -0.1, -1.9]), 0.05);
  b.armor(
    "chest",
    sym(
      add(
        plated(dent(cowl, [0, 0.66, -0.74], { w: 0.12, deep: 0.1, ink: gun }), 0.03),
        plated(dye(skirt, all, main), 0.03),
        core(pod, 0.13),
        vent([0.26, 0.4, 4, frame], cowl, [0, 0.66, -0.74], 0, 0, -0.1),
      ),
    ),
    { mat: coal, name: "pods" },
  );
  burners(b, "chest", [0.81, -0.835, -2.046], [0, -0.902, -0.431], 0.4, "back", signal);
  const strut = (from: V3, to: V3, w: number): Solid => {
    const d: V3 = [to[0] - from[0], to[1] - from[1], to[2] - from[2]],
      l = Math.hypot(...d);
    return along(
      plated(
        chamfered(
          carve(
            {
              front: [
                [-w, 0],
                [w, 0],
                [w * 0.76, l],
                [-w * 0.76, l],
              ],
              side: [
                [-w * 1.2, 0],
                [w * 1.2, 0],
                [w, l],
                [-w, l],
              ],
            },
            frame,
          ),
          0.05,
        ),
        0.025,
      ),
      d,
      [0, 0, 1],
      from,
    );
  };
  b.frame(
    "chest",
    add(
      strut([-1.0, 2.1, -1.2], [-2.46, 3.5, -1.42], 0.36),
      piston([-1.24, 1.5, -1.5], [-2.36, 3.3, -1.8], 0.13),
      hose(
        [
          [-0.7, 2.5, -1.7],
          [-1.2, 3.1, -2.2],
          [-2.0, 3.2, -2.1],
          [-2.5, 3.5, -1.9],
        ],
        0.11,
      ),
      strut([0.8, 2.2, -1.3], [1.7, 3.1, -1.9], 0.34),
      piston([1.24, 1.7, -1.5], [2.0, 3.0, -2.1], 0.12),
      hose(
        [
          [0.6, 2.5, -1.7],
          [0.9, 3.0, -2.3],
          [1.5, 3.2, -2.4],
        ],
        0.1,
      ),
    ),
    { name: "mounts" },
  );
}

function helm(b: Blueprint): void {
  const crown = chamfered(
    carve(
      {
        front: twin([
          [0.3, 1.02],
          [0.62, 0.82],
          [0.74, 0.42],
        ]),
        side: [
          [-0.86, 0.46],
          [-0.7, 0.86],
          [0.3, 1.02],
          [0.98, 0.72],
          [1.08, 0.46],
          [-0.8, 0.34],
        ],
        top: twin([
          [0.4, 1.12],
          [0.68, 0.7],
          [0.74, 0],
          [0.56, -0.9],
        ]),
      },
      main,
    ),
    0.045,
  );
  const [behind, brow] = cleave(crown, through([0, 0.35, 1], [0, 0.9, 0.1]), 0.04);
  b.armor(
    "head",
    add(plated(dent(brow, [0, 0.9, 0.4], inset(0.08, 0.03)), 0.022), plated(behind, 0.022)),
    { mat: main, name: "crown" },
  );
  b.frame(
    "head",
    add(
      plated(
        carve(
          {
            front: twin([
              [0.62, 0.52],
              [0.56, 0.12],
            ]),
            side: [
              [-0.6, 0.52],
              [0.9, 0.52],
              [0.94, 0.12],
              [-0.6, 0.12],
            ],
            top: twin([
              [0.4, 0.98],
              [0.62, 0.62],
              [0.62, -0.6],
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
              [0.5, 0.4],
              [0.46, 0.27],
            ]),
            side: [
              [-0.2, 0.4],
              [0.96, 0.4],
              [0.98, 0.27],
              [-0.2, 0.27],
            ],
            top: twin([
              [0.38, 1.02],
              [0.6, 0.72],
              [0.6, 0.1],
            ]),
          },
          eye,
        ),
        0.01,
      ),
    ),
    { name: "visor" },
  );
  const jaw = chamfered(
    carve(
      {
        front: twin([
          [0.5, 0.16],
          [0.5, -0.12],
          [0.3, -0.36],
        ]),
        side: [
          [-0.4, 0.16],
          [0.98, 0.16],
          [1.06, -0.06],
          [0.8, -0.36],
          [0, -0.36],
          [-0.4, -0.1],
        ],
        top: twin([
          [0.3, 1.08],
          [0.52, 0.76],
          [0.52, -0.4],
        ]),
      },
      coal,
    ),
    0.035,
  );
  b.armor(
    "head",
    add(
      plated(dent(jaw, [0, 0.1, 1], { w: 0.06, deep: 0.05, ink: gun }), 0.018),
      vent([0.16, 0.07, 2, frame], jaw, [0, 0.1, 1], 0, 0, -0.05),
    ),
    { mat: coal, name: "jaw" },
  );
  const cheek = chamfered(
    carve(
      {
        front: [
          [0.52, 0.62],
          [0.86, 0.6],
          [0.94, 0.3],
          [0.86, -0.12],
          [0.5, -0.24],
        ],
        side: [
          [0.6, 0.62],
          [0.82, 0.2],
          [0.6, -0.24],
          [-0.3, -0.16],
          [-0.86, 0.2],
          [-0.76, 0.62],
        ],
      },
      main,
    ),
    0.035,
  );
  b.armor(
    "head",
    sym(
      add(
        plated(dent(cheek, [1, 0, 0], { w: 0.09, deep: 0.05, ink: coal }), 0.018),
        nuts(cheek, [1, 0, 0], 0.15, 0.035),
      ),
    ),
    { mat: main, name: "cheeks" },
  );
  const mast = chamfered(
    carve(
      {
        front: [
          [0.82, 0.3],
          [0.94, 0.3],
          [0.94, 1.9],
          [0.88, 2.06],
          [0.84, 1.9],
        ],
        side: [
          [-0.2, 0.3],
          [-0.24, 1.0],
          [-0.66, 2.06],
          [-0.76, 2.0],
          [-0.62, 0.3],
        ],
      },
      coal,
    ),
    0.02,
  );
  const [stem, tip] = cleave(mast, through([0, 1, 0.4], [0, 1.66, -0.5]), 0.03);
  b.armor("head", add(plated(stem, 0.014), plated(dye(tip, all, signal), 0.014)), {
    mat: coal,
    name: "mast",
  });
}

function cannon(b: Blueprint): void {
  const put = (s: Solid): Solid => level(s, OUT, [0, 0.74, 0]);
  const breech = chamfered(
    carve(
      {
        side: [
          [-2.9, -0.44],
          [-2.7, 0.6],
          [-2.0, 0.98],
          [0.5, 0.98],
          [1.0, 0.62],
          [1.0, -0.6],
          [0.5, -0.82],
          [-2.3, -0.82],
        ],
        front: twin([
          [0.5, 0.98],
          [0.86, 0.62],
          [0.86, -0.5],
          [0.46, -0.82],
        ]),
      },
      main,
    ),
    0.08,
  );
  const [rest, nose] = cleave(breech, through([0, -0.36, 1], [0, 0, 0.16]), 0.055),
    [rear, body] = cleave(rest, through([0, 0.36, 1], [0, 0, -1.76]), 0.055);
  const sided = (c: Cage, w: number, deep: number, ink?: number): Cage =>
    [1, -1].reduce((q, s) => dent(q, [s, 0, 0], inset(w, deep, ink)), c);
  b.armor(
    "bugle",
    put(
      add(
        plated(dent(sided(body, 0.1, 0.05), [0, 1, 0], inset(0.09, 0.04)), 0.035),
        plated(
          dent(sided(dye(rear, all, coal), 0.1, 0.09, gun), [0, 0, -1], {
            w: 0.1,
            deep: 0.16,
            ink: gun,
          }),
          0.03,
        ),
        plated(sided(nose, 0.09, 0.045), 0.03),
        core(breech, 0.11),
        ...[1, -1].flatMap((s) => [
          vent([0.24, 0.26, 4, frame], rear, [s, 0, 0], 0, 0, -0.09),
          nuts(body, [s, 0, 0], 0.2, 0.055),
        ]),
      ),
    ),
    {
      mat: main,
      h: 0.022,
      name: "breech",
      marks: [1, -1].map((s) =>
        carried(
          tag(body, [s, 0, 0], "num/w/10", 0.72, 0, 0),
          [0, OUT[2], -OUT[1]],
          OUT,
          [0, 0.74, 0],
        ),
      ),
    },
  );
  const rail = (k: number, ink: number): Solid => {
    const c = chamfered(
      carve(
        {
          side: [
            [0.8, 0.46 * k],
            [0.8, 0.94 * k],
            [3.3, 0.82 * k],
            [3.3, 0.42 * k],
          ],
          front: twin([
            [0.34, 0.95 * k],
            [0.62, 0.7 * k],
            [0.62, 0.42 * k],
          ]),
        },
        ink,
      ),
      0.05,
    );
    return plated(dent(c, [0, k, 0], inset(0.1, 0.05, gun)), 0.025);
  };
  b.armor("bugle", put(add(rail(1, main), rail(-1, coal))), { mat: main, h: 0.022, name: "rails" });
  const jaw = (k: number): Cage =>
    chamfered(
      carve(
        {
          side: [
            [2.9, 0.48 * k],
            [3.0, 0.94 * k],
            [4.1, 1.24 * k],
            [4.5, 1.2 * k],
            [4.32, 0.74 * k],
            [3.2, 0.48 * k],
          ],
          front: twin([
            [0.74, 1.26 * k],
            [1.12, 0.92 * k],
            [0.94, 0.46 * k],
          ]),
        },
        main,
      ),
      0.06,
    );
  const lipped = (k: number, deep: number): Solid => {
    const [body0, rest0] = cleave(jaw(k), through([0, 0.24 * k, 1], [0, 1.2 * k, 3.96]), 0.045),
      [band, lip] = cleave(rest0, through([0, 0.24 * k, 1], [0, 1.2 * k, 4.12]), 0.04);
    return add(
      plated(dent(body0, [0, k, -0.2], inset(0.1, deep)), 0.03),
      plated(dye(band, all, signal), 0.018),
      plated(dye(lip, all, coal), 0.026),
    );
  };
  const cheek = chamfered(
    carve(
      {
        side: [
          [2.96, 0.44],
          [4.2, 0.72],
          [4.36, 0],
          [4.2, -0.72],
          [2.96, -0.44],
        ],
        top: [
          [0.58, 2.96],
          [0.88, 4.2],
          [1.0, 4.36],
          [1.16, 4.2],
          [1.12, 3.4],
          [0.86, 2.96],
        ],
      },
      coal,
    ),
    0.05,
  );
  b.armor(
    "bugle",
    put(
      add(
        lipped(1, 0.045),
        lipped(-1, 0.045),
        sym(plated(dent(cheek, [1, 0, -0.1], inset(0.1, 0.05, gun)), 0.028)),
      ),
    ),
    { mat: main, h: 0.022, name: "mouth" },
  );
  b.frame(
    "bugle",
    put(
      add(
        plated(
          carve(
            {
              side: [
                [0.6, -0.5],
                [0.6, 0.5],
                [3.5, 0.44],
                [3.5, -0.44],
              ],
              front: twin([
                [0.44, 0.5],
                [0.44, -0.5],
              ]),
            },
            gun,
          ),
          0.03,
        ),
        ...[1.16, 1.58, 2.0, 2.42, 2.84].map((z) =>
          plated(
            chamfered(
              carve(
                {
                  side: [
                    [z - 0.07, -0.56],
                    [z - 0.07, 0.56],
                    [z + 0.07, 0.56],
                    [z + 0.07, -0.56],
                  ],
                  front: twin([
                    [0.48, 0.56],
                    [0.66, 0.36],
                    [0.66, -0.36],
                    [0.48, -0.56],
                  ]),
                },
                steel,
              ),
              0.02,
            ),
            0.012,
          ),
        ),
        plated(
          carve(
            {
              side: [
                [3.4, -0.5],
                [3.4, 0.5],
                [3.5, 0.56],
                [3.5, -0.56],
              ],
              front: twin([
                [0.76, 0.56],
                [0.76, -0.56],
              ]),
            },
            frame,
          ),
          0.01,
        ),
        slats(6, 0.72, 0.3, 3.56, 4.16, frame),
        plated(
          carve(
            {
              side: [
                [3.6, -0.045],
                [3.6, 0.045],
                [4.1, 0.045],
                [4.1, -0.045],
              ],
              front: twin([
                [0.9, 0.045],
                [0.9, -0.045],
              ]),
            },
            frame,
          ),
          0.012,
        ),
        ...[-0.6, 0, 0.6].map((x) =>
          plated(
            carve(
              {
                side: [
                  [3.48, -0.4],
                  [3.48, 0.4],
                  [3.54, 0.4],
                  [3.54, -0.4],
                ],
                front: [
                  [x - 0.035, -0.4],
                  [x + 0.035, -0.4],
                  [x + 0.035, 0.4],
                  [x - 0.035, 0.4],
                ],
              },
              eye,
            ),
            0.004,
          ),
        ),
      ),
    ),
    { h: 0.02, name: "coils and baffles" },
  );
  const sight = chamfered(
    carve(
      {
        side: [
          [-1.2, 0.2],
          [-1.16, 0.56],
          [0.1, 0.56],
          [0.36, 0.3],
          [0.3, 0.1],
        ],
        front: [
          [0.86, 0.1],
          [0.86, 0.56],
          [1.2, 0.5],
          [1.26, 0.26],
          [1.14, 0.1],
        ],
      },
      coal,
    ),
    0.04,
  );
  b.frame(
    "bugle",
    put(
      add(
        plated(sight, 0.02),
        paint(move(cyl(0.11, 0.3, 0.42, "z", 0.01), 1.05, 0.33, 0), eye),
        hose(
          [
            [0.4, -0.7, -2.5],
            [0.6, -1.1, -2.7],
            [0.5, -1.3, -2.0],
            [0.3, -1.2, -1.2],
          ],
          0.1,
        ),
        hose(
          [
            [-0.4, -0.7, -2.5],
            [-0.6, -1.05, -2.8],
            [-0.4, -1.4, -2.1],
            [-0.1, -1.3, -1.3],
          ],
          0.1,
        ),
        ...[-2, -1, 0, 1].map((i) =>
          lie(
            plated(
              carve(
                {
                  front: [
                    [-0.05, -0.2],
                    [0.05, -0.2],
                    [0.05, 0.2],
                    [-0.05, 0.2],
                  ],
                  side: [
                    [-0.3, -0.2],
                    [-0.3, 0.2],
                    [0.3, 0.2],
                    [0.3, -0.2],
                  ],
                },
                steel,
              ),
              0.012,
            ),
            seat(rear, [0, 0, -1], i * 0.21 - 0.02, 0, -0.08),
          ),
        ),
        lit([0.045, 0.2, eye], rear, [0, 0, -1], 0.44, 0, -0.14),
      ),
    ),
    { h: 0.02, name: "sight and cables" },
  );
  const yoke = chamfered(
    carve(
      {
        side: [
          [-1.3, 0.34],
          [-0.2, 0.34],
          [0.36, -0.9],
          [0.3, -1.3],
          [-1.6, -1.3],
          [-1.7, -0.9],
        ],
        front: [
          [0.9, 0.34],
          [1.08, 0.34],
          [1.08, -1.0],
          [0.6, -1.3],
          [0.4, -1.3],
          [0.4, -1.06],
          [0.9, -0.8],
        ].slice(0, 4) as [number, number][],
      },
      coal,
    ),
    0.05,
  );
  b.frame(
    "bugle",
    put(
      add(
        sym(plated(yoke, 0.025)),
        plated(
          chamfered(
            carve(
              {
                side: [
                  [-1.4, -0.9],
                  [0.2, -0.9],
                  [0.1, -1.34],
                  [-1.3, -1.34],
                ],
                front: twin([
                  [1.0, -0.9],
                  [0.8, -1.34],
                ]),
              },
              coal,
            ),
            0.06,
          ),
          0.03,
        ),
        sym(
          move(turn(hub(0.36, 0.2, { mat: frame, cap: steel, n: 6 }), 0, 0, 0), 1.12, -0.2, -0.7),
        ),
      ),
    ),
    { name: "yoke" },
  );
  b.muzzles.bugle = { bone: "bugle", at: [-0.609, 2.087, 4.088] };
}

function array(b: Blueprint): void {
  const at: V3 = [0.52, 1.28, 0.02],
    put = (s: Solid): Solid => level(s, FAN, at);
  const house = chamfered(
    carve(
      {
        side: [
          [-0.94, -0.5],
          [-0.9, 0.6],
          [-0.4, 1.06],
          [1.0, 1.06],
          [1.0, -1.06],
          [-0.5, -1.06],
        ],
        front: twin([
          [0.8, 1.06],
          [1.06, 0.8],
          [1.06, -0.8],
          [0.8, -1.06],
        ]),
      },
      main,
    ),
    0.08,
  );
  const [rear, box] = cleave(house, through([0, -0.3, 1], [0, 0, -0.1]), 0.055);
  b.armor(
    "piper",
    put(
      add(
        plated(
          [1, -1].reduce(
            (c, s) => dent(c, [s, 0, 0], inset(0.12, 0.05)),
            dent(box, [0, 1, 0], inset(0.12, 0.05)),
          ),
          0.035,
        ),
        plated(dent(dye(rear, all, coal), [0, 0.1, -1], { w: 0.12, deep: 0.1, ink: gun }), 0.03),
        core(house, 0.12),
        vent([0.56, 0.36, 5, trim], rear, [0, 0.1, -1], 0, 0, -0.1),
      ),
    ),
    { mat: main, h: 0.022, name: "array housing" },
  );
  const cell = chamfered(
    carve(
      {
        front: [
          [-0.45, -0.45],
          [0.45, -0.45],
          [0.45, 0.45],
          [-0.45, 0.45],
        ],
        side: [
          [0.9, -0.38],
          [0.9, 0.38],
          [1.5, 0.45],
          [1.5, -0.45],
        ],
        top: [
          [-0.38, 0.9],
          [0.38, 0.9],
          [0.45, 1.5],
          [-0.45, 1.5],
        ],
      },
      signal,
    ),
    0.05,
  );
  const horn = add(
    plated(dent(cell, [0, 0, 1], { w: 0.07, deep: 0.46, slope: 0.2, ink: gun, wall: coal }), 0.022),
    plated(
      carve(
        {
          side: [
            [0.95, -0.14],
            [0.95, 0.14],
            [1.38, 0.02],
            [1.38, -0.02],
          ],
          front: [
            [-0.14, -0.14],
            [0.14, -0.14],
            [0.14, 0.14],
            [-0.14, 0.14],
          ],
          top: [
            [-0.14, 0.95],
            [0.14, 0.95],
            [0.02, 1.38],
            [-0.02, 1.38],
          ],
        },
        trim,
      ),
      0.01,
    ),
  );
  b.armor(
    "piper",
    put(add(...[1, -1].flatMap((x) => [1, -1].map((y) => move(horn, 0.49 * x, 0.49 * y, 0))))),
    { mat: signal, h: 0.02, name: "array cells" },
  );
  b.frame(
    "piper",
    add(
      put(
        plated(
          chamfered(
            carve(
              {
                side: [
                  [-0.6, -1.0],
                  [0.5, -1.0],
                  [0.3, -1.46],
                  [-0.5, -1.46],
                ],
                front: twin([
                  [0.6, -1.0],
                  [0.4, -1.46],
                ]),
              },
              coal,
            ),
            0.06,
          ),
          0.03,
        ),
      ),
      hose(
        [
          [-0.3, 0.2, -0.5],
          [-0.24, 0.1, -1.0],
          [0.1, -0.1, -1.1],
          [0.4, 0, -0.7],
        ],
        0.1,
      ),
    ),
    { name: "array mount" },
  );
  const mouth = (x: number, y: number): V3 => {
    const up = unit([0, FAN[2], -FAN[1]]);
    return [
      at[0] + x + FAN[0] * 1.55,
      at[1] + up[1] * y + FAN[1] * 1.55,
      at[2] + up[2] * y + FAN[2] * 1.55,
    ];
  };
  b.muzzles.packL = { bone: "piper", at: mouth(-0.49, -0.49) };
  b.muzzles.packR = { bone: "piper", at: mouth(0.49, 0.49) };
}

function shoulders(b: Blueprint): void {
  const roof = chamfered(
    carve(
      {
        front: [
          [-0.26, -0.08],
          [-0.06, 0.56],
          [1.2, 0.94],
          [1.96, 0.72],
          [2.2, 0.1],
          [2.14, -0.08],
        ],
        side: [
          [-1.28, -0.08],
          [-1.38, 0.32],
          [-0.94, 0.94],
          [0.9, 0.94],
          [1.42, 0.36],
          [1.32, -0.08],
        ],
      },
      main,
    ),
    0.09,
  );
  const [inner, outer] = cleave(roof, through([0.92, -0.4, 0], [0.86, 0.5, 0]), 0.055),
    under = { w: 0.12, deep: 0.3, ink: gun };
  b.armor(
    "pauldron",
    add(
      ...[inner, outer].map((c) =>
        plated(dent(dent(c, [0, 1, 0], inset(0.11, 0.045)), [0, -1, 0], under), 0.035),
      ),
      nuts(outer, [0, 1, 0], 0.2, 0.055),
    ),
    { mat: main, name: "roof", marks: [tag(inner, [0, 1, 0], "text/w/10-B", 0.4, 0, 0.1)] },
  );
  const wall = chamfered(
    carve(
      {
        front: [
          [1.3, 0],
          [2.16, 0],
          [2.44, -0.5],
          [2.36, -1.5],
          [1.96, -1.94],
          [1.4, -1.6],
        ],
        side: [
          [-1.04, 0],
          [-1.24, -0.66],
          [-0.86, -1.94],
          [0.76, -1.94],
          [1.24, -0.6],
          [1.14, 0],
        ],
      },
      main,
    ),
    0.08,
  );
  const cut = (y: number): ReturnType<typeof through> => through([0, 1, 0.42], [2, y, 0]);
  const [rest, face] = cleave(wall, cut(-0.92), 0.05),
    [toe, band] = cleave(rest, cut(-1.16), 0.045);
  b.armor(
    "pauldron",
    add(
      plated(dent(face, [1, -0.1, 0], inset(0.12, 0.05)), 0.035),
      plated(dye(band, all, signal), 0.024),
      plated(dye(toe, all, coal), 0.03),
      core(wall, 0.1),
      lit([0.06, 0.24], face, [1, 0.5, 0], 0, 0, -0.02),
      nuts(face, [1, -0.1, 0], 0.2, 0.05),
    ),
    { mat: main, name: "wall", marks: [tag(face, [1, -0.1, 0], "num/w/10", 0.5, 0, 0.02)] },
  );
  b.frame(
    "pauldron",
    add(
      paint(move(cyl(0.36, -0.2, 1.0, "x", 0.04), 0, -0.36, 0), frame),
      plated(
        chamfered(
          carve(
            {
              front: [
                [0, 0.2],
                [1.7, 0.2],
                [1.7, -0.2],
                [0, -0.2],
              ],
              side: [
                [-0.86, 0.2],
                [0.78, 0.2],
                [0.66, -0.2],
                [-0.74, -0.2],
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
          [-0.34, -0.4],
          [0.44, -0.4],
          [0.62, -0.9],
          [0.52, -1.72],
          [-0.26, -1.72],
          [-0.4, -0.9],
        ],
        side: [
          [-0.44, -0.4],
          [0.44, -0.4],
          [0.56, -0.9],
          [0.42, -1.72],
          [-0.42, -1.72],
          [-0.56, -0.9],
        ],
      },
      coal,
    ),
    0.07,
  );
  b.armor("shoulder", plated(dent(upper, [1, 0, 0], inset(0.09, 0.045)), 0.03), {
    mat: coal,
    name: "upper arm",
  });
  const fore = chamfered(
    carve(
      {
        front: twin([
          [0.46, -0.28],
          [0.7, -0.72],
          [0.7, -1.4],
          [0.5, -1.96],
        ]),
        side: [
          [-0.48, -0.28],
          [0.46, -0.28],
          [0.72, -0.74],
          [0.68, -1.4],
          [0.48, -1.96],
          [-0.5, -1.96],
          [-0.8, -1.4],
          [-0.8, -0.72],
        ],
      },
      main,
    ),
    0.08,
  );
  const [cuff, bulk] = cleave(fore, through([0, 1, 0.3], [0, -1.5, 0]), 0.055);
  b.armor(
    "elbow",
    add(
      plated(
        dent(dent(bulk, [0, 0, 1], inset(0.1, 0.045)), [0, 0, -1], {
          w: 0.1,
          deep: 0.08,
          ink: gun,
        }),
        0.035,
      ),
      plated(dye(cuff, all, coal), 0.03),
      core(fore, 0.1),
      vent([0.24, 0.2, 4, frame], bulk, [0, 0, -1], 0, 0, -0.08),
    ),
    { mat: main, name: "forearm" },
  );
  const guard = chamfered(
    carve(
      {
        front: [
          [0.62, 0.7],
          [0.84, 0.7],
          [1.08, 0],
          [1.08, -1.3],
          [0.9, -1.9],
          [0.66, -1.9],
          [0.6, -0.6],
        ],
        side: [
          [-0.86, 0.7],
          [-0.4, 0.7],
          [0.66, -0.1],
          [0.66, -1.3],
          [0.3, -1.9],
          [-0.5, -1.9],
          [-0.9, -1.2],
        ],
      },
      main,
    ),
    0.06,
  );
  const [tail, plate] = cleave(guard, through([0, 1, 0.5], [0.9, -1.1, 0]), 0.05);
  b.armor(
    "elbow",
    add(
      plated(dent(plate, [1, 0, 0], inset(0.12, 0.045)), 0.03),
      plated(dye(tail, all, coal), 0.026),
      core(guard, 0.06),
      nuts(plate, [1, 0, 0], 0.2, 0.045),
    ),
    { mat: main, name: "guard" },
  );
  hand(b, { k: 0.93, back: main });
}

function thigh(b: Blueprint): void {
  const blank = chamfered(
    carve(
      {
        front: [
          [-0.56, -0.42],
          [0.66, -0.36],
          [0.96, -1.1],
          [0.86, -2.2],
          [0.6, -2.86],
          [-0.4, -2.86],
          [-0.62, -2.2],
          [-0.7, -1.0],
        ],
        side: [
          [-0.66, -0.42],
          [0.68, -0.36],
          [1.04, -1.1],
          [0.92, -2.3],
          [0.6, -2.86],
          [-0.42, -2.86],
          [-0.62, -2.1],
          [-0.76, -1.1],
        ],
      },
      main,
    ),
    0.09,
  );
  const [low, top] = cleave(blank, through([-0.5, 1, -0.3], [0.1, -1.34, 0]), 0.06);
  b.armor(
    "hip",
    add(
      plated(dye(top, all, coal), 0.035),
      plated(dent(dent(low, [0, 0, 1], inset(0.11, 0.045)), [1, 0, 0], inset(0.12, 0.045)), 0.035),
      nuts(low, [1, 0, 0], 0.2, 0.05),
      core(blank, 0.1),
    ),
    { mat: main, name: "thigh", marks: [tag(low, [1, 0, 0], "text/w/JACK", 0.36, 0, 0.1)] },
  );
}

function shin(b: Blueprint): void {
  const cap = chamfered(
    carve(
      {
        front: twin([
          [0.4, 1.0],
          [0.78, 0.44],
          [0.74, -0.3],
          [0.36, -0.86],
        ]),
        side: [
          [0.42, 1.0],
          [0.8, 1.0],
          [1.4, 0.36],
          [1.36, -0.2],
          [1.06, -0.86],
          [0.66, -0.86],
          [0.46, 0],
        ],
      },
      main,
    ),
    0.07,
  );
  const [spur, shield] = cleave(cap, through([0, 1, 0.42], [0, -0.16, 1.3]), 0.05);
  b.armor(
    "knee",
    add(
      plated(
        dent(dent(shield, [0, 0.5, 0.8], inset(0.09, 0.045)), [0, -0.1, 1], inset(0.07, 0.04)),
        0.032,
      ),
      plated(dye(spur, all, signal), 0.028),
      core(cap, 0.1),
      nuts(shield, [0, 0.5, 0.8], 0.17, 0.05),
    ),
    { mat: main, name: "knee" },
  );
  const shell = chamfered(
    carve(
      {
        front: twin([
          [0.62, -0.42],
          [0.96, -1.0],
          [0.98, -1.7],
          [0.68, -2.46],
        ]),
        side: [
          [-0.6, -0.42],
          [0.72, -0.46],
          [1.12, -1.1],
          [1.06, -1.7],
          [0.62, -2.46],
          [-0.34, -2.46],
          [-0.84, -2.02],
          [-1.12, -1.36],
          [-0.96, -0.72],
        ],
      },
      main,
      [0.04, 0, 0],
    ),
    0.1,
  );
  const strip = shave(shave(shave(shell, [1, 0, 0, 0.34]), [-1, 0, 0, 0.26]), [0, 0, -1, 0]);
  const sides = [1, -1].map((k) =>
    cleave(
      shave(shell, k > 0 ? [-1, 0, 0, -0.39] : [1, 0, 0, -0.31]),
      through([0, 1, -0.45], [0, -1.86, 0]),
      0.055,
    ),
  );
  b.armor(
    "knee",
    add(
      plated(dent(dye(strip, all, coal), toward([0, 0, 1], 0.9, 0.2), inset(0.08, 0.04)), 0.026),
      core(shell, 0.12),
      ...sides.flatMap(([low, high], i) => [
        plated(dent(high, [i ? -1 : 1, 0, 0], inset(0.12, 0.05)), 0.032),
        plated(low, 0.03),
      ]),
      nuts(sides[0]![0], [1, 0, 0], 0.14, 0.045),
    ),
    { mat: main, name: "shin" },
  );
  const jack = chamfered(
    carve(
      {
        front: [
          [0.82, -0.6],
          [1.06, -0.6],
          [1.27, -1.1],
          [1.27, -2.0],
          [1.14, -2.62],
          [0.94, -2.62],
          [0.82, -1.4],
        ],
        side: [
          [0.16, -0.6],
          [0.3, -1.2],
          [0.06, -2.62],
          [-0.36, -2.62],
          [-0.74, -1.3],
          [-0.5, -0.6],
        ],
      },
      coal,
    ),
    0.05,
  );
  const [spike, sleeve] = cleave(jack, through([0, 1, 0.3], [1.1, -2.02, 0]), 0.05);
  b.armor(
    "knee",
    add(
      plated(dent(sleeve, [1, 0, 0], inset(0.09, 0.045)), 0.028),
      plated(dye(spike, all, signal), 0.026),
      core(jack, 0.07),
    ),
    { mat: coal, name: "ground anchor" },
  );
  const boost = chamfered(
    carve(
      {
        front: twin([
          [0.42, -0.96],
          [0.62, -1.34],
          [0.6, -2.06],
        ]),
        side: [
          [-0.8, -0.94],
          [-1.1, -0.98],
          [-1.62, -1.5],
          [-1.62, -2.06],
          [-0.7, -2.06],
        ],
      },
      coal,
      [0.05, 0, 0],
    ),
    0.06,
  );
  b.armor(
    "knee",
    add(
      plated(dent(boost, [0, 0, -1], { w: 0.1, deep: 0.08, ink: gun }), 0.03),
      core(boost, 0.1),
      vent([0.3, 0.2, 3, frame], boost, [0, 0, -1], 0, 0, -0.08),
    ),
    { mat: coal, name: "booster" },
  );
  burner(b, "knee", [0.051, -2.459, -1.483], [0, -0.921, -0.39], 0.32, "leg");
}

function foot(b: Blueprint): void {
  const guard = chamfered(
    carve(
      {
        front: twin([
          [0.34, 0.52],
          [0.66, 0.04],
          [0.64, -0.34],
          [0.42, -0.54],
        ]),
        side: [
          [0.5, 0.52],
          [0.72, 0.52],
          [1.12, -0.08],
          [1.1, -0.54],
          [0.46, -0.54],
        ],
      },
      main,
    ),
    0.06,
  );
  b.armor(
    "ankle",
    add(plated(dent(guard, [0, 0.6, 0.7], inset(0.09, 0.045)), 0.03), core(guard, 0.08)),
    { mat: main, name: "shield" },
  );
  const heel = chamfered(
    carve(
      {
        front: twin([
          [0.42, -0.04],
          [0.78, -0.46],
          [0.9, -0.84],
        ]),
        side: [
          [-0.26, -0.04],
          [-0.76, -0.24],
          [-1.7, -0.72],
          [-1.7, -0.84],
          [0.1, -0.84],
          [0.14, -0.4],
        ],
      },
      main,
    ),
    0.06,
  );
  const [spur, hock] = cleave(heel, through([0, 0.3, 1], [0, -0.56, -1.06]), 0.05);
  const pad = carve(
    {
      front: twin([
        [0.84, -0.8],
        [0.8, -1.02],
      ]),
      side: [
        [-1.62, -0.8],
        [-1.5, -1.02],
        [0.06, -1.02],
        [0.1, -0.8],
      ],
    },
    rubber,
  );
  b.armor(
    "ankle",
    add(
      plated(dent(hock, [1, 0.2, 0], inset(0.06, 0.035)), 0.03),
      plated(dye(spur, all, coal), 0.028),
      plated(pad, 0.02),
    ),
    { mat: main, name: "heel" },
  );
  const prong = chamfered(
    carve(
      {
        front: [
          [0.07, 0.5],
          [0.52, 0.5],
          [1.08, 0.08],
          [1.2, -0.2],
          [0.07, -0.2],
        ],
        side: [
          [-0.52, 0.42],
          [-0.1, 0.5],
          [1.0, 0.32],
          [1.84, -0.02],
          [1.84, -0.2],
          [-0.52, -0.2],
        ],
        top: [
          [0.07, 0.96],
          [0.5, 1.86],
          [0.96, 1.8],
          [1.2, 0.7],
          [1.12, -0.52],
          [0.07, -0.52],
        ],
      },
      main,
    ),
    0.055,
  );
  const [claw, rear] = cleave(prong, through([0, 0.4, -1], [0.3, 0, 0.94]), 0.05);
  const sole = carve(
    {
      front: [
        [0.09, -0.16],
        [1.14, -0.16],
        [1.08, -0.341],
        [0.09, -0.341],
      ],
      side: [
        [-0.48, -0.16],
        [-0.44, -0.341],
        [1.7, -0.341],
        [1.8, -0.16],
      ],
      top: [
        [0.09, 0.92],
        [0.5, 1.78],
        [0.94, 1.72],
        [1.16, 0.66],
        [1.08, -0.48],
        [0.09, -0.48],
      ],
    },
    rubber,
  );
  b.armor(
    "toe",
    sym(
      add(
        plated(dent(rear, [0.4, 1, 0.1], inset(0.09, 0.04)), 0.03),
        plated(dye(claw, all, coal), 0.028),
        plated(sole, 0.02),
      ),
    ),
    { mat: main, name: "toe" },
  );
}

function blaster(b: Blueprint): void {
  const held = (s: Solid): Solid => turn(move(s, 0, 0.46, 0), Math.PI / 2, 0, 0);
  const body = chamfered(
    carve(
      {
        side: [
          [-1.4, -0.16],
          [-1.24, 0.42],
          [1.6, 0.52],
          [2.3, 0.4],
          [2.3, -0.36],
          [1.2, -0.5],
          [-0.8, -0.42],
        ],
        front: twin([
          [0.24, 0.52],
          [0.42, 0.32],
          [0.42, -0.28],
          [0.24, -0.5],
        ]),
      },
      main,
    ),
    0.05,
  );
  const [rest, nose] = cleave(body, through([0, -0.3, 1], [0, 0, 1.2]), 0.045),
    [heel, mid] = cleave(rest, through([0, 0.4, 1], [0, 0, -0.7]), 0.045);
  b.armor(
    "gun",
    held(
      add(
        plated(
          [1, -1].reduce((c, s) => dent(c, [s, 0, 0], inset(0.08, 0.04)), mid),
          0.026,
        ),
        plated(dye(heel, all, coal), 0.024),
        plated(dye(nose, all, coal), 0.024),
        core(body, 0.07),
      ),
    ),
    {
      mat: main,
      h: 0.02,
      name: "receiver",
      marks: [1, -1].map((s) => ({
        key: "text/w/FOGHORN",
        at: [0.42 * s, -0.78, 0.5] as V3,
        n: [s, 0, 0] as V3,
        w: 0.68,
        turn: 90 * s,
      })),
    },
  );
  const jaw = (k: number): Cage =>
    chamfered(
      carve(
        {
          side: [
            [1.9, 0.3 * k],
            [2.1, 0.6 * k],
            [4.0, 0.78 * k],
            [4.6, 0.72 * k],
            [4.5, 0.44 * k],
            [2.8, 0.3 * k],
          ],
          front: twin([
            [0.42, 0.8 * k],
            [0.72, 0.56 * k],
            [0.62, 0.28 * k],
          ]),
          top: twin([
            [0.52, 1.9],
            [0.72, 3.8],
            [0.68, 4.6],
          ]),
        },
        main,
      ),
      0.045,
    );
  const lipped = (k: number): Solid => {
    const [body0, rest0] = cleave(jaw(k), through([0, 0.24 * k, 1], [0, 0.76 * k, 3.94]), 0.036),
      [band, lip] = cleave(rest0, through([0, 0.24 * k, 1], [0, 0.76 * k, 4.08]), 0.034);
    return add(
      plated(dent(body0, [0, k, -0.2], inset(0.08, 0.04)), 0.024),
      plated(dye(band, all, signal), 0.014),
      plated(dye(lip, all, coal), 0.02),
    );
  };
  const cheek = chamfered(
    carve(
      {
        side: [
          [2.1, 0.3],
          [4.2, 0.42],
          [4.4, 0],
          [4.2, -0.42],
          [2.1, -0.3],
        ],
        top: [
          [0.4, 2.1],
          [0.54, 4.2],
          [0.6, 4.4],
          [0.76, 4.2],
          [0.76, 3.6],
          [0.58, 2.1],
        ],
      },
      coal,
    ),
    0.035,
  );
  b.armor(
    "gun",
    held(
      add(
        lipped(1),
        lipped(-1),
        sym(plated(dent(cheek, [1, 0, -0.1], inset(0.07, 0.035, gun)), 0.022)),
      ),
    ),
    { mat: main, h: 0.02, name: "muzzle" },
  );
  b.frame(
    "gun",
    held(
      add(
        plated(
          carve(
            {
              side: [
                [2.1, -0.3],
                [2.1, 0.3],
                [3.7, 0.44],
                [3.7, -0.44],
              ],
              front: twin([
                [0.54, 0.44],
                [0.54, -0.44],
              ]),
              top: twin([
                [0.4, 2.1],
                [0.54, 3.7],
              ]),
            },
            gun,
          ),
          0.01,
        ),
        slats(4, 0.42, 0.26, 3.76, 4.24, frame),
        ...[-0.26, 0, 0.26].map((x) =>
          plated(
            carve(
              {
                side: [
                  [3.68, -0.28],
                  [3.68, 0.28],
                  [3.74, 0.28],
                  [3.74, -0.28],
                ],
                front: [
                  [x - 0.03, -0.28],
                  [x + 0.03, -0.28],
                  [x + 0.03, 0.28],
                  [x - 0.03, 0.28],
                ],
              },
              eye,
            ),
            0.004,
          ),
        ),
        handle(
          [
            [-0.28, -0.38],
            [0.2, -0.38],
            [0.08, -1.14],
            [-0.34, -1.14],
          ],
          0.15,
        ),
        paint(
          tube(
            [
              [0, -0.42, 0.6],
              [0, -0.76, 0.56],
              [0, -0.8, 0.26],
              [0, -0.7, 0.08],
            ],
            0.04,
          ),
          trim,
        ),
        plated(
          chamfered(
            carve(
              {
                side: [
                  [0.72, -0.44],
                  [1.7, -0.48],
                  [1.6, -1.16],
                  [0.86, -1.2],
                ],
                front: twin([
                  [0.24, -0.44],
                  [0.3, -0.7],
                  [0.24, -1.2],
                ]),
              },
              coal,
            ),
            0.05,
          ),
          0.024,
        ),
        plated(
          chamfered(
            carve(
              {
                side: [
                  [-0.6, 0.46],
                  [-0.44, 0.84],
                  [0.9, 0.84],
                  [1.1, 0.5],
                ],
                front: twin([
                  [0.1, 0.86],
                  [0.18, 0.7],
                  [0.18, 0.46],
                ]),
              },
              gun,
            ),
            0.03,
          ),
          0.018,
        ),
        paint(move(cyl(0.1, 0.9, 1.0, "z", 0.01), 0, 0.7, 0), eye),
      ),
    ),
    { h: 0.018, name: "grip and scope" },
  );
  b.muzzles.gun = { bone: "gun", at: [0, -4.603, 0.469] };
  b.muzzles.fore = { bone: "gun", at: [-0.085, -1.961, 0] };
}
