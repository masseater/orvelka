import type { Paint } from "#/mech/index.ts";
import type { V2, V3 } from "#/vec.ts";
import type { Blueprint } from "./blueprint.ts";
import {
  add,
  around,
  ball,
  box,
  cut,
  cyl,
  extrude,
  frameOf,
  groove,
  half,
  lathe,
  limb,
  meet,
  move,
  paint,
  poly,
  pose,
  prism,
  rect,
  ring,
  scale,
  tint,
  tube,
  type Shape,
  type Solid,
} from "./sdf.ts";

export const M = {
  main: 0,
  second: 1,
  accent: 2,
  frame: 3,
  steel: 4,
  rubber: 5,
  eye: 6,
  heat: 7,
  trim: 8,
  dark: 9,
  glass: 10,
  gun: 11,
  inner: 12,
  lamp: 13,
  extra: 14,
  more: 15,
  deck: 16,
  wood: 17,
  cloth: 18,
  rope: 19,
  iron: 20,
  copper: 21,
  port: 22,
  star: 23,
  white: 24,
  red: 25,
} as const;

export const KIND = { prism: 9 } as const;

const COAL: Paint = { color: 0x24262b, rough: 0.55, metal: 0.1 };
const IRON: Paint = { color: 0x4b4e56, rough: 0.35, metal: 0.9 };
export const HARD: Record<number, Paint> = {
  [M.frame]: { color: 0x30333a, rough: 0.5, metal: 0.5 },
  [M.steel]: { color: 0x9c9fa4, rough: 0.3, metal: 1 },
  [M.rubber]: { color: 0x1a1b1f, rough: 0.8, metal: 0 },
  [M.heat]: { color: 0x2a2320, rough: 0.6, metal: 0.4, glow: 2 },
  [M.trim]: IRON,
  [M.dark]: { color: 0x131418, rough: 0.7, metal: 0.1 },
  [M.glass]: { color: 0x12161a, rough: 0.12, metal: 0 },
  [M.gun]: { color: 0x383b43, rough: 0.4, metal: 0.6 },
  [M.inner]: COAL,
  [M.lamp]: { color: 0xfff1cf, rough: 0.2, metal: 0, glow: 1 },
  [M.deck]: COAL,
  [M.wood]: COAL,
  [M.cloth]: { color: 0x2a2d34, rough: 0.7, metal: 0 },
  [M.rope]: { color: 0x2b2d33, rough: 0.8, metal: 0 },
  [M.iron]: { color: 0x474a52, rough: 0.5, metal: 0.4 },
  [M.copper]: IRON,
  [M.port]: { color: 0xff3a24, rough: 0.2, metal: 0, glow: 1 },
  [M.star]: { color: 0x2fe08a, rough: 0.2, metal: 0, glow: 1 },
  [M.white]: { color: 0xd6d8da, rough: 0.5, metal: 0 },
  [M.red]: { color: 0xc4281f, rough: 0.45, metal: 0 },
};

export const aim = (s: Solid, n: V3, at: V3, up?: V3, turnBy = 0): Solid => {
  const f = frameOf(n, up, turnBy);
  return pose(s, f.right, f.n, [-f.up[0], -f.up[1], -f.up[2]], at);
};

const hex = (r: number): Shape =>
  poly(
    [0, 1, 2, 3, 4, 5].map(
      (i) => [Math.cos((i * Math.PI) / 3) * r, Math.sin((i * Math.PI) / 3) * r] as V2,
    ),
  );

