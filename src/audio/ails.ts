import { ST, limp, type Fighter, type World } from "#/sim/index.ts";
import { SYSTEM, type ReactionKind } from "#/tuning/index.ts";
import type { Cue } from "./bank.ts";
import type { SoundName } from "./names.ts";

export interface Cry {
  name: SoundName;
  cue: Cue;
  close?: true;
}

const AGAIN = 30;
const FADED = { after: 75, left: 20 + SYSTEM.react.stop.most };
const CRIES: Partial<Record<ReactionKind, readonly Cry[]>> = {
  kneel: [{ name: "kneel", cue: { at: 0.13 } }],
  stun: [{ name: "shock", cue: { gain: 1.35 } }],
  hardStun: [{ name: "shock", cue: { rate: 0.84, gain: 1.6 } }],
  burn: [
    { name: "kindle", cue: {} },
    { name: "blaze", cue: { gain: 0.6, at: 0.04 } },
  ],
};
const FADES: ReadonlySet<ReactionKind> = new Set<ReactionKind>(["stun", "hardStun"]);
const TUMBLES: Partial<Record<ReactionKind, { every: number; turns: number }>> = {
  flip: { every: 14, turns: 1 },
  dust: { every: 12, turns: 4 },
  spin: { every: 12, turns: 5 },
  forced: { every: 9, turns: 4 },
};
const TURN = { gain: 0.6, fade: 0.82, rate: 1.12, slow: 0.07, crest: 0.08 };

export const slammed = (f: Fighter): boolean => f.reaction === "slam" || f.state === ST.knock;

export class Ails {
  private seen = new Map<
    number,
    { kind: ReactionKind | ""; frame: number; cried: number; turns: number }
  >();

  hear(w: World, f: Fighter): Cry[] {
    const kind = limp(f) ? f.reaction : "";
    const was = this.seen.get(f.slot);
    const anew =
      kind !== "" && (kind !== was?.kind || (f.stateFrame < was.frame && f.stateFrame <= 2));
    const now =
      anew || !was
        ? { kind, frame: f.stateFrame, cried: was?.kind === kind ? was.cried : -Infinity, turns: 0 }
        : { ...was, kind, frame: f.stateFrame };
    this.seen.set(f.slot, now);
    if (!kind) return [];
    const out: Cry[] = [];
    const since = Math.abs(w.frame - now.cried);
    const faded =
      FADES.has(kind) && since >= FADED.after && f.stateLength - f.stateFrame > FADED.left;
    if (CRIES[kind] && (faded || (anew && since >= AGAIN))) {
      now.cried = w.frame;
      out.push(...CRIES[kind]);
    }
    const tumble = TUMBLES[kind];
    if (tumble && now.turns < tumble.turns && f.stateFrame >= tumble.every * (now.turns + 1)) {
      const n = now.turns++;
      out.push({
        name: "heave",
        cue: {
          gain: TURN.gain * TURN.fade ** n,
          rate: TURN.rate - TURN.slow * n,
          crest: TURN.crest,
        },
        close: true,
      });
    }
    return out;
  }

  clear(): void {
    this.seen.clear();
  }
}
