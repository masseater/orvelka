import { type Group, PointLight } from "three/webgpu";
import type { V } from "./air.ts";

interface Lamp {
  at: V;
  color: V;
  power: number;
  life: number;
  age: number;
}

const COUNT = 3;

export class Lamps {
  private readonly lights: PointLight[];
  private list: Lamp[] = [];

  constructor(group: Group) {
    this.lights = Array.from({ length: COUNT }, () => {
      const l = new PointLight(0xffffff, 0, 130, 2);
      l.position.set(0, -500, 0);
      group.add(l);
      return l;
    });
  }

  flash(at: V, color: V, power: number, life: number): void {
    this.list.push({ at, color, power, life, age: 0 });
  }

  tick(): void {
    for (const l of this.list) l.age++;
    this.list = this.list.filter((l) => l.age < l.life);
  }

  write(alpha: number): void {
    const force = (l: Lamp): number => l.power * Math.max(0, 1 - (l.age - 1 + alpha) / l.life) ** 1.7;
    const best = this.list.map((l) => ({ l, k: force(l) })).sort((a, b) => b.k - a.k);
    this.lights.forEach((light, i) => {
      const b = best[i];
      light.intensity = b ? b.k : 0;
      if (!b) return;
      light.position.set(...b.l.at);
      light.color.setRGB(...b.l.color);
    });
  }

  clear(): void {
    this.list.length = 0;
  }
}
