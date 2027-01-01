import {
  bollard,
  cutwater,
  davit,
  fresnel,
  halyard,
  kedge,
  outrigger,
  semaphore,
} from "#/motion/machines/index.ts";
import type { MachineMotion } from "./machine-motion.ts";

export const MOTIONS: Readonly<Record<string, MachineMotion>> = {
  halyard,
  cutwater,
  bollard,
  kedge,
  fresnel,
  semaphore,
  outrigger,
  davit,
};
