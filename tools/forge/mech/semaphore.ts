import { Blueprint } from "../blueprint.ts";
import { type Form, form, glide, horn, hull, pin, round, skin, trail } from "../form.ts";
import { tracer, wrapped } from "../joinery.ts";
import { HARD, KIND, M, aim, hand } from "../kit.ts";
import { type Solid, type Stop, type V2, type V3, add, apart, around, ball, box, curve, cut2, cyl, extrude, fine, flip, lathe, limb, move, paint, patch, poly, rect, ring, sym, tube, turn } from "../sdf.ts";
import { type Dot, TAU, alongZ, cylm, join, mix, nut, run, step, turnX, turnZ, turned, unit } from "../turnery.ts";

const { main, second: blue, accent: scarlet, frame, steel, rubber, eye, heat, trim: brass, dark, gun, inner: leather, lamp, extra: yellow, more: navy, cloth: canvas, rope, red: beacon, port: buntR, star: buntY, copper: buntB, deck: buntW } = M;

export const SEMAPHORE = {
  ...HARD,
  [main]: { color: 0xeae3d3, rough: 0.46, metal: 0 },
  [blue]: { color: 0x264a96, rough: 0.42, metal: 0.05 },
  [scarlet]: { color: 0xca2b30, rough: 0.4, metal: 0 },
  [frame]: { color: 0x2f3340, rough: 0.5, metal: 0.55 },
  [steel]: { color: 0xa6a9b0, rough: 0.3, metal: 0.92 },
  [rubber]: { color: 0x1d1f27, rough: 0.88, metal: 0 },
  [eye]: { color: 0x9fe9ff, rough: 0.15, metal: 0, glow: 1 },
  [brass]: { color: 0xc4953f, rough: 0.26, metal: 0.98 },
  [dark]: { color: 0x10131c, rough: 0.8, metal: 0.2 },
  [gun]: { color: 0x3f4454, rough: 0.4, metal: 0.65 },
  [leather]: { color: 0x54382a, rough: 0.6, metal: 0, kind: KIND.leather },
  [lamp]: { color: 0xfff1cf, rough: 0.2, metal: 0, glow: 1 },
  [yellow]: { color: 0xeead1c, rough: 0.42, metal: 0 },
  [navy]: { color: 0x1a2446, rough: 0.5, metal: 0.05 },
  [canvas]: { color: 0xe4dac2, rough: 0.86, metal: 0, kind: KIND.cloth },
  [rope]: { color: 0xe0d6bd, rough: 0.92, metal: 0 },
  [beacon]: { color: 0xff3a24, rough: 0.2, metal: 0, glow: 1 },
  [buntR]: { color: 0xc92a31, rough: 0.8, metal: 0, kind: KIND.cloth },
  [buntY]: { color: 0xefae1a, rough: 0.8, metal: 0, kind: KIND.cloth },
  [buntB]: { color: 0x234690, rough: 0.8, metal: 0, kind: KIND.cloth },
  [buntW]: { color: 0xeee6d4, rough: 0.8, metal: 0, kind: KIND.cloth },
};

const HOIST: V3 = [2.42, 2.26, -1.62], LINK = 1.56;
export default function semaphore(): Blueprint {
  const b = new Blueprint("semaphore", 17, SEMAPHORE);
  b.ease = [1.3, 1.7];
  b.joint("root", null, [0, 0, 0]);
  b.joint("pelvis", "root", [0, 8.55, 0]);
  b.joint("waist", "pelvis", [0, 0.7, 0]);
  b.joint("chest", "waist", [0, 0.9, 0]);
  b.joint("neck", "chest", [0, 2.2, 0.1]);
  b.joint("head", "neck", [0, 0.45, 0.1]);
  b.pair("pauldron", "chest", [1.86, 1.86, -0.05]);
  b.pair("shoulder", "chest", [2.56, 1.5, -0.05]);
  b.pair("elbow", "shoulder", [0.137, -2.3, 0]);
  b.pair("wrist", "elbow", [0, -2.45, 0.023]);
  b.pair("fingers", "wrist", [-0.056, -0.846, 0]);
  b.pair("tips", "fingers", [0, -0.658, 0]);
  b.pair("hip", "pelvis", [0.98, -0.35, 0]);
  b.pair("knee", "hip", [0.056, -3.4, 0.055]);
  b.pair("cuff", "hip", [0.056, -3.4, 0.055]);
  b.pair("ankle", "knee", [0.055, -3.7, -0.088]);
  b.pair("toe", "ankle", [0, -0.72, 0.9]);
  b.pair("skirtF", "pelvis", [0.58, 0.38, 0.8]);
  b.pair("skirtS", "pelvis", [1.24, 0.34, 0]);
  b.joint("skirtB", "pelvis", [0, 0.36, -0.75]);
  b.joint("tailA", "head", [0.3, 0.95, -0.95]);
  b.joint("tailB", "tailA", [0, -1.3, -0.9]);
  b.joint("hoistA", "chest", HOIST);
  b.joint("hoistB", "hoistA", [0, -LINK, 0]);
  b.joint("hoistC", "hoistB", [0, -LINK, 0]);
  b.joint("blade", "wristR", [0.47, -0.58, 0]);
  b.joint("flagR", "blade", [0, 0, 3.7]);
  b.joint("pole", "wristL", [-0.47, -0.58, 0]);
  b.joint("flagL", "pole", [0, 0, 3.7]);
  jumper(b);
  collar(b);
  scarf(b);
  locker(b);
  yard(b);
  hoist(b);
  lantern(b);
  cap(b);
  ribbons(b);
  shoulders(b);
  arms(b);
  trousers(b);
  thighs(b);
  gaiters(b);
  feet(b);
  staff(b, "blade");
  staff(b, "pole");
  bunting(b, "flagR", 1);
  bunting(b, "flagL", -1);
  b.muzzles.blade = { bone: "blade", at: [0, 0, 9.3] };
  b.muzzles.bladeRoot = { bone: "blade", at: [0, 0, 0] };
  b.muzzles.gun = { bone: "blade", at: [0, 0, 8.7] };
  b.muzzles.gunL = { bone: "pole", at: [0, 0, 8.7] };
  b.muzzles.palm = { bone: "wristL", at: [0, -0.9, 0.3] };
  return b;
}

interface Drape {
  from: number;
  to: number;
  n?: number;
  bends?: readonly number[];
  y: readonly ((s: number) => number)[];
  ink: readonly number[];
  out?: number;
  t?: number;
  back?: number;
  edge?: number;
  rows?: number;
  shift?: V3;
}
const drape = (f: Form, o: Drape): Solid => {
  const [dx, dy, dz] = o.shift ?? [0, 0, 0], n = o.n ?? 20, rows = o.rows ?? 5, half = (o.to - o.from) / 2, mid = (o.to + o.from) / 2;
  const us = run(-1, 1, n).concat((o.bends ?? []).map((s): Stop => [s, 1])).sort((p, q) => p[0] - q[0]).filter((s, i, l) => i === 0 || s[0] - l[i - 1]![0] > 1e-6 || (s[1] ?? 0) > 0);
  const vs = join(...o.y.slice(1).map((_, i) => run(i, i + 1, rows, 1)));
  return patch((s, v) => {
    const i = Math.min(o.y.length - 2, Math.floor(v)), y = mix(o.y[i]!(s), o.y[i + 1]!(s), v - i), p = f.at(y, mid + half * s, o.out ?? 0);
    return [p[0] - dx, p[1] - dy, p[2] - dz];
  }, { u: us, v: vs, flip: true, t: o.t ?? 0.12, ink: (_, v) => o.ink[Math.min(o.ink.length - 1, Math.floor(v))]!, back: o.back ?? navy, edge: o.edge ?? main });
};
const edgeOf = (f: Form, o: Drape, y: (s: number) => number, r: number, mat: number, lift = 0): Solid => {
  const [dx, dy, dz] = o.shift ?? [0, 0, 0], half = (o.to - o.from) / 2, mid = (o.to + o.from) / 2;
  const at = (s: number): V3 => {
    const p = f.at(y(s), mid + half * s, (o.out ?? 0) - (o.t ?? 0.12) / 2 + lift);
    return [p[0] - dx, p[1] - dy, p[2] - dz];
  };
  const ss = [...Array.from({ length: 25 }, (_, i) => -1 + i / 12), ...(o.bends ?? [])].sort((p, q) => p - q).filter((s, i, l) => i === 0 || s - l[i - 1]! > 0.02);
  return paint(tube(ss.map(at), r), mat);
};

const BUST = form([
  { y: -0.46, w: 1.12, f: 1.04, k: 0.94, e: 0.92 }, { y: -0.1, w: 1.02, f: 0.96, k: 0.88, e: 0.9 }, { y: 0.5, w: 1.26, f: 1.14, k: 0.98, e: 0.86 }, { y: 1.2, w: 1.6, f: 1.34, k: 1.12, e: 0.82 },
  { y: 1.8, w: 1.68, f: 1.26, k: 1.14, e: 0.82 }, { y: 2.2, w: 1.42, f: 1.0, k: 1.02, e: 0.86 }, { y: 2.5, w: 0.98, f: 0.78, k: 0.86, e: 0.92 },
]);
const VEE = glide([0.62, 0.9, 1.5, 2.1, 2.5], [0, 0.12, 0.32, 0.48, 0.62]);
const vee = (y: number): number => (y <= 0.62 ? 0 : VEE(y));
function jumper(b: Blueprint): void {
  b.armor("chest", paint(hull(BUST, [-0.4, -0.1, 0.5, 1.2, 1.8, 2.2, 2.5], -0.2, 20), navy), { mat: navy, h: 0.03, name: "ribs" });
  const seam = 0.34;
  b.armor("chest", sym(add(
    paint(skin(BUST, { y: [seam + 0.03, 0.62, 0.9, 1.5, 2.1, 2.36], from: vee, to: 1.46, n: 10, t: 0.13, out: 0.03, c: 0.03 }), main), paint(skin(BUST, { y: [-0.46, -0.1, seam - 0.03], from: 0, to: 1.46, n: 10, t: 0.13, out: -0.01, c: 0.03 }), main),
  )), { mat: main, h: 0.022, name: "jumper front" });
  const POCKET = { from: 0.76, to: 1.16, n: 4 };
  b.armor("chest", add(
    paint(skin(BUST, { y: [0.86, 1.1, 1.4], ...POCKET, out: 0.115, t: 0.1, c: 0.03 }), main), paint(skin(BUST, { y: [0.95, 0.99], from: 0.755, to: 1.165, n: 4, out: 0.125, t: 0.04, c: 0.008 }), blue), paint(skin(BUST, { y: [1.27, 1.34, 1.46], from: 0.735, to: 1.185, n: 4, out: (y) => 0.13 + (1.46 - y) * 0.16, t: 0.06, c: 0.02 }), main),
  ), { mat: main, h: 0.02, name: "breast pocket" });
  b.frame("chest", add(
    pin(BUST, turned([[0, 0], [0.05, 0, 0.01], [0.05, 0.025, 0.01], [0, 0.035]], brass), 1.35, 0.96, 0.145),
    ...[0.9, 1.0].map((a, i) => aim(add(paint(cyl(0.036, -0.3, 0.2, "y", 0.004), i ? scarlet : yellow), turned([[0, 0.19], [0.04, 0.19], [0.04, 0.27, 0.008], [0, 0.27]], i ? main : brass)), unit([0.02 + i * 0.07, 1, -0.02 - i * 0.02]), BUST.at(1.46, a - 0.04, 0.045))),
    paint(aim(box(0.11, 0.022, 0.24, 0.006), BUST.n(1.44, 1.07), BUST.at(1.44, 1.07, 0.05), [0.12, 1, 0]), buntW), paint(aim(box(0.112, 0.026, 0.03, 0.006), BUST.n(1.44, 1.07), BUST.at(1.62, 1.075, 0.045), [0.12, 1, 0]), scarlet),
    fine(sym(add(...[0.36, 0.66, 0.96, 1.26].map((a) => pin(BUST, nut(0.036), seam + 0.13, a, 0.03)))), 0),
  ), { h: 0.018, name: "pencils and pad" });
  b.armor("chest", sym(paint(skin(BUST, { y: [-0.46, -0.1, 0.5, 1.2, 1.66], from: 1.5, to: 2.36, n: 6, t: 0.13 }), blue)), { mat: blue, h: 0.022, name: "jumper flank" });
  b.armor("chest", sym(paint(skin(BUST, { y: [-0.46, -0.1, 0.5, 1.2, 1.8, 2.3], from: 2.4, to: Math.PI, n: 6, t: 0.13 }), main)), { mat: main, h: 0.022, name: "jumper back" });
  b.frame("chest", add(
    ...Array.from({ length: 8 }, (_, i) => {
      const y = 0.76 + i * 0.2;
      return paint(skin(BUST, { y: [y, y + 0.17], from: (q) => -vee(q + 0.12) - 0.06, to: (q) => vee(q + 0.12) + 0.06, out: (q) => -0.19 + (y + 0.17 - q) * 0.62, t: 0.05, n: 6, c: 0.012 }), i % 2 ? main : blue);
    }),
  ), { h: 0.018, name: "striped louvres" });
  b.armor("chest", add(
    paint(hull(BUST, [-0.46, -0.36, -0.26], 0.05, 28, 0.02), blue), paint(hull(BUST, [-0.18, -0.145], 0.025, 28, 0.01), blue),
  ), { mat: blue, h: 0.022, name: "jumper hem" });
  b.frame("chest", sym(add(
    fine(add(...[1.62, 1.92, 2.22].map((a) => pin(BUST, nut(0.036), 1.5, a, 0.0))), 1),
    ...[0.62, 0.86, 1.1].map((y) => pin(BUST, add(paint(extrude(rect(0.27, 0.05, 0.03), "y", -0.02, 0.05, 0.015), navy), paint(move(box(0.22, 0.012, 0.02, 0.006), 0, 0.055, 0), dark)), y, 1.93, 0)),
  )), { h: 0.018, name: "flank fittings" });
  b.frame("chest", add(
    ...[1, -1].map((k) => move(aim(add(cylm(0.44, -0.75, 0.3, frame), cylm(0.52, -0.24, -0.06, gun)), [k, 0, 0], [0, 0, 0]), k * 1.9, 1.5, -0.05)),
    paint(cyl(0.5, 2.1, 2.62, "y"), navy), move(turned([[0.46, 0], [0.74, 0, 0.03], [0.7, 0.16, 0.04], [0.56, 0.2, 0.03], [0.46, 0.2]], main), 0, 2.42, 0.02), move(turned([[0.5, 0.05], [0.735, 0.05, 0.01], [0.725, 0.1, 0.01], [0.5, 0.1]], blue), 0, 2.42, 0.02),
  ), { h: 0.02, name: "trunnions" });
  b.frame("waist", apart(
    add(...Array.from({ length: 7 }, (_, i) => turned([[0, -0.42 + i * 0.2], [0.72, -0.42 + i * 0.2], [0.84, -0.36 + i * 0.2, 0.04], [0.84, -0.3 + i * 0.2, 0.04], [0.72, -0.22 + i * 0.2], [0, -0.22 + i * 0.2]], i % 2 ? main : blue))),
    ...[1, 2].map(() => add(...Array.from({ length: 7 }, (_, i) => turned([[0, -0.42 + i * 0.2], [0.81, -0.42 + i * 0.2], [0.81, -0.22 + i * 0.2], [0, -0.22 + i * 0.2]], i % 2 ? main : blue)))),
  ), { h: 0.02, name: "striped bellows" });
}

