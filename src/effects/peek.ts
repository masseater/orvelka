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
const LENS = { gone: 16, whole: 44 };

type Place = { x: number; y: number; z: number } | null;
const spot = () => ({ at: uniform(new Vector3()), open: uniform(0) });

export class Peek {
  private readonly mark = spot();
  private readonly self = spot();
  private readonly played = uniform(1);
  private readonly veiled = Array.from({ length: CREW }, () => 0);
  private readonly veils = uniformArray<"float">(this.veiled, "float");

  at(mark: Place, self: Place, staged: boolean): void {
    this.played.value = staged ? 0 : 1;
    for (const [s, p] of [
      [this.mark, mark],
      [this.self, self],
    ] as const) {
      s.open.value = p ? 1 : 0;
      if (p) s.at.value.set(p.x, p.y + 9, p.z);
    }
  }

  veil(slot: number, k: number): void {
    this.veiled[slot + 1] = k;
  }

  shown(slot: number): number {
    return (1 - this.veiled[slot + 1]!) ** 2;
  }

  whole(): () => void {
    const { mark, self } = this;
    const [seen, own, veiled] = [mark.open.value, self.open.value, [...this.veiled]];
    mark.open.value = self.open.value = 0;
    this.veiled.fill(0);
    return () => {
      mark.open.value = seen;
      self.open.value = own;
      veiled.forEach((k, i) => (this.veiled[i] = k));
    };
  }

  kept(member: F1): F1 {
    return f1(power(float(1).sub(this.veils.element(int(member))), 2));
  }

  before(world: F3): F1 {
    return f1(max(this.through(world), this.through(world, this.self)));
  }

  beforeInPlay(world: F3): F1 {
    return f1(this.before(world).mul(this.played));
  }

  offLens(away: F1): F1 {
    return f1(max(smoothstep(LENS.gone, LENS.whole, away), this.played));
  }

  through(world: F3, { at, open } = this.mark): F1 {
    const to = f3(at.sub(cameraPosition));
    const span = f1(max(length(to), 1));
    const ray = f3(to.div(span));
    const rel = f3(world.sub(cameraPosition));
    const along = f1(dot(rel, ray));
    const off = f1(length(rel.sub(ray.mul(along))));
    const wide = f1(mix(float(5), float(15), clamp(along.div(span), 0, 1)));
    return f1(
      smoothstep(wide.mul(1.5), wide.mul(0.5), off)
        .mul(smoothstep(span.add(8), span.sub(4), along))
        .mul(open),
    );
  }
}
