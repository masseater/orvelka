import { TAU } from "#/math.ts";
import { UKEMI, type Fighter } from "#/sim/index.ts";
import { SYSTEM } from "#/tuning/index.ts";
import { ease, mix, play, type Key } from "./keyframes.ts";
import type { Side } from "./leg.ts";
import { armL, armR, feet, legs, type Part, type Pose } from "./pose.ts";
import { add, drift, over, put, skid, type Ctx, type Palm, type Plan, type Way } from "./posing.ts";

const { popUp } = SYSTEM.react;

const LYING: Part = {
  pitch: 0,
  roll: 0,
  yaw: 0,
  py: 0,
  waistX: 0.02,
  chestX: 0.06,
  headX: -0.12,
  headY: 0.35,
  headZ: 0.1,
  ...armR([-0.25, 0.95, -0.45]),
  ...armL([-0.15, 1.15, -0.35]),
  ...legs([0.35, 0.55, 0.45, 0.24, 0.2], [0.06, 0.16, 0.5, 0.2, 0.25]),
  sail: 0.9,
  sailUp: 0.2,
};
const FACE: Part = {
  pitch: 0,
  roll: 0,
  yaw: 0,
  py: 0,
  waistX: -0.04,
  chestX: -0.06,
  headX: -0.4,
  headY: 0.7,
  ...armR([-1.7, 1.0, -0.7]),
  ...armL([-0.4, 0.9, -0.5]),
  ...legs([-0.02, 0.1, 1.1, 0.18, 0.2], [0.25, 0.6, 1.0, 0.26, 0.25]),
  sail: 0.35,
  sailBack: 0.2,
};
export const TUCK: Part = {
  waistX: 0.54,
  chestX: 0.42,
  headX: 0.3,
  ...legs([1.58, 2.0, 0.6, 0.14], [1.34, 1.95, 0.6, 0.16]),
  ...armR([-0.5, 0.25, -1.7]),
  ...armL([-0.5, 0.25, -1.7]),
  sail: 0.1,
  sailBack: 0.4,
};
export const OPEN: Part = {
  pitch: -0.04,
  waistX: -0.14,
  chestX: -0.3,
  headX: 0.26,
  ...legs([0.66, 1.0, 0.7, 0.36, 0.3], [-0.14, 0.75, 0.85, 0.38, 0.2]),
  ...armR([0.35, 1.2, -0.55]),
  ...armL([0.35, 1.25, -0.5]),
  sail: 1.1,
  sailUp: 0.9,
  sailBack: -0.2,
};
export const WHEEL: Part = {
  pitch: 0,
  waistX: 0.02,
  chestX: -0.06,
  headX: 0.1,
  ...legs([0.16, 0.3, 0.95, 0.56, 0.1], [-0.06, 0.45, 0.95, 0.52, 0.1]),
  ...armR([-0.1, 1.75, -0.3]),
  ...armL([-0.1, 1.8, -0.25]),
  sail: 0.95,
  sailUp: 0.35,
  sailBack: 0.3,
};
export const ARCH: Part = {
  pitch: 0,
  waistX: -0.2,
  chestX: -0.36,
  headX: -0.3,
  ...legs([-0.1, 0.4, 1.0, 0.08], [0.08, 0.6, 1.0, 0.1]),
  ...armR([-2.3, 0.55, -0.45]),
  ...armL([-2.5, 0.55, -0.35]),
  sail: 1.0,
  sailUp: 0.4,
  sailBack: 0.3,
};
const DIVE: Part = {
  pitch: 0.72,
  waistX: 0.05,
  chestX: -0.14,
  headX: -0.5,
  ...legs([-0.36, 0.3, 1.0, 0.12], [0.6, 1.5, 0.6, 0.12]),
  ...armR([0.45, 0.6, -0.7]),
  ...armL([-1.0, 0.5, -0.5]),
  sail: 0.5,
  sailBack: 0.5,
};

const still = (w: Way): boolean => w.x === 0 && w.z === 0;
const REACH = { out: 1.3, fore: 2.4 } as const;

