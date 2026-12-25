import { clamp } from "#/math.ts";
import type { V } from "#/render/index.ts";
import { groundAt, type Shot } from "#/sim/index.ts";
import type { Stage } from "#/tuning/index.ts";
import { SHAFT } from "./beams.ts";
import { GLOW } from "./glows.ts";
import type { Kit } from "./kit.ts";

const LOOPS = 6;
const PACE = 8;
const VENTS = 5;
const SWEPT = 240;
const COOL = 14;
const RINGS = 4;
const CREST: V = [3.6, 3.2, 2.6];

const along = (a: V, d: V, k: number): V => [a[0] + d[0] * k, a[1] + d[1] * k, a[2] + d[2] * k];
type Beam = Pick<Shot, "spec" | "team" | "age" | "length">;

const fading = ({ age, spec }: Beam): number =>
  Math.min(1, age / 4) * clamp((spec.life - age) / 8 + 0.1, 0, 1);

export function frameOf([x, y, z]: V): [V, V] {
  const flat = Math.hypot(x, z);
  const side: V = flat > 0.01 ? [z / flat, 0, -x / flat] : [1, 0, 0];
  return [side, [y * side[2] - z * side[1], z * side[0] - x * side[2], x * side[1] - y * side[0]]];
}

export function pour(kit: Kit, stage: Stage, s: Beam, from: V, dir: V): void {
  const r = s.spec.radius;
  const power = fading(s);
  const { team, age } = s;
  if (age % 2 === 0) {
    kit.glows.add(GLOW.orb, {
      at: along(from, dir, r * 0.3),
      size: (2.6 + r * 0.7) * power,
      color: kit.sides.tone(team, 2.8, 0.35),
      life: 4,
      alpha: 0.8,
      hold: 0.55,
    });
    kit.glows.add(GLOW.star, {
      at: along(from, dir, r * 0.2),
      size: (2 + r * 0.8) * power,
      color: [6.5, 5.8, 4.6],
      life: 3,
      alpha: 0.85,
      hold: 0.45,
      front: 3,
    });
  }
  const [side] = frameOf(dir);
  for (let i = 0; i < 3; i++) {
    const far = kit.r(Math.min(s.length, SWEPT), 6);
    const p = along(from, dir, far);
    const edge = i % 2 ? 1 : -1;
    const x = p[0] + side[0] * edge * r * kit.r(1.1, 0.5);
    const z = p[2] + side[2] * edge * r * kit.r(1.1, 0.5);
    const g = groundAt(stage, x, z, p[1]);
    if (p[1] - g > r + 7) continue;
    const v = kit.r(1.5, 0.8);
    kit.clouds.add({
      at: [x, g + 1.6, z],
      vel: [
        side[0] * edge * v + dir[0] * 0.9,
        kit.r(0.42, 0.16),
        side[2] * edge * v + dir[2] * 0.9,
      ],
      size: kit.r(5.6, 3.4),
      grow: 0.17,
      life: kit.r(50, 36),
      tint: kit.soil([x, g, z]),
      alpha: 0.5 * power,
      drag: 0.92,
      from: 6,
      rush: 1.7,
      tilt: 0.7,
      lit: kit.lit(stage, x, g, z),
    });
    if (i === 0)
      kit.debris([x, g + 0.5, z], 1, 1, g, {
        clod: 1,
        size: 0.5,
        way: [side[0] * edge, 0.8, side[2] * edge],
      });
  }
  if (s.spec.life - age < COOL && age % 2)
    for (const k of [-1, 1])
      kit.clouds.add({
        at: from,
        vel: [side[0] * k * kit.r(0.5, 0.2), kit.r(0.5, 0.25), side[2] * k * kit.r(0.5, 0.2)],
        size: kit.r(2, 1.2),
        grow: 0.09,
        life: kit.r(58, 40),
        tint: [0.8, 0.77, 0.72],
        alpha: 0.6,
        drag: 0.93,
        from: 4,
        lift: 0.003,
      });
}

export function peal(
  kit: Kit,
  { team, age }: Pick<Beam, "team" | "age">,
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

export function loops(
  kit: Kit,
  s: Beam,
  from: V,
  dir: V,
  alpha: number,
  eye: { x: number; y: number; z: number },
): void {
  const r = s.spec.radius;
  const age = s.age + alpha;
  const power = fading(s);
  const [side, up] = frameOf(dir);
  const span = 34 + r * 2;
  for (let i = 0; i < LOOPS; i++) {
    const far = (age * PACE + i * span) % (LOOPS * span);
    if (far > Math.min(s.length, age * PACE) || far < 2) continue;
    const u = far / (LOOPS * span);
    const at = along(from, dir, far);
    kit.loop(
      at,
      side,
      up,
      r * (1.32 + 0.9 * u) * (0.3 + 0.7 * power),
      Math.max(0.34, Math.hypot(at[0] - eye.x, at[1] - eye.y, at[2] - eye.z) * 0.0026),
      kit.sides.tone(s.team, 1.5, 0.35),
      (1 - u) ** 1.4 * power,
    );
  }
  const beat = Math.floor(age / 2);
  for (let i = 0; i < VENTS; i++) {
    const dice = Math.sin(beat * 12.99 + i * 78.23 + s.team * 3.7) * 43758.55;
    const [u, a] = [dice - Math.floor(dice), i * 2.4 + beat * 1.9];
    const [c, q] = [Math.cos(a), Math.sin(a)];
    const back = 0.2 + 0.5 * u;
    const way: V = [
      side[0] * c + up[0] * q - dir[0] * back,
      side[1] * c + up[1] * q - dir[1] * back,
      side[2] * c + up[2] * q - dir[2] * back,
    ];
    kit.beams.put(
      along(from, way, (2.6 + r * 0.42) * (0.45 + 0.75 * u) * power),
      from,
      0.3 + r * 0.04,
      kit.sides.tone(s.team, 1.4, 0.15),
      SHAFT.bolt,
      0.95,
      u,
    );
  }
}
