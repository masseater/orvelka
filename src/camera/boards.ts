import { byMove } from "#/by-move.ts";
import type { ActionDef } from "#/tuning/index.ts";
import type { Board } from "./board-kit.ts";
import { CUE_SHEETS } from "./cue-sheets.ts";

const DRAFTS = byMove(CUE_SHEETS, (m) => m.boards);
const DRAWN = new WeakMap<ActionDef, Board | null>();

export function boardOf(a: ActionDef): Board | null {
  let had = DRAWN.get(a);
  if (had === undefined) DRAWN.set(a, (had = DRAFTS[a.id]?.(a) ?? null));
  return had;
}

export const BOARDED: readonly string[] = Object.keys(DRAFTS);
