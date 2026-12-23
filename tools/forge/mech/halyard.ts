import { Blueprint } from "../blueprint.ts";
import { glide, pin, ribbed } from "../form.ts";
import { bellowsOf, both, cleat, lie, louvre, octa, rail3, spread, whip } from "../joinery.ts";
import { HARD, KIND, M, aim, hand } from "../kit.ts";
import { type Lines, bead, brushed, cap, inscribe, leaf, lines, moulding, surface } from "../lines.ts";
import { type Knot, type Slice, type Solid, type Stop, type V2, type V3, add, apart, around, ball, box, cyl, extrude, fine, flip, half, loft, meet, move, paint, patch, poly, rect, ring, tube, turn } from "../sdf.ts";
import { type Dot, TAU, alongZ, cylm, held, mix, nut, run, step, sub, turnX, turnZ, turned, unit } from "../turnery.ts";
const { main, second, accent, frame, steel, rubber, eye, heat, trim, dark, glass, port, star, rope, deck, wood, cloth: canvas, gun, inner, lamp: amber, extra: spruce, more: redcloth, iron: lead, copper: bronze } = M;
const white = main, navy = second, red = accent, gold = trim, teak = deck, mahogany = wood, cord = rope;

export const HALYARD = {
  ...HARD,
  [white]: { color: 0xece5d6, rough: 0.3, metal: 0 },
  [navy]: { color: 0x22304a, rough: 0.34, metal: 0 },
  [red]: { color: 0xc4341d, rough: 0.36, metal: 0 },
  [frame]: { color: 0x3b3e46, rough: 0.5, metal: 0.45 },
  [gold]: { color: 0xd8a94a, rough: 0.28, metal: 1 },
  [bronze]: { color: 0x9c6b3a, rough: 0.36, metal: 1 },
  [dark]: { color: 0x15181f, rough: 0.7, metal: 0.1 },
  [inner]: { color: 0x4c231a, rough: 0.6, metal: 0 },
  [glass]: { color: 0x14202a, rough: 0.1, metal: 0 },
  [amber]: { color: 0xff9a2e, rough: 0.3, metal: 0, glow: 0.6 },
  [spruce]: { color: 0xd39a4e, rough: 0.34, metal: 0, kind: KIND.wood },
  [mahogany]: { color: 0x87391b, rough: 0.2, metal: 0, kind: KIND.wood },
  [canvas]: { color: 0xeee4cf, rough: 0.86, metal: 0, kind: KIND.cloth },
  [redcloth]: { color: 0xc13a24, rough: 0.86, metal: 0, kind: KIND.cloth },
  [cord]: { color: 0xd9c391, rough: 0.92, metal: 0 },
  [lead]: { color: 0x6a6e76, rough: 0.6, metal: 0.4, kind: KIND.cast },
  [eye]: { color: 0xffb84a, rough: 0.2, metal: 0, glow: 1 },
  [M.white]: { color: 0xddcfb2, rough: 0.86, metal: 0, kind: KIND.cloth },
  [M.red]: { color: 0xa52e1c, rough: 0.86, metal: 0, kind: KIND.cloth },
};

const plug = (l: Lines, ys: readonly number[], us: readonly number[], inset = 0.05): Solid => loft("y", ys.map((y): Slice => {
  const half = us.map((u): V2 => {
    let a = 0, c = 1;
    for (let i = 0; i < 22; i++) {
      const m = (a + c) / 2;
      if (l.at(u, m)[1] > y) a = m;
      else c = m;
    }
    const p = l.at(u, a, -inset);
    return [Math.max(0, p[0]), p[2]];
  });
  return { at: y, p: [...half.map(([x, z]): [number, number, number] => [x, z, 1]), ...half.slice(1, -1).reverse().map(([x, z]): [number, number, number] => [-x, z, 1])] };
}), { c: 0 });
const pulley = (r: number, w = 0.12, coat: number = bronze, hubMat: number = gold): Solid => add(
  turned([[r * 0.7, -w * 0.5], [r * 0.98, -w * 0.5, 0.012], [r, -w * 0.3, 0.012], [r * 0.9, 0], [r, w * 0.3, 0.012], [r * 0.98, w * 0.5, 0.012], [r * 0.74, w * 0.5, 0.012], [r * 0.7, w * 0.34]], coat),
  turned([[0, -w * 0.4], [r * 0.72, -w * 0.4], [r * 0.72, w * 0.1], [0, w * 0.1]], dark),
  fine(paint(around(move(box(r * 0.075, w * 0.24, r * 0.26, 0.012), 0, w * 0.06, r * 0.46), "y", 5), coat), 1),
  turned([[0, -w * 0.3], [r * 0.3, -w * 0.3], [r * 0.3, w * 0.62, 0.02], [r * 0.2, w * 0.86, 0.02], [0, w * 0.9]], hubMat),
);
const rigscrew = (p: V3, q: V3, r = 0.085): Solid => {
  const l = Math.hypot(q[0] - p[0], q[1] - p[1], q[2] - p[2]), d = unit([q[0] - p[0], q[1] - p[1], q[2] - p[2]]);
  return aim(add(
    paint(cyl(r * 0.5, 0, l, "y"), steel), turned([[0, l * 0.24], [r * 0.8, l * 0.24, 0.01], [r * 1.12, l * 0.3, 0.02], [r * 1.12, l * 0.7, 0.02], [r * 0.8, l * 0.76, 0.01], [0, l * 0.76]], bronze),
    fine(paint(add(move(box(r * 1.16, l * 0.15, r * 0.34, 0.01), 0, l * 0.5, 0)), dark), 1),
    ...[0, l].map((y) => turned([[0, y - r], [r * 1.05, y - r, 0.02], [r * 1.05, y + r, 0.02], [0, y + r]], bronze)),
  ), d, p);
};

const BOW = lines([
  [[0.05, 2.72, 2.56], [0.05, 1.95, 2.08], [0.05, 1.2, 1.64], [0.05, 0.42, 1.2], [0.05, -0.3, 0.76]],
  [[0.62, 2.58, 2.0], [0.46, 1.9, 1.7], [0.38, 1.2, 1.34], [0.32, 0.42, 0.98], [0.26, -0.3, 0.62]],
  [[1.26, 2.46, 1.34], [1.06, 1.86, 1.16], [0.88, 1.2, 0.96], [0.7, 0.42, 0.7], [0.52, -0.3, 0.44]],
  [[1.8, 2.4, 0.62], [1.66, 1.84, 0.56], [1.42, 1.2, 0.48], [1.1, 0.42, 0.36], [0.78, -0.3, 0.22]],
  [[2.0, 2.4, -0.1], [1.9, 1.84, -0.1], [1.66, 1.2, -0.1], [1.28, 0.42, -0.1], [0.9, -0.3, -0.1]],
  [[1.9, 2.46, -0.78], [1.8, 1.86, -0.78], [1.58, 1.2, -0.74], [1.2, 0.42, -0.6], [0.84, -0.3, -0.42]],
  [[1.36, 2.54, -1.26], [1.28, 1.9, -1.26], [1.12, 1.2, -1.16], [0.88, 0.42, -0.96], [0.6, -0.3, -0.7]],
  [[0, 2.56, -1.4], [0, 1.9, -1.4], [0, 1.2, -1.3], [0, 0.42, -1.08], [0, -0.3, -0.8]],
], { su: [0, 0.16, 0.33, 0.48, 0.62, 0.76, 0.88, 1], ku: [6] });
const CORNER = 0.88;
function chest(b: Blueprint): void {
  const us: Stop[] = [...run(0, CORNER, 22).map(([u]): Stop => [u, u === CORNER ? 3 : 0]), [1]];
  const topside = (_: number, v: number): number => (v < 0.05 ? white : v < 0.085 ? gold : v < 0.7 ? white : v < 0.735 ? navy : red);
  b.armor("chest", add(
    both(BOW.skin({ u: us, v: [[0], [0.05, 1], [0.085, 1], [0.2], [0.3], [0.42], [0.55], [0.7, 1], [0.735, 1], [0.86], [1]], t: 0.1, ink: topside, back: dark, edge: white, lip: 0 })),
    paint(plug(BOW, [-0.3, 0.1, 0.42, 0.8, 1.2, 1.6, 2.0, 2.3], [0, 0.16, 0.33, 0.48, 0.62, 0.76, 0.88, 1]), dark),
  ), { mat: white, name: "bow" });
  const stem = run(0, 1, 16).map(([v]): V2 => {
    const p = BOW.at(0, v);
    return [p[2], p[1]];
  });
  b.armor("chest", add(
    paint(extrude(poly([...stem.map(([z, y]): Dot => [z + 0.075, y]), ...stem.slice().reverse().map(([z, y]): Dot => [z - 0.12, y])]), "x", -0.06, 0.06), gold),
    paint(extrude(poly([[1.0, -0.32], [0.78, -0.5, 0.06], [-0.5, -0.5, 0.06], [-0.72, -0.28]]), "x", -0.09, 0.09, 0.03), lead),
  ), { mat: gold, h: 0.02, name: "stem" });
  b.frame("chest", both(cap(BOW, "top", mahogany, { t: 0.12, over: 0.07, high: 0.075, deep: 0.02, n: 30 })), { mat: mahogany, h: 0.02, name: "caprail" });
  const deck = (u: number, q: number): V3 => {
    const e = BOW.at(u, 0.06, -0.08), a = Math.atan2(e[0], e[2] + 0.04), c: V3 = [Math.sin(a) * 0.7, 2.74, -0.04 + Math.cos(a) * 0.7], k = Math.max(0, Math.min(1, q));
    return [mix(e[0], c[0], q), mix(e[1], c[1], q) + 0.09 * Math.sin(Math.PI * k), mix(e[2], c[2], q)];
  };
  b.frame("chest", both(patch(deck, { u: us, v: [[0], [0.12, 1], [0.35], [0.6], [0.82], [1]], ink: (_, q) => (q < 0.12 ? mahogany : teak) })), { mat: teak, h: 0.02, name: "deck" });
  b.frame("chest", add(
    turned([[0.6, 2.4], [0.78, 2.4], [0.74, 2.84, 0.02], [0.6, 2.84]], mahogany), turned([[0.6, 2.82], [0.78, 2.82, 0.015], [0.78, 2.9, 0.02], [0.6, 2.92, 0.02]], gold),
    both(add(
      aim(turned([[0, -0.1], [0.62, -0.1], [0.62, 0.04, 0.02], [0.5, 0.1, 0.02], [0.44, 0.1], [0.42, 0.04], [0, 0.04]], gold), [1, 0, 0], [1.9, 1.95, -0.1]),
      paint(tube([[1.7, 1.95, -0.1], [2.9, 1.95, -0.1]], 0.36), frame), aim(turned([[0.3, 0.12], [0.45, 0.12, 0.02], [0.47, 0.22, 0.02], [0.45, 0.32, 0.02], [0.3, 0.32]], rubber), [1, 0, 0], [1.9, 1.95, -0.1]),
    )),
  ), { mat: gold, h: 0.02, name: "coaming" });
  figurehead(b);
}

function figurehead(b: Blueprint): void {
  const neck = rail3([[0, 1.3, 1.74], [0, 1.72, 2.03], [0, 2.14, 2.36], [0, 2.5, 2.7], [0, 2.66, 3.0]]);
  const t = (s: number) => {
    const d = neck.dir(s), x: V3 = [1, 0, 0];
    return { at: neck.at(s), x, y: [d[1] * x[2] - d[2] * x[1], d[2] * x[0] - d[0] * x[2], d[0] * x[1] - d[1] * x[0]] as V3 };
  };
  const girth = [0.05, 0.2, 0.23, 0.17, 0.13], eight = Array.from({ length: 8 }, (_, i): V2 => [Math.sin((i / 8) * TAU + 0.3927), Math.cos((i / 8) * TAU + 0.3927)]);
  const fat = (s: number): number => {
    const k = Math.min(3.999, Math.max(0, s * 4)), i = Math.floor(k);
    return mix(girth[i]!, girth[i + 1]!, k - i);
  };
  const beak = unit([0, -0.2, 1]), brow: V3 = [0, 2.68, 2.98];
  b.frame("chest", add(
    moulding(t, eight, run(0, 1, 8).map((q) => q[0]), gold, { w: fat }),
    aim(turned([[0, -0.2], [0.13, -0.14], [0.185, 0], [0.165, 0.14], [0.1, 0.24], [0.062, 0.3], [0.05, 0.42], [0, 0.66]], gold), beak, brow),
    both(aim(turned([[0, -0.02], [0.034, -0.02], [0.034, 0.012], [0, 0.02]], dark), unit([1, 0.35, 0.3]), [0.155, 2.74, 3.04])),
  ), { mat: gold, h: 0.02, name: "tern" });
  const arm = (s: number): V2 => {
    const k = Math.min(1, Math.max(0, s));
    return [mix(0.035, 0.24, k), 0.34 - 0.225 * Math.sin(k * Math.PI * 0.5)];
  };
  const long = [[0.24, 0.125, 0.6, 0.135], [0.232, 0.145, 0.57, 0.195], [0.22, 0.165, 0.52, 0.255], [0.2, 0.185, 0.46, 0.315], [0.178, 0.205, 0.4, 0.37]] as const;
  const mid = [[0.155, 0.225, 0.335, 0.42], [0.13, 0.245, 0.275, 0.46], [0.105, 0.27, 0.215, 0.49], [0.08, 0.295, 0.155, 0.51], [0.056, 0.32, 0.1, 0.52]] as const;
  const small = [[0.225, 0.13, 0.36, 0.165], [0.2, 0.15, 0.325, 0.215], [0.17, 0.175, 0.28, 0.265], [0.14, 0.2, 0.235, 0.31], [0.11, 0.23, 0.185, 0.35], [0.08, 0.265, 0.135, 0.385], [0.052, 0.3, 0.088, 0.41]] as const;
  b.frame("chest", both(add(
    ...long.map(([a, c, d, e], i) => leaf(BOW, [a, c], [d, e], 0.105, 0.05, gold, { out: 0.008 + i * 0.006, bow: -0.05, peak: 0.6 })),
    ...mid.map(([a, c, d, e], i) => leaf(BOW, [a, c], [d, e], 0.1, 0.05, gold, { out: 0.036 + i * 0.005, bow: -0.05, peak: 0.6 })),
    ...small.map(([a, c, d, e], i) => leaf(BOW, [a, c], [d, e], 0.085, 0.045, gold, { out: 0.062 + i * 0.004, bow: -0.04, peak: 0.5, n: 7 })),
    bead(BOW, arm, 0.075, 0.13, gold, { n: 14, w: (k) => 1.25 - 0.55 * k }),
  )), { mat: gold, h: 0.02, name: "wings" });
}

