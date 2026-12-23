import type { Paint } from "../../src/mech/build.ts";
import type { Blueprint } from "./blueprint.ts";
import { type Shape, type Solid, type Spot, type V2, type V3, add, apart, around, ball, box, circle, compile, curve, cut, cyl, extrude, fine, flip, frameOf, groove, grow, half, lathe, limb, link, lobed, meet, move, paint, plate, poly, pose, prism, rect, ring, row, scale, sink, spin, sym, tint, tube, weld } from "./sdf.ts";

export const M = {
  main: 0, second: 1, accent: 2, frame: 3, steel: 4, rubber: 5, eye: 6, heat: 7, trim: 8, dark: 9, glass: 10, gun: 11, inner: 12, lamp: 13, extra: 14, more: 15,
  deck: 16, wood: 17, cloth: 18, rope: 19, iron: 20, copper: 21, port: 22, star: 23, white: 24, red: 25,
} as const;

export const KIND = { deck: 1, cloth: 2, cast: 3, wood: 4, sheath: 5, concrete: 6, stone: 7, works: 8, prism: 9, leather: 10, anod: 11, bone: 12, tyre: 13, quilt: 14, tape: 15, shell: 16, nacre: 17, pebble: 18, scaly: 19, cane: 20, wicker: 21, urushi: 22, nashiji: 23 } as const;

export const HARD: Record<number, Paint> = {
  [M.frame]: { color: 0x4b4e55, rough: 0.5, metal: 0.35 },
  [M.steel]: { color: 0x9a9b9b, rough: 0.3, metal: 1 },
  [M.rubber]: { color: 0x232326, rough: 0.8, metal: 0 },
  [M.heat]: { color: 0x2a2320, rough: 0.6, metal: 0.4, glow: 2 },
  [M.trim]: { color: 0xb58a45, rough: 0.3, metal: 1 },
  [M.dark]: { color: 0x25262b, rough: 0.6, metal: 0 },
  [M.glass]: { color: 0x12161a, rough: 0.12, metal: 0 },
  [M.gun]: { color: 0x50525a, rough: 0.4, metal: 0.5 },
  [M.inner]: { color: 0x4a4a4e, rough: 0.7, metal: 0.2 },
  [M.lamp]: { color: 0xfff1cf, rough: 0.2, metal: 0, glow: 1 },
  [M.deck]: { color: 0xa8713f, rough: 0.62, metal: 0, kind: KIND.deck },
  [M.wood]: { color: 0x96602f, rough: 0.4, metal: 0, kind: KIND.wood },
  [M.cloth]: { color: 0xe2dccd, rough: 0.86, metal: 0, kind: KIND.cloth },
  [M.rope]: { color: 0xc9b184, rough: 0.92, metal: 0 },
  [M.iron]: { color: 0x3d3f43, rough: 0.72, metal: 0.45, kind: KIND.cast },
  [M.copper]: { color: 0xb5663f, rough: 0.34, metal: 1 },
  [M.port]: { color: 0xff3a24, rough: 0.2, metal: 0, glow: 1 },
  [M.star]: { color: 0x2fe08a, rough: 0.2, metal: 0, glow: 1 },
  [M.white]: { color: 0xe8e2d4, rough: 0.5, metal: 0 },
  [M.red]: { color: 0xb8301f, rough: 0.45, metal: 0 },
};

export type Dots = Parameters<typeof poly>[0];
const drawn = (s: Dots | Shape): Shape => ("e" in s ? s : poly(s));
export const fromSide = (s: Dots | Shape, a = -20, b = 20, c = 0): Solid => extrude(drawn(s), "x", a, b, c);
export const fromFront = (s: Dots | Shape, a = -20, b = 20, c = 0): Solid => extrude(drawn(s), "z", a, b, c);
export const fromTop = (s: Dots | Shape, a = -20, b = 20, c = 0): Solid => extrude(drawn(s), "y", a, b, c);
export const below = (y: number): Solid => half(0, 1, 0, y);
export const above = (y: number): Solid => half(0, -1, 0, -y);
export const between = (a: number, b: number): Solid => meet(above(a), below(b));

export const aim = (s: Solid, n: V3, at: V3, up?: V3, turnBy = 0): Solid => {
  const f = frameOf(n, up, turnBy);
  return pose(s, f.right, f.n, [-f.up[0], -f.up[1], -f.up[2]], at);
};

export const many = (make: (at: V3, i: number) => Solid, points: readonly V3[]): Solid => add(...points.map(make));

export const bolt = (r = 0.07, h = 0.05, mat: number = M.steel): Solid =>
  paint(cut(add(cyl(r * 1.35, -0.06, h * 0.35, "y", 0.012), extrude(hex(r), "y", -0.06, h, 0.014)), cyl(r * 0.42, h * 0.35, 1, "y")), mat);
