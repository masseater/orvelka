import { atan2 } from "#/math.ts";
import { LINK, armOf, refill, startAction } from "#/sim/action/index.ts";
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
  endAction,
  fixed,
  isFree,
  isMeleeAct,
  isReacting,
  noCmd,
  setState,
} from "#/sim/condition.ts";
import { ARM, PRESS, joined, takeQueued } from "#/sim/input.ts";
import { needsLoading } from "#/sim/magazine.ts";
import { CHAIN, bladeOf, startMelee, targetIsFloored } from "#/sim/melee/index.ts";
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

function actionFor(f: Fighter, cmd: Cmd): ActionDef | undefined {
  const by = ARM[cmd];
  return by && (armOf(f, by, leverOf(f.input.cmdX, f.input.cmdY)) as ActionDef | undefined);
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
  meleeKey !== "" && input.cmdRootX !== 0;

export function command(w: World, f: Fighter): void {
  const i = f.input;
  const cmd = i.cmd;
  if (cmd === CMD.none) return;
  if (cmd === CMD.burst) {
    if (f.burstLeft > 0) {
      if (!f.superUsed && !isReacting(f) && (isFree(f) || f.state === ST.act)) {
        noCmd(f);
        startSuper(w, f);
      }
      return;
    }
    if (tryBurst(w, f)) noCmd(f);
    return;
  }
  const a = cmd === CMD.melee ? undefined : actionFor(f, cmd);
  const cut = a !== undefined && (cmd === CMD.chargeShot || cmd === CMD.chargeMelee);
  const early = f.state === ST.ukemi && f.stateFrame < SYSTEM.react.ukemi.lock;
  if (cut && (early || f.state === ST.land || f.state === ST.guard || f.state === ST.getUp)) {
    if (!cutOpen(f, a)) return;
    noCmd(f);
    if (f.state === ST.getUp) stand(w, f);
    startAction(w, f, a, LINK.cut);
    return;
  }
  const free = isFree(f);
  const acting = f.state === ST.act;
  if (f.state === ST.recoil && cmd !== CMD.step && cmd !== CMD.dash) return;
  if (!free && !acting && f.state !== ST.recoil) return;
  if (f.state === ST.step && f.stateFrame < SYSTEM.input.stepHold) return;
  if (early) return;

  if (
    f.state === ST.morph &&
    (cmd === CMD.morph ||
      cmd === CMD.step ||
      cmd === CMD.dash ||
      cmd === CMD.jump ||
      cmd === CMD.guard)
  ) {
    if (cmd === CMD.dash) f.plunge = 1;
    if ((cmd === CMD.morph || cmd === CMD.step) && i.cmdY > 0 && !i.cmdX)
      f.veer = SYSTEM.morph.veer.frames;
    noCmd(f);
    return;
  }
  if (cmd === CMD.morph) {
    if (f.boost <= 0 || (acting && (fixed(f) || !routeOpen(f, "morph")))) return;
    noCmd(f);
    startMorph(w, f);
    return;
  }
  if (cmd === CMD.guard) {
    if (!free || f.guardCooldown > 0 || f.action) return;
    noCmd(f);
    endAction(f);
    setState(f, ST.guard, SYSTEM.react.guardFrames);
    f.guardDrain = 0;
    f.guardGain = 0;
    const b = basis(w, f);
    f.yaw = atan2(b.fx, b.fz);
    f.vy = 0;
    return;
  }
  if (cmd === CMD.step) {
    if (
      f.boost <= 0 ||
      fixed(f) ||
      (acting && !isMeleeAct(f) && burstOf(f)?.shotStep !== true && !routeOpen(f, "step"))
    )
      return takeQueued(i);
    if (stepShut(f, i.cmdX, i.cmdY)) {
      i.cmd = CMD.none;
      return takeQueued(i);
    }
    if (f.state === ST.step && f.stateFrame < SYSTEM.step.repeatAfter) return;
    noCmd(f);
    startStep(w, f);
    return;
  }
  if (cmd === CMD.dash) {
    if (f.boost <= 0 || fixed(f)) return takeQueued(i);
    noCmd(f);
    startDash(w, f);
    return;
  }
  if (cmd === CMD.jump) {
    if (f.boost <= 0 || (acting && (fixed(f) || !routeOpen(f, "jump")))) return takeQueued(i);
    if (f.state === ST.dash && f.stateFrame < SYSTEM.input.dashHold) return;
    noCmd(f);
    startJump(w, f);
    return;
  }
  const busy = f.action !== null || f.meleeKey !== "";
  const press = busy ? PRESS[cmd] : undefined;
  const x = cmd === CMD.melee && stillLeaning(f) ? 0 : i.cmdX;
  const b = press && forkFor(f, press, x, i.cmdY);
  if (b && forkLive(f, b)) return plan(f, cmd * 9 + (x + 1) * 3 + i.cmdY + 1);
  if (cmd === CMD.melee) {
    const key = bladeOf(f, false);
    const to: MoveKey = `melee.${key}`;
    if (aimsAtFallen(w, f)) return;
    const still = stays(meleeOf(f), f.meleeKey, f.meleeStage, key as MeleeKey);
    if (f.meleeKey && !missed(f) && (still || !routeLive(f, to)))
      return f.meleeStage + 1 < meleeOf(f)!.stages.length && !targetIsFloored(w, f)
        ? plan(f, CHAIN)
        : afterPlanned(w, f);
    if (busy && (still || !canCancel(f, cmd, to)))
      return isStriking(f) && !missed(f) ? insteadOfPlanned(f) : undefined;
    noCmd(f);
    startMelee(w, f, busy ? LINK.route : LINK.none);
    return;
  }
  if (!a) {
    noCmd(f);
    return;
  }
  const spent = needsLoading(f, a);
  const slip = busy && !cut && slipped(f, a);
  const to = CARDS.get(a.id)!.key as MoveKey;
  const open = !busy || slip || (cut ? cutOpen(f, a) : canCancel(f, cmd, to));
  if (
    !open &&
    !(spent && f.action && ammoSlot(f.action) === ammoSlot(a) && allReleased(f.action, f.moveFrame))
  ) {
    if (cut || fixed(f) || !isStriking(f)) return;
    return routeLive(f, to) ? insteadOfPlanned(f) : afterPlanned(w, f);
  }
  if (spent) {
    noCmd(f);
    refill(w, f, a);
    return;
  }
  if (slip) f.boost = Math.min(SYSTEM.boostMax, f.boost + (f.action?.cost ?? 0));
  const thin =
    busy &&
    !slip &&
    !cut &&
    cmd !== CMD.main &&
    a.weapon === "shot" &&
    f.burstLeft === 0 &&
    !a.spawns?.every((s) => s.shot.kind === "drone");
  noCmd(f);
  startAction(w, f, a, busy && !slip ? (cut ? LINK.cut : LINK.route) : LINK.none, thin);
}