function hands({ bare, way }: Ctx, k: number): Partial<Record<Side, Palm>> {
  const trail: Side = way.x > 0.1 ? "R" : "L";
  const lead: Side = trail === "L" ? "R" : "L";
  const side = bare[trail] ? trail : bare[lead] && Math.abs(way.x) < 0.5 ? lead : null;
  return side
    ? { [side]: { k, out: REACH.out, fore: still(way) ? REACH.fore * 0.8 : -way.z * REACH.fore } }
    : {};
}

const crouched = (c: Ctx): Part =>
  c.f.ukemi === UKEMI.kneel
    ? { ...c.s.poses.kneel, py: (c.s.poses.kneel.py ?? -4) - 0.4 * c.size }
    : skid(c.way, 1, c.size);

const flip = (p: Pose, c: Ctx): Plan => {
  const { stateFrame, way } = c;
  const from = c.from.tumble;
  const lying = from < 0 ? -1 : 1;
  const spot = still(way);
  const wheel = Math.abs(way.x) > 0.8;
  const full = spot || (!wheel && way.z * lying < 0);
  p.tumble = mix(from, full ? lying * TAU : 0, ease(stateFrame / (full ? 17 : 11)));
  p.spin = c.from.spin * (1 - ease(stateFrame / 13));
  p.sink = 1 - ease(stateFrame / 10);
  if (wheel) p.cart = -Math.sign(way.x) * TAU * ease((stateFrame - 1) / 20);
  const { rise } = c.s.poses;
  if (spot)
    play(
      p,
      [
        [0, TUCK],
        [8, TUCK],
        [13.5, over(OPEN, 1.08)],
        [18, OPEN],
        [24, rise],
      ],
      stateFrame,
    );
  else {
    const reach = wheel ? WHEEL : way.z < 0 ? ARCH : DIVE;
    const at = full ? 11 : 8;
    play(
      p,
      [
        [0, TUCK],
        [at - 5, TUCK],
        [at, over(reach, 1.06)],
        [17, reach],
        [24, rise],
      ],
      stateFrame,
    );
    drift(p, way.x, way.z, 0.85 * ease((stateFrame - 14) / 6));
  }
  p.heat = stateFrame > 3 ? 1 : 0.4;
  return {
    foot: "free",
    stiff: 30,
    arms: 24,
    pace: 8,
    slack: 9,
    look: ease((stateFrame - 11) / 6),
    limp: 0,
  };
};

const catches = (p: Pose, c: Ctx): Plan => {
  const { stateFrame } = c;
  const low = crouched(c);
  p.tumble = c.from.tumble * (1 - ease(stateFrame / 9));
  p.spin = c.from.spin * (1 - ease(stateFrame / 9));
  p.sink = 1 - ease(stateFrame / 7);
  play(
    p,
    [
      [0, TUCK],
      [2.5, { ...TUCK, py: low.py! * 0.5 }],
      [8, over(low, 1.05)],
      [13, low],
      [24, over(low, 0.92, c.s.poses.stand)],
    ],
    stateFrame,
  );
  p.heat = stateFrame < 9 ? 1 : 0.15;
  return {
    foot: stateFrame < 5 ? "free" : "ride",
    stiff: 32,
    arms: 24,
    pace: 10,
    slack: 6,
    look: ease((stateFrame - 6) / 6),
    limp: 0,
    palm: hands(c, ease((stateFrame - 4) / 5)),
  };
};

export const recover = (p: Pose, c: Ctx): Plan =>
  c.f.ukemi >= UKEMI.slide ? catches(p, c) : flip(p, c);

export const settled = (p: Pose, c: Ctx): Plan => {
  const { stand } = c.s.poses;
  const low = crouched(c);
  const u = c.stateFrame / Math.max(8, c.f.stateLength);
  play(
    p,
    [
      [0, over(low, 0.92, stand)],
      [0.3, over(low, 0.8, stand)],
      [0.62, { ...over(low, 0.4, stand), headX: -0.3 }],
      [1, stand],
    ],
    u,
  );
  return {
    foot: c.speed > 0.42 ? "ride" : "plant",
    stiff: 22,
    arms: 15,
    pace: 11,
    slack: u < 0.6 ? 5 : 1.4,
    look: 0.9,
    limp: 0,
    palm: hands(c, 1 - ease(c.stateFrame / 6)),
  };
};