const SKULL = lines([
  [[0.02, 1.66, -0.1], [0.045, 1.5, 0.52], [0.045, 1.14, 0.98], [0.045, 0.78, 1.24]],
  [[0.02, 1.66, -0.1], [0.27, 1.48, 0.42], [0.42, 1.12, 0.76], [0.5, 0.74, 0.88]],
  [[0.02, 1.66, -0.1], [0.44, 1.44, 0.12], [0.68, 1.08, 0.24], [0.78, 0.7, 0.28]],
  [[0.02, 1.66, -0.1], [0.46, 1.42, -0.24], [0.74, 1.04, -0.28], [0.84, 0.6, -0.32]],
  [[0.02, 1.66, -0.1], [0.36, 1.44, -0.54], [0.6, 1.02, -0.74], [0.74, 0.42, -0.9]],
  [[0.02, 1.66, -0.1], [0.18, 1.47, -0.7], [0.32, 1.02, -1.0], [0.44, 0.24, -1.26]],
  [[0.02, 1.66, -0.1], [0.03, 1.49, -0.76], [0.04, 1.02, -1.1], [0.04, 0.14, -1.42]],
], { flip: true });
const BEVOR = lines([
  [[0.045, 0.52, 1.26], [0.045, 0.16, 1.28], [0.045, -0.2, 1.1], [0.045, -0.5, 0.78]],
  [[0.3, 0.5, 0.98], [0.3, 0.14, 1.0], [0.25, -0.2, 0.86], [0.18, -0.48, 0.6]],
  [[0.56, 0.47, 0.6], [0.54, 0.12, 0.6], [0.45, -0.18, 0.5], [0.34, -0.42, 0.36]],
  [[0.72, 0.44, 0.12], [0.7, 0.1, 0.1], [0.6, -0.14, 0.06], [0.46, -0.34, 0.0]],
  [[0.74, 0.4, -0.34], [0.72, 0.1, -0.34], [0.64, -0.08, -0.32], [0.52, -0.24, -0.3]],
], { su: [0, 0.26, 0.52, 0.78, 1], ku: [3] });
function head(b: Blueprint): void {
  b.frame("neck", add(
    bellowsOf(0.46, -0.4, 0.5, 5), ...[-1, 1].flatMap((s) => [rigscrew([s * 0.4, -0.3, 0.3], [s * 0.36, 0.62, 0.36], 0.07), rigscrew([s * 0.34, -0.3, -0.34], [s * 0.3, 0.6, -0.4], 0.07)]),
  ), { mat: rubber, h: 0.02, name: "neck" });
  const dome = SKULL.skin({ u: run(0, 1, 20), v: [[0], [0.18], [0.36], [0.54], [0.7], [0.86], [0.93, 1], [1]], t: 0.08, ink: () => white, back: dark, edge: gold, lip: 0.015 });
  b.armor("head", both(dome), { mat: white, h: 0.02, name: "skull" });
  const crest = (y0: number): Dot[] => {
    const over = [...run(1, 0.02, 9).map(([v]) => SKULL.at(0, v)), ...run(0.02, 1, 10).map(([v]) => SKULL.at(1, v))];
    const n = over.length, high = (i: number): number => 0.05 + 0.11 * Math.sin((i / (n - 1)) * Math.PI) ** 0.8;
    const out = over.map((p, i): Dot => {
      const a = over[Math.max(0, i - 1)]!, c = over[Math.min(n - 1, i + 1)]!, l = Math.hypot(c[2] - a[2], c[1] - a[1]);
      return [p[2] - ((c[1] - a[1]) / l) * high(i) * -1, p[1] - ((c[2] - a[2]) / l) * high(i)];
    });
    return [...out, ...over.slice().reverse().map((p): Dot => [p[2] * 0.93, p[1] - y0])];
  };
  b.armor("head", paint(extrude(poly(crest(0.08)), "x", -0.05, 0.05, 0.015), gold), { mat: gold, h: 0.02, name: "comb" });
  b.armor("head", both(BEVOR.skin({ u: run(0, 1, 16), v: [[0], [0.12, 1], [0.32], [0.52], [0.74, 1], [0.8, 1], [1]], t: 0.08, ink: (_, v) => (v < 0.12 ? white : v < 0.74 ? white : v < 0.8 ? gold : red), back: dark, edge: gold, lip: 0.015 })), { mat: white, h: 0.02, name: "bevor" });
  const jaw = run(0, 1, 10).map(([v]) => BEVOR.at(0, v));
  b.frame("head", paint(extrude(poly([...jaw.map((p): Dot => [p[2] + 0.06, p[1]]), ...jaw.slice().reverse().map((p): Dot => [p[2] - 0.08, p[1]])]), "x", -0.055, 0.055, 0.012), gold), { mat: gold, h: 0.02, name: "beakhead" });
  b.armor("head", paint(ribbed([octa(-0.3, 0.62, 0.44, 0.44, 0.5, 0.05), octa(0.2, 0.98, 0.6, 0.6, 0.8, 0.0), octa(0.62, 1.02, 0.62, 0.62, 0.95, 0.0), octa(1.05, 0.72, 0.52, 0.52, 0.86, 0.0)]).body(), dark), { mat: dark, h: 0.03, name: "head core" });
  const sight = (s: number): V3 => {
    const a = mix(-1.02, 1.02, s);
    return [Math.sin(a) * 0.62, 0.625, 0.34 + Math.cos(a) * 0.74];
  };
  b.frame("head", patch((u, v) => {
    const p = sight(u);
    return [p[0], p[1] + mix(-0.042, 0.042, v), p[2]];
  }, { u: run(0, 1, 12), v: [[0], [1]], ink: () => eye }), { mat: eye, h: 0.02, name: "sight" });
  b.frame("head", both(add(
    move(turnX(add(turned([[0, -0.2], [0.27, -0.2], [0.27, 0.02, 0.015], [0.24, 0.06, 0.015], [0, 0.06]], navy), move(pulley(0.2, 0.12, gold, mahogany), 0, 0.1, 0))), 0.86, 0.5, -0.1),
    ...[0, 1, 2].flatMap((i) => [0, 1].map((j) => lie(paint(box(0.022, 0.014, 0.062, 0.006), dark), BEVOR.spot(0.2 + i * 0.13, 0.36 + j * 0.2, 0.002)))),
    ...[0.12, 0.3, 0.48, 0.66, 0.84].map((u) => lie(nut(0.026), SKULL.spot(u, 0.9, 0.002))),
  )), { mat: gold, h: 0.016, name: "pivots" });
  masthead(b);
}

function masthead(b: Blueprint): void {
  const foot: V3 = [0, 1.62, -0.28], top: V3 = [0, 3.36, -0.86], way = unit(sub(top, foot)), l = Math.hypot(...sub(top, foot));
  const up = (t: number): V3 => step(foot, way, t * l), yard = up(0.52), arm = 1.05;
  b.frame("head", add(
    aim(add(turned([[0, -0.1], [0.095, -0.1], [0.085, l * 0.5], [0.05, l], [0, l]], spruce), turned([[0, -0.1], [0.17, -0.1, 0.02], [0.17, 0.05, 0.02], [0.12, 0.12, 0.02], [0, 0.12]], gold), turned([[0, l - 0.02], [0.09, l - 0.02, 0.015], [0.09, l + 0.05, 0.015], [0.04, l + 0.08], [0.1, l + 0.17, 0, 0.02], [0, l + 0.26]], gold), move(whip(0.082, 0.16, 3, cord), 0, l * 0.3, 0), turned([[0.05, l * 0.52 - 0.08], [0.115, l * 0.52 - 0.08, 0.015], [0.115, l * 0.52 + 0.08, 0.015], [0.05, l * 0.52 + 0.08]], gold)), way, foot),
    ...[1, -1].map((s) => add(
      paint(tube([yard, [s * arm, yard[1] + 0.1, yard[2] - 0.12]], 0.062, { taper: 0.036 }), spruce), aim(turned([[0, -0.07], [0.058, -0.07, 0.01], [0.058, 0.05, 0.015], [0, 0.07]], gold), unit([s, 0.08, -0.1]), [s * arm, yard[1] + 0.1, yard[2] - 0.12]),
      fine(paint(add(tube([[s * (arm - 0.05), yard[1] + 0.1, yard[2] - 0.11], step(foot, way, l * 0.95)], 0.016), tube([[s * (arm - 0.05), yard[1] + 0.1, yard[2] - 0.11], [s * 0.84, 0.6, -0.2]], 0.016)), cord), 1),
    )),
  ), { mat: spruce, h: 0.02, name: "mast" });
  const hoist = [up(0.94), up(0.6)] as const;
  b.frame("head", patch((u, v) => {
    const k = Math.max(0, u), p: V3 = [mix(hoist[0][0], hoist[1][0], v), mix(hoist[0][1], hoist[1][1], v), mix(hoist[0][2], hoist[1][2], v)], tail = k > 0.62 ? (k - 0.62) / 0.38 : 0, w = (v - 0.5) * (1 + 0.55 * tail);
    return [p[0] + 0.17 * Math.sin(k * 7.2) * Math.min(1, k * 2.2) + (v - 0.5) * 0.12 * k, mix(p[1], (hoist[0][1] + hoist[1][1]) / 2 + w * 0.5 * (1 - 0.25 * k), Math.min(1, k * 3)) - 0.62 * k * k + 0.08 * Math.sin(k * 6), p[2] - 2.3 * k * (1 - 0.16 * k) + (tail ? 0.34 * tail * (1 - Math.min(1, Math.abs(v - 0.5) * 2)) * 2 : 0)];
  }, { u: run(0, 1, 22), v: [[0], [0.18, 1], [0.38, 1], [0.5], [0.62, 1], [0.82, 1], [1]], t: 0.05, twin: true, lip: 0, ink: (_, v) => (v > 0.38 && v < 0.62 ? canvas : redcloth) }), { mat: redcloth, h: 0.02, name: "pennant" });
}

const flipZ = (s: Solid): Solid => turn(flip(s), 0, Math.PI, 0);
const STERN = lines([
  [[0.04, 0.6, 0.98], [0.04, 0.2, 1.06], [0.04, -0.24, 1.04], [0.04, -0.62, 0.9]],
  [[0.5, 0.64, 1.2], [0.5, 0.2, 1.31], [0.5, -0.28, 1.28], [0.5, -0.74, 1.1]],
  [[1.0, 0.73, 1.32], [1.0, 0.28, 1.42], [1.0, -0.2, 1.37], [1.0, -0.7, 1.14]],
  [[1.5, 0.88, 1.27], [1.52, 0.48, 1.33], [1.52, 0.08, 1.2], [1.5, -0.4, 0.84]],
  [[2.0, 1.1, 1.06], [2.03, 0.78, 1.06], [2.02, 0.48, 0.86], [1.98, 0.12, 0.44]],
  [[2.42, 1.36, 0.72], [2.48, 1.14, 0.68], [2.47, 0.94, 0.48], [2.4, 0.72, 0.06]],
], { su: [0, 0.2, 0.4, 0.6, 0.81, 1], flip: true });
const lantern = (lens: number): Solid => add(
  turned([[0, -0.12], [0.1, -0.12], [0.07, 0.04, 0.02], [0.19, 0.1, 0.02], [0.22, 0.16, 0.012], [0, 0.16]], gold), turned([[0, 0.14], [0.15, 0.14], [0.19, 0.52], [0, 0.52]], lens), fine(around(paint(tube([[0, 0.14, 0.165], [0, 0.52, 0.205]], 0.022), gold), "y", 6), 1),
  turned([[0, 0.5], [0.25, 0.5, 0.012], [0.25, 0.555, 0.012], [0.14, 0.68, 0.03], [0.065, 0.73], [0.095, 0.79, 0.03], [0.05, 0.86, 0.02], [0, 0.87]], gold),
);
function shoulder(b: Blueprint): void {
  const us = run(0, 1, 18), pair = (s: Solid): Solid => add(s, flipZ(s));
  const paintwork = (_: number, v: number): number => (v < 0.09 ? white : v < 0.14 ? gold : v < 0.66 ? white : v < 0.72 ? navy : red);
  b.armor("pauldron", pair(STERN.skin({ u: us, v: [[0], [0.09, 1], [0.14, 1], [0.26], [0.4], [0.54], [0.66, 1], [0.72, 1], [0.86], [1]], t: 0.1, ink: paintwork, back: inner, edge: gold, lip: 0.02 })), { mat: white, name: "counter" });
  const belly = (u: number, w: number): V3 => {
    const p = STERN.at(mix(0.64, 1, u), 1), q = Math.min(1, Math.max(-1, w * 2 - 1));
    return [p[0] + 0.02, p[1] - 0.06 * (1 - q * q) * (1 - u), p[2] * (w * 2 - 1)];
  };
  b.armor("pauldron", patch(belly, { u: run(0, 1, 7), v: [[0], [0.25], [0.5, 3], [0.75], [1]], t: 0.08, ink: () => red, back: inner, lip: 0 }), { mat: red, name: "counter keel" });
  const side = run(0, 1, 7).map(([v]) => STERN.at(1, v));
  b.armor("pauldron", paint(extrude(poly([...side.map((p): V2 => [p[2] * 0.98, p[1]]), ...side.slice().reverse().map((p): V2 => [-p[2] * 0.98, p[1]])]), "x", 2.3, 2.5), mahogany), { mat: mahogany, name: "transom" });
  const deck = (u: number, w: number): V3 => {
    const p = STERN.at(u, 0.07, -0.06), k = w * 2 - 1;
    return [p[0], p[1] + 0.12 * (1 - Math.min(1, k * k)), p[2] * k];
  };
  b.frame("pauldron", patch(deck, { u: run(0, 1, 12), v: [[0], [0.09, 1], [0.3], [0.5], [0.7], [0.91, 1], [1]], flip: true, ink: (_, w) => (w < 0.09 || w > 0.91 ? mahogany : teak) }), { mat: teak, name: "shoulder deck" });
  b.frame("pauldron", pair(cap(STERN, "top", mahogany, { t: 0.1, over: 0.055, high: 0.07, deep: 0.02 })), { mat: mahogany, h: 0.02, name: "shoulder rail" });
  for (const [bone, lens, k] of [["pauldronL", port, 1], ["pauldronR", star, -1]] as const) b.frame(bone, move(lantern(lens), k * 2.36, 1.36, 0), { mat: gold, h: 0.018, name: "stern lantern" });
}

