import { Vector3 } from "three/webgpu";
import { describe, expect, test } from "vite-plus/test";
import { NEUTRAL, type Shot, type SimEvent } from "#/sim/index.ts";
import { enter, parse, rig } from "#/trials/index.ts";
import { CARDS, MACHINES, isMelee, type ActionDef } from "#/tuning/index.ts";
import { trackOf } from "./track.ts";

const LONG = 200;
const PALM = new Vector3(0.6, -0.4, 0.2);

function fired(machine: number): { shot: Shot; from: SimEvent }[] {
  const seen: { shot: Shot; from: SimEvent }[] = [];
  for (const c of CARDS.values()) {
    if (c.machine !== machine || isMelee(c.def) || !(c.def as ActionDef).spawns?.length) continue;
    const r = rig([machine, null, machine === 1 ? 0 : 1, null], { dist: 100 });
    const [me, foe] = r.w.fighters;
    Object.assign(foe!, { hp: 9999, hpMax: 9999 });
    r.play(["5*2"]);
    const words = parse(enter(me!, c));
    for (let t = 0; t < LONG; t++) {
      r.step([words[t] ?? NEUTRAL, NEUTRAL, NEUTRAL, NEUTRAL]);
      for (const from of r.w.events) {
        const shot = from.t === "shoot" && r.w.shots.find((s) => s.id === from.b);
        if (shot && shot.age === 1 && Math.hypot(shot.vx, shot.vy, shot.vz) > 1)
          seen.push({ shot: { ...shot }, from: { ...from } });
      }
    }
  }
  return seen.filter(({ shot: { spec } }) => spec.kind !== "laser" && spec.look !== "ray");
}

describe("撃った弾は", () => {
  test.each(MACHINES.map((m, i) => [m.name, i] as const))(
    "%s の銃口から現れ、航跡も銃口から伸びる",
    (_, machine) => {
      for (const { shot, from } of fired(machine)) {
        const at = new Vector3(from.x, from.y, from.z);
        const { now, pts } = trackOf(shot, PALM.clone(), 0);
        const [root] = pts;
        expect(now.distanceTo(at), `${shot.source} の現れる位置`).toBeLessThan(0.1);
        expect(root, `${shot.source} の航跡の根元`).toBeDefined();
        expect(
          at.add(PALM).distanceTo(new Vector3(root!.x, root!.y, root!.z)),
          `${shot.source} の航跡の根元`,
        ).toBeLessThan(0.1);
      }
    },
  );
});
