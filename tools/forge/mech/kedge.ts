import { Blueprint } from "../blueprint.ts";
import { glide } from "../form.ts";
import { both, laid, lie, nut as hexNut, rail3, spread } from "../joinery.ts";
import { type Lines, bead, brushed, cap, inscribe, lines, moulding, onto, surface } from "../lines.ts";
import { HARD, KIND, M, above, aim, bellows, below, between, bolt, cord, fromFront, fromSide, hand, hatch, hose, hub, kort, lamp, land, lay, piston, probe, squash, stout, wing } from "../kit.ts";
import { type Shape, type Slice, type Solid, type Stop, type V2, type V3, add, apart, around, ball, box, circle, curve, cut, cut2, cyl, extrude, fine, flip, groove, grow, half, lathe, limb, link, loft, meet, mirrored, move, only, paint, plate, poly, prism, rect, ring, sink, spin, spline, stud, sym, sym2, tint, tube, turn, turn2, views, weld, wire2 } from "../sdf.ts";
import { type Dot, TAU, mix, oct, pare, run, strip, turnX, turnZ, turned } from "../turnery.ts";

const { main, second, accent, frame, steel, rubber, eye, trim, dark, glass, gun, rope, cloth, extra: lead, more: hide, lamp: glow, star: amber } = M;

export const KEDGE = {
  ...HARD,
  [main]: { color: 0x2a625d, rough: 0.4, metal: 0, kind: KIND.works },
  [second]: { color: 0xc9ba92, rough: 0.5, metal: 0 },
  [accent]: { color: 0xc94d2a, rough: 0.42, metal: 0 },
  [frame]: { color: 0x45433f, rough: 0.5, metal: 0.4 },
  [steel]: { color: 0x9b9a94, rough: 0.34, metal: 1 },
  [rubber]: { color: 0x201e1e, rough: 0.82, metal: 0 },
  [eye]: { color: 0x74e6bd, rough: 0.2, metal: 0, glow: 0.5 },
  [trim]: { color: 0xa67d3c, rough: 0.34, metal: 1 },
  [lead]: { color: 0x565c62, rough: 0.62, metal: 0.35, kind: KIND.cast },
  [hide]: { color: 0x4b3023, rough: 0.76, metal: 0 },
  [cloth]: { color: 0xa78e60, rough: 0.9, metal: 0, kind: KIND.cloth },
  [rope]: { color: 0xd8caa2, rough: 0.92, metal: 0 },
  [gun]: { color: 0x474b4e, rough: 0.4, metal: 0.6 },
  [glow]: { color: 0xffdc98, rough: 0.2, metal: 0, glow: 0.3 },
  [amber]: { color: 0xffa528, rough: 0.2, metal: 0, glow: 1 },
};

const DRUM: V3 = [0, 1.55, -2.75];
const BOOM: V3 = [1.5, 2.85, -1.1];
const TIP: V3 = [0.6, 5.35, 2.9];

const linen = M.white, sole2 = M.wood;
const ringed = (ys: readonly number[], w: readonly number[], f: readonly number[], k: readonly number[], x = 0, crease: (y: number, a: number) => number = () => 0): Lines => {
  const gw = glide(ys, w), gf = glide(ys, f), gk = glide(ys, k), top = ys.at(-1)!, foot = ys[0]!;
  return surface((u, v) => {
    const a = u * TAU, y = mix(top, foot, v), s = Math.sin(a), c = Math.cos(a), r = 1 + crease(y, a);
    return [x + s * gw(y) * r, y, c * (c > 0 ? gf(y) : gk(y)) * r];
  }, false);
};
const outward = (l: Lines): Lines => (l.n(0.25, 0.5)[0] > 0 ? l : surface((u, v) => l.at(u, v), true));
const girdle = (l: Lines, v: number | ((u: number) => number), w: number, h: number, coat: number, o: { from?: number; to?: number; out?: number; n?: number } = {}): Solid => {
  const at = typeof v === "number" ? () => v : v, whole = o.from === undefined, a = o.from ?? 0, c = o.to ?? 1;
  return moulding((s) => {
    const u = mix(a, c, s), n = l.n(u, at(u));
    return { at: l.at(u, at(u), o.out ?? 0), x: [0, 1, 0], y: n };
  }, [[-w, h - 0.06], [w, h - 0.06], [w * 0.88, h], [-w * 0.88, h]], run(0, 1, o.n ?? 26).map((q) => q[0]), coat, whole ? { ring: true } : {});
};
const buckle = (w: number): Solid => add(
  paint(extrude(cut2(rect(w * 1.05, w * 1.25, 0.03), rect(w * 0.62, w * 0.8, 0.02)), "y", 0, 0.05, 0.012), trim), paint(move(box(w * 0.12, 0.022, w * 1.15, 0.008), 0, 0.055, 0), trim),
  paint(extrude(poly([[w * 0.7, -w * 0.72], [w * 2.6, -w * 0.72], [w * 3.0, 0], [w * 2.6, w * 0.72], [w * 0.7, w * 0.72]]), "y", 0.0, 0.035), hide), ...[1.5, 2.1].map((x) => fine(move(cyl(w * 0.14, 0, 0.045, "y"), x * w, 0, 0), 0)),
);
const rivetsOn = (l: Lines, list: readonly V2[], coat: number, r = 0.042, out = 0): Solid => fine(paint(add(...list.map(([u, v]) => aim(turned([[0, -0.02], [r, -0.02], [r * 0.95, 0.012], [r * 0.55, r * 0.68], [0, r * 0.8]], coat), l.n(u, v), l.at(u, v, out)))), coat), 0);
const TROUSER = ringed([-2.25, -2.02, -1.8, -1.5, -1.2, -0.9, -0.6, -0.2], [0.72, 0.82, 0.76, 0.87, 0.9, 0.8, 0.86, 0.68], [0.76, 0.88, 0.8, 0.94, 0.97, 0.86, 0.92, 0.7], [0.7, 0.8, 0.74, 0.84, 0.87, 0.78, 0.82, 0.64], 0.03, (y, a) => 0.026 * Math.sin(y * 13 + 1.5 * Math.sin(a + 0.6) + 0.8 * Math.sin(2 * a)) + 0.014 * Math.sin(y * 23 - 2 * Math.cos(a) + 1));
const CUISSE = outward(ringed([-2.0, -1.55, -1.0, -0.35], [0.98, 1.02, 1.0, 0.82], [1.04, 1.09, 1.06, 0.84], [0.9, 0.95, 0.92, 0.76], 0.03)).part((u, v) => [mix(-0.12, 0.235, u) + 0.03 * (1 - v) * (0.5 - u), mix(0.0, 0.94, v) + 0.07 * (u - 0.3) ** 2, 0]);
const BOOT = outward(ringed([-3.35, -2.7, -1.9, -1.2, -0.55], [0.94, 0.88, 0.76, 0.73, 0.82], [1.02, 0.96, 0.8, 0.72, 0.82], [1.1, 1.04, 0.9, 0.82, 0.86], 0.04, (y, a) => 0.02 * Math.sin(y * 12 + 1.6 * Math.sin(a - 0.5)) + 0.012 * Math.sin(y * 21 + 2 * Math.cos(a))));
const GREAVE = outward(ringed([-3.3, -2.85, -2.2, -1.5, -0.95, -0.42], [1.14, 1.08, 0.93, 0.87, 0.92, 1.0], [1.26, 1.18, 1.0, 0.88, 0.92, 1.02], [1.26, 1.2, 1.04, 0.94, 0.94, 0.98], 0.04)).part((u, v) => {
  const a = Math.abs(u - 0.5) * 2;
  return [mix(-0.315, 0.315, u) + (u - 0.5) * 0.05 * v, mix(0.12 + 0.05 * Math.cos(a * Math.PI), 1, v), 0.035 * Math.max(0, 1 - a * 9)];
});
const LAST = ((): Lines => {
  const zs = [0.7, 0.42, 0.0, -0.45, -0.85, -1.16, -1.3], w = [0.56, 0.66, 0.7, 0.68, 0.58, 0.36, 0.02], top = [-0.62, -0.34, -0.02, 0.06, 0.0, -0.1, -0.16];
  return lines(zs.map((z, i) => [[0, top[i]!, z], [w[i]! * 0.5, top[i]! - 0.05, z], [w[i]! * 0.86, mix(top[i]!, -0.86, 0.34), z], [w[i]! * 1.04, mix(top[i]!, -0.86, 0.72), z], [w[i]! * 1.06, -0.86, z]] as V3[]));
})();
const CAP = ((): Lines => {
  const c: V3 = [0.84, -0.12, 0], r: V3 = [1.2, 1.06, 1.36], n: V3 = [0.362, 0.932, 0], t: V3 = [0.932, -0.362, 0];
  const spot = (a: number, f: number): V3 => [0, 1, 2].map((k) => c[k]! + r[k]! * (n[k]! * Math.cos(f) + (t[k]! * Math.cos(a) + (k === 2 ? 1 : 0) * Math.sin(a)) * Math.sin(f))) as unknown as V3;
  const seen = new Map<number, number>(), rim = (a: number): number => {
    let f = seen.get(a);
    if (f !== undefined) return f;
    f = 0;
    for (let step1 = 0.5; step1 > 0.002; step1 /= 2) while (((p) => p[0] > 0.16 && -0.362 * p[0] - 0.932 * p[1] < 0.24)(spot(a, f! + step1)) && f + step1 < 2.4) f += step1;
    seen.set(a, f);
    return f;
  };
  return surface((u, v) => spot(u * TAU, Math.max(0.0005, v) * rim(u * TAU)), false);
})();
const mirrorOf = (l: Lines): Lines => {
  const raw = (u: number, v: number): V3 => {
    const p = l.at(u, v);
    return [-p[0], p[1], p[2]];
  }, m = surface(raw, false), a = l.n(0.3, 0.5), c = m.n(0.3, 0.5);
  return a[0] * -c[0] + a[1] * c[1] + a[2] * c[2] > 0 ? m : surface(raw, true);
};
const less3 = (a: V3, c: V3): V3 => [a[0] - c[0], a[1] - c[1], a[2] - c[2]];
const unit3 = (a: V3): V3 => {
  const l = Math.hypot(...a);
  return [a[0] / l, a[1] / l, a[2] / l];
};
const SLEEVE = outward(ringed([-1.42, -1.1, -0.72, -0.3], [0.5, 0.54, 0.48, 0.5], [0.5, 0.54, 0.48, 0.5], [0.5, 0.54, 0.48, 0.5], 0.05, (y, a) => 0.035 * Math.sin(y * 15 + 1.4 * Math.sin(a + 0.9)) + 0.018 * Math.sin(y * 27 - 2 * Math.cos(a))));
const FOREARM = outward(ringed([-2.06, -1.7, -1.1, -0.46], [0.66, 0.67, 0.6, 0.5], [0.64, 0.65, 0.59, 0.5], [0.66, 0.68, 0.62, 0.52], 0.02));
const FLAP = lines([
  [[-0.42, 0.2, 0.1], [-0.47, -0.22, 0.17], [-0.47, -0.66, 0.2], [-0.42, -1.06, 0.18], [-0.33, -1.38, 0.1]],
  [[-0.12, 0.2, 0.15], [-0.14, -0.28, 0.27], [-0.14, -0.78, 0.31], [-0.1, -1.3, 0.26], [-0.04, -1.7, 0.1]],
  [[0.14, 0.2, 0.17], [0.16, -0.28, 0.32], [0.17, -0.8, 0.36], [0.16, -1.34, 0.3], [0.14, -1.78, 0.12]],
  [[0.38, 0.2, 0.15], [0.46, -0.28, 0.27], [0.5, -0.78, 0.31], [0.44, -1.3, 0.25], [0.34, -1.68, 0.1]],
  [[0.6, 0.2, 0.1], [0.74, -0.22, 0.16], [0.78, -0.66, 0.19], [0.74, -1.02, 0.17], [0.64, -1.34, 0.1]],
]);
const HAUNCH = lines([
  [[0.24, 0.32, 0.62], [0.36, -0.14, 0.75], [0.4, -0.62, 0.8], [0.4, -1.06, 0.74], [0.34, -1.44, 0.6]],
  [[0.28, 0.32, 0.34], [0.46, -0.2, 0.42], [0.53, -0.74, 0.45], [0.51, -1.3, 0.38], [0.38, -1.78, 0.28]],
  [[0.29, 0.32, 0.0], [0.48, -0.2, 0.0], [0.56, -0.76, 0.0], [0.54, -1.34, 0.0], [0.4, -1.88, 0.0]],
  [[0.28, 0.32, -0.34], [0.46, -0.2, -0.42], [0.53, -0.74, -0.45], [0.51, -1.3, -0.38], [0.38, -1.78, -0.28]],
  [[0.24, 0.32, -0.62], [0.36, -0.14, -0.75], [0.4, -0.62, -0.8], [0.4, -1.06, -0.74], [0.34, -1.44, -0.6]],
]);
const banded = (_: number, v: number): number => (v > 0.76 ? accent : v > 0.7 ? second : main);
const bands: Stop[] = [[0, 3], [0.18], [0.36], [0.54], [0.7, 1], [0.76, 1], [0.88], [1, 3]];
const edged = (l: Lines, t: number): Solid => add(...(["top", "foot", "fore", "aft"] as const).map((s) => cap(l, s, steel, { t, over: 0.025, high: 0.045, deep: 0.06, n: s === "top" || s === "foot" ? 10 : 11 })));
const TAIL = ((): Lines => {
  const rows: readonly (readonly [number, number, number, number])[] = [[0.4, 1.04, 0.74, 0.16], [0.08, 1.1, 0.8, 0.05], [-0.36, 1.12, 0.82, 0], [-0.86, 1.02, 0.74, 0], [-1.3, 0.8, 0.54, 0.02], [-1.7, 0.46, 0.26, 0.1]];
  const plan: readonly V2[] = [[1, 0], [0.99, 0.4], [0.85, 0.8], [0.52, 0.97], [0, 1]], half1 = [0, 0.085, 0.2, 0.32, 0.5];
  const side = (k: number): V3[][] => plan.map(([x, z], i) => rows.map(([y, rx, rz, lift]): V3 => [k * x * rx, y + lift * (1 - i / 4) ** 2, -0.08 - z * rz]));
  return lines([...side(1), ...side(-1).reverse().slice(1)], { su: [...half1, ...half1.slice(0, -1).reverse().map((u) => 1 - u)] });
})();
const GUSSET = ringed([-0.34, -0.12, 0.14, 0.38, 0.52], [0.76, 0.75, 0.7, 0.5, 0.16], [0.8, 0.79, 0.72, 0.52, 0.16], [0.72, 0.72, 0.68, 0.5, 0.16], 0.02, (y, a) => 0.022 * Math.sin(y * 19 + 1.7 * Math.sin(a)) + 0.012 * Math.cos(a * 5 + y * 8));
const worn = (l: Lines, cols: number, rows: number): Solid => {
  const at = (n: number, m: number): Solid => l.skin({ u: run(0, 1, n), v: run(0, 1, m), ring: true, ink: () => cloth });
  return apart(at(cols, rows), at(Math.round(cols * 0.62), Math.round(rows * 0.5)), at(Math.round(cols * 0.5), Math.max(3, Math.round(rows * 0.3))));
};

