import { Euler, Matrix4, Quaternion, Vector3, type Bone } from "three/webgpu";
import { TAU, clamp, wrap } from "#/math.ts";
import { ST, type Fighter, type World } from "#/sim/index.ts";
import type { Base, Body } from "./body.ts";
import { ease, mix, sample, settle } from "./keyframes.ts";

export type Reeling = readonly (readonly [at: number, turns: number, up: number])[];
export interface Reel {
  at: number;
  v: number;
  up: number;
}

const BARS = ["barFL", "barFR", "barBL", "barBR"] as const;
export type Bar = (typeof BARS)[number];

const DT = 1 / 60;
const UP = new Vector3(0, 1, 0);
const NIL = 0.0001;
const MOST = 3;
const UNWIND = 210;
export const REVERSE = 4;
const PAY = 0.16;
const EDGE = [2.4, 6.3] as const;
const DRIVE = 14;
const RUN = 7;
const TURBINE = 0.2;
const DROOP = -0.1;
const HANG: Record<
  "F" | "B",
  { way: readonly [number, number, number]; face: readonly [number, number, number] }
> = {
  F: { way: [0.56, -0.64, -0.52], face: [0.7, 0.7, 0.1] },
  B: { way: [0.3, -0.7, -0.65], face: [0.3, 0.7, -0.6] },
};
const LAG: Record<Bar, number> = { barFL: 0.94, barFR: 1.08, barBL: 1, barBR: 1.17 };

interface Spoke {
  bone: Bone;
  way: Vector3;
  up: Quaternion;
  lag: number;
  x: number;
  vx: number;
  z: number;
  vz: number;
}

const frame = (way: Vector3, face: Vector3): Quaternion => {
  const z = face.clone().addScaledVector(way, -face.dot(way)).normalize();
  return new Quaternion().setFromRotationMatrix(
    new Matrix4().makeBasis(way.clone().cross(z), way, z),
  );
};

export const barWay = (bar: Bar): { way: Vector3; face: Vector3 } => {
  const hang = HANG[bar[3] as "F" | "B"];
  const way = new Vector3(...hang.way).normalize();
  const face = new Vector3(...hang.face);
  if (bar[4] === "R") for (const v of [way, face]) v.x *= -1;
  return { way, face: face.addScaledVector(way, -face.dot(way)).normalize() };
};

function raised(bar: Bar): Quaternion {
  const { way, face } = barWay(bar);
  const out = new Vector3(bar[4] === "L" ? 1 : -1, DROOP, bar[3] === "F" ? 1 : -1).normalize();
  return frame(out, UP).multiply(frame(way, face).invert());
}

const push = (a: number): number => (15 * a) / (1 + 8 * Math.abs(a));

export function reelAt(keys: Reeling, t: number): Reel | undefined {
  if (t >= keys.at(-2)![0]) return undefined;
  const at = sample(keys, 1, t);
  return { at: at * TAU, v: (at - sample(keys, 1, t - 1)) * TAU, up: sample(keys, 2, t) };
}

export class Winch {
  private readonly body: Body;
  rate = 0;
  private angle = 0;
  private lift = 0;
  private drum = 0;
  private wound = 0;
  private claw = 1;
  private home: number | null = null;
  private goal: number | null = null;
  private readonly spokes: Record<Bar, Spoke>;
  private readonly coils: Bone[];
  private readonly at = new Vector3();
  private readonly v = new Vector3();

  constructor(body: Body) {
    this.body = body;
    const { bones } = body.rig;
    this.coils = [1, 2, 3].map((n) => bones[`coil${n}`]!);
    this.spokes = Object.fromEntries(
      BARS.map((n): [Bar, Spoke] => [
        n,
        {
          bone: bones[n]!,
          way: barWay(n).way,
          up: raised(n),
          lag: LAG[n],
          x: 0,
          vx: 0,
          z: 0,
          vz: 0,
        },
      ]),
    ) as Record<Bar, Spoke>;
  }

  tick(w: World, f: Fighter, reel: Reel | undefined, still: boolean, jumped: boolean): void {
    const count = this.count(f);
    const cast = w.shots.some((o) => !o.dead && o.owner === f.slot && o.spec.look === "hook");
    this.claw = jumped ? +!cast : clamp(this.claw + (cast ? -1 : 0.1), 0, 1);
    if (jumped) {
      Object.assign(this, { angle: 0, rate: 0, lift: 0, home: null, goal: null, wound: count });
      for (const n of BARS) Object.assign(this.spokes[n], { x: 0, vx: 0, z: 0, vz: 0 });
    }
    if (still) return;
    if (!reel) this.goal = null;
    const was = this.angle;
    if (reel) this.driven(reel);
    else this.free();
    const by = this.angle - was;
    const pay = clamp(count - this.wound, -PAY, PAY);
    this.wound += pay;
    const boat = f.state === ST.morph ? TURBINE + 0.08 * Math.hypot(f.vx, f.vz) : 0;
    this.drum = wrap(
      this.drum +
        (Math.abs(by) > 0.02 ? by * 1.5 : -TAU * pay) +
        (f.mode === REVERSE ? 0.2 : 0) -
        boat,
    );
    const lap = wrap(this.angle) - this.angle;
    this.angle += lap;
    if (this.home !== null) this.home += lap;
  }

