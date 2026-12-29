import { clamp } from "#/math.ts";
import { groundAt, type Fighter, type World } from "#/sim/index.ts";
import { SYSTEM } from "#/tuning/index.ts";
import type { Dress } from "./dress.ts";
import { Feet, type FootMark, type Footing, type Rest } from "./feet.ts";
import type { Heading } from "./heading.ts";
import type { Kit } from "./kit.ts";
import type { Side } from "./leg.ts";
import type { Pose } from "./pose.ts";
import type { Plan } from "./posing.ts";

const BOTH = ["L", "R"] as const;
export const WALK = 0.46;
const PUSHED = 0.001;

export class Stand {
  foot: Footing = "plant";
  marks: FootMark[] = [];
  scrape = 0;
  readonly feet: Feet;
  readonly free: Record<Side, number> = { L: 1, R: 1 };
  private readonly at = { x: 0, z: 0 };
  private readonly kit: Kit;
  private readonly dress: Dress;
  private readonly heading: Heading;

  constructor(kit: Kit, dress: Dress, heading: Heading) {
    this.kit = kit;
    this.dress = dress;
    this.heading = heading;
    this.feet = new Feet(kit.body.legOf.L.far * 0.93, kit.style.stride, kit.style.chassis?.lift);
  }

  private pushed(f: Fighter): [x: number, z: number] {
    const [x, z] = [f.x - this.at.x - f.vx, f.z - this.at.z - f.vz];
    Object.assign(this.at, { x: f.x, z: f.z });
    const k = Math.hypot(f.kickX, f.kickZ);
    if (k < PUSHED) return [0, 0];
    const [ux, uz] = [f.kickX / k, f.kickZ / k];
    const far = clamp(x * ux + z * uz, 0, k / SYSTEM.move.recoilKeep);
    return [ux * far, uz * far];
  }

  tick(
    w: World,
    f: Fighter,
    goal: Pose,
    plan: Plan,
    {
      mode,
      step,
      span,
      jumped,
      frozen,
      floor,
    }: {
      mode: Footing;
      step: number | undefined;
      span: number | undefined;
      jumped: boolean;
      frozen: boolean;
      floor: number;
    },
  ): void {
    this.foot = mode;
    const { style, p, body } = this.kit;
    const { rest } = body;
    const { yaw, near, lag } = this.heading;
    const put = (s: Side): Rest => ({
      x: Math.abs(rest[`hip${s}`]!.x) + goal[`${s}x`],
      z: goal[`${s}z`],
      out: goal[`${s}k`],
      pitch: goal[`${s}p`],
    });
    const off = near - lag;
    const ground = {
      x: f.x + Math.sin(f.yaw) * off,
      y: f.y + Math.max(floor, -3),
      z: f.z + Math.cos(f.yaw) * off,
      yaw: yaw + p.spin,
      vx: f.vx,
      vz: f.vz,
      push: this.pushed(f),
      at: (x: number, z: number) => groundAt(w.stage, x, z, f.y + 2),
    };
    if (frozen && !this.feet.s.fresh) this.feet.hold(ground);
    else {
      this.feet.step(
        mode,
        ground,
        { L: put("L"), R: put("R") },
        { walk: WALK, span: span ?? plan.pace, slack: plan.slack, brisk: span !== undefined },
      );
      this.marks = this.feet.marks;
      this.scrape = this.feet.s.scrape;
      this.dress.stamp(2.2 * this.marks.length * style.gait.bob * (style.chassis?.tread ?? 1));
    }
    for (const s of BOTH) {
      const loose = mode === "free" || step === (s === "L" ? 1 : 2);
      const before = this.free[s];
      if (!frozen)
        this.free[s] = clamp(before + (loose ? 0.19 : mode === "ride" ? -0.22 : -0.4), 0, 1);
      if (jumped) this.free[s] = loose ? 1 : 0;
      const { x, y, z } = this.feet.s.sole[s];
      if (step !== undefined && !jumped && !loose && before > 0.6 && this.free[s] <= 0.6)
        this.marks.push({ side: s, hard: 0.8, x, y, z });
    }
  }
}
