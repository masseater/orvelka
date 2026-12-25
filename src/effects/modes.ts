import { bySlot, type Fighter, type SimEvent, type World } from "#/sim/index.ts";
import { gain } from "#/vec.ts";
import { GLOW } from "./glows.ts";
import { SEA, type Kit } from "./kit.ts";

export function shift(kit: Kit, e: SimEvent): void {
  kit.glows.add(GLOW.ring, {
    at: [e.x, e.y, e.z],
    size: 2,
    grow: 0.7,
    color: gain(SEA, 3),
    life: 16,
    spin: 0,
  });
}

export function tow(kit: Kit, w: World, e: SimEvent): void {
  if (e.v === 2) {
    const m = bySlot(w, e.b);
    if (m)
      for (let i = 0; i < 14; i++)
        kit.glows.add(GLOW.streak, {
          at: [m.x + kit.r(4), m.y + kit.r(9, 0), m.z + kit.r(4)],
          vel: [0, kit.r(0.9, 0.4), 0],
          size: 0.2,
          color: gain(SEA, 5),
          life: 26,
          drag: 0.98,
          stretch: 5,
        });
  }
  shift(kit, e);
}

export function glint(kit: Kit, w: World, f: Fighter): void {
  if (f.yellowLock && w.frame % 5 === 0)
    kit.glows.add(GLOW.streak, {
      at: [f.x + kit.r(2.6), f.y + kit.r(15, 1), f.z + kit.r(2.6)],
      vel: [0, 0.3, 0],
      size: 0.12,
      color: [2.8, 2.3, 0.6],
      life: 16,
      stretch: 6,
    });
}
