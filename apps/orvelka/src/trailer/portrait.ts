import { choose, type Choice } from "#/film/index.lens.ts";
import type { Obstacle } from "#/stage/index.ts";
import type { Stage } from "#/tuning/index.ts";
import type { Step } from "./take.ts";

const WIDE = 8;
const WHOLE = { left: -0.92, right: 0.92, low: -0.88, high: 0.88, tall: 0.95 } as const;

export interface Pose {
  steps: readonly (readonly Step[])[];
  seat: number;
  rival: number;
}

export function portrait(
  { steps, seat, rival }: Pose,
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
  const felled = steps.findIndex((all) => all[rival]!.hp <= 0);
  const wreck = steps[felled - 1];
  return choose(
    steps.map((all, t) => [bodyOf(all, seat), bodyOf(wreck && t >= felled ? wreck : all, rival)]),
    {
      ...steps[0]![seat]!,
      yaw: Math.atan2(mean(Math.sin), mean(Math.cos)),
      side: -1,
    },
    stage,
    walls,
    sun,
    null,
    0,
    WHOLE,
  );
}
