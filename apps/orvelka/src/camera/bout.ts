import { clamp } from "#/math.ts";
import { meleeOf, stageOf, type Fighter } from "#/sim/index.ts";
import { CARDS, finishes } from "#/tuning/index.ts";
import { hops } from "./cues.ts";

const LINGER = 18;
const UNWIND = 45;

interface Strike {
  until: number;
  swings: boolean;
}

function strikeOf(f: Fighter): Strike | null {
  const d = meleeOf(f) ?? f.action;
  if (!d) return null;
  if (hops(d)) return { until: -1, swings: false };
  const swing = stageOf(f) ?? f.action?.blow;
  if (swing) return { until: swing.start + swing.active, swings: true };
  if (f.meleeKey) return { until: Infinity, swings: false };
  return f.action && finishes(CARDS.get(d.id)!)
    ? { until: f.action.start + LINGER, swings: false }
    : null;
}

export class Bout {
  on = false;
  holds = false;
  ease = 1;

  tick(f: Fighter | undefined): void {
    const strike = f ? strikeOf(f) : null;
    const lands = strike !== null && strike.swings && f!.hitsLanded > 0;
    this.holds = strike !== null && !lands && this.on && f!.moveFrame <= strike.until;
    this.on = lands || this.holds;
    this.ease = this.on ? 1 : strike ? 0 : clamp(this.ease + 1 / UNWIND, 0, 1);
  }

  drop(): void {
    this.on = false;
    this.holds = false;
    this.ease = 1;
  }
}
