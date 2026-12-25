import type { Vector3 } from "three/webgpu";
import type { Actor } from "#/motion/index.ts";
import type { V } from "#/render/index.ts";
import { aimedAt, alive, bySlot, type Fighter, type World } from "#/sim/index.ts";
import { center, xyz } from "#/vec.ts";
import { blares, inhale } from "./blare.ts";
import type { Kit } from "./kit.ts";
import { holes } from "./muzzles.ts";
import { aimOf, brew, foretell, omenOf } from "./omen.ts";
import { beadOf, gauge, sight } from "./ray.ts";

const DIAL = [
  [74, 5.3],
  [54, 6.8],
  [33, 5.9],
  [12, 7.4],
].flatMap(([turn, far]) =>
  [1, -1].map((s): [number, number, number] => [
    s * Math.sin((turn! * Math.PI) / 180) * far!,
    Math.cos((turn! * Math.PI) / 180) * far!,
    0,
  ]),
);

export function gather(kit: Kit, w: World, f: Fighter, a: Actor): void {
  const { stage } = w;
  const omen = omenOf(f);
  if (omen) {
    const foe = bySlot(w, aimedAt(f));
    a.place(w, f, 1);
    brew(
      kit,
      stage,
      f,
      omen,
      center(holes(a, omen.id)),
      foe && alive(foe) ? [foe.x, foe.y, foe.z] : null,
    );
  }
  if (blares(f.action?.id ?? "")) inhale(kit, w, f, a);
  const bead = beadOf(f);
  if (bead) {
    a.place(w, f, 1);
    gauge(
      kit,
      f,
      bead,
      center(holes(a, f.action!.id)),
      a.rig.bones["fan"] ? DIAL.map((at) => xyz(a.point("@fan", at))) : [],
    );
  }
}

export function telegraph(
  kit: Kit,
  w: World,
  f: Fighter,
  a: Actor,
  actors: readonly Actor[],
  eye: Vector3,
): void {
  const omen = omenOf(f);
  if (omen) {
    const foe = actors.find((q) => q.slot === aimedAt(f));
    const from = holes(a, omen.id);
    foretell(
      kit,
      w.stage,
      f,
      omen,
      from,
      center(from),
      xyz(a.at),
      a.yaw,
      foe && alive(bySlot(w, foe.slot)!) ? xyz(foe.at) : null,
      eye,
    );
  }
  const bead = beadOf(f);
  if (bead) {
    const foe = actors.find((q) => q.slot === aimedAt(f));
    const goal: V | null = bead.held >= 0 ? [f.aimX, f.aimY, f.aimZ] : foe ? xyz(foe.at) : null;
    sight(
      kit,
      w.stage,
      f.team,
      bead,
      center(holes(a, f.action!.id)),
      aimOf({ sp: f.action!.spawns![0]! }, xyz(a.at), a.yaw, f.side, goal),
      eye,
    );
  }
}
