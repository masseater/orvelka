import { Quaternion, Vector3 } from "three/webgpu";
import { clamp } from "#/math.ts";
import { groundAt } from "#/sim/index.ts";
import type { V } from "#/render/index.ts";
import type { Stage } from "#/tuning/index.ts";

const FALL = 0.1;
const DRAG = 0.965;
const BOUNCE = 0.42;
const FADE = 16;
const NEAR = { gone: 9, whole: 30 };

export interface Scrap<Name extends string> {
  name: Name;
  at: Vector3;
  v: Vector3;
  q: Quaternion;
  axis: Vector3;
  spin: number;
  size: V;
  life: number;
}

interface Tray<Name extends string> {
  put(name: Name, at: Vector3, q: Quaternion, x: number, y?: number, z?: number): void;
}

export class Scraps<Name extends string> {
  private list: (Scrap<Name> & { age: number })[] = [];
  private readonly at = new Vector3();
  private readonly q = new Quaternion();

  add(s: Scrap<Name>): void {
    this.list.push({ ...s, age: 0 });
  }

  tick(stage: Stage): void {
    for (const p of this.list) {
      p.age++;
      p.v.multiplyScalar(DRAG).y -= FALL;
      p.at.add(p.v);
      p.q.premultiply(this.q.setFromAxisAngle(p.axis, p.spin));
      const floor = groundAt(stage, p.at.x, p.at.z, p.at.y + 4) + p.size[1] / 2;
      if (p.at.y > floor || p.v.y > 0) continue;
      p.at.y = floor;
      p.v.set(p.v.x * 0.6, -p.v.y * BOUNCE, p.v.z * 0.6);
      p.spin *= 0.6;
    }
    this.list = this.list.filter((p) => p.age < p.life);
  }

  draw(tray: Tray<Name>, alpha: number, eye: Vector3): void {
    const back = alpha - 1;
    for (const { name, at, v, q, axis, spin, size, age, life } of this.list) {
      this.at.copy(at).addScaledVector(v, back);
      const clear = (this.at.distanceTo(eye) - NEAR.gone) / (NEAR.whole - NEAR.gone);
      const k = clamp(Math.min((life - age) / FADE, clear), 0.01, 1);
      tray.put(
        name,
        this.at,
        this.q.setFromAxisAngle(axis, spin * back).multiply(q),
        size[0] * k,
        size[1] * k,
        size[2] * k,
      );
    }
  }

  clear(): void {
    this.list = [];
  }
}
