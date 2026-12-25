import type { Vector3 } from "three/webgpu";
import type { V } from "#/render/index.ts";
import { groundAt, type Shot } from "#/sim/index.ts";
import type { Stage } from "#/tuning/index.ts";
import { SHAFT } from "./beams.ts";
import { GLOW } from "./glows.ts";
import { ASH, SOOT, type Kit } from "./kit.ts";

const FLAME: V = [0.78, 0.17, 0.012];
const TURN = 2.39996;
const DECK: readonly V[] = [
  [0, 7.9, -0.5],
  [2.3, 7.3, -0.5],
  [-2.3, 7.3, -0.5],
  [1.2, 4.6, 0.3],
  [-1.1, 5.2, 0.3],
  [0.7, 1.9, 1.6],
  [-0.7, 1.9, 0.4],
  [0.2, 2.2, -3.4],
];

const flicker = (t: number, i: number): number =>
  0.8 +
  0.26 * Math.sin(t * 0.31 + i * 2.7) * Math.sin(t * 0.19 + i * 1.3) +
  0.14 * Math.sin(t * 0.77 + i * 5.1);

export function bonfire(
  kit: Kit,
  stage: Stage,
  [x, y, z]: V,
  r: number,
  k: number,
  t: number,
  seed: number,
): void {
  const n = 9 + Math.round(r * 1.2);
  for (let i = 0; i < n; i++) {
    const out = Math.sqrt((i + 0.4) / n);
    const a = i * TURN + seed;
    const [px, pz] = [x + Math.cos(a) * r * 0.88 * out, z + Math.sin(a) * r * 0.88 * out];
    const g = groundAt(stage, px, pz, y + 4);
    const h =
      (4.4 + r * 0.62) * (1.12 - 0.62 * out * out) * (0.72 + 0.4 * ((i * 0.618 + seed) % 1)) * k;
    const lick = i % 3 > 0;
    const u = lick ? ((t + i * 11.3) / (19 + ((i * 7) % 13))) % 1 : 0.4;
    const top =
      h *
      (lick ? 0.3 + 0.95 * Math.sin(Math.min(1, u * 1.5) * (Math.PI / 2)) : 0.5 * flicker(t, i));
    const low = lick ? h * 0.7 * Math.max(0, u - 0.42) : 0;
    const sway = 0.3 * h * Math.sin(t * 0.09 + i * 1.9) * (0.4 + u);
    const wide = (0.7 + h * (lick ? 0.15 : 0.24)) * (1 - 0.5 * Math.max(0, u - 0.4)) * k;
    kit.beams.put(
      [px, g + low - 0.5, pz],
      [px + Math.cos(a + 1.6) * sway, g + top, pz + Math.sin(a + 1.6) * sway],
      wide,
      FLAME,
      SHAFT.fire,
      1 - Math.max(0, (u - 0.55) / 0.45) ** 2,
      (seed + i) * 0.173,
    );
  }
}

export function smoulder(kit: Kit, stage: Stage, s: Shot, k: number): void {
  const r = s.spec.radius;
  const [a, d] = [kit.r(Math.PI), r * 0.8 * Math.sqrt(kit.r(1, 0))];
  const [x, z] = [s.x + Math.cos(a) * d, s.z + Math.sin(a) * d];
  const g = groundAt(stage, x, z, s.y + 4);
  if (s.age % 4 === 0)
    kit.clouds.add({
      at: [x, g + 5 * k, z],
      vel: [kit.r(0.06), 0.2, kit.r(0.06)],
      size: r * 0.26,
      grow: 0.06,
      life: 66,
      tint: s.age % 8 ? SOOT : ASH,
      alpha: 0.42 * k,
      lift: 0.002,
      drag: 0.97,
      from: 8,
      tilt: 3,
    });
  if (s.age % 3 === 0)
    kit.sparks([x, g + 1.4, z], 1, 0.4, {
      way: [0, 1, 0],
      spread: 0.5,
      life: 34,
      size: 0.13,
      color: [7, 3.2, 0.9],
      fall: -0.004,
    });
  if (s.age === 1)
    kit.marks.add(GLOW.scar, {
      at: [s.x, groundAt(stage, s.x, s.z, s.y + 4) + 0.24, s.z],
      size: r * 1.05,
      color: [0.03, 0.024, 0.022],
      alpha: 0.75,
      life: s.spec.life,
      spin: 0,
    });
  kit.lamps.flash([s.x, s.y + 5, s.z], [1, 0.52, 0.2], 620 * k, 2);
}

