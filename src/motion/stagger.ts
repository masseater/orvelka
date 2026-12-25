import { clamp } from "#/math.ts";
import { ST, type Fighter } from "#/sim/index.ts";
import type { ReactionKind } from "#/tuning/index.ts";
import { crumple } from "./downed.ts";
import { ease, mix, play, type Key } from "./keyframes.ts";
import { armL, armR, feet, flipped, legs, type Part, type Pose } from "./pose.ts";
import { add, blend, over, put, type Blow, type Ctx, type Palm, type Plan } from "./posing.ts";

const snap = (t: number): number => Math.sin(clamp(t, 0, 1) * 1.57);
const bell = (t: number, rise: number, hold: number, fall: number): number =>
  ease(t / rise) * (1 - ease((t - rise - hold) / fall));
const landed = (c: Ctx): boolean => c.f.grounded === 1;
const askew = (z: Blow): number => (z.across < 0 ? -1 : 1) * Math.max(Math.abs(z.across), 0.6);

const LOFTED: Part = {
  pitch: -0.34,
  waistX: -0.3,
  chestX: -0.5,
  headX: -0.8,
  ...armR([0.45, 0.75, -0.45]),
  ...armL([0.3, 0.9, -0.55]),
  ...legs([0.8, 0.55, 0.6, 0.18], [0.15, 0.95, 0.9, 0.22]),
  sail: 0.5,
  sailUp: -0.3,
};
const CAUGHT: Part = {
  pitch: 0.32,
  roll: 0,
  waistX: 0.4,
  chestX: 0.5,
  headX: 0.42,
  ...feet(1.8, 2.0, 1.7, -2.1, 0.35, 0.5, 0.6),
  ...armR([0.25, 0.75, -0.5]),
  ...armL([-0.85, 0.3, -0.3]),
  sail: 0.1,
  sailUp: -0.4,
  sailBack: 0.3,
};
const DANGLING = legs([0.45, 1.05, 0.7, 0.14], [0.05, 0.85, 0.85, 0.18]);

const GIVE = { chest: 0.95, arms: 1.1 } as const;
const lurch = (p: Pose, c: Ctx, on: { snapped: number; late: number; back: number }): void => {
  const { blow: z, stateFrame } = c;
  const { snapped: q, back } = on;
  const chest = Math.min(q, GIVE.chest);
  const late = Math.min(on.late, GIVE.arms);
  const side = askew(z);
  const reel = Math.sin(stateFrame * 0.3) * Math.exp(-stateFrame / 26) * z.k;
  add(p, {
    pitch: 0.4 * q * z.ahead,
    pz: 1.2 * q * z.ahead,
    px: 1.0 * q * z.across,
    roll: -0.36 * q * side,
    yaw: -0.24 * q * side,
    py: -1.5 * q,
    waistX: 0.38 * q * z.ahead + 0.12 * late,
    chestX: 0.5 * chest * z.ahead + 0.1 * late,
    waistY: -0.52 * q * side,
    chestY: -0.7 * chest * side + 0.12 * reel,
    chestZ: -0.42 * chest * side + 0.08 * reel,
    headX: -0.75 * (q - late * 0.8) * z.ahead + 0.2 * late,
    headY: 0.7 * (q - late * 0.6) * z.across,
    headZ: 0.3 * q * side,
    rx: (1.0 * late - 0.4 * q) * z.ahead,
    rz: 1.05 * late + 0.1,
    ry: -0.3 * late * z.across,
    re: 0.2 * late,
    lx: (1.15 * late - 0.4 * q) * z.ahead,
    lz: 1.15 * late + 0.1,
    ly: -0.3 * late * z.across,
    le: 0.2 * late,
    sail: 0.7 * late,
    sailUp: 0.5 * late,
    sailBack: -0.4 * q * z.ahead,
  });
  if (landed(c))
    put(
      p,
      {
        ...feet(
          1.0 + 0.5 * side,
          1.5 + 1.2 * z.ahead,
          1.0 - 0.5 * side,
          -1.7 + 1.0 * z.ahead,
          0.2,
          0.4,
          0.35,
        ),
        py: Math.min(p.py, -1.5 - 0.9 * back),
      },
      back * 0.9,
    );
  else
    put(
      p,
      legs([0.55 - 0.5 * z.ahead, 0.9, 0.4, 0.3], [0.15 - 0.5 * z.ahead, 1.2, 0.5, 0.34]),
      back * 0.9,
    );
};

