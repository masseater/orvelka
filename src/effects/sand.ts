import { clamp } from "#/math.ts";
import { groundAt } from "#/sim/index.ts";
import type { Stage } from "#/tuning/index.ts";
import { billow, type Curl } from "./billow.ts";
import type { Kit } from "./kit.ts";

const LIFE = 30;
const FADE = 4;
const CURL: Curl = { ahead: [0.06, 0.42, 0.7], up: [0.6, 1.16, 1.12], sink: 0.4 };

export interface Keel {
  x: number;
  y: number;
  z: number;
  dx: number;
  dz: number;
  wide: number;
  tall: number;
  lead: number;
  deep: readonly [number, number];
}

interface Row extends Keel {
  low: [number, number];
  run: number;
  age: number;
  lit: number;
}

export class Sand {
  private readonly kit: Kit;
  private readonly beds = new Map<number, Row[]>();

  constructor(kit: Kit) {
    this.kit = kit;
  }

  tick(stage: Stage, slot: number, now: Keel | null): void {
    let rows = this.beds.get(slot);
    if (!rows) this.beds.set(slot, (rows = []));
    for (const r of rows) r.age++;
    while (rows[0] && rows[0].age > LIFE) rows.shift();
    if (!now) return;
    const keel = { ...now, x: now.x + now.dx * now.lead, z: now.z + now.dz * now.lead };
    const last = rows.at(-1);
    const gone = last ? Math.hypot(keel.x - last.x, keel.z - last.z) : 0;
    if (gone > 14 || (last && last.age > 1)) rows.length = 0;
    if (!rows.length && Math.max(...keel.deep) < 0.05) return;
    const low = ([1, -1] as const).map((s) =>
      groundAt(
        stage,
        keel.x + keel.dz * s * (keel.wide + 3),
        keel.z - keel.dx * s * (keel.wide + 3),
        keel.y + 3,
      ),
    ) as [number, number];
    rows.push({
      ...keel,
      low,
      run: (rows.at(-1)?.run ?? slot * 71) + gone,
      age: 0,
      lit: this.kit.lit(stage, keel.x, low[0], keel.z),
    });
  }

  draw(slot: number, alpha: number): void {
    const rows = this.beds.get(slot);
    if (!rows || rows.length < 3) return;
    const { air, arcs, dust } = this.kit;
    ([1, -1] as const).forEach((s, i) => {
      if (!rows.some((r) => r.deep[i]! > 0.04)) return;
      const crests = rows.map((r, n) => {
        const age = r.age + alpha;
        const deep = r.deep[i]!;
        const t = clamp(age / LIFE, 0, 1);
        return {
          x: r.x,
          z: r.z,
          way: [r.dz * s, -r.dx * s] as const,
          low: r.low[i]! - 0.3,
          lit: r.lit,
          run: r.run,
          worn: 1 - t,
          flop: 0.4 + 0.9 * t,
          tall: r.tall * deep * (1 - Math.exp(-age / (1.4 + r.tall * 0.4))) * (1 - 0.62 * t * t),
          out: r.wide + r.tall * 1.7 * deep * (1 - Math.exp(-age / 12)),
          alpha:
            clamp(deep * 2.4, 0, 1) *
            clamp(n / FADE, 0, 1) *
            clamp((rows.length - 1 - n) / 2, 0, 1),
        };
      });
      billow(arcs, air, crests, CURL, dust, (slot * 0.37 + i * 0.53) % 7);
    });
  }

  clear(): void {
    this.beds.clear();
  }
}
