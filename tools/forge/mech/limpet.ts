import { Blueprint } from "../blueprint.ts";
import { type Form, form, glide, hull, pin, skin } from "../form.ts";
import { spun, tracer } from "../joinery.ts";
import { HARD, KIND, M, aim, hand } from "../kit.ts";
import { type Solid, type Stop, type V2, type V3, add, apart, around, ball, box, curve, cut2, cyl, circle, extrude, fine, lathe, limb, move, paint, patch, poly, pose, rect, ring, sym, tube, turn } from "../sdf.ts";
import { type Dot, TAU, cylm, run, screw, step, turnX, turnZ, turned, unit } from "../turnery.ts";

const { main, second: bone, accent: coral, frame, steel, rubber, eye, heat, trim: khaki, dark, gun, inner: pearl, extra: brass, more: moss, port: scar, iron, white, glass } = M;

export const LIMPET = {
  ...HARD,
  [main]: { color: 0x5d6331, rough: 0.58, metal: 0.05 },
  [bone]: { color: 0xdcd2b6, rough: 0.62, metal: 0, kind: KIND.shell },
  [coral]: { color: 0xe0708c, rough: 0.4, metal: 0 },
  [frame]: { color: 0x33332e, rough: 0.5, metal: 0.55 },
  [steel]: { color: 0xa09c90, rough: 0.32, metal: 0.92 },
  [rubber]: { color: 0x1c1d1a, rough: 0.88, metal: 0 },
  [eye]: { color: 0xe8456f, rough: 0.18, metal: 0, glow: 1 },
  [khaki]: { color: 0x84854c, rough: 0.6, metal: 0.05 },
  [dark]: { color: 0x11120e, rough: 0.8, metal: 0.2 },
  [gun]: { color: 0x43443c, rough: 0.4, metal: 0.65 },
  [pearl]: { color: 0xd3c8c6, rough: 0.24, metal: 0, kind: KIND.nacre },
  [brass]: { color: 0xb9924c, rough: 0.28, metal: 0.98 },
  [moss]: { color: 0x383b20, rough: 0.6, metal: 0.05 },
  [scar]: { color: 0xb296a4, rough: 0.3, metal: 0, kind: KIND.nacre },
  [iron]: { color: 0x4b4d42, rough: 0.62, metal: 0.4, kind: KIND.cast },
  [white]: { color: 0xf3ead8, rough: 0.5, metal: 0 },
  [glass]: { color: 0x10130f, rough: 0.12, metal: 0 },
};

const HINGE: V3 = [0.98, 0.5, 0.4], NECK: V3 = [0.32, 2.42, 0.42];
export default function limpet(): Blueprint {
  const b = new Blueprint("limpet", 14.4, LIMPET);
  b.ease = [1.5, 1.4];
  b.joint("root", null, [0, 0, 0]);
  b.joint("pelvis", "root", [0, 5.75, 0]);
  b.joint("waist", "pelvis", [0, 0.6, 0]);
  b.joint("chest", "waist", [0, 0.75, 0]);
  b.joint("neck", "chest", [0, 2.1, 0.55]);
  b.joint("head", "neck", [0, 0.25, 0.3]);
  b.pair("pauldron", "chest", [1.65, 1.6, 0.1]);
  b.pair("shoulder", "chest", [2.35, 1.25, 0.15]);
  b.pair("elbow", "shoulder", [0.12, -1.95, 0]);
  b.pair("wrist", "elbow", [0, -2, 0.02]);
  b.pair("fingers", "wrist", [-0.061, -0.918, 0]);
  b.pair("tips", "fingers", [0, -0.714, 0]);
  b.pair("hip", "pelvis", [1.25, -0.3, 0]);
  b.pair("knee", "hip", [0.5, -2.1, 0.1]);
  b.pair("cuff", "hip", [0.5, -2.1, 0.1]);
  b.pair("ankle", "knee", [0.34, -2.35, -0.05]);
  b.pair("toe", "ankle", [0, -0.6, 0.9]);
  b.pair("skirtF", "pelvis", [0.7, 0.3, 0.95]);
  b.pair("skirtS", "pelvis", [1.4, 0.25, 0]);
  b.joint("skirtB", "pelvis", [0, 0.3, -0.9]);
  b.joint("shell", "chest", [0, 0.6, -0.8]);
  b.pair("stalk", "head", HINGE);
  b.pair("scope", "stalk", NECK);
  roof(b);
  barnacles(b);
  rigging(b);
  cavity(b);
  hips(b);
  skirts(b);
  torso(b);
  engine(b);
  head(b);
  shoulders(b);
  arms(b);
  guns(b);
  thighs(b);
  shins(b);
  feet(b);
  return b;
}

const vent = (r: number, h: number): Solid => {
  const near = ventOf(r, h, PLATES), mid = ventOf(r, h, BLOCKS);
  return apart(near, mid, mid);
};
const ventOf = (r: number, h: number, u: readonly Stop[]): Solid => patch((a, v) => {
  const p = acornAt(r, h, a, v);
  return [p[0], h - p[1], p[2]];
}, { u, v: [[0], [0.08, 1], [0.5], [1]], ring: true, t: r * 0.13, blind: [0.5, 1.1], ink: (a) => (plated(a) ? bone : moss), worn: (a, v) => (plated(a) && v < 0.08 ? 0.6 : 0), back: gun, edge: bone });
const throat = (r: number): Solid => add(
  paint(lathe(poly([[0, r * 0.5], [r * 0.34, r * 0.42], [r * 0.4, r * 0.2], [r * 0.34, r * 0.16], [r * 0.12, r * 0.3], [0, r * 0.31]]), "y"), heat), turned([[r * 0.36, r * 0.1], [r * 0.44, r * 0.12], [r * 0.46, r * 0.5], [r * 0.36, r * 0.5]], gun),
  fine(paint(around(move(box(r * 0.024, r * 0.09, r * 0.2, r * 0.01), 0, r * 0.14, r * 0.24), "y", 6), steel), 1),
);
const nut = (r: number): Solid => fine(screw(r), 0);
const flange = (r: number, y0: number, y1: number, n: number, mat: number, k = 0.05): Solid => add(
  turned([[0, y0], [r, y0, 0.025], [r, y1, 0.025], [0, y1]], mat), around(move(nut(k), 0, y1, r - k * 1.7), "y", n),
);

interface Husk {
  at(a: number, h: number, out?: number): V3;
  bare(a: number, h: number, out?: number): V3;
  axes(a: number, h: number): { right: V3; up: V3; down: V3 };
  seat(s: Solid, a: number, h: number, out?: number): Solid;
  crest(a: number): number;
  mid(a: number): number;
  dip(a: number): number;
  stops(sub: boolean): Stop[];
}
interface Ribbing {
  ribs: readonly (readonly [at: number, high: number])[];
  wide: number;
  flank: number;
  lift: (h: number) => number;
  sub?: (h: number) => number;
  sag?: (h: number) => number;
  ex?: number;
  ez?: number;
  off?: (h: number) => number;
}

function husk(rows: readonly V2[], o: Ribbing): Husk {
  const run: number[] = [0];
  rows.slice(1).forEach((p, i) => run.push(run[i]! + Math.hypot(p[0] - rows[i]![0], p[1] - rows[i]![1])));
  const ts = run.map((v) => v / run.at(-1)!), r = glide(ts, rows.map((p) => p[0])), y = glide(ts, rows.map((p) => p[1]));
  const list = o.ribs.map(([a, s]) => [((a % TAU) + TAU) % TAU, s] as const).sort((a, b) => a[0] - b[0]);
  const last = list.at(-1)!, turns = [[last[0] - TAU, last[1]] as const, ...list, [list[0]![0] + TAU, list[0]![1]] as const];
  const { wide, flank } = o;
  const step01 = (d: number, w: number, f: number): number => Math.max(0, Math.min(1, 1 - (d - w) / f));
  const slot = (a: number): { l: readonly [number, number]; r: readonly [number, number]; q: number } => {
    const q = ((a % TAU) + TAU) % TAU;
    let k = 0;
    while (k < turns.length - 2 && turns[k + 1]![0] <= q) k++;
    return { l: turns[k]!, r: turns[k + 1]!, q };
  };
  const crest = (a: number): number => {
    const { l, r: right, q } = slot(a);
    return Math.max(step01(q - l[0], wide, flank) * l[1], step01(right[0] - q, wide, flank) * right[1]);
  };
  const mid = (a: number): number => {
    const { l, r: right, q } = slot(a);
    return step01(Math.abs(q - (l[0] + right[0]) / 2), wide * 0.55, flank * 0.8);
  };
  const dip = (a: number): number => {
    const { l, r: right, q } = slot(a), edge = wide + flank, t = (q - l[0] - edge) / (right[0] - l[0] - edge * 2);
    return t <= 0 || t >= 1 ? 0 : Math.sin(t * Math.PI);
  };
  const spot = (a: number, h: number, out: number): V3 => {
    const dr = r(h + 0.004) - r(h - 0.004), dy = y(h + 0.004) - y(h - 0.004), l = Math.hypot(dr, dy) || 1;
    const q = r(h) - (dy / l) * out;
    return [Math.sin(a) * q * (o.ex ?? 1), y(h) + (dr / l) * out, Math.cos(a) * q * (o.ez ?? 1) + (o.off?.(h) ?? 0)];
  };
  const bare = (a: number, h: number, out = 0): V3 => spot(a, h, out);
  const at = (a: number, h: number, out = 0): V3 => spot(a, h, out + crest(a) * o.lift(h) + (o.sub ? mid(a) * o.sub(h) : 0) - (o.sag ? dip(a) * o.sag(h) : 0));
  const axes = (a: number, h: number): { right: V3; up: V3; down: V3 } => {
    const p = bare(a, h - 0.01), q = bare(a, h + 0.01), s = bare(a - 0.02, h), t = bare(a + 0.02, h);
    const down = unit([q[0] - p[0], q[1] - p[1], q[2] - p[2]]), side = unit([t[0] - s[0], t[1] - s[1], t[2] - s[2]]);
    const up = unit([down[1] * side[2] - down[2] * side[1], down[2] * side[0] - down[0] * side[2], down[0] * side[1] - down[1] * side[0]]);
    return { up, down, right: [up[1] * down[2] - up[2] * down[1], up[2] * down[0] - up[0] * down[2], up[0] * down[1] - up[1] * down[0]] };
  };
  const seat = (s: Solid, a: number, h: number, out = 0): Solid => {
    const { right, up, down } = axes(a, h);
    return pose(s, right, up, down, bare(a, h, out));
  };
  const stops = (sub: boolean): Stop[] => {
    const out: Stop[] = [];
    list.forEach(([a], i) => {
      const next = turns[i + 2]![0], edge = wide + flank, from = a + edge, to = next - edge, m = (a + next) / 2, w = wide * 0.55, f = flank * 0.8;
      out.push([a - edge, 2], [a - wide, 3], [a + wide, 3]);
      if (sub) out.push([from, 2], [(from + m - w - f) / 2], [m - w - f, 2], [m - w, 3], [m + w, 3], [m + w + f, 2], [(to + m + w + f) / 2]);
      else out.push([from, 2], ...[0.2, 0.4, 0.6, 0.8].map((t): Stop => [from + (to - from) * t]));
    });
    return [...out, [out[0]![0] + TAU, 2]];
  };
  return { at, bare, axes, seat, crest, mid, dip, stops };
}

