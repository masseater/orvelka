import { ballast, bollard, capstan, cutwater, davit, fender, fid, foghorn, fresnel, halyard, harpoon, kedge, limpet, outrigger, semaphore, sextant, skipjack } from "#/motion/machines/index.ts";
import type { MachineMotion } from "./machine-motion.ts";

export const MOTIONS: Readonly<Record<string, MachineMotion>> = { halyard, cutwater, bollard, kedge, fresnel, fid, sextant, harpoon, fender, foghorn, limpet, semaphore, ballast, skipjack, outrigger, capstan, davit };
