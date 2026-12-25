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
  others: readonly Mass[];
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
const BERTH = { far: 6, ways: 8 } as const;
const BREADTH = [-3, 0, 3];
export const GRAZE = 0.1;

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

const RAYS = BREADTH.flatMap((wide) => [0.25, 0.6, 0.95].map((k) => [wide, k] as const));

export function openness(stage: Stage, eye: Vector3, { at, tall }: Mass): number {
  const far = Math.hypot(at.x - eye.x, at.z - eye.z) || 1;
  const open = RAYS.filter(([wide, k]) => {
    const [x, z] = [((eye.z - at.z) / far) * wide, ((at.x - eye.x) / far) * wide];
    const hit = segmentHit(stage, eye.x + x, eye.y, eye.z + z, at.x + x, at.y + tall * k, at.z + z);
    return hit < 0 || hit > 0.97;
  });
  return open.length / RAYS.length;
}

const clear = (stage: Stage, eye: Vector3, m: Mass): boolean => openness(stage, eye, m) === 1;

export const roomy = (stage: Stage, { x, y, z }: Vector3): boolean =>
  Array.from({ length: BERTH.ways }, (_, i) => (i / BERTH.ways) * Math.PI * 2).every(
    (a) =>
      segmentHit(
        stage,
        x,
        y,
        z,
        x + Math.sin(a) * BERTH.far,
        y,
        z + Math.cos(a) * BERTH.far,
        true,
      ) < 0,
  );

export function veiled(take: Take, subject: Mass, others: readonly Mass[], aspect: number): number {
  const far = take.eye.distanceTo(subject.at);
  const pane = placed(take, corners(subject), aspect);
  return Math.max(
    0,
    ...others
      .filter((o) => take.eye.distanceTo(o.at) < far)
      .map((o) => covered(placed(take, corners(o), aspect), pane)),
  );
}

export function seatFor(q: Pairing): Take | null {
  const { stage, front, back, others, pane, lens, lit, aspect, backlit } = q;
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
          if (!roomy(stage, eye) || !clear(stage, eye, front) || !clear(stage, eye, back)) continue;
          const { fov, over } = zoom(eye, all, pane, lens, aspect);
          const take = { eye, look: aim(eye, all, pane, fov, aspect).look, fov, roll: 0 };
          const [f, b] = [placed(take, fore, aspect), placed(take, rear, aspect)];
          const hidden = covered(f, b);
          const score =
            Math.min(1, tallness(b) / (backlit ? 0.7 : 0.34)) * 1.6 -
            Math.abs(tallness(f) - 0.62) * 1.4 -
            (backlit ? Math.abs(hidden - 0.3) * 1.2 : Math.max(0, hidden - 0.1) * 2.4) -
            Math.max(0, over - 1) * 4 -
            [front, back].reduce(
              (n, m) => n + Math.max(0, veiled(take, m, others, aspect) - GRAZE) * 4,
              0,
            ) +
            (f.left + f.right < b.left + b.right ? 0.6 : 0) +
            Math.cos(yaw - lit) * (backlit ? 0 : 0.35);
          if (!best || score > best.score) best = { take, score };
        }
  return best && best.score > -0.2 ? best.take : null;
}