const DEG = Math.PI / 180;
const lapped = (l: Lines, n: number, coat: (i: number) => number, o: { edge?: number; from?: number; to?: number; t?: number; low?: number; lift?: number; lap?: number; u?: readonly Stop[]; rim?: number } = {}): Solid => {
  const from = o.from ?? 0, to = o.to ?? 1, t = o.t ?? 0.08, low = o.low ?? 0, lift = o.lift ?? 0.09, lap = o.lap ?? 0.16, us = o.u ?? run(0, 1, 16);
  return add(...Array.from({ length: n }, (_, i) => {
    const a = mix(from, to, i / n) - (i ? (lap * (to - from)) / n : 0), c = mix(from, to, (i + 1) / n);
    const part = l.part((u, w) => [u, mix(a, c, w), low + lift * w]);
    return add(part.skin({ u: us, v: [[0], [0.34], [0.68], [1]], t, ink: () => coat(i), back: dark, edge: coat(i), lip: 0.01 }), fine(cap(part, "foot", o.edge ?? gold, { t, over: 0.022, high: 0.03, deep: o.rim ?? 0.05, n: us.length - 1 }), 1));
  }));
};
const wrap = (rows: readonly (readonly [y: number, r: number])[][], angles: readonly number[], x = 0, z = 0, kx = 1): V3[][] => angles.map((a, i) => rows.map((r) => {
  const [y, q] = r[i]!;
  return [x + Math.sin(a * DEG) * q * kx, y, z + Math.cos(a * DEG) * q] as V3;
}));

const UPARM = ribbed([octa(-0.3, 0.5, 0.5, 0.42, 0.5), octa(-0.85, 0.62, 0.62, 0.46, 0.6), octa(-1.5, 0.6, 0.6, 0.46, 0.57), octa(-2.12, 0.45, 0.45, 0.4, 0.43)]);
const FORE = ribbed([octa(-0.34, 0.46, 0.46, 0.44, 0.46), octa(-0.9, 0.56, 0.54, 0.5, 0.56), octa(-1.6, 0.54, 0.52, 0.48, 0.54), octa(-2.32, 0.42, 0.42, 0.4, 0.42)]);
const CUFF = [-52, -20, 20, 58, 90, 122, 160, 200, 232];
const GAUNT = lines(wrap([
  [[-0.62, 0.62], [-0.56, 0.68], [-0.48, 0.76], [-0.16, 0.9], [0.5, 1.08], [-0.16, 0.9], [-0.48, 0.76], [-0.56, 0.68], [-0.62, 0.62]],
  [[-0.98, 0.6], [-0.94, 0.65], [-0.9, 0.7], [-0.76, 0.79], [-0.5, 0.9], [-0.76, 0.79], [-0.9, 0.7], [-0.94, 0.65], [-0.98, 0.6]],
  [[-1.55, 0.57], [-1.55, 0.6], [-1.55, 0.62], [-1.5, 0.67], [-1.42, 0.74], [-1.5, 0.67], [-1.55, 0.62], [-1.55, 0.6], [-1.55, 0.57]],
  [[-2.26, 0.5], [-2.28, 0.51], [-2.3, 0.52], [-2.32, 0.56], [-2.36, 0.6], [-2.32, 0.56], [-2.3, 0.52], [-2.28, 0.51], [-2.26, 0.5]],
], CUFF, 0.02), { su: CUFF.map((a) => (a + 52) / 284), ku: [4], flip: true });
function arm(b: Blueprint): void {
  b.frame("shoulder", add(paint(ball(0.62), frame), cylm(0.32, -2.5, -0.3, frame), aim(move(pulley(0.44, 0.16), 0, 0.06, 0), [1, 0, 0], [0.56, 0, 0])), { mat: frame, name: "shoulder joint" });
  const top = lines([-1, -0.5, 0, 0.5, 1, 1.5, 2, 2.5, 3].map((k) => [[-0.42], [-0.9], [-1.5], [-2.02]].map(([y], j): V3 => {
    const a = (k * Math.PI) / 2, r = [0.6, 0.68, 0.64, 0.52][j]!;
    return [Math.sin(a) * r * (a > 0 && a < Math.PI ? 1 : 0.76), y!, Math.cos(a) * r * 0.98];
  })), { flip: true });
  b.armor("shoulder", add(paint(UPARM.body({ out: -0.05 }), dark), lapped(top, 3, (i) => (i === 2 ? navy : white), { u: run(0, 1, 28), lift: 0.08, low: 0.0 })), { mat: white, name: "rerebrace" });
  b.frame("shoulder", add(...[0, 1].flatMap((i) => [0.32, 0.5, 0.68].map((u) => lie(nut(0.028), top.spot(u, 0.12 + i * 0.33, 0.03 + (i ? 0.0 : 0.0)))))), { mat: steel, h: 0.018, name: "arm rivets" });

  b.frame("elbow", add(turnX(cylm(0.4, -0.44, 0.44, frame)), ...[1, -1].map((s) => aim(pulley(0.42, 0.15), [s, 0, 0], [s * 0.46, 0, 0])), cylm(0.3, -2.62, -0.2, frame)), { mat: frame, name: "elbow joint" });
  const us = run(0, 1, 28);
  b.armor("elbow", add(
    GAUNT.skin({ u: [...us.slice(0, 14), [0.5, 3], ...us.slice(15)], v: [[0], [0.12], [0.24], [0.36], [0.5], [0.64], [0.72, 1], [0.76, 1], [0.88], [1]], t: 0.08, ink: (_, v) => (v > 0.76 ? red : v > 0.72 ? gold : white), back: inner, edge: gold, lip: 0.01 }),
    paint(FORE.body({ out: -0.02 }), navy),
  ), { mat: white, name: "gauntlet" });
  b.frame("elbow", add(
    cap(GAUNT, "top", gold, { t: 0.08, over: 0.035, high: 0.05, deep: 0.05, n: 34 }), cap(GAUNT, "foot", gold, { t: 0.08, over: 0.03, high: 0.03, deep: 0.05, n: 28 }),
    ...(["fore", "aft"] as const).map((s) => cap(GAUNT, s, gold, { t: 0.08, over: 0.02, high: 0.03, deep: 0.04, n: 10 })),
    bead(GAUNT, (s) => [0.5, mix(0.02, 0.7, s)], 0.075, 0.06, mahogany, { n: 12, w: (s) => 1.1 - 0.45 * s }),
    ...[0.24, 0.76].flatMap((u) => [lie(cleat(0.17, bronze), GAUNT.spot(u, 0.4, 0.0)), fine(lie(paint(add(tube([[-0.07, 0.07, 0.1], [0.08, 0.1, 0], [-0.07, 0.07, -0.1]], 0.026), tube([[0.07, 0.07, 0.1], [-0.08, 0.1, 0], [0.07, 0.07, -0.1]], 0.026)), cord), GAUNT.spot(u, 0.4, 0.0)), 1)]),
    ...[-0.9, -1.7].map((y) => pin(FORE, louvre(0.17, 0.24, 4, frame), y, 6)),
  ), { mat: gold, h: 0.016, name: "gauntlet trim" });
  hand(b, { k: 1.06, mat: frame, back: white, pad: rubber, knuckle: gold });
}

const BELLY = lines([
  [[0.03, 0.96, 0.9], [0.03, 0.56, 0.98], [0.03, 0.08, 1.12]],
  [[0.4, 0.96, 0.76], [0.42, 0.56, 0.83], [0.46, 0.1, 0.94]],
  [[0.7, 0.96, 0.42], [0.76, 0.56, 0.46], [0.84, 0.14, 0.52]],
  [[0.82, 0.96, 0.02], [0.88, 0.56, 0.02], [0.96, 0.18, 0.04]],
], {});
function waist(b: Blueprint): void {
  b.frame("waist", add(
    turned([[0, -0.4], [0.62, -0.4], [0.6, 1.25], [0, 1.25]], spruce), ...[0.2, 0.92].map((y) => turned([[0.54, y - 0.08], [0.66, y - 0.08, 0.015], [0.68, y, 0.02], [0.66, y + 0.08, 0.015], [0.54, y + 0.08]], bronze)),
    turned([[0.5, -0.2], [0.92, -0.2, 0.02], [0.84, -0.02, 0.05], [0.66, 0.12, 0.02], [0.5, 0.12]], canvas), move(whip(0.66, 0.12, 2, cord), 0, 0.13, 0), fine(paint(around(move(box(0.1, 0.12, 0.05, 0.02), 0, 1.04, 0.65), "y", 10), mahogany), 1),
    ...[1, -1].flatMap((s) => [rigscrew([s * 0.74, -0.16, -0.5], [s * 0.72, 1.26, -0.56], 0.11), rigscrew([s * 0.32, -0.16, -0.86], [s * 0.3, 1.26, -0.84], 0.11), rigscrew([s * 0.96, -0.12, -0.12], [s * 0.84, 1.26, -0.14], 0.11)]),
  ), { mat: spruce, h: 0.02, name: "mast heel" });
  b.armor("waist", both(lapped(BELLY, 3, (i) => (i === 1 ? white : white), { u: run(0, 1, 10), lift: 0.07, low: 0, t: 0.08 })), { mat: white, name: "plackart" });
  const spine = run(0, 1, 6).map(([v]) => BELLY.at(0, v));
  b.frame("waist", add(
    paint(extrude(poly([...spine.map((p): Dot => [p[2] + 0.12, p[1]]), ...spine.slice().reverse().map((p): Dot => [p[2] - 0.05, p[1]])]), "x", -0.055, 0.055, 0.012), gold), both(add(...[0.28, 0.6, 0.88].flatMap((u) => [0.16, 0.48, 0.8].map((v) => lie(nut(0.028), BELLY.spot(u, v, 0.03)))))),
  ), { mat: gold, h: 0.018, name: "plackart ridge" });
}

const furl = (nu: number, nv: number): Solid => patch((u, v) => {
  const a = u * TAU, t = v * TAU, tie = Math.abs(((a / TAU) * 9 + 0.5) % 1 - 0.5) * 2, q = 0.27 * (0.78 + 0.22 * Math.sqrt(Math.max(0, 1 - (1 - tie) ** 6))) * (1 + 0.1 * Math.sin(a * 4 + t * 3) * Math.max(0, Math.cos(t) + 0.4));
  const r = 1 + (Math.cos(t) * q) / 1.1;
  return [Math.sin(a) * 1.16 * r, 0.72 + Math.sin(t) * q * 0.94 - 0.05 * Math.cos(a), Math.cos(a) * 1.02 * r - 0.02];
}, { u: run(0, 1, nu), v: run(0, 1, nv), ring: true });
const SEATED = ribbed([octa(-0.95, 0.42, 0.42, 0.42, 0.42), octa(-0.4, 0.72, 0.66, 0.66, 0.72), octa(0.2, 0.9, 1.02, 1.02, 0.86), octa(0.8, 0.92, 1.06, 1.06, 0.88)]);
function hips(b: Blueprint): void {
  b.armor("pelvis", paint(SEATED.body(), frame), { mat: frame, h: 0.03, name: "pelvis core" });
  b.frame("pelvis", add(paint(apart(furl(72, 10), furl(36, 7), furl(18, 5)), canvas), ...Array.from({ length: 9 }, (_, i) => {
    const a = ((i + 0) / 9) * TAU, c: V3 = [Math.sin(a) * 1.16, 0.72 - 0.05 * Math.cos(a), Math.cos(a) * 1.02 - 0.02], d = unit([Math.cos(a) * 1.16, 0, -Math.sin(a) * 1.02]);
    return fine(aim(add(...[-0.05, 0.05].map((y) => move(ring(0.235, 0.036, "y"), 0, y, 0))), d, c), 1);
  })), { mat: canvas, h: 0.02, name: "furled sail" });
  b.frame("pelvis", both(add(paint(tube([[0.6, -0.4, 0], [1.3, -0.4, 0]], 0.36), frame), aim(turned([[0.3, 0], [0.54, 0, 0.02], [0.54, 0.12, 0.02], [0.3, 0.12]], bronze), [1, 0, 0], [0.72, -0.4, 0]))), { mat: frame, name: "hip trunnions" });
  const fauld = lines([
    [[0.02, 0.5, 1.24], [0.02, 0.0, 1.26], [0.02, -0.5, 1.12], [0.02, -1.12, 0.86]],
    [[0.18, 0.5, 1.2], [0.2, 0.02, 1.2], [0.19, -0.42, 1.06], [0.12, -0.96, 0.84]],
    [[0.34, 0.5, 1.1], [0.38, 0.04, 1.08], [0.33, -0.36, 0.96], [0.2, -0.8, 0.8]],
  ], {});
  b.armor("pelvis", both(lapped(fauld, 3, (i) => (i === 2 ? red : white), { u: run(0, 1, 4), lift: 0.06, low: 0, t: 0.1 })), { mat: white, name: "fauld" });
  const keel = run(0, 1, 8).map(([v]) => fauld.at(0, v));
  b.frame("pelvis", paint(extrude(poly([...keel.map((p): Dot => [p[2] + 0.12, p[1]]), ...keel.slice().reverse().map((p): Dot => [p[2] - 0.06, p[1]])]), "x", -0.05, 0.05, 0.012), gold), { mat: gold, h: 0.018, name: "fauld ridge" });
}

