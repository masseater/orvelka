import { clamp } from "#/math.ts";
import type { V } from "#/render/index.ts";
import { bySlot, groundAt, type SimEvent, type World } from "#/sim/index.ts";
import { WEAVE } from "./columns.ts";
import type { Kit } from "./kit.ts";

const SHINE = 20;
const RAISING = "fresnel.lift";

export class Pillars {
  private readonly kit: Kit;
  private list: { at: V; tall: number; team: number; t: number }[] = [];

  constructor(kit: Kit) {
    this.kit = kit;
  }

  hear(w: World, e: SimEvent): void {
    if (e.s !== RAISING) return;
    const { stage } = w;
    const g = groundAt(stage, e.x, e.z, e.y);
    this.list.push({
      at: [e.x, g, e.z],
      tall: e.y - g + 34,
      team: bySlot(w, e.b)?.team ?? 0,
      t: 0,
    });
    this.kit.skirt([e.x, g, e.z], 18, { stage, tall: 3.4, alpha: 0.65, life: 40 });
  }

  tick(): void {
    this.list = this.list.filter((c) => ++c.t < SHINE);
  }

  draw(alpha: number): void {
    const { columns, sides } = this.kit;
    for (const { at, tall, team, t } of this.list) {
      const k = clamp((t + alpha) / SHINE, 0, 1);
      const [x, y, z] = at;
      columns.put(
        [x, y - 4, z],
        [x, y + tall * Math.min(1, 0.35 + k * 3), z],
        4.2 * (1 - k) ** 0.7,
        sides.tone(team, 1.3),
        1.2 - k * 0.7,
        WEAVE.ringed,
        0.61,
      );
    }
  }

  clear(): void {
    this.list = [];
  }
}
