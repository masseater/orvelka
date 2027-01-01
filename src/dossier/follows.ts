import { searchFollows, type Follow } from "./combos.ts";
import { powersIn } from "./takes.ts";

function kept<T>(make: (machine: number) => T): (machine: number) => T {
  const known = new Map<number, T>();
  return (machine) => {
    const made = known.get(machine) ?? make(machine);
    known.set(machine, made);
    return made;
  };
}

export const followsOf: (machine: number) => readonly Follow[] = kept(searchFollows);
export const powersOf: (machine: number) => Readonly<Record<string, number>> = kept(powersIn);
