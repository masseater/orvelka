import { TAU, clamp } from "#/math.ts";
import { ST, stepTime } from "#/sim/index.ts";
import type { Grip } from "#/tuning/index.ts";
import { flat, recover, rise, settled } from "./downed.ts";
import { ease, mix, play, type Key } from "./keyframes.ts";
import {
  armL,
  armR,
  feet,
  flipped,
  legs,
  type Channel,
  type Part,
  type Pose,
  type Style,
} from "./pose.ts";
import { add, blend, drift, over, put, skid, type Ctx, type Plan, type Way } from "./posing.ts";
import { fling } from "./thrown.ts";

const FEET: readonly Channel[] = ["Lx", "Lz", "Lp", "Lk", "Rx", "Rz", "Rp", "Rk"];
const LEG: readonly Channel[] = ["Lh", "Lb", "La", "Ls", "Lt", "Rh", "Rb", "Ra", "Rs", "Rt"];

const tilt = (p: Pose, c: Ctx, k: number): { fwd: number; lat: number } => {
  const fwd = clamp(c.ahead / 1.7, -1.15, 1.15);
  const lat = clamp(c.side / 1.7, -1.15, 1.15);
  p.pitch += fwd * 0.44 * k;
  p.roll -= lat * 0.4 * k;
  p.chestX -= fwd * 0.1 * k;
  p.chestZ += lat * 0.14 * k;
  p.Lh -= fwd * 0.32 * k;
  p.Rh -= fwd * 0.42 * k;
  p.Lb += Math.abs(fwd) * 0.2 * k;
  p.Rb += Math.max(0, fwd) * 0.35 * k;
  p.Ls += Math.max(0, -lat) * 0.3 * k;
  p.Rs += Math.max(0, lat) * 0.3 * k;
  return { fwd, lat };
};

const lean = (p: Pose, c: Ctx, k: number): void => {
  const bend = clamp(c.curl * 24, -1, 1) * k;
  p.roll -= bend * 0.62;
  p.waistZ += bend * 0.1;
  p.chestZ += bend * 0.16;
  p.chestY += bend * 0.18;
  p.headZ += bend * 0.3;
  p.Ls += Math.max(0, bend) * 0.3;
  p.Rs += Math.max(0, -bend) * 0.3;
  p.sailBack += Math.abs(bend) * 0.2;
};

export function breathe(p: Pose, t: number, k: number): void {
  const breath = Math.sin(t * 1.65);
  const shift = Math.sin(t * 0.58) + 0.35 * Math.sin(t * 0.23 + 1.2);
  add(
    p,
    {
      py: -0.045 * breath - 0.1 * Math.abs(shift),
      px: 0.2 * shift,
      roll: 0.014 * shift,
      waistZ: -0.022 * shift,
      chestX: 0.018 * breath,
      chestZ: -0.008 * shift,
      chestY: 0.02 * Math.sin(t * 0.41),
      re: 0.025 * breath,
      le: 0.03 * breath,
      rz: 0.012 * breath,
      lz: 0.016 * breath,
    },
    k,
  );
}

function stand(p: Pose, c: Ctx, k: number): void {
  breathe(p, c.t, k);
  const bounce = c.s.bounce ? Math.sin(c.t * 7.2) : 0;
  if (bounce)
    add(p, { py: 0.16 * bounce, chestX: -0.02 * bounce, rx: 0.05 * bounce, lx: -0.05 * bounce }, k);
}

function stroll(p: Pose, c: Ctx, k: number): void {
  const g = c.s.gait;
  const full = clamp(c.speed / c.walk, 0, 1.2) * k;
  const a = Math.cos((c.phase - 0.44) * TAU);
  const mid = Math.cos((c.phase - 0.22) * TAU);
  const lag = Math.cos((c.phase - 0.5) * TAU);
  add(
    p,
    {
      py: g.bob * 0.17 * Math.cos((c.phase - 0.24) * 2 * TAU),
      px: -0.34 * g.sway * mid,
      roll: -0.03 * g.sway * mid,
      waistZ: 0.028 * g.sway * mid,
      chestZ: 0.024 * g.sway * lag,
      yaw: -0.1 * g.twist * a,
      waistY: 0.1 * g.twist * a,
      chestY: 0.13 * g.twist * lag,
      pitch: 0.018 * Math.cos((c.phase - 0.46) * 2 * TAU),
      rx: -0.24 * g.arms * lag,
      lx: 0.42 * g.arms * lag,
      re: -0.12 * g.arms * Math.max(0, lag),
      le: -0.26 * g.arms * Math.max(0, -lag),
    },
    full,
  );
}

export const GATHER: Part = {
  pitch: 0.36,
  py: -1.1,
  waistX: 0.24,
  chestX: 0.34,
  headX: -0.5,
  ...legs([1.05, 1.7, 0.3, 0.12], [0.55, 1.5, 0.7, 0.14]),
};
const CROUCH: Part = {
  py: -2.3,
  pitch: 0.16,
  waistX: 0.26,
  chestX: 0.34,
  headX: -0.5,
  ...legs([0.9, 1.5, 0.2, 0.14], [0.6, 1.4, 0.4, 0.16]),
};
const SKI: Part = {
  pitch: 0.3,
  waistX: 0.1,
  chestX: 0.12,
  headX: -0.36,
  py: -2.0,
  ...feet(1.8, 2.6, 1.9, 0.4, 0.12, 0.2, -0.04, -0.1),
};