const HOPS: Partial<Record<Fighter["reaction"], number>> = {
  hardStun: 0,
  spin: 0.16,
  forced: 0.16,
  dust: 0.26,
  slam: 0.42,
};
const arch = (u: number, high: number): number => (u > 0 && u < 1 ? 4 * high * u * (1 - u) : 0);
function hopped(n: number, high: number): number {
  const long = 22 * Math.sqrt(high);
  return long && arch(n / long, high) + arch((n / long - 1) / 0.45, high * 0.2);
}

export const flat = (p: Pose, c: Ctx): Plan => {
  const { stateFrame } = c;
  const face = c.from.tumble < 0 ? -1 : 1;
  const hop = hopped(stateFrame, HOPS[c.f.reaction] ?? 0.07);
  put(p, face > 0 ? LYING : FACE);
  p.tumble = face * (1.54 - 0.8 * hop);
  p.spin = c.from.spin;
  p.sink = 1 - hop;
  if (face > 0) p.yaw = c.s.cant ?? 0;
  if (c.s.dome && face > 0) {
    const calm = 0.35 + 0.65 * Math.exp(-stateFrame / 50);
    const row = Math.sin(stateFrame * 0.19) * calm;
    p.yaw = 0.2 * Math.sin(stateFrame * 0.095) * calm;
    put(p, {
      waistX: 0.2,
      chestX: 0.24,
      headX: 0.3,
      headY: 0,
      ...armR([-1.15 + 0.4 * row, 0.75, -0.75]),
      ...armL([-1.15 - 0.4 * row, 0.75, -0.75]),
      ...legs([0.75 + 0.32 * row, 1.05, 0.2, 0.3], [0.75 - 0.32 * row, 1.05, 0.2, 0.3]),
    });
  }
  add(
    p,
    {
      waistX: 0.16,
      chestX: 0.24,
      headX: 0.35,
      Lh: 0.3,
      Rh: 0.24,
      Lb: 0.25,
      Rb: 0.2,
      rx: -0.4,
      lx: -0.45,
      rz: -0.12,
      lz: -0.14,
    },
    Math.min(1.1, 5 * hop) * face,
  );
  if (face < 0) add(p, { rz: 0.6, lz: 0.6 }, Math.sin(Math.min(1, stateFrame / 20) * Math.PI));
  if (face < 0 && c.s.twin) add(p, { rz: 0.3, lz: 0.45, lx: -0.7, le: 0.2 });
  return {
    foot: "free",
    stiff: 26,
    arms: 16,
    pace: 8,
    slack: 9,
    look: 0,
    limp: 0.7 * Math.exp(-stateFrame / 14),
  };
};

export const crumple = (p: Pose, { size }: Ctx, u: number): void => {
  const dangling: Part = {
    ...armR([-0.05, 0.42, -0.35]),
    ...armL([0.05, 0.4, -0.45]),
    sail: 0,
    sailUp: -0.5,
    sailBack: 0.2,
  };
  play(
    p,
    [
      [0, {}],
      [0.18, { py: -1.2 * size, pitch: 0.05, waistX: 0.2, chestX: 0.32, headX: 0.6, ...dangling }],
      [
        0.46,
        {
          tumble: -0.06,
          sink: 0,
          py: -4.4 * size,
          pitch: 0,
          waistX: 0.16,
          chestX: 0.3,
          headX: 0.66,
          chestY: 0,
          ...dangling,
          ...feet(1.3, -2.1, 1.2, -2.6, 0.4, 0.45, 1.1, 1.1),
          ...legs([0.1, 1.75, 0.9, 0.2], [0, 1.7, 0.9, 0.2]),
        },
      ],
      [
        0.74,
        {
          tumble: -0.72,
          sink: 0.46,
          py: -2 * size,
          waistX: 0.1,
          chestX: 0.16,
          headX: 0.35,
          headY: 0.3,
          ...legs([0.22, 1.5, 1.0, 0.2], [0.3, 1.35, 1.0, 0.24]),
          ...armR([-0.9, 0.7, -0.6]),
          ...armL([-0.3, 0.8, -0.5]),
        },
      ],
      [1, { ...FACE, tumble: -1.5, sink: 1, py: 0 }],
    ],
    u,
  );
};