const FRONT = -0.22;
const FOLD = glide([FRONT, -0.1, 0, 0.1, 0.3, 0.42, 0.52, 0.64, 0.82, 1], [2.62, 2.62, 2.62, 2.62, 2.66, 2.72, 2.68, 2.38, 1.7, 1.04]);
const BACKS = glide([FRONT, -0.1, 0, 0.1, 0.3, 0.42, 0.52, 0.64, 0.82, 1], [0.78, 0.38, 0.06, -0.24, -0.96, -1.4, -1.78, -2.12, -2.34, -2.54]);
const SPREAD = glide([FRONT, 0, 0.3, 0.52, 1], [1.227, 1.42, 1.62, 1.78, 1.92]);
const nape = (x: number, s: number, out = 0): V3 => {
  const w = Math.abs(x), droop = Math.max(0, w - 0.9) ** 1.3 * 0.5 * Math.min(1, Math.max(0, 1 - s / 0.42));
  const d = 0.004, dy = FOLD(s + d) - FOLD(s - d), dz = BACKS(s + d) - BACKS(s - d), l = Math.hypot(dy, dz);
  return [x, FOLD(s) - droop + (-dz / l) * out, BACKS(s) + (dy / l) * out + 0.16 * (w / 1.9) ** 2 * Math.min(1, Math.max(0, s) / 0.6)];
};
const LAP = glide([0.6, 0.9, 1.5, 2.1, 2.5], [0.05, 0.22, 0.33, 0.37, 0.4]), JOIN = 2.34;
const PIPES: readonly V2[] = [[0.3, 0.42], [0.52, 0.64], [0.74, 0.86]];
function collar(b: Blueprint): void {
  const TIP = 0.76, RIM = 2.23, TURN = 0.42;
  const cape = (u: number, v: number, out = 0): V3 => {
    const w = Math.min(2, Math.abs(u)), k = Math.sign(u), end = SPREAD(TIP) - 0.5;
    if (v > 1) {
      const s = mix(TIP, 1, v - 1), wide = SPREAD(s);
      return nape(k * (w <= 1 ? w * (wide - 0.5) : wide - 0.5 + (w - 1) * 0.5), s, out);
    }
    const front = mix(FRONT, TIP, v);
    if (w > 1) return nape(k * (SPREAD(front) - 0.5 + (w - 1) * 0.5), front, out);
    const a = w * RIM, x0 = 0.92 * Math.sin(a), s0 = mix(0.36 * Math.cos(a), FRONT, w ** 12);
    const x = mix(x0, w * end, v) + w ** 4 * (SPREAD(front) - 0.5 - mix(0.92 * Math.sin(RIM), end, v));
    return nape(k * x, mix(s0, TIP, v), out);
  };
  const chest = (w: number, y: number): V3 => {
    const [x, z] = BUST.flat(y, VEE(y) + LAP(y) * Math.max(0, w - 1), 0.156);
    return [x, y, z];
  };
  const place = (u: number, v: number): V3 => {
    const p = cape(u, v), w = Math.min(2, Math.abs(u)), k = Math.sign(u) || 1;
    if (v >= TURN) return p;
    const q = Math.max(1, w), t = v / TURN, p0 = chest(q, JOIN - 0.04), low = chest(q, JOIN - 0.09), t0 = unit([p0[0] - low[0], p0[1] - low[1], p0[2] - low[2]]);
    const p1 = cape(q, TURN), next = cape(q, TURN + 0.02), e = w >= 1 ? 1 : w ** 10, base = cape(q, v);
    const lift = [0, 1, 2].map((i) => (2 * t ** 3 - 3 * t * t + 1) * p0[i]! + (t ** 3 - 2 * t * t + t) * t0[i]! * 0.7 + (3 * t * t - 2 * t ** 3) * p1[i]! + (t ** 3 - t * t) * ((next[i]! - p1[i]!) / 0.02) * TURN - base[i]!);
    return [p[0] + k * lift[0]! * e, p[1] + lift[1]! * e, p[2] + lift[2]! * e];
  };
  const lines = PIPES.flat(), us = lines.map((d) => 2 - d).reverse();
  const u: Stop[] = [[-2, 1], ...us.slice().reverse().map((q): Stop => [-q, 1]), ...run(-1, 1, 18, 1), ...us.map((q): Stop => [q, 1]), [2, 1]];
  const v: Stop[] = [...run(0, 1, 18, 1), ...us.map((q): Stop => [q, 1]), [2, 1]];
  const ink = (p: number, q: number): number => {
    const d = Math.min(2 - Math.abs(p), 2 - q);
    return PIPES.some(([lo, hi]) => d > lo && d < hi) ? main : blue;
  };
  b.armor("chest", patch((p, q) => place(p, q), { u, v, flip: false, t: 0.12, ink, back: main, edge: blue }), { mat: blue, h: 0.022, name: "square collar" });
  const lapel = (from: (y: number) => number, to: (y: number) => number, out: number, t: number, mat: number, n: number): Solid => paint(skin(BUST, { y: [0.6, 0.9, 1.5, 2.1, JOIN], from, to, out, t, n, c: 0.02 }), mat);
  b.armor("chest", sym(add(
    lapel((y) => VEE(y) - 0.02, (y) => VEE(y) + LAP(y), 0.14, 0.16, blue, 5), ...PIPES.map(([p, q]) => lapel((y) => VEE(y) + LAP(y) * (1 - q), (y) => VEE(y) + LAP(y) * (1 - p), 0.168, 0.06, main, 2)),
  )), { mat: blue, h: 0.022, name: "lapels" });
  const K = 0.235, MID = 0.645, on = (x: number, t: number, out: number): V3 => nape(x, MID - t * K, out);
  const lay = (a: V2, c: V2, out: number, n: number): V3[] => Array.from({ length: n + 1 }, (_, i) => on(mix(a[0], c[0], i / n), mix(a[1], c[1], i / n), out));
  const badge = (k: number): Solid => {
    const A: V2 = [0.12, 0.13], B: V2 = [0.47, 0.5], C: V2 = [0.86, 0.13], D: V2 = [0.51, -0.24];
    const half = (p: V2, q: V2, r: V2, mat: number): Solid => patch((u1, v1) => {
      const e: V2 = [mix(q[0], r[0], v1), mix(q[1], r[1], v1)];
      return on(k * mix(p[0], e[0], u1), mix(p[1], e[1], u1), 0.05);
    }, { u: run(0.02, 1, 4, 1), v: run(0, 1, 4, 1), flip: k > 0, t: 0.05, ink: () => mat, back: mat, edge: mat });
    return add(half(A, B, C, buntY), half(A, C, D, buntR), paint(tube(lay([-k * 0.46, -0.48], [k * 0.54, 0.575], 0.045, 6), 0.036), main), move(paint(ball(0.06), brass), ...on(k * 0.555, 0.59, 0.045)));
  };
  b.frame("chest", add(badge(1), badge(-1)), { h: 0.02, name: "collar badge" });
}

function scarf(b: Blueprint): void {
  const KNOT = BUST.at(0.56, 0, 0.16);
  const leaf = (x0: number, x1: number, y1: number, w0: number, w1: number, z0: number, z1: number, curl: number): Solid => patch((u, v) => {
    const x = mix(x0, x1, v) + u * mix(w0, w1, v ** 0.8), notch = v > 0.7 ? ((v - 0.7) / 0.3) * 0.2 * (1 - Math.abs(u)) : 0;
    return [KNOT[0] + x, KNOT[1] - v * y1 + notch, KNOT[2] + mix(z0, z1, v) + Math.cos(u * 2.2) * 0.07 * (1 - v * 0.4) + curl * u * v * 0.1];
  }, { u: [[-1], [-0.6], [-0.25], [0, 3], [0.25], [0.6], [1]], v: [[0], [0.12], [0.3], [0.5], [0.7, 1], [0.85], [1]], flip: true, t: 0.06, ink: () => scarlet, back: scarlet, edge: scarlet });
  b.armor("chest", add(
    leaf(0.06, 0.3, 1.24, 0.12, 0.25, 0.0, 0.02, -1), leaf(-0.06, -0.24, 1.06, 0.12, 0.24, 0.03, 0.08, 1),
  ), { mat: scarlet, h: 0.02, name: "neckerchief" });
  b.frame("chest", add(
    aim(add(turned([[0.1, -0.13], [0.2, -0.13, 0.03], [0.235, -0.05, 0.03], [0.235, 0.05, 0.03], [0.2, 0.13, 0.03], [0.1, 0.13]], brass), fine(paint(around(tube([[0, -0.1, 0.225], [0.04, 0, 0.243], [0.07, 0.1, 0.225]], 0.018), "y", 14), brass), 0)), [0, 1, 0.12], step(KNOT, [0, 0, 1], 0.05)),
  ), { h: 0.018, name: "slide" });
  const roll = (k: number): Solid => patch((u, v) => {
    const y = mix(2.24, 0.66, v), pull = Math.max(0, v - 0.72) / 0.28, dip = Math.min(1, Math.max(0, (y - 1.66) / 0.54)), sink = dip * dip * (3 - 2 * dip);
    const a = VEE(Math.max(0.62, y)) * mix(1, 0.35, pull ** 1.5) + mix(0.02, 0, pull) + 0.16 * sink, w = mix(0.12, 0.085, v);
    return BUST.at(y, k * (a + u * w), 0.17 + (0.075 * Math.cos((u * Math.PI) / 2) + 0.02 * Math.cos(u * Math.PI * 3)) * Math.max(0, 1 - sink * 1.9) - 0.34 * Math.max(0, sink - 0.5) + 0.05 * pull);
  }, { u: [[-1, 1], [-0.84], [-0.67, 1], [-0.5], [-0.34, 2], [-0.17], [0, 1], [0.17], [0.34, 2], [0.5], [0.67, 1], [0.84], [1, 1]], v: run(0, 1, 18), flip: k > 0, t: 0.09, ink: () => scarlet, back: scarlet, edge: scarlet });
  b.armor("chest", add(roll(1), roll(-1)), { mat: scarlet, h: 0.02, name: "rolled neckerchief" });
}

