import { clamp } from "#/math.ts";
import { groundAt, type Fighter, type World } from "#/sim/index.ts";
import type { Dress } from "./dress.ts";
import { Feet, type FootMark, type Footing, type Rest } from "./feet.ts";
import type { Heading } from "./heading.ts";
import type { Kit } from "./kit.ts";
import type { Side } from "./leg.ts";
import type { Pose } from "./pose.ts";
import type { Plan } from "./posing.ts";

const BOTH = ["L", "R"] as const;
export const WALK = 0.46;

export class Stand {
  foot: Footing = "plant";
  marks: FootMark[] = [];
  scrape = 0;
  readonly feet: Feet;
  readonly free: Record<Side, number> = { L: 1, R: 1 };
  private readonly kit: Kit;
  private readonly dress: Dress;
  private readonly heading: Heading;

  constructor(kit: Kit, dress: Dress, heading: Heading) {
    this.kit = kit;
    this.dress = dress;
    this.heading = heading;
    this.feet = new Feet(kit.body.legOf.L.far * 0.93, kit.style.stride, kit.style.chassis?.lift);
  }

  tick(
    w: World,
    f: Fighter,
    goal: Pose,
    plan: Plan,
    {
      mode,
      step,
      jumped,
      frozen,
      floor,
    }: {
      mode: Footing;
      step: number | undefined;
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
      at: (x: number, z: number) => groundAt(w.stage, x, z, f.y + 2),
    };
    if (frozen && !this.feet.s.fresh) this.feet.hold(ground);
    else {
      this.feet.step(mode, ground, { L: put("L"), R: put("R") }, WALK, plan.pace, plan.slack);
      this.marks = this.feet.marks;
      if (plan.slam)
        for (const side of BOTH) {
          const { x, y, z } = this.feet.s.sole[side];
          this.marks.push({ side, hard: 0.6, x, y, z });
        }
      this.scrape = this.feet.s.scrape;
      const tread = style.gait.bob * (style.chassis?.tread ?? 1);
      for (const m of this.marks) this.dress.stamp((m.hard > 0.5 ? 9 : 2.2) * tread);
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
