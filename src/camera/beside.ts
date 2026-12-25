import { Vector3 } from "three/webgpu";
import type { Fighter } from "#/sim/index.ts";
import type { Follow } from "./camera.ts";

type Spot = Pick<Fighter, "x" | "y" | "z">;

const ROOM = 36;

export function beside(
  follow: Follow,
  [a, b]: readonly [Spot, Spot],
  lift: number,
  wide: number,
  from = 90,
): () => void {
  const frame = follow.frame.bind(follow);
  const fov = 34;
  let turn = (from * Math.PI) / 180;
  let span = wide;
  follow.frame = (alpha, at, stage, aspect) => {
    const far = span / 2 / Math.tan((fov * Math.PI) / 360) / aspect;
    const e = (lift * Math.PI) / 180;
    const look = new Vector3((a.x + b.x) / 2, (a.y + b.y) / 2 + 9, (a.z + b.z) / 2);
    const eye = new Vector3(Math.sin(turn) * Math.cos(e), Math.sin(e), Math.cos(turn) * Math.cos(e))
      .multiplyScalar(far)
      .add(look);
    frame(alpha, at, stage, aspect, { eye, look, fov, roll: 0 });
  };
  return () => {
    if (a === b) return;
    const [x, z] = [b.x - a.x, b.z - a.z];
    span +=
      (Math.max(wide, Math.hypot(x, z) + ROOM, (Math.abs(b.y - a.y) + ROOM) * 1.6) - span) * 0.3;
    if (Math.hypot(x, z) < 6) return;
    const gap = Math.atan2(x, z) + Math.PI / 2 - turn;
    turn += (gap - Math.round(gap / Math.PI) * Math.PI) * 0.3;
  };
}
