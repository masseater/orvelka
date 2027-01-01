import { clamp } from "#/math.ts";
import type { SimEvent } from "#/sim/index.ts";
import { STAGES } from "#/tuning/index.ts";
import type { Hearing } from "./hearing.ts";

export const STUFF: Readonly<Record<string, "salt" | "wood" | "iron" | "bone" | "coral">> = {
  saltstack: "salt",
  windpump: "wood",
  salthouse: "wood",
  container: "iron",
  scaffold: "iron",
  floodlight: "iron",
  rib: "bone",
  reef: "coral",
  coral: "coral",
};
const RAZE = {
  chip: 0.11,
  fall: 0.07,
  even: 30,
  sink: 0.25,
  high: 1.2,
  low: 0.82,
  gain: 1.45,
  light: 0.7,
  heavy: 1.2,
  full: 120,
};

export function raze(h: Hearing, e: SimEvent): void {
  const solid = STAGES[h.w.setup.stage]!.solids[e.a]!;
  const stuff = STUFF[solid.tag];
  if (!stuff || !("y1" in solid)) return;
  const rate = clamp((RAZE.even / (solid.y1 - solid.y0)) ** RAZE.sink, RAZE.low, RAZE.high);
  if (e.t === "crumble") {
    if (h.desk.once(`fall${stuff}`, RAZE.fall))
      h.say(`${stuff}Fall`, e, "near", { rate, gain: RAZE.gain / rate ** 1.5 });
  } else if (h.desk.once(`chip${e.a}`, RAZE.chip))
    h.say(`${stuff}Chip`, e, h.mine(e.b) ? "near" : "far", {
      rate,
      gain: clamp(e.v / RAZE.full, RAZE.light, RAZE.heavy),
    });
}
