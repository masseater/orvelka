import { TAU, clamp, wrap } from "#/math.ts";
import { helpless, plunge, rouseIn, type Fighter } from "#/sim/index.ts";
import type { Fall } from "#/tuning/index.ts";
import { ARCH, OPEN, TUCK, WHEEL } from "./downed.ts";
import { ease, mix, sample } from "./keyframes.ts";
import { armL, armR, legs, type Part, type Pose } from "./pose.ts";
import { add, blend, over, put, type Ctx, type Fate, type Plan } from "./posing.ts";

const LAID = 1.54;
const PACE = { wheel: 0.2, disc: 0.27, drill: 0.36 } as const;
const TIPS_OVER = 26;

type Loose = Extract<Fate, "blown" | "flat" | "limp" | "afloat" | "over">;
const HELPLESS: Record<Fall, Fate> = {
  drill: "drill",
  hurl: "wheel",
  pierce: "dart",
  slump: "slump",
  sweep: "disc",
  spike: "spike",
};
const LOOSE: Record<Fall, Loose> = {
  drill: "blown",
  hurl: "over",
  pierce: "flat",
  slump: "limp",
  sweep: "afloat",
  spike: "blown",
};
const isLoose = (fate: Fate): fate is Loose => Object.hasOwn(tosses, fate);

const FOLDED: Part = {
  waistX: 0.42,
  chestX: 0.5,
  headX: 0.5,
  ...armR([-1.25, 0.3, -0.3]),
  ...armL([-1.1, 0.42, -0.4]),
  ...legs([1.1, 0.4, 0.9, 0.2], [0.75, 0.55, 0.9, 0.24]),
  sail: 0.5,
  sailUp: 0.4,
  sailBack: -0.5,
};
const BOWED: Part = {
  waistX: -0.28,
  chestX: -0.42,
  headX: -0.55,
  ...armR([0.95, 0.55, -0.35]),
  ...armL([0.8, 0.7, -0.4]),
  ...legs([-0.32, 0.8, 1.0, 0.18], [-0.15, 1.05, 1.0, 0.22]),
  sail: 0.7,
  sailUp: 0.2,
  sailBack: 0.5,
};
const DANGLED: Part = {
  waistX: -0.32,
  chestX: -0.44,
  headX: -0.62,
  ...armR([1.05, 0.8, -0.25]),
  ...armL([0.92, 0.95, -0.35]),
  ...legs([-0.36, 0.85, 1.0, 0.2], [-0.18, 1.2, 1.0, 0.26]),
  sail: 0.75,
  sailUp: -0.3,
  sailBack: 0.7,
};
const INVERTED: Part = {
  waistX: -0.14,
  chestX: -0.2,
  headX: -0.36,
  ...armR([-2.75, 0.6, -0.35]),
  ...armL([-2.5, 0.8, -0.5]),
  ...legs([0.55, 0.95, 0.7, 0.4, 0.2], [-0.16, 1.2, 0.9, 0.44, 0.2]),
  sail: 0.95,
  sailUp: 0.8,
  sailBack: 0.2,
};
const BRACED: Part = {
  waistX: -0.16,
  chestX: -0.34,
  headX: -0.5,
  ...armR([-0.55, 1.2, -0.7]),
  ...armL([-0.6, 1.25, -0.65]),
  ...legs([0.3, 1.15, 0.8, 0.4, 0.25], [-0.05, 1.3, 0.8, 0.4, 0.25]),
  sail: 1.1,
  sailUp: 0.8,
};
const OVER: Part = {
  waistX: 0.16,
  chestX: 0.2,
  headX: 0.3,
  ...armR([-2.9, 0.5, -0.3]),
  ...armL([-2.7, 0.6, -0.4]),
  ...legs([0.55, 0.5, 0.8, 0.2], [0.2, 0.7, 0.8, 0.24]),
  sail: 1.0,
  sailUp: 0.4,
  sailBack: 0.3,
};
const SPLAYED: Part = {
  waistX: -0.12,
  chestX: -0.25,
  headX: -0.45,
  ...armR([0.7, 1.05, -0.35]),
  ...armL([0.55, 1.2, -0.45]),
  ...legs([-0.28, 0.9, 0.8, 0.36, 0.2], [0.1, 1.2, 0.8, 0.42, 0.25]),
  sail: 0.9,
  sailUp: 0.5,
};