interface Course {
  h: readonly [number, number];
  out: readonly [number, number];
  t?: number;
  wave?: number;
  sub?: boolean;
  steps?: readonly number[];
  amp?: number;
  skin?: number;
  rib?: number;
  lip?: number;
  back?: number;
  brim?: number;
  arch?: number;
  blind?: number;
}
const BROW = 0.56;
const brow = (a: number): number => {
  const d = Math.abs(a - Math.round(a / TAU) * TAU) / BROW;
  return d < 1 ? Math.cos((d * Math.PI) / 2) ** 2 : 0;
};
const verge = (f: Husk, o: Course) => (a: number): number => o.h[1] + (o.wave ?? 0) * (f.crest(a) + (o.sub ? f.mid(a) * 0.45 : 0) - f.dip(a) * 0.35) - (o.arch ?? 0) * brow(a);
const course = (f: Husk, o: Course): Solid => {
  const mid = shingle(f, { ...o, steps: [] });
  return apart(shingle(f, o), mid, mid);
};
const shingle = (f: Husk, o: Course): Solid => {
  const end = verge(f, o), cuts = o.steps ?? [], amp = o.amp ?? 0.03, brim = o.brim ?? 0.9;
  const saw = (v: number): number => {
    let from = 0;
    for (const c of cuts) {
      if (v < c - 0.03) return (amp * (v - from)) / (c - 0.03 - from);
      if (v < c + 0.03) return amp * (0.5 - (v - c) / 0.06);
      from = c + 0.03;
    }
    return (amp * (v - from)) / (1 - from);
  };
  const on = (a: number): boolean => f.crest(a) > 0.5 || (!!o.sub && f.mid(a) > 0.5);
  return patch((a, v) => f.at(a, o.h[0] + (end(a) - o.h[0]) * v, o.out[0] + (o.out[1] - o.out[0]) * v + saw(v)), {
    u: f.stops(!!o.sub), v: [[0], [0.2], ...cuts.flatMap((c): Stop[] => [[c - 0.03, 2], [c + 0.03, 2]]), [brim, 1], [1]], ring: true, t: o.t ?? 0.1, flip: true,
    ink: (a, v) => (v > brim ? (o.lip ?? bone) : on(a) ? (o.rib ?? khaki) : (o.skin ?? main)), worn: (a, v) => (v > brim ? 0.5 : on(a) ? 0.45 : 0), back: o.back ?? dark, edge: o.lip ?? bone, blind: [0, o.blind ?? 0.72],
  });
};

const TILT = -0.95;
const SWING: V3 = [0, 2.18, -0.835];
const lay = (s: Solid): Solid => move(turn(s, TILT, 0, 0), ...SWING);
const leant = ([x, y, z]: V3): V3 => [x, y * Math.cos(TILT) - z * Math.sin(TILT), y * Math.sin(TILT) + z * Math.cos(TILT)];
const laid = (p: V3): V3 => step(leant(p), SWING, 1);
const SIDES: readonly V2[] = [[0.45, 0.96], [0.91, 0.86], [1.38, 1.04], [1.86, 0.9], [2.34, 1.04], [2.82, 0.94]];
const ROOF = husk([[0.44, 2.6], [0.95, 2.11], [1.72, 1.32], [2.55, 0.44], [3.32, -0.46], [3.76, -1.01], [3.96, -1.28]], {
  ribs: [[0, 1], ...SIDES, ...SIDES.map(([a, s]): V2 => [-a, s])], wide: 0.05, flank: 0.035, ez: 1.03,
  lift: glide([0, 0.25, 1, 1.1], [0.02, 0.09, 0.2, 0.21]), sub: glide([0, 0.4, 0.7, 1.1], [0, 0, 0.05, 0.11]), sag: glide([0, 0.3, 1, 1.1], [0, 0.03, 0.13, 0.14]), off: glide([0, 0.3, 1, 1.1], [0.55, 0.4, -0.04, -0.06]),
});
const MARGIN: Course = { h: [0.8, 1], out: [0, 0.1], t: 0.12, wave: 0.055, sub: true, steps: [0.5], amp: 0.03, arch: 0.14 };

function roof(b: Blueprint): void {
  b.armor("shell", lay(course(ROOF, { h: [0, 0.23], out: [0, 0.13], wave: 0.014, skin: bone, rib: bone, lip: bone, steps: [0.55] })), { mat: bone, h: 0.022, name: "umbo" });
  b.armor("shell", lay(course(ROOF, { h: [0.18, 0.45], out: [0, 0.13], wave: 0.022, steps: [0.42, 0.74], lip: khaki })), { mat: main, h: 0.022, name: "course 1" });
  b.armor("shell", lay(course(ROOF, { h: [0.4, 0.67], out: [0, 0.13], wave: 0.03, sub: true, steps: [0.42, 0.74], lip: khaki })), { mat: main, h: 0.022, name: "course 2" });
  b.armor("shell", lay(course(ROOF, { h: [0.62, 0.87], out: [0, 0.13], wave: 0.036, sub: true, steps: [0.42, 0.74], lip: khaki })), { mat: main, h: 0.022, name: "course 3" });
  b.armor("shell", lay(course(ROOF, MARGIN)), { mat: main, h: 0.022, name: "margin" });
  const end = verge(ROOF, MARGIN), us = ROOF.stops(true).map((s) => s[0]);
  const seal = (n: number): Solid => tube(walk(us.map((a) => ROOF.at(a, end(a) - 0.012, -0.1)), n), 0.085);
  b.frame("shell", lay(paint(apart(tube(us.map((a) => ROOF.at(a, end(a) - 0.012, -0.1)), 0.085), seal(78), fine(seal(40), 1)), rubber)), { h: 0.02, name: "gasket" });
}

const SEAMS: readonly Stop[] = [[0.04, 2], [0.09, 3], [0.2, 2], [0.3, 2], [0.4, 2], [0.5, 2], [0.6, 2], [0.7, 2], [0.8, 2], [0.91, 3], [0.96, 2]];
const PLATES: readonly Stop[] = [...Array.from({ length: 6 }, (_, k) => SEAMS.map(([t, f]): Stop => [((k + t) / 6) * TAU, f!])).flat(), [(6.04 / 6) * TAU, 2]];
const BLOCKS: readonly Stop[] = [...Array.from({ length: 6 }, (_, k) => ([[0.09, 3], [0.5, 2], [0.91, 3]] as const).map(([t, f]): Stop => [((k + t) / 6) * TAU, f])).flat(), [(6.09 / 6) * TAU, 3]];
const plated = (a: number): boolean => {
  const p = (((a / TAU) * 6) % 1 + 1) % 1;
  return p > 0.09 && p < 0.91;
};
const acornAt = (r: number, h: number, a: number, v: number, out = 0): V3 => {
  const n = 6, p = (((a / TAU) * n) % 1 + 1) % 1, s = Math.abs(p * 2 - 1);
  const face = Math.max(0, Math.min(1, (1 - s - 0.08) / 0.1)), flute = Math.abs(((s * 2.5) % 1) - 0.5) * 2;
  const top = h * (1 + 0.16 * (1 - s) ** 1.2), q = r * (0.46 + 0.54 * v ** 1.3) + out + r * (0.09 * face * (0.55 + 0.45 * v) + 0.035 * flute * face * v);
  return [Math.sin(a) * q, top * (1 - v), Math.cos(a) * q];
};
export function acorn(r: number, h: number, o: { gape?: number; wall?: number; seam?: number; gum?: number; lid?: number; ring?: boolean } = {}): Solid {
  const gape = o.gape ?? 0.25, wall = o.wall ?? bone;
  const wallOf = (u: readonly Stop[], v: readonly Stop[]): Solid => patch((a, t) => acornAt(r, h, a, t, t > 0.36 && t < 0.62 ? r * 0.022 : t >= 0.62 ? r * 0.044 : 0), {
    u, v, ring: true, t: r * 0.13, flip: true, ink: (a) => (plated(a) ? wall : (o.seam ?? moss)), worn: (a, t) => (plated(a) && t < 0.08 ? 0.6 : 0), back: o.gum ?? coral, edge: wall, blind: [0.3, 1.1],
  });
  const near = wallOf(PLATES, [[0], [0.08, 1], [0.352, 2], [0.368, 2], [0.612, 2], [0.628, 2], [1]]), mid = wallOf(BLOCKS, [[0], [0.08], [0.45], [1]]);
  const cone = apart(near, mid, mid);
  const y = h * 0.72, k = r * 0.44;
  const lid = (side: number): Solid => patch((s, v) => {
    const q = s * Math.PI * 0.49, open = gape * r;
    const from: V3 = [s * k * 0.94, y + r * 0.2 * (1 - s * s * 0.7) + open * 0.8 * (1 - s * s), side * (open * (1 - s * s) + 0.004)], to: V3 = [Math.sin(q) * k, y - r * 0.02, side * Math.cos(q) * k];
    return [from[0] + (to[0] - from[0]) * v, from[1] + (to[1] - from[1]) * v + r * 0.05 * Math.sin(v * Math.PI), from[2] + (to[2] - from[2]) * v];
  }, { u: [[-1], [-0.7], [-0.4], [-0.1], [0.14, 3], [0.18, 3], [0.45], [0.72], [1]], v: [[0], [0.3], [0.6], [1]], t: r * 0.07, blind: [0.3, 1.1], flip: side > 0, ink: (s) => (s > 0.14 && s < 0.18 ? moss : (o.lid ?? khaki)), back: o.gum ?? coral, edge: bone });
  return add(cone, lid(1), lid(-1), turned([[0, y - r * 0.12], [k * 1.05, y - r * 0.12], [k * 1.05, y - r * 0.07], [0, y - r * 0.07]], o.gum ?? coral), o.ring === false ? null : turned([[r * 0.9, -r * 0.1], [r * 1.16, -r * 0.1, 0.02], [r * 1.16, r * 0.02, 0.02], [r * 1.02, r * 0.07, 0.02], [r * 0.9, r * 0.07]], iron));
}