const tasset = (w: readonly number[], y: readonly number[], z: readonly number[], bulge: number, dip: number): Lines => lines([-1, -0.5, 0, 0.5, 1].map((k) => y.map((h, j): V3 => {
  const s = j / (y.length - 1);
  return [w[j]! * k, h - dip * (1 - Math.abs(k)) * s ** 1.5, z[j]! + bulge * (1 - Math.abs(k) ** 1.5)];
})), { ku: [2], flip: true });
const scales = (l: Lines, n: number, tip: number): Solid => lapped(l, n, (i) => (i === n - 1 ? red : i === n - 2 ? white : white), { u: folds(10, 0.5), lift: 0.08, low: 0, t: 0.08, lap: tip });
function skirts(b: Blueprint): void {
  const front = tasset([0.5, 0.62, 0.66, 0.56, 0.4], [0.34, -0.4, -1.15, -1.9, -2.4], [0.1, 0.22, 0.32, 0.4, 0.44], 0.2, 0.34);
  const trimOf = (l: Lines): Solid => add(...(["fore", "aft"] as const).map((s) => cap(l.part((u, v) => [u, v, 0.06]), s, gold, { t: 0.12, over: 0.03, high: 0.03, deep: 0.05, n: 14 })), ...[0.24, 0.76].flatMap((u) => [0.08, 0.34, 0.6].map((v) => lie(nut(0.03), l.spot(u, v, 0.03)))));
  b.armor("skirtF", scales(front, 4, 0.16), { mat: white, name: "tasset" });
  b.frame("skirtF", add(trimOf(front), move(turnX(cylm(0.13, -0.46, 0.46, frame)), 0, 0.12, 0), ...[-0.26, 0.26].map((x) => paint(move(box(0.07, 0.95, 0.05, 0.02), x, -0.9, 0.1), frame))), { mat: gold, h: 0.018, name: "tasset trim" });
  const flank = tasset([0.7, 0.84, 0.92, 0.8, 0.56], [0.36, -0.45, -1.3, -2.1, -2.68], [0.2, 0.34, 0.46, 0.54, 0.58], 0.2, 0.36), out = (s: Solid): Solid => turn(s, 0, Math.PI / 2, 0);
  b.armor("skirtS", out(scales(flank, 4, 0.16)), { mat: white, name: "side tasset" });
  b.frame("skirtS", out(add(trimOf(flank), move(turnX(cylm(0.16, -0.5, 0.5, frame)), 0, 0.12, 0.04), ...[-0.34, 0.34].map((x) => paint(move(turn(box(0.08, 1.0, 0.05, 0.02), -0.12, 0, 0), x, -0.95, 0.24), frame)))), { mat: gold, h: 0.018, name: "side tasset trim" });
  transom(b);
}
function transom(b: Blueprint): void {
  const W = [0.84, 1.1, 1.14, 0.92, 0.42], Y = [0.42, 0.0, -0.5, -1.05, -1.62], Z = [-0.22, -0.4, -0.54, -0.62, -0.62];
  const board = lines([1, 0.5, 0, -0.5, -1].map((k) => Y.map((y, j): V3 => [W[j]! * k, y - 0.1 * (1 - k * k) * (j < 2 ? -1 : 0.4), Z[j]! - 0.14 * (1 - k * k)])), { flip: true });
  b.armor("skirtB", board.skin({ u: run(0, 1, 14), v: down([0, 0.15, 0.3, 0.45, 0.6, 0.75, 0.9, 1], []), t: 0.14, ink: () => mahogany, back: dark, edge: gold, lip: 0.01 }), { mat: mahogany, name: "transom" });
  const inside = board.part((u, v) => [mix(0.075, 0.925, u), mix(0.075, 0.9, v), 0.0]);
  b.frame("skirtB", add(
    ...(["top", "foot", "fore", "aft"] as const).flatMap((s) => [cap(board, s, white, { t: 0.14, over: 0.05, high: 0.08, deep: 0.05, n: 18 }), cap(inside, s, gold, { t: -0.05, over: 0.055, high: 0.02, deep: 0.02, n: 18 })]),
    inscribe(board, "HALYARD", { u: 0.5, v: 0.31, h: 0.27, w: 0.028, high: 0.035, gap: 0.24, lean: (x) => 0.05 * x * x }, gold),
    inscribe(board, "ORVELKA", { u: 0.5, v: 0.52, h: 0.15, w: 0.016, high: 0.028, gap: 0.42, lean: (x) => 0.05 * x * x }, gold), ...[0.27, 0.73].map((u) => leaf(board, [u - 0.05, 0.4], [u + 0.05, 0.4], 0.03, 0.03, gold, { n: 6 })),
  ), { mat: gold, h: 0.018, name: "transom mouldings" });
  const blade: Dot[] = [[-0.66, -1.36], [-0.86, -1.3, 0.05], [-1.16, -1.86, 0.15], [-1.24, -2.42, 0.12], [-1.06, -2.8, 0.08], [-0.74, -2.72, 0.05], [-0.62, -2.0]];
  b.armor("skirtB", meet(paint(extrude(poly(blade), "x", -0.07, 0.07, 0.02), white), half(0, -1, 0, 2.2)), { mat: white, h: 0.02, name: "rudder" });
  b.armor("skirtB", meet(paint(extrude(poly(blade), "x", -0.07, 0.07, 0.02), red), half(0, 1, 0, -2.2)), { mat: red, h: 0.02, name: "rudder tip" });
  b.frame("skirtB", add(
    paint(cyl(0.075, -2.6, -1.0, "y"), bronze), ...[-1.48, -1.98].map((y) => paint(move(box(0.095, 0.05, 0.2, 0.015), 0, y, -0.76), gold)), paint(tube([[0, -1.05, -0.68], [0, -2.62, -0.66]], 0.06), bronze),
    ...[1, -1].map((s) => aim(bellmouth(0.27, 0.5), [0, -0.88, -0.48], [s * 0.66, -1.66, 0.04])), ...[1, -1].map((s) => paint(tube([[s * 0.46, -0.3, -0.2], [s * 0.66, -1.0, 0.0], [s * 0.66, -1.66, 0.02]], 0.15), frame)),
  ), { mat: bronze, h: 0.02, name: "gudgeons and jets" });
  for (const s of [1, -1]) b.nozzle("skirtB", [s * 0.66, -2.12, -0.21], [0, -0.88, -0.48], 0.24, "back");
}

const HAM = ribbed([octa(0.1, 0.56, 0.58, 0.48, 0.56), octa(-0.7, 0.78, 0.7, 0.52, 0.72), octa(-1.8, 0.76, 0.7, 0.52, 0.7), octa(-3.1, 0.52, 0.5, 0.44, 0.5)]);
const CUISSE_A = [-78, -40, 0, 42, 84, 128];
const CUISSE = lines(wrap([
  [[-0.72, 0.62], [-0.46, 0.8], [-0.2, 0.95], [0.02, 0.9], [0.14, 0.86], [-0.16, 0.8]],
  [[-1.3, 0.62], [-1.2, 0.88], [-1.14, 1.06], [-1.08, 1.0], [-1.0, 0.95], [-1.1, 0.88]],
  [[-2.1, 0.57], [-2.06, 0.8], [-2.02, 0.98], [-2.0, 0.92], [-1.96, 0.87], [-2.0, 0.8]],
  [[-2.74, 0.52], [-2.84, 0.7], [-2.98, 0.86], [-2.84, 0.8], [-2.74, 0.76], [-2.7, 0.7]],
], CUISSE_A, 0.03), { su: CUISSE_A.map((a) => (a + 78) / 206), ku: [2] });
const KNEE_A = [-72, -36, 0, 36, 72];
const POLEYN = lines(wrap([
  [[0.36, 0.72], [0.66, 0.86], [1.0, 0.94], [0.66, 0.86], [0.36, 0.72]],
  [[0.1, 0.8], [0.2, 1.02], [0.3, 1.26], [0.2, 1.02], [0.1, 0.8]],
  [[-0.2, 0.78], [-0.24, 1.0], [-0.28, 1.26], [-0.24, 1.0], [-0.2, 0.78]],
  [[-0.5, 0.7], [-0.74, 0.84], [-1.06, 0.98], [-0.74, 0.84], [-0.5, 0.7]],
], KNEE_A, 0.02, 0.02, 0.84), { ku: [2] });
const SHANK_A = [-136, -92, -46, 0, 46, 92, 136];
const GREAVE = lines(wrap([
  [[-0.42, 0.86], [-0.5, 0.74], [-0.72, 0.76], [-0.94, 0.84], [-0.72, 0.8], [-0.44, 0.82], [-0.3, 0.92]],
  [[-1.2, 1.12], [-1.26, 0.8], [-1.32, 0.8], [-1.4, 0.94], [-1.32, 0.86], [-1.2, 0.92], [-1.12, 1.2]],
  [[-2.2, 0.86], [-2.24, 0.64], [-2.28, 0.68], [-2.32, 0.84], [-2.28, 0.72], [-2.2, 0.74], [-2.14, 0.92]],
  [[-3.3, 0.58], [-3.36, 0.52], [-3.42, 0.6], [-3.52, 0.74], [-3.42, 0.62], [-3.36, 0.58], [-3.3, 0.62]],
], SHANK_A, 0.04, -0.06), { ku: [3] });
const SHANK = ribbed([octa(-0.2, 0.42, 0.44, 0.42, 0.62), octa(-0.9, 0.56, 0.56, 0.52, 1.0), octa(-1.7, 0.54, 0.52, 0.48, 0.98), octa(-2.4, 0.46, 0.46, 0.42, 0.7), octa(-3.3, 0.4, 0.4, 0.38, 0.44)]);

const folds = (n: number, at: number): Stop[] => [...run(0, 1, n).filter(([u]) => Math.abs(u - at) > 0.4 / n), [at, 3] as Stop].sort((a, c) => a[0] - c[0]);
const down = (at: readonly number[], hard: readonly number[]): Stop[] => [...at.filter((v) => hard.every((h) => Math.abs(h - v) > 0.02)).map((v): Stop => [v]), ...hard.map((v): Stop => [v, 1])].sort((a, c) => a[0] - c[0]);
const TIN = [0, 0.12, 0.25, 0.38, 0.5, 0.62, 0.75, 0.88, 1];

function thigh(b: Blueprint): void {
  b.armor("hip", add(
    CUISSE.skin({ u: folds(20, 78 / 206), v: down(TIN, [0.07, 0.86]), t: 0.09, ink: (_, v) => (v > 0.86 ? navy : white), back: inner, edge: gold, lip: 0.01 }), paint(HAM.body({ out: -0.03 }), dark),
  ), { mat: white, name: "cuisse" });
  b.frame("hip", add(
    cap(CUISSE, "top", gold, { t: 0.09, over: 0.03, high: 0.04, deep: 0.05 }), cap(CUISSE, "foot", gold, { t: 0.09, over: 0.03, high: 0.04, deep: 0.05 }), cap(CUISSE, "fore", gold, { t: 0.09, over: 0.02, high: 0.03, deep: 0.04, n: 10 }), cap(CUISSE, "aft", gold, { t: 0.09, over: 0.02, high: 0.03, deep: 0.04, n: 10 }),
    bead(CUISSE, (s) => [mix(0, 1, s), 0.86], 0.03, 0.035, gold, { n: 22 }),
    ...[0.12, 0.24, 0.52, 0.66, 0.8, 0.92].map((u) => lie(nut(0.03), CUISSE.spot(u, 0.93, 0.0))),
  ), { mat: gold, h: 0.018, name: "cuisse trim" });
  const chart = CUISSE.part((u, v) => [mix(0.6, 0.86, u), mix(0.2, 0.7, v), 0.0]);
  b.frame("hip", add(
    chart.skin({ u: run(0, 1, 6), v: run(0, 1, 6), t: 0.05, out: 0.03, ink: () => mahogany, edge: mahogany, lip: 0.01 }),
    ...(["top", "foot", "fore", "aft"] as const).map((s) => cap(chart, s, gold, { t: -0.02, over: 0.045, high: 0.02, deep: 0.03, n: 8 })),
    lie(cleat(0.2, bronze), chart.spot(0.5, 0.5, 0.03)), ...[0.12, 0.88].flatMap((u) => [0.08, 0.92].map((v) => lie(nut(0.028), chart.spot(u, v, 0.032)))),
  ), { mat: mahogany, h: 0.018, name: "cleat board" });
  b.frame("hip", add(
    paint(ball(0.62), frame), aim(move(pulley(0.5, 0.18), 0, 0.03, 0), [1, 0, 0], [0.6, 0, 0]), cylm(0.34, -3.62, -2.9, frame),
    ...[-0.24, 0.24].map((x) => rigscrew([x, -0.9, -0.74], [x * 0.9, -2.72, -0.6], 0.1)), ...[-0.86, -2.76].map((y) => paint(move(box(0.44, 0.09, 0.14, 0.03), 0, y, y > -2 ? -0.7 : -0.52), frame)),
  ), { mat: frame, name: "hip joint" });
}