const SWIFT: Part = {
  pitch: 0.02,
  chestX: -0.22,
  headX: -0.3,
  ...armR([0.42, 0.16, -0.32]),
  ...armL([0.46, 0.18, -0.26]),
  ...legs([0.12, 0.26, 1.0, 0.06], [-0.06, 0.36, 1.05, 0.07]),
  sail: 0.14,
  sailBack: 0.45,
};
const HEAVE: Part = {
  pitch: 0.12,
  waistX: 0.1,
  chestX: 0.16,
  headX: -0.26,
  ...armR([0.12, 0.72, -0.75]),
  ...armL([0.12, 0.76, -0.7]),
  ...legs([0.75, 1.2, 0.2, 0.28, 0.1], [0.4, 1.05, 0.35, 0.28, 0.1]),
};

const push = (p: Pose, c: Ctx): Plan => {
  const s = c.s.poses;
  const hop: Key[] = [
    [0, c.from.grounded ? CROUCH : GATHER],
    [2.4, CROUCH],
    [7, over(s.push, 1.12)],
    [12, s.push],
    [22, s.rise],
  ];
  play(p, hop, c.stateFrame);
  put(p, SWIFT, 0.62 * clamp((c.climb.rise - 0.95) / 0.6, 0, 1) * ease((c.stateFrame - 6) / 9));
  put(p, HEAVE, 0.62 * clamp((0.95 - c.climb.rise) / 0.5, 0, 1) * ease((c.stateFrame - 9) / 10));
  const k = ease((c.stateFrame - 4) / 8);
  const { fwd } = tilt(p, c, k);
  lean(p, c, k);
  add(
    p,
    {
      Lh: 0.05 * Math.sin(c.t * 3.1),
      Lb: 0.09 * Math.sin(c.t * 3.1 + 0.6),
      Rh: 0.05 * Math.sin(c.t * 2.7 + 2),
      Rb: 0.08 * Math.sin(c.t * 2.7 + 2.6),
      py: 0.12 * Math.sin(c.t * 4.4),
    },
    ease((c.stateFrame - 18) / 12),
  );
  p.sailBack += -0.08 + fwd * 0.4 * k;
  p.heat = 1;
  return {
    foot: c.from.grounded && c.stateFrame < 4 ? "plant" : "free",
    stiff: c.stateFrame < 9 ? 34 : 16,
    arms: c.stateFrame < 9 ? 24 : 13,
    pace: 8,
    slack: 9,
    look: 1,
    limp: 0,
  };
};

const PRESS: Part = {
  py: -2.4,
  pitch: 0.24,
  waistX: 0.26,
  chestX: 0.3,
  headX: -0.56,
  ...legs([1.15, 1.85, 0.3, 0.16], [0.75, 1.7, 0.45, 0.18]),
};
const SPRING: Part = {
  py: 0.3,
  pitch: 0.1,
  waistX: -0.06,
  chestX: -0.14,
  headX: -0.1,
  ...legs([0.05, 0.12, 1.0, 0.12], [-0.2, 0.18, 1.05, 0.12]),
};

const skip = (p: Pose, c: Ctx): Plan => {
  const s = c.s.poses;
  const n = c.bound;
  const lie = ease((n - 2) / 6);
  play(
    p,
    [
      [0, PRESS],
      [1, PRESS],
      [4.6, SPRING],
      [10, { ...s.rise, pitch: 0.2 }],
      [22, s.float],
    ],
    n,
  );
  tilt(p, c, lie);
  lean(p, c, lie);
  const flap = Math.sin(clamp(n / 11, 0, 1) * Math.PI);
  add(
    p,
    {
      sail: 0.45 * flap,
      sailUp: 0.5 * flap - 0.6 * (1 - ease(n / 3)),
      rz: 0.3 * flap,
      lz: 0.34 * flap,
    },
    1,
  );
  p.heat = n < 12 ? 1 : 0.4;
  return {
    foot: "free",
    stiff: n < 7 ? 46 : 18,
    arms: n < 7 ? 26 : 13,
    pace: 8,
    slack: 9,
    look: 1,
    limp: 0,
  };
};

