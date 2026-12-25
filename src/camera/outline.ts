import { Vector3 } from "three/webgpu";
import { mechOf, type MechModel } from "#/mech/index.ts";
import { Actor, type Playing } from "#/motion/index.ts";
import { spec, type Fighter, type World } from "#/sim/index.ts";

type Rind = readonly (readonly [bone: string, points: readonly Vector3[]])[];

const SETTLES = 8;
const FOLLOWS = 2;
const TURN = Math.PI / 6;
const WAYS = [1, 2, 3, 4, 5]
  .flatMap((down) =>
    Array.from({ length: 12 }, (_, round) =>
      new Vector3().setFromSphericalCoords(1, down * TURN, round * TURN),
    ),
  )
  .concat(new Vector3(0, 1, 0), new Vector3(0, -1, 0));

const STEPS = [-1, 0, 1];
const SIDES = STEPS.flatMap((x) =>
  STEPS.flatMap((y) => STEPS.map((z) => [x, y, z] as const)),
).filter((side) => side.some(Boolean));

const RINDS = new Map<string, Rind>();

function rindOf({ id, bones, parts, solid }: MechModel): Rind {
  const had = RINDS.get(id);
  if (had) return had;
  const home: Record<string, Vector3> = {};
  for (const b of bones)
    home[b.name] = new Vector3(...b.at).add(b.parent ? home[b.parent]! : new Vector3());
  const at = solid.getAttribute("position");
  const tips = new Map<string, { far: Float64Array; who: Int32Array }>();
  for (const { bone, from, to } of parts) {
    const tip = tips.get(bone) ?? {
      far: new Float64Array(SIDES.length).fill(-Infinity),
      who: new Int32Array(SIDES.length),
    };
    tips.set(bone, tip);
    const { far, who } = tip;
    for (let i = from; i < to; i++) {
      const [x, y, z] = [at.getX(i), at.getY(i), at.getZ(i)];
      for (let n = 0; n < SIDES.length; n++) {
        const side = SIDES[n]!;
        const d = x * side[0] + y * side[1] + z * side[2];
        if (d <= far[n]!) continue;
        far[n] = d;
        who[n] = i;
      }
    }
  }
  const rind: Rind = [...tips].map(([bone, { who }]) => [
    bone,
    [...new Set(who)].map((i) => new Vector3().fromBufferAttribute(at, i).sub(home[bone]!)),
  ]);
  RINDS.set(id, rind);
  return rind;
}

export class Doll {
  private readonly actor: Actor;
  private readonly rind: Rind;

  constructor(f: Fighter) {
    this.actor = new Actor(f.slot, f);
    this.rind = rindOf(mechOf(spec(f).id));
  }

  outline(w: World, f: Fighter, shows: readonly (Playing | null)[]): Vector3[] {
    const { actor } = this;
    actor.snap(f);
    const all = shows.flatMap((show, n) => {
      actor.motion.show = show;
      for (let i = 0; i < (n ? FOLLOWS : SETTLES); i++) actor.tick(w, f);
      actor.place(w, f, 1);
      return this.rind.flatMap(([bone, points]) => {
        const { matrixWorld } = actor.rig.bones[bone]!;
        return points.map((p) => p.clone().applyMatrix4(matrixWorld));
      });
    });
    return WAYS.map((way) => all.reduce((a, b) => (b.dot(way) > a.dot(way) ? b : a)));
  }
}