const CREW: readonly (readonly [a: number, h: number, r: number, k: number, lean: number])[] = [
  [-2.1, 0.64, 0.58, 1.02, 0.3], [-1.62, 0.76, 0.4, 0.95, 0.9], [-2.5, 0.83, 0.34, 1, 1.4], [-1.95, 0.88, 0.24, 1, 0.2], [-1.66, 0.6, 0.2, 1.1, 2.2],
  [1.14, 0.55, 0.42, 1, 0.5], [1.55, 0.68, 0.26, 1.05, 1.1], [1.2, 0.76, 0.2, 1.1, 0.4],
];
const LAUNCH: readonly [number, number] = [0.68, 0.72];
function barnacles(b: Blueprint): void {
  const one = ([a, h, r, k, spin]: (typeof CREW)[number]): Solid => ROOF.seat(turn(acorn(r, r * k, { gape: 0.16 + (r > 0.4 ? 0.1 : 0) }), 0, spin, 0), a, h, 0.1);
  b.armor("shell", lay(add(...CREW.slice(0, 5).map(one))), { mat: bone, h: 0.02, name: "barnacles R" });
  b.armor("shell", lay(add(...CREW.slice(5).map(one))), { mat: bone, h: 0.02, name: "barnacles L" });
  const [a, h] = LAUNCH;
  b.armor("shell", lay(add(...[a, -a].map((q) => ROOF.seat(acorn(0.44, 0.5, { gape: 0.42, gum: coral, lid: bone }), q, h, 0.12)))), { mat: bone, h: 0.02, name: "launchers" });
  b.armor("shell", lay(move(add(
    acorn(0.66, 0.74, { gape: 0.5, lid: bone }), turned([[0.5, -0.2], [0.8, -0.2, 0.03], [0.8, -0.06, 0.03], [0.5, -0.06]], iron), fine(around(move(nut(0.05), 0, -0.06, 0.74), "y", 12), 1),
  ), 0, 2.66, 0.55)), { mat: bone, h: 0.02, name: "mortar" });
  b.muzzles.top = { bone: "shell", at: laid([0, 3.54, 0.55]) };
  const p = (q: number): V3 => laid(ROOF.bare(q, h, 0.8));
  b.muzzles.packL = { bone: "shell", at: p(a) };
  b.muzzles.packR = { bone: "shell", at: p(-a) };
}

function rigging(b: Blueprint): void {
  const H = 0.66, seat = (s: Solid): Solid => lay(ROOF.seat(s, Math.PI, H, 0.17));
  const { up, down } = ROOF.axes(Math.PI, H), n = leant(up), at = laid(ROOF.bare(Math.PI, H, 0.29));
  b.armor("shell", seat(add(paint(extrude(rect(0.66, 0.5, 0.12), "y", 0, 0.12, 0.03), coral))), { mat: coral, h: 0.02, name: "number plate", marks: [{ key: "num/w/11", at, n, w: 0.86, up: leant([-down[0], -down[1], -down[2]]) }] });
  b.frame("shell", seat(add(
    paint(extrude(rect(0.74, 0.58, 0.14), "y", -0.08, 0.05, 0.03), moss),
    fine(add(...[-0.56, 0.56].flatMap((x) => [-0.4, 0.4].map((z) => move(nut(0.05), x, 0.12, z)))), 1),
    ...[-0.5, 0.5].map((x) => paint(move(turnX(cyl(0.09, -0.16, 0.16, "y", 0.02)), x, 0.04, -0.58), iron)),
  )), { h: 0.02, name: "plate frame" });
  const rung = (a: number, h: number): Solid => ROOF.seat(paint(tube([[-0.22, -0.05, 0], [-0.22, 0.14, 0], [0.22, 0.14, 0], [0.22, -0.05, 0]], 0.028), steel), a, h, 0.02);
  b.frame("shell", lay(fine(add(...[0.3, 0.37, 0.48, 0.55, 0.62, 0.71, 0.78, 0.85, 0.94].map((h) => rung(2.1, h))), 1)), { h: 0.018, name: "ladder" });
  const ribs = [0, ...SIDES.map((s) => s[0]), ...SIDES.map((s) => -s[0])];
  b.frame("shell", lay(fine(add(...ribs.flatMap((a) => [[0.42, 0.2], [0.64, 0.25], [0.845, 0.29]].map(([h, q]) => ROOF.seat(nut(0.045), a, h!, q!)))), 1)), { h: 0.018, name: "rib bolts" });
  const eye2 = add(turned([[0, -0.03], [0.09, -0.03], [0.09, 0.03, 0.012], [0, 0.04]], steel), paint(move(ring(0.075, 0.024, "x"), 0, 0.1, 0), steel));
  b.frame("shell", lay(fine(add(...[0.68, 1.14, 1.62, 2.58, -0.68, -1.14, -2.58].map((a) => ROOF.seat(eye2, a, 0.965, 0.06))), 1)), { h: 0.018, name: "tie-downs" });
}

function cavity(b: Blueprint): void {
  const end = verge(ROOF, MARGIN), gap = 0.55;
  const hollow = (a: number, h: number): number => {
    const d = Math.abs(((a + Math.PI * 3) % TAU) - Math.PI), t = Math.min(1, Math.max(0, (d - gap) / 0.12));
    return h > 0.5 && h < 0.63 ? 0.05 * t : 0;
  };
  const us: Stop[] = ROOF.stops(false).filter((_, i) => i % 2 === 0 || i % 8 < 4), inked = us.map((s): Stop => [s[0], (s[1] ?? 0) & 2]);
  const scarred = (a: number, h: number): boolean => h > 0.5 && h < 0.63 && Math.abs(((a + Math.PI * 3) % TAU) - Math.PI) > gap;
  b.frame("shell", lay(patch((a, v) => {
    const h = 0.12 + (end(a) - 0.03 - 0.12) * v;
    return ROOF.at(a, h, -0.2 - hollow(a, h));
  }, {
    u: [...inked, [gap, 3] as Stop, [TAU - gap, 3] as Stop].sort((p, q) => p[0] - q[0]), v: [[0], [0.2], [0.35], [0.428, 3], [0.436, 2], [0.574, 2], [0.582, 3], [0.7], [0.85, 1], [1]], ring: true,
    ink: (a, v) => (v > 0.85 ? coral : scarred(a, 0.12 + 0.87 * v) ? scar : pearl),
  })), { mat: pearl, h: 0.022, name: "nacre" });
  const web = (a: number): Solid => {
    const line = (a === 0 ? [0.2, 0.3, 0.42, 0.54, 0.66, 0.78] : [0.2, 0.32, 0.46, 0.6, 0.74, 0.9]).map((h): V2 => {
      const p = ROOF.at(a, h, -0.26 - (a === 0 ? 0 : 0.02));
      return [Math.hypot(p[0], p[2]) * (Math.cos(a) * p[2] + Math.sin(a) * p[0] < 0 ? -1 : 1), p[1]];
    });
    const deep = [0.34, 0.42, 0.44, 0.38, 0.28, 0.12];
    const low = line.map(([x, y], i): V2 => [x - deep[i]! * 0.66, y - deep[i]! * 0.75]);
    const holes = [0, 1, 2, 3].map((i) => circle(0.12 - i * 0.014, (line[i]![0] + low[i]![0] + line[i + 1]![0] + low[i + 1]![0]) / 4, (line[i]![1] + low[i]![1] + line[i + 1]![1] + low[i + 1]![1]) / 4));
    return turn(extrude(cut2(poly([...line, ...low.slice().reverse()]), ...holes), "z", -0.05, 0.05, 0.015), 0, a - Math.PI / 2, 0);
  };
  b.frame("shell", lay(paint(add(...[0, 0.91, 2.34, Math.PI, -0.91, -2.34].map(web)), coral)), { h: 0.02, name: "web frames" });
  const hoop = (h: number, r: number): Solid => tube(Array.from({ length: 37 }, (_, i) => ROOF.bare((i / 36) * TAU, h, -0.36)), r);
  b.frame("shell", lay(add(
    paint(hoop(0.43, 0.06), steel), paint(hoop(0.78, 0.07), steel),
    move(add(
      turned([[0, 0.5], [0.3, 0.5, 0.05], [0.37, 0.64, 0.03], [0.37, 0.96, 0.03], [0.5, 1.02, 0.03], [0.5, 1.2, 0.03], [0.34, 1.25], [0.32, 2.3], [0, 2.3]], gun),
      fine(add(...[1.34, 1.48, 1.62, 1.76, 1.9].map((y) => turned([[0.28, y], [0.42, y, 0.015], [0.42, y + 0.07, 0.015], [0.28, y + 0.07]], iron))), 0),
      fine(around(move(nut(0.045), 0, 1.2, 0.43), "y", 8), 1),
    ), 0, 0, 0.5),
    ...[0.6, 1.7, 2.6, -0.6, -1.7, -2.6].map((a) => paint(tube([[Math.sin(a) * 0.44, 1.1, 0.5 + Math.cos(a) * 0.44], ROOF.bare(a, 0.6, -0.12)], 0.05), steel)),
    move(turnX(add(cylm(0.17, -1.6, 1.6, steel), ...[-1, 1].map((s) => turned([[0.1, s * 1.0 - 0.1], [0.24, s * 1.0 - 0.1, 0.02], [0.24, s * 1.0 + 0.1, 0.02], [0.1, s * 1.0 + 0.1]], iron)))), 0, 0.8, 0.5),
  )), { h: 0.022, name: "breech" });
  const beam: V2[] = [[-1.47, -1.86], [-1.12, -2.1], [0.68, 0.72], [0.62, 0.98], [0.36, 0.96]];
  const arm = extrude(cut2(poly(beam.map(([z, y], i): Dot => [z, y, i > 1 ? 0.1 : 0.05]).reverse()), circle(0.13, -0.78, -1.06), circle(0.11, -0.44, -0.52), circle(0.09, -0.12, -0.02)), "x", 1.52, 1.7, 0.035);
  b.frame("shell", lay(sym(paint(arm, moss))), { h: 0.022, name: "swing arms" });
  b.frame("shell", sym(turnX(add(turned([[0, 1.44], [0.36, 1.44, 0.02], [0.38, 1.54, 0.02], [0.38, 1.72, 0.03], [0.26, 1.8, 0.03], [0, 1.8]], iron), turned([[0, 1.78], [0.17, 1.78, 0.01], [0.17, 1.86, 0.03], [0, 1.88]], brass), fine(around(move(nut(0.036), 0, 1.76, 0.3), "y", 8), 1)))), { h: 0.02, name: "swing hubs" });
}

