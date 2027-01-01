import { KIND, MACHINES, REACTIONS, STAGES, type ReactionKind } from "#/tuning/index.ts";
import { words } from "#/words.ts";

const FORMS: Record<string, readonly string[]> = {
  halyard: ["NORMAL", "BOOSTED"],
  kedge: ["RAPID", "LONG GUN"],
  harpoon: ["SPEAR", "UNARMED"],
  ballast: ["FRONT LOAD", "REAR LOAD", "NO LOAD"],
  outrigger: ["ATTACHED", "CLINGING"],
  capstan: ["SLACK", "1 TURN", "2 TURNS", "3 TURNS", "REVERSE"],
};
const CRAFT: Record<string, string> = {
  ballast: "GUN BARGE",
  skipjack: "FLATBOAT",
  outrigger: "CATAMARAN",
  capstan: "GUNBOAT",
};

const KINDS: Record<keyof typeof KIND, string> = {
  melee: "MELEE",
  duelist: "DUELIST",
  allround: "ALL-ROUND",
  gunner: "GUNNER",
  artillery: "ARTILLERY",
};

const FATES: Record<ReactionKind, string> = {
  stagger: "Stagger",
  midStagger: "Medium stagger",
  heavyStagger: "Heavy stagger",
  kneel: "Pull",
  stun: "Stun",
  hardStun: "Heavy stun",
  burn: "Burn",
  hold: "Grab",
  knock: "Knockback",
  float: "Launch",
  flip: "Flip down",
  dust: "Dust down",
  spin: "Spin down",
  slam: "Slam",
  bounce: "Bounce",
  forced: "Hard down",
};

const NAMES = words(
  {
    fates: Object.fromEntries(
      Object.entries(REACTIONS).map(([kind, { name }]) => [kind, name]),
    ) as Record<ReactionKind, string>,
    kinds: MACHINES.map((m) => KIND[m.kind].name.replace(/機$/, "")),
    machines: MACHINES.map((m) => m.kana),
    stages: STAGES.map((s) => s.kana),
    forms: MACHINES.map((m) => m.modes.map((q) => q.name)),
    craft: MACHINES.map((m) => m.morph?.name ?? ""),
    upright: "人型",
  },
  {
    fates: FATES,
    kinds: MACHINES.map((m) => KINDS[m.kind]),
    machines: MACHINES.map((m) => m.name),
    stages: STAGES.map((s) => s.name),
    forms: MACHINES.map((m) => m.modes.map((_, i) => FORMS[m.id]?.[i] ?? "NORMAL")),
    craft: MACHINES.map((m) => CRAFT[m.id] ?? ""),
    upright: "MECH",
  },
);

export const UPRIGHT = NAMES.upright;
export const nameOf = (machine: number): string => NAMES.machines[machine]!;
export const kindOf = (machine: number): string => NAMES.kinds[machine]!;
export const placeOf = (stage: number): string => NAMES.stages[stage]!;
export const formOf = (machine: number, mode: number): string => NAMES.forms[machine]![mode]!;
export const fateOf = (kind: ReactionKind): string => NAMES.fates[kind];
export const craftOf = (machine: number): string => NAMES.craft[machine]!;