const upright = (p: Pose, c: Ctx, back: number): void => {
  put(p, c.s.poses.stand);
  if (!landed(c)) put(p, c.s.poses.float, 0.8);
  put(p, { yaw: 0, waistY: 0, chestY: 0 }, back);
};

const reeling = (c: Ctx, back: number): Plan => ({
  foot: landed(c) ? (c.speed > 0.34 ? "ride" : "plant") : "free",
  stiff: c.stateFrame < 5 ? 46 : 15,
  arms: c.stateFrame < 7 ? 28 : 11,
  pace: 7,
  slack: 1.6,
  look: 1 - back,
  limp: 0.6 * back,
});

const jarred = (p: Pose, c: Ctx): Plan => {
  const { stateFrame, blow: z } = c;
  const sd = Math.max(12, c.f.stateLength);
  const back = 1 - ease((stateFrame - sd * 0.42) / (sd * 0.58));
  const snapped = snap(stateFrame / 5) * back * mix(1, 0.72, ease((stateFrame - 6) / 12)) * z.k;
  upright(p, c, back);
  lurch(p, c, { snapped, late: snap((stateFrame - 2.5) / 6) * back * z.k, back });
  if (!landed(c) && z.up > 0.3)
    put(p, LOFTED, snap(stateFrame / 5) * back * ease((z.up - 0.3) / 0.5));
  return reeling(c, back);
};

const DEEP = 1.4;
const buckled = (p: Pose, c: Ctx): Plan => {
  const { stateFrame } = c;
  const { stateLength } = c.f;
  const thrown = 1 - ease((stateFrame - 10) / 12);
  const low =
    ease((stateFrame - 12) / 12) *
    (1 - ease((stateFrame - stateLength * 0.68) / (stateLength * 0.32)));
  const back = Math.max(thrown, low);
  upright(p, c, back);
  const k = Math.max(1, c.blow.k) * DEEP;
  lurch(p, c, {
    snapped: snap(stateFrame / 5) * thrown * k,
    late: snap((stateFrame - 2.5) / 6) * thrown * k,
    back: thrown,
  });
  add(
    p,
    { rx: -0.9, lx: -0.9 },
    snap((stateFrame - 2.5) / 6) * thrown * Math.max(0, -c.blow.ahead),
  );
  const caught = c.blow.across < 0 ? flipped(CAUGHT) : CAUGHT;
  put(
    p,
    landed(c)
      ? { ...caught, py: (c.s.poses.land.py ?? -3.4) * 1.12 }
      : { ...caught, ...DANGLING, py: 0 },
    low,
  );
  add(
    p,
    { chestX: 0.05 * Math.sin(stateFrame * 0.33), headX: 0.06 * Math.sin(stateFrame * 0.33 - 0.5) },
    low,
  );
  return reeling(c, back);
};

