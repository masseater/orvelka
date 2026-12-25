import { cos, sin } from "#/math.ts";
import { ST } from "#/sim/index.ts";
import { beamOf, type Spawn } from "#/tuning/index.ts";
import type { X } from "./buttons.ts";
import type { Kit } from "./kit.ts";
import type { Scene } from "./scene.ts";

export function beamMisses(kit: Kit, { me, foe, distance }: Scene, { at, shot }: Spawn): boolean {
  return (
    me.moveFrame > at + distance / shot.speed + kit.skill.noticesAfter[1] + (shot.bend ? 26 : 10) &&
    (foe.untouchable > 0 || foe.state < ST.stagger)
  );
}

export function keepsShining(kit: Kit, scene: Scene): boolean {
  const { me } = scene;
  const beam = me.action && beamOf(me.action);
  return !!beam && me.moveFrame <= beam.at + beam.shot.life && !beamMisses(kit, scene, beam);
}

export function beamLever({ me, foe, own: { beam } }: Scene): X {
  const [dx, dz] = [foe.x - me.x, foe.z - me.z];
  return (beam
    ? (dx - beam.x) * cos(beam.yaw) - (dz - beam.z) * sin(beam.yaw)
    : dz * foe.vx - dx * foe.vz) > 0
    ? -1
    : 1;
}
