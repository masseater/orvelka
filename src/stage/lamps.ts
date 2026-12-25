import { If, dot, lightPosition, renderGroup, uniform } from "three/tsl";
import { Color, PointLight, PointLightNode, type NodeBuilder } from "three/webgpu";
import { f1, f3, type F1, type F3, type V } from "#/render/index.ts";

interface Burst {
  at: V;
  color: V;
  power: number;
  life: number;
  age: number;
}

const COUNT = 3;
const APART = 14;
export const REACH = 130;

export class Flash extends PointLight {
  private readonly square = uniform(0).setGroup(renderGroup);
  private readonly tint = uniform(new Color()).setGroup(renderGroup);
  readonly at: F3 = f3(lightPosition(this));
  readonly glow: F3 = f3(this.tint);
  readonly range: F1 = f1(this.square);

  shine(power: number, color?: V, at?: V): void {
    this.intensity = power;
    if (color) this.color.setRGB(...color);
    if (at) this.position.set(...at);
    this.square.value = power > 0 ? REACH ** 2 : 0;
    this.tint.value.copy(this.color).multiplyScalar(power);
  }
}

export const lit = (flash: Flash, away: F3, draw: () => void): void => {
  If(flash.range.greaterThan(0), () => {
    If(dot(away, away).lessThan(flash.range), draw);
  });
};

interface LightingContext {
  reflectedLight: Record<"directDiffuse" | "directSpecular", F3>;
}

class FlashNode extends PointLightNode {
  override setup(builder: NodeBuilder): undefined {
    const { directDiffuse, directSpecular } = (builder.context as LightingContext).reflectedLight;
    directDiffuse.toStack();
    directSpecular.toStack();
    lit(this.light as Flash, f3(this.getLightVector(builder)), () => {
      super.setup(builder);
    });
  }
}

Flash.registerNode(FlashNode as unknown as Parameters<typeof Flash.registerNode>[0]);

export class Lamps {
  readonly flashes = Array.from({ length: COUNT }, () => new Flash(0xffffff, 0, REACH, 2));
  private list: Burst[] = [];
  force = 1;

  constructor() {
    for (const f of this.flashes) f.position.set(0, -500, 0);
  }

  flash(at: V, color: V, power: number, life: number): void {
    this.list.push({ at, color, power, life, age: 0 });
  }

  tick(): void {
    for (const b of this.list) b.age++;
    this.list = this.list.filter((b) => b.age < b.life);
  }

  write(alpha: number): void {
    const power = (b: Burst): number =>
      this.force * b.power * Math.max(0, 1 - (b.age - 1 + alpha) / b.life) ** 1.7;
    const best: { b: Burst; k: number }[] = [];
    for (const o of this.list.map((b) => ({ b, k: power(b) })).sort((a, b) => b.k - a.k)) {
      if (best.length === COUNT) break;
      if (
        best.every(
          ({ b }) =>
            Math.hypot(b.at[0] - o.b.at[0], b.at[1] - o.b.at[1], b.at[2] - o.b.at[2]) > APART,
        )
      )
        best.push(o);
    }
    this.flashes.forEach((f, i) => {
      const { b, k } = best[i] ?? {};
      f.shine(k ?? 0, b?.color, b?.at);
    });
  }

  clear(): void {
    this.list.length = 0;
  }
}