export const rivet = (r = 0.05, mat?: number): Solid => {
  const s = meet(move(ball(r * 1.3), 0, -r * 0.75, 0), half(0, -1, 0, 0.08));
  return mat === undefined ? s : paint(s, mat);
};
const hex = (r: number): Shape => poly([0, 1, 2, 3, 4, 5].map((i) => [Math.cos((i * Math.PI) / 3) * r, Math.sin((i * Math.PI) / 3) * r] as V2));

export const bolts = (n: V3, points: readonly V3[], r = 0.07, h = 0.05, mat: number = M.steel): Solid => many((p) => aim(bolt(r, h, mat), n, p), points);

export interface BellOptions {
  mat?: number;
  lip?: number;
  hoops?: number;
  petals?: number;
}
export function bell(r: number, l: number, o: BellOptions = {}): Solid {
  const mat = o.mat ?? M.frame;
  const t = 0.05 + r * 0.06;
  const skin = lathe(poly([[0, r * 0.35], [r * 0.4, r * 0.35], [r * 0.46, 0], [r * 0.52, -l * 0.08], [r * 0.84, -l * 0.5, 0, r * 0.05], [r, -l + 0.02], [r - 0.03, -l], [0, -l]]), "y");
  const hollow = lathe(poly([[0, -l * 0.08], [r * 0.3, -l * 0.08], [r * 0.36, -l * 0.16], [r * 0.72, -l * 0.52, 0, r * 0.04], [r - t, -l], [r - t * 0.6, -l - 0.2], [0, -l - 0.2]]), "y");
  const outer = cut(skin, hollow);
  let s: Solid = (o.petals ?? 10) ? cut(groove(skin, around(move(box(0.001, l * 0.36, r), 0, -l * 0.66, r), "y", o.petals ?? 10), { w: 0.05, deep: 0.03 }), hollow) : outer;
  const hoops = Array.from({ length: o.hoops ?? 2 }, (_, i) => {
    const k = 0.26 + (i * 0.34);
    return move(ring(r * (0.6 + k * 0.42), 0.035 + r * 0.03, "y"), 0, -l * k, 0);
  });
  s = paint(s, mat);
  s = tint(s, lathe(poly([[0, 0], [r * 0.34, -l * 0.04], [r * 0.4, -l * 0.16], [r * 0.755, -l * 0.52], [r * 0.79, -l * 0.6], [0, -l * 0.6]]), "y"), M.heat);
  s = add(s, paint(add(...hoops), M.steel), o.lip === undefined ? null : paint(meet(outer, half(0, 1, 0, -l + 0.12 + r * 0.1)), o.lip));
  return s;
}

export function hub(r: number, w: number, o: { mat?: number; cap?: number; n?: number; both?: boolean } = {}): Solid {
  const drum = cyl(r, -w / 2, w / 2, "x", 0.05);
  const face = (side: number): Solid => {
    const x = (side * w) / 2;
    return add(
      paint(cyl(r * 0.6, x - side * 0.1, x + side * 0.05, "x", 0.03), o.cap ?? M.steel),
      paint(cut(cyl(r * 0.3, x, x + side * 0.1, "x", 0.03), extrude(hex(r * 0.16), "x", x + side * 0.04, x + side * 0.2)), o.cap ?? M.steel),
      paint(around(move(cyl(0.045 + r * 0.03, Math.min(x - side * 0.1, x + side * 0.015), Math.max(x - side * 0.1, x + side * 0.015), "x", 0.01), 0, r * 0.82, 0), "x", o.n ?? 8), M.steel),
    );
  };
  const body = cut(drum, [1, -1].map((s) => cut(cyl(r * 0.92, (s * w) / 2 - s * 0.05, (s * w) / 2 + s, "x"), cyl(r * 0.64, -9, 9, "x"))));
  return add(paint(body, o.mat ?? M.frame), face(1), o.both === false ? null : face(-1));
}

export function piston(a: V3, b: V3, r: number, o: { k?: number; sleeve?: number; rod?: number } = {}): Solid {
  const d: V3 = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
  const l = Math.hypot(...d);
  const k = (o.k ?? 0.56) * l;
  const s = add(
    paint(add(cyl(r, 0, k, "y", 0.02), cyl(r * 1.2, k - r * 0.9, k, "y", 0.025), cyl(r * 1.12, 0.06, 0.06 + r * 0.5, "y", 0.02)), o.sleeve ?? M.frame),
    paint(cyl(r * 0.58, k - 0.05, l, "y"), o.rod ?? M.steel),
    paint(add(cyl(r * 1.05, -r * 0.9, r * 0.9, "z", 0.02), move(cyl(r * 1.05, -r * 0.9, r * 0.9, "z", 0.02), 0, l, 0)), M.frame),
  );
  return aim(s, d, a);
}

