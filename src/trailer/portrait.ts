import { choose, onScreen, type Choice, type Obstacle, type View } from "#/film/index.lens.ts";
import type { Stage } from "#/tuning/index.ts";
import type { Step } from "./take.ts";

const WIDE = 8;
const BESIDE_NAME = { left: -0.16, right: 0.96, low: -0.96, high: 0.96, tall: 1 } as const;
const WHOLE = { left: -0.92, right: 0.92, low: -0.88, high: 0.88, tall: 0.95 } as const;

const MACHINE = { middle: 9, half: 9 } as const;
const ASPECT = 16 / 9;

export type Spot = Pick<Step, "x" | "y" | "z">;

export interface Pose {
  steps: readonly (readonly Step[])[];
  seat: number;
  rival: number | null;
  order: number;
}

export function portrait(
  { steps, seat, rival, order }: Pose,
  tallOf: (slot: number) => number,
  stage: Stage,
  walls: Obstacle,
  sun: readonly [number, number, number],
): Choice {
  const mean = (of: (yaw: number) => number): number =>
    steps.reduce((n, all) => n + of(all[seat]!.yaw), 0) / steps.length;
  const bodyOf = (all: readonly Step[], slot: number) => ({
    ...all[slot]!,
    size: { tall: tallOf(slot), wide: WIDE },
  });
  const felled = rival === null ? -1 : steps.findIndex((all) => all[rival]!.hp <= 0);
  const wreck = steps[felled - 1];
  return choose(
    steps.map((all, t) => [
      bodyOf(all, seat),
      ...(rival === null ? [] : [bodyOf(wreck && t >= felled ? wreck : all, rival)]),
    ]),
    {
      ...steps[0]![seat]!,
      yaw: Math.atan2(mean(Math.sin), mean(Math.cos)),
      side: order % 2 ? 1 : -1,
    },
    stage,
    walls,
    sun,
    null,
    order,
    rival === null ? BESIDE_NAME : WHOLE,
  );
}

export function veil(view: View, hero: Spot, others: readonly Spot[]): number {
  const { middle, half } = MACHINE;
  const seen = ({ x, y, z }: Spot) => onScreen(view, x, y + middle, z);
  const within = (v: number, size: number): number =>
    Math.max(0, Math.min(1, v + size) - Math.max(-1, v - size)) / 2;
  const { far } = seen(hero);
  return Math.max(
    0,
    ...others
      .map(seen)
      .filter((at) => at.far > 0 && at.far < far)
      .map((at) => {
        const tall = half / (at.far * Math.tan((view.fov * Math.PI) / 360));
        return within(at.x, tall / ASPECT) * within(at.y, tall);
      }),
  );
}