const sink = (p: Pose, c: Ctx): Plan => {
  const s = c.s.poses;
  if (c.bound < 22 && c.f.vy > -0.4) return skip(p, c);
  const near = clamp(1 - (c.drop - 1.5) / 20, 0, 1) * clamp(-c.f.vy / 1.1, 0, 1);
  const fast = clamp(-c.f.vy / 1.5, 0, 1);
  put(p, s.float);
  tilt(p, c, 1 - near * 0.7);
  lean(p, c, 1 - near);
  put(p, s.reach, ease(near));
  const sway = 1 - near;
  add(
    p,
    {
      Lh: 0.09 * Math.sin(c.t * 2.6),
      Lb: 0.12 * Math.sin(c.t * 2.6 + 0.7),
      Rh: 0.09 * Math.sin(c.t * 2.2 + 2.2),
      Rb: 0.12 * Math.sin(c.t * 2.2 + 2.9),
      chestY: 0.03 * Math.sin(c.t * 1.9),
      rz: 0.05 * Math.sin(c.t * 3),
      lz: 0.06 * Math.sin(c.t * 3.3 + 1),
    },
    sway,
  );
  add(p, { rz: 0.16, lz: 0.2, lx: -0.12, sail: 0.25, sailUp: 0.4 }, fast);
  const plumb = clamp((-c.f.vy - 1.25) / 0.75, 0, 1) * (1 - near);
  add(
    p,
    {
      rz: 0.3,
      lz: 0.34,
      rx: -0.28,
      lx: -0.24,
      chestX: 0.06,
      Lh: 0.22,
      Rh: 0.3,
      Lb: 0.28,
      Rb: 0.2,
      sailUp: 0.3,
    },
    plumb,
  );
  p.heat = mix(0.5, 0.14, clamp((c.climb.sink - 1.1) / 0.8, 0, 1)) + 0.4 * near;
  return { foot: "free", stiff: 13, arms: 10, pace: 8, slack: 9, look: 1, limp: 0 };
};

const dash = (p: Pose, c: Ctx): Plan => {
  const s = c.s.poses;
  const {
    stateFrame,
    legs: { dash: top, cruise, fade },
  } = c;
  const burst =
    clamp(1 - (stateFrame - 3) / Math.max(9, fade * 0.8), 0, 1) *
    clamp((top - cruise) / 1.5, 0.3, 1);
  const swim = ease((stateFrame - 14) / 18);
  const heavy = clamp((3 - top) * 1.6, 0, 1.6);
  const a = Math.sin(stateFrame * 0.13);
  const b = Math.sin(stateFrame * 0.13 - 0.9);
  const veer = clamp(c.veer, -0.9, 0.9);
  if (c.s.hover && c.f.grounded) {
    put(p, SKI);
    add(p, {
      pitch: 0.2 * burst,
      chestX: 0.1 * burst,
      py: 0.1 * Math.sin(c.t * 9) - 0.4 * burst,
      rx: 0.3 + 0.35 * burst,
      lx: 0.3 + 0.35 * burst,
    });
    p.roll -= veer * 0.45;
    p.heat = 0.7 + burst * 0.3;
    return { foot: "ride", stiff: 26, arms: 18, pace: 8, slack: 9, look: 1, limp: 0 };
  }
  play(
    p,
    [
      [0, GATHER],
      [1.6 + heavy, GATHER],
      [6 + heavy, over(s.dash, 1.07)],
      [11 + heavy, s.dash],
      [Math.max(17, 11 + fade * 0.75), s.cruise],
    ],
    stateFrame,
  );
  add(
    p,
    {
      yaw: 0.07 * a,
      chestZ: 0.05 * a,
      roll: 0.05 * b,
      pitch: 0.035 * b,
      Lh: 0.1 * b,
      Lb: -0.14 * a,
      Rh: -0.09 * b,
      Rb: 0.12 * a,
      lz: 0.05 * a,
      sailUp: 0.14 * b,
      sailBack: 0.1 * a,
      py: 0.22 * a,
    },
    swim,
  );
  p.roll -= veer * 0.75;
  p.chestZ += veer * 0.2;
  p.yaw += veer * 0.25;
  p.Ls += Math.max(0, veer) * 0.3;
  p.Rs += Math.max(0, -veer) * 0.3;
  p.heat = 0.5 + 0.5 * clamp(c.speed / 3.4, 0, 1);
  return {
    foot: "free",
    stiff: stateFrame < 8 ? 40 : 15,
    arms: stateFrame < 8 ? 27 : 12,
    pace: 8,
    slack: 9,
    look: 1,
    limp: 0,
  };
};

const embark = (p: Pose, c: Ctx): Plan => {
  const s = c.s.poses;
  const burst = 1 - ease((c.stateFrame - 4) / 14);
  play(
    p,
    [
      [0, GATHER],
      [2, GATHER],
      [8, s.dash],
      [18, s.cruise],
    ],
    c.stateFrame,
  );
  p.heat = 0.68 + 0.32 * burst;
  return {
    foot: "free",
    stiff: c.stateFrame < 8 ? 40 : 15,
    arms: c.stateFrame < 8 ? 30 : 12,
    pace: 8,
    slack: 9,
    look: 0,
    limp: 0,
  };
};

const COAST: Part = {
  pitch: 0.3,
  chestX: 0.04,
  waistX: 0.02,
  headX: -0.18,
  ...legs([0.5, 0.75, 0.5, 0.18], [-0.12, 0.6, 0.8, 0.2]),
  ...armR([0.1, 0.85, -0.7]),
  ...armL([0.2, 0.9, -0.55]),
};

