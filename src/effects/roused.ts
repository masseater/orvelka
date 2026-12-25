import type { Actor } from "#/motion/index.ts";
import { lin, type V } from "#/render/index.ts";
import { limp, type Fighter, type SimEvent, type World } from "#/sim/index.ts";
import { gain } from "#/vec.ts";
import { under } from "./fighters.ts";
import { heave } from "./flung.ts";
import { GLOW } from "./glows.ts";
import type { Kit } from "./kit.ts";

export const BURST_TINT: readonly V[] = [
  lin(0xff5a26),
  lin(0x5fd0a8),
  lin(0xffb01e),
  lin(0xf2e6ff),
];

export function rouse(kit: Kit, w: World, e: SimEvent, f?: Fighter, actor?: Actor): void {
  const { stage } = w;
  const at: V = [e.x, e.y, e.z];
  const c = BURST_TINT[f?.burstType ?? 0]!;
  kit.glows.add(GLOW.star, { at, size: 13, color: gain(c, 5), life: 7 });
  kit.glows.add(GLOW.orb, {
    at,
    size: 20,
    color: gain(c, 1.8),
    life: 16,
    alpha: 0.8,
    hold: 0.2,
  });
  kit.glows.add(GLOW.ring, { at, size: 5, grow: 3.2, color: gain(c, 3), life: 12, spin: 0 });
  kit.sparks(at, 34, 2.8, { color: gain(c, 7), size: 0.2, life: 32, fall: -0.012 });
  kit.lamps.flash(at, c, 5200, 24);
  if (f) {
    const g = under(w, f);
    if (f.y - g < 8)
      kit.skirt([f.x, g, f.z], 25, { stage, from: 5, tall: 4.4, alpha: 0.75, life: 46 });
  }
  if (actor) actor.rig.uniforms.tint.value.setRGB(...c);
  if (f)
    for (const v of w.fighters)
      if (v.team !== f.team && v.lastHitBy === f.slot && limp(v)) heave(kit, w, v, c);
  kit.quake(e.x, e.y, e.z, 0.9, e.a);
}

export function aura(kit: Kit, w: World, f: Fighter): void {
  if (f.burstLeft <= 0) return;
  const c = BURST_TINT[f.burstType]!;
  if (w.frame % 2 === 0)
    kit.glows.add(GLOW.streak, {
      at: [f.x + kit.r(3.4), f.y + kit.r(12, 0), f.z + kit.r(3.4)],
      vel: [0, kit.r(0.8, 0.35), 0],
      size: 0.17,
      color: gain(c, 5),
      life: 20,
      drag: 0.98,
      stretch: 4.5,
    });
  if (w.frame % 4 === 0)
    kit.glows.add(GLOW.orb, {
      at: [f.x, f.y + 9, f.z],
      size: 15,
      color: gain(c, 0.8),
      life: 10,
      alpha: 0.3,
      hold: 0,
    });
  kit.lamps.flash([f.x, f.y + 5, f.z], c, 380, 2);
}
