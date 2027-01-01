import { Vector3 } from "three/webgpu";
import { TAU } from "#/math.ts";
import { mix, type Lash } from "#/motion/index.ts";
import type { V } from "#/render/index.ts";
import type { Kit } from "./kit.ts";

interface Link {
  x: number;
  y: number;
  z: number;
}

const ROPE: V = [0.1, 0.07, 0.09];
const STEEL: V = [1.1, 0.95, 0.7];
const GLINT: V = [4.6, 4.3, 3.9];
const LINKS = 28;
const LAG = 0.8;
const SWEPT = 0.62;

export const slack = (a: Vector3, b: Vector3, sag = 0.8): Link[] =>
  Array.from({ length: 15 }, (_, i) => {
    const u = i / 14;
    return {
      x: mix(a.x, b.x, u),
      y: mix(a.y, b.y, u) - Math.sin(u * Math.PI) * sag + (i % 2) * 0.18,
      z: mix(a.z, b.z, u),
    };
  });

export function chain({ trails }: Kit, pts: readonly Link[]): void {
  trails.add(
    pts,
    () => 0.62,
    ROPE,
    () => 1,
  );
  trails.add(
    pts,
    (u) => (Math.floor(u * LINKS) % 2 ? 0.42 : 0.2),
    STEEL,
    () => 1,
  );
}

export function whip(
  kit: Kit,
  team: number,
  hand: Vector3,
  foe: Vector3,
  { turn, far, way: w }: Lash,
): { at: Vector3; way: Vector3 } {
  const [dx, dz] = [foe.x - hand.x, foe.z - hand.z];
  const [to, most] = [Math.atan2(dx, dz), Math.hypot(dx, dz)];
  const spot = (t: number, u: number): Vector3 => {
    const q = -w * (TAU * t + LAG * (1 - u) * far);
    const r = most * far * u;
    const low = mix(hand.y, foe.y, far * (0.5 + 0.5 * Math.cos(q)));
    return new Vector3(
      hand.x + Math.sin(to + q) * r,
      mix(hand.y, low, u ** 1.4),
      hand.z + Math.cos(to + q) * r,
    );
  };
  chain(
    kit,
    Array.from({ length: 18 }, (_, i) => spot(turn, i / 17)),
  );
  const swept = Array.from({ length: 22 }, (_, i) => spot(turn - SWEPT * (1 - i / 21), 1));
  kit.trails.add(
    swept,
    (t) => 0.2 + 1.7 * t,
    kit.sides.tone(team, 1.5, 0.2),
    (t) => t ** 1.3 * 0.8 * far,
  );
  kit.trails.add(
    swept,
    (t) => 0.62 * t,
    GLINT,
    (t) => t ** 1.8 * 0.9 * far,
  );
  const at = spot(turn, 1);
  return { at, way: at.clone().sub(spot(turn, 0.9)).normalize() };
}
