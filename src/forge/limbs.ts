import { sub, unit, type V2, type V3 } from "#/vec.ts";
import {
  all,
  along,
  core,
  facing,
  facings,
  flat,
  rod,
  staves,
  steps,
  twin,
  vent,
  type Cut,
} from "./armour.ts";
import type { Blueprint } from "./blueprint.ts";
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
  through,
  type Cage,
} from "./cage.ts";
import { M } from "./kit.ts";
import { add, cyl, move, paint, sym, tube, type Solid } from "./sdf.ts";
import { hinge } from "./skeleton.ts";

const { eye, frame, gun, rubber, trim } = M;

export const visor = (b: Blueprint, whole: Cage, ...lids: readonly Cut[]): void =>
  b.frame(
    "head",
    add(
      core(whole, 0.12),
      plated(
        dye(
          lids.reduce((c, q) => shave(c, q), swollen(whole, -0.05)),
          all,
          eye,
        ),
        0,
      ),
    ),
    { h: 0.016, name: "visor" },
  );
export const crownPlates = (
  b: Blueprint,
  [behind, before]: readonly [Cage, Cage],
  way: V3,
  by: number,
  [mat, back]: readonly [number, number],
): void =>
  b.armor(
    "head",
    add(
      plated(facings(before, way, 0.06, 0.022, 0.8, by), 0.014),
      plated(dye(behind, all, back), 0.014),
    ),
    { mat, h: 0.016, name: "crown" },
  );

export const ridgedRump = (b: Blueprint, c: Cage, mat: number): void =>
  b.armor("pelvis", plated(facings(c, [0.25, 0.1, -1], 0.08, 0.045), 0.026), { mat, name: "rump" });
export const flatRump = (b: Blueprint, c: Cage, mat: number): void =>
  b.armor("pelvis", plated(facing(c, [0, 0.2, -1], 0.1, 0.04, 0.9, 0.4), 0.028), {
    mat,
    name: "rump",
  });
export const skirtPin = (b: Blueprint, r: number, w: number, x = 0.06, y = 0.05): void =>
  b.frame("skirtS", paint(move(cyl(r, -w, w, "z", 0.02), x, y, 0), gun), { name: "hinge" });
export const sternPlates = (b: Blueprint, c: Cage, gap: number, mat: number): void => {
  b.armor(
    "skirtB",
    add(
      ...cleave(c, [1, 0, 0, 0], gap).map((q) =>
        plated(facing(q, [0, 0.2, -1], 0.1, 0.04, 0.8, 0.14), 0.026),
      ),
      core(c, 0.12),
    ),
    { mat, name: "stern plate" },
  );
  hinge(b, "skirtB", 0.42, 0.04, 0.1);
};

export const upperArm = (b: Blueprint, c: Cage, mat: number, w: number, bevel = 0.026): void =>
  b.armor("shoulder", plated(facing(facing(c, [1, 0, 0], w), [0, 0, 1], w), bevel), {
    mat,
    name: "upper arm",
  });
export const forearm = (
  b: Blueprint,
  c: Cage,
  [mat, ends]: readonly [number, number],
  ...cuts: readonly Cut[]
): void => {
  const [cuff, plate, elbow] = steps(c, 0.045, ...cuts);
  const panelled = facing(
    facing(facing(plate!, [1, 0, 0], 0.08), [-1, 0, 0], 0.08),
    [0, 0, 1],
    0.08,
  );
  b.armor(
    "elbow",
    add(
      plated(dye(cuff!, all, ends), 0.026),
      plated(panelled, 0.028),
      plated(dye(elbow!, all, ends), 0.024),
      core(c, 0.09),
      vent([0.18, 0.2, 4, frame], plate!, [0, 0, -1], 0, 0, -0.02),
    ),
    { mat, name: "forearm" },
  );
};

const shells = (c: Cage, behind: Cut, middle: number): [rear: Cage, inner: Cage, outer: Cage] => {
  const [rear, front] = cleave(c, behind, 0.05);
  return [rear, ...cleave(front, through([1, 0, 0], [middle, 0, 0]), 0.045)];
};
export const hamstring = (c: Cage, ink: number): Solid =>
  plated(facing(dye(c, all, ink), [-1, 0, -0.2], 0.1, 0.04, 0.8, 0.5), 0.028);
