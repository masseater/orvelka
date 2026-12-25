import { clamp } from "#/math.ts";
import type { Air, V } from "#/render/index.ts";
import { groundAt } from "#/sim/index.ts";
import type { Stage } from "#/tuning/index.ts";
import { billow, type Curl } from "./billow.ts";
import type { Arcs } from "./trails.ts";

const TURN = 30;
const STEP = 3.2;
const CURL: Curl = {
  ahead: [0.3, 0.8, 1.15],
  up: [0.62, 1.2, 1.1],
  sink: 0.5,
  shade: (v) => 0.46 + 0.92 * Math.min(1, v * 1.4),
};
const WAY = Array.from({ length: TURN + 1 }, (_, i) => {
  const u = ((i % TURN) / TURN) * Math.PI * 2;
  return {
    i: i % TURN,
    way: [Math.sin(u), Math.cos(u)] as const,
    run: Math.abs((2 * i) / TURN - 1) * Math.PI,
  };
});

export interface SurgeOptions {
  stage: Stage;
  from: number;
  tall: number;
  life: number;
  alpha: number;
  drag: number;
  tint: V;
  lit: number;
  wet?: number;
}

interface Wave extends SurgeOptions {
  at: V;
  far: number;
  age: number;
  seed: number;
  low: number[];
  lump: number[];
}

export class Surge {
  private waves: Wave[] = [];

  add(at: V, far: number, o: SurgeOptions, dice: () => number): void {
    const [a, b] = [dice() * 6.3, dice() * 6.3];
    const lump: number[] = [];
    const low: number[] = [];
    for (let i = 0; i < TURN; i++) {
      const u = (i / TURN) * Math.PI * 2;
      const jag = (dice() - 0.5) * (o.wet ? 0.62 : 0.16);
      lump.push(1 + 0.2 * Math.sin(u * 3 + a) + 0.14 * Math.sin(u * 5 + b) + jag);
      const g = groundAt(
        o.stage,
        at[0] + Math.sin(u) * far * 0.8,
        at[2] + Math.cos(u) * far * 0.8,
        at[1] + STEP,
      );
      low.push(Math.abs(g - at[1]) < STEP ? g : at[1]);
    }
    this.waves.push({ ...o, at, far, age: 0, seed: dice() * 7, low, lump });
  }

  tick(): void {
    for (const w of this.waves) w.age++;
    this.waves = this.waves.filter((w) => w.age < w.life);
  }

  draw(arcs: Arcs, air: Air, part: number): void {
    for (const {
      at,
      age: ticks,
      life,
      from,
      far,
      drag,
      tall: most,
      low,
      lump,
      lit,
      tint,
      seed,
      alpha,
      wet = 0,
    } of this.waves) {
      const age = ticks + part;
      const t = clamp(age / life, 0, 1);
      const out = from + (far - from) * (1 - drag ** age);
      const flop = 0.35 + 0.9 * t;
      const high = most * (1 - Math.exp(-age / 1.7)) * (1 - 0.72 * t * t);
      const crests = WAY.map(({ i, way, run }) => {
        const tall = high * lump[i]!;
        return {
          x: at[0],
          z: at[2],
          way,
          out: out * (0.94 + 0.06 * lump[i]!) - tall * 0.7,
          low: low[i]! - 0.25,
          tall,
          flop,
          lit,
          run: run * far,
          wet,
          worn: 1 - t,
          alpha: alpha * clamp((1 - t) * 2.4, 0, 1),
        };
      });
      billow(arcs, air, crests, CURL, tint, seed);
    }
  }

  clear(): void {
    this.waves.length = 0;
  }
}