export default function kedge(): Blueprint {
  const b = new Blueprint("kedge", 17.6, KEDGE);
  b.ease = [1.3, 1.7];
  b.joint("root", null, [0, 0, 0]);
  b.joint("pelvis", "root", [0, 8.7, 0]);
  b.joint("waist", "pelvis", [0, 0.75, 0]);
  b.joint("chest", "waist", [0, 0.95, 0]);
  b.joint("neck", "chest", [0, 2.35, 0.3]);
  b.joint("head", "neck", [0, 0.52, 0.05]);
  b.pair("pauldron", "chest", [1.75, 2.0, -0.05]);
  b.pair("shoulder", "chest", [2.5, 1.7, -0.05]);
  b.pair("elbow", "shoulder", [0.14, -2.35, 0]);
  b.pair("wrist", "elbow", [0, -2.4, 0.02]);
  b.pair("fingers", "wrist", [-0.06, -0.9, 0]);
  b.pair("tips", "fingers", [0, -0.7, 0]);
  b.pair("hip", "pelvis", [1.12, -0.4, 0]);
  b.pair("knee", "hip", [0.05, -3.55, 0.05]);
  b.pair("cuff", "hip", [0.05, -3.55, 0.05]);
  b.pair("ankle", "knee", [0.05, -3.65, -0.08]);
  b.pair("toe", "ankle", [0, -0.72, 1.0]);
  b.pair("skirtF", "pelvis", [0.62, 0.45, 0.9]);
  b.pair("skirtS", "pelvis", [1.5, 0.4, 0]);
  b.joint("skirtB", "pelvis", [0, 0.4, -0.85]);
  b.joint("drum", "chest", DRUM);
  b.joint("boom", "chest", BOOM);
  b.joint("gun", "wristR", [0.5, -0.62, 0]);
  b.joint("long", "gun", [0, 0, 0]);
  b.joint("short", "gun", [0, 0, 0]);
  hips(b);
  skirts(b);
  stern(b);
  hull(b);
  corselet(b);
  helmet(b);
  bed(b);
  drum(b);
  derrick(b);
  kedging(b);
  shoulder(b);
  arm(b);
  thigh(b);
  joints(b);
  boot(b);
  sole(b);
  cannon(b);
  b.muzzles.packL = { bone: "chest", at: [1.2, 0.6, -3.6] };
  b.muzzles.packR = { bone: "chest", at: [-1.2, 0.6, -3.6] };
  b.muzzles.palm = { bone: "wristL", at: [0, -0.9, 0.3] };
  return b;
}

const wide = (s: Solid, k: number): Solid => ({ ...squash(s, k) });
const round = (n: number, make: (a: number, i: number) => Solid, from = 0): Solid => add(...Array.from({ length: n }, (_, i) => make(from + (i / n) * Math.PI * 2, i)));

function hips(b: Blueprint): void {
  b.frame("pelvis", paint(add(
    views({ front: mirrored([[0, -0.72], [0.42, -0.72, 0.12], [0.86, -0.3, 0.1], [0.9, 0.3, 0.1], [0.72, 0.8], [0, 0.8]]), side: poly([[-0.66, -0.5, 0.15], [0, -0.74, 0.1], [0.62, -0.4, 0.15], [0.66, 0.78], [-0.66, 0.78]]) }, 0.06),
    move(cyl(0.32, -1.4, 1.4, "x", 0.03), 0, -0.4, 0),
  ), frame), { name: "core" });
  b.frame("pelvis", sym(move(turnX(turned([[0, -0.2], [0.62, -0.2, 0.05], [0.62, 0.18, 0.05], [0.4, 0.24, 0.03], [0, 0.24]], frame)), 0.82, -0.4, 0)), { name: "sockets" });

  const oval = (a: number, k: number, y0: number, y1: number, c = 0): Solid => wide(cyl(a, y0, y1, "y", c), k);
  let belt: Solid = oval(1.26, 0.88, 0.34, 0.84, 0.05);
  belt = cut(belt, oval(1.04, 0.88, 0.62, 3), { mat: dark, c: 0.05 });
  b.armor("pelvis", belt, { mat: hide, name: "belt" });
  const block = add(
    paint(extrude(poly([[-0.17, -0.19, -0.05], [0.17, -0.19, -0.05], [0.17, 0.19, -0.05], [-0.17, 0.19, -0.05]]), "z", -0.05, 0.13, 0.045), lead),
    paint(move(box(0.055, 0.22, 0.03, 0.012), 0, 0, 0.13), hide),
  );
  b.armor("pelvis", round(12, (a) => aim2(block, [1.25 * Math.sin(a), 0.59, 1.25 * 0.88 * Math.cos(a)], [Math.sin(a), 0, Math.cos(a) / 0.88]), Math.PI / 12), { mat: lead, h: 0.022, name: "weights" });

  let stem: Solid = views({
    front: mirrored([[0, -1.06], [0.18, -1.02, 0.08], [0.36, -0.32, 0.25], [0.46, 0.2, 0.1], [0.42, 0.46, 0.1], [0, 0.46]]),
    side: poly([[0.3, 0.4], [1.2, 0.46, 0.06], [1.5, 0.3, 0.16], [1.46, -0.26, 0.4], [0.98, -1.06, 0.12], [0.5, -1.06], [0.3, -0.2]]),
    top: mirrored([[0, 1.54], [0.18, 1.5, 0.1], [0.46, 1.06, 0.14], [0.46, 0.2], [0, 0.2]]),
  }, 0.06);
  stem = tint(stem, fromSide([[-9, -0.62], [9, -0.42], [9, -9], [-9, -9]]), accent);
  stem = plate(stem, only(prism(rect(0.075, 9), "z"), half(0, 0, -1, -0.8)), 0.05, { c: 0.03, mat: steel });
  b.armor("pelvis", stem, { mat: main, name: "stem" });
}

const aim2 = (s: Solid, at: V3, n: V3): Solid => {
  const l = Math.hypot(n[0], n[2]);
  return move(turn(s, 0, Math.atan2(n[0] / l, n[2] / l), 0), ...at);
};

const shackle = (w: number, h: number, r: number, mat: number = steel): Solid => paint(add(
  tube(curve([[-w * 0.55, 0, 0], [-w * 0.92, -h * 0.42, 0], [-w * 0.6, -h * 0.86, 0], [0, -h, 0], [w * 0.6, -h * 0.86, 0], [w * 0.92, -h * 0.42, 0], [w * 0.55, 0, 0]], 6), r),
  ...[-1, 1].map((k) => move(cyl(r * 1.75, -r * 1.2, r * 1.2, "x", 0.01), k * w * 0.55, 0, 0)),
  cyl(r * 0.95, -w * 0.55 - r * 3.4, w * 0.55 + r * 2.6, "x", 0.01),
), mat);

function skirts(b: Blueprint): void {
  const lean = (s: Solid): Solid => move(turn(s, 0.1, 0.2, 0), 0.02, 0, 0.02);
  b.armor("skirtF", lean(FLAP.skin({ u: run(0, 1, 9, 3), v: bands, t: 0.1, ink: banded, back: dark })), { mat: main, name: "front" });
  const port = FLAP.spot(0.52, 0.52, 0);
  b.frame("skirtF", add(
    lean(add(
      edged(FLAP, 0.1), bead(FLAP, (s) => [0.52, mix(0.05, 0.97, s)], 0.075, 0.045, main, { n: 9 }), rivetsOn(FLAP, [0.12, 0.24, 0.36, 0.6, 0.7].flatMap((v): V2[] => [[0.45, v], [0.59, v]]), steel, 0.034), rivetsOn(FLAP, [0.2, 0.34, 0.48, 0.62].flatMap((v): V2[] => [[0.07, v], [0.93, v]]), steel, 0.034), rivetsOn(FLAP, [0.12, 0.24, 0.36, 0.68, 0.8, 0.9].map((u): V2 => [u, 0.09]), steel, 0.034),
      lie(add(turned([[0.13, -0.04], [0.27, -0.04], [0.27, 0.05, 0.015], [0.21, 0.1, 0.015], [0.15, 0.1, 0.01], [0.13, 0.03]], trim), turned([[0, -0.02], [0.14, -0.02], [0.14, 0.03], [0, 0.035]], glass), ...Array.from({ length: 6 }, (_, i) => fine(move(hexNut(0.032), Math.sin((i / 6) * TAU) * 0.235, 0.06, Math.cos((i / 6) * TAU) * 0.235), 0))), port),
    )),
    paint(move(cyl(0.12, -0.46, 0.56, "x", 0.02), 0, 0.12, -0.02), frame),
  ), { mat: steel, h: 0.02, name: "front edges" });

  b.armor("skirtS", HAUNCH.skin({ u: run(0, 1, 10, 3), v: bands, t: 0.1, ink: banded, back: dark }), { mat: main, name: "side" });
  b.frame("skirtS", add(
    edged(HAUNCH, 0.1), rivetsOn(HAUNCH, [0.2, 0.34, 0.48, 0.62].flatMap((v): V2[] => [[0.06, v], [0.94, v]]), steel, 0.034), rivetsOn(HAUNCH, spread(0.12, 0.88, 7).map((u): V2 => [u, 0.09]), steel, 0.034), rivetsOn(HAUNCH, spread(0.16, 0.84, 6).map((u): V2 => [u, 0.65]), steel, 0.034),
    paint(move(cyl(0.14, -0.5, 0.5, "z", 0.02), 0.08, 0.14, 0), frame),
  ), { mat: steel, h: 0.02, name: "side edges" });
  const coil = move(spin(add(lay(0.38, 0.085, [0], { mat: rubber, turns: 6 }), paint(add(...[0.0, 0.15].map((y, i) => move(ring(0.4 - i * 0.02, 0.085, "y"), 0, y + 0.02, 0)), move(ring(0.24, 0.08, "y"), 0, 0.03, 0)), accent)), 0, 0, -90), 0.6, -0.5, 0);
  b.frame("skirtSL", add(
    coil, paint(move(box(0.14, 0.05, 0.1, 0.02), 0.62, 0.02, 0), hide), ...[1, -1].map((k) => move(turn(paint(box(0.19, 0.035, 0.09, 0.015), hide), k * 1.05, 0, 0), 0.64, -0.7, k * 0.36)),
  ), { h: 0.02, name: "umbilical" });
  b.frame("skirtSR", add(
    paint(tube(curve([[-0.44, -0.14, -0.44], [-0.7, -0.15, -0.42], [-0.72, -0.15, 0], [-0.7, -0.15, 0.42], [-0.44, -0.14, 0.44]], 6), 0.05), steel), ...[0.2, -0.22].map((z) => move(spin(shackle(0.24, 0.62, 0.062), 0, 90, 0), -0.72, -0.22, z)),
  ), { h: 0.02, name: "shackles" });
}

function stern(b: Blueprint): void {
  const l = TAIL, us: Stop[] = [[0, 3], ...[0.03, 0.08, 0.15, 0.22, 0.28, 0.34, 0.42].map((u): Stop => [u]), [0.5], ...[0.42, 0.34, 0.28, 0.22, 0.15, 0.08, 0.03].map((u): Stop => [1 - u]), [1, 3]];
  b.armor("skirtB", l.skin({ u: us, v: [[0, 3], [0.1], [0.2], [0.3], [0.42], [0.54], [0.64, 1], [0.7, 1], [0.8], [0.9], [1, 3]], t: 0.1, ink: (_, v) => (v > 0.7 ? accent : v > 0.64 ? second : main), back: dark }), { mat: main, name: "transom" });
  b.frame("skirtB", add(
    paint(extrude(poly([[1.0, -0.1], [1.0, -0.36, 0.1], [0.7, -0.7, 0.1], [-0.7, -0.7, 0.1], [-1.0, -0.36, 0.1], [-1.0, -0.1]]), "y", 0.1, 0.2), dark),
    cap(l, "top", sole2, { t: 0.1, over: 0.07, high: 0.06, deep: 0.05, n: 24 }), cap(l, "foot", steel, { t: 0.1, over: 0.02, high: 0.04, deep: 0.05, n: 18 }), cap(l, "fore", steel, { t: 0.1, over: 0.02, high: 0.04, deep: 0.05, n: 10 }), cap(l, "aft", steel, { t: 0.1, over: 0.02, high: 0.04, deep: 0.05, n: 10 }),
    rivetsOn(l, [0.25, 0.75].flatMap((u) => [0.08, 0.15, 0.46, 0.55].map((v): V2 => [u, v])), steel, 0.034), rivetsOn(l, spread(0.06, 0.94, 14).map((u): V2 => [u, 0.77]), second, 0.036),
  ), { mat: steel, h: 0.02, name: "bulwark" });
  b.armor("skirtB", moulding(onto(l, (s) => [s, 0.3]), [[-0.13, -0.03], [0.13, -0.03], [0.12, 0.09], [0.06, 0.17], [-0.06, 0.17], [-0.12, 0.09]], us.map((s) => s[0]), rubber), { mat: rubber, h: 0.02, name: "stern fender" });
  b.frame("skirtB", add(
    inscribe(l, "KEDGE", { u: 0.5, v: 0.5, h: 0.34, w: 0.036, high: 0.03, gap: 0.3 }, linen),
    ...[0.12, 0.3, 0.7, 0.88].map((u) => bead(l, (s) => [u, mix(0.235, 0.365, s)], 0.05, 0.19, steel, { n: 6 })),
  ), { mat: linen, h: 0.018, name: "stern letters" });
  const jaw = extrude(poly([[-0.14, 0.2, 0.06], [0.14, 0.2, 0.06], [0.2, -0.1, 0.1], [0.24, -0.4, 0.2], [0.04, -0.66, 0.2], [-0.3, -0.68, 0.2], [-0.54, -0.44, 0.12], [-0.54, -0.18, 0.06], [-0.4, -0.18, 0.05], [-0.33, -0.36, 0.1], [-0.14, -0.42, 0.1], [-0.02, -0.28, 0.12], [-0.1, -0.06, 0.1]]), "x", -0.12, 0.12, 0.03);
  b.frame("skirtB", move(add(
    paint(jaw, accent), paint(sym(extrude(circle(0.2, 0, 0.06), "x", 0.14, 0.22, 0.02)), steel), paint(move(cyl(0.09, -0.28, 0.28, "x", 0.015), 0, 0.06, 0), steel), paint(sym(move(box(0.05, 0.2, 0.3, 0.03), 0.26, 0.06, 0.24)), gun), paint(tube([[0.2, 0.1, -0.06], [0.24, 0.16, -0.3], [0.22, -0.2, -0.56]], 0.035), steel),
  ), 0, 0.3, -1.02), { h: 0.02, name: "tow hook" });
  b.frame("skirtB", sym(lie(add(turned([[0, -0.04], [0.15, -0.04], [0.15, 0.08, 0.02], [0.11, 0.13, 0.015], [0.1, 0.09], [0, 0.09]], trim), turned([[0, 0.05], [0.105, 0.05], [0.08, 0.13, 0.03], [0, 0.15]], amber)), l.spot(0.27, 0.13, 0))), { h: 0.018, name: "towing lights" });
}