function locker(b: Blueprint): void {
  const X = 1.3, Y0 = -0.3, Y1 = 1.06, Z0 = -0.86, Z1 = -2.06, cols = 4, rows = 2;
  b.armor("chest", add(
    paint(move(box(X, (Y1 - Y0) / 2, 0.36, 0.05), 0, (Y0 + Y1) / 2, Z0 - 0.3), navy),
    ...[-1, 1].map((k) => paint(move(box(0.045, (Y1 - Y0) / 2, (Z0 - Z1) / 2, 0.02), k * (X - 0.045), (Y0 + Y1) / 2, (Z0 + Z1) / 2), main)),
    ...[Y0 + 0.045, Y1 - 0.045].map((y) => paint(move(box(X, 0.045, (Z0 - Z1) / 2, 0.02), 0, y, (Z0 + Z1) / 2), main)),
    ...Array.from({ length: cols - 1 }, (_, i) => paint(move(box(0.026, (Y1 - Y0) / 2 - 0.05, 0.42, 0.01), -X + 0.09 + ((X * 2 - 0.18) * (i + 1)) / cols, (Y0 + Y1) / 2, Z1 + 0.46), main)),
    ...Array.from({ length: rows - 1 }, (_, i) => paint(move(box(X - 0.06, 0.026, 0.42, 0.01), 0, Y0 + 0.09 + ((Y1 - Y0 - 0.18) * (i + 1)) / rows, Z1 + 0.46), main)),
  ), { mat: main, h: 0.02, name: "flag locker" });
  const roll = (a: number, c: number, r: number, l: number): Solid => add(
    turned([[0, 0], [r, 0], [r, l - 0.02, 0.02], [r * 0.86, l, 0.01], [r * 0.8, l - 0.03], [r * 0.7, l - 0.03], [r * 0.64, l + 0.005, 0.01], [r * 0.5, l + 0.005, 0.01], [r * 0.44, l - 0.03], [0, l - 0.03]], a),
    turned([[r * 0.78, l - 0.05], [r * 0.78, l - 0.012], [r * 0.7, l - 0.012], [r * 0.7, l - 0.05]], c), turned([[0, l - 0.05], [r * 0.42, l - 0.05], [r * 0.4, l + 0.012, 0.01], [0, l + 0.02]], c),
    turned([[r - 0.03, l * 0.7], [r + 0.012, l * 0.7], [r + 0.012, l * 0.7 + 0.07], [r - 0.03, l * 0.7 + 0.07]], c),
  );
  const stock: [number, number][] = [[buntR, buntY], [buntW, buntB], [buntY, dark], [buntB, buntW], [buntW, buntR], [buntB, buntR], [buntY, buntB], [buntR, buntW]];
  b.frame("chest", add(...stock.map(([a, c], i) => {
    const q = i % cols, r = Math.floor(i / cols), x = X - 0.09 - ((X * 2 - 0.18) * (q + 0.5)) / cols, y = Y1 - 0.09 - ((Y1 - Y0 - 0.18) * (r + 0.5)) / rows;
    const size = 0.225 + ((i * 7) % 3) * 0.012, len = 0.94 + ((i * 5) % 4) * 0.04;
    return aim(roll(a, c, size, len), [0, 0, -1], [x, y - 0.27 + size + 0.03, Z1 + 0.86]);
  })), { h: 0.018, name: "rolled flags" });
  const out = unit([0, -0.76, -0.64]), up: V3 = [0, -out[1], -out[2]], mouth: V3 = [0.62, -0.6, -1.98];
  b.armor("chest", add(
    paint(extrude(poly([[-0.8, -0.24], [-2.02, -0.24, 0.04], [-2.02, -0.42, 0.06], [-1.6, -0.66, 0.1], [-0.9, -0.56, 0.05]]), "x", -1.16, 1.16, 0.05), blue), paint(sym(move(box(0.05, 0.05, 0.56, 0.02), 1.0, -0.2, -1.46)), brass),
  ), { mat: blue, h: 0.022, name: "undertray" });
  b.armor("chest", sym(aim(jet(0.4, 0.86, main, scarlet), up, mouth)), { mat: main, h: 0.02, name: "back jets" });
  b.frame("chest", sym(aim(core(0.4, 0.86), up, mouth)), { h: 0.018, name: "back jet cores" });
  b.nozzle("chest", mouth, out, 0.37, "back");
  b.nozzle("chest", [-mouth[0], mouth[1], mouth[2]], out, 0.37, "back");
}
const jet = (r: number, l: number, coat: number, rim: number): Solid => add(
  horn(round([[0, r], [l * 0.16, r * 0.93], [l * 0.45, r * 0.76], [l * 0.8, r * 0.66]]), { y: [0, l * 0.16, l * 0.45, l * 0.8], mouth: 0, coat, lining: gun, rim, r: r * 0.12, n: 10, t: 0.1, ribs: 8, rib: r * 0.05 }),
  turned([[0, l * 0.76], [r * 0.82, l * 0.76, 0.02], [r * 0.86, l * 0.84, 0.02], [r * 0.86, l, 0.03], [r * 0.6, l * 1.1], [0, l * 1.1]], gun),
);
const core = (r: number, l: number): Solid => add(
  paint(lathe(poly([[0, l * 0.62], [r * 0.6, l * 0.56], [r * 0.66, l * 0.4], [r * 0.56, l * 0.34], [r * 0.24, l * 0.46], [0, l * 0.48]]), "y"), heat),
  fine(paint(around(move(box(r * 0.04, l * 0.08, r * 0.36, 0.006), 0, l * 0.32, r * 0.42), "y", 6), steel), 1), fine(around(aim(nut(r * 0.09), [0, 0, 1], [0, l * 0.92, r * 0.86]), "y", 8), 0),
);

const SPAR: V3 = [0, 2.46, -1.5];
function yard(b: Blueprint): void {
  const along = (pts: readonly Dot[], mat: number): Solid => move(turnX(turned(pts, mat)), ...SPAR);
  b.frame("chest", add(
    along([[0, -2.5], [0.09, -2.5, 0.03], [0.16, -1.6], [0.19, 0], [0.16, 1.8], [0.09, 3.3, 0.03], [0, 3.3]], navy),
    along([[0, 3.18], [0.14, 3.18, 0.02], [0.14, 3.4, 0.03], [0.07, 3.46, 0.02], [0, 3.46]], brass), along([[0, -2.66], [0.07, -2.66, 0.02], [0.14, -2.6, 0.03], [0.14, -2.4, 0.02], [0, -2.4]], brass),
    ...[2.02, 2.22, 2.82, 3.0].map((x) => along([[0.05, x - 0.05], [0.155, x - 0.05, 0.012], [0.15, x + 0.05, 0.012], [0.05, x + 0.05]], main)), along([[0.05, -2.2], [0.155, -2.2, 0.012], [0.165, -2.06, 0.012], [0.05, -2.06]], main),
    sym(paint(tube([[1.2, 2.46, -1.5], [1.2, 2.2, -1.3], [1.1, 1.8, -1.0]], 0.13), frame)),
    ...[HOIST[0] - 0.7, HOIST[0] + 0.7].map((x) => move(block(0.17), x, HOIST[1] + 0.06, SPAR[2] - 0.12)),
  ), { h: 0.02, name: "signal yard" });
  const coil = Array.from({ length: 4 }, (_, i) => paint(tube(Array.from({ length: 21 }, (_, k): V3 => {
    const a = (k / 20) * TAU;
    return [-2.14 + Math.sin(a) * (0.2 + i * 0.03), 1.86 - Math.cos(a) * (0.42 + i * 0.035), -1.62 - i * 0.05 + Math.sin(a * 2 + i) * 0.02];
  }), 0.045), rope));
  b.frame("chest", add(...coil, paint(tube([[-2.14, 2.34, -1.5], [-2.2, 2.3, -1.72], [-2.14, 2.0, -1.84], [-2.08, 2.3, -1.72], [-2.14, 2.34, -1.5]], 0.045), rope)), { h: 0.018, name: "spare halyard" });
}
const block = (r: number): Solid => add(
  paint(sym(move(turnX(turned([[0, 0], [r, 0, 0.02], [r * 0.9, r * 0.24, 0.03], [0, r * 0.3]], leather)), r * 0.22, 0, 0)), leather), turnX(turned([[0, -r * 0.2], [r * 0.86, -r * 0.2], [r * 0.7, 0], [r * 0.86, r * 0.2], [0, r * 0.2]], brass)),
  paint(tube([[0, r * 0.8, 0], [0, r * 1.5, 0.05]], r * 0.2), steel),
);

interface Sheet {
  w: (v: number) => number;
  h: number;
  sway: (u: number, v: number) => number;
}
const cloth = (o: Sheet, y0: number): ((u: number, v: number, out?: number) => V3) => (u, v, out = 0) => [u * o.w(v), y0 - v * o.h, o.sway(u, v) - out];
function hoist(b: Blueprint): void {
  const W = 0.7, H = 1.36;
  const both = (at: (u: number, v: number, out?: number) => V3, lay: (p: number, q: number) => V2, u: Stop[], v: Stop[], ink: (p: number, q: number) => number): Solid => patch((p, q) => at(...lay(p, q), 0.025), { u, v, ink, t: 0.05, twin: true, edge: buntW });
  const rim = (at: (u: number, v: number) => V3, mats: readonly [number, number, number, number]): Solid => {
    const n = 8, go = (f: (t: number) => V2): V3[] => Array.from({ length: n + 1 }, (_, i) => at(...f(i / n)));
    return add(paint(tube(go((t) => [mix(-1, 1, t), 0]), 0.036), mats[0]), paint(tube(go((t) => [1, t]), 0.036), mats[1]), paint(tube(go((t) => [mix(1, -1, t), 1]), 0.036), mats[2]), paint(tube(go((t) => [-1, 1 - t]), 0.036), mats[3]));
  };
  const lines = (at: (u: number, v: number) => V3, y1: number, y2: number): Solid => add(...[-1, 1].map((k) => {
    const a = at(k, 0), c = at(k, 1);
    return add(
      paint(tube([[k * W, y1, 0], [k * W, (y1 + a[1]) / 2, a[2] / 2], a], 0.03), rope), y2 < c[1] ? paint(tube([c, [c[0], y2, 0]], 0.03), rope) : null,
      fine(aim(turned([[0, -0.07], [0.05, -0.05, 0.02], [0.06, 0, 0.02], [0.05, 0.05, 0.02], [0, 0.07]], brass), [0, 1, 0], [a[0], a[1] + 0.05, a[2]]), 1),
    );
  }));
  const flat: (p: number, q: number) => V2 = (p, q) => [p, q];
  const u = cloth({ w: () => W, h: H, sway: (p, q) => 0.1 * Math.sin(p * 1.9 + q * 2.2) * (0.35 + q * 0.65) }, -0.12);
  b.armor("hoistA", add(
    both(u, flat, join(run(-1, 0, 6, 1), run(0, 1, 6, 1)), join(run(0, 0.5, 5, 1), run(0.5, 1, 5, 1)), (p, q) => (p > 0 === q < 0.5 ? buntR : buntW)), rim(u, [buntW, buntR, buntW, buntW]), lines(u, 0.12, -LINK),
  ), { mat: buntR, h: 0.02, name: "flag uniform" });
  const y = cloth({ w: () => W, h: H, sway: (p, q) => 0.12 * Math.sin(p * 1.7 - q * 2.6 + 0.8) * (0.4 + q * 0.6) }, -0.12);
  const slant = (p: number, q: number): V2 => {
    const wide = q * Math.max(0.02, Math.min(p, 2 - p)), a = (p + wide) / 2, c = (p - wide) / 2;
    return [1 - a * 2, 1 - c];
  };
  const bands = Array.from({ length: 11 }, (_, i): Stop => [i * 0.2, 1]);
  b.armor("hoistB", add(
    both(y, (p, q) => slant(p, q), join(...bands.slice(1).map((s, i) => run(bands[i]![0], s[0], 2, 1))), run(-1, 1, 10), (p) => (Math.floor(p / 0.2) % 2 ? buntR : buntY)), rim(y, [buntY, buntR, buntY, buntR]), lines(y, 0, -LINK),
  ), { mat: buntY, h: 0.02, name: "flag yankee" });
  const taper = (v: number): number => mix(W * 0.94, 0.26, v);
  const tail = cloth({ w: taper, h: 2.3, sway: (p, q) => 0.16 * Math.sin(p * 1.2 + q * 4.4) * (0.25 + q * 0.75) }, -0.12);
  const spot = (v0: number, r: number, mat: number): Solid => {
    const disc = (out: number): Solid => patch((p, q) => {
      const x = p * Math.sqrt(1 - (q * q) / 2) * r, h = v0 + (q * Math.sqrt(1 - (p * p) / 2) * r) / 2.3;
      return tail(x / taper(h), h, out);
    }, { u: run(-1, 1, 10, 1), v: run(-1, 1, 10, 1), ink: () => mat, t: out * 2, twin: true, lip: 0, edge: mat });
    return apart(disc(0.052), disc(0.06), disc(0.1));
  };
  b.armor("hoistC", add(
    both(tail, flat, run(-1, 1, 6), join(run(0, 0.5, 8, 1), run(0.5, 1, 8, 1)), (_, q) => (q < 0.5 ? buntW : buntB)), spot(0.25, 0.27, buntR), spot(0.7, 0.19, buntW),
    rim(tail, [buntW, buntB, buntB, buntB]), lines(tail, 0, -2.42),
    paint(tube([tail(-1, 1), [-0.05, -2.94, 0.05], [0, -3.1, 0.05]], 0.03), rope), paint(tube([tail(1, 1), [0.05, -2.94, 0.05], [0, -3.1, 0.05]], 0.03), rope),
    move(turned([[0, -0.52], [0.07, -0.44, 0.03], [0.13, -0.2, 0.05], [0.11, -0.06, 0.03], [0.05, 0, 0.02], [0.05, 0.08, 0.02], [0, 0.1]], brass), 0, -3.12, 0.05),
  ), { mat: buntW, h: 0.02, name: "pennants one two" });
}

