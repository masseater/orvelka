import type { V } from "#/render/index.ts";
import { groundAt, type World } from "#/sim/index.ts";
import { GLOW } from "./glows.ts";
import type { Kit } from "./kit.ts";

const FOAM: V = [1.9, 1.95, 1.9];

export function skim(kit: Kit, w: World, [x, y, z]: V, k: number): void {
  const { stage } = w;
  const g = groundAt(stage, x, z, y + 3);
  if (kit.wet([x, g, z]))
    return kit.skirt([x, g, z], 9 * k, { stage, tall: 2.2 * k, alpha: 0.75, life: 34 + 8 * k });
  kit.marks.ring({
    at: [x, g, z],
    size: 1.6 * k,
    grow: 0.75 * k,
    color: FOAM,
    alpha: 0.75,
    life: 12,
    hold: 0.85,
  });
  kit.marks.ring({
    at: [x, g, z],
    size: 1.1 * k,
    grow: 0.42 * k,
    color: FOAM,
    alpha: 0.8,
    life: 17,
    hold: 0.85,
  });
  kit.skirt([x, g, z], 7.5 * k, { stage, tall: 1.9 * k, alpha: 0.6, life: 24 + 6 * k });
  const n = Math.round(6 + 4 * k);
  for (let i = 0; i < n; i++) {
    const a = ((i + kit.r(0.4)) / n) * Math.PI * 2;
    const v = kit.r(0.75, 0.4) * k ** 0.5;
    kit.glows.add(GLOW.streak, {
      at: [x + Math.cos(a) * k, g + 0.4, z + Math.sin(a) * k],
      vel: [Math.cos(a) * v * 0.8, v, Math.sin(a) * v * 0.8],
      size: 0.15 * k ** 0.5,
      color: [2.4, 2.1, 1.6],
      life: 20,
      fall: 0.05,
      drag: 0.97,
      stretch: 3,
      hold: 0.8,
      floor: g,
    });
  }
}
