import { cross, dot, sub, unit, type V2, type V3 } from "#/vec.ts";

export const LATTICE = { wide: 12, tall: 48, spread: 1.25, flat: 0.82, buried: 1, kind: 0.8 };

export interface Lattice {
  foot: V3;
  axes: readonly [V3, V3, V3];
  corners: readonly V2[];
  r: number;
  h: number;
  warm: boolean;
}

const SIDES = 6;
const EVEN = Array.from({ length: SIDES }, (_, i): V2 => {
  const u = (i / SIDES) * Math.PI * 2;
  return [Math.cos(u), Math.sin(u)];
});
const share = (x: number): number => Math.min(1, Math.max(0, x));

export function placeIn({ foot, axes: [x, y, z], corners, r }: Lattice): (at: V3) => V3 {
  return (at) => {
    const d = sub(at, foot);
    const [a, b, up] = [dot(d, x) / r, dot(d, z) / r, dot(d, y)];
    for (const [i, from] of corners.entries()) {
      const j = (i + 1) % SIDES;
      const to = corners[j]!;
      const whole = from[0] * to[1] - from[1] * to[0];
      const [u, v] = [(a * to[1] - b * to[0]) / whole, (from[0] * b - from[1] * a) / whole];
      if (u < -1e-9 || v < -1e-9) continue;
      return [u * EVEN[i]![0] + v * EVEN[j]![0], up, u * EVEN[i]![1] + v * EVEN[j]![1]];
    }
    return [0, up, 0];
  };
}

export const stance = ([x, y]: readonly V3[], warm: boolean): V3 => {
  const [across, up] = [unit(x!), unit(y!)];
  const flank = unit(cross(up, [0, 0, 1]));
  const turn = Math.atan2(dot(across, cross(flank, up)), dot(across, flank)) / (Math.PI * 2);
  return [up[0] / 2 + 0.5, up[2] / 2 + 0.5, (turn - Math.floor(turn)) / 2 + (warm ? 0.5 : 0)];
};

export function seatIn(lattice: Lattice): (at: V3) => { seat: number[]; tall: number } {
  const place = placeIn(lattice);
  const tall = share(lattice.h / LATTICE.tall);
  return (at) => {
    const [x, y, z] = place(at);
    return {
      seat: [
        x / LATTICE.spread / 2 + 0.5,
        z / LATTICE.spread / 2 + 0.5,
        y / LATTICE.tall,
        lattice.r / LATTICE.wide,
      ].map(share),
      tall,
    };
  };
}