const HIPS = form([{ y: -0.9, w: 0.42, f: 0.6, k: 0.6, e: 0.8 }, { y: -0.4, w: 0.72, f: 0.92, k: 0.84, e: 0.8 }, { y: 0.1, w: 1.0, f: 1.06, k: 0.98, e: 0.82 }, { y: 0.55, w: 1.02, f: 1.0, k: 0.94, e: 0.86 }]);
function hips(b: Blueprint): void {
  b.frame("pelvis", paint(add(
    limb([{ y: -0.8, w: 0.4, f: 0.5, b: -0.5, c: 0.12 }, { y: -0.2, w: 0.66, f: 0.7, b: -0.7, c: 0.16 }, { y: 0.45, w: 0.8, f: 0.74, b: -0.74, c: 0.18 }]), move(cyl(0.38, -1.2, 1.2, "x", 0.03), 0, -0.3, 0),
  ), frame), { name: "core" });
  b.armor("pelvis", paint(hull(HIPS, [-0.9, -0.4, 0.1, 0.55], 0, 22, 0.05), moss), { mat: moss, h: 0.022, name: "saddle" });
  b.armor("pelvis", valves(HIPS, { y: [0.42, 0.06, -0.32, -0.74], half: glide([-0.9, 0.5], [0.34, 0.5]), out: 0.04, high: 0.07, beak: 0.08 }), { mat: main, h: 0.02, name: "fauld valves" });
  b.frame("pelvis", add(paint(hull(HIPS, [0.42, 0.54, 0.66], 0.1, 26, 0.03), rubber), ...[0.47, 0.6].map((y) => paint(hull(HIPS, [y - 0.02, y + 0.02], 0.125, 26, 0.01), khaki))), { h: 0.02, name: "belt" });
  const folds = Array.from({ length: 5 }, (_, i): Dot[] => [[0.78, -0.56 + i * 0.24], [0.93, -0.5 + i * 0.24, 0.04], [0.93, -0.42 + i * 0.24, 0.04], [0.78, -0.36 + i * 0.24]]).flat();
  b.frame("waist", apart(turned([[0, -0.6], [0.78, -0.6], ...folds, [0.78, 0.7], [0, 0.7]], rubber), turned([[0, -0.6], [0.78, -0.6], ...folds, [0.78, 0.7], [0, 0.7]], rubber), turned([[0, -0.6], [0.88, -0.6], [0.88, 0.7], [0, 0.7]], rubber)), { h: 0.02, name: "gaiter" });
}

interface Valves {
  y: readonly number[];
  half: (y: number) => number;
  mid?: number;
  out?: number;
  high?: number;
  t?: number;
  beak?: number;
  keel?: number;
  lap?: number;
  core?: number;
  side?: number;
  lip?: number;
}
const valves = (f: Form, o: Valves): Solid => add(...o.y.slice(0, -1).map((y0, i) => {
  const y1 = o.y[i + 1]!, lap = i ? (o.lap ?? 0.1) : 0, high = o.high ?? 0.08, out = o.out ?? 0, beak = o.beak ?? 0.1, keel = o.keel ?? 0.05, lip = o.lip ?? khaki;
  const at = (u: number, v: number): V3 => {
    const s = Math.abs(u), k = 0.1 + 0.52 * v, w = s < 0.5 ? s * 2 * k : k + (s - 0.5) * 2 * (1 - k);
    const y = y0 + lap + (y1 - y0 - lap) * v - beak * (1 - w) ** 1.3 * v;
    return f.at(y, (o.mid ?? 0) + Math.sign(u) * w * o.half(y), out + high * v + keel * (1 - w) + (s < 0.5 ? 0.022 * Math.min(1, (0.5 - s) / 0.03) : 0));
  };
  const edge: Stop[] = [[-1], [-0.83], [-0.66], [-0.5, 3], [-0.47, 2]];
  return patch(at, {
    u: [...edge, [-0.25], [0, 2], [0.25], ...edge.slice().reverse().map((s): Stop => [-s[0], s[1] ?? 0])], v: [[0], [0.3], [0.62], [0.9, 1], [1]], t: o.t ?? 0.08, flip: true,
    ink: (u, v) => (v > 0.9 ? lip : Math.abs(u) > 0.5 ? (o.side ?? o.core ?? main) : (o.core ?? main)), worn: (_, v) => (v > 0.9 ? 0.5 : 0), back: dark, edge: lip, blind: [0, 0.8],
  });
}));

const walk = (path: readonly V3[], n: number): V3[] => {
  const run = [0];
  path.slice(1).forEach((p, i) => run.push(run[i]! + Math.hypot(p[0] - path[i]![0], p[1] - path[i]![1], p[2] - path[i]![2])));
  const total = run.at(-1)!;
  let k = 0;
  return Array.from({ length: n + 1 }, (_, i): V3 => {
    const t = (total * i) / n;
    while (k < path.length - 2 && run[k + 1]! < t) k++;
    const q = (t - run[k]!) / ((run[k + 1]! - run[k]!) || 1), a = path[k]!, c = path[k + 1]!;
    return [a[0] + (c[0] - a[0]) * q, a[1] + (c[1] - a[1]) * q, a[2] + (c[2] - a[2]) * q];
  });
};
const girdle = (path: readonly V3[], r: number, mat: number = rubber): Solid => paint(tube(walk(path, 56), r), mat);
const brink = (f: Form, half: (y: number) => number, y1: number, y0: number, out: number, o: { mid?: number; room?: number; beak?: number } = {}): V3[] => {
  const m = o.mid ?? 0, room = o.room ?? 0.05, n = 8, side = (s: number): V3[] => Array.from({ length: n + 1 }, (_, i) => {
    const y = y0 + ((y1 - y0) * i) / n;
    return f.at(y, m + s * (half(y) + room), out);
  });
  const cross = (y: number, sag: number): V3[] => Array.from({ length: 7 }, (_, i) => {
    const t = (i + 1) / 4 - 1;
    return f.at(y - sag * (1 - Math.abs(t)), m + t * (half(y) + room), out);
  });
  const right = side(1), left = side(-1), top = cross(y1, 0), low = cross(y0, o.beak ?? 0);
  return [...right, ...top.slice().reverse(), ...left.slice().reverse(), ...low, right[0]!];
};

const TASSET = form([{ y: 0.5, w: 1.12, f: 1.06, k: 1.02, e: 0.9 }, { y: 0.0, w: 1.5, f: 1.34, k: 1.3, e: 0.92 }, { y: -0.7, w: 1.86, f: 1.66, k: 1.66, e: 0.94 }, { y: -1.4, w: 2.1, f: 1.88, k: 1.92, e: 0.95 }]);
function skirts(b: Blueprint): void {
  const place = (at: V3, s: Solid): Solid => move(s, -at[0], -at[1], -at[2]);
  const make = (at: V3, mid: number, half: (y: number) => number, ys: readonly number[]): { plate: Solid; edge: Solid } => ({
    plate: place(at, add(valves(TASSET, { y: ys, half, mid, out: 0.03, high: 0.09, beak: 0.12, keel: 0.07 }), paint(skin(TASSET, { y: [ys.at(-1)! - 0.05, (ys[0]! + ys.at(-1)!) / 2, ys[0]!], from: (y) => mid - half(y), to: (y) => mid + half(y), out: -0.02, t: 0.07, n: 6 }), moss))),
    edge: place(at, girdle(brink(TASSET, half, ys[0]!, ys.at(-1)!, 0.03, { mid, beak: 0.13 }), 0.075, moss)),
  });
  const F = make([0.7, 0.3, 0.95], 0.46, glide([-1.4, 0.4], [0.27, 0.32]), [0.34, -0.06, -0.48, -0.92]);
  const S = make([1.4, 0.25, 0], Math.PI / 2, glide([-1.4, 0.4], [0.5, 0.56]), [0.34, 0.0, -0.38, -0.78, -1.18]);
  const B = make([0, 0.3, -0.9], Math.PI, glide([-1.4, 0.4], [0.56, 0.62]), [0.34, -0.02, -0.42, -0.84, -1.26]);
  b.armor("skirtF", F.plate, { mat: main, h: 0.02, name: "front chiton" });
  b.frame("skirtF", F.edge, { h: 0.02, name: "front girdle" });
  b.armor("skirtS", S.plate, { mat: main, h: 0.02, name: "side chiton" });
  b.frame("skirtS", S.edge, { h: 0.02, name: "side girdle" });
  b.armor("skirtB", B.plate, { mat: main, h: 0.02, name: "tail chiton" });
  b.frame("skirtB", B.edge, { h: 0.02, name: "tail girdle" });
}

