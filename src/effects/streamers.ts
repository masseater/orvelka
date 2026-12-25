import type { V } from "#/render/index.ts";
import type { JetForm, Stage } from "#/tuning/index.ts";
import { cross, gain, unit, type V3 } from "#/vec.ts";
import { GLOW } from "./glows.ts";
import { SOOT, type Kit } from "./kit.ts";
import { SPUME } from "./splash.ts";

export interface Point {
  x: number;
  y: number;
  z: number;
  run: number;
  heft: number;
}
type Place = Omit<Point, "run" | "heft"> & Partial<Point>;

interface Spot {
  at: V;
  way: V3;
  side: V3;
  up: V3;
  age: number;
  run: number;
}

export interface Flown {
  core: readonly Point[];
  sides: readonly (readonly Point[])[];
  tint: V;
  glow: number;
  near: (p: Place) => number;
}
type Streamer = (kit: Kit, flown: Flown) => void;
type Shed = (kit: Kit, at: V, drift: V, tint: V, stage: Stage) => void;

const spotAt = (p: Point, q: Point, k: number, age: number): Spot => {
  const way = unit([q.x - p.x, q.y - p.y, q.z - p.z]);
  const side = unit(cross(Math.abs(way[1]) > 0.94 ? [1, 0, 0] : [0, 1, 0], way));
  return {
    at: [p.x + (q.x - p.x) * k, p.y + (q.y - p.y) * k, p.z + (q.z - p.z) * k],
    way,
    side,
    up: cross(way, side),
    age,
    run: p.run + (q.run - p.run) * k,
  };
};

const spots = (pts: readonly Point[], step: number, offset = 0): Spot[] => {
  if (pts.length < 2) return [];
  const out: Spot[] = [];
  const last = pts.at(-1)!.run;
  let i = 1;
  for (let d = Math.ceil((pts[0]!.run - offset) / step) * step + offset; d < last; d += step) {
    while (pts[i]!.run < d) i++;
    const [p, q] = [pts[i - 1]!, pts[i]!];
    const k = (d - p.run) / Math.max(0.001, q.run - p.run);
    out.push(spotAt(p, q, k, 1 - (i - 1 + k) / (pts.length - 1)));
  }
  return out;
};

const fine = (pts: readonly Point[], cuts: number): Spot[] => {
  if (pts.length < 2) return [];
  const n = (pts.length - 1) * cuts;
  return Array.from({ length: n + 1 }, (_, j) => {
    const i = Math.min(pts.length - 2, Math.floor(j / cuts));
    return spotAt(pts[i]!, pts[i + 1]!, j / cuts - i, 1 - j / n);
  });
};

const beside = ({ at, way, side, up }: Spot, across: number, rise: number, behind = 0): Place => ({
  x: at[0] + side[0] * across + up[0] * rise - way[0] * behind,
  y: at[1] + side[1] * across + up[1] * rise - way[1] * behind,
  z: at[2] + side[2] * across + up[2] * rise - way[2] * behind,
});

const line = (
  { trails }: Kit,
  { tint, glow, near }: Flown,
  pts: readonly Place[],
  wide: (fresh: number) => number,
  bright: number,
  alpha: (fresh: number) => number,
): void => {
  const at = (t: number): Place => pts[Math.round(t * (pts.length - 1))]!;
  if (pts.length > 1)
    trails.add(
      pts,
      (t) => wide(t) * (at(t).heft ?? 1),
      gain(tint, bright),
      (t) => alpha(t) * glow * near(at(t)),
    );
};

const ribbons =
  (wide: (fresh: number) => number, bright: number, alpha: (fresh: number) => number): Streamer =>
  (kit, flown) => {
    for (const pts of flown.sides) line(kit, flown, pts, wide, bright, alpha);
  };
const single =
  (wide: (fresh: number) => number, bright: number, alpha: (fresh: number) => number): Streamer =>
  (kit, flown) =>
    line(kit, flown, flown.core, wide, bright, alpha);

