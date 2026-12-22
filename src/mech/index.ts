import { bollard } from "./bollard.ts";
import type { MechModel } from "./build.ts";
import { cutwater } from "./cutwater.ts";
import { halyard } from "./halyard.ts";
import { fender } from "./fender.ts";
import { fid } from "./fid.ts";
import { foghorn } from "./foghorn.ts";
import { fresnel } from "./fresnel.ts";
import { harpoon } from "./harpoon.ts";
import { kedge } from "./kedge.ts";
import { limpet } from "./limpet.ts";
import { semaphore } from "./semaphore.ts";
import { sextant } from "./sextant.ts";

const make: Record<string, () => MechModel> = { halyard, cutwater, bollard, kedge, fresnel, fid, sextant, harpoon, fender, foghorn, limpet, semaphore };
const done: Record<string, MechModel> = {};
export const mechOf = (id: string): MechModel => (done[id] ??= make[id]!());
export const hasMech = (id: string): boolean => id in make;
