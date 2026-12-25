import { Vector3 } from "three/webgpu";
import { expect, test } from "vite-plus/test";
import { mechOf } from "#/mech/index.ts";
import { Actor } from "#/motion/index.ts";
import { NEUTRAL, stepWorld } from "#/sim/index.ts";
import { rig, struck } from "#/trials/index.ts";
import { MACHINES } from "#/tuning/index.ts";

const KNELT = 32;
const KNEES = ["kneeL", "kneeR"] as const;

test.each(MACHINES.flatMap((m, i) => (m.draft ? [] : [[m.id, i] as const])))(
  "%s は、膝つきよろけで片膝を地面に着ける",
  (id, machine) => {
    const model = mechOf(id);
    const pos = model.solid.getAttribute("position");
    const { w } = rig([machine, null, machine ? 0 : 1, null], { dist: 60 });
    const [me, foe] = w.fighters;
    const actor = new Actor(me!.slot, me!);
    const pass = (): void => {
      stepWorld(w, [NEUTRAL, NEUTRAL, NEUTRAL, NEUTRAL]);
      actor.tick(w, me!);
    };
    for (let t = 0; t < 20; t++) pass();
    struck(w, me!, foe!, "kneel", 0, -1, false);
    while (me!.stateFrame < KNELT) pass();
    actor.place(w, me!, 1);
    const at = new Vector3();
    const low = KNEES.map((name) => {
      const root = new Vector3();
      for (
        let q = model.bones.find((b) => b.name === name);
        q;
        q = model.bones.find((b) => b.name === q!.parent)
      )
        root.add(at.set(...q.at));
      let y = Infinity;
      for (const p of model.parts)
        if (p.bone === name)
          for (let k = p.from; k < p.to; k++)
            y = Math.min(
              y,
              at
                .fromBufferAttribute(pos as never, k)
                .sub(root)
                .applyMatrix4(actor.rig.bones[name]!.matrixWorld).y - me!.y,
            );
      return y;
    });
    expect(Math.min(...low)).toBeLessThan(0.5);
    expect(Math.min(...low)).toBeGreaterThan(-0.9);
  },
);
