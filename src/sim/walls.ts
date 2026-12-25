import { atan2, len2, wrap } from "#/math.ts";
import { STAGES, SYSTEM, type MeleeStage } from "#/tuning/index.ts";
import { brittleNear, groundAt, without, type Point, type Touched } from "./stage.ts";
import type { Pose, World } from "./state.ts";

const { touch, crash } = SYSTEM.walls;
const { radius, height, center, stepUp } = SYSTEM.body;
const NEAR_BLADE = 4;

interface Blow {
  harm: number;
  by: number;
  source: string;
}

function wear(w: World, { solid, at }: Touched, { harm, by, source }: Blow): boolean {
  const i = STAGES[w.setup.stage]!.solids.indexOf(solid);
  if (i < 0 || harm <= 0) return false;
  const left = w.walls[i]! - harm / solid.hp;
  const falls = left < 1e-9;
  w.walls[i] = falls ? 0 : left;
  w.events.push({ t: falls ? "crumble" : "chip", a: i, b: by, ...at, v: harm, s: source });
  if (falls) {
    w.stage = without(w.stage, solid);
    for (const q of w.shots) if (q.spec.kind === "pool") q.y = groundAt(w.stage, q.x, q.z, q.y);
  }
  return falls;
}

export function erode(
  w: World,
  from: Readonly<Point>,
  to: Readonly<Point>,
  reach: number,
  blow: Blow,
): void {
  for (const t of brittleNear(w.stage, from, to, reach + touch)) wear(w, t, blow);
}

function beside(w: World, { x, y, z }: Readonly<Point>, reach: number): Touched[] {
  const heart = { x, y: y + center, z };
  return brittleNear(w.stage, heart, heart, reach).filter(
    ({ solid }) => solid.y1 > y + stepUp && solid.y0 < y + height,
  );
}

export function cleave(
  w: World,
  o: Pose,
  s: MeleeStage,
  blow: Omit<Blow, "harm">,
  scale = 1,
): void {
  for (const t of beside(w, o, s.reach * scale)) {
    const [dx, dz] = [t.at.x - o.x, t.at.z - o.z];
    if (len2(dx, dz) <= NEAR_BLADE || Math.abs(wrap(atan2(dx, dz) - o.yaw)) <= s.arc)
      wear(w, t, { ...blow, harm: s.dmg });
  }
}

export function plough(w: World, f: Point & { vx: number; vz: number }, by: number): void {
  const v = len2(f.vx, f.vz);
  if (v < crash.speed) return;
  for (const t of beside(w, f, radius + touch)) {
    if ((t.at.x - f.x) * f.vx + (t.at.z - f.z) * f.vz <= 0) continue;
    if (!wear(w, t, { harm: v * crash.harm, by, source: "" })) continue;
    f.vx *= crash.keep;
    f.vz *= crash.keep;
  }
}
