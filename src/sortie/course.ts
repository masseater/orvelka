import { MACHINES } from "#/tuning/index.ts";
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

const PLAN: readonly Course[] = [
  {
    id: "shoal",
    name: words("浅瀬", "SHOAL"),
    legs: [
      { stage: 0, foes: [3, 3], level: 0 },
      { stage: 0, foes: [7, 10], level: 0 },
      { stage: 1, foes: [2, 11], level: 1 },
      { stage: 2, foes: [8, 1], level: 1 },
      { stage: 0, foes: [12, 3], level: 1 },
      { stage: 1, foes: [0, 2], level: 2 },
    ],
  },
  {
    id: "offing",
    name: words("外洋", "OFFING"),
    legs: [
      { stage: 2, foes: [1, 7], level: 1 },
      { stage: 0, foes: [2, 6], level: 2 },
      { stage: 1, foes: [4, 10], level: 2 },
      { stage: 2, foes: [9, 1], level: 2 },
      { stage: 0, foes: [13, 14], level: 2 },
      { stage: 0, foes: [0, 5], level: 3 },
      { stage: 1, foes: [16, 12], level: 3 },
    ],
  },
  {
    id: "abyss",
    name: words("深み", "ABYSS"),
    legs: [
      { stage: 1, foes: [5, 3], level: 3 },
      { stage: 2, foes: [8, 4], level: 3 },
      { stage: 0, foes: [7, 0], level: 3 },
      { stage: 2, foes: [9, 10], level: 4 },
      { stage: 1, foes: [6, 2], level: 4 },
      { stage: 2, foes: [15, 14], level: 4 },
      { stage: 0, foes: [4, 5], level: 4 },
    ],
  },
  {
    id: "trench",
    name: words("海溝", "TRENCH"),
    legs: [
      { stage: 1, foes: [13, 5], level: 5 },
      { stage: 2, foes: [14, 1], level: 5 },
      { stage: 0, foes: [15, 3], level: 5 },
      { stage: 1, foes: [4, 8], level: 5 },
      { stage: 2, foes: [12, 6], level: 5 },
      { stage: 1, foes: [16, 11], level: 5 },
      { stage: 0, foes: [0, 2], level: 5 },
    ],
  },
];

export const COURSES: readonly Course[] = PLAN.map((c) => ({
  ...c,
  legs: c.legs.filter((l) => l.foes.every((i) => !MACHINES[i]!.draft)),
}));
