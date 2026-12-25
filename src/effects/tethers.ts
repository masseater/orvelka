import { Quaternion, Vector3 } from "three/webgpu";
import { mix, type Actor } from "#/motion/index.ts";
import { aimedAt, type Fighter } from "#/sim/index.ts";
import { chain, slack, whip } from "./chains.ts";
import type { Kit } from "./kit.ts";
import type { Volleys } from "./volleys.ts";

export function moor(
  kit: Kit,
  volleys: Volleys,
  f: Fighter,
  a: Actor,
  actors: readonly Actor[],
  alpha: number,
): void {
  const { deed, before, lead } = a.motion;
  for (const { side, bob } of lead?.tethers ?? [])
    chain(kit, slack(a.point(`@wrist${side}`), a.point(bob), 0.3));
  if (!deed?.lash && !deed?.moor) return;
  const foe =
    actors.find((o) => o.slot === aimedAt(f))?.point("@chest") ?? a.point("@chest", [0, 0, 14]);
  const anchor = (at: Vector3, way: Vector3): void =>
    volleys.prop(
      "hook",
      f.team,
      at,
      new Quaternion().setFromUnitVectors(new Vector3(0, 0, 1), way),
      1.6,
    );
  if (deed.lash) {
    const [was, now] = [before?.lash ?? deed.lash, deed.lash];
    const { at, way } = whip(
      kit,
      f.team,
      a.point(now.way > 0 ? "@wristR" : "@wristL", [0, -1.6, 0]),
      foe,
      { turn: mix(was.turn, now.turn, alpha), far: mix(was.far, now.far, alpha), way: now.way },
    );
    anchor(at, way);
  }
  if (deed.moor && deed.moor.k > 0.02 && f.hitsLanded > 0)
    for (const side of deed.moor.sides) {
      const hand = a.point(`@wrist${side}`, [0, -1.6, 0]);
      const at = hand.clone().lerp(foe, deed.moor.k);
      chain(kit, slack(hand, at, 0.4));
      anchor(at, foe.clone().sub(hand).normalize());
    }
}