const slice = (at: number, f: number, k: number, mid: readonly (readonly [number, number])[]): Slice => ({ at, p: [[0, f], ...mid, [0, -k]] });
const barrel = (d = 0): Solid => loft("y", [
  slice(-0.34, 1.0, 0.94, [[0.6, 0.86], [0.94, 0.4], [0.96, -0.48], [0.6, -0.86]]),
  slice(0.2, 1.32, 1.02, [[0.78, 1.12], [1.2, 0.5], [1.22, -0.58], [0.76, -0.94]]),
  slice(0.9, 1.62, 1.12, [[0.98, 1.34], [1.5, 0.58], [1.52, -0.68], [0.96, -1.04]]),
  slice(1.5, 1.64, 1.14, [[1.02, 1.34], [1.6, 0.56], [1.62, -0.72], [1.02, -1.06]]),
  slice(2.05, 1.32, 1.1, [[0.96, 1.08], [1.52, 0.48], [1.54, -0.72], [1.0, -1.02]]),
  slice(2.42, 0.98, 0.96, [[0.7, 0.82], [1.12, 0.36], [1.14, -0.62], [0.74, -0.88]]),
].map((q) => (d ? { at: q.at, p: q.p.map(([u, v]) => [u + Math.sign(u) * d, v + Math.sign(v) * d] as const) } : q)), { mirror: "u", steps: 7, c: 0.1 });

function hull(b: Blueprint): void {
  b.frame("waist", add(
    bellows(0.86, -0.06, 0.94, 4, { squash: 0.88 }),
    paint(wide(add(cyl(0.98, -0.2, -0.04, "y", 0.03), cyl(0.9, -0.06, 0.02, "y", 0.02)), 0.88), steel),
    paint(wide(around(move(cyl(0.045, -0.06, 0.0, "y", 0.01), 0, 0, 0.94), "y", 18), 0.88), trim),
    sym(add(piston([0.8, -0.04, 0.44], [0.84, 0.92, 0.46], 0.1), piston([0.76, -0.04, -0.48], [0.8, 0.92, -0.5], 0.1))),
  ), { name: "gaiter" });

  let c: Solid = barrel();
  const seam = (y: number, h: number): Solid => meet(half(0, 1, 0.2, y + h / 2), half(0, -1, -0.2, -y + h / 2));
  c = plate(c, seam(0.42, 0.3), 0.085, { c: 0.045, mat: second });
  c = groove(c, half(0, 1, 0.2, 0.42), { w: 0.05, deep: 0.04 });
  c = groove(c, sym(fromFront([[1.02, -9], [1.02, 9], [9, 9], [9, -9]])), { on: meet(half(0, 0, -1, 0), half(0, -1, -0.2, -0.64)) });
  c = cut(c, sym(move(cyl(0.72, 1.36, 5, "x"), 0, 1.7, -0.05)), { c: 0.06, mat: dark, hollow: true });
  c = cut(c, wide(cyl(0.94, -1, 0.0, "y"), 0.9), { c: 0.05, mat: dark });
  b.armor("chest", stud(c, half(0, 1, 0.2, 0.42), "y", 26, { r: 0.045, off: 0.09, ring: [0, 0], mat: steel }), { mat: main, name: "hull" });
  b.frame("chest", sym(move(add(
    paint(cyl(0.62, 1.3, 1.7, "x", 0.04), frame),
    paint(cyl(0.36, 1.4, 2.5, "x", 0.03), steel),
    paint(cyl(0.5, 1.78, 1.92, "x", 0.03), frame),
  ), 0, 1.7, -0.05)), { name: "trunnions" });

  const valve = (n: V3, at: V3): Solid => aim(add(
    paint(add(cyl(0.2, -0.2, 0.12, "y", 0.03), cyl(0.12, 0.1, 0.26, "y", 0.02)), trim),
    paint(move(add(ring(0.17, 0.035, "y"), box(0.16, 0.02, 0.03), box(0.03, 0.02, 0.16), cyl(0.05, -0.1, 0.04)), 0, 0.3, 0), accent),
    paint(move(cyl(0.075, 0, 0.32, "x", 0.015), 0.08, 0.02, 0), trim),
  ), n, at);
  b.frame("chest", add(
    valve([0.62, 0, 0.78], [1.06, 0.98, 1.26]),
    hose([[1.3, 0.98, 1.02], [1.62, 1.2, 0.7], [1.6, 1.9, 0.5], [1.24, 2.5, 0.28], [0.98, 2.74, -0.2]], 0.1),
  ), { h: 0.02, name: "air valve" });
}

const bib = (d: number): Shape => mirrored([[0, 0.98 + d, 0.6], [0.66 - d * 0.6, 1.1 + d, 0.4], [1.22 - d, 1.74 + d * 0.5, 0.5], [1.4 - d, 2.4, 0.2], [1.4 - d, 9], [0, 9]]);

function corselet(b: Blueprint): void {
  const inner = barrel();
  let c: Solid = meet(grow(inner, 0.09), only(prism(bib(0), "z"), above(0.9)), 0.045);
  c = plate(c, only(prism(cut2(bib(0.05), bib(0.2)), "z"), above(0.9)), 0.045, { c: 0.02, mat: trim });
  c = cut(c, grow(inner, -0.08));
  c = cut(c, sym(move(cyl(0.72, 1.36, 5, "x"), 0, 1.7, -0.05)), { c: 0.04, mat: dark, hollow: true });
  c = plate(c, only(prism(rect(0.42, 0.13, 0.03, 0, 1.94), "z"), half(0, 0, -1, 0)), 0.035, { c: 0.015, mat: trim });
  b.armor("chest", c, { mat: second, name: "corselet", marks: [{ key: "text/k/OCEAN SALVAGE", at: [0, 1.94, 1.62], n: [0, 0.2, 1], w: 0.66 }] });
  const { dist } = probe(inner);
  const nuts: V2[] = [[0, 1.105], [0.44, 1.14], [0.86, 1.4], [1.16, 1.86]];
  b.frame("chest", add(...nuts.flatMap(([x, y]) => (x ? [1, -1] : [1]).map((k) => {
    const [at, n] = land(dist, [k * x, y, 3], [0, 0, -1]);
    return aim(wing(1.15), n, [at[0] + n[0] * 0.135, at[1] + n[1] * 0.135, at[2] + n[2] * 0.135], [0, 1, 0]);
  }))), { h: 0.018, name: "wing nuts" });
  b.armor("chest", add(
    paint(move(squash(lathe(poly([[0.8, 2.12], [1.1, 2.12], [1.2, 2.24, 0.04], [1.2, 2.4, 0.04], [1.1, 2.5, 0.03], [1.06, 2.62, 0.03], [0.86, 2.62, 0.02], [0.8, 2.5]]), "y"), 0.96), 0, 0, 0.2), trim),
  ), { mat: trim, h: 0.02, name: "collar" });

  const heart = mirrored([[0, 0.02, 0.12], [0.36, 0.16, 0.25], [0.54, 0.52, 0.2], [0.46, 0.84, 0.12], [0, 0.9]]);
  let w: Solid = cut(meet(grow(inner, 0.3), prism(heart, "z", 0, 9), 0.09), grow(inner, 0.02));
  w = plate(w, only(prism(cut2(heart, mirrored([[0, 0.13, 0.08], [0.28, 0.23, 0.2], [0.43, 0.52, 0.16], [0.37, 0.75, 0.08], [0, 0.8]])), "z", 0, 9)), 0.035, { c: 0.02 });
  b.armor("chest", w, { mat: lead, h: 0.022, name: "weight", marks: [{ key: "anchor/w", at: [0, 0.46, 1.8], n: [0, -0.16, 1], w: 0.34 }] });
  b.frame("chest", sym(add(
    cord([[0.4, 1.14, 1.78], [0.38, 1.0, 1.92], [0.34, 0.8, 1.94]], 0.05),
    paint(move(turn(ring(0.075, 0.03, "z"), -0.1, 0, 0), 0.34, 0.82, 1.94), steel),
  )), { h: 0.018, name: "lanyards" });
}

function helmet(b: Blueprint): void {
  b.frame("neck", add(
    paint(lathe(poly([[0, -0.42], [0.94, -0.42], [0.94, 0.0, 0.03], [0.88, 0.06, 0.03], [0.88, 0.4], [0, 0.4]]), "y"), frame),
    paint(lathe(poly([[0.8, 0.12], [1.02, 0.12, 0.03], [1.04, 0.3, 0.03], [0.8, 0.36]]), "y"), trim),
    paint(around(move(box(0.09, 0.07, 0.05, 0.015), 0, 0.22, 1.04), "y", 8, 0.39), trim),
  ), { h: 0.02, name: "neck ring" });

  const line = spline([[0.98, 0.0], [1.04, 0.28], [1.13, 0.66], [1.12, 1.02], [0.96, 1.42], [0.66, 1.7], [0.32, 1.83], [0, 1.86]], false, 8);
  const at = (s: Solid): Solid => move(turn(s, 0.04, 0, 0), 0, 0.78, 0);
  let d: Solid = squash(lathe(poly([[0, 0], ...line]), "y"), 1.05);
  d = weld(0.1, d, at(lathe(poly([[0, 0.4], [0.8, 0.4], [0.74, 1.0], [0.68, 1.26], [0, 1.26]]), "z")));
  d = weld(0.08, d, sym(move(turn(lathe(poly([[0, 0.5], [0.52, 0.5], [0.46, 1.14], [0, 1.14]]), "x"), 0, 0.1, 0.08), 0, 0.8, -0.06)));
  d = plate(d, between(0.02, 0.2), 0.06, { c: 0.035, mat: trim });
  d = cut(d, at(cyl(0.5, 1.0, 3, "z")), { mat: dark });
  d = cut(d, sym(move(turn(cyl(0.3, 0.98, 3, "x"), 0, 0.1, 0.08), 0, 0.8, -0.06)), { mat: dark });
  d = groove(d, half(0, 0, 1, -0.34), { on: above(0.24) });
  b.armor("head", d, { mat: second, h: 0.022, name: "bonnet" });

  const face = add(
    paint(lathe(poly([[0.5, 1.12], [0.7, 1.12], [0.76, 1.2, 0.03], [0.77, 1.36, 0.05], [0.68, 1.45, 0.05], [0.58, 1.45, 0.04], [0.5, 1.36]]), "z"), accent),
    paint(around(move(aim(bolt(0.062, 0.07, trim), [0, 0, 1], [0, 0, 1.42]), 0.655, 0, 0), "z", 8, 0.39), trim),
  );
  b.armor("head", at(face), { mat: accent, h: 0.018, name: "front light" });
  const bar = (x: number): Solid => tube(curve([[x, -Math.sqrt(0.36 - x * x), 1.42], [x * 1.04, -0.34, 1.6], [x * 1.06, 0, 1.66], [x * 1.04, 0.34, 1.6], [x, Math.sqrt(0.36 - x * x), 1.42]], 5), 0.042);
  b.frame("head", at(add(
    paint(cyl(0.52, 1.0, 1.2, "z"), glass),
    paint(extrude(rect(0.36, 0.085, 0.085), "z", 1.18, 1.235, 0.01), eye),
    paint(add(bar(-0.27), bar(0), bar(0.27)), trim),
  )), { h: 0.016, name: "grille" });
  b.frame("head", sym(move(turn(add(
    paint(lathe(poly([[0.3, 1.0], [0.42, 1.0], [0.44, 1.18, 0.03], [0.4, 1.25, 0.03], [0.32, 1.25, 0.02], [0.3, 1.18]]), "x"), trim),
    paint(cyl(0.32, 0.9, 1.13, "x"), glass),
    paint(add(tube([[1.22, -0.36, 0], [1.31, -0.18, 0], [1.31, 0.18, 0], [1.22, 0.36, 0]], 0.036), tube([[1.22, 0, -0.36], [1.31, 0, -0.18], [1.31, 0, 0.18], [1.22, 0, 0.36]], 0.036)), trim),
    paint(around(move(cyl(0.042, 1.16, 1.25, "x", 0.01), 0, 0.37, 0), "x", 6, 0.52), trim),
  ), 0, 0.1, 0.08), 0, 0.8, -0.06)), { h: 0.016, name: "side lights" });

  const path = spline([[0.8, 1.42], [0.74, 1.8], [0.4, 2.1], [-0.1, 2.18], [-0.6, 1.98], [-0.98, 1.52], [-1.08, 1.12]], false, 7);
  let bail: Solid = extrude(wire2(path, 0.075), "x", -0.13, 0.13, 0.035);
  bail = add(bail, ...[[0.78, 1.42, -0.5], [-1.06, 1.12, 0.6]].map(([z, y, a]) => move(turn(box(0.2, 0.05, 0.14, 0.03), a!, 0, 0), 0, y!, z!)));
  b.armor("head", bail, { mat: accent, h: 0.02, name: "bail" });
  b.frame("head", add(
    move(add(
      aim(lamp(0.15, { bezel: trim }), [0, 0.02, 1], [0, 0, 0.12]),
      paint(add(cyl(0.18, -0.24, 0.12, "z", 0.04), cyl(0.07, -0.3, 0, "y")), gun),
    ), 0, 1.94, 0.36),
    paint(tube(curve([[-0.4, 0.86, -0.86], [-0.42, 0.86, -1.22], [-0.44, 0.66, -1.36]], 5), 0.12), trim),
    paint(aim(cyl(0.17, -0.08, 0.08, "y", 0.02), [0, 0, 1], [-0.4, 0.86, -1.0]), trim),
    hose([[-0.44, 0.7, -1.36], [-0.48, 0.3, -1.4], [-0.52, -0.16, -1.3], [-0.5, -0.55, -1.06]], 0.115),
    paint(tube(curve([[0.38, 0.72, -0.9], [0.4, 0.72, -1.14], [0.42, 0.54, -1.24]], 5), 0.075), trim),
    paint(tube(curve([[0.42, 0.56, -1.24], [0.46, 0.2, -1.26], [0.52, -0.2, -1.16], [0.5, -0.5, -0.98]], 6), 0.06), rubber),
    aim(add(
      paint(add(cyl(0.19, -0.12, 0.08, "y", 0.02), cyl(0.15, 0.06, 0.24, "y", 0.02)), trim),
      paint(around(move(box(0.02, 0.05, 0.02), 0, 0.17, 0.15), "y", 14), trim),
      paint(lathe(poly([[0, 0.22], [0.17, 0.22], [0.14, 0.32, 0.03], [0, 0.34]]), "y"), steel),
    ), [-0.84, -0.12, 0.5], [-0.92, 0.36, 0.58]),
    aim(add(paint(cyl(0.09, -0.1, 0.16, "y", 0.02), trim), paint(move(box(0.14, 0.03, 0.03, 0.01), 0, 0.16, 0), trim)), [0.8, -0.1, 0.58], [0.9, 0.36, 0.62]),
  ), { h: 0.018, name: "fittings" });
}