export function ablaze(
  kit: Kit,
  p: Vector3,
  dir: Vector3,
  size: number,
  t: number,
  seed: number,
): void {
  const [side, ahead] = [
    [dir.z, 0, -dir.x],
    [dir.x, 0, dir.z],
  ] as const;
  const at = (c: V, back = 0, up = 0): V => [
    p.x + (side[0] * c[0] + ahead[0] * (c[2] - back)) * size,
    p.y + (c[1] + up) * size,
    p.z + (side[2] * c[0] + ahead[2] * (c[2] - back)) * size,
  ];
  DECK.forEach((c, i) => {
    const h = 3.6 * flicker(t, i + seed);
    kit.beams.put(
      at(c),
      at(c, h * 1.5, h * 0.62),
      (0.75 + 0.1 * h) * size,
      FLAME,
      SHAFT.fire,
      1,
      (seed + i) * 0.173,
    );
  });
}

export function scorched(
  kit: Kit,
  limbs: readonly Vector3[],
  back: Vector3,
  t: number,
  seed: number,
  k: number,
): void {
  const lick = (p: Vector3, i: number, tall: number, out: number): void => {
    const h = tall * flicker(t, i + seed) * k;
    const a = i * TURN + t * 0.05;
    const sway = 0.2 * h * Math.sin(t * 0.17 + i * 1.9);
    const [x, z] = [p.x + Math.cos(a) * out, p.z + Math.sin(a) * out];
    kit.beams.put(
      [x, p.y - 1, z],
      [x + sway, p.y + h, z - sway],
      (0.7 + 0.15 * h) * k,
      FLAME,
      SHAFT.fire,
      1,
      (seed + i) * 0.173,
    );
  };
  limbs.forEach((p, i) => lick(p, i, 4.6 - 0.25 * i, 0.5));
  for (let i = 0; i < 5; i++) lick(back, i + limbs.length, 8 - 0.9 * i, 1.1 + 0.4 * i);
}

export function singe(
  kit: Kit,
  stage: Stage,
  [x, y, z]: V,
  floor: number,
  t: number,
  k: number,
): void {
  if (t % 3 === 0)
    kit.clouds.add({
      at: [x + kit.r(1.4), y + 7 + kit.r(1.5), z + kit.r(1.4)],
      vel: [kit.r(0.06), 0.34, kit.r(0.06)],
      size: 2.1,
      grow: 0.12,
      life: 46,
      tint: t % 2 ? SOOT : ASH,
      alpha: 0.7 * k,
      lift: 0.002,
      drag: 0.97,
      from: 5,
      tilt: 3,
    });
  if (t % 2 === 0)
    kit.sparks([x + kit.r(2), y + kit.r(4, -4), z + kit.r(2)], 2, 0.7, {
      way: [0, 1, 0],
      spread: 0.7,
      life: 32,
      size: 0.16,
      color: [7, 3.2, 0.9],
      fall: -0.005,
    });
  if (t === 6 && y - floor < 14)
    kit.marks.add(GLOW.scar, {
      at: [x, groundAt(stage, x, z, y) + 0.24, z],
      size: 6,
      color: [0.03, 0.024, 0.022],
      alpha: 0.6,
      life: 260,
      spin: 0,
    });
  kit.lamps.flash([x, y + 2, z], [1, 0.52, 0.2], (700 + 160 * Math.sin(t * 0.9)) * k, 2);
}

export function smoke(kit: Kit, s: Shot, dir: Vector3, size: number): void {
  const [bx, bz] = [s.x - dir.x * 5 * size, s.z - dir.z * 5 * size];
  const rise = kit.r(5.4, 2.6) * size;
  kit.clouds.add({
    at: [bx + kit.r(1.2), s.y + rise, bz + kit.r(1.2)],
    vel: [-dir.x * 0.4 + kit.r(0.05), 0.14, -dir.z * 0.4 + kit.r(0.05)],
    size: 2.7 * size,
    grow: 0.17,
    life: 44,
    tint: s.age % 2 ? SOOT : ASH,
    alpha: 0.6,
    lift: 0.002,
    drag: 0.93,
    from: 9,
    tilt: 3,
  });
  if (s.age % 2 === 0)
    kit.sparks([bx, s.y + rise, bz], 1, 0.7, {
      way: [-dir.x, 0.3, -dir.z],
      spread: 0.6,
      life: 26,
      size: 0.14,
      color: [7, 3.2, 0.9],
    });
  kit.lamps.flash([s.x, s.y + 6 * size, s.z], [1, 0.52, 0.2], 620, 2);
}
