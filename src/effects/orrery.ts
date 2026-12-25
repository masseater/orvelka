import type { Vector3 } from "three/webgpu";
import type { V } from "#/render/index.ts";
import type { Shot } from "#/sim/index.ts";
import { cross, unit } from "#/vec.ts";
import { GLOW } from "./glows.ts";
import type { Kit } from "./kit.ts";

const BRASS: V = [1.75, 1.12, 0.26];
const RINGS = [
  [1.12, 0.36, 0.11, 0.42],
  [0.92, 0.28, -0.15, 1.24],
  [0.74, 0.22, 0.2, 2.2],
] as const;
const RAYS = [
  [2.1, 0.46],
  [1.25, 0.32],
] as const;

export function orrery(
  kit: Kit,
  team: number,
  p: Vector3,
  r: number,
  k: number,
  t: number,
  eye: Vector3,
  fresh: boolean,
): void {
  const at: V = [p.x, p.y, p.z];
  for (const [far, wide, pace, tilt] of RINGS) {
    const a = t * pace + tilt * 3;
    const [c, s] = [Math.cos(a), Math.sin(a)];
    kit.loop(
      at,
      [c, 0, s],
      [-s * Math.cos(tilt), Math.sin(tilt), c * Math.cos(tilt)],
      r * far * k,
      wide,
      BRASS,
      0.95,
    );
  }
  const look = unit([eye.x - p.x, eye.y - p.y, eye.z - p.z]);
  const side = unit(cross([0, 1, 0], look));
  const up = cross(look, side);
  RAYS.forEach(([far, wide], turn) => {
    for (let i = 0; i < 2; i++) {
      const a = (turn + i * 2) * (Math.PI / 4);
      const [c, s] = [Math.cos(a) * r * far * k, Math.sin(a) * r * far * k];
      const tip = (n: number): { x: number; y: number; z: number } => ({
        x: p.x + look[0] + (side[0] * c + up[0] * s) * n,
        y: p.y + look[1] + (side[1] * c + up[1] * s) * n,
        z: p.z + look[2] + (side[2] * c + up[2] * s) * n,
      });
      const spike = [-1, -0.34, 0, 0.34, 1].map(tip);
      const girth = (u: number): number =>
        wide * r * 0.5 * Math.max(0, 1 - Math.abs(u * 2 - 1)) ** 1.6 + 0.05;
      kit.trails.add(spike, girth, kit.sides.tone(team, 1.7, 0.3), () => 1);
    }
  });
  if (!fresh) return;
  const beat = 1 + 0.07 * Math.sin(t * 0.55);
  kit.glows.add(GLOW.orb, {
    at,
    size: r * 1.35 * k * beat,
    color: kit.sides.tone(team, 1.5, 0.1),
    life: 1,
    alpha: 0.85,
    hold: 0.9,
    spin: 0,
  });
  kit.glows.add(GLOW.orb, {
    at,
    size: r * 0.62 * k * beat,
    color: [4.6, 4.3, 3.8],
    life: 1,
    alpha: 1,
    hold: 0.95,
    spin: 0,
    front: 1,
  });
}

export function dusted(kit: Kit, s: Shot, dir: Vector3, k: number): void {
  const { radius: r } = s.spec;
  const spot = (): V => [
    s.x - dir.x * r * 0.7 + kit.r(r * 0.7),
    s.y + kit.r(r * 0.7),
    s.z - dir.z * r * 0.7 + kit.r(r * 0.7),
  ];
  kit.sparks(spot(), 1, 0.16, {
    life: 46,
    size: 0.15,
    color: [5.4, 3.7, 1.1],
    fall: 0.004,
    stretch: 1,
  });
  if (s.age % 2)
    kit.glows.add(GLOW.star, {
      at: spot(),
      size: kit.r(1.3, 0.7),
      color: kit.sides.tone(s.team, 2.4, 0.5),
      life: 26,
      alpha: 0.9,
      hold: 0.7,
      grow: -0.02,
    });
  kit.lamps.flash([s.x, s.y, s.z], kit.sides.rgb(s.team), 260 * k, 2);
}