function bed(b: Blueprint): void {
  b.frame("chest", views({ front: mirrored([[0, -0.3], [0.96, -0.3, 0.1], [1.1, 0.4], [1.1, 2.0, 0.25], [0.7, 2.46, 0.1], [0, 2.46]]), side: poly([[-1.32, -0.2, 0.05], [-0.7, -0.3], [-0.7, 2.46], [-1.1, 2.46, 0.1], [-1.32, 2.1, 0.1]]) }, 0.05), { mat: frame, name: "mount" });
  const plan = poly([[-1.1, -0.5, 0.1], [-1.06, 1.5, 0.3], [-1.0, 2.5, 0.2], [-1.3, 2.86, 0.2], [-1.9, 2.72, 0.3], [-2.9, 2.34, 0.5], [-3.5, 1.7, 0.5], [-3.3, 0.84, 0.5], [-3.5, 0.3, 0.3], [-4.24, -0.02, 0.12], [-4.24, -0.5, 0.06]]);
  let k: Solid = extrude(plan, "x", 1.92, 2.12, 0.04);
  k = plate(k, prism(cut2(plan, poly([[-1.3, -0.24, 0.08], [-1.28, 1.5, 0.2], [-1.24, 2.4, 0.2], [-1.4, 2.6, 0.15], [-1.9, 2.5, 0.25], [-2.78, 2.14, 0.4], [-3.24, 1.62, 0.4], [-3.04, 0.8, 0.4], [-3.3, 0.14, 0.3], [-3.98, -0.18, 0.08], [-3.98, -0.26, 0.04]])), "x"), 0.06, { c: 0.03 });
  k = cut(k, add(prism(poly([[-1.5, 0.18, 0.12], [-1.46, 0.74, 0.16], [-2.16, 0.74, 0.2], [-2.36, 0.18, 0.12]]), "x"), prism(poly([[-1.46, 1.96, 0.14], [-1.48, 2.36, 0.14], [-1.9, 2.3, 0.14], [-1.96, 1.96, 0.16]]), "x")), { c: 0.03 });
  k = cut(k, move(cyl(0.4, -9, 9, "x"), ...DRUM), { mat: dark });
  b.armor("chest", sym(k), { mat: main, name: "cheeks", marks: [1, -1].map((s) => ({ key: "text/w/SWL 40T", at: [s * 2.12, -0.04, -2.5] as V3, n: [s, 0, 0] as V3, w: 1.24 })) });
  const cap = move(add(
    paint(cyl(0.52, 2.06, 2.3, "x", 0.06), trim),
    paint(cyl(0.28, 2.26, 2.4, "x", 0.04), steel),
    paint(around(move(cyl(0.06, 2.26, 2.36, "x", 0.012), 0, 0.4, 0), "x", 6), steel),
  ), 0, DRUM[1], DRUM[2]);
  b.frame("chest", sym(add(
    cap,
    paint(add(
      move(box(0.13, 0.13, 1.5, 0.03), 1.78, -0.36, -2.66),
      ...[-1.32, -4.02].map((z) => move(cyl(0.12, 0, 1.94, "x", 0.02), 0, -0.36, z)),
    ), frame),
  )), { name: "bearings" });

  b.frame("chest", add(
    paint(move(cyl(0.065, -1.96, 1.96, "x"), 0, 0.1, -4.4), steel),
    paint(move(add(cyl(0.07, -1.96, 1.96, "x"), turn(coilOf(0.075, 0.038, -1.8, 1.8, 12, 6), 0, Math.PI / 2, 0)), 0, -0.2, -4.36), steel),
    paint(sym(move(box(0.07, 0.3, 0.16, 0.04), 1.98, -0.06, -4.36)), gun),
    move(add(
      paint(views({ front: poly([[-0.34, -0.34, 0.08], [0.34, -0.34, 0.08], [0.34, 0.26, 0.08], [-0.34, 0.26, 0.08]]), side: poly([[-0.14, -0.34, 0.05], [0.12, -0.34], [0.12, 0.26], [-0.14, 0.26, 0.05]]) }, 0.03), accent),
      paint(add(...[-0.15, 0.15].map((x) => move(cyl(0.085, 0.24, 0.92, "y", 0.02), x, 0, -0.02))), steel),
      paint(move(box(0.32, 0.05, 0.12, 0.03), 0, 0.95, -0.02), accent),
    ), 0.34, -0.04, -4.4),
  ), { h: 0.02, name: "level wind" });

  b.frame("chest", sym(aim(kort(0.5, 0.62, { mat: second, pod: gun, lip: steel, blade: trim, dome: 0.3 }), [0, 0.85, 0.52], [0.75, -0.19, -1.88])), { h: 0.02, slack: 1.6, name: "thrusters" });
  b.nozzle("chest", [0.75, -0.72, -2.2], [0, -0.85, -0.52], 0.4, "back");
  b.nozzle("chest", [-0.75, -0.72, -2.2], [0, -0.85, -0.52], 0.4, "back");

  const a0 = -0.6, a1 = 4.2;
  const arc = (r: number): V2[] => Array.from({ length: 25 }, (_, i): V2 => {
    const a = a0 + ((a1 - a0) * i) / 24;
    return [DRUM[2] - Math.cos(a) * r, DRUM[1] + Math.sin(a) * r];
  });
  const end = (a: number, r: number): V2 => [DRUM[2] - Math.cos(a) * r, DRUM[1] + Math.sin(a) * r];
  const [z0, y0] = end(a0, 1.99), [z1, y1] = end(a0, 2.2);
  b.frame("chest", add(
    paint(extrude(wire2(arc(1.96), 0.035), "x", 1.58, 1.82, 0.01), steel),
    ...[0.2, 1.3, 2.4, 3.5].map((a) => {
      const [z, y] = end(a, 1.99);
      return paint(move(turn(box(0.14, 0.06, 0.1, 0.02), -a - Math.PI / 2, 0, 0), 1.7, y, z), gun);
    }),
    paint(move(turn(box(0.12, 0.14, 0.05, 0.02), -a0, 0, 0), 1.7, (y0 + y1) / 2, (z0 + z1) / 2), steel),
  ), { h: 0.02, name: "brake band" });
  b.frame("chest", move(add(
    paint(cyl(0.3, -1.88, -1.56, "x", 0.02), steel),
    paint(around(move(box(0.15, 0.06, 0.055, 0.012), -1.72, 0.31, 0), "x", 12), steel),
    paint(cyl(0.36, -1.9, -1.1, "x", 0.06), second),
    paint(add(cyl(0.38, -1.52, -1.44, "x", 0.02), cyl(0.38, -1.24, -1.16, "x", 0.02)), gun),
  ), 0, 0.02, -1.22), { h: 0.022, name: "pinion and motor" });
}

function drum(b: Blueprint): void {
  const spokes = [0, 1, 2].map((i) => turn2(rect(0.13, 2), (i * Math.PI) / 3));
  const well = prism(cut2(circle(1.5), circle(0.72), ...spokes), "x");
  let s: Solid = cyl(1.84, 1.62, 1.8, "x", 0.04);
  s = sink(s, well, 0.055, { c: 0.03 });
  s = plate(s, prism(circle(0.62), "x"), 0.05, { c: 0.03 });
  b.armor("drum", sym(s), { mat: accent, name: "flanges" });
  b.frame("drum", add(paint(around(move(box(0.07, 0.085, 0.062), -1.71, 1.88, 0), "x", 48), steel), sym(round(12, (a) => move(turnX(hexNut(0.055)), 1.8, Math.cos(a) * 1.66, Math.sin(a) * 1.66)))), { h: 0.02, name: "gear" });
  const big = 1.18, r = 0.172, coils = (y0: number, y1: number, n: number, out: number, start: number, tracer: number): Solid => laid((q) => {
    const a = start + q * n * TAU;
    return [Math.sin(a) * out, mix(y0, y1, q), Math.cos(a) * out];
  }, n, r, { tracer, coat: rope, mark: accent, per: 60, mid: 24, fleck: true });
  b.frame("drum", spin(add(paint(cyl(big + 0.02, -1.62, 1.62), rope), coils(-1.48, 1.48, 9, big, 0, 0), coils(-1.3, 0.12, 4.2, big + 0.29, 0.6, 1)), 0, 0, -90), { h: 0.025, slack: 3, name: "hawser" });
  b.frame("chest", add(
    laid(rail3([[0.12, 2.5, -4.02], [0.24, 1.7, -4.25], [0.32, 0.9, -4.36], [0.34, 0.2, -4.42], [0.34, -0.62, -4.4]]).at, 1, r, { tracer: 1, coat: rope, mark: accent, per: 34, mid: 16, fleck: true, up: [1, 0, 0] }), move(turned([[0, -0.2], [0.2, -0.2, 0.02], [0.24, -0.06, 0.03], [0.24, 0.12, 0.03], [0, 0.16]], steel), 0.34, -0.74, -4.4),
    paint(move(turn(link(0.1, 0.17, 0.06), 0, 0, Math.PI / 2), 0.34, -1.12, -4.4), steel),
  ), { h: 0.022, name: "running end" });
}

function derrick(b: Blueprint): void {
  const l = Math.hypot(...TIP);
  const up: V3 = [0, 0, -1];
  const lie = (s: Solid): Solid => aim(s, TIP, [0, 0, 0], up);
  const girth = (y: number): [number, number] => {
    const t = Math.min(1, Math.max(0, (y - 2.2) / (l - 0.9 - 2.2)));
    return [0.29 - t * 0.12, 0.29 - t * 0.1];
  };
  const y0 = 0.72, y1 = l - 0.62, bays = 7;
  const ys = Array.from({ length: bays + 1 }, (_, i) => y0 + ((y1 - y0) * i) / bays);
  const at = (i: number, sx: number, sz: number): V3 => {
    const [w, d] = girth(ys[i]!);
    return [sx * w, ys[i]!, sz * d];
  };
  const chords = ([[1, 1], [1, -1], [-1, 1], [-1, -1]] as const).map(([sx, sz]) => tube(ys.map((_, i) => at(i, sx, sz)), 0.07));
  const lace = 0.042;
  const web: Solid[] = [];
  for (let i = 0; i < bays; i++) {
    const k = i % 2 ? 1 : -1;
    for (const s of [1, -1] as const) {
      web.push(tube([at(i, -k, s), at(i + 1, k, s)], lace));
      web.push(tube([at(i, s, k), at(i + 1, s, -k)], lace));
    }
  }
  b.armor("boom", lie(stout(add(...chords, ...web), 0.035)), { mat: second, h: 0.022, slack: 1.8, name: "lattice" });

  let foot: Solid = views({
    front: mirrored([[0, -0.24], [0.36, -0.24, 0.1], [0.37, 0.4], [0.35, 0.9, 0.05], [0, 0.9]]),
    side: poly([[-0.26, 0, 0.0], [-0.18, -0.2, 0.1], [0.18, -0.2, 0.1], [0.26, 0], [0.35, 0.4], [0.35, 0.9, 0.05], [-0.35, 0.9, 0.05], [-0.35, 0.4]]),
  }, 0.04);
  foot = cut(foot, prism(rect(0.15, 0.2, 0.12, 0, 0.5), "z"), { c: 0.03, mat: dark });
  foot = cut(foot, prism(rect(0.17, 0.2, 0.12, 0, 0.52), "x"), { c: 0.03, mat: dark });
  foot = tint(foot, above(0.76), accent);
  const topY = l - 0.7;
  let headBox: Solid = views({
    front: mirrored([[0, topY - 0.06], [0.24, topY - 0.06, 0.04], [0.27, l + 0.12, 0.1], [0.24, l + 0.36, 0.1], [0, l + 0.36]]),
    side: poly([[-0.24, topY - 0.06, 0.04], [0.24, topY - 0.06, 0.04], [0.44, l + 0.02, 0.2], [0.3, l + 0.36, 0.16], [-0.22, l + 0.36, 0.16], [-0.36, l, 0.2]]),
  }, 0.04);
  headBox = cut(headBox, move(box(0.15, 0.6, 2), 0, l + 0.2, 0), { c: 0.02, mat: dark });
  b.armor("boom", lie(add(paint(foot, main), paint(headBox, main))), { mat: main, h: 0.022, name: "boom ends" });
  const sheave = (r: number): Solid => lathe(poly([[0, -0.11], [r, -0.11, 0.02], [r - 0.07, -0.03], [r - 0.07, 0.03], [r, 0.11, 0.02], [0, 0.11]]), "x");
  b.frame("boom", add(
    lie(add(
      paint(cyl(0.13, -0.46, 0.46, "x", 0.02), trim),
      paint(move(sheave(0.36), 0, l + 0.06, 0.05), accent),
      paint(move(cyl(0.1, -0.34, 0.34, "x", 0.015), 0, l + 0.06, 0.05), steel),
      ...[2.2, 2.9, 3.6].map((y) => {
        const [, d] = girth(y);
        return add(aim(lamp(0.11, { bezel: gun, lens: glow }), [0, 0, -1], [0, y, -d - 0.16]), paint(move(add(box(0.12, 0.12, 0.08, 0.03), move(box(girth(y)[0], 0.035, 0.03), 0, 0, 0.09)), 0, y, -d - 0.1), gun));
      }),
    )),
  ), { h: 0.02, name: "sheaves and lights" });

  const drop: V3 = [TIP[0], TIP[1], TIP[2] + 0.42];
  const hookLine = spline([[0, 0.1], [0, -0.16], [0.16, -0.32], [0.22, -0.56], [0.04, -0.78], [-0.2, -0.72], [-0.3, -0.5]], false, 6);
  b.frame("boom", add(
    paint(tube([[-1.16, 0.12, -2.92], lieAt(TIP, 0, l + 0.36, -0.2)], 0.042), steel),
    paint(add(tube([[drop[0] - 0.07, drop[1] + 0.12, drop[2]], [drop[0] - 0.07, drop[1] - 1.1, drop[2]]], 0.036), tube([[drop[0] + 0.07, drop[1] + 0.12, drop[2]], [drop[0] + 0.07, drop[1] - 1.1, drop[2]]], 0.036)), steel),
    move(add(
      paint(extrude(poly([[-0.2, -0.16, 0.12], [0.2, -0.16, 0.12], [0.26, 0.16, 0.14], [0, 0.34, 0.2], [-0.26, 0.16, 0.14]]), "x", -0.13, 0.13, 0.04), accent),
      paint(cyl(0.09, -0.18, 0.18, "x", 0.02), trim),
      paint(cyl(0.075, -0.34, -0.1, "y", 0.015), steel),
      paint(add(...hookLine.slice(1).map((p, i, all) => (i ? tube([[0, all[i - 1]![1] - 0.3, all[i - 1]![0]], [0, p[1] - 0.3, p[0]]], 0.085 - i * 0.0008) : null))), steel),
    ), drop[0], drop[1] - 1.26, drop[2]),
  ), { h: 0.02, name: "tackle" });

  b.armor("chest", move(add(
    paint(cut(views({ front: poly([[-0.42, -0.72, 0.1], [0.66, -0.72, 0.1], [0.62, 0.0, 0.1], [0.54, 0.2, 0.12], [-0.5, 0.2, 0.12], [-0.52, -0.1, 0.1]]), side: poly([[-0.42, -0.72, 0.08], [0.34, -0.72, 0.08], [0.26, 0.1, 0.16], [0.06, 0.22, 0.12], [-0.14, 0.2, 0.12], [-0.34, -0.1, 0.12]]) }, 0.05), box(0.385, 2, 2), {}), main),
  ), ...BOOM), { mat: main, name: "boom step" });
}

