import { Vector3 } from "three/webgpu";
import { clamp } from "#/math.ts";
import type { Actor } from "#/motion/index.ts";
import type { V } from "#/render/index.ts";
import type { Fighter, World } from "#/sim/index.ts";
import { gain, xyz } from "#/vec.ts";
import { under } from "./fighters.ts";
import { GLOW } from "./glows.ts";
import { heated } from "./jets.ts";
import type { Kit } from "./kit.ts";

export function refit(kit: Kit, w: World, f: Fighter, out: boolean): void {
  const { stage } = w;
  const way: V = [Math.sin(f.yaw), 0, Math.cos(f.yaw)];
  const at: V = [f.x, f.y + 8, f.z];
  const g = under(w, f);
  const go: V = [f.vx * 0.85, 0, f.vz * 0.85];
  if (!out) {
    kit.sparks(at, 9, 1.5, { way: gain(way, 0.6), spread: 0.8, life: 14, size: 0.12 });
  }
  for (const s of [-1, 1])
    for (let i = 0; i < 4; i++) {
      const [x, z] = [way[2] * s, -way[0] * s];
      kit.clouds.add({
        at: [at[0] + x * 2.4, at[1] + kit.r(3), at[2] + z * 2.4],
        vel: [x * kit.r(1.1, 0.5) + go[0], kit.r(0.16), z * kit.r(1.1, 0.5) + go[2]],
        size: kit.r(2.6, 1.6),
        grow: 0.11,
        life: 24,
        tint: [0.9, 0.88, 0.84],
        alpha: 0.52,
        drag: 0.9,
        from: kit.r(26, 14),
      });
    }
  if (f.y - g < 9) kit.skirt([f.x, g, f.z], 13, { stage, tall: 2.6, alpha: 0.6, life: 34 });
}

export function ignite(kit: Kit, f: Fighter, a: Actor, tint: V): void {
  const { stern, low, top } = a.motion.helm!.hull;
  const way: V = [Math.sin(f.yaw), 0, Math.cos(f.yaw)];
  const at = xyz(a.rig.bones["root"]!.localToWorld(new Vector3(0, (low + top) / 2, stern)));
  const go: V = [f.vx * 0.5, 0, f.vz * 0.5];
  kit.glows.add(GLOW.disc, {
    at,
    vel: go,
    size: 2.4,
    grow: 1.5,
    color: heated(tint, 3, 0.4),
    alpha: 0.7,
    life: 10,
    normal: way,
    spin: 0,
    hold: 0.2,
  });
  kit.glows.add(GLOW.disc, {
    at: [f.x, at[1], f.z],
    vel: gain(go, 1.4),
    size: 5,
    grow: 1.5,
    color: kit.sides.tone(f.team, 1.4, 0.35),
    alpha: 0.85,
    life: 12,
    normal: way,
    spin: 0,
    hold: 0.8,
    drag: 0.97,
  });
  kit.glows.add(GLOW.orb, {
    at,
    vel: go,
    size: 6.5,
    color: heated(tint, 3.6, 0.2),
    life: 6,
    alpha: 0.7,
    hold: 0.1,
  });
  kit.sparks(at, 14, 2, {
    color: heated(tint, 7, 0.15),
    way: gain(way, -0.6),
    spread: 0.35,
    life: 14,
    size: 0.12,
  });
  kit.lamps.flash(
    [at[0] - way[0] * 6, at[1] + 1, at[2] - way[2] * 6],
    heated(tint, 1, 0.5),
    420,
    8,
  );
  kit.quake(f.x, f.y, f.z, 0.3, f.slot);
}

export function wash(kit: Kit, w: World, f: Fighter, a: Actor): void {
  const v = Math.hypot(f.vx, f.vz);
  const { helm } = a.motion;
  const wide = helm?.hull.wide ?? 4;
  const [dx, dz] = [Math.sin(f.yaw), Math.cos(f.yaw)];
  if (w.frame % 2 === 0)
    for (let i = 0; i < Math.round(clamp((v - 1.4) * 1.2, 1, 3)); i++) {
      const o = kit.r(wide * 1.8);
      kit.glows.add(GLOW.streak, {
        at: [f.x + dz * o + dx * 9, f.y + kit.r(11, -1), f.z - dx * o + dz * 9],
        vel: [-f.vx * 0.12, -f.vy * 0.12, -f.vz * 0.12],
        size: 0.08,
        color: [1.9, 1.75, 1.5],
        alpha: 0.6,
        life: 12,
        drag: 0.98,
        stretch: 30,
      });
    }
}
