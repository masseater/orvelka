import type { Look } from "#/tuning/index.ts";
import { lead, rope, thread, tow } from "./cords.ts";
import type { Sign } from "./flight.ts";
import { anchor, code, coil, lens, rule, sail, skip, talon } from "./light.ts";
import { bubbles, plume, twin, wake } from "./rounds.ts";

const SIGNS: Record<string, Partial<Record<Look, Sign>>> = {
  halyard: { beam: sail, lance: sail },
  cutwater: { shell: wake },
  bollard: { bolt: plume, lance: plume },
  kedge: { tracer: tow, lance: anchor, beam: anchor, shell: anchor },
  fresnel: { beam: lens, lance: lens },
  fid: { needle: thread, spear: thread },
  sextant: { beam: rule, lance: rule },
  harpoon: { spear: rope },
  limpet: { shell: bubbles },
  semaphore: { beam: code, bolt: code },
  ballast: { tracer: lead },
  skipjack: { beam: skip },
  outrigger: { bolt: twin, shell: twin, lance: twin },
  capstan: { lance: coil },
  davit: { beam: talon },
};

export const signOf = (source: string, look: Look): Sign | undefined =>
  SIGNS[source.split(".", 1)[0]!]?.[look];