const lieAt = (tip: V3, x: number, y: number, z: number): V3 => {
  const l = Math.hypot(...tip);
  const n: V3 = [tip[0] / l, tip[1] / l, tip[2] / l];
  const w = Math.hypot(n[1], n[0]);
  const r: V3 = [n[1] / w, -n[0] / w, 0];
  const u: V3 = [n[1] * r[2] - n[2] * r[1], n[2] * r[0] - n[0] * r[2], n[0] * r[1] - n[1] * r[0]];
  return [0, 1, 2].map((k) => r[k]! * x + n[k]! * y - u[k]! * z) as unknown as V3;
};

function kedging(b: Blueprint): void {
  const crescent = cut2(circle(1.72, 0, 0.06), circle(1.5, 0, 0.26), sym2(poly([[0, -0.5], [1.26, -0.06], [1.86, 0.56], [3, 0.56], [3, 3], [0, 3]])));
  const arms = meet(extrude(crescent, "z", -0.2, 0.2, 0.09), prism(mirrored([[0, 0.2], [0.5, 0.2], [1.72, 0.1], [1.72, -0.1], [0.5, -0.2], [0, -0.2]]), "y", -2, 1));
  const palm = extrude(poly([[0, 0.5, 0.04], [0.3, 0.12, 0.12], [0.25, -0.34, 0.06], [-0.25, -0.34, 0.06], [-0.3, 0.12, 0.12]]), "y", -0.05, 0.07, 0.035);
  let a: Solid = add(
    weld(0.14, arms, limb([{ y: -1.62, w: 0.2, f: 0.2, b: -0.2, c: 0.08 }, { y: 0.4, w: 0.16, f: 0.17, b: -0.17, c: 0.07 }, { y: 2.86, w: 0.13, f: 0.14, b: -0.14, c: 0.05 }], { cap: 0.05 })),
    sym(aim(palm, [-0.966, 0.26, 0], [1.44, -0.1, 0], [-0.26, -0.966, 0])),
  );
  a = tint(a, below(-1.5), steel);
  const hang = (s: Solid): Solid => move(spin(spin(s, 0, -58, 0), 9, 0, 6), -3.1, 1.36, -2.66);
  b.armor("chest", hang(a), { mat: accent, name: "kedge anchor" });
  b.frame("chest", hang(add(
    move(paint(add(
      cyl(0.085, -1.44, 1.2, "z"), tube(curve([[0, 0, 1.16], [0, 0.02, 1.36], [0, 0.18, 1.5], [0, 0.4, 1.52]], 5), 0.085), move(ball(0.17), 0, 0, -1.48), move(ball(0.17), 0, 0.46, 1.52),
      cyl(0.13, 0.18, 0.28, "z", 0.02), cyl(0.13, -0.28, -0.18, "z", 0.02),
    ), second), 0, 2.32, 0),
    move(spin(shackle(0.22, 0.56, 0.065), 180, 90, 0), 0, 2.7, 0),
    lay(0.23, 0.06, [0.5, 0.62, 0.74, 1.62, 1.74, 1.86], { turns: 3 }),
  )), { h: 0.022, slack: 1.8, name: "stock and shackle" });
  b.frame("chest", paint(add(
    tube([[-2.1, 1.98, -2.66], [-2.96, 2.02, -2.64]], 0.1), tube([[-2.1, 3.0, -2.2], [-2.96, 3.1, -2.52]], 0.1), tube([[-2.1, 2.3, -1.6], [-2.96, 2.9, -2.5]], 0.075),
    move(box(0.05, 0.62, 0.2, 0.03), -2.14, 2.5, -2.2),
  ), gun), { h: 0.022, name: "anchor bracket" });
}

function shoulder(b: Blueprint): void {
  const cap0 = CAP.n(0.02, 0.5)[0] > 0 ? CAP : surface((u, v) => CAP.at(u, v), true);
  b.armor("pauldron", cap0.skin({ u: run(0, 1, 30), v: [[0], [0.12], [0.26], [0.4], [0.54, 1], [0.68], [0.8, 1], [0.87, 1], [1]], t: 0.09, ring: true, ink: (_, v) => (v > 0.8 && v < 0.87 ? second : v > 0.87 ? accent : main), back: dark, lip: 0.01 }), { mat: main, name: "dome" });
  const rim = (o: number, sec: readonly V2[], coat: number): Solid => moulding((s) => {
    const p = cap0.at(s, 1), q = cap0.at(s, 0.97), n = cap0.n(s, 0.99);
    const d: V3 = [p[0] - q[0], p[1] - q[1], p[2] - q[2]], l = Math.hypot(...d), down1: V3 = [d[0] / l, d[1] / l, d[2] / l];
    return { at: [p[0] + n[0] * o, p[1] + n[1] * o, p[2] + n[2] * o], x: n, y: down1 };
  }, sec, run(0, 1, 34).map((q) => q[0]), coat, { ring: true });
  b.armor("pauldron", add(rim(0, [[-0.13, -0.04], [0.09, -0.06], [0.16, 0.02], [0.17, 0.12], [0.1, 0.2], [-0.06, 0.2], [-0.13, 0.12]], rubber)), { mat: rubber, h: 0.022, name: "rim fender" });
  const straps = [0.0, 0.125, 0.25, 0.75, 0.875], outer = [0.05, 0.19, 0.33, 0.67, 0.81, 0.95];
  b.frame("pauldron", add(
    ...straps.map((u) => bead(cap0, (s) => [u, mix(0.2, 0.79, s)], 0.085, 0.035, main, { n: 12 })), rivetsOn(cap0, straps.flatMap((u) => [0.27, 0.36, 0.45, 0.54, 0.63, 0.72].flatMap((v): V2[] => [[u + 0.012 / (0.2 + v), v], [u - 0.012 / (0.2 + v), v]])).map(([u, v]): V2 => [(u + 1) % 1, v]), steel, 0.034, 0.025),
    moulding((s) => ({ at: cap0.at(s, 0.93), x: unit3(less3(cap0.at(s, 0.99), cap0.at(s, 0.87))), y: cap0.n(s, 0.93) }), [[-0.04, -0.03], [0.04, -0.03], [0.035, 0.03], [-0.035, 0.03]], run(0, 1, 30).map((q) => q[0]), steel, { ring: true }),
    aim(add(turned([[0, -0.1], [0.46, -0.1], [0.46, 0.03, 0.015], [0.38, 0.06, 0.02], [0, 0.07]], steel), ...Array.from({ length: 8 }, (_, i) => move(hexNut(0.045), Math.sin((i / 8) * TAU) * 0.37, 0.05, Math.cos((i / 8) * TAU) * 0.37)), move(paint(ring(0.13, 0.045, "x"), steel), 0, 0.17, 0)), cap0.n(0.25, 0.02), cap0.at(0, 0)),
    ...outer.map((u) => aim(add(turned([[0, -0.02], [0.08, -0.02], [0.08, 0.03, 0.01], [0.04, 0.06, 0.01], [0, 0.06]], trim), fine(move(paint(ring(0.055, 0.022, "x"), trim), 0, 0.09, 0), 0)), cap0.n(u, 0.93), cap0.at(u, 0.93))),
    ...outer.map((u, i) => {
      const w = outer[(i + 1) % outer.length]!, span1 = (w - u + 1) % 1;
      if (span1 > 0.3) return null;
      return paint(tube([0, 0.18, 0.36, 0.5, 0.64, 0.82, 1].map((q): V3 => {
        const p = cap0.at((u + span1 * q) % 1, 0.94, 0.12), g = Math.sin(Math.PI * q);
        return [p[0] + 0.05 * g, p[1] - 0.4 * g, p[2]];
      }), 0.05), rope);
    }).filter((s): s is Solid => !!s),
    turnX(turned([[0, -0.1], [0.42, -0.1, 0.03], [0.42, 0.6, 0.03], [0, 0.6]], frame)),
  ), { mat: steel, h: 0.02, name: "dome fittings" });
  for (const [bone, l] of [["pauldronL", cap0], ["pauldronR", mirrorOf(cap0)]] as const) b.frame(bone, brushed(l, "04", { u: 0.185, v: 0.62, h: 0.5, w: 0.05, out: 0.03 }, linen), { mat: linen, h: 0.02, name: "dome number" });
}