export interface BellOptions {
  mat?: number;
  lip?: number;
  hoops?: number;
  petals?: number;
}
export function bell(r: number, l: number, o: BellOptions = {}): Solid {
  const mat = o.mat ?? M.frame;
  const t = 0.05 + r * 0.06;
  const skin = lathe(
    poly([
      [0, r * 0.35],
      [r * 0.4, r * 0.35],
      [r * 0.46, 0],
      [r * 0.52, -l * 0.08],
      [r * 0.84, -l * 0.5, 0, r * 0.05],
      [r, -l + 0.02],
      [r - 0.03, -l],
      [0, -l],
    ]),
    "y",
  );
  const hollow = lathe(
    poly([
      [0, -l * 0.08],
      [r * 0.3, -l * 0.08],
      [r * 0.36, -l * 0.16],
      [r * 0.72, -l * 0.52, 0, r * 0.04],
      [r - t, -l],
      [r - t * 0.6, -l - 0.2],
      [0, -l - 0.2],
    ]),
    "y",
  );
  const outer = cut(skin, hollow);
  let s: Solid =
    (o.petals ?? 10)
      ? cut(
          groove(
            skin,
            around(move(box(0.001, l * 0.36, r), 0, -l * 0.66, r), "y", o.petals ?? 10),
            { w: 0.05, deep: 0.03 },
          ),
          hollow,
        )
      : outer;
  const hoops = Array.from({ length: o.hoops ?? 2 }, (_, i) => {
    const k = 0.26 + i * 0.34;
    return move(ring(r * (0.6 + k * 0.42), 0.035 + r * 0.03, "y"), 0, -l * k, 0);
  });
  s = paint(s, mat);
  s = tint(
    s,
    lathe(
      poly([
        [0, 0],
        [r * 0.34, -l * 0.04],
        [r * 0.4, -l * 0.16],
        [r * 0.755, -l * 0.52],
        [r * 0.79, -l * 0.6],
        [0, -l * 0.6],
      ]),
      "y",
    ),
    M.heat,
  );
  s = add(
    s,
    paint(add(...hoops), M.steel),
    o.lip === undefined ? null : paint(meet(outer, half(0, 1, 0, -l + 0.12 + r * 0.1)), o.lip),
  );
  return s;
}

export function hub(
  r: number,
  w: number,
  o: { mat?: number; cap?: number; n?: number; both?: boolean } = {},
): Solid {
  const drum = cyl(r, -w / 2, w / 2, "x", 0.05);
  const face = (side: number): Solid => {
    const x = (side * w) / 2;
    return add(
      paint(cyl(r * 0.6, x - side * 0.1, x + side * 0.05, "x", 0.03), o.cap ?? M.steel),
      paint(
        cut(
          cyl(r * 0.3, x, x + side * 0.1, "x", 0.03),
          extrude(hex(r * 0.16), "x", x + side * 0.04, x + side * 0.2),
        ),
        o.cap ?? M.steel,
      ),
      paint(
        around(
          move(
            cyl(
              0.045 + r * 0.03,
              Math.min(x - side * 0.1, x + side * 0.015),
              Math.max(x - side * 0.1, x + side * 0.015),
              "x",
              0.01,
            ),
            0,
            r * 0.82,
            0,
          ),
          "x",
          o.n ?? 8,
        ),
        M.steel,
      ),
    );
  };
  const body = cut(
    drum,
    [1, -1].map((s) =>
      cut(cyl(r * 0.92, (s * w) / 2 - s * 0.05, (s * w) / 2 + s, "x"), cyl(r * 0.64, -9, 9, "x")),
    ),
  );
  return add(paint(body, o.mat ?? M.frame), face(1), o.both === false ? null : face(-1));
}

export function piston(
  a: V3,
  b: V3,
  r: number,
  o: { k?: number; sleeve?: number; rod?: number } = {},
): Solid {
  const d: V3 = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
  const l = Math.hypot(...d);
  const k = (o.k ?? 0.56) * l;
  const s = add(
    paint(
      add(
        cyl(r, 0, k, "y", 0.02),
        cyl(r * 1.2, k - r * 0.9, k, "y", 0.025),
        cyl(r * 1.12, 0.06, 0.06 + r * 0.5, "y", 0.02),
      ),
      o.sleeve ?? M.frame,
    ),
    paint(cyl(r * 0.58, k - 0.05, l, "y"), o.rod ?? M.steel),
    paint(
      add(
        cyl(r * 1.05, -r * 0.9, r * 0.9, "z", 0.02),
        move(cyl(r * 1.05, -r * 0.9, r * 0.9, "z", 0.02), 0, l, 0),
      ),
      M.frame,
    ),
  );
  return aim(s, d, a);
}

