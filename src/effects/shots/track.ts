import { Vector3 } from "three/webgpu";
import { roundOf } from "#/mech/index.ts";
import type { Shot } from "#/sim/index.ts";
import type { Look, ShotSpec } from "#/tuning/index.ts";
import type { Knot } from "../strokes.ts";

export const STILL = 0.05;
const SURGE = 2;

export interface Gear {
  name: "swim" | "wait" | "rush";
  since: number;
  left: number;
}

export interface Track {
  id: number;
  source: string;
  look: Look;
  body: string | undefined;
  spec: ShotSpec;
  owner: number;
  target: number;
  team: number;
  nth: number;
  live: boolean;
  age: number;
  hp: number;
  length: number;
  after: number;
  turn: Vector3;
  v: Vector3;
  pts: Knot[];
  off: Vector3;
  roll: number;
  dying: number;
  homing: number;
  prev: Vector3;
  now: Vector3;
  dir: Vector3;
  gear: Gear | null;
  step: Vector3;
  jolt: { at: number; k: number };
  boards: number[];
  keen: number;
  on: number;
  staged: boolean;
}
export type Course = Readonly<
  Pick<Track, "id" | "spec" | "prev" | "now" | "off" | "dir" | "v" | "age" | "live" | "team">
>;

export function gearOf({ phases }: ShotSpec, age: number): Gear | null {
  const i = phases?.findLastIndex((p) => p.from <= age) ?? -1;
  if (i < 0) return null;
  const [last, now, next] = [phases![i - 1], phases![i]!, phases![i + 1]];
  return {
    name:
      next && next.speed > now.speed * SURGE
        ? "wait"
        : last && now.speed > last.speed * SURGE
          ? "rush"
          : "swim",
    since: age - now.from,
    left: next ? next.from - age : Infinity,
  };
}

export function trackOf(s: Shot, off: Vector3, nth: number): Track {
  const p = new Vector3(s.x, s.y, s.z);
  return {
    id: s.id,
    source: s.source,
    look: s.spec.look,
    body: roundOf(s.source, s.spec.look),
    spec: s.spec,
    owner: s.owner,
    target: s.target,
    team: s.team,
    nth,
    live: true,
    age: s.age,
    hp: s.hp,
    length: s.length,
    after: s.mirroredLength,
    turn: new Vector3(s.prevX, s.prevY, s.prevZ),
    v: new Vector3(s.vx, s.vy, s.vz),
    pts: [],
    off,
    roll: 0,
    dying: 0,
    homing: s.tracking ? 1 : 0,
    prev: p.clone(),
    now: p,
    dir: new Vector3(s.vx, s.vy, s.vz).normalize(),
    gear: gearOf(s.spec, s.age),
    step: new Vector3(),
    jolt: { at: 0, k: 0 },
    boards: [],
    keen: 0,
    on: s.bearer,
    staged: false,
  };
}

export function trod(t: Track, keep: number): void {
  const [x, y, z] = [t.now.x + t.off.x, t.now.y + t.off.y, t.now.z + t.off.z];
  const last = t.pts.at(-1);
  const run = last ? last.run + Math.hypot(x - last.x, y - last.y, z - last.z) : 0;
  t.pts.push({ x, y, z, run });
  while (t.pts.length > keep) t.pts.shift();
}

type Aged = Pick<Shot, "spec" | "age">;
export const burning = ({ spec, age }: Aged): number =>
  Math.max(0.01, Math.min(1, age / 10, (spec.life - age) / 26));
export const shone = ({ spec, age }: Aged): number =>
  Math.max(0.05, Math.min(1, 0.3 + age / 9, (spec.life - age) / 8));
export const cladding = ({ spec, on }: Pick<Track, "spec" | "on">): boolean =>
  on >= 0 && spec.kind === "wall";
export const sized = ({ spec, age }: Pick<Track, "spec" | "age">): number =>
  (spec.radius / 2.6) * Math.min(1, 0.3 + age / 12);
