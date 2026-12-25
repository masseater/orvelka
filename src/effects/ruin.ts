import { FUSE, type Actor } from "#/motion/index.ts";
import type { V } from "#/render/index.ts";
import { alive, groundAt, type Fighter, type World } from "#/sim/index.ts";
import { gain, xyz } from "#/vec.ts";
import { LIMBS } from "./fighters.ts";
import { GLOW } from "./glows.ts";
import { SOOT, type Kit } from "./kit.ts";

export const PAINT: Record<string, V> = {
  halyard: [0.72, 0.68, 0.6],
  cutwater: [0.31, 0.04, 0.26],
  bollard: [0.7, 0.36, 0.06],
  kedge: [0.03, 0.3, 0.13],
  fresnel: [0.05, 0.08, 0.22],
  fid: [0.4, 0.62, 0.72],
  sextant: [0.7, 0.68, 0.62],
  harpoon: [0.72, 0.66, 0.54],
  fender: [0.75, 0.13, 0.01],
  foghorn: [0.12, 0.23, 0.36],
  limpet: [0.1, 0.12, 0.03],
  semaphore: [0.6, 0.58, 0.55],
  ballast: [0.24, 0.25, 0.28],
  skipjack: [0.47, 0.56, 0.63],
  outrigger: [0.02, 0.3, 0.28],
  capstan: [0.08, 0.1, 0.14],
  davit: [0.18, 0.08, 0.62],
};

export function demise(kit: Kit, w: World, at: V, machine: string | undefined, team: number): void {
  const paint = PAINT[machine ?? ""] ?? [0.4, 0.36, 0.32];
  const { stage } = w;
  const [x, y, z] = at;
  const floor = groundAt(stage, x, z, y + 4);
  const boom = (
    wait: number,
    dx: number,
    dy: number,
    dz: number,
    R: number,
    lumps: number,
    force: number,
  ): void =>
    kit.after(wait, () =>
      kit.boom([x + dx, y + dy, z + dz], R, {
        stage,
        paint,
        lumps,
        long: 0.9,
        force,
        scar: R > 10,
      }),
    );
  kit.boom([x + kit.r(1.5), y - 2, z + kit.r(1.5)], 5.5, {
    stage,
    paint,
    lumps: 3,
    long: 0.8,
    scar: false,
  });
  boom(4, kit.r(3), 4, kit.r(3), 5, 2, 0.5);
  kit.after(FUSE, () => {
    kit.glows.add(GLOW.orb, {
      at,
      size: 32,
      color: kit.sides.tone(team, 1.5, 0.2),
      alpha: 0.5,
      life: 10,
      hold: 0.1,
    });
    kit.boom([x, y + 1, z], 15, { stage, paint, lumps: 16, long: 1.05 });
    kit.sparks(at, 44, 4.2, { size: 0.12, life: 46, floor });
    kit.quake(x, y, z, 2.9);
  });
  boom(FUSE + 7, kit.r(9, 5), 7, kit.r(6), 6, 2, 0.4);
  boom(FUSE + 14, -kit.r(9, 5), 10, kit.r(6), 5, 2, 0.4);
  kit.quake(x, y, z, 1.6);
}

export function wreckage(kit: Kit, w: World, a: Actor): void {
  const { stage } = w;
  const { loose, pieces } = a.wreck;
  if (loose < 0) {
    if (a.wreck.t % 2 === 0)
      kit.sparks(xyz(a.point(LIMBS[Math.floor(kit.r(LIMBS.length - 0.01, 0))]!)), 4, 1.5, {
        life: 18,
        size: 0.1,
      });
    return;
  }
  pieces.forEach((p, i) => {
    const at = xyz(p.at);
    if (p.bump > 0.2) {
      const floor = groundAt(stage, p.at.x, p.at.z, p.at.y + 1);
      kit.puffs([p.at.x, floor, p.at.z], Math.round(3 + 4 * p.bump), {
        stage,
        size: 1.4 + 1.5 * p.bump,
        speed: 0.3 + 0.5 * p.bump,
        alpha: 0.6,
        life: 34,
        ring: 0.8,
      });
      kit.sparks([p.at.x, floor + 0.3, p.at.z], 3, 0.9, { life: 14, size: 0.09, floor });
      kit.quake(p.at.x, floor, p.at.z, 0.3 * p.bump);
    }
    if (!p.smoky || p.rest || loose > 54) return;
    const k = 1 - loose / 60;
    if ((loose + i) % 2 === 0)
      kit.clouds.add({
        at,
        size: (0.8 + p.girth * 0.7) * (0.6 + 0.5 * k),
        grow: 0.06,
        life: 34,
        tint: SOOT,
        alpha: 0.7 * k,
        lift: 0.004,
        vel: gain(xyz(p.v), 0.16),
        from: 10,
        rush: 1.6,
        tilt: 3,
      });
    if (loose < 26 && (loose + i) % 2)
      kit.glows.add(GLOW.orb, {
        at,
        size: (1.5 + p.girth) * k,
        color: [3.4, 1.05, 0.16],
        alpha: 0.75,
        life: 8,
        vel: gain(xyz(p.v), 0.4),
        hold: 0.25,
      });
    if ((loose + i) % 5 === 0) kit.sparks(at, 2, 0.7, { life: 16, size: 0.09 });
  });
}

export function crumble(kit: Kit, w: World, a: Actor, t: number): void {
  const spot = (): V => xyz(a.point(LIMBS[Math.floor(kit.r(LIMBS.length - 0.01, 0))]!));
  if (t % 2 === 0)
    kit.sparks(spot(), 3, 1.3, {
      life: 20,
      size: 0.13,
      floor: groundAt(w.stage, a.to.x, a.to.z, a.to.y + 3),
    });
  if (t % 3 === 0)
    kit.clouds.add({
      at: spot(),
      size: kit.r(1.7, 1),
      grow: 0.06,
      life: 40,
      tint: SOOT,
      alpha: 0.7,
      vel: [0, 0.1, 0],
      lift: 0.004,
      from: 6,
    });
  if (t % 11 === 4)
    kit.boom(spot(), kit.r(3.6, 2.4), {
      stage: w.stage,
      lumps: 2,
      long: 0.7,
      scar: false,
      paint: PAINT[a.rig.model.id]!,
      force: 0.8,
    });
}

export function smolder(kit: Kit, w: World, f: Fighter, g: number): void {
  if (!alive(f) || f.hp / f.hpMax >= 0.3) return;
  if (w.frame % 5 === 0)
    kit.clouds.add({
      at: [f.x + kit.r(1.4), f.y + kit.r(13, 8), f.z + kit.r(1.4)],
      vel: [0, 0.14, 0],
      size: 1.1,
      grow: 0.06,
      tint: SOOT,
      alpha: 0.6,
      life: 44,
      lift: 0.002,
      from: 6,
    });
  if (w.frame % 23 === 0)
    kit.sparks([f.x + kit.r(1.4), f.y + kit.r(13, 6), f.z + kit.r(1.4)], 5, 0.9, {
      life: 16,
      size: 0.1,
      floor: g,
    });
}