const strands =
  (
    count: number,
    cuts: number,
    offset: (spot: Spot, i: number) => readonly [across: number, rise: number],
    wide: (fresh: number) => number,
    bright: number,
    alpha: (fresh: number) => number,
  ): Streamer =>
  (kit, flown) => {
    const list = fine(flown.core, cuts);
    for (let i = 0; i < count; i++)
      line(
        kit,
        flown,
        list.map((s) => beside(s, ...offset(s, i))),
        wide,
        bright,
        alpha,
      );
  };
const twisted =
  (count: number, pitch: number, radius: (age: number) => number) =>
  ({ run, age }: Spot, i: number): readonly [number, number] => {
    const turn = (run / pitch + i / count) * Math.PI * 2;
    return [Math.cos(turn) * radius(age), Math.sin(turn) * radius(age)];
  };

const rings: Streamer = (kit, flown) => {
  for (const s of spots(flown.core, 6)) {
    const r = 1.1 + 3 * s.age;
    const hoop = Array.from({ length: 21 }, (_, i) =>
      beside(s, Math.cos((i / 20) * Math.PI * 2) * r, Math.sin((i / 20) * Math.PI * 2) * r),
    );
    line(
      kit,
      flown,
      hoop,
      () => 0.46 - 0.16 * s.age,
      2.1,
      () => (1 - s.age) ** 0.7 * 0.95,
    );
  }
};

const BARB = [
  [1.1, 1.5],
  [-1.1, 1.5],
] as const;
const barbs: Streamer = (kit, flown) => {
  line(
    kit,
    flown,
    flown.core,
    () => 0.14,
    2,
    (t) => t * 0.8,
  );
  for (const s of spots(flown.core, 6))
    for (const [across, rise] of BARB)
      line(
        kit,
        flown,
        [beside(s, across, rise, 2.6), beside(s, 0, 0), beside(s, -across, -rise, 2.6)],
        () => 0.28,
        2.3,
        () => (1 - s.age) ** 0.7 * 0.95,
      );
};

const [LETTER, DASH, DOT] = [11.4, [0, 5.4], [7.6, 9.2]] as const;
const dashes: Streamer = (kit, flown) => {
  for (const [from, to] of [DASH, DOT]) {
    const ends = spots(flown.core, LETTER, to);
    for (const s of spots(flown.core, LETTER, from)) {
      const e = ends.find((q) => q.run > s.run);
      if (e && e.run - s.run < LETTER)
        line(
          kit,
          flown,
          [beside(s, 0, 0), beside(e, 0, 0)],
          () => 0.6,
          2.6,
          () => (1 - s.age) ** 0.6,
        );
    }
  }
};

const PUFF = [-1, -0.92, -0.7, -0.38, 0, 0.38, 0.7, 0.92, 1];
const puffs: Streamer = (kit, flown) => {
  for (const s of spots(flown.core, 6.6)) {
    const r = 1.3 + 1.1 * s.age;
    line(
      kit,
      flown,
      PUFF.map((d) => beside(s, 0, 0, d * r)),
      (t) => r * Math.sqrt(1 - PUFF[Math.round(t * (PUFF.length - 1))]! ** 2) + 0.02,
      1,
      () => (1 - s.age) ** 0.6,
    );
  }
};
const smoke: Streamer = (kit, flown) =>
  line(
    kit,
    { ...flown, tint: SOOT },
    flown.core,
    (t) => 1.2 + 1.3 * (1 - t),
    0.3,
    (t) => t ** 0.7,
  );

