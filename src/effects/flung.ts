import { Vector3 } from "three/webgpu";
import type { Actor } from "#/motion/index.ts";
import type { V } from "#/render/index.ts";
import { helpless, type Fighter, type World } from "#/sim/index.ts";
import { gain, xyz } from "#/vec.ts";
import { LIMBS, under } from "./fighters.ts";
import { GLOW } from "./glows.ts";
import { ASH, SOOT, STEAM, type Kit } from "./kit.ts";

export function thrown(kit: Kit, w: World, f: Fighter, a: Actor, g: number): void {
  const { awake } = a.motion;
  if (helpless(f)) {
    a.place(w, f, 0);
    const was = a.point("@chest").clone();
    a.place(w, f, 1);
    const now = a.point("@chest");
    const n = f.hitstop ? 0 : Math.min(4, Math.ceil(now.distanceTo(was) / 1.1));
    for (let i = 1; i <= n; i++) {
      const p = was.clone().lerp(now, (i - kit.r(1, 0)) / n);
      kit.clouds.add({
        at: [p.x + kit.r(0.5), p.y + kit.r(0.5), p.z + kit.r(0.5)],
        size: kit.r(1.9, 1),
        grow: 0.09,
        tint: SOOT,
        alpha: 0.24,
        life: kit.r(34, 20),
        from: 5,
      });
    }
    if (w.frame % 4 === 0)
      kit.sparks(xyz(a.point(LIMBS[(w.frame >> 2) % LIMBS.length]!)), 4, 0.6, {
        life: 16,
        size: 0.13,
        floor: g,
      });
    return;
  }
  if (!awake && w.frame % 3 === 0)
    kit.clouds.add({
      at: [f.x, f.y + 8, f.z],
      size: 1.9,
      grow: 0.08,
      tint: ASH,
      alpha: 0.45,
      life: 32,
    });
  if (!awake || awake > 12 || f.hitstop) return;
  a.place(w, f, 1);
  for (const { at, dir, bone } of a.rig.model.nozzles.filter(
    (z) => z.group === "back" && !z.craft,
  )) {
    const b = a.rig.bones[bone]!;
    const p = xyz(b.localToWorld(new Vector3(...at)));
    const way = new Vector3(...dir).normalize().transformDirection(b.matrixWorld);
    if (awake === 1)
      kit.glows.add(GLOW.star, {
        at: p,
        vel: [f.vx, f.vy, f.vz],
        size: 4.2,
        color: [7, 5.2, 3],
        life: 6,
        hold: 0.5,
        front: 2,
      });
    if (awake % 2)
      kit.clouds.add({
        at: p,
        vel: [way.x * 1.5 + f.vx, way.y * 1.5 + f.vy, way.z * 1.5 + f.vz],
        size: 0.9,
        grow: 0.2,
        tint: STEAM,
        alpha: 0.5 - awake * 0.03,
        life: 18,
        drag: 0.86,
      });
  }
}

export function heave(kit: Kit, w: World, f: Fighter, tone: V): void {
  const g = under(w, f);
  kit.marks.add(GLOW.disc, {
    at: [f.x, g + 0.5, f.z],
    size: 4,
    grow: 2.4,
    color: gain(tone, 2.6),
    alpha: 0.9,
    life: 16,
    spin: 0,
    hold: 0.85,
  });
  for (let i = 0; i < 12; i++) {
    const [dx, , dz] = kit.around();
    kit.glows.add(GLOW.streak, {
      at: [f.x + dx * 6, f.y + kit.r(9), f.z + dz * 6],
      vel: [0, kit.r(2.8, 1.6), 0],
      size: 0.24,
      stretch: 2.2,
      color: gain(tone, 4),
      life: kit.r(24, 14),
      hold: 0.85,
    });
  }
  kit.skirt([f.x, g, f.z], 13, { stage: w.stage, from: 3, tall: 3.2, alpha: 0.6, life: 36 });
}
