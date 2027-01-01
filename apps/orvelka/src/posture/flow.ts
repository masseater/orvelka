import { ST, type Fighter } from "#/sim/index.ts";

const NAME: Record<number, string> = Object.fromEntries(Object.entries(ST).map(([k, v]) => [v, k]));

export const sceneOf = (f: Fighter): string =>
  `${NAME[f.state]}${f.grounded ? "" : "^"}${f.meleeKey ? `:${f.meleeKey}${f.meleeStage}.${f.meleePhase}@${f.moveFrame}` : f.action ? `:${f.action.id}@${f.moveFrame}` : `@${f.stateFrame}`}`;