  private count(f: Fighter): number {
    if (f.mode === REVERSE) return Math.min(MOST, f.modeLeft / UNWIND);
    const a = f.action;
    if (a?.id === "capstan.super")
      return f.moveFrame < a.start
        ? MOST * ease((f.moveFrame - 4) / (a.start - 6))
        : MOST - ((f.moveFrame - a.start) / 9 + 1) * (MOST / 8);
    const more =
      a?.mode && "wind" in a.mode && f.moveFrame < a.start
        ? ease((f.moveFrame - 3) / (a.start - 3))
        : 0;
    return clamp(f.mode + more, 0, MOST);
  }

  private driven(reel: Reel): void {
    const last =
      this.goal !== null && Math.abs(reel.at - this.goal - reel.v) < 0.5
        ? this.goal
        : reel.at - reel.v;
    const x = wrap(this.angle - last);
    const [gap, v] = settle(x, (this.rate - reel.v) * 60, DRIVE, 0.9);
    this.angle += gap - x + reel.at - last;
    this.rate = reel.v + v * DT;
    this.goal = reel.at;
    this.lift += clamp(reel.up - this.lift, -0.1, 0.24);
    this.home = null;
  }

  private free(): void {
    const v = this.rate * 60;
    if (this.home === null) {
      const need = Math.abs(v) / RUN;
      this.home =
        Math.abs(v) < 0.6
          ? Math.round(this.angle / TAU) * TAU
          : v < 0
            ? Math.floor((this.angle - need) / TAU) * TAU
            : Math.ceil((this.angle + need) / TAU) * TAU;
    }
    const [gap, next] = settle(this.angle - this.home, v, RUN, 0.98);
    this.angle = this.home + gap;
    this.rate = next * DT;
    this.lift += clamp(ease((Math.abs(gap) - 0.25) / 0.9) - this.lift, -0.07, 0.16);
  }

  pose(base: Base, still: boolean, jumped: boolean): void {
    const { bones } = this.body.rig;
    const root = bones["root"]!;
    root.updateMatrix();
    const at = this.body
      .spot("waist")
      .applyMatrix4(root.matrix)
      .applyAxisAngle(UP, base.yaw)
      .add(new Vector3(base.x, base.y, base.z));
    if (jumped) {
      this.at.copy(at);
      this.v.set(0, 0, 0);
    }
    if (!still) {
      const v = at.clone().sub(this.at);
      const a = v.clone().sub(this.v).applyAxisAngle(UP, -base.yaw);
      this.at.copy(at);
      this.v.copy(v);
      if (!jumped)
        for (const n of BARS) {
          const s = this.spokes[n];
          const side = Math.sign(s.way.x);
          s.vx += push(a.z) - push(a.y) * 0.8;
          s.vz -= push(a.x) + push(a.y) * 0.35 * side;
          [s.x, s.vx] = settle(s.x, s.vx, 7 * s.lag, 0.24);
          [s.z, s.vz] = settle(s.z, s.vz, 7.6 * s.lag, 0.26);
          s.x = clamp(s.x, -0.4, 0.6);
          s.z = clamp(s.z, -0.4, 0.4);
        }
    }
    bones["bars"]!.quaternion.setFromAxisAngle(UP, this.angle);
    this.turn();
    const ring = bones["bars"]!.quaternion;
    const back = ring.clone().invert();
    const free = 1 - 0.85 * this.lift;
    for (const n of BARS) {
      const s = this.spokes[n];
      const sway = new Quaternion().setFromEuler(new Euler(s.x * free, 0, s.z * free));
      s.bone.quaternion
        .copy(back)
        .multiply(sway)
        .multiply(ring)
        .multiply(new Quaternion().slerp(s.up, ease(this.lift)));
    }
    bones["grapple"]!.scale.setScalar(this.claw < 0.05 ? NIL : ease(this.claw));
    this.coils.forEach((bone, i) => {
      const k = clamp(this.wound - i, 0, 1);
      bone.scale.setScalar(k < 0.02 ? NIL : mix(0.74, 1, ease(k)));
    });
  }

  turn(boat = 0): void {
    const { barrel, bars } = this.body.rig.bones;
    barrel!.quaternion.setFromAxisAngle(UP, this.drum);
    if (boat) bars!.quaternion.multiply(new Quaternion().setFromAxisAngle(UP, this.angle * boat));
  }

  get load(): number {
    return this.wound;
  }

  edge(n: Bar): { bone: string; root: [number, number, number]; tip: [number, number, number] } {
    const { way } = this.spokes[n];
    return {
      bone: `@${n}`,
      root: way.clone().multiplyScalar(EDGE[0]).toArray(),
      tip: way.clone().multiplyScalar(EDGE[1]).toArray(),
    };
  }
}