function arm(b: Blueprint): void {
  b.frame("shoulder", add(
    turnX(turned([[0, -0.56], [0.34, -0.56, 0.05], [0.58, -0.26, 0.16], [0.6, 0.08, 0.16], [0.46, 0.42, 0.1], [0, 0.5]], frame)), paint(limb([{ y: -2.25, w: 0.27, f: 0.3, b: -0.3, c: 0.1, x: 0.12 }, { y: -1.2, w: 0.3, f: 0.32, b: -0.32, c: 0.1, x: 0.07 }, { y: -0.2, w: 0.4, f: 0.4, b: -0.4, c: 0.12 }]), frame),
  ), { name: "bone" });
  const tilt = (s: Solid, y: number, a: number): Solid => move(turn(s, 0, 0, a), 0.07, y, 0), swivel = (r: number): Solid => add(
    turned([[r - 0.2, -0.13], [r + 0.04, -0.13, 0.012], [r + 0.06, -0.03, 0.012], [r - 0.01, -0.02], [r - 0.01, 0.02], [r + 0.06, 0.03, 0.012], [r + 0.04, 0.13, 0.012], [r - 0.2, 0.13]], steel), turned([[r - 0.1, -0.03], [r + 0.015, -0.03], [r + 0.015, 0.03], [r - 0.1, 0.03]], rubber), ...Array.from({ length: 10 }, (_, i) => fine(paint(move(cyl(0.036, 0.1, 0.165, "y"), Math.sin((i / 10) * TAU) * (r - 0.03), 0, Math.cos((i / 10) * TAU) * (r - 0.03)), trim), 0)),
  );
  b.armor("shoulder", worn(SLEEVE, 18, 13), { mat: cloth, name: "sleeve" });
  b.armor("shoulder", add(tilt(swivel(0.53), -1.34, 0.26), tilt(swivel(0.5), -1.86, -0.2), move(turned([[0.2, -1.95], [0.47, -1.95], [0.52, -1.36], [0.2, -1.36]], main), 0.08, 0, 0), move(turned([[0.2, -2.14], [0.44, -2.14, 0.02], [0.49, -2.0, 0.02], [0.47, -1.86], [0.2, -1.86]], accent), 0.09, 0, 0)), { mat: steel, h: 0.022, name: "rotary joints" });
  const guard = ((l: Lines): Lines => (l.n(0.5, 0.5)[2] < 0 ? l : surface((u, v) => l.at(u, v), true)))(surface((u, v) => {
    const f = mix(0.92, -0.62, v);
    return [0.14 + (u - 0.5) * mix(0.58, 0.5, Math.abs(v - 0.5) * 2), -2.35 + 0.57 * Math.sin(f), -0.57 * Math.cos(f)];
  }, false));
  b.armor("shoulder", guard.skin({ u: run(0, 1, 2, 3), v: run(0, 1, 8, 3), t: 0.06, ink: (_, v) => (v > 0.8 ? second : main), back: dark }), { mat: main, name: "elbow guard" });
  b.frame("shoulder", add(...(["top", "foot", "fore", "aft"] as const).map((s) => cap(guard, s, steel, { t: 0.06, over: 0.02, high: 0.035, deep: 0.04, n: s === "top" || s === "foot" ? 2 : 8 })), rivetsOn(guard, [0.18, 0.36, 0.54, 0.72].flatMap((v): V2[] => [[0.16, v], [0.84, v]]), steel, 0.034)), { mat: steel, h: 0.018, name: "guard edges" });
  b.frame("shoulder", add(girdle(SLEEVE, 0.39, 0.085, 0.045, hide, { n: 20 }), lie(turn(buckle(0.1), 0, Math.PI / 2, 0), SLEEVE.spot(0.2, 0.39, 0.03))), { mat: hide, h: 0.018, name: "sleeve strap" });

  b.frame("elbow", add(
    turnX(turned([[0, -0.52], [0.26, -0.52, 0.02], [0.3, -0.46], [0.42, -0.46, 0.02], [0.48, -0.4, 0.02], [0.48, -0.2, 0.02], [0.41, -0.17], [0.41, 0.17], [0.48, 0.2, 0.02], [0.48, 0.4, 0.02], [0.42, 0.46, 0.02], [0.3, 0.46], [0.26, 0.52, 0.02], [0, 0.52]], steel)), turnX(turned([[0.2, -0.165], [0.425, -0.165], [0.425, 0.165], [0.2, 0.165]], rubber)), both(add(turnX(turned([[0, 0.5], [0.2, 0.5], [0.17, 0.6, 0.02], [0, 0.61]], trim)), ...Array.from({ length: 7 }, (_, i) => aim(hexNut(0.05), [1, 0, 0], [0.455, Math.cos((i / 7) * TAU) * 0.36, Math.sin((i / 7) * TAU) * 0.36])))), paint(limb([{ y: -2.36, w: 0.27, f: 0.3, b: -0.3, c: 0.1 }, { y: -0.4, w: 0.32, f: 0.36, b: -0.36, c: 0.12 }, { y: 0.1, w: 0.24, f: 0.28, b: -0.28, c: 0.1 }]), frame), move(turned([[0, -2.32], [0.44, -2.32, 0.03], [0.5, -2.2, 0.04], [0.52, -2.0], [0, -2.0]], rubber), 0.02, 0, 0),
  ), { name: "bone" });
  const tip = (s: Solid): Solid => pare(s, [-0.36, -0.6], [-0.62, 0.6], [-1.5, 0]);
  b.armor("elbow", tip(turned([[0.3, -0.3], [0.5, -0.3], [0.61, -1.1], [0.67, -1.7], [0.66, -2.06], [0.3, -2.06]].reverse() as Dot[], main)), { mat: main, name: "gauntlet" });
  b.armor("elbow", add(tip(paint(meet(turned([[0.36, -0.9], [0.63, -0.9], [0.58, -0.3], [0.36, -0.3]], second), half(0, -0.977, -0.212, 0.72)), second)), turned([[0.4, -2.14], [0.7, -2.14, 0.02], [0.74, -2.06, 0.02], [0.74, -1.9, 0.02], [0.69, -1.84, 0.02], [0.4, -1.84]], trim)), { mat: second, h: 0.02, name: "gauntlet cuffs" });
  const flat = FOREARM.part((u, v) => [mix(0.11, 0.39, u), mix(0.28, 0.76, v), 0.02]);
  b.armor("elbow", flat.skin({ u: run(0, 1, 8), v: run(0, 1, 4), t: 0.06, ink: () => second, edge: main, lip: 0.01 }), { mat: second, name: "gauntlet plate" });
  b.frame("elbow", add(
    ...(["top", "foot", "fore", "aft"] as const).map((s) => cap(flat, s, steel, { t: 0.05, over: 0.02, high: 0.035, deep: 0.05, n: 9 })), rivetsOn(FOREARM, spread(0.2, 0.86, 7).flatMap((v): V2[] => [[0.76, v], [0.84, v]]), steel, 0.034), bead(FOREARM, (s) => [0.8, mix(0.12, 0.9, s)], 0.12, 0.03, main, { n: 9 }),
    ...Array.from({ length: 10 }, (_, i) => fine(aim(turned([[0, -0.02], [0.05, -0.02], [0.05, 0.03, 0.01], [0, 0.04]], steel), [Math.sin((i / 10) * TAU), 0, Math.cos((i / 10) * TAU)], [Math.sin((i / 10) * TAU) * 0.74, -1.98, Math.cos((i / 10) * TAU) * 0.74]), 0)),
  ), { mat: steel, h: 0.018, name: "gauntlet edges" });
  b.frame("elbowL", add(...[[0.02, -1.0, 0.58], [0.02, -1.44, 0.64]].map(([x, y, z], i) => aim(add(
    turned([[0, -0.1], [0.21 - i * 0.03, -0.1], [0.21 - i * 0.03, 0.09, 0.02], [0.165 - i * 0.03, 0.09, 0.01], [0.155 - i * 0.03, 0.04], [0, 0.04]], trim), turned([[0, 0.02], [0.16 - i * 0.03, 0.02], [0.16 - i * 0.03, 0.045], [0, 0.045]], linen),
    paint(move(turn(box(0.012, 0.012, 0.06), 0, 0.7 + i, 0), 0.03, 0.055, -0.03), dark), ...[0, 1, 2, 3, 4].map((k) => fine(paint(move(box(0.008, 0.006, 0.02), Math.sin(k - 2) * (0.125 - i * 0.03), 0.05, Math.cos(k - 2) * (0.125 - i * 0.03)), dark), 0)),
  ), [0, 0.1, 1], [x!, y!, z!]))), { h: 0.016, name: "gauges" });
  b.frame("elbowR", move(add(
    paint(extrude(poly([[-0.13, -1.86, 0.04], [0.13, -1.86, 0.04], [0.15, -0.98], [-0.15, -0.98]]), "x", -0.06, 0.06, 0.015), hide), turned([[0, -1.0], [0.16, -1.0, 0.01], [0.16, -0.9, 0.01], [0, -0.9]], trim), paint(move(box(0.05, 0.05, 0.24, 0.012), 0, -0.86, 0), trim),
    turned([[0, -0.84], [0.075, -0.84], [0.095, -0.6, 0.03], [0.07, -0.36, 0.03], [0.1, -0.26, 0.03], [0, -0.22]], sole2), ...[-1.16, -1.62].map((y) => paint(move(box(0.075, 0.04, 0.17, 0.01), 0, y, 0), trim)),
  ), -0.74, 0, 0.02), { h: 0.018, name: "knife" });
  hand(b, { k: 1, back: main, knuckle: trim });
}

function thigh(b: Blueprint): void {
  b.frame("hip", add(
    turnX(turned([[0, -0.48], [0.38, -0.48, 0.05], [0.58, -0.2, 0.14], [0.6, 0.14, 0.14], [0.46, 0.42, 0.1], [0, 0.48]], frame)), paint(limb([{ y: -3.45, w: 0.36, f: 0.42, b: -0.4, c: 0.12, x: 0.04 }, { y: -2.0, w: 0.44, f: 0.5, b: -0.46, c: 0.14, x: 0.03 }, { y: -0.25, w: 0.4, f: 0.44, b: -0.44, c: 0.14 }]), frame),
  ), { name: "bone" });
  const leg = outward(TROUSER);
  b.armor("hip", worn(leg, 22, 22), { mat: cloth, name: "trouser" });
  b.frame("hip", worn(outward(GUSSET), 16, 7), { mat: cloth, name: "gusset" });
  b.armor("hip", CUISSE.skin({ u: run(0, 1, 10), v: [[0, 3], [0.2], [0.4], [0.6], [0.78, 1], [0.86, 1], [1, 3]], t: 0.08, ink: (_, v) => (v > 0.86 ? accent : v > 0.78 ? second : main), back: dark }), { mat: main, name: "cuisse" });
  const inset = CUISSE.part((u, v) => [mix(0.09, 0.91, u), mix(0.1, 0.7, v), 0]);
  b.frame("hip", add(
    ...(["top", "foot", "fore", "aft"] as const).map((s) => cap(CUISSE, s, steel, { t: 0.08, over: 0.03, high: 0.05, deep: 0.07, n: 14 })), bead(CUISSE, (s) => [0.47, mix(0.03, 0.97, s)], 0.085, 0.045, main, { n: 10 }),
    rivetsOn(CUISSE, [0.12, 0.26, 0.4, 0.54, 0.68].flatMap((v): V2[] => [[0.415, v], [0.525, v], [0.05, v], [0.95, v]]), steel, 0.036), rivetsOn(CUISSE, [0.15, 0.27, 0.62, 0.74, 0.86].map((u): V2 => [u, 0.06]), steel, 0.036), rivetsOn(inset, [], steel),
  ), { mat: steel, h: 0.02, name: "cuisse edges" });
  b.frame("hip", add(
    ...[0.335, 0.73].map((v) => girdle(leg, v, 0.085, 0.045, hide, { from: 0.225, to: 0.89, n: 22 })), ...[0.335, 0.73].map((v) => lie(turn(buckle(0.105), 0, Math.PI / 2, 0), { ...leg.spot(0.56, v, 0.03) })),
  ), { mat: hide, h: 0.018, name: "harness" });
  const ringOf = (y: number, r: number): Solid => move(squash(add(
    turned([[r - 0.2, y - 0.17], [r - 0.02, y - 0.17, 0.015], [r + 0.07, y - 0.12, 0.015], [r + 0.07, y - 0.03, 0.015], [r + 0.0, y - 0.02], [r + 0.0, y + 0.03], [r + 0.08, y + 0.04, 0.015], [r + 0.08, y + 0.13, 0.015], [r - 0.2, y + 0.15]], steel), turned([[r - 0.1, y - 0.03], [r + 0.02, y - 0.03], [r + 0.02, y + 0.05], [r - 0.1, y + 0.05]], accent),
    ...Array.from({ length: 14 }, (_, i) => fine(paint(move(cyl(0.045, 0.1, 0.19, "y"), Math.sin((i / 14) * TAU) * (r + 0.01), y, Math.cos((i / 14) * TAU) * (r + 0.01)), trim), 1)),
  ), 1.08), 0.04, 0, 0.02);
  b.armor("hip", ringOf(-2.2, 0.82), { mat: steel, h: 0.02, name: "joint ring" });
  b.frame("hip", move(spin(hatch(0.25, 0.32, { mat: second, dog: steel, wheel: trim }), 0, 90, 0), 0.97, -1.12, -0.1), { h: 0.018, name: "hatch" });
  const bar = poly([[-0.24, -1.78, 0.06], [0.3, -1.78, 0.06], [0.32, -2.06, 0.08], [0.18, -2.36, 0.12], [0.22, -3.2, 0.2], [0.36, -3.5, 0.1], [0.34, -3.74, 0.1], [0.16, -3.9, 0.1], [-0.06, -3.9, 0.1], [-0.24, -3.74, 0.1], [-0.26, -3.5, 0.1], [-0.12, -3.2, 0.2], [-0.1, -2.36, 0.12], [-0.24, -2.06, 0.08]]);
  b.armor("hip", move(paint(extrude(bar, "x", 0.84, 1.0, 0.02), gun), 0.05, 0, 0), { mat: gun, h: 0.022, name: "links" });
  b.frame("hip", move(add(
    paint(extrude(poly([[-0.04, -2.44, 0.04], [0.1, -2.44, 0.04], [0.14, -3.14, 0.04], [-0.04, -3.14, 0.04]]), "x", 0.98, 1.012), second), ...[[-0.14, -1.9], [0.2, -1.9], [0.03, -2.1]].map(([z, y]) => aim(hexNut(0.06), [1, 0, 0], [1.0, y!, z!])),
  ), 0.05, 0, 0), { mat: steel, h: 0.02, name: "link plates" });
}

const fold = (y: number, r: number, h = 0.17): Solid => paint(squash(lathe(poly([[0, y - h], [r * 0.8, y - h], [r * 0.96, y - h * 0.7, 0.04], [r, y, 0, 0.02], [r * 0.96, y + h * 0.7, 0.04], [r * 0.8, y + h], [0, y + h]]), "y"), 1.08), rubber);

function joints(b: Blueprint): void {
  const lie = (s: Solid): Solid => move(s, 0.04, 0, 0.02);
  b.frame("hip", lie(add(fold(-2.18, 0.56), fold(-2.45, 0.6), fold(-2.72, 0.68), fold(-2.99, 0.75), fold(-3.26, 0.79))), { name: "bellows" });
  b.frame("cuff", lie(add(fold(0.16, 0.8, 0.14), fold(-0.16, 0.8, 0.14), paint(squash(cyl(0.82, -0.06, 0.06, "y", 0.025), 1.08), steel))), { name: "bellows" });
  b.frame("knee", lie(add(fold(-0.33, 0.79), fold(-0.6, 0.75), fold(-0.87, 0.66), fold(-1.12, 0.56))), { name: "bellows" });
}

