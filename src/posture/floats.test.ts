import { Vector3 } from "three/webgpu";
import { expect, test } from "vite-plus/test";
import { Cpu } from "#/ai/index.ts";
import { Actor } from "#/motion/index.ts";
import { ST, createWorld, stepWorld } from "#/sim/index.ts";
import { machineIndex } from "#/tuning/index.ts";

const BROADSIDE = machineIndex("outrigger");

test.each([1, 2, 3])(
  "離した砲は、狙う敵が替わっても倒れても壁のそばを通っても、消えて別の所に出ず、弾は砲口から出る（種%i）",
  (seed) => {
    const w = createWorld({
      stage: seed % 3,
      seed,
      slots: [BROADSIDE, 6, BROADSIDE, 10].map((machine) => ({ machine, burst: 0 })),
    });
    const minds = w.fighters.map((f) => new Cpu(f.slot, 4, seed));
    const crews = w.fighters
      .filter((f) => f.machine === BROADSIDE)
      .map((f) => ({ actor: new Actor(f.slot, f), was: [] as Vector3[] }));
    let farthest = 0;
    const gaps: number[] = [];
    for (let t = 0; t < 1500 && !w.over; t++) {
      stepWorld(
        w,
        minds.map((m) => m.think(w)),
      );
      for (const crew of crews) {
        const { actor, was } = crew;
        const f = w.fighters.find((o) => o.slot === actor.slot)!;
        const from = { ...actor.motion.now };
        actor.tick(w, f);
        actor.place(w, f, 1);
        const at = actor.motion.now;
        const base = new Vector3(at.x, at.y, at.z);
        const { list } = actor.motion.floats!;
        crew.was = list.map((x) =>
          new Vector3().setFromMatrixPosition(x.bone.matrixWorld).sub(base),
        );
        const steady =
          f.state !== ST.dead &&
          !f.fold &&
          base.distanceTo(new Vector3(from.x, from.y, from.z)) < 9;
        for (const [i, x] of list.entries())
          if (steady && x.k === 1 && was[i])
            farthest = Math.max(farthest, crew.was[i]!.distanceTo(was[i]));
        if (f.mode === 1 && f.action?.spawns?.some((s) => s.away))
          for (const e of w.events)
            if (e.t === "shoot" && e.a === f.slot && !e.v)
              gaps.push(
                Math.min(
                  ...list.map((x) =>
                    x.bone.localToWorld(x.mouth.clone()).distanceTo(new Vector3(e.x, e.y, e.z)),
                  ),
                ),
              );
      }
    }
    gaps.sort((a, b) => a - b);
    expect(farthest).toBeGreaterThan(1);
    expect(farthest).toBeLessThan(15);
    expect(gaps.length).toBeGreaterThan(5);
    expect(gaps[Math.floor(gaps.length * 0.85)]).toBeLessThan(5);
  },
  60_000,
);
