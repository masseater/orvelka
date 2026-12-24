import { type Follow, searchFollows } from "./combos.ts";

const known = new Map<number, readonly Follow[]>();
export function followsOf(machine: number): readonly Follow[] {
  const list = known.get(machine) ?? searchFollows(machine);
  known.set(machine, list);
  return list;
}
