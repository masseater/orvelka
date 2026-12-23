import { ST, type Fighter } from "../sim/state.ts";
import type { Footing } from "./foot.ts";
import { type Key, clamp, ease, mix, play } from "./keys.ts";
import { type Channel, type Leg, type Part, type Pose, type Scene, type Style, armL, armR, feet, legs } from "./pose.ts";

export interface Blow {
  ahead: number;
  across: number;
  k: number;
}
export interface Entry {
  st: number;
  fall: number;
  speed: number;
  tumble: number;
  spin: number;
  grounded: boolean;
}
export interface Ctx {
  f: Fighter;
  s: Style;
  t: number;
  sf: number;
  ahead: number;
  side: number;
  speed: number;
  walk: number;
  veer: number;
  curl: number;
  drop: number;
  phase: number;
  blow: Blow;
  from: Entry;
  load: number | null;
  bound: number;
}
export interface Plan {
  foot: Footing;
  stiff: number;
  arms: number;
  pace: number;
  slack: number;
  look: number;
  limp: number;
}

const TAU = Math.PI * 2;
const FEET: readonly Channel[] = ["Lx", "Lz", "Lp", "Lk", "Rx", "Rz", "Rp", "Rk"];
const LEG: readonly Channel[] = ["Lh", "Lb", "La", "Ls", "Lt", "Rh", "Rb", "Ra", "Rs", "Rt"];

export const put = (p: Pose, o: Part, k = 1): void => {
  for (const c in o) p[c as Channel] = mix(p[c as Channel], o[c as Channel]!, k);
};
export const add = (p: Pose, o: Part, k = 1): void => {
  for (const c in o) p[c as Channel] += o[c as Channel]! * k;
};
export const over = (o: Part, k: number, base: Part = {}): Part => Object.fromEntries(Object.entries(o).map(([c, v]) => [c, (base[c as Channel] ?? 0) + (v - (base[c as Channel] ?? 0)) * k])) as Part;
export const blend = (a: Part, b: Part, k: number): Part => {
  const out: Part = { ...a };
  for (const c in b) out[c as Channel] = mix(a[c as Channel] ?? b[c as Channel]!, b[c as Channel]!, k);
  return out;
};

const lateral = (dir: number, lead: Leg, trail: Leg): Part => (dir > 0 ? legs(lead, trail) : legs(trail, lead));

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
  add(p, { py: -0.045 * breath - 0.1 * Math.abs(shift), px: 0.2 * shift, roll: 0.014 * shift, waistZ: -0.022 * shift, chestX: 0.018 * breath, chestZ: -0.008 * shift, chestY: 0.02 * Math.sin(t * 0.41), re: 0.025 * breath, le: 0.03 * breath, rz: 0.012 * breath, lz: 0.016 * breath }, k);
}

function stand(p: Pose, c: Ctx, k: number): void {
  breathe(p, c.t, k);
  const bounce = c.s.bounce ? Math.sin(c.t * 7.2) : 0;
  if (bounce) add(p, { py: 0.16 * bounce, chestX: -0.02 * bounce, rx: 0.05 * bounce, lx: -0.05 * bounce }, k);
}

function stroll(p: Pose, c: Ctx, k: number): void {
  const g = c.s.gait;
  const full = clamp(c.speed / c.walk, 0, 1.2) * k;
  const a = Math.cos((c.phase - 0.44) * TAU);
  const mid = Math.cos((c.phase - 0.22) * TAU);
  const lag = Math.cos((c.phase - 0.5) * TAU);
  add(p, {
    py: g.bob * 0.17 * Math.cos((c.phase - 0.24) * 2 * TAU), px: -0.34 * g.sway * mid, roll: -0.03 * g.sway * mid, waistZ: 0.028 * g.sway * mid, chestZ: 0.024 * g.sway * lag,
    yaw: -0.1 * g.twist * a, waistY: 0.1 * g.twist * a, chestY: 0.13 * g.twist * lag, pitch: 0.018 * Math.cos((c.phase - 0.46) * 2 * TAU),
    rx: -0.24 * g.arms * lag, lx: 0.42 * g.arms * lag, re: -0.12 * g.arms * Math.max(0, lag), le: -0.26 * g.arms * Math.max(0, -lag),
  }, full);
}

const GATHER: Part = { pitch: 0.36, py: -1.1, waistX: 0.24, chestX: 0.34, headX: -0.5, ...legs([1.05, 1.7, 0.3, 0.12], [0.55, 1.5, 0.7, 0.14]) };
const CROUCH: Part = { py: -2.3, pitch: 0.16, waistX: 0.26, chestX: 0.34, headX: -0.5, ...legs([0.9, 1.5, 0.2, 0.14], [0.6, 1.4, 0.4, 0.16]) };
const SKI: Part = { pitch: 0.3, waistX: 0.1, chestX: 0.12, headX: -0.36, py: -2.0, ...feet(1.8, 2.6, 1.9, 0.4, 0.12, 0.2, -0.04, -0.1) };

