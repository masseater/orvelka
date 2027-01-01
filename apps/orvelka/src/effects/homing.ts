import type { V } from "#/render/index.ts";
import { bySlot, type SimEvent, type World } from "#/sim/index.ts";
import { SYSTEM } from "#/tuning/index.ts";
import { GLOW } from "./glows.ts";
import type { Kit } from "./kit.ts";

const HOMEWARD = 14;

export function seek(kit: Kit, w: World, e: SimEvent): void {
  const at: V = [e.x, e.y, e.z];
  const team = bySlot(w, e.a)?.team ?? 0;
  kit.glows.add(GLOW.star, {
    at,
    size: 6,
    color: kit.sides.tone(team, 5, 0.45),
    life: 7,
    hold: 0.4,
  });
  kit.sparks(at, 6, 1.2, {
    size: 0.12,
    life: 14,
    color: kit.sides.tone(team, 5, 0.5),
  });
}

export function recall(kit: Kit, w: World, e: SimEvent): void {
  const { stage } = w;
  const at: V = [e.x, e.y, e.z];
  const f = bySlot(w, e.a);
  const team = f?.team ?? 0;
  kit.glows.add(GLOW.star, {
    at,
    size: 3,
    color: kit.sides.tone(team, 3, 0.4),
    life: 5,
    hold: 0.5,
  });
  if (e.v && f)
    kit.glows.add(GLOW.streak, {
      at,
      vel: [
        (f.x - e.x) / HOMEWARD,
        (f.y + SYSTEM.body.center - e.y) / HOMEWARD,
        (f.z - e.z) / HOMEWARD,
      ],
      size: 0.5,
      color: kit.sides.tone(team, 2.6, 0.3),
      life: HOMEWARD,
      stretch: 4,
      hold: 0.95,
    });
  else kit.puffs(at, 6, { stage, size: 2.6, speed: 0.34, alpha: 0.55, life: 30, up: 0.06 });
}