const CHEST = form([
  { y: -0.4, w: 0.98, f: 1.0, k: 0.9, e: 0.9 }, { y: 0.15, w: 1.26, f: 1.34, k: 1.06, e: 0.88 }, { y: 0.85, w: 1.5, f: 1.56, k: 1.16, e: 0.86 }, { y: 1.5, w: 1.5, f: 1.44, k: 1.12, e: 0.86 }, { y: 1.98, w: 1.2, f: 1.14, k: 0.96, e: 0.9 }, { y: 2.3, w: 0.86, f: 0.96, k: 0.7, e: 0.94 },
]);
const SHOULDER = [0, 1, 2].flatMap((i): Dot[] => [[0.58, 1.56 + i * 0.2], [0.72 - i * 0.03, 1.61 + i * 0.2, 0.04], [0.72 - i * 0.03, 1.69 + i * 0.2, 0.04], [0.58, 1.74 + i * 0.2]]);
function torso(b: Blueprint): void {
  b.armor("chest", paint(hull(CHEST, [-0.4, 0.15, 0.85, 1.5, 1.98, 2.3], -0.12, 24), moss), { mat: moss, h: 0.026, name: "hull" });
  const half = glide([-0.4, 0.4, 1.1, 1.9, 2.2], [0.86, 0.92, 0.94, 0.86, 0.76]);
  b.armor("chest", valves(CHEST, { y: [2.12, 1.64, 1.14, 0.64, 0.2, -0.2], half, out: 0.0, high: 0.1, beak: 0.15, keel: 0.08, t: 0.09, core: bone, lip: bone }), { mat: bone, h: 0.02, name: "breast valves" });
  b.frame("chest", girdle(brink(CHEST, half, 2.12, -0.22, 0.0, { beak: 0.14, room: 0.07 }), 0.1), { h: 0.02, name: "breast girdle" });
  b.frame("chest", fine(add(...[1.88, 1.38, 0.88, 0.42, 0.02].flatMap((y) => [-1, 1].flatMap((q) => [0.87, 0.62].map((t) => pin(CHEST, nut(0.045), y - (1 - t) * 0.12, q * t * half(y), 0.08 + (1 - t) * 0.05))))), 1), { h: 0.016, name: "breast rivets" });
  const tag: V2 = [0.84, 0.4], port: V2 = [0.86, -0.46];
  b.armor("chest", pin(CHEST, add(paint(extrude(rect(0.36, 0.13, 0.03), "y", -0.05, 0.045, 0.012), moss), fine(add(...[-1, 1].flatMap((x) => [-1, 1].map((z) => move(nut(0.02), x * 0.32, 0.045, z * 0.095)))), 0)), ...tag, 0.12), { mat: moss, h: 0.012, name: "name plate", marks: [{ key: "text/w/LIMPET", at: CHEST.at(tag[0], tag[1], 0.165), n: CHEST.n(...tag), w: 0.54 }] });
  b.frame("chest", pin(CHEST, add(
    turned([[0, -0.08], [0.27, -0.08], [0.27, 0.03, 0.02], [0.22, 0.05, 0.015], [0.2, 0.05], [0.2, 0.02], [0.17, 0.02], [0.15, 0.07, 0.03], [0, 0.08]], khaki), paint(move(box(0.03, 0.02, 0.15, 0.012), 0, 0.105, 0), steel), turned([[0, 0.06], [0.05, 0.06], [0.05, 0.14, 0.02], [0, 0.145]], steel),
    fine(around(move(nut(0.022), 0, 0.045, 0.236), "y", 8), 0),
  ), ...port, 0.13), { h: 0.014, name: "filler cap" });
  const side = { y: [-0.3, 0.2, 0.85, 1.5, 1.8], from: 1.14, to: 2.2, n: 9 };
  b.armor("chest", sym(paint(skin(CHEST, { ...side, out: 0.02, t: 0.12, c: 0.03 }), main)), { mat: main, h: 0.022, name: "flank" });
  b.frame("chest", sym(fine(add(...[0.0, 0.5, 1.0, 1.5].flatMap((y) => [1.24, 2.1].map((a) => pin(CHEST, nut(0.045), y, a, 0.02)))), 1)), { h: 0.018, name: "flank bolts" });
  b.armor("chest", paint(skin(CHEST, { y: [-0.3, 0.2, 0.85, 1.5, 1.98, 2.2], from: 2.3, to: TAU - 2.3, out: 0.02, t: 0.12, n: 14, c: 0.03 }), main), { mat: main, h: 0.022, name: "back plate" });
  const neck = form([{ y: 1.92, w: 1.16, f: 1.12, k: 0.86, z: 0.1 }, { y: 2.2, w: 1.02, f: 1.0, k: 0.8, z: 0.3 }, { y: 2.5, w: 1.16, f: 1.14, k: 0.9, z: 0.42 }]);
  const collar = { y: [1.92, 2.2, 2.5], from: 0.5, to: TAU - 0.5, n: 24 };
  b.armor("chest", add(paint(skin(neck, { ...collar, t: 0.08, show: "out" }), main), paint(skin(neck, { ...collar, out: -0.08, t: 0.05, show: "in" }), coral), paint(tube(Array.from({ length: 33 }, (_, i) => neck.at(2.5, 0.5 + ((TAU - 1) * i) / 32, -0.04)), 0.07), bone)), { mat: main, h: 0.022, name: "gorget" });
  b.frame("neck", paint(add(cyl(0.46, -0.6, 0.4, "y"), fine(add(...[-0.36, -0.14, 0.08, 0.3].map((h) => move(ring(0.48, 0.07, "y"), 0, h, 0))), 1)), rubber), { h: 0.02, name: "neck" });
  b.frame("chest", sym(move(turnX(add(
    cylm(0.5, 0.9, 2.3, frame), turned([[0, 1.0], [0.98, 1.0, 0.04], [0.98, 1.44, 0.06], [0.86, 1.56, 0.04], [0, 1.56]], moss), fine(around(move(nut(0.055), 0, 1.56, 0.78), "y", 10), 1),
    apart(turned([[0.4, 1.54], ...SHOULDER, [0.4, 2.16]], rubber), turned([[0.4, 1.54], [0.68, 1.54], [0.6, 2.16], [0.4, 2.16]], rubber)),
  )), 0, 1.25, 0.15)), { h: 0.02, name: "trunnions" });
}

function engine(b: Blueprint): void {
  b.armor("chest", add(
    paint(move(extrude(poly([[-1.06, 0.1, 0.12], [1.06, 0.1, 0.12], [1.12, 1.3, 0.18], [0.7, 1.86, 0.16], [-0.7, 1.86, 0.16], [-1.12, 1.3, 0.18]]), "z", -1.62, -0.9, 0.09), 0, 0, 0), iron),
    fine(paint(add(...[-0.62, -0.31, 0, 0.31, 0.62].map((x) => move(box(0.05, 0.56, 0.07, 0.02), x, 0.84, -1.64))), iron), 1),
  ), { mat: iron, h: 0.022, name: "pump block" });
  b.armor("chest", sym(move(turnX(add(turned([[0, 0.8], [0.52, 0.8], [0.52, 1.26, 0.03], [0.42, 1.36, 0.03], [0.42, 1.46, 0.02], [0, 1.46]], moss), fine(around(move(nut(0.04), 0, 1.3, 0.47), "y", 8), 1))), 0, 0.6, -0.8)), { mat: moss, h: 0.02, name: "hinge bosses" });
  const out = unit([0, -0.88, -0.48]), up: V3 = [0, -out[1], -out[2]], mouth: V3 = [0.7, -0.72, -1.94];
  const put = (s: Solid): Solid => sym(pose(s, [1, 0, 0], up, [0, -up[2], up[1]], mouth));
  b.armor("chest", put(add(vent(0.66, 0.86), turned([[0, 0.84], [0.78, 0.84, 0.03], [0.78, 1.0, 0.03], [0.5, 1.16], [0, 1.16]], iron))), { mat: bone, h: 0.02, name: "jet barnacles" });
  b.frame("chest", put(add(throat(0.66), fine(around(move(turn(nut(0.05), Math.PI, 0, 0), 0, 0.84, 0.71), "y", 10), 1), paint(tube([[0, 1.1, 0], [0, 1.4, -0.08], [0, 1.66, -0.3]], 0.3), frame))), { h: 0.018, name: "jet cores" });
  b.nozzle("chest", mouth, out, 0.4, "back");
  b.nozzle("chest", [-mouth[0], mouth[1], mouth[2]], out, 0.4, "back");
  b.frame("chest", add(
    sym(paint(tube(curve([[0.96, 1.4, -1.3], [1.36, 1.7, -1.56], [1.5, 1.3, -1.5], [1.42, 0.6, -1.2], [1.1, 0.0, -0.9]], 4), 0.1), rubber)), sym(paint(tube(curve([[0.3, 1.8, -1.4], [0.36, 2.2, -1.6], [0.3, 2.36, -1.96], [0.22, 2.2, -2.2]], 4), 0.08), rubber)),
    move(turnZ(turn(add(flange(0.34, 0, 0.1, 8, moss, 0.04), turned([[0, 0.08], [0.2, 0.08], [0.2, 0.2, 0.03], [0, 0.22]], brass)), Math.PI, 0, 0)), 0, 0.5, -1.62),
  ), { h: 0.02, name: "pump lines" });
}