const YANKED: Part = {
  pitch: 0.42,
  roll: 0,
  yaw: 0,
  waistX: -0.26,
  chestX: -0.18,
  headX: -0.62,
  ...armR([1.0, 0.5, -0.3]),
  ...armL([1.1, 0.45, -0.4]),
  ...legs([-0.45, 0.7, 0.95, 0.12], [-0.2, 1.0, 0.95, 0.16]),
  sail: -0.1,
  sailBack: 0.7,
};
const HAULED: Part = {
  pitch: -0.36,
  roll: 0,
  yaw: 0,
  waistX: 0.4,
  chestX: 0.5,
  headX: 0.3,
  ...armR([-1.7, 0.4, -0.3]),
  ...armL([-1.55, 0.45, -0.4]),
  ...legs([1.1, 0.5, 0.5, 0.12], [0.8, 0.7, 0.5, 0.16]),
  sail: 0.2,
  sailBack: -0.5,
};
const TUGGED: Part = {
  roll: 0.42,
  yaw: 0,
  waistZ: -0.3,
  chestZ: -0.42,
  headZ: -0.4,
  waistX: 0.1,
  chestX: 0.1,
  ...armR([-0.3, 1.35, -0.35]),
  ...armL([-0.2, 0.3, -0.6]),
  ...legs([0.3, 0.5, 0.6, 0.5], [0.15, 0.6, 0.7, -0.1]),
};
const HAUL = { slow: 0.3, full: 1.7 } as const;
const onOneKnee = ({ s: { poses, astride: [fore, aft] = [0, 0] }, size }: Ctx): Part => {
  const knelt: Part = {
    py: -4.7 * size - 0.3,
    ...feet(1.1, 1.7 * size + fore, 0.9, -3.6 * size - 1.1 - aft, 0.25, 0.3, 1.2),
  };
  const { Lz = 0, Rz = 0 } = poses.kneel;
  return { ...poses.kneel, headX: 0.45, ...(Lz < Rz ? flipped(knelt) : knelt) };
};
const RISING = 13;

const propped = ({ bare }: Ctx, k: number): Partial<Record<"L" | "R", Palm>> => {
  const side = bare.L ? "L" : bare.R ? "R" : null;
  return side ? { [side]: { k, out: 1.2, fore: 2.1 } } : {};
};

const hauled = (p: Pose, c: Ctx): Plan => {
  const { stateFrame, ahead, side, speed } = c;
  const [x, z] = speed > 0.05 ? [side / speed, ahead / speed] : [0, 1];
  const pull = ease((speed - HAUL.slow) / (HAUL.full - HAUL.slow)) * ease(stateFrame / 4);
  const g = landed(c);
  const up = ease((stateFrame - c.f.stateLength + RISING) / RISING);
  const down = ease(stateFrame / 5) * (1 - up);
  upright(p, c, 1 - up);
  if (g) put(p, onOneKnee(c), down);
  else
    put(
      p,
      {
        waistX: 0.3,
        chestX: 0.44,
        headX: 0.5,
        ...DANGLING,
        ...armR([-0.2, 0.4, -0.5]),
        ...armL([-0.1, 0.45, -0.6]),
      },
      down,
    );
  put(p, blend(z < 0 ? HAULED : YANKED, x > 0 ? TUGGED : flipped(TUGGED), x * x), pull);
  add(
    p,
    { chestX: 0.05 * Math.sin(stateFrame * 0.3), headX: 0.05 * Math.sin(stateFrame * 0.3 - 0.6) },
    down * (1 - pull),
  );
  return {
    foot: g ? (speed > 0.34 ? "ride" : "plant") : "free",
    stiff: stateFrame < 14 ? 52 : 24,
    arms: 22,
    pace: 11,
    slack: 2.4,
    look: 0.9 * up,
    limp: 1 - up,
    ...(g ? { palm: propped(c, down * (1 - pull)) } : {}),
  };
};

const JOLT = { first: 24, every: 21, fade: 0.88, rest: 0.5 } as const;
const WRENCH = { first: 10, every: 16 } as const;
const FALLING = 26;
const joltAt = (sf: number): number =>
  sf < JOLT.first
    ? 0
    : bell((sf - JOLT.first) % JOLT.every, 3.5, 1, 13) *
      JOLT.fade ** Math.floor((sf - JOLT.first) / JOLT.every);
const wrenchAt = (sf: number): number =>
  sf < WRENCH.first ? 0 : bell(sf % WRENCH.every, 4, 0, 10);