function boot(b: Blueprint): void {
  b.frame("knee", add(
    hub(0.5, 1.0, { mat: frame, cap: frame, n: 8 }), paint(limb([{ y: -3.5, w: 0.34, f: 0.36, b: -0.46, c: 0.1 }, { y: -1.2, w: 0.4, f: 0.4, b: -0.5, c: 0.12 }, { y: 0.1, w: 0.3, f: 0.34, b: -0.34, c: 0.1 }]), frame),
  ), { name: "bone" });
  const face = (s: Solid): Solid => move(aim(s, [0, 0, 1], [0, 0, 0]), 0.03, -0.02, 0.06);
  b.armor("knee", face(turned([[0, 0.5], [0.62, 0.5], [0.69, 0.66, 0.03], [0.69, 0.8, 0.02], [0.6, 0.87, 0.02], [0.47, 0.87], [0.44, 0.93, 0.02], [0.36, 1.03, 0, 0.03], [0, 1.1]], trim)), { mat: trim, name: "knee boss" });
  b.armor("knee", paint(extrude(poly([[-0.36, -0.3], [-0.3, -0.92, 0.06], [0.36, -0.92, 0.06], [0.42, -0.3]]), "z", 0.5, 0.94, 0.03), main), { mat: main, h: 0.02, name: "knee bracket" });
  b.frame("knee", add(
    face(add(...Array.from({ length: 8 }, (_, i) => move(turned([[0, 0.8], [0.062, 0.8], [0.062, 0.9, 0.012], [0.03, 0.93], [0, 0.93]], steel), Math.sin(((i + 0.5) / 8) * TAU) * 0.55, 0, Math.cos(((i + 0.5) / 8) * TAU) * 0.55)))),
    turnX(turned([[0, 1.1], [0.23, 1.1], [0.23, 1.21, 0.02], [0.15, 1.25, 0.02], [0, 1.25]], trim)), aim(hexNut(0.12), [1, 0, 0], [1.25, 0, 0]),
  ), { h: 0.018, name: "knee fittings" });
  b.armor("knee", worn(BOOT, 22, 16), { mat: cloth, name: "gaiter" });
  const us: Stop[] = [[0, 3], ...spread(0.08, 0.42, 5).map((u): Stop => [u]), [0.5, 3], ...spread(0.58, 0.92, 5).map((u): Stop => [u]), [1, 3]];
  b.armor("knee", GREAVE.skin({ u: us, v: [[0, 3], [0.2], [0.38], [0.52], [0.66], [0.74, 1], [0.79, 1], [1, 3]], t: 0.09, ink: (_, v) => (v > 0.79 ? accent : v > 0.74 ? second : main), back: dark }), { mat: main, name: "greave" });
  b.frame("knee", add(
    ...(["top", "foot", "fore", "aft"] as const).map((s) => cap(GREAVE, s, s === "top" ? second : steel, { t: 0.09, over: 0.035, high: s === "top" ? 0.07 : 0.05, deep: s === "top" ? 0.12 : 0.07, n: s === "top" || s === "foot" ? 22 : 12 })),
    bead(GREAVE, (s) => [0.5, mix(0.06, 0.985, s)], 0.075, 0.07, steel, { n: 10 }), ...[0.17, 0.83].map((u) => bead(GREAVE, (s) => [u, mix(0.06, 0.73, s)], 0.085, 0.035, main, { n: 9 })),
    rivetsOn(GREAVE, [0.12, 0.24, 0.36, 0.48, 0.6, 0.7].flatMap((v): V2[] => [[0.135, v], [0.205, v], [0.795, v], [0.865, v]]), steel, 0.038), rivetsOn(GREAVE, spread(0.06, 0.94, 11).flatMap((u): V2[] => (Math.abs(u - 0.5) > 0.06 ? [[u, 0.86]] : [])), second, 0.04), rivetsOn(GREAVE, spread(0.24, 0.76, 7).flatMap((u): V2[] => (Math.abs(u - 0.5) > 0.05 ? [[u, 0.075]] : [])), steel, 0.038),
  ), { mat: steel, h: 0.02, name: "greave edges" });
  b.frame("knee", add(
    moulding(onto(GREAVE, (s) => [mix(0.0, 1.0, s), 0.6 + 0.02 * Math.cos((s - 0.5) * 6)], 0), [[-0.12, -0.03], [0.12, -0.03], [0.11, 0.08], [0.05, 0.15], [-0.05, 0.15], [-0.11, 0.08]], run(0, 1, 22).map((q) => q[0]), rubber), ...[0.02, 0.35, 0.65, 0.98].map((u) => bead(GREAVE, (s) => [u, mix(0.535, 0.665, s)], 0.05, 0.17, steel, { n: 6 })),
  ), { mat: rubber, h: 0.02, name: "rubbing band" });
  const back = (v: number): Solid => add(girdle(BOOT, v, 0.09, 0.045, hide, { from: 0.29, to: 0.71, n: 14 }), lie(turn(buckle(0.11), 0, Math.PI / 2, 0), BOOT.spot(0.4, v, 0.03)));
  b.frame("knee", add(back(0.16), back(0.5)), { mat: hide, h: 0.018, name: "boot straps" });
  const spots = [0.235, 0.3, 0.365, 0.43], eye2 = (s: number, i: number): V3 => BOOT.at(0.5 + s * 0.052, spots[i]!, 0.05);
  b.frame("knee", add(
    ...spots.slice(0, -1).flatMap((_, i) => [1, -1].map((s) => {
      const a = eye2(s, i), d = eye2(-s, i + 1), m: V3 = [(a[0] + d[0]) / 2, (a[1] + d[1]) / 2, (a[2] + d[2]) / 2 - 0.03 - (s > 0 ? 0.03 : 0)];
      return paint(tube([a, m, d], 0.04), rope);
    })), ...spots.flatMap((v) => [1, -1].map((s) => lie(turned([[0.025, -0.02], [0.085, -0.02], [0.085, 0.02, 0.012], [0.05, 0.045, 0.012], [0.025, 0.03]], trim), BOOT.spot(0.5 + s * 0.052, v, 0.01)))),
  ), { h: 0.018, name: "lacing" });
  const out: V3 = [0, -0.92, -0.39];
  b.frame("knee", add(aim(kort(0.34, 0.42, { mat: second, pod: gun, lip: steel, blade: trim, dome: 0.2 }), [0, 0.92, 0.39], [0, -2.264, -1.156]), paint(tube([[0, -1.9, -0.78], [0, -2.1, -0.98], [0, -2.26, -1.1]], 0.2), gun)), { h: 0.018, name: "thruster" });
  b.nozzle("knee", [0, -2.65, -1.32], out, 0.26, "leg");
  const base = (r: number, y0: number, y1: number, coat: number): Solid => move(squash(turned([[r - 0.32, y0], [r, y0, 0.02], [r, y1, 0.02], [r - 0.32, y1]], coat), 1.1), 0.04, 0, -0.03);
  b.armor("knee", add(base(1.02, -3.46, -3.3, steel), move(squash(turned([[0.2, -3.4], [0.8, -3.4], [0.8, -3.1], [0.2, -3.0]], dark), 1.1), 0.04, 0, -0.03)), { mat: steel, h: 0.02, name: "boot ring" });
}

function sole(b: Blueprint): void {
  b.frame("ankle", add(
    turnX(turned([[0, -0.46], [0.3, -0.46, 0.04], [0.4, -0.16, 0.1], [0.4, 0.16, 0.1], [0.3, 0.46, 0.04], [0, 0.46]], frame)), paint(limb([{ y: -0.7, w: 0.42, f: 0.6, b: -0.6, c: 0.14 }, { y: 0.24, w: 0.34, f: 0.4, b: -0.4, c: 0.12 }]), frame),
  ), { name: "bone" });
  const tread = (k: number, z0 = 0): V2[] => [[-0.66 * k, 0.8 - z0], [0.66 * k, 0.8 - z0], [0.86 * k, 0.42], [0.88 * k, -0.5], [0.66 * k, -1.18 + z0], [0.4 * k, -1.4 + z0], [-0.4 * k, -1.4 + z0], [-0.66 * k, -1.18 + z0], [-0.88 * k, -0.5], [-0.86 * k, 0.42]];
  b.armor("ankle", add(
    paint(extrude(poly(tread(1).map(([x, z]): Dot => [x, z, 0.05])), "y", -1.06, -0.94, 0.03), lead), paint(both(add(...[0.44, 0.08, -0.28, -0.64].map((z) => extrude(poly([[0.09, z], [0.72, z - 0.13], [0.72, z + 0.07], [0.09, z + 0.2]]), "y", -1.12, -1.04)), extrude(poly([[0.09, -1.24], [0.36, -1.24], [0.56, -1.06], [0.09, -0.94]]), "y", -1.12, -1.04))), steel), paint(extrude(poly(tread(0.95, 0.04).map(([x, z]): Dot => [x, z, 0.05])), "y", -0.94, -0.84, 0.01), sole2),
  ), { mat: lead, h: 0.022, name: "lead sole" });
  b.armor("ankle", add(both(LAST.skin({ u: run(0, 1, 10), v: run(0, 1, 6), t: 0.08, ink: () => hide, back: dark })), ...[1, -1].map((s) => paint(extrude(poly([[0.72, -0.86], [0.72, -0.62], [0.2, -0.5], [-0.7, -0.5], [-1.1, -0.62], [-1.1, -0.86]]), "x", s > 0 ? 0.66 : -0.8, s > 0 ? 0.8 : -0.66, 0.02), main))), { mat: hide, name: "upper" });
  b.frame("ankle", add(
    ...[0.3, 0.62].map((u) => both(moulding(onto(LAST, (s) => [u, mix(-0.001, 0.9, s)], 0), [[-0.1, -0.02], [0.1, -0.02], [0.09, 0.05], [-0.09, 0.05]], run(0, 1, 9).map((q) => q[0]), hide))),
    ...[0.3, 0.62].map((u) => lie(turn(buckle(0.105), 0, 0, 0), LAST.spot(u, 0.5, 0.045))), ...spread(-1.0, 0.6, 5).flatMap((z) => [1, -1].map((s) => fine(aim(hexNut(0.05), [s, 0, 0], [s * 0.8, -0.72, z]), 0))),
    paint(extrude(poly([[-0.46, -1.12], [-0.52, -1.44, 0.1], [0.52, -1.44, 0.1], [0.46, -1.12]]), "y", -0.96, -0.46, 0.03), trim), ...[-0.24, 0.24].map((x) => aim(hexNut(0.06), [0, 0, -1], [x, -0.7, -1.44])),
  ), { mat: hide, h: 0.02, name: "boot buckles" });
  const fluke = (s: number): Solid => {
    const rib = (z: number, x0: number, x1: number, h: number, lift: number): Slice => ({ at: z, p: [[mix(x0, x1, 0.5), lift + h, 1], [x1, lift + h * 0.16, 1], [x1 - 0.03, lift, 1], [x0 + 0.03, lift, 1], [x0, lift + h * 0.16, 1]] });
    const f = loft("z", [rib(0.06, 0.14, 0.86, 0.56, -0.38), rib(0.34, 0.12, 0.92, 0.58, -0.38), rib(0.85, 0.24, 0.82, 0.36, -0.38), rib(1.5, 0.5, 0.58, 0.06, -0.38)], { c: 0.0, linear: true });
    return s > 0 ? f : flip(f);
  };
  const cutZ = (s: Solid, coat: number, near: boolean): Solid => paint(meet(s, near ? half(0, 0, 1, 0.98) : half(0, 0, -1, -0.98)), coat);
  b.armor("toe", add(...[1, -1].flatMap((s) => [cutZ(fluke(s), lead, true), cutZ(fluke(s), steel, false)])), { mat: lead, name: "flukes" });
  b.frame("toe", add(
    turnX(turned([[0, -0.62], [0.27, -0.62, 0.03], [0.27, 0.62, 0.03], [0, 0.62]], steel)), ...[1, -1].map((s) => move(turnX(turned([[0.0, 0], [0.19, 0, 0.02], [0.19, 0.16, 0.02], [0.1, 0.2, 0.02], [0, 0.2]], trim)), s * 0.78 - (s < 0 ? 0.2 : 0), 0, 0)),
    paint(extrude(poly([[-0.14, -0.3], [0.62, -0.34], [0.62, -0.2, 0.05], [0.24, 0.3, 0.08], [-0.14, 0.3, 0.08]]), "x", -0.12, 0.12, 0.03), accent),
  ), { h: 0.022, name: "crown pin" });
}

const coilOf = (r: number, wire: number, from: number, to: number, turns: number, per: number): Solid => tube(Array.from({ length: turns * per + 1 }, (_, i): V3 => {
  const a = (i / per) * TAU;
  return [Math.cos(a) * r, Math.sin(a) * r, from + ((to - from) * i) / (turns * per)];
}), wire);
const spring = (r: number, wire: number, from: number, to: number, turns: number): Solid => apart(coilOf(r, wire, from, to, turns, 14), coilOf(r, wire, from, to, turns, 7), coilOf(r, wire, from, to, turns, 5));

function cannon(b: Blueprint): void {
  const held = (s: Solid): Solid => turn(move(s, 0, 0.55, 0), Math.PI / 2, 0, 0);
  let r: Solid = views({
    side: poly([[-1.42, -0.26, 0.06], [-1.5, 0.12, 0.1], [-1.26, 0.42, 0.12], [1.36, 0.46, 0.06], [1.74, 0.3, 0.1], [1.8, -0.2, 0.1], [1.1, -0.38, 0.1], [-0.9, -0.36, 0.1]]),
    front: mirrored([[0, -0.38], [0.2, -0.38, -0.08], [0.3, -0.2, 0.04], [0.3, 0.3, 0.06], [0.18, 0.46, 0.05], [0, 0.46]]),
  }, 0.05);
  r = sink(r, only(fromSide([[0.14, 0.02, 0.05], [0.86, 0.02, 0.05], [0.86, 0.24, 0.05], [0.14, 0.24, 0.05]]), half(1, 0, 0, 0)), 0.1, { mat: dark, c: 0.02 });
  r = plate(r, only(fromSide([[-1.16, -0.16, 0.05], [-0.1, -0.16, 0.05], [-0.1, 0.24, 0.05], [-1.02, 0.24, 0.05]])), 0.035, { c: 0.02, mat: main });
  r = groove(r, fromSide([[1.16, -9], [1.16, 9], [9, 9], [9, -9]]));
  b.armor("gun", held(r), { mat: gun, h: 0.02, name: "receiver" });
  const mag = move(add(
    paint(cyl(0.62, -0.26, 0.26, "x", 0.04), second),
    paint(sym(plate(cyl(0.66, 0.2, 0.32, "x", 0.03), prism(cut2(circle(0.52), circle(0.24), ...[0, 1, 2, 3].map((i) => turn2(rect(0.05, 2), (i * Math.PI) / 4))), "x"), 0.03, { c: 0.02 })), accent),
    paint(around(move(box(0.2, 0.03, 0.035, 0.01), 0, 0.63, 0), "x", 20), gun),
    paint(cyl(0.15, -0.42, 0.42, "x", 0.03), trim),
    paint(add(move(cyl(0.05, 0.4, 0.5, "x", 0.01), 0, 0, 0), move(box(0.03, 0.26, 0.05, 0.015), 0.5, 0.2, 0), move(cyl(0.05, 0.48, 0.72, "x", 0.015), 0, 0.42, 0)), steel),
  ), 0, 1.06, 0.5);
  b.armor("gun", held(mag), { mat: second, h: 0.02, name: "drum magazine" });
  b.frame("gun", held(add(
    paint(extrude(poly([[-0.22, -0.26], [0.2, -0.26], [0.1, -0.86, 0.06], [0.04, -1.14, 0.08], [-0.32, -1.14, 0.08], [-0.28, -0.8, 0.08]]), "x", -0.14, 0.14, 0.05), rubber),
    paint(tube(curve([[0, -0.32, 0.66], [0, -0.66, 0.6], [0, -0.74, 0.36], [0, -0.7, 0.16]], 5), 0.04), steel),
    paint(add(...[-0.13, 0.13].map((x) => tube(curve([[x, 0.1, -1.3], [x, -0.04, -2.0], [x, -0.14, -2.6]], 5), 0.055)), move(box(0.16, 0.06, 0.06, 0.02), 0, -0.04, -2.0)), steel),
    paint(extrude(poly([[-2.86, -0.62, 0.08], [-2.62, -0.66, 0.08], [-2.52, -0.2, 0.3], [-2.56, 0.26, 0.08], [-2.76, 0.28, 0.08], [-2.72, -0.18, 0.3]]), "x", -0.17, 0.17, 0.05), rubber),
    paint(add(move(box(0.13, 0.2, 0.2, 0.03), 0, 0.5, 0.5), move(cyl(0.06, -0.3, 0.02, "x", 0.01), -0.24, 0.34, -0.7)), frame),
    paint(add(move(box(0.03, 0.26, 0.04, 0.01), 0.36, 0.62, 1.42), move(cyl(0.05, 0.24, 0.42, "x"), 0, 0.4, 1.42)), steel),
    move(add(paint(ring(0.3, 0.032, "z"), steel), paint(ring(0.14, 0.024, "z"), steel), paint(add(cyl(0.02, -0.3, 0.3, "x"), cyl(0.02, -0.3, 0.3, "y")), steel), paint(ball(0.05), eye)), 0.36, 1.14, 1.42),
    paint(move(cyl(0.115, 1.7, 3.0, "z", 0.03), 0, -0.55, 0), rubber),
    paint(add(...[1.8, 2.9].map((z) => move(add(box(0.07, 0.24, 0.06, 0.02), move(cyl(0.14, -0.06, 0.06, "z", 0.02), 0, -0.23, 0)), 0, -0.32, z))), steel),
    paint(lathe(poly([[0, 1.6], [0.36, 1.6, 0.03], [0.36, 1.86, 0.03], [0.28, 1.94], [0, 1.94]]), "z"), steel),
  )), { h: 0.018, name: "furniture" });

  b.armor("short", held(add(
    paint(lathe(poly([[0, 1.9], [0.19, 1.9], [0.19, 3.2, 0.03], [0.13, 3.28], [0.12, 3.86], [0.15, 3.9], [0.27, 4.5, 0.03], [0.24, 4.58, 0.02], [0.2, 4.52], [0.1, 4.0], [0, 4.0]]), "z"), gun),
    paint(spring(0.24, 0.05, 1.98, 3.06, 8), steel),
    paint(lathe(poly([[0.14, 3.04], [0.31, 3.04, 0.03], [0.31, 3.18, 0.03], [0.14, 3.18]]), "z"), accent),
  )), { mat: gun, h: 0.018, slack: 1.6, name: "short barrel" });

  let l: Solid = lathe(poly([[0, 1.9], [0.34, 1.9, 0.03], [0.34, 3.3, 0.04], [0.27, 3.4], [0.2, 6.9, 0.2], [0.24, 7.0], [0.38, 7.1, 0.03], [0.38, 7.86, 0.05], [0.16, 7.94, 0.03], [0.14, 7.2], [0, 7.2]]), "z");
  l = sink(l, only(around(row3(cyl(0.085, 0, 1, "x"), 2.16, 0.26, 5), "z", 6), prism(rect(9, 9), "z", 1.9, 3.3)), 0.1, { mat: dark, c: 0.015 });
  l = cut(l, sym(add(...[7.32, 7.6].map((z) => move(box(0.6, 0.15, 0.08, 0.03), 0.6, 0, z)))), { mat: dark, c: 0.02 });
  l = tint(l, prism(rect(9, 9), "z", 3.42, 3.72), accent);
  b.armor("long", held(l), { mat: gun, h: 0.02, name: "long barrel" });
  b.frame("long", held(add(
    paint(add(...[4.3, 5.7].map((z) => lathe(poly([[0.1, z - 0.09], [0.31, z - 0.09, 0.02], [0.31, z + 0.09, 0.02], [0.1, z + 0.09]]), "z"))), steel),
    paint(add(...[1, -1].map((k) => tube([[k * 0.2, -0.34, 1.8], [k * 0.12, -0.3, 4.3], [k * 0.05, -0.24, 5.7]], 0.05))), steel),
    paint(add(...[2.4, 4.3].map((z) => move(box(0.2, 0.05, 0.05, 0.02), 0, -0.32, z))), steel),
    paint(tube(curve([[0, 0.3, 2.2], [0, 0.56, 2.3], [0, 0.6, 2.7], [0, 0.56, 3.1], [0, 0.3, 3.2]], 5), 0.055), accent),
  )), { h: 0.02, name: "stays" });
  b.muzzles.gun = { bone: "gun", at: [0, -4.6, 0.55] };
  b.muzzles.fore = { bone: "gun", at: [-0.1, -2.5, -0.1] };
  b.muzzles.gunLong = { bone: "gun", at: [0, -8.0, 0.55] };
}
const row3 = (s: Solid, z: number, pitch: number, n: number): Solid => add(...Array.from({ length: n }, (_, i) => move(s, 0, 0, z + i * pitch)));