const CAP = husk([[0.12, 1.0], [0.34, 0.9], [0.66, 0.62], [0.96, 0.22], [1.08, 0.0]], {
  ribs: [0, 0.62, 1.24, 1.86, 2.5].flatMap((a): V2[] => (a ? [[a, 1], [-a, 1]] : [[a, 1.2]])), wide: 0.085, flank: 0.06, ez: 1.06, lift: glide([0, 0.3, 1], [0.01, 0.05, 0.09]), sag: glide([0, 1], [0, 0.07]), off: glide([0, 1], [0.12, 0]),
});
const FACE = form([{ y: -0.52, w: 0.5, f: 0.66, k: 0.4, e: 0.92 }, { y: -0.2, w: 0.72, f: 0.92, k: 0.56, e: 0.9 }, { y: 0.2, w: 0.82, f: 0.98, k: 0.66, e: 0.9 }, { y: 0.62, w: 0.78, f: 0.84, k: 0.66, e: 0.92 }]);
function head(b: Blueprint): void {
  b.frame("head", paint(hull(FACE, [-0.52, -0.2, 0.2, 0.62], -0.1, 20), dark), { h: 0.02, name: "skull" });
  const sit = (s: Solid): Solid => move(turn(s, 0.1, 0, 0), 0, 0.34, -0.02);
  b.armor("head", sit(add(
    course(CAP, { h: [0, 0.42], out: [0, 0.07], t: 0.07, wave: 0.03, skin: bone, rib: bone, amp: 0.016, steps: [0.6] }), course(CAP, { h: [0.34, 1], out: [0, 0.07], t: 0.08, wave: 0.06, amp: 0.02, steps: [0.4, 0.72], lip: khaki, back: coral }), turned([[0, 0.86], [0.2, 0.9, 0.02], [0.2, 1.04, 0.03], [0.1, 1.1, 0.03], [0, 1.1]], iron),
  )), { mat: main, h: 0.018, name: "cap" });
  b.armor("head", add(
    paint(skin(FACE, { y: [-0.56, -0.4, -0.12], from: -1.7, to: 1.7, out: 0.06, t: 0.12, n: 18, c: 0.03 }), main), paint(skin(FACE, { y: [-0.14, -0.08, -0.02], from: -1.62, to: 1.62, out: 0.13, t: 0.18, n: 18, c: 0.02 }), khaki), paint(skin(FACE, { y: [0.36, 0.42, 0.48], from: -1.62, to: 1.62, out: 0.12, t: 0.16, n: 18, c: 0.02 }), khaki),
  ), { mat: main, h: 0.018, name: "cupola" });
  const block = add(
    paint(extrude(cut2(rect(0.17, 0.165, 0.04), rect(0.115, 0.1, 0.02)), "y", -0.12, 0.1, 0.018), moss), paint(extrude(rect(0.12, 0.105, 0.02), "y", -0.1, 0.035, 0.01), glass), fine(paint(move(box(0.17, 0.022, 0.03, 0.01), 0, 0.11, -0.17), moss), 1),
  );
  b.frame("head", add(...[-3, -2, -1, 0, 1, 2, 3].map((i) => pin(FACE, block, 0.17, i * 0.44, 0.03))), { h: 0.016, name: "vision blocks" });
  b.frame("head", fine(add(...Array.from({ length: 9 }, (_, i) => pin(FACE, nut(0.036), -0.34, -1.48 + i * 0.37, 0.06))), 1), { h: 0.014, name: "cupola bolts" });
  b.frame("head", add(
    sym(move(turnX(add(cylm(0.27, -0.4, 0.0, iron), turned([[0, -0.3], [0.33, -0.3, 0.02], [0.33, -0.18, 0.02], [0, -0.18]], moss), fine(around(move(nut(0.03), 0, -0.18, 0.28), "y", 7), 1))), ...HINGE)),
    move(turnZ(add(turned([[0, -0.08], [0.1, -0.08], [0.1, 0.12, 0.02], [0, 0.12]], steel), fine(paint(add(ring(0.17, 0.026, "y"), box(0.16, 0.018, 0.02), box(0.02, 0.018, 0.16)), coral), 1))), 0, 1.2, 0.86),
  ), { h: 0.016, name: "scope gear" });
  const chin = (s: Solid): Solid => move(turnZ(s), 0, -0.35, 0);
  b.armor("head", chin(add(
    turned([[0, 0.8], [0.34, 0.8], [0.34, 1.04, 0.03], [0.29, 1.12, 0.03], [0.24, 1.12], [0.22, 1.2, 0.05], [0, 1.24]], moss), turned([[0, 1.18], [0.15, 1.18], [0.15, 1.3], [0.19, 1.33, 0.015], [0.19, 1.74, 0.015], [0.15, 1.78], [0.15, 1.88], [0, 1.88]], gun),
  )), { mat: gun, h: 0.016, name: "radula gun" });
  b.frame("head", chin(add(
    turned([[0.09, 1.84], [0.18, 1.84, 0.015], [0.2, 1.98, 0.015], [0.16, 2.02, 0.01], [0.09, 2.02]], steel), turned([[0, 1.82], [0.1, 1.82], [0.1, 1.92], [0, 1.92]], dark), fine(around(move(nut(0.034), 0, 1.09, 0.265), "y", 8), 1),
    fine(paint(add(...[1.4, 1.5, 1.6, 1.7].map((y, i) => around(move(extrude(poly([[-0.032, -0.03], [0.032, -0.03], [0, 0.052]]), "z", 0.17, 0.225, 0), 0, y - 0.01, 0), "y", 12, (i % 2) / 2))), steel), 1),
  )), { h: 0.014, name: "radula teeth" });
  b.muzzles.mouth = { bone: "head", at: [0, -0.35, 2.06] };

  const d = unit(NECK), l = Math.hypot(...NECK), stalk = (s: Solid): Solid => aim(s, d, [0, 0, 0], [0, 0, 1]);
  b.armor("stalk", stalk(add(
    turned([[0, -0.2], [0.17, -0.18, 0.05], [0.24, -0.02, 0.05], [0.24, 0.08, 0.04], [0.17, 0.2, 0.03], [0.205, 0.34, 0.05], [0.19, l * 0.44], [0, l * 0.44]], main), turned([[0, l * 0.42], [0.245, l * 0.42, 0.02], [0.245, l * 0.42 + 0.16, 0.02], [0, l * 0.42 + 0.16]], khaki),
    turned([[0, l * 0.45], [0.15, l * 0.45], [0.13, l - 0.2], [0, l - 0.2]], bone), turned([[0, l * 0.68], [0.18, l * 0.68, 0.02], [0.18, l * 0.68 + 0.1, 0.02], [0, l * 0.68 + 0.1]], khaki),
  )), { mat: main, h: 0.018, name: "periscope stalk" });
  b.frame("stalk", add(
    turnX(add(cylm(0.12, -0.24, 0.27, brass), cylm(0.075, 0.25, 0.31, iron))), stalk(fine(add(...[0.46, 0.76].map((y) => turned([[0, y], [0.225, y, 0.012], [0.225, y + 0.05, 0.012], [0, y + 0.05]], steel))), 1)),
    paint(tube(curve([[-0.16, 0.12, -0.16], [-0.16, 0.6, -0.3], [-0.02, 1.0, -0.22], [0.06, 1.3, 0.0]], 4), 0.042), rubber),
  ), { h: 0.018, name: "stalk fittings" });
  b.armor("scope", add(
    paint(extrude(poly([[-0.34, -0.4, 0.07], [0.3, -0.4, 0.07], [0.34, 0.14, 0.11], [0.12, 0.48, 0.12], [-0.22, 0.48, 0.14], [-0.38, 0.12, 0.09]]), "x", -0.29, 0.29, 0.08), main),
    turnZ(turned([[0.26, 0.2], [0.34, 0.2], [0.34, 0.56, 0.015], [0.4, 0.61, 0.02], [0.4, 0.71, 0.02], [0.32, 0.71], [0.29, 0.44], [0.26, 0.44]], bone)),
  ), { mat: main, h: 0.018, name: "periscope head" });
  b.frame("scope", add(
    turnZ(add(turned([[0, 0.34], [0.3, 0.34], [0.3, 0.42], [0.18, 0.51, 0.04], [0, 0.54]], glass), apart(turned([[0.09, 0.5], [0.21, 0.45], [0.225, 0.49, 0.01], [0.12, 0.555, 0.012], [0.09, 0.55]], eye), turned([[0.09, 0.5], [0.21, 0.45], [0.225, 0.49, 0.01], [0.12, 0.555, 0.012], [0.09, 0.55]], eye), turned([[0, 0.4], [0.25, 0.4], [0.22, 0.56], [0, 0.56]], eye)))), fine(turnZ(around(move(nut(0.03), 0, 0.24, 0.41), "y", 8)), 0),
    turnX(turned([[0, 0.26], [0.15, 0.26, 0.02], [0.15, 0.37, 0.02], [0, 0.39]], brass)), fine(paint(tube(curve([[0.28, 0.34, 0.58], [0.42, 0.1, 0.66], [0.4, -0.2, 0.5], [0.31, -0.3, 0.22]], 4), 0.024), steel), 1),
    fine(move(box(0.1, 0.03, 0.16, 0.015), 0, 0.5, -0.05), 1),
  ), { h: 0.016, name: "periscope lens" });
}

const PAULDRON = husk([[0.16, 1.12], [0.42, 1.0], [0.8, 0.66], [1.12, 0.22], [1.32, -0.14], [1.4, -0.34]], {
  ribs: Array.from({ length: 11 }, (_, i): V2 => [(i / 11) * TAU, 1 - (i % 2) * 0.2]), wide: 0.075, flank: 0.05, ex: 1.0, ez: 1.02, lift: glide([0, 0.3, 1], [0.01, 0.06, 0.13]), sag: glide([0, 1], [0, 0.09]), off: glide([0, 1], [0, 0]),
});
function shoulders(b: Blueprint): void {
  const n = unit([0.86, 0.52, 0.02]), J: V3 = [0.7, -0.35, 0.05];
  const up: V3 = unit([-n[1], n[0], 0]);
  const put = (s: Solid): Solid => pose(s, up, n, [up[1] * n[2] - up[2] * n[1], up[2] * n[0] - up[0] * n[2], up[0] * n[1] - up[1] * n[0]], step(J, n, 0.2));
  b.armor("pauldron", put(add(
    course(PAULDRON, { h: [0, 0.4], out: [0, 0.09], t: 0.08, wave: 0.03, skin: moss, lip: khaki, steps: [0.6], amp: 0.02 }), course(PAULDRON, { h: [0.33, 0.74], out: [0, 0.09], t: 0.08, wave: 0.04, steps: [0.5], amp: 0.026, lip: khaki }), course(PAULDRON, { h: [0.67, 1], out: [0, 0.08], t: 0.1, wave: 0.07, steps: [0.5], amp: 0.026, back: coral, blind: 0 }),
    turned([[0, 0.98], [0.42, 0.98, 0.02], [0.42, 1.1, 0.03], [0.3, 1.16, 0.03], [0.24, 1.16], [0.24, 1.1], [0, 1.1]], iron), fine(around(move(nut(0.045), 0, 1.13, 0.33), "y", 6), 1),
  )), { mat: main, h: 0.02, name: "limpet pauldron" });
  b.frame("pauldron", put(add(
    fine(paint(tube(PAULDRON.stops(false).map((s) => PAULDRON.at(s[0], 1.0 + 0.07 * (PAULDRON.crest(s[0]) - PAULDRON.dip(s[0]) * 0.35), -0.05)), 0.06), rubber), 0), turned([[0, -0.1], [0.5, -0.1], [0.5, 0.3], [0, 0.3]], frame),
  )), { h: 0.02, name: "pauldron gasket" });
}

const SLEEVE = form([{ y: -1.62, w: 0.6, f: 0.62, k: 0.6, x: 0.1, e: 0.92 }, { y: -1.0, w: 0.66, f: 0.7, k: 0.66, x: 0.08, e: 0.9 }, { y: -0.3, w: 0.56, f: 0.6, k: 0.58, x: 0.03, e: 0.94 }]);
const FORE = form([{ y: -1.86, w: 0.58, f: 0.64, k: 0.6, x: 0.02, e: 0.92 }, { y: -1.5, w: 0.68, f: 0.76, k: 0.7, x: 0.03, e: 0.9 }, { y: -0.9, w: 0.74, f: 0.84, k: 0.78, x: 0.04, e: 0.88 }, { y: -0.2, w: 0.6, f: 0.7, k: 0.6, x: 0.03, e: 0.92 }]);
function arms(b: Blueprint): void {
  b.frame("shoulder", add(paint(ball(0.56), rubber), paint(limb([{ y: -1.95, w: 0.32, f: 0.34, b: -0.34, c: 0.11, x: 0.12 }, { y: -0.2, w: 0.4, f: 0.42, b: -0.42, c: 0.13 }]), frame)), { name: "bone" });
  const folds = Array.from({ length: 4 }, (_, i): Dot[] => [[0.5, -0.98 + i * 0.2], [0.62, -0.93 + i * 0.2, 0.04], [0.62, -0.86 + i * 0.2, 0.04], [0.5, -0.8 + i * 0.2]]).flat();
  b.armor("shoulder", add(
    move(apart(turned([[0, -1.0], ...folds, [0, -0.18]], rubber), turned([[0, -1.0], ...folds, [0, -0.18]], rubber), turned([[0, -1.0], [0.58, -1.0], [0.58, -0.18], [0, -0.18]], rubber)), 0.05, 0, 0), paint(hull(SLEEVE, [-1.62, -1.3, -0.96], 0, 22, 0.05), main), paint(hull(SLEEVE, [-1.08, -1.0, -0.92], 0.05, 24, 0.02), bone),
  ), { mat: main, h: 0.022, name: "upper sleeve" });
  b.frame("elbow", add(
    turnX(add(cylm(0.46, -0.6, 0.6, frame), cylm(0.4, 0.58, 0.7, iron), cylm(0.2, 0.68, 0.78, brass))), turnX(turn(add(cylm(0.4, 0.58, 0.7, iron), cylm(0.2, 0.68, 0.78, brass)), Math.PI, 0, 0)), paint(limb([{ y: -1.95, w: 0.32, f: 0.34, b: -0.34, c: 0.1 }, { y: 0.1, w: 0.32, f: 0.36, b: -0.36, c: 0.1 }]), frame),
  ), { h: 0.02, name: "bone" });
  b.armor("elbow", add(
    paint(hull(FORE, [-0.98, -0.6, -0.2], 0, 26, 0.05), main), paint(hull(FORE, [-1.86, -1.5, -1.06], 0.015, 26, 0.05), main), paint(hull(FORE, [-1.1, -1.02, -0.94], -0.045, 24), dark),
    paint(hull(FORE, [-1.9, -1.8, -1.7], 0.075, 26, 0.025), bone), paint(hull(FORE, [-0.34, -0.27, -0.2], 0.05, 26, 0.02), khaki),
  ), { mat: main, h: 0.022, name: "forearm" });
  b.armor("elbow", valves(FORE, { y: [-0.36, -0.62, -0.94], half: glide([-1.7, -0.3], [0.62, 0.62]), out: 0.03, high: 0.07, beak: 0.08, keel: 0.05, t: 0.07 }), { mat: main, h: 0.02, name: "forearm valves" });
  const latch = add(paint(extrude(rect(0.07, 0.19, 0.03), "y", -0.03, 0.05, 0.014), iron), paint(move(box(0.036, 0.03, 0.12, 0.012), 0, 0.07, -0.03), steel), fine(add(move(nut(0.024), 0, 0.05, 0.14), move(nut(0.024), 0, 0.05, -0.15)), 0));
  b.frame("elbow", add(...[0.62, 2.2, 3.4, 4.1, 5.5].map((a) => pin(FORE, latch, -1.02, a, 0.03)), ...[0.3, 5.98].map((a) => pin(FORE, fine(nut(0.04), 1), -1.62, a, 0.02))), { h: 0.016, name: "forearm latches" });
  hand(b, { k: 1.02, mat: frame, back: main, knuckle: bone });
}

