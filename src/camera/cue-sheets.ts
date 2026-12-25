import { ballast, bollard, capstan, cutwater, davit, fender, fid, foghorn, fresnel, halyard, harpoon, kedge, limpet, outrigger, semaphore, sextant, skipjack } from "#/camera/machines/index.ts";
import type { MachineCues } from "./machine-cues.ts";

export const CUE_SHEETS: Readonly<Record<string, MachineCues>> = { halyard, cutwater, bollard, kedge, fresnel, fid, sextant, harpoon, davit, fender, foghorn, limpet, semaphore, ballast, skipjack, outrigger, capstan };