export function barge(b: Blueprint): void {
  let h: Solid = views({
    side: poly([[-2.75, 0.44], [2.8, 0.44], [2.8, 0.06, 0.1], [2.1, -0.52, 0.2], [-2.05, -0.52, 0.2], [-2.75, 0.02, 0.1]]),
    top: rect(1.5, 2.8, 0.3),
    front: mirrored([[0, -0.52], [1.3, -0.52, 0.12], [1.5, -0.26, 0.1], [1.5, 0.44], [0, 0.44]]),
  }, 0.06);
  h = plate(h, above(0.1), 0.07, { c: 0.04, mat: main });
  h = tint(h, meet(below(-0.02), above(-0.14)), accent);
  h = plate(h, meet(above(0.24), below(0.36)), 0.06, { c: 0.045, mat: rubber });
  h = sink(h, only(prism(rect(1.34, 2.6, 0.2), "y"), above(0.3)), 0.12, { c: 0.03, mat: gun });
  h = groove(h, [half(0, 0, 1, 1.35), half(0, 0, 1, -1.35), half(1, 0, 0, 0)], { on: only(prism(rect(1.3, 2.56), "y"), above(0.2)), w: 0.06, deep: 0.04 });
  b.armor("drone", h, { mat: dark, name: "hull" });
  const tyre = (z: number): Solid => add(paint(move(spin(cut(ring(0.27, 0.13, "x"), cyl(0.2, -1, 1, "x")), 0, 0, 0), 1.63, -0.04, z), rubber), paint(tube([[1.52, 0.42, z], [1.6, 0.14, z]], 0.035), steel));
  b.frame("drone", sym(add(...[-1.75, -0.35, 1.05].map(tyre))), { name: "tyres" });
  const bitt = move(add(paint(add(move(cyl(0.085, -0.1, 0.24, "y", 0.02), 0, 0, 0.14), move(cyl(0.085, -0.1, 0.24, "y", 0.02), 0, 0, -0.14)), steel), paint(move(box(0.13, 0.03, 0.27, 0.015), 0, 0, 0), gun)), 1.08, 0.36, 0);
  b.frame("drone", add(
    sym(add(move(bitt, 0, 0, 2.05), move(bitt, 0, 0, -2.05))),
    paint(lathe(poly([[0, 0.3], [0.82, 0.3], [0.82, 0.42, 0.03], [0.66, 0.48, 0.02], [0, 0.48]]), "y"), second),
    move(add(
      paint(cyl(0.05, 0, 0.9, "y", 0.01), steel),
      paint(add(cyl(0.13, 0.84, 0.92, "y", 0.02), cyl(0.13, 1.1, 1.18, "y", 0.03)), gun),
      paint(cyl(0.095, 0.9, 1.12, "y"), amber),
      paint(add(tube([[0, 0.7, 0], [0.32, 0, 0.1]], 0.025), tube([[0, 0.7, 0], [-0.32, 0, 0.1]], 0.025)), steel),
    ), 0, 0.32, -2.1),
    cord([[-1.2, 0.3, 2.88], [-0.8, -0.2, 3.04], [0, -0.46, 3.1], [0.8, -0.2, 3.04], [1.2, 0.3, 2.88]], 0.08),
    paint(sym(move(ring(0.09, 0.035, "z"), 1.2, 0.3, 2.86)), steel),
    move(kort(0.46, 0.46, { mat: gun, lip: steel, blade: trim, dome: 0.2, n: 4 }), 0, -0.56, 0),
  ), { name: "deck gear" });
  let t: Solid = views({
    front: mirrored([[0, 0.46], [0.6, 0.46, 0.06], [0.66, 0.74, 0.1], [0.5, 1.28, 0.1], [0, 1.32]]),
    side: poly([[-0.86, 0.46, 0.08], [0.66, 0.46, 0.08], [0.82, 0.82, 0.12], [0.44, 1.32, 0.14], [-0.6, 1.32, 0.14], [-0.92, 0.98, 0.14]]),
  }, 0.06);
  t = groove(t, half(0, 0, 1, -0.32));
  t = plate(t, only(fromSide([[-0.2, 0.62, 0.06], [0.5, 0.62, 0.06], [0.6, 0.84, 0.08], [0.36, 1.12, 0.08], [-0.2, 1.12, 0.06]]), sym(half(-1, 0, 0, -0.3))), 0.05, { c: 0.03 });
  t = tint(t, below(0.56), second);
  t = cut(t, move(box(0.17, 0.26, 1), 0, 0.96, 1.1), { c: 0.03, mat: dark });
  b.armor("drone", t, { mat: accent, name: "gunhouse" });
  b.frame("drone", move(add(
    paint(lathe(poly([[0, 0.1], [0.16, 0.1], [0.15, 1.9, 0.03], [0.22, 1.98, 0.02], [0.22, 2.36, 0.04], [0.09, 2.4], [0.08, 2.0], [0, 2.0]]), "z"), gun),
    paint(move(cyl(0.07, 0.2, 1.3, "z", 0.02), 0, -0.18, 0), steel),
    paint(move(box(0.07, 0.13, 0.05, 0.02), 0, -0.1, 1.24), steel),
    paint(add(...[0.7, 1.05].map((z) => lathe(poly([[0.1, z - 0.05], [0.2, z - 0.05, 0.02], [0.2, z + 0.05, 0.02], [0.1, z + 0.05]]), "z"))), steel),
  ), 0, 0.96, 0.2), { name: "gun" });
  b.frame("drone", add(
    move(add(paint(cyl(0.22, 0, 0.08, "y", 0.02), second), paint(cyl(0.15, 0.06, 0.13, "y", 0.03), second), paint(tube(curve([[-0.1, 0.1, 0], [-0.08, 0.2, 0], [0.08, 0.2, 0], [0.1, 0.1, 0]], 4), 0.022), steel)), 0.2, 1.3, -0.14),
    move(add(paint(box(0.1, 0.12, 0.09, 0.03), gun), paint(move(box(0.07, 0.05, 0.02, 0.01), 0, 0.03, 0.09), eye)), -0.24, 1.4, 0.16),
    paint(sym(tube(curve([[0.56, 1.02, -0.78], [0.72, 1.06, -0.78], [0.72, 1.06, -0.46], [0.56, 1.02, -0.46]], 4), 0.03)), steel),
    move(lay(0.27, 0.075, [0.05, 0.18], { turns: 6 }), 0.72, 0.36, -1.6),
    move(add(paint(box(0.42, 0.09, 0.3, 0.03), main), paint(move(box(0.34, 0.03, 0.22, 0.015), 0, 0.09, 0), second)), -0.66, 0.42, -1.5),
  ), { h: 0.02, name: "fittings" });
}

export function flukeShot(b: Blueprint): void {
  const arc = strip(Array.from({ length: 13 }, (_, i): V2 => {
    const a = mix(-0.2, Math.PI + 0.2, i / 12);
    return [Math.cos(a) * 0.62, 0.34 + Math.sin(a) * 0.62];
  }), (t) => 0.12 * Math.sin(Math.PI * mix(0.14, 0.86, t)) ** 0.7);
  const palm = move(turn(paint(extrude(poly([[0, 0.34], [0.2, 0.06, 0.03], [0.16, -0.18, 0.03], [-0.16, -0.18, 0.03], [-0.2, 0.06, 0.03]]), "x", -0.05, 0.05, 0.015), accent), 0, 0, 0.18), 0.6, 0.28, 0);
  b.frame("fluke", turnZ(add(
    paint(extrude(poly(arc), "z", -0.1, 0.1, 0.025), lead), sym(palm), paint(loft("y", [oct(-1.0, 0.07, 0.07, 0.08, 0.08, 0.02), oct(0.9, 0.12, 0.12, 0.13, 0.13, 0.04)], { c: 0.015, linear: true }), main),
    turned([[0, 0.82], [0.22, 0.82, 0.02], [0.2, 0.98, 0.03], [0.06, 1.16, 0.02], [0, 1.16]], steel), paint(add(move(cyl(0.06, -0.6, 0.6, "z", 0.01), 0, -0.72, 0), ...[-0.6, 0.6].map((z) => move(ball(0.105), 0, -0.72, z))), second),
    turned([[0.05, -0.84], [0.14, -0.84, 0.02], [0.14, -0.6, 0.02], [0.05, -0.6]], trim), paint(move(ring(0.14, 0.042, "x"), 0, -1.1, 0), trim),
  )), { h: 0.03, name: "fluke shot" });
}

export function buoyMine(b: Blueprint): void {
  const horn = add(turned([[0, 1.5], [0.27, 1.5], [0.27, 1.66, 0.02], [0.2, 1.7, 0.01], [0, 1.7]], gun), turned([[0, 1.68], [0.15, 1.68], [0.12, 2.02, 0.05], [0, 2.1, 0.05]], trim));
  const horns = [0, 1, 2, 3, 4, 5].map((i) => {
    const a = (i * Math.PI) / 3, e = i % 2 ? 0.52 : -0.46;
    return aim(horn, [Math.sin(a) * Math.cos(e), Math.sin(e), Math.cos(a) * Math.cos(e)], [0, 0, 0]);
  });
  b.frame("mine", add(
    turned([[0, -1.6, 0, 0.427], [1.594, -0.13], [0, -0.13]], main), turned([[1.594, 0.13, 0, 0.427], [0, 1.6], [0, 0.13]], accent), turned([[1.2, -0.15], [1.61, -0.15], [1.61, 0.15], [1.2, 0.15]], second),
    turned([[1.4, -0.07], [1.76, -0.07, 0.02], [1.76, 0.07, 0.02], [1.4, 0.07]], steel), around(move(hexNut(0.075), 0, 0.075, 1.69), "y", 12), ...horns,
    turned([[0, 1.5], [0.46, 1.5, 0.02], [0.42, 1.68, 0.03], [0.28, 1.74], [0, 1.74]], gun), turned([[0, 1.7], [0.13, 1.7], [0.13, 2.36], [0.27, 2.4, 0.02], [0.27, 2.48], [0, 2.48]], frame), turned([[0, 2.44], [0.21, 2.44], [0.24, 2.62, 0.08], [0.16, 2.84], [0, 2.84]], amber),
    paint(around(tube([[0, 1.62, 0.4], [0, 2.3, 0.36], [0, 2.86, 0.27]], 0.034), "y", 4, Math.PI / 4), steel), turned([[0, 2.8], [0.36, 2.8, 0.02], [0.34, 2.88, 0.02], [0.07, 3.06, 0.02], [0, 3.06]], trim),
    ...[1, -1].map((k) => paint(move(ring(0.17, 0.05, "x"), k * 0.7, 1.5, 0), steel)), turned([[0, -1.78], [0.2, -1.78, 0.02], [0.3, -1.56], [0, -1.5]], gun),
    paint(add(move(turn(link(0.1, 0.12, 0.05), 0, 0, Math.PI / 2), 0, -1.96, 0), move(turn(link(0.1, 0.12, 0.05), 0, Math.PI / 2, Math.PI / 2), 0, -2.3, 0)), steel),
  ), { h: 0.03, name: "buoy mine" });
}
