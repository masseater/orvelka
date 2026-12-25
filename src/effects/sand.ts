import { clamp } from "#/math.ts";
import { share } from "#/mech/index.ts";
import type { Actor } from "#/motion/index.ts";
import { ST, groundAt, meleeOf, spec, type Fighter } from "#/sim/index.ts";
import { SYSTEM, type Stage } from "#/tuning/index.ts";
import { billow, type Curl } from "./billow.ts";
import { caught, charging, sliding, soaring } from "./fighters.ts";
import type { Kit } from "./kit.ts";

const LIFE = 30;
const FADE = 4;
const SURF = 0.15;
const FLECK = 6;
const GLIDE = { wide: 1.3, tall: 2.9, lead: 5 };
const PLOUGH = { wide: 2.6, tall: 5.4, lead: 7 };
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
  wet: number;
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
    const wet = this.kit.lapped([keel.x, Math.min(...low), keel.z]);
    const run = (rows.at(-1)?.run ?? slot * 71) + gone;
    const beat = Math.floor(run / FLECK);
    if (wet > 0.5 && beat !== Math.floor((run - gone) / FLECK))
      this.fling(stage, keel, beat % 2 ? 1 : -1);
    rows.push({
      ...keel,
      low,
      wet,
      run,
      age: 0,
      lit: this.kit.lit(stage, keel.x, low[0], keel.z),
    });
  }

  private fling(stage: Stage, { x, z, dx, dz, wide, tall, deep }: Keel, s: number): void {
    const k = Math.max(...deep);
    this.kit.spume([x + dz * s * wide, 0.6, z - dx * s * wide], 1, {
      stage,
      way: [dz * s * 0.6 + dx * 0.3, 0.55, dz * 0.3 - dx * s * 0.6],
      speed: (0.7 + 0.16 * tall) * k,
      size: (0.7 + 0.22 * tall) * k,
      life: 26,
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
          wet: r.wet,
          worn: 1 - t,
          flop: 0.4 + 0.9 * t,
          tall:
            r.tall *
            (1 + SURF * r.wet) *
            deep *
            (1 - Math.exp(-age / (1.4 + r.tall * 0.4))) *
            (1 - 0.62 * t * t),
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

export function keel(f: Fighter, a: Actor, g: number): Keel | null {
  const v = Math.hypot(f.vx, f.vz);
  const at = { x: f.x, y: f.y, z: f.z };
  if (f.state === ST.morph) {
    const k =
      clamp(1 - (f.y - g) / 15, 0, 1) ** 0.8 * share(f.fold / SYSTEM.morph.foldFrames, [0.4, 1]);
    const { helm } = a.motion;
    const lean = clamp(helm?.lean ?? 0, -1, 1);
    return {
      ...at,
      dx: Math.sin(f.yaw),
      dz: Math.cos(f.yaw),
      wide: (helm?.hull.wide ?? 4) * 0.42,
      tall: 5,
      lead: 0,
      deep: [k * (1 + 0.7 * Math.max(0, -lean)), k * (1 + 0.7 * Math.max(0, lean))],
    };
  }
  if (caught(f) && v > 0.45)
    return {
      ...at,
      dx: f.vx / v,
      dz: f.vz / v,
      wide: 1.6,
      tall: 3.6,
      lead: 2.5,
      deep: [clamp(v / 1.5, 0, 1), clamp(v / 1.5, 0, 1)],
    };
  if (a.motion.scrape > 0.35 && f.grounded && v > 0.12 && v < 1.3) {
    const k = clamp(v / 0.7, 0, 1);
    return {
      ...at,
      dx: f.vx / v,
      dz: f.vz / v,
      wide: 1.2,
      tall: 1 + 1.4 * k,
      lead: 2.2,
      deep: [k, k],
    };
  }
  const circling = charging(f) && meleeOf(f)!.around[0] ? f.meleeSide : 0;
  if (
    v < 1.2 ||
    !((f.state === ST.dash && f.stateFrame > 2) || soaring(f) || charging(f) || sliding(f))
  )
    return null;
  const k = clamp(1 - (f.y - g) / 13, 0, 1) * clamp((v - 1.1) / 1.1, 0, 1);
  const ploughing = f.state === ST.dash && f.grounded === 1 && spec(f).crawler;
  return {
    ...at,
    ...(ploughing ? PLOUGH : GLIDE),
    dx: f.vx / v,
    dz: f.vz / v,
    deep: [k * (1 - 0.45 * circling), k * (1 + 0.45 * circling)],
  };
}
