import { Matrix4, Vector3 } from "three/webgpu";
import { expect, test } from "vite-plus/test";
import { Cpu } from "#/ai/index.ts";
import { Actor, Clearance } from "#/motion/index.ts";
import { ST, createWorld, stepWorld } from "#/sim/index.ts";
import { MACHINES } from "#/tuning/index.ts";

const PAIRS = (["L", "R"] as const).flatMap(
  (n) =>
    [
      [`shoulder${n}`, "chest"],
      [`elbow${n}`, "chest"],
      [`pauldron${n}`, `shoulder${n}`],
      [`pauldron${n}`, "head"],
      [`skirtF${n}`, `hip${n}`],
      [`skirtS${n}`, `hip${n}`],
      [`toe${n}`, `knee${n}`],
    ] as const,
);

test("めり込みの直しを1コマおきに解く遠い機体でも、部位が重なる深さは、毎コマ解く機体とほとんど変わらない", () => {
  const w = createWorld({
    stage: 0,
    seed: 5,
    slots: [0, 1, 2, 3].map((machine) => ({ machine, burst: 0 })),
  });
  const minds = w.fighters.map((f) => new Cpu(f.slot, 3, 5));
  const [every, half] = (["whole", "half"] as const).map((heed) =>
    w.fighters.map((f) => {
      const a = new Actor(f.slot, f);
      a.motion.heed = heed;
      return { a, gauge: new Clearance(a.rig.model, a.rig.bones).gauge(PAIRS), sum: 0 };
    }),
  );
  let ticks = 0;
  for (; ticks < 500 && !w.over; ticks++) {
    stepWorld(
      w,
      minds.map((m) => m.think(w)),
    );
    for (const set of [every!, half!])
      for (const q of set) {
        const f = w.fighters.find((o) => o.slot === q.a.slot)!;
        q.a.tick(w, f, (slot) => set.find((o) => o.a.slot === slot)?.a.motion);
        q.a.place(w, f, 1);
        q.sum += q.gauge();
      }
  }
  every!.forEach((q, i) =>
    expect(half![i]!.sum / ticks, q.a.rig.model.id).toBeLessThan(q.sum / ticks + 0.03),
  );
}, 60_000);

test("画面に映るかを決める球から、離れた腕も、砕けた破片もはみ出さない", () => {
  const [p, mid] = [new Vector3(), new Vector3()];
  for (let first = 0; first < MACHINES.length; first += 4) {
    const w = createWorld({
      stage: 0,
      seed: first + 1,
      slots: [0, 1, 2, 3].map((k) => ({ machine: (first + k) % MACHINES.length, burst: 0 })),
    });
    const minds = w.fighters.map((f) => new Cpu(f.slot, 4, first + 1));
    const actors = w.fighters.map((f) => new Actor(f.slot, f));
    for (let n = 0; n < 600; n++) {
      stepWorld(
        w,
        minds.map((c) => c.think(w)),
      );
      if (n === 500)
        for (const a of actors) {
          const f = w.fighters.find((o) => o.slot === a.slot)!;
          a.perish(w, f, 3);
          f.state = ST.dead;
        }
      for (const a of actors) {
        const f = w.fighters.find((o) => o.slot === a.slot)!;
        a.tick(w, f, (slot) => actors.find((o) => o.slot === slot)?.motion);
        if (n % 40) continue;
        a.place(w, f, 1);
        const { mesh, model } = a.rig;
        const { bones, rest } = mesh.joints;
        const skin = bones.map((bone, i) =>
          new Matrix4().multiplyMatrices(bone.matrixWorld, rest[i]!),
        );
        mid.copy(mesh.boundingSphere.center).applyMatrix4(mesh.matrixWorld);
        const checkLevel = (shape: (typeof model.levels)[number], stride: number) => {
          const [at, bone] = [shape.getAttribute("position"), shape.getAttribute("skinIndex")];
          let far = 0;
          for (let i = n % stride; i < at.count; i += stride) {
            const b = bone.getX(i);
            far = Math.max(
              far,
              p.fromBufferAttribute(at, i).applyMatrix4(skin[b]!).distanceTo(mid),
            );
          }
          expect(far, `${model.id} ${n}`).toBeLessThan(mesh.boundingSphere.radius);
        };
        const last = model.levels.at(-1)!;
        checkLevel(last, 97);
        if (model.levels[0] && model.levels[0] !== last) checkLevel(model.levels[0], 251);
      }
    }
  }
}, 120_000);
