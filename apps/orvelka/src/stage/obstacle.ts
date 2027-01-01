import type { World } from "#/sim/index.ts";
import { STAGES } from "#/tuning/index.ts";
import { solidOf, type Obstacle } from "./bulk.ts";
import { rockOf } from "./quarry.ts";

export function obstaclesIn({ stage: { id }, walls }: Pick<World, "stage" | "walls">): Obstacle {
  const stage = STAGES.find((s) => s.id === id)!;
  if (stage.training) return () => false;
  return solidOf(stage, rockOf(stage).bulk, (host) => walls[host - 1] !== 0);
}