const BORE = unit([0, -0.09, 1]), LAMP: V3 = [0, 0.4, 0.02];
const gaze = (s: Solid): Solid => aim(s, BORE, LAMP, [0, 1, 0]);
function lantern(b: Blueprint): void {
  b.armor("head", gaze(add(
    turned([[0, -0.9], [0.2, -0.88, 0.04], [0.48, -0.72, 0.1], [0.66, -0.42, 0.08], [0.7, -0.2, 0.03], [0.7, 0.36], [0.66, 0.36], [0.66, 0.16], [0, 0.16]], blue),
    turned([[0.6, 0.3], [0.78, 0.3, 0.03], [0.84, 0.4, 0.03], [0.84, 0.6, 0.04], [0.74, 0.66, 0.02], [0.66, 0.6], [0.6, 0.36]], gun),
    turned([[0.6, -0.12], [0.73, -0.12, 0.015], [0.73, -0.02, 0.015], [0.6, -0.02]], main),
  )), { mat: blue, h: 0.018, name: "lamp drum" });
  const louvre = (i: number): Solid => {
    const z = i * 0.25, w = Math.sqrt(0.66 ** 2 - z * z) - 0.01;
    return move(turn(box(w, 0.15, 0.026, 0.014), 0.6, 0, 0), 0, 0.46, z);
  };
  b.frame("head", gaze(add(
    turned([[0, 0.14], [0.66, 0.14], [0.66, 0.22], [0, 0.22]], eye), paint(add(...[-2, -1, 0, 1, 2].map(louvre)), gun),
    fine(paint(move(box(0.02, 0.02, 0.56, 0.008), 0.34, 0.62, 0), steel), 1), fine(paint(add(...[-2, -1, 0, 1, 2].map((i) => move(cyl(0.032, -0.03, 0.03, "x"), 0.34, 0.6, i * 0.25 + 0.06))), brass), 0),
    fine(around(move(nut(0.04), 0, 0.63, 0.79), "y", 10, 18), 1),
    fine(paint(around(move(box(0.05, 0.1, 0.02, 0.01), 0, -0.56, 0.62), "y", 12), navy), 1),
  )), { h: 0.016, name: "shutter" });
  b.armor("head", paint(extrude(poly([[1.02, 0.68, 0.1], [1.02, -0.06, 0.16], [0.72, -0.52, 0.2], [-0.72, -0.52, 0.2], [-1.02, -0.06, 0.16], [-1.02, 0.68, 0.1], [-0.87, 0.68, 0.04], [-0.87, -0.02, 0.12], [-0.64, -0.36, 0.16], [0.64, -0.36, 0.16], [0.87, -0.02, 0.12], [0.87, 0.68, 0.04]]), "z", -0.17, 0.17, 0.035), main), { mat: main, h: 0.018, name: "yoke" });
  const LV: V3 = [-1.1, 0.42, 0.02];
  b.frame("head", add(
    sym(move(turnX(add(cylm(0.17, 0.6, 1.06, steel), turned([[0, 1.0], [0.25, 1.0, 0.02], [0.25, 1.08, 0.02], [0.14, 1.12, 0.02], [0.12, 1.2, 0.03], [0, 1.2]], brass))), 0, LAMP[1], LAMP[2])),
    paint(tube([LV, [-1.13, 0.3, 0.3], [-1.13, 0.02, 0.6]], 0.045), steel), move(paint(ball(0.1), scarlet), -1.13, -0.03, 0.65),
    turned([[0, -0.86], [0.4, -0.86], [0.4, -0.62], [0.52, -0.56, 0.03], [0.52, -0.46, 0.03], [0, -0.46]], steel),
  ), { h: 0.018, name: "trunnion clamps" });
  b.frame("neck", paint(add(cyl(0.36, -0.4, 0.4, "y"), fine(add(...[-0.2, -0.04, 0.12].map((h) => move(ring(0.38, 0.06, "y"), 0, h, 0))), 1)), rubber), { h: 0.02, name: "neck" });
}

const cocked = (s: Solid): Solid => move(turn(s, 0.1, 0, -0.07), 0, 1.06, 0);
function cap(b: Blueprint): void {
  const band = round([[-0.24, 0.96], [0, 0.98], [0.22, 0.99]]);
  b.armor("head", cocked(add(
    turned([[0, -0.1], [0.9, -0.1], [0.96, -0.24, 0.03], [0.99, 0.2], [0, 0.2]], navy),
    turned([[0, 0.17], [0.98, 0.17], [1.3, 0.31, 0.12], [1.5, 0.43, 0.03], [1.5, 0.47], [0, 0.47]], blue),
    turned([[0, 0.44], [1.5, 0.44], [1.56, 0.5, 0.04], [1.53, 0.58, 0.05], [1.32, 0.66, 0.12], [0.7, 0.75, 0.3], [0, 0.77]], main),
  )), { mat: main, h: 0.02, name: "flat cap" });
  b.armor("head", cocked(paint(skin(band, { y: [-0.18, 0, 0.17], from: -0.74, to: 0.74, out: 0.03, t: 0.06, n: 12, c: 0.012 }), navy)), { mat: navy, h: 0.018, name: "tally band", marks: [{ key: "text/y/ORVELKA", at: [0, 1.02, 1.0], n: [0, 0.1, 1], w: 1.06, up: [0, 1, 0], deep: 0.4, free: true }] });
  b.frame("head", cocked(add(
    paint(tube(Array.from({ length: 21 }, (_, i) => band.at(-0.2 + 0.14 * (Math.abs(i - 10) / 10) ** 2, -1.42 + i * 0.142, 0.03)), 0.032), leather), sym(aim(turned([[0, 0], [0.075, 0], [0.075, 0.03, 0.01], [0, 0.045]], brass), [1, 0, 0.1], [0.99, -0.06, 0.14])),
    fine(paint(add(move(ring(1.2, 0.02, "y"), 0, 0.69, 0), move(ring(0.42, 0.018, "y"), 0, 0.765, 0)), main), 1), fine(paint(around(tube([[0, 0.678, 1.23], [0, 0.63, 1.44]], 0.022), "y", 16), main), 0),
    turned([[0, 0.74], [0.27, 0.74, 0.02], [0.27, 0.8, 0.02], [0.16, 0.86, 0.02], [0, 0.86]], brass), turned([[0, 0.84], [0.13, 0.84], [0.13, 1.02], [0, 1.02]], beacon), turned([[0, 1.01], [0.17, 1.01, 0.015], [0.17, 1.07, 0.015], [0, 1.07]], gun),
    turned([[0, 1.06], [0.12, 1.06], [0.12, 1.22], [0, 1.22]], lamp), turned([[0, 1.21], [0.16, 1.21, 0.015], [0.1, 1.3, 0.03], [0, 1.32]], gun), fine(paint(around(move(cyl(0.014, 0.84, 1.24, "y"), 0, 0, 0.155), "y", 4), steel), 1),
  )), { h: 0.018, name: "all-round lights" });
}

function ribbons(b: Blueprint): void {
  const strip = (x: number, w: number, path: readonly V3[], phase: number, notch: number): Solid => {
    const t = path.map((_, i) => i / (path.length - 1)), X = glide(t, path.map((p) => p[0])), Y = glide(t, path.map((p) => p[1])), Z = glide(t, path.map((p) => p[2]));
    return patch((u, v) => {
      const cut = notch && v > 0.8 ? ((v - 0.8) / 0.2) * notch * (1 - Math.abs(u)) : 0, tw = 0.35 * Math.sin(v * 3.1 + phase);
      return [x + X(v) + u * w * Math.cos(tw), Y(v) + cut, Z(v) + u * w * Math.sin(tw)];
    }, { u: [[-1], [-0.5], [0, 1], [0.5], [1]], v: run(0, 1, 10), flip: false, t: 0.05, ink: () => scarlet, back: scarlet, edge: scarlet });
  };
  b.armor("tailA", add(strip(0, 0.17, [[0, 0.06, 0.02], [0.02, -0.44, -0.4], [0, -1.34, -0.92]], 0.2, 0), strip(-0.38, 0.17, [[0, 0.06, 0.02], [-0.03, -0.5, -0.28], [-0.02, -1.36, -0.88]], 1.4, 0)), { mat: scarlet, h: 0.018, name: "ribbon root" });
  b.armor("tailB", add(strip(0, 0.17, [[0, 0.02, 0], [0.05, -0.8, -0.44], [0.02, -1.9, -1.3]], 3.3, 0.24), strip(-0.38, 0.17, [[-0.02, 0, 0.02], [-0.06, -0.7, -0.5], [-0.02, -1.6, -1.16]], 4.5, 0.24)), { mat: scarlet, h: 0.018, name: "ribbon ends" });
  b.frame("tailA", add(paint(move(turn(box(0.4, 0.11, 0.05, 0.03), 0.4, 0, 0), -0.19, 0.06, 0.02), scarlet), paint(move(turn(box(0.09, 0.14, 0.075, 0.03), 0.4, 0, 0), -0.19, 0.06, 0.0), scarlet)), { h: 0.018, name: "bow" });
}

