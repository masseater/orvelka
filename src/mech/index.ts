import type { MechModel } from "./build.ts";
import { cutwater } from "./cutwater.ts";
import { halyard } from "./halyard.ts";

const make: Record<string, () => MechModel> = { halyard, cutwater };
const done: Record<string, MechModel> = {};
export const mechOf = (id: string): MechModel => (done[id] ??= make[id]!());
