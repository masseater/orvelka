import { MACHINES, STAGES } from "#/tuning/index.ts";
import { words } from "#/words.ts";

const FORMS: Record<string, readonly string[]> = {
  halyard: ["REEFED", "FULL SAIL"],
  kedge: ["TOWING", "ANCHORED"],
  harpoon: ["SPEAR", "UNARMED"],
  ballast: ["BOW LOAD", "STERN LOAD", "UNLADEN"],
  outrigger: ["TUCKED", "EXTENDED"],
  capstan: ["SLACK", "1 TURN", "2 TURNS", "3 TURNS", "REVERSE"],
};
const CRAFT: Record<string, string> = {
  ballast: "GUN BARGE",
  skipjack: "FLATBOAT",
  outrigger: "CATAMARAN",
  capstan: "GUNBOAT",
};

const NAMES = words(
  {
    machines: MACHINES.map((m) => m.kana),
    stages: STAGES.map((s) => s.kana),
    forms: MACHINES.map((m) => m.modes.map((q) => q.name)),
    craft: MACHINES.map((m) => m.morph?.name ?? ""),
    upright: "人型",
  },
  {
    machines: MACHINES.map((m) => m.name),
    stages: STAGES.map((s) => s.name),
    forms: MACHINES.map((m) => m.modes.map((_, i) => FORMS[m.id]?.[i] ?? "STANDARD")),
    craft: MACHINES.map((m) => CRAFT[m.id] ?? ""),
    upright: "MECH",
  },
);

export const UPRIGHT = NAMES.upright;
export const nameOf = (machine: number): string => NAMES.machines[machine]!;
export const placeOf = (stage: number): string => NAMES.stages[stage]!;
export const formOf = (machine: number, mode: number): string => NAMES.forms[machine]![mode]!;
export const craftOf = (machine: number): string => NAMES.craft[machine]!;