const push = (p: Pose, c: Ctx): Plan => {
  const s = c.s.poses;
  const hop: Key[] = [[0, c.from.grounded ? CROUCH : GATHER], [2.4, CROUCH], [7, over(s.push, 1.12)], [12, s.push], [22, s.rise]];
  play(p, hop, c.sf);
  const k = ease((c.sf - 4) / 8);
  const { fwd } = tilt(p, c, k);
  lean(p, c, k);
  add(p, { Lh: 0.05 * Math.sin(c.t * 3.1), Lb: 0.09 * Math.sin(c.t * 3.1 + 0.6), Rh: 0.05 * Math.sin(c.t * 2.7 + 2), Rb: 0.08 * Math.sin(c.t * 2.7 + 2.6), py: 0.12 * Math.sin(c.t * 4.4) }, ease((c.sf - 18) / 12));
  p.sailBack += -0.08 + fwd * 0.4 * k;
  p.heat = 1;
  return { foot: c.from.grounded && c.sf < 4 ? "plant" : "free", stiff: c.sf < 9 ? 34 : 16, arms: c.sf < 9 ? 24 : 13, pace: 8, slack: 9, look: 1, limp: 0 };
};

const PRESS: Part = { py: -2.4, pitch: 0.24, waistX: 0.26, chestX: 0.3, headX: -0.56, ...legs([1.15, 1.85, 0.3, 0.16], [0.75, 1.7, 0.45, 0.18]) };
const SPRING: Part = { py: 0.3, pitch: 0.1, waistX: -0.06, chestX: -0.14, headX: -0.1, ...legs([0.05, 0.12, 1.0, 0.12], [-0.2, 0.18, 1.05, 0.12]) };

const skip = (p: Pose, c: Ctx): Plan => {
  const s = c.s.poses;
  const n = c.bound;
  const lie = ease((n - 2) / 6);
  play(p, [[0, PRESS], [1, PRESS], [4.6, SPRING], [10, { ...s.rise, pitch: 0.2 }], [22, s.float]], n);
  tilt(p, c, lie);
  lean(p, c, lie);
  const flap = Math.sin(clamp(n / 11, 0, 1) * Math.PI);
  add(p, { sail: 0.45 * flap, sailUp: 0.5 * flap - 0.6 * (1 - ease(n / 3)), rz: 0.3 * flap, lz: 0.34 * flap }, 1);
  p.heat = n < 12 ? 1 : 0.4;
  return { foot: "free", stiff: n < 7 ? 46 : 18, arms: n < 7 ? 26 : 13, pace: 8, slack: 9, look: 1, limp: 0 };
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
  add(p, { Lh: 0.09 * Math.sin(c.t * 2.6), Lb: 0.12 * Math.sin(c.t * 2.6 + 0.7), Rh: 0.09 * Math.sin(c.t * 2.2 + 2.2), Rb: 0.12 * Math.sin(c.t * 2.2 + 2.9), chestY: 0.03 * Math.sin(c.t * 1.9), rz: 0.05 * Math.sin(c.t * 3), lz: 0.06 * Math.sin(c.t * 3.3 + 1) }, sway);
  add(p, { rz: 0.16, lz: 0.2, lx: -0.12, sail: 0.25, sailUp: 0.4 }, fast);
  p.heat = 0.25 + 0.4 * near;
  return { foot: "free", stiff: 13, arms: 10, pace: 8, slack: 9, look: 1, limp: 0 };
};

const dash = (p: Pose, c: Ctx): Plan => {
  const s = c.s.poses;
  const { sf } = c;
  const burst = clamp(1 - (sf - 3) / 13, 0, 1);
  const swim = ease((sf - 14) / 18);
  const a = Math.sin(sf * 0.13);
  const b = Math.sin(sf * 0.13 - 0.9);
  const veer = clamp(c.veer, -0.9, 0.9);
  if (c.s.hover && c.f.grounded) {
    put(p, SKI);
    add(p, { pitch: 0.2 * burst, chestX: 0.1 * burst, py: 0.1 * Math.sin(c.t * 9) - 0.4 * burst, rx: 0.3 + 0.35 * burst, lx: 0.3 + 0.35 * burst });
    p.roll -= veer * 0.45;
    p.heat = 0.7 + burst * 0.3;
    return { foot: "ride", stiff: 26, arms: 18, pace: 8, slack: 9, look: 1, limp: 0 };
  }
  play(p, [[0, GATHER], [1.6, GATHER], [6, over(s.dash, 1.07)], [11, s.dash], [20, s.cruise]], sf);
  add(p, { yaw: 0.07 * a, chestZ: 0.05 * a, roll: 0.05 * b, pitch: 0.035 * b, Lh: 0.1 * b, Lb: -0.14 * a, Rh: -0.09 * b, Rb: 0.12 * a, lz: 0.05 * a, sailUp: 0.14 * b, sailBack: 0.1 * a, py: 0.22 * a }, swim);
  p.roll -= veer * 0.75;
  p.chestZ += veer * 0.2;
  p.yaw += veer * 0.25;
  p.Ls += Math.max(0, veer) * 0.3;
  p.Rs += Math.max(0, -veer) * 0.3;
  p.heat = 0.6 + burst * 0.4;
  return { foot: "free", stiff: sf < 8 ? 40 : 15, arms: sf < 8 ? 27 : 12, pace: 8, slack: 9, look: 1, limp: 0 };
};

