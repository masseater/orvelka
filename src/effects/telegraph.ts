import type { Vector3 } from "three/webgpu";
import type { Actor } from "#/motion/index.ts";
import { aimedAt, bySlot, lineOfFire, type Fighter, type World } from "#/sim/index.ts";
import type { Spawn } from "#/tuning/index.ts";
import { center, xyz, type V3 } from "#/vec.ts";
import { blares, inhale } from "./blare.ts";
import type { Kit } from "./kit.ts";
import { holes } from "./muzzles.ts";
import { brew, foretell, omenOf } from "./omen.ts";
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

function lineOf(w: World, f: Fighter, sp: Spawn, a: Actor, actors: readonly Actor[]): V3 {
  const { way, far } = lineOfFire(w, f, sp);
  const foe = f.tracking ? actors.find((q) => q.slot === aimedAt(f)) : undefined;
  if (!far || !foe) return way;
  const body = bySlot(w, foe.slot)!;
  const [x, y, z] = [
    way[0] * far + foe.at.x - body.x - a.at.x + f.x,
    way[1] * far + foe.at.y - body.y - a.at.y + f.y,
    way[2] * far + foe.at.z - body.z - a.at.z + f.z,
  ];
  const long = Math.max(0.01, Math.hypot(x, y, z));
  return [x / long, y / long, z / long];
}

export function gather(kit: Kit, w: World, f: Fighter, a: Actor): void {
  const { stage } = w;
  const omen = omenOf(f);
  if (omen) {
    a.place(w, f, 1);
    brew(kit, stage, f, omen, center(holes(a, omen.id)), lineOfFire(w, f, omen.sp).way);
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
    const from = holes(a, omen.id);
    foretell(
      kit,
      w.stage,
      f,
      omen,
      from,
      center(from),
      xyz(a.at),
      lineOf(w, f, omen.sp, a, actors),
      eye,
    );
  }
  const bead = beadOf(f);
  if (bead) {
    sight(
      kit,
      w.stage,
      f.team,
      bead,
      center(holes(a, f.action!.id)),
      lineOf(w, f, f.action!.spawns![0]!, a, actors),
      eye,
    );
  }
}
