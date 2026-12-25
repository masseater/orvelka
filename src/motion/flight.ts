import { Vector3 } from "three/webgpu";
import { TAU, clamp } from "#/math.ts";
import {
  alive,
  bySlot,
  legOf,
  meleeOf,
  spotAt,
  stageOf,
  stageTiming,
  type Fighter,
  type World,
} from "#/sim/index.ts";
import { leaveOf, type PathKind } from "#/tuning/index.ts";
import { ease, mix } from "./keyframes.ts";
import {
  armL,
  armR,
  flipped,
  legs,
  type Channel,
  type Part,
  type Pose,
  type Style,
} from "./pose.ts";
import { put, skid } from "./posing.ts";

export type Trick = "somersault" | "backflip" | "corkscrew" | "barrel" | "spin";
export const TRICKS: Partial<Record<PathKind, Trick>> = { over: "somersault", rise: "corkscrew" };

const ONWARD: ReadonlySet<PathKind> = new Set<PathKind>(["through", "over", "carry"]);
const AHEAD = [1, 4] as const;
const SOON = 3;
const SMOOTH = 0.5;
const LEAN = 2;
const CLOSE = 3;
const LEVELLED = 1.42;
const KICK = { speed: 1.6, gain: 1.5, rest: 7 };

const AFT: Part = {
  pitch: -0.56,
  waistX: 0.26,
  chestX: 0.42,
  headX: 0.05,
  ...legs([1.35, 0.7, -0.15, 0.24], [0.8, 1.2, 0.15, 0.28]),
  ...armR([-1.1, 0.36, -0.8]),
  ...armL([-1.25, 0.42, -0.55]),
};
const CLIMB: Part = {
  pitch: -0.1,
  waistX: -0.1,
  chestX: -0.26,
  headX: 0.25,
  ...legs([0.1, 0.2, 1.05, 0.06], [-0.2, 0.16, 1.05, 0.08]),
  ...armR([0.4, 0.3, -0.35]),
  ...armL([0.45, 0.34, -0.3]),
};
const DIVE: Part = {
  pitch: 0.34,
  waistX: 0.26,
  chestX: 0.24,
  headX: -0.55,
  ...legs([1.45, 1.85, 0.4, 0.22], [0.85, 1.75, 0.65, 0.24]),
  ...armR([-0.5, 1.15, -0.6]),
  ...armL([-0.5, 1.2, -0.55]),
};
const ASIDE: Part = {
  pitch: 0.12,
  roll: -0.88,
  yaw: 0.24,
  waistX: 0.06,
  waistZ: 0.18,
  chestX: 0.08,
  chestZ: 0.3,
  chestY: -0.2,
  headX: -0.1,
  headZ: 0.2,
  ...legs([1.0, 1.5, 0.4, 0.4, 0.2], [-0.02, 0.16, 0.98, 0.68, 0.1]),
  ...armR([0.2, 1.1, -0.5]),
  ...armL([-0.4, 0.6, -0.9]),
};
const ACROSS = [flipped(ASIDE), ASIDE] as const;
const BALLED: Part = {
  waistX: 0.42,
  chestX: 0.46,
  headX: 0.2,
  ...legs([1.7, 2.0, 0.6, 0.14], [1.5, 1.95, 0.6, 0.16]),
};
const SHEETS = ["sail", "sailUp", "sailBack"] as const;
const LEVEL: readonly Channel[] = [
  "pitch",
  "roll",
  "yaw",
  "waistX",
  "waistY",
  "waistZ",
  "chestX",
  "chestY",
  "chestZ",
  "headX",
  "headZ",
];

export class Flight {
  private readonly flow = new Vector3();
  private readonly lean = new Vector3();
  readonly kick = new Vector3();
  face: number | null = null;
  riding = false;
  private readonly at = new Vector3();
  private readonly pace = new Vector3();
  private rest = 0;

  private burst(f: Fighter, jumped: boolean): void {
    const now = new Vector3(f.x, f.y, f.z).sub(this.at);
    this.at.set(f.x, f.y, f.z);
    if (jumped) now.setScalar(0);
    this.kick.subVectors(now, this.pace);
    this.pace.copy(now);
    this.rest = Math.max(0, this.rest - 1);
    if (
      this.riding &&
      !jumped &&
      !f.hitstop &&
      !this.rest &&
      now.length() > KICK.speed &&
      this.kick.length() > KICK.gain
    )
      this.rest = KICK.rest;
    else this.kick.setScalar(0);
  }

