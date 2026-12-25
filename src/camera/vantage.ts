import { Vector3 } from "three/webgpu";
import { clamp } from "#/math.ts";
import { mix } from "#/motion/index.ts";
import { groundAt, segmentHit } from "#/sim/index.ts";
import type { Stage } from "#/tuning/index.ts";
import type { Cut, Drift } from "./board-kit.ts";

const RAD = Math.PI / 180;
const CHEST = 11;
const CLEAR = 1.6;
const LINE = 6;
const PUSHED = 10;
const SLID = 7;
const LEFTY = 0.05;

const SIGHTS: readonly (readonly [along: number, across: number, up: number, worth: number])[] = [
  [0, 0, CHEST, 4],
  [0, -5, 12, 2],
  [0, 5, 12, 2],
  [0, 0, 3, 1],
  [0, 0, 17, 1],
  [0, -15, 9, 1],
  [0, 15, 9, 1],
  [12, 0, CHEST, 2],
  [26, 0, CHEST, 1.5],
  [40, 0, CHEST, 1],
];
const WORTH = SIGHTS.reduce((sum, [, , , worth]) => sum + worth, 0);
const MOMENTS = [0, 0.3, 0.65, 1];

const SHIFTS: readonly (readonly [turn: number, near: number, lift: number])[] = [
  [0, 1, 0],
  [14, 1, 0],
  [-14, 1, 0],
  [0, 0.8, 0],
  [28, 1, 0],
  [-28, 1, 0],
  [0, 1, 7],
  [14, 0.8, 5],
  [-14, 0.8, 5],
  [42, 0.9, 5],
  [-42, 0.9, 5],
  [0, 0.65, 10],
  [0, 1, 16],
];
const COST = { turn: 0.004, near: 0.3, lift: 0.008 };

export interface Perch {
  side: number;
  turn: number;
  near: number;
  lift: number;
}

export const drifted = (d: Drift | undefined, u: number): number =>
  d === undefined ? 0 : typeof d === "number" ? d : mix(d[0], d[1], u);

export interface Sight {
  stage: Stage;
  pivot: Vector3;
  yaw: number;
  cut: Cut;
}

export function settle(eye: Vector3, s: Sight, k: number, { side, turn, near, lift }: Perch): void {
  const { stage, pivot, yaw, cut } = s;
  const drawn = drifted(cut.turn, k);
  const swung = clamp(drawn + turn, Math.min(drawn, LINE), Math.max(drawn, 180 - LINE));
  const o = yaw + swung * side * RAD;
  const far = drifted(cut.far, k) * near;
  eye.set(
    pivot.x - Math.sin(o) * far,
    pivot.y + drifted(cut.high, k) + lift,
    pivot.z - Math.cos(o) * far,
  );
  eye.y = Math.max(eye.y, groundAt(stage, eye.x, eye.z, pivot.y + CHEST) + CLEAR);
}

const eye = new Vector3();
const at = new Vector3();

function shown(s: Sight, p: Perch): number {
  const { stage, yaw, cut } = s;
  const ahead = cut.on === "own" ? 1 : -1;
  const [fx, fz] = [Math.sin(yaw), Math.cos(yaw)];
  let sum = 0;
  for (const k of MOMENTS) {
    const slid = cut.on === "foe" ? SLID * k : 0;
    const pivot = at.set(s.pivot.x + fx * slid, s.pivot.y, s.pivot.z + fz * slid);
    settle(eye, { ...s, pivot }, k, p);
    const [dx, dz] = [pivot.x - eye.x, pivot.z - eye.z];
    const far = Math.hypot(dx, dz) || 1;
    for (const [along, across, up, worth] of SIGHTS) {
      const x = pivot.x + fx * ahead * along - (dz / far) * across;
      const z = pivot.z + fz * ahead * along + (dx / far) * across;
      if (segmentHit(stage, x, pivot.y + up, z, eye.x, eye.y, eye.z) < 0) sum += worth;
    }
  }
  return sum / (MOMENTS.length * WORTH);
}

const plain = (side: number): Perch => ({ side, turn: 0, near: 1, lift: 0 });

export function perchFor(s: Sight, side: number): Perch {
  let [perch, score] = [plain(side), -1];
  for (const [turn, near, lift] of SHIFTS) {
    const cost = Math.abs(turn) * COST.turn + (1 - near) * COST.near + lift * COST.lift;
    if (1 - cost <= score) continue;
    const p = { side, turn, near, lift };
    const seen = shown(s, p) - cost;
    if (seen > score) [perch, score] = [p, seen];
  }
  return perch;
}

export function sideFor(
  { stage, yaw }: Pick<Sight, "stage" | "yaw">,
  cuts: readonly Cut[],
  own: Vector3,
  foe: Vector3 | null,
): number {
  const later = new Vector3(Math.sin(yaw), 0, Math.cos(yaw)).multiplyScalar(PUSHED);
  if (foe) later.add(foe);
  const total = (side: number): number =>
    cuts.reduce((sum, cut) => {
      if (cut.on === "foe" && !foe) return sum;
      return sum + shown({ stage, yaw, cut, pivot: cut.on === "own" ? own : later }, plain(side));
    }, 0);
  return total(-1) > total(1) + LEFTY ? -1 : 1;
}

const BESIDE = [24, 16, 32, 8];
const BEHIND = { far: 57, high: 23 };

export function besideFor(
  { stage, yaw }: Pick<Sight, "stage" | "yaw">,
  own: Vector3,
  foe: Vector3,
  side: number,
): number {
  const later = new Vector3(Math.sin(yaw), 0, Math.cos(yaw)).multiplyScalar(PUSHED).add(foe);
  const seen = (orbit: number): number => {
    const o = yaw + orbit * side * RAD;
    const [sx, cz] = [Math.sin(o), Math.cos(o)];
    const [x, y, z] = [own.x - sx * BEHIND.far, own.y + BEHIND.high, own.z - cz * BEHIND.far];
    const open = ([at, across]: [Vector3, number]): boolean =>
      segmentHit(stage, at.x - cz * across, at.y + CHEST, at.z + sx * across, x, y, z) < 0;
    const points: [Vector3, number][] = [
      [own, 0],
      ...[foe, later].flatMap((p) => [-5, 0, 5].map((n): [Vector3, number] => [p, n])),
    ];
    return points.filter(open).length;
  };
  const views = BESIDE.map(seen);
  return BESIDE[views.indexOf(Math.max(...views))]!;
}
