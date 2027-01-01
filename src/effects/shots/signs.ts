import type { Look } from "#/tuning/index.ts";
import { machineOf } from "../outline.ts";
import { rope, thread, tracer } from "./cords.ts";
import type { Sign } from "./flight.ts";
import { beam, lance } from "./light.ts";
import { bolt, shell } from "./rounds.ts";

const SHARED: Partial<Record<Look, Sign>> = {
  beam,
  lance,
  tracer,
  bolt,
  shell,
  needle: thread,
};

export const signOf = (source: string, look: Look): Sign | undefined =>
  look === "spear" ? (machineOf(source) === "fid" ? thread : rope) : SHARED[look];