export const thighPlates = (
  b: Blueprint,
  c: Cage,
  [mat, ink]: readonly [number, number],
  w: number,
  ...cuts: readonly Cut[]
): void => {
  const [rear, inner, outer] = shells(c, through([0.4, 0, 1], [0.1, 0, -0.08]), 0.04),
    [top, long, ...foot] = steps(outer, 0.05, ...cuts);
  b.armor(
    "hip",
    add(
      hamstring(rear, ink),
      plated(facing(dye(inner, all, ink), [-0.4, 0, 1], 0.09, 0.04, 0.8, 0.5), 0.026),
      plated(dye(top!, all, ink), 0.028),
      plated(facing(long!, [0.4, 0, 1], w, 0.045, 0.7, 0.3), 0.028),
      ...foot.map((q) => plated(dye(q, all, ink), 0.024)),
      core(c, 0.09),
    ),
    { mat, name: "thigh" },
  );
};

export const shinPlates = (
  b: Blueprint,
  c: Cage,
  [mat, inside, hem]: readonly [number, number, number],
  behind: Cut,
  above: Cut,
): void => {
  const [back, inner, outer] = shells(c, behind, 0.03),
    [long, low] = steps(outer, 0.05, above);
  b.armor(
    "knee",
    add(
      plated(facing(long!, [0.5, 0, 0.8], 0.1, 0.045, 0.8, 0.3), 0.028),
      plated(dye(low!, all, hem), 0.026),
      plated(facing(dye(inner, all, inside), [-0.5, 0, 0.8], 0.1, 0.04, 0.8, 0.3), 0.026),
      plated(
        dent(facing(back, [1, 0, -0.2], 0.12, 0.045, 0.8, 0.3), [0, 0.1, -1], {
          w: 0.14,
          deep: 0.1,
          ink: gun,
        }),
        0.028,
      ),
      core(c, 0.12),
    ),
    { mat, name: "shin" },
  );
};
interface Hocked {
  hock: V3;
  ankle: V3;
  w: number;
  inks: readonly [shell: number, dark: number, spur: number];
  spur: number;
}
export const hockPlates = (b: Blueprint, { hock, ankle, w, inks, spur }: Hocked): void => {
  const [shell, dark, tip] = inks,
    long = Math.hypot(...hock),
    low = Math.hypot(...sub(hock, ankle)),
    tibia = chamfered(
      carve(
        {
          front: twin([
            [w * 0.8, 0.1],
            [w, -0.8],
            [w * 0.84, -long * 0.62],
            [w * 0.5, -long - 0.3],
          ]),
          side: [
            [-0.16, -0.1],
            [0.5, 0.1],
            [w * 1.36, -0.5],
            [w * 1.3, -1.3],
            [w * 0.6, -long - 0.06],
            [-w * 0.5, -long - 0.34],
            [-w * 1.1, -long + 0.24],
            [-w * 1.1, -1.3],
          ],
        },
        shell,
      ),
      0.04,
    ),
    [rear, front] = cleave(tibia, through([0, 0, 1], [0, 0, 0]), 0.06),
    [plate, hem] = steps(front, 0.05, flat(-long * 0.68)),
    cannon = chamfered(
      carve(
        {
          front: twin([
            [w * 0.5, 0.24],
            [w * 0.62, -0.4],
            [w * 0.42, -low + 0.3],
          ]),
          side: [
            [-w * 0.6, 0.3],
            [w * 0.34, 0.1],
            [w * 0.6, -0.5],
            [w * 0.42, -low + 0.3],
            [-w * 0.36, -low + 0.3],
            [-w * 0.7, -0.5],
          ],
        },
        shell,
      ),
      0.035,
    ),
    [sinew, facia] = cleave(cannon, through([0, 0, 1], [0, 0, 0.04]), 0.05),
    spike = chamfered(
      carve(
        {
          front: twin([
            [w * 0.5, -0.3],
            [w * 0.5, 0.2],
            [0.03, spur],
          ]),
          side: [
            [-0.3, -0.3],
            [0.34, -0.3],
            [0.3, 0.2],
            [0.04, spur],
            [-0.04, spur],
            [-0.34, 0.2],
          ],
        },
        tip,
      ),
      0.03,
    );
  b.armor(
    "knee",
    add(
      along(
        add(
          plated(facings(plate!, [0.6, 0, 0.8], 0.09, 0.045, 0.7, 0.2), 0.024),
          plated(dye(hem!, all, dark), 0.022),
          plated(facings(dye(rear, all, dark), [0.7, 0, -0.7], 0.09, 0.04, 0.7, 0.2), 0.024),
          core(tibia, 0.09),
        ),
        unit([-hock[0], -hock[1], -hock[2]]),
        [0, 0, 1],
        [0, 0, 0],
      ),
      along(
        add(plated(facia, 0.02), plated(dye(sinew, all, dark), 0.02), core(cannon, 0.07)),
        unit(sub(hock, ankle)),
        [0, 0, 1],
        hock,
      ),
      along(plated(spike, 0.018), [0, 0.5, -0.866], [0, 0.866, 0.5], hock),
    ),
    { mat: shell, name: "hocked shin" },
  );
};
type Hoop = readonly [top: number, foot: number, r: number, base: number, ink: number];
export const pillar = (
  b: Blueprint,
  [x, z]: V2,
  hoops: readonly Hoop[],
  fold: Cut,
  mat: number,
): void =>
  b.armor(
    "knee",
    move(
      add(
        ...hoops.map(([top, foot, r, base, ink]) => {
          const ring = shave(
            rod(
              [
                [foot, base],
                [top, r],
              ],
              ink,
              12,
            ),
            fold,
          );
          return plated(
            top - foot > 0.5 ? facings(ring, [0.7, 0, 0.7], 0.09, 0.04, 0.6, 0.2) : ring,
            0.026,
          );
        }),
      ),
      x,
      0,
      z,
    ),
    { mat, name: "pillar" },
  );
