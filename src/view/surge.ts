import { type Stage, groundAt } from "../sim/stage.ts";
import type { Air, V } from "./air.ts";
import { clamp } from "./keys.ts";
import { ARC, type Arcs } from "./trails.ts";

const TURN = 30;
const LANES = 7;
const STEP = 3.2;

export interface SurgeOptions {
  stage: Stage;
  from: number;
  tall: number;
  life: number;
  alpha: number;
  drag: number;
  tint: V;
  lit: number;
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
      lump.push(1 + 0.2 * Math.sin(u * 3 + a) + 0.14 * Math.sin(u * 5 + b) + (dice() - 0.5) * 0.16);
      const g = groundAt(o.stage, at[0] + Math.sin(u) * far * 0.8, at[2] + Math.cos(u) * far * 0.8, at[1] + STEP);
      low.push(Math.abs(g - at[1]) < STEP ? g : at[1]);
    }
    this.waves.push({ ...o, at, far, age: 0, seed: dice() * 7, low, lump });
  }

  tick(): void {
    for (const w of this.waves) w.age++;
    this.waves = this.waves.filter((w) => w.age < w.life);
  }

  draw(arcs: Arcs, air: Air, alpha: number): void {
    const [sx, sy, sz] = air.dir;
    for (const w of this.waves) {
      const age = w.age + alpha;
      const t = clamp(age / w.life, 0, 1);
      const out = w.from + (w.far - w.from) * (1 - w.drag ** age);
      const flop = 0.35 + 0.9 * t;
      const tall = w.tall * (1 - Math.exp(-age / 1.7)) * (1 - 0.72 * t * t);
      const way = (row: number): readonly [number, number] => {
        const u = ((row % TURN) / TURN) * Math.PI * 2;
        return [Math.sin(u), Math.cos(u)];
      };
      arcs.sheet(TURN + 1, LANES, (row, v) => {
        const [i, u] = [row % TURN, 1 - v];
        const [x, z] = way(row);
        const h = tall * w.lump[i]!;
        const [b, c, d] = [3 * u * u * v, 3 * u * v * v, v * v * v];
        const o = out * (0.94 + 0.06 * w.lump[i]!) - h * 0.7 + h * (b * 0.3 + c * 0.8 + d * (1.15 + flop));
        return [w.at[0] + x * o, w.low[i]! - 0.25 + h * (b * 0.62 + c * 1.2 + d * (1.1 - 0.5 * flop)), w.at[2] + z * o];
      }, (row, v) => {
        const u = 1 - v;
        const [x, z] = way(row);
        const [p, q, r] = [3 * u * u, 6 * u * v, 3 * v * v];
        const across = p * 0.3 + q * 0.5 + r * (0.35 + flop);
        const up = p * 0.62 + q * 0.58 + r * (-0.1 - 0.5 * flop);
        const long = Math.hypot(across, up) || 1;
        const [r0, g0, b0] = air.paint(w.tint, w.lit, (-up * (x * sx + z * sz) + across * sy) / long);
        const k = 0.46 + 0.92 * Math.min(1, v * 1.4);
        return [r0 * k, g0 * k, b0 * k];
      }, ARC.sand, w.seed, () => w.alpha * clamp((1 - t) * 2.4, 0, 1), { run: (row) => Math.abs((2 * row) / TURN - 1) * Math.PI * w.far, worn: () => 1 - t });
    }
  }

  clear(): void {
    this.waves.length = 0;
  }
}