function shin(b: Blueprint): void {
  b.frame("knee", add(turnX(cylm(0.46, -0.5, 0.5, frame)), ...[1, -1].map((s) => aim(pulley(0.48, 0.18), [s, 0, 0], [s * 0.54, 0, 0])), cylm(0.32, -3.7, -0.1, frame)), { mat: frame, name: "knee joint" });
  b.armor("knee", POLEYN.skin({ u: folds(14, 0.5), v: down(TIN, [0.8]), t: 0.09, ink: () => navy, back: dark, edge: gold, lip: 0.01 }), { mat: navy, name: "poleyn" });
  b.frame("knee", add(
    ...(["top", "foot", "fore", "aft"] as const).map((s) => cap(POLEYN, s, gold, { t: 0.09, over: 0.03, high: 0.04, deep: 0.05, n: 14 })), bead(POLEYN, (s) => [0.5, mix(0.0, 1, s)], 0.06, 0.06, gold, { n: 12 }),
  ), { mat: gold, h: 0.018, name: "poleyn trim" });
  b.armor("knee", add(
    GREAVE.skin({ u: folds(24, 0.5), v: down(TIN, [0.66, 0.7]), t: 0.09, ink: (_, v) => (v > 0.7 ? red : v > 0.66 ? navy : white), back: inner, edge: gold, lip: 0.01 }), paint(SHANK.body({ out: -0.02 }), dark),
  ), { mat: white, name: "greave" });
  b.frame("knee", add(
    ...(["top", "foot"] as const).map((s) => cap(GREAVE, s, gold, { t: 0.09, over: 0.03, high: 0.04, deep: 0.05, n: 26 })), ...(["fore", "aft"] as const).map((s) => cap(GREAVE, s, mahogany, { t: 0.09, over: 0.05, high: 0.06, deep: 0.03, n: 14 })),
    bead(GREAVE, (s) => [0.5, mix(0.0, 1, s)], 0.055, 0.06, gold, { n: 16 }),
  ), { mat: gold, h: 0.018, name: "greave trim" });
  skylight(b);
  const JET: V3 = [0.04, -2.3, -0.98], way = unit([0, -0.94, -0.34]);
  b.frame("knee", aim(bellmouth(0.32, 0.56), way, JET), { mat: bronze, h: 0.02, name: "calf jet" });
  b.nozzle("knee", [0.04, -2.85, -1.18], way, 0.28, "leg");
}
const bellmouth = (r: number, l: number, coat: number = navy): Solid => add(
  turned([[0, -0.12], [r * 0.62, -0.12, 0.02], [r * 0.74, 0.0, 0.02], [r * 0.74, l * 0.26, 0.02], [r * 0.9, l * 0.42, 0.06], [r * 1.02, l * 0.92, 0.02], [r * 1.06, l, 0.01], [r * 0.92, l, 0.01], [r * 0.8, l * 0.5], [r * 0.4, l * 0.3], [0, l * 0.3]], coat),
  turned([[r * 0.98, l * 0.84], [r * 1.1, l * 0.86, 0.01], [r * 1.12, l * 1.0, 0.015], [r * 1.02, l * 1.04, 0.015], [r * 0.9, l * 1.02], [r * 0.9, l * 0.96]], gold), turned([[r * 0.7, l * 0.08], [r * 0.84, l * 0.1, 0.01], [r * 0.84, l * 0.22, 0.01], [r * 0.7, l * 0.24]], bronze),
  turned([[r * 0.3, l * 0.34], [r * 0.7, l * 0.42], [r * 0.7, l * 0.46], [r * 0.3, l * 0.38]], heat), turned([[0, l * 0.3], [r * 0.3, l * 0.3], [r * 0.24, l * 0.5], [0, l * 0.82]], bronze),
  fine(paint(around(move(box(0.014, l * 0.22, r * 0.2, 0.004), 0, l * 0.6, r * 0.66), "y", 8), bronze), 1), fine(paint(around(move(box(0.018, l * 0.24, 0.018, 0.005), 0, l * 0.66, r * 1.0), "y", 10), gold), 0),
);
function skylight(b: Blueprint): void {
  const Y0 = -0.62, Y1 = -1.78, X = 0.5;
  const ridge = (y: number): number => -1.36 + 0.2 * ((y - Y0) / (Y1 - Y0)), eave = (y: number): number => ridge(y) + 0.26;
  const pane = (s: number, u: number, v: number, out: number): V3 => {
    const y = mix(Y0, Y1, v), n = unit([s * 0.46, 0, -0.88]);
    return step([0.04 + s * mix(0.045, X, u), y, mix(ridge(y), eave(y), u)], n, out);
  };
  const sash = (s: number): Solid => add(
    patch((u, v) => pane(s, u, v, 0), { u: [[0], [1]], v: run(0, 1, 2), t: 0.06, flip: s < 0, ink: () => glass, edge: mahogany, lip: 0 }),
    ...[0.1, 0.9].map((v) => patch((u, w) => pane(s, u, v + (w - 0.5) * 0.18, 0.05), { u: [[0], [1]], v: [[0], [1]], t: 0.12, flip: s < 0, ink: () => mahogany, edge: mahogany, lip: 0 })), patch((u, v) => pane(s, mix(0.8, 1.04, u), v, 0.05), { u: [[0], [1]], v: run(0, 1, 2), t: 0.12, flip: s < 0, ink: () => mahogany, edge: mahogany, lip: 0 }),
    ...[0.27, 0.42, 0.57, 0.73].map((v) => fine(paint(tube([pane(s, 0.02, v, 0.05), pane(s, 0.84, v, 0.05)], 0.018), gold), 1)),
    patch((u, v) => pane(s, mix(0.3, 0.62, u), mix(0.2, 0.8, v), 0.014), { u: [[0], [1]], v: run(0, 1, 2), flip: s < 0, ink: () => amber }),
  );
  b.frame("knee", add(
    sash(1), sash(-1), paint(tube([[0.04, Y0 + 0.02, ridge(Y0) - 0.03], [0.04, Y1 - 0.02, ridge(Y1) - 0.03]], 0.055), gold),
    paint(loft("y", [[Y0 + 0.03, 0], [Y1 - 0.03, 0]].map(([y]): Slice => ({ at: y!, p: [[0.04 + X, -0.6, 1], [0.04 + X, eave(y!) + 0.04, 1], [0.04, ridge(y!) + 0.04, 1], [0.04 - X, eave(y!) + 0.04, 1], [0.04 - X, -0.6, 1]] })), { c: 0.01 }), mahogany),
  ), { mat: mahogany, h: 0.018, name: "skylight" });
}

const VAMP = lines([
  [[0.03, -0.12, 0.42], [0.26, -0.2, 0.38], [0.44, -0.46, 0.3], [0.56, -0.86, 0.26], [0.6, -1.1, 0.24]],
  [[0.03, -0.36, 0.72], [0.26, -0.42, 0.7], [0.44, -0.62, 0.66], [0.56, -0.92, 0.62], [0.6, -1.1, 0.6]],
  [[0.03, -0.56, 1.06], [0.26, -0.62, 1.05], [0.45, -0.78, 1.03], [0.56, -0.98, 1.0], [0.6, -1.1, 0.98]],
], { flip: false });
const BEAK = lines([
  [[0.03, 0.28, -0.12], [0.3, 0.2, -0.12], [0.5, 0.02, -0.12], [0.6, -0.2, -0.12], [0.6, -0.36, -0.12]],
  [[0.03, 0.14, 0.42], [0.27, 0.08, 0.4], [0.46, -0.06, 0.38], [0.56, -0.22, 0.36], [0.55, -0.36, 0.34]],
  [[0.03, 0.0, 0.96], [0.19, -0.05, 0.92], [0.32, -0.13, 0.88], [0.39, -0.25, 0.84], [0.38, -0.36, 0.8]],
  [[0.03, -0.08, 1.5], [0.05, -0.12, 1.47], [0.07, -0.18, 1.44], [0.08, -0.27, 1.4], [0.07, -0.36, 1.34]],
], {});
const HEEL_A = [-180, -140, -100, -64];
const COUNTER = lines(wrap([
  [[-0.24, 0.74], [-0.3, 0.72], [-0.44, 0.56], [-0.6, 0.6]],
  [[-0.62, 0.92], [-0.64, 0.86], [-0.72, 0.62], [-0.82, 0.64]],
  [[-1.1, 1.06], [-1.1, 0.98], [-1.1, 0.7], [-1.1, 0.68]],
], HEEL_A.map((a) => -a), 0, 0.0, 1), {});
function foot(b: Blueprint): void {
  const cover = (l: Lines, us: Stop[], line: number): Solid => both(l.skin({ u: us, v: down([0, 0.2, 0.4, 0.6, 0.8, 1], [line]), t: 0.08, ink: (_, v) => (v > line ? red : white), back: dark, edge: gold, lip: 0.01 }));
  b.armor("ankle", add(both(lapped(VAMP, 3, () => white, { u: run(0, 1, 6), lift: 0.05, low: 0.0 })), cover(COUNTER, run(0, 1, 12), 0.72)), { mat: white, name: "sabaton" });
  const sole = (pts: Dot[], y0: number, y1: number, mat: number): Solid => paint(extrude(poly(pts), "y", y0, y1, 0.02), mat);
  const ring1 = (k: number): Dot[] => [[0.56 + k, 1.02], [0.6 + k, 0.3, 0.2], [0.6 + k, -0.5, 0.3], [0.4 + k, -1.02 - k, 0.25], [-0.4 - k, -1.02 - k, 0.25], [-0.6 - k, -0.5, 0.3], [-0.6 - k, 0.3, 0.2], [-0.56 - k, 1.02]];
  b.armor("ankle", add(sole(ring1(0.03), -1.2, -1.06, red), sole(ring1(-0.03), -1.34, -1.2, rubber), paint(move(box(0.4, 0.34, 0.6, 0.06), 0, -0.78, 0.1), dark)), { mat: red, name: "sole" });
  b.frame("ankle", add(
    turnX(cylm(0.36, -0.42, 0.42, frame)), ...[1, -1].map((s) => aim(pulley(0.36, 0.14), [s, 0, 0], [s * 0.44, 0, 0])), cylm(0.28, -0.6, 0.1, frame), ...[1, -1].map((s) => rigscrew([s * 0.3, -0.72, -0.62], [s * 0.26, 0.3, -0.42], 0.075)),
    paint(extrude(poly([[-1.0, -0.42, 0.06], [-1.42, -0.3, 0.05], [-1.66, -0.52, 0.12], [-1.6, -1.16, 0.06], [-1.02, -1.16, 0.03]]), "x", -0.05, 0.05, 0.02), red), paint(add(...[-0.52, -0.98].map((y) => move(box(0.075, 0.045, 0.2, 0.015), 0, y, -1.12))), gold),
  ), { mat: frame, name: "ankle joint" });
  b.armor("toe", add(
    cover(BEAK, run(0, 1, 14), 0.76), sole([[0.55, -0.1], [0.56, 0.36, 0.3], [0.38, 0.84, 0.3], [0.06, 1.38, 0.04], [-0.06, 1.38, 0.04], [-0.38, 0.84, 0.3], [-0.56, 0.36, 0.3], [-0.55, -0.1]], -0.4, -0.3, red), sole([[0.5, -0.06], [0.5, 0.36, 0.3], [0.33, 0.8, 0.3], [0.05, 1.28, 0.04], [-0.05, 1.28, 0.04], [-0.33, 0.8, 0.3], [-0.5, 0.36, 0.3], [-0.5, -0.06]], -0.52, -0.4, rubber),
  ), { mat: white, name: "toe" });
  const crest = run(0, 1, 10).map(([u]) => BEAK.at(u, 0));
  b.frame("toe", add(
    paint(extrude(poly([...crest.map((p): Dot => [p[2] + 0.01, p[1] + 0.055]), [1.6, -0.12, 0.03], [1.52, -0.36, 0.03], [1.4, -0.36], ...crest.slice().reverse().map((p): Dot => [p[2] - 0.03, p[1] - 0.05])]), "x", -0.05, 0.05, 0.015), gold),
    both(add(bead(BEAK, (s) => [mix(0.02, 0.97, s), 0.76], 0.028, 0.03, gold, { n: 12 }), ...[0.3, 0.62].map((u) => bead(BEAK, (s) => [u, mix(0.0, 0.74, s)], 0.022, 0.03, gold, { n: 8 })), ...[0.16, 0.46].flatMap((u) => [0.2, 0.52].map((v) => lie(nut(0.026), BEAK.spot(u, v)))))),
  ), { mat: gold, h: 0.018, name: "toe trim" });
}