  tick(w: World, f: Fighter, jumped: boolean, away: boolean): void {
    const d = f.meleeKey && f.meleePhase === 1 ? meleeOf(f)! : undefined;
    const s = stageOf(f);
    const leg = d && legOf(d, f.meleeStage);
    this.riding = !!leg;
    this.burst(f, jumped);
    if (!d || !s?.path || !leg) {
      this.face = null;
      this.flow.set(f.vx, f.vy, f.vz);
      this.lean.copy(this.flow);
      return;
    }
    const { at, past } = stageTiming(f);
    const clock = (k: number): number =>
      k < at ? ((k - at) * s.start) / at : ((k - at) * leaveOf(s)) / (past - at);
    const v = { x: f.vx, y: f.vy, z: f.vz };
    const end = leg.rows.at(-1)![0] - leg.hit;
    const under = clock(f.moveFrame) < end;
    if (under) {
      const [a, b] = AHEAD.map((k) => spotAt(w, f, leg, Math.min(end, clock(f.moveFrame + k)))) as [
        typeof v,
        typeof v,
      ];
      for (const c of ["x", "y", "z"] as const) v[c] = (b[c] - a[c]) / (AHEAD[1] - AHEAD[0]);
    }
    const was = this.flow.clone();
    if (jumped) this.flow.set(v.x, v.y, v.z);
    else this.flow.lerp(new Vector3(v.x, v.y, v.z), SMOOTH);
    this.lean
      .copy(this.flow)
      .addScaledVector(was.negate().add(this.flow), jumped || !under ? 0 : LEAN);
    const t = bySlot(w, f.moveTarget);
    const held = t?.grippedBy === f.slot;
    const soon = d.auto && f.moveFrame >= past - SOON && f.meleeStage + 1 < d.stages.length;
    const onward = held || (f.moveFrame > at && ONWARD.has(s.path.way) && !soon);
    const near = t && alive(t) && f.tracking ? t : { x: f.aimX, z: f.aimZ };
    const [dx, dz] = onward ? [v.x, v.z] : [near.x - f.x, near.z - f.z];
    if (s.path.spin) this.face = f.yaw;
    else if (Math.hypot(dx, dz) > (onward ? 1 : CLOSE))
      this.face = away && !onward ? Math.atan2(-dx, -dz) : Math.atan2(dx, dz);
    else this.face ??= f.yaw;
  }

  seen(yaw: number): Vector3 {
    const { x, y, z } = this.lean;
    const [s, c] = [Math.sin(yaw), Math.cos(yaw)];
    return new Vector3(x * c - z * s, y, x * s + z * c);
  }
}

const rigged = (part: Part, scene: Part): Part => ({
  ...part,
  ...Object.fromEntries(SHEETS.map((c) => [c, scene[c] ?? 0])),
});

export const haste = (v: Vector3): number => ease((v.length() - 0.5) / 2.6);

export function soar(p: Pose, v: Vector3, sole: number, size: number, { poses }: Style): void {
  const m = v.length();
  if (m < 0.01) return;
  const [x, y, z] = [v.x / m, v.y / m, v.z / m];
  const share: [Part, number][] = [
    [z > 0 ? poses.dash : rigged(AFT, poses.brake), z * z],
    [y > 0 ? rigged(CLIMB, poses.push) : rigged(DIVE, poses.reach), y * y],
    [rigged(ACROSS[x > 0 ? 1 : 0], poses.cruise), x * x],
  ];
  const sum: Part = {};
  for (const [part, k] of share)
    for (const c in part) sum[c as Channel] = (sum[c as Channel] ?? 0) + part[c as Channel]! * k;
  for (const c of LEVEL) sum[c] ??= 0;
  put(p, sum);
  p.pitch =
    Math.min(LEVELLED, p.pitch * mix(1, 1.18, clamp((m - 3) / 2.5, 0, 1))) * mix(1, 0.6, sole);
  if (sole && z < 0.5) put(p, skid({ x, z }, clamp(m / 4, 0.3, 0.9), size), sole);
}

export function tumble(p: Pose, name: Trick, u: number, side: 1 | -1): void {
  if (u <= 0) return;
  const turn = TAU * ease(u);
  const bell = Math.sin(clamp(u, 0, 1) * Math.PI);
  if (name === "corkscrew") p.screw += side * turn;
  else if (name === "spin") p.spin += side * turn;
  else if (name === "barrel") p.cart += side * turn;
  else {
    p.tumble += name === "somersault" ? -turn : turn;
    put(p, BALLED, bell);
  }
}
