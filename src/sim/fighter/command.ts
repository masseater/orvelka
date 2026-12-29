import { atan2 } from "#/math.ts";
import { LINK, armOf, refill, startAction } from "#/sim/action/index.ts";
import { NOTHING, inGrace, type Ask, type Verdict } from "#/sim/ask.ts";
import {
  burstRouteOpen,
  cutOpen,
  forkFor,
  forkLive,
  leverOf,
  routeLive,
  routeOpen,
} from "#/sim/cancel.ts";
import {
  alive,
  busy,
  endAction,
  fixed,
  isFree,
  isMeleeAct,
  isReacting,
  recovering,
  restingFrom,
  setState,
} from "#/sim/condition.ts";
import { ARM, PRESS, joined } from "#/sim/input.ts";
import { needsLoading } from "#/sim/magazine.ts";
import { bladeOf, startMelee, targetIsFloored } from "#/sim/melee/index.ts";
import {
  basis,
  stand,
  startDash,
  startJump,
  startMorph,
  startStep,
  stepShut,
} from "#/sim/move/index.ts";
import { ST, ammoSlot, burstOf, bySlot, meleeOf, type Fighter, type World } from "#/sim/state.ts";
import { allReleased, isStriking, missed } from "#/sim/timing.ts";
import {
  CARDS,
  CMD,
  SYSTEM,
  stays,
  type ActionDef,
  type Cmd,
  type MeleeKey,
  type MoveKey,
  type Weapon,
} from "#/tuning/index.ts";
import { startSuper, tryBurst } from "./burst.ts";
import { afterPlanned, insteadOfPlanned, plan } from "./planned.ts";

const CHAIN: Ask = { ...NOTHING, cmd: CMD.melee };

function actionFor(f: Fighter, { cmd, x, y }: Ask): ActionDef | undefined {
  const by = ARM[cmd];
  return by && (armOf(f, by, leverOf(x, y)) as ActionDef | undefined);
}

function canCancel(f: Fighter, cmd: Cmd, to: MoveKey): boolean {
  return !fixed(f) && (burstRouteOpen(f, PRESS[cmd] ?? "") || routeOpen(f, to));
}

function aimsAtFallen(w: World, f: Fighter): boolean {
  if (isStriking(f)) return f.moveTarget === f.target && targetIsFloored(w, f);
  const foe = bySlot(w, f.target);
  return foe !== undefined && !alive(foe) && w.fighters.some((o) => o.team !== f.team && alive(o));
}

const slipped = (f: Fighter, a: ActionDef): boolean =>
  !f.rounds &&
  (f.meleeKey ? f.stateFrame : f.moveFrame) <= SYSTEM.input.chord &&
  joined(f.input, CARDS.get(a.id)!.weapon as Weapon);

const stillLeaning = ({ meleeKey, input }: Fighter): boolean =>
  meleeKey !== "" && input.ask.rootX !== 0;