const SHO = form([
  { y: 0.9, w: 0.16, f: 0.16, k: 0.16 }, { y: 0.84, w: 0.42, f: 0.44, k: 0.44 }, { y: 0.6, w: 0.76, f: 0.8, k: 0.8 }, { y: 0.2, w: 0.94, f: 1.0, k: 1.0 }, { y: -0.4, w: 1.02, f: 1.1, k: 1.1 }, { y: -1.2, w: 1.1, f: 1.18, k: 1.18 }, { y: -1.9, w: 1.2, f: 1.26, k: 1.26 },
]);
const SOCKET: V3 = [0.7, -0.36, 0];
function shoulders(b: Blueprint): void {
  const put = (s: Solid): Solid => move(turn(s, 0, 0, 0.14), ...SOCKET), SP = 0.5;
  const low = (s: number): number => (Math.abs(s) < SP ? mix(-0.82, -1.68, Math.abs(s) / SP) : mix(-1.68, -0.72, (Math.abs(s) - SP) / (1 - SP)));
  const o: Drape = { from: Math.PI / 2 - 1.42, to: Math.PI / 2 + 1.42, n: 24, bends: [-SP, 0, SP], y: [() => 0.86, () => -0.22, low], ink: [main, blue], t: 0.12, back: navy, edge: main };
  b.armor("pauldron", put(add(drape(SHO, o), edgeOf(SHO, o, low, 0.06, main), edgeOf(SHO, o, () => -0.22, 0.028, brass, 0.06))), { mat: main, h: 0.022, name: "swallowtail" });
  const chevron = (lift: number): Solid => patch((s, v) => SHO.at(low(s) + lift + v * 0.085, Math.PI / 2 + 1.42 * s, 0.02), { u: [[-0.4, 3], [-0.2], [0, 3], [0.2], [0.4, 3]], v: [[1, 1], [0, 1]], flip: true, t: 0.05, ink: () => scarlet, back: scarlet, edge: scarlet });
  b.armor("pauldron", put(add(chevron(0.17), chevron(0.32))), { mat: scarlet, h: 0.02, name: "chevrons" });
  const under: Drape = { from: Math.PI / 2 - 1.2, to: Math.PI / 2 + 1.2, n: 16, y: [() => 0.3, () => -1.18], ink: [navy], out: -0.2, t: 0.08, back: navy, edge: gun };
  b.armor("pauldron", put(add(drape(SHO, under), ...[-0.62, -0.84, -1.06].map((y) => paint(skin(SHO, { y: [y - 0.09, y + 0.09], from: Math.PI / 2 - 1.1, to: Math.PI / 2 + 1.1, out: (q) => -0.17 + (y + 0.09 - q) * 0.5, t: 0.05, n: 14, c: 0.012 }), steel)))), { mat: navy, h: 0.022, name: "shutter lining" });
  b.armor("pauldron", put(pin(SHO, turned([[0, -0.04], [0.38, -0.04], [0.38, 0.03, 0.02], [0.33, 0.055, 0.02], [0, 0.055]], blue), 0.22, Math.PI / 2, 0)), { mat: blue, h: 0.018, name: "rating badge", marks: [{ key: "wig/w", at: put2(SHO.at(0.22, Math.PI / 2, 0.055)), n: put2(SHO.n(0.22, Math.PI / 2), true), w: 0.6, up: [0, 1, 0], free: true, deep: 0.1 }] });
  b.frame("pauldron", put(add(
    turned([[0, 0.8], [0.44, 0.8, 0.03], [0.44, 0.92, 0.04], [0.26, 0.98, 0.03], [0, 0.98]], blue), fine(around(move(nut(0.045), 0, 0.93, 0.35), "y", 6), 0), turned([[0, 0.96], [0.15, 0.96], [0.15, 1.03, 0.02], [0, 1.06]], brass),
    fine(add(...[-0.86, -0.62, 0.62, 0.86].map((s) => pin(SHO, nut(0.045), -0.08, Math.PI / 2 + s * 1.42, 0))), 0),
  )), { h: 0.018, name: "shoulder boss" });
}
const put2 = (p: V3, dir = false): V3 => {
  const c = Math.cos(0.14), s = Math.sin(0.14), q: V3 = [p[0] * c - p[1] * s, p[0] * s + p[1] * c, p[2]];
  return dir ? q : [q[0] + SOCKET[0], q[1] + SOCKET[1], q[2] + SOCKET[2]];
};

const sheave = (r: number, w: number): Solid => add(
  turned([[0, -w], [r * 0.3, -w], [r * 0.34, -w * 0.5], [r * 0.8, -w * 0.5], [r * 0.86, -w, 0.01], [r, -w, 0.015], [r * 0.88, -w * 0.3], [r * 0.88, w * 0.3], [r, w, 0.015], [r * 0.86, w, 0.01], [r * 0.8, w * 0.5], [r * 0.34, w * 0.5], [r * 0.3, w], [0, w]], brass),
  paint(ring(r * 0.93, r * 0.075, "y"), steel), turned([[0, w * 0.9], [r * 0.2, w * 0.9], [r * 0.2, w * 1.5, 0.015], [0, w * 1.6]], steel),
  fine(paint(around(move(cyl(r * 0.13, w * 0.44, w * 0.56, "y"), 0, 0, r * 0.57), "y", 5), dark), 1),
);
const stay = (a: V3, c: V3, r = 0.042): Solid => {
  const d = unit([c[0] - a[0], c[1] - a[1], c[2] - a[2]]), l = Math.hypot(c[0] - a[0], c[1] - a[1], c[2] - a[2]);
  return add(paint(tube([a, c], r), steel), aim(turned([[0, l * 0.42], [r * 1.9, l * 0.42, 0.01], [r * 1.9, l * 0.42 + 0.09, 0.01], [r * 1.3, l * 0.42 + 0.12], [r * 1.3, l * 0.42 + 0.24], [r * 1.9, l * 0.42 + 0.27, 0.01], [r * 1.9, l * 0.42 + 0.36, 0.01], [0, l * 0.42 + 0.36]], brass), d, a));
};
const FORE = form([{ y: -1.86, w: 0.55, f: 0.6, k: 0.56 }, { y: -1.4, w: 0.6, f: 0.66, k: 0.62 }, { y: -0.8, w: 0.6, f: 0.66, k: 0.62 }, { y: -0.42, w: 0.48, f: 0.52, k: 0.5 }]);
const CUFF = round([[-2.44, 0.98], [-2.36, 0.93], [-2.1, 0.8], [-1.8, 0.7], [-1.56, 0.66]]);
function arms(b: Blueprint): void {
  b.frame("shoulder", add(
    paint(ball(0.56), rubber), paint(limb([{ y: -2.3, w: 0.3, f: 0.32, b: -0.32, c: 0.1, x: 0.137 }, { y: -0.2, w: 0.38, f: 0.4, b: -0.4, c: 0.13 }]), frame),
  ), { name: "bone" });
  const sleeve = form([{ y: -1.84, w: 0.48, f: 0.51, k: 0.51, x: 0.11 }, { y: -1.4, w: 0.54, f: 0.57, k: 0.57, x: 0.08 }, { y: -0.7, w: 0.545, f: 0.575, k: 0.575, x: 0.04 }, { y: -0.2, w: 0.47, f: 0.5, k: 0.5, x: 0.0 }]);
  b.armor("shoulder", add(paint(hull(sleeve, [-1.7, -1.4, -0.7, -0.3], 0, 20, 0.05), main), paint(hull(sleeve, [-1.84, -1.74, -1.64], 0.045, 24, 0.02), blue), paint(hull(sleeve, [-1.5, -1.46], 0.02, 24, 0.008), blue)), { mat: main, h: 0.022, name: "sleeve" });
  b.frame("shoulder", add(...[-1, 1].flatMap((k) => [-1, 1].map((q) => stay([0.137 + k * 0.6, -2.3, q * 0.4], [0.1 + k * 0.53, -1.2, q * 0.35]))), paint(hull(sleeve, [-1.36, -1.25, -1.14], 0.05, 24, 0.02), gun), ...[-1, 1].flatMap((k) => [-1, 1].map((q) => paint(move(box(0.09, 0.11, 0.08, 0.025), 0.08 + k * 0.51, -1.25, q * 0.36), gun)))), { h: 0.018, name: "upper stays" });
  const wheels = (r: number, x: number, w: number): Solid => add(aim(sheave(r, w), [1, 0, 0], [x, 0, 0]), aim(sheave(r, w), [-1, 0, 0], [-x, 0, 0]));
  b.frame("elbow", add(
    turnX(cylm(0.36, -0.54, 0.54, frame)), wheels(0.44, 0.6, 0.075), paint(limb([{ y: -2.45, w: 0.3, f: 0.32, b: -0.32, c: 0.1 }, { y: 0.1, w: 0.32, f: 0.34, b: -0.34, c: 0.1 }]), frame),
    ...[-1, 1].flatMap((k) => [-1, 1].map((q) => stay([k * 0.6, 0, q * 0.4], [k * 0.52, -0.95, q * 0.5]))),
  ), { h: 0.018, name: "elbow sheaves" });
  b.armor("elbow", add(paint(hull(FORE, [-1.86, -1.4, -0.8, -0.42], 0, 24, 0.05), main), paint(hull(FORE, [-0.62, -0.56], 0.02, 24, 0.008), blue)), { mat: main, h: 0.022, name: "forearm" });
  const stripe = (y: number): Solid => paint(hull(CUFF, [y - 0.035, y + 0.035], 0.022, 28, 0.01), main);
  b.armor("elbow", add(horn(CUFF, { y: [-2.44, -2.36, -2.1, -1.8, -1.56], mouth: -2.44, coat: blue, lining: main, rim: blue, n: 13, r: 0.055, t: 0.12 }), stripe(-1.72), stripe(-1.88), stripe(-2.04), turned([[0.5, -1.58], [0.7, -1.58, 0.02], [0.7, -1.48, 0.02], [0.5, -1.48]], blue)), { mat: blue, h: 0.022, name: "striped cuff" });
  const shell = (z: number, mat: number): Solid => move(add(
    turned([[0, -0.38], [0.118, -0.38, 0.01], [0.118, -0.33, 0.005], [0.094, -0.315], [0.1, -0.3], [0.1, -0.2, 0.01], [0, -0.2]], brass), turned([[0, -0.21], [0.092, -0.21], [0.092, 0.2], [0, 0.2]], steel),
    turned([[0, 0.17], [0.102, 0.17, 0.01], [0.102, 0.34, 0.02], [0.08, 0.36, 0.01], [0.07, 0.33], [0, 0.33]], mat), fine(paint(around(tube([[0, 0.335, 0.012], [0, 0.335, 0.07]], 0.01), "y", 5), dark), 0),
  ), 0, 0, z);
  const LOOP = 0.235, bags = 5, loop = (y0: number, y1: number): Solid => patch((z, v) => [0.0 + 0.125 * Math.abs(Math.cos((z * Math.PI) / LOOP)) ** 0.55, mix(y0, y1, v), z], { u: run(-LOOP * 2.5, LOOP * 2.5, 40, 1), v: [[0, 1], [1, 1]], flip: true, t: 0.028, ink: () => leather, back: leather, edge: leather });
  b.armor("elbowL", move(add(
    ...Array.from({ length: bags }, (_, i) => shell((i - (bags - 1) / 2) * LOOP, [scarlet, yellow, main, scarlet, yellow][i]!)), loop(-0.17, 0.08), paint(move(box(0.05, 0.3, LOOP * 2.6, 0.03), -0.12, -0.02, 0), leather),
  ), 0.8, -1.02, 0), { mat: leather, h: 0.018, name: "flare cartridges" });
  const cleat = add(paint(extrude(poly([[-0.42, 0.13, 0.04], [-0.14, 0.12, 0.05], [0.14, 0.12, 0.05], [0.42, 0.13, 0.04], [0.42, 0.2, 0.03], [0.14, 0.24, 0.05], [-0.14, 0.24, 0.05], [-0.42, 0.2, 0.03]]), "z", -0.055, 0.055, 0.02), brass), paint(add(move(box(0.05, 0.08, 0.05, 0.01), 0.13, 0.07, 0), move(box(0.05, 0.08, 0.05, 0.01), -0.13, 0.07, 0), box(0.24, 0.03, 0.1, 0.02)), brass));
  const wrap = Array.from({ length: 3 }, (_, i) => paint(tube(Array.from({ length: 25 }, (_, k): V3 => {
    const a = (k / 24) * TAU;
    return [Math.sin(a) * (0.27 + i * 0.03), 0.09 + i * 0.045 + 0.02 * Math.cos(a), Math.sin(a * 2) * (0.1 + i * 0.012)];
  }), 0.034), rope));
  b.frame("elbowR", flip(aim(add(cleat, ...wrap), [1, 0, 0], [0.6, -1.02, 0], [0, 0, 1])), { h: 0.018, name: "halyard cleat" });
  hand(b, { k: 0.94, mat: main, back: main, knuckle: brass, pad: leather });
}