const spiral = (r: number, turns = 4, n = 16, k = 0.62, rise = 0.92): V3[] => Array.from({ length: turns * n + 1 }, (_, i): V3 => {
  const t = (i / n) * TAU, s = k ** (i / n);
  return [Math.cos(t) * r * 0.58 * s, r * 1.9 * rise * (1 - s), Math.sin(t) * r * 0.58 * s];
});
const claw = (r0: number, l: number, w: number, flare: number, t = 0.06): Solid => {
  const mid = husked(r0, l, w, flare, t, [[-1], [0, 2], [1]], [[0], [0.36], [0.75], [1]]);
  return apart(husked(r0, l, w, flare, t, [[-1], [-0.6], [-0.2], [0, 2], [0.2], [0.6], [1]], [[0], [0.2], [0.33, 3], [0.36, 3], [0.55], [0.75], [0.9], [1]]), mid, mid);
};
const husked = (r0: number, l: number, w: number, flare: number, t: number, us: readonly Stop[], vs: readonly Stop[]): Solid => patch((u, v) => {
  const wide = w * (1 - v ** 2.2) ** 0.8 + 0.01, r = r0 + flare * Math.sin(v * 1.9) + 0.05 * (1 - Math.abs(u)), a = (u * wide) / r0;
  return [Math.sin(a) * r, -v * l, Math.cos(a) * r];
}, { u: us, v: vs, t, flip: true, ink: (_, v) => (v > 0.33 && v < 0.36 ? moss : bone), back: coral, edge: bone });
function guns(b: Blueprint): void {
  const put = (s: Solid): Solid => move(s, 1.2, 0, 0.1);
  b.armor("elbow", put(add(
    paint(extrude(poly([[-0.34, 0.24, 0.1], [0.36, 0.24, 0.1], [0.42, -0.5, 0.08], [0.34, -0.98, 0.08], [-0.32, -0.98, 0.08], [-0.42, -0.4, 0.08]]), "x", -0.32, 0.3, 0.08), gun),
    turned([[0, -0.94], [0.3, -0.94, 0.02], [0.32, -1.04, 0.03], [0.27, -1.1], [0.27, -1.84], [0, -1.84]], gun),
    ...[0, 1, 2, 3].map((i) => turned([[0.24, -1.2 - i * 0.14], [0.33, -1.2 - i * 0.14, 0.015], [0.33, -1.27 - i * 0.14, 0.015], [0.24, -1.27 - i * 0.14]], gun)),
  )), { mat: gun, h: 0.02, name: "twin gun" });
  b.armor("elbow", put(move(add(
    around(claw(0.3, 0.72, 0.26, 0.09), "y", 4), around(turn(move(claw(0.35, 0.5, 0.2, 0.08), 0, 0.12, 0), 0, 0, 0), "y", 4, 0.5), turned([[0.24, 0.16], [0.42, 0.16, 0.03], [0.44, 0.06, 0.03], [0.4, -0.04, 0.03], [0.24, -0.04]], coral),
  ), 0, -1.66, 0)), { mat: bone, h: 0.018, name: "goose barnacle" });
  b.frame("elbow", put(add(
    turned([[0.13, -1.8], [0.22, -1.8], [0.22, -2.3, 0.02], [0.17, -2.36, 0.02], [0.13, -2.36]], steel), turned([[0, -1.8], [0.14, -1.8], [0.14, -2.2], [0, -2.2]], dark),
    paint(add(move(box(0.06, 0.34, 0.12, 0.02), -0.42, -0.2, 0), move(box(0.06, 0.2, 0.12, 0.02), -0.42, -0.72, 0)), iron), fine(add(...[[0.2, 0.05], [0.2, -0.7], [-0.2, 0.05], [-0.2, -0.7]].map(([z, y]) => move(turnX(nut(0.05)), 0.3, y!, z!))), 1),
    paint(tube([[0, 0.2, -0.1], [0, 0.46, -0.16], [-0.3, 0.6, -0.2], [-0.7, 0.5, -0.12]], 0.07), rubber),
  )), { h: 0.018, name: "gun barrel" });
  const drum = (s: Solid): Solid => put(move(turn(s, -Math.PI / 2 + 0.25, 0, 0), 0.02, -0.34, -0.42));
  b.armor("elbow", drum(add(paint(apart(tube(spiral(0.44), 0.255, { taper: 0.03 }), tube(spiral(0.44, 3, 8), 0.255, { taper: 0.05 }), tube(spiral(0.44, 2, 6), 0.27, { taper: 0.1 })), bone), turned([[0, -0.2], [0.4, -0.2, 0.03], [0.44, -0.1, 0.03], [0.44, 0.0], [0, 0.0]], coral))), { mat: bone, h: 0.018, name: "top shell drum" });
  b.muzzles.palm = { bone: "elbowL", at: [1.2, -2.42, 0.1] };
  b.muzzles.gunL = { bone: "elbowL", at: [1.2, -2.42, 0.1] };
  b.muzzles.gunR = { bone: "elbowR", at: [-1.2, -2.42, 0.1] };
}

const THIGH = form([{ y: -1.84, w: 0.62, f: 0.72, k: 0.4, x: 0.42, z: 0.09, e: 0.9 }, { y: -1.2, w: 0.74, f: 0.88, k: 0.68, x: 0.26, z: 0.06, e: 0.88 }, { y: -0.5, w: 0.72, f: 0.84, k: 0.78, x: 0.1, z: 0.03, e: 0.9 }, { y: -0.1, w: 0.56, f: 0.64, k: 0.62, x: 0.03, e: 0.94 }]);
function thighs(b: Blueprint): void {
  b.frame("hip", add(paint(ball(0.52), frame), paint(limb([{ y: -2.0, w: 0.36, f: 0.4, b: -0.4, c: 0.13, x: 0.46 }, { y: -0.2, w: 0.44, f: 0.46, b: -0.46, c: 0.15, x: 0.04 }]), frame)), { name: "bone" });
  b.armor("hip", paint(hull(THIGH, [-1.72, -1.2, -0.5, -0.1], 0, 24, 0.06), moss), { mat: moss, h: 0.024, name: "thigh sleeve" });
  b.armor("hip", valves(THIGH, { y: [-0.42, -0.82, -1.2, -1.66], half: glide([-1.8, -0.3], [0.9, 1.0]), mid: 0.35, out: 0.05, high: 0.08, beak: 0.1, keel: 0.06, t: 0.08 }), { mat: main, h: 0.02, name: "thigh valves" });
  b.frame("cuff", turnX(cylm(0.48, -0.62, 0.62, frame)), { h: 0.02, name: "knee pin" });
}