const DRAGGED: Part = {
  waistX: 0.5,
  chestX: 0.42,
  headX: 0.6,
  ...armR([-1.5, 0.35, -0.15]),
  ...armL([-1.35, 0.45, -0.2]),
  ...legs([1.0, 0.25, 0.9, 0.22], [0.8, 0.35, 0.9, 0.26]),
  sail: 0.6,
  sailUp: 0.3,
  sailBack: -0.6,
};

const DOUBLED: Part = {
  py: -3.2,
  pz: -2.4,
  waistX: 0.58,
  chestX: 0.64,
  headX: 0.45,
  ...armR([-1.45, 0.3, -0.25]),
  ...armL([-1.3, 0.4, -0.35]),
  ...legs([1.25, 1.35, 0.4, 0.2, 0.1], [0.8, 1.45, 0.75, 0.26, 0.12]),
  sail: 0.4,
  sailUp: 0.5,
  sailBack: -0.6,
};
const ARCHED: Part = {
  py: -2.6,
  pz: 2.4,
  waistX: -0.4,
  chestX: -0.52,
  headX: -0.7,
  ...armR([0.9, 0.5, -0.5]),
  ...armL([0.75, 0.9, -0.55]),
  ...legs([0.25, 1.4, 0.75, 0.22, 0.1], [-0.15, 1.3, 0.95, 0.28, 0.12]),
  sail: 0.6,
  sailUp: 0.2,
  sailBack: 0.5,
};
const CRUSHED: Part = {
  py: -3.4,
  waistX: 0.5,
  chestX: 0.58,
  headX: 0.6,
  ...armR([-0.2, 0.75, -0.6]),
  ...armL([-0.1, 0.85, -0.7]),
  ...legs([1.15, 1.7, 0.5, 0.42, 0.2], [0.95, 1.8, 0.8, 0.46, 0.2]),
  sail: 0.9,
  sailUp: 0.8,
};
const CAUGHT: Partial<Record<Fate, { bends: number; fore: Part; aft: Part }>> = {
  blown: { bends: 0.32, fore: DOUBLED, aft: ARCHED },
  flat: { bends: 0.42, fore: DOUBLED, aft: ARCHED },
  limp: { bends: 0.2, fore: CRUSHED, aft: CRUSHED },
  afloat: { bends: 0.32, fore: DOUBLED, aft: ARCHED },
  wheel: { bends: 0.32, fore: DOUBLED, aft: ARCHED },
  drill: { bends: 0.32, fore: DOUBLED, aft: ARCHED },
  dart: { bends: 0.42, fore: DOUBLED, aft: ARCHED },
  slump: { bends: 0.2, fore: CRUSHED, aft: CRUSHED },
  spike: { bends: 0.2, fore: CRUSHED, aft: CRUSHED },
};
const STANDS = 0.9;
const BEHIND = 0.25;

export const fateOf = (f: Fighter): Fate => {
  if (!helpless(f)) return LOOSE[f.fall];
  if (f.vy < -1.5 && f.vy < -1.2 * Math.hypot(f.vx, f.vz)) return "spike";
  return HELPLESS[f.fall];
};

export function airtime(f: Fighter, drop: number): number {
  let [y, v, n] = [drop, f.vy, 0];
  while (n < 240 && (y > 0 || v > 0)) {
    v = plunge(f, v, ++n);
    y += v;
  }
  return n;
}

const facing = ({ blow, from }: Ctx): 1 | -1 => (from.sunk || blow.ahead > BEHIND ? -1 : 1);

function whole(rate: number, air: number, first: number): number {
  const gap = first < -0.25 ? first + TAU : first;
  return gap + TAU * Math.max(0, Math.round((rate * air - gap) / TAU + 0.15));
}

function flail(p: Pose, n: number, k: number): void {
  const [a, b, c] = [Math.sin(n * 0.43), Math.sin(n * 0.37 + 1.3), Math.sin(n * 0.31 + 2.4)];
  add(
    p,
    {
      rx: 0.3 * a,
      rz: 0.2 * b,
      re: -0.25 * c,
      lx: 0.3 * c,
      lz: 0.2 * a,
      le: -0.25 * b,
      Lh: 0.2 * b,
      Lb: 0.25 * a,
      Rh: 0.2 * c,
      Rb: 0.25 * b,
      headX: 0.15 * b,
      headZ: 0.18 * a,
      chestY: 0.12 * c,
    },
    k,
  );
}