const SEAT = form([
  { y: 0.6, w: 1.18, f: 0.98, k: 0.96, e: 0.94 }, { y: 0.1, w: 1.42, f: 1.12, k: 1.1, e: 0.9 }, { y: -0.5, w: 1.7, f: 1.22, k: 1.24, e: 0.88 }, { y: -1.2, w: 1.84, f: 1.3, k: 1.4, e: 0.88 }, { y: -1.8, w: 1.94, f: 1.38, k: 1.52, e: 0.88 },
]);
function trousers(b: Blueprint): void {
  b.frame("pelvis", paint(add(
    limb([{ y: -0.86, w: 0.38, f: 0.42, b: -0.42, c: 0.12 }, { y: -0.3, w: 0.62, f: 0.58, b: -0.58, c: 0.16 }, { y: 0.5, w: 0.8, f: 0.7, b: -0.7, c: 0.18 }]), move(cyl(0.34, -1.0, 1.0, "x", 0.03), 0, -0.35, 0),
  ), frame), { name: "core" });
  const saddle = form([{ y: -1.02, w: 0.34, f: 0.4, k: 0.4, e: 0.82 }, { y: -0.6, w: 0.5, f: 0.68, k: 0.66, e: 0.82 }, { y: -0.1, w: 0.86, f: 0.88, k: 0.86, e: 0.84 }, { y: 0.34, w: 1.06, f: 0.94, k: 0.92, e: 0.86 }, { y: 0.56, w: 1.04, f: 0.92, k: 0.9, e: 0.9 }]);
  b.armor("pelvis", paint(hull(saddle, [-1.02, -0.6, -0.1, 0.34, 0.56], 0, 20, 0.05), navy), { mat: navy, h: 0.024, name: "seat" });
  b.frame("pelvis", add(
    paint(hull(SEAT, [0.36, 0.5, 0.64], 0.06, 28, 0.03), main), paint(hull(SEAT, [0.4, 0.43], 0.085, 28, 0.01), blue), paint(hull(SEAT, [0.57, 0.6], 0.085, 28, 0.01), blue),
    pin(SEAT, add(paint(extrude(cut2(rect(0.4, 0.24, 0.05), rect(0.29, 0.14, 0.03)), "y", 0, 0.09, 0.02), brass), paint(extrude(rect(0.29, 0.14, 0.02), "y", 0, 0.03, 0.01), dark), paint(move(box(0.026, 0.026, 0.21, 0.01), 0.05, 0.08, 0), brass)), 0.5, 0, 0.07),
    fine(add(...[0.62, 0.8, 0.98, -0.62, -0.8, -0.98].map((a) => pin(SEAT, turned([[0.024, 0], [0.052, 0], [0.052, 0.02, 0.008], [0.024, 0.02]], brass), 0.5, a, 0.06))), 0),
  ), { h: 0.018, name: "web belt" });
  const F: V3 = [0.58, 0.38, 0.8], S: V3 = [1.24, 0.34, 0], B: V3 = [0, 0.36, -0.75];
  const lowF = (s: number): number => mix(-1.22, -1.0, (s + 1) / 2);
  const f: Drape = { from: 0.05, to: 0.86, n: 10, y: [() => 0.36, lowF], ink: [blue], t: 0.11, back: main, edge: main, shift: F };
  const on = (at: V3, s: Solid): Solid => move(s, -at[0], -at[1], -at[2]);
  const button = turned([[0, 0], [0.085, 0, 0.01], [0.085, 0.03, 0.015], [0.055, 0.035], [0.04, 0.025], [0, 0.025]], brass);
  b.armor("skirtF", add(drape(SEAT, f), edgeOf(SEAT, f, lowF, 0.045, main), on(F, paint(tube([0.36, 0, -0.5, -1.0].map((y) => SEAT.at(y, 0.86, -0.05)), 0.045), main)), on(F, paint(tube([0.36, 0, -0.5, -1.22].map((y) => SEAT.at(y, 0.05, -0.05)), 0.045), main))), { mat: blue, h: 0.022, name: "broadfall" });
  b.frame("skirtF", on(F, add(...[0.14, 0.4, 0.66].map((a) => pin(SEAT, button, 0.2, a, 0)), ...[-0.14, -0.48, -0.82].map((y) => pin(SEAT, button, y, 0.72, 0)), fine(paint(tube(trail(SEAT, [[0.06, 0.06], [0.05, 0.5], [0.0, 0.6], [-0.4, 0.6], [-1.02, 0.58]], 0.0, 5), 0.018), main), 1))), { h: 0.018, name: "thirteen buttons" });
  const T = 0.5, lowS = (s: number): number => (Math.abs(s) < T ? mix(-1.0, -1.74, Math.abs(s) / T) : mix(-1.74, -1.0, (Math.abs(s) - T) / (1 - T)));
  const side: Drape = { from: 0.98, to: 2.16, n: 20, bends: [-T, 0, T], y: [() => 0.3, () => -0.42, lowS], ink: [main, blue], t: 0.12, back: navy, edge: main, out: 0.1, shift: S };
  b.armor("skirtS", add(drape(SEAT, side), edgeOf(SEAT, side, lowS, 0.052, main), edgeOf(SEAT, side, () => -0.42, 0.024, brass, 0.06), edgeOf(SEAT, side, () => 0.28, 0.05, blue)), { mat: main, h: 0.022, name: "side swallowtail" });
  b.frame("skirtS", on(S, add(
    paint(skin(SEAT, { y: [0.1, 0.22, 0.34], from: 1.2, to: 1.94, out: 0.02, t: 0.16, n: 6 }), gun), fine(add(...[1.1, 1.57, 2.04].map((a) => pin(SEAT, nut(0.05), 0.06, a, 0.1))), 0),
  )), { h: 0.018, name: "side hinge" });
  const lowB = (s: number): number => mix(-0.96, -1.62, Math.abs(s) ** 0.9);
  const back: Drape = { from: Math.PI - 0.72, to: Math.PI + 0.72, n: 22, bends: [-0.14, 0, 0.14], y: [() => 0.36, lowB], ink: [blue], t: 0.12, back: main, edge: main, shift: B };
  const eyelets = [0.2, -0.04, -0.28, -0.52, -0.76], gap = 0.16;
  b.armor("skirtB", add(drape(SEAT, back), edgeOf(SEAT, back, lowB, 0.052, main), on(B, add(paint(skin(SEAT, { y: [-0.86, -0.3, 0.3], from: Math.PI - 0.07, to: Math.PI + 0.07, out: 0.012, t: 0.06, n: 3 }), scarlet), ...[1, -1].map((k) => paint(skin(SEAT, { y: [-0.92, -0.3, 0.33], from: Math.PI + k * 0.17 - 0.075, to: Math.PI + k * 0.17 + 0.075, out: 0.04, t: 0.07, n: 3 }), navy))))), { mat: blue, h: 0.022, name: "trouser back" });
  b.frame("skirtB", on(B, add(
    ...eyelets.flatMap((y) => [1, -1].map((k) => fine(pin(SEAT, turned([[0.03, 0], [0.062, 0], [0.062, 0.02, 0.008], [0.03, 0.02]], brass), y, Math.PI + k * gap, 0.04), 1))),
    ...eyelets.slice(1).flatMap((y, i) => [1, -1].map((k) => paint(tube([SEAT.at(eyelets[i]!, Math.PI + k * gap, 0.05), SEAT.at((y + eyelets[i]!) / 2, Math.PI, 0.1), SEAT.at(y, Math.PI - k * gap, 0.05)], 0.03), rope))), paint(tube([SEAT.at(0.2, Math.PI - gap, 0.05), SEAT.at(0.2, Math.PI, 0.08), SEAT.at(0.2, Math.PI + gap, 0.05)], 0.03), rope),
    ...[1, -1].map((k) => paint(tube(curve([SEAT.at(-0.76, Math.PI + k * gap, 0.05), SEAT.at(-0.86, Math.PI + k * 0.1, 0.14), SEAT.at(-1.1, Math.PI + k * 0.12, 0.1), SEAT.at(-1.34, Math.PI + k * 0.08, 0.06)], 4), 0.028), rope)),
  )), { h: 0.018, name: "back lacing" });
}

const LEG = form([
  { y: -3.02, w: 0.66, f: 0.7, k: 0.56, x: 0.05, e: 0.86 }, { y: -2.7, w: 0.76, f: 0.8, k: 0.66, x: 0.045, e: 0.84 }, { y: -2.1, w: 0.74, f: 0.8, k: 0.7, x: 0.035, e: 0.82 }, { y: -1.2, w: 0.7, f: 0.78, k: 0.74, x: 0.01, e: 0.82 }, { y: -0.35, w: 0.56, f: 0.62, k: 0.6, x: -0.02, e: 0.88 },
]);
function thighs(b: Blueprint): void {
  b.frame("hip", add(paint(ball(0.5), frame), paint(limb([{ y: -3.4, w: 0.36, f: 0.38, b: -0.38, c: 0.12, x: 0.056 }, { y: -0.2, w: 0.42, f: 0.44, b: -0.44, c: 0.14 }]), frame)), { name: "bone" });
  const N = 6, EDGE = Array.from({ length: N + 1 }, (_, i) => mix(-0.42, -2.78, i / N));
  const slat = (v: number): V2 => {
    if (v < 0) return [EDGE[0]!, 0.16 * v];
    const i = Math.min(N - 1, Math.floor(v / 2)), t = v / 2 - i;
    if (v >= N * 2) return [mix(EDGE[N]!, EDGE[N]! + 0.02, v - N * 2), mix(0.02, -0.2, v - N * 2)];
    return t <= 0.5 ? [mix(EDGE[i]!, EDGE[i + 1]! - 0.03, t * 2), mix(-0.015, 0.06, t * 2)] : [mix(EDGE[i + 1]! - 0.03, EDGE[i + 1]!, t * 2 - 1), mix(0.06, i === N - 1 ? 0.02 : -0.015, t * 2 - 1)];
  };
  b.armor("hip", add(
    patch((a, v) => LEG.at(slat(v)[0], a, slat(v)[1]), { u: run(-Math.PI, Math.PI, 28), v: [[-3, 1], ...Array.from({ length: N * 2 + 1 }, (_, i): Stop => [i, 3]), [N * 2 + 1, 1]], ring: true, flip: true, ink: () => blue }), paint(hull(LEG, [-2.98, -2.88, -2.76], -0.02, 28, 0.03), main), paint(hull(LEG, [-2.9, -2.86], 0.0, 28, 0.01), blue),
  ), { mat: blue, h: 0.024, name: "shutter trouser" });
  b.armor("hip", add(
    paint(skin(LEG, { y: [-2.76, -2.1, -1.2, -0.62], from: 1.36, to: 1.8, out: 0.09, t: 0.06, n: 4 }), main), paint(skin(LEG, { y: [-2.74, -2.1, -1.2, -0.64], from: 1.49, to: 1.67, out: 0.105, t: 0.05, n: 2 }), scarlet),
  ), { mat: main, h: 0.022, name: "side stripe" });
  b.armor("hip", add(
    paint(skin(LEG, { y: [-2.2, -1.9, -1.4, -1.0], from: 2.36, to: TAU - 2.36, out: 0.1, t: 0.12, n: 10, c: 0.03 }), navy), ...[-1.98, -1.75, -1.52, -1.29].map((y) => paint(skin(LEG, { y: [y - 0.05, y + 0.05], from: 2.6, to: TAU - 2.6, out: (q) => 0.105 + (y + 0.05 - q) * 0.45, t: 0.05, n: 6, c: 0.01 }), steel)),
  ), { mat: navy, h: 0.022, name: "thigh vent" });
  b.frame("hip", add(
    fine(add(...EDGE.slice(1).map((y) => pin(LEG, nut(0.036), y + 0.16, 1.58, 0.1)), ...[-2.1, -1.1].flatMap((y) => [2.45, TAU - 2.45].map((a) => pin(LEG, nut(0.04), y, a, 0.1)))), 0),
    ...[-1, 1].flatMap((k) => [-1, 1].map((q) => stay([0.056 + k * 0.72, -3.4, 0.055 + q * 0.44], [0.04 + k * 0.76, -2.54, 0.04 + q * 0.42], 0.05))), paint(hull(LEG, [-2.7, -2.58, -2.46], 0.1, 28, 0.025), gun), ...[-1, 1].flatMap((k) => [-1, 1].map((q) => paint(move(box(0.11, 0.13, 0.1, 0.03), 0.04 + k * 0.74, -2.56, 0.04 + q * 0.42), gun))),
  ), { h: 0.018, name: "leg stays" });
  const wheels = add(aim(sheave(0.48, 0.09), [1, 0, 0], [0.72, 0, 0]), aim(sheave(0.48, 0.09), [-1, 0, 0], [-0.72, 0, 0]));
  b.frame("cuff", add(turnX(cylm(0.4, -0.66, 0.66, frame)), wheels), { h: 0.018, name: "knee sheaves" });
}

