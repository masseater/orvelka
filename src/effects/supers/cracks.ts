import { clamp } from "#/math.ts";
import type { Kit } from "#/effects/kit.ts";
import type { V } from "#/render/index.ts";
import { groundAt } from "#/sim/index.ts";
import type { Stage } from "#/tuning/index.ts";

const DARK: V = [0.035, 0.028, 0.024];
const RAYS = 11;
const KNOTS = 8;
const OPEN = 5;
const FADE = 30;

interface Crack {
  rays: { x: number; y: number; z: number }[][];
  wide: number;
  life: number;
  age: number;
}

export class Cracks {
  private readonly kit: Kit;
  private list: Crack[] = [];

  constructor(kit: Kit) {
    this.kit = kit;
  }

  add(stage: Stage, [x, y, z]: V, far: number, wide: number, life: number): void {
    const { kit } = this;
    if (kit.wet([x, y, z])) return;
    const turn = kit.r(Math.PI);
    const rays = Array.from({ length: RAYS }, (_, n) => {
      let a = turn + ((n + kit.r(0.3)) / RAYS) * Math.PI * 2;
      const step = (far * kit.r(1.15, 0.6)) / KNOTS;
      const at = { x, z };
      return Array.from({ length: KNOTS }, (_k, i) => {
        if (i) {
          a += kit.r(0.42);
          at.x += Math.cos(a) * step;
          at.z += Math.sin(a) * step;
        }
        return { x: at.x, y: groundAt(stage, at.x, at.z, y + 6) + 0.3, z: at.z };
      });
    });
    const dry = rays.map((ray) => {
      const shore = ray.findIndex((p) => kit.wet([p.x, p.y, p.z]));
      return shore < 0 ? ray : ray.slice(0, shore);
    });
    this.list.push({ rays: dry.filter((ray) => ray.length > 1), wide, life, age: 0 });
  }

  tick(): void {
    this.list = this.list.filter((q) => ++q.age < q.life);
  }

  draw(alpha: number): void {
    for (const { rays, wide, life, age } of this.list) {
      const t = age + alpha - 1;
      const seen = clamp((life - t) / FADE, 0, 1);
      const open = clamp(t / OPEN, 0, 1);
      for (const ray of rays)
        this.kit.trails.add(
          ray,
          (u) => wide * (1 - u) ** 0.7 * open + 0.05,
          DARK,
          (u) => (u <= open ? seen * 0.95 : 0),
        );
    }
  }

  clear(): void {
    this.list = [];
  }
}