export function hose(points: readonly V3[], r: number, o: { mat?: number; pitch?: number; ends?: number } = {}): Solid {
  const p = points;
  const a = p[0]!, b = p[1]!, c = p.at(-2)!, d = p.at(-1)!;
  const cuff = (at: V3, to: V3): Solid => aim(cyl(r * 1.32, -0.06, r * 1.7, "y", 0.03), [to[0] - at[0], to[1] - at[1], to[2] - at[2]], at);
  return add(paint(tube(p, r, { pitch: o.pitch ?? r * 0.85, amp: r * 0.12 }), o.mat ?? M.rubber), paint(add(cuff(a, b), cuff(d, c)), o.ends ?? M.steel));
}

export function louver(base: Solid, region: Solid, slats: Solid, o: { deep?: number; inset?: number; slat?: number; dark?: number } = {}): Solid {
  const deep = o.deep ?? 0.24;
  return add(sink(base, region, deep, { mat: o.dark ?? M.dark, c: 0.025 }), paint(meet(meet(grow(base, -(o.inset ?? 0.05)), region), slats), o.slat ?? M.frame));
}

export const blades = (at: V3, size: V3, pitch: number, n: number, tilt: number, axis: "x" | "y" | "z" = "y"): Solid =>
  move(row(spin(box(size[0], size[1], size[2], 0.01), tilt), axis, pitch, -(n - 1) / 2 + (n % 2 ? 0 : 0.5), (n - 1) / 2 + (n % 2 ? 0 : 0.5)), ...at);

export function lamp(r: number, o: { bezel?: number; lens?: number; hood?: boolean } = {}): Solid {
  return add(
    paint(lathe(poly([[0, -0.1], [r * 1.25, -0.1], [r * 1.25, r * 0.35, 0.03], [r * 1.02, r * 0.35], [r * 0.95, r * 0.12], [0, r * 0.12]]), "y"), o.bezel ?? M.steel),
    paint(meet(move(ball(r * 1.25), 0, -r * 0.75, 0), cyl(r, -1, 1, "y")), o.lens ?? M.lamp),
  );
}

export function porthole(r: number, o: { rim?: number; glass?: number; bolts?: number } = {}): Solid {
  return add(
    paint(lathe(poly([[r * 0.98, -0.16], [r * 1.42, -0.16], [r * 1.42, 0.03], [r * 1.34, 0.065, 0.015], [r * 1.08, 0.065, 0.015], [r * 0.98, 0.02]]), "y"), o.rim ?? M.trim),
    paint(cyl(r, -0.16, -0.035, "y"), o.glass ?? M.glass),
    fine(paint(around(move(ball(0.036), 0, 0.06, r * 1.21), "y", o.bolts ?? 6), o.rim ?? M.trim)),
  );
}

export function hatch(w: number, h: number, o: { mat?: number; dog?: number; wheel?: number; dogs?: number } = {}): Solid {
  const mat = o.mat ?? M.main, r = Math.min(w, h) * 0.5;
  const leaf = extrude(rect(w, h, r), "z", -0.3, 0.06, 0.03);
  const door = plate(plate(leaf, prism(rect(w - 0.06, h - 0.06, r - 0.06), "z"), 0.03, { c: 0.02 }), prism(rect(w * 0.6, h * 0.66, r * 0.6), "z"), 0.03, { c: 0.02 });
  const n = o.dogs ?? 2;
  const dog = add(cyl(0.05, 0, 0.13, "z", 0.012), move(box(0.105, 0.028, 0.022, 0.008), 0.05, 0, 0.115));
  const dogs = Array.from({ length: n * 2 }, (_, i) => {
    const side = i % 2 ? 1 : -1, y = n === 1 ? 0 : (h - r * 0.75) * ((Math.floor(i / 2) / (n - 1)) * 2 - 1);
    return move(spin(dog, 0, 0, side > 0 ? 160 : 20), side * (w - 0.03), y, 0.02);
  });
  const wheel = add(ring(w * 0.42, 0.03, "z"), around(move(box(w * 0.21, 0.022, 0.018), w * 0.21, 0, 0), "z", 4), cyl(0.055, -0.14, 0.04, "z", 0.01));
  return add(paint(door, mat), paint(add(...dogs), o.dog ?? M.steel), paint(move(wheel, 0, 0, 0.2), o.wheel ?? M.trim));
}