const GAITER = form([
  { y: -3.72, w: 0.86, f: 1.06, k: 0.86, x: 0.055, z: 0.0, e: 0.94 }, { y: -3.56, w: 0.768, f: 0.925, k: 0.768, x: 0.053, z: -0.03, e: 0.94 }, { y: -3.38, w: 0.698, f: 0.816, k: 0.7, x: 0.05, z: -0.045, e: 0.94 }, { y: -3.14, w: 0.64, f: 0.715, k: 0.65, x: 0.045, z: -0.055, e: 0.94 }, { y: -2.8, w: 0.612, f: 0.65, k: 0.635, x: 0.038, z: -0.06, e: 0.94 }, { y: -2.1, w: 0.68, f: 0.68, k: 0.78, x: 0.025, z: -0.04, e: 0.92 }, { y: -1.3, w: 0.78, f: 0.8, k: 0.86, x: 0.01, z: -0.02, e: 0.9 }, { y: -0.7, w: 0.8, f: 0.88, k: 0.74, x: 0, z: 0, e: 0.9 }, { y: -0.36, w: 0.82, f: 0.94, k: 0.6, x: 0, z: 0, e: 0.9 },
]);
function gaiters(b: Blueprint): void {
  b.frame("knee", paint(limb([{ y: -3.7, w: 0.32, f: 0.3, b: -0.42, c: 0.12, x: 0.055 }, { y: -0.2, w: 0.38, f: 0.42, b: -0.42, c: 0.14 }]), frame), { h: 0.02, name: "bone" });
  const top = (s: number): number => mix(-0.3, -0.86, 0.5 - 0.5 * Math.cos(Math.PI * Math.min(1, Math.abs(s) / 0.62)));
  const o: Drape = { from: -Math.PI, to: Math.PI, n: 36, rows: 16, y: [top, () => -3.72], ink: [canvas], t: 0.1, back: navy, edge: canvas };
  b.armor("knee", add(drape(GAITER, o), edgeOf(GAITER, o, top, 0.06, leather)), { mat: canvas, h: 0.024, name: "laced gaiter" });
  const rail = (a: number, r: number, mat: number, from = -1.0, to = -3.6): Solid => paint(tube(Array.from({ length: 17 }, (_, i) => GAITER.at(mix(from, to, i / 16), a, 0)), r), mat);
  b.armor("knee", add(
    paint(skin(GAITER, { y: [-3.62, -3.4, -2.9, -2.1, -1.3, -0.96], from: Math.PI / 2 - 0.32, to: Math.PI / 2 + 0.32, out: 0.05, t: 0.08, n: 5, c: 0.02 }), main), paint(hull(GAITER, [-3.76, -3.68, -3.6], 0.05, 30, 0.02), leather),
    ...[0.62, -0.62].map((a) => rail(a, 0.034, canvas)), rail(-Math.PI / 2, 0.04, canvas),
  ), { mat: main, h: 0.022, name: "gaiter seams" });
  const hooks = Array.from({ length: 8 }, (_, i) => -1.14 - i * 0.32), g = 0.2;
  b.frame("knee", add(
    ...hooks.flatMap((y) => [1, -1].map((k) => fine(pin(GAITER, turned([[0, 0], [0.04, 0], [0.04, 0.04], [0.062, 0.06, 0.01], [0.062, 0.08, 0.01], [0, 0.09]], brass), y, Math.PI / 2 + k * g, 0.05), 1))),
    ...hooks.slice(1).flatMap((y, i) => [1, -1].map((k) => paint(tube([GAITER.at(hooks[i]!, Math.PI / 2 + k * g, 0.085), GAITER.at((y + hooks[i]!) / 2, Math.PI / 2, 0.1 + (k > 0 ? 0.03 : 0)), GAITER.at(y, Math.PI / 2 - k * g, 0.085)], 0.032), scarlet))), paint(tube([GAITER.at(hooks[0]!, Math.PI / 2 - g, 0.085), GAITER.at(hooks[0]!, Math.PI / 2, 0.1), GAITER.at(hooks[0]!, Math.PI / 2 + g, 0.085)], 0.032), scarlet),
  ), { h: 0.018, name: "red lacing" });
  const strap = (y: number, h: number): Solid => paint(hull(GAITER, [y - h, y, y + h], 0.045, 30, 0.015), leather);
  b.frame("knee", add(
    strap(-1.02, 0.07), pin(GAITER, add(paint(extrude(cut2(rect(0.15, 0.13, 0.03), rect(0.09, 0.075, 0.02)), "y", 0, 0.05, 0.012), brass), paint(move(box(0.014, 0.014, 0.12, 0.005), 0, 0.045, 0), brass)), -1.02, 0.5, 0.05),
    ...[-1, 1].flatMap((k) => [-1, 1].map((q) => stay([k * 0.72, 0, q * 0.44], [k * 0.86, -0.9, q * 0.36], 0.05))),
  ), { h: 0.018, name: "gaiter strap" });
  const CAP = form([{ y: -0.9, w: 0.5, f: 0.4, k: 0.3 }, { y: -0.4, w: 0.64, f: 0.56, k: 0.3 }, { y: 0, w: 0.66, f: 0.6, k: 0.3 }, { y: 0.4, w: 0.56, f: 0.5, k: 0.3 }, { y: 0.66, w: 0.4, f: 0.34, k: 0.3 }]), SP = 0.52;
  const cap = (s: Solid): Solid => move(turn(s, -0.06, 0, 0), 0.0, 0.0, 0.46), brow = (s: number): number => 0.62 - 0.42 * s * s, chin = (s: number): number => (Math.abs(s) < SP ? mix(-0.56, -0.98, Math.abs(s) / SP) : mix(-0.98, -0.34, (Math.abs(s) - SP) / (1 - SP)));
  const pad: Drape = { from: -1.4, to: 1.4, n: 20, bends: [-SP, 0, SP], y: [brow, () => -0.02, chin], ink: [main, blue], t: 0.12, back: navy, edge: main };
  b.armor("knee", cap(add(drape(CAP, pad), edgeOf(CAP, pad, chin, 0.05, main), edgeOf(CAP, pad, brow, 0.05, blue), edgeOf(CAP, pad, () => -0.02, 0.026, brass, 0.06))), { mat: main, h: 0.022, name: "knee swallowtail" });
  b.frame("knee", cap(add(
    ...[0.12, 0.24, 0.36].map((y) => paint(skin(CAP, { y: [y - 0.036, y + 0.036], from: -0.42, to: 0.42, out: (q) => 0.012 + (y + 0.036 - q) * 0.5, t: 0.05, n: 5, c: 0.008 }), blue)), fine(add(...[-1.1, 1.1].map((a) => pin(CAP, nut(0.045), 0.14, a, 0))), 0),
  )), { h: 0.018, name: "knee louvres" });
  const PACK = form([
    { y: -2.36, w: 0.3, f: 0.2, k: 0.3, z: -0.84, e: 0.8 }, { y: -2.16, w: 0.44, f: 0.26, k: 0.42, z: -0.84, e: 0.7 }, { y: -1.5, w: 0.48, f: 0.3, k: 0.44, z: -0.86, e: 0.68 }, { y: -1.2, w: 0.42, f: 0.26, k: 0.34, z: -0.84, e: 0.72 }, { y: -1.04, w: 0.3, f: 0.2, k: 0.18, z: -0.82, e: 0.8 },
  ]);
  const d = unit([0, 0.94, 0.34]), mouth: V3 = [0.03, -2.78, -1.24], put = (s: Solid): Solid => aim(s, d, mouth, [0, 0, 1]);
  b.armor("knee", add(paint(hull(PACK, [-2.36, -2.16, -1.5, -1.2, -1.04], 0, 24, 0.05), blue), paint(hull(PACK, [-2.1, -2.03], 0.02, 24, 0.01), main), put(jet(0.34, 0.62, main, scarlet))), { mat: blue, h: 0.02, name: "calf pack" });
  b.frame("knee", add(
    put(core(0.34, 0.62)), paint(skin(PACK, { y: [-1.92, -1.6, -1.28], from: Math.PI - 0.62, to: Math.PI + 0.62, out: 0.045, t: 0.06, n: 8, c: 0.015 }), dark), ...[-1.8, -1.6, -1.4].map((y) => paint(skin(PACK, { y: [y - 0.055, y + 0.055], from: Math.PI - 0.56, to: Math.PI + 0.56, out: (q) => 0.05 + (y + 0.055 - q) * 0.55, t: 0.05, n: 8, c: 0.01 }), steel)),
    paint(skin(GAITER, { y: [-1.86, -1.79, -1.72], from: Math.PI / 2 + 0.36, to: TAU - 0.66, out: 0.045, t: 0.07, n: 18, c: 0.015 }), leather), pin(GAITER, add(paint(extrude(cut2(rect(0.13, 0.11, 0.03), rect(0.075, 0.06, 0.02)), "y", 0, 0.05, 0.012), brass), paint(move(box(0.012, 0.012, 0.1, 0.005), 0, 0.045, 0), brass)), -1.79, TAU - 0.86, 0.04), fine(add(...[1, -1].flatMap((k) => [-1.24, -1.96].map((y) => pin(PACK, nut(0.036), y, Math.PI + k * 0.5, 0.02)))), 0),
  ), { h: 0.018, name: "calf pack fittings" });
  b.nozzle("knee", mouth, [-d[0], -d[1], -d[2]], 0.31, "leg");
}

const SOLE = -1.1;
function feet(b: Blueprint): void {
  const heel = form([{ y: SOLE + 0.26, w: 0.53, f: 0.74, k: 0.82, e: 0.84 }, { y: SOLE + 0.48, w: 0.5, f: 0.76, k: 0.72, e: 0.84 }, { y: -0.3, w: 0.5, f: 0.68, k: 0.56, e: 0.9 }, { y: 0.1, w: 0.48, f: 0.54, k: 0.5, e: 0.94 }]);
  const tread = (z0: number, z1: number, y0: number, y1: number, grow = 0): Solid => extrude(poly([[-0.55 - grow, z1], [-0.55 - grow, -0.4, 0.2], [-0.36, z0 - grow, 0.2], [0.36, z0 - grow, 0.2], [0.55 + grow, -0.4, 0.2], [0.55 + grow, z1]]), "y", y0, y1, 0.03);
  b.armor("ankle", add(
    paint(hull(heel, [SOLE + 0.26, SOLE + 0.48, -0.3, 0.1], 0, 24, 0.05), navy), paint(tread(-0.92, 0.62, SOLE + 0.18, SOLE + 0.32), gun), paint(tread(-0.9, -0.14, SOLE, SOLE + 0.19), steel),
    paint(skin(heel, { y: [SOLE + 0.36, SOLE + 0.48, -0.3, 0.04], from: Math.PI - 0.34, to: Math.PI + 0.34, out: 0.045, t: 0.07, n: 4, c: 0.02 }), main), paint(skin(heel, { y: [SOLE + 0.36, SOLE + 0.48, -0.3, 0.04], from: Math.PI - 0.12, to: Math.PI + 0.12, out: 0.06, t: 0.05, n: 2, c: 0.01 }), blue),
  ), { mat: navy, h: 0.022, name: "heel" });
  b.frame("ankle", add(
    paint(ball(0.42), rubber), paint(tube([[0.58, -0.1, 0.12], [0.6, -0.66, 0.1], [0.5, SOLE + 0.13, 0.08], [-0.5, SOLE + 0.13, 0.08], [-0.6, -0.66, 0.1], [-0.58, -0.1, 0.12]], 0.05), leather), move(turnX(add(cylm(0.17, -0.62, 0.62, steel), cylm(0.22, -0.68, -0.5, gun), cylm(0.22, 0.5, 0.68, gun))), 0, -0.72, 0.9),
  ), { h: 0.02, name: "instep strap" });
  const LOW = SOLE + 0.72, plan: V2[] = [[0.03, 0.5], [0.28, 1.26], [0.6, 1.2], [0.69, 0.36], [0.6, -0.16], [0.03, -0.16]];
  const slab = (y0: number, y1: number, k: number, mat: number): Solid => paint(extrude(poly(plan.map(([x, z], i): Dot => [0.35 + (x - 0.35) * k, 0.4 + (z - 0.4) * k, i === 1 || i === 2 ? 0.07 : 0]).reverse()), "y", LOW + y0, LOW + y1, 0.025), mat);
  b.armor("toe", sym(add(
    prong(LOW + 0.2, -0.16, 1.24, 0), slab(0.1, 0.22, 1, gun), slab(0, 0.12, 0.96, steel), prong(LOW + 0.2, 0.86, 1.28, 0.03, brass),
  )), { mat: navy, h: 0.022, name: "swallowtail toe" });
  b.frame("toe", sym(fine(add(...[0.1, 0.4].map((z) => move(nut(0.045), 0.36, LOW + 0.81 - Math.max(0, z + 0.02) ** 1.2 * 0.3, z))), 0)), { h: 0.018, name: "toe rivets" });
}
const prong = (y0: number, z0: number, z1: number, grow: number, mat: number = navy): Solid => {
  const inner = (z: number): number => (z < 0.5 ? 0.03 : mix(0.03, 0.28, (z - 0.5) / 0.76)), outer = (z: number): number => (z < 0.36 ? mix(0.6, 0.69, (z + 0.16) / 0.52) : mix(0.69, 0.6, (z - 0.36) / 0.86));
  const high = (z: number): number => y0 + 0.54 - Math.max(0, z + 0.02) ** 1.2 * 0.3;
  const zs = [z0, 0.36, 0.5, 0.86, z1].filter((z, i, l) => z >= z0 && l.indexOf(z) === i);
  return patch((u, v) => {
    const end = v > zs.length - 1, i = Math.min(zs.length - 2, Math.floor(v)), z = end ? z1 : mix(zs[i]!, zs[i + 1]!, v - i), h = high(z) + grow, a = inner(z) - grow, c = outer(z) + grow, m = (a + c) / 2 + 0.02;
    const row: V2[] = [[a, y0], [a, h - 0.17], [a + 0.1, h], [m, h + 0.05], [c - 0.13, h], [c, h - 0.19], [c, y0]];
    const j = Math.min(row.length - 2, Math.floor(u)), p = row[j]!, q = row[j + 1]!, y = mix(p[1], q[1], u - j), t = end ? v - (zs.length - 1) : 0;
    return [mix(mix(p[0], q[0], u - j), m, t * 0.12), mix(y, y0, t), z + t * 0.05];
  }, { u: Array.from({ length: 7 }, (_, i): Stop => [i, 3]), v: Array.from({ length: zs.length + 1 }, (_, i): Stop => [i, 3]), flip: true, ink: () => mat });
};

