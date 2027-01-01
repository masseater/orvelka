import type { V } from "#/render/index.ts";
import type { Shot } from "#/sim/index.ts";
import type { V3 } from "#/vec.ts";
import type { Kit } from "./kit.ts";

const RINGS = 4;
const CREST: V = [3.6, 3.2, 2.6];

const along = (a: V, d: V, k: number): V => [a[0] + d[0] * k, a[1] + d[1] * k, a[2] + d[2] * k];

export function frameOf([x, y, z]: V3): [V, V] {
  const flat = Math.hypot(x, z);
  const side: V = flat > 0.01 ? [z / flat, 0, -x / flat] : [1, 0, 0];
  return [side, [y * side[2] - z * side[1], z * side[0] - x * side[2], x * side[1] - y * side[0]]];
}

export function peal(
  kit: Kit,
  { team, age }: Pick<Shot, "team" | "age">,
  p: V,
  dir: V,
  r: number,
  power: number,
  floor: number,
): void {
  if (power <= 0) return;
  const [side, up] = frameOf(dir);
  const gap = 1.5 + r * 0.4;
  for (let i = Math.min(RINGS, 1 + age) - 1; i >= 0; i--) {
    const wide = Math.max(0.34 + r * 0.05, floor * 0.9) * (1 - 0.14 * i);
    const at = along(p, dir, -i * gap);
    kit.loop(
      at,
      side,
      up,
      r * (1.1 - 0.17 * i),
      wide,
      kit.sides.tone(team, 1.25, 0.08),
      power * (1 - 0.16 * i),
    );
    if (i % 2 === 0)
      kit.loop(at, side, up, r * (1.1 - 0.17 * i), wide * 0.36, CREST, power * (0.95 - 0.2 * i));
  }
}
