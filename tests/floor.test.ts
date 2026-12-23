import { expect, test } from "vitest";
import { Vector3 } from "three/webgpu";
import { Cpu } from "../src/ai/cpu.ts";
import { NEUTRAL } from "../src/sim/input.ts";
import { groundAt } from "../src/sim/stage.ts";
import { ST, createWorld } from "../src/sim/state.ts";
import { stepWorld } from "../src/sim/world.ts";
import { MACHINES } from "../src/tuning.ts";
import { Actor } from "../src/view/actor.ts";

const STATE: Record<number, string> = Object.fromEntries(Object.entries(ST).map(([k, v]) => [v, k]));

test.each(MACHINES.map((m, i) => [m.id, i] as const))("%s の装甲と武器は、立っているあいだ床に0.7より深く沈まない", (_, machine) => {
  const w = createWorld({ stage: 0, seed: 21 + machine, slots: [{ machine, burst: 0 }, null, { machine: machine === 1 ? 0 : 1, burst: 0 }, null] });
  const minds = w.fighters.map((f) => new Cpu(f.slot, 3, 9));
  const f = w.fighters[0]!;
  const actor = new Actor(0, f);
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
  for (let i = 0; i < 2400 && !w.over; i++) {
    stepWorld(w, [0, 1, 2, 3].map((s) => minds.find((m) => m.slot === s)?.think(w) ?? NEUTRAL));
    actor.tick(w, f);
    const idle = [ST.dead, ST.down, ST.getUp, ST.knock, ST.ukemi] as number[];
    if (i % 5 || !f.grounded || idle.includes(f.st)) continue;
    actor.place(w, f, 1);
    if ([[9, 0], [-9, 0], [0, 9], [0, -9]].some(([x, z]) => Math.abs(groundAt(w.stage, f.x + x!, f.z + z!, 99) - f.y) > 0.3)) continue;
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
      if (d > (worst.get(b)?.deep ?? 0)) worst.set(b, { deep: +d.toFixed(2), state: `${STATE[f.st]}:${f.mk || f.act?.id || ""}` });
    }
  }
  expect([...worst].filter(([b, x]) => x.deep > 0.7 && sunk.get(b)! / poses > 0.02).map(([b, x]) => `${b} ${x.deep} ${(sunk.get(b)! / poses).toFixed(2)} ${x.state}`)).toEqual([]);
}, 60000);
