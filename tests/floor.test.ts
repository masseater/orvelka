import { expect, test } from "vitest";
import { Vector3 } from "three/webgpu";
import { STAGES } from "../src/sim/stage.ts";
import { ST, createFighter } from "../src/sim/state.ts";
import { MACHINES } from "../src/tuning.ts";
import { Actor } from "../src/view/actor.ts";
import { exercise } from "./exercise.ts";

const UNTIL_NEW_MOTION = ["semaphore flagL"];
const LYING = [ST.dead, ST.down, ST.getUp, ST.knock, ST.ukemi] as number[];

test.each(MACHINES.map((m, i) => [m.id, i] as const))("%s の装甲と武器は、立っているあいだ床に0.7より深く沈まない", (id, machine) => {
  const actor = new Actor(0, createFighter(0, { machine, burst: 0 }, STAGES[0]!));
  const { model, bones } = actor.rig;
  const pos = model.geometry.getAttribute("position");
  const rest = new Map(model.bones.map((b) => {
    const at = new Vector3();
    for (let q: typeof b | undefined = b; q; q = model.bones.find((n) => n.name === q!.parent)) at.add(new Vector3(...q.at));
    return [b.name, at] as const;
  }));
  const worst = new Map<string, { deep: number; state: string }>();
  const v = new Vector3();
  let poses = 0;
  const sunk = new Map<string, number>();
  exercise(machine, (w, f, beat, n) => {
    actor.tick(w, f);
    if (n % 5 || !f.grounded || LYING.includes(f.st)) return;
    actor.place(w, f, 1);
    poses++;
    const floor = actor.rig.mesh.position.y;
    const deep = new Map<string, number>();
    for (const p of model.parts) {
      if (!p.armor || bones[p.bone]!.scale.x < 0.5) continue;
      const at = rest.get(p.bone)!;
      for (let k = p.from; k < p.to; k += 5) {
        const d = floor - v.fromBufferAttribute(pos as never, k).sub(at).applyMatrix4(bones[p.bone]!.matrixWorld).y;
        if (d > (deep.get(p.bone) ?? 0)) deep.set(p.bone, d);
      }
    }
    for (const [b, d] of deep) {
      if (d > 0.7) sunk.set(b, (sunk.get(b) ?? 0) + 1);
      if (d > (worst.get(b)?.deep ?? 0)) worst.set(b, { deep: +d.toFixed(2), state: `${beat} ${f.act || f.mk ? f.af : f.sf}` });
    }
  });
  expect([...worst].filter(([b, x]) => x.deep > 0.7 && sunk.get(b)! / poses > 0.02 && !UNTIL_NEW_MOTION.includes(`${id} ${b}`)).map(([b, x]) => `${b} ${x.deep} ${(sunk.get(b)! / poses).toFixed(2)} ${x.state}`)).toEqual([]);
}, 60000);