const spring = (p: Pose, c: Ctx): Plan => {
  const { way, stateFrame } = c;
  const { rise } = c.s.poses;
  const lying = c.from.tumble < 0 ? -1 : 1;
  const over = lying > 0 && way.z < -0.5;
  const go = popUp.from;
  const [ahead, wide] = [Math.max(0, way.z), Math.abs(way.x)];
  const land: Part = { ...rise, tumble: over ? TAU : 0, sink: 0, py: 0 };
  const kick: Key[] =
    lying > 0
      ? [
          [0, { ...LYING, tumble: 1.54, sink: 1 }],
          [
            8,
            {
              tumble: 2.1,
              sink: 0.98,
              waistX: 0.5,
              chestX: 0.34,
              headX: 0.3,
              pitch: 0,
              ...legs([1.7, 1.9, 0.3, 0.14], [1.58, 1.8, 0.3, 0.16]),
              ...armR([-2.6, 0.4, -1.4]),
              ...armL([-2.6, 0.4, -1.4]),
            },
          ],
          over
            ? [
                go,
                {
                  tumble: 3.1,
                  sink: 0.8,
                  waistX: 0.2,
                  chestX: 0.1,
                  headX: -0.2,
                  ...legs([0.9, 1.0, 0.7, 0.14], [0.6, 0.9, 0.7, 0.16]),
                  ...armR([-2.9, 0.4, -0.3]),
                  ...armL([-2.9, 0.4, -0.3]),
                },
              ]
            : [
                go,
                {
                  tumble: 1.0,
                  sink: 0.72,
                  waistX: -0.2,
                  chestX: -0.35,
                  headX: 0.2,
                  ...legs([0.5, 0.35, 0.8, 0.14], [0.4, 0.3, 0.8, 0.16]),
                  ...armR([-2.8, 0.5, -0.2]),
                  ...armL([-2.8, 0.5, -0.2]),
                },
              ],
          over
            ? [24, { ...ARCH, tumble: 5.3, sink: 0.1, py: 0 }]
            : [
                22,
                {
                  tumble: 0.1,
                  sink: 0.1,
                  py: -0.6,
                  waistX: 0.24,
                  chestX: 0.3,
                  headX: -0.4,
                  ...legs([1.1, 1.7, 0.2, 0.18], [0.7, 1.5, 0.3, 0.2]),
                  ...armR([0.4, 0.8, -0.8]),
                  ...armL([0.4, 0.8, -0.8]),
                },
              ],
          [popUp.frames, land],
        ]
      : [
          [0, { ...FACE, tumble: -1.54, sink: 1 }],
          [
            8,
            {
              tumble: -1.2,
              sink: 0.82,
              waistX: 0.1,
              chestX: 0,
              headX: -0.5,
              headY: 0,
              ...legs([1.0, 1.9, 0.6, 0.2], [0.8, 1.8, 0.7, 0.2]),
              ...armR([-1.2, 0.5, -1.2]),
              ...armL([-1.2, 0.5, -1.2]),
            },
          ],
          [
            go,
            {
              tumble: -0.7,
              sink: 0.4,
              waistX: 0.3,
              chestX: 0.2,
              headX: -0.5,
              ...legs([1.3, 2.0, 0.3, 0.2], [1.1, 1.9, 0.4, 0.2]),
              ...armR([-0.6, 0.5, -0.3]),
              ...armL([-0.6, 0.5, -0.3]),
            },
          ],
          [
            22,
            {
              tumble: -0.1,
              sink: 0,
              py: 0,
              waistX: -0.05,
              chestX: -0.2,
              headX: 0.1,
              ...legs([0.2, 0.4, 0.9, 0.16], [-0.1, 0.4, 0.9, 0.18]),
              ...armR([0.5, 0.9, -0.5]),
              ...armL([0.5, 0.9, -0.5]),
            },
          ],
          [popUp.frames, land],
        ];
  play(p, kick, stateFrame);
  p.spin = c.from.spin * (1 - ease(stateFrame / (go + 1)));
  const lean = ease((stateFrame - go) / 6) * (1 - ease((stateFrame - 25) / 8) * 0.6);
  if (over) add(p, { roll: -way.x * 0.4 }, lean);
  else drift(p, way.x, way.z, 0.8 * lean * Math.min(1, ahead + wide + 0.6));
  p.heat = stateFrame > go - 3 ? 1 : 0.4;
  return {
    foot: "free",
    stiff: 26,
    arms: 20,
    pace: 8,
    slack: 9,
    look: ease((stateFrame - 21) / 6),
    limp: 0,
  };
};