const embark = (p: Pose, c: Ctx): Plan => {
  const s = c.s.poses;
  const burst = 1 - ease((c.sf - 4) / 14);
  play(p, [[0, GATHER], [2, GATHER], [8, s.dash], [18, s.cruise]], c.sf);
  p.heat = 0.68 + 0.32 * burst;
  return { foot: "free", stiff: c.sf < 8 ? 40 : 15, arms: c.sf < 8 ? 30 : 12, pace: 8, slack: 9, look: 0, limp: 0 };
};

const brake = (p: Pose, c: Ctx): Plan => {
  const s = c.s.poses;
  const g = c.f.grounded === 1;
  play(p, [[0, over(s.brake, 0.6, s.float)], [3.5, over(s.brake, 1.05)], [8, s.brake], [16, blend(s.brake, s.float, 0.7)]], c.sf);
  if (g) put(p, { py: -1.9, ...feet(1.2, 2.4, 1.3, -1.2, 0.15, 0.35, 0.1) });
  p.sail += 0.2;
  p.heat = 0.45;
  return { foot: g ? "ride" : "free", stiff: 28, arms: 13, pace: 7, slack: 3, look: 1, limp: 0 };
};

export function drift(p: Pose, across: number, along: number, k: number, ground = false): void {
  const wide = Math.abs(across);
  const way = Math.sign(across) || 1;
  const side: Part = ground
    ? { ...(way > 0 ? feet(1.1, 0.7, 3.3, -0.7, 0.35, 0.3, 0.2) : feet(3.3, -0.7, 1.1, 0.7, 0.3, 0.35, 0, 0.2)), py: -3, roll: -way * 0.34, waistZ: way * 0.1, chestZ: way * 0.12, chestY: -way * 0.16, yaw: way * 0.26 }
    : { ...lateral(way, [0.85, 1.35, 0.4, 0.42, 0.2], [0.02, 0.22, 0.95, 0.72, 0.1]), roll: -way * 0.62, waistZ: way * 0.16, chestZ: way * 0.26, chestY: -way * 0.2, yaw: way * 0.22 };
  const ahead: Part = along >= 0
    ? { pitch: 0.66, chestX: -0.16, headX: -0.4, ...legs([0.75, 1.4, 0.6, 0.12], [-0.42, 0.25, 1.0, 0.14]) }
    : { pitch: -0.42, chestX: 0.34, waistX: 0.14, headX: 0, ...legs([1.15, 0.7, -0.1, 0.14], [0.7, 1.25, 0.2, 0.18]) };
  put(p, side, wide * k);
  put(p, ahead, Math.abs(along) * k * (1 - wide * 0.5));
}

const sidestep = (p: Pose, c: Ctx): Plan => {
  const s = c.s.poses;
  const { sf } = c;
  const { yaw, dirX, dirZ } = c.f;
  const dir = dirX * Math.cos(yaw) - dirZ * Math.sin(yaw);
  const fwd = dirX * Math.sin(yaw) + dirZ * Math.cos(yaw);
  const wide = Math.abs(dir);
  const way = Math.sign(dir) || 1;
  const kick = ease(sf / 5) * (1 - ease((sf - 8) / 16));
  const coil = 1 - ease(sf / 4);
  put(p, s.float);
  drift(p, dir, fwd, Math.max(kick, 0.22));
  put(p, CROUCH, coil * 0.8);
  add(p, { rz: 0.3 + (way < 0 ? 0.35 * wide : 0), lz: 0.35 + (way > 0 ? 0.35 * wide : 0), sail: 0.35, sailUp: 0.2 }, kick);
  p.heat = 0.5 + 0.5 * (1 - ease((sf - 9) / 8));
  return { foot: "free", stiff: sf < 6 ? 42 : 18, arms: sf < 6 ? 26 : 13, pace: 7, slack: 9, look: 1, limp: 0 };
};

