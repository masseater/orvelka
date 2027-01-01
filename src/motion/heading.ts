import { clamp, wrap } from "#/math.ts";
import { ST, groundAt, meleeOf, stageOf, type Fighter, type World } from "#/sim/index.ts";
import type { Base } from "./body.ts";
import { ease } from "./keyframes.ts";
import type { Way } from "./posing.ts";

const DT = 1 / 60;
const CATCH = 7;
const LEANS = 0.008;

export class Heading {
  yaw = 0;
  near = 0;
  lag = 0;
  curl = 0;
  way: Way = { x: 0, z: 0 };
  private yawV = 0;
  private faced = 0;
  private bent = 0;
  private pace = 0;
  private ground = 0;
  private readonly at = { x: 0, y: 0, z: 0 };

  leap(f: Fighter): number {
    const pace = Math.hypot(f.vx, f.vy, f.vz);
    const beyond =
      Math.hypot(f.x - this.at.x, f.y - this.at.y, f.z - this.at.z) - Math.max(this.pace, pace);
    Object.assign(this.at, { x: f.x, y: f.y, z: f.z });
    this.pace = pace;
    return beyond;
  }

  start(f: Fighter): void {
    this.yaw = f.yaw;
    this.yawV = 0;
    this.faced = f.yaw;
    this.bent = Math.atan2(f.vx, f.vz);
    this.curl = 0;
  }

  turn(f: Fighter, face: number | null, still: boolean): void {
    if (f.grip?.how === "swing" || (f.meleePhase === 1 && stageOf(f)?.path?.spin))
      this.yaw += wrap(f.yaw - this.faced);
    this.faced = f.yaw;
    if (!still) this.steer(f, face);
  }

  private steer(f: Fighter, face: number | null): void {
    const w0 =
      face !== null
        ? 44
        : f.state === ST.guard || f.state === ST.step
          ? 38
          : f.state === ST.ground || f.state === ST.land
            ? 22
            : 30;
    const x = wrap(this.yaw - (face ?? f.yaw));
    const e = Math.exp(-w0 * DT);
    const k = this.yawV + w0 * x;
    this.yawV = (this.yawV - w0 * k * DT) * e;
    this.yaw += (x + k * DT) * e - x;
  }

  aim(f: Fighter, t: Fighter | undefined, enters: boolean): void {
    const rises = f.state === ST.ukemi || f.state === ST.getUp;
    if (rises && !enters) return;
    const front = t && rises ? Math.atan2(t.x - f.x, t.z - f.z) : f.yaw;
    const [s, c] = [Math.sin(front), Math.cos(front)];
    this.way = { x: f.dirX * c - f.dirZ * s, z: f.dirX * s + f.dirZ * c };
  }

  linger(f: Fighter, jumped: boolean): void {
    const s = f.meleePhase === 1 ? meleeOf(f)?.stages[f.meleeStage] : undefined;
    if (jumped) this.lag = 0;
    else if (s?.path?.way === "through" && f.hitsLanded > 0 && f.moveFrame >= s.start)
      this.lag = Math.hypot(f.vx, f.vz) * (1 - ease((f.moveFrame - s.start) / CATCH));
    else this.lag *= 0.6;
  }

  place(f: Fighter): Base {
    const back = this.lag / Math.max(0.01, Math.hypot(f.vx, f.vz));
    return {
      x: f.x + (Math.sin(this.yaw) * this.near - f.vx * back),
      y: f.y,
      z: f.z + (Math.cos(this.yaw) * this.near - f.vz * back),
      yaw: this.yaw,
    };
  }

  floor(w: World, f: Fighter, at: Base, jumped: boolean): number {
    const under = groundAt(w.stage, at.x, at.z, f.y + 2) - at.y;
    this.ground = jumped ? under : Math.min(under, this.ground + 2 + Math.abs(f.vy));
    return f.grounded ? under : this.ground;
  }

  bank(f: Fighter, speed: number): void {
    const way = Math.atan2(f.vx, f.vz);
    const banks =
      f.state === ST.rise ||
      f.state === ST.fall ||
      (f.meleeKey !== "" && f.stateFrame > 1 && !f.meleeStage && !f.hitsLanded);
    const turn = speed > 0.9 && banks ? clamp(wrap(way - this.bent), -0.06, 0.06) : 0;
    this.bent = way;
    this.curl += clamp((turn - this.curl) * 0.22, -LEANS, LEANS);
  }
}