export function rail(points: readonly V3[], r = 0.05, mat: number = M.steel): Solid {
  return paint(tube(points, r), mat);
}

export interface HandOptions {
  k?: number;
  back?: number;
  mat?: number;
  pad?: number;
  knuckle?: number;
  claw?: boolean;
}

export function hand(b: Blueprint, o: HandOptions = {}): void {
  const k = o.k ?? 1;
  const mat = o.mat ?? M.frame, back = o.back ?? M.main, pad = o.pad ?? M.rubber, knuckle = o.knuckle ?? M.steel;
  const z = (i: number): number => 0.39 - i * 0.26;
  const big = (s: Solid): Solid => scaleBy(s, k);
  const palm = limb([{ y: -0.96, w: 0.23, f: 0.52, b: -0.52, c: 0.07 }, { y: -0.62, w: 0.27, f: 0.54, b: -0.54, c: 0.1 }, { y: -0.14, w: 0.27, f: 0.42, b: -0.42, c: 0.12 }, { y: 0.02, w: 0.24, f: 0.34, b: -0.34, c: 0.1 }], { cap: 0.04 });
  const grip = tint(paint(cut(palm, move(cyl(0.34, -1, 1, "z"), -0.52, -0.62, 0)), mat), half(1, 0, 0, -0.2), pad);
  const shield = views2(
    poly([[-0.44, -0.12, -0.06], [0.44, -0.12, -0.06], [0.52, -0.6, 0.05], [0.4, -0.88, 0.05], [-0.4, -0.88, 0.05], [-0.52, -0.6, 0.05]]),
    0.2, 0.42,
  );
  const plateBack = groove(shield, prism(poly([[-0.24, -0.24], [0.24, -0.24], [0.28, -0.62], [0, -0.78], [-0.28, -0.62]]), "x"), { w: 0.045, deep: 0.03 });
  b.frame("wrist", big(add(
    grip,
    paint(plateBack, back),
    paint(add(cyl(0.3, -0.06, 0.22, "y", 0.04), cyl(0.36, 0.02, 0.1, "y", 0.02)), M.steel),
    ...[0, 1, 2, 3].map((i) => paint(move(cyl(0.145, -0.115, 0.115, "z", 0.03), 0.0, -0.92, z(i)), knuckle)),
    thumb(mat, pad, back),
  )), { h: 0.02 * k, name: "palm" });
  b.frame("fingers", big(add(...[0, 1, 2, 3].map((i) => move(phalanx(0.7 * [0.96, 1, 1, 0.9][i]!, mat, pad, back), 0.06, 0, z(i))))), { h: 0.018 * k, name: "fingers" });
  b.frame("tips", big(add(...[0, 1, 2, 3].map((i) => move(tip(0.6 * [0.96, 1.04, 1, 0.86][i]!, mat, pad, knuckle, o.claw ?? false), 0.06, 0, z(i))))), { h: 0.018 * k, name: "tips" });
}

const scaleBy = (s: Solid, k: number): Solid => (k === 1 ? s : scale(s, k));

const views2 = (side: Shape, x0: number, x1: number): Solid => extrude(side, "x", x0, x1, 0.06);

const phalanx = (l: number, mat: number, pad: number, back: number): Solid => {
  const body = extrude(poly([[-0.1, 0.02], [0.1, 0.02], [0.135, -0.14], [0.125, -l + 0.14], [0.08, -l + 0.02], [-0.08, -l + 0.02], [-0.12, -l + 0.12], [-0.13, -0.16]]), "z", -0.108, 0.108, 0.035);
  const shell = extrude(poly([[0.02, -0.1], [0.165, -0.14], [0.17, -l + 0.2], [0.1, -l + 0.1], [0.02, -l + 0.12]]), "z", -0.118, 0.118, 0.035);
  return add(tint(paint(body, mat), half(1, 0, 0, -0.09), pad), paint(shell, back));
};

const tip = (l: number, mat: number, pad: number, knuckle: number, claw: boolean): Solid => {
  const joint = paint(cyl(0.115, -0.112, 0.112, "z", 0.025), knuckle);
  const mid = extrude(poly([[-0.1, -0.05], [0.1, -0.05], [0.125, -0.12], [0.115, -l * 0.46], [-0.1, -l * 0.46], [-0.115, -0.12]]), "z", -0.104, 0.104, 0.03);
  const end = claw
    ? extrude(poly([[-0.1, -l * 0.5], [0.11, -l * 0.5], [0.09, -l * 0.86], [-0.13, -l * 1.32], [-0.13, -l * 0.8]]), "z", -0.095, 0.095, 0.035)
    : extrude(poly([[-0.1, -l * 0.5], [0.108, -l * 0.5], [0.1, -l * 0.82, 0.05], [0.03, -l, 0.05], [-0.07, -l, 0.04], [-0.11, -l * 0.8, 0.04]]), "z", -0.098, 0.098, 0.035);
  const pin = cyl(0.075, -0.106, 0.106, "z", 0.015);
  return add(joint, tint(paint(add(mid, end), mat), half(1, 0, 0, -0.075), pad), paint(move(pin, 0, -l * 0.48, 0), knuckle));
};

