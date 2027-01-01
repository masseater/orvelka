import {
  bollard,
  cutwater,
  davit,
  fresnel,
  halyard,
  kedge,
  outrigger,
  semaphore,
} from "#/camera/machines/index.ts";
import type { MachineCues } from "./machine-cues.ts";

export const CUE_SHEETS: Readonly<Record<string, MachineCues>> = {
  halyard,
  cutwater,
  bollard,
  kedge,
  fresnel,
  davit,
  semaphore,
  outrigger,
};
