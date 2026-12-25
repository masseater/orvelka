import type { Fighter } from "#/sim/index.ts";
import type { ActionDef } from "#/tuning/index.ts";

const ASLANT = 0.1;

export class Tack {
  private side: 1 | -1 = 1;
  private action: ActionDef | null = null;
  private frame = 0;

  tick(f: Fighter, foe: Fighter | undefined): 1 | -1 {
    const begun = f.action !== this.action || f.moveFrame < this.frame;
    this.action = f.action;
    this.frame = f.moveFrame;
    if (!begun) return this.side;
    if (f.action?.glide?.toward !== "lever" || !foe) return (this.side = 1);
    const [x, z] = [foe.x - f.x, foe.z - f.z];
    const across = (f.dirX * z - f.dirZ * x) / Math.max(1, Math.hypot(x, z));
    return (this.side = across < -ASLANT ? -1 : 1);
  }
}