const brake = (p: Pose, c: Ctx): Plan => {
  const s = c.s.poses;
  const g = c.f.grounded === 1;
  const hard = clamp(0.2 + c.legs.halt * 1.1, 0, 1);
  const stop = blend(COAST, s.brake, hard);
  play(
    p,
    [
      [0, over(stop, 0.6, s.float)],
      [mix(6, 3.5, hard), over(stop, 1.05)],
      [mix(12, 8, hard), stop],
      [16, blend(stop, s.float, 0.7)],
    ],
    c.stateFrame,
  );
  if (g) put(p, { py: -1.9, ...feet(1.2, 2.4, 1.3, -1.2, 0.15, 0.35, 0.1) });
  p.sail += 0.2;
  p.heat = mix(0.3, 0.75, hard) * (1 - 0.4 * ease((c.stateFrame - 8) / 8));
  return { foot: g ? "ride" : "free", stiff: 28, arms: 13, pace: 7, slack: 3, look: 1, limp: 0 };
};

const sidestep = (p: Pose, c: Ctx): Plan => {
  const { stateFrame, way } = c;
  const left = stepTime(c.f);
  const keen = clamp((c.legs.snap - 0.75) / 0.65, 0, 1);
  const k =
    ease((stateFrame + 0.7) / mix(3.6, 2.3, keen)) *
    mix(0.55, 1, ease(left / 5)) *
    mix(0.84, 1.16, keen);
  put(p, c.s.poses.float);
  put(p, CROUCH, 0.8 * (1 - ease(stateFrame / 2)));
  drift(p, way.x, way.z, k);
  add(
    p,
    {
      rz: 0.35 + 0.4 * Math.max(0, -way.x),
      lz: 0.4 + 0.4 * Math.max(0, way.x),
      sail: 0.4,
      sailUp: 0.2,
    },
    k,
  );
  p.heat = 0.55 + 0.45 * ease(left / 4);
  return {
    foot: "free",
    stiff: stateFrame < 4 ? mix(46, 64, keen) : 24,
    arms: stateFrame < 4 ? 34 : 15,
    pace: 7,
    slack: 9,
    look: 1,
    limp: 0,
  };
};

const course = (c: Ctx): Way => {
  const n = Math.hypot(c.ahead, c.side);
  return n < 0.05 ? c.way : { x: c.side / n, z: c.ahead / n };
};

const halt = (p: Pose, c: Ctx): Plan => {
  const way = course(c);
  const k = 1 - ease((c.stateFrame - 3) / 11);
  if (c.f.grounded) put(p, skid(way, 0.35, c.size), 0.3 + 0.7 * k);
  else drift(p, -way.x, -way.z, 0.42 * ease(c.stateFrame / 3) * k);
  p.sail += 0.35 * k;
  p.sailUp += 0.3 * k;
  p.heat = 0.45;
  return {
    foot: c.f.grounded ? "ride" : "free",
    stiff: 30,
    arms: 14,
    pace: 7,
    slack: 3,
    look: 1,
    limp: 0,
  };
};

const land = (p: Pose, c: Ctx): Plan => {
  const s = c.s.poses;
  const { stateFrame } = c;
  const sd = Math.max(8, c.f.stateLength);
  const long = sd > 32;
  const hard = clamp((c.from.fall - 0.5) / 1.1, 0.35, 1);
  const low = blend(s.stand, long ? s.kneel : s.land, long ? 1 : mix(0.62, 1, hard));
  const deep: Part = {
    ...low,
    py: (low.py ?? -2) * mix(0.75, 1.12, hard),
    chestX: (low.chestX ?? 0) + 0.14 * hard,
    waistX: (low.waistX ?? 0) + 0.08 * hard,
  };
  const hold = sd * (long ? 0.66 : 0.46);
  const touch: Part = { ...low, py: -0.7, chestX: 0.06, waistX: 0.04, pitch: 0, headX: -0.1 };
  play(
    p,
    [
      [0, touch],
      [long ? 4.8 : 3.9, deep],
      [long ? 11 : 8.5, over(low, 0.93, s.stand)],
      [hold, low],
      [sd, s.stand],
    ],
    stateFrame,
    (n) => (n === "chestX" || n === "headX" ? -1.2 : n[0] === "r" || n[0] === "l" ? -2.2 : 0),
  );
  if (long)
    add(
      p,
      {
        chestX: 0.05 * Math.sin(stateFrame * 0.32),
        headX: 0.06 * Math.sin(stateFrame * 0.32 + 0.4),
      },
      1 - ease((stateFrame - hold) / 8),
    );
  const flap = 1 - ease((stateFrame - 2) / 6);
  add(p, { sail: 0.55, sailUp: 0.85 }, flap);
  add(
    p,
    { sail: -0.1, sailUp: -0.4, sailBack: 0.25 },
    (1 - flap) * (1 - ease((stateFrame - hold) / 10)),
  );
  p.heat = stateFrame < 3 ? 0.5 : 0;
  return {
    foot: c.speed > 0.42 ? "ride" : "plant",
    stiff: stateFrame < 8 ? 44 : 18,
    arms: stateFrame < 8 ? 22 : 13,
    pace: 11,
    slack: stateFrame < hold ? 5 : 1.4,
    look: long && stateFrame < hold ? 0.35 : 0.85,
    limp: 0,
  };
};

