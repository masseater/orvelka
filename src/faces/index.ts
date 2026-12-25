import { fileOf } from "#/files.ts";
import { MACHINES, STAGES } from "#/tuning/index.ts";
import brows from "./brows.json";
import { TINTS } from "./tints.ts";

const idOf = (machine: number): string => MACHINES[machine]!.id;

export const bustOf = (machine: number): string => fileOf(`faces/${idOf(machine)}.bust.webp`);
export const faceOf = (machine: number, turned = false): string =>
  fileOf(`faces/${idOf(machine)}${turned ? ".turned" : ""}.webp`);
export const viewOf = (stage: number): string => fileOf(`faces/stage${stage}.webp`);
export const browOf = (machine: number): readonly number[] =>
  brows[idOf(machine) as keyof typeof brows];
export const tintOf = (machine: number): string => TINTS[idOf(machine)]!;
export const PICTURES: readonly string[] = [
  ...MACHINES.flatMap((_, i) => [bustOf(i), faceOf(i), faceOf(i, true)]),
  ...STAGES.map((_, i) => viewOf(i)),
];
