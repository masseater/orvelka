import type { V } from "#/render/index.ts";
import { groundAt, type Shot } from "#/sim/index.ts";
import type { Stage } from "#/tuning/index.ts";
import { GLOW } from "../glows.ts";
import type { Kit } from "../kit.ts";
import { frameOf } from "../torrent.ts";
import { COOLING, ploughs, rut } from "./rigs.ts";
import type { Track } from "./track.ts";

const SWEPT = 240;
const COOL = 14;
const VAPOUR: V = [0.8, 0.77, 0.72];
const GAS: V = [0.5, 0.47, 0.45];

function gas(kit: Kit, s: Shot, from: V, dir: V, side: V, power: number): void {
  const first = s.age < 5;
  if (!first && s.age % 3) return;
  for (const k of [-1, 1]) {
    const v = kit.r(1.7, 1.1) * (first ? 1.35 : 1);
    kit.clouds.add({
      at: [from[0] + side[0] * k * 2.4, from[1], from[2] + side[2] * k * 2.4],
      vel: [side[0] * k * v - dir[0] * 0.55, kit.r(0.3, 0.02), side[2] * k * v - dir[2] * 0.55],
      size: kit.r(2.2, 1.5),
      grow: 0.14,
      life: kit.r(34, 24),
      tint: GAS,
      alpha: 0.62 * power,
      fire: first ? 0.5 : 0.2,
      drag: 0.86,
      from: 3,
      rush: 1.5,
      tilt: 2,
    });
  }
}

export function pour(
  kit: Kit,
  stage: Stage,
  s: Shot,
  t: Track,
  from: V,
  dir: V,
  power: number,
): void {
  const r = s.spec.radius;
  const { age, team } = s;
  const [side] = frameOf(dir);
  if (age % 2 === 0) {
    kit.glows.add(GLOW.orb, {
      at: [from[0] + dir[0] * r * 0.3, from[1] + dir[1] * r * 0.3, from[2] + dir[2] * r * 0.3],
      size: (2.6 + r * 0.7) * power,
      color: kit.sides.tone(team, 2.8, 0.35),
      life: 4,
      alpha: 0.8,
      hold: 0.55,
    });
    kit.glows.add(GLOW.star, {
      at: from,
      size: (1.8 + r * 0.6) * power,
      color: [6.5, 5.8, 4.6],
      life: 3,
      alpha: 0.85,
      hold: 0.45,
      front: 3,
    });
  }
  const far = kit.r(Math.min(s.length, SWEPT), 6);
  for (const edge of [-1, 1]) {
    const [y, out] = [from[1] + dir[1] * far, edge * r * kit.r(1.05, 0.7)];
    const x = from[0] + dir[0] * far + side[0] * out;
    const z = from[2] + dir[2] * far + side[2] * out;
    const g = groundAt(stage, x, z, y);
    if (y - g > r + 7) continue;
    kit.puffs([x, g, z], 1, {
      stage,
      size: kit.r(4.4, 2.8),
      speed: 0.7,
      up: 0.24,
      alpha: 0.5 * power,
      life: 40,
      ring: 0.5,
    });
    if (age % 3 === 0)
      kit.debris([x, g + 0.5, z], 1, 1, g, {
        paint: kit.dust,
        size: 0.5,
        way: [side[0] * edge, 0.8, side[2] * edge],
      });
  }
  if (ploughs(t)) gas(kit, s, from, dir, side, power);
  if (s.spec.life - age < COOL && age % 2)
    for (const k of [-1, 1])
      kit.clouds.add({
        at: from,
        vel: [side[0] * k * kit.r(0.5, 0.2), kit.r(0.5, 0.25), side[2] * k * kit.r(0.5, 0.2)],
        size: kit.r(2, 1.2),
        grow: 0.09,
        life: kit.r(58, 40),
        tint: VAPOUR,
        alpha: 0.6,
        drag: 0.93,
        from: 4,
        lift: 0.003,
      });
}

export function steam(kit: Kit, stage: Stage, t: Track): void {
  if (!ploughs(t) || t.dying > COOLING * 0.6 || t.dying % 3) return;
  const ruts = rut(
    stage,
    [t.now.x + t.off.x, t.now.y + t.off.y, t.now.z + t.off.z],
    [t.dir.x, t.dir.y, t.dir.z],
    Math.min(SWEPT, t.length),
    t.spec.radius,
  );
  const spot = ruts[Math.floor(kit.r(ruts.length, 0))];
  if (!spot || spot.deep < 0.3) return;
  kit.puffs(spot.at, 1, {
    stage,
    size: kit.r(1.7, 1),
    speed: 0.06,
    up: 0.15,
    alpha: 0.46 * (1 - t.dying / COOLING),
    life: 48,
    tint: VAPOUR,
    ring: 0.8,
  });
}
