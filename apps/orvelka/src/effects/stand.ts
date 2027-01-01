import type { Actor } from "#/motion/index.ts";
import type { V } from "#/render/index.ts";
import type { Fighter, SimEvent, World } from "#/sim/index.ts";
import { SYSTEM } from "#/tuning/index.ts";
import { under } from "./fighters.ts";
import { GLOW } from "./glows.ts";
import type { Kit } from "./kit.ts";
import { SPUME } from "./splash.ts";

const WAIST = 8;
const FADING = 120;
const SWELL = [
  { wait: 0, far: 22, tall: 7.5 },
  { wait: 7, far: 36, tall: 5 },
] as const;
const EAST: V = [1, 0, 0];
const NORTH: V = [0, 0, 1];

export function erupt(kit: Kit, w: World, e: SimEvent, f: Fighter): void {
  const { stage } = w;
  const { sides } = kit;
  const at: V = [e.x, e.y, e.z];
  const g = under(w, f);
  const foot: V = [f.x, g, f.z];
  for (const { wait, far, tall } of SWELL)
    kit.after(wait, () =>
      kit.skirt(foot, far, { stage, from: 4, tall, alpha: 0.85, life: 54, tint: SPUME }),
    );
  kit.spume([f.x, g + 1, f.z], 12, { stage, way: [0, 1.5, 0], speed: 1.5, size: 2.6, life: 40 });
  kit.sparks([f.x, g + 1, f.z], 40, 2.6, {
    color: sides.tone(f.team, 3, 0.3),
    way: [0, 1.6, 0],
    spread: 0.45,
    size: 0.2,
    life: 34,
    fall: 0.05,
    stretch: 3.4,
  });
  kit.glows.add(GLOW.ring, {
    at,
    size: 5,
    grow: 2.8,
    color: sides.tone(f.team, 2.6, 0.2),
    life: 14,
    spin: 0,
  });
  kit.glows.add(GLOW.orb, {
    at,
    size: 13,
    color: sides.tone(f.team, 0.9, 0.1),
    life: 12,
    alpha: 0.4,
    hold: 0.2,
  });
  kit.lamps.flash(at, sides.rgb(f.team), 4200, 22);
  kit.quake(e.x, e.y, e.z, 0.8, e.a);
}

export function drench(kit: Kit, w: World, e: SimEvent, team: number): void {
  const at: V = [e.x, e.y, e.z];
  kit.glows.add(GLOW.ring, {
    at,
    size: 4,
    grow: 1.7,
    color: kit.sides.tone(team, 2.6, 0.2),
    life: 9,
    spin: 0,
  });
  kit.spume(at, e.v ? 4 : 12, {
    stage: w.stage,
    way: [0, 0.6, 0],
    speed: e.v ? 0.9 : 1.8,
    size: e.v ? 1.4 : 2.4,
    spread: 1,
  });
}

export function brim(kit: Kit, w: World, f: Fighter): void {
  if (f.standLeft <= 0) return;
  if (w.frame % 3 === 0) {
    const a = kit.r(Math.PI);
    kit.glows.add(GLOW.streak, {
      at: [f.x + Math.cos(a) * 5.4, f.y + kit.r(5, 0), f.z + Math.sin(a) * 5.4],
      vel: [Math.cos(a) * 0.05, kit.r(0.75, 0.4), Math.sin(a) * 0.05],
      size: 0.16,
      color: kit.sides.tone(f.team, 2.6, 0.25),
      life: 22,
      drag: 0.97,
      stretch: 4,
    });
  }
  kit.lamps.flash([f.x, f.y + 4, f.z], kit.sides.rgb(f.team), 260, 2);
}

export function waterline(kit: Kit, w: World, f: Fighter, a: Actor): void {
  const left = f.standLeft;
  if (left <= 0 || (left < FADING && w.frame % 16 < 6)) return;
  const born = Math.min(1, (SYSTEM.stand.frames - left) / 14);
  const level = a.at.y + WAIST * born + Math.sin(w.frame * 0.07) * 0.5;
  const roll = Math.sin(w.frame * 0.05) * 0.1;
  const tone = kit.sides.tone(f.team, 1.8, 0.2);
  const at: V = [a.at.x, level, a.at.z];
  kit.loop(at, [EAST[0], roll, 0], NORTH, 6.4 * born, 0.5, tone, 0.9);
  if (f.shell > 0)
    kit.loop(
      [at[0], level - 3.4, at[2]],
      [EAST[0], -roll, 0],
      NORTH,
      7.6 * born,
      0.35 + (0.8 * f.shell) / SYSTEM.stand.shell,
      tone,
      0.8,
    );
}