const land = (p: Pose, c: Ctx): Plan => {
  const s = c.s.poses;
  const { sf } = c;
  const sd = Math.max(8, c.f.sd);
  const long = sd > 32;
  const hard = clamp((c.from.fall - 0.5) / 1.1, 0.35, 1);
  const low = blend(s.stand, long ? s.kneel : s.land, long ? 1 : mix(0.62, 1, hard));
  const deep: Part = { ...low, py: (low.py ?? -2) * mix(0.75, 1.12, hard), chestX: (low.chestX ?? 0) + 0.14 * hard, waistX: (low.waistX ?? 0) + 0.08 * hard };
  const hold = sd * (long ? 0.66 : 0.46);
  const touch: Part = { ...low, py: -0.7, chestX: 0.06, waistX: 0.04, pitch: 0, headX: -0.1 };
  play(p, [[0, touch], [long ? 5.5 : 4.2, deep], [long ? 11 : 8.5, over(low, 0.93, s.stand)], [hold, low], [sd, s.stand]], sf, (n) => (n === "chestX" || n === "headX" ? -1.2 : n[0] === "r" || n[0] === "l" ? -2.2 : 0));
  if (long) add(p, { chestX: 0.05 * Math.sin(sf * 0.32), headX: 0.06 * Math.sin(sf * 0.32 + 0.4) }, 1 - ease((sf - hold) / 8));
  const flap = 1 - ease((sf - 2) / 6);
  add(p, { sail: 0.55, sailUp: 0.85 }, flap);
  add(p, { sail: -0.1, sailUp: -0.4, sailBack: 0.25 }, (1 - flap) * (1 - ease((sf - hold) / 10)));
  p.heat = sf < 3 ? 0.5 : 0;
  return { foot: c.speed > 0.42 ? "ride" : "plant", stiff: sf < 8 ? 44 : 18, arms: sf < 8 ? 22 : 13, pace: 11, slack: sf < hold ? 5 : 1.4, look: long && sf < hold ? 0.35 : 0.85, limp: 0 };
};

const shield = (p: Pose, c: Ctx): Plan => {
  const s = c.s.poses;
  const g = c.f.grounded === 1;
  put(p, s.guard);
  if (!g) put(p, { ...legs([1.0, 1.35, 0.35, 0.14], [0.2, 1.0, 0.7, 0.18]), py: 0 });
  if (c.f.st === ST.guardHit) {
    const k = Math.exp(-c.sf / 6);
    const q = Math.sin(Math.min(1, c.sf / 2.2) * 1.57) * k;
    add(p, { chestX: -0.42 * q, waistX: -0.18 * q, pitch: -0.16 * q, pz: -1.3 * q, py: -0.7 * q, headX: 0.3 * q, lx: 0.3 * q, le: -0.2 * q, roll: 0.05 * q });
  } else add(p, { py: 0.05 * Math.sin(c.t * 2), chestX: 0.012 * Math.sin(c.t * 2) });
  p.heat = g ? 0 : 0.5;
  return { foot: g ? (c.speed > 0.42 ? "ride" : "plant") : "free", stiff: 36, arms: 42, pace: 7, slack: 1.8, look: 1, limp: 0 };
};

const hurt = (p: Pose, c: Ctx): Plan => {
  const { sf, blow: z } = c;
  const g = c.f.grounded === 1;
  const sd = Math.max(12, c.f.sd);
  const back = 1 - ease((sf - sd * 0.42) / (sd * 0.58));
  const snap = Math.sin(Math.min(1, sf / 5) * 1.57);
  const q = snap * back * mix(1, 0.72, ease((sf - 6) / 12)) * z.k;
  const late = Math.sin(Math.min(1, Math.max(0, sf - 2.5) / 6) * 1.57) * back * z.k;
  const reel = Math.sin(sf * 0.3) * Math.exp(-sf / 26) * z.k;
  const { stand: rest, float } = c.s.poses;
  put(p, rest);
  if (!g) put(p, float, 0.8);
  put(p, { yaw: 0, waistY: 0, chestY: 0 }, back);
  add(p, {
    pitch: 0.34 * q * z.ahead, pz: 1.2 * q * z.ahead, px: 1.0 * q * z.across, roll: -0.3 * q * z.across, yaw: -0.24 * q * z.across, py: -1.5 * q,
    waistX: 0.34 * q * z.ahead + 0.12 * late, chestX: 0.62 * q * z.ahead + 0.16 * late, waistY: -0.42 * q * z.across, chestY: -0.8 * q * z.across + 0.12 * reel, chestZ: -0.4 * q * z.across + 0.08 * reel,
    headX: -0.75 * (q - late * 0.8) * z.ahead + 0.2 * late, headY: 0.7 * (q - late * 0.6) * z.across, headZ: 0.3 * q * z.across,
    rx: (1.0 * late - 0.4 * q) * z.ahead, rz: 0.75 * late + 0.1, ry: -0.3 * late * z.across, re: -0.25 * late,
    lx: (1.15 * late - 0.4 * q) * z.ahead, lz: 0.85 * late + 0.1, ly: -0.3 * late * z.across, le: -0.2 * late,
    sail: 0.4 * late, sailUp: 0.3 * late, sailBack: -0.4 * q * z.ahead,
  });
  if (g) put(p, { ...feet(1.0 + 0.5 * z.across, 1.5 + 1.2 * z.ahead, 1.0 - 0.5 * z.across, -1.7 + 1.0 * z.ahead, 0.2, 0.4, 0.35), py: Math.min(p.py, -1.5 - 0.9 * back) }, back * 0.9);
  else put(p, legs([0.55 - 0.5 * z.ahead, 0.9, 0.4, 0.3], [0.15 - 0.5 * z.ahead, 1.2, 0.5, 0.34]), back * 0.9);
  return { foot: g ? (c.speed > 0.34 ? "ride" : "plant") : "free", stiff: sf < 5 ? 46 : 15, arms: sf < 7 ? 28 : 11, pace: 7, slack: 1.6, look: 1 - back, limp: 0.6 * back };
};