interface Flare {
  arch: readonly [x: number, y: number, half: number, slope: number];
  foot: number;
  band: number;
  inks: readonly [shell: number, hem: number];
}
export const flaredHem = (
  b: Blueprint,
  bell: Cage,
  { arch: [x, y, half, slope], foot, band, inks: [shell, hem] }: Flare,
): void =>
  b.armor(
    "knee",
    add(
      ...staves(bell, 0.2).flatMap(({ plate, n }) => {
        if (n[2] < -0.85) return [];
        const side = Math.abs(n[0]) < 0.1 ? 0 : Math.sign(n[0]),
          brow = (up: number, k: 1 | -1): Cut =>
            through([k * slope * side, k, 0], [x + side * half, y + up, 0]),
          open = n[2] > 0.3;
        return steps(
          chamfered(open ? shave(plate, brow(0, -1)) : plate, 0.04),
          0.06,
          open ? brow(band, 1) : flat(foot + band),
        ).map((q, i) =>
          plated(facing(dye(q, all, i ? hem : shell), n, 0.11, 0.045, 0.9, 0.2), 0.026),
        );
      }),
    ),
    { mat: shell, name: "hem" },
  );
interface Pad {
  floor: number;
  rise: number;
  w: number;
  z: V2;
  toe: V3;
  split: number;
  inks: readonly [shell: number, rim: number];
}
export const roundFoot = (
  b: Blueprint,
  { floor, rise, w, z: [back, front], toe, split, inks: [shell, rim] }: Pad,
): void => {
  const middle = (back + front) / 2,
    long = (front - back) / 2,
    oval = (k: number): V2[] =>
      Array.from({ length: 12 }, (_, i): V2 => {
        const a = ((i + 0.5) / 12) * Math.PI * 2;
        return [Math.sin(a) * w * k, middle + Math.cos(a) * long * k];
      }),
    hoof = ribbed3(
      [
        { at: floor + 0.2, p: oval(1) },
        { at: floor + rise * 0.56, p: oval(0.96) },
        { at: floor + rise, p: oval(0.7) },
      ],
      "y",
      shell,
    ),
    tread = ribbed3(
      [
        { at: floor, p: oval(0.94) },
        { at: floor + 0.18, p: oval(0.97) },
      ],
      "y",
      rubber,
    ),
    cut = through([0, 0.2, 1], [0, floor, split]),
    dressed = (c: Cage): Solid => {
      const [upper, hem] = steps(c, 0.045, flat(floor + rise * 0.56));
      return add(
        plated(facings(upper!, [0, 0.8, 0.6], 0.09, 0.04, 0.5, 0.2), 0.026),
        plated(dye(hem!, all, rim), 0.026),
      );
    },
    [heel, tip] = cleave(hoof, cut, 0.07),
    [rear, fore] = cleave(tread, cut, 0.07);
  b.armor("ankle", add(dressed(heel), plated(rear, 0.018)), { mat: shell, name: "heel" });
  b.armor("toe", move(add(dressed(tip), plated(fore, 0.018)), 0, -toe[1], -toe[2]), {
    mat: shell,
    name: "toe",
  });
};
export const calfPlates = (b: Blueprint, c: Cage, mat: number, bevel = 0.028): void =>
  b.armor(
    "knee",
    plated(
      facing(facing(c, [0.8, 0, -0.6], 0.1, 0.045, 0.85, 0.3), [0, 0, -1], 0.12, 0.05, 0.85, 0.3),
      bevel,
    ),
    { mat, name: "calf" },
  );