function spun(p: Pose, c: Ctx, n: number, near: number): void {
  const { from, blow, aloft: rest } = c;
  const dir = facing(c);
  const lie = wrap(LAID - dir * from.tumble);
  const heading = Math.atan2(blow.across, blow.ahead) + (dir > 0 ? Math.PI : 0);
  const faced = (by: number): number =>
    from.spin + wrap(heading - from.spin) * ease(n / by) * (1 - 0.5 * near);
  switch (from.fate) {
    case "wheel":
      p.tumble = dir * (LAID - whole(PACE.wheel, from.air, LAID - dir * from.tumble) * rest);
      p.spin = faced(10);
      p.cart = 0.1 * Math.sin(n * 0.2) * (1 - near);
      put(p, dir > 0 ? ARCH : OVER);
      break;
    case "disc":
      p.tumble = dir * (LAID - lie * (1 - ease(n / 11)) - 0.3 * (1 - near) * ease(n / 11));
      p.spin = from.spin + (Math.sign(blow.across) || 1) * PACE.disc * n;
      p.cart = 0.12 * Math.sin(n * 0.17) * (1 - near);
      put(p, dir > 0 ? SPLAYED : BRACED);
      break;
    case "spike":
      p.tumble = dir * mix(dir * from.tumble, LAID * 0.92, ease(n / 7));
      p.spin = from.spin;
      put(p, dir > 0 ? FOLDED : BOWED);
      break;
    case "dart": {
      const bent = ease(n / 5) * (1 - 0.75 * ease((n - 6) / 22));
      p.tumble = dir * mix(dir * from.tumble, LAID - 0.22 * (1 - near), ease(n / 8));
      p.spin = faced(5);
      put(p, dir > 0 ? SPLAYED : BRACED);
      put(p, dir > 0 ? DRAGGED : BOWED, bent);
      break;
    }
    case "slump": {
      const u = n / Math.max(1, n + c.air);
      p.tumble = dir * mix(dir * from.tumble, LAID, ease((u - 0.1) / 0.9) ** 1.5);
      p.spin = faced(14);
      put(p, blend(CRUSHED, dir > 0 ? SPLAYED : BOWED, ease((u - 0.35) / 0.65)), ease(n / 4));
      p.py *= 1 - near;
      break;
    }
    default: {
      const climb = clamp(Math.atan2(c.f.vy, c.speed), -0.7, 0.7) * (1 - near);
      const cone = 0.14 * (1 - near) * ease(n / 8);
      p.tumble =
        dir * (LAID - lie * (1 - ease(n / 9)) - climb * ease(n / 9) + cone * Math.sin(n * 0.31));
      p.spin = from.spin + wrap(heading - from.spin) * ease(n / 9) + cone * Math.cos(n * 0.31);
      const way = Math.sign(blow.across) || 1;
      p.screw = -way * whole(PACE.drill, from.air, -way * from.screw) * rest;
      put(p, WHEEL);
    }
  }
  flail(p, n, 0.8);
}

interface Toss {
  tumble: number;
  spin: number;
  part: Part;
  over?: boolean;
  wakes: number;
}

const JOLT = { to: 0.55, by: 4 };
const knocked = (start: number, to: number, n: number, by: number): number => {
  const bent = Math.max(start, JOLT.to);
  return n < JOLT.by
    ? mix(start, bent, Math.sin((n / JOLT.by) * (Math.PI / 2)))
    : mix(bent, to, ease((n - JOLT.by) / (by - JOLT.by)));
};

const tosses: Record<Loose, (n: number, start: number, dir: 1 | -1, c: Ctx) => Toss> = {
  blown: (n, start, dir, { blow }) => ({
    tumble: knocked(start, 1.08, n, 26),
    spin: -blow.across * 0.5 * ease(n / 34),
    part: dir > 0 ? FOLDED : BOWED,
    wakes: 5,
  }),
  flat: (n, start, dir) => ({
    tumble: mix(start, 1.42, ease(n / 9)),
    spin: 0,
    part: dir > 0 ? blend(DRAGGED, SPLAYED, ease((n - 8) / 20)) : BOWED,
    wakes: 5,
  }),
  limp: (n, start, _, { blow }) => ({
    tumble: mix(start, 0.55 + 0.06 * Math.sin(n * 0.12), ease(n / 18)),
    spin: -blow.across * 0.3 * ease(n / 30),
    part: over(CRUSHED, 0.8),
    wakes: 6,
  }),
  afloat: (n, start, dir, { blow }) => ({
    tumble: knocked(start, 1.42 + 0.08 * Math.sin(n * 0.09), n, 22),
    spin: (blow.across > 0 ? -1 : 1) * 0.95 * ease(n / 28),
    part: dir > 0 ? DANGLED : FOLDED,
    wakes: 6,
  }),
  over: (n, start, dir, { from }) => {
    const past = (at: number): number => Math.max(start, at);
    const keys = [
      [0, start, 0],
      [7, past(0.9), 0.3],
      [30, past(Math.PI - 0.12), 1],
      [56, past(Math.PI + 0.35), 1],
      [80, past(4.2), 0.5],
    ] as const;
    return {
      tumble: sample(keys, 1, n),
      spin: 0,
      part: blend(dir > 0 ? BOWED : FOLDED, INVERTED, sample(keys, 2, n)),
      over: from.air > TIPS_OVER,
      wakes: 12,
    };
  },
};