const thumb = (mat: number, pad: number, back: number): Solid => {
  const link = (a: V3, c: V3, r: number, tail: number): Solid => {
    const d: V3 = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
    const l = Math.hypot(...d);
    return aim(limb([{ y: -r * 0.4, w: r * 0.8, f: r * 0.8, b: -r * 0.8, c: r * 0.4 }, { y: l * 0.3, w: r, f: r, b: -r, c: r * 0.4 }, { y: l + tail, w: r * 0.82, f: r * 0.82, b: -r * 0.82, c: r * 0.4 }], { cap: 0.03 }), d, a, [0, 0, 1]);
  };
  return add(
    paint(add(link([-0.04, -0.16, 0.38], [-0.28, -0.24, 0.56], 0.17, 0.06), move(ball(0.17), -0.3, -0.24, 0.56)), mat),
    paint(link([-0.3, -0.24, 0.56], [-0.7, -0.36, 0.5], 0.135, 0), mat),
    paint(move(ball(0.125), -0.72, -0.37, 0.5), M.steel),
    tint(paint(link([-0.72, -0.37, 0.5], [-0.88, -0.72, 0.4], 0.118, 0.04), mat), half(0, 0, 1, 0.36), pad),
    paint(aim(extrude(rect(0.13, 0.16, 0.03), "y", 0.08, 0.17, 0.03), [0.1, 0.15, 1], [-0.5, -0.31, 0.53]), back),
  );
};

export function bellows(r: number, a: number, b: number, n: number, o: { squash?: number; mat?: number; ringMat?: number } = {}): Solid {
  const l = (b - a) / n;
  const q = o.squash ?? 1;
  const s = lathe(poly([[0, a], [r * 0.86, a], ...Array.from({ length: n }, (_, i) => [[r * 0.86, a + l * (i + 0.06)], [r, a + l * (i + 0.34), 0.03], [r, a + l * (i + 0.66), 0.03], [r * 0.86, a + l * (i + 0.94)]] as V2[]).flat(), [r * 0.86, b], [0, b]]), "y");
  return paint(squash(s, q), o.mat ?? M.rubber);
}

export function volute(from: number, to: number, turns: number, start = 0, steps = 26): V2[] {
  return Array.from({ length: steps + 1 }, (_, i): V2 => {
    const t = i / steps, r = from * (to / from) ** t, a = start + t * turns * Math.PI * 2;
    return [Math.cos(a) * r, Math.sin(a) * r];
  });
}

export function chain(points: readonly V3[], k = 1, o: { mat?: number; steps?: number } = {}): Solid {
  const path = curve(points, o.steps ?? 10);
  const a = 0.07 * k, big = 0.085 * k, small = 0.036 * k;
  const pitch = 2 * (a + big - small) * 0.98;
  const spots: { at: V3; dir: V3 }[] = [];
  let left = 0;
  for (let i = 0; i + 1 < path.length; i++) {
    const p = path[i]!, q = path[i + 1]!;
    const d: V3 = [q[0] - p[0], q[1] - p[1], q[2] - p[2]];
    const l = Math.hypot(...d);
    for (; left <= l; left += pitch) spots.push({ at: [p[0] + (d[0] * left) / l, p[1] + (d[1] * left) / l, p[2] + (d[2] * left) / l], dir: [d[0] / l, d[1] / l, d[2] / l] });
    left -= l;
  }
  const one = link(a, big, small);
  return paint(add(...spots.map(({ at, dir }, i) => {
    const f = frameOf(dir, undefined, 45 + (i % 2) * 90);
    return pose(one, f.n, f.right, f.up, at);
  })), o.mat ?? M.iron);
}