export const booster = (b: Blueprint, c: Cage, mat: number, slot: V2, rim = 0.08): void =>
  b.armor(
    "knee",
    add(
      plated(dent(c, [0, 0, -1], { w: rim, deep: 0.06, ink: gun }), 0.024),
      vent([...slot, 5, frame], c, [0, 0, -1], 0, 0, -0.06),
    ),
    { mat, name: "booster" },
  );

export const instep = (
  b: Blueprint,
  c: Cage,
  [mat, below]: readonly [number, number],
  cut: Cut,
): void => {
  const [low, high] = cleave(c, cut, 0.045);
  b.armor(
    "ankle",
    add(
      plated(facings(high, [0.4, 0.5, 0.7], 0.07, 0.035), 0.024),
      plated(dye(low, all, below), 0.022),
      core(c, 0.07),
    ),
    { mat, name: "shield" },
  );
};
export const footArch = (top: number, w: number, ink: number): Cage =>
  chamfered(
    carve(
      {
        side: [
          [-0.62, -0.2],
          [-0.4, 0.26],
          [0.34, 0.3],
          [0.94, -0.3],
          [1.3, -0.72],
          [1.2, -0.94],
          [-0.6, -0.94],
        ],
        front: twin([
          [top, 0.34],
          [w, -0.2],
          [w, -0.94],
        ]),
      },
      ink,
    ),
    0.045,
  );
export const heelPlates = (b: Blueprint, c: Cage, pad: Cage, mat: number): void =>
  b.armor("ankle", add(plated(facing(c, [0, 0.6, -0.8], 0.08), 0.026), plated(pad, 0.018)), {
    mat,
    name: "heel",
  });
export const forkedToe = (
  b: Blueprint,
  prong: Cage,
  sole: Cage,
  [mat, tip]: readonly [number, number],
  z: number,
): void => {
  const [claw, rear] = cleave(prong, through([0.2, 0.4, -1], [0.3, 0, z]), 0.045);
  b.armor(
    "toe",
    sym(
      add(
        plated(facing(rear, [0.4, 1, 0.1], 0.08, 0.035, 0.7, 0.1), 0.026),
        plated(dye(claw, all, tip), 0.022),
        plated(sole, 0.018),
      ),
    ),
    { mat, name: "toe" },
  );
};

export const handle = (side: readonly V2[], w: number, ink: number = rubber): Solid => {
  const ys = side.map((q) => q[1]);
  return plated(
    chamfered(
      carve(
        {
          side,
          front: twin([
            [w, Math.max(...ys)],
            [w, Math.min(...ys)],
          ]),
        },
        ink,
      ),
      0.04,
    ),
    0.02,
  );
};
export const triggerGuard = (points: readonly V3[]): Solid => paint(tube(points, 0.035), trim);
export const scoped = (c: Cage, z = 0): Solid[] => [
  plated(dent(c, [0, 0.2, 1], { w: 0.03, deep: 0.05, ink: eye }), 0.012),
  paint(move(cyl(0.09, 0.44, 0.66, "y", 0.01), 0, 0, z), frame),
];
