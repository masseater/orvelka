import { Vector3 } from "three/webgpu";
import { segmentHit, surfaceAt } from "#/sim/index.ts";
import type { Stage } from "#/tuning/index.ts";
import type { Take } from "./camera.ts";
import { aim, placed, zoom, type Lens, type Pane } from "./frame.ts";

export interface Mass {
  at: Vector3;
  tall: number;
  half: number;
}

export interface Pairing {
  stage: Stage;
  front: Mass;
  back: Mass;
  pane: Pane;
  lens: Lens;
  lit: number;
  aspect: number;
  backlit: boolean;
}

const RAD = Math.PI / 180;
const ASIDE = [9, 16, 25, 37, 52, 70, 88].map((a) => a * RAD);
const BEHIND = [21, 29, 40, 56, 78, 108];
const HIGH = [2.4, 8.5];
const RIM = 6;

export const corners = ({ at, tall, half }: Mass): Vector3[] =>
  [0, tall].flatMap((y) =>
    [-half, half].flatMap((x) =>
      [-half, half].map((z) => new Vector3(at.x + x, at.y + y, at.z + z)),
    ),
  );

const tallness = (p: Pane): number => p.bottom - p.top;

function covered(front: Pane, back: Pane): number {
  const wide = Math.min(front.right, back.right) - Math.max(front.left, back.left);
  const tall = Math.min(front.bottom, back.bottom) - Math.max(front.top, back.top);
  return (
    (Math.max(0, wide) * Math.max(0, tall)) /
    Math.max(1e-6, (back.right - back.left) * tallness(back))
  );
}

const clear = (stage: Stage, eye: Vector3, { at, tall }: Mass): boolean =>
  [0.25, 0.6, 0.95].every((k) => {
    const hit = segmentHit(stage, eye.x, eye.y, eye.z, at.x, at.y + tall * k, at.z);
    return hit < 0 || hit > 0.97;
  });

export function seatFor(q: Pairing): Take | null {
  const { stage, front, back, pane, lens, lit, aspect, backlit } = q;
  const axis = Math.atan2(front.at.x - back.at.x, front.at.z - back.at.z);
  const [fore, rear] = [corners(front), corners(back)];
  const all = [...fore, ...rear];
  let best: { take: Take; score: number } | null = null;
  for (const aside of ASIDE)
    for (const side of [1, -1])
      for (const behind of BEHIND)
        for (const high of HIGH) {
          const yaw = axis + side * aside;
          const eye = new Vector3(
            front.at.x + Math.sin(yaw) * behind,
            0,
            front.at.z + Math.cos(yaw) * behind,
          );
          if (Math.max(Math.abs(eye.x), Math.abs(eye.z)) > stage.half - RIM) continue;
          eye.y = Math.max(front.at.y + high, surfaceAt(stage, eye.x, eye.z) + 2);
          if (!clear(stage, eye, front) || !clear(stage, eye, back)) continue;
          const { fov, over } = zoom(eye, all, pane, lens, aspect);
          const take = { eye, look: aim(eye, all, pane, fov, aspect).look, fov, roll: 0 };
          const [f, b] = [placed(take, fore, aspect), placed(take, rear, aspect)];
          const hidden = covered(f, b);
          const score =
            Math.min(1, tallness(b) / (backlit ? 0.7 : 0.34)) * 1.6 -
            Math.abs(tallness(f) - 0.62) * 1.4 -
            (backlit ? Math.abs(hidden - 0.3) * 1.2 : Math.max(0, hidden - 0.1) * 2.4) -
            Math.max(0, over - 1) * 4 +
            (f.left + f.right < b.left + b.right ? 0.6 : 0) +
            Math.cos(yaw - lit) * (backlit ? 0 : 0.35);
          if (!best || score > best.score) best = { take, score };
        }
  return best && best.score > -0.2 ? best.take : null;
}
