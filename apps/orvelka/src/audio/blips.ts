import type { SoundName } from "./names.ts";

export const BLIPS = {
  move: "move",
  ok: "ok",
  back: "leave",
  go: "depart",
  count: "count",
  last: "count",
  done: "gauge",
  no: "no",
  join: "join",
  ready: "muster",
  lost: "adrift",
} as const satisfies Record<string, SoundName>;

export type Blip = keyof typeof BLIPS;
