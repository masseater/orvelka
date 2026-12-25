import { Group, type Mesh } from "three/webgpu";
import type { Air, V } from "#/render/index.ts";
import { ST, type World } from "#/sim/index.ts";
import { SYSTEM, type Stage } from "#/tuning/index.ts";
import { boom, margin } from "./boom.ts";
import { SIDES } from "./border.ts";
import { REACH, RINGS, Tide, water } from "./tide.ts";

const HEART = 9;
const TOUCH = 0.12;
const PUSH = 0.06;
const BEAT = 15;

interface Ring {
  at: V;
  age: number;
  life: number;
  force: number;
}

export interface Graze {
  slot: number;
  at: V;
  way: V;
  speed: number;
}

export class Verge {
  private readonly stage: Stage;
  readonly group = new Group();
  readonly cordon = new Group();
  readonly margin: Mesh;
  readonly grazes: Graze[] = [];
  private readonly tide: Tide;
  private readonly swell: Mesh;
  private readonly lean = new Map<number, number>();
  private live: Ring[] = [];

  constructor(stage: Stage, air: Air) {
    this.stage = stage;
    this.tide = new Tide(stage.half);
    this.swell = water(stage, this.tide, air);
    this.margin = margin(stage, air);
    this.cordon.add(this.swell, boom(stage, this.tide, air));
    this.group.add(this.margin, this.cordon);
  }

  private strike(at: V, force: number): void {
    this.live.push({ at, age: 0, life: 30 + 16 * force, force });
    if (this.live.length > RINGS) this.live.shift();
  }

  tick(w: World, own: ReadonlySet<number>): void {
    const { half } = this.stage;
    const limit = half - SYSTEM.body.radius - TOUCH;
    this.tide.clock.value += 1 / 60;
    this.grazes.length = 0;
    this.tide.crew.forEach((v) => v.set(0, 0, 0, 0));
    let close = this.live.length > 0;
    w.fighters.forEach((f, i) => {
      if (f.state === ST.dead || f.state === ST.enter) return;
      this.tide.crew[i]!.set(f.x, f.y + HEART, f.z, own.has(f.slot) ? 1 : 0.62);
      if (Math.max(Math.abs(f.x), Math.abs(f.z)) > half - REACH) close = true;
      SIDES.forEach(([nx, nz], side) => {
        const key = f.slot * 4 + side;
        const into = f.vx * nx + f.vz * nz;
        const held = this.lean.get(key) ?? 0;
        if (f.x * nx + f.z * nz < limit || into < PUSH)
          return void this.lean.set(key, Math.max(0, held - 1));
        const at: V = [nx ? nx * half : f.x, f.y + HEART, nz ? nz * half : f.z];
        if (held === 0) {
          this.strike(at, Math.min(1, 0.45 + into / 4));
          this.grazes.push({ slot: f.slot, at, way: [-nx, 0, -nz], speed: into });
        } else if (w.frame % BEAT === 0) this.strike(at, 0.4);
        this.lean.set(key, BEAT);
      });
    });
    for (const r of this.live) r.age++;
    this.live = this.live.filter((r) => r.age < r.life);
    this.swell.visible = close;
  }

  frame(alpha: number): void {
    this.tide.rings.forEach((v, i) => {
      const r = this.live[i];
      const k = this.tide.force[i]!;
      if (!r) return void k.set(0, 1, 0, 0);
      const age = r.age + alpha;
      const fade = Math.max(0, 1 - age / r.life);
      v.set(...r.at, 3 + (26 + 34 * r.force) * (1 - 0.94 ** age));
      k.set(r.force * fade ** 1.4 * 1.15, 1.4 + 2.6 * r.force * (1 - fade) + 1.2 * r.force, 0, 0);
    });
  }

  clear(): void {
    this.live.length = 0;
    this.lean.clear();
  }
}