export const throb = ({
  reaction,
  stateFrame,
  stateLength,
  grounded,
}: Pick<Fighter, "reaction" | "stateFrame" | "stateLength" | "grounded">): number => {
  const first = bell(stateFrame, 2, 4, 14);
  if (reaction !== "hardStun") return Math.max(first, joltAt(stateFrame), JOLT.rest);
  return (
    Math.max(first, 0.45 + 0.55 * wrenchAt(stateFrame)) *
    (grounded ? 1 - ease((stateFrame - stateLength + FALLING) / (FALLING * 0.4)) : 1)
  );
};
const HUNG: Part = {
  waistX: 0.18,
  chestX: 0.42,
  headX: 0.62,
  ...armR([-0.12, 0.4, -0.6]),
  ...armL([-0.05, 0.38, -0.7]),
  sail: -0.1,
  sailUp: -0.5,
};
const FLUNG: Part = {
  waistX: -0.2,
  chestX: -0.42,
  headX: -0.6,
  ...armR([-0.3, 1.15, -0.5]),
  ...armL([-0.3, 1.2, -0.55]),
  sail: 0.8,
  sailUp: 0.6,
};
const STOOD: Part = {
  yaw: 0,
  waistY: 0,
  chestY: 0,
  ...legs([0.5, 0.95, 0.35, 0.02, -0.1], [0.05, 0.85, 0.5, 0.04, -0.1]),
  ...feet(0.45, 0.9, 0.5, -1.1, -0.1, 0.1, 0.4),
};

const numbed = (c: Ctx): Plan => ({
  foot: landed(c) ? (c.speed > 0.34 ? "ride" : "plant") : "free",
  stiff: 34,
  arms: 30,
  pace: 6,
  slack: 1.6,
  look: 0,
  limp: 1,
});

const numb = (p: Pose, c: Ctx): Plan => {
  const { stateFrame } = c;
  const g = landed(c);
  const turn = Math.floor((stateFrame - JOLT.first) / JOLT.every);
  const jerk = joltAt(stateFrame);
  const [r, l] = turn % 2 ? [jerk, 0.35 * jerk] : [0.35 * jerk, jerk];
  put(p, STOOD);
  put(p, { ...HUNG, py: g ? -2.3 : 0 }, ease((stateFrame - 4) / 16));
  put(p, { ...FLUNG, py: g ? -0.5 : 0 }, bell(stateFrame, 3.5, 3, 13));
  add(p, {
    chestX: -0.34 * jerk,
    chestZ: 0.22 * (r - l),
    chestY: 0.2 * (l - r),
    headX: -0.62 * jerk,
    headZ: 0.3 * (r - l),
    rx: -0.35 * r,
    rz: 0.85 * r,
    re: -0.25 * r,
    lx: -0.35 * l,
    lz: 0.85 * l,
    le: -0.25 * l,
    py: g ? 0.7 * jerk : 0,
    sail: 0.5 * jerk,
    sailUp: 0.4 * jerk,
  });
  add(
    p,
    {
      roll: 0.05 * Math.sin(stateFrame * 0.075),
      chestZ: 0.05 * Math.sin(stateFrame * 0.075 - 0.5),
      headZ: 0.09 * Math.sin(stateFrame * 0.075 - 1.1),
    },
    ease((stateFrame - 10) / 14),
  );
  return numbed(c);
};

const RIGID: Part = {
  yaw: 0,
  waistY: 0,
  chestY: 0,
  pitch: -0.08,
  waistX: -0.2,
  chestX: -0.42,
  headX: -0.75,
  ...feet(2.1, 0.5, 2.0, -0.6, 0.3, 0.35),
  ...legs([0.12, 0.3, 0.9, 0.4, 0.2], [-0.12, 0.35, 0.95, 0.42, 0.2]),
  ...armR([-0.35, 1.3, -0.35, 0.2]),
  ...armL([-0.35, 1.35, -0.4, -0.2]),
  sail: 1.1,
  sailUp: 0.9,
};

