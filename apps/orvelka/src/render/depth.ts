import {
  Fn,
  cameraProjectionMatrix,
  min,
  positionView,
  vec4,
  viewportDepthTexture,
} from "three/tsl";
import { WebGPUCoordinateSystem, type NodeBuilder } from "three/webgpu";
import { f1, f4, type F1 } from "./node.ts";

const ENDLESS = -1e-6;

const solid = f1(viewportDepthTexture());

export const stretchToSolid = Fn((builder: NodeBuilder) => {
  const upright = builder.renderer.coordinateSystem === WebGPUCoordinateSystem;
  const deep = upright ? solid : solid.mul(2).sub(1);
  const here = f4(cameraProjectionMatrix.mul(vec4(positionView, 0)).toVar());
  const start = f4(cameraProjectionMatrix.mul(vec4(0, 0, 0, 1)));
  return start.z.div(min(deep.mul(here.w).sub(here.z), ENDLESS));
}) as unknown as () => F1;
