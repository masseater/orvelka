import { Vector3 } from "three/webgpu";
import type { Take as Look } from "#/camera/index.ts";
import { LOOKS, obstaclesIn } from "#/stage/index.ts";
import type { Stage } from "#/tuning/index.ts";
import { portrait, type Pose } from "./portrait.ts";

export const closeup = (
  pose: Pose,
  tallOf: (slot: number) => number,
  stage: Stage,
): readonly Look[] =>
  portrait(
    pose,
    tallOf,
    stage,
    obstaclesIn({ stage, walls: [] }),
    LOOKS[stage.id]!.sky.sunDir,
  ).views.map(({ eye, look, fov }) => ({
    eye: new Vector3(...eye),
    look: new Vector3(...look),
    fov,
    roll: 0,
  }));
