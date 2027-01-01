import type { V2 } from "#/vec.ts";
import { curved, roll, type Plan } from "./plan.ts";

export const FALL = { spread: 32, wind: [0.92, 0.39] as V2 };

const creeks: V2[][] = [
  [
    [196, -500],
    [168, -430],
    [178, -372],
    [142, -318],
    [104, -270],
    [62, -230],
    [18, -202],
    [-30, -194],
    [-64, -166],
    [-84, -144],
    [-117, -103],
    [-164, -62],
    [-206, -44],
    [-240, -8],
    [-240, 36],
    [-252, 72],
    [-284, 90],
    [-318, 146],
    [-300, 200],
    [-262, 248],
    [-230, 300],
    [-238, 360],
    [-208, 424],
    [-228, 500],
  ],
  [
    [500, 118],
    [440, 130],
    [388, 110],
    [330, 124],
    [286, 104],
    [246, 80],
    [228, 36],
    [214, -8],
  ],
  [
    [84, 500],
    [114, 420],
    [120, 340],
    [98, 264],
    [58, 218],
    [14, 196],
    [-28, 204],
  ],
];
export const CREEKS = creeks.map(curved);

const CARCASS: readonly (readonly [from: V2, to: V2, thick: number, thin: number])[] = [
  [[-84, 0], [84, 0], 47, 47],
  [[84, 0], [142, 0], 40, 37],
  [[-84, 0], [-214, 0], 32, 15],
  [[-46, 40], [-66, 102], 9, 2],
  [[16, 40], [30, 112], 10, 2],
  [[66, 36], [90, 92], 9, 4],
  [[-10, -40], [-26, -118], 10, 2],
  [[46, -40], [74, -96], 9, 2],
  [[-84, -22], [-92, -108], 9, 4],
  ...[-1, 1].flatMap((e): [V2, V2, number, number][] => [
    [[-92, e * 126], [-92, e * 126], 19, 19],
    [[92, e * 108], [92, e * 108], 18, 18],
    [[-28, e * 232], [-28, e * 232], 18, 18],
    [[-300, e * 112], [-286, e * 96], 25, 18],
  ]),
];
const MELD = 14;

const within = (x: number, z: number): number =>
  CARCASS.reduce((most, [a, b, thick, thin]) => {
    const [dx, dz] = [b[0] - a[0], b[1] - a[1]];
    const long = dx * dx + dz * dz;
    const t = long ? Math.min(1, Math.max(0, ((x - a[0]) * dx + (z - a[1]) * dz) / long)) : 0;
    const [u, v] = [x - a[0] - dx * t, z - a[1] - dz * t];
    const own = thick + (thin - thick) * t - Math.sqrt(u * u + v * v);
    const k = Math.max(0, 1 - Math.abs(own - most) / MELD);
    return Math.max(own, most) + (k * k * MELD) / 4;
  }, -1e3);

export const tideway = (): Plan => ({
  ways: CREEKS,
  wind: FALL.wind,
  spot(x, z, o) {
    const half = 6.4 + roll(x, z, 96, 31) * 2.8 + roll(x, z, 27, 32) * 1.4;
    const foul =
      within(
        x + roll(x, z, 46, 33) * 15 + roll(x, z, 15, 34) * 4,
        z + roll(x, z, 46, 35) * 15 + roll(x, z, 15, 36) * 4,
      ) +
      roll(x, z, 21, 37) * 3;
    return {
      shore: half - o.way,
      kind: 0.5 + foul / (2 * FALL.spread),
      way: o.way,
      stain: 0,
    };
  },
});