function staff(b: Blueprint, bone: string): void {
  const spiral = (r: number, z0: number, z1: number, turns: number, n: number): V3[] => Array.from({ length: n + 1 }, (_, i): V3 => {
    const a = (i / n) * turns * TAU;
    return [Math.cos(a) * r, Math.sin(a) * r, mix(z0, z1, i / n)];
  });
  b.armor(bone, add(
    alongZ([[0, -1.56], [0.1, -1.56, 0.03], [0.21, -1.42, 0.06], [0.23, -1.24, 0.05], [0.15, -1.08, 0.03], [0, -1.08]], brass), alongZ([[0, -1.12], [0.16, -1.12], [0.175, -0.1], [0.16, 0.86], [0, 0.86]], leather),
    alongZ([[0, 0.82], [0.2, 0.82], [0.38, 0.92, 0.03], [0.38, 1.02, 0.03], [0.24, 1.12, 0.03], [0.2, 1.3, 0.02], [0, 1.3]], brass), alongZ([[0, 1.26], [0.14, 1.26], [0.13, 7.8], [0, 7.8]], main),
    alongZ([[0.05, 2.26], [0.18, 2.26, 0.02], [0.18, 2.48, 0.02], [0.05, 2.48]], brass), ...[1.5, 1.72, 2.94, 3.14].map((z) => alongZ([[0.05, z], [0.148, z, 0.01], [0.148, z + 0.12, 0.01], [0.05, z + 0.12]], blue)),
    alongZ([[0.05, 3.26], [0.17, 3.26, 0.02], [0.22, 3.34, 0.02], [0.22, 3.42, 0.01], [0.05, 3.42]], brass),
  ), { mat: main, h: 0.018, name: `${bone} staff` });
  b.frame(bone, add(fine(paint(tube(spiral(0.17, 1.3, 3.26, 3, 42), 0.026), rubber), 1), fine(paint(tube(spiral(0.18, -1.02, 0.78, 11, 110), 0.02), leather), 0)), { h: 0.016, name: `${bone} cable` });
  const leaf = extrude(poly([[8.52, 0.16], [8.62, 0.34, 0.05], [8.92, 0.5, 0.14], [9.36, 0.38, 0.3], [10.1, 0.06, 0.02], [10.06, 0.03], [9.56, 0.08, 0.2], [9.2, 0.2, 0.08], [8.9, 0.22, 0.04], [8.6, 0.2]]), "x", -0.055, 0.055, 0.035);
  const tip = (s: Solid): Solid => move(s, 0, 0, -0.6);
  b.armor(bone, tip(add(
    alongZ([[0, 8.3], [0.24, 8.3, 0.02], [0.3, 8.38, 0.02], [0.3, 8.5, 0.02], [0.2, 8.6, 0.02], [0, 8.6]], brass), paint(add(leaf, turn(leaf, 0, 0, Math.PI)), steel),
    alongZ([[0, 8.56], [0.15, 8.56], [0.15, 8.92], [0.185, 8.96, 0.015], [0.185, 9.26, 0.02], [0.13, 9.26, 0.01], [0.115, 9.1], [0, 9.1]], gun),
  )), { mat: steel, h: 0.016, name: `${bone} finial` });
  b.frame(bone, tip(add(alongZ([[0, 9.08], [0.118, 9.08], [0.118, 9.13], [0, 9.13]], eye), fine(add(...[8.66, 8.74, 8.82].map((z) => alongZ([[0.05, z], [0.18, z], [0.18, z + 0.035], [0.05, z + 0.035]], gun))), 0))), { h: 0.014, name: `${bone} muzzle` });
}

function bunting(b: Blueprint, bone: string, k: number): void {
  const Y0 = 0.17, Y1 = 3.9, Z0 = -0.24, Z1 = 4.0;
  const wave = (y: number, z: number): number => Math.max(0, (y - Y0) / (Y1 - Y0)) ** 0.75 * (0.44 * Math.sin(1.5 * y + 0.36 * z + 0.5) + 0.13 * Math.sin(3.1 * y - 0.9 * z + 1.1));
  const at = (y: number, z: number, out = 0): V3 => {
    const e = 0.01, dy = (wave(y + e, z) - wave(y - e, z)) / (2 * e), dz = (wave(y, z + e) - wave(y, z - e)) / (2 * e), l = Math.hypot(1, dy, dz);
    return [k * wave(y, z) + out / l, k * y - (k * k * dy * out * k) / l, z - (k * dz * out) / l];
  };
  const lay = (p: number, s: number): V2 => {
    const wide = s * Math.max(0.012, Math.min(p, 2 - p)), a = (p + wide) / 2, c = (p - wide) / 2;
    return [mix(Y0, Y1, a), mix(Z1, Z0, c)];
  };
  const u = join(run(0, 1, 18, 1), run(1, 2, 18, 1)), v = run(-1, 1, 30), ink = (p: number): number => (p < 1 ? buntY : buntR);
  const edge = (a: V2, c: V2, n: number): V3[] => Array.from({ length: n + 1 }, (_, i) => at(mix(a[0], c[0], i / n), mix(a[1], c[1], i / n)));
  const line = (a: V2, c: V2, r: number, mat: number, n = 22): Solid => paint(tube(edge(a, c, n), r), mat);
  const I = 0.2;
  b.armor(bone, add(
    patch((p, s) => at(...lay(p, s), k * 0.025), { u, v, ink, flip: k < 0, t: 0.05, twin: true, edge: buntR }),
    line([Y0, Z0], [Y0, Z1], 0.055, buntY, 4), line([Y0, Z1], [Y1, Z1], 0.055, buntY), line([Y1, Z1], [Y1, Z0], 0.055, buntR, 6), line([Y1, Z0], [Y0, Z0], 0.055, buntR),
  ), { mat: buntY, h: 0.024, name: `${bone} bunting` });
  b.frame(bone, add(
    alongZ([[0, Z0], [0.19, Z0, 0.02], [0.2, Z0 + 0.3], [0.2, Z1 - 0.3], [0.19, Z1, 0.02], [0, Z1]], canvas), ...[Z0 + 0.06, (Z0 + Z1) / 2 - 0.05, Z1 - 0.16].map((z) => alongZ([[0.1, z], [0.235, z, 0.02], [0.235, z + 0.1, 0.02], [0.1, z + 0.1]], brass)),
    fine(add(line([Y0 + I, Z1 - I], [Y1 - I, Z1 - I], 0.052, buntY), line([Y0, Z0], [Y1, Z1], 0.05, buntR), line([Y0 + I, Z0 + I], [Y1 - I, Z0 + I], 0.052, buntR), line([Y1 - I, Z0 + I], [Y1 - I, Z1 - I], 0.052, buntR, 6)), 1),
  ), { h: 0.018, name: `${bone} sleeve` });
}

export function broadside(b: Blueprint): void {
  b.frame("salvo", turnZ(add(
    turned([[0, -2.2], [0.54, -2.2, 0.02], [0.84, -1.84, 0.12], [0.89, -1.5], [0, -1.5]], brass), tracer(0.2, -2.2),
    turned([[0, -1.54], [0.92, -1.54, 0.01], [0.92, -0.84], [0, -0.84]], navy), ...[-1.34, -1.06].map((y) => turned([[0.84, y - 0.1], [0.985, y - 0.07, 0.02], [0.985, y + 0.07, 0.02], [0.84, y + 0.1]], brass)),
    wrapped(0.92, -0.86, 0.16, { cols: 8, rows: 2, n: 2, ink: (c, r) => ((c + r) % 2 ? blue : main) }), turned([[0, 0.14], [0.92, 0.14], [0.92, 0.5], [0, 0.5]], yellow),
    turned([[0, 0.48], [0.92, 0.48, 0, 0.16], [0.33, 2.36], [0, 2.36]], scarlet), turned([[0, 2.3], [0.38, 2.3, 0.02], [0.34, 2.5, 0.02], [0.24, 2.54], [0.16, 2.86, 0.05], [0, 2.9]], brass),
  )), { h: 0.03, name: "broadside shell" });
}

export function signal(b: Blueprint): void {
  const ribbon = (a: number, mat: number, l: number): Solid => patch((u, v) => {
    const w = (u - 0.5) * 0.3, q = 0.2 + 0.2 * v, y = -1.2 - l * v, k = a + Math.sin(v * 5 + a) * 0.22;
    return [Math.sin(k) * q + Math.cos(k) * w, y, Math.cos(k) * q - Math.sin(k) * w];
  }, { u: run(0, 1, 1), v: run(0, 1, 6), t: 0.05, twin: true, lip: 0, ink: () => mat });
  b.frame("flare", turnZ(add(
    turned([[0, -1.3], [0.3, -1.3, 0.02], [0.4, -1.22, 0.02], [0.4, -1.08, 0.02], [0.33, -1.02], [0, -1.02]], brass), turned([[0, -1.04], [0.35, -1.04], [0.35, 0.56], [0, 0.56]], scarlet),
    ...[-0.78, 0.26].map((y) => turned([[0.3, y - 0.12], [0.362, y - 0.12], [0.362, y + 0.12], [0.3, y + 0.12]], main)), turned([[0.3, -0.5], [0.362, -0.5], [0.362, -0.02], [0.3, -0.02]], yellow),
    turned([[0.24, 0.5], [0.4, 0.52, 0.02], [0.46, 0.74, 0.02], [0.4, 0.78, 0.01], [0.24, 0.7]], brass), turned([[0, 0.6], [0.3, 0.6], [0.4, 0.96, 0.16], [0.26, 1.44, 0.1], [0, 1.66]], beacon),
    paint(around(tube([[0, 0.72, 0.42], [0, 1.02, 0.47], [0, 1.4, 0.33]], 0.028), "y", 4), brass), ribbon(0, buntR, 1.5), ribbon(2.09, buntY, 1.2), ribbon(4.19, buntW, 1.7),
  )), { h: 0.03, name: "signal flare" });
}