export function cowl(r: number, h: number, o: { mat?: number; mouth?: number; band?: number } = {}): Solid {
  const mat = o.mat ?? M.main, inside = o.mouth ?? M.red;
  const y = h + r * 0.55;
  const skin = weld(r * 0.35, cyl(r * 0.62, -0.05, h + r * 0.2, "y"), move(ball(r * 0.86), 0, y, -r * 0.08));
  const flare = move(lathe(poly([[0, -r * 0.1], [r * 0.86, -r * 0.1], [r * 0.94, r * 0.35], [r * 1.24, r * 0.84], [r * 1.26, r * 0.98, 0.03], [0, r * 0.98]]), "z"), 0, y, 0);
  const bore = move(lathe(poly([[0, -r * 0.55], [r * 0.44, -r * 0.44, r * 0.2], [r * 0.64, r * 0.1], [r * 0.98, r * 0.88], [r * 1.0, r * 1.2], [0, r * 1.2]]), "z"), 0, y, 0);
  return add(cut(paint(weld(r * 0.12, skin, flare), mat), paint(bore, inside)), paint(add(cyl(r * 0.74, h * 0.12, h * 0.12 + 0.1, "y", 0.02), cyl(r * 0.8, -0.05, 0.05, "y", 0.02)), o.band ?? M.trim));
}

export function anchor(l: number, o: { mat?: number; stock?: number; ring?: boolean } = {}): Solid {
  const mat = o.mat ?? M.iron, w = l * 0.52;
  const arm = (k: number): V3 => [k * w * 0.94, -l * 0.5 + Math.abs(k) ** 1.8 * l * 0.36, 0];
  const arms = tube(curve([-1, -0.6, 0, 0.6, 1].map(arm), 6), l * 0.05);
  const fluke = move(spin(extrude(poly([[0, l * 0.2], [l * 0.12, -l * 0.02, 0.02], [l * 0.09, -l * 0.12, 0.02], [-l * 0.09, -l * 0.12, 0.02], [-l * 0.12, -l * 0.02, 0.02]]), "x", -l * 0.02, l * 0.02, 0.012), 0, 0, 22), w * 0.86, -l * 0.18, 0);
  return add(
    paint(add(
      limb([{ y: -l * 0.54, w: l * 0.055, f: l * 0.055, b: -l * 0.055, c: 0.02 }, { y: l * 0.4, w: l * 0.036, f: l * 0.036, b: -l * 0.036, c: 0.015 }], { cap: 0.02 }),
      arms, sym(fluke), move(ball(l * 0.075), 0, -l * 0.5, 0),
    ), mat),
    o.ring === false ? null : paint(move(ring(l * 0.075, l * 0.02, "x"), 0, l * 0.46, 0), mat),
    o.stock === undefined ? null : paint(add(move(cyl(l * 0.028, -l * 0.34, l * 0.34, "z", 0.01), 0, l * 0.32, 0), move(ball(l * 0.05), 0, l * 0.32, l * 0.34), move(ball(l * 0.05), 0, l * 0.32, -l * 0.34)), o.stock),
  );
}

export const squash = (s: Solid, k: number): Solid => (k === 1 ? s : pose(s, [1, 0, 0], [0, 1, 0], [0, 0, k], [0, 0, 0]));

export const twin = (s: Solid): Solid => add(s, flip(s));
export const mirror = (s: Solid): Solid => sym(s);
export { weld, around, circle, plate };


export const hawser = (big: number, r: number, turns = 5, phase = 0, trace?: number): Solid => ({
  lo: [-big - r * 1.05, -r * 1.05, -big - r * 1.05],
  hi: [big + r * 1.05, r * 1.05, big + r * 1.05],
  e(g, x, y, z) {
    const u = g.v(`sqrt(${x}*${x}+${z}*${z})-${big}`);
    const q = g.v(`sqrt(${u}*${u}+${y}*${y})`);
    if (g.far > 1) return [g.v(`${q}-${r}`), "-1"];
    const a = g.v(`atan2(${y},${u})-atan2(${x},${z})*${turns / 3}-${phase}`);
    const i = g.v(`round(${a}*${3 / (Math.PI * 2)})`);
    const b = g.v(`${a}-${(Math.PI * 2) / 3}*${i}`);
    if (g.far === 1) return [g.v(`${q}-${r * 0.98}`), trace === undefined || !g.want ? "-1" : g.v(`((${i}%3)+3)%3===0&&abs(${b})<0.62?${trace}:-1`)];
    return [g.v(`(hypot(${q}*cos(${b})-${r * 0.48},${q}*sin(${b}))-${r * 0.56})*0.86`), trace === undefined || !g.want ? "-1" : g.v(`((${i}%3)+3)%3===0&&abs(${b})<0.62?${trace}:-1`)];
  },
});

export const lay = (big: number, r: number, at: readonly number[], o: { turns?: number; mat?: number; trace?: number; step?: number } = {}): Solid =>
  paint(add(...at.map((y, i) => move(hawser(big, r, o.turns ?? 5, i * (o.step ?? 1.3), o.trace), 0, y, 0))), o.mat ?? M.rope);

