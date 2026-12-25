import { Vector3 } from "three/webgpu";
import { clamp } from "#/math.ts";
import { share } from "#/mech/index.ts";
import { mix, type Actor } from "#/motion/index.ts";
import type { V } from "#/render/index.ts";
import { ST, type Fighter } from "#/sim/index.ts";
import { SYSTEM } from "#/tuning/index.ts";
import { charging, pace, sliding } from "./fighters.ts";
import type { Kit } from "./kit.ts";

export const flareOf = (f: Fighter): number => {
  const { stateFrame } = f;
  if (f.state === ST.act && f.action?.dive) return f.vy > 0.6 ? 2.3 : f.vy < -2 ? 1.6 : 1;
  const popped =
    f.state === ST.ukemi
      ? stateFrame
      : f.state === ST.getUp && f.rainbow === 1
        ? stateFrame - SYSTEM.react.popUp.from
        : -1;
  if (popped >= 0) return mix(2.4, 1, clamp((popped - 8) / 9, 0, 1));
  if (charging(f))
    return mix(2.3, clamp(0.5 + 0.45 * pace(f), 1, 2), clamp((f.moveFrame - 4) / 10, 0, 1));
  if (sliding(f)) return clamp(0.6 + 0.5 * pace(f), 1, 1.9);
  if (f.state === ST.dash) return stateFrame < 4 ? 0.6 : clamp(0.35 + 0.5 * pace(f), 0.9, 2.6);
  if (f.state === ST.morph) return stateFrame < 6 ? 0.6 : stateFrame < 22 ? 2.4 : 1.6;
  if (f.state !== ST.rise) return 1;
  return f.hop > 0 ? (stateFrame < 14 ? 2 : 1.3) : clamp(0.55 + 0.75 * f.vy, 0.75, 1.75);
};

export const brawn = (f: Fighter): number =>
  f.state === ST.rise ? clamp(1.5 - 0.5 * f.vy, 0.9, 1.3) : 1;

export function jets(kit: Kit, f: Fighter, a: Actor, tint: V): void {
  const heat = Math.max(0, a.motion.cur.heat);
  const boat = a.rig.model.craft ? f.fold / SYSTEM.morph.foldFrames : 0;
  const flare =
    f.state === ST.knock ? mix(2.3, 1, clamp((a.motion.awake - 3) / 9, 0, 1)) : flareOf(f);
  const wide = brawn(f);
  const n = new Vector3();
  a.rig.model.nozzles.forEach((z, i) => {
    const on = z.craft ? share(boat, [0.5, 1]) : 1 - share(boat, [0, 0.6]);
    const { floats, davits } = a.motion,
      side = z.bone.endsWith("L") ? "L" : "R",
      crane = z.bone.startsWith("crane");
    const loose = crane
      ? davits!.thrust(side)
      : z.craft && z.bone.startsWith("float")
        ? (floats?.thrust(side) ?? 0)
        : 0;
    if (crane && !loose) return;
    if (f.state === ST.ground && !loose && z.group === "leg") return;
    const k =
      Math.max(loose, on) *
      (loose
        ? 1
        : z.group === "sail"
          ? Math.max(0, heat - 0.25) * Math.min(1, Math.max(0, a.motion.cur.sail) * 1.6)
          : z.group === "leg"
            ? Math.max(0, heat - 0.45) * 1.5
            : heat);
    if (k < 0.12) return;
    const b = a.rig.bones[z.bone]!;
    n.set(...z.dir)
      .normalize()
      .transformDirection(b.matrixWorld);
    const bore = Math.min(z.r, 0.3 + z.r * 0.4);
    kit.beams.jet(
      new Vector3(...z.at).applyMatrix4(b.matrixWorld),
      n,
      bore * (0.95 + 0.3 * k) * (0.8 + 0.2 * flare) * wide,
      Math.min(bore, 0.5) * (5 + 17 * k) * flare,
      tint,
      i + a.slot * 7,
      a.slot,
    );
  });
}