const numb = (p: Pose, c: Ctx): Plan => {
  const { sf } = c;
  const g = c.f.grounded === 1;
  const beat = sf % 23;
  const jolt = ease(beat / 3.5) * Math.exp(-Math.max(0, beat - 3.5) / 5);
  const n = (a: number, b: number): number => (Math.sin(sf * a + b) * 0.65 + Math.sin(sf * a * 1.61 + b * 2.1) * 0.35) * (0.3 + 0.7 * jolt);
  const droop = ease(sf / 14);
  put(p, { ...legs([0.5, 0.95, 0.35, 0.02, -0.1], [0.05, 0.85, 0.5, 0.04, -0.1]), ...feet(0.35, 0.9, 0.4, -1.1, -0.1, 0.1, 0.4) });
  put(p, { py: g ? -2.2 : 0, waistX: 0.2, chestX: 0.42, headX: 0.5, ...armR([-0.12, 0.42, -0.7]), ...armL([-0.05, 0.4, -0.8]) }, droop);
  add(p, { chestX: 0.05 * n(0.92, 0) - 0.06 * jolt, chestY: 0.07 * n(0.71, 1), chestZ: 0.06 * n(0.83, 2), waistZ: 0.03 * n(0.63, 4), headX: 0.09 * n(1.02, 3) - 0.1 * jolt, headZ: 0.1 * n(0.88, 5), headY: 0.1 * n(0.66, 0.4), rx: 0.1 * n(1.05, 1.1), rz: 0.12 * n(0.94, 2.4) + 0.12 * jolt, re: -0.24 * jolt, lx: 0.1 * n(0.98, 3.3), lz: 0.12 * n(0.9, 0.7) + 0.12 * jolt, le: -0.24 * jolt, py: 0.32 * jolt, Lh: 0.06 * n(0.8, 2), Rh: 0.06 * n(0.74, 5) });
  return { foot: g ? (c.speed > 0.34 ? "ride" : "plant") : "free", stiff: 34, arms: 34, pace: 6, slack: 1.6, look: 0, limp: 1 };
};

const hang = (p: Pose, c: Ctx, tip: number): Plan => {
  const n = (a: number, b: number): number => Math.sin(c.t * a + b);
  const fold = clamp(Math.abs(tip) / 1.5, 0, 1);
  const face = tip < 0 ? -1 : 1;
  p.tumble = tip;
  put(p, {
    pitch: 0, roll: 0, yaw: 0, py: 0, waistX: 0.3 - face * 0.1 * fold, chestX: 0.42 - face * 0.2 * fold, headX: 0.45 - face * 0.5 * fold,
    ...armR([clamp(tip, -2.2, 0.9) + 0.12 * n(9, 0), 0.35 + 0.3 * fold, -0.45 + 0.1 * n(7, 1)]), ...armL([clamp(tip, -2.2, 0.9) + 0.12 * n(8, 2), 0.4 + 0.3 * fold, -0.55 + 0.1 * n(6.4, 3)]),
    ...legs([clamp(-tip, -0.3, 1.5) + 0.3 + 0.1 * n(6, 1), 0.8, 0.8, 0.16, 0.1], [clamp(-tip, -0.3, 1.5) + 0.1 + 0.1 * n(5.3, 2), 0.95, 0.9, 0.2, 0.1]), sail: 0.5, sailUp: 0.3,
  });
  return { foot: "free", stiff: 20, arms: 12, pace: 8, slack: 9, look: 0, limp: 1 };
};

const fling = (p: Pose, c: Ctx): Plan => {
  const { sf, blow: z } = c;
  const face = z.ahead > 0.25 ? -1 : 1;
  const roll = ease(sf / 24);
  const late = ease((sf - 3) / 9);
  const long = clamp((sf - 26) / 60, 0, 1);
  const flail = Math.sin(sf * 0.21) * late;
  const flail2 = Math.sin(sf * 0.17 + 1.3) * late;
  const over = Math.abs(c.from.tumble) > 1.7 && c.from.st === ST.stun;
  p.tumble = over ? mix(c.from.tumble, Math.sign(c.from.tumble) * 4.71, ease(sf / 22)) : face * (0.32 + 1.18 * roll + long * 0.35);
  p.spin = -(z.across || 0.35) * (0.9 * ease(sf / 34) + long * 0.8);
  p.cart = -z.across * 0.5 * Math.sin(Math.min(1, sf / 30) * Math.PI) + 0.12 * Math.sin(sf * 0.08);
  p.sink = ease(sf / 18);
  put(p, {
    pitch: 0, roll: 0, yaw: 0, py: 0,
    waistX: face * mix(-0.3, 0.16, late), chestX: face * mix(-0.45, 0.3, late) + 0.08 * flail, chestY: 0.22 * flail2, headX: face * mix(0.7, -0.4, late) + 0.16 * flail, headZ: 0.2 * flail2,
    ...armR([face * mix(0.5, -1.1, late) + 0.35 * flail, 0.95 + 0.25 * flail2, -0.55 - 0.3 * flail, 0.2 * flail2]), ...armL([face * mix(0.4, -0.85, late) - 0.35 * flail2, 1.05 - 0.25 * flail, -0.6 + 0.3 * flail2, -0.2 * flail]),
    ...legs([0.75 + 0.3 * flail, 0.95 - 0.35 * flail, 0.45, 0.28], [0.3 - 0.3 * flail2, 1.15 + 0.35 * flail2, 0.55, 0.32]), sail: 0.7, sailUp: 0.55,
  });
  return { foot: "free", stiff: sf < 6 ? 34 : 14, arms: sf < 6 ? 22 : 10, pace: 8, slack: 9, look: 0, limp: 1 };
};

