import { Vector3 } from "three/webgpu";
import { expect, test } from "vite-plus/test";
import { mechOf } from "#/mech/index.ts";
import { ST } from "#/sim/index.ts";
import { MACHINES } from "#/tuning/index.ts";
import { exercise } from "./exercise.ts";

const LYING = [ST.dead, ST.down, ST.getUp, ST.knock, ST.ukemi] as number[];

test.each(MACHINES.flatMap((m, i) => (m.draft ? [] : [[m.id, i] as const])))(
  "%s の装甲と武器は、立っているあいだ床に0.7より深く沈まない",
  (id, machine) => {
    const model = mechOf(id);
    const pos = model.solid.getAttribute("position");
    const rest = new Map(
      model.bones.map((b) => {
        const at = new Vector3();
        for (let q: typeof b | undefined = b; q; q = model.bones.find((n) => n.name === q!.parent))
          at.add(new Vector3(...q.at));
        return [b.name, at] as const;
      }),
    );
    const worst = new Map<string, { deep: number; state: string }>();
    const v = new Vector3();
    let poses = 0;
    const sunk = new Map<string, number>();
    exercise(machine, (w, f, beat, n, actor) => {
      if (n % 5 || !f.grounded || LYING.includes(f.state)) return;
      actor.place(w, f, 1);
      const { bones } = actor.rig;
      poses++;
      const floor = actor.rig.mesh.position.y;
      const deep = new Map<string, number>();
      for (const p of model.parts) {
        if (!p.armor || bones[p.bone]!.scale.x < 0.5) continue;
        const at = rest.get(p.bone)!;
        for (let k = p.from; k < p.to; k += 5) {
          const d =
            floor -
            v
              .fromBufferAttribute(pos as never, k)
              .sub(at)
              .applyMatrix4(bones[p.bone]!.matrixWorld).y;
          if (d > (deep.get(p.bone) ?? 0)) deep.set(p.bone, d);
        }
      }
      for (const [b, d] of deep) {
        if (d > 0.7) sunk.set(b, (sunk.get(b) ?? 0) + 1);
        if (d > (worst.get(b)?.deep ?? 0))
          worst.set(b, {
            deep: +d.toFixed(2),
            state: `${beat} ${f.action || f.meleeKey ? f.moveFrame : f.stateFrame}`,
          });
      }
    });
    expect(
      [...worst]
        .filter(([b, x]) => x.deep > 0.7 && sunk.get(b)! / poses > 0.02)
        .map(([b, x]) => `${b} ${x.deep} ${(sunk.get(b)! / poses).toFixed(2)} ${x.state}`),
    ).toEqual([]);
  },
  60000,
);