export const stout = (s: Solid, k = 0.03): Solid => ({
  lo: s.lo.map((v) => v - k) as unknown as V3,
  hi: s.hi.map((v) => v + k) as unknown as V3,
  e(g, x, y, z) {
    const [d, m] = s.e(g, x, y, z);
    return g.far > 1 ? [g.v(`${d}-${k}`), m] : [d, m];
  },
});

export function kort(r: number, l: number, o: { mat?: number; pod?: number; lip?: number; blade?: number; n?: number; dome?: number } = {}): Solid {
  const mat = o.mat ?? M.frame, blade = o.blade ?? M.trim;
  const duct = lathe(poly([[r * 0.8, -l * 0.98, 0.02], [r * 0.78, -l * 0.4, 0.1], [r * 0.84, -l * 0.04, 0.04], [r * 0.98, 0.02, 0.05], [r * 1.12, -l * 0.12, 0.08], [r * 1.06, -l * 0.6, 0.2], [r * 0.92, -l, 0.02]]), "y");
  const leaf = move(spin(extrude(poly([[-r * 0.12, r * 0.12], [r * 0.12, r * 0.12], [r * 0.36, r * 0.56, 0.05], [r * 0.32, r * 0.76, 0.03], [-r * 0.3, r * 0.76, 0.03], [-r * 0.34, r * 0.52, 0.05]]), "y", -0.028, 0.028, 0.01), 0, 0, 32), 0, -l * 0.56, 0);
  return add(
    paint(duct, mat),
    paint(meet(grow(duct, 0.02), half(0, 1, 0, -l * 0.86)), o.lip ?? M.steel),
    paint(lathe(poly([[0, o.dome ?? l * 0.42], [r * 0.4, (o.dome ?? l * 0.42) * 0.86, 0, 0.04], [r * 0.86, 0.02, 0, 0.04], [r * 0.86, -l * 0.12], [0, -l * 0.12]]), "y"), o.pod ?? mat),
    paint(cyl(r * 0.8, -l * 0.2, -l * 0.1, "y"), M.heat),
    paint(around(leaf, "y", o.n ?? 4), blade),
    paint(lathe(poly([[0, -l * 0.2], [r * 0.19, -l * 0.2], [r * 0.2, -l * 0.62, 0.02], [r * 0.1, -l * 0.86, 0.04], [0, -l * 0.92]]), "y"), blade),
  );
}

export const wing = (k = 1, mat: number = M.trim): Solid => paint(add(
  cyl(0.075 * k, -0.05, 0.07 * k, "y", 0.012),
  sym(move(spin(extrude(poly([[-0.02 * k, 0], [0.09 * k, 0.03 * k], [0.16 * k, 0.15 * k, 0.03 * k], [0.09 * k, 0.17 * k, 0.03 * k], [0.02 * k, 0.09 * k]]), "z", -0.028 * k, 0.028 * k, 0.01), 0, 0, 0), 0.03 * k, 0.02 * k, 0)),
  cyl(0.035 * k, 0, 0.13 * k, "y", 0.01),
), mat);

export function archFender(w: number, h: number, o: { high?: number; mat?: number; bolt?: number } = {}): Solid {
  const high = o.high ?? 0.34;
  const s = extrude(poly([[-w, -0.1], [w, -0.1], [w, 0.07, 0.02], [w * 0.62, 0.11, 0.05], [w * 0.42, high, 0.06], [-w * 0.42, high, 0.06], [-w * 0.62, 0.11, 0.05], [-w, 0.07, 0.02]]), "y", -h, h, 0.05);
  const n = Math.max(2, Math.round(h / 0.32));
  const at = Array.from({ length: n }, (_, i): number => (n === 1 ? 0 : -h + 0.16 + (i * (h - 0.16) * 2) / (n - 1)));
  return add(paint(s, o.mat ?? M.rubber), fine(add(...at.flatMap((y) => [-1, 1].map((k) => aim(bolt(0.045, 0.035, o.bolt ?? M.steel), [0, 0, 1], [k * w * 0.83, y, 0.07]))))));
}

export function mooringRing(big: number, r: number, o: { mat?: number; lean?: number } = {}): Solid {
  return paint(add(
    move(extrude(poly([[-0.2, -0.2, 0.06], [0.2, -0.2, 0.06], [0.2, 0.2, 0.06], [-0.2, 0.2, 0.06]]), "z", -0.12, 0.05, 0.03), 0, 0, 0),
    move(ring(0.13, 0.065, "x"), 0, 0, 0.08),
    move(turn2(ring(big, r, "z"), o.lean ?? 0.12), 0, -big + 0.02, 0.13),
  ), o.mat ?? M.iron);
}
const turn2 = (s: Solid, a: number): Solid => spin(s, (a * 180) / Math.PI);