export function hose(
  points: readonly V3[],
  r: number,
  o: { mat?: number; pitch?: number; ends?: number } = {},
): Solid {
  const p = points;
  const a = p[0]!,
    b = p[1]!,
    c = p.at(-2)!,
    d = p.at(-1)!;
  const cuff = (at: V3, to: V3): Solid =>
    aim(
      cyl(r * 1.32, -0.06, r * 1.7, "y", 0.03),
      [to[0] - at[0], to[1] - at[1], to[2] - at[2]],
      at,
    );
  return add(
    paint(tube(p, r, { pitch: o.pitch ?? r * 0.85, amp: r * 0.12 }), o.mat ?? M.rubber),
    paint(add(cuff(a, b), cuff(d, c)), o.ends ?? M.steel),
  );
}

export interface HandOptions {
  k?: number;
  back?: number;
  mat?: number;
  pad?: number;
  knuckle?: number;
  claw?: boolean;
  only?: "L" | "R";
}

export function hand(b: Blueprint, o: HandOptions = {}): void {
  const k = o.k ?? 1;
  const only = o.only ?? "";
  const mat = o.mat ?? M.frame,
    back = o.back ?? M.main,
    pad = o.pad ?? M.rubber,
    knuckle = o.knuckle ?? M.steel;
  const z = (i: number): number => 0.39 - i * 0.26;
  const big = (s: Solid): Solid => scaleBy(s, k);
  const palm = limb(
    [
      { y: -0.96, w: 0.23, f: 0.52, b: -0.52, c: 0.07 },
      { y: -0.62, w: 0.27, f: 0.54, b: -0.54, c: 0.1 },
      { y: -0.14, w: 0.27, f: 0.42, b: -0.42, c: 0.12 },
      { y: 0.02, w: 0.24, f: 0.34, b: -0.34, c: 0.1 },
    ],
    { cap: 0.04 },
  );
  const grip = tint(
    paint(cut(palm, move(cyl(0.34, -1, 1, "z"), -0.52, -0.62, 0)), mat),
    half(1, 0, 0, -0.2),
    pad,
  );
  const shield = views2(
    poly([
      [-0.44, -0.12, -0.06],
      [0.44, -0.12, -0.06],
      [0.52, -0.6, 0.05],
      [0.4, -0.88, 0.05],
      [-0.4, -0.88, 0.05],
      [-0.52, -0.6, 0.05],
    ]),
    0.2,
    0.42,
  );
  const plateBack = groove(
    shield,
    prism(
      poly([
        [-0.24, -0.24],
        [0.24, -0.24],
        [0.28, -0.62],
        [0, -0.78],
        [-0.28, -0.62],
      ]),
      "x",
    ),
    { w: 0.045, deep: 0.03 },
  );
  b.frame(
    `wrist${only}`,
    big(
      add(
        grip,
        paint(plateBack, back),
        paint(add(cyl(0.3, -0.06, 0.22, "y", 0.04), cyl(0.36, 0.02, 0.1, "y", 0.02)), M.steel),
        ...[0, 1, 2, 3].map((i) =>
          paint(move(cyl(0.145, -0.115, 0.115, "z", 0.03), 0.0, -0.92, z(i)), knuckle),
        ),
        thumb(mat, pad, back),
      ),
    ),
    { h: 0.02 * k, name: "palm" },
  );
  b.frame(
    `fingers${only}`,
    big(
      add(
        ...[0, 1, 2, 3].map((i) =>
          move(phalanx(0.7 * [0.96, 1, 1, 0.9][i]!, mat, pad, back), 0.06, 0, z(i)),
        ),
      ),
    ),
    { h: 0.018 * k, name: "fingers" },
  );
  b.frame(
    `tips${only}`,
    big(
      add(
        ...[0, 1, 2, 3].map((i) =>
          move(
            tip(0.6 * [0.96, 1.04, 1, 0.86][i]!, mat, pad, knuckle, o.claw ?? false),
            0.06,
            0,
            z(i),
          ),
        ),
      ),
    ),
    { h: 0.018 * k, name: "tips" },
  );
}

const scaleBy = (s: Solid, k: number): Solid => (k === 1 ? s : scale(s, k));

