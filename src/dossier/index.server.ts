import { searchFollows, type Follow } from "./combos.ts";
import { powersIn } from "./takes.ts";

export { CREW } from "./combos.ts";

export interface Study {
  follows: readonly Follow[];
  powers: Readonly<Record<string, number>>;
}
export const study = (machine: number): Study => ({
  follows: searchFollows(machine),
  powers: powersIn(machine),
});
