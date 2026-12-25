import { Box3, Vector3 } from "three/webgpu";
import { mechOf, type MechModel } from "#/mech/index.ts";
import { Actor, type Playing } from "#/motion/index.ts";
import { spec, type Fighter, type World } from "#/sim/index.ts";

type Boxes = readonly (readonly [bone: string, corners: readonly Vector3[]])[];

const TURNS = 12;
const TILTS = [-1, -0.5, 0, 0.5, 1] as const;
const WAYS = TILTS.flatMap((y) =>
  Array.from({ length: TURNS }, (_, n) => {
    const a = (n / TURNS) * Math.PI * 2;
    const flat = Math.sqrt(1 - y * y);
    return new Vector3(Math.sin(a) * flat, y, Math.cos(a) * flat);
  }),
);

const BOXES = new Map<string, Boxes>();

function boxesOf({ id, bones, parts, solid }: MechModel): Boxes {
  const had = BOXES.get(id);
  if (had) return had;
  const home: Record<string, Vector3> = {};
  for (const b of bones)
    home[b.name] = new Vector3(...b.at).add(b.parent ? home[b.parent]! : new Vector3());
  const boxes = new Map<string, Box3>();
  const at = solid.getAttribute("position");
  const v = new Vector3();
  for (const p of parts) {
    const box = boxes.get(p.bone) ?? new Box3();
    boxes.set(p.bone, box);
    for (let i = p.from; i < p.to; i++)
      box.expandByPoint(v.fromBufferAttribute(at, i).sub(home[p.bone]!));
  }
  const list: Boxes = [...boxes].map(([bone, { min, max }]) => [
    bone,
    [min.x, max.x].flatMap((x) =>
      [min.y, max.y].flatMap((y) => [min.z, max.z].map((z) => new Vector3(x, y, z))),
    ),
  ]);
  BOXES.set(id, list);
  return list;
}

export class Doll {
  private readonly actor: Actor;
  private readonly boxes: Boxes;

  constructor(f: Fighter) {
    this.actor = new Actor(f.slot, f);
    this.boxes = boxesOf(mechOf(spec(f).id));
  }

  outline(w: World, f: Fighter, shows: readonly (Playing | null)[]): Vector3[] {
    const { actor } = this;
    const all = shows.flatMap((show) => {
      actor.snap(f);
      actor.motion.show = show;
      actor.tick(w, f);
      actor.place(w, f, 1);
      return this.boxes.flatMap(([bone, corners]) => {
        const { matrixWorld } = actor.rig.bones[bone]!;
        return corners.map((c) => c.clone().applyMatrix4(matrixWorld));
      });
    });
    return WAYS.map((way) => all.reduce((a, b) => (b.dot(way) > a.dot(way) ? b : a)));
  }
}