const LYING: Part = { pitch: 0, roll: 0, yaw: 0, py: 0, waistX: 0.02, chestX: 0.06, headX: -0.12, headY: 0.35, headZ: 0.1, ...armR([-0.25, 0.95, -0.45]), ...armL([-0.15, 1.15, -0.35]), ...legs([0.35, 0.55, 0.45, 0.24, 0.2], [0.06, 0.16, 0.5, 0.2, 0.25]), sail: 0.9, sailUp: 0.2 };
const FACE: Part = { pitch: 0, roll: 0, yaw: 0, py: 0, waistX: -0.04, chestX: -0.06, headX: -0.4, headY: 0.7, ...armR([-1.7, 1.0, -0.7]), ...armL([-0.4, 0.9, -0.5]), ...legs([-0.02, 0.1, 1.1, 0.18, 0.2], [0.25, 0.6, 1.0, 0.26, 0.25]), sail: 0.35, sailBack: 0.2 };

const flat = (p: Pose, c: Ctx): Plan => {
  const { sf } = c;
  const face = c.from.tumble < 0 ? -1 : 1;
  const hop = Math.abs(Math.sin(Math.min(1, sf / 9) * Math.PI)) * Math.exp(-sf / 7);
  const thud = Math.exp(-sf / 6);
  put(p, face > 0 ? LYING : FACE);
  p.tumble = face * (1.54 - 0.12 * hop);
  p.spin = c.from.spin;
  p.sink = 1 - 0.13 * hop;
  if (c.s.dome && face > 0) {
    const calm = 0.35 + 0.65 * Math.exp(-sf / 50);
    const row = Math.sin(sf * 0.19) * calm;
    p.yaw = 0.2 * Math.sin(sf * 0.095) * calm;
    put(p, { waistX: 0.2, chestX: 0.24, headX: 0.3, headY: 0, ...armR([-1.15 + 0.4 * row, 0.75, -0.75]), ...armL([-1.15 - 0.4 * row, 0.75, -0.75]), ...legs([0.75 + 0.32 * row, 1.05, 0.2, 0.3], [0.75 - 0.32 * row, 1.05, 0.2, 0.3]) });
  }
  add(p, { waistX: 0.16, chestX: 0.24, headX: 0.35, Lh: 0.3, Rh: 0.24, Lb: 0.25, Rb: 0.2, rx: -0.4, lx: -0.45, rz: -0.12, lz: -0.14 }, thud * hop * 1.6 * face);
  return { foot: "free", stiff: 26, arms: 16, pace: 8, slack: 9, look: 0, limp: 0.7 * Math.exp(-sf / 14) };
};