const pinOf = (l = 0.34): Solid => turned([[0, -l], [0.036, -l, 0.02], [0.046, -0.04], [0.075, 0.0, 0.01], [0.05, 0.05], [0.08, l * 0.55, 0.05], [0.045, l * 0.95], [0.06, l * 1.05, 0.02], [0, l * 1.14]], gold);
const coilOf = (w: number, l: number, coat: number, seed: number): Solid => {
  const loop = (i: number, n: number): Solid => tube(Array.from({ length: n + 1 }, (_, k): V3 => {
    const a = (k / n) * TAU, wob = 1 + 0.12 * Math.sin(seed + i * 2.1), s = Math.sin(a), c = Math.cos(a);
    return [Math.sign(s) * Math.abs(s) ** 0.8 * w * wob * (0.62 + 0.38 * (0.5 - 0.5 * c)) + 0.02 * Math.sin(seed * 3 + i), -l * 0.5 * (1 - c) * (1 + 0.05 * Math.cos(seed + i * 1.7)), -0.05 * i + 0.035 * Math.sin(a * 2 + i)];
  }), 0.044);
  return paint(add(apart(add(...[0, 1, 2, 3].map((i) => loop(i, 22))), add(...[0, 2].map((i) => loop(i, 12))), loop(1, 8)), fine(add(...[-0.07, 0, 0.07].map((y) => move(ring(0.1, 0.042, "y"), 0, -l * 0.24 + y, -0.08))), 1)), coat);
};
function pack(b: Blueprint): void {
  const RY = 2.02, RZ = -2.02;
  b.armor("chest", add(
    paint(loft("y", [[-0.18, 0.86, -1.5], [0.2, 1.06, -1.76], [0.86, 1.06, -1.82], [1.1, 0.96, -1.66]].map(([y, w, z]): Slice => ({ at: y!, p: [[w! - 0.1, -0.9, 1], [w!, -1.0, 1], [w!, z! + 0.16, 1], [w! - 0.18, z!, 1], [-w! + 0.18, z!, 1], [-w!, z! + 0.16, 1], [-w!, -1.0, 1], [-w! + 0.1, -0.9, 1]] })), { c: 0.03, linear: true }), navy),
  ), { mat: navy, name: "engine box" });
  b.frame("chest", add(
    paint(move(box(1.08, 0.05, 0.42, 0.02), 0, 1.12, -1.44), mahogany), paint(move(box(1.1, 0.025, 0.44, 0.01), 0, 1.05, -1.44), gold),
    ...[1, -1].flatMap((s) => [aim(bellmouth(0.46, 0.86), [0, -0.81, -0.58], [s * 0.58, 0.34, -1.6]), aim(turned([[0, -0.3], [0.44, -0.3], [0.46, 0.0, 0.03], [0.36, 0.06], [0, 0.06]], frame), [0, -0.81, -0.58], [s * 0.58, 0.34, -1.6])]),
    paint(tube([[-0.98, 0.93, -1.8], [-0.94, 0.93, -1.95], [0.94, 0.93, -1.95], [0.98, 0.93, -1.8]], 0.035), gold), ...[-0.42, 0.42].map((x) => paint(tube([[x, 0.93, -1.95], [x, 0.93, -1.76]], 0.03), gold)),
    aim(add(turned([[0, -0.1], [0.26, -0.1], [0.24, 0.02, 0.02], [0.15, 0.06, 0.02], [0.13, 0.24], [0.16, 0.34, 0.02], [0.23, 0.38, 0.02], [0.23, 0.46, 0.02], [0.1, 0.48], [0, 0.48]], bronze), move(whip(0.14, 0.15, 3, cord), 0, 0.17, 0), paint(move(box(0.05, 0.03, 0.24, 0.012), 0, 0.5, 0.12), steel), move(turned([[0, 0.46], [0.045, 0.46], [0.05, 0.66, 0.02], [0, 0.68]], mahogany), 0, 0, 0.32)), [0, 0.1, -1], [0, 0.66, -1.8]),
  ), { mat: bronze, h: 0.02, name: "engines and winch" });
  for (const s of [1, -1]) b.nozzle("chest", [s * 0.58, -0.35, -2.1], [0, -0.81, -0.58], 0.44, "back");
  b.frame("chest", add(
    paint(move(box(1.14, 0.075, 0.17, 0.02), 0, RY, RZ), mahogany), ...[1, -1].map((s) => add(
      move(turned([[0, 1.0], [0.13, 1.0], [0.13, 1.3, 0.02], [0.085, 1.42], [0.1, 1.7], [0.085, 1.86], [0.12, 1.94], [0.12, 2.12, 0.02], [0.09, 2.2], [0.14, 2.32, 0.05], [0.1, 2.44, 0.05], [0, 2.46]], gold), s * 1.02, 0, RZ), paint(tube([[s * 1.02, RY, RZ], [s * 1.02, RY + 0.04, -1.2]], 0.075), bronze),
    )),
    ...[-0.72, -0.36, 0, 0.36, 0.72].map((x) => move(pinOf(), x, RY, RZ)), ...([[-0.54, 1.06, cord, 1], [-0.18, 0.92, redcloth, 2.3], [0.18, 1.02, canvas, 3.9], [0.54, 0.94, cord, 5.2]] as const).map(([x, l, coat, seed]) => move(coilOf(0.13, l, coat, seed), x, RY + 0.1, RZ - 0.24)),
  ), { mat: mahogany, h: 0.018, name: "pin rail" });
  b.armor("chest", add(
    move(turnX(turned([[0, -1.5], [0.17, -1.5, 0.02], [0.2, -0.7, 0.02], [0.21, 0], [0.2, 0.7, 0.02], [0.17, 1.5, 0.02], [0, 1.5]], spruce)), 0, 2.78, -1.72), paint(move(box(0.3, 0.26, 0.3, 0.05), 0, 2.72, -1.5), bronze),
  ), { mat: spruce, name: "crosstree" });
  b.frame("chest", add(
    ...[-1.08, -0.4, 0.4, 1.08].map((x) => move(turnX(turned([[0.16, -0.06], [0.225, -0.06, 0.015], [0.225, 0.06, 0.015], [0.16, 0.06]], gold)), x, 2.78, -1.72)), ...[-0.74, 0.74].map((x) => move(turnX(whip(0.205, 0.34, 6, cord)), x, 2.78, -1.72)),
    ...[1, -1].flatMap((s) => [paint(tube([[s * 1.5, 2.78, -1.72], [s * 1.42, 2.78, -1.84], [s * 1.35, 2.75, -1.95]], 0.17), bronze), paint(tube([[s * 1.0, 2.5, -2.28], [s * 0.72, RY + 0.1, RZ - 0.1]], 0.03), cord)]),
  ), { mat: gold, h: 0.02, name: "crosstree bands" });
}

const flax = M.white, madder = M.red;
const REACH: V3 = unit([0.883, 0, -0.469]), TALL: V3 = ((): V3 => {
  const up: V3 = [0.03, 1, 0.07], k = up[0] * REACH[0] + up[2] * REACH[2];
  return unit([up[0] - REACH[0] * k, up[1], up[2] - REACH[2] * k]);
})();
const ABEAM: V3 = [REACH[1] * TALL[2] - REACH[2] * TALL[1], REACH[2] * TALL[0] - REACH[0] * TALL[2], REACH[0] * TALL[1] - REACH[1] * TALL[0]];
const rig = (c: number, y: number, n: number): V3 => [0, 1, 2].map((i) => [0.1, 0, 0.42][i]! + REACH[i]! * c + TALL[i]! * y + ABEAM[i]! * n) as unknown as V3;
const bend = (y: number): number => 0.011 * (y + 2.6) ** 2;
const sailOf = (top: number, tack: number, clew: number, width: (v: number) => number, belly: number, n0: number, seams: number, side: number): Lines => surface((u, v) => {
  const q = Math.min(1, Math.max(0, v)), yL = mix(top, tack, v), yE = mix(top + 0.06, clew, v), w = width(q) - 0.07 * Math.abs(Math.sin(Math.PI * seams * q)) * Math.max(0, u) ** 6, s = Math.sin(Math.PI * Math.min(1, Math.max(0, u)) ** 0.78);
  return rig(bend(yL) + side + u * w, mix(yL, yE, u) - 0.1 * Math.sin(Math.PI * u) * q ** 8, n0 - belly * s * (0.35 + 0.65 * Math.sin(Math.PI * (0.12 + 0.8 * q))) - 0.075 * Math.sin(Math.PI * seams * q) ** 2 * s + 0.3 * u * (0.45 - q));
}, false);
const glideW = (at: readonly number[], w: readonly number[]): ((v: number) => number) => glide(at, w);

const MAINTOP = 3.2, TACK = -8.05, CLEW = -7.45;
const MAIN = sailOf(MAINTOP, TACK, CLEW, glideW([0, 0.1, 0.25, 0.45, 0.65, 0.85, 1], [0.34, 0.98, 1.86, 2.78, 3.36, 3.74, 3.86]), 0.42, 0.2, 6, 0.24);
const JIB = sailOf(0.95, -6.9, -6.0, glideW([0, 0.1, 0.3, 0.6, 0.85, 1], [0.05, 0.48, 1.12, 1.78, 2.14, 2.26]), 0.34, -0.42, 5, 0.1);

function mainsail(b: Blueprint): void {
  const us: Stop[] = [[0], [0.08], [0.18], [0.3], [0.43], [0.56], [0.69], [0.81], [0.9], [0.955, 1], [1]], bands = 12;
  const vs: Stop[] = Array.from({ length: bands * 2 + 1 }, (_, i): Stop => [i / bands / 2, i % 2 ? 0 : 1]);
  const paintOf = (u: number, v: number): number => (u > 0.955 ? redcloth : v < 0.05 || (u > 0.72 && v > 0.93) || (u < 0.2 && v > 0.94) ? flax : Math.floor(v * bands) % 2 ? flax : canvas);
  b.armor("sail", MAIN.skin({ u: us, v: vs, t: 0.055, twin: true, lip: 0, ink: paintOf }), { mat: canvas, name: "mainsail" });
  const at = (u: number, v: number, n: number): V3 => {
    const p = MAIN.at(u, v), m = MAIN.n(u, v);
    return [p[0] + m[0] * n, p[1] + m[1] * n, p[2] + m[2] * n];
  };
  const front = Math.sign(MAIN.n(0.5, 0.5)[2]), rear = -0.085 * front;
  b.frame("sail", add(
    ...[1, 2, 3, 4, 5].flatMap((i) => {
      const v = i / 6;
      return [paint(tube([0.02, 0.2, 0.4, 0.6, 0.8, 1.04].map((u) => at(u, v, rear)), 0.05, { taper: 0.036 }), spruce), fine(aim(turned([[0, -0.08], [0.058, -0.08, 0.01], [0.058, 0.06, 0.02], [0, 0.07]], bronze), REACH, at(1.05, v, rear)), 1)];
    }),
    fine(paint(add(tube(run(0, 1, 24).map(([v]) => at(1.0, v, 0)), 0.035), tube(run(0, 1, 10).map(([u]) => at(u, 1.0, 0)), 0.035)), cord), 1),
    ...[0.075, 0.125].flatMap((dv) => [0.12, 0.27, 0.42, 0.57, 0.72, 0.87].map((u) => fine(paint(tube([at(u, 1 - dv, rear * 0.7), at(u, 1 - dv + 0.006, rear * 1.6), at(u + 0.004, 1 - dv + 0.032, rear * 1.2)], 0.022), cord), 0))),
  ), { mat: spruce, h: 0.02, name: "battens" });
  swallow(b, surface((u, v) => at(u, v, front > 0 ? -0.055 : 0), front > 0));
  spars(b);
}

function swallow(b: Blueprint, l: Lines): void {
  const bird = (out: number, n: number): Solid => {
    const put = (a: V2, c: V2, w: number, o: { bow?: number; peak?: number; blunt?: number }): Solid => leaf(l, a, c, w, 0.014, redcloth, { out, n, ...o });
    return add(
      put([0.44, 0.255], [0.93, 0.165], 0.2, { bow: -0.16, peak: 0.36, blunt: 0.7 }), put([0.4, 0.25], [0.08, 0.1], 0.2, { bow: 0.2, peak: 0.36, blunt: 0.7 }), put([0.3, 0.222], [0.62, 0.31], 0.16, { bow: 0.05, peak: 0.34, blunt: 0.4 }),
      put([0.54, 0.28], [0.86, 0.35], 0.08, { bow: -0.08, peak: 0.2, blunt: 0.9 }), put([0.54, 0.28], [0.66, 0.39], 0.08, { bow: 0.06, peak: 0.2, blunt: 0.9 }),
    );
  };
  b.frame("sail", apart(bird(0.034, 14), bird(0.05, 7), bird(0.09, 4)), { mat: redcloth, h: 0.02, name: "swallow" });
  for (const side of ["sailL", "sailR"]) {
    const sheet = side === "sailL" ? l : surface((u, v) => {
      const p = l.at(u, v);
      return [-p[0], p[1], p[2]];
    }, l.n(0.5, 0.5)[2] * surface((u, v) => l.at(u, v), false).n(0.5, 0.5)[2] > 0);
    const number = (out: number): Solid => brushed(sheet, "01", { u: 0.8, v: 0.752, h: 0.86, w: 0.078, out }, navy);
    b.frame(side, apart(number(0.034), number(0.05), number(0.09)), { mat: navy, h: 0.02, name: "sail number" });
  }
}

function spars(b: Blueprint): void {
  const top = 3.75, foot = -8.85, mastAt = (s: number): V3 => {
    const y = mix(top, foot, s);
    return rig(bend(y), y, 0.24);
  };
  const track = (s: number) => ({ at: mastAt(s), x: REACH, y: ABEAM }), round = (n: number, r: number): V2[] => Array.from({ length: n }, (_, i): V2 => [Math.sin((i / n) * TAU) * r, Math.cos((i / n) * TAU) * r]);
  const thick = (s: number): number => 0.62 + 0.38 * Math.sin(Math.PI * Math.min(1, 0.12 + s * 0.82)), mast = (n: number, m: number): Solid => moulding(track, round(n, 0.225), run(0, 1, m).map((q) => q[0]), spruce, { w: thick });
  const ringAt = (y: number, s: Solid): Solid => aim(s, TALL, rig(bend(y), y, 0.24)), wideAt = (y: number): number => 0.225 * thick((top - y) / (top - foot));
  const cuff = (y: number, h: number, mat: number, more = 0.035): Solid => ringAt(y, turned([[wideAt(y) * 0.8, -h], [wideAt(y) + more, -h, 0.012], [wideAt(y) + more, h, 0.012], [wideAt(y) * 0.8, h]], mat));
  const boom = (s: number): V3 => mix3(rig(bend(-8.35), -8.35, 0.2), rig(4.75, -7.78, 0.06), s), along = unit(sub(boom(1), boom(0))), long = Math.hypot(...sub(boom(1), boom(0)));
  b.armor("sail", add(
    apart(mast(10, 20), mast(8, 8), mast(5, 4)), aim(turned([[0, -0.2], [0.13, -0.2, 0.02], [0.155, long * 0.4], [0.105, long], [0, long]], spruce), along, boom(0)),
  ), { mat: spruce, name: "mast and boom" });
  b.frame("sail", add(
    cuff(3.6, 0.1, gold), ringAt(3.75, turned([[0, 0], [0.12, 0, 0.02], [0.08, 0.1], [0.14, 0.2, 0.05], [0.09, 0.32, 0.04], [0, 0.38]], gold)), ...[1.75, -2.4, -5.6].map((y) => cuff(y, 0.075, gold)), ...[-0.55, 0.62].map((y) => cuff(y, 0.12, bronze, 0.05)), ringAt(-8.85, turned([[0, -0.14], [0.13, -0.14, 0.03], [0.2, -0.02, 0.02], [0.2, 0.2, 0.02], [0, 0.2]], bronze)),
    ...[2.35, 1.05, -1.3, -3.4, -4.5, -6.6, -7.6].map((y) => aim(paint(ring(wideAt(y) + 0.07, 0.036, "y"), mahogany), unit(step(TALL, REACH, -0.12)), step(rig(bend(y), y, 0.24), REACH, 0.03))),
    ...[-3.0, -6.1].map((y) => ringAt(y, whip(wideAt(y) + 0.004, 0.3, 5, cord))),
    ...[0.1, 1.55, 3.05, 4.5].map((d) => aim(turned([[0.08, -0.05], [0.185 - d * 0.012, -0.05, 0.012], [0.185 - d * 0.012, 0.05, 0.012], [0.08, 0.05]], gold), along, step(boom(0), along, d + 0.12))), aim(turned([[0, 0], [0.135, 0, 0.01], [0.145, 0.12, 0.02], [0.08, 0.2, 0.03], [0, 0.21]], gold), along, boom(1)),
    fine(paint(add(tube([rig(bend(3.4), 3.45, 0.46), rig(0.02, 0.6, 0.5)], 0.03), tube([rig(3.6, -7.3, 0.1), rig(4.5, -7.7, 0.12)], 0.028)), cord), 1),
  ), { mat: gold, h: 0.02, name: "spar bands" });
  b.frame("sail", add(woodblock(0.62), paint(tube([[0.02, 0, 0.2], [0.08, -0.35, 0.46], rig(0, -0.55, 0.24)], 0.13), bronze), paint(tube([[0.02, 0, 0.2], [0.1, 0.4, 0.5], rig(0, 0.62, 0.24)], 0.13), bronze)), { mat: mahogany, h: 0.02, name: "halyard block" });
  const DIR = unit([0.35, -0.6, -0.7]);
  for (const [i, s] of [0.5, 0.86].entries()) {
    const at = step(boom(s), [0, -1, 0], 0.18), mouth = step(at, DIR, 0.62);
    b.frame("sail", add(aim(add(bellmouth(0.36, 0.64), turned([[0, -0.52], [0.1, -0.46, 0.06], [0.25, -0.2, 0.1], [0.28, 0.02, 0.03], [0, 0.04]], red), turned([[0.2, -0.16], [0.29, -0.14, 0.01], [0.3, -0.05, 0.01], [0.2, -0.04]], gold)), DIR, at), paint(tube([step(boom(s), along, -0.24), at, step(boom(s), along, 0.24)], 0.09), bronze)), { mat: navy, h: 0.02, name: `boom jet${i}` });
    b.nozzle("sail", mouth, DIR, 0.32, "sail");
  }
}
const mix3 = (a: V3, c: V3, t: number): V3 => [mix(a[0], c[0], t), mix(a[1], c[1], t), mix(a[2], c[2], t)];
const woodblock = (r: number): Solid => {
  const cheek = (k: number): V2[] => Array.from({ length: 16 }, (_, i): V2 => [Math.sin((i / 16) * TAU) * r * 0.56 * k, Math.cos((i / 16) * TAU) * r * 1.12 * k]);
  const lay = (s: Solid): Solid => aim(s, [0, 0, 1], [0, 0, 0]);
  return add(
    ...[1, -1].map((s) => lay(move(paint(extrude(poly(cheek(1)), "y", -0.075, 0.075, 0.03), mahogany), 0, s * 0.2, 0))), lay(turned([[0, -0.11], [r * 0.7, -0.11], [r * 0.86, -0.11, 0.01], [r * 0.76, 0], [r * 0.86, 0.11, 0.01], [r * 0.7, 0.11], [0, 0.11]], bronze)),
    ...[1, -1].map((s) => lay(move(add(paint(extrude(rect(r * 0.12, r * 1.18, 0.03), "y", -0.03, 0.03, 0.01), gold), turned([[0, -0.02], [r * 0.3, -0.02], [r * 0.3, 0.04, 0.02], [r * 0.18, 0.08, 0.02], [0, 0.09]], bronze)), 0, s * 0.285, 0))),
    fine(paint(add(...[1, -1].map((s) => tube([[s * r * 0.8, -0.95, 0], [s * r * 0.8, -0.3, 0], [s * r * 0.8, 0.0, 0]], 0.032))), cord), 1), fine(paint(ring(r * 0.8, 0.034, "z"), cord), 1),
  );
};