export function command(w: World, f: Fighter): Verdict {
  const { ask } = f.input;
  const { cmd } = ask;
  if (cmd === CMD.burst) {
    if (!f.burstLeft) return tryBurst(w, f) ? "done" : "refused";
    if (f.superUsed) return "refused";
    if (isReacting(f) || !(isFree(f) || f.state === ST.act)) return "bound";
    startSuper(w, f);
    return "done";
  }
  const a = cmd === CMD.melee ? undefined : actionFor(f, ask);
  const cut = a !== undefined && (cmd === CMD.chargeShot || cmd === CMD.chargeMelee);
  const early = recovering(f);
  if (cut && (early || f.state === ST.land || f.state === ST.guard || f.state === ST.getUp)) {
    if (!cutOpen(f, a)) return "bound";
    if (f.state === ST.getUp) stand(w, f);
    startAction(w, f, a, LINK.cut);
    return "done";
  }
  const free = isFree(f);
  const acting = f.state === ST.act;
  if (f.state === ST.recoil && cmd !== CMD.step && cmd !== CMD.dash) return "bound";
  if (!free && !acting && f.state !== ST.recoil) return "bound";
  if (f.state === ST.step && f.stateFrame < SYSTEM.input.stepHold) return "bound";
  if (early) return "bound";

  if (
    f.state === ST.morph &&
    (cmd === CMD.morph ||
      cmd === CMD.step ||
      cmd === CMD.dash ||
      cmd === CMD.jump ||
      cmd === CMD.guard)
  ) {
    if (cmd === CMD.dash) f.plunge = 1;
    if ((cmd === CMD.morph || cmd === CMD.step) && ask.y > 0 && !ask.x)
      f.veer = SYSTEM.morph.veer.frames;
    return "done";
  }
  if (cmd === CMD.morph) {
    if (f.boost <= 0) return "refused";
    if (acting && (fixed(f) || !routeOpen(f, "morph"))) return "blocked";
    startMorph(w, f);
    return "done";
  }
  if (cmd === CMD.guard) {
    if (!free || f.action) return "bound";
    if (f.guardCooldown > 0) return "refused";
    endAction(f);
    setState(f, ST.guard, SYSTEM.react.guardFrames);
    f.guardDrain = 0;
    f.guardGain = 0;
    const b = basis(w, f);
    f.yaw = atan2(b.fx, b.fz);
    return "done";
  }
  if (cmd === CMD.step) {
    if (f.boost <= 0) return "refused";
    if (
      fixed(f) ||
      (acting && !isMeleeAct(f) && burstOf(f)?.shotStep !== true && !routeOpen(f, "step"))
    )
      return "blocked";
    if (stepShut(f, ask.x, ask.y)) return "void";
    if (f.state === ST.step && f.stateFrame < SYSTEM.step.repeatAfter) return "bound";
    startStep(w, f);
    return "done";
  }
  if (cmd === CMD.dash) {
    if (f.boost <= 0 || fixed(f)) return "blocked";
    startDash(w, f);
    return "done";
  }
  if (cmd === CMD.jump) {
    if (f.boost <= 0 || (acting && (fixed(f) || !routeOpen(f, "jump")))) return "blocked";
    if (f.state === ST.dash && f.stateFrame < SYSTEM.input.dashHold) return "bound";
    startJump(w, f);
    return "done";
  }
  const engaged = f.action !== null || f.meleeKey !== "";
  const waits = busy(f);
  const press = engaged ? PRESS[cmd] : undefined;
  const x = cmd === CMD.melee && stillLeaning(f) ? 0 : ask.x;
  const b = press && forkFor(f, press, x, ask.y);
  if (b && forkLive(f, b)) return plan(f, { ...ask, x });
  if (cmd === CMD.melee) {
    const key = bladeOf(f, false);
    const to: MoveKey = `melee.${key}`;
    if (aimsAtFallen(w, f)) return inGrace(f.input) ? "bound" : "refused";
    const still = stays(meleeOf(f), f.meleeKey, f.meleeStage, key as MeleeKey);
    if (f.meleeKey && !missed(f) && (still || !routeLive(f, to)))
      return f.meleeStage + 1 < meleeOf(f)!.stages.length && !targetIsFloored(w, f)
        ? plan(f, CHAIN)
        : afterPlanned(w, f);
    if (waits && (still || !canCancel(f, cmd, to)))
      return isStriking(f) && !missed(f) ? insteadOfPlanned(f) : "bound";
    startMelee(w, f, waits ? LINK.route : LINK.none);
    return "done";
  }
  if (!a) return "done";
  const spent = needsLoading(f, a);
  const last = f.action ?? restingFrom(f);
  const slip = engaged && !cut && slipped(f, a);
  const to = CARDS.get(a.id)!.key as MoveKey;
  const open = !waits || slip || (cut ? cutOpen(f, a) : canCancel(f, cmd, to));
  if (
    !open &&
    !(
      spent &&
      last &&
      ammoSlot(last) === ammoSlot(a) &&
      (!f.action || allReleased(last, f.moveFrame))
    )
  ) {
    if (cut || fixed(f) || !isStriking(f)) return "bound";
    return routeLive(f, to) ? insteadOfPlanned(f) : afterPlanned(w, f);
  }
  if (spent) {
    refill(w, f, a);
    return "done";
  }
  if (slip) f.boost = Math.min(SYSTEM.boostMax, f.boost + (f.action?.cost ?? 0));
  const thin =
    waits &&
    !slip &&
    !cut &&
    cmd !== CMD.main &&
    a.weapon === "shot" &&
    f.burstLeft === 0 &&
    !a.spawns?.every((s) => s.shot.kind === "drone");
  startAction(w, f, a, waits && !slip ? (cut ? LINK.cut : LINK.route) : LINK.none, thin);
  return "done";
}