const rise = (p: Pose, c: Ctx): Plan => {
  const s = c.s.poses;
  const sd = Math.max(20, c.f.sd);
  const u = c.sf / sd;
  const face = c.from.tumble < 0 ? -1 : 1;
  p.spin = c.from.spin * (1 - ease(u / 0.7));
  if (c.f.rainbow === 1) {
    const kip: Key[] = [
      [0, { ...LYING, tumble: 1.54, sink: 1 }],
      [0.3, { tumble: 2.1, sink: 0.98, waistX: 0.5, chestX: 0.5, headX: 0.3, pitch: 0, ...legs([2.0, 1.9, 0.3, 0.14], [1.9, 1.8, 0.3, 0.16]), ...armR([-2.6, 0.4, -1.4]), ...armL([-2.6, 0.4, -1.4]) }],
      [0.5, { tumble: 1.0, sink: 0.72, waistX: -0.2, chestX: -0.35, headX: 0.2, ...legs([0.5, 0.35, 0.8, 0.14], [0.4, 0.3, 0.8, 0.16]), ...armR([-2.8, 0.5, -0.2]), ...armL([-2.8, 0.5, -0.2]) }],
      [0.72, { tumble: 0.1, sink: 0.1, py: -0.6, waistX: 0.24, chestX: 0.3, headX: -0.4, ...legs([1.1, 1.7, 0.2, 0.18], [0.7, 1.5, 0.3, 0.2]), ...armR([0.4, 0.8, -0.8]), ...armL([0.4, 0.8, -0.8]) }],
      [1, { ...s.rise, tumble: 0, sink: 0, py: 0 }],
    ];
    play(p, kip, u);
    p.heat = u > 0.35 ? 1 : 0.4;
    return { foot: "free", stiff: 26, arms: 20, pace: 8, slack: 9, look: ease((u - 0.7) / 0.2), limp: 0 };
  }
  const squat: Part = { tumble: 0.05 * face, sink: 0, py: -4.0, pitch: 0.2, waistX: 0.34, chestX: 0.42, headX: -0.6, chestY: 0.1, ...feet(1.0, 1.7, 1.1, -1.7, 0.2, 0.45, 0.6), ...legs([1.4, 2.0, 0.2, 0.18], [0.7, 1.9, 0.5, 0.2]), ...armR([0.1, 0.55, -0.7]), ...armL([-0.55, 0.45, -0.6]) };
  const up: Key[] = face > 0
    ? [
        [0, { ...LYING, tumble: 1.54, sink: 1 }],
        [0.2, { tumble: 1.62, sink: 0.99, waistX: 0.34, chestX: 0.36, headX: 0.2, headY: 0, headZ: 0, ...legs([1.55, 1.85, 0.3, 0.16], [1.2, 1.8, 0.3, 0.18]), ...armR([-0.2, 0.7, -0.9]), ...armL([-0.3, 0.75, -0.9]) }],
        [0.42, { tumble: 0.75, sink: 0.72, waistX: 0.5, chestX: 0.5, headX: -0.1, ...legs([1.6, 2.0, 0.1, 0.2], [1.25, 2.0, 0.2, 0.22]), ...armR([0.75, 0.45, -0.25]), ...armL([0.55, 0.5, -0.35]) }],
        [0.6, squat],
        [1, { ...s.stand, tumble: 0, sink: 0 }],
      ]
    : [
        [0, { ...FACE, tumble: -1.54, sink: 1 }],
        [0.24, { tumble: -1.34, sink: 0.86, waistX: -0.2, chestX: -0.3, headX: -0.5, headY: 0, ...legs([0.1, 0.4, 0.7, 0.16], [0.5, 0.9, 0.6, 0.2]), ...armR([-1.25, 0.5, -0.7]), ...armL([-1.25, 0.5, -0.7]) }],
        [0.44, { tumble: -0.7, sink: 0.42, waistX: 0.1, chestX: 0.1, headX: -0.6, ...legs([1.3, 2.0, 0.2, 0.2], [0.2, 1.6, 0.9, 0.2]), ...armR([-0.9, 0.5, -0.3]), ...armL([-0.8, 0.5, -0.5]) }],
        [0.62, squat],
        [1, { ...s.stand, tumble: 0, sink: 0 }],
      ];
  play(p, up, u);
  p.heat = u > 0.35 && u < 0.7 ? 0.8 : 0.2;
  return { foot: u > 0.54 && c.f.grounded ? "plant" : "free", stiff: 24, arms: 16, pace: 9, slack: 1.6, look: ease((u - 0.5) / 0.3), limp: 0.4 * (1 - ease(u / 0.3)) };
};

const TUCK: Part = { waistX: 0.5, chestX: 0.55, headX: 0.3, ...legs([1.7, 2.0, 0.6, 0.14], [1.45, 1.95, 0.6, 0.16]), ...armR([-0.5, 0.25, -1.7]), ...armL([-0.5, 0.25, -1.7]), sail: 0.1, sailBack: 0.4 };

const recover = (p: Pose, c: Ctx): Plan => {
  const s = c.s.poses;
  const { sf } = c;
  const from = c.from.tumble;
  const goal = from < 0 ? -TAU : TAU;
  p.tumble = mix(from, goal, ease(sf / 17));
  p.spin = c.from.spin * (1 - ease(sf / 14));
  p.sink = 1 - ease(sf / 12);
  play(p, [[0, TUCK], [9, TUCK], [15, { ...s.brake, pitch: 0, sail: 0.9, sailUp: 0.4 }], [24, s.rise]], sf);
  p.heat = sf > 6 ? 1 : 0.4;
  return { foot: "free", stiff: 26, arms: 22, pace: 8, slack: 9, look: ease((sf - 13) / 6), limp: 0 };
};

