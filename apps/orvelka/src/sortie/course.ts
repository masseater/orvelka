import { MACHINES, machineIndex } from "#/tuning/index.ts";
import { words } from "#/words.ts";

export interface Leg {
  stage: number;
  foes: [number, number];
  level: number;
}
export interface Course {
  id: string;
  name: string;
  legs: Leg[];
}

interface Plan extends Omit<Course, "legs"> {
  legs: readonly (Omit<Leg, "foes"> & { foes: [string, string] })[];
}

const PLAN: readonly Plan[] = [
  {
    id: "shoal",
    name: words("浅瀬", "SHOAL"),
    legs: [
      { stage: 0, foes: ["kedge", "kedge"], level: 0 },
      { stage: 0, foes: ["davit", "kedge"], level: 0 },
      { stage: 1, foes: ["bollard", "semaphore"], level: 1 },
      { stage: 2, foes: ["outrigger", "cutwater"], level: 1 },
      { stage: 0, foes: ["semaphore", "kedge"], level: 1 },
      { stage: 1, foes: ["halyard", "bollard"], level: 2 },
    ],
  },
  {
    id: "offing",
    name: words("外洋", "OFFING"),
    legs: [
      { stage: 2, foes: ["cutwater", "davit"], level: 1 },
      { stage: 0, foes: ["bollard", "outrigger"], level: 2 },
      { stage: 1, foes: ["fresnel", "kedge"], level: 2 },
      { stage: 2, foes: ["bollard", "cutwater"], level: 2 },
      { stage: 0, foes: ["semaphore", "outrigger"], level: 2 },
      { stage: 0, foes: ["halyard", "semaphore"], level: 3 },
      { stage: 1, foes: ["davit", "semaphore"], level: 3 },
    ],
  },
  {
    id: "abyss",
    name: words("深み", "ABYSS"),
    legs: [
      { stage: 1, foes: ["halyard", "kedge"], level: 3 },
      { stage: 2, foes: ["davit", "fresnel"], level: 3 },
      { stage: 0, foes: ["davit", "halyard"], level: 3 },
      { stage: 2, foes: ["outrigger", "kedge"], level: 4 },
      { stage: 1, foes: ["fresnel", "bollard"], level: 4 },
      { stage: 2, foes: ["halyard", "outrigger"], level: 4 },
      { stage: 0, foes: ["fresnel", "cutwater"], level: 4 },
    ],
  },
  {
    id: "trench",
    name: words("海溝", "TRENCH"),
    legs: [
      { stage: 1, foes: ["davit", "cutwater"], level: 5 },
      { stage: 2, foes: ["outrigger", "cutwater"], level: 5 },
      { stage: 0, foes: ["bollard", "kedge"], level: 5 },
      { stage: 1, foes: ["fresnel", "outrigger"], level: 5 },
      { stage: 2, foes: ["bollard", "davit"], level: 5 },
      { stage: 1, foes: ["cutwater", "semaphore"], level: 5 },
      { stage: 0, foes: ["fresnel", "halyard"], level: 5 },
    ],
  },
];

export const COURSES: readonly Course[] = PLAN.map((c) => ({
  ...c,
  legs: c.legs
    .map((l): Leg => ({ ...l, foes: [machineIndex(l.foes[0]), machineIndex(l.foes[1])] }))
    .filter((l) => l.foes.every((i) => !MACHINES[i]!.draft)),
}));