function blown(p: Pose, c: Ctx, fate: Loose, n: number, near: number): void {
  const { from, blow, awake } = c;
  const dir = facing(c);
  const first = dir * from.tumble;
  const {
    tumble,
    spin,
    part,
    over: turns,
    wakes,
  } = tosses[fate](n, first < -1.6 ? first + TAU : first, dir, c);
  const wake = ease(awake / wakes);
  const gather = ease(1 - rouseIn(c.f) / 9) * (1 - wake);
  const righted = mix(LAID, 0.35, ease((c.air - 3) / 22));
  const [lies, stands] = turns ? [TAU - LAID, TAU - righted] : [LAID, righted];
  p.tumble = dir * mix(mix(tumble, lies, near), stands, wake);
  p.spin = from.spin + spin * (fate === "blown" ? 1 - wake : 1);
  p.cart =
    fate === "over"
      ? 0
      : -blow.across * 0.45 * Math.sin(Math.min(1, n / 34) * Math.PI) * (1 - wake);
  const open = blend(
    dir > 0 ? OPEN : BRACED,
    dir > 0 ? BOWED : FOLDED,
    0.16 * Math.sin(Math.min(1, awake / 10) * Math.PI),
  );
  put(p, blend(blend(part, TUCK, gather), open, wake));
  const swept = 0.55 * Math.sin(Math.min(1, n / 16) * Math.PI);
  add(
    p,
    {
      chestZ: -0.3 * blow.across,
      waistZ: -0.2 * blow.across,
      chestY: -0.3 * blow.across,
      rz: swept,
      lz: swept,
    },
    (1 - wake) * (1 - 0.7 * gather),
  );
  flail(p, n, 0.4 * (1 - wake) * (1 - gather));
  add(
    p,
    {
      roll: 0.07 * Math.sin(awake * 0.21),
      chestX: 0.04 * Math.sin(awake * 0.33),
      Lh: 0.08 * Math.sin(awake * 0.25),
      Rh: 0.08 * Math.sin(awake * 0.25 + 2),
    },
    wake,
  );
  p.heat = awake ? Math.max(0.42 + 0.16 * Math.sin(awake * 0.9), 1.1 - awake / 16) : 0;
}

const nearest = (now: number, to: number): number => now + wrap(to - now);

function snagged(p: Pose, c: Ctx): void {
  const { from, snag, hung, blow } = c;
  const caught = CAUGHT[from.fate];
  if (!caught || !snag) return;
  const behind = blow.ahead > BEHIND && caught.aft !== caught.fore;
  const stands = Math.abs(hung.tumble) < STANDS;
  const bends = behind ? caught.bends : -caught.bends;
  put(
    p,
    {
      tumble: nearest(p.tumble, stands ? bends : hung.tumble),
      spin: nearest(p.spin, hung.spin),
      screw: nearest(p.screw, hung.screw),
      cart: 0,
      ...(behind ? caught.aft : caught.fore),
      chestY: -0.35 * blow.across,
      chestZ: -0.3 * blow.across,
      waistZ: -0.2 * blow.across,
    },
    snag,
  );
}

export function fling(p: Pose, c: Ctx): Plan {
  const n = Math.max(0, c.stateFrame - c.from.at);
  const near = ease(1 - c.air / 13);
  const { fate } = c.from;
  const loose = isLoose(fate);
  put(p, { pitch: 0, roll: 0, yaw: 0, py: 0, heat: 0 });
  if (loose) blown(p, c, fate, n, near);
  else spun(p, c, n, near);
  snagged(p, c);
  p.sink = near;
  const k = loose ? ease(c.awake / 5) : 0;
  return {
    foot: "free",
    stiff: k > 0 ? 36 : n < 6 ? 34 : 20,
    arms: k > 0 ? 30 : n < 6 ? 24 : 13,
    pace: 8,
    slack: 9,
    look: 0.7 * k,
    limp: 1 - 0.85 * k,
  };
}
