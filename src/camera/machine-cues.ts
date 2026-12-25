import type { Draft } from "./board-kit.ts";
import type { Bout, Make } from "./cue-kit.ts";

export interface MachineCues {
  shots?: Readonly<Record<string, Make>>;
  bouts?: Readonly<Record<string, Bout>>;
  boards?: Readonly<Record<string, Draft>>;
}
