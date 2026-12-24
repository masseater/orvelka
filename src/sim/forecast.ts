import type { PathKind } from "../tuning.ts";
import { beat } from "./cancel.ts";
import type { Spot } from "./course.ts";
import { type Fighter, type World, bySlot, meleeOf } from "./state.ts";
import { cloneWorld, stepWorld } from "./world.ts";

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
  if (!d || f.mPhase !== 1) return undefined;
  const stage = f.mStage;
  const { way } = d.stages[stage]!.path ?? { way: "stay" };
  const [last, end] = [stage === d.stages.length - 1, beat(f).end];
  const next = cloneWorld(w);
  const [mine, foe] = [bySlot(next, f.slot)!, bySlot(next, f.mark) ?? bySlot(next, f.slot)!];
  const course = { id: d.id, stage, last, way, side: f.mSide, hits: [] as number[], end, me: [spot(mine)], foe: [spot(foe)] };
  for (let i = 1; i <= LIMIT; i++) {
    const had = mine.mHits;
    stepWorld(next, []);
    if (meleeOf(mine) !== d || mine.mStage !== stage) break;
    if (mine.mHits > had) course.hits.push(i);
    course.me.push(spot(mine));
    course.foe.push(spot(foe));
  }
  return course;
}
