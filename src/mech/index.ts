import { bollard } from "./bollard.ts";
import type { MechModel } from "./build.ts";
import { cutwater } from "./cutwater.ts";
import { halyard } from "./halyard.ts";
import { kedge } from "./kedge.ts";

const make: Record<string, () => MechModel> = { halyard, cutwater, bollard, kedge };
const done: Record<string, MechModel> = {};
export const mechOf = (id: string): MechModel => (done[id] ??= make[id]!());
export const hasMech = (id: string): boolean => id in make;