export function mushroom(r: number, h: number, o: { mat?: number; cap?: number } = {}): Solid {
  return add(
    paint(lathe(poly([[0, -0.1], [r * 0.9, -0.1], [r * 0.9, 0.04, 0.02], [r * 0.56, 0.1, 0.03], [r * 0.52, h * 0.7], [0, h * 0.7]]), "y"), o.mat ?? M.second),
    paint(lathe(poly([[0, h * 0.62], [r * 0.86, h * 0.56, 0.03], [r, h * 0.7, 0.04], [r * 0.72, h * 0.96, 0, 0.03], [0, h * 1.04]]), "y"), o.cap ?? M.main),
  );
}

export const eyebolt = (r: number, mat: number = M.steel): Solid => paint(add(cyl(r * 0.9, -0.06, 0.04, "y", 0.012), move(ring(r, r * 0.34, "x"), 0, r * 1.05, 0)), mat);


export function cord(points: readonly V3[], r: number, o: { pitch?: number; steps?: number; mat?: number; end?: number; phase?: number; plain?: number } = {}): Solid {
  const path = curve(points, 10);
  const lens = path.slice(1).map((p, i) => Math.hypot(p[0] - path[i]![0], p[1] - path[i]![1], p[2] - path[i]![2]));
  const total = lens.reduce((a, b) => a + b, 0);
  const pitch = o.pitch ?? r * 7, end = o.end ?? r;
  const walk = (steps: number): (Spot & { run: number })[] => {
    const count = Math.max(6, Math.ceil((total / pitch) * steps));
    const spots: (Spot & { run: number })[] = [];
    let side: V3 = [1, 0, 0];
    let i = 0, left = 0;
    for (let k = 0; k <= count; k++) {
      const run = (total * k) / count;
      while (i + 1 < lens.length && run > left + lens[i]!) left += lens[i++]!;
      const p = path[i]!, q = path[i + 1]!, l = lens[i]! || 1, t = (run - left) / l;
      const d: V3 = [(q[0] - p[0]) / l, (q[1] - p[1]) / l, (q[2] - p[2]) / l];
      const dot = side[0] * d[0] + side[1] * d[1] + side[2] * d[2];
      let s: V3 = [side[0] - d[0] * dot, side[1] - d[1] * dot, side[2] - d[2] * dot];
      const m = Math.hypot(...s);
      if (m < 0.05) s = Math.abs(d[1]) < 0.9 ? [d[2], 0, -d[0]] : [0, -d[2], d[1]];
      const w = Math.hypot(...s);
      side = [s[0] / w, s[1] / w, s[2] / w];
      const up: V3 = [d[1] * side[2] - d[2] * side[1], d[2] * side[0] - d[0] * side[2], d[0] * side[1] - d[1] * side[0]];
      spots.push({ at: [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t, p[2] + (q[2] - p[2]) * t], up, side, run, r: r + ((end - r) * run) / total, a: (run / pitch) * Math.PI * 2 + (o.phase ?? 0) });
    }
    return spots;
  };
  const near = walk(o.steps ?? 7);
  const strand = (n: number): Solid => tube(near.map(({ at, up, side: s, r: q, a: a0 }): V3 => {
    const a = a0 + (n * Math.PI * 2) / 3, c = Math.cos(a) * q * 0.5, k = Math.sin(a) * q * 0.5;
    return [at[0] + s[0] * c + up[0] * k, at[1] + s[1] * c + up[1] * k, at[2] + s[2] * c + up[2] * k];
  }), r * 0.56, { taper: end * 0.56 });
  const laid = add(strand(0), strand(1), strand(2)), smooth = tube(path, r * 0.98, { taper: end * 0.98 });
  return paint(apart(laid, (o.plain ?? 2) > 1 ? lobed(walk(5), laid) : smooth, smooth), o.mat ?? M.rope);
}

export const probe = (s: Solid): { dist: (x: number, y: number, z: number) => number } => compile(s, 0);
export function land(dist: (x: number, y: number, z: number) => number, from: V3, dir: V3): [V3, V3] {
  const p = [...from] as [number, number, number];
  for (let i = 0; i < 200; i++) {
    const d = dist(...p);
    if (d < 1e-3) break;
    for (let k = 0; k < 3; k++) p[k]! += dir[k]! * Math.max(0.003, d * 0.7);
  }
  const e = 0.02;
  const g = [0, 1, 2].map((k) => {
    const q = [...p] as [number, number, number], r = [...p] as [number, number, number];
    q[k]! += e;
    r[k]! -= e;
    return dist(...q) - dist(...r);
  });
  const l = Math.hypot(...g) || 1;
  return [p, [g[0]! / l, g[1]! / l, g[2]! / l]];
}