const slipper = (r0: number, r1: number, y0: number, y1: number, mat: number, lip: number, back: number = moss): Solid => {
  const mid = slip([0, 0.86], r0, r1, y0, y1, mat, lip, back);
  return apart(slip([0, 0.28, 0.34, 0.58, 0.64, 0.86], r0, r1, y0, y1, mat, lip, back), mid, mid);
};
const slip = (cuts: readonly number[], r0: number, r1: number, y0: number, y1: number, mat: number, lip: number, back: number): Solid => {
  const at = (t: number, o = 0): Dot => [r0 + (r1 - r0) * t ** 1.15 + o, y0 + (y1 - y0) * t];
  const out: Dot[] = cuts.map((t, i): Dot => {
    const q = at(t, i ? (i % 2 ? 0.03 : 0) : 0);
    return [q[0], q[1], i ? 0.012 : 0.05];
  });
  return add(
    turned([[r0 - 0.14, y0 + 0.02], ...out, [at(0.86, -0.02)[0], at(0.86)[1]]].concat([[r1 - 0.16, at(0.86)[1]]]) as Dot[], mat),
    turned([[at(0.84, -0.03)[0], at(0.84)[1]], [at(0.84, 0.035)[0], at(0.84)[1], 0.012], [r1 + 0.04, y1 + 0.03, 0.03], [r1 + 0.01, y1 - 0.03, 0.025], [r1 - 0.09, y1]], lip),
    turned([[r1 - 0.09, y1 + 0.005], [r0 - 0.1, y0 - 0.05], [r0 - 0.14, y0 + 0.02], [r1 - 0.16, at(0.84)[1]], [r1 - 0.05, y1 + 0.05]], back),
  );
};
function shins(b: Blueprint): void {
  b.frame("knee", add(
    paint(limb([{ y: -2.35, w: 0.36, f: 0.34, b: -0.42, c: 0.13, x: 0.34 }, { y: -0.2, w: 0.42, f: 0.44, b: -0.44, c: 0.15, x: 0.04 }]), frame), turnX(add(cylm(0.44, -0.72, 0.72, frame), cylm(0.36, 0.7, 0.82, iron), cylm(0.17, 0.8, 0.9, brass))), turnX(turn(add(cylm(0.36, 0.7, 0.82, iron), cylm(0.17, 0.8, 0.9, brass)), Math.PI, 0, 0)),
  ), { h: 0.02, name: "bone" });
  const lean = (s: Solid): Solid => move(turn(s, 0, 0, 0.14), 0.02, 0, -0.02);
  const rest = (s: Solid, y: number, rx: number, rz: number): Solid => move(turn(move(s, 0, -y, 0), rx, 0, rz), 0, y, 0);
  b.armor("knee", lean(add(
    rest(slipper(0.72, 0.98, -0.28, -1.02, moss, khaki), -0.6, -0.26, 0.03), rest(slipper(0.8, 1.16, -0.78, -1.62, main, khaki), -1.2, -0.06, -0.03), rest(slipper(0.94, 1.34, -1.38, -2.24, main, bone, coral), -1.8, 0, 0),
  )), { mat: main, h: 0.02, name: "stacked shells" });
  b.armor("knee", move(turnZ(add(acorn(0.66, 0.5, { gape: 0, ring: false }), turned([[0, 0.3], [0.34, 0.3], [0.34, 0.46, 0.03], [0.24, 0.52, 0.03], [0.2, 0.6, 0.03], [0, 0.62]], iron))), 0.02, 0.02, 0.42), { mat: bone, h: 0.02, name: "knee barnacle" });
  b.frame("knee", move(turnZ(turned([[0.5, -0.2], [0.78, -0.2, 0.03], [0.78, 0.02, 0.03], [0.6, 0.06]], iron)), 0.02, 0.02, 0.42), { h: 0.02, name: "knee seat" });
  const d = unit([0, 0.88, 0.48]), mouth: V3 = [0.16, -1.66, -1.34];
  const put = (s: Solid): Solid => pose(s, [1, 0, 0], d, [0, -d[2], d[1]], mouth);
  b.armor("knee", put(add(vent(0.46, 0.58), turned([[0, 0.56], [0.54, 0.56, 0.02], [0.54, 0.68, 0.03], [0.3, 0.84], [0, 0.84]], iron))), { mat: bone, h: 0.02, name: "leg jet" });
  b.frame("knee", put(add(throat(0.46), fine(around(move(turn(nut(0.04), Math.PI, 0, 0), 0, 0.56, 0.49), "y", 8), 1), paint(tube([[0, 0.7, 0], [0, 0.95, 0.06], [0, 1.1, 0.26]], 0.2), frame))), { h: 0.018, name: "leg jet core" });
  b.nozzle("knee", mouth, [-d[0], -d[1], -d[2]], 0.28, "leg");
}

function feet(b: Blueprint): void {
  const S = -1.0;
  b.armor("ankle", add(
    turned([[0, S + 0.2], [1.24, S + 0.2, 0.03], [1.28, S + 0.3, 0.03], [1.1, S + 0.42, 0.05], [0.66, S + 0.62, 0.05], [0.6, S + 0.74, 0.03], [0, S + 0.74]], main), turned([[1.16, S + 0.2], [1.34, S + 0.2, 0.02], [1.34, S + 0.31, 0.02], [1.16, S + 0.31]], bone),
    ...[1, 2, 3, 4, 5, 6, 7].map((i) => turn(paint(extrude(poly([[0.5, S + 0.56], [1.18, S + 0.28], [1.2, S + 0.4, 0.03], [0.7, S + 0.84, 0.05], [0.5, S + 0.84]]), "z", -0.055, 0.055, 0.02), khaki), 0, (i / 8) * TAU - Math.PI / 2, 0)),
  ), { mat: main, h: 0.022, name: "suction dish" });
  b.armor("ankle", add(turned([[0.7, S + 0.24], [1.3, S + 0.22], [1.5, S + 0.06, 0.03], [1.52, S, 0.015], [1.4, S], [1.16, S + 0.14, 0.03], [0.7, S + 0.12]], rubber), turned([[0, S + 0.02], [0.72, S + 0.02, 0.02], [0.8, S + 0.14, 0.02], [0.8, S + 0.24], [0, S + 0.24]], iron)), { mat: rubber, h: 0.02, name: "suction lip" });
  b.frame("ankle", add(
    paint(ball(0.46), rubber), turned([[0, S + 0.7], [0.56, S + 0.7, 0.03], [0.56, S + 0.8, 0.03], [0.44, S + 0.84], [0.44, -0.02], [0, -0.02]], iron), fine(around(move(nut(0.05), 0, S + 0.31, 1.25), "y", 16, 0.5), 1),
    ...[-1, 1].map((s) => move(add(turned([[0, 0], [0.16, 0], [0.16, 0.1, 0.02], [0.1, 0.12], [0.1, 0.24, 0.02], [0, 0.24]], brass)), s * 0.72, S + 0.5, -0.62)),
    paint(tube(curve([[0.72, S + 0.7, -0.62], [0.7, S + 1.0, -0.7], [0.4, S + 1.2, -0.62], [0.2, S + 1.3, -0.4]], 4), 0.06), rubber), paint(tube(curve([[-0.72, S + 0.7, -0.62], [-0.6, S + 1.0, -0.7], [-0.3, S + 1.2, -0.62], [-0.1, S + 1.3, -0.4]], 4), 0.06), rubber),
  ), { h: 0.02, name: "vacuum gear" });
  const T = -0.4, tongue: V2[] = [[-0.62, -0.06], [-0.6, 0.5], [-0.44, 0.86], [0, 0.98], [0.44, 0.86], [0.6, 0.5], [0.62, -0.06]];
  b.armor("toe", add(
    paint(extrude(poly(tongue.map(([x, z], i): Dot => [x, z, i % 6 ? 0.12 : 0.04]).reverse()), "y", T, T + 0.16, 0.05), rubber), ...[0.24, 0.44, 0.64].map((z, i) => paint(move(box(0.46 - i * 0.07, 0.05, 0.05, 0.025), 0, T + 0.18, z), rubber)),
    paint(extrude(poly([[-0.3, T + 0.04], [-0.3, T + 0.42, 0.1], [0.08, T + 0.34, 0.08], [0.16, T + 0.14, 0.03], [0.16, T + 0.04]]), "x", -0.56, 0.56, 0.05), main),
  ), { mat: rubber, h: 0.02, name: "peel tab" });
  b.frame("toe", add(turnX(cylm(0.15, -0.7, 0.7, iron)), fine(sym(move(turn(nut(0.05), 0.3, 0, 0), 0.4, T + 0.38, -0.06)), 1)), { h: 0.02, name: "toe pin" });
}

export function limpetRound(b: Blueprint): void {
  const n = 6;
  b.armor("barnacle", add(
    acorn(1.7, 2.0, { gape: 0.36, lid: bone, ring: false }), turned([[1.4, 0.1], [2.0, 0.1, 0.05], [2.0, 0.34, 0.05], [1.7, 0.4], [1.4, 0.4]], iron),
  ), { mat: bone, h: 0.03, name: "crawler" });
  b.frame("barnacle", add(
    ...Array.from({ length: n }, (_, i) => turn(paint(add(extrude(poly([[1.6, 0.16], [2.3, 0.62, 0.08], [2.86, 0.3, 0.06], [3.0, -0.3, 0.02], [2.7, 0.1, 0.05], [2.3, 0.3, 0.05], [1.6, -0.06]]), "z", -0.16, 0.16, 0.05)), coral), 0, ((i + 0.5) / n) * TAU, 0)),
    turned([[0, -0.1], [1.5, -0.1, 0.04], [1.6, 0.14], [0, 0.14]], rubber), turned([[0, 1.1], [0.5, 1.1], [0.3, 1.46, 0.05], [0, 1.5]], eye),
  ), { h: 0.03, name: "crawler legs" });
}

export function whelk(b: Blueprint): void {
  const whorls = 5, way = (v: number): number => ((v * whorls) % 1 + 1) % 1;
  const spire = patch((u, v) => {
    const s = Math.max(1e-4, v + (u - 0.5) / whorls), a = u * TAU, q = (0.03 + 0.53 * s ** 0.85) * (0.82 + 0.18 * Math.max(0, Math.sin(Math.PI * way(v))) ** 0.7);
    return [Math.sin(a) * q, 1.62 - 2.5 * s ** 0.9, Math.cos(a) * q];
  }, { u: run(0, 1, 14, 1), v: Array.from({ length: whorls * 4 + 1 }, (_, i): Stop => [i / (whorls * 4), i % 4 ? (i % 4 === 1 ? 1 : 0) : 3]), flip: true, ink: (_, v) => (way(v) < 0.25 ? coral : bone) });
  b.frame("whelk", turnZ(add(
    spire, turned([[0, -1.16], [0.44, -1.16, 0.02], [0.62, -1.04, 0.04], [0.62, -0.68, 0.02], [0.5, -0.6], [0, -0.6]], iron), turned([[0.4, -0.86], [0.665, -0.84, 0.015], [0.665, -0.74, 0.015], [0.4, -0.72]], brass),
    tracer(0.16, -1.16),
  )), { h: 0.03, name: "whelk" });
}

export function urchin(b: Blueprint): void {
  const n = 36, lobes = 5;
  const test = patch((u, v) => {
    const a = u * TAU, e = (v - 0.5) * Math.PI, q = Math.cos(e) * (0.9 + 0.035 * Math.cos(a * lobes));
    return [Math.sin(a) * q, Math.sin(e) * 0.8, Math.cos(a) * q];
  }, { u: Array.from({ length: lobes * 4 + 1 }, (_, i): Stop => [i / (lobes * 4), i % 4 < 2 ? 1 : 0]), v: run(0, 1, 9), ring: true, ink: (u) => (Math.floor(u * lobes * 4) % 4 ? scar : pearl) });
  const spine = (l: number): Solid => spun([[0.1, 0.66], [0.062, 0.74 + l * 0.6], [0.004, 0.74 + l]], [moss, coral], 5);
  b.frame("urchin", add(
    test, ...Array.from({ length: n }, (_, i): Solid => {
      const y = 1 - (2 * (i + 0.5)) / n, q = Math.sqrt(1 - y * y), a = i * 2.39996;
      return aim(spine(i % 3 ? 0.76 : 0.5), [Math.sin(a) * q, y, Math.cos(a) * q], [0, 0, 0]);
    }),
    turned([[0, 0.74], [0.3, 0.74], [0.3, 0.86, 0.02], [0.2, 0.92, 0.02], [0, 0.92]], brass), turned([[0, -0.9], [0.24, -0.9], [0.32, -0.8, 0.02], [0.32, -0.7], [0, -0.7]], iron), turned([[0, -0.95], [0.15, -0.95, 0.02], [0.15, -0.88], [0, -0.88]], eye),
  ), { h: 0.03, name: "urchin" });
}
