import type { PathKind } from "#/tuning/index.ts";
import { cloneWorld } from "./snapshot.ts";
import { bySlot, meleeOf, type Fighter, type Spot, type World } from "./state.ts";
import { stageTiming } from "./timing.ts";
import { stepWorld } from "./world.ts";

export interface Course {
  id: string;
  stage: number;
  last: boolean;
  way: PathKind;
  side: number;
  hits: readonly number[];
  end: number;
  me: readonly Spot[];
  foe: readonly Spot[];
}

const LIMIT = 90;
const spot = ({ x, y, z }: Spot): Spot => ({ x, y, z });

export function courseOf(w: World, f: Fighter): Course | undefined {
  const d = meleeOf(f);
  if (!d || f.meleePhase !== 1) return undefined;
  const stage = f.meleeStage;
  const { way } = d.stages[stage]!.path ?? { way: "stay" };
  const [last, end] = [stage === d.stages.length - 1, stageTiming(f).end];
  const next = cloneWorld(w);
  const [mine, foe] = [bySlot(next, f.slot)!, bySlot(next, f.moveTarget) ?? bySlot(next, f.slot)!];
  const course = {
    id: d.id,
    stage,
    last,
    way,
    side: f.meleeSide,
    hits: [] as number[],
    end,
    me: [spot(mine)],
    foe: [spot(foe)],
  };
  for (let i = 1; i <= LIMIT; i++) {
    const had = mine.hitsLanded;
    stepWorld(next, []);
    if (meleeOf(mine) !== d || mine.meleeStage !== stage) break;
    if (mine.hitsLanded > had) course.hits.push(i);
    course.me.push(spot(mine));
    course.foe.push(spot(foe));
  }
  return course;
}