function jib(b: Blueprint): void {
  const HOME: V3 = [0.2, -0.35, -0.35], l = surface((u, v) => sub(JIB.at(u, v), HOME), false), bands = 10;
  const us: Stop[] = [[0], [0.12], [0.26], [0.42], [0.58], [0.74], [0.88], [1]], vs: Stop[] = Array.from({ length: bands * 2 + 1 }, (_, i): Stop => [i / bands / 2, i % 2 ? 0 : 1]);
  b.armor("jib", l.skin({ u: us, v: vs, t: 0.055, twin: true, lip: 0, ink: (u, v) => (v > 0.7 && v < 0.8 ? canvas : v < 0.1 || (u > 0.7 && v > 0.9) ? madder : Math.floor(v * bands) % 2 ? madder : redcloth) }), { mat: redcloth, name: "jib" });
  const stay = (y: number): V3 => sub(rig(bend(y) + 0.04, y, -0.42), HOME), edge = (u: number, v: number): V3 => l.at(u, v);
  b.frame("jib", add(
    paint(tube([1.3, -1.6, -4.4, -7.3].map(stay), 0.045), steel), ...[0.05, 0.2, 0.35, 0.5, 0.65, 0.8, 0.95].map((v) => fine(aim(turned([[0.02, -0.07], [0.085, -0.07, 0.012], [0.085, 0.07, 0.012], [0.02, 0.07]], bronze), TALL, stay(mix(0.95, -6.9, v))), 1)),
    paint(add(tube(run(0, 1, 16).map(([v]) => edge(1, v)), 0.036), tube(run(0, 1, 8).map(([u]) => edge(u, 1)), 0.036)), cord), ...[1.3, -7.3].map((y) => aim(turned([[0, -0.1], [0.09, -0.1, 0.02], [0.09, 0.1, 0.02], [0, 0.1]], gold), TALL, stay(y))),
    aim(paint(ring(0.09, 0.03, "y"), gold), ABEAM, edge(0.985, 0.985)),
  ), { mat: steel, h: 0.02, name: "forestay" });
}

const LAUNCH = lines(([[1.02, 0.27, 0.3, -0.2, -0.44], [1.8, 0.32, 0.32, -0.22, -0.5], [2.6, 0.32, 0.31, -0.21, -0.49], [3.3, 0.25, 0.22, -0.18, -0.43], [3.85, 0.13, 0.1, -0.11, -0.3], [4.3, 0.02, 0.02, 0.0, -0.1]] as const).map(([z, w, bilge, y, keel], i) => {
  const rail = 0.05 + 0.02 * i * i * 0.35;
  return [[w, rail, z], [mix(w, bilge, 0.7), mix(rail, y, 0.55), z], [bilge * 0.86, y - 0.04, z], [bilge * 0.42, mix(y, keel, 0.72), z], [0.03, keel, z]] as V3[];
}));
function rifle(b: Blueprint): void {
  const block = (z: number, k: number): Slice => ({ at: z, p: ([[0.15, 0.44], [0.25, 0.3], [0.27, -0.22], [0.15, -0.4], [-0.15, -0.4], [-0.27, -0.22], [-0.25, 0.3], [-0.15, 0.44]] as V2[]).map(([x, y]): Knot => [x * k, y * k, 1]) });
  const comb = (z: number, y0: number, y1: number, w: number): Slice => ({ at: z, p: [[w * 0.55, y1, 1], [w, mix(y0, y1, 0.75), 1], [w, mix(y0, y1, 0.3), 1], [w * 0.5, y0, 1], [-w * 0.5, y0, 1], [-w, mix(y0, y1, 0.3), 1], [-w, mix(y0, y1, 0.75), 1], [-w * 0.55, y1, 1]] });
  const hull = both(LAUNCH.skin({ u: run(0, 1, 14), v: down([0, 0.25, 0.42, 0.52, 0.76, 1], [0.42, 0.52]), t: 0.05, ink: (_, v) => (v < 0.42 ? white : v < 0.52 ? navy : red), back: dark }));
  const mag = [[0.52, -0.3], [1.02, -0.36], [1.2, -0.86], [1.3, -1.2, 0.05], [0.76, -1.28, 0.05], [0.66, -0.88]] as Dot[];
  b.armor("gun", held(add(
    paint(loft("z", [block(-1.62, 0.8), block(-1.36, 1), block(0.98, 1), block(1.14, 0.92)], { c: 0.02, linear: true }), navy), hull,
    alongZ([[0, 1.1], [0.17, 1.1], [0.17, 3.0, 0.01], [0.145, 3.1, 0.01], [0.135, 6.2], [0, 6.2]], steel),
    paint(loft("z", [comb(-2.86, -0.72, 0.06, 0.13), comb(-2.5, -0.5, 0.12, 0.15), comb(-2.0, -0.12, 0.2, 0.15), comb(-1.5, -0.12, 0.26, 0.14)], { c: 0.01 }), mahogany), paint(loft("z", [comb(-2.96, -0.76, 0.08, 0.145), comb(-2.84, -0.73, 0.075, 0.145)], { c: 0.02 }), gold),
    paint(extrude(poly(mag), "x", -0.13, 0.13, 0.02), red),
  )), { h: 0.02, name: "rifle" });
  const brake = add(
    alongZ([[0.09, 6.1], [0.2, 6.1, 0.01], [0.24, 6.18, 0.01], [0.24, 6.3, 0.01], [0.17, 6.34], [0.17, 7.0], [0.13, 7.0], [0.13, 6.4], [0, 6.4], [0, 6.1]], gun), ...[6.5, 6.7, 6.9].map((z) => alongZ([[0.15, z - 0.045], [0.25, z - 0.03, 0.01], [0.25, z + 0.03, 0.01], [0.15, z + 0.045]], steel)),
    alongZ([[0.12, 6.96], [0.26, 6.98, 0.01], [0.29, 7.06, 0.015], [0.27, 7.15, 0.015], [0.16, 7.15, 0.01], [0.12, 7.08]], gold),
  );
  const rail = both(moulding((s) => ({ at: LAUNCH.at(s, 0), x: [1, 0, 0], y: [0, 1, 0] }), [[0.05, -0.05], [0.055, 0.02], [0.03, 0.05], [-0.06, 0.05], [-0.06, -0.05]], spread(0, 1, 14), mahogany));
  const deck = paint(extrude(poly([...spread(0, 0.97, 8).map((u): V2 => [LAUNCH.at(u, 0)[0] - 0.02, LAUNCH.at(u, 0)[2]]), ...spread(0.97, 0, 8).map((u): V2 => [-LAUNCH.at(u, 0)[0] + 0.02, LAUNCH.at(u, 0)[2]])]), "y", 0.0, 0.05), teak);
  const saddle = (z: number, r: number, w: number): Solid => add(alongZ([[r - 0.02, z - 0.055], [r + 0.04, z - 0.055, 0.012], [r + 0.04, z + 0.055, 0.012], [r - 0.02, z + 0.055]], gold), ...[1, -1].map((s) => paint(move(box(0.05, 0.035, 0.055, 0.01), s * w, 0.075, z), gold)));
  const glass3 = move(add(
    alongZ([[0, -0.62], [0.13, -0.62, 0.02], [0.17, -0.56, 0.01], [0.17, -0.46, 0.01], [0.145, -0.44], [0.145, -0.3], [0.185, -0.28, 0.01], [0.185, -0.24, 0.01], [0, -0.24]], gold), alongZ([[0, -0.26], [0.17, -0.26], [0.175, 0.42], [0, 0.42]], redcloth), alongZ([[0, 0.4], [0.2, 0.4, 0.01], [0.2, 0.46, 0.01], [0.185, 0.48], [0.23, 0.62], [0.25, 0.64, 0.01], [0.25, 0.84, 0.015], [0.205, 0.84], [0.19, 0.72], [0, 0.72]], gold),
    alongZ([[0, 0.7], [0.2, 0.7], [0.2, 0.745], [0.1, 0.775], [0, 0.785]], glass), fine(alongZ([[0.155, 0.75], [0.195, 0.75], [0.195, 0.77], [0.155, 0.785]], amber), 1), ...[-0.12, 0.26].map((z) => add(alongZ([[0.15, z - 0.045], [0.215, z - 0.045, 0.012], [0.215, z + 0.045, 0.012], [0.15, z + 0.045]], bronze), paint(move(box(0.055, 0.1, 0.06, 0.012), 0, -0.25, z), bronze))),
  ), 0, 0.85, 0.2);
  const plate3 = ([[-1.2, -0.12, 0.05], [-1.2, 0.16, 0.05], [-0.7, 0.24, 0.05], [0.62, 0.24, 0.05], [0.86, 0.1, 0.04], [0.86, -0.08, 0.04], [0.4, -0.18, 0.05], [-0.9, -0.2, 0.05]] as Dot[]);
  b.frame("gun", held(add(
    brake, rail, deck, saddle(1.5, 0.17, 0.2), saddle(2.5, 0.17, 0.2), saddle(3.45, 0.14, 0.15), move(aim(whip(0.16, 0.36, 6, cord), [0, 0, 1], [0, 0, 0]), 0, 0, 4.55), alongZ([[0.12, 5.3], [0.185, 5.3, 0.012], [0.185, 5.44, 0.012], [0.12, 5.44]], gold), paint(move(box(0.03, 0.12, 0.05, 0.01), 0, 0.2, 5.37), gold),
    glass3, paint(move(box(0.09, 0.03, 1.16, 0.01), 0, 0.46, -0.12), steel), ...spread(-1.1, 0.86, 11).map((z) => fine(paint(move(box(0.105, 0.028, 0.045, 0.006), 0, 0.5, z), steel), 0)),
    ...[1, -1].map((s) => add(paint(extrude(poly(plate3), "x", s * 0.255 - 0.025, s * 0.255 + 0.025, 0.01), bronze), ...[[-1.0, 0.02], [0.68, 0.06]].map(([z, y]) => aim(nut(0.045), [s, 0, 0], [s * 0.285, y!, z!])))), paint(extrude(poly([[-0.42, 0.0], [-0.42, 0.18], [0.36, 0.18], [0.44, 0.0]]), "x", -0.292, -0.27), dark), paint(extrude(poly([[-0.36, 0.04], [-0.36, 0.14], [0.1, 0.14], [0.1, 0.04]]), "x", -0.31, -0.28, 0.008), steel),
    paint(tube([[-0.28, 0.1, -0.2], [-0.46, 0.08, -0.2], [-0.52, -0.02, -0.28]], 0.036), steel), paint(move(ball(0.075), -0.54, -0.06, -0.31), steel),
    paint(loft("y", [[-1.06, -0.4, -0.08, 0.1], [-0.7, -0.34, 0.0, 0.13], [-0.3, -0.28, 0.2, 0.13]].map(([y, a, c, w]): Slice => ({ at: y!, p: [[0, c!], [w!, mix(a!, c!, 0.7)], [w!, mix(a!, c!, 0.25)], [0, a!], [-w!, mix(a!, c!, 0.25)], [-w!, mix(a!, c!, 0.7)]] })), { c: 0.02 }), mahogany), move(turned([[0, -0.03], [0.14, -0.03, 0.01], [0.14, 0.03, 0.01], [0, 0.03]], gold), 0, -1.08, -0.24),
    paint(tube([[0, -0.34, 0.52], [0, -0.72, 0.46], [0, -0.8, 0.18], [0, -0.66, -0.06]], 0.036), gold), paint(tube([[0, -0.36, 0.2], [0, -0.6, 0.26]], 0.03), steel),
    ...[-0.72, -0.98].map((y) => paint(extrude(poly([[0.56 - (y + 0.6) * 0.3, y - 0.03], [0.56 - (y + 0.6) * 0.3, y + 0.03], [1.32 + (y + 1.0) * -0.4, y + 0.05], [1.32 + (y + 1.0) * -0.4, y - 0.01]]), "x", -0.145, 0.145, 0.006), dark)), paint(extrude(poly([[0.74, -1.3], [0.74, -1.18], [1.33, -1.1], [1.35, -1.22]]), "x", -0.155, 0.155, 0.015), gold),
    fine(paint(tube([[0.13, -0.1, 1.2], [0.3, -0.62, 0.6], [0.24, -0.92, -0.6], [0.12, -0.56, -2.3]], 0.026), cord), 1),
  )), { mat: gold, h: 0.02, name: "rifle fittings" });
  b.muzzles.gun = { bone: "gun", at: [0, -7.15, 0.55] };
}

