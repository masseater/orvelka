import { abs, float, mix, smoothstep, texture, vec2 } from "three/tsl";
import { f1, grainTexture, power, type F1, type F4 } from "#/render/index.ts";

const FEW = 2;

type Levelled = { level(n: number): F4 };

export const ragged = (angle: F1, seed: F1, life: F1): F1 =>
  f1(
    (
      texture(
        grainTexture(),
        vec2(angle.div(Math.PI * 2).add(seed), life.mul(0.07).add(seed.mul(5.1))),
      ) as unknown as Levelled
    ).level(FEW).x,
  );

export function hollow(r: F1, rag: F1, life: F1, broad = f1(float(0.26))): F1 {
  const thick = f1(mix(broad, float(0.05), power(life, 0.6)));
  const wall = f1(r.sub(float(0.9).sub(rag.mul(0.1))));
  return f1(
    smoothstep(thick, 0, abs(wall))
      .mul(mix(float(0.35), float(1), smoothstep(0.35, 0.65, rag)))
      .mul(smoothstep(1, 0.93, r)),
  );
}
