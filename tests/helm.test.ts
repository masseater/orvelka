import { describe, expect, test } from "vitest";
import { Vector3 } from "three/webgpu";
import type { MechModel } from "../src/mech/build.ts";
import { mechOf } from "../src/mech/index.ts";
import { NEUTRAL } from "../src/sim/input.ts";
import { ST, type Fighter } from "../src/sim/state.ts";
import { stepWorld } from "../src/sim/world.ts";
import { MACHINES } from "../src/tuning.ts";
import { Actor } from "../src/view/actor.ts";
import { createRig } from "../src/view/rig.ts";
import { parse, rig } from "./drive.ts";
import { Watch } from "./flow.ts";

const R = Math.SQRT1_2;
const LOANED: Record<string, string> = { ballast: "limpet", skipjack: "fid", outrigger: "foghorn", capstan: "halyard" };
const flyers = MACHINES.flatMap((m, i) => (m.morph ? [[m.id, i] as const] : []));

const boat = (id: string): MechModel => {
  try {
    return mechOf(id);
  } catch {
    return { ...mechOf(LOANED[id]!), id, craft: { pose: { pelvis: { turn: [R, 0, 0, R], at: [0, -5, -1] }, head: { turn: [-0.6, 0, 0, 0.8], when: [0.4, 1] } } } };
  }
};

function sail(id: string, machine: number, script: string, watch: (actor: Actor, f: Fighter) => void): Watch {
  const { w } = rig([machine, null, 0], { dist: 160 });
  const f = w.fighters[0]!;
  const actor = new Actor(0, f, createRig(boat(id)));
  const film = new Watch(actor);
  for (const word of parse(script)) {
    stepWorld(w, [word, NEUTRAL, NEUTRAL, NEUTRAL]);
    actor.tick(w, f);
    actor.place(w, f, 1);
    film.take(`${f.st}@${f.sf}`, f.stop > 0);
    watch(actor, f);
  }
  return film;
}

describe.each(flyers)("%s の艇", (id, machine) => {
  test("低く飛び、傾き、降りても、どこも地面に触れない", () => {
    const { bones, parts, solid } = boat(id);
    const pos = solid.getAttribute("position");
    const home = new Map<string, Vector3>();
    for (const b of bones) home.set(b.name, new Vector3(...b.at).add(home.get(b.parent ?? "") ?? new Vector3()));
    const v = new Vector3();
    let [least, seen] = [99, 0];
    sail(id, machine, "5C*3 7C 5C 7C*2 7*26 9*30 6*20 9 9C 9 9C*30 4*24", (actor, f) => {
      if (actor.motion.folded < 1 || f.sf % 3) return;
      seen++;
      for (const p of parts) for (let k = p.from; k < p.to; k += 3) least = Math.min(least, v.fromBufferAttribute(pos, k).sub(home.get(p.bone)!).applyMatrix4(actor.rig.bones[p.bone]!.matrixWorld).y);
    });
    expect(seen).toBeGreaterThan(20);
    expect(least).toBeGreaterThan(0.2);
  });
  test("組み変わる時も戻る時も、どの骨も1コマで1ラジアン以上跳ばない", () => {
    const states = new Set<number>();
    const jumps = sail(id, machine, "5*20 5C*3 8C 5C 8C*2 8*30 6*20 5*40 5C*3 7C 5C 7C*2 7*20 5*30", (_, f) => states.add(f.st)).jumps(1, 4);
    expect(states.has(ST.morph)).toBe(true);
    expect(jumps.map((j) => `${j.bone} ${j.turn} ${j.slip} ${j.was} > ${j.now}`)).toEqual([]);
  });
});