function sabre(b: Blueprint): void {
  const lay = (s: Solid): Solid => turn(s, Math.PI / 2, 0, 0);
  b.armor("blade", lay(add(
    turned([[0, -0.98], [0.14, -0.98], [0.15, -0.7, 0.03], [0.17, -0.2, 0.05], [0.15, 0.3, 0.03], [0.17, 0.62], [0, 0.62]], frame), apart(move(whip(0.155, 1.1, 11, cord), 0, -0.2, 0), turned([[0.1, -0.75], [0.19, -0.75], [0.19, 0.35], [0.1, 0.35]], cord), turned([[0.1, -0.75], [0.19, -0.75], [0.19, 0.35], [0.1, 0.35]], cord)),
    turned([[0, 0.52], [0.24, 0.52, 0.02], [0.28, 0.62, 0.02], [0.2, 0.7], [0.2, 0.86], [0.25, 0.92, 0.02], [0.25, 1.0, 0.02], [0.15, 1.02], [0, 1.02]], gold),
  )), { mat: gold, h: 0.02, name: "hilt" });
  const cup = surface((u, v) => {
    const a = mix(-1.05, 1.05, u) * Math.PI * 0.62, r = mix(0.26, 0.78, Math.max(0, v)), y = 0.66 - 0.55 * Math.max(0, v) ** 2;
    return [Math.sin(a) * r * 0.86, y, -Math.cos(a) * r];
  }, false);
  const flat = cup.n(0.5, 0.5)[1] > 0;
  b.frame("blade", lay(add(
    surface((u, v) => cup.at(u, v), !flat).skin({ u: run(0, 1, 12), v: run(0, 1, 5), t: 0.05, ink: (u, v) => (v > 0.84 || v < 0.2 ? gold : Math.abs(u - 0.5) < 0.09 ? gold : navy), back: bronze, edge: gold }), paint(tube([[0, 0.12, -0.78], [0, -0.3, -0.84], [0, -0.78, -0.6], [0, -1.02, -0.16]], 0.05), gold), paint(tube([[0.34, 0.18, -0.66], [0.26, -0.2, -0.74], [0.02, -0.42, -0.8]], 0.034), gold),
    turned([[0, -1.2], [0.1, -1.2, 0.03], [0.2, -1.1, 0.06], [0.18, -0.96, 0.03], [0, -0.94]], gold), paint(tube([[0.02, -1.1, 0.1], [0.1, -1.3, 0.24], [0.04, -1.62, 0.22]], 0.03), redcloth), move(turned([[0, -0.24], [0.09, -0.24, 0.01], [0.06, 0.0, 0.02], [0.07, 0.06, 0.03], [0, 0.1]], redcloth), 0.04, -1.7, 0.22),
  )), { mat: gold, h: 0.02, name: "guard" });
  b.muzzles.blade = { bone: "blade", at: [0, 0, 1.02] };
}

const KITE = ((): Lines => {
  const y = [2.5, 1.9, 0.9, -0.4, -1.7, -3.0, -4.2], half2 = [1.0, 1.24, 1.32, 1.22, 0.94, 0.52, 0.04], proud = [0.5, 0.58, 0.64, 0.64, 0.58, 0.48, 0.36];
  return lines([1, 0.62, 0, -0.62, -1].map((k) => y.map((h, j): V3 => [proud[j]! - (0.36 * k * k + 0.08 * Math.abs(k)) * (half2[j]! / 1.3), h - (j < 2 ? 0.3 * k * k * (1 - j) + 0.1 * Math.abs(k) : 0), half2[j]! * k])), { ku: [2] });
})();
function shield(b: Blueprint): void {
  const n = 4, strakes = [0, 1].flatMap((side) => Array.from({ length: n }, (_, i) => KITE.part((u, v) => {
    const k = 0.5 * ((i + u) / n);
    return [side ? 1 - k : k, v, 0.015 + 0.07 * (1 - Math.min(1, Math.max(0, u)))];
  })));
  b.armor("shield", add(...strakes.map((s, i) => s.skin({ u: [[0, 3], [0.5], [1, 3]], v: down([0, 0.14, 0.28, 0.42, 0.56, 0.7, 0.85, 0.99], []), t: 0.06, ink: () => (i < n ? white : red), back: mahogany, edge: i < n ? white : red }))), { mat: white, name: "board" });
  const inner = surface((u, v) => KITE.at(u, v, -0.05), true), flip = inner.n(0.5, 0.4)[0] > 0 ? surface((u, v) => KITE.at(u, v, -0.05), false) : inner;
  b.frame("shield", add(
    ...(["top", "fore", "aft"] as const).map((s) => cap(KITE, s, gold, { t: 0.05, over: 0.12, high: 0.08, deep: 0.13, n: 26 })), bead(KITE, (s) => [0.5, mix(0.02, 0.985, s)], 0.09, 0.11, gold, { n: 20, out: 0.02 }),
    aim(add(turned([[0, 0], [0.5, 0, 0.02], [0.5, 0.05, 0.02], [0.42, 0.09, 0.02], [0.4, 0.06], [0, 0.06]], gold), turned([[0, 0.02], [0.4, 0.02], [0.4, 0.075], [0, 0.075]], navy), ...Array.from({ length: 8 }, (_, i) => turn(paint(extrude(poly([[-0.07, 0.06], [0, 0.36 - (i % 2) * 0.12], [0.07, 0.06]]), "y", 0.06, 0.1 - (i % 2) * 0.012), i % 2 ? bronze : gold), 0, (i * TAU) / 8, 0)), turned([[0, 0.08], [0.11, 0.08], [0.11, 0.13, 0.02], [0.06, 0.18, 0.03], [0, 0.19]], gold)), KITE.n(0.5, 0.37), KITE.at(0.5, 0.37, 0.1)),
    ...[0.12, 0.3, 0.5, 0.68].map((v) => bead(flip, (s) => [mix(0.06, 0.94, s), v], 0.07, 0.12, mahogany, { n: 12 })), bead(flip, (s) => [0.5, mix(0.04, 0.9, s)], 0.08, 0.16, spruce, { n: 14 }),
    ...[0.08, 0.2, 0.32, 0.44, 0.56, 0.68, 0.8].flatMap((v) => [0.105, 0.23, 0.355, 0.645, 0.77, 0.895].map((u) => rivetOn(KITE, u, v))),
  ), { mat: gold, h: 0.02, name: "shield fittings" });
  b.frame("shield", add(
    paint(move(box(0.11, 0.78, 0.26, 0.03), 0.0, -0.05, 0), frame), ...[-0.55, 0.45].map((y) => move(turnX(turned([[0, -0.4], [0.13, -0.4, 0.02], [0.13, -0.18], [0.19, -0.16, 0.01], [0.19, 0.3], [0, 0.3]], steel)), 0, y, 0)), ...[-0.55, 0.45].map((y) => move(turnX(turned([[0.12, -0.3], [0.2, -0.3, 0.012], [0.2, -0.22, 0.012], [0.12, -0.22]], gold)), 0, y, 0)),
    paint(tube([[0.12, 1.3, -0.34], [-0.1, 1.2, -0.3], [-0.1, 1.2, 0.3], [0.12, 1.3, 0.34]], 0.05), redcloth),
  ), { mat: frame, h: 0.02, name: "mount" });
}
const rivetOn = (l: Lines, u: number, v: number): Solid => fine(aim(turned([[0, -0.02], [0.05, -0.02], [0.05, 0.015, 0.01], [0.03, 0.04, 0.015], [0, 0.045]], gold), l.n(u, v), l.at(u, v, 0.055)), 0);

export function wingSail(b: Blueprint): void {
  const luff = (u: number): V3 => [mix(0.16, 1.28, u), 0.1 * u, mix(1.72, -1.1, u ** 1.15)], leech = (u: number): V3 => [mix(0.16, 1.24, u), 0.1 * u, mix(-0.96, -1.42, u) + 0.22 * Math.sin(Math.PI * u)];
  const cambered = (k: number, u: number, v: number): V3 => {
    const w = Math.max(0, u), p = luff(w), q = leech(w);
    return [k * mix(p[0], q[0], v), mix(p[1], q[1], v) + 0.16 * Math.sin(Math.PI * v) * (1 - 0.7 * w), mix(p[2], q[2], v)];
  };
  const sail = (k: number): Solid => patch((u, v) => cambered(k, u, v), { u: [[0, 1], [0.24], [0.5, 1], [0.7, 1], [0.86], [1, 1]], v: run(0, 1, 5), t: 0.055, twin: true, lip: 0, flip: k > 0, ink: (u) => (u > 0.5 && u < 0.7 ? accent : canvas) });
  const spars = (k: number): Solid => add(
    paint(tube([0, 0.33, 0.66, 1].map((u): V3 => [k * luff(u)[0], luff(u)[1], luff(u)[2]]), 0.06, { taper: 0.032 }), trim), ...[0.26, 0.5, 0.78].map((u) => paint(tube([0.02, 0.5, 0.98].map((v) => cambered(k, u, v)), 0.03), wood)),
  );
  const body = (y: number, w: number, h: number): Slice => ({ at: y, p: [[0, h, 1], [w * 0.8, h * 0.6, 1], [w, 0, 1], [w * 0.6, -h * 0.9, 1], [0, -h * 1.3, 1], [-w * 0.6, -h * 0.9, 1], [-w, 0, 1], [-w * 0.8, h * 0.6, 1]] });
  b.frame("fin", add(
    ...[1, -1].flatMap((k) => [sail(k), spars(k)]),
    turnZ(add(
      loft("y", [body(-1.06, 0.14, 0.14), body(-0.6, 0.22, 0.2), body(0.5, 0.24, 0.21), body(1.4, 0.13, 0.13), body(2.0, 0.015, 0.02)], { c: 0.012, ink: [accent, main, main, accent, accent, main, main, accent], ends: main }),
      turned([[0.1, -1.24], [0.17, -1.25, 0.01], [0.15, -1.04], [0.1, -1.04]], frame), turned([[0, -1.14], [0.12, -1.14], [0.12, -1.06], [0, -1.06]], heat), turned([[0, 1.88], [0.045, 1.88], [0.02, 2.14, 0.01], [0, 2.14]], trim),
    )),
    ...[1, -1].map((k) => paint(extrude(poly([[-1.02, k * 0.1], [-0.3, k * 0.12], [-0.98, k * 0.58, 0.03], [-1.2, k * 0.6, 0.03]]), "x", -0.028, 0.028, 0.01), accent)),
  ), { h: 0.03, name: "wing sail" });
}
export default function halyard(): Blueprint {
  const b = new Blueprint("halyard", 18.6, HALYARD);
  b.ease = [1.3, 1.7];
  b.joint("root", null, [0, 0, 0]);
  b.joint("pelvis", "root", [0, 9.4, 0]);
  b.joint("waist", "pelvis", [0, 0.9, 0]);
  b.joint("chest", "waist", [0, 1.1, 0]);
  b.joint("neck", "chest", [0, 3, -0.1]);
  b.joint("head", "neck", [0, 0.6, 0.08]);
  b.pair("pauldron", "chest", [2.2, 2.35, -0.1]);
  b.pair("shoulder", "chest", [3.15, 1.95, -0.1]);
  b.pair("elbow", "shoulder", [0.12, -2.65, 0]);
  b.pair("wrist", "elbow", [0, -2.6, 0.02]);
  b.pair("fingers", "wrist", [-0.06, -0.9, 0]);
  b.pair("tips", "fingers", [0, -0.7, 0]);
  b.pair("hip", "pelvis", [1.28, -0.4, 0]);
  b.pair("knee", "hip", [0.06, -3.75, 0.05]);
  b.pair("ankle", "knee", [0.06, -3.95, -0.1]);
  b.pair("toe", "ankle", [0, -0.82, 0.95]);
  b.pair("skirtF", "pelvis", [0.78, 0.5, 0.98]);
  b.pair("skirtS", "pelvis", [1.75, 0.45, 0]);
  b.joint("skirtB", "pelvis", [0, 0.45, -0.95]);
  b.pair("sail", "chest", [1.35, 2.75, -1.95]);
  b.pair("jib", "sail", [0.2, -0.35, -0.35]);
  b.joint("gun", "wristR", [0.5, -0.62, 0]);
  b.joint("blade", "wristR", [0.5, -0.62, 0]);
  b.joint("shield", "elbowL", [0.85, -1.2, 0]);
  waist(b);
  chest(b);
  head(b);
  pack(b);
  hips(b);
  skirts(b);
  shoulder(b);
  arm(b);
  thigh(b);
  shin(b);
  foot(b);
  mainsail(b);
  jib(b);
  rifle(b);
  sabre(b);
  shield(b);
  return b;
}