const seized = (p: Pose, c: Ctx): Plan => {
  const { stateFrame } = c;
  const g = landed(c);
  const wrench = wrenchAt(stateFrame);
  put(p, STOOD);
  put(p, { ...RIGID, py: g ? -0.35 : 0 }, snap(stateFrame / 6));
  add(p, {
    chestX: 0.2 * wrench,
    headX: 0.22 * wrench,
    rz: -0.3 * wrench,
    lz: -0.3 * wrench,
    re: -0.45 * wrench,
    le: -0.45 * wrench,
    py: g ? -0.5 * wrench : 0,
    chestY: 0.1 * wrench * (stateFrame % (WRENCH.every * 2) < WRENCH.every ? 1 : -1),
  });
  const fall = stateFrame - c.f.stateLength + FALLING;
  if (!g || fall <= 0) return numbed(c);
  crumple(p, c, fall / FALLING);
  return {
    ...numbed(c),
    foot: fall < FALLING * 0.5 ? "plant" : "free",
    stiff: 28,
    arms: 15,
    slack: 9,
  };
};

const SHIELDED: Part = {
  waistX: 0.22,
  chestX: 0.34,
  headX: 0.3,
  waistY: 0.22,
  chestY: 0.42,
  roll: -0.12,
  ...armR([-1.05, 0.12, -1.75, 0.3]),
  ...armL([0.35, 0.95, -0.9]),
  sail: 0.3,
  sailUp: -0.3,
};
const SHAKEN: Part = {
  waistX: -0.1,
  chestX: -0.3,
  headX: -0.2,
  waistY: 0,
  chestY: 0,
  roll: 0,
  ...armR([0.35, 1.0, -0.25]),
  ...armL([0.35, 1.05, -0.25]),
  sail: 1.0,
  sailUp: 0.7,
};
const BEATING = [13, 22, 31, 40] as const;

const ablaze = (p: Pose, c: Ctx): Plan => {
  const { stateFrame } = c;
  const g = landed(c);
  const { stateLength } = c.f;
  const low = g ? { py: -2.4 } : { py: 0 };
  const beats = BEATING.filter((t) => t < stateLength - 14).map((t, i): Key => [
    t,
    { ...(i % 2 ? flipped(SHIELDED) : SHIELDED), ...low },
  ]);
  put(p, STOOD);
  put(p, { ...feet(1.4, 1.3, 1.3, -1.4, 0.25, 0.4, 0.3) });
  play(
    p,
    [
      [0, { ...c.s.poses.stand, yaw: 0, waistY: 0, chestY: 0 }],
      [5, { ...FLUNG, py: g ? -0.4 : 0 }],
      ...beats,
      [stateLength - 8, over(SHAKEN, 1.1)],
      [stateLength, c.s.poses.stand],
    ],
    stateFrame,
  );
  if (!g)
    add(p, {
      Lh: 0.35 * Math.sin(stateFrame * 0.33),
      Rh: -0.35 * Math.sin(stateFrame * 0.33),
      Lb: 0.25 * Math.cos(stateFrame * 0.33),
      Rb: -0.25 * Math.cos(stateFrame * 0.33),
    });
  return {
    ...numbed(c),
    stiff: 30,
    arms: 26,
    look: ease((stateFrame - stateLength + 8) / 8),
    limp: 1 - ease((stateFrame - stateLength + 10) / 10),
  };
};

const POSES: Partial<Record<ReactionKind, (p: Pose, c: Ctx) => Plan>> = {
  stagger: jarred,
  hardStagger: buckled,
  kneel: hauled,
  stun: numb,
  hardStun: seized,
  burn: ablaze,
  hold: numb,
};

export const stagger = (p: Pose, c: Ctx): Plan =>
  (POSES[c.f.reaction || "stagger"] ?? (c.f.state === ST.stun ? numb : jarred))(p, c);
