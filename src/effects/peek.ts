import {
  cameraPosition,
  clamp,
  dot,
  float,
  int,
  length,
  max,
  mix,
  smoothstep,
  uniform,
  uniformArray,
} from "three/tsl";
import { Vector3 } from "three/webgpu";
import { f1, f3, power, type F1, type F3 } from "#/render/index.ts";

export const CREW = 17;

export class Peek {
  private readonly spot = uniform(new Vector3());
  private readonly open = uniform(0);
  private readonly veiled = Array.from({ length: CREW }, () => 0);
  private readonly veils = uniformArray<"float">(this.veiled, "float");

  at(p: { x: number; y: number; z: number } | null): void {
    this.open.value = p ? 1 : 0;
    if (p) this.spot.value.set(p.x, p.y + 9, p.z);
  }

  veil(slot: number, k: number): void {
    this.veiled[slot + 1] = k;
  }

  shown(slot: number): number {
    return (1 - this.veiled[slot + 1]!) ** 2;
  }

  whole(): () => void {
    const [open, veiled] = [this.open.value, [...this.veiled]];
    this.open.value = 0;
    this.veiled.fill(0);
    return () => {
      this.open.value = open;
      veiled.forEach((k, i) => (this.veiled[i] = k));
    };
  }

  kept(member: F1): F1 {
    return f1(power(float(1).sub(this.veils.element(int(member))), 2));
  }

  through(world: F3): F1 {
    const to = f3(this.spot.sub(cameraPosition));
    const span = f1(max(length(to), 1));
    const ray = f3(to.div(span));
    const rel = f3(world.sub(cameraPosition));
    const along = f1(dot(rel, ray));
    const off = f1(length(rel.sub(ray.mul(along))));
    const wide = f1(mix(float(5), float(15), clamp(along.div(span), 0, 1)));
    return f1(
      smoothstep(wide.mul(1.5), wide.mul(0.5), off)
        .mul(smoothstep(span.add(8), span.sub(4), along))
        .mul(this.open),
    );
  }
}