export const STREAMERS: Partial<Record<JetForm, Streamer>> = {
  cone: ribbons(
    (t) => 0.08 + t * 0.5,
    2.1,
    (t) => t ** 1.6 * 0.62,
  ),
  thread: single(
    (t) => 0.1 + t * 0.14,
    2.6,
    (t) => t ** 0.7 * 0.95,
  ),
  bow: strands(
    2,
    2,
    ({ age }, i) => [(i ? 1 : -1) * (0.7 + 4.4 * age), (i ? 1 : -1) * (0.5 + 3.4 * age)],
    (t) => 0.62 - 0.3 * t,
    2,
    (t) => t ** 0.7 * 0.85,
  ),
  rays: strands(
    5,
    2,
    twisted(5, Infinity, (age) => 1.2 + 1.6 * age),
    (t) => 0.09 + 0.09 * t,
    2.6,
    (t) => t ** 0.8,
  ),
  barbs,
  rope: strands(
    2,
    6,
    twisted(2, 6.4, () => 0.66),
    () => 0.36,
    2.2,
    (t) => t ** 0.8 * 0.95,
  ),
  screw: strands(
    1,
    6,
    twisted(1, 10, (age) => 0.6 + 2.6 * age),
    (t) => 0.3 + 0.16 * t,
    2.2,
    (t) => t ** 0.8 * 0.95,
  ),
  rings,
  dashes,
  puffs,
  soot: smoke,
  lamp: single(
    (t) => 0.5 + 4.2 * (1 - t),
    1.7,
    (t) => t ** 1.1 * 0.62,
  ),
  foam: ribbons(
    (t) => 0.5 + 1.1 * (1 - t),
    1.15,
    (t) => t ** 0.8 * 0.85,
  ),
};

export const TOWED: Partial<Record<JetForm, number>> = { thread: 4 };
export const LENGTHS: Partial<Record<JetForm, number>> = {
  thread: 30,
  rings: 16,
  lamp: 9,
  foam: 16,
};

const near = (kit: Kit, at: V, r: number): V => [
  at[0] + kit.r(r),
  at[1] + kit.r(r),
  at[2] + kit.r(r),
];

export const SHEDS: Partial<Record<JetForm, Shed>> = {
  soot: (kit, at, drift, _, stage) =>
    kit.clouds.add({
      at: near(kit, at, 0.5),
      vel: [drift[0] * 0.5, drift[1] * 0.5 + 0.05, drift[2] * 0.5],
      size: kit.r(2.2, 1.5),
      grow: 0.14,
      life: 24,
      tint: SOOT,
      alpha: 0.85,
      drag: 0.88,
      lift: 0.005,
      from: 3,
      lit: kit.lit(stage, ...at),
    }),
  bubbles: (kit, at, drift, tint) => {
    for (let i = 0; i < 2; i++)
      kit.glows.add(GLOW.ring, {
        at: near(kit, at, 1.6),
        vel: [drift[0] * 0.6 + kit.r(0.05), drift[1] * 0.6 + 0.06, drift[2] * 0.6 + kit.r(0.05)],
        size: kit.r(1.25, 0.45),
        color: gain(tint, 1.7),
        life: kit.r(26, 16),
        drag: 0.93,
        fall: -0.006,
        hold: 0.8,
        spin: 0,
      });
  },
  drips: (kit, at, drift, tint) => {
    for (let i = 0; i < 4; i++)
      kit.glows.add(GLOW.streak, {
        at: near(kit, at, 1),
        vel: [drift[0] * 1.2 + kit.r(0.1), drift[1] + kit.r(0.1), drift[2] * 1.2 + kit.r(0.1)],
        size: kit.r(0.5, 0.3),
        color: gain(tint, 2.4),
        life: kit.r(30, 20),
        drag: 0.95,
        fall: 0.055,
        stretch: 2.6,
        hold: 0.7,
      });
  },
  spray: (kit, at, drift, tint, stage) => {
    kit.clouds.add({
      at: near(kit, at, 0.7),
      vel: [drift[0], drift[1] + 0.25, drift[2]],
      size: kit.r(1.5, 0.9),
      grow: 0.09,
      life: 18,
      tint: SPUME,
      alpha: 0.7,
      drag: 0.9,
      lift: -0.018,
      from: kit.r(9, 4),
      lit: kit.lit(stage, ...at),
    });
    for (let i = 0; i < 5; i++)
      kit.glows.add(GLOW.streak, {
        at: near(kit, at, 0.8),
        vel: [
          drift[0] * 1.4 + kit.r(0.24),
          drift[1] + kit.r(0.8, 0.15),
          drift[2] * 1.4 + kit.r(0.24),
        ],
        size: 0.18,
        color: gain(tint, 1.9),
        life: kit.r(20, 13),
        drag: 0.95,
        fall: 0.07,
        stretch: 2.2,
        hold: 0.8,
      });
  },
};
