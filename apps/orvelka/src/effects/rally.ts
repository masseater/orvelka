import type { V } from "#/render/index.ts";
import type { Fighter, SimEvent } from "#/sim/index.ts";
import { gain } from "#/vec.ts";
import { GLOW } from "./glows.ts";
import type { Kit } from "./kit.ts";

const LAST_LIGHT: V = [1, 0.62, 0.2];
const GASPS = 5;

export function holdOut(kit: Kit, e: SimEvent, f: Fighter): void {
  const at: V = [e.x, e.y, e.z];
  kit.glows.add(GLOW.star, { at, size: 15, color: gain(LAST_LIGHT, 6), life: 9, hold: 0.4 });
  kit.glows.add(GLOW.ring, {
    at,
    size: 24,
    grow: -1.5,
    color: gain(LAST_LIGHT, 4),
    life: 15,
    spin: 0,
  });
  kit.sparks(at, 38, 2.6, { color: gain(LAST_LIGHT, 8), size: 0.2, life: 38, fall: 0.03 });
  kit.lamps.flash(at, LAST_LIGHT, 4600, 26);
  kit.quake(e.x, e.y, e.z, 0.9, e.a);
  for (let i = 1; i <= GASPS; i++)
    kit.after(i * 13, () => {
      const here: V = [f.x, f.y + 6, f.z];
      kit.glows.add(GLOW.orb, {
        at: here,
        size: 11,
        color: gain(LAST_LIGHT, 1.7),
        life: 12,
        alpha: 0.6,
        hold: 0.1,
      });
      kit.lamps.flash(here, LAST_LIGHT, 900, 10);
    });
}
