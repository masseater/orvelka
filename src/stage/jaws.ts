import type { Solid, Stage } from "#/tuning/index.ts";
import type { V3 } from "#/vec.ts";

type Boxy = Extract<Solid, { t: "box" }>;

interface Limb {
  spot: V3;
  wide: number;
  thick: number;
}

const FULL = 31;
const REACH = 50;
const PIECES = 7;

const lerp = (a: number, b: number, t: number): number => a + (b - a) * t;
const lump = (x: number, at: number, wide: number): number => Math.exp(-(((x - at) / wide) ** 2));

export const mandible =
  ({ hx, hz, y1 }: Boxy, e: number) =>
  (t: number): Limb => {
    const k = y1 / FULL;
    return {
      spot: [
        e * (hx * 0.98 + Math.sin(Math.PI * t ** 0.86) * hx * 0.36 - t ** 2.4 * hx * 0.84),
        lerp(3.4, 1.3, t) * k + 1.5 * k * lump(t, 0.17, 0.06),
        hz * 0.44 - t * (hz * 1.36 + REACH * k),
      ],
      wide: lerp(1.9, 1, t) * k,
      thick: (lerp(3.2, 1.4, t) + 0.8 * lump(t, 0, 0.06)) * k,
    };
  };

export const rostrum =
  ({ hx, hz, y1 }: Boxy) =>
  (t: number): Limb => {
    const k = y1 / FULL;
    return {
      spot: [
        0,
        lerp(y1 * 0.9, 2.6 * k, t ** 1.7) + Math.sin(t * Math.PI) * y1 * 0.05,
        -hz * 0.7 - t * REACH * k,
      ],
      wide: lerp(hx * 0.78, 3.6 * k, t ** 0.72),
      thick: lerp(5.2, 1.3, t ** 0.7) * k,
    };
  };

function boxed(s: Boxy, limb: (t: number) => Limb, from: number, to: number): Boxy {
  const [a, b, { wide, thick }] = [limb(from), limb(to), limb((from + to) / 2)];
  const [x, y, z] = [0, 1, 2].map((i) => (a.spot[i]! + b.spot[i]!) / 2) as unknown as V3;
  const [dx, dz] = [b.spot[0] - a.spot[0], b.spot[2] - a.spot[2]];
  const [c, n] = [Math.cos(s.yaw), Math.sin(s.yaw)];
  const lift = Math.abs(b.spot[1] - a.spot[1]) / 2 + thick;
  return {
    t: "box",
    x: s.x + x * c + z * n,
    z: s.z - x * n + z * c,
    hx: wide,
    hz: Math.hypot(dx, dz) / 2,
    yaw: s.yaw + Math.atan2(dx, dz),
    y0: Math.max(0, y - lift),
    y1: y + lift,
    tag: "jaw",
  };
}

export const jawsOf = (s: Boxy): Boxy[] =>
  [rostrum(s), mandible(s, -1), mandible(s, 1)].flatMap((limb) =>
    Array.from({ length: PIECES }, (_, i) => boxed(s, limb, i / PIECES, (i + 1) / PIECES)),
  );

export const sighted = (stage: Stage): Stage => ({
  ...stage,
  solids: [
    ...stage.solids,
    ...stage.solids.flatMap((s) => (s.t === "box" && s.tag === "skull" ? jawsOf(s) : [])),
  ],
});
