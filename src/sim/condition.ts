import { CARDS, SYSTEM, untechable, type ActionDef } from "#/tuning/index.ts";
import { NOTHING } from "./ask.ts";
import { ST, meleeOf, spec, type Fighter } from "./state.ts";
import { aboutToFire, firesAt } from "./timing.ts";

export const isMeleeAct = (f: Fighter): boolean =>
  f.meleeKey !== "" || f.action?.weapon === "melee";

export function leaveMove(f: Fighter): void {
  if (!aboutToFire(f)) return endAction(f);
  f.firesAnyway = 1;
  f.turnedAround = 0;
}

export const shootsOnTheMove = (f: Fighter): boolean =>
  f.action?.weapon === "shot" && f.state !== ST.act;

export function retire(f: Fighter): void {
  const a = f.action;
  const fired = a?.rest !== undefined && f.moveFrame >= firesAt(a) && !f.firesAnyway;
  const [id, left] = !a
    ? [f.restOf, f.restLeft]
    : fired
      ? [a.id, a.total - f.moveFrame + a.rest!]
      : ["", 0];
  endAction(f);
  f.restOf = left > 0 ? id : "";
  f.restLeft = Math.max(0, left);
}

export const restingFrom = (f: Fighter): ActionDef | null =>
  f.restLeft > 0 ? (CARDS.get(f.restOf)!.def as ActionDef) : null;
export const busy = (f: Fighter): boolean =>
  f.action !== null || f.meleeKey !== "" || f.restLeft > 0;

export function endAction(f: Fighter): void {
  f.restOf = "";
  f.restLeft = 0;
  f.action = null;
  f.moveFrame = 0;
  f.meleeKey = "";
  f.meleeStage = 0;
  f.meleePhase = 0;
  f.hitsLanded = 0;
  f.foeFell = 0;
  f.planned = NOTHING;
  f.tracking = 0;
  f.moveTarget = -1;
  f.redLock = 0;
  f.turnedAround = 0;
  f.firesAnyway = 0;
  f.rounds = 0;
  f.grip = null;
  f.grippedBy = -1;
}

export function setState(f: Fighter, st: Fighter["state"], frames = 0): void {
  if (st !== ST.rise && st !== ST.fall) f.hop = 0;
  f.state = st;
  f.stateFrame = 0;
  f.stateLength = frames;
}

export const floored = (f: Fighter): boolean => f.yellowLock > 0 || f.hp <= 0 || !alive(f);
export const helpless = (f: Fighter): boolean => untechable(f.reaction) || floored(f);

export const limp = (f: Pick<Fighter, "state">): boolean =>
  f.state === ST.knock || f.state === ST.stagger || f.state === ST.stun;
export const limpOrLying = (f: Fighter): boolean => limp(f) || f.state === ST.down;

export const fixed = (f: Fighter): boolean => (f.action ?? meleeOf(f))?.noDash === true;
export const usesSuper = (f: Fighter): boolean =>
  (f.action ?? meleeOf(f)) === spec(f).actions.super;

export const alive = (f: Fighter): boolean => f.state !== ST.dead && f.state !== ST.enter;
export const burstReady = (f: Fighter): boolean => (f.burstLeft > 0 ? !f.superUsed : f.ex >= 50);

export const isReacting = (f: Fighter): boolean =>
  f.state === ST.stagger ||
  f.state === ST.stun ||
  f.state === ST.knock ||
  f.state === ST.down ||
  f.state === ST.getUp ||
  f.state === ST.guardHit;

export const heartOf = (f: Pick<Fighter, "state"> | undefined): number =>
  f?.state === ST.down ? SYSTEM.body.lying : SYSTEM.body.center;

export const recovering = (f: Fighter): boolean =>
  f.state === ST.ukemi && f.stateFrame < SYSTEM.react.ukemi.lock;

export const isFree = (f: Fighter): boolean =>
  f.state <= ST.stepEnd || f.state === ST.slide || f.state === ST.ukemi || f.state === ST.morph;
