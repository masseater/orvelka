import { DEG } from "#/math.ts";
import {
  isHeavyStage,
  legOf,
  meleeOf,
  stageOf,
  stageTiming,
  trace,
  turnsAt,
  type Fighter,
  type Leg,
} from "#/sim/index.ts";
import { SYSTEM } from "#/tuning/index.ts";
import type { Cue } from "./bank.ts";
import { doing, here, moveOf, weight } from "./fighters.ts";
import type { Hearing, Told } from "./hearing.ts";
import { lapped, whirled } from "./impact.ts";
import type { SoundName } from "./names.ts";

const REEL = { fast: 0.09, soft: 0.6, slow: 0.82, rise: 0.2 };
const WHIRL = { least: 12, beats: [0.06, 0.12, 0.18], rate: 0.8, rise: 0.05, gain: 0.8 };
const BOUND = { least: 12, full: 44, most: 0.8, gap: 0.15 };

const reeling = (f: Fighter): boolean => (stageOf(f)?.path?.spin ?? 0) >= 1;
const spotOf = (leg: Leg, at: number): number[] => {
  const [turn, out, up] = trace(leg, at);
  return [Math.sin(turn * DEG) * out, up, Math.cos(turn * DEG) * out];
};
const boundOf = (f: Fighter): number => {
  const d = meleeOf(f)!;
  const leg = legOf(d, f.meleeStage);
  if (!leg) return 0;
  const from = spotOf(leg, 1 - d.stages[f.meleeStage]!.start);
  return Math.hypot(...spotOf(leg, 0).map((v, i) => v - from[i]!));
};

export function swing(h: Hearing, { e, actor, deed, heft }: Told): void {
  const from = e.a < 0 ? "near" : deed;
  const blow = actor?.action?.blow;
  if (actor && (doing(actor) !== e.s || reeling(actor))) return;
  const lands = Math.max(0, e.v - 1) / 60;
  const swish = (name: SoundName, cue: Cue & { crest: number }): void =>
    h.tie(actor, h.say(name, e, from, cue), cue.crest);
  swish(actor?.meleeKey && !isHeavyStage(actor) ? "swing" : "heave", { rate: heft, crest: lands });
  if (actor && whirled(e.s, actor.meleeStage))
    h.tie(actor, h.say("links", e, from, { rate: heft }));
  if (blow && !blow.hits && blow.active >= WHIRL.least && blow.arc >= Math.PI)
    for (const [k, after] of WHIRL.beats.entries())
      swish("swing", {
        rate: heft * (WHIRL.rate + WHIRL.rise * k),
        gain: WHIRL.gain,
        crest: lands + after,
      });
}

export class Swings {
  private readonly strides = new Map<number, string>();
  private readonly reels = new Map<number, { move: string; upto: number }>();

  tick(h: Hearing, f: Fighter): void {
    this.stride(h, f);
    this.reel(h, f);
  }

  clear(): void {
    this.strides.clear();
    this.reels.clear();
  }

  private stride(h: Hearing, f: Fighter): void {
    const now = f.meleePhase === 1 ? `${f.meleeKey}${f.meleeStage}` : "";
    const was = this.strides.get(f.slot);
    this.strides.set(f.slot, now);
    if (!now || now === was) return;
    const far = boundOf(f);
    if (far < BOUND.least || !h.desk.once(`bound${f.slot}`, BOUND.gap)) return;
    h.say("dash", here(f), h.rankOf(f), {
      rate: weight(f) * 1.14,
      gain: Math.min(1, far / BOUND.full) * BOUND.most,
    });
  }

  private reel(h: Hearing, f: Fighter): void {
    if (f.hitstop) return;
    const [spun, stage] = [reeling(f), stageOf(f)];
    const every = !spun && stage?.hits && lapped(doing(f)!, f.meleeStage) ? stage.every! : 0;
    if (!spun && !every) return void this.reels.delete(f.slot);
    const [{ at, past }, move, heard] = [stageTiming(f), moveOf(f), this.reels.get(f.slot)];
    const upto = Math.min(past, f.moveFrame + SYSTEM.melee.swing.warn);
    const swish = (name: SoundName, n: number, rate: number, gain: number): void => {
      const crest = Math.max(0, n - f.moveFrame) / 60;
      h.tie(f, h.say(name, here(f), h.rankOf(f), { rate: weight(f) * rate, gain, crest }), crest);
    };
    for (let n = heard?.move === move ? heard.upto + 1 : 1; n <= upto; n++) {
      if (spun) {
        const [was, turns] = [turnsAt(f, n - 1), turnsAt(f, n)];
        const whip = Math.min(1, (turns - was) / REEL.fast);
        if (Math.floor(turns * 2) > Math.floor(was * 2))
          swish("heave", n, REEL.slow + REEL.rise * whip, REEL.soft + (1 - REEL.soft) * whip);
        continue;
      }
      const lap = (n - at) / every;
      if (lap > 0 && Number.isInteger(lap) && lap < stage!.hits!)
        swish("swing", n, WHIRL.rate + WHIRL.rise * (lap - 1), WHIRL.gain);
    }
    this.reels.set(f.slot, { move, upto });
  }
}
