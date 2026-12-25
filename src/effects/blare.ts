import { TAU } from "#/math.ts";
import type { Actor } from "#/motion/index.ts";
import type { V } from "#/render/index.ts";
import type { Fighter, World } from "#/sim/index.ts";
import { center, gain } from "#/vec.ts";
import { GLOW } from "./glows.ts";
import type { Kit } from "./kit.ts";
import { holes } from "./muzzles.ts";
import { frameOf } from "./torrent.ts";
import { ARC } from "./trails.ts";

const RINGS = 3;
const TURNS = 32;
const BREATH = 12;
const CHEST = 11;
const AIR: V = [1.7, 1.78, 1.8];

const along = ([x, y, z]: V, [dx, dy, dz]: V, k: number): V => [x + dx * k, y + dy * k, z + dz * k];
const spoke = (side: V, up: V, a: number): V => {
  const [c, s] = [Math.cos(a), Math.sin(a)];
  return [side[0] * c + up[0] * s, side[1] * c + up[1] * s, side[2] * c + up[2] * s];
};

export const blares = (source: string): boolean => source === "foghorn.spshot";

export function bell(
  kit: Kit,
  { team, age }: { team: number; age: number },
  p: V,
  dir: V,
  r: number,
  power: number,
  floor: number,
): void {
  if (power <= 0) return;
  const [side, up] = frameOf(dir);
  const step = 1.7 + r * 0.6;
  const last = Math.min(RINGS, 1 + age) - 1;
  const tone = kit.sides.tone(team, 1.6);
  if (last)
    kit.arcs.sheet(
      TURNS + 1,
      6,
      (row, v) =>
        along(
          along(p, dir, (v - 1) * last * step),
          spoke(side, up, (row / TURNS) * TAU),
          r * (0.62 + 0.46 * v * v),
        ),
      tone,
      ARC.wall,
      0.4,
      () => power * 0.55,
      (row) => 0.1 + (0.8 * row) / TURNS,
    );
  for (let i = last; i >= 0; i--) {
    const at = along(p, dir, -i * step);
    const wide = r * (1.12 - 0.2 * i);
    const fat = Math.max((0.8 + r * 0.26) * (1 - 0.18 * i), floor * 1.4);
    kit.loop(at, side, up, wide, fat, tone, power * (0.9 - 0.15 * i));
    kit.loop(at, side, up, wide, fat * 0.28, kit.sides.tone(team, 4.4, 0.55), power);
  }
}

export function inhale(kit: Kit, w: World, f: Fighter, a: Actor): void {
  const { start } = f.action!;
  const left = start - f.moveFrame;
  if (left <= 0 || left > BREATH) return;
  a.place(w, f, 1);
  const mouth = center(holes(a, f.action!.id));
  const k = 1 - left / BREATH;
  for (let i = 0; i < 3; i++) {
    const d = kit.around(1);
    const far = kit.r(11, 6);
    kit.glows.add(GLOW.streak, {
      at: along(mouth, d, far),
      vel: gain(d, -far / 9),
      size: 0.16,
      color: kit.sides.tone(f.team, 2, 0.3),
      life: 9,
      drag: 1,
      stretch: 2.4,
      hold: 0.85,
    });
  }
  kit.glows.add(GLOW.orb, {
    at: mouth,
    size: 1.4 + 3.2 * k,
    color: kit.sides.tone(f.team, 2.4, 0.4),
    life: 2,
    alpha: 0.4 + 0.6 * k,
    hold: 0.5,
    front: 1,
  });
}

export function blare(kit: Kit, { team, slot, x, y, z }: Fighter, a: Actor, p: V, way: V): void {
  const { glows, sides, lamps } = kit;
  const [side, up] = frameOf(way);
  lamps.flash(along(p, way, 3), sides.rgb(team), 1500, 9);
  glows.add(GLOW.star, {
    at: p,
    size: 5.6,
    color: sides.tone(team, 6, 0.7),
    life: 5,
    hold: 0.5,
    front: 3,
  });
  glows.add(GLOW.orb, {
    at: p,
    size: 4.6,
    color: sides.tone(team, 2.4, 0.2),
    life: 7,
    alpha: 0.75,
    hold: 0.5,
  });
  for (const [i, grow] of [2, 1.4, 0.9].entries())
    glows.add(GLOW.disc, {
      at: along(p, way, 1 + 3 * i),
      vel: gain(way, 1 - 0.25 * i),
      normal: way,
      size: 2.6 - 0.4 * i,
      grow,
      color: sides.tone(team, 1.8, 0.1),
      alpha: 1,
      life: 15 + 2 * i,
      delay: 2 * i,
      spin: 0,
      hold: 0.92,
    });
  const chest: V = [x, y + CHEST, z];
  for (const [i, grow] of [1.6, 1].entries())
    glows.add(GLOW.disc, {
      at: along(chest, way, -2 * i),
      normal: way,
      size: 6 - i,
      grow,
      color: AIR,
      alpha: 0.55,
      life: 13 + 3 * i,
      delay: 1 + 2 * i,
      spin: 0,
      hold: 0.7,
    });
  for (let i = 0; i < 22; i++) {
    const d = spoke(side, up, ((i + kit.r(0.4)) / 22) * TAU);
    if (d[1] < -0.5) continue;
    glows.add(GLOW.streak, {
      at: along(chest, d, kit.r(8, 6)),
      vel: along(gain(d, kit.r(2.6, 1.5)), way, kit.r(-0.2, -0.9)),
      size: 0.2,
      color: AIR,
      alpha: 0.85,
      life: kit.r(14, 9),
      drag: 0.86,
      stretch: 3,
      hold: 0.8,
    });
  }
  a.motion.kick("pz", -26);
  a.motion.kick("chestX", -7);
  a.motion.kick("headX", -5);
  kit.quake(...p, 1.5, slot);
}