const views2 = (side: Shape, x0: number, x1: number): Solid => extrude(side, "x", x0, x1, 0.06);

const phalanx = (l: number, mat: number, pad: number, back: number): Solid => {
  const body = extrude(
    poly([
      [-0.1, 0.02],
      [0.1, 0.02],
      [0.135, -0.14],
      [0.125, -l + 0.14],
      [0.08, -l + 0.02],
      [-0.08, -l + 0.02],
      [-0.12, -l + 0.12],
      [-0.13, -0.16],
    ]),
    "z",
    -0.108,
    0.108,
    0.035,
  );
  const shell = extrude(
    poly([
      [0.02, -0.1],
      [0.165, -0.14],
      [0.17, -l + 0.2],
      [0.1, -l + 0.1],
      [0.02, -l + 0.12],
    ]),
    "z",
    -0.118,
    0.118,
    0.035,
  );
  return add(tint(paint(body, mat), half(1, 0, 0, -0.09), pad), paint(shell, back));
};

const tip = (l: number, mat: number, pad: number, knuckle: number, claw: boolean): Solid => {
  const joint = paint(cyl(0.115, -0.112, 0.112, "z", 0.025), knuckle);
  const mid = extrude(
    poly([
      [-0.1, -0.05],
      [0.1, -0.05],
      [0.125, -0.12],
      [0.115, -l * 0.46],
      [-0.1, -l * 0.46],
      [-0.115, -0.12],
    ]),
    "z",
    -0.104,
    0.104,
    0.03,
  );
  const end = claw
    ? extrude(
        poly([
          [-0.1, -l * 0.5],
          [0.11, -l * 0.5],
          [0.09, -l * 0.86],
          [-0.13, -l * 1.32],
          [-0.13, -l * 0.8],
        ]),
        "z",
        -0.095,
        0.095,
        0.035,
      )
    : extrude(
        poly([
          [-0.1, -l * 0.5],
          [0.108, -l * 0.5],
          [0.1, -l * 0.82, 0.05],
          [0.03, -l, 0.05],
          [-0.07, -l, 0.04],
          [-0.11, -l * 0.8, 0.04],
        ]),
        "z",
        -0.098,
        0.098,
        0.035,
      );
  const pin = cyl(0.075, -0.106, 0.106, "z", 0.015);
  return add(
    joint,
    tint(paint(add(mid, end), mat), half(1, 0, 0, -0.075), pad),
    paint(move(pin, 0, -l * 0.48, 0), knuckle),
  );
};

const thumb = (mat: number, pad: number, back: number): Solid => {
  const link = (a: V3, c: V3, r: number, tail: number): Solid => {
    const d: V3 = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
    const l = Math.hypot(...d);
    return aim(
      limb(
        [
          { y: -r * 0.4, w: r * 0.8, f: r * 0.8, b: -r * 0.8, c: r * 0.4 },
          { y: l * 0.3, w: r, f: r, b: -r, c: r * 0.4 },
          { y: l + tail, w: r * 0.82, f: r * 0.82, b: -r * 0.82, c: r * 0.4 },
        ],
        { cap: 0.03 },
      ),
      d,
      a,
      [0, 0, 1],
    );
  };
  return add(
    paint(
      add(
        link([-0.04, -0.16, 0.38], [-0.28, -0.24, 0.56], 0.17, 0.06),
        move(ball(0.17), -0.3, -0.24, 0.56),
      ),
      mat,
    ),
    paint(link([-0.3, -0.24, 0.56], [-0.7, -0.36, 0.5], 0.135, 0), mat),
    paint(move(ball(0.125), -0.72, -0.37, 0.5), M.steel),
    tint(
      paint(link([-0.72, -0.37, 0.5], [-0.88, -0.72, 0.4], 0.118, 0.04), mat),
      half(0, 0, 1, 0.36),
      pad,
    ),
    paint(
      aim(
        extrude(rect(0.13, 0.16, 0.03), "y", 0.08, 0.17, 0.03),
        [0.1, 0.15, 1],
        [-0.5, -0.31, 0.53],
      ),
      back,
    ),
  );
};
