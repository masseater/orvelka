import { fileOf } from "#/files.ts";
import { MACHINES } from "#/tuning/index.ts";
import { TINTS } from "./tints.ts";

const idOf = (machine: number): string => MACHINES[machine]!.id;

export const bustOf = (machine: number): string => fileOf(`faces/${idOf(machine)}.bust.webp`);
export const faceOf = (machine: number): string => fileOf(`faces/${idOf(machine)}.webp`);
export const viewOf = (stage: number): string => fileOf(`faces/stage${stage}.webp`);
export const tintOf = (machine: number): string => TINTS[idOf(machine)]!;