const blast = (p: Pose, c: Ctx): Plan => {
  const s = c.s.poses;
  const g = c.f.grounded === 1;
  const sd = Math.max(12, c.f.sd);
  const u = c.sf / sd;
  const curl: Part = { waistX: 0.34, chestX: 0.5, headX: 0.25, py: g ? -2.6 : 0, ...armR([-0.7, 0.05, -2.0, 0.4]), ...armL([-0.7, 0.05, -2.0, -0.4]), ...legs([1.35, 1.8, 0.3, 0.12], [1.0, 1.7, 0.4, 0.14]), rg: 1.1, lg: 1.1 };
  const open: Part = { waistX: -0.2, chestX: -0.46, headX: -0.3, py: g ? -0.9 : 0.3, ...armR([0.35, 1.0, -0.5, -0.2]), ...armL([0.35, 1.0, -0.5, 0.2]), ...legs([0.35, 0.6, 0.5, 0.3, 0.2], [-0.15, 0.6, 0.7, 0.32, 0.2]), ...feet(1.5, 1.3, 1.5, -1.5, 0.3, 0.45), sail: 1.15, sailUp: 0.6, rg: 1.1, lg: 1.1 };
  play(p, [[0, s.float], [0.3, curl], [0.55, over(open, 1.1)], [1, open]], u);
  add(p, { chestX: 0.02 * Math.sin(c.sf * 2.3), headX: 0.02 * Math.sin(c.sf * 2.9) }, u > 0.5 ? 1 : 0);
  p.heat = u > 0.3 ? 1 : 0.3;
  return { foot: g ? "plant" : "free", stiff: 36, arms: 34, pace: 6, slack: 2, look: 0.6, limp: 0 };
};

const arrive = (p: Pose, c: Ctx): Plan => {
  const s = c.s.poses;
  const near = clamp(1 - (c.drop - 2) / 24, 0, 1);
  put(p, { ...s.dash, pitch: 0.06, chestX: -0.2, headX: 0.35, ...legs([0.35, 0.7, 0.8, 0.1], [0.05, 0.35, 0.95, 0.12]), ...armR([0.3, 0.42, -0.6]), ...armL([0.35, 0.46, -0.4]), sail: 0.5, sailBack: 0.2, sailUp: 0.5 });
  put(p, s.reach, ease(near));
  add(p, { roll: 0.05 * Math.sin(c.t * 2.3), Lh: 0.05 * Math.sin(c.t * 3), Rh: 0.05 * Math.sin(c.t * 2.6 + 1) });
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
  if (c.load !== null) return hang(p, c, c.load);
  switch (f.st) {
    case ST.rise: return push(p, c);
    case ST.fall: return sink(p, c);
    case ST.dash: return dash(p, c);
    case ST.morph: return embark(p, c);
    case ST.dashEnd:
    case ST.stepEnd: return brake(p, c);
    case ST.step: return sidestep(p, c);
    case ST.land: return land(p, c);
    case ST.guard:
    case ST.guardHit: return shield(p, c);
    case ST.stagger:
    case ST.recoil: return hurt(p, c);
    case ST.stun: return numb(p, c);
    case ST.knock: return fling(p, c);
    case ST.down: return flat(p, c);
    case ST.getUp: return rise(p, c);
    case ST.ukemi: return recover(p, c);
    case ST.burst: return blast(p, c);
    case ST.enter: return arrive(p, c);
    case ST.slide: {
      const k = 1 - ease((c.sf - 8) / 14);
      put(p, blend(s.poses.stand, s.poses.brake, k));
      put(p, { py: -2.5, pitch: -0.2, chestX: 0.36, ...feet(1.2, 2.5, 1.3, -1.7, 0.25, 0.5, 0.35) }, k);
      p.yaw -= 0.3 * k;
      p.sail += 0.4 * k;
      p.heat = 0.3 * k;
      return { foot: c.speed > 0.4 ? "ride" : "plant", stiff: 26, arms: 14, pace: 9, slack: 1.6, look: 1, limp: 0 };
    }
    case ST.act: {
      if (g) {
        put(p, s.poses.stand, 0.35);
        put(p, s.carry, 0.5);
      } else {
        tilt(p, c, 0.8);
        p.heat = 0.45;
      }
      stand(p, c, 0.4);
      return { foot: g ? (c.speed > 0.6 ? "ride" : "plant") : "free", stiff: 20, arms: 16, pace: 8, slack: 1.8, look: 1, limp: 0 };
    }
    default: {
      const k = ease(clamp(c.speed / (c.walk * 0.45), 0, 1));
      put(p, s.poses.stand);
      stand(p, c, 1 - k * 0.7);
      const go: Pose = { ...p };
      put(go, s.carry);
      put(go, { yaw: 0, waistY: 0, chestY: 0, chestZ: 0, headX: 0, waistX: 0, chestX: 0, sailL: 0, hold: 0 });
      put(go, s.poses.walk);
      if (s.hover) {
        add(go, { py: 0.07 * Math.sin(c.t * 9), roll: -0.05 * clamp(c.side / c.walk, -1, 1), pitch: 0.05 * clamp(c.ahead / c.walk, -1, 1) });
        put(p, go, k);
        p.heat = 0.25 * k;
        return { foot: k > 0.15 ? "ride" : "plant", stiff: 13, arms: 11, pace: 10, slack: 1.5, look: 1, limp: 0 };
      }
      stroll(go, c, 1);
      put(p, go, k);
      return { foot: k > 0.12 ? "gait" : "plant", stiff: 13, arms: 11, pace: 12, slack: 1.5, look: 1, limp: 0 };
    }
  }
}

export const scene = (s: Style, n: Scene): Part => s.poses[n];
