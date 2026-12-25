import type { Mesh } from "three/webgpu";
import { surfaceAt } from "#/sim/index.ts";
import type { Stage } from "#/tuning/index.ts";
import type { V3 } from "#/vec.ts";
import type { Arena } from "./arena.ts";
import { sign, type Mount, type Plate } from "./letters.ts";
import { LOOKS } from "./looks.ts";

const HOOKS = 59;

export interface Board {
  word: string;
  plate: Plate;
  mount: Mount;
  at: V3;
  yaw: number;
}

export function hoist(
  arena: Arena,
  stage: Stage,
  { word, plate, mount, at: [x, y, z], yaw }: Board,
): Mesh {
  const [s, k] = [Math.sin(yaw), Math.cos(yaw)];
  const reach = (across: number): number =>
    (mount === "hang" ? HOOKS : surfaceAt(stage, x + across * k, z - across * s)) - y;
  const mesh = arena.stand(sign(word, LOOKS[stage.id]!.palette, plate, mount, reach));
  mesh.position.set(x, y, z);
  mesh.rotation.y = yaw;
  return mesh;
}
