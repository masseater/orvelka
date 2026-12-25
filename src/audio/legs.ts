import { clamp } from "#/math.ts";
import { UKEMI, aimedAt } from "#/sim/index.ts";
import { MACHINES } from "#/tuning/index.ts";
import { slammed } from "./ails.ts";
import { gait } from "./fighters.ts";
import type { Hearing, Told } from "./hearing.ts";
import type { SoundName } from "./names.ts";

const SPURT = { slow: 2, span: 2.4 };
const CAUGHT = {
  [UKEMI.spot]: "recover",
  [UKEMI.leap]: "recover",
  [UKEMI.slide]: "skid",
  [UKEMI.kneel]: "kneel",
} as const satisfies Record<number, SoundName>;

export function dash(h: Hearing, { e, actor, act, heft }: Told): void {
  const spurt = clamp((gait(actor).dash - SPURT.slow) / SPURT.span, 0, 1);
  h.say("dash", e, act, { rate: heft * (0.92 + spurt * 0.14), gain: 0.62 + spurt * 0.34 });
}

export function step(h: Hearing, { e, actor, act, heft }: Told): void {
  if (e.v) h.say("cancel", e, act);
  else h.say("step", e, act, { rate: heft * (0.86 + gait(actor).snap * 0.14) });
}

export function jump(h: Hearing, { e, act, heft }: Told): void {
  if (!e.v) h.say("jump", e, act, { rate: heft, gain: 0.7 });
  else
    h.say(
      "vault",
      e,
      act,
      e.v === 2 ? { rate: heft * 1.2, gain: 0.8 } : { rate: heft, gain: 0.95 },
    );
}

export function land(h: Hearing, { e, own, toMe, heft }: Told): void {
  h.say(e.v ? "stomp" : "land", e, own ? "own" : e.v && toMe ? "near" : "far", { rate: heft });
}

export function morph(h: Hearing, { e, own, toMe, heft }: Told): void {
  h.say(e.v ? "fold" : "unfold", e, own ? "own" : e.v && toMe ? "near" : "far", { rate: heft });
}

export function skip(h: Hearing, { e, actor, deed, heft }: Told): void {
  h.say(MACHINES[actor?.machine ?? 0]!.skip ? "skim" : "bound", e, deed, { rate: heft });
}

export function fall(h: Hearing, { e, actor, deed, heft }: Told): void {
  if (actor && slammed(actor)) h.say("pound", e, h.rankOfHurt(actor), { rate: heft });
  else h.say("down", e, deed);
}

export function recover(h: Hearing, { e, own, toMe, heft }: Told): void {
  const watched = toMe || h.w.fighters.some((f) => h.mine(f.slot) && aimedAt(f) === e.a);
  h.say(CAUGHT[e.v as keyof typeof CAUGHT], e, own ? "own" : watched ? "near" : "far", {
    rate: heft,
    gain: own ? 1.15 : watched ? 1.3 : 1,
  });
}
