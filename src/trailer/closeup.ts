import { Vector3 } from "three/webgpu";
import type { Take as Look } from "#/camera/index.ts";
import { obstaclesOf, type Obstacle } from "#/film/index.lens.ts";
import { LOOKS, rockOf } from "#/stage/index.ts";
import type { Stage } from "#/tuning/index.ts";
import { portrait, type Pose } from "./portrait.ts";

const built = new Map<string, Obstacle>();

function wallsOf(stage: Stage): Obstacle {
  const { near, brittle } = rockOf(stage);
  const walls = built.get(stage.id) ?? obstaclesOf(stage, [near, brittle.shape]);
  built.set(stage.id, walls);
  return walls;
}

export const closeup = (
  pose: Pose,
  tallOf: (slot: number) => number,
  stage: Stage,
): readonly Look[] =>
  portrait(pose, tallOf, stage, wallsOf(stage), LOOKS[stage.id]!.sky.sunDir).views.map(
    ({ eye, look, fov }) => ({
      eye: new Vector3(...eye),
      look: new Vector3(...look),
      fov,
      roll: 0,
    }),
  );