export const rise = (p: Pose, c: Ctx): Plan => {
  if (c.f.rainbow === 1) return spring(p, c);
  const s = c.s.poses;
  const u = c.stateFrame / Math.max(20, c.f.stateLength);
  const face = c.from.tumble < 0 ? -1 : 1;
  p.spin = c.from.spin * (1 - ease(u / 0.7));
  const squat: Part = {
    tumble: 0.05 * face,
    sink: 0,
    py: -4.0,
    pitch: 0.2,
    waistX: 0.34,
    chestX: 0.42,
    headX: -0.6,
    chestY: 0.1,
    ...feet(1.0, 1.7, 1.1, -1.7, 0.2, 0.45, 0.6),
    ...legs([1.4, 2.0, 0.2, 0.18], [0.7, 1.9, 0.5, 0.2]),
    ...armR([0.1, 0.55, -0.7]),
    ...armL([-0.55, 0.45, -0.6]),
  };
  const up: Key[] =
    face > 0
      ? [
          [0, { ...LYING, tumble: 1.54, sink: 1 }],
          [
            0.2,
            {
              tumble: 1.62,
              sink: 0.99,
              waistX: 0.34,
              chestX: 0.36,
              headX: 0.2,
              headY: 0,
              headZ: 0,
              ...legs([1.55, 1.85, 0.3, 0.16], [1.2, 1.8, 0.3, 0.18]),
              ...armR([-0.2, 0.7, -0.9]),
              ...armL([-0.3, 0.75, -0.9]),
            },
          ],
          [
            0.42,
            {
              tumble: 0.75,
              sink: 0.72,
              waistX: 0.5,
              chestX: 0.5,
              headX: -0.1,
              ...legs([1.6, 2.0, 0.1, 0.2], [1.25, 2.0, 0.2, 0.22]),
              ...armR([0.75, 0.45, -0.25]),
              ...armL([0.55, 0.5, -0.35]),
            },
          ],
          [0.6, squat],
          [1, { ...s.stand, tumble: 0, sink: 0 }],
        ]
      : [
          [0, { ...FACE, tumble: -1.54, sink: 1 }],
          [
            0.24,
            {
              tumble: -1.34,
              sink: 0.86,
              waistX: -0.2,
              chestX: -0.3,
              headX: -0.5,
              headY: 0,
              ...legs([0.1, 0.4, 0.7, 0.16], [0.5, 0.9, 0.6, 0.2]),
              ...armR([-1.25, 0.5, -0.7]),
              ...armL([-1.25, 0.5, -0.7]),
            },
          ],
          [
            0.44,
            {
              tumble: -0.7,
              sink: 0.42,
              waistX: 0.1,
              chestX: 0.1,
              headX: -0.6,
              ...legs([1.3, 2.0, 0.2, 0.2], [0.2, 1.6, 0.9, 0.2]),
              ...armR([-0.9, 0.5, -0.3]),
              ...armL([-0.8, 0.5, -0.5]),
            },
          ],
          [0.62, squat],
          [1, { ...s.stand, tumble: 0, sink: 0 }],
        ];
  play(p, up, u);
  p.heat = u > 0.35 && u < 0.7 ? 0.8 : 0.2;
  return {
    foot: u > 0.54 && c.f.grounded ? "plant" : "free",
    stiff: 24,
    arms: 16,
    pace: 9,
    slack: 1.6,
    look: ease((u - 0.5) / 0.3),
    limp: 0.4 * (1 - ease(u / 0.3)),
  };
};
