import { between, loose, whole } from "#/loose.ts";
import { SEATS } from "#/net/index.ts";
import type { MatchSetup, Slot } from "#/sim/index.ts";
import { BURSTS, MACHINES, STAGES, type BurstId } from "#/tuning/index.ts";
import { words } from "#/words.ts";
import { REV } from "./rev.ts";
import { LONGEST, unpackWords } from "./words.ts";

export interface SavedReplay {
  name: string;
  at: number;
  setup: MatchSetup;
  words: string;
  frames: number;
  hash: number;
  winner: number;
  seat: number;
  rev: number;
  kept: boolean;
  names?: Record<number, string>;
}

export const RECENT = 10;
export const KEPT = 50;

const TAG = 16;

function namesOf(raw: unknown): Pick<SavedReplay, "names"> {
  const d = loose(raw);
  const names = Object.fromEntries(
    SEATS.flatMap((n) =>
      typeof d[n] === "string" ? [[n, Array.from(d[n]).slice(0, TAG).join("")]] : [],
    ),
  );
  return Object.keys(names).length ? { names } : {};
}

export function replayOf(raw: unknown): SavedReplay | null {
  const d = loose(raw);
  const s = loose(d["setup"]);
  const slots = s["slots"];
  if (
    !whole(s["stage"], 0, STAGES.length - 1) ||
    typeof s["seed"] !== "number" ||
    !Number.isFinite(s["seed"]) ||
    !Array.isArray(slots) ||
    slots.length !== 4
  )
    return null;
  const seats = slots.map((x): Slot | null | undefined => {
    if (x === null) return null;
    const m = loose(x);
    return whole(m["machine"], 0, MACHINES.length - 1) && whole(m["burst"], 0, BURSTS.length - 1)
      ? { machine: m["machine"], burst: m["burst"] as BurstId }
      : undefined;
  });
  if (seats.includes(undefined) || !(seats[0] || seats[1]) || !(seats[2] || seats[3])) return null;
  if (
    typeof d["words"] !== "string" ||
    !whole(d["frames"], 1, LONGEST) ||
    typeof d["hash"] !== "number" ||
    !whole(d["winner"], 0, 2)
  )
    return null;
  try {
    unpackWords(d["words"]);
  } catch {
    return null;
  }
  const setup: MatchSetup = { stage: s["stage"], seed: s["seed"], slots: seats as (Slot | null)[] };
  if (typeof s["training"] === "boolean") setup.training = s["training"];
  return {
    name: typeof d["name"] === "string" ? d["name"].slice(0, 40) : words("リプレイ", "Replay"),
    at: between(d["at"], 0, 8.64e15, 0),
    setup,
    words: d["words"],
    frames: d["frames"],
    hash: d["hash"],
    winner: d["winner"],
    seat: whole(d["seat"], 0, 3) && seats[d["seat"]] ? d["seat"] : seats.findIndex((x) => x),
    rev: typeof d["rev"] === "number" ? d["rev"] : 0,
    kept: d["kept"] !== false,
    ...namesOf(d["names"]),
  };
}

export function trim(list: readonly SavedReplay[]): SavedReplay[] {
  let [recent, kept] = [0, 0];
  return list.filter((r) => (r.kept ? kept++ < KEPT : recent++ < RECENT));
}

export const playable = (r: SavedReplay): boolean => r.rev === REV;