const shield = (p: Pose, c: Ctx): Plan => {
  const s = c.s.poses;
  const g = c.f.grounded === 1;
  put(p, s.guard);
  if (!g) put(p, { ...legs([1.0, 1.35, 0.35, 0.14], [0.2, 1.0, 0.7, 0.18]), py: 0 });
  if (c.f.state === ST.guardHit) {
    const k = Math.exp(-c.stateFrame / 6);
    const q = Math.sin(Math.min(1, c.stateFrame / 2.2) * 1.57) * k;
    add(p, {
      chestX: -0.42 * q,
      waistX: -0.18 * q,
      pitch: -0.16 * q,
      pz: -1.3 * q,
      py: -0.7 * q,
      headX: 0.3 * q,
      lx: 0.3 * q,
      le: -0.2 * q,
      roll: 0.05 * q,
    });
  } else add(p, { py: 0.05 * Math.sin(c.t * 2), chestX: 0.012 * Math.sin(c.t * 2) });
  p.heat = g ? 0 : 0.5;
  return {
    foot: g ? (c.speed > 0.42 ? "ride" : "plant") : "free",
    stiff: 36,
    arms: 42,
    pace: 7,
    slack: 1.8,
    look: 1,
    limp: 0,
  };
};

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

const hurt = (p: Pose, c: Ctx): Plan => {
  const { stateFrame, blow: z } = c;
  const g = c.f.grounded === 1;
  const sd = Math.max(12, c.f.stateLength);
  const back = 1 - ease((stateFrame - sd * 0.42) / (sd * 0.58));
  const snap = Math.sin(Math.min(1, stateFrame / 5) * 1.57);
  const q = snap * back * mix(1, 0.72, ease((stateFrame - 6) / 12)) * z.k;
  const late = Math.sin(Math.min(1, Math.max(0, stateFrame - 2.5) / 6) * 1.57) * back * z.k;
  const reel = Math.sin(stateFrame * 0.3) * Math.exp(-stateFrame / 26) * z.k;
  const { stand: rest, float } = c.s.poses;
  put(p, rest);
  if (!g) put(p, float, 0.8);
  put(p, { yaw: 0, waistY: 0, chestY: 0 }, back);
  add(p, {
    pitch: 0.4 * q * z.ahead,
    pz: 1.2 * q * z.ahead,
    px: 1.0 * q * z.across,
    roll: -0.3 * q * z.across,
    yaw: -0.24 * q * z.across,
    py: -1.5 * q,
    waistX: 0.38 * q * z.ahead + 0.12 * late,
    chestX: 0.5 * q * z.ahead + 0.1 * late,
    waistY: -0.52 * q * z.across,
    chestY: -0.7 * q * z.across + 0.12 * reel,
    chestZ: -0.34 * q * z.across + 0.08 * reel,
    headX: -0.75 * (q - late * 0.8) * z.ahead + 0.2 * late,
    headY: 0.7 * (q - late * 0.6) * z.across,
    headZ: 0.3 * q * z.across,
    rx: (1.0 * late - 0.4 * q) * z.ahead,
    rz: 0.75 * late + 0.1,
    ry: -0.3 * late * z.across,
    re: -0.25 * late,
    lx: (1.15 * late - 0.4 * q) * z.ahead,
    lz: 0.85 * late + 0.1,
    ly: -0.3 * late * z.across,
    le: -0.2 * late,
    sail: 0.4 * late,
    sailUp: 0.3 * late,
    sailBack: -0.4 * q * z.ahead,
  });
  if (g)
    put(
      p,
      {
        ...feet(
          1.0 + 0.5 * z.across,
          1.5 + 1.2 * z.ahead,
          1.0 - 0.5 * z.across,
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
  if (!g && z.up > 0.3) put(p, LOFTED, snap * back * ease((z.up - 0.3) / 0.5));
  return {
    foot: g ? (c.speed > 0.34 ? "ride" : "plant") : "free",
    stiff: stateFrame < 5 ? 46 : 15,
    arms: stateFrame < 7 ? 28 : 11,
    pace: 7,
    slack: 1.6,
    look: 1 - back,
    limp: 0.6 * back,
  };
};

const STUN = { first: 26, every: 22, fade: 0.78 } as const;

const numb = (p: Pose, c: Ctx): Plan => {
  const { stateFrame } = c;
  const g = c.f.grounded === 1;
  const shock = ease(stateFrame / 3.5) * (1 - ease((stateFrame - 6) / 12));
  const droop = ease((stateFrame - 4) / 16);
  const turn = Math.floor((stateFrame - STUN.first) / STUN.every);
  const beat = stateFrame - STUN.first - turn * STUN.every;
  const jerk = turn < 0 ? 0 : ease(beat / 3.5) * (1 - ease((beat - 4) / 13)) * STUN.fade ** turn;
  const [r, l] = turn % 2 ? [jerk, 0] : [0, jerk];
  put(p, {
    ...legs([0.5, 0.95, 0.35, 0.02, -0.1], [0.05, 0.85, 0.5, 0.04, -0.1]),
    ...feet(0.35, 0.9, 0.4, -1.1, -0.1, 0.1, 0.4),
  });
  put(
    p,
    {
      py: g ? -2.2 : 0,
      waistX: 0.2,
      chestX: 0.42,
      headX: 0.5,
      ...armR([-0.12, 0.42, -0.7]),
      ...armL([-0.05, 0.4, -0.8]),
    },
    droop,
  );
  add(
    p,
    {
      waistX: -0.16,
      chestX: -0.4,
      headX: -0.55,
      rz: 0.7,
      lz: 0.75,
      rx: 0.3,
      lx: 0.3,
      re: -0.5,
      le: -0.5,
      py: 0.5,
      sail: 0.5,
      sailUp: 0.3,
    },
    shock,
  );
  add(p, {
    chestX: -0.12 * jerk,
    chestZ: 0.12 * (r - l),
    chestY: 0.14 * (l - r),
    headX: -0.2 * jerk,
    headZ: 0.22 * (r - l),
    rx: -0.3 * r,
    rz: 0.28 * r,
    re: -0.45 * r,
    lx: -0.3 * l,
    lz: 0.28 * l,
    le: -0.45 * l,
    py: 0.35 * jerk,
  });
  add(
    p,
    { chestZ: 0.03 * Math.sin(stateFrame * 0.08), headZ: 0.05 * Math.sin(stateFrame * 0.08 - 0.7) },
    droop,
  );
  if (g && c.f.reaction === "kneel")
    put(
      p,
      { ...c.s.poses.kneel, headX: 0.35 },
      ease(stateFrame / 9) * (1 - ease((stateFrame - c.f.stateLength + 11) / 11)),
    );
  return {
    foot: g ? (c.speed > 0.34 ? "ride" : "plant") : "free",
    stiff: 34,
    arms: 30,
    pace: 6,
    slack: 1.6,
    look: 0,
    limp: 1,
  };
};

const DOUBLED: Part = {
  pitch: 0.24,
  waistX: 0.46,
  chestX: 0.56,
  headX: 0.42,
  ...armR([-2.35, 0.4, -0.35]),
  ...armL([-2.15, 0.46, -0.45]),
  ...legs([1.45, 0.3, 0.75, 0.12], [1.15, 0.5, 0.85, 0.16]),
};
const BENT: Part = {
  pitch: -0.2,
  waistX: -0.4,
  chestX: -0.55,
  headX: -0.55,
  ...armR([0.95, 0.55, -0.35]),
  ...armL([1.1, 0.5, -0.45]),
  ...legs([-0.55, 0.85, 0.95, 0.12], [-0.38, 1.1, 0.95, 0.16]),
};
const BUCKLED: Part = {
  roll: -0.2,
  waistZ: 0.4,
  chestZ: 0.6,
  headZ: 0.45,
  waistX: 0.14,
  chestX: 0.2,
  ...armR([-0.5, 1.5, -0.4]),
  ...armL([-0.6, 0.15, -0.9]),
  ...legs([0.4, 0.5, 0.6, -0.2], [0.25, 0.45, 0.7, 0.8]),
};
const LIMP: Part = {
  waistX: 0.16,
  chestX: 0.3,
  headX: 0.6,
  ...armR([-0.3, 0.16, -0.25]),
  ...armL([-0.2, 0.2, -0.35]),
  ...legs([0.35, 0.75, 0.9, 0.06], [0.1, 0.6, 0.95, 0.08]),
};

const hang = (p: Pose, c: Ctx, tip: number): Plan => {
  const n = (a: number, b: number): number => Math.sin(c.t * a + b);
  const fold = clamp(Math.abs(tip) / 1.5, 0, 1);
  const face = tip < 0 ? -1 : 1;
  p.tumble = tip;
  put(p, {
    pitch: 0,
    roll: 0,
    yaw: 0,
    py: 0,
    waistX: 0.3 - face * 0.1 * fold,
    chestX: 0.42 - face * 0.2 * fold,
    headX: 0.45 - face * 0.5 * fold,
    ...armR([clamp(tip, -2.2, 0.9) + 0.12 * n(9, 0), 0.35 + 0.3 * fold, -0.45 + 0.1 * n(7, 1)]),
    ...armL([clamp(tip, -2.2, 0.9) + 0.12 * n(8, 2), 0.4 + 0.3 * fold, -0.55 + 0.1 * n(6.4, 3)]),
    ...legs(
      [clamp(-tip, -0.3, 1.5) + 0.3 + 0.1 * n(6, 1), 0.8, 0.8, 0.16, 0.1],
      [clamp(-tip, -0.3, 1.5) + 0.1 + 0.1 * n(5.3, 2), 0.95, 0.9, 0.2, 0.1],
    ),
    sail: 0.5,
    sailUp: 0.3,
  });
  return { foot: "free", stiff: 20, arms: 12, pace: 8, slack: 9, look: 0, limp: 1 };
};

const GRABBED: Part = {
  pitch: -0.1,
  waistX: -0.12,
  chestX: -0.22,
  headX: -0.4,
  ...armR([-1.7, 0.3, -1.75, 0.2]),
  ...armL([-1.55, 0.36, -1.85, -0.2]),
  ...legs([0.55, 0.9, 0.85, 0.1], [0.05, 0.8, 0.95, 0.12]),
};
const LIFTED = 1.35;
const PINNED = 0.7;
const DRAGGED = 0.6;
const FLAT = 1.5;
const SWUNG: Part = {
  waistX: -0.12,
  chestX: -0.24,
  headX: -0.4,
  ...armR([-2.75, 0.3, -0.2]),
  ...armL([-2.55, 0.38, -0.32]),
  ...legs([0.05, 0.12, 0.5, 0.02], [-0.05, 0.18, 0.6, 0.03]),
  sail: 0.5,
  sailUp: 0.4,
};

const borne = (p: Pose, c: Ctx, how: Grip["how"]): Plan => {
  const front = c.blow.ahead < 0 ? 1 : -1;
  if (how === "lift") return hang(p, c, LIFTED * front);
  const n = (a: number, b: number): number => Math.sin(c.stateFrame * a + b);
  if (how === "swing") {
    put(p, {
      yaw: 0,
      pitch: 0,
      roll: 0,
      px: 0,
      py: 0,
      pz: 0,
      waistY: 0,
      waistZ: 0,
      chestY: 0,
      chestZ: 0,
      headY: 0,
      headZ: 0,
      ...SWUNG,
      tumble: FLAT * front,
    });
    add(p, {
      rx: 0.1 * n(0.9, 0),
      lx: 0.12 * n(0.8, 2),
      rz: 0.08 * n(0.7, 1),
      lz: 0.08 * n(0.75, 3),
      Lb: 0.06 * n(0.85, 1),
      Rb: 0.06 * n(0.75, 2.4),
      waistZ: 0.05 * n(0.5, 0),
      headX: 0.06 * n(0.95, 0.6),
    });
    return { foot: "free", stiff: 26, arms: 18, pace: 8, slack: 9, look: 0, limp: 1 };
  }
  const v = Math.hypot(c.ahead, c.side);
  const k = ease((v - 0.4) / 2.2);
  const [x, z] = v > 0.05 ? [c.side / v, c.ahead / v] : [0, -1];
  put(p, {
    yaw: 0,
    waistY: 0,
    waistZ: 0,
    chestY: 0,
    chestZ: 0,
    headY: 0,
    headZ: 0,
    roll: 0,
    px: 0,
    py: 0,
    pz: 0,
  });
  put(p, how === "grab" ? GRABBED : LIMP);
  put(
    p,
    blend(z < 0 ? DOUBLED : BENT, x > 0 ? BUCKLED : flipped(BUCKLED), x * x),
    how === "skewer" ? Math.max(PINNED, k) : k,
  );
  if (how === "drag") put(p, { tumble: DRAGGED * front, py: -2 }, k);
  add(
    p,
    {
      rx: 0.12 * n(0.9, 0),
      lx: 0.14 * n(0.8, 2),
      re: 0.1 * n(1.1, 1),
      le: 0.1 * n(1, 3),
      Lb: 0.14 * n(0.85, 1),
      Rb: 0.14 * n(0.75, 2.4),
      headX: 0.08 * n(0.95, 0.6),
      sail: 0.3,
    },
    k,
  );
  return { foot: "free", stiff: 30, arms: 22, pace: 8, slack: 9, look: 0, limp: 1 };
};

const blast = (p: Pose, c: Ctx): Plan => {
  const s = c.s.poses;
  const g = c.f.grounded === 1;
  const sd = Math.max(12, c.f.stateLength);
  const u = c.stateFrame / sd;
  const curl: Part = {
    waistX: 0.34,
    chestX: 0.5,
    headX: 0.25,
    py: g ? -2.6 : 0,
    ...armR([-0.7, 0.05, -2.0, 0.4]),
    ...armL([-0.7, 0.05, -2.0, -0.4]),
    ...legs([1.35, 1.8, 0.3, 0.12], [1.0, 1.7, 0.4, 0.14]),
    rg: 1.1,
    lg: 1.1,
  };
  const open: Part = {
    waistX: -0.2,
    chestX: -0.46,
    headX: -0.3,
    py: g ? -0.9 : 0.3,
    ...armR([0.35, 1.0, -0.5, -0.2]),
    ...armL([0.35, 1.0, -0.5, 0.2]),
    ...legs([0.35, 0.6, 0.5, 0.3, 0.2], [-0.15, 0.6, 0.7, 0.32, 0.2]),
    ...feet(1.5, 1.3, 1.5, -1.5, 0.3, 0.45),
    sail: 1.15,
    sailUp: 0.6,
    rg: 1.1,
    lg: 1.1,
  };
  play(
    p,
    [
      [0, s.float],
      [0.3, curl],
      [0.55, over(open, 1.1)],
      [1, open],
    ],
    u,
  );
  add(
    p,
    { chestX: 0.02 * Math.sin(c.stateFrame * 2.3), headX: 0.02 * Math.sin(c.stateFrame * 2.9) },
    u > 0.5 ? 1 : 0,
  );
  p.heat = u > 0.3 ? 1 : 0.3;
  return { foot: g ? "plant" : "free", stiff: 36, arms: 34, pace: 6, slack: 2, look: 0.6, limp: 0 };
};

const arrive = (p: Pose, c: Ctx): Plan => {
  const s = c.s.poses;
  const near = clamp(1 - (c.drop - 2) / 24, 0, 1);
  put(p, {
    ...s.dash,
    pitch: 0.06,
    chestX: -0.2,
    headX: 0.35,
    ...legs([0.35, 0.7, 0.8, 0.1], [0.05, 0.35, 0.95, 0.12]),
    ...armR([0.3, 0.42, -0.6]),
    ...armL([0.35, 0.46, -0.4]),
    sail: 0.5,
    sailBack: 0.2,
    sailUp: 0.5,
  });
  put(p, s.reach, ease(near));
  add(p, {
    roll: 0.05 * Math.sin(c.t * 2.3),
    Lh: 0.05 * Math.sin(c.t * 3),
    Rh: 0.05 * Math.sin(c.t * 2.6 + 1),
  });
  p.heat = 1;
  return { foot: "free", stiff: 18, arms: 14, pace: 8, slack: 9, look: near, limp: 0 };
};

export function ready(p: Pose, s: Style): void {
  put(p, s.poses.float);
  for (const n of LEG) p[n] = s.poses.float[n] ?? 0;
  for (const n of FEET) p[n] = s.poses.land[n] ?? 0;
  put(p, s.carry);
}

export function stance(p: Pose, c: Ctx): Plan {
  const { f, s } = c;
  const g = f.grounded === 1;
  ready(p, s);
  if (f.grip) return borne(p, c, f.grip.how);
  switch (f.state) {
    case ST.rise:
      return push(p, c);
    case ST.fall:
      return sink(p, c);
    case ST.dash:
      return dash(p, c);
    case ST.morph:
      return embark(p, c);
    case ST.dashEnd:
      return brake(p, c);
    case ST.stepEnd:
      return halt(p, c);
    case ST.step:
      return sidestep(p, c);
    case ST.land:
      return c.from.state === ST.ukemi ? settled(p, c) : land(p, c);
    case ST.guard:
    case ST.guardHit:
      return shield(p, c);
    case ST.stagger:
    case ST.recoil:
      return hurt(p, c);
    case ST.stun:
      return numb(p, c);
    case ST.knock:
      return fling(p, c);
    case ST.down:
      return flat(p, c);
    case ST.getUp:
      return rise(p, c);
    case ST.ukemi:
      return recover(p, c);
    case ST.burst:
      return blast(p, c);
    case ST.enter:
      return arrive(p, c);
    case ST.slide: {
      const k = 1 - ease((c.stateFrame - 8) / 14);
      const hard = clamp(0.25 + c.legs.halt * 1.1, 0, 1);
      put(p, blend(s.poses.stand, blend(SKI, s.poses.brake, hard), k));
      put(
        p,
        {
          py: -2.5,
          pitch: mix(0.12, -0.2, hard),
          chestX: mix(0.14, 0.36, hard),
          ...feet(1.2, 2.5, 1.3, -1.7, 0.25, 0.5, 0.35),
        },
        k,
      );
      p.yaw -= 0.3 * k * hard;
      p.sail += 0.4 * k;
      p.heat = 0.3 * k;
      return {
        foot: c.speed > 0.4 ? "ride" : "plant",
        stiff: 26,
        arms: 14,
        pace: 9,
        slack: 1.6,
        look: 1,
        limp: 0,
      };
    }
    case ST.act: {
      if (g) {
        put(p, s.poses.stand, 0.35);
        put(p, s.carry, 0.5);
      } else {
        tilt(
          p,
          c,
          0.8 * (f.meleeKey && f.meleePhase === 1 && !f.meleeStage ? ease(f.moveFrame / 8) : 1),
        );
        p.heat = 0.45;
      }
      stand(p, c, 0.4);
      return {
        foot: g ? (c.speed > 0.6 ? "ride" : "plant") : "free",
        stiff: 20,
        arms: 16,
        pace: 8,
        slack: 1.8,
        look: 1,
        limp: 0,
      };
    }
    default: {
      if (c.from.state === ST.step && c.stateFrame < 9 && c.speed > 0.3) return halt(p, c);
      const k = ease(clamp(c.speed / (c.walk * 0.45), 0, 1));
      put(p, s.poses.stand);
      stand(p, c, 1 - k * 0.7);
      const go: Pose = { ...p };
      put(go, s.carry);
      put(go, {
        yaw: 0,
        waistY: 0,
        chestY: 0,
        chestZ: 0,
        headX: 0,
        waistX: 0,
        chestX: 0,
        sailL: 0,
        hold: 0,
      });
      put(go, s.poses.walk);
      if (s.hover) {
        add(go, {
          py: 0.07 * Math.sin(c.t * 9),
          roll: -0.05 * clamp(c.side / c.walk, -1, 1),
          pitch: 0.05 * clamp(c.ahead / c.walk, -1, 1),
        });
        put(p, go, k);
        p.heat = 0.25 * k;
        return {
          foot: k > 0.15 ? "ride" : "plant",
          stiff: 13,
          arms: 11,
          pace: 10,
          slack: 1.5,
          look: 1,
          limp: 0,
        };
      }
      stroll(go, c, 1);
      put(p, go, k);
      return {
        foot: k > 0.12 ? "gait" : "plant",
        stiff: 13,
        arms: 11,
        pace: 12,
        slack: 1.5,
        look: 1,
        limp: 0,
      };
    }
  }
}
