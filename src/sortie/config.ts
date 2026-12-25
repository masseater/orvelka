import type { Opening } from "#/camera/index.ts";
import type { DeviceId } from "#/controls/index.ts";
import type { Load } from "#/frames/index.ts";
import type { Row } from "#/menu/index.ts";
import type { Playback } from "#/net/index.ts";
import type { SavedReplay } from "#/replay/index.ts";
import type { MatchSetup } from "#/sim/index.ts";

export type Kind = "tag" | "solo" | "pair" | "training" | "course" | "watch" | "endless";

export type Mode = "battle" | "course" | "training" | "replay" | "bench";

export interface Live {
  playback: Playback;
  clock: (now: number) => number;
  drawn: () => void;
  state: () => string;
  rows: () => Row[];
  exits: () => Row[];
  leave: () => Row;
}

export interface MatchConfig {
  setup: MatchSetup;
  humans: { slot: number; devices: DeviceId[] }[];
  levels: number[];
  mode: Mode;
  replay?: SavedReplay;
  title?: string;
  clip?: { from: number; until: number; slot: number };
  drill?: string;
  kind?: Kind;
  lots?: boolean;
  course?: { id: string; leg: number };
  names?: Record<number, string>;
  live?: Live;
  brief?: boolean;
  opening?: Opening;
  load?: Load;
}
